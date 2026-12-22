import { SavedScheduleItem } from '../types';

const STORAGE_KEY_PREFIX = 'okulgo_saved_schedules_v1_';

function getStorageKey(userId?: string | null): string {
  const safeId = userId && userId.trim() ? userId.trim() : 'guest';
  return `${STORAGE_KEY_PREFIX}${safeId}`;
}

export function loadLocalSchedules(userId?: string | null): SavedScheduleItem[] {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalSchedules(
  userId: string | null | undefined,
  schedules: SavedScheduleItem[]
): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(schedules.slice(-25)));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertLocalSchedule(
  userId: string | null | undefined,
  item: SavedScheduleItem
): SavedScheduleItem[] {
  const existing = loadLocalSchedules(userId);
  const filtered = existing.filter((s) => s.id !== item.id);
  const next = [...filtered, item];
  saveLocalSchedules(userId, next);
  return next;
}

export function deleteLocalSchedule(
  userId: string | null | undefined,
  id: string
): SavedScheduleItem[] {
  const existing = loadLocalSchedules(userId);
  const next = existing.filter((s) => s.id !== id);
  saveLocalSchedules(userId, next);
  return next;
}
