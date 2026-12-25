import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Sparkles,
  BookOpen,
  NotebookPen,
  ArrowUpRight,
  Pause,
  Play,
  Camera,
  AlertCircle,
  PenTool,
  Wand2,
} from 'lucide-react';
import type { AppTab } from './HomePage';
import { HyperIconTile, HyperClockRing } from './HyperWidgets';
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
  surfaceClass: string;
  titleClass: string;
  footnoteClass: string;
  secondaryBtnClass: string;
  kickerBgClass: string;
  ctaBgClass: string;
  ctaArrowBgClass: string;
  actionType: 'preset' | 'template' | 'tab' | 'robi_chat';
  targetTab?: AppTab;
  preset?: BannerPresetPayload;
  publishAt?: string;
}

const BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'robi-notes',
    kicker: 'Yeni · El Yazısı Düzeltme & Robi AI',
    titleLine1: 'Robi Notes ile',
    titleLine2: 'Yaz, Düzelt, Analiz Et!',
    ctaLabel: 'Robi Notes’u Aç',
    footnote: 'El yazısıyla not al, otomatik düzeltmeyle temizle ve Robi AI ile konu analizi yap.',
    tabLabel: 'ROBİ NOTES',
    sheetHeader: 'ROBİ NOTES',
    sheetSub: 'EL YAZISI AI',
    surfaceClass:
      'hyper-vivid-glass bg-gradient-to-br from-emerald-500/95 via-teal-600/95 to-sky-600/95 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-emerald-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-teal-700 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-emerald-600 text-white',
    actionType: 'tab',
    targetTab: 'notes',
  },
  {
    id: 'mistake-box',
    kicker: 'Fotoğraflı Hata Kutusu · Robi Analizi',
    titleLine1: 'Çözemediğin Soruyu Çek,',
    titleLine2: 'Robi Öneriler Versin!',
    ctaLabel: 'Hata Kutusunu Aç',
    footnote: 'Takıldığın soruyu fotoğraflayıp Hata Kutusuna ekle; fotoğrafın altında Robi Analizi ile öneriler gör.',
    tabLabel: 'HATA KUTUSU',
    sheetHeader: 'HATA KUTUSU',
    sheetSub: 'ROBİ ANALİZİ',
    surfaceClass: 'hyper-vivid-glass bg-gradient-to-br from-orange-500/95 via-orange-600/95 to-rose-600/95 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-orange-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-orange-600 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-orange-500 text-white',
    actionType: 'tab',
    targetTab: 'mistakes',
  },
  {
    id: 'robi',
    kicker: 'Ünite 1 · Akıllı Çalışma Planlayıcı',
    titleLine1: 'Merhaba,',
    titleLine2: 'Ben Robi!',
    ctaLabel: 'Robi ile Program Kur',
    footnote: 'okulGO maskotun Robi · Maarif Modeli ders programını saniyeler içinde hazırlar.',
    tabLabel: 'ROBİ PLAN',
    sheetHeader: 'ROBİ AKILLI PLAN',
    sheetSub: 'HOŞ GELDİN',
    surfaceClass: 'hyper-vivid-glass bg-[#0D84FF]/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-blue-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-[#005ECA] hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-[#0D84FF] text-white',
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
    titleLine2: 'Oyunlar & Testler',
    ctaLabel: 'Oyun Merkezine Git',
    footnote: `5, 6, 7 ve 8. Sınıf her Maarif konusuna özel 3 ayrı oyun (${TOTAL_MAARIF_GAMES_COUNT} oyun), konu testleri ve Hata Kutusu.`,
    tabLabel: 'OYUN & TEST',
    sheetHeader: `${TOTAL_MAARIF_GAMES_COUNT} KONU OYUNU`,
    sheetSub: 'OYNA ÖĞREN',
    surfaceClass: 'hyper-vivid-glass bg-indigo-600/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-indigo-100',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-indigo-700 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-indigo-600 text-white',
    actionType: 'tab',
    targetTab: 'games',
  },
  {
    id: 'pomodoro',
    kicker: 'Odak & Ritim Sayacı',
    titleLine1: '25+5 Pomodoro ile',
    titleLine2: 'Odak Rekoru Kır!',
    ctaLabel: 'Odak Sayacını Başlat',
    footnote: 'Hassas dairesel kadran, ortak çalışma odası ve dijital saat moduyla süreni kaydet.',
    tabLabel: 'POMODORO',
    sheetHeader: 'ODAK ZAMANLAYICI',
    sheetSub: '25 DK ODAK',
    surfaceClass: 'hyper-vivid-glass bg-orange-600/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-orange-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-orange-600 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-orange-600 text-white',
    actionType: 'tab',
    targetTab: 'pomodoro',
  },
  {
    id: 'exams',
    kicker: 'Ortak Yazılı Hazırlık',
    titleLine1: 'Yazılılardan',
    titleLine2: '100 Alırsın!',
    ctaLabel: 'Yazılı Modunu Kur',
    footnote: 'Maarif Modeli özet & yazılı provası · 1 dakikada hazır.',
    tabLabel: 'YAZILILAR',
    sheetHeader: 'ORTAK YAZILI PLANI',
    sheetSub: 'HEDEF 100',
    surfaceClass: 'hyper-vivid-glass bg-violet-600/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-purple-100',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-violet-700 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-violet-600 text-white',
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
    footnote: 'Matematik, Fen, Türkçe, Sosyal ve İngilizce sorularını adım adım çözen akıllı arkadaşın.',
    tabLabel: 'ROBİ AI',
    sheetHeader: 'ROBİ AI SOHBET',
    sheetSub: '7/24 DESTEK',
    surfaceClass: 'hyper-vivid-glass bg-[#0A3482]/88 text-white border border-sky-300/35',
    titleClass: 'text-white',
    footnoteClass: 'text-sky-100',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/15 backdrop-blur-md text-sky-100 border border-white/25',
    ctaBgClass: 'bg-white/95 text-[#003E96] hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-[#0D84FF] text-white',
    actionType: 'robi_chat',
  },
  {
    id: 'holiday',
    kicker: 'Sabah Verimli Tekrar Kampı',
    titleLine1: 'Ara Tatilde',
    titleLine2: 'Eksik Kalmasın!',
    ctaLabel: 'Tatil Kampını Başlat',
    footnote: 'Sabah 2 saat verimli tekrar, öğleden sonra tamamen senin.',
    tabLabel: 'ARA TATİL',
    sheetHeader: 'ARA TATİL KAMPI',
    sheetSub: 'SABAH ODAK',
    surfaceClass: 'hyper-vivid-glass bg-sky-600/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-cyan-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-sky-700 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-sky-600 text-white',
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
    titleLine2: 'Roketle Fırla!',
    ctaLabel: 'LGS Planını Oluştur',
    footnote: 'Yeni nesil soru kotası ve hafta sonu genel deneme rotası.',
    tabLabel: 'LGS ROTASI',
    sheetHeader: '8. SINIF LGS ROTASI',
    sheetSub: '450+ PUAN',
    surfaceClass: 'hyper-vivid-glass bg-rose-600/88 text-white border border-white/30',
    titleClass: 'text-white',
    footnoteClass: 'text-rose-50',
    secondaryBtnClass: 'bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white',
    kickerBgClass: 'bg-white/20 backdrop-blur-md text-white border border-white/30',
    ctaBgClass: 'bg-white/95 text-rose-600 hover:bg-white shadow-md',
    ctaArrowBgClass: 'bg-rose-600 text-white',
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
    tabLabel: 'MÜFREDAT',
    sheetHeader: 'TYMM MÜFREDAT',
    sheetSub: '5–8. SINIF',
    surfaceClass: 'soft-glass-card text-slate-900 dark:text-white',
    titleClass: 'text-slate-900 dark:text-white',
    footnoteClass: 'text-slate-600 dark:text-slate-300',
    secondaryBtnClass: 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200',
    kickerBgClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060]',
    ctaBgClass: 'bg-[#0D84FF] text-white hover:bg-[#006EE6] shadow-sm',
    ctaArrowBgClass: 'bg-white text-[#0D84FF]',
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
    tabLabel: 'PDF ŞABLON',
    sheetHeader: 'DERS PROGRAMI',
    sheetSub: 'MAVİ PDF',
    surfaceClass: 'soft-glass-card text-slate-900 dark:text-white border',
    titleClass: 'text-slate-900 dark:text-white',
    footnoteClass: 'text-slate-600 dark:text-slate-300',
    secondaryBtnClass: 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200',
    kickerBgClass: 'bg-[#0D84FF] text-white',
    ctaBgClass: 'bg-[#0D84FF] text-white hover:bg-[#006EE6] shadow-sm',
    ctaArrowBgClass: 'bg-white text-[#0D84FF]',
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
    const robiNotesIdx = initialSlides.findIndex((slide) => slide.id === 'robi-notes');
    return robiNotesIdx >= 0 ? robiNotesIdx : 0;
  });
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isPaused || prefersReducedMotion || visibleSlides.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
    }, 6200);

    return () => clearInterval(timer);
  }, [isPaused, visibleSlides.length]);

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

  const renderRightWidget = () => {
    if (currentSlide.id === 'robi-notes') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[300px] select-none">
          <div className="w-full rounded-3xl bg-white/95 dark:bg-[#101A2D]/95 text-slate-900 dark:text-white p-3.5 shadow-xl border border-white/60 space-y-2.5">
            {/* Mini handwriting auto-correction preview */}
            <div className="rounded-2xl bg-emerald-50 dark:bg-[#122D28] border border-emerald-200 dark:border-emerald-500/30 px-3 py-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <PenTool className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-slate-900 dark:text-white truncate">
                    El Yazısı Oto-Düzeltme
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Çizgi, şekil &amp; yazım temizlenir
                  </div>
                </div>
              </div>
              <Wand2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
            </div>

            {/* Mini Robi AI topic analysis preview */}
            <div className="rounded-2xl bg-sky-50 dark:bg-[#162742] border border-sky-200 dark:border-sky-500/30 px-3 py-2.5 flex items-center gap-2.5">
              <RobiMascotIcon useUserAvatar={false} className="w-8 h-9 shrink-0 robi-float" />
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-[#0D84FF] dark:text-sky-300 flex items-center gap-1">
                  <span>Robi AI Konu Analizi</span>
                  <Sparkles className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[10px] font-medium text-slate-700 dark:text-slate-200 leading-snug">
                  Konu puanı, eksikler ve 3 soruluk mini test.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'mistake-box') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[290px] select-none">
          <div className="w-full rounded-3xl bg-white/95 dark:bg-[#101A2D]/95 text-slate-900 dark:text-white p-3.5 shadow-xl border border-white/60 space-y-2.5">
            {/* Mini captured question photo frame */}
            <div className="rounded-2xl bg-slate-100 dark:bg-[#18253E] border border-slate-200 dark:border-[#2A3D5F] px-3 py-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <Camera className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-slate-900 dark:text-white truncate">
                    Çekilen Soru Fotoğrafı
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Kameradan veya galeriden ekle
                  </div>
                </div>
              </div>
              <AlertCircle className="w-4 h-4 text-orange-500 shrink-0" />
            </div>

            {/* Mini Robi Analizi panel underneath */}
            <div className="rounded-2xl bg-sky-50 dark:bg-[#162742] border border-sky-200 dark:border-sky-500/30 px-3 py-2.5 flex items-center gap-2.5">
              <RobiMascotIcon useUserAvatar={false} className="w-8 h-9 shrink-0 robi-float" />
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-[#0D84FF] dark:text-sky-300 flex items-center gap-1">
                  <span>Robi Analizi</span>
                  <Sparkles className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[10px] font-medium text-slate-700 dark:text-slate-200 leading-snug">
                  Konuyu bulur, çözüm ipucu ve özel öneriler verir.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'games') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[140px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-indigo-700 text-white rounded-3xl border border-indigo-400"
            sizeClass="w-24 h-24 sm:w-36 sm:h-36"
          >
            <Gamepad2 className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-white text-[11px] sm:text-xs font-bold text-indigo-700 shadow-sm">
            5–8. Sınıf · {TOTAL_MAARIF_GAMES_COUNT} Oyun &amp; Test
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'pomodoro') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[150px] sm:h-[210px] select-none">
          <HyperClockRing
            progressPercent={68}
            sizeClass="w-32 h-32 sm:w-44 sm:h-44"
            trackColor="#FB923C"
            activeColor="#FFFFFF"
            strokeWidth={8}
          >
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-white text-orange-600 flex items-center justify-center shadow-md">
              {isPaused ? <Play className="w-6 h-6 sm:w-8 sm:h-8 fill-current" /> : <Pause className="w-6 h-6 sm:w-8 sm:h-8 fill-current" />}
            </div>
          </HyperClockRing>
          <span className="mt-2 px-3 sm:px-3.5 py-1 rounded-full bg-orange-700 text-[11px] sm:text-xs font-bold text-white border border-orange-400 tabular-nums">
            25:00 Odak · Akıllı &amp; Ortak Sayaç
          </span>
        </div>
      );
    }


    if (currentSlide.id === 'curriculum') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[270px] h-[140px] sm:h-[205px] select-none">
          <HyperIconTile
            shape="squircle"
            bgClass="bg-[#0D84FF] text-white rounded-3xl"
            sizeClass="w-24 h-24 sm:w-36 sm:h-36"
          >
            <BookOpen className="w-11 h-11 sm:w-16 sm:h-16" />
          </HyperIconTile>
          <span className="mt-2 sm:mt-3 px-3 sm:px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[11px] sm:text-xs font-bold text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060]">
            Maarif Modeli Müfredatı
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'robi' || currentSlide.id === 'ai-tutor') {
      return (
        <div className="relative flex items-center justify-center w-full max-w-[260px] sm:max-w-[300px] h-[145px] sm:h-[200px] select-none">
          <div className="w-36 h-36 sm:w-48 sm:h-48 rounded-full bg-white/15 backdrop-blur-md border border-white/25 absolute" />

          <div className="absolute left-0 sm:left-2 top-1 sm:top-2 z-20 ultra-solid-panel border px-3.5 py-2 rounded-2xl rounded-br-sm text-[11px] sm:text-xs leading-tight">
            <span className="block font-extrabold text-[#0044A0] dark:text-sky-400">
              {currentSlide.id === 'ai-tutor' ? 'Sorunu Yaz!' : 'Merhaba, ben Robi!'}
            </span>
            <span className="block text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
              {currentSlide.id === 'ai-tutor' ? 'Adım adım anlatayım.' : 'Hadi plan yapalım.'}
            </span>
          </div>

          <RobiMascotIcon className="relative z-10 w-28 h-32 sm:w-36 sm:h-40 robi-float" />
        </div>
      );
    }

    return (
      <div className="relative flex items-center justify-center w-full max-w-[230px] sm:max-w-[290px] h-[145px] sm:h-[205px] select-none">
        <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-3xl bg-[#005ECA] absolute rotate-6" />
        <svg
          viewBox="0 0 280 185"
          className="relative z-10 w-full max-w-[210px] sm:max-w-[265px] h-auto drop-shadow-md select-none"
          aria-hidden="true"
        >
          <g transform="translate(132, 16) rotate(6)">
            <rect x="4" y="5" width="122" height="148" rx="18" fill="#CBD5E1" />
            <rect x="0" y="0" width="122" height="148" rx="18" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
            <text x="61" y="22" textAnchor="middle" fill="#18191D" fontSize="8.5" fontWeight="800">
              {currentSlide.sheetHeader}
            </text>
            <line x1="14" y1="36" x2="108" y2="36" stroke="#E2E8F0" strokeWidth="1.5" />
            <line x1="14" y1="56" x2="108" y2="56" stroke="#E2E8F0" strokeWidth="1.5" />
            <line x1="14" y1="76" x2="108" y2="76" stroke="#E2E8F0" strokeWidth="1.5" />
            <line x1="14" y1="96" x2="108" y2="96" stroke="#E2E8F0" strokeWidth="1.5" />
            <line x1="14" y1="116" x2="108" y2="116" stroke="#E2E8F0" strokeWidth="1.5" />

            <path
              d="M16 50 Q24 46 32 50 T48 50 T62 49"
              fill="none"
              stroke="#0D84FF"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M16 70 Q22 66 29 70 T42 70"
              fill="none"
              stroke="#F97316"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M16 90 Q24 86 33 90 T48 90"
              fill="none"
              stroke="#10B981"
              strokeWidth="3"
              strokeLinecap="round"
            />

            <g transform="translate(82, 108) rotate(-6)">
              <rect x="-26" y="-15" width="52" height="30" rx="10" fill="#0D84FF" />
              <text x="0" y="-2" textAnchor="middle" fill="#FFFFFF" fontSize="5.5" fontWeight="800">
                OKULGO
              </text>
              <text x="0" y="7" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="800">
                {currentSlide.sheetSub}
              </text>
            </g>
          </g>

          <g transform="translate(92, 98) rotate(36)">
            <path d="M-8 30 Q0 54 8 30 Z" fill="#F97316" />
            <path d="M-4 30 Q0 45 4 30 Z" fill="#FACC15" />
            <path d="M-15 10 L-27 28 L-12 24 Z" fill="#0D84FF" />
            <path d="M15 10 L27 28 L12 24 Z" fill="#0D84FF" />
            <path d="M0 -36 C16 -18 18 8 13 26 L-13 26 C-18 8 -16 -18 0 -36 Z" fill="#FFFFFF" />
            <path d="M0 -36 C9 -25 13 -15 14 -8 L-14 -8 C-13 -15 -9 -25 0 -36 Z" fill="#005ECA" />
            <circle cx="0" cy="6" r="7" fill="#0D84FF" />
          </g>
        </svg>
      </div>
    );
  };

  return (
    <section
      aria-label="Dönemsel Çalışma Duyuruları"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="space-y-3"
    >
      {/* Hero Showcase Widget */}
      <div
        className={`relative rounded-[28px] overflow-hidden transition-colors duration-300 ${currentSlide.surfaceClass}`}
      >

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-4 sm:gap-6 px-5 sm:px-9 py-6 sm:py-8">
          <div className="md:col-span-7 space-y-4">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold tracking-wide uppercase ${currentSlide.kickerBgClass}`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">{currentSlide.kicker}</span>
            </span>

            <h1 className={`hyper-title text-[26px] leading-[1.08] sm:text-4xl lg:text-[40px] ${currentSlide.titleClass}`}>
              <span className="block">{currentSlide.titleLine1}</span>
              <span className="block">{currentSlide.titleLine2}</span>
            </h1>

            <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleCtaClick}
                title={currentSlide.footnote}
                className={`group inline-flex items-center gap-2.5 sm:gap-3 pl-5 pr-2 py-2 sm:py-2.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap rounded-full transition-all ${currentSlide.ctaBgClass}`}
              >
                <span>{currentSlide.ctaLabel}</span>
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-0.5 ${currentSlide.ctaArrowBgClass}`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
              </button>

              {currentSlide.id === 'robi' && onOpenRobiChat && (
                <button
                  type="button"
                  onClick={onOpenRobiChat}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap rounded-full transition-all ${currentSlide.secondaryBtnClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Robi&apos;ye Soru Sor</span>
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5 flex items-center justify-center md:justify-end">
            {renderRightWidget()}
          </div>
        </div>
      </div>

      {/* Segment Switcher Bar */}
      <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {visibleSlides.map((slide, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[10.5px] sm:text-[11px] font-bold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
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
            aria-label="Önceki Duyuru"
            className="w-8 h-8 flex items-center justify-center rounded-full soft-glass-sub border text-slate-700 dark:text-slate-200 hover:border-[#0D84FF] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sonraki Duyuru"
            className="w-8 h-8 flex items-center justify-center rounded-full soft-glass-sub border text-slate-700 dark:text-slate-200 hover:border-[#0D84FF] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
