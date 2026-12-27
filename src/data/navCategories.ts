import React from 'react';
import {
  Calendar,
  BookOpen,
  Gamepad2,
  NotebookPen,
  FolderOpen,
  Clock,
  Trophy,
  Crown,
  ScanLine,
  Info,
  Target,
  CalendarClock,
  Layers,
  BookOpenCheck,
  Rocket,
  FlaskConical,
  HelpCircle,
  Camera,
  FileUp,
  ClipboardList,
  Sparkles,
  MessageSquareHeart,
  Users,
  AlertCircle,
  Bot,
} from 'lucide-react';
import type { AppTab } from '../components/HomePage';

export interface NavCategoryItem {
  id: AppTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconTint: string;
}

export interface NavCategory {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentGradient: string;
  items: NavCategoryItem[];
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'study',
    label: 'Çalışma',
    title: 'Plan & Çalışma',
    subtitle: 'Program, odak sayacı ve ders notları',
    icon: Calendar,
    accentGradient: 'bg-[#0D84FF]',
    items: [
      {
        id: 'robi',
        label: 'Robi Yapay Zekâ',
        description: '7/24 soru sor, konu özeti ve sınav taktiği al',
        icon: Bot,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'view',
        label: 'Çalışma Programım',
        description: 'Haftalık ve günlük Maarif ders planın',
        icon: Calendar,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'creator',
        label: 'Program Oluştur',
        description: 'AI destekli veya hazır şablonla yeni plan',
        icon: Rocket,
        iconTint: 'bg-sky-100 text-sky-600 dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'pomodoro',
        label: 'Pomodoro & Ortak Oda',
        description: 'Kişisel sayaç, ortak oda ve PDF rapor',
        icon: Clock,
        iconTint: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
      },
      {
        id: 'notes',
        label: 'Robi Notes',
        description: 'El yazısı düzeltme, notlar ve Robi AI konu analizi',
        icon: NotebookPen,
        iconTint: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
      },
    ],
  },
  {
    id: 'exams',
    label: 'Sınavlar',
    title: 'Sınav & Soru Çözüm',
    subtitle: 'Fotoğraflı soru çözücü, takip, yazılı ve Optik AI',
    icon: Target,
    accentGradient: 'bg-[#1565C0]',
    items: [
      {
        id: 'solver',
        label: 'Fotoğraflı Soru Çözücü',
        description: 'Fotoğraf çek veya yükle, sınıf seviyene göre çöz',
        icon: Camera,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'mistakes',
        label: 'Hata Kutusu (Robi Analizi)',
        description: 'Çözemediğin soruyu fotoğrafla ekle, altında Robi Analizi ile öneri al',
        icon: AlertCircle,
        iconTint: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
      },
      {
        id: 'tracker',
        label: 'Soru & Net Takibi',
        description: 'Günlük soru sayacı ve deneme net grafiği',
        icon: Target,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'exams',
        label: 'Yazılı Haftası',
        description: 'Sınav geri sayımı, tekrar planı ve prova',
        icon: CalendarClock,
        iconTint: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
      },
      {
        id: 'trialReport',
        label: 'Deneme Raporu',
        description: 'Sonuç, hislerin ve isteklerinle AI rapor, tavsiye & program al',
        icon: ClipboardList,
        iconTint: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
      },
      {
        id: 'optical',
        label: 'Optik AI Analiz',
        description: 'Optik form oku ve eksik konu PDF raporu al',
        icon: ScanLine,
        iconTint: 'bg-indigo-100 text-indigo-600 dark:bg-[#1E1F3A] dark:text-indigo-400',
      },
    ],
  },
  {
    id: 'maarif',
    label: 'Maarif',
    title: 'Maarif & Oyun',
    subtitle: 'Müfredat, oyunlar, düello ve kartlar',
    icon: Gamepad2,
    accentGradient: 'bg-[#3B5BDB]',
    items: [
      {
        id: 'resourceLesson',
        label: 'Kaynaktan Ders Öğren',
        description: 'PDF, fotoğraf veya not yükle, AI derse çevirsin',
        icon: FileUp,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'curriculum',
        label: 'Maarif Konuları',
        description: '5–8. sınıf güncel TYMM tema ve üniteleri',
        icon: BookOpen,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'games',
        label: 'Oyun & Test Merkezi',
        description: 'Konu oyunları, düello ve Hata Kutusu',
        icon: Gamepad2,
        iconTint: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
      },
      {
        id: 'flashcards',
        label: 'Bilgi Kartları',
        description: 'İngilizce, Fen ve İnkılap hızlı tekrar kartları',
        icon: Layers,
        iconTint: 'bg-violet-100 text-violet-600 dark:bg-[#231B3E] dark:text-violet-400',
      },
    ],
  },
  {
    id: 'resources',
    label: 'Kaynaklar',
    title: 'Öğretmen & Dosya Merkezi',
    subtitle: 'Ödevler, ders notları ve Super okulGO',
    icon: FolderOpen,
    accentGradient: 'bg-[#0284C7]',
    items: [
      {
        id: 'robiFiles',
        label: 'Robi Files',
        description: 'Dosyaların, ders föyleri, Robi 2027 Takvimi ve hazır PDF şablonlar',
        icon: FolderOpen,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'teacher',
        label: 'Öğretmen Merkezi',
        description: 'Ödevler, ders notları ve öğretmen kaydı',
        icon: BookOpenCheck,
        iconTint: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
      },
      {
        id: 'admin',
        label: 'Super okulGO & Yönetim',
        description: 'Super okulGO paneli ve üye yetkilendirme araçları',
        icon: FolderOpen,
        iconTint: 'bg-indigo-100 text-indigo-600 dark:bg-[#1E1F3A] dark:text-indigo-400',
      },
    ],
  },
  {
    id: 'community',
    label: 'Diğer',
    title: 'Topluluk & Bilgi',
    subtitle: 'Ligler (Bronz–Obsidyen), planlar, SSS ve hakkımızda',
    icon: Trophy,
    accentGradient: 'bg-[#1D4ED8]',
    items: [
      {
        id: 'recap',
        label: 'okulGO 2026 Recap',
        description: 'Aktif tüm özellikler, canlı yeni üye sayacı ve 2026 özeti',
        icon: Sparkles,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'social',
        label: 'Sosyal Tünel',
        description: 'Başarılarını gönderi olarak paylaş, arkadaşlarını takip et',
        icon: Users,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'dm',
        label: 'Direkt Mesajlar (DM)',
        description: 'Arkadaşlarınla küfürsüz canlı sohbet ve fotoğraf paylaşımı',
        icon: MessageSquareHeart,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'leaderboard',
        label: 'Ligler',
        description: 'Bronz, Altın, Elmas ve Obsidyen Ligleri · Pro ödülü',
        icon: Trophy,
        iconTint: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
      },
      {
        id: 'plans',
        label: 'Plus & Pro Planlar',
        description: 'Üyelik paketleri ve ücretsiz kazanma yolları',
        icon: Crown,
        iconTint: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'faq',
        label: 'Sıkça Sorulan Sorular (SSS)',
        description: 'Platform kullanımı, Ligler, Optik AI ve üyelik yanıtları',
        icon: HelpCircle,
        iconTint: 'bg-sky-100 text-sky-600 dark:bg-[#1D2A42] dark:text-sky-400',
      },
      {
        id: 'about',
        label: 'Hakkımızda',
        description: 'Geliştirme hikayesi, kurucular ve tasarımcılar',
        icon: Info,
        iconTint: 'bg-slate-200 text-slate-700 dark:bg-[#1D2A42] dark:text-slate-200',
      },
      {
        id: 'beta',
        label: 'Beta Tester',
        description: 'Beta kodu girişi, erken erişim ve hata bildir',
        icon: FlaskConical,
        iconTint: 'bg-violet-100 text-violet-600 dark:bg-[#231B3E] dark:text-violet-400',
      },
    ],
  },
];
