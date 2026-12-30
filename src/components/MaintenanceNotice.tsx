import React from 'react';
import { ArrowLeft, Clock, Sparkles, Wrench } from 'lucide-react';
import { M3ScallopedIcon } from './M3Expressive';
import { AppTab } from './HomePage';

interface MaintenanceNoticeProps {
  section: 'games' | 'leagues';
  onNavigate: (tab: AppTab) => void;
}

export const MaintenanceNotice: React.FC<MaintenanceNoticeProps> = ({
  section,
  onNavigate,
}) => {
  const isGames = section === 'games';
  const title = isGames ? 'Oyunlar Şu An Tadilatta' : 'Ligler Şu An Tadilatta';
  const description = isGames
    ? 'Oyun ve test deneyimini yenilemek için kısa bir bakım çalışması yapıyoruz. Mevcut yıldızların ve ilerlemen güvende.'
    : 'Haftalık lig sıralamalarını ve ödül sistemini güncellemek için kısa bir bakım çalışması yapıyoruz. Puanların ve lig seviyen güvende.';

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-12 sm:py-20">
      <section
        role="status"
        aria-live="polite"
        className="rounded-[32px] soft-glass-card border px-6 sm:px-10 py-10 sm:py-14 flex flex-col items-center text-center gap-6"
      >
        <M3ScallopedIcon
          sizeClass="w-20 h-20 sm:w-24 sm:h-24"
          polyClass="rounded-full"
          outerClass="bg-[#FFDEAA] dark:bg-[#5E4200]"
          innerClass="bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]"
        >
          <Wrench className="w-9 h-9 sm:w-10 sm:h-10" />
        </M3ScallopedIcon>

        <div className="space-y-2.5 max-w-md">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B4A00] dark:text-[#F4BF50]">
            Bakım Çalışması
          </p>
          <h1 className="hyper-title text-2xl sm:text-3xl text-[#0F1E36] dark:text-[#EAF2FF]">
            {title}
          </h1>
          <p className="text-sm sm:text-[15px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="h-11 px-6 rounded-full bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ana Sayfa&apos;ya Dön</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="h-11 px-5 rounded-full hyper-capsule-glass hover:border-[#0B69E3]/45 text-[#0F1E36] dark:text-[#EAF2FF] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Clock className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF]" />
            <span>Pomodoro</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('robi')}
            className="h-11 px-5 rounded-full hyper-capsule-glass hover:border-[#5E5699]/45 text-[#0F1E36] dark:text-[#EAF2FF] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#5E5699] dark:text-[#C9BFFF]" />
            <span>Robi AI</span>
          </button>
        </div>
      </section>
    </div>
  );
};
