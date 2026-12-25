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
import { RobiUserAvatar } from './RobiMascotIcon';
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
  'bg-sky-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-violet-600',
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
  }, [user?.id, user?.pomodoroCount, user?.gamesPlayedCount, user?.testsCompletedCount]);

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

  // SVG Radial Gauge calculations
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.max(0, Math.min(100, goalPercent)) / 100) * circumference;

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
      const score =
        (user.pomodoroCount || 0) * 30 +
        (user.testsCompletedCount || 0) * 25 +
        (user.gamesPlayedCount || 0) * 20;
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
      ? 'w-full p-4 rounded-[30px] hyper-glass space-y-4'
      : 'w-full p-4 sm:p-5 rounded-[30px] soft-glass-card space-y-4';

  const cardClass =
    'rounded-[24px] soft-glass-sub border p-4 shadow-sm';

  return (
    <aside aria-label="İlerleme Paneli" className={containerClass}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[19px] font-extrabold text-slate-900 dark:text-white tracking-tight">
          İlerleme Paneli
        </h2>
      </div>

      {/* Card 1: Streak + Daily Goal Ring */}
      <div className={`${cardClass} space-y-4`}>
        {/* Streak Header */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                isCompletedToday
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'bg-orange-100 dark:bg-[#2E1E12] text-orange-500 border border-orange-300 dark:border-orange-500'
              }`}
            >
              <Flame className={`w-5 h-5 ${isCompletedToday ? 'fill-current' : ''}`} />
            </div>

            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-extrabold text-orange-600 dark:text-orange-400 uppercase tracking-wide truncate">
                okulGO Streak
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                Bu Hafta: {weeklyCompletedCount}/7
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[22px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-none tabular-nums">
              {effective.currentStreak} Günlük Streak
            </div>

            {isCompletedToday ? (
              <div className="space-y-2 pt-0.5">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                  <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5] shrink-0" />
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
                  className="w-full py-1.5 px-3 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Streak’i Paylaş</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCheckInToday}
                disabled={checkingIn}
                className="mt-1 w-full py-1.5 px-3 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 transition-colors shadow-sm"
              >
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span>{checkingIn ? 'Kaydediliyor...' : 'Bugünü İşaretle'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Hairline Divider */}
        <div className="border-t border-slate-200 dark:border-[#26354E]" />

        {/* Circular Daily Goal Ring */}
        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          title="Soru & Net Takibi ile günlük hedefini artır"
          className="w-full flex flex-col items-center justify-center py-1 group cursor-pointer focus:outline-none rounded-2xl hover:bg-sky-50/70 dark:hover:bg-white/10 transition-colors"
        >
          <div className="relative w-[138px] h-[138px] flex items-center justify-center">
            <svg
              viewBox="0 0 136 136"
              className="w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-sky-100 dark:stroke-slate-800"
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ stroke: 'var(--hyper-blue)' }}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Günün Hedefi
              </span>
              <span className="text-[30px] font-extrabold text-slate-900 dark:text-white leading-none my-0.5 tabular-nums tracking-tight">
                {goalPercent}%
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tamamlandı
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Card 2: Ligler Önizlemesi */}
      <div className={`${cardClass} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-extrabold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
            LİGLER ÖNİZLEMESİ:
          </span>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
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
                className="h-9 rounded-2xl bg-slate-100 dark:bg-[#1D2A42] animate-pulse"
              />
            ))}
          </div>
        ) : previewRows.length > 0 ? (
          <div className="space-y-1.5">
            {previewRows.map((entry) => {
              const rankColor =
                entry.rank === 1
                  ? 'text-amber-500'
                  : entry.rank === 2
                  ? 'text-slate-500 dark:text-slate-200'
                  : 'text-orange-500 dark:text-orange-400';

              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className={`w-full flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-2xl text-left transition-colors cursor-pointer ${
                    entry.isMe
                      ? 'bg-sky-100/75 dark:bg-sky-500/20 border border-sky-300/80 dark:border-sky-400/30'
                      : 'hover:bg-white/60 dark:hover:bg-white/10 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-5 text-[15px] font-extrabold tabular-nums shrink-0 ${rankColor}`}>
                      {entry.rank}.
                    </span>
                    <RobiUserAvatar avatarConfig={entry.avatarConfig} sizeClass="w-8 h-8" />
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate block leading-tight">
                        {entry.displayName}
                      </span>
                      {entry.username && (
                        <span className="text-[10px] font-bold text-[#0D84FF] dark:text-sky-400 truncate block leading-tight">
                          @{entry.username}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 tabular-nums shrink-0">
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
            className="w-full p-3 rounded-2xl soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] flex items-center gap-2.5 text-left cursor-pointer transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-[#2B2010] text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                okulGO Liglerine Katıl
              </div>
              <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Pomodoro &amp; oyunlarla 1. ol!
              </div>
            </div>
          </button>
        )}
      </div>

      {/* Card 3: Günlük Görevler (Her gün 00:00'da yenilenir) */}
      <div className={`${cardClass} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-extrabold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
            GÜNLÜK GÖREVLER ({todayQuests.filter((q) => q.completed).length}/{todayQuests.length})
          </span>
          <span className="text-[10px] font-bold text-[#0D84FF] dark:text-sky-400">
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
                className="w-full text-left space-y-1 cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span
                    className={`truncate transition-colors ${
                      q.completed
                        ? 'text-emerald-600 dark:text-emerald-400 line-through'
                        : 'text-slate-800 dark:text-slate-100 group-hover:text-[#0D84FF]'
                    }`}
                  >
                    {q.title}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {q.current}/{q.target}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1D2A42] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      q.completed ? 'bg-emerald-500' : 'bg-[#0D84FF]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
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
