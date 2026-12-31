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
    textClass: 'text-[#0B57D0] dark:text-[#A8C7FA]',
    badgeBgClass: 'bg-[#0B57D0] text-white shadow-sm',
    progressBarClass: 'bg-[#0B57D0]',
  },
  {
    id: 'obsidyen',
    name: 'Obsidyen Ligi',
    shortName: 'Obsidyen',
    minScore: 1500,
    maxScore: null,
    tagline: 'Zirvedeki şampiyonlar ve okulGO ustaları',
    cardBgClass: 'bg-blue-50 dark:bg-[#111E38]',
    borderClass: 'border-blue-200 dark:border-blue-800',
    textClass: 'text-[#0842A0] dark:text-[#A8C7FA]',
    badgeBgClass: 'bg-[#0842A0] text-white shadow-sm',
    progressBarClass: 'bg-[#0842A0]',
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
        {/* Clean concentric circular Bronz medallion */}
        <circle cx="32" cy="32" r="28" fill="#D97B34" />
        <circle cx="32" cy="32" r="21.5" fill="#FFE2C6" />
        <path
          d="M32 19.5 C33.5 25.5 38.5 30.5 44.5 32 C38.5 33.5 33.5 38.5 32 44.5 C30.5 38.5 25.5 33.5 19.5 32 C25.5 30.5 30.5 25.5 32 19.5 Z"
          fill="#C25E18"
        />
        <circle cx="32" cy="32" r="4.2" fill="#FFF3E6" />
        <circle cx="43.5" cy="21" r="2.2" fill="#FDE6D0" />
      </svg>
    );
  }

  if (tier === 'altin') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Clean concentric circular Altin medallion */}
        <circle cx="32" cy="32" r="28" fill="#E59A00" />
        <circle cx="32" cy="32" r="21.5" fill="#FFE578" />
        <path
          d="M21 37.5 L19.5 27 C19.3 25.7 20.8 25.1 21.8 26 L26.6 30.2 L30.7 22.8 C31.3 21.7 32.7 21.7 33.3 22.8 L37.4 30.2 L42.2 26 C43.2 25.1 44.7 25.7 44.5 27 L43 37.5 C42.7 39.4 41.2 40.8 39.3 40.8 H24.7 C22.8 40.8 21.3 39.4 21 37.5 Z"
          fill="#9E6200"
        />
        <rect x="21.5" y="42.2" width="21" height="3.2" rx="1.6" fill="#B87400" />
        <circle cx="32" cy="21.5" r="2.4" fill="#FFF8D6" />
        <circle cx="19.5" cy="25.5" r="1.9" fill="#FFF8D6" />
        <circle cx="44.5" cy="25.5" r="1.9" fill="#FFF8D6" />
      </svg>
    );
  }

  if (tier === 'elmas') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Clean concentric rounded-square Elmas badge (M3 Blue) */}
        <rect x="4" y="4" width="56" height="56" rx="18" fill="#0B57D0" />
        <rect x="11" y="11" width="42" height="42" rx="13" fill="#D3E3FD" />
        <path
          d="M24 22.2 H40 C41.2 22.2 42.3 22.8 43 23.8 L45.8 28.2 C46.5 29.4 46.4 30.9 45.5 32 L34.2 44.8 C33 46.1 31 46.1 29.8 44.8 L18.5 32 C17.6 30.9 17.5 29.4 18.2 28.2 L21 23.8 C21.7 22.8 22.8 22.2 24 22.2 Z"
          fill="#0842A0"
        />
        <path d="M23.5 23.5 L32 30 L19.8 30 L22.2 24.4 C22.5 23.8 22.9 23.5 23.5 23.5 Z" fill="#64A0FF" />
        <path d="M40.5 23.5 L32 30 L44.2 30 L41.8 24.4 C41.5 23.8 41.1 23.5 40.5 23.5 Z" fill="#2A75F3" />
        <path d="M26 23.5 H38 L32 30 Z" fill="#EAF2FF" />
        <path d="M26.5 30 L32 43.2 L37.5 30 Z" fill="#A8C7FA" />
        <path d="M32 30 L32 43.2 L43.4 30 Z" fill="#0B57D0" opacity="0.55" />
      </svg>
    );
  }

  // Obsidyen — clean concentric rounded-square deep blue crest with warm yellow apex star
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="18" fill="#0F2957" />
      <rect x="11" y="11" width="42" height="42" rx="13" fill="#091933" />
      <path
        d="M32 16.5 L42.2 22.4 C43.3 23 44 24.2 44 25.5 V38.5 C44 39.8 43.3 41 42.2 41.6 L32 47.5 L21.8 41.6 C20.7 41 20 39.8 20 38.5 V25.5 C20 24.2 20.7 23 21.8 22.4 Z"
        fill="#1D4ED8"
      />
      <path
        d="M32 19.6 L40.5 24.5 V39.5 L32 44.4 L23.5 39.5 V24.5 Z"
        fill="#0A2558"
      />
      <path d="M32 19.6 L40.5 24.5 L32 32 L23.5 24.5 Z" fill="#60A5FA" />
      <path d="M32 32 L40.5 24.5 V39.5 L32 44.4 Z" fill="#0F2957" />
      <path d="M32 32 L23.5 24.5 V39.5 L32 44.4 Z" fill="#1E40AF" />
      <path
        d="M32 25.2 C32.8 28.4 35.6 31.2 38.8 32 C35.6 32.8 32.8 35.6 32 38.8 C31.2 35.6 28.4 32.8 25.2 32 C28.4 31.2 31.2 28.4 32 25.2 Z"
        fill="#FFD43B"
      />
    </svg>
  );
};
