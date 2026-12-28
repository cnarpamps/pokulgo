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
    >
      {/* Top-right expressive scalloped cookie polygon */}
      <svg
        viewBox="0 0 240 240"
        className="absolute -top-24 -right-20 w-[300px] h-[300px] sm:w-[430px] sm:h-[430px] text-[#0D84FF]/[0.12] dark:text-[#3DA0FF]/[0.16]"
        fill="currentColor"
      >
        <path d="M120 12C139 12 146 31 163 39C180 47 200 39 211 55C222 71 209 88 214 107C219 126 234 139 228 158C222 177 201 178 189 192C177 206 177 226 158 231C139 236 125 220 107 220C89 220 75 236 56 230C37 224 41 203 29 189C17 175 -2 172 -4 152C-6 132 13 121 15 102C17 83 3 66 15 50C27 34 48 42 66 34C84 26 92 12 120 12Z" />
      </svg>

      {/* Bottom-left rounded clover / arch accent */}
      <svg
        viewBox="0 0 220 220"
        className="absolute -bottom-24 -left-20 w-[260px] h-[260px] sm:w-[370px] sm:h-[370px] text-[#0284C7]/[0.10] dark:text-[#2176E8]/[0.18]"
        fill="currentColor"
      >
        <rect x="20" y="20" width="92" height="92" rx="46" />
        <rect x="108" y="20" width="92" height="92" rx="46" />
        <rect x="20" y="108" width="92" height="92" rx="46" />
        <rect x="108" y="108" width="92" height="92" rx="30" />
      </svg>

      {/* Top-left subtle rounded 8-sided polygon (Warm yellow contrast) */}
      <div className="absolute top-[16%] -left-14 w-36 h-36 sm:w-48 sm:h-48 m3-poly bg-[#FFD43B]/[0.20] dark:bg-[#FFD43B]/[0.13]" />

      {/* Mid-right soft Material You rounded 12-sided polygon */}
      <div className="hidden md:block absolute top-[52%] -right-16 w-52 h-52 m3-poly-12 bg-[#0D84FF]/[0.09] dark:bg-[#4DA8FF]/[0.14]" />

      {/* Lower-right subtle warm yellow 7-sided accent */}
      <div className="hidden lg:block absolute bottom-[8%] right-[14%] w-24 h-24 m3-poly-7 bg-[#FFD43B]/[0.14] dark:bg-[#FFD43B]/[0.09]" />
    </div>
  );
};
