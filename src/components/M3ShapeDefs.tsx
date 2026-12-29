import React from 'react';

/**
 * Generates an ultra-smooth Material 3 Expressive rounded-corner polygon SVG path
 * normalized to [0..1] objectBoundingBox coordinates without sharp corners or edge clipping.
 */
function buildRoundedPolygonPath(
  sides: number,
  avgRadius: number,
  lobeAmplitude: number,
  rotationOffset = 0
): string {
  const cx = 0.5;
  const cy = 0.5;
  const samples = Math.max(64, sides * 10);
  const parts: string[] = [];

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 - Math.PI / 2 + rotationOffset;
    const r = avgRadius + lobeAmplitude * Math.cos(sides * (theta - rotationOffset));
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(4)} ${y.toFixed(4)}`);
  }

  return `${parts.join(' ')} Z`;
}

// Precomputed normalized clip-path definitions (kept within [0.008..0.992] so rounded tips stay unclipped)
const POLY_8_PATH = buildRoundedPolygonPath(8, 0.464, 0.028);
const POLY_12_PATH = buildRoundedPolygonPath(12, 0.471, 0.021);
const POLY_7_PATH = buildRoundedPolygonPath(7, 0.459, 0.033, 0.12);
const POLY_CLOVER_PATH = buildRoundedPolygonPath(4, 0.442, 0.048, Math.PI / 4);
const POLY_FLOWER_PATH = buildRoundedPolygonPath(6, 0.452, 0.040, 0);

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
        <clipPath id="m3-rounded-clover-4" clipPathUnits="objectBoundingBox">
          <path d={POLY_CLOVER_PATH} />
        </clipPath>
        <clipPath id="m3-rounded-flower-6" clipPathUnits="objectBoundingBox">
          <path d={POLY_FLOWER_PATH} />
        </clipPath>
      </defs>
    </svg>
  );
};
