import { TestBed } from '@angular/core/testing';
import { MachineConfigurationService } from '../../core/services';
import { MachineConfigurationComponent } from './machine-configuration.component';

describe('MachineConfigurationComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MachineConfigurationComponent],
    }).compileComponents();
  });

  it('should save updated configuration to MachineConfigurationService', () => {
    const fixture = TestBed.createComponent(MachineConfigurationComponent);
    const component = fixture.componentInstance;
    const configService = TestBed.inject(MachineConfigurationService);

    component.form.patchValue({
      machineName: 'Simulator Test Bed',
      workAreaWidthMm: 260,
      workAreaHeightMm: 180,
    });
    component.saveConfiguration();

    expect(configService.getConfiguration().machineName).toBe('Simulator Test Bed');
    expect(configService.getConfiguration().workAreaWidthMm).toBe(260);
    expect(component.savedNotice()).toBeTruthy();
  });
});
