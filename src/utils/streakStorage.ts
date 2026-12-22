import { AchievementBadge, User } from '../types';

export const STREAK_STORAGE_KEY = 'okulgo_daily_streak_v1';

export interface DailyStreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate?: string;
  streakDates: string[];
  streakFreezes: number;
  frozenDates: string[];
}

export interface WeekStreakDay {
  dateKey: string;
  shortDay: string;
  fullDay: string;
  dayNumber: number;
  completed: boolean;
  frozen: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function getLocalDateKey(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function loadLocalStreak(): DailyStreakState {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        streakDates: [],
        streakFreezes: 1,
        frozenDates: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
    return {
      currentStreak: Number(parsed.currentStreak) || 0,
      longestStreak: Number(parsed.longestStreak) || 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : undefined,
      streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
      streakFreezes:
        typeof parsed.streakFreezes === 'number' ? Math.max(0, parsed.streakFreezes) : 1,
      frozenDates: Array.isArray(parsed.frozenDates) ? parsed.frozenDates : [],
    };
  } catch {
    return {
      currentStreak: 0,
      longestStreak: 0,
      streakDates: [],
      streakFreezes: 1,
      frozenDates: [],
    };
  }
}

export function saveLocalStreak(state: DailyStreakState): void {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function recordLocalStreakDay(dateKey = getLocalDateKey()): DailyStreakState {
  const current = loadLocalStreak();
  const yesterdayKey = shiftLocalDateKey(dateKey, -1);
  const twoDaysAgoKey = shiftLocalDateKey(dateKey, -2);
  let freezes = typeof current.streakFreezes === 'number' ? current.streakFreezes : 1;
  let frozenDates = Array.isArray(current.frozenDates) ? [...current.frozenDates] : [];

  if (current.lastActiveDate === dateKey) {
    const nextStreak = Math.max(1, current.currentStreak);
    const updated: DailyStreakState = {
      currentStreak: nextStreak,
      longestStreak: Math.max(current.longestStreak, nextStreak),
      lastActiveDate: dateKey,
      streakDates: Array.from(new Set([...current.streakDates, dateKey])).sort().slice(-45),
      streakFreezes: freezes,
      frozenDates,
    };
    saveLocalStreak(updated);
    return updated;
  }

  let nextStreak = 1;
  if (current.lastActiveDate === yesterdayKey || frozenDates.includes(yesterdayKey)) {
    nextStreak = Math.max(1, current.currentStreak + 1);
  } else if (current.lastActiveDate === twoDaysAgoKey && freezes > 0 && current.currentStreak > 0) {
    // Auto-use 1 Streak Freeze (Buz Hakkı) to protect missed yesterday!
    freezes -= 1;
    frozenDates = Array.from(new Set([...frozenDates, yesterdayKey])).sort().slice(-30);
    nextStreak = Math.max(1, current.currentStreak + 1);
  }

  // Reward +1 freeze every 7 consecutive days (up to max 3)
  if (nextStreak > 0 && nextStreak % 7 === 0 && freezes < 3) {
    freezes += 1;
  }

  const updated: DailyStreakState = {
    currentStreak: nextStreak,
    longestStreak: Math.max(current.longestStreak, nextStreak),
    lastActiveDate: dateKey,
    streakDates: Array.from(new Set([...current.streakDates, dateKey])).sort().slice(-45),
    streakFreezes: freezes,
    frozenDates,
  };
  saveLocalStreak(updated);
  return updated;
}

export function useLocalStreakFreeze(todayKey = getLocalDateKey()): DailyStreakState {
  const current = loadLocalStreak();
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);
  const twoDaysAgoKey = shiftLocalDateKey(todayKey, -2);
  if (current.streakFreezes <= 0) return current;

  const targetFreezeDay =
    current.lastActiveDate === twoDaysAgoKey && !current.frozenDates.includes(yesterdayKey)
      ? yesterdayKey
      : todayKey;

  if (current.frozenDates.includes(targetFreezeDay) || current.streakDates.includes(targetFreezeDay)) {
    return current;
  }

  const updated: DailyStreakState = {
    ...current,
    currentStreak: Math.max(1, current.currentStreak),
    longestStreak: Math.max(current.longestStreak, Math.max(1, current.currentStreak)),
    lastActiveDate: targetFreezeDay === todayKey ? todayKey : current.lastActiveDate,
    streakFreezes: Math.max(0, current.streakFreezes - 1),
    frozenDates: Array.from(new Set([...current.frozenDates, targetFreezeDay])).sort().slice(-30),
  };
  saveLocalStreak(updated);
  return updated;
}

export function applyStreakCheckInToUser(user: User, dateKey = getLocalDateKey()): User {
  const yesterdayKey = shiftLocalDateKey(dateKey, -1);
  const twoDaysAgoKey = shiftLocalDateKey(dateKey, -2);
  const prevDates = Array.isArray(user.streakDates) ? user.streakDates : [];
  let freezes = typeof user.streakFreezes === 'number' ? user.streakFreezes : 1;
  let frozenDates = Array.isArray(user.frozenDates) ? [...user.frozenDates] : [];
  const current = Math.max(0, Number(user.currentStreak) || 0);
  const longest = Math.max(0, Number(user.longestStreak) || 0);

  if (user.lastActiveDate === dateKey) {
    const nextStreak = Math.max(1, current);
    return {
      ...user,
      currentStreak: nextStreak,
      longestStreak: Math.max(longest, nextStreak),
      lastActiveDate: dateKey,
      streakDates: Array.from(new Set([...prevDates, dateKey])).sort().slice(-45),
      streakFreezes: freezes,
      frozenDates,
    };
  }

  let nextStreak = 1;
  if (user.lastActiveDate === yesterdayKey || frozenDates.includes(yesterdayKey)) {
    nextStreak = Math.max(1, current + 1);
  } else if (user.lastActiveDate === twoDaysAgoKey && freezes > 0 && current > 0) {
    freezes -= 1;
    frozenDates = Array.from(new Set([...frozenDates, yesterdayKey])).sort().slice(-30);
    nextStreak = Math.max(1, current + 1);
  }

  if (nextStreak > 0 && nextStreak % 7 === 0 && freezes < 3) {
    freezes += 1;
  }

  return {
    ...user,
    currentStreak: nextStreak,
    longestStreak: Math.max(longest, nextStreak),
    lastActiveDate: dateKey,
    streakDates: Array.from(new Set([...prevDates, dateKey])).sort().slice(-45),
    streakFreezes: freezes,
    frozenDates,
  };
}

export function applyStreakFreezeToUser(
  user: User,
  todayKey = getLocalDateKey()
): { updatedUser: User; used: boolean; message: string } {
  const freezes = typeof user.streakFreezes === 'number' ? user.streakFreezes : 1;
  if (freezes <= 0) {
    return { updatedUser: user, used: false, message: 'Kullanılabilir Buz Hakkın kalmadı.' };
  }
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);
  const twoDaysAgoKey = shiftLocalDateKey(todayKey, -2);
  const frozenDates = Array.isArray(user.frozenDates) ? user.frozenDates : [];
  const streakDates = Array.isArray(user.streakDates) ? user.streakDates : [];

  const targetFreezeDay =
    user.lastActiveDate === twoDaysAgoKey && !frozenDates.includes(yesterdayKey)
      ? yesterdayKey
      : todayKey;

  if (frozenDates.includes(targetFreezeDay) || streakDates.includes(targetFreezeDay)) {
    return { updatedUser: user, used: false, message: 'Bugün zaten aktif veya korunuyor.' };
  }

  const nextStreak = Math.max(1, Number(user.currentStreak) || 0);
  const updatedUser: User = {
    ...user,
    currentStreak: nextStreak,
    longestStreak: Math.max(Number(user.longestStreak) || 0, nextStreak),
    lastActiveDate: targetFreezeDay === todayKey ? todayKey : user.lastActiveDate,
    streakFreezes: Math.max(0, freezes - 1),
    frozenDates: Array.from(new Set([...frozenDates, targetFreezeDay])).sort().slice(-30),
  };
  return {
    updatedUser,
    used: true,
    message: 'Buz Hakkı kullanıldı! Serin korundu.',
  };
}

export function getEffectiveStreakState(
  user: User | null,
  localState: DailyStreakState,
  todayKey = getLocalDateKey()
): DailyStreakState {
  const yesterdayKey = shiftLocalDateKey(todayKey, -1);
  const twoDaysAgoKey = shiftLocalDateKey(todayKey, -2);

  if (user) {
    const last = user.lastActiveDate;
    const frozenDates = Array.isArray(user.frozenDates) ? user.frozenDates : [];
    const freezes = typeof user.streakFreezes === 'number' ? user.streakFreezes : 1;
    const isAlive =
      last === todayKey ||
      last === yesterdayKey ||
      frozenDates.includes(yesterdayKey) ||
      (last === twoDaysAgoKey && freezes > 0);
    const current = isAlive ? Math.max(0, user.currentStreak || 0) : 0;
    const longest = Math.max(user.longestStreak || 0, current);
    return {
      currentStreak: current,
      longestStreak: longest,
      lastActiveDate: last,
      streakDates: Array.isArray(user.streakDates) ? user.streakDates : [],
      streakFreezes: freezes,
      frozenDates,
    };
  }

  const frozenDates = localState.frozenDates || [];
  const freezes = typeof localState.streakFreezes === 'number' ? localState.streakFreezes : 1;
  const isAlive =
    localState.lastActiveDate === todayKey ||
    localState.lastActiveDate === yesterdayKey ||
    frozenDates.includes(yesterdayKey) ||
    (localState.lastActiveDate === twoDaysAgoKey && freezes > 0);
  const current = isAlive ? Math.max(0, localState.currentStreak || 0) : 0;
  return {
    currentStreak: current,
    longestStreak: Math.max(localState.longestStreak || 0, current),
    lastActiveDate: localState.lastActiveDate,
    streakDates: localState.streakDates || [],
    streakFreezes: freezes,
    frozenDates,
  };
}

const WEEKDAY_META = [
  { shortDay: 'Pzt', fullDay: 'Pazartesi' },
  { shortDay: 'Sal', fullDay: 'Salı' },
  { shortDay: 'Çar', fullDay: 'Çarşamba' },
  { shortDay: 'Per', fullDay: 'Perşembe' },
  { shortDay: 'Cum', fullDay: 'Cuma' },
  { shortDay: 'Cmt', fullDay: 'Cumartesi' },
  { shortDay: 'Paz', fullDay: 'Pazar' },
] as const;

export function buildCurrentWeekStreakDays(
  streakDates: string[],
  frozenDates: string[] = [],
  todayKey = getLocalDateKey()
): WeekStreakDay[] {
  const [y, m, d] = todayKey.split('-').map(Number);
  const todayUtc = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const jsDay = todayUtc.getUTCDay();
  const offsetFromMonday = jsDay === 0 ? 6 : jsDay - 1;
  const mondayKey = shiftLocalDateKey(todayKey, -offsetFromMonday);
  const completedSet = new Set(streakDates);
  const frozenSet = new Set(frozenDates);

  return WEEKDAY_META.map((meta, idx) => {
    const dateKey = shiftLocalDateKey(mondayKey, idx);
    const dayNumber = Number(dateKey.split('-')[2]);
    return {
      dateKey,
      shortDay: meta.shortDay,
      fullDay: meta.fullDay,
      dayNumber,
      completed: completedSet.has(dateKey),
      frozen: frozenSet.has(dateKey) && !completedSet.has(dateKey),
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}

export function computeUserStudyMinutes(user?: User | null): number {
  if (!user) return 0;
  if (typeof user.totalStudyMinutes === 'number' && Number.isFinite(user.totalStudyMinutes)) {
    return Math.max(0, Math.round(user.totalStudyMinutes));
  }
  return (
    (user.pomodoroCount || 0) * 25 +
    (user.testsCompletedCount || 0) * 10 +
    (user.gamesPlayedCount || 0) * 5
  );
}

export function formatStudyDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(totalMinutes) ? totalMinutes : 0));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins} dk`;
  if (mins === 0) return `${hours} sa`;
  return `${hours} sa ${mins} dk`;
}

export function computeAchievementBadges(params: {
  user: User | null;
  streak: DailyStreakState;
  totalQuestionsSolved?: number;
  opticalReportsCount?: number;
  followingCount?: number;
  studyMinutesOverride?: number;
}): AchievementBadge[] {
  const {
    user,
    streak,
    totalQuestionsSolved = 0,
    opticalReportsCount = 0,
    followingCount,
    studyMinutesOverride,
  } = params;
  const bestStreak = Math.max(streak.longestStreak, streak.currentStreak);
  const pomodoroCount = user?.pomodoroCount || 0;
  const gamesCount = user?.gamesPlayedCount || 0;
  const testsCount = user?.testsCompletedCount || 0;
  const optCount = Math.max(user?.opticalReportsCount || 0, opticalReportsCount);
  const studyMinutes =
    typeof studyMinutesOverride === 'number'
      ? studyMinutesOverride
      : computeUserStudyMinutes(user);
  const effectiveFollowing =
    typeof followingCount === 'number' ? followingCount : user?.followingCount || 0;

  return [
    {
      id: 'badge_streak_1',
      title: 'İlk Adım',
      description: 'İlk günlük çalışma serini başlattın.',
      unlocked: bestStreak >= 1,
      progressText: `${Math.min(1, bestStreak)}/1 Gün`,
      category: 'streak',
    },
    {
      id: 'badge_streak_7',
      title: '7 Günlük Ateş',
      description: '7 gün kesintisiz çalışıp bonus Buz Hakkı kazan.',
      unlocked: bestStreak >= 7,
      progressText: `${Math.min(7, bestStreak)}/7 Gün`,
      category: 'streak',
    },
    {
      id: 'badge_streak_30',
      title: '30 Günlük Efsane',
      description: 'Tam 1 ay boyunca günlük serini koru.',
      unlocked: bestStreak >= 30,
      progressText: `${Math.min(30, bestStreak)}/30 Gün`,
      category: 'streak',
    },
    {
      id: 'badge_optical_1',
      title: 'İlk Optik Analiz',
      description: 'Optik AI ile cevap kağıdını analiz edip eksik konu raporu al.',
      unlocked: optCount >= 1,
      progressText: `${Math.min(1, optCount)}/1 Analiz`,
      category: 'exam',
    },
    {
      id: 'badge_pomodoro_10',
      title: '10 Pomodoro Ustası',
      description: 'Toplam 10 odaklanma oturumu tamamla.',
      unlocked: pomodoroCount >= 10,
      progressText: `${Math.min(10, pomodoroCount)}/10 Oturum`,
      category: 'study',
    },
    {
      id: 'badge_games_5',
      title: 'Oyun Şampiyonu',
      description: '5 farklı Maarif konu oyunu tamamla.',
      unlocked: gamesCount >= 5,
      progressText: `${Math.min(5, gamesCount)}/5 Oyun`,
      category: 'study',
    },
    {
      id: 'badge_tests_5',
      title: 'Test Avcısı',
      description: '5 Maarif konu testi veya karma deneme bitir.',
      unlocked: testsCount >= 5,
      progressText: `${Math.min(5, testsCount)}/5 Test`,
      category: 'exam',
    },
    {
      id: 'badge_questions_100',
      title: 'Soru Canavarı',
      description: 'Günlük Soru Sayacında toplam 100 soru çöz.',
      unlocked: totalQuestionsSolved >= 100,
      progressText: `${Math.min(100, totalQuestionsSolved)}/100 Soru`,
      category: 'study',
    },
    {
      id: 'badge_study_5h',
      title: '5 Saat Odak Kahramanı',
      description: 'Toplam 5 saat (300 dakika) aktif çalışma süresine ulaş.',
      unlocked: studyMinutes >= 300,
      progressText: `${Math.min(300, studyMinutes)}/300 dk`,
      category: 'study',
    },
    {
      id: 'badge_social_1',
      title: 'Sosyal Arkadaş',
      description: 'okulGO Sosyal Tünelde ilk arkadaşını takip et.',
      unlocked: effectiveFollowing >= 1,
      progressText: `${Math.min(1, effectiveFollowing)}/1 Takip`,
      category: 'social',
    },
  ];
}
