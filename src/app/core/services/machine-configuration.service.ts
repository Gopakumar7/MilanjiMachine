import { Injectable, signal } from '@angular/core';
import { DEFAULT_MACHINE_CONFIGURATION } from '../configuration/default-machine.config';
import { MACHINE_CONFIG_STORAGE_KEY } from '../constants/app.constants';
import { MachineConfiguration } from '../models';

@Injectable({
  providedIn: 'root',
})
export class MachineConfigurationService {
  private readonly configState = signal<MachineConfiguration>(this.loadInitialConfiguration());

  readonly configuration = this.configState.asReadonly();

  getConfiguration(): MachineConfiguration {
    return this.configState();
  }

  updateConfiguration(partial: Partial<MachineConfiguration>): MachineConfiguration {
    const current = this.configState();
    const updated: MachineConfiguration = {
      ...current,
      ...partial,
      workAreaWidthMm: this.sanitizePositiveNumber(
        partial.workAreaWidthMm ?? current.workAreaWidthMm,
        DEFAULT_MACHINE_CONFIGURATION.workAreaWidthMm
      ),
      workAreaHeightMm: this.sanitizePositiveNumber(
        partial.workAreaHeightMm ?? current.workAreaHeightMm,
        DEFAULT_MACHINE_CONFIGURATION.workAreaHeightMm
      ),
      maxFeedRateMmPerMin: this.sanitizePositiveNumber(
        partial.maxFeedRateMmPerMin ?? current.maxFeedRateMmPerMin,
        DEFAULT_MACHINE_CONFIGURATION.maxFeedRateMmPerMin
      ),
      drawingSpeedMmPerMin: this.sanitizePositiveNumber(
        partial.drawingSpeedMmPerMin ?? current.drawingSpeedMmPerMin,
        DEFAULT_MACHINE_CONFIGURATION.drawingSpeedMmPerMin
      ),
      travelSpeedMmPerMin: this.sanitizePositiveNumber(
        partial.travelSpeedMmPerMin ?? current.travelSpeedMmPerMin,
        DEFAULT_MACHINE_CONFIGURATION.travelSpeedMmPerMin
      ),
    };

    this.configState.set(updated);
    this.persistConfiguration(updated);
    return updated;
  }

  resetToDefaults(): MachineConfiguration {
    const defaults = { ...DEFAULT_MACHINE_CONFIGURATION };
    this.configState.set(defaults);
    this.persistConfiguration(defaults);
    return defaults;
  }

  private sanitizePositiveNumber(value: number, fallback: number): number {
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  private loadInitialConfiguration(): MachineConfiguration {
    try {
      const raw = globalThis.localStorage?.getItem(MACHINE_CONFIG_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_MACHINE_CONFIGURATION };
      }
      const parsed = JSON.parse(raw) as Partial<MachineConfiguration>;
      return {
        ...DEFAULT_MACHINE_CONFIGURATION,
        ...parsed,
      };
    } catch {
      return { ...DEFAULT_MACHINE_CONFIGURATION };
    }
  }

  private persistConfiguration(config: MachineConfiguration): void {
    try {
      globalThis.localStorage?.setItem(MACHINE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }
}
