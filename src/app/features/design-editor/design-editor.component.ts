import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { SvgImportService } from '../../core/services';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import {
  BadgeTone,
  StatusBadgeComponent,
} from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-design-editor',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './design-editor.component.html',
  styleUrl: './design-editor.component.css',
})
export class DesignEditorComponent implements OnDestroy {
  private readonly svgImportService = inject(SvgImportService);

  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  private readonly previewImgRef = viewChild<ElementRef<HTMLImageElement>>('previewImg');

  private activeObjectUrl: string | null = null;

  readonly importStatus = this.svgImportService.status;
  readonly importedDesign = this.svgImportService.importedDesign;
  readonly validationErrors = this.svgImportService.errors;
  readonly selectedFileName = this.svgImportService.selectedFileName;
  readonly isDragOver = signal(false);

  readonly maxFileSizeMb = computed(() =>
    (this.svgImportService.maxFileSizeBytes / (1024 * 1024)).toFixed(0)
  );

  readonly statusBadge = computed<{ label: string; tone: BadgeTone }>(() => {
    switch (this.importStatus()) {
      case 'processing':
        return { label: 'Processing SVG', tone: 'info' };
      case 'success':
        return { label: 'SVG Imported', tone: 'success' };
      case 'error':
        return { label: 'Validation Failed', tone: 'danger' };
      case 'idle':
      default:
        return { label: 'No File Selected', tone: 'neutral' };
    }
  });

  readonly widthDisplay = computed(() => {
    const design = this.importedDesign();
    if (!design) {
      return '—';
    }
    if (design.explicitWidth) {
      const unit = design.explicitWidth.unit === 'unitless' ? 'source units' : design.explicitWidth.unit;
      return `${design.explicitWidth.value} ${unit} (explicit)`;
    }
    if (design.viewBox) {
      return `${design.viewBox.width} source units (inferred from viewBox)`;
    }
    return 'Not specified';
  });

  readonly heightDisplay = computed(() => {
    const design = this.importedDesign();
    if (!design) {
      return '—';
    }
    if (design.explicitHeight) {
      const unit = design.explicitHeight.unit === 'unitless' ? 'source units' : design.explicitHeight.unit;
      return `${design.explicitHeight.value} ${unit} (explicit)`;
    }
    if (design.viewBox) {
      return `${design.viewBox.height} source units (inferred from viewBox)`;
    }
    return 'Not specified';
  });

  readonly viewBoxDisplay = computed(() => {
    const design = this.importedDesign();
    return design?.viewBox ? design.viewBox.raw : 'Not specified';
  });

  readonly aspectRatioDisplay = computed(() => {
    const design = this.importedDesign();
    if (!design || design.aspectRatio === null) {
      return 'Not available';
    }
    return `${design.aspectRatio.toFixed(2)} : 1 (${design.orientation})`;
  });

  readonly dimensionBasisNote = computed(() => {
    const design = this.importedDesign();
    if (!design) {
      return '';
    }
    switch (design.dimensionSource) {
      case 'explicit':
        return 'Explicit SVG width/height attributes detected. Source dimensions are not assumed to be millimetres.';
      case 'viewBox':
        return 'No explicit width/height attributes; dimensions are inferred from viewBox in source coordinates.';
      case 'mixed':
        return 'Partial explicit dimension detected; missing axis inferred from viewBox in source coordinates.';
      case 'unspecified':
      default:
        return 'Neither explicit dimensions nor viewBox were provided in the source SVG.';
    }
  });

  constructor() {
    effect(() => {
      const design = this.importedDesign();
      const imgEl = this.previewImgRef()?.nativeElement;
      this.revokeActiveObjectUrl();

      if (!design || !imgEl) {
        if (imgEl) {
          imgEl.removeAttribute('src');
        }
        return;
      }

      // Safe sandboxed preview via <img> (SVG scripts and external loads cannot execute inside <img>).
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blob = new Blob([design.previewSvgMarkup], { type: 'image/svg+xml' });
        this.activeObjectUrl = URL.createObjectURL(blob);
        imgEl.src = this.activeObjectUrl;
      } else {
        imgEl.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(design.previewSvgMarkup)}`;
      }
    });
  }

  triggerFileDialog(): void {
    this.fileInputRef()?.nativeElement.click();
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      await this.handleFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.handleFile(file);
    }
  }

  onRemoveDesign(): void {
    this.revokeActiveObjectUrl();
    this.svgImportService.clearImport();
  }

  async handleFile(file: File): Promise<void> {
    await this.svgImportService.importFile(file);
  }

  ngOnDestroy(): void {
    this.revokeActiveObjectUrl();
  }

  private revokeActiveObjectUrl(): void {
    if (
      this.activeObjectUrl &&
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      URL.revokeObjectURL(this.activeObjectUrl);
    }
    this.activeObjectUrl = null;
  }
}
