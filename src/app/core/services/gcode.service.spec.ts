import { TestBed } from '@angular/core/testing';
import { DEFAULT_MACHINE_CONFIGURATION } from '../configuration/default-machine.config';
import { MachineConfiguration } from '../models';
import { GCodeService } from './gcode.service';

describe('GCodeService', () => {
  let service: GCodeService;
  const config = DEFAULT_MACHINE_CONFIGURATION; // 200 x 150 mm

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GCodeService);
  });

  describe('REQ-GCODE-001 — Shape generation & work-area boundary validation', () => {
    it('should generate valid circle G-code completely inside the work area with closed path and safe pen states', () => {
      const gcode = service.generateCircleGCode(config, { diameterMm: 40 });
      const parsed = service.parseAndValidate(gcode, config);

      expect(parsed.valid).toBe(true);
      expect(parsed.errors.length).toBe(0);

      const exec = parsed.commands.filter((c) => c.operation !== 'COMMENT');
      expect(exec[0].operation).toBe('G21');
      expect(exec[1].operation).toBe('G90');
      expect(exec[2].operation).toBe('M5');
      expect(exec[3].operation).toBe('G0');
      expect(exec[4].operation).toBe('M3');
      expect(exec[exec.length - 2].operation).toBe('M5');
      expect(exec[exec.length - 1].operation).toBe('M2');

      const g0 = exec[3];
      const g1s = exec.filter((c) => c.operation === 'G1');
      expect(g1s.length).toBe(72);

      // Start point (120, 75) and final G1 point close the loop at (120, 75)
      expect(g0.x).toBeCloseTo(120, 2);
      expect(g0.y).toBeCloseTo(75, 2);
      expect(g1s[g1s.length - 1].x).toBeCloseTo(120, 2);
      expect(g1s[g1s.length - 1].y).toBeCloseTo(75, 2);

      // Bounding box matches 40 mm diameter around centre (100, 75)
      const xs = g1s.map((c) => c.x!);
      const ys = g1s.map((c) => c.y!);
      expect(Math.min(...xs)).toBeCloseTo(80, 2);
      expect(Math.max(...xs)).toBeCloseTo(120, 2);
      expect(Math.min(...ys)).toBeCloseTo(55, 2);
      expect(Math.max(...ys)).toBeCloseTo(95, 2);
    });

    it('should generate valid square G-code completely inside the work area with closed path', () => {
      const gcode = service.generateSquareGCode(config, { sideLengthMm: 40 });
      const parsed = service.parseAndValidate(gcode, config);

      expect(parsed.valid).toBe(true);
      const exec = parsed.commands.filter((c) => c.operation !== 'COMMENT');
      expect(exec[0].operation).toBe('G21');
      expect(exec[1].operation).toBe('G90');
      expect(exec[2].operation).toBe('M5');
      expect(exec[3].operation).toBe('G0');
      expect(exec[4].operation).toBe('M3');
      expect(exec[exec.length - 2].operation).toBe('M5');
      expect(exec[exec.length - 1].operation).toBe('M2');

      const g0 = exec[3];
      const g1s = exec.filter((c) => c.operation === 'G1');
      expect(g1s.length).toBe(4);
      expect(g0.x).toBeCloseTo(80, 2);
      expect(g0.y).toBeCloseTo(55, 2);
      expect(g1s[0]).toMatchObject({ x: 120, y: 55 });
      expect(g1s[1]).toMatchObject({ x: 120, y: 95 });
      expect(g1s[2]).toMatchObject({ x: 80, y: 95 });
      expect(g1s[3]).toMatchObject({ x: 80, y: 55 });
    });

    it('should accept a circle exactly touching the work-area boundary without coordinate overflow', () => {
      // 150 mm diameter centered at (100, 75) touches Y=0 and Y=150 exactly
      const gcode = service.generateCircleGCode(config, {
        diameterMm: 150,
        center: { x: 100, y: 75 },
      });
      const parsed = service.parseAndValidate(gcode, config);

      expect(parsed.valid).toBe(true);
      expect(parsed.errors.length).toBe(0);

      const g1s = parsed.commands.filter((c) => c.operation === 'G1');
      const ys = g1s.map((c) => c.y!);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...ys)).toBeLessThanOrEqual(config.workAreaHeightMm);
      expect(Math.min(...ys)).toBeCloseTo(0, 2);
      expect(Math.max(...ys)).toBeCloseTo(150, 2);
    });

    it('should accept a square exactly touching all boundaries including origin (0, 0)', () => {
      const squareBed: MachineConfiguration = {
        ...config,
        workAreaWidthMm: 100,
        workAreaHeightMm: 100,
      };
      const gcode = service.generateSquareGCode(squareBed, {
        sideLengthMm: 100,
        center: { x: 50, y: 50 },
      });
      const parsed = service.parseAndValidate(gcode, squareBed);

      expect(parsed.valid).toBe(true);
      const g1s = parsed.commands.filter((c) => c.operation === 'G1');
      expect(g1s.length).toBe(4);
      expect(g1s[0]).toMatchObject({ x: 100, y: 0 });
      expect(g1s[1]).toMatchObject({ x: 100, y: 100 });
      expect(g1s[2]).toMatchObject({ x: 0, y: 100 });
      expect(g1s[3]).toMatchObject({ x: 0, y: 0 });
    });

    it('should adapt shape centre and bounds to custom configured work-area dimensions', () => {
      const customConfig: MachineConfiguration = {
        ...config,
        workAreaWidthMm: 120,
        workAreaHeightMm: 80,
      };
      const gcode = service.generateSquareGCode(customConfig, { sideLengthMm: 20 });
      const parsed = service.parseAndValidate(gcode, customConfig);

      expect(parsed.valid).toBe(true);
      const g1s = parsed.commands.filter((c) => c.operation === 'G1');
      // Centre is (60, 40) -> corners from (50, 30) to (70, 50)
      expect(g1s[0]).toMatchObject({ x: 70, y: 30 });
      expect(g1s[2]).toMatchObject({ x: 50, y: 50 });
    });

    it('should reject a circle exceeding the configured work area', () => {
      expect(() => service.generateCircleGCode(config, { diameterMm: 160 })).toThrow(
        /exceeds configured work area/
      );
      expect(() =>
        service.generateCircleGCode(config, { diameterMm: 40, center: { x: 10, y: 75 } })
      ).toThrow(/exceeds configured work area/);
    });

    it('should reject a square exceeding the configured work area', () => {
      expect(() => service.generateSquareGCode(config, { sideLengthMm: 160 })).toThrow(
        /exceeds configured work area/
      );
      expect(() =>
        service.generateSquareGCode(config, { sideLengthMm: 40, center: { x: 190, y: 75 } })
      ).toThrow(/exceeds configured work area/);
    });

    it('should reject zero, negative, and non-finite dimensions and centres', () => {
      // Circle invalid inputs
      expect(() => service.generateCircleGCode(config, { diameterMm: 0 })).toThrow();
      expect(() => service.generateCircleGCode(config, { diameterMm: -20 })).toThrow();
      expect(() => service.generateCircleGCode(config, { diameterMm: Number.NaN })).toThrow();
      expect(() =>
        service.generateCircleGCode(config, { diameterMm: Number.POSITIVE_INFINITY })
      ).toThrow();
      expect(() =>
        service.generateCircleGCode(config, { diameterMm: 40, center: { x: Number.NaN, y: 75 } })
      ).toThrow();
      expect(() =>
        service.generateCircleGCode(config, { diameterMm: 40, segments: Number.NaN })
      ).toThrow();

      // Square invalid inputs
      expect(() => service.generateSquareGCode(config, { sideLengthMm: 0 })).toThrow();
      expect(() => service.generateSquareGCode(config, { sideLengthMm: -15 })).toThrow();
      expect(() => service.generateSquareGCode(config, { sideLengthMm: Number.NaN })).toThrow();
      expect(() =>
        service.generateSquareGCode(config, { sideLengthMm: Number.POSITIVE_INFINITY })
      ).toThrow();
      expect(() =>
        service.generateSquareGCode(config, {
          sideLengthMm: 40,
          center: { x: 100, y: Number.NEGATIVE_INFINITY },
        })
      ).toThrow();
    });
  });

  describe('REQ-GCODE-002 — G-code parsing and validation', () => {
    it('should parse G21, G90, G0, G1, M3, M5, and M2 commands accurately', () => {
      const program = [
        'G21',
        'G90',
        'G0 X50 Y50',
        'M3',
        'G1 X90 Y50 F600',
        'M5',
        'M2',
      ].join('\n');

      const result = service.parseAndValidate(program, config);
      expect(result.valid).toBe(true);
      expect(result.commands.map((c) => c.operation)).toEqual([
        'G21',
        'G90',
        'G0',
        'M3',
        'G1',
        'M5',
        'M2',
      ]);
      expect(result.commands[2].x).toBe(50);
      expect(result.commands[2].y).toBe(50);
      expect(result.commands[4].x).toBe(90);
      expect(result.commands[4].feedRate).toBe(600);
    });

    it('should reject invalid numeric coordinates with line numbers', () => {
      const badProgram = ['G21', 'G90', 'G0 Xabc Y50', 'M2'].join('\n');
      const result = service.parseAndValidate(badProgram, config);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].lineNumber).toBe(3);
      expect(result.errors[0].message).toContain('Invalid numeric value');
    });

    it('should reject coordinates outside configured machine limits', () => {
      const outOfBoundsProgram = ['G21', 'G90', 'G0 X250 Y50', 'M2'].join('\n');
      const result = service.parseAndValidate(outOfBoundsProgram, config);

      expect(result.valid).toBe(false);
      expect(result.errors[0].lineNumber).toBe(3);
      expect(result.errors[0].message).toContain('outside machine limits');
    });

    it('should reject unsupported G-code commands', () => {
      const unsupportedProgram = ['G21', 'G90', 'G99 X10 Y10', 'M2'].join('\n');
      const result = service.parseAndValidate(unsupportedProgram, config);

      expect(result.valid).toBe(false);
      expect(result.errors[0].lineNumber).toBe(3);
      expect(result.errors[0].message).toContain('Unsupported command');
    });

    it('should reject programs missing initialization or termination commands', () => {
      const incompleteProgram = ['G0 X10 Y10', 'M3', 'G1 X20 Y10 F600', 'M5'].join('\n');
      const result = service.parseAndValidate(incompleteProgram, config);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.message.includes('G21'))).toBe(true);
      expect(result.errors.some((e) => e.message.includes('G90'))).toBe(true);
      expect(result.errors.some((e) => e.message.includes('M2'))).toBe(true);
    });
  });
});
