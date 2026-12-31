import React from 'react';

export interface ScallopBadgeProps {
  children?: React.ReactNode;
  variant?:
    | 'blue'
    | 'yellow'
    | 'purple'
    | 'amber'
    | 'primaryBlue'
    | 'primaryPurple'
    | 'lilac'
    | 'rose'
    | 'white';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Shape: 'circle' (avatar/medallion) or 'square' (rounded square icon container) */
  shape?: 'circle' | 'square';
  /** @deprecated Legacy prop kept for API compatibility; shapes are now circle or rounded square. */
  lobes?: number;
  className?: string;
}

export const ScallopBadge: React.FC<ScallopBadgeProps> = ({
  children,
  variant = 'blue',
  size = 'md',
  shape,
  className = '',
}) => {
  const colorMap = {
    blue: {
      container: 'bg-[#D3E3FD] border-[#A8C7FA] dark:bg-[#0842A0] dark:border-[#2E5EA8]',
      text: 'text-[#0B57D0] dark:text-[#D3E3FD]',
    },
    yellow: {
      container: 'bg-[#FFE8A3] border-[#E5C66B] dark:bg-[#5E4200] dark:border-[#8C6508]',
      text: 'text-[#5C4300] dark:text-[#FFE8A3]',
    },
    purple: {
      container: 'bg-[#D3E3FD] border-[#A8C7FA] dark:bg-[#0842A0] dark:border-[#2E5EA8]',
      text: 'text-[#0B57D0] dark:text-[#D3E3FD]',
    },
    primaryPurple: {
      container: 'bg-[#0B57D0] border-[#0B57D0] dark:bg-[#A8C7FA] dark:border-[#A8C7FA]',
      text: 'text-white dark:text-[#062E6F]',
    },
    lilac: {
      container: 'bg-[#D3E3FD] border-[#A8C7FA] dark:bg-[#0842A0] dark:border-[#2E5EA8]',
      text: 'text-[#0B57D0] dark:text-[#D3E3FD]',
    },
    rose: {
      container: 'bg-[#C2E7FF] border-[#7FCFFF] dark:bg-[#004A77] dark:border-[#00639B]',
      text: 'text-[#004A77] dark:text-[#C2E7FF]',
    },
    amber: {
      container: 'bg-[#FFDF9E] border-[#E2BA65] dark:bg-[#5B3F00] dark:border-[#8A6106]',
      text: 'text-[#5B3F00] dark:text-[#FFDF9E]',
    },
    primaryBlue: {
      container: 'bg-[#0B57D0] border-[#0B57D0] dark:bg-[#A8C7FA] dark:border-[#A8C7FA]',
      text: 'text-white dark:text-[#062E6F]',
    },
    white: {
      container: 'bg-white border-[#C4D1E6] dark:bg-[#1D2A44] dark:border-[#2E4163]',
      text: 'text-[#0D1B2A] dark:text-[#E2EBFA]',
    },
  };

  const resolvedShape: 'circle' | 'square' = shape ?? (size === 'xl' || size === 'sm' ? 'circle' : 'square');

  const sz = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-16 h-16 sm:w-18 sm:h-18',
  }[size];

  const radiusClass =
    resolvedShape === 'circle'
      ? 'rounded-full'
      : size === 'xl'
      ? 'rounded-[22px]'
      : size === 'lg'
      ? 'rounded-2xl'
      : size === 'md'
      ? 'rounded-xl'
      : 'rounded-lg';

  const c = colorMap[variant];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 border ${sz} ${radiusClass} ${c.container} ${c.text} ${className}`}
    >
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
};
