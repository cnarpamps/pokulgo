import {
  arrayRemove,
  arrayUnion,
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
  where,
  writeBatch,
  DocumentData,
} from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, db } from '../firebase';
import type {
  ClassLeague,
  ClassLeagueInvite,
  ClassLeagueMember,
  ClassLeagueMessage,
  User,
} from '../types';
import { sanitizeRobiAvatarConfig } from '../utils/robiAvatar';

export function canCreateClassLeague(user?: User | null): boolean {
  if (!user) return false;
  return user.role === 'admin';
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function generateClassLeagueInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  for (let i = 0; i < 6; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SL-${body}`;
}

function getSafeLeagueId(): string {
  return `cl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function waitForAuth(timeoutMs = 4000): Promise<FirebaseUser | null> {
  if (auth.currentUser) return auth.currentUser;
  return new Promise((resolve) => {
    let settled = false;
    const done = (u: FirebaseUser | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      unsub();
      resolve(u);
    };
    const timer = window.setTimeout(() => done(auth.currentUser), timeoutMs);
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) done(u);
    });
  });
}

function getFriendlyError(err: unknown, fallback: string): string {
  const code = typeof (err as { code?: unknown })?.code === 'string' ? (err as { code: string }).code : '';
  if (code === 'permission-denied') {
    return 'Bu işlem için yetkin doğrulanamadı. Sınıf Ligi oluşturmak için Ultra (Super okulGO) hesabı gerekir.';
  }
  if (code === 'unavailable' || code === 'deadline-exceeded') {
    return 'Bağlantı geçici olarak kesildi. Lütfen tekrar dene.';
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

function mapLeagueDoc(id: string, d: DocumentData | undefined): ClassLeague | null {
  if (!d || typeof d.name !== 'string' || typeof d.ownerId !== 'string') return null;
  const memberIds = Array.isArray(d.memberIds)
    ? d.memberIds.filter((x): x is string => typeof x === 'string' && x.length > 0)
    : [];
  const invitedUserIds = Array.isArray(d.invitedUserIds)
    ? d.invitedUserIds.filter((x): x is string => typeof x === 'string' && x.length > 0)
    : [];
  return {
    id: typeof d.id === 'string' && d.id ? d.id : id,
    name: d.name,
    description: typeof d.description === 'string' ? d.description : undefined,
    grade: typeof d.grade === 'string' ? d.grade : '7. Sınıf',
    section: typeof d.section === 'string' ? d.section : undefined,
    ownerId: d.ownerId,
    ownerName: typeof d.ownerName === 'string' ? d.ownerName : 'Super okulGO',
    inviteCode: typeof d.inviteCode === 'string' ? d.inviteCode : '',
    memberIds,
    invitedUserIds,
    lastJoinCode: typeof d.lastJoinCode === 'string' ? d.lastJoinCode : undefined,
    createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString(),
  };
}

export async function fetchClassLeagueMembers(league: ClassLeague): Promise<ClassLeagueMember[]> {
  const fbUser = auth.currentUser || (await waitForAuth(2500));
  if (!fbUser) return [];

  const uniqueIds = Array.from(new Set(league.memberIds)).slice(0, 100);
  const members: ClassLeagueMember[] = [];

  await Promise.all(
    uniqueIds.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'public_profiles', uid));
        if (!snap.exists()) {
          members.push({
            id: uid,
            name: uid === league.ownerId ? league.ownerName : 'okulGO Üyesi',
            grade: league.grade,
            section: league.section,
            role: 'student',
            subscriptionTier: 'free',
            totalScore: 0,
            pomodoroCount: 0,
            gamesPlayedCount: 0,
            testsCompletedCount: 0,
            isOwner: uid === league.ownerId,
            rank: 0,
          });
          return;
        }
        const d = snap.data();
        const pomodoroCount = typeof d?.pomodoroCount === 'number' ? d.pomodoroCount : 0;
        const gamesPlayedCount = typeof d?.gamesPlayedCount === 'number' ? d.gamesPlayedCount : 0;
        const testsCompletedCount = typeof d?.testsCompletedCount === 'number' ? d.testsCompletedCount : 0;
        const totalScore =
          typeof d?.totalScore === 'number'
            ? d.totalScore
            : pomodoroCount * 30 + testsCompletedCount * 25 + gamesPlayedCount * 20;

        members.push({
          id: uid,
          name: typeof d?.name === 'string' ? d.name : 'okulGO Üyesi',
          username: typeof d?.username === 'string' ? d.username : undefined,
          grade: typeof d?.grade === 'string' ? d.grade : league.grade,
          section: typeof d?.section === 'string' ? d.section : undefined,
          role: d?.role === 'admin' || d?.role === 'teacher' ? d.role : 'student',
          subscriptionTier:
            d?.subscriptionTier === 'pro' || d?.subscriptionTier === 'plus' ? d.subscriptionTier : 'free',
          avatarConfig: d?.avatarConfig ? sanitizeRobiAvatarConfig(d.avatarConfig) : undefined,
          totalScore,
          pomodoroCount,
          gamesPlayedCount,
          testsCompletedCount,
          isOwner: uid === league.ownerId,
          rank: 0,
        });
      } catch {
        // skip unreadable profile safely
      }
    })
  );

  members.sort((a, b) => b.totalScore - a.totalScore || a.name.localeCompare(b.name, 'tr'));
  return members.map((m, i) => ({ ...m, rank: i + 1 }));
}

export async function createClassLeagueInFirestore(params: {
  user: User;
  name: string;
  description?: string;
  grade: string;
  section?: string;
}): Promise<ClassLeague> {
  if (!canCreateClassLeague(params.user)) {
    throw new Error('Sınıf Ligi yalnızca Ultra (Super okulGO) üyeler tarafından oluşturulabilir.');
  }
  const fbUser = await waitForAuth(4000);
  if (!fbUser) {
    throw new Error('Sınıf Ligi oluşturmak için yeniden giriş yapmalısın.');
  }
  const cleanName = params.name.trim().slice(0, 80);
  if (cleanName.length < 2) {
    throw new Error('Sınıf adı en az 2 karakter olmalıdır.');
  }

  const cleanGrade = params.grade.trim().slice(0, 40) || '7. Sınıf';
  const cleanSection = (params.section || '').trim().slice(0, 40);
  const cleanDesc = (params.description || '').trim().slice(0, 200);
  const leagueId = getSafeLeagueId();
  const inviteCode = generateClassLeagueInviteCode();
  const nowIso = new Date().toISOString();
  const ownerName = String(params.user.name || 'Super okulGO').slice(0, 100);

  const leaguePayload: Record<string, unknown> = {
    id: leagueId,
    name: cleanName,
    grade: cleanGrade,
    ownerId: fbUser.uid,
    ownerName,
    inviteCode,
    memberIds: [fbUser.uid],
    invitedUserIds: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  if (cleanDesc) leaguePayload.description = cleanDesc;
  if (cleanSection) leaguePayload.section = cleanSection;

  const invitePayload: Record<string, unknown> = {
    code: inviteCode,
    leagueId,
    leagueName: cleanName,
    ownerId: fbUser.uid,
    ownerName,
    grade: cleanGrade,
    updatedAt: nowIso,
  };
  if (cleanSection) invitePayload.section = cleanSection;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'class_leagues', leagueId), leaguePayload);
    batch.set(doc(db, 'class_league_invites', inviteCode), invitePayload);
    await batch.commit();

    return {
      id: leagueId,
      name: cleanName,
      description: cleanDesc || undefined,
      grade: cleanGrade,
      section: cleanSection || undefined,
      ownerId: fbUser.uid,
      ownerName,
      inviteCode,
      memberIds: [fbUser.uid],
      invitedUserIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Sınıf Ligi oluşturulamadı.'));
  }
}

export async function inviteUserToClassLeagueInFirestore(
  leagueId: string,
  targetUserId: string
): Promise<void> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('Davet göndermek için giriş yapmalısın.');
  const cleanTarget = String(targetUserId || '').trim();
  if (!cleanTarget) throw new Error('Geçersiz üye.');

  try {
    await updateDoc(doc(db, 'class_leagues', leagueId), {
      invitedUserIds: arrayUnion(cleanTarget),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Davet gönderilemedi.'));
  }
}

export async function respondClassLeagueInviteInFirestore(
  leagueId: string,
  action: 'accept' | 'decline'
): Promise<void> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('Davete yanıt vermek için giriş yapmalısın.');
  const uid = fbUser.uid;
  try {
    if (action === 'accept') {
      await updateDoc(doc(db, 'class_leagues', leagueId), {
        invitedUserIds: arrayRemove(uid),
        memberIds: arrayUnion(uid),
        updatedAt: new Date().toISOString(),
      });
    } else {
      await updateDoc(doc(db, 'class_leagues', leagueId), {
        invitedUserIds: arrayRemove(uid),
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Davet yanıtlanamadı.'));
  }
}

export async function joinClassLeagueByCodeInFirestore(rawCode: string): Promise<ClassLeagueInvite> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('Sınıf Ligine katılmak için giriş yapmalısın.');

  const code = normalizeInviteCode(rawCode);
  if (!/^SL-[A-Z0-9]{6}$/.test(code)) {
    throw new Error('Geçerli bir davet kodu gir (örnek: SL-AB12CD).');
  }

  try {
    const inviteSnap = await getDoc(doc(db, 'class_league_invites', code));
    if (!inviteSnap.exists()) {
      throw new Error('Bu davet kodu bulunamadı veya kaldırılmış.');
    }
    const d = inviteSnap.data() as ClassLeagueInvite;
    const uid = fbUser.uid;

    await updateDoc(doc(db, 'class_leagues', d.leagueId), {
      memberIds: arrayUnion(uid),
      invitedUserIds: arrayRemove(uid),
      lastJoinCode: code,
      updatedAt: new Date().toISOString(),
    });

    return {
      code: d.code || code,
      leagueId: d.leagueId,
      leagueName: d.leagueName || 'Sınıf Ligi',
      ownerId: d.ownerId,
      ownerName: d.ownerName || 'Super okulGO',
      grade: d.grade || '7. Sınıf',
      section: d.section,
      updatedAt: d.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Davet koduyla katılım başarısız oldu.'));
  }
}

export async function removeOrLeaveClassLeagueInFirestore(
  leagueId: string,
  targetUserId: string
): Promise<void> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('İşlem için giriş yapmalısın.');
  try {
    await updateDoc(doc(db, 'class_leagues', leagueId), {
      memberIds: arrayRemove(targetUserId),
      invitedUserIds: arrayRemove(targetUserId),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Üye çıkarılamadı.'));
  }
}

export async function deleteClassLeagueInFirestore(
  leagueId: string,
  inviteCode?: string
): Promise<void> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('Silmek için giriş yapmalısın.');
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'class_leagues', leagueId));
    if (inviteCode) {
      batch.delete(doc(db, 'class_league_invites', inviteCode));
    }
    await batch.commit();
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Sınıf Ligi silinemedi.'));
  }
}

export function subscribeMyClassLeaguesFromFirestore(
  onUpdate: (joinedLeagues: ClassLeague[], pendingInvites: ClassLeague[]) => void,
  onError?: (message: string) => void
): () => void {
  let unsubMember: (() => void) | null = null;
  let unsubInvited: (() => void) | null = null;
  let cancelled = false;

  const memberMap = new Map<string, ClassLeague>();
  const invitedMap = new Map<string, ClassLeague>();

  const emit = () => {
    if (cancelled) return;
    const joined = Array.from(memberMap.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const joinedIds = new Set(joined.map((l) => l.id));
    const invites = Array.from(invitedMap.values())
      .filter((l) => !joinedIds.has(l.id))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    onUpdate(joined, invites);
  };

  const attach = (uid: string) => {
    if (unsubMember) unsubMember();
    if (unsubInvited) unsubInvited();
    memberMap.clear();
    invitedMap.clear();

    unsubMember = onSnapshot(
      query(collection(db, 'class_leagues'), where('memberIds', 'array-contains', uid)),
      (snap) => {
        memberMap.clear();
        snap.forEach((docSnap) => {
          const mapped = mapLeagueDoc(docSnap.id, docSnap.data());
          if (mapped) memberMap.set(mapped.id, mapped);
        });
        emit();
      },
      (err) => {
        console.warn('Class league member listener warning:', err);
        onError?.(getFriendlyError(err, 'Sınıf ligleri yüklenemedi.'));
      }
    );

    unsubInvited = onSnapshot(
      query(collection(db, 'class_leagues'), where('invitedUserIds', 'array-contains', uid)),
      (snap) => {
        invitedMap.clear();
        snap.forEach((docSnap) => {
          const mapped = mapLeagueDoc(docSnap.id, docSnap.data());
          if (mapped) invitedMap.set(mapped.id, mapped);
        });
        emit();
      },
      (err) => {
        console.warn('Class league invite listener warning:', err);
      }
    );
  };

  if (auth.currentUser) {
    attach(auth.currentUser.uid);
  }

  const authUnsub = onAuthStateChanged(auth, (fbUser) => {
    if (cancelled) return;
    if (fbUser) {
      attach(fbUser.uid);
    } else {
      if (unsubMember) unsubMember();
      if (unsubInvited) unsubInvited();
      memberMap.clear();
      invitedMap.clear();
      emit();
    }
  });

  return () => {
    cancelled = true;
    authUnsub();
    if (unsubMember) unsubMember();
    if (unsubInvited) unsubInvited();
  };
}

// ============================================================
// CLASS LEAGUE CHAT (Sınıf Sohbeti)
// ============================================================

export function subscribeClassLeagueMessagesFromFirestore(
  leagueId: string,
  onMessages: (messages: ClassLeagueMessage[]) => void,
  onError?: (message: string) => void
): () => void {
  if (!leagueId) return () => {};
  let snapUnsub: (() => void) | null = null;
  let cancelled = false;

  const attach = () => {
    if (snapUnsub) {
      snapUnsub();
      snapUnsub = null;
    }
    if (cancelled || !auth.currentUser) return;
    const q = query(
      collection(db, 'class_leagues', leagueId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(120)
    );
    snapUnsub = onSnapshot(
      q,
      (snap) => {
        const list: ClassLeagueMessage[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!d || typeof d.text !== 'string') return;
          list.push({
            id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
            leagueId: String(d.leagueId || leagueId),
            senderId: String(d.senderId || ''),
            senderName: String(d.senderName || 'Üye'),
            senderUsername: typeof d.senderUsername === 'string' ? d.senderUsername : undefined,
            senderRole:
              d.senderRole === 'admin' || d.senderRole === 'teacher' ? d.senderRole : 'student',
            senderAvatarConfig: d.senderAvatarConfig
              ? sanitizeRobiAvatarConfig(d.senderAvatarConfig)
              : undefined,
            text: d.text,
            createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
          });
        });
        onMessages(list);
      },
      (err) => {
        console.warn('Class league chat listener warning:', err);
        onError?.(getFriendlyError(err, 'Sınıf sohbeti yüklenemedi.'));
      }
    );
  };

  if (auth.currentUser) {
    attach();
  }

  const authUnsub = onAuthStateChanged(auth, (fbUser) => {
    if (cancelled) return;
    if (fbUser) {
      attach();
    } else if (snapUnsub) {
      snapUnsub();
      snapUnsub = null;
    }
  });

  return () => {
    cancelled = true;
    authUnsub();
    if (snapUnsub) snapUnsub();
  };
}

export async function sendClassLeagueMessageInFirestore(params: {
  leagueId: string;
  sender: User;
  text: string;
}): Promise<ClassLeagueMessage> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) {
    throw new Error('Mesaj göndermek için yeniden giriş yapmalısın.');
  }
  const cleanText = params.text.trim().slice(0, 1000);
  if (!cleanText) {
    throw new Error('Boş mesaj gönderilemez.');
  }

  const messageId = `clm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  const senderRole: 'admin' | 'teacher' | 'student' =
    params.sender.role === 'admin' || params.sender.role === 'teacher'
      ? params.sender.role
      : 'student';

  const payload: Record<string, unknown> = {
    id: messageId,
    leagueId: params.leagueId,
    senderId: fbUser.uid,
    senderName: String(params.sender.name || 'okulGO Üyesi').slice(0, 100),
    senderRole,
    text: cleanText,
    createdAt,
  };
  if (params.sender.username) {
    payload.senderUsername = params.sender.username.slice(0, 32);
  }
  if (params.sender.avatarConfig) {
    payload.senderAvatarConfig = sanitizeRobiAvatarConfig(params.sender.avatarConfig);
  }

  try {
    await setDoc(doc(db, 'class_leagues', params.leagueId, 'messages', messageId), payload);
    return {
      id: messageId,
      leagueId: params.leagueId,
      senderId: fbUser.uid,
      senderName: String(params.sender.name || 'okulGO Üyesi'),
      senderUsername: params.sender.username,
      senderRole,
      senderAvatarConfig: params.sender.avatarConfig
        ? sanitizeRobiAvatarConfig(params.sender.avatarConfig)
        : undefined,
      text: cleanText,
      createdAt,
    };
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Mesaj gönderilemedi.'));
  }
}

export async function deleteClassLeagueMessageInFirestore(
  leagueId: string,
  messageId: string
): Promise<void> {
  const fbUser = await waitForAuth(4000);
  if (!fbUser) throw new Error('Silmek için giriş yapmalısın.');
  try {
    await deleteDoc(doc(db, 'class_leagues', leagueId, 'messages', messageId));
  } catch (err) {
    throw new Error(getFriendlyError(err, 'Mesaj silinemedi.'));
  }
}
