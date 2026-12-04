import { TestBed } from '@angular/core/testing';
import { SvgImportService } from './svg-import.service';

describe('SvgImportService', () => {
  let service: SvgImportService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SvgImportService);
  });

  describe('Valid SVG files', () => {
    it('should accept a simple SVG containing a circle', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" /></svg>';
      const result = service.validateSvgContent('circle.svg', svg);

      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
      expect(result.design?.fileName).toBe('circle.svg');
      expect(result.design?.sourceWidth).toBe(100);
      expect(result.design?.sourceHeight).toBe(100);
      expect(result.design?.dimensionSource).toBe('explicit');
      expect(result.design?.orientation).toBe('Square');
    });

    it('should accept an SVG containing a rectangle', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="120px" height="80px"><rect x="10" y="10" width="100" height="60" /></svg>';
      const result = service.validateSvgContent('rect.svg', svg);

      expect(result.valid).toBe(true);
      expect(result.design?.explicitWidth?.unit).toBe('px');
      expect(result.design?.explicitHeight?.unit).toBe('px');
      expect(result.design?.aspectRatio).toBeCloseTo(1.5, 4);
    });

    it('should accept an SVG containing multiple shapes and internal fragment references', () => {
      const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">',
        '  <defs><linearGradient id="g1"><stop offset="0%" stop-color="#8c4a27"/></linearGradient></defs>',
        '  <circle cx="50" cy="50" r="20" fill="url(#g1)" />',
        '  <rect x="90" y="30" width="60" height="40" />',
        '  <path d="M10 150 L190 150" stroke="#000" />',
        '</svg>',
      ].join('\n');

      const result = service.validateSvgContent('multi.svg', svg);
      expect(result.valid).toBe(true);
      expect(result.design?.viewBox?.raw).toBe('0 0 200 200');
    });

    it('should infer source-coordinate dimensions from viewBox when explicit width/height are omitted', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 90"><circle cx="90" cy="45" r="30" /></svg>';
      const result = service.validateSvgContent('viewbox-only.svg', svg);

      expect(result.valid).toBe(true);
      expect(result.design?.explicitWidth).toBeNull();
      expect(result.design?.explicitHeight).toBeNull();
      expect(result.design?.dimensionSource).toBe('viewBox');
      expect(result.design?.sourceWidth).toBe(180);
      expect(result.design?.sourceHeight).toBe(90);
      expect(result.design?.sourceUnitLabel).toContain('viewBox');
      expect(result.design?.sourceUnitLabel).not.toContain('mm');
    });

    it('should accurately classify portrait and landscape SVGs', () => {
      const portraitSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 250"><rect width="100" height="250" /></svg>';
      const landscapeSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120"><rect width="300" height="120" /></svg>';

      const portrait = service.validateSvgContent('portrait.svg', portraitSvg);
      const landscape = service.validateSvgContent('landscape.svg', landscapeSvg);

      expect(portrait.valid).toBe(true);
      expect(portrait.design?.orientation).toBe('Portrait');
      expect(portrait.design?.aspectRatio).toBeCloseTo(0.4, 4);

      expect(landscape.valid).toBe(true);
      expect(landscape.design?.orientation).toBe('Landscape');
      expect(landscape.design?.aspectRatio).toBeCloseTo(2.5, 4);
    });
  });

  describe('Invalid and unsafe SVG files', () => {
    it('should reject an empty file', () => {
      const result = service.validateSvgContent('empty.svg', '', 0);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'EMPTY_FILE')).toBe(true);
    });

    it('should reject invalid XML', () => {
      const result = service.validateSvgContent('broken.svg', '<svg><circle cx="10"</svg>');
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_XML')).toBe(true);
    });

    it('should reject XML without an <svg> root element', () => {
      const result = service.validateSvgContent('not-svg.svg', '<html><body><p>Hello</p></body></html>');
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_ROOT_ELEMENT')).toBe(true);
    });

    it('should reject non-.svg files', () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="5" /></svg>';
      const result = service.validateSvgContent('image.png', svg);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_EXTENSION')).toBe(true);
    });

    it('should reject files exceeding the configured size limit', () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="5" /></svg>';
      const sixMb = 6 * 1024 * 1024;
      const result = service.validateSvgContent('huge.svg', svg, sixMb);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'FILE_TOO_LARGE')).toBe(true);
    });

    it('should reject SVGs containing <script> elements', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><circle cx="10" cy="10" r="5" /></svg>';
      const result = service.validateSvgContent('xss-script.svg', svg);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'UNSAFE_ELEMENT')).toBe(true);
    });

    it('should reject SVGs containing event-handler attributes', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><circle cx="10" cy="10" r="5" onclick="evil()" /></svg>';
      const result = service.validateSvgContent('xss-events.svg', svg);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'UNSAFE_ATTRIBUTE')).toBe(true);
    });

    it('should reject SVGs containing <foreignObject>', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject width="100" height="100"><div xmlns="http://www.w3.org/1999/xhtml">HTML</div></foreignObject></svg>';
      const result = service.validateSvgContent('foreign.svg', svg);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'UNSAFE_ELEMENT')).toBe(true);
    });

    it('should reject SVGs containing external resource references or unsafe CSS', () => {
      const externalHref =
        '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/pic.png" width="50" height="50" /></svg>';
      const cssImport =
        '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url("https://example.com/evil.css");</style><circle cx="10" cy="10" r="5" /></svg>';
      const externalCssUrl =
        '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" style="fill: url(https://example.com/a.svg#g)" /></svg>';

      expect(service.validateSvgContent('ext-href.svg', externalHref).valid).toBe(false);
      expect(service.validateSvgContent('css-import.svg', cssImport).valid).toBe(false);
      expect(service.validateSvgContent('ext-url.svg', externalCssUrl).valid).toBe(false);
    });
  });
});
