import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        title: 'Dashboard — Milanji Machine',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'design-library',
        title: 'Design Library — Milanji Machine',
        loadComponent: () =>
          import('./features/design-library/design-library.component').then(
            (m) => m.DesignLibraryComponent
          ),
      },
      {
        path: 'design-editor',
        title: 'Design Editor — Milanji Machine',
        loadComponent: () =>
          import('./features/design-editor/design-editor.component').then(
            (m) => m.DesignEditorComponent
          ),
      },
      {
        path: 'machine-simulator',
        title: 'Machine Simulator — Milanji Machine',
        loadComponent: () =>
          import('./features/machine-simulator/machine-simulator.component').then(
            (m) => m.MachineSimulatorComponent
          ),
      },
      {
        path: 'machine-configuration',
        title: 'Machine Configuration — Milanji Machine',
        loadComponent: () =>
          import('./features/machine-configuration/machine-configuration.component').then(
            (m) => m.MachineConfigurationComponent
          ),
      },
      {
        path: 'experiments',
        title: 'Experiments — Milanji Machine',
        loadComponent: () =>
          import('./features/experiments/experiments.component').then(
            (m) => m.ExperimentsComponent
          ),
      },
      {
        path: 'project-information',
        title: 'Project Information — Milanji Machine',
        loadComponent: () =>
          import('./features/project-information/project-information.component').then(
            (m) => m.ProjectInformationComponent
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
