import React from 'react';

export type LeagueId = 'bronz' | 'altin' | 'elmas' | 'obsidyen';

export interface LeagueDefinition {
  id: LeagueId;
  name: string;
  shortName: string;
  minScore: number;
  maxScore: number | null;
  tagline: string;
  cardBgClass: string;
  borderClass: string;
  textClass: string;
  badgeBgClass: string;
  progressBarClass: string;
}

export const LEAGUE_TIERS: LeagueDefinition[] = [
  {
    id: 'bronz',
    name: 'Bronz Ligi',
    shortName: 'Bronz',
    minScore: 0,
    maxScore: 249,
    tagline: 'İlk adımı atanlar ve düzenli çalışmaya başlayanlar',
    cardBgClass: 'bg-orange-50 dark:bg-[#231812]',
    borderClass: 'border-orange-200 dark:border-orange-800',
    textClass: 'text-orange-700 dark:text-orange-300',
    badgeBgClass: 'bg-orange-600 text-white shadow-sm',
    progressBarClass: 'bg-orange-600',
  },
  {
    id: 'altin',
    name: 'Altın Ligi',
    shortName: 'Altın',
    minScore: 250,
    maxScore: 699,
    tagline: 'Haftalık hedeflerini tutturan istikrarlı öğrenciler',
    cardBgClass: 'bg-amber-50 dark:bg-[#231E11]',
    borderClass: 'border-amber-200 dark:border-amber-800',
    textClass: 'text-amber-700 dark:text-amber-300',
    badgeBgClass: 'bg-amber-600 text-white shadow-sm',
    progressBarClass: 'bg-amber-600',
  },
  {
    id: 'elmas',
    name: 'Elmas Ligi',
    shortName: 'Elmas',
    minScore: 700,
    maxScore: 1499,
    tagline: 'Yüksek odak ve konu ustalığına ulaşan seçkin grup',
    cardBgClass: 'bg-sky-50 dark:bg-[#132136]',
    borderClass: 'border-sky-200 dark:border-sky-800',
    textClass: 'text-[#0D84FF] dark:text-sky-300',
    badgeBgClass: 'bg-[#0D84FF] text-white shadow-sm',
    progressBarClass: 'bg-[#0D84FF]',
  },
  {
    id: 'obsidyen',
    name: 'Obsidyen Ligi',
    shortName: 'Obsidyen',
    minScore: 1500,
    maxScore: null,
    tagline: 'Zirvedeki şampiyonlar ve okulGO ustaları',
    cardBgClass: 'bg-violet-50 dark:bg-[#1E1730]',
    borderClass: 'border-violet-200 dark:border-violet-800',
    textClass: 'text-violet-700 dark:text-violet-300',
    badgeBgClass: 'bg-violet-600 text-white shadow-sm',
    progressBarClass: 'bg-violet-600',
  },
];

export function getLeagueForScore(score: number): LeagueDefinition {
  const safe = Math.max(0, Number.isFinite(score) ? score : 0);
  if (safe >= 1500) return LEAGUE_TIERS[3];
  if (safe >= 700) return LEAGUE_TIERS[2];
  if (safe >= 250) return LEAGUE_TIERS[1];
  return LEAGUE_TIERS[0];
}

export function getNextLeagueProgress(score: number): {
  current: LeagueDefinition;
  next: LeagueDefinition | null;
  pointsToNext: number;
  percent: number;
} {
  const safe = Math.max(0, Number.isFinite(score) ? score : 0);
  const current = getLeagueForScore(safe);
  const idx = LEAGUE_TIERS.findIndex((l) => l.id === current.id);
  const next = idx >= 0 && idx + 1 < LEAGUE_TIERS.length ? LEAGUE_TIERS[idx + 1] : null;
  if (!next) {
    return { current, next: null, pointsToNext: 0, percent: 100 };
  }
  const span = Math.max(1, next.minScore - current.minScore);
  const gained = Math.max(0, safe - current.minScore);
  return {
    current,
    next,
    pointsToNext: Math.max(0, next.minScore - safe),
    percent: Math.min(100, Math.max(6, Math.round((gained / span) * 100))),
  };
}

export const LeagueShieldIcon: React.FC<{
  tier: LeagueId;
  className?: string;
}> = ({ tier, className = 'w-12 h-12' }) => {
  if (tier === 'bronz') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M14 14 L50 14 L54 34 L32 54 L10 34 Z"
          fill="#CD7F32"
          stroke="#9A5B1C"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M20 20 L44 20 L46 32 L32 45 L18 32 Z"
          fill="#E59F54"
        />
        <path
          d="M32 23 L35 29 L41 30 L36.5 34 L37.5 40 L32 37 L26.5 40 L27.5 34 L23 30 L29 29 Z"
          fill="#FFF7ED"
        />
      </svg>
    );
  }

  if (tier === 'altin') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M12 12 L52 12 L56 34 L32 56 L8 34 Z"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M18 18 L46 18 L48 33 L32 48 L16 33 Z"
          fill="#FBBF24"
        />
        <path
          d="M23 35 L25 24 L32 29 L39 24 L41 35 Z"
          fill="#FFFBEB"
        />
      </svg>
    );
  }

  if (tier === 'elmas') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M18 12 L46 12 L56 26 L32 55 L8 26 Z"
          fill="#0EA5E9"
          stroke="#0369A1"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M18 12 L32 26 L46 12 Z" fill="#7DD3FC" />
        <path d="M8 26 L32 26 L32 55 Z" fill="#38BDF8" />
        <path d="M56 26 L32 26 L32 55 Z" fill="#0284C7" />
        <path d="M25 26 L32 16 L39 26 L32 45 Z" fill="#E0F2FE" opacity="0.7" />
      </svg>
    );
  }

  // Obsidyen — faceted dark obsidian octagon/gem emblem matching screenshot
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M21 8 H43 L54 19 V43 L43 56 H21 L10 43 V19 Z"
        fill="#2A2F3A"
        stroke="#111827"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 14 H40 L48 22 V40 L40 49 H24 L16 40 V22 Z"
        fill="#475569"
      />
      <path
        d="M24 14 H40 L32 32 Z"
        fill="#64748B"
      />
      <path
        d="M24 49 H40 L32 32 Z"
        fill="#1E293B"
      />
      <path
        d="M27 38 C29 31, 33 25, 38 22 C36 28, 34 34, 29 39 Z"
        fill="#0F172A"
      />
    </svg>
  );
};
