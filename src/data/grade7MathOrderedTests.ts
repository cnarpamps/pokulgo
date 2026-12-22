import type { MaarifTest } from './maarifTestsRegistry';

/**
 * 7. Sınıf Matematik — Türkiye Yüzyılı Maarif Modülü (TYMM) 9 Tema Sırasına Birebir Uyumlu Konu Testleri
 * Sıra:
 *  1. Tema: Sayılar ve Nicelikler (1)
 *  2. Tema: Geometrik Nicelikler (1)
 *  3. Tema: İstatistiksel Araştırma Süreci
 *  4. Tema: Dönüşüm
 *  5. Tema: Geometrik Şekiller
 *  6. Tema: Sayılar ve Nicelikler (2)
 *  7. Tema: Veriden Olasılığa
 *  8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler
 *  9. Tema: Geometrik Nicelikler (2)
 */
export const GRADE7_MATH_ORDERED_TESTS: MaarifTest[] = [
  // =========================================================================
  // 1. TEMA: SAYILAR VE NİCELİKLER (1)
  // =========================================================================
  {
    id: 'test-7-mat-tema-1',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 1,
    themeLabel: '1. Tema · Sayılar ve Nicelikler (1)',
    title: '1. Tema: Sayılar ve Nicelikler (1) — Rasyonel Sayılar & İşlemler',
    description:
      'Tam sayılar, rasyonel sayı kavramı, mutlak değer, sonlu/devirli ondalık açılımlar, sıralama-karşılaştırma, yoğunluk özelliği, tekrarlı çarpım ve en fazla üç adımlı rasyonel problemler.',
    estimatedMinutes: 15,
    questions: [
      {
        id: 'm7_t1_q1',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Sayı doğrusunda −2 ile −1 tam sayıları arası 4 eş parçaya bölünmüştür. −1 noktasından sola doğru 1. adımda bulunan rasyonel sayı aşağıdakilerden hangisidir?',
        options: ['-3/4', '-5/4', '-7/4', '-1/4'],
        correctIndex: 1,
        explanation:
          '−1 ile −2 arası 4 eşit parçaya ayrıldığı için −1’den sola 1 adım gidildiğinde −1 tam 1/4 = −5/4 rasyonel sayısı elde edilir.',
        visualChallenge: {
          id: 'm7_t1_v1',
          visualKind: 'number_line',
          prompt:
            'Sayı doğrusunda −2 ile −1 arası 4 eş parçaya bölünmüştür. −1’den sola 1. adımdaki sayı hangisidir?',
          paramA: -2,
          paramB: -1,
          paramC: 3,
          tagLabel: 'Tam Sayı & Rasyonel Sayı Doğrusu',
          options: ['-3/4', '-5/4', '-7/4', '-1/4'],
          correctIndex: 1,
          explanation: '−1 − 1/4 = −5/4 olarak konumlanır.',
        },
      },
      {
        id: 'm7_t1_q2',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Sayı doğrusunda −7/4 ve +3/2 rasyonel sayılarının başlangıç noktasına (0’a) olan uzaklıkları mutlak değerle inceleniyor. Hangi ifade doğrudur?',
        options: [
          '|−7/4| = −7/4 olduğu için 0’a uzaklığı negatiftir.',
          '|−7/4| = 7/4 ve |+3/2| = 6/4 olduğundan −7/4 sayısı 0’a daha uzaktır.',
          '|+3/2| > |−7/4| olduğu için +3/2 sayısı 0’a daha uzaktır.',
          'İki sayının da başlangıç noktasına uzaklığı eşittir.',
        ],
        correctIndex: 1,
        explanation:
          'Mutlak değer sayı doğrusunda 0’a olan uzaklığı gösterir ve daima ≥ 0’dır. |−7/4| = 7/4 = 1,75 ve |+3/2| = 6/4 = 1,50 olduğundan −7/4 sayısı 0’a daha uzaktır.',
      },
      {
        id: 'm7_t1_q3',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Payı paydasına bölünerek ondalık gösterimi bulunan 7/8 rasyonel sayısının ondalık açılımı aşağıdakilerden hangisidir?',
        options: ['0,78', '0,825', '0,875', '0,885'],
        correctIndex: 2,
        explanation:
          'Bölme işlemi yapıldığında 7 ÷ 8 = 0,875 bulunur (veya 125 ile genişletilerek 875/1000 = 0,875 sonlu ondalık gösterimi elde edilir).',
      },
      {
        id: 'm7_t1_q4',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Aşağıdaki rasyonel sayılardan hangisinin ondalık açılımı devirli ondalık gösterimdir ve bölme sonucu nedir?',
        options: [
          '3/5 = 0,6 (Sonlu)',
          '9/20 = 0,45 (Sonlu)',
          '5/11 = 0,4545... (Devirli: 45 devreder)',
          '7/25 = 0,28 (Sonlu)',
        ],
        correctIndex: 2,
        explanation:
          'En sade halinde paydası yalnızca 2 ve 5 asal çarpanlarını içermeyen 5/11 rasyonel sayısı bölündüğünde 5 ÷ 11 = 0,4545... şeklinde 45 rakamları sonsuza dek devreder.',
      },
      {
        id: 'm7_t1_q5',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Paydası 1 olan −3/1 ve 0/1 sayıları da dahil olmak üzere −3, −5/2, −1/4 ve 0 rasyonel sayılarının küçükten büyüğe doğru sembolle sıralanışı hangisidir?',
        options: [
          '0 < −1/4 < −5/2 < −3',
          '−5/2 < −3 < −1/4 < 0',
          '−3 < −5/2 < −1/4 < 0',
          '−3 < −1/4 < −5/2 < 0',
        ],
        correctIndex: 2,
        explanation:
          'Sayı doğrusunda sola gidildikçe değer küçülür: −3, −5/2 (−2,5), −1/4 (−0,25) ve 0 soldan sağa −3 < −5/2 < −1/4 < 0 şeklinde sıralanır.',
      },
      {
        id: 'm7_t1_q6',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'İki rasyonel sayı arasında daima başka bir rasyonel sayı bulunur. Buna göre 1/3 ile 1/2 rasyonel sayılarının arasında bulunan sayı aşağıdakilerden hangisidir?',
        options: ['1/4', '5/12', '7/12', '2/3'],
        correctIndex: 1,
        explanation:
          'Paydalar 12’de eşitlenirse 1/3 = 4/12 ve 1/2 = 6/12 olur. Bu iki rasyonel sayının tam ortasında 5/12 bulunur.',
      },
      {
        id: 'm7_t1_q7',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt: '(−3/4) − (−1/2) + 1/8 işleminin sonucu kaçtır?',
        options: ['-3/8', '-1/8', '1/8', '5/8'],
        correctIndex: 1,
        explanation:
          '−(−1/2) = +1/2 = +4/8 ve −3/4 = −6/8 olur. İşlem: −6/8 + 4/8 + 1/8 = −1/8 bulunur.',
      },
      {
        id: 'm7_t1_q8',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt: '(−2/3) ÷ (4/9) işleminin sonucu aşağıdakilerden hangisidir?',
        options: ['-8/27', '-3/2', '-2/3', '3/2'],
        correctIndex: 1,
        explanation:
          'Bölmede birinci kesir aynen yazılır, ikinci kesir ters çevrilip çarpılır: (−2/3) × (9/4) = −18/12 = −3/2.',
      },
      {
        id: 'm7_t1_q9',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Rasyonel sayıların kendileri ile tekrarlı çarpımına göre (−2/3)³ + (−1/3)² işleminin sonucu kaçtır?',
        options: ['-11/27', '-5/27', '5/27', '11/27'],
        correctIndex: 1,
        explanation:
          '(−2/3)³ = (−2/3)×(−2/3)×(−2/3) = −8/27 ve (−1/3)² = (−1/3)×(−1/3) = +1/9 = 3/27 olur. Toplam: −8/27 + 3/27 = −5/27.',
      },
      {
        id: 'm7_t1_q10',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt: '(1 − 1/3) × (1 − 1/4) ÷ (1/2) çok adımlı işleminin sonucu kaçtır?',
        options: ['1/4', '1/2', '1', '2'],
        correctIndex: 2,
        explanation:
          '1. adım: 1 − 1/3 = 2/3 ve 1 − 1/4 = 3/4. 2. adım: (2/3) × (3/4) = 1/2. 3. adım: (1/2) ÷ (1/2) = 1.',
      },
      {
        id: 'm7_t1_q11',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Bir su deposunun 2/5’i doludur. Depoya 36 litre daha su eklendiğinde deponun 7/10’u dolmaktadır. Buna göre deponun tamamı kaç litre su alır?',
        options: ['90 L', '100 L', '120 L', '150 L'],
        correctIndex: 2,
        explanation:
          'Eklenen su oranı 7/10 − 2/5 = 7/10 − 4/10 = 3/10’dur. 3/10’u 36 L ise 1/10’u 12 L, tamamı (10/10) = 120 L olur.',
      },
      {
        id: 'm7_t1_q12',
        subject: 'Matematik',
        topicName: '1. Tema: Sayılar ve Nicelikler (1)',
        prompt:
          'Başlangıçta 180 TL harçlığı olan Kerem parasının önce 1/3’ünü, sonra kalan parasının 1/4’ünü harcıyor. Kerem’in cebinde kalan parayı hesaplayan doğru modelleme hangisidir?',
        options: [
          '180 − (1/3 + 1/4) = 179 5/12 TL',
          '180 × (1/3) × (1/4) = 15 TL',
          '180 × (1 − 1/3) × (1 − 1/4) = 90 TL',
          '180 ÷ (1/3 + 1/4) = 308 TL',
        ],
        correctIndex: 2,
        explanation:
          'Önce 1/3 harcanınca (1 − 1/3) = 2/3’ü yani 120 TL kalır; kalanın 1/4’ü harcanınca (1 − 1/4) = 3/4’ü yani 90 TL kalır.',
      },
    ],
  },

  // =========================================================================
  // 2. TEMA: GEOMETRİK NİCELİKLER (1)
  // =========================================================================
  {
    id: 'test-7-mat-tema-2',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 2,
    themeLabel: '2. Tema · Geometrik Nicelikler (1)',
    title: '2. Tema: Geometrik Nicelikler (1) — Alan Ölçme, Paralelkenar & Üçgen',
    description:
      'Uzunluk ve alan ölçme birimleri ilişkisi, dikdörtgenin alan bağıntısından paralelkenar ve üçgenin alan bağıntılarına ulaşma ve gerçek yaşam alan problemleri.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'm7_t2_q1',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Uzunluk ve alan ölçme birimleri arasındaki ilişkiye göre 0,04 m² + 350 cm² toplamı kaç cm² dir?',
        options: ['354 cm²', '390 cm²', '750 cm²', '4350 cm²'],
        correctIndex: 2,
        explanation:
          '1 m = 100 cm olduğundan 1 m² = 100 × 100 = 10.000 cm² dir. 0,04 m² = 400 cm² olur; 400 + 350 = 750 cm² bulunur.',
      },
      {
        id: 'm7_t2_q2',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Bir kenarı 1 km olan kare şeklindeki bölgenin alanı 1 km² dir. Buna göre 0,08 km² lik bir tabiat parkının alanı kaç m² dir?',
        options: ['800 m²', '8.000 m²', '80.000 m²', '800.000 m²'],
        correctIndex: 2,
        explanation:
          '1 km = 1.000 m olduğundan 1 km² = 1.000.000 m² dir. 0,08 × 1.000.000 = 80.000 m² bulunur.',
      },
      {
        id: 'm7_t2_q3',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Tabanı 12 cm ve bu tabana ait yüksekliği 7 cm olan paralelkenarın bir ucundaki dik üçgen kesilip diğer uca taşındığında hangi dikdörtgene dönüşür ve alanı kaç cm² olur?',
        options: [
          'Kenarları 12 cm ve 7 cm olan dikdörtgen → 84 cm²',
          'Kenarları 12 cm ve 3,5 cm olan dikdörtgen → 42 cm²',
          'Kenarları 6 cm ve 7 cm olan dikdörtgen → 42 cm²',
          'Kenarları 12 cm ve 14 cm olan dikdörtgen → 168 cm²',
        ],
        correctIndex: 0,
        explanation:
          'Paralelkenardan yüksekliği boyunca kesilen dik üçgen karşı kenara taşındığında tabanı 12 cm, yüksekliği 7 cm olan bir dikdörtgen oluşur. Alan = 12 × 7 = 84 cm² dir.',
      },
      {
        id: 'm7_t2_q4',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Alanı 96 cm² olan bir paralelkenarın bir kenar uzunluğu 16 cm, diğer kenarına ait yüksekliği ise 8 cm dir. 16 cm’lik kenara ait yükseklik ile diğer kenarın toplamı kaç cm dir?',
        options: ['14 cm', '16 cm', '18 cm', '20 cm'],
        correctIndex: 2,
        explanation:
          '16 cm’lik kenara ait yükseklik = 96 ÷ 16 = 6 cm dir. Diğer kenar = 96 ÷ 8 = 12 cm dir. Toplam = 6 + 12 = 18 cm.',
      },
      {
        id: 'm7_t2_q5',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Bir paralelkenar, köşegeni boyunca kesilerek iki eş üçgene ayrılıyor. Bu dönüşümden hareketle tabanı a ve bu tabana ait yüksekliği h olan bir üçgenin alan bağıntısı aşağıdakilerden hangisidir?',
        options: ['a × h', '(a × h) ÷ 2', '2 × (a + h)', '(a + h) ÷ 2'],
        correctIndex: 1,
        explanation:
          'Paralelkenarın alanı (a × h) iki eş üçgenin alanları toplamına eşit olduğundan bir üçgenin alanı (a × h) ÷ 2 olur.',
      },
      {
        id: 'm7_t2_q6',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Taban uzunluğu 14 cm ve bu tabana ait yüksekliği 9 cm olan bir üçgenin alanı kaç cm² dir?',
        options: ['46 cm²', '63 cm²', '108 cm²', '126 cm²'],
        correctIndex: 1,
        explanation: 'Üçgenin alanı = (14 × 9) ÷ 2 = 126 ÷ 2 = 63 cm² dir.',
      },
      {
        id: 'm7_t2_q7',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Geniş açılı bir üçgende taban uzunluğu 10 cm dir. Karşı köşeden bu tabanın uzantısına çizilen dış yükseklik 6 cm ise üçgenin alanı kaç cm² dir?',
        options: ['16 cm²', '30 cm²', '45 cm²', '60 cm²'],
        correctIndex: 1,
        explanation:
          'Geniş açılı üçgende de alan = (Taban × O tabana veya uzantısına ait yükseklik) ÷ 2 = (10 × 6) ÷ 2 = 30 cm² dir.',
      },
      {
        id: 'm7_t2_q8',
        subject: 'Matematik',
        topicName: '2. Tema: Geometrik Nicelikler (1)',
        prompt:
          'Kenar uzunlukları 20 m ve 12 m olan dikdörtgen biçimindeki bir okul bahçesinin içine tabanı 8 m, yüksekliği 5 m olan üçgen şeklinde bir çiçeklik yapılıyor. Bahçenin kalan kısmına çim ekileceğine göre çim ekili alan kaç m² dir?',
        options: ['200 m²', '210 m²', '220 m²', '230 m²'],
        correctIndex: 2,
        explanation:
          'Dikdörtgen bahçe alanı = 20 × 12 = 240 m². Üçgen çiçeklik alanı = (8 × 5) ÷ 2 = 20 m². Çim ekili alan = 240 − 20 = 220 m².',
      },
    ],
  },

  // =========================================================================
  // 3. TEMA: İSTATİSTİKSEL ARAŞTIRMA SÜRECİ
  // =========================================================================
  {
    id: 'test-7-mat-tema-3',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 3,
    themeLabel: '3. Tema · İstatistiksel Araştırma Süreci',
    title: '3. Tema: İstatistiksel Araştırma Süreci — Sürekli Veri & Analiz',
    description:
      'Nicel (sürekli) veri araştırma soruları, çizgi grafiği, merkezî eğilim ölçüleri (ortalama, ortanca, tepe değer), yayılım ölçüleri (açıklık, ortalama mutlak sapma) ve grafik yanlılıkları.',
    estimatedMinutes: 12,
    questions: [
      {
        id: 'm7_t3_q1',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Aşağıdaki sorulardan hangisi nicel (sürekli) veriye dayalı bir istatistiksel araştırma sorusudur?',
        options: [
          '7/A sınıfındaki öğrencilerin en sevdiği meyve hangisidir?',
          'Okulumuzdaki öğrencilerin bir haftada kitap okuyarak geçirdikleri toplam süre (saat/dakika) dağılımı nasıldır?',
          'Türkiye’nin en uzun nehri hangisidir?',
          'Sınıfımızdaki öğrencilerin kan grupları nelerdir?',
        ],
        correctIndex: 1,
        explanation:
          'Süre, boy, kütle, sıcaklık gibi ölçümle elde edilen ve ara değerler alabilen veriler nicel (sürekli) veridir; değişkenlik gösterdiği için istatistiksel araştırma sorusudur.',
      },
      {
        id: 'm7_t3_q2',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Bir okulda tüm öğrencilerin günlük ortalama ekran süresini araştıran bir öğrencinin veri toplama planında aşağıdakilerden hangisini yapması en doğru sonucu verir?',
        options: [
          'Yalnızca bilgisayar kulübündeki 10 öğrenciye sormak',
          'Her sınıf seviyesinden rastgele seçilmiş dengeli bir örnekleme aynı ölçme aracını uygulamak',
          'Sadece kendi en yakın 3 arkadaşının süresini kaydetmek',
          'Sadece hafta sonu oyun oynayanlara soru sormak',
        ],
        correctIndex: 1,
        explanation:
          'Evreni tarafsız biçimde temsil etmek için tüm alt gruplardan (sınıflardan) rastgele örneklem seçilmeli ve aynı veri toplama planı uygulanmalıdır.',
      },
      {
        id: 'm7_t3_q3',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Bir bitkinin 5 haftalık boy uzamasını gösteren çizgi grafiğinde değerler sırasıyla 12 cm, 15 cm, 16 cm, 23 cm ve 25 cm olarak ölçülmüştür. Boy artışının en hızlı olduğu aralık hangisidir?',
        options: ['1. haftadan 2. haftaya', '2. haftadan 3. haftaya', '3. haftadan 4. haftaya', '4. haftadan 5. haftaya'],
        correctIndex: 2,
        explanation:
          'Aralıklardaki artışlar sırasıyla +3 cm, +1 cm, +7 cm ve +2 cm dir. En dik artış +7 cm ile 3. haftadan 4. haftaya geçerken yaşanmıştır.',
      },
      {
        id: 'm7_t3_q4',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Bir veri grubu 10, 12, 12, 16, 20, 26 sayılarından oluşmaktadır. Bu veri grubunun tepe değeri (mod), ortancası (medyan) ve aritmetik ortalaması sırasıyla kaçtır?',
        options: [
          'Mod: 12, Ortanca: 14, Ortalama: 16',
          'Mod: 12, Ortanca: 16, Ortalama: 15',
          'Mod: 14, Ortanca: 12, Ortalama: 16',
          'Mod: 16, Ortanca: 14, Ortalama: 16',
        ],
        correctIndex: 0,
        explanation:
          'En çok tekrar eden sayı Mod = 12’dir. Ortadaki iki sayı 12 ve 16 olduğundan Ortanca = (12+16)/2 = 14’tür. Ortalama = (10+12+12+16+20+26)/6 = 96/6 = 16’dır.',
      },
      {
        id: 'm7_t3_q5',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          '14, 22, 18, 9, 27, 19 sayılarından oluşan veri grubunun yayılım ölçülerinden olan açıklığı (ranjı) kaçtır?',
        options: ['13', '16', '18', '20'],
        correctIndex: 2,
        explanation:
          'Açıklık, veri grubundaki en büyük değer ile en küçük değer arasındaki farktır: 27 − 9 = 18.',
      },
      {
        id: 'm7_t3_q6',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          '4, 6, 8, 10 veri grubunun aritmetik ortalaması 7’dir. Bu veri grubunun ortalama mutlak sapması kaçtır?',
        options: ['1', '2', '3', '4'],
        correctIndex: 1,
        explanation:
          'Her verinin ortalamaya mutlak uzaklıkları: |4−7|=3, |6−7|=1, |8−7|=1, |10−7|=3. Toplam uzaklık = 3+1+1+3 = 8. Ortalama Mutlak Sapma = 8 ÷ 4 = 2.',
      },
      {
        id: 'm7_t3_q7',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'A ve B şubelerinin aynı sınavdaki aritmetik ortalaması 75 puandır. A şubesinin ortalama mutlak sapması 3, B şubesinin ortalama mutlak sapması 11 ise hangi değerlendirme doğrudur?',
        options: [
          'B şubesi daha homojen (tutarlı) bir başarı göstermiştir.',
          'A şubesindeki puanlar ortalamaya daha yakın ve dağılımı daha tutarlıdır; B şubesinde değişkenlik fazladır.',
          'İki şubenin puan dağılım şekli birebir aynıdır.',
          'A şubesinin açıklığı kesinlikle daha büyüktür.',
        ],
        correctIndex: 1,
        explanation:
          'Ortalama mutlak sapma küçüldükçe veriler merkeze (ortalamaya) yakın kümelenir ve değişebilirlik azalır.',
      },
      {
        id: 'm7_t3_q8',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Bir firma satış grafiğinde dikey ekseni 0 yerine 980’den başlatıp 1000’e kadar çizerek 990’dan 998’e olan küçük artışı çubuk/çizgi boyunda 5 kat büyük gibi göstermiştir. Bu istatistiksel grafikteki sorun nedir?',
        options: [
          'Verilerin alfabetik sıralanmaması',
          'Dikey eksenin sıfırdan başlatılmaması (eksen kırpma manipülasyonu)',
          'Çizgi grafiğinde renk kullanılması',
          'Yatay eksenin zaman göstermesi',
        ],
        correctIndex: 1,
        explanation:
          'Dikey (y) eksenini sıfırdan başlatmayıp ölçeği daraltmak, küçük farkları görsel olarak abartarak okuyucuyu yanıltan bir grafik manipülasyonudur.',
      },
      {
        id: 'm7_t3_q9',
        subject: 'Matematik',
        topicName: '3. Tema: İstatistiksel Araştırma Süreci',
        prompt:
          'Bir spor dergisi “Ülkemizdeki bireylerin %90’ı her gün düzenli koşu yapıyor” başlığını yalnızca bir maraton kulübünün üyelerine anket yaparak yayımlamıştır. Bu yorumdaki temel hata nedir?',
        options: [
          'Ortanca yerine mod kullanılması',
          'Evreni temsil etmeyen yanlı örneklem üzerinden genelleme yapılması',
          'Grafik başlığının kısa yazılması',
          'Sürekli veri yerine kesikli veri kullanılması',
        ],
        correctIndex: 1,
        explanation:
          'Sadece koşu kulübü üyelerine sorup tüm topluma genellemek ciddi bir örneklem yanlılığıdır ve sonuçları geçersiz kılar.',
      },
    ],
  },

  // =========================================================================
  // 4. TEMA: DÖNÜŞÜM
  // =========================================================================
  {
    id: 'test-7-mat-tema-4',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 4,
    themeLabel: '4. Tema · Dönüşüm',
    title: '4. Tema: Dönüşüm — Yansıma, Orta Dikme & Açıortay İnşası',
    description:
      'Şekillerin yansıma dönüşümü altındaki görüntüleri, koordinat yansıması ve yansıma deneyimlerinden yararlanarak pergel ve çizgeçle orta dikme ile açıortay inşası.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'm7_t4_q1',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Bir şeklin bir doğruya göre yansıma dönüşümü altındaki görüntüsü incelendiğinde aşağıdakilerden hangisi DEĞİŞİR?',
        options: [
          'Şeklin kenar uzunlukları',
          'Şeklin iç açılarının ölçüleri',
          'Şeklin yönelimi (ayna görüntüsü gibi ters dönmesi)',
          'Şeklin alanı ve çevresi',
        ],
        correctIndex: 2,
        explanation:
          'Yansıma bir eşlik dönüşümüdür; kenar uzunlukları, açılar ve alan korunur ancak şeklin yönelimi (sağ-sol/yukarı-aşağı) tersine döner.',
      },
      {
        id: 'm7_t4_q2',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Koordinat düzleminde P(3, 2) noktasının x eksenine göre yansıması olan P′ noktası aşağıdakilerden hangisidir?',
        options: ['(-3, 2)', '(3, -2)', '(-3, -2)', '(2, 3)'],
        correctIndex: 1,
        explanation:
          'x eksenine göre yansımada apsis (x) değişmez, ordinat (y) işaret değiştirir: P′(3, −2).',
        visualChallenge: {
          id: 'm7_t4_v1',
          visualKind: 'coordinate_reflect',
          prompt: 'P(3, 2) noktasının x eksenine göre yansıması olan P′ noktası hangisidir?',
          paramA: 3,
          paramB: 2,
          paramC: 1,
          tagLabel: 'x Eksenine Göre Yansıma',
          options: ['(-3, 2)', '(3, -2)', '(-3, -2)', '(2, 3)'],
          correctIndex: 1,
          explanation: 'x eksenine göre yansımada (x, y) → (x, −y) olur.',
        },
      },
      {
        id: 'm7_t4_q3',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Koordinat düzleminde K(−4, 3) noktasının y eksenine göre yansıması olan K′ noktası aşağıdakilerden hangisidir?',
        options: ['(4, 3)', '(-4, -3)', '(4, -3)', '(3, -4)'],
        correctIndex: 0,
        explanation:
          'y eksenine göre yansımada ordinat (y) değişmez, apsis (x) işaret değiştirir: K′(4, 3).',
        visualChallenge: {
          id: 'm7_t4_v2',
          visualKind: 'coordinate_reflect',
          prompt: 'K(-4, 3) noktasının y eksenine göre yansıması olan K′ noktası hangisidir?',
          paramA: -4,
          paramB: 3,
          paramC: 2,
          tagLabel: 'y Eksenine Göre Yansıma',
          options: ['(4, 3)', '(-4, -3)', '(4, -3)', '(3, -4)'],
          correctIndex: 0,
          explanation: 'y eksenine göre yansımada (x, y) → (−x, y) olur.',
        },
      },
      {
        id: 'm7_t4_q4',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Köşeleri A(1, 2), B(4, 2) ve C(4, 5) olan ABC üçgeninin y eksenine göre yansıma görüntüsü olan A′B′C′ üçgeninin C′ köşesinin koordinatları nedir?',
        options: ['(4, -5)', '(-4, 5)', '(-4, -5)', '(-1, 5)'],
        correctIndex: 1,
        explanation: 'y eksenine yansımada C(4, 5) → C′(−4, 5) olur.',
      },
      {
        id: 'm7_t4_q5',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'M(2, −3) noktasının dikey x = 5 simetri doğrusuna göre yansıması M′ noktasıdır. M ile M′ noktaları arasındaki uzaklık kaç birimdir?',
        options: ['3 birim', '5 birim', '6 birim', '8 birim'],
        correctIndex: 2,
        explanation:
          'M(2, −3) noktasının x = 5 doğrusuna uzaklığı 5 − 2 = 3 birimdir. Yansıması M′(8, −3) olur; M ile M′ arasındaki uzaklık 3 + 3 = 6 birimdir.',
      },
      {
        id: 'm7_t4_q6',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Pergel ve çizgeç (cetvel) kullanarak bir [AB] doğru parçasının orta dikmesini inşa ederken pergelin açıklığı nasıl ayarlanmalıdır?',
        options: [
          '[AB] uzunluğunun tam olarak dörtte biri kadar açılır.',
          '[AB] uzunluğunun yarısından daha büyük olacak şekilde sabitlenir, A ve B merkezli kesişen yaylar çizilir.',
          'Sadece A noktasından rastgele bir doğru çizilir.',
          'Pergel hiç açılmadan cetvelle göz kararı işaretlenir.',
        ],
        correctIndex: 1,
        explanation:
          'Yayların iki farklı noktada kesişebilmesi için pergel açıklığı [AB] uzunluğunun yarısından büyük olmalı, A ve B merkezli eş yarıçaplı yayların kesişimleri çizgeçle birleştirilmelidir.',
      },
      {
        id: 'm7_t4_q7',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Bir [AB] doğru parçasının orta dikmesi olan d doğrusu yansıma simetrisi ekseni gibi davranır. Buna göre d doğrusu üzerindeki herhangi bir P noktası için hangisi kesinlikle doğrudur?',
        options: [
          '|PA| > |PB| olur.',
          '|PA| = |PB| yani P noktası A ve B’ye eşit uzaklıktadır.',
          'P noktası her zaman [AB] üzerinde yer alır.',
          'd doğrusu [AB] doğru parçasını 60° açıyla keser.',
        ],
        correctIndex: 1,
        explanation:
          'Orta dikme üzerindeki her nokta doğru parçasının uç noktalarına eşit uzaklıktadır ve B noktası A’nın d doğrusuna göre yansımasıdır.',
      },
      {
        id: 'm7_t4_q8',
        subject: 'Matematik',
        topicName: '4. Tema: Dönüşüm',
        prompt:
          'Bir ∠ABC açısının açıortayını pergel ve çizgeç ile inşa eden Deniz; B merkezli bir yayla açının kollarını D ve E noktalarında kesiyor. Sonra D ve E merkezli eş yarıçaplı yayları K noktasında kesiştiriyor. [BK ışını için hangisi doğrudur?',
        options: [
          '[DE] doğru parçasına paraleldir.',
          '∠ABC açısını iki eş açıya bölen açıortaydır.',
          'Yalnızca dar açılarda açıortay olur.',
          'm(∠ABK) + m(∠CBK) = 180° olur.',
        ],
        correctIndex: 1,
        explanation:
          'Oluşan BDK ve BEK üçgenleri simetrik (eş) olduğundan m(∠ABK) = m(∠CBK) olur; [BK ışını açıortayı inşa eder.',
      },
    ],
  },

  // =========================================================================
  // 5. TEMA: GEOMETRİK ŞEKİLLER
  // =========================================================================
  {
    id: 'test-7-mat-tema-5',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 5,
    themeLabel: '5. Tema · Geometrik Şekiller',
    title: '5. Tema: Geometrik Şekiller — Üçgende Elemanlar ve İnşa',
    description:
      'Dinamik geometri yazılımları ile üçgende kenarortay ve açıortayın çözümlenmesi, kesişim özelliklerinin yorumlanması ve üçgende kenarortay inşası.',
    estimatedMinutes: 9,
    questions: [
      {
        id: 'm7_t5_q1',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'Bir üçgende bir köşeyi karşısındaki kenarın tam orta noktasına birleştiren doğru parçasına ne ad verilir?',
        options: ['Yükseklik', 'Açıortay', 'Kenarortay', 'Orta dikme'],
        correctIndex: 2,
        explanation:
          'Köşeyi karşı kenarın orta noktasına bağlayan doğru parçası üçgenin kenarortayıdır.',
        visualChallenge: {
          id: 'm7_t5_v1',
          visualKind: 'triangle_lines',
          prompt:
            'Üçgenin bir köşesini karşı kenarın orta noktasına birleştiren yardımcı eleman hangisidir?',
          paramA: 1,
          paramB: 60,
          tagLabel: 'Üçgende Kenarortay',
          options: ['Yükseklik', 'Kenarortay', 'Açıortay', 'Dış açı'],
          correctIndex: 1,
          explanation: 'Kenarortay karşı kenarı iki eş parçaya böler.',
        },
      },
      {
        id: 'm7_t5_q2',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'Üçgenin bir iç açısını iki eş açıya bölerek köşeden karşı kenara çizilen yardımcı eleman aşağıdakilerden hangisidir?',
        options: ['İç açıortay', 'Kenarortay', 'Dış yükseklik', 'Orta taban'],
        correctIndex: 0,
        explanation:
          'İç açıortay bulunduğu köşenin iç açısını iki eşit ölçüye böler.',
        visualChallenge: {
          id: 'm7_t5_v2',
          visualKind: 'triangle_lines',
          prompt: 'Köşe açısını iki eş açıya bölen yardımcı eleman hangisidir?',
          paramA: 3,
          paramB: 35,
          tagLabel: 'Üçgende Açıortay',
          options: ['Kenarortay', 'İç Açıortay', 'Yükseklik', 'Orta dikme'],
          correctIndex: 1,
          explanation: 'Açıortay açıyı iki eş parçaya ayırır.',
        },
      },
      {
        id: 'm7_t5_q3',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'Dinamik geometri yazılımında çizilen bir ABC üçgeninin üç kenarortayı işaretlenip köşeler sürüklenerek dar, dik ve geniş açılı üçgenler oluşturuluyor. Kenarortayların kesişim noktası için ne gözlemlenir?',
        options: [
          'Geniş açılı üçgende kenarortayların kesişimi üçgenin dışına çıkar.',
          'Dik üçgende kesişim noktası hipotenüs üzerinde kalır.',
          'Üçgenin çeşidi ne olursa olsun kenarortaylar her zaman üçgenin iç bölgesinde tek bir noktada kesişir.',
          'Kenarortaylar hiçbir zaman tek noktada kesişmez.',
        ],
        correctIndex: 2,
        explanation:
          'Yüksekliklerden farklı olarak üçgenin kenarortayları da iç açıortayları da dar, dik veya geniş açılı tüm üçgenlerde daima iç bölgede tek noktada kesişir.',
      },
      {
        id: 'm7_t5_q4',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'Dinamik geometri programında bir üçgenin üç iç açıortayının kesişim noktası I olarak belirleniyor. I noktasının üçgenin kenarlarına olan dik uzaklıkları ölçüldüğünde hangi sonuca ulaşılır?',
        options: [
          'Üç kenara olan dik uzaklıkları birbirine eşittir.',
          'Sadece iki kenara olan uzaklıkları eşittir.',
          'Köşelere olan uzaklıkları her zaman eşittir.',
          'Geniş açılı üçgende I noktası üçgenin dışındadır.',
        ],
        correctIndex: 0,
        explanation:
          'Açıortay üzerindeki her nokta açının kollarına eşit uzaklıkta olduğu için üç iç açıortayın kesiştiği nokta üçgenin üç kenarına da eşit uzaklıktadır.',
      },
      {
        id: 'm7_t5_q5',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'ABC üçgeninde [AD] doğru parçası [BC] kenarına ait kenarortaydır. |BD| = 3x − 2 cm ve |DC| = 2x + 5 cm olduğuna göre |BC| kenar uzunluğu kaç cm dir?',
        options: ['19 cm', '24 cm', '34 cm', '38 cm'],
        correctIndex: 3,
        explanation:
          'Kenarortay kenarı ortaladığı için |BD| = |DC| olur: 3x − 2 = 2x + 5 ⇒ x = 7. Buradan |BD| = 3(7) − 2 = 19 cm ve |BC| = 19 + 19 = 38 cm bulunur.',
      },
      {
        id: 'm7_t5_q6',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'Bir ABC üçgeninde A köşesinden [BC] kenarına ait kenarortayı yalnızca pergel ve çizgeç (cetvel) kullanarak inşa etmek isteyen bir öğrenci hangi adımı izlemelidir?',
        options: [
          'A açısının açıortayını çizip [BC] ile kesiştirmelidir.',
          'Önce pergel-çizgeçle [BC] kenarının orta dikmesini inşa edip M orta noktasını bulmalı, ardından A ile M’yi birleştirmelidir.',
          'A köşesinden [BC]’ye paralel bir doğru çizmelidir.',
          'B ve C köşelerinden geçen bir çember çizmelidir.',
        ],
        correctIndex: 1,
        explanation:
          'Kenarortay inşası için önce [BC] kenarının orta noktası M orta dikme inşasıyla belirlenir, sonra çizgeçle A köşesi M’ye birleştirilir.',
      },
      {
        id: 'm7_t5_q7',
        subject: 'Matematik',
        topicName: '5. Tema: Geometrik Şekiller',
        prompt:
          'İkizkenar bir ABC üçgeninde (|AB| = |AC|) tepe açısı m(∠BAC) = 70° dir. A köşesinden çizilen [AD] kenarortayı aynı zamanda açıortay ve yükseklik olduğuna göre m(∠BAD) kaç derecedir?',
        options: ['20°', '35°', '45°', '55°'],
        correctIndex: 1,
        explanation:
          'İkizkenar üçgende tepe köşesinden indirilen kenarortay aynı zamanda açıortaydır; bu nedenle 70° ÷ 2 = 35° bulunur.',
      },
    ],
  },

  // =========================================================================
  // 6. TEMA: SAYILAR VE NİCELİKLER (2)
  // =========================================================================
  {
    id: 'test-7-mat-tema-6',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 6,
    themeLabel: '6. Tema · Sayılar ve Nicelikler (2)',
    title: '6. Tema: Sayılar ve Nicelikler (2) — Oran ve Doğru Orantı',
    description:
      'İki nicelik arasındaki oran muhakemesi, orantılı durumlar, orantı sabitinin (k) yorumlanması ve gerçek yaşam doğru orantı problemleri.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'm7_t6_q1',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          'Bir 7. sınıf şubesinde 14 kız ve 18 erkek öğrenci bulunmaktadır. Kız öğrenci sayısının tüm sınıf mevcuduna oranının en sade biçimi aşağıdakilerden hangisidir?',
        options: ['7/9', '7/16', '9/16', '14/18'],
        correctIndex: 1,
        explanation:
          'Tüm sınıf mevcudu = 14 + 18 = 32 öğrencidir. Oran = 14/32; pay ve payda 2 ile sadeleştirilirse 7/16 elde edilir.',
      },
      {
        id: 'm7_t6_q2',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          'A marketinde 600 gram peynir 150 TL’ye, B marketinde aynı marka 800 gram peynir 184 TL’ye satılmaktadır. Birim fiyat oranına göre hangi market daha ekonomiktir?',
        options: [
          'A marketi (100 gramı 25 TL)',
          'B marketi (100 gramı 23 TL)',
          'İkisinin de birim fiyatı eşittir.',
          'A marketi (100 gramı 22 TL)',
        ],
        correctIndex: 1,
        explanation:
          'A marketinde 100 g fiyatı = 150 ÷ 6 = 25 TL; B marketinde 100 g fiyatı = 184 ÷ 8 = 23 TL olduğu için B marketi daha ekonomiktir.',
      },
      {
        id: 'm7_t6_q3',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          'Aşağıdaki veri ikililerinden hangisi birbiriyle doğru orantılı (bölümleri sabit) bir durum oluşturur?',
        options: [
          '2 kalem → 30 TL, 5 kalem → 75 TL, 8 kalem → 120 TL',
          '1 yaş → 75 cm boy, 2 yaş → 90 cm boy, 4 yaş → 110 cm boy',
          '2 işçi → 12 saat, 4 işçi → 6 saat, 6 işçi → 4 saat',
          '3 TL → 1 simit, 6 TL → 3 simit, 9 TL → 4 simit',
        ],
        correctIndex: 0,
        explanation:
          'Doğru orantıda iki niceliğin oranı (y/x) daima sabittir: 30/2 = 75/5 = 120/8 = 15 TL/kalem.',
      },
      {
        id: 'm7_t6_q4',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          'Sabit hızla ilerleyen bir aracın aldığı yol (km) ile harcadığı yakıt (litre) doğru orantılıdır ve orantı sabiti k = Yol ÷ Yakıt = 18 olarak hesaplanmıştır. Bu orantı sabiti neyi ifade eder?',
        options: [
          'Araç 18 litre yakıtla 1 km yol gider.',
          'Araç 1 litre yakıt ile ortalama 18 km yol gider.',
          'Aracın deposu en fazla 18 litre yakıt alır.',
          'Araç saatte 18 km hızla gider.',
        ],
        correctIndex: 1,
        explanation:
          'Yol ÷ Yakıt = 18 oranı, payda 1 litre olduğunda aracın 18 km yol aldığını gösterir.',
      },
      {
        id: 'm7_t6_q5',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt: '(x + 2) / 12 = 5 / 4 orantısını sağlayan x değeri kaçtır?',
        options: ['11', '13', '15', '17'],
        correctIndex: 1,
        explanation:
          'İçler-dışlar çarpımı veya 3 kat genişletme ile: 5/4 = 15/12 olduğundan x + 2 = 15 ⇒ x = 13 bulunur.',
      },
      {
        id: 'm7_t6_q6',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          '240 adet bilye yaşları 3, 4 ve 5 olan üç kardeşe yaşlarıyla doğru orantılı olacak şekilde paylaştırılıyor. En büyük kardeş kaç bilye alır?',
        options: ['60', '80', '100', '120'],
        correctIndex: 2,
        explanation:
          'Kardeşlerin alacakları bilye sayıları 3k, 4k ve 5k olur. Toplam 12k = 240 ⇒ k = 20. En büyük kardeş 5 × 20 = 100 bilye alır.',
      },
      {
        id: 'm7_t6_q7',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          '1/500.000 ölçekli bir il haritasında iki ilçe merkezi arası 6 cm ölçülmüştür. İki ilçe arasındaki gerçek kuş uçuşu uzaklık kaç km dir?',
        options: ['3 km', '18 km', '30 km', '60 km'],
        correctIndex: 2,
        explanation:
          'Gerçek uzaklık = 6 × 500.000 = 3.000.000 cm dir. 1 km = 100.000 cm olduğundan 3.000.000 ÷ 100.000 = 30 km bulunur.',
      },
      {
        id: 'm7_t6_q8',
        subject: 'Matematik',
        topicName: '6. Tema: Sayılar ve Nicelikler (2)',
        prompt:
          'Sabit hızla çalışan bir 3D yazıcı 4 saatte 14 özdeş model parça üretmektedir. Aynı çalışma hızıyla 10 saatte kaç model parça üretir?',
        options: ['28 parça', '32 parça', '35 parça', '40 parça'],
        correctIndex: 2,
        explanation:
          'Üretilen parça sayısı ile süre doğru orantılıdır: (14 ÷ 4) × 10 = 3,5 × 10 = 35 parça.',
      },
    ],
  },

  // =========================================================================
  // 7. TEMA: VERİDEN OLASILIĞA
  // =========================================================================
  {
    id: 'test-7-mat-tema-7',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 7,
    themeLabel: '7. Tema · Veriden Olasılığa',
    title: '7. Tema: Veriden Olasılığa — Teorik Olasılık & Olay Sınıfları',
    description:
      'Örnek uzay ve teorik olasılık hesaplama, eşit olasılıklı olaylar, bir olay ve tümleyeninin olasılık toplamı, ayrık ve ayrık olmayan olaylar.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'm7_t7_q1',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          '“MATEMATİK” kelimesinin her harfi özdeş 9 karta yazılıp bir torbaya atılıyor ve rastgele bir kart çekiliyor. Bu deneyin örnek uzayı ve harf olasılıkları hakkında hangisi doğrudur?',
        options: [
          'Örnek uzayın eleman sayısı 6’dır ve her harfin çekilme olasılığı eşittir.',
          '9 kartın her birinin çekilme olasılığı 1/9 ile eşit olasılıklıdır; ancak M, A ve T harflerinden 2’şer kart olduğu için harf bazında çekilme olasılıkları eşit değildir.',
          'İ harfinin çekilme olasılığı M harfinin çekilme olasılığından büyüktür.',
          'K sesli harfinin gelme olasılığı 0’dır.',
        ],
        correctIndex: 1,
        explanation:
          'Toplam 9 özdeş kart vardır (örnek uzayda 9 çıktı). Her kart eşit olasılıklıdır (1/9), fakat M, A, T ikişer kez geçtiğinden 2/9 olasılıkla, E, İ, K ise 1/9 olasılıkla çekilir.',
      },
      {
        id: 'm7_t7_q2',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          'Hilesiz bir zar atma deneyinde aşağıdaki olay çiftlerinden hangisi EŞİT OLASILIKLI olaylardır?',
        options: [
          '“Çift sayı gelmesi” ile “Asal sayı gelmesi”',
          '“5’ten büyük gelmesi” ile “Tek sayı gelmesi”',
          '“1 gelmesi” ile “3’ten küçük gelmesi”',
          '“Asal sayı gelmesi” ile “6’nın böleni gelmesi”',
        ],
        correctIndex: 0,
        explanation:
          'Çift sayılar {2, 4, 6} (3/6 = 1/2) ve asal sayılar {2, 3, 5} (3/6 = 1/2) aynı olasılık değerine sahip olduğundan eşit olasılıklı olaylardır.',
      },
      {
        id: 'm7_t7_q3',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          '1’den 20’ye kadar (1 ve 20 dahil) numaralandırılmış özdeş toplar arasından rastgele çekilen bir topun üzerindeki sayının TAM KARE olma teorik olasılığı kaçtır?',
        options: ['1/10', '3/20', '1/5', '1/4'],
        correctIndex: 2,
        explanation:
          '1’den 20’ye kadar tüm olası çıktılar 20 tanedir. Tam kare sayılar {1, 4, 9, 16} yani 4 tanedir. Teorik olasılık = 4/20 = 1/5.',
      },
      {
        id: 'm7_t7_q4',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          'Bir okul kermesi çekilişinde bir biletin ödül kazanma olasılığı 3/14 olduğuna göre, bu biletin ödül KAZANAMAMA (tümleyen olay) olasılığı kaçtır?',
        options: ['3/14', '7/14', '11/14', '14/11'],
        correctIndex: 2,
        explanation:
          'Bir olayın olasılığı ile tümleyeninin olasılığı toplamı daima 1’dir: P(A′) = 1 − 3/14 = 11/14.',
      },
      {
        id: 'm7_t7_q5',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          'İçinde yalnızca 5 mavi ve 4 sarı özdeş bilye bulunan torbadan rastgele bir bilye çekiliyor. “Yeşil bilye çekilmesi” olayı A ile “Yeşil olmayan bilye çekilmesi” olayı A′ hakkında hangisi doğrudur?',
        options: [
          'P(A) = 1/9 ve P(A′) = 8/9',
          'P(A) = 0 (imkânsız olay) ve P(A′) = 1 (kesin olay)',
          'P(A) + P(A′) = 0',
          'Her ikisi de eşit olasılıklıdır.',
        ],
        correctIndex: 1,
        explanation:
          'Torbada hiç yeşil bilye olmadığı için P(A) = 0 (imkânsız olay), tümleyeni olan yeşil olmama olasılığı P(A′) = 1 − 0 = 1 (kesin olay) olur.',
      },
      {
        id: 'm7_t7_q6',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          'Hilesiz bir zar atıldığında A = “Çift sayı gelmesi” ve B = “5’ten büyük sayı gelmesi” olayları nasıl sınıflandırılır?',
        options: [
          'Ayrık olaylardır çünkü hiç ortak çıktıları yoktur.',
          'Ayrık olmayan olaylardır çünkü {6} çıktısı her iki olayda da ortaktır.',
          'Birbirinin tümleyeni olaylardır.',
          'İmkânsız olaylardır.',
        ],
        correctIndex: 1,
        explanation:
          'A = {2, 4, 6} ve B = {6} kümelerinin kesişimi {6} boş kümeden farklı olduğu için aynı anda gerçekleşebilirler; bu nedenle ayrık olmayan olaylardır.',
      },
      {
        id: 'm7_t7_q7',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          'Hilesiz bir zar atma deneyinde aşağıdaki olay çiftlerinden hangisi AYRIK OLAYDIR (aynı anda gerçekleşemez)?',
        options: [
          '“Asal sayı gelmesi” ve “Çift sayı gelmesi”',
          '“Tek sayı gelmesi” ve “4’ten büyük çift sayı gelmesi”',
          '“3’ün katı gelmesi” ve “Tek sayı gelmesi”',
          '“4’ten küçük gelmesi” ve “Çift sayı gelmesi”',
        ],
        correctIndex: 1,
        explanation:
          'Tek sayılar {1, 3, 5} ile 4’ten büyük çift sayı {6} olaylarının ortak çıktısı yoktur; aynı anda gerçekleşemeyecekleri için ayrık olaylardır.',
      },
      {
        id: 'm7_t7_q8',
        subject: 'Matematik',
        topicName: '7. Tema: Veriden Olasılığa',
        prompt:
          '28 kişilik bir sınıfta 12 öğrenci gözlüklüdür. Gözlüksüz öğrencilerin 9’u kız olduğuna göre, sınıftan rastgele seçilen bir öğrencinin GÖZLÜKSÜZ ERKEK olma olasılığı kaçtır?',
        options: ['1/4', '9/28', '3/7', '5/28'],
        correctIndex: 0,
        explanation:
          'Gözlüksüz öğrenci sayısı = 28 − 12 = 16’dır. Gözlüksüz erkek sayısı = 16 − 9 = 7’dir. Olasılık = 7/28 = 1/4.',
      },
    ],
  },

  // =========================================================================
  // 8. TEMA: İŞLEMLERLE CEBİRSEL DÜŞÜNME VE DEĞİŞİMLER
  // =========================================================================
  {
    id: 'test-7-mat-tema-8',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 8,
    themeLabel: '8. Tema · İşlemlerle Cebirsel Düşünme ve Değişimler',
    title: '8. Tema: Cebirsel İfadeler, Denklemler, Eşitsizlikler & Algoritma',
    description:
      'Cebirsel ifadelerle toplama-çıkarma-çarpma, eşitliğin korunumu, 1. dereceden denklem ve eşitsizlik kurma-çözme, matematiksel doğrulama ve algoritma yapılandırma.',
    estimatedMinutes: 14,
    questions: [
      {
        id: 'm7_t8_q1',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt: '(5x − 3y + 4) − (2x − 7y + 1) cebirsel işleminin en sade sonucu nedir?',
        options: ['3x − 10y + 5', '3x + 4y + 3', '3x + 4y + 5', '7x − 10y + 3'],
        correctIndex: 1,
        explanation:
          'Çıkarma paranteze dağılırsa 5x − 3y + 4 − 2x + 7y − 1 olur. Benzer terimler toplanır: (5−2)x + (−3+7)y + (4−1) = 3x + 4y + 3.',
      },
      {
        id: 'm7_t8_q2',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Tam sayılarla çarpmanın toplama-çıkarma üzerine dağılma özelliğine göre −3(2a − 4b + 5) ifadesinin eşiti hangisidir?',
        options: ['−6a − 12b − 15', '−6a + 12b + 15', '−6a + 12b − 15', '6a − 12b − 15'],
        correctIndex: 2,
        explanation:
          '−3·(2a) = −6a, −3·(−4b) = +12b ve −3·(+5) = −15 olduğundan sonuç −6a + 12b − 15 bulunur.',
      },
      {
        id: 'm7_t8_q3',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Kısa kenarı (2x + 1) cm, uzun kenarı (4x − 3) cm olan bir dikdörtgenin çevresini santimetre cinsinden veren cebirsel ifade hangisidir?',
        options: ['6x − 2', '12x − 4', '12x − 2', '8x² − 2x − 3'],
        correctIndex: 1,
        explanation:
          'Çevre = 2 × [(2x + 1) + (4x − 3)] = 2 × (6x − 2) = 12x − 4 cm.',
      },
      {
        id: 'm7_t8_q4',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Dengedeki bir terazinin sol kefesinde 3x + 5 g, sağ kefesinde x + 19 g bulunmaktadır. Eşitliğin korunumu ilkesi gereği her iki kefeden x + 5 g çıkarılırsa hangi denklem ve çözüm elde edilir?',
        options: ['2x = 14 → x = 7', '4x = 24 → x = 6', '2x = 24 → x = 12', '3x = 14 → x = 14/3'],
        correctIndex: 0,
        explanation:
          'Her iki taraftan x + 5 çıkarılırsa sol tarafta 2x, sağ tarafta 14 kalır; denge korunur ve 2x = 14 ⇒ x = 7 bulunur.',
      },
      {
        id: 'm7_t8_q5',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Hangi sayının 3 katının 4 eksiği, aynı sayının 2 fazlasının 2 katına eşittir?',
        options: ['6', '8', '10', '12'],
        correctIndex: 1,
        explanation:
          'Denklem: 3x − 4 = 2(x + 2) ⇒ 3x − 4 = 2x + 4 ⇒ x = 8. Sağlama: 3(8)−4 = 20 ve 2(8+2) = 20.',
      },
      {
        id: 'm7_t8_q6',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt: '2(x − 3) + 4 = 3(x + 1) − 7 denklemini sağlayan x değeri kaçtır?',
        options: ['-2', '0', '2', '4'],
        correctIndex: 2,
        explanation:
          'Sol: 2x − 6 + 4 = 2x − 2. Sağ: 3x + 3 − 7 = 3x − 4. Buradan 2x − 2 = 3x − 4 ⇒ −2 + 4 = 3x − 2x ⇒ x = 2.',
      },
      {
        id: 'm7_t8_q7',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'En fazla 480 kg yük taşıyabilen bir asansöre 75 kg kütleli bir görevli ile her biri 45 kg olan x adet koli aynı anda binecektir. Uygun eşitsizlik ve x’in en büyük tam sayı değeri nedir?',
        options: [
          '75 + 45x < 480 → En fazla 8 koli',
          '75 + 45x ≤ 480 → En fazla 9 koli',
          '45 + 75x ≤ 480 → En fazla 5 koli',
          '75x + 45 ≥ 480 → En fazla 10 koli',
        ],
        correctIndex: 1,
        explanation:
          '“En fazla 480 kg” ifadesi ≤ anlamına gelir: 75 + 45x ≤ 480 ⇒ 45x ≤ 405 ⇒ x ≤ 9. En fazla 9 koli yüklenebilir.',
      },
      {
        id: 'm7_t8_q8',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Ardışık üç tek tam sayının toplamının her zaman 3’ün katı olduğunu doğrulamak isteyen Elif, ilk tek sayıya n diyerek sayıları n, n+2, n+4 yazıyor ve toplamı 3n + 6 = 3(n + 2) buluyor. Bu matematiksel doğrulama neyi ispatlar?',
        options: [
          'Sadece n = 1 için toplamın 3’ün katı olduğunu',
          'Başlangıçtaki tek sayı n ne olursa olsun toplamın 3 çarpanı içerdiği için her zaman 3 ile kalansız bölündüğünü',
          'Ardışık üç sayının toplamının daima çift olduğunu',
          'Sonucun her zaman 9’a bölündüğünü',
        ],
        correctIndex: 1,
        explanation:
          'n bir tam sayı iken n+2 de tam sayıdır; dolayısıyla 3(n+2) ifadesi seçilen tüm tek sayılar için genel bir ispat sağlar.',
      },
      {
        id: 'm7_t8_q9',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Sözde kod algoritması:\n1. x değerini oku\n2. y ← 3·x − 4 hesapla\n3. Eğer y > 20 ise y ← y ÷ 2, değilse y ← y + 5 yap\n4. y değerini yaz.\nBu algoritmaya girdi olarak x = 10 girilirse çıktı ne olur?',
        options: ['13', '18', '26', '31'],
        correctIndex: 0,
        explanation:
          'Adım 2: y = 3(10) − 4 = 26. Adım 3: 26 > 20 koşulu doğru olduğu için y = 26 ÷ 2 = 13 olur.',
      },
      {
        id: 'm7_t8_q10',
        subject: 'Matematik',
        topicName: '8. Tema: İşlemlerle Cebirsel Düşünme ve Değişimler',
        prompt:
          'Bir akış şeması algoritması: “Girilen n sayısını 2 ile çarp → 6 ekle → Sonucu 2’ye böl → Başlangıçtaki n sayısını çıkar → Çıktıyı yaz” adımlarından oluşuyor. n yerine hangi sayı girilirse girilsin çıktı daima kaç olur?',
        options: ['0', '3', '6', 'n + 3'],
        correctIndex: 1,
        explanation:
          'Cebirsel olarak işlem: (2n + 6) ÷ 2 − n = (n + 3) − n = 3 olur. Başlangıç sayısı n birbirini yok ettiği için çıktı daima 3 çıkar.',
      },
    ],
  },

  // =========================================================================
  // 9. TEMA: GEOMETRİK NİCELİKLER (2)
  // =========================================================================
  {
    id: 'test-7-mat-tema-9',
    grade: '7. Sınıf',
    subject: 'Matematik',
    orderNumber: 9,
    themeLabel: '9. Tema · Geometrik Nicelikler (2)',
    title: '9. Tema: Geometrik Nicelikler (2) — Prizmalar, Hacim, Daire & Özel Dörtgenler',
    description:
      '2B-3B cisim ilişkileri, dikdörtgenler prizması açınımı, yüzey alanı ve hacim problemleri; daire ve daire dilimi alanı ile yamuk ve eşkenar dörtgenin alan problemleri.',
    estimatedMinutes: 14,
    questions: [
      {
        id: 'm7_t9_q1',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'İki boyutlu görünümleri incelendiğinde; üstten görünümü üçgen, önden ve sağdan görünümleri ise dikdörtgen olan 3 boyutlu geometrik cisim aşağıdakilerden hangisidir?',
        options: ['Kare piramit', 'Üçgen dik prizma', 'Koni', 'Silindir'],
        correctIndex: 1,
        explanation:
          'Tabanları üçgen, yan yüzleri dikdörtgen olan üçgen dik prizmanın üstten görünümü üçgen, yan ve ön görünümleri dikdörtgendir.',
      },
      {
        id: 'm7_t9_q2',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Bir dikdörtgenler prizmasının açınımı düzleme serildiğinde aşağıdakilerden hangisi elde edilir?',
        options: [
          '4 üçgen ve 1 kare yüz',
          'Karşılıklı yüzleri birbirine eş olan 3 çift yani toplam 6 dikdörtgensel yüz',
          '2 daire ve 1 dikdörtgen yüz',
          '5 eş kare yüz',
        ],
        correctIndex: 1,
        explanation:
          'Dikdörtgenler prizmasının açınımında alt-üst, ön-arka ve sağ-sol olmak üzere karşılıklı eş 3 çift, toplam 6 dikdörtgen yüz bulunur.',
      },
      {
        id: 'm7_t9_q3',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Ayrıt uzunlukları 4 cm, 3 cm ve 5 cm olan kapalı bir dikdörtgenler prizması şeklindeki hediye kutusunun toplam yüzey alanı kaç cm² dir?',
        options: ['47 cm²', '60 cm²', '94 cm²', '120 cm²'],
        correctIndex: 2,
        explanation:
          'Yüzey Alanı = 2(4×3 + 4×5 + 3×5) = 2(12 + 20 + 15) = 2 × 47 = 94 cm² dir.',
      },
      {
        id: 'm7_t9_q4',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Taban ayrıtları 5 dm ve 4 dm, yüksekliği 3 dm olan dikdörtgenler prizması şeklindeki akvaryum tamamen su ile doldurulursa kaç LİTRE su alır? (1 dm³ = 1 Litre)',
        options: ['12 Litre', '30 Litre', '47 Litre', '60 Litre'],
        correctIndex: 3,
        explanation:
          'Hacim = 5 × 4 × 3 = 60 dm³ olur. 1 dm³ = 1 Litre olduğu için 60 Litre su alır.',
        visualChallenge: {
          id: 'm7_t9_v1',
          visualKind: 'prism_volume',
          prompt:
            'Ayrıtları 5 dm, 4 dm ve 3 dm olan dikdörtgenler prizmasının hacmi kaç dm³ (Litre) tür?',
          paramA: 5,
          paramB: 4,
          paramC: 3,
          tagLabel: 'Hacim = a × b × c',
          options: ['12 dm³', '30 dm³', '47 dm³', '60 dm³'],
          correctIndex: 3,
          explanation: '5 × 4 × 3 = 60 dm³ = 60 Litre.',
        },
      },
      {
        id: 'm7_t9_q5',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Hacim ölçme birimlerinin dönüşümüne göre 0,03 m³ + 12 dm³ toplamı kaç cm³ tür?',
        options: ['12.030 cm³', '15.000 cm³', '42.000 cm³', '312.000 cm³'],
        correctIndex: 2,
        explanation:
          'Hacim birimleri 1000’er büyür/küçülür. 0,03 m³ = 30 dm³ = 30.000 cm³; 12 dm³ = 12.000 cm³. Toplam = 42.000 cm³.',
      },
      {
        id: 'm7_t9_q6',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Taban ayrıtları 10 cm ve 8 cm, yüksekliği 12 cm olan boş dikdörtgenler prizması şeklindeki bir kaba 480 cm³ su dolduruluyor. Kaptaki suyun yüksekliği kaç cm olur?',
        options: ['4 cm', '5 cm', '6 cm', '8 cm'],
        correctIndex: 2,
        explanation:
          'Su yüksekliği h = Hacim ÷ Taban Alanı = 480 ÷ (10 × 8) = 480 ÷ 80 = 6 cm bulunur.',
      },
      {
        id: 'm7_t9_q7',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Yarıçapı 6 cm olan bir dairede merkez açısı 120° olan daire diliminin alanı kaç cm² dir? (π = 3 alınız.)',
        options: ['18 cm²', '36 cm²', '54 cm²', '108 cm²'],
        correctIndex: 1,
        explanation:
          'Tam daire alanı = π·r² = 3 × 6² = 108 cm². 120° / 360° = 1/3 olduğundan dilim alanı = 108 ÷ 3 = 36 cm² dir.',
      },
      {
        id: 'm7_t9_q8',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Yarıçapı sabit tutulan bir daire diliminin merkez açısı 45° den 135° ye çıkarılırsa, bu daire diliminin yay uzunluğu ve alanı nasıl değişir?',
        options: [
          'Yay uzunluğu 2 katına, alanı 4 katına çıkar.',
          'Hem yay uzunluğu hem de alanı 3 katına çıkar.',
          'Alanı değişmez, sadece yay uzunluğu 3 katına çıkar.',
          'İkisi de 9 katına çıkar.',
        ],
        correctIndex: 1,
        explanation:
          'Aynı çemberde yay uzunluğu da daire diliminin alanı da merkez açı ile doğru orantılıdır (135° ÷ 45° = 3 kat).',
      },
      {
        id: 'm7_t9_q9',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Köşegenleri birbirini dik ortalayan eşkenar dörtgenin alan bağıntısı (e·f)/2 dir. Köşegen uzunlukları 14 cm ve 10 cm olan bir eşkenar dörtgenin alanı kaç cm² dir?',
        options: ['24 cm²', '48 cm²', '70 cm²', '140 cm²'],
        correctIndex: 2,
        explanation: 'Eşkenar dörtgenin alanı = (14 × 10) ÷ 2 = 140 ÷ 2 = 70 cm² dir.',
      },
      {
        id: 'm7_t9_q10',
        subject: 'Matematik',
        topicName: '9. Tema: Geometrik Nicelikler (2)',
        prompt:
          'Alt tabanı 14 cm, üst tabanı 8 cm ve yüksekliği 6 cm olan bir yamuğun içinden yarıçapı 2 cm olan yarım daire kesilip çıkarılıyor. Kalan şeklin alanı kaç cm² dir? (π = 3 alınız.)',
        options: ['54 cm²', '60 cm²', '66 cm²', '72 cm²'],
        correctIndex: 1,
        explanation:
          'Yamuğun alanı = ((14 + 8) × 6) ÷ 2 = 66 cm². Yarım dairenin alanı = (3 × 2²) ÷ 2 = 6 cm². Kalan alan = 66 − 6 = 60 cm².',
      },
    ],
  },
];
