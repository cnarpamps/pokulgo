import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ExamGradeRecord, ExamGradeType, ExamTerm } from '../types';
import { getLocalDateKey } from './streakStorage';

export const EXAM_TERMS: ExamTerm[] = ['1. Dönem', '2. Dönem'];
export const EXAM_GRADE_TYPES: ExamGradeType[] = [
  '1. Yazılı',
  '2. Yazılı',
  'Performans',
  'Proje',
  'Deneme',
];

const LOCAL_PREFIX = 'okulgo_exam_grades_v1_';
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function getLocalStorageKey(userId?: string | null): string {
  return `${LOCAL_PREFIX}${userId || 'guest'}`;
}

export function getActiveGradeOwnerUid(userId?: string | null): string | null {
  const fbUid = auth.currentUser?.uid;
  if (fbUid) return fbUid;
  return userId || null;
}

export function isFirebaseReadyForGrades(): boolean {
  return Boolean(auth.currentUser?.uid);
}

export function readLocalExamGrades(userId?: string | null): ExamGradeRecord[] {
  try {
    const raw = localStorage.getItem(getLocalStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => sanitizeExamGradeRecord(item as Partial<ExamGradeRecord>, userId || 'guest'));
  } catch {
    return [];
  }
}

export function writeLocalExamGrades(userId: string | null | undefined, records: ExamGradeRecord[]): void {
  try {
    localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function sanitizeExamGradeRecord(
  input: Partial<ExamGradeRecord>,
  ownerUid: string
): ExamGradeRecord {
  const nowIso = new Date().toISOString();
  const safeId =
    typeof input.id === 'string' && input.id.length > 0 && input.id.length <= 128 && ID_REGEX.test(input.id)
      ? input.id
      : `grd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const rawScore = Number(input.score);
  const clampedScore = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10))
    : 0;
  const term: ExamTerm =
    input.term === '2. Dönem' ? '2. Dönem' : '1. Dönem';
  const examType: ExamGradeType = EXAM_GRADE_TYPES.includes(input.examType as ExamGradeType)
    ? (input.examType as ExamGradeType)
    : '1. Yazılı';
  const examDate =
    typeof input.examDate === 'string' && DATE_REGEX.test(input.examDate)
      ? input.examDate
      : getLocalDateKey();
  const subject = String(input.subject || 'Matematik').trim().slice(0, 80) || 'Matematik';
  const grade = String(input.grade || '7. Sınıf').trim().slice(0, 40) || '7. Sınıf';
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 240) : '';
  const linkedExamId =
    typeof input.linkedExamId === 'string' ? input.linkedExamId.trim().slice(0, 128) : '';

  const base: ExamGradeRecord = {
    id: safeId,
    userId: ownerUid.slice(0, 128),
    subject,
    term,
    examType,
    score: clampedScore,
    examDate,
    grade,
    createdAt:
      typeof input.createdAt === 'string' && input.createdAt.length > 0 && input.createdAt.length <= 64
        ? input.createdAt
        : nowIso,
    updatedAt:
      typeof input.updatedAt === 'string' && input.updatedAt.length > 0 && input.updatedAt.length <= 64
        ? input.updatedAt
        : nowIso,
  };

  if (note) base.note = note;
  if (linkedExamId) base.linkedExamId = linkedExamId;
  return base;
}

function toFirestorePayload(record: ExamGradeRecord): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: record.id,
    userId: record.userId,
    subject: record.subject,
    term: record.term,
    examType: record.examType,
    score: record.score,
    examDate: record.examDate,
    grade: record.grade,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
  if (record.note) payload.note = record.note;
  if (record.linkedExamId) payload.linkedExamId = record.linkedExamId;
  return payload;
}

export async function fetchExamGradesFromCloud(ownerUid: string): Promise<ExamGradeRecord[]> {
  const path = `users/${ownerUid}/exam_grades`;
  try {
    const q = query(
      collection(db, 'users', ownerUid, 'exam_grades'),
      orderBy('examDate', 'desc'),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => sanitizeExamGradeRecord({ id: d.id, ...(d.data() as Partial<ExamGradeRecord>) }, ownerUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createExamGradeInCloud(record: ExamGradeRecord): Promise<ExamGradeRecord> {
  const ownerUid = auth.currentUser?.uid;
  if (!ownerUid) {
    throw new Error('Bulut kaydı için giriş yapmalısın.');
  }
  const clean = sanitizeExamGradeRecord(record, ownerUid);
  const path = `users/${ownerUid}/exam_grades/${clean.id}`;
  try {
    await setDoc(doc(db, 'users', ownerUid, 'exam_grades', clean.id), toFirestorePayload(clean));
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateExamGradeInCloud(record: ExamGradeRecord): Promise<ExamGradeRecord> {
  const ownerUid = auth.currentUser?.uid;
  if (!ownerUid) {
    throw new Error('Bulut güncellemesi için giriş yapmalısın.');
  }
  const clean = sanitizeExamGradeRecord(
    { ...record, updatedAt: new Date().toISOString() },
    ownerUid
  );
  const path = `users/${ownerUid}/exam_grades/${clean.id}`;
  try {
    const updatePayload: Record<string, unknown> = {
      subject: clean.subject,
      term: clean.term,
      examType: clean.examType,
      score: clean.score,
      examDate: clean.examDate,
      grade: clean.grade,
      updatedAt: clean.updatedAt,
    };
    if (clean.note) {
      updatePayload.note = clean.note;
    } else {
      updatePayload.note = '';
    }
    if (clean.linkedExamId) {
      updatePayload.linkedExamId = clean.linkedExamId;
    }
    await updateDoc(doc(db, 'users', ownerUid, 'exam_grades', clean.id), updatePayload);
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteExamGradeInCloud(gradeId: string): Promise<void> {
  const ownerUid = auth.currentUser?.uid;
  if (!ownerUid) {
    throw new Error('Bulut silme işlemi için giriş yapmalısın.');
  }
  const path = `users/${ownerUid}/exam_grades/${gradeId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerUid, 'exam_grades', gradeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function getScoreTone(score: number): {
  label: string;
  badgeClass: string;
  barColor: string;
} {
  if (score >= 85) {
    return {
      label: 'Pekiyi',
      badgeClass:
        'bg-[#C4EED0] text-[#072711] dark:bg-[#0F5223] dark:text-[#C4EED0] border-[#88D99B]/60 dark:border-[#146C2E]',
      barColor: '#146C2E',
    };
  }
  if (score >= 70) {
    return {
      label: 'İyi',
      badgeClass:
        'bg-[#D3E3FD] text-[#041E49] dark:bg-[#0842A0] dark:text-[#D3E3FD] border-[#A8C7FA]/70 dark:border-[#0B57D0]',
      barColor: '#0B57D0',
    };
  }
  if (score >= 50) {
    return {
      label: 'Orta',
      badgeClass:
        'bg-[#FFDEAA] text-[#281800] dark:bg-[#5E4200] dark:text-[#FFDEAA] border-[#F4BF50]/70 dark:border-[#7D5700]',
      barColor: '#7D5700',
    };
  }
  return {
    label: 'Gelişmeli',
    badgeClass:
      'bg-[#FFDAD6] text-[#410002] dark:bg-[#93000A] dark:text-[#FFDAD6] border-[#FFB4AB]/70 dark:border-[#B3261E]',
    barColor: '#B3261E',
  };
}
