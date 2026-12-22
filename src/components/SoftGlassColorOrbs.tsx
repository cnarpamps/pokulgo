import React from 'react';

export const SoftGlassColorOrbs: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
      style={{ transform: 'translate3d(0, 0, 0)' }}
    >
      {/* Top-left atmospheric bloom */}
      <div
        className="absolute -top-32 -left-24 w-[480px] h-[480px] sm:w-[680px] sm:h-[680px] rounded-full blur-[85px] sm:blur-[105px] opacity-95 dark:opacity-75 transition-all duration-500"
        style={{
          background:
            'radial-gradient(circle at center, rgba(56, 189, 248, 0.70) 0%, rgba(14, 165, 233, 0.28) 55%, transparent 75%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        }}
      />

      {/* Top-right atmospheric bloom */}
      <div
        className="absolute -top-24 -right-24 w-[460px] h-[460px] sm:w-[640px] sm:h-[640px] rounded-full blur-[90px] sm:blur-[110px] opacity-95 dark:opacity-72 transition-all duration-500"
        style={{
          background:
            'radial-gradient(circle at center, rgba(129, 140, 248, 0.65) 0%, rgba(99, 102, 241, 0.28) 55%, transparent 75%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        }}
      />

      {/* Mid-center subtle refraction */}
      <div
        className="absolute top-[34%] left-[24%] w-[420px] h-[420px] sm:w-[600px] sm:h-[600px] rounded-full blur-[100px] sm:blur-[120px] opacity-85 dark:opacity-62 transition-all duration-500"
        style={{
          background:
            'radial-gradient(circle at center, rgba(96, 165, 250, 0.60) 0%, rgba(59, 130, 246, 0.22) 55%, transparent 75%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        }}
      />

      {/* Bottom-right atmospheric bloom */}
      <div
        className="absolute -bottom-32 right-[6%] w-[440px] h-[440px] sm:w-[580px] sm:h-[580px] rounded-full blur-[90px] sm:blur-[110px] opacity-90 dark:opacity-68 transition-all duration-500"
        style={{
          background:
            'radial-gradient(circle at center, rgba(52, 211, 153, 0.58) 0%, rgba(45, 212, 191, 0.22) 55%, transparent 75%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        }}
      />

      {/* Bottom-left atmospheric bloom */}
      <div
        className="absolute -bottom-24 -left-16 w-[400px] h-[400px] sm:w-[540px] sm:h-[540px] rounded-full blur-[85px] sm:blur-[105px] opacity-90 dark:opacity-68 transition-all duration-500"
        style={{
          background:
            'radial-gradient(circle at center, rgba(167, 139, 250, 0.58) 0%, rgba(56, 189, 248, 0.22) 55%, transparent 75%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
        }}
      />
    </div>
  );
};
