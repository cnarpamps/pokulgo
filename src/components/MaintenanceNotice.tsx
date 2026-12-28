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
        className="rounded-[32px] bg-[#EBF0F7] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] px-6 sm:px-10 py-10 sm:py-14 flex flex-col items-center text-center gap-6"
      >
        <M3ScallopedIcon
          sizeClass="w-20 h-20 sm:w-24 sm:h-24"
          polyClass="m3-poly-12"
          outerClass="bg-[#FFDEAA] dark:bg-[#5E4200]"
          innerClass="bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]"
        >
          <Wrench className="w-9 h-9 sm:w-10 sm:h-10" />
        </M3ScallopedIcon>

        <div className="space-y-2.5 max-w-md">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B4A00] dark:text-[#F4BF50]">
            Bakım Çalışması
          </p>
          <h1 className="hyper-title text-2xl sm:text-3xl text-[#191C22] dark:text-[#E1E2EA]">
            {title}
          </h1>
          <p className="text-sm sm:text-[15px] font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="h-11 px-6 rounded-full m3e-pill-action bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ana Sayfa&apos;ya Dön</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pomodoro')}
            className="h-11 px-5 rounded-full m3e-pill-action bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Clock className="w-4 h-4" />
            <span>Pomodoro</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('robi')}
            className="h-11 px-5 rounded-full m3e-pill-action bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Robi AI</span>
          </button>
        </div>
      </section>
    </div>
  );
};
