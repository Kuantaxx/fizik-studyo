/**
 * TYMM FİZİK ŞEHRİ — Special Campuses Module
 * 1. Serbest Lab Kampüsü (West Island: Open Innovation, Robotics & Sandbox Prototyping Campus)
 * 2. Bilim Tarihi Müzesi Kampüsü (East Island: Domed Museum honoring Turkish-Islamic & World Scientists)
 */

export const SCIENCE_MUSEUM_SCIENTISTS = [
  // ── TÜRK-İSLAM BİLİM TARİHİ ÖNCÜLERİ (25 Bilim İnsanı) ────────────────
  {
    id: 'ibnul-heysem',
    name: "İbnü'l-Heysem (Alhazen)",
    era: '965 – 1040',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Optik & Bilimsel Yöntem',
    motif: 'optics',
    palette: ['#0f2942', '#d97706', '#38bdf8'],
    quote: 'Gerçeği arayan kişi, okuduklarını körü körüne kabul etmez; deney ve akılla sınar.',
    summary: 'Modern optiğin ve kontrollü deneysel bilimsel yöntemin kurucusu kabul edilir. Işığın gözden değil nesnelerden gelerek göze ulaştığını kanıtlamış, "Kitabü’l-Menazır" eserinde karanlık oda (kamera obskura), yansıma ve kırılma yasalarını deneylerle açıklamıştır.',
    highlight: 'Karanlık oda deneyi ve modern deneysel fizik metodolojisi',
    simCode: 'FİZ.11.3.4'
  },
  {
    id: 'el-cezeri',
    name: 'El-Cezerî (İsmail Ebul-İz)',
    era: '1136 – 1206',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Sibernetik, Mekanik & Robotik',
    motif: 'gears',
    palette: ['#291d14', '#d97706', '#f59e0b'],
    quote: 'Uygulamaya dönüşmeyen her teknik bilim, doğru ile yanlış arasında kalır.',
    summary: 'Cizre’de yaşamış büyük mühendis, sibernetik ve robotik biliminin öncüsüdür. Su ve hidrostatik basınçla çalışan otomatik makineler, fil su saati, krank-biyel mekanizması ve şifreli kilitler tasarlamıştır.',
    highlight: 'Krank-biyel dönüşümü, su saatleri ve otomatik mekanik sistemler',
    simCode: 'FİZ.9.3.2'
  },
  {
    id: 'el-biruni',
    name: 'El-Bîrûnî',
    era: '973 – 1048',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Fizik, Özkütle & Astronomi',
    motif: 'globe',
    palette: ['#132a3e', '#eab308', '#38bdf8'],
    quote: 'Bilgi, deney ve gözlemle doğrulanmadıkça kesinlik kazanmaz.',
    summary: 'Kendi geliştirdiği piknometre benzeri ölçüm aletiyle 18’den fazla maddenin özkütlesini bugünkü değerlere şaşırtıcı yakınlıkta hesaplamıştır. Ayrıca bir dağın yüksekliğinden ufuk açısını ölçerek Dünya’nın yarıçapını %1’in altında hatayla bulmuştur.',
    highlight: 'Hassas özkütle ölçümleri ve Dünya’nın yarıçapının trigonometrik hesabı',
    simCode: 'FİZ.9.3.1'
  },
  {
    id: 'el-harizmi',
    name: 'El-Hârizmî',
    era: '780 – 850',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Cebir, Algoritma & Astronomi',
    motif: 'geometry',
    palette: ['#1e1b4b', '#f59e0b', '#818cf8'],
    quote: 'Sayıların düzeni, evrenin dilini anlamanın anahtarıdır.',
    summary: 'Harezm’de doğmuş, Bağdat Beytü’l-Hikme’de "El-Kitâbü’l-Muhtasar fî Hisâbi’l-Cebr ve’l-Mukâbele" eseriyle cebir bilimini bağımsız bir disiplin olarak kurmuştur. Adı modern bilgisayar biliminin temeli olan "algoritma" kavramına kaynaklık etmiştir.',
    highlight: 'Cebir biliminin kuruluşu, sıfırın kullanımı ve algoritma kavramı',
    simCode: 'FİZ.9.1.1'
  },
  {
    id: 'ibn-sina',
    name: 'İbn Sînâ (Avicenna)',
    era: '980 – 1037',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Doğa Felsefesi, Mekanik & Tıp',
    motif: 'pendulum',
    palette: ['#1c2e2a', '#d97706', '#34d399'],
    quote: 'Bilim ve sanat takdir edilmediği yerden göç eder.',
    summary: 'Yalnızca tıpta değil fizikte de öncü görüşler geliştirmiş; bir cisme verilen "kasrî meyl" (hareket eğilimi / momentum) kavramıyla Newton’ın eylemsizlik yasasından yüzyıllar önce boşlukta hareketin süreceğini savunmuştur.',
    highlight: 'Meyl (momentum ve eylemsizlik öncüsü) kuramı ve doğa bilimleri',
    simCode: 'FİZ.9.2.1'
  },
  {
    id: 'farabi',
    name: 'Fârâbî (Alfarabius)',
    era: '872 – 950',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Akustik, Ses Dalgaları & Fizik',
    motif: 'wave',
    palette: ['#1e293b', '#f59e0b', '#22d3ee'],
    quote: 'Ses, havada titreşimle yayılan bir hareket dalgasıdır.',
    summary: 'Sesin fiziksel doğasını ve hava titreşimleriyle yayılmasını "Kitabü’l-Mûsîka’l-Kebîr" eserinde incelemiş, tel boyu ile frekans ilişkisini matematiksel olarak açıklamış ve boşluk (vakum) üzerine özgün fizik incelemeleri yapmıştır.',
    highlight: 'Akustik dalga kuramı, tel titreşimleri ve bilimlerin sınıflandırılması',
    simCode: 'FİZ.10.4.1'
  },
  {
    id: 'omer-hayyam',
    name: 'Ömer Hayyâm',
    era: '1048 – 1131',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi, Matematik & Özkütle',
    motif: 'astrolabe',
    palette: ['#2e1065', '#f59e0b', '#c084fc'],
    quote: 'Evrenin ölçüsü, sabırla gözlemlenen gökyüzünde saklıdır.',
    summary: 'İsfahan Rasathanesi’nde hazırladığı Celâlî Takvimi, Gregoryen takviminden bile daha hassas güneş yılı ölçümüne sahiptir. Ayrıca kübik denklemleri konik kesitlerle çözmüş ve altın-gümüş alaşımlarının özkütlesini hesaplamıştır.',
    highlight: 'Yüksek hassasiyetli Celâlî Takvimi ve hidrostatik terazi yöntemi',
    simCode: 'FİZ.9.3.1'
  },
  {
    id: 'ulug-bey',
    name: 'Uluğ Bey',
    era: '1394 – 1449',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi & Matematik',
    motif: 'astrolabe',
    palette: ['#0f172a', '#eab308', '#60a5fa'],
    quote: 'Bilim insanlarının bıraktığı miras, krallıkların sınırlarından daha kalıcıdır.',
    summary: 'Semerkant Rasathanesi’ni kurarak 40 metrelik dev mermer sekstant ile gök cisimlerini gözlemlemiştir. Hazırladığı "Zîc-i Sultânî" yıldız kataloğu yüzlerce yıl doğuda ve batıda temel başvuru kaynağı olmuştur.',
    highlight: 'Semerkant Rasathanesi ve Zîc-i Sultânî yıldız kataloğu',
    simCode: 'FİZ.12.1.1'
  },
  {
    id: 'ali-kuscu',
    name: 'Ali Kuşçu',
    era: '1403 – 1474',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi, Fizik & Matematik',
    motif: 'orbit',
    palette: ['#0c2238', '#f59e0b', '#38bdf8'],
    quote: 'Gök cisimlerinin hareketi yalnızca gözlem ve matematikle anlaşılabilir.',
    summary: 'Uluğ Bey’in öğrencisi ve Fatih Sultan Mehmet’in davetiyle İstanbul’da ilk modern matematik-astronomi kürsüsünün kurucusudur. Ay’ın ilk haritasını çizmiş, İstanbul’un enlem-boylamını hesaplamış ve Ayasofya’da güneş saatleri tasarlamıştır.',
    highlight: 'Ay’ın ilk haritası ve astronomiyi Aristoteles fiziğinden bağımsızlaştırması',
    simCode: 'FİZ.12.1.1'
  },
  {
    id: 'takiyuddin',
    name: 'Takiyüddîn er-Râsıd',
    era: '1526 – 1585',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Optik, Saatçilik & Mühendislik',
    motif: 'gears',
    palette: ['#271a12', '#eab308', '#fb923c'],
    quote: 'Dakikayı ve saniyeyi ölçemeyen gözlem, gökyüzünü tam okuyamaz.',
    summary: '1577’de İstanbul Rasathanesi’ni kurmuş, saniyeyi gösteren ilk mekanik gözlem saatlerinden birini yapmıştır. Buhar gücüyle dönen düzenekler, su pompaları ve ışığın kırılması üzerine özgün eserler yazmıştır.',
    highlight: 'İstanbul Rasathanesi, hassas mekanik gözlem saati ve buhar düzeneği',
    simCode: 'FİZ.12.2.1'
  },
  {
    id: 'hezarfen',
    name: 'Hezârfen Ahmed Çelebi',
    era: '1609 – 1640',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Aerodinamik & Havacılık Öncüsü',
    motif: 'wave',
    palette: ['#0f293a', '#f59e0b', '#38bdf8'],
    quote: 'Rüzgarı ve kuşların kanat yapısını anlayan insan, gökyüzüne de süzülebilir.',
    summary: '17. yüzyıl İstanbul’unda kuşların uçuş mekaniğini ve rüzgar akımlarını inceleyerek geliştirdiği kanat düzeneğiyle Galata Kulesi’nden lodos rüzgarıyla Boğaz’ı aşıp Üsküdar’a süzülmesiyle Türk havacılık tarihinin sembolü olmuştur.',
    highlight: 'Rüzgar kaldırma kuvveti ve kanat aerodinamiği öncü denemesi',
    simCode: 'FİZ.9.3.5'
  },
  {
    id: 'cahit-arf',
    name: 'Cahit Arf',
    era: '1910 – 1997',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Matematik & Matematiksel Fizik',
    motif: 'geometry',
    palette: ['#172554', '#f59e0b', '#60a5fa'],
    quote: 'Matematik esas olarak sabır olayıdır; belleyerek değil keşfederek anlamak gerekir.',
    summary: 'Cebir ve topoloji alanında kendi adıyla anılan "Arf Değişmezi", "Arf Halkaları" ve "Hasse-Arf Teoremi"ni geliştirmiştir. TÜBİTAK’ın kuruluşunda öncü rol oynayarak Türkiye’de temel bilim kültürünü güçlendirmiştir.',
    highlight: 'Arf Değişmezi ve Türkiye’de modern bilim kurumsallaşması',
    simCode: 'FİZ.9.1.1'
  },
  {
    id: 'feza-gursey',
    name: 'Feza Gürsey',
    era: '1921 – 1992',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Kuramsal & Parçacık Fiziği',
    motif: 'atom',
    palette: ['#2e1065', '#eab308', '#a78bfa'],
    quote: 'Doğanın temel yasaları, derin matematiksel simetrilerde gizlidir.',
    summary: 'Kuantum alan kuramı, temel parçacık simetrileri ve kiral modeller alanındaki çalışmalarıyla dünya fiziğine yön vermiştir. Oppenheimer ve Wigner Madalyası gibi prestijli uluslararası ödüllere layık görülmüştür.',
    highlight: 'Temel parçacık simetri grupları (SU(6)) ve Wigner Madalyası',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'aziz-sancar',
    name: 'Aziz Sancar',
    era: '1946 – Günümüz',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Biyofizik & Moleküler Biyoloji',
    motif: 'dna',
    palette: ['#064e3b', '#f59e0b', '#34d399'],
    quote: 'Çoğu insan zekaya inanır, ben inanmıyorum; bizi birbirimizden ayıran emektir.',
    summary: 'Mardin Savur’dan başlayarak hücrelerin morötesi ışıkla hasar gören DNA’yı moleküler düzeyde nasıl onardığını (nükleotid eksizyon onarımı) ve biyolojik saati aydınlatmış, 2015 Nobel Kimya Ödülü’nü kazanmıştır.',
    highlight: 'DNA onarım mekanizması ve 2015 Nobel Ödülü',
    simCode: 'FİZ.12.3.1'
  },
  {
    id: 'feryal-ozel',
    name: 'Feryal Özel',
    era: '1975 – Günümüz',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astrofizik & Kara Delikler',
    motif: 'blackhole',
    palette: ['#090d16', '#f97316', '#fbbf24'],
    quote: 'Bir kara deliğin gölgesini görmek, Einstein’ın kuramını evrenin en uç noktasında sınamaktır.',
    summary: 'Olay Ufku Teleskobu (Event Horizon Telescope) projesinin modelleme liderleri arasında yer alarak insanlık tarihindeki ilk kara delik fotoğrafının (M87* ve Sagittarius A*) elde edilmesine öncülük etmiştir.',
    highlight: 'İlk kara delik görüntüsü ve nötron yıldızı fiziği',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'el-kindi',
    name: 'El-Kindî',
    era: '801 – 873',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Geometrik Optik, Akustik & Kriptoloji',
    motif: 'optics',
    palette: ['#132a3e', '#d97706', '#38bdf8'],
    quote: 'Gerçek nereden gelirse gelsin onu takdir etmek ve edinmekten çekinmemeliyiz.',
    summary: 'Bağdat Beytü’l-Hikme’nin ilk büyük bilginlerinden olup ışığın doğrusal yayılımı, yansıma ve perspektif üzerine "De Aspectibus" eserini yazmıştır. Ayrıca frekans analiziyle modern kriptolojinin temellerini atmıştır.',
    highlight: 'Geometrik optik incelemeleri, ses titreşimleri ve frekans analizi',
    simCode: 'FİZ.11.3.4'
  },
  {
    id: 'cabir-bin-hayyan',
    name: 'Câbir bin Hayyân (Geber)',
    era: '721 – 815',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Deneysel Kimya & Madde Fiziği',
    motif: 'atom',
    palette: ['#1c2e2a', '#eab308', '#34d399'],
    quote: 'Laboratuvarda deney yapmadan çalışan kimse, bilimde ustalaşamaz.',
    summary: 'İlk sistematik kimya ve madde laboratuvarını kurarak damıtma imbiğini (alembik), kristallendirme ve buharlaştırma yöntemlerini geliştirmiştir. Maddelerin fiziksel hal değişimlerini deneysel olarak sınıflandırmıştır.',
    highlight: 'İmbikle damıtma düzeneği ve deneysel madde fiziği yöntemi',
    simCode: 'FİZ.9.3.1'
  },
  {
    id: 'el-fergani',
    name: 'El-Ferganî (Alfraganus)',
    era: '805 – 870',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi & Akışkan Ölçümü',
    motif: 'astrolabe',
    palette: ['#0f2942', '#f59e0b', '#60a5fa'],
    quote: 'Gökyüzünün hareketini ölçen matematik, yeryüzündeki suların akışını da düzenler.',
    summary: 'Türkistan’ın Fergana bölgesinden yetişen büyük astronomdur. Dünya’nın çevresini yüksek doğrulukla hesaplamış, Kahire’de Nil Nehri’nin su seviyesini ve basıncını hassas biçimde ölçen ünlü Nilometre’yi inşa etmiştir.',
    highlight: 'Astronomi risalesi, Dünya çevresi hesabı ve Kahire Nilometresi',
    simCode: 'FİZ.9.3.2'
  },
  {
    id: 'el-battani',
    name: 'El-Bettânî (Albategnius)',
    era: '858 – 929',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi & Trigonometri',
    motif: 'orbit',
    palette: ['#172554', '#eab308', '#38bdf8'],
    quote: 'Sabırlı ve kesintisiz gözlem, gök cisimlerinin en ince sapmalarını bile açığa çıkarır.',
    summary: 'Harran’da doğmuş ve 40 yılı aşkın kesintisiz gökyüzü gözlemleriyle güneş yılını 365 gün 5 saat 46 dakika 24 saniye olarak hesaplamıştır. Sinüs ve tanjant fonksiyonlarını astronomiye sistematik olarak kazandırmıştır.',
    highlight: 'Yüksek hassasiyetli güneş yılı hesabı ve astronomik trigonometri',
    simCode: 'FİZ.12.1.1'
  },
  {
    id: 'nasiruddin-tusi',
    name: 'Nasîrüddîn Tûsî',
    era: '1201 – 1274',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Astronomi & Mekanik Geometri',
    motif: 'gears',
    palette: ['#1e1b4b', '#f59e0b', '#a78bfa'],
    quote: 'İki dairesel hareketin uyumu, kusursuz bir doğrusal salınım doğurur.',
    summary: 'Merâga Rasathanesi’ni kurarak dev gözlem aletleri geliştirmiştir. İki çemberin eşgüdümlü dönmesiyle doğrusal harmonik hareket üreten ünlü "Tûsî Çifti" mekanizması, hem Kopernik astronomisine hem makine mühendisliğine ilham vermiştir.',
    highlight: 'Tûsî Çifti (dairesel hareketten doğrusal salınım) ve Merâga Rasathanesi',
    simCode: 'FİZ.12.2.1'
  },
  {
    id: 'ibn-rusd',
    name: 'İbn Rüşd (Averroes)',
    era: '1126 – 1198',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Doğa Felsefesi & Astronomi',
    motif: 'optics',
    palette: ['#291d14', '#eab308', '#fb923c'],
    quote: 'Akıl ve gözlem, doğadaki sebep-sonuç düzenini çözmenin temel aracıdır.',
    summary: 'Endülüs’te yetişen büyük filozof ve doğa bilimcisi, gözün ışığı algılamasında retinanın temel rolünü vurgulamış, güneş lekelerini çıplak gözle gözlemlemiş ve hareket-kuvvet ilişkisi üzerine Avrupa Rönesansı’nı derinden etkileyen eserler yazmıştır.',
    highlight: 'Retinanın görme işlevi, güneş lekeleri gözlemi ve doğa fiziği yorumları',
    simCode: 'FİZ.11.3.4'
  },
  {
    id: 'ibn-haldun',
    name: 'İbn Haldûn',
    era: '1332 – 1406',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Bilim Metodolojisi & Doğa Yasaları',
    motif: 'globe',
    palette: ['#1e293b', '#d97706', '#94a3b8'],
    quote: 'Olayları yüzeysel nakillerle değil, doğanın değişmez sebep-sonuç yasalarıyla sınamak gerekir.',
    summary: 'Ünlü "Mukaddime" eserinde bilimsel nedensellik, iklim ve coğrafyanın fiziksel etkileri, gözleme dayalı doğrulama ve bilimlerin sistematik sınıflandırılması üzerine çığır açan bir bilimsel düşünce yöntemi ortaya koymuştur.',
    highlight: 'Mukaddime, bilimsel nedensellik ve gözlemsel eleştiri yöntemi',
    simCode: 'FİZ.9.1.1'
  },
  {
    id: 'piri-reis',
    name: 'Pîrî Reis',
    era: '1465 – 1553',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Kartografya, Pusula & Denizcilik Fiziği',
    motif: 'globe',
    palette: ['#0c2d48', '#f59e0b', '#38bdf8'],
    quote: 'Denizde yönünü bilmek, rüzgarı, akıntıyı ve pusulanın dilini birlikte okumaktır.',
    summary: '1513 tarihli ünlü dünya haritası ve "Kitâb-ı Bahriye" eseriyle denizcilik astronomisi, manyetik pusula sapması, gelgitler ve okyanus akıntılarını büyük bir geometrik titizlikle haritalandırmıştır.',
    highlight: '1513 Dünya Haritası, Kitâb-ı Bahriye ve manyetik pusula navigasyonu',
    simCode: 'FİZ.10.3.1'
  },
  {
    id: 'mimar-sinan',
    name: 'Mimar Sinan',
    era: '1489 – 1588',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Yapı Statiği, Akustik & Mühendislik',
    motif: 'wave',
    palette: ['#271a12', '#d97706', '#fbbf24'],
    quote: 'Taşın dengesini ve sesin yankısını hesaplamadan yükselen kubbe ayakta kalamaz.',
    summary: 'Süleymaniye ve Selimiye başta olmak üzere yüzlerce anıtsal eserde kubbe gerilmelerini payandalara aktaran ileri statik dengeler, sismik temel sönümleyiciler ve kubbe içine gizlenmiş rezonans küpleriyle eşsiz akustik mühendisliği geliştirmiştir.',
    highlight: 'Kubbe statiği, deprem dayanımı ve Süleymaniye akustik rezonans tasarımı',
    simCode: 'FİZ.10.4.1'
  },
  {
    id: 'erdal-inonu',
    name: 'Erdal İnönü',
    era: '1926 – 2007',
    origin: 'turk-islam',
    originLabel: 'Türk-İslam Bilimi',
    field: 'Kuramsal & Matematiksel Fizik',
    motif: 'relativity',
    palette: ['#0f172a', '#f59e0b', '#60a5fa'],
    quote: 'Temel bilimlerde özgün düşünce üreten toplumlar, geleceğin teknolojisine yön verir.',
    summary: 'Nobel ödüllü fizikçi Eugene Wigner ile birlikte geliştirdiği "İnönü-Wigner Grup Daralması" yöntemi, göreli fizikten klasik fiziğe geçişi matematiksel olarak birleştirmiştir. 2004 Wigner Madalyası ile onurlandırılmıştır.',
    highlight: 'İnönü-Wigner Grup Daralması ve 2004 Wigner Madalyası',
    simCode: 'FİZ.12.4.1'
  },

  // ── DÜNYA BİLİM TARİHİ FİZİK ÖNCÜLERİ (25 Bilim İnsanı) ───────────────
  {
    id: 'arsimet',
    name: 'Arşimet',
    era: 'MÖ 287 – 212',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Hidrostatik & Mekanik',
    motif: 'buoyancy',
    palette: ['#0c2d48', '#38bdf8', '#fbbf24'],
    quote: 'Bana bir dayanak noktası verin, Dünya’yı yerinden oynatayım.',
    summary: 'Sıvıların kaldırma kuvveti ilkesini, kaldıraçların denge yasasını ve su burgusunu keşfetmiştir. Matematiksel ispatı fiziksel deneyle birleştiren ilk büyük bilginlerden biridir.',
    highlight: 'Kaldırma kuvveti (F_k = V·d·g) ve kaldıraç prensibi',
    simCode: 'FİZ.9.3.4'
  },
  {
    id: 'galileo',
    name: 'Galileo Galilei',
    era: '1564 – 1642',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Kinematik & Astronomi',
    motif: 'pendulum',
    palette: ['#1e293b', '#38bdf8', '#f59e0b'],
    quote: 'Doğa kitabı matematik dilinde yazılmıştır.',
    summary: 'Eğik düzlem deneyleriyle serbest düşme ve ivmeli hareket yasalarını ortaya koymuş, sarkacın eşzamanlılığını keşfetmiş ve teleskopla Jüpiter’in uydularını gözlemlemiştir.',
    highlight: 'Serbest düşme, eylemsizlik ilkesi ve teleskobik astronomi',
    simCode: 'FİZ.9.2.1'
  },
  {
    id: 'kepler',
    name: 'Johannes Kepler',
    era: '1571 – 1630',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Gök Mekaniği & Optik',
    motif: 'orbit',
    palette: ['#172554', '#60a5fa', '#fbbf24'],
    quote: 'Gezegenlerin yörüngeleri mükemmel elipsler üzerinde uyumla döner.',
    summary: 'Gezegenlerin Güneş etrafında eliptik yörüngelerde hareket ettiğini açıklayan üç Kepler Yasası’nı keşfetmiş, ayrıca İbnü’l-Heysem’in optik mirasını geliştirerek gözün retina görüntüsünü açıklamıştır.',
    highlight: 'Üç Gezegen Hareket Yasası ve astronomik mercek optiği',
    simCode: 'FİZ.12.1.1'
  },
  {
    id: 'newton',
    name: 'Isaac Newton',
    era: '1643 – 1727',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Klasik Mekanik & Optik',
    motif: 'optics',
    palette: ['#0f172a', '#38bdf8', '#a855f7'],
    quote: 'Daha uzağı görebildiysem, bunu benden önceki devlerin omuzlarında durmama borçluyum.',
    summary: 'Üç temel hareket yasası ve evrensel kütle çekim yasasıyla gök ve yer mekaniğini tek kuramda birleştirmiştir. Beyaz ışığın cam prizmada tayfa ayrıldığını göstermiş ve kalkülüsü geliştirmiştir.',
    highlight: 'Hareket yasaları (F = m·a), kütle çekimi ve ışık tayfı',
    simCode: 'FİZ.11.1.1'
  },
  {
    id: 'faraday',
    name: 'Michael Faraday',
    era: '1791 – 1867',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Elektromanyetizma',
    motif: 'magnet',
    palette: ['#1e1b4b', '#38bdf8', '#ef4444'],
    quote: 'Doğa yasalarıyla tutarlı hiçbir şey gerçek olamayacak kadar harika değildir.',
    summary: 'Değişen manyetik alanın elektrik akımı oluşturduğunu (elektromanyetik indüksiyon) keşfederek modern jeneratörlerin, transformatörlerin ve elektrik motorlarının temelini atmıştır.',
    highlight: 'Elektromanyetik indüksiyon, Faraday kafesi ve elektrik motoru',
    simCode: 'FİZ.11.2.4'
  },
  {
    id: 'maxwell',
    name: 'James Clerk Maxwell',
    era: '1831 – 1879',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Elektromanyetik Kuram',
    motif: 'wave',
    palette: ['#0f2942', '#22d3ee', '#818cf8'],
    quote: 'Işık, elektrik ve manyetik alanların uzayda yayılan en zarif dansıdır.',
    summary: 'Elektrik, manyetizma ve ışığı dört ünlü denklemde birleştirerek ışığın bir elektromanyetik dalga olduğunu kanıtlamış; radyo, radar ve kablosuz iletişimin kuramsal temelini atmıştır.',
    highlight: 'Maxwell denklemleri ve elektromanyetik dalga spektrumu',
    simCode: 'FİZ.11.2.4'
  },
  {
    id: 'tesla',
    name: 'Nikola Tesla',
    era: '1856 – 1943',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Alternatif Akım & Elektrik',
    motif: 'tesla',
    palette: ['#1e1b4b', '#38bdf8', '#c084fc'],
    quote: 'Evrenin sırlarını bulmak istiyorsanız enerji, frekans ve titreşim açısından düşünün.',
    summary: 'Çok fazlı alternatif akım (AC) güç iletim sistemi, asenkron indüksiyon motoru ve yüksek frekanslı Tesla bobini icatlarıyla dünyayı modern elektrik çağına taşımıştır.',
    highlight: 'Alternatif akım (AC) şebekesi, indüksiyon motoru ve Tesla bobini',
    simCode: 'FİZ.10.3.1'
  },
  {
    id: 'marie-curie',
    name: 'Marie Curie',
    era: '1867 – 1934',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Nükleer Fizik & Radyoaktivite',
    motif: 'atom',
    palette: ['#064e3b', '#34d399', '#38bdf8'],
    quote: 'Hayatta hiçbir şeyden korkulmaz, yalnızca anlamak gerekir.',
    summary: 'Radyoaktivite kavramını tanımlamış, polonyum ve radyum elementlerini keşfetmiştir. Hem Fizik hem Kimya alanında iki farklı Nobel Ödülü kazanan ilk bilim insanıdır.',
    highlight: 'Radyoaktivite keşfi ve iki farklı dalda Nobel Ödülü',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'max-planck',
    name: 'Max Planck',
    era: '1858 – 1947',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Kuantum Fiziği',
    motif: 'wave',
    palette: ['#172554', '#38bdf8', '#a78bfa'],
    quote: 'Enerji kesintisiz değil, h·f büyüklüğünde kesikli paketler halinde yayılır.',
    summary: 'Kara cisim ışımasını açıklamak için enerjinin kesikli paketler (kuanta) halinde taşındığını öne sürerek 20. yüzyıl kuantum fiziği devrimini başlatmış ve 1918 Nobel Fizik Ödülü’nü almıştır.',
    highlight: 'Planck sabiti (h) ve kuantum enerji hipotezi (E = h·f)',
    simCode: 'FİZ.12.3.1'
  },
  {
    id: 'einstein',
    name: 'Albert Einstein',
    era: '1879 – 1955',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Modern Fizik & Görelilik',
    motif: 'relativity',
    palette: ['#0f172a', '#60a5fa', '#fbbf24'],
    quote: 'Hayal gücü bilgiden daha önemlidir; çünkü bilgi sınırlıdır.',
    summary: 'Fotoelektrik etkiyi ışık kuantumlarıyla (foton) açıklayarak Nobel Fizik Ödülü’nü almış; özel ve genel görelilik kuramlarıyla uzay, zaman, kütle ve enerji (E = mc²) anlayışını kökten değiştirmiştir.',
    highlight: 'Fotoelektrik etki, E = mc² ve Genel Görelilik Kuramı',
    simCode: 'FİZ.12.3.1'
  },
  {
    id: 'niels-bohr',
    name: 'Niels Bohr',
    era: '1885 – 1962',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Atom & Kuantum Fiziği',
    motif: 'atom',
    palette: ['#0c2238', '#38bdf8', '#22d3ee'],
    quote: 'Elektronlar belirli enerji düzeyleri arasında sıçrarken ışık fotonları yayar.',
    summary: 'Hidrojen atomunun çizgi spektrumunu kuantumlu yörünge modeliyle açıklayarak modern atom yapısının ve kuantum mekaniğinin Kopenhag yorumunun temelini atmıştır.',
    highlight: 'Bohr Atom Modeli ve kuantumlu enerji seviyeleri',
    simCode: 'FİZ.12.3.1'
  },
  {
    id: 'lise-meitner',
    name: 'Lise Meitner',
    era: '1878 – 1968',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Nükleer Fizik',
    motif: 'atom',
    palette: ['#1e1b4b', '#818cf8', '#f59e0b'],
    quote: 'Bilim insanı gerçeğe ve insanlığa karşı sorumluluk taşır.',
    summary: 'Uranyum çekirdeğinin nötron bombardımanıyla ikiye bölünmesi olan nükleer fisyon olayını ilk kez fiziksel ve matematiksel olarak açıklayarak atom enerjisi fiziğine çığır açan katkı sunmuştur.',
    highlight: 'Nükleer fisyonun kuramsal açıklaması ve enerji hesabı',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'richard-feynman',
    name: 'Richard Feynman',
    era: '1918 – 1988',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Kuantum Elektrodinamiği (QED)',
    motif: 'relativity',
    palette: ['#111827', '#38bdf8', '#f97316'],
    quote: 'Bir şeyi gerçekten anlamanın en iyi yolu onu en yalın haliyle anlatabilmektir.',
    summary: 'Parçacık etkileşimlerini görselleştiren Feynman diyagramlarını ve kuantum elektrodinamiğini geliştirerek 1965 Nobel Fizik Ödülü’nü kazanmış; efsanevi fizik dersleriyle nesillere ilham vermiştir.',
    highlight: 'Kuantum Elektrodinamiği (QED), Feynman diyagramları ve nanoteknoloji vizyonu',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'pascal',
    name: 'Blaise Pascal',
    era: '1623 – 1662',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Akışkanlar Mekaniği & Basınç',
    motif: 'buoyancy',
    palette: ['#0f2942', '#38bdf8', '#22d3ee'],
    quote: 'Kapalı bir sıvıya uygulanan basınç, sıvının her noktasına aynen iletilir.',
    summary: 'Sıvı basıncının iletimini açıklayan Pascal Prensibi’ni keşfetmiş, açık hava basıncının yükseklikle azaldığını deneysel olarak kanıtlamış ve ilk mekanik hesap makinelerinden Pascaline’i icat etmiştir. Basınç birimi Pascal (Pa) onun adını taşır.',
    highlight: 'Pascal Prensibi, hidrolik sistemler ve basınç birimi (Pa)',
    simCode: 'FİZ.9.3.2'
  },
  {
    id: 'boyle',
    name: 'Robert Boyle',
    era: '1627 – 1691',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Gaz Fiziği & Vakum Deneyleri',
    motif: 'gears',
    palette: ['#1e1b4b', '#60a5fa', '#fbbf24'],
    quote: 'Sabit sıcaklıkta gazın basıncı ile hacminin çarpımı daima sabittir.',
    summary: 'Geliştirdiği vakum pompasıyla sesin boşlukta yayılmadığını ve tüyle taşın havasız ortamda aynı hızda düştüğünü göstermiş; gazların basınç-hacim ters orantısını (Boyle Yasası, P·V = sabit) ortaya koymuştur.',
    highlight: 'Boyle Yasası (P·V = sabit) ve vakum pompası deneyleri',
    simCode: 'FİZ.9.3.2'
  },
  {
    id: 'huygens',
    name: 'Christiaan Huygens',
    era: '1629 – 1695',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Dalga Optiği & Çembersel Hareket',
    motif: 'wave',
    palette: ['#0c2238', '#38bdf8', '#a78bfa'],
    quote: 'Bir dalga cephesindeki her nokta, yeni bir ikincil dalga kaynağı gibi davranır.',
    summary: 'Işığın dalga kuramını (Huygens İlkesi) formüle etmiş, sarkaçlı saati icat ederek zaman ölçümünde devrim yaratmış, merkezcil ivme formülünü türetmiş ve Satürn’ün halkaları ile Titan uydusunu keşfetmiştir.',
    highlight: 'Işığın dalga kuramı, sarkaçlı saat ve merkezcil kuvvet',
    simCode: 'FİZ.12.2.1'
  },
  {
    id: 'bernoulli',
    name: 'Daniel Bernoulli',
    era: '1700 – 1782',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Hidrodinamik & Aerodinamik',
    motif: 'wave',
    palette: ['#0c2d48', '#22d3ee', '#38bdf8'],
    quote: 'Akışkanın hızı arttığı yerde statik basıncı düşer.',
    summary: '"Hydrodynamica" eserinde enerjinin korunumunu akışkanlara uygulayarak Bernoulli İlkesi’ni keşfetmiştir. Uçak kanatlarının kaldırma kuvvetinden kan dolaşımına kadar modern akışkan fiziğinin temelini atmıştır.',
    highlight: 'Bernoulli İlkesi ve gazların kinetik kuramına öncü katkılar',
    simCode: 'FİZ.9.3.5'
  },
  {
    id: 'coulomb',
    name: 'Charles-Augustin de Coulomb',
    era: '1736 – 1806',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Elektrostatik & Sürtünme Mekaniği',
    motif: 'magnet',
    palette: ['#172554', '#38bdf8', '#f59e0b'],
    quote: 'Elektrik yükleri arasındaki kuvvet, yüklerin çarpımıyla doğru, aradaki uzaklığın karesiyle ters orantılıdır.',
    summary: 'Son derece hassas burulma terazisiyle elektrik yükleri arasındaki itme-çekme kuvvetini (Coulomb Yasası) ölçmüş, ayrıca statik ve kinetik sürtünme yasalarını formüle etmiştir. Elektrik yükü birimi Coulomb (C) onun adını taşır.',
    highlight: 'Coulomb Yasası, burulma terazisi ve yük birimi (C)',
    simCode: 'FİZ.11.2.1'
  },
  {
    id: 'ampere',
    name: 'André-Marie Ampère',
    era: '1775 – 1836',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Elektrodinamik & Manyetizma',
    motif: 'magnet',
    palette: ['#1e1b4b', '#60a5fa', '#22d3ee'],
    quote: 'Elektrik akımı taşıyan iki tel, aralarında görünmez manyetik kuvvetlerle etkileşir.',
    summary: 'Elektrik akımı ile manyetik alan arasındaki nicel bağıntıyı (Ampère Yasası) keşfederek elektrodinamik bilimini kurmuş ve solenoid (bobin) yapısını tanımlamıştır. Elektrik akımı birimi Amper (A) onun adını taşır.',
    highlight: 'Ampère Yasası, elektromıknatıs bobini ve akım birimi (A)',
    simCode: 'FİZ.11.2.4'
  },
  {
    id: 'ohm',
    name: 'Georg Simon Ohm',
    era: '1789 – 1854',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Elektrik Devreleri & İletkenlik',
    motif: 'tesla',
    palette: ['#0f2942', '#38bdf8', '#fbbf24'],
    quote: 'Bir iletkenden geçen akım, uçları arasındaki gerilimle doğru, dirençle ters orantılıdır.',
    summary: 'İletken tellerde gerilim, akım ve elektriksel direnç arasındaki temel ilişkiyi (V = I·R) deneysel ve matematiksel olarak kanıtlayarak elektrik devre analizinin temel yasasını oluşturmuştur. Direnç birimi Ohm (Ω) onun adını taşır.',
    highlight: 'Ohm Yasası (V = I·R) ve elektrik direnci birimi (Ω)',
    simCode: 'FİZ.10.3.1'
  },
  {
    id: 'joule',
    name: 'James Prescott Joule',
    era: '1818 – 1889',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Termodinamik & Enerjinin Korunumu',
    motif: 'gears',
    palette: ['#291d14', '#f97316', '#38bdf8'],
    quote: 'Mekanik iş, ısı ve elektrik enerjisi aynı büyük doğa niceliğinin farklı biçimleridir.',
    summary: 'Ünlü çarklı kalorimetre deneyiyle mekanik işin ısıya dönüşüm eşdeğerini hassas biçimde ölçmüş, termodinamiğin birinci yasasının (enerjinin korunumu) kurulmasını sağlamıştır. Enerji birimi Joule (J) onun adını taşır.',
    highlight: 'Isının mekanik eşdeğeri, enerjinin korunumu ve enerji birimi (J)',
    simCode: 'FİZ.9.4.1'
  },
  {
    id: 'kelvin',
    name: 'Lord Kelvin (William Thomson)',
    era: '1824 – 1907',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Termodinamik & Mutlak Sıcaklık',
    motif: 'wave',
    palette: ['#0f172a', '#38bdf8', '#60a5fa'],
    quote: 'Ölçebildiğiniz ve sayılarla ifade edebildiğiniz şeyi gerçekten biliyorsunuz demektir.',
    summary: 'Maddenin ısıl hareketinin kuramsal alt sınırı olan mutlak sıfır noktasını (-273,15 °C) belirleyerek Kelvin sıcaklık ölçeğini oluşturmuş, termodinamiğin ikinci yasasını formüle etmiş ve ilk transatlantik telgraf kablosunun mühendisliğini yönetmiştir.',
    highlight: 'Mutlak sıcaklık ölçeği (K) ve termodinamiğin ikinci yasası',
    simCode: 'FİZ.9.4.1'
  },
  {
    id: 'rontgen',
    name: 'Wilhelm Conrad Röntgen',
    era: '1845 – 1923',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'X-Işınları & Tıbbi Fizik',
    motif: 'optics',
    palette: ['#111827', '#22d3ee', '#94a3b8'],
    quote: 'Keşfettiğim bu ışınlar insanlığın ortak malıdır; patentini almayacağım.',
    summary: '1895’te katot ışını tüpleriyle çalışırken insan vücudundan geçerek kemikleri görüntüleyebilen X-ışınlarını keşfetmiş, buluşunu insanlığın yararına ücretsiz sunmuş ve 1901’de tarihin ilk Nobel Fizik Ödülü’nü kazanmıştır.',
    highlight: 'X-ışınlarının keşfi ve 1901’de ilk Nobel Fizik Ödülü',
    simCode: 'FİZ.12.3.1'
  },
  {
    id: 'rutherford',
    name: 'Ernest Rutherford',
    era: '1871 – 1937',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Nükleer Fizik & Atom Yapısı',
    motif: 'atom',
    palette: ['#1e1b4b', '#38bdf8', '#f59e0b'],
    quote: 'Atomun neredeyse tüm kütlesi ve pozitif yükü, merkezdeki küçücük çekirdekte toplanmıştır.',
    summary: 'Ünlü altın levha alfa saçılma deneyiyle atomun büyük ölçüde boşluktan oluştuğunu ve merkezinde yoğun bir çekirdek barındırdığını kanıtlamış; protonu keşfederek modern nükleer fiziğin babası unvanını almıştır.',
    highlight: 'Altın levha deneyi, atom çekirdeği ve protonun keşfi',
    simCode: 'FİZ.12.4.1'
  },
  {
    id: 'hawking',
    name: 'Stephen Hawking',
    era: '1942 – 2018',
    origin: 'world',
    originLabel: 'Dünya Bilimi',
    field: 'Kozmoloji & Kara Delik Fiziği',
    motif: 'blackhole',
    palette: ['#090d16', '#38bdf8', '#f97316'],
    quote: 'Ayaklarınıza değil, yıldızlara bakın; gördüğünüz şeyin ne anlam taşıdığını merak edin.',
    summary: 'Genel görelilik ile kuantum mekaniğini birleştirerek kara deliklerin tamamen karanlık olmadığını, kuantum etkileriyle parçacık yaydığını (Hawking Işıması) kuramsal olarak göstermiş ve "Zamanın Kısa Tarihi" ile bilimi milyonlara sevdirmiştir.',
    highlight: 'Hawking ışıması, kara delik termodinamiği ve evrenin kökeni',
    simCode: 'FİZ.12.4.1'
  }
];

export const MUSEUM_DISCIPLINE_FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'optics', label: 'Optik & Işık' },
  { id: 'astronomy', label: 'Astronomi' },
  { id: 'mechanics', label: 'Mekanik & Akışkan' },
  { id: 'electricity', label: 'Elektrik & Isı' },
  { id: 'modern', label: 'Modern & Kuantum' }
];

export function getScientistCategory(sc) {
  const txt = `${sc.field || ''} ${sc.highlight || ''} ${sc.motif || ''}`.toLocaleLowerCase('tr-TR');
  if (/optik|x-ışın|ışık|görme/.test(txt) && !/kara delik|kuantum/.test(txt)) return 'optics';
  if (/astronom|gök|yörünge|sekstant|kartograf|takvim|astrolabe|orbit/.test(txt) && !/kara delik/.test(txt)) return 'astronomy';
  if (/elektrik|manyet|indüksiyon|akım|ohm|amper|coulomb|termodinamik|sıcaklık|ısı|joule|tesla|magnet/.test(txt)) return 'electricity';
  if (/kuantum|atom|nükleer|radyoaktif|görelilik|kara delik|parçacık|biyofizik|dna|fisyon|kozmoloji/.test(txt)) return 'modern';
  return 'mechanics';
}

/**
 * Historical "Chain of Inspiration" graph linking Turkish-Islamic & World scientists.
 */
export const MUSEUM_INFLUENCE_LINKS = {
  'ibnul-heysem': { inspiredBy: ['el-kindi', 'arsimet'], inspired: ['kepler', 'ibn-rusd', 'newton'] },
  'el-cezeri': { inspiredBy: ['arsimet', 'el-biruni'], inspired: ['takiyuddin', 'galileo'] },
  'el-biruni': { inspiredBy: ['el-harizmi', 'arsimet', 'el-battani'], inspired: ['omer-hayyam', 'galileo'] },
  'el-harizmi': { inspiredBy: ['arsimet'], inspired: ['omer-hayyam', 'el-biruni', 'cahit-arf'] },
  'ibn-sina': { inspiredBy: ['farabi', 'el-kindi'], inspired: ['ibn-rusd', 'galileo', 'newton'] },
  'farabi': { inspiredBy: ['el-kindi'], inspired: ['ibn-sina', 'mimar-sinan'] },
  'omer-hayyam': { inspiredBy: ['el-harizmi', 'el-biruni'], inspired: ['nasiruddin-tusi', 'ulug-bey'] },
  'ulug-bey': { inspiredBy: ['nasiruddin-tusi', 'el-battani'], inspired: ['ali-kuscu', 'takiyuddin', 'kepler'] },
  'ali-kuscu': { inspiredBy: ['ulug-bey', 'nasiruddin-tusi'], inspired: ['takiyuddin', 'kepler'] },
  'takiyuddin': { inspiredBy: ['ulug-bey', 'ali-kuscu', 'el-cezeri'], inspired: ['huygens', 'galileo'] },
  'hezarfen': { inspiredBy: ['el-cezeri'], inspired: ['bernoulli'] },
  'cahit-arf': { inspiredBy: ['el-harizmi', 'omer-hayyam'], inspired: ['feza-gursey', 'erdal-inonu'] },
  'feza-gursey': { inspiredBy: ['einstein', 'cahit-arf'], inspired: ['erdal-inonu', 'richard-feynman'] },
  'aziz-sancar': { inspiredBy: ['marie-curie', 'max-planck'], inspired: ['feryal-ozel'] },
  'feryal-ozel': { inspiredBy: ['einstein', 'hawking', 'ulug-bey'], inspired: [] },
  'el-kindi': { inspiredBy: ['arsimet'], inspired: ['ibnul-heysem', 'farabi', 'ibn-sina'] },
  'cabir-bin-hayyan': { inspiredBy: ['arsimet'], inspired: ['el-biruni', 'boyle'] },
  'el-fergani': { inspiredBy: ['el-harizmi'], inspired: ['el-battani', 'ulug-bey', 'piri-reis'] },
  'el-battani': { inspiredBy: ['el-fergani', 'el-harizmi'], inspired: ['el-biruni', 'ulug-bey', 'kepler'] },
  'nasiruddin-tusi': { inspiredBy: ['omer-hayyam', 'ibn-sina'], inspired: ['ulug-bey', 'ali-kuscu', 'kepler'] },
  'ibn-rusd': { inspiredBy: ['ibn-sina', 'ibnul-heysem'], inspired: ['galileo', 'ibn-haldun'] },
  'ibn-haldun': { inspiredBy: ['ibn-rusd', 'el-biruni'], inspired: ['piri-reis'] },
  'piri-reis': { inspiredBy: ['el-fergani', 'el-biruni'], inspired: ['takiyuddin'] },
  'mimar-sinan': { inspiredBy: ['farabi', 'el-cezeri', 'arsimet'], inspired: ['bernoulli'] },
  'erdal-inonu': { inspiredBy: ['feza-gursey', 'einstein', 'cahit-arf'], inspired: ['feryal-ozel'] },
  'arsimet': { inspiredBy: [], inspired: ['el-biruni', 'galileo', 'pascal', 'bernoulli'] },
  'galileo': { inspiredBy: ['arsimet', 'ibn-sina', 'ibnul-heysem'], inspired: ['huygens', 'newton', 'pascal'] },
  'kepler': { inspiredBy: ['ibnul-heysem', 'el-battani', 'ulug-bey'], inspired: ['newton', 'huygens'] },
  'newton': { inspiredBy: ['galileo', 'kepler', 'ibnul-heysem'], inspired: ['bernoulli', 'coulomb', 'einstein'] },
  'faraday': { inspiredBy: ['ampere', 'coulomb', 'ohm'], inspired: ['maxwell', 'tesla', 'kelvin'] },
  'maxwell': { inspiredBy: ['faraday', 'ampere', 'newton'], inspired: ['einstein', 'max-planck', 'tesla'] },
  'tesla': { inspiredBy: ['faraday', 'maxwell', 'ampere'], inspired: ['einstein'] },
  'marie-curie': { inspiredBy: ['rontgen', 'faraday'], inspired: ['rutherford', 'lise-meitner', 'aziz-sancar'] },
  'max-planck': { inspiredBy: ['maxwell', 'kelvin', 'joule'], inspired: ['einstein', 'niels-bohr'] },
  'einstein': { inspiredBy: ['newton', 'maxwell', 'max-planck'], inspired: ['niels-bohr', 'hawking', 'feryal-ozel', 'feza-gursey'] },
  'niels-bohr': { inspiredBy: ['rutherford', 'max-planck', 'einstein'], inspired: ['richard-feynman', 'lise-meitner'] },
  'lise-meitner': { inspiredBy: ['marie-curie', 'rutherford', 'max-planck'], inspired: ['niels-bohr'] },
  'richard-feynman': { inspiredBy: ['einstein', 'niels-bohr', 'maxwell'], inspired: ['hawking', 'feza-gursey'] },
  'pascal': { inspiredBy: ['arsimet', 'galileo'], inspired: ['boyle', 'bernoulli'] },
  'boyle': { inspiredBy: ['cabir-bin-hayyan', 'pascal', 'galileo'], inspired: ['newton', 'bernoulli', 'joule'] },
  'huygens': { inspiredBy: ['galileo', 'kepler', 'ibnul-heysem'], inspired: ['newton', 'maxwell'] },
  'bernoulli': { inspiredBy: ['newton', 'pascal', 'boyle'], inspired: ['joule', 'kelvin'] },
  'coulomb': { inspiredBy: ['newton'], inspired: ['ampere', 'ohm', 'faraday'] },
  'ampere': { inspiredBy: ['coulomb'], inspired: ['faraday', 'maxwell', 'ohm'] },
  'ohm': { inspiredBy: ['coulomb', 'ampere'], inspired: ['faraday', 'joule', 'tesla'] },
  'joule': { inspiredBy: ['boyle', 'ohm', 'faraday'], inspired: ['kelvin', 'max-planck'] },
  'kelvin': { inspiredBy: ['joule', 'faraday', 'bernoulli'], inspired: ['maxwell', 'max-planck'] },
  'rontgen': { inspiredBy: ['maxwell', 'faraday'], inspired: ['marie-curie', 'rutherford'] },
  'rutherford': { inspiredBy: ['marie-curie', 'rontgen'], inspired: ['niels-bohr', 'lise-meitner'] },
  'hawking': { inspiredBy: ['einstein', 'richard-feynman', 'max-planck'], inspired: ['feryal-ozel'] }
};

/**
 * 12 Curated Treasure-Hunt Riddles ("Müze Pasaportu & Keşif Görevi")
 */
export const MUSEUM_TREASURE_QUESTS = [
  { id: 'q1', targetId: 'ibnul-heysem', clue: 'Işığın gözden değil nesnelerden gelerek göze ulaştığını karanlık oda deneyiyle kanıtlayan bilginin tablosunu bul!' },
  { id: 'q2', targetId: 'el-cezeri', clue: 'Cizre’de fil su saati, krank-biyel mekanizması ve otomatik makineler tasarlayan sibernetik öncüsünü bul!' },
  { id: 'q3', targetId: 'el-biruni', clue: 'Bir dağın yüksekliğinden ufuk açısını ölçerek Dünya’nın yarıçapını %1’in altında hatayla hesaplayan bilgini bul!' },
  { id: 'q4', targetId: 'mimar-sinan', clue: 'Süleymaniye kubbesine akustik rezonans küpleri yerleştirerek ses fiziğini mimariyle birleştiren büyük ustayı bul!' },
  { id: 'q5', targetId: 'feryal-ozel', clue: 'Olay Ufku Teleskobu ile insanlık tarihinin ilk kara delik fotoğrafının modellenmesine öncülük eden astrofizikçiyi bul!' },
  { id: 'q6', targetId: 'faraday', clue: 'Değişen manyetik alanın elektrik akımı oluşturduğunu (elektromanyetik indüksiyon) keşfeden fizikçiyi bul!' },
  { id: 'q7', targetId: 'pascal', clue: 'Kapalı bir sıvıya uygulanan basıncın her noktaya aynen iletildiğini keşfeden ve basınç birimine adını veren bilgini bul!' },
  { id: 'q8', targetId: 'ulug-bey', clue: 'Semerkant’ta 40 metrelik dev mermer sekstantla Zîc-i Sultânî yıldız kataloğunu hazırlayan astronomu bul!' },
  { id: 'q9', targetId: 'marie-curie', clue: 'Radyoaktivite kavramını tanımlayan ve hem Fizik hem Kimya alanında iki Nobel Ödülü kazanan ilk bilim insanını bul!' },
  { id: 'q10', targetId: 'rontgen', clue: 'X-ışınlarını keşfedip patent almadan insanlığa armağan eden ve 1901’de tarihin ilk Nobel Fizik Ödülü’nü alan bilim insanını bul!' },
  { id: 'q11', targetId: 'aziz-sancar', clue: 'Hücrelerin morötesi ışıkla hasar gören DNA’yı nasıl onardığını aydınlatarak 2015 Nobel Ödülü’nü kazanan Türk bilim insanını bul!' },
  { id: 'q12', targetId: 'hawking', clue: 'Kara deliklerin kuantum etkileriyle parçacık yayabileceğini (Hawking Işıması) ortaya koyan kozmoloji öncüsünü bul!' }
];

export const SANDBOX_QUICK_TEMPLATES = [
  {
    title: 'Mekanik & Çarpışma Arenası',
    sub: 'Kendi kütle, yay ve eğik düzlem sistemini kur',
    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
  },
  {
    title: 'Optik Işın Tezgahı',
    sub: 'Aynalar, mercekler ve lazer ışınlarını serbest yerleştir',
    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"/><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"/><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"/></svg>'
  },
  {
    title: 'Elektrik Devre Atölyesi',
    sub: 'Üreteç, direnç ve ölçü aletleriyle özgün devre tasarla',
    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
  },
  {
    title: 'Serbest Boş Laboratuvar',
    sub: 'Sıfırdan kendi fizik deneyini oluştur ve ölçüm al',
    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.52 16h12.96"/></svg>'
  }
];

/**
 * 1. SERBEST LAB KAMPÜSÜ (West Campus: x = -74, z = 0, Size 28 x 24)
 * Modern Maker / Robotics / Prototyping Innovation Island connected by an arched bridge!
 */
export function buildSandboxCampus(THREE, archMats, accentHex, animState) {
  const g = new THREE.Group();
  const W = 28.0;
  const D = 24.0;

  // Island Quay, Travertine Deck & Lawn
  const quay = new THREE.Mesh(new THREE.BoxGeometry(W + 1.0, 2.0, D + 1.0), archMats.darkConcrete);
  quay.position.y = -0.9;
  quay.receiveShadow = true;
  g.add(quay);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), archMats.travertine);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  g.add(deck);

  const lawn = new THREE.Mesh(new THREE.BoxGeometry(W - 2.4, 0.08, D - 2.4), archMats.lawn);
  lawn.position.y = 0.28;
  lawn.receiveShadow = true;
  g.add(lawn);

  // Central Travertine Promenade Cross + Round Prototyping Plaza
  const walkX = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 0.06, 3.0), archMats.travertine);
  walkX.position.set(0, 0.305, 0);
  const walkZ = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, D - 3.0), archMats.travertine);
  walkZ.position.set(0, 0.305, 0);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.08, 36), archMats.darkConcrete);
  plaza.position.set(1.2, 0.31, 0);
  g.add(walkX, walkZ, plaza);

  // Main Glass-and-Steel Open Innovation Maker Hall (West side of island)
  const steelMat = archMats.steelDark || new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 });
  const glassMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xa7f3d0, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.44, clearcoat: 1.0 })
    : new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.14, transparent: true, opacity: 0.44 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.45, roughness: 0.24, metalness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6b05c, roughness: 0.24, metalness: 0.92 });

  const hall = new THREE.Group();
  hall.position.set(-6.8, 0.32, 0);
  const hallBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 13.4), archMats.travertine);
  hallBase.position.y = 0.16;
  const hallCore = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.8, 12.0), glassMat);
  hallCore.position.y = 2.22;
  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 14.0), steelMat);
  hallRoof.position.y = 4.26;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.10, 14.1), accentMat);
  roofTrim.position.y = 4.44;
  // Architectural exoskeleton ribs along the glass Maker Hall
  for (let rz = -5.6; rz <= 5.6; rz += 2.8) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.1, 0.24), steelMat);
    rib.position.set(0, 2.25, rz);
    hall.add(rib);
  }
  // Visible glowing prototyping tables inside the transparent glass Maker Hall!
  for (const tz of [-3.6, 0, 3.6]) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.52, 1.5), archMats.warmTimber || steelMat);
    tbl.position.set(0, 0.58, tz);
    const holoCube = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), accentMat);
    holoCube.position.set(0, 1.35, tz);
    hall.add(tbl, holoCube);
  }
  hall.add(hallBase, hallCore, hallRoof, roofTrim);
  g.add(hall);

  // Centerpiece Kinetic Gyroscope & Robotic Prototyping Sculpture in the open courtyard!
  const gyroGrp = new THREE.Group();
  gyroGrp.position.set(2.4, 0.35, 0);
  const gyroPed = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.36, 24), steelMat);
  gyroPed.position.y = 0.18;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 12, 36), brassMat);
  ring1.position.y = 2.15;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 12, 32), accentMat);
  ring2.position.y = 2.15;
  ring2.rotation.y = Math.PI / 2;
  const coreOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), brassMat);
  coreOrb.position.y = 2.15;
  gyroGrp.add(gyroPed, ring1, ring2, coreOrb);
  g.add(gyroGrp);
  if (animState) {
    animState.centrifugeArms.push(ring1, ring2);
  }

  // Twin Outdoor Prototyping Pavilions (North & South of the courtyard)
  for (const pz of [-7.6, 7.6]) {
    const pav = new THREE.Group();
    pav.position.set(4.8, 0.32, pz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 4.4), archMats.travertine);
    pad.position.y = 0.08;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 4.0), steelMat);
    canopy.position.y = 2.65;
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.07, 0.12), accentMat);
    ledStrip.position.set(0, 2.65, 2.02);
    for (const px of [-2.8, 2.8]) {
      for (const qz of [-1.7, 1.7]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.6, 10), steelMat);
        col.position.set(px, 1.35, qz);
        pav.add(col);
      }
    }
    const workbench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 1.2), archMats.warmTimber || steelMat);
    workbench.position.y = 0.48;
    pav.add(pad, canopy, ledStrip, workbench);
    g.add(pav);
  }

  // Connecting Pedestrian & Service Arch Bridge eastward across the West Tram Boulevard (x = -82 .. -63)
  const bridgeLen = 19.0;
  const bridge = new THREE.Group();
  bridge.position.set(W * 0.5 + bridgeLen * 0.5 - 0.5, 0.14, 0);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.28, 3.6), archMats.asphalt);
  const bTrimN = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.36, 0.24), archMats.travertine);
  bTrimN.position.set(0, 0.08, -1.85);
  const bTrimS = bTrimN.clone();
  bTrimS.position.z = 1.85;
  const bArch = new THREE.Mesh(new THREE.TorusGeometry(bridgeLen * 0.44, 0.22, 10, 36, Math.PI), accentMat);
  bArch.position.set(0, 0.1, 0);
  for (const px of [-6.0, 0, 6.0]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 3.2), archMats.darkConcrete);
    pier.position.set(px, -0.95, 0);
    bridge.add(pier);
  }
  bridge.add(bDeck, bTrimN, bTrimS, bArch);
  g.add(bridge);

  // Perimeter accent trim strip
  const accentTrim = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.3, 0.09, D + 0.3),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.45, emissive: accentHex, emissiveIntensity: 0.35 })
  );
  accentTrim.position.y = 0.16;
  g.add(accentTrim);

  return { group: g, accentTrim, width: W, depth: D };
}

/**
 * 2. BİLİM TARİHİ MÜZESİ KAMPÜSÜ (East Campus: x = +74, z = 0, Size 28 x 24)
 * Grand Domed Museum of World & Turkish-Islamic Science History with Brass Astrolabe & Al-Jazari Water Wheel!
 */
export function buildScienceMuseumCampus(THREE, archMats, accentHex, animState) {
  const g = new THREE.Group();
  const W = 28.0;
  const D = 24.0;

  // Island Quay, Warm Limestone Deck & Formal Courtyard Lawn
  const quay = new THREE.Mesh(new THREE.BoxGeometry(W + 1.0, 2.0, D + 1.0), archMats.darkConcrete);
  quay.position.y = -0.9;
  quay.receiveShadow = true;
  g.add(quay);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), archMats.travertine);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  g.add(deck);

  const lawn = new THREE.Mesh(new THREE.BoxGeometry(W - 2.4, 0.08, D - 2.4), archMats.lawn);
  lawn.position.y = 0.28;
  lawn.receiveShadow = true;
  g.add(lawn);

  // Grand Ceremonial Travertine Promenade
  const walkX = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 0.06, 3.2), archMats.travertine);
  walkX.position.set(0, 0.305, 0);
  const court = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.08, 40), archMats.travertine);
  court.position.set(-4.2, 0.31, 0);
  g.add(walkX, court);

  const stoneMat = archMats.travertine || new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.72 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb4, roughness: 0.68, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6b05c, roughness: 0.22, metalness: 0.92 });
  const domeMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.24, metalness: 0.58, clearcoat: 0.8 })
    : new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.28, metalness: 0.55 });
  const glassMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.10, metalness: 0.2, transparent: true, opacity: 0.62, emissive: 0xd97706, emissiveIntensity: 0.22 })
    : new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.42, roughness: 0.25, metalness: 0.5 });

  // GRAND DOMED SCIENCE HISTORY MUSEUM PALACE (East side of island)
  const museum = new THREE.Group();
  museum.position.set(5.6, 0.32, 0);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.55, 16.0), warmStoneMat);
  podium.position.y = 0.275;
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.4, 14.2), stoneMat);
  mainHall.position.y = 2.75;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  // Arched Clerestory Gallery Windows along the museum façade
  for (let wz = -5.4; wz <= 5.4; wz += 2.7) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(9.82, 2.2, 1.35), glassMat);
    win.position.set(0, 2.75, wz);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.88, 0.18, 1.55), brassMat);
    frame.position.set(0, 3.92, wz);
    museum.add(win, frame);
  }

  // Monumental Seljuk-Modern Ribbed Central Dome + Golden Finial Spire (Alem)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.35, 1.35, 32), warmStoneMat);
  drum.position.y = 5.55;
  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.12, 10, 40), brassMat);
  drumRing.rotation.x = Math.PI / 2;
  drumRing.position.y = 6.22;
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(4.05, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
  mainDome.position.y = 6.18;
  mainDome.castShadow = true;
  // Golden meridian ribs arching across the museum dome
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.09, 0.065, 8, 28, Math.PI), brassMat);
    rib.position.y = 6.18;
    rib.rotation.y = (i / 8) * Math.PI;
    museum.add(rib);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 1.8, 12), brassMat);
  spire.position.y = 10.95;
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), brassMat);
  finialOrb.position.y = 11.45;

  // Flanking Twin Wing Domes (North & South Galleries: Turkish-Islamic Wing + Modern World Wing)
  for (const dz of [-5.2, 5.2]) {
    const sideDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.75, 24), warmStoneMat);
    sideDrum.position.set(0, 5.28, dz);
    const sideDome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
    sideDome.position.set(0, 5.62, dz);
    const sideFin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), brassMat);
    sideFin.position.set(0, 7.45, dz);
    museum.add(sideDrum, sideDome, sideFin);
  }

  // Grand Classical Colonnade Portico facing West courtyard + Inscribed Pediment Frieze ("BİLİM TARİHİ MÜZESİ")
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 7.6), warmStoneMat);
  porticoRoof.position.set(-5.7, 4.45, 0);
  const porticoTrim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 7.75), brassMat);
  porticoTrim.position.set(-5.7, 4.68, 0);

  // Classical triangular pediment & engraved museum inscription plaque
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-3.8, 0);
  pedShape.lineTo(3.8, 0);
  pedShape.lineTo(0, 1.35);
  pedShape.closePath();
  const pedGeom = new THREE.ExtrudeGeometry(pedShape, { depth: 0.42, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeom, warmStoneMat);
  pediment.rotation.y = -Math.PI / 2;
  pediment.position.set(-6.5, 4.72, 0);
  museum.add(pediment);

  // High-contrast gilded inscription sign on portico architrave
  if (typeof document !== 'undefined') {
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 96;
    const sctx = sc.getContext('2d');
    sctx.fillStyle = '#131a29';
    sctx.fillRect(0, 0, 512, 96);
    sctx.strokeStyle = '#eab308';
    sctx.lineWidth = 4;
    sctx.strokeRect(4, 4, 504, 88);
    sctx.fillStyle = '#fef3c7';
    sctx.font = '800 32px system-ui, -apple-system, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('BİLİM TARİHİ MÜZESİ', 256, 48);
    const signTex = new THREE.CanvasTexture(sc);
    if (THREE.SRGBColorSpace) signTex.colorSpace = THREE.SRGBColorSpace;
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.92),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signPlane.rotation.y = -Math.PI / 2;
    signPlane.position.set(-6.96, 4.46, 0);
    museum.add(signPlane);
  }

  // Grand ceremonial entrance stairs + 4 columns with warm uplighting glow halos
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1 + st * 0.45, 0.16, 7.2), stoneMat);
    step.position.set(-6.9 - st * 0.38, 0.42 - st * 0.14, 0);
    museum.add(step);
  }
  const uplightMats = [];
  for (const cz of [-3.2, -1.6, 1.6, 3.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 3.9, 16), stoneMat);
    col.position.set(-6.4, 2.45, cz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.56), brassMat);
    cap.position.set(-6.4, 4.35, cz);
    const uplightMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    uplightMats.push(uplightMat);
    const uplight = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.8, 14, 1, true), uplightMat);
    uplight.position.set(-6.4, 1.9, cz);
    museum.add(col, cap, uplight);
  }

  // Observatory Dome Shutter Slit + Rotating Golden Constellation Ring + Skyward Astronomy Beam
  const obsSlit = new THREE.Mesh(
    new THREE.TorusGeometry(4.12, 0.16, 8, 28, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.75 })
  );
  obsSlit.position.y = 6.18;
  obsSlit.rotation.y = Math.PI * 0.25;
  const constRing = new THREE.Group();
  constRing.position.y = 7.45;
  const eclRing = new THREE.Mesh(new THREE.TorusGeometry(4.95, 0.055, 8, 56), brassMat);
  eclRing.rotation.x = Math.PI / 2 - 0.18;
  constRing.add(eclRing);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let si = 0; si < 12; si++) {
    const a = (si / 12) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
    star.position.set(Math.cos(a) * 4.95, Math.sin(a) * Math.sin(0.18) * 4.95, Math.sin(a) * Math.cos(0.18) * 4.95);
    constRing.add(star);
  }
  const skyBeamMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.52, 22.0, 16, 1, true), skyBeamMat);
  skyBeam.position.set(0, 21.8, 0);
  museum.add(obsSlit, constRing, skyBeam);

  museum.add(podium, mainHall, drum, drumRing, mainDome, spire, finialOrb, porticoRoof, porticoTrim);
  g.add(museum);

  // FORECOURT REFLECTING WATER POOL & CEREMONIAL TORCH/LANTERN COLUMNS (between colonnade and astrolabe)
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 6.4), warmStoneMat);
  poolRim.position.set(-1.3, 0.38, 0);
  const poolWater = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.16, 6.02),
    THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.05, metalness: 0.2, clearcoat: 1.0, transparent: true, opacity: 0.78 })
      : new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.08 })
  );
  poolWater.position.set(-1.3, 0.44, 0);
  g.add(poolRim, poolWater);

  const lanternMats = [];
  for (const [lx, lz] of [[-1.3, -3.55], [-1.3, 3.55], [-9.2, -2.1], [-9.2, 2.1]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.35, 10), brassMat);
    post.position.set(lx, 1.48, lz);
    const lMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    lanternMats.push(lMat);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), lMat);
    orb.position.set(lx, 2.75, lz);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.22, depthWrite: false })
    );
    halo.position.set(lx, 2.75, lz);
    g.add(post, orb, halo);
  }

  // COURTYARD MONUMENT 1: Monumental Rotating Brass Armillary Sphere / Astrolabe (Uluğ Bey & Ali Kuşçu Tribute)
  const astro = new THREE.Group();
  astro.position.set(-5.6, 0.34, 0);
  const aBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.68, 0.65, 24), warmStoneMat);
  aBase.position.y = 0.325;
  const aStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.25, 16), brassMat);
  aStand.position.y = 1.22;
  const sphereGrp = new THREE.Group();
  sphereGrp.position.y = 2.95;
  const rEq = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 12, 40), brassMat);
  rEq.rotation.x = Math.PI / 2 - 0.38;
  const rMer = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.075, 12, 40), brassMat);
  const rEcl = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.065, 10, 36), accentMat);
  rEcl.rotation.y = Math.PI / 3;
  rEcl.rotation.x = 0.45;
  const earthCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.22, metalness: 0.35 })
  );
  sphereGrp.add(rEq, rMer, rEcl, earthCore);
  astro.add(aBase, aStand, sphereGrp);
  g.add(astro);
  if (animState) {
    animState.centrifugeArms.push(sphereGrp);
  }

  // COURTYARD MONUMENT 2: Al-Jazari Hydraulic Water Wheel Pavilion (South-West Garden)
  const jazari = new THREE.Group();
  jazari.position.set(-8.0, 0.34, 7.6);
  const jBasin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 2.4), warmStoneMat);
  jBasin.position.y = 0.275;
  const jWater = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.42, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.08, transparent: true, opacity: 0.68 })
  );
  jWater.position.y = 0.38;
  const jWheel = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 10, 28), brassMat);
  jWheel.position.set(0, 1.45, 0);
  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 0.28), brassMat);
    spoke.rotation.z = (s * Math.PI) / 6;
    jWheel.add(spoke);
  }
  jazari.add(jBasin, jWater, jWheel);
  g.add(jazari);
  if (animState) {
    animState.turbines.push(jWheel);
  }

  // COURTYARD MONUMENT 3: Outdoor Sundial (Güneş Saati — tracks Day/Dusk/Night lighting!) (North-West Garden)
  const sundial = new THREE.Group();
  sundial.position.set(-8.0, 0.34, -7.6);
  const sdBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.32, 28), warmStoneMat);
  sdBase.position.y = 0.16;
  const sdFace = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.06, 28), stoneMat);
  sdFace.position.y = 0.35;
  const sdRim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 8, 32), brassMat);
  sdRim.rotation.x = Math.PI / 2;
  sdRim.position.y = 0.38;
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.26), brassMat);
    tick.position.set(Math.sin(a) * 1.28, 0.39, Math.cos(a) * 1.28);
    tick.rotation.y = a;
    sundial.add(tick);
  }
  const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.45, 4), brassMat);
  gnomon.position.set(0, 0.98, 0);
  gnomon.rotation.z = -0.45;
  const sdShadowPivot = new THREE.Group();
  sdShadowPivot.position.y = 0.395;
  const sdShadow = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.015, 1.25),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.55 })
  );
  sdShadow.position.z = 0.62;
  sdShadowPivot.add(sdShadow);
  sundial.add(sdBase, sdFace, sdRim, gnomon, sdShadowPivot);
  g.add(sundial);

  // COURTYARD MONUMENT 4: Uluğ Bey Monumental Marble Meridian Sextant (North-Center Garden)
  const sextant = new THREE.Group();
  sextant.position.set(-2.4, 0.34, -8.2);
  const sxBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 1.4), warmStoneMat);
  sxBase.position.y = 0.175;
  const sxArc = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.18, 10, 28, Math.PI * 0.58), stoneMat);
  sxArc.position.set(0, 1.95, 0);
  sxArc.rotation.z = Math.PI * 1.18;
  const sxScale = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.055, 8, 28, Math.PI * 0.58), brassMat);
  sxScale.position.set(0, 1.95, 0);
  sxScale.rotation.z = Math.PI * 1.18;
  const sxPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.35, 0.42), warmStoneMat);
  sxPillar.position.set(-1.35, 1.32, 0);
  sextant.add(sxBase, sxArc, sxScale, sxPillar);
  g.add(sextant);

  // COURTYARD MONUMENT 5: Outdoor Foucault Pendulum Pavilion (South-Center Garden)
  const foucault = new THREE.Group();
  foucault.position.set(-2.4, 0.34, 8.2);
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.34, 24), warmStoneMat);
  fBase.position.y = 0.17;
  const fRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 8, 28), brassMat);
  fRing.rotation.x = Math.PI / 2;
  fRing.position.y = 0.36;
  for (let pi = 0; pi < 3; pi++) {
    const a = (pi / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.25, 10), brassMat);
    leg.position.set(Math.cos(a) * 0.85, 1.85, Math.sin(a) * 0.85);
    leg.rotation.z = Math.cos(a) * 0.24;
    leg.rotation.x = -Math.sin(a) * 0.24;
    foucault.add(leg);
  }
  const fCrown = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 20), brassMat);
  fCrown.rotation.x = Math.PI / 2;
  fCrown.position.y = 3.38;
  const fPendPivot = new THREE.Group();
  fPendPivot.position.y = 3.35;
  const fWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.55, 6), brassMat);
  fWire.position.y = -1.28;
  const fBob = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), brassMat);
  fBob.position.y = -2.56;
  fPendPivot.add(fWire, fBob);
  foucault.add(fBase, fRing, fCrown, fPendPivot);
  g.add(foucault);

  // STROLLING COURTYARD VISITORS / STUDENTS admiring the outdoor science garden
  const visitorColors = [0x38bdf8, 0xf59e0b, 0x34d399, 0xa78bfa, 0xf472b6, 0x60a5fa];
  const visitors = [];
  for (let vi = 0; vi < 6; vi++) {
    const vg = new THREE.Group();
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.20, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: visitorColors[vi], roughness: 0.65 })
    );
    coat.position.y = 0.56;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 })
    );
    head.position.y = 1.06;
    vg.add(coat, head);
    g.add(vg);
    visitors.push({
      mesh: vg,
      cx: vi < 3 ? -5.6 : -5.0,
      cz: vi < 3 ? 0 : (vi % 2 === 0 ? -7.6 : 7.6),
      rx: vi < 3 ? 3.2 : 2.35,
      rz: vi < 3 ? 3.2 : 2.15,
      angle: (vi / 6) * Math.PI * 2,
      speed: (vi % 2 === 0 ? 1 : -1) * (0.28 + (vi % 3) * 0.08)
    });
  }

  // Register live exterior animation updater (sundial shadow, Foucault pendulum, constellation halo, night beam & visitors!)
  if (animState && Array.isArray(animState.customUpdaters)) {
    animState.customUpdaters.push((dt, elapsed, lightMode) => {
      constRing.rotation.y += dt * 0.22;
      fPendPivot.rotation.z = Math.sin(elapsed * 1.85) * 0.34;
      fPendPivot.rotation.y = elapsed * 0.06;

      // Sundial shadow responds to Day / Dusk / Night city lighting mode
      const targetShadowRot = lightMode === 'dusk' ? 1.15 : lightMode === 'night' ? 2.2 : -0.35 + Math.sin(elapsed * 0.12) * 0.22;
      sdShadowPivot.rotation.y += (targetShadowRot - sdShadowPivot.rotation.y) * Math.min(1, dt * 2.5);
      sdShadow.material.opacity = lightMode === 'night' ? 0.14 : 0.55;

      // Architectural uplighting & observatory skybeam glow brighter at dusk/night
      const nightGlow = lightMode === 'night' ? 0.44 : lightMode === 'dusk' ? 0.30 : 0.10;
      skyBeamMat.opacity = nightGlow * 0.72 + Math.sin(elapsed * 2.1) * 0.03;
      for (const um of uplightMats) um.opacity = nightGlow;
      glassMat.emissiveIntensity = lightMode === 'night' ? 0.72 : lightMode === 'dusk' ? 0.45 : 0.18;

      // Courtyard visitors strolling calmly around the outdoor scientific monuments
      for (const v of visitors) {
        v.angle += dt * v.speed;
        const vx = v.cx + Math.cos(v.angle) * v.rx;
        const vz = v.cz + Math.sin(v.angle) * v.rz;
        const dx = -Math.sin(v.angle) * v.rx * Math.sign(v.speed);
        const dz = Math.cos(v.angle) * v.rz * Math.sign(v.speed);
        v.mesh.position.set(vx, 0.34 + Math.abs(Math.sin(elapsed * 6.0 + v.angle)) * 0.035, vz);
        v.mesh.rotation.y = Math.atan2(dx, dz);
      }
    });
  }

  // Connecting Classical Stone-Arch Bridge westward across the East Tram Boulevard (x = +82 .. +63)
  const bridgeLen = 19.0;
  const bridge = new THREE.Group();
  bridge.position.set(-W * 0.5 - bridgeLen * 0.5 + 0.5, 0.14, 0);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.28, 3.6), archMats.asphalt);
  const bTrimN = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.38, 0.26), stoneMat);
  bTrimN.position.set(0, 0.08, -1.85);
  const bTrimS = bTrimN.clone();
  bTrimS.position.z = 1.85;
  const bArch = new THREE.Mesh(new THREE.TorusGeometry(bridgeLen * 0.44, 0.24, 10, 36, Math.PI), brassMat);
  bArch.position.set(0, 0.1, 0);
  for (const px of [-6.0, 0, 6.0]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 3.3), archMats.darkConcrete);
    pier.position.set(px, -0.95, 0);
    bridge.add(pier);
  }
  bridge.add(bDeck, bTrimN, bTrimS, bArch);
  g.add(bridge);

  // Perimeter golden-amber accent trim
  const accentTrim = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.3, 0.09, D + 0.3),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.45, emissive: accentHex, emissiveIntensity: 0.35 })
  );
  accentTrim.position.y = 0.16;
  g.add(accentTrim);

  return { group: g, accentTrim, width: W, depth: D };
}
