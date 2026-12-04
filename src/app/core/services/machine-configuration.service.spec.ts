import { TestBed } from '@angular/core/testing';
import { DEFAULT_MACHINE_CONFIGURATION } from '../configuration/default-machine.config';
import { MACHINE_CONFIG_STORAGE_KEY } from '../constants/app.constants';
import { MachineConfigurationService } from './machine-configuration.service';

describe('MachineConfigurationService', () => {
  let service: MachineConfigurationService;

  beforeEach(() => {
    globalThis.localStorage?.removeItem(MACHINE_CONFIG_STORAGE_KEY);
    TestBed.configureTestingModule({});
    service = TestBed.inject(MachineConfigurationService);
  });

  it('should initialize with default example configuration', () => {
    const config = service.getConfiguration();
    expect(config.machineName).toBe(DEFAULT_MACHINE_CONFIGURATION.machineName);
    expect(config.isExampleSpecification).toBe(true);
  });

  it('should update configuration and sanitize invalid numeric inputs', () => {
    const updated = service.updateConfiguration({
      machineName: 'Custom Benchtop Rig',
      workAreaWidthMm: 300,
      workAreaHeightMm: -10,
    });

    expect(updated.machineName).toBe('Custom Benchtop Rig');
    expect(updated.workAreaWidthMm).toBe(300);
    expect(updated.workAreaHeightMm).toBe(DEFAULT_MACHINE_CONFIGURATION.workAreaHeightMm);
  });

  it('should reset configuration back to defaults', () => {
    service.updateConfiguration({ workAreaWidthMm: 350 });
    const reset = service.resetToDefaults();
    expect(reset.workAreaWidthMm).toBe(DEFAULT_MACHINE_CONFIGURATION.workAreaWidthMm);
  });
});
