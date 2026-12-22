import React, { useState } from 'react';
import {
  X,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Crown,
  FolderOpen,
  Sparkles,
  Moon,
  Sun,
} from 'lucide-react';
import { User } from '../types';
import { notifyLocalUsersUpdated } from '../utils/liveUsersSync';

interface UltraModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onAuthUpdated: (user: User, token: string) => void;
  onGoToUltraPanel?: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const UltraModal: React.FC<UltraModalProps> = ({
  isOpen,
  onClose,
  user,
  onAuthUpdated,
  onGoToUltraPanel,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const isUltra = user?.role === 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || loading) return;

    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      throw new Error(
        'Aktivasyon kodu ile sunucu tabanlı yetkilendirme bu statik sürümde kapalıdır. Yönetici yetkileri doğrudan Firebase hesabınız üzerinden tanımlanır.'
      );
    } catch (err: any) {
      setError(err?.message || 'Doğrulama sırasında bir sorun oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ultra-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#151F32] rounded-[32px] border border-slate-200 dark:border-[#26354E] shadow-2xl overflow-hidden flex flex-col text-slate-900 dark:text-white">
        {/* Crisp Header */}
        <div className="bg-slate-50 dark:bg-[#111827] border-b border-slate-200 dark:border-[#1F2A3E] p-6 relative overflow-hidden">
          <div className="absolute right-4 top-4 flex items-center gap-1.5">
            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                title={isDarkMode ? 'Site Açık Moduna Geç' : 'Site Koyu Modunu Aç'}
                aria-label={isDarkMode ? 'Site Açık Moduna Geç' : 'Site Koyu Modunu Aç'}
                className="px-3 py-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isDarkMode ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>Açık</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#0D84FF]" />
                    <span>Koyu Mod</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="p-2 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="px-3.5 h-12 rounded-3xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 whitespace-nowrap shadow-md">
              <span className="text-sm font-extrabold tracking-tight">Super okulGO</span>
            </div>

            <div className="min-w-0 pr-24">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 block">
                okulGO Yönetim
              </span>
              <h2 id="ultra-modal-title" className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Super okulGO
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Sonsuz Pro ve tam yönetim yetkisi
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {isUltra ? (
            <div className="space-y-4">
              <div className="p-4 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Super okulGO Yetkisi Aktif
                  </div>
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                    {user?.name} · {user?.grade}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl soft-glass-sub p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>Super okulGO Ayrıcalıkları Açık</span>
                </div>
                <p className="leading-relaxed font-medium text-slate-500 dark:text-slate-400">
                  Üyelere Sonsuz okulGO Pro, Plus veya Super okulGO verebilir, dosya ve kaynak yükleyebilir, tüm okulGO araçlarını sınırsız kullanabilirsiniz.
                </p>
              </div>

              {onGoToUltraPanel && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToUltraPanel();
                  }}
                  className="w-full py-3 px-5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Super okulGO Paneli &amp; Dosyalar&apos;ı Aç</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-3xl soft-glass-sub p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Sparkles className="w-4 h-4 text-[#0D84FF]" />
                  <span>Super okulGO Nedir?</span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                  Super okulGO, özel yönetim ve kaynak paylaşım katmanıdır. Super okulGO kodunu girerek Sonsuz Pro ve tüm yönetim araçlarını aktif edebilirsiniz.
                </p>
              </div>

              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="ultra-passcode-input"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Super okulGO Aktivasyon Kodu
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#0D84FF] absolute left-4 top-3.5" />
                    <input
                      id="ultra-passcode-input"
                      type="password"
                      required
                      autoFocus
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Super okulGO kodunu giriniz"
                      className="w-full pl-11 pr-4 py-3 text-sm font-medium bg-slate-100 dark:bg-[#1D2A42] border border-slate-200 dark:border-[#2D4060] rounded-2xl focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !passcode.trim()}
                  className="w-full py-3.5 px-5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-sm font-bold transition-colors disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 cursor-pointer flex items-center justify-center gap-2 shadow-md"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Doğrulanıyor...</span>
                    </>
                  ) : (
                    <span>Super okulGO Yetkisini Aç</span>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
