import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BellRing,
  Check,
  Clock,
  Flame,
  Heart,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AchievementBadge,
  FriendActivityEvent,
  LeaderboardEntry,
  PublicUserCard,
  SocialAchievementPost,
  User,
  WeeklyChallengeMetric,
  WeeklyFriendChallenge,
} from '../types';
import {
  computeAchievementBadges,
  computeUserStudyMinutes,
  formatStudyDuration,
  getEffectiveStreakState,
  loadLocalStreak,
} from '../utils/streakStorage';
import { subscribeToLiveUsersUpdates } from '../utils/liveUsersSync';
import { checkProfanity } from '../utils/profanityFilter';
import { RobiUserAvatar } from './RobiMascotIcon';
import {
  addCommentSocialPostInFirestore,
  createSocialPostInFirestore,
  createWeeklyChallengeInFirestore,
  deleteSocialPostInFirestore,
  fetchFollowingUsersFromFirestore,
  fetchFriendStudyActivitiesFromFirestore,
  fetchSocialPostsFromFirestore,
  fetchWeeklyChallengesFromFirestore,
  fetchWeeklyFriendLeaderboardFromFirestore,
  publishFriendStudyActivityInFirestore,
  respondWeeklyChallengeInFirestore,
  searchPublicUsersInFirestore,
  toggleFollowInFirestore,
  toggleLikeSocialPostInFirestore,
} from '../services/firestoreSocial';

interface SocialTunnelPanelProps {
  user: User | null;
  token: string | null;
  initialShareBadgeId?: string | null;
  onClearInitialShareBadge?: () => void;
  onOpenAuth: () => void;
  onOpenProfile: (userId: string) => void;
  onUserUpdated?: (user: User) => void;
}

type TunnelFilterMode = 'all' | 'following' | 'challenges' | 'discover';

interface ShareableOption {
  id: string;
  title: string;
  description: string;
  category: AchievementBadge['category'];
  statHighlight?: string;
}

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
        pill: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-400/30',
        iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white',
      };
    case 'exam':
    case 'league':
      return {
        label: 'Sınav & Lig',
        pill: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-400/30',
        iconBg: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white',
      };
    case 'social':
      return {
        label: 'Sosyal',
        pill: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-400/30',
        iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white',
      };
    case 'study':
    default:
      return {
        label: 'Çalışma',
        pill: 'bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 border-[#0D84FF]/30',
        iconBg: 'bg-gradient-to-br from-[#0D84FF] to-sky-500 text-white',
      };
  }
}

export const SocialTunnelPanel: React.FC<SocialTunnelPanelProps> = ({
  user,
  token,
  initialShareBadgeId,
  onClearInitialShareBadge,
  onOpenAuth,
  onOpenProfile,
  onUserUpdated,
}) => {
  const [filterMode, setFilterMode] = useState<TunnelFilterMode>('all');
  const [posts, setPosts] = useState<SocialAchievementPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(Boolean(initialShareBadgeId));
  const [selectedShareId, setSelectedShareId] = useState<string>(initialShareBadgeId || '');
  const [caption, setCaption] = useState('');
  const [publishing, setPublishing] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [followBusyMap, setFollowBusyMap] = useState<Record<string, boolean>>({});
  const [openCommentsMap, setOpenCommentsMap] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentBusyMap, setCommentBusyMap] = useState<Record<string, boolean>>({});

  // @username discover search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserCard[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Friend study notifications
  const [friendActivities, setFriendActivities] = useState<FriendActivityEvent[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [checkinNote, setCheckinNote] = useState('');
  const [checkinBusy, setCheckinBusy] = useState(false);

  // Weekly challenges & friend leaderboard
  const [challenges, setChallenges] = useState<WeeklyFriendChallenge[]>([]);
  const [followingUsers, setFollowingUsers] = useState<PublicUserCard[]>([]);
  const [friendRanking, setFriendRanking] = useState<LeaderboardEntry[]>([]);
  const [challengesLoading, setChallengesLoading] = useState(false);
  const [challengeOpponentId, setChallengeOpponentId] = useState('');
  const [challengeMetric, setChallengeMetric] = useState<WeeklyChallengeMetric>('pomodoro');
  const [challengeTarget, setChallengeTarget] = useState<number>(5);
  const [challengeCreating, setChallengeCreating] = useState(false);
  const [challengeBusyMap, setChallengeBusyMap] = useState<Record<string, boolean>>({});

  const shareableOptions = useMemo<ShareableOption[]>(() => {
    if (!user) return [];
    const streak = getEffectiveStreakState(user, loadLocalStreak());
    const badges = computeAchievementBadges({ user, streak });
    const unlockedBadges: ShareableOption[] = badges
      .filter((b) => b.unlocked)
      .map((b) => ({
        id: b.id,
        title: b.title,
        description: b.description,
        category: b.category,
        statHighlight: b.progressText,
      }));

    const studyMinutes = computeUserStudyMinutes(user);
    const totalScore =
      (user.pomodoroCount || 0) * 30 +
      (user.testsCompletedCount || 0) * 25 +
      (user.gamesPlayedCount || 0) * 20;

    const milestones: ShareableOption[] = [];
    if (studyMinutes >= 5) {
      milestones.push({
        id: 'milestone_study_time',
        title: 'Odaklanmış Çalışma Kilometre Taşı',
        description: `Toplam ${formatStudyDuration(studyMinutes)} aktif ders çalışma süresine ulaştı!`,
        category: 'study',
        statHighlight: `${formatStudyDuration(studyMinutes)} Çalışma`,
      });
    }
    if (totalScore >= 20) {
      milestones.push({
        id: 'milestone_league_score',
        title: 'Lig & Puan Yükselişi',
        description: `Toplam ${totalScore} lig puanına ulaştı!`,
        category: 'exam',
        statHighlight: `${totalScore} Puan`,
      });
    }
    if (streak.currentStreak >= 1) {
      milestones.push({
        id: 'milestone_streak',
        title: `${streak.currentStreak} Günlük Kesintisiz Seri`,
        description: 'Her gün düzenli çalışarak seri ateşini canlı tutuyor!',
        category: 'streak',
        statHighlight: `${streak.currentStreak} Gün Seri`,
      });
    }

    if (user.role === 'teacher' || user.role === 'admin') {
      milestones.push({
        id: 'teacher_class_tip',
        title: `${user.branch || 'Ders'} · Öğretmen Tavsiyesi & Ödev Duyurusu`,
        description: `${user.grade} öğrencileri için güncel çalışma önerisi ve motivasyon paylaşımı.`,
        category: 'social',
        statHighlight: 'Öğretmen Paylaşımı',
      });
    }

    milestones.push(
      {
        id: 'daily_study_checkin',
        title: 'Günlük Çalışma & Soru Çözüm Paylaşımı',
        description: `${user.grade} Maarif hedefleri için bugünkü çalışma oturumunu tamamladı!`,
        category: 'study',
        statHighlight: `${user.grade}`,
      },
      {
        id: 'mistake_box_challenge',
        title: 'Hata Kutusu Tekrar Hedefi',
        description: 'Zorlandığı soruları Hata Kutusunda Robi Analizi ile yeniden çözüyor!',
        category: 'exam',
        statHighlight: 'Hata Kutusu',
      }
    );

    return [...unlockedBadges, ...milestones];
  }, [user]);

  useEffect(() => {
    if (initialShareBadgeId) {
      setComposerOpen(true);
      setSelectedShareId(initialShareBadgeId);
      onClearInitialShareBadge?.();
    }
  }, [initialShareBadgeId, onClearInitialShareBadge]);

  useEffect(() => {
    if (!selectedShareId && shareableOptions.length > 0) {
      setSelectedShareId(shareableOptions[0].id);
    } else if (
      selectedShareId &&
      shareableOptions.length > 0 &&
      !shareableOptions.some((o) => o.id === selectedShareId)
    ) {
      setSelectedShareId(shareableOptions[0].id);
    }
  }, [shareableOptions, selectedShareId]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const fetchPosts = useCallback(
    async (silent = false) => {
      if (filterMode === 'discover' || filterMode === 'challenges') return;
      if (!silent) setLoading(true);
      try {
        const list = await fetchSocialPostsFromFirestore(filterMode, user);
        setPosts(list);
      } catch {
        // ignore network hiccup
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [filterMode, user]
  );

  const fetchActivities = useCallback(
    async (silent = false) => {
      if (!user) {
        setFriendActivities([]);
        return;
      }
      if (!silent) setActivitiesLoading(true);
      try {
        const list = await fetchFriendStudyActivitiesFromFirestore(user);
        setFriendActivities(list);
      } catch {
        // ignore
      } finally {
        if (!silent) setActivitiesLoading(false);
      }
    },
    [user]
  );

  const fetchChallengesData = useCallback(
    async (silent = false) => {
      if (!user) {
        setChallenges([]);
        setFollowingUsers([]);
        setFriendRanking([]);
        return;
      }
      if (!silent) setChallengesLoading(true);
      try {
        const [chList, friendsList, rankList] = await Promise.all([
          fetchWeeklyChallengesFromFirestore(user),
          fetchFollowingUsersFromFirestore(user),
          fetchWeeklyFriendLeaderboardFromFirestore(user),
        ]);
        setChallenges(chList);
        setFollowingUsers(friendsList);
        setFriendRanking(rankList);
        setChallengeOpponentId((prev) =>
          prev && friendsList.some((f) => f.id === prev) ? prev : friendsList[0]?.id || ''
        );
      } catch {
        // ignore
      } finally {
        if (!silent) setChallengesLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    void fetchActivities(false);
  }, [fetchActivities]);

  useEffect(() => {
    if (filterMode === 'all' || filterMode === 'following') {
      void fetchPosts(false);
    } else if (filterMode === 'challenges') {
      void fetchChallengesData(false);
    }
  }, [filterMode, fetchPosts, fetchChallengesData]);

  useEffect(() => {
    const unsubscribe = subscribeToLiveUsersUpdates(() => {
      void fetchPosts(true);
      void fetchActivities(true);
      if (filterMode === 'challenges') {
        void fetchChallengesData(true);
      }
    });
    return unsubscribe;
  }, [fetchPosts, fetchActivities, fetchChallengesData, filterMode]);

  // @username / name discovery search directly from Firestore public_profiles
  useEffect(() => {
    if (filterMode !== 'discover' || !user) {
      setSearchResults([]);
      return;
    }
    const cleaned = searchQuery.trim().replace(/^@+/, '');
    if (cleaned.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const found = await searchPublicUsersInFirestore(cleaned, user);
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
  }, [filterMode, searchQuery, user]);

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) {
      onOpenAuth();
      return;
    }
    const chosen = shareableOptions.find((o) => o.id === selectedShareId);
    if (!chosen) {
      showToast('err', 'Paylaşmak için kilidi açılmış bir başarım seç.');
      return;
    }

    const cleanCaption = caption.trim().slice(0, 280);
    if (cleanCaption) {
      const prof = checkProfanity(cleanCaption);
      if (prof.hasProfanity) {
        showToast('err', 'Paylaşım notunda uygunsuz ifadeler tespit edildi.');
        return;
      }
    }

    setPublishing(true);
    try {
      const createdPost = await createSocialPostInFirestore({
        user,
        achievementId: chosen.id,
        achievementTitle: chosen.title,
        achievementDescription: chosen.description,
        achievementCategory: chosen.category,
        statHighlight: chosen.statHighlight,
        caption: cleanCaption,
      });
      setPosts((prev) => [createdPost, ...prev]);
      setCaption('');
      setComposerOpen(false);
      if (filterMode === 'discover') {
        setFilterMode('all');
      }
      showToast('ok', 'Başarımın Sosyal Tünelde yayınlandı!');
    } catch (err: any) {
      showToast('err', err?.message || 'Paylaşım yapılamadı.');
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleFollow = async (targetUserId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (followBusyMap[targetUserId]) return;

    setFollowBusyMap((prev) => ({ ...prev, [targetUserId]: true }));
    try {
      const result = await toggleFollowInFirestore(targetUserId, user);
      if (onUserUpdated) {
        onUserUpdated({ ...user, followingCount: result.followingCount });
      }
      setSearchResults((prev) =>
        prev.map((u) =>
          u.id === targetUserId
            ? {
                ...u,
                isFollowing: result.isFollowing,
                isMutual: result.isFollowing && u.isFollower,
                followersCount: result.followersCount,
              }
            : u
        )
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.authorId === targetUserId
            ? {
                ...p,
                author: {
                  ...p.author,
                  isFollowing: result.isFollowing,
                  isMutual: result.isFollowing && p.author.isFollower,
                  followersCount: result.followersCount,
                },
              }
            : p
        )
      );
      if (filterMode === 'following') {
        void fetchPosts(true);
      }
      showToast('ok', result.message);
    } catch (err: any) {
      showToast('err', err?.message || 'Takip güncellenirken hata oluştu.');
    } finally {
      setFollowBusyMap((prev) => ({ ...prev, [targetUserId]: false }));
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      const res = await toggleLikeSocialPostInFirestore(postId, user);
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
    if (!user) {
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
      const newComment = await addCommentSocialPostInFirestore(postId, user, text);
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
    if (!user) return;
    try {
      await deleteSocialPostInFirestore(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showToast('ok', 'Gönderi Sosyal Tünelden kaldırıldı.');
    } catch {
      showToast('err', 'Gönderi silinemedi.');
    }
  };

  const handlePublishStudyCheckin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    const cleanNote = checkinNote.trim().slice(0, 200);
    if (cleanNote) {
      const prof = checkProfanity(cleanNote);
      if (prof.hasProfanity) {
        showToast('err', 'Çalışma bildiriminde uygunsuz ifade tespit edildi.');
        return;
      }
    }

    setCheckinBusy(true);
    try {
      const created = await publishFriendStudyActivityInFirestore({
        user,
        activityType: 'checkin',
        title: 'Çalışma Başlattı!',
        detail: cleanNote || `${user.grade} hedefi için şu an masa başında çalışıyor.`,
        statBadge: 'Çalışıyor',
      });
      if (created) {
        setFriendActivities((prev) => [created, ...prev].slice(0, 15));
      }
      setCheckinNote('');
      showToast('ok', 'Arkadaşlarına çalışma bildirimi gönderildi!');
    } catch {
      showToast('err', 'Bildirim gönderilemedi.');
    } finally {
      setCheckinBusy(false);
    }
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    const opponent = followingUsers.find((f) => f.id === challengeOpponentId);
    if (!opponent) {
      showToast('err', 'Meydan okumak için önce takip ettiğin bir arkadaşını seç.');
      return;
    }
    setChallengeCreating(true);
    try {
      const created = await createWeeklyChallengeInFirestore({
        challenger: user,
        opponent,
        metric: challengeMetric,
        targetAmount: challengeTarget,
      });
      setChallenges((prev) => [created, ...prev]);
      showToast('ok', `${opponent.name} ile haftalık meydan okuma başlatıldı!`);
      void fetchActivities(true);
    } catch (err: any) {
      showToast('err', err?.message || 'Meydan okuma gönderilemedi.');
    } finally {
      setChallengeCreating(false);
    }
  };

  const handleRespondChallenge = async (
    challengeId: string,
    action: 'accept' | 'decline'
  ) => {
    if (!user) return;
    setChallengeBusyMap((prev) => ({ ...prev, [challengeId]: true }));
    try {
      const updated = await respondWeeklyChallengeInFirestore(challengeId, action, user);
      if (updated) {
        setChallenges((prev) => prev.map((c) => (c.id === challengeId ? updated : c)));
        showToast(
          'ok',
          action === 'accept'
            ? 'Meydan okuma kabul edildi! Haftalık düello başladı.'
            : 'Meydan okuma daveti reddedildi.'
        );
        void fetchActivities(true);
      }
    } catch {
      showToast('err', 'Meydan okuma yanıtlanırken hata oluştu.');
    } finally {
      setChallengeBusyMap((prev) => ({ ...prev, [challengeId]: false }));
    }
  };

  const selectedShareOption = shareableOptions.find((o) => o.id === selectedShareId) || null;

  return (
    <div className="space-y-6">
      {/* HERO HEADER */}
      <section className="soft-glass-card rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>okulGO Sosyal Tünel</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Başarılarını Paylaş, Arkadaşlarını Takip Et
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Kilidini açtığın rozetleri, çalışma sürelerini ve lig sıçramalarını gönderi olarak paylaş; arkadaşlarının başarılarını alkışla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setComposerOpen((prev) => !prev)}
                className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Başarım Paylaş</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenProfile(user.id)}
                className="px-4 py-2.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RobiUserAvatar user={user} sizeClass="w-5 h-5 rounded-lg" />
                <span>Profilim</span>
                {typeof user.followersCount === 'number' && (
                  <span className="text-[#0D84FF] dark:text-sky-300 tabular-nums">
                    · {user.followersCount}
                  </span>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>Paylaşmak İçin Giriş Yap</span>
            </button>
          )}
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold border flex items-center justify-between gap-2 ${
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

      {/* ACHIEVEMENT POST COMPOSER */}
      {composerOpen && user && (
        <form
          onSubmit={handlePublishPost}
          className="soft-glass-card rounded-3xl p-5 sm:p-6 border-2 border-[#0D84FF]/35 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Yeni Başarım Gönderisi Oluştur
                </h2>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Açtığın rozetlerden veya çalışma kilometre taşlarından birini seç
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="p-2 rounded-full soft-glass-sub cursor-pointer"
              aria-label="Paylaşım kutusunu kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {shareableOptions.length === 0 ? (
            <div className="soft-glass-sub rounded-2xl p-4 text-xs font-bold text-slate-600 dark:text-slate-300">
              Henüz kilidini açtığın bir rozet veya 5 dakikalık çalışma kaydın yok. Bir Pomodoro, oyun ya da test tamamlayıp ilk başarımını paylaşabilirsin!
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {shareableOptions.map((opt) => {
                  const isSelected = opt.id === selectedShareId;
                  const cat = getCategoryStyle(opt.category);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedShareId(opt.id)}
                      className={`p-3 rounded-2xl text-left transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[#0D84FF]/15 border-[#0D84FF] shadow-sm'
                          : 'soft-glass-sub border-transparent hover:border-[#0D84FF]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {opt.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.pill}`}
                        >
                          {cat.label}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 line-clamp-2">
                        {opt.description}
                      </p>
                      {opt.statHighlight && (
                        <p className="text-[11px] font-extrabold text-[#0D84FF] dark:text-sky-300 mt-1 tabular-nums">
                          {opt.statHighlight}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedShareOption && (
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <input
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={280}
                    placeholder="Başarımınla ilgili arkadaşlarına bir not bırak..."
                    className="flex-1 px-4 py-2.5 rounded-2xl soft-glass-input text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                  />
                  <button
                    type="submit"
                    disabled={publishing}
                    className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span>{publishing ? 'Yayınlanıyor...' : 'Tünelde Paylaş'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </form>
      )}

      {/* FRIEND STUDY NOTIFICATIONS STRIP */}
      {user && (
        <section className="soft-glass-card rounded-3xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Arkadaş Çalışma Bildirimleri
                </h2>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pomodoro, günlük seri ve anlık masa başı çalışma bildirimleri
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchActivities(false)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${activitiesLoading ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
          </div>

          <form onSubmit={handlePublishStudyCheckin} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={checkinNote}
              onChange={(e) => setCheckinNote(e.target.value)}
              maxLength={180}
              placeholder="Arkadaşlarına kısa çalışma notu bırak (örn: LGS Matematik denemesi çözüyorum)..."
              className="flex-1 min-h-[44px] px-4 py-2 rounded-full soft-glass-input text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
            />
            <button
              type="submit"
              disabled={checkinBusy}
              className="min-h-[44px] px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
            >
              <Flame className="w-4 h-4" />
              <span>{checkinBusy ? 'Gönderiliyor...' : 'Çalışıyorum Bildir'}</span>
            </button>
          </form>

          {friendActivities.length === 0 ? (
            <div className="soft-glass-sub rounded-2xl px-4 py-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              Henüz arkadaş çalışma bildirimi yok. Yukarıdan ilk çalışma bildirimini paylaşabilir veya @Arkadaş Bul’dan arkadaş ekleyebilirsin!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {friendActivities.slice(0, 6).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onOpenProfile(act.userId)}
                  className="soft-glass-sub rounded-2xl p-3 text-left flex items-start gap-2.5 hover:border-[#0D84FF]/40 transition-colors cursor-pointer"
                >
                  <RobiUserAvatar
                    avatarConfig={act.userAvatarConfig}
                    sizeClass="w-9 h-9 rounded-xl shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {act.userName}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 shrink-0">
                        {formatRelativeTime(act.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 truncate">
                      {act.title}
                      {act.statBadge ? ` · ${act.statBadge}` : ''}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 line-clamp-2">
                      {act.detail}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* FILTER TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'all'
                ? 'bg-[#0D84FF] text-white shadow-md'
                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Tüm Tünel</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('following')}
            className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'following'
                ? 'bg-[#0D84FF] text-white shadow-md'
                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Takip Ettiklerim</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('challenges')}
            className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'challenges'
                ? 'bg-[#0D84FF] text-white shadow-md'
                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>Meydan Okuma & Sıralama</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('discover')}
            className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'discover'
                ? 'bg-[#0D84FF] text-white shadow-md'
                : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>@Arkadaş Bul</span>
          </button>
        </div>

        {user && (
          <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#0D84FF]" />
              {formatStudyDuration(computeUserStudyMinutes(user))}
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              {getEffectiveStreakState(user, loadLocalStreak()).currentStreak} Gün
            </span>
          </div>
        )}
      </div>

      {/* WEEKLY CHALLENGES & FRIEND LEADERBOARD */}
      {filterMode === 'challenges' && (
        <section className="space-y-5">
          {!token || !user ? (
            <div className="soft-glass-card rounded-3xl p-8 text-center space-y-3">
              <Swords className="w-10 h-10 text-[#0D84FF] mx-auto" />
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Arkadaşlarınla haftalık düello başlatmak için giriş yapmalısın
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer"
              >
                Giriş Yap
              </button>
            </div>
          ) : (
            <>
              {/* Create Challenge Card */}
              <form
                onSubmit={handleCreateChallenge}
                className="soft-glass-card rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                      <Swords className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        Haftalık Arkadaş Meydan Okuması Başlat
                      </h3>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        7 günlük hedef seç ve takip ettiğin bir arkadaşına düello daveti gönder
                      </p>
                    </div>
                  </div>
                </div>

                {followingUsers.length === 0 ? (
                  <div className="soft-glass-sub rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Meydan okumak için önce en az bir arkadaşını takip etmelisin.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilterMode('discover')}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      @Arkadaş Bul’a Git
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                        Rakip Arkadaş
                      </label>
                      <select
                        value={challengeOpponentId}
                        onChange={(e) => setChallengeOpponentId(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl soft-glass-input text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                      >
                        {followingUsers.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} {f.username ? `(@${f.username})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                        Yarışma Alanı
                      </label>
                      <select
                        value={challengeMetric}
                        onChange={(e) => {
                          const next = e.target.value as WeeklyChallengeMetric;
                          setChallengeMetric(next);
                          setChallengeTarget(next === 'score' ? 150 : 5);
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl soft-glass-input text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                      >
                        <option value="pomodoro">Pomodoro Oturumu</option>
                        <option value="score">Lig Puanı</option>
                        <option value="tests">Konu Testi</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                        Haftalık Hedef
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50000}
                        value={challengeTarget}
                        onChange={(e) => setChallengeTarget(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl soft-glass-input text-xs font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={challengeCreating}
                      className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Swords className="w-4 h-4" />
                      <span>{challengeCreating ? 'Gönderiliyor...' : 'Meydan Oku'}</span>
                    </button>
                  </div>
                )}
              </form>

              {/* Active & Pending Challenges */}
              <div className="soft-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    Haftalık Düellolarım ({challenges.filter((c) => c.status !== 'declined').length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void fetchChallengesData(false)}
                    className="min-h-[40px] px-3 py-1.5 rounded-full soft-glass-sub text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${challengesLoading ? 'animate-spin' : ''}`} />
                    <span>Güncelle</span>
                  </button>
                </div>

                {challengesLoading ? (
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 py-4 text-center">
                    Haftalık meydan okumalar yükleniyor...
                  </p>
                ) : challenges.filter((c) => c.status !== 'declined').length === 0 ? (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 py-4 text-center">
                    Henüz aktif veya bekleyen bir haftalık meydan okuman yok. Yukarıdan arkadaşını düelloya davet edebilirsin!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {challenges
                      .filter((c) => c.status !== 'declined')
                      .map((ch) => {
                        const myUid = user.firebaseUid || user.id;
                        const isIncomingPending = ch.status === 'pending' && ch.opponentId === myUid;
                        const cGain = Math.max(0, ch.challengerCurrent - ch.challengerBaseline);
                        const oGain = Math.max(0, ch.opponentCurrent - ch.opponentBaseline);
                        const cPct = Math.min(100, Math.round((cGain / ch.targetAmount) * 100));
                        const oPct = Math.min(100, Math.round((oGain / ch.targetAmount) * 100));
                        const unitLabel =
                          ch.metric === 'pomodoro'
                            ? 'Pomodoro'
                            : ch.metric === 'tests'
                            ? 'Test'
                            : 'Puan';

                        return (
                          <div
                            key={ch.id}
                            className="soft-glass-sub rounded-3xl p-4 space-y-3 border border-slate-200/70 dark:border-white/10"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                Hedef: {ch.targetAmount} {unitLabel}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  ch.status === 'completed'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : ch.status === 'active'
                                    ? 'bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                }`}
                              >
                                {ch.status === 'completed'
                                  ? 'Tamamlandı'
                                  : ch.status === 'active'
                                  ? 'Devam Ediyor'
                                  : 'Onay Bekliyor'}
                              </span>
                            </div>

                            <div className="space-y-2.5">
                              {/* Challenger Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProfile(ch.challengerId)}
                                    className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white hover:text-[#0D84FF] cursor-pointer truncate"
                                  >
                                    <RobiUserAvatar
                                      avatarConfig={ch.challengerAvatarConfig}
                                      sizeClass="w-5 h-5 rounded-md"
                                    />
                                    <span className="truncate">{ch.challengerName}</span>
                                  </button>
                                  <span className="tabular-nums text-[#0D84FF] dark:text-sky-300">
                                    {cGain} / {ch.targetAmount}
                                  </span>
                                </div>
                                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#1D2A42] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#0D84FF] transition-all duration-500"
                                    style={{ width: `${cPct}%` }}
                                  />
                                </div>
                              </div>

                              {/* Opponent Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProfile(ch.opponentId)}
                                    className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white hover:text-indigo-500 cursor-pointer truncate"
                                  >
                                    <RobiUserAvatar
                                      avatarConfig={ch.opponentAvatarConfig}
                                      sizeClass="w-5 h-5 rounded-md"
                                    />
                                    <span className="truncate">{ch.opponentName}</span>
                                  </button>
                                  <span className="tabular-nums text-indigo-600 dark:text-indigo-300">
                                    {oGain} / {ch.targetAmount}
                                  </span>
                                </div>
                                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#1D2A42] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                                    style={{ width: `${oPct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            {isIncomingPending && (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={Boolean(challengeBusyMap[ch.id])}
                                  onClick={() => void handleRespondChallenge(ch.id, 'accept')}
                                  className="flex-1 min-h-[40px] px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Kabul Et</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(challengeBusyMap[ch.id])}
                                  onClick={() => void handleRespondChallenge(ch.id, 'decline')}
                                  className="flex-1 min-h-[40px] px-3 py-1.5 rounded-full soft-glass-card text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
                                >
                                  Reddet
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Friend Ranking Table */}
              <div className="soft-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Arkadaşlar Arası Puan Sıralaması ({friendRanking.length})
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Takip edilen arkadaşlar & sen
                  </span>
                </div>

                {friendRanking.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 py-4 text-center">
                    Henüz sıralamada gösterilecek arkadaş yok.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-2xl soft-glass-sub overflow-hidden">
                    {friendRanking.map((entry) => {
                      const isMe = entry.id === user.id || entry.id === user.firebaseUid;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => onOpenProfile(entry.id)}
                          className={`w-full p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                            isMe
                              ? 'bg-sky-100/80 dark:bg-[#1A2D4A]'
                              : 'hover:bg-slate-100 dark:hover:bg-[#1D2A42]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                                entry.rank === 1
                                  ? 'bg-amber-400 text-slate-900'
                                  : 'bg-white dark:bg-[#151F32] text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                            <RobiUserAvatar
                              avatarConfig={entry.avatarConfig}
                              sizeClass="w-9 h-9 rounded-xl shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {entry.name} {isMe ? '(Sen)' : ''}
                              </p>
                              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                {entry.username ? `@${entry.username} · ` : ''}
                                {entry.grade}
                                {entry.section ? ` · ${entry.section}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 tabular-nums">
                            <span className="hidden sm:inline text-[11px] font-bold text-slate-500 dark:text-slate-400">
                              {entry.pomodoroCount} Pomodoro · {entry.testsCompletedCount} Test
                            </span>
                            <span className="px-3 py-1 rounded-full bg-[#0D84FF] text-white text-xs font-bold">
                              {entry.totalScore} Puan
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {/* DISCOVER BY @USERNAME */}
      {filterMode === 'discover' && (
        <section className="soft-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          {!token || !user ? (
            <div className="text-center space-y-3 py-4">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Arkadaş aramak için giriş yapmalısın
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-5 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer"
              >
                Giriş Yap
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  @Kullanıcı Adı ile Arkadaş Bul
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Gizlilik gereği tüm üyeler listelenmez; arkadaşının tam veya kısmi @kullanıcı_adını yazarak profiline ulaşabilirsin.
                </p>
              </div>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Örn: @cinar veya okulgo..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full soft-glass-input text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D84FF]"
                />
              </div>

              {searchQuery.trim().replace(/^@+/, '').length < 2 ? (
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Aramaya başlamak için en az 2 karakter yaz.
                </p>
              ) : searchLoading ? (
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Kullanıcı aranıyor...
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Bu kullanıcı adıyla eşleşen üye bulunamadı.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {searchResults.map((u) => (
                    <div
                      key={u.id}
                      className="soft-glass-sub rounded-3xl p-4 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProfile(u.id)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <RobiUserAvatar
                          avatarConfig={u.avatarConfig}
                          sizeClass="w-12 h-12 rounded-2xl shrink-0"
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
                            @{u.username} · {u.grade}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatStudyDuration(u.totalStudyMinutes)} · {u.totalScore} Puan
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(u.id)}
                          disabled={Boolean(followBusyMap[u.id])}
                          className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                            u.isFollowing
                              ? 'soft-glass-card text-emerald-600 dark:text-emerald-300 border border-emerald-400/40'
                              : 'bg-[#0D84FF] text-white'
                          }`}
                        >
                          {u.isFollowing ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Takiptesin</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Takip Et</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* FEED POSTS */}
      {(filterMode === 'all' || filterMode === 'following') && (
        <section className="space-y-4">
          {loading ? (
            <div className="soft-glass-card rounded-3xl p-10 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
              Sosyal Tünel akışı yükleniyor...
            </div>
          ) : posts.length === 0 ? (
            <div className="soft-glass-card rounded-3xl p-10 text-center space-y-3">
              <Award className="w-10 h-10 text-[#0D84FF] mx-auto" />
              <div className="space-y-1">
                <p className="text-base font-extrabold text-slate-900 dark:text-white">
                  {filterMode === 'following'
                    ? 'Takip ettiklerinden henüz paylaşım yok'
                    : 'Sosyal Tünelde ilk paylaşımı sen yap!'}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {filterMode === 'following'
                    ? '@Arkadaş Bul sekmesinden arkadaşlarını takip ederek paylaşımlarını burada görebilirsin.'
                    : 'Yukarıdaki "Başarım Paylaş" düğmesinden kazandığın rozeti toplulukla paylaş.'}
                </p>
              </div>
              {user && shareableOptions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-[#0D84FF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>İlk Başarımı Paylaş</span>
                </button>
              )}
            </div>
          ) : (
            posts.map((post) => {
              const cat = getCategoryStyle(post.achievementCategory);
              const isOwnPost = Boolean(user && user.id === post.authorId);
              const canDelete = Boolean(user && (isOwnPost || user.role === 'admin'));
              const isCommentsOpen = Boolean(openCommentsMap[post.id]);

              return (
                <article
                  key={post.id}
                  className="soft-glass-card rounded-3xl p-4 sm:p-6 space-y-4 transition-all"
                >
                  {/* Author Row */}
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(post.authorId)}
                      className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <RobiUserAvatar
                          avatarConfig={post.author.avatarConfig}
                          sizeClass="w-11 h-11 rounded-2xl"
                        />
                        {post.author.isOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#121D32]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-[#0D84FF] transition-colors truncate">
                            {post.author.name}
                          </span>
                          {post.author.isMutual && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                              Karşılıklı
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                          {post.author.username ? `@${post.author.username} · ` : ''}
                          {post.author.grade} · {formatRelativeTime(post.createdAt)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isOwnPost && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(post.authorId)}
                          disabled={Boolean(followBusyMap[post.authorId])}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            post.author.isFollowing
                              ? 'soft-glass-sub text-emerald-600 dark:text-emerald-300 border border-emerald-400/40'
                              : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white'
                          }`}
                        >
                          {post.author.isFollowing ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Takiptesin</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Takip Et</span>
                            </>
                          )}
                        </button>
                      )}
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
                  </div>

                  {/* Caption */}
                  {post.caption && (
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                      {post.caption}
                    </p>
                  )}

                  {/* Highlighted Achievement Banner Card */}
                  <div className="soft-glass-sub rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${cat.iconBg}`}
                      >
                        <Trophy className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {post.achievementTitle}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.pill}`}
                          >
                            {cat.label}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {post.achievementDescription}
                        </p>
                      </div>
                    </div>

                    {post.statHighlight && (
                      <div className="px-3.5 py-1.5 rounded-full bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 text-xs font-extrabold whitespace-nowrap tabular-nums self-start sm:self-center">
                        {post.statHighlight}
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2.5">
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

                    <button
                      type="button"
                      onClick={() => onOpenProfile(post.authorId)}
                      className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 hover:underline cursor-pointer"
                    >
                      Profili Gör
                    </button>
                  </div>

                  {/* Comments Drawer */}
                  {isCommentsOpen && (
                    <div className="pt-3 space-y-2.5 border-t border-slate-200/60 dark:border-white/10">
                      {post.comments.length === 0 ? (
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Henüz yorum yok. İlk tebrik yorumunu sen yaz!
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {post.comments.map((c) => (
                            <div
                              key={c.id}
                              className="soft-glass-sub rounded-2xl px-3 py-2 flex items-start gap-2.5"
                            >
                              <button
                                type="button"
                                onClick={() => onOpenProfile(c.authorId)}
                                className="shrink-0 cursor-pointer"
                              >
                                <RobiUserAvatar
                                  avatarConfig={c.authorAvatarConfig}
                                  sizeClass="w-7 h-7 rounded-xl"
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProfile(c.authorId)}
                                    className="text-slate-900 dark:text-white hover:text-[#0D84FF] cursor-pointer"
                                  >
                                    {c.authorName}
                                  </button>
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

                      {user ? (
                        <div className="flex items-center gap-2 pt-1">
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
                            className="px-4 py-2 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            Gönder
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenAuth}
                          className="text-xs font-bold text-[#0D84FF] hover:underline cursor-pointer"
                        >
                          Yorum yapmak için giriş yap
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
};
