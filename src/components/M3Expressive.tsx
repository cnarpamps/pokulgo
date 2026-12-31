import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface M3WavyLinearProgressProps {
  /** Progress value between 0 and 100 */
  percent: number;
  /** Stroke/fill color for active progress bar */
  activeColor?: string;
  /** Track color for remaining track */
  trackColor?: string;
  /** Unused legacy prop kept for API compatibility */
  amplitude?: number;
  /** Optional className for wrapper */
  className?: string;
  /** Completed visual state */
  completed?: boolean;
}

/**
 * Material 3 Expressive Linear Progress Indicator
 */
export const M3WavyLinearProgress: React.FC<M3WavyLinearProgressProps> = ({
  percent,
  activeColor,
  trackColor,
  className = '',
  completed = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const fillBg =
    activeColor || (completed ? '#0B57D0' : 'var(--md-sys-color-primary, #0B57D0)');

  return (
    <div
      className={`w-full flex items-center ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="w-full h-2.5 rounded-full overflow-hidden bg-[#DCE7FA] dark:bg-[#243452]"
        style={trackColor ? { backgroundColor: trackColor } : undefined}
      >
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${clamped}%`,
            backgroundColor: fillBg,
          }}
        />
      </div>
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
  /** Legacy prop kept for API compatibility */
  waves?: number;
  /** Legacy prop kept for API compatibility */
  amplitude?: number;
  children?: React.ReactNode;
}

/**
 * Material 3 Expressive Circular Progress Ring
 */
export const M3WavyCircularProgress: React.FC<M3WavyCircularProgressProps> = ({
  percent,
  sizeClass = 'w-52 h-52',
  activeColor,
  trackColor,
  strokeWidth = 9,
  children,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const cx = 100;
  const cy = 100;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeActive = activeColor || 'var(--md-sys-color-primary, #0B57D0)';

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-full h-full -rotate-90 overflow-visible">
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={trackColor}
          className={trackColor ? undefined : 'stroke-[#DCE7FA] dark:stroke-[#243452]'}
          strokeWidth={strokeWidth}
        />
        {clamped > 0 && (
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={strokeActive}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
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
      <div className="inline-flex items-stretch rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={onPrimaryClick}
          className={`h-10 pl-4 pr-3 inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer transition-colors ${colorClass}`}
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
          className={`w-9 h-10 inline-flex items-center justify-center cursor-pointer border-l border-black/15 dark:border-white/15 transition-colors ${colorClass}`}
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
              className="w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-2.5 hover:bg-[#E3ECFF] dark:hover:bg-[#243452] text-[#0D1B2A] dark:text-[#E2EBFA] cursor-pointer transition-colors"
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
        className={`relative inline-flex items-center justify-center rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] p-1.5 ${outerSize}`}
      >
        <span className="w-full h-full rounded-full border-2 border-[#0B57D0]/25 dark:border-[#A8C7FA]/25 border-t-[#0B57D0] dark:border-t-[#A8C7FA] animate-spin" />
      </span>
      {label && (
        <span className="text-xs font-extrabold text-[#445369] dark:text-[#9FB0CC]">
          {label}
        </span>
      )}
    </div>
  );
};
