import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MACHINE_CONFIG_STORAGE_KEY } from '../../core/constants/app.constants';
import { SIMULATION_SPEED_OPTIONS } from '../../core/models';
import { MachineConfigurationService, SimulationService } from '../../core/services';
import { MachineSimulatorComponent } from './machine-simulator.component';

describe('MachineSimulatorComponent', () => {
  beforeEach(async () => {
    globalThis.localStorage?.removeItem(MACHINE_CONFIG_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [MachineSimulatorComponent],
    }).compileComponents();
    TestBed.inject(MachineConfigurationService).resetToDefaults();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render dynamic SVG viewBox derived from MachineConfigurationService', () => {
    const configService = TestBed.inject(MachineConfigurationService);
    configService.updateConfiguration({ workAreaWidthMm: 280, workAreaHeightMm: 190 });

    const fixture = TestBed.createComponent(MachineSimulatorComponent);
    fixture.detectChanges();

    // ViewBox includes axis margins (-18, -10, width + 28, height + 28)
    expect(fixture.componentInstance.svgViewBox()).toBe('-18 -10 308 218');
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg.machine-bed-svg');
    expect(svg?.getAttribute('viewBox')).toBe('-18 -10 308 218');
  });

  it('should load circle and square G-code programs and update control states', () => {
    const fixture = TestBed.createComponent(MachineSimulatorComponent);
    const component = fixture.componentInstance;
    const simService = TestBed.inject(SimulationService);
    fixture.detectChanges();

    // Initially no program loaded: Play, Pause, Step, Reset disabled
    expect(component.canPlay()).toBe(false);
    expect(component.canPause()).toBe(false);
    expect(component.canStep()).toBe(false);
    expect(component.canReset()).toBe(false);

    // Load Circle
    component.onDrawCircle();
    fixture.detectChanges();
    expect(simService.state().activeProgramName).toBe('Circle (40 mm)');
    expect(component.gcodeCommands().length).toBeGreaterThan(10);
    expect(component.canPlay()).toBe(true);
    expect(component.canStep()).toBe(true);
    expect(component.canPause()).toBe(false);

    // Load Square and step once
    component.onDrawSquare();
    component.onStep();
    fixture.detectChanges();
    expect(simService.state().activeProgramName).toBe('Square (40 mm)');
    expect(component.canReset()).toBe(true);

    // Verify status panel displays pen state and distances
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Pen State');
    expect(text).toContain('Draw Distance');
    expect(text).toContain('Travel Distance');
    expect(text).toContain('Estimated Execution Time');
  });

  it('should highlight active G-code line across run, pause, resume, completion, and clear on reset', () => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(1);
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(MachineSimulatorComponent);
    const component = fixture.componentInstance;
    const simService = TestBed.inject(SimulationService);
    const el = fixture.nativeElement as HTMLElement;

    component.onDrawSquare();
    fixture.detectChanges();

    // Before execution starts, no line is highlighted
    expect(el.querySelector('.gcode-line--active')).toBeNull();

    // Start playing and advance into the first drawing command
    component.onSelectSpeed(1);
    component.onPlay();
    simService.advanceByDeltaTime(5.0);
    fixture.detectChanges();

    const runningActiveLine = el.querySelector('.gcode-line--active');
    expect(runningActiveLine).not.toBeNull();
    const runningLineText = runningActiveLine?.textContent ?? '';
    expect(runningLineText).toContain('G1');

    // Pause preserves the exact highlighted line
    component.onPause();
    fixture.detectChanges();
    const pausedActiveLine = el.querySelector('.gcode-line--active');
    expect(pausedActiveLine?.textContent).toBe(runningLineText);

    // Resume continues advancing highlight through completion
    component.onPlay();
    simService.advanceByDeltaTime(30.0);
    fixture.detectChanges();
    expect(simService.state().status).toBe('completed');
    const finalActiveLine = el.querySelector('.gcode-line--active');
    expect(finalActiveLine?.textContent).toContain('M2');

    // Reset clears active highlight
    component.onReset();
    fixture.detectChanges();
    expect(el.querySelector('.gcode-line--active')).toBeNull();
    expect(simService.state().status).toBe('ready');
  });

  it('should update simulation speed via all toolbar speed buttons and pause cleanly on destroy', () => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(99);
    const cafSpy = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(MachineSimulatorComponent);
    const component = fixture.componentInstance;
    const simService = TestBed.inject(SimulationService);
    const el = fixture.nativeElement as HTMLElement;

    component.onDrawSquare();
    fixture.detectChanges();

    const speedButtons = Array.from(el.querySelectorAll<HTMLButtonElement>('.speed-pill'));
    expect(speedButtons.length).toBe(SIMULATION_SPEED_OPTIONS.length);

    speedButtons.forEach((btn, idx) => {
      btn.click();
      fixture.detectChanges();
      expect(simService.state().playbackSpeedMultiplier).toBe(SIMULATION_SPEED_OPTIONS[idx]);
      expect(btn.classList.contains('speed-pill--active')).toBe(true);
    });

    // Running simulation is paused and RAF cancelled on component destroy
    component.onPlay();
    fixture.destroy();
    expect(simService.state().status).toBe('paused');
    expect(cafSpy).toHaveBeenCalledWith(99);
  });
});
