import React, { useState } from 'react';
import { Sparkles, Youtube, CheckCircle2, ShieldCheck, X, Lock, Upload } from 'lucide-react';
import { User } from '../types';
import { getAuthToken, refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onAuthUpdated: (user: User, token: string) => void;
  onOpenAuth: () => void;
  onOpenPlansPage?: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  user,
  onAuthUpdated,
  onOpenAuth,
  onOpenPlansPage,
}) => {
  const [verifyingSub, setVerifyingSub] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleVerifyYoutube = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }

    const token = getAuthToken();
    if (!token) {
      onOpenAuth();
      return;
    }

    setVerifyingSub(true);
    setFeedback(null);

    try {
      const updatedUser: User = {
        ...user,
        youtubeSubscribed: true,
        subscriptionTier: user.subscriptionTier === 'pro' ? 'pro' : 'plus',
      };
      refreshStoredAuth(token, updatedUser);
      await syncUserProfileToFirestore(updatedUser);
      onAuthUpdated(updatedUser, token);
      setFeedback({
        type: 'success',
        text: 'Tebrikler! okulGO Plus üyeliğiniz aktif edildi!',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Bir hata oluştu.' });
    } finally {
      setVerifyingSub(false);
    }
  };

  const isPro = user?.role === 'admin' || user?.subscriptionTier === 'pro';
  const isPlus = user?.subscriptionTier === 'plus' || isPro;
  const ytSubbed = Boolean(user?.youtubeSubscribed);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]">
      <div className="w-full max-w-lg ultra-solid-panel rounded-[32px] border shadow-none overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="bg-white/35 dark:bg-[#111A2C]/35 border-b border-[#C4D1E6]/70 dark:border-[#1F2A3E]/80 p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 p-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#5A6D88] dark:text-[#B4C8E6] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-3xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-none">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-[#0D84FF] dark:text-sky-400 font-bold uppercase tracking-wider block">
                okulGO Üyelik Sistemleri
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0D1B2A] dark:text-white">
                Plus &amp; Pro Ayrıcalıkları
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 space-y-5 max-h-[75vh] overflow-y-auto">
          {!user ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-3xl bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                  Oturum Açmanız Gerekiyor
                </h3>
                <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] max-w-xs mx-auto">
                  okulGO Plus veya Pro üyelik haklarınızı takip etmek ve dosyalar yüklemek için giriş yapın.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-6 py-2.5 bg-[#0D84FF] hover:bg-[#006EE6] text-white rounded-full text-xs font-bold transition-colors cursor-pointer shadow-none"
              >
                okulGO Plus&apos;lı Ol!
              </button>
            </div>
          ) : (
            <>
              {/* Current Status Badge */}
              <div className="p-4 rounded-3xl soft-glass-sub flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block">
                    Mevcut Durumunuz
                  </span>
                  <div className="text-base font-extrabold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                    {isPro ? (
                      <span className="px-3.5 py-1 rounded-full bg-[#0D84FF] text-white text-xs font-bold inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Super okulGO (Sonsuz Pro)
                      </span>
                    ) : isPlus ? (
                      <span className="px-3.5 py-1 rounded-full bg-[#0B57D0] text-white text-xs font-bold inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        okulGO Plus (Sonsuz Erişim)
                      </span>
                    ) : (
                      <span className="px-3.5 py-1 rounded-full soft-glass-card text-[#283B54] dark:text-[#E2EBFA] text-xs font-bold">
                        Standart Üye (Free)
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 block">
                    {user.name}
                  </span>
                  <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    {user.grade}
                  </span>
                </div>
              </div>

              {feedback && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-[#3A1624] border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Requirement Guide for Plus */}
              {!isPro && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#0D1B2A] dark:text-white uppercase tracking-wider">
                    okulGO Plus Kazanma Şartları
                  </h3>

                  <div className="space-y-2.5">
                    <div className="p-3.5 rounded-3xl soft-glass-sub flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-[#0D84FF] text-white flex items-center justify-center font-bold">
                          1
                        </div>
                        <span className="text-[#0D1B2A] dark:text-white font-bold">
                          Kayıt Sistemi Kaydı
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Tamamlandı
                      </span>
                    </div>

                    <div className="p-3.5 rounded-3xl soft-glass-sub flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
                          2
                        </div>
                        <div>
                          <span className="text-[#0D1B2A] dark:text-white font-bold block">
                            YouTube Kanalına Abone Ol
                          </span>
                          <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                            okulGO YouTube kanalına abone olup doğrula
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href="https://www.youtube.com/channel/@okulgo"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Youtube className="w-3.5 h-3.5" />
                          <span>Abone Ol</span>
                        </a>

                        <button
                          type="button"
                          disabled={verifyingSub || ytSubbed}
                          onClick={handleVerifyYoutube}
                          className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white font-bold rounded-full transition-colors flex items-center gap-1.5 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100"
                        >
                          {ytSubbed ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              <span>Doğrulandı</span>
                            </>
                          ) : (
                            <span>Abone Oldum Doğrula</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pro Benefit */}
              <div className="p-4 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] text-[#0D1B2A] dark:text-white space-y-2 border border-sky-200 dark:border-[#2D4060]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                  <Upload className="w-4 h-4" />
                  <span>okulGO Pro &amp; Dosya Yükleme Ayrıcalığı</span>
                </div>
                <p className="text-xs text-[#445369] dark:text-[#B4C8E6] leading-relaxed font-medium">
                  Sağ üstteki <strong>Super okulGO</strong> butonundan Super okulGO kodunu doğrulayan hesaplar ile <strong>Ligler sıralamasında 1. olan şampiyonlar</strong> (1 aylık) <strong>okulGO Pro</strong> statüsüne sahiptir ve sistem üzerinden dosya (PDF, föy, deneme) yükleyebilirler.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#EFF4FF] dark:bg-[#111827] border-t border-[#C4D1E6] dark:border-[#1F2A3E] flex items-center justify-between gap-3">
          {onOpenPlansPage ? (
            <button
              type="button"
              onClick={onOpenPlansPage}
              className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Pro ve Plus Planları Rehberini Gör →
            </button>
          ) : (
            <span className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              okulGO Sonsuz Eğitim Desteği
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold rounded-full transition-colors cursor-pointer shrink-0 shadow-none"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};
