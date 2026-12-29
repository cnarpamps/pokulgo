import React from 'react';

interface NewYearAtmosphereProps {
  enabled: boolean;
}

const SNOWFLAKES = [
  { left: '4%', size: 7, duration: '11s', delay: '-2s', opacity: 0.72, drift: '14px' },
  { left: '11%', size: 5, duration: '14s', delay: '-7s', opacity: 0.55, drift: '-12px' },
  { left: '19%', size: 8, duration: '12.5s', delay: '-4s', opacity: 0.68, drift: '16px' },
  { left: '27%', size: 5, duration: '15s', delay: '-9s', opacity: 0.52, drift: '-14px' },
  { left: '35%', size: 7, duration: '11.8s', delay: '-1s', opacity: 0.65, drift: '10px' },
  { left: '44%', size: 6, duration: '13.4s', delay: '-6s', opacity: 0.6, drift: '-16px' },
  { left: '53%', size: 8, duration: '10.8s', delay: '-3s', opacity: 0.7, drift: '14px' },
  { left: '61%', size: 5, duration: '14.6s', delay: '-10s', opacity: 0.52, drift: '-10px' },
  { left: '69%', size: 7, duration: '12.2s', delay: '-5s', opacity: 0.66, drift: '18px' },
  { left: '77%', size: 6, duration: '13.8s', delay: '-8s', opacity: 0.58, drift: '-14px' },
  { left: '85%', size: 8, duration: '11.4s', delay: '-2.5s', opacity: 0.7, drift: '12px' },
  { left: '93%', size: 5, duration: '14.2s', delay: '-6.5s', opacity: 0.56, drift: '-15px' },
];

export const NewYearAtmosphere: React.FC<NewYearAtmosphereProps> = ({ enabled }) => {
  if (!enabled) return null;

  return (
    <>
      {/* Subtle M3 Festive Garland Top Accent Ribbon (zero layout shift, 60fps everywhere) */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[3px] z-50 pointer-events-none ny-garland-ribbon"
      />

      {/* Lightweight GPU-composited Snowfall — desktop (>=768px) only so budget Android stays at 60fps */}
      <div
        aria-hidden="true"
        className="hidden md:block fixed inset-0 z-30 pointer-events-none overflow-hidden select-none"
      >
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="ny-snowflake"
            style={
              {
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
                '--ny-drift': flake.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
};
