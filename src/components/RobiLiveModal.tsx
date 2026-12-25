import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  PhoneOff,
  Sliders,
  Camera,
  RotateCcw,
  MessageSquare,
  Flame,
  Check,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { AISchedule, User } from '../types';
import { chatWithRobiGemini } from '../services/geminiClient';
import {
  RobiVoiceConfig,
  loadSavedRobiVoiceConfig,
  ROBI_VOICE_TONES,
  ROBI_VOICE_CHANGED_EVENT,
  getAvailableTurkishVoices,
} from '../utils/robiVoice';
import { RobiMascotIcon } from './RobiMascotIcon';
import { RobiVoiceSelectorModal } from './RobiVoiceSelectorModal';

export interface RobiLiveTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

interface RobiLiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  currentSchedule: AISchedule | null;
  onSessionFinished?: (turns: RobiLiveTurn[]) => void;
  onStreakTouch?: () => void;
}

type LiveStatus = 'connecting' | 'listening' | 'thinking' | 'speaking' | 'paused' | 'error';

export const RobiLiveModal: React.FC<RobiLiveModalProps> = ({
  isOpen,
  onClose,
  user,
  currentSchedule,
  onSessionFinished,
  onStreakTouch,
}) => {
  const activeGrade = user?.grade || currentSchedule?.studentGrade || '7. Sınıf';
  const firstName = user?.name ? user.name.split(' ')[0] : 'Öğrenci';

  const [voiceConfig, setVoiceConfig] = useState<RobiVoiceConfig>(() => loadSavedRobiVoiceConfig());
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [isMuted, setIsMuted] = useState(false);

  // Live transcriptions
  const [userInterim, setUserInterim] = useState('');
  const [currentModelText, setCurrentModelText] = useState('');
  const [liveTurns, setLiveTurns] = useState<RobiLiveTurn[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Refs for audio & speech loop
  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const isListeningRef = useRef(false);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const silenceTimerRef = useRef<any>(null);
  const lastTranscriptRef = useRef('');

  // Keep voice in sync
  useEffect(() => {
    const handleVoiceChange = (e: Event) => {
      const custom = e as CustomEvent<RobiVoiceConfig>;
      if (custom?.detail) setVoiceConfig(custom.detail);
      else setVoiceConfig(loadSavedRobiVoiceConfig());
    };
    window.addEventListener(ROBI_VOICE_CHANGED_EVENT, handleVoiceChange);
    return () => window.removeEventListener(ROBI_VOICE_CHANGED_EVENT, handleVoiceChange);
  }, []);

  // Initialize Robi Live Greeting
  useEffect(() => {
    if (!isOpen) {
      cleanupAllAudio();
      return;
    }

    setLiveTurns([]);
    setUserInterim('');
    setErrorMessage(null);
    setLiveStatus('connecting');

    // Initial greeting from Robi
    const greetTimer = setTimeout(() => {
      const greetings = [
        `Selam ${firstName}! Robi Live canlı sesli modundayım. Seni dinliyorum, hangi konuyu konuşalım?`,
        `Merhaba ${firstName}! Canlı derse hazırım. Aklına takılan soruyu sor, birlikte çözelim!`,
        `Selam ${firstName}! Harika bir gün. Bugün hangi derse odaklanmak istersin?`,
      ];
      const randomGreet = greetings[Math.floor(Math.random() * greetings.length)];
      speakRobiResponse(randomGreet, true);
    }, 400);

    return () => {
      clearTimeout(greetTimer);
      cleanupAllAudio();
    };
  }, [isOpen]);

  const cleanupAllAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    activeUtteranceRef.current = null;
    clearTimeout(silenceTimerRef.current);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      isListeningRef.current = false;
    }
  };

  // Setup Continuous Speech Recognition
  const startListening = () => {
    if (typeof window === 'undefined' || isMuted || isSpeakingRef.current) return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMessage('Tarayıcınızda canlı ses tanıma desteklenmiyor. Lütfen Chrome, Edge veya Safari kullanın.');
      setLiveStatus('error');
      return;
    }

    try {
      cleanupAllAudio();

      const recognition = new SpeechRec();
      recognition.lang = 'tr-TR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListeningRef.current = true;
        setLiveStatus('listening');
        setUserInterim('');
        lastTranscriptRef.current = '';
      };

      recognition.onresult = (event: any) => {
        let finalStr = '';
        let interimStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const trans = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalStr += trans;
          } else {
            interimStr += trans;
          }
        }

        const currentSpeech = (finalStr || interimStr).trim();
        setUserInterim(currentSpeech);
        lastTranscriptRef.current = currentSpeech;

        // Auto silence detection: If user stops speaking for 1.3s, send prompt
        clearTimeout(silenceTimerRef.current);
        if (currentSpeech.length > 2) {
          silenceTimerRef.current = setTimeout(() => {
            handleUserFinishedSpeaking(currentSpeech);
          }, 1400);
        }
      };

      recognition.onerror = (e: any) => {
        // If not aborted, restart or handle gracefully
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          console.warn('SpeechRecognition error:', e.error);
        }
      };

      recognition.onend = () => {
        isListeningRef.current = false;
        // If still in listening state and not speaking/muted, restart loop
        if (liveStatus === 'listening' && !isSpeakingRef.current && !isMuted && isOpen) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err: any) {
      console.warn('Recognition start error:', err);
    }
  };

  const handleUserFinishedSpeaking = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isSpeakingRef.current) return;

    // Stop listening while thinking
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    isListeningRef.current = false;
    setLiveStatus('thinking');
    setUserInterim('');

    const userTurn: RobiLiveTurn = {
      id: `usr_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    setLiveTurns((prev) => [...prev, userTurn]);

    // Touch streak on live study
    try {
      onStreakTouch?.();
    } catch {
      // ignore
    }

    try {
      const historyContext = liveTurns.slice(-6).map((t) => ({ role: t.role, text: t.text }));
      historyContext.push({ role: 'user', text: trimmed });

      // Robi Live prompt for concise, vocal natural spoken Turkish
      const scheduleSummary = currentSchedule
        ? `Program: ${currentSchedule.programTitle}`
        : '';

      const liveSystemWrapper = `[ROBI LIVE SESLİ KONUŞMA MODU: Sen Robi'sin. Şu an telefon veya yüz yüze canlı sesli sohbettesin. Yanıtını sanki canlı sesli konuşuyormuş gibi son derece sıcak, samimi, konuşma dilinde ve ÖZ (en fazla 2-3 kısa cümle) olarak ver. Asla yıldız, kare, liste işareti veya markdown formatı kullanma. Doğrudan kulağa hoş gelen akıcı Türkçe cümleler söyle.]`;

      const reply = await chatWithRobiGemini({
        messages: [
          ...historyContext,
          { role: 'user', text: `${trimmed}\n\n${liveSystemWrapper}` },
        ],
        grade: activeGrade,
        userName: firstName,
        scheduleSummary,
      });

      // Strip any stray markdown
      const cleanedReply = reply
        .replace(/[*#_~`]/g, '')
        .replace(/•/g, '')
        .replace(/\n+/g, ' ')
        .trim();

      speakRobiResponse(cleanedReply, false);
    } catch (err: any) {
      const fallbackError = 'Bağlantı anlık gecikti. Beni duyabiliyor musun? Tekrar edebilir misin?';
      speakRobiResponse(fallbackError, false);
    }
  };

  const speakRobiResponse = (text: string, isInitial = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setLiveStatus('listening');
      startListening();
      return;
    }

    window.speechSynthesis.cancel();
    setCurrentModelText(text);
    setLiveStatus('speaking');
    isSpeakingRef.current = true;

    if (!isInitial) {
      const modelTurn: RobiLiveTurn = {
        id: `robi_${Date.now()}`,
        role: 'model',
        text,
        timestamp: Date.now(),
      };
      setLiveTurns((prev) => [...prev, modelTurn]);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    utterance.pitch = voiceConfig.pitch;
    utterance.rate = voiceConfig.rate;

    const voices = getAvailableTurkishVoices();
    if (voiceConfig.preferredVoiceURI) {
      const matched = voices.find((v) => v.voiceURI === voiceConfig.preferredVoiceURI);
      if (matched) utterance.voice = matched;
    } else if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    utterance.onend = () => {
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      if (!isMuted && isOpen) {
        setLiveStatus('listening');
        setTimeout(() => startListening(), 250);
      } else {
        setLiveStatus('paused');
      }
    };

    utterance.onerror = () => {
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      if (!isMuted && isOpen) {
        setLiveStatus('listening');
        setTimeout(() => startListening(), 250);
      }
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setLiveStatus('listening');
      startListening();
    } else {
      setIsMuted(true);
      cleanupAllAudio();
      setLiveStatus('paused');
    }
  };

  const handleEndLive = () => {
    cleanupAllAudio();
    if (liveTurns.length > 0 && onSessionFinished) {
      onSessionFinished(liveTurns);
    }
    onClose();
  };

  const handleQuickQuestionTap = (questionText: string) => {
    if (isSpeakingRef.current) {
      window.speechSynthesis.cancel();
    }
    handleUserFinishedSpeaking(questionText);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl animate-fadeIn print:hidden select-none">
      {/* Background Animated Gradient Aura */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] sm:w-[750px] h-[550px] sm:h-[750px] rounded-full blur-[140px] transition-all duration-1000 ${
            liveStatus === 'speaking'
              ? 'bg-gradient-to-tr from-sky-500/35 via-blue-600/40 to-indigo-500/30 scale-110'
              : liveStatus === 'thinking'
              ? 'bg-gradient-to-tr from-violet-600/30 via-indigo-600/35 to-sky-500/25 rotate-90 scale-100'
              : liveStatus === 'listening'
              ? 'bg-gradient-to-tr from-cyan-500/25 via-sky-600/30 to-blue-700/25 scale-105'
              : 'bg-gradient-to-tr from-slate-700/20 via-sky-900/20 to-transparent scale-90'
          }`}
        />
      </div>

      <div className="relative z-10 w-full h-full max-w-4xl mx-auto flex flex-col justify-between p-4 sm:p-8">
        {/* Top Floating App Bar */}
        <div className="flex items-center justify-between gap-3 pt-2">
          {/* Robi Live Branding with Live Pulse */}
          <div className="flex items-center gap-2.5 bg-white/10 dark:bg-slate-900/60 backdrop-blur-xl border border-white/15 px-3.5 py-1.5 rounded-full shadow-lg">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-80" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
            </span>
            <span className="text-xs sm:text-sm font-black text-white tracking-wide">
              Robi Live
            </span>
            <span className="text-[10px] text-sky-300 font-bold px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 hidden sm:inline">
              {activeGrade} Maarif
            </span>
          </div>

          {/* Controls: Change Voice & Close */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsVoiceModalOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95"
            >
              <span className="text-sm">{voiceConfig.emoji}</span>
              <span className="hidden sm:inline">{voiceConfig.label}</span>
              <span className="sm:hidden">Ses</span>
              <Sliders className="w-3.5 h-3.5 text-sky-300 ml-0.5" />
            </button>

            <button
              type="button"
              onClick={handleEndLive}
              title="Robi Live'ı Sonlandır"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Centerpiece: The Animated Gemini Live Orb */}
        <div className="flex-1 flex flex-col items-center justify-center my-6 text-center space-y-6">
          <div className="relative flex items-center justify-center">
            {/* Pulsing Outer Ripples */}
            <div
              className={`absolute w-60 h-60 sm:w-80 sm:h-80 rounded-full border border-sky-400/20 transition-all duration-700 ${
                liveStatus === 'speaking'
                  ? 'animate-ping opacity-60 scale-125'
                  : liveStatus === 'listening'
                  ? 'scale-105 opacity-40'
                  : 'opacity-10'
              }`}
            />
            <div
              className={`absolute w-52 h-52 sm:w-68 sm:h-68 rounded-full border border-indigo-400/30 transition-all duration-500 ${
                liveStatus === 'speaking'
                  ? 'scale-115 opacity-70'
                  : liveStatus === 'thinking'
                  ? 'animate-spin border-t-sky-400 opacity-90'
                  : 'opacity-20'
              }`}
            />

            {/* Glowing Interactive Core Orb */}
            <div
              onClick={() => {
                if (liveStatus === 'paused') {
                  toggleMute();
                } else if (liveStatus === 'speaking') {
                  window.speechSynthesis.cancel();
                }
              }}
              className={`relative w-44 h-44 sm:w-56 sm:h-56 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 cursor-pointer ${
                liveStatus === 'speaking'
                  ? 'bg-gradient-to-tr from-[#0D84FF] via-sky-400 to-indigo-500 scale-105 shadow-sky-500/50'
                  : liveStatus === 'thinking'
                  ? 'bg-gradient-to-tr from-indigo-600 via-violet-500 to-sky-400 animate-pulse shadow-indigo-500/40'
                  : liveStatus === 'listening'
                  ? 'bg-gradient-to-tr from-cyan-600 via-sky-500 to-blue-600 shadow-cyan-500/30'
                  : 'bg-gradient-to-tr from-slate-700 to-slate-900 border border-slate-700 shadow-slate-900'
              }`}
            >
              {/* Robi Mascot in the Core */}
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center p-3 shadow-inner">
                <RobiMascotIcon
                  avatarConfig={user?.avatarConfig}
                  className={`w-20 h-20 sm:w-28 sm:h-28 transition-transform duration-300 ${
                    liveStatus === 'speaking'
                      ? 'scale-110 robi-float'
                      : liveStatus === 'thinking'
                      ? 'animate-pulse'
                      : 'robi-float'
                  }`}
                />
              </div>

              {/* Dynamic Sound Wave Bars Overlay */}
              {liveStatus === 'speaking' && (
                <div className="absolute -bottom-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 shadow-md">
                  <span className="w-1 h-3 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-5 rounded-full bg-sky-300 animate-bounce" style={{ animationDelay: '120ms' }} />
                  <span className="w-1 h-6 rounded-full bg-white animate-bounce" style={{ animationDelay: '240ms' }} />
                  <span className="w-1 h-4 rounded-full bg-sky-300 animate-bounce" style={{ animationDelay: '360ms' }} />
                  <span className="w-1 h-2 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: '480ms' }} />
                </div>
              )}
            </div>
          </div>

          {/* Status Label & Active Subtitles */}
          <div className="max-w-xl mx-auto space-y-2.5 px-4 min-h-[90px]">
            {/* Status Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider backdrop-blur-md border border-white/15 bg-white/10 text-white shadow-sm">
              {liveStatus === 'listening' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span>Seni Dinliyorum...</span>
                </>
              )}
              {liveStatus === 'thinking' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-violet-400 animate-spin" />
                  <span>Robi Düşünüyor...</span>
                </>
              )}
              {liveStatus === 'speaking' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Robi Konuşuyor</span>
                </>
              )}
              {liveStatus === 'paused' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>Mikrofon Kapalı</span>
                </>
              )}
              {liveStatus === 'connecting' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                  <span>Bağlanıyor...</span>
                </>
              )}
            </div>

            {/* Live Subtitle Transcript */}
            <p className="text-sm sm:text-base font-semibold text-slate-200 leading-relaxed max-w-lg mx-auto">
              {userInterim ? (
                <span className="text-cyan-300 italic">“{userInterim}”</span>
              ) : currentModelText ? (
                <span>{currentModelText}</span>
              ) : (
                <span className="text-slate-400 text-xs sm:text-sm">
                  Sorunu veya konuşmak istediğin konuyu doğrudan söyle...
                </span>
              )}
            </p>

            {errorMessage && (
              <div className="text-xs text-rose-300 font-semibold flex items-center justify-center gap-1.5 pt-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Action Controls & Fast Question Chips */}
        <div className="space-y-4">
          {/* Quick Discussion Prompts (1-Tap Voice Topic Starters) */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1 scrollbar-none px-2">
            {[
              'Matematik yeni nesil problem taktikleri',
              'Bu haftaki Maarif konularımı özetle',
              'Yazılı sınavına acil tekrar planı ver',
              'Günün motivasyon sözü ve çalışma tavsiyesi',
            ].map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleQuickQuestionTap(q)}
                disabled={liveStatus === 'thinking'}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 transition-all shrink-0 hover:scale-[1.02] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Main Footer Dock (Mute, Change Voice, End Live) */}
          <div className="flex items-center justify-center gap-5 sm:gap-6 pt-2">
            {/* Voice Tone Selector Trigger */}
            <button
              type="button"
              onClick={() => setIsVoiceModalOpen(true)}
              className="flex flex-col items-center gap-1 text-slate-300 hover:text-white transition-colors cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-full bg-white/10 group-hover:bg-white/20 border border-white/20 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                <Volume2 className="w-5 h-5 text-sky-400" />
              </div>
              <span className="text-[11px] font-bold">Sesi Değiştir</span>
            </button>

            {/* Center Microphone Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              className={`w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                isMuted
                  ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/50'
                  : 'bg-white text-slate-900 hover:bg-slate-100 shadow-white/30'
              }`}
            >
              {isMuted ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7 text-[#0D84FF]" />}
            </button>

            {/* End Live Call Button */}
            <button
              type="button"
              onClick={handleEndLive}
              className="flex flex-col items-center gap-1 text-slate-300 hover:text-rose-400 transition-colors cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-full bg-rose-500/20 group-hover:bg-rose-500 border border-rose-500/40 flex items-center justify-center shadow-lg transition-all group-hover:scale-105">
                <PhoneOff className="w-5 h-5 text-rose-400 group-hover:text-white" />
              </div>
              <span className="text-[11px] font-bold">Bitir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Voice Selection Modal */}
      <RobiVoiceSelectorModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        avatarConfig={user?.avatarConfig}
        onVoiceChanged={(newCfg) => setVoiceConfig(newCfg)}
      />
    </div>
  );
};
