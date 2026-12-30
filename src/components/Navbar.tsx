import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Search,
  X,
  ArrowUpRight,
  Moon,
  Sun,
  Flame,
  ShieldCheck,
  LayoutGrid,
  LogOut,
  Snowflake,
  Timer,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  Rocket,
  Home,
} from 'lucide-react';
import { User, MEB_GRADES_DATA } from '../types';
import { AppTab } from './HomePage';
import type { AccountSecurityTab } from './AccountSecurityModal';
import { MaarifGradeKey, normalizeGradeKey, getGamesForGrade } from '../data/maarifGamesRegistry';
import { RobiMascotIcon, RobiUserAvatar } from './RobiMascotIcon';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';
import {
  POMODORO_LIVE_EVENT,
  PomodoroLiveState,
  computeRemainingSeconds,
  formatPomodoroClock,
  loadPomodoroLiveState,
  resetPomodoroLiveState,
  togglePomodoroLiveRunning,
} from '../utils/pomodoroLiveState';

interface NavbarProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onChangeGrade?: (grade: MaarifGradeKey | 'Tüm Sınıflar') => Promise<boolean> | void;
  changingGrade?: boolean;
  hasSchedule: boolean;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isNewYearMode?: boolean;
  onToggleNewYearMode?: () => void;
  onOpenRobiChat?: () => void;
  onSelectGame?: (gameId: string) => void;
  onOpenSubscription?: () => void;
  onOpenUltra?: () => void;
  onOpenDuel?: () => void;
  onOpenOtherPanel?: () => void;
  onOpenAccountSecurity?: (tab: AccountSecurityTab) => void;
  onOpenAvatarStudio?: () => void;
  onOpenProfile?: (userId: string) => void;
  streakCount?: number;
  streakActiveToday?: boolean;
}

interface QuickSearchResult {
  id: string;
  label: string;
  sublabel: string;
  tab: AppTab;
  gameId?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  user,
  onOpenAuth,
  onLogout,
  hasSchedule,
  isDarkMode,
  onToggleDarkMode,
  isNewYearMode = false,
  onToggleNewYearMode,
  onOpenRobiChat,
  onSelectGame,
  onOpenUltra,
  onOpenDuel,
  onOpenOtherPanel,
  onOpenProfile,
  streakCount = 0,
  streakActiveToday = false,
}) => {
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [livePomodoro, setLivePomodoro] = useState<PomodoroLiveState>(() =>
    loadPomodoroLiveState()
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    computeRemainingSeconds(loadPomodoroLiveState())
  );

  const islandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncState = (nextState: PomodoroLiveState) => {
      setLivePomodoro(nextState);
      setRemainingSeconds(computeRemainingSeconds(nextState));
    };

    const handleLiveEvent = (e: Event) => {
      const detail = (e as CustomEvent<PomodoroLiveState>).detail;
      if (detail) {
        syncState(detail);
      } else {
        syncState(loadPomodoroLiveState());
      }
    };

    window.addEventListener(POMODORO_LIVE_EVENT, handleLiveEvent);
    return () => {
      window.removeEventListener(POMODORO_LIVE_EVENT, handleLiveEvent);
    };
  }, []);

  useEffect(() => {
    if (!livePomodoro.isRunning) {
      setRemainingSeconds(computeRemainingSeconds(livePomodoro));
      return;
    }
    const tick = () => {
      setRemainingSeconds(computeRemainingSeconds(livePomodoro));
    };
    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [livePomodoro]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (islandRef.current && !islandRef.current.contains(e.target as Node)) {
        setIslandExpanded(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIslandExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentGradeKey = user ? normalizeGradeKey(user.grade) : null;

  const searchResults = useMemo<QuickSearchResult[]>(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const baseActions: QuickSearchResult[] = [
      { id: 'act-robi-files', label: 'Robi Files (Dosya Merkezi & 2027 Takvimi)', sublabel: 'Dosya yükle, PDF föyleri ve Robi 2027 Takvimi indir', tab: 'robiFiles' },
      { id: 'act-robi-live', label: 'Robi Live (Canlı Sesli Sohbet)', sublabel: 'Gemini Live tarzı sesli konuşma ve Robi sesi seçimi', tab: 'robi' },
      { id: 'act-robi', label: 'Robi Yapay Zekâ Asistanı', sublabel: '7/24 soru sor, konu özeti ve sınav taktiği al', tab: 'robi' },
      { id: 'act-social', label: 'Sosyal Tünel & Başarımlar', sublabel: 'Başarılarını paylaş, arkadaşlarını takip et', tab: 'social' },
      { id: 'act-recap-2026', label: 'okulGO 2026 Recap (Özellikler & Yeni Üyeler)', sublabel: 'Yayındaki tüm özellikler ve canlı yeni üye sayacı', tab: 'recap' },
      { id: 'act-resource-lesson', label: 'Kaynaktan Ders Öğren (PDF & Not Analizi)', sublabel: 'PDF, fotoğraf veya not yükle; AI normal ders arayüzünde anlatsın', tab: 'resourceLesson' },
      { id: 'act-solver', label: 'Fotoğraflı Soru Çözücü (Sınıf Seviyesine Göre)', sublabel: 'Sorunun fotoğrafını yükle, sınıfına uygun adım adım çözüm al', tab: 'solver' },
      { id: 'act-mistakes', label: 'Hata Kutusu (Fotoğraflı & Robi Analizi)', sublabel: 'Çözemediğin soruyu fotoğrafla ekle, altında Robi Analizi ile öneri al', tab: 'mistakes' },
      { id: 'act-plans', label: 'Pro ve Plus Planları (Blog & Video)', sublabel: 'Tüm abonelik bilgileri, rehber ve ücretsiz kazanma yolları', tab: 'plans' },
      { id: 'act-trial-report', label: 'Deneme Raporu (AI Analiz, Tavsiye & Program)', sublabel: 'Deneme sonuçları, hissettiklerin ve isteklerinle kişisel rapor & program', tab: 'trialReport' },
      { id: 'act-optical', label: 'Kitap Cevap Anahtarı & AI Optik Analiz', sublabel: 'Optik formunu yükle, eksik konularını & PDF raporunu al', tab: 'optical' },
      { id: 'act-creator', label: 'Yeni Çalışma Programı Oluştur', sublabel: 'Haftalık Maarif Planlayıcı', tab: 'creator' },
      { id: 'act-games', label: 'Maarif Oyun, Test & Hata Kutusu', sublabel: currentGradeKey ? `${currentGradeKey} Konu Oyunları` : 'Kayıtlı öğrencilere özel', tab: 'games' },
      { id: 'act-duel', label: 'Arkadaşla Bilgi Düellosu', sublabel: '5-10 soruluk canlı sınıf düellosu & PDF rapor', tab: 'games' },
      { id: 'act-tracker', label: 'Günlük Soru Sayacı & Deneme Net Grafiği', sublabel: 'Ders ders soru girişi ve Optik AI net birleştirme', tab: 'tracker' },
      { id: 'act-exams', label: 'Sınav Notlarım & Yazılı Haftası', sublabel: 'Notlarını gir, ortalamanı gör, geri sayım & prova', tab: 'exams' },
      { id: 'act-flashcards', label: 'Çevirmeli Bilgi Kartları (Flashcard)', sublabel: 'İngilizce, Fen, İnkılap Biliyorum / Tekrar Et', tab: 'flashcards' },
      { id: 'act-notes', label: 'Robi Notes', sublabel: 'El yazısı düzeltme & Robi AI konu analizi', tab: 'notes' },
      { id: 'act-teacher', label: 'Öğretmen Merkezi (Ödev, Not & Dosya)', sublabel: 'Öğretmen paylaşımları ve öğretmen kaydı', tab: 'teacher' },
      { id: 'act-pomodoro', label: 'Pomodoro Odak Sayacı', sublabel: '25 dk odak + 5 dk mola + PDF rapor', tab: 'pomodoro' },
      { id: 'act-pomodoro-room', label: 'Ortak Pomodoro Odası', sublabel: 'Arkadaşlarınla canlı ortak çalışma sayacı & sohbet', tab: 'pomodoro' },
      { id: 'act-curriculum', label: 'Maarif Modeli Müfredat Konuları', sublabel: '5, 6, 7 ve 8. sınıf tüm temalar', tab: 'curriculum' },
      { id: 'act-view', label: 'Kayıtlı Programlarım', sublabel: hasSchedule ? 'Haftalık tabloyu aç' : 'Görünüme git', tab: 'view' },
      { id: 'act-leaderboard', label: 'Ligler (Bronz → Obsidyen)', sublabel: 'Bronz, Altın, Elmas, Obsidyen · 1. ol ve Pro kazan!', tab: 'leaderboard' },
      { id: 'act-admin', label: 'Dosyalar & Ders Programları', sublabel: 'PDF föyleri ve kaynaklar', tab: 'admin' },
      { id: 'act-beta', label: 'Beta Tester & Hata Bildir', sublabel: 'Beta kodu girişi, erken erişim ve hata bildirimi', tab: 'beta' },
      { id: 'act-faq', label: 'Sıkça Sorulan Sorular (SSS)', sublabel: 'Platform kullanımı, Ligler, Optik AI & üyelik yanıtları', tab: 'faq' },
      { id: 'act-about', label: 'Hakkımızda, Kurucular & Tasarımcılarımız', sublabel: 'okulGO nasıl geliştirildi? Çınar Çetin, Osman Efe Elmas & Muhammet Dağ', tab: 'about' },
    ];

    if (!q) return [];

    const matched: QuickSearchResult[] = [];
    baseActions.forEach((item) => {
      if (
        item.label.toLocaleLowerCase('tr-TR').includes(q) ||
        item.sublabel.toLocaleLowerCase('tr-TR').includes(q)
      ) {
        matched.push(item);
      }
    });

    if (currentGradeKey) {
      const gradeGames = getGamesForGrade(currentGradeKey);
      for (const g of gradeGames) {
        if (
          g.gameTitle.toLocaleLowerCase('tr-TR').includes(q) ||
          g.topicName.toLocaleLowerCase('tr-TR').includes(q) ||
          g.subject.toLocaleLowerCase('tr-TR').includes(q)
        ) {
          matched.push({
            id: `game-${g.id}`,
            label: g.gameTitle,
            sublabel: `${g.subject} · ${g.topicName}`,
            tab: 'games',
            gameId: g.id,
          });
          if (matched.length >= 8) break;
        }
      }
    } else {
      const targetData = MEB_GRADES_DATA['7. Sınıf'];
      for (const subj of targetData.subjects) {
        for (const t of subj.keyTopics) {
          if (
            t.toLocaleLowerCase('tr-TR').includes(q) ||
            subj.name.toLocaleLowerCase('tr-TR').includes(q)
          ) {
            matched.push({
              id: `topic-${subj.name}-${t}`,
              label: t,
              sublabel: `${subj.name} · Maarif Müfredatı`,
              tab: 'curriculum',
            });
            if (matched.length >= 8) break;
          }
        }
      }
    }

    return matched.slice(0, 6);
  }, [searchQuery, currentGradeKey, hasSchedule]);

  const handlePickSearchResult = (item: QuickSearchResult) => {
    setIslandExpanded(false);
    setSearchQuery('');
    if (item.id === 'act-duel' && onOpenDuel) {
      onOpenDuel();
    } else if (item.gameId && onSelectGame) {
      onSelectGame(item.gameId);
    } else {
      setActiveTab(item.tab);
    }
  };

  const handleNavigate = (tab: AppTab) => {
    setActiveTab(tab);
    setIslandExpanded(false);
  };

  const showPomodoroIsland = livePomodoro.active || activeTab === 'pomodoro';
  const totalPhaseSeconds = Math.max(
    1,
    (livePomodoro.mode === 'break' ? livePomodoro.breakDuration : livePomodoro.workDuration) * 60
  );
  const pomodoroProgressPct = Math.max(
    0,
    Math.min(100, Math.round(((totalPhaseSeconds - remainingSeconds) / totalPhaseSeconds) * 100))
  );
  const formattedClock = formatPomodoroClock(remainingSeconds);
  const isUltraActive = user?.role === 'admin';

  const islandCapsuleClass = isNewYearMode
    ? isDarkMode
      ? 'bg-[#2B1215]/92 text-[#FFDAD6] border-[#FFB4AB]/30 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.6)]'
      : 'bg-[#FFDAD6]/92 text-[#410002] border-[#B3261E]/25 shadow-[0_10px_24px_-8px_rgba(179,38,30,0.22)]'
    : isDarkMode
    ? 'soft-glass-gradient bg-gradient-to-b from-[#1A315A]/88 to-[#0F203E]/82 text-[#EAF2FF] border-[#82BFFF]/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_28px_-8px_rgba(0,0,0,0.58)]'
    : 'soft-glass-gradient bg-gradient-to-b from-white/90 to-[#E6F1FF]/80 text-[#0F1E36] border-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_10px_28px_-10px_rgba(11,105,227,0.24)]';

  const islandGoColorClass = isNewYearMode
    ? isDarkMode
      ? 'text-[#FFB4AB]'
      : 'text-[#B3261E]'
    : isDarkMode
    ? 'text-[#82BFFF]'
    : 'text-[#0B69E3]';

  const islandMenuPillClass = isNewYearMode
    ? isDarkMode
      ? 'bg-[#0F5223] text-[#C4EED0]'
      : 'bg-[#C4EED0] text-[#072711]'
    : isDarkMode
    ? 'bg-[#124594]/80 text-[#D6E9FF] border border-[#82BFFF]/25'
    : 'bg-[#D6E9FF]/90 text-[#083B82] border border-white/80';

  const islandDotBorderClass = isNewYearMode
    ? isDarkMode
      ? 'border-[#2B1215]'
      : 'border-[#FFDAD6]'
    : isDarkMode
    ? 'border-[#122444]'
    : 'border-[#FFFFFF]';

  return (
    <header className="sticky top-2 sm:top-2.5 z-40 px-3 sm:px-5 pointer-events-none flex flex-col items-center">
      <div
        ref={islandRef}
        className="pointer-events-auto relative flex flex-col items-center w-full max-w-[520px]"
      >
        {/* Dynamic Island Capsule Trigger */}
        <button
          type="button"
          onClick={() => setIslandExpanded((prev) => !prev)}
          aria-expanded={islandExpanded}
          aria-label={
            islandExpanded
              ? 'Dinamik Ada menüsünü kapat'
              : 'Dinamik Ada menüsünü ve seçenekleri aç'
          }
          className={`group relative inline-flex items-center justify-between gap-2 sm:gap-3.5 rounded-full cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.34,1.48,0.56,1)] border max-w-[calc(100vw-24px)] ${
            showPomodoroIsland
              ? 'min-w-[224px] sm:min-w-[304px] px-2.5 sm:px-3.5 h-11 sm:h-12'
              : 'min-w-[188px] sm:min-w-[248px] px-3 sm:px-4 h-11 sm:h-12'
          } ${
            islandExpanded ? 'scale-[1.02]' : 'hover:scale-[1.02] active:scale-[0.97]'
          } ${islandCapsuleClass}`}
        >
          {/* Left Zone: Timer Icon when Pomodoro active OR Robi Logo */}
          {showPomodoroIsland ? (
            <span className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span
                className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 ${
                  livePomodoro.isRunning
                    ? 'bg-[#146C2E] text-[#C4EED0]'
                    : 'bg-[#FFDEAA] text-[#281800]'
                }`}
              >
                <Timer className="w-4 h-4" />
                {livePomodoro.isRunning && (
                  <span
                    aria-hidden="true"
                    className={`hidden sm:block absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#2ED47A] border-2 ${islandDotBorderClass} animate-pulse`}
                  />
                )}
              </span>
              <span className="text-[11px] font-extrabold tracking-tight opacity-85 hidden sm:inline">
                {livePomodoro.mode === 'break' ? 'Mola' : 'Odak'}
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-2 shrink-0">
              <RobiMascotIcon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
              <span className="okulgo-logo-font text-[15px] sm:text-[17px] tracking-[-0.03em] whitespace-nowrap">
                okul
                <span className={islandGoColorClass}>GO</span>
              </span>
            </span>
          )}

          {/* Center Zone: okulGO lockup during Pomodoro OR Compact status */}
          {showPomodoroIsland ? (
            <span className="flex items-center gap-1.5 min-w-0">
              <RobiMascotIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span className="okulgo-logo-font text-[13.5px] sm:text-[15px] tracking-[-0.03em] whitespace-nowrap truncate">
                okul
                <span className={islandGoColorClass}>GO</span>
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[11px] font-bold truncate">
              <Flame
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDarkMode ? 'text-[#F4BF50]' : 'text-[#7D5700]'
                } ${streakActiveToday ? 'fill-current' : ''}`}
              />
              <span className="tabular-nums opacity-90">{streakCount}</span>
              {isNewYearMode && (
                <Snowflake
                  className={`w-3 h-3 shrink-0 ${
                    isDarkMode ? 'text-[#88D99B]' : 'text-[#146C2E]'
                  }`}
                />
              )}
            </span>
          )}

          {/* Right Zone: Remaining Time on Pomodoro OR Expand Pill Cue */}
          {showPomodoroIsland ? (
            <span className="flex items-center gap-1.5 shrink-0">
              <span
                className={`px-2.5 py-1 rounded-full text-[12px] sm:text-[13px] font-extrabold tabular-nums tracking-tight ${
                  livePomodoro.isRunning
                    ? 'bg-[#146C2E] text-white dark:bg-[#C4EED0] dark:text-[#072711]'
                    : 'bg-[#FFDEAA] text-[#281800]'
                }`}
              >
                {formattedClock}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                  islandExpanded ? 'rotate-180' : ''
                }`}
              />
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1 pl-2.5 pr-2 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 ${islandMenuPillClass}`}
            >
              <span>{islandExpanded ? 'Kapat' : 'Menü'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  islandExpanded ? 'rotate-180' : ''
                }`}
              />
            </span>
          )}
        </button>

        {/* Expanded Dynamic Island Drawer (revealed when tapped) */}
        {islandExpanded && (
          <div
            role="dialog"
            aria-label="Dinamik Ada Seçenekleri"
            className="di-panel-enter w-full mt-1.5 rounded-[26px] sm:rounded-[28px] border ultra-solid-panel p-3 sm:p-3.5 space-y-2.5"
          >
            {/* Header Strip inside Expanded Island */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#C4C6D0]/60 dark:border-[#44474F]">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] text-left cursor-pointer transition-colors"
              >
                <RobiMascotIcon polyBackdrop className="w-8 h-8 shrink-0" />
                <div className="leading-tight">
                  <div className="okulgo-logo-font text-base tracking-[-0.03em] text-[#191C22] dark:text-[#E1E2EA]">
                    okul<span className="text-[#0B57D0] dark:text-[#A8C7FA]">GO</span>
                  </div>
                  <div className="text-[10px] font-bold text-[#44474F] dark:text-[#C4C6D0] flex items-center gap-1">
                    <Home className="w-2.5 h-2.5" />
                    <span>Ana Sayfaya Dön</span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIslandExpanded(false)}
                aria-label="Dinamik Adayı Kapat"
                className="w-8 h-8 rounded-full bg-[#EBF0F7] dark:bg-[#272A33] hover:bg-[#DDE3EE] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Pomodoro Activity Card when Pomodoro is active or on Pomodoro tab */}
            {showPomodoroIsland && (
              <div className="rounded-[22px] bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center shrink-0">
                      <Timer className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold uppercase tracking-wide opacity-80">
                        {livePomodoro.mode === 'break' ? 'Mola Süresi' : 'Pomodoro Odak'}
                      </div>
                      <div className="text-xs font-bold truncate">
                        {livePomodoro.focusLabel || (livePomodoro.isRunning ? 'Sayaç çalışıyor' : 'Duraklatıldı / Hazır')}
                      </div>
                    </div>
                  </div>
                  <div className="hyper-num text-2xl font-extrabold tabular-nums shrink-0">
                    {formattedClock}
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] transition-[width] duration-300"
                    style={{ width: `${pomodoroProgressPct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = togglePomodoroLiveRunning();
                      setLivePomodoro(next);
                      setRemainingSeconds(computeRemainingSeconds(next));
                    }}
                    className="flex-1 min-w-[104px] h-9 px-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {livePomodoro.isRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5 shrink-0" />
                        <span>Duraklat</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>Başlat</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = resetPomodoroLiveState();
                      setLivePomodoro(next);
                      setRemainingSeconds(computeRemainingSeconds(next));
                    }}
                    title="Sayacı Sıfırla"
                    aria-label="Sayacı Sıfırla"
                    className="w-9 h-9 rounded-full bg-white/70 hover:bg-white dark:bg-black/20 dark:hover:bg-black/35 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  {activeTab !== 'pomodoro' && (
                    <button
                      type="button"
                      onClick={() => handleNavigate('pomodoro')}
                      className="h-9 px-3 rounded-full bg-white/80 hover:bg-white dark:bg-black/25 dark:hover:bg-black/40 text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                    >
                      Ekranı Aç
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quick Search Input */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 px-3.5 h-10 rounded-full bg-[#EBF0F7] dark:bg-[#272A33] border border-transparent focus-within:border-[#0B57D0] dark:focus-within:border-[#A8C7FA]">
                <Search className="w-4 h-4 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ders, Maarif konusu, oyun veya araç ara..."
                  aria-label="Platform içinde ara"
                  className="w-full bg-transparent text-xs font-medium text-[#191C22] dark:text-[#E1E2EA] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Aramayı temizle"
                    className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[#44474F] dark:text-[#C4C6D0] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                {onOpenRobiChat && (
                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onOpenRobiChat();
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#5E5699] hover:bg-[#4A4280] dark:bg-[#C9BFFF] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Robi</span>
                  </button>
                )}
              </div>

              {searchQuery.trim() && (
                <div className="max-h-48 overflow-y-auto space-y-1 pt-1">
                  {searchResults.length > 0 ? (
                    searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePickSearchResult(item)}
                        className="w-full px-3 py-2 rounded-2xl text-left flex items-center justify-between gap-2 bg-[#F1F4FA] dark:bg-[#1C2028] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate text-[#191C22] dark:text-[#E1E2EA]">
                            {item.label}
                          </div>
                          <div className="text-[10.5px] font-medium truncate text-[#44474F] dark:text-[#C4C6D0]">
                            {item.sublabel}
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
                      </button>
                    ))
                  ) : (
                    <div className="py-2 text-center text-xs font-medium text-[#44474F] dark:text-[#C4C6D0]">
                      Sonuç bulunamadı.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Expressive Option Tiles (All former Top-Bar Options tucked cleanly inside) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleNavigate('creator')}
                className="m3e-squircle-tile bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0"
              >
                <Rocket className="w-4 h-4 shrink-0" />
                <span className="text-[11px] sm:text-xs font-extrabold leading-tight">Program Kur</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIslandExpanded(false);
                  triggerOkulGoStreakShareModal({
                    streakCount: Math.max(0, streakCount),
                    isNewCheckIn: false,
                  });
                }}
                className="m3e-squircle-tile bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer tabular-nums min-w-0"
              >
                <Flame className="w-4 h-4 fill-current shrink-0" />
                <span className="text-[11px] sm:text-xs font-extrabold leading-tight">{streakCount} Gün Seri</span>
              </button>

              {onOpenOtherPanel && (
                <button
                  type="button"
                  onClick={() => {
                    setIslandExpanded(false);
                    onOpenOtherPanel();
                  }}
                  className="m3e-squircle-tile bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF] px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0"
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-extrabold leading-tight">Tüm Araçlar</span>
                </button>
              )}

              {!showPomodoroIsland && (
                <button
                  type="button"
                  onClick={() => handleNavigate('pomodoro')}
                  className="m3e-squircle-tile bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0"
                >
                  <Timer className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-extrabold leading-tight">Pomodoro</span>
                </button>
              )}

              {onToggleNewYearMode && (
                <button
                  type="button"
                  onClick={onToggleNewYearMode}
                  aria-pressed={isNewYearMode}
                  className={`m3e-squircle-tile px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0 ${
                    isNewYearMode
                      ? 'bg-[#C4EED0] hover:bg-[#B0E4BF] dark:bg-[#0F5223] dark:hover:bg-[#146C2E] text-[#072711] dark:text-[#C4EED0]'
                      : 'bg-[#EBF0F7] hover:bg-[#DDE3EE] dark:bg-[#272A33] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA]'
                  }`}
                >
                  <Snowflake className="w-4 h-4 shrink-0 text-[#B3261E] dark:text-[#FFB4AB]" />
                  <span className="text-[11px] sm:text-xs font-extrabold leading-tight">
                    {isNewYearMode ? 'Yılbaşı Açık' : 'Yılbaşı Modu'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleDarkMode}
                className="m3e-squircle-tile bg-[#EBF0F7] hover:bg-[#DDE3EE] dark:bg-[#272A33] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA] px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0"
              >
                {isDarkMode ? (
                  <Sun className="w-4 h-4 text-[#F4BF50] shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-[#0B57D0] shrink-0" />
                )}
                <span className="text-[11px] sm:text-xs font-extrabold leading-tight">
                  {isDarkMode ? 'Açık Mod' : 'Koyu Mod'}
                </span>
              </button>

              {onOpenUltra && (
                <button
                  type="button"
                  onClick={() => {
                    setIslandExpanded(false);
                    onOpenUltra();
                  }}
                  className={`m3e-squircle-tile px-2.5 sm:px-3 py-2.5 flex items-center gap-2 text-left cursor-pointer min-w-0 ${
                    isUltraActive
                      ? 'bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#062E6F]'
                      : 'bg-[#EBF0F7] hover:bg-[#DDE3EE] dark:bg-[#272A33] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-extrabold leading-tight">Super okulGO</span>
                </button>
              )}
            </div>

            {/* Profile & Account Strip */}
            <div className="pt-2 border-t border-[#C4C6D0]/60 dark:border-[#44474F] flex items-center justify-between gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onOpenProfile?.(user.id);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full bg-[#F1F4FA] dark:bg-[#1C2028] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] text-left cursor-pointer transition-colors min-w-0 flex-1"
                  >
                    <RobiUserAvatar user={user} sizeClass="w-8 h-8 rounded-xl" />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="text-xs font-extrabold text-[#191C22] dark:text-[#E1E2EA] truncate">
                        {user.username ? `@${user.username}` : user.name}
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#44474F] dark:text-[#C4C6D0] truncate">
                        {user.role === 'admin'
                          ? `Super okulGO · ${user.grade}`
                          : user.role === 'teacher'
                          ? `Öğretmen · ${user.branch || user.grade}`
                          : `${user.grade}${user.section ? ` · ${user.section.replace(' Şubesi', '')}` : ''}`}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onLogout();
                    }}
                    title="Çıkış Yap"
                    aria-label="Çıkış Yap"
                    className="h-10 px-3 rounded-full bg-[#FFDAD6] hover:bg-[#F7C5BF] dark:bg-[#93000A] dark:hover:bg-[#B3261E] text-[#410002] dark:text-[#FFDAD6] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Çıkış</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIslandExpanded(false);
                    onOpenAuth();
                  }}
                  className="w-full h-10 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Giriş Yap / okulGO&apos;ya Katıl</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
