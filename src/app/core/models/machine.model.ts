export type MeasurementUnit = 'mm' | 'in';

export type MachineOrigin = 'bottom-left' | 'top-left' | 'center';

export interface MachineConfiguration {
  readonly machineName: string;
  readonly workAreaWidthMm: number;
  readonly workAreaHeightMm: number;
  readonly origin: MachineOrigin;
  readonly units: MeasurementUnit;
  readonly maxFeedRateMmPerMin: number;
  readonly drawingSpeedMmPerMin: number;
  readonly travelSpeedMmPerMin: number;
  readonly isExampleSpecification: boolean;
  readonly specificationNote: string;
}

export interface MachinePosition {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly isPenDown: boolean;
}
