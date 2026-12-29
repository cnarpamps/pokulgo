import React from 'react';

/**
 * Material You / Material 3 Expressive Ambient Geometric Motifs
 * Crisp flat tonal vector silhouettes derived from okulGO blue (#0D84FF).
 * Zero blur, zero JS animation — ultra-fast even on low-end phones.
 */
export const SoftGlassColorOrbs: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
    >
      {/* Top-right soft M3 tonal circle (zero clip-path, zero blur) */}
      <div className="absolute -top-28 -right-24 w-[280px] h-[280px] sm:w-[400px] sm:h-[400px] rounded-full bg-[#0B57D0]/[0.07] dark:bg-[#A8C7FA]/[0.08]" />

      {/* Bottom-left soft M3 tonal rounded square */}
      <div className="absolute -bottom-28 -left-24 w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] rounded-[72px] sm:rounded-[96px] rotate-12 bg-[#5E5699]/[0.06] dark:bg-[#C9BFFF]/[0.07]" />

      {/* Desktop-only subtle geometric accents */}
      <div className="hidden lg:block absolute top-[18%] -left-14 w-44 h-44 rounded-[44px] -rotate-12 bg-[#E5A93B]/[0.08] dark:bg-[#F4BF50]/[0.06]" />
      <div className="hidden lg:block absolute top-[54%] -right-16 w-48 h-48 rounded-[52px] rotate-12 bg-[#435E91]/[0.06] dark:bg-[#ADC6FF]/[0.07]" />
    </div>
  );
};
