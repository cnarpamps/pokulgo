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
 * Material 3 Expressive Icon Container with organic shape morphing.
 */
export const HyperIconTile: React.FC<HyperIconTileProps> = ({
  shape = 'squircle',
  bgClass = 'bg-[#0B57D0] text-white',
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
      : shape === 'clover'
      ? 'm3-shape-clover'
      : shape === 'flower'
      ? 'm3-shape-flower'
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
 * Material 3 Expressive Wavy Circular Progress Ring (matches Google's M3 Expressive timer/breathing ring).
 */
export const HyperClockRing: React.FC<HyperClockRingProps> = ({
  progressPercent = 72,
  sizeClass = 'w-52 h-52',
  trackColor,
  activeColor = '#0B57D0',
  strokeWidth = 10,
  children,
}) => {
  return (
    <M3WavyCircularProgress
      percent={Math.max(0, Math.min(100, progressPercent))}
      sizeClass={sizeClass}
      trackColor={trackColor}
      activeColor={activeColor}
      strokeWidth={strokeWidth}
      waves={12}
      amplitude={4.2}
    >
      {children}
    </M3WavyCircularProgress>
  );
};
