import type { MaarifTest } from './maarifTestsRegistry';

/**
 * 7. Sınıf Türkçe — Türkiye Yüzyılı Maarif Modeli (TYMM 2026-2027)
 * 6 Tema Sırasına Birebir Uyumlu Konu Testleri
 * Sıra:
 *  1. Tema: Hayat Boyu Gelişim
 *  2. Tema: Bir Hilal Uğruna
 *  3. Tema: İletişim ve Sosyal İlişkiler
 *  4. Tema: Türk Sanatı
 *  5. Tema: Okuma Kültürü
 *  6. Tema: Hak ve Sorumluluklar
 */
export const GRADE7_TURKCE_ORDERED_TESTS: MaarifTest[] = [
  // =========================================================================
  // 1. TEMA: HAYAT BOYU GELİŞİM
  // =========================================================================
  {
    id: 'test-7-tur-tema-1',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 1,
    themeLabel: '1. Tema · Hayat Boyu Gelişim',
    title: '1. Tema: Hayat Boyu Gelişim — Sözcük & Parça Anlamı, Fiil Anlamları',
    description:
      'Sözcükte anlam (gerçek, mecaz, terim anlam), parçada ana düşünce ve yardımcı düşünceler ile fiillerde anlam özellikleri (iş, oluş, durum fiilleri).',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t1_q1',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          'Aşağıdaki cümlelerin hangisinde altı çizili veya tırnak içindeki sözcük MECAZ anlamda kullanılmıştır?',
        options: [
          'Sabahki rüzgârla bahçedeki bütün “kuru” yapraklar savruldu.',
          'Yeni başladığı kursta öğretmenin “sıcak” yaklaşımı ona güven verdi.',
          'Doktor, kırılan “kol” kemiğinin alçıya alınacağını söyledi.',
          'Masadaki “ağır” çantayı iki eliyle zorlukla kaldırdı.',
        ],
        correctIndex: 1,
        explanation:
          '“Sıcak yaklaşım” ifadesinde “sıcak” sözcüğü ısı anlamından tamamen uzaklaşarak “samimi, içten, dostça” anlamında mecazlaşmıştır.',
      },
      {
        id: 't7_t1_q2',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          '“Perde” sözcüğü aşağıdaki cümlelerin hangisinde TERİM ANLAMIYLA kullanılmıştır?',
        options: [
          'Annem salonun güneş alan penceresine yeni bir perde astı.',
          'Bu sözleriyle gerçeğin önüne kalın bir perde çekti.',
          'Oyunun ikinci perdesi seyircilerden büyük alkış aldı.',
          'Sis yüzünden dağların önüne beyaz bir perde inmişti.',
        ],
        correctIndex: 2,
        explanation:
          '“Oyunun ikinci perdesi” cümlesindeki “perde” sözcüğü tiyatro sanatına özgü bir terim anlamıyla kullanılmıştır.',
      },
      {
        id: 't7_t1_q3',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          'Aşağıdaki cümlelerin hangisinde tüm sözcükler GERÇEK (temel/yan) anlamıyla kullanılmıştır?',
        options: [
          'Bu acı sözlerin ardından salondaki hava iyice gerildi.',
          'Keskin zekâsıyla karmaşık problemi dakikalar içinde çözdü.',
          'Kardeşim kütüphaneden aldığı kalın kitabı masanın üzerine bıraktı.',
          'Arkadaşının başarısını görünce kıskançlıktan içi yandı.',
        ],
        correctIndex: 2,
        explanation:
          '“Kardeşim kütüphaneden aldığı kalın kitabı masanın üzerine bıraktı.” cümlesindeki sözcüklerin tamamı gerçek anlamdadır; diğer seçeneklerde mecaz anlamlı kullanımlar vardır.',
      },
      {
        id: 't7_t1_q4',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          '“İnsan, yalnızca okul sıralarında değil yaşamının her döneminde yeni beceriler edinmelidir. Merak duygusunu diri tutan bireyler değişen dünyaya kolayca uyum sağlar ve ürettikleriyle çevrelerine ışık tutar.”\nBu parçanın ANA DÜŞÜNCESİ aşağıdakilerden hangisidir?',
        options: [
          'Okul eğitimi yalnızca çocukluk yıllarıyla sınırlıdır.',
          'Yaşam boyu öğrenmeyi sürdüren meraklı bireyler değişime uyum sağlar ve faydalı olur.',
          'Yeni beceriler edinmek için mutlaka kursa gitmek gerekir.',
          'Çevreye faydalı olmanın tek yolu teknoloji üretmektir.',
        ],
        correctIndex: 1,
        explanation:
          'Parçada yazarın okuyucuya iletmek istediği temel mesaj, öğrenmenin yaşam boyu sürdüğü ve meraklı insanların çağa uyum sağlayıp değer ürettiğidir.',
      },
      {
        id: 't7_t1_q5',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          '“Düzenli uyku, sağlıklı beslenme ve günlük kısa yürüyüşler zihinsel performansı artırır. Özellikle sınav dönemlerinde uykusuz kalmak, öğrenilen bilgilerin kalıcı olmasını zorlaştırır.”\nBu parçadan aşağıdaki YARDIMCI DÜŞÜNCELERDEN hangisine ULAŞILAMAZ?',
        options: [
          'Günlük kısa yürüyüşler zihinsel verime olumlu katkı sağlar.',
          'Uykusuz kalmak öğrenilen bilgilerin kalıcılığını azaltır.',
          'Sağlıklı beslenme zihinsel performansı destekler.',
          'Sınav başarısı için yalnızca çok test çözmek yeterlidir.',
        ],
        correctIndex: 3,
        explanation:
          'Parçada uyku, beslenme ve yürüyüşün önemi vurgulanmış; test çözmeye dair hiçbir ifade yer almamıştır.',
      },
      {
        id: 't7_t1_q6',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          'İş (kılış) fiilleri öznenin kendi isteğiyle yaptığı ve nesne alabilen (“Neyi, kimi?” sorusuna yanıt veren) fiillerdir. Buna göre hangisinde İŞ (KILIŞ) FİİLİ vardır?',
        options: [
          'Bütün akşam balkonda sessizce oturdu.',
          'Sonbahar gelince bahçedeki yapraklar sarardı.',
          'Yeni aldığı deftere günlük planlarını özenle yazdı.',
          'Uzun yolculuğun ardından koltukta uyuyakaldı.',
        ],
        correctIndex: 2,
        explanation:
          '“Ne yazdı?” → “günlük planlarını” (nesne alabiliyor). “Oturdu” ve “uyuyakaldı” durum fiili, “sarardı” ise oluş fiilidir.',
      },
      {
        id: 't7_t1_q7',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          'Oluş fiilleri öznenin iradesi dışında zamanla kendiliğinden gerçekleşen değişimleri bildirir. Aşağıdakilerin hangisinde OLUŞ FİİLİ vardır?',
        options: [
          'Sıcak havada masadaki ekmek birkaç günde bayatlamış.',
          'Kütüphaneden çıkınca hızla eve yürüdü.',
          'Arkadaşına doğum günü için bir kitap seçti.',
          'Güzel haberi duyunca mutlulukla gülümsedi.',
        ],
        correctIndex: 0,
        explanation:
          '“Bayatlamak” öznenin isteği olmadan zaman içinde kendiliğinden gerçekleşen bir değişim olduğundan oluş fiilidir.',
      },
      {
        id: 't7_t1_q8',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          'Aşağıdaki cümlelerin hangisindeki yüklem, öznenin içinde bulunduğu durumu anlatan ve nesne almayan bir DURUM FİİLİDİR?',
        options: [
          'Demir kapı nemden dolayı hızla paslandı.',
          'Minik kedi sobanın yanında mışıl mışıl uyudu.',
          'Yarışmacı sorulan tüm soruları doğru yanıtladı.',
          'Fırındaki elmalar kısa sürede kızardı.',
        ],
        correctIndex: 1,
        explanation:
          '“Uyudu” (“Neyi uyudu?” sorusuna cevap vermez) durum fiilidir. “Paslandı” ve “kızardı” oluş fiili; “yanıtladı” ise iş (kılış) fiilidir.',
      },
      {
        id: 't7_t1_q9',
        subject: 'Türkçe',
        topicName: '1. Tema: Hayat Boyu Gelişim',
        prompt:
          '“1. Güneş doğunca dağların ardındaki karlar eridi.  2. Öğretmen tahtadaki soruyu dikkatle sildi.  3. Çocuklar teneffüste bahçede neşeyle koştu.”\nNumaralanmış cümlelerdeki fiillerin anlam özelliği sırasıyla nedir?',
        options: [
          '1: İş – 2: Oluş – 3: Durum',
          '1: Oluş – 2: İş – 3: Durum',
          '1: Durum – 2: İş – 3: Oluş',
          '1: Oluş – 2: Durum – 3: İş',
        ],
        correctIndex: 1,
        explanation:
          '“Eridi” kendiliğinden değişim olduğu için Oluş; “sildi” (soruyu sildi) nesne alabildiği için İş; “koştu” nesne alamadığı için Durum fiilidir.',
      },
    ],
  },

  // =========================================================================
  // 2. TEMA: BİR HİLAL UĞRUNA
  // =========================================================================
  {
    id: 'test-7-tur-tema-2',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 2,
    themeLabel: '2. Tema · Bir Hilal Uğruna',
    title: '2. Tema: Bir Hilal Uğruna — Anlam İlişkileri, Fiilde Kip & Kişi',
    description:
      'Sözcükler arası anlam ilişkileri (eş, zıt, eş sesli/sesteş), fiillerde haber ve dilek kipleri ile kişi ve çekim özellikleri.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t2_q1',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          '“Bir milletin bağımsızlığı ve hürriyeti, ortak değerlere sahip çıkmasıyla korunur.” cümlesindeki altı çizili olabilecek sözcüklerden hangisinin EŞ ANLAMLISI yanlış eşleştirilmiştir?',
        options: [
          'millet ↔ ulus',
          'hürriyet ↔ özgürlük',
          'değer ↔ kıymet',
          'ortak ↔ ayrık',
        ],
        correctIndex: 3,
        explanation:
          '“Millet–ulus”, “hürriyet–özgürlük” ve “değer–kıymet” eş anlamlıdır; “ortak” ile “ayrık” eş anlamlı değildir.',
      },
      {
        id: 't7_t2_q2',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          'Bir sözcüğün olumsuzu (yap–yapma) o sözcüğün ZIT ANLAMLISI değildir. Buna göre aşağıdaki çiftlerden hangisi ZIT ANLAMLIDIR?',
        options: [
          'cesur – cesaretsiz',
          'gelmek – gelmemek',
          'savaş – barış',
          'umutlu – umutsuz',
        ],
        correctIndex: 2,
        explanation:
          '“Cesaretsiz, gelmemek, umutsuz” olumsuz yapılardır. “Savaş – barış” (veya cesur – korkak) birbirinin gerçek zıt anlamlısıdır.',
      },
      {
        id: 't7_t2_q3',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          'Yazılışları ve okunuşları aynı, anlamları tamamen farklı sözcüklere EŞ SESLİ (SESTEŞ) sözcükler denir. Aşağıdaki cümlelerin hangisinde eş sesli bir sözcük KULLANILMAMIŞTIR?',
        options: [
          'Dedem sabah erkenden bahçedeki kırmızı gülleri suladı.',
          'Yaz tatilinde köyümüze gidip serin derede yüzdük.',
          'Bayrağımızı gökyüzüne büyük bir gururla kaldırdık.',
          'Sınavdan yüz puan alınca sevincini paylaşmak istedi.',
        ],
        correctIndex: 2,
        explanation:
          'A’da “gül”, B’de “yaz” ve “yüz-”, D’de “yüz” eş sesli (sesteş) sözcüklerdir; C seçeneğindeki sözcüklerde eş seslilik yoktur.',
      },
      {
        id: 't7_t2_q4',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          'Aşağıdaki cümlelerin hangisindeki fiil HABER (BİLDİRME) KİPLERİNİN biriyle çekimlenmiştir?',
        options: [
          'Vatan sevgisini her zaman kalbimizde taşımalıyız.',
          'Yarınki anma töreninde bu şiiri sen oku.',
          'Mehmet Akif, İstiklal Marşı’nı Tacettin Dergâhı’nda yazmıştır.',
          'Keşke tüm çocuklar barış içinde büyüse.',
        ],
        correctIndex: 2,
        explanation:
          '“Yazmıştır” fiili duyulan geçmiş zaman (-mış) haber kipiyle çekimlenmiştir. “Taşımalıyız” (gereklilik), “oku” (emir) ve “büyüse” (şart) dilek kipleridir.',
      },
      {
        id: 't7_t2_q5',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          'Aşağıdaki fiillerden hangisi DİLEK (TASARLAMA) KİPLERİNDEN biriyle çekimlenmiştir?',
        options: [
          'Bayram sabahı okul bahçesinde buluşacağız.',
          'Tarihî müzeyi rehber eşliğinde gezdik.',
          'Millî değerlerimizi gelecek kuşaklara özenle aktaralım.',
          'Her yıl 18 Mart’ta şehitlerimizi rahmetle anıyoruz.',
        ],
        correctIndex: 2,
        explanation:
          '“Aktaralım” fiili istek kipi (-a/-e) ve 1. çoğul kişi (-lım) ile çekimlenmiş bir dilek kipidir.',
      },
      {
        id: 't7_t2_q6',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          '“Cumhuriyetimizin kurucularını saygıyla anmalısınız.” cümlesindeki çekimli fiilin KİPİ ve KİŞİSİ aşağıdakilerden hangisidir?',
        options: [
          'İstek kipi – 2. tekil kişi',
          'Gereklilik kipi – 2. çoğul kişi',
          'Şart kipi – 1. çoğul kişi',
          'Emir kipi – 3. çoğul kişi',
        ],
        correctIndex: 1,
        explanation:
          '“An-malı-sınız” fiili -malı (gereklilik kipi) ve -sınız (2. çoğul kişi “siz”) eklerini almıştır.',
      },
      {
        id: 't7_t2_q7',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          'Aşağıdaki fiil çekimlerinden hangisinin KİŞİSİ (şahsı) diğerlerinden farklıdır?',
        options: ['dinledik', 'okuyalım', 'korumalıyız', 'yazdınız'],
        correctIndex: 3,
        explanation:
          '“Dinledik, okuyalım, korumalıyız” fiilleri 1. çoğul kişi (biz) ile çekimlenirken “yazdınız” fiili 2. çoğul kişi (siz) ile çekimlenmiştir.',
      },
      {
        id: 't7_t2_q8',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          '“Birlikte hareket edersek her engeli aşabiliriz.” cümlesindeki “edersek” fiilinin olumsuzu ve soru biçimi nasıl çekimlenir?',
        options: [
          'etmezsek – eder miysek',
          'etmesek – etmez miyiz',
          'etmezsek – eder miyiz',
          'etmeyelim – etsek mi',
        ],
        correctIndex: 0,
        explanation:
          'Geniş zamanın şartı (ed-er-se-k) olumsuzda “et-mez-se-k”, soru çekiminde “ed-er mi-y-se-k” biçimini alır.',
      },
      {
        id: 't7_t2_q9',
        subject: 'Türkçe',
        topicName: '2. Tema: Bir Hilal Uğruna',
        prompt:
          '“Tarihini bilen nesiller geleceğe daha sağlam yürür.” cümlesindeki çekimli fiil hakkında aşağıdakilerden hangisi doğrudur?',
        options: [
          'Geniş zaman kipi, 3. tekil kişi ile çekimlenmiştir.',
          'Şimdiki zaman kipi, 1. tekil kişi ile çekimlenmiştir.',
          'Emir kipi, 2. tekil kişi ile çekimlenmiştir.',
          'Gelecek zaman kipi, 3. çoğul kişi ile çekimlenmiştir.',
        ],
        correctIndex: 0,
        explanation:
          '“Yürür” fiili -r geniş zaman ekini almış olup 3. tekil kişi (ek almaz) ile çekimlenmiştir.',
      },
    ],
  },

  // =========================================================================
  // 3. TEMA: İLETİŞİM VE SOSYAL İLİŞKİLER
  // =========================================================================
  {
    id: 'test-7-tur-tema-3',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 3,
    themeLabel: '3. Tema · İletişim ve Sosyal İlişkiler',
    title: '3. Tema: İletişim ve Sosyal İlişkiler — Cümle İlişkileri & Fiilde Yapı',
    description:
      'Cümlede neden-sonuç, amaç-sonuç ve koşul ilişkileri; fiillerde anlam (zaman) kayması; basit, türemiş ve birleşik fiiller.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t3_q1',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki cümlelerin hangisinde AMAÇ-SONUÇ ilişkisi vardır?',
        options: [
          'Karşısındakini dikkatle dinlediği için herkes tarafından sevildi.',
          'Empati kurmayı öğrenirsen arkadaşlıkların güçlenir.',
          'Arkadaşına kırgınlığını anlatmak üzere onun yanına gitti.',
          'Sesini yükselttiğinden konuşmanın etkisi azaldı.',
        ],
        correctIndex: 2,
        explanation:
          '“Anlatmak üzere” ifadesi eylemin hangi hedefle (amaçla) yapıldığını bildirir; diğer seçeneklerde neden-sonuç (A, D) ve koşul (B) ilişkisi vardır.',
      },
      {
        id: 't7_t3_q2',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          '“Hava soğuk olduğundan yürüyüşümüzü erken bitirdik.” cümlesindeki anlam ilişkisi aşağıdakilerden hangisidir?',
        options: ['Amaç-sonuç', 'Neden-sonuç', 'Koşul-sonuç', 'Karşılaştırma'],
        correctIndex: 1,
        explanation:
          'Yürüyüşün erken bitmesinin gerçekleşmiş sebebi havanın soğuk olmasıdır (Neden-sonuç).',
      },
      {
        id: 't7_t3_q3',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki cümlelerin hangisinde KOŞUL (ŞART)-SONUÇ ilişkisi vardır?',
        options: [
          'İletişim sorunlarını çözmek için yüz yüze görüştüler.',
          'Sözümü kesmeden dinlersen derdimi açıkça anlatırım.',
          'Mesajı yanlış anladığı için arkadaşına darılmış.',
          'Törene yetişebilmek amacıyla evden erken çıktı.',
        ],
        correctIndex: 1,
        explanation:
          'Derdini açıkça anlatması “sözümü kesmeden dinlemen” şartına bağlanmıştır.',
      },
      {
        id: 't7_t3_q4',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki cümlelerin hangisinde FİİLDE ANLAM (ZAMAN) KAYMASI vardır?',
        options: [
          'Şu anda sınıfta grup çalışması yapıyoruz.',
          'Yarın sabah erkenden dedemleri ziyarete gidiyoruz.',
          'Dün akşam telefonla eski bir arkadaşımla konuştum.',
          'Haftaya okul gezisine katılacağız.',
        ],
        correctIndex: 1,
        explanation:
          '“Yarın sabah ... gidiyoruz” cümlesinde şimdiki zaman eki (-yor), gelecek zaman anlamında kullanıldığı için anlam (zaman) kayması vardır.',
      },
      {
        id: 't7_t3_q5',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          '“Nasrettin Hoca pazara gider, eşeğini satıcıya emanet eder.” cümlesindeki kip kayması nasıl açıklanır?',
        options: [
          'Gelecek zaman yerine şimdiki zaman kullanılmıştır.',
          'Geniş zaman kipi (-r), geçmiş zaman (hikâye anlatımı) yerine kullanılmıştır.',
          'Gereklilik kipi, emir kipi yerine kullanılmıştır.',
          'Şart kipi, istek kipi yerine kullanılmıştır.',
        ],
        correctIndex: 1,
        explanation:
          'Fıkra ve tarihî olay anlatımlarında geçmişte olmuş olaylar geniş zaman ekiyle (-r) anlatılır.',
      },
      {
        id: 't7_t3_q6',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Yapım eki almamış, sadece çekim eki almış veya kök hâlindeki fiillere BASİT FİİL denir. Buna göre hangisinde yüklem BASİT FİİLDİR?',
        options: [
          'Güzel sözü duyunca yüzünde bir tebessüm belirdi.',
          'Arkadaşının tüm sorularını içtenlikle yanıtladı.',
          'Toplantıdan sonra bütün sınıf evine gitti.',
          'Tartışmanın ardından hemen gönlünü aldı.',
        ],
        correctIndex: 2,
        explanation:
          '“Git-ti” fiili yalnızca görülen geçmiş zaman çekim eki almıştır (basit fiil). “Belirdi” (belir-), “yanıtladı” (yanıt-la) türemiş; “gönlünü aldı” anlamca kaynaşmış birleşik fiildir.',
      },
      {
        id: 't7_t3_q7',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki cümlelerin hangisinde isim veya fiil kökünden türemiş bir TÜREMİŞ FİİL kullanılmıştır?',
        options: [
          'Bize her konuda yardım etti.',
          'Doğum günü hediyesini görünce çok sevindi.',
          'Bu karmaşık sorunu kısa sürede çözebilir.',
          'Yarınki tiyatro biletlerini şimdiden aldı.',
        ],
        correctIndex: 1,
        explanation:
          '“Sev-in-di” fiili “sev-” köküne -in yapım eki getirilerek türetilmiş bir türemiş fiildir.',
      },
      {
        id: 't7_t3_q8',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki birleşik fiillerden hangisi KURALLI (ÖZEL) BİRLEŞİK FİİLLERDEN “tezlik” veya “yeterlik” anlamı taşır?',
        options: [
          'Sözlerimi dikkatlice dinlediği için teşekkür etti.',
          'Bu ağır koliyi tek başına yukarı çıkarabildi.',
          'Arkadaşının haklı eleştirisine hemen hak verdi.',
          'Yaşlı komşusunun poşetlerini eve kadar taşıdı.',
        ],
        correctIndex: 1,
        explanation:
          '“Çıkar-a-bildi” (-ebilmek) yeterlik bildiren kurallı birleşik fiildir. “Teşekkür etti” yardımcı eylemle, “hak verdi” ise anlamca kaynaşmış birleşik fiildir.',
      },
      {
        id: 't7_t3_q9',
        subject: 'Türkçe',
        topicName: '3. Tema: İletişim ve Sosyal İlişkiler',
        prompt:
          'Aşağıdaki cümlelerin hangisinde yüklem anlamca kaynaşmış (deyimleşmiş) BİRLEŞİK FİİL değildir?',
        options: [
          'Yaptığı hatalar yüzünden öğretmenin gözünden düştü.',
          'Yan masadaki konuşmalara ister istemez kulak kabarttı.',
          'Sınav sonucunu görünce etekleri zil çaldı.',
          'Bahçedeki bütün kurumuş dalları tek tek temizledi.',
        ],
        correctIndex: 3,
        explanation:
          '“Temiz-le-di” isimden türemiş tek sözcüklü bir türemiş fiildir; diğer seçeneklerde deyimleşmiş (anlamca kaynaşmış) birleşik fiiller vardır.',
      },
    ],
  },

  // =========================================================================
  // 4. TEMA: TÜRK SANATI
  // =========================================================================
  {
    id: 'test-7-tur-tema-4',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 4,
    themeLabel: '4. Tema · Türk Sanatı',
    title: '4. Tema: Türk Sanatı — Deyimler/Atasözleri, Söz Sanatları & Ek Fiil',
    description:
      'Deyim ve atasözlerinin anlamları, söz sanatları (kişileştirme, konuşturma, benzetme, abartma) ve ek fiilin iki temel görevi.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t4_q1',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          '“Hat sanatçısı elindeki kalemi öyle incelikle kullanıyordu ki ortaya çıkan esere bakanlar hayran kalıyordu; adeta ______.”\nCümlenin anlamına uygun deyim hangisidir?',
        options: [
          'ağzı kulaklarına varmıştı',
          'gözlerini alamıyordu',
          'kulak ardı ediyordu',
          'burnundan soluyordu',
        ],
        correctIndex: 1,
        explanation:
          'Hayran kalıp bir şeye uzun süre bakmaya devam etmek “gözlerini alamamak” deyimiyle karşılanır.',
      },
      {
        id: 't7_t4_q2',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          'Deyimler ve atasözleri arasındaki fark düşünüldüğünde aşağıdakilerden hangisi bir ATASÖZÜDÜR ve açıklaması doğrudur?',
        options: [
          '“İnce eleyip sık dokumak” — Çok titiz davranmak (Atasözü)',
          '“İşleyen demir ışıldar.” — Çalışan kişi tembelleşmez, yeteneğini geliştirir (Atasözü)',
          '“Etekleri tutuşmak” — Çok telaşlanmak (Atasözü)',
          '“Göz boyamak” — Kandırmak (Atasözü)',
        ],
        correctIndex: 1,
        explanation:
          '“İşleyen demir ışıldar.” genel bir yargı ve öğüt bildiren atasözüdür; diğerleri anlık durum anlatan deyimlerdir.',
      },
      {
        id: 't7_t4_q3',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          '“İznik çinilerindeki laleler rüzgârla fısıldaşıp eski ustaların sabrını selamlıyordu.” cümlesinde hangi SÖZ SANATI ön plandadır?',
        options: ['Abartma', 'Kişileştirme (Teşhis)', 'Karşıtlık', 'Konuşturma'],
        correctIndex: 1,
        explanation:
          'İnsana ait “fısıldaşmak ve selamlamak” özellikleri çini üzerindeki lalelere verilerek kişileştirme yapılmıştır.',
      },
      {
        id: 't7_t4_q4',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          'Aşağıdaki dizelerin/cümlelerin hangisinde KONUŞTURMA (İNTAK) sanatı vardır?',
        options: [
          'Bulutlar gökyüzünde pamuk yığınları gibi süzülüyordu.',
          'Ney, dinleyenlere kendi ayrılık acısını derin bir nefesle fısıldadı.',
          'Küçük kara kalem kâğıda dönüp: “Sabırla yazarsan iz bırakırız.” dedi.',
          'Bir ah çeksem dağı taşı eritir, gözüm yaşı değirmeni yürütür.',
        ],
        correctIndex: 2,
        explanation:
          'Cansız bir varlık olan kalemin doğrudan konuşturulması (“Sabırla yazarsan iz bırakırız.” dedi) konuşturma (intak) sanatıdır.',
      },
      {
        id: 't7_t4_q5',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          '“Ebru teknesindeki renkler, tıpkı gökyüzünde süzülen bir kuğu gibi zarifçe dans ediyordu.” cümlesinde hangi söz sanatları birlikte kullanılmıştır?',
        options: [
          'Benzetme ve Kişileştirme',
          'Konuşturma ve Abartma',
          'Abartma ve Tezat',
          'Yalnızca Konuşturma',
        ],
        correctIndex: 0,
        explanation:
          'Renkler zarafeti yönünden “kuğu gibi” ifadesiyle benzetilmiş (teşbih), “dans etmesi” ile de kişileştirilmiştir (teşhis).',
      },
      {
        id: 't7_t4_q6',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          'Ek fiilin birinci görevi isim ve isim soylu sözcükleri yüklem yapmaktır. Aşağıdakilerin hangisinde EK FİİL bu görevde kullanılmıştır?',
        options: [
          'Usta ressam her sabah atölyeye giderdi.',
          'Bu tarihî konağın ahşap oymaları gerçekten çok zarifti.',
          'Öğrenciler sergiyi büyük bir merakla geziyormuş.',
          'Yarınki konsere erken gelirsen ön sırada oturursun.',
        ],
        correctIndex: 1,
        explanation:
          '“Zarif-ti” (zarif idi) isim soylu bir sözcüğe gelerek onu cümlenin yüklemi yapmıştır.',
      },
      {
        id: 't7_t4_q7',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          'Ek fiilin ikinci görevi basit zamanlı fiilleri BİRLEŞİK ZAMANLI (ÇEKİMLİ) yapmaktır. Buna göre hangisinde ek fiil bir fiili “şimdiki zamanın hikâyesi” biçiminde çekimlemiştir?',
        options: [
          'Sergideki minyatür eserleri ilgiyle inceliyordu.',
          'Eskiden bu mahallede çini atölyeleri açılırmış.',
          'Fırçayı temiz tutarsan renkler karışmaz.',
          'Mimar Sinan’ın eserleri yüzyıllardır ayaktadır.',
        ],
        correctIndex: 0,
        explanation:
          '“İncel-iyor-du” (inceliyor idi) → şimdiki zaman (-yor) + ek fiilin hikâyesi (-du) = şimdiki zamanın hikâyesidir.',
      },
      {
        id: 't7_t4_q8',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          '“Dedem gençliğinde saz çalmayı çok severmiş.” cümlesindeki “severmiş” fiilinin birleşik zaman adı nedir?',
        options: [
          'Şimdiki zamanın rivayeti',
          'Geniş zamanın rivayeti',
          'Gelecek zamanın hikâyesi',
          'Geniş zamanın şartı',
        ],
        correctIndex: 1,
        explanation:
          '“Sev-er-miş” = -er (geniş zaman) + imiş (ek fiilin rivayeti) = geniş zamanın rivayeti.',
      },
      {
        id: 't7_t4_q9',
        subject: 'Türkçe',
        topicName: '4. Tema: Türk Sanatı',
        prompt:
          '“Türk halı motifleri geçmişten bugüne bir kültür köprüsüdür.” cümlesindeki ek fiil eki nedir ve ne görevdedir?',
        options: [
          '-dür ek fiili (bildirme eki), isim tamlamasını yüklem yapmıştır.',
          '-dür yapım eki, yeni bir fiil türetmiştir.',
          'Cümlede ek fiil yoktur.',
          '-dür fiili birleşik zamanlı yapmıştır.',
        ],
        correctIndex: 0,
        explanation:
          '“-dır/-dir/-dur/-dür” ek fiilin geniş zamanı (bildirme eki) olarak “kültür köprüsü” isim tamlamasını yüklem yapmıştır.',
      },
    ],
  },

  // =========================================================================
  // 5. TEMA: OKUMA KÜLTÜRÜ
  // =========================================================================
  {
    id: 'test-7-tur-tema-5',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 5,
    themeLabel: '5. Tema · Okuma Kültürü',
    title: '5. Tema: Okuma Kültürü — Metin Türleri, Anlatım & Zarflar',
    description:
      'Metin türleri (hikâye, masal, fabl, roman), anlatım biçimleri ve düşünceyi geliştirme yolları ile zarflar (durum, zaman, miktar, yer-yön, soru).',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t5_q1',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          'Kahramanları genellikle hayvanlar veya bitkiler arasından seçilen, sonunda mutlaka bir öğüt ve ders verme amacı taşıyan manzum veya düz yazı metin türü hangisidir?',
        options: ['Roman', 'Fabl', 'Biyografi', 'Söyleşi'],
        correctIndex: 1,
        explanation:
          'Hayvan/bitkilerin konuşturularak insanlara ahlaki bir ders verildiği öğretici olay yazısı fabldır.',
      },
      {
        id: 't7_t5_q2',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          'Masal ile hikâye/roman karşılaştırıldığında aşağıdaki özelliklerden hangisi yalnızca MASAL türüne özgüdür?',
        options: [
          'Kişi, yer ve zaman unsurlarının bulunması',
          'Yer ve zamanın belirsiz olması, olağanüstü varlıkların (dev, peri vb.) yer alması ve tekerlemeyle başlaması',
          'Bir olay örgüsü etrafında şekillenmesi',
          'Serim, düğüm ve çözüm bölümlerinden oluşması',
        ],
        correctIndex: 1,
        explanation:
          'Masallar “Bir varmış bir yokmuş” gibi tekerlemelerle başlar, belirsiz yer/zamanda ve olağanüstü olaylarla geçer.',
      },
      {
        id: 't7_t5_q3',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          '“Kitaplık, insanlığın hafızasıdır. Örneğin ilk matbaanın icadından günümüze milyonlarca eser bu sayede korunmuştur. Prof. Dr. İlber Ortaylı’nın dediği gibi: ‘Bir ülkenin geleceği okuyan gençlerin omuzlarında yükselir.’”\nBu parçada hangi DÜŞÜNCEYİ GELİŞTİRME YOLLARI kullanılmıştır?',
        options: [
          'Tanımlama – Örneklendirme – Tanık Gösterme',
          'Benzetme – Sayısal Verilerden Yararlanma',
          'Karşılaştırma – Kişileştirme',
          'Öyküleme – Betimleme',
        ],
        correctIndex: 0,
        explanation:
          '“Kitaplık, insanlığın hafızasıdır.” (Tanımlama), “Örneğin ilk matbaanın...” (Örneklendirme), Prof. Dr. İlber Ortaylı sözünün tırnak içinde aktarılması (Tanık gösterme).',
      },
      {
        id: 't7_t5_q4',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          '“Bazı kişiler yalnızca sesli kitapların gerçek okuma sayılmadığını savunur; oysa sesli kitaplar da dinleyicinin hayal dünyasını geliştirir ve bilgi birikimini artırır.”\nBu parçada kullanılan ANLATIM BİÇİMİ hangisidir?',
        options: ['Öyküleme', 'Betimleme', 'Tartışma', 'Tanımlama'],
        correctIndex: 2,
        explanation:
          'Karşı bir görüşü çürütüp kendi fikrini savunduğu ve “oysa” ifadesiyle okuyucuyu ikna etmeye çalıştığı için tartışmacı anlatım kullanılmıştır.',
      },
      {
        id: 't7_t5_q5',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          'Durum zarfları fiile sorulan “Nasıl?” sorusuna yanıt verir. Aşağıdakilerin hangisinde DURUM ZARFI vardır?',
        options: [
          'Yeni romanı akşamüstü bitirdi.',
          'Okul kütüphanesinde en çok tarih kitapları ilgi görüyor.',
          'Öğrenciler sunumdan önce metni sessizce okudu.',
          'Kardeşim soğuk havadan dolayı içeri girdi.',
        ],
        correctIndex: 2,
        explanation:
          '“Nasıl okudu?” → “sessizce” durum zarfıdır. “Akşamüstü” zaman, “en çok” miktar, “içeri” yer-yön zarfıdır.',
      },
      {
        id: 't7_t5_q6',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          'Yer-yön zarfları (içeri, dışarı, ileri, geri, aşağı, yukarı) çekim eki ALMADAN fiili etkiler. Buna göre hangisinde YER-YÖN ZARFI vardır?',
        options: [
          'Kitapları masadan alıp içeriye taşıdı.',
          'Okuma saatine geç kalınca hızla dışarı çıktı.',
          'Yukarıdaki rafta eski dergiler duruyor.',
          'Aşağıdan gelen seslere kulak verdi.',
        ],
        correctIndex: 1,
        explanation:
          '“Dışarı çıktı” ifadesinde “dışarı” sözcüğü hiç ek almadan fiili yön bakımından etkilediği için yer-yön zarfıdır. “İçeriye, aşağıdan” isimleşmiş; “yukarıdaki” sıfat olmuştur.',
      },
      {
        id: 't7_t5_q7',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          '“Bu ay kütüphaneden oldukça kalın bir kitap ödünç aldım ve onu her gece düzenli olarak okudum.” cümlesinde “oldukça” ve “her gece” sözcüklerinin zarf türleri sırasıyla nedir?',
        options: [
          'Durum zarfı – Yer-yön zarfı',
          'Miktar (Azlık-Çokluk) zarfı – Zaman zarfı',
          'Soru zarfı – Durum zarfı',
          'Zaman zarfı – Miktar zarfı',
        ],
        correctIndex: 1,
        explanation:
          '“Oldukça” sıfatın (kalın) derecesini belirttiği için miktar zarfı, “her gece” okuma eyleminin zamanını bildirdiği için zaman zarfıdır.',
      },
      {
        id: 't7_t5_q8',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          'Aşağıdaki cümlelerin hangisinde soru anlamı bir SORU ZARFI ile sağlanmıştır?',
        options: [
          'Kütüphaneden hangi kitabı seçtin?',
          'Bu ayki okuma etkinliğine kim katılacak?',
          'Yazar bu romanı yazmaya ne zaman karar vermiş?',
          'Masadaki kalemlerden hangisi senin?',
        ],
        correctIndex: 2,
        explanation:
          '“Ne zaman” soru ifadesi fiilin zamanını sorduğu için soru zarfıdır. “Hangi kitap” sıfat, “kim / hangisi” soru zamiridir.',
      },
      {
        id: 't7_t5_q9',
        subject: 'Türkçe',
        topicName: '5. Tema: Okuma Kültürü',
        prompt:
          '“Yazarın gözlemlerini sade bir dille aktardığı bu kitap, okuru sayfa sayfa içine çekiyor.” cümlesinde fiili durum yönünden etkileyen zarf aşağıdakilerden hangisidir?',
        options: ['yazarın', 'sade bir dille', 'sayfa sayfa', 'bu kitap'],
        correctIndex: 2,
        explanation:
          '“Nasıl içine çekiyor?” sorusunun yanıtı olan “sayfa sayfa” ikilemesi yüklemi etkileyen durum zarfıdır.',
      },
    ],
  },

  // =========================================================================
  // 6. TEMA: HAK VE SORUMLULUKLAR
  // =========================================================================
  {
    id: 'test-7-tur-tema-6',
    grade: '7. Sınıf',
    subject: 'Türkçe',
    orderNumber: 6,
    themeLabel: '6. Tema · Hak ve Sorumluluklar',
    title: '6. Tema: Hak ve Sorumluluklar — Örtülü Anlam, Yazım & Anlatım Bozukluğu',
    description:
      'Örtülü anlam ve cümle yorumlama, yazım kuralları ve noktalama işaretleri ile anlama dayalı anlatım bozuklukları.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 't7_t6_q1',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          '“Kardeşim artık çevre temizliği ve geri dönüşüm konusunda daha duyarlı davranıyor.” cümlesinden çıkarılabilecek ÖRTÜLÜ ANLAM aşağıdakilerden hangisidir?',
        options: [
          'Kardeşim geri dönüşüm kutularını kendi boyamıştır.',
          'Kardeşim daha önce çevre konusunda şimdiki kadar duyarlı değildi.',
          'Okulda geri dönüşüm kulübü kapatılmıştır.',
          'Çevre kirliliği yalnızca büyük şehirlerde görülür.',
        ],
        correctIndex: 1,
        explanation:
          '“Artık” ve “daha duyarlı” ifadeleri geçmişte durumun böyle olmadığını (daha az duyarlı olduğunu) örtülü biçimde anlatır.',
      },
      {
        id: 't7_t6_q2',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          '“Sivil toplum kuruluşları bu yıl da çocuklar için farkındalık atölyeleri düzenledi.” cümlesinden kesin olarak hangi sonuca ulaşılır?',
        options: [
          'Atölyelere yalnızca 7. sınıf öğrencileri katılmıştır.',
          'Sivil toplum kuruluşları önceki yıllarda da benzer atölyeler düzenlemiştir.',
          'Bu atölyeler gelecek yıl yapılmayacaktır.',
          'Çocuklar tüm haklarını yalnız bu atölyede öğrenir.',
        ],
        correctIndex: 1,
        explanation:
          '“Bu yıl da” ifadesindeki “da” bağlacı atölyelerin daha önceki yıllarda da düzenlendiği örtülü anlamını taşır.',
      },
      {
        id: 't7_t6_q3',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde “de / da” veya “ki” nin yazımıyla ilgili bir YAZIM YANLIŞI vardır?',
        options: [
          'Kurallara uyulmadığında toplum düzeni de bozulur.',
          'Senin ödevlerin bittiyse benimki de az sonra biter.',
          'Biliyorum ki sorumluluk alan her öğrenci başarılı olur.',
          'Sınıfımız da ki öğrenci meclisi seçimle belirlendi.',
        ],
        correctIndex: 3,
        explanation:
          '“Sınıfımızdaki” sözcüğünde “-da” bulunma hâl eki ve “-ki” sıfat yapan ek sözcüğe bitişik yazılmalıdır (“Sınıfımızdaki”).',
      },
      {
        id: 't7_t6_q4',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde NOKTALAMA İŞARETLERİ doğru ve yerli yerinde kullanılmıştır?',
        options: [
          'Okul temsilcisi şunları söyledi, “Herkesin düşüncesine saygı duymalıyız.”',
          'Haklarımızı bilmeliyiz; sorumluluklarımızı ise asla unutmamalıyız.',
          'Sen de mi yarınki kulüp toplantısına katılacak sın?',
          'Çantamda kitaplar, defterler, kalemler, var.',
        ],
        correctIndex: 1,
        explanation:
          'İki bağımsız cümleyi bağlamak ve özneden/anlamdan kaynaklı karışıklığı önlemek için noktalı virgül (;) doğru kullanılmıştır. A’da iki nokta (:), C’de soru eki bitişik yazılmamalı (“katılacak mısın?”), D’de “var”dan önce virgül konmaz.',
      },
      {
        id: 't7_t6_q5',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde YAZIM KURALLARINA uyulmuştur?',
        options: [
          '29 ekim 1923 tarihinde Cumhuriyet ilan edildi.',
          'Öğrenciler ağır ağır merdivenlerden inerek sıraya geçti.',
          'Herkes bir şeylerin değişmesini bekliyor ama hiç kimse harekete geçmiyor muş.',
          'TÜBİTAK’ın düzenlediği yarışmaya bir çok okul katıldı.',
        ],
        correctIndex: 1,
        explanation:
          '“ağır ağır” ikilemesi ayrı ve “bir şey” doğru biçimde yazılmıştır. A’da “Ekim” büyük, C’de “geçmiyor muymuş” ayrı+bitişik, D’de “birçok” bitişik yazılmalıydı.',
      },
      {
        id: 't7_t6_q6',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde GEREKSİZ SÖZCÜK KULLANIMINDAN kaynaklanan bir anlatım bozukluğu vardır?',
        options: [
          'Kütüphaneden ödünç aldığı kitabı zamanında geri iade etti.',
          'Haklarını savunurken başkalarının özgürlüğüne saygı göstermelisin.',
          'Okul meclisi kararları panoda tüm öğrencilere duyuruldu.',
          'Her birey temiz bir çevrede yaşama hakkına sahiptir.',
        ],
        correctIndex: 0,
        explanation:
          '“İade etmek” zaten “geri vermek” anlamına geldiği için “geri iade etti” ifadesinde “geri” sözcüğü gereksizdir.',
      },
      {
        id: 't7_t6_q7',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          '“Başkan seçilen aday, kesinlikle bu görevi başarıyla yürütebilir.” cümlesindeki anlatım bozukluğunun nedeni nedir?',
        options: [
          'Sözcüğün yanlış yerde kullanılması',
          'Anlamca birbiriyle çelişen sözcüklerin birlikte kullanılması',
          'Deyimin yanlış anlamda kullanılması',
          'Özne-yüklem uyumsuzluğu',
        ],
        correctIndex: 1,
        explanation:
          '“Kesinlikle” (kesinlik) ve “-ebilir / yürütebilir” (olasılık) anlamca birbiriyle çeliştiğinden anlatım bozukluğu oluşmuştur.',
      },
      {
        id: 't7_t6_q8',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde SÖZCÜĞÜN YANLIŞ ANLAMDA KULLANIMINDAN doğan bir anlatım bozukluğu vardır?',
        options: [
          'Yaptığı hatalar yüzünden yarışmadan elendi.',
          'Market ürünlerinin fiyatları son dönemde oldukça pahalılaştı.',
          'Sınıf kurallarını hep birlikte oylayarak belirledik.',
          'Gönüllü öğrenciler fidan dikim etkinliğine katıldı.',
        ],
        correctIndex: 1,
        explanation:
          'Ürün “pahalı” olur; “fiyat” ise pahalı değil “yüksek” olur (“Fiyatlar oldukça yükseldi” denmelidir).',
      },
      {
        id: 't7_t6_q9',
        subject: 'Türkçe',
        topicName: '6. Tema: Hak ve Sorumluluklar',
        prompt:
          'Aşağıdaki cümlelerin hangisinde SÖZCÜĞÜN YANLIŞ YERDE KULLANIMINDAN kaynaklı anlatım bozukluğu vardır?',
        options: [
          'Balkondan sarkan çocuklar aşağıya bakıyordu.',
          'Çok sınıfımızda çalışan öğrenciler ödül aldı.',
          'Görevli, kütüphanedeki sessizliği bozanları nazikçe uyardı.',
          'Her insan eşit haklara sahip olmalıdır.',
        ],
        correctIndex: 1,
        explanation:
          '“Çok” zarfı “sınıf”ı değil “çalışan” sözcüğünü nitelemelidir: “Sınıfımızda çok çalışan öğrenciler ödül aldı.”',
      },
    ],
  },
];
