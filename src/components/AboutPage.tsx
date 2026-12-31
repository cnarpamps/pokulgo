import React from 'react';
import {
  BookOpen,
  Cpu,
  Gamepad2,
  Layers,
  ArrowRight,
  Compass,
  ScanLine,
  Calendar,
  HelpCircle,
} from 'lucide-react';
import { AppTab } from './HomePage';

interface AboutPageProps {
  onNavigate: (tab: AppTab) => void;
}

const DEVELOPMENT_STAGES = [
  {
    step: '01',
    title: 'Maarif Modeli İhtiyaç Analizi ve Müfredat Yapısı',
    description:
      'Türkiye Yüzyılı Maarif Modeli kapsamında 5, 6, 7 ve 8. sınıf (LGS) dersleri, öğrenme alanları ve tema başlıkları tek tek sınıflandırıldı. Her öğrencinin yalnızca kendi sınıf düzeyine odaklanabileceği temiz bir çalışma omurgası kuruldu.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Yapay Zekâ Planlayıcı, Robi Asistanı ve Optik Analiz',
    description:
      'Öğrencilerin yazılı veya fotoğraflı okul ders programlarını saniyeler içinde haftalık çalışma planına dönüştüren yapay zekâ motoru geliştirildi. Ardından soru çözenlere destek olan Robi ve kitap cevap anahtarıyla eşleşip eksik konu PDF raporu üreten Optik AI eklendi.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Oyunlaştırma, Pomodoro, okulGO Streak ve Hata Kutusu',
    description:
      'Düzenli çalışma alışkanlığını kalıcı hale getirmek için Pomodoro odak sayacı, konuya özel eğitici oyunlar, yanlış soruları tekrar ettiren Hata Kutusu, Bronz–Obsidyen Ligler sistemi ve kesintisiz çalışmayı teşvik eden okulGO Streak sistemi entegre edildi.',
    icon: Gamepad2,
  },
  {
    step: '04',
    title: 'Hızlı, Sade ve Çift Temalı Arayüz Mimarisi',
    description:
      'Hem masaüstünde hem mobilde dikkat dağıtmayan, açık ve koyu tema seçenekleriyle göz yormayan, tek tıkla PDF çıktı verebilen modern bir öğrenci çalışma alanı olarak tasarlanıp geliştirildi.',
    icon: Layers,
  },
];

const DESIGNERS = [
  {
    initials: 'ÇÇ',
    name: 'Çınar Çetin',
    role: 'Eğitim Teknolojisi Tasarımcısı',
    summary:
      'okulGO’nun eğitsel kurgusunu, Türkiye Yüzyılı Maarif Modeli ders akışlarını, Optik AI analiz yapısını ve öğrencilerin günlük çalışma deneyimini uçtan uca tasarladı.',
    focus: 'Eğitim Kurgusu · Ürün Mimarisi · Öğrenci Deneyimi',
    accentBg: 'bg-[#0D84FF]',
  },
  {
    initials: 'OE',
    name: 'Osman Efe Elmas',
    role: 'Fikir Tasarımcısı',
    summary:
      'okulGO’nun temel fikir kıvılcımlarını, öğrenci motivasyonunu artıran yenilikçi modülleri, bilgi düellosu kurgusunu ve yaratıcı ürün fikirlerini ortaya koydu.',
    focus: 'Fikir Üretimi · Yaratıcı Kurgu · Yenilikçi Özellikler',
    accentBg: 'bg-[#0B57D0]',
  },
  {
    initials: 'MD',
    name: 'Muhammet Dağ',
    role: 'Yardımcı Tasarımcı',
    summary:
      'Platformdaki kart düzenlerinin, renk dengesinin, öğrenci ekranlarının görsel uyumunun ve arayüz bileşenlerinin sadeleştirilerek anlaşılır hale getirilmesine katkı sağladı.',
    focus: 'Arayüz Düzeni · Görsel Uyum · Bileşen Desteği',
    accentBg: 'bg-sky-500',
  },
  {
    initials: 'HT',
    name: 'Hamza Toygun Toy',
    role: 'Geliştirici',
    summary:
      'okulGO’nun geliştirme sürecine, özellik iyileştirmelerine ve öğrenci deneyimini güçlendiren yazılım çalışmalarına katkı sağladı.',
    focus: 'Geliştirme · Özellik İyileştirme · Yazılım Desteği',
    accentBg: 'bg-emerald-600',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Intro Hero */}
      <section className="soft-glass-card rounded-[30px] p-6 sm:p-9 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5A6D88] dark:text-[#9FB0CC]">
          <span className="font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider">Hakkımızda</span>
          <span aria-hidden="true">·</span>
          <span>okulGO Eğitim Platformu</span>
          <span aria-hidden="true">·</span>
          <span>5–8. Sınıf &amp; LGS</span>
        </div>

        <h1 className="hyper-title text-2xl sm:text-4xl text-[#0D1B2A] dark:text-white tracking-tight leading-tight max-w-3xl">
          Öğrencilerin Düzenli Çalışması İçin Tasarlanan okulGO Nasıl Geliştirildi?
        </h1>

        <p className="text-sm sm:text-base text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed max-w-3xl">
          okulGO; ortaokul öğrencilerinin ders programı hazırlama, günlük tekrar yapma, odaklanma
          sürelerini yönetme ve deneme sınavlarındaki eksik konularını belirleme ihtiyaçlarını tek
          bir çatı altında çözmek amacıyla sıfırdan geliştirildi. Amacımız karmaşık menüler yerine
          öğrencinin her gün severek açacağı, ne çalışacağını net şekilde görebileceği akıllı bir
          yol arkadaşı sunmaktı.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('creator')}
            className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-none"
          >
            <Calendar className="w-4 h-4" />
            <span>Program Oluştur</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('optical')}
            className="px-6 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-[#16263D] dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ScanLine className="w-4 h-4 text-[#0D84FF] dark:text-sky-400" />
            <span>Optik AI Analizi Gör</span>
          </button>
        </div>
      </section>

      {/* How We Developed It */}
      <section aria-label="Nasıl Geliştirdik" className="space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider">
            <Compass className="w-4 h-4" />
            <span>Geliştirme Sürecimiz</span>
          </div>
          <h2 className="hyper-title text-2xl sm:text-[28px] text-[#0D1B2A] dark:text-white tracking-tight">
            Adım Adım okulGO&apos;yu Nasıl Geliştirdik?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {DEVELOPMENT_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <article
                key={stage.step}
                className="soft-glass-card rounded-[28px] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-xs font-bold text-[#0D84FF] dark:text-sky-300 uppercase tracking-wider tabular-nums">
                      {stage.step}. Aşama
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0D1B2A] dark:text-white leading-snug">
                    {stage.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed">
                    {stage.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Founders & Designers Section */}
      <section aria-label="Kurucularımız ve Tasarımcılarımız" className="space-y-5">
        <div className="space-y-1">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
            Kurucularımız &amp; Tasarım Ekibi
          </span>
          <h2 className="hyper-title text-2xl sm:text-[28px] text-[#0D1B2A] dark:text-white tracking-tight">
            Kurucularımız &amp; Tasarımcılarımız
          </h2>
          <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] font-medium max-w-2xl">
            okulGO&apos;nun fikir temellerini, eğitim vizyonunu, öğrenci odaklı araçlarını ve görsel arayüzünü şekillendiren ekip.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {DESIGNERS.map((designer) => (
            <div
              key={designer.name}
              className="soft-glass-card rounded-[28px] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-14 h-14 rounded-2xl ${designer.accentBg} text-white flex items-center justify-center text-lg font-extrabold shrink-0 shadow-sm`}
                  >
                    {designer.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#0D1B2A] dark:text-white leading-snug">
                      {designer.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-[#0D84FF] dark:text-sky-400">
                      {designer.role}
                    </p>
                    <p className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC] mt-0.5">
                      Developer
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed">
                  {designer.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-[#C4D1E6] dark:border-[#26354E] flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC]">
                <span>{designer.focus}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="soft-glass-card rounded-[28px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white">
            Hemen Çalışmaya Başlamaya Hazır mısın?
          </h3>
          <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
            Ana sayfaya dönüp günlük serini başlatabilir veya haftalık Maarif çalışma programını kurabilirsin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="px-5 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-[#0D84FF] dark:text-sky-300 text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Sıkça Sorulan Sorular (SSS)</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer transition-colors shadow-none"
          >
            <span>Ana Sayfaya Dön</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
