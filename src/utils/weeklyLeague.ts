import { LeagueDefinition, LeagueId, LEAGUE_TIERS, getLeagueForScore } from '../data/leagues';
import type { User } from '../types';

export const LEAGUE_WEEK_TIMEZONE = 'Europe/Istanbul';

export const LEAGUE_ORDER: LeagueId[] = ['bronz', 'altin', 'elmas', 'obsidyen'];

const WEEK_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const TURKISH_SHORT_MONTHS = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

export function isValidLeagueId(val: unknown): val is LeagueId {
  return typeof val === 'string' && (LEAGUE_ORDER as string[]).includes(val);
}

export function isValidLeagueWeekKey(val: unknown): val is string {
  return typeof val === 'string' && WEEK_KEY_REGEX.test(val);
}

export function getLeagueRankIndex(leagueId: LeagueId): number {
  const idx = LEAGUE_ORDER.indexOf(leagueId);
  return idx >= 0 ? idx : 0;
}

export function getLeagueById(leagueId: LeagueId): LeagueDefinition {
  return LEAGUE_TIERS.find((l) => l.id === leagueId) || LEAGUE_TIERS[0];
}

function getIstanbulDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: LEAGUE_WEEK_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || '0');
    const hour = get('hour');
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: hour === 24 ? 0 : hour,
      minute: get('minute'),
      second: get('second'),
    };
  } catch {
    // Fallback to UTC+3 (Turkey standard time, no DST)
    const tr = new Date(date.getTime() + 3 * 60 * 60 * 1000);
    return {
      year: tr.getUTCFullYear(),
      month: tr.getUTCMonth() + 1,
      day: tr.getUTCDate(),
      hour: tr.getUTCHours(),
      minute: tr.getUTCMinutes(),
      second: tr.getUTCSeconds(),
    };
  }
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface LeagueWeekBounds {
  weekKey: string;
  startMs: number;
  endMs: number;
  labelTr: string;
}

/**
 * Returns the Monday 00:00 (Europe/Istanbul) -> next Monday 00:00 weekly league window.
 */
export function getLeagueWeekBounds(now: Date = new Date()): LeagueWeekBounds {
  const p = getIstanbulDateParts(now);
  // Treat Istanbul local calendar date as UTC midnight for exact day math
  const localMidnightUtc = Date.UTC(p.year, p.month - 1, p.day, 0, 0, 0, 0);
  const weekday = new Date(localMidnightUtc).getUTCDay(); // 0=Sun, 1=Mon...
  const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
  const mondayUtc = localMidnightUtc + diffToMonday * 24 * 60 * 60 * 1000;
  const mondayDate = new Date(mondayUtc);
  const sundayDate = new Date(mondayUtc + 6 * 24 * 60 * 60 * 1000);

  const weekKey = formatDateKey(
    mondayDate.getUTCFullYear(),
    mondayDate.getUTCMonth() + 1,
    mondayDate.getUTCDate()
  );

  // Turkey is permanently UTC+3 (no DST), so Istanbul 00:00 = UTC - 3h
  const startMs = mondayUtc - 3 * 60 * 60 * 1000;
  const endMs = startMs + 7 * 24 * 60 * 60 * 1000;

  const startDay = mondayDate.getUTCDate();
  const startMonth = TURKISH_SHORT_MONTHS[mondayDate.getUTCMonth()] || '';
  const endDay = sundayDate.getUTCDate();
  const endMonth = TURKISH_SHORT_MONTHS[sundayDate.getUTCMonth()] || '';
  const labelTr =
    startMonth === endMonth
      ? `${startDay}–${endDay} ${endMonth}`
      : `${startDay} ${startMonth} – ${endDay} ${endMonth}`;

  return { weekKey, startMs, endMs, labelTr };
}

export function getCurrentLeagueWeekKey(now: Date = new Date()): string {
  return getLeagueWeekBounds(now).weekKey;
}

export function getLeagueWeekRemainingMs(now: Date = new Date()): number {
  const { endMs } = getLeagueWeekBounds(now);
  return Math.max(0, endMs - now.getTime());
}

export function formatLeagueCountdown(now: Date = new Date()): string {
  const remainingMs = getLeagueWeekRemainingMs(now);
  const totalMinutes = Math.max(1, Math.floor(remainingMs / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days >= 1) {
    return `${days} gün ${hours} sa`;
  }
  if (hours >= 1) {
    return `${hours} sa ${minutes} dk`;
  }
  return `${minutes} dk`;
}

export interface LeagueTransitionPreview {
  status: 'promote' | 'stay' | 'demote';
  currentLeague: LeagueId;
  targetLeague: LeagueId;
  currentTier: LeagueDefinition;
  targetTier: LeagueDefinition;
  nextPromotionTier: LeagueDefinition | null;
  pointsToPromote: number;
  pointsToStay: number;
  progressPercent: number;
}

/**
 * Evaluates where a player will move at the END of the current week based on weekly points,
 * while keeping their active league locked until Monday 00:00 (Europe/Istanbul).
 */
export function getPendingLeagueTransition(
  activeLeague: LeagueId,
  weeklyScore: number
): LeagueTransitionPreview {
  const safeScore = Math.max(0, Number.isFinite(weeklyScore) ? Math.round(weeklyScore) : 0);
  const currentTier = getLeagueById(activeLeague);
  const targetTier = getLeagueForScore(safeScore);
  const currentIdx = getLeagueRankIndex(activeLeague);
  const targetIdx = getLeagueRankIndex(targetTier.id);

  const status: 'promote' | 'stay' | 'demote' =
    targetIdx > currentIdx ? 'promote' : targetIdx < currentIdx ? 'demote' : 'stay';

  const nextPromotionTier =
    currentIdx + 1 < LEAGUE_TIERS.length ? LEAGUE_TIERS[currentIdx + 1] : null;

  const pointsToPromote = nextPromotionTier
    ? Math.max(0, nextPromotionTier.minScore - safeScore)
    : 0;

  const pointsToStay = Math.max(0, currentTier.minScore - safeScore);

  let progressPercent = 100;
  if (nextPromotionTier) {
    const span = Math.max(1, nextPromotionTier.minScore);
    progressPercent = Math.min(100, Math.max(safeScore > 0 ? 6 : 0, Math.round((safeScore / span) * 100)));
  } else {
    // Obsidyen retention bar
    const span = Math.max(1, currentTier.minScore);
    progressPercent = Math.min(100, Math.max(safeScore > 0 ? 6 : 0, Math.round((safeScore / span) * 100)));
  }

  return {
    status,
    currentLeague: activeLeague,
    targetLeague: targetTier.id,
    currentTier,
    targetTier,
    nextPromotionTier,
    pointsToPromote,
    pointsToStay,
    progressPercent,
  };
}

export interface LeagueStateInput {
  leagueWeekKey?: string;
  activeLeague?: LeagueId | string;
  weeklyLeagueScore?: number;
  lastWeekLeagueScore?: number;
  lastWeekLeagueFrom?: LeagueId | string;
  lifetimeScore: number;
}

export interface EffectiveLeagueState {
  weekKey: string;
  activeLeague: LeagueId;
  weeklyScore: number;
  lastWeekLeagueScore?: number;
  lastWeekLeagueFrom?: LeagueId;
  transition: LeagueTransitionPreview;
  needsSync: boolean;
  justSettled: boolean;
}

/**
 * Resolves a user's current week league state strictly for the given weekKey.
 * - During the same week: activeLeague stays locked; weeklyScore accumulates.
 * - When weekKey advances: previous week's weeklyScore determines the NEW activeLeague,
 *   and weeklyScore resets to 0 for the new week.
 * - For legacy accounts without leagueWeekKey: keeps their earned league from lifetimeScore
 *   and starts this week's points fresh at 0.
 */
export function resolveEffectiveLeagueState(
  input: LeagueStateInput,
  currentWeekKey: string = getCurrentLeagueWeekKey()
): EffectiveLeagueState {
  const storedWeekKey = isValidLeagueWeekKey(input.leagueWeekKey) ? input.leagueWeekKey : undefined;
  const storedActive: LeagueId | undefined = isValidLeagueId(input.activeLeague)
    ? input.activeLeague
    : undefined;
  const storedWeeklyScore = Math.max(
    0,
    Number.isFinite(input.weeklyLeagueScore) ? Math.round(input.weeklyLeagueScore as number) : 0
  );
  const storedLastScore =
    typeof input.lastWeekLeagueScore === 'number' && Number.isFinite(input.lastWeekLeagueScore)
      ? Math.max(0, Math.round(input.lastWeekLeagueScore))
      : undefined;
  const storedLastFrom: LeagueId | undefined = isValidLeagueId(input.lastWeekLeagueFrom)
    ? input.lastWeekLeagueFrom
    : undefined;

  if (storedWeekKey === currentWeekKey) {
    const activeLeague = storedActive || getLeagueForScore(input.lifetimeScore).id;
    return {
      weekKey: currentWeekKey,
      activeLeague,
      weeklyScore: storedWeeklyScore,
      lastWeekLeagueScore: storedLastScore,
      lastWeekLeagueFrom: storedLastFrom,
      transition: getPendingLeagueTransition(activeLeague, storedWeeklyScore),
      needsSync: !storedActive,
      justSettled: false,
    };
  }

  if (storedWeekKey && storedWeekKey < currentWeekKey) {
    // End-of-week rollover: transition league using last week's points, reset points to 0
    const prevLeague = storedActive || getLeagueForScore(input.lifetimeScore).id;
    const nextLeague = getLeagueForScore(storedWeeklyScore).id;
    return {
      weekKey: currentWeekKey,
      activeLeague: nextLeague,
      weeklyScore: 0,
      lastWeekLeagueScore: storedWeeklyScore,
      lastWeekLeagueFrom: prevLeague,
      transition: getPendingLeagueTransition(nextLeague, 0),
      needsSync: true,
      justSettled: true,
    };
  }

  // Legacy account first migration: preserve earned league from lifetime score, start weekly points at 0
  const initialLeague = storedActive || getLeagueForScore(input.lifetimeScore).id;
  return {
    weekKey: currentWeekKey,
    activeLeague: initialLeague,
    weeklyScore: 0,
    lastWeekLeagueScore: storedLastScore,
    lastWeekLeagueFrom: storedLastFrom,
    transition: getPendingLeagueTransition(initialLeague, 0),
    needsSync: true,
    justSettled: false,
  };
}

export function computeLifetimeLeagueScore(
  u?: Pick<User, 'pomodoroCount' | 'testsCompletedCount' | 'gamesPlayedCount'> | null
): number {
  if (!u) return 0;
  return (
    Math.max(0, Number(u.pomodoroCount) || 0) * 30 +
    Math.max(0, Number(u.testsCompletedCount) || 0) * 25 +
    Math.max(0, Number(u.gamesPlayedCount) || 0) * 20
  );
}

export function getUserEffectiveLeagueState(
  user?: User | null,
  now: Date = new Date()
): EffectiveLeagueState {
  const weekKey = getCurrentLeagueWeekKey(now);
  if (!user) {
    return {
      weekKey,
      activeLeague: 'bronz',
      weeklyScore: 0,
      transition: getPendingLeagueTransition('bronz', 0),
      needsSync: false,
      justSettled: false,
    };
  }
  return resolveEffectiveLeagueState(
    {
      leagueWeekKey: user.leagueWeekKey,
      activeLeague: user.activeLeague,
      weeklyLeagueScore: user.weeklyLeagueScore,
      lastWeekLeagueScore: user.lastWeekLeagueScore,
      lastWeekLeagueFrom: user.lastWeekLeagueFrom,
      lifetimeScore: computeLifetimeLeagueScore(user),
    },
    weekKey
  );
}

/**
 * Ensures the user's weekly league rollover is settled for the current week.
 */
export function settleUserWeeklyLeague(
  user: User,
  now: Date = new Date()
): { user: User; changed: boolean; state: EffectiveLeagueState } {
  const state = getUserEffectiveLeagueState(user, now);
  if (!state.needsSync) {
    return { user, changed: false, state };
  }
  const nextUser: User = {
    ...user,
    leagueWeekKey: state.weekKey,
    activeLeague: state.activeLeague,
    weeklyLeagueScore: state.weeklyScore,
    ...(state.lastWeekLeagueScore !== undefined ? { lastWeekLeagueScore: state.lastWeekLeagueScore } : {}),
    ...(state.lastWeekLeagueFrom ? { lastWeekLeagueFrom: state.lastWeekLeagueFrom } : {}),
  };
  return { user: nextUser, changed: true, state };
}

/**
 * Awards weekly league points to a user.
 * Settles any overdue week rollover first, then adds points ONLY to weeklyLeagueScore
 * while keeping activeLeague strictly locked until the end of the week.
 */
export function addWeeklyLeaguePointsToUser(
  user: User,
  points: number,
  now: Date = new Date()
): User {
  const { user: settledUser, state } = settleUserWeeklyLeague(user, now);
  const safeDelta = Math.max(0, Math.round(points));
  return {
    ...settledUser,
    leagueWeekKey: state.weekKey,
    activeLeague: state.activeLeague,
    weeklyLeagueScore: state.weeklyScore + safeDelta,
  };
}
