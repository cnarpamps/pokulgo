import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  BookOpen,
  ArrowUpRight,
  Pause,
  Play,
  Camera,
  AlertCircle,
  PenTool,
  Wand2,
  FolderOpen,
  FileText,
  Rocket,
  Calendar,
  Clock,
  Sun,
  Download,
  Atom,
  Globe,
  Check,
  MessageCircle,
  Trophy,
  GraduationCap,
} from 'lucide-react';
import type { AppTab } from './HomePage';
import { HyperClockRing } from './HyperWidgets';
import { RobiMascotIcon } from './RobiMascotIcon';
import { TOTAL_MAARIF_GAMES_COUNT } from '../data/maarifGamesRegistry';

export interface BannerPresetPayload {
  studyMode?: string;
  grade?: string;
  dailyHours?: number;
  preferredSlot?: string;
  notes?: string;
}

interface HomeBannersProps {
  onApplyPreset: (preset: BannerPresetPayload) => void;
  onOpenTemplateModal: () => void;
  onOpenRobiChat?: () => void;
  onNavigate?: (tab: AppTab) => void;
}

interface BannerSlide {
  id: string;
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  ctaLabel: string;
  footnote: string;
  tabLabel: string;
  sheetHeader: string;
  sheetSub: string;
  accentColor: string;
  orbPrimary: string;
  orbSecondary: string;
  kickerTextClass: string;
  ctaBgClass: string;
  progressColor: string;
  actionType: 'preset' | 'template' | 'tab' | 'robi_chat';
  targetTab?: AppTab;
  preset?: BannerPresetPayload;
  publishAt?: string;
}

const BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'robi-files',
    kicker: 'Robi Files · PDF, Föy ve 2027 Takvimi',
    titleLine1: 'Robi Files ile',
    titleLine2: 'Tüm Dosyaların Tek Yerde',
    ctaLabel: 'Robi Files’ı Aç',
    footnote: 'Ders föylerini yükle, Robi 2027 Takvimi ve optik formları tek tıkla PDF indir.',
    tabLabel: 'Robi Files',
    sheetHeader: 'ROBİ FİLES',
    sheetSub: 'DOSYA MERKEZİ',
    accentColor: '#0B69E3',
    orbPrimary: 'rgba(56, 158, 255, 0.34)',
    orbSecondary: 'rgba(130, 198, 255, 0.28)',
    kickerTextClass: 'text-[#0B69E3] dark:text-[#82BFFF]',
    ctaBgClass: 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]',
    progressColor: '#0B69E3',
    actionType: 'tab',
    targetTab: 'robiFiles',
  },
  {
    id: 'robi-notes',
    kicker: 'Yeni · El Yazısı Düzeltme & Robi AI',
    titleLine1: 'Robi Notes ile',
    titleLine2: 'Yaz, Düzelt, Analiz Et',
    ctaLabel: 'Robi Notes’u Aç',
    footnote: 'El yazısıyla not al, otomatik düzeltmeyle temizle ve Robi AI ile konu analizi yap.',
    tabLabel: 'Robi Notes',
    sheetHeader: 'ROBİ NOTES',
    sheetSub: 'EL YAZISI AI',
    accentColor: '#0284C7',
    orbPrimary: 'rgba(14, 165, 233, 0.30)',
    orbSecondary: 'rgba(125, 211, 252, 0.28)',
    kickerTextClass: 'text-[#0277B5] dark:text-[#7DD3FC]',
    ctaBgClass: 'bg-[#0284C7] hover:bg-[#0369A1] dark:bg-[#7DD3FC] dark:hover:bg-[#BAE6FD] text-white dark:text-[#062C47]',
    progressColor: '#0284C7',
    actionType: 'tab',
    targetTab: 'notes',
  },
  {
    id: 'mistake-box',
    kicker: 'Fotoğraflı Hata Kutusu · Robi Analizi',
    titleLine1: 'Çözemediğin Soruyu Çek,',
    titleLine2: 'Robi Öneriler Versin',
    ctaLabel: 'Hata Kutusunu Aç',
    footnote: 'Takıldığın soruyu fotoğraflayıp Hata Kutusuna ekle; altında Robi Analizi ile öneriler gör.',
    tabLabel: 'Hata Kutusu',
    sheetHeader: 'HATA KUTUSU',
    sheetSub: 'ROBİ ANALİZİ',
    accentColor: '#2563EB',
    orbPrimary: 'rgba(59, 130, 246, 0.30)',
    orbSecondary: 'rgba(147, 197, 253, 0.30)',
    kickerTextClass: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    ctaBgClass: 'bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#93C5FD] dark:hover:bg-[#BFDBFE] text-white dark:text-[#0C2461]',
    progressColor: '#2563EB',
    actionType: 'tab',
    targetTab: 'mistakes',
  },
  {
    id: 'robi',
    kicker: 'Akıllı Çalışma Planlayıcı',
    titleLine1: 'Merhaba,',
    titleLine2: 'Ben Robi!',
    ctaLabel: 'Robi ile Program Kur',
    footnote: 'Maarif Modeli ders programını saniyeler içinde sana özel olarak hazırlar.',
    tabLabel: 'Robi Plan',
    sheetHeader: 'ROBİ AKILLI PLAN',
    sheetSub: 'HOŞ GELDİN',
    accentColor: '#0B69E3',
    orbPrimary: 'rgba(66, 153, 255, 0.32)',
    orbSecondary: 'rgba(156, 210, 255, 0.28)',
    kickerTextClass: 'text-[#0B69E3] dark:text-[#82BFFF]',
    ctaBgClass: 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]',
    progressColor: '#0B69E3',
    actionType: 'preset',
    preset: {
      studyMode: 'Normal Hafta',
      dailyHours: 2.5,
      notes: 'Robi eşliğinde Türkiye Yüzyılı Maarif Modeli dengeli haftalık çalışma programı.',
    },
  },
  {
    id: 'games',
    kicker: 'Maarif Oyun Merkezi',
    titleLine1: 'Sınıfına Özel',
    titleLine2: 'Oyunlar ve Testler',
    ctaLabel: 'Oyun Merkezine Git',
    footnote: `5, 6, 7 ve 8. sınıf her Maarif konusuna özel 3 ayrı oyun (${TOTAL_MAARIF_GAMES_COUNT} oyun) ve testler.`,
    tabLabel: 'Oyun & Test',
    sheetHeader: `${TOTAL_MAARIF_GAMES_COUNT} KONU OYUNU`,
    sheetSub: 'OYNA ÖĞREN',
    accentColor: '#4E5BA6',
    orbPrimary: 'rgba(116, 130, 224, 0.28)',
    orbSecondary: 'rgba(166, 198, 255, 0.28)',
    kickerTextClass: 'text-[#4E5BA6] dark:text-[#C1CAFF]',
    ctaBgClass: 'bg-[#4E5BA6] hover:bg-[#3F4A8C] dark:bg-[#C1CAFF] dark:hover:bg-[#D5DCFF] text-white dark:text-[#1B2259]',
    progressColor: '#4E5BA6',
    actionType: 'tab',
    targetTab: 'games',
  },
  {
    id: 'pomodoro',
    kicker: 'Odak & Ritim Sayacı',
    titleLine1: '25+5 Pomodoro ile',
    titleLine2: 'Odak Rekoru Kır',
    ctaLabel: 'Odak Sayacını Başlat',
    footnote: 'Dairesel kadran, ortak çalışma odası ve dijital saat moduyla süreni kaydet.',
    tabLabel: 'Pomodoro',
    sheetHeader: 'ODAK ZAMANLAYICI',
    sheetSub: '25 DK ODAK',
    accentColor: '#0284C7',
    orbPrimary: 'rgba(56, 189, 248, 0.28)',
    orbSecondary: 'rgba(186, 230, 253, 0.30)',
    kickerTextClass: 'text-[#0277B5] dark:text-[#7DD3FC]',
    ctaBgClass: 'bg-[#0284C7] hover:bg-[#0369A1] dark:bg-[#7DD3FC] dark:hover:bg-[#BAE6FD] text-white dark:text-[#062C47]',
    progressColor: '#0284C7',
    actionType: 'tab',
    targetTab: 'pomodoro',
  },
  {
    id: 'exams',
    kicker: 'Ortak Yazılı Hazırlık',
    titleLine1: 'Yazılılardan',
    titleLine2: '100 Alırsın!',
    ctaLabel: 'Yazılı Modunu Kur',
    footnote: 'Maarif Modeli özet ve yazılı provası 1 dakikada hazır.',
    tabLabel: 'Yazılılar',
    sheetHeader: 'ORTAK YAZILI PLANI',
    sheetSub: 'HEDEF 100',
    accentColor: '#3B55C4',
    orbPrimary: 'rgba(99, 128, 232, 0.28)',
    orbSecondary: 'rgba(173, 198, 255, 0.28)',
    kickerTextClass: 'text-[#3B55C4] dark:text-[#ADC6FF]',
    ctaBgClass: 'bg-[#3B55C4] hover:bg-[#2E45A8] dark:bg-[#ADC6FF] dark:hover:bg-[#C6D7FF] text-white dark:text-[#11235E]',
    progressColor: '#3B55C4',
    actionType: 'preset',
    publishAt: '2027-01-04T00:00:00+03:00',
    preset: {
      studyMode: 'Yazılılar Başladı (Sınav Haftası)',
      dailyHours: 3,
      notes: '1. Dönem yazılılarına yönelik özet çıkarma ve yazılı provası ağırlıklı program.',
    },
  },
  {
    id: 'ai-tutor',
    kicker: '7/24 Yapay Zekâ Asistanı',
    titleLine1: 'Takıldığın Konuyu',
    titleLine2: 'Hemen Robi’ye Sor',
    ctaLabel: 'Robi AI ile Sohbet Et',
    footnote: 'Matematik, Fen, Türkçe, Sosyal ve İngilizce sorularını adım adım çözen arkadaşın.',
    tabLabel: 'Robi AI',
    sheetHeader: 'ROBİ AI SOHBET',
    sheetSub: '7/24 DESTEK',
    accentColor: '#0B69E3',
    orbPrimary: 'rgba(56, 158, 255, 0.30)',
    orbSecondary: 'rgba(165, 200, 255, 0.28)',
    kickerTextClass: 'text-[#0B69E3] dark:text-[#82BFFF]',
    ctaBgClass: 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]',
    progressColor: '#0B69E3',
    actionType: 'robi_chat',
  },
  {
    id: 'holiday',
    kicker: 'Sabah Verimli Tekrar Kampı',
    titleLine1: 'Ara Tatilde',
    titleLine2: 'Eksik Kalmasın',
    ctaLabel: 'Tatil Kampını Başlat',
    footnote: 'Sabah 2 saat verimli tekrar, öğleden sonra tamamen senin.',
    tabLabel: 'Ara Tatil',
    sheetHeader: 'ARA TATİL KAMPI',
    sheetSub: 'SABAH ODAK',
    accentColor: '#0073B8',
    orbPrimary: 'rgba(42, 168, 240, 0.28)',
    orbSecondary: 'rgba(176, 224, 255, 0.30)',
    kickerTextClass: 'text-[#0073B8] dark:text-[#7CCBFF]',
    ctaBgClass: 'bg-[#0073B8] hover:bg-[#005B94] dark:bg-[#7CCBFF] dark:hover:bg-[#AEDFFF] text-white dark:text-[#042B47]',
    progressColor: '#0073B8',
    actionType: 'preset',
    publishAt: '2027-01-25T00:00:00+03:00',
    preset: {
      studyMode: 'Ara Tatil Kampı',
      dailyHours: 2,
      preferredSlot: 'Sabah (08:30 - 12:00)',
      notes: 'Ara tatilde sabah konu eksiği tamamlama ve kitap okuma kampı.',
    },
  },
  {
    id: 'lgs',
    kicker: '8. Sınıf LGS Hızlandırma',
    titleLine1: 'LGS Hedefine',
    titleLine2: 'Roketle Fırla',
    ctaLabel: 'LGS Planını Oluştur',
    footnote: 'Yeni nesil soru kotası ve hafta sonu genel deneme rotası.',
    tabLabel: 'LGS Rotası',
    sheetHeader: '8. SINIF LGS ROTASI',
    sheetSub: '450+ PUAN',
    accentColor: '#0B5AC7',
    orbPrimary: 'rgba(52, 138, 245, 0.32)',
    orbSecondary: 'rgba(154, 204, 255, 0.28)',
    kickerTextClass: 'text-[#0B5AC7] dark:text-[#8CC2FF]',
    ctaBgClass: 'bg-[#0B5AC7] hover:bg-[#08469E] dark:bg-[#8CC2FF] dark:hover:bg-[#B2D7FF] text-white dark:text-[#052459]',
    progressColor: '#0B5AC7',
    actionType: 'preset',
    preset: {
      grade: '8. Sınıf (LGS)',
      studyMode: 'LGS Hızlandırma',
      dailyHours: 3.5,
      notes: 'Hafta sonu genel LGS denemesi ve günlük 20 paragraf sorusu hedefli.',
    },
  },
  {
    id: 'curriculum',
    kicker: 'Türkiye Yüzyılı Maarif Modeli',
    titleLine1: 'Maarif Modeli',
    titleLine2: 'Tüm Konular Burada',
    ctaLabel: 'Müfredat Rehberini Aç',
    footnote: '5, 6, 7 ve 8. sınıf güncel MEB tema ve ünitelerini tek sayfada incele.',
    tabLabel: 'Müfredat',
    sheetHeader: 'TYMM MÜFREDAT',
    sheetSub: '5–8. SINIF',
    accentColor: '#0B69E3',
    orbPrimary: 'rgba(84, 168, 255, 0.26)',
    orbSecondary: 'rgba(190, 224, 255, 0.30)',
    kickerTextClass: 'text-[#0B69E3] dark:text-[#82BFFF]',
    ctaBgClass: 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]',
    progressColor: '#0B69E3',
    actionType: 'tab',
    targetTab: 'curriculum',
  },
  {
    id: 'template',
    kicker: 'Yazıcı Dostu Program Föyü',
    titleLine1: 'Mavi Renkli',
    titleLine2: 'PDF Şablonun Hazır',
    ctaLabel: 'Şablonu Aç & İndir',
    footnote: 'Yazıcı dostu renkli mavi program şablonu tamamen ücretsiz.',
    tabLabel: 'PDF Şablon',
    sheetHeader: 'DERS PROGRAMI',
    sheetSub: 'MAVİ PDF',
    accentColor: '#0B69E3',
    orbPrimary: 'rgba(116, 186, 255, 0.28)',
    orbSecondary: 'rgba(202, 230, 255, 0.32)',
    kickerTextClass: 'text-[#0B69E3] dark:text-[#82BFFF]',
    ctaBgClass: 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]',
    progressColor: '#0B69E3',
    actionType: 'template',
  },
];

export const HomeBanners: React.FC<HomeBannersProps> = ({
  onApplyPreset,
  onOpenTemplateModal,
  onOpenRobiChat,
  onNavigate,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => clearInterval(clockTimer);
  }, []);

  const visibleSlides = useMemo(
    () =>
      BANNER_SLIDES.filter(
        (slide) => !slide.publishAt || nowMs >= new Date(slide.publishAt).getTime()
      ),
    [nowMs]
  );

  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const initialSlides = BANNER_SLIDES.filter(
      (slide) => !slide.publishAt || Date.now() >= new Date(slide.publishAt).getTime()
    );
    const robiFilesIdx = initialSlides.findIndex((slide) => slide.id === 'robi-files');
    return robiFilesIdx >= 0 ? robiFilesIdx : 0;
  });
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isPaused || prefersReducedMotion || visibleSlides.length <= 1) return;

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
    }, 6200);

    return () => clearInterval(timer);
  }, [isPaused, visibleSlides.length, activeIndex]);

  const safeIndex = visibleSlides.length > 0 ? activeIndex % visibleSlides.length : 0;
  const currentSlide = visibleSlides[safeIndex] || BANNER_SLIDES[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + visibleSlides.length) % visibleSlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
  };

  const handleCtaClick = () => {
    if (currentSlide.actionType === 'template') {
      onOpenTemplateModal();
    } else if (currentSlide.actionType === 'robi_chat') {
      onOpenRobiChat?.();
    } else if (currentSlide.actionType === 'tab' && currentSlide.targetTab) {
      onNavigate?.(currentSlide.targetTab);
    } else if (currentSlide.preset) {
      onApplyPreset(currentSlide.preset);
    }
  };

  const renderKickerIcon = () => {
    const cls = 'w-3.5 h-3.5 shrink-0';
    switch (currentSlide.id) {
      case 'robi-files':
        return <FolderOpen className={cls} />;
      case 'robi-notes':
        return <PenTool className={cls} />;
      case 'mistake-box':
        return <Camera className={cls} />;
      case 'games':
        return <Gamepad2 className={cls} />;
      case 'pomodoro':
        return <Clock className={cls} />;
      case 'exams':
        return <GraduationCap className={cls} />;
      case 'ai-tutor':
        return <MessageCircle className={cls} />;
      case 'holiday':
        return <Sun className={cls} />;
      case 'lgs':
        return <Rocket className={cls} />;
      case 'curriculum':
        return <BookOpen className={cls} />;
      case 'template':
        return <FileText className={cls} />;
      default:
        return <Calendar className={cls} />;
    }
  };

  /**
   * Crisp, minimal, icon-based topic illustration for each slide (zero AI raster slop).
   * Shown on both mobile (above text) and desktop (right side of the compact TV banner).
   */
  const renderBannerScene = () => {
    if (currentSlide.id === 'robi-files') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            {/* Mini PDF document peeking left */}
            <div className="absolute left-2 top-1.5 w-[50px] h-[60px] -rotate-8 rounded-[10px] bg-white/92 dark:bg-[#17366E]/90 border border-[#CFE4FF] dark:border-[#82BFFF]/30 shadow-sm p-1.5 flex flex-col gap-1">
              <div className="w-5 h-5 rounded-md bg-[#0B69E3]/15 dark:bg-[#82BFFF]/20 text-[#0B69E3] dark:text-[#82BFFF] flex items-center justify-center">
                <FileText className="w-3 h-3" />
              </div>
              <div className="h-1 w-full rounded-full bg-[#0B69E3]/25 dark:bg-[#82BFFF]/30" />
              <div className="h-1 w-4/5 rounded-full bg-[#0B69E3]/18 dark:bg-[#82BFFF]/22" />
              <div className="h-1 w-3/5 rounded-full bg-[#0B69E3]/18 dark:bg-[#82BFFF]/22" />
            </div>

            {/* Mini 2027 calendar peeking right */}
            <div className="absolute right-1.5 top-1 w-[56px] h-[62px] rotate-7 rounded-[10px] bg-white/92 dark:bg-[#133266]/90 border border-[#CFE4FF] dark:border-[#82BFFF]/30 shadow-sm overflow-hidden flex flex-col">
              <div className="h-3.5 bg-[#0B69E3] dark:bg-[#82BFFF] flex items-center justify-center text-[7px] font-extrabold text-white dark:text-[#06285A] tracking-wider">
                2027
              </div>
              <div className="flex-1 p-1.5 grid grid-cols-3 gap-1 place-items-center">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-2 h-2 rounded-[3px] ${
                      i === 4
                        ? 'bg-[#0B69E3] dark:bg-[#82BFFF]'
                        : 'bg-[#0B69E3]/18 dark:bg-[#82BFFF]/25'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Center crisp folder icon badge */}
            <div className="relative z-10 w-13 h-13 rounded-2xl bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] shadow-[0_8px_20px_-6px_rgba(11,105,227,0.45)] border border-white/60 dark:border-white/30 flex items-center justify-center">
              <FolderOpen className="w-6.5 h-6.5" />
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'robi-notes') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            {/* Mini lined notebook card */}
            <div className="w-[104px] h-[64px] -rotate-2 rounded-[12px] bg-white/92 dark:bg-[#103057]/90 border border-sky-200/90 dark:border-sky-300/28 shadow-sm px-2.5 py-2 flex flex-col justify-between">
              <svg viewBox="0 0 80 28" className="w-full h-7">
                <line x1="0" y1="9" x2="80" y2="9" className="stroke-sky-200 dark:stroke-sky-300/20" strokeWidth="1" />
                <line x1="0" y1="19" x2="80" y2="19" className="stroke-sky-200 dark:stroke-sky-300/20" strokeWidth="1" />
                <path d="M2 16 Q10 6 18 15 T34 14 T50 15 T66 10" fill="none" className="stroke-[#0284C7] dark:stroke-[#7DD3FC]" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M2 24 H44" className="stroke-[#0284C7]/45 dark:stroke-[#7DD3FC]/50" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-8 rounded-full bg-[#0284C7]/28 dark:bg-[#7DD3FC]/35" />
                <span className="h-1.5 w-4 rounded-full bg-[#0284C7]/16 dark:bg-[#7DD3FC]/20" />
              </div>
            </div>

            {/* Pen orb */}
            <div className="absolute -right-0.5 bottom-0.5 w-9 h-9 rounded-full bg-[#0284C7] dark:bg-[#7DD3FC] text-white dark:text-[#062C47] shadow-md border-2 border-white dark:border-[#0E2849] flex items-center justify-center">
              <PenTool className="w-4 h-4" />
            </div>

            {/* Wand badge */}
            <div className="absolute left-3 top-0 w-7 h-7 rounded-full bg-white/95 dark:bg-[#143963] text-[#0284C7] dark:text-[#7DD3FC] shadow-sm border border-sky-200 dark:border-sky-300/30 flex items-center justify-center">
              <Wand2 className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'mistake-box') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            {/* Camera viewfinder framing a question card */}
            <div className="relative w-[96px] h-[62px] rounded-[12px] bg-white/90 dark:bg-[#132E63]/90 border border-blue-200/90 dark:border-[#93C5FD]/28 shadow-sm p-2 flex flex-col justify-between">
              <span className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-[#2563EB] dark:border-[#93C5FD] rounded-tl-md" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-[#2563EB] dark:border-[#93C5FD] rounded-tr-md" />
              <span className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-[#2563EB] dark:border-[#93C5FD] rounded-bl-md" />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-[#2563EB] dark:border-[#93C5FD] rounded-br-md" />
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-blue-500/15 text-[#2563EB] dark:text-[#93C5FD] text-[11px] font-extrabold flex items-center justify-center">?</span>
                <div className="flex-1 space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[#2563EB]/25 dark:bg-[#93C5FD]/28" />
                  <div className="h-1.5 w-3/4 rounded-full bg-[#2563EB]/16 dark:bg-[#93C5FD]/20" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="h-1.5 w-10 rounded-full bg-[#2563EB]/20 dark:bg-[#93C5FD]/22" />
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </span>
              </div>
            </div>

            <div className="absolute right-2 bottom-0 w-9 h-9 rounded-full bg-[#2563EB] dark:bg-[#93C5FD] text-white dark:text-[#0C2461] shadow-md border-2 border-white dark:border-[#0E2849] flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div className="absolute left-2.5 top-0 w-6.5 h-6.5 rounded-full bg-white/95 dark:bg-[#173366] text-amber-500 shadow-sm border border-amber-200/80 dark:border-amber-300/25 flex items-center justify-center">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'games') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-[#232B5C]/90 border border-indigo-200/80 dark:border-indigo-300/25 shadow-sm -rotate-12 mr-1 flex items-center justify-center text-amber-500">
              <Trophy className="w-4.5 h-4.5" />
            </div>
            <div className="relative z-10 w-13 h-13 rounded-2xl bg-[#4E5BA6] dark:bg-[#C1CAFF] text-white dark:text-[#1B2259] shadow-[0_8px_20px_-6px_rgba(78,91,166,0.45)] border border-white/60 dark:border-white/30 flex items-center justify-center">
              <Gamepad2 className="w-6.5 h-6.5" />
            </div>
            <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-[#232B5C]/90 border border-indigo-200/80 dark:border-indigo-300/25 shadow-sm rotate-12 ml-1 flex flex-col items-center justify-center">
              <span className="text-[10px] font-extrabold text-[#4E5BA6] dark:text-[#C1CAFF] leading-none">{TOTAL_MAARIF_GAMES_COUNT}</span>
              <span className="text-[6.5px] font-bold text-[#4E5BA6]/75 dark:text-[#C1CAFF]/75 leading-none mt-0.5">OYUN</span>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'pomodoro') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center gap-2.5">
            <HyperClockRing
              progressPercent={70}
              sizeClass="w-15 h-15"
              trackColor="rgba(2, 132, 199, 0.22)"
              activeColor="#0284C7"
              strokeWidth={5.5}
            >
              <span className="w-8 h-8 rounded-full bg-white/92 dark:bg-[#123359] text-[#0284C7] dark:text-[#7DD3FC] shadow-sm flex items-center justify-center">
                {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
              </span>
            </HyperClockRing>
            <div className="px-2.5 py-1.5 rounded-xl bg-white/88 dark:bg-[#123359]/88 border border-sky-200/85 dark:border-sky-300/25 shadow-sm">
              <div className="text-[13px] font-extrabold text-[#0277B5] dark:text-[#7DD3FC] tabular-nums leading-none">25:00</div>
              <div className="text-[8px] font-bold text-[#415572] dark:text-[#B4C8E6] mt-0.5">Odak</div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'curriculum') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            <div className="absolute left-2 top-1 w-8 h-8 rounded-full bg-white/92 dark:bg-[#163366]/92 border border-white dark:border-[#82BFFF]/25 shadow-sm flex items-center justify-center text-sm font-extrabold text-[#0B69E3] dark:text-[#82BFFF]">
              π
            </div>
            <div className="absolute left-4 bottom-0.5 w-7 h-7 rounded-full bg-white/92 dark:bg-[#163366]/92 border border-white dark:border-[#82BFFF]/25 shadow-sm flex items-center justify-center text-[#0284C7] dark:text-[#7DD3FC]">
              <Atom className="w-3.5 h-3.5" />
            </div>
            <div className="relative z-10 w-13 h-13 rounded-2xl bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] shadow-[0_8px_20px_-6px_rgba(11,105,227,0.45)] border border-white/60 flex items-center justify-center">
              <BookOpen className="w-6.5 h-6.5" />
            </div>
            <div className="absolute right-2 top-2 w-8 h-8 rounded-full bg-white/92 dark:bg-[#163366]/92 border border-white dark:border-[#82BFFF]/25 shadow-sm flex items-center justify-center text-[#3B55C4] dark:text-[#ADC6FF]">
              <Globe className="w-4 h-4" />
            </div>
            <div className="absolute right-3.5 bottom-0.5 px-1.5 py-0.5 rounded-full bg-white/92 dark:bg-[#163366]/92 border border-white dark:border-[#82BFFF]/25 shadow-sm text-[7.5px] font-extrabold text-[#0B69E3] dark:text-[#82BFFF]">
              5–8
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'robi') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-white/65 dark:bg-sky-300/15 border border-white/90 dark:border-sky-300/25 shadow-sm flex items-center justify-center overflow-hidden">
              <RobiMascotIcon useUserAvatar={false} className="w-12 h-13 mt-1 robi-float" />
            </div>
            <div className="w-[62px] rounded-xl bg-white/90 dark:bg-[#163366]/90 border border-[#CFE4FF] dark:border-[#82BFFF]/25 shadow-sm p-1.5 grid grid-cols-3 gap-1">
              {['bg-[#0B69E3]', 'bg-sky-400', 'bg-indigo-400', 'bg-sky-300', 'bg-[#0B69E3]/70', 'bg-amber-400'].map((c, idx) => (
                <span key={idx} className={`h-3 rounded-[4px] ${c}`} />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'ai-tutor') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center gap-2">
            <div className="space-y-1.5">
              <div className="px-2 py-1 rounded-xl rounded-bl-sm bg-white/92 dark:bg-[#163366]/92 border border-[#CFE4FF] dark:border-[#82BFFF]/25 shadow-sm text-[9px] font-extrabold text-[#0B69E3] dark:text-[#82BFFF]">
                2x + 4 = ?
              </div>
              <div className="ml-2 px-2 py-1 rounded-xl rounded-br-sm bg-[#0B69E3] dark:bg-[#82BFFF] shadow-sm text-[9px] font-extrabold text-white dark:text-[#06285A] flex items-center gap-1">
                <Check className="w-2.5 h-2.5" /> Adım adım
              </div>
            </div>
            <div className="w-13 h-13 rounded-full bg-white/65 dark:bg-sky-300/15 border border-white/90 dark:border-sky-300/25 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
              <RobiMascotIcon useUserAvatar={false} className="w-11 h-12 mt-1 robi-float" />
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'exams') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            <div className="w-[82px] h-[64px] -rotate-3 rounded-[12px] bg-white/94 dark:bg-[#1B2B63]/92 border border-indigo-200 dark:border-[#ADC6FF]/28 shadow-sm p-2 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="h-1.5 w-8 rounded-full bg-[#3B55C4]/35 dark:bg-[#ADC6FF]/40" />
                <span className="px-1.5 py-0.5 rounded-full bg-[#3B55C4] dark:bg-[#ADC6FF] text-white dark:text-[#11235E] text-[9px] font-extrabold leading-none">
                  100
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <Check className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                  <span className="h-1.5 flex-1 rounded-full bg-[#3B55C4]/20 dark:bg-[#ADC6FF]/25" />
                </div>
                <div className="flex items-center gap-1">
                  <Check className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                  <span className="h-1.5 w-4/5 rounded-full bg-[#3B55C4]/18 dark:bg-[#ADC6FF]/22" />
                </div>
              </div>
            </div>
            <div className="absolute right-3 bottom-0.5 w-9 h-9 rounded-full bg-[#3B55C4] dark:bg-[#ADC6FF] text-white dark:text-[#11235E] shadow-md border-2 border-white dark:border-[#10204A] flex items-center justify-center">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'holiday') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            <div className="w-12 h-12 rounded-2xl bg-[#0073B8] dark:bg-[#7CCBFF] text-white dark:text-[#042B47] shadow-md border border-white/60 flex items-center justify-center mr-1.5">
              <Sun className="w-6.5 h-6.5" />
            </div>
            <div className="w-[54px] h-[54px] rotate-6 rounded-xl bg-white/92 dark:bg-[#10385E]/92 border border-sky-200 dark:border-sky-300/25 shadow-sm overflow-hidden flex flex-col">
              <div className="h-3 bg-[#0073B8] dark:bg-[#7CCBFF]" />
              <div className="flex-1 flex flex-col items-center justify-center">
                <BookOpen className="w-4.5 h-4.5 text-[#0073B8] dark:text-[#7CCBFF]" />
                <span className="text-[6.5px] font-extrabold text-[#0073B8] dark:text-[#7CCBFF] mt-0.5">2 SAAT</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'lgs') {
      return (
        <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
          <div className="relative flex items-center justify-center w-[152px] h-[74px]">
            <svg viewBox="0 0 120 60" className="w-[116px] h-[58px]">
              <path
                d="M10 48 L36 38 L58 41 L86 22 L106 14"
                fill="none"
                className="stroke-[#0B5AC7]/35 dark:stroke-[#8CC2FF]/35"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="36" cy="38" r="3" className="fill-[#0B5AC7]/55 dark:fill-[#8CC2FF]/60" />
              <circle cx="58" cy="41" r="3" className="fill-[#0B5AC7]/55 dark:fill-[#8CC2FF]/60" />
              <circle cx="86" cy="22" r="3.5" className="fill-[#0B5AC7] dark:fill-[#8CC2FF]" />
              <rect x="6" y="10" width="38" height="17" rx="8.5" className="fill-white/95 dark:fill-[#153670]" />
              <text x="25" y="21.5" textAnchor="middle" fontSize="8" fontWeight="800" className="fill-[#0B5AC7] dark:fill-[#8CC2FF]">
                450+
              </text>
            </svg>
            <div className="absolute right-2 top-1 w-11 h-11 rounded-2xl bg-[#0B5AC7] dark:bg-[#8CC2FF] text-white dark:text-[#052459] shadow-md border border-white/60 flex items-center justify-center rotate-12">
              <Rocket className="w-5.5 h-5.5" />
            </div>
          </div>
        </div>
      );
    }

    // Default / template PDF sheet
    return (
      <div className="relative flex items-center justify-center w-full h-full select-none" aria-hidden="true">
        <div className="relative flex items-center justify-center w-[152px] h-[74px]">
          <div className="w-[86px] h-[64px] -rotate-3 rounded-[12px] bg-white/94 dark:bg-[#133266]/92 border border-[#CFE4FF] dark:border-[#82BFFF]/28 shadow-sm overflow-hidden flex flex-col">
            <div className="h-3.5 bg-[#0B69E3] dark:bg-[#82BFFF] flex items-center justify-between px-1.5">
              <span className="text-[6.5px] font-extrabold text-white dark:text-[#06285A]">PROGRAM</span>
              <span className="text-[6px] font-extrabold text-white/90 dark:text-[#06285A]">PDF</span>
            </div>
            <div className="flex-1 p-1.5 grid grid-cols-4 gap-1">
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className={`rounded-[3px] ${
                    i % 3 === 0
                      ? 'bg-[#0B69E3]/45 dark:bg-[#82BFFF]/55'
                      : 'bg-[#0B69E3]/16 dark:bg-[#82BFFF]/22'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="absolute right-3 bottom-0.5 w-9 h-9 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] shadow-md border-2 border-white dark:border-[#0D2146] flex items-center justify-center">
            <Download className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Öne Çıkan Duyurular"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="space-y-2"
    >
      {/* Balanced Liquid Glass Hero Banner (just under half screen height) */}
      <div className="liquid-hero-sheen relative rounded-[26px] overflow-hidden soft-glass-gradient bg-gradient-to-br from-white/76 via-[#E2F1FF]/56 to-[#BEDEFF]/48 dark:from-[#16386F]/66 dark:via-[#0F2752]/52 dark:to-[#091836]/58 border border-white/88 dark:border-[#82BFFF]/26 shadow-[inset_0_1px_0_rgba(255,255,255,0.96),0_14px_34px_-16px_rgba(11,105,227,0.24)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_34px_-16px_rgba(0,0,0,0.56)]">
        {/* Drifting optical glass halos */}
        <div
          aria-hidden="true"
          className="lg-orb-a pointer-events-none absolute z-0 -top-20 -right-14 w-64 h-64 rounded-full"
          style={{
            background: `radial-gradient(circle at center, ${currentSlide.orbPrimary} 0%, transparent 70%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="lg-orb-b pointer-events-none absolute z-0 -bottom-24 -left-14 w-60 h-60 rounded-full"
          style={{
            background: `radial-gradient(circle at center, ${currentSlide.orbSecondary} 0%, transparent 70%)`,
          }}
        />

        {/* Responsive content: stacked showcase on mobile, spacious 2-col hero on desktop */}
        <div
          key={currentSlide.id}
          className="lg-panel-swap relative z-10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6 px-4 sm:px-6 md:px-7 pt-4 sm:py-6 pb-5 sm:min-h-[205px] md:min-h-[224px]"
        >
          <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
            <div className={`inline-flex items-start gap-1.5 text-[11px] sm:text-[11.5px] font-bold tracking-tight leading-snug max-w-full ${currentSlide.kickerTextClass}`}>
              <span className="shrink-0 mt-0.5">{renderKickerIcon()}</span>
              <span className="break-words">{currentSlide.kicker}</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-[19px] sm:text-[22px] md:text-[25px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-[1.18] tracking-tight break-words">
                {currentSlide.titleLine1} {currentSlide.titleLine2}
              </h2>
              <p className="text-[12px] sm:text-[13px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-relaxed max-w-[470px] break-words">
                {currentSlide.footnote}
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={handleCtaClick}
                className={`group inline-flex items-center gap-2 max-w-full pl-4 pr-1.5 py-1.5 text-[12px] sm:text-[12.5px] font-bold cursor-pointer rounded-full border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_18px_-8px_rgba(11,105,227,0.38)] transition-transform active:scale-95 ${currentSlide.ctaBgClass}`}
              >
                <span className="whitespace-nowrap">{currentSlide.ctaLabel}</span>
                <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>

          {/* Prominent crisp topic illustration stage */}
          <button
            type="button"
            onClick={handleCtaClick}
            aria-label={currentSlide.ctaLabel}
            className="shrink-0 flex items-center justify-center w-full sm:w-[220px] md:w-[256px] h-[120px] sm:h-[144px] md:h-[158px] rounded-[22px] overflow-hidden bg-white/44 dark:bg-white/6 border border-white/70 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] cursor-pointer transition-transform duration-300 hover:scale-[1.015] active:scale-[0.99]"
          >
            <div className="w-[164px] h-[78px] flex items-center justify-center scale-[1.2] sm:scale-[1.2] md:scale-[1.34] origin-center shrink-0">
              {renderBannerScene()}
            </div>
          </button>
        </div>

        {/* Hairline Liquid Glass auto-progress rail */}
        <div
          aria-hidden="true"
          className="relative z-10 h-[2.5px] w-full bg-white/30 dark:bg-white/8 overflow-hidden"
        >
          <div
            key={`${currentSlide.id}-${safeIndex}`}
            className={`h-full w-full lg-banner-progress-bar ${isPaused ? 'lg-banner-progress-paused' : ''}`}
            style={{ backgroundColor: currentSlide.progressColor, opacity: 0.78 }}
          />
        </div>
      </div>

      {/* Clean Controls Row */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar py-0.5">
            {visibleSlides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  title={slide.tabLabel}
                  aria-label={`${slide.tabLabel} duyurusunu göster`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer shrink-0 ${
                    isActive
                      ? 'w-5 bg-[#0B69E3] dark:bg-[#82BFFF]'
                      : 'w-1.5 bg-[#0B69E3]/22 dark:bg-[#82BFFF]/26 hover:bg-[#0B69E3]/45 dark:hover:bg-[#82BFFF]/50'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[11px] font-semibold text-[#415572] dark:text-[#B4C8E6] whitespace-nowrap shrink-0">
            {currentSlide.tabLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? 'Otomatik geçişi başlat' : 'Otomatik geçişi duraklat'}
            className="w-7.5 h-7.5 rounded-full hyper-capsule-glass flex items-center justify-center text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Önceki Duyuru"
            className="w-7.5 h-7.5 rounded-full hyper-capsule-glass flex items-center justify-center text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sonraki Duyuru"
            className="w-7.5 h-7.5 rounded-full hyper-capsule-glass flex items-center justify-center text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
