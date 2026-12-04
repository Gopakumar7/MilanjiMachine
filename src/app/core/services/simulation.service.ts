import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import {
  GCodeCommand,
  GCodeParseError,
  MachineConfiguration,
  PathSegment,
  Point2D,
  SIMULATION_SPEED_OPTIONS,
  SimulationSpeed,
  SimulationState,
} from '../models';
import { GCodeService } from './gcode.service';
import { MachineConfigurationService } from './machine-configuration.service';

interface ActiveMotion {
  readonly command: GCodeCommand;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly totalDistanceMm: number;
  readonly speedMmPerSec: number;
  readonly mode: 'draw' | 'travel';
  traveledMm: number;
}

const INITIAL_SIMULATION_STATE: SimulationState = {
  status: 'idle',
  activeDesignId: null,
  activeProgramName: null,
  currentPosition: {
    x: 0,
    y: 0,
    z: 5,
    isPenDown: false,
  },
  currentCommandIndex: 0,
  currentLineNumber: null,
  totalCommands: 0,
  progressPercent: 0,
  playbackSpeedMultiplier: 1,
  drawingSegments: [],
  travelSegments: [],
  activeSegment: null,
  totalDrawingDistanceMm: 0,
  totalTravelDistanceMm: 0,
  estimatedExecutionTimeSec: 0,
  statusMessage: 'Load a test design (Circle or Square) to generate and simulate G-code.',
  validationErrors: [],
};

/**
 * Executes parsed G-code commands to drive the virtual XY plotter simulation.
 * Strictly consumes parsed GCodeCommand[] — never directly animates source vector shapes.
 */
@Injectable({
  providedIn: 'root',
})
export class SimulationService implements OnDestroy {
  private readonly gcodeService = inject(GCodeService);
  private readonly machineConfigService = inject(MachineConfigurationService);

  private readonly stateSignal = signal<SimulationState>({ ...INITIAL_SIMULATION_STATE });
  private readonly allCommandsSignal = signal<readonly GCodeCommand[]>([]);
  private readonly rawGCodeSignal = signal<string>('');

  private executableCommands: readonly GCodeCommand[] = [];
  private activeMotion: ActiveMotion | null = null;
  private modalFeedRateMmPerMin: number | null = null;
  private rafId: number | null = null;
  private lastFrameTimestampMs: number | null = null;

  readonly state = this.stateSignal.asReadonly();
  readonly commands = this.allCommandsSignal.asReadonly();
  readonly rawGCode = this.rawGCodeSignal.asReadonly();
  readonly hasLoadedProgram = computed(() => this.stateSignal().totalCommands > 0);

  /**
   * Parses, validates, and loads a G-code program for simulation.
   * If validation fails, preserves any previously loaded valid program and reports errors.
   */
  loadGCodeProgram(programName: string, rawGCode: string): boolean {
    const config = this.machineConfigService.getConfiguration();
    const parseResult = this.gcodeService.parseAndValidate(rawGCode, config);

    if (!parseResult.valid) {
      this.stopAnimationLoop();
      const current = this.stateSignal();
      this.stateSignal.set({
        ...current,
        status: this.executableCommands.length > 0 ? 'paused' : 'error',
        validationErrors: parseResult.errors,
        statusMessage: `Validation failed (${parseResult.errors.length} error(s)). Previous valid program preserved.`,
      });
      return false;
    }

    this.stopAnimationLoop();
    const executable = parseResult.commands.filter((cmd) => cmd.operation !== 'COMMENT');
    const estimatedSec = this.estimateProgramDurationSec(executable, config);

    this.executableCommands = executable;
    this.allCommandsSignal.set(parseResult.commands);
    this.rawGCodeSignal.set(rawGCode);
    this.activeMotion = null;
    this.modalFeedRateMmPerMin = config.drawingSpeedMmPerMin;

    this.stateSignal.set({
      ...INITIAL_SIMULATION_STATE,
      status: 'ready',
      activeProgramName: programName,
      totalCommands: executable.length,
      playbackSpeedMultiplier: this.stateSignal().playbackSpeedMultiplier,
      estimatedExecutionTimeSec: estimatedSec,
      statusMessage: `Loaded "${programName}" (${executable.length} executable G-code commands). Ready to simulate.`,
      validationErrors: [],
    });

    return true;
  }

  /**
   * Starts or resumes continuous G-code execution via requestAnimationFrame.
   */
  play(): boolean {
    if (this.executableCommands.length === 0) {
      this.setValidationFailure([
        {
          lineNumber: 1,
          raw: '',
          message: 'No valid G-code program loaded. Generate or load a program before starting.',
        },
      ]);
      return false;
    }

    // Re-validate loaded program against current machine configuration limits before motion.
    const config = this.machineConfigService.getConfiguration();
    const recheck = this.gcodeService.parseAndValidate(this.rawGCodeSignal(), config);
    if (!recheck.valid) {
      this.setValidationFailure(recheck.errors);
      return false;
    }

    const current = this.stateSignal();
    if (current.status === 'running') {
      return true;
    }

    if (current.status === 'completed') {
      this.reset();
    }

    this.stateSignal.update((state) => ({
      ...state,
      status: 'running',
      validationErrors: [],
      statusMessage: `Simulating "${state.activeProgramName}" at ${state.playbackSpeedMultiplier}× speed.`,
    }));

    this.startAnimationLoop();
    return true;
  }

  /**
   * Pauses continuous simulation, retaining exact mid-segment pen position.
   */
  pause(): void {
    this.stopAnimationLoop();
    const current = this.stateSignal();
    if (current.status === 'running') {
      this.stateSignal.set({
        ...current,
        status: 'paused',
        statusMessage: 'Simulation paused.',
      });
    }
  }

  /**
   * Executes exactly one G-code command atomically (or finishes the current partially animated command).
   */
  step(): void {
    if (this.executableCommands.length === 0) {
      return;
    }

    this.stopAnimationLoop();
    const current = this.stateSignal();
    if (current.status === 'completed') {
      return;
    }

    if (this.activeMotion) {
      this.completeActiveMotion();
      const after = this.stateSignal();
      if (after.status !== 'completed') {
        this.stateSignal.set({
          ...after,
          status: 'paused',
          statusMessage: `Completed stepped command ${after.currentCommandIndex} of ${after.totalCommands}.`,
        });
      }
      return;
    }

    if (current.currentCommandIndex >= this.executableCommands.length) {
      this.markCompleted();
      return;
    }

    const cmd = this.executableCommands[current.currentCommandIndex];
    this.executeCommandImmediately(cmd);

    const updated = this.stateSignal();
    if (updated.status !== 'completed') {
      this.stateSignal.set({
        ...updated,
        status: 'paused',
        statusMessage: `Stepped command ${updated.currentCommandIndex} of ${updated.totalCommands}: ${cmd.raw}`,
      });
    }
  }

  /**
   * Resets execution progress, pen position, and path traces while preserving the loaded program.
   */
  reset(): void {
    this.stopAnimationLoop();
    this.activeMotion = null;
    const config = this.machineConfigService.getConfiguration();
    this.modalFeedRateMmPerMin = config.drawingSpeedMmPerMin;

    const prev = this.stateSignal();
    const hasProgram = this.executableCommands.length > 0;
    const estimatedSec = hasProgram
      ? this.estimateProgramDurationSec(this.executableCommands, config)
      : 0;

    this.stateSignal.set({
      ...INITIAL_SIMULATION_STATE,
      status: hasProgram ? 'ready' : 'idle',
      activeProgramName: prev.activeProgramName,
      totalCommands: this.executableCommands.length,
      playbackSpeedMultiplier: prev.playbackSpeedMultiplier,
      estimatedExecutionTimeSec: estimatedSec,
      statusMessage: hasProgram
        ? `Simulator reset to origin (0.00, 0.00). Ready to run "${prev.activeProgramName}".`
        : INITIAL_SIMULATION_STATE.statusMessage,
      validationErrors: [],
    });
  }

  setSpeed(speed: SimulationSpeed): void {
    if (!Number.isFinite(speed) || !SIMULATION_SPEED_OPTIONS.includes(speed)) {
      return;
    }

    this.stateSignal.update((state) => ({
      ...state,
      playbackSpeedMultiplier: speed,
      statusMessage:
        state.status === 'running'
          ? `Simulating "${state.activeProgramName}" at ${speed}× speed.`
          : state.statusMessage,
    }));
  }

  /**
   * Deterministic simulation time-step advancement.
   * Driven by requestAnimationFrame in the browser and directly callable in unit tests.
   */
  advanceByDeltaTime(dtSec: number): void {
    const state = this.stateSignal();
    if (state.status !== 'running' || !Number.isFinite(dtSec) || dtSec <= 0) {
      return;
    }

    let remainingSimSec = dtSec * state.playbackSpeedMultiplier;
    let safetyIterations = 0;
    const maxIterations = Math.max(500, this.executableCommands.length * 2);

    while (remainingSimSec > 1e-9 && safetyIterations < maxIterations) {
      safetyIterations++;

      const currentState = this.stateSignal();
      if (currentState.status !== 'running') {
        break;
      }

      if (!this.activeMotion) {
        if (currentState.currentCommandIndex >= this.executableCommands.length) {
          this.markCompleted();
          break;
        }

        const cmd = this.executableCommands[currentState.currentCommandIndex];
        if (cmd.operation === 'G0' || cmd.operation === 'G1') {
          const motion = this.createActiveMotion(cmd, currentState);
          if (motion.totalDistanceMm <= 1e-6) {
            this.advanceCommandIndex(cmd.lineNumber);
            continue;
          }
          this.activeMotion = motion;
        } else {
          this.executeNonMotionCommand(cmd);
          continue;
        }
      }

      const motion = this.activeMotion;
      if (!motion) {
        continue;
      }

      const remainingDistance = motion.totalDistanceMm - motion.traveledMm;
      const stepDistance = motion.speedMmPerSec * remainingSimSec;

      if (stepDistance >= remainingDistance) {
        const consumedSec = remainingDistance / motion.speedMmPerSec;
        remainingSimSec = Math.max(0, remainingSimSec - consumedSec);
        this.completeActiveMotion();
      } else {
        motion.traveledMm += stepDistance;
        remainingSimSec = 0;
        this.updateInterpolatedMotion(motion, stepDistance);
      }
    }
  }

  ngOnDestroy(): void {
    this.stopAnimationLoop();
  }

  private startAnimationLoop(): void {
    this.stopAnimationLoop();
    this.lastFrameTimestampMs = null;

    if (typeof globalThis.requestAnimationFrame !== 'function') {
      return;
    }

    const tick = (timestampMs: number): void => {
      if (this.stateSignal().status !== 'running') {
        this.stopAnimationLoop();
        return;
      }

      if (this.lastFrameTimestampMs !== null) {
        const rawDtSec = (timestampMs - this.lastFrameTimestampMs) / 1000;
        const clampedDtSec = Math.min(Math.max(rawDtSec, 0), 0.1);
        this.advanceByDeltaTime(clampedDtSec);
      }

      this.lastFrameTimestampMs = timestampMs;

      if (this.stateSignal().status === 'running') {
        this.rafId = globalThis.requestAnimationFrame(tick);
      } else {
        this.stopAnimationLoop();
      }
    };

    this.rafId = globalThis.requestAnimationFrame(tick);
  }

  private stopAnimationLoop(): void {
    if (this.rafId !== null && typeof globalThis.cancelAnimationFrame === 'function') {
      globalThis.cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.lastFrameTimestampMs = null;
  }

  private createActiveMotion(cmd: GCodeCommand, state: SimulationState): ActiveMotion {
    const config = this.machineConfigService.getConfiguration();
    const start: Point2D = {
      x: state.currentPosition.x,
      y: state.currentPosition.y,
    };
    const end: Point2D = {
      x: cmd.x ?? start.x,
      y: cmd.y ?? start.y,
    };

    if (cmd.operation === 'G1' && cmd.feedRate !== undefined) {
      this.modalFeedRateMmPerMin = Math.min(cmd.feedRate, config.maxFeedRateMmPerMin);
    }

    const feedRateMmPerMin =
      cmd.operation === 'G0'
        ? config.travelSpeedMmPerMin
        : (this.modalFeedRateMmPerMin ?? config.drawingSpeedMmPerMin);

    const speedMmPerSec = Math.max(feedRateMmPerMin / 60, 0.1);
    const totalDistanceMm = Math.hypot(end.x - start.x, end.y - start.y);
    const mode: 'draw' | 'travel' =
      cmd.operation === 'G1' && state.currentPosition.isPenDown ? 'draw' : 'travel';

    return {
      command: cmd,
      start,
      end,
      totalDistanceMm,
      speedMmPerSec,
      mode,
      traveledMm: 0,
    };
  }

  private updateInterpolatedMotion(motion: ActiveMotion, deltaDistanceMm: number): void {
    const ratio = motion.totalDistanceMm > 0 ? motion.traveledMm / motion.totalDistanceMm : 1;
    const x = motion.start.x + (motion.end.x - motion.start.x) * ratio;
    const y = motion.start.y + (motion.end.y - motion.start.y) * ratio;

    this.stateSignal.update((state) => {
      const progressFraction =
        state.totalCommands > 0 ? (state.currentCommandIndex + ratio) / state.totalCommands : 0;

      return {
        ...state,
        currentLineNumber: motion.command.lineNumber,
        currentPosition: {
          ...state.currentPosition,
          x,
          y,
        },
        activeSegment: {
          start: motion.start,
          end: { x, y },
          mode: motion.mode,
          commandLineNumber: motion.command.lineNumber,
        },
        totalDrawingDistanceMm:
          motion.mode === 'draw'
            ? state.totalDrawingDistanceMm + deltaDistanceMm
            : state.totalDrawingDistanceMm,
        totalTravelDistanceMm:
          motion.mode === 'travel'
            ? state.totalTravelDistanceMm + deltaDistanceMm
            : state.totalTravelDistanceMm,
        progressPercent: Math.min(100, Math.round(progressFraction * 100)),
      };
    });
  }

  private completeActiveMotion(): void {
    const motion = this.activeMotion;
    if (!motion) {
      return;
    }

    const remainingDistance = Math.max(0, motion.totalDistanceMm - motion.traveledMm);
    const completedSegment: PathSegment = {
      start: motion.start,
      end: motion.end,
      mode: motion.mode,
      commandLineNumber: motion.command.lineNumber,
    };

    this.activeMotion = null;

    this.stateSignal.update((state) => {
      const nextIndex = state.currentCommandIndex + 1;
      const progressPercent =
        state.totalCommands > 0 ? Math.min(100, Math.round((nextIndex / state.totalCommands) * 100)) : 100;

      return {
        ...state,
        currentCommandIndex: nextIndex,
        currentLineNumber: motion.command.lineNumber,
        currentPosition: {
          ...state.currentPosition,
          x: motion.end.x,
          y: motion.end.y,
        },
        drawingSegments:
          motion.mode === 'draw'
            ? [...state.drawingSegments, completedSegment]
            : state.drawingSegments,
        travelSegments:
          motion.mode === 'travel'
            ? [...state.travelSegments, completedSegment]
            : state.travelSegments,
        activeSegment: null,
        totalDrawingDistanceMm:
          motion.mode === 'draw'
            ? state.totalDrawingDistanceMm + remainingDistance
            : state.totalDrawingDistanceMm,
        totalTravelDistanceMm:
          motion.mode === 'travel'
            ? state.totalTravelDistanceMm + remainingDistance
            : state.totalTravelDistanceMm,
        progressPercent,
      };
    });

    if (this.stateSignal().currentCommandIndex >= this.executableCommands.length) {
      this.markCompleted();
    }
  }

  private executeCommandImmediately(cmd: GCodeCommand): void {
    if (cmd.operation === 'G0' || cmd.operation === 'G1') {
      const motion = this.createActiveMotion(cmd, this.stateSignal());
      if (motion.totalDistanceMm <= 1e-6) {
        this.advanceCommandIndex(cmd.lineNumber);
        return;
      }
      this.activeMotion = motion;
      this.completeActiveMotion();
      return;
    }

    this.executeNonMotionCommand(cmd);
  }

  private executeNonMotionCommand(cmd: GCodeCommand): void {
    switch (cmd.operation) {
      case 'M3':
        this.stateSignal.update((state) => ({
          ...state,
          currentPosition: { ...state.currentPosition, z: 0, isPenDown: true },
        }));
        this.advanceCommandIndex(cmd.lineNumber);
        break;
      case 'M5':
        this.stateSignal.update((state) => ({
          ...state,
          currentPosition: { ...state.currentPosition, z: 5, isPenDown: false },
        }));
        this.advanceCommandIndex(cmd.lineNumber);
        break;
      case 'M2':
        this.stateSignal.update((state) => ({
          ...state,
          currentPosition: { ...state.currentPosition, z: 5, isPenDown: false },
        }));
        this.advanceCommandIndex(cmd.lineNumber);
        this.markCompleted();
        break;
      default:
        this.advanceCommandIndex(cmd.lineNumber);
        break;
    }
  }

  private advanceCommandIndex(lineNumber: number): void {
    this.stateSignal.update((state) => {
      const nextIndex = Math.min(state.currentCommandIndex + 1, state.totalCommands);
      const progressPercent =
        state.totalCommands > 0 ? Math.round((nextIndex / state.totalCommands) * 100) : 100;
      return {
        ...state,
        currentCommandIndex: nextIndex,
        currentLineNumber: lineNumber,
        progressPercent,
      };
    });
  }

  private markCompleted(): void {
    this.stopAnimationLoop();
    this.activeMotion = null;
    this.stateSignal.update((state) => ({
      ...state,
      status: 'completed',
      activeSegment: null,
      progressPercent: 100,
      statusMessage: `Simulation complete for "${state.activeProgramName}".`,
    }));
  }

  private setValidationFailure(errors: readonly GCodeParseError[]): void {
    this.stopAnimationLoop();
    this.stateSignal.update((state) => ({
      ...state,
      status: 'error',
      validationErrors: errors,
      statusMessage: errors[0]?.message ?? 'G-code validation failed.',
    }));
  }

  private estimateProgramDurationSec(
    commands: readonly GCodeCommand[],
    config: MachineConfiguration
  ): number {
    let x = 0;
    let y = 0;
    let feedMmPerMin = config.drawingSpeedMmPerMin;
    let totalSec = 0;

    for (const cmd of commands) {
      if (cmd.operation === 'G0' || cmd.operation === 'G1') {
        const nextX = cmd.x ?? x;
        const nextY = cmd.y ?? y;
        const dist = Math.hypot(nextX - x, nextY - y);
        if (cmd.operation === 'G1' && cmd.feedRate !== undefined) {
          feedMmPerMin = Math.min(cmd.feedRate, config.maxFeedRateMmPerMin);
        }
        const rate = cmd.operation === 'G0' ? config.travelSpeedMmPerMin : feedMmPerMin;
        totalSec += dist / Math.max(rate / 60, 0.1);
        x = nextX;
        y = nextY;
      }
    }

    return Math.round(totalSec * 10) / 10;
  }
}
