import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  DocumentData,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import type { TeacherResourceItem, TeacherResourceType } from '../types';

const TEACHER_RESOURCES_CACHE_KEY = 'okulgo_teacher_resources_v1';

export function loadCachedTeacherResources(): TeacherResourceItem[] {
  try {
    const raw = localStorage.getItem(TEACHER_RESOURCES_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCachedTeacherResources(items: TeacherResourceItem[]): void {
  try {
    localStorage.setItem(TEACHER_RESOURCES_CACHE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore storage quota errors
  }
}

function mapDocToTeacherResource(
  id: string,
  data: DocumentData,
  currentUid: string | null
): TeacherResourceItem {
  const completedBy: string[] = Array.isArray(data.completedBy)
    ? data.completedBy.filter((v): v is string => typeof v === 'string')
    : [];
  const rawType = data.type;
  const type: TeacherResourceType =
    rawType === 'note' || rawType === 'file' ? rawType : 'homework';

  return {
    id: typeof data.id === 'string' && data.id ? data.id : id,
    type,
    title: typeof data.title === 'string' ? data.title : 'Öğretmen Paylaşımı',
    description: typeof data.description === 'string' ? data.description : '',
    content: typeof data.content === 'string' ? data.content : undefined,
    subject: typeof data.subject === 'string' ? data.subject : 'Genel',
    grade: typeof data.grade === 'string' ? data.grade : 'Tüm Sınıflar',
    section: typeof data.section === 'string' ? data.section : 'Tüm Şubeler',
    school: typeof data.school === 'string' ? data.school : undefined,
    dueDate: typeof data.dueDate === 'string' ? data.dueDate : undefined,
    attachmentUrl: typeof data.attachmentUrl === 'string' ? data.attachmentUrl : undefined,
    attachmentName: typeof data.attachmentName === 'string' ? data.attachmentName : undefined,
    attachmentMimeType:
      typeof data.attachmentMimeType === 'string' ? data.attachmentMimeType : undefined,
    attachmentSize:
      typeof data.attachmentSize === 'number' ? data.attachmentSize : undefined,
    authorId: typeof data.authorId === 'string' ? data.authorId : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Öğretmen',
    authorBranch: typeof data.authorBranch === 'string' ? data.authorBranch : undefined,
    completedBy,
    completedCount:
      typeof data.completedCount === 'number' ? data.completedCount : completedBy.length,
    completedByMe: currentUid ? completedBy.includes(currentUid) : false,
    createdAt:
      typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
  };
}

export function subscribeTeacherResourcesFromFirestore(
  currentUserId: string | null | undefined,
  onItems: (items: TeacherResourceItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const effectiveUid = auth.currentUser?.uid || currentUserId || null;
  if (!auth.currentUser) {
    onItems(loadCachedTeacherResources());
    return () => {};
  }

  const q = query(
    collection(db, 'teacher_resources'),
    orderBy('createdAt', 'desc'),
    limit(80)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapDocToTeacherResource(d.id, d.data(), effectiveUid)
      );
      saveCachedTeacherResources(items);
      onItems(items);
    },
    (err) => {
      onItems(loadCachedTeacherResources());
      onError?.(err);
    }
  );
}

export async function publishTeacherResourceToFirestore(
  item: TeacherResourceItem
): Promise<TeacherResourceItem> {
  const uid = auth.currentUser?.uid || item.authorId;
  const safeUrl =
    item.attachmentUrl && item.attachmentUrl.length <= 790000
      ? item.attachmentUrl
      : undefined;

  const payload: Record<string, unknown> = {
    id: item.id.slice(0, 128),
    type: item.type,
    title: item.title.slice(0, 160),
    subject: item.subject.slice(0, 60),
    grade: item.grade.slice(0, 40),
    authorId: uid.slice(0, 128),
    authorName: item.authorName.slice(0, 100),
    completedBy: [],
    completedCount: 0,
    createdAt: item.createdAt.slice(0, 64),
  };

  if (item.section) payload.section = item.section.slice(0, 40);
  if (item.school) payload.school = item.school.slice(0, 140);
  if (item.dueDate) payload.dueDate = item.dueDate.slice(0, 40);
  if (item.description) payload.description = item.description.slice(0, 2000);
  if (item.content) payload.content = item.content.slice(0, 15000);
  if (item.attachmentName) payload.attachmentName = item.attachmentName.slice(0, 200);
  if (item.attachmentMimeType)
    payload.attachmentMimeType = item.attachmentMimeType.slice(0, 120);
  if (typeof item.attachmentSize === 'number')
    payload.attachmentSize = Math.min(5000000, Math.max(0, item.attachmentSize));
  if (safeUrl) payload.attachmentUrl = safeUrl;
  if (item.authorBranch) payload.authorBranch = item.authorBranch.slice(0, 80);

  if (!auth.currentUser) {
    return { ...item, authorId: uid, attachmentUrl: safeUrl };
  }

  try {
    await setDoc(doc(db, 'teacher_resources', item.id), payload);
    return { ...item, authorId: uid, attachmentUrl: safeUrl };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `teacher_resources/${item.id}`);
  }
}

export async function deleteTeacherResourceFromFirestore(
  resourceId: string
): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'teacher_resources', resourceId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `teacher_resources/${resourceId}`
    );
  }
}

export async function toggleTeacherResourceCompleteInFirestore(
  resourceId: string,
  userId: string
): Promise<{ completedByMe: boolean; completedCount: number }> {
  const effectiveUid = auth.currentUser?.uid || userId;
  if (!auth.currentUser) {
    return { completedByMe: true, completedCount: 1 };
  }

  const ref = doc(db, 'teacher_resources', resourceId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { completedByMe: false, completedCount: 0 };
    }
    const data = snap.data();
    const existingList: string[] = Array.isArray(data.completedBy)
      ? data.completedBy.filter((v): v is string => typeof v === 'string')
      : [];
    const alreadyDone = existingList.includes(effectiveUid);
    const nextList = alreadyDone
      ? existingList.filter((id) => id !== effectiveUid)
      : [...existingList, effectiveUid].slice(0, 1000);

    await updateDoc(ref, {
      completedBy: nextList,
      completedCount: nextList.length,
    });

    return {
      completedByMe: !alreadyDone,
      completedCount: nextList.length,
    };
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `teacher_resources/${resourceId}`
    );
  }
}
