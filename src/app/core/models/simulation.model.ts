import { GCodeParseError } from './gcode.model';
import { MachinePosition } from './machine.model';
import { Point2D } from './vector-path.model';

export type SimulationStatus = 'idle' | 'ready' | 'running' | 'paused' | 'completed' | 'error';

export type SimulationSpeed = 0.25 | 1 | 5 | 20 | 100;

export const SIMULATION_SPEED_OPTIONS: readonly SimulationSpeed[] = [0.25, 1, 5, 20, 100];

export interface PathSegment {
  readonly start: Point2D;
  readonly end: Point2D;
  readonly mode: 'draw' | 'travel';
  readonly commandLineNumber: number;
}

export interface SimulationState {
  readonly status: SimulationStatus;
  readonly activeDesignId: string | null;
  readonly activeProgramName: string | null;
  readonly currentPosition: MachinePosition;
  readonly currentCommandIndex: number;
  readonly currentLineNumber: number | null;
  readonly totalCommands: number;
  readonly progressPercent: number;
  readonly playbackSpeedMultiplier: SimulationSpeed;
  readonly drawingSegments: readonly PathSegment[];
  readonly travelSegments: readonly PathSegment[];
  readonly activeSegment: PathSegment | null;
  readonly totalDrawingDistanceMm: number;
  readonly totalTravelDistanceMm: number;
  readonly estimatedExecutionTimeSec: number;
  readonly statusMessage: string;
  readonly validationErrors: readonly GCodeParseError[];
}
