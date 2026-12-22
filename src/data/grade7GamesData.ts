export type GameMechanicType =
  | 'memory_match'
  | 'interactive_builder'
  | 'visual_lab'
  | 'word_puzzle'
  | 'true_false_sprint'
  | 'boss_quiz';

export type MaarifSubjectName =
  | 'Matematik'
  | 'Fen Bilimleri'
  | 'Türkçe'
  | 'Sosyal Bilgiler'
  | 'T.C. İnkılap Tarihi'
  | 'İngilizce'
  | 'Din Kültürü ve A.B.';

export type Grade7SubjectName = MaarifSubjectName;

export interface MemoryPair {
  id: string;
  left: string;
  right: string;
}

export interface BuilderClassifyItem {
  id: string;
  label: string;
  category: string;
  explanation: string;
}

export interface VisualLabChallenge {
  id: string;
  visualKind:
    | 'number_line'
    | 'coordinate_reflect'
    | 'triangle_lines'
    | 'prism_volume'
    | 'energy_ramp'
    | 'optics_lens'
    | 'fraction_bar'
    | 'solar_system'
    | 'angle_polygon';
  prompt: string;
  paramA: number;
  paramB: number;
  paramC?: number;
  tagLabel?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WordPuzzleRound {
  id: string;
  word: string; // Uppercase Turkish or English letters without spaces
  clue: string;
  extraHint: string;
}

export interface SprintStatement {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface BossQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MaarifTopicGame {
  id: string;
  grade?: string;
  subject: MaarifSubjectName;
  topicName: string; // Matches MEB_GRADES_DATA[grade]
  gameTitle: string;
  mechanic: GameMechanicType;
  mechanicLabel: string;
  description: string;
  howToPlay: string;
  estimatedMinutes: number;
  memoryPairs?: MemoryPair[];
  builderMode?: 'classify' | 'order';
  builderCategories?: string[];
  builderItems?: BuilderClassifyItem[];
  orderSteps?: Array<{ id: string; text: string; order: number }>;
  visualChallenges?: VisualLabChallenge[];
  wordRounds?: WordPuzzleRound[];
  sprintStatements?: SprintStatement[];
  quizQuestions?: BossQuizQuestion[];
}

export type Grade7TopicGame = MaarifTopicGame;

export const GRADE7_SUBJECT_STYLES: Record<
  MaarifSubjectName,
  {
    color: string;
    bgLight: string;
    textAccent: string;
    borderAccent: string;
    badgeBg: string;
  }
> = {
  Matematik: {
    color: 'blue',
    bgLight: 'bg-sky-50 dark:bg-[#1D2A42]',
    textAccent: 'text-[#0D84FF] dark:text-sky-400',
    borderAccent: 'border-sky-200 dark:border-[#2D4060]',
    badgeBg: 'bg-[#0D84FF]',
  },
  'Fen Bilimleri': {
    color: 'emerald',
    bgLight: 'bg-emerald-50 dark:bg-[#133227]',
    textAccent: 'text-emerald-600 dark:text-emerald-400',
    borderAccent: 'border-emerald-200 dark:border-emerald-700',
    badgeBg: 'bg-emerald-500',
  },
  Türkçe: {
    color: 'orange',
    bgLight: 'bg-orange-50 dark:bg-[#2E1E12]',
    textAccent: 'text-orange-600 dark:text-orange-400',
    borderAccent: 'border-orange-200 dark:border-orange-700',
    badgeBg: 'bg-orange-500',
  },
  'Sosyal Bilgiler': {
    color: 'amber',
    bgLight: 'bg-amber-50 dark:bg-[#2B2010]',
    textAccent: 'text-amber-700 dark:text-amber-400',
    borderAccent: 'border-amber-200 dark:border-amber-700',
    badgeBg: 'bg-amber-500',
  },
  'T.C. İnkılap Tarihi': {
    color: 'rose',
    bgLight: 'bg-rose-50 dark:bg-[#3A1624]',
    textAccent: 'text-rose-600 dark:text-rose-400',
    borderAccent: 'border-rose-200 dark:border-rose-700',
    badgeBg: 'bg-rose-500',
  },
  İngilizce: {
    color: 'indigo',
    bgLight: 'bg-indigo-50 dark:bg-[#1E1F3A]',
    textAccent: 'text-indigo-600 dark:text-indigo-400',
    borderAccent: 'border-indigo-200 dark:border-indigo-700',
    badgeBg: 'bg-indigo-600',
  },
  'Din Kültürü ve A.B.': {
    color: 'violet',
    bgLight: 'bg-violet-50 dark:bg-[#231B3E]',
    textAccent: 'text-violet-600 dark:text-violet-400',
    borderAccent: 'border-violet-200 dark:border-violet-700',
    badgeBg: 'bg-violet-600',
  },
};

export const SUBJECT_STYLES = GRADE7_SUBJECT_STYLES;

export const GRADE_7_TOPIC_GAMES: Grade7TopicGame[] = [
  // =====================================================================
  // 1. MATEMATİK (9 TEMA -> SIRALI 9 KONU, HER KONUDA 3 OYUN)
  // =====================================================================
  {
    id: 'mat-tema-1-sayilar1',
    subject: 'Matematik',
    topicName: '1. Tema: Sayılar ve Nicelikler (1)',
    gameTitle: 'Tam Sayı, Rasyonel Sayı & Çok Adımlı İşlem Labı',
    mechanic: 'visual_lab',
    mechanicLabel: 'Sayı Doğrusu & İşlem',
    description:
      'Tam sayılar, rasyonel sayıların sayı doğrusu ve mutlak değeri, sonlu/devirli ondalık açılımlar, sıralama, tekrarlı çarpım ve en fazla 3 adımlı rasyonel problemler.',
    howToPlay: 'Sayı doğrusunu ve çok adımlı rasyonel problemi incele, doğru sonucu seç.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'mt1-1',
        visualKind: 'number_line',
        prompt:
          'Sayı doğrusunda −2 ile −1 arası 4 eş parçaya bölünmüştür. −1’den sola 1. adımda bulunan rasyonel sayı hangisidir?',
        paramA: -2,
        paramB: -1,
        paramC: 3,
        tagLabel: 'Rasyonel Sayı & Sayı Doğrusu',
        options: ['-3/4', '-5/4', '-7/4', '-1/4'],
        correctIndex: 1,
        explanation:
          '−1 ile −2 arası 4 eşit parçaya ayrıldığı için −1’den sola 1 adım gidildiğinde −1 tam 1/4 = −5/4 elde edilir.',
      },
      {
        id: 'mt1-2',
        visualKind: 'number_line',
        prompt:
          '7/8 ve 5/11 kesirlerinin bölme işlemiyle bulunan ondalık açılımları sırasıyla nasıldır?',
        paramA: 0,
        paramB: 1,
        paramC: 1,
        tagLabel: 'Sonlu & Devirli Ondalık Gösterim',
        options: [
          '0,875 (Sonlu) ve 0,4545... (Devirli)',
          '0,78 (Sonlu) ve 0,511... (Devirli)',
          '0,875 (Devirli) ve 0,45 (Sonlu)',
          '0,825 (Sonlu) ve 0,455... (Devirli)',
        ],
        correctIndex: 0,
        explanation: '7 ÷ 8 = 0,875 (sonlu) ve 5 ÷ 11 = 0,4545... (45 devirli) olur.',
      },
      {
        id: 'mt1-3',
        visualKind: 'number_line',
        prompt:
          '1/3 ile 1/2 rasyonel sayıları arasında daima başka bir rasyonel sayı vardır. Aşağıdakilerden hangisi bu aralıktadır?',
        paramA: 0,
        paramB: 1,
        paramC: 1,
        tagLabel: 'Karşılaştırma & Yoğunluk',
        options: ['1/4', '5/12', '7/12', '2/3'],
        correctIndex: 1,
        explanation: '1/3 = 4/12 ve 1/2 = 6/12 arasında 5/12 yer alır.',
      },
      {
        id: 'mt1-4',
        visualKind: 'number_line',
        prompt: 'Tekrarlı çarpım: (−2/3)³ + (−1/3)² işleminin sonucu kaçtır?',
        paramA: -1,
        paramB: 1,
        paramC: 0,
        tagLabel: 'Rasyonel Sayıların Kuvveti',
        options: ['-11/27', '-5/27', '5/27', '11/27'],
        correctIndex: 1,
        explanation: '(−8/27) + (1/9) = −8/27 + 3/27 = −5/27.',
      },
      {
        id: 'mt1-5',
        visualKind: 'number_line',
        prompt: '(1 − 1/3) × (1 − 1/4) ÷ (1/2) üç adımlı rasyonel işleminin sonucu nedir?',
        paramA: 0,
        paramB: 2,
        paramC: 1,
        tagLabel: 'En Fazla 3 Adımlı İşlem',
        options: ['1/2', '3/4', '1', '3/2'],
        correctIndex: 2,
        explanation: '(2/3) × (3/4) = 1/2; (1/2) ÷ (1/2) = 1 bulunur.',
      },
    ],
  },
  {
    id: 'mat-tema-2-geo1',
    subject: 'Matematik',
    topicName: '2. Tema: Geometrik Nicelikler (1)',
    gameTitle: 'Alan Birimleri, Paralelkenar & Üçgen Alanı',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Alan & Dönüşüm',
    description:
      'Uzunluk-alan birimleri, dikdörtgenden paralelkenar ve üçgenin alan bağıntılarına geçiş ile gerçek yaşam alan problemlerini çöz.',
    howToPlay: 'Ölçü dönüşümü ve alan bağıntısı sorularını çöz, yüksek seri puanı topla.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'mt2-1',
        question: '0,04 m² + 350 cm² toplamı kaç cm² dir?',
        options: ['354 cm²', '390 cm²', '750 cm²', '4.350 cm²'],
        correctIndex: 2,
        explanation: '1 m² = 10.000 cm² olduğundan 0,04 m² = 400 cm²; 400 + 350 = 750 cm².',
      },
      {
        id: 'mt2-2',
        question:
          'Tabanı 12 cm, bu tabana ait yüksekliği 7 cm olan paralelkenar kesilip dikdörtgene dönüştürülürse alanı kaç cm² olur?',
        options: ['38 cm²', '42 cm²', '84 cm²', '168 cm²'],
        correctIndex: 2,
        explanation: 'Paralelkenarın alanı taban × yükseklik = 12 × 7 = 84 cm² dir.',
      },
      {
        id: 'mt2-3',
        question:
          'Alanı 96 cm² olan paralelkenarın 16 cm’lik kenarına ait yüksekliği kaç cm dir?',
        options: ['4 cm', '6 cm', '8 cm', '12 cm'],
        correctIndex: 1,
        explanation: 'Alan = taban × yükseklik ⇒ 96 ÷ 16 = 6 cm.',
      },
      {
        id: 'mt2-4',
        question:
          'Tabanı 14 cm ve bu tabana ait yüksekliği 9 cm olan üçgenin alanı kaç cm² dir?',
        options: ['46 cm²', '63 cm²', '108 cm²', '126 cm²'],
        correctIndex: 1,
        explanation: 'Üçgenin alanı = (14 × 9) ÷ 2 = 63 cm² dir.',
      },
      {
        id: 'mt2-5',
        question:
          '20 m × 12 m dikdörtgen bahçeden tabanı 8 m, yüksekliği 5 m olan üçgen çiçeklik çıkarılırsa kalan alan kaç m² dir?',
        options: ['200 m²', '210 m²', '220 m²', '230 m²'],
        correctIndex: 2,
        explanation: '240 − (8 × 5)/2 = 240 − 20 = 220 m².',
      },
    ],
  },
  {
    id: 'mat-tema-3-istatistik',
    subject: 'Matematik',
    topicName: '3. Tema: İstatistiksel Araştırma Süreci',
    gameTitle: 'Nicel Veri, Yayılım & Grafik Yanlılığı Analizi',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Veri & Analiz',
    description:
      'Nicel (sürekli) araştırma soruları, çizgi grafiği, ortalama-ortanca-mod, açıklık, ortalama mutlak sapma ve grafik manipülasyonlarını incele.',
    howToPlay: 'Veri grubu analizlerini ve grafik yorumu sorularını çöz.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'mt3-1',
        question:
          'Aşağıdakilerden hangisi nicel (sürekli) veriye dayalı bir araştırma sorusudur?',
        options: [
          'En sevilen spor dalı hangisidir?',
          'Öğrencilerin haftalık kütüphanede geçirdikleri toplam süre (dk) dağılımı nasıldır?',
          'Ankara’nın plaka kodu kaçtır?',
          'Sınıftakilerin göz renkleri nelerdir?',
        ],
        correctIndex: 1,
        explanation: 'Zaman/süre ölçümle elde edilen nicel (sürekli) bir değişkendir.',
      },
      {
        id: 'mt3-2',
        question:
          '10, 12, 12, 16, 20, 26 veri grubunun tepe değeri (mod) ve ortancası (medyan) kaçtır?',
        options: ['Mod: 12, Ortanca: 14', 'Mod: 12, Ortanca: 16', 'Mod: 16, Ortanca: 14', 'Mod: 14, Ortanca: 12'],
        correctIndex: 0,
        explanation: 'En sık tekrar eden 12 (mod); ortadaki 12 ve 16’nın ortalaması 14 (ortanca).',
      },
      {
        id: 'mt3-3',
        question:
          '4, 6, 8, 10 veri grubunun aritmetik ortalaması 7 dir. Ortalama mutlak sapması (OMS) kaçtır?',
        options: ['1', '2', '3', '4'],
        correctIndex: 1,
        explanation: '(|4−7| + |6−7| + |8−7| + |10−7|) ÷ 4 = (3 + 1 + 1 + 3) ÷ 4 = 2.',
      },
      {
        id: 'mt3-4',
        question:
          '14, 22, 18, 9, 27, 19 veri grubunun açıklığı (ranjı) kaçtır?',
        options: ['13', '16', '18', '20'],
        correctIndex: 2,
        explanation: 'En büyük değer (27) − En küçük değer (9) = 18.',
      },
      {
        id: 'mt3-5',
        question:
          'Bir satış grafiğinde dikey eksenin 0 yerine 980’den başlatılması nasıl bir hataya yol açar?',
        options: [
          'Verileri ortancaya eşitler.',
          'Küçük artışları olduğundan çok daha büyükmüş gibi göstererek manipülasyon yapar.',
          'Verileri sürekli olmaktan çıkarır.',
          'Tepe değeri gizler.',
        ],
        correctIndex: 1,
        explanation: 'Eksenin 0’dan başlatılmaması (ölçek kesme) görsel yanıltma yaratır.',
      },
    ],
  },
  {
    id: 'mat-tema-4-donusum',
    subject: 'Matematik',
    topicName: '4. Tema: Dönüşüm',
    gameTitle: 'Yansıma Dönüşümü, Orta Dikme & Açıortay İnşası',
    mechanic: 'visual_lab',
    mechanicLabel: 'Yansıma & İnşa',
    description:
      'Şekillerin yansıma altındaki görüntülerini keşfet, pergel ve çizgeç ile orta dikme ve açıortay inşa adımlarını tamamla.',
    howToPlay: 'Koordinat ızgarasında yansımaları bul ve geometrik inşa kurallarını yanıtla.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'mt4-1',
        visualKind: 'coordinate_reflect',
        prompt:
          'P(3, 2) noktasının x eksenine göre yansıması olan P′ noktası hangisidir?',
        paramA: 3,
        paramB: 2,
        paramC: 1,
        tagLabel: 'x Eksenine Göre Yansıma',
        options: ['(-3, 2)', '(3, -2)', '(-3, -2)', '(2, 3)'],
        correctIndex: 1,
        explanation: 'x eksenine göre yansımada (x, y) → (x, −y) olur: (3, −2).',
      },
      {
        id: 'mt4-2',
        visualKind: 'coordinate_reflect',
        prompt:
          'K(−4, 3) noktasının y eksenine göre yansıması olan K′ noktası hangisidir?',
        paramA: -4,
        paramB: 3,
        paramC: 2,
        tagLabel: 'y Eksenine Göre Yansıma',
        options: ['(4, 3)', '(-4, -3)', '(4, -3)', '(3, -4)'],
        correctIndex: 0,
        explanation: 'y eksenine göre yansımada (x, y) → (−x, y) olur: (4, 3).',
      },
      {
        id: 'mt4-3',
        visualKind: 'coordinate_reflect',
        prompt:
          'M(2, −3) noktasının x = 5 simetri doğrusuna göre yansıması M′ ise M ile M′ arası uzaklık kaç birimdir?',
        paramA: 2,
        paramB: -3,
        paramC: 1,
        tagLabel: 'Yansıma & Simetri Uzaklığı',
        options: ['3 birim', '5 birim', '6 birim', '8 birim'],
        correctIndex: 2,
        explanation: 'Doğruya uzaklık 5 − 2 = 3 br; simetriğiyle arası 3 + 3 = 6 birimdir.',
      },
      {
        id: 'mt4-4',
        visualKind: 'coordinate_reflect',
        prompt:
          'Pergel ve çizgeçle [AB] doğru parçasının orta dikmesini inşa ederken pergel açıklığı ne kadar seçilmelidir?',
        paramA: 1,
        paramB: 4,
        paramC: 2,
        tagLabel: 'Pergel-Çizgeç ile Orta Dikme İnşası',
        options: [
          '[AB] uzunluğunun dörtte biri kadar',
          '[AB] uzunluğunun yarısından büyük olacak şekilde sabit',
          'Sadece A köşesinden cetvelle ölçülerek',
          'Yarısından küçük olacak şekilde',
        ],
        correctIndex: 1,
        explanation: 'A ve B merkezli yayların iki noktada kesişmesi için yarısından büyük açılmalıdır.',
      },
    ],
  },
  {
    id: 'mat-tema-5-geo-sekiller',
    subject: 'Matematik',
    topicName: '5. Tema: Geometrik Şekiller',
    gameTitle: 'Üçgende Kenarortay & Açıortay İnşa Atölyesi',
    mechanic: 'visual_lab',
    mechanicLabel: 'Üçgen Elemanları',
    description:
      'Dinamik geometri araçlarıyla üçgende kenarortay ve açıortayın kesişimini analiz et, pergel-çizgeç ile kenarortay inşasını öğren.',
    howToPlay: 'Üçgen diyagramını incele, kenarortay ve açıortay sorularını yanıtla.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'mt5-1',
        visualKind: 'triangle_lines',
        prompt:
          'Bir köşeden karşı kenarın tam orta noktasına çizilen doğru parçasına ne ad verilir?',
        paramA: 1,
        paramB: 60,
        tagLabel: 'Üçgende Kenarortay',
        options: ['Yükseklik', 'Kenarortay', 'Açıortay', 'Dış açı'],
        correctIndex: 1,
        explanation: 'Köşeyi karşı kenarın orta noktasına birleştiren parça kenarortaydır.',
      },
      {
        id: 'mt5-2',
        visualKind: 'triangle_lines',
        prompt:
          'Köşedeki 70° lik açıyı 35° − 35° iki eş açıya bölen yardımcı eleman hangisidir?',
        paramA: 3,
        paramB: 35,
        tagLabel: 'Üçgende Açıortay',
        options: ['Kenarortay', 'Açıortay', 'Yükseklik', 'Orta taban'],
        correctIndex: 1,
        explanation: 'Açıortay iç açıyı iki eşit açıya böler.',
      },
      {
        id: 'mt5-3',
        visualKind: 'triangle_lines',
        prompt:
          'Dinamik geometri yazılımında dar, dik ve geniş açılı üçgenlerin üç kenarortayı nerede kesişir?',
        paramA: 2,
        paramB: 60,
        tagLabel: 'Dinamik Geometri Analizi',
        options: [
          'Her zaman üçgenin dış bölgesinde',
          'Her zaman üçgenin iç bölgesinde tek noktada',
          'Sadece ikizkenar üçgende kesişir',
          'Hiçbir zaman kesişmez',
        ],
        correctIndex: 1,
        explanation: 'Kenarortaylar üçgen çeşidi ne olursa olsun daima iç bölgede kesişir.',
      },
      {
        id: 'mt5-4',
        visualKind: 'triangle_lines',
        prompt:
          'Pergel ve çizgeçle ABC üçgeninde A köşesinden [BC]’ye kenarortay çizmek için ilk adım nedir?',
        paramA: 1,
        paramB: 90,
        tagLabel: 'Kenarortay İnşası',
        options: [
          '[BC]’nin orta dikmesini inşa edip M orta noktasını bulmak, sonra A ile M’yi birleştirmek',
          'A açısını 3’e bölmek',
          '[AB]’yi uzatmak',
          'B köşesinden dik çizmek',
        ],
        correctIndex: 0,
        explanation: 'Orta dikme yardımıyla kenar orta noktası M bulunur ve A-M birleştirilir.',
      },
    ],
  },
  {
    id: 'mat-tema-6-sayilar2',
    subject: 'Matematik',
    topicName: '6. Tema: Sayılar ve Nicelikler (2)',
    gameTitle: 'Oran, Orantı Sabiti & Doğru Orantı Labı',
    mechanic: 'visual_lab',
    mechanicLabel: 'Oran & Orantı',
    description:
      'İki nicelik arası oran muhakemesi, orantı sabitinin (k) yorumlanması ve doğru orantılı gerçek yaşam problemlerini çöz.',
    howToPlay: 'Görsel oran modelini incele, orantı sabiti veya doğru orantı sonucunu seç.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'mt6-1',
        visualKind: 'number_line',
        prompt:
          '14 kız ve 18 erkek öğrencinin bulunduğu sınıfta kız sayısının tüm sınıf mevcuduna oranı en sade biçimde nedir?',
        paramA: 0,
        paramB: 1,
        paramC: 0,
        tagLabel: 'Oran Muhakemesi',
        options: ['7/9', '7/16', '9/16', '14/18'],
        correctIndex: 1,
        explanation: '14 ÷ (14 + 18) = 14/32 = 7/16.',
      },
      {
        id: 'mt6-2',
        visualKind: 'number_line',
        prompt:
          'Bir aracın aldığı yol (km) ile harcadığı yakıt (L) doğru orantılıdır ve k = Yol/Yakıt = 18 dir. Bu sabit ne anlatır?',
        paramA: 0,
        paramB: 20,
        paramC: 18,
        tagLabel: 'Orantı Sabiti Yorumlama',
        options: [
          '18 L yakıtla 1 km gider',
          '1 L yakıtla 18 km yol gider',
          'Deposu 18 litredir',
          'Hızı 18 km/sa tir',
        ],
        correctIndex: 1,
        explanation: 'Orantı sabiti k = 18, 1 litre yakıtla 18 km gidildiğini gösterir.',
      },
      {
        id: 'mt6-3',
        visualKind: 'number_line',
        prompt: '(x + 2) / 12 = 5 / 4 orantısında x kaçtır?',
        paramA: 0,
        paramB: 16,
        paramC: 13,
        tagLabel: 'Orantı Çözme',
        options: ['11', '13', '15', '17'],
        correctIndex: 1,
        explanation: '5/4 = 15/12 olduğundan x + 2 = 15 ⇒ x = 13.',
      },
      {
        id: 'mt6-4',
        visualKind: 'number_line',
        prompt:
          'Sabit hızla çalışan bir 3D yazıcı 4 saatte 14 parça üretiyorsa 10 saatte kaç parça üretir?',
        paramA: 0,
        paramB: 40,
        paramC: 35,
        tagLabel: 'Doğru Orantı Problemi',
        options: ['28', '32', '35', '40'],
        correctIndex: 2,
        explanation: '(14 ÷ 4) × 10 = 35 parça.',
      },
    ],
  },
  {
    id: 'mat-tema-7-olasilik',
    subject: 'Matematik',
    topicName: '7. Tema: Veriden Olasılığa',
    gameTitle: 'Örnek Uzay, Ayrık Olaylar & Teorik Olasılık',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Teorik Olasılık',
    description:
      'Eşit olasılıklı olaylar, tümleyen olasılığı (1 − P(A)), ayrık ve ayrık olmayan olaylar ile teorik olasılık hesaplamalarını sınıflandır.',
    howToPlay: 'Verilen olayı veya olasılık ifadesini incele ve doğru gruba yerleştir.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Ayrık Olaylar', 'Ayrık Olmayan Olaylar', 'Tümleyen & Eşit Olasılık'],
    builderItems: [
      {
        id: 'mt7-1',
        label: 'Zarda “Tek sayı” {1,3,5} ile “6 gelmesi” {6}',
        category: 'Ayrık Olaylar',
        explanation: 'Ortak çıktıları yoktur; aynı anda gerçekleşemezler.',
      },
      {
        id: 'mt7-2',
        label: 'Zarda “Çift sayı” {2,4,6} ile “5’ten büyük” {6}',
        category: 'Ayrık Olmayan Olaylar',
        explanation: '{6} çıktısı her iki olayda ortak olduğu için ayrık olmayan olaylardır.',
      },
      {
        id: 'mt7-3',
        label: 'P(Ödül) = 3/14 ise P(Ödül çıkmaması) = 11/14',
        category: 'Tümleyen & Eşit Olasılık',
        explanation: 'Bir olay ve tümleyeninin olasılık toplamı P(A) + P(A′) = 1 dir.',
      },
      {
        id: 'mt7-4',
        label: 'Kartta “Asal sayı” {2,3,5} ve “Tek sayı” {1,3,5}',
        category: 'Ayrık Olmayan Olaylar',
        explanation: '3 ve 5 ortak çıktılar olduğu için ayrık değildir.',
      },
      {
        id: 'mt7-5',
        label: 'Zarda “Çift” {2,4,6} ve “Asal” {2,3,5} (İkisi de 1/2)',
        category: 'Tümleyen & Eşit Olasılık',
        explanation: 'Her iki olayın olasılığı 3/6 = 1/2 olduğu için eşit olasılıklıdır.',
      },
      {
        id: 'mt7-6',
        label: 'Torbadan “Mavi top” ve “Sarı top” seçimi',
        category: 'Ayrık Olaylar',
        explanation: 'Tek çekilişte bir top hem mavi hem sarı olamaz; ayrık olaylardır.',
      },
    ],
  },
  {
    id: 'mat-tema-8-cebir',
    subject: 'Matematik',
    topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
    gameTitle: 'Cebir, Denklem/Eşitsizlik & Algoritma Atölyesi',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Cebir & Algoritma',
    description:
      'Cebirsel ifadelerle toplama-çıkarma-çarpma, eşitliğin korunumu, 1. dereceden denklem ve eşitsizlikler, matematiksel ispat ile sözde kod/akış şeması algoritmaları.',
    howToPlay: 'Verilen cebirsel işlemi, eşitsizliği veya algoritmayı incele ve doğru kutuya gönder.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Denklem (x = 7 veya x = 8)', 'Cebirsel İşlem / İspat', 'Eşitsizlik & Algoritma'],
    builderItems: [
      {
        id: 'mt8-1',
        label: 'Terazi dengesi: 3x + 5 = x + 19',
        category: 'Denklem (x = 7 veya x = 8)',
        explanation: 'Eşitliğin korunumuyla 2x = 14 ⇒ x = 7 bulunur.',
      },
      {
        id: 'mt8-2',
        label: '(5x − 3y + 4) − (2x − 7y + 1) = 3x + 4y + 3',
        category: 'Cebirsel İşlem / İspat',
        explanation: 'Tam sayı işlem özellikleriyle benzer terimler birleştirilir.',
      },
      {
        id: 'mt8-3',
        label: 'Asansör yük sınırı: 75 + 45x ≤ 480 (x ≤ 9)',
        category: 'Eşitsizlik & Algoritma',
        explanation: '45x ≤ 405 ⇒ x en fazla 9 tam sayısı olur.',
      },
      {
        id: 'mt8-4',
        label: '3x − 4 = 2(x + 2) sayı problemi',
        category: 'Denklem (x = 7 veya x = 8)',
        explanation: '3x − 4 = 2x + 4 ⇒ x = 8 bulunur.',
      },
      {
        id: 'mt8-5',
        label: 'Ardışık 3 tek sayı toplamı: n+(n+2)+(n+4) = 3(n+2)',
        category: 'Cebirsel İşlem / İspat',
        explanation: '3 çarpanı toplamın daima 3’ün katı olduğunu doğrular.',
      },
      {
        id: 'mt8-6',
        label: 'Algoritma: x=10 için y←3x−4; y>20 ise y÷2 yaz → 13',
        category: 'Eşitsizlik & Algoritma',
        explanation: 'y = 26 > 20 olduğundan y = 26 ÷ 2 = 13 çıktı verir.',
      },
    ],
  },
  {
    id: 'mat-tema-9-geo2',
    subject: 'Matematik',
    topicName: '9. Tema: Geometrik Nicelikler (2)',
    gameTitle: 'Prizma Hacmi/Yüzey Alanı, Daire Dilimi, Yamuk & Eşkenar Dörtgen',
    mechanic: 'visual_lab',
    mechanicLabel: 'Cisimler & Özel Alanlar',
    description:
      '2B-3B görünümler, prizma açınımı, yüzey alanı ve hacim birimleri; daire dilimi alanı ile yamuk ve eşkenar dörtgenin alan problemlerini çöz.',
    howToPlay: '3B prizma veya alan modelini incele, istenen hacim veya alanı hesapla.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'mt9-1',
        visualKind: 'prism_volume',
        prompt:
          'Ayrıtları 5 dm, 4 dm ve 3 dm olan akvaryum tamamen dolarsa kaç Litre su alır? (1 dm³ = 1 L)',
        paramA: 5,
        paramB: 4,
        paramC: 3,
        tagLabel: 'Prizma Hacmi & Litre',
        options: ['12 L', '30 L', '47 L', '60 L'],
        correctIndex: 3,
        explanation: '5 × 4 × 3 = 60 dm³ = 60 Litre.',
      },
      {
        id: 'mt9-2',
        visualKind: 'prism_volume',
        prompt:
          'Ayrıtları 4 cm, 3 cm ve 5 cm olan dikdörtgenler prizmasının tüm yüzey alanı kaç cm² dir?',
        paramA: 4,
        paramB: 3,
        paramC: 5,
        tagLabel: 'Açınım & Yüzey Alanı = 2(ab+ac+bc)',
        options: ['47 cm²', '60 cm²', '94 cm²', '100 cm²'],
        correctIndex: 2,
        explanation: '2 × (12 + 20 + 15) = 94 cm².',
      },
      {
        id: 'mt9-3',
        visualKind: 'prism_volume',
        prompt:
          'Yarıçapı 6 cm olan dairede merkez açısı 120° olan daire diliminin alanı kaç cm² dir? (π = 3)',
        paramA: 6,
        paramB: 6,
        paramC: 3,
        tagLabel: 'Daire Dilimi Alanı = πr²·(α/360)',
        options: ['18 cm²', '36 cm²', '54 cm²', '108 cm²'],
        correctIndex: 1,
        explanation: '3 × 36 × (120/360) = 108 ÷ 3 = 36 cm².',
      },
      {
        id: 'mt9-4',
        visualKind: 'prism_volume',
        prompt:
          'Alt tabanı 14 cm, üst tabanı 8 cm, yüksekliği 6 cm olan yamuktan yarıçapı 2 cm yarım daire kesilirse kalan alan kaç cm² dir? (π = 3)',
        paramA: 14,
        paramB: 8,
        paramC: 6,
        tagLabel: 'Yamuk & Daire Bileşik Alanı',
        options: ['54 cm²', '60 cm²', '66 cm²', '72 cm²'],
        correctIndex: 1,
        explanation: 'Yamuk = (14+8)×6/2 = 66 cm²; yarım daire = (3×4)/2 = 6 cm²; kalan = 60 cm².',
      },
    ],
  },

  // =====================================================================
  // 2. FEN BİLİMLERİ (7 KONU -> 7 AYRI OYUN)
  // =====================================================================
  {
    id: 'fen-uzay',
    subject: 'Fen Bilimleri',
    topicName: '1. Ünite: Uzay Çağı',
    gameTitle: 'Uzay Teknolojileri & Teleskop Eşleştirme',
    mechanic: 'memory_match',
    mechanicLabel: 'Uzay & Hipotez',
    description: 'Uzay teknolojileri, teleskoplar, yıldız yaşam döngüsü ve gök adaları eşleştir.',
    howToPlay: 'İki kart seçerek uzay kavramı ile doğru açıklamasını eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'fu-1', left: 'RASAT / GÖKTÜRK-2', right: 'Türkiye’nin gözlem uyduları' },
      { id: 'fu-2', left: 'Uzay Teleskobu (JWST/Hubble)', right: 'Atmosfer dışında net derin uzay görüntüsü alır' },
      { id: 'fu-3', left: 'Bulutsu (Nebula)', right: 'Yıldızların doğduğu gaz ve toz bulutu' },
      { id: 'fu-4', left: 'Işık Yılı', right: 'Işığın 1 yılda aldığı mesafe birimi' },
      { id: 'fu-5', left: 'Samanyolu Gök Adası', right: 'Güneş Sistemimizin yer aldığı sarmal galaksi' },
      { id: 'fu-6', left: 'Kara Delik', right: 'Büyük kütleli yıldızların süpernova sonrası çöküşü' },
    ],
  },
  {
    id: 'fen-kuvvet',
    subject: 'Fen Bilimleri',
    topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
    gameTitle: 'Kuvvet, Sürtünme & Enerji Simülasyonu',
    mechanic: 'visual_lab',
    mechanicLabel: 'Deney Simülasyonu',
    description: 'Kütle-ağırlık farkı, fiziksel iş, kinetik/potansiyel enerji dönüşümleri ve sürtünme deneylerini çöz.',
    howToPlay: 'Rampa ve kuvvet deney düzeneğini incele, değişkenlere göre sonucu bul.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'fk-1',
        visualKind: 'energy_ramp',
        prompt: '20 N kuvvet uygulanarak kendi doğrultusunda 4 metre hareket ettirilen kutuda yapılan fiziksel İŞ kaç Joule’dür?',
        paramA: 20,
        paramB: 4,
        tagLabel: 'İş (W) = Kuvvet × Yol',
        options: ['24 Joule', '40 Joule', '80 Joule', '100 Joule'],
        correctIndex: 2,
        explanation: 'Kuvvet ile alınan yol aynı doğrultuda olduğunda W = 20 N × 4 m = 80 Joule iş yapılır.',
      },
      {
        id: 'fk-2',
        visualKind: 'energy_ramp',
        prompt: 'Kütle ile ağırlık arasındaki farkı test eden öğrencide, Dünya’dan Ay’a götürülen 6 kg’lık cismin kütlesi ve ağırlığı nasıl değişir?',
        paramA: 15,
        paramB: 0,
        tagLabel: 'Kütle (Eşit Kollu) vs Ağırlık (Dinamometre)',
        options: [
          'Kütle ve ağırlık aynı kalır',
          'Kütle 6 kg olarak sabit kalır, ağırlık yaklaşık 1/6 oranında azalır',
          'Kütle 1 kg olur, ağırlık artar',
          'Kütle sıfırlanır',
        ],
        correctIndex: 1,
        explanation: 'Kütle değişmeyen madde miktarıdır (6 kg); yer çekimi azaldığı için ağırlık Ay’da yaklaşık 1/6’ya düşer.',
      },
      {
        id: 'fk-3',
        visualKind: 'energy_ramp',
        prompt: 'Eğik düzlemden aynı yükseklikten bırakılan özdeş araçlardan kum zemindeki cam zemindekine göre daha erken duruyor. Bu deneyde BAĞIMSIZ değişken nedir?',
        paramA: 10,
        paramB: 5,
        tagLabel: 'Hipotez & Değişken Analizi',
        options: [
          'Aracın kütlesi',
          'Zeminin cinsi / sürtünme kuvveti',
          'Bırakılma yüksekliği',
          'Aracın durma mesafesi',
        ],
        correctIndex: 1,
        explanation: 'Araştırmacının farklı tuttuğu koşul (cam vs kum zemin) bağımsız değişkendir; durma mesafesi ise bağımlı değişkendir.',
      },
      {
        id: 'fk-4',
        visualKind: 'energy_ramp',
        prompt: 'Kütleleri eşit iki araçtan hızı diğerinin 2 katı olanın kinetik enerjisi nasıl değişir?',
        paramA: 30,
        paramB: 6,
        tagLabel: 'Kinetik Enerji = Kütle & Sürat',
        options: [
          'Değişmez',
          'Diğerinden daha büyüktür',
          'Yarıya düşer',
          'Sıfır olur',
        ],
        correctIndex: 1,
        explanation: 'Sürati fazla olan aynı kütleli cismin kinetik enerjisi daha fazladır.',
      },
    ],
  },
  {
    id: 'fen-sistemler',
    subject: 'Fen Bilimleri',
    topicName: '3. Ünite: Vücudumuzdaki Sistemler',
    gameTitle: 'Mitoz, Mayoz & Üreme Gelişim Kliniği',
    mechanic: 'memory_match',
    mechanicLabel: 'Hücre & Sistem Eşleştirme',
    description: 'Mitoz ve mayoz bölünme evreleri, aralarındaki farklar ile insanda üreme, büyüme ve gelişme kavramlarını eşleştir.',
    howToPlay: 'Bölünme evresi veya üreme kavramını doğru açıklamasıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'fs-1', left: 'Mitoz Bölünme', right: '2n → 2n · Kalıtsal çeşitlilik yok · Büyüme ve onarım' },
      { id: 'fs-2', left: 'Mayoz Bölünme', right: '2n → n · 4 farklı üreme hücresi · Parça değişimi' },
      { id: 'fs-3', left: 'Krossing Over (Parça Değişimi)', right: 'Mayoz-1’de homolog kromozomların gen alışverişi' },
      { id: 'fs-4', left: 'Zigot → Embriyo → Fetüs', right: 'Döllenme sonrası insanda büyüme ve gelişme sırası' },
      { id: 'fs-5', left: 'Sitokinez (Bitki vs Hayvan)', right: 'Bitkide ara lamel, hayvanda boğumlanma ile bölünme' },
      { id: 'fs-6', left: 'Mayoz-2 Aşaması', right: 'Kardeş kromatitlerin ayrıldığı mitoza benzer aşama' },
    ],
  },
  {
    id: 'fen-isik',
    subject: 'Fen Bilimleri',
    topicName: '4. Ünite: Işığın Kırılması ve Mercekler',
    gameTitle: 'Optik Işın & Mercek Kırılma Oyunu',
    mechanic: 'visual_lab',
    mechanicLabel: 'Optik Laboratuvarı',
    description: 'İnce ve kalın kenarlı mercekler, ışığın soğurulması, renkler ve mercek kullanım alanlarını test et.',
    howToPlay: 'Optik düzenekteki ışın yolunu izle ve kırılma kuralını seç.',
    estimatedMinutes: 3,
    visualChallenges: [
      {
        id: 'fi-1',
        visualKind: 'optics_lens',
        prompt: 'Paralel gelen ışık ışınlarını tek bir ODAK NOKTASINDA toplayan mercek türü hangisidir?',
        paramA: 1,
        paramB: 1,
        tagLabel: 'Işığı Toplar (Yakınsak)',
        options: ['İnce kenarlı mercek', 'Kalın kenarlı mercek', 'Düzlem ayna', 'Tümsek ayna'],
        correctIndex: 0,
        explanation: 'Ortası kenarlarından kalın olan ince kenarlı mercek, paralel ışınları odakta toplar (büyüteç, hipermetrop gözlüğü).',
      },
      {
        id: 'fi-2',
        visualKind: 'optics_lens',
        prompt: 'Gelen ışınları dağıtarak kıran KALIN KENARLI MERCEK hangi göz kusurunun düzeltilmesinde kullanılır?',
        paramA: 2,
        paramB: 2,
        tagLabel: 'Işığı Dağıtır (Iraksak)',
        options: ['Hipermetrop', 'Miyop', 'Renk körlüğü', 'Katarakt'],
        correctIndex: 1,
        explanation: 'Uzağı net görememe (miyop) göz kusuru kalın kenarlı mercek ile düzeltilir.',
      },
      {
        id: 'fi-3',
        visualKind: 'optics_lens',
        prompt: 'Işık az yoğun ortamdan (hava) çok yoğun ortama (su) geçerken nasıl kırılır?',
        paramA: 1,
        paramB: 3,
        tagLabel: 'Hava -> Su Geçişi',
        options: [
          'Normalden uzaklaşarak',
          'Normale yaklaşarak ve hızı azalarak',
          'Hiç kırılmadan geri yansır',
          'Hızı artarak',
        ],
        correctIndex: 1,
        explanation: 'Çok yoğun ortama giren ışığın sürati azalır ve normale yaklaşarak kırılır.',
      },
      {
        id: 'fi-4',
        visualKind: 'optics_lens',
        prompt: 'Kırmızı elma üzerine sadece YEŞİL ışık tutulursa elma hangi renkte görünür?',
        paramA: 2,
        paramB: 1,
        tagLabel: 'Renk Soğurma Deneyi',
        options: ['Kırmızı', 'Yeşil', 'Sarı', 'Siyah'],
        correctIndex: 3,
        explanation: 'Kırmızı elma yeşil ışığı soğurur (yansıtmaz), bu yüzden siyah görünür.',
      },
    ],
  },
  {
    id: 'fen-madde',
    subject: 'Fen Bilimleri',
    topicName: '5. Ünite: Maddenin Doğasına Yolculuk',
    gameTitle: 'Atom, Element, Bileşik & Karışım Laboratuvarı',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Kimya Sınıflandırıcısı',
    description: 'Atomun yapısı, elementler-sembolleri, bileşikler-formülleri ve karışımların ayrılma düzeneklerini sınıflandır.',
    howToPlay: 'Her madde veya parçacık kartını incele ve Element, Bileşik veya Karışım grubuna gönder.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Element', 'Bileşik', 'Karışım'],
    builderItems: [
      {
        id: 'fm-1',
        label: 'Oksijen (O₂) / Demir (Fe)',
        category: 'Element',
        explanation: 'Aynı cins atomlardan oluşan ve sembolle gösterilen saf maddelere element denir.',
      },
      {
        id: 'fm-2',
        label: 'Saf Su (H₂O)',
        category: 'Bileşik',
        explanation: 'Farklı cins atomların belirli oranlarda birleştiği formüllü saf maddedir.',
      },
      {
        id: 'fm-3',
        label: 'Tuzlu Su (Buharlaştırma ile ayrılır)',
        category: 'Karışım',
        explanation: 'Homojen bir karışımdır (çözelti); buharlaştırma ile ayrılabilir.',
      },
      {
        id: 'fm-4',
        label: 'Sofra Tuzu (NaCl)',
        category: 'Bileşik',
        explanation: 'Sodyum ve klor atomlarından oluşan saf bileşiktir.',
      },
      {
        id: 'fm-5',
        label: 'Altın (Au) & Cıva (Hg)',
        category: 'Element',
        explanation: 'Tek cins atom içeren ve sembollerle ifade edilen saf elementlerdir.',
      },
      {
        id: 'fm-6',
        label: 'Zeytinyağı + Su (Ayırma Hunisi)',
        category: 'Karışım',
        explanation: 'Yoğunluk farkıyla ayırma hunisi kullanılarak ayrılan heterojen karışımdır.',
      },
    ],
  },
  {
    id: 'fen-elektrik',
    subject: 'Fen Bilimleri',
    topicName: '6. Ünite: Elektriklenme',
    gameTitle: 'Elektrik Yükleri, Elektroskop & Topraklama',
    mechanic: 'true_false_sprint',
    mechanicLabel: 'Elektrostatik Sprinti',
    description: 'Elektrik yükleri, elektroskop yaprak hareketleri, sürtünme-dokunma-etki ile elektriklenme ve topraklama.',
    howToPlay: 'Her deney ifadesi için Doğru veya Yanlış butonuna tıkla.',
    estimatedMinutes: 2,
    sprintStatements: [
      {
        id: 'fe-1',
        statement: 'Aynı cins elektrik yükleri (+ ile + veya − ile −) birbirini iter.',
        isTrue: true,
        explanation: 'Doğru! Aynı yükler birbirini iter, zıt yükler birbirini çeker.',
      },
      {
        id: 'fe-2',
        statement: 'Ebonit (plastik) çubuk yün kumaşa sürtüldüğünde ebonit çubuk pozitif (+) yüklenir.',
        isTrue: false,
        explanation: 'Yanlış! Yün kumaştan ebonit çubuğa eksi yük geçtiği için ebonit çubuk negatif (−) yüklenir.',
      },
      {
        id: 'fe-3',
        statement: 'Topraklama, cisimlerde biriken fazla elektrik yükünün güvenli şekilde nötrlenmesini sağlar.',
        isTrue: true,
        explanation: 'Doğru! Paratoner ve elektrikli cihazlardaki topraklama hattı güvenliği sağlar.',
      },
      {
        id: 'fe-4',
        statement: 'Nötr bir elektroskoba yüklü bir cisim yaklaştırıldığında elektroskopun yaprakları açılır.',
        isTrue: true,
        explanation: 'Doğru! Etki ile elektriklenme sonucu yapraklarda aynı cins yük toplanır ve yapraklar açılır.',
      },
      {
        id: 'fe-5',
        statement: 'Cam çubuk ipek kumaşa sürtüldüğünde cam çubuk pozitif (+) yükle yüklenir.',
        isTrue: true,
        explanation: 'Doğru! Cam çubuktan ipek kumaşa eksi yük geçtiği için cam çubuk (+) yüklenir.',
      },
    ],
  },
  {
    id: 'fen-surdurulebilir',
    subject: 'Fen Bilimleri',
    topicName: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
    gameTitle: 'Geri Dönüşüm & Enerji Tasarrufu Laboratuvarı',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Hipotez & Değişken Quizi',
    description: 'Evsel atıklar, geri dönüşüm, enerji tasarrufu ve değişken belirleme deney sorularını çöz.',
    howToPlay: 'Her sürdürülebilir yaşam deneyinde bağımlı/bağımsız değişkeni veya doğru çıkarımı seç.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'fsy-1',
        question: 'Bir okulda koridorlara hareket sensörlü LED lamba takılarak önceki ay ile elektrik faturası karşılaştırılıyor. Bu deneyin BAĞIMLI değişkeni nedir?',
        options: [
          'Lamba türü (sensörlü LED vs klasik)',
          'Tüketilen aylık elektrik enerjisi miktarı',
          'Okuldaki derslik sayısı',
          'Gündüz süresi',
        ],
        correctIndex: 1,
        explanation: 'Lamba türü değiştirilerek (bağımsız değişken) sonucunda ölçülen elektrik tüketimi bağımlı değişkendir.',
      },
      {
        id: 'fsy-2',
        question: 'Alüminyum içecek kutularını geri dönüştürmek ham cevherden üretime göre %95 enerji tasarrufu sağlar. Bu veriden hangi bilimsel çıkarım yapılır?',
        options: [
          'Alüminyum atıklar yakılmalıdır',
          'Metallerin geri kazanımı hem doğal kaynakları hem enerjiyi büyük ölçüde korur',
          'Sadece cam atıklar geri dönüştürülebilir',
          'Evsel atık yağlar lavaboya dökülmelidir',
        ],
        correctIndex: 1,
        explanation: 'Geri dönüşüm ham madde ve enerji tasarrufu sağlayarak çevre kirliliğini azaltır.',
      },
      {
        id: 'fsy-3',
        question: 'Aşağıdaki evsel atıklardan hangisi geri dönüşüm kutusu yerine tehlikeli/özel atık toplama noktasına bırakılmalıdır?',
        options: ['Temiz kâğıt defter', 'Cam şişe', 'Atık pil ve kızartma yağı', 'Karton koli'],
        correctIndex: 2,
        explanation: 'Atık piller ve bitkisel atık yağlar su ve toprağa karışmamalı, özel toplama kutularına atılmalıdır.',
      },
      {
        id: 'fsy-4',
        question: 'Güneş ve rüzgâr enerjisi yatırımları artan bir şehirde en önemli çevresel kazanım aşağıdakilerden hangisidir?',
        options: [
          'Fosil yakıt kaynaklı sera gazı salımının azalması',
          'Kömür tüketiminin artması',
          'Hava kirliliğinin hızlanması',
          'Su kaynaklarının kirlenmesi',
        ],
        correctIndex: 0,
        explanation: 'Yenilenebilir temiz enerji kaynakları karbon salımını ve hava kirliliğini azaltır.',
      },
    ],
  },

  // =====================================================================
  // 3. TÜRKÇE (6 TEMA -> SIRALI 6 KONU, HER KONUDA 3 OYUN)
  // =====================================================================
  {
    id: 'tur-tema-1-gelisim',
    subject: 'Türkçe',
    topicName: '1. Tema: Hayat Boyu Gelişim',
    gameTitle: 'Sözcükte Anlam & Fiil Özellikleri Labı',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Anlam & Fiil Türleri',
    description:
      'Gerçek, mecaz ve terim anlamlı sözcükler, ana düşünce-yardımcı düşünce ile iş (kılış), oluş ve durum fiillerini ayırt et.',
    howToPlay: 'Cümleyi incele ve sözcük veya fiil özelliğine göre doğru kategori kutusuna gönder.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['İş (Kılış) Fiili', 'Oluş & Durum Fiili', 'Mecaz / Terim Anlam'],
    builderItems: [
      {
        id: 'tt1-1',
        label: '“Günlük planlarını deftere özenle yazdı.”',
        category: 'İş (Kılış) Fiili',
        explanation: '“Neyi yazdı?” (planlarını) sorusuna yanıt verdiği için iş (kılış) fiilidir.',
      },
      {
        id: 'tt1-2',
        label: '“Sonbaharda yapraklar sarardı; kedi sobada uyudu.”',
        category: 'Oluş & Durum Fiili',
        explanation: '“Sarardı” kendiliğinden değişim (oluş), “uyudu” nesne almayan (durum) fiildir.',
      },
      {
        id: 'tt1-3',
        label: '“Öğretmenin sıcak yaklaşımı ve oyunun 2. perdesi”',
        category: 'Mecaz / Terim Anlam',
        explanation: '“Sıcak yaklaşım” mecaz anlamlı, “oyunun perdesi” tiyatro terimi anlamlıdır.',
      },
      {
        id: 'tt1-4',
        label: '“Yarışmacı tüm soruları doğru yanıtladı.”',
        category: 'İş (Kılış) Fiili',
        explanation: '“Neyi yanıtladı?” (tüm soruları) nesne alabildiği için iş fiilidir.',
      },
      {
        id: 'tt1-5',
        label: '“Demir kapı nemden paslandı; akşam balkonda oturdu.”',
        category: 'Oluş & Durum Fiili',
        explanation: '“Paslandı” oluş fiili, “oturdu” durum fiilidir.',
      },
      {
        id: 'tt1-6',
        label: '“Bu acı sözlerden sonra salondaki hava gerildi.”',
        category: 'Mecaz / Terim Anlam',
        explanation: '“Acı söz” ve “havanın gerilmesi” mecaz anlamlı ifadelerdir.',
      },
    ],
  },
  {
    id: 'tur-tema-2-hilal',
    subject: 'Türkçe',
    topicName: '2. Tema: Bir Hilal Uğruna',
    gameTitle: 'Anlam İlişkileri, Kip & Kişi Eşleştirme',
    mechanic: 'memory_match',
    mechanicLabel: 'Kip & Anlam Kartları',
    description:
      'Eş, zıt ve eş sesli sözcük ilişkileri ile haber-dilek kiplerini ve kişi eklerini doğru örneklerle eşleştir.',
    howToPlay: 'İki kart açarak kavram veya cümleyi doğru dil bilgisi/anlam karşılığıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'tt2-1', left: 'hürriyet ↔ özgürlük / savaş ↔ barış', right: 'Eş anlamlı ve Zıt anlamlı sözcükler' },
      { id: 'tt2-2', left: '“gül” (çiçek / gülmek) ve “yüz” (sayı / yüzmek)', right: 'Eş sesli (sesteş) sözcükler' },
      { id: 'tt2-3', left: '“İstiklal Marşı’nı Tacettin Dergâhı’nda yazmıştır.”', right: 'Duyulan geçmiş zaman (Haber kipi)' },
      { id: 'tt2-4', left: '“Değerlerimizi gelecek kuşaklara aktaralım.”', right: 'İstek kipi (-a), 1. çoğul kişi (Dilek kipi)' },
      { id: 'tt2-5', left: '“Cumhuriyet kurucularını saygıyla anmalısınız.”', right: 'Gereklilik kipi (-malı), 2. çoğul kişi' },
      { id: 'tt2-6', left: '“Tarihini bilen nesiller geleceğe sağlam yürür.”', right: 'Geniş zaman (-r), 3. tekil kişi' },
    ],
  },
  {
    id: 'tur-tema-3-iletisim',
    subject: 'Türkçe',
    topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
    gameTitle: 'Cümle İlişkileri, Kip Kayması & Fiilde Yapı Quizi',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Cümle & Fiil Yapısı',
    description:
      'Neden-sonuç, amaç-sonuç ve koşul cümleleri, fiillerde anlam (zaman) kayması ve basit-türemiş-birleşik fiilleri çöz.',
    howToPlay: 'Soruyu dikkatle oku ve en doğru dil bilgisi veya anlam seçeneğini işaretle.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'tt3-1',
        question: 'Aşağıdaki cümlelerin hangisinde AMAÇ-SONUÇ ilişkisi vardır?',
        options: [
          'Dikkatle dinlediği için herkesçe sevildi.',
          'Empati kurarsan arkadaşlıkların güçlenir.',
          'Kırgınlığını anlatmak üzere arkadaşının yanına gitti.',
          'Sesini yükselttiğinden etkisi azaldı.',
        ],
        correctIndex: 2,
        explanation: '“Anlatmak üzere” hedef bildirdiği için amaç-sonuç cümlesidir.',
      },
      {
        id: 'tt3-2',
        question: 'Aşağıdaki cümlelerin hangisinde FİİLDE ANLAM (ZAMAN) KAYMASI vardır?',
        options: [
          'Şu an grup çalışması yapıyoruz.',
          'Yarın sabah erkenden dedemleri ziyarete gidiyoruz.',
          'Dün arkadaşımla konuştum.',
          'Haftaya geziye katılacağız.',
        ],
        correctIndex: 1,
        explanation: '“Yarın ... gidiyoruz” cümlesinde şimdiki zaman (-yor), gelecek zaman yerine kullanılmıştır.',
      },
      {
        id: 'tt3-3',
        question: 'Aşağıdaki cümlelerin hangisinde yüklem BASİT FİİLDİR?',
        options: [
          'Yüzünde bir tebessüm belirdi.',
          'Tüm soruları içtenlikle yanıtladı.',
          'Toplantıdan sonra bütün sınıf evine gitti.',
          'Tartışmanın ardından hemen gönlünü aldı.',
        ],
        correctIndex: 2,
        explanation: '“Git-ti” yapım eki almadığı için basit fiildir.',
      },
      {
        id: 'tt3-4',
        question: 'Aşağıdakilerin hangisinde KURALLI (ÖZEL) BİRLEŞİK FİİL kullanılmıştır?',
        options: [
          'Bize her konuda yardım etti.',
          'Bu ağır koliyi tek başına yukarı çıkarabildi.',
          'Hediyeyi görünce çok sevindi.',
          'Arkadaşının sözüne hak verdi.',
        ],
        correctIndex: 1,
        explanation: '“Çıkar-a-bildi” (-ebilmek) yeterlik bildiren kurallı birleşik fiildir.',
      },
    ],
  },
  {
    id: 'tur-tema-4-sanat',
    subject: 'Türkçe',
    topicName: '4. Tema: Türk Sanatı',
    gameTitle: 'Deyim, Atasözü, Söz Sanatları & Ek Fiil Atölyesi',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Sanat & Ek Fiil',
    description:
      'Deyim-atasözü ayrımı, kişileştirme-konuşturma-benzetme-abartma söz sanatları ile ek fiilin iki görevini pekiştir.',
    howToPlay: 'Sanat ve ek fiil sorularını yanıtla, yüksek seri puanı topla.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'tt4-1',
        question: '“Çinilerdeki laleler rüzgârla fısıldaşıp ustaları selamlıyordu.” cümlesinde hangi söz sanatı vardır?',
        options: ['Abartma', 'Kişileştirme (Teşhis)', 'Karşıtlık', 'Benzetme'],
        correctIndex: 1,
        explanation: 'İnsana özgü fısıldaşma ve selamlama özellikleri lalelere verilmiştir.',
      },
      {
        id: 'tt4-2',
        question: '“Küçük kara kalem kâğıda dönüp: ‘Sabırla yazarsan iz bırakırız.’ dedi.” cümlesindeki söz sanatı hangisidir?',
        options: ['Konuşturma (İntak)', 'Abartma (Mübalağa)', 'Karşıtlık (Tezat)', 'Yalnızca Benzetme'],
        correctIndex: 0,
        explanation: 'İnsan dışı varlığın doğrudan konuşturulması konuşturma (intak) sanatıdır.',
      },
      {
        id: 'tt4-3',
        question: 'Aşağıdakilerin hangisinde EK FİİL, isim soylu bir sözcüğü yüklem yapma görevindedir?',
        options: [
          'Usta ressam her sabah atölyeye giderdi.',
          'Bu tarihî konağın ahşap oymaları gerçekten çok zarifti.',
          'Öğrenciler sergiyi merakla geziyormuş.',
          'Erken gelirsen ön sırada oturursun.',
        ],
        correctIndex: 1,
        explanation: '“Zarif-ti” (zarif idi) sıfatı yüklem yaparak ek fiilin birinci görevini yerine getirir.',
      },
      {
        id: 'tt4-4',
        question: '“Dedem gençliğinde saz çalmayı çok severmiş.” cümlesindeki ek fiilli çekim hangisidir?',
        options: [
          'Şimdiki zamanın hikâyesi',
          'Geniş zamanın rivayeti',
          'Gelecek zamanın hikâyesi',
          'Geniş zamanın şartı',
        ],
        correctIndex: 1,
        explanation: '“Sev-er-miş” = geniş zaman (-er) + ek fiilin rivayeti (imiş).',
      },
    ],
  },
  {
    id: 'tur-tema-5-okuma',
    subject: 'Türkçe',
    topicName: '5. Tema: Okuma Kültürü',
    gameTitle: 'Metin Türleri, Anlatım Yolları & Zarflar Avı',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Türler & Zarflar',
    description:
      'Hikâye, masal, fabl, roman türleri, anlatım biçimleri, düşünceyi geliştirme yolları ve zarf çeşitlerini (durum, zaman, miktar, yer-yön, soru) sınıflandır.',
    howToPlay: 'Örneği incele; metin türü, anlatım yolu veya zarf grubuna yerleştir.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Metin Türü & Anlatım Yolu', 'Durum / Zaman / Miktar Zarfı', 'Yer-Yön / Soru Zarfı'],
    builderItems: [
      {
        id: 'tt5-1',
        label: 'Hayvanların konuşturulup ders verdiği eser: Fabl',
        category: 'Metin Türü & Anlatım Yolu',
        explanation: 'Fabl türünde hayvan ve bitkiler konuşturularak ahlaki öğüt verilir.',
      },
      {
        id: 'tt5-2',
        label: '“Kitaplık, insanlığın hafızasıdır.” (Tanımlama) + Tanık Gösterme',
        category: 'Metin Türü & Anlatım Yolu',
        explanation: '“Nedir?” sorusuna yanıt veren cümle tanımlama; alıntı söz ise tanık göstermedir.',
      },
      {
        id: 'tt5-3',
        label: '“Metni sessizce okudu; oldukça kalın romanı her gece bitirdi.”',
        category: 'Durum / Zaman / Miktar Zarfı',
        explanation: '“Sessizce” durum, “oldukça” miktar, “her gece” zaman zarfıdır.',
      },
      {
        id: 'tt5-4',
        label: '“Okul bahçesinden hızla dışarı çıktı.” (eksiz yer-yön)',
        category: 'Yer-Yön / Soru Zarfı',
        explanation: '“Dışarı” sözcüğü çekim eki almadan fiili etkilediği için yer-yön zarfıdır.',
      },
      {
        id: 'tt5-5',
        label: '“Yazar bu romanı yazmaya ne zaman karar vermiş?”',
        category: 'Yer-Yön / Soru Zarfı',
        explanation: '“Ne zaman” eylemin zamanını sorduğu için soru zarfıdır.',
      },
      {
        id: 'tt5-6',
        label: '“Sayfa sayfa okuru içine çekiyor.” (durum zarfı)',
        category: 'Durum / Zaman / Miktar Zarfı',
        explanation: '“Nasıl çekiyor?” sorusunu yanıtlayan “sayfa sayfa” durum zarfıdır.',
      },
    ],
  },
  {
    id: 'tur-tema-6-hak',
    subject: 'Türkçe',
    topicName: '6. Tema: Hak ve Sorumluluklar',
    gameTitle: 'Örtülü Anlam, Yazım-Noktalama & Anlatım Bozukluğu Sprinti',
    mechanic: 'true_false_sprint',
    mechanicLabel: 'Doğru / Yanlış Sprinti',
    description:
      'Örtülü anlam çıkarımları, yazım kuralları, noktalama işaretleri ve anlama dayalı anlatım bozukluklarını hızlıca doğrula.',
    howToPlay: 'Önermedeki dil, yazım veya anlatım bilgisini değerlendirip DOĞRU ya da YANLIŞ seç.',
    estimatedMinutes: 3,
    sprintStatements: [
      {
        id: 'tt6-1',
        statement: '“Kardeşim artık çevre konusunda daha duyarlı.” cümlesinde “eskiden daha az duyarlı olduğu” örtülü anlamı vardır.',
        isTrue: true,
        explanation: 'Doğru! “Artık” ve “daha” sözcükleri önceki durumla örtülü karşılaştırma yapar.',
      },
      {
        id: 'tt6-2',
        statement: '“Ödünç aldığı kitabı zamanında geri iade etti.” cümlesinde anlatım bozukluğu yoktur.',
        isTrue: false,
        explanation: 'Yanlış! “İade etmek” zaten geri vermek anlamına geldiği için “geri” sözcüğü gereksizdir.',
      },
      {
        id: 'tt6-3',
        statement: '“Başkan seçilen aday, kesinlikle bu görevi yürütebilir.” cümlesinde anlamca çelişen ifadeler anlatım bozukluğu yaratmıştır.',
        isTrue: true,
        explanation: 'Doğru! “Kesinlikle” (kesinlik) ile “yürütebilir” (olasılık) anlamca çelişir.',
      },
      {
        id: 'tt6-4',
        statement: '“Market ürünlerinin fiyatları pahalılaştı.” ifadesi doğru bir kullanımdır; “pahalı” yerine “yüksek” yazmaya gerek yoktur.',
        isTrue: false,
        explanation: 'Yanlış! Ürün pahalı olur, fiyat ise yüksek olur (“Fiyatlar yükseldi” denmelidir).',
      },
      {
        id: 'tt6-5',
        statement: '“Haklarımızı bilmeliyiz; sorumluluklarımızı ise asla unutmamalıyız.” cümlesinde noktalı virgül (;) ve “ağır ağır” ikilemesinin ayrı yazımı doğrudur.',
        isTrue: true,
        explanation: 'Doğru! Noktalı virgül sıralı cümleleri ayırmada doğru kullanılmıştır.',
      },
    ],
  },

  // =====================================================================
  // 4. SOSYAL BİLGİLER (6 KONU -> 6 AYRI OYUN)
  // =====================================================================
  {
    id: 'sos-iletisim',
    subject: 'Sosyal Bilgiler',
    topicName: 'Birlikte Yaşamak',
    gameTitle: 'Etkili İletişim & Medya Okuryazarlığı',
    mechanic: 'interactive_builder',
    mechanicLabel: 'İletişim & Medya',
    description: 'Ben Dili, empati, kitle iletişim araçları ve medya okuryazarlığı örneklerini sınıflandır.',
    howToPlay: 'Günlük iletişim veya medya örneğini oku ve doğru kategoriye yerleştir.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Ben Dili, Empati & Medya Okuryazarlığı', 'Sen Dili & İletişim Engeli'],
    builderItems: [
      {
        id: 'si-1',
        label: '“Ders çalışırken gürültü olunca odaklanamıyorum ve üzülüyorum.”',
        category: 'Ben Dili, Empati & Medya Okuryazarlığı',
        explanation: 'Kişiliği suçlamadan kendi duygusunu ifade eden Ben Dilidir.',
      },
      {
        id: 'si-2',
        label: '“Sen zaten hiç söz dinlemezsin, hep tembellik yapıyorsun!”',
        category: 'Sen Dili & İletişim Engeli',
        explanation: 'Suçlayıcı ve genelleme içeren Sen Dilidir.',
      },
      {
        id: 'si-3',
        label: '“Haberi paylaşmadan önce resmî kaynaktan doğruluyorum.”',
        category: 'Ben Dili, Empati & Medya Okuryazarlığı',
        explanation: 'Bilinçli medya okuryazarlığının temel adımıdır.',
      },
      {
        id: 'si-4',
        label: '“Herkes senin yüzünden geç kaldı!”',
        category: 'Sen Dili & İletişim Engeli',
        explanation: 'Karşı tarafı savunmaya iten yargılayıcı Sen Dilidir.',
      },
      {
        id: 'si-5',
        label: '“Kendimi senin yerine koyduğumda neden heyecanlandığını anlıyorum.”',
        category: 'Ben Dili, Empati & Medya Okuryazarlığı',
        explanation: 'Empati kurarak sağlıklı iletişim köprüsü oluşturur.',
      },
      {
        id: 'si-6',
        label: '“İzinsiz fotoğraf paylaşıp özel hayatın gizliliğini ihlal etmek”',
        category: 'Sen Dili & İletişim Engeli',
        explanation: 'Kitle iletişim özgürlüğü özel hayatın gizliliğini ihlal etmemelidir.',
      },
    ],
  },
  {
    id: 'sos-miras',
    subject: 'Sosyal Bilgiler',
    topicName: 'Ortak Mirasımız',
    gameTitle: 'Osmanlı, Rönesans & Bilginler Eşleştirme',
    mechanic: 'memory_match',
    mechanicLabel: 'Tarihsel Empati Kartları',
    description: 'Osmanlı’nın kuruluş-yükselmesi, Avrupa’daki uyanış (Rönesans, Reform, Coğrafi Keşifler) ve Türk-İslam bilginlerini eşleştir.',
    howToPlay: 'Tarihi kavram veya ferman örneğini doğru açıklamasıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'sm-1', left: 'İskân Politikası (Ferman)', right: 'Rumeli’ye Türkmen yerleştirerek üretim ve güvenliği sağlama' },
      { id: 'sm-2', left: 'İstimalet (Hoşgörü) Siyaseti', right: 'Fethedilen yerlerde din, ibadet ve ticaret özgürlüğü tanıma' },
      { id: 'sm-3', left: 'Fatih Sultan Mehmet (1453)', right: 'İstanbul’un fethi ile yeni bir çağın başlaması' },
      { id: 'sm-4', left: 'Rönesans & Reform', right: 'Avrupa’da bilim, sanat ve düşüncede özgürleşme hareketi' },
      { id: 'sm-5', left: 'Coğrafi Keşifler', right: 'Okyanus limanlarının yükselip İpek/Baharat Yolunun önem kaybetmesi' },
      { id: 'sm-6', left: 'Lale Devri (1718–1730)', right: 'İlk Türk matbaası ve batıya açılan kültürel yenilikler' },
    ],
  },
  {
    id: 'sos-dunya',
    subject: 'Sosyal Bilgiler',
    topicName: 'Evimiz Dünya',
    gameTitle: 'Harita, Nüfus Piramidi & Göç Analizi',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Harita & Vaka Analizi',
    description: 'Türkiye’de nüfus dağılışı, nüfus piramidi okuma, göç neden-sonuçları ve yerleşme özgürlüğü vakalarını çöz.',
    howToPlay: 'Harita ve nüfus senaryolarını inceleyerek doğru seçeneği işaretle.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'sd-1',
        question: 'Haritada Çukurova ve Marmara çevresinin çok sık nüfuslu olmasında en belirleyici faktörler hangileridir?',
        options: [
          'Yüksek dağlar ve sert soğuk',
          'Verimli tarım toprakları, sanayi, ılıman iklim ve ulaşım',
          'Ormanların tamamen yok olması',
          'Volkanik patlamalar',
        ],
        correctIndex: 1,
        explanation: 'Verimli ovalar, sanayi ve gelişmiş ulaşım yerleşmeyi ve nüfus yoğunluğunu artırır.',
      },
      {
        id: 'sd-2',
        question: 'Bir ülkenin nüfus piramidinin tabanı giderek daralıyor, 65+ yaş oranı artıyorsa aşağıdakilerden hangisi beklenir?',
        options: [
          'Genç iş gücü açığı ve yaşlı nüfus bakım ihtiyacının artması',
          'Doğum oranlarının hızla yükselmesi',
          'İlkokul sayısının yetersiz kalması',
          'Kırsal nüfusun iki katına çıkması',
        ],
        correctIndex: 0,
        explanation: 'Tabanı daralan piramitlerde doğum oranı azalmış, ortanca yaş yükselmiştir.',
      },
      {
        id: 'sd-3',
        question: 'Tarım işçilerinin hasat döneminde geçici olarak başka illere gitmesi hangi göç türüdür?',
        options: ['Mevsimlik göç', 'Dış göç', 'Zorunlu göç', 'Beyin göçü'],
        correctIndex: 0,
        explanation: 'Yılın belirli aylarında tarım veya turizm amacıyla yapılan geçici göç mevsimlik göçtür.',
      },
      {
        id: 'sd-4',
        question: 'Anayasa ile güvence altına alınan yerleşme ve seyahat özgürlüğü hangi durumda sınırlandırılabilir?',
        options: [
          'Hiçbir durumda sınırlandırılamaz',
          'Salgın hastalık veya kamu güvenliği/suç işlenmesini önleme gibi kanuni hallerde',
          'Hafta sonları tatil olduğu için',
          'Sadece hava yağmurlu olduğunda',
        ],
        correctIndex: 1,
        explanation: 'Anayasaya göre salgın hastalık, suç önleme veya kamu mallarını koruma amaçlı yasal sınırlama yapılabilir.',
      },
    ],
  },
  {
    id: 'sos-bilim',
    subject: 'Sosyal Bilgiler',
    topicName: 'Teknoloji ve Sosyal Bilimler',
    gameTitle: 'Bilimin Öncüleri, Dijital Etik & Küresel Çözüm',
    mechanic: 'memory_match',
    mechanicLabel: 'Bilim & Etik Kartları',
    description: 'Bilimin öncüleri, dijital dünyada telif/etik kuralları ve küresel sorunlara çözüm yaklaşımlarını eşleştir.',
    howToPlay: 'Bilim insanını veya etik kavramı doğru açıklamasıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'sb-1', left: 'Harezmi', right: 'Cebir biliminin kurucusu ve sıfır (0) rakamı' },
      { id: 'sb-2', left: 'İbn-i Sina', right: 'El-Kanun fi’t-Tıb eseriyle tıp öncüsü' },
      { id: 'sb-3', left: 'Cezeri', right: 'İlk robotik sistemler ve sibernetiğin öncüsü' },
      { id: 'sb-4', left: 'Piri Reis', right: 'Dünya haritası ve Kitab-ı Bahriye' },
      { id: 'sb-5', left: 'Kaynakça & Telif Etiği', right: 'Araştırmada eser sahibine atıf yapma sorumluluğu' },
      { id: 'sb-6', left: 'İklim & Temiz Su Eylemi', right: 'Küresel sorunlara bilimsel ve ortak çözüm üretme' },
    ],
  },
  {
    id: 'sos-ekonomi',
    subject: 'Sosyal Bilgiler',
    topicName: 'Hayatımızdaki Ekonomi',
    gameTitle: 'Üretim, Vakıf & Meslek Terimleri Avı',
    mechanic: 'word_puzzle',
    mechanicLabel: 'Ekonomi Kelime Avı',
    description: 'Ahilik teşkilatı, vakıf kültürü, tarım ve dijital ekonomi kavramlarını ipuçlarıyla çöz.',
    howToPlay: 'Harf kutularına dokunarak ekonomik kavramı ortaya çıkar.',
    estimatedMinutes: 3,
    wordRounds: [
      {
        id: 'se-1',
        word: 'AHİLİK',
        clue: 'Selçuklu ve Osmanlı’da esnaf dayanışması, kalite kontrolü ve meslek eğitimi sağlayan teşkilat.',
        extraHint: '6 harfli, A ile başlar.',
      },
      {
        id: 'se-2',
        word: 'VAKIF',
        clue: 'İhtiyaç sahiplerine yardım etmek ve toplumsal fayda sağlamak amacıyla hayırseverlerin kurduğu kurum.',
        extraHint: '5 harfli, V ile başlar.',
      },
      {
        id: 'se-3',
        word: 'TIMAR',
        clue: 'Osmanlı’da devlet topraklarının hizmet karşılığı askerlere ve yöneticilere tahsis edilmesi sistemi.',
        extraHint: '5 harfli, T ile başlar.',
      },
      {
        id: 'se-4',
        word: 'GİRİŞİMCİ',
        clue: 'Yeni fikirlerle üretim veya hizmet başlatan, risk alıp değer üreten kişi.',
        extraHint: '9 harfli, G ile başlar.',
      },
    ],
  },
  {
    id: 'sos-demokrasi',
    subject: 'Sosyal Bilgiler',
    topicName: 'Yaşayan Demokrasimiz',
    gameTitle: 'Demokrasi & Yurttaşlık Hız Arenası',
    mechanic: 'true_false_sprint',
    mechanicLabel: 'Demokrasi Sprinti',
    description: 'Demokrasi tarihimiz, Magna Carta, sivil toplum kuruluşları ve temel haklarla ilgili ifadeleri yanıtla.',
    howToPlay: 'İfadenin doğru mu yanlış mı olduğunu hızlıca seç!',
    estimatedMinutes: 2,
    sprintStatements: [
      {
        id: 'sde-1',
        statement: 'Demokrasinin temel ilkelerinden biri “millî egemenlik”, yani yönetme yetkisinin halka ait olmasıdır.',
        isTrue: true,
        explanation: 'Doğru! Egemenlik kayıtsız şartsız milletindir.',
      },
      {
        id: 'sde-2',
        statement: 'Cumhuriyet döneminde kadınlara milletvekili seçme ve seçilme hakkı 1934 yılında verilmiştir.',
        isTrue: true,
        explanation: 'Doğru! Türk kadını 1930’da belediye, 1933’te muhtarlık, 1934’te milletvekili seçme-seçilme hakkını kazanmıştır.',
      },
      {
        id: 'sde-3',
        statement: 'Sivil toplum kuruluşları (STK) devlet bütçesinden kâr elde etmek için çalışan ticari şirketlerdir.',
        isTrue: false,
        explanation: 'Yanlış! TEMA, Kızılay, LÖSEV gibi STK’lar gönüllülük esasına göre toplumsal fayda için çalışır.',
      },
      {
        id: 'sde-4',
        statement: 'Seçimlerde her vatandaşın eşit oy hakkına sahip olması “Eşitlik” ilkesinin gereğidir.',
        isTrue: true,
        explanation: 'Doğru! Her bireyin oyu eşittir.',
      },
      {
        id: 'sde-5',
        statement: '23 Nisan 1920’de TBMM’nin açılmasıyla halk iradesi yönetim merkezine taşınmıştır.',
        isTrue: true,
        explanation: 'Doğru! TBMM millî egemenliğin somut göstergesidir.',
      },
    ],
  },

  // =====================================================================
  // 5. İNGİLİZCE A2.3 (8 TEMA -> 8 AYRI OYUN)
  // =====================================================================
  {
    id: 'ing-school',
    subject: 'İngilizce',
    topicName: 'School Life & Education',
    gameTitle: 'School Clubs & Celebrations Reading Lab',
    mechanic: 'boss_quiz',
    mechanicLabel: 'A2.3 Reading & Dialogue',
    description: 'School Life & Education: Okul kulüpleri, millî bayram hazırlıkları, diyalog tamamlama ve "NOT correct" çıkarım soruları.',
    howToPlay: 'Durum bazlı diyaloğu tamamla veya afişe göre doğru olmayan seçeneği bul.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'isc-1',
        question: 'Maya: "Which school club do you want to join? We also need help for the Republic Day hall decorations." Emre: "______"',
        options: [
          'I’d like to join the Science Club, and let’s prepare the flags together!',
          'No, I graduated from university last year.',
          'Dinosaurs became extinct millions of years ago.',
          'Turn left at the post office and go straight.',
        ],
        correctIndex: 0,
        explanation: 'Emre hem okul kulübü seçimini söyler hem 29 Ekim hazırlığına katılmayı önerir.',
      },
      {
        id: 'isc-2',
        question: 'POSTER: "Robotics Club: Tuesdays 15:30 (Free) · Chess Club: Fridays 15:00 in Library · Register by Friday." Which is NOT correct?',
        options: [
          'Robotics Club is free of charge.',
          'Chess Club meets in the library.',
          'Students must register by Friday.',
          'Students can register next month.',
        ],
        correctIndex: 3,
        explanation: 'Afişte "Register by Friday" yazdığı için gelecek ay kayıt yapılabilir ifadesi yanlıştır.',
      },
      {
        id: 'isc-3',
        question: 'You ______ respect your classmates and listen carefully during club presentations.',
        options: ['mustn’t', 'should', 'didn’t', 'won’t'],
        correctIndex: 1,
        explanation: 'Tavsiye ve olumlu okul davranışı için "should" kullanılır.',
      },
      {
        id: 'isc-4',
        question: 'On 23 April National Sovereignty and Children’s Day, students ______ poems and folk dances.',
        options: ['performed', 'perform', 'are sleeping', 'hunted'],
        correctIndex: 1,
        explanation: 'Her yıl yapılan genel kutlama alışkanlığı Present Simple ("perform") ile anlatılır.',
      },
    ],
  },
  {
    id: 'ing-classroom',
    subject: 'İngilizce',
    topicName: 'Classroom Life & Learning',
    gameTitle: 'Project Planning & Study Chart Builder',
    mechanic: 'memory_match',
    mechanicLabel: 'A2.3 Study & Numbers',
    description: 'Classroom Life & Learning: Proje planlama adımları, sayılar, grafik okuma ve Simple Past eşleştirmeleri.',
    howToPlay: 'İngilizce sınıf ve proje planlama ifadesini doğru açıklamasıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'icl-1', left: 'First, collect data', right: 'İlk olarak veri topla' },
      { id: 'icl-2', left: 'Draw a bar chart', right: 'Sütun grafiği çizmek' },
      { id: 'icl-3', left: 'Prepare the presentation', right: 'Sunumu hazırlamak' },
      { id: 'icl-4', left: 'Forty-five percent (45%)', right: 'Yüzde kırk beş oranı' },
      { id: 'icl-5', left: 'We checked our notes yesterday.', right: 'Simple Past: Dün notlarımızı kontrol ettik.' },
      { id: 'icl-6', left: 'Pay attention to deadlines', right: 'Teslim tarihlerine dikkat etmek' },
    ],
  },
  {
    id: 'ing-personal',
    subject: 'İngilizce',
    topicName: 'Personal Life & Well-Being',
    gameTitle: 'Healthy Habits & Screen Balance Sprint',
    mechanic: 'true_false_sprint',
    mechanicLabel: 'A2.3 Well-Being Sprint',
    description: 'Personal Life & Well-Being: Sağlıklı yaşam, dengeli teknoloji kullanımı, Should/Must ve Comparatives.',
    howToPlay: 'İngilizce sağlık/teknoloji ifadesi ve çıkarımı doğruysa TRUE, yanlışsa FALSE seç.',
    estimatedMinutes: 2,
    sprintStatements: [
      {
        id: 'ipe-1',
        statement: '"You shouldn’t spend more than two hours on recreational screens before sleeping." sağlıklı bir tavsiyedir.',
        isTrue: true,
        explanation: 'True! Uyku öncesi ekran süresini sınırlamak sağlıklı yaşam ilkesidir.',
      },
      {
        id: 'ipe-2',
        statement: '"Fresh vegetables are unhealthier than sugary fast food."',
        isTrue: false,
        explanation: 'False! Taze sebzeler şekerli hazır gıdalardan daha sağlıklıdır (healthier than).',
      },
      {
        id: 'ipe-3',
        statement: '"If you exercise regularly, you feel more energetic." cümlesi Type 0 If Clause yapısıdır.',
        isTrue: true,
        explanation: 'True! Genel doğa/sağlık gerçeği iki tarafta da geniş zaman ile kurulur.',
      },
      {
        id: 'ipe-4',
        statement: '"We must drink enough water every day to stay hydrated."',
        isTrue: true,
        explanation: 'True! Günlük yeterli su içmek sağlığımız için zorunludur.',
      },
      {
        id: 'ipe-5',
        statement: '"Staying up until 3 a.m. playing mobile games makes students more punctual."',
        isTrue: false,
        explanation: 'False! Geç saatlere kadar ekran başında kalmak yorgunluğa yol açar.',
      },
    ],
  },
  {
    id: 'ing-family',
    subject: 'İngilizce',
    topicName: 'Family Life & Home',
    gameTitle: 'Generations & Past Memories Quiz',
    mechanic: 'boss_quiz',
    mechanicLabel: 'A2.3 Past & Family',
    description: 'Family Life & Home: Aile bağları, kuşaklar arası farklar, Simple Past Tense ve Comparatives.',
    howToPlay: 'Diyalog ve kısa okuma metinlerine göre doğru seçeneği bul.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'ifa-1',
        question: 'My grandmother ______ in a quiet village in 1955 and walked 3 km to school every morning.',
        options: ['is born', 'was born', 'will born', 'born'],
        correctIndex: 1,
        explanation: '1955 geçmiş zaman bildirdiği için "was born" kullanılır.',
      },
      {
        id: 'ifa-2',
        question: 'TEXT: "Grandma walked to school. Today, my cousin rides a school bus and checks homework online. Both value Sunday dinners." Which is NOT correct?',
        options: [
          'The cousin uses the internet for homework.',
          'The family enjoys Sunday dinners together.',
          'Grandma rode a school bus every morning.',
          'Grandma grew up in the past without modern buses.',
        ],
        correctIndex: 2,
        explanation: 'Metne göre büyükanne yürüyerek (walked) giderdi; okul servisine binmiyordu.',
      },
      {
        id: 'ifa-3',
        question: 'Yusuf: "How did you spend evenings without smartphones?" Grandpa: "We told stories." Yusuf: "______"',
        options: [
          'That sounds warmer and more peaceful than staring at screens!',
          'Jupiter is the largest planet.',
          'We mustn’t pollute the rivers.',
          'The pharmacy is opposite the cinema.',
        ],
        correctIndex: 0,
        explanation: 'Kuşaklar arası akşam sohbetlerini comparative ("warmer and more peaceful") ile karşılaştırır.',
      },
      {
        id: 'ifa-4',
        question: 'My parents ______ to Antalya five years ago and opened a small bookshop.',
        options: ['move', 'moved', 'are moving', 'will move'],
        correctIndex: 1,
        explanation: '"Five years ago" geçmiş zaman belirtecidir; düzenli fiil "moved" alır.',
      },
    ],
  },
  {
    id: 'ing-city',
    subject: 'İngilizce',
    topicName: 'Life in the Neighbourhood & City',
    gameTitle: 'Public Buildings & City Guide Match',
    mechanic: 'memory_match',
    mechanicLabel: 'A2.3 City & Places',
    description: 'Life in the Neighbourhood & City: Kamu binaları, yön tarifleri, şehir yaşamı ve broşür tarama.',
    howToPlay: 'İngilizce kamu binası veya şehir kuralını doğru göreviyle eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'ici-1', left: 'Municipality', right: 'Belediye binası (şehir hizmetleri & kayıp eşya)' },
      { id: 'ici-2', left: 'Pharmacy / Chemist’s', right: 'İlaç alınan yer (eczane)' },
      { id: 'ici-3', left: 'Post Office', right: 'Mektup ve kartpostal gönderilen yer' },
      { id: 'ici-4', left: 'Art Gallery (Tue–Sun)', right: 'Pazartesi kapalı olan sanat galerisi' },
      { id: 'ici-5', left: 'Across from / Opposite', right: 'Tam karşısında (yer yön edatı)' },
      { id: 'ici-6', left: 'Pedestrian crossing', right: 'Yaya geçidi (must stop for pedestrians)' },
    ],
  },
  {
    id: 'ing-culture',
    subject: 'İngilizce',
    topicName: 'Life in the World & Culture',
    gameTitle: 'World Cultures & Sports Comparatives',
    mechanic: 'interactive_builder',
    mechanicLabel: 'A2.3 Culture & Sports',
    description: 'Life in the World & Culture: Dünya kültürleri, sporlar, Comparatives & Superlatives yapıları.',
    howToPlay: 'Kartları Traditional/Culture, Sports & Comparison veya Festival Rule kategorisine yerleştir.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['World Culture & Festivals', 'Sports & Equipment', 'Comparative / Superlative'],
    builderItems: [
      {
        id: 'icu-1',
        label: 'Traditional Oil Wrestling (Turkey) & Origami (Japan)',
        category: 'World Culture & Festivals',
        explanation: 'Dünya kültürlerine ait geleneksel spor ve el sanatlarıdır.',
      },
      {
        id: 'icu-2',
        label: 'Archery (Okçuluk), Helmet & Knee pads',
        category: 'Sports & Equipment',
        explanation: 'Spor dalları ve güvenlik ekipmanlarıdır.',
      },
      {
        id: 'icu-3',
        label: 'Volleyball is faster than golf.',
        category: 'Comparative / Superlative',
        explanation: 'İki sporu kıyaslayan comparative cümledir.',
      },
      {
        id: 'icu-4',
        label: 'Tea Ceremony & Folk Music at 15:30',
        category: 'World Culture & Festivals',
        explanation: 'Kültür festivali program etkinliğidir.',
      },
      {
        id: 'icu-5',
        label: 'Football is the most popular sport in many countries.',
        category: 'Comparative / Superlative',
        explanation: '"The most popular" en üstünlük (superlative) derecesidir.',
      },
      {
        id: 'icu-6',
        label: 'Indoor Volleyball & Table Tennis Racket',
        category: 'Sports & Equipment',
        explanation: 'Salon sporları ve raket ekipmanıdır.',
      },
    ],
  },
  {
    id: 'ing-nature',
    subject: 'İngilizce',
    topicName: 'Life in Nature',
    gameTitle: 'Wildlife Protection & If Clauses Hunt',
    mechanic: 'word_puzzle',
    mechanicLabel: 'A2.3 Wildlife Word Hunt',
    description: 'Life in Nature: Vahşi yaşam, nesli tükenen hayvanlar, Should/Must ve If Clauses (Type 0-1) kelimeleri.',
    howToPlay: 'İngilizce doğa koruma ipucunu oku ve harflerle kelimeyi kur.',
    estimatedMinutes: 3,
    wordRounds: [
      {
        id: 'ia-1',
        word: 'HABITAT',
        clue: 'Natural home of a wild animal (If we protect their ______, animals will survive).',
        extraHint: '7 letters, starts with H.',
      },
      {
        id: 'ia-2',
        word: 'EXTINCT',
        clue: 'No longer living anywhere on Earth, like dinosaurs.',
        extraHint: '7 letters, starts with E.',
      },
      {
        id: 'ia-3',
        word: 'CARNIVORE',
        clue: 'An animal that eats meat, such as a snow leopard.',
        extraHint: '9 letters, starts with C.',
      },
      {
        id: 'ia-4',
        word: 'PROTECT',
        clue: 'We MUST ______ endangered sea turtles from plastic pollution.',
        extraHint: '7 letters, starts with P.',
      },
    ],
  },
  {
    id: 'ing-future',
    subject: 'İngilizce',
    topicName: 'Life in the Universe & Future',
    gameTitle: 'Space & Future Predictions (Will / Going to)',
    mechanic: 'interactive_builder',
    mechanicLabel: 'A2.3 Future & Space',
    description: 'Life in the Universe & Future: Uzay, gezegenler, gelecek tahminleri (will / going to) ve Type 1 If Clauses.',
    howToPlay: 'Cümleleri Solar System Facts, Future (Will / Going to) veya Type 1 If Clause grubuna yerleştir.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Future (Will / Going to)', 'Type 1 If Clause (Condition -> Result)', 'Universe & Planet Fact'],
    builderItems: [
      {
        id: 'ifu-1',
        label: 'Astronauts will build research stations on Mars by 2045.',
        category: 'Future (Will / Going to)',
        explanation: '"Will" gelecek tahmini bildiren Future Tense yapısıdır.',
      },
      {
        id: 'ifu-2',
        label: 'I am going to study astronomy at university next year.',
        category: 'Future (Will / Going to)',
        explanation: '"Be going to" önceden planlanmış gelecek niyeti bildirir.',
      },
      {
        id: 'ifu-3',
        label: 'If engineers design faster rockets, humans will reach Europa sooner.',
        category: 'Type 1 If Clause (Condition -> Result)',
        explanation: 'Type 1: If + Present Simple, ... will + V1.',
      },
      {
        id: 'ifu-4',
        label: 'Venus is hotter than Mercury because of its thick atmosphere.',
        category: 'Universe & Planet Fact',
        explanation: 'Güneş Sistemimizle ilgili doğru bilimsel karşılaştırmadır.',
      },
      {
        id: 'ifu-5',
        label: 'If we use solar energy on space stations, they won’t run out of power.',
        category: 'Type 1 If Clause (Condition -> Result)',
        explanation: 'Gelecekte gerçekleşebilecek koşul-sonuç ilişkisi (Type 1).',
      },
      {
        id: 'ifu-6',
        label: 'Jupiter is the largest planet in our solar system.',
        category: 'Universe & Planet Fact',
        explanation: 'Superlative ile ifade edilen gezegen bilgisidir.',
      },
    ],
  },

  // =====================================================================
  // 6. DİN KÜLTÜRÜ VE AHLAK BİLGİSİ (5 ÜNİTE -> SIRALI 5 KONU, HER KONUDA 3 OYUN)
  // =====================================================================
  {
    id: 'din-unite-1-melek',
    subject: 'Din Kültürü ve A.B.',
    topicName: '1. Ünite: Melek ve Ahiret İnancı',
    gameTitle: 'Melekler, Ahiret Aşamaları, Hz. İsa & Nâs Suresi',
    mechanic: 'memory_match',
    mechanicLabel: 'Kavram Haritası Kartları',
    description:
      'Görülen ve görülemeyen varlıklar, melekler, dünya-ahiret aşamaları, Hz. İsa (a.s.) ve Nâs Suresi anlamını eşleştir.',
    howToPlay: 'Melek, ahiret, peygamber veya sure kavramını doğru açıklamasıyla eşleştir.',
    estimatedMinutes: 3,
    memoryPairs: [
      { id: 'dm-1', left: 'Cebrail, Mikail, İsrafil, Azrail', right: 'Vahiy, tabiat/rızık, Sûr ve ecel görevli 4 büyük melek' },
      { id: 'dm-2', left: 'Kiramen Kâtibin', right: 'İnsanın iyilik ve kötülüklerini yazan yazıcı melekler' },
      { id: 'dm-3', left: 'Berzah → Ba’s → Haşir → Mizan', right: 'Kabir hayatı, diriliş, toplanma ve adalet terazisi aşamaları' },
      { id: 'dm-4', left: 'Ahiret İnancı & Özdenetim', right: 'Kimse görmese de dürüst, sabırlı ve sorumlu davranma bilinci' },
      { id: 'dm-5', left: 'Hz. İsa (a.s.)', right: 'Hz. Meryem’in oğlu; İncil verilen ve mucizeler gösteren peygamber' },
      { id: 'dm-6', left: 'Nâs Suresi', right: 'Kalplere gelen gizli vesvese şerrinden insanların Rabbine sığınma' },
    ],
  },
  {
    id: 'din-unite-2-hac',
    subject: 'Din Kültürü ve A.B.',
    topicName: '2. Ünite: Hac ve Kurban',
    gameTitle: 'Hac, Umre, Kurban, Hz. İsmail & En’âm 162',
    mechanic: 'word_puzzle',
    mechanicLabel: 'Kavram Bulmaca',
    description:
      'Haccın farzları, yapılışı, umre, kurban ibadeti, Hz. İsmail (a.s.) ve En’âm Suresi 162. ayet kavramlarını çöz.',
    howToPlay: 'Harf kutucuklarına dokunarak Hac, Umre ve Kurban kavramını ortaya çıkar.',
    estimatedMinutes: 3,
    wordRounds: [
      {
        id: 'dh-1',
        word: 'TAVAF',
        clue: 'Hac ve umrede Kâbe’nin etrafında 7 şavt dönülerek yapılan farz ibadet.',
        extraHint: '5 harfli, T ile başlar.',
      },
      {
        id: 'dh-2',
        word: 'ARAFAT',
        clue: 'Haccın farzlarından olan vakfenin yapıldığı yer (Umrede yoktur).',
        extraHint: '6 harfli, A ile başlar.',
      },
      {
        id: 'dh-3',
        word: 'İSMAİL',
        clue: 'Babası Hz. İbrahim ile Kâbe’yi inşa eden ve kurban/teslimiyet örneği olan peygamber.',
        extraHint: '6 harfli, İ ile başlar.',
      },
      {
        id: 'dh-4',
        word: 'İHLAS',
        clue: 'En’âm 162. ayette “Namazım, ibadetlerim, yaşamam Allah içindir” sözüyle vurgulanan samimiyet.',
        extraHint: '5 harfli, İ ile başlar.',
      },
    ],
  },
  {
    id: 'din-unite-3-ahlak',
    subject: 'Din Kültürü ve A.B.',
    topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
    gameTitle: 'Güzel Ahlak, Hz. Salih (a.s.) & Felak Suresi',
    mechanic: 'interactive_builder',
    mechanicLabel: 'Değer & Sure Atölyesi',
    description:
      'İslam’da güzel ahlak, adalet-dürüstlük-sabır ilkeleri, Hz. Salih (a.s.) kıssası ve Felak Suresi mesajlarını sınıflandır.',
    howToPlay: 'Kavram veya davranışı incele ve ilgili doğru kategoriye gönder.',
    estimatedMinutes: 3,
    builderMode: 'classify',
    builderCategories: ['Övülen Ahlaki Tutumlar', 'Hz. Salih & Felak Suresi', 'Kaçınılması Gereken Davranışlar'],
    builderItems: [
      {
        id: 'da-1',
        label: 'Hak sahibine hakkını vermek ve taraf tutmamak (Adalet)',
        category: 'Övülen Ahlaki Tutumlar',
        explanation: 'Adalet, İslam’ın en temel ahlaki ilkelerindendir.',
      },
      {
        id: 'da-2',
        label: 'Zorluklara metanetle göğüs germek ve sözde doğru olmak (Sabır & Dürüstlük)',
        category: 'Övülen Ahlaki Tutumlar',
        explanation: 'Sabır ve sıdk (dürüstlük) olgun müminin ayrılmaz tutumlarıdır.',
      },
      {
        id: 'da-3',
        label: 'Semûd kavmi, mucize deve imtihanı ve su hakkına saygı',
        category: 'Hz. Salih & Felak Suresi',
        explanation: 'Hz. Salih (a.s.), Semûd kavmini kayadan çıkan deve mucizesine zarar vermemeleri konusunda uyarmıştır.',
      },
      {
        id: 'da-4',
        label: 'Karanlık gecenin ve kıskanan hasetçinin şerrinden sabahın Rabbine sığınmak',
        category: 'Hz. Salih & Felak Suresi',
        explanation: 'Felak Suresi her türlü kötülük ve haset şerrinden Allah’a sığınmayı öğretir.',
      },
      {
        id: 'da-5',
        label: 'Başkasındaki nimetin yok olmasını istemek (Haset) ve kibirlenmek',
        category: 'Kaçınılması Gereken Davranışlar',
        explanation: 'Haset, yalan, israf ve kibir güzel ahlaka aykırı tutumlardır.',
      },
      {
        id: 'da-6',
        label: 'Sınavda kopya çekmek veya verilen emanete ihanet etmek',
        category: 'Kaçınılması Gereken Davranışlar',
        explanation: 'Dürüstlük ve güvenilirlik ilkelerine aykırıdır.',
      },
    ],
  },
  {
    id: 'din-unite-4-muhammed',
    subject: 'Din Kültürü ve A.B.',
    topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
    gameTitle: 'Kulu & Elçisi Hz. Muhammed ve Kâfirûn Suresi',
    mechanic: 'true_false_sprint',
    mechanicLabel: 'Ayet-Hadis Sprinti',
    description:
      'Hz. Muhammed’in (s.a.v.) Allah’ın kulu (insani) yönü, elçilik (peygamberlik) görevleri ve Kâfirûn Suresi mesajlarını değerlendir.',
    howToPlay: 'Bilginin doğru mu yanlış mı olduğunu hızlıca seç.',
    estimatedMinutes: 2,
    sprintStatements: [
      {
        id: 'dp-1',
        statement: 'Kehf Suresi 110. ayete göre Hz. Muhammed (s.a.v.) diğer insanlar gibi bir kuldur; ayırt edici yönü kendisine vahiy gelmesidir.',
        isTrue: true,
        explanation: 'Doğru! Kelime-i Şehadet’te de “O’nun kulu ve elçisidir” şeklinde her iki yönü birlikte ifade edilir.',
      },
      {
        id: 'dp-2',
        statement: 'Peygamberimizin elçilik (risalet) görevleri vahyi bildirmek (tebliğ), açıklamak (tebyin) ve yaşayarak örnek olmaktır (temsil).',
        isTrue: true,
        explanation: 'Doğru! Kur’an’da onun en güzel örnek (Üsve-i Hasene) olduğu belirtilir.',
      },
      {
        id: 'dp-3',
        statement: 'Kâfirûn Suresi, müşriklerin inançta uzlaşma teklifine karşı tevhitte kararlı duruşu ve inanç özgürlüğünü ilan eder.',
        isTrue: true,
        explanation: 'Doğru! “Sizin dininiz size, benim dinim banadır” ayeti tevhid ilkesini net biçimde bildirir.',
      },
      {
        id: 'dp-4',
        statement: 'Hz. Muhammed (s.a.v.) danışma (istişare) yapmadan yalnızca tek başına karar alırdı.',
        isTrue: false,
        explanation: 'Yanlış! Bedir, Uhud ve Hendek’te olduğu gibi arkadaşlarıyla istişare etmeye büyük önem verirdi.',
      },
      {
        id: 'dp-5',
        statement: 'Oğlu İbrahim’in vefatında üzülüp ağlaması ve güneş tutulmasıyla ölümü arasında bağ kurulmasını reddetmesi beşerî/kulluk bilincini gösterir.',
        isTrue: true,
        explanation: 'Doğru! İnsani duygular yaşamış, kendisi adına bile hurafe üretilmesine izin vermemiştir.',
      },
    ],
  },
  {
    id: 'din-unite-5-yorumlar',
    subject: 'Din Kültürü ve A.B.',
    topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
    gameTitle: 'İnanç, Fıkıh ve Tasavvufi Yorumlar Quizi',
    mechanic: 'boss_quiz',
    mechanicLabel: 'Yorum Biçimleri Quizi',
    description:
      'Dinin anlaşılmasında farklı yorumların sebepleri, inanç-fıkıh-tasavvuf yorum biçimleri ve tasavvufi yorumları pekiştir.',
    howToPlay: 'Her soruda doğru yorum alanını veya tasavvuf öncüsünü seç.',
    estimatedMinutes: 3,
    quizQuestions: [
      {
        id: 'dy-1',
        question: 'İslam düşüncesinde namaz, oruç, hac gibi ibadet ve günlük hayat uygulamalarıyla ilgilenen yorum biçimi hangisidir?',
        options: ['İtikadi (İnanç) yorumlar', 'Fıkhi yorumlar', 'Coğrafi yorumlar', 'Tarihî yorumlar'],
        correctIndex: 1,
        explanation: 'Hanefilik, Şafiilik, Malikilik, Hanbelilik ve Caferilik ibadet ve muamelatı ele alan fıkhi yorumlardır.',
      },
      {
        id: 'dy-2',
        question: 'Aşağıdakilerden hangisi İNANÇ (İTİKADİ) alanındaki yorum ekolleridir?',
        options: ['Hanefilik ve Şafiilik', 'Maturidilik ve Eşarilik', 'Mevlevilik ve Kadirilik', 'Yesevilik ve Nakşibendilik'],
        correctIndex: 1,
        explanation: 'Maturidilik ve Eşarilik iman esaslarını akıl ve nakil dengesiyle açıklayan inanç (itikat) yorumlarıdır.',
      },
      {
        id: 'dy-3',
        question: '“Gelin tanış olalım / İşi kolay kılalım” dizeleriyle Anadolu’da sevgi ve hoşgörüyü işleyen mutasavvıf ile Yeseviliğin kurucusu hangi seçenekte doğru verilmiştir?',
        options: [
          'Yunus Emre — Hoca Ahmet Yesevi',
          'İmam Maturidi — İmam Şafii',
          'İmam Malik — Cafer-i Sadık',
          'Harezmi — Ali Kuşçu',
        ],
        correctIndex: 0,
        explanation: 'Yunus Emre sevgi ve hoşgörü şiirleriyle, Hoca Ahmet Yesevi ise Divan-ı Hikmet ve Yesevilik geleneğiyle tanınır.',
      },
      {
        id: 'dy-4',
        question: 'Mevlevilik, Kadirilik, Nakşibendilik ve Alevilik-Bektaşilik gibi İslam düşüncesindeki tasavvufi yorumların ortak amacı nedir?',
        options: [
          'Farklı mezheplerle çatışma çıkarmak',
          'Kalbî arınma, nefis terbiyesi, sevgi, kardeşlik ve güzel ahlakı geliştirmek',
          'İbadetleri tamamen kaldırmak',
          'Sadece ticari kazanç elde etmek',
        ],
        correctIndex: 1,
        explanation: 'Tasavvufi yorumlar insanın manevi olgunluğa, ahlaki güzelliğe ve Allah sevgisine ulaşmasını hedefler.',
      },
    ],
  },
];
