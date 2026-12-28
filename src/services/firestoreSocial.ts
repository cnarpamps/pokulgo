import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, db, computeUserTotalScore, savePublicProfileToFirestore } from '../firebase';
import type {
  DmContact,
  DmConversationSummary,
  DmMessage,
  FriendActivityEvent,
  FriendActivityType,
  LeaderboardEntry,
  PublicProfileDetail,
  PublicUserCard,
  RobiAvatarConfig,
  SocialAchievementComment,
  SocialAchievementPost,
  User,
  WeeklyChallengeMetric,
  WeeklyChallengeStatus,
  WeeklyFriendChallenge,
} from '../types';
import { computeAchievementBadges, computeUserStudyMinutes } from '../utils/streakStorage';
import { isValidUsername, normalizeUsername, sanitizeRobiAvatarConfig } from '../utils/robiAvatar';
import { getCurrentLeagueWeekKey, resolveEffectiveLeagueState } from '../utils/weeklyLeague';

function getCurrentUid(user?: User | null): string | null {
  return auth.currentUser?.uid || user?.firebaseUid || user?.id || null;
}

async function waitForFirebaseAuth(timeoutMs = 5000): Promise<FirebaseUser | null> {
  if (auth.currentUser) return auth.currentUser;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (fbUser: FirebaseUser | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      unsub();
      resolve(fbUser);
    };
    const timer = window.setTimeout(() => finish(auth.currentUser), timeoutMs);
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) finish(fbUser);
    });
  });
}

function getFriendlySocialError(err: unknown, fallback: string): string {
  const code = typeof (err as { code?: unknown })?.code === 'string' ? (err as { code: string }).code : '';
  if (code === 'permission-denied') {
    return 'Bu işlem için yetki doğrulanamadı. Oturumunu yenileyip tekrar dene.';
  }
  if (code === 'unavailable' || code === 'deadline-exceeded') {
    return 'Bağlantı geçici olarak kesildi. Lütfen tekrar dene.';
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

function getSafeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildConversationId(uidA: string, uidB: string): string {
  return [String(uidA).trim(), String(uidB).trim()].sort().join('__');
}

function mapPublicDocToCard(
  d: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined },
  myFollowingSet: Set<string> = new Set(),
  myFollowersSet: Set<string> = new Set()
): PublicUserCard | null {
  const data = d.data();
  if (!data || typeof data.name !== 'string') return null;
  const id = typeof data.id === 'string' && data.id ? data.id : d.id;
  const isFollowing = myFollowingSet.has(id);
  const isFollower = myFollowersSet.has(id);
  const lastSeenIso = typeof data.lastSeenAt === 'string' ? data.lastSeenAt : undefined;
  const isOnline = lastSeenIso ? Date.now() - new Date(lastSeenIso).getTime() < 5 * 60 * 1000 : false;
  return {
    id,
    name: data.name,
    username: typeof data.username === 'string' ? data.username : undefined,
    grade: typeof data.grade === 'string' ? data.grade : '7. Sınıf',
    section: typeof data.section === 'string' ? data.section : undefined,
    school: typeof data.school === 'string' ? data.school : undefined,
    role:
      data.role === 'admin' || data.role === 'teacher'
        ? data.role
        : 'student',
    branch: typeof data.branch === 'string' ? data.branch : undefined,
    subscriptionTier:
      data.subscriptionTier === 'pro' || data.subscriptionTier === 'plus' ? data.subscriptionTier : 'free',
    avatarConfig: data.avatarConfig ? sanitizeRobiAvatarConfig(data.avatarConfig) : undefined,
    totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
    totalStudyMinutes: typeof data.totalStudyMinutes === 'number' ? data.totalStudyMinutes : 0,
    bio: typeof data.bio === 'string' ? data.bio : undefined,
    followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
    followingCount: typeof data.followingCount === 'number' ? data.followingCount : 0,
    isFollowing,
    isFollower,
    isMutual: isFollowing && isFollower,
    isOnline,
    lastSeenAt: lastSeenIso,
  };
}

function mapCardToDmContact(card: PublicUserCard): DmContact {
  return {
    id: card.id,
    name: card.name,
    username: card.username,
    grade: card.grade,
    section: card.section,
    school: card.school,
    role: card.role,
    branch: card.branch,
    subscriptionTier: card.subscriptionTier,
    avatarConfig: card.avatarConfig,
    isOnline: card.isOnline,
    lastSeenAt: card.lastSeenAt,
  };
}

async function fetchFollowSets(myUid: string | null): Promise<{
  followingSet: Set<string>;
  followersSet: Set<string>;
}> {
  const followingSet = new Set<string>();
  const followersSet = new Set<string>();
  const fbUser = auth.currentUser || (await waitForFirebaseAuth(2000));
  const resolvedUid = fbUser?.uid || myUid;
  if (!resolvedUid || !fbUser) return { followingSet, followersSet };
  try {
    const [outSnap, inSnap] = await Promise.all([
      getDocs(query(collection(db, 'follows'), where('followerId', '==', resolvedUid))),
      getDocs(query(collection(db, 'follows'), where('followingId', '==', resolvedUid))),
    ]);
    outSnap.forEach((docSnap) => {
      const fid = docSnap.data()?.followingId;
      if (typeof fid === 'string') followingSet.add(fid);
    });
    inSnap.forEach((docSnap) => {
      const fid = docSnap.data()?.followerId;
      if (typeof fid === 'string') followersSet.add(fid);
    });
  } catch (err) {
    console.warn('Follow sets fetch warning:', err);
  }
  return { followingSet, followersSet };
}

/**
 * Checks if a username is available across public_profiles in Firestore.
 */
export async function checkUsernameAvailableInFirestore(
  rawUsername: string,
  excludeUserId?: string
): Promise<{ valid: boolean; available: boolean; message: string }> {
  const clean = normalizeUsername(rawUsername);
  if (!clean || !isValidUsername(clean)) {
    return {
      valid: false,
      available: false,
      message: 'Sadece küçük harf, rakam, nokta (.) ve alt çizgi (_) kullanabilirsin (3-24 karakter).',
    };
  }
  if (!auth.currentUser) {
    return { valid: true, available: true, message: `@${clean} kullanıma hazır!` };
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'public_profiles'), where('username', '==', clean), limit(5))
    );
    const conflict = snap.docs.some((d) => d.id !== excludeUserId && d.data()?.id !== excludeUserId);
    if (conflict) {
      return {
        valid: true,
        available: false,
        message: `@${clean} kullanıcı adı başka bir üye tarafından kullanılıyor.`,
      };
    }
    return { valid: true, available: true, message: `@${clean} kullanılabilir!` };
  } catch {
    return { valid: true, available: true, message: `@${clean} kullanıma hazır.` };
  }
}

/**
 * Searches non-PII public_profiles by @username or display name (min 2 chars).
 */
export async function searchPublicUsersInFirestore(
  rawQuery: string,
  currentUser?: User | null
): Promise<PublicUserCard[]> {
  const cleaned = rawQuery.trim().replace(/^@+/, '').toLocaleLowerCase('tr-TR');
  if (cleaned.length < 2) return [];
  const fbUser = auth.currentUser || (await waitForFirebaseAuth(2500));
  if (!fbUser) return [];

  const myUid = fbUser.uid || getCurrentUid(currentUser);
  try {
    const [profilesSnap, { followingSet, followersSet }] = await Promise.all([
      getDocs(query(collection(db, 'public_profiles'), limit(200))),
      fetchFollowSets(myUid),
    ]);

    const matches: PublicUserCard[] = [];
    profilesSnap.forEach((docSnap) => {
      const card = mapPublicDocToCard(docSnap, followingSet, followersSet);
      if (!card) return;
      if (myUid && card.id === myUid) return;
      const usernameL = (card.username || '').toLocaleLowerCase('tr-TR');
      const nameL = (card.name || '').toLocaleLowerCase('tr-TR');
      const schoolL = (card.school || '').toLocaleLowerCase('tr-TR');
      if (usernameL.includes(cleaned) || nameL.includes(cleaned) || schoolL.includes(cleaned)) {
        matches.push(card);
      }
    });

    // Prioritize exact / prefix username matches
    matches.sort((a, b) => {
      const au = (a.username || '').toLocaleLowerCase('tr-TR');
      const bu = (b.username || '').toLocaleLowerCase('tr-TR');
      const aScore = au === cleaned ? 0 : au.startsWith(cleaned) ? 1 : a.name.toLocaleLowerCase('tr-TR').startsWith(cleaned) ? 2 : 3;
      const bScore = bu === cleaned ? 0 : bu.startsWith(cleaned) ? 1 : b.name.toLocaleLowerCase('tr-TR').startsWith(cleaned) ? 2 : 3;
      if (aScore !== bScore) return aScore - bScore;
      return b.totalScore - a.totalScore;
    });

    return matches.slice(0, 25);
  } catch (err) {
    console.warn('Firestore user search failed:', err);
    return [];
  }
}

export async function searchDmContactsInFirestore(
  rawQuery: string,
  currentUser?: User | null
): Promise<DmContact[]> {
  const cards = await searchPublicUsersInFirestore(rawQuery, currentUser);
  return cards.map(mapCardToDmContact);
}

/**
 * Fetches public leaderboard from Firestore public_profiles (no PII).
 */
export async function fetchLeaderboardFromFirestore(): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  try {
    const currentWeekKey = getCurrentLeagueWeekKey();
    const snap = await getDocs(
      query(collection(db, 'public_profiles'), orderBy('totalScore', 'desc'), limit(100))
    );
    const list: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data || typeof data.name !== 'string') return;
      const pomodoroCount = typeof data.pomodoroCount === 'number' ? data.pomodoroCount : 0;
      const gamesPlayedCount = typeof data.gamesPlayedCount === 'number' ? data.gamesPlayedCount : 0;
      const testsCompletedCount = typeof data.testsCompletedCount === 'number' ? data.testsCompletedCount : 0;
      const lifetimeScore = computeUserTotalScore({
        pomodoroCount,
        gamesPlayedCount,
        testsCompletedCount,
      });
      const leagueState = resolveEffectiveLeagueState(
        {
          leagueWeekKey: typeof data.leagueWeekKey === 'string' ? data.leagueWeekKey : undefined,
          activeLeague: typeof data.activeLeague === 'string' ? data.activeLeague : undefined,
          weeklyLeagueScore:
            typeof data.weeklyLeagueScore === 'number' ? data.weeklyLeagueScore : undefined,
          lastWeekLeagueScore:
            typeof data.lastWeekLeagueScore === 'number' ? data.lastWeekLeagueScore : undefined,
          lastWeekLeagueFrom:
            typeof data.lastWeekLeagueFrom === 'string' ? data.lastWeekLeagueFrom : undefined,
          lifetimeScore,
        },
        currentWeekKey
      );
      list.push({
        rank: 0,
        id: typeof data.id === 'string' && data.id ? data.id : docSnap.id,
        name: data.name,
        username: typeof data.username === 'string' ? data.username : undefined,
        grade: typeof data.grade === 'string' ? data.grade : '7. Sınıf',
        section: typeof data.section === 'string' && data.section.trim() ? data.section.trim() : undefined,
        school: typeof data.school === 'string' && data.school.trim() ? data.school.trim() : undefined,
        role:
          data.role === 'admin' || data.role === 'teacher'
            ? data.role
            : 'student',
        subscriptionTier:
          data.subscriptionTier === 'pro' || data.subscriptionTier === 'plus'
            ? data.subscriptionTier
            : 'free',
        avatarConfig: data.avatarConfig ? sanitizeRobiAvatarConfig(data.avatarConfig) : undefined,
        pomodoroCount,
        gamesPlayedCount,
        testsCompletedCount,
        totalScore: leagueState.weeklyScore,
        activeLeague: leagueState.activeLeague,
        targetLeague: leagueState.transition.targetLeague,
        transitionStatus: leagueState.transition.status,
        lifetimeScore,
        isMonthlyProWinner: false,
      });
    });
    list.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return (b.lifetimeScore || 0) - (a.lifetimeScore || 0);
    });
    return list.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
      isMonthlyProWinner: idx === 0 && entry.totalScore > 0,
    }));
  } catch (err) {
    console.warn('Firestore leaderboard read warning:', err);
    return [];
  }
}

export async function fetchPublicProfileDetailFromFirestore(
  targetUserId: string,
  currentUser?: User | null
): Promise<{ profile: PublicProfileDetail; posts: SocialAchievementPost[] } | null> {
  if (!targetUserId) return null;
  const myUid = getCurrentUid(currentUser);
  const resolvedTargetId = targetUserId === 'me' && myUid ? myUid : targetUserId;

  if (!auth.currentUser) return null;
  try {
    const [profileSnap, { followingSet, followersSet }, targetInSnap, targetOutSnap, postsSnap, leaderboard] =
      await Promise.all([
        getDoc(doc(db, 'public_profiles', resolvedTargetId)),
        fetchFollowSets(myUid),
        getDocs(query(collection(db, 'follows'), where('followingId', '==', resolvedTargetId))),
        getDocs(query(collection(db, 'follows'), where('followerId', '==', resolvedTargetId))),
        getDocs(query(collection(db, 'social_posts'), where('authorId', '==', resolvedTargetId))),
        fetchLeaderboardFromFirestore(),
      ]);

    if (!profileSnap.exists()) return null;
    const data = profileSnap.data();
    if (!data) return null;

    const card = mapPublicDocToCard({ id: profileSnap.id, data: () => data }, followingSet, followersSet);
    if (!card) return null;

    const followersCount = targetInSnap.size;
    const followingCount = targetOutSnap.size;
    const currentStreak = typeof data.currentStreak === 'number' ? data.currentStreak : 0;
    const longestStreak = typeof data.longestStreak === 'number' ? data.longestStreak : currentStreak;
    const pomodoroCount = typeof data.pomodoroCount === 'number' ? data.pomodoroCount : 0;
    const gamesPlayedCount = typeof data.gamesPlayedCount === 'number' ? data.gamesPlayedCount : 0;
    const testsCompletedCount = typeof data.testsCompletedCount === 'number' ? data.testsCompletedCount : 0;
    const opticalReportsCount = typeof data.opticalReportsCount === 'number' ? data.opticalReportsCount : 0;
    const totalStudyMinutes =
      typeof data.totalStudyMinutes === 'number'
        ? data.totalStudyMinutes
        : pomodoroCount * 25 + testsCompletedCount * 10 + gamesPlayedCount * 5;

    const fakeUserForBadges: User = {
      id: card.id,
      name: card.name,
      email: '',
      grade: card.grade,
      role: card.role,
      subscriptionTier: card.subscriptionTier,
      pomodoroCount,
      gamesPlayedCount,
      testsCompletedCount,
      opticalReportsCount,
      totalStudyMinutes,
      followersCount,
      followingCount,
      currentStreak,
      longestStreak,
    };

    const achievements = computeAchievementBadges({
      user: fakeUserForBadges,
      streak: {
        currentStreak,
        longestStreak,
        streakDates: [],
        streakFreezes: 1,
        frozenDates: [],
      },
      opticalReportsCount,
      followingCount,
      studyMinutesOverride: totalStudyMinutes,
    });

    const rankEntry = leaderboard.find((l) => l.id === card.id);
    const posts: SocialAchievementPost[] = [];
    postsSnap.forEach((pSnap) => {
      const mapped = mapPostDoc(pSnap, myUid, followingSet, followersSet);
      if (mapped) posts.push(mapped);
    });
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      profile: {
        ...card,
        followersCount,
        followingCount,
        pomodoroCount,
        gamesPlayedCount,
        testsCompletedCount,
        opticalReportsCount,
        totalQuestionsSolved: 0,
        currentStreak,
        longestStreak,
        rank: rankEntry?.rank || leaderboard.length + 1,
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
        achievements,
        postsCount: posts.length,
      },
      posts,
    };
  } catch (err) {
    console.warn('Firestore public profile detail read warning:', err);
    return null;
  }
}

export async function toggleFollowInFirestore(
  targetUserId: string,
  currentUser: User
): Promise<{
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
  message: string;
}> {
  const fbUser = await waitForFirebaseAuth(4000);
  if (!fbUser) {
    throw new Error('Takip etmek için hesabına yeniden giriş yapmalısın.');
  }
  const myUid = fbUser.uid;
  const cleanTargetId = String(targetUserId || '').trim();
  if (!cleanTargetId) {
    throw new Error('Geçersiz kullanıcı.');
  }
  if (myUid === cleanTargetId) {
    throw new Error('Kendini takip edemezsin.');
  }

  try {
    // Ensure caller's own public profile exists for accurate counts & visibility
    void savePublicProfileToFirestore({ ...currentUser, id: myUid, firebaseUid: myUid });

    const followId = `${myUid}__${cleanTargetId}`;
    const followRef = doc(db, 'follows', followId);
    const [existing, legacySnap] = await Promise.all([
      getDoc(followRef),
      getDocs(
        query(
          collection(db, 'follows'),
          where('followerId', '==', myUid),
          where('followingId', '==', cleanTargetId)
        )
      ),
    ]);

    let isFollowing = false;
    if (existing.exists() || !legacySnap.empty) {
      const deletions: Promise<void>[] = [];
      if (existing.exists()) deletions.push(deleteDoc(followRef));
      legacySnap.forEach((d) => {
        if (d.id !== followId) deletions.push(deleteDoc(d.ref));
      });
      await Promise.all(deletions);
      isFollowing = false;
    } else {
      await setDoc(followRef, {
        id: followId,
        followerId: myUid,
        followingId: cleanTargetId,
        createdAt: new Date().toISOString(),
      });
      isFollowing = true;
    }

    const [targetInSnap, myOutSnap] = await Promise.all([
      getDocs(query(collection(db, 'follows'), where('followingId', '==', cleanTargetId))),
      getDocs(query(collection(db, 'follows'), where('followerId', '==', myUid))),
    ]);

    const followersCount = targetInSnap.size;
    const followingCount = myOutSnap.size;

    await Promise.allSettled([
      updateDoc(doc(db, 'public_profiles', cleanTargetId), { followersCount }),
      updateDoc(doc(db, 'public_profiles', myUid), { followingCount }),
    ]);

    return {
      isFollowing,
      followersCount,
      followingCount,
      message: isFollowing ? 'Takip edildi!' : 'Takipten çıkıldı.',
    };
  } catch (err) {
    throw new Error(getFriendlySocialError(err, 'Takip işlemi tamamlanamadı.'));
  }
}

export async function fetchConnectionsFromFirestore(
  targetUserId: string,
  type: 'followers' | 'following',
  currentUser?: User | null
): Promise<PublicUserCard[]> {
  if (!auth.currentUser) return [];
  const myUid = getCurrentUid(currentUser);
  const resolvedTargetId = targetUserId === 'me' && myUid ? myUid : targetUserId;

  try {
    const field = type === 'followers' ? 'followingId' : 'followerId';
    const pickField = type === 'followers' ? 'followerId' : 'followingId';
    const [edgesSnap, { followingSet, followersSet }] = await Promise.all([
      getDocs(query(collection(db, 'follows'), where(field, '==', resolvedTargetId))),
      fetchFollowSets(myUid),
    ]);

    const peerIds = new Set<string>();
    edgesSnap.forEach((d) => {
      const val = d.data()?.[pickField];
      if (typeof val === 'string') peerIds.add(val);
    });

    if (peerIds.size === 0) return [];
    const results: PublicUserCard[] = [];
    await Promise.all(
      Array.from(peerIds)
        .slice(0, 50)
        .map(async (uid) => {
          const pSnap = await getDoc(doc(db, 'public_profiles', uid));
          if (pSnap.exists()) {
            const card = mapPublicDocToCard(
              { id: pSnap.id, data: () => pSnap.data() },
              followingSet,
              followersSet
            );
            if (card) results.push(card);
          }
        })
    );
    return results;
  } catch (err) {
    console.warn('Firestore connections fetch warning:', err);
    return [];
  }
}

function mapPostDoc(
  pSnap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined },
  myUid: string | null,
  followingSet: Set<string>,
  followersSet: Set<string>
): SocialAchievementPost | null {
  const data = pSnap.data();
  if (!data || typeof data.authorId !== 'string' || typeof data.achievementTitle !== 'string') {
    return null;
  }
  const likedBy: string[] = Array.isArray(data.likedBy)
    ? data.likedBy.filter((x): x is string => typeof x === 'string')
    : [];
  const comments: SocialAchievementComment[] = Array.isArray(data.comments)
    ? data.comments
        .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
        .map((c) => ({
          id: String(c.id || getSafeDocId('c')),
          authorId: String(c.authorId || ''),
          authorName: String(c.authorName || 'Üye'),
          authorUsername: typeof c.authorUsername === 'string' ? c.authorUsername : undefined,
          authorAvatarConfig: c.authorAvatarConfig
            ? sanitizeRobiAvatarConfig(c.authorAvatarConfig as RobiAvatarConfig)
            : undefined,
          authorTier: c.authorTier === 'pro' || c.authorTier === 'plus' ? c.authorTier : 'free',
          text: String(c.text || ''),
          createdAt: String(c.createdAt || new Date().toISOString()),
        }))
    : [];

  const isFollowing = followingSet.has(data.authorId);
  const isFollower = followersSet.has(data.authorId);

  return {
    id: typeof data.id === 'string' && data.id ? data.id : pSnap.id,
    authorId: data.authorId,
    author: {
      id: data.authorId,
      name: String(data.authorName || 'okulGO Üyesi'),
      username: typeof data.authorUsername === 'string' ? data.authorUsername : undefined,
      grade: String(data.authorGrade || '7. Sınıf'),
      role:
        data.authorRole === 'admin' || data.authorRole === 'teacher'
          ? data.authorRole
          : 'student',
      subscriptionTier: data.authorTier === 'pro' || data.authorTier === 'plus' ? data.authorTier : 'free',
      avatarConfig: data.authorAvatarConfig
        ? sanitizeRobiAvatarConfig(data.authorAvatarConfig as RobiAvatarConfig)
        : undefined,
      totalScore: 0,
      totalStudyMinutes: 0,
      followersCount: 0,
      followingCount: 0,
      isFollowing,
      isFollower,
      isMutual: isFollowing && isFollower,
      isOnline: false,
    },
    achievementId: String(data.achievementId || ''),
    achievementTitle: data.achievementTitle,
    achievementDescription: String(data.achievementDescription || ''),
    achievementCategory:
      data.achievementCategory === 'streak' ||
      data.achievementCategory === 'exam' ||
      data.achievementCategory === 'league' ||
      data.achievementCategory === 'social'
        ? data.achievementCategory
        : 'study',
    statHighlight: String(data.statHighlight || ''),
    caption: String(data.caption || ''),
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : likedBy.length,
    isLikedByMe: Boolean(myUid && likedBy.includes(myUid)),
    commentsCount: typeof data.commentsCount === 'number' ? data.commentsCount : comments.length,
    comments,
    createdAt: String(data.createdAt || new Date().toISOString()),
  };
}

export async function fetchSocialPostsFromFirestore(
  filterMode: 'all' | 'following',
  currentUser?: User | null
): Promise<SocialAchievementPost[]> {
  if (!auth.currentUser) return [];
  const myUid = getCurrentUid(currentUser);
  try {
    const [snap, { followingSet, followersSet }] = await Promise.all([
      getDocs(query(collection(db, 'social_posts'), orderBy('createdAt', 'desc'), limit(60))),
      fetchFollowSets(myUid),
    ]);

    const list: SocialAchievementPost[] = [];
    snap.forEach((docSnap) => {
      const post = mapPostDoc(docSnap, myUid, followingSet, followersSet);
      if (!post) return;
      if (filterMode === 'following') {
        if (post.authorId === myUid || followingSet.has(post.authorId)) {
          list.push(post);
        }
      } else {
        list.push(post);
      }
    });
    return list;
  } catch (err) {
    console.warn('Firestore social posts read warning:', err);
    return [];
  }
}

export async function createSocialPostInFirestore(params: {
  user: User;
  achievementId: string;
  achievementTitle: string;
  achievementDescription: string;
  achievementCategory: 'streak' | 'study' | 'exam' | 'league' | 'social';
  statHighlight?: string;
  caption?: string;
}): Promise<SocialAchievementPost> {
  const uid = getCurrentUid(params.user);
  if (!uid || !auth.currentUser) {
    throw new Error('Paylaşım yapmak için giriş yapmalısın.');
  }

  const postId = getSafeDocId('post');
  const createdAt = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: postId,
    authorId: uid,
    authorName: String(params.user.name || 'okulGO Üyesi').slice(0, 100),
    authorGrade: String(params.user.grade || '7. Sınıf').slice(0, 40),
    authorRole:
      params.user.role === 'admin' || params.user.role === 'teacher'
        ? params.user.role
        : 'student',
    authorTier:
      params.user.subscriptionTier === 'pro' || params.user.subscriptionTier === 'plus'
        ? params.user.subscriptionTier
        : 'free',
    achievementId: params.achievementId.slice(0, 100),
    achievementTitle: params.achievementTitle.slice(0, 140),
    achievementDescription: params.achievementDescription.slice(0, 300),
    achievementCategory: params.achievementCategory,
    statHighlight: (params.statHighlight || '').slice(0, 80),
    caption: (params.caption || '').trim().slice(0, 280),
    likedBy: [],
    likesCount: 0,
    comments: [],
    commentsCount: 0,
    createdAt,
  };
  if (params.user.username) {
    payload.authorUsername = params.user.username.slice(0, 32);
  }
  if (params.user.avatarConfig) {
    payload.authorAvatarConfig = sanitizeRobiAvatarConfig(params.user.avatarConfig);
  }

  await setDoc(doc(db, 'social_posts', postId), payload);
  void savePublicProfileToFirestore(params.user);

  return {
    id: postId,
    authorId: uid,
    author: {
      id: uid,
      name: params.user.name,
      username: params.user.username,
      grade: params.user.grade,
      role: params.user.role || 'student',
      subscriptionTier: params.user.subscriptionTier || 'free',
      avatarConfig: params.user.avatarConfig,
      totalScore: computeUserTotalScore(params.user),
      totalStudyMinutes: computeUserStudyMinutes(params.user),
      followersCount: params.user.followersCount || 0,
      followingCount: params.user.followingCount || 0,
      isFollowing: false,
      isFollower: false,
      isMutual: false,
      isOnline: true,
    },
    achievementId: params.achievementId,
    achievementTitle: params.achievementTitle,
    achievementDescription: params.achievementDescription,
    achievementCategory: params.achievementCategory,
    statHighlight: params.statHighlight || '',
    caption: (params.caption || '').trim(),
    likesCount: 0,
    isLikedByMe: false,
    commentsCount: 0,
    comments: [],
    createdAt,
  };
}

export async function toggleLikeSocialPostInFirestore(
  postId: string,
  currentUser: User
): Promise<{ likedByMe: boolean; likesCount: number } | null> {
  const uid = getCurrentUid(currentUser);
  if (!uid || !auth.currentUser) return null;
  const ref = doc(db, 'social_posts', postId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  const likedBy: string[] = Array.isArray(data?.likedBy)
    ? data.likedBy.filter((x): x is string => typeof x === 'string')
    : [];
  const already = likedBy.includes(uid);
  const nextLiked = already ? likedBy.filter((id) => id !== uid) : [...likedBy, uid].slice(-500);
  await updateDoc(ref, {
    likedBy: nextLiked,
    likesCount: nextLiked.length,
  });
  return { likedByMe: !already, likesCount: nextLiked.length };
}

export async function addCommentSocialPostInFirestore(
  postId: string,
  currentUser: User,
  text: string
): Promise<SocialAchievementComment | null> {
  const uid = getCurrentUid(currentUser);
  if (!uid || !auth.currentUser) return null;
  const ref = doc(db, 'social_posts', postId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  const prevComments = Array.isArray(data?.comments) ? data.comments : [];

  const newComment: SocialAchievementComment = {
    id: getSafeDocId('c'),
    authorId: uid,
    authorName: String(currentUser.name || 'okulGO Üyesi').slice(0, 100),
    authorUsername: currentUser.username ? currentUser.username.slice(0, 32) : undefined,
    authorAvatarConfig: currentUser.avatarConfig
      ? sanitizeRobiAvatarConfig(currentUser.avatarConfig)
      : undefined,
    authorTier:
      currentUser.subscriptionTier === 'pro' || currentUser.subscriptionTier === 'plus'
        ? currentUser.subscriptionTier
        : 'free',
    text: text.trim().slice(0, 220),
    createdAt: new Date().toISOString(),
  };

  const firestoreComment: Record<string, unknown> = {
    id: newComment.id,
    authorId: newComment.authorId,
    authorName: newComment.authorName,
    authorTier: newComment.authorTier,
    text: newComment.text,
    createdAt: newComment.createdAt,
  };
  if (newComment.authorUsername) firestoreComment.authorUsername = newComment.authorUsername;
  if (newComment.authorAvatarConfig) firestoreComment.authorAvatarConfig = newComment.authorAvatarConfig;

  const nextComments = [...prevComments, firestoreComment].slice(-150);
  await updateDoc(ref, {
    comments: nextComments,
    commentsCount: nextComments.length,
  });
  return newComment;
}

export async function deleteSocialPostInFirestore(postId: string): Promise<void> {
  if (!auth.currentUser) return;
  await deleteDoc(doc(db, 'social_posts', postId));
}

// ============================================================
// DIRECT MESSAGES (DM) — REAL-TIME FIRESTORE
// ============================================================

function userToParticipantSummary(user: User | DmContact | PublicUserCard): Record<string, unknown> {
  const summary: Record<string, unknown> = {
    id: user.id,
    name: String(user.name || 'Üye').slice(0, 100),
    grade: String(user.grade || '7. Sınıf').slice(0, 40),
    role:
      user.role === 'admin' || user.role === 'teacher'
        ? user.role
        : 'student',
    subscriptionTier:
      user.subscriptionTier === 'pro' || user.subscriptionTier === 'plus'
        ? user.subscriptionTier
        : 'free',
  };
  if (user.username) summary.username = user.username;
  if (user.section) summary.section = user.section;
  if (user.school) summary.school = user.school;
  if (user.branch) summary.branch = user.branch;
  if (user.avatarConfig) summary.avatarConfig = sanitizeRobiAvatarConfig(user.avatarConfig);
  return summary;
}

function mapConvDocToSummary(
  docSnap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined },
  myUid: string
): DmConversationSummary | null {
  const data = docSnap.data();
  if (!data || !Array.isArray(data.participantIds) || data.participantIds.length !== 2) return null;
  const pIds = data.participantIds as [string, string];
  const otherUid = pIds[0] === myUid ? pIds[1] : pIds[0];
  const participants = (data.participants || {}) as Record<string, Record<string, unknown>>;
  const otherRaw = participants[otherUid] || {};
  const unreadBy = (data.unreadBy || {}) as Record<string, number>;

  const otherUser: DmContact = {
    id: otherUid,
    name: typeof otherRaw.name === 'string' ? otherRaw.name : 'okulGO Üyesi',
    username: typeof otherRaw.username === 'string' ? otherRaw.username : undefined,
    grade: typeof otherRaw.grade === 'string' ? otherRaw.grade : '7. Sınıf',
    section: typeof otherRaw.section === 'string' ? otherRaw.section : undefined,
    school: typeof otherRaw.school === 'string' ? otherRaw.school : undefined,
    role:
      otherRaw.role === 'admin' || otherRaw.role === 'teacher'
        ? otherRaw.role
        : 'student',
    branch: typeof otherRaw.branch === 'string' ? otherRaw.branch : undefined,
    subscriptionTier:
      otherRaw.subscriptionTier === 'pro' || otherRaw.subscriptionTier === 'plus'
        ? otherRaw.subscriptionTier
        : 'free',
    avatarConfig: otherRaw.avatarConfig
      ? sanitizeRobiAvatarConfig(otherRaw.avatarConfig as RobiAvatarConfig)
      : undefined,
    isOnline: false,
  };

  return {
    id: docSnap.id,
    participantIds: pIds,
    otherUser,
    lastMessageText: typeof data.lastMessageText === 'string' ? data.lastMessageText : '',
    lastMessageHasImage: Boolean(data.lastMessageHasImage),
    lastMessageSenderId: typeof data.lastMessageSenderId === 'string' ? data.lastMessageSenderId : undefined,
    lastMessageAt: typeof data.lastMessageAt === 'string' ? data.lastMessageAt : String(data.createdAt || ''),
    unreadCount: Math.max(0, Number(unreadBy[myUid]) || 0),
  };
}

export async function fetchDmConversationsFromFirestore(
  currentUser: User
): Promise<{ conversations: DmConversationSummary[]; unreadCount: number }> {
  const fbUser = auth.currentUser || (await waitForFirebaseAuth(4000));
  const myUid = fbUser?.uid || getCurrentUid(currentUser);
  if (!myUid || !fbUser) return { conversations: [], unreadCount: 0 };
  try {
    const snap = await getDocs(
      query(collection(db, 'dm_conversations'), where('participantIds', 'array-contains', myUid))
    );
    const list: DmConversationSummary[] = [];
    let unread = 0;
    snap.forEach((docSnap) => {
      const s = mapConvDocToSummary(docSnap, myUid);
      if (s) {
        list.push(s);
        unread += s.unreadCount;
      }
    });
    list.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
    return { conversations: list, unreadCount: unread };
  } catch (err) {
    console.warn('Firestore DM conversations read warning:', err);
    return { conversations: [], unreadCount: 0 };
  }
}

export function subscribeDmConversationsFromFirestore(
  myUid: string,
  onUpdate: (conversations: DmConversationSummary[], unreadCount: number) => void,
  onError?: (message: string) => void
): () => void {
  let snapUnsub: (() => void) | null = null;
  let cancelled = false;

  const attach = (activeUid: string) => {
    if (snapUnsub) {
      snapUnsub();
      snapUnsub = null;
    }
    if (cancelled || !activeUid) return;
    const q = query(
      collection(db, 'dm_conversations'),
      where('participantIds', 'array-contains', activeUid)
    );
    snapUnsub = onSnapshot(
      q,
      (snap) => {
        const list: DmConversationSummary[] = [];
        let unread = 0;
        snap.forEach((docSnap) => {
          const s = mapConvDocToSummary(docSnap, activeUid);
          if (s) {
            list.push(s);
            unread += s.unreadCount;
          }
        });
        list.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
        onUpdate(list, unread);
      },
      (err) => {
        console.warn('Firestore DM live listener warning:', err);
        onError?.(getFriendlySocialError(err, 'Mesaj listesi yenilenemedi.'));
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
    } else if (snapUnsub) {
      snapUnsub();
      snapUnsub = null;
    }
  });

  // Reference parameter to satisfy callers passing cached uid
  void myUid;

  return () => {
    cancelled = true;
    authUnsub();
    if (snapUnsub) snapUnsub();
  };
}

export async function getOrCreateDmConversationInFirestore(
  currentUser: User,
  targetUserId: string
): Promise<DmConversationSummary> {
  const fbUser = await waitForFirebaseAuth(4000);
  if (!fbUser) {
    throw new Error('Mesaj göndermek için hesabına yeniden giriş yapmalısın.');
  }
  const myUid = fbUser.uid;
  const cleanTargetId = String(targetUserId || '').trim();
  if (!cleanTargetId) {
    throw new Error('Geçersiz alıcı.');
  }
  if (myUid === cleanTargetId) {
    throw new Error('Kendine mesaj gönderemezsin.');
  }

  try {
    // Make sure current user's public profile exists so peer can reply & find them
    void savePublicProfileToFirestore({ ...currentUser, id: myUid, firebaseUid: myUid });

    const convId = buildConversationId(myUid, cleanTargetId);
    const convRef = doc(db, 'dm_conversations', convId);
    const existing = await getDoc(convRef);
    if (existing.exists()) {
      const mapped = mapConvDocToSummary({ id: existing.id, data: () => existing.data() }, myUid);
      if (mapped) return mapped;
    }

    const peerSnap = await getDoc(doc(db, 'public_profiles', cleanTargetId));
    if (!peerSnap.exists()) {
      throw new Error('Bu kullanıcının genel profili henüz hazır değil.');
    }
    const peerCard = mapPublicDocToCard({ id: peerSnap.id, data: () => peerSnap.data() });
    if (!peerCard) {
      throw new Error('Kullanıcı bilgileri okunamadı.');
    }

    const nowIso = new Date().toISOString();
    const participantIds = [myUid, cleanTargetId].sort() as [string, string];
    const payload = {
      id: convId,
      participantIds,
      participants: {
        [myUid]: userToParticipantSummary({ ...currentUser, id: myUid }),
        [cleanTargetId]: userToParticipantSummary(peerCard),
      },
      lastMessageText: '',
      lastMessageHasImage: false,
      lastMessageSenderId: myUid,
      lastMessageAt: nowIso,
      unreadBy: {
        [myUid]: 0,
        [cleanTargetId]: 0,
      },
      createdAt: nowIso,
    };

    await setDoc(convRef, payload);
    return {
      id: convId,
      participantIds,
      otherUser: mapCardToDmContact(peerCard),
      lastMessageText: '',
      lastMessageHasImage: false,
      lastMessageSenderId: myUid,
      lastMessageAt: nowIso,
      unreadCount: 0,
    };
  } catch (err) {
    throw new Error(getFriendlySocialError(err, 'Sohbet başlatılamadı.'));
  }
}

export async function fetchDmMessagesFromFirestore(convId: string): Promise<DmMessage[]> {
  if (!convId) return [];
  const fbUser = auth.currentUser || (await waitForFirebaseAuth(4000));
  if (!fbUser) return [];
  const snap = await getDocs(
    query(collection(db, 'dm_conversations', convId, 'messages'), orderBy('createdAt', 'asc'), limit(150))
  );
  const list: DmMessage[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (!d) return;
    list.push({
      id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
      conversationId: String(d.conversationId || convId),
      senderId: String(d.senderId || ''),
      senderName: String(d.senderName || 'Üye'),
      senderUsername: typeof d.senderUsername === 'string' ? d.senderUsername : undefined,
      recipientId: String(d.recipientId || ''),
      text: String(d.text || ''),
      imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
      imageName: typeof d.imageName === 'string' ? d.imageName : undefined,
      createdAt: String(d.createdAt || new Date().toISOString()),
      readAt: typeof d.readAt === 'string' ? d.readAt : undefined,
    });
  });
  return list;
}

export function subscribeDmMessagesFromFirestore(
  convId: string,
  onMessages: (messages: DmMessage[]) => void,
  onError?: (message: string) => void
): () => void {
  if (!convId) return () => {};
  let snapUnsub: (() => void) | null = null;
  let cancelled = false;

  const attach = () => {
    if (snapUnsub) {
      snapUnsub();
      snapUnsub = null;
    }
    if (cancelled || !auth.currentUser) return;
    const q = query(
      collection(db, 'dm_conversations', convId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150)
    );
    snapUnsub = onSnapshot(
      q,
      (snap) => {
        const list: DmMessage[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!d) return;
          list.push({
            id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
            conversationId: String(d.conversationId || convId),
            senderId: String(d.senderId || ''),
            senderName: String(d.senderName || 'Üye'),
            senderUsername: typeof d.senderUsername === 'string' ? d.senderUsername : undefined,
            recipientId: String(d.recipientId || ''),
            text: String(d.text || ''),
            imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
            imageName: typeof d.imageName === 'string' ? d.imageName : undefined,
            createdAt: String(d.createdAt || new Date().toISOString()),
            readAt: typeof d.readAt === 'string' ? d.readAt : undefined,
          });
        });
        onMessages(list);
      },
      (err) => {
        console.warn('Firestore DM messages listener warning:', err);
        onError?.(getFriendlySocialError(err, 'Mesajlar yüklenemedi.'));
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

export async function compressImageFileToDataUrl(file: File, maxDim = 960, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Fotoğraf işlenemedi.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Görsel dönüştürücü kullanılamıyor.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 800000) {
          resolve(canvas.toDataURL('image/jpeg', 0.48));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function sendDmMessageInFirestore(params: {
  convId: string;
  sender: User;
  recipientId: string;
  text: string;
  imageUrl?: string;
  imageName?: string;
}): Promise<DmMessage> {
  const fbUser = await waitForFirebaseAuth(4000);
  if (!fbUser) {
    throw new Error('Mesaj göndermek için hesabına yeniden giriş yapmalısın.');
  }
  const myUid = fbUser.uid;
  const cleanRecipientId = String(params.recipientId || '').trim();
  if (!cleanRecipientId) {
    throw new Error('Alıcı bulunamadı.');
  }

  try {
    const convRef = doc(db, 'dm_conversations', params.convId);
    const convSnap = await getDoc(convRef);
    if (!convSnap.exists()) {
      throw new Error('Sohbet bulunamadı. Lütfen sohbeti yeniden aç.');
    }

    const messageId = getSafeDocId('msg');
    const createdAt = new Date().toISOString();
    const safeText = params.text.trim().slice(0, 2000);
    const payload: Record<string, unknown> = {
      id: messageId,
      conversationId: params.convId,
      senderId: myUid,
      senderName: String(params.sender.name || 'Üye').slice(0, 100),
      recipientId: cleanRecipientId,
      text: safeText,
      createdAt,
    };
    if (params.sender.username) payload.senderUsername = params.sender.username.slice(0, 32);
    if (params.imageUrl) payload.imageUrl = params.imageUrl;
    if (params.imageName) payload.imageName = params.imageName.slice(0, 180);

    await setDoc(doc(db, 'dm_conversations', params.convId, 'messages', messageId), payload);

    const prevUnread = (convSnap.data()?.unreadBy || {}) as Record<string, number>;
    await updateDoc(convRef, {
      lastMessageText: safeText.slice(0, 280),
      lastMessageHasImage: Boolean(params.imageUrl),
      lastMessageSenderId: myUid,
      lastMessageAt: createdAt,
      unreadBy: {
        ...prevUnread,
        [myUid]: 0,
        [cleanRecipientId]: Math.max(0, Number(prevUnread[cleanRecipientId]) || 0) + 1,
      },
    });

    return {
      id: messageId,
      conversationId: params.convId,
      senderId: myUid,
      senderName: params.sender.name,
      senderUsername: params.sender.username,
      recipientId: cleanRecipientId,
      text: safeText,
      imageUrl: params.imageUrl,
      imageName: params.imageName,
      createdAt,
    };
  } catch (err) {
    throw new Error(getFriendlySocialError(err, 'Mesaj gönderilemedi.'));
  }
}

export async function markDmConversationReadInFirestore(convId: string, myUid: string): Promise<void> {
  if (!convId) return;
  const fbUser = auth.currentUser || (await waitForFirebaseAuth(2000));
  const resolvedUid = fbUser?.uid || myUid;
  if (!resolvedUid || !fbUser) return;
  try {
    const convRef = doc(db, 'dm_conversations', convId);
    const snap = await getDoc(convRef);
    if (!snap.exists()) return;
    const unreadBy = (snap.data()?.unreadBy || {}) as Record<string, number>;
    if ((Number(unreadBy[resolvedUid]) || 0) > 0) {
      await updateDoc(convRef, {
        unreadBy: {
          ...unreadBy,
          [resolvedUid]: 0,
        },
      });
    }

    // Also stamp readAt on unread incoming messages so read receipts (CheckCheck) light up
    const msgSnap = await getDocs(
      query(
        collection(db, 'dm_conversations', convId, 'messages'),
        where('recipientId', '==', resolvedUid),
        limit(40)
      )
    );
    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    let hasUpdates = false;
    msgSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data?.readAt) {
        batch.update(docSnap.ref, { readAt: nowIso });
        hasUpdates = true;
      }
    });
    if (hasUpdates) {
      await batch.commit();
    }
  } catch {
    // ignore transient read-receipt errors
  }
}

export async function deleteDmMessageInFirestore(convId: string, messageId: string): Promise<void> {
  if (!convId || !messageId || !auth.currentUser) return;
  await deleteDoc(doc(db, 'dm_conversations', convId, 'messages', messageId));
}

// ============================================================
// FOLLOWING IDS, WEEKLY FRIEND CHALLENGES & STUDY ACTIVITIES
// ============================================================

export async function fetchFollowingIdsFromFirestore(
  currentUser?: User | null
): Promise<string[]> {
  const myUid = getCurrentUid(currentUser);
  if (!myUid || !auth.currentUser) return [];
  const { followingSet } = await fetchFollowSets(myUid);
  return Array.from(followingSet);
}

export async function fetchFollowingUsersFromFirestore(
  currentUser?: User | null
): Promise<PublicUserCard[]> {
  const myUid = getCurrentUid(currentUser);
  if (!myUid || !auth.currentUser) return [];
  return fetchConnectionsFromFirestore(myUid, 'following', currentUser);
}

export function getCurrentWeekWindow(): {
  weekKey: string;
  weekStartIso: string;
  weekEndIso: string;
} {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setDate(now.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return {
    weekKey: `W-${y}-${m}-${d}`,
    weekStartIso: start.toISOString(),
    weekEndIso: end.toISOString(),
  };
}

function getMetricValueFromUserOrProfile(
  metric: WeeklyChallengeMetric,
  source: {
    pomodoroCount?: unknown;
    testsCompletedCount?: unknown;
    gamesPlayedCount?: unknown;
    totalScore?: unknown;
  }
): number {
  const pom = typeof source.pomodoroCount === 'number' ? source.pomodoroCount : 0;
  const tests = typeof source.testsCompletedCount === 'number' ? source.testsCompletedCount : 0;
  const games = typeof source.gamesPlayedCount === 'number' ? source.gamesPlayedCount : 0;
  if (metric === 'pomodoro') return Math.max(0, Math.round(pom));
  if (metric === 'tests') return Math.max(0, Math.round(tests));
  if (typeof source.totalScore === 'number') return Math.max(0, Math.round(source.totalScore));
  return Math.max(0, Math.round(pom * 30 + tests * 25 + games * 20));
}

function mapChallengeDoc(
  docSnap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined }
): WeeklyFriendChallenge | null {
  const d = docSnap.data();
  if (!d || typeof d.challengerId !== 'string' || typeof d.opponentId !== 'string') return null;
  const metric: WeeklyChallengeMetric =
    d.metric === 'pomodoro' || d.metric === 'tests' ? d.metric : 'score';
  const status: WeeklyChallengeStatus =
    d.status === 'active' || d.status === 'completed' || d.status === 'declined'
      ? d.status
      : 'pending';

  return {
    id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
    challengerId: d.challengerId,
    challengerName: String(d.challengerName || 'Öğrenci'),
    challengerUsername: typeof d.challengerUsername === 'string' ? d.challengerUsername : undefined,
    challengerAvatarConfig: d.challengerAvatarConfig
      ? sanitizeRobiAvatarConfig(d.challengerAvatarConfig as RobiAvatarConfig)
      : undefined,
    opponentId: d.opponentId,
    opponentName: String(d.opponentName || 'Arkadaş'),
    opponentUsername: typeof d.opponentUsername === 'string' ? d.opponentUsername : undefined,
    opponentAvatarConfig: d.opponentAvatarConfig
      ? sanitizeRobiAvatarConfig(d.opponentAvatarConfig as RobiAvatarConfig)
      : undefined,
    metric,
    targetAmount: typeof d.targetAmount === 'number' && d.targetAmount > 0 ? d.targetAmount : 5,
    weekKey: String(d.weekKey || ''),
    weekStartIso: String(d.weekStartIso || ''),
    weekEndIso: String(d.weekEndIso || ''),
    challengerBaseline: typeof d.challengerBaseline === 'number' ? d.challengerBaseline : 0,
    opponentBaseline: typeof d.opponentBaseline === 'number' ? d.opponentBaseline : 0,
    challengerCurrent: typeof d.challengerCurrent === 'number' ? d.challengerCurrent : 0,
    opponentCurrent: typeof d.opponentCurrent === 'number' ? d.opponentCurrent : 0,
    status,
    createdAt: String(d.createdAt || new Date().toISOString()),
    updatedAt: String(d.updatedAt || d.createdAt || new Date().toISOString()),
  };
}

export async function fetchWeeklyChallengesFromFirestore(
  currentUser: User
): Promise<WeeklyFriendChallenge[]> {
  const myUid = getCurrentUid(currentUser);
  if (!myUid || !auth.currentUser) return [];
  try {
    const [asChallengerSnap, asOpponentSnap] = await Promise.all([
      getDocs(query(collection(db, 'weekly_challenges'), where('challengerId', '==', myUid), limit(30))),
      getDocs(query(collection(db, 'weekly_challenges'), where('opponentId', '==', myUid), limit(30))),
    ]);

    const merged = new Map<string, WeeklyFriendChallenge>();
    asChallengerSnap.forEach((d) => {
      const item = mapChallengeDoc(d);
      if (item) merged.set(item.id, item);
    });
    asOpponentSnap.forEach((d) => {
      const item = mapChallengeDoc(d);
      if (item) merged.set(item.id, item);
    });

    const list = Array.from(merged.values());
    if (list.length === 0) return [];

    // Fetch latest public_profiles for active/pending participants to reflect live progress
    const peerIds = new Set<string>();
    list.forEach((c) => {
      if (c.status === 'active' || c.status === 'pending') {
        peerIds.add(c.challengerId);
        peerIds.add(c.opponentId);
      }
    });

    const profileMap = new Map<string, DocumentData>();
    await Promise.all(
      Array.from(peerIds)
        .slice(0, 30)
        .map(async (uid) => {
          try {
            const pSnap = await getDoc(doc(db, 'public_profiles', uid));
            if (pSnap.exists()) {
              profileMap.set(uid, pSnap.data());
            }
          } catch {
            // ignore
          }
        })
    );

    const enriched = list.map((c) => {
      const cProfile = profileMap.get(c.challengerId);
      const oProfile = profileMap.get(c.opponentId);
      const challengerCurrent = cProfile
        ? Math.max(c.challengerBaseline, getMetricValueFromUserOrProfile(c.metric, cProfile))
        : c.challengerCurrent;
      const opponentCurrent = oProfile
        ? Math.max(c.opponentBaseline, getMetricValueFromUserOrProfile(c.metric, oProfile))
        : c.opponentCurrent;
      const cProgress = Math.max(0, challengerCurrent - c.challengerBaseline);
      const oProgress = Math.max(0, opponentCurrent - c.opponentBaseline);
      const autoCompleted =
        c.status === 'active' && (cProgress >= c.targetAmount || oProgress >= c.targetAmount);
      return {
        ...c,
        challengerCurrent,
        opponentCurrent,
        status: autoCompleted ? ('completed' as WeeklyChallengeStatus) : c.status,
      };
    });

    enriched.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return enriched;
  } catch (err) {
    console.warn('Firestore weekly challenges read warning:', err);
    return [];
  }
}

export async function createWeeklyChallengeInFirestore(params: {
  challenger: User;
  opponent: PublicUserCard;
  metric: WeeklyChallengeMetric;
  targetAmount: number;
}): Promise<WeeklyFriendChallenge> {
  const myUid = getCurrentUid(params.challenger);
  if (!myUid || !auth.currentUser) {
    throw new Error('Meydan okuma göndermek için giriş yapmalısın.');
  }
  if (myUid === params.opponent.id) {
    throw new Error('Kendine meydan okuyamazsın.');
  }

  let challengerMetricVal = getMetricValueFromUserOrProfile(params.metric, {
    pomodoroCount: params.challenger.pomodoroCount,
    testsCompletedCount: params.challenger.testsCompletedCount,
    gamesPlayedCount: params.challenger.gamesPlayedCount,
    totalScore: computeUserTotalScore(params.challenger),
  });
  let opponentMetricVal = getMetricValueFromUserOrProfile(params.metric, {
    totalScore: params.opponent.totalScore,
  });

  try {
    const [myProfSnap, oppProfSnap] = await Promise.all([
      getDoc(doc(db, 'public_profiles', myUid)),
      getDoc(doc(db, 'public_profiles', params.opponent.id)),
    ]);
    if (myProfSnap.exists()) {
      challengerMetricVal = Math.max(
        challengerMetricVal,
        getMetricValueFromUserOrProfile(params.metric, myProfSnap.data())
      );
    }
    if (oppProfSnap.exists()) {
      opponentMetricVal = getMetricValueFromUserOrProfile(params.metric, oppProfSnap.data());
    }
  } catch {
    // fallback to provided metrics
  }

  const { weekKey, weekStartIso, weekEndIso } = getCurrentWeekWindow();
  const safeTarget = Math.max(1, Math.min(50000, Math.round(params.targetAmount)));
  const id = getSafeDocId('chal');
  const nowIso = new Date().toISOString();

  const payload: Record<string, unknown> = {
    id,
    challengerId: myUid,
    challengerName: String(params.challenger.name || 'okulGO Üyesi').slice(0, 100),
    opponentId: params.opponent.id,
    opponentName: String(params.opponent.name || 'Arkadaş').slice(0, 100),
    metric: params.metric,
    targetAmount: safeTarget,
    weekKey: weekKey.slice(0, 32),
    weekStartIso: weekStartIso.slice(0, 64),
    weekEndIso: weekEndIso.slice(0, 64),
    challengerBaseline: challengerMetricVal,
    opponentBaseline: opponentMetricVal,
    challengerCurrent: challengerMetricVal,
    opponentCurrent: opponentMetricVal,
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (params.challenger.username) {
    payload.challengerUsername = params.challenger.username.slice(0, 32);
  }
  if (params.challenger.avatarConfig) {
    payload.challengerAvatarConfig = sanitizeRobiAvatarConfig(params.challenger.avatarConfig);
  }
  if (params.opponent.username) {
    payload.opponentUsername = params.opponent.username.slice(0, 32);
  }
  if (params.opponent.avatarConfig) {
    payload.opponentAvatarConfig = sanitizeRobiAvatarConfig(params.opponent.avatarConfig);
  }

  await setDoc(doc(db, 'weekly_challenges', id), payload);

  const metricLabel =
    params.metric === 'pomodoro'
      ? `${safeTarget} Pomodoro`
      : params.metric === 'tests'
      ? `${safeTarget} Konu Testi`
      : `${safeTarget} Lig Puanı`;

  void publishFriendStudyActivityInFirestore({
    user: params.challenger,
    activityType: 'challenge',
    title: 'Haftalık Meydan Okuma Başlattı!',
    detail: `@${params.opponent.username || params.opponent.name} ile haftalık ${metricLabel} düellosuna çıktı.`,
    statBadge: metricLabel,
  }).catch(() => {});

  return {
    id,
    challengerId: myUid,
    challengerName: params.challenger.name,
    challengerUsername: params.challenger.username,
    challengerAvatarConfig: params.challenger.avatarConfig,
    opponentId: params.opponent.id,
    opponentName: params.opponent.name,
    opponentUsername: params.opponent.username,
    opponentAvatarConfig: params.opponent.avatarConfig,
    metric: params.metric,
    targetAmount: safeTarget,
    weekKey,
    weekStartIso,
    weekEndIso,
    challengerBaseline: challengerMetricVal,
    opponentBaseline: opponentMetricVal,
    challengerCurrent: challengerMetricVal,
    opponentCurrent: opponentMetricVal,
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function respondWeeklyChallengeInFirestore(
  challengeId: string,
  action: 'accept' | 'decline' | 'complete',
  currentUser: User
): Promise<WeeklyFriendChallenge | null> {
  const myUid = getCurrentUid(currentUser);
  if (!myUid || !auth.currentUser) return null;
  const ref = doc(db, 'weekly_challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const mapped = mapChallengeDoc({ id: snap.id, data: () => snap.data() });
  if (!mapped) return null;

  const nextStatus: WeeklyChallengeStatus =
    action === 'accept' ? 'active' : action === 'complete' ? 'completed' : 'declined';
  const nowIso = new Date().toISOString();

  let opponentBaseline = mapped.opponentBaseline;
  let opponentCurrent = mapped.opponentCurrent;
  let challengerCurrent = mapped.challengerCurrent;

  if (action === 'accept') {
    try {
      const [cSnap, oSnap] = await Promise.all([
        getDoc(doc(db, 'public_profiles', mapped.challengerId)),
        getDoc(doc(db, 'public_profiles', mapped.opponentId)),
      ]);
      if (cSnap.exists()) {
        challengerCurrent = Math.max(
          mapped.challengerBaseline,
          getMetricValueFromUserOrProfile(mapped.metric, cSnap.data())
        );
      }
      if (oSnap.exists()) {
        const val = getMetricValueFromUserOrProfile(mapped.metric, oSnap.data());
        opponentBaseline = val;
        opponentCurrent = val;
      }
    } catch {
      // ignore
    }
  }

  await updateDoc(ref, {
    status: nextStatus,
    opponentBaseline,
    opponentCurrent,
    challengerCurrent,
    updatedAt: nowIso,
  });

  if (action === 'accept') {
    void publishFriendStudyActivityInFirestore({
      user: currentUser,
      activityType: 'challenge',
      title: 'Meydan Okumayı Kabul Etti!',
      detail: `${mapped.challengerName} ile bu haftaki yarış resmen başladı.`,
      statBadge: 'Düello Aktif',
    }).catch(() => {});
  }

  return {
    ...mapped,
    opponentBaseline,
    opponentCurrent,
    challengerCurrent,
    status: nextStatus,
    updatedAt: nowIso,
  };
}

export async function fetchWeeklyFriendLeaderboardFromFirestore(
  currentUser: User
): Promise<LeaderboardEntry[]> {
  const myUid = getCurrentUid(currentUser);
  if (!myUid || !auth.currentUser) return [];
  const [allEntries, followingIds] = await Promise.all([
    fetchLeaderboardFromFirestore(),
    fetchFollowingIdsFromFirestore(currentUser),
  ]);
  const allowedIds = new Set<string>([myUid, ...followingIds]);
  const filtered = allEntries.filter((e) => allowedIds.has(e.id));
  filtered.sort((a, b) => b.totalScore - a.totalScore);
  return filtered.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isMonthlyProWinner: idx === 0 && entry.totalScore > 0,
  }));
}

export async function publishFriendStudyActivityInFirestore(params: {
  user: User;
  activityType: FriendActivityType;
  title: string;
  detail: string;
  statBadge?: string;
}): Promise<FriendActivityEvent | null> {
  const uid = getCurrentUid(params.user);
  if (!uid || !auth.currentUser) return null;

  const id = getSafeDocId('act');
  const createdAt = new Date().toISOString();
  const safeTitle = params.title.trim().slice(0, 120) || 'Çalışma Bildirimi';
  const safeDetail = params.detail.trim().slice(0, 240) || 'okulGO üzerinde çalışıyor.';
  const safeGrade = String(params.user.grade || '7. Sınıf').trim().slice(0, 40) || '7. Sınıf';

  const payload: Record<string, unknown> = {
    id,
    userId: uid,
    userName: String(params.user.name || 'okulGO Üyesi').slice(0, 100),
    userGrade: safeGrade,
    activityType: params.activityType,
    title: safeTitle,
    detail: safeDetail,
    createdAt,
  };
  if (params.user.username) {
    payload.userUsername = params.user.username.slice(0, 32);
  }
  if (params.user.section) {
    payload.userSection = params.user.section.slice(0, 40);
  }
  if (params.user.avatarConfig) {
    payload.userAvatarConfig = sanitizeRobiAvatarConfig(params.user.avatarConfig);
  }
  if (params.statBadge && params.statBadge.trim()) {
    payload.statBadge = params.statBadge.trim().slice(0, 48);
  }

  await setDoc(doc(db, 'friend_activities', id), payload);

  return {
    id,
    userId: uid,
    userName: params.user.name,
    userUsername: params.user.username,
    userGrade: safeGrade,
    userSection: params.user.section,
    userAvatarConfig: params.user.avatarConfig,
    activityType: params.activityType,
    title: safeTitle,
    detail: safeDetail,
    statBadge: params.statBadge?.trim(),
    createdAt,
  };
}

export async function fetchFriendStudyActivitiesFromFirestore(
  currentUser?: User | null
): Promise<FriendActivityEvent[]> {
  if (!auth.currentUser) return [];
  const myUid = getCurrentUid(currentUser);
  try {
    const [snap, { followingSet }] = await Promise.all([
      getDocs(query(collection(db, 'friend_activities'), orderBy('createdAt', 'desc'), limit(40))),
      fetchFollowSets(myUid),
    ]);

    const events: FriendActivityEvent[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (!d || typeof d.userId !== 'string' || typeof d.title !== 'string') return;
      // Show friend + self notifications when user has connections, or recent community pings if none yet
      if (myUid && followingSet.size > 0 && d.userId !== myUid && !followingSet.has(d.userId)) {
        return;
      }
      const actType: FriendActivityType =
        d.activityType === 'pomodoro' ||
        d.activityType === 'streak' ||
        d.activityType === 'challenge' ||
        d.activityType === 'test' ||
        d.activityType === 'game' ||
        d.activityType === 'checkin'
          ? d.activityType
          : 'checkin';

      events.push({
        id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
        userId: d.userId,
        userName: String(d.userName || 'Üye'),
        userUsername: typeof d.userUsername === 'string' ? d.userUsername : undefined,
        userGrade: String(d.userGrade || '7. Sınıf'),
        userSection: typeof d.userSection === 'string' ? d.userSection : undefined,
        userAvatarConfig: d.userAvatarConfig
          ? sanitizeRobiAvatarConfig(d.userAvatarConfig as RobiAvatarConfig)
          : undefined,
        activityType: actType,
        title: d.title,
        detail: String(d.detail || ''),
        statBadge: typeof d.statBadge === 'string' ? d.statBadge : undefined,
        createdAt: String(d.createdAt || new Date().toISOString()),
      });
    });

    return events.slice(0, 15);
  } catch (err) {
    console.warn('Firestore friend activities read warning:', err);
    return [];
  }
}

