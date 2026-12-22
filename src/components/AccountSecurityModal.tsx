import React, { useEffect, useState } from 'react';
import {
  X,
  KeyRound,
  MailCheck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Send,
  Sparkles,
  Lock,
} from 'lucide-react';
import { User } from '../types';
import { refreshStoredAuth } from '../utils/authStorage';
import { notifyLocalUsersUpdated } from '../utils/liveUsersSync';
import { maskEmail } from '../utils/maskSensitive';
import {
  auth,
  sendFirebaseVerificationEmailIfSignedIn,
  syncUserProfileToFirestore,
  updateFirebasePasswordIfSignedIn,
} from '../firebase';
import { reload } from 'firebase/auth';

export type AccountSecurityTab = 'password' | 'verify';

interface AccountSecurityModalProps {
  isOpen: boolean;
  initialTab: AccountSecurityTab;
  initialPreviewCode?: string | null;
  onClose: () => void;
  user: User;
  onUserUpdated: (updatedUser: User) => void;
}

export const AccountSecurityModal: React.FC<AccountSecurityModalProps> = ({
  isOpen,
  initialTab,
  initialPreviewCode = null,
  onClose,
  user,
  onUserUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<AccountSecurityTab>(initialTab);

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Email Verification state
  const [verifyCode, setVerifyCode] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(initialPreviewCode);
  const [sendLoading, setSendLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwError(null);
    setPwSuccess(null);
    setVerifyCode('');
    setPreviewCode(initialPreviewCode);
    setVerifyError(null);
    setVerifySuccess(null);
  }, [isOpen, initialTab, initialPreviewCode]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pwLoading && !sendLoading && !verifyLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, pwLoading, sendLoading, verifyLoading, onClose]);

  if (!isOpen) return null;

  const requiresCurrentPassword =
    user.authProvider !== 'google' ? true : Boolean(user.hasPassword);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwLoading) return;

    setPwError(null);
    setPwSuccess(null);

    if (requiresCurrentPassword && !currentPassword) {
      setPwError('Lütfen mevcut şifrenizi giriniz.');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('Yeni şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Yeni şifre ve tekrar alanı birbirleriyle eşleşmiyor.');
      return;
    }
    if (requiresCurrentPassword && currentPassword === newPassword) {
      setPwError('Yeni şifreniz mevcut şifrenizden farklı olmalıdır.');
      return;
    }

    setPwLoading(true);
    try {
      const result = await updateFirebasePasswordIfSignedIn(
        requiresCurrentPassword ? currentPassword : '',
        newPassword
      );
      if (!result.updated) {
        throw new Error(
          result.error || 'Şifre güncellenemedi. Lütfen yeniden giriş yapıp tekrar deneyin.'
        );
      }

      const updatedUser: User = { ...user, hasPassword: true };
      refreshStoredAuth(undefined, updatedUser);
      onUserUpdated(updatedUser);
      void syncUserProfileToFirestore(updatedUser);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwSuccess('Şifreniz başarıyla güncellendi!');
    } catch (err: any) {
      setPwError(err?.message || 'Şifre değiştirilirken bir hata oluştu.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleSendVerification = async () => {
    if (sendLoading || cooldownSec > 0) return;
    setSendLoading(true);
    setVerifyError(null);
    setVerifySuccess(null);

    try {
      const res = await sendFirebaseVerificationEmailIfSignedIn();
      if (res.alreadyVerified) {
        const updatedUser: User = {
          ...user,
          emailVerified: true,
          emailVerifiedAt: new Date().toISOString(),
        };
        refreshStoredAuth(undefined, updatedUser);
        onUserUpdated(updatedUser);
        void syncUserProfileToFirestore(updatedUser);
        setVerifySuccess('E-posta adresiniz zaten doğrulanmış!');
        return;
      }
      if (!res.sent) {
        throw new Error(res.error || 'Doğrulama e-postası gönderilemedi.');
      }
      setCooldownSec(30);
      setVerifySuccess('Doğrulama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu (ve spam klasörünü) kontrol edip bağlantıya tıklayın.');
    } catch (err: any) {
      setVerifyError(err?.message || 'Doğrulama e-postası gönderilirken bir hata oluştu.');
    } finally {
      setSendLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyLoading) return;

    setVerifyLoading(true);
    setVerifyError(null);
    setVerifySuccess(null);

    try {
      const fbUser = auth.currentUser;
      if (!fbUser) {
        throw new Error('Oturum süresi dolmuş. Lütfen yeniden giriş yapın.');
      }
      await reload(fbUser);
      if (!fbUser.emailVerified) {
        throw new Error('E-posta henüz doğrulanmamış görünüyor. E-postanızdaki bağlantıya tıklayıp tekrar deneyin.');
      }

      const updatedUser: User = {
        ...user,
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
      };
      refreshStoredAuth(undefined, updatedUser);
      onUserUpdated(updatedUser);
      notifyLocalUsersUpdated('verify-email');
      void syncUserProfileToFirestore(updatedUser);
      setPreviewCode(null);
      setVerifyCode('');
      setVerifySuccess('E-posta adresiniz başarıyla doğrulandı!');
    } catch (err: any) {
      setVerifyError(err?.message || 'E-posta doğrulama kontrolü sırasında bir hata oluştu.');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-security-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pwLoading && !sendLoading && !verifyLoading) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#070B14]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-md my-auto max-h-[92dvh] overflow-y-auto ultra-solid-panel rounded-[32px] shadow-2xl border">
        {/* Header */}
        <div className="p-5 sm:p-6 pb-4 border-b border-slate-200/70 dark:border-[#1F2A3E]/80 relative bg-white/35 dark:bg-slate-900/35">
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-4 right-4 p-2 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-10">
            <div className="w-12 h-12 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 block">
                okulGO Hesap Güvenliği
              </span>
              <h2
                id="account-security-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate"
              >
                Şifre &amp; E-posta Doğrulama
              </h2>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                {user.name} · {maskEmail(user.email)}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 sm:px-6 pt-4">
          <div className="flex soft-glass-sub rounded-full p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`flex-1 min-h-[40px] py-2 px-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'password'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span>Şifre</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('verify')}
              className={`flex-1 min-h-[40px] py-2 px-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'verify'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MailCheck className="w-3.5 h-3.5 shrink-0" />
              <span>E-posta</span>
            </button>

          </div>
        </div>

        {/* Tab Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {activeTab === 'password' ? (
            <form onSubmit={handlePasswordSubmit} noValidate className="space-y-3.5">
              {user.authProvider === 'google' && !user.hasPassword && (
                <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                  Google ile bağlı hesabına ek bir okulGO şifresi belirleyerek dilersen e-posta ve şifre ile de giriş yapabilirsin.
                </div>
              )}

              {pwError && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{pwError}</span>
                </div>
              )}

              {pwSuccess && (
                <div
                  role="status"
                  className="p-3 rounded-2xl bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{pwSuccess}</span>
                </div>
              )}

              {requiresCurrentPassword && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mevcut Şifre *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Yeni Şifre *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#0D84FF] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="En az 6 karakter (••••••)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Yeni Şifre (Tekrar) *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-medium soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={pwLoading}
                className="w-full py-3.5 px-5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
              >
                <KeyRound className="w-4 h-4" />
                <span>{pwLoading ? 'Şifre Güncelleniyor...' : 'Şifreyi Güncelle'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {user.emailVerified ? (
                <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                        E-posta Adresin Doğrulandı
                      </div>
                      <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 truncate">
                        {maskEmail(user.email)}
                      </div>
                    </div>
                  </div>
                  {user.emailVerifiedAt && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      Doğrulama tarihi:{' '}
                      {new Date(user.emailVerifiedAt).toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-3xl bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                      <MailCheck className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>E-posta Adresin Henüz Doğrulanmadı</span>
                    </div>
                    <p className="text-[11.5px] font-medium text-amber-800/90 dark:text-amber-300 leading-relaxed">
                      <strong>{maskEmail(user.email)}</strong> adresini doğrulamak için 6 haneli doğrulama kodu isteyip aşağıya girebilirsin.
                    </p>
                  </div>

                  {verifyError && (
                    <div
                      role="alert"
                      className="p-3 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                      <span>{verifyError}</span>
                    </div>
                  )}

                  {verifySuccess && (
                    <div
                      role="status"
                      className="p-3 rounded-2xl bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                      <span>{verifySuccess}</span>
                    </div>
                  )}

                  {previewCode && (
                    <div className="p-3.5 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[10.5px] font-bold text-[#0D84FF] dark:text-sky-300 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Anlık Doğrulama Kodun</span>
                        </span>
                        <div className="text-xl font-black tracking-[0.22em] text-slate-900 dark:text-white mt-0.5 tabular-nums">
                          {previewCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVerifyCode(previewCode)}
                        className="px-3.5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                      >
                        Kodu Doldur
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleSendVerification}
                      disabled={sendLoading || cooldownSec > 0}
                      className="w-full py-2.5 px-4 rounded-full soft-glass-sub hover:border-[#0D84FF] disabled:opacity-60 text-slate-800 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 text-[#0D84FF]" />
                      <span>
                        {sendLoading
                          ? 'Kod Oluşturuluyor...'
                          : cooldownSec > 0
                          ? `Yeni Kod İçin Bekle (${cooldownSec}s)`
                          : previewCode || verifySuccess
                          ? 'Kodu Tekrar Gönder'
                          : 'Doğrulama Kodu Gönder'}
                      </span>
                    </button>
                  </div>

                  <form onSubmit={handleVerifySubmit} className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        6 Haneli Doğrulama Kodu *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Örn: 482910"
                        className="w-full px-4 py-3 text-center text-lg font-extrabold tracking-[0.35em] soft-glass-sub rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:tracking-normal placeholder:text-sm focus:border-[#0D84FF] focus:outline-none tabular-nums"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={verifyLoading || verifyCode.length !== 6}
                      className="w-full py-3.5 px-5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                    >
                      <MailCheck className="w-4 h-4" />
                      <span>{verifyLoading ? 'Doğrulanıyor...' : 'E-postamı Doğrula'}</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
