import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Search,
  X,
  ArrowUpRight,
  Moon,
  Sun,
  Flame,
  ShieldCheck,
  LayoutGrid,
  MessageSquareHeart,
  LogOut,
} from 'lucide-react';
import { User, MEB_GRADES_DATA } from '../types';
import { AppTab } from './HomePage';
import type { AccountSecurityTab } from './AccountSecurityModal';
import { MaarifGradeKey, normalizeGradeKey, getGamesForGrade } from '../data/maarifGamesRegistry';
import { RobiMascotIcon, RobiUserAvatar } from './RobiMascotIcon';
import { triggerOkulGoStreakShareModal } from './OkulGoStreakShareModal';

interface NavbarProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onChangeGrade?: (grade: MaarifGradeKey | 'Tüm Sınıflar') => Promise<boolean> | void;
  changingGrade?: boolean;
  hasSchedule: boolean;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenRobiChat?: () => void;
  onSelectGame?: (gameId: string) => void;
  onOpenSubscription?: () => void;
  onOpenUltra?: () => void;
  onOpenDuel?: () => void;
  onOpenOtherPanel?: () => void;
  onOpenAccountSecurity?: (tab: AccountSecurityTab) => void;
  onOpenAvatarStudio?: () => void;
  onOpenProfile?: (userId: string) => void;
  streakCount?: number;
  streakActiveToday?: boolean;
  dmUnreadCount?: number;
}

interface QuickSearchResult {
  id: string;
  label: string;
  sublabel: string;
  tab: AppTab;
  gameId?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  user,
  onOpenAuth,
  onLogout,
  hasSchedule,
  isDarkMode,
  onToggleDarkMode,
  onOpenRobiChat,
  onSelectGame,
  onOpenUltra,
  onOpenDuel,
  onOpenOtherPanel,
  onOpenProfile,
  streakCount = 0,
  streakActiveToday = false,
  dmUnreadCount = 0,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentGradeKey = user ? normalizeGradeKey(user.grade) : null;

  const searchResults = useMemo<QuickSearchResult[]>(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const baseActions: QuickSearchResult[] = [
      { id: 'act-robi-files', label: 'Robi Files (Dosya Merkezi & 2027 Takvimi)', sublabel: 'Dosya yükle, PDF föyleri ve Robi 2027 Takvimi indir', tab: 'robiFiles' },
      { id: 'act-robi-live', label: 'Robi Live (Canlı Sesli Sohbet)', sublabel: 'Gemini Live tarzı sesli konuşma ve Robi sesi seçimi', tab: 'robi' },
      { id: 'act-robi', label: 'Robi Yapay Zekâ Asistanı', sublabel: '7/24 soru sor, konu özeti ve sınav taktiği al', tab: 'robi' },
      { id: 'act-social', label: 'Sosyal Tünel & Başarımlar', sublabel: 'Başarılarını paylaş, arkadaşlarını takip et', tab: 'social' },
      { id: 'act-dm', label: 'Direkt Mesajlar (DM)', sublabel: 'Küfürsüz canlı mesajlaşma & fotoğraf gönderimi', tab: 'dm' },
      { id: 'act-recap-2026', label: 'okulGO 2026 Recap (Özellikler & Yeni Üyeler)', sublabel: 'Yayındaki tüm özellikler ve canlı yeni üye sayacı', tab: 'recap' },
      { id: 'act-resource-lesson', label: 'Kaynaktan Ders Öğren (PDF & Not Analizi)', sublabel: 'PDF, fotoğraf veya not yükle; AI normal ders arayüzünde anlatsın', tab: 'resourceLesson' },
      { id: 'act-solver', label: 'Fotoğraflı Soru Çözücü (Sınıf Seviyesine Göre)', sublabel: 'Sorunun fotoğrafını yükle, sınıfına uygun adım adım çözüm al', tab: 'solver' },
      { id: 'act-mistakes', label: 'Hata Kutusu (Fotoğraflı & Robi Analizi)', sublabel: 'Çözemediğin soruyu fotoğrafla ekle, altında Robi Analizi ile öneri al', tab: 'mistakes' },
      { id: 'act-plans', label: 'Pro ve Plus Planları (Blog & Video)', sublabel: 'Tüm abonelik bilgileri, rehber ve ücretsiz kazanma yolları', tab: 'plans' },
      { id: 'act-trial-report', label: 'Deneme Raporu (AI Analiz, Tavsiye & Program)', sublabel: 'Deneme sonuçları, hissettiklerin ve isteklerinle kişisel rapor & program', tab: 'trialReport' },
      { id: 'act-optical', label: 'Kitap Cevap Anahtarı & AI Optik Analiz', sublabel: 'Optik formunu yükle, eksik konularını & PDF raporunu al', tab: 'optical' },
      { id: 'act-creator', label: 'Yeni Çalışma Programı Oluştur', sublabel: 'Haftalık Maarif Planlayıcı', tab: 'creator' },
      { id: 'act-games', label: 'Maarif Oyun, Test & Hata Kutusu', sublabel: currentGradeKey ? `${currentGradeKey} Konu Oyunları` : 'Kayıtlı öğrencilere özel', tab: 'games' },
      { id: 'act-duel', label: 'Arkadaşla Bilgi Düellosu', sublabel: '5-10 soruluk canlı sınıf düellosu & PDF rapor', tab: 'games' },
      { id: 'act-tracker', label: 'Günlük Soru Sayacı & Deneme Net Grafiği', sublabel: 'Ders ders soru girişi ve Optik AI net birleştirme', tab: 'tracker' },
      { id: 'act-exams', label: 'Yazılı Haftası Modu & Geri Sayım', sublabel: 'Okul yazılı tarihleri, otomatik tekrar & prova', tab: 'exams' },
      { id: 'act-flashcards', label: 'Çevirmeli Bilgi Kartları (Flashcard)', sublabel: 'İngilizce, Fen, İnkılap Biliyorum / Tekrar Et', tab: 'flashcards' },
      { id: 'act-notes', label: 'Robi Notes', sublabel: 'El yazısı düzeltme & Robi AI konu analizi', tab: 'notes' },
      { id: 'act-teacher', label: 'Öğretmen Merkezi (Ödev, Not & Dosya)', sublabel: 'Öğretmen paylaşımları ve öğretmen kaydı', tab: 'teacher' },
      { id: 'act-pomodoro', label: 'Pomodoro Odak Sayacı', sublabel: '25 dk odak + 5 dk mola + PDF rapor', tab: 'pomodoro' },
      { id: 'act-pomodoro-room', label: 'Ortak Pomodoro Odası', sublabel: 'Arkadaşlarınla canlı ortak çalışma sayacı & sohbet', tab: 'pomodoro' },
      { id: 'act-curriculum', label: 'Maarif Modeli Müfredat Konuları', sublabel: '5, 6, 7 ve 8. sınıf tüm temalar', tab: 'curriculum' },
      { id: 'act-view', label: 'Kayıtlı Programlarım', sublabel: hasSchedule ? 'Haftalık tabloyu aç' : 'Görünüme git', tab: 'view' },
      { id: 'act-leaderboard', label: 'Ligler (Bronz → Obsidyen)', sublabel: 'Bronz, Altın, Elmas, Obsidyen · 1. ol ve Pro kazan!', tab: 'leaderboard' },
      { id: 'act-admin', label: 'Dosyalar & Ders Programları', sublabel: 'PDF föyleri ve kaynaklar', tab: 'admin' },
      { id: 'act-beta', label: 'Beta Tester & Hata Bildir', sublabel: 'Beta kodu girişi, erken erişim ve hata bildirimi', tab: 'beta' },
      { id: 'act-faq', label: 'Sıkça Sorulan Sorular (SSS)', sublabel: 'Platform kullanımı, Ligler, Optik AI & üyelik yanıtları', tab: 'faq' },
      { id: 'act-about', label: 'Hakkımızda, Kurucular & Tasarımcılarımız', sublabel: 'okulGO nasıl geliştirildi? Çınar Çetin, Osman Efe Elmas & Muhammet Dağ', tab: 'about' },
    ];

    if (!q) return baseActions.slice(0, 5);

    const matched: QuickSearchResult[] = [];
    baseActions.forEach((item) => {
      if (
        item.label.toLocaleLowerCase('tr-TR').includes(q) ||
        item.sublabel.toLocaleLowerCase('tr-TR').includes(q)
      ) {
        matched.push(item);
      }
    });

    if (currentGradeKey) {
      const gradeGames = getGamesForGrade(currentGradeKey);
      for (const g of gradeGames) {
        if (
          g.gameTitle.toLocaleLowerCase('tr-TR').includes(q) ||
          g.topicName.toLocaleLowerCase('tr-TR').includes(q) ||
          g.subject.toLocaleLowerCase('tr-TR').includes(q)
        ) {
          matched.push({
            id: `game-${g.id}`,
            label: g.gameTitle,
            sublabel: `${g.subject} · ${g.topicName}`,
            tab: 'games',
            gameId: g.id,
          });
          if (matched.length >= 8) break;
        }
      }
    } else {
      const targetData = MEB_GRADES_DATA['7. Sınıf'];
      for (const subj of targetData.subjects) {
        for (const t of subj.keyTopics) {
          if (
            t.toLocaleLowerCase('tr-TR').includes(q) ||
            subj.name.toLocaleLowerCase('tr-TR').includes(q)
          ) {
            matched.push({
              id: `topic-${subj.name}-${t}`,
              label: t,
              sublabel: `${subj.name} · Maarif Müfredatı`,
              tab: 'curriculum',
            });
            if (matched.length >= 8) break;
          }
        }
      }
    }

    return matched.slice(0, 8);
  }, [searchQuery, currentGradeKey, hasSchedule]);

  const handlePickSearchResult = (item: QuickSearchResult) => {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    if (item.id === 'act-duel' && onOpenDuel) {
      onOpenDuel();
    } else if (item.gameId && onSelectGame) {
      onSelectGame(item.gameId);
    } else {
      setActiveTab(item.tab);
    }
  };

  const handleMobileNavigate = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileSearchOpen(false);
  };

  const isUltraActive = false;

  return (
    <header className="sticky top-2 sm:top-3 z-40 px-2.5 sm:px-5 pointer-events-none transition-all duration-200">
      <div className="pointer-events-auto max-w-[1400px] mx-auto rounded-full border hyper-glass px-2.5 sm:px-5 transition-colors duration-200">
        <div className="flex items-center justify-between gap-1 sm:gap-3 h-[56px] sm:h-[64px] w-full min-w-0">
          {/* Zone 1: Brand Lockup */}
          <div className="flex items-center gap-1 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => handleMobileNavigate('home')}
              className="flex items-center gap-2 sm:gap-2.5 text-left group focus:outline-none cursor-pointer pl-1 pr-2.5 sm:pr-3 py-1 rounded-full hover:bg-[#E5EDF8] dark:hover:bg-[#1E2E4A] transition-colors"
            >
              <RobiMascotIcon
                polyBackdrop
                className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="flex flex-col leading-none">
                <span className="okulgo-logo-font text-[18px] sm:text-[23px] tracking-[-0.03em] whitespace-nowrap text-[#101B2D] dark:text-[#E8EFFA]">
                  <span>okul</span>
                  <span className="text-[#0D84FF] dark:text-[#5EB2FF]">GO</span>
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Material 3 Expressive Tonal Search Bar */}
          <div ref={searchRef} className="relative flex-1 max-w-md lg:max-w-lg hidden md:block">
            <div
              className={`flex items-center gap-2.5 px-4 h-11 rounded-full border transition-colors ${
                searchFocused
                  ? 'bg-white dark:bg-[#272A33] border-[#0B57D0] dark:border-[#A8C7FA] ring-2 ring-[#0B57D0]/20'
                  : 'bg-[#EBF0F7] dark:bg-[#272A33] border-transparent hover:bg-[#E4EAF3] dark:hover:bg-[#32353E]'
              }`}
            >
              <Search className="w-4 h-4 shrink-0 text-[#0B57D0] dark:text-[#A8C7FA]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Ders, Maarif konusu, oyun..."
                aria-label="Platform içinde ara"
                className="w-full bg-transparent text-[13px] font-medium text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Aramayı temizle"
                  className="p-1 rounded-full cursor-pointer hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {onOpenRobiChat && (
                <button
                  type="button"
                  onClick={onOpenRobiChat}
                  title="Robi AI'a Sor"
                  className="px-3 py-1 rounded-full bg-[#5E5699] hover:bg-[#4A4280] dark:bg-[#C9BFFF] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Robi</span>
                </button>
              )}
            </div>

            {searchFocused && (
              <div className="absolute left-0 right-0 mt-2.5 rounded-3xl border ultra-solid-panel shadow-2xl py-2.5 z-50 overflow-hidden">
                <div className="px-4 py-1.5 text-[11px] font-bold flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>{searchQuery ? 'Hızlı Arama Sonuçları' : 'Hızlı Geçiş'}</span>
                  {currentGradeKey && (
                    <span className="text-[#0D84FF] dark:text-sky-400 font-bold">
                      {currentGradeKey}
                    </span>
                  )}
                </div>
                {searchResults.length > 0 ? (
                  <div className="max-h-72 overflow-y-auto px-2 space-y-1">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePickSearchResult(item)}
                        className="w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer hover:bg-sky-50 dark:hover:bg-[#1D2A42]"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate text-slate-900 dark:text-white">
                            {item.label}
                          </div>
                          <div className="text-[11px] font-medium truncate text-slate-500 dark:text-slate-400">
                            {item.sublabel}
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 shrink-0 text-[#0D84FF] dark:text-sky-400" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                    Eşleşen sonuç bulunamadı — istersen{' '}
                    {onOpenRobiChat ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          onOpenRobiChat();
                        }}
                        className="font-bold hover:underline cursor-pointer text-[#0D84FF] dark:text-sky-400"
                      >
                        Robi&apos;ye sorabilirsin.
                      </button>
                    ) : (
                      'farklı bir kelime dene.'
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zone 3: Quick Actions & Account */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
            {/* Mobile Search Button (< md) */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label="Platformda Ara"
              aria-expanded={mobileSearchOpen}
              className={`md:hidden w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                mobileSearchOpen
                  ? 'bg-[#0D84FF] text-white border border-[#0D84FF]'
                  : 'soft-glass-sub text-slate-700 dark:text-slate-200'
              }`}
            >
              {mobileSearchOpen ? <X className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
            </button>

            {/* Günlük Seri Compact Indicator — opens Streak Modal in place */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchFocused(false);
                triggerOkulGoStreakShareModal({
                  streakCount: Math.max(0, streakCount),
                  isNewCheckIn: false,
                });
              }}
              title={streakActiveToday ? `Bugün tamamlandı · ${streakCount} günlük okulGO Streak kartını aç` : `okulGO Streak: ${streakCount} Gün — kartı aç`}
              aria-label={`okulGO Streak ${streakCount} gün`}
              className={`h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-extrabold cursor-pointer transition-all tabular-nums shrink-0 m3e-pill-action ${
                streakActiveToday
                  ? 'bg-[#FFDEAA] hover:bg-[#F7CE8C] dark:bg-[#5E4200] dark:hover:bg-[#725104] text-[#281800] dark:text-[#FFDEAA]'
                  : 'bg-[#EBF0F7] dark:bg-[#272A33] hover:bg-[#DDE3EE] dark:hover:bg-[#32353E] text-[#191C22] dark:text-[#E1E2EA]'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${streakActiveToday ? 'fill-[#7D5700] text-[#7D5700] dark:fill-[#F4BF50] dark:text-[#F4BF50]' : 'text-[#7D5700] dark:text-[#F4BF50]'}`} />
              <span>{streakCount}</span>
              <span className="hidden sm:inline">Gün</span>
            </button>

            {/* Top-Bar DM Button with Live Unread Badge */}
            {user && (
              <div className="relative hidden sm:inline-flex shrink-0">
                <button
                  type="button"
                  onClick={() => handleMobileNavigate('dm')}
                  aria-label="Direkt Mesajlar (DM)"
                  title="Direkt Mesajlar (DM)"
                  className={`inline-flex items-center justify-center w-9 h-9 m3-poly cursor-pointer transition-colors shrink-0 ${
                    activeTab === 'dm'
                      ? 'bg-[#5E5699] text-white dark:bg-[#C9BFFF] dark:text-[#2F2767]'
                      : 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF] hover:bg-[#D5CBFF] dark:hover:bg-[#554C96]'
                  }`}
                >
                  <MessageSquareHeart className="w-4 h-4" />
                </button>
                {dmUnreadCount > 0 && (
                  <span className="pointer-events-none absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#BA1A1A] text-white text-[9px] font-extrabold flex items-center justify-center border-2 border-white dark:border-[#1C2028] tabular-nums">
                    {dmUnreadCount > 99 ? '99+' : dmUnreadCount}
                  </span>
                )}
              </div>
            )}

            {/* Top-Bar "Diğer" Panel Button */}
            {onOpenOtherPanel && (
              <>
                <button
                  type="button"
                  onClick={onOpenOtherPanel}
                  aria-label="Diğer Araçlar Panelini Aç"
                  title="Diğer (Tüm Araçlar & Özellikler)"
                  className="sm:hidden inline-flex items-center justify-center w-9 h-9 m3-poly-12 cursor-pointer transition-colors shrink-0 bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenOtherPanel}
                  aria-label="Diğer Araçlar Panelini Aç"
                  title="Diğer (Tüm Araçlar & Özellikler)"
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 pl-1.5 pr-3.5 h-9 rounded-full text-xs font-extrabold cursor-pointer transition-colors shrink-0 bg-[#E5DEFF] dark:bg-[#463E7F] hover:bg-[#D5CBFF] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF] group"
                >
                  <span className="w-7 h-7 m3-poly-12 bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </span>
                  <span>Diğer</span>
                </button>
              </>
            )}

            {/* Direct Light / Dark Mode Toggle (always in dropdown/mobile drawer too) */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={isDarkMode ? 'Açık Moda Geç' : 'Koyu Moda Geç'}
              title={isDarkMode ? 'Açık Moda Geç' : 'Koyu Moda Geç'}
              className="hidden sm:inline-flex w-9 h-9 m3-poly-12 items-center justify-center cursor-pointer transition-colors shrink-0 bg-[#E5EDF8] dark:bg-[#1E2E4A] hover:bg-[#D3E7FF] dark:hover:bg-[#0C4388] text-slate-700 dark:text-amber-300"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#0D84FF]" />
              )}
            </button>

            {/* Program Kur Primary M3 Button */}
            <button
              type="button"
              onClick={() => setActiveTab('creator')}
              className={`hidden sm:inline-flex px-4 h-10 text-xs font-extrabold items-center gap-1.5 cursor-pointer m3e-fab-square whitespace-nowrap shrink-0 ${
                activeTab === 'creator'
                  ? 'bg-[#0842A0] dark:bg-[#C2D9FF] text-white dark:text-[#062E6F] !rounded-full'
                  : 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Program Kur</span>
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(user.id)}
                  title="Tam Ekran Profilimi Aç"
                  aria-label="Profilim"
                  className="flex items-center gap-1.5 sm:gap-2 p-0.5 sm:pl-1.5 sm:pr-3.5 sm:py-1 rounded-full soft-glass-sub border hover:border-[#0D84FF]/60 transition-colors cursor-pointer shadow-xs shrink-0"
                >
                  <div className="relative shrink-0">
                    <RobiUserAvatar
                      user={user}
                      sizeClass="w-7 h-7 sm:w-8 sm:h-8 rounded-xl"
                    />
                    {user.emailVerified === false && (
                      <span
                        title="E-posta doğrulaması bekleniyor"
                        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-white dark:border-[#151F32]"
                      />
                    )}
                  </div>
                  <div className="hidden sm:flex flex-col text-left leading-tight max-w-[154px]">
                    <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                      {user.username ? `@${user.username}` : user.name.split(' ')[0]}
                    </span>
                    <span
                      className={`text-[10px] font-semibold whitespace-nowrap truncate ${
                        user.role === 'teacher'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {user.role === 'admin'
                        ? `Super okulGO - ${user.grade}`
                        : user.role === 'teacher'
                        ? `Öğrt - ${user.branch || user.grade}`
                        : `${user.grade}${user.section ? ` - ${user.section.replace(' Şubesi', '')}` : ''}`}
                    </span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#0D84FF] shrink-0 hidden sm:block" />
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Çıkış Yap"
                  aria-label="Çıkış Yap"
                  className="hidden sm:inline-flex p-2 rounded-full soft-glass-sub hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-full h-8 sm:h-9 px-2.5 sm:px-4 text-[11px] sm:text-xs font-bold text-white transition-colors flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer bg-[#0D84FF] hover:bg-[#006EE6] shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                <span className="sm:hidden">Giriş</span>
                <span className="hidden sm:inline">okulGO Plus&apos;lı Ol!</span>
              </button>
            )}

            {/* Top-Right Super okulGO Compact Shield Button */}
            {onOpenUltra && (
              <button
                type="button"
                onClick={onOpenUltra}
                title={user?.role === 'admin' ? 'Super okulGO Aktif' : 'Super okulGO Girişi / Yetki Aç'}
                aria-label="Super okulGO"
                className={`hidden sm:inline-flex rounded-full w-9 h-9 items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  user?.role === 'admin' || isUltraActive
                    ? 'bg-[#0D84FF] hover:bg-[#006EE6] text-white border border-[#0D84FF] shadow-md'
                    : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Panel (< md) */}
      {mobileSearchOpen && (
        <div className="md:hidden pointer-events-auto max-w-[1400px] mx-auto mt-2 rounded-[28px] border px-3.5 py-3 space-y-2.5 ultra-solid-panel shadow-2xl">
          <div className="flex items-center gap-2 px-3.5 h-10 rounded-full soft-glass-sub">
            <Search className="w-4 h-4 text-[#0D84FF] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ders, Maarif konusu, oyun veya not ara..."
              className="w-full bg-transparent text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Temizle"
                className="p-1 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-[#26354E]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="px-3 py-1.5 rounded-full soft-glass-sub text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isDarkMode ? (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#0D84FF]" />
                )}
                <span>{isDarkMode ? 'Açık Mod' : 'Koyu Mod'}</span>
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1.5">
            {searchResults.length > 0 ? (
              searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePickSearchResult(item)}
                  className="w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-2 soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.label}
                    </div>
                    <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {item.sublabel}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#0D84FF] shrink-0" />
                </button>
              ))
            ) : (
              <div className="py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                Sonuç bulunamadı.
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
