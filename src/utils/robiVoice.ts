// Robi Male Voice Personalities & Speech Synthesis Manager

export type RobiVoiceToneId =
  | 'robi_energetic'
  | 'robi_calm'
  | 'robi_friendly'
  | 'robi_soft'
  | 'robi_cyber';

export interface RobiVoiceConfig {
  toneId: RobiVoiceToneId;
  pitch: number;
  rate: number;
  preferredVoiceURI?: string;
  label: string;
  subtitle: string;
  emoji: string;
  previewText: string;
}

export const ROBI_VOICE_CHANGED_EVENT = 'okulgo:robi-voice-changed';

export const ROBI_VOICE_TONES: Record<RobiVoiceToneId, RobiVoiceConfig> = {
  robi_energetic: {
    toneId: 'robi_energetic',
    pitch: 0.88,
    rate: 1.04,
    label: 'Robi Enerjik (Erkek)',
    subtitle: 'Canlı, dinamik ve pozitif erkek koç sesi',
    emoji: '🌟',
    previewText: 'Merhaba! Ben Robi. Harika bir enerjiyle derslerimizi halletmeye hazırım!',
  },
  robi_calm: {
    toneId: 'robi_calm',
    pitch: 0.78,
    rate: 0.95,
    label: 'Robi Hoca (Erkek)',
    subtitle: 'Derin, oturaklı ve güven veren erkek öğretmen tonu',
    emoji: '🦉',
    previewText: 'Sakin olalım, adım adım gidelim. Bu konuyu çok rahat başaracaksın.',
  },
  robi_friendly: {
    toneId: 'robi_friendly',
    pitch: 0.85,
    rate: 1.07,
    label: 'Robi Kanka (Erkek)',
    subtitle: 'Samimi, akıcı ve arkadaş canlısı genç erkek tonu',
    emoji: '⚡',
    previewText: 'Selam kanka! Hadi şu zor soruları birlikte halledelim, takıldığın yeri sor hemen.',
  },
  robi_soft: {
    toneId: 'robi_soft',
    pitch: 0.82,
    rate: 0.92,
    label: 'Robi Sakin (Erkek)',
    subtitle: 'Yumuşak, dinlendirici ve kaygı azaltıcı erkek tonu',
    emoji: '☕',
    previewText: 'Derin bir nefes al. Sınav kaygısı normaldir, birlikte aşacağız.',
  },
  robi_cyber: {
    toneId: 'robi_cyber',
    pitch: 0.92,
    rate: 1.04,
    label: 'Robi Robotik (Erkek)',
    subtitle: 'Net, teknolojik ve eğlenceli erkek yapay zekâ tonu',
    emoji: '🤖',
    previewText: 'Bip-bop! Robi sistemi aktif. Maarif veritabanı analiz için hazır.',
  },
};

export const DEFAULT_ROBI_VOICE_CONFIG: RobiVoiceConfig = ROBI_VOICE_TONES.robi_energetic;

const LEGACY_STORAGE_KEY = 'okulgo_robi_voice_settings_v1';
const STORAGE_KEY = 'okulgo_robi_voice_settings_v2';

const MALE_VOICE_KEYWORDS = [
  'cem',
  'tolga',
  'ahmet',
  'mehmet',
  'emre',
  'ali',
  'burak',
  'ozan',
  'kerem',
  'murat',
  'hakan',
  'serkan',
  'yusuf',
  'onur',
  'kaan',
  'deniz',
  'male',
  'erkek',
  'man',
  'wavenet-b',
  'wavenet-e',
  'standard-b',
  'standard-e',
  'neural-b',
  'neural2-b',
  'neural2-e',
  'tr-tr-x-ama',
  'tr-tr-x-tmc',
];

const FEMALE_VOICE_KEYWORDS = [
  'yelda',
  'emel',
  'seda',
  'filiz',
  'zeynep',
  'ayse',
  'ayşe',
  'elif',
  'defne',
  'merve',
  'female',
  'kadin',
  'kadın',
  'woman',
  'wavenet-a',
  'wavenet-c',
  'wavenet-d',
  'standard-a',
  'standard-c',
  'standard-d',
  'tr-tr-x-trc',
  'tr-tr-x-tma',
];

export function isLikelyMaleVoice(voice: SpeechSynthesisVoice): boolean {
  const sig = `${voice.name} ${voice.voiceURI}`.toLocaleLowerCase('tr-TR');
  if (FEMALE_VOICE_KEYWORDS.some((kw) => sig.includes(kw))) return false;
  return MALE_VOICE_KEYWORDS.some((kw) => sig.includes(kw));
}

function scoreMaleTurkishVoice(voice: SpeechSynthesisVoice): number {
  const sig = `${voice.name} ${voice.voiceURI}`.toLocaleLowerCase('tr-TR');
  let score = 0;
  if (voice.lang.toLowerCase().startsWith('tr')) score += 20;
  if (MALE_VOICE_KEYWORDS.some((kw) => sig.includes(kw))) score += 60;
  if (FEMALE_VOICE_KEYWORDS.some((kw) => sig.includes(kw))) score -= 50;
  if (voice.localService) score += 5;
  return score;
}

export function loadSavedRobiVoiceConfig(): RobiVoiceConfig {
  if (typeof window === 'undefined') return DEFAULT_ROBI_VOICE_CONFIG;
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ROBI_VOICE_CONFIG;
    const parsed = JSON.parse(raw);
    const baseTone = ROBI_VOICE_TONES[parsed.toneId as RobiVoiceToneId] || DEFAULT_ROBI_VOICE_CONFIG;
    const rawPitch = typeof parsed.pitch === 'number' ? parsed.pitch : baseTone.pitch;
    return {
      ...baseTone,
      // Keep pitch grounded in Robi's male voice range
      pitch: Math.max(0.65, Math.min(1.18, rawPitch)),
      rate: typeof parsed.rate === 'number' ? parsed.rate : baseTone.rate,
      preferredVoiceURI: parsed.preferredVoiceURI || undefined,
    };
  } catch {
    return DEFAULT_ROBI_VOICE_CONFIG;
  }
}

export function saveRobiVoiceConfig(config: RobiVoiceConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(ROBI_VOICE_CHANGED_EVENT, { detail: config }));
  } catch {
    // ignore
  }
}

export function getAvailableTurkishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  const trVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith('tr') || v.lang.toLowerCase().includes('turkish')
  );
  const pool = trVoices.length > 0 ? trVoices : voices.slice(0, 12);
  return [...pool].sort((a, b) => scoreMaleTurkishVoice(b) - scoreMaleTurkishVoice(a));
}

export function pickPreferredMaleVoice(preferredVoiceURI?: string): SpeechSynthesisVoice | null {
  const voices = getAvailableTurkishVoices();
  if (voices.length === 0) return null;
  if (preferredVoiceURI) {
    const matched = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (matched) return matched;
  }
  return voices[0];
}

export function createRobiSpeechUtterance(
  text: string,
  config: RobiVoiceConfig = loadSavedRobiVoiceConfig(),
  rateOverride?: number
): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'tr-TR';

  const selectedVoice = pickPreferredMaleVoice(config.preferredVoiceURI);
  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }

  // If the device only exposes a female/neutral default engine, keep pitch slightly deeper so Robi still sounds distinctly male
  const hasNativeMale = selectedVoice ? isLikelyMaleVoice(selectedVoice) : false;
  const clampedPitch = Math.max(0.65, Math.min(1.15, config.pitch));
  utterance.pitch = hasNativeMale ? Math.min(1.0, clampedPitch + 0.06) : Math.min(0.92, clampedPitch);
  utterance.rate = typeof rateOverride === 'number' ? rateOverride : config.rate;

  return utterance;
}

export function playVoicePreview(
  config: RobiVoiceConfig,
  customText?: string,
  onEnd?: () => void
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return () => {};
  }

  window.speechSynthesis.cancel();
  const text = customText || config.previewText;
  const utterance = createRobiSpeechUtterance(text, config);

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}
