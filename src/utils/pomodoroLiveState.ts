export interface PomodoroLiveState {
  active: boolean;
  isRunning: boolean;
  mode: 'work' | 'break';
  workDuration: number;
  breakDuration: number;
  pausedTimeLeft: number;
  endAtMs: number | null;
  focusLabel: string;
  updatedAt: number;
}

export const POMODORO_LIVE_EVENT = 'okulgo:pomodoro-live-changed';
const STORAGE_KEY = 'okulgo_pomodoro_live_v1';

const DEFAULT_STATE: PomodoroLiveState = {
  active: false,
  isRunning: false,
  mode: 'work',
  workDuration: 25,
  breakDuration: 5,
  pausedTimeLeft: 25 * 60,
  endAtMs: null,
  focusLabel: '',
  updatedAt: 0,
};

export function computeRemainingSeconds(state: PomodoroLiveState, nowMs = Date.now()): number {
  if (state.isRunning && state.endAtMs !== null) {
    return Math.max(0, Math.ceil((state.endAtMs - nowMs) / 1000));
  }
  return Math.max(0, Math.round(state.pausedTimeLeft));
}

export function formatPomodoroClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadPomodoroLiveState(): PomodoroLiveState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PomodoroLiveState>;
    const workDuration = typeof parsed.workDuration === 'number' && parsed.workDuration > 0 ? parsed.workDuration : 25;
    const breakDuration = typeof parsed.breakDuration === 'number' && parsed.breakDuration >= 0 ? parsed.breakDuration : 5;
    const mode = parsed.mode === 'break' ? 'break' : 'work';
    const isRunning = Boolean(parsed.isRunning);
    const endAtMs = typeof parsed.endAtMs === 'number' ? parsed.endAtMs : null;
    const pausedTimeLeft =
      typeof parsed.pausedTimeLeft === 'number' && parsed.pausedTimeLeft >= 0
        ? parsed.pausedTimeLeft
        : workDuration * 60;

    // If a running timer already finished while away, clamp cleanly
    if (isRunning && endAtMs !== null && endAtMs <= Date.now()) {
      return {
        active: false,
        isRunning: false,
        mode,
        workDuration,
        breakDuration,
        pausedTimeLeft: 0,
        endAtMs: null,
        focusLabel: typeof parsed.focusLabel === 'string' ? parsed.focusLabel : '',
        updatedAt: Date.now(),
      };
    }

    return {
      active: Boolean(parsed.active),
      isRunning,
      mode,
      workDuration,
      breakDuration,
      pausedTimeLeft,
      endAtMs,
      focusLabel: typeof parsed.focusLabel === 'string' ? parsed.focusLabel : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function publishPomodoroLiveState(next: PomodoroLiveState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PomodoroLiveState>(POMODORO_LIVE_EVENT, { detail: next }));
  }
}

export function togglePomodoroLiveRunning(): PomodoroLiveState {
  const cur = loadPomodoroLiveState();
  const now = Date.now();
  if (cur.isRunning) {
    const remaining = computeRemainingSeconds(cur, now);
    const next: PomodoroLiveState = {
      ...cur,
      active: true,
      isRunning: false,
      pausedTimeLeft: remaining,
      endAtMs: null,
      updatedAt: now,
    };
    publishPomodoroLiveState(next);
    return next;
  }
  const baseLeft = cur.pausedTimeLeft > 0 ? cur.pausedTimeLeft : (cur.mode === 'work' ? cur.workDuration : cur.breakDuration) * 60;
  const next: PomodoroLiveState = {
    ...cur,
    active: true,
    isRunning: true,
    pausedTimeLeft: baseLeft,
    endAtMs: now + baseLeft * 1000,
    updatedAt: now,
  };
  publishPomodoroLiveState(next);
  return next;
}

export function resetPomodoroLiveState(): PomodoroLiveState {
  const cur = loadPomodoroLiveState();
  const fullSec = cur.workDuration * 60;
  const next: PomodoroLiveState = {
    ...cur,
    active: false,
    isRunning: false,
    mode: 'work',
    pausedTimeLeft: fullSec,
    endAtMs: null,
    updatedAt: Date.now(),
  };
  publishPomodoroLiveState(next);
  return next;
}
