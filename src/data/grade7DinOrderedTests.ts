import type { MaarifTest } from './maarifTestsRegistry';

/**
 * 7. Sınıf Din Kültürü ve Ahlak Bilgisi — Türkiye Yüzyılı Maarif Modeli (TYMM 2026-2027)
 * 5 Ünite Sırasına Birebir Uyumlu Konu Testleri
 * Sıra:
 *  1. Ünite: Melek ve Ahiret İnancı
 *  2. Ünite: Hac ve Kurban
 *  3. Ünite: Ahlaki Tutum ve Davranışlar
 *  4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed
 *  5. Ünite: İslam Düşüncesinde Yorumlar
 */
export const GRADE7_DIN_ORDERED_TESTS: MaarifTest[] = [
  // =========================================================================
  // 1. ÜNİTE: MELEK VE AHİRET İNANCI
  // =========================================================================
  {
    id: 'test-7-din-unite-1',
    grade: '7. Sınıf',
    subject: 'Din Kültürü ve A.B.',
    orderNumber: 1,
    themeLabel: '1. Ünite · Melek ve Ahiret İnancı',
    title: '1. Ünite: Melek ve Ahiret İnancı',
    description:
      'Görülen ve görülemeyen varlıklar, melekler, dünya ve ahiret hayatının aşamaları, ahiret inancının davranışlara etkisi, Hz. İsa (a.s.) ve Nâs Suresi.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'd7_u1_q1',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Duyu organlarımızla doğrudan algılayamadığımız ancak Kur’an ve sahih sünnetle varlıklarından haberdar olduğumuz gayb âlemine ait varlıklara ilişkin aşağıdaki bilgilerden hangisi DOĞRUDUR?',
        options: [
          'Melekler ateşten, cinler ise nurdan yaratılmıştır.',
          'Melekler nurdan yaratılmış olup iradeleri yoktur ve Allah’ın emirlerine asla karşı gelmezler.',
          'Cinler duyu organlarımızla her zaman çıplak gözle görülür.',
          'Şeytan nurdan yaratılmış günahsız bir melektir.',
        ],
        correctIndex: 1,
        explanation:
          'Melekler nurdan yaratılmış, yemeyen, içmeyen, cinsiyetleri olmayan ve yalnızca Allah’ın emrettiği görevleri yerine getiren varlıklardır.',
      },
      {
        id: 'd7_u1_q2',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Dört büyük melek ve görevleriyle ilgili aşağıdaki eşleştirmelerden hangisi YANLIŞTIR?',
        options: [
          'Cebrail (a.s.) — Peygamberlere Allah’tan vahiy getirmek',
          'Mikail (a.s.) — Tabiat olaylarını ve rızıkları yönetmek',
          'İsrafil (a.s.) — Eceli gelen insanların ruhunu almak',
          'Azrail (a.s.) — Ömrü sona eren varlıkların ruhunu almak',
        ],
        correctIndex: 2,
        explanation:
          'İsrafil (a.s.) kıyametin kopması ve yeniden diriliş için Sûr’a üflemekle görevlidir; ruhu almakla görevli melek Azrail’dir (a.s.).',
      },
      {
        id: 'd7_u1_q3',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'İnsanın sağında ve solunda bulunarak yaptığı iyilik ve kötülükleri kaydeden yazıcı meleklere ne ad verilir?',
        options: ['Münker ve Nekir', 'Kiramen Kâtibin', 'Hafaza Melekleri', 'Rıdvan'],
        correctIndex: 1,
        explanation:
          'Kiramen Kâtibin melekleri insanın tüm söz ve davranışlarını amel defterine yazar; Münker ve Nekir kabirde sorgu, Hafaza melekleri ise koruma görevi yapar.',
      },
      {
        id: 'd7_u1_q4',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Dünya ve ahiret hayatı arasındaki ilişkiyi en doğru özetleyen ifade aşağıdakilerden hangisidir?',
        options: [
          'Dünya hayatı tamamen önemsiz olduğu için çalışmaya gerek yoktur.',
          'Dünya hayatı ahiretin tarlasıdır; insan dünyada yaptığı iyilik ve sorumlulukların karşılığını ahirette alır.',
          'Ahiret yalnızca bu dünyada geçici bir mutluluk yaşamaktır.',
          'Dünyadaki davranışların ahiret hayatına hiçbir etkisi yoktur.',
        ],
        correctIndex: 1,
        explanation:
          'İslam’a göre dünya hayatı geçici bir imtihan alanı, ahiret ise sonsuz karşılık yurdudur; bu yüzden dünya ahiret için bir hazırlık yeridir.',
      },
      {
        id: 'd7_u1_q5',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Ahiret hayatının aşamalarından “insanların kabirlerinden tekrar diriltilmesi” ve “büyük bir alanda toplanıp hesap vermesi” sırasıyla hangi kavramlarla ifade edilir?',
        options: [
          'Berzah – Mizan',
          'Ba’s – Haşir (Mahşer)',
          'Kıyamet – Berzah',
          'Mizan – Kıyamet',
        ],
        correctIndex: 1,
        explanation:
          'Ölümden kıyamete kadarki ara döneme Berzah, yeniden dirilişe Ba’s, dirilenlerin toplanmasına Haşir, amellerin tartıldığı adalet terazisine ise Mizan denir.',
      },
      {
        id: 'd7_u1_q6',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Yolda düşürülmüş bir çantayı bulan Selim, etrafta kimse olmamasına rağmen “Her yaptığımı gören Allah var ve ahirette bunun hesabı sorulacak” diyerek çantayı sahibine ulaştırmıştır. Selim’in bu davranışı ahiret inancının insana kazandırdığı hangi özellikle ilgilidir?',
        options: [
          'Dünya işlerinden tamamen uzaklaşmasıyla',
          'İç denetim, sorumluluk bilinci ve dürüst davranma iradesiyle',
          'Sadece insanların övgüsünü beklemesiyle',
          'Ölüm korkusuna kapılmasıyla',
        ],
        correctIndex: 1,
        explanation:
          'Ahiret inancı insana kimse görmese bile vicdanlı, adaletli, sabırlı ve sorumlu davranma bilinci kazandırır.',
      },
      {
        id: 'd7_u1_q7',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          '“Bir Peygamber Tanıyorum: Hz. İsa (a.s.)” konusunda aşağıdaki bilgilerden hangisi Kur’an-ı Kerim’e göre YANLIŞTIR?',
        options: [
          'Annesi Hz. Meryem’dir ve Allah’ın bir mucizesi olarak babasız dünyaya gelmiştir.',
          'Kendisine dört büyük ilahi kitaptan biri olan İncil verilmiştir.',
          'Allah’ın izniyle hastaları iyileştirme ve ölüleri diriltme gibi mucizeler göstermiştir.',
          'İsrailoğullarına değil yalnızca Arap yarımadasındaki kabilelere gönderilmiştir.',
        ],
        correctIndex: 3,
        explanation:
          'Hz. İsa (a.s.) İsrailoğullarına gönderilen ulü’l-azm peygamberlerden biridir; beşikteyken konuşması ve İncil’i tebliğ etmesiyle tanınır.',
      },
      {
        id: 'd7_u1_q8',
        subject: 'Din Kültürü ve A.B.',
        topicName: '1. Ünite: Melek ve Ahiret İnancı',
        prompt:
          'Kur’an-ı Kerim’in son suresi olan Nâs Suresi’nde insanlara temel olarak ne öğütlenmektedir?',
        options: [
          'Hac ibadetinin farzları anlatılmaktadır.',
          'İnsanların ve cinlerin kalplere verdiği gizli vesvese ve kötülüklerden insanların Rabbine (Allah’a) sığınmak gerektiği',
          'Kurban kesmenin kuralları açıklanmaktadır.',
          'Dünyadaki ticaret kuralları sıralanmaktadır.',
        ],
        correctIndex: 1,
        explanation:
          'Nâs Suresi, insanı içten ve dıştan etkileyen sinsi vesveselere karşı yalnızca insanların Rabbi, hükümdarı ve ilahı olan Allah’a sığınılması gerektiğini öğretir.',
      },
    ],
  },

  // =========================================================================
  // 2. ÜNİTE: HAC VE KURBAN
  // =========================================================================
  {
    id: 'test-7-din-unite-2',
    grade: '7. Sınıf',
    subject: 'Din Kültürü ve A.B.',
    orderNumber: 2,
    themeLabel: '2. Ünite · Hac ve Kurban',
    title: '2. Ünite: Hac ve Kurban',
    description:
      'İslam’da hac ibadeti ve önemi, haccın yapılışı, umre ve önemi, kurban ibadeti, Hz. İsmail (a.s.) ve En’âm Suresi 162. ayet.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'd7_u2_q1',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'İslam’ın beş şartından biri olan hac ibadetinin farz olması için bir Müslümanda aşağıdaki şartlardan hangisi ARANMAZ?',
        options: [
          'Akıllı ve ergenlik çağına ulaşmış olmak',
          'Yolculuğa ve ibadete gücü yetecek sağlık ve maddi imkâna sahip olmak',
          'Yol güvenliğinin bulunması',
          'Hacca daha önce en az beş kez gitmiş olmak',
        ],
        correctIndex: 3,
        explanation:
          'Hac; akıllı, ergen, özgür, maddi ve bedensel gücü yerinde olup yol güvenliği bulunan Müslümanlara ömürde bir kez farzdır.',
      },
      {
        id: 'd7_u2_q2',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'Haccın üç farzı aşağıdaki seçeneklerin hangisinde eksiksiz ve doğru olarak verilmiştir?',
        options: [
          'İhrama girmek – Safa ile Merve arasında sa’y yapmak – Şeytan taşlamak',
          'İhrama girmek – Arafat’ta vakfe yapmak – Kâbe’yi tavaf etmek',
          'Müzdelife’de vakfe – Kurban kesmek – Saç tıraşı olmak',
          'Kâbe’yi tavaf etmek – Zemzem içmek – Umre yapmak',
        ],
        correctIndex: 1,
        explanation:
          'Haccın farzları üçtür: 1) İhrama girmek, 2) Arefe günü Arafat’ta vakfe yapmak, 3) Kâbe’yi ziyaret tavafı yapmaktır.',
      },
      {
        id: 'd7_u2_q3',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'Hac ibadeti sırasında Safa ve Merve tepeleri arasında 4 gidiş 3 dönüş olmak üzere toplam 7 kez yürümeye ne ad verilir?',
        options: ['Tavaf', 'Vakfe', 'Sa’y', 'Mikat'],
        correctIndex: 2,
        explanation:
          'Kâbe etrafında 7 kez dönmeye Tavaf (her dönüşe şavt), Safa ile Merve arasında 7 kez gidip gelmeye Sa’y denir. Mikat ise ihrama girilen sınırdır.',
      },
      {
        id: 'd7_u2_q4',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'Hac ile Umre ibadeti arasındaki temel farklardan biri aşağıdakilerden hangisidir?',
        options: [
          'Umre farzdır, hac ise sünnettir.',
          'Hac belirli günlerde (Zilhicce ayı) yapılır ve Arafat vakfesi vardır; umre yılın her zamanı yapılabilir ve vakfe yoktur.',
          'Umrede ihrama girilmez ve Kâbe tavaf edilmez.',
          'Umre yalnızca Ramazan ayının son günü yapılır.',
        ],
        correctIndex: 1,
        explanation:
          'Hac farzdır ve belirli hac mevsiminde Arafat vakfesiyle yapılır; Umre ise sünnettir, hac günleri dışında her zaman yapılabilir ve vakfe ile şeytan taşlama içermez.',
      },
      {
        id: 'd7_u2_q5',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'Kurban ibadeti ve çeşitleriyle ilgili aşağıdaki bilgilerden hangisi DOĞRUDUR?',
        options: [
          'Yeni doğan çocuk için Allah’a şükür amacıyla kesilen kurbana “Akika kurbanı” denir.',
          'Kurban etinin tamamının evdeki derin dondurucuda saklanması sünnettir.',
          'Adak kurbanının etini kesen kişinin ailesi de dilediği gibi yiyebilir.',
          'Kurban ibadeti yalnızca bireysel beslenme ihtiyacını karşılamak içindir.',
        ],
        correctIndex: 0,
        explanation:
          'Yeni doğan bebek için şükür niyetiyle kesilen kurban Akika kurbanıdır. Kurban eti üçe bölünerek yoksullara, komşulara/misafirlere ve aileye paylaştırılır (adak kurbanından adak sahibi ve bakmakla yükümlü oldukları yemez).',
      },
      {
        id: 'd7_u2_q6',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          '“Bir Peygamber Tanıyorum: Hz. İsmail (a.s.)” hakkında aşağıdaki ifadelerden hangisi YANLIŞTIR?',
        options: [
          'Hz. İbrahim’in (a.s.) oğludur.',
          'Babası Hz. İbrahim ile birlikte Kâbe’nin duvarlarını yükselterek inşa etmiştir.',
          'Annesi Hz. Hacer ile Mekke vadisinde sabır ve tevekkül örneği göstermiş, Zemzem suyunun çıkışına tanıklık etmiştir.',
          'Hac ve kurban ibadetleriyle hiçbir ilgisi bulunmamaktadır.',
        ],
        correctIndex: 3,
        explanation:
          'Hz. İsmail (a.s.), babası Hz. İbrahim ile Kâbe’yi inşa etmesi, annesi Hz. Hacer’in Safa-Merve arayışı (Sa’y) ve teslimiyetiyle hac ve kurban ibadetlerinin tarihsel kökeninde yer alır.',
      },
      {
        id: 'd7_u2_q7',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          '“De ki: Şüphesiz benim namazım da, diğer ibadetlerim (kurbanım) de, yaşamam da, ölümüm de âlemlerin Rabbi Allah içindir.” (En’âm Suresi, 162. ayet)\nBu ayet bize temel olarak neyi öğretmektedir?',
        options: [
          'İbadetlerin ve tüm yaşamın yalnızca Allah’ın rızasını gözeterek, ihlas ve samimiyetle yapılması gerektiğini',
          'Yalnızca namaz kılıp diğer ibadetleri terk etmemiz gerektiğini',
          'İbadetlerin başkalarının beğenisini kazanmak için yapıldığını',
          'Kurban ibadetinin sadece tarihî bir gelenek olduğunu',
        ],
        correctIndex: 0,
        explanation:
          'En’âm Suresi 162. ayet, müminin ibadetlerinin (namaz, kurban/nüsuk) ve bütün hayatının yalnızca âlemlerin Rabbi olan Allah’a adanması gerektiğini vurgular.',
      },
      {
        id: 'd7_u2_q8',
        subject: 'Din Kültürü ve A.B.',
        topicName: '2. Ünite: Hac ve Kurban',
        prompt:
          'İhrama girmiş olan tüm hacıların makam, zenginlik veya ırk farkı gözetmeksizin aynı sade beyaz giysiyi giymeleri hangi değerin en güçlü sembolüdür?',
        options: [
          'Sınıfsal üstünlüğün',
          'Allah katında tüm insanların eşitliği ve kardeşliğinin',
          'Ticari rekabetin',
          'Bireysel gösterişin',
        ],
        correctIndex: 1,
        explanation:
          'İhram elbisesi, dünyevi statü ve ayrılıkları ortadan kaldırarak ümmet bilinci ve eşitlik duygusunu pekiştirir.',
      },
    ],
  },

  // =========================================================================
  // 3. ÜNİTE: AHLAKİ TUTUM VE DAVRANIŞLAR
  // =========================================================================
  {
    id: 'test-7-din-unite-3',
    grade: '7. Sınıf',
    subject: 'Din Kültürü ve A.B.',
    orderNumber: 3,
    themeLabel: '3. Ünite · Ahlaki Tutum ve Davranışlar',
    title: '3. Ünite: Ahlaki Tutum ve Davranışlar',
    description:
      'İslam’da güzel ahlak, İslam’ın övdüğü ahlaki tutum ve davranışlar (adalet, dürüstlük, sabır, özdenetim, yardımseverlik), Hz. Salih (a.s.) ve Felak Suresi.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'd7_u3_q1',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'Hz. Muhammed’in (s.a.v.) “Ben ancak güzel ahlakı tamamlamak için gönderildim” hadisi İslam dini ile ahlak arasındaki ilişki hakkında neyi ortaya koyar?',
        options: [
          'Güzel ahlakın İslam’ın gönderiliş gayesinin merkezinde yer aldığını',
          'Ahlaki kuralların ibadetlerden tamamen bağımsız olduğunu',
          'Yalnızca sözlü nezaketin yeterli olduğunu',
          'İmanın davranışlara yansımasına gerek olmadığını',
        ],
        correctIndex: 0,
        explanation:
          'İslam’da inanç ve ibadetlerin olgun meyvesi güzel ahlaktır; Peygamberimiz de güzel ahlakı tamamlamak için gönderildiğini belirtmiştir.',
      },
      {
        id: 'd7_u3_q2',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'Hak sahibine hakkını eksiksiz vermek, insanlar arasında taraf tutmadan hüküm vermek ve her şeyi yerli yerine koymak hangi ahlaki kavramla tanımlanır?',
        options: ['Sabır', 'Adalet', 'İsraf', 'Kibir'],
        correctIndex: 1,
        explanation:
          'Adalet, hakkı gözetmek, herkese hak ettiğini vermek ve doğruluktan ayrılmadan hükmetmektir.',
      },
      {
        id: 'd7_u3_q3',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'Bir öğrencinin sınavda zorlansa bile kopya çekmemesi, verdiği sözü tutması ve hatasını gizlemeden kabul etmesi hangi ahlaki tutumun doğrudan örneğidir?',
        options: ['Dürüstlük (Sıdk)', 'Savurganlık', 'Ön yargı', 'Gösteriş'],
        correctIndex: 0,
        explanation:
          'Dürüstlük; sözde, özde ve davranışta doğru olmak, hileden ve yalandan uzak durmaktır.',
      },
      {
        id: 'd7_u3_q4',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'İslam’da “sabır” kavramının doğru tanımı aşağıdakilerden hangisidir?',
        options: [
          'Zorluklar karşısında hiçbir çaba göstermeden pes etmek',
          'Başarı için azimle çalışırken karşılaşılan zorluklara metanetle göğüs germek ve öfkeye yenilmemek',
          'Haksızlıklara karşı tamamen sessiz kalmak',
          'Sadece tembellik ederek zaman geçirmek',
        ],
        correctIndex: 1,
        explanation:
          'Sabır pasif bir bekleyiş değil; zorluklara direnme, ibadetlerde ve iyilikte sebat etme, öfke anında kendini kontrol edebilme erdemidir.',
      },
      {
        id: 'd7_u3_q5',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          '“Komşusu açken tok yatan bizden değildir” hadisi İslam’ın övdüğü aşağıdaki ahlaki davranışlardan hangisini teşvik etmektedir?',
        options: [
          'Yardımseverlik ve paylaşma',
          'Yalnızca kendi çıkarını düşünme',
          'Rekabet ve kıskançlık',
          'İsraf ve gösteriş',
        ],
        correctIndex: 0,
        explanation:
          'Hadis-i şerif çevremizdeki ihtiyaç sahiplerini gözetmeyi, komşuluk hakkını ve yardımseverliği öğütler.',
      },
      {
        id: 'd7_u3_q6',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'Semûd kavmine gönderilen, kavminin istediği mucize olarak kayanın içinden çıkan deveyi onlara emanet edip su sırasını paylaşmalarını öğütleyen peygamber kimdir?',
        options: ['Hz. Salih (a.s.)', 'Hz. Musa (a.s.)', 'Hz. Yusuf (a.s.)', 'Hz. Süleyman (a.s.)'],
        correctIndex: 0,
        explanation:
          'Hz. Salih (a.s.), Semûd kavmine gönderilmiş ve mucize olarak verilen deveye zarar vermemeleri konusunda kavmini uyarmıştır.',
      },
      {
        id: 'd7_u3_q7',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          'Felak Suresi’nde müminlere aşağıdakilerden hangilerinin şerrinden (kötülüğünden) Allah’a sığınmaları öğütlenmektedir?',
        options: [
          'Yalnızca fırtına ve yağmurdan',
          'Yaratılmışların şerrinden, karanlık çöktüğünde gecenin şerrinden, düğümlere üfleyenlerin ve kıskandığı zaman hasetçinin şerrinden',
          'Sadece deniz yolculuğundan',
          'İbadetleri yerine getirmekten',
        ],
        correctIndex: 1,
        explanation:
          'Felak Suresi; sabahın Rabbi olan Allah’a, yaratılanların, karanlık gecenin, büyücülerin ve haset edenlerin kötülüklerinden sığınmayı öğretir.',
      },
      {
        id: 'd7_u3_q8',
        subject: 'Din Kültürü ve A.B.',
        topicName: '3. Ünite: Ahlaki Tutum ve Davranışlar',
        prompt:
          '“Haset” (kıskançlık) duygusu ile “Gıpta” (imrenme) arasındaki fark nedir?',
        options: [
          'İkisi de aynı olumsuz duygudur.',
          'Haset başkasındaki nimetin yok olmasını istemektir (kötüdür); gıpta ise başkasındaki güzelliğin kendisinde de olmasını temenni etmektir.',
          'Gıpta başkasına zarar vermektir, haset ise sevinmektir.',
          'Felak Suresi gıpta etmeyi yasaklamıştır.',
        ],
        correctIndex: 1,
        explanation:
          'Felak Suresi’nde şerrinden sığınılan haset, başkasının sahip olduğu nimetin elinden gitmesini istemek gibi zararlı bir duygudur; gıpta ise zarar dilemeden iyiliğe özenmektir.',
      },
    ],
  },

  // =========================================================================
  // 4. ÜNİTE: ALLAH'IN KULU VE ELÇİSİ: HZ. MUHAMMED
  // =========================================================================
  {
    id: 'test-7-din-unite-4',
    grade: '7. Sınıf',
    subject: 'Din Kültürü ve A.B.',
    orderNumber: 4,
    themeLabel: '4. Ünite · Allah’ın Kulu ve Elçisi: Hz. Muhammed',
    title: '4. Ünite: Allah’ın Kulu ve Elçisi: Hz. Muhammed',
    description:
      'Allah’ın kulu olarak Hz. Muhammed, Allah’ın elçisi olarak Hz. Muhammed ve Kâfirûn Suresi ve anlamı.',
    estimatedMinutes: 10,
    questions: [
      {
        id: 'd7_u4_q1',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          '“De ki: Ben de ancak sizin gibi bir insanım. Fakat bana ilâhınızın yalnızca bir tek ilâh olduğu vahyolunuyor.” (Kehf Suresi, 110. ayet)\nBu ayetten Hz. Muhammed (s.a.v.) ile ilgili hangi iki temel sonuç çıkarılır?',
        options: [
          'İnsanüstü doğaya sahip olduğu ve hiç yorulmadığı',
          'Diğer insanlar gibi beşer (Allah’ın kulu) olduğu, ayrıcı özelliğinin ise vahiy alan elçi olması',
          'Sadece Mekke halkına gönderildiği',
          'Gelecekteki tüm gayb olaylarını kendi başına bildiği',
        ],
        correctIndex: 1,
        explanation:
          'Kelime-i Şehadet’te “abdühû ve resûlüh” (O’nun kulu ve elçisi) ifadesiyle Peygamberimizin önce Allah’ın bir kulu (insan), ardından da vahiy alan elçisi olduğu vurgulanır.',
      },
      {
        id: 'd7_u4_q2',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Aşağıdaki olaylardan hangisi Hz. Muhammed’in (s.a.v.) “Allah’ın kulu (insani yönü)” olmasıyla doğrudan ilgilidir?',
        options: [
          'Kur’an-ı Kerim ayetlerini vahiy yoluyla alması',
          'Oğlu İbrahim vefat ettiğinde üzülüp ağlaması, geçimini sağlamak için çalışması ve hastalanması',
          'Son peygamber (Hâtemü’l-Enbiyâ) olması',
          'Allah’ın emirlerini insanlara tebliğ etmesi',
        ],
        correctIndex: 1,
        explanation:
          'Sevinmek, üzülmek, çalışmak, aile kurmak ve hastalanmak Peygamberimizin her insan gibi beşerî (insani) özellikleridir.',
      },
      {
        id: 'd7_u4_q3',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Hz. Muhammed’in (s.a.v.) “Allah’ın elçisi (peygamberlik yönü)” olarak üstlendiği temel görevler arasında aşağıdakilerden hangisi YER ALMAZ?',
        options: [
          'Allah’tan aldığı vahyi insanlara eksiksiz bildirmek (Tebliğ)',
          'Kur’an ayetlerini söz ve uygulamalarıyla açıklamak (Tebyin)',
          'Güzel ahlakı ve ibadetleri yaşayarak örnek olmak (Temsil / Üsve-i Hasene)',
          'İnsanları zorla ve baskıyla inandırmaya çalışmak',
        ],
        correctIndex: 3,
        explanation:
          'Peygamberimizin görevi tebliğ (bildirmek), tebyin (açıklamak) ve temsil (örnek olmak)tir; insanları zorlama yetkisi ve görevi yoktur.',
      },
      {
        id: 'd7_u4_q4',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Hz. Muhammed’in (s.a.v.) savaş ve barış kararları öncesinde sahabeyle fikir alışverişinde bulunması hangi özelliğini gösterir?',
        options: [
          'İstişareye (danışmaya) verdiği önemi',
          'Tek başına karar verme ısrarını',
          'Sadece kendi akrabalarını dinlemesini',
          'Toplumsal sorunlara ilgisiz kalmasını',
        ],
        correctIndex: 0,
        explanation:
          'Bedir, Uhud ve Hendek savaşlarında olduğu gibi Hz. Muhammed (s.a.v.) arkadaşlarıyla istişare etmeyi ilke edinmişti.',
      },
      {
        id: 'd7_u4_q5',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Ahzâb Suresi 21. ayette Peygamberimiz için kullanılan ve “en güzel örnek” anlamına gelen kavram hangisidir?',
        options: ['Üsve-i Hasene', 'Hâtemü’l-Enbiyâ', 'Kiramen Kâtibin', 'Mizan'],
        correctIndex: 0,
        explanation:
          '“Üsve-i Hasene” güzel örnek demektir; “Hâtemü’l-Enbiyâ” ise son peygamber anlamına gelir.',
      },
      {
        id: 'd7_u4_q6',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Müşriklerin “Bir yıl sen bizim putlarımıza tap, bir yıl da biz senin Allah’ına ibadet edelim” şeklindeki uzlaşma teklifine karşılık inen ve tevhitte kesin duruşu bildiren sure hangisidir?',
        options: ['Nâs Suresi', 'Felak Suresi', 'Kâfirûn Suresi', 'Fil Suresi'],
        correctIndex: 2,
        explanation:
          'Kâfirûn Suresi, müşriklerin inançtan taviz isteyen teklifini kesin biçimde reddederek tevhid ilkesini ilan etmiştir.',
      },
      {
        id: 'd7_u4_q7',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Kâfirûn Suresi’nin son ayeti olan “Leküm dînüküm veliye dîn” (Sizin dininiz size, benim dinim banadır) ifadesi hangi iki ilkeyi birlikte vurgular?',
        options: [
          'İnançta tavizsizlik (tevhid duruşu) ve başkalarının inancına zorlama yapmama (inanç özgürlüğü)',
          'Tüm dinlerin birleştirilmesini',
          'İbadetlerin gizlice değiştirilmesini',
          'Hac ibadetinin yapılış şeklini',
        ],
        correctIndex: 0,
        explanation:
          'Bu ayet hem Müslümanın tevhit inancında asla taviz vermeyeceğini hem de inançta zorlama olmadığını belirtir.',
      },
      {
        id: 'd7_u4_q8',
        subject: 'Din Kültürü ve A.B.',
        topicName: "4. Ünite: Allah'ın Kulu ve Elçisi: Hz. Muhammed",
        prompt:
          'Güneşin veya ayın tutulmasının oğlu İbrahim’in ölümüyle ilişkilendirilmesi üzerine Peygamberimizin “Ay ve güneş Allah’ın varlığının delillerindendir; hiç kimsenin ölümü veya doğumu sebebiyle tutulmazlar” demesi hangi yönünü ortaya koyar?',
        options: [
          'Kendisini olağanüstü göstermek istemediğini, hurafeleri reddedip bilimsel gerçeği ve kulluk bilincini öne çıkardığını',
          'Gök olaylarını önemsemediğini',
          'Sadece şairlerle sohbet ettiğini',
          'İbadet saatlerini değiştirdiğini',
        ],
        correctIndex: 0,
        explanation:
          'Peygamberimiz kendisi adına bile batıl yorum yapılmasına izin vermemiş, gerçeği ve kulluk bilincini korumuştur.',
      },
    ],
  },

  // =========================================================================
  // 5. ÜNİTE: İSLAM DÜŞÜNCESİNDE YORUMLAR
  // =========================================================================
  {
    id: 'test-7-din-unite-5',
    grade: '7. Sınıf',
    subject: 'Din Kültürü ve A.B.',
    orderNumber: 5,
    themeLabel: '5. Ünite · İslam Düşüncesinde Yorumlar',
    title: '5. Ünite: İslam Düşüncesinde Yorumlar',
    description:
      'Dinin anlaşılmasında farklı yorumlar, İslam düşüncesinde yorum biçimleri (inanç, fıkıh, tasavvuf) ve İslam düşüncesinde tasavvufi yorumlar.',
    estimatedMinutes: 11,
    questions: [
      {
        id: 'd7_u5_q1',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'İslam dini tek olmasına rağmen tarih içinde farklı yorumların (mezheplerin) ortaya çıkmasının temel sebepleri arasında aşağıdakilerden hangisi YER ALMAZ?',
        options: [
          'İnsanların bilgi birikimi, anlama kapasitesi ve düşünce yapılarının farklı olması',
          'İslam’ın farklı coğrafyalara yayılmasıyla karşılaşılan kültürel ve sosyal ortamların çeşitlenmesi',
          'Zamanla ortaya çıkan yeni toplumsal sorunlara çözüm arama ihtiyacı',
          'Her bölgede farklı bir Kur’an-ı Kerim metninin kullanılması',
        ],
        correctIndex: 3,
        explanation:
          'Kur’an-ı Kerim ve Hz. Muhammed’in (s.a.v.) temel mesajı tüm Müslümanlar için aynıdır; yorum farklılıkları insanın anlama biçimi, coğrafya ve sosyal değişimlerden kaynaklanır.',
      },
      {
        id: 'd7_u5_q2',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          '“Din” ile “Dinin anlaşılma biçimleri (yorumlar)” arasındaki ilişkiyi en doğru açıklayan ifade hangisidir?',
        options: [
          'Din de yorumlar da tamamen aynıdır ve hiç değişmez.',
          'Din Allah tarafından gönderilen değişmez ilahi vahiyken, yorumlar insanların belirli şartlarda bu vahyi anlama ve uygulama çabasıdır.',
          'Mezhepler ayrı birer dindir.',
          'İnanç yorumları Kur’an’ın üstündedir.',
        ],
        correctIndex: 1,
        explanation:
          'Din evrensel ve değişmezdir; fıkhi, itikadi ve tasavvufi yorumlar ise âlimlerin dini anlama ve hayata aktarma yöntemleridir.',
      },
      {
        id: 'd7_u5_q3',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'İslam düşüncesindeki üç temel yorum biçimi ve odaklandıkları alanlar hangi seçenekte DOĞRU eşleştirilmiştir?',
        options: [
          'İnanç (İtikat): İbadet şekilleri · Fıkıh: İman esasları · Tasavvuf: Hukuk',
          'İnanç (İtikat): İman esasları · Fıkıh: İbadet ve günlük hayat uygulamaları · Tasavvuf: Kalp terbiyesi ve güzel ahlak',
          'Fıkıh: Sadece tarih · İtikat: Yalnızca ticaret · Tasavvuf: Astronomi',
          'İtikat: Sadece giyim · Fıkıh: Şiir sanatı · Tasavvuf: Matematik',
        ],
        correctIndex: 1,
        explanation:
          'İtikadi yorumlar inanç esaslarını, Fıkhi yorumlar ibadet ve muamelatı, Tasavvufi yorumlar ise nefis terbiyesi ve ahlaki olgunlaşmayı inceler.',
      },
      {
        id: 'd7_u5_q4',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'İslam düşüncesinde İNANÇ (İTİKAT) alanındaki yorumlardan olan ve iman esaslarını akıl-nakil dengesiyle açıklayan iki büyük ekol hangileridir?',
        options: [
          'Hanefilik ve Şafiilik',
          'Maturidilik ve Eşarilik',
          'Mevlevilik ve Yesevilik',
          'Malikilik ve Hanbelilik',
        ],
        correctIndex: 1,
        explanation:
          'İmam Maturidi tarafından sistemleştirilen Maturidilik ile İmam Eşari tarafından kurulan Eşarilik, İslam’ın itikadi (inanç) yorumlarıdır.',
      },
      {
        id: 'd7_u5_q5',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'Namaz, oruç, hac, zekât ve günlük hayattaki helal-haram hükümlerini açıklayan FIKHİ yorumlar arasında aşağıdakilerden hangileri yer alır?',
        options: [
          'Hanefilik, Şafiilik, Malikilik, Hanbelilik, Caferilik',
          'Yesevilik, Kadirilik, Nakşibendilik',
          'Mevlevilik ve Bektaşilik',
          'Yalnızca Maturidilik',
        ],
        correctIndex: 0,
        explanation:
          'Hanefilik, Şafiilik, Malikilik, Hanbelilik ve Caferilik ibadet ve davranış esaslarını ele alan fıkhi yorum biçimleridir.',
      },
      {
        id: 'd7_u5_q6',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'Orta Asya’dan Anadolu’ya Türkler arasında İslam’ın sevgi, hoşgörü ve ahlak temelinde yayılmasında öncü rol oynayan ve “Hikmet” adlı şiirleriyle tanınan tasavvuf büyüğü kimdir?',
        options: ['Hoca Ahmet Yesevi', 'İmam Şafii', 'İmam Malik', 'Cafer-i Sadık'],
        correctIndex: 0,
        explanation:
          'Hoca Ahmet Yesevi (Yesevilik) “Pîr-i Türkistan” olarak bilinir; Divan-ı Hikmet adlı eseriyle sevgi ve ahlakı sade bir Türkçeyle anlatmıştır.',
      },
      {
        id: 'd7_u5_q7',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'Aşağıdaki tasavvufi yorumlar ve öncü şahsiyet eşleştirmelerinden hangisi DOĞRUDUR?',
        options: [
          'Mevlevilik — Mevlana Celaleddin-i Rumi',
          'Kadirilik — Hacı Bektaş Veli',
          'Yesevilik — Bahaddin Nakşibend',
          'Nakşibendilik — Abdülkadir Geylani',
        ],
        correctIndex: 0,
        explanation:
          'Mevlevilik Mevlana’ya, Kadirilik Abdülkadir Geylani’ye, Yesevilik Ahmet Yesevi’ye, Nakşibendilik Bahaddin Nakşibend’e, Alevilik-Bektaşilik Hacı Bektaş Veli’ye dayanır.',
      },
      {
        id: 'd7_u5_q8',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          'Alevilik-Bektaşilik tasavvuf geleneğinde cemevlerinde cemaatin birbiriyle helalleşip gönülleri barıştırarak toplumsal dayanışmayı sağladığı kavram hangisidir?',
        options: ['Rızalık (Helalleşme) ve Muhabbet', 'Vakfe', 'Mikat', 'Sa’y'],
        correctIndex: 0,
        explanation:
          'Alevilik-Bektaşilikte “eline, beline, diline sahip ol” ilkesi, müsahiplik (yol kardeşliği), rızalık ve kırgınlıkların giderilmesi temel ahlaki değerlerdendir.',
      },
      {
        id: 'd7_u5_q9',
        subject: 'Din Kültürü ve A.B.',
        topicName: '5. Ünite: İslam Düşüncesinde Yorumlar',
        prompt:
          '“Hep birlikte Allah’ın ipine sımsıkı sarılın; parçalanıp bölünmeyin.” (Âl-i İmrân, 103) ayeti, farklı yorumlara sahip Müslümanlara nasıl bir tutum önerir?',
        options: [
          'Farklı yorumları zenginlik görüp karşılıklı saygı, hoşgörü ve ortak Kur’an temelinde birliği korumayı',
          'Başka mezhepten olanlarla selamlaşmamayı',
          'Kendi yorumunu zorla dayatmayı',
          'İbadetlerden tamamen uzaklaşmayı',
        ],
        correctIndex: 0,
        explanation:
          'İslam düşüncesindeki yorum biçimleri ayrılık sebebi değil, hoşgörü ve saygı çerçevesinde kültürel ve ilmî bir zenginliktir.',
      },
    ],
  },
];
