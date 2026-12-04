import {
  GCodeCommand,
  GCodeOperation,
  GCodeParseError,
  GCodeParseResult,
  MachineConfiguration,
} from '../models';

const SUPPORTED_COMMAND_MAP: Readonly<Record<string, GCodeOperation>> = {
  G0: 'G0',
  G00: 'G0',
  G1: 'G1',
  G01: 'G1',
  G21: 'G21',
  G90: 'G90',
  M2: 'M2',
  M02: 'M2',
  M3: 'M3',
  M03: 'M3',
  M5: 'M5',
  M05: 'M5',
};

const STRICT_NUMBER_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

export interface GCodeParseOptions {
  readonly machineConfig?: MachineConfiguration;
  readonly validateProgramStructure?: boolean;
}

/**
 * UI-independent G-code parser and validator for the Milanji Machine MVP command set.
 */
export class GCodeParser {
  parse(rawProgram: string, options: GCodeParseOptions = {}): GCodeParseResult {
    const lines = rawProgram.split(/\r?\n/);
    const commands: GCodeCommand[] = [];
    const errors: GCodeParseError[] = [];

    let hasG21 = false;
    let hasG90 = false;
    let hasM2 = false;
    let sawMotionBeforeInit = false;

    for (let i = 0; i < lines.length; i++) {
      const lineNumber = i + 1;
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (trimmed.length === 0) {
        continue;
      }

      if (trimmed.startsWith(';')) {
        commands.push({
          lineNumber,
          raw: trimmed,
          operation: 'COMMENT',
          comment: trimmed.slice(1).trim(),
        });
        continue;
      }

      if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
        commands.push({
          lineNumber,
          raw: trimmed,
          operation: 'COMMENT',
          comment: trimmed.slice(1, -1).trim(),
        });
        continue;
      }

      const { codePart, comment } = this.splitInlineComment(trimmed);
      if (codePart.length === 0) {
        commands.push({
          lineNumber,
          raw: trimmed,
          operation: 'COMMENT',
          comment,
        });
        continue;
      }

      const tokens = codePart.split(/\s+/);
      const commandToken = tokens[0].toUpperCase();
      const operation = SUPPORTED_COMMAND_MAP[commandToken];

      if (!operation) {
        errors.push({
          lineNumber,
          raw: trimmed,
          message: `Line ${lineNumber}: Unsupported command "${tokens[0]}". Supported commands: G21, G90, G0, G1, M3, M5, M2.`,
        });
        continue;
      }

      const paramTokens = tokens.slice(1);

      if (operation === 'G0' || operation === 'G1') {
        if (!hasG21 || !hasG90) {
          sawMotionBeforeInit = true;
        }
        const parsedMotion = this.parseMotionParameters(
          operation,
          paramTokens,
          lineNumber,
          trimmed,
          comment,
          options.machineConfig
        );
        if (parsedMotion.error) {
          errors.push(parsedMotion.error);
        } else if (parsedMotion.command) {
          commands.push(parsedMotion.command);
        }
      } else {
        if (paramTokens.length > 0) {
          errors.push({
            lineNumber,
            raw: trimmed,
            message: `Line ${lineNumber}: Command "${operation}" does not accept parameters ("${paramTokens.join(' ')}").`,
          });
          continue;
        }

        if (operation === 'G21') hasG21 = true;
        if (operation === 'G90') hasG90 = true;
        if (operation === 'M2') hasM2 = true;

        commands.push({
          lineNumber,
          raw: trimmed,
          operation,
          comment,
        });
      }
    }

    if (options.validateProgramStructure) {
      const executableCommands = commands.filter((c) => c.operation !== 'COMMENT');
      if (executableCommands.length === 0) {
        errors.push({
          lineNumber: 1,
          raw: '',
          message: 'Program contains no executable G-code commands.',
        });
      } else {
        if (!hasG21) {
          errors.push({
            lineNumber: 1,
            raw: '',
            message: 'Program is missing required millimeter units initialization (G21).',
          });
        }
        if (!hasG90) {
          errors.push({
            lineNumber: 1,
            raw: '',
            message: 'Program is missing required absolute positioning initialization (G90).',
          });
        }
        if (sawMotionBeforeInit) {
          errors.push({
            lineNumber: 1,
            raw: '',
            message: 'Motion commands (G0/G1) must appear after G21 and G90 initialization.',
          });
        }
        if (!hasM2) {
          errors.push({
            lineNumber: lines.length,
            raw: '',
            message: 'Program is missing required termination command (M2).',
          });
        }
      }
    }

    return {
      valid: errors.length === 0,
      commands,
      errors,
      rawProgram,
    };
  }

  private splitInlineComment(line: string): { codePart: string; comment?: string } {
    const semiIdx = line.indexOf(';');
    if (semiIdx === -1) {
      return { codePart: line.trim() };
    }
    return {
      codePart: line.slice(0, semiIdx).trim(),
      comment: line.slice(semiIdx + 1).trim(),
    };
  }

  private parseMotionParameters(
    operation: 'G0' | 'G1',
    tokens: readonly string[],
    lineNumber: number,
    raw: string,
    comment: string | undefined,
    machineConfig?: MachineConfiguration
  ): { command?: GCodeCommand; error?: GCodeParseError } {
    if (tokens.length === 0) {
      return {
        error: {
          lineNumber,
          raw,
          message: `Line ${lineNumber}: Motion command "${operation}" requires at least one coordinate (X or Y).`,
        },
      };
    }

    let x: number | undefined;
    let y: number | undefined;
    let z: number | undefined;
    let feedRate: number | undefined;

    for (const token of tokens) {
      if (token.length < 2) {
        return {
          error: {
            lineNumber,
            raw,
            message: `Line ${lineNumber}: Invalid parameter token "${token}".`,
          },
        };
      }

      const letter = token[0].toUpperCase();
      const valueText = token.slice(1);

      if (!STRICT_NUMBER_REGEX.test(valueText)) {
        return {
          error: {
            lineNumber,
            raw,
            message: `Line ${lineNumber}: Invalid numeric value "${valueText}" for parameter "${letter}".`,
          },
        };
      }

      const numValue = Number(valueText);
      if (!Number.isFinite(numValue)) {
        return {
          error: {
            lineNumber,
            raw,
            message: `Line ${lineNumber}: Non-finite numeric value for parameter "${letter}".`,
          },
        };
      }

      switch (letter) {
        case 'X':
          if (x !== undefined) {
            return {
              error: {
                lineNumber,
                raw,
                message: `Line ${lineNumber}: Duplicate X parameter.`,
              },
            };
          }
          x = numValue;
          break;
        case 'Y':
          if (y !== undefined) {
            return {
              error: {
                lineNumber,
                raw,
                message: `Line ${lineNumber}: Duplicate Y parameter.`,
              },
            };
          }
          y = numValue;
          break;
        case 'Z':
          if (z !== undefined) {
            return {
              error: {
                lineNumber,
                raw,
                message: `Line ${lineNumber}: Duplicate Z parameter.`,
              },
            };
          }
          z = numValue;
          break;
        case 'F':
          if (feedRate !== undefined) {
            return {
              error: {
                lineNumber,
                raw,
                message: `Line ${lineNumber}: Duplicate F parameter.`,
              },
            };
          }
          if (numValue <= 0) {
            return {
              error: {
                lineNumber,
                raw,
                message: `Line ${lineNumber}: Feed rate F must be greater than zero.`,
              },
            };
          }
          feedRate = numValue;
          break;
        default:
          return {
            error: {
              lineNumber,
              raw,
              message: `Line ${lineNumber}: Unsupported parameter "${letter}" on ${operation}.`,
            },
          };
      }
    }

    if (x === undefined && y === undefined) {
      return {
        error: {
          lineNumber,
          raw,
          message: `Line ${lineNumber}: Motion command "${operation}" must specify X and/or Y coordinates.`,
        },
      };
    }

    if (machineConfig) {
      if (x !== undefined && (x < 0 || x > machineConfig.workAreaWidthMm)) {
        return {
          error: {
            lineNumber,
            raw,
            message: `Line ${lineNumber}: X coordinate ${x} mm is outside machine limits [0, ${machineConfig.workAreaWidthMm}] mm.`,
          },
        };
      }
      if (y !== undefined && (y < 0 || y > machineConfig.workAreaHeightMm)) {
        return {
          error: {
            lineNumber,
            raw,
            message: `Line ${lineNumber}: Y coordinate ${y} mm is outside machine limits [0, ${machineConfig.workAreaHeightMm}] mm.`,
          },
        };
      }
    }

    return {
      command: {
        lineNumber,
        raw,
        operation,
        x,
        y,
        z,
        feedRate,
        comment,
      },
    };
  }
}
