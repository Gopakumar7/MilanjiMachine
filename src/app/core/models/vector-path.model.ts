export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export type VectorPathType = 'polyline' | 'bezier' | 'arc' | 'closed-loop';

export interface VectorPath {
  readonly id: string;
  readonly layerId: string;
  readonly pathType: VectorPathType;
  readonly points: readonly Point2D[];
  readonly strokeWidthMm?: number;
  readonly closed: boolean;
}
