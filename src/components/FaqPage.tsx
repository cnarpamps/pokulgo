import React, { useMemo, useState } from 'react';
import {
  HelpCircle,
  Search,
  X,
  ChevronDown,
  ArrowRight,
  Bot,
  FlaskConical,
  Home,
} from 'lucide-react';
import type { AppTab } from './HomePage';

interface FaqPageProps {
  onNavigate: (tab: AppTab) => void;
  onOpenRobiChat?: () => void;
}

type FaqCategoryId =
  | 'all'
  | 'program'
  | 'games'
  | 'exams'
  | 'plans'
  | 'account';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  categoryLabel: string;
  question: string;
  answer: string;
  actionLabel?: string;
  actionTab?: AppTab;
}

const FAQ_CATEGORIES: Array<{ id: FaqCategoryId; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'program', label: 'Program & Çalışma' },
  { id: 'games', label: 'Video, Oyun & Ligler' },
  { id: 'exams', label: 'Optik AI & Sınavlar' },
  { id: 'plans', label: 'Üyelik & Planlar' },
  { id: 'account', label: 'Öğretmen & Hesap' },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-what-is',
    category: 'program',
    categoryLabel: 'Program & Çalışma',
    question: 'okulGO nedir ve hangi sınıf düzeylerine uygundur?',
    answer:
      'okulGO; Türkiye Yüzyılı Maarif Modeli ile uyumlu olarak 5, 6, 7 ve 8. sınıf (LGS) öğrencileri için geliştirilmiş akıllı ders çalışma platformudur. Haftalık çalışma programı oluşturma, etkileşimli konu oyunları, Optik AI analizi, Pomodoro odası ve soru takibi araçlarını tek bir yerde sunar.',
    actionLabel: 'Maarif Konularını İncele',
    actionTab: 'curriculum',
  },
  {
    id: 'faq-schedule-create',
    category: 'program',
    categoryLabel: 'Program & Çalışma',
    question: 'Yapay zekâ destekli çalışma programımı nasıl oluşturabilirim?',
    answer:
      'Sol menüdeki Program Kur butonundan sınıfını, hedeflerini ve günlük çalışma süreni seçebilir ya da okul ders programının fotoğrafını yükleyebilirsin. Sistem saniyeler içinde sınıf düzeyine göre 7 günlük dengeli bir çalışma planı hazırlar ve tek tıkla PDF olarak indirmeni sağlar.',
    actionLabel: 'Program Oluştur',
    actionTab: 'creator',
  },
  {
    id: 'faq-pomodoro-room',
    category: 'program',
    categoryLabel: 'Program & Çalışma',
    question: 'Pomodoro Odak Sayacı ve Ortak Pomodoro Odası nasıl çalışır?',
    answer:
      'Pomodoro bölümünde 25 dakika odak ve 5 dakika mola döngüsüyle çalışabilir, 5 doğal ses ve 5 ritimli müzik arasından arka plan sesi seçebilirsin. Ortak Pomodoro Odası sekmesinden ise oda kodu oluşturup arkadaşlarınla aynı anda canlı sayaç başlatabilir ve çalışma sonunda PDF odak raporu alabilirsin.',
    actionLabel: 'Pomodoro Ekranına Git',
    actionTab: 'pomodoro',
  },
  {
    id: 'faq-notes',
    category: 'program',
    categoryLabel: 'Program & Çalışma',
    question: 'Not Defterim bölümünde neler tutabilirim?',
    answer:
      'Not Defterim; derslere göre özetler, formüller, hatırlatma kontrol listeleri ve yanlış yaptığın sorulara ait kısa açıklamaları düzenli biçimde kaydetmen için tasarlanmıştır. Yazılı haftası öncesinde notlarını hızlıca gözden geçirebilirsin.',
    actionLabel: 'Not Defterini Aç',
    actionTab: 'notes',
  },
  {
    id: 'faq-games-tests',
    category: 'games',
    categoryLabel: 'Video, Oyun & Ligler',
    question: 'Her konuda oyun var mı? Bilgi Düellosu ve Hata Kutusu ne işe yarar?',
    answer:
      'Evet, tüm sınıflarda her Maarif konusu için 3 farklı etkileşimli konu oyunu ve test modu bulunur. Ayrıca arkadaşlarınla 5–10 soruluk canlı Bilgi Düellosu yapabilir, testlerde yanlış yaptığın soruları otomatik olarak Hata Kutusu bölümünde biriktirip yeniden çözerek pekiştirebilirsin.',
    actionLabel: 'Oyun & Test Merkezini Aç',
    actionTab: 'games',
  },
  {
    id: 'faq-leagues',
    category: 'games',
    categoryLabel: 'Video, Oyun & Ligler',
    question: 'Ligler (Bronz → Obsidyen) sistemi nasıl işler, Pro ödülü nasıl kazanılır?',
    answer:
      'Düzenli çalışma, oyun, test ve odak etkinliklerinden puan kazandıkça Bronz, Altın, Elmas ve Obsidyen Liglerine yükselirsin. Sıralamada zirveye çıkıp dönem birincisi olan öğrenciler ücretsiz Pro üyelik ödülü kazanabilir.',
    actionLabel: 'Ligleri Görüntüle',
    actionTab: 'leaderboard',
  },
  {
    id: 'faq-optical-ai',
    category: 'exams',
    categoryLabel: 'Optik AI & Sınavlar',
    question: 'Optik AI Analiz nedir ve nasıl kullanılır?',
    answer:
      'Çözdüğün test veya denemelerin 2×15 ya da 20 soruluk optik formunu indirip doldurduktan sonra fotoğrafını Optik AI Analiz ekranına yükleyebilirsin. Yapay zekâ cevap anahtarıyla karşılaştırma yapar, doğru-yanlış-net sonucunu çıkarır ve eksik konularını içeren PDF analiz raporu oluşturur.',
    actionLabel: 'Optik AI Analize Git',
    actionTab: 'optical',
  },
  {
    id: 'faq-tracker-exams',
    category: 'exams',
    categoryLabel: 'Optik AI & Sınavlar',
    question: 'Soru & Net Takibi ile Yazılı Haftası Modu arasındaki fark nedir?',
    answer:
      'Soru & Net Takibi günlük çözdüğün soru sayılarını ders bazında kaydedip deneme net grafiğini görmeni sağlar. Yazılı Haftası Modu ise okul sınav tarihlerine göre geri sayım tutar, yaklaşan yazılılar için otomatik tekrar ve prova planı oluşturur.',
    actionLabel: 'Soru & Net Takibini Aç',
    actionTab: 'tracker',
  },
  {
    id: 'faq-plans',
    category: 'plans',
    categoryLabel: 'Üyelik & Planlar',
    question: 'okulGO ücretsiz mi? Plus, Pro ve Super okulGO paketleri ne sunuyor?',
    answer:
      'okulGO’daki temel çalışma programı, Maarif müfredat rehberi, konu oyunları, not defteri ve Pomodoro özelliklerini ücretsiz kullanabilirsin. Plus, Pro ve Super okulGO paketleri ise daha yüksek yapay zekâ kullanım limitleri, gelişmiş Optik AI raporları ve öğretmen/yönetim araçları sunar; ayrıca Ligler üzerinden ücretsiz Pro kazanma fırsatı da vardır.',
    actionLabel: 'Plus & Pro Planlarını İncele',
    actionTab: 'plans',
  },
  {
    id: 'faq-teacher',
    category: 'account',
    categoryLabel: 'Öğretmen & Hesap',
    question: 'Öğretmen Merkezi kimler içindir ve nasıl kullanılır?',
    answer:
      'Öğretmen Merkezi üzerinden öğretmenler hesap oluşturup sınıfları için ödev, ders notu ve PDF föy paylaşabilir. Öğrenciler ise kendilerine tanımlanan öğretmen ödevlerini ve ders eklerini tek ekrandan görüntüleyip tamamlayabilir.',
    actionLabel: 'Öğretmen Merkezine Git',
    actionTab: 'teacher',
  },
  {
    id: 'faq-theme',
    category: 'account',
    categoryLabel: 'Öğretmen & Hesap',
    question: 'Koyu Mod ve Açık Mod nereden değiştirilir?',
    answer:
      'okulGO varsayılan olarak göz yormayan Koyu Modda açılır. Üst çubuğun sağ tarafındaki Güneş/Ay simgesiyle veya profil menüsünden Açık ve Koyu tema arasında tek tıkla geçiş yapabilirsin; seçimin tarayıcında otomatik hatırlanır.',
  },
  {
    id: 'faq-beta',
    category: 'account',
    categoryLabel: 'Öğretmen & Hesap',
    question: 'Beta Tester özelliği nedir, hata veya öneri nasıl iletilir?',
    answer:
      'Beta Tester ekranı, yeni geliştirilen özellikleri erken erişim koduyla test etmeni ve platformda karşılaştığın hataları veya yeni özellik önerilerini doğrudan geliştirici ekibe iletmeni sağlar.',
    actionLabel: 'Beta Tester Ekranını Aç',
    actionTab: 'beta',
  },
  {
    id: 'faq-security',
    category: 'account',
    categoryLabel: 'Öğretmen & Hesap',
    question: 'Hesap bilgilerim ve kayıtlı çalışma programlarım güvende mi?',
    answer:
      'Evet. Hesap şifrelerin bcrypt ile şifrelenerek korunur, sınıf seçimin ve kayıtlı çalışma programların hesabınla güvenli biçimde eşleştirilir. İstediğin zaman kayıtlı programlarını görüntüleyebilir veya silebilirsin.',
  },
];

export const FaqPage: React.FC<FaqPageProps> = ({ onNavigate, onOpenRobiChat }) => {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<string[]>(['faq-what-is']);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLocaleLowerCase('tr-TR').includes(q) ||
        item.answer.toLocaleLowerCase('tr-TR').includes(q) ||
        item.categoryLabel.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allFilteredOpen =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openIds.includes(item.id));

  const handleToggleAll = () => {
    if (allFilteredOpen) {
      const filteredSet = new Set(filteredFaqs.map((i) => i.id));
      setOpenIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...openIds, ...filteredFaqs.map((i) => i.id)]);
      setOpenIds(Array.from(merged));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-6">
      {/* Header & Search */}
      <section className="soft-glass-card rounded-[30px] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="font-bold text-[#0D84FF] dark:text-sky-400 inline-flex items-center gap-1.5 uppercase tracking-wider">
              <HelpCircle className="w-4 h-4" />
              <span>Sıkça Sorulan Sorular (SSS)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>okulGO Yardım Merkezi</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{FAQ_ITEMS.length} Soru</span>
          </div>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="hyper-title text-2xl sm:text-[34px] text-slate-900 dark:text-white tracking-tight leading-tight">
            okulGO Hakkında Merak Edilenler
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
            Çalışma programları, konu oyunları, Ligler, Optik AI analizi ve üyelik
            seçenekleriyle ilgili tüm yanıtları burada bulabilirsin.
          </p>
        </div>

        {/* Live Search Box */}
        <div className="relative max-w-2xl">
          <div className="flex items-center gap-2.5 px-4 h-12 rounded-full soft-glass-sub focus-within:border-[#0D84FF] transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Soru veya konu ara... (örn: Optik AI, Ligler, Pomodoro, PDF)"
              aria-label="SSS içinde ara"
              className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Aramayı temizle"
                className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-400 cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {FAQ_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-all ${
                  isActive
                    ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-sm'
                    : 'soft-glass-sub text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#26354E] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Accordion Toolbar & Questions */}
      <section aria-label="Soru Listesi" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            {filteredFaqs.length} soru gösteriliyor
          </span>
          {filteredFaqs.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="px-3 py-1 rounded-full soft-glass-sub text-xs font-bold text-[#0D84FF] dark:text-sky-400 hover:bg-slate-200 dark:hover:bg-[#26354E] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {allFilteredOpen ? 'Tümünü Kapat' : 'Tümünü Aç'}
            </button>
          )}
        </div>

        {filteredFaqs.length > 0 ? (
          <div className="space-y-3">
            {filteredFaqs.map((item) => {
              const isOpen = openIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className={`soft-glass-card rounded-[26px] transition-all ${
                    isOpen
                      ? 'border-[#0D84FF] dark:border-sky-400 shadow-md'
                      : 'hover:border-slate-300 dark:hover:border-[#3A527A]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleItem(item.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider block">
                        {item.categoryLabel}
                      </span>
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {item.question}
                      </h2>
                    </div>
                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-transform ${
                        isOpen
                          ? 'bg-[#0D84FF] border-[#0D84FF] text-white rotate-180'
                          : 'soft-glass-sub text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 border-t border-slate-200 dark:border-[#26354E] space-y-3">
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed pt-2">
                        {item.answer}
                      </p>
                      {item.actionTab && item.actionLabel && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onNavigate(item.actionTab!)}
                            className="px-4 py-2 rounded-full bg-sky-100 dark:bg-[#1D2A42] hover:bg-[#0D84FF] hover:text-white text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="soft-glass-card rounded-[30px] p-8 text-center space-y-3">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Aradığın ifadeyle eşleşen soru bulunamadı.
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Farklı anahtar kelimeler deneyebilir veya doğrudan Robi AI asistanına sorabilirsin.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-full soft-glass-sub text-slate-800 dark:text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-slate-200 dark:hover:bg-[#26354E] transition-colors"
              >
                Filtreyi Sıfırla
              </button>
              {onOpenRobiChat && (
                <button
                  type="button"
                  onClick={onOpenRobiChat}
                  className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Robi&apos;ye Sor</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Support Bar */}
      <section className="soft-glass-card rounded-[28px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            Aklında Başka Bir Soru mu Var?
          </h3>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Anlık ders soruları için Robi&apos;ye yazabilir ya da hata ve önerilerini Beta Tester ekranından iletebilirsin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenRobiChat && (
            <button
              type="button"
              onClick={onOpenRobiChat}
              className="px-4 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
            >
              <Bot className="w-4 h-4" />
              <span>Robi AI&apos;a Sor</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('beta')}
            className="px-4 py-2.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <FlaskConical className="w-4 h-4 text-violet-500" />
            <span>Hata &amp; Öneri Bildir</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
          >
            <Home className="w-4 h-4" />
            <span>Ana Sayfa</span>
          </button>
        </div>
      </section>
    </div>
  );
};
