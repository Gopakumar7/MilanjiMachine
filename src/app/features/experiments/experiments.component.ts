import { Component, inject } from '@angular/core';
import { ExperimentStatus } from '../../core/models';
import { ExperimentService } from '../../core/services';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { BadgeTone, StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-experiments',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './experiments.component.html',
  styleUrl: './experiments.component.css',
})
export class ExperimentsComponent {
  private readonly experimentService = inject(ExperimentService);

  readonly experiments = this.experimentService.experiments;

  statusTone(status: ExperimentStatus): BadgeTone {
    switch (status) {
      case 'Completed':
        return 'success';
      case 'In Progress':
        return 'info';
      case 'Planned':
        return 'neutral';
      case 'On Hold':
        return 'warning';
    }
  }
}
