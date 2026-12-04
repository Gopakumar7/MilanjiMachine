import { TestBed } from '@angular/core/testing';
import { DesignLibraryService } from './design-library.service';

describe('DesignLibraryService', () => {
  let service: DesignLibraryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DesignLibraryService);
  });

  it('should return sample designs across all required categories', () => {
    const designs = service.getAllDesigns();
    expect(designs.length).toBeGreaterThan(0);
    expect(service.categories).toEqual(['Floral', 'Traditional', 'Geometric', 'Motifs']);
  });

  it('should filter designs by category via signal state', () => {
    service.setCategoryFilter('Floral');
    const floral = service.filteredDesigns();
    expect(floral.length).toBeGreaterThan(0);
    expect(floral.every((d) => d.category === 'Floral')).toBe(true);

    service.setCategoryFilter('All');
    expect(service.filteredDesigns().length).toBe(service.getAllDesigns().length);
  });

  it('should return structured placeholder response for SVG import', () => {
    const result = service.prepareSvgImportPlaceholder('test.svg');
    expect(result.accepted).toBe(false);
    expect(result.message).toContain('test.svg');
  });
});
