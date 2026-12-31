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
  UserCircle2,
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

const ACTIVE_TAB_LABELS: Partial<Record<AppTab, string>> = {
  home: 'Ana Sayfa',
  creator: 'Program Kur',
  view: 'Programım',
  pomodoro: 'Pomodoro Odak',
  curriculum: 'Maarif Müfredat',
  games: 'Oyun & Test',
  tracker: 'Soru Takip',
  exams: 'Sınav Notlarım',
  flashcards: 'Bilgi Kartları',
  leaderboard: 'Ligler',
  plans: 'Planlar',
  notes: 'Robi Notes',
  teacher: 'Öğretmen Merkezi',
  optical: 'Optik AI',
  robi: 'Robi AI',
  robiFiles: 'Robi Files',
  solver: 'Soru Çözücü',
  mistakes: 'Hata Kutusu',
  trialReport: 'Deneme Raporu',
  resourceLesson: 'Robi STL',
  social: 'Sosyal Tünel',
  recap: '2026 Recap',
  admin: 'Dosyalar',
  beta: 'Beta & Destek',
  faq: 'SSS',
  about: 'Hakkımızda',
};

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
      { id: 'act-resource-lesson', label: 'Robi STL (Source to Lesson)', sublabel: 'Kaynak yükle; Konu PDF ve Çalışma PDF oluştur', tab: 'resourceLesson' },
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
      { id: 'act-about', label: 'Hakkımızda, Kurucular & Tasarımcılarımız', sublabel: 'okulGO nasıl geliştirildi? Çınar Çetin, Osman Efe Elmas, Muhammet Dağ & Hamza Toygun Toy', tab: 'about' },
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
  const activeTabLabel = ACTIVE_TAB_LABELS[activeTab] || 'Ana Sayfa';

  // Dynamic Island capsule adapts its glass tint to active mode (Pomodoro focus/break, New Year, or Soft Glass)
  const dynamicCapsuleClass = showPomodoroIsland
    ? livePomodoro.isRunning
      ? isDarkMode
        ? 'bg-[#1D3525] text-[#C4EED0] border-[#386B46]'
        : 'bg-[#D7F5DF] text-[#072711] border-[#A7DFB7]'
      : isDarkMode
      ? 'bg-[#3D2E0F] text-[#FFDEAA] border-[#74571C]'
      : 'bg-[#FFEBBE] text-[#281800] border-[#E6C77E]'
    : isNewYearMode
    ? isDarkMode
      ? 'bg-[#3D1519] text-[#FFDAD6] border-[#6E2C30]'
      : 'bg-[#FFDAD6] text-[#410002] border-[#E8B2AC]'
    : isDarkMode
    ? 'bg-[#1D2A44] text-[#D0DFF7] border-[#445369]'
    : 'bg-[#E8F0FE] text-[#0D1B2A] border-[#C4D1E6]';

  const brandGoClass = isNewYearMode
    ? isDarkMode
      ? 'text-[#FFB4AB]'
      : 'text-[#B3261E]'
    : isDarkMode
    ? 'text-[#A8C7FA]'
    : 'text-[#0B57D0]';

  const shortUserName = user
    ? (user.name || user.username || 'Öğrenci').trim().split(/\s+/)[0]
    : '';

  return (
    <header className="sticky top-2 sm:top-3 z-40 w-full px-2.5 sm:px-4 print:hidden pointer-events-none">
      <div className="pointer-events-auto max-w-[500px] lg:max-w-5xl mx-auto h-[56px] sm:h-[60px] px-2.5 sm:px-3.5 rounded-2xl hyper-glass border border-[#C4D1E6] dark:border-[#445369] flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Left Zone: Classic okulGO Brand + Desktop Primary Nav Links */}
        <div className="flex items-center gap-4 lg:gap-6 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 rounded-xl py-1 pr-1.5 hover:opacity-90 transition-opacity"
            aria-label="okulGO Ana Sayfa"
          >
            <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span className="okulgo-logo-font text-[20px] sm:text-[22px] tracking-[-0.04em] font-extrabold text-[#0D1B2A] dark:text-[#D0DFF7] select-none inline-flex items-baseline">
              okul<span className={`${brandGoClass} font-black`}>GO</span>
            </span>
          </button>

          <nav aria-label="Üst Hızlı Bağlantılar" className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'home'
                  ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                  : 'hyper-capsule-glass text-[#445369] dark:text-[#C4D1E6]'
              }`}
            >
              Ana Sayfa
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(hasSchedule ? 'view' : 'creator')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'creator' || activeTab === 'view'
                  ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                  : 'hyper-capsule-glass text-[#445369] dark:text-[#C4D1E6]'
              }`}
            >
              {hasSchedule ? 'Programım' : 'Program Kur'}
            </button>
            {onOpenOtherPanel && (
              <button
                type="button"
                onClick={onOpenOtherPanel}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hyper-capsule-glass text-[#223654] dark:text-[#C4D6F2] transition-colors"
              >
                Tüm Araçlar
              </button>
            )}
          </nav>
        </div>

        {/* Center Zone: The Dynamic Part (Interactive Dynamic Island Capsule + Drawer) */}
        <div
          ref={islandRef}
          className="hidden sm:flex relative flex-1 justify-center min-w-0 max-w-[215px] sm:max-w-[300px] lg:max-w-[340px]"
        >
          <button
            type="button"
            onClick={() => setIslandExpanded((prev) => !prev)}
            aria-expanded={islandExpanded}
            aria-label={
              islandExpanded
                ? 'Dinamik Ada menüsünü kapat'
                : 'Dinamik Ada arama ve canlı kontrolleri aç'
            }
            className={`w-full h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl border inline-flex items-center justify-between gap-1.5 sm:gap-2.5 cursor-pointer transition-[transform,background-color] duration-200 ${
              islandExpanded ? 'ring-2 ring-[#0B57D0]/30 dark:ring-[#A8C7FA]/35' : 'hover:scale-[1.01] active:scale-[0.98]'
            } ${dynamicCapsuleClass}`}
          >
            {showPomodoroIsland ? (
              <>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      livePomodoro.isRunning
                        ? 'bg-[#146C2E] text-white dark:bg-[#88D99B] dark:text-[#003917]'
                        : 'bg-[#7D5700] text-white dark:bg-[#F4BF50] dark:text-[#281800]'
                    }`}
                  >
                    <Timer className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[11px] font-extrabold tracking-tight hidden min-[420px]:inline whitespace-nowrap">
                    {livePomodoro.mode === 'break' ? 'Mola' : 'Odak'}
                  </span>
                </span>

                <span className="text-[11px] font-semibold opacity-75 truncate hidden sm:inline min-w-0">
                  {livePomodoro.focusLabel || (livePomodoro.isRunning ? 'Çalışıyor' : 'Hazır')}
                </span>

                <span className="flex items-center gap-1 shrink-0">
                  <span className="text-xs sm:text-[13px] font-extrabold tabular-nums tracking-tight whitespace-nowrap">
                    {formattedClock}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                      islandExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1.5 min-w-0">
                  <Search className={`w-3.5 h-3.5 shrink-0 ${brandGoClass}`} />
                  <span className="text-[11.5px] sm:text-xs font-bold truncate">
                    <span className="sm:hidden">{activeTab === 'home' ? 'Ara · Keşfet' : activeTabLabel}</span>
                    <span className="hidden sm:inline">
                      {activeTab === 'home' ? 'Ders, konu veya araç ara...' : `${activeTabLabel} · Hızlı Ara`}
                    </span>
                  </span>
                </span>

                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isDarkMode
                        ? 'bg-[#A8C7FA]/18 text-[#D3E3FD]'
                        : 'bg-[#0B57D0]/12 text-[#0B57D0]'
                    }`}
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Hızlı Menü</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                      islandExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </>
            )}
          </button>

          {/* Expanded Dynamic Island Drawer (revealed when dynamic center capsule is tapped) */}
          {islandExpanded && (
            <div
              role="dialog"
              aria-label="Dinamik Menü ve Arama"
              className="di-panel-enter fixed sm:absolute top-[60px] sm:top-[calc(100%+10px)] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[440px] max-w-[calc(100vw-24px)] rounded-[26px] sm:rounded-[28px] border ultra-solid-panel p-3 sm:p-3.5 space-y-2.5 z-50"
            >
              {/* Header Strip inside Dynamic Drawer */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#C4C6D0]/50 dark:border-[#44474F]/60">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className={`w-4 h-4 shrink-0 ${brandGoClass}`} />
                  <span className="text-xs font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] truncate">
                    Hızlı Arama &amp; Canlı Kontroller
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIslandExpanded(false)}
                  aria-label="Dinamik menüyü kapat"
                  className="w-8 h-8 rounded-full hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Live Pomodoro Activity Card when Pomodoro is active or on Pomodoro tab */}
              {showPomodoroIsland && (
                <div className="rounded-[22px] bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] flex items-center justify-center shrink-0">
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
                      className="flex-1 min-w-[104px] h-9 px-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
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
                <div className="flex items-center gap-2 px-3.5 h-10 rounded-xl hyper-capsule-glass border focus-within:border-[#0B57D0] dark:focus-within:border-[#A8C7FA]">
                  <Search className="w-4 h-4 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    placeholder="Ders, Maarif konusu, oyun veya araç ara..."
                    aria-label="Platform içinde ara"
                    className="w-full bg-transparent text-xs font-medium text-[#0F1E36] dark:text-[#EAF2FF] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Aramayı temizle"
                      className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[#415572] dark:text-[#B4C8E6] cursor-pointer"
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
                      className="px-2.5 py-1 rounded-lg bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Robi</span>
                    </button>
                  )}
                </div>

                {searchQuery.trim() && (
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pt-1">
                    {searchResults.length > 0 ? (
                      searchResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handlePickSearchResult(item)}
                          className="w-full px-3.5 py-2 rounded-xl hyper-capsule-glass hover:border-[#0B57D0]/50 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate text-[#0F1E36] dark:text-[#EAF2FF]">
                              {item.label}
                            </div>
                            <div className="text-[10.5px] font-medium truncate text-[#415572] dark:text-[#B4C8E6]">
                              {item.sublabel}
                            </div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
                        </button>
                      ))
                    ) : (
                      <div className="py-2 text-center text-xs font-medium text-[#415572] dark:text-[#B4C8E6]">
                        Sonuç bulunamadı.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions inside Dynamic Popover */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigate('creator')}
                  className="rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] px-3 py-2 flex items-center gap-2 text-left cursor-pointer min-w-0 transition-colors"
                >
                  <Rocket className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-extrabold leading-tight truncate">Program Kur</span>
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
                  className="rounded-xl bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] px-3 py-2 flex items-center gap-2 text-left cursor-pointer tabular-nums min-w-0 transition-colors"
                >
                  <Flame className="w-4 h-4 fill-current shrink-0" />
                  <span className="text-[11px] font-extrabold leading-tight truncate">{streakCount} Gün Seri</span>
                </button>

                {onOpenOtherPanel && (
                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onOpenOtherPanel();
                    }}
                    className="rounded-xl bg-[#D8E4F8] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#D8E4F8] px-3 py-2 flex items-center gap-2 text-left cursor-pointer min-w-0 transition-colors"
                  >
                    <LayoutGrid className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-extrabold leading-tight truncate">Tüm Araçlar</span>
                  </button>
                )}

                {!showPomodoroIsland && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('pomodoro')}
                    className="rounded-xl bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] px-3 py-2 flex items-center gap-2 text-left cursor-pointer min-w-0 transition-colors"
                  >
                    <Timer className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-extrabold leading-tight truncate">Pomodoro</span>
                  </button>
                )}

                {onToggleNewYearMode && (
                  <button
                    type="button"
                    onClick={onToggleNewYearMode}
                    aria-pressed={isNewYearMode}
                    className={`rounded-xl px-3 py-2 flex items-center gap-2 text-left cursor-pointer min-w-0 transition-colors ${
                      isNewYearMode
                        ? 'bg-[#C4EED0] hover:bg-[#B0E4BF] dark:bg-[#0F5223] dark:hover:bg-[#146C2E] text-[#072711] dark:text-[#C4EED0]'
                        : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                    }`}
                  >
                    <Snowflake className="w-4 h-4 shrink-0 text-[#B3261E] dark:text-[#FFB4AB]" />
                    <span className="text-[11px] font-extrabold leading-tight truncate">
                      {isNewYearMode ? 'Yılbaşı Açık' : 'Yılbaşı Modu'}
                    </span>
                  </button>
                )}

                {onOpenUltra && (
                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onOpenUltra();
                    }}
                    className={`rounded-xl px-3 py-2 flex items-center gap-2 text-left cursor-pointer min-w-0 transition-colors ${
                      isUltraActive
                        ? 'bg-[#0B57D0] text-white dark:bg-[#A8C7FA] dark:text-[#041E49]'
                        : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-extrabold leading-tight truncate">Super okulGO</span>
                  </button>
                )}
              </div>

              {/* Account Quick Footer */}
              {user && (
                <div className="pt-2 border-t border-white/60 dark:border-white/15 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigate('home')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hyper-capsule-glass text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA]" />
                    <span>Ana Sayfa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIslandExpanded(false);
                      onLogout();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFDAD6] hover:bg-[#F7C5BF] dark:bg-[#93000A] dark:hover:bg-[#B3261E] text-[#410002] dark:text-[#FFDAD6] text-xs font-extrabold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Çıkış Yap</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Zone: Classic Top Bar Controls (Search, Streak, Grid, Theme, Account) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Quick Search Button (Visible on small screens) */}
          <button
            type="button"
            onClick={() => setIslandExpanded((p) => !p)}
            aria-label="Arama ve Hızlı Menüyü Aç"
            className="sm:hidden w-8 h-8 rounded-xl hyper-capsule-glass text-[#0B57D0] dark:text-[#A8C7FA] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Streak Flame Button */}
          <button
            type="button"
            onClick={() =>
              triggerOkulGoStreakShareModal({
                streakCount: Math.max(0, streakCount),
                isNewCheckIn: false,
              })
            }
            title="Çalışma Serim"
            aria-label={`Çalışma serin: ${streakCount} gün`}
            className="inline-flex items-center gap-1 h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flame className={`w-3.5 h-3.5 shrink-0 ${streakActiveToday ? 'fill-current' : ''}`} />
            <span>{streakCount}</span>
          </button>

          {/* Quick Tools Grid Button */}
          {onOpenOtherPanel && (
            <button
              type="button"
              onClick={onOpenOtherPanel}
              title="Tüm Araçlar"
              aria-label="Tüm Araçlar Menüsü"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl hyper-capsule-glass text-[#0B57D0] dark:text-[#A8C7FA] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          )}

          {onToggleNewYearMode && (
            <button
              type="button"
              onClick={onToggleNewYearMode}
              aria-pressed={isNewYearMode}
              title={isNewYearMode ? 'Yılbaşı Modu Açık' : 'Yılbaşı Modunu Aç'}
              aria-label={isNewYearMode ? 'Yılbaşı Modu Açık' : 'Yılbaşı Modunu Aç'}
              className={`hidden md:inline-flex w-8 h-8 sm:w-9 sm:h-9 rounded-xl items-center justify-center shrink-0 cursor-pointer transition-colors ${
                isNewYearMode
                  ? 'bg-[#C4EED0] text-[#072711] dark:bg-[#0F5223] dark:text-[#C4EED0]'
                  : 'hyper-capsule-glass text-[#B3261E] dark:text-[#FFB4AB]'
              }`}
            >
              <Snowflake className="w-4 h-4" />
            </button>
          )}

          {/* Dark / Light Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={isDarkMode ? 'Açık Moda Geç' : 'Koyu Moda Geç'}
            aria-label={isDarkMode ? 'Açık Moda Geç' : 'Koyu Moda Geç'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {isDarkMode ? (
              <Sun className="w-3.5 h-3.5 text-[#F4BF50]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#0B57D0]" />
            )}
          </button>

          {/* User Profile Avatar */}
          {user ? (
            <button
              type="button"
              onClick={() => onOpenProfile?.(user.id)}
              aria-label="Profilimi Aç"
              className="h-8 sm:h-9 pl-1 pr-1 sm:pr-2.5 rounded-xl hyper-capsule-glass flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 max-w-[140px]"
            >
              <RobiUserAvatar user={user} sizeClass="w-7 h-7 rounded-lg" />
              <span className="hidden md:inline text-xs font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] truncate whitespace-nowrap">
                {shortUserName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D8E4F8] text-white dark:text-[#062E6F] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <UserCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Giriş</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
