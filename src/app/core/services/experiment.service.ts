import { Injectable, signal } from '@angular/core';
import { Experiment, ExperimentStatus } from '../models';

const SAMPLE_EXPERIMENTS: readonly Experiment[] = [
  {
    id: 'exp-001',
    title: 'SVG Coordinate Normalization Strategy',
    status: 'Completed',
    date: '2026-11-24',
    category: 'Vector Pipeline',
    observations:
      'Confirmed that millimeter-based coordinate normalization with explicit work-area origin mapping prevents scaling drift between editor preview and virtual bed.',
  },
  {
    id: 'exp-002',
    title: 'Minimum Line Spacing for Henna Paste Viscosity',
    status: 'In Progress',
    date: '2026-11-29',
    category: 'Material & Quality',
    observations:
      'Preliminary guidelines indicate 1.8 mm to 2.5 mm spacing reduces adjacent line bleed on curved surfaces. Requires physical nozzle validation in later phases.',
  },
  {
    id: 'exp-003',
    title: 'G-Code Subset Definition for Safe Pen Lift',
    status: 'Planned',
    date: '2026-12-03',
    category: 'Motion Control',
    observations:
      'Define deterministic G0/G1 and applicator engage/disengage command conventions with automatic safe retract on pause or fault.',
  },
  {
    id: 'exp-004',
    title: 'Virtual Bed Viewport Aspect Ratio & Grid Readability',
    status: 'Completed',
    date: '2026-12-02',
    category: 'Simulator UI',
    observations:
      'SVG viewBox binding to MachineConfiguration dimensions keeps bed proportions accurate across desktop and tablet screens without hardcoded pixel sizes.',
  },
];

@Injectable({
  providedIn: 'root',
})
export class ExperimentService {
  private readonly experimentsState = signal<readonly Experiment[]>(SAMPLE_EXPERIMENTS);

  readonly experiments = this.experimentsState.asReadonly();

  getAllExperiments(): readonly Experiment[] {
    return this.experimentsState();
  }

  getByStatus(status: ExperimentStatus | 'All'): readonly Experiment[] {
    if (status === 'All') {
      return this.experimentsState();
    }
    return this.experimentsState().filter((exp) => exp.status === status);
  }
}
