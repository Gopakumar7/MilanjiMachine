export type DesignCategory = 'Floral' | 'Traditional' | 'Geometric' | 'Motifs';

export type DesignComplexity = 'Low' | 'Medium' | 'High';

export type DesignOrientation = 'Portrait' | 'Landscape' | 'Square' | 'Radial';

export type ApplicationRegion =
  | 'Palm Center'
  | 'Back of Hand'
  | 'Wrist Band'
  | 'Finger Strip'
  | 'Forearm Panel'
  | 'Custom';

export interface DimensionsMm {
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface DesignMetadata {
  readonly complexity: DesignComplexity;
  readonly recommendedSize: DimensionsMm;
  readonly minimumSize: DimensionsMm;
  readonly minimumFeatureSizeMm: number;
  readonly lineSpacingMm: number;
  readonly pathDensity: number;
  readonly suggestedApplicationRegion: ApplicationRegion;
  readonly orientation: DesignOrientation;
  readonly colourLayers: readonly string[];
}

export interface Design {
  readonly id: string;
  readonly name: string;
  readonly category: DesignCategory;
  readonly description: string;
  readonly previewSvgPath?: string;
  readonly previewMarkup?: string;
  readonly createdAt: string;
  readonly tags: readonly string[];
  readonly metadata: DesignMetadata;
}
