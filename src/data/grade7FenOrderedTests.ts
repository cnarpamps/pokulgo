import type { MaarifTest } from './maarifTestsRegistry';

/**
 * 7. Sınıf Fen Bilimleri — Türkiye Yüzyılı Maarif Modeli (TYMM 2026-2027)
 * 7 Ünite Sırasına Birebir Uyumlu Konu Testleri
 * Sıra:
 *  1. Ünite: Uzay Çağı
 *  2. Ünite: Kuvvet ve Enerjiyi Keşfedelim
 *  3. Ünite: Vücudumuzdaki Sistemler
 *  4. Ünite: Işığın Kırılması ve Mercekler
 *  5. Ünite: Maddenin Doğasına Yolculuk
 *  6. Ünite: Elektriklenme
 *  7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm
 */
export const GRADE7_FEN_ORDERED_TESTS: MaarifTest[] = [
  // =========================================================================
  // 1. ÜNİTE: UZAY ÇAĞI
  // =========================================================================
  {
    id: 'test-7-fen-unite-1',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 1,
    themeLabel: '1. Ünite · Uzay Çağı',
    title: '1. Ünite: Uzay Çağı — Türkiye ve Uzay Araştırmaları',
    description:
      'Türkiye’nin gözlem ve haberleşme uyduları (RASAT, GÖKTÜRK, TÜRKSAT), uzay teleskopları, yıldız yaşam döngüsü, bulutsular ve gök adalar.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u1_q1',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Türkiye’nin uzaydaki gözlem ve yer gözlem ihtiyacını karşılamak üzere tasarlanan ve %100 Türk mühendisler tarafından geliştirilen ilk yer gözlem uydumuz aşağıdakilerden hangisidir?',
        options: ['TÜRKSAT 3A', 'RASAT', 'GÖKTÜRK-1', 'Hubble Uzay Teleskobu'],
        correctIndex: 1,
        explanation:
          'RASAT, Türkiye’nin ilk yer gözlem uydusudur; GÖKTÜRK serisi ise yüksek çözünürlüklü askeri/sivil gözlem uydularımızdır.',
      },
      {
        id: 'f7_u1_q2',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Yeryüzündeki teleskopların aksine Dünya atmosferinin bozucu ve ışığı süzücü etkisinden kurtulmak için uzay boşluğuna yerleştirilen gelişmiş teleskoplara ne ad verilir?',
        options: [
          'Radyo teleskobu',
          'Uzay teleskobu (Örn: Hubble, James Webb)',
          'Aynalı yer dürbünü',
          'Sismograf',
        ],
        correctIndex: 1,
        explanation:
          'Uzay teleskopları atmosferin dışında konumlandığı için evrenin en uzak köşelerinden bile en net ve bulanık olmayan görüntüleri elde eder.',
      },
      {
        id: 'f7_u1_q3',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Yıldızların doğduğu, gaz ve toz bulutlarından oluşan devasa karanlık ve parlak bölgelere ne ad verilir?',
        options: ['Bulutsu (Nebula)', 'Karç, Kuasar', 'Asteroid kuşağı', 'Meteor'],
        correctIndex: 0,
        explanation:
          'Bulutsu (Nebula), uzayda bulut gibi yayılan toz ve gaz yığınlarıdır; yeni doğan yıldızların beşiği olarak bilinir.',
      },
      {
        id: 'f7_u1_q4',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Güneş Sistemimizin de içinde bulunduğu, milyarlarca yıldız, bulutsu ve gaz bulutundan oluşan sarmal yapıdaki gök ada (galaksi) hangisidir?',
        options: ['Andromeda', 'Samanyolu', 'Büyük Magellan', 'Sombrero'],
        correctIndex: 1,
        explanation:
          'Güneş Sistemi, Samanyolu Gök Adası’nın Avcı (Orion) kolunda yer alan sarmal yapıda bir galaksidir.',
      },
      {
        id: 'f7_u1_q5',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Büyük kütleli yıldızların yakıtını tüketip süpernova patlaması sonrasında çekirdeğinin aşırı derecede sıkışmasıyla oluşan ve ışığın bile kaçamadığı çekim alanına sahip yapıya ne denir?',
        options: ['Ak cüce', 'Nötron yıldızı', 'Kara delik', 'Meteorit'],
        correctIndex: 2,
        explanation:
          'Kara delikler devasa kütle çekim kuvvetine sahiptir; öyle ki çekim alanından ışık dahi kaçamaz.',
      },
      {
        id: 'f7_u1_q6',
        subject: 'Fen Bilimleri',
        topicName: '1. Ünite: Uzay Çağı',
        prompt:
          'Işığın boşlukta bir yılda aldığı mesafeye ne ad verilir ve hangi amaçla kullanılır?',
        options: [
          'Işık yılı — Uzaydaki çok büyük mesafeleri ölçmek için kullanılan uzunluk birimi',
          'Işık yılı — Zamanı ölçmek için kullanılan saat birimi',
          'Parsec — Gezegenlerin sıcaklığını ölçen birim',
          'Işık hızı — Roket motor gücü birimi',
        ],
        correctIndex: 0,
        explanation:
          'Işık yılı bir zaman değil, ışığın bir yılda kat ettiği devasa mesafeyi belirten bir uzunluk ölçü birimidir.',
      },
    ],
  },

  // =========================================================================
  // 2. ÜNİTE: KUVVET VE ENERJİYİ KEŞFEDELİM
  // =========================================================================
  {
    id: 'test-7-fen-unite-2',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 2,
    themeLabel: '2. Ünite · Kuvvet ve Enerjiyi Keşfedelim',
    title: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
    description:
      'Kuvvet, iş ve enerji ilişkisi, fiziksel iş hesaplama, çekim potansiyel enerjisi, kinetik enerji ve enerji dönüşümleri.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u2_q1',
        subject: 'Fen Bilimleri',
        topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
        prompt:
          'Fiziksel anlamda İŞ yapılmış sayılması için gerekli şartlar hangi seçenekte eksiksiz verilmiştir?',
        options: [
          'Cisme bir kuvvet uygulanmalı ve cisim uygulanan kuvvet doğrultusunda hareket etmelidir.',
          'Sadece çok güçlü bir kas gücü harcanmalıdır.',
          'Cisim havada sabit tutulmalıdır.',
          'Yalnızca yer çekimi kuvveti yeterlidir.',
        ],
        correctIndex: 0,
        explanation:
          'Fiziksel iş (W = F × x) için cisme kuvvet uygulanmalı ve cisim o kuvvet doğrultusunda yol almalıdır (Örn: Elinde çantayla duran öğrenci fiziksel iş yapmaz).',
      },
      {
        id: 'f7_u2_q2',
        subject: 'Fen Bilimleri',
        topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
        prompt:
          'Yatay düzlemde duran bir sandığa 30 N büyüklüğünde yatay kuvvet uygulanarak kuvvet yönünde 5 metre hareket ettiriliyor. Bu süreçte yapılan fiziksel iş kaç Joule’dür?',
        options: ['35 Joule', '150 Joule', '6 Joule', '300 Joule'],
        correctIndex: 1,
        explanation: 'İş = Kuvvet × Yol ⇒ 30 N × 5 m = 150 Joule iş yapılır.',
      },
      {
        id: 'f7_u2_q3',
        subject: 'Fen Bilimleri',
        topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
        prompt:
          'Cisimlerin konumlarından (yüksekliklerinden) dolayı sahip oldukları enerji türü Çekim Potansiyel Enerjisi’dir. Bu enerji hangi faktörlere bağlıdır?',
        options: [
          'Cismin kütlesi ve bulunduğu yerin yer çekimi ivmesi / yüksekliği',
          'Sadece cismin rengine',
          'Cismin sıcaklığına',
          'Kullanılan ipin uzunluğuna',
        ],
        correctIndex: 0,
        explanation:
          'Çekim potansiyel enerjisi cismin kütlesi ve yerden yüksekliğine doğrudan bağlıdır.',
      },
      {
        id: 'f7_u2_q4',
        subject: 'Fen Bilimleri',
        topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
        prompt:
          'Hareketli cisimlerin sahip olduğu Kinetik Enerji hangi iki büyüklüğe bağlıdır?',
        options: [
          'Kütle ve Sürat (Hız)',
          'Sıcaklık ve Hacim',
          'Yükseklik ve Renk',
          'Basınç ve Alan',
        ],
        correctIndex: 0,
        explanation:
          'Kinetik enerji cismin kütlesine ve süratinin karesine bağlı olarak değişir.',
      },
      {
        id: 'f7_u2_q5',
        subject: 'Fen Bilimleri',
        topicName: '2. Ünite: Kuvvet ve Enerjiyi Keşfedelim',
        prompt:
          'Eğik düzlemin tepesinden serbest bırakılan bir bilyenin aşağıya doğru kayarken potansiyel enerjisinin kinetik enerjiye dönüşmesi ve zeminde sürtünmeyle durması sürecinde toplam mekanik enerjiyle ilgili ne söylenebilir?',
        options: [
          'Enerji yok olur.',
          'Toplam enerji sürtünme nedeniyle ısıya dönüşerek korunur (enerjinin korunumu).',
          'Enerji sonsuza kadar artar.',
          'Sürtünme enerjiyi sıfırlar.',
        ],
        correctIndex: 1,
        explanation:
          'Enerji vardan var olamaz, yoktan var olamaz; sadece bir türden diğerine (potansiyel → kinetik → ısı) dönüşür.',
      },
    ],
  },

  // =========================================================================
  // 3. ÜNİTE: VÜCUDUMUZDAKİ SİSTEMLER
  // =========================================================================
  {
    id: 'test-7-fen-unite-3',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 3,
    themeLabel: '3. Ünite · Vücudumuzdaki Sistemler',
    title: '3. Ünite: Vücudumuzdaki Sistemler',
    description:
      'Sindirim sistemi (fiziksel/kimyasal sindirim), dolaşım sistemi (kalp, kan damarları), solunum sistemi ve boşaltım sistemi.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u3_q1',
        subject: 'Fen Bilimleri',
        topicName: '3. Ünite: Vücudumuzdaki Sistemler',
        prompt:
          'Besinlerin enzim yardımıyla yapı taşlarına ayrılmasına ne ad verilir?',
        options: ['Fiziksel (mekanik) sindirim', 'Kimyasal sindirim', 'Aktif taşıma', 'Boşaltım'],
        correctIndex: 1,
        explanation:
          'Enzimler ve su yardımıyla büyük besin moleküllerinin yapı taşlarına parçalanması kimyasal sindirimdir; dişler ve kaslarla yapılan ise fiziksel sindirimdir.',
      },
      {
        id: 'f7_u3_q2',
        subject: 'Fen Bilimleri',
        topicName: '3. Ünite: Vücudumuzdaki Sistemler',
        prompt:
          'Karbonhidratların kimyasal sindirimi vücutta nerede başlar ve nerede tamamlanır?',
        options: [
          'Midede başlar — İnce bağırsakta biter',
          'Ağızda başlar — İnce bağırsakta tamamlanır',
          'Yemek borusunda başlar — Midede biter',
          'Kalın bağırsakta başlar — Anüste biter',
        ],
        correctIndex: 1,
        explanation:
          'Karbonhidratların sindirimi tükürükteki enzimlerle ağızda başlar, ince bağırsakta glikoza dönüşerek tamamlanır.',
      },
      {
        id: 'f7_u3_q3',
        subject: 'Fen Bilimleri',
        topicName: '3. Ünite: Vücudumuzdaki Sistemler',
        prompt:
          'Kanı kalpten vücuda pompalayan ve oksijence zengin kan taşıyan (akciğer atardamarı hariç) kan damarlarına ne ad verilir?',
        options: ['Toplardamar', 'Kılcal damar', 'Atardamar (Arter)', 'Lenf damarı'],
        correctIndex: 2,
        explanation:
          'Atardamarlar genellikle temiz (oksijence zengin) kanı kalpten uzaklaştırır (akciğer atardamarı hariç).',
      },
      {
        id: 'f7_u3_q4',
        subject: 'Fen Bilimleri',
        topicName: '3. Ünite: Vücudumuzdaki Sistemler',
        prompt:
          'Solunum sisteminde oksijen ile karbondioksit gazlarının kan ile alveoller arasında yer değiştirdiği (gaz alışverişinin yapıldığı) yapı hangisidir?',
        options: ['Gırtlak', 'Soluk borusu', 'Alveoller (Hava kesecikleri)', 'Yutak'],
        correctIndex: 2,
        explanation:
          'Akciğerlerin ucunda bulunan üzüm salkımı benzeri alveoller kılcal damarlarla sarılıdır ve gaz alışverişi burada gerçekleşir.',
      },
      {
        id: 'f7_u3_q5',
        subject: 'Fen Bilimleri',
        topicName: '3. Ünite: Vücudumuzdaki Sistemler',
        prompt:
          'Kanı süzerek idrarı oluşturan, vücuttaki su ve tuz dengesini ayarlayan boşaltım sisteminin temel organı hangisidir?',
        options: ['Karaciğer', 'Böbrekler', 'Pankreas', 'Dalak'],
        correctIndex: 1,
        explanation:
          'Böbrekler kanı süzerek zararlı atıkları ve fazla suyu idrar olarak uzaklaştırır.',
      },
    ],
  },

  // =========================================================================
  // 4. ÜNİTE: IŞIĞIN KIRILMASI VE MERCEKLER
  // =========================================================================
  {
    id: 'test-7-fen-unite-4',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 4,
    themeLabel: '4. Ünite · Işığın Kırılması ve Mercekler',
    title: '4. Ünite: Işığın Kırılması ve Mercekler',
    description:
      'Işığın farklı yoğunluktaki ortamlardan geçerken kırılması, görünür derinlik, ince ve kalın kenarlı mercekler ve kullanım alanları.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u4_q1',
        subject: 'Fen Bilimleri',
        topicName: '4. Ünite: Işığın Kırılması ve Mercekler',
        prompt:
          'Işık az yoğun ortamdan (hava) çok yoğun ortama (su) geçerken nasıl bir kırılmaya uğrar?',
        options: [
          'Normalden uzaklaşarak kırılır.',
          'Normale yaklaşarak kırılır ve sürati azalır.',
          'Hiç kırılmadan yoluna devam eder.',
          'Tamamen geri yansır.',
        ],
        correctIndex: 1,
        explanation:
          'Işık yoğun ortamda yavaşlar ve yüzeye dik çizilen normale yaklaşarak kırılır.',
      },
      {
        id: 'f7_u4_q2',
        subject: 'Fen Bilimleri',
        topicName: '4. Ünite: Işığın Kırılması ve Mercekler',
        prompt:
          'Ortası kenarlarından kalın olan ve paralel gelen ışınları bir odak noktasında toplayan mercek türü hangisidir?',
        options: ['Kalın kenarlı mercek', 'İnce kenarlı mercek (Yakınsak)', 'Düzlem ayna', 'Tümsek ayna'],
        correctIndex: 1,
        explanation:
          'İnce kenarlı mercek ışığı toplar; büyüteç, mikroskop ve hipermetrop gözlüğünde kullanılır.',
      },
      {
        id: 'f7_u4_q3',
        subject: 'Fen Bilimleri',
        topicName: '4. Ünite: Işığın Kırılması ve Mercekler',
        prompt:
          'Uzağı net göremeyen (miyop) göz kusurunu düzeltmek için hangi mercek türü kullanılır?',
        options: ['İnce kenarlı mercek', 'Kalın kenarlı mercek (Iraksak)', 'Silindirik mercek', 'Çukur ayna'],
        correctIndex: 1,
        explanation:
          'Kalın kenarlı mercek ışığı dağıtarak görüntünün retinaya düşmesini sağlar ve miyop göz kusurunu düzeltir.',
      },
      {
        id: 'f7_u4_q4',
        subject: 'Fen Bilimleri',
        topicName: '4. Ünite: Işığın Kırılması ve Mercekler',
        prompt:
          'Su dolu bir bardağa batırılan kalemin kırık gibi görünmesinin temel nedeni aşağıdakilerden hangisidir?',
        options: [
          'Işığın sudan havaya geçerken kırılması (kırılma olayı)',
          'Kalemin esnek olması',
          'Bardağın aynasal yansıtması',
          'Su moleküllerinin kalemi boyaması',
        ],
        correctIndex: 0,
        explanation:
          'Sudan çıkan ışık ışınlarının kırılmaya uğraması nedeniyle nesneler olduğundan farklı (derinde veya kırık) görünür.',
      },
    ],
  },

  // =========================================================================
  // 5. ÜNİTE: MADDENİN DOĞASINA YOLCULUK
  // =========================================================================
  {
    id: 'test-7-fen-unite-5',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 5,
    themeLabel: '5. Ünite · Maddenin Doğasına Yolculuk',
    title: '5. Ünite: Maddenin Doğasına Yolculuk',
    description:
      'Atomun yapısı, elementler, bileşikler, saf maddeler, homojen/heterojen karışımlar ve karışımların ayrılması (ayırma teknikleri).',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u5_q1',
        subject: 'Fen Bilimleri',
        topicName: '5. Ünite: Maddenin Doğasına Yolculuk',
        prompt:
          'Aşağıdakilerden hangisi saf bir BİLEŞİKTİR?',
        options: ['Hava', 'Saf Su (H₂O)', 'Tuzlu su', 'Zeytinyağı-su karışımı'],
        correctIndex: 1,
        explanation:
          'Saf su farklı cins atomların (H ve O) belirli oranlarda kimyasal bağla birleştiği saf bir bileşiktir; hava ve tuzlu su karışımdır.',
      },
      {
        id: 'f7_u5_q2',
        subject: 'Fen Bilimleri',
        topicName: '5. Ünite: Maddenin Doğasına Yolculuk',
        prompt:
          'Zeytinyağı ve sudan oluşan heterojen sıvı karışımını en uygun hangi yöntemle ayırabiliriz?',
        options: ['Mıknatıs ile ayırma', 'Ayırma hunisi kullanma', 'Buharlaştırma', 'Süzme'],
        correctIndex: 1,
        explanation:
          'Yoğunlukları farklı ve birbiri içinde çözünmeyen sıvılar ayırma hunisi kullanılarak kolayca ayrılır.',
      },
      {
        id: 'f7_u5_q3',
        subject: 'Fen Bilimleri',
        topicName: '5. Ünite: Maddenin Doğasına Yolculuk',
        prompt:
          'Tuzlu sudan tuzu saf olarak elde etmek için hangi ayırma yöntemi uygulanmalıdır?',
        options: ['Süzme', 'Buharlaştırma / Damıtma', 'Mıknatısla ayırma', 'Yüzdürme'],
        correctIndex: 1,
        explanation:
          'Çözelti halindeki tuzlu su ısıtılarak su buharlaştırılır ve tuz dipte kalır (buharlaştırma).',
      },
      {
        id: 'f7_u5_q4',
        subject: 'Fen Bilimleri',
        topicName: '5. Ünite: Maddenin Doğasına Yolculuk',
        prompt:
          'Demir tozu ile kum karışımını birbirinden ayırmanın en pratik yolu nedir?',
        options: [
          'Mıknatıs yaklaştırmak',
          'Su ekleyip kaynatmak',
          'Süzgeç kağıdından geçirmek',
          'Ayırma hunisi kullanmak',
        ],
        correctIndex: 0,
        explanation:
          'Demir tozu manyetik özellik gösterdiği için mıknatıs tarafından çekilir; kum ise mıknatıslanmaz.',
      },
    ],
  },

  // =========================================================================
  // 6. ÜNİTE: ELEKTRİKLENME
  // =========================================================================
  {
    id: 'test-7-fen-unite-6',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 6,
    themeLabel: '6. Ünite · Elektriklenme',
    title: '6. Ünite: Elektriklenme',
    description:
      'Elektrik yükleri, sürtünme ile elektriklenme, dokunma ve etki ile elektriklenme, elektroskop ve topraklama.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'f7_u6_q1',
        subject: 'Fen Bilimleri',
        topicName: '6. Ünite: Elektriklenme',
        prompt:
          'Ebonit (plastik) çubuk yün kumaşa sürtüldüğünde ebonit çubuk hangi yükle yüklenir?',
        options: [
          'Pozitif (+) yükle',
          'Negatif (−) yükle',
          'Nötr kalır',
          'Önce pozitif sonra nötr',
        ],
        correctIndex: 1,
        explanation:
          'Yün kumaştan ebonit çubuğa eksi yük (elektron) geçtiği için ebonit çubuk negatif (−) yükle yüklenir.',
      },
      {
        id: 'f7_u6_q2',
        subject: 'Fen Bilimleri',
        topicName: '6. Ünite: Elektriklenme',
        prompt:
          'Cisimlerde biriken fazla elektrik yükünün bir iletken kablo aracılığıyla toprağa aktarılması işlemine ne denir?',
        options: ['Topraklama', 'İndüksiyon', 'Kısa devre', 'Yansıma'],
        correctIndex: 0,
        explanation:
          'Topraklama, elektrikli araçlarda ve binalarda (paratoner) fazla yükün güvenle nötrlenmesini sağlar.',
      },
      {
        id: 'f7_u6_q3',
        subject: 'Fen Bilimleri',
        topicName: '6. Ünite: Elektriklenme',
        prompt:
          'Nötr bir elektroskoba yüklü bir cisim yaklaştırıldığında elektroskopun yapraklarının açılması hangi elektriklenme çeşidiyle açıklanır?',
        options: [
          'Sürtünme ile elektriklenme',
          'Etki (tesir) ile elektriklenme',
          'Dokunma ile elektriklenme',
          'Kimyasal elektriklenme',
        ],
        correctIndex: 1,
        explanation:
          'Cisim dokundurulmadan yaklaştırıldığında yüklerin kutuplaşması etki ile elektriklenmedir.',
      },
      {
        id: 'f7_u6_q4',
        subject: 'Fen Bilimleri',
        topicName: '6. Ünite: Elektriklenme',
        prompt:
          'Cam çubuk ipek kumaşa sürtüldüğünde cam çubuk hangi elektrik yüküyle yüklenir?',
        options: [
          'Pozitif (+) yükle',
          'Negatif (−) yükle',
          'Yüksüz kalır',
          'Manyetik yükle',
        ],
        correctIndex: 0,
        explanation:
          'Cam çubuktan ipek kumaşa elektron geçtiği için cam çubuk pozitif (+) yükle yüklenir.',
      },
    ],
  },

  // =========================================================================
  // 7. ÜNİTE: SÜRDÜRÜLEBİLİR YAŞAM VE GERİ DÖNÜŞÜM
  // =========================================================================
  {
    id: 'test-7-fen-unite-7',
    grade: '7. Sınıf',
    subject: 'Fen Bilimleri',
    orderNumber: 7,
    themeLabel: '7. Ünite · Sürdürülebilir Yaşam ve Geri Dönüşüm',
    title: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
    description:
      'Besin zinciri ve enerji akışı, ekosistem, sürdürülebilir yaşam, enerji tasarrufu ve evsel atıkların geri dönüşümü.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'f7_u7_q1',
        subject: 'Fen Bilimleri',
        topicName: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        prompt:
          'Ekosistemdeki besin zincirinde üreticilerden tüketicilere doğru gidildikçe aktarılan enerji ve biyokütle miktarı genellikle nasıl değişir?',
        options: [
          'Artar',
          'Azalır',
          'Aynı kalır',
          'Önce artar sonra sıfırlanır',
        ],
        correctIndex: 1,
        explanation:
          'Enerjinin büyük kısmı ısı olarak kaybedildiği için besin piramidinde üst basamaklara çıkıldıkça biyokütle ve enerji azalır.',
      },
      {
        id: 'f7_u7_q2',
        subject: 'Fen Bilimleri',
        topicName: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        prompt:
          'Alüminyum kutuların geri dönüştürülmesi ham maddeden üretime kıyasla %95 oranında enerji tasarrufu sağlar. Bu durum çevreye ve ekonomiye ne sağlar?',
        options: [
          'Doğal kaynakların korunmasını ve karbon salımının azalmasını',
          'Hava kirliliğinin artmasını',
          'Maden ocaklarının genişlemesini',
          'Enerji tüketiminin artmasını',
        ],
        correctIndex: 0,
        explanation:
          'Geri dönüşüm hem enerji tüketimini ve karbon salımını düşürür hem de doğal rezervleri korur.',
      },
      {
        id: 'f7_u7_q3',
        subject: 'Fen Bilimleri',
        topicName: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        prompt:
          'Evsel atık piller ve kızartma yağları normal çöp kutusu yerine neden ayrı toplanmalıdır?',
        options: [
          'Su kaynaklarını ve toprağı zehirleyerek ekosisteme zarar vermemeleri için',
          'Daha güzel koku yaymaları için',
          'Bahçe gübresi yapmak için',
          'Zorunlu bir dekorasyon kuralı olduğu için',
        ],
        correctIndex: 0,
        explanation:
          'Atık pillerdeki ağır metaller ve bitkisel atık yağlar suya ve toprağa karışarak büyük çevre kirliliğine yol açar.',
      },
      {
        id: 'f7_u7_q4',
        subject: 'Fen Bilimleri',
        topicName: '7. Ünite: Sürdürülebilir Yaşam ve Geri Dönüşüm',
        prompt:
          'Gelecek nesillerin ihtiyaçlarının karşılanabilmesi için bugünkü kaynakların bilinçli ve dengeli kullanılması ilkesine ne ad verilir?',
        options: [
          'Tüketim kültürü',
          'Sürdürülebilir yaşam',
          'Sanayi devrimi',
          'Geleneksel tarım',
        ],
        correctIndex: 1,
        explanation:
          'Sürdürülebilir yaşam, doğayı ve sınırlı kaynakları koruyarak gelecek nesillere yaşanabilir bir dünya bırakma çabasıdır.',
      },
    ],
  },
];
