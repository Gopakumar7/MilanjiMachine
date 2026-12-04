import { MachineConfiguration, Point2D, VectorPath } from '../models';
import { isPointWithinWorkArea } from './coordinate-converter';

export interface CircleDesignOptions {
  readonly diameterMm?: number;
  readonly center?: Point2D;
  readonly segments?: number;
}

export interface SquareDesignOptions {
  readonly sideLengthMm?: number;
  readonly center?: Point2D;
}

const DEFAULT_DIAMETER_MM = 40;
const DEFAULT_CIRCLE_SEGMENTS = 72;
const DEFAULT_SIDE_LENGTH_MM = 40;
const BOUNDARY_EPSILON = 1e-6;

function roundCoord(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function assertValidWorkArea(config: MachineConfiguration): void {
  if (
    !Number.isFinite(config.workAreaWidthMm) ||
    !Number.isFinite(config.workAreaHeightMm) ||
    config.workAreaWidthMm <= 0 ||
    config.workAreaHeightMm <= 0
  ) {
    throw new Error('Configured machine work area dimensions must be finite positive numbers.');
  }
}

function resolveCenter(config: MachineConfiguration, provided?: Point2D): Point2D {
  if (!provided) {
    return {
      x: roundCoord(config.workAreaWidthMm / 2),
      y: roundCoord(config.workAreaHeightMm / 2),
    };
  }
  if (!Number.isFinite(provided.x) || !Number.isFinite(provided.y)) {
    throw new Error('Shape centre coordinates must be finite numbers.');
  }
  return { x: provided.x, y: provided.y };
}

/**
 * Generates a closed circular VectorPath in machine coordinates.
 */
export function generateCircleVectorPaths(
  config: MachineConfiguration,
  options: CircleDesignOptions = {}
): readonly VectorPath[] {
  assertValidWorkArea(config);

  const diameterMm = options.diameterMm ?? DEFAULT_DIAMETER_MM;
  if (!Number.isFinite(diameterMm) || diameterMm <= 0) {
    throw new Error('Circle diameter must be a finite positive number.');
  }

  const rawSegments = options.segments ?? DEFAULT_CIRCLE_SEGMENTS;
  if (!Number.isFinite(rawSegments) || rawSegments < 1) {
    throw new Error('Circle segment count must be a finite positive number.');
  }
  const segments = Math.max(16, Math.floor(rawSegments));

  const radius = diameterMm / 2;
  const center = resolveCenter(config, options.center);

  if (
    center.x - radius < -BOUNDARY_EPSILON ||
    center.x + radius > config.workAreaWidthMm + BOUNDARY_EPSILON ||
    center.y - radius < -BOUNDARY_EPSILON ||
    center.y + radius > config.workAreaHeightMm + BOUNDARY_EPSILON
  ) {
    throw new Error(
      `Circle (diameter ${diameterMm} mm at ${center.x}, ${center.y}) exceeds configured work area (${config.workAreaWidthMm} × ${config.workAreaHeightMm} mm).`
    );
  }

  const points: Point2D[] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const rawX = center.x + radius * Math.cos(angle);
    const rawY = center.y + radius * Math.sin(angle);
    const pt: Point2D = {
      x: Math.min(config.workAreaWidthMm, Math.max(0, roundCoord(rawX))),
      y: Math.min(config.workAreaHeightMm, Math.max(0, roundCoord(rawY))),
    };
    if (!isPointWithinWorkArea(pt, config.workAreaWidthMm, config.workAreaHeightMm)) {
      throw new Error(`Circle point (${pt.x}, ${pt.y}) falls outside configured work area.`);
    }
    points.push(pt);
  }

  return [
    {
      id: 'test-circle-path-1',
      layerId: 'primary',
      pathType: 'closed-loop',
      points,
      closed: true,
    },
  ];
}

/**
 * Generates a closed square VectorPath in machine coordinates.
 */
export function generateSquareVectorPaths(
  config: MachineConfiguration,
  options: SquareDesignOptions = {}
): readonly VectorPath[] {
  assertValidWorkArea(config);

  const sideLengthMm = options.sideLengthMm ?? DEFAULT_SIDE_LENGTH_MM;
  if (!Number.isFinite(sideLengthMm) || sideLengthMm <= 0) {
    throw new Error('Square side length must be a finite positive number.');
  }

  const half = sideLengthMm / 2;
  const center = resolveCenter(config, options.center);

  if (
    center.x - half < -BOUNDARY_EPSILON ||
    center.x + half > config.workAreaWidthMm + BOUNDARY_EPSILON ||
    center.y - half < -BOUNDARY_EPSILON ||
    center.y + half > config.workAreaHeightMm + BOUNDARY_EPSILON
  ) {
    throw new Error(
      `Square (side ${sideLengthMm} mm at ${center.x}, ${center.y}) exceeds configured work area (${config.workAreaWidthMm} × ${config.workAreaHeightMm} mm).`
    );
  }

  const minX = roundCoord(center.x - half);
  const maxX = roundCoord(center.x + half);
  const minY = roundCoord(center.y - half);
  const maxY = roundCoord(center.y + half);

  const corners: Point2D[] = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
    { x: minX, y: minY },
  ];

  for (const pt of corners) {
    if (!isPointWithinWorkArea(pt, config.workAreaWidthMm, config.workAreaHeightMm)) {
      throw new Error(
        `Square (side ${sideLengthMm} mm at ${center.x}, ${center.y}) exceeds configured work area (${config.workAreaWidthMm} × ${config.workAreaHeightMm} mm).`
      );
    }
  }

  return [
    {
      id: 'test-square-path-1',
      layerId: 'primary',
      pathType: 'closed-loop',
      points: corners,
      closed: true,
    },
  ];
}
