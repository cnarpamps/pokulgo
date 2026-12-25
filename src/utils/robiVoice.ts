// Robi Voice Personalities & Speech Synthesis Manager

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
    pitch: 1.15,
    rate: 1.05,
    label: 'Robi Neşeli',
    subtitle: 'Canlı, enerjik ve pozitif çalışma koçu',
    emoji: '🌟',
    previewText: 'Merhaba! Ben Robi. Harika bir enerjiyle derslerimizi halletmeye hazırım!',
  },
  robi_calm: {
    toneId: 'robi_calm',
    pitch: 0.88,
    rate: 0.95,
    label: 'Robi Hoca',
    subtitle: 'Bilge, sakin ve güven veren öğretmen tonu',
    emoji: '🦉',
    previewText: 'Sakin olalım, adım adım gidelim. Bu konuyu çok rahat başaracaksın.',
  },
  robi_friendly: {
    toneId: 'robi_friendly',
    pitch: 1.0,
    rate: 1.08,
    label: 'Robi Kanka',
    subtitle: 'Samimi, akıcı ve hızlı arkadaş tarzı',
    emoji: '⚡',
    previewText: 'Selam kanka! Hadi şu zor soruları birlikte halledelim, takıldığın yeri sor hemen.',
  },
  robi_soft: {
    toneId: 'robi_soft',
    pitch: 1.08,
    rate: 0.92,
    label: 'Robi Nazik',
    subtitle: 'Yumuşak, dinlendirici ve kaygı azaltıcı',
    emoji: '🌸',
    previewText: 'Derin bir nefes al. Sınav kaygısı normaldir, birlikte aşacağız.',
  },
  robi_cyber: {
    toneId: 'robi_cyber',
    pitch: 1.35,
    rate: 1.05,
    label: 'Robi Robotik',
    subtitle: 'Fütüristik ve eğlenceli yapay zekâ robotu',
    emoji: '🤖',
    previewText: 'Bip-bop! Robi sistemi aktif. Maarif veritabanı analiz için hazır.',
  },
};

export const DEFAULT_ROBI_VOICE_CONFIG: RobiVoiceConfig = ROBI_VOICE_TONES.robi_energetic;

const STORAGE_KEY = 'okulgo_robi_voice_settings_v1';

export function loadSavedRobiVoiceConfig(): RobiVoiceConfig {
  if (typeof window === 'undefined') return DEFAULT_ROBI_VOICE_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ROBI_VOICE_CONFIG;
    const parsed = JSON.parse(raw);
    const baseTone = ROBI_VOICE_TONES[parsed.toneId as RobiVoiceToneId] || DEFAULT_ROBI_VOICE_CONFIG;
    return {
      ...baseTone,
      pitch: typeof parsed.pitch === 'number' ? parsed.pitch : baseTone.pitch,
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
  // Filter for Turkish or general fallback
  const trVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith('tr') || v.lang.toLowerCase().includes('turkish')
  );
  return trVoices.length > 0 ? trVoices : voices.slice(0, 10);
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
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'tr-TR';
  utterance.pitch = config.pitch;
  utterance.rate = config.rate;

  const voices = getAvailableTurkishVoices();
  if (config.preferredVoiceURI) {
    const matched = voices.find((v) => v.voiceURI === config.preferredVoiceURI);
    if (matched) utterance.voice = matched;
  } else if (voices.length > 0) {
    utterance.voice = voices[0];
  }

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}
