import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Check, Trophy, ArrowRight, Share2 } from 'lucide-react';
import { AISchedule, LeaderboardEntry, User } from '../types';
import type { AppTab } from './HomePage';
import {
  applyStreakCheckInToUser,
  buildCurrentWeekStreakDays,
  getEffectiveStreakState,
  getLocalDateKey,
  loadLocalStreak,
  recordLocalStreakDay,
} from '../utils/streakStorage';
import {
  getTodayTurkishDayName,
  loadCompletedTasksMap,
  loadWeeklyStudyLog,
} from '../utils/studyProgress';
import { getAuthToken, refreshStoredAuth } from '../utils/authStorage';
import { subscribeToLiveUsersUpdates } from '../utils/liveUsersSync';
import { syncUserProfileToFirestore } from '../firebase';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';
import { fetchLeaderboardFromFirestore } from '../services/firestoreSocial';
import { getUserEffectiveLeagueState } from '../utils/weeklyLeague';
import { RobiUserAvatar } from './RobiMascotIcon';
import { M3WavyCircularProgress, M3WavyLinearProgress, M3ScallopedIcon } from './M3Expressive';
import {
  canViewUncensoredLeagueNames,
  maskPersonName,
  maskUsername,
} from '../utils/maskSensitive';
import {
  DAILY_QUESTS_UPDATED_EVENT,
  DailyQuestProgressState,
  getDailyQuestsForToday,
  getTimeUntilDailyResetLabel,
  loadDailyQuestProgress,
} from '../utils/dailyQuests';

interface RightProgressSidebarProps {
  user: User | null;
  currentSchedule: AISchedule | null;
  onNavigate: (tab: AppTab) => void;
  onUserUpdated?: (user: User) => void;
  streakRefreshTick?: number;
  onStreakTouch?: () => void;
  variant?: 'sidebar' | 'inline';
}

const AVATAR_GRADIENTS = [
  'bg-[#0B57D0]',
  'bg-[#435E91]',
  'bg-[#5E5699]',
  'bg-[#0842A0]',
];

function formatShortDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Öğrenci';
  if (parts.length === 1) return parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${parts[0]} ${lastInitial}.`;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Ö';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export const RightProgressSidebar: React.FC<RightProgressSidebarProps> = ({
  user,
  currentSchedule,
  onNavigate,
  onUserUpdated,
  streakRefreshTick = 0,
  onStreakTouch,
  variant = 'sidebar',
}) => {
  const [checkingIn, setCheckingIn] = useState(false);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [leadersLoaded, setLeadersLoaded] = useState(false);
  const [dailyQuestProgress, setDailyQuestProgress] = useState<DailyQuestProgressState>(() =>
    loadDailyQuestProgress(user?.id)
  );
  const [dailyResetLabel, setDailyResetLabel] = useState<string>(() =>
    getTimeUntilDailyResetLabel()
  );

  useEffect(() => {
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
  }, [user?.id]);

  const todayQuests = useMemo(
    () => getDailyQuestsForToday(dailyQuestProgress),
    [dailyQuestProgress]
  );

  const todayKey = getLocalDateKey();
  const localStreak = useMemo(() => loadLocalStreak(), [streakRefreshTick]);
  const effective = getEffectiveStreakState(user, localStreak, todayKey);
  const weekDays = buildCurrentWeekStreakDays(effective.streakDates, effective.frozenDates, todayKey);
  const weeklyCompletedCount = weekDays.filter((d) => d.completed || d.frozen).length;
  const isCompletedToday =
    effective.lastActiveDate === todayKey || effective.frozenDates.includes(todayKey);

  useEffect(() => {
    let active = true;
    const loadLeadersPreview = () => {
      fetchLeaderboardFromFirestore()
        .then((list) => {
          if (!active) return;
          setLeaders(list.slice(0, 3));
        })
        .catch(() => {
          // Keep clean fallback state when offline
        })
        .finally(() => {
          if (active) setLeadersLoaded(true);
        });
    };

    loadLeadersPreview();
    const unsubscribeLive = subscribeToLiveUsersUpdates(loadLeadersPreview);
    return () => {
      active = false;
      unsubscribeLive();
    };
  }, [user?.id, user?.weeklyLeagueScore, user?.leagueWeekKey, user?.pomodoroCount, user?.gamesPlayedCount, user?.testsCompletedCount]);

  // Compute today's goal completion % from real study minutes, question logs, schedule tasks & streak
  const goalPercent = useMemo(() => {
    const todayName = getTodayTurkishDayName();
    const studyLog = loadWeeklyStudyLog();
    const studiedMinutes = Number(studyLog[todayName] || 0);

    const todayPlanDay = currentSchedule?.weeklyDays?.find((d) =>
      d.dayName.toLowerCase().includes(todayName.toLowerCase())
    );
    const plannedMinutes = (todayPlanDay?.timeSlots || []).reduce(
      (sum, slot) => sum + (Number(slot.durationMinutes) || 0),
      0
    );
    const targetMinutes = Math.max(45, plannedMinutes || 60);
    const minuteScore = Math.min(1, studiedMinutes / targetMinutes) * 55;

    let todayQuestions = 0;
    try {
      const qRaw = localStorage.getItem(`okulgo_question_logs_v1_${user?.id || 'guest'}`);
      if (qRaw) {
        const logs = JSON.parse(qRaw) as Array<{ dateKey?: string; date?: string; solvedCount?: number }>;
        if (Array.isArray(logs)) {
          todayQuestions = logs.reduce((acc, item) => {
            const entryDate = item?.dateKey || item?.date;
            if (!entryDate || entryDate === todayKey) {
              return acc + (Number(item?.solvedCount) || 0);
            }
            return acc;
          }, 0);
        }
      }
    } catch {
      // ignore storage errors
    }
    const questionScore = Math.min(1, todayQuestions / 30) * 25;

    const completedMap = loadCompletedTasksMap();
    const completedTodayTasks = Object.keys(completedMap).filter(
      (k) => completedMap[k] && k.toLowerCase().includes(todayName.toLowerCase())
    ).length;
    const taskScore = Math.min(1, completedTodayTasks / Math.max(1, todayPlanDay?.timeSlots?.length || 2)) * 20;

    const streakBase = isCompletedToday ? 30 : 0;
    const raw = Math.round(Math.min(100, Math.max(streakBase, minuteScore + questionScore + taskScore + (isCompletedToday ? 20 : 0))));
    return raw;
  }, [user?.id, currentSchedule, isCompletedToday, todayKey, streakRefreshTick]);

  const handleCheckInToday = async () => {
    if (checkingIn || isCompletedToday) return;
    setCheckingIn(true);
    try {
      const updatedLocal = recordLocalStreakDay(todayKey);
      let nextCount = updatedLocal.currentStreak;
      onStreakTouch?.();
      if (user) {
        const updatedUser = applyStreakCheckInToUser(user, todayKey);
        nextCount = Math.max(nextCount, updatedUser.currentStreak || 1);
        refreshStoredAuth(getAuthToken() || undefined, updatedUser);
        onUserUpdated?.(updatedUser);
        await syncUserProfileToFirestore(updatedUser);
      }
      triggerOkulGoStreakShareModal({ streakCount: nextCount, isNewCheckIn: true });
    } finally {
      setCheckingIn(false);
    }
  };

  const previewRows = useMemo(() => {
    const canSeeRealNames = canViewUncensoredLeagueNames(user);
    if (leaders.length > 0) {
      return leaders.map((entry, idx) => {
        const isMe = Boolean(user && entry.id === user.id);
        const canReveal = canSeeRealNames || isMe;
        const displayName = canReveal
          ? formatShortDisplayName(entry.name)
          : maskPersonName(entry.name);
        const username = entry.username
          ? canReveal
            ? entry.username
            : maskUsername(entry.username).replace(/^@/, '')
          : undefined;
        return {
          id: entry.id,
          rank: idx + 1,
          displayName,
          username,
          avatarConfig: entry.avatarConfig,
          initials: canReveal ? getInitials(entry.name) : '*',
          score: entry.totalScore,
          isMe,
          gradient: AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
        };
      });
    }

    if (user) {
      const score = getUserEffectiveLeagueState(user).weeklyScore;
      return [
        {
          id: user.id,
          rank: 1,
          displayName: formatShortDisplayName(user.name),
          username: user.username,
          avatarConfig: user.avatarConfig,
          initials: getInitials(user.name),
          score,
          isMe: true,
          gradient: AVATAR_GRADIENTS[0],
        },
      ];
    }

    return [];
  }, [leaders, user]);

  const containerClass =
    variant === 'sidebar'
      ? 'w-full p-3 rounded-[28px] hyper-glass border space-y-2.5'
      : 'w-full p-3.5 sm:p-4 rounded-[28px] soft-glass-card border space-y-2.5';

  const cardClass =
    'rounded-[22px] soft-glass-card border p-3 sm:p-3.5';

  return (
    <aside aria-label="İlerleme Paneli" className={containerClass}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[16px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] tracking-tight">
          İlerleme Paneli
        </h2>
      </div>

      {/* Card 1: Streak + Daily Goal Ring */}
      <div className={`${cardClass} space-y-4`}>
        {/* Streak Header */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <M3ScallopedIcon
              sizeClass="w-12 h-12"
              polyClass="rounded-full"
              outerClass={
                isCompletedToday
                  ? 'bg-[#FFDEAA] dark:bg-[#5E4200]'
                  : 'bg-[#D3E3FD] dark:bg-[#0842A0]'
              }
              innerClass={
                isCompletedToday
                  ? 'bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]'
                  : 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]'
              }
            >
              <Flame className={`w-5 h-5 ${isCompletedToday ? 'fill-current' : ''}`} />
            </M3ScallopedIcon>

            <div className="min-w-0 leading-tight">
              <div className="text-[11px] font-bold text-[#6B4A00] dark:text-[#F4BF50] truncate">
                okulGO Streak
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                Bu Hafta: {weeklyCompletedCount}/7
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight tabular-nums">
              {effective.currentStreak} Günlük Streak
            </div>

            {isCompletedToday ? (
              <div className="space-y-2 pt-0.5">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#44474F] dark:text-[#C4C6D0]">
                  <Check className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA] stroke-[2.5] shrink-0" />
                  <span>Bugünkü hedefin güvende</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerOkulGoStreakShareModal({
                      streakCount: Math.max(1, effective.currentStreak),
                      isNewCheckIn: false,
                    })
                  }
                  className="w-full py-1.5 px-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#FFDEAA] dark:text-[#062E6F]" />
                  <span>Streak’i Paylaş</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCheckInToday}
                disabled={checkingIn}
                className="mt-1 w-full py-1.5 px-3 rounded-full bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Flame className="w-3.5 h-3.5 fill-current text-[#7D5700] dark:text-[#F4BF50]" />
                <span>{checkingIn ? 'Kaydediliyor...' : 'Bugünü İşaretle'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Hairline Divider */}
        <div className="border-t border-slate-200 dark:border-[#26354E]" />

        {/* M3 Expressive Wavy Circular Daily Goal Ring */}
        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          title="Soru & Net Takibi ile günlük hedefini artır"
          className="w-full flex flex-col items-center justify-center py-2 group cursor-pointer focus:outline-none rounded-[24px] hover:bg-white/60 dark:hover:bg-white/5 transition-colors"
        >
          <M3WavyCircularProgress
            percent={goalPercent}
            sizeClass="w-[144px] h-[144px]"
            activeColor={goalPercent >= 75 ? '#5E5699' : '#0B57D0'}
            strokeWidth={10}
            waves={12}
            amplitude={4.2}
          >
            <div className="flex flex-col items-center justify-center text-center px-2">
              <span className="text-[10.5px] font-bold text-[#44474F] dark:text-[#C4C6D0]">
                Günün Hedefi
              </span>
              <span className="hyper-num text-[32px] font-extrabold text-[#191C22] dark:text-[#E1E2EA] leading-none my-0.5 tabular-nums tracking-tight">
                {goalPercent}%
              </span>
              <span className={`text-[10.5px] font-extrabold ${goalPercent >= 75 ? 'text-[#463E7F] dark:text-[#C9BFFF]' : 'text-[#0842A0] dark:text-[#A8C7FA]'}`}>
                Tamamlandı
              </span>
            </div>
          </M3WavyCircularProgress>
        </button>
      </div>

      {/* Card 2: Ligler Önizlemesi */}
      <div className={`${cardClass} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-extrabold tracking-wider text-[#44474F] dark:text-[#C4C6D0] uppercase">
            HAFTALIK LİG:
          </span>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="text-[11px] font-bold text-[#0B57D0] dark:text-[#A8C7FA] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>Tümü</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {!leadersLoaded ? (
          <div className="space-y-2 py-1">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-9 rounded-full soft-glass-sub"
              />
            ))}
          </div>
        ) : previewRows.length > 0 ? (
          <div className="space-y-1.5">
            {previewRows.map((entry) => {
              const rankColor =
                entry.rank === 1
                  ? 'text-[#7D5700] dark:text-[#F4BF50]'
                  : entry.rank === 2
                  ? 'text-[#44474F] dark:text-[#E1E2EA]'
                  : 'text-[#5E5699] dark:text-[#C9BFFF]';

              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-full text-left transition-colors cursor-pointer ${
                    entry.isMe
                      ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
                      : 'hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-5 text-[15px] font-extrabold tabular-nums shrink-0 ${rankColor}`}>
                      {entry.rank}.
                    </span>
                    <RobiUserAvatar avatarConfig={entry.avatarConfig} sizeClass="w-8 h-8" />
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-[#191C22] dark:text-[#E1E2EA] truncate block leading-tight">
                        {entry.displayName}
                      </span>
                      {entry.username && (
                        <span className="text-[10px] font-bold text-[#0B57D0] dark:text-[#A8C7FA] truncate block leading-tight">
                          @{entry.username}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#44474F] dark:text-[#C4C6D0] tabular-nums shrink-0">
                    {entry.score}p
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="w-full px-3.5 py-2.5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-[#FFDEAA] dark:bg-[#5E4200] text-[#7D5700] dark:text-[#F4BF50] flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#191C22] dark:text-[#E1E2EA] truncate">
                okulGO Liglerine Katıl
              </div>
              <div className="text-[10.5px] font-medium text-[#44474F] dark:text-[#C4C6D0] truncate">
                Pomodoro &amp; oyunlarla 1. ol!
              </div>
            </div>
          </button>
        )}
      </div>

      {/* Card 3: Günlük Görevler (Her gün 00:00'da yenilenir) */}
      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="text-[10.5px] font-extrabold tracking-wider text-[#44474F] dark:text-[#C4C6D0] uppercase">
            GÜNLÜK GÖREVLER ({todayQuests.filter((q) => q.completed).length}/{todayQuests.length})
          </span>
          <span className="text-[10px] font-bold text-[#0B57D0] dark:text-[#A8C7FA] whitespace-nowrap">
            00:00 Yenileme
          </span>
        </div>

        <div className="space-y-2.5">
          {todayQuests.map((q) => {
            const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onNavigate(q.actionTab)}
                className="w-full text-left space-y-1.5 p-2.5 rounded-[20px] soft-glass-sub hover:border-[#0B69E3]/45 cursor-pointer group transition-colors"
              >
                <div className="flex items-start justify-between gap-2 text-[11px] font-bold">
                  <span
                    className={`leading-tight line-clamp-2 min-w-0 transition-colors ${
                      q.completed
                        ? 'text-[#0842A0] dark:text-[#A8C7FA] line-through'
                        : 'text-[#191C22] dark:text-[#E1E2EA] group-hover:text-[#0B57D0] dark:group-hover:text-[#A8C7FA]'
                    }`}
                  >
                    {q.title}
                  </span>
                  <span className="text-[10px] text-[#44474F] dark:text-[#C4C6D0] tabular-nums shrink-0 mt-0.5">
                    {q.current}/{q.target}
                  </span>
                </div>
                <M3WavyLinearProgress
                  percent={pct}
                  completed={q.completed}
                  activeColor={
                    q.completed
                      ? '#435E91'
                      : q.metric === 'pomodoros'
                      ? '#0B57D0'
                      : q.metric === 'stars'
                      ? '#7D5700'
                      : '#5E5699'
                  }
                />
              </button>
            );
          })}
        </div>

        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          {dailyResetLabel}
        </div>
      </div>
    </aside>
  );
};
