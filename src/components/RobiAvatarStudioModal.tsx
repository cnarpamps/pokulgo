import React, { useEffect, useState } from 'react';
import {
  AtSign,
  CheckCircle2,
  Dices,
  Palette,
  Save,
  Sparkles,
  User as UserIcon,
  Wand2,
  X,
  AlertCircle,
} from 'lucide-react';
import type { RobiAvatarConfig, User } from '../types';
import {
  DEFAULT_ROBI_AVATAR_CONFIG,
  ROBI_ACCESSORY_OPTIONS,
  ROBI_AURA_OPTIONS,
  ROBI_COLOR_PRESETS,
  ROBI_FRAME_OPTIONS,
  isValidUsername,
  normalizeUsername,
  sanitizeRobiAvatarConfig,
  saveRobiAvatarConfigLocal,
  suggestUsernameFromName,
} from '../utils/robiAvatar';
import { RobiMascotIcon, RobiUserAvatar } from './RobiMascotIcon';
import { getAuthToken, refreshStoredAuth } from '../utils/authStorage';
import { notifyLocalUsersUpdated } from '../utils/liveUsersSync';
import { auth, syncUserProfileToFirestore } from '../firebase';
import { checkUsernameAvailableInFirestore } from '../services/firestoreSocial';

interface RobiAvatarStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onUserUpdated: (updatedUser: User) => void;
}

export const RobiAvatarStudioModal: React.FC<RobiAvatarStudioModalProps> = ({
  isOpen,
  onClose,
  user,
  onUserUpdated,
}) => {
  const [username, setUsername] = useState(user.username || suggestUsernameFromName(user.name));
  const [displayName, setDisplayName] = useState(user.name || '');
  const [avatarConfig, setAvatarConfig] = useState<RobiAvatarConfig>(() =>
    sanitizeRobiAvatarConfig(user.avatarConfig)
  );
  const [availability, setAvailability] = useState<{
    checking: boolean;
    valid: boolean;
    available: boolean;
    message: string;
  }>({
    checking: false,
    valid: true,
    available: true,
    message: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUsername(user.username || suggestUsernameFromName(user.name));
    setDisplayName(user.name || '');
    setAvatarConfig(sanitizeRobiAvatarConfig(user.avatarConfig));
    setError(null);
    setSuccessMsg(null);
    setAvailability({ checking: false, valid: true, available: true, message: '' });
  }, [isOpen, user.id, user.username, user.name, user.avatarConfig]);

  // Escape key closes modal when not saving
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, saving, onClose]);

  // Debounced availability check on server
  useEffect(() => {
    if (!isOpen) return;
    const clean = normalizeUsername(username);
    if (!clean) {
      setAvailability({
        checking: false,
        valid: false,
        available: false,
        message: 'Kullanıcı adı en az 3 karakter olmalıdır.',
      });
      return;
    }
    if (!isValidUsername(clean)) {
      setAvailability({
        checking: false,
        valid: false,
        available: false,
        message: 'Sadece küçük harf, rakam, nokta (.) ve alt çizgi (_) kullanabilirsin (3-24 karakter).',
      });
      return;
    }
    if (user.username && clean === user.username.toLowerCase()) {
      setAvailability({
        checking: false,
        valid: true,
        available: true,
        message: `@${clean} mevcut kullanıcı adın`,
      });
      return;
    }

    let cancelled = false;
    setAvailability((prev) => ({ ...prev, checking: true }));
    const timer = setTimeout(async () => {
      try {
        const result = await checkUsernameAvailableInFirestore(clean, auth.currentUser?.uid || user.id);
        if (cancelled) return;
        setAvailability({
          checking: false,
          valid: result.valid,
          available: result.available,
          message: result.message,
        });
      } catch {
        if (!cancelled) {
          setAvailability({
            checking: false,
            valid: true,
            available: true,
            message: `@${clean} kullanıma hazır.`,
          });
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, username, user.username]);

  if (!isOpen) return null;

  const cleanHandle = normalizeUsername(username);

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setAvatarConfig({
      colorPreset: pick(ROBI_COLOR_PRESETS).id,
      accessory: pick(ROBI_ACCESSORY_OPTIONS).id,
      aura: pick(ROBI_AURA_OPTIONS).id,
      frame: pick(ROBI_FRAME_OPTIONS).id,
    });
  };

  const handleReset = () => {
    setAvatarConfig({ ...DEFAULT_ROBI_AVATAR_CONFIG });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setError(null);
    setSuccessMsg(null);

    if (displayName.trim().length < 2) {
      setError('Ad Soyad en az 2 karakter olmalıdır.');
      return;
    }
    if (!isValidUsername(cleanHandle)) {
      setError(
        'Kullanıcı adı 3-24 karakter olmalı ve yalnızca harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.'
      );
      return;
    }
    if (!availability.available && !availability.checking) {
      setError(availability.message || 'Bu kullanıcı adı kullanılıyor. Lütfen başka bir kullanıcı adı seç.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setError('Oturumun doğrulanamadı. Lütfen yeniden giriş yap.');
      return;
    }

    setSaving(true);
    try {
      const sanitizedConfig = sanitizeRobiAvatarConfig(avatarConfig);
      const updatedUser: User = {
        ...user,
        username: cleanHandle,
        name: displayName.trim(),
        avatarConfig: sanitizedConfig,
      };

      saveRobiAvatarConfigLocal(sanitizedConfig);
      refreshStoredAuth(getAuthToken() || undefined, updatedUser);
      notifyLocalUsersUpdated('profile-avatar');
      onUserUpdated(updatedUser);

      // Persist directly to Firebase Firestore (+ public_profiles mirror)
      await syncUserProfileToFirestore(updatedUser);

      setSuccessMsg('Kullanıcı adın ve Robi avatarın kaydedildi!');
      setTimeout(() => {
        onClose();
      }, 400);
    } catch (err: any) {
      setError(err?.message || 'Kaydederken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="robi-studio-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#070B14]/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl my-auto max-h-[94dvh] ultra-solid-panel rounded-[32px] border shadow-2xl flex flex-col overflow-hidden">
        {/* Studio Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200/70 dark:border-[#1F2A3E]/80 flex items-center justify-between gap-3 bg-white/40 dark:bg-slate-900/40 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shadow-md shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="robi-studio-title"
                className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate"
              >
                Robi Avatar &amp; Kullanıcı Adı Stüdyosu
              </h2>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                @kullanıcıadını belirle, Robi&apos;nin rengini değiştir ve aksesuarlarla süsle!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Kapat"
            className="p-2 rounded-full soft-glass-sub text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Top Split: Live Robi Stage + Username/Identity Editor */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Live Preview Stage */}
            <div className="md:col-span-5 rounded-[28px] soft-glass-sub border p-5 flex flex-col items-center justify-between gap-4 text-center relative overflow-hidden">
              <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 text-[#0D84FF] dark:text-sky-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Canlı Önizleme</span>
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Sıfırla
                </button>
              </div>

              <div className="py-2 flex flex-col items-center gap-3">
                <RobiUserAvatar
                  avatarConfig={avatarConfig}
                  sizeClass="w-32 h-32 rounded-[34px]"
                  className="transition-transform duration-300 hover:scale-105"
                />

                <div className="space-y-1 max-w-full">
                  <div className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {displayName.trim() || user.name}
                  </div>
                  <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0D84FF]/12 dark:bg-sky-500/20 border border-[#0D84FF]/25 text-[#0D84FF] dark:text-sky-300 text-xs font-extrabold max-w-full truncate">
                    <span>@{cleanHandle || 'kullanici'}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRandomize}
                className="w-full py-2.5 px-4 rounded-full soft-glass-card border hover:border-[#0D84FF] text-xs font-bold text-slate-800 dark:text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Dices className="w-4 h-4 text-[#0D84FF]" />
                <span>Rastgele Kombin Yap</span>
              </button>
            </div>

            {/* Username & Name Editor */}
            <div className="md:col-span-7 rounded-[28px] soft-glass-sub border p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="robi-username-input"
                      className="text-xs font-extrabold text-slate-800 dark:text-white"
                    >
                      Kullanıcı Adın (@) *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setUsername(
                          `${suggestUsernameFromName(displayName || user.name)}_${Math.floor(10 + Math.random() * 89)}`
                        )
                      }
                      className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Öner</span>
                    </button>
                  </div>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-[#0D84FF] absolute left-3.5 top-3" />
                    <input
                      id="robi-username-input"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                      maxLength={24}
                      placeholder="orn: cinar_lgs26"
                      className="w-full pl-10 pr-4 py-2.5 text-sm font-bold soft-glass-card rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                    />
                  </div>
                  <div className="mt-1.5 min-h-[18px] text-[11px] font-semibold">
                    {availability.checking ? (
                      <span className="text-slate-500 dark:text-slate-400">
                        Kullanıcı adı kontrol ediliyor...
                      </span>
                    ) : availability.message ? (
                      <span
                        className={
                          availability.valid && availability.available
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {availability.message}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        3–24 karakter: küçük harf, rakam, nokta (.) veya alt çizgi (_)
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="robi-displayname-input"
                    className="block text-xs font-extrabold text-slate-800 dark:text-white mb-1.5"
                  >
                    Görünen Ad Soyad
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      id="robi-displayname-input"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={80}
                      placeholder="Ad Soyad"
                      className="w-full pl-10 pr-4 py-2.5 text-sm font-bold soft-glass-card rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-sky-50/85 dark:bg-[#172B47]/75 border border-sky-200/80 dark:border-sky-800/60 text-[11px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                Kullanıcı adınla giriş yapabilir, <strong>Ligler</strong> sıralamasında ve <strong>2026 Recap</strong> profil kartında özel Robi avatarınla görünebilirsin.
              </div>
            </div>
          </div>

          {/* 1. Robi Color Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide">
                1. Robi&apos;nin Rengini Seç
              </h3>
              <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                {ROBI_COLOR_PRESETS.find((c) => c.id === avatarConfig.colorPreset)?.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ROBI_COLOR_PRESETS.map((preset) => {
                const selected = avatarConfig.colorPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAvatarConfig((prev) => ({ ...prev, colorPreset: preset.id }))}
                    className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#0D84FF]/12 dark:bg-[#0D84FF]/25 border-[#0D84FF] ring-2 ring-[#0D84FF]/35 shadow-sm'
                        : 'soft-glass-sub hover:border-[#0D84FF]/50'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl ${preset.badgeBgClass} flex items-center justify-center shrink-0 border border-white/60 dark:border-white/10`}
                    >
                      <RobiMascotIcon
                        useUserAvatar={false}
                        avatarConfig={{ ...avatarConfig, colorPreset: preset.id, aura: 'none' }}
                        className="w-7 h-7"
                      />
                    </span>
                    <div className="min-w-0">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle"
                        style={{ backgroundColor: preset.swatchHex }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate align-middle">
                        {preset.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Robi Accessories (Süsleme) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide">
                2. Robi&apos;yi Süsle (Aksesuar)
              </h3>
              <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                {ROBI_ACCESSORY_OPTIONS.find((a) => a.id === avatarConfig.accessory)?.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ROBI_ACCESSORY_OPTIONS.map((acc) => {
                const selected = avatarConfig.accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setAvatarConfig((prev) => ({ ...prev, accessory: acc.id }))}
                    className={`p-3 rounded-2xl border flex flex-col items-center text-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#0D84FF]/12 dark:bg-[#0D84FF]/25 border-[#0D84FF] ring-2 ring-[#0D84FF]/35 shadow-sm'
                        : 'soft-glass-sub hover:border-[#0D84FF]/50'
                    }`}
                  >
                    <RobiMascotIcon
                      useUserAvatar={false}
                      avatarConfig={{ ...avatarConfig, accessory: acc.id, aura: 'none' }}
                      className="w-11 h-11"
                    />
                    <div className="min-w-0 w-full">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {acc.label}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {acc.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Aura & Glass Frame */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide">
                3. Parıltı &amp; Aura Efekti
              </h3>
              <div className="flex flex-wrap gap-2">
                {ROBI_AURA_OPTIONS.map((auraOpt) => {
                  const selected = avatarConfig.aura === auraOpt.id;
                  return (
                    <button
                      key={auraOpt.id}
                      type="button"
                      onClick={() => setAvatarConfig((prev) => ({ ...prev, aura: auraOpt.id }))}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                          : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
                      }`}
                    >
                      {auraOpt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide">
                4. Soft Glass Avatar Çerçevesi
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {ROBI_FRAME_OPTIONS.map((frameOpt) => {
                  const selected = avatarConfig.frame === frameOpt.id;
                  return (
                    <button
                      key={frameOpt.id}
                      type="button"
                      onClick={() => setAvatarConfig((prev) => ({ ...prev, frame: frameOpt.id }))}
                      className={`px-3 py-2 rounded-2xl text-xs font-bold border flex items-center gap-2 transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#0D84FF]/12 dark:bg-[#0D84FF]/25 border-[#0D84FF] text-[#0D84FF] dark:text-sky-300 ring-2 ring-[#0D84FF]/30'
                          : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-lg shrink-0 ${frameOpt.frameClass}`} />
                      <span className="truncate">{frameOpt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Save Bar */}
          <div className="pt-3 border-t border-slate-200/70 dark:border-[#1F2A3E]/80 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={saving || !availability.valid || (!availability.available && !availability.checking)}
              className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Kaydediliyor...' : 'Kaydet ve Robi Avatarımı Uygula'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
