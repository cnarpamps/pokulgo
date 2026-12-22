import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  Flame,
  GraduationCap,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  MessageCircle,
  MessageSquare,
  Moon,
  Palette,
  Pencil,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AchievementBadge,
  PublicProfileDetail,
  PublicUserCard,
  SocialAchievementPost,
  User,
} from '../types';
import type { AccountSecurityTab } from './AccountSecurityModal';
import { MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { getLeagueForScore, getNextLeagueProgress, LeagueShieldIcon } from '../data/leagues';
import {
  formatStudyDuration,
  computeAchievementBadges,
  getEffectiveStreakState,
  loadLocalStreak,
  getLocalDateKey,
} from '../utils/streakStorage';
import { subscribeToLiveUsersUpdates } from '../utils/liveUsersSync';
import { checkProfanity } from '../utils/profanityFilter';
import { maskEmail } from '../utils/maskSensitive';
import { RobiUserAvatar } from './RobiMascotIcon';
import { SoftGlassColorOrbs } from './SoftGlassColorOrbs';
import { getUserProfileFromFirestore, updateUserBioInFirestore } from '../firebase';
import {
  addCommentSocialPostInFirestore,
  createSocialPostInFirestore,
  deleteSocialPostInFirestore,
  fetchConnectionsFromFirestore,
  fetchPublicProfileDetailFromFirestore,
  searchPublicUsersInFirestore,
  toggleFollowInFirestore,
  toggleLikeSocialPostInFirestore,
} from '../services/firestoreSocial';

const GRADE_OPTIONS: MaarifGradeKey[] = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];
const TEACHER_GRADE_OPTIONS: Array<MaarifGradeKey | 'Tüm Sınıflar'> = [
  'Tüm Sınıflar',
  ...GRADE_OPTIONS,
];

interface FullScreenProfileModalProps {
  targetUserId: string;
  currentUser: User | null;
  token: string | null;
  isDarkMode: boolean;
  onClose: () => void;
  onSelectProfile: (userId: string) => void;
  onUserUpdated?: (user: User) => void;
  onOpenAuth: () => void;
  onOpenDmWithUser?: (targetUser: PublicUserCard) => void;
  onOpenSocialTunnel?: () => void;
  onChangeGrade?: (grade: MaarifGradeKey | 'Tüm Sınıflar') => Promise<boolean> | void;
  changingGrade?: boolean;
  onOpenAvatarStudio?: () => void;
  onOpenSubscription?: () => void;
  onOpenAccountSecurity?: (tab: AccountSecurityTab) => void;
  onToggleDarkMode: () => void;
  onLogout: () => void;
}

type ProfileSectionTab = 'achievements' | 'posts' | 'connections';

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Az önce';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} gün önce`;
  return new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function getCategoryStyle(category: AchievementBadge['category'] | 'league') {
  switch (category) {
    case 'streak':
      return {
        label: 'Seri',
        bg: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-400/30',
        iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white',
      };
    case 'exam':
    case 'league':
      return {
        label: 'Sınav & Lig',
        bg: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-400/30',
        iconBg: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white',
      };
    case 'social':
      return {
        label: 'Sosyal',
        bg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-400/30',
        iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white',
      };
    case 'study':
    default:
      return {
        label: 'Çalışma',
        bg: 'bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 border-[#0D84FF]/30',
        iconBg: 'bg-gradient-to-br from-[#0D84FF] to-sky-500 text-white',
      };
  }
}

function buildClientPublicProfile(
  user: User,
  isOwn: boolean,
  extraPosts: SocialAchievementPost[] = []
): PublicProfileDetail {
  const todayKey = getLocalDateKey();
  const streak = getEffectiveStreakState(user, loadLocalStreak(), todayKey);
  let questionsSolved = 0;
  let opticalCount = 0;
  let pomCount = user.pomodoroCount || 0;

  try {
    const qLogsRaw = localStorage.getItem(`okulgo_question_logs_v1_${user.id}`);
    if (qLogsRaw) {
      const parsed = JSON.parse(qLogsRaw);
      if (Array.isArray(parsed)) {
        questionsSolved = parsed.reduce((sum, item) => sum + (Number(item.solvedCount) || 0), 0);
      }
    }
  } catch {}

  try {
    const optRaw = localStorage.getItem(`okulgo_optical_reports_${user.id}`);
    if (optRaw) {
      const parsed = JSON.parse(optRaw);
      if (Array.isArray(parsed)) opticalCount = parsed.length;
    }
  } catch {}

  try {
    const pomRaw = localStorage.getItem(`okulgo_pomodoro_sessions_v1_${user.id}`);
    if (pomRaw) {
      const parsed = JSON.parse(pomRaw);
      if (Array.isArray(parsed)) pomCount = Math.max(pomCount, parsed.length);
    }
  } catch {}

  const gamesCount = user.gamesPlayedCount || 0;
  const testsCount = user.testsCompletedCount || 0;

  const totalScore = pomCount * 15 + testsCount * 25 + gamesCount * 10 + questionsSolved * 2;
  const totalStudyMinutes = pomCount * 25;

  const achievements = computeAchievementBadges({
    user,
    streak,
    totalQuestionsSolved: questionsSolved,
    opticalReportsCount: opticalCount,
  });

  const localBio = isOwn ? localStorage.getItem(`okulgo_user_bio_${user.id}`) : null;
  const storedBio =
    localBio !== null
      ? localBio
      : typeof user.bio === 'string'
      ? user.bio
      : '';

  return {
    id: user.id,
    name: user.name || 'okulGO Öğrencisi',
    username: user.username,
    grade: user.grade || '7. Sınıf',
    section: user.section,
    school: user.school,
    role: user.role === 'admin' || user.role === 'teacher' ? user.role : 'student',
    branch: user.branch,
    subscriptionTier:
      user.subscriptionTier === 'pro' || user.subscriptionTier === 'plus'
        ? user.subscriptionTier
        : 'free',
    avatarConfig: user.avatarConfig,
    totalScore,
    totalStudyMinutes,
    bio: storedBio,
    followersCount: 0,
    followingCount: 0,
    isFollowing: false,
    isFollower: false,
    isMutual: false,
    isOnline: true,
    lastSeenAt: user.lastLoginAt || new Date().toISOString(),
    pomodoroCount: pomCount,
    gamesPlayedCount: gamesCount,
    testsCompletedCount: testsCount,
    opticalReportsCount: opticalCount,
    totalQuestionsSolved: questionsSolved,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    rank: 1,
    createdAt: user.createdAt,
    achievements,
    postsCount: extraPosts.length,
  };
}

export const FullScreenProfileModal: React.FC<FullScreenProfileModalProps> = ({
  targetUserId,
  currentUser,
  token,
  isDarkMode,
  onClose,
  onSelectProfile,
  onUserUpdated,
  onOpenAuth,
  onOpenDmWithUser,
  onOpenSocialTunnel,
  onChangeGrade,
  changingGrade,
  onOpenAvatarStudio,
  onOpenSubscription,
  onOpenAccountSecurity,
  onToggleDarkMode,
  onLogout,
}) => {
  const [profile, setProfile] = useState<PublicProfileDetail | null>(null);
  const [posts, setPosts] = useState<SocialAchievementPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileSectionTab>('achievements');

  // Connections tab state
  const [connectionType, setConnectionType] = useState<'followers' | 'following'>('followers');
  const [connections, setConnections] = useState<PublicUserCard[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);

  // @username search inside Connections tab
  const [userQuery, setUserQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserCard[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Follow action state
  const [followBusyMap, setFollowBusyMap] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Bio editing (own profile)
  const [editingBio, setEditingBio] = useState(false);
  const editingBioRef = useRef(editingBio);
  editingBioRef.current = editingBio;
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);

  // Inline Share Achievement composer
  const [sharingBadge, setSharingBadge] = useState<{
    id: string;
    title: string;
    description: string;
    statHighlight?: string;
  } | null>(null);
  const [shareCaption, setShareCaption] = useState('');
  const [publishingShare, setPublishingShare] = useState(false);

  // Post comments state
  const [openCommentsMap, setOpenCommentsMap] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentBusyMap, setCommentBusyMap] = useState<Record<string, boolean>>({});

  const isOwnProfile = Boolean(
    currentUser &&
      (currentUser.id === targetUserId ||
        currentUser.firebaseUid === targetUserId ||
        targetUserId === 'me')
  );

  const loadProfile = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }

      const isViewingOwn = Boolean(
        currentUser &&
          (currentUser.id === targetUserId ||
            currentUser.firebaseUid === targetUserId ||
            targetUserId === 'me')
      );

      // Fast immediate render for own profile: instant load, 0ms delay
      if (isViewingOwn && currentUser) {
        let savedPosts: SocialAchievementPost[] = [];
        try {
          const rawPosts = localStorage.getItem(`okulgo_social_posts_${currentUser.id}`);
          if (rawPosts) savedPosts = JSON.parse(rawPosts);
        } catch {}
        const clientProfile = buildClientPublicProfile(currentUser, true, savedPosts);
        setProfile(clientProfile);
        setPosts(savedPosts);
        if (!editingBioRef.current) {
          setBioDraft(clientProfile.bio || '');
        }
        if (!silent) {
          setLoading(false);
        }
      }

      // 1. Direct Firestore public profile + posts (zero /api/ 404s on Netlify)
      try {
        const fsResult = await fetchPublicProfileDetailFromFirestore(targetUserId, currentUser);
        if (fsResult) {
          let resolvedProfile = fsResult.profile;
          if (isViewingOwn && currentUser && typeof fsResult.profile.bio !== 'string') {
            const localBio = localStorage.getItem(`okulgo_user_bio_${currentUser.id}`);
            const fallbackBio = localBio !== null ? localBio : (currentUser.bio ?? '');
            resolvedProfile = { ...fsResult.profile, bio: fallbackBio };
          }
          setProfile(resolvedProfile);
          setPosts(fsResult.posts);
          if (!editingBioRef.current) {
            setBioDraft(resolvedProfile.bio || '');
          }
          setError(null);
          if (!silent) setLoading(false);
          return;
        }

        let targetUser: User | null = null;
        if (isViewingOwn && currentUser) {
          targetUser = currentUser;
        } else {
          targetUser = await getUserProfileFromFirestore(targetUserId);
        }

        if (targetUser) {
          let savedPosts: SocialAchievementPost[] = [];
          try {
            const rawPosts = localStorage.getItem(`okulgo_social_posts_${targetUser.id}`);
            if (rawPosts) savedPosts = JSON.parse(rawPosts);
          } catch {}

          const clientProfile = buildClientPublicProfile(targetUser, isViewingOwn, savedPosts);
          setProfile(clientProfile);
          setPosts(savedPosts);
          if (!editingBioRef.current) {
            setBioDraft(clientProfile.bio || '');
          }
          setError(null);
          return;
        }

        setProfile((current) => {
          if (!current) {
            setError('Kullanıcı profili bulunamadı.');
          }
          return current;
        });
      } catch (err: any) {
        if (!silent) {
          setProfile((current) => {
            if (!current) {
              setError(err?.message || 'Profil yüklenirken bir hata oluştu.');
            }
            return current;
          });
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [targetUserId, currentUser]
  );

  const loadConnections = useCallback(
    async (type: 'followers' | 'following') => {
      setConnectionsLoading(true);
      try {
        const list = await fetchConnectionsFromFirestore(targetUserId, type, currentUser);
        setConnections(list);
      } catch {
        // ignore network hiccup
      } finally {
        setConnectionsLoading(false);
      }
    },
    [targetUserId, currentUser]
  );

  useEffect(() => {
    setActiveTab('achievements');
    setSharingBadge(null);
    setEditingBio(false);
    setUserQuery('');
    setSearchResults([]);
  }, [targetUserId]);

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  useEffect(() => {
    if (activeTab === 'connections') {
      loadConnections(connectionType);
    }
  }, [activeTab, connectionType, loadConnections]);

  useEffect(() => {
    const unsubscribe = subscribeToLiveUsersUpdates(() => {
      loadProfile(true);
      if (activeTab === 'connections') {
        loadConnections(connectionType);
      }
    });
    return unsubscribe;
  }, [loadProfile, loadConnections, activeTab, connectionType]);

  // Escape key to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // @username live search inside Connections tab (direct Firestore public_profiles)
  useEffect(() => {
    if (!currentUser) {
      setSearchResults([]);
      return;
    }
    const cleaned = userQuery.trim().replace(/^@+/, '');
    if (cleaned.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const found = await searchPublicUsersInFirestore(cleaned, currentUser);
        if (!cancelled) {
          setSearchResults(found);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [userQuery, currentUser]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleToggleFollow = async (targetId: string) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    if (followBusyMap[targetId]) return;

    setFollowBusyMap((prev) => ({ ...prev, [targetId]: true }));
    try {
      const result = await toggleFollowInFirestore(targetId, currentUser);
      if (onUserUpdated) {
        onUserUpdated({ ...currentUser, followingCount: result.followingCount });
      }

      if (targetId === targetUserId || (profile && targetId === profile.id)) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: result.isFollowing,
                isMutual: result.isFollowing && prev.isFollower,
                followersCount: result.followersCount,
              }
            : prev
        );
      } else {
        await loadProfile(true);
      }

      setConnections((prev) =>
        prev.map((u) =>
          u.id === targetId
            ? {
                ...u,
                isFollowing: result.isFollowing,
                isMutual: result.isFollowing && u.isFollower,
                followersCount: result.followersCount,
              }
            : u
        )
      );
      setSearchResults((prev) =>
        prev.map((u) =>
          u.id === targetId
            ? {
                ...u,
                isFollowing: result.isFollowing,
                isMutual: result.isFollowing && u.isFollower,
                followersCount: result.followersCount,
              }
            : u
        )
      );
      showToast('ok', result.message);
    } catch (err: any) {
      showToast('err', err?.message || 'Takip güncellenemedi.');
    } finally {
      setFollowBusyMap((prev) => ({ ...prev, [targetId]: false }));
    }
  };

  const handleSaveBio = async () => {
    if (!currentUser || savingBio) return;
    const cleaned = bioDraft.trim().slice(0, 140);
    if (cleaned) {
      const profCheck = checkProfanity(cleaned);
      if (profCheck.hasProfanity) {
        showToast('err', 'Biyografide uygunsuz ifade kullanılamaz.');
        return;
      }
    }

    setSavingBio(true);
    try {
      await updateUserBioInFirestore(currentUser, cleaned);
      const updatedUser: User = { ...currentUser, bio: cleaned };
      try {
        localStorage.setItem(`okulgo_user_bio_${currentUser.id}`, cleaned);
      } catch {}
      setProfile((prev) => (prev ? { ...prev, bio: cleaned } : prev));
      setBioDraft(cleaned);
      setEditingBio(false);
      if (onUserUpdated) {
        onUserUpdated(updatedUser);
      }
      showToast('ok', 'Biyografin güncellendi!');
    } catch {
      showToast('err', 'Biyografi kaydedilirken bağlantı hatası oluştu.');
    } finally {
      setSavingBio(false);
    }
  };

  const handlePublishAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharingBadge || !currentUser) return;

    const cleanCaption = shareCaption.trim().slice(0, 280);
    if (cleanCaption) {
      const check = checkProfanity(cleanCaption);
      if (check.hasProfanity) {
        showToast('err', 'Paylaşım notunda uygunsuz ifadeler tespit edildi.');
        return;
      }
    }

    setPublishingShare(true);
    try {
      const publishedPost = await createSocialPostInFirestore({
        user: currentUser,
        achievementId: sharingBadge.id,
        achievementTitle: sharingBadge.title,
        achievementDescription: sharingBadge.description,
        achievementCategory: 'study',
        statHighlight: sharingBadge.statHighlight || '',
        caption: cleanCaption,
      });

      setPosts((prev) => {
        const next = [publishedPost, ...prev];
        try {
          localStorage.setItem(`okulgo_social_posts_${currentUser.id}`, JSON.stringify(next));
        } catch {}
        return next;
      });
      setProfile((prev) => (prev ? { ...prev, postsCount: prev.postsCount + 1 } : prev));
      setSharingBadge(null);
      setShareCaption('');
      setActiveTab('posts');
      showToast('ok', 'Başarımın başarıyla paylaşıldı!');
    } catch (err: any) {
      showToast('err', err?.message || 'Paylaşım sırasında hata oluştu.');
    } finally {
      setPublishingShare(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    try {
      const res = await toggleLikeSocialPostInFirestore(postId, currentUser);
      if (res) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, isLikedByMe: res.likedByMe, likesCount: res.likesCount }
              : p
          )
        );
      }
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;

    const prof = checkProfanity(text);
    if (prof.hasProfanity) {
      showToast('err', 'Yorumunda uygunsuz ifadeler tespit edildi.');
      return;
    }

    setCommentBusyMap((prev) => ({ ...prev, [postId]: true }));
    try {
      const newComment = await addCommentSocialPostInFirestore(postId, currentUser, text);
      if (newComment) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: [...p.comments, newComment],
                  commentsCount: p.commentsCount + 1,
                }
              : p
          )
        );
        setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      }
    } catch {
      showToast('err', 'Yorum gönderilirken hata oluştu.');
    } finally {
      setCommentBusyMap((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!currentUser) return;
    try {
      await deleteSocialPostInFirestore(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setProfile((prev) =>
        prev ? { ...prev, postsCount: Math.max(0, prev.postsCount - 1) } : prev
      );
      showToast('ok', 'Gönderi kaldırıldı.');
    } catch {
      showToast('err', 'Gönderi silinemedi.');
    }
  };

  const unlockedCount = useMemo(
    () => (profile ? profile.achievements.filter((a) => a.unlocked).length : 0),
    [profile]
  );

  const leagueInfo = useMemo(
    () => getLeagueForScore(profile?.totalScore || 0),
    [profile?.totalScore]
  );
  const nextLeagueProgress = useMemo(
    () => getNextLeagueProgress(profile?.totalScore || 0),
    [profile?.totalScore]
  );

  const currentGradeKey: MaarifGradeKey | null = currentUser
    ? normalizeGradeKey(currentUser.grade)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto w-full min-h-[100dvh] bg-[#EEF4FC]/85 dark:bg-[#070B14]/88 backdrop-blur-3xl text-slate-900 dark:text-slate-100 transition-colors duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Tam Ekran Profil"
    >
      <SoftGlassColorOrbs />

      {/* Sticky HyperOS 4 Glass Top Bar */}
      <header className="sticky top-0 z-30 hyper-glass border-b border-white/70 dark:border-white/10">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full soft-glass-sub flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#26354E] transition-colors cursor-pointer shrink-0"
              aria-label="Profili Kapat"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-300 truncate">
                {isOwnProfile
                  ? 'Kişisel Profilim'
                  : profile?.role === 'teacher'
                  ? 'Öğretmen Profili'
                  : 'Öğrenci Profili'}
              </p>
              <h1 className="text-base sm:text-lg font-extrabold truncate text-slate-900 dark:text-white">
                {profile?.username ? `@${profile.username}` : profile?.name || 'Yükleniyor...'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {profile && !isOwnProfile && (
              <>
                <button
                  type="button"
                  onClick={() => handleToggleFollow(profile.id)}
                  disabled={Boolean(followBusyMap[profile.id])}
                  className={`px-4 h-10 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                    profile.isFollowing
                      ? 'soft-glass-sub text-slate-900 dark:text-white border border-emerald-400/50 hover:border-rose-400/60'
                      : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white shadow-sky-500/25'
                  }`}
                >
                  {profile.isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4 text-emerald-500" />
                      <span>Takiptesin</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Takip Et</span>
                    </>
                  )}
                </button>

                {onOpenDmWithUser && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!token || !currentUser) {
                        onOpenAuth();
                        return;
                      }
                      onClose();
                      onOpenDmWithUser(profile);
                    }}
                    className="px-3.5 h-10 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Direkt Mesaj Gönder"
                  >
                    <MessageCircle className="w-4 h-4 text-[#0D84FF]" />
                    <span className="hidden sm:inline">Mesaj</span>
                  </button>
                )}
              </>
            )}

            {isOwnProfile && onOpenSocialTunnel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSocialTunnel();
                }}
                className="px-3.5 h-10 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sosyal Tünel</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full soft-glass-sub flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#26354E] transition-colors cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-20">
        {feedback && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold border shadow-sm flex items-center justify-between gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-700 dark:text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-700 dark:text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading && !profile ? (
          <div className="soft-glass-card rounded-3xl p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0D84FF]/15 text-[#0D84FF] mx-auto flex items-center justify-center animate-pulse">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              Tam ekran profil yükleniyor...
            </p>
          </div>
        ) : error || !profile ? (
          <div className="soft-glass-card rounded-3xl p-10 text-center space-y-4">
            <p className="text-base font-bold text-rose-600 dark:text-rose-400">
              {error || 'Kullanıcı profili bulunamadı.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-[#0D84FF] text-white text-sm font-bold cursor-pointer"
            >
              Geri Dön
            </button>
          </div>
        ) : (
          <>
            {/* HERO PROFILE CARD */}
            <section className="soft-glass-card rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 relative overflow-hidden border border-white/80 dark:border-white/10 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 min-w-0">
                  <div className="relative shrink-0">
                    <RobiUserAvatar
                      avatarConfig={profile.avatarConfig}
                      sizeClass="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl shadow-lg"
                    />
                    {profile.isOnline && (
                      <span
                        title="Şu an çevrimiçi"
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-[#121D32]"
                      />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {profile.name}
                      </h2>
                      {profile.role === 'admin' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                          Super okulGO
                        </span>
                      )}
                      {profile.role === 'teacher' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                          Öğretmen
                        </span>
                      )}
                      {profile.subscriptionTier !== 'free' && profile.role === 'student' && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 border border-[#0D84FF]/30">
                          {profile.subscriptionTier === 'pro' ? 'okulGO Pro' : 'okulGO Plus'}
                        </span>
                      )}
                      {!isOwnProfile && profile.isMutual && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                          Karşılıklı Takip
                        </span>
                      )}
                      {!isOwnProfile && !profile.isMutual && profile.isFollower && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/15 text-slate-700 dark:text-slate-300">
                          Seni Takip Ediyor
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                      {profile.username && (
                        <span className="text-[#0D84FF] dark:text-sky-300">@{profile.username}</span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        {profile.grade}
                        {profile.section ? ` · ${profile.section}` : ''}
                      </span>
                      {profile.school && (
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                          {profile.school}
                        </span>
                      )}
                    </div>

                    {/* Bio line + own profile editor */}
                    {editingBio && isOwnProfile ? (
                      <div className="pt-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl">
                        <input
                          type="text"
                          autoFocus
                          value={bioDraft}
                          onChange={(e) => setBioDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleSaveBio();
                            } else if (e.key === 'Escape') {
                              e.stopPropagation();
                              setEditingBio(false);
                              setBioDraft(profile.bio || '');
                            }
                          }}
                          maxLength={140}
                          placeholder="Hedefini veya çalışma sözünü yaz..."
                          className="flex-1 px-3.5 py-2 rounded-2xl soft-glass-input text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingBio}
                            onClick={handleSaveBio}
                            className="px-3.5 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            {savingBio ? 'Kaydediliyor...' : 'Kaydet'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBio(false);
                              setBioDraft(profile.bio || '');
                            }}
                            className="px-3 py-2 rounded-full soft-glass-sub text-xs font-bold cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-1 flex items-center gap-2">
                        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                          {profile.bio
                            ? profile.bio
                            : isOwnProfile
                            ? 'Henüz biyografi eklemedin. Hedefini paylaşabilirsin!'
                            : 'okulGO ile düzenli çalışıyor.'}
                        </p>
                        {isOwnProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              setBioDraft(profile.bio || '');
                              setEditingBio(true);
                            }}
                            className="p-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
                            title="Biyografiyi Düzenle"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Clickable Follower / Following / Post Counters */}
                    <div className="pt-2 flex flex-wrap items-center gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setConnectionType('followers');
                          setActiveTab('connections');
                        }}
                        className="px-3.5 py-1.5 rounded-2xl soft-glass-sub hover:border-[#0D84FF]/50 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {profile.followersCount}
                        </span>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          Takipçi
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConnectionType('following');
                          setActiveTab('connections');
                        }}
                        className="px-3.5 py-1.5 rounded-2xl soft-glass-sub hover:border-[#0D84FF]/50 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {profile.followingCount}
                        </span>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          Takip Edilen
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('posts')}
                        className="px-3.5 py-1.5 rounded-2xl soft-glass-sub hover:border-[#0D84FF]/50 transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {profile.postsCount}
                        </span>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          Paylaşım
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right CTA Cluster */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isOwnProfile ? (
                    <>
                      {onOpenAvatarStudio && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAvatarStudio();
                          }}
                          className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
                        >
                          <Palette className="w-4 h-4" />
                          <span>Robi Avatarı Süsle</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setSharingBadge({
                            id: 'milestone_study_time',
                            title: 'Odaklanmış Çalışma Kilometre Taşı',
                            description: `Toplam ${formatStudyDuration(profile.totalStudyMinutes)} aktif ders çalışma süresine ulaştı!`,
                            statHighlight: `${formatStudyDuration(profile.totalStudyMinutes)} Çalışma`,
                          })
                        }
                        className="px-4 py-2.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-[#0D84FF]" />
                        <span>Süremi Paylaş</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(profile.id)}
                        disabled={Boolean(followBusyMap[profile.id])}
                        className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                          profile.isFollowing
                            ? 'soft-glass-sub border border-emerald-400/50 text-slate-900 dark:text-white hover:border-rose-400/60'
                            : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white'
                        }`}
                      >
                        {profile.isFollowing ? (
                          <>
                            <UserCheck className="w-4 h-4 text-emerald-500" />
                            <span>Takip Ediliyor</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4" />
                            <span>Takip Et</span>
                          </>
                        )}
                      </button>

                      {onOpenDmWithUser && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!token || !currentUser) {
                              onOpenAuth();
                              return;
                            }
                            onClose();
                            onOpenDmWithUser(profile);
                          }}
                          className="px-4 py-2.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4 text-[#0D84FF]" />
                          <span>DM Gönder</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* 4 KPI CARDS: Study Time, Points/League, Streak, Achievements */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {/* Total Study Hours */}
              <div className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Toplam Çalışma
                  </span>
                  <div className="w-9 h-9 rounded-2xl bg-[#0D84FF]/15 text-[#0D84FF] flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatStudyDuration(profile.totalStudyMinutes)}
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  {profile.pomodoroCount} Pomodoro · {profile.testsCompletedCount} Test ·{' '}
                  {profile.gamesPlayedCount} Oyun
                </p>
              </div>

              {/* Points & League */}
              <div className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Lig &amp; Puan
                  </span>
                  <LeagueShieldIcon tier={leagueInfo.id} className="w-9 h-9" />
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {profile.totalScore.toLocaleString('tr-TR')}
                  </p>
                  <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 tabular-nums">
                    #{profile.rank} Sıra
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className={leagueInfo.textClass}>{leagueInfo.name}</span>
                    {nextLeagueProgress.next ? (
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        +{nextLeagueProgress.pointsToNext} p → {nextLeagueProgress.next.shortName}
                      </span>
                    ) : (
                      <span className="text-violet-600 dark:text-violet-300">Zirve Ligi</span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${leagueInfo.progressBarClass}`}
                      style={{ width: `${nextLeagueProgress.percent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Daily Streak */}
              <div className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Çalışma Serisi
                  </span>
                  <div className="w-9 h-9 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                    <Flame className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {profile.currentStreak} Gün
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  En Uzun: {profile.longestStreak} Gün · {profile.totalQuestionsSolved} Soru
                </p>
              </div>

              {/* Achievements Count */}
              <div className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Başarımlar
                  </span>
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {unlockedCount} / {profile.achievements.length}
                </p>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {unlockedCount === profile.achievements.length
                    ? 'Tüm rozetlerin kilidi açık!'
                    : 'Yeni rozetleri Tünelde paylaş'}
                </p>
              </div>
            </section>

            {/* INLINE ACHIEVEMENT SHARE COMPOSER (when sharing from profile) */}
            {isOwnProfile && sharingBadge && (
              <form
                onSubmit={handlePublishAchievement}
                className="soft-glass-card rounded-3xl p-5 border-2 border-[#0D84FF]/40 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                      <Share2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                        Sosyal Tünele Başarım Paylaş
                      </p>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {sharingBadge.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {sharingBadge.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSharingBadge(null);
                      setShareCaption('');
                    }}
                    className="p-1.5 rounded-full soft-glass-sub cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={shareCaption}
                    onChange={(e) => setShareCaption(e.target.value)}
                    maxLength={280}
                    placeholder="Arkadaşlarına bu başarınla ilgili bir mesaj ekle (isteğe bağlı)..."
                    className="flex-1 px-4 py-2.5 rounded-2xl soft-glass-input text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                  />
                  <button
                    type="submit"
                    disabled={publishingShare}
                    className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span>{publishingShare ? 'Paylaşılıyor...' : 'Tünelde Paylaş'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* OWN PROFILE ACCOUNT MANAGEMENT STRIP */}
            {isOwnProfile && currentUser && (
              <section className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Hesap &amp; Sınıf Yönetimi
                    </h3>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Sınıfını değiştir, hesabını güvene al veya temayı düzenle
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(currentUser.role === 'teacher' ? TEACHER_GRADE_OPTIONS : GRADE_OPTIONS).map(
                      (gradeOption) => {
                        const isSelected =
                          gradeOption === 'Tüm Sınıflar'
                            ? currentUser.grade === 'Tüm Sınıflar'
                            : currentGradeKey === gradeOption;
                        return (
                          <button
                            key={gradeOption}
                            type="button"
                            disabled={changingGrade}
                            onClick={() => {
                              if (!isSelected && onChangeGrade) {
                                onChangeGrade(gradeOption);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#0D84FF] text-white shadow-sm'
                                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                            }`}
                          >
                            <span>{gradeOption}</span>
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {onOpenSubscription && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSubscription();
                      }}
                      className="px-3.5 py-2.5 rounded-2xl soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Sparkles className="w-4 h-4 text-[#0D84FF] shrink-0" />
                        <span className="truncate">Plus &amp; Pro</span>
                      </span>
                      <span className="text-[#0D84FF] dark:text-sky-300 uppercase">
                        {currentUser.role === 'admin'
                          ? 'Super'
                          : currentUser.subscriptionTier || 'Free'}
                      </span>
                    </button>
                  )}

                  {onOpenAccountSecurity && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAccountSecurity('verify');
                      }}
                      className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                        currentUser.emailVerified === false
                          ? 'bg-amber-500/15 border border-amber-400/40 text-amber-800 dark:text-amber-200'
                          : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <MailCheck
                          className={`w-4 h-4 shrink-0 ${
                            currentUser.emailVerified === false
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                          }`}
                        />
                        <span className="truncate">{maskEmail(currentUser.email)}</span>
                      </span>
                      <span
                        className={
                          currentUser.emailVerified === false
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {currentUser.emailVerified === false ? 'Doğrula' : 'Onaylı'}
                      </span>
                    </button>
                  )}

                  {onOpenAccountSecurity && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAccountSecurity('password');
                      }}
                      className="px-3.5 py-2.5 rounded-2xl soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#0D84FF]" />
                        <span>Şifre</span>
                      </span>
                      <span className="text-[#0D84FF] dark:text-sky-300">Güncelle</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="px-3.5 py-2.5 rounded-2xl soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      {isDarkMode ? (
                        <Sun className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-[#0D84FF]" />
                      )}
                      <span>Tema</span>
                    </span>
                    <span className="text-[#0D84FF] dark:text-sky-300">
                      {isDarkMode ? 'Koyu' : 'Açık'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="px-3.5 py-2.5 rounded-2xl soft-glass-sub hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Çıkış Yap</span>
                  </button>
                </div>
              </section>
            )}

            {/* PROFILE SECTION TABS */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('achievements')}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'achievements'
                    ? 'bg-[#0D84FF] text-white shadow-md'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Başarımlar ({unlockedCount}/{profile.achievements.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('posts')}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'posts'
                    ? 'bg-[#0D84FF] text-white shadow-md'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Sosyal Tünel ({posts.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('connections')}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'connections'
                    ? 'bg-[#0D84FF] text-white shadow-md'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>
                  Takipçiler &amp; Takip ({profile.followersCount}/{profile.followingCount})
                </span>
              </button>
            </div>

            {/* TAB CONTENT: ACHIEVEMENTS */}
            {activeTab === 'achievements' && (
              <section className="space-y-3">
                {isOwnProfile && (
                  <div className="soft-glass-sub rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Kilidini açtığın başarımları veya puan/seri durumunu Sosyal Tünele gönderi olarak paylaşabilirsin.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSharingBadge({
                            id: 'milestone_league_score',
                            title: 'Lig & Puan Yükselişi',
                            description: `Toplam ${profile.totalScore} lig puanı ve #${profile.rank} sıraya ulaştı!`,
                            statHighlight: `${profile.totalScore} Puan · #${profile.rank}`,
                          })
                        }
                        className="px-3 py-1.5 rounded-full soft-glass-card hover:border-[#0D84FF]/50 text-xs font-bold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Puanımı Paylaş</span>
                      </button>
                      {profile.currentStreak >= 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSharingBadge({
                              id: 'milestone_streak',
                              title: `${profile.currentStreak} Günlük Kesintisiz Seri`,
                              description: 'Her gün düzenli çalışarak seri ateşini canlı tutuyor!',
                              statHighlight: `${profile.currentStreak} Gün Seri`,
                            })
                          }
                          className="px-3 py-1.5 rounded-full soft-glass-card hover:border-orange-400/50 text-xs font-bold text-orange-600 dark:text-orange-300 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Serimi Paylaş</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {profile.achievements.map((badge) => {
                    const cat = getCategoryStyle(badge.category);
                    return (
                      <div
                        key={badge.id}
                        className={`soft-glass-card rounded-3xl p-4 sm:p-5 flex items-start justify-between gap-3 transition-all ${
                          badge.unlocked ? '' : 'opacity-70'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                              badge.unlocked
                                ? cat.iconBg
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                            }`}
                          >
                            {badge.unlocked ? (
                              <Award className="w-6 h-6" />
                            ) : (
                              <Lock className="w-5 h-5" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {badge.title}
                              </h4>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.bg}`}
                              >
                                {cat.label}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              {badge.description}
                            </p>
                            <p className="text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                              İlerleme: {badge.progressText}
                            </p>
                          </div>
                        </div>

                        {isOwnProfile && badge.unlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              setSharingBadge({
                                id: badge.id,
                                title: badge.title,
                                description: badge.description,
                                statHighlight: badge.progressText,
                              })
                            }
                            className="px-3 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>Paylaş</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* TAB CONTENT: USER'S SOCIAL TUNNEL POSTS */}
            {activeTab === 'posts' && (
              <section className="space-y-3.5">
                {posts.length === 0 ? (
                  <div className="soft-glass-card rounded-3xl p-8 text-center space-y-2">
                    <Sparkles className="w-8 h-8 text-[#0D84FF] mx-auto" />
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Henüz Sosyal Tünel paylaşımı yok
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {isOwnProfile
                        ? 'Başarımlar sekmesinden kilidini açtığın bir rozeti gönderi olarak paylaşabilirsin.'
                        : 'Bu kullanıcı henüz Sosyal Tünele başarım göndermedi.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {posts.map((post) => {
                      const cat = getCategoryStyle(post.achievementCategory);
                      const isCommentsOpen = Boolean(openCommentsMap[post.id]);
                      const canDelete =
                        currentUser &&
                        (currentUser.id === post.authorId || currentUser.role === 'admin');
                      return (
                        <article
                          key={post.id}
                          className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
                        >
                          <div className="space-y-3.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <RobiUserAvatar
                                  avatarConfig={post.author.avatarConfig}
                                  sizeClass="w-10 h-10 rounded-2xl shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                    {post.author.name}
                                  </p>
                                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                                    {post.author.username ? `@${post.author.username} · ` : ''}
                                    {formatRelativeTime(post.createdAt)}
                                  </p>
                                </div>
                              </div>

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post.id)}
                                  className="p-2 rounded-full soft-glass-sub hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Gönderiyi Sil"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {post.caption && (
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                                {post.caption}
                              </p>
                            )}

                            <div className="soft-glass-sub rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${cat.iconBg}`}
                                >
                                  <Trophy className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                    {post.achievementTitle}
                                  </p>
                                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 line-clamp-2">
                                    {post.achievementDescription}
                                  </p>
                                </div>
                              </div>
                              {post.statHighlight && (
                                <span className="px-3 py-1 rounded-full bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 text-xs font-extrabold whitespace-nowrap tabular-nums">
                                  {post.statHighlight}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-3 pt-2">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleToggleLike(post.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                  post.isLikedByMe
                                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/40'
                                    : 'soft-glass-sub text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                                }`}
                              >
                                <Heart
                                  className={`w-3.5 h-3.5 ${
                                    post.isLikedByMe ? 'fill-rose-500 text-rose-500' : ''
                                  }`}
                                />
                                <span className="tabular-nums">{post.likesCount}</span>
                                <span>Alkışla</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setOpenCommentsMap((prev) => ({
                                    ...prev,
                                    [post.id]: !prev[post.id],
                                  }))
                                }
                                className="px-3.5 py-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs font-bold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-[#0D84FF]" />
                                <span className="tabular-nums">{post.commentsCount}</span>
                                <span>Yorum</span>
                              </button>
                            </div>

                            {isCommentsOpen && (
                              <div className="pt-2 space-y-2.5 border-t border-slate-200/60 dark:border-white/10">
                                {post.comments.length === 0 ? (
                                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    İlk tebrik yorumunu sen yaz.
                                  </p>
                                ) : (
                                  <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {post.comments.map((c) => (
                                      <div
                                        key={c.id}
                                        className="soft-glass-sub rounded-2xl px-3 py-2 flex items-start gap-2.5"
                                      >
                                        <RobiUserAvatar
                                          avatarConfig={c.authorAvatarConfig}
                                          sizeClass="w-7 h-7 rounded-xl shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                            <span className="text-slate-900 dark:text-white">
                                              {c.authorName}
                                            </span>
                                            {c.authorUsername && (
                                              <span className="text-[#0D84FF] dark:text-sky-300">
                                                @{c.authorUsername}
                                              </span>
                                            )}
                                            <span className="text-slate-400">
                                              · {formatRelativeTime(c.createdAt)}
                                            </span>
                                          </div>
                                          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                                            {c.text}
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {currentUser && (
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={commentDrafts[post.id] || ''}
                                      onChange={(e) =>
                                        setCommentDrafts((prev) => ({
                                          ...prev,
                                          [post.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleAddComment(post.id);
                                        }
                                      }}
                                      maxLength={220}
                                      placeholder="Tebrik veya yorum yaz..."
                                      className="flex-1 px-3.5 py-2 rounded-full soft-glass-input text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                                    />
                                    <button
                                      type="button"
                                      disabled={Boolean(commentBusyMap[post.id])}
                                      onClick={() => handleAddComment(post.id)}
                                      className="px-3.5 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                                    >
                                      Gönder
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB CONTENT: FOLLOWERS / FOLLOWING + @USERNAME SEARCH */}
            {activeTab === 'connections' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConnectionType('followers')}
                      className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        connectionType === 'followers'
                          ? 'bg-[#0D84FF] text-white shadow-sm'
                          : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Takipçiler ({profile.followersCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectionType('following')}
                      className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        connectionType === 'following'
                          ? 'bg-[#0D84FF] text-white shadow-sm'
                          : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Takip Edilenler ({profile.followingCount})
                    </button>
                  </div>

                  {token && (
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={userQuery}
                        onChange={(e) => setUserQuery(e.target.value)}
                        placeholder="@kullanıcı_adı ile arkadaş bul..."
                        className="w-full pl-9 pr-4 py-2 rounded-full soft-glass-input text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                      />
                    </div>
                  )}
                </div>

                {/* @username Search Results (strictly privacy-safe) */}
                {userQuery.trim().replace(/^@+/, '').length >= 2 && (
                  <div className="soft-glass-card rounded-3xl p-4 space-y-2.5">
                    <p className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-300">
                      @Kullanıcı Adı Arama Sonuçları
                    </p>
                    {searchLoading ? (
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Aranıyor...
                      </p>
                    ) : searchResults.length === 0 ? (
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Bu kullanıcı adıyla eşleşen üye bulunamadı.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {searchResults.map((u) => (
                          <div
                            key={u.id}
                            className="soft-glass-sub rounded-2xl p-3 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectProfile(u.id)}
                              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                            >
                              <RobiUserAvatar
                                avatarConfig={u.avatarConfig}
                                sizeClass="w-10 h-10 rounded-2xl shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                  {u.name}
                                </p>
                                <p className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 truncate">
                                  @{u.username} · {u.grade}
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleFollow(u.id)}
                              disabled={Boolean(followBusyMap[u.id])}
                              className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer shrink-0 ${
                                u.isFollowing
                                  ? 'soft-glass-card text-emerald-600 dark:text-emerald-300'
                                  : 'bg-[#0D84FF] text-white'
                              }`}
                            >
                              {u.isFollowing ? 'Takiptesin' : 'Takip Et'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Follower / Following Cards */}
                {connectionsLoading ? (
                  <div className="soft-glass-card rounded-3xl p-8 text-center text-xs font-bold text-slate-500">
                    Liste yükleniyor...
                  </div>
                ) : connections.length === 0 ? (
                  <div className="soft-glass-card rounded-3xl p-8 text-center space-y-1.5">
                    <ShieldCheck className="w-7 h-7 text-[#0D84FF] mx-auto" />
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {connectionType === 'followers'
                        ? 'Henüz takipçi yok'
                        : 'Henüz takip edilen kimse yok'}
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Yukarıdaki @kullanıcı_adı kutusundan arkadaşlarını arayıp takip edebilirsin.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {connections.map((u) => (
                      <div
                        key={u.id}
                        className="soft-glass-card rounded-3xl p-4 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProfile(u.id)}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <RobiUserAvatar
                            avatarConfig={u.avatarConfig}
                            sizeClass="w-11 h-11 rounded-2xl shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {u.name}
                              </p>
                              {u.isMutual && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                                  Karşılıklı
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 truncate">
                              {u.username ? `@${u.username} · ` : ''}
                              {formatStudyDuration(u.totalStudyMinutes)}
                            </p>
                          </div>
                        </button>

                        {currentUser?.id !== u.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(u.id)}
                            disabled={Boolean(followBusyMap[u.id])}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer shrink-0 ${
                              u.isFollowing
                                ? 'soft-glass-sub text-emerald-600 dark:text-emerald-300 border border-emerald-400/40'
                                : 'bg-[#0D84FF] text-white'
                            }`}
                          >
                            {u.isFollowing ? 'Takiptesin' : 'Takip Et'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
