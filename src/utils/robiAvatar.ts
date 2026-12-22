import type {
  RobiAvatarAccessoryId,
  RobiAvatarAuraId,
  RobiAvatarColorId,
  RobiAvatarConfig,
  RobiAvatarFrameId,
} from '../types';

export const DEFAULT_ROBI_AVATAR_CONFIG: RobiAvatarConfig = {
  colorPreset: 'azure',
  accessory: 'none',
  aura: 'none',
  frame: 'glass',
};

export interface RobiColorPreset {
  id: RobiAvatarColorId;
  label: string;
  swatchHex: string;
  cssFilter: string;
  badgeBgClass: string;
  glowClass: string;
}

export const ROBI_COLOR_PRESETS: RobiColorPreset[] = [
  {
    id: 'azure',
    label: 'Hyper Mavi',
    swatchHex: '#0D84FF',
    cssFilter: 'none',
    badgeBgClass: 'bg-sky-100 dark:bg-[#182947]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(13,132,255,0.45)]',
  },
  {
    id: 'emerald',
    label: 'Zümrüt Yeşili',
    swatchHex: '#10B981',
    cssFilter: 'hue-rotate(-52deg) saturate(1.18) brightness(1.02)',
    badgeBgClass: 'bg-emerald-100 dark:bg-[#123328]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(16,185,129,0.45)]',
  },
  {
    id: 'violet',
    label: 'Mor Galaksi',
    swatchHex: '#8B5CF6',
    cssFilter: 'hue-rotate(56deg) saturate(1.22)',
    badgeBgClass: 'bg-violet-100 dark:bg-[#261B47]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(139,92,246,0.48)]',
  },
  {
    id: 'amber',
    label: 'Altın Güneş',
    swatchHex: '#F59E0B',
    cssFilter: 'hue-rotate(-168deg) saturate(1.35) brightness(1.08)',
    badgeBgClass: 'bg-amber-100 dark:bg-[#33230E]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(245,158,11,0.48)]',
  },
  {
    id: 'rose',
    label: 'Mercan Pembe',
    swatchHex: '#F43F5E',
    cssFilter: 'hue-rotate(122deg) saturate(1.28) brightness(1.03)',
    badgeBgClass: 'bg-rose-100 dark:bg-[#3A1626]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(244,63,94,0.48)]',
  },
  {
    id: 'orange',
    label: 'Ateş Turuncu',
    swatchHex: '#F97316',
    cssFilter: 'hue-rotate(155deg) saturate(1.38) brightness(1.04)',
    badgeBgClass: 'bg-orange-100 dark:bg-[#351D0E]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(249,115,22,0.48)]',
  },
  {
    id: 'cyan',
    label: 'Buz Turkuaz',
    swatchHex: '#06B6D4',
    cssFilter: 'hue-rotate(-24deg) saturate(1.15) brightness(1.05)',
    badgeBgClass: 'bg-cyan-100 dark:bg-[#12323D]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(6,182,212,0.45)]',
  },
  {
    id: 'midnight',
    label: 'Gece İndigo',
    swatchHex: '#312E81',
    cssFilter: 'hue-rotate(28deg) saturate(1.25) brightness(0.84) contrast(1.08)',
    badgeBgClass: 'bg-indigo-100 dark:bg-[#191E40]',
    glowClass: 'shadow-[0_12px_28px_-8px_rgba(67,56,202,0.5)]',
  },
];

export const ROBI_ACCESSORY_OPTIONS: Array<{
  id: RobiAvatarAccessoryId;
  label: string;
  hint: string;
}> = [
  { id: 'none', label: 'Sade Robi', hint: 'Doğal görünüm' },
  { id: 'grad_cap', label: 'Mezuniyet Kepi', hint: 'LGS & başarı ruhu' },
  { id: 'crown', label: 'Şampiyon Tacı', hint: 'Lig lideri havası' },
  { id: 'headphones', label: 'Odak Kulaklığı', hint: 'Pomodoro & müzik' },
  { id: 'sunglasses', label: 'Cool Gözlük', hint: 'Stil sahibi odak' },
  { id: 'star_glasses', label: 'Yıldız Gözlük', hint: 'Parlayan enerji' },
  { id: 'beanie', label: 'Yumuşak Bere', hint: 'Rahat çalışma tarzı' },
  { id: 'newyear_beanie', label: 'Yılbaşı Beresi', hint: 'Ponponlu kış tarzı' },
  { id: 'bowtie', label: 'Papyon', hint: 'Klasik okulGO şıklığı' },
];

export const ROBI_AURA_OPTIONS: Array<{
  id: RobiAvatarAuraId;
  label: string;
}> = [
  { id: 'none', label: 'Yok' },
  { id: 'sparkle', label: 'Parıltı' },
  { id: 'flame', label: 'Seri Alevi' },
  { id: 'star', label: 'Yıldızlar' },
  { id: 'heart', label: 'Kalp' },
  { id: 'rainbow', label: 'Prizma' },
];

export const ROBI_FRAME_OPTIONS: Array<{
  id: RobiAvatarFrameId;
  label: string;
  frameClass: string;
}> = [
  {
    id: 'glass',
    label: 'Soft Glass',
    frameClass:
      'bg-white/75 dark:bg-[#162238]/85 border border-white/80 dark:border-white/15 backdrop-blur-md',
  },
  {
    id: 'aurora',
    label: 'Aurora Cam',
    frameClass:
      'bg-gradient-to-br from-sky-200/80 via-indigo-100/75 to-emerald-100/80 dark:from-sky-500/30 dark:via-indigo-500/25 dark:to-emerald-500/25 border border-white/75 dark:border-sky-400/40 backdrop-blur-md',
  },
  {
    id: 'gold',
    label: 'Altın Pro',
    frameClass:
      'bg-gradient-to-br from-amber-100/90 via-yellow-50/85 to-orange-100/90 dark:from-amber-500/30 dark:via-yellow-500/20 dark:to-orange-500/30 border-2 border-amber-400/80 backdrop-blur-md',
  },
  {
    id: 'neon',
    label: 'Neon Halka',
    frameClass:
      'bg-gradient-to-br from-fuchsia-100/80 via-sky-100/80 to-cyan-100/80 dark:from-fuchsia-600/30 dark:via-sky-500/25 dark:to-cyan-500/30 border-2 border-[#0D84FF] dark:border-cyan-400 backdrop-blur-md',
  },
];

const VALID_COLORS = new Set<string>(ROBI_COLOR_PRESETS.map((c) => c.id));
const VALID_ACCESSORIES = new Set<string>(ROBI_ACCESSORY_OPTIONS.map((a) => a.id));
const VALID_AURAS = new Set<string>(ROBI_AURA_OPTIONS.map((a) => a.id));
const VALID_FRAMES = new Set<string>(ROBI_FRAME_OPTIONS.map((f) => f.id));

export function sanitizeRobiAvatarConfig(raw: unknown): RobiAvatarConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ROBI_AVATAR_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const colorPreset =
    typeof obj.colorPreset === 'string' && VALID_COLORS.has(obj.colorPreset)
      ? (obj.colorPreset as RobiAvatarColorId)
      : 'azure';
  const accessory =
    typeof obj.accessory === 'string' && VALID_ACCESSORIES.has(obj.accessory)
      ? (obj.accessory as RobiAvatarAccessoryId)
      : 'none';
  const aura =
    typeof obj.aura === 'string' && VALID_AURAS.has(obj.aura)
      ? (obj.aura as RobiAvatarAuraId)
      : 'none';
  const frame =
    typeof obj.frame === 'string' && VALID_FRAMES.has(obj.frame)
      ? (obj.frame as RobiAvatarFrameId)
      : 'glass';
  return { colorPreset, accessory, aura, frame };
}

export function getRobiColorPreset(id?: RobiAvatarColorId): RobiColorPreset {
  return ROBI_COLOR_PRESETS.find((c) => c.id === id) || ROBI_COLOR_PRESETS[0];
}

export function getRobiFrameOption(id?: RobiAvatarFrameId) {
  return ROBI_FRAME_OPTIONS.find((f) => f.id === id) || ROBI_FRAME_OPTIONS[0];
}

const TURKISH_ASCII_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  I: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

export function normalizeUsername(raw: string): string {
  const mapped = String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .split('')
    .map((ch) => TURKISH_ASCII_MAP[ch] ?? ch)
    .join('')
    .toLowerCase();

  return mapped
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, 24);
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_.]{3,24}$/.test(username) && /[a-z0-9]/.test(username);
}

export function suggestUsernameFromName(nameOrEmail: string): string {
  const base = normalizeUsername(nameOrEmail.replace(/\s+/g, '_'));
  if (base.length >= 3) return base.slice(0, 20);
  return `okulgo_${Math.floor(100 + Math.random() * 899)}`;
}

const ROBI_AVATAR_STORAGE_KEY = 'okulgo_robi_avatar_v1';
export const ROBI_AVATAR_CHANGED_EVENT = 'okulgo_robi_avatar_changed';

export function loadSavedRobiAvatarConfig(): RobiAvatarConfig {
  try {
    const raw = localStorage.getItem(ROBI_AVATAR_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ROBI_AVATAR_CONFIG };
    return sanitizeRobiAvatarConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ROBI_AVATAR_CONFIG };
  }
}

export function saveRobiAvatarConfigLocal(config: RobiAvatarConfig): void {
  const clean = sanitizeRobiAvatarConfig(config);
  try {
    localStorage.setItem(ROBI_AVATAR_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ROBI_AVATAR_CHANGED_EVENT, { detail: clean }));
  }
}
