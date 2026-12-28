import React from 'react';

interface M3WavyLinearProgressProps {
  /** Progress value between 0 and 100 */
  percent: number;
  /** Stroke color for active wave */
  activeColor?: string;
  /** Track color for remaining flat bar */
  trackColor?: string;
  /** Wave height amplitude in SVG units */
  amplitude?: number;
  /** Optional className for wrapper */
  className?: string;
  /** Completed visual state */
  completed?: boolean;
}

/**
 * Material 3 Expressive Wavy Linear Progress Indicator
 * Matches Google's official M3 Expressive progress bar with sinusoidal active track,
 * flat remainder track, and crisp end-stop dot. Zero blur for smooth 60fps mobile rendering.
 */
export const M3WavyLinearProgress: React.FC<M3WavyLinearProgressProps> = ({
  percent,
  activeColor,
  trackColor,
  amplitude = 3.2,
  className = '',
  completed = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const vbWidth = 240;
  const vbHeight = 14;
  const midY = vbHeight / 2;
  const padX = 4;
  const usableW = vbWidth - padX * 2;
  const activeEndX = padX + (clamped / 100) * usableW;
  const gap = clamped > 0 && clamped < 100 ? 6 : 0;

  // Build smooth sinusoidal wave path from padX to activeEndX
  const wavePath = React.useMemo(() => {
    if (clamped <= 0) return '';
    const end = Math.max(padX + 2, activeEndX);
    if (completed || clamped >= 100) {
      // Flat crisp celebratory line when 100% done (with subtle micro wave feel)
      const wavelength = 22;
      const steps = Math.max(24, Math.ceil((end - padX) / 2.5));
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const x = padX + (i / steps) * (end - padX);
        const y = midY + Math.sin(((x - padX) / wavelength) * Math.PI * 2) * (amplitude * 0.55);
        pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
      }
      return pts.join(' ');
    }
    const wavelength = 24;
    const steps = Math.max(12, Math.ceil((end - padX) / 2.2));
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = padX + (i / steps) * (end - padX);
      const y = midY + Math.sin(((x - padX) / wavelength) * Math.PI * 2) * amplitude;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    return pts.join(' ');
  }, [activeEndX, amplitude, clamped, completed, midY]);

  const trackStartX = Math.min(vbWidth - padX, activeEndX + gap);
  const strokeActive = activeColor || (completed ? '#435E91' : 'var(--md-sys-color-primary)');

  return (
    <div
      className={`w-full flex items-center ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="none"
        className="w-full h-3.5 overflow-visible block"
        aria-hidden="true"
      >
        {/* Flat inactive remainder track */}
        {clamped < 100 && (
          <line
            x1={clamped > 0 ? trackStartX : padX}
            y1={midY}
            x2={vbWidth - padX}
            y2={midY}
            stroke={trackColor}
            className={trackColor ? undefined : 'stroke-[#DDE3EE] dark:stroke-[#32353E]'}
            strokeWidth={4}
            strokeLinecap="round"
          />
        )}

        {/* Wavy active progress arc */}
        {wavePath && (
          <path
            d={wavePath}
            fill="none"
            stroke={strokeActive}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Signature M3 Expressive end stop indicator dot */}
        {clamped < 100 && (
          <circle
            cx={vbWidth - padX}
            cy={midY}
            r={2.2}
            fill={strokeActive}
          />
        )}
      </svg>
    </div>
  );
};

interface M3WavyCircularProgressProps {
  /** Progress value between 0 and 100 */
  percent: number;
  sizeClass?: string;
  activeColor?: string;
  trackColor?: string;
  strokeWidth?: number;
  /** Number of sinusoidal wave cycles around the full circle */
  waves?: number;
  /** Amplitude of the radial wave in SVG viewBox units */
  amplitude?: number;
  children?: React.ReactNode;
}

/**
 * Material 3 Expressive Wavy Circular Progress Ring
 * Matches Google's official M3 Expressive "Breathing / Timer" wavy circular ring.
 */
export const M3WavyCircularProgress: React.FC<M3WavyCircularProgressProps> = ({
  percent,
  sizeClass = 'w-52 h-52',
  activeColor,
  trackColor,
  strokeWidth = 9,
  waves = 12,
  amplitude = 4.2,
  children,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const cx = 100;
  const cy = 100;
  const baseRadius = 78;
  const startAngle = -Math.PI / 2;
  const gapAngle = clamped > 1 && clamped < 99 ? 0.14 : 0;

  const { activePath, trackPath } = React.useMemo(() => {
    const buildArc = (fromFrac: number, toFrac: number, wavy: boolean) => {
      if (toFrac <= fromFrac) return '';
      const span = (toFrac - fromFrac) * Math.PI * 2;
      const samples = Math.max(24, Math.ceil((toFrac - fromFrac) * 180));
      const pts: string[] = [];
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const theta = startAngle + fromFrac * Math.PI * 2 + t * span;
        const r = wavy
          ? baseRadius + Math.sin(theta * waves) * amplitude
          : baseRadius;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
      }
      return pts.join(' ');
    };

    const pFrac = clamped / 100;
    const gapFrac = gapAngle / (Math.PI * 2);
    const active = pFrac > 0 ? buildArc(0, pFrac, true) : '';
    const trackStart = Math.min(1, pFrac + gapFrac);
    const trackEnd = pFrac > 0 && pFrac < 1 ? Math.max(trackStart, 1 - gapFrac * 0.65) : 1;
    const track = pFrac < 100 ? buildArc(pFrac === 0 ? 0 : trackStart, trackEnd, false) : '';

    return { activePath: active, trackPath: track };
  }, [amplitude, clamped, gapAngle, startAngle, waves]);

  const strokeActive = activeColor || 'var(--md-sys-color-primary)';

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-full h-full overflow-visible">
        {trackPath && (
          <path
            d={trackPath}
            fill="none"
            stroke={trackColor}
            className={trackColor ? undefined : 'stroke-[#DDE3EE] dark:stroke-[#32353E]'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}
        {activePath && (
          <path
            d={activePath}
            fill="none"
            stroke={strokeActive}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};

interface M3ScallopedIconProps {
  /** Outer circle tonal background */
  outerClass?: string;
  /** Inner scalloped cookie badge background + icon color */
  innerClass?: string;
  /** Size class for outer container */
  sizeClass?: string;
  /** Polygon clip shape class */
  polyClass?: 'm3-poly-12' | 'm3-poly' | 'm3-poly-7';
  children: React.ReactNode;
}

/**
 * Material 3 Expressive Nested Scalloped Emblem
 * Iconic dark/vibrant scalloped polygon nested inside a soft tonal circle (as seen in M3 Expressive spec).
 */
export const M3ScallopedIcon: React.FC<M3ScallopedIconProps> = ({
  outerClass = 'bg-[#D3E3FD] dark:bg-[#0842A0]',
  innerClass = 'bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#062E6F]',
  sizeClass = 'w-11 h-11',
  polyClass = 'm3-poly-12',
  children,
}) => (
  <span
    className={`relative inline-flex items-center justify-center rounded-full shrink-0 p-1 ${outerClass} ${sizeClass}`}
  >
    <span
      className={`w-full h-full ${polyClass} inline-flex items-center justify-center ${innerClass}`}
    >
      {children}
    </span>
  </span>
);
