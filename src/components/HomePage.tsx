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
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Flame,
  Trophy,
  Check,
  ListTodo,
  CheckCircle2,
  Star,
  Snowflake,
  Info,
  Palette,
} from 'lucide-react';
import type { BannerPresetPayload } from './HomeBanners';
import { DailyStreakCard } from './DailyStreakCard';
import { ProgressDashboard } from './ProgressDashboard';
import { ClassLeagueCard } from './ClassLeagueCard';
import { M3WavyLinearProgress, M3ScallopedIcon, M3SplitButton } from './M3Expressive';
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

const ALL_MINI_CARD_IDS: HomeMiniCardId[] = ['pomodoro', 'streak', 'homework', 'league'];

export const HomePage: React.FC<HomePageProps> = ({
  user,
  hasSchedule,
  currentSchedule,
  savedCount,
  isDarkMode = false,
  isNewYearMode = false,
  onToggleNewYearMode,
  onNavigate,
  onOpenDuel,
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
  const [editingMiniCards, setEditingMiniCards] = useState(false);

  const miniCardsStorageKey = `okulgo_pinned_mini_cards_v1_${user?.id || 'guest'}`;
  const [pinnedMiniCards, setPinnedMiniCards] = useState<HomeMiniCardId[]>(() => {
    try {
      const raw = localStorage.getItem(miniCardsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((x): x is HomeMiniCardId =>
            ALL_MINI_CARD_IDS.includes(x)
          );
          if (filtered.length > 0) return filtered;
        }
      }
    } catch {}
    return ALL_MINI_CARD_IDS;
  });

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
            ALL_MINI_CARD_IDS.includes(x)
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

  React.useEffect(() => {
    const unsubscribe = subscribeTeacherResourcesFromFirestore(
      user?.firebaseUid || user?.id,
      (items) => setTeacherResources(items)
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
      node: <span className="text-lg font-extrabold leading-none">π</span>,
    },
    {
      hint: 'Fen',
      title: 'Fen Bilimleri',
      topic: getSubjectFirstTopic('Fen', 'Uzay Çağı ve Enerji'),
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
      node: <Atom className="w-5 h-5" />,
    },
    {
      hint: 'Türkçe',
      title: 'Türkçe',
      topic: getSubjectFirstTopic('Türkçe', 'Ekler ve Zaman Yapıları'),
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
      node: <BookOpen className="w-5 h-5" />,
    },
    {
      hint: activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
      title: activeGrade.includes('8.') ? 'T.C. İnkılap Tarihi' : 'Sosyal Bilgiler',
      topic: getSubjectFirstTopic(
        activeGrade.includes('8.') ? 'İnkılap' : 'Sosyal',
        'Birlikte Yaşamak'
      ),
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      node: <Globe className="w-5 h-5" />,
    },
    {
      hint: 'İngilizce',
      title: 'İngilizce',
      topic: getSubjectFirstTopic('İngilizce', 'School Life & Education'),
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
      node: <Languages className="w-5 h-5" />,
    },
    {
      hint: 'Din',
      title: 'Din Kültürü ve A.B.',
      topic: getSubjectFirstTopic('Din', 'Melek ve Ahiret İnancı'),
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA]',
      node: <BookOpenCheck className="w-5 h-5" />,
    },
  ];

  const aiCards = [
    {
      tab: 'solver' as AppTab,
      title: 'Fotoğraflı Soru Çözücü',
      subtitle: 'Sorunun fotoğrafını yükle, adım adım çözüm al',
      icon: Camera,
      orbCls: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
      hoverCls: 'hover:border-[#0B69E3]/55 dark:hover:border-[#82BFFF]/55',
    },
    {
      tab: 'resourceLesson' as AppTab,
      title: 'Kaynaktan Ders Öğren',
      subtitle: 'PDF veya ders notunu bölümlü anlatıma çevir',
      icon: FileUp,
      orbCls: 'bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767]',
      hoverCls: 'hover:border-[#5E5699]/55 dark:hover:border-[#C9BFFF]/55',
    },
    {
      tab: 'trialReport' as AppTab,
      title: 'Deneme Raporu',
      subtitle: 'Netlerini gir, kişisel koçluk raporu oluştur',
      icon: ClipboardList,
      orbCls: 'bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60]',
      hoverCls: 'hover:border-[#435E91]/55 dark:hover:border-[#ADC6FF]/55',
    },
  ];

  const quickTools: Array<{
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    orbCls: string;
    onClick: () => void;
  }> = [
    {
      label: 'Hata Kutusu',
      subtitle: 'Yanlışlarını tekrar et',
      icon: AlertCircle,
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50]',
      onClick: () => onNavigate('mistakes'),
    },
    {
      label: 'Soru & Net Takibi',
      subtitle: 'Günlük gelişim grafiği',
      icon: Target,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#A8C7FA]',
      onClick: () => onNavigate('tracker'),
    },
    {
      label: 'Sınav Notları',
      subtitle: 'Ortalama & yazılı takvimi',
      icon: CalendarClock,
      orbCls: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50]',
      onClick: () => onNavigate('exams'),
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
      label: 'Bilgi Düellosu',
      subtitle: 'Arkadaşınla soru yarışı',
      icon: Swords,
      orbCls: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF]',
      onClick: () => (onOpenDuel ? onOpenDuel() : onNavigate('games')),
    },
    {
      label: 'Robi Notes',
      subtitle: 'El yazısı & not defteri',
      icon: NotebookPen,
      orbCls: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#0B69E3] dark:text-[#82BFFF]',
      onClick: () => onNavigate('notes'),
    },
    {
      label: 'Öğretmen Panosu',
      subtitle: 'Ödev & ders paylaşımları',
      icon: BookOpenCheck,
      orbCls: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
      onClick: () => onNavigate('teacher'),
    },
  ];

  const miniCardLabels: Record<HomeMiniCardId, string> = {
    pomodoro: 'Pomodoro',
    streak: 'okulGO Streak',
    homework: 'Ödevler',
    league: 'Haftalık Lig',
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-6 sm:space-y-7">
      {/* 1. Compact Welcome Hero */}
      <section
        aria-label="Robi Karşılama"
        className={`relative z-20 rounded-[28px] px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          isNewYearMode
            ? 'bg-[#E5DEFF] dark:bg-[#2F2A56]'
            : 'soft-glass-gradient bg-gradient-to-br from-white/64 via-[#E6F2FF]/46 to-[#C2DFFF]/44 dark:from-[#163160]/58 dark:via-[#10244A]/46 dark:to-[#0A1935]/50 border border-white/85 dark:border-[#82BFFF]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.94),0_8px_22px_-10px_rgba(11,105,227,0.14)]'
        }`}
      >
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => (onOpenAvatarStudio ? onOpenAvatarStudio() : onNavigate('robi'))}
            title="Robi Avatarını Özelleştir"
            className="shrink-0 cursor-pointer transition-transform hover:scale-105 rounded-full"
          >
            <M3ScallopedIcon
              sizeClass="w-13 h-13 sm:w-16 sm:h-16"
              polyClass="rounded-full"
              outerClass="bg-[#D3E3FD] dark:bg-[#0842A0]"
              innerClass="bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]"
            >
              <RobiMascotIcon useUserAvatar={false} className="w-8 h-9 sm:w-9 sm:h-10 mt-1" />
            </M3ScallopedIcon>
          </button>

          <div className="min-w-0 space-y-1">
            <div className="text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF]">
              {activeGrade}
            </div>
            <h1 className="text-lg sm:text-[23px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight tracking-tight text-balance">
              {isNewYearMode
                ? `Mutlu Yıllar${greetingName ? ` ${greetingName}` : ''}, hazır mıyız?`
                : `Merhaba${greetingName ? ` ${greetingName}` : ''}, bugün ne çalışıyoruz?`}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          {onToggleNewYearMode && (
            <button
              type="button"
              onClick={onToggleNewYearMode}
              aria-pressed={isNewYearMode}
              className={`h-10 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                isNewYearMode
                  ? 'bg-[#C4EED0] hover:bg-[#B0E4BF] dark:bg-[#0F5223] text-[#072711] dark:text-[#C4EED0]'
                  : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF] hover:border-[#0B69E3]/45'
              }`}
            >
              <Snowflake className="w-3.5 h-3.5 text-[#B3261E] dark:text-[#FFB4AB]" />
              <span>{isNewYearMode ? 'Yılbaşı Açık' : 'Yılbaşı'}</span>
            </button>
          )}
          <M3SplitButton
            className="shrink-0"
            variant={isNewYearMode ? 'tertiary' : 'primary'}
            label="Robi'ye Sor"
            icon={<Sparkles className="w-3.5 h-3.5" />}
            onPrimaryClick={() => (onOpenRobiChat ? onOpenRobiChat() : onNavigate('robi'))}
            menuLabel="Robi AI araçları menüsü"
            menuItems={[
              {
                id: 'split-solver',
                label: 'Fotoğraflı Soru Çözücü',
                description: `${activeGrade} düzeyinde adım adım çözüm`,
                icon: <Camera className="w-4 h-4" />,
                onSelect: () => onNavigate('solver'),
              },
              {
                id: 'split-resource',
                label: 'Kaynaktan Ders Öğren',
                description: 'PDF ve nottan konu anlatımı',
                icon: <FileUp className="w-4 h-4" />,
                onSelect: () => onNavigate('resourceLesson'),
              },
              {
                id: 'split-trial',
                label: 'Deneme Raporu',
                description: 'AI net & gelişim analizi',
                icon: <ClipboardList className="w-4 h-4" />,
                onSelect: () => onNavigate('trialReport'),
              },
              {
                id: 'split-avatar',
                label: 'Avatar Stüdyosu',
                description: 'Robi görünümünü özelleştir',
                icon: <Palette className="w-4 h-4" />,
                onSelect: () => (onOpenAvatarStudio ? onOpenAvatarStudio() : onNavigate('robi')),
              },
            ]}
          />
        </div>
      </section>

      {/* 2. Single Unified 4-Card Summary Strip (no duplicate stats card!) */}
      <section aria-label="Bugünkü Özet" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-sm sm:text-[15px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
            Bugünkü Özet
          </h2>
          <button
            type="button"
            onClick={() => setEditingMiniCards((prev) => !prev)}
            className={`px-3 py-1 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              editingMiniCards
                ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                : 'hyper-capsule-glass text-[#415572] dark:text-[#B4C8E6] hover:text-[#0F1E36] dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>{editingMiniCards ? 'Tamam' : 'Düzenle'}</span>
          </button>
        </div>

        {editingMiniCards && (
          <div className="soft-glass-card border rounded-[24px] p-3.5 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {ALL_MINI_CARD_IDS.map((cardId) => {
                const isPinned = pinnedMiniCards.includes(cardId);
                const idx = pinnedMiniCards.indexOf(cardId);
                return (
                  <div
                    key={cardId}
                    className="px-3 py-1.5 rounded-full hyper-capsule-glass flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMiniCardPin(cardId)}
                      className="min-h-[34px] flex items-center gap-2 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          isPinned
                            ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                            : 'bg-white/60 dark:bg-white/15 border border-white/60 dark:border-white/15 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span>{miniCardLabels[cardId]}</span>
                    </button>
                    {isPinned && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveMiniCard(cardId, -1)}
                          aria-label={`${miniCardLabels[cardId]} yukarı taşı`}
                          className="w-7 h-7 rounded-full hyper-capsule-glass disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pinnedMiniCards.length - 1}
                          onClick={() => moveMiniCard(cardId, 1)}
                          aria-label={`${miniCardLabels[cardId]} aşağı taşı`}
                          className="w-7 h-7 rounded-full hyper-capsule-glass disabled:opacity-35 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {pinnedMiniCards.map((cardId) => {
            if (cardId === 'pomodoro') {
              return (
                <button
                  key="pomodoro"
                  type="button"
                  onClick={() => onNavigate('pomodoro')}
                  className="min-h-[96px] rounded-[24px] soft-glass-card border hover:border-[#0B69E3]/50 p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-bold text-[#415572] dark:text-[#B4C8E6]">
                      Pomodoro
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#0F1E36] dark:text-white tabular-nums leading-tight">
                      {user?.pomodoroCount || 0} Oturum
                    </div>
                    <div className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5 tabular-nums">
                      {formatStudyDuration(totalStudyMinutes)} toplam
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
                  className="min-h-[96px] rounded-[24px] soft-glass-card border hover:border-[#7D5700]/45 p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-bold text-[#6B4A00] dark:text-[#F4BF50]">
                      okulGO Streak
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50] flex items-center justify-center shrink-0">
                      <Flame className="w-4 h-4 fill-current" />
                    </span>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#0F1E36] dark:text-white tabular-nums leading-tight">
                      {effectiveStreak.currentStreak} Gün
                    </div>
                    <div className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5 tabular-nums">
                      En uzun: {effectiveStreak.longestStreak} gün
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
                  className="min-h-[96px] rounded-[24px] soft-glass-card border hover:border-[#5E5699]/45 p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-bold text-[#415572] dark:text-[#B4C8E6]">
                      Ödevler
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#E5DEFF] dark:bg-[#463E7F] text-[#5E5699] dark:text-[#C9BFFF] flex items-center justify-center shrink-0">
                      <BookOpenCheck className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#0F1E36] dark:text-white tabular-nums leading-tight">
                      {pendingHomeworksCount} Bekleyen
                    </div>
                    <div className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5">
                      {pendingHomeworksCount > 0 ? 'Ödevleri aç' : 'Hepsi güncel'}
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <button
                key="league"
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="min-h-[96px] rounded-[24px] soft-glass-card border hover:border-[#435E91]/50 p-3.5 sm:p-4 flex flex-col justify-between gap-2 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xs font-bold text-[#415572] dark:text-[#B4C8E6]">
                    Haftalık Lig
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[#D8E2FF] dark:bg-[#2B4678] text-[#435E91] dark:text-[#ADC6FF] flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </span>
                </div>
                <div>
                  <div className="hyper-num text-xl sm:text-2xl font-extrabold text-[#0F1E36] dark:text-white tabular-nums leading-tight">
                    {myScore} P
                  </div>
                  <div className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] mt-0.5 truncate">
                    {myLeague.shortName} · Sıralamayı gör
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Core Workspace: Primary Actions + 6 Maarif Subjects */}
      <section aria-label="Dersler ve Çalışma Alanı" className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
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

        {/* Clean Uniform 2x3 Subject Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {subjects.map((subj) => (
            <button
              key={subj.title}
              type="button"
              onClick={() => handleOpenSubjectCard(subj.hint)}
              className="rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 px-4 py-3 flex items-center gap-3 text-left cursor-pointer group transition-colors min-w-0"
            >
              <span
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border border-white/55 dark:border-white/15 ${subj.orbCls}`}
              >
                {subj.node}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight truncate">
                  {subj.title}
                </span>
                <span className="block text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug truncate mt-0.5">
                  {subj.topic}
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#415572] dark:text-[#B4C8E6] group-hover:text-[#0B69E3] dark:group-hover:text-[#82BFFF] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>

        {/* Primary 4-Action Capsule Strip (replaces giant duplicate Control Center cards) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('creator')}
            className="h-12 px-4 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/50 text-[#0F1E36] dark:text-[#EAF2FF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Rocket className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF] shrink-0" />
            <span>Program Oluştur</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('view')}
            className="h-12 px-4 rounded-full bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A] border border-white/45 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_16px_-6px_rgba(11,105,227,0.34)] whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>
              {hasSchedule && savedCount > 0 ? `Programım (${savedCount})` : 'Programım'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => (user ? onNavigate('games') : onOpenAuth?.())}
            className="h-12 px-4 rounded-full hyper-capsule-glass hover:border-[#5E5699]/50 text-[#0F1E36] dark:text-[#EAF2FF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Gamepad2 className="w-4 h-4 text-[#5E5699] dark:text-[#C9BFFF] shrink-0" />
            <span>
              {user && userGradeGames.length > 0
                ? `Oyunlar (${userGradeGames.length})`
                : 'Oyun Merkezi'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="h-12 px-4 rounded-full hyper-capsule-glass hover:border-[#435E91]/50 text-[#0F1E36] dark:text-[#EAF2FF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4 text-[#435E91] dark:text-[#ADC6FF] shrink-0" />
            <span>Dosyalar</span>
          </button>
        </div>
      </section>

      {/* Mobile & Tablet Inline Daily Quests (< xl only — desktop shows RightProgressSidebar) */}
      <section aria-label="Günlük Görevler" className="xl:hidden soft-glass-card border rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50] flex items-center justify-center shrink-0">
              <ListTodo className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight">
                Günlük Görevler ({completedQuestsCount}/{todayQuests.length})
              </h2>
              <p className="text-[11px] font-medium text-[#415572] dark:text-[#B4C8E6] truncate">
                {dailyResetLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(pendingHomeworksCount > 0 ? 'teacher' : 'view')}
            className="px-3 py-1.5 rounded-full hyper-capsule-glass text-[11px] font-bold text-[#0B69E3] dark:text-[#82BFFF] whitespace-nowrap cursor-pointer"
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
      </section>

      {/* 4. AI Stüdyosu & Hızlı Araçlar (replaces 8 overlapping showcase banners!) */}
      <section aria-label="AI Stüdyosu ve Hızlı Araçlar" className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
            AI Stüdyosu ve Araçlar
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('robi')}
            className="text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Robi&apos;yi Aç</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3 Equal AI Spotlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
          {aiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className={`rounded-[24px] soft-glass-card border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer group transition-colors ${card.hoverCls}`}
              >
                <div className="flex items-center justify-between gap-3 w-full">
                  <span
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border border-white/50 dark:border-white/15 ${card.orbCls}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="w-8 h-8 rounded-full hyper-capsule-glass text-[#415572] dark:text-[#B4C8E6] group-hover:text-[#0B69E3] dark:group-hover:text-[#82BFFF] flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h3 className="text-[14.5px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-[11.5px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Uniform 4×2 Capsule Glass Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                onClick={tool.onClick}
                className="px-4 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-left flex items-center gap-3 cursor-pointer transition-colors min-w-0"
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

      {/* 5. Progress, Streak & Class League (single home for each!) */}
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

      <DailyStreakCard
        user={user}
        onUserUpdated={onUserUpdated}
        onNavigate={onNavigate}
        onShareAchievement={onShareAchievement}
        externalStreakRefresh={streakRefreshTick}
      />

      <ClassLeagueCard
        user={user}
        variant="home"
        onOpenAuth={onOpenAuth}
        onOpenSubscription={onOpenSubscription}
        onOpenLeaderboard={() => onNavigate('leaderboard')}
        onOpenProfile={onOpenProfile}
      />

      {/* Compact Bottom PDF & Utility Capsule Strip */}
      <section
        aria-label="Hızlı PDF ve Yardımcı Bağlantılar"
        className="soft-glass-card border rounded-[26px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTemplateFromBanner}
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF]" />
            <span>PDF Şablonu</span>
          </button>
          <button
            type="button"
            onClick={handleOptikFormDownload}
            disabled={exportingOptik}
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF]" />
            <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Optik'}</span>
          </button>
          <button
            type="button"
            onClick={handleDeneme20Download}
            disabled={exportingDeneme20}
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#5E5699]/45 text-xs font-bold text-[#0F1E36] dark:text-[#EAF2FF] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#5E5699] dark:text-[#C9BFFF]" />
            <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Optik'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('recap')}
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#0B69E3] dark:text-[#82BFFF] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#415572] dark:text-[#B4C8E6] hover:text-[#0F1E36] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
            className="px-3.5 py-2 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-xs font-bold text-[#415572] dark:text-[#B4C8E6] hover:text-[#0F1E36] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Hakkımızda</span>
          </button>
        </div>
      </section>
    </div>
  );
};
