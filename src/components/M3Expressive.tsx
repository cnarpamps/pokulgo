import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface M3WavyLinearProgressProps {
  /** Progress value between 0 and 100 */
  percent: number;
  /** Stroke/fill color for active progress bar */
  activeColor?: string;
  /** Track color for remaining track */
  trackColor?: string;
  /** Wave amplitude in SVG units (default 2.6 for genuine M3 Expressive wave) */
  amplitude?: number;
  /** Optional className for wrapper */
  className?: string;
  /** Completed visual state */
  completed?: boolean;
}

/**
 * Material 3 Expressive Wavy Linear Progress Indicator
 * Smooth sine-wave active stroke + flat tonal track + crisp endpoint stop dot.
 */
export const M3WavyLinearProgress: React.FC<M3WavyLinearProgressProps> = ({
  percent,
  activeColor,
  trackColor,
  amplitude = 2.6,
  className = '',
  completed = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const strokeActive =
    activeColor || (completed ? '#0B57D0' : 'var(--md-sys-color-primary, #0B57D0)');
  const strokeTrack = trackColor || 'var(--md-sys-color-surface-container-highest, #D0DFF7)';

  const width = 200;
  const cy = 6;
  const activeEnd = (clamped / 100) * width;
  const gap = clamped > 0 && clamped < 100 ? 6 : 0;
  const effectiveAmp = clamped >= 100 ? 0 : amplitude;

  // Build smooth sine wave path from 2 to activeEnd
  let wavePath = '';
  if (clamped > 0) {
    const startX = 2;
    const endX = Math.max(startX, activeEnd - 2);
    const span = endX - startX;
    const step = 2;
    const freq = (Math.PI * 2) / 26;
    const pts: string[] = [];
    for (let x = startX; x <= endX; x += step) {
      const y = cy + effectiveAmp * Math.sin((x - startX) * freq);
      pts.push(`${x === startX ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
    }
    if (span > 0) {
      const endY = cy + effectiveAmp * Math.sin(span * freq);
      pts.push(`L ${endX.toFixed(1)} ${endY.toFixed(2)}`);
    }
    wavePath = pts.join(' ');
  }

  const trackStart = Math.min(width - 2, activeEnd + gap);

  return (
    <div
      className={`w-full flex items-center ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg
        viewBox={`0 0 ${width} 12`}
        preserveAspectRatio="none"
        className="w-full h-3 overflow-visible"
        aria-hidden="true"
      >
        {trackStart < width - 2 && (
          <line
            x1={trackStart}
            y1={cy}
            x2={width - 2}
            y2={cy}
            stroke={strokeTrack}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {wavePath && (
          <path
            d={wavePath}
            fill="none"
            stroke={strokeActive}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {clamped < 100 && (
          <circle cx={width - 2} cy={cy} r="2.2" fill={strokeActive} />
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
  /** Wave count around full circumference */
  waves?: number;
  /** Wave amplitude in viewBox units */
  amplitude?: number;
  children?: React.ReactNode;
}

/**
 * Material 3 Expressive Wavy Circular Progress Ring
 * Crisp tonal track with expressive sinusoidal active arc.
 */
export const M3WavyCircularProgress: React.FC<M3WavyCircularProgressProps> = ({
  percent,
  sizeClass = 'w-52 h-52',
  activeColor,
  trackColor,
  strokeWidth = 9,
  waves = 12,
  amplitude = 3.2,
  children,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const cx = 100;
  const cy = 100;
  const radius = 80;
  const strokeActive = activeColor || 'var(--md-sys-color-primary, #0B57D0)';

  const arcLen = (clamped / 100) * Math.PI * 2;
  const effAmp = clamped >= 100 || clamped <= 0 ? 0 : amplitude;
  let waveArcPath = '';
  if (clamped > 0) {
    const steps = Math.max(12, Math.round((clamped / 100) * 180));
    const parts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * arcLen;
      const r = radius + effAmp * Math.sin(waves * t);
      const x = cx + r * Math.cos(t);
      const y = cy + r * Math.sin(t);
      parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    waveArcPath = parts.join(' ');
  }

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-full h-full -rotate-90 overflow-visible">
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={trackColor}
          className={trackColor ? undefined : 'stroke-[#D0DFF7] dark:stroke-[#243452]'}
          strokeWidth={strokeWidth}
        />
        {waveArcPath && (
          <path
            d={waveArcPath}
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
  outerClass?: string;
  innerClass?: string;
  sizeClass?: string;
  polyClass?: string;
  /** Shape: 'circle' (medallion/streak) or 'square' (rounded square icon tile) */
  shape?: 'circle' | 'square';
  /** @deprecated Legacy prop kept for API compatibility. */
  lobes?: number;
  children: React.ReactNode;
}

/**
 * Material 3 Expressive Concentric Icon Emblem
 * Renders clean flat concentric circles or rounded squares (zero polygons, zero blur, zero gradients).
 */
export const M3ScallopedIcon: React.FC<M3ScallopedIconProps> = ({
  outerClass = 'bg-[#D3E3FD] dark:bg-[#0842A0]',
  innerClass = 'bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#062E6F]',
  sizeClass = 'w-11 h-11',
  polyClass = '',
  shape,
  children,
}) => {
  const isSquare =
    shape === 'square' ||
    (!shape && !polyClass.includes('rounded-full') && polyClass.includes('rounded'));
  const outerRadius = isSquare ? 'rounded-[28%]' : 'rounded-full';
  const innerRadius = isSquare ? 'rounded-[24%]' : 'rounded-full';

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${sizeClass}`}>
      <span aria-hidden="true" className={`absolute inset-0 w-full h-full ${outerRadius} ${outerClass}`} />
      <span className={`relative z-10 w-[76%] h-[76%] inline-flex items-center justify-center ${innerRadius} ${innerClass}`}>
        {children}
      </span>
    </span>
  );
};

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
 * Material 3 Expressive Split Action Button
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
      ? 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#062E6F]'
      : variant === 'tonal'
      ? 'bg-[#D3E3FD] hover:bg-[#BDD5FA] dark:bg-[#0842A0] dark:hover:bg-[#0B57D0] text-[#041E49] dark:text-[#D3E3FD]'
      : 'bg-[#00639B] hover:bg-[#004A77] dark:bg-[#7FCFFF] dark:hover:bg-[#C2E7FF] text-white dark:text-[#003355]';

  return (
    <div ref={wrapRef} className={`relative inline-flex ${className}`}>
      <div className="inline-flex items-stretch gap-[2px] rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={onPrimaryClick}
          className={`h-10 pl-4 pr-3.5 rounded-l-2xl rounded-r-md inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer transition-[background-color,transform] duration-150 active:scale-[0.97] ${colorClass}`}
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
          className={`w-9 h-10 rounded-r-2xl rounded-l-md inline-flex items-center justify-center cursor-pointer transition-[background-color,transform] duration-150 active:scale-[0.95] ${colorClass}`}
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-1.5 z-50 w-60 max-w-[calc(100vw-2rem)] rounded-2xl ultra-solid-panel border p-1.5 space-y-0.5 ${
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
              className="w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-2.5 hover:bg-[#DCE7FA] dark:hover:bg-[#243452] text-[#0D1B2A] dark:text-[#E2EBFA] cursor-pointer transition-colors"
            >
              {item.icon && (
                <span className="w-8 h-8 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#D3E3FD] flex items-center justify-center shrink-0">
                  {item.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold leading-tight">{item.label}</span>
                {item.description && (
                  <span className="block text-[10.5px] font-medium text-[#445369] dark:text-[#9FB0CC] leading-snug mt-0.5">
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
 * Material 3 Expressive Circular Spinner Indicator
 */
export const M3ExpressiveLoader: React.FC<M3ExpressiveLoaderProps> = ({
  label,
  size = 'md',
  className = '',
}) => {
  const outerSize =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  return (
    <div
      className={`inline-flex flex-col items-center justify-center gap-2.5 ${className}`}
      role="status"
      aria-live="polite"
    >
      <span
        className={`relative inline-flex items-center justify-center rounded-2xl bg-[#D3E3FD] dark:bg-[#0842A0] p-2 ${outerSize}`}
      >
        <span className="w-full h-full rounded-full border-[3px] border-[#0B57D0]/20 dark:border-[#A8C7FA]/25 border-t-[#0B57D0] dark:border-t-[#A8C7FA] animate-spin" />
      </span>
      {label && (
        <span className="text-xs font-extrabold text-[#445369] dark:text-[#9FB0CC]">
          {label}
        </span>
      )}
    </div>
  );
};
