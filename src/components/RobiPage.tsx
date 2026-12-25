import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  Copy,
  Check,
  RotateCcw,
  Camera,
  NotebookPen,
  AlertCircle,
  ScanLine,
  ClipboardList,
  Palette,
  Gamepad2,
  Mic,
  MicOff,
  Lightbulb,
  GraduationCap,
  Flame,
  ArrowRight,
  BookOpen,
  MessageSquare,
  BookmarkPlus,
  Compass,
  Sliders,
} from 'lucide-react';
import { AISchedule, User } from '../types';
import type { AppTab } from './HomePage';
import { chatWithRobiGemini } from '../services/geminiClient';
import { RobiMascotIcon } from './RobiMascotIcon';
import { getLocalDateKey, loadLocalStreak } from '../utils/streakStorage';
import {
  RobiVoiceConfig,
  loadSavedRobiVoiceConfig,
  ROBI_VOICE_CHANGED_EVENT,
  getAvailableTurkishVoices,
} from '../utils/robiVoice';
import { RobiVoiceSelectorModal } from './RobiVoiceSelectorModal';
import { RobiLiveModal } from './RobiLiveModal';

export interface RobiPageProps {
  user: User | null;
  currentSchedule: AISchedule | null;
  onNavigate: (tab: AppTab) => void;
  onOpenAvatarStudio?: () => void;
  onOpenDuel?: () => void;
  onStreakTouch?: () => void;
}

export interface RobiMessageItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isError?: boolean;
}

interface PromptCategory {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  prompts: string[];
}

const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    id: 'curriculum',
    label: 'Maarif & Dersler',
    icon: BookOpen,
    prompts: [
      'Bu haftaki Maarif konularımı özetler misin?',
      'Matematik yeni nesil problem çözme adımlarını anlatır mısın?',
      'Fen Bilimleri: Hücre ve Bölünmeler konusunun püf noktaları neler?',
      'Türkçe paragrafta ana fikir bulma taktikleri nelerdir?',
    ],
  },
  {
    id: 'exam',
    label: 'Sınav & LGS',
    icon: GraduationCap,
    prompts: [
      'Yazılı sınavına 3 gün kala nasıl bir tekrar planı yapmalıyım?',
      'Deneme sınavında turlama tekniği nasıl uygulanır?',
      'LGS Matematik süre yetiştirememe sorununu nasıl çözerim?',
      'Sınav anı kaygısını ve heyecanını azaltmak için ne yapmalıyım?',
    ],
  },
  {
    id: 'method',
    label: 'Çalışma & Odak',
    icon: Lightbulb,
    prompts: [
      'Pomodoro ile günde 2 saat en verimli nasıl çalışılır?',
      'Yanlış yaptığım soruları analiz ederken hangi adımları izlemeliyim?',
      'Ezber yapmadan formülleri kalıcı öğrenmenin yolu nedir?',
      'Bugün ders çalışmakta zorlanıyorum, bana bir motivasyon ve strateji verir misin?',
    ],
  },
];

function renderFormattedLine(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-[#0D84FF] dark:text-sky-400">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedRobiReply({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-[13.5px] sm:text-[14.5px] font-medium leading-relaxed break-words text-slate-800 dark:text-slate-100">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${idx}`} className="h-1.5" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={`h3-${idx}`} className="font-extrabold text-base sm:text-lg text-[#0D84FF] dark:text-sky-300 pt-1">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={`h2-${idx}`} className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white pt-1">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2.5 pl-1.5">
              <span className="text-[#0D84FF] dark:text-sky-400 font-extrabold leading-5 select-none">•</span>
              <span className="flex-1">{renderFormattedLine(line.slice(2), `li-${idx}`)}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          const numMatch = line.match(/^(\d+\.)\s(.*)$/);
          if (numMatch) {
            return (
              <div key={`num-${idx}`} className="flex items-start gap-2.5 pl-1.5">
                <span className="text-[#0D84FF] dark:text-sky-400 font-extrabold text-xs px-1.5 py-0.5 rounded bg-sky-100 dark:bg-[#1D2A42] shrink-0 mt-0.5">
                  {numMatch[1]}
                </span>
                <span className="flex-1">{renderFormattedLine(numMatch[2], `num-${idx}`)}</span>
              </div>
            );
          }
        }
        return <p key={`p-${idx}`}>{renderFormattedLine(rawLine, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export const RobiPage: React.FC<RobiPageProps> = ({
  user,
  currentSchedule,
  onNavigate,
  onOpenAvatarStudio,
  onOpenDuel,
  onStreakTouch,
}) => {
  const activeGrade = user?.grade || currentSchedule?.studentGrade || '7. Sınıf';
  const firstName = user?.name ? user.name.split(' ')[0] : 'Öğrenci';
  const storageKey = `okulgo_robi_page_chat_${user?.id || 'guest'}`;

  const buildInitialWelcome = (): RobiMessageItem => ({
    id: 'robi_init_welcome',
    role: 'model',
    text: `Merhaba ${firstName}! Ben **Robi**, senin kişisel yapay zekâ ders asistanın ve çalışma arkadaşınım. 🤖✨\n\n**${activeGrade}** Türkiye Yüzyılı Maarif Modeli temaları, ödevlerin, sınav taktikleri, takıldığın sorular veya çalışma programınla ilgili her an yanındayım. Aşağıdaki hızlı konulardan birini seçebilir veya aklına takılan soruyu doğrudan yazabilirsin!`,
    timestamp: Date.now(),
  });

  const [messages, setMessages] = useState<RobiMessageItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return [buildInitialWelcome()];
  });

  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [savedToNotesId, setSavedToNotesId] = useState<string | null>(null);
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('curriculum');
  const [activeVoiceConfig, setActiveVoiceConfig] = useState<RobiVoiceConfig>(() =>
    loadSavedRobiVoiceConfig()
  );
  const [isListening, setIsListening] = useState(false);
  const [isLiveOpen, setIsLiveOpen] = useState(false);
  const [isVoiceSelectorOpen, setIsVoiceSelectorOpen] = useState(false);

  // Sync voice changes from custom event
  useEffect(() => {
    const handleVoiceChange = (e: Event) => {
      const custom = e as CustomEvent<RobiVoiceConfig>;
      if (custom?.detail) setActiveVoiceConfig(custom.detail);
      else setActiveVoiceConfig(loadSavedRobiVoiceConfig());
    };
    window.addEventListener(ROBI_VOICE_CHANGED_EVENT, handleVoiceChange);
    return () => window.removeEventListener(ROBI_VOICE_CHANGED_EVENT, handleVoiceChange);
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const speechRecognitionRef = useRef<any>(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages, storageKey]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  // Speech Recognition setup (Voice-to-Text)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = 'tr-TR';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event: any) => {
          const transcript = event.results?.[0]?.[0]?.transcript;
          if (transcript) {
            setInputValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
          setIsListening(false);
        };

        recognition.onerror = () => {
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        speechRecognitionRef.current = recognition;
      } catch {
        // speech recognition unavailable
      }
    }

    return () => {
      try {
        speechRecognitionRef.current?.stop();
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (!speechRecognitionRef.current) {
      alert('Tarayıcınızda ses tanıma özelliği desteklenmiyor.');
      return;
    }
    if (isListening) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    } else {
      try {
        speechRecognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const raw = customPrompt !== undefined ? customPrompt : inputValue;
    const textToSend = raw.trim();
    if (!textToSend || isSending) return;

    if (isListening && speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    const userMessage: RobiMessageItem = {
      id: `usr_${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: Date.now(),
    };

    const nextList = [...messages.filter((m) => !m.isError), userMessage];
    setMessages(nextList);
    setInputValue('');
    setIsSending(true);

    // Trigger streak activity for studying with Robi
    try {
      onStreakTouch?.();
    } catch {
      // ignore
    }

    try {
      const scheduleSummary = currentSchedule
        ? `${currentSchedule.programTitle} (${currentSchedule.studyMode || 'Normal'}, Haftalık ${currentSchedule.totalWeeklyHours} saat)`
        : '';

      const reply = await chatWithRobiGemini({
        messages: nextList.map((m) => ({ role: m.role, text: m.text })),
        grade: activeGrade,
        userName: user?.name || '',
        scheduleSummary,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `robi_${Date.now()}`,
          role: 'model',
          text: reply,
          timestamp: Date.now(),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text: err?.message || 'Bağlantı sırasında bir sorun oluştu. Lütfen tekrar dene.',
          isError: true,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('Robi ile olan sohbet geçmişini temizlemek istiyor musun?')) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingId(null);
      const fresh = [buildInitialWelcome()];
      setMessages(fresh);
      try {
        localStorage.setItem(storageKey, JSON.stringify(fresh));
      } catch {
        // ignore
      }
    }
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
    }
  };

  const handleSpeakToggle = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('Tarayıcınız sesli okuma özelliğini desteklemiyor.');
      return;
    }

    if (speakingId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    // Clean markdown stars/bullets for clean audio reading
    const cleanText = text
      .replace(/[*#_~`]/g, '')
      .replace(/•/g, '')
      .replace(/\n+/g, '. ');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'tr-TR';
    utterance.pitch = activeVoiceConfig.pitch;
    utterance.rate = activeVoiceConfig.rate;

    const voices = getAvailableTurkishVoices();
    if (activeVoiceConfig.preferredVoiceURI) {
      const matched = voices.find((v) => v.voiceURI === activeVoiceConfig.preferredVoiceURI);
      if (matched) utterance.voice = matched;
    } else if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveToRobiNotes = (msgId: string, answerText: string) => {
    try {
      const noteStorageKey = `okulgo_notebook_v1_${user?.id || 'guest'}`;
      const rawNotes = localStorage.getItem(noteStorageKey);
      const existing = rawNotes ? JSON.parse(rawNotes) : [];

      // Extract a short title from the text
      const firstLine = answerText.split('\n').find((l) => l.trim().length > 0) || 'Robi Notu';
      const cleanTitle = firstLine.replace(/[*#]/g, '').trim().slice(0, 45) || 'Robi Tavsiye Notu';

      const newNote = {
        id: `note_robi_${Date.now()}`,
        title: `Robi: ${cleanTitle}`,
        subject: 'Genel',
        color: 'sky',
        content: answerText,
        checklist: [],
        pinned: true,
        updatedAt: new Date().toISOString(),
        editorMode: 'text',
      };

      const updated = [newNote, ...existing];
      localStorage.setItem(noteStorageKey, JSON.stringify(updated));
      setSavedToNotesId(msgId);
      setTimeout(() => setSavedToNotesId(null), 2500);
    } catch {
      alert('Not kaydedilirken bir hata oluştu.');
    }
  };

  const localStreak = useMemo(() => loadLocalStreak(), []);
  const todayKey = getLocalDateKey();
  const isStreakDoneToday = localStreak.lastActiveDate === todayKey;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 pb-28 lg:pb-12">
      {/* Top Hero & Persona Header */}
      <div className="relative overflow-hidden rounded-[32px] soft-glass-card p-5 sm:p-7 border border-white/40 dark:border-white/10 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Interactive Robi Mascot Avatar */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-sky-400/20 via-sky-500/10 to-transparent p-2 border border-sky-300/40 dark:border-sky-500/30 flex items-center justify-center shadow-lg">
                <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-16 h-16 sm:w-20 sm:h-20 robi-float" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white dark:border-slate-900" />
              </span>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                  <span>Robi</span>
                  <span className="text-[#0D84FF] dark:text-sky-400 text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060]">
                    Yapay Zekâ Asistanı
                  </span>
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800">
                  {activeGrade} Maarif Modeli
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium max-w-xl leading-relaxed">
                7/24 ders danışmanın, takıldığın soru rehberin ve sınav motivasyon koçun. Sorularını sor, anında adım adım yanıt al!
              </p>
            </div>
          </div>

          {/* Quick Action Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
            <button
              type="button"
              onClick={() => setIsVoiceSelectorOpen(true)}
              className="px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] cursor-pointer"
            >
              <span>{activeVoiceConfig.emoji}</span>
              <span>Sesi Değiştir</span>
            </button>

            {onOpenAvatarStudio && (
              <button
                type="button"
                onClick={onOpenAvatarStudio}
                className="px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] cursor-pointer"
              >
                <Palette className="w-4 h-4 text-[#0D84FF]" />
                <span>Robi&apos;yi Giydir</span>
              </button>
            )}

            <div className="px-3.5 py-2 rounded-2xl bg-orange-50 dark:bg-[#2A1D13] border border-orange-200/70 dark:border-orange-800/60 text-orange-700 dark:text-orange-300 text-xs font-extrabold inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <span>{localStreak.currentStreak || 1} Günlük Seri</span>
              {isStreakDoneToday && <Check className="w-3.5 h-3.5 text-emerald-500" />}
            </div>

            <button
              type="button"
              onClick={handleClearHistory}
              title="Sohbet Geçmişini Temizle"
              className="p-2 rounded-2xl soft-glass-sub hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 text-slate-500 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Robi Live (Gemini Live Style Voice Experience) Featured Hero Banner */}
      <div className="relative overflow-hidden rounded-[30px] p-4 sm:p-5 bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/20">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="relative shrink-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-md">
              <Mic className="w-6 h-6 sm:w-7 sm:h-7 text-white animate-pulse" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-80" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500 border-2 border-white" />
            </span>
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-black tracking-tight">
                Robi Live
              </span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white/20 border border-white/30 tracking-wider">
                Gemini Live Tarzı Sesli Sohbet
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-sky-100 font-medium leading-relaxed">
              Yazmaya gerek kalmadan canlı konuş; Robi seçtiğin ses tonuyla kesintisiz yanıtlasın!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-stretch sm:self-auto justify-end">
          <button
            type="button"
            onClick={() => setIsVoiceSelectorOpen(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm cursor-pointer hover:scale-105 active:scale-95"
          >
            <span>{activeVoiceConfig.emoji}</span>
            <span>{activeVoiceConfig.label}</span>
            <Sliders className="w-3.5 h-3.5 text-sky-200" />
          </button>

          <button
            type="button"
            onClick={() => setIsLiveOpen(true)}
            className="px-5 py-2.5 rounded-2xl bg-white text-blue-700 hover:bg-sky-50 text-xs font-black inline-flex items-center gap-2 transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>Canlı Başlat</span>
            <ArrowRight className="w-4 h-4 text-blue-700" />
          </button>
        </div>
      </div>

      {/* Robi Ecosystem & Quick Tools Hub */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#0D84FF]" />
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Robi Yetenekleri &amp; Hızlı Araçlar
            </h2>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Tek tıkla bağlan
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('solver')}
            className="p-3 rounded-2xl soft-glass-card hover:border-[#0D84FF] text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] flex items-center justify-center group-hover:bg-[#0D84FF] group-hover:text-white transition-colors">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Soru Çözücü</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Fotoğraflı Çözüm</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="p-3 rounded-2xl soft-glass-card hover:border-emerald-500 text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-[#133227] text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <NotebookPen className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Robi Notes</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">El Yazısı &amp; Analiz</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mistakes')}
            className="p-3 rounded-2xl soft-glass-card hover:border-orange-500 text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-[#2E1E12] text-orange-600 flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-colors">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Hata Kutusu</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Robi Tavsiyesi</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('optical')}
            className="p-3 rounded-2xl soft-glass-card hover:border-indigo-500 text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-[#1E1F3A] text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <ScanLine className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Optik AI Form</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Cevap Anahtarı</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('trialReport')}
            className="p-3 rounded-2xl soft-glass-card hover:border-amber-500 text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-[#2B2010] text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Deneme Raporu</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Net &amp; His Analizi</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onOpenDuel) onOpenDuel();
              else onNavigate('games');
            }}
            className="p-3 rounded-2xl soft-glass-card hover:border-violet-500 text-left transition-all hover:-translate-y-0.5 group cursor-pointer flex flex-col justify-between min-h-[96px]"
          >
            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-[#231B3E] text-violet-600 flex items-center justify-center group-hover:bg-violet-600 group-hover:text-white transition-colors">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">Bilgi Düellosu</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Arkadaşla Yarış</div>
            </div>
          </button>
        </div>
      </div>

      {/* Main Conversation Canvas */}
      <div className="rounded-[32px] soft-glass-card border border-white/40 dark:border-white/10 shadow-2xl flex flex-col min-h-[580px] overflow-hidden">
        {/* Chat Canvas Sub-header with Suggestion Chips */}
        <div className="p-3 sm:p-4 border-b border-slate-200/60 dark:border-slate-800/80 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
              {PROMPT_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = activeCategoryTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryTab(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'soft-glass-sub text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-bold text-slate-400 shrink-0 hidden sm:inline">
              Hızlı Konular
            </span>
          </div>

          {/* Preset Prompts horizontal scroll bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {PROMPT_CATEGORIES.find((c) => c.id === activeCategoryTab)?.prompts.map((promptText, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(promptText)}
                disabled={isSending}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-sky-50/80 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-200 border border-sky-200/60 dark:border-sky-800/40 transition-all shrink-0 text-left hover:scale-[1.01] cursor-pointer"
              >
                {promptText}
              </button>
            ))}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[640px]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSpeaking = speakingId === msg.id;
            const isCopied = copiedId === msg.id;
            const isSaved = savedToNotesId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-9 h-9 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-7 h-7" />
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[80%] rounded-3xl p-4 sm:p-5 shadow-sm space-y-2.5 ${
                    isUser
                      ? 'bg-gradient-to-r from-[#0D84FF] to-[#006EE6] text-white rounded-tr-none'
                      : msg.isError
                      ? 'bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-tl-none'
                      : 'bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-tl-none backdrop-blur-sm'
                  }`}
                >
                  {isUser ? (
                    <p className="text-[13.5px] sm:text-[14.5px] font-medium leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  ) : (
                    <FormattedRobiReply text={msg.text} />
                  )}

                  {/* Actions Bar for Robi answers */}
                  {!isUser && !msg.isError && (
                    <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.text)}
                          className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-600 dark:text-emerald-400">Kopyalandı</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Kopyala</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSpeakToggle(msg.id, msg.text)}
                          className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {isSpeaking ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                              <span className="text-rose-500">Durdur</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Sesli Dinle</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveToRobiNotes(msg.id, msg.text)}
                          className="px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {isSaved ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-600 dark:text-emerald-400">Robi Notes&apos;a Eklendi</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3.5 h-3.5 text-[#0D84FF]" />
                              <span>Robi Notes&apos;a Aktar</span>
                            </>
                          )}
                        </button>
                      </div>

                      <span className="text-[10px] text-slate-400 font-medium">
                        {new Date(msg.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isSending && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-7 h-7" />
              </div>
              <div className="bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-3xl rounded-tl-none p-4 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#0D84FF] animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full bg-[#0D84FF] animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full bg-[#0D84FF] animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
                  Robi düşünüyor ve hazırlıyor...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-slate-200/70 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-2 sm:gap-3"
          >
            <div className="relative flex-1">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                rows={1}
                placeholder={
                  isListening
                    ? 'Dinleniyor... Lütfen konuşun'
                    : 'Robi’ye soru sor, konu özeti iste veya taktik öğren...'
                }
                className={`w-full rounded-2xl bg-white/90 dark:bg-slate-950/80 border px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D84FF] resize-none transition-all ${
                  isListening
                    ? 'border-rose-500 ring-2 ring-rose-400/50 bg-rose-50/20'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
                style={{ maxHeight: '120px' }}
              />

              {isListening && (
                <span className="absolute right-3 bottom-3 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
                </span>
              )}
            </div>

            {/* Voice Input Button */}
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'Ses kaydını durdur' : 'Sesle yaz (Mikrofon)'}
              className={`p-3 rounded-2xl transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md'
                  : 'soft-glass-sub hover:border-[#0D84FF] text-slate-700 dark:text-slate-200'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              className={`p-3 rounded-2xl transition-all cursor-pointer shadow-md flex items-center justify-center shrink-0 ${
                inputValue.trim() && !isSending
                  ? 'bg-[#0D84FF] hover:bg-[#006EE6] text-white hover:scale-105 active:scale-95'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-60'
              }`}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 px-1">
            <span>Enter: Gönder · Shift+Enter: Yeni satır</span>
            <span>Maarif Modeli &amp; Soru Çözüm Asistanı</span>
          </div>
        </div>
      </div>

      {/* Robi Live (Gemini Live Experience) Modal */}
      <RobiLiveModal
        isOpen={isLiveOpen}
        onClose={() => setIsLiveOpen(false)}
        user={user}
        currentSchedule={currentSchedule}
        onStreakTouch={onStreakTouch}
        onSessionFinished={(turns) => {
          if (turns.length > 0) {
            const formattedTurns: RobiMessageItem[] = turns.map((t) => ({
              id: t.id,
              role: t.role,
              text: t.text,
              timestamp: t.timestamp,
            }));
            setMessages((prev) => [...prev, ...formattedTurns]);
          }
        }}
      />

      {/* Robi Voice Selector Modal */}
      <RobiVoiceSelectorModal
        isOpen={isVoiceSelectorOpen}
        onClose={() => setIsVoiceSelectorOpen(false)}
        avatarConfig={user?.avatarConfig}
        onVoiceChanged={(newCfg) => setActiveVoiceConfig(newCfg)}
      />
    </div>
  );
};
