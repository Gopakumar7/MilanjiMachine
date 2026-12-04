import { MachineConfiguration } from '../models';

/**
 * Default placeholder machine configuration.
 * All physical dimensions and feed rates are configurable example values,
 * not verified hardware specifications.
 */
export const DEFAULT_MACHINE_CONFIGURATION: MachineConfiguration = {
  machineName: 'Milanji Virtual Plotter (Example)',
  workAreaWidthMm: 200,
  workAreaHeightMm: 150,
  origin: 'bottom-left',
  units: 'mm',
  maxFeedRateMmPerMin: 2400,
  drawingSpeedMmPerMin: 600,
  travelSpeedMmPerMin: 1800,
  isExampleSpecification: true,
  specificationNote:
    'Configurable example values (200 × 150 mm) for Phase 1 virtual simulation only. Not verified physical hardware specifications.',
};
