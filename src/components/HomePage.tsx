import React, { useState } from 'react';
import {
  Rocket,
  Calendar,
  BookOpen,
  FolderOpen,
  ArrowRight,
  FileText,
  Sparkles,
  Gamepad2,
  Lock,
  Clock,
  MessageCircle,
  Camera,
  NotebookPen,
  RotateCcw,
  RotateCw,
  ClipboardCheck,
  ScanLine,
  Info,
  Target,
  CalendarClock,
  Layers,
  Swords,
  BookOpenCheck,
  GraduationCap,
  HelpCircle,
  Atom,
  Globe,
  Languages,
  FileUp,
  ClipboardList,
  Palette,
  Play,
  AlertCircle,
  Pin,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Flame,
  Trophy,
  Check,
  BarChart3,
  ListTodo,
  CheckCircle2,
  Star,
} from 'lucide-react';
import type { BannerPresetPayload } from './HomeBanners';
import { DailyStreakCard } from './DailyStreakCard';
import { ProgressDashboard } from './ProgressDashboard';
import { RightProgressSidebar } from './RightProgressSidebar';
import { ClassLeagueCard } from './ClassLeagueCard';
import { HyperIconTile, HyperClockRing } from './HyperWidgets';
import { M3WavyLinearProgress, M3ScallopedIcon } from './M3Expressive';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';
import {
  AISchedule,
  AchievementBadge,
  HomeMiniCardId,
  MEB_GRADES_DATA,
  TeacherResourceItem,
  User,
} from '../types';
import { getGamesForGrade, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { RobiMascotIcon, RobiUserAvatar } from './RobiMascotIcon';
import { getUserEffectiveLeagueState } from '../utils/weeklyLeague';
import {
  formatStudyDuration,
  getEffectiveStreakState,
  getLocalDateKey,
  loadLocalStreak,
} from '../utils/streakStorage';
import {
  loadCachedTeacherResources,
  subscribeTeacherResourcesFromFirestore,
} from '../services/firestoreTeacher';
import {
  DAILY_QUESTS_UPDATED_EVENT,
  DailyQuestProgressState,
  getDailyQuestsForToday,
  getTimeUntilDailyResetLabel,
  loadDailyQuestProgress,
} from '../utils/dailyQuests';
import {
  getTodayTurkishDayName,
  loadWeeklyStudyLog,
} from '../utils/studyProgress';

export type AppTab =
  | 'home'
  | 'robi'
  | 'creator'
  | 'view'
  | 'pomodoro'
  | 'curriculum'
  | 'games'
  | 'notes'
  | 'robiFiles'
  | 'leaderboard'
  | 'admin'
  | 'plans'
  | 'optical'
  | 'about'
  | 'tracker'
  | 'exams'
  | 'flashcards'
  | 'teacher'
  | 'beta'
  | 'resourceLesson'
  | 'trialReport'
  | 'solver'
  | 'recap'
  | 'faq'
  | 'social'
  | 'mistakes';

interface HomePageProps {
  user: User | null;
  hasSchedule: boolean;
  currentSchedule: AISchedule | null;
  savedCount: number;
  isDarkMode?: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenDuel?: () => void;
  onApplyBannerPreset: (preset: BannerPresetPayload) => void;
  onOpenTemplateFromBanner: () => void;
  onOpenRobiChat?: () => void;
  onOpenAvatarStudio?: () => void;
  onPlayGame?: (gameId: string) => void;
  onOpenAuth?: () => void;
  onOpenTeacherAuth?: () => void;
  onUserUpdated?: (user: User) => void;
  onStreakTouch?: () => void;
  onShareAchievement?: (badge: AchievementBadge) => void;
  onOpenProfile?: (userId: string) => void;
  onOpenSubscription?: () => void;
  streakRefreshTick?: number;
}

const WEEKDAY_SHOWCASE = [
  {
    shortDay: 'PZT',
    subject: 'Fen Bilimleri',
    tint: 'bg-[#D6E9FF] dark:bg-[#0E3568] text-[#026AA2] dark:text-[#7CC8FF] border border-[#BDD5F2] dark:border-[#25406B]',
  },
  {
    shortDay: 'SAL',
    subject: 'Matematik',
    tint: 'bg-[#0D84FF] text-white border border-[#0D84FF]',
  },
  {
    shortDay: 'ÇAR',
    subject: 'Sosyal Bilgiler',
    tint: 'bg-[#DCE4FF] dark:bg-[#1F2F6B] text-[#2446B8] dark:text-[#A6C0FF] border border-[#BDD5F2] dark:border-[#25406B]',
  },
  {
    shortDay: 'PER',
    subject: 'Türkçe',
    tint: 'bg-[#DFEBF9] dark:bg-[#193156] text-[#0B4FA8] dark:text-[#8AC8FF] border border-[#BDD5F2] dark:border-[#25406B]',
  },
  {
    shortDay: 'CUM',
    subject: 'Din Kültürü ve A.B.',
    tint: 'bg-[#CBEAFF] dark:bg-[#0D3C66] text-[#00558C] dark:text-[#82D0FF] border border-[#BDD5F2] dark:border-[#25406B]',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  user,
  hasSchedule,
  currentSchedule,
  savedCount,
  isDarkMode = false,
  onNavigate,
  onOpenDuel,
  onApplyBannerPreset,
  onOpenTemplateFromBanner,
  onOpenRobiChat,
  onOpenAvatarStudio,
  onPlayGame,
  onOpenAuth,
  onOpenTeacherAuth,
  onUserUpdated,
  onStreakTouch,
  streakRefreshTick = 0,
  onShareAchievement,
  onOpenProfile,
  onOpenSubscription,
}) => {
  const [exportingPdfIdx, setExportingPdfIdx] = useState<number | null>(null);
  const [exportingOptik, setExportingOptik] = useState(false);
  const [exportingDeneme20, setExportingDeneme20] = useState(false);

  const ALL_MINI_CARD_IDS: HomeMiniCardId[] = ['pomodoro', 'streak', 'homework', 'league'];
  const miniCardsStorageKey = `okulgo_pinned_mini_cards_v1_${user?.id || 'guest'}`;

  const [pinnedMiniCards, setPinnedMiniCards] = useState<HomeMiniCardId[]>(() => {
    try {
      const raw = localStorage.getItem(miniCardsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((x): x is HomeMiniCardId =>
            ['pomodoro', 'streak', 'homework', 'league'].includes(x)
          );
          if (filtered.length > 0) return filtered;
        }
      }
    } catch {}
    return ALL_MINI_CARD_IDS;
  });
  const [editingMiniCards, setEditingMiniCards] = useState(false);
  const [miniBannerIdx, setMiniBannerIdx] = useState(0);
  const [miniBannerPaused, setMiniBannerPaused] = useState(false);
  const [teacherResources, setTeacherResources] = useState<TeacherResourceItem[]>(() =>
    loadCachedTeacherResources()
  );
  const [dailyQuestProgress, setDailyQuestProgress] = useState<DailyQuestProgressState>(() =>
    loadDailyQuestProgress(user?.id)
  );
  const [dailyResetLabel, setDailyResetLabel] = useState<string>(() =>
    getTimeUntilDailyResetLabel()
  );

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(miniCardsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((x): x is HomeMiniCardId =>
            ['pomodoro', 'streak', 'homework', 'league'].includes(x)
          );
          setPinnedMiniCards(filtered.length > 0 ? filtered : ALL_MINI_CARD_IDS);
          return;
        }
      }
    } catch {}
    setPinnedMiniCards(ALL_MINI_CARD_IDS);
  }, [miniCardsStorageKey]);

  React.useEffect(() => {
    const syncDaily = () => {
      setDailyQuestProgress(loadDailyQuestProgress(user?.id));
      setDailyResetLabel(getTimeUntilDailyResetLabel());
    };
    syncDaily();
    window.addEventListener(DAILY_QUESTS_UPDATED_EVENT, syncDaily);
    const intervalId = window.setInterval(syncDaily, 30000);
    return () => {
      window.removeEventListener(DAILY_QUESTS_UPDATED_EVENT, syncDaily);
      window.clearInterval(intervalId);
    };
  }, [user?.id, streakRefreshTick]);

  const MINI_BANNER_SLIDES = React.useMemo(
    () => [
      {
        id: 'creator',
        eyebrow: 'Öne Çıkan',
        title: 'Program Kur',
        subtitle: 'Haftalık Maarif planı',
        tab: 'creator' as AppTab,
        Icon: Rocket,
        poly: 'm3-poly-12',
        cardCls: 'bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD]',
        eyebrowCls: 'text-[#0842A0] dark:text-[#A8C7FA]',
        subCls: 'text-[#0842A0] dark:text-[#D3E3FD]',
        iconCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]',
        dotActiveCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA]',
        dotIdleCls: 'bg-[#0B57D0]/25 dark:bg-[#A8C7FA]/30',
      },
      {
        id: 'robi',
        eyebrow: 'Öne Çıkan',
        title: 'Robi AI',
        subtitle: 'Soru sor, özet çıkar',
        tab: 'robi' as AppTab,
        Icon: Sparkles,
        poly: 'm3-poly',
        cardCls: 'bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF]',
        eyebrowCls: 'text-[#463E7F] dark:text-[#C9BFFF]',
        subCls: 'text-[#463E7F] dark:text-[#E5DEFF]',
        iconCls: 'bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767]',
        dotActiveCls: 'bg-[#5E5699] dark:bg-[#C9BFFF]',
        dotIdleCls: 'bg-[#5E5699]/25 dark:bg-[#C9BFFF]/30',
      },
      {
        id: 'optical',
        eyebrow: 'Öne Çıkan',
        title: 'Optik AI',
        subtitle: 'Anında net analizi',
        tab: 'optical' as AppTab,
        Icon: ScanLine,
        poly: 'm3-poly-7',
        cardCls: 'bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#2B4678] dark:hover:bg-[#385791] text-[#001A41] dark:text-[#D8E2FF]',
        eyebrowCls: 'text-[#2B4678] dark:text-[#ADC6FF]',
        subCls: 'text-[#2B4678] dark:text-[#D8E2FF]',
        iconCls: 'bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60]',
        dotActiveCls: 'bg-[#435E91] dark:bg-[#ADC6FF]',
        dotIdleCls: 'bg-[#435E91]/25 dark:bg-[#ADC6FF]/30',
      },
      {
        id: 'mistakes',
        eyebrow: 'Öne Çıkan',
        title: 'Hata Kutusu',
        subtitle: 'Eksiklerini tekrar et',
        tab: 'mistakes' as AppTab,
        Icon: AlertCircle,
        poly: 'm3-poly-12',
        cardCls: 'bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA]',
        eyebrowCls: 'text-[#6B4A00] dark:text-[#F4BF50]',
        subCls: 'text-[#6B4A00] dark:text-[#FFDEAA]',
        iconCls: 'bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]',
        dotActiveCls: 'bg-[#7D5700] dark:bg-[#F4BF50]',
        dotIdleCls: 'bg-[#7D5700]/25 dark:bg-[#F4BF50]/30',
      },
      {
        id: 'flashcards',
        eyebrow: 'Öne Çıkan',
        title: 'Bilgi Kartları',
        subtitle: 'Hızlı konu tekrarı',
        tab: 'flashcards' as AppTab,
        Icon: Layers,
        poly: 'm3-poly',
        cardCls: 'bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD]',
        eyebrowCls: 'text-[#0842A0] dark:text-[#A8C7FA]',
        subCls: 'text-[#0842A0] dark:text-[#D3E3FD]',
        iconCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]',
        dotActiveCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA]',
        dotIdleCls: 'bg-[#0B57D0]/25 dark:bg-[#A8C7FA]/30',
      },
    ],
    []
  );

  React.useEffect(() => {
    if (miniBannerPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setMiniBannerIdx((prev) => (prev + 1) % MINI_BANNER_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [miniBannerPaused, MINI_BANNER_SLIDES.length]);

  React.useEffect(() => {
    const unsubscribe = subscribeTeacherResourcesFromFirestore(
      user?.firebaseUid || user?.id,
      (items) => {
        setTeacherResources(items);
      }
    );
    return unsubscribe;
  }, [user?.firebaseUid, user?.id]);

  const persistMiniCards = (next: HomeMiniCardId[]) => {
    setPinnedMiniCards(next);
    try {
      localStorage.setItem(miniCardsStorageKey, JSON.stringify(next));
    } catch {}
  };

  const toggleMiniCardPin = (cardId: HomeMiniCardId) => {
    if (pinnedMiniCards.includes(cardId)) {
      if (pinnedMiniCards.length <= 1) return;
      persistMiniCards(pinnedMiniCards.filter((id) => id !== cardId));
    } else {
      persistMiniCards([...pinnedMiniCards, cardId]);
    }
  };

  const moveMiniCard = (cardId: HomeMiniCardId, dir: -1 | 1) => {
    const idx = pinnedMiniCards.indexOf(cardId);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= pinnedMiniCards.length) return;
    const copy = [...pinnedMiniCards];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    persistMiniCards(copy);
  };

  const todayKey = getLocalDateKey();
  const effectiveStreak = getEffectiveStreakState(
    user,
    streakRefreshTick >= 0 ? loadLocalStreak() : loadLocalStreak(),
    todayKey
  );
  const myLeagueState = getUserEffectiveLeagueState(user);
  const myScore = myLeagueState.weeklyScore;
  const myLeague = myLeagueState.transition.currentTier;
  const myTransition = myLeagueState.transition;

  const pendingHomeworksCount = teacherResources.filter((r) => {
    if (r.type !== 'homework' || r.completedByMe) return false;
    const matchGrade =
      !user?.grade ||
      r.grade === 'Tüm Sınıflar' ||
      r.grade === user.grade;
    const rSec = r.section || 'Tüm Şubeler';
    const matchSection =
      !user?.section || rSec === 'Tüm Şubeler' || rSec === user.section;
    return matchGrade && matchSection;
  }).length;

  const todayQuests = React.useMemo(
    () => getDailyQuestsForToday(dailyQuestProgress),
    [dailyQuestProgress]
  );
  const completedQuestsCount = todayQuests.filter((q) => q.completed).length;
  const totalStudyMinutes =
    user?.totalStudyMinutes || (user?.pomodoroCount || 0) * 25;
  const todayLoggedMinutes = React.useMemo(() => {
    const log = loadWeeklyStudyLog();
    return Math.max(0, Number(log[getTodayTurkishDayName()] || 0));
  }, [streakRefreshTick, dailyQuestProgress.pomodorosToday]);
  const totalCompletedActivities =
    (user?.testsCompletedCount || 0) + (user?.gamesPlayedCount || 0);

  const activeGrade = user?.grade || currentSchedule?.studentGrade || '7. Sınıf';
  const userGradeKey = user ? normalizeGradeKey(user.grade) : null;
  const userGradeGames = userGradeKey ? getGamesForGrade(userGradeKey) : [];
  const gradeData = MEB_GRADES_DATA[activeGrade] || MEB_GRADES_DATA['7. Sınıf'];
  const featuredTopic =
    gradeData.subjects[0]?.keyTopics[0] || 'Sayılar ve Nicelikler';

  const getSubjectFirstTopic = (nameHint: string, fallback: string) => {
    const found = gradeData.subjects.find((s) =>
      s.name.toLocaleLowerCase('tr-TR').includes(nameHint.toLocaleLowerCase('tr-TR'))
    );
    return found?.keyTopics[0] || fallback;
  };

  const mathTopic = getSubjectFirstTopic('Matematik', 'Rasyonel Sayılar');
  const fenTopic = getSubjectFirstTopic('Fen', 'Uzay Çağı ve Enerji');
  const turkceTopic = getSubjectFirstTopic('Türkçe', 'Ekler ve Zaman Yapıları');
  const sosyalTopic = getSubjectFirstTopic(
    activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
    'Birlikte Yaşamak'
  );
  const ingilizceTopic = getSubjectFirstTopic('İngilizce', 'School Life & Education');
  const dinTopic = getSubjectFirstTopic('Din', 'Melek ve Ahiret İnancı');

  const handleOpenSubjectCard = (subjectHint: string) => {
    if (user && userGradeGames.length > 0) {
      const matched = userGradeGames.find((g) =>
        g.subject.toLocaleLowerCase('tr-TR').includes(subjectHint.toLocaleLowerCase('tr-TR'))
      );
      if (matched && onPlayGame) {
        onPlayGame(matched.id);
        return;
      }
      onNavigate('games');
      return;
    }
    onNavigate('curriculum');
  };

  const now = new Date();
  const weekdayLabel = now
    .toLocaleDateString('tr-TR', { weekday: 'long' })
    .toUpperCase();
  const dayNumber = now.getDate();
  const monthLabel = now
    .toLocaleDateString('tr-TR', { month: 'long' })
    .toUpperCase();

  const menuItems: Array<{
    id: AppTab;
    title: string;
    subtitle: string;
    description: string;
    icon: React.ReactNode;
    accentText: string;
    iconBgClass: string;
    cardBg: string;
    titleColor: string;
    descColor: string;
    textAccent: string;
    dividerColor: string;
    chipClass: string;
  }> = [
    {
      id: 'creator',
      title: 'Program Oluştur',
      subtitle: 'Maarif Planlayıcı',
      description:
        'Ders programını yaz, fotoğraf ekle veya hazır şablonla 7 günlük Maarif planını kur.',
      icon: <Rocket className="w-6 h-6" />,
      accentText: 'Hemen Oluştur',
      iconBgClass: 'bg-[#0D84FF] text-white',
      cardBg: 'soft-glass-card hover:border-[#0D84FF] hover:shadow-lg',
      titleColor: 'text-slate-900 dark:text-white',
      descColor: 'text-slate-600 dark:text-slate-300',
      textAccent: 'text-[#0D84FF] dark:text-sky-400',
      dividerColor: 'border-slate-200 dark:border-[#26354E]',
      chipClass:
        'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060]',
    },
    {
      id: 'view',
      title: 'Çalışma Programım',
      subtitle: hasSchedule
        ? savedCount > 0
          ? `${savedCount} Kayıtlı Plan`
          : 'Aktif Plan Hazır'
        : 'Haftalık Görünüm',
      description:
        'Günlük kartlar veya haftalık tablo ile görevlerini işaretle, PDF çıktısı indir.',
      icon: <Calendar className="w-6 h-6" />,
      accentText: hasSchedule ? 'Programı Aç' : 'Görünüme Git',
      iconBgClass: 'bg-white text-[#0D84FF]',
      cardBg:
        'hyper-vivid-glass bg-[#0D84FF]/88 border-white/30 hover:bg-[#0D84FF]',
      titleColor: 'text-white',
      descColor: 'text-sky-50',
      textAccent: 'text-white',
      dividerColor: 'border-white/25',
      chipClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    },
    {
      id: 'curriculum',
      title: 'Maarif Konuları',
      subtitle: '5–8. Sınıf TYMM',
      description:
        'Türkiye Yüzyılı Maarif Modeli güncel tema, öğrenme alanı ve ünite başlıklarını incele.',
      icon: <BookOpen className="w-6 h-6" />,
      accentText: 'Konuları İncele',
      iconBgClass: 'bg-[#2E52CC] text-white',
      cardBg: 'soft-glass-card hover:border-[#2E52CC] hover:shadow-lg',
      titleColor: 'text-slate-900 dark:text-white',
      descColor: 'text-slate-600 dark:text-slate-300',
      textAccent: 'text-[#2E52CC] dark:text-[#A6C0FF]',
      dividerColor: 'border-slate-200 dark:border-[#26354E]',
      chipClass:
        'bg-[#DCE4FF] text-[#1D358A] dark:bg-[#1F2F6B] dark:text-[#A6C0FF] border border-[#C2D5EE] dark:border-[#25406B]',
    },
    {
      id: 'admin',
      title: 'Dosyalar',
      subtitle: 'Kaynak & Pro',
      description:
        'Super okulGO kaynaklarını, okul ders programlarını ve PDF föylerini görüntüle veya yükle.',
      icon: <FolderOpen className="w-6 h-6" />,
      accentText: 'Dosyalara Git',
      iconBgClass: 'bg-[#0284C7] text-white',
      cardBg: 'soft-glass-card hover:border-[#0284C7] hover:shadow-lg',
      titleColor: 'text-slate-900 dark:text-white',
      descColor: 'text-slate-600 dark:text-slate-300',
      textAccent: 'text-[#0284C7] dark:text-[#7CC8FF]',
      dividerColor: 'border-slate-200 dark:border-[#26354E]',
      chipClass:
        'bg-[#CBEAFF] text-[#004A7A] dark:bg-[#0D3C66] dark:text-[#82D0FF] border border-[#C2D5EE] dark:border-[#25406B]',
    },
  ];

  const handleRowPdfDownload = async (idx: number) => {
    if (exportingPdfIdx !== null) return;
    setExportingPdfIdx(idx);
    try {
      const pdfMod = await import('../utils/pdfExport');
      if (currentSchedule) {
        await pdfMod.exportScheduleToPDF(
          currentSchedule,
          user || { id: 'guest', name: 'Öğrenci', email: '', grade: activeGrade }
        );
      } else {
        await pdfMod.exportTemplateToPDF(activeGrade);
      }
    } finally {
      setExportingPdfIdx(null);
    }
  };

  const handleOptikFormDownload = async () => {
    if (exportingOptik) return;
    setExportingOptik(true);
    try {
      const { exportOpticalFormToPDF } = await import('../utils/pdfExport');
      await exportOpticalFormToPDF({
        studentName: user?.name,
        grade: activeGrade,
      });
    } finally {
      setExportingOptik(false);
    }
  };

  const handleDeneme20Download = async () => {
    if (exportingDeneme20) return;
    setExportingDeneme20(true);
    try {
      const { exportDenemeOpticalForm20ToPDF } = await import('../utils/pdfExport');
      await exportDenemeOpticalForm20ToPDF({
        studentName: user?.name,
        grade: activeGrade,
      });
    } finally {
      setExportingDeneme20(false);
    }
  };

  const greetingName =
    user?.name?.trim()?.split(/\s+/)[0] ||
    user?.username?.trim() ||
    '';

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-5 space-y-4 sm:space-y-6">
      {/* Robi Karşılama — Vibrant M3 Expressive Hero */}
      <section
        aria-label="Robi Karşılama"
        className="rounded-[32px] bg-[#E5DEFF] dark:bg-[#2F2A56] px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-3 sm:gap-4"
      >
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <M3ScallopedIcon
            sizeClass="w-16 h-16 sm:w-[72px] sm:h-[72px]"
            polyClass="m3-poly-12"
            outerClass="bg-[#D3E3FD] dark:bg-[#0842A0]"
            innerClass="bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]"
          >
            <RobiMascotIcon useUserAvatar={false} className="w-10 h-11 sm:w-11 sm:h-12" />
          </M3ScallopedIcon>
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#463E7F] dark:text-[#C9BFFF]">
              <span className="w-2 h-2 rounded-full bg-[#5E5699] dark:bg-[#C9BFFF] inline-block shrink-0" />
              <span>Robi AI</span>
            </span>
            <h1 className="text-lg sm:text-2xl font-extrabold text-[#1A124F] dark:text-[#E5DEFF] leading-snug tracking-tight">
              Merhaba{greetingName ? ` ${greetingName}` : ''}, bugün ne yapıyoruz?
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (onOpenRobiChat ? onOpenRobiChat() : onNavigate('robi'))}
          className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 m3e-fab-square bg-[#5E5699] hover:bg-[#4A4280] dark:bg-[#C9BFFF] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767] text-xs font-extrabold cursor-pointer transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Robi&apos;ye Sor</span>
        </button>
      </section>

      {/* Sabitlenebilir Mini Kartlar */}
      <section aria-label="Sabitlenebilir Mini Kartlar" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Pin className="w-4 h-4 text-[#0D84FF]" />
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Hızlı Mini Kartlarım
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setEditingMiniCards((prev) => !prev)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              editingMiniCards
                ? 'bg-[#0D84FF] text-white'
                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{editingMiniCards ? 'Tamam' : 'Kartları Düzenle'}</span>
          </button>
        </div>

        {editingMiniCards && (
          <div className="soft-glass-sub rounded-3xl p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Ana sayfada görünmesini istediğin kartları sabitle veya sırasını değiştir:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {ALL_MINI_CARD_IDS.map((cardId) => {
                const isPinned = pinnedMiniCards.includes(cardId);
                const idx = pinnedMiniCards.indexOf(cardId);
                const labels: Record<HomeMiniCardId, string> = {
                  pomodoro: 'Pomodoro',
                  streak: 'okulGO Streak',
                  homework: 'Ödevler',
                  league: 'Öne Çıkan Banner',
                };
                return (
                  <div
                    key={cardId}
                    className="px-3 py-2 rounded-2xl soft-glass-card flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMiniCardPin(cardId)}
                      className="min-h-[36px] flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center ${
                          isPinned
                            ? 'bg-[#0D84FF] text-white'
                            : 'bg-slate-200 dark:bg-slate-700 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span>{labels[cardId]}</span>
                    </button>

                    {isPinned && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveMiniCard(cardId, -1)}
                          aria-label={`${labels[cardId]} yukarı taşı`}
                          className="w-8 h-8 rounded-full soft-glass-sub disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pinnedMiniCards.length - 1}
                          onClick={() => moveMiniCard(cardId, 1)}
                          aria-label={`${labels[cardId]} aşağı taşı`}
                          className="w-8 h-8 rounded-full soft-glass-sub disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {pinnedMiniCards.map((cardId) => {
            if (cardId === 'pomodoro') {
              return (
                <button
                  key="pomodoro"
                  type="button"
                  onClick={() => onNavigate('pomodoro')}
                  className="min-h-[112px] m3e-squircle-tile bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] p-4 flex flex-col justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] font-bold text-[#0842A0] dark:text-[#A8C7FA]">
                      Pomodoro
                    </span>
                    <div className="w-9 h-9 m3-poly bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#041E49] dark:text-white tabular-nums leading-tight">
                      {user?.pomodoroCount || 0} Oturum
                    </div>
                    <div className="text-[11px] font-bold text-[#0842A0] dark:text-[#D3E3FD] truncate mt-0.5">
                      {formatStudyDuration(user?.totalStudyMinutes || (user?.pomodoroCount || 0) * 25)} · Odaklan
                    </div>
                  </div>
                </button>
              );
            }

            if (cardId === 'streak') {
              return (
                <button
                  key="streak"
                  type="button"
                  onClick={() =>
                    triggerOkulGoStreakShareModal({
                      streakCount: Math.max(0, effectiveStreak.currentStreak),
                      isNewCheckIn: false,
                    })
                  }
                  className="min-h-[112px] m3e-squircle-tile bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] p-4 flex flex-col justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] font-extrabold text-[#6B4A00] dark:text-[#F4BF50]">
                      okulGO Streak
                    </span>
                    <div className="w-9 h-9 m3-poly-12 bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800] flex items-center justify-center shrink-0">
                      <Flame className="w-4 h-4 fill-current" />
                    </div>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#281800] dark:text-white tabular-nums leading-tight">
                      {effectiveStreak.currentStreak} Gün
                    </div>
                    <div className="text-[11px] font-bold text-[#6B4A00] dark:text-[#FFDEAA] tabular-nums truncate mt-0.5">
                      Rekor: {effectiveStreak.longestStreak} Gün
                    </div>
                  </div>
                </button>
              );
            }

            if (cardId === 'homework') {
              return (
                <button
                  key="homework"
                  type="button"
                  onClick={() => onNavigate('teacher')}
                  className="min-h-[112px] m3e-squircle-tile bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF] p-4 flex flex-col justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-[11px] font-bold text-[#463E7F] dark:text-[#C9BFFF]">
                      Öğretmen Ödevleri
                    </span>
                    <div className="w-9 h-9 m3-poly-7 bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center shrink-0">
                      <BookOpenCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#1A124F] dark:text-white tabular-nums leading-tight">
                      {pendingHomeworksCount} Bekleyen
                    </div>
                    <div className="text-[11px] font-bold text-[#463E7F] dark:text-[#E5DEFF] truncate mt-0.5">
                      {pendingHomeworksCount > 0 ? 'Ödevlerini incele' : 'Hepsi güncel'}
                    </div>
                  </div>
                </button>
              );
            }

            const activeSlide = MINI_BANNER_SLIDES[miniBannerIdx % MINI_BANNER_SLIDES.length];
            const SlideIcon = activeSlide.Icon;
            return (
              <div
                key="league"
                onMouseEnter={() => setMiniBannerPaused(true)}
                onMouseLeave={() => setMiniBannerPaused(false)}
                onFocus={() => setMiniBannerPaused(true)}
                onBlur={() => setMiniBannerPaused(false)}
                className={`relative min-h-[112px] m3e-squircle-tile p-4 flex flex-col justify-between text-left transition-colors duration-300 ${activeSlide.cardCls}`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`hidden sm:inline text-[11px] font-bold truncate ${activeSlide.eyebrowCls}`}>
                      {activeSlide.eyebrow}
                    </span>
                    <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label="Mini banner slaytları">
                      {MINI_BANNER_SLIDES.map((s, sIdx) => (
                        <button
                          key={s.id}
                          type="button"
                          role="tab"
                          aria-selected={sIdx === miniBannerIdx}
                          aria-label={s.title}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMiniBannerIdx(sIdx);
                          }}
                          className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                            sIdx === miniBannerIdx ? `w-3.5 ${activeSlide.dotActiveCls}` : `w-1.5 ${activeSlide.dotIdleCls}`
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(activeSlide.tab)}
                    aria-label={activeSlide.title}
                    className={`w-9 h-9 ${activeSlide.poly} flex items-center justify-center shrink-0 cursor-pointer transition-colors duration-300 ${activeSlide.iconCls}`}
                  >
                    <SlideIcon className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(activeSlide.tab)}
                  className="text-left w-full cursor-pointer"
                >
                  <div
                    key={`t-${activeSlide.id}`}
                    className="hyper-num text-xl sm:text-2xl font-extrabold text-current dark:text-white truncate leading-tight flex items-center justify-between gap-1.5"
                  >
                    <span className="truncate">{activeSlide.title}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 opacity-80" />
                  </div>
                  <div
                    key={`s-${activeSlide.id}`}
                    className={`text-[11px] font-bold truncate mt-0.5 ${activeSlide.subCls}`}
                  >
                    {activeSlide.subtitle}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* İstatistikler & Görevler */}
      <section
        aria-label="İstatistikler ve Günlük Görevler"
        className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4 items-stretch"
      >
        {/* Sol: İstatistikler */}
        <div className="md:col-span-6 soft-glass-card rounded-[28px] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 m3-poly-12 bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                  İstatistikler
                </h2>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                  Bugün: {formatStudyDuration(todayLoggedMinutes)} çalışma
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="px-3 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#132C52] hover:bg-[#CBE3FF] dark:hover:bg-[#183868] text-[#0D84FF] dark:text-[#7CC8FF] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
            >
              <span>Tümü</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                triggerOkulGoStreakShareModal({
                  streakCount: Math.max(0, effectiveStreak.currentStreak),
                  isNewCheckIn: false,
                })
              }
              className="rounded-[22px] bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] p-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <div className="w-9 h-9 m3-poly bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800] flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0">
                <div className="hyper-num text-base sm:text-lg font-extrabold text-[#281800] dark:text-white tabular-nums leading-tight">
                  {effectiveStreak.currentStreak} Gün
                </div>
                <div className="text-[10.5px] font-bold text-[#6B4A00] dark:text-[#FFDEAA] truncate">
                  Seri · Rekor {effectiveStreak.longestStreak}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pomodoro')}
              className="rounded-[22px] bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] p-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <div className="w-9 h-9 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="hyper-num text-base sm:text-lg font-extrabold text-[#041E49] dark:text-white tabular-nums leading-tight truncate">
                  {formatStudyDuration(totalStudyMinutes)}
                </div>
                <div className="text-[10.5px] font-bold text-[#0842A0] dark:text-[#D3E3FD] truncate">
                  {user?.pomodoroCount || 0} Pomodoro
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="rounded-[22px] bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] p-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <div className="w-9 h-9 m3-poly-7 bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center shrink-0">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="hyper-num text-base sm:text-lg font-extrabold text-[#1A124F] dark:text-white tabular-nums leading-tight">
                  {totalCompletedActivities}
                </div>
                <div className="text-[10.5px] font-bold text-[#463E7F] dark:text-[#E5DEFF] truncate">
                  Test &amp; Oyun
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="rounded-[22px] bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#2B4678] dark:hover:bg-[#385791] p-3 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
            >
              <div className="w-9 h-9 m3-poly bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="hyper-num text-base sm:text-lg font-extrabold text-[#001A41] dark:text-white tabular-nums leading-tight">
                  {myScore} P
                </div>
                <div className="text-[10.5px] font-bold text-[#2B4678] dark:text-[#D8E2FF] truncate">
                  {myLeague.shortName} · Bu hafta
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Sağ: Görevler */}
        <div className="md:col-span-6 soft-glass-card rounded-[28px] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 m3-poly-7 bg-[#FFD43B] text-[#3B2A00] flex items-center justify-center shrink-0">
                <ListTodo className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                  Görevler ({completedQuestsCount}/{todayQuests.length})
                </h2>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {dailyResetLabel}
                </p>
              </div>
            </div>
            {pendingHomeworksCount > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('teacher')}
                className="px-3 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006FE6] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
              >
                <span>{pendingHomeworksCount} Ödev</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('view')}
                className="px-3 py-1.5 rounded-full bg-[#DCEBFF] dark:bg-[#132C52] hover:bg-[#CBE3FF] dark:hover:bg-[#183868] text-[#0D84FF] dark:text-[#7CC8FF] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
              >
                <span>Program</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="space-y-2">
            {todayQuests.map((quest) => {
              const pct = Math.min(
                100,
                Math.round((quest.current / Math.max(1, quest.target)) * 100)
              );
              return (
                <button
                  key={quest.id}
                  type="button"
                  onClick={() => onNavigate(quest.actionTab)}
                  className="w-full rounded-[18px] bg-[#EDF4FF] dark:bg-[#13233E] hover:bg-[#DFECFF] dark:hover:bg-[#193055] px-3 py-2.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                >
                  <div
                    className={`w-7 h-7 m3-poly-12 flex items-center justify-center shrink-0 ${
                      quest.completed
                        ? 'bg-[#FFD43B] text-[#3B2A00]'
                        : quest.metric === 'stars'
                        ? 'bg-[#FFF2B8] dark:bg-[#3A2E07] text-[#B86E00] dark:text-[#FFE066]'
                        : 'bg-[#D3E7FF] dark:bg-[#0E3568] text-[#0D84FF] dark:text-[#7CC8FF]'
                    }`}
                  >
                    {quest.completed ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : quest.metric === 'pomodoros' ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : quest.metric === 'stars' ? (
                      <Star className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Target className="w-3.5 h-3.5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold truncate ${
                          quest.completed
                            ? 'text-[#B86E00] dark:text-[#FFE066] line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {quest.title}
                      </span>
                      <span className="text-[10.5px] font-extrabold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                        {quest.current}/{quest.target}
                      </span>
                    </div>
                    <M3WavyLinearProgress
                      percent={pct}
                      completed={quest.completed}
                      activeColor={
                        quest.completed
                          ? '#435E91'
                          : quest.metric === 'pomodoros'
                          ? '#0B57D0'
                          : quest.metric === 'stars'
                          ? '#7D5700'
                          : '#5E5699'
                      }
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sınıf Ligi (Home Page Featured Card — Super/Pro Create & Invite) */}
      <ClassLeagueCard
        user={user}
        variant="home"
        onOpenAuth={onOpenAuth}
        onOpenSubscription={onOpenSubscription}
        onOpenLeaderboard={() => onNavigate('leaderboard')}
        onOpenProfile={onOpenProfile}
      />

      {/* AI Studio Quick Spotlights — Official Material Design 3 Tonal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('solver')}
          className="w-full m3e-squircle-tile bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] p-4 flex items-center justify-between gap-3 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-[15px] font-extrabold text-[#041E49] dark:text-white truncate">
                  Fotoğraflı Soru Çözücü
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/15 text-[#0842A0] dark:text-[#D3E3FD] text-[10px] font-extrabold">
                  {activeGrade}
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-[#0842A0] dark:text-[#D3E3FD] truncate mt-0.5">
                Sorunun fotoğrafını yükle, sınıf seviyene uygun adımlarla çözelim
              </p>
            </div>
          </div>
          <span className="w-10 h-10 m3e-fab-square bg-[#0B57D0] group-hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:group-hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] inline-flex items-center justify-center shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('resourceLesson')}
          className="w-full m3e-squircle-tile bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] p-4 flex items-center justify-between gap-3 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 m3-poly-7 bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center shrink-0">
              <FileUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-[15px] font-extrabold text-[#1A124F] dark:text-white truncate">
                  Kaynaktan Ders Öğren
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/15 text-[#463E7F] dark:text-[#E5DEFF] text-[10px] font-extrabold">
                  PDF &amp; Not AI
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-[#463E7F] dark:text-[#E5DEFF] truncate mt-0.5">
                Dosya veya not yükle, bölümlü ders arayüzü ve testle hemen öğren
              </p>
            </div>
          </div>
          <span className="w-10 h-10 m3e-fab-square bg-[#5E5699] group-hover:bg-[#4A4280] dark:bg-[#C9BFFF] dark:group-hover:bg-[#D8D1FF] text-white dark:text-[#2F2767] inline-flex items-center justify-center shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trialReport')}
          className="w-full md:col-span-2 lg:col-span-1 m3e-squircle-tile bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#2B4678] dark:hover:bg-[#385791] p-4 flex items-center justify-between gap-3 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 m3-poly bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60] flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-[15px] font-extrabold text-[#001A41] dark:text-white truncate">
                  Deneme Raporu
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/15 text-[#2B4678] dark:text-[#D8E2FF] text-[10px] font-extrabold">
                  AI Koç &amp; Program
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-[#2B4678] dark:text-[#D8E2FF] truncate mt-0.5">
                Netlerin, hislerin ve isteklerinle AI rapor, tavsiye ve program al
              </p>
            </div>
          </div>
          <span className="w-10 h-10 m3e-fab-square bg-[#435E91] group-hover:bg-[#334B78] dark:bg-[#ADC6FF] dark:group-hover:bg-[#C2D5FF] text-white dark:text-[#112F60] inline-flex items-center justify-center shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>

      {/* okulGO 2026 Recap Spotlight Card */}
      <button
        type="button"
        onClick={() => onNavigate('recap')}
        className="w-full m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-left cursor-pointer group"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-13 h-13 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-extrabold text-[#191C22] dark:text-[#E1E2EA] truncate">
              okulGO 2026 Recap · 26 Aktif Özellik &amp; Canlı Üye Sayacı
            </div>
            <p className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0] mt-0.5">
              Hâlâ sitede yayında olan tüm özellikleri, 2026 yeni üye sayılarını ve yıl içi istatistikleri görüntüle.
            </p>
          </div>
        </div>
        <span className="px-4 py-2.5 m3e-fab-square bg-[#0B57D0] group-hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:group-hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center whitespace-nowrap">
          <span>Recap&apos;i Aç</span>
          <ArrowRight className="w-4 h-4" />
        </span>
      </button>

      {/* Asymmetric Material 3 Expressive Subject Bento Grid */}
      <section aria-label="Ana Ders Kartları" className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
          {/* Left Tall Matematik Card */}
          <button
            type="button"
            onClick={() => handleOpenSubjectCard('Matematik')}
            className="md:col-span-6 m3e-squircle-tile bg-[#D3E3FD]/55 dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] p-5 sm:p-6 flex flex-col justify-between min-h-[190px] sm:min-h-[214px] text-left cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] m3-shape-cookie bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center text-3xl sm:text-[38px] font-extrabold select-none">
                π
              </div>
              <span className="w-10 h-10 m3e-fab-square bg-[#FFFFFF] dark:bg-[#272A33] text-[#0B57D0] dark:text-[#A8C7FA] group-hover:bg-[#0B57D0] group-hover:text-white dark:group-hover:bg-[#A8C7FA] dark:group-hover:text-[#062E6F] flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>

            <div className="space-y-1 pt-4">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#191C22] dark:text-[#E1E2EA] tracking-tight">
                Matematik
              </h2>
              <p className="text-xs sm:text-[13px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                Konu: {mathTopic}
              </p>
            </div>
          </button>

          {/* Right Stacked Fen Bilimleri & Türkçe Cards */}
          <div className="md:col-span-6 flex flex-col gap-3.5 sm:gap-4">
            <button
              type="button"
              onClick={() => handleOpenSubjectCard('Fen')}
              className="flex-1 m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#435E91] dark:hover:border-[#ADC6FF] p-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 m3-poly bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF] flex items-center justify-center shrink-0">
                  <Atom className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-[19px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] tracking-tight truncate">
                    Fen Bilimleri
                  </h2>
                  <p className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0] truncate mt-0.5">
                    Konu: {fenTopic}
                  </p>
                </div>
              </div>
              <span className="w-9 h-9 m3e-fab-square bg-[#EBF0F7] dark:bg-[#272A33] text-[#435E91] dark:text-[#ADC6FF] group-hover:bg-[#435E91] group-hover:text-white dark:group-hover:bg-[#ADC6FF] dark:group-hover:text-[#112F60] flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenSubjectCard('Türkçe')}
              className="flex-1 m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#5E5699] dark:hover:border-[#C9BFFF] p-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 m3-poly-12 bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF] flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-[19px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] tracking-tight truncate">
                    Türkçe
                  </h2>
                  <p className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0] truncate mt-0.5">
                    Konu: {turkceTopic}
                  </p>
                </div>
              </div>
              <span className="w-9 h-9 m3e-fab-square bg-[#EBF0F7] dark:bg-[#272A33] text-[#5E5699] dark:text-[#C9BFFF] group-hover:bg-[#5E5699] group-hover:text-white dark:group-hover:bg-[#C9BFFF] dark:group-hover:text-[#2F2767] flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>

        {/* Remaining 3 Core Maarif Subjects Compact Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => handleOpenSubjectCard(activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal')}
            className="m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] px-4 py-3.5 flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-11 h-11 m3-poly-7 bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] truncate">
                {activeGrade.includes('8.') ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler'}
              </div>
              <div className="text-[11px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                {sosyalTopic}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleOpenSubjectCard('İngilizce')}
            className="m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#5E5699] dark:hover:border-[#C9BFFF] px-4 py-3.5 flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-11 h-11 m3-poly bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF] flex items-center justify-center shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] truncate">
                İngilizce
              </div>
              <div className="text-[11px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                {ingilizceTopic}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleOpenSubjectCard('Din')}
            className="m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#7D5700] dark:hover:border-[#F4BF50] px-4 py-3.5 flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-11 h-11 m3-poly-12 bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA] flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] truncate">
                Din Kültürü ve A.B.
              </div>
              <div className="text-[11px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                {dinTopic}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Mobile & Tablet Inline Progress Sidebar (< xl) */}
      <div className="xl:hidden">
        <RightProgressSidebar
          user={user}
          currentSchedule={currentSchedule}
          onNavigate={onNavigate}
          onUserUpdated={onUserUpdated}
          streakRefreshTick={streakRefreshTick}
          onStreakTouch={onStreakTouch}
          variant="inline"
        />
      </div>

      {/* 4-Option Control Center Quick Menu */}
      <section aria-label="Ana Menü Izgarası" className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Hızlı Kontrol Merkezi
          </h2>
          <span className="px-3.5 py-1 rounded-full soft-glass-sub text-[11px] sm:text-xs font-bold text-[#0D84FF] dark:text-sky-400">
            {activeGrade} · Maarif Modeli
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`group p-5 rounded-[28px] border text-left flex flex-col justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 ${item.cardBg}`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <HyperIconTile
                    shape="squircle"
                    bgClass={item.iconBgClass}
                    sizeClass="w-12 h-12"
                    className="group-hover:scale-105 transition-transform"
                  >
                    {item.icon}
                  </HyperIconTile>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${item.chipClass}`}
                  >
                    {item.subtitle}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className={`text-[17px] font-extrabold leading-snug ${item.titleColor}`}>
                    {item.title}
                  </h3>
                  <p className={`text-xs leading-relaxed font-medium ${item.descColor}`}>
                    {item.description}
                  </p>
                </div>
              </div>

              <div
                className={`pt-3 border-t flex items-center justify-between text-xs font-bold ${item.dividerColor} ${item.textAccent}`}
              >
                <span>{item.accentText}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        {/* Spotlight Card: Maarif Oyun & Test Merkezi */}
        <div className="mt-3 sm:mt-4 rounded-[30px] soft-glass-card p-5 sm:p-7 text-slate-900 dark:text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5 relative overflow-hidden">
          <div className="flex items-start sm:items-center gap-4 relative z-10">
            <HyperClockRing
              progressPercent={74}
              sizeClass="w-16 h-16 sm:w-20 sm:h-20"
              trackColor={isDarkMode ? '#1E293B' : '#CBE0FA'}
              activeColor="#0D84FF"
              strokeWidth={7}
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 flex items-center justify-center">
                {user ? (
                  <Gamepad2 className="w-5 h-5 text-[#0D84FF]" />
                ) : (
                  <Lock className="w-5 h-5 text-orange-500" />
                )}
              </div>
            </HyperClockRing>

            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[11px] font-bold text-[#0D84FF] dark:text-sky-300">
                {user && userGradeKey
                  ? `${userGradeKey} · 6 Ders · ${userGradeGames.length} Oyun`
                  : '5, 6, 7 ve 8. Sınıflar · Kayıtlı Öğrencilere Özel'}
              </span>
              <h3 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
                {user && userGradeKey
                  ? `${userGradeKey} Maarif Oyun, Test ve Hata Kutusu`
                  : 'Maarif Oyun ve Test Merkezi'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium max-w-xl leading-relaxed">
                {user && userGradeKey
                  ? `Sadece ${userGradeKey} konularına özel ${userGradeGames.length} oyun, konu testleri ve yanlışlarını tekrar edeceğin Hata Kutusu.`
                  : 'Kayıt olurken seçtiğin sınıfın tüm Maarif oyunları, testleri ve Hata Kutusu yalnızca senin için açılır.'}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="flex-1 sm:flex-initial justify-center px-5 py-3 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer rounded-full transition-colors whitespace-nowrap shadow-md"
            >
              <AlertCircle className="w-4 h-4" />
              <span>Hata Kutusu</span>
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="flex-1 sm:flex-initial justify-center px-6 py-3 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer rounded-full transition-colors whitespace-nowrap shadow-md"
              >
                <span>Merkezi Aç ({userGradeGames.length})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => (onOpenAuth ? onOpenAuth() : onNavigate('games'))}
                className="flex-1 sm:flex-initial justify-center px-6 py-3 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer rounded-full transition-colors whitespace-nowrap shadow-md"
              >
                <Lock className="w-4 h-4" />
                <span>okulGO Plus&apos;lı Ol!</span>
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Hata Kutusu Banner */}
        <div className="mt-4 relative overflow-hidden rounded-[32px] bg-[#0D84FF] text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_14px_34px_-14px_rgba(13,132,255,0.45)]">
          <div className="pointer-events-none absolute -right-10 -bottom-12 w-44 h-44 m3-poly-12 bg-white/[0.10]" />
          <div className="relative z-10 flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 m3-poly-12 bg-[#FFD43B] text-[#3B2A00] flex items-center justify-center shrink-0">
              <Camera className="w-7 h-7" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFE88A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Fotoğraflı Hata Kutusu · Robi Analizi</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-extrabold text-white leading-snug">
                Çözemediğin Soruyu Çek, Hata Kutusuna Ekle!
              </h3>
              <p className="text-xs sm:text-sm text-[#E3F1FF] font-medium leading-relaxed max-w-2xl">
                Sorunun fotoğrafını eklediğinde görselin kutunda saklanır; hemen altında{' '}
                <strong className="text-white underline decoration-[#FFD43B]">Robi Analizi</strong> ile sana özel çözüm önerileri ve ipuçları çıkar.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#004499]/60 border border-white/20">
              <RobiMascotIcon useUserAvatar={false} className="w-8 h-9 shrink-0" />
              <div className="text-[11px] leading-tight">
                <div className="font-extrabold text-white">Robi Analizi</div>
                <div className="text-[#DCEEFF] font-medium">Fotoğrafın altında hazır</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="w-full md:w-auto justify-center px-6 py-3 rounded-full bg-[#FFD43B] hover:bg-[#F5C518] text-[#3B2A00] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              <span>Fotoğraf Çek &amp; Ekle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* New 4-Card Study Boosters Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="p-4 rounded-[28px] soft-glass-card hover:border-[#4DA8FF] text-left flex items-center gap-3.5 cursor-pointer transition-all group"
          >
            <div className="w-11 h-11 m3-poly bg-[#D3E7FF] dark:bg-[#0F4796] text-[#0D84FF] dark:text-[#7CC8FF] flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Soru &amp; Net Takibi
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Günlük soru &amp; Optik AI grafiği
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="p-4 rounded-[28px] soft-glass-card hover:border-[#FFD43B] text-left flex items-center gap-3.5 cursor-pointer transition-all group"
          >
            <div className="w-11 h-11 m3-poly-12 bg-[#FFD43B] text-[#3B2A00] flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Yazılı Haftası
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Geri sayım, tekrar planı &amp; prova
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="p-4 rounded-[28px] soft-glass-card hover:border-[#4DA8FF] text-left flex items-center gap-3.5 cursor-pointer transition-all group"
          >
            <div className="w-11 h-11 m3-poly-7 bg-[#CBEAFF] dark:bg-[#0D3C66] text-[#0284C7] dark:text-[#82D0FF] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Bilgi Kartları
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Biliyorum / Tekrar Et kartları
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onOpenDuel ? onOpenDuel() : onNavigate('games'))}
            className="p-4 rounded-[28px] soft-glass-card hover:border-[#4DA8FF] text-left flex items-center gap-3.5 cursor-pointer transition-all group"
          >
            <div className="w-11 h-11 m3-poly bg-[#DCE4FF] dark:bg-[#1D3780] text-[#2446B8] dark:text-[#A6C0FF] flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Bilgi Düellosu
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Arkadaşınla 5–10 soruluk yarış
              </div>
            </div>
          </button>
        </div>

        {/* Teacher Hub & Teacher Registration Spotlight */}
        <div className="mt-4 relative overflow-hidden rounded-[32px] soft-glass-card border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative z-10 flex items-center gap-4 min-w-0">
            <HyperIconTile
              shape="cookie"
              bgClass="bg-[#0D84FF] text-white"
              sizeClass="w-14 h-14"
            >
              <BookOpenCheck className="w-7 h-7" />
            </HyperIconTile>
            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full soft-glass-sub text-[#0D84FF] dark:text-sky-300 text-[11px] font-bold">
                Öğretmen Merkezi · Ödev, Ders Notu &amp; Dosya
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                Öğretmen Paylaşımları &amp; Ödev Panosu
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-2xl">
                Öğretmen hesabı açarak öğrencilerine ödev, ders notu ve PDF/görsel dosya yükle; öğrenciler ise tek tıkla indirip tamamlandı olarak işaretlesin.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className="px-4.5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-md"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>Öğretmen Panosu</span>
            </button>
            {user?.role !== 'teacher' && user?.role !== 'admin' && (
              <button
                type="button"
                onClick={() => (onOpenTeacherAuth ? onOpenTeacherAuth() : onNavigate('teacher'))}
                className="px-4.5 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-md"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Öğretmen Kaydı Ol</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Recharts Progress Tracking Dashboard */}
      <ProgressDashboard
        user={user}
        currentSchedule={currentSchedule}
        activeGrade={activeGrade}
        isDarkMode={isDarkMode}
        onNavigate={onNavigate}
        onPlayGame={onPlayGame}
        onOpenAuth={onOpenAuth}
        onStreakTouch={onStreakTouch}
      />

      {/* Full 7-Day Streak Calendar, Buz Hakkı & Achievement Badges */}
      <DailyStreakCard
        user={user}
        onUserUpdated={onUserUpdated}
        onNavigate={onNavigate}
        onShareAchievement={onShareAchievement}
        externalStreakRefresh={streakRefreshTick}
      />

      {/* Yazılı & Maarif Kampı Section */}
      <section aria-label="Yazılı ve Maarif Kampı" className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Yazılı &amp; Maarif Kampı
          </h2>
          <span className="px-3.5 py-1 rounded-full soft-glass-sub text-xs font-semibold text-slate-600 dark:text-slate-300">
            Günlük Özet &amp; PDF
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Left Date & Plan Widget */}
          <div className="lg:col-span-6 soft-glass-card rounded-[30px] overflow-hidden">
            <div className="p-5 sm:p-6 space-y-4 sm:space-y-5">
              <div className="flex items-start gap-4">
                <div className="text-center shrink-0 px-4 py-3 rounded-3xl hyper-vivid-glass bg-gradient-to-br from-[#0D84FF]/92 to-[#005ECA]/92 border border-white/30 text-white">
                  <span className="block text-[9.5px] sm:text-[10px] font-bold tracking-wider">
                    {weekdayLabel}
                  </span>
                  <span className="block text-3xl sm:text-4xl leading-none my-1 hyper-num">
                    {dayNumber}
                  </span>
                  <span className="block text-[9.5px] sm:text-[10px] font-bold tracking-wider">
                    {monthLabel}
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#0D84FF] dark:text-sky-400 block">
                    {activeGrade} · Günlük Plan Özeti
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    {hasSchedule && currentSchedule
                      ? currentSchedule.programTitle
                      : 'Yazılı ve Günlük Tekrar Planın Hazır'}
                  </h3>
                  <p className="text-xs text-orange-600 dark:text-orange-400 font-bold">
                    Öne Çıkan Tema: {featuredTopic}
                  </p>
                </div>
              </div>

              {/* Clean Hyper Robi Card */}
              <div className="rounded-3xl soft-glass-sub p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenAvatarStudio?.()}
                    title="Robi Avatarını Süsle & Rengini Değiştir"
                    className="cursor-pointer rounded-2xl transition-transform hover:scale-105 shrink-0"
                  >
                    <RobiUserAvatar
                      user={user}
                      avatarConfig={user?.avatarConfig}
                      sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                    />
                  </button>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Robi · Türkiye Yüzyılı Maarif Modeli
                      </span>
                      {user?.username && (
                        <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                          @{user.username}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                      {hasSchedule
                        ? 'Aktif çalışma programını açabilir veya renkli PDF çıktısı alabilirsin.'
                        : 'Tek tıkla sınıfına özel 7 günlük Maarif çalışma programını oluştur.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  {onOpenAvatarStudio && (
                    <button
                      type="button"
                      onClick={onOpenAvatarStudio}
                      className="justify-center px-4 py-2.5 soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full whitespace-nowrap transition-colors"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#0D84FF]" />
                      <span>Robi&apos;yi Süsle</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate(hasSchedule ? 'view' : 'creator')}
                    className="w-full sm:w-auto justify-center px-5 py-2.5 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer rounded-full whitespace-nowrap transition-colors shadow-md"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{hasSchedule ? 'Programı Aç' : 'Hemen Başla'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Weekday Maarif Subject + PDF Rows */}
          <div className="lg:col-span-6 soft-glass-card rounded-[30px] overflow-hidden">
            <div className="p-4 sm:p-6 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Haftalık Ders &amp; PDF Şablonları
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOptikFormDownload}
                  disabled={exportingOptik}
                  title="Tek sayfa, birbirinden bağımsız 2 adet 15 soruluk (Test No kutulu · 4 şıklı) optik form"
                  className="px-3 py-1.5 bg-sky-100 dark:bg-[#1D2A42] hover:bg-[#0D84FF] hover:text-white text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-full transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Optik İndir'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeneme20Download}
                  disabled={exportingDeneme20}
                  title="Tek sayfa, 20 soruluk deneme sınavı optik cevap formu (01–20)"
                  className="px-3 py-1.5 bg-[#DCE4FF] dark:bg-[#1F2F6B] hover:bg-[#2E52CC] hover:text-white text-[#1D358A] dark:text-[#A6C0FF] border border-[#BDD5F2] dark:border-[#25406B] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-full transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Optiği'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('optical')}
                  className="px-3.5 py-1.5 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors whitespace-nowrap shadow-sm"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Optik AI Analiz</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-[#1F2A3E]">
              {WEEKDAY_SHOWCASE.map((row, idx) => (
                <div
                  key={row.shortDay}
                  className="py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                    <div
                      className={`w-14 sm:w-16 h-10 sm:h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 text-[9.5px] sm:text-[10px] font-extrabold ${row.tint}`}
                    >
                      <span>{`${activeGrade.split(' ')[0]}. SINIF`}</span>
                      <span className="text-[8.5px] sm:text-[9px]">MAARİF</span>
                    </div>

                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 block">
                        {row.shortDay}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate block">
                        {row.subject}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRowPdfDownload(idx)}
                    disabled={exportingPdfIdx === idx}
                    className="px-3.5 sm:px-4 py-1.5 sm:py-2 soft-glass-sub hover:bg-[#0D84FF] hover:text-white text-[#0D84FF] dark:text-sky-400 hover:border-[#0D84FF] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-full transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{exportingPdfIdx === idx ? '...' : 'PDF'}</span>
                  </button>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* Widget Showcase Cards */}
      <section aria-label="Öne Çıkan Bannerlar" className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Öne Çıkan Araçlar &amp; Kampanyalar
          </h2>
          <span className="px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[11px] sm:text-xs font-bold text-[#0D84FF] dark:text-sky-300">
            Hızlı Başlat
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {/* Banner 1: Robi AI Assistant Card */}
          <div className="relative overflow-hidden rounded-[30px] soft-glass-card p-5 sm:p-6 text-slate-900 dark:text-white flex items-center justify-between gap-3 sm:gap-4">
            <div className="relative z-10 space-y-2 sm:space-y-2.5 min-w-0">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[10.5px] sm:text-[11px] font-bold">
                7/24 Yapay Zekâ Çalışma Arkadaşın
              </span>
              <h3 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                Takıldığın Soruyu Hemen Robi&apos;ye Sor!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                Matematik, Fen ve Türkçe konularını adım adım ve anlaşılır biçimde anlatır.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('robi')}
                  className="px-4.5 py-2.5 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors shadow-md"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                  <span>Robi&apos;yle Sohbete Başla</span>
                </button>
                {onOpenAvatarStudio && (
                  <button
                    type="button"
                    onClick={onOpenAvatarStudio}
                    className="px-4 py-2.5 soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors"
                  >
                    <Palette className="w-3.5 h-3.5 text-[#0D84FF]" />
                    <span>Avatar Stüdyosu</span>
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-center">
                <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-12 h-12 sm:w-16 sm:h-16 robi-float" />
              </div>
            </div>
          </div>

          {/* Banner 2: Orange Pomodoro Card */}
          <div className="relative overflow-hidden rounded-[30px] hyper-vivid-glass bg-gradient-to-br from-[#0D84FF] via-[#0A6CE0] to-[#0B4FA8] border border-white/25 p-6 text-white flex flex-col justify-between gap-4">
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#DCEEFF] block">
                  Kişisel &amp; Ortak Pomodoro Odası
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  25 Dk Odak + 5 Dk Mola Pomodoro
                </h3>
                <p className="text-xs text-orange-50 font-medium leading-relaxed">
                  Tek başına odaklan veya arkadaşlarınla ortak Pomodoro odasına katıl.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold text-white tabular-nums shrink-0 border border-white/30 shadow-xs">
                25:00
              </span>
            </div>

            <div className="relative z-10 space-y-2.5 pt-1 rounded-3xl bg-white/15 backdrop-blur-md p-3.5 border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-black/20 relative overflow-hidden">
                  <div className="w-2/5 h-full rounded-full bg-white shadow-xs" />
                </div>
                <span className="text-[10px] font-bold text-white tabular-nums">
                  10:00 / 25:00
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center">
                    <RotateCcw className="w-4 h-4" />
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('pomodoro')}
                    aria-label="Odak Sayacını Başlat"
                    className="w-10 h-10 rounded-full bg-white text-orange-600 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 shadow-md"
                  >
                    <Play className="w-5 h-5 fill-current" />
                  </button>
                  <span className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center">
                    <RotateCw className="w-4 h-4" />
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('pomodoro')}
                  className="px-4 py-2 bg-white/95 hover:bg-white text-orange-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full shadow-sm"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Sayacı Aç</span>
                </button>
              </div>
            </div>
          </div>

          {/* Banner 3: Hyper Blue Timetable Upload Card */}
          <div className="relative overflow-hidden rounded-[30px] hyper-vivid-glass bg-gradient-to-br from-[#0D84FF]/92 via-[#0A74EA]/90 to-[#005ECA]/92 border border-white/30 p-5 sm:p-6 text-white flex items-center justify-between gap-3 sm:gap-4">
            <div className="relative z-10 space-y-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wide text-sky-100 block">
                Görsel &amp; Şablon Desteği
              </span>
              <h3 className="text-base sm:text-xl font-extrabold text-white leading-snug">
                Okul Programının Fotoğrafını Yükle
              </h3>
              <p className="text-xs text-blue-50 font-medium leading-relaxed">
                Ders programının görselini veya metnini yükle, sana özel haftalık planın hemen oluşsun.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('creator')}
                className="mt-1 sm:mt-2 px-4.5 py-2.5 bg-white/95 hover:bg-white text-[#005ECA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors shadow-md"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Program Oluşturucu</span>
              </button>
            </div>
            <HyperIconTile
              shape="squircle"
              bgClass="bg-white/20 backdrop-blur-md text-white border-white/30"
              sizeClass="w-14 h-14 sm:w-18 sm:h-18"
            >
              <Camera className="w-6 h-6 sm:w-8 sm:h-8" />
            </HyperIconTile>
          </div>

          {/* Banner 4: Curriculum & PDF Card */}
          <div className="relative overflow-hidden rounded-[30px] soft-glass-card p-5 sm:p-6 text-slate-900 dark:text-white flex items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="relative z-10 space-y-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#0D84FF] dark:text-sky-400 block">
                5, 6, 7 ve 8. Sınıf TYMM
              </span>
              <h3 className="text-base sm:text-xl font-extrabold leading-snug">
                Maarif Konuları &amp; Ücretsiz PDF
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                Tüm sınıfların güncel tema ve ünitelerini incele, PDF çıktısı al.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('curriculum')}
                  className="px-3.5 sm:px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors shadow-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Konuları Gör</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTemplateFromBanner}
                  className="px-3 sm:px-3.5 py-2 soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF Şablonu</span>
                </button>
                <button
                  type="button"
                  onClick={handleOptikFormDownload}
                  disabled={exportingOptik}
                  className="px-3 sm:px-3.5 py-2 bg-sky-100 dark:bg-[#1D2A42] hover:bg-sky-200 dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-full"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{exportingOptik ? '...' : '2×15 Optik (PDF)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeneme20Download}
                  disabled={exportingDeneme20}
                  className="px-3 sm:px-3.5 py-2 bg-violet-100 dark:bg-[#231C3A] hover:bg-violet-200 dark:hover:bg-violet-900 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 rounded-full"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{exportingDeneme20 ? '...' : '20 Soruluk Optik'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('optical')}
                  className="px-3 sm:px-3.5 py-2 bg-[#2E52CC] hover:bg-[#1E40AF] text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors shadow-sm"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Cevap Anahtarı &amp; Optik AI</span>
                </button>
              </div>
            </div>
            <HyperIconTile
              shape="squircle"
              bgClass="hidden sm:flex bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400"
              sizeClass="w-18 h-18"
            >
              <BookOpen className="w-8 h-8" />
            </HyperIconTile>
          </div>

          {/* Banner 5: Full-Width Emerald/Sky Notebook Card */}
          <div className="relative overflow-hidden md:col-span-2 rounded-[30px] bg-emerald-50/65 dark:bg-[#112921]/65 backdrop-blur-xl border border-emerald-200/85 dark:border-emerald-500/25 p-5 sm:p-7 text-slate-900 dark:text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_34px_-12px_rgba(16,185,129,0.16),inset_0_1.5px_0_rgba(255,255,255,0.85)]">
            <div className="relative z-10 flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
              <HyperIconTile
                shape="squircle"
                bgClass="bg-[#0284C7] text-white"
                sizeClass="w-12 h-12 sm:w-16 sm:h-16"
              >
                <NotebookPen className="w-6 h-6 sm:w-7 sm:h-7" />
              </HyperIconTile>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 block">
                  Yeni · El Yazısı &amp; Konu Analiz Stüdyosu
                </span>
                <h3 className="text-base sm:text-xl font-extrabold leading-snug">
                  Robi Notes: Yaz, Otomatik Düzelt &amp; Konu Analizi Yap
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  El yazısı veya klavyeyle not al, yazım hatalarını otomatik temizle ve Robi AI ile mini test çöz.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="relative z-10 w-full sm:w-auto justify-center px-5 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer rounded-full transition-colors whitespace-nowrap shadow-md"
            >
              <NotebookPen className="w-4 h-4" />
              <span>Robi Notes’u Aç</span>
            </button>
          </div>
        </div>
      </section>

      {/* Hakkımızda & Tasarımcılarımız Preview Section */}
      <section
        aria-label="Hakkımızda ve Tasarımcılarımız"
        className="rounded-[30px] soft-glass-card p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0D84FF] dark:text-sky-400">
              <Info className="w-4 h-4" />
              <span>Hakkımızda &amp; Geliştirme Hikayemiz</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              okulGO Nasıl Geliştirildi?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              Türkiye Yüzyılı Maarif Modeli doğrultusunda ders programı oluşturma, Robi yapay zekâ asistanı, Optik AI analizi ve okulGO Streak takibini tek platformda buluşturmak için sıfırdan geliştirildi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNavigate('faq');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4.5 py-2.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] hover:bg-[#0D84FF] hover:text-white text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Sıkça Sorulan Sorular (SSS)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer transition-colors shadow-md"
            >
              <span>Hakkımızda Bölümünü Aç</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-[#1F2A3E] space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            Kurucularımız &amp; Tasarımcılarımız
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-3xl soft-glass-sub p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-[#0D84FF] text-white flex items-center justify-center text-sm font-extrabold shrink-0 shadow-sm">
                ÇÇ
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Çınar Çetin
                </div>
                <div className="text-xs font-semibold text-[#0D84FF] dark:text-sky-400">
                  Eğitim Teknolojisi Tasarımcısı
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Developer
                </div>
              </div>
            </div>

            <div className="rounded-3xl soft-glass-sub p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 m3-poly bg-[#2E52CC] text-white flex items-center justify-center text-sm font-extrabold shrink-0 shadow-sm">
                OE
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Osman Efe Elmas
                </div>
                <div className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                  Fikir Tasarımcısı
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Developer
                </div>
              </div>
            </div>

            <div className="rounded-3xl soft-glass-sub p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 m3-poly-12 bg-[#0284C7] text-white flex items-center justify-center text-sm font-extrabold shrink-0 shadow-sm">
                MD
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Muhammet Dağ
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Yardımcı Tasarımcı
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Developer
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
