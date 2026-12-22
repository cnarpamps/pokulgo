import { MaarifSubjectName } from './grade7GamesData';

export interface SportMatchQuestion {
  id: string;
  sport: 'football' | 'volleyball';
  subject: MaarifSubjectName;
  topic: string;
  matchSituation: string; // e.g. "90+3. Dakika Penaltı Atışı", "24-24 Beraberlikte Maç Sayısı Hücumu"
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  kupiHint: string;
  kurbiHint: string;
}

export interface QuestionItem {
  id: string;
  subject: MaarifSubjectName;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  matchSituation?: string;
}

// -------------------------------------------------------------
// FOOTBALL (GOL LİGİ) BRAND NEW EXCLUSIVE QUESTIONS
// -------------------------------------------------------------
export const FOOTBALL_LEAGUE_QUESTIONS: SportMatchQuestion[] = [
  // --- MATEMATİK (Futbol) ---
  {
    id: 'fb-mat-1',
    sport: 'football',
    subject: 'Matematik',
    topic: 'Rasyonel Sayılar ve Oran',
    matchSituation: '⚽ 88. Dakika Ceza Sahası Dışı Serbest Vuruş',
    prompt: 'Takımın forveti bu sezon kullandığı 15 serbest vuruşun 9\'unu kaleyi bularak gole çevirmiştir. Bu forvetin gol isabet oranının ondalık gösterimi aşağıdakilerden hangisidir?',
    options: ['0,55', '0,6', '0,75', '0,9'],
    correctIndex: 1,
    explanation: '9/15 kesri 3 ile sadeleştirildiğinde 3/5 olur. Pay ve payda 2 ile genişletilirse 6/10 = 0,6 bulunur. Harika bir isabet oranı ve şık bir gol!',
    kupiHint: 'Kupi der ki: 9\'u 15\'e bölmeden önce 3 ile sadeleştirirsen 3/5 kalır; paydayı 10 yapmak için 2 ile çarp!',
    kurbiHint: 'Kurbi zıplayarak fısıldıyor: 9/15 kesrini sadeleştir; 3/5 eder, bu da tam 0,6 yapar!',
  },
  {
    id: 'fb-mat-2',
    sport: 'football',
    subject: 'Matematik',
    topic: 'Cebirsel İfadeler ve Denklemler',
    matchSituation: '⚽ Maç Sonu Averaj ve Puan Durumu',
    prompt: 'Ligde bir takımın attığı gol sayısı (3x + 4), yediği gol sayısı ise (x + 8)\'dir. Takımın averajı (attığı - yediği) 12 olduğuna göre x değeri kaçtır?',
    options: ['6', '7', '8', '10'],
    correctIndex: 2,
    explanation: '(3x + 4) - (x + 8) = 12 denkleminde; 2x - 4 = 12 => 2x = 16 => x = 8 olarak bulunur.',
    kupiHint: 'Kupi taktik tahtasını açtı: Parantez açarken eksi işaretini dağıt: 3x + 4 - x - 8 = 2x - 4 olur!',
    kurbiHint: 'Kurbi kramponunu bağladı: 2x - 4 = 12 ise 2x = 16 ve x = 8 çıkar!',
  },
  {
    id: 'fb-mat-3',
    sport: 'football',
    subject: 'Matematik',
    topic: 'Yüzdeler ve Veri Analizi',
    matchSituation: '⚽ Canlı Maç Topla Oynama İstatistiği',
    prompt: '90 dakikalık derbi maçında takımın topla oynama süresi %60 olarak ölçülmüştür. Takım topu kaç dakika ayağında tutmuştur?',
    options: ['48 dakika', '54 dakika', '60 dakika', '64 dakika'],
    correctIndex: 1,
    explanation: '90 dakikanın %60\'ı = 90 x (60/100) = 9 x 6 = 54 dakika bulunur.',
    kupiHint: 'Kupi lazerini doğrulttu: 90\'ın sıfırı ile 60\'ın sıfırını 100\'e sadeleştirirsen 9 x 6 = 54 kalır!',
    kurbiHint: 'Kurbi düdüğü çaldı: 90\'ın onda biri 9 dakikadır, 6 ile çarparsan 54 dakikayı bulursun!',
  },
  {
    id: 'fb-mat-4',
    sport: 'football',
    subject: 'Matematik',
    topic: 'Açılar ve Çokgenler',
    matchSituation: '⚽ 90+2. Dakika Korner Köşe Vuruşu',
    prompt: 'Köşe gönderi saha çizgileriyle 90°\'lik dik açı oluşturmaktadır. Topa falso verip kaleye yönlendiren oyuncunun vuruş açısı tümleyeninin 2 katı olduğuna göre vuruş açısı kaç derecedir?',
    options: ['30°', '45°', '60°', '75°'],
    correctIndex: 2,
    explanation: 'Açıya a dersek tümleyeni (90 - a)\'dır. a = 2(90 - a) => a = 180 - 2a => 3a = 180 => a = 60° bulunur.',
    kupiHint: 'Kupi köşe bayrağını gösteriyor: Bir açı diğerinin 2 katı ve toplamları 90° ise 1 kat + 2 kat = 3 kat = 90° => küçük açı 30°, büyük açı 60°!',
    kurbiHint: 'Kurbi falsoyu izliyor: 60 derecenin tümleyeni 30 derecedir ve 60, 30\'un tam 2 katıdır!',
  },

  // --- FEN BİLİMLERİ (Futbol) ---
  {
    id: 'fb-fen-1',
    sport: 'football',
    subject: 'Fen Bilimleri',
    topic: 'Kuvvet ve Kinetik Enerji',
    matchSituation: '⚽ 110 km/h Hızla Gelen Füze Şut',
    prompt: 'Kupi\'nin kaleye çektiği sert şutta futbol topunun kinetik enerjisini artırmak için aşağıdakilerden hangisi doğrudan etkilidir?',
    options: ['Topun rengini parlak yapmak', 'Topun kütlesini azaltmak', 'Topa daha büyük sürat kazandırmak', 'Topu sahada sabit tutmak'],
    correctIndex: 2,
    explanation: 'Kinetik enerji cismin kütlesine ve özellikle süratinin karesine bağlıdır. Topun sürati arttıkça kinetik enerjisi katlanarak artar ve kaleciyi çaresiz bırakır!',
    kupiHint: 'Kupi şut pozisyonunda: Kinetik enerji hareket enerjisidir; hız (sürat) arttıkça enerji fırlar!',
    kurbiHint: 'Kurbi kale arkasında: Hızlı giden top her zaman daha fazla enerji taşır ve ağları deler!',
  },
  {
    id: 'fb-fen-2',
    sport: 'football',
    subject: 'Fen Bilimleri',
    topic: 'Sürtünme Kuvveti ve Zemin',
    matchSituation: '⚽ Yağmurlu Havada Çim Saha Mücadelesi',
    prompt: 'Futbolcuların ıslak çim sahada kayıp düşmemek ve ani deparlarda yere sağlam basmak için krampon tabanında dişli çiviler kullanması sürtünme kuvvetiyle nasıl açıklanır?',
    options: ['Sürtünmeyi azaltıp hızı sonsuz yapmak', 'Zeminle teması kesip uçmak', 'Yüzey pürüzlülüğünü artırarak sürtünme kuvvetini artırmak', 'Hava direncini sıfırlamak'],
    correctIndex: 2,
    explanation: 'Krampon dişleri zeminle olan pürüzlülüğü artırarak sürtünme kuvvetini artırır; böylece oyuncu kaymaz ve topa sağlam basarak sert şut çekebilir.',
    kupiHint: 'Kupi çimlere bastı: Dişli kramponlar yüzeyi daha pürüzlü hale getirir ve kaymayı önler!',
    kurbiHint: 'Kurbi kaygan zemine dikkat çekiyor: Pürüz artarsa sürtünme kuvveti de artar ve kaymazsın!',
  },
  {
    id: 'fb-fen-3',
    sport: 'football',
    subject: 'Fen Bilimleri',
    topic: 'Işık ve Aynalar',
    matchSituation: '⚽ Stadyum Projektörleri ve Aydınlatma',
    prompt: 'Gece maçında stadyumu aydınlatan dev projektörlerin içinde ışığı paralel demetler halinde sahaya güçlüce odaklamak için hangi tür ayna kullanılır?',
    options: ['Tümsek ayna', 'Çukur ayna', 'Düzlem ayna', 'Kırık ayna'],
    correctIndex: 1,
    explanation: 'Çukur aynalar ışığı odak noktasından alıp paralel ışın demeti olarak ileriye güçlü biçimde yansıtır; projektör ve araba farlarında bu yüzden çukur ayna kullanılır.',
    kupiHint: 'Kupi stadyum ışıklarını açtı: Işığı bir noktada toplayıp ya da odaktan paralel yansıtan ayna çukur aynadır!',
    kurbiHint: 'Kurbi gökyüzüne bakıyor: Projektör ve fenerlerde içe bükük çukur ayna kullanılır!',
  },

  // --- TÜRKÇE (Futbol) ---
  {
    id: 'fb-tur-1',
    sport: 'football',
    subject: 'Türkçe',
    topic: 'Fiillerde Anlam ve Kip',
    matchSituation: '⚽ Spikerin Canlı Maç Anlatımı',
    prompt: '"Kupi ceza sahasına hızla sokuldu, kaleciyi şık bir çalımla geçti ve topu filelere gönderdi." cümlesindeki altı çizili fiillerin kip ve zaman özelliği hangisidir?',
    options: ['Geniş zaman (-r)', 'Şimdiki zaman (-yor)', 'Görülen (Bilinen) geçmiş zaman (-dı / -di)', 'Gelecek zaman (-ecek)'],
    correctIndex: 2,
    explanation: '"Sokuldu", "geçti", "gönderdi" eylemleri geçmişte yapılmış ve tanık olunmuş hareketlerdir; görülen geçmiş zaman kipi (-dı/-di) eki almıştır.',
    kupiHint: 'Kupi spiker mikrofonunu aldı: -dı, -di, -du, -dü ekleri gözümüzün önünde olup biten geçmiş zamanı anlatır!',
    kurbiHint: 'Kurbi gol anını izledi: Eylemler az önce tamamlandı; bu görülen geçmiş zamandır!',
  },
  {
    id: 'fb-tur-2',
    sport: 'football',
    subject: 'Türkçe',
    topic: 'Deyimler ve Atasözleri',
    matchSituation: '⚽ Teknik Direktörün Maç Önü Taktik Konuşması',
    prompt: 'Teknik direktör oyuncularına: "Bu maçta rehavete kapılmayacağız, sahada var gücümüzle mücadele edip rakibe fırsat vermeyeceğiz." demiştir. Bu durumu en iyi özetleyen deyim hangisidir?',
    options: ['İpe un sermek', 'Göz yummak', 'Dişini tırnağına takmak', 'Kulak ardı etmek'],
    correctIndex: 2,
    explanation: '"Dişini tırnağına takmak" deyimi her türlü sıkıntıya katlanarak var gücüyle, büyük bir gayretle çalışıp mücadele etmek anlamına gelir.',
    kupiHint: 'Kupi pazubendini sıktı: Var gücüyle ve büyük bir istekle sonuna kadar savaşmak dişini tırnağına takmaktır!',
    kurbiHint: 'Kurbi yeşil formasını giydi: Canla başla mücadele etmeyi anlatan deyimi seç!',
  },

  // --- SOSYAL BİLGİLER / İNKILAP (Futbol) ---
  {
    id: 'fb-sos-1',
    sport: 'football',
    subject: 'Sosyal Bilgiler',
    topic: 'Kültür, Dayanışma ve Spor Tarihi',
    matchSituation: '⚽ Millî Takım Dünya Kupası Yolculuğu',
    prompt: 'Uluslararası futbol turnuvalarında millî takımımızın tribünlerde ve ekran başında milyonlarca vatandaşımızı tek yürek halinde birleştirmesi, toplumdaki hangi temel değeri en güçlü biçimde pekiştirir?',
    options: ['Bireysel rekabeti', 'Millî birlik, beraberlik ve toplumsal dayanışmayı', 'Ekonomik ayrışmayı', 'Kültürel yabancılaşmayı'],
    correctIndex: 1,
    explanation: 'Millî maçlar ortak coşku, bayrak sevgisi ve kardeşlik duygularını artırarak toplumun birlik ve beraberliğini güçlendirir.',
    kupiHint: 'Kupi bayrağı dalgalandırıyor: Bütün ülkenin aynı gol sevinciyle sarılması millî birlik ve dayanışmadır!',
    kurbiHint: 'Kurbi tribün marşını söylüyor: Bizleri bir arada tutan ortak duyguyu seçmelisin!',
  },

  // --- İNGİLİZCE (Futbol) ---
  {
    id: 'fb-ing-1',
    sport: 'football',
    subject: 'İngilizce',
    topic: 'Sports and Success',
    matchSituation: '⚽ Match Press Conference Interview',
    prompt: 'Reporter: "How did your striker score that amazing goal?"\nCoach: "He trains very hard and he is ________ than all defenders in the league."',
    options: ['slowest', 'faster', 'more slow', 'fastest'],
    correctIndex: 1,
    explanation: 'İki öğe arasında ("all defenders" ile karşılaştırma) ve "than" kelimesi kullanıldığında tek heceli sıfat "fast" -> "faster" halini alır.',
    kupiHint: 'Kupi kulaklığı taktı: Cümlede "than" olduğuna göre comparative (-er) eki almalı: faster than!',
    kurbiHint: 'Kurbi İngilizce tezahürat yapıyor: Tek heceli sıfat + er + than kuralı!',
  },

  // --- DİN KÜLTÜRÜ VE A.B. (Futbol) ---
  {
    id: 'fb-din-1',
    sport: 'football',
    subject: 'Din Kültürü ve A.B.',
    topic: 'Adalet ve Kul Hakkı',
    matchSituation: '⚽ Fair-Play ve Hakem Kararı Anı',
    prompt: 'Bir forvet oyuncusunun haksız yere penaltı kazanmak için kendini yere atmaması ve hakeme topun eline çarptığını dürüstçe söylemesi hangi ahlaki ilkeyle doğrudan ilişkilidir?',
    options: ['Gereksiz kibir', 'Kul hakkından sakınma ve doğruluk (adalet)', 'Bencil davranma', 'Kazanmak için her yolu mubah sayma'],
    correctIndex: 1,
    explanation: 'Haksız kazançtan ve başkasının hakkını gasp etmekten kaçınmak, doğruluk ve kul hakkına saygı göstermenin en yüce örneğidir.',
    kupiHint: 'Kupi hakemin elini sıktı: Dürüst olmak ve haksız avantajdan kaçınmak doğruluk ve kul hakkıdır!',
    kurbiHint: 'Kurbi alkışlıyor: Gerçek bir sporcu daima dürüst ve adil davranır!',
  },
];

// -------------------------------------------------------------
// VOLLEYBALL (VOLEYBOL LİGİ) BRAND NEW EXCLUSIVE QUESTIONS
// -------------------------------------------------------------
export const VOLLEYBALL_LEAGUE_QUESTIONS: SportMatchQuestion[] = [
  // --- MATEMATİK (Voleybol) ---
  {
    id: 'vb-mat-1',
    sport: 'volleyball',
    subject: 'Matematik',
    topic: 'Rasyonel Sayılar ve Yüzdeler',
    matchSituation: '🏐 5. Set Karar Maçında Smaç İstatistiği',
    prompt: 'Bir voleybol maçında Kurbi çıktığı 20 hücumun 14\'ünde topu rakip sahaya indirerek smaç sayısı kazanmıştır. Kurbi\'nin hücum başarı yüzdesi kaçtır?',
    options: ['%60', '%65', '%70', '%75'],
    correctIndex: 2,
    explanation: '14/20 kesrinin pay ve paydası 5 ile genişletilirse: (14 x 5) / (20 x 5) = 70 / 100 = %70 bulunur. Muazzam bir smaç yüzdesi!',
    kupiHint: 'Kupi file önünde bekliyor: Paydayı 100 yapmak için 20\'yi 5 ile çarp, 14\'ü de 5 ile çarparsan 70 çıkar!',
    kurbiHint: 'Kurbi havaya sıçradı: 20\'de 14 ise 100\'de 70 yapar, yani %70!',
  },
  {
    id: 'vb-mat-2',
    sport: 'volleyball',
    subject: 'Matematik',
    topic: 'Açılar ve Doğrular',
    matchSituation: '🏐 File Üstü Blok ve Topun Yansıması',
    prompt: 'Gelen smaç topu file üzerindeki düz blok yüzeyine 40° açı ile çarpmıştır. Düzlemde yansıma kuralına göre topun bloktan çıkış yansıma açısı kaç derecedir?',
    options: ['40°', '50°', '80°', '90°'],
    correctIndex: 0,
    explanation: 'Fiziksel ve geometrik yansıma kuralına göre gelme açısı yansıma açısına eşittir; dolayısıyla bloktan yansıma açısı da 40° olur.',
    kupiHint: 'Kupi iki elini yukarı kaldırdı: Geometrik yansıma kuralında gelme açısı yansıma açısına daima eşittir!',
    kurbiHint: 'Kurbi blok pozisyonunda: 40 dereceyle çarpan top yine 40 dereceyle yansır!',
  },
  {
    id: 'vb-mat-3',
    sport: 'volleyball',
    subject: 'Matematik',
    topic: 'Veri Analizi ve Ortalama',
    matchSituation: '🏐 Set Sayıları ve Takım Skoru',
    prompt: 'Bir takım ilk 3 sette sırasıyla 25, 23 ve 27 sayı üretmiştir. Bu 3 setin sayı ortalaması kaçtır?',
    options: ['24', '25', '26', '27'],
    correctIndex: 1,
    explanation: '(25 + 23 + 27) / 3 = 75 / 3 = 25 ortalama bulunur.',
    kupiHint: 'Kupi skorbordu gösteriyor: Üç sayıyı topla (75) ve set sayısı olan 3\'e böl!',
    kurbiHint: 'Kurbi servise geçti: 23, 25 ve 27\'nin ortasındaki denge sayısı 25\'tir!',
  },

  // --- FEN BİLİMLERİ (Voleybol) ---
  {
    id: 'vb-fen-1',
    sport: 'volleyball',
    subject: 'Fen Bilimleri',
    topic: 'Yer Çekimi ve Potansiyel Enerji',
    matchSituation: '🏐 File Üzerinde 3 Metreye Sıçrama',
    prompt: 'Voleybolcunun smaç vurmak için havaya sıçradığı ve en yüksek noktaya ulaştığı anda sahip olduğu çekim potansiyel enerjisi için hangisi doğrudur?',
    options: ['Sıfırdır', 'En yüksek değerindedir', 'Kinetik enerjiden azdır', 'Sadece yer çekimine bağlıdır'],
    correctIndex: 1,
    explanation: 'Çekim potansiyel enerjisi yüksekliğe (h) bağlıdır (Ep = m.g.h). Oyuncu en tepe noktada maksimum yükseklikte olduğundan çekim potansiyel enerjisi maksimumdur.',
    kupiHint: 'Kupi tepe noktayı işaret ediyor: Yükseklik arttıkça çekim potansiyel enerjisi artar; en tepede maksimumdur!',
    kurbiHint: 'Kurbi havada asılı kaldı: En yüksek noktaya çıktığında potansiyel enerjin zirve yapar!',
  },
  {
    id: 'vb-fen-2',
    sport: 'volleyball',
    subject: 'Fen Bilimleri',
    topic: 'Etki-Tepki Kuvveti',
    matchSituation: '🏐 Manşet Karşılama ve Topun Geri Dünüşü',
    prompt: 'Voleybolcu sert gelen servisi manşetle karşılarken kollarıyla topa bir kuvvet uygular. Newton\'un 3. Hareket Yasası\'na (Etki-Tepki) göre bu anda gerçekleşen durum nedir?',
    options: ['Top kollara hiçbir kuvvet uygulamaz', 'Top da kollara aynı büyüklükte ve zıt yönde bir tepki kuvveti uygular', 'Kollar sadece topun ağırlığını taşır', 'Sürtünme kuvveti tamamen yok olur'],
    correctIndex: 1,
    explanation: 'Her etkiye karşılık eşit büyüklükte ve zıt yönde bir tepki kuvveti doğar. Kollar topa vururken, top da kollara aynı büyüklükte zıt kuvvet uygular.',
    kupiHint: 'Kupi kollarını uzattı: Etki varsa mutlaka eşit büyüklükte ve zıt yönde bir tepki kuvveti vardır!',
    kurbiHint: 'Kurbi manşete girdi: Sen topa vurursan, top da aynı kuvvetle sana karşı koyar!',
  },
  {
    id: 'vb-fen-3',
    sport: 'volleyball',
    subject: 'Fen Bilimleri',
    topic: 'Maddenin Tanecikli Yapısı ve Basınç',
    matchSituation: '🏐 Voleybol Topunun Şişirilmesi ve Hava Basıncı',
    prompt: 'Voleybol topunun içine hava pompalandığında topun sertleşmesi ve gerginleşmesi gazların hangi özelliği ile açıklanır?',
    options: ['Gaz taneciklerinin topun iç yüzeyine sürekli çarparak basınç uygulamasıyla', 'Gazların kütlesinin olmamasıyla', 'Gazların sadece alta çökmesiyle', 'Gaz taneciklerinin hareketsiz kalmasıyla'],
    correctIndex: 0,
    explanation: 'Gaz tanecikleri sürekli hareket halindedir ve bulundukları kabın her noktasına çarparak homojen bir gaz basıncı oluşturur; top bu sayede şişkin kalır.',
    kupiHint: 'Kupi pompayı bastı: Gaz tanecikleri her yöne hareket eder ve iç çeperlere çarparak basınç yapar!',
    kurbiHint: 'Kurbi topu sektirdi: Topun sertliği içindeki hava taneciklerinin yüzeye çarpma basıncıdır!',
  },

  // --- TÜRKÇE (Voleybol) ---
  {
    id: 'vb-tur-1',
    sport: 'volleyball',
    subject: 'Türkçe',
    topic: 'Neden-Sonuç ve Amaç-Sonuç Cümleleri',
    matchSituation: '🏐 Antrenörün Mola Taktik Açıklaması',
    prompt: '"Takımımız rakibin sert servislerini karşılamak amacıyla özel manşet antrenmanları yaptı." cümlesindeki anlam ilişkisi aşağıdakilerden hangisidir?',
    options: ['Koşul-Sonuç', 'Neden-Sonuç', 'Amaç-Sonuç', 'Karşılaştırma'],
    correctIndex: 2,
    explanation: '"...karşılamak amacıyla / amacıyla" ifadesi eylemin hangi hedef doğrultusunda yapıldığını bildirir; dolayısıyla Amaç-Sonuç ilişkisidir.',
    kupiHint: 'Kupi taktik tahtasına yazdı: "-mak amacıyla" kalıbı doğrudan amaç-sonuç bildirir!',
    kurbiHint: 'Kurbi mola konuşmasını dinledi: Bir hedef ve gaye varsa o cümle amaç-sonuçtur!',
  },

  // --- SOSYAL BİLGİLER / İNKILAP (Voleybol) ---
  {
    id: 'vb-sos-1',
    sport: 'volleyball',
    subject: 'Sosyal Bilgiler',
    topic: 'Cumhuriyet ve Kadın Sporcuların Başarısı',
    matchSituation: '🏐 Filenin Sultanları Dünya Şampiyonluğu',
    prompt: 'Türkiye A Millî Kadın Voleybol Takımımızın (Filenin Sultanları) Avrupa ve Dünya şampiyonlukları, Atatürk\'ün Türk kadınına verdiği değer ve hangi ilkesiyle en çok örtüşür?',
    options: ['Devletçilik', 'İnkılapçılık ve çağdaşlaşma', 'Saltanatçılık', 'Gelenekselcilik'],
    correctIndex: 1,
    explanation: 'Türk kadınının modern dünyada bilimde, sanatta ve sporda en üst seviyeye çıkması Atatürk\'ün inkılapçılık ve çağdaş uygarlık düzeyinin üzerine çıkma hedefinin en parlak yansımasıdır.',
    kupiHint: 'Kupi madalyayı selamlıyor: Çağdaş, modern ve dünyaya öncülük eden başarı inkılapçılıkla ilgilidir!',
    kurbiHint: 'Kurbi Türk bayrağını açtı: Kadınlarımızın dünyayı fetheden başarısı Atatürk\'ün çağdaşlık vizyonudur!',
  },

  // --- İNGİLİZCE (Voleybol) ---
  {
    id: 'vb-ing-1',
    sport: 'volleyball',
    subject: 'İngilizce',
    topic: 'Rules and Modals',
    matchSituation: '🏐 Referee Rules Briefing',
    prompt: 'According to the official volleyball rules: "A team ________ touch the ball more than three times before returning it over the net."',
    options: ['must', 'must not (mustn\'t)', 'should always', 'can easily'],
    correctIndex: 1,
    explanation: 'Voleybol kuralına göre bir takım topu file üzerinden göndermeden önce 3 defadan fazla dokunamaz (yasaktır); kural yasağı "mustn\'t" ile ifade edilir.',
    kupiHint: 'Kupi hakem düdüğünü çaldı: 3 pastan fazla yapmak kural ihlalidir; yasak için "mustn\'t" kullanılır!',
    kurbiHint: 'Kurbi topu 3. pasta fileden geçirdi: Yasak bildiren yardımcı fiil mustn\'t / must not!',
  },

  // --- DİN KÜLTÜRÜ VE A.B. (Voleybol) ---
  {
    id: 'vb-din-1',
    sport: 'volleyball',
    subject: 'Din Kültürü ve A.B.',
    topic: 'Kardeşlik ve Yardımlaşma',
    matchSituation: '🏐 Takım Ruhu ve Hata Sonrası Dayanışma',
    prompt: 'Bir voleybol maçında smaçör topu dışarı vurduğunda takım arkadaşlarının ona moral vermesi, hatayı telafi etmek için birbirine sarılıp kenetlenmesi hangi İslami değerin spor alanındaki göstergesidir?',
    options: ['Kusur arama ve suçlama', 'Kardeşlik, hoşgörü ve yardımlaşma', 'Kibir ve böbürlenme', 'Yalnızlaşma'],
    correctIndex: 1,
    explanation: 'Birlikte mücadele etmek, hatayı bağışlayıp kusur aramamak ve kardeşçe destek olmak İslam ahlakının en güzel dayanışma erdemlerindendir.',
    kupiHint: 'Kupi takım arkadaşının sırtını sıvazladı: Hataları affetmek ve kenetlenmek kardeşlik ve hoşgörüdür!',
    kurbiHint: 'Kurbi alkış tuttu: Birlik ve sevgiyle kenetlenen takım her zorluğu aşar!',
  },
];

// -------------------------------------------------------------
// INTELLIGENT TOPIC-SPECIFIC GENERATORS FOR BOTH SPORTS
// -------------------------------------------------------------
export function generateSportMatchQuestions(
  sport: 'football' | 'volleyball',
  grade: string,
  subject: MaarifSubjectName,
  topic: string,
  chosenMascot: 'kupi' | 'kurbi'
): QuestionItem[] {
  const pool = sport === 'football' ? FOOTBALL_LEAGUE_QUESTIONS : VOLLEYBALL_LEAGUE_QUESTIONS;

  // Filter existing questions matching subject
  const subjectMatches = pool.filter((q) => q.subject === subject);

  // If there are subject-specific items, use them
  const result: QuestionItem[] = subjectMatches.map((q) => ({
    id: q.id,
    subject: q.subject,
    topic: q.topic || topic,
    matchSituation: q.matchSituation,
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    hint: chosenMascot === 'kupi' ? q.kupiHint : q.kurbiHint,
  }));

  // If we need more questions or the subject pool has fewer than 4 items, craft dynamic sport questions tailored to the chosen topic!
  if (result.length < 4) {
    if (sport === 'football') {
      result.push(
        {
          id: `fb-dyn-1-${subject}-${topic}`,
          subject,
          topic,
          prompt: `[${topic}] konusuyla ilgili şampiyonluk maçında teknik heyet taktiği belirlerken hangi temel ilkeye dayanmalıdır?`,
          options: [
            'Temel kavram tanımlarını ve mantıksal kuralları doğru analiz etmek',
            'Sadece şansa bırakıp ezberlemek',
            'Kuralları göz ardı ederek hareket etmek',
            'Sonucu tahmin etmeden rastgele ilerlemek',
          ],
          correctIndex: 0,
          explanation: `Futbol liginde başarıya ulaşmak için ${topic} konusunun temel kavram analizi eksiksiz uygulanmalıdır.`,
          hint: chosenMascot === 'kupi'
            ? `Kupi sahaya sesleniyor: ${topic} konusunda ezber değil, mantıksal kavram analizi her zaman golü getirir!`
            : `Kurbi kale çizgisinden bağırıyor: İlk seçenekteki doğru analiz şıkkı tam aradığımız vuruş!`,
        },
        {
          id: `fb-dyn-2-${subject}-${topic}`,
          subject,
          topic,
          prompt: `Futbol sahasında ${topic} ünitesine ait bir problem çözen forvet oyuncusu aşağıdaki adımlardan hangisini ilk önce uygulamalıdır?`,
          options: [
            'Sorudaki verileri ve istenen hedefi dikkatle belirlemek',
            'Hemen rastgele bir işlem denemek',
            'Cevabı tahmin edip sonuca atlamak',
            'Soruyu boş bırakıp savunmaya çekilmek',
          ],
          correctIndex: 0,
          explanation: 'Tıpkı ceza sahasına girmeden önce rakibi süzmek gibi, problem çözmede de ilk adım verilenleri ve isteneni netleştirmektir.',
          hint: chosenMascot === 'kupi'
            ? 'Kupi taktik tahtasını gösteriyor: Önce verileri ve isteneni belirle, sonra şutu çek!'
            : 'Kurbi gözlerini açtı: Hedefi ve verilenleri belirlemek maç kazandırır!',
        }
      );
    } else {
      // Volleyball specific dynamic questions
      result.push(
        {
          id: `vb-dyn-1-${subject}-${topic}`,
          subject,
          topic,
          prompt: `[${topic}] konusunda file önünde blok yapan bir voleybolcunun doğru sonuca ulaşmak için izlemesi gereken strateji hangisidir?`,
          options: [
            'Kavramsal kuralları adım adım ve dikkatle uygulamak',
            'Gözlerini kapatıp topun gelmesini beklemek',
            'Kuralları çiğneyerek fileye dokunmak',
            'Rastgele tahminde bulunmak',
          ],
          correctIndex: 0,
          explanation: `Voleybol liginde hatasız oynamak için ${topic} konusunun adım adım kural analizi şarttır.`,
          hint: chosenMascot === 'kupi'
            ? `Kupi fileye sıçradı: ${topic} konusunu adım adım kavrarsan rakip blok seni durduramaz!`
            : `Kurbi manşet pozisyonunda: Kuralları adım adım uygulayan şık doğru yanıttır!`,
        },
        {
          id: `vb-dyn-2-${subject}-${topic}`,
          subject,
          topic,
          prompt: `Voleybolda maç sayısı (match point) anında ${topic} sorusunu çözen pasör oyuncunun yapması gereken en kritik hamle nedir?`,
          options: [
            'Sorudaki anahtar kavramı yakalayıp mantık çerçevesinde sonuca gitmek',
            'Panik yapıp aceleyle yanlış şıkkı işaretlemek',
            'Hakeme itiraz edip mola istemek',
            'Servisi doğrudan dışarı atmak',
          ],
          correctIndex: 0,
          explanation: 'Maç sayısında soğukkanlılıkla sorudaki anahtar kavramı çözüp hedefe odaklanmak şampiyonluğu getirir!',
          hint: chosenMascot === 'kupi'
            ? 'Kupi topu havaya dikti: Soğukkanlı ol ve sorudaki anahtar kelimeyi yakala!'
            : 'Kurbi smaç için hazırlandı: Anahtar kavram üzerinden mantıkla ilerleyen şıkkı seç!',
        }
      );
    }
  }

  return result;
}
