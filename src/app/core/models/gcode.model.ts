export type GCodeOperation =
  | 'G0'
  | 'G1'
  | 'G2'
  | 'G3'
  | 'G20'
  | 'G21'
  | 'G28'
  | 'G90'
  | 'G91'
  | 'M2'
  | 'M3'
  | 'M5'
  | 'COMMENT';

export interface GCodeCommand {
  readonly lineNumber: number;
  readonly raw: string;
  readonly operation: GCodeOperation;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly feedRate?: number;
  readonly comment?: string;
}

export interface GCodeParseError {
  readonly lineNumber: number;
  readonly raw: string;
  readonly message: string;
}

export interface GCodeParseResult {
  readonly valid: boolean;
  readonly commands: readonly GCodeCommand[];
  readonly errors: readonly GCodeParseError[];
  readonly rawProgram: string;
}
