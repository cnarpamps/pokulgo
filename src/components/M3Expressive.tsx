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
 * Soft Glass Linear Progress Indicator
 * Clean translucent glass track with smooth rounded luminous fill.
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
    activeColor || (completed ? '#0B69E3' : 'var(--md-sys-color-primary, #0B69E3)');

  return (
    <div
      className={`w-full flex items-center ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="w-full h-2 rounded-full overflow-hidden border border-white/65 dark:border-[#82BFFF]/20 bg-white/45 dark:bg-[#0C2146]/55 shadow-[inset_0_1px_2px_rgba(11,87,208,0.10)]"
        style={trackColor ? { backgroundColor: trackColor } : undefined}
      >
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-out shadow-[0_0_10px_rgba(11,105,227,0.35)]"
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
 * Soft Glass Circular Progress Ring
 * Crisp geometric ring with frosted track and glowing rounded progress arc.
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
  const strokeActive = activeColor || 'var(--md-sys-color-primary, #0B69E3)';

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="w-full h-full -rotate-90 overflow-visible">
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={trackColor}
          className={trackColor ? undefined : 'stroke-white/55 dark:stroke-[#1B3A6E]/65'}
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
  children: React.ReactNode;
}

/**
 * Soft Glass Double-Rim Circular Crystal Orb Emblem
 */
export const M3ScallopedIcon: React.FC<M3ScallopedIconProps> = ({
  outerClass = 'bg-white/55 dark:bg-[#133268]/55 border border-white/85 dark:border-[#82BFFF]/25',
  innerClass = 'bg-[#0B69E3] text-white dark:bg-[#82BFFF] dark:text-[#06285A]',
  sizeClass = 'w-11 h-11',
  children,
}) => (
  <span
    className={`relative inline-flex items-center justify-center rounded-full shrink-0 p-1 border border-white/70 dark:border-[#82BFFF]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_12px_-4px_rgba(11,105,227,0.18)] ${outerClass} ${sizeClass}`}
  >
    <span
      className={`w-full h-full rounded-full inline-flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] ${innerClass}`}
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
 * Soft Glass Split Capsule Button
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
      ? 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]'
      : variant === 'tonal'
      ? 'bg-white/60 hover:bg-white/80 dark:bg-[#163A72]/60 dark:hover:bg-[#1D4B91]/75 text-[#0F1E36] dark:text-[#EAF2FF] border border-white/80 dark:border-[#82BFFF]/25'
      : 'bg-[#4E5BA6] hover:bg-[#3F4A8C] dark:bg-[#C1CAFF] dark:hover:bg-[#D5DCFF] text-white dark:text-[#1B2259]';

  return (
    <div ref={wrapRef} className={`relative inline-flex ${className}`}>
      <div className="inline-flex items-stretch rounded-full overflow-hidden border border-white/40 dark:border-[#82BFFF]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.48),0_6px_18px_-6px_rgba(11,105,227,0.28)]">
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
          className={`w-9 h-10 inline-flex items-center justify-center cursor-pointer border-l border-white/25 transition-colors ${colorClass}`}
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-1.5 z-50 w-60 max-w-[calc(100vw-2rem)] rounded-[22px] ultra-solid-panel border shadow-xl p-1.5 space-y-0.5 ${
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
              className="w-full px-3 py-2.5 rounded-[16px] text-left flex items-center gap-2.5 hover:bg-white/55 dark:hover:bg-white/10 text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer transition-colors"
            >
              {item.icon && (
                <span className="w-8 h-8 rounded-[11px] bg-white/65 dark:bg-[#173A72]/65 border border-white/80 dark:border-[#82BFFF]/25 text-[#0B69E3] dark:text-[#82BFFF] flex items-center justify-center shrink-0">
                  {item.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold leading-tight">{item.label}</span>
                {item.description && (
                  <span className="block text-[10.5px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug mt-0.5">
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
 * Soft Glass Luminous Spinner Indicator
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
        className={`relative inline-flex items-center justify-center rounded-full bg-white/60 dark:bg-[#122D5C]/65 border border-white/85 dark:border-[#82BFFF]/25 p-1.5 ${outerSize}`}
      >
        <span className="w-full h-full rounded-full border-2 border-[#0B69E3]/25 dark:border-[#82BFFF]/25 border-t-[#0B69E3] dark:border-t-[#82BFFF] animate-spin" />
      </span>
      {label && (
        <span className="text-xs font-extrabold text-[#415572] dark:text-[#B4C8E6]">
          {label}
        </span>
      )}
    </div>
  );
};
