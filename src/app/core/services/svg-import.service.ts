import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import {
  ImportedSvgDesign,
  SvgDimensionSource,
  SvgImportResult,
  SvgImportStatus,
  SvgLengthValue,
  SvgOrientation,
  SvgValidationError,
  SvgViewBox,
} from '../models';

export const DEFAULT_MAX_SVG_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const SVG_MAX_FILE_SIZE_BYTES = new InjectionToken<number>('SVG_MAX_FILE_SIZE_BYTES', {
  providedIn: 'root',
  factory: () => DEFAULT_MAX_SVG_FILE_SIZE_BYTES,
});

const UNSAFE_ELEMENTS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'applet',
  'audio',
  'video',
  'canvas',
  'animate',
  'animatemotion',
  'animatetransform',
  'set',
  'handler',
  'listener',
]);

const URL_BEARING_ATTRIBUTES = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'data']);

const CSS_URL_REGEX = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
const CSS_IMPORT_REGEX = /@import\b/i;
const UNSAFE_PROTOCOL_REGEX = /^\s*(?:javascript|vbscript|data|file|https?):/i;
const LENGTH_REGEX = /^\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-zA-Z%]*)\s*$/;

@Injectable({
  providedIn: 'root',
})
export class SvgImportService {
  readonly maxFileSizeBytes = inject(SVG_MAX_FILE_SIZE_BYTES);

  private readonly statusState = signal<SvgImportStatus>('idle');
  private readonly importedDesignState = signal<ImportedSvgDesign | null>(null);
  private readonly errorsState = signal<readonly SvgValidationError[]>([]);
  private readonly selectedFileNameState = signal<string | null>(null);

  readonly status = this.statusState.asReadonly();
  readonly importedDesign = this.importedDesignState.asReadonly();
  readonly errors = this.errorsState.asReadonly();
  readonly selectedFileName = this.selectedFileNameState.asReadonly();

  async importFile(file: File): Promise<SvgImportResult> {
    this.statusState.set('processing');
    this.selectedFileNameState.set(file.name);
    this.errorsState.set([]);

    const preflightErrors = this.validateFileMetadata(file.name, file.size, this.maxFileSizeBytes);
    if (preflightErrors.length > 0) {
      return this.recordFailure(preflightErrors);
    }

    let text: string;
    try {
      text = await this.readFileAsText(file);
    } catch {
      return this.recordFailure([
        {
          code: 'READ_ERROR',
          message: `Unable to read file "${file.name}". Please try selecting the file again.`,
        },
      ]);
    }

    const result = this.validateSvgContent(file.name, text, file.size, this.maxFileSizeBytes);
    if (!result.valid || !result.design) {
      return this.recordFailure(result.errors);
    }

    this.importedDesignState.set(result.design);
    this.errorsState.set([]);
    this.statusState.set('success');
    return result;
  }

  /**
   * Pure validation and metadata extraction for SVG content.
   * Rejects invalid or unsafe files without silently mutating them.
   */
  validateSvgContent(
    fileName: string,
    rawContent: string,
    fileSizeBytes: number = new Blob([rawContent]).size,
    maxSizeBytes: number = this.maxFileSizeBytes
  ): SvgImportResult {
    const errors: SvgValidationError[] = [];

    errors.push(...this.validateFileMetadata(fileName, fileSizeBytes, maxSizeBytes));

    const trimmed = rawContent.trim();
    if (trimmed.length === 0) {
      errors.push({
        code: 'EMPTY_FILE',
        message: 'The selected SVG file is empty.',
      });
    }

    if (errors.length > 0) {
      return { valid: false, design: null, errors };
    }

    if (/<!ENTITY\b/i.test(trimmed)) {
      return {
        valid: false,
        design: null,
        errors: [
          {
            code: 'UNSAFE_ELEMENT',
            message: 'XML ENTITY declarations are not permitted in uploaded SVG files.',
          },
        ],
      };
    }

    if (/<\?xml-stylesheet\b/i.test(trimmed)) {
      return {
        valid: false,
        design: null,
        errors: [
          {
            code: 'EXTERNAL_REFERENCE',
            message: 'External xml-stylesheet processing instructions are not permitted.',
          },
        ],
      };
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');

    if (this.hasXmlParseError(doc)) {
      return {
        valid: false,
        design: null,
        errors: [
          {
            code: 'INVALID_XML',
            message: 'The file does not contain well-formed XML and could not be parsed.',
          },
        ],
      };
    }

    const root = doc.documentElement;
    if (!root || root.localName !== 'svg') {
      return {
        valid: false,
        design: null,
        errors: [
          {
            code: 'INVALID_ROOT_ELEMENT',
            message: `Expected an <svg> root element, but found <${root?.localName ?? 'unknown'}>.`,
          },
        ],
      };
    }

    if (root.namespaceURI && root.namespaceURI !== 'http://www.w3.org/2000/svg') {
      return {
        valid: false,
        design: null,
        errors: [
          {
            code: 'INVALID_ROOT_ELEMENT',
            message: `Unsupported SVG root namespace "${root.namespaceURI}".`,
          },
        ],
      };
    }

    const securityErrors = this.inspectSecurity(root);
    if (securityErrors.length > 0) {
      return { valid: false, design: null, errors: securityErrors };
    }

    const rawViewBox = root.getAttribute('viewBox');
    let viewBox: SvgViewBox | null = null;
    if (rawViewBox !== null && rawViewBox.trim().length > 0) {
      viewBox = this.parseViewBox(rawViewBox);
      if (!viewBox) {
        return {
          valid: false,
          design: null,
          errors: [
            {
              code: 'INVALID_VIEWBOX',
              message: `Invalid SVG viewBox attribute "${rawViewBox}". Expected four numbers with positive width and height.`,
            },
          ],
        };
      }
    }

    const explicitWidth = this.parseLengthAttribute(root.getAttribute('width'));
    const explicitHeight = this.parseLengthAttribute(root.getAttribute('height'));

    const { sourceWidth, sourceHeight, sourceUnitLabel, dimensionSource } =
      this.resolveSourceDimensions(explicitWidth, explicitHeight, viewBox);

    const aspectRatio =
      sourceWidth !== null && sourceHeight !== null && sourceHeight > 0
        ? sourceWidth / sourceHeight
        : null;

    const orientation = this.determineOrientation(aspectRatio);
    const previewSvgMarkup = this.buildSafePreviewMarkup(root, explicitWidth, explicitHeight, viewBox);

    const design: ImportedSvgDesign = {
      fileName,
      fileSizeBytes,
      previewSvgMarkup,
      explicitWidth,
      explicitHeight,
      sourceWidth,
      sourceHeight,
      sourceUnitLabel,
      dimensionSource,
      viewBox,
      aspectRatio,
      orientation,
      importedAt: new Date().toISOString(),
      validationStatus: 'valid',
    };

    return {
      valid: true,
      design,
      errors: [],
    };
  }

  clearImport(): void {
    this.importedDesignState.set(null);
    this.errorsState.set([]);
    this.selectedFileNameState.set(null);
    this.statusState.set('idle');
  }

  private recordFailure(errors: readonly SvgValidationError[]): SvgImportResult {
    this.importedDesignState.set(null);
    this.errorsState.set(errors);
    this.statusState.set('error');
    return { valid: false, design: null, errors };
  }

  private validateFileMetadata(
    fileName: string,
    fileSizeBytes: number,
    maxSizeBytes: number
  ): SvgValidationError[] {
    const errors: SvgValidationError[] = [];

    if (!fileName.toLowerCase().endsWith('.svg')) {
      errors.push({
        code: 'INVALID_EXTENSION',
        message: `Unsupported file "${fileName}". Only .svg files are supported.`,
      });
    }

    if (fileSizeBytes === 0) {
      errors.push({
        code: 'EMPTY_FILE',
        message: `File "${fileName}" is empty (0 bytes).`,
      });
    } else if (fileSizeBytes > maxSizeBytes) {
      const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(1);
      errors.push({
        code: 'FILE_TOO_LARGE',
        message: `File "${fileName}" exceeds the maximum allowed size of ${limitMb} MB.`,
      });
    }

    return errors;
  }

  private hasXmlParseError(doc: Document): boolean {
    if (!doc.documentElement) {
      return true;
    }
    if (doc.documentElement.localName === 'parsererror') {
      return true;
    }
    return doc.getElementsByTagName('parsererror').length > 0;
  }

  private inspectSecurity(root: Element): SvgValidationError[] {
    const errors: SvgValidationError[] = [];
    const elements: Element[] = [root, ...Array.from(root.getElementsByTagName('*'))];

    for (const el of elements) {
      const tagLower = el.localName.toLowerCase();

      if (UNSAFE_ELEMENTS.has(tagLower)) {
        errors.push({
          code: 'UNSAFE_ELEMENT',
          message: `Disallowed SVG element <${el.localName}> detected.`,
        });
        continue;
      }

      if (tagLower === 'style') {
        const cssText = el.textContent ?? '';
        const styleErr = this.validateCssText(cssText, '<style> element');
        if (styleErr) {
          errors.push(styleErr);
        }
      }

      for (const attr of Array.from(el.attributes)) {
        const nameLower = attr.name.toLowerCase();
        const localLower = attr.localName.toLowerCase();
        const value = attr.value.trim();

        // Standard XML namespace declarations (e.g., xmlns="http://www.w3.org/2000/svg") are not external fetches.
        if (nameLower === 'xmlns' || nameLower.startsWith('xmlns:')) {
          continue;
        }

        if (nameLower.startsWith('on') || localLower.startsWith('on')) {
          errors.push({
            code: 'UNSAFE_ATTRIBUTE',
            message: `Event-handler attribute "${attr.name}" is not permitted on <${el.localName}>.`,
          });
          continue;
        }

        if (URL_BEARING_ATTRIBUTES.has(nameLower) || URL_BEARING_ATTRIBUTES.has(localLower)) {
          if (!value.startsWith('#')) {
            errors.push({
              code: 'EXTERNAL_REFERENCE',
              message: `External resource reference in "${attr.name}" ("${value}") is not permitted.`,
            });
          }
          continue;
        }

        if (nameLower === 'style') {
          const inlineErr = this.validateCssText(value, `style attribute on <${el.localName}>`);
          if (inlineErr) {
            errors.push(inlineErr);
          }
          continue;
        }

        if (UNSAFE_PROTOCOL_REGEX.test(value)) {
          errors.push({
            code: 'EXTERNAL_REFERENCE',
            message: `Unsafe or external URI in attribute "${attr.name}" on <${el.localName}> is not permitted.`,
          });
          continue;
        }

        if (value.toLowerCase().includes('url(')) {
          const urlErr = this.validateCssUrls(value, `attribute "${attr.name}" on <${el.localName}>`);
          if (urlErr) {
            errors.push(urlErr);
          }
        }
      }
    }

    return errors;
  }

  private validateCssText(cssText: string, location: string): SvgValidationError | null {
    if (CSS_IMPORT_REGEX.test(cssText)) {
      return {
        code: 'UNSAFE_STYLE',
        message: `CSS @import is not permitted inside ${location}.`,
      };
    }

    if (/javascript\s*:|expression\s*\(/i.test(cssText)) {
      return {
        code: 'UNSAFE_STYLE',
        message: `Potentially executable CSS expression detected inside ${location}.`,
      };
    }

    return this.validateCssUrls(cssText, location);
  }

  private validateCssUrls(text: string, location: string): SvgValidationError | null {
    CSS_URL_REGEX.lastIndex = 0;
    let match = CSS_URL_REGEX.exec(text);
    while (match !== null) {
      const target = (match[2] ?? '').trim();
      if (!target.startsWith('#')) {
        return {
          code: 'EXTERNAL_REFERENCE',
          message: `External CSS url("${target}") inside ${location} is not permitted.`,
        };
      }
      match = CSS_URL_REGEX.exec(text);
    }
    return null;
  }

  private parseLengthAttribute(raw: string | null): SvgLengthValue | null {
    if (!raw) {
      return null;
    }
    const match = LENGTH_REGEX.exec(raw);
    if (!match) {
      return null;
    }
    const value = Number(match[1]);
    const unit = match[2] || 'unitless';
    if (!Number.isFinite(value) || value <= 0 || unit === '%') {
      return null;
    }
    return { value, unit, raw: raw.trim() };
  }

  private parseViewBox(raw: string): SvgViewBox | null {
    const parts = raw
      .trim()
      .split(/[\s,]+/)
      .filter((p) => p.length > 0);
    if (parts.length !== 4) {
      return null;
    }
    const nums = parts.map((p) => Number(p));
    if (nums.some((n) => !Number.isFinite(n))) {
      return null;
    }
    const [minX, minY, width, height] = nums;
    if (width <= 0 || height <= 0) {
      return null;
    }
    return { minX, minY, width, height, raw: raw.trim() };
  }

  private resolveSourceDimensions(
    explicitWidth: SvgLengthValue | null,
    explicitHeight: SvgLengthValue | null,
    viewBox: SvgViewBox | null
  ): {
    sourceWidth: number | null;
    sourceHeight: number | null;
    sourceUnitLabel: string;
    dimensionSource: SvgDimensionSource;
  } {
    if (explicitWidth && explicitHeight) {
      const unitLabel =
        explicitWidth.unit === explicitHeight.unit
          ? explicitWidth.unit === 'unitless'
            ? 'source units'
            : explicitWidth.unit
          : `${explicitWidth.unit} × ${explicitHeight.unit}`;
      return {
        sourceWidth: explicitWidth.value,
        sourceHeight: explicitHeight.value,
        sourceUnitLabel: unitLabel,
        dimensionSource: 'explicit',
      };
    }

    if (viewBox) {
      return {
        sourceWidth: viewBox.width,
        sourceHeight: viewBox.height,
        sourceUnitLabel: 'source units (viewBox)',
        dimensionSource: explicitWidth || explicitHeight ? 'mixed' : 'viewBox',
      };
    }

    return {
      sourceWidth: explicitWidth?.value ?? null,
      sourceHeight: explicitHeight?.value ?? null,
      sourceUnitLabel: 'unspecified',
      dimensionSource: 'unspecified',
    };
  }

  private determineOrientation(aspectRatio: number | null): SvgOrientation {
    if (aspectRatio === null) {
      return 'Unknown';
    }
    if (Math.abs(aspectRatio - 1) < 0.02) {
      return 'Square';
    }
    return aspectRatio > 1 ? 'Landscape' : 'Portrait';
  }

  private buildSafePreviewMarkup(
    root: Element,
    explicitWidth: SvgLengthValue | null,
    explicitHeight: SvgLengthValue | null,
    viewBox: SvgViewBox | null
  ): string {
    const clone = root.cloneNode(true) as Element;
    if (!clone.getAttribute('xmlns')) {
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    if (!clone.getAttribute('preserveAspectRatio')) {
      clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    }
    // Ensure <img> rendering preserves exact aspect ratio even when explicit width/height are omitted.
    if ((!explicitWidth || !explicitHeight) && viewBox) {
      clone.setAttribute('width', String(viewBox.width));
      clone.setAttribute('height', String(viewBox.height));
    } else if (explicitWidth && explicitHeight && !viewBox) {
      clone.setAttribute('viewBox', `0 0 ${explicitWidth.value} ${explicitHeight.value}`);
    }
    return new XMLSerializer().serializeToString(clone);
  }

  private readFileAsText(file: File): Promise<string> {
    if (typeof file.text === 'function') {
      return file.text();
    }
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsText(file);
    });
  }
}
