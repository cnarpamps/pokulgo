import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Sparkles,
  Check,
  RotateCcw,
  Sliders,
  Play,
  Square,
  Bot,
} from 'lucide-react';
import {
  RobiVoiceConfig,
  RobiVoiceToneId,
  ROBI_VOICE_TONES,
  DEFAULT_ROBI_VOICE_CONFIG,
  isLikelyMaleVoice,
  loadSavedRobiVoiceConfig,
  saveRobiVoiceConfig,
  getAvailableTurkishVoices,
  playVoicePreview,
} from '../utils/robiVoice';
import { RobiMascotIcon } from './RobiMascotIcon';
import { RobiAvatarConfig } from '../types';

interface RobiVoiceSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  avatarConfig?: RobiAvatarConfig;
  onVoiceChanged?: (newConfig: RobiVoiceConfig) => void;
}

export const RobiVoiceSelectorModal: React.FC<RobiVoiceSelectorModalProps> = ({
  isOpen,
  onClose,
  avatarConfig,
  onVoiceChanged,
}) => {
  const [activeConfig, setActiveConfig] = useState<RobiVoiceConfig>(() => loadSavedRobiVoiceConfig());
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);
  const [deviceVoices, setDeviceVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveConfig(loadSavedRobiVoiceConfig());
    const loadVoices = () => {
      const v = getAvailableTurkishVoices();
      setDeviceVoices(v);
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectTone = (toneId: RobiVoiceToneId) => {
    const preset = ROBI_VOICE_TONES[toneId];
    const updated: RobiVoiceConfig = {
      ...preset,
      preferredVoiceURI: activeConfig.preferredVoiceURI,
    };
    setActiveConfig(updated);
  };

  const handleTestVoice = (configToTest: RobiVoiceConfig, idKey: string) => {
    if (isPlayingId === idKey) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingId(null);
      return;
    }

    setIsPlayingId(idKey);
    playVoicePreview(configToTest, undefined, () => {
      setIsPlayingId(null);
    });
  };

  const handleSaveAndApply = () => {
    saveRobiVoiceConfig(activeConfig);
    onVoiceChanged?.(activeConfig);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B0E14]/70 print:hidden">
      <div className="relative w-full max-w-xl rounded-[32px] ultra-solid-panel border border-[#C4C6D0] dark:border-[#44474F] p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#C4C6D0]/70 dark:border-[#44474F]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 m3-shape-clover bg-[#D3E3FD] dark:bg-[#0842A0] flex items-center justify-center text-[#0B57D0] dark:text-[#A8C7FA] shrink-0">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#191C22] dark:text-[#E1E2EA] flex items-center gap-2 flex-wrap">
                <span>Robi Sesi Seçimi</span>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] font-bold">
                  Erkek Ses &amp; Ton
                </span>
              </h2>
              <p className="text-xs text-[#44474F] dark:text-[#C4C6D0] font-medium">
                Robi Live ve sesli yanıtlarda kullanmak istediğin erkek ses tonunu belirle.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-10 h-10 m3-poly bg-[#EBF0F7] dark:bg-[#272A33] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] text-[#191C22] dark:text-[#E1E2EA] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mascot Showcase with current voice preview */}
        <div className="rounded-[24px] p-4 bg-[#EBF0F7] dark:bg-[#272A33] border border-[#C4C6D0] dark:border-[#44474F] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 m3-poly-12 bg-[#D3E3FD] dark:bg-[#0842A0] flex items-center justify-center shrink-0">
              <RobiMascotIcon avatarConfig={avatarConfig} className="w-10 h-10 robi-float" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base">{activeConfig.emoji}</span>
                <span className="text-sm font-extrabold text-[#191C22] dark:text-[#E1E2EA]">
                  {activeConfig.label}
                </span>
              </div>
              <p className="text-xs text-[#44474F] dark:text-[#C4C6D0] font-medium">
                {activeConfig.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleTestVoice(activeConfig, 'preview_active')}
            className={`px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              isPlayingId === 'preview_active'
                ? 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]'
                : 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F]'
            }`}
          >
            {isPlayingId === 'preview_active' ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Durdur</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Dinle</span>
              </>
            )}
          </button>
        </div>

        {/* 5 Preset Tone Cards */}
        <div className="space-y-2.5">
          <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Ses Karakterleri
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(ROBI_VOICE_TONES) as RobiVoiceToneId[]).map((toneKey) => {
              const tone = ROBI_VOICE_TONES[toneKey];
              const isSelected = activeConfig.toneId === toneKey;
              const isPlaying = isPlayingId === toneKey;

              return (
                <div
                  key={toneKey}
                  onClick={() => handleSelectTone(toneKey)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-sky-50/90 dark:bg-sky-950/40 border-[#0D84FF] ring-2 ring-[#0D84FF]/20 shadow-md'
                      : 'bg-white/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl select-none">{tone.emoji}</span>
                      <div>
                        <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{tone.label}</span>
                          {isSelected && <Check className="w-4 h-4 text-[#0D84FF]" />}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight mt-0.5">
                          {tone.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-slate-800/60">
                    <span className="text-[10px] text-slate-400 font-bold">
                      Ton: {Math.round(tone.pitch * 100)}% · Hız: {Math.round(tone.rate * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestVoice(tone, toneKey);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isPlaying
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3 fill-slate-700 dark:fill-white" />}
                      <span>{isPlaying ? 'Durdur' : 'Önizle'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Advanced Sliders Toggle */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showAdvanced ? 'Özel Ayarları Gizle' : 'Özel İnce Ayar (Ton & Hız)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveConfig(DEFAULT_ROBI_VOICE_CONFIG)}
              className="text-[11px] font-bold text-[#44474F] dark:text-[#C4C6D0] hover:text-[#0B57D0] dark:hover:text-[#A8C7FA] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Erkek Varsayılanına Dön</span>
            </button>
          </div>

          {showAdvanced && (
            <div className="p-4 rounded-[24px] bg-[#F1F4FA] dark:bg-[#181C23] border border-[#C4C6D0] dark:border-[#44474F] space-y-4">
              {/* Pitch Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#191C22] dark:text-[#E1E2EA]">
                  <span>Erkek Ses Tonu (Pitch): {activeConfig.pitch.toFixed(2)}x</span>
                  <span className="text-[10px] text-[#44474F] dark:text-[#C4C6D0]">Kalın Bariton ↔ Genç Erkek</span>
                </div>
                <input
                  type="range"
                  min="0.65"
                  max="1.15"
                  step="0.02"
                  value={activeConfig.pitch}
                  onChange={(e) =>
                    setActiveConfig((prev) => ({ ...prev, pitch: parseFloat(e.target.value) }))
                  }
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Rate Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#191C22] dark:text-[#E1E2EA]">
                  <span>Konuşma Hızı (Rate): {activeConfig.rate.toFixed(2)}x</span>
                  <span className="text-[10px] text-[#44474F] dark:text-[#C4C6D0]">Yavaş ↔ Hızlı</span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.35"
                  step="0.05"
                  value={activeConfig.rate}
                  onChange={(e) =>
                    setActiveConfig((prev) => ({ ...prev, rate: parseFloat(e.target.value) }))
                  }
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Device System Voice Selector */}
              {deviceVoices.length > 1 && (
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-[#191C22] dark:text-[#E1E2EA]">
                    Cihaz Sentez Motoru:
                  </label>
                  <select
                    value={activeConfig.preferredVoiceURI || ''}
                    onChange={(e) =>
                      setActiveConfig((prev) => ({
                        ...prev,
                        preferredVoiceURI: e.target.value || undefined,
                      }))
                    }
                    className="w-full text-xs font-medium rounded-xl border border-[#C4C6D0] dark:border-[#44474F] p-2.5 bg-[#FFFFFF] dark:bg-[#272A33] text-[#191C22] dark:text-[#E1E2EA]"
                  >
                    <option value="">Otomatik (Erkek Türkçe Öncelikli)</option>
                    {deviceVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang}){isLikelyMaleVoice(v) ? ' · Erkek Sesi' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#C4C6D0]/70 dark:border-[#44474F]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full bg-[#EBF0F7] dark:bg-[#272A33] hover:bg-[#DDE3EE] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA] text-xs font-bold transition-colors cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={handleSaveAndApply}
            className="px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Kaydedildi!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Bu Sesi Kullan</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
