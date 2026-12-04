import { computed, Injectable, signal } from '@angular/core';
import { DESIGN_CATEGORIES } from '../constants/app.constants';
import { Design, DesignCategory } from '../models';

const SAMPLE_DESIGNS: readonly Design[] = [
  {
    id: 'des-lotus-mandala-01',
    name: 'Lotus Centerpiece Mandala',
    category: 'Floral',
    description:
      'Symmetrical eight-petal lotus motif suitable for validating radial symmetry and gentle curve spacing.',
    previewSvgPath: '/assets/designs/sample-lotus-motif.svg',
    createdAt: '2026-12-01',
    tags: ['lotus', 'radial', 'centerpiece'],
    metadata: {
      complexity: 'Medium',
      recommendedSize: { widthMm: 65, heightMm: 65 },
      minimumSize: { widthMm: 40, heightMm: 40 },
      minimumFeatureSizeMm: 1.5,
      lineSpacingMm: 2.2,
      pathDensity: 0.42,
      suggestedApplicationRegion: 'Palm Center',
      orientation: 'Radial',
      colourLayers: ['Natural Henna Primary'],
    },
  },
  {
    id: 'des-paisley-vine-02',
    name: 'Classic Paisley Trail',
    category: 'Traditional',
    description:
      'Curved paisley teardrop paired with trailing leaf strokes for testing continuous contour transitions.',
    createdAt: '2026-12-01',
    tags: ['paisley', 'contour', 'heritage'],
    metadata: {
      complexity: 'High',
      recommendedSize: { widthMm: 85, heightMm: 50 },
      minimumSize: { widthMm: 55, heightMm: 34 },
      minimumFeatureSizeMm: 1.2,
      lineSpacingMm: 1.8,
      pathDensity: 0.68,
      suggestedApplicationRegion: 'Back of Hand',
      orientation: 'Landscape',
      colourLayers: ['Natural Henna Primary'],
    },
  },
  {
    id: 'des-jaali-grid-03',
    name: 'Diamond Jaali Lattice',
    category: 'Geometric',
    description:
      'Intersecting diagonal lattice with centered dot markers, ideal for calibrating XY repeatability.',
    createdAt: '2026-12-02',
    tags: ['jaali', 'lattice', 'calibration'],
    metadata: {
      complexity: 'Low',
      recommendedSize: { widthMm: 70, heightMm: 45 },
      minimumSize: { widthMm: 45, heightMm: 30 },
      minimumFeatureSizeMm: 1.8,
      lineSpacingMm: 3.0,
      pathDensity: 0.35,
      suggestedApplicationRegion: 'Wrist Band',
      orientation: 'Landscape',
      colourLayers: ['Natural Henna Primary'],
    },
  },
  {
    id: 'des-peacock-feather-04',
    name: 'Minimal Peacock Crest',
    category: 'Motifs',
    description:
      'Stylized peacock eye motif designed as a compact accent pattern with balanced negative space.',
    createdAt: '2026-12-02',
    tags: ['peacock', 'motif', 'accent'],
    metadata: {
      complexity: 'Medium',
      recommendedSize: { widthMm: 55, heightMm: 75 },
      minimumSize: { widthMm: 38, heightMm: 52 },
      minimumFeatureSizeMm: 1.4,
      lineSpacingMm: 2.0,
      pathDensity: 0.51,
      suggestedApplicationRegion: 'Forearm Panel',
      orientation: 'Portrait',
      colourLayers: ['Natural Henna Primary'],
    },
  },
  {
    id: 'des-marigold-band-05',
    name: 'Marigold Wrist Cuff',
    category: 'Floral',
    description:
      'Repeating floral band composed of scalloped petals and dotted borders for linear strip alignment.',
    createdAt: '2026-12-03',
    tags: ['cuff', 'floral', 'repeating'],
    metadata: {
      complexity: 'Medium',
      recommendedSize: { widthMm: 110, heightMm: 28 },
      minimumSize: { widthMm: 80, heightMm: 22 },
      minimumFeatureSizeMm: 1.5,
      lineSpacingMm: 2.4,
      pathDensity: 0.46,
      suggestedApplicationRegion: 'Wrist Band',
      orientation: 'Landscape',
      colourLayers: ['Natural Henna Primary'],
    },
  },
  {
    id: 'des-chevron-finger-06',
    name: 'Chevron Finger Band',
    category: 'Geometric',
    description:
      'Clean angular chevrons with uniform spacing tailored for narrow application zones.',
    createdAt: '2026-12-03',
    tags: ['chevron', 'minimal', 'finger'],
    metadata: {
      complexity: 'Low',
      recommendedSize: { widthMm: 20, heightMm: 55 },
      minimumSize: { widthMm: 14, heightMm: 38 },
      minimumFeatureSizeMm: 1.6,
      lineSpacingMm: 2.5,
      pathDensity: 0.3,
      suggestedApplicationRegion: 'Finger Strip',
      orientation: 'Portrait',
      colourLayers: ['Natural Henna Primary'],
    },
  },
];

@Injectable({
  providedIn: 'root',
})
export class DesignLibraryService {
  private readonly designsState = signal<readonly Design[]>(SAMPLE_DESIGNS);
  private readonly selectedCategoryState = signal<DesignCategory | 'All'>('All');

  readonly categories: readonly DesignCategory[] = DESIGN_CATEGORIES;
  readonly designs = this.designsState.asReadonly();
  readonly selectedCategory = this.selectedCategoryState.asReadonly();

  readonly filteredDesigns = computed(() => {
    const category = this.selectedCategoryState();
    const all = this.designsState();
    if (category === 'All') {
      return all;
    }
    return all.filter((design) => design.category === category);
  });

  getAllDesigns(): readonly Design[] {
    return this.designsState();
  }

  getDesignsByCategory(category: DesignCategory | 'All'): readonly Design[] {
    if (category === 'All') {
      return this.designsState();
    }
    return this.designsState().filter((design) => design.category === category);
  }

  getDesignById(id: string): Design | undefined {
    return this.designsState().find((design) => design.id === id);
  }

  setCategoryFilter(category: DesignCategory | 'All'): void {
    this.selectedCategoryState.set(category);
  }

  /**
   * Boundary reserved for future SVG import & validation pipeline.
   * Currently returns a structured placeholder response without parsing SVG files.
   */
  prepareSvgImportPlaceholder(fileName: string): { accepted: boolean; message: string } {
    return {
      accepted: false,
      message: `SVG import for "${fileName}" is deferred to a later Phase 1 milestone.`,
    };
  }
}
