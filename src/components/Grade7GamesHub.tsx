import React, { useState, useEffect, useMemo } from 'react';
import {
  Gamepad2,
  Star,
  Play,
  Calculator,
  Atom,
  BookOpen,
  Compass,
  Languages,
  Sparkles,
  Lock,
  UserPlus,
  ShieldCheck,
  ClipboardCheck,
  AlertCircle,
  Clock,
  Download,
  Swords,
  Dumbbell,
  BookOpenCheck,
  Trophy,
  Zap,
  Flame,
  ArrowLeft,
} from 'lucide-react';
import {
  SUBJECT_STYLES,
  MaarifSubjectName,
  MaarifTopicGame,
} from '../data/grade7GamesData';
import {
  getGamesForGrade,
  MaarifGradeKey,
  normalizeGradeKey,
  getGamesProgressStorageKey,
} from '../data/maarifGamesRegistry';
import {
  getTestsForGrade,
  getTestsProgressStorageKey,
  MaarifTest,
  TestProgressRecord,
} from '../data/maarifTestsRegistry';
import {
  addOrUpdateMistake,
  loadMistakes,
  loadPhotoMistakes,
  MistakeEntry,
  NewMistakeInput,
  PHOTO_MISTAKES_UPDATED_EVENT,
  saveMistakes,
  syncGameMistakesWithCloud,
  upsertGameMistakeToCloud,
  deleteGameMistakeFromCloud,
} from '../utils/mistakeBox';
import { User } from '../types';
import { refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';
import { GamePlayArena, GameProgressRecord } from './GamePlayArena';
import { TestPlayArena } from './TestPlayArena';
import { MistakeBoxPanel } from './MistakeBoxPanel';
import { DuelArenaPanel } from './DuelArenaPanel';
import { MascotGoalGamePanel } from './MascotGoalGamePanel';
import { MascotVolleyballGamePanel } from './MascotVolleyballGamePanel';
import { HyperIconTile } from './HyperWidgets';
import { exportOpticalFormToPDF, exportDenemeOpticalForm20ToPDF } from '../utils/pdfExport';
import { AppTab } from './HomePage';
import { RobiMascotIcon } from './RobiMascotIcon';
import { LeagueShieldIcon } from '../data/leagues';
import {
  addWeeklyLeaguePointsToUser,
  formatLeagueCountdown,
  getUserEffectiveLeagueState,
} from '../utils/weeklyLeague';
import {
  DAILY_QUESTS_UPDATED_EVENT,
  DailyQuestProgressState,
  getDailyQuestsForToday,
  getTimeUntilDailyResetLabel,
  loadDailyQuestProgress,
  recordDailyGameCompleted,
  recordDailyTestCompleted,
} from '../utils/dailyQuests';

function SubjectIcon({ subject, className }: { subject: MaarifSubjectName; className?: string }) {
  switch (subject) {
    case 'Matematik':
      return <Calculator className={className} />;
    case 'Fen Bilimleri':
      return <Atom className={className} />;
    case 'Türkçe':
      return <BookOpen className={className} />;
    case 'Sosyal Bilgiler':
    case 'T.C. İnkılap Tarihi':
      return <Compass className={className} />;
    case 'İngilizce':
      return <Languages className={className} />;
    case 'Din Kültürü ve A.B.':
      return <Sparkles className={className} />;
  }
}

interface MaarifGamesHubProps {
  user: User | null;
  onOpenAuth: () => void;
  onChangeGrade?: (grade: MaarifGradeKey) => Promise<boolean> | void;
  changingGrade?: boolean;
  initialGameId?: string | null;
  onClearInitialGameId?: () => void;
  initialMode?: 'games' | 'tests' | 'mistakes' | 'duel' | null;
  onClearInitialMode?: () => void;
  onUserUpdated?: (user: User) => void;
  onStreakTouch?: () => void;
  onNavigate?: (tab: AppTab) => void;
}

const HUB_GRADES: MaarifGradeKey[] = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];

const UNIT_BANNER_PALETTE = [
  { bg: 'bg-[#0D84FF]', border: 'border-[#006EE6]', ring: '#0D84FF', ringBorder: '#006EE6' },
  { bg: 'bg-[#0B57D0]', border: 'border-indigo-700', ring: '#4F46E5', ringBorder: '#4338CA' },
  { bg: 'bg-[#0B57D0]', border: 'border-violet-700', ring: '#7C3AED', ringBorder: '#6D28D9' },
  { bg: 'bg-orange-600', border: 'border-orange-700', ring: '#EA580C', ringBorder: '#C2410C' },
];

export const Grade7GamesHub: React.FC<MaarifGamesHubProps> = ({
  user,
  onOpenAuth,
  onChangeGrade,
  changingGrade = false,
  initialGameId,
  onClearInitialGameId,
  initialMode,
  onClearInitialMode,
  onUserUpdated,
  onStreakTouch,
  onNavigate,
}) => {
  const userGrade = user ? normalizeGradeKey(user.grade) : null;
  const gradeGames = useMemo(
    () => (userGrade ? getGamesForGrade(userGrade) : []),
    [userGrade]
  );
  const gradeTests = useMemo(
    () => (userGrade ? getTestsForGrade(userGrade) : []),
    [userGrade]
  );

  const storageKey = getGamesProgressStorageKey(user?.id);
  const testStorageKey = getTestsProgressStorageKey(user?.id);

  const [hubMode, setHubMode] = useState<'games' | 'tests' | 'mistakes' | 'duel' | 'goal_league' | 'volleyball_league'>('games');
  const [selectedSubject, setSelectedSubject] = useState<'Tümü' | MaarifSubjectName>('Tümü');
  const [testSubjectFilter, setTestSubjectFilter] = useState<'Tümü' | 'Karma Deneme' | MaarifSubjectName>('Tümü');
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, GameProgressRecord>>({});
  const [testProgressMap, setTestProgressMap] = useState<Record<string, TestProgressRecord>>({});
  const [mistakes, setMistakes] = useState<MistakeEntry[]>([]);
  const [photoMistakesCount, setPhotoMistakesCount] = useState(0);
  const [exportingOptik, setExportingOptik] = useState(false);
  const [exportingDeneme20, setExportingDeneme20] = useState(false);
  const [dailyQuestProgress, setDailyQuestProgress] = useState<DailyQuestProgressState>(() =>
    loadDailyQuestProgress(user?.id)
  );
  const [dailyResetLabel, setDailyResetLabel] = useState<string>(() =>
    getTimeUntilDailyResetLabel()
  );

  useEffect(() => {
    const syncPhotoCount = () => {
      if (!userGrade) {
        setPhotoMistakesCount(0);
        return;
      }
      setPhotoMistakesCount(loadPhotoMistakes(user?.id, userGrade).length);
    };
    syncPhotoCount();
    window.addEventListener(PHOTO_MISTAKES_UPDATED_EVENT, syncPhotoCount);
    return () => window.removeEventListener(PHOTO_MISTAKES_UPDATED_EVENT, syncPhotoCount);
  }, [user?.id, userGrade]);

  useEffect(() => {
    setDailyQuestProgress(loadDailyQuestProgress(user?.id));
    setDailyResetLabel(getTimeUntilDailyResetLabel());

    const syncDaily = () => {
      setDailyQuestProgress(loadDailyQuestProgress(user?.id));
      setDailyResetLabel(getTimeUntilDailyResetLabel());
    };
    window.addEventListener(DAILY_QUESTS_UPDATED_EVENT, syncDaily);
    const intervalId = window.setInterval(syncDaily, 30000);
    return () => {
      window.removeEventListener(DAILY_QUESTS_UPDATED_EVENT, syncDaily);
      window.clearInterval(intervalId);
    };
  }, [user?.id]);

  const handleDownloadOpticalForm = async () => {
    if (exportingOptik) return;
    setExportingOptik(true);
    try {
      await exportOpticalFormToPDF({
        studentName: user?.name,
        grade: userGrade || undefined,
      });
    } finally {
      setExportingOptik(false);
    }
  };

  const handleDownloadDeneme20Optical = async () => {
    if (exportingDeneme20) return;
    setExportingDeneme20(true);
    try {
      await exportDenemeOpticalForm20ToPDF({
        studentName: user?.name,
        grade: userGrade || undefined,
      });
    } finally {
      setExportingDeneme20(false);
    }
  };

  // Load progress & mistakes scoped to the logged-in user and their grade
  useEffect(() => {
    if (!user || !userGrade) {
      setProgressMap({});
      setTestProgressMap({});
      setMistakes([]);
      setActiveGameId(null);
      setActiveTestId(null);
      setSelectedSubject('Tümü');
      return;
    }

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setProgressMap(JSON.parse(raw));
      } else if (userGrade === '7. Sınıf') {
        const legacy = localStorage.getItem('okulgo_grade7_games_progress_v1');
        setProgressMap(legacy ? JSON.parse(legacy) : {});
      } else {
        setProgressMap({});
      }
    } catch {
      setProgressMap({});
    }

    try {
      const rawTests = localStorage.getItem(testStorageKey);
      setTestProgressMap(rawTests ? JSON.parse(rawTests) : {});
    } catch {
      setTestProgressMap({});
    }

    setMistakes(loadMistakes(user.id, userGrade));
    setSelectedSubject('Tümü');
    setTestSubjectFilter('Tümü');

    let active = true;
    syncGameMistakesWithCloud(user.id, userGrade).then((items) => {
      if (active) setMistakes(items);
    });
    return () => {
      active = false;
    };
  }, [user, storageKey, testStorageKey, userGrade]);

  // Honor initialGameId ONLY if logged in and the game belongs to the user's grade
  useEffect(() => {
    if (!user || !initialGameId) return;
    const belongsToGrade = gradeGames.some((g) => g.id === initialGameId);
    if (belongsToGrade) {
      setHubMode('games');
      setActiveTestId(null);
      setActiveGameId(initialGameId);
    }
    onClearInitialGameId?.();
  }, [user, initialGameId, gradeGames, onClearInitialGameId]);

  useEffect(() => {
    if (initialMode) {
      setHubMode(initialMode);
      setActiveGameId(null);
      setActiveTestId(null);
      onClearInitialMode?.();
    }
  }, [initialMode, onClearInitialMode]);

  const handleSaveProgress = async (gameId: string, stars: number, score: number) => {
    if (!user) return;
    const updatedUser: User = addWeeklyLeaguePointsToUser(
      {
        ...user,
        gamesPlayedCount: (user.gamesPlayedCount || 0) + 1,
      },
      20
    );
    refreshStoredAuth(undefined, updatedUser);
    onUserUpdated?.(updatedUser);
    void syncUserProfileToFirestore(updatedUser);

    setDailyQuestProgress(recordDailyGameCompleted(user.id, stars, 20));

    setProgressMap((prev) => {
      const existing = prev[gameId];
      const next: Record<string, GameProgressRecord> = {
        ...prev,
        [gameId]: {
          stars: Math.max(existing?.stars || 0, stars),
          bestScore: Math.max(existing?.bestScore || 0, score),
          completedCount: (existing?.completedCount || 0) + 1,
        },
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota issues
      }
      return next;
    });
  };

  const handleSaveTestProgress = async (
    testId: string,
    percent: number,
    score: number,
    correctCount: number,
    totalCount: number
  ) => {
    if (!user) return;
    const updatedUser: User = addWeeklyLeaguePointsToUser(
      {
        ...user,
        testsCompletedCount: (user.testsCompletedCount || 0) + 1,
      },
      25
    );
    refreshStoredAuth(undefined, updatedUser);
    onUserUpdated?.(updatedUser);
    void syncUserProfileToFirestore(updatedUser);

    setDailyQuestProgress(recordDailyTestCompleted(user.id, 25));

    setTestProgressMap((prev) => {
      const existing = prev[testId];
      const next: Record<string, TestProgressRecord> = {
        ...prev,
        [testId]: {
          bestPercent: Math.max(existing?.bestPercent || 0, percent),
          bestScore: Math.max(existing?.bestScore || 0, score),
          completedCount: (existing?.completedCount || 0) + 1,
          lastCorrect: correctCount,
          lastTotal: totalCount,
        },
      };
      try {
        localStorage.setItem(testStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota issues
      }
      return next;
    });
  };

  const handleRecordMistake = (input: NewMistakeInput) => {
    if (!user || !userGrade) return;
    setMistakes((prev) => {
      const next = addOrUpdateMistake(prev, input);
      saveMistakes(user.id, userGrade, next);
      if (next[0]) void upsertGameMistakeToCloud(next[0]);
      return next;
    });
  };

  const handleResolveMistake = (mistakeId: string) => {
    if (!user || !userGrade) return;
    setMistakes((prev) => {
      const next = prev.filter((m) => m.id !== mistakeId);
      saveMistakes(user.id, userGrade, next);
      return next;
    });
    void deleteGameMistakeFromCloud(mistakeId);
  };

  const handleRepeatWrongMistake = (entry: MistakeEntry) => {
    handleRecordMistake({
      itemKey: entry.itemKey,
      grade: entry.grade,
      subject: entry.subject,
      topicName: entry.topicName,
      sourceType: entry.sourceType,
      sourceTitle: entry.sourceTitle,
      prompt: entry.prompt,
      options: entry.options,
      correctIndex: entry.correctIndex,
      userWrongAnswer: entry.userWrongAnswer,
      explanation: entry.explanation,
      visualChallenge: entry.visualChallenge,
    });
  };

  const handleClearMistakes = () => {
    if (!user || !userGrade) return;
    const toDelete = mistakes;
    setMistakes([]);
    saveMistakes(user.id, userGrade, []);
    toDelete.forEach((m) => {
      void deleteGameMistakeFromCloud(m.id);
    });
  };

  // Registration / Login Gate when guest
  if (!user || !userGrade) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[30px] soft-glass-card text-[#0D1B2A] dark:text-white p-7 sm:p-10 text-center space-y-6">
          <div className="relative inline-flex items-center justify-center mx-auto">
            <HyperIconTile
              shape="squircle"
              bgClass="bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060]"
              sizeClass="w-24 h-24"
            >
              <RobiMascotIcon
                useUserAvatar={false}
                className="w-16 h-18 robi-float"
              />
            </HyperIconTile>
            <span className="-bottom-1 -right-1 absolute w-9 h-9 rounded-full bg-[#0D84FF] text-white flex items-center justify-center border-2 border-white dark:border-[#151F32] shadow-sm">
              <Lock className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-xs font-bold text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Kayıtlı Öğrencilere Özel Bölüm</span>
            </div>
            <h1 className="hyper-title text-2xl sm:text-4xl font-bold text-[#0D1B2A] dark:text-white">
              Maarif Oyun, Test ve Hata Merkezi
            </h1>
            <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed font-medium">
              5, 6, 7 ve 8. Sınıf Türkiye Yüzyılı Maarif Modeli konularının tamamı için hazırlanan özel oyunlar, testler ve hata kutusu yalnızca kayıtlı öğrencilerimize açıktır. Kayıt olurken seçtiğin sınıfa ait içerikler otomatik tanımlanır.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto">
            <div className="p-4 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D1B2A] dark:text-white space-y-1">
              <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 block">Sınıfına Özel</span>
              <p className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                Örneğin 5. sınıf seçtiğinde sadece 5. sınıf Maarif oyunlarını görürsün.
              </p>
            </div>
            <div className="p-4 rounded-3xl bg-indigo-50 dark:bg-[#1E1F3A] border border-indigo-200 dark:border-indigo-700 text-[#0D1B2A] dark:text-white space-y-1">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">Her Konuya Ayrı Oyun</span>
              <p className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                Matematik, Fen, Türkçe, Sosyal/İnkılap, İngilizce ve Din Kültürü konularının tamamı.
              </p>
            </div>
            <div className="p-4 rounded-3xl bg-orange-50 dark:bg-[#2E1E12] border border-orange-200 dark:border-orange-700 text-[#0D1B2A] dark:text-white space-y-1">
              <span className="text-xs font-bold text-orange-600 dark:text-orange-400 block">Yıldız & Hata Kutusu</span>
              <p className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                Yanlış sorular Hata Kutusuna eklenir, yıldızların İlerleme Paneline yansır.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-7 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer shadow-none transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>okulGO Plus&apos;lı Ol!</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadOpticalForm}
              disabled={exportingOptik}
              className="px-5 py-3 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-[#1D2A42] dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060] font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Test Optiği (PDF)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadDeneme20Optical}
              disabled={exportingDeneme20}
              className="px-5 py-3 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Deneme Optiği (PDF)'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Strictly match activeGame inside the student's OWN grade games only
  const activeGame = activeGameId
    ? gradeGames.find((g) => g.id === activeGameId) || null
    : null;

  if (activeGame) {
    const idx = gradeGames.findIndex((g) => g.id === activeGame.id);
    const nextGame = idx >= 0 && idx + 1 < gradeGames.length ? gradeGames[idx + 1] : null;

    return (
      <GamePlayArena
        game={activeGame}
        gradeLabel={userGrade}
        studentName={user.name}
        savedProgress={progressMap[activeGame.id]}
        onSaveProgress={handleSaveProgress}
        onRecordMistake={handleRecordMistake}
        onOpenMistakeBox={() => {
          setActiveGameId(null);
          setActiveTestId(null);
          setHubMode('mistakes');
        }}
        onBackToHub={() => setActiveGameId(null)}
        hasNextGame={Boolean(nextGame)}
        onNextGame={() => nextGame && setActiveGameId(nextGame.id)}
      />
    );
  }

  // Strictly match activeTest inside the student's OWN grade tests only
  const activeTest = activeTestId
    ? gradeTests.find((t) => t.id === activeTestId) || null
    : null;

  if (activeTest) {
    return (
      <TestPlayArena
        test={activeTest}
        gradeLabel={userGrade}
        savedProgress={testProgressMap[activeTest.id]}
        onSaveProgress={handleSaveTestProgress}
        onRecordMistake={handleRecordMistake}
        onBackToTests={() => setActiveTestId(null)}
        onOpenMistakeBox={() => {
          setActiveTestId(null);
          setHubMode('mistakes');
        }}
      />
    );
  }

  // Derive distinct subjects dynamically for THIS grade only
  const gradeSubjects: MaarifSubjectName[] = [];
  gradeGames.forEach((g) => {
    if (!gradeSubjects.includes(g.subject)) {
      gradeSubjects.push(g.subject);
    }
  });

  const subjectTabs: Array<'Tümü' | MaarifSubjectName> = ['Tümü', ...gradeSubjects];

  const completedGamesCount = gradeGames.filter((g) => Boolean(progressMap[g.id])).length;
  const totalStars = gradeGames.reduce((sum, g) => sum + (progressMap[g.id]?.stars || 0), 0);

  const subjectsToRender: MaarifSubjectName[] =
    selectedSubject === 'Tümü' || !gradeSubjects.includes(selectedSubject)
      ? gradeSubjects
      : [selectedSubject];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7">
      {/* Hero Surface */}
      <div className="rounded-[30px] soft-glass-card text-[#0D1B2A] dark:text-white p-4 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 relative overflow-hidden">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 relative z-10">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060]"
            sizeClass="w-14 h-14 sm:w-20 sm:h-20 shrink-0"
          >
            <RobiMascotIcon
              useUserAvatar={false}
              className="w-10 h-12 sm:w-14 sm:h-16 robi-float"
            />
          </HyperIconTile>
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400">
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span>{userGrade} · Türkiye Yüzyılı Maarif Modeli</span>
            </div>
            <h1 className="hyper-title text-xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white">
              {userGrade} Maarif Oyun, Test ve Hata Kutusu
            </h1>
            <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] font-medium max-w-xl">
              Hoş geldin {user.name.split(' ')[0]}! Seçili sınıfına ({userGrade}) ait {gradeGames.length} Konu Oyunu, {gradeTests.length} Konu Testi ve yanlışlarını tekrar edebileceğin akıllı Hata Kutusu burada.
            </p>
            {onChangeGrade && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                <span className="text-[11px] text-[#5A6D88] dark:text-[#9FB0CC] mr-1 font-bold">Sınıf Değiştir:</span>
                {HUB_GRADES.map((g) => {
                  const active = g === userGrade;
                  return (
                    <button
                      key={g}
                      type="button"
                      disabled={changingGrade || active}
                      onClick={() => {
                        setActiveGameId(null);
                        setActiveTestId(null);
                        onChangeGrade(g);
                      }}
                      className={`px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#0D84FF] text-white shadow-none'
                          : 'soft-glass-sub hover:bg-sky-100 dark:hover:bg-[#1D2A42] text-[#445369] dark:text-[#B4C8E6]'
                      }`}
                    >
                      {g.replace(' (LGS)', ' LGS')}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Tabular Progress Strip */}
        <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 soft-glass-sub rounded-3xl p-3.5 sm:p-4 shrink-0 text-center">
          <div>
            <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] uppercase block">Oyunlar</span>
            <span className="hyper-num text-lg sm:text-xl font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
              {completedGamesCount}/{gradeGames.length}
            </span>
          </div>
          <div className="border-x border-[#C4D1E6] dark:border-[#2D4060] px-3">
            <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] uppercase block">Yıldızlar</span>
            <span className="hyper-num text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums inline-flex items-center justify-center gap-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {totalStars}/{gradeGames.length * 3}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] uppercase block">Hata Kutusu</span>
            <span className="hyper-num text-lg sm:text-xl font-bold text-[#0D1B2A] dark:text-white tabular-nums inline-flex items-center justify-center gap-1">
              <AlertCircle className={`w-4 h-4 ${mistakes.length + photoMistakesCount > 0 ? 'text-rose-500' : 'text-[#0D84FF]'}`} />
              {mistakes.length + photoMistakesCount}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Hub Mode Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-2 soft-glass-card rounded-[26px]">
        <button
          type="button"
          onClick={() => setHubMode('games')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            hubMode === 'games'
              ? 'bg-[#0D84FF] text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <Gamepad2 className="w-4 h-4 shrink-0" />
          <span>Oyunlar ({gradeGames.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setHubMode('tests')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            hubMode === 'tests'
              ? 'bg-[#0B57D0] text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" />
          <span>Testler ({gradeTests.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setHubMode('goal_league')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            hubMode === 'goal_league'
              ? 'bg-emerald-600 text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
          <span>⚽ Gol Ligi</span>
        </button>

        <button
          type="button"
          onClick={() => setHubMode('volleyball_league')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            hubMode === 'volleyball_league'
              ? 'bg-blue-600 text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
          <span>🏐 Voleybol Ligi</span>
        </button>

        <button
          type="button"
          onClick={() => setHubMode('duel')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            hubMode === 'duel'
              ? 'bg-[#0B57D0] text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <Swords className="w-4 h-4 shrink-0" />
          <span>Bilgi Düellosu</span>
        </button>

        <button
          type="button"
          onClick={() => setHubMode('mistakes')}
          className={`px-3 sm:px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap col-span-2 sm:col-span-1 ${
            hubMode === 'mistakes'
              ? 'bg-orange-500 text-white shadow-none'
              : 'text-[#445369] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Hata Kutusu</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
              hubMode === 'mistakes'
                ? 'bg-orange-700 text-white'
                : mistakes.length + photoMistakesCount > 0
                ? 'bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300'
                : 'bg-[#E8F0FE] dark:bg-[#1D2A42] text-[#5A6D88] dark:text-[#9FB0CC]'
            }`}
          >
            {mistakes.length + photoMistakesCount}
          </span>
        </button>
      </div>

      {/* MODE 6: VOLLEYBALL LEAGUE */}
      {hubMode === 'volleyball_league' && (
        <MascotVolleyballGamePanel
          gradeLabel={userGrade}
          studentName={user.name}
          onBack={() => setHubMode('games')}
          onRecordMistake={handleRecordMistake}
          onSaveProgress={handleSaveProgress}
        />
      )}

      {/* MODE 5: GOAL LEAGUE */}
      {hubMode === 'goal_league' && (
        <MascotGoalGamePanel
          gradeLabel={userGrade}
          studentName={user.name}
          onBack={() => setHubMode('games')}
          onRecordMistake={handleRecordMistake}
          onSaveProgress={handleSaveProgress}
        />
      )}

      {/* MODE 4: DUEL ARENA */}
      {hubMode === 'duel' && (
        <DuelArenaPanel
          gradeLabel={userGrade}
          studentName={user.name}
          onStreakTouch={onStreakTouch}
        />
      )}

      {/* MODE 3: MISTAKE BOX */}
      {hubMode === 'mistakes' && (
        <MistakeBoxPanel
          userId={user.id}
          gradeLabel={userGrade}
          studentName={user.name}
          mistakes={mistakes}
          onResolveMistake={handleResolveMistake}
          onRepeatWrongMistake={handleRepeatWrongMistake}
          onClearAll={handleClearMistakes}
          onGoToGames={() => setHubMode('games')}
          onGoToTests={() => setHubMode('tests')}
          onStreakTouch={onStreakTouch}
        />
      )}

      {/* MODE 2: MAARIF TESTS */}
      {hubMode === 'tests' && (
        <div className="space-y-6">
          <div className="rounded-[28px] soft-glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#0D1B2A] dark:text-white">
            <div className="space-y-1">
              <h2 className="hyper-display text-lg sm:text-xl font-bold text-[#0D1B2A] dark:text-white">
                {userGrade} Maarif Konu &amp; Karma Deneme Testleri
              </h2>
              <p className="text-xs text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
                Her dersin konularını ölçen çoktan seçmeli testler ve karma deneme sınavı. Günlük çözdüğün testler için tek sayfa, test numaralı ve birbirinden bağımsız iki 15 soruluk (4 şık) optik formunu PDF olarak indirebilirsin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadOpticalForm}
                disabled={exportingOptik}
                className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 shadow-none transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingOptik ? 'Hazırlanıyor...' : '2×15 Test Optiği (PDF)'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadDeneme20Optical}
                disabled={exportingDeneme20}
                className="px-4 py-2.5 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-[#1D2A42] dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Deneme Optiği'}</span>
              </button>
              <span className="text-xs font-bold text-white bg-[#0B57D0] px-4 py-2 rounded-full tabular-nums shadow-none">
                {Object.keys(testProgressMap).filter((id) => gradeTests.some((t) => t.id === id)).length}/
                {gradeTests.length} Test Çözüldü
              </span>
            </div>
          </div>

          {/* Test Subject Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            {(() => {
              const testSubjects: Array<'Tümü' | 'Karma Deneme' | MaarifSubjectName> = ['Tümü'];
              gradeTests.forEach((t) => {
                if (!testSubjects.includes(t.subject)) {
                  testSubjects.push(t.subject);
                }
              });
              return testSubjects.map((subj) => {
                const isActive = testSubjectFilter === subj;
                const count =
                  subj === 'Tümü'
                    ? gradeTests.length
                    : gradeTests.filter((t) => t.subject === subj).length;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setTestSubjectFilter(subj)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0B57D0] border border-indigo-600 text-white shadow-none'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:border-[#0D84FF]'
                    }`}
                  >
                    {subj} ({count})
                  </button>
                );
              });
            })()}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gradeTests
              .filter((t) => testSubjectFilter === 'Tümü' || t.subject === testSubjectFilter)
              .map((test: MaarifTest) => {
              const tProg = testProgressMap[test.id];
              const isMixed = Boolean(test.isMixed);
              const style =
                test.subject !== 'Karma Deneme' ? SUBJECT_STYLES[test.subject] : null;

              return (
                <div
                  key={test.id}
                  className={`rounded-[28px] p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isMixed
                      ? 'bg-sky-50 dark:bg-[#1D2A42] border border-sky-300 dark:border-[#2D4060] shadow-none'
                      : 'soft-glass-card hover:border-[#0D84FF]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`px-3 py-1 rounded-full font-bold border shrink-0 ${
                            isMixed
                              ? 'bg-[#0D84FF] border-[#0D84FF] text-white'
                              : `${style?.bgLight || 'bg-sky-100 dark:bg-[#1D2A42]'} ${style?.textAccent || 'text-[#0D84FF] dark:text-sky-400'} ${style?.borderAccent || 'border-sky-200 dark:border-[#2D4060]'}`
                          }`}
                        >
                          {isMixed ? 'Karma Sınav' : test.subject}
                        </span>
                        {test.orderNumber && (
                          <span className="px-2.5 py-1 rounded-full font-bold bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums shrink-0">
                            {test.orderNumber}. {test.themeLabel?.includes('Ünite') ? 'Ünite' : 'Tema'}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums font-bold shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {test.questions.length} Soru · ~{test.estimatedMinutes} dk
                        </span>
                      </span>
                    </div>

                    <h3 className="hyper-display text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white leading-snug">
                      {test.title}
                    </h3>

                    <p className="text-xs text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed font-medium">
                      {test.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#C4D1E6] dark:border-[#26354E] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                      {tProg
                        ? `En iyi: %${tProg.bestPercent} (${tProg.bestScore} XP)`
                        : 'Henüz çözülmedi'}
                    </span>

                    <button
                      type="button"
                      onClick={() => setActiveTestId(test.id)}
                      className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-none transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{tProg ? 'Tekrar Çöz' : 'Testi Başlat'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 1: TOPIC LEARNING PATH (SOFT GLASS) */}
      {hubMode === 'games' && (() => {
        const leagueState = getUserEffectiveLeagueState(user);
        const leagueScore = leagueState.weeklyScore;
        const leagueTransition = leagueState.transition;
        const leagueCountdown = formatLeagueCountdown();

        const todayQuests = getDailyQuestsForToday(dailyQuestProgress);
        const completedTodayQuestCount = todayQuests.filter((q) => q.completed).length;

        // Identify first uncompleted game across currently visible subjects
        let firstUncompletedGameId: string | null = null;
        for (const s of subjectsToRender) {
          const found = gradeGames.find((g) => g.subject === s && !progressMap[g.id]);
          if (found) {
            firstUncompletedGameId = found.id;
            break;
          }
        }
        if (!firstUncompletedGameId) {
          const fallback = gradeGames.find((g) => subjectsToRender.includes(g.subject));
          firstUncompletedGameId = fallback?.id || null;
        }

        return (
          <div className="space-y-6">
            {/* Subject Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              {subjectTabs.map((subj) => {
                const isActive = selectedSubject === subj;
                const count =
                  subj === 'Tümü'
                    ? gradeGames.length
                    : gradeGames.filter((g) => g.subject === subj).length;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0D84FF] border border-[#0D84FF] text-white shadow-none'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:border-[#0D84FF]'
                    }`}
                  >
                    {subj} ({count})
                  </button>
                );
              })}
            </div>

            {/* Two-Column Soft Glass Layout: 8 cols Learning Path + 4 cols Sticky Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* LEFT 8 COLS: Units & Topic Paths */}
              <div className="lg:col-span-8 space-y-9">
                {subjectsToRender.map((subj) => {
                  const games = gradeGames.filter((g) => g.subject === subj);
                  const style = SUBJECT_STYLES[subj];
                  const subjectCompleted = games.filter((g) => Boolean(progressMap[g.id])).length;
                  const matchingTest = gradeTests.find((t) => t.subject === subj) || null;

                  const topicGroups: Array<{ topicName: string; items: MaarifTopicGame[] }> = [];
                  const topicMap = new Map<string, MaarifTopicGame[]>();
                  games.forEach((g) => {
                    if (!topicMap.has(g.topicName)) {
                      const arr: MaarifTopicGame[] = [];
                      topicMap.set(g.topicName, arr);
                      topicGroups.push({ topicName: g.topicName, items: arr });
                    }
                    topicMap.get(g.topicName)!.push(g);
                  });

                  return (
                    <section key={subj} className="space-y-6">
                      {/* Subject Divider */}
                      <div className="flex items-center justify-between border-b border-[#C4D1E6] dark:border-[#26354E] pb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-11 h-11 rounded-2xl border ${style.bgLight} ${style.textAccent} ${style.borderAccent} flex items-center justify-center`}>
                            <SubjectIcon subject={subj} className="w-5 h-5" />
                          </div>
                          <div>
                            <h2 className="hyper-display text-lg sm:text-xl font-bold text-[#0D1B2A] dark:text-white">
                              {subj}
                            </h2>
                            <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
                              {userGrade} · {topicGroups.length} Konu · {games.length} Oyun
                            </span>
                          </div>
                        </div>

                        <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 bg-sky-100 dark:bg-[#1D2A42] px-3.5 py-1 rounded-full border border-sky-200 dark:border-[#2D4060] tabular-nums">
                          {subjectCompleted}/{games.length} Tamamlandı
                        </span>
                      </div>

                      {/* Topic Units */}
                      <div className="space-y-8">
                        {topicGroups.map((group, topicIdx) => {
                          const topicDone = group.items.filter((g) => Boolean(progressMap[g.id])).length;
                          const palette = UNIT_BANNER_PALETTE[topicIdx % UNIT_BANNER_PALETTE.length];

                          const renderGameNode = (game: MaarifTopicGame, gameIdx: number, gridPosClass: string) => {
                            const prog = progressMap[game.id];
                            const isCurrentActive = game.id === firstUncompletedGameId;
                            const isCompleted = Boolean(prog);

                            const NodeIcon =
                              gameIdx === 0 ? Dumbbell : gameIdx === 1 ? BookOpen : Trophy;

                            return (
                              <div
                                key={game.id}
                                className={`${gridPosClass} relative flex flex-col items-center text-center w-full max-w-[140px]`}
                              >
                                {isCurrentActive && (
                                  <div className="mb-2">
                                    <span className="inline-block px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 text-[11px] font-bold tracking-wider uppercase">
                                      Başlat
                                    </span>
                                  </div>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setActiveGameId(game.id)}
                                  title={`${game.gameTitle} (${game.mechanicLabel})`}
                                  className={`w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] rounded-3xl border shadow-none transition-all flex items-center justify-center cursor-pointer relative ${
                                    isCurrentActive
                                      ? 'bg-[#0D84FF] hover:bg-[#006EE6] border-sky-300 dark:border-sky-400 text-white ring-4 ring-sky-200 dark:ring-[#1D2A42]'
                                      : isCompleted
                                      ? 'bg-amber-400 hover:bg-amber-500 border-amber-300 text-amber-950'
                                      : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#5A6D88] dark:text-[#B4C8E6]'
                                  }`}
                                >
                                  <NodeIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                                </button>

                                {isCompleted && (
                                  <div className="flex items-center justify-center gap-0.5 mt-1.5">
                                    {[1, 2, 3].map((n) => (
                                      <Star
                                        key={n}
                                        className={`w-3.5 h-3.5 ${
                                          prog && n <= prog.stars
                                            ? 'fill-amber-400 text-amber-500'
                                            : 'text-slate-300 dark:text-slate-700'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setActiveGameId(game.id)}
                                  className="mt-1.5 text-[11px] sm:text-xs font-bold text-[#0D1B2A] dark:text-white hover:text-[#0D84FF] dark:hover:text-sky-400 leading-tight line-clamp-2 cursor-pointer transition-colors"
                                >
                                  {game.gameTitle}
                                </button>
                                <span className="text-[10px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] mt-0.5">
                                  {game.mechanicLabel}
                                </span>
                              </div>
                            );
                          };

                          return (
                            <div key={group.topicName} className="space-y-4">
                              {/* Soft Glass Topic Unit Header Banner */}
                              <div
                                className={`${palette.bg} border ${palette.border} shadow-none rounded-[28px] text-white px-5 py-4 flex items-center justify-between gap-4`}
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-100">
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    <span>
                                      Konu {topicIdx + 1} · {subj}
                                    </span>
                                  </div>
                                  <h3 className="text-base sm:text-xl font-bold tracking-tight truncate">
                                    {group.topicName}
                                  </h3>
                                </div>

                                <div className="px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-white text-xs font-bold tabular-nums shrink-0">
                                  {topicDone}/{group.items.length} Tamamlandı
                                </div>
                              </div>

                              {/* Interactive Step Path Card with Central Robi Mascot */}
                              <div className="soft-glass-card rounded-[30px] py-6 px-4 sm:px-8">
                                <div className="max-w-[440px] mx-auto grid grid-cols-3 gap-y-5 gap-x-3 sm:gap-x-6 items-center justify-items-center">
                                  {/* Top Center: Game 1 */}
                                  {group.items[0] &&
                                    renderGameNode(group.items[0], 0, 'col-start-2 row-start-1')}

                                  {/* Middle Left: Game 2 */}
                                  {group.items[1] &&
                                    renderGameNode(group.items[1], 1, 'col-start-1 row-start-2')}

                                  {/* Exact Center: Robi Mascot */}
                                  <div className="col-start-2 row-start-2 flex flex-col items-center justify-center py-2">
                                    <div className="relative flex flex-col items-center">
                                      <RobiMascotIcon className="w-20 h-22 sm:w-24 sm:h-26 robi-float relative z-10" />
                                    </div>
                                  </div>

                                  {/* Middle Right: Game 3 */}
                                  {group.items[2] &&
                                    renderGameNode(group.items[2], 2, 'col-start-3 row-start-2')}

                                  {/* Bottom Center: Konu Testi / Pekiştirme Bonus Node */}
                                  <div className="col-start-2 row-start-3 flex flex-col items-center text-center w-full max-w-[140px]">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const topicExactTest = gradeTests.find(
                                          (t) =>
                                            t.subject === subj &&
                                            t.questions.some((q) => q.topicName === group.topicName)
                                        );
                                        const chosen = topicExactTest || matchingTest;
                                        if (chosen) {
                                          setActiveTestId(chosen.id);
                                        } else {
                                          setHubMode('tests');
                                        }
                                      }}
                                      title={`${group.topicName} Testini Çöz`}
                                      className="w-[70px] h-[70px] rounded-3xl border border-sky-400 bg-[#0D84FF] hover:bg-[#006EE6] text-white flex items-center justify-center shadow-none transition-colors cursor-pointer"
                                    >
                                      <BookOpenCheck className="w-7 h-7" />
                                    </button>
                                    <span className="mt-1.5 text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                                      Konu Testi
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* RIGHT 4 COLS: Sticky Ligler Card + Günlük Görevler Card */}
              <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                {/* LİGLER Card */}
                <div className="soft-glass-card rounded-[28px] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
                    <span>HAFTALIK LİG</span>
                    <span className="text-[10.5px] font-bold normal-case tracking-normal text-[#0D84FF] dark:text-sky-300 tabular-nums">
                      {leagueCountdown} kaldı
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-lg font-bold text-[#0D1B2A] dark:text-white">
                        {leagueTransition.currentTier.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] font-medium leading-snug">
                        {leagueTransition.status === 'promote'
                          ? `Hafta sonu ${leagueTransition.targetTier.name}'ne geçeceksin!`
                          : leagueTransition.status === 'demote'
                          ? `${leagueTransition.currentTier.shortName} korumak için ${leagueTransition.pointsToStay} P daha topla.`
                          : leagueTransition.nextPromotionTier
                          ? `Hafta sonu ${leagueTransition.nextPromotionTier.shortName} için ${leagueTransition.pointsToPromote} P kaldı.`
                          : 'Obsidyen Ligi korunuyor!'}
                      </p>
                    </div>
                    <LeagueShieldIcon tier={leagueTransition.currentTier.id} className="w-16 h-16 shrink-0" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                      <span>Bu hafta: {leagueScore} P</span>
                      <span>
                        {leagueTransition.nextPromotionTier
                          ? `Hedef: ${leagueTransition.nextPromotionTier.minScore}`
                          : `Koruma: ${leagueTransition.currentTier.minScore}`}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${leagueTransition.currentTier.progressBarClass}`}
                        style={{ width: `${leagueTransition.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate?.('leaderboard')}
                    className="w-full py-2.5 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-400 font-bold text-xs tracking-wider uppercase cursor-pointer transition-colors"
                  >
                    LİGLERE GİT
                  </button>
                </div>

                {/* Günlük Görevler Card */}
                <div className="soft-glass-card rounded-[28px] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#0D1B2A] dark:text-white">
                        Günlük Görevler ({completedTodayQuestCount}/{todayQuests.length})
                      </h3>
                      <p className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC]">
                        Her gün 00:00&apos;da yenilenir · {dailyResetLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHubMode('tests')}
                      className="text-xs font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer shrink-0"
                    >
                      TESTLERE GİT
                    </button>
                  </div>

                  <div className="space-y-4">
                    {todayQuests.map((quest) => {
                      const pct = Math.min(100, Math.round((quest.current / Math.max(1, quest.target)) * 100));
                      const iconBox =
                        quest.metric === 'games'
                          ? 'bg-sky-100 dark:bg-[#1D2A42] border-sky-200 dark:border-[#2D4060]'
                          : quest.metric === 'pomodoros'
                          ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700'
                          : 'bg-amber-50 dark:bg-[#2B2010] border-amber-200 dark:border-amber-700';
                      const fillClass = quest.completed
                        ? 'bg-emerald-500'
                        : quest.metric === 'games'
                        ? 'bg-[#0D84FF]'
                        : 'bg-amber-400';

                      return (
                        <div key={quest.id} className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBox}`}>
                            {quest.metric === 'points' ? (
                              <Zap className="w-5 h-5 fill-amber-400 text-amber-500" />
                            ) : quest.metric === 'games' ? (
                              <Flame className="w-5 h-5 fill-[#0D84FF] text-[#0D84FF]" />
                            ) : quest.metric === 'pomodoros' ? (
                              <Clock className="w-5 h-5 text-emerald-500" />
                            ) : quest.metric === 'tests' ? (
                              <ClipboardCheck className="w-5 h-5 text-amber-500" />
                            ) : (
                              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="text-xs sm:text-sm font-bold text-[#0D1B2A] dark:text-white flex items-center justify-between gap-2">
                              <span className={quest.completed ? 'line-through opacity-75' : ''}>
                                {quest.title}
                              </span>
                            </div>
                            <div className="relative h-4 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] overflow-hidden flex items-center justify-center">
                              <div
                                className={`absolute left-0 top-0 bottom-0 rounded-full transition-all duration-500 ${fillClass}`}
                                style={{ width: `${pct}%` }}
                              />
                              <span className="relative z-10 text-[10px] font-bold text-[#16263D] dark:text-white tabular-nums">
                                {quest.current} / {quest.target}
                              </span>
                            </div>
                          </div>
                          <div
                            className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
                              quest.completed
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : 'bg-orange-50 dark:bg-[#2E1E12] border-orange-200 dark:border-orange-700 text-orange-500'
                            }`}
                          >
                            <Trophy className="w-4 h-4" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export const MaarifGamesHub = Grade7GamesHub;
