import { Component } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-project-information',
  standalone: true,
  imports: [PageHeaderComponent],
  templateUrl: './project-information.component.html',
  styleUrl: './project-information.component.css',
})
export class ProjectInformationComponent {
  readonly currentMilestone = environment.currentMilestone;
  readonly appVersion = environment.appVersion;

  readonly techStack: readonly string[] = [
    'Angular 22.x with Standalone Components & Signals',
    'TypeScript (Strict Mode)',
    'Angular Router for modular feature navigation',
    'SVG-based virtual machine bed rendering',
    'Angular Build Unit Testing (Vitest) & Angular ESLint',
  ];

  readonly roadmapPhases: readonly { phase: string; title: string; summary: string }[] = [
    {
      phase: 'Phase 1',
      title: 'Virtual Plotter Simulator',
      summary:
        'Application shell, domain models, SVG design normalization, G-code generation, and virtual XY motion simulation.',
    },
    {
      phase: 'Phase 2',
      title: 'Design Preparation & Quality Guardrails',
      summary:
        'Interactive SVG placement, minimum feature-size validation, line-spacing analysis, and dry-run verification.',
    },
    {
      phase: 'Phase 3',
      title: 'Hardware Controller Interface',
      summary:
        'Abstracted transport layer for sending verified G-code to physical motion controllers with emergency stop and fault recovery.',
    },
    {
      phase: 'Phase 4',
      title: 'Closed-Loop Application & Calibration',
      summary:
        'Surface mapping, applicator pressure calibration, and repeatable henna paste deposition controls.',
    },
  ];

  readonly safetyPrinciples: readonly string[] = [
    'Safety and design quality always take precedence over execution completion.',
    'All motion paths must be validated inside the configured work envelope before execution.',
    'Applicator engagement defaults to a retracted (safe) state on initialization, pause, or fault.',
    'Physical hardware specifications are never assumed; machine parameters remain explicit and configurable.',
    'Hardware communication remains isolated behind dedicated service interfaces.',
  ];
}
