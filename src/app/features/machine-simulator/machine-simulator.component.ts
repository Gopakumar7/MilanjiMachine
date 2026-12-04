import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import {
  PathSegment,
  Point2D,
  SIMULATION_SPEED_OPTIONS,
  SimulationSpeed,
} from '../../core/models';
import {
  GCodeService,
  MachineConfigurationService,
  SimulationService,
} from '../../core/services';
import { machineToSvg } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import {
  BadgeTone,
  StatusBadgeComponent,
} from '../../shared/components/status-badge/status-badge.component';
import { CoordinatePipe } from '../../shared/pipes/coordinate.pipe';

interface SvgSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

@Component({
  selector: 'app-machine-simulator',
  standalone: true,
  imports: [DecimalPipe, PageHeaderComponent, StatusBadgeComponent, CoordinatePipe],
  templateUrl: './machine-simulator.component.html',
  styleUrl: './machine-simulator.component.css',
})
export class MachineSimulatorComponent implements OnDestroy {
  private readonly machineConfigService = inject(MachineConfigurationService);
  private readonly simulationService = inject(SimulationService);
  private readonly gcodeService = inject(GCodeService);

  readonly config = this.machineConfigService.configuration;
  readonly simulationState = this.simulationService.state;
  readonly gcodeCommands = this.simulationService.commands;
  readonly hasLoadedProgram = this.simulationService.hasLoadedProgram;
  readonly speedOptions = SIMULATION_SPEED_OPTIONS;
  readonly generationError = signal<string | null>(null);

  /** Margins (in mm units) around the machine bed for axes, tick labels, and dimension callouts. */
  readonly marginLeft = 18;
  readonly marginTop = 10;
  readonly marginRight = 10;
  readonly marginBottom = 18;

  readonly svgViewBox = computed(() => {
    const cfg = this.config();
    const totalW = cfg.workAreaWidthMm + this.marginLeft + this.marginRight;
    const totalH = cfg.workAreaHeightMm + this.marginTop + this.marginBottom;
    return `${-this.marginLeft} ${-this.marginTop} ${totalW} ${totalH}`;
  });

  readonly originSvg = computed<Point2D>(() => {
    return machineToSvg({ x: 0, y: 0 }, this.config().workAreaHeightMm);
  });

  readonly headSvgPosition = computed<Point2D>(() => {
    const pos = this.simulationState().currentPosition;
    return machineToSvg({ x: pos.x, y: pos.y }, this.config().workAreaHeightMm);
  });

  readonly xAxisTicks = computed<readonly number[]>(() => {
    const width = this.config().workAreaWidthMm;
    const step = width <= 100 ? 20 : 50;
    const ticks: number[] = [];
    for (let x = 0; x <= width; x += step) {
      ticks.push(x);
    }
    if (ticks[ticks.length - 1] !== width) {
      ticks.push(width);
    }
    return ticks;
  });

  readonly yAxisTicks = computed<readonly { value: number; svgY: number }[]>(() => {
    const height = this.config().workAreaHeightMm;
    const step = height <= 100 ? 20 : 50;
    const ticks: { value: number; svgY: number }[] = [];
    for (let y = 0; y <= height; y += step) {
      ticks.push({ value: y, svgY: machineToSvg({ x: 0, y }, height).y });
    }
    if (ticks[ticks.length - 1]?.value !== height) {
      ticks.push({ value: height, svgY: machineToSvg({ x: 0, y: height }, height).y });
    }
    return ticks;
  });

  readonly drawingSvgSegments = computed<readonly SvgSegment[]>(() => {
    const height = this.config().workAreaHeightMm;
    return this.simulationState().drawingSegments.map((seg) => this.toSvgSegment(seg, height));
  });

  readonly travelSvgSegments = computed<readonly SvgSegment[]>(() => {
    const height = this.config().workAreaHeightMm;
    return this.simulationState().travelSegments.map((seg) => this.toSvgSegment(seg, height));
  });

  readonly activeSvgSegment = computed<(SvgSegment & { mode: 'draw' | 'travel' }) | null>(() => {
    const active = this.simulationState().activeSegment;
    if (!active) {
      return null;
    }
    const coords = this.toSvgSegment(active, this.config().workAreaHeightMm);
    return { ...coords, mode: active.mode };
  });

  readonly canPlay = computed(() => {
    const status = this.simulationState().status;
    return this.hasLoadedProgram() && status !== 'running';
  });

  readonly canPause = computed(() => this.simulationState().status === 'running');

  readonly canStep = computed(() => {
    const status = this.simulationState().status;
    return this.hasLoadedProgram() && status !== 'running' && status !== 'completed';
  });

  readonly canReset = computed(() => {
    const state = this.simulationState();
    return (
      this.hasLoadedProgram() &&
      (state.currentCommandIndex > 0 ||
        state.activeSegment !== null ||
        state.status === 'running' ||
        state.status === 'paused' ||
        state.status === 'completed')
    );
  });

  readonly statusTone = computed<BadgeTone>(() => {
    switch (this.simulationState().status) {
      case 'running':
        return 'info';
      case 'completed':
        return 'success';
      case 'paused':
        return 'warning';
      case 'error':
        return 'danger';
      default:
        return 'neutral';
    }
  });

  onDrawCircle(): void {
    this.generationError.set(null);
    try {
      const gcode = this.gcodeService.generateCircleGCode(this.config());
      this.simulationService.loadGCodeProgram('Circle (40 mm)', gcode);
    } catch (error) {
      this.generationError.set(
        error instanceof Error ? error.message : 'Failed to generate circle G-code.'
      );
    }
  }

  onDrawSquare(): void {
    this.generationError.set(null);
    try {
      const gcode = this.gcodeService.generateSquareGCode(this.config());
      this.simulationService.loadGCodeProgram('Square (40 mm)', gcode);
    } catch (error) {
      this.generationError.set(
        error instanceof Error ? error.message : 'Failed to generate square G-code.'
      );
    }
  }

  onPlay(): void {
    this.generationError.set(null);
    this.simulationService.play();
  }

  onPause(): void {
    this.simulationService.pause();
  }

  onStep(): void {
    this.simulationService.step();
  }

  onReset(): void {
    this.generationError.set(null);
    this.simulationService.reset();
  }

  onSelectSpeed(speed: SimulationSpeed): void {
    this.simulationService.setSpeed(speed);
  }

  ngOnDestroy(): void {
    this.simulationService.pause();
  }

  private toSvgSegment(seg: PathSegment, workAreaHeightMm: number): SvgSegment {
    const start = machineToSvg(seg.start, workAreaHeightMm);
    const end = machineToSvg(seg.end, workAreaHeightMm);
    return {
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
    };
  }
}
