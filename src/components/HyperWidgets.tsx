import React from 'react';

export type HyperTileShape = 'squircle' | 'circle' | 'cookie' | 'arch' | 'leaf';

interface HyperIconTileProps {
  shape?: HyperTileShape;
  bgClass?: string;
  sizeClass?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Material 3 Expressive Icon Container with organic shape morphing.
 */
export const HyperIconTile: React.FC<HyperIconTileProps> = ({
  shape = 'squircle',
  bgClass = 'bg-[#0D84FF] text-white',
  sizeClass = 'w-12 h-12',
  className = '',
  children,
}) => {
  const shapeClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'cookie'
      ? 'm3-shape-cookie'
      : shape === 'arch'
      ? 'm3-shape-arch'
      : shape === 'leaf'
      ? 'm3-shape-leaf'
      : 'm3-shape-squircle';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden ${shapeClass} ${sizeClass} ${bgClass} ${className}`}
    >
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
 * Material 3 Expressive Progress Ring (thick rounded track with spring easing).
 */
export const HyperClockRing: React.FC<HyperClockRingProps> = ({
  progressPercent = 72,
  sizeClass = 'w-52 h-52',
  trackColor,
  activeColor = '#0D84FF',
  strokeWidth = 12,
  children,
}) => {
  const clamped = Math.max(2, Math.min(100, progressPercent));
  const radius = 82;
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
          className={trackColor ? undefined : 'stroke-[#D3E7FF] dark:stroke-[#1E2E4A]'}
          strokeWidth={strokeWidth}
          strokeOpacity={trackColor ? 0.35 : 1}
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
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};
