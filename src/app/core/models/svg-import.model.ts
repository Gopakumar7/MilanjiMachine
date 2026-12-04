export type SvgImportStatus = 'idle' | 'processing' | 'success' | 'error';

export type SvgDimensionSource = 'explicit' | 'viewBox' | 'mixed' | 'unspecified';

export type SvgOrientation = 'Landscape' | 'Portrait' | 'Square' | 'Unknown';

export interface SvgLengthValue {
  readonly value: number;
  readonly unit: string;
  readonly raw: string;
}

export interface SvgViewBox {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
  readonly raw: string;
}

export interface SvgValidationError {
  readonly code:
    | 'INVALID_EXTENSION'
    | 'FILE_TOO_LARGE'
    | 'EMPTY_FILE'
    | 'INVALID_XML'
    | 'INVALID_ROOT_ELEMENT'
    | 'UNSAFE_ELEMENT'
    | 'UNSAFE_ATTRIBUTE'
    | 'EXTERNAL_REFERENCE'
    | 'UNSAFE_STYLE'
    | 'INVALID_VIEWBOX'
    | 'READ_ERROR';
  readonly message: string;
}

export interface ImportedSvgDesign {
  readonly fileName: string;
  readonly fileSizeBytes: number;
  readonly previewSvgMarkup: string;
  readonly explicitWidth: SvgLengthValue | null;
  readonly explicitHeight: SvgLengthValue | null;
  readonly sourceWidth: number | null;
  readonly sourceHeight: number | null;
  readonly sourceUnitLabel: string;
  readonly dimensionSource: SvgDimensionSource;
  readonly viewBox: SvgViewBox | null;
  readonly aspectRatio: number | null;
  readonly orientation: SvgOrientation;
  readonly importedAt: string;
  readonly validationStatus: 'valid';
}

export interface SvgImportResult {
  readonly valid: boolean;
  readonly design: ImportedSvgDesign | null;
  readonly errors: readonly SvgValidationError[];
}
