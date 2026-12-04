import { CoordinatePipe } from './coordinate.pipe';

describe('CoordinatePipe', () => {
  const pipe = new CoordinatePipe();

  it('should format numeric coordinates with units', () => {
    expect(pipe.transform(12.5, 'mm', 2)).toBe('12.50 mm');
    expect(pipe.transform(0, 'in', 1)).toBe('0.0 in');
  });

  it('should handle null or undefined values gracefully', () => {
    expect(pipe.transform(null)).toBe('0.00 mm');
    expect(pipe.transform(undefined, 'mm', 3)).toBe('0.000 mm');
  });
});
