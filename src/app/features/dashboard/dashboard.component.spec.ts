import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MACHINE_CONFIG_STORAGE_KEY } from '../../core/constants/app.constants';
import { MachineConfigurationService, SimulationService } from '../../core/services';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let simulationService: SimulationService;

  const validSquareProgram = [
    'G21',
    'G90',
    'M5',
    'G0 X50 Y50',
    'M3',
    'G1 X90 Y50 F600',
    'M5',
    'M2',
  ].join('\n');

  beforeEach(async () => {
    globalThis.localStorage?.removeItem(MACHINE_CONFIG_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    TestBed.inject(MachineConfigurationService).resetToDefaults();
    simulationService = TestBed.inject(SimulationService);
  });

  it('should display the Phase 1 milestone and Ready simulator status by default', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Phase 1 – Virtual Plotter Simulator');
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Ready');
    expect(text).toContain('Ready');
    expect(text).toContain('Virtual XY simulation engine available');
    expect(text).not.toContain('Motion engine deferred');
  });

  it('should synchronize Simulator Status card with SimulationService state transitions', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    // Error state when invalid G-code is loaded with no prior valid program
    expect(simulationService.loadGCodeProgram('Invalid', 'G99 X10')).toBe(false);
    fixture.detectChanges();
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Error');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'An execution or validation error has occurred'
    );

    // Ready state after loading a valid program
    expect(simulationService.loadGCodeProgram('Square (40 mm)', validSquareProgram)).toBe(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Ready');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Virtual XY simulation engine available'
    );

    // Running state
    expect(simulationService.play()).toBe(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Running');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'G-code execution in progress'
    );

    // Paused state
    simulationService.pause();
    fixture.detectChanges();
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Paused');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Execution is paused');

    // Completed state
    for (let i = 0; i < 10; i++) {
      simulationService.step();
    }
    fixture.detectChanges();
    expect(fixture.componentInstance.simulatorStatusLabel()).toBe('Completed');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'All commands have been executed'
    );
  });
});
