import React from 'react';

/**
 * Xiaomi HyperOS Soft Glass Atmospheric Sky & Ice-Blue Gradient Orbs
 * Smooth radial gradient light blooms (zero CSS blur filter) so translucent
 * soft-glass surfaces visibly glow while staying locked at 60fps on Android.
 */
export const SoftGlassColorOrbs: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
    >
      {/* Top-left HyperOS Sky Blue Ambient Halo */}
      <div
        className="absolute -top-32 -left-24 w-[360px] h-[360px] sm:w-[560px] sm:h-[560px] rounded-full opacity-90 dark:opacity-75"
        style={{
          background:
            'radial-gradient(circle at center, rgba(72, 158, 255, 0.34) 0%, rgba(145, 200, 255, 0.16) 44%, transparent 72%)',
        }}
      />

      {/* Top-right Pure White Specular Sunlight Bloom */}
      <div
        className="absolute -top-24 -right-20 w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full opacity-95 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255, 255, 255, 0.92) 0%, rgba(220, 238, 255, 0.45) 45%, transparent 72%)',
        }}
      />

      {/* Mid-right Soft Azure Glass Refraction */}
      <div
        className="hidden sm:block absolute top-[34%] -right-24 w-[420px] h-[420px] rounded-full opacity-80 dark:opacity-55"
        style={{
          background:
            'radial-gradient(circle at center, rgba(13, 132, 255, 0.20) 0%, rgba(130, 192, 255, 0.10) 46%, transparent 72%)',
        }}
      />

      {/* Bottom-left Cool Ice-Blue Horizon Glow */}
      <div
        className="absolute -bottom-32 -left-16 w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] rounded-full opacity-85 dark:opacity-65"
        style={{
          background:
            'radial-gradient(circle at center, rgba(96, 175, 255, 0.28) 0%, rgba(190, 224, 255, 0.14) 45%, transparent 72%)',
        }}
      />
    </div>
  );
};
