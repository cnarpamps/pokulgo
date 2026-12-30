import React from 'react';
import { M3WavyCircularProgress } from './M3Expressive';

export type HyperTileShape = 'squircle' | 'circle' | 'cookie' | 'arch' | 'leaf' | 'clover' | 'flower';

interface HyperIconTileProps {
  shape?: HyperTileShape;
  bgClass?: string;
  sizeClass?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Soft Glass Squircle / Orb Icon Container
 */
export const HyperIconTile: React.FC<HyperIconTileProps> = ({
  shape = 'circle',
  bgClass = 'bg-[#0B69E3] text-white',
  sizeClass = 'w-12 h-12',
  className = '',
  children,
}) => {
  const shapeClass = shape === 'squircle' ? 'rounded-[34%]' : 'rounded-full';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden border border-white/55 dark:border-[#82BFFF]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.52),0_6px_16px_-6px_rgba(11,105,227,0.28)] ${shapeClass} ${sizeClass} ${bgClass} ${className}`}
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
 * Soft Glass Smooth Progress Ring
 */
export const HyperClockRing: React.FC<HyperClockRingProps> = ({
  progressPercent = 72,
  sizeClass = 'w-52 h-52',
  trackColor,
  activeColor = '#0B69E3',
  strokeWidth = 9,
  children,
}) => {
  return (
    <M3WavyCircularProgress
      percent={Math.max(0, Math.min(100, progressPercent))}
      sizeClass={sizeClass}
      trackColor={trackColor}
      activeColor={activeColor}
      strokeWidth={strokeWidth}
    >
      {children}
    </M3WavyCircularProgress>
  );
};
