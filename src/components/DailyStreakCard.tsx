import React, { useMemo, useState } from 'react';
import {
  Flame,
  Check,
  Calendar,
  Clock,
  Gamepad2,
  Award,
  Snowflake,
  ShieldCheck,
  Trophy,
  Lock,
  Share2,
} from 'lucide-react';
import { AchievementBadge, User } from '../types';
import { AppTab } from './HomePage';
import {
  applyStreakCheckInToUser,
  applyStreakFreezeToUser,
  buildCurrentWeekStreakDays,
  computeAchievementBadges,
  DailyStreakState,
  getEffectiveStreakState,
  getLocalDateKey,
  loadLocalStreak,
  recordLocalStreakDay,
  useLocalStreakFreeze,
} from '../utils/streakStorage';
import { getAuthToken, refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';
import { M3ScallopedIcon } from './M3Expressive';

interface DailyStreakCardProps {
  user: User | null;
  onUserUpdated?: (user: User) => void;
  onNavigate: (tab: AppTab) => void;
  onShareAchievement?: (badge: AchievementBadge) => void;
  externalStreakRefresh?: number;
}

export const DailyStreakCard: React.FC<DailyStreakCardProps> = ({
  user,
  onUserUpdated,
  onNavigate,
  onShareAchievement,
  externalStreakRefresh = 0,
}) => {
  const [localState, setLocalState] = useState<DailyStreakState>(() => loadLocalStreak());
  const [checkingIn, setCheckingIn] = useState(false);
  const [freezing, setFreezing] = useState(false);
  const [freezeFeedback, setFreezeFeedback] = useState<string | null>(null);
  const [showAllBadges, setShowAllBadges] = useState(false);

  const todayKey = getLocalDateKey();
  const latestLocal = externalStreakRefresh >= 0 ? loadLocalStreak() : localState;
  const effective = getEffectiveStreakState(user, latestLocal, todayKey);
  const weekDays = buildCurrentWeekStreakDays(effective.streakDates, effective.frozenDates, todayKey);
  const isCompletedToday = effective.lastActiveDate === todayKey || effective.frozenDates.includes(todayKey);
  const weeklyCompletedCount = weekDays.filter((d) => d.completed || d.frozen).length;

  const { totalQuestionsSolved, opticalReportsCount } = useMemo(() => {
    let qSum = 0;
    let optCount = user?.opticalReportsCount || 0;
    try {
      const qRaw = localStorage.getItem(`okulgo_question_logs_v1_${user?.id || 'guest'}`);
      if (qRaw) {
        const logs = JSON.parse(qRaw) as Array<{ solvedCount?: number }>;
        if (Array.isArray(logs)) {
          qSum = logs.reduce((acc, item) => acc + (Number(item?.solvedCount) || 0), 0);
        }
      }
      const optRaw = localStorage.getItem(`okulgo_optical_reports_${user?.id || 'guest'}`);
      if (optRaw) {
        const reports = JSON.parse(optRaw);
        if (Array.isArray(reports)) {
          optCount = Math.max(optCount, reports.length);
        }
      }
    } catch {
      // ignore local storage read errors
    }
    return { totalQuestionsSolved: qSum, opticalReportsCount: optCount };
  }, [user?.id, user?.opticalReportsCount, externalStreakRefresh]);

  const badges = useMemo(
    () =>
      computeAchievementBadges({
        user,
        streak: effective,
        totalQuestionsSolved,
        opticalReportsCount,
      }),
    [user, effective, totalQuestionsSolved, opticalReportsCount]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const visibleBadges = showAllBadges ? badges : badges.slice(0, 4);

  const handleCheckInToday = async () => {
    if (checkingIn || isCompletedToday) return;
    setCheckingIn(true);
    setFreezeFeedback(null);
    try {
      const updatedLocal = recordLocalStreakDay(todayKey);
      setLocalState(updatedLocal);
      let nextCount = updatedLocal.currentStreak;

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

  const handleUseFreeze = async () => {
    if (freezing || effective.streakFreezes <= 0) return;
    setFreezing(true);
    setFreezeFeedback(null);
    try {
      if (user) {
        const { updatedUser, used, message } = applyStreakFreezeToUser(user, todayKey);
        if (used) {
          useLocalStreakFreeze(todayKey);
          setLocalState(loadLocalStreak());
          refreshStoredAuth(getAuthToken() || undefined, updatedUser);
          onUserUpdated?.(updatedUser);
          await syncUserProfileToFirestore(updatedUser);
        }
        setFreezeFeedback(message);
      } else {
        const updatedLocal = useLocalStreakFreeze(todayKey);
        setLocalState(updatedLocal);
        setFreezeFeedback('Buz Hakkı kullanıldı! Bugün/dün için serin güvenceye alındı.');
      }
    } finally {
      setFreezing(false);
    }
  };

  return (
    <section
      aria-label="okulGO Streak ve Başarım Rozetleri"
      className="rounded-[30px] soft-glass-card p-4 sm:p-6 space-y-4 sm:space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <M3ScallopedIcon
            sizeClass="w-14 h-14 sm:w-16 sm:h-16"
            polyClass="rounded-full"
            outerClass={isCompletedToday ? 'bg-[#FFE78F] dark:bg-[#4A3806]' : 'bg-[#DFEBFC] dark:bg-[#173B75]'}
            innerClass={isCompletedToday ? 'bg-[#B86E00] text-[#FFF4C2]' : 'bg-[#0D84FF] text-white'}
          >
            <Flame className={`w-6 h-6 sm:w-7 sm:h-7 ${isCompletedToday ? 'fill-[#FFE066]' : ''}`} />
          </M3ScallopedIcon>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span className="font-bold text-orange-500 uppercase tracking-wide">
                okulGO Streak
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">En Uzun: {effective.longestStreak} Gün</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Bu Hafta: {weeklyCompletedCount}/7</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                {effective.currentStreak} Günlük okulGO Streak
              </h2>
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                {isCompletedToday
                  ? 'Bugünkü hedefin güvende'
                  : 'Bugün giriş yaparak serini sürdür'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isCompletedToday ? (
            <>
              <div className="px-4 py-2 rounded-full bg-[#FFF2B8] dark:bg-[#3A2E07] text-[#5C4300] dark:text-[#FFE88A] text-[11.5px] sm:text-xs font-extrabold inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                <span>Bugün Tamamlandı</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerOkulGoStreakShareModal({
                    streakCount: Math.max(1, effective.currentStreak),
                    isNewCheckIn: false,
                  })
                }
                className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006FE6] text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[#FFE066]" />
                <span>Paylaş</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleCheckInToday}
              disabled={checkingIn}
              className="px-4 sm:px-5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006CE6] text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 transition-colors shadow-md"
            >
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
              <span>{checkingIn ? 'Kaydediliyor...' : 'Bugünü İşaretle'}</span>
            </button>
          )}

          {/* Buz Hakkı (Seri Koruma) Action */}
          <button
            type="button"
            onClick={handleUseFreeze}
            disabled={freezing || effective.streakFreezes <= 0}
            title="Bir gün giremediğinde serini korumak için Buz Hakkı kullan (Her 7 günde +1 hak)"
            className="px-3.5 sm:px-4 py-2 rounded-full bg-sky-100 dark:bg-[#1D2A42] hover:bg-sky-200 dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 tabular-nums transition-colors"
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>Buz: {effective.streakFreezes}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="px-3.5 sm:px-4 py-2 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Clock className="w-3.5 h-3.5 text-[#0D84FF]" />
            <span>Pomodoro</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="px-3.5 sm:px-4 py-2 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-[#0D84FF]" />
            <span>Oyun &amp; Test</span>
          </button>
        </div>
      </div>

      {freezeFeedback && (
        <div className="rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] px-4 py-2.5 text-xs font-bold text-[#0D84FF] dark:text-sky-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{freezeFeedback}</span>
        </div>
      )}

      {/* 7-Day Week Calendar Strip */}
      <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-7 gap-2 pt-3.5 sm:pt-4 border-t border-slate-200 dark:border-[#1F2A3E]">
        {weekDays.map((day) => {
          const stateText = day.completed
            ? 'Tamamlandı'
            : day.frozen
            ? 'Buzla Korundu'
            : day.isToday
            ? 'Bugün'
            : day.isFuture
            ? 'Yaklaşan'
            : 'Boş';

          return (
            <div
              key={day.dateKey}
              title={`${day.fullDay}: ${stateText}`}
              className={`min-w-[68px] shrink-0 sm:min-w-0 rounded-3xl px-2 py-2.5 sm:py-3 flex flex-col items-center justify-center gap-1.5 border text-center transition-colors ${
                day.completed
                  ? 'bg-orange-100 dark:bg-[#2E1E12] border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300'
                  : day.frozen
                  ? 'bg-sky-100 dark:bg-[#1D2A42] border-sky-300 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300'
                  : day.isToday
                  ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-300'
                  : 'soft-glass-sub text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="text-[11px] font-bold">{day.shortDay}</span>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums ${
                  day.completed
                    ? 'bg-[#FFD43B] text-[#3B2A00]'
                    : day.frozen
                    ? 'bg-[#0D84FF] text-white'
                    : day.isToday
                    ? 'bg-[#0D84FF] text-white'
                    : 'soft-glass-card text-slate-700 dark:text-slate-200'
                }`}
              >
                {day.completed ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : day.frozen ? (
                  <Snowflake className="w-4 h-4" />
                ) : (
                  day.dayNumber
                )}
              </div>
              <span className="text-[10px] font-semibold leading-none truncate max-w-full">
                {stateText}
              </span>
            </div>
          );
        })}
      </div>

      {/* Başarım Rozetleri (Achievements) Section */}
      <div className="pt-4 border-t border-slate-200 dark:border-[#1F2A3E] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-slate-900 dark:text-white">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Başarım Rozetleri</span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              ({unlockedCount}/{badges.length} Açıldı)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAllBadges((v) => !v)}
            className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            {showAllBadges ? 'Daha Az Göster' : `Tümünü Gör (${badges.length})`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {visibleBadges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-[26px] p-3.5 border flex items-start gap-3 transition-colors ${
                badge.unlocked
                  ? 'bg-gradient-to-br from-[#FFF4D6]/85 to-[#FFE7AF]/68 dark:from-[#4E380B]/70 dark:to-[#3A2807]/58 border-white/85 dark:border-[#F4BF50]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
                  : 'hyper-capsule-glass !rounded-[26px]'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white/60 dark:border-white/15 ${
                  badge.unlocked
                    ? 'bg-[#0B69E3] text-white shadow-sm'
                    : 'bg-white/60 dark:bg-[#1B335E]/70 text-[#415572] dark:text-[#B4C8E6]'
                }`}
              >
                {badge.unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                    {badge.title}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                  {badge.description}
                </p>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span
                    className={`inline-block text-[10px] font-bold tabular-nums ${
                      badge.unlocked
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? 'Kazanıldı!' : badge.progressText}
                  </span>
                  {badge.unlocked && onShareAchievement && (
                    <button
                      type="button"
                      onClick={() => onShareAchievement(badge)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0D84FF]/15 hover:bg-[#0D84FF] text-[#0D84FF] hover:text-white dark:text-sky-300 text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      <Share2 className="w-2.5 h-2.5" />
                      <span>Paylaş</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#0D84FF]" />
          <span>Pomodoro, test, oyun, soru veya optik analiz eklediğinde serin otomatik uzar.</span>
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200 tabular-nums">
          <Snowflake className="w-3.5 h-3.5 text-[#0D84FF]" />
          <span>Her 7 günlük seride +1 Buz Hakkı kazanırsın</span>
        </span>
      </div>
    </section>
  );
};
