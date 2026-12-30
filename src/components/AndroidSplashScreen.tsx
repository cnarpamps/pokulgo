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
      className={`fixed inset-0 z-[120] min-h-[100dvh] w-full flex flex-col items-center justify-between overflow-hidden soft-glass-viewport text-[#0F1E36] dark:text-[#EAF2FF] px-6 py-12 select-none transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top spacer */}
      <div className="relative z-10 h-6" />

      {/* Center okulGO Logo Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center splash-logo-enter">
        <div className="relative mb-6">
          {/* Outer frosted Soft Glass squircle rim */}
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[30%] bg-white/45 dark:bg-sky-300/15 border border-white/85 dark:border-sky-300/25 shadow-lg"
          />
          {/* Primary okulGO Azure squircle badge */}
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[28%] bg-[#0B69E3] border border-white/45 shadow-md flex items-center justify-center">
            <RobiMascotIcon useUserAvatar={false} className="w-20 h-20 sm:w-22 sm:h-22" />
          </div>
        </div>

        <h1 className="okulgo-logo-font text-[44px] sm:text-[52px] tracking-[-0.03em] leading-none flex items-baseline justify-center">
          <span className="text-[#0F1E36] dark:text-[#F4F8FF]">okul</span>
          <span className="text-[#0B69E3] dark:text-[#82BFFF]">GO</span>
        </h1>

        <p className="mt-3 text-sm font-bold tracking-wide text-[#223654] dark:text-[#9FC4FF]">
          Yapay Zeka Destekli Okul Asistanı
        </p>
      </div>

      {/* Bottom Soft Glass Progress Bar */}
      <div className="relative z-10 w-full max-w-[210px] flex flex-col items-center gap-2.5 pb-safe">
        <div className="w-full h-2.5 rounded-full bg-white/45 dark:bg-[#0D234A]/65 border border-white/75 dark:border-sky-300/25 overflow-hidden p-0.5 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0B69E3] via-[#3B9BFF] to-[#82C4FF] splash-progress-fill"
            style={{ animationDuration: `${Math.max(900, durationMs - 200)}ms` }}
          />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#2A4C82] dark:text-[#82BFFF]">
          Başlatılıyor
        </span>
      </div>
    </div>
  );
};
