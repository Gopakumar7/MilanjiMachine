import { Injectable } from '@angular/core';
import {
  GCodeCommand,
  GCodeParseResult,
  MachineConfiguration,
  Point2D,
  VectorPath,
} from '../models';
import {
  CircleDesignOptions,
  GCodeParser,
  generateCircleVectorPaths,
  generateSquareVectorPaths,
  isPointWithinWorkArea,
  SquareDesignOptions,
} from '../utils';

/**
 * Provides G-code generation from vector paths and structured G-code parsing/validation.
 * Uses logical simulation pen conventions (M3 = Pen Down, M5 = Pen Up).
 */
@Injectable({
  providedIn: 'root',
})
export class GCodeService {
  private readonly parser = new GCodeParser();

  generateCircleGCode(config: MachineConfiguration, options: CircleDesignOptions = {}): string {
    const paths = generateCircleVectorPaths(config, options);
    const diameter = options.diameterMm ?? 40;
    return this.generateProgramFromVectorPaths(
      paths,
      config,
      `Test Design: Circle (${diameter} mm diameter)`
    );
  }

  generateSquareGCode(config: MachineConfiguration, options: SquareDesignOptions = {}): string {
    const paths = generateSquareVectorPaths(config, options);
    const side = options.sideLengthMm ?? 40;
    return this.generateProgramFromVectorPaths(
      paths,
      config,
      `Test Design: Square (${side} mm side)`
    );
  }

  /**
   * Validates path bounds and compiles vector paths into a safe, readable G-code program.
   */
  generateProgramFromVectorPaths(
    paths: readonly VectorPath[],
    config: MachineConfiguration,
    programTitle = 'Generated Vector Program'
  ): string {
    if (
      !Number.isFinite(config.workAreaWidthMm) ||
      !Number.isFinite(config.workAreaHeightMm) ||
      config.workAreaWidthMm <= 0 ||
      config.workAreaHeightMm <= 0
    ) {
      throw new Error('Cannot generate G-code: machine work area dimensions must be positive.');
    }

    if (!Number.isFinite(config.drawingSpeedMmPerMin) || config.drawingSpeedMmPerMin <= 0) {
      throw new Error('Cannot generate G-code: drawing speed must be a positive number.');
    }

    if (paths.length === 0) {
      throw new Error('Cannot generate G-code: no vector paths provided.');
    }

    for (const path of paths) {
      if (path.points.length < 2) {
        throw new Error(`Vector path "${path.id}" must contain at least two points.`);
      }
      for (const pt of path.points) {
        if (!isPointWithinWorkArea(pt, config.workAreaWidthMm, config.workAreaHeightMm)) {
          throw new Error(
            `Path "${path.id}" contains out-of-bounds point (${pt.x}, ${pt.y}) for work area ${config.workAreaWidthMm} × ${config.workAreaHeightMm} mm.`
          );
        }
      }
    }

    const lines: string[] = [
      `; Milanji Machine — ${programTitle}`,
      `; Work Area (Example): ${config.workAreaWidthMm} x ${config.workAreaHeightMm} mm`,
      'G21 ; Set units to millimetres',
      'G90 ; Use absolute positioning',
      'M5 ; Ensure pen is up (safe start)',
    ];

    const drawFeedRate = Math.round(config.drawingSpeedMmPerMin);
    let lastPos: Point2D = { x: 0, y: 0 };

    for (let pathIdx = 0; pathIdx < paths.length; pathIdx++) {
      const path = paths[pathIdx];
      const start = path.points[0];

      lines.push(`; Path ${pathIdx + 1}: ${path.id}`);

      if (!this.isSamePoint(lastPos, start)) {
        lines.push(`G0 X${this.fmt(start.x)} Y${this.fmt(start.y)}`);
        lastPos = start;
      }

      lines.push('M3 ; Pen down (simulation convention)');

      let emittedFeedRate = false;
      for (let i = 1; i < path.points.length; i++) {
        const pt = path.points[i];
        if (this.isSamePoint(lastPos, pt)) {
          continue;
        }
        const feedSuffix = emittedFeedRate ? '' : ` F${drawFeedRate}`;
        lines.push(`G1 X${this.fmt(pt.x)} Y${this.fmt(pt.y)}${feedSuffix}`);
        emittedFeedRate = true;
        lastPos = pt;
      }

      lines.push('M5 ; Pen up');
    }

    lines.push('M2 ; End of program');
    return lines.join('\n');
  }

  /**
   * Parses G-code text into structured commands and validates syntax, coordinates,
   * machine limits, and program structure.
   */
  parseAndValidate(rawGCode: string, machineConfig: MachineConfiguration): GCodeParseResult {
    return this.parser.parse(rawGCode, {
      machineConfig,
      validateProgramStructure: true,
    });
  }

  /**
   * Parses G-code lines without requiring full program headers/M2 (useful for fragment parsing).
   */
  parseGCode(rawGCode: string, machineConfig?: MachineConfiguration): GCodeParseResult {
    return this.parser.parse(rawGCode, {
      machineConfig,
      validateProgramStructure: false,
    });
  }

  formatCommands(commands: readonly GCodeCommand[]): string {
    return commands.map((command) => command.raw).join('\n');
  }

  private fmt(value: number): string {
    return value.toFixed(2);
  }

  private isSamePoint(a: Point2D, b: Point2D, epsilon = 1e-4): boolean {
    return Math.abs(a.x - b.x) < epsilon && Math.abs(a.y - b.y) < epsilon;
  }
}
