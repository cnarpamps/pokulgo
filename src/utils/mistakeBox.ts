import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { MaarifSubjectName, VisualLabChallenge } from '../data/grade7GamesData';
import { MaarifGradeKey } from '../data/maarifGamesRegistry';
import type { MistakePhotoAnalysis } from '../services/geminiClient';

export type MistakeSourceType = 'game' | 'test';

export const DEFAULT_WEEKLY_REVIEW_DAYS = 7;

export interface NewMistakeInput {
  itemKey: string;
  grade: MaarifGradeKey;
  subject: MaarifSubjectName;
  topicName: string;
  sourceType: MistakeSourceType;
  sourceTitle: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  userWrongAnswer: string;
  explanation: string;
  visualChallenge?: VisualLabChallenge;
}

export interface MistakeEntry extends NewMistakeInput {
  id: string;
  wrongCount: number;
  lastMissedAt: string;
  nextReviewAt?: string;
}

export interface PhotoMistakeItem {
  id: string;
  userId: string;
  grade: MaarifGradeKey;
  subject: string;
  studentNote?: string;
  imageDataUrl: string;
  createdAt: string;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  reviewCount?: number;
  solved: boolean;
  analysis?: MistakePhotoAnalysis;
  analysisError?: string;
}

export const PHOTO_MISTAKES_UPDATED_EVENT = 'okulgo_photo_mistakes_updated';
export const MISTAKES_UPDATED_EVENT = 'okulgo_mistakes_updated';

export function getMistakeBoxStorageKey(userId: string, grade: MaarifGradeKey): string {
  return `okulgo_mistake_box_v1_${userId}_${grade}`;
}

export function getPhotoMistakesStorageKey(userId: string, grade: MaarifGradeKey): string {
  return `okulgo_photo_mistakes_v1_${userId}_${grade}`;
}

export function getWeeklyReviewIntervalKey(userId?: string | null): string {
  return `okulgo_mistake_review_days_v1_${userId || 'guest'}`;
}

export function loadWeeklyReviewIntervalDays(userId?: string | null): number {
  try {
    const raw = localStorage.getItem(getWeeklyReviewIntervalKey(userId));
    const parsed = raw ? Number(raw) : DEFAULT_WEEKLY_REVIEW_DAYS;
    return [3, 7, 14].includes(parsed) ? parsed : DEFAULT_WEEKLY_REVIEW_DAYS;
  } catch {
    return DEFAULT_WEEKLY_REVIEW_DAYS;
  }
}

export function saveWeeklyReviewIntervalDays(
  userId: string | null | undefined,
  days: number
): void {
  try {
    localStorage.setItem(getWeeklyReviewIntervalKey(userId), String(days));
    window.dispatchEvent(new CustomEvent(PHOTO_MISTAKES_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function computeNextReviewIso(
  fromDate: string | Date = new Date(),
  intervalDays = DEFAULT_WEEKLY_REVIEW_DAYS
): string {
  const baseMs =
    fromDate instanceof Date ? fromDate.getTime() : new Date(fromDate).getTime();
  const safeBase = Number.isFinite(baseMs) ? baseMs : Date.now();
  return new Date(safeBase + intervalDays * 24 * 60 * 60 * 1000).toISOString();
}

export function isItemDueForReview(
  item: {
    solved?: boolean;
    createdAt?: string;
    lastMissedAt?: string;
    nextReviewAt?: string;
  },
  intervalDays = DEFAULT_WEEKLY_REVIEW_DAYS,
  nowMs = Date.now()
): boolean {
  if (item.solved) return false;
  if (item.nextReviewAt) {
    const target = new Date(item.nextReviewAt).getTime();
    if (Number.isFinite(target)) return nowMs >= target;
  }
  const anchor = item.createdAt || item.lastMissedAt;
  if (!anchor) return false;
  const anchorMs = new Date(anchor).getTime();
  if (!Number.isFinite(anchorMs)) return false;
  return nowMs >= anchorMs + intervalDays * 24 * 60 * 60 * 1000;
}

export function getDaysUntilReview(
  item: {
    solved?: boolean;
    createdAt?: string;
    lastMissedAt?: string;
    nextReviewAt?: string;
  },
  intervalDays = DEFAULT_WEEKLY_REVIEW_DAYS,
  nowMs = Date.now()
): number {
  if (item.solved) return 999;
  let targetMs: number;
  if (item.nextReviewAt && Number.isFinite(new Date(item.nextReviewAt).getTime())) {
    targetMs = new Date(item.nextReviewAt).getTime();
  } else {
    const anchorMs = new Date(item.createdAt || item.lastMissedAt || nowMs).getTime();
    targetMs =
      (Number.isFinite(anchorMs) ? anchorMs : nowMs) +
      intervalDays * 24 * 60 * 60 * 1000;
  }
  const diffDays = Math.ceil((targetMs - nowMs) / (24 * 60 * 60 * 1000));
  return Math.max(0, diffDays);
}

export function loadMistakes(userId?: string | null, grade?: MaarifGradeKey | null): MistakeEntry[] {
  if (!userId || !grade) return [];
  try {
    const raw = localStorage.getItem(getMistakeBoxStorageKey(userId, grade));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMistakes(
  userId: string,
  grade: MaarifGradeKey,
  entries: MistakeEntry[]
): void {
  try {
    localStorage.setItem(getMistakeBoxStorageKey(userId, grade), JSON.stringify(entries));
    window.dispatchEvent(new CustomEvent(MISTAKES_UPDATED_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function addOrUpdateMistake(
  current: MistakeEntry[],
  input: NewMistakeInput
): MistakeEntry[] {
  const safeKey = input.itemKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const id = `${input.sourceType}_${safeKey}`;
  const existing = current.find((m) => m.id === id);
  const now = new Date().toISOString();
  const nextReviewAt = computeNextReviewIso(now, DEFAULT_WEEKLY_REVIEW_DAYS);

  if (existing) {
    const updated: MistakeEntry = {
      ...existing,
      ...input,
      id,
      wrongCount: existing.wrongCount + 1,
      lastMissedAt: now,
      nextReviewAt,
    };
    return [updated, ...current.filter((m) => m.id !== id)];
  }

  const created: MistakeEntry = {
    ...input,
    id,
    wrongCount: 1,
    lastMissedAt: now,
    nextReviewAt,
  };
  return [created, ...current];
}

export function loadPhotoMistakes(
  userId?: string | null,
  grade?: MaarifGradeKey | null
): PhotoMistakeItem[] {
  if (!grade) return [];
  const scopeId = userId || 'guest';
  try {
    const raw = localStorage.getItem(getPhotoMistakesStorageKey(scopeId, grade));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePhotoMistakes(
  userId: string | null | undefined,
  grade: MaarifGradeKey,
  items: PhotoMistakeItem[]
): boolean {
  const scopeId = userId || 'guest';
  try {
    localStorage.setItem(getPhotoMistakesStorageKey(scopeId, grade), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(PHOTO_MISTAKES_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function getDueMistakesSummary(
  userId?: string | null,
  grade?: MaarifGradeKey | null
): { duePhotoCount: number; dueGameCount: number; totalDue: number; totalCount: number } {
  if (!grade) {
    return { duePhotoCount: 0, dueGameCount: 0, totalDue: 0, totalCount: 0 };
  }
  const intervalDays = loadWeeklyReviewIntervalDays(userId);
  const photos = loadPhotoMistakes(userId, grade);
  const games = userId ? loadMistakes(userId, grade) : [];
  const nowMs = Date.now();
  const duePhotoCount = photos.filter((p) =>
    isItemDueForReview(p, intervalDays, nowMs)
  ).length;
  const dueGameCount = games.filter((g) =>
    isItemDueForReview(g, intervalDays, nowMs)
  ).length;
  return {
    duePhotoCount,
    dueGameCount,
    totalDue: duePhotoCount + dueGameCount,
    totalCount: photos.filter((p) => !p.solved).length + games.length,
  };
}

// --- FIRESTORE CLOUD SYNC FOR MISTAKE BOX (Cross-Device) ---

function sanitizePhotoMistakePayload(
  item: PhotoMistakeItem,
  cloudUid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: item.id.slice(0, 128),
    userId: cloudUid.slice(0, 128),
    grade: item.grade.slice(0, 40),
    subject: (item.subject || 'Genel').slice(0, 80),
    imageDataUrl: item.imageDataUrl.slice(0, 815000),
    createdAt: item.createdAt.slice(0, 64),
    solved: Boolean(item.solved),
    reviewCount: Math.max(0, Math.min(10000, item.reviewCount || 0)),
  };
  if (item.studentNote) payload.studentNote = item.studentNote.slice(0, 1000);
  if (item.lastReviewedAt) payload.lastReviewedAt = item.lastReviewedAt.slice(0, 64);
  if (item.nextReviewAt) payload.nextReviewAt = item.nextReviewAt.slice(0, 64);
  if (item.analysis) payload.analysis = item.analysis;
  if (item.analysisError) payload.analysisError = item.analysisError.slice(0, 500);
  return payload;
}

export async function upsertPhotoMistakeToCloud(
  item: PhotoMistakeItem
): Promise<boolean> {
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid || item.imageDataUrl.length > 815000) return false;
  try {
    const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    await setDoc(
      doc(db, 'users', cloudUid, 'photo_mistakes', safeId),
      sanitizePhotoMistakePayload({ ...item, id: safeId }, cloudUid),
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Cloud photo mistake sync skipped:', err);
    return false;
  }
}

export async function deletePhotoMistakeFromCloud(itemId: string): Promise<void> {
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid) return;
  try {
    const safeId = itemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    await deleteDoc(doc(db, 'users', cloudUid, 'photo_mistakes', safeId));
  } catch (err) {
    console.warn('Cloud photo mistake delete warning:', err);
  }
}

export async function syncPhotoMistakesWithCloud(
  localUserId: string | null | undefined,
  grade: MaarifGradeKey
): Promise<{ items: PhotoMistakeItem[]; synced: boolean }> {
  const localItems = loadPhotoMistakes(localUserId, grade);
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid) {
    return { items: localItems, synced: false };
  }

  try {
    const q = query(
      collection(db, 'users', cloudUid, 'photo_mistakes'),
      where('grade', '==', grade)
    );
    const snap = await getDocs(q);
    const cloudMap = new Map<string, PhotoMistakeItem>();
    snap.forEach((d) => {
      const data = d.data();
      if (data && typeof data.imageDataUrl === 'string') {
        cloudMap.set(d.id, {
          id: d.id,
          userId: cloudUid,
          grade: (data.grade as MaarifGradeKey) || grade,
          subject: String(data.subject || 'Genel'),
          studentNote:
            typeof data.studentNote === 'string' ? data.studentNote : undefined,
          imageDataUrl: data.imageDataUrl,
          createdAt: String(data.createdAt || new Date().toISOString()),
          lastReviewedAt:
            typeof data.lastReviewedAt === 'string' ? data.lastReviewedAt : undefined,
          nextReviewAt:
            typeof data.nextReviewAt === 'string' ? data.nextReviewAt : undefined,
          reviewCount:
            typeof data.reviewCount === 'number' ? data.reviewCount : 0,
          solved: Boolean(data.solved),
          analysis: data.analysis as MistakePhotoAnalysis | undefined,
          analysisError:
            typeof data.analysisError === 'string' ? data.analysisError : undefined,
        });
      }
    });

    // Push any local-only items up to cloud
    const toUpload: PhotoMistakeItem[] = [];
    for (const local of localItems) {
      const safeId = local.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
      const existingCloud = cloudMap.get(safeId);
      if (!existingCloud) {
        const normalized = { ...local, id: safeId, userId: cloudUid };
        cloudMap.set(safeId, normalized);
        toUpload.push(normalized);
      } else if (!existingCloud.analysis && local.analysis) {
        const merged = { ...existingCloud, analysis: local.analysis, analysisError: undefined };
        cloudMap.set(safeId, merged);
        toUpload.push(merged);
      }
    }

    if (toUpload.length > 0) {
      await Promise.all(toUpload.slice(0, 15).map((item) => upsertPhotoMistakeToCloud(item)));
    }

    const merged = Array.from(cloudMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    savePhotoMistakes(localUserId, grade, merged);
    return { items: merged, synced: true };
  } catch (err) {
    console.warn('Cloud photo mistakes load warning:', err);
    return { items: localItems, synced: false };
  }
}

export async function upsertGameMistakeToCloud(entry: MistakeEntry): Promise<void> {
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid) return;
  try {
    const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 150);
    const payload: Record<string, unknown> = {
      id: safeId,
      itemKey: entry.itemKey.slice(0, 140),
      grade: entry.grade.slice(0, 40),
      subject: entry.subject.slice(0, 80),
      topicName: (entry.topicName || '').slice(0, 160),
      sourceType: entry.sourceType,
      sourceTitle: (entry.sourceTitle || '').slice(0, 160),
      prompt: entry.prompt.slice(0, 2000),
      options: (entry.options || []).slice(0, 8).map((o) => String(o).slice(0, 400)),
      correctIndex: Math.max(0, Math.min(7, entry.correctIndex || 0)),
      userWrongAnswer: (entry.userWrongAnswer || '').slice(0, 600),
      explanation: (entry.explanation || '').slice(0, 2000),
      wrongCount: Math.max(1, Math.min(10000, entry.wrongCount || 1)),
      lastMissedAt: entry.lastMissedAt.slice(0, 64),
    };
    if (entry.nextReviewAt) payload.nextReviewAt = entry.nextReviewAt.slice(0, 64);
    if (entry.visualChallenge) payload.visualChallenge = entry.visualChallenge;
    await setDoc(doc(db, 'users', cloudUid, 'mistakes', safeId), payload, {
      merge: true,
    });
  } catch (err) {
    console.warn('Cloud game mistake sync warning:', err);
  }
}

export async function deleteGameMistakeFromCloud(mistakeId: string): Promise<void> {
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid) return;
  try {
    const safeId = mistakeId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 150);
    await deleteDoc(doc(db, 'users', cloudUid, 'mistakes', safeId));
  } catch (err) {
    console.warn('Cloud game mistake delete warning:', err);
  }
}

export async function syncGameMistakesWithCloud(
  localUserId: string | null | undefined,
  grade: MaarifGradeKey
): Promise<MistakeEntry[]> {
  const localItems = localUserId ? loadMistakes(localUserId, grade) : [];
  const cloudUid = auth.currentUser?.uid;
  if (!cloudUid || !localUserId) return localItems;

  try {
    const q = query(
      collection(db, 'users', cloudUid, 'mistakes'),
      where('grade', '==', grade)
    );
    const snap = await getDocs(q);
    const map = new Map<string, MistakeEntry>();
    snap.forEach((d) => {
      const data = d.data();
      if (data && typeof data.prompt === 'string') {
        map.set(d.id, {
          ...(data as MistakeEntry),
          id: d.id,
        });
      }
    });

    const toUpload: MistakeEntry[] = [];
    for (const local of localItems) {
      const safeId = local.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 150);
      if (!map.has(safeId)) {
        const normalized = { ...local, id: safeId };
        map.set(safeId, normalized);
        toUpload.push(normalized);
      }
    }

    if (toUpload.length > 0) {
      await Promise.all(toUpload.slice(0, 20).map((m) => upsertGameMistakeToCloud(m)));
    }

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.lastMissedAt).getTime() - new Date(a.lastMissedAt).getTime()
    );
    saveMistakes(localUserId, grade, merged);
    return merged;
  } catch (err) {
    console.warn('Cloud game mistakes sync warning:', err);
    return localItems;
  }
}

export async function compressMistakePhoto(
  file: File
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const readAsDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
      reader.readAsDataURL(blob);
    });

  const originalDataUrl = await readAsDataUrl(file);
  if (!file.type.startsWith('image/')) {
    throw new Error('Lütfen geçerli bir soru fotoğrafı (JPG, PNG, WEBP) seç.');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const base64 = originalDataUrl.split(',')[1] || '';
        resolve({
          dataUrl: originalDataUrl,
          base64,
          mimeType: file.type || 'image/jpeg',
        });
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const mimeType = 'image/jpeg';
      let quality = 0.74;
      let dataUrl = canvas.toDataURL(mimeType, quality);
      // Keep cleanly under Firestore 820KB field limit
      while (dataUrl.length > 720000 && quality > 0.35) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL(mimeType, quality);
      }

      const base64 = dataUrl.split(',')[1] || '';
      resolve({ dataUrl, base64, mimeType });
    };
    img.onerror = () => reject(new Error('Soru görseli işlenemedi.'));
    img.src = originalDataUrl;
  });
}
