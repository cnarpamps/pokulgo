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
    <div className="min-h-screen relative overflow-x-clip soft-glass-viewport text-slate-900 dark:text-slate-50 selection:bg-[#0D84FF] selection:text-white flex flex-col font-sans transition-colors duration-200">
      <M3ShapeDefs />
      <SoftGlassColorOrbs />
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 hyper-glass border-b">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-6">
          {/* Brand Logo */}
          <a
            href="#ust"
            className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 dark:text-white group cursor-pointer"
          >
            <RobiMascotIcon
              polyBackdrop
              className="w-11 h-11 shrink-0 group-hover:scale-105 transition-transform"
            />
            <span className="okulgo-logo-font tracking-[-0.03em]">
              okul<span className="text-[#0D84FF] dark:text-sky-400">GO</span>
            </span>
          </a>

          {/* Navigation Links */}
          <nav
            aria-label="Ana Navigasyon"
            className="hidden lg:flex items-center gap-8 text-sm font-bold text-slate-600 dark:text-slate-300"
          >
            <a href="#ozellikler" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Keşfet
            </a>
            <a href="#mufredat" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Sınıflar
            </a>

            <a href="#nasil-calisir" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Planlar
            </a>
            <button
              type="button"
              onClick={onOpenUltra}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Super okulGO
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={isDarkMode ? 'Açık moda geç' : 'Koyu moda geç'}
              title={isDarkMode ? 'Açık moda geç' : 'Koyu moda geç'}
              className="w-10 h-10 m3-poly-12 bg-[#E5EDF8] dark:bg-[#1E2E4A] hover:bg-[#D3E7FF] dark:hover:bg-[#0C4388] flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#0D84FF]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006FE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer m3-morph-pill"
            >
              <span>Giriş Yap</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="ust" className="flex-1 relative z-10">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-12 sm:pt-20 pb-16 sm:pb-24">
          <div className="max-w-[1100px] mx-auto px-5 sm:px-8 text-center space-y-8 relative z-10">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full soft-glass-sub border text-xs font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-300 shadow-sm">
              <BookOpen className="w-3.5 h-3.5 text-[#0D84FF] dark:text-sky-400" />
              <span>MEB MÜFREDATIYLA AYNI YOLDA</span>
            </div>

            {/* Massive Double-Line Typography */}
            <div className="space-y-2">
              <h1
                className="font-black tracking-tight leading-[1.05] text-slate-900 dark:text-white"
                style={{ fontSize: 'clamp(2.7rem, 6.2vw, 5.2rem)' }}
              >
                Senin sınıfın.
              </h1>
              <h1
                className="font-black tracking-tight leading-[1.05] text-[#0D84FF] dark:text-[#FACC15]"
                style={{ fontSize: 'clamp(2.7rem, 6.2vw, 5.2rem)' }}
              >
                Senin çalışma planın.
              </h1>
            </div>

            <p className="text-base sm:text-xl font-medium text-slate-600 dark:text-slate-200 max-w-2xl mx-auto leading-relaxed">
              5, 6, 7 ve 8. sınıflar için akıllı ders programları, AI koçu Robi, optik form analizi ve oyunlaştırılmış çalışma odaları. Okuldaki konular, keşfedeceğin başarılara dönüşsün.
            </p>

            {/* CTA Group */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleDirectGoogleLogin}
                disabled={googleLoading}
                className="px-7.5 py-4 rounded-full soft-glass-card border hover:border-[#0D84FF] text-slate-900 dark:text-white text-sm font-extrabold inline-flex items-center gap-3 cursor-pointer shadow-xl transition-transform hover:scale-105 disabled:opacity-50"
              >
                <GoogleGLogo className="w-4 h-4 shrink-0" />
                <span>{googleLoading ? 'Bağlanıyor...' : 'Google ile Hemen Başla'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="px-7.5 py-4 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xl transition-transform hover:scale-105"
              >
                <span>okulGO’yu Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('register', 'teacher')}
                className="min-h-[44px] px-5 py-3.5 rounded-full soft-glass-sub border text-slate-700 dark:text-slate-200 hover:border-[#0D84FF] text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                Öğretmen Kaydı
              </button>
            </div>

            {googleError && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 dark:bg-[#2B121C] border border-rose-300 dark:border-rose-700 text-xs font-semibold text-rose-700 dark:text-rose-200 max-w-md mx-auto flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 dark:text-rose-400" />
                <span>{googleError}</span>
              </div>
            )}
          </div>

          {/* Gamified Island / Mascot Preview Banner */}
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 mt-14 sm:mt-20">
            <div className="relative rounded-[36px] soft-glass-card border p-6 sm:p-10 shadow-2xl overflow-hidden">

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                {/* Left info */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full soft-glass-sub border text-[11px] font-extrabold text-[#0D84FF] dark:text-sky-300">
                    <Sparkles className="w-3.5 h-3.5 text-[#0D84FF] dark:text-sky-400" />
                    <span>AKILLI HAFTALIK PLANLAYICI</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Maarif Modeline Tam Uyumlu Ders Programı
                  </h2>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ders programın artık karmaşık tablolardan ibaret değil. Sınıfına özel konu dağılımı, akıllı mola döngüleri, deneme takip panelleri ve tek tıkla yazıcı dostu PDF çıktılarıyla hedeflerine düzenli ilerle.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login', 'student')}
                      className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Hemen Başla</span>
                    </button>
                  </div>
                </div>

                {/* Right Interactive Media Preview */}
                <div className="lg:col-span-7 scroll-mt-24">
                  <div className="rounded-[28px] soft-glass-sub border p-4 sm:p-5 shadow-xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D84FF] text-white text-xs font-bold shadow-sm">
                        <Play className="w-3.5 h-3.5" />
                        <span>60 Sn Tanıtım</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-[#0D84FF] dark:text-sky-400" />
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">okulGO Tanıtım</span>
                      </div>
                    </div>

                    <div className="relative aspect-video w-full rounded-[20px] overflow-hidden bg-black border border-slate-200 dark:border-[#24324B]">
                      <video
                        src={INTRO_VIDEO_SRC}
                        controls
                        playsInline
                        preload="none"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 px-1 font-semibold">
                      <span>Robi AI, Kupi &amp; Kurbi Eşliğinde Sınav Provası</span>
                      <a
                        href={YOUTUBE_CHANNEL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0D84FF] dark:text-sky-400 hover:underline inline-flex items-center gap-1"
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
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400">
              GÜÇLÜ ÖZELLİKLER
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              Ortaokulda Başarının Tüm Anahtarları Tek Yerde
            </h2>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Müfredata tam uyumlu araçlarla ders çalışmak artık eğlenceli ve zahmetsiz.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-[30px] soft-glass-card border p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-[#0D84FF] transition-colors">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-[#182B49] text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#294775] flex items-center justify-center font-black">
                  01
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Robi AI Program Kurucu</h3>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-200 leading-relaxed">
                  Sınıfına, yazılı haftalarına ve zorlandığın derslere göre haftalık programını yapay zeka ile saniyeler içinde oluştur ve yazıcı dostu PDF olarak indir.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/70 dark:border-[#24324B] flex items-center justify-between text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                <span>Otomatik Takvim</span>
                <Calendar className="w-4 h-4" />
              </div>
            </div>

            <div className="rounded-[30px] soft-glass-card border p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-violet-500 transition-colors">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-[#231C3A] text-violet-600 dark:text-violet-300 border border-violet-200 dark:border-[#3F3166] flex items-center justify-center font-black">
                  02
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Kitap &amp; Optik AI Analiz</h3>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-200 leading-relaxed">
                  Deneme sınavı optik formlarının fotoğrafını yükle; doğru/yanlış analizini, netlerini ve eksik konu raporunu anında çıkar.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/70 dark:border-[#24324B] flex items-center justify-between text-xs font-bold text-violet-600 dark:text-violet-300">
                <span>Anlık Net Raporu</span>
                <ScanLine className="w-4 h-4" />
              </div>
            </div>

            <div className="rounded-[30px] soft-glass-card border p-7 sm:p-8 flex flex-col justify-between gap-6 hover:border-amber-500 transition-colors">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-[#2B2010] text-amber-600 dark:text-amber-300 border border-amber-200 dark:border-[#5C431C] flex items-center justify-center font-black">
                  03
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Ligler &amp; Ödüller</h3>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-200 leading-relaxed">
                  Pomodoro, oyunlar ve testlerle puan topla. Bronz, Altın, Elmas ve Obsidyen liglerinde yarışarak ay birincisi ol, Pro üyelik kazan.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200/70 dark:border-[#24324B] flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-300">
                <span>Obsidyen Zirvesi</span>
                <Trophy className="w-4 h-4" />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: GRADE LEVELS */}
        <section id="mufredat" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400">
              SINIF SEVİYELERİ
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              5, 6, 7 ve 8. Sınıf Tam Müfredat Kapsamı
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GRADE_OVERVIEW.map((item) => (
              <div
                key={item.grade}
                className="rounded-[28px] soft-glass-card border p-6 flex flex-col justify-between gap-5 hover:border-[#0D84FF] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-black text-slate-900 dark:text-white">{item.grade}</span>
                    <GraduationCap className="w-5 h-5 text-[#0D84FF] dark:text-sky-400" />
                  </div>
                  <p className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">{item.focus}</p>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-200 leading-relaxed">
                  {item.subjects}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 hyper-glass border-t py-10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs text-slate-600 dark:text-slate-300 font-medium">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-slate-900 dark:text-white">© 2026 okulGO AI</span>
            <span>·</span>
            <span>Türkiye Yüzyılı Maarif Modeli Platformu</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'student')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Kayıt Ol
            </button>
            <button
              type="button"
              onClick={onOpenUltra}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Super okulGO
            </button>
            <a
              href="/gizlilik.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#0D84FF] dark:text-sky-300 hover:underline cursor-pointer"
            >
              Gizlilik Politikası
            </a>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-rose-600 dark:text-rose-300 hover:underline inline-flex items-center gap-1 font-bold"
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
