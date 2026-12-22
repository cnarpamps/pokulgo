import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  FolderOpen,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import { HyperIconTile } from './HyperWidgets';
import { RobiMascotIcon } from './RobiMascotIcon';

export type NeoBannerTarget = 'upload' | 'users' | 'files' | 'unlock';

interface NeoBannersProps {
  isAdmin: boolean;
  isPro: boolean;
  onlineCount: number;
  guestCount: number;
  totalUsers: number;
  fileCount: number;
  onJumpToSection: (target: NeoBannerTarget) => void;
}

interface NeoSlide {
  id: string;
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  ctaLabel: string;
  footnote: string;
  tabLabel: string;
  surfaceClass: string;
  titleClass: string;
  footnoteClass: string;
  kickerBgClass: string;
  ctaBgClass: string;
  ctaArrowBgClass: string;
  target: NeoBannerTarget;
}

export const NeoBanners: React.FC<NeoBannersProps> = ({
  isAdmin,
  isPro,
  onlineCount,
  guestCount,
  totalUsers,
  fileCount,
  onJumpToSection,
}) => {
  const slides: NeoSlide[] = [
    {
      id: 'neo-hub',
      kicker: 'Super okulGO Yönetim Katmanı',
      titleLine1: 'Hoş Geldin,',
      titleLine2: 'Super okulGO!',
      ctaLabel: isPro ? 'Dosya Yüklemeye Geç' : 'Super okulGO Kodunu Gir',
      footnote:
        'Sonsuz Pro, öğretmen & üye yetkilendirme ve okul kaynak arşivi tek merkezde.',
      tabLabel: 'SUPER MERKEZ',
      surfaceClass:
        'bg-[#0D84FF] text-white border border-[#005ECA] shadow-lg',
      titleClass: 'text-white',
      footnoteClass: 'text-sky-50',
      kickerBgClass: 'bg-[#005ECA] text-white border border-blue-400',
      ctaBgClass: 'bg-white text-[#005ECA] hover:bg-sky-50 shadow-md',
      ctaArrowBgClass: 'bg-[#0D84FF] text-white',
      target: isPro ? 'upload' : 'unlock',
    },
    {
      id: 'neo-permissions',
      kicker: 'Tek Tıkla Paket & Rol Yetkisi',
      titleLine1: 'Pro, Plus ve',
      titleLine2: 'Super okulGO Ver',
      ctaLabel: isAdmin ? 'Üye Yönetimine Git' : 'Super okulGO Yetkisini Aç',
      footnote:
        'Öğrencilere veya öğretmenlere e-posta ile ya da listeden anında Sonsuz Pro, Plus ve Super okulGO tanımla.',
      tabLabel: 'YETKİ VER',
      surfaceClass:
        'soft-glass-card text-slate-900 dark:text-white',
      titleClass: 'text-slate-900 dark:text-white',
      footnoteClass: 'text-slate-600 dark:text-slate-300',
      kickerBgClass: 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060]',
      ctaBgClass: 'bg-[#0D84FF] text-white hover:bg-[#006EE6] shadow-md',
      ctaArrowBgClass: 'bg-white text-[#0D84FF]',
      target: isAdmin ? 'users' : 'unlock',
    },
    {
      id: 'neo-live',
      kicker: 'Canlı Oturum & Üye İzleme',
      titleLine1: 'Aktif Oturumları',
      titleLine2: 'Anlık Takip Et',
      ctaLabel: isAdmin ? 'Oturumları Gör' : 'Super okulGO Girişi Yap',
      footnote: isAdmin
        ? `Şu an ${onlineCount} kayıtlı üye ve ${guestCount} misafir oturumu canlı izleniyor (Toplam ${totalUsers} üye).`
        : 'Siteye giriş yapan üyeleri ve canlı misafir oturumlarını Super okulGO ile anlık takip et.',
      tabLabel: 'OTURUMLAR',
      surfaceClass:
        'bg-indigo-600 text-white border border-indigo-500 shadow-lg',
      titleClass: 'text-white',
      footnoteClass: 'text-indigo-50',
      kickerBgClass: 'bg-indigo-700 text-white border border-indigo-400',
      ctaBgClass: 'bg-white text-indigo-700 hover:bg-indigo-50 shadow-md',
      ctaArrowBgClass: 'bg-indigo-600 text-white',
      target: isAdmin ? 'users' : 'unlock',
    },
    {
      id: 'neo-files',
      kicker: 'Ortak Ders & Föy Kütüphanesi',
      titleLine1: 'Ders Programı ve',
      titleLine2: 'PDF Föy Paylaş',
      ctaLabel: 'Dosya Arşivini Aç',
      footnote: `Şu an arşivde ${fileCount} ders kaynağı bulunuyor; öğrenciler doğrudan AI programında kullanabilir.`,
      tabLabel: 'KAYNAKLAR',
      surfaceClass:
        'soft-glass-card text-slate-900 dark:text-white',
      titleClass: 'text-slate-900 dark:text-white',
      footnoteClass: 'text-slate-600 dark:text-slate-300',
      kickerBgClass: 'bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-700',
      ctaBgClass: 'bg-orange-500 text-white hover:bg-orange-600 shadow-md',
      ctaArrowBgClass: 'bg-white text-orange-600',
      target: 'files',
    },
    {
      id: 'neo-robi',
      kicker: 'Robi AI + Super okulGO Entegrasyonu',
      titleLine1: 'Yüklenen Föylerle',
      titleLine2: 'Akıllı Program Kur',
      ctaLabel: isPro ? 'Yeni Dosya Yükle' : 'Kaynakları İncele',
      footnote:
        'Yüklediğin ders programları ve notlar öğrenciler tarafından tek tıkla AI çalışma planına aktarılır.',
      tabLabel: 'AI ENTEGRE',
      surfaceClass:
        'bg-violet-600 text-white border border-violet-500 shadow-lg',
      titleClass: 'text-white',
      footnoteClass: 'text-purple-100',
      kickerBgClass: 'bg-violet-700 text-white border border-violet-400',
      ctaBgClass: 'bg-white text-violet-700 hover:bg-violet-50 shadow-md',
      ctaArrowBgClass: 'bg-violet-600 text-white',
      target: isPro ? 'upload' : 'files',
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isPaused || prefersReducedMotion) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6200);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const currentSlide = slides[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const renderRightWidget = () => {
    if (currentSlide.id === 'neo-hub') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-[#005ECA] border border-blue-400 absolute" />
          <HyperIconTile
            shape="squircle"
            bgClass="bg-white text-[#0D84FF] rounded-3xl shadow-lg"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <div className="flex flex-col items-center leading-tight text-center px-1">
              <span className="text-sm sm:text-lg font-extrabold tracking-tight text-[#0D84FF]">
                Super
                <br />
                okulGO
              </span>
              <span className="mt-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {isAdmin ? 'AKTİF' : 'YÖNETİM'}
              </span>
            </div>
          </HyperIconTile>
          <span className="relative z-10 mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-[#004EB3] text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'Super okulGO Yönetici Modu' : 'Super okulGO Kaynak Merkezi'}</span>
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'neo-permissions') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-amber-500 text-white rounded-3xl"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <Crown className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[11px] sm:text-xs font-bold text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060]">
            Pro · Plus · Öğretmen · Super okulGO
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'neo-live') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-white text-indigo-700 rounded-3xl shadow-lg"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <Users className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-indigo-700 text-[11px] sm:text-xs font-bold text-white tabular-nums">
            {isAdmin ? `${onlineCount} Çevrimiçi · ${guestCount} Misafir` : 'Anlık Oturum Takibi'}
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'neo-files') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-orange-500 text-white rounded-3xl"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <FolderOpen className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-orange-100 dark:bg-[#2E1E12] border border-orange-300 dark:border-orange-700 text-[11px] sm:text-xs font-bold text-orange-600 dark:text-orange-400 tabular-nums">
            {fileCount} Paylaşılan Kaynak
          </span>
        </div>
      );
    }

    return (
      <div className="relative flex items-center justify-center w-full max-w-[260px] sm:max-w-[300px] h-[145px] sm:h-[205px] select-none">
        <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-violet-700 border border-violet-400 absolute" />
        <div className="absolute left-1 top-1 sm:top-2 z-20 bg-white dark:bg-[#151F32] text-slate-900 dark:text-white border border-slate-200 dark:border-[#26354E] shadow-lg px-3 sm:px-4 py-2 rounded-3xl rounded-br-md text-[11px] sm:text-xs leading-tight">
          <span className="block font-extrabold text-[#0D84FF] dark:text-sky-400">Super okulGO + Robi!</span>
          <span className="block text-[9.5px] sm:text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Föyler anında programa dönüşür
          </span>
        </div>
        <RobiMascotIcon className="relative z-10 w-28 h-32 sm:w-36 sm:h-40 robi-float" />
      </div>
    );
  };

  return (
    <section
      aria-label="Super okulGO Öne Çıkanlar"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="space-y-3"
    >
      {/* Hero Showcase Widget */}
      <div
        className={`relative rounded-[32px] overflow-hidden transition-colors duration-300 ${currentSlide.surfaceClass}`}
      >

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-4 sm:gap-6 px-4 sm:px-10 py-5 sm:py-9">
          <div className="md:col-span-7 space-y-3 sm:space-y-4">
            <span
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold tracking-tight ${currentSlide.kickerBgClass}`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">{currentSlide.kicker}</span>
            </span>

            <h2 className={`hyper-title text-[28px] leading-[1.08] sm:text-4xl lg:text-5xl font-extrabold ${currentSlide.titleClass}`}>
              <span className="block">{currentSlide.titleLine1}</span>
              <span className="block">{currentSlide.titleLine2}</span>
            </h2>

            <div className="pt-0.5 flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => onJumpToSection(currentSlide.target)}
                className={`group inline-flex items-center gap-2.5 sm:gap-3 pl-4 sm:pl-5 pr-1.5 sm:pr-2 py-2 sm:py-2.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap rounded-full transition-all ${currentSlide.ctaBgClass}`}
              >
                <span>{currentSlide.ctaLabel}</span>
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-0.5 ${currentSlide.ctaArrowBgClass}`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
              </button>

              {isPro && currentSlide.target !== 'upload' && (
                <button
                  type="button"
                  onClick={() => onJumpToSection('upload')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-full bg-[#004EB3] hover:bg-[#003E96] border border-blue-400 cursor-pointer transition-colors text-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Hızlı Yükle</span>
                </button>
              )}
            </div>

            <p className={`text-[11.5px] sm:text-[13px] font-medium max-w-lg leading-relaxed ${currentSlide.footnoteClass}`}>
              {currentSlide.footnote}
            </p>
          </div>

          <div className="md:col-span-5 flex items-center justify-center md:justify-end">
            {renderRightWidget()}
          </div>
        </div>
      </div>

      {/* Segment Switcher Bar */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3.5 py-1.5 rounded-full text-[10.5px] sm:text-[11px] font-bold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-md'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                }`}
              >
                {slide.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Önceki Super okulGO Banner"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sonraki Super okulGO Banner"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
