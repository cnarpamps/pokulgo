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

// Official Material Design 3 Tonal Icon Tokens
const M3_PRIMARY_TINT = 'bg-[#D3E3FD] text-[#041E49] dark:bg-[#0842A0] dark:text-[#D3E3FD]';
const M3_SECONDARY_TINT = 'bg-[#D8E2FF] text-[#001A41] dark:bg-[#2B4678] dark:text-[#D8E2FF]';
const M3_TERTIARY_TINT = 'bg-[#E5DEFF] text-[#1A124F] dark:bg-[#463E7F] dark:text-[#E5DEFF]';
const M3_AMBER_TINT = 'bg-[#FFDEAA] text-[#281800] dark:bg-[#5E4200] dark:text-[#FFDEAA]';

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'study',
    label: 'Çalışma',
    title: 'Plan & Çalışma',
    subtitle: 'Program, odak sayacı ve ders notları',
    icon: Calendar,
    accentGradient: 'bg-[#0B57D0] dark:bg-[#A8C7FA] dark:text-[#062E6F]',
    items: [
      {
        id: 'robi',
        label: 'Robi Yapay Zekâ',
        description: '7/24 soru sor, konu özeti ve sınav taktiği al',
        icon: Bot,
        iconTint: M3_TERTIARY_TINT,
      },
      {
        id: 'view',
        label: 'Çalışma Programım',
        description: 'Haftalık ve günlük Maarif ders planın',
        icon: Calendar,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'creator',
        label: 'Program Oluştur',
        description: 'AI destekli veya hazır şablonla yeni plan',
        icon: Rocket,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'pomodoro',
        label: 'Pomodoro & Ortak Oda',
        description: 'Kişisel sayaç, ortak oda ve PDF rapor',
        icon: Clock,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'notes',
        label: 'Robi Notes',
        description: 'El yazısı düzeltme, notlar ve Robi AI konu analizi',
        icon: NotebookPen,
        iconTint: M3_TERTIARY_TINT,
      },
    ],
  },
  {
    id: 'exams',
    label: 'Sınavlar',
    title: 'Sınav & Soru Çözüm',
    subtitle: 'Fotoğraflı soru çözücü, takip, yazılı ve Optik AI',
    icon: Target,
    accentGradient: 'bg-[#435E91] dark:bg-[#ADC6FF] dark:text-[#112F60]',
    items: [
      {
        id: 'solver',
        label: 'Fotoğraflı Soru Çözücü',
        description: 'Fotoğraf çek veya yükle, sınıf seviyene göre çöz',
        icon: Camera,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'mistakes',
        label: 'Hata Kutusu (Robi Analizi)',
        description: 'Çözemediğin soruyu fotoğrafla ekle, altında Robi Analizi ile öneri al',
        icon: AlertCircle,
        iconTint: M3_AMBER_TINT,
      },
      {
        id: 'tracker',
        label: 'Soru & Net Takibi',
        description: 'Günlük soru sayacı ve deneme net grafiği',
        icon: Target,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'exams',
        label: 'Yazılı Haftası',
        description: 'Sınav geri sayımı, tekrar planı ve prova',
        icon: CalendarClock,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'trialReport',
        label: 'Deneme Raporu',
        description: 'Sonuç, hislerin ve isteklerinle AI rapor, tavsiye & program al',
        icon: ClipboardList,
        iconTint: M3_TERTIARY_TINT,
      },
      {
        id: 'optical',
        label: 'Optik AI Analiz',
        description: 'Optik form oku ve eksik konu PDF raporu al',
        icon: ScanLine,
        iconTint: M3_SECONDARY_TINT,
      },
    ],
  },
  {
    id: 'maarif',
    label: 'Maarif',
    title: 'Maarif & Oyun',
    subtitle: 'Müfredat, oyunlar, düello ve kartlar',
    icon: Gamepad2,
    accentGradient: 'bg-[#5E5699] dark:bg-[#C9BFFF] dark:text-[#2F2767]',
    items: [
      {
        id: 'resourceLesson',
        label: 'Kaynaktan Ders Öğren',
        description: 'PDF, fotoğraf veya not yükle, AI derse çevirsin',
        icon: FileUp,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'curriculum',
        label: 'Maarif Konuları',
        description: '5–8. sınıf güncel TYMM tema ve üniteleri',
        icon: BookOpen,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'games',
        label: 'Oyun & Test Merkezi',
        description: 'Şu an tadilatta · yakında yenileniyor',
        icon: Gamepad2,
        iconTint: M3_AMBER_TINT,
      },
      {
        id: 'flashcards',
        label: 'Bilgi Kartları',
        description: 'İngilizce, Fen ve İnkılap hızlı tekrar kartları',
        icon: Layers,
        iconTint: M3_TERTIARY_TINT,
      },
    ],
  },
  {
    id: 'resources',
    label: 'Kaynaklar',
    title: 'Öğretmen & Dosya Merkezi',
    subtitle: 'Ödevler, ders notları ve Super okulGO',
    icon: FolderOpen,
    accentGradient: 'bg-[#435E91] dark:bg-[#ADC6FF] dark:text-[#112F60]',
    items: [
      {
        id: 'robiFiles',
        label: 'Robi Files',
        description: 'Dosyaların, ders föyleri, Robi 2027 Takvimi ve hazır PDF şablonlar',
        icon: FolderOpen,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'teacher',
        label: 'Öğretmen Merkezi',
        description: 'Ödevler, ders notları ve öğretmen kaydı',
        icon: BookOpenCheck,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'admin',
        label: 'Super okulGO & Yönetim',
        description: 'Super okulGO paneli ve üye yetkilendirme araçları',
        icon: FolderOpen,
        iconTint: M3_TERTIARY_TINT,
      },
    ],
  },
  {
    id: 'community',
    label: 'Diğer',
    title: 'Topluluk & Bilgi',
    subtitle: 'Ligler (Bronz–Obsidyen), planlar, SSS ve hakkımızda',
    icon: Trophy,
    accentGradient: 'bg-[#0B57D0] dark:bg-[#A8C7FA] dark:text-[#062E6F]',
    items: [
      {
        id: 'recap',
        label: 'okulGO 2026 Recap',
        description: 'Aktif tüm özellikler, canlı yeni üye sayacı ve 2026 özeti',
        icon: Sparkles,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'social',
        label: 'Sosyal Tünel',
        description: 'Başarılarını gönderi olarak paylaş, arkadaşlarını takip et',
        icon: Users,
        iconTint: M3_TERTIARY_TINT,
      },
      {
        id: 'dm',
        label: 'Direkt Mesajlar (DM)',
        description: 'Arkadaşlarınla küfürsüz canlı sohbet ve fotoğraf paylaşımı',
        icon: MessageSquareHeart,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'leaderboard',
        label: 'Ligler',
        description: 'Şu an tadilatta · yakında yenileniyor',
        icon: Trophy,
        iconTint: M3_AMBER_TINT,
      },
      {
        id: 'plans',
        label: 'Plus & Pro Planlar',
        description: 'Üyelik paketleri ve ücretsiz kazanma yolları',
        icon: Crown,
        iconTint: M3_PRIMARY_TINT,
      },
      {
        id: 'faq',
        label: 'Sıkça Sorulan Sorular (SSS)',
        description: 'Platform kullanımı, Ligler, Optik AI ve üyelik yanıtları',
        icon: HelpCircle,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'about',
        label: 'Hakkımızda',
        description: 'Geliştirme hikayesi, kurucular ve tasarımcılar',
        icon: Info,
        iconTint: M3_SECONDARY_TINT,
      },
      {
        id: 'beta',
        label: 'Beta Tester',
        description: 'Beta kodu girişi, erken erişim ve hata bildir',
        icon: FlaskConical,
        iconTint: M3_TERTIARY_TINT,
      },
    ],
  },
];
