import React from 'react';

/**
 * Soft Glass Atmospheric Sky & Ice-Blue Gradient Orbs
 * Smooth radial gradient blooms (zero CSS blur filter) composited on GPU
 * so translucent soft-glass cards clearly reveal blue-white depth at 60fps.
 */
export const SoftGlassColorOrbs: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="soft-glass-orbs pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
    >
      {/* Top-left Gentle Sky-Blue Halo */}
      <div
        className="lg-orb-a absolute -top-32 -left-24 w-[440px] h-[440px] sm:w-[700px] sm:h-[700px] rounded-full opacity-90 dark:opacity-90"
        style={{
          background:
            'radial-gradient(circle at center, rgba(132, 194, 255, 0.34) 0%, rgba(182, 220, 255, 0.16) 46%, transparent 72%)',
        }}
      />

      {/* Top-right Soft Ice-Blue Wash (no harsh white spot) */}
      <div
        className="lg-orb-b absolute -top-24 -right-24 w-[400px] h-[400px] sm:w-[640px] sm:h-[640px] rounded-full opacity-85 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle at center, rgba(176, 218, 255, 0.32) 0%, rgba(218, 238, 255, 0.18) 48%, transparent 74%)',
        }}
      />

      {/* Center-Left Light Blue Mist */}
      <div
        className="lg-orb-c absolute top-[24%] left-[12%] w-[380px] h-[380px] sm:w-[680px] sm:h-[520px] rounded-full opacity-80 dark:opacity-70"
        style={{
          background:
            'radial-gradient(circle at center, rgba(148, 204, 255, 0.24) 0%, rgba(196, 228, 255, 0.12) 48%, transparent 74%)',
        }}
      />

      {/* Mid-right Airy Sky Tint */}
      <div
        className="lg-orb-d absolute top-[46%] -right-20 w-[360px] h-[360px] sm:w-[580px] sm:h-[580px] rounded-full opacity-85 dark:opacity-75"
        style={{
          background:
            'radial-gradient(circle at center, rgba(136, 198, 255, 0.26) 0%, rgba(188, 224, 255, 0.12) 46%, transparent 72%)',
        }}
      />

      {/* Bottom-left Cool Pale-Blue Horizon */}
      <div
        className="lg-orb-e absolute -bottom-32 -left-12 w-[400px] h-[400px] sm:w-[640px] sm:h-[640px] rounded-full opacity-90 dark:opacity-85"
        style={{
          background:
            'radial-gradient(circle at center, rgba(142, 202, 255, 0.30) 0%, rgba(196, 228, 255, 0.14) 46%, transparent 72%)',
        }}
      />
    </div>
  );
};
