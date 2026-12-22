import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Flame,
  GraduationCap,
  KeyRound,
  MailCheck,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { User } from '../types';
import type { GrantTierType } from './RegisteredUsersTable';
import { RobiUserAvatar } from './RobiMascotIcon';
import { normalizeUsername } from '../utils/robiAvatar';
import { maskEmail } from '../utils/maskSensitive';

export interface UpdateMemberPayload {
  name: string;
  username?: string;
  grade: string;
  section?: string;
  school?: string;
  branch?: string;
}

interface MemberInspectorDrawerProps {
  member: User | null;
  currentAdminId?: string;
  busy: boolean;
  onClose: () => void;
  onGrantTier: (params: { userId: string; tier: GrantTierType; makeAdmin?: boolean }) => void;
  onVerifyUser: (userId: string, verified: boolean) => void;
  onResetUserPassword: (userId: string, newPassword: string) => Promise<boolean>;
  onUpdateMember: (userId: string, payload: UpdateMemberPayload) => Promise<boolean>;
  onDeleteMember: (userId: string) => Promise<boolean>;
}

const GRADES = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', 'Tüm Sınıflar'];

export const MemberInspectorDrawer: React.FC<MemberInspectorDrawerProps> = ({
  member,
  currentAdminId,
  busy,
  onClose,
  onGrantTier,
  onVerifyUser,
  onResetUserPassword,
  onUpdateMember,
  onDeleteMember,
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [grade, setGrade] = useState('7. Sınıf');
  const [section, setSection] = useState('');
  const [school, setSchool] = useState('');
  const [branch, setBranch] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!member) return;
    setName(member.name || '');
    setUsername(member.username || '');
    setGrade(member.grade || '7. Sınıf');
    setSection(member.section || '');
    setSchool(member.school || '');
    setBranch(member.branch || '');
    setNewPassword('');
    setPwMsg(null);
    setConfirmDelete(false);
  }, [member?.id]);

  if (!member) return null;

  const emailLower = (member.email || '').toLowerCase();
  const isCoreAdmin =
    emailLower === 'cnarniz@gmail.com' ||
    emailLower === 'admin@okulgo.com' ||
    member.id === 'usr_admin_seed' ||
    member.id === currentAdminId;
  const isUltra = member.role === 'admin';
  const isTeacher = member.role === 'teacher';
  const isPro = !isUltra && member.subscriptionTier === 'pro';
  const isPlus = !isUltra && member.subscriptionTier === 'plus';
  const isFree = !isUltra && !isTeacher && (member.subscriptionTier || 'free') === 'free';
  const isVerified = Boolean(member.emailVerified);

  const formatDate = (iso?: string) => {
    if (!iso) return 'Belirtilmemiş';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Belirtilmemiş';
    return d.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile || name.trim().length < 2) return;
    setSavingProfile(true);
    try {
      const cleanedUsername = normalizeUsername(username);
      await onUpdateMember(member.id, {
        name: name.trim(),
        ...(cleanedUsername ? { username: cleanedUsername } : {}),
        grade,
        section: section.trim(),
        school: school.trim(),
        branch: branch.trim(),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwBusy) return;
    if (newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'Yeni şifre en az 6 karakter olmalıdır.' });
      return;
    }
    setPwMsg(null);
    setPwBusy(true);
    try {
      const ok = await onResetUserPassword(member.id, newPassword);
      if (ok) {
        setNewPassword('');
        setPwMsg({ type: 'success', text: 'Üye şifresi güncellendi.' });
      } else {
        setPwMsg({ type: 'error', text: 'Şifre değiştirilemedi.' });
      }
    } finally {
      setPwBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleting || isCoreAdmin) return;
    setDeleting(true);
    try {
      const ok = await onDeleteMember(member.id);
      if (ok) onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-[#070B14]/65 backdrop-blur-sm"
    >
      <div className="w-full max-w-md h-full ultra-solid-panel border-l border-slate-200/80 dark:border-[#26354E] shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-[#26354E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <RobiUserAvatar
                user={member}
                avatarConfig={member.avatarConfig}
                sizeClass="w-11 h-11"
              />
              {member.isOnline && (
                <span
                  title="Şu an çevrimiçi"
                  className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0F172A]"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {member.name}
                </h3>
                {member.username && (
                  <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 truncate">
                    @{member.username}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {maskEmail(member.email)} · {member.authProvider === 'google' ? 'Google' : 'E-posta'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Paneli kapat"
            className="p-2 rounded-full soft-glass-sub text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Status Metrics */}
          <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
            <div className="p-3 rounded-2xl soft-glass-sub">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Durum</div>
              <div
                className={`text-xs font-bold mt-0.5 ${
                  member.isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {member.isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
              </div>
            </div>
            <div className="p-3 rounded-2xl soft-glass-sub">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Doğrulama</div>
              <div
                className={`text-xs font-bold mt-0.5 ${
                  isVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isVerified ? 'Onaylı' : 'Bekliyor'}
              </div>
            </div>
            <div className="p-3 rounded-2xl soft-glass-sub">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Seri / Aktivite</div>
              <div className="text-xs font-bold text-slate-800 dark:text-white mt-0.5 inline-flex items-center gap-1 justify-center">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {member.currentStreak || 0}g · {(member.testsCompletedCount || 0) + (member.gamesPlayedCount || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* 1. Tier & Role Management */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Yetki &amp; Abonelik Seviyesi
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy || isUltra}
                onClick={() => onGrantTier({ userId: member.id, tier: 'ultra', makeAdmin: true })}
                className={`px-3 py-2.5 rounded-2xl text-xs font-bold border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  isUltra
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white'
                    : 'soft-glass-sub text-slate-800 dark:text-slate-200 hover:border-[#0D84FF]'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span>Super okulGO</span>
              </button>

              <button
                type="button"
                disabled={busy || (isPro && !member.proExpiresAt)}
                onClick={() => onGrantTier({ userId: member.id, tier: 'pro' })}
                className={`px-3 py-2.5 rounded-2xl text-xs font-bold border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  isPro
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white'
                    : 'soft-glass-sub text-slate-800 dark:text-slate-200 hover:border-[#0D84FF]'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>okulGO Pro</span>
              </button>

              <button
                type="button"
                disabled={busy || isTeacher}
                onClick={() => onGrantTier({ userId: member.id, tier: 'teacher' })}
                className={`px-3 py-2.5 rounded-2xl text-xs font-bold border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  isTeacher
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'soft-glass-sub text-slate-800 dark:text-slate-200 hover:border-indigo-500'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>Öğretmen</span>
              </button>

              <button
                type="button"
                disabled={busy || isPlus}
                onClick={() => onGrantTier({ userId: member.id, tier: 'plus' })}
                className={`px-3 py-2.5 rounded-2xl text-xs font-bold border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  isPlus
                    ? 'bg-orange-500 border-orange-500 text-white'
                    : 'soft-glass-sub text-slate-800 dark:text-slate-200 hover:border-orange-500'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>okulGO Plus</span>
              </button>
            </div>

            {!isFree && !isCoreAdmin && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onGrantTier({ userId: member.id, tier: 'free' })}
                className="w-full px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-rose-400 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Standart (Free) Pakete Çek
              </button>
            )}
          </div>

          {/* 2. Email Verification & Password Control */}
          <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-[#26354E]">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                E-posta &amp; Şifre Güvenliği
              </h4>
              <button
                type="button"
                disabled={busy}
                onClick={() => onVerifyUser(member.id, !isVerified)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isVerified
                    ? 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 hover:bg-amber-100 hover:text-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>{isVerified ? 'E-posta Onaylı (Kaldır)' : 'E-postayı Onayla'}</span>
              </button>
            </div>

            {pwMsg && (
              <div
                className={`p-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                  pwMsg.type === 'success'
                    ? 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300'
                }`}
              >
                {pwMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{pwMsg.text}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-[#0D84FF] absolute left-3 top-2.5" />
                <input
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Yeni şifre belirle (min 6)..."
                  className="w-full pl-9 pr-3.5 py-2 text-xs font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pwBusy || newPassword.length < 6}
                className="px-3.5 py-2 rounded-2xl bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                {pwBusy ? '...' : 'Güncelle'}
              </button>
            </form>
          </div>

          {/* 3. Edit Profile Metadata */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-[#26354E]"
          >
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Profil Bilgilerini Düzenle
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Kullanıcı Adı (@)
                </label>
                <div className="relative">
                  <span className="text-xs font-extrabold text-[#0D84FF] absolute left-3 top-2">@</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                    placeholder="kullanici_adi"
                    className="w-full pl-7 pr-3 py-2 text-xs font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Sınıf
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none cursor-pointer"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {isTeacher ? 'Branş' : 'Şube'}
                </label>
                {isTeacher ? (
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="Örn: Fen Bilimleri"
                    className="w-full px-3 py-2 text-xs font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="Örn: A Şubesi"
                    className="w-full px-3 py-2 text-xs font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Okul
              </label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Okul belirtilmemiş"
                className="w-full px-3.5 py-2 text-xs font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white focus:border-[#0D84FF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile || name.trim().length < 2}
              className="w-full px-4 py-2.5 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-[#0D84FF]" />
              <span>{savingProfile ? 'Kaydediliyor...' : 'Profil Bilgilerini Kaydet'}</span>
            </button>
          </form>

          {/* 4. Timestamps & Safe Delete */}
          <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-[#26354E] text-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Kayıt Tarihi</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {formatDate(member.createdAt)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Son Görülme</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {member.isOnline ? 'Şu an aktif' : formatDate(member.lastSeenAt || member.lastLoginAt)}
              </span>
            </div>

            {!isCoreAdmin && (
              <div className="pt-2">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-[#3A1624] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Üyeyi Listeden Kaldır</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 space-y-2">
                    <p className="text-[11px] font-bold text-rose-700 dark:text-rose-200">
                      {member.name} hesabını silmek istediğinize emin misiniz?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 py-1.5 rounded-xl bg-white dark:bg-[#151F32] text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Vazgeç
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {deleting ? 'Siliniyor...' : 'Evet, Kaldır'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
