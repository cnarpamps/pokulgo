import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  GraduationCap,
  Lock,
  Moon,
  Play,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  UserPlus,
  Snowflake,
} from 'lucide-react';
import { User } from '../types';
import { GoogleGLogo } from './GoogleGLogo';
import { RobiMascotIcon } from './RobiMascotIcon';
import { SoftGlassColorOrbs } from './SoftGlassColorOrbs';
import { M3ShapeDefs } from './M3ShapeDefs';
import { signInWithGoogleAndSync } from '../firebase';

interface WelcomeLandingGateProps {
  onOpenAuth: (mode: 'login' | 'register', role?: 'student' | 'teacher') => void;
  onOpenUltra: () => void;
  onGoogleLoginSuccess?: (user: User, token: string) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isNewYearMode?: boolean;
  onToggleNewYearMode?: () => void;
}

const INTRO_VIDEO_SRC = '/assets/aistudio/okulgo-tum-ozellikler-60sn_f477c1ff.mp4';
const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@okulgo';

const GRADE_OVERVIEW = [
  {
    grade: '5. Sınıf',
    focus: 'Temel Kavramlar & Alışkanlık',
    subjects: 'Matematik, Fen Bilimleri, Türkçe, Sosyal Bilgiler, İngilizce, Din Kültürü',
  },
  {
    grade: '6. Sınıf',
    focus: 'Yorumlama & Akıl Yürütme',
    subjects: 'Tam Sayılar, Sistemler, Tarihsel Empati, Metin Analizi ve İnteraktif Testler',
  },
  {
    grade: '7. Sınıf',
    focus: 'Çok Adımlı Modelleme',
    subjects: 'Rasyonel Sayılar, Denklemler, Deney Kurgusu, Ekler ve A2.3 İngilizce',
  },
  {
    grade: '8. Sınıf (LGS)',
    focus: 'Sınav Stratejisi & Hız',
    subjects: 'EBOB-EKOK, Paragraf, İnkılap Tarihi, Deneme Net Takibi ve LGS Odak Kampı',
  },
];

export const WelcomeLandingGate: React.FC<WelcomeLandingGateProps> = ({
  onOpenAuth,
  onOpenUltra,
  onGoogleLoginSuccess,
  isDarkMode,
  onToggleDarkMode,
  isNewYearMode = false,
  onToggleNewYearMode,
}) => {

  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleDirectGoogleLogin = async () => {
    if (googleLoading) return;
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      const result = await signInWithGoogleAndSync({ rememberMe: true });
      if (onGoogleLoginSuccess) {
        onGoogleLoginSuccess(result.user, result.token);
      } else {
        onOpenAuth('login', 'student');
      }
    } catch (err: any) {
      setGoogleError(err?.message || 'Google ile giriş sırasında bir hata oluştu.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-clip bg-[#F4F6FB] dark:bg-[#10131A] text-[#191C22] dark:text-[#E1E2EA] selection:bg-[#0B57D0] selection:text-white flex flex-col font-sans transition-colors duration-200">
      <M3ShapeDefs />
      <SoftGlassColorOrbs />
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-[#FFFFFF]/95 dark:bg-[#181C23]/95 border-b border-[#C4C6D0] dark:border-[#44474F]">
        <div className="max-w-[1320px] mx-auto px-3.5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-6">
          {/* Brand Logo */}
          <a
            href="#ust"
            className="flex items-center gap-2 text-xl sm:text-2xl font-black tracking-tight text-[#191C22] dark:text-[#E1E2EA] group cursor-pointer shrink-0"
          >
            <RobiMascotIcon
              polyBackdrop
              className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 group-hover:scale-105 transition-transform"
            />
            <span className="okulgo-logo-font tracking-[-0.03em]">
              okul<span className="text-[#0B57D0] dark:text-[#A8C7FA]">GO</span>
            </span>
          </a>

          {/* Navigation Links */}
          <nav
            aria-label="Ana Navigasyon"
            className="hidden lg:flex items-center gap-1.5 text-sm font-bold text-[#44474F] dark:text-[#C4C6D0]"
          >
            <a
              href="#ozellikler"
              className="px-4 py-2 rounded-full hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] hover:text-[#191C22] dark:hover:text-[#E1E2EA] transition-colors"
            >
              Keşfet
            </a>
            <a
              href="#mufredat"
              className="px-4 py-2 rounded-full hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] hover:text-[#191C22] dark:hover:text-[#E1E2EA] transition-colors"
            >
              Sınıflar
            </a>
            <a
              href="#ozellikler"
              className="px-4 py-2 rounded-full hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] hover:text-[#191C22] dark:hover:text-[#E1E2EA] transition-colors"
            >
              Planlar
            </a>
            <button
              type="button"
              onClick={onOpenUltra}
              className="px-4 py-2 rounded-full hover:bg-[#EBF0F7] dark:hover:bg-[#272A33] hover:text-[#191C22] dark:hover:text-[#E1E2EA] transition-colors cursor-pointer"
            >
              Super okulGO
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {onToggleNewYearMode && (
              <button
                type="button"
                onClick={onToggleNewYearMode}
                aria-label={isNewYearMode ? 'Yılbaşı modunu kapat' : 'Yılbaşı modunu aç'}
                title={isNewYearMode ? 'Yılbaşı Modu Açık' : 'Yılbaşı Modunu Aç'}
                aria-pressed={isNewYearMode}
                className={`w-9 h-9 sm:w-10 sm:h-10 m3-poly-12 flex items-center justify-center cursor-pointer transition-colors ${
                  isNewYearMode
                    ? 'bg-[#C4EED0] hover:bg-[#B0E4BF] dark:bg-[#0F5223] dark:hover:bg-[#146C2E] text-[#B3261E] dark:text-[#FFB4AB]'
                    : 'bg-[#D3E3FD] dark:bg-[#0842A0] hover:bg-[#C2D7FA] dark:hover:bg-[#0E51BD] text-[#0B57D0] dark:text-[#A8C7FA]'
                }`}
              >
                <Snowflake className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={isDarkMode ? 'Açık moda geç' : 'Koyu moda geç'}
              title={isDarkMode ? 'Açık moda geç' : 'Koyu moda geç'}
              className="w-9 h-9 sm:w-10 sm:h-10 m3-poly-12 bg-[#D3E3FD] dark:bg-[#0842A0] hover:bg-[#C2D7FA] dark:hover:bg-[#0E51BD] flex items-center justify-center text-[#041E49] dark:text-[#D3E3FD] cursor-pointer transition-colors"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-[#FFDEAA]" />
              ) : (
                <Moon className="w-4 h-4 text-[#0B57D0]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer m3-morph-pill whitespace-nowrap"
            >
              <span>Giriş Yap</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="ust" className="flex-1 relative z-10">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-10 sm:pt-20 pb-16 sm:pb-24">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8 text-center space-y-7 sm:space-y-8 relative z-10">
            {/* Pill Tag */}
            {isNewYearMode ? (
              <div className="inline-flex max-w-full items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#C4EED0] dark:bg-[#0F5223] text-[10.5px] sm:text-xs font-extrabold uppercase tracking-wide sm:tracking-widest text-[#072711] dark:text-[#C4EED0]">
                <Snowflake className="w-3.5 h-3.5 shrink-0 text-[#B3261E] dark:text-[#FFB4AB]" />
                <span>MUTLU YILLAR · 2027&apos;YE MEB İLE HAZIR OL</span>
              </div>
            ) : (
              <div className="inline-flex max-w-full items-center justify-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#041E49] dark:text-[#D3E3FD]">
                <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
                <span>MEB MÜFREDATIYLA AYNI YOLDA</span>
              </div>
            )}

            {/* Massive Double-Line Typography */}
            <div className="space-y-2">
              <h1
                className="font-black tracking-tight leading-[1.05] text-[#191C22] dark:text-[#E1E2EA]"
                style={{ fontSize: 'clamp(2.7rem, 6.2vw, 5.2rem)' }}
              >
                Senin sınıfın.
              </h1>
              <h1
                className="font-black tracking-tight leading-[1.05] text-[#0B57D0] dark:text-[#A8C7FA]"
                style={{ fontSize: 'clamp(2.7rem, 6.2vw, 5.2rem)' }}
              >
                Senin çalışma planın.
              </h1>
            </div>

            <p className="text-base sm:text-xl font-medium text-[#44474F] dark:text-[#C4C6D0] max-w-2xl mx-auto leading-relaxed">
              5, 6, 7 ve 8. sınıflar için akıllı ders programları, AI koçu Robi, optik form analizi ve oyunlaştırılmış çalışma odaları. Okuldaki konular, keşfedeceğin başarılara dönüşsün.
            </p>

            {/* CTA Group */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleDirectGoogleLogin}
                disabled={googleLoading}
                className="px-7 py-4 m3e-fab-square bg-[#FFFFFF] dark:bg-[#272A33] border border-[#C4C6D0] dark:border-[#44474F] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] text-[#191C22] dark:text-[#E1E2EA] text-sm font-extrabold inline-flex items-center gap-3 cursor-pointer disabled:opacity-50"
              >
                <GoogleGLogo className="w-4 h-4 shrink-0" />
                <span>{googleLoading ? 'Bağlanıyor...' : 'Google ile Hemen Başla'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="px-7 py-4 m3e-fab-square bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>okulGO’yu Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register', 'teacher')}
                className="min-h-[44px] px-5 py-3.5 rounded-full bg-[#D8E2FF] dark:bg-[#2B4678] hover:bg-[#C6D5FA] dark:hover:bg-[#385791] text-[#001A41] dark:text-[#D8E2FF] text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                Öğretmen Kaydı
              </button>
            </div>

            {googleError && (
              <div
                role="alert"
                className="p-3.5 rounded-[22px] bg-[#FFDAD6] dark:bg-[#93000A] border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 text-xs font-semibold text-[#410002] dark:text-[#FFDAD6] max-w-md mx-auto flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-[#BA1A1A] dark:text-[#FFB4AB]" />
                <span>{googleError}</span>
              </div>
            )}
          </div>

          {/* Gamified Island / Mascot Preview Banner */}
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 mt-14 sm:mt-20">
            <div className="relative rounded-[32px] bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-6 sm:p-10 overflow-hidden">

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                {/* Left info */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[11px] font-extrabold text-[#041E49] dark:text-[#D3E3FD]">
                    <Sparkles className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA]" />
                    <span>AKILLI HAFTALIK PLANLAYICI</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#191C22] dark:text-[#E1E2EA] tracking-tight">
                    Maarif Modeline Tam Uyumlu Ders Programı
                  </h2>
                  <p className="text-sm font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
                    Ders programın artık karmaşık tablolardan ibaret değil. Sınıfına özel konu dağılımı, akıllı mola döngüleri, deneme takip panelleri ve tek tıkla yazıcı dostu PDF çıktılarıyla hedeflerine düzenli ilerle.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login', 'student')}
                      className="px-5 py-3 m3e-fab-square bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Hemen Başla</span>
                    </button>
                  </div>
                </div>

                {/* Right Interactive Media Preview */}
                <div className="lg:col-span-7 scroll-mt-24">
                  <div className="rounded-[28px] bg-[#EBF0F7] dark:bg-[#272A33] border border-[#C4C6D0] dark:border-[#44474F] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] text-xs font-bold">
                        <Play className="w-3.5 h-3.5" />
                        <span>60 Sn Tanıtım</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-[#0B57D0] dark:text-[#A8C7FA]" />
                        <span className="text-[11px] font-bold text-[#191C22] dark:text-[#E1E2EA]">okulGO Tanıtım</span>
                      </div>
                    </div>

                    <div className="relative aspect-video w-full rounded-[20px] overflow-hidden bg-black border border-[#C4C6D0] dark:border-[#44474F]">
                      <video
                        src={INTRO_VIDEO_SRC}
                        controls
                        playsInline
                        preload="none"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#44474F] dark:text-[#C4C6D0] px-1 font-semibold">
                      <span>Robi AI, Kupi &amp; Kurbi Eşliğinde Sınav Provası</span>
                      <a
                        href={YOUTUBE_CHANNEL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0B57D0] dark:text-[#A8C7FA] hover:underline inline-flex items-center gap-1"
                      >
                        <span>@okulgo Kanalı</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: BENTO GRID FEATURES */}
        <section id="ozellikler" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex px-3.5 py-1 rounded-full bg-[#D8E2FF] dark:bg-[#2B4678] text-xs font-extrabold uppercase tracking-widest text-[#001A41] dark:text-[#D8E2FF]">
              GÜÇLÜ ÖZELLİKLER
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#191C22] dark:text-[#E1E2EA]">
              Ortaokulda Başarının Tüm Anahtarları Tek Yerde
            </h2>
            <p className="text-sm font-medium text-[#44474F] dark:text-[#C4C6D0]">
              Müfredata tam uyumlu araçlarla ders çalışmak artık eğlenceli ve zahmetsiz.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="m3e-squircle-tile bg-[#D3E3FD]/55 dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-13 h-13 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center font-black">
                  01
                </div>
                <h3 className="text-xl font-extrabold text-[#191C22] dark:text-[#E1E2EA]">Robi AI Program Kurucu</h3>
                <p className="text-sm font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
                  Sınıfına, yazılı haftalarına ve zorlandığın derslere göre haftalık programını yapay zeka ile saniyeler içinde oluştur ve yazıcı dostu PDF olarak indir.
                </p>
              </div>
              <div className="pt-4 border-t border-[#C4C6D0]/70 dark:border-[#44474F] flex items-center justify-between text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
                <span>Otomatik Takvim</span>
                <Calendar className="w-4 h-4" />
              </div>
            </div>

            <div className="m3e-squircle-tile bg-[#E5DEFF]/55 dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-13 h-13 m3-poly bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center font-black">
                  02
                </div>
                <h3 className="text-xl font-extrabold text-[#191C22] dark:text-[#E1E2EA]">Kitap &amp; Optik AI Analiz</h3>
                <p className="text-sm font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
                  Deneme sınavı optik formlarının fotoğrafını yükle; doğru/yanlış analizini, netlerini ve eksik konu raporunu anında çıkar.
                </p>
              </div>
              <div className="pt-4 border-t border-[#C4C6D0]/70 dark:border-[#44474F] flex items-center justify-between text-xs font-bold text-[#5E5699] dark:text-[#C9BFFF]">
                <span>Anlık Net Raporu</span>
                <ScanLine className="w-4 h-4" />
              </div>
            </div>

            <div className="m3e-squircle-tile bg-[#FFDEAA]/55 dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-13 h-13 m3-poly-7 bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800] flex items-center justify-center font-black">
                  03
                </div>
                <h3 className="text-xl font-extrabold text-[#191C22] dark:text-[#E1E2EA]">Ligler &amp; Ödüller</h3>
                <p className="text-sm font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
                  Pomodoro, günlük görevler ve testlerle puan topla. Haftalık yenilenen ligler ve oyun odaları çok yakında yenilenmiş hâliyle tekrar açılıyor.
                </p>
              </div>
              <div className="pt-4 border-t border-[#C4C6D0]/70 dark:border-[#44474F] flex items-center justify-between text-xs font-bold text-[#6B4A00] dark:text-[#FFDEAA]">
                <span>Haftalık Lig Sistemi</span>
                <Trophy className="w-4 h-4" />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: GRADE LEVELS */}
        <section id="mufredat" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex px-3.5 py-1 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-xs font-extrabold uppercase tracking-widest text-[#041E49] dark:text-[#D3E3FD]">
              SINIF SEVİYELERİ
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#191C22] dark:text-[#E1E2EA]">
              5, 6, 7 ve 8. Sınıf Tam Müfredat Kapsamı
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GRADE_OVERVIEW.map((item, idx) => {
              const badgeTints = [
                'bg-[#D3E3FD] text-[#041E49] dark:bg-[#0842A0] dark:text-[#D3E3FD]',
                'bg-[#D8E2FF] text-[#001A41] dark:bg-[#2B4678] dark:text-[#D8E2FF]',
                'bg-[#E5DEFF] text-[#1A124F] dark:bg-[#463E7F] dark:text-[#E5DEFF]',
                'bg-[#FFDEAA] text-[#281800] dark:bg-[#5E4200] dark:text-[#FFDEAA]',
              ];
              const polyClasses = ['m3-poly-12', 'm3-poly', 'm3-poly-7', 'm3-poly-12'];
              return (
                <div
                  key={item.grade}
                  className="m3e-squircle-tile bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-black text-[#191C22] dark:text-[#E1E2EA]">{item.grade}</span>
                      <span className={`w-10 h-10 ${polyClasses[idx % polyClasses.length]} ${badgeTints[idx % badgeTints.length]} flex items-center justify-center shrink-0`}>
                        <GraduationCap className="w-5 h-5" />
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA]">{item.focus}</p>
                  </div>
                  <p className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
                    {item.subjects}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-[#FFFFFF] dark:bg-[#181C23] border-t border-[#C4C6D0] dark:border-[#44474F] py-10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs text-[#44474F] dark:text-[#C4C6D0] font-medium">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-[#191C22] dark:text-[#E1E2EA]">© 2026 okulGO AI</span>
            <span>·</span>
            <span>Türkiye Yüzyılı Maarif Modeli Platformu</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="hover:text-[#0B57D0] dark:hover:text-[#A8C7FA] transition-colors cursor-pointer"
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'student')}
              className="hover:text-[#0B57D0] dark:hover:text-[#A8C7FA] transition-colors cursor-pointer"
            >
              Kayıt Ol
            </button>
            <button
              type="button"
              onClick={onOpenUltra}
              className="hover:text-[#0B57D0] dark:hover:text-[#A8C7FA] transition-colors cursor-pointer"
            >
              Super okulGO
            </button>
            <a
              href="/gizlilik.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#0B57D0] dark:text-[#A8C7FA] hover:underline cursor-pointer"
            >
              Gizlilik Politikası
            </a>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#BA1A1A] dark:text-[#FFB4AB] hover:underline inline-flex items-center gap-1 font-bold"
            >
              <span>@okulgo YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
