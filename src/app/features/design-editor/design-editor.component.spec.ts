import { TestBed } from '@angular/core/testing';
import { SvgImportService } from '../../core/services';
import { DesignEditorComponent } from './design-editor.component';

describe('DesignEditorComponent', () => {
  const validCircleSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80"><circle cx="80" cy="40" r="30" stroke="#8c4a27" fill="none" /></svg>';
  const validPortraitSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="100px" height="200px" viewBox="0 0 100 200"><rect x="10" y="10" width="80" height="180" /></svg>';
  const unsafeScriptSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><script>alert(1)</script></svg>';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DesignEditorComponent],
    }).compileComponents();

    TestBed.inject(SvgImportService).clearImport();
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
    expect(img?.getAttribute('src')).toBeTruthy();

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
  });

  it('should clear the preview when removing an imported SVG', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;

    await component.handleFile(new File([validCircleSvg], 'first.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('img.preview-image')).not.toBeNull();

    component.onRemoveDesign();
    fixture.detectChanges();

    expect(component.importedDesign()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('img.preview-image')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No File Selected');
  });

  it('should replace the previous design when uploading another SVG', async () => {
    const fixture = TestBed.createComponent(DesignEditorComponent);
    const component = fixture.componentInstance;

    await component.handleFile(new File([validCircleSvg], 'first.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(component.importedDesign()?.fileName).toBe('first.svg');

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
  });
});
