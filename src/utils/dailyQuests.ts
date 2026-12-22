import { getLocalDateKey } from './streakStorage';

export const DAILY_QUESTS_UPDATED_EVENT = 'okulgo:daily-quests-updated';
const STORAGE_PREFIX = 'okulgo_daily_quests_v1_';

export interface DailyQuestProgressState {
  dateKey: string;
  pointsToday: number;
  gamesToday: number;
  testsToday: number;
  starsToday: number;
  pomodorosToday: number;
}

export interface DailyQuestItem {
  id: string;
  title: string;
  current: number;
  target: number;
  completed: boolean;
  metric: 'points' | 'games' | 'tests' | 'stars' | 'pomodoros';
  actionTab: 'games' | 'pomodoro';
}

function getStorageKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

function createEmptyProgress(dateKey: string): DailyQuestProgressState {
  return {
    dateKey,
    pointsToday: 0,
    gamesToday: 0,
    testsToday: 0,
    starsToday: 0,
    pomodorosToday: 0,
  };
}

export function loadDailyQuestProgress(userId?: string | null): DailyQuestProgressState {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      return createEmptyProgress(todayKey);
    }
    const parsed = JSON.parse(raw) as Partial<DailyQuestProgressState>;
    if (!parsed || parsed.dateKey !== todayKey) {
      const fresh = createEmptyProgress(todayKey);
      localStorage.setItem(getStorageKey(userId), JSON.stringify(fresh));
      return fresh;
    }
    return {
      dateKey: todayKey,
      pointsToday: Math.max(0, Number(parsed.pointsToday) || 0),
      gamesToday: Math.max(0, Number(parsed.gamesToday) || 0),
      testsToday: Math.max(0, Number(parsed.testsToday) || 0),
      starsToday: Math.max(0, Number(parsed.starsToday) || 0),
      pomodorosToday: Math.max(0, Number(parsed.pomodorosToday) || 0),
    };
  } catch {
    return createEmptyProgress(todayKey);
  }
}

function saveDailyQuestProgress(
  userId: string | null | undefined,
  next: DailyQuestProgressState
): DailyQuestProgressState {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DAILY_QUESTS_UPDATED_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function recordDailyGameCompleted(
  userId: string | null | undefined,
  starsEarned: number,
  pointsEarned = 20
): DailyQuestProgressState {
  const current = loadDailyQuestProgress(userId);
  return saveDailyQuestProgress(userId, {
    ...current,
    pointsToday: current.pointsToday + Math.max(0, pointsEarned),
    gamesToday: current.gamesToday + 1,
    starsToday: current.starsToday + Math.max(0, starsEarned),
  });
}

export function recordDailyTestCompleted(
  userId: string | null | undefined,
  pointsEarned = 25
): DailyQuestProgressState {
  const current = loadDailyQuestProgress(userId);
  return saveDailyQuestProgress(userId, {
    ...current,
    pointsToday: current.pointsToday + Math.max(0, pointsEarned),
    testsToday: current.testsToday + 1,
  });
}

export function recordDailyPomodoroCompleted(
  userId: string | null | undefined,
  pointsEarned = 30
): DailyQuestProgressState {
  const current = loadDailyQuestProgress(userId);
  return saveDailyQuestProgress(userId, {
    ...current,
    pointsToday: current.pointsToday + Math.max(0, pointsEarned),
    pomodorosToday: current.pomodorosToday + 1,
  });
}

function computeDaySeed(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const [y, m, d] = parts;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function getDailyQuestsForToday(
  progress: DailyQuestProgressState
): DailyQuestItem[] {
  const seed = Math.abs(computeDaySeed(progress.dateKey));

  // Quest 1: Daily Points Goal (rotates across 20 / 40 / 50 points)
  const pointTargets = [20, 40, 50];
  const pointTarget = pointTargets[seed % pointTargets.length];

  // Quest 2: Daily Activity Goal (rotates across game / test / pomodoro)
  const activityVariants = [
    {
      id: 'q_game_1',
      title: '1 Konu Oyunu tamamla',
      current: progress.gamesToday,
      target: 1,
      metric: 'games' as const,
      actionTab: 'games' as const,
    },
    {
      id: 'q_test_1',
      title: '1 Konu Testi çöz',
      current: progress.testsToday,
      target: 1,
      metric: 'tests' as const,
      actionTab: 'games' as const,
    },
    {
      id: 'q_pomo_1',
      title: '1 Pomodoro oturumu bitir',
      current: progress.pomodorosToday,
      target: 1,
      metric: 'pomodoros' as const,
      actionTab: 'pomodoro' as const,
    },
    {
      id: 'q_game_2',
      title: '2 Konu Oyunu tamamla',
      current: progress.gamesToday,
      target: 2,
      metric: 'games' as const,
      actionTab: 'games' as const,
    },
  ];
  const pickedActivity = activityVariants[seed % activityVariants.length];

  // Quest 3: Daily Stars / Secondary Focus Goal (rotates without duplicating Quest 2 metric)
  const masteryVariants = [
    {
      id: 'q_stars_3',
      title: '3 Yıldız topla',
      current: progress.starsToday,
      target: 3,
      metric: 'stars' as const,
      actionTab: 'games' as const,
    },
    {
      id: 'q_stars_5',
      title: '5 Yıldız topla',
      current: progress.starsToday,
      target: 5,
      metric: 'stars' as const,
      actionTab: 'games' as const,
    },
    {
      id: 'q_test_secondary',
      title: '1 Konu Testi çöz',
      current: progress.testsToday,
      target: 1,
      metric: 'tests' as const,
      actionTab: 'games' as const,
    },
    {
      id: 'q_pomo_secondary',
      title: '1 Pomodoro oturumu bitir',
      current: progress.pomodorosToday,
      target: 1,
      metric: 'pomodoros' as const,
      actionTab: 'pomodoro' as const,
    },
  ].filter((m) => m.metric !== pickedActivity.metric);

  const pickedMastery = masteryVariants[seed % masteryVariants.length];

  const items = [
    {
      id: `q_pts_${pointTarget}`,
      title: `Bugün ${pointTarget} Puan kazan`,
      current: Math.min(pointTarget, progress.pointsToday),
      target: pointTarget,
      completed: progress.pointsToday >= pointTarget,
      metric: 'points' as const,
      actionTab: 'games' as const,
    },
    {
      ...pickedActivity,
      current: Math.min(pickedActivity.target, pickedActivity.current),
      completed: pickedActivity.current >= pickedActivity.target,
    },
    {
      ...pickedMastery,
      current: Math.min(pickedMastery.target, pickedMastery.current),
      completed: pickedMastery.current >= pickedMastery.target,
    },
  ];

  return items;
}

export function getTimeUntilDailyResetLabel(now = new Date()): string {
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}s ${minutes}dk sonra yenilenir`;
}
