import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SvgImportService } from '../../core/services';
import { DesignEditorComponent } from './design-editor.component';

describe('DesignEditorComponent', () => {
  const validCircleSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80"><circle cx="80" cy="40" r="30" stroke="#8c4a27" fill="none" /></svg>';
  const validPortraitSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="100px" height="200px" viewBox="0 0 100 200"><rect x="10" y="10" width="80" height="180" /></svg>';
  const unsafeScriptSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><script>alert(1)</script></svg>';

  let urlCounter = 0;
  let createObjectUrlSpy: ReturnType<typeof vi.fn>;
  let revokeObjectUrlSpy: ReturnType<typeof vi.fn>;
  let originalCreateObjectURL: typeof URL.createObjectURL | undefined;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL | undefined;

  beforeEach(async () => {
    urlCounter = 0;
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;

    createObjectUrlSpy = vi.fn(() => `blob:mock-svg-${++urlCounter}`);
    revokeObjectUrlSpy = vi.fn();

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectUrlSpy,
    });

    await TestBed.configureTestingModule({
      imports: [DesignEditorComponent],
    }).compileComponents();

    TestBed.inject(SvgImportService).clearImport();
  });

  afterEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: originalCreateObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: originalRevokeObjectURL,
    });
    vi.restoreAllMocks();
  });

  it('should display a safe <img> preview and accurate metadata when uploading a valid SVG', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const file = new File([validCircleSvg], 'lotus-circle.svg', { type: 'image/svg+xml' });
    await component.handleFile(file);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector('img.preview-image') as HTMLImageElement | null;
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('blob:mock-svg-1');

    const text = el.textContent ?? '';
    expect(text).toContain('lotus-circle.svg');
    expect(text).toContain('160 source units (inferred from viewBox)');
    expect(text).toContain('80 source units (inferred from viewBox)');
    expect(text).toContain('0 0 160 80');
    expect(text).toContain('2.00 : 1 (Landscape)');
  });

  it('should display validation errors and no preview when uploading an invalid SVG', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const badFile = new File([unsafeScriptSvg], 'unsafe.svg', { type: 'image/svg+xml' });
    await component.handleFile(badFile);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img.preview-image')).toBeNull();
    const errorBanner = el.querySelector('.error-banner');
    expect(errorBanner?.textContent).toContain('Disallowed SVG element <script>');
    expect(createObjectUrlSpy).not.toHaveBeenCalled();
  });

  it('should clear the preview and revoke the Blob URL exactly once when removing an imported SVG', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;

    await component.handleFile(new File([validCircleSvg], 'first.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).not.toHaveBeenCalled();

    component.onRemoveDesign();
    fixture.detectChanges();

    expect(component.importedDesign()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('img.preview-image')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No File Selected');
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-svg-1');

    // Destroying after removal must not revoke the same URL a second time
    fixture.destroy();
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
  });

  it('should replace the previous design and revoke the prior Blob URL exactly once', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;

    await component.handleFile(new File([validCircleSvg], 'first.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(component.importedDesign()?.fileName).toBe('first.svg');
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).not.toHaveBeenCalled();

    await component.handleFile(
      new File([validPortraitSvg], 'second-portrait.svg', { type: 'image/svg+xml' })
    );
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.importedDesign()?.fileName).toBe('second-portrait.svg');
    expect(el.textContent).toContain('second-portrait.svg');
    expect(el.textContent).toContain('100 px (explicit)');
    expect(el.textContent).toContain('200 px (explicit)');
    expect(el.textContent).toContain('0.50 : 1 (Portrait)');

    // First URL revoked once, second URL created and active
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-svg-1');

    const img = el.querySelector('img.preview-image') as HTMLImageElement | null;
    expect(img?.getAttribute('src')).toBe('blob:mock-svg-2');
  });

  it('should revoke any remaining active Blob URL exactly once when the component is destroyed', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;

    await component.handleFile(new File([validCircleSvg], 'active.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).not.toHaveBeenCalled();

    fixture.destroy();
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-svg-1');

    // Calling ngOnDestroy again must not double-revoke
    component.ngOnDestroy();
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
  });
});
