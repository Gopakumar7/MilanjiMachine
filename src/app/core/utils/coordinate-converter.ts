import { Point2D } from '../models';

/**
 * Converts a point in machine coordinates (origin at bottom-left, +Y upward)
 * into SVG coordinates (origin at top-left, +Y downward).
 */
export function machineToSvg(point: Point2D, workAreaHeightMm: number): Point2D {
  return {
    x: point.x,
    y: workAreaHeightMm - point.y,
  };
}

/**
 * Converts a point in SVG coordinates (origin at top-left, +Y downward)
 * back into machine coordinates (origin at bottom-left, +Y upward).
 */
export function svgToMachine(point: Point2D, workAreaHeightMm: number): Point2D {
  return {
    x: point.x,
    y: workAreaHeightMm - point.y,
  };
}

/**
 * Checks whether a machine coordinate lies within [0, width] x [0, height].
 */
export function isPointWithinWorkArea(
  point: Point2D,
  workAreaWidthMm: number,
  workAreaHeightMm: number,
  epsilon = 1e-6
): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    point.x >= -epsilon &&
    point.x <= workAreaWidthMm + epsilon &&
    point.y >= -epsilon &&
    point.y <= workAreaHeightMm + epsilon
  );
}
