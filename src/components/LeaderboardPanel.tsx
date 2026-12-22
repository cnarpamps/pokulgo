import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Crown,
  Clock,
  Gamepad2,
  ClipboardCheck,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  UserPlus,
  Users,
  Search,
  MessageSquareHeart,
} from 'lucide-react';
import { LeaderboardEntry, User } from '../types';
import { subscribeToLiveUsersUpdates } from '../utils/liveUsersSync';
import {
  fetchFollowingIdsFromFirestore,
  fetchLeaderboardFromFirestore,
} from '../services/firestoreSocial';
import { AppTab } from './HomePage';
import {
  LEAGUE_TIERS,
  LeagueId,
  LeagueShieldIcon,
  getLeagueForScore,
  getNextLeagueProgress,
} from '../data/leagues';
import { RobiUserAvatar } from './RobiMascotIcon';
import {
  canViewUncensoredLeagueNames,
  maskPersonName,
  maskUsername,
} from '../utils/maskSensitive';
import { ClassLeagueCard } from './ClassLeagueCard';

interface LeaderboardPanelProps {
  user: User | null;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onOpenSubscription: () => void;
  onStartDm?: (userId: string) => void;
  onOpenProfile?: (userId: string) => void;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  user,
  onNavigate,
  onOpenAuth,
  onOpenSubscription,
  onStartDm,
  onOpenProfile,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [scopeFilter, setScopeFilter] = useState<'all' | 'grade' | 'section' | 'friends'>('all');
  const [selectedLeague, setSelectedLeague] = useState<'all' | LeagueId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLeaderboard = async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const [list, friendIds] = await Promise.all([
        fetchLeaderboardFromFirestore(),
        user ? fetchFollowingIdsFromFirestore(user) : Promise.resolve([]),
      ]);
      setEntries(list);
      setFollowingIds(friendIds);
    } catch (err) {
      console.error('Failed to load leagues:', err);
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchLeaderboard(false);
    const unsubscribeLive = subscribeToLiveUsersUpdates(() => {
      fetchLeaderboard(true);
    });
    return () => {
      unsubscribeLive();
    };
  }, [user?.id, user?.role, user?.pomodoroCount, user?.gamesPlayedCount, user?.testsCompletedCount]);

  const myEntry = user ? entries.find((e) => e.id === user.id) : null;
  const fallbackUserScore = user
    ? (user.pomodoroCount || 0) * 30 + (user.testsCompletedCount || 0) * 25 + (user.gamesPlayedCount || 0) * 20
    : 0;
  const myScore = myEntry ? myEntry.totalScore : fallbackUserScore;
  const myLeagueProgress = getNextLeagueProgress(myScore);

  const followingSet = useMemo(() => new Set(followingIds), [followingIds]);

  const scopedEntries = useMemo(() => {
    if (scopeFilter === 'all') return entries;
    const myGrade = (user?.grade || '').trim().toLocaleLowerCase('tr-TR');
    const mySection = (user?.section || '').trim().toLocaleLowerCase('tr-TR');
    return entries.filter((entry) => {
      if (scopeFilter === 'grade') {
        return Boolean(myGrade) && (entry.grade || '').trim().toLocaleLowerCase('tr-TR') === myGrade;
      }
      if (scopeFilter === 'section') {
        const entryGrade = (entry.grade || '').trim().toLocaleLowerCase('tr-TR');
        const entrySection = (entry.section || '').trim().toLocaleLowerCase('tr-TR');
        if (!myGrade || entryGrade !== myGrade) return false;
        if (!mySection) return entry.id === user?.id;
        return entrySection === mySection;
      }
      if (scopeFilter === 'friends') {
        return Boolean(user && (entry.id === user.id || followingSet.has(entry.id)));
      }
      return true;
    });
  }, [entries, scopeFilter, user, followingSet]);

  const leagueCounts = useMemo(() => {
    const counts: Record<LeagueId, number> = {
      bronz: 0,
      altin: 0,
      elmas: 0,
      obsidyen: 0,
    };
    scopedEntries.forEach((entry) => {
      const league = getLeagueForScore(entry.totalScore);
      counts[league.id] += 1;
    });
    return counts;
  }, [scopedEntries]);

  const canSeeRealNames = canViewUncensoredLeagueNames(user);

  const getEntryDisplay = (entry: LeaderboardEntry) => {
    const isMe = Boolean(user && user.id === entry.id);
    const canReveal = canSeeRealNames || isMe;
    const displayName = canReveal ? entry.name : maskPersonName(entry.name);
    const displayUsername = entry.username
      ? canReveal
        ? entry.username
        : maskUsername(entry.username).replace(/^@/, '')
      : undefined;
    return { isMe, canReveal, displayName, displayUsername };
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return scopedEntries.filter((entry) => {
      if (selectedLeague !== 'all' && getLeagueForScore(entry.totalScore).id !== selectedLeague) {
        return false;
      }
      if (q) {
        const isMe = Boolean(user && user.id === entry.id);
        const canReveal = canSeeRealNames || isMe;
        const searchableName = canReveal ? entry.name : maskPersonName(entry.name);
        const searchableUsername = entry.username
          ? canReveal
            ? entry.username
            : maskUsername(entry.username).replace(/^@/, '')
          : '';
        return (
          (searchableName || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (searchableUsername || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (entry.grade || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (entry.section || '').toLocaleLowerCase('tr-TR').includes(q)
        );
      }
      return true;
    });
  }, [scopedEntries, selectedLeague, searchQuery, user, canSeeRealNames]);

  const topThree = filteredEntries.slice(0, 3);

  const renderTierBadge = (entry: LeaderboardEntry) => {
    if (entry.role === 'teacher') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold shadow-sm">
          <Sparkles className="w-3 h-3" />
          Öğretmen
        </span>
      );
    }
    if (entry.role === 'admin' || entry.subscriptionTier === 'pro') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-[10px] font-bold shadow-sm">
          <ShieldCheck className="w-3 h-3" />
          okulGO Pro
        </span>
      );
    }
    if (entry.subscriptionTier === 'plus') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold shadow-sm">
          <Sparkles className="w-3 h-3" />
          okulGO Plus
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full soft-glass-sub text-slate-600 dark:text-slate-300 text-[10px] font-bold">
        Standart
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Hero Banner */}
      <div className="rounded-[30px] soft-glass-card text-slate-900 dark:text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div className="w-20 h-20 rounded-3xl bg-amber-100 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 shadow-sm flex items-center justify-center shrink-0">
            <LeagueShieldIcon tier={myLeagueProgress.current.id} className="w-14 h-14" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold">
              <Trophy className="w-3.5 h-3.5" />
              <span>Bronz → Altın → Elmas → Obsidyen · Şampiyonluk Ödülü: 1 Aylık Pro</span>
            </div>
            <h1 className="hyper-title text-2xl sm:text-4xl text-slate-900 dark:text-white">
              okulGO Ligler
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-medium leading-relaxed">
              Pomodoro oturumları, konu oyunları ve testlerle puan topla;{' '}
              <strong className="text-orange-600 dark:text-orange-400">Bronz</strong>&apos;dan başlayıp{' '}
              <strong className="text-amber-600 dark:text-amber-400">Altın</strong>,{' '}
              <strong className="text-[#0D84FF] dark:text-sky-400">Elmas</strong> ve zirvedeki{' '}
              <strong className="text-violet-600 dark:text-violet-400">Obsidyen Ligi</strong>&apos;ne yüksel!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-full px-6 py-3 bg-[#0D84FF] hover:bg-[#006EE6] shadow-md text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>okulGO Plus&apos;lı Ol!</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSubscription}
              className="rounded-full px-6 py-3 bg-[#0D84FF] hover:bg-[#006EE6] shadow-md text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Üyelik Durumum</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fetchLeaderboard(false)}
            disabled={loading}
            title="Ligleri Yenile"
            className="p-3 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Private Class League Section */}
      <ClassLeagueCard
        user={user}
        variant="leaderboard"
        onOpenAuth={onOpenAuth}
        onOpenSubscription={onOpenSubscription}
        onStartDm={onStartDm}
        onOpenProfile={onOpenProfile}
      />

      {/* Scope Filter Tabs (Genel / Sınıfım / Şubem / Arkadaşlarım) */}
      <div className="soft-glass-card rounded-[26px] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Genel Sıralama' },
              { id: 'grade', label: user?.grade ? `Sınıfım (${user.grade})` : 'Sınıfım' },
              {
                id: 'section',
                label:
                  user?.grade && user?.section
                    ? `Şubem (${user.grade} ${user.section})`
                    : 'Şubem',
              },
              { id: 'friends', label: `Arkadaşlarım (${followingIds.length})` },
            ] as const
          ).map((tab) => {
            const active = scopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D84FF] text-white shadow-md'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums px-2">
          {scopedEntries.length} Öğrenci Listeleniyor
        </span>
      </div>

      {/* 4-Tier League Progression Selector Cards (Bronz -> Altın -> Elmas -> Obsidyen) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Lig Basamakları (Bronzdan Obsidyene)
          </h2>
          <button
            type="button"
            onClick={() => setSelectedLeague('all')}
            className={`min-h-[44px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              selectedLeague === 'all'
                ? 'bg-[#0D84FF] border border-[#0D84FF] text-white shadow-md'
                : 'soft-glass-sub text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#26354E]'
            }`}
          >
            Tüm Ligler ({scopedEntries.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {LEAGUE_TIERS.map((tier, idx) => {
            const isSelected = selectedLeague === tier.id;
            const isMyLeague = Boolean(user && myLeagueProgress.current.id === tier.id);
            const count = leagueCounts[tier.id];
            const rangeText =
              tier.maxScore !== null ? `${tier.minScore} – ${tier.maxScore} Puan` : `${tier.minScore}+ Puan`;

            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedLeague(isSelected ? 'all' : tier.id)}
                className={`text-left rounded-[28px] p-4 border shadow-md hover:shadow-lg transition-all cursor-pointer relative flex flex-col justify-between gap-3 ${
                  isSelected
                    ? `${tier.cardBgClass} border-[#0D84FF] ring-2 ring-[#0D84FF]`
                    : `${tier.cardBgClass} ${tier.borderClass}`
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#151F32] border border-slate-200 dark:border-[#26354E] flex items-center justify-center shrink-0 shadow-sm">
                      <LeagueShieldIcon tier={tier.id} className="w-9 h-9" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {idx + 1}. Kademe
                      </span>
                      <h3 className={`text-base font-bold ${tier.textClass}`}>{tier.name}</h3>
                    </div>
                  </div>

                  {isMyLeague && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-[10px] font-bold shrink-0">
                      Ligin
                    </span>
                  )}
                </div>

                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug">
                  {tier.tagline}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-[#26354E] text-[11px] font-bold">
                  <span className={`px-2.5 py-0.5 rounded-full ${tier.badgeBgClass}`}>{rangeText}</span>
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 tabular-nums">
                    <Users className="w-3.5 h-3.5" />
                    {count} Öğrenci
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Current User League & Next Tier Progress */}
      {user && (
        <div className="rounded-[28px] soft-glass-card border-[#0D84FF] p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <RobiUserAvatar
              user={user}
              avatarConfig={user.avatarConfig}
              sizeClass="w-14 h-14"
            />
            <div className="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-center shrink-0">
              <LeagueShieldIcon tier={myLeagueProgress.current.id} className="w-11 h-11" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {user.name} · {myLeagueProgress.current.name}
                </span>
                {user.username && (
                  <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                    @{user.username}
                  </span>
                )}
                {myEntry && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-[11px] font-bold tabular-nums">
                    Genel #{myEntry.rank}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {user.pomodoroCount || 0} Pomodoro · {user.gamesPlayedCount || 0} Oyun · {user.testsCompletedCount || 0} Test · Toplam{' '}
                <strong className="text-slate-900 dark:text-white">{myScore} Puan</strong>
              </p>
            </div>
          </div>

          <div className="w-full md:w-72 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className={myLeagueProgress.current.textClass}>{myLeagueProgress.current.name}</span>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                {myLeagueProgress.next
                  ? `${myLeagueProgress.next.name} için ${myLeagueProgress.pointsToNext} Puan kaldı`
                  : 'En üst Obsidyen Ligi!'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-[#1D2A42] overflow-hidden border border-slate-300 dark:border-[#2D4060]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${myLeagueProgress.current.progressBarClass}`}
                style={{ width: `${myLeagueProgress.percent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Scoring Guide & Quick Boost Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[26px] soft-glass-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-md">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                Pomodoro Tamamla
              </span>
              <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                +30 Lig Puanı
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shadow-md"
          >
            <span>Başla</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-[26px] bg-indigo-50 dark:bg-[#1E1B3A] border border-indigo-200 dark:border-indigo-800 shadow-lg p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                Konu Testi Çöz
              </span>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                +25 Lig Puanı
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shadow-md"
          >
            <span>Test Çöz</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-[26px] bg-orange-50 dark:bg-[#2E1E12] border border-orange-200 dark:border-orange-800 shadow-lg p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                Maarif Oyunu Oyna
              </span>
              <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400">
                +20 Lig Puanı
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="px-4 py-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shadow-md"
          >
            <span>Oyna</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      {!loading && topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const isFirst = entry.rank === 1 || (selectedLeague !== 'all' && idx === 0);
            const entryLeague = getLeagueForScore(entry.totalScore);
            const { canReveal, displayName, displayUsername } = getEntryDisplay(entry);
            const canOpenEntryProfile = Boolean(onOpenProfile && canReveal);
            return (
              <div
                key={entry.id}
                className={`rounded-[28px] p-5 border shadow-lg flex flex-col justify-between gap-4 ${
                  isFirst
                    ? 'bg-amber-50 dark:bg-[#2B2010] border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                    : 'soft-glass-card text-slate-900 dark:text-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    disabled={!canOpenEntryProfile}
                    onClick={() => {
                      if (canOpenEntryProfile) onOpenProfile?.(entry.id);
                    }}
                    className={`flex items-center gap-3 min-w-0 text-left group ${
                      canOpenEntryProfile ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm ${
                        isFirst
                          ? 'bg-amber-400 text-slate-900'
                          : 'bg-[#0D84FF] text-white'
                      }`}
                    >
                      {isFirst ? <Crown className="w-4 h-4" /> : `#${entry.rank}`}
                    </div>
                    <RobiUserAvatar avatarConfig={entry.avatarConfig} sizeClass="w-11 h-11" />
                    <div className="min-w-0">
                      <h3
                        className={`text-base font-bold truncate transition-colors ${
                          canOpenEntryProfile ? 'group-hover:text-[#0D84FF]' : ''
                        }`}
                      >
                        {displayName}
                      </h3>
                      <span className="text-[11px] font-medium block truncate">
                        {displayUsername ? `@${displayUsername} · ` : ''}
                        {entry.grade}
                        {entry.section ? ` · ${entry.section}` : ''}
                      </span>
                    </div>
                  </button>
                  <LeagueShieldIcon tier={entryLeague.id} className="w-9 h-9 shrink-0" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center py-2.5 rounded-2xl bg-slate-100 dark:bg-[#1D2A42] text-[11px]">
                  <div>
                    <span className="block font-medium text-slate-500 dark:text-slate-400">Pomodoro</span>
                    <strong className="text-sm font-bold tabular-nums">{entry.pomodoroCount}</strong>
                  </div>
                  <div>
                    <span className="block font-medium text-slate-500 dark:text-slate-400">Oyun</span>
                    <strong className="text-sm font-bold tabular-nums">{entry.gamesPlayedCount}</strong>
                  </div>
                  <div>
                    <span className="block font-medium text-slate-500 dark:text-slate-400">Test</span>
                    <strong className="text-sm font-bold tabular-nums">{entry.testsCompletedCount}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-[#26354E]">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${entryLeague.badgeBgClass}`}>
                    {entryLeague.name}
                  </span>
                  <span className="text-lg font-bold tabular-nums">
                    {entry.totalScore} Puan
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full League Rankings Table */}
      <div className="soft-glass-card rounded-[30px] p-4 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#26354E] pb-3.5">
          <div className="flex items-center gap-2.5">
            <LeagueShieldIcon
              tier={selectedLeague === 'all' ? myLeagueProgress.current.id : selectedLeague}
              className="w-6 h-6"
            />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {selectedLeague === 'all'
                ? `Tüm Liglerdeki Öğrenciler (${filteredEntries.length})`
                : `${LEAGUE_TIERS.find((l) => l.id === selectedLeague)?.name} Sıralaması (${filteredEntries.length})`}
            </h2>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={canSeeRealNames ? 'Öğrenci veya sınıf ara...' : 'Sınıf veya kod ara...'}
                aria-label="Lig sıralamasında ara"
                className="w-full pl-8 pr-3 py-1.5 rounded-full soft-glass-sub text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
            {!canSeeRealNames && (
              <span className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold whitespace-nowrap">
                İsimler gizli (Super okulGO açık görür)
              </span>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
              Anlık güncellenir
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            Lig sıralaması yükleniyor...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
              {scopeFilter === 'section' && !user?.section
                ? 'Şube filtresi için Profil veya Hesap Güvenliği kısmından şube bilgini eklemelisin.'
                : scopeFilter === 'friends' && followingIds.length === 0
                ? 'Henüz takip ettiğin arkadaşın yok. Sosyal Tünel > @Arkadaş Bul üzerinden arkadaş ekleyebilirsin.'
                : selectedLeague === 'all'
                ? 'Bu filtrede henüz puan kazanan öğrenci yok. İlk Pomodoro veya oyunu tamamlayarak lige katıl!'
                : 'Bu ligde ve filtrede henüz öğrenci yok. Puan toplayarak ilk yerleşen sen olabilirsin!'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-3xl soft-glass-sub overflow-hidden">
            {filteredEntries.map((entry, idx) => {
              const entryLeague = getLeagueForScore(entry.totalScore);
              const { isMe, canReveal, displayName, displayUsername } = getEntryDisplay(entry);
              const canOpenEntryProfile = Boolean(onOpenProfile && canReveal);
              return (
                <div
                  key={entry.id}
                  className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    isMe
                      ? 'bg-sky-100 dark:bg-[#1A2D4A]'
                      : 'hover:bg-slate-100 dark:hover:bg-[#1D2A42]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!canOpenEntryProfile}
                    onClick={() => {
                      if (canOpenEntryProfile) onOpenProfile?.(entry.id);
                    }}
                    className={`flex items-center gap-3.5 min-w-0 text-left group ${
                      canOpenEntryProfile ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0 tabular-nums shadow-sm ${
                        entry.rank === 1
                          ? 'bg-amber-400 text-slate-900'
                          : entry.rank <= 3
                          ? 'bg-[#0D84FF] text-white'
                          : 'bg-white dark:bg-[#151F32] border border-slate-200 dark:border-[#26354E] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      #{selectedLeague === 'all' && scopeFilter === 'all' ? entry.rank : idx + 1}
                    </div>
                    <RobiUserAvatar avatarConfig={entry.avatarConfig} sizeClass="w-10 h-10" />
                    <LeagueShieldIcon tier={entryLeague.id} className="w-7 h-7 shrink-0" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-bold text-slate-900 dark:text-white transition-colors truncate ${
                            canOpenEntryProfile ? 'group-hover:text-[#0D84FF]' : ''
                          }`}
                        >
                          {displayName} {isMe && '(Sen)'}
                        </span>
                        {displayUsername && (
                          <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                            @{displayUsername}
                          </span>
                        )}
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${entryLeague.badgeBgClass}`}>
                          {entryLeague.shortName}
                        </span>
                        {renderTierBadge(entry)}
                        {entry.isMonthlyProWinner && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-bold">
                            1. Sıra Ödülü: 1 Aylık Pro
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                        {entry.grade}
                        {entry.section ? ` · ${entry.section}` : ''}
                      </span>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-5 text-xs tabular-nums shrink-0">
                    <div className="text-center">
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Pomodoro</span>
                      <span className="font-bold text-slate-900 dark:text-white">{entry.pomodoroCount}</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Oyun</span>
                      <span className="font-bold text-slate-900 dark:text-white">{entry.gamesPlayedCount}</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">Test</span>
                      <span className="font-bold text-slate-900 dark:text-white">{entry.testsCompletedCount}</span>
                    </div>
                    <div className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] text-white font-bold shadow-sm">
                      {entry.totalScore} Puan
                    </div>
                    {canOpenEntryProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile?.(entry.id)}
                        className="px-3 py-1.5 rounded-full soft-glass-card hover:border-[#0D84FF] text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
                      >
                        Profil
                      </button>
                    )}
                    {!isMe && canReveal && onStartDm && (
                      <button
                        type="button"
                        onClick={() => (user ? onStartDm(entry.id) : onOpenAuth())}
                        title={`${displayName} ile DM başlat`}
                        className="px-3 py-1.5 rounded-full soft-glass-card hover:border-[#0D84FF] text-[#0D84FF] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <MessageSquareHeart className="w-3.5 h-3.5" />
                        <span>Mesaj At</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
