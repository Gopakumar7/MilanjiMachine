import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_NAVIGATION_ITEMS } from '../../core/constants/app.constants';
import {
  DesignLibraryService,
  ExperimentService,
  MachineConfigurationService,
  SimulationService,
} from '../../core/services';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly designLibraryService = inject(DesignLibraryService);
  private readonly machineConfigService = inject(MachineConfigurationService);
  private readonly simulationService = inject(SimulationService);
  private readonly experimentService = inject(ExperimentService);

  readonly appName = environment.appName;
  readonly currentMilestone = environment.currentMilestone;
  readonly appVersion = environment.appVersion;

  readonly machineConfig = this.machineConfigService.configuration;
  readonly simulationState = this.simulationService.state;
  readonly designCount = computed(() => this.designLibraryService.designs().length);
  readonly experimentCount = computed(() => this.experimentService.experiments().length);

  readonly simulatorStatusLabel = computed(() => {
    switch (this.simulationState().status) {
      case 'running':
        return 'Running';
      case 'paused':
        return 'Paused';
      case 'completed':
        return 'Completed';
      case 'error':
        return 'Error';
      case 'idle':
      case 'ready':
      default:
        return 'Ready';
    }
  });

  readonly simulatorStatusDescription = computed(() => {
    const state = this.simulationState();
    switch (state.status) {
      case 'running':
        return 'G-code execution in progress';
      case 'paused':
        return 'Execution is paused';
      case 'completed':
        return 'All commands have been executed';
      case 'error':
        return 'An execution or validation error has occurred';
      case 'ready':
        return state.activeProgramName
          ? `Virtual XY simulation engine available (${state.activeProgramName})`
          : 'Virtual XY simulation engine available';
      case 'idle':
      default:
        return 'Virtual XY simulation engine available';
    }
  });

  readonly quickLinks = APP_NAVIGATION_ITEMS.filter((item) => item.route !== '/dashboard');
}
