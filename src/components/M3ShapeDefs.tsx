import React from 'react';

/**
 * Generates a smooth Material 3 Expressive rounded-corner polygon SVG path
 * normalized to [0..1] objectBoundingBox coordinates.
 */
function buildRoundedPolygonPath(
  sides: number,
  outerRadius: number,
  innerRadius: number,
  rotationOffset = 0
): string {
  const cx = 0.5;
  const cy = 0.5;
  const steps = sides * 2;
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < steps; i++) {
    const angle = (i * Math.PI) / sides - Math.PI / 2 + rotationOffset;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }

  // Smooth closed quadratic curve connecting midpoints (classic M3 Expressive rounded polygon)
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const start = mid(pts[pts.length - 1], pts[0]);
  let d = `M ${start.x.toFixed(4)} ${start.y.toFixed(4)}`;
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const m = mid(curr, next);
    d += ` Q ${curr.x.toFixed(4)} ${curr.y.toFixed(4)} ${m.x.toFixed(4)} ${m.y.toFixed(4)}`;
  }
  return `${d} Z`;
}

// Precomputed normalized clip-path definitions
const POLY_8_PATH = buildRoundedPolygonPath(8, 0.51, 0.445);
const POLY_12_PATH = buildRoundedPolygonPath(12, 0.51, 0.425);
const POLY_7_PATH = buildRoundedPolygonPath(7, 0.515, 0.415, 0.12);

/**
 * Shared hidden SVG clipPath definitions for Google Material 3 Expressive
 * rounded-corner multi-sided polygon shapes.
 */
export const M3ShapeDefs: React.FC = () => {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      className="fixed top-0 left-0 pointer-events-none select-none overflow-hidden"
    >
      <defs>
        <clipPath id="m3-rounded-poly-8" clipPathUnits="objectBoundingBox">
          <path d={POLY_8_PATH} />
        </clipPath>
        <clipPath id="m3-rounded-poly-12" clipPathUnits="objectBoundingBox">
          <path d={POLY_12_PATH} />
        </clipPath>
        <clipPath id="m3-rounded-poly-7" clipPathUnits="objectBoundingBox">
          <path d={POLY_7_PATH} />
        </clipPath>
      </defs>
    </svg>
  );
};
