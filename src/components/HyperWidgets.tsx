import React from 'react';

export type HyperTileShape = 'squircle' | 'circle';

interface HyperIconTileProps {
  shape?: HyperTileShape;
  bgClass?: string;
  sizeClass?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Clean Crisp Icon Tile with subtle squircle/circle elevation.
 */
export const HyperIconTile: React.FC<HyperIconTileProps> = ({
  shape = 'squircle',
  bgClass = 'bg-[#0D84FF] text-white',
  sizeClass = 'w-12 h-12',
  className = '',
  children,
}) => {
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[22px]';
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden backdrop-blur-md shadow-[0_10px_24px_-8px_rgba(13,132,255,0.38),inset_0_1.5px_0_rgba(255,255,255,0.48)] border border-white/40 dark:border-white/15 ${radiusClass} ${sizeClass} ${bgClass} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/10"
      />
      <span className="relative z-10 inline-flex items-center justify-center">
        {children}
      </span>
    </div>
  );
};

interface HyperClockRingProps {
  progressPercent?: number;
  sizeClass?: string;
  trackColor?: string;
  activeColor?: string;
  strokeWidth?: number;
  children?: React.ReactNode;
}

/**
 * Clean circular precision gauge for Pomodoro & Focus widgets.
 */
export const HyperClockRing: React.FC<HyperClockRingProps> = ({
  progressPercent = 72,
  sizeClass = 'w-52 h-52',
  trackColor,
  activeColor = '#0D84FF',
  strokeWidth = 10,
  children,
}) => {
  const clamped = Math.max(2, Math.min(100, progressPercent));
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-full h-full -rotate-90">
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke={trackColor}
          className={trackColor ? undefined : 'stroke-slate-200 dark:stroke-[#26354E]'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke={activeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};
