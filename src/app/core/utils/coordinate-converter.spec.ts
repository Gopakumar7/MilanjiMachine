import { isPointWithinWorkArea, machineToSvg, svgToMachine } from './coordinate-converter';

describe('Coordinate Converter Utility', () => {
  const workAreaWidth = 200;
  const workAreaHeight = 150;

  it('should convert bottom-left machine origin (0, 0) to SVG (0, height)', () => {
    const svg = machineToSvg({ x: 0, y: 0 }, workAreaHeight);
    expect(svg).toEqual({ x: 0, y: 150 });
  });

  it('should convert top-right machine boundary (width, height) to SVG (width, 0)', () => {
    const svg = machineToSvg({ x: workAreaWidth, y: workAreaHeight }, workAreaHeight);
    expect(svg).toEqual({ x: 200, y: 0 });
  });

  it('should convert centre point accurately', () => {
    const svg = machineToSvg({ x: 100, y: 75 }, workAreaHeight);
    expect(svg).toEqual({ x: 100, y: 75 });
  });

  it('should preserve coordinates across machine -> SVG -> machine round-trip', () => {
    const samples = [
      { x: 0, y: 0 },
      { x: 200, y: 150 },
      { x: 42.5, y: 118.25 },
      { x: 100, y: 75 },
    ];

    for (const pt of samples) {
      const roundTrip = svgToMachine(machineToSvg(pt, workAreaHeight), workAreaHeight);
      expect(roundTrip.x).toBeCloseTo(pt.x, 6);
      expect(roundTrip.y).toBeCloseTo(pt.y, 6);
    }
  });

  it('should validate work area bounds correctly', () => {
    expect(isPointWithinWorkArea({ x: 0, y: 0 }, workAreaWidth, workAreaHeight)).toBe(true);
    expect(isPointWithinWorkArea({ x: 200, y: 150 }, workAreaWidth, workAreaHeight)).toBe(true);
    expect(isPointWithinWorkArea({ x: -1, y: 50 }, workAreaWidth, workAreaHeight)).toBe(false);
    expect(isPointWithinWorkArea({ x: 201, y: 50 }, workAreaWidth, workAreaHeight)).toBe(false);
    expect(isPointWithinWorkArea({ x: 50, y: 151 }, workAreaWidth, workAreaHeight)).toBe(false);
  });
});
