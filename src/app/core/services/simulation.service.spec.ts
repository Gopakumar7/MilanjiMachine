import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MACHINE_CONFIG_STORAGE_KEY } from '../constants/app.constants';
import { SIMULATION_SPEED_OPTIONS, SimulationSpeed } from '../models';
import { GCodeService } from './gcode.service';
import { MachineConfigurationService } from './machine-configuration.service';
import { SimulationService } from './simulation.service';

describe('SimulationService', () => {
  let simService: SimulationService;
  let gcodeService: GCodeService;
  let configService: MachineConfigurationService;

  const sampleSquareProgram = [
    'G21',
    'G90',
    'M5',
    'G0 X50 Y50',
    'M3',
    'G1 X90 Y50 F600',
    'G1 X90 Y90',
    'G1 X50 Y90',
    'G1 X50 Y50',
    'M5',
    'M2',
  ].join('\n');

  beforeEach(() => {
    globalThis.localStorage?.removeItem(MACHINE_CONFIG_STORAGE_KEY);
    TestBed.configureTestingModule({});
    configService = TestBed.inject(MachineConfigurationService);
    configService.resetToDefaults();
    gcodeService = TestBed.inject(GCodeService);
    simService = TestBed.inject(SimulationService);
  });

  afterEach(() => {
    simService.ngOnDestroy();
    vi.restoreAllMocks();
  });

  it('should initialize at origin (0, 0) with pen UP', () => {
    const state = simService.state();
    expect(state.status).toBe('idle');
    expect(state.currentPosition.x).toBe(0);
    expect(state.currentPosition.y).toBe(0);
    expect(state.currentPosition.isPenDown).toBe(false);
    expect(state.progressPercent).toBe(0);
    expect(state.currentLineNumber).toBeNull();
  });

  it('should execute pen state changes, rapid travel, and drawing movements step by step', () => {
    const loaded = simService.loadGCodeProgram('Square Test', sampleSquareProgram);
    expect(loaded).toBe(true);
    expect(simService.state().status).toBe('ready');

    // Step 1: G21, Step 2: G90, Step 3: M5
    simService.step();
    simService.step();
    simService.step();
    expect(simService.state().currentPosition.isPenDown).toBe(false);

    // Step 4: G0 X50 Y50 (rapid travel)
    simService.step();
    expect(simService.state().currentPosition.x).toBeCloseTo(50, 4);
    expect(simService.state().currentPosition.y).toBeCloseTo(50, 4);
    expect(simService.state().travelSegments.length).toBe(1);
    expect(simService.state().drawingSegments.length).toBe(0);
    expect(simService.state().totalTravelDistanceMm).toBeCloseTo(Math.hypot(50, 50), 2);
    expect(simService.state().totalDrawingDistanceMm).toBe(0);

    // Step 5: M3 (pen down)
    simService.step();
    expect(simService.state().currentPosition.isPenDown).toBe(true);

    // Steps 6-9: four 40 mm sides of the square
    simService.step();
    simService.step();
    simService.step();
    simService.step();
    expect(simService.state().drawingSegments.length).toBe(4);
    expect(simService.state().totalDrawingDistanceMm).toBeCloseTo(160, 2);

    // Step 10: M5 (pen up)
    simService.step();
    expect(simService.state().currentPosition.isPenDown).toBe(false);

    // Step 11: M2 (completed)
    simService.step();
    expect(simService.state().status).toBe('completed');
    expect(simService.state().progressPercent).toBe(100);
  });

  it('should pause mid-execution, preserve exact state, and resume to completion without skipping or duplicating commands', () => {
    expect(simService.loadGCodeProgram('Square Resume Test', sampleSquareProgram)).toBe(true);
    simService.setSpeed(1);
    expect(simService.play()).toBe(true);

    // Travel to (50, 50) at 1800 mm/min (30 mm/s) takes ~2.357s.
    // Drawing at 600 mm/min (10 mm/s) takes 4.0s per 40 mm side.
    // Advancing 5.0s finishes travel + 26.43 mm of the first drawing side (mid-segment on line 6).
    simService.advanceByDeltaTime(5.0);
    simService.pause();

    const pausedState = simService.state();
    expect(pausedState.status).toBe('paused');
    expect(pausedState.currentPosition.isPenDown).toBe(true);
    expect(pausedState.currentCommandIndex).toBe(5); // 0-based index of line 6 (G1 X90 Y50 F600)
    expect(pausedState.currentLineNumber).toBe(6);
    expect(pausedState.currentPosition.x).toBeGreaterThan(50);
    expect(pausedState.currentPosition.x).toBeLessThan(90);
    expect(pausedState.currentPosition.y).toBeCloseTo(50, 4);
    expect(pausedState.travelSegments.length).toBe(1);
    expect(pausedState.drawingSegments.length).toBe(0);

    // While paused, advancing time must not move position
    simService.advanceByDeltaTime(2.0);
    expect(simService.state().currentPosition.x).toBe(pausedState.currentPosition.x);
    expect(simService.state().currentCommandIndex).toBe(pausedState.currentCommandIndex);

    // Resume execution
    expect(simService.play()).toBe(true);
    expect(simService.state().status).toBe('running');

    // Advance 1.0s more -> still on first side, moved exactly +10 mm along X
    simService.advanceByDeltaTime(1.0);
    expect(simService.state().currentPosition.x).toBeCloseTo(pausedState.currentPosition.x + 10, 2);
    expect(simService.state().currentCommandIndex).toBe(5);

    // Advance enough time to finish remaining sides + M5 + M2 cleanly
    simService.advanceByDeltaTime(20.0);
    const finalState = simService.state();
    expect(finalState.status).toBe('completed');
    expect(finalState.progressPercent).toBe(100);
    expect(finalState.currentPosition.x).toBeCloseTo(50, 2);
    expect(finalState.currentPosition.y).toBeCloseTo(50, 2);
    expect(finalState.currentPosition.isPenDown).toBe(false);
    expect(finalState.currentLineNumber).toBe(11); // M2 line
    // Verify no commands were skipped or executed twice
    expect(finalState.travelSegments.length).toBe(1);
    expect(finalState.drawingSegments.length).toBe(4);
    expect(finalState.totalTravelDistanceMm).toBeCloseTo(Math.hypot(50, 50), 2);
    expect(finalState.totalDrawingDistanceMm).toBeCloseTo(160, 2);
  });

  it('should support all speed options (0.25x to 100x), live speed changes, paused speed changes, and reject invalid speeds', () => {
    const gcode = gcodeService.generateSquareGCode(configService.getConfiguration(), {
      sideLengthMm: 40,
    });
    expect(simService.loadGCodeProgram('Square 40 mm', gcode)).toBe(true);

    // Verify every supported speed option can be selected
    for (const speed of SIMULATION_SPEED_OPTIONS) {
      simService.setSpeed(speed);
      expect(simService.state().playbackSpeedMultiplier).toBe(speed);
    }

    // Compare distance covered in 0.5s at 0.25x vs 5x
    simService.setSpeed(0.25);
    expect(simService.play()).toBe(true);
    simService.advanceByDeltaTime(0.5);
    const distAtQuarter = simService.state().totalTravelDistanceMm;
    expect(distAtQuarter).toBeCloseTo(30 * 0.5 * 0.25, 2); // 30 mm/s * 0.125s = 3.75 mm

    // Change speed live while running to 5x
    simService.setSpeed(5);
    expect(simService.state().status).toBe('running');
    simService.advanceByDeltaTime(0.2); // 1.0 simulated second -> +30 mm travel
    expect(simService.state().totalTravelDistanceMm).toBeCloseTo(distAtQuarter + 30, 2);

    // Pause, then change speed while paused -> must NOT resume execution
    simService.pause();
    expect(simService.state().status).toBe('paused');
    simService.setSpeed(20);
    expect(simService.state().playbackSpeedMultiplier).toBe(20);
    expect(simService.state().status).toBe('paused');

    // Invalid speed values must be safely ignored without changing speed or status
    simService.setSpeed(0 as SimulationSpeed);
    simService.setSpeed(-5 as SimulationSpeed);
    simService.setSpeed(Number.NaN as SimulationSpeed);
    simService.setSpeed(Number.POSITIVE_INFINITY as SimulationSpeed);
    simService.setSpeed(999 as SimulationSpeed);
    expect(simService.state().playbackSpeedMultiplier).toBe(20);
    expect(simService.state().status).toBe('paused');

    // 100x speed completes the entire 40 mm square in under 0.5 real seconds
    simService.setSpeed(100);
    expect(simService.play()).toBe(true);
    simService.advanceByDeltaTime(0.5);
    expect(simService.state().status).toBe('completed');
    expect(simService.state().totalDrawingDistanceMm).toBeCloseTo(160, 2);
  });

  it('should reset cleanly to origin, clear traces and active line highlight, and allow replay', () => {
    expect(simService.loadGCodeProgram('Square Test', sampleSquareProgram)).toBe(true);
    simService.setSpeed(20);
    simService.play();
    simService.advanceByDeltaTime(2.0);
    expect(simService.state().status).toBe('completed');

    simService.reset();
    const resetState = simService.state();
    expect(resetState.status).toBe('ready');
    expect(resetState.currentPosition).toEqual({ x: 0, y: 0, z: 5, isPenDown: false });
    expect(resetState.currentCommandIndex).toBe(0);
    expect(resetState.currentLineNumber).toBeNull();
    expect(resetState.drawingSegments.length).toBe(0);
    expect(resetState.travelSegments.length).toBe(0);
    expect(resetState.totalDrawingDistanceMm).toBe(0);
    expect(resetState.totalTravelDistanceMm).toBe(0);
    expect(resetState.progressPercent).toBe(0);

    // Replay after reset succeeds cleanly
    expect(simService.play()).toBe(true);
    simService.advanceByDeltaTime(2.0);
    expect(simService.state().status).toBe('completed');
  });

  it('should ignore non-finite or non-positive delta time and clean up animation frames on pause, reset, and destroy', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(42);
    const cafSpy = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);

    expect(simService.loadGCodeProgram('Square Test', sampleSquareProgram)).toBe(true);
    simService.play();
    expect(rafSpy).toHaveBeenCalled();

    // Non-finite or <= 0 delta time must be safely ignored
    simService.advanceByDeltaTime(Number.NaN);
    simService.advanceByDeltaTime(-1);
    simService.advanceByDeltaTime(0);
    expect(simService.state().currentPosition.x).toBe(0);

    // Pause cancels active RAF
    simService.pause();
    expect(cafSpy).toHaveBeenCalledWith(42);

    // Reset cancels active RAF
    cafSpy.mockClear();
    simService.play();
    simService.reset();
    expect(cafSpy).toHaveBeenCalledWith(42);

    // Destroy cancels active RAF
    cafSpy.mockClear();
    simService.play();
    simService.ngOnDestroy();
    expect(cafSpy).toHaveBeenCalledWith(42);
  });

  it('should reject invalid G-code and preserve previously loaded valid program', () => {
    expect(simService.loadGCodeProgram('Valid Square', sampleSquareProgram)).toBe(true);
    expect(simService.state().activeProgramName).toBe('Valid Square');

    const loadedInvalid = simService.loadGCodeProgram('Bad Program', 'G21\nG90\nG0 X999 Y10\nM2');
    expect(loadedInvalid).toBe(false);
    expect(simService.state().validationErrors.length).toBeGreaterThan(0);
    expect(simService.state().activeProgramName).toBe('Valid Square');
    expect(simService.hasLoadedProgram()).toBe(true);
  });
});
