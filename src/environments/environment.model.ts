export interface AppEnvironment {
  readonly production: boolean;
  readonly appName: string;
  readonly appSubtitle: string;
  readonly appVersion: string;
  readonly currentMilestone: string;
  readonly hardwareSimulationOnly: boolean;
}
