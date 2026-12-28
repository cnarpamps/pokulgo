import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  reload,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  DocumentSnapshot,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { User } from './types';
import { setAuthSession } from './utils/authStorage';
import { notifyLocalUsersUpdated } from './utils/liveUsersSync';
import { isValidUsername, normalizeUsername, sanitizeRobiAvatarConfig } from './utils/robiAvatar';
import {
  getUserEffectiveLeagueState,
  isValidLeagueId,
  isValidLeagueWeekKey,
} from './utils/weeklyLeague';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
auth.languageCode = 'tr';

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (Firestore offline).');
    }
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export interface GoogleAuthSyncOptions {
  role?: 'student' | 'teacher';
  grade?: string;
  section?: string;
  school?: string;
  branch?: string;
  username?: string;
  rememberMe?: boolean;
}

export interface GoogleAuthSyncResult {
  user: User;
  token: string;
  message: string;
  isNewUser: boolean;
}

export function isIosInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  if (!isIOS) return false;
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|Twitter|MicroMessenger|Snapchat|TikTok|Bytedance|LinkedInApp/i.test(ua);
}

export function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof (err as { code?: unknown })?.code === 'string'
      ? (err as { code: string }).code
      : '';

  if (code) {
    console.warn('[Firebase Auth Error]', code, err);
  }

  switch (code) {
    case 'auth/user-not-found':
      return 'Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.';
    case 'auth/wrong-password':
      return 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.';
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi zaten kullanımda. "Giriş Yap" sekmesinden şifrenizle giriş yapabilirsiniz.';
    case 'auth/weak-password':
      return 'Şifreniz çok zayıf. Lütfen en az 6 karakterden oluşan bir şifre belirleyin.';
    case 'auth/invalid-email':
      return 'Lütfen geçerli bir e-posta adresi giriniz.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmıştır. Lütfen yönetici ile iletişime geçin.';
    case 'auth/popup-closed-by-user':
      return 'Google giriş penceresi kapandı veya iPhone/Safari tarafından engellendi. Tekrar deneyin ya da alttaki E-posta/Şifre ile giriş yapın.';
    case 'auth/cancelled-popup-request':
      return 'Önceki giriş isteği iptal edildi. Lütfen tekrar tıklayın.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız açılır pencereyi engelledi. iPhone’da Ayarlar → Safari → "Açılır Pencereleri Engelle" seçeneğini kapatın veya alttaki E-posta/Şifre ile giriş yapın.';
    case 'auth/web-storage-unsupported':
      return 'Tarayıcınız (Gizli Mod veya uygulama içi tarayıcı) depolama/çerez erişimini engelliyor. Safari veya Chrome’un normal sekmesinde açıp tekrar deneyin.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Bu uygulama içi tarayıcıda Google giriş penceresi desteklenmiyor. Bağlantıyı Safari veya Chrome’da açıp tekrar deneyin.';
    case 'auth/internal-error':
      return 'Oturum penceresinde bir hata oluştu (iPhone Safari açılır pencere veya çerez engeli olabilir). E-posta/Şifre ile giriş yapabilir veya Safari’de yeniden deneyebilirsiniz.';
    case 'auth/missing-or-invalid-nonce':
      return 'Oturum doğrulaması yenilenemedi. Lütfen tekrar deneyin.';
    case 'auth/unauthorized-domain':
      return 'Bu alan adı Firebase Authentication yetkili alan adlarında henüz tanımlı değil.';
    case 'auth/operation-not-allowed':
      return 'Firebase üzerinde bu giriş yöntemi henüz etkinleştirilmemiş.';
    case 'auth/account-exists-with-different-credential':
      return 'Bu e-posta adresi başka bir giriş yöntemiyle kayıtlı görünüyor.';
    case 'auth/network-request-failed':
      return 'Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
    case 'auth/too-many-requests':
      return 'Kısa sürede çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
    case 'auth/requires-recent-login':
      return 'Güvenlik nedeniyle bu işlem için yeniden giriş yapmanız gerekebilir.';
    default: {
      if (err instanceof Error && err.message) {
        return code && !err.message.includes(code)
          ? `${err.message} (${code})`
          : err.message;
      }
      return code
        ? `Giriş yapılırken bir hata oluştu (${code}). Lütfen tekrar deneyin.`
        : 'Giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.';
    }
  }
}

function sanitizeStringArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return Array.from(
    new Set(arr.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map((s) => s.slice(0, 32)))
  ).slice(-maxLen);
}

function clampNonNegInt(val: unknown, maxVal: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(0, Math.min(maxVal, Math.round(val)));
}

export function computeUserTotalScore(u: Pick<User, 'pomodoroCount' | 'testsCompletedCount' | 'gamesPlayedCount'>): number {
  return (
    Math.max(0, Number(u.pomodoroCount) || 0) * 30 +
    Math.max(0, Number(u.testsCompletedCount) || 0) * 25 +
    Math.max(0, Number(u.gamesPlayedCount) || 0) * 20
  );
}

export function buildPublicProfilePayload(
  user: User,
  overrideDocUid?: string
): Record<string, unknown> {
  const uid = String(overrideDocUid || user.firebaseUid || user.id).slice(0, 128);
  const name = String(user.name || 'okulGO Üyesi').slice(0, 100);
  const leagueState = getUserEffectiveLeagueState(user);
  const payload: Record<string, unknown> = {
    id: uid,
    name,
    nameLower: name.toLocaleLowerCase('tr-TR').slice(0, 100),
    grade: String(user.grade || '7. Sınıf').slice(0, 40),
    role:
      user.role === 'admin' || user.role === 'teacher'
        ? user.role
        : 'student',
    subscriptionTier:
      user.subscriptionTier === 'pro' || user.subscriptionTier === 'plus'
        ? user.subscriptionTier
        : 'free',
    totalScore: clampNonNegInt(leagueState.weeklyScore, 50000000) ?? 0,
    leagueWeekKey: leagueState.weekKey,
    activeLeague: leagueState.activeLeague,
    weeklyLeagueScore: clampNonNegInt(leagueState.weeklyScore, 50000000) ?? 0,
    updatedAt: new Date().toISOString().slice(0, 64),
  };
  if (leagueState.lastWeekLeagueScore !== undefined) {
    payload.lastWeekLeagueScore = clampNonNegInt(leagueState.lastWeekLeagueScore, 50000000) ?? 0;
  }
  if (leagueState.lastWeekLeagueFrom) {
    payload.lastWeekLeagueFrom = leagueState.lastWeekLeagueFrom;
  }

  const normalizedUsername =
    user.username && typeof user.username === 'string'
      ? normalizeUsername(user.username)
      : '';
  if (normalizedUsername && isValidUsername(normalizedUsername)) {
    payload.username = normalizedUsername;
  }
  if (user.section && typeof user.section === 'string') {
    payload.section = user.section.slice(0, 40);
  }
  if (user.school && typeof user.school === 'string') {
    payload.school = user.school.slice(0, 140);
  }
  if (user.branch && typeof user.branch === 'string') {
    payload.branch = user.branch.slice(0, 80);
  }
  if (user.avatarConfig) {
    payload.avatarConfig = sanitizeRobiAvatarConfig(user.avatarConfig);
  }
  if (typeof user.bio === 'string') {
    payload.bio = user.bio.slice(0, 160);
  }
  const numFields: Array<[keyof User, number]> = [
    ['currentStreak', 10000],
    ['longestStreak', 10000],
    ['totalStudyMinutes', 5000000],
    ['pomodoroCount', 100000],
    ['gamesPlayedCount', 100000],
    ['testsCompletedCount', 100000],
    ['opticalReportsCount', 100000],
    ['followersCount', 1000000],
    ['followingCount', 1000000],
  ];
  for (const [key, maxVal] of numFields) {
    const v = clampNonNegInt(user[key], maxVal);
    if (v !== undefined) {
      payload[key] = v;
    }
  }
  if (user.lastSeenAt && typeof user.lastSeenAt === 'string') {
    payload.lastSeenAt = user.lastSeenAt.slice(0, 64);
  } else {
    payload.lastSeenAt = new Date().toISOString().slice(0, 64);
  }
  if (user.createdAt && typeof user.createdAt === 'string') {
    payload.createdAt = user.createdAt.slice(0, 64);
  }
  return payload;
}

function buildSanitizedFirestoreProfile(
  user: User,
  existingCreatedAt?: string,
  overrideDocUid?: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: String(user.id).slice(0, 128),
    name: String(user.name || 'okulGO Üyesi').slice(0, 100),
    email: String(user.email || '').trim().toLowerCase().slice(0, 160),
    grade: String(user.grade || '7. Sınıf').slice(0, 40),
    role:
      user.role === 'admin' || user.role === 'teacher'
        ? user.role
        : 'student',
    subscriptionTier:
      user.subscriptionTier === 'pro' || user.subscriptionTier === 'plus'
        ? user.subscriptionTier
        : 'free',
    authProvider: user.authProvider === 'google' ? 'google' : 'password',
    emailVerified: Boolean(user.emailVerified),
    createdAt: (existingCreatedAt || user.createdAt || new Date().toISOString()).slice(0, 64),
  };

  const uidValue = overrideDocUid || user.firebaseUid;
  if (uidValue && typeof uidValue === 'string') {
    payload.firebaseUid = uidValue.slice(0, 128);
  }
  if (user.section && typeof user.section === 'string') {
    payload.section = user.section.slice(0, 40);
  }
  if (user.school && typeof user.school === 'string') {
    payload.school = user.school.slice(0, 140);
  }
  if (user.branch && typeof user.branch === 'string') {
    payload.branch = user.branch.slice(0, 80);
  }
  if (typeof user.bio === 'string') {
    payload.bio = user.bio.slice(0, 160);
  }
  if (user.emailVerifiedAt && typeof user.emailVerifiedAt === 'string') {
    payload.emailVerifiedAt = user.emailVerifiedAt.slice(0, 64);
  }
  if (user.lastLoginAt && typeof user.lastLoginAt === 'string') {
    payload.lastLoginAt = user.lastLoginAt.slice(0, 64);
  }
  if (user.lastActiveDate && typeof user.lastActiveDate === 'string') {
    payload.lastActiveDate = user.lastActiveDate.slice(0, 32);
  }
  if (Array.isArray(user.streakDates)) {
    payload.streakDates = sanitizeStringArray(user.streakDates, 90);
  }
  if (Array.isArray(user.frozenDates)) {
    payload.frozenDates = sanitizeStringArray(user.frozenDates, 60);
  }
  const intFields: Array<[keyof User, number]> = [
    ['currentStreak', 10000],
    ['longestStreak', 10000],
    ['streakFreezes', 20],
    ['totalStudyMinutes', 5000000],
    ['pomodoroCount', 100000],
    ['gamesPlayedCount', 100000],
    ['testsCompletedCount', 100000],
    ['opticalReportsCount', 100000],
    ['dailyQuestionTarget', 10000],
    ['followersCount', 1000000],
    ['followingCount', 1000000],
  ];
  for (const [key, maxVal] of intFields) {
    const v = clampNonNegInt(user[key], maxVal);
    if (v !== undefined) {
      payload[key] = v;
    }
  }

  const normalizedUsername =
    user.username && typeof user.username === 'string'
      ? normalizeUsername(user.username)
      : '';
  if (normalizedUsername && isValidUsername(normalizedUsername)) {
    payload.username = normalizedUsername;
  }
  if (user.avatarConfig) {
    payload.avatarConfig = sanitizeRobiAvatarConfig(user.avatarConfig);
  }

  const leagueState = getUserEffectiveLeagueState(user);
  payload.leagueWeekKey = leagueState.weekKey;
  payload.activeLeague = leagueState.activeLeague;
  payload.weeklyLeagueScore = clampNonNegInt(leagueState.weeklyScore, 50000000) ?? 0;
  if (leagueState.lastWeekLeagueScore !== undefined) {
    payload.lastWeekLeagueScore = clampNonNegInt(leagueState.lastWeekLeagueScore, 50000000) ?? 0;
  }
  if (leagueState.lastWeekLeagueFrom) {
    payload.lastWeekLeagueFrom = leagueState.lastWeekLeagueFrom;
  }

  return payload;
}

export function mapFirestoreDocToUser(docSnap: DocumentSnapshot<DocumentData>): User | null {
  const data = docSnap.data();
  if (!data || typeof data.email !== 'string' || typeof data.name !== 'string') {
    return null;
  }
  return {
    id: typeof data.id === 'string' && data.id ? data.id : docSnap.id,
    firebaseUid: typeof data.firebaseUid === 'string' ? data.firebaseUid : docSnap.id,
    name: data.name,
    username: typeof data.username === 'string' ? data.username : undefined,
    email: data.email,
    grade: typeof data.grade === 'string' ? data.grade : '7. Sınıf',
    section: typeof data.section === 'string' ? data.section : undefined,
    school: typeof data.school === 'string' ? data.school : undefined,
    role:
      data.role === 'admin' || data.role === 'teacher'
        ? data.role
        : 'student',
    branch: typeof data.branch === 'string' ? data.branch : undefined,
    subscriptionTier:
      data.subscriptionTier === 'pro' || data.subscriptionTier === 'plus'
        ? data.subscriptionTier
        : 'free',
    avatarConfig: data.avatarConfig ? sanitizeRobiAvatarConfig(data.avatarConfig) : undefined,
    bio: typeof data.bio === 'string' ? data.bio : undefined,
    currentStreak: typeof data.currentStreak === 'number' ? data.currentStreak : undefined,
    longestStreak: typeof data.longestStreak === 'number' ? data.longestStreak : undefined,
    lastActiveDate: typeof data.lastActiveDate === 'string' ? data.lastActiveDate : undefined,
    streakDates: Array.isArray(data.streakDates) ? data.streakDates.filter((x): x is string => typeof x === 'string') : undefined,
    streakFreezes: typeof data.streakFreezes === 'number' ? data.streakFreezes : undefined,
    frozenDates: Array.isArray(data.frozenDates) ? data.frozenDates.filter((x): x is string => typeof x === 'string') : undefined,
    totalStudyMinutes: typeof data.totalStudyMinutes === 'number' ? data.totalStudyMinutes : undefined,
    pomodoroCount: typeof data.pomodoroCount === 'number' ? data.pomodoroCount : undefined,
    gamesPlayedCount: typeof data.gamesPlayedCount === 'number' ? data.gamesPlayedCount : undefined,
    testsCompletedCount: typeof data.testsCompletedCount === 'number' ? data.testsCompletedCount : undefined,
    opticalReportsCount: typeof data.opticalReportsCount === 'number' ? data.opticalReportsCount : undefined,
    dailyQuestionTarget: typeof data.dailyQuestionTarget === 'number' ? data.dailyQuestionTarget : undefined,
    followersCount: typeof data.followersCount === 'number' ? data.followersCount : undefined,
    followingCount: typeof data.followingCount === 'number' ? data.followingCount : undefined,
    leagueWeekKey: isValidLeagueWeekKey(data.leagueWeekKey) ? data.leagueWeekKey : undefined,
    activeLeague: isValidLeagueId(data.activeLeague) ? data.activeLeague : undefined,
    weeklyLeagueScore: typeof data.weeklyLeagueScore === 'number' ? data.weeklyLeagueScore : undefined,
    lastWeekLeagueScore: typeof data.lastWeekLeagueScore === 'number' ? data.lastWeekLeagueScore : undefined,
    lastWeekLeagueFrom: isValidLeagueId(data.lastWeekLeagueFrom) ? data.lastWeekLeagueFrom : undefined,
    authProvider: data.authProvider === 'google' ? 'google' : 'password',
    emailVerified: Boolean(data.emailVerified),
    emailVerifiedAt: typeof data.emailVerifiedAt === 'string' ? data.emailVerifiedAt : undefined,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
    lastLoginAt: typeof data.lastLoginAt === 'string' ? data.lastLoginAt : undefined,
  };
}

export async function getUserProfileFromFirestore(uid: string): Promise<User | null> {
  if (!uid) return null;
  try {
    await testFirestoreConnection();
    const cleanId = String(uid).trim();

    // 1. Direct document ID lookup
    const docRef = doc(db, 'users', cleanId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return mapFirestoreDocToUser(snap);
    }

    // 2. If current user is signed in with Firebase and has a different uid, check that doc
    if (auth.currentUser && auth.currentUser.uid && auth.currentUser.uid !== cleanId) {
      const curDocRef = doc(db, 'users', auth.currentUser.uid);
      const curSnap = await getDoc(curDocRef);
      if (curSnap.exists()) {
        const mapped = mapFirestoreDocToUser(curSnap);
        if (mapped && (mapped.id === cleanId || mapped.firebaseUid === cleanId || auth.currentUser.uid === cleanId)) {
          return mapped;
        }
      }
    }

    return null;
  } catch (err) {
    console.warn('Firestore user profile read skipped:', err);
    return null;
  }
}

export async function savePublicProfileToFirestore(user: User): Promise<void> {
  const targetDocId = (auth.currentUser?.uid || user.firebaseUid || user.id || '').slice(0, 128);
  if (!targetDocId) return;
  try {
    const publicPayload = buildPublicProfilePayload(user, targetDocId);
    await setDoc(doc(db, 'public_profiles', targetDocId), publicPayload, { merge: false });
  } catch (err) {
    console.warn('Firestore public_profiles sync skipped:', err);
  }
}

export async function saveUserProfileToFirestore(user: User): Promise<void> {
  const targetDocId = (auth.currentUser?.uid || user.firebaseUid || user.id || '').slice(0, 128);
  if (!targetDocId || !user.email) return;

  const docRef = doc(db, 'users', targetDocId);
  try {
    await testFirestoreConnection();
    const snap = await getDoc(docRef);
    const existingData = snap.exists() ? snap.data() : undefined;
    const existingCreatedAt = existingData?.createdAt as string | undefined;

    // Never allow client overwrite to drop server/firestore role or tier accidentally
    const safeUser: User = existingData
      ? {
          ...user,
          role:
            existingData.role === 'admin' ||
            existingData.role === 'teacher' ||
            existingData.role === 'student'
              ? existingData.role
              : user.role,
          subscriptionTier:
            existingData.subscriptionTier === 'pro' || existingData.subscriptionTier === 'plus' || existingData.subscriptionTier === 'free'
              ? existingData.subscriptionTier
              : user.subscriptionTier,
          email: typeof existingData.email === 'string' ? existingData.email : user.email,
        }
      : user;

    const payload = buildSanitizedFirestoreProfile(
      safeUser,
      existingCreatedAt,
      targetDocId
    );
    await setDoc(docRef, payload, { merge: false });
    await savePublicProfileToFirestore(safeUser);
  } catch (err) {
    console.error('Firestore save user profile error:', err);
    // Still attempt non-PII public profile mirror if users write failed
    await savePublicProfileToFirestore(user);
    throw err;
  }
}

export async function updateUserBioInFirestore(user: User, rawBio: string): Promise<string> {
  const cleanedBio = String(rawBio ?? '').trim().slice(0, 140);
  const targetDocId = (auth.currentUser?.uid || user.firebaseUid || user.id || '').slice(0, 128);
  if (!targetDocId || !auth.currentUser) {
    return cleanedBio;
  }

  await testFirestoreConnection();
  const updatedUser: User = { ...user, bio: cleanedBio };
  const updatedAt = new Date().toISOString().slice(0, 64);

  let usersSaved = false;
  let publicSaved = false;
  let lastError: unknown = null;

  try {
    await updateDoc(doc(db, 'users', targetDocId), { bio: cleanedBio });
    usersSaved = true;
  } catch {
    try {
      await saveUserProfileToFirestore(updatedUser);
      usersSaved = true;
      publicSaved = true;
    } catch (fallbackErr) {
      lastError = fallbackErr;
    }
  }

  if (!publicSaved) {
    try {
      await updateDoc(doc(db, 'public_profiles', targetDocId), {
        bio: cleanedBio,
        updatedAt,
      });
      publicSaved = true;
    } catch {
      try {
        const publicPayload = buildPublicProfilePayload(updatedUser, targetDocId);
        await setDoc(doc(db, 'public_profiles', targetDocId), publicPayload, { merge: false });
        publicSaved = true;
      } catch (pubFallbackErr) {
        if (!lastError) lastError = pubFallbackErr;
      }
    }
  }

  if (!usersSaved && !publicSaved && lastError) {
    throw lastError;
  }

  return cleanedBio;
}

export async function syncUserProfileToFirestore(user: User): Promise<void> {
  try {
    await saveUserProfileToFirestore(user);
  } catch (err) {
    console.warn('Firestore user profile sync warning:', err);
  }
}

export async function updateUserFieldsInFirestore(
  user: User,
  partial: Partial<User>
): Promise<User> {
  const merged: User = {
    ...user,
    ...partial,
  };
  await syncUserProfileToFirestore(merged);
  return merged;
}

export async function fetchAllFirestoreUsersForAdmin(): Promise<User[]> {
  if (!auth.currentUser) return [];
  const path = 'users';
  try {
    await testFirestoreConnection();
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snapshot = await getDocs(q);
    const list: User[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapFirestoreDocToUser(docSnap);
      if (mapped) list.push(mapped);
    });
    return list;
  } catch (err) {
    console.warn('Firestore admin user list read skipped:', err);
    return [];
  }
}

/**
 * Auth-gated real-time Firestore listener for Admin member roster.
 * Never writes back inside onSnapshot to prevent quota loops.
 */
export function subscribeToFirestoreUsers(
  onUsers: (users: User[]) => void,
  onError?: (err: Error) => void
): () => void {
  let unsubscribeSnapshot: (() => void) | null = null;
  let disposed = false;

  const unsubscribeAuth = onAuthStateChanged(auth, (fbUser) => {
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
    if (disposed || !fbUser) return;

    const path = 'users';
    const liveQuery = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    unsubscribeSnapshot = onSnapshot(
      liveQuery,
      (snapshot) => {
        if (disposed) return;
        const list: User[] = [];
        snapshot.forEach((docSnap) => {
          const mapped = mapFirestoreDocToUser(docSnap);
          if (mapped) list.push(mapped);
        });
        onUsers(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrappedErr: any) {
          onError?.(wrappedErr instanceof Error ? wrappedErr : new Error(String(error)));
        }
      }
    );
  });

  return () => {
    disposed = true;
    unsubscribeAuth();
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function syncUsersBatchToFirestore(usersList: User[]): Promise<void> {
  if (!auth.currentUser || !Array.isArray(usersList) || usersList.length === 0) return;
  try {
    await testFirestoreConnection();
    const existingSnapshot = await getDocs(collection(db, 'users'));
    const existingCreatedByDocId = new Map<string, string>();
    existingSnapshot.forEach((d) => {
      const createdAt = d.data()?.createdAt;
      if (typeof createdAt === 'string') {
        existingCreatedByDocId.set(d.id, createdAt);
      }
    });

    await Promise.all(
      usersList.slice(0, 200).map(async (u) => {
        if (!u?.email || !u?.id) return;
        const docId = (u.firebaseUid || u.id).slice(0, 128);
        const existingCreatedAt = existingCreatedByDocId.get(docId);
        const payload = buildSanitizedFirestoreProfile(u, existingCreatedAt);
        try {
          await setDoc(doc(db, 'users', docId), payload, { merge: false });
        } catch {
          // ignore per-doc permission skip
        }
      })
    );
  } catch {
    // ignore batch sync errors if caller is not Firebase admin
  }
}

export async function sendFirebaseVerificationEmailIfSignedIn(): Promise<{
  sent: boolean;
  alreadyVerified?: boolean;
  error?: string;
}> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    return { sent: false };
  }
  try {
    await reload(fbUser);
    if (fbUser.emailVerified) {
      return { sent: false, alreadyVerified: true };
    }
    await sendEmailVerification(fbUser);
    return { sent: true };
  } catch (err) {
    return { sent: false, error: mapFirebaseAuthError(err) };
  }
}

export async function updateFirebasePasswordIfSignedIn(
  currentPassword: string,
  newPassword: string
): Promise<{ updated: boolean; error?: string }> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.email) {
    return { updated: false };
  }
  const hasPasswordProvider = fbUser.providerData.some((p) => p.providerId === 'password');
  if (!hasPasswordProvider) {
    return { updated: false };
  }
  try {
    if (currentPassword) {
      const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
      await reauthenticateWithCredential(fbUser, cred);
    }
    await updatePassword(fbUser, newPassword);
    return { updated: true };
  } catch (err) {
    return { updated: false, error: mapFirebaseAuthError(err) };
  }
}

export async function registerWithEmailFirebase(params: {
  name: string;
  email: string;
  password: string;
  role?: 'student' | 'teacher';
  grade?: string;
  section?: string;
  school?: string;
  branch?: string;
  username?: string;
  rememberMe?: boolean;
}): Promise<{ user: User; token: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }

  const fbUser = cred.user;
  const token = await fbUser.getIdToken();

  const isCoreAdmin = ['cnarniz@gmail.com', 'admin@okulgo.com'].includes(cleanEmail);
  const newUser: User = {
    id: fbUser.uid,
    firebaseUid: fbUser.uid,
    name: params.name.trim() || 'Yeni Üye',
    email: cleanEmail,
    role: isCoreAdmin
      ? 'admin'
      : params.role === 'teacher'
      ? 'teacher'
      : 'student',
    grade: params.grade || '7. Sınıf',
    section: params.section,
    school: params.school,
    branch: params.branch,
    username: params.username,
    subscriptionTier: 'free',
    authProvider: 'password',
    emailVerified: Boolean(fbUser.emailVerified),
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  try {
    await saveUserProfileToFirestore(newUser);
  } catch (saveErr) {
    console.warn('Initial firestore profile write warning:', saveErr);
  }

  try {
    await sendEmailVerification(fbUser);
  } catch {
    // Non-fatal if verification sending encounters limit
  }

  const remember = params.rememberMe !== false;
  setAuthSession(token, newUser, remember);
  notifyLocalUsersUpdated('register');

  return { user: newUser, token };
}

export async function signInWithEmailFirebase(
  identifierOrEmail: string,
  password: string,
  rememberMe = true
): Promise<{ user: User; token: string }> {
  let emailToUse = identifierOrEmail.trim().toLowerCase();

  // If user passed @username or username without @, look up their email in Firestore users
  if (!emailToUse.includes('@')) {
    const cleanHandle = emailToUse.replace(/^@/, '');
    try {
      const q = query(collection(db, 'users'), limit(100));
      const snaps = await getDocs(q);
      for (const d of snaps.docs) {
        const data = d.data();
        if (data.username && String(data.username).toLowerCase() === cleanHandle && data.email) {
          emailToUse = String(data.email).toLowerCase();
          break;
        }
      }
    } catch {
      // ignore
    }
  }

  if (!emailToUse.includes('@')) {
    throw new Error('Lütfen geçerli bir e-posta adresi giriniz.');
  }

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, emailToUse, password);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }

  const fbUser = cred.user;
  const token = await fbUser.getIdToken();

  // Pull real live user profile from Firestore
  let firestoreUser = await getUserProfileFromFirestore(fbUser.uid);

  if (!firestoreUser) {
    const isCoreAdmin = ['cnarniz@gmail.com', 'admin@okulgo.com'].includes(emailToUse);
    const baseUser: User = {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      name: fbUser.displayName || emailToUse.split('@')[0] || 'okulGO Üyesi',
      email: emailToUse,
      role: isCoreAdmin ? 'admin' : 'student',
      grade: '7. Sınıf',
      subscriptionTier: 'free',
      authProvider: 'password',
      emailVerified: Boolean(fbUser.emailVerified),
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    try {
      await saveUserProfileToFirestore(baseUser);
      firestoreUser = baseUser;
    } catch {
      firestoreUser = baseUser;
    }
  } else {
    firestoreUser = {
      ...firestoreUser,
      lastLoginAt: new Date().toISOString(),
      emailVerified: Boolean(fbUser.emailVerified),
    };
    void saveUserProfileToFirestore(firestoreUser);
  }

  setAuthSession(token, firestoreUser, rememberMe);
  notifyLocalUsersUpdated('login');

  return { user: firestoreUser, token };
}

export async function signInWithGoogleAndSync(
  options: GoogleAuthSyncOptions = {}
): Promise<GoogleAuthSyncResult> {
  if (isIosInAppBrowser()) {
    throw new Error(
      'WhatsApp/Instagram gibi uygulama içi tarayıcılar Google girişini engeller. Sağ alttan bağlantıyı Safari’de açıp tekrar deneyin ya da alttaki E-posta/Şifre ile giriş yapın.'
    );
  }

  let credential;
  try {
    credential = await signInWithPopup(auth, googleProvider);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }

  const fbUser = credential.user;
  const idToken = await fbUser.getIdToken();
  const cleanEmail = (fbUser.email || '').trim().toLowerCase();

  // Pull existing user profile from real Firestore
  let existingProfile = await getUserProfileFromFirestore(fbUser.uid);
  let isNewUser = false;

  const isCoreAdmin = ['cnarniz@gmail.com', 'admin@okulgo.com'].includes(cleanEmail);

  if (!existingProfile) {
    isNewUser = true;
    const initialUser: User = {
      id: fbUser.uid,
      firebaseUid: fbUser.uid,
      name: fbUser.displayName || cleanEmail.split('@')[0] || 'okulGO Üyesi',
      email: cleanEmail,
      role: isCoreAdmin ? 'admin' : (options.role || 'student'),
      grade: options.grade || '7. Sınıf',
      section: options.section,
      school: options.school,
      branch: options.branch,
      username: options.username,
      subscriptionTier: 'free',
      authProvider: 'google',
      emailVerified: Boolean(fbUser.emailVerified),
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    try {
      await saveUserProfileToFirestore(initialUser);
      existingProfile = initialUser;
    } catch {
      existingProfile = initialUser;
    }
  } else {
    existingProfile = {
      ...existingProfile,
      lastLoginAt: new Date().toISOString(),
      emailVerified: Boolean(fbUser.emailVerified),
    };
    void saveUserProfileToFirestore(existingProfile);
  }

  try {
    if (options.school) {
      localStorage.setItem('okulgo_last_school', options.school);
    }
    if (existingProfile.grade) {
      localStorage.setItem('okulgo_last_grade', existingProfile.grade);
    }
    if (existingProfile.section) {
      localStorage.setItem('okulgo_last_section', existingProfile.section);
    }
  } catch {
    // ignore storage errors
  }

  const rememberMe = options.rememberMe !== false;
  setAuthSession(idToken, existingProfile, rememberMe);
  notifyLocalUsersUpdated(isNewUser ? 'register' : 'login');

  return {
    user: existingProfile,
    token: idToken,
    message: isNewUser ? 'Google ile okulGO hesabınız oluşturuldu!' : 'Google ile giriş başarılı!',
    isNewUser,
  };
}

export async function syncEmailAuthUserToFirestore(
  user: User,
  password: string,
  mode: 'register' | 'login'
): Promise<'synced' | 'provider-disabled' | 'error'> {
  if (!user?.email || !password || password.length < 6) return 'error';
  const cleanEmail = user.email.trim().toLowerCase();

  try {
    let fbUser = auth.currentUser;
    if (!fbUser || fbUser.email?.toLowerCase() !== cleanEmail) {
      if (mode === 'register') {
        try {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          fbUser = cred.user;
        } catch (createErr: unknown) {
          const code = (createErr as { code?: string })?.code || '';
          if (code === 'auth/email-already-in-use') {
            const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
            fbUser = cred.user;
          } else {
            throw createErr;
          }
        }
      } else {
        try {
          const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
          fbUser = cred.user;
        } catch (signInErr: unknown) {
          const code = (signInErr as { code?: string })?.code || '';
          if (
            code === 'auth/user-not-found' ||
            code === 'auth/invalid-credential' ||
            code === 'auth/invalid-login-credentials'
          ) {
            try {
              const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
              fbUser = cred.user;
            } catch {
              throw signInErr;
            }
          } else {
            throw signInErr;
          }
        }
      }
    }

    if (fbUser) {
      await syncUserProfileToFirestore({
        ...user,
        firebaseUid: user.firebaseUid || fbUser.uid,
      });
      return 'synced';
    }
    return 'error';
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      console.warn('Firebase Email/Password provider is not enabled; using server sync only.');
      return 'provider-disabled';
    }
    console.warn('Firebase email auth sync skipped:', code || err);
    return 'error';
  }
}

export function subscribeFirebaseAdminAuthState(
  callback: (state: { email: string | null; isSignedIn: boolean; emailVerified: boolean }) => void
): () => void {
  return onAuthStateChanged(auth, (fbUser) => {
    callback({
      email: fbUser?.email || null,
      isSignedIn: Boolean(fbUser),
      emailVerified: Boolean(fbUser?.emailVerified),
    });
  });
}

export async function adminUpdateUserInFirestore(targetUser: User): Promise<User> {
  const docId = (targetUser.firebaseUid || targetUser.id || '').slice(0, 128);
  if (!docId || !targetUser.email) {
    throw new Error('Geçerli kullanıcı kimliği bulunamadı.');
  }
  const docRef = doc(db, 'users', docId);
  const snap = await getDoc(docRef);
  const existingCreatedAt = snap.exists() ? (snap.data()?.createdAt as string | undefined) : undefined;
  const payload = buildSanitizedFirestoreProfile(targetUser, existingCreatedAt, docId);
  await setDoc(docRef, payload, { merge: false });
  await setDoc(doc(db, 'public_profiles', docId), buildPublicProfilePayload(targetUser, docId), { merge: false });
  return {
    ...targetUser,
    id: docId,
    firebaseUid: docId,
    createdAt: existingCreatedAt || targetUser.createdAt || new Date().toISOString(),
  };
}

export async function adminDeleteUserInFirestore(userId: string): Promise<void> {
  const docId = String(userId || '').trim().slice(0, 128);
  if (!docId) {
    throw new Error('Geçerli kullanıcı kimliği bulunamadı.');
  }
  await deleteDoc(doc(db, 'users', docId));
  try {
    await deleteDoc(doc(db, 'public_profiles', docId));
  } catch {
    // ignore missing public profile
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out errors
  }
}
