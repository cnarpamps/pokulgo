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
  FolderOpen,
  FileText,
  Calendar,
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
    id: 'robi-files',
    kicker: 'Robi Files · PDF, Föy ve 2027 Takvimi',
    titleLine1: 'Robi Files ile',
    titleLine2: 'Tüm Dosyaların Tek Yerde!',
    ctaLabel: 'Robi Files’ı Aç',
    footnote: 'Ders föylerini yükle, Robi 2027 Takvimi ve optik formları tek tıkla PDF indir.',
    tabLabel: 'ROBİ FİLES',
    sheetHeader: 'ROBİ FİLES',
    sheetSub: 'DOSYA MERKEZİ',
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0D84FF]/84 to-[#0854BA]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#E3F1FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003575]',
    ctaBgClass: 'bg-white/95 text-[#0055BA] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0B69E3] text-white',
    actionType: 'tab',
    targetTab: 'robiFiles',
  },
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0284C7]/84 to-[#005B96]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#DCEFFF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003961]',
    ctaBgClass: 'bg-white/95 text-[#00558C] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0284C7] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#2563EB]/84 to-[#1E40AF]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#DCE6FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#112C7A]',
    ctaBgClass: 'bg-white/95 text-[#1840B3] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#1D4ED8] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0A6CE0]/84 to-[#08479E]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#DCEEFF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003575]',
    ctaBgClass: 'bg-white/95 text-[#004EB0] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0A6CE0] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#3B5BDB]/84 to-[#2641A8]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#E0E7FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#172B7A]',
    ctaBgClass: 'bg-white/95 text-[#223FA6] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#2E52CC] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0284C7]/84 to-[#0369A1]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#DFF4FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003E63]',
    ctaBgClass: 'bg-white/95 text-[#036599] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0284C7] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#3B55C4]/84 to-[#273B94]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#E3E8FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#182975]',
    ctaBgClass: 'bg-white/95 text-[#2A3FA3] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#3B55C4] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0D57C8]/84 to-[#083270]/80 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#D6E8FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003575]',
    ctaBgClass: 'bg-white/95 text-[#083270] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0B69E3] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0073B8]/84 to-[#005085]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#D9F1FF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#003D66]',
    ctaBgClass: 'bg-white/95 text-[#00588F] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0073B8] text-white',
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
    surfaceClass: 'hyper-vivid-glass soft-glass-gradient bg-gradient-to-br from-[#0B5AC7]/84 to-[#073A82]/78 text-white border',
    titleClass: 'text-white',
    footnoteClass: 'text-[#DCEBFF]',
    secondaryBtnClass: 'bg-white/18 hover:bg-white/28 text-white',
    kickerBgClass: 'bg-white/85 text-[#002E6B]',
    ctaBgClass: 'bg-white/95 text-[#093F87] hover:bg-white m3-morph-pill',
    ctaArrowBgClass: 'bg-[#0B4FA8] text-white',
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
    surfaceClass: 'soft-glass-card bg-[#D3E3FD]/55 dark:bg-[#0C4388]/50 text-[#052659] dark:text-[#E8F2FF] border',
    titleClass: 'text-[#052659] dark:text-white',
    footnoteClass: 'text-[#0E3F7A] dark:text-[#D3E7FF]',
    secondaryBtnClass: 'bg-white/70 dark:bg-white/10 text-[#052659] dark:text-white',
    kickerBgClass: 'bg-white/80 dark:bg-[#093266]/70 text-[#0B69E3] dark:text-[#82C4FF]',
    ctaBgClass: 'bg-[#0B69E3] text-white hover:bg-[#0854BA] m3-morph-pill',
    ctaArrowBgClass: 'bg-white text-[#0B69E3]',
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
    surfaceClass: 'soft-glass-card text-[#0F1E36] dark:text-[#EAF2FF] border',
    titleClass: 'text-[#0F1E36] dark:text-white',
    footnoteClass: 'text-[#415572] dark:text-[#B4C8E6]',
    secondaryBtnClass: 'soft-glass-sub text-[#0F1E36] dark:text-[#D4E0F0]',
    kickerBgClass: 'bg-[#D3E3FD]/80 dark:bg-[#0842A0]/70 text-[#052659] dark:text-[#DCEBFF]',
    ctaBgClass: 'bg-[#0B69E3] text-white hover:bg-[#0854BA] m3-morph-pill',
    ctaArrowBgClass: 'bg-white text-[#0B69E3]',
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
    if (currentSlide.id === 'robi-files') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[235px] select-none">
          <div className="w-full rounded-[22px] bg-white/70 dark:bg-[#0D1E3E]/72 text-slate-900 dark:text-white p-2.5 shadow-md border border-white/75 dark:border-sky-300/25 space-y-1.5">
            <div className="rounded-xl bg-white/55 dark:bg-[#162B4E]/60 border border-white/60 dark:border-[#294A78]/60 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-extrabold text-slate-900 dark:text-white truncate">
                    Robi 2027 Takvimi PDF
                  </div>
                  <div className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                    Tatil, yazılı ve LGS hazır
                  </div>
                </div>
              </div>
              <FolderOpen className="w-3.5 h-3.5 text-[#0D84FF] dark:text-[#7CC8FF] shrink-0" />
            </div>

            <div className="rounded-xl bg-white/45 dark:bg-[#1B2A52]/55 border border-white/55 dark:border-[#2D4580]/55 px-2.5 py-1.5 flex items-center gap-2">
              <RobiMascotIcon useUserAvatar={false} className="w-7 h-7 shrink-0 robi-float" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-extrabold text-[#1E3F9E] dark:text-[#A6C0FF] flex items-center gap-1">
                  <span className="truncate">Föyler &amp; Optik Form</span>
                  <FileText className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[9.5px] font-medium text-slate-700 dark:text-slate-200 truncate">
                  Yükle, önizle ve indir.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'robi-notes') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[235px] select-none">
          <div className="w-full rounded-[22px] bg-white/70 dark:bg-[#0D1E3E]/72 text-slate-900 dark:text-white p-2.5 shadow-md border border-white/75 dark:border-sky-300/25 space-y-1.5">
            <div className="rounded-xl bg-white/55 dark:bg-[#122D4A]/60 border border-white/60 dark:border-[#254A75]/60 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                  <PenTool className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-extrabold text-slate-900 dark:text-white truncate">
                    El Yazısı Oto-Düzeltme
                  </div>
                  <div className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                    Çizgi ve yazım temizlenir
                  </div>
                </div>
              </div>
              <Wand2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#7CC8FF] shrink-0" />
            </div>

            <div className="rounded-xl bg-white/45 dark:bg-[#162742]/55 border border-white/55 dark:border-[#294A78]/55 px-2.5 py-1.5 flex items-center gap-2">
              <RobiMascotIcon useUserAvatar={false} className="w-7 h-7 shrink-0 robi-float" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-extrabold text-[#0D84FF] dark:text-[#7CC8FF] flex items-center gap-1">
                  <span className="truncate">Robi AI Konu Analizi</span>
                  <Sparkles className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[9.5px] font-medium text-slate-700 dark:text-slate-200 truncate">
                  Eksikler ve 3 soruluk test.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'mistake-box') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[235px] select-none">
          <div className="w-full rounded-[22px] bg-white/70 dark:bg-[#0D1E3E]/72 text-slate-900 dark:text-white p-2.5 shadow-md border border-white/75 dark:border-sky-300/25 space-y-1.5">
            <div className="rounded-xl bg-white/55 dark:bg-[#182848]/60 border border-white/60 dark:border-[#2B4370]/60 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                  <Camera className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-extrabold text-slate-900 dark:text-white truncate">
                    Çekilen Soru Fotoğrafı
                  </div>
                  <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    Kameradan veya galeriden
                  </div>
                </div>
              </div>
              <AlertCircle className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#90B4FF] shrink-0" />
            </div>

            <div className="rounded-xl bg-[#EDF5FF] dark:bg-[#162742] border border-[#C6E0FF] dark:border-[#294A78] px-2.5 py-1.5 flex items-center gap-2">
              <RobiMascotIcon useUserAvatar={false} className="w-7 h-7 shrink-0 robi-float" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-extrabold text-[#0D84FF] dark:text-[#7CC8FF] flex items-center gap-1">
                  <span>Robi Analizi</span>
                  <Sparkles className="w-3 h-3 shrink-0" />
                </div>
                <div className="text-[9.5px] font-medium text-slate-700 dark:text-slate-200 truncate">
                  İpucu ve özel öneriler.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (currentSlide.id === 'games') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[220px] h-[104px] sm:h-[126px] select-none">
          <HyperIconTile
            shape="circle"
            bgClass="bg-[#1D3FA6] text-white"
            sizeClass="w-16 h-16 sm:w-20 sm:h-20"
          >
            <Gamepad2 className="w-8 h-8 sm:w-10 sm:h-10" />
          </HyperIconTile>
          <span className="mt-2 px-3 py-0.5 rounded-full bg-white text-[10px] sm:text-[10.5px] font-bold text-[#1D3FA6] shadow-sm whitespace-nowrap">
            5–8. Sınıf · {TOTAL_MAARIF_GAMES_COUNT} Oyun
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'pomodoro') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[220px] h-[108px] sm:h-[130px] select-none">
          <HyperClockRing
            progressPercent={68}
            sizeClass="w-20 h-20 sm:w-24 sm:h-24"
            trackColor="#7DD3FC"
            activeColor="#FFFFFF"
            strokeWidth={7}
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white text-[#0284C7] flex items-center justify-center shadow-sm">
              {isPaused ? <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" /> : <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />}
            </div>
          </HyperClockRing>
          <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#0369A1] text-[10px] font-bold text-white border border-sky-300/60 tabular-nums whitespace-nowrap">
            25:00 Odak Sayacı
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'curriculum') {
      return (
        <div className="relative flex flex-col items-center justify-center w-full max-w-[220px] h-[104px] sm:h-[126px] select-none">
          <HyperIconTile
            shape="circle"
            bgClass="bg-[#0D84FF] text-white"
            sizeClass="w-16 h-16 sm:w-20 sm:h-20"
          >
            <BookOpen className="w-8 h-8 sm:w-10 sm:h-10" />
          </HyperIconTile>
          <span className="mt-2 px-3 py-0.5 rounded-full bg-[#EDF4FF] dark:bg-[#132A4F] text-[10px] sm:text-[10.5px] font-bold text-[#0D84FF] dark:text-[#7CC8FF] border border-[#C2D5EE] dark:border-[#25406B] whitespace-nowrap">
            Maarif Modeli Müfredatı
          </span>
        </div>
      );
    }

    if (currentSlide.id === 'robi' || currentSlide.id === 'ai-tutor') {
      return (
        <div className="relative flex items-center justify-center w-full max-w-[225px] h-[106px] sm:h-[128px] select-none">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white/18 absolute" />

          <div className="absolute left-0 top-1 z-20 ultra-solid-panel border px-2.5 py-1.5 rounded-2xl rounded-br-sm text-[10px] leading-tight">
            <span className="block font-extrabold text-[#0044A0] dark:text-[#7CC8FF]">
              {currentSlide.id === 'ai-tutor' ? 'Sorunu Yaz!' : 'Merhaba!'}
            </span>
            <span className="block text-[9px] font-medium text-slate-600 dark:text-slate-300">
              {currentSlide.id === 'ai-tutor' ? 'Adım adım anlatayım.' : 'Hadi plan yapalım.'}
            </span>
          </div>

          <RobiMascotIcon className="relative z-10 w-20 h-24 sm:w-24 sm:h-28 robi-float" />
        </div>
      );
    }

    return (
      <div className="relative flex items-center justify-center w-full max-w-[200px] sm:max-w-[225px] h-[104px] sm:h-[126px] select-none">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#005ECA] absolute rotate-6" />
        <svg
          viewBox="0 0 280 185"
          className="relative z-10 w-full max-w-[165px] sm:max-w-[190px] h-auto drop-shadow-md select-none"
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

            <path d="M16 50 Q24 46 32 50 T48 50 T62 49" fill="none" stroke="#0D84FF" strokeWidth="3" strokeLinecap="round" />
            <path d="M16 70 Q22 66 29 70 T42 70" fill="none" stroke="#2E52CC" strokeWidth="3" strokeLinecap="round" />
            <path d="M16 90 Q24 86 33 90 T48 90" fill="none" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />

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
            <path d="M-8 30 Q0 54 8 30 Z" fill="#38BDF8" />
            <path d="M-4 30 Q0 45 4 30 Z" fill="#BAE6FD" />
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
      className="space-y-2"
    >
      {/* Soft Glass Compact Hero Showcase Card */}
      <div
        className={`relative rounded-[28px] overflow-hidden transition-colors duration-300 ${currentSlide.surfaceClass}`}
      >
        {/* Subtle luminous Soft Glass halo (replaces M3 scalloped blob) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-14 w-56 h-56 sm:w-68 sm:h-68 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.22)_0%,transparent_70%)]"
        />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-3.5 sm:gap-5 px-5 sm:px-7 py-4 sm:py-5">
          <div className="md:col-span-7 space-y-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10.5px] font-bold tracking-tight max-w-full leading-tight ${currentSlide.kickerBgClass}`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="break-words">{currentSlide.kicker}</span>
            </span>

            <h1 className={`m3-headline text-[21px] leading-[1.1] sm:text-[26px] lg:text-[29px] ${currentSlide.titleClass}`}>
              <span className="block">{currentSlide.titleLine1}</span>
              <span className="block">{currentSlide.titleLine2}</span>
            </h1>

            <p className={`text-[11px] sm:text-xs font-medium max-w-lg leading-snug line-clamp-2 opacity-95 ${currentSlide.footnoteClass}`}>
              {currentSlide.footnote}
            </p>

            <div className="pt-0.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCtaClick}
                title={currentSlide.footnote}
                className={`group inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap rounded-full m3-morph-pill ${currentSlide.ctaBgClass}`}
              >
                <span>{currentSlide.ctaLabel}</span>
                <span
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-0.5 ${currentSlide.ctaArrowBgClass}`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>

              {currentSlide.id === 'robi' && onOpenRobiChat && (
                <button
                  type="button"
                  onClick={onOpenRobiChat}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap rounded-full m3-morph-pill ${currentSlide.secondaryBtnClass}`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Robi&apos;ye Soru Sor</span>
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5 hidden sm:flex items-center justify-center md:justify-end">
            {renderRightWidget()}
          </div>
        </div>
      </div>

      {/* Soft Glass Capsule Carousel Controls */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {visibleSlides.map((slide, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`rounded-full py-1.5 text-[10.5px] font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  isActive
                    ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] px-4 shadow-sm'
                    : 'px-3 soft-glass-sub border text-[#1E2C42] dark:text-[#D4E0F0] hover:bg-white/60 dark:hover:bg-white/15'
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
            className="w-7 h-7 rounded-full soft-glass-sub border flex items-center justify-center hover:bg-white/60 dark:hover:bg-white/15 text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Sonraki Duyuru"
            className="w-7 h-7 rounded-full soft-glass-sub border flex items-center justify-center hover:bg-white/60 dark:hover:bg-white/15 text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
