import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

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
  polyClass?: 'm3-poly-12' | 'm3-poly' | 'm3-poly-7' | 'm3-shape-clover' | 'm3-shape-flower';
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

export interface M3SplitButtonMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

interface M3SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  onPrimaryClick: () => void;
  menuItems: M3SplitButtonMenuItem[];
  variant?: 'primary' | 'tertiary' | 'tonal';
  align?: 'left' | 'right';
  className?: string;
  menuLabel?: string;
}

/**
 * Official Material 3 Expressive Split Button
 * Pairs a primary pill action with an attached trailing menu button whose
 * corner shape morphs cleanly into a full pill when expanded.
 */
export const M3SplitButton: React.FC<M3SplitButtonProps> = ({
  label,
  icon,
  onPrimaryClick,
  menuItems,
  variant = 'tertiary',
  align = 'right',
  className = '',
  menuLabel = 'Diğer seçenekler',
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const colorClass =
    variant === 'primary'
      ? 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F]'
      : variant === 'tonal'
      ? 'bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD]'
      : 'bg-[#5E5699] hover:bg-[#4A4280] dark:bg-[#C9BFFF] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767]';

  return (
    <div ref={wrapRef} className={`relative inline-flex ${className}`}>
      <div className="m3e-split-group">
        <button
          type="button"
          onClick={onPrimaryClick}
          className={`m3e-split-leading h-10 px-4 inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer ${colorClass}`}
        >
          {icon}
          <span>{label}</span>
        </button>
        <button
          type="button"
          data-open={open ? 'true' : 'false'}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={menuLabel}
          onClick={() => setOpen((prev) => !prev)}
          className={`m3e-split-trailing w-10 h-10 inline-flex items-center justify-center cursor-pointer ${colorClass}`}
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-2 z-50 w-64 rounded-[24px] bg-[#FFFFFF] dark:bg-[#272A33] border border-[#C4C6D0] dark:border-[#44474F] shadow-xl p-1.5 space-y-1 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className="w-full px-3 py-2.5 rounded-[18px] text-left flex items-center gap-2.5 hover:bg-[#EBF0F7] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA] cursor-pointer transition-colors"
            >
              {item.icon && (
                <span className="w-8 h-8 m3-shape-clover bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA] flex items-center justify-center shrink-0">
                  {item.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold truncate">{item.label}</span>
                {item.description && (
                  <span className="block text-[10.5px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface M3ExpressiveLoaderProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official Material 3 Expressive Loading Indicator
 * Features a morphing/rotating polygon emblem nested inside a soft tonal circle.
 */
export const M3ExpressiveLoader: React.FC<M3ExpressiveLoaderProps> = ({
  label,
  size = 'md',
  className = '',
}) => {
  const outerSize =
    size === 'sm' ? 'w-9 h-9 p-1' : size === 'lg' ? 'w-16 h-16 p-2' : 'w-12 h-12 p-1.5';
  const dotSize = size === 'sm' ? 'w-2 h-2' : size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  return (
    <div
      className={`inline-flex flex-col items-center justify-center gap-2.5 ${className}`}
      role="status"
      aria-live="polite"
    >
      <span
        className={`relative inline-flex items-center justify-center rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] ${outerSize}`}
      >
        <span className="w-full h-full m3-shape-flower m3e-emblem-spin bg-[#0B57D0] dark:bg-[#A8C7FA] flex items-center justify-center">
          <span className={`${dotSize} rounded-full bg-[#D3E3FD] dark:bg-[#062E6F]`} />
        </span>
      </span>
      {label && (
        <span className="text-xs font-extrabold text-[#44474F] dark:text-[#C4C6D0]">
          {label}
        </span>
      )}
    </div>
  );
};
