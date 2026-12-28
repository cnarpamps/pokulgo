import React, { useEffect, useState } from 'react';
import { RobiMascotIcon } from './RobiMascotIcon';

interface AndroidSplashScreenProps {
  durationMs?: number;
  onComplete: () => void;
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return true;
  const navWithUaData = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  return navWithUaData.userAgentData?.platform?.toLowerCase() === 'android';
}

export const AndroidSplashScreen: React.FC<AndroidSplashScreenProps> = ({
  durationMs = 2200,
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const fadeOutAt = Math.max(800, durationMs - 280);
    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, fadeOutAt);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  return (
    <div
      role="status"
      aria-label="okulGO yükleniyor"
      className={`fixed inset-0 z-[120] min-h-[100dvh] w-full flex flex-col items-center justify-between overflow-hidden bg-[#E4EFFC] dark:bg-[#061838] text-[#0D1B30] dark:text-[#EEF4FF] px-6 py-12 select-none transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Material 3 Expressive decorative washes (light mode + deep dark-blue mode, zero blur) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <radialGradient id="splash-blue-glow" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#0D84FF" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#0D84FF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="splash-yellow-glow" cx="78%" cy="18%" r="42%">
            <stop offset="0%" stopColor="#FFD43B" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#FFD43B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="800" fill="url(#splash-blue-glow)" />
        <rect width="400" height="800" fill="url(#splash-yellow-glow)" />
        <circle cx="342" cy="112" r="96" className="fill-[#CFE3FD]/80 dark:fill-[#0E3470]/55" />
        <circle cx="48" cy="690" r="128" className="fill-[#C5DDFC]/80 dark:fill-[#0B2B60]/55" />
      </svg>

      {/* Top spacer */}
      <div className="relative z-10 h-6" />

      {/* Center okulGO Logo Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center splash-logo-enter">
        <div className="relative mb-6">
          {/* Warm yellow accent polygon rim */}
          <div
            aria-hidden="true"
            className="absolute -inset-2.5 m3-poly-12 bg-[#FFD43B] opacity-95 rotate-6"
          />
          {/* Surface-matched polygon separator */}
          <div
            aria-hidden="true"
            className="absolute -inset-1 m3-poly-12 bg-[#E4EFFC] dark:bg-[#061838]"
          />
          {/* Primary Material 3 Expressive blue polygon badge */}
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 m3-poly-12 bg-[#0D84FF] flex items-center justify-center">
            <RobiMascotIcon useUserAvatar={false} className="w-20 h-20 sm:w-22 sm:h-22" />
          </div>
        </div>

        <h1 className="okulgo-logo-font text-[44px] sm:text-[52px] tracking-[-0.03em] leading-none flex items-baseline justify-center">
          <span className="text-[#0D1B30] dark:text-[#F4F8FF]">okul</span>
          <span className="text-[#0D84FF] dark:text-[#FFD43B]">GO</span>
        </h1>

        <p className="mt-3 text-sm font-bold tracking-wide text-[#2A4C82] dark:text-[#9FC4FF]">
          Yapay Zeka Destekli Okul Asistanı
        </p>
      </div>

      {/* Bottom M3 Progress Bar */}
      <div className="relative z-10 w-full max-w-[200px] flex flex-col items-center gap-2.5 pb-safe">
        <div className="w-full h-2 rounded-full bg-[#CFE2FC] dark:bg-[#102D5E] border border-[#AECBFA] dark:border-[#255299] overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0D84FF] via-[#4DA8FF] to-[#FFD43B] splash-progress-fill"
            style={{ animationDuration: `${Math.max(900, durationMs - 200)}ms` }}
          />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#3563A8] dark:text-[#7DA8EC]">
          Başlatılıyor
        </span>
      </div>
    </div>
  );
};
