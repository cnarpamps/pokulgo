import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Bug,
  Sparkles,
  KeyRound,
  Mail,
  ArrowUpRight,
  Box,
} from 'lucide-react';
import { HyperIconTile } from './HyperWidgets';
import { RobiMascotIcon } from './RobiMascotIcon';
import { maskEmail } from '../utils/maskSensitive';

export type BetaBannerTarget = 'games3d' | 'code' | 'report' | 'features';

interface BetaBannersProps {
  isUnlocked: boolean;
  reportCount: number;
  onJumpToSection: (target: BetaBannerTarget) => void;
}

interface BetaSlide {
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
  target: BetaBannerTarget;
}

export const BetaBanners: React.FC<BetaBannersProps> = ({
  isUnlocked,
  reportCount,
  onJumpToSection,
}) => {
  const slides: BetaSlide[] = [
    {
      id: 'beta-3d-games',
      kicker: '7. Sınıflara Özel · Three.js 3D Laboratuvarı',
      titleLine1: '7. Sınıf · 6 Derste',
      titleLine2: 'Beta 3D Oyunlar!',
      ctaLabel: '3D Oyunları Aç',
      footnote:
        'Yalnızca 7. sınıf Matematik, Türkçe, Fen, Sosyal, Din Kültürü ve İngilizce ünitelerini kendi 3B sahnesinde ayrı ayrı oyna.',
      tabLabel: '7. SINIF 3D',
      surfaceClass:
        'bg-[#0B57D0] text-white border border-[#0842A0]',
      titleClass: 'text-white',
      footnoteClass: 'text-[#D3E3FD]',
      kickerBgClass: 'bg-[#0842A0] text-white border border-[#3B82F6]',
      ctaBgClass: 'bg-white text-[#0842A0] hover:bg-[#EFF4FF]',
      ctaArrowBgClass: 'bg-[#0B57D0] text-white',
      target: 'games3d',
    },
    {
      id: 'beta-hub',
      kicker: 'okulGO Erken Erişim Programı',
      titleLine1: 'Hoş Geldin,',
      titleLine2: 'Beta Tester!',
      ctaLabel: isUnlocked ? 'Beta Özelliklerini Gör' : 'Beta Kodunu Gir',
      footnote:
        'Yeni özellikleri yayınlanmadan önce dene, fikirlerini paylaş ve okulGO deneyimini birlikte geliştir.',
      tabLabel: 'BETA MERKEZ',
      surfaceClass:
        'bg-[#00639B] text-white border border-[#004A77]',
      titleClass: 'text-white',
      footnoteClass: 'text-[#C2E7FF]',
      kickerBgClass: 'bg-[#004A77] text-white border border-[#2D82B5]',
      ctaBgClass: 'bg-white text-[#004A77] hover:bg-[#E8F4FC]',
      ctaArrowBgClass: 'bg-[#00639B] text-white',
      target: isUnlocked ? 'features' : 'code',
    },
    {
      id: 'beta-report',
      kicker: 'Doğrudan Geliştirici İletişimi',
      titleLine1: 'Hata Bildir,',
      titleLine2: 'Hızlıca Çözelim!',
      ctaLabel: 'Hata Bildir Formuna Git',
      footnote: isUnlocked
        ? `Karşılaştığın her hatayı ${maskEmail('cnarniz@gmail.com')} adresine doğrudan ilet; düzenlemeleri anında planlayalım.`
        : 'Beta şifresini doğruladıktan sonra geliştirici iletişim e-postası üzerinden doğrudan hata bildirebilirsin.',
      tabLabel: 'HATA BİLDİR',
      surfaceClass:
        'soft-glass-card text-[#0D1B2A] dark:text-white',
      titleClass: 'text-[#0D1B2A] dark:text-white',
      footnoteClass: 'text-[#445369] dark:text-[#B4C8E6]',
      kickerBgClass: 'bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-400 border border-orange-300 dark:border-orange-700',
      ctaBgClass: 'bg-orange-500 text-white hover:bg-orange-600 shadow-none',
      ctaArrowBgClass: 'bg-white text-orange-600',
      target: 'report',
    },
    {
      id: 'beta-code',
      kicker: 'Özel Beta Erişim Anahtarı',
      titleLine1: 'Beta Kodun ile',
      titleLine2: 'Laboratuvarı Aç',
      ctaLabel: isUnlocked ? 'Erişim Aktif' : 'Kodu Şimdi Gir',
      footnote:
        'Beta tester kodunu doğrulayarak deneysel arayüz ve performans özelliklerini test edebilirsin.',
      tabLabel: 'BETA KODU',
      surfaceClass:
        'bg-[#0D84FF] text-white border border-[#005ECA] shadow-none',
      titleClass: 'text-white',
      footnoteClass: 'text-sky-50',
      kickerBgClass: 'bg-[#005ECA] text-white border border-blue-400',
      ctaBgClass: 'bg-white text-[#005ECA] hover:bg-sky-50 shadow-none',
      ctaArrowBgClass: 'bg-[#0D84FF] text-white',
      target: 'code',
    },
    {
      id: 'beta-robi',
      kicker: 'Robi AI + Beta Test Senaryoları',
      titleLine1: 'Yeni Özellikleri',
      titleLine2: 'İlk Sen Test Et',
      ctaLabel: reportCount > 0 ? `${reportCount} Bildirimi Gör` : 'Test Alanına Geç',
      footnote:
        'Yeni arayüz güncellemeleri, ortak Pomodoro odaları ve öğrenme yolları önce Beta Tester ekibine açılır.',
      tabLabel: 'ERKEN ERİŞİM',
      surfaceClass:
        'soft-glass-card text-[#0D1B2A] dark:text-white',
      titleClass: 'text-[#0D1B2A] dark:text-white',
      footnoteClass: 'text-[#445369] dark:text-[#B4C8E6]',
      kickerBgClass: 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060]',
      ctaBgClass: 'bg-[#0D84FF] text-white hover:bg-[#006EE6] shadow-none',
      ctaArrowBgClass: 'bg-white text-[#0D84FF]',
      target: isUnlocked ? 'features' : 'code',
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
    if (currentSlide.id === 'beta-3d-games') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-[#0842A0] border border-[#3B82F6] absolute" />
          <HyperIconTile
            shape="squircle"
            bgClass="bg-white text-[#0B57D0] rounded-3xl shadow-none"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <Box className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="relative z-10 mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-[#0842A0] text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5">
            <span>7. Sınıf Özel · 41 Sahne</span>
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'beta-hub') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-violet-700 border border-violet-400 absolute" />
          <HyperIconTile
            shape="squircle"
            bgClass="bg-white text-violet-700 rounded-3xl shadow-none"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <FlaskConical className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="relative z-10 mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-violet-700 text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5">
            <span>{isUnlocked ? 'Beta Tester Aktif' : 'Beta Kodu ile Katıl'}</span>
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'beta-report') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-orange-500 text-white rounded-3xl"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <Bug className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-orange-100 dark:bg-[#2E1E12] border border-orange-300 dark:border-orange-700 text-[11px] sm:text-xs font-bold text-orange-600 dark:text-orange-400 inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" />
            <span>{isUnlocked ? maskEmail('cnarniz@gmail.com') : 'Beta Şifresi ile Açılır'}</span>
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'beta-code') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[145px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-white text-[#0D84FF] rounded-3xl shadow-none"
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          >
            <KeyRound className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2.5 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-[#005ECA] text-[11px] sm:text-xs font-bold text-white">
            {isUnlocked ? 'Kod Doğrulandı' : 'Beta Kodu Gerekli'}
          </span>
        </div>
      );
    }

    return (
      <div className="relative flex items-center justify-center w-full max-w-[260px] sm:max-w-[300px] h-[145px] sm:h-[205px] select-none">
        <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] absolute" />
        <div className="absolute left-1 top-1 sm:top-2 z-20 bg-white dark:bg-[#151F32] text-[#0D1B2A] dark:text-white border border-[#C4D1E6] dark:border-[#26354E] shadow-none px-3 sm:px-4 py-2 rounded-3xl rounded-br-md text-[11px] sm:text-xs leading-tight">
          <span className="block font-extrabold text-[#0B57D0] dark:text-[#A8C7FA]">Beta Lab</span>
          <span className="block text-[9.5px] sm:text-[10px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
            Geri bildirimin çok değerli!
          </span>
        </div>
        <RobiMascotIcon className="relative z-10 w-28 h-32 sm:w-36 sm:h-40 robi-float" />
      </div>
    );
  };

  return (
    <section
      aria-label="okulGO Beta Tester Duyuruları"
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
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-none'
                    : 'soft-glass-sub text-[#283B54] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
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
            aria-label="Önceki Beta Banner"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sonraki Beta Banner"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
