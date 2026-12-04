export type ExperimentStatus = 'Planned' | 'In Progress' | 'Completed' | 'On Hold';

export interface Experiment {
  readonly id: string;
  readonly title: string;
  readonly status: ExperimentStatus;
  readonly date: string;
  readonly category: string;
  readonly observations: string;
}
