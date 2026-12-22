export type Grade7StudioSubject =
  | 'Türkçe'
  | 'Matematik'
  | 'Fen Bilimleri'
  | 'Sosyal Bilgiler'
  | 'İngilizce'
  | 'Din Kültürü ve A.B.';

export interface TurkceTopicModule {
  id: string;
  title: string;
  summary: string;
  rules: Array<{ label: string; detail: string; examples: string[] }>;
  challenge: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface MathThemeModule {
  id: string;
  title: string;
  subtopics: string;
  nextGenScenario: string;
  step1Discovery: { title: string; body: string; keyFormula: string };
  step2Modeling: { title: string; scenario: string; visualSummary: string };
  step3Problem: {
    question: string;
    steps: string[];
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface ScienceExperimentModule {
  id: string;
  title: string;
  subtopics: string;
  hypothesis: string;
  simType: 'space' | 'energy' | 'division' | 'lens' | 'matter' | 'electric' | 'recycle';
  simQuestion: string;
  variables: {
    independent: string;
    dependent: string;
    controlled: string;
  };
  question: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface SocialThemeModule {
  id: string;
  title: string;
  subtopics: string;
  empathy: {
    eraOrRole: string;
    primaryText: string;
    reflectionPrompt: string;
  };
  mapLiteracy: {
    mapTitle: string;
    mapKind: 'migration' | 'population' | 'ottoman' | 'communication' | 'economy' | 'science';
    highlights: string[];
  };
  caseAnalysis: {
    caseTitle: string;
    caseText: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface EnglishA23Module {
  id: string;
  theme: string;
  grammarFocus: string;
  dialogue: {
    situation: string;
    lines: Array<{ speaker: string; text: string }>;
    blankLineSpeaker: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  readingTask: {
    title: string;
    brochureText: string;
    notCorrectQuestion: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface DinUnitModule {
  id: string;
  title: string;
  conceptMap: Array<{ node: string; detail: string }>;
  verseMatch: {
    quote: string;
    source: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  dailyLifeCase: {
    scenario: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export const GRADE7_TURKCE_MODULES: TurkceTopicModule[] = [
  {
    id: 'tur-tema-1',
    title: '1. Tema: Hayat Boyu Gelişim',
    summary: 'Sözcükte anlam (gerçek, mecaz, terim), parçada ana düşünce ve yardımcı düşünceler ile fiillerde anlam özellikleri (iş, oluş, durum).',
    rules: [
      {
        label: 'Sözcükte Anlam & Parçada Anlam',
        detail: 'Sözcükler cümle içinde gerçek, mecaz ve bilim/sanat/spor alanına özgü terim anlam kazanır. Parçada temel mesaj ana düşünceyi, onu destekleyen ayrıntılar ise yardımcı düşünceleri oluşturur.',
        examples: ['“Sıcak yaklaşım” (mecaz) · “Oyunun ikinci perdesi” (tiyatro terimi)'],
      },
      {
        label: 'Fiillerde Anlam Özellikleri (İş, Oluş, Durum)',
        detail: 'Nesne alabilenler İş (Kılış); öznenin iradesi dışında zamanla kendiliğinden değişim bildirenler Oluş; nesne alamayıp yalnızca hâl bildirenler Durum fiilidir.',
        examples: ['İş: deftere yazdı · Oluş: yaprak sarardı · Durum: sessizce oturdu'],
      },
    ],
    challenge: {
      prompt: '“1. Yapraklar sarardı.  2. Planlarını deftere yazdı.  3. Kedi mışıl mışıl uyudu.” cümlelerindeki fiiller sırasıyla hangi anlam özelliğindedir?',
      options: [
        'İş – Oluş – Durum',
        'Oluş – İş – Durum',
        'Durum – İş – Oluş',
        'Oluş – Durum – İş',
      ],
      correctIndex: 1,
      explanation: '“Sarardı” (kendiliğinden değişim: Oluş), “yazdı” (nesne alır: İş), “uyudu” (nesne almaz: Durum).',
    },
  },
  {
    id: 'tur-tema-2',
    title: '2. Tema: Bir Hilal Uğruna',
    summary: 'Sözcükler arası anlam ilişkileri (eş, zıt, eş sesli), fiillerde haber ve dilek kipleri ile kişi ve çekim özellikleri.',
    rules: [
      {
        label: 'Sözcükler Arası Anlam İlişkileri',
        detail: 'Yazılışı farklı anlamı aynı sözcükler eş anlamlı; anlamca karşıt sözcükler zıt anlamlı; yazılış-okunuşu aynı anlamı farklı sözcükler ise eş sesli (sesteş) sözcüklerdir. Bir sözcüğün olumsuzu zıt anlamlısı değildir.',
        examples: ['hürriyet ↔ özgürlük (eş) · savaş ↔ barış (zıt) · gül / yaz / yüz (sesteş)'],
      },
      {
        label: 'Fiillerde Kip, Kişi ve Çekim',
        detail: 'Haber kipleri (-di, -miş, -yor, -ecek, -r) zaman bildirir; dilek kipleri (-meli, -se, -e, emir) tasarlama bildirir. Fiiller kip ekinden sonra 1., 2. veya 3. tekil/çoğul kişi eki alarak çekimlenir.',
        examples: ['yaz-mış-tır (duyulan geçmiş zaman, 3. tekil) · an-malı-sınız (gereklilik, 2. çoğul)'],
      },
    ],
    challenge: {
      prompt: '“Millî değerlerimizi gelecek kuşaklara özenle aktaralım.” cümlesindeki yüklemin kipi ve kişisi aşağıdakilerden hangisidir?',
      options: [
        'Gereklilik kipi – 1. çoğul kişi',
        'İstek kipi – 1. çoğul kişi',
        'Şart kipi – 2. çoğul kişi',
        'Geniş zaman – 1. tekil kişi',
      ],
      correctIndex: 1,
      explanation: '“Aktar-a-lım” fiili istek kipi (-a) ve 1. çoğul kişi (-lım) ile çekimlenmiştir.',
    },
  },
  {
    id: 'tur-tema-3',
    title: '3. Tema: İletişim ve Sosyal İlişkiler',
    summary: 'Cümlede neden-sonuç, amaç-sonuç ve koşul ilişkileri; fiillerde anlam (zaman) kayması ve fiilde yapı (basit, türemiş, birleşik).',
    rules: [
      {
        label: 'Cümlede Anlam İlişkileri & Kip Kayması',
        detail: 'Neden-sonuçta sebep gerçekleşmiştir; amaç-sonuçta hedef (-mak için/-mak üzere) vardır; koşulda (-se/-sa) şart gerçekleşmeden sonuç doğmaz. Kip ekinin başka bir zaman/kip yerine kullanılması anlam (zaman) kaymasıdır.',
        examples: ['Yarın sabah yola çıkıyoruz. (-yor → gelecek zaman kayması)'],
      },
      {
        label: 'Fiilde Yapı (Basit, Türemiş, Birleşik)',
        detail: 'Yapım eki almayanlar Basit; yapım eki alanlar Türemiş; iki sözcükten veya kurallı/yardımcı eylemden oluşanlar Birleşik fiildir.',
        examples: ['Basit: gitti · Türemiş: sev-in-di · Birleşik: çözebildi, yardım etti, gözden düştü'],
      },
    ],
    challenge: {
      prompt: 'Aşağıdaki cümlelerin hangisinde KURALLI (ÖZEL) BİRLEŞİK FİİL kullanılmıştır?',
      options: [
        'Toplantıdan sonra bütün sınıf evine gitti.',
        'Bu ağır koliyi tek başına yukarı çıkarabildi.',
        'Doğum günü hediyesini görünce çok sevindi.',
        'Bize her konuda içtenlikle yardım etti.',
      ],
      correctIndex: 1,
      explanation: '“Çıkarabildi” (-ebilmek) yeterlik anlamı katan kurallı birleşik fiildir.',
    },
  },
  {
    id: 'tur-tema-4',
    title: '4. Tema: Türk Sanatı',
    summary: 'Deyimler ve atasözleri, söz sanatları (kişileştirme, konuşturma, benzetme, abartma) ve ek fiilin iki temel görevi.',
    rules: [
      {
        label: 'Deyimler, Atasözleri & Söz Sanatları',
        detail: 'Deyimler anlık durumu çekici biçimde anlatır; atasözleri genel öğüt/kural bildirir. Kişileştirme (teşhis), konuşturma (intak), benzetme (teşbih) ve abartma (mübalağa) anlatıma güç katar.',
        examples: ['“İşleyen demir ışıldar.” (atasözü) · Kalem “Sabırla yaz.” dedi (konuşturma)'],
      },
      {
        label: 'Ek Fiil (idi, imiş, ise, -dır)',
        detail: '1) İsim soylu sözcükleri yüklem yapar (“oymalar zarifti”). 2) Basit zamanlı fiilleri birleşik zamanlı (hikâye, rivayet, şart) yapar (“inceliyordu”, “severmiş”).',
        examples: ['zarif-ti (isim → yüklem) · incel-iyor-du (şimdiki zamanın hikâyesi)'],
      },
    ],
    challenge: {
      prompt: '“Dedem gençliğinde saz çalmayı çok severmiş.” cümlesindeki “severmiş” fiilinin zaman çekimi nedir?',
      options: [
        'Şimdiki zamanın hikâyesi',
        'Geniş zamanın rivayeti',
        'Duyulan geçmiş zaman',
        'Gelecek zamanın şartı',
      ],
      correctIndex: 1,
      explanation: '“Sev-er-miş” = geniş zaman (-er) + ek fiilin rivayeti (imiş) = geniş zamanın rivayeti.',
    },
  },
  {
    id: 'tur-tema-5',
    title: '5. Tema: Okuma Kültürü',
    summary: 'Metin türleri (hikâye, masal, fabl, roman), anlatım biçimleri, düşünceyi geliştirme yolları ve zarflar (durum, zaman, miktar, yer-yön, soru).',
    rules: [
      {
        label: 'Metin Türleri, Anlatım Biçimleri & Düşünceyi Geliştirme',
        detail: 'Fabl öğüt verir; masal olağanüstüdür ve tekerlemeyle başlar. Tartışma, açıklama, öyküleme ve betimleme anlatım biçimleridir; tanımlama, örneklendirme, karşılaştırma ve tanık gösterme düşünceyi geliştirme yollarıdır.',
        examples: ['“… insanlığın hafızasıdır.” (Tanımlama) · Uzman sözü aktarma (Tanık gösterme)'],
      },
      {
        label: 'Zarflar (Belirteçler)',
        detail: 'Fiilleri, fiilimsileri, sıfatları veya kendi türünden sözcükleri durum (nasıl), zaman (ne zaman), miktar (ne kadar), yer-yön (eksiz: içeri, dışarı) ve soru bakımından etkiler.',
        examples: ['sessizce okudu (durum) · dışarı çıktı (yer-yön, eksiz) · oldukça kalın (miktar)'],
      },
    ],
    challenge: {
      prompt: 'Aşağıdaki cümlelerin hangisinde çekim eki ALMADAN fiili etkileyen bir YER-YÖN ZARFI vardır?',
      options: [
        'Kitapları masadan alıp içeriye taşıdı.',
        'Okuma saatine geç kalınca hızla dışarı çıktı.',
        'Yukarıdaki rafta eski dergiler duruyor.',
        'Aşağıdan gelen seslere kulak verdi.',
      ],
      correctIndex: 1,
      explanation: '“Dışarı çıktı” ifadesindeki “dışarı” sözcüğü yalın (eksiz) hâlde fiili etkilediği için yer-yön zarfıdır.',
    },
  },
  {
    id: 'tur-tema-6',
    title: '6. Tema: Hak ve Sorumluluklar',
    summary: 'Örtülü anlam ve cümle yorumlama, yazım kuralları ve noktalama işaretleri ile anlama dayalı anlatım bozuklukları.',
    rules: [
      {
        label: 'Örtülü Anlam, Yazım & Noktalama',
        detail: '“Artık, daha, bu yıl da” gibi ifadeler cümleye söylenmemiş ama sezdirilen örtülü anlam katar. İkilemeler ve bağlaç olan de/ki ayrı, ek olan -de/-ki bitişik yazılır.',
        examples: ['“Artık daha duyarlı.” → Eskiden bu kadar duyarlı değildi (örtülü anlam).'],
      },
      {
        label: 'Anlama Dayalı Anlatım Bozuklukları',
        detail: 'Gereksiz sözcük (“geri iade etmek”), anlamca çelişen sözcükler (“kesinlikle ... olabilir”), yanlış anlam (“fiyat pahalı” yerine “yüksek”) ve yanlış yerde kullanım (“çok sınıfımızda çalışan”) anlatım bozukluğu doğurur.',
        examples: ['Doğrusu: “Kitabı zamanında iade etti.” / “Fiyatlar yükseldi.”'],
      },
    ],
    challenge: {
      prompt: 'Aşağıdaki cümlelerin hangisinde ANLAMCA ÇELİŞEN SÖZCÜKLERİN birlikte kullanılmasından kaynaklanan anlatım bozukluğu vardır?',
      options: [
        'Ödünç aldığı kitabı zamanında geri iade etti.',
        'Başkan seçilen aday, kesinlikle bu görevi başarıyla yürütebilir.',
        'Market ürünlerinin fiyatları son günlerde oldukça pahalılaştı.',
        'Çok sınıfımızda çalışan öğrenciler ödül aldı.',
      ],
      correctIndex: 1,
      explanation: '“Kesinlikle” (kesinlik) ile “yürütebilir” (olasılık) anlamca çelişmektedir.',
    },
  },
];

export const GRADE7_MATH_MODULES: MathThemeModule[] = [
  {
    id: 'mat-tema-1',
    title: '1. Tema: Sayılar ve Nicelikler (1)',
    subtopics:
      'Tam ve rasyonel sayılar, mutlak değer, sonlu/devirli ondalık açılım, sıralama-yoğunluk, tekrarlı çarpım ve en fazla 3 adımlı rasyonel işlemler.',
    nextGenScenario: 'Sayı doğrusu, devirli ondalık, depo doluluk oranı ve bütçe problemleri',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Rasyonel sayılar (a/b, b≠0) sayı doğrusunda her iki tam sayının arası payda kadar eş parçaya bölünerek gösterilir. Mutlak değer |a/b| sayının 0’a uzaklığını belirtir. İki rasyonel sayı arasında daima sonsuz rasyonel sayı bulunur.',
      keyFormula: 'Sonlu: Payda 2 ve 5 çarpanlı  |  Devirli: 5/11 = 0,4545...  |  (a/b)ⁿ tekrarlı çarpım',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'Bir su deposunun 2/5’i doludur. Depoya 36 litre su eklendiğinde deponun 7/10’u dolmaktadır.',
      visualSummary: 'Eklenen pay: 7/10 − 4/10 = 3/10 → 36 L  ⇒  Tamamı: (36 ÷ 3) × 10 = 120 L',
    },
    step3Problem: {
      question: '(1 − 1/3) × (1 − 1/4) ÷ (1/2) üç adımlı rasyonel işleminin sonucu nedir?',
      steps: [
        '1. Adım: Parantez içi işlemler → 1 − 1/3 = 2/3 ve 1 − 1/4 = 3/4.',
        '2. Adım: Çarpma → (2/3) × (3/4) = 1/2.',
        '3. Adım: Bölme → (1/2) ÷ (1/2) = 1.',
      ],
      options: ['1/2', '3/4', '1', '3/2'],
      correctIndex: 2,
      explanation: '(2/3) × (3/4) = 1/2 ve (1/2) ÷ (1/2) = 1 bulunur.',
    },
  },
  {
    id: 'mat-tema-2',
    title: '2. Tema: Geometrik Nicelikler (1)',
    subtopics:
      'Uzunluk ve alan ölçme birimleri, dikdörtgenin alanından paralelkenar ve üçgenin alan bağıntılarına geçiş, gerçek yaşam alan problemleri.',
    nextGenScenario: 'Bahçe/park alanı dönüştürme, paralelkenar kesme ve üçgen çiçeklik tasarımı',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Uzunluk birimleri 10’ar, alan birimleri 100’er büyür veya küçülür (1 m² = 10.000 cm²). Paralelkenar kesilip dikdörtgene dönüştürülerek Alan = a·h, köşegenle iki eş üçgene ayrılarak Üçgen Alanı = (a·h)/2 elde edilir.',
      keyFormula: '1 m² = 10.000 cm²  |  Paralelkenar = a × h  |  Üçgen = (a × h) ÷ 2',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: '20 m × 12 m dikdörtgen biçimindeki okul bahçesinin içine tabanı 8 m, yüksekliği 5 m olan üçgen şeklinde bir çiçeklik yapılıyor.',
      visualSummary: 'Bahçe: 20 × 12 = 240 m²  |  Çiçeklik: (8 × 5) ÷ 2 = 20 m²  ⇒  Kalan çim: 220 m²',
    },
    step3Problem: {
      question:
        'Alanı 96 cm² olan bir paralelkenarın bir kenarı 16 cm, diğer kenarına ait yüksekliği 8 cm ise 16 cm’lik kenara ait yükseklik ile diğer kenarın toplamı kaç cm dir?',
      steps: [
        '1. Adım: 16 cm’lik kenara ait yükseklik = 96 ÷ 16 = 6 cm.',
        '2. Adım: Diğer kenar uzunluğu = 96 ÷ 8 = 12 cm.',
        '3. Adım: Toplam = 6 + 12 = 18 cm.',
      ],
      options: ['14 cm', '16 cm', '18 cm', '20 cm'],
      correctIndex: 2,
      explanation: '6 + 12 = 18 cm bulunur.',
    },
  },
  {
    id: 'mat-tema-3',
    title: '3. Tema: İstatistiksel Araştırma Süreci',
    subtopics:
      'Nicel (sürekli) araştırma sorusu ve veri planı, çizgi grafiği, ortalama-ortanca-tepe değer, açıklık, ortalama mutlak sapma ve grafik yanlılıkları.',
    nextGenScenario: 'Süreç değişimi okuma, yayılım analizi ve yanıltıcı/kırpılmış grafikleri tespit etme',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Merkezî eğilim ölçüleri (aritmetik ortalama, ortanca, tepe değer) dağılımın merkezini; yayılım ölçüleri (açıklık ve ortalama mutlak sapma) ise verilerin merkeze göre değişebilirliğini gösterir.',
      keyFormula: 'Açıklık = En Büyük − En Küçük  |  OMS = Σ|xᵢ − Ortalama| ÷ n',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'İki sınıfın da deneme ortalaması 75 puandır; A şubesinin ortalama mutlak sapması 3, B şubesinin ise 11 dir.',
      visualSummary: 'OMS küçük (A: 3) → Puanlar ortalamaya yakın ve tutarlı  |  OMS büyük (B: 11) → Değişkenlik yüksek',
    },
    step3Problem: {
      question: '4, 6, 8, 10 veri grubunun aritmetik ortalaması 7 dir. Ortalama mutlak sapması (OMS) kaçtır?',
      steps: [
        '1. Adım: Ortalamaya mutlak uzaklıklar → |4−7|=3, |6−7|=1, |8−7|=1, |10−7|=3.',
        '2. Adım: Uzaklıklar toplamı = 3 + 1 + 1 + 3 = 8.',
        '3. Adım: OMS = 8 ÷ 4 = 2.',
      ],
      options: ['1', '2', '3', '4'],
      correctIndex: 1,
      explanation: 'Mutlak sapmaların ortalaması 8 ÷ 4 = 2 dir.',
    },
  },
  {
    id: 'mat-tema-4',
    title: '4. Tema: Dönüşüm',
    subtopics:
      'Şekillerin yansıma dönüşümü altındaki görüntüleri, yansıma deneyiminden hareketle pergel ve çizgeç ile orta dikme ve açıortay inşası.',
    nextGenScenario: 'Koordinat yansıması ve pergel-çizgeçle geometrik çizim adımları',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Yansımada ayna eksenine dik uzaklık korunur, yalnızca yönelim ters döner. [AB]’nin orta dikmesindeki her nokta A ve B’ye eşit uzaklıktadır; açıortay inşası ise açıyı iki eş parçaya böler.',
      keyFormula: 'x yansıma: (x,y)→(x,−y)  |  y yansıma: (x,y)→(−x,y)  |  Orta Dikme: |PA| = |PB|',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'Pergel ve çizgeçle bir ∠ABC açısının açıortayını inşa ederken B merkezli yayın kolları kestiği D ve E noktalarından eş yarıçaplı iki yay K noktasında kesiştirilir.',
      visualSummary: 'B merkezli yay (D, E) ──▶ D ve E merkezli eş yay (K) ──▶ [BK ışını = Açıortay',
    },
    step3Problem: {
      question: 'M(2, −3) noktasının x = 5 dikey simetri doğrusuna göre yansıması M′ ise M ile M′ arasındaki uzaklık kaç birimdir?',
      steps: [
        '1. Adım: M noktasının x = 5 doğrusuna uzaklığı = 5 − 2 = 3 birim.',
        '2. Adım: M′ noktası doğrunun 3 birim sağında M′(8, −3) olur.',
        '3. Adım: İki nokta arası uzaklık = 3 + 3 = 6 birim.',
      ],
      options: ['3 birim', '5 birim', '6 birim', '8 birim'],
      correctIndex: 2,
      explanation: 'M(2, −3) ve M′(8, −3) arası 6 birimdir.',
    },
  },
  {
    id: 'mat-tema-5',
    title: '5. Tema: Geometrik Şekiller',
    subtopics:
      'Matematiksel araç ve dinamik geometri yazılımlarıyla üçgende kenarortay ve açıortayın çözümlenmesi, üçgende kenarortay inşası.',
    nextGenScenario: 'Dinamik geometri incelemesi ve pergel-çizgeçle kenarortay çizimi',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Kenarortay bir köşeyi karşı kenarın orta noktasına birleştirir; iç açıortay ise köşe açısını iki eş açıya böler. Her iki yardımcı eleman da dar, dik veya geniş açılı tüm üçgenlerde iç bölgede tek noktada kesişir.',
      keyFormula: 'Kenarortay İnşası: Kenar Orta Dikmesi → Orta Nokta M → Köşe ile M’yi Birleştir',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'ABC üçgeninde [AD] kenarortay iken |BD| = 3x − 2 cm ve |DC| = 2x + 5 cm olarak ölçülüyor.',
      visualSummary: '|BD| = |DC|  ⇒  3x − 2 = 2x + 5  ⇒  x = 7  ⇒  |BC| = 19 + 19 = 38 cm',
    },
    step3Problem: {
      question:
        'Tepe açısı 70° olan ikizkenar ABC üçgeninde (|AB| = |AC|) A köşesinden çizilen kenarortay aynı zamanda açıortaydır. m(∠BAD) kaç derecedir?',
      steps: [
        '1. Adım: İkizkenar üçgende tepe köşesinden çizilen kenarortay açıyı iki eş parçaya böler.',
        '2. Adım: 70° ÷ 2 = 35° bulunur.',
      ],
      options: ['20°', '35°', '45°', '55°'],
      correctIndex: 1,
      explanation: '70° lik tepe açısı açıortay ile 35° ve 35° olarak ikiye ayrılır.',
    },
  },
  {
    id: 'mat-tema-6',
    title: '6. Tema: Sayılar ve Nicelikler (2)',
    subtopics:
      'Gerçek yaşam durumlarında oran ilişkisi muhakemesi, orantılı durumlar ve orantı sabitinin (k) yorumlanması, doğru orantı problemleri.',
    nextGenScenario: 'Birim fiyat karşılaştırması, harita ölçeği ve üretim hızı orantıları',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'İki nicelikten biri artarken diğeri aynı oranda artıyorsa (y/x = k sabit) doğru orantı vardır. Orantı sabiti k, bir birim karşılığına düşen miktarı (ör. 1 L yakıtla gidilen km) ifade eder.',
      keyFormula: 'Doğru Orantı: y/x = k (sabit)  |  a/b = c/d ⇒ a·d = b·c',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'A marketinde 600 g peynir 150 TL, B marketinde 800 g aynı peynir 184 TL dir.',
      visualSummary: 'A: 150 ÷ 6 = 25 TL/100g  |  B: 184 ÷ 8 = 23 TL/100g  ⇒  B daha ekonomik',
    },
    step3Problem: {
      question: '240 bilye yaşları 3, 4 ve 5 olan üç kardeşe yaşlarıyla doğru orantılı paylaştırılıyor. En büyük kardeş kaç bilye alır?',
      steps: [
        '1. Adım: Paylar 3k, 4k ve 5k olur → 3k + 4k + 5k = 12k = 240.',
        '2. Adım: k = 240 ÷ 12 = 20.',
        '3. Adım: En büyük kardeş = 5 × 20 = 100 bilye.',
      ],
      options: ['60', '80', '100', '120'],
      correctIndex: 2,
      explanation: '5 × 20 = 100 bilye alır.',
    },
  },
  {
    id: 'mat-tema-7',
    title: '7. Tema: Veriden Olasılığa',
    subtopics:
      'Örnek uzay ve teorik olasılık hesaplama, eşit olasılıklı olaylar, bir olayın ve tümleyeninin olasılığı, ayrık ve ayrık olmayan olaylar.',
    nextGenScenario: 'Zar/kart deneyleri, tümleyen çıkarımı ve ayrık olay sınıflandırması',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Bir deneyin tüm olası çıktıları örnek uzayı oluşturur. Bir olayın olasılığı P(A) = İstenen/Tümü formülüyle bulunur ve tümleyeniyle toplamı P(A) + P(A′) = 1 dir. Ortak çıktısı olmayan olaylar ayrık olaylardır.',
      keyFormula: 'P(A) + P(A′) = 1  |  Ayrık Olay: Ortak çıktı yok (∅)',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'Hilesiz zar atıldığında “Çift sayı gelmesi” {2,4,6} ve “Asal sayı gelmesi” {2,3,5} olayları inceleniyor.',
      visualSummary: 'İkisi de 3/6 = 1/2 (Eşit olasılıklı) | Ortak çıktı {2} var → Ayrık olmayan olaylar',
    },
    step3Problem: {
      question: '1’den 20’ye kadar numaralı toplardan rastgele çekilen bir topun üzerinde tam kare sayı yazma olasılığı nedir?',
      steps: [
        '1. Adım: Tüm olası çıktılar (örnek uzay) = 20.',
        '2. Adım: 1–20 arası tam kare sayılar = {1, 4, 9, 16} (4 adet).',
        '3. Adım: Olasılık = 4/20 = 1/5.',
      ],
      options: ['1/10', '3/20', '1/5', '1/4'],
      correctIndex: 2,
      explanation: '4/20 sadeleşirse 1/5 bulunur.',
    },
  },
  {
    id: 'mat-tema-8',
    title: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
    subtopics:
      'Cebirsel ifadelerle toplama-çıkarma-çarpma, eşitliğin korunumu, 1. dereceden denklem/eşitsizlikler, doğrulama-ispat ve algoritma yapılandırma.',
    nextGenScenario: 'Terazi dengesi, yük sınırı eşitsizliği, cebirsel ispat ve akış şeması',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Eşitliğin iki yanına aynı işlem uygulanarak denklem çözülür. Cebirsel ifadeler genel matematiksel ispatlar (ör. 3(n+2)) ve sözde kod/akış şeması algoritmaları kurmak için kullanılır.',
      keyFormula: 'Eşitlik Korunumu  |  −3(2a − 4b) = −6a + 12b  |  75 + 45x ≤ 480',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'Algoritma: x değerini oku → y = 3x − 4 hesapla → Eğer y > 20 ise y = y ÷ 2 yap, değilse y = y + 5 yap.',
      visualSummary: 'Girdi x = 10  →  y = 3(10) − 4 = 26  →  26 > 20 doğru  ⇒  Çıktı = 13',
    },
    step3Problem: {
      question: 'Hangi sayının 3 katının 4 eksiği, aynı sayının 2 fazlasının 2 katına eşittir?',
      steps: [
        '1. Adım: 3x − 4 = 2(x + 2) denklemini kur.',
        '2. Adım: Dağılma → 3x − 4 = 2x + 4.',
        '3. Adım: x = 8 bulunur.',
      ],
      options: ['6', '8', '10', '12'],
      correctIndex: 1,
      explanation: '3(8) − 4 = 20 ve 2(8 + 2) = 20 olduğundan x = 8 dir.',
    },
  },
  {
    id: 'mat-tema-9',
    title: '9. Tema: Geometrik Nicelikler (2)',
    subtopics:
      '2B-3B görünümler, prizma açınımı, yüzey alanı ve hacim birimleri; daire ve daire dilimi alanı, yamuk ve eşkenar dörtgenin alan bağıntıları.',
    nextGenScenario: 'Akvaryum hacmi (Litre), kutu açınımı ve daire dilimi/yamuk alanları',
    step1Discovery: {
      title: '1. Kavram Keşfi',
      body: 'Dikdörtgenler prizmasında Hacim = a·b·c (1 dm³ = 1 Litre) ve Yüzey Alanı = 2(ab+ac+bc) dir. Daire dilimi alanı = πr²·(α/360°), Eşkenar dörtgen alanı = (e·f)/2, Yamuk alanı = ((a+c)·h)/2 dir.',
      keyFormula: 'V = a·b·c (1 dm³ = 1 L)  |  Dilim = πr²·(α/360°)  |  Yamuk = (a+c)h/2',
    },
    step2Modeling: {
      title: '2. Günlük Hayat Modellemesi',
      scenario: 'Alt tabanı 14 cm, üst tabanı 8 cm, yüksekliği 6 cm olan yamuk kartondan yarıçapı 2 cm olan yarım daire kesilip çıkarılıyor (π = 3).',
      visualSummary: 'Yamuk = ((14+8)×6)/2 = 66 cm²  |  Yarım Daire = (3×2²)/2 = 6 cm²  ⇒  Kalan: 60 cm²',
    },
    step3Problem: {
      question: 'Yarıçapı 6 cm olan dairede merkez açısı 120° olan daire diliminin alanı kaç cm² dir? (π = 3)',
      steps: [
        '1. Adım: Tam daire alanı = π·r² = 3 × 6² = 108 cm².',
        '2. Adım: 120° / 360° = 1/3 olduğundan dilim alanı = 108 ÷ 3 = 36 cm².',
      ],
      options: ['18 cm²', '36 cm²', '54 cm²', '108 cm²'],
      correctIndex: 1,
      explanation: '3 × 36 × (120/360) = 36 cm².',
    },
  },
];

export const GRADE7_FEN_MODULES: ScienceExperimentModule[] = [
  {
    id: 'fen-uzay',
    title: 'Uzay Çağı',
    subtopics: 'Uzay teknolojileri, teleskoplar, yıldız yaşam döngüsü, gök adalar.',
    hypothesis: 'Hipotez: Uzay teleskopları, Dünya atmosferinin bozucu etkisinin dışında konumlandığı için yer teleskoplarına kıyasla daha net görüntü elde eder.',
    simType: 'space',
    simQuestion: 'Teleskop mercek çapını veya konumunu (Yer vs. Uzay) değiştirerek görüntü netliğini ve ışık kirliliğini test et.',
    variables: {
      independent: 'Teleskopun bulunduğu ortam (Atmosfer içi vs. Uzay boşluğu)',
      dependent: 'Görüntü netliği ve tespit edilebilen derin uzay detayı',
      controlled: 'Gözlemlenen yıldız kümesi ve ayna/mercek çapı',
    },
    question: {
      prompt: 'İki özdeş teleskoptan birini şehir merkezine, diğerini ışık kirliliğinin olmadığı yüksek bir dağ gözlemevine kuran araştırmacının BAĞIMSIZ değişkeni nedir?',
      options: [
        'Teleskobun mercek türü',
        'Kurulduğu bölgedeki ışık kirliliği ve rakım',
        'Gözlem sırasında izlenen gezegen',
        'Elde edilen görüntü kalitesi',
      ],
      correctIndex: 1,
      explanation: 'Araştırmacının kendi isteğiyle farklı seçtiği koşul (konum / ışık kirliliği) bağımsız değişkendir.',
    },
  },
  {
    id: 'fen-kuvvet',
    title: 'Kuvvet ve Enerjiyi Keşfedelim',
    subtopics: 'Kütle ve ağırlık farkı, fiziksel iş, kinetik ve potansiyel enerji dönüşümleri, sürtünme kuvveti.',
    hypothesis: 'Hipotez: Eğik düzlemdeki serbest bırakma yüksekliği artırıldıkça bilyenin tabandaki kinetik enerjisi artar.',
    simType: 'energy',
    simQuestion: 'Eğik düzlem yüksekliğini ve zemin sürtünmesini ayarlayarak taban hızı ile enerji dönüşümünü gözlemle.',
    variables: {
      independent: 'Bilyenin bırakıldığı yükseklik (h)',
      dependent: 'Tabana ulaştığındaki kinetik enerji ve sürat',
      controlled: 'Bilyenin kütlesi ve rampa yüzeyi',
    },
    question: {
      prompt: 'Kütleleri eşit iki araç aynı yükseklikten biri cam zeminde diğeri kum zeminde serbest bırakılıyor. Kum zemindeki aracın daha kısa mesafede durmasının temel nedeni nedir?',
      options: [
        'Cam zeminde çekim kuvvetinin artması',
        'Kum zemindeki sürtünme kuvvetinin kinetik enerjiyi daha hızlı ısıya dönüştürmesi',
        'Kütlenin cam zeminde artması',
        'Kum zeminde potansiyel enerjinin olmaması',
      ],
      correctIndex: 1,
      explanation: 'Pürüzlü kum zeminde sürtünme kuvveti büyüktür ve kinetik enerjiyi ısı enerjisine dönüştürerek aracı yavaşlatır.',
    },
  },
  {
    id: 'fen-sistemler',
    title: 'Vücudumuzdaki Sistemler',
    subtopics: 'Mitoz ve mayoz bölünme evreleri ve farkları, insanda üreme, büyüme ve gelişme.',
    hypothesis: 'Hipotez: Mayoz bölünme sırasında gerçekleşen parça değişimi (krossing over), oluşan üreme hücrelerinin kalıtsal açıdan farklı olmasını sağlar.',
    simType: 'division',
    simQuestion: 'Mitoz ile Mayoz bölünme evrelerini karşılaştırarak kromozom sayısı ve yavru hücre çeşitliliğini gözlemle.',
    variables: {
      independent: 'Hücre bölünme türü (Mitoz vs. Mayoz)',
      dependent: 'Oluşan hücre sayısı, kromozom sayısı ve genetik çeşitlilik',
      controlled: 'Başlangıç ana hücresinin kromozom sayısı (2n = 46)',
    },
    question: {
      prompt: '2n = 46 kromozomlu bir vücut hücresi art arda 2 kez MİTOZ bölünme geçirirse oluşacak hücre sayısı ve kromozom sayısı kaç olur?',
      options: [
        '2 hücre, n = 23 kromozom',
        '4 hücre, 2n = 46 kromozom',
        '4 hücre, n = 23 kromozom',
        '8 hücre, 2n = 92 kromozom',
      ],
      correctIndex: 1,
      explanation: '2 kez mitozda 2² = 4 hücre oluşur ve mitozda kromozom sayısı daima sabit (2n = 46) kalır.',
    },
  },
  {
    id: 'fen-isik',
    title: 'Işığın Kırılması ve Mercekler',
    subtopics: 'Işığın soğurulması, renkler, mercek türleri (ince/kalın kenarlı) ve kullanım alanları.',
    hypothesis: 'Hipotez: İnce kenarlı mercek paralel gelen ışık ışınlarını odak noktasında toplarken, kalın kenarlı mercek ışınları dağıtarak kırar.',
    simType: 'lens',
    simQuestion: 'Mercek türünü (İnce Kenarlı / Kalın Kenarlı) değiştirerek paralel ışınların odaklanma davranışını test et.',
    variables: {
      independent: 'Kullanılan merceğin türü (ince / kalın kenarlı)',
      dependent: 'Işınların kırılma yönü (odakta toplanma veya dağılma)',
      controlled: 'Gönderilen ışık kaynağının şiddeti ve ortam (hava)',
    },
    question: {
      prompt: 'Ormanlık alanlara atılan su dolu şeffaf cam şişelerin güneşli günlerde yangına yol açabilmesi hangi mercek özelliğiyle açıklanır?',
      options: [
        'Kalın kenarlı mercek gibi ışığı dağıtmasıyla',
        'İnce kenarlı mercek gibi güneş ışınlarını tek bir noktada toplayıp ısıyı artırmasıyla',
        'Tüm ışığı tamamen soğurmasıyla',
        'Düzlem ayna gibi yansıtmasıyla',
      ],
      correctIndex: 1,
      explanation: 'Kavisli su dolu şişe ince kenarlı (yakınsak) mercek gibi davranarak ışığı bir noktada odaklar.',
    },
  },
  {
    id: 'fen-madde',
    title: 'Maddenin Doğasına Yolculuk',
    subtopics: 'Atomun yapısı, elementler ve sembolleri, bileşikler ve formülleri, karışımların ayrılması.',
    hypothesis: 'Hipotez: Kaynama noktaları farklı iki sıvıdan oluşan homojen karışım (ör. alkol-su) ayrımsal damıtma yöntemiyle bileşenlerine ayrılabilir.',
    simType: 'matter',
    simQuestion: 'Karışım türünü seçip uygun ayırma tekniğini (Mıknatıs / Yoğunluk Farkı / Damıtma / Buharlaştırma) test et.',
    variables: {
      independent: 'Karışımın fiziksel özelliği ve seçilen ayırma düzeneği',
      dependent: 'Maddelerin saf olarak ayrılma başarısı',
      controlled: 'Karışım kütlesi ve başlangıç sıcaklığı',
    },
    question: {
      prompt: 'Zeytinyağı-su karışımı, demir tozu-kum karışımı ve tuzlu su karışımını ayırmak için sırasıyla hangi düzenekler kurulmalıdır?',
      options: [
        'Süzme → Damıtma → Mıknatıs',
        'Ayırma hunisi → Mıknatıs → Buharlaştırma',
        'Eleme → Ayırma hunisi → Süzme',
        'Mıknatıs → Buharlaştırma → Ayırma hunisi',
      ],
      correctIndex: 1,
      explanation: 'Zeytinyağı-su (yoğunluk farkı: ayırma hunisi), demir-kum (mıknatıs), tuz-su (buharlaştırma) ile ayrılır.',
    },
  },
  {
    id: 'fen-elektrik',
    title: 'Elektriklenme',
    subtopics: 'Elektrik yükleri, elektroskop, elektriklenme çeşitleri ve topraklama.',
    hypothesis: 'Hipotez: Ebonit çubuk yün kumaşa sürtüldüğünde negatif (−) yükle yüklenir ve nötr elektroskoba yaklaştırıldığında yaprakların açılmasına neden olur.',
    simType: 'electric',
    simQuestion: 'Çubuk-kumaş ikilisini ve elektroskoba yaklaştırma/dokundurma adımını seçerek yük dağılımını gözlemle.',
    variables: {
      independent: 'Sürtünen cismin yük cinsi (+ veya −)',
      dependent: 'Elektroskop yapraklarının açılma veya kapanma durumu',
      controlled: 'Ortamın nem oranı ve elektroskobun ilk yük durumu',
    },
    question: {
      prompt: 'Negatif (−) yüklü elektroskoba, yük miktarı bilinmeyen bir çubuk yaklaştırıldığında yaprakların BİRAZ KAPANDIĞI görülüyor. Çubuk hakkında ne kesin söylenebilir?',
      options: [
        'Çubuk kesinlikle negatif (−) yüklüdür.',
        'Çubuk pozitif (+) yüklü veya nötr olabilir.',
        'Elektroskop tamamen topraklanmıştır.',
        'Aynı yükler birbirini çekmiştir.',
      ],
      correctIndex: 1,
      explanation: 'Zıt (+) yüklü çubuk yapraklardaki (−) yükleri topuza çekerek yaprakları kapatır; nötr cisimler de etkiyle benzer azalma yapabilir.',
    },
  },
  {
    id: 'fen-surdurulebilir',
    title: 'Sürdürülebilir Yaşam',
    subtopics: 'Evsel atıklar, geri dönüşüm, enerji tasarrufu.',
    hypothesis: 'Hipotez: Kâğıt, plastik, cam ve metal atıkların kaynağında ayrıştırılması ham madde tüketimini ve enerji kullanımını büyük oranda azaltır.',
    simType: 'recycle',
    simQuestion: 'Geri dönüştürülen atık miktarını ayarlayarak kurtarılan ağaç, su ve enerji tasarrufunu hesapla.',
    variables: {
      independent: 'Geri dönüşüm kutularına ayrıştırılan atık oranı (%)',
      dependent: 'Tasarruf edilen elektrik enerjisi (kWh) ve korunan doğal kaynak',
      controlled: 'Okul veya mahalle nüfusu ve günlük tüketim',
    },
    question: {
      prompt: 'Bir alüminyum içecek kutusunu sıfırdan cevherden üretmek yerine geri dönüştürmek %95 enerji tasarrufu sağlar. Aşağıdaki ifadelerden hangisi bilimsel çıkarımdır?',
      options: [
        'Alüminyum atıklar geri dönüşemez.',
        'Metallerin geri kazanımı madencilik kaynaklı enerji ve karbon salımını ciddi ölçüde düşürür.',
        'Evsel yağların lavaboya dökülmesi enerji üretir.',
        'Sadece plastik atıklar geri dönüştürülebilir.',
      ],
      correctIndex: 1,
      explanation: 'Metal geri dönüşümü hem maden rezervlerini korur hem de cevher işleme enerjisinden %95’e varan tasarruf sağlar.',
    },
  },
];

export const GRADE7_SOSYAL_MODULES: SocialThemeModule[] = [
  {
    id: 'sos-birlikte',
    title: 'Birlikte Yaşamak',
    subtopics: 'Etkili iletişim, kitle iletişim araçları ve medya okuryazarlığı.',
    empathy: {
      eraOrRole: '7. Sınıf Öğrencisi & Dijital Vatandaş Perspektifi',
      primaryText: '“Sınıf arkadaşım sunum yaparken heyecanlandı ve bir cümleyi unuttu. Gülmek yerine ‘Heyecanlanman çok normal, devam etmeni bekliyorum’ dedim.”',
      reflectionPrompt: 'Empati ve Ben Dili, kırıcı eleştiriyi yapıcı desteğe nasıl dönüştürür?',
    },
    mapLiteracy: {
      mapTitle: 'Kitle İletişim & Medya Doğrulama Akışı',
      mapKind: 'communication',
      highlights: [
        'Kaynak Güvenilirliği: Haberin resmî/doğrulanabilir kaynağını kontrol et',
        'Tekzip Hakkı: Yanlış habere karşı düzeltme ve cevap hakkı',
        'Özel Hayatın Gizliliği: İzinsiz görüntü ve veri paylaşmama',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Sosyal Medyada Doğrulanmamış Haber',
      caseText: 'Sosyal medyada “Okullar yarın tatil edildi!” başlıklı kaynaksız bir görsel hızla yayılıyor. Elif haberi paylaşmadan önce Millî Eğitim Bakanlığı resmî duyurularına bakıyor ve haberin eski yıla ait olduğunu fark ediyor.',
      question: 'Elif’in bu davranışı hangi beceriyle doğrudan ilgilidir?',
      options: ['Sen Dili kullanımı', 'Medya okuryazarlığı ve eleştirel doğrulama', 'İskân politikası', 'Ters orantı'],
      correctIndex: 1,
      explanation: 'Kaynağı belirsiz bilgiyi paylaşmadan önce resmî kaynaklardan teyit etmek medya okuryazarlığının temelidir.',
    },
  },
  {
    id: 'sos-evimiz',
    title: 'Evimiz Dünya',
    subtopics: 'Türkiye’de nüfusun dağılışı, göçün nedenleri ve sonuçları, yerleşme ve seyahat özgürlüğü.',
    empathy: {
      eraOrRole: 'Mevsimlik Tarım İşçisi Ailesinin Gözünden',
      primaryText: '“Her yaz fındık hasadı için ailemle memleketimizden Karadeniz’e gidiyoruz. İş bitince okul açılırken yeniden evimize dönüyoruz.”',
      reflectionPrompt: 'Geçici göçlerin çocukların eğitim ve yaşam koşullarına etkileri nelerdir?',
    },
    mapLiteracy: {
      mapTitle: 'Türkiye Nüfus & İç Göç Haritası Okuma',
      mapKind: 'migration',
      highlights: [
        'Marmara & Kıyı Ege: Sanayi, ulaşım, ılıman iklim → Yoğun nüfus',
        'Doğu Anadolu’nun yüksek kesimleri: Engebe, sert iklim → Seyrek nüfus',
        'İç Göç Yönü: Kırsal ve az gelişmiş alanlardan sanayi/hizmet kentlerine',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Nüfus Piramidi Yorumlama',
      caseText: 'Bir ülkenin nüfus piramidinin tabanı giderek daralıyor, ortanca yaşı yükseliyor ve 65+ yaş nüfus oranı artıyorsa o ülkede doğum oranlarının azaldığı ve yaşam süresinin uzadığı anlaşılır.',
      question: 'Buna göre bu ülke gelecekte hangi sosyal durumla karşılaşabilir?',
      options: [
        'Çalışma çağındaki genç iş gücü açığı ve yaşlı nüfus bakım ihtiyacının artması',
        'İlkokul sayısının hızla yetersiz kalması',
        'Doğum oranlarının rekor kırması',
        'Tarımsal alanların kendiliğinden genişlemesi',
      ],
      correctIndex: 0,
      explanation: 'Tabanı daralan (genç nüfusu azalan) piramitlerde gelecekte iş gücü ihtiyacı ve yaşlı nüfus oranı artar.',
    },
  },
  {
    id: 'sos-miras',
    title: 'Ortak Mirasımız',
    subtopics: 'Osmanlı Devleti’nin kuruluşu ve yükselmesi, Avrupa’daki uyanış (Rönesans, Reform, Coğrafi Keşifler), Türk-İslam bilginleri.',
    empathy: {
      eraOrRole: 'Fatih Sultan Mehmet Dönemi İstanbul Fermanı',
      primaryText: '“Fetih sonrası şehir halkına din, ibadet ve ticaret özgürlüğü tanıyan fermanımızla her inançtan insanın huzurla yaşamasını güvence altına aldık.”',
      reflectionPrompt: 'Osmanlı’nın istimalet (hoşgörü) siyaseti çok kültürlü yapıyı nasıl bir arada tuttu?',
    },
    mapLiteracy: {
      mapTitle: 'Osmanlı Büyüme Rotası & Coğrafi Keşifler',
      mapKind: 'ottoman',
      highlights: [
        'Söğüt → Bursa → İznik → Edirne → İstanbul → Balkanlar',
        'Coğrafi Keşifler: İpek ve Baharat Yolları önem kaybederken Atlas Okyanusu limanları yükseldi',
        'Rönesans: İtalya’da bilim, sanat ve düşüncede yeniden doğuş',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Ferman Metni Yorumlama',
      caseText: '“Rumeli’de yeni fethedilen topraklara Anadolu’dan konar-göçer Türkmen aileler yerleştirilsin; toprak boş kalmasın, üretim sürsün ve yol güvenliği sağlansın.”',
      question: 'Yukarıdaki ferman emri Osmanlı Devleti’nin hangi politikasını açıklamaktadır?',
      options: ['Devşirme Sistemi', 'İskân Politikası', 'Kapitülasyonlar', 'Sanayi İnkılabı'],
      correctIndex: 1,
      explanation: 'Fethedilen bölgelere Türkmen nüfus yerleştirerek hem Türkleşmeyi hem tarımsal üretimi sağlamak İskân Politikasıdır.',
    },
  },
  {
    id: 'sos-demokrasi',
    title: 'Yaşayan Demokrasimiz',
    subtopics: 'Demokrasinin tarihsel gelişimi, Türk tarihinde demokrasi adımları, aktif vatandaşlık.',
    empathy: {
      eraOrRole: '1934 TBMM Oturumunda Bir Kadın Seçmen',
      primaryText: '“Önce belediye, sonra muhtarlık, bugün ise milletvekili seçme ve seçilme hakkına kavuştuk. Artık mecliste söz sahibiyiz.”',
      reflectionPrompt: 'Seçme-seçilme hakkının tüm yurttaşlara eşit tanınması demokrasiyi nasıl güçlendirir?',
    },
    mapLiteracy: {
      mapTitle: 'Demokrasi Tarih Şeridi & Aktif Yurttaşlık',
      mapKind: 'population',
      highlights: [
        '1215 Magna Carta · Sened-i İttifak (1808) · Tanzimat (1839) · Meşrutiyet (1876)',
        '23 Nisan 1920 TBMM · 29 Ekim 1923 Cumhuriyet · 1934 Kadınlara Milletvekilliği',
        'Aktif Vatandaşlık: Oy kullanmak, vergi vermek, dilekçe ve STK katılımı',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Mahalle Parkı Dilekçesi',
      caseText: 'Mahalledeki öğrenciler güvenli bisiklet yolu yapılması için imza toplayıp belediyeye resmî dilekçe veriyor ve kent konseyi toplantısında projelerini sunuyor.',
      question: 'Öğrencilerin bu girişimi demokrasinin hangi özelliğine örnektir?',
      options: [
        'Katılımcı ve aktif yurttaşlık',
        'Oligarşi yönetimi',
        'Mutlak monarşi',
        'Sansür uygulaması',
      ],
      correctIndex: 0,
      explanation: 'Dilekçe hakkını kullanmak ve yerel yönetime öneri sunmak katılımcı demokrasinin gereğidir.',
    },
  },
  {
    id: 'sos-ekonomi',
    title: 'Hayatımızdaki Ekonomi',
    subtopics: 'Topraktan üretime (tarım ve sanayi), vakıf kültürü, meslek seçimi ve dijital ekonomi.',
    empathy: {
      eraOrRole: 'Osmanlı Dönemi Ahilik Çırağı & Vakıf Görevlisi',
      primaryText: '“Ustam bana yalnızca kaliteli ayakkabı dikmeyi değil, müşteriye dürüst davranmayı ve kazancımızın bir kısmını vakıf aracılığıyla ihtiyaç sahiplerine ayırmayı öğretti.”',
      reflectionPrompt: 'Ahilik ve vakıf geleneği günümüz meslek etiği ve dayanışmasına nasıl ilham verir?',
    },
    mapLiteracy: {
      mapTitle: 'Üretimden Dijital Ekonomiye Dönüşüm',
      mapKind: 'economy',
      highlights: [
        'Tarım & Toprak: Tımar sisteminden modern sulama ve tarım teknolojilerine',
        'Vakıf Kültürü: Darüşşifa, medrese, imarethane gibi sivil sosyal destek ağı',
        'Dijital Ekonomi: E-ticaret, yazılım, veri analizi ve yeşil enerji meslekleri',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Geleceğin Mesleğini Seçmek',
      caseText: 'Teknoloji ve çizim yeteneğini seven, takım çalışmasında başarılı bir öğrenci kendi ilgi ve yeteneklerini araştırarak Endüstriyel Tasarım ve Yapay Zekâ alanlarına yöneliyor.',
      question: 'Meslek seçiminde en sağlıklı yaklaşım aşağıdakilerden hangisidir?',
      options: [
        'Sadece arkadaşlarının seçtiği bölümü yazmak',
        'İlgi, yetenek, değerler ve çağın değişen meslek ihtiyaçlarını birlikte değerlendirmek',
        'Hiç araştırma yapmadan karar vermek',
        'Sadece geçmişte popüler olan mesleklere bakmak',
      ],
      correctIndex: 1,
      explanation: 'Bireyin kendi yetenek ve ilgilerini geleceğin meslek trendleriyle birleştirmesi mutlu ve verimli bir kariyer sağlar.',
    },
  },
  {
    id: 'sos-teknoloji',
    title: 'Teknoloji ve Sosyal Bilimler',
    subtopics: 'Bilimin öncüleri, dijital dünyada etik ve küresel sorunlara çözümler.',
    empathy: {
      eraOrRole: 'Bilim İnsanı Piri Reis & Cezeri Atölyesinden',
      primaryText: '“Hem önceki denizcilerin haritalarını inceledim hem kendi gözlemlerimi ekledim; bilim öncekilerin birikimi üzerine sabırla inşa edilir.”',
      reflectionPrompt: 'Özgür düşünce ortamı bilimsel ilerlemeyi nasıl hızlandırır?',
    },
    mapLiteracy: {
      mapTitle: 'Küresel Sorunlar & Bilimsel Çözüm Haritası',
      mapKind: 'science',
      highlights: [
        'Türk-İslam Bilginleri: Harezmi (Cebir), İbn-i Sina (Tıp), Cezeri (Robotik), Ali Kuşçu (Astronomi)',
        'Dijital Etik: Telif hakkı, kaynak gösterme, siber zorbalığa karşı durma',
        'Küresel Çözümler: İklim değişikliği, temiz su erişimi, gıda güvenliği',
      ],
    },
    caseAnalysis: {
      caseTitle: 'Vaka Analizi: Ödevde Kaynak Gösterme ve Telif',
      caseText: 'Kerem, Sosyal Bilgiler sunumu için internetten bulduğu bilimsel makalelerin yazar adını ve yayın bağlantısını slaytların sonundaki Kaynakça bölümüne ekliyor.',
      question: 'Kerem’in bu davranışı hangi etik ilkeye uygundur?',
      options: [
        'Emeğe saygı ve telif/atıf etiği',
        'Bilgi gizleme',
        'Dijital korsanlık',
        'Doğrulanmamış içerik yayma',
      ],
      correctIndex: 0,
      explanation: 'Alıntılanan eserin sahibini belirtmek bilimsel dürüstlük ve telif hakkına saygının gereğidir.',
    },
  },
];

export const GRADE7_ENGLISH_MODULES: EnglishA23Module[] = [
  {
    id: 'eng-school',
    theme: '1. School Life & Education',
    grammarFocus: 'Should / Must & Present Simple (School Clubs, Celebrations)',
    dialogue: {
      situation: 'Two students are talking about joining a school club and preparing for Republic Day.',
      lines: [
        { speaker: 'Maya', text: 'Hi Emre! Which school club do you want to join this term?' },
        { speaker: 'Emre', text: 'I love doing experiments, so I want to join the Science Club.' },
        { speaker: 'Maya', text: 'Great choice! Also, we are decorating the hall for the 29 October celebration tomorrow.' },
      ],
      blankLineSpeaker: 'Emre',
      options: [
        'Let’s help prepare the flags and posters together!',
        'No, I graduated from university last summer.',
        'Global warming is melting the glaciers quickly.',
        'Turn left at the bakery and go straight ahead.',
      ],
      correctIndex: 0,
      explanation: 'The conversation is about school clubs and Republic Day preparations, so offering to help with flags and posters fits naturally.',
    },
    readingTask: {
      title: 'School Clubs Poster Scan',
      brochureText:
        'OAKWOOD MIDDLE SCHOOL CLUBS · Robotics Club: Tuesdays 15:30 in Lab 2 (Free) · Drama Club: Thursdays 16:00 in the Hall · Chess Club: Fridays 15:00 in Library (Bring your own notebook). All 7th graders must register by Friday.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the poster?',
      options: [
        'Students do not pay money to join the Robotics Club.',
        'The Drama Club meets on Thursday afternoon.',
        'The Chess Club takes place in the school library.',
        'Students can register for the clubs next month.',
      ],
      correctIndex: 3,
      explanation: 'The poster states "All 7th graders must register by Friday", NOT next month.',
    },
  },
  {
    id: 'eng-classroom',
    theme: '2. Classroom Life & Learning',
    grammarFocus: 'Simple Past Tense & Sequencers (Project Planning, Numbers)',
    dialogue: {
      situation: 'Planning a science poster project in the classroom.',
      lines: [
        { speaker: 'Selin', text: 'How did you organize the steps for our water-saving project?' },
        { speaker: 'Can', text: 'First, we collected data from 120 students. Then, we drew a bar chart.' },
      ],
      blankLineSpeaker: 'Selin',
      options: [
        'Awesome! What should we do next before presenting it?',
        'My uncle moved to Ankara in 1998.',
        'Elephants are heavier than cheetahs.',
        'There is a post office opposite the bank.',
      ],
      correctIndex: 0,
      explanation: 'Selin asks for the next step in their classroom project plan.',
    },
    readingTask: {
      title: 'Project Survey Chart',
      brochureText:
        'Class 7A Project Study Hours (100 Students Total): 45% study with flashcards, 30% practice online games, 15% watch video lessons, and 10% read summaries.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the chart?',
      options: [
        'Flashcards are the most popular study method in Class 7A.',
        'Thirty students prefer playing online learning games.',
        'More students watch video lessons than read summaries.',
        'Half of the class only reads summaries.',
      ],
      correctIndex: 3,
      explanation: 'Only 10% read summaries, not half (50%) of the class.',
    },
  },
  {
    id: 'eng-personal',
    theme: '3. Personal Life & Well-Being',
    grammarFocus: 'Should / Shouldn’t & Comparatives (Healthy Living, Screen Time)',
    dialogue: {
      situation: 'Talking about healthy routines and balanced technology use.',
      lines: [
        { speaker: 'Ece', text: 'I feel tired all the time because I play tablet games until midnight.' },
        { speaker: 'Liam', text: 'That is too much screen time!' },
      ],
      blankLineSpeaker: 'Liam',
      options: [
        'You should turn off your screens earlier and sleep at least 8 hours.',
        'You must eat more fast food every evening.',
        'I will visit the museum next Tuesday.',
        'Saturn has beautiful icy rings.',
      ],
      correctIndex: 0,
      explanation: 'Giving healthy advice with "should" directly answers Ece’s tiredness problem.',
    },
    readingTask: {
      title: 'Healthy Teen Flyer',
      brochureText:
        'WELL-BEING TIPS: Drink 2 liters of water daily · Exercise for 40 minutes outdoors · Never spend more than 2 hours on recreational screens · Fresh fruit is healthier than sugary snacks.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the flyer?',
      options: [
        'Outdoor exercise for 40 minutes is recommended.',
        'Sugary snacks are worse for your health than fresh fruit.',
        'Teens should spend over 4 hours on recreational screens.',
        'Drinking enough water daily is important.',
      ],
      correctIndex: 2,
      explanation: 'The flyer says NEVER spend more than 2 hours on recreational screens.',
    },
  },
  {
    id: 'eng-family',
    theme: '4. Family Life & Home',
    grammarFocus: 'Simple Past Tense & Comparatives (Generations, Family Bonds)',
    dialogue: {
      situation: 'Asking grandfather about childhood life at home.',
      lines: [
        { speaker: 'Yusuf', text: 'Grandpa, how did your family spend evenings when you were 13?' },
        { speaker: 'Grandpa', text: 'We didn’t have smartphones, so we sat together and told stories.' },
      ],
      blankLineSpeaker: 'Yusuf',
      options: [
        'That sounds warmer and more peaceful than staring at screens!',
        'Mars is called the Red Planet.',
        'You mustn’t hunt endangered tigers.',
        'The pharmacy is next to the cinema.',
      ],
      correctIndex: 0,
      explanation: 'Yusuf compares past family evenings with modern screen habits using a comparative adjective.',
    },
    readingTask: {
      title: 'Three Generations Note',
      brochureText:
        'My grandmother was born in a small village in 1955. She walked 3 km to school every morning. Today, my cousin rides a school bus and checks homework online. Both generations value family dinners every Sunday.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the text?',
      options: [
        'The grandmother grew up in a small village.',
        'The cousin uses the internet for homework.',
        'The grandmother took the school bus every morning.',
        'The family still enjoys Sunday dinners together.',
      ],
      correctIndex: 2,
      explanation: 'The grandmother WALKED 3 km to school; she did not take a school bus.',
    },
  },
  {
    id: 'eng-city',
    theme: '5. Life in the Neighbourhood & City',
    grammarFocus: 'Prepositions, Must / Should (Public Buildings, City Life)',
    dialogue: {
      situation: 'Helping a tourist find public places in the neighbourhood.',
      lines: [
        { speaker: 'Tourist', text: 'Excuse me, I need to send a postcard and buy some medicine.' },
        { speaker: 'Ali', text: 'Sure! The post office is right next to the green library.' },
      ],
      blankLineSpeaker: 'Ali',
      options: [
        'And the pharmacy is across from the post office, on Oak Street.',
        'You should recycle plastic bottles at home.',
        'Dinosaurs became extinct millions of years ago.',
        'I was born in İzmir in 2013.',
      ],
      correctIndex: 0,
      explanation: 'The tourist asked for both a postcard (post office) and medicine (pharmacy).',
    },
    readingTask: {
      title: 'Green City Neighbourhood Map',
      brochureText:
        'CITY GUIDE: The Municipality is opposite the Central Park. You can report lost items there. Next to the park is the Art Gallery (open Tuesday–Sunday, closed Mondays). Bikes are allowed on every avenue.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the guide?',
      options: [
        'People can ride bikes on every avenue.',
        'The Art Gallery is open seven days a week.',
        'The Municipality sits across from Central Park.',
        'You can report lost items at the Municipality.',
      ],
      correctIndex: 1,
      explanation: 'The Art Gallery is closed on Mondays, so it is open six days a week, not seven.',
    },
  },
  {
    id: 'eng-culture',
    theme: '6. Life in the World & Culture',
    grammarFocus: 'Comparatives & Superlatives (World Cultures & Sports)',
    dialogue: {
      situation: 'Comparing traditional sports and cultural festivals across countries.',
      lines: [
        { speaker: 'Deniz', text: 'Which international sport do you think is the most exciting?' },
        { speaker: 'Klara', text: 'I think archery and volleyball are thrilling, because both need focus.' },
      ],
      blankLineSpeaker: 'Deniz',
      options: [
        'True! Volleyball is faster than golf and requires great teamwork.',
        'Do not throw litter into the forest.',
        'There is a bakery behind the fire station.',
        'If you heat ice, it melts into water.',
      ],
      correctIndex: 0,
      explanation: 'Deniz continues comparing sports using comparatives ("faster than").',
    },
    readingTask: {
      title: 'World Culture & Sports Festival',
      brochureText:
        'FESTIVAL SCHEDULE: Traditional Oil Wrestling Workshop at 10:00 (Turkey) · Origami Paper Folding at 13:00 (Japan) · Tea Ceremony & Folk Music at 15:30. All guests receive a free cultural passport.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the schedule?',
      options: [
        'Visitors can learn paper folding in the afternoon.',
        'The festival starts with a Turkish sport workshop.',
        'Guests have to buy the cultural passport for $10.',
        'Folk music takes place at 15:30.',
      ],
      correctIndex: 2,
      explanation: 'The text clearly states all guests receive a FREE cultural passport.',
    },
  },
  {
    id: 'eng-nature',
    theme: '7. Life in Nature',
    grammarFocus: 'Should / Must & Type 0-1 If Clauses (Wildlife, Endangered Animals)',
    dialogue: {
      situation: 'Discussing how to save endangered sea turtles and tigers.',
      lines: [
        { speaker: 'Bora', text: 'Why are loggerhead sea turtles endangered?' },
        { speaker: 'Eylül', text: 'Because plastic pollution harms the seas and bright lights confuse baby turtles.' },
      ],
      blankLineSpeaker: 'Bora',
      options: [
        'If we protect beaches and stop littering, more baby turtles will survive!',
        'He won two gold medals at the 2012 Olympics.',
        'Turn right into the grocery store.',
        'My grandfather was an honest farmer.',
      ],
      correctIndex: 0,
      explanation: 'Using an If Clause Type 1 ("If we protect..., more ... will survive") solves the wildlife problem.',
    },
    readingTask: {
      title: 'Wildlife Rescue Leaflet',
      brochureText:
        'SAVE THE SNOW LEOPARD: Snow leopards live in high snowy mountains of Central Asia. They are carnivores and hunt mountain goats. Because of habitat loss and illegal hunting, fewer than 6,500 remain today. We must protect mountain ecosystems.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the leaflet?',
      options: [
        'Snow leopards eat meat.',
        'They live in cold mountain areas in Central Asia.',
        'Illegal hunting threatens their population.',
        'Snow leopards are herbivores that only eat grass.',
      ],
      correctIndex: 3,
      explanation: 'The text states they are CARNIVORES (meat-eaters), not herbivores.',
    },
  },
  {
    id: 'eng-future',
    theme: '8. Life in the Universe & Future',
    grammarFocus: 'Future Tense (will / going to) & Type 1 If Clauses (Space & Predictions)',
    dialogue: {
      situation: 'Students sharing predictions about Mars missions and future technology.',
      lines: [
        { speaker: 'Zeynep', text: 'Do you think humans will build research stations on Mars by 2045?' },
        { speaker: 'Kaan', text: 'Yes, I am sure astronauts will explore Mars with smart robots.' },
      ],
      blankLineSpeaker: 'Zeynep',
      options: [
        'And I am going to study astronomy at university to design space rovers!',
        'You must stop at the red traffic light.',
        'Did you go to the bakery yesterday?',
        'Cheetahs run faster than kangaroos.',
      ],
      correctIndex: 0,
      explanation: '"I am going to study astronomy..." expresses a planned future goal fitting the space topic.',
    },
    readingTask: {
      title: 'Solar System Facts Sheet',
      brochureText:
        'OUR SOLAR SYSTEM: Jupiter is the largest planet. Mercury is the closest planet to the Sun and orbits fastest, though Venus is hotter because of its thick atmosphere. Scientists will send new orbiters to Europa (Jupiter’s icy moon) in the near future.',
      notCorrectQuestion: 'Which of the following is NOT correct according to the sheet?',
      options: [
        'Jupiter is bigger than all other planets in our solar system.',
        'Mercury is the hottest planet because it is closest to the Sun.',
        'Mercury travels around the Sun faster than Earth.',
        'Scientists plan to send orbiters to Jupiter’s moon Europa.',
      ],
      correctIndex: 1,
      explanation: 'The text explains that VENUS is hotter than Mercury because of its thick atmosphere.',
    },
  },
];

export const GRADE7_DIN_MODULES: DinUnitModule[] = [
  {
    id: 'din-1',
    title: '1. Ünite: Melek ve Ahiret İnancı',
    conceptMap: [
      { node: 'Görülen ve Görülemeyen Varlıklar', detail: 'Melekler (nûrdan, günahsız) · Cin ve Şeytan · Dört Büyük Melek (Cebrail, Mikail, İsrafil, Azrail) & Yazıcı/Sorgu Melekleri' },
      { node: 'Dünya ve Ahiret Aşamaları', detail: 'Dünya ahiretin tarlasıdır · Berzah (Kabir) → Kıyamet → Ba’s (Diriliş) → Haşir → Mizan → Cennet/Cehennem' },
      { node: 'Hz. İsa (a.s.)', detail: 'Hz. Meryem’in oğlu · Beşikte konuşma, hastaları iyileştirme mucizeleri · Kendisine İncil verilmiştir.' },
      { node: 'Nâs Suresi ve Anlamı', detail: 'İnsanların ve cinlerin kalplere verdiği vesvese şerrinden insanların Rabbi, Meliki ve İlahı Allah’a sığınma' },
    ],
    verseMatch: {
      quote: '“De ki: İnsanların Rabbine, insanların hükümdarına, insanların ilahına sığınırım; o sinsi vesvesecinin şerrinden.”',
      source: 'Nâs Suresi 1–6. Ayetler',
      options: [
        'İnsanı içten ve dıştan etkileyen kötü vesveselere karşı yalnızca Allah’a sığınılması gerektiği',
        'Yalnızca çok zengin kişilerin ahiretten sorumlu olduğu',
        'Meleklerin yılda bir gün görev yaptığı',
        'Dünya hayatının tamamen başıboş olduğu',
      ],
      correctIndex: 0,
      explanation: 'Nâs Suresi kalplere fısıldanan vesvese ve kötülüklerden Allah’a sığınmayı öğütler.',
    },
    dailyLifeCase: {
      scenario: 'Kimsenin görmediği bir anda yerdeki cüzdanı bulan Tarık, “Kimse görmese de hem Allah beni görüyor hem de Kiramen Kâtibin melekleri yazıyor; ahirette hesabı sorulur” diyerek cüzdanı sahibine teslim ediyor.',
      question: 'Tarık’ın bu tutumu melek ve ahiret inancının hangi etkisini gösterir?',
      options: ['İç denetim, sorumluluk bilinci ve dürüst davranma iradesi', 'Sadece gösteriş yapma isteği', 'Dünya hırsı', 'Hac ibadetinin vakti'],
      correctIndex: 0,
      explanation: 'Melek ve ahiret inancı bireye kimse görmese de dürüst, sabırlı ve sorumlu kalma bilinci kazandırır.',
    },
  },
  {
    id: 'din-2',
    title: '2. Ünite: Hac ve Kurban',
    conceptMap: [
      { node: 'Hac İbadeti ve Yapılışı', detail: 'Farzdır (ömürde 1 kez) · Farzları: 1. İhrama girmek, 2. Arafat’ta vakfe, 3. Kâbe’yi tavaf · Sa’y (Safa–Merve) & Şeytan Taşlama' },
      { node: 'Umre ve Önemi', detail: 'Sünnettir · Hac günleri dışında her zaman yapılabilir · İhram, tavaf ve sa’y vardır; Arafat vakfesi ve şeytan taşlama yoktur.' },
      { node: 'Kurban ve Hz. İsmail (a.s.)', detail: 'Allah’a yaklaşma (kurbiyet) ve paylaşma · Hz. İbrahim ve oğlu Hz. İsmail’in (a.s.) teslimiyeti ve Kâbe inşası' },
      { node: 'En’âm Suresi 162. Ayet', detail: '“Namazım, ibadetlerim (kurbanım), yaşamam ve ölümüm âlemlerin Rabbi Allah içindir.” (İhlas bilinci)' },
    ],
    verseMatch: {
      quote: '“De ki: Şüphesiz benim namazım da, diğer ibadetlerim de, yaşamam da, ölümüm de âlemlerin Rabbi Allah içindir.”',
      source: 'En’âm Suresi 162. Ayet',
      options: [
        'İbadetlerin ve tüm yaşamın yalnızca Allah’ın rızası gözetilerek ihlasla yapılması gerektiği',
        'Kurban etinin kimseye verilmemesi gerektiği',
        'Haccın yılın her günü farz olduğu',
        'Umrede Arafat vakfesinin zorunlu olduğu',
      ],
      correctIndex: 0,
      explanation: 'En’âm 162. ayet tüm ibadetlerin (namaz, hac, kurban) ve hayatın yalnızca Allah’a adanması gerektiğini öğretir.',
    },
    dailyLifeCase: {
      scenario: 'Kurban Bayramı’nda ailesiyle kurban etini üçe bölüp yoksullara, komşulara ve kendi ailelerine paylaştıran Zeynep, toplumda kimsenin bayram sevincinden mahrum kalmadığını görür.',
      question: 'Bu örnek olay kurban ibadetinin hangi toplumsal yönünü ortaya koyar?',
      options: [
        'Sosyal dayanışma, yardımlaşma ve kardeşlik bağlarını güçlendirmesi',
        'Yalnızca ticari kazanç sağlaması',
        'Yalnızca seyahat amacıyla yapılması',
        'Sadece bireysel bir etkinlik olması',
      ],
      correctIndex: 0,
      explanation: 'Kurban ibadeti sosyal yardımlaşmayı ve imkânı olmayanlarla paylaşmayı sağlar.',
    },
  },
  {
    id: 'din-3',
    title: '3. Ünite: Ahlaki Tutum ve Davranışlar',
    conceptMap: [
      { node: 'İslam’da Güzel Ahlak', detail: '“Ben ancak güzel ahlakı tamamlamak için gönderildim.” · İman ve ibadetin davranışa yansıması' },
      { node: 'Övdüğü Davranışlar', detail: 'Adalet (hak gözetmek), Dürüstlük (sıdk), Sabır (metanet & azim), Yardımseverlik, Özdenetim, Empati' },
      { node: 'Hz. Salih (a.s.)', detail: 'Semûd kavmine gönderildi · Kayanın içinden çıkan deve mucizesi ile imtihan · Sabır ve emanete saygı çağrısı' },
      { node: 'Felak Suresi ve Anlamı', detail: 'Sabahın Rabbi Allah’a; yaratılanların, karanlık gecenin, düğümlere üfleyenlerin ve hasetçinin şerrinden sığınma' },
    ],
    verseMatch: {
      quote: '“De ki: Yarattıklarının şerrinden, karanlığı çöktüğü zaman gecenin şerrinden... ve kıskandığı zaman hasetçinin şerrinden sabahın Rabbine sığınırım.”',
      source: 'Felak Suresi 1–5. Ayetler',
      options: [
        'Görünür görünmez kötülüklerden ve kıskançlık (haset) şerrinden Allah’a sığınıp güzel ahlakı korumak gerektiği',
        'Haset duygusunun insanlara faydalı olduğu',
        'Adalet ve dürüstlüğün önemsiz olduğu',
        'Sabrın tembellik anlamına geldiği',
      ],
      correctIndex: 0,
      explanation: 'Felak Suresi, insanı kıskançlıktan ve her türlü şerden koruyan tek sığınağın Allah olduğunu öğretir.',
    },
    dailyLifeCase: {
      scenario: 'Sınıf başkanı olan Emir, bir yarışma puanlamasında en yakın arkadaşı hata yaptığında bile taraf tutmadan herkese eşit kuralı uygular ve diğer arkadaşlarının hakkını korur.',
      question: 'Emir’in bu davranışı İslam’ın övdüğü hangi ahlaki tutumun doğrudan örneğidir?',
      options: ['Adalet ve dürüstlük', 'Haset ve kibir', 'İsraf ve gösteriş', 'Ön yargı ve ayrımcılık'],
      correctIndex: 0,
      explanation: 'Yakınımız bile olsa taraf tutmadan hak sahibine hakkını vermek adalet erdemidir.',
    },
  },
  {
    id: 'din-4',
    title: '4. Ünite: Allah’ın Kulu ve Elçisi: Hz. Muhammed',
    conceptMap: [
      { node: 'Allah’ın Kulu Olarak', detail: 'Diğer insanlar gibi doğar, çalışır, evlenir, sevinir, üzülür (Beşerî yön) · Kelime-i Şehadet: “Abdühû”' },
      { node: 'Allah’ın Elçisi Olarak', detail: 'Son peygamber (Hâtemü’l-Enbiyâ) · Tebliğ (bildirme), Tebyin (açıklama), Temsil (örnek olma)' },
      { node: 'Üsve-i Hasene (Güzel Örnek)', detail: 'Doğruluk (Muhammedü’l-Emin), merhamet, istişare (danışma), affedicilik ve adalet.' },
      { node: 'Kâfirûn Suresi ve Anlamı', detail: 'Tevhitte kararlı duruş ve inanç özgürlüğü: “Sizin dininiz size, benim dinim banadır.”' },
    ],
    verseMatch: {
      quote: '“De ki: Ben de sizin gibi ancak bir insanım; fakat bana ilâhınızın tek bir ilâh olduğu vahyediliyor.”',
      source: 'Kehf Suresi 110. Ayet',
      options: [
        'Hz. Muhammed’in (s.a.v.) hem Allah’ın kulu (insan) hem de vahiy alan elçisi olduğu',
        'Peygamberimizin hiç acıkmadığı ve yorulmadığı',
        'İnsanlara örnek olmasının imkânsız olduğu',
        'İstişareye ihtiyaç duymadığı',
      ],
      correctIndex: 0,
      explanation: 'Ayet Hz. Muhammed’in beşerî yönüyle bizden biri olduğunu, farkının ise Allah’tan vahiy almak olduğunu vurgular.',
    },
    dailyLifeCase: {
      scenario: 'Okul temsilcisi sınıf gezisi rotasına tek başına karar vermek yerine tüm sınıfın fikirlerini dinleyip oylama yaparak ortak karar alır.',
      question: 'Sınıf temsilcisinin bu tutumu Hz. Muhammed’in (s.a.v.) hangi sünnetiyle örtüşmektedir?',
      options: ['İstişare (danışma) ve ortak akla önem vermesi', 'Gösteriş yapması', 'Tek başına buyruk vermesi', 'Sorumluluktan kaçması'],
      correctIndex: 0,
      explanation: 'Peygamberimiz toplumsal kararlarda arkadaşlarıyla mutlaka istişare ederdi.',
    },
  },
  {
    id: 'din-5',
    title: '5. Ünite: İslam Düşüncesinde Yorumlar',
    conceptMap: [
      { node: 'Farklı Yorumların Sebebi', detail: 'Din tektir; insan anlayışı, bilgi birikimi, coğrafya, kültür ve sosyal değişim yorum çeşitliliği doğurur.' },
      { node: 'İnanç (İtikadi) Yorumlar', detail: 'Maturidilik (İmam Maturidi — akıl ve nakil dengesi) · Eşarilik (İmam Eşari)' },
      { node: 'Fıkhi (Uygulama) Yorumlar', detail: 'Hanefilik · Şafiilik · Malikilik · Hanbelilik · Caferilik (İbadet ve günlük hayat)' },
      { node: 'Tasavvufi Yorumlar', detail: 'Yesevilik (Ahmet Yesevi) · Kadirilik · Mevlevilik (Mevlana) · Nakşibendilik · Alevilik-Bektaşilik (Hacı Bektaş Veli)' },
    ],
    verseMatch: {
      quote: '“Hep birlikte Allah’ın ipine (Kur’an’a) sımsıkı sarılın; parçalanıp bölünmeyin.”',
      source: 'Âl-i İmrân Suresi 103. Ayet (Birlik & Hoşgörü İlkesi)',
      options: [
        'Farklı itikadi, fıkhi ve tasavvufi yorumlara rağmen Müslümanların birlik ve saygı içinde yaşaması gerektiği',
        'Farklı mezheplerin birbirine düşman olması gerektiği',
        'Kur’an’ın her coğrafyada değiştiği',
        'Tasavvufun yalnızca ticaretle ilgilendiği',
      ],
      correctIndex: 0,
      explanation: 'Mezhep ve tasavvufi yorum farklılıkları ayrılık değil, ortak temel etrafında kültürel ve ilmî zenginliktir.',
    },
    dailyLifeCase: {
      scenario: 'Aynı yurtta kalan iki arkadaşın biri Hanefi diğeri Şafii fıkhına göre abdest ve namaz uygulaması yapmaktadır; ikisi de birbirinin tercihine saygı duyarak kardeşçe yaşamaktadır.',
      question: 'Bu durum İslam düşüncesindeki yorumlara karşı hangi tutumu temsil eder?',
      options: [
        'Dinî yorum farklılıklarına saygı, hoşgörü ve birlik kültürü',
        'İnanç esaslarının inkârı',
        'İbadetlerin tamamen terk edilmesi',
        'Sadece tek yorumun zorla dayatılması',
      ],
      correctIndex: 0,
      explanation: 'Fıkhi ve tasavvufi yorum farklılıkları ibadet ve terbiye yöntemlerindedir; saygı ve kardeşlik esastır.',
    },
  },
];

