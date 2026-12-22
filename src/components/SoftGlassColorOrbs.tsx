import React from 'react';

export const SoftGlassColorOrbs: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none print:hidden"
    >
      {/* Pure radial-gradient atmospheric blooms (zero CSS blur() cost for 60–120fps scrolling) */}
      <div
        className="absolute -top-40 -left-32 w-[560px] h-[560px] sm:w-[760px] sm:h-[760px] rounded-full opacity-90 dark:opacity-65"
        style={{
          background:
            'radial-gradient(circle at center, rgba(56, 189, 248, 0.55) 0%, rgba(14, 165, 233, 0.22) 38%, transparent 72%)',
        }}
      />

      <div
        className="absolute -top-32 -right-32 w-[540px] h-[540px] sm:w-[720px] sm:h-[720px] rounded-full opacity-90 dark:opacity-60"
        style={{
          background:
            'radial-gradient(circle at center, rgba(129, 140, 248, 0.50) 0%, rgba(99, 102, 241, 0.20) 38%, transparent 72%)',
        }}
      />

      <div
        className="absolute top-[30%] left-[20%] w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full opacity-75 dark:opacity-50"
        style={{
          background:
            'radial-gradient(circle at center, rgba(96, 165, 250, 0.42) 0%, rgba(59, 130, 246, 0.16) 40%, transparent 72%)',
        }}
      />

      <div
        className="absolute -bottom-36 right-[4%] w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full opacity-85 dark:opacity-58"
        style={{
          background:
            'radial-gradient(circle at center, rgba(52, 211, 153, 0.46) 0%, rgba(45, 212, 191, 0.18) 38%, transparent 72%)',
        }}
      />

      <div
        className="absolute -bottom-32 -left-24 w-[480px] h-[480px] sm:w-[640px] sm:h-[640px] rounded-full opacity-85 dark:opacity-58"
        style={{
          background:
            'radial-gradient(circle at center, rgba(167, 139, 250, 0.46) 0%, rgba(56, 189, 248, 0.18) 38%, transparent 72%)',
        }}
      />
    </div>
  );
};
