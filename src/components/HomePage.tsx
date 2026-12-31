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
  Pin,
  SlidersHorizontal,
  Box,
} from 'lucide-react';
import { ScallopBadge } from './ScallopBadge';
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
      orbCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]',
      node: <span className="text-base font-extrabold leading-none">π</span>,
    },
    {
      hint: 'Fen',
      title: 'Fen Bilimleri',
      topic: getSubjectFirstTopic('Fen', 'Uzay Çağı ve Enerji'),
      orbCls: 'bg-[#D8E4F8] dark:bg-[#253754] text-[#0F223D] dark:text-[#D8E4F8]',
      node: <Atom className="w-[18px] h-[18px]" />,
    },
    {
      hint: 'Türkçe',
      title: 'Türkçe',
      topic: getSubjectFirstTopic('Türkçe', 'Ekler ve Zaman Yapıları'),
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      node: <BookOpen className="w-[18px] h-[18px]" />,
    },
    {
      hint: activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
      title: activeGrade.includes('8.') ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler',
      topic: getSubjectFirstTopic(
        activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
        'Birlikte Yaşamak'
      ),
      orbCls: 'bg-[#C2E7FF] dark:bg-[#004A77] text-[#001D35] dark:text-[#C2E7FF]',
      node: <Globe className="w-[18px] h-[18px]" />,
    },
    {
      hint: 'İngilizce',
      title: 'İngilizce',
      topic: getSubjectFirstTopic('İngilizce', 'School Life & Education'),
      orbCls: 'bg-[#D8E4F8] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#D8E4F8]',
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
      orbCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]',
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
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      onClick: () => onNavigate('teacher'),
    },
    {
      label: 'Haftalık Lig',
      subtitle: `${myScore} P · ${myLeague.shortName}`,
      icon: Trophy,
      orbCls: 'bg-[#C2E7FF] dark:bg-[#004A77] text-[#001D35] dark:text-[#C2E7FF]',
      onClick: () => onNavigate('leaderboard'),
    },
    {
      label: 'Soru Çözücü',
      subtitle: 'Fotoğraftan çözüm',
      icon: Camera,
      orbCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]',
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
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      onClick: () => onNavigate('tracker'),
    },
    {
      label: 'Sınav Notları',
      subtitle: 'Ortalama & takvim',
      icon: CalendarClock,
      orbCls: 'bg-[#D8E4F8] dark:bg-[#253754] text-[#0F223D] dark:text-[#D8E4F8]',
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
    ...(!user || user.role === 'admin' || user.role === 'teacher' || normalizeGradeKey(user.grade) === '7. Sınıf'
      ? [
          {
            label: 'Beta 3D Oyunlar',
            subtitle: '7. Sınıf Özel · 41 Sahne',
            icon: Box,
            orbCls: 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]',
            onClick: () => onNavigate('beta'),
          },
        ]
      : []),
    {
      label: 'Robi STL',
      subtitle: 'Source to Lesson · 2 PDF',
      icon: FileUp,
      orbCls: 'bg-[#1A5FD0] dark:bg-[#A8C7FA] text-white dark:text-[#2F2767]',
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
      orbCls: 'bg-[#D8E4F8] dark:bg-[#253754] text-[#0B57D0] dark:text-[#A8C7FA]',
      onClick: () => onNavigate('optical'),
    },
    {
      label: 'Oyun Merkezi',
      subtitle:
        user && userGradeGames.length > 0
          ? `${userGradeGames.length} eğitici oyun`
          : 'Eğitici oyunlar',
      icon: Gamepad2,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      onClick: () => (user ? onNavigate('games') : onOpenAuth?.()),
    },
    {
      label: 'Bilgi Düellosu',
      subtitle: 'Arkadaşınla yarış',
      icon: Swords,
      orbCls: 'bg-[#C2E7FF] dark:bg-[#004A77] text-[#001D35] dark:text-[#C2E7FF]',
      onClick: () => (onOpenDuel ? onOpenDuel() : onNavigate('games')),
    },
    {
      label: 'Robi Notes',
      subtitle: 'El yazısı & notlar',
      icon: NotebookPen,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA]',
      onClick: () => onNavigate('notes'),
    },
    {
      label: 'Öğretmen Panosu',
      subtitle: 'Ödev & paylaşımlar',
      icon: BookOpenCheck,
      orbCls: 'bg-[#D8E4F8] dark:bg-[#253754] text-[#0F223D] dark:text-[#D8E4F8]',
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
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-3 sm:py-5 space-y-5">
      {/* 1. Robi Greeting Card (Material 3 Expressive) */}
      <section className="lg-enter lg-enter-1 rounded-[28px] bg-[#D3E3FD] dark:bg-[#162136] border border-[#A8C7FA] dark:border-[#2E4163] p-5 sm:p-6">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
            <ScallopBadge variant="white" size="xl" shape="circle">
              <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-9 h-9 sm:w-11 sm:h-11" />
            </ScallopBadge>
          </div>

          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
              <span>Robi · Asistan</span>
            </div>
            <h1 className="text-[19px] sm:text-[24px] font-extrabold text-[#041E49] dark:text-[#E2EBFA] leading-snug tracking-tight mt-0.5">
              Merhaba {greetingName || 'Öğrenci'},<br className="hidden sm:inline" /> bugün ne yapıyoruz?
            </h1>
          </div>
        </div>
      </section>

      {/* 2. "Hızlı Mini Kartlarım" (2x2 Grid of 4 Expressive Tonal Cards) */}
      <section aria-label="Hızlı Mini Kartlarım" className="lg-enter lg-enter-2 space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <Pin className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA] stroke-[2.5]" />
            <h2 className="text-[16px] sm:text-[18px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight">
              Hızlı Mini Kartlarım
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(hasSchedule ? 'view' : 'creator')}
            className="px-3.5 py-1.5 rounded-2xl bg-[#E8F0FE] hover:bg-[#D3E3FD] dark:bg-[#1D2A44] dark:hover:bg-[#243452] border border-[#C4D1E6] dark:border-[#2E4163] text-xs font-bold text-[#0D1B2A] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors active:scale-[0.97]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA]" />
            <span>Kartları Düzenle</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Pomodoro */}
          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="p-4 sm:p-5 rounded-[24px] bg-[#EFF4FF] hover:bg-[#E8F0FE] dark:bg-[#111A2C] dark:hover:bg-[#162136] border border-[#C4D1E6] dark:border-[#2E4163] text-left active:scale-[0.98] transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-bold text-[#445369] dark:text-[#9FB0CC]">
                Pomodoro
              </span>
              <ScallopBadge variant="blue" size="md" shape="square">
                <Clock className="w-4 h-4 stroke-[2.5]" />
              </ScallopBadge>
            </div>
            <div className="mt-3">
              <div className="text-[18px] sm:text-[22px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight tabular-nums">
                {user?.pomodoroCount || 0} Oturum
              </div>
              <div className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] mt-0.5">
                25 dk · Odaklan
              </div>
            </div>
          </button>

          {/* okulGO Streak */}
          <button
            type="button"
            onClick={() =>
              triggerOkulGoStreakShareModal({
                streakCount: Math.max(0, effectiveStreak.currentStreak),
                isNewCheckIn: false,
              })
            }
            className="p-4 sm:p-5 rounded-[24px] bg-[#EFF4FF] hover:bg-[#E8F0FE] dark:bg-[#111A2C] dark:hover:bg-[#162136] border border-[#C4D1E6] dark:border-[#2E4163] text-left active:scale-[0.98] transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-bold text-[#445369] dark:text-[#9FB0CC]">
                okulGO Streak
              </span>
              <ScallopBadge variant="yellow" size="md" shape="square">
                <Flame className="w-4 h-4 text-[#B27B00] dark:text-[#F4BF50] stroke-[2.5]" />
              </ScallopBadge>
            </div>
            <div className="mt-3">
              <div className="text-[18px] sm:text-[22px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight tabular-nums">
                {effectiveStreak.currentStreak} Gün
              </div>
              <div className="text-xs font-bold text-[#445369] dark:text-[#9FB0CC] mt-0.5">
                Rekor: {effectiveStreak.longestStreak} Gün
              </div>
            </div>
          </button>

          {/* Öğretmen Ödevleri */}
          <button
            type="button"
            onClick={() => onNavigate('teacher')}
            className="p-4 sm:p-5 rounded-[24px] bg-[#EFF4FF] hover:bg-[#E8F0FE] dark:bg-[#111A2C] dark:hover:bg-[#162136] border border-[#C4D1E6] dark:border-[#2E4163] text-left active:scale-[0.98] transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-bold text-[#445369] dark:text-[#9FB0CC]">
                Öğretmen Ödevleri
              </span>
              <ScallopBadge variant="rose" size="md" shape="square">
                <BookOpen className="w-4 h-4 stroke-[2.5]" />
              </ScallopBadge>
            </div>
            <div className="mt-3">
              <div className="text-[18px] sm:text-[22px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight tabular-nums">
                {pendingHomeworksCount} Bekleyen
              </div>
              <div className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] mt-0.5">
                {pendingHomeworksCount === 0 ? 'Hepsi güncel' : 'Teslim bekliyor'}
              </div>
            </div>
          </button>

          {/* Ligim */}
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="p-4 sm:p-5 rounded-[24px] bg-[#EFF4FF] hover:bg-[#E8F0FE] dark:bg-[#111A2C] dark:hover:bg-[#162136] border border-[#C4D1E6] dark:border-[#2E4163] text-left active:scale-[0.98] transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-bold text-[#445369] dark:text-[#9FB0CC]">
                Ligim
              </span>
              <ScallopBadge variant="amber" size="md" shape="square">
                <Trophy className="w-4 h-4 text-[#9E6A00] dark:text-[#F4BF50] stroke-[2.5]" />
              </ScallopBadge>
            </div>
            <div className="mt-3">
              <div className="text-[18px] sm:text-[22px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight">
                {myLeague.name}
              </div>
              <div className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] mt-0.5 tabular-nums">
                {myScore} Puan · +45 p
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 3. "İstatistikler" M3 Expressive Card */}
      <section className="lg-enter lg-enter-3 rounded-[28px] bg-[#EFF4FF] dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#2E4163] p-4.5 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <ScallopBadge variant="primaryBlue" size="md" shape="square">
              <BarChart3 className="w-4 h-4 stroke-[2.5]" />
            </ScallopBadge>
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight leading-tight">
                İstatistikler
              </h2>
              <p className="text-xs font-medium text-[#445369] dark:text-[#9FB0CC] mt-0.5">
                Bugün: {totalStudyMinutes} dk çalışma
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="px-3.5 py-1.5 rounded-2xl bg-[#D3E3FD] hover:bg-[#BDD5FA] dark:bg-[#0842A0] dark:hover:bg-[#0B57D0] text-xs font-extrabold text-[#041E49] dark:text-[#D3E3FD] inline-flex items-center gap-1 cursor-pointer transition-colors active:scale-[0.97]"
          >
            <span>Tümü</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 2 Stats Rounded Rectangles */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div className="px-3 sm:px-3.5 py-2.5 rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A44] border border-[#C4D1E6] dark:border-[#2E4163] flex items-center gap-2.5 min-w-0">
            <ScallopBadge variant="yellow" size="sm" shape="circle">
              <Flame className="w-3.5 h-3.5 text-[#B27B00] dark:text-[#F4BF50] stroke-[2.5]" />
            </ScallopBadge>
            <div className="min-w-0">
              <div className="text-[13.5px] sm:text-[14px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] leading-tight tabular-nums">
                {effectiveStreak.currentStreak} Gün
              </div>
              <div className="text-[10px] sm:text-[10.5px] font-medium text-[#445369] dark:text-[#9FB0CC] leading-none mt-0.5 truncate">
                Seri · Rekor {effectiveStreak.longestStreak}
              </div>
            </div>
          </div>

          <div className="px-3 sm:px-3.5 py-2.5 rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A44] border border-[#C4D1E6] dark:border-[#2E4163] flex items-center gap-2.5 min-w-0">
            <ScallopBadge variant="blue" size="sm" shape="circle">
              <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
            </ScallopBadge>
            <div className="min-w-0">
              <div className="text-[13.5px] sm:text-[14px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] leading-tight tabular-nums">
                {totalStudyMinutes > 0 ? `${totalStudyMinutes} dk` : '25 dk'}
              </div>
              <div className="text-[10px] sm:text-[10.5px] font-medium text-[#445369] dark:text-[#9FB0CC] leading-none mt-0.5 truncate">
                {user?.pomodoroCount || 0} Pomodoro
              </div>
            </div>
          </div>
        </div>
      </section>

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

        <div className="rounded-[24px] bg-[#EFF4FF] dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#2E4163] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] flex items-center justify-center shrink-0">
                <ListTodo className="w-4 h-4" />
              </span>
              <span className="text-[14px] font-extrabold text-[#0B57D0] dark:text-[#A8C7FA] truncate">
                Bekleyen Etkinlikler
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#445369] dark:text-[#9FB0CC] shrink-0">
              {dailyResetLabel}
            </span>
          </div>

          <div className="space-y-2">
            {pendingHomeworksCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('teacher')}
                className="w-full rounded-2xl bg-[#E8F0FE] hover:bg-[#D3E3FD] dark:bg-[#1D2A44] dark:hover:bg-[#243452] border border-[#C4D1E6] dark:border-[#2E4163] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BookOpenCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
                  <span className="text-[13px] font-bold text-[#0D1B2A] dark:text-[#E2EBFA] truncate">
                    {pendingHomeworksCount} bekleyen öğretmen ödevi
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
              </button>
            )}

            {todayQuests.map((quest) => {
              const pct = Math.min(100, Math.round((quest.current / Math.max(1, quest.target)) * 100));
              return (
                <button
                  key={quest.id}
                  type="button"
                  onClick={() => onNavigate(quest.actionTab)}
                  className="w-full rounded-2xl bg-[#E8F0FE] hover:bg-[#DCE7FA] dark:bg-[#1D2A44] dark:hover:bg-[#243452] border border-[#C4D1E6] dark:border-[#2E4163] px-3.5 py-2.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      quest.completed
                        ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                        : 'bg-[#FFFFFF] dark:bg-[#162136] text-[#445369] dark:text-[#9FB0CC] border border-[#C4D1E6] dark:border-[#2E4163]'
                    }`}
                  >
                    {quest.completed ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Target className="w-4 h-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12.5px] font-bold truncate ${
                          quest.completed
                            ? 'text-[#6B7D96] dark:text-[#7084A6] line-through'
                            : 'text-[#0D1B2A] dark:text-[#E2EBFA]'
                        }`}
                      >
                        {quest.title}
                      </span>
                      <span className="text-[11px] font-bold text-[#445369] dark:text-[#9FB0CC] tabular-nums shrink-0">
                        {quest.current}/{quest.target}
                      </span>
                    </span>
                    <M3WavyLinearProgress
                      percent={pct}
                      completed={quest.completed}
                      activeColor={quest.completed ? '#4C5F7A' : '#0B57D0'}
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
          <h2 className="text-[15px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight">
            Derslerim
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
              className="rounded-2xl bg-[#EFF4FF] hover:bg-[#D3E3FD] dark:bg-[#111A2C] dark:hover:bg-[#1D2A44] border border-[#C4D1E6] dark:border-[#2E4163] hover:border-[#0B57D0]/50 px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer group min-w-0 transition-colors active:scale-[0.98]"
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${subj.orbCls}`}
              >
                {subj.node}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] leading-tight truncate">
                  {subj.title}
                </span>
                <span className="block text-[11px] font-medium text-[#445369] dark:text-[#9FB0CC] leading-snug truncate mt-0.5">
                  {subj.topic}
                </span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#445369]/70 dark:text-[#9FB0CC]/70 group-hover:text-[#0B57D0] dark:group-hover:text-[#A8C7FA] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* 4. Quick Shortcuts & Tools (8 compact rounded-rect tiles, rest cleanly expandable) */}
      <section aria-label="Hızlı Kısayollar" className="lg-enter lg-enter-4 space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[15px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] tracking-tight">
            Hızlı Kısayollar
          </h2>
          <button
            type="button"
            onClick={() => setShowMoreTools((prev) => !prev)}
            aria-expanded={showMoreTools}
            className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                className={`px-3.5 py-2.5 rounded-2xl bg-[#EFF4FF] hover:bg-[#D3E3FD] dark:bg-[#111A2C] dark:hover:bg-[#1D2A44] border border-[#C4D1E6] dark:border-[#2E4163] hover:border-[#0B57D0]/50 text-left flex items-center gap-2.5 cursor-pointer min-w-0 transition-colors active:scale-[0.98] ${
                  idx >= primaryTools.length ? 'lg-panel-swap' : ''
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tool.orbCls}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-extrabold text-[#0D1B2A] dark:text-[#E2EBFA] leading-tight truncate">
                    {tool.label}
                  </span>
                  <span className="block text-[10.5px] font-medium text-[#445369] dark:text-[#9FB0CC] leading-snug truncate">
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
                      ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]'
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
                className="px-3.5 py-1.5 rounded-full hyper-capsule-glass text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] whitespace-nowrap cursor-pointer"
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
                          : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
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
                            ? '#0B57D0'
                            : quest.metric === 'stars'
                            ? '#7D5700'
                            : '#0B57D0'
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
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B57D0]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA]" />
                <span>PDF Şablonu</span>
              </button>
              <button
                type="button"
                onClick={handleOptikFormDownload}
                disabled={exportingOptik}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B57D0]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA]" />
                <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Optik Form'}</span>
              </button>
              <button
                type="button"
                onClick={handleDeneme20Download}
                disabled={exportingDeneme20}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B57D0]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA]" />
                <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Optik Form'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-white/50 dark:border-white/10 text-xs font-semibold text-[#415572] dark:text-[#B4C8E6]">
              <button
                type="button"
                onClick={() => onNavigate('recap')}
                className="inline-flex items-center gap-1.5 text-[#0B57D0] dark:text-[#A8C7FA] hover:underline cursor-pointer"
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
