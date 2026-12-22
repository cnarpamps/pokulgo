import { useEffect, useState } from 'react';

export type SiteColorPaletteId =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'mono';

export interface SiteColorPalette {
  id: SiteColorPaletteId;
  label: string;
  hint: string;
  swatchHex: string;
  ringHex: string;
  lightViewportHex: string;
  darkViewportHex: string;
  orbGradients: [string, string, string, string, string];
}

export const PALETTE_STORAGE_KEY = 'okulgo_color_palette_v1';
export const PALETTE_CHANGE_EVENT = 'okulgo-palette-change';

export const SITE_COLOR_PALETTES: SiteColorPalette[] = [
  {
    id: 'blue',
    label: 'Mavi',
    hint: 'Klasik okulGO',
    swatchHex: '#0D84FF',
    ringHex: '#93C5FD',
    lightViewportHex: '#EEF4FC',
    darkViewportHex: '#060A13',
    orbGradients: [
      'radial-gradient(circle at center, rgba(56, 189, 248, 0.70) 0%, rgba(14, 165, 233, 0.28) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(129, 140, 248, 0.65) 0%, rgba(99, 102, 241, 0.28) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(96, 165, 250, 0.60) 0%, rgba(59, 130, 246, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(52, 211, 153, 0.58) 0%, rgba(45, 212, 191, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(167, 139, 250, 0.58) 0%, rgba(56, 189, 248, 0.22) 55%, transparent 75%)',
    ],
  },
  {
    id: 'emerald',
    label: 'Yeşil',
    hint: 'Zümrüt Ferahlık',
    swatchHex: '#059669',
    ringHex: '#6EE7B7',
    lightViewportHex: '#ECFDF5',
    darkViewportHex: '#04110D',
    orbGradients: [
      'radial-gradient(circle at center, rgba(16, 185, 129, 0.68) 0%, rgba(5, 150, 105, 0.26) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(45, 212, 191, 0.62) 0%, rgba(20, 184, 166, 0.25) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(52, 211, 153, 0.58) 0%, rgba(16, 185, 129, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(56, 189, 248, 0.52) 0%, rgba(14, 165, 233, 0.20) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(110, 231, 183, 0.60) 0%, rgba(45, 212, 191, 0.22) 55%, transparent 75%)',
    ],
  },
  {
    id: 'violet',
    label: 'Mor',
    hint: 'Lavanta Odak',
    swatchHex: '#7C3AED',
    ringHex: '#C4B5FD',
    lightViewportHex: '#F5F3FF',
    darkViewportHex: '#0B0716',
    orbGradients: [
      'radial-gradient(circle at center, rgba(139, 92, 246, 0.66) 0%, rgba(124, 58, 237, 0.26) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(192, 132, 252, 0.62) 0%, rgba(168, 85, 247, 0.25) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(129, 140, 248, 0.58) 0%, rgba(99, 102, 241, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(244, 114, 182, 0.48) 0%, rgba(192, 132, 252, 0.20) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(167, 139, 250, 0.60) 0%, rgba(139, 92, 246, 0.22) 55%, transparent 75%)',
    ],
  },
  {
    id: 'rose',
    label: 'Mercan',
    hint: 'Canlı Gül',
    swatchHex: '#E11D48',
    ringHex: '#FDA4AF',
    lightViewportHex: '#FFF1F2',
    darkViewportHex: '#14060B',
    orbGradients: [
      'radial-gradient(circle at center, rgba(251, 113, 133, 0.64) 0%, rgba(225, 29, 72, 0.24) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(244, 114, 182, 0.58) 0%, rgba(236, 72, 153, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(253, 164, 175, 0.60) 0%, rgba(251, 113, 133, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(251, 146, 60, 0.48) 0%, rgba(249, 115, 22, 0.20) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(244, 63, 94, 0.50) 0%, rgba(251, 113, 133, 0.20) 55%, transparent 75%)',
    ],
  },
  {
    id: 'amber',
    label: 'Turuncu',
    hint: 'Sıcak Enerji',
    swatchHex: '#EA580C',
    ringHex: '#FDBA74',
    lightViewportHex: '#FFF7ED',
    darkViewportHex: '#140B05',
    orbGradients: [
      'radial-gradient(circle at center, rgba(251, 146, 60, 0.64) 0%, rgba(234, 88, 12, 0.24) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(251, 191, 36, 0.58) 0%, rgba(245, 158, 11, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(253, 186, 116, 0.60) 0%, rgba(251, 146, 60, 0.22) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(251, 113, 133, 0.46) 0%, rgba(244, 63, 94, 0.18) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(245, 158, 11, 0.54) 0%, rgba(251, 191, 36, 0.20) 55%, transparent 75%)',
    ],
  },
  {
    id: 'mono',
    label: 'Siyah',
    hint: 'Açık Siyah-Beyaz',
    swatchHex: '#18181B',
    ringHex: '#A1A1AA',
    lightViewportHex: '#F2F3F5',
    darkViewportHex: '#0E0F12',
    orbGradients: [
      'radial-gradient(circle at center, rgba(113, 113, 122, 0.34) 0%, rgba(161, 161, 170, 0.16) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(100, 116, 139, 0.30) 0%, rgba(148, 163, 184, 0.14) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(82, 82, 91, 0.26) 0%, rgba(113, 113, 122, 0.12) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(148, 163, 184, 0.30) 0%, rgba(203, 213, 225, 0.14) 55%, transparent 75%)',
      'radial-gradient(circle at center, rgba(120, 113, 108, 0.26) 0%, rgba(168, 162, 158, 0.12) 55%, transparent 75%)',
    ],
  },
];

export function isValidPaletteId(value: string | null | undefined): value is SiteColorPaletteId {
  return SITE_COLOR_PALETTES.some((p) => p.id === value);
}

export function getSiteColorPalette(id: SiteColorPaletteId): SiteColorPalette {
  return SITE_COLOR_PALETTES.find((p) => p.id === id) || SITE_COLOR_PALETTES[0];
}

export function readSiteColorPalette(): SiteColorPaletteId {
  try {
    const raw = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (isValidPaletteId(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'blue';
}

export function writeSiteColorPalette(id: SiteColorPaletteId): void {
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.palette = id;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PALETTE_CHANGE_EVENT, { detail: id }));
  }
}

export function useSiteColorPalette(): SiteColorPaletteId {
  const [palette, setPalette] = useState<SiteColorPaletteId>(() => readSiteColorPalette());

  useEffect(() => {
    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<SiteColorPaletteId>).detail;
      if (isValidPaletteId(detail)) {
        setPalette(detail);
      } else {
        setPalette(readSiteColorPalette());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === PALETTE_STORAGE_KEY) {
        setPalette(readSiteColorPalette());
      }
    };
    window.addEventListener(PALETTE_CHANGE_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(PALETTE_CHANGE_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return palette;
}
