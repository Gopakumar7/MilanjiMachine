import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MachineOrigin, MeasurementUnit } from '../../core/models';
import { MachineConfigurationService } from '../../core/services';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-machine-configuration',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeaderComponent],
  templateUrl: './machine-configuration.component.html',
  styleUrl: './machine-configuration.component.css',
})
export class MachineConfigurationComponent {
  private readonly fb = inject(FormBuilder);
  private readonly configService = inject(MachineConfigurationService);

  readonly savedNotice = signal<string | null>(null);
  readonly currentConfig = this.configService.configuration;

  readonly originOptions: readonly { value: MachineOrigin; label: string }[] = [
    { value: 'bottom-left', label: 'Bottom-Left (Standard Cartesian)' },
    { value: 'top-left', label: 'Top-Left (SVG / Screen Style)' },
    { value: 'center', label: 'Center (Radial Origin)' },
  ];

  readonly unitOptions: readonly { value: MeasurementUnit; label: string }[] = [
    { value: 'mm', label: 'Millimeters (mm)' },
    { value: 'in', label: 'Inches (in)' },
  ];

  readonly form = this.fb.nonNullable.group({
    machineName: [this.currentConfig().machineName, [Validators.required, Validators.maxLength(80)]],
    workAreaWidthMm: [this.currentConfig().workAreaWidthMm, [Validators.required, Validators.min(10)]],
    workAreaHeightMm: [this.currentConfig().workAreaHeightMm, [Validators.required, Validators.min(10)]],
    origin: [this.currentConfig().origin, [Validators.required]],
    units: [this.currentConfig().units, [Validators.required]],
    maxFeedRateMmPerMin: [
      this.currentConfig().maxFeedRateMmPerMin,
      [Validators.required, Validators.min(50)],
    ],
    drawingSpeedMmPerMin: [
      this.currentConfig().drawingSpeedMmPerMin,
      [Validators.required, Validators.min(10)],
    ],
    travelSpeedMmPerMin: [
      this.currentConfig().travelSpeedMmPerMin,
      [Validators.required, Validators.min(10)],
    ],
  });

  saveConfiguration(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.configService.updateConfiguration(this.form.getRawValue());
    this.savedNotice.set('Machine configuration saved and applied to the virtual simulator.');
  }

  resetDefaults(): void {
    const defaults = this.configService.resetToDefaults();
    this.form.reset({
      machineName: defaults.machineName,
      workAreaWidthMm: defaults.workAreaWidthMm,
      workAreaHeightMm: defaults.workAreaHeightMm,
      origin: defaults.origin,
      units: defaults.units,
      maxFeedRateMmPerMin: defaults.maxFeedRateMmPerMin,
      drawingSpeedMmPerMin: defaults.drawingSpeedMmPerMin,
      travelSpeedMmPerMin: defaults.travelSpeedMmPerMin,
    });
    this.savedNotice.set('Restored default configurable example parameters.');
  }
}
