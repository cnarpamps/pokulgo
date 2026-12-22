import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  KeyRound,
  MailCheck,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ActiveSessionInfo, User } from '../types';
import { MemberInspectorDrawer, UpdateMemberPayload } from './MemberInspectorDrawer';
import { RobiUserAvatar } from './RobiMascotIcon';
import { maskEmail } from '../utils/maskSensitive';

export type GrantTierType = 'pro' | 'plus' | 'ultra' | 'teacher' | 'free';

interface RegisteredUsersTableProps {
  users: User[];
  activeSessions?: ActiveSessionInfo[];
  onlineCount?: number;
  freshUserIds?: Set<string>;
  currentAdminId?: string;
  loading: boolean;
  error?: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  grantingUserId: string | null;
  onGrantTier: (params: {
    userId?: string;
    email?: string;
    tier: GrantTierType;
    makeAdmin?: boolean;
  }) => void;
  onVerifyUser?: (userId: string, verified: boolean) => void;
  onResetUserPassword?: (userId: string, newPassword: string) => Promise<boolean>;
  onUpdateMember?: (userId: string, payload: UpdateMemberPayload) => Promise<boolean>;
  onDeleteMember?: (userId: string) => Promise<boolean>;
  onOpenAddMember?: () => void;
}

type RoleTierFilter = 'all' | 'online' | 'new' | 'unverified' | 'premium' | 'standard';
type SortMode = 'newest' | 'online' | 'name';

export const RegisteredUsersTable: React.FC<RegisteredUsersTableProps> = ({
  users,
  activeSessions = [],
  onlineCount,
  freshUserIds,
  currentAdminId,
  loading,
  error,
  searchQuery,
  onSearchChange,
  grantingUserId,
  onGrantTier,
  onVerifyUser,
  onResetUserPassword,
  onUpdateMember,
  onDeleteMember,
  onOpenAddMember,
}) => {
  const [filterMode, setFilterMode] = useState<RoleTierFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const nowMs = Date.now();
  const isRecentlyRegistered = (createdAt?: string) => {
    if (!createdAt) return false;
    const ms = new Date(createdAt).getTime();
    return Number.isFinite(ms) && nowMs - ms < 24 * 60 * 60 * 1000;
  };

  const guestCount = useMemo(
    () => activeSessions.filter((s) => s.isGuest).length,
    [activeSessions]
  );

  const stats = useMemo(() => {
    let online = 0;
    let recent = 0;
    let unverified = 0;
    let premium = 0;
    let standard = 0;

    users.forEach((u) => {
      if (u.isOnline) online += 1;
      if (isRecentlyRegistered(u.createdAt)) recent += 1;
      if (!u.emailVerified) unverified += 1;
      const isPrem =
        u.role === 'admin' || u.role === 'teacher' || u.subscriptionTier === 'pro';
      if (isPrem) premium += 1;
      else standard += 1;
    });

    return {
      total: users.length,
      online: typeof onlineCount === 'number' ? onlineCount : online,
      recent,
      unverified,
      premium,
      standard,
    };
  }, [users, onlineCount]);

  const inspectedMember = useMemo(
    () => (inspectedUserId ? users.find((u) => u.id === inspectedUserId) || null : null),
    [users, inspectedUserId]
  );

  const filteredAndSortedUsers = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');

    const filtered = users.filter((u) => {
      if (q) {
        const matchesQuery =
          (u.name || 'Kullanıcı').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.username || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.email || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.grade || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.section || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.school || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (u.branch || '').toLocaleLowerCase('tr-TR').includes(q);
        if (!matchesQuery) return false;
      }

      if (filterMode === 'online') return Boolean(u.isOnline);
      if (filterMode === 'new') return isRecentlyRegistered(u.createdAt) || Boolean(freshUserIds?.has(u.id));
      if (filterMode === 'unverified') return !u.emailVerified;
      if (filterMode === 'premium') {
        return u.role === 'admin' || u.role === 'teacher' || u.subscriptionTier === 'pro';
      }
      if (filterMode === 'standard') {
        return u.role !== 'admin' && u.role !== 'teacher' && u.subscriptionTier !== 'pro';
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const aFresh = Boolean(freshUserIds?.has(a.id));
      const bFresh = Boolean(freshUserIds?.has(b.id));
      if (aFresh !== bFresh) return aFresh ? -1 : 1;

      if (sortMode === 'name') {
        return (a.name || '').localeCompare(b.name || '', 'tr-TR');
      }
      if (sortMode === 'online' && Boolean(a.isOnline) !== Boolean(b.isOnline)) {
        return a.isOnline ? -1 : 1;
      }
      if (sortMode === 'newest') {
        const aCreated = new Date(a.createdAt || a.lastLoginAt || 0).getTime();
        const bCreated = new Date(b.createdAt || b.lastLoginAt || 0).getTime();
        return bCreated - aCreated;
      }
      const aSeen = new Date(a.lastSeenAt || a.lastLoginAt || a.createdAt || 0).getTime();
      const bSeen = new Date(b.lastSeenAt || b.lastLoginAt || b.createdAt || 0).getTime();
      return bSeen - aSeen;
    });
  }, [users, searchQuery, filterMode, sortMode, freshUserIds]);

  const formatDateTime = (iso?: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const diffMs = nowMs - d.getTime();
    if (diffMs >= 0 && diffMs < 60 * 1000) return 'Az önce';
    if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
      return `${Math.max(1, Math.floor(diffMs / 60000))} dk önce`;
    }
    return d.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getSelectValueForUser = (target: User): GrantTierType => {
    if (target.role === 'admin') return 'ultra';
    if (target.role === 'teacher') return 'teacher';
    if (target.subscriptionTier === 'pro') return 'pro';
    if (target.subscriptionTier === 'plus') return 'plus';
    return 'free';
  };

  const getTierTextClass = (tier: GrantTierType) => {
    switch (tier) {
      case 'ultra':
      case 'pro':
        return 'text-[#0D84FF] dark:text-sky-300 border-sky-200 dark:border-[#2D4060]';
      case 'teacher':
        return 'text-indigo-600 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700/60';
      case 'plus':
        return 'text-orange-600 dark:text-orange-300 border-orange-200 dark:border-orange-700/60';
      default:
        return 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#26354E]';
    }
  };

  const filterTabs: Array<{ id: RoleTierFilter; label: string; count: number }> = [
    { id: 'all', label: 'Tümü', count: stats.total },
    { id: 'online', label: 'Çevrimiçi', count: stats.online },
    { id: 'new', label: 'Son 24s', count: stats.recent },
    { id: 'unverified', label: 'Onay Bekleyen', count: stats.unverified },
    { id: 'premium', label: 'Pro / Öğretmen', count: stats.premium },
    { id: 'standard', label: 'Plus / Standart', count: stats.standard },
  ];

  const handleSubmitAdminPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !onResetUserPassword || resetBusy) return;
    if (resetPasswordValue.length < 6) {
      setResetError('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    setResetError(null);
    setResetBusy(true);
    try {
      const ok = await onResetUserPassword(resetTarget.id, resetPasswordValue);
      if (ok) {
        setResetTarget(null);
        setResetPasswordValue('');
      } else {
        setResetError('Şifre güncellenemedi. Lütfen tekrar deneyin.');
      }
    } catch (err: any) {
      setResetError(err?.message || 'Şifre güncellenemedi.');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 4-Card KPI Strip (Click any KPI to filter table instantly) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
            filterMode === 'all'
              ? 'bg-sky-50/90 dark:bg-[#1A2842] border-[#0D84FF]/60 shadow-sm'
              : 'soft-glass-sub hover:border-[#0D84FF]/40'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Toplam Kayıtlı Üye
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            {stats.total}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('online')}
          className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
            filterMode === 'online'
              ? 'bg-emerald-50/90 dark:bg-[#132E25] border-emerald-500/60 shadow-sm'
              : 'soft-glass-sub hover:border-emerald-500/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>Şu An Çevrimiçi</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {stats.online}
            </span>
            {guestCount > 0 && (
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                +{guestCount} misafir
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('new')}
          className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
            filterMode === 'new'
              ? 'bg-sky-50/90 dark:bg-[#1A2842] border-[#0D84FF]/60 shadow-sm'
              : 'soft-glass-sub hover:border-[#0D84FF]/40'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Son 24 Saat Yeni Kayıt
          </div>
          <div className="text-2xl font-extrabold text-[#0D84FF] dark:text-sky-400 mt-0.5">
            {stats.recent}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('unverified')}
          className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
            filterMode === 'unverified'
              ? 'bg-amber-50/90 dark:bg-[#2B2010] border-amber-500/60 shadow-sm'
              : 'soft-glass-sub hover:border-amber-500/40'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Doğrulama Bekleyen
          </div>
          <div
            className={`text-2xl font-extrabold mt-0.5 ${
              stats.unverified > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-800 dark:text-slate-200'
            }`}
          >
            {stats.unverified}
          </div>
        </button>
      </div>

      {/* Single-Row Toolbar: Segmented Filter Tabs, Sort & Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 soft-glass-sub rounded-2xl overflow-x-auto">
          {filterTabs.map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setSortMode((prev) =>
                prev === 'newest' ? 'online' : prev === 'online' ? 'name' : 'newest'
              )
            }
            className="px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0D84FF]" />
            <span>
              {sortMode === 'newest'
                ? 'En Yeni Kayıt'
                : sortMode === 'online'
                ? 'Çevrimiçi Önce'
                : 'İsme Göre (A-Z)'}
            </span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="İsim, @kullanıcı, e-posta, sınıf..."
              className="w-full pl-9 pr-4 py-2 text-xs font-medium soft-glass-sub rounded-2xl focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Member Directory Container */}
      <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-[#26354E] soft-glass-sub shadow-sm">
        {loading && users.length === 0 ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-14 rounded-2xl bg-slate-200/60 dark:bg-[#1B2740]/70 animate-pulse"
              />
            ))}
          </div>
        ) : filteredAndSortedUsers.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2.5">
            <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {users.length === 0
                ? 'Henüz kayıtlı üye bulunmuyor.'
                : 'Arama veya filtre kriterine uyan üye yok.'}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              {filterMode !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className="px-4 py-2 rounded-full soft-glass-sub text-xs font-bold text-[#0D84FF] cursor-pointer"
                >
                  Tüm Üyeleri Göster
                </button>
              )}
              {onOpenAddMember && (
                <button
                  type="button"
                  onClick={onOpenAddMember}
                  className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Yeni Üye Ekle</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Clean Scannable Table (No Horizontal Overflow) */}
            <div className="hidden md:block max-h-[560px] overflow-y-auto">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#121B2E]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#26354E]">
                  <tr className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 w-[38%]">Üye &amp; İletişim</th>
                    <th className="py-3 px-4 w-[20%]">Sınıf / Okul</th>
                    <th className="py-3 px-4 w-[18%]">Yetki &amp; Paket</th>
                    <th className="py-3 px-4 w-[24%] text-right">Kayıt &amp; İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-[#26354E]/80 text-xs">
                  {filteredAndSortedUsers.map((target) => {
                    const isUltraUser = target.role === 'admin';
                    const isTeacherUser = target.role === 'teacher';
                    const isBusy = grantingUserId === target.id;
                    const isFresh = Boolean(freshUserIds?.has(target.id));
                    const isVerified = Boolean(target.emailVerified);
                    const selectValue = getSelectValueForUser(target);
                    const isCoreSeed =
                      target.id === 'usr_admin_seed' ||
                      target.email.toLowerCase() === 'cnarniz@gmail.com' ||
                      target.email.toLowerCase() === 'admin@okulgo.com';

                    return (
                      <tr
                        key={target.id}
                        className={`transition-colors ${
                          isFresh
                            ? 'bg-sky-50/90 dark:bg-[#192C4A]/80'
                            : 'hover:bg-slate-100/70 dark:hover:bg-[#17233B]/70'
                        }`}
                      >
                        {/* Column 1: Clean Member Identity + Unboxed Metadata */}
                        <td className="py-3 px-4 align-middle">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              <RobiUserAvatar
                                user={target}
                                avatarConfig={target.avatarConfig}
                                sizeClass="w-9 h-9"
                              />
                              {target.isOnline && (
                                <span
                                  title="Şu an çevrimiçi"
                                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#151F32]"
                                />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setInspectedUserId(target.id)}
                                  className="text-sm font-bold text-slate-900 dark:text-white hover:text-[#0D84FF] dark:hover:text-sky-400 truncate text-left cursor-pointer"
                                >
                                  {target.name}
                                </button>
                                {target.username && (
                                  <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 truncate">
                                    @{target.username}
                                  </span>
                                )}
                                {isFresh && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#0D84FF] text-white text-[10px] font-bold shrink-0 inline-flex items-center gap-1">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    <span>Anlık Düştü</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                <span>{maskEmail(target.email)}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{target.authProvider === 'google' ? 'Google' : 'E-posta'}</span>
                                <span aria-hidden="true"> · </span>
                                <span
                                  className={
                                    isVerified
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : 'text-amber-600 dark:text-amber-400 font-semibold'
                                  }
                                >
                                  {isVerified ? 'Onaylı' : 'Onay bekliyor'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Column 2: Sınıf / Okul */}
                        <td className="py-3 px-4 align-middle">
                          <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                            {target.grade || '7. Sınıf'}
                            {target.section ? ` · ${target.section}` : ''}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {target.school || (isTeacherUser && target.branch ? target.branch : '—')}
                          </div>
                        </td>

                        {/* Column 3: Inline Tier / Role Switcher */}
                        <td className="py-3 px-4 align-middle">
                          <select
                            aria-label={`${target.name} yetki seviyesi`}
                            disabled={isBusy || isCoreSeed}
                            value={selectValue}
                            onChange={(e) => {
                              const nextTier = e.target.value as GrantTierType;
                              onGrantTier({
                                userId: target.id,
                                tier: nextTier,
                                makeAdmin: nextTier === 'ultra',
                              });
                            }}
                            className={`w-full max-w-[155px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-white/80 dark:bg-[#0F172A]/80 focus:border-[#0D84FF] focus:outline-none cursor-pointer disabled:opacity-70 ${getTierTextClass(
                              selectValue
                            )}`}
                          >
                            <option value="free">Standart (Free)</option>
                            <option value="plus">okulGO Plus</option>
                            <option value="pro">okulGO Pro</option>
                            <option value="teacher">Öğretmen</option>
                            <option value="ultra">Super okulGO</option>
                          </select>
                        </td>

                        {/* Column 4: Timestamp + Compact Ergonomic Actions */}
                        <td className="py-3 px-4 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mr-1.5 hidden lg:inline"
                              title={`Kayıt: ${target.createdAt || ''}`}
                            >
                              {formatDateTime(target.createdAt || target.lastLoginAt)}
                            </span>

                            {onVerifyUser && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onVerifyUser(target.id, !isVerified)}
                                title={
                                  isVerified ? 'E-posta doğrulamasını kaldır' : 'E-postayı onayla'
                                }
                                className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                                  isVerified
                                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-[#133227] text-emerald-600 dark:text-emerald-400 hover:bg-amber-50 hover:text-amber-600'
                                    : 'border-amber-300 dark:border-amber-700 bg-amber-500 text-white hover:bg-amber-600'
                                }`}
                              >
                                <MailCheck className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {onResetUserPassword && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setResetTarget(target);
                                  setResetPasswordValue('');
                                  setResetError(null);
                                }}
                                title="Şifre değiştir"
                                className="p-1.5 rounded-xl soft-glass-sub hover:border-[#0D84FF] text-slate-600 dark:text-slate-300 hover:text-[#0D84FF] transition-colors cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setInspectedUserId(target.id)}
                              className="px-3 py-1.5 rounded-xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <SlidersHorizontal className="w-3 h-3 text-[#0D84FF]" />
                              <span>Yönet</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Responsive Member Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200/80 dark:divide-[#26354E]">
              {filteredAndSortedUsers.map((target) => {
                const isFresh = Boolean(freshUserIds?.has(target.id));
                const isVerified = Boolean(target.emailVerified);
                const selectValue = getSelectValueForUser(target);
                const isBusy = grantingUserId === target.id;
                const isCoreSeed =
                  target.id === 'usr_admin_seed' ||
                  target.email.toLowerCase() === 'cnarniz@gmail.com' ||
                  target.email.toLowerCase() === 'admin@okulgo.com';

                return (
                  <div
                    key={target.id}
                    className={`p-4 space-y-3 ${
                      isFresh ? 'bg-sky-50/90 dark:bg-[#192C4A]/80' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <RobiUserAvatar
                            user={target}
                            avatarConfig={target.avatarConfig}
                            sizeClass="w-9 h-9"
                          />
                          {target.isOnline && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#151F32]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {target.name}
                            </span>
                            {target.username && (
                              <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 truncate">
                                @{target.username}
                              </span>
                            )}
                            {isFresh && (
                              <span className="px-2 py-0.5 rounded-full bg-[#0D84FF] text-white text-[10px] font-bold">
                                Yeni
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {maskEmail(target.email)} · {isVerified ? 'Onaylı' : 'Onay bekliyor'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setInspectedUserId(target.id)}
                        className="px-3 py-1.5 rounded-xl soft-glass-sub text-xs font-bold text-slate-800 dark:text-white shrink-0 cursor-pointer"
                      >
                        Yönet
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                        {target.grade || '7. Sınıf'}
                        {target.school ? ` · ${target.school}` : ''}
                      </span>

                      <select
                        aria-label={`${target.name} paket`}
                        disabled={isBusy || isCoreSeed}
                        value={selectValue}
                        onChange={(e) => {
                          const nextTier = e.target.value as GrantTierType;
                          onGrantTier({
                            userId: target.id,
                            tier: nextTier,
                            makeAdmin: nextTier === 'ultra',
                          });
                        }}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border bg-white/80 dark:bg-[#0F172A]/80 ${getTierTextClass(
                          selectValue
                        )}`}
                      >
                        <option value="free">Standart</option>
                        <option value="plus">Plus</option>
                        <option value="pro">Pro</option>
                        <option value="teacher">Öğretmen</option>
                        <option value="ultra">Super okulGO</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Member Inspector Slide-Over Drawer */}
      <MemberInspectorDrawer
        member={inspectedMember}
        currentAdminId={currentAdminId}
        busy={Boolean(inspectedMember && grantingUserId === inspectedMember.id)}
        onClose={() => setInspectedUserId(null)}
        onGrantTier={onGrantTier}
        onVerifyUser={(userId, verified) => onVerifyUser?.(userId, verified)}
        onResetUserPassword={
          onResetUserPassword || (async () => false)
        }
        onUpdateMember={onUpdateMember || (async () => false)}
        onDeleteMember={onDeleteMember || (async () => false)}
      />

      {/* Quick Row Action Modal: Set/Change Member Password */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !resetBusy) {
              setResetTarget(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-md ultra-solid-panel rounded-[28px] border shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                    Üye Şifresini Değiştir
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {resetTarget.name} · {maskEmail(resetTarget.email)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                disabled={resetBusy}
                aria-label="Kapat"
                className="p-2 rounded-full soft-glass-sub text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <div className="p-3 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitAdminPasswordReset} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Yeni Şifre (En az 6 karakter) *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#0D84FF] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    autoFocus
                    required
                    minLength={6}
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  disabled={resetBusy}
                  className="px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={resetBusy || resetPasswordValue.length < 6}
                  className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs font-bold cursor-pointer shadow-md"
                >
                  {resetBusy ? 'Kaydediliyor...' : 'Şifreyi Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
