import React, { useState } from 'react';
import {
  Calendar,
  BookOpen,
  FolderOpen,
  ArrowRight,
  FileText,
  Sparkles,
  Gamepad2,
  Clock,
  Camera,
  NotebookPen,
  ClipboardCheck,
  ScanLine,
  Target,
  CalendarClock,
  Layers,
  Swords,
  BookOpenCheck,
  HelpCircle,
  Atom,
  Globe,
  Languages,
  FileUp,
  ClipboardList,
  AlertCircle,
  Flame,
  Trophy,
  ListTodo,
  CheckCircle2,
  Star,
  Info,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Users,
} from 'lucide-react';
import { HomeBanners, type BannerPresetPayload } from './HomeBanners';
import { DailyStreakCard } from './DailyStreakCard';
import { ProgressDashboard } from './ProgressDashboard';
import { ClassLeagueCard } from './ClassLeagueCard';
import { M3WavyLinearProgress } from './M3Expressive';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';
import {
  AISchedule,
  AchievementBadge,
  MEB_GRADES_DATA,
  TeacherResourceItem,
  User,
} from '../types';
import { getGamesForGrade, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { RobiMascotIcon } from './RobiMascotIcon';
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
  isNewYearMode?: boolean;
  onToggleNewYearMode?: () => void;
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

type HomeDetailTab = 'streak' | 'progress' | 'league' | 'quests' | 'pdf';

export const HomePage: React.FC<HomePageProps> = ({
  user,
  hasSchedule,
  currentSchedule,
  savedCount,
  isDarkMode = false,
  isNewYearMode = false,
  onNavigate,
  onOpenDuel,
  onApplyBannerPreset,
  onOpenTemplateFromBanner,
  onOpenRobiChat,
  onOpenAvatarStudio,
  onPlayGame,
  onOpenAuth,
  onUserUpdated,
  onStreakTouch,
  streakRefreshTick = 0,
  onShareAchievement,
  onOpenProfile,
  onOpenSubscription,
}) => {
  const [exportingOptik, setExportingOptik] = useState(false);
  const [exportingDeneme20, setExportingDeneme20] = useState(false);
  const [showMoreTools, setShowMoreTools] = useState(false);
  const [detailTab, setDetailTab] = useState<HomeDetailTab>('streak');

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

  React.useEffect(() => {
    const unsubscribe = subscribeTeacherResourcesFromFirestore(
      user?.firebaseUid || user?.id,
      (items) => setTeacherResources(items)
    );
    return unsubscribe;
  }, [user?.firebaseUid, user?.id]);

  const todayKey = getLocalDateKey();
  const effectiveStreak = getEffectiveStreakState(
    user,
    streakRefreshTick >= 0 ? loadLocalStreak() : loadLocalStreak(),
    todayKey
  );
  const myLeagueState = getUserEffectiveLeagueState(user);
  const myScore = myLeagueState.weeklyScore;
  const myLeague = myLeagueState.transition.currentTier;

  const pendingHomeworksCount = teacherResources.filter((r) => {
    if (r.type !== 'homework' || r.completedByMe) return false;
    const matchGrade =
      !user?.grade || r.grade === 'Tüm Sınıflar' || r.grade === user.grade;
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
  const pendingQuests = todayQuests.filter((q) => !q.completed);
  const pendingTotalCount = pendingHomeworksCount + pendingQuests.length;
  const todayFormattedLabel = React.useMemo(
    () =>
      new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    []
  );
  const totalStudyMinutes =
    user?.totalStudyMinutes || (user?.pomodoroCount || 0) * 25;

  const activeGrade = user?.grade || currentSchedule?.studentGrade || '7. Sınıf';
  const userGradeKey = user ? normalizeGradeKey(user.grade) : null;
  const userGradeGames = userGradeKey ? getGamesForGrade(userGradeKey) : [];
  const gradeData = MEB_GRADES_DATA[activeGrade] || MEB_GRADES_DATA['7. Sınıf'];

  const getSubjectFirstTopic = (nameHint: string, fallback: string) => {
    const found = gradeData.subjects.find((s) =>
      s.name.toLocaleLowerCase('tr-TR').includes(nameHint.toLocaleLowerCase('tr-TR'))
    );
    return found?.keyTopics[0] || fallback;
  };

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

  const subjects = [
    {
      hint: 'Matematik',
      title: 'Matematik',
      topic: getSubjectFirstTopic('Matematik', 'Rasyonel Sayılar'),
      orbCls: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
      node: <span className="text-base font-extrabold leading-none">π</span>,
    },
    {
      hint: 'Fen',
      title: 'Fen Bilimleri',
      topic: getSubjectFirstTopic('Fen', 'Uzay Çağı ve Enerji'),
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
      node: <Atom className="w-[18px] h-[18px]" />,
    },
    {
      hint: 'Türkçe',
      title: 'Türkçe',
      topic: getSubjectFirstTopic('Türkçe', 'Ekler ve Zaman Yapıları'),
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
      node: <BookOpen className="w-[18px] h-[18px]" />,
    },
    {
      hint: activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
      title: activeGrade.includes('8.') ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler',
      topic: getSubjectFirstTopic(
        activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
        'Birlikte Yaşamak'
      ),
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      node: <Globe className="w-[18px] h-[18px]" />,
    },
    {
      hint: 'İngilizce',
      title: 'İngilizce',
      topic: getSubjectFirstTopic('İngilizce', 'School Life & Education'),
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
      node: <Languages className="w-[18px] h-[18px]" />,
    },
    {
      hint: 'Din',
      title: 'Din Kültürü ve A.B.',
      topic: getSubjectFirstTopic('Din', 'Melek ve Ahiret İnancı'),
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA]',
      node: <BookOpenCheck className="w-[18px] h-[18px]" />,
    },
  ];

  const primaryTools: Array<{
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    orbCls: string;
    onClick: () => void;
  }> = [
    {
      label: 'Pomodoro',
      subtitle: `${user?.pomodoroCount || 0} oturum · ${formatStudyDuration(totalStudyMinutes)}`,
      icon: Clock,
      orbCls: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
      onClick: () => onNavigate('pomodoro'),
    },
    {
      label: 'okulGO Streak',
      subtitle: `${effectiveStreak.currentStreak} gün · rekor ${effectiveStreak.longestStreak}`,
      icon: Flame,
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50]',
      onClick: () =>
        triggerOkulGoStreakShareModal({
          streakCount: Math.max(0, effectiveStreak.currentStreak),
          isNewCheckIn: false,
        }),
    },
    {
      label: 'Ödevler',
      subtitle: pendingHomeworksCount > 0 ? `${pendingHomeworksCount} bekleyen` : 'Hepsi güncel',
      icon: BookOpenCheck,
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF]',
      onClick: () => onNavigate('teacher'),
    },
    {
      label: 'Haftalık Lig',
      subtitle: `${myScore} P · ${myLeague.shortName}`,
      icon: Trophy,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA]',
      onClick: () => onNavigate('leaderboard'),
    },
    {
      label: 'Soru Çözücü',
      subtitle: 'Fotoğraftan çözüm',
      icon: Camera,
      orbCls: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
      onClick: () => onNavigate('solver'),
    },
    {
      label: 'Hata Kutusu',
      subtitle: 'Yanlışlarını tekrar et',
      icon: AlertCircle,
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50]',
      onClick: () => onNavigate('mistakes'),
    },
    {
      label: 'Soru & Net Takibi',
      subtitle: 'Günlük gelişim',
      icon: Target,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA]',
      onClick: () => onNavigate('tracker'),
    },
    {
      label: 'Sınav Notları',
      subtitle: 'Ortalama & takvim',
      icon: CalendarClock,
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF]',
      onClick: () => onNavigate('exams'),
    },
  ];

  const extraTools: Array<{
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    orbCls: string;
    onClick: () => void;
  }> = [
    {
      label: 'Robi STL',
      subtitle: 'Source to Lesson · 2 PDF',
      icon: FileUp,
      orbCls: 'bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767]',
      onClick: () => onNavigate('resourceLesson'),
    },
    {
      label: 'Deneme Raporu',
      subtitle: 'AI koçluk analizi',
      icon: ClipboardList,
      orbCls: 'bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60]',
      onClick: () => onNavigate('trialReport'),
    },
    {
      label: 'Bilgi Kartları',
      subtitle: 'Hızlı ezber & tekrar',
      icon: Layers,
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#435E91] dark:text-[#ADC6FF]',
      onClick: () => onNavigate('flashcards'),
    },
    {
      label: 'Optik AI',
      subtitle: 'Fotoğraflı net okuma',
      icon: ScanLine,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF]',
      onClick: () => onNavigate('optical'),
    },
    {
      label: 'Oyun Merkezi',
      subtitle:
        user && userGradeGames.length > 0
          ? `${userGradeGames.length} eğitici oyun`
          : 'Eğitici oyunlar',
      icon: Gamepad2,
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF]',
      onClick: () => (user ? onNavigate('games') : onOpenAuth?.()),
    },
    {
      label: 'Bilgi Düellosu',
      subtitle: 'Arkadaşınla yarış',
      icon: Swords,
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF]',
      onClick: () => (onOpenDuel ? onOpenDuel() : onNavigate('games')),
    },
    {
      label: 'Robi Notes',
      subtitle: 'El yazısı & notlar',
      icon: NotebookPen,
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#0B69E3] dark:text-[#82BFFF]',
      onClick: () => onNavigate('notes'),
    },
    {
      label: 'Öğretmen Panosu',
      subtitle: 'Ödev & paylaşımlar',
      icon: BookOpenCheck,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      onClick: () => onNavigate('teacher'),
    },
    {
      label: 'Dosyalar',
      subtitle: 'Yüklenen belgeler',
      icon: FolderOpen,
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#435E91] dark:text-[#ADC6FF]',
      onClick: () => onNavigate('admin'),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
      {/* 1. Calm Overview Header */}
      <header className="lg-enter lg-enter-1 flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight tracking-tight">
            Genel Bakış
          </h1>
          <p className="text-[12.5px] sm:text-[13px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5 truncate">
            {isNewYearMode
              ? `Mutlu Yıllar${greetingName ? ` ${greetingName}` : ''} · ${activeGrade}`
              : `Merhaba${greetingName ? ` ${greetingName}` : ''} · ${activeGrade}`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(hasSchedule ? 'view' : 'creator')}
            className="hidden sm:inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-full hyper-capsule-glass text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] hover:border-[#0B69E3]/45 cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF]" />
            <span>
              {hasSchedule && savedCount > 0
                ? `Program (${savedCount})`
                : hasSchedule
                ? 'Programım'
                : 'Plan Kur'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => (onOpenRobiChat ? onOpenRobiChat() : onNavigate('robi'))}
            className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-full bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A] text-xs font-extrabold cursor-pointer shadow-[0_6px_16px_-6px_rgba(11,105,227,0.45)] transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Robi&apos;ye Sor</span>
          </button>

          <button
            type="button"
            onClick={() => (onOpenAvatarStudio ? onOpenAvatarStudio() : onNavigate('robi'))}
            title="Robi Avatarını Özelleştir"
            className="w-10 h-10 rounded-full bg-[#D8EAFF] dark:bg-[#0B69E3]/30 border border-white/80 dark:border-[#82BFFF]/30 flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105"
          >
            <RobiMascotIcon useUserAvatar={false} className="w-6.5 h-6.5 mt-0.5" />
          </button>
        </div>
      </header>

      {/* 2. Calm Haftalık Rapor Card (School Planner inspired, Liquid Glass blue) */}
      <button
        type="button"
        onClick={() => {
          setDetailTab('progress');
          onNavigate(hasSchedule ? 'view' : 'tracker');
        }}
        className="lg-enter lg-enter-2 w-full text-left liquid-hero-sheen rounded-[26px] soft-glass-gradient bg-gradient-to-br from-white/78 via-[#EDF5FF]/64 to-[#D8EAFF]/54 dark:from-[#16386F]/64 dark:via-[#0F2752]/50 dark:to-[#091836]/56 border border-white/88 dark:border-[#82BFFF]/24 px-5 py-4.5 sm:px-6 sm:py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-16px_rgba(11,105,227,0.2)] flex items-center justify-between gap-4 cursor-pointer group transition-transform active:scale-[0.995]"
      >
        <div className="min-w-0 space-y-2.5">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] flex items-center justify-center shrink-0 shadow-[0_4px_12px_-4px_rgba(11,105,227,0.45)]">
              <BarChart3 className="w-4 h-4" />
            </span>
            <span className="text-[14px] font-extrabold text-[#0B69E3] dark:text-[#82BFFF] tracking-tight">
              Haftalık Rapor
            </span>
          </div>

          <div>
            <h2 className="text-[18px] sm:text-[21px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight tracking-tight">
              {pendingTotalCount === 0
                ? 'Yaklaşan etkinlik yok'
                : `${pendingTotalCount} bekleyen etkinlik`}
            </h2>
            <p className="text-[12.5px] sm:text-[13px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5">
              {pendingTotalCount === 0
                ? 'Haftanın tadını çıkarın'
                : `${effectiveStreak.currentStreak} gün seri · ${formatStudyDuration(totalStudyMinutes)} çalışma · ${completedQuestsCount}/${todayQuests.length} görev`}
            </p>
          </div>
        </div>

        <div className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-white/55 dark:bg-white/8 border border-white/80 dark:border-[#82BFFF]/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
          <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-[#0B69E3] dark:text-[#82BFFF] stroke-[1.8]" />
        </div>
      </button>

      {/* 3. Liquid Glass Feature Carousel */}
      <div className="lg-enter lg-enter-2">
        <HomeBanners
          onApplyPreset={onApplyBannerPreset}
          onOpenTemplateModal={onOpenTemplateFromBanner}
          onOpenRobiChat={onOpenRobiChat}
          onNavigate={onNavigate}
        />
      </div>

      {/* 4. Bugün / Bekleyen Etkinlikler */}
      <section aria-label="Bugün" className="lg-enter lg-enter-3 space-y-3">
        <div className="flex items-baseline justify-between gap-2 px-0.5">
          <h2 className="text-[20px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
            Bugün
          </h2>
          <span className="text-[12.5px] font-semibold text-[#64748B] dark:text-[#9CB2D4]">
            {todayFormattedLabel}
          </span>
        </div>

        <div className="rounded-[26px] soft-glass-card border border-white/85 dark:border-[#82BFFF]/22 p-4 sm:p-5 space-y-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_10px_24px_-16px_rgba(11,105,227,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] flex items-center justify-center shrink-0">
                <ListTodo className="w-4 h-4" />
              </span>
              <span className="text-[14px] font-extrabold text-[#0B69E3] dark:text-[#82BFFF] truncate">
                Bekleyen Etkinlikler
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#9CB2D4] shrink-0">
              {dailyResetLabel}
            </span>
          </div>

          <div className="space-y-2">
            {pendingHomeworksCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('teacher')}
                className="w-full rounded-[18px] bg-white/55 dark:bg-white/6 hover:bg-white/80 dark:hover:bg-white/10 border border-white/75 dark:border-white/12 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BookOpenCheck className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF] shrink-0" />
                  <span className="text-[13px] font-bold text-[#0F1E36] dark:text-[#EAF2FF] truncate">
                    {pendingHomeworksCount} bekleyen öğretmen ödevi
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF] shrink-0" />
              </button>
            )}

            {todayQuests.map((quest) => {
              const pct = Math.min(100, Math.round((quest.current / Math.max(1, quest.target)) * 100));
              return (
                <button
                  key={quest.id}
                  type="button"
                  onClick={() => onNavigate(quest.actionTab)}
                  className="w-full rounded-[18px] bg-white/52 dark:bg-white/6 hover:bg-white/80 dark:hover:bg-white/10 border border-white/75 dark:border-white/12 px-3.5 py-2.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      quest.completed
                        ? 'bg-[#D8EAFF] dark:bg-[#0B69E3]/35 text-[#0B69E3] dark:text-[#82BFFF]'
                        : 'bg-[#EEF5FF] dark:bg-white/10 text-[#415572] dark:text-[#B4C8E6]'
                    }`}
                  >
                    {quest.completed ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Target className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12.5px] font-bold truncate ${
                          quest.completed
                            ? 'text-[#64748B] dark:text-[#8CA4C9] line-through'
                            : 'text-[#0F1E36] dark:text-[#EAF2FF]'
                        }`}
                      >
                        {quest.title}
                      </span>
                      <span className="text-[11px] font-bold text-[#64748B] dark:text-[#9CB2D4] tabular-nums shrink-0">
                        {quest.current}/{quest.target}
                      </span>
                    </span>
                    <M3WavyLinearProgress
                      percent={pct}
                      completed={quest.completed}
                      activeColor={quest.completed ? '#435E91' : '#0B69E3'}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Clean 2×3 Subjects Grid */}
      <section aria-label="Derslerim" className="lg-enter lg-enter-3 space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[15px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
            Derslerim
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Tüm Müfredat</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {subjects.map((subj) => (
            <button
              key={subj.title}
              type="button"
              onClick={() => handleOpenSubjectCard(subj.hint)}
              className="liquid-sheen rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer group min-w-0"
            >
              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white/55 dark:border-white/15 ${subj.orbCls}`}
              >
                {subj.node}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight truncate">
                  {subj.title}
                </span>
                <span className="block text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug truncate mt-0.5">
                  {subj.topic}
                </span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#415572]/70 dark:text-[#B4C8E6]/70 group-hover:text-[#0B69E3] dark:group-hover:text-[#82BFFF] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* 4. Quick Shortcuts & Tools (8 compact capsules, rest cleanly expandable) */}
      <section aria-label="Hızlı Kısayollar" className="lg-enter lg-enter-4 space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[15px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
            Hızlı Kısayollar
          </h2>
          <button
            type="button"
            onClick={() => setShowMoreTools((prev) => !prev)}
            aria-expanded={showMoreTools}
            className="text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>{showMoreTools ? 'Daha az' : 'Tüm araçlar'}</span>
            {showMoreTools ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(showMoreTools ? [...primaryTools, ...extraTools] : primaryTools).map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                onClick={tool.onClick}
                className={`liquid-sheen px-3.5 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-left flex items-center gap-2.5 cursor-pointer min-w-0 ${
                  idx >= primaryTools.length ? 'lg-panel-swap' : ''
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-white/55 dark:border-white/15 ${tool.orbCls}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight truncate">
                    {tool.label}
                  </span>
                  <span className="block text-[10.5px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug truncate">
                    {tool.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Single Tabbed Detail Panel (replaces 3 giant stacked dashboards!) */}
      <section aria-label="Detay Paneli" className="lg-enter lg-enter-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="hyper-capsule-track flex flex-wrap gap-1 w-full sm:w-auto">
            {(
              [
                { id: 'streak' as HomeDetailTab, label: 'Seri & Rozetler', icon: Flame },
                { id: 'progress' as HomeDetailTab, label: 'İlerleme', icon: BarChart3 },
                { id: 'league' as HomeDetailTab, label: 'Sınıf Ligi', icon: Users },
                { id: 'quests' as HomeDetailTab, label: `Görevler (${completedQuestsCount}/${todayQuests.length})`, icon: ListTodo, mobileOnly: true },
                { id: 'pdf' as HomeDetailTab, label: 'PDF Araçları', icon: FileText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = detailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-active={active ? 'true' : 'false'}
                  onClick={() => setDetailTab(tab.id)}
                  className={`hyper-capsule-btn h-9 px-3.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    'mobileOnly' in tab && tab.mobileOnly ? 'xl:hidden' : ''
                  } ${
                    active
                      ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                      : 'bg-transparent text-[#223654] dark:text-[#C4D6F2] hover:bg-white/50 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div key={detailTab} className="lg-panel-swap">
        {detailTab === 'streak' && (
          <DailyStreakCard
            user={user}
            onUserUpdated={onUserUpdated}
            onNavigate={onNavigate}
            onShareAchievement={onShareAchievement}
            externalStreakRefresh={streakRefreshTick}
          />
        )}

        {detailTab === 'progress' && (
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
        )}

        {detailTab === 'league' && (
          <ClassLeagueCard
            user={user}
            variant="home"
            onOpenAuth={onOpenAuth}
            onOpenSubscription={onOpenSubscription}
            onOpenLeaderboard={() => onNavigate('leaderboard')}
            onOpenProfile={onOpenProfile}
          />
        )}

        {detailTab === 'quests' && (
          <div className="soft-glass-card border rounded-[26px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-[#0F1E36] dark:text-[#EAF2FF]">
                  Günlük Görevler ({completedQuestsCount}/{todayQuests.length})
                </h3>
                <p className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6]">
                  {dailyResetLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(pendingHomeworksCount > 0 ? 'teacher' : 'view')}
                className="px-3.5 py-1.5 rounded-full hyper-capsule-glass text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF] whitespace-nowrap cursor-pointer"
              >
                {pendingHomeworksCount > 0 ? `${pendingHomeworksCount} Ödev` : 'Program'}
              </button>
            </div>
            <div className="space-y-2">
              {todayQuests.map((quest) => {
                const pct = Math.min(100, Math.round((quest.current / Math.max(1, quest.target)) * 100));
                return (
                  <button
                    key={quest.id}
                    type="button"
                    onClick={() => onNavigate(quest.actionTab)}
                    className="w-full rounded-full hyper-capsule-glass px-3.5 py-2.5 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        quest.completed || quest.metric === 'stars'
                          ? 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50]'
                          : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA]'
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
                    </span>
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold leading-tight truncate ${
                            quest.completed
                              ? 'text-[#6B4A00] dark:text-[#FFDEAA] line-through'
                              : 'text-[#0F1E36] dark:text-[#EAF2FF]'
                          }`}
                        >
                          {quest.title}
                        </span>
                        <span className="text-[10.5px] font-bold text-[#415572] dark:text-[#B4C8E6] tabular-nums shrink-0">
                          {quest.current}/{quest.target}
                        </span>
                      </span>
                      <M3WavyLinearProgress
                        percent={pct}
                        completed={quest.completed}
                        activeColor={
                          quest.completed
                            ? '#435E91'
                            : quest.metric === 'pomodoros'
                            ? '#0B69E3'
                            : quest.metric === 'stars'
                            ? '#7D5700'
                            : '#5E5699'
                        }
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {detailTab === 'pdf' && (
          <div className="soft-glass-card border rounded-[26px] p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenTemplateFromBanner}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF]" />
                <span>PDF Şablonu</span>
              </button>
              <button
                type="button"
                onClick={handleOptikFormDownload}
                disabled={exportingOptik}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF]" />
                <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Optik Form'}</span>
              </button>
              <button
                type="button"
                onClick={handleDeneme20Download}
                disabled={exportingDeneme20}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#5E5699]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 text-[#5E5699] dark:text-[#C9BFFF]" />
                <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Optik Form'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-white/50 dark:border-white/10 text-xs font-semibold text-[#415572] dark:text-[#B4C8E6]">
              <button
                type="button"
                onClick={() => onNavigate('recap')}
                className="inline-flex items-center gap-1.5 text-[#0B69E3] dark:text-[#82BFFF] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2026 Recap</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('faq');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#0F1E36] dark:hover:text-white cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>SSS</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#0F1E36] dark:hover:text-white cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Hakkımızda</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </section>
    </div>
  );
};
