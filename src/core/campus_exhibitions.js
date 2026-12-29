import { createTurkishNarratorController } from './turkish_narrator.js';
import { ensureThree } from './three_loader.js';

// 3B Lise Kampüsü ve Bilim & Teknoloji Vadisi — Benzersiz 3B Ultragerçekçi Sergi Salonları
// Bilim İnsanları Müzesi, Bilim Eserleri Müzesi, Türkiye Uzay Ajansı, Türkiye Yüzyılı Teknoloji Merkezi ve
// Deneyap Atölyesi ile sıfır çakışma: yalnızca bu 4 ana merkezde bulunmayan
// özgün bilim/mühendislik düzenekleri zengin küratöryel içerikle sergilenir.

function resolveAssetUrl(relPath) {
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || '';
    if (base) return new URL(relPath, base).href;
  } catch (_) {}
  return relPath;
}

export const CAMPUS_EXHIBITIONS = Object.freeze({
  metrology: {
    id: 'metrology',
    wing: 'Bilim Lisesi · Ölçüm Kanadı',
    title: 'Ölçüm ve Metroloji Sergisi',
    subtitle: 'SI temel birimlerinin doğa sabitlerine dayanan hikayesi ve hassas ölçüm düzenekleri.',
    accent: '#2DD4BF',
    roomTint: 0x0b141a,
    exhibits: [
      {
        era: '2019 · BIPM',
        tag: 'Kütle Standardı',
        title: 'Kibble Terazisi ve Planck Sabiti',
        image: 'assets/exhibits/kibble-balance.jpg',
        metrics: ['h = 6,626×10⁻³⁴ J·s', 'TÜBİTAK UME', 'Elektromanyetik Denge'],
        story: '130 yıl boyunca Paris’teki platin-iridyum silindire bağlı kalan kilogram tanımı, 20 Mayıs 2019’dan beri evrensel Planck sabitine dayanıyor. Kibble terazisi, yerçekimi kuvvetini elektromanyetik kuvvetle dengeleyerek kütleyi dünyanın her yerinde aynı doğrulukla yeniden üretilebilir hâle getiriyor.',
        howItWorks: [
          'Tartım modunda bobinden geçen I akımı, B manyetik alanında m·g ağırlığını tam dengeleyen elektromanyetik kuvveti üretir.',
          'Hız modunda aynı bobin sabit v hızıyla hareket ettirilir ve uçlarında indüklenen U gerilimi hassas biçimde ölçülür.',
          'İki denklem birleştirildiğinde B·L geometrik faktörü sadeleşir; mekanik güç (m·g·v) elektriksel güce (U·I) eşitlenir.'
        ],
        principle: 'm · g · v = U · I',
        principleNote: 'm: kütle (kg) · g: yerçekimi ivmesi (m/s²) · v: bobin hızı (m/s) · U: indüklenen gerilim (V) · I: bobin akımı (A)',
        specs: [
          ['Sabit Dayanağı', 'Planck sabiti h = 6,62607015×10⁻³⁴ J·s (kesin)'],
          ['Bağıl Belirsizlik', '≈ 10⁻⁸ (1 kg’da ~10 mikrogram hassasiyet)'],
          ['Çalışma Ortamı', 'Yüksek vakum ve titreşim yalıtımlı mermer kaide'],
          ['Elektriksel Referans', 'Josephson gerilim + Kuantum Hall direnç standardı']
        ],
        turkiyeConnection: 'Gebze’deki TÜBİTAK Ulusal Metroloji Enstitüsü (UME), Türkiye’nin ulusal kütle standartlarını koruyor ve kendi Kibble terazisi projesiyle SI birimlerinin yeni tanımına doğrudan katkı sunuyor.',
        didYouKnow: 'Kibble terazisinde 1 kilogramlık bir kütlenin ölçüm belirsizliği, tek bir kirpik telinin kütlesinin yaklaşık yüzde biri kadardır.',
        curriculum: '9. Sınıf · Fizik Bilimi ve Kariyer Keşfi (SI Temel Birimleri) · 11. Sınıf · Elektromanyetik İndüksiyon',
        simCode: 'FİZ.11.2.11',
        simLabel: '11. Sınıf · İndüksiyon Akımı ve Gerilimi',
        quiz: {
          question: 'Kibble terazisinde hem tartım hem de hız modunun kullanılmasının temel amacı nedir?',
          options: [
            'Bobin uzunluğu ve manyetik alan (B·L) belirsizliğini denklemden sadeleştirmek',
            'Yerçekimi ivmesini (g) sıfırlamak',
            'Ölçümü yalnızca düşük sıcaklıklarda yapabilmek'
          ],
          correct: 0,
          explain: 'İki mod birleştirildiğinde ölçülmesi zor olan B·L çarpımı birbirini götürür; geriye yalnızca yüksek hassasiyetle ölçülebilen U, I, v ve g kalır.'
        },
        speech: 'Kibble Terazisi ve Planck Sabiti. 2019 yılından bu yana kilogram, Paris’teki metal bir silindir yerine evrensel Planck sabitine dayalı elektromanyetik kuvvet dengesiyle tanımlanıyor. Kibble terazisi önce kütlenin ağırlığını bobindeki akımla dengeler, ardından bobini sabit hızla hareket ettirip indüklenen gerilimi ölçerek mekanik gücü elektriksel güce eşitler. Türkiye’de ulusal kütle standartları Gebze’deki TÜBİTAK Ulusal Metroloji Enstitüsü tarafından korunmaktadır.'
      },
      {
        era: '1967 · Atomik Zaman',
        tag: 'Zaman Standardı',
        title: 'Sezyum-133 Atom Saati',
        image: 'assets/exhibits/atomic-clock.jpg',
        metrics: ['9.192.631.770 Hz', '300 Milyon Yılda <1 s', 'GPS Senkronizasyonu'],
        story: 'Dünya’nın kendi ekseni etrafındaki dönüşü gelgitler ve yer kabuğu hareketleriyle milisaniyeler düzeyinde değişir. Bu yüzden 1967’de saniye, doğanın hiç şaşmayan kuantum sarkacı olan Sezyum-133 atomunun mikrodalga geçiş frekansına bağlandı.',
        howItWorks: [
          'Sezyum-133 atomları vakum tüpünde lazerlerle soğutulur veya demet hâlinde mikrodalga oyuğuna yönlendirilir.',
          'Mikrodalga kaynağının frekansı atomun iki aşırı ince enerji düzeyi arasındaki rezonansa (9.192.631.770 Hz) kilitlenir.',
          'Dedektör maksimum geçiş sayısını yakaladığında kuvars osilatör bu atomik referansa göre sürekli düzeltilir.'
        ],
        principle: 'ΔE = h · f',
        principleNote: 'ΔE: enerji düzeyleri farkı (J) · h: Planck sabiti (J·s) · f: rezonans frekansı (9.192.631.770 Hz)',
        specs: [
          ['Geçiş Frekansı', '9.192.631.770 Hz (mikrodalga bandı)'],
          ['Zaman Kararlılığı', 'Modern fıskiye saatlerde ~300 milyon yılda <1 s'],
          ['Kritik Kullanım', 'Uydu navigasyonu (GNSS), 5G şebekeleri, finans'],
          ['Bağıl Hata Etkisi', '1 mikrosaniye sapma → ~300 m konum hatası']
        ],
        turkiyeConnection: 'TÜBİTAK UME Zaman ve Frekans Laboratuvarı’ndaki atomik saat kümesi, Türkiye’nin ulusal zaman referansını üretir ve Uluslararası Eşgüdümlü Evrensel Zaman (UTC) hesabına düzenli veri gönderir.',
        didYouKnow: 'GPS uydularındaki atom saatleri, yörüngedeki daha zayıf kütleçekimi ve yüksek hız nedeniyle Genel ve Özel Görelilik düzeltmesi yapılmasa günde yaklaşık 11 kilometre konum hatası üretirdi.',
        curriculum: '9. Sınıf · Temel Büyüklükler ve Ölçme · 12. Sınıf · Atom Fiziğine Giriş ve Kuantum Enerji Düzeyleri',
        simCode: 'FİZ.9.2.1',
        simLabel: '9. Sınıf · Temel ve Türetilmiş Nicelikler',
        quiz: {
          question: 'Uydu konumlandırma sisteminde saat 1 mikrosaniye (10⁻⁶ s) kayarsa, ışık hızıyla mesafe hesabında yaklaşık ne kadar hata oluşur?',
          options: [
            'Yaklaşık 3 milimetre',
            'Yaklaşık 300 metre',
            'Yaklaşık 30 kilometre'
          ],
          correct: 1,
          explain: 'Işık boşlukta c ≈ 3×10⁸ m/s hızla ilerler; Δx = c · Δt = 3×10⁸ × 10⁻⁶ = 300 metre konum hatası doğar.'
        },
        speech: 'Sezyum 133 Atom Saati. Dünya’nın dönüş hızı zaman içinde çok küçük dalgalanmalar gösterdiği için 1967’de bir saniye, Sezyum 133 atomunun iki enerji düzeyi arasındaki 9 milyar 192 milyon 631 bin 770 mikrodalga salınım süresi olarak tanımlandı. Uydu konumlandırma sistemleri, telekomünikasyon ağları ve bilimsel gözlemevleri bu atomik zamana dayanır; yalnızca bir mikrosaniyelik saat sapması konumda yaklaşık 300 metrelik hataya yol açar.'
      },
      {
        era: '1983 · Optik Uzunluk',
        tag: 'Uzunluk Standardı',
        title: 'Lazer İnterferometre ve Metre',
        image: 'assets/exhibits/laser-interferometer.jpg',
        metrics: ['c = 299.792.458 m/s', 'Nanometre Hassasiyet', 'Girişim Saçakları'],
        story: '1983’ten itibaren metre, fiziksel bir çubukla değil, ışığın boşlukta sabit olan hızıyla tanımlanır. Michelson tipi lazer interferometreler, dalga boyu bilinen lazer ışığını iki kola ayırıp yeniden birleştirerek nanometre ölçeğinde uzunluk değişimlerini sayar.',
        howItWorks: [
          'Kararlı bir He-Ne lazer demeti yarı geçirgen ayna ile sabit referans kolu ve hareketli ölçüm kolu olmak üzere ikiye bölünür.',
          'İki koldaki aynalardan yansıyan ışınlar tekrar birleştiğinde yol farkına göre yapıcı (parlak) veya yıkıcı (karanlık) girişim oluşturur.',
          'Ölçüm aynası her λ/2 (~316 nm) kaydığında dedektörden bir tam saçak geçer; faz analiziyle nanometre altı hassasiyet elde edilir.'
        ],
        principle: 'ΔL = N · (λ / 2)',
        principleNote: 'ΔL: ayna yer değiştirmesi (m) · N: sayılan girişim saçağı adedi · λ: lazer dalga boyu (He-Ne için 632,8 nm)',
        specs: [
          ['Işık Hızı Sabiti', 'c = 299.792.458 m/s (kesin SI değeri)'],
          ['Tipik Lazer Kaynağı', 'İyot kararlı He-Ne lazer (λ = 632,8 nm)'],
          ['Çözünürlük', 'Faz interpolasyonu ile < 1 nanometre'],
          ['Endüstriyel Kullanım', 'Yarı iletken litografi, CNC kalibrasyonu, optik yüzey testi']
        ],
        turkiyeConnection: 'TÜBİTAK UME Boyutsal Metroloji Laboratuvarı, savunma sanayii ve hassas makine imalatında kullanılan mastar blokları ve koordinat ölçüm makinelerini lazer interferometrelerle kalibre eder.',
        didYouKnow: 'Lazer interferometrinin dev ölçekli versiyonu olan LIGO gözlemevi, 4 kilometrelik kollarında bir proton çapının on binde biri kadar uzay-zaman gerilmesini ölçerek kütleçekim dalgalarını saptadı.',
        curriculum: '10. Sınıf · Optik ve Işığın Doğası · 12. Sınıf · Dalga Mekaniği ve Işıkta Girişim',
        simCode: 'FİZ.12.3.3',
        simLabel: '12. Sınıf · Işıkta Girişim ve Çift Yarık Deneyi',
        quiz: {
          question: 'Michelson lazer interferometresinde hareketli ayna dalga boyunun yarısı (λ/2) kadar kaydırıldığında dedektörde ne gözlenir?',
          options: [
            'Girişim deseni tam 1 saçak kayar',
            'Lazer ışığı tamamen söner ve geri dönmez',
            'Işığın frekansı iki katına çıkar'
          ],
          correct: 0,
          explain: 'Işık aynaya gidip döndüğü için toplam optik yol farkı 2·(λ/2) = λ değişir; bu da dedektörde tam 1 girişim saçağı geçişi demektir.'
        },
        speech: 'Lazer İnterferometre ve Metrenin Tanımı. 1983’ten beri bir metre, ışığın boşlukta saniyenin 299 milyon 792 bin 458’de birinde aldığı mesafedir. Lazer interferometre, ışığı iki kola ayırıp aynalardan yansıtarak yeniden birleştirir; ayna dalga boyunun yalnızca yarısı kadar kaydığında dedektörden bir girişim saçağı geçer. Bu yöntemle nanometre ölçeğinde hassas kalibrasyonlar yapılır.'
      },
      {
        era: '2019 · Boltzmann Sabiti',
        tag: 'Sıcaklık Standardı',
        title: 'Suyun Üçlü Nokta Hücresi ve Boltzmann Termometrisi',
        image: 'assets/exhibits/metrology-triple-point.jpg',
        metrics: ['273,16 K (0,01 °C)', 'k_B Sabiti', 'TÜBİTAK UME'],
        story: 'Mutlak sıcaklık birimi Kelvin, uzun yıllar saf suyun katı, sıvı ve gaz hâllerinin aynı anda dengede bulunduğu üçlü noktaya (0,01 °C = 273,16 K) dayanarak tanımlandı. 2019 güncellemesiyle kelvin evrensel Boltzmann sabitine (k_B) bağlanmış olsa da, suyun üçlü nokta hücresi hâlâ dünyadaki en kararlı birincil kalibrasyon referansıdır.',
        howItWorks: [
          'Hava boşaltılmış borosilikat cam hücreye yalnızca ultra saf, gazdan arındırılmış su doldurulur ve iç oyuğun çevresinde ince bir buz mantosu oluşturulur.',
          'Buz, sıvı su ve su buharı tam dengeye ulaştığında hücre içindeki sıcaklık dış ortamdan bağımsız olarak 273,16 K değerinde kilitlenir.',
          'Platin direnç termometresi (SPRT) merkezi oyuğa yerleştirilir; elektriksel direnç ölçümü milikelvinin onda biri (0,1 mK) hassasiyetle kalibre edilir.'
        ],
        principle: 'E_ort = (3 / 2) · k_B · T',
        principleNote: 'E_ort: tanecik başına ortalama öteleme kinetik enerjisi (J) · k_B = 1,380649×10⁻²³ J/K · T: mutlak sıcaklık (K)',
        specs: [
          ['Üçlü Nokta Değeri', 'T = 273,16 K (0,01 °C) · Buhar basıncı ≈ 611,657 Pa'],
          ['Sabit Dayanağı', 'Boltzmann sabiti k_B = 1,380649×10⁻²³ J/K (kesin)'],
          ['Tekrarlanabilirlik', '±0,0001 K (yaklaşık 100 mikrokelvin kararlılık)'],
          ['Kalibrasyon Aracı', 'Standart Platin Direnç Termometresi (SPRT)']
        ],
        turkiyeConnection: 'Gebze’deki TÜBİTAK UME Sıcaklık Laboratuvarı, kendi ürettiği ve uluslararası karşılaştırmalarda doğruladığı üçlü nokta hücreleriyle Türkiye’deki sağlık, havacılık ve sanayi termometrelerinin izlenebilir kalibrasyonunu sağlar.',
        didYouKnow: 'Suyun donma noktası atmosfer basıncı ve çözünmüş hava nedeniyle milidereceler düzeyinde sapabilir; oysa üçlü nokta hücresi kapalı bir vakum kabı olduğu için dış basınç değişimlerinden etkilenmez.',
        curriculum: '9. Sınıf · Isı ve Sıcaklık (Termometre Ölçekleri ve Kelvin) · 11. Sınıf · Kinetik Teori',
        scientistId: 'kelvin',
        scientistLabel: 'Lord Kelvin',
        simCode: 'FİZ.9.4.2-zengin',
        simLabel: '9. Sınıf · Termometre Ölçeklendirme',
        quiz: {
          question: 'Sıcaklık kalibrasyonunda buz-su karışımı yerine vakumlanmış suyun üçlü nokta hücresinin tercih edilmesinin temel nedeni nedir?',
          options: [
            'Buz, sıvı su ve su buharının tek bir benzersiz basınç ve sıcaklıkta (273,16 K) dış ortamdan bağımsız dengede olması',
            'Üçlü noktada suyun elektriksel olarak yalıtkandan metale dönüşmesi',
            'Suyun üçlü noktasının yalnızca 100 °C üzerinde gerçekleşmesi'
          ],
          correct: 0,
          explain: 'Gibbs faz kuralına göre üç fazın bir arada dengede bulunabildiği tek nokta sabittir; kapalı hücrede çözünmüş gaz ve dış hava basıncı sapmaları tamamen ortadan kalkar.'
        },
        speech: 'Suyun Üçlü Nokta Hücresi ve Boltzmann Termometrisi. Saf suyun buz, sıvı ve buhar hâllerinin aynı anda dengede bulunduğu tek sıcaklık 273 virgül 16 Kelvin yani sıfır virgül sıfır bir santigrat derecedir. Vakumlu cam hücre dış basınçtan etkilenmediği için laboratuvar termometreleri bu referansla milikelvinin altında doğrulukla kalibre edilir. 2019’dan beri Kelvin, doğrudan Boltzmann sabitine bağlıdır.'
      },
      {
        era: '1980 · Kuantum Direnç',
        tag: 'Elektrik Standardı',
        title: 'Kuantum Hall Direnç Standardı ve Josephson Gerilimi',
        image: 'assets/exhibits/metrology-quantum-hall.jpg',
        metrics: ['R_K = h / e²', '25.812,807 Ω', 'TÜBİTAK UME'],
        story: 'Klasik metal dirençler sıcaklık, yaşlanma ve geometrik kusurlar nedeniyle zamanla kayar. 1980’de keşfedilen Kuantum Hall Etkisi ise çok soğuk ve güçlü manyetik alandaki iki boyutlu elektron gazının direncini yalnızca Planck sabiti (h) ve elektron yüküne (e) bağlı değişmez basamaklara kilitler.',
        howItWorks: [
          'Galyum arsenür (GaAs) veya grafen yarı iletken yonga, kriyostat içinde birkaç Kelvin sıcaklığa ve 8–12 Tesla manyetik alana yerleştirilir.',
          'Elektronlar Landau enerji düzeylerinde kuantumlaşır; Hall direnci R_H = h / (i·e²) şeklinde tam sayılı keskin platolar oluşturur.',
          'Josephson gerilim standardıyla birlikte kullanıldığında amper, ohm ve volt hiçbir fiziksel cisme bağlı olmadan kuantum sabitleriyle yeniden üretilir.'
        ],
        principle: 'R_K = h / e² ≈ 25.812,807 Ω',
        principleNote: 'R_K: von Klitzing sabiti (Ω) · h: Planck sabiti (J·s) · e: temel yük (1,602176634×10⁻¹⁹ C) · i: tam sayı',
        specs: [
          ['Temel Sabitler', 'h = 6,626×10⁻³⁴ J·s ve e = 1,602×10⁻¹⁹ C'],
          ['Ölçüm Belirsizliği', '≈ 10⁻⁹ (milyarda bir mertebesinde tekrarlanabilirlik)'],
          ['Çalışma Koşulu', 'T ≤ 4,2 K (sıvı helyum) · B ≈ 8–12 Tesla'],
          ['Eşlik Eden Standart', 'Josephson eklemi gerilim standardı (K_J = 2e / h)']
        ],
        turkiyeConnection: 'TÜBİTAK UME Elektromanyetik Metroloji Laboratuvarı, ulusal direnç ve gerilim standartlarını Kuantum Hall ve Josephson düzenekleriyle koruyarak yüksek hassasiyetli test cihazlarına ve Kibble terazisine referans sağlar.',
        didYouKnow: '1985 Nobel Fizik Ödülü’nü getiren Kuantum Hall direnci yongası ne kadar küçük ya da biçimi ne kadar düzensiz olursa olsun, kuantum platosundaki direnç değeri milyarda bir düzeyinde birebir aynı çıkar.',
        curriculum: '10. Sınıf · Elektrik Akımı ve Direnç · 11. Sınıf · Manyetik Alanda Hareket Eden Yükler · 12. Sınıf · Kuantum',
        simCode: 'FİZ.10.3.3-zengin',
        simLabel: '10. Sınıf · Sıcaklık ve Direnç Renk Kodları',
        quiz: {
          question: 'Kuantum Hall direnç standardını klasik metal tel dirençlerden üstün kılan temel özellik nedir?',
          options: [
            'Direnç değerinin tel boyutundan bağımsız olarak yalnızca evrensel sabitlere (h/e²) kilitlenmesi',
            'Oda sıcaklığında hiç manyetik alan gerektirmeden çalışması',
            'Direnç değerinin zamana bağlı olarak sürekli büyümesi'
          ],
          correct: 0,
          explain: 'R_H = h / (i·e²) bağıntısı geometrik kusurlardan bağımsızdır; bu yüzden dünyanın her laboratuvarında aynı temel sabitlere dayalı özdeş ohm standardı üretilebilir.'
        },
        speech: 'Kuantum Hall Direnç Standardı. İki boyutlu elektron katmanı sıvı helyum sıcaklığında güçlü bir manyetik alana konduğunda elektriksel direnç sürekli değil, yalnızca Planck sabiti ve elektron yüküne bağlı keskin basamaklar hâlinde değişir. Böylece ohm birimi metal bir telden bağımsız olarak doğa sabitleriyle dünyanın her yerinde aynı hassasiyetle üretilebilir.'
      }
    ]
  },

  hydro: {
    id: 'hydro',
    wing: 'Bilim Lisesi · Dalga Havuzu',
    title: 'Dalga Havuzu ve Kıyı Fiziği Sergisi',
    subtitle: 'Su dalgalarının girişim-kırınım fiziği ve kıyı mühendisliği dalgakıran deney kanalları.',
    accent: '#38BDF8',
    roomTint: 0x091622,
    exhibits: [
      {
        era: 'Su Dalgaları',
        tag: 'Kırılma & Girişim',
        title: 'Dalga Tankı: Girişim, Kırınım ve Odaklanma',
        image: 'assets/exhibits/wave-tank.jpg',
        metrics: ['λ = v / f', 'Yapıcı & Yıkıcı Girişim', 'Su Yüzeyi Dalgaları'],
        story: 'Dalga tankı, ışık ve ses gibi gözle görülmeyen dalga olaylarını su yüzeyinde çıplak gözle izlememizi sağlayan klasik ama güçlü bir fizik düzeneğidir. İki eşfazlı kaynak su yüzeyinde kararlı düğüm ve karın hiperbolleri çizerken, dar engeller kırınımı açıkça ortaya koyar.',
        howItWorks: [
          'Üstten stroboskopik ışıkla aydınlatılan sığ su tankında motorlu titreşim uçları sabit f frekansında dairesel veya doğrusal dalgalar üretir.',
          'İki kaynaktan gelen tepe-tepe veya çukur-çukur noktaları yapıcı girişimle genliği büyütür; tepe-çukur noktaları birbirini sönümler.',
          'Doğrusal dalgalar dalga boyuyla kıyaslanabilir dar bir yarıktan (w ≤ λ) geçerken kenarlarda bükülerek dairesel dalgalara dönüşür.'
        ],
        principle: 'v = λ · f   ·   ΔS = n · λ (yapıcı)',
        principleNote: 'v: dalga yayılma hızı (m/s) · λ: dalga boyu (m) · f: kaynak frekansı (Hz) · ΔS: kaynaklara yol farkı (m)',
        specs: [
          ['Gözlenen Olaylar', 'Yansıma, kırılma, girişim, kırınım, Doppler kayması'],
          ['Kırınım Koşulu', 'Yarık genişliği w ≲ λ olduğunda belirginleşir'],
          ['Düğüm Çizgisi', 'Yol farkı ΔS = (n − 1/2) · λ olan durgun noktalar'],
          ['Optik Okuma', 'Tepe noktaları ince kenarlı mercek gibi ışığı odaklar']
        ],
        turkiyeConnection: 'Türkiye’deki fen liseleri ve üniversitelerin temel fizik laboratuvarlarında su dalgası tankı, 12. sınıf çift yarık girişim deneyine hazırlık aşamasında görsel köprü olarak kullanılır.',
        didYouKnow: 'Dalga tankında su tepecikleri üstten gelen ışığı odaklayarak tabanda parlak çizgiler, çukurlar ise dağıtarak koyu çizgiler oluşturur; yani gördüğümüz gölge deseni aslında bir mercek etkisidir.',
        curriculum: '10. Sınıf · Su Dalgaları · 12. Sınıf · Su Dalgalarında Kırınım ve Girişim',
        simCode: 'FİZ.12.3.2',
        simLabel: '12. Sınıf · Su Dalgalarında Girişim',
        quiz: {
          question: 'Doğrusal su dalgalarının bir yarıktan geçerken belirgin biçimde kırınıma uğraması için ne yapılabilir?',
          options: [
            'Yarık genişliği küçültülür veya su derinliği artırılarak dalga boyu büyütülür',
            'Kaynak frekansı çok artırılarak dalga boyu küçültülür',
            'Su tamamen boşaltılarak ortam katılaştırılır'
          ],
          correct: 0,
          explain: 'Kırınım λ/w oranı büyüdükçe belirginleşir; yarığı daraltmak (w↓) veya derinliği artırıp dalga boyunu büyütmek (λ↑) kırınımı artırır.'
        },
        speech: 'Dalga tankında girişim ve kırınım. Sığ bir su havuzunda iki eşfazlı kaynaktan yayılan dairesel dalgalar tepe tepeyle buluştuğunda güçlenir, tepe çukurla buluştuğunda birbirini sönümler ve kararlı düğüm çizgileri oluşur. Doğrusal dalgalar dalga boyuna yakın dar bir geçitten geçerken bükülerek kırınıma uğrar; bu deney ışığın ve sesin dalga doğasını çıplak gözle anlamamızı sağlar.'
      },
      {
        era: 'Kıyı Mühendisliği',
        tag: 'Sığ Su Dalgaları',
        title: 'Kıyıya Yaklaşan Dalgalar ve Tetrapod Dalgakıranlar',
        image: 'assets/exhibits/breakwater-flume.jpg',
        metrics: ['v = √(g · h)', 'Enerji Sönümü', 'Liman Koruması'],
        story: 'Açık denizden kıyıya ilerleyen dalgalar sığlaştıkça yavaşlar, sıkışır ve dikleşerek dev bir kinetik enerjiyle sahile vurur. Dört ayaklı beton tetrapod bloklar, bu enerjiyi düz bir duvar gibi geri yansıtmak yerine birbirine kenetlenen boşluklarında türbülansla sönümler.',
        howItWorks: [
          'Su derinliği h azaldıkça sığ su dalga hızı v = √(g·h) formülüne göre düşer; frekans değişmediği için dalga boyu λ kısalır.',
          'Enerji akısı korunmaya çalışırken dalga yüksekliği artar (sığlaşma) ve dalga dikliği kritik eşiği aşınca kırılır.',
          'Tetrapod blokların dört bacağı birbirine kenetlenerek gözenekli bir zırh tabakası oluşturur; giren su girdaplara bölünerek enerjisini kaybeder.'
        ],
        principle: 'v = √(g · h)   ·   E ∝ A²',
        principleNote: 'v: sığ su dalga hızı (m/s) · g: 9,81 m/s² · h: su derinliği (m) · E: birim alandaki dalga enerjisi · A: genlik (m)',
        specs: [
          ['Dalga Enerjisi', 'Genliğin karesiyle (A²) doğru orantılı artar'],
          ['Sığlaşma Etkisi', 'Derinlik ↓ → Hız ↓, Dalga boyu ↓, Yükseklik ↑'],
          ['Tetrapod Avantajı', 'Düz duvara kıyasla çok daha düşük yansıma ve aşma'],
          ['Deney Ölçeği', 'Hidrolik dalga kanallarında Froude benzerliği ile test']
        ],
        turkiyeConnection: 'Karadeniz ve Marmara kıyılarındaki limanların dalgakıran tasarımları, İTÜ ve ODTÜ’nün hidrolik dalga kanallarında ölçekli fırtına simülasyonlarıyla test edilerek mühendislik onayından geçirilir.',
        didYouKnow: 'Bir kıyı dalgasının yüksekliği 2 katına çıktığında taşıdığı enerji 2 değil tam 4 katına çıkar; bu yüzden fırtına dalgalarında birkaç metrelik artış liman yapıları için kritik önemdedir.',
        curriculum: '10. Sınıf · Su Dalgalarının Hızı ve Derinlik İlişkisi · Dalga Enerjisi',
        simCode: 'FİZ.10.4.5',
        simLabel: '10. Sınıf · Su Dalgalarında Yansıma ve Kırılma',
        quiz: {
          question: 'Derin ortamdan sığ kıyıya geçen bir su dalgasının frekansı (f) ve hızı (v) nasıl değişir?',
          options: [
            'Frekansı sabit kalır, hızı ve dalga boyu azalır',
            'Frekansı artar, hızı sabit kalır',
            'Hem frekansı hem hızı artar'
          ],
          correct: 0,
          explain: 'Frekans yalnızca kaynağa bağlı olduğundan sabit kalır; derinlik azaldığı için hız (v = √gh) ve dolayısıyla dalga boyu (λ = v/f) küçülür.'
        },
        speech: 'Kıyıya yaklaşan dalgalar ve tetrapod dalgakıranlar. Derin denizden sığ kıyıya geçen su dalgasının hızı düşer, dalga boyu kısalır ve yüksekliği artar. Dalga enerjisi genliğin karesiyle büyüdüğü için fırtına dalgaları kıyıda büyük yıkıcı güç taşır. Dört ayaklı tetrapod bloklar birbirine kenetlenip gözenekli bir yapı kurarak bu enerjiyi geri yansıtmak yerine türbülansla sönümler ve limanları korur.'
      },
      {
        era: 'Yenilenebilir Deniz',
        tag: 'Dalga Enerjisi',
        title: 'Salınımlı Su Sütunu (OWC): Dalga Enerjisinden Elektrik',
        image: 'assets/exhibits/hydro-wave-energy.jpg',
        metrics: ['Wells Türbini', 'P ∝ H² · T', 'Temiz Kıyı Gücü'],
        story: 'Kıyıya vuran okyanus ve deniz dalgaları devasa yenilenebilir mekanik enerji taşır. Salınımlı Su Sütunu (OWC) santrali, denize açık yarı batık bir beton hazne içinde yükselen ve alçalan su yüzeyini dev bir piston gibi kullanarak üstteki havayı türbinden geçirip elektriğe dönüştürür.',
        howItWorks: [
          'Gelen dalga hazne içindeki su sütununu yukarı ittiğinde, üstte sıkışan hava çıkış bacasından yüksek hızla dışarı püskürür.',
          'Dalga çekildiğinde su seviyesi düşer ve bu kez vakum etkisiyle dışarıdaki hava bacadan içeri emilir.',
          'Simetrik kanat profiline sahip Wells hava türbini, hava akışı ister dışarı ister içeri olsun daima aynı yönde dönerek jeneratörden kesintisiz elektrik üretir.'
        ],
        principle: 'P_dalga ≈ (ρ · g² / 64π) · H² · T',
        principleNote: 'P_dalga: birim dalga cephesi başına güç (W/m) · H: dalga yüksekliği (m) · T: dalga periyodu (s)',
        specs: [
          ['Türbin Tasarımı', 'Çift yönlü hava akışında tek yönlü dönen Wells türbini'],
          ['Dayanıklılık Avantajı', 'Hareketli türbin ve jeneratör tuzlu suyla hiç temas etmez'],
          ['Güç Bağımlılığı', 'Dalga yüksekliğinin karesi (H²) ve periyot (T) ile orantılı'],
          ['Uygulama Alanı', 'Mevcut liman dalgakıranlarına entegre edilebilir']
        ],
        turkiyeConnection: 'Karadeniz ve Ege kıyılarının dalga iklimi potansiyeli, üniversitelerimizin deniz teknolojisi ve enerji mühendisliği ekiplerince OWC ve şamandıra tipi dalga dönüştürücü modelleriyle haritalanmaktadır.',
        didYouKnow: 'Wells türbini simetrik uçak kanadı profiline sahiptir; bu sayede hava akış yönü tersine döndüğünde bile aerodinamik kaldırma kuvvetinin dönme bileşeni hep aynı yönde kalarak türbini tek yönde çevirir.',
        curriculum: '10. Sınıf · Dalga Enerjisi ve Yenilenebilir Enerji Kaynakları · 9. Sınıf · Gaz Basıncı',
        simCode: 'FİZ.10.2.5',
        simLabel: '10. Sınıf · Yenilenebilen ve Yenilenemeyen Enerji Kaynakları',
        quiz: {
          question: 'Salınımlı Su Sütunu (OWC) sisteminde kullanılan Wells türbininin en ayırt edici özelliği nedir?',
          options: [
            'Hava hazneden ister dışarı itilsin ister içeri emilsin, daima aynı yönde dönmesi',
            'Tamamen suyun derin tabanında çalışması',
            'Yalnızca güneş ışığıyla ısınarak dönmesi'
          ],
          correct: 0,
          explain: 'Simetrik kanat profili sayesinde çift yönlü salınan hava akımı türbine her iki yarı periyotta da aynı yönde tork uygular.'
        },
        speech: 'Salınımlı Su Sütunu ve Dalga Enerjisinden Elektrik. Kıyıdaki yarı batık haznede dalgalarla yükselip alçalan su sütunu dev bir hava pistonu gibi çalışır. Üstteki simetrik kanatlı Wells türbini, hava ister dışarı itilsin ister içeri emilsin hep aynı yönde dönerek tuzlu suya hiç değmeden dalga enerjisini elektriğe dönüştürür.'
      },
      {
        era: 'Hidrodinamik',
        tag: 'Bernoulli & Faz Değişimi',
        title: 'Kavitasyon Tüneli: Pervanede Basınç Düşümü ve Buharlaşma',
        image: 'assets/exhibits/hydro-cavitation.jpg',
        metrics: ['Bernoulli İlkesi', 'Soğuk Kaynama', 'İTÜ Kavitasyon Tüneli'],
        story: 'Su yalnızca 100 °C’ye ısıtıldığında değil, basıncı yeterince düşürüldüğünde oda sıcaklığında da kaynar. Gemi pervanesi suda çok hızlı döndüğünde kanat arkasındaki su hızlanır, Bernoulli ilkesiyle basınç buhar basıncının altına düşer ve oluşan buhar kabarcıkları patlayarak metali aşındırır.',
        howItWorks: [
          'Pervane kanadının emme yüzeyinde akışkan hızı (v) hızla artar; Bernoulli denklemine göre statik basınç (P) keskin biçimde düşer.',
          'Yerel basınç, o sıcaklıktaki suyun buhar basıncının (20 °C’de ~2,3 kPa) altına indiğinde sıvı içinde binlerce mikro buhar kabarcığı doğar.',
          'Kabarcıklar yüksek basınçlı bölgeye taşındığında mikrosaniyeler içinde içe çökerek şok dalgaları, yüksek gürültü ve bronz/çelik yüzeyde mikro çukurcuklar (erozyon) oluşturur.'
        ],
        principle: 'P + ½ · ρ · v² = sabit   (P < P_buhar → kavitasyon)',
        principleNote: 'P: yerel su basıncı (Pa) · ρ: su yoğunluğu (1.000 kg/m³) · v: akışkan sürati (m/s) · P_buhar: buhar basıncı',
        specs: [
          ['Fiziksel Olay', 'Isı artmadan yalnızca basınç düşümüyle sıvının buharlaşması'],
          ['Çökme Şoku', 'Yerel olarak yüzlerce megapaskal basınç ve akustik gürültü'],
          ['Mühendislik Hedefi', 'Sessiz ve erozyonsuz pervane kanat geometrisi tasarımı'],
          ['Gözlem Yöntemi', 'Stroboskopik aydınlatmalı kavitasyon test tüneli']
        ],
        turkiyeConnection: 'İTÜ Ata Nutku Gemi Model Deney Laboratuvarı’ndaki kavitasyon tüneli, yerli ticari ve askerî gemilerin pervane kanatlarını yüksek hızlı kameralarla test ederek sessiz ve verimli tasarım geliştirir.',
        didYouKnow: 'Kavitasyon kabarcıkları çökerken içlerindeki gaz anlık olarak birkaç bin Kelvin sıcaklığa sıkışır ve hatta bazen sonolüminesans adı verilen minik bir ışık parıltısı yayar.',
        curriculum: '9. Sınıf · Akışkanlarda Sürat ve Basınç (Bernoulli İlkesi) · Hâl Değişimi ve Basınç',
        simCode: 'FİZ.9.3.7',
        simLabel: '9. Sınıf · Akışkanlarda Sürat ve Basınç İlişkisi',
        quiz: {
          question: 'Hızla dönen bir gemi pervanesinin arkasında su sıcaklığı artmadığı hâlde buhar kabarcıklarının (kavitasyon) oluşmasının nedeni nedir?',
          options: [
            'Akışkan hızı arttığı için Bernoulli ilkesiyle yerel basıncın suyun buhar basıncının altına düşmesi',
            'Pervanenin suyu 100 °C’ye kadar ısıtması',
            'Suyun elektrolizle hidrojene ayrışması'
          ],
          correct: 0,
          explain: 'Bernoulli ilkesine göre akışkan hızlandıkça statik basınç düşer; basınç suyun buhar basıncının altına indiğinde soğuk kaynama (kavitasyon) başlar.'
        },
        speech: 'Kavitasyon Tüneli ve Pervanede Basınç Düşümü. Su yalnızca ısıtıldığında değil, basıncı yeterince düştüğünde oda sıcaklığında da buharlaşır. Hızla dönen gemi pervanesinin kanat arkasında akışkan hızlandığı için Bernoulli ilkesiyle basınç düşer ve mikro buhar kabarcıkları oluşur. Bu kabarcıkların çökmesi gürültüye ve metal aşınmasına yol açtığı için pervaneler kavitasyon tünellerinde test edilir.'
      },
      {
        era: 'Deniz Jeofiziği',
        tag: 'Uzun Dalga Fiziği',
        title: 'Tsunami Yayılım Kanalı ve Batimetri Kırılması',
        image: 'assets/exhibits/hydro-tsunami-flume.jpg',
        metrics: ['v = √(g · h)', 'λ ≈ 100–200 km', 'KRDAE Uyarı Ağı'],
        story: 'Açık denizde bir deprem veya denizaltı heyelanı su sütununun tamamını yerinden oynattığında tsunami oluşur. Derinliği 4.000 m olan açık okyanusta yüksekliği yalnızca birkaç desimetre olan bu dev dalga, v = √(g·h) hızıyla yolcu uçağına yakın süratle (≈ 700 km/sa) ilerler ve sığ kıyıda yavaşlayarak yüksek bir su duvarına dönüşür.',
        howItWorks: [
          'Şeffaf dalga kanalının bir ucundaki piston su sütununun tabanından yüzeyine kadar ani yer değiştirme vererek uzun dalga boylu bir paket üretir.',
          'Derin bölgede hızlı ve alçak ilerleyen dalga, eğimli kıta sahanlığına girdiğinde derinlik h azaldığı için yavaşlar ve dalga boyu λ hızla kısalır.',
          'Enerji akısı korunduğundan dalga genliği keskin biçimde yükselir (sığlaşma); kıyıda yerleştirilen batimetrik şamandıralar erken uyarı sinyalini ölçer.'
        ],
        principle: 'v = √(g · h)   ·   H_sığ / H_derin ≈ (h_derin / h_sığ)^(1/4)',
        principleNote: 'Green Yasası: h su derinliği küçüldükçe dalga yüksekliği (H) dördüncü kök yasasıyla yükselir',
        specs: [
          ['Açık Deniz Hızı', 'h = 4.000 m’de v ≈ 198 m/s (≈ 713 km/sa)'],
          ['Kıyı Hızı', 'h = 10 m’de v ≈ 10 m/s (≈ 36 km/sa)'],
          ['Dalga Boyu', 'Açık denizde 50–200 km (kıyı dalgalarından bin kat uzun)'],
          ['Erken Uyarı Sensörü', 'Derin deniz taban basıncı kaydedicileri (DART) ve şamandıralar']
        ],
        turkiyeConnection: 'Boğaziçi Üniversitesi Kandilli Rasathanesi Bölgesel Deprem-Tsunami İzleme ve Değerlendirme Merkezi (BDTİM), Ege, Akdeniz ve Marmara kıyıları için uluslararası tsunami erken uyarı sağlayıcısı olarak 7/24 nöbet tutar.',
        didYouKnow: 'Rüzgâr dalgaları yalnızca üstteki birkaç metre suyu hareket ettirirken tsunami tüm su sütununu dibe kadar taşır; bu yüzden sığ limanlara girdiğinde sadece tek bir kırılan dalga değil, hızla yükselen dev bir gelgit seli gibi davranır.',
        curriculum: '10. Sınıf · Su Dalgalarının Hızı ve Derinlik · 12. Sınıf · Dalgalarda Kırılma ve Kırınım',
        simCode: 'FİZ.12.3.1',
        simLabel: '12. Sınıf · Su Dalgalarında Kırınım',
        quiz: {
          question: 'Açık denizden sığ kıyıya yaklaşan bir tsunami dalgasının hızı düşerken yüksekliğinin (genliğinin) hızla artmasının temel nedeni nedir?',
          options: [
            'Enerji akısı korunurken dalga boyunun kısalmasıyla aynı enerjinin daha dar bir bölgede toplanması',
            'Kıyıda yerçekimi ivmesinin iki katına çıkması',
            'Suyun kıyıya yaklaşınca tamamen buhara dönüşmesi'
          ],
          correct: 0,
          explain: 'v = √(g·h) nedeniyle sığ suda öndeki kısım yavaşlar, arkadan gelen hızlı kısım ona yetişir; enerji akısı korunduğu için dalga yüksekliği belirgin biçimde büyür.'
        },
        speech: 'Tsunami Yayılım Kanalı ve Batimetri Kırılması. Denizaltı depremiyle tüm su sütununun hareket etmesiyle oluşan tsunami, derin denizde saatte 700 kilometreye varan hızla ilerlerken yalnızca birkaç on santimetre yüksekliğindedir. Eğimli kıyı sahanlığına girdiğinde yavaşlar, arkadaki su öne yığılır ve dalga yüksekliği hızla büyür. Türkiye kıyılarında erken uyarı görevini Kandilli Rasathanesi yürütmektedir.'
      }
    ]
  },

  observatory: {
    id: 'observatory',
    wing: 'Bilim Lisesi · Gökyüzü Kubbesi',
    title: 'Gözlemevi ve Teleskop Sergisi',
    subtitle: 'Semerkant mermer sekstantından Erzurum DAG 4 metre teleskopuna ve kızılötesi uzay aynasına.',
    accent: '#A78BFA',
    roomTint: 0x0f0d1f,
    exhibits: [
      {
        era: '1428 · Semerkant',
        tag: 'Meridyen Yayı',
        title: '40 Metrelik Mermer Meridyen Sekstantı',
        image: 'assets/exhibits/ulug-bey-sextant.jpg',
        metrics: ['40,2 m Yarıçap', '58 s Yıl Hatası', 'Zîc-i Sultânî'],
        story: 'Teleskopun icadından yaklaşık 180 yıl önce Semerkant’ta yeraltı tüneline oyulan 40,2 metre yarıçaplı dev mermer ve pirinç meridyen yayı, çıplak gözle ulaşılabilecek en yüksek açısal ölçüm hassasiyetini geometrik ölçek büyütme fikriyle başardı.',
        howItWorks: [
          'Kuzey-güney meridyen düzlemine tam hizalanmış yeraltı tüneli, dev yayı rüzgâr ve sıcaklık değişimlerinden korur.',
          'Tavan açıklığından giren Güneş ışığı veya yıldız doğrultusu, 40 metrelik yayın üzerine kazınmış derece ve dakika bölmelerinde okunur.',
          'Yarıçap büyüdükçe 1 derecelik açı yay üzerinde yaklaşık 70 santimetreye yayılır; böylece birkaç yay-saniyesi düzeyinde okuma yapılabilir.'
        ],
        principle: 's = R · θ',
        principleNote: 's: yay uzunluğu (m) · R: sekstant yarıçapı (40,2 m) · θ: ölçülen açı (radyan) — R arttıkça açısal hassasiyet artar',
        specs: [
          ['Yay Yarıçapı', '40,2 metre (yeraltı kayasına oyulmuş ikiz mermer ray)'],
          ['Ölçek Genişliği', '1° ≈ 70,2 cm · 1 yay-dakikası ≈ 11,7 mm'],
          ['Yıldız Kataloğu', '1.018 yıldızın konumu (Zîc-i Sultânî, 1437)'],
          ['Yıl Ölçüm Hassasiyeti', '365 gün 6 saat 10 dk 8 sn (gerçekten yalnızca ~58 sn fark)']
        ],
        turkiyeConnection: 'Türk-İslam bilim mirasının en büyük gözlem mühendisliği anıtı olan Semerkant Rasathanesi’nin ölçümleri, Osmanlı rasathaneleri ve Avrupa astronomi tabloları için yüzyıllarca temel referans oldu.',
        didYouKnow: 'Bu dev sekstantın yarıçapı sayesinde 1 yay-dakikalık küçücük bir açı değişimi, mermer yay üzerinde neredeyse bir parmak kalınlığı (1,2 cm) kadar yer değiştiriyordu.',
        curriculum: '9. Sınıf · Ölçme Hassasiyeti ve Hata · 10. Sınıf · Geometrik Optik ve Açısal Ölçüm',
        scientistId: 'ulug-bey',
        scientistLabel: 'Uluğ Bey',
        simCode: 'FİZ.9.2.1-kumpas',
        simLabel: '9. Sınıf · Kumpas ve Mikrometre ile Hassas Ölçüm',
        quiz: {
          question: 'Semerkant’taki meridyen sekstantının 40 metre gibi dev bir yarıçapta inşa edilmesinin fiziksel nedeni nedir?',
          options: [
            'Aynı açı farkını daha uzun yay uzunluğuna yayarak açısal ölçüm hassasiyetini artırmak',
            'Yıldız ışığını mercek gibi büyütüp yakınlaştırmak',
            'Yerçekimi ivmesini azaltmak'
          ],
          correct: 0,
          explain: 's = R · θ bağıntısına göre yarıçap (R) ne kadar büyükse, küçük bir açı (θ) o kadar geniş bir yay uzunluğuna (s) karşılık gelir ve okuma hatası azalır.'
        },
        speech: 'Semerkant 40 Metrelik Mermer Meridyen Sekstantı. Teleskop henüz icat edilmeden 1428 yılında yeraltı tüneline kurulan bu 40 metrelik mermer yay, geometrik ölçek büyütme ilkesiyle olağanüstü bir açısal hassasiyet sağladı. Bir derecelik açı yay üzerinde 70 santimetreye yayıldığı için binin üzerinde yıldızın konumu ölçüldü ve bir yıldız yılı yalnızca 58 saniye sapmayla hesaplandı.'
      },
      {
        era: '2024 · Erzurum',
        tag: 'Ulusal Gözlemevi',
        title: 'Doğu Anadolu Gözlemevi (DAG) 4m Teleskopu',
        image: 'assets/exhibits/dag-observatory.jpg',
        metrics: ['3.170 m Rakım', '4 Metre Ayna', 'Adaptif Optik'],
        story: 'Erzurum Karakaya Tepeleri’nde 3.170 metre rakımda kurulan DAG, 4 metre çaplı ana aynasıyla Türkiye’nin en büyük optik ve yakın kızılötesi teleskopudur. Yüksek ve kuru atmosferin yanı sıra adaptif optik sistemi sayesinde uzay teleskoplarına yakın keskinlikte görüntüler elde eder.',
        howItWorks: [
          '4 metre çaplı içbükey ana ayna, uzak yıldız ve galaksilerden gelen zayıf görünür ve kızılötesi fotonları toplar.',
          'Atmosferdeki hava türbülansı gelen dalga cephesini bozar; dalga cephesi sensörleri bu bozulmayı saniyede yüzlerce kez ölçer.',
          'Adaptif optikteki esnek şekil değiştirebilen ayna mikrometre düzeyinde anlık bükülerek görüntüyü netleştirir.'
        ],
        principle: 'θ ≈ 1,22 · (λ / D)',
        principleNote: 'θ: açısal çözünürlük sınırı (radyan) · λ: gözlenen ışık dalga boyu (m) · D: ana ayna çapı (4 m)',
        specs: [
          ['Ana Ayna Çapı', '4,0 metre (aktif ve adaptif optik destekli)'],
          ['Gözlem Bandı', 'Görünür ışık + Yakın Kızılötesi (NIR)'],
          ['Konum ve Rakım', 'Erzurum, Konaklı Karakaya Tepeleri — 3.170 m'],
          ['Yönetici Kurum', 'Atatürk Üniversitesi ATASAM']
        ],
        turkiyeConnection: 'Türkiye’nin 2023 vizyon projelerinden olan DAG, yerli yazılım, döner kubbe mühendisliği ve astrofizik gözlem altyapısıyla uluslararası astronomi ağına doğrudan entegre çalışıyor.',
        didYouKnow: 'Kızılötesi ışığı atmosferdeki su buharı soğurur; Erzurum’daki 3.170 metrelik kuru ve soğuk yüksek rakım, su buharının büyük bölümünü teleskopun altında bırakarak kızılötesi gözlemi mümkün kılar.',
        curriculum: '10. Sınıf · Küresel Aynalar ve Optik Aletler · 12. Sınıf · Kırınım ve Çözünürlük Sınırı',
        simCode: 'FİZ.11.3.4',
        simLabel: '11. Sınıf · Küresel Aynalarda Odak ve Görüntü',
        quiz: {
          question: 'Bir teleskopun ana ayna çapı (D) büyütüldüğünde ışığı toplama gücü ve açısal çözünürlüğü nasıl değişir?',
          options: [
            'Hem daha fazla ışık toplar hem de daha ince ayrıntıları (küçük θ) ayırt eder',
            'Daha az ışık toplar ama görüntü büyür',
            'Yalnızca kızılötesi ışığı engeller'
          ],
          correct: 0,
          explain: 'Işık toplama alanı D² ile artar; kırınım sınırı θ ≈ 1,22 λ / D küçüldüğü için birbirine çok yakın iki gök cismi daha net ayırt edilir.'
        },
        speech: 'Doğu Anadolu Gözlemevi 4 metre teleskopu. Erzurum Karakaya Tepeleri’nde 3 bin 170 metre rakımda kurulan bu ulusal gözlemevi, yüksek ve kuru atmosferi sayesinde hem görünür hem yakın kızılötesi dalga boylarında gözlem yapar. Adaptif optik sistemi, atmosfer türbülansının yarattığı bulanıklığı saniyede yüzlerce kez ölçüp esnek aynayla anlık olarak düzeltir.'
      },
      {
        era: '2021 · L2 Yörüngesi',
        tag: 'Kızılötesi Ayna',
        title: 'James Webb Altıgen Kızılötesi Aynası',
        image: 'assets/exhibits/jwst-mirror.jpg',
        metrics: ['18 Altıgen Ayna', '6,5 m Çap', '−233 °C Kalkan'],
        story: 'Evren genişledikçe ilk yıldız ve galaksilerden çıkan morötesi ve görünür ışık uzayarak kızılötesi banda kayar. James Webb Uzay Teleskopu, 18 adet altın kaplı altıgen berilyum aynadan oluşan 6,5 metrelik dev bir katlanabilir aynayla evrenin ilk yüz milyon yıllarına bakar.',
        howItWorks: [
          'Altıgen geometri, aralarında boşluk bırakmadan hafif ve tek bir 6,5 metrelik optik yüzey oluşturur; roket içine katlanarak sığar.',
          'Her segmentin arkasındaki 7 hassas aktüatör, aynayı nanometre hassasiyetle hizalayarak 18 parçayı tek ayna gibi çalıştırır.',
          'Tenis kortu büyüklüğündeki 5 katmanlı Kapton güneş kalkanı, teleskopun kızılötesi sensörlerini kendi ısısından koruyup −233 °C’ye soğutur.'
        ],
        principle: 'z = (λ_gözlenen − λ_kaynak) / λ_kaynak',
        principleNote: 'z: kozmolojik kırmızıya kayma · λ_gözlenen: teleskopun ölçtüğü dalga boyu · λ_kaynak: yayıldığı andaki dalga boyu',
        specs: [
          ['Ayna Malzemesi', 'Hafif ve soğukta büzülmeyen berilyum + 100 nm altın kaplama'],
          ['Yörünge Konumu', 'Güneş-Dünya L2 Lagrange noktası (~1,5 milyon km)'],
          ['Kızılötesi Yansıtma', 'Altın kaplama kızılötesi ışığın %98’inden fazlasını yansıtır'],
          ['Çalışma Sıcaklığı', 'Optik kısım ~40 K (−233 °C) · MIRI dedektörü ~6,7 K']
        ],
        turkiyeConnection: 'JWST’nin açık bilim veri politikası sayesinde Türk astrofizikçiler ve üniversite ekipleri, ötegezegen atmosferleri ve erken evren galaksileri üzerine doğrudan JWST tayf verileriyle araştırmalar yürütüyor.',
        didYouKnow: '18 aynanın tamamını kaplamak için kullanılan saf altın miktarı yalnızca yaklaşık 48 gramdır — yani kabaca bir golf topunun kütlesi kadardır.',
        curriculum: '12. Sınıf · Doppler Olayı, Kırmızıya Kayma ve Büyük Patlama · Elektromanyetik Spektrum',
        simCode: 'FİZ.12.3.5',
        simLabel: '12. Sınıf · Elektromanyetik Dalga Spektrumu',
        quiz: {
          question: 'James Webb Uzay Teleskopu’nun aynalarının gümüş veya alüminyum yerine ince bir altın tabakasıyla kaplanmasının nedeni nedir?',
          options: [
            'Altın, kızılötesi dalga boylarındaki ışığı %98’in üzerinde verimle yansıtır',
            'Altın uzayda en hafif elementtir',
            'Altın yalnızca X-ışınlarını geçirir'
          ],
          correct: 0,
          explain: 'Gözlem hedefi olan kızılötesi spektrumda altın, alüminyuma göre çok daha yüksek yansıtıcılık sunar; bu yüzden erken galaksilerin zayıf kızılötesi ışığı kayıpsız toplanır.'
        },
        speech: 'James Webb Altıgen Kızılötesi Aynası. Evrenin genişlemesi nedeniyle ilk galaksilerin ışığı bize ulaşana kadar kızılötesi banda kayar. Dünya’dan bir buçuk milyon kilometre ötedeki L2 noktasında görev yapan teleskop, 18 adet altın kaplı altıgen berilyum aynası ve beş katmanlı güneş kalkanıyla eksi 233 derece soğukta evrenin en erken dönemlerini inceler.'
      },
      {
        era: '2019 · Dünya Ölçeğinde',
        tag: 'Radyo İnterferometri',
        title: 'Çok Uzun Tabanlı Radyo İnterferometri (VLBI) ve Kara Delik Görüntüleme',
        image: 'assets/exhibits/observatory-radio-interferometer.jpg',
        metrics: ['Dünya Çapında Ayna', '20 Mikro-yay Saniyesi', 'EHT İş Birliği'],
        story: '55 milyon ışık yılı uzaktaki M87* kara deliğinin olay ufkunu tek bir teleskopla görmek için Dünya büyüklüğünde bir çanak gerekirdi. Olay Ufku Teleskopu (EHT), farklı kıtalardaki radyo teleskoplarını atom saatleriyle senkronize ederek (VLBI) tek bir gezegen ölçekli sanal teleskop oluşturdu ve tarihin ilk kara delik gölgesini görüntüledi.',
        howItWorks: [
          'Dört kıtaya yayılmış milimetre-dalga radyo teleskopları aynı anda aynı gök cisminden gelen radyo sinyallerini atom saati zaman damgasıyla kaydeder.',
          'İki teleskop arasındaki taban çizgisi (B), çözünürlüğü belirleyen etkin ayna çapı (D) görevini üstlenir: θ ≈ λ / B.',
          'Süperbilgisayarlarda (korelasyon) sinyallerin faz farkları milisaniye değil pikosaniye hassasiyetle birleştirilerek girişim görüntüsü yeniden kurulur.'
        ],
        principle: 'θ ≈ λ / B',
        principleNote: 'θ: açısal çözünürlük (radyan) · λ: radyo dalga boyu (1,3 mm) · B: teleskoplar arası en uzun taban çizgisi (~10.700 km)',
        specs: [
          ['Etkin Açıklık', 'Dünya çapı düzeyinde (≈ 10.700 km sanal çanak)'],
          ['Açısal Çözünürlük', '≈ 20 mikro-yay saniyesi (Ay’daki bir portakalı seçebilme)'],
          ['Zaman Eşitleme', 'Hidrojen mazer atom saatleriyle yüksek hassasiyetli kayıt'],
          ['Gözlenen Hedefler', 'M87* (2019) ve Samanyolu merkezi Sagittarius A* (2022)']
        ],
        turkiyeConnection: 'Türk astrofizikçi Prof. Dr. Feryal Özel, Olay Ufku Teleskopu (EHT) Bilim Konseyi üyeliği ve Modelleme Çalışma Grubu başkanlığıyla kara delik gölgesi görüntüsünün ve teorik modellerinin elde edilmesinde öncü rol oynadı.',
        didYouKnow: 'EHT teleskoplarının tek bir gözlem kampanyasında topladığı ham veri yaklaşık 5 petabayttır; bu kadar veriyi internetten göndermek yavaş olacağı için sabit disklerle uçaklarda taşınarak süperbilgisayara ulaştırıldı.',
        curriculum: '12. Sınıf · Kırınım ve Çözünürlük Sınırı · Elektromanyetik Dalgalar · Modern Fizik',
        scientistId: 'feryal-ozel',
        scientistLabel: 'Feryal Özel',
        simCode: 'FİZ.12.3.4',
        simLabel: '12. Sınıf · Tek Yarıkta Kırınım',
        quiz: {
          question: 'Olay Ufku Teleskopu’nda (VLBI) farklı kıtalardaki radyo teleskoplarının birbirine bağlanmasının temel amacı nedir?',
          options: [
            'Etkin açıklığı (B taban çizgisini) Dünya çapına çıkararak açısal çözünürlüğü (θ ≈ λ/B) olağanüstü iyileştirmek',
            'Uzaydaki kara delikleri doğrudan görünür ışık lazeriyle aydınlatmak',
            'Radyo dalgalarının boşluktaki hızını iki katına çıkarmak'
          ],
          correct: 0,
          explain: 'Kırınım sınırını küçültmenin yolu dalga boyunu (λ) kısaltmak veya etkin açıklığı (B) büyütmektir; VLBI kıtalararası taban çizgisiyle tekil çanakla imkânsız çözünürlüğe ulaşır.'
        },
        speech: 'Çok Uzun Tabanlı Radyo İnterferometri ve Kara Delik Görüntüleme. Farklı kıtalardaki radyo teleskopları atom saatleriyle aynı anda çalıştırıldığında aralarındaki mesafe dev bir sanal aynanın çapı gibi davranır. Olay Ufku Teleskopu bu yöntemle Dünya çapında bir çözünürlüğe ulaşarak 2019 yılında tarihin ilk kara delik gölgesini görüntüledi; Türk astrofizikçi Feryal Özel bu uluslararası projenin öncü bilim insanlarından biridir.'
      },
      {
        era: 'Tayf Analizi · Astrofizik',
        tag: 'Kırınım Izgarası',
        title: 'Yüksek Çözünürlüklü Echelle Tayfçekeri ve Ötegezegen Keşfi',
        image: 'assets/exhibits/observatory-spectrograph.jpg',
        metrics: ['Δλ / λ = v_r / c', 'R ≈ 50.000–100.000', 'TUG RTT150'],
        story: 'Yıldızların kimyasal bileşimini, sıcaklığını ve çevresinde dolanan görünmez ötegezegenleri öğrenmek için onların ışığını gökkuşağına ayıran tayfçekerler (spektrograf) kullanılır. Echelle tayfçekeri, dik açılı çok sayıda ince çizgili kırınım ızgarasıyla yıldız ışığını yüksek çözünürlüklü katmanlar hâlinde CCD sensörüne düşürür.',
        howItWorks: [
          'Teleskop odağından gelen yıldız ışığı ince bir yarıktan veya optik fiberden geçerek paralelleştirici aynaya ulaşır.',
          'Yüksek dereceden çalışan Echelle kırınım ızgarası ışığı renklerine ayırır; çapraz dağıtıcı prizma spektrum sıralarını birbirinin altına dizerek 2B matris oluşturur.',
          'Karanlık soğurma çizgilerinin (Fraunhofer çizgileri) yıldız hareketiyle kayması Doppler formülüyle ölçülerek ötegezegenin çekim etkisi saptanır.'
        ],
        principle: 'Δλ / λ = v_r / c   ·   d · sin(θ) = m · λ',
        principleNote: 'v_r: yıldızın bakış doğrultusu hızı (m/s) · d: ızgara yarık aralığı · m: kırınım mertebesi · λ: dalga boyu',
        specs: [
          ['Çözme Gücü', 'R = λ / Δλ ≈ 50.000–100.000 (yüksek tayf ayrımı)'],
          ['Doppler Hassasiyeti', 'Gelişmiş cihazlarda < 1 m/s radyal hız ölçümü'],
          ['Ana Bileşenler', 'Optik fiber besleme, Echelle ızgara, çapraz prizma, CCD'],
          ['Keşif Yöntemleri', 'Ötegezegen tespiti, yıldız sıcaklığı ve element analizi']
        ],
        turkiyeConnection: 'Antalya Bakırlıtepe’deki TÜBİTAK Ulusal Gözlemevi (TUG) RTT150 teleskobunda kullanılan yüksek çözünürlüklü TFOSC ve Coude Echelle tayfçekerleri, Türk astronomların yıldız kimyası ve ötegezegen araştırmalarına doğrudan veri üretiyor.',
        didYouKnow: '1995’te Nobel Fizik Ödülü’nü getiren ilk güneş benzeri yıldız çevresindeki ötegezegen (51 Pegasi b), doğrudan görülerek değil, yıldız tayfındaki yalnızca birkaç m/s’lik Doppler salınımının ölçülmesiyle keşfedildi.',
        curriculum: '11. Sınıf · Prizmalarda Işın Yolu · 12. Sınıf · Doppler Olayı ve Işık Renkleri / Kırınım',
        simCode: 'FİZ.12.3.6',
        simLabel: '12. Sınıf · Işık Renkleri ve Renk Ayrışması',
        quiz: {
          question: 'Echelle tayfçekeriyle incelenen bir yıldızın soğurma çizgileri sürekli olarak kırmızıya ve maviye doğru periyodik kayıyorsa bu neyi gösterir?',
          options: [
            'Yıldızın görünmez bir ötegezegen veya eş yıldız etrafında yörünge salınımı yaptığını',
            'Teleskop aynasının her gece renk değiştirdiğini',
            'Yıldız ışığının Dünya’ya hiç ulaşmadığını'
          ],
          correct: 0,
          explain: 'Yıldız bize yaklaşırken tayf çizgileri maviye, uzaklaşırken kırmızıya kayar (Doppler olayı). Periyodik kayma, yörüngedeki görünmez bir gezegenin kütleçekim etkisine kanıt sunar.'
        },
        speech: 'Yüksek Çözünürlüklü Echelle Tayfçekeri. Yıldız ışığı ince yarıklı kırınım ızgarasından geçirilip bileşenlerine ayrıldığında her elementin kendine özgü karanlık soğurma çizgileri ortaya çıkar. Bu çizgilerdeki küçücük Doppler kaymalarını ölçen gökbilimciler, yıldızın çevresinde dolanan görünmez ötegezegenleri bile keşfedebilir.'
      }
    ]
  },

  particle: {
    id: 'particle',
    wing: 'Bilim Lisesi · Halka Galeri',
    title: 'Parçacık Fiziği ve Kuantum Sergisi',
    subtitle: 'CERN süperiletken halkasından ATLAS dedektörüne, TARLA hızlandırıcısına ve kuantum soğutuculara.',
    accent: '#C084FC',
    roomTint: 0x140d1e,
    exhibits: [
      {
        era: 'CERN · 27 km Halka',
        tag: 'Hızlandırıcı Fiziği',
        title: 'LHC Süperiletken Dipol Mıknatısları',
        image: 'assets/exhibits/cern-lhc.jpg',
        metrics: ['1,9 K (−271,3 °C)', '8,3 Tesla', '1.232 Mıknatıs'],
        story: 'Büyük Hadron Çarpıştırıcısı’nda protonlar ışık hızının %99,999991’ine çıkarılır. Bu kadar yüksek rölativistik momentuma sahip parçacıkları 27 kilometrelik dairesel tünelde tutabilmek için sıvı helyumla 1,9 Kelvin’e soğutulan 1.232 adet dev süperiletken dipol mıknatıs görev yapar.',
        howItWorks: [
          'Niyobyum-titanyum (NbTi) kablolar süperakışkan sıvı helyumla −271,3 °C’ye indirilerek elektriksel dirençleri tamamen sıfırlanır.',
          'Sıfır dirençli bobinlerden yaklaşık 11.850 amper akım geçirilerek 8,33 Tesla şiddetinde homojen manyetik alan oluşturulur.',
          'Manyetik Lorentz kuvveti, iki ayrı vakum borusunda zıt yönde dönen proton demetlerini sürekli merkeze doğru bükerek halkada tutar.'
        ],
        principle: 'r = (γ · m · v) / (q · B)',
        principleNote: 'r: yörünge yarıçapı (m) · γ: Lorentz faktörü · m: durgun kütle · v: hız · q: yük · B: manyetik alan (8,33 T)',
        specs: [
          ['Çalışma Sıcaklığı', '1,9 K (−271,3 °C — uzay boşluğundan daha soğuk)'],
          ['Manyetik Alan', '8,33 Tesla (Dünya manyetik alanının ~160.000 katı)'],
          ['Dipol Sayısı', '1.232 ana dipol (her biri ~15 m uzunluğunda, ~35 ton)'],
          ['Proton Enerjisi', 'Demet başına 6,8 TeV (13,6 TeV çarpışma enerjisi)']
        ],
        turkiyeConnection: 'Türkiye, CERN’de Ortak Üye (Associate Member) statüsündedir; Türk mühendis ve fizikçiler TENMAK koordinasyonunda hızlandırıcı mıknatıs, vakum ve veri analizi projelerinde aktif görev alır.',
        didYouKnow: 'LHC’deki protonlar 27 kilometrelik yeraltı halkasını her saniye tam 11.245 kez turlar; tüm mıknatıslarda depolanan manyetik enerji, saatte 150 km hızla giden hızlı bir trenin kinetik enerjisine eşdeğerdir.',
        curriculum: '11. Sınıf · Manyetik Alanda Yüklü Parçacıklar · 12. Sınıf · Özel Görelilik ve Süperiletkenlik',
        simCode: 'FİZ.11.2.8-lorentz',
        simLabel: '11. Sınıf · Yüklü Parçacığa Manyetik Kuvvet',
        quiz: {
          question: 'LHC dipol mıknatıslarının −271,3 °C’ye soğutularak süperiletken hâle getirilmesinin temel nedeni nedir?',
          options: [
            'Elektrik direncini sıfırlayıp ısı kaybı olmadan ~11.850 A akımla 8,3 T manyetik alan üretmek',
            'Protonların kütlesini dondurarak sıfıra indirmek',
            'Tüneldeki yerçekimini ortadan kaldırmak'
          ],
          correct: 0,
          explain: 'Normal bakır bobinler bu denli yüksek akımda aşırı ısınır ve devasa enerji harcar; süperiletkenlik sıfır dirençle kompakt ve kararlı 8,3 T alan sağlar.'
        },
        speech: 'Büyük Hadron Çarpıştırıcısı süperiletken dipol mıknatısları. Işık hızının yüzde 99 virgül 999991’ine ulaşan protonları 27 kilometrelik halkada tutmak için 1232 dev mıknatıs sıvı helyumla eksi 271 dereceye soğutulur. Elektrik direnci sıfırlanan bu bobinler yaklaşık 11 bin 850 amper akım taşıyarak 8 virgül 3 Tesla manyetik alan üretir.'
      },
      {
        era: '2012 · Higgs Keşfi',
        tag: 'Parçacık Dedektörü',
        title: 'ATLAS Dedektörü ve Higgs Alanı',
        image: 'assets/exhibits/atlas-detector.jpg',
        metrics: ['125 GeV/c²', '40 Milyon Çarpışma/s', 'Toroidal Mıknatıs'],
        story: 'Standart Model’e göre temel parçacıklar, tüm evreni dolduran Higgs alanıyla etkileşim şiddetleri ölçüsünde kütle kazanır. 46 metre uzunluğundaki çok katmanlı ATLAS dedektörü, proton çarpışmalarından saçılan parçacık izlerini okuyarak 2012’de Higgs bozonunun varlığını doğruladı.',
        howItWorks: [
          'Çarpışma noktasını saran iç iz sürücü, yüklü parçacıkların manyetik alandaki bükülmesinden momentumlarını hesaplar.',
          'Elektromanyetik ve hadronik kalorimetreler elektron, foton ve kuark jetlerinin enerjisini soğurarak ölçer.',
          'En dış katmandaki dev toroidal mıknatıs ve müon odaları, diğer tüm katmanları delip geçen müonların izini yakalar.'
        ],
        principle: 'E = m · c²',
        principleNote: 'Çarpışan protonların kinetik enerjisi, kütle-enerji eşdeğerliğiyle yeni ağır temel parçacıklara dönüşür (Higgs ≈ 125 GeV/c²)',
        specs: [
          ['Dedektör Boyutları', '46 m uzunluk · 25 m çap · ~7.000 ton kütle'],
          ['Çarpışma Hızı', 'Saniyede 40 milyon demet kesişmesi'],
          ['Higgs Bozonu Kütlesi', '≈ 125,1 GeV/c² (bir protonun ~133 katı)'],
          ['Ömür', '≈ 1,6×10⁻²² s (yalnızca bozunma ürünlerinden tanınır)']
        ],
        turkiyeConnection: 'Türkiye’den birçok üniversite grubu ATLAS ve CMS deneylerinde tam yetkili araştırmacı olarak yer almakta, dedektör donanımı yükseltmelerine ve büyük veri analizlerine katkı sunmaktadır.',
        didYouKnow: 'Higgs bozonu oluştuktan saniyenin yalnızca 10⁻²²’si kadar sonra foton çiftlerine veya diğer parçacıklara bozunur; fizikçiler onu doğrudan değil, geride bıraktığı kusursuz enerji imzasından tespit eder.',
        curriculum: '12. Sınıf · Atom Altı Parçacıklar ve Standart Model (Higgs Alanı)',
        simCode: 'FİZ.12.4.7-rutherford',
        simLabel: '12. Sınıf · Rutherford Saçılması ve Atom Modelleri',
        quiz: {
          question: 'ATLAS dedektöründe Higgs bozonu doğrudan iz bırakmadığı hâlde varlığı nasıl kanıtlanır?',
          options: [
            'Bozunma sonucu oluşan foton ve leptonların toplam değişmez kütlesi 125 GeV/c²’de belirgin bir tepe oluşturur',
            'Dedektörün toplam ağırlığı aniden artar',
            'Tüneldeki sıcaklık aniden 100 °C’ye çıkar'
          ],
          correct: 0,
          explain: 'Enerji ve momentumun korunumu sayesinde bozunma ürünlerinden hesaplanan değişmez kütle dağılımı, 125 GeV/c² değerinde istatistiksel olarak kesin bir tepe verir.'
        },
        speech: 'ATLAS Dedektörü ve Higgs Alanı. Temel parçacıklar tüm uzayı dolduran Higgs alanıyla etkileşme şiddetine göre kütle kazanır. 46 metre uzunluğunda ve 7 bin ton ağırlığındaki ATLAS dedektörü, saniyede 40 milyon proton çarpışmasını katman katman analiz ederek 2012 yılında 125 gigaelektronvolt kütleli Higgs bozonunun keşfini sağladı.'
      },
      {
        era: 'Parçacık İzleri',
        tag: 'Kriyojenik Gözlem',
        title: 'Bulut Odası ve Manyetik Alanda Sapma',
        image: 'assets/exhibits/cloud-chamber.jpg',
        metrics: ['Lorentz Kuvveti', 'Yük / Kütle Oranı', 'Kozmik Işınlar'],
        story: 'Atom altı parçacıkları doğrudan göremeyiz; ancak aşırı doymuş alkol buharından geçerken arkalarında bıraktıkları minik yoğuşma bulutları, görünmez kozmik ışınları ve radyoaktif bozunmaları gözümüzün önünde çizgiye dönüştürür.',
        howItWorks: [
          'Üstte oda sıcaklığındaki izopropil alkol buharlaşır, altta −40 °C’ye soğutulan siyah tabana inerek aşırı doymuş kararsız bir tabaka oluşturur.',
          'İçeriden geçen yüklü parçacık (alfa, beta veya kozmik müon) yol boyunca hava moleküllerini iyonize eder.',
          'Aşırı doymuş buhar bu iyonların etrafında anında minik damlacıklara yoğuşur; uygulanan manyetik alan izin eğriliğinden yük işaretini ve momentumu verir.'
        ],
        principle: 'F = q · (v × B)   ·   r = p / (|q| · B)',
        principleNote: 'F: manyetik Lorentz kuvveti · q: parçacık yükü · v: hız · B: manyetik alan · r: iz eğrilik yarıçapı',
        specs: [
          ['Alfa İzleri', 'Kalın, kısa ve neredeyse düz (yüksek kütle ve +2e yük)'],
          ['Beta (Elektron) İzleri', 'İnce, kıvrımlı ve kolay saçılan çizgiler'],
          ['Kozmik Müon İzleri', 'Odayı baştan sona geçen uzun, keskin ve düz izler'],
          ['Tarihi Keşif', 'Pozitron (1932) ve müon (1936) bulut odasında keşfedildi']
        ],
        turkiyeConnection: 'Üniversitelerin fizik bölümlerinde ve bilim merkezlerindeki gösteri bulut odaları, öğrencilerin pozitron gibi antimadde parçacıklarının keşif yöntemini bizzat gözlemlemesini sağlar.',
        didYouKnow: 'Bulut odasına bakarken her saniye gökyüzünden gelen ve üst atmosferde oluşmuş kozmik müonların izlerini canlı olarak görebilirsiniz; oysa bu parçacıklar görelilik zaman genişlemesi olmasa yeryüzüne ulaşamadan yok olurdu.',
        curriculum: '11. Sınıf · Manyetik Kuvvet · 12. Sınıf · Radyoaktivite ve Parçacık İzleri',
        simCode: 'FİZ.12.4.8-radyoaktivite',
        simLabel: '12. Sınıf · Radyoaktif Bozunma ve Yarı Ömür',
        quiz: {
          question: 'Bulut odasında aynı manyetik alana giren eşit hızlı bir elektron ile bir pozitronun izleri nasıl görünür?',
          options: [
            'Aynı eğrilik yarıçapıyla fakat birbirine zıt yönlere bükülürler',
            'İkisi de aynı yöne bükülür',
            'Hiç sapmadan dümdüz ilerlerler'
          ],
          correct: 0,
          explain: 'Kütleleri eşit, yükleri zıt işaretli (−e ve +e) olduğu için Lorentz kuvveti eşit büyüklükte fakat zıt yönde etki eder.'
        },
        speech: 'Bulut Odası ve Manyetik Alanda Sapma. Eksi 40 dereceye soğutulmuş aşırı doymuş alkol buharından geçen yüklü parçacıklar, yolları boyunca molekülleri iyonize ederek görünür damlacık izleri bırakır. Kalın kısa izler alfa parçacıklarını, ince kıvrımlı izler elektronları gösterir; manyetik alandaki eğrilik yönü ve yarıçapı ise parçacığın yükünü ve momentumunu ortaya çıkarır.'
      },
      {
        era: 'Ankara · Gölbaşı',
        tag: 'Ulusal Hızlandırıcı',
        title: 'TARLA — Türk Hızlandırıcı ve Işınım Laboratuvarı',
        image: 'assets/exhibits/tarla-linac.jpg',
        metrics: ['40 MeV Linac', 'Serbest Elektron Lazeri', 'Ankara Gölbaşı'],
        story: 'Ankara Gölbaşı’nda kurulu TARLA, Türkiye’nin ilk süperiletken doğrusal elektron hızlandırıcı tesisidir. Göreli hızlara çıkarılan elektron demetlerini periyodik mıknatıs dizilerinden geçirerek ayarlanabilir dalga boylu kızılötesi Serbest Elektron Lazeri (FEL) üretir.',
        howItWorks: [
          'Elektron tabancasından çıkan demet, sıvı helyumla soğutulan süperiletken RF oyuklarında 40 MeV enerjiye kadar hızlandırılır.',
          'Hızlandırılan elektronlar, kutupları ardışık dizilmiş manyetik salındırıcı (undulatör) içinden geçerken sinüsoidal yörüngede titreşir.',
          'İvmelenen rölativistik elektronlar eşfazlı, yüksek parlaklıklı ve dalga boyu ayarlanabilir kızılötesi lazer ışınımı yayar.'
        ],
        principle: 'λ_FEL ≈ (λ_u / 2γ²) · (1 + K²/2)',
        principleNote: 'λ_FEL: üretilen lazer dalga boyu (3–250 µm) · λ_u: mıknatıs periyodu · γ: elektron Lorentz faktörü · K: manyetik alan parametresi',
        specs: [
          ['Elektron Enerjisi', '5 – 40 MeV (sürekli dalga süperiletken linac)'],
          ['Işınım Aralığı', '3 – 250 mikrometre (orta ve uzak kızılötesi FEL)'],
          ['Araştırma Alanları', 'Malzeme bilimi, biyofizik, yarı iletkenler, arkeometri'],
          ['Konum', 'Ankara Üniversitesi Gölbaşı Yerleşkesi']
        ],
        turkiyeConnection: 'TARLA, Türkiye’nin yerli hızlandırıcı fiziği insan kaynağını yetiştiren ve Avrupa hızlandırıcı araştırma altyapılarıyla eşgüdümlü çalışan ulusal kullanıcı laboratuvarıdır.',
        didYouKnow: 'Klasik lazerlerin dalga boyu kullandıkları atom veya kristale bağlı olarak sabittir; TARLA’daki serbest elektron lazeri ise yalnızca elektron enerjisini veya mıknatıs aralığını değiştirerek dalga boyunu kesintisiz ayarlayabilir.',
        curriculum: '11. Sınıf · Elektrik Alanla Hızlandırma · 12. Sınıf · Modern Fizik ve Lazer Teknolojileri',
        simCode: 'FİZ.11.2.2',
        simLabel: '11. Sınıf · Elektriksel Alan',
        quiz: {
          question: 'TARLA’daki Serbest Elektron Lazeri’nin (FEL) geleneksel katı-hal lazerlerine göre en belirgin üstünlüğü nedir?',
          options: [
            'Elektron enerjisi ve manyetik alan ayarlanarak geniş bir aralıkta dalga boyu seçilebilir',
            'Hiç elektrik enerjisi kullanmadan çalışır',
            'Yalnızca ses dalgası üretir'
          ],
          correct: 0,
          explain: 'Serbest elektronlar belirli atomik enerji geçişlerine bağlı olmadığından, hızlandırıcı enerjisi ve salındırıcı ayarıyla dalga boyu esnek biçimde değiştirilebilir.'
        },
        speech: 'Türk Hızlandırıcı ve Işınım Laboratuvarı TARLA. Ankara Gölbaşı’nda kurulu bu ulusal tesis, süperiletken doğrusal hızlandırıcıda 40 megaelektronvolt enerjiye çıkardığı elektronları periyodik mıknatıslardan geçirerek ayarlanabilir kızılötesi serbest elektron lazeri üretir. Malzeme bilimi, biyofizik ve ileri teknoloji araştırmalarına yerli altyapı sunar.'
      },
      {
        era: 'Kuantum Sistemler',
        tag: 'Milikelvin Soğutma',
        title: 'Kuantum Bilgisayar Seyreltme Soğutucusu',
        image: 'assets/exhibits/quantum-fridge.jpg',
        metrics: ['15 mK (−273,13 °C)', 'Süperiletken Kübit', 'Altın Kaplı Katmanlar'],
        story: 'Klasik bitler yalnızca 0 veya 1 değerini alırken, süperiletken kübitler kuantum süperpozisyon ve dolanıklık sayesinde aynı anda çok sayıda durumu işleyebilir. Ancak en ufak bir ısıl titreşim bu hassas kuantum hâlini bozar; altın kaplı seyreltme soğutucusu işlemciyi uzay boşluğundan bile soğuk 15 milikelvin düzeyine indirir.',
        howItWorks: [
          'Altın kaplı oksijensiz bakır plakalar, yukarıdan aşağıya 50 K → 4 K → 0,8 K → 0,1 K → 0,015 K kademeli ısıl kalkanlar oluşturur.',
          'En alt aşamada Helyum-3 izotopunun sıvı Helyum-4 içine geçerek seyrelmesi (endotermik karışım) ısı çekerek 15 mK sıcaklığa ulaşır.',
          'Kriyostatın en dibindeki süperiletken kübit çipi, mikrodalga darbeleriyle koaksiyel hatlar üzerinden kontrol edilir ve okunur.'
        ],
        principle: 'k_B · T ≪ h · f_kübit',
        principleNote: 'Isıl gürültü enerjisi (k_B·T), kübit geçiş enerjisinden (h·f) çok küçük tutulmalıdır ki kendiliğinden hata oluşmasın',
        specs: [
          ['Taban Sıcaklığı', '10 – 15 mK (−273,13 °C — mutlak sıfırın 0,015 °C üstü)'],
          ['Soğutucu Akışkan', 'Kapalı döngü ³He / ⁴He izotop karışımı'],
          ['Kübit Çalışma Bandı', '4 – 8 GHz mikrodalga Josephson eklemleri'],
          ['Karşılaştırma', 'Derin uzay kozmik arka planı 2,7 K (yaklaşık 180 kat daha sıcak)']
        ],
        turkiyeConnection: 'TOBB ETÜ ve ASELSAN iş birliğiyle geliştirilen QuanT (Türkiye’nin ilk süperiletken kuantum bilgisayarı) ile üniversitelerimizin kuantum teknolojisi laboratuvarları bu alanda ulusal kapasite oluşturuyor.',
        didYouKnow: 'Bu soğutucunun en alt tabakası 15 milikelvin ile 2,7 Kelvin olan derin uzay boşluğundan yaklaşık 180 kat daha soğuktur — yani evrende bilinen en soğuk yerler laboratuvarların içindedir.',
        curriculum: '9. Sınıf · Mutlak Sıcaklık ve Kelvin Ölçeği · 12. Sınıf · Süperiletkenlik ve Kuantum Fiziği',
        simCode: 'FİZ.9.4.1',
        simLabel: '9. Sınıf · İç Enerji, Isı ve Sıcaklık',
        quiz: {
          question: 'Süperiletken kuantum işlemcilerin 15 milikelvin gibi aşırı düşük sıcaklıklara soğutulmasının temel fiziksel sebebi nedir?',
          options: [
            'Isıl gürültüyü (k_B·T) bastırarak kübitlerin süperpozisyon ve dolanıklığını korumak',
            'İşlemcinin kütlesini azaltmak',
            'Mikrodalga sinyallerini ışık hızından hızlı iletmek'
          ],
          correct: 0,
          explain: 'Ortam sıcaklığındaki fotonlar kübitlerin enerji durumunu rastgele değiştirip dekoheransa (kuantum bilgisinin kaybına) yol açar; 15 mK bu gürültüyü bastırır.'
        },
        speech: 'Kuantum bilgisayar seyreltme soğutucusu. Süperiletken kübitlerin süperpozisyon ve dolanıklık gibi hassas kuantum özelliklerini koruyabilmesi için çevresel ısıl gürültünün neredeyse tamamen yok edilmesi gerekir. Altın kaplı çok katmanlı bu kriyostat, Helyum 3 ve Helyum 4 izotop karışımıyla işlemciyi derin uzay boşluğundan bile soğuk 15 milikelvin sıcaklığa indirir.'
      }
    ]
  },

  seismic_expo: {
    id: 'seismic_expo',
    wing: 'Teknoloji Vadisi · Yer Bilimleri',
    title: 'Deprem Mühendisliği ve Sismoloji Sergisi',
    subtitle: 'Sismik dalgaların kaydı, kurşun-kauçuk taban izolatörleri ve ayarlı kütle sönümleyiciler.',
    accent: '#FB923C',
    roomTint: 0x1c120b,
    exhibits: [
      {
        era: 'Sismoloji Temeli',
        tag: 'Cisim Dalgaları',
        title: 'Hassas Sismograf: P ve S Dalgaları',
        image: 'assets/exhibits/seismograph.jpg',
        metrics: ['v_P ≈ 6 km/s', 'v_S ≈ 3,5 km/s', 'AFAD & Kandilli'],
        story: 'Bir fay kırıldığında yer kabuğunda farklı hızlarda iki cisim dalgası yayılır: önce hızlı ama daha hafif olan boyuna P-dalgası, saniyeler sonra ise asıl yıkıcı sarsıntıyı taşıyan enine S-dalgası ulaşır. Sismograf, eylemsizlik yasasıyla bu hareketi milimetrenin milyonda biri hassasiyetle kaydeder.',
        howItWorks: [
          'Zemin sarsıldığında sismografın kasası yerle birlikte hareket eder; yayla asılı kütle ise Newton’un 1. Yasası (eylemsizlik) gereği konumunu korur.',
          'Kasa ile kütle arasındaki bağıl hareket, bobin-mıknatıs sisteminde elektrik sinyaline dönüşerek sismogram grafiğini çizer.',
          'P ve S dalgalarının varış zamanları arasındaki Δt farkı kullanılarak istasyonun deprem merkez üssüne uzaklığı hesaplanır; en az 3 istasyonla tam konum bulunur.'
        ],
        principle: 'd ≈ (v_P · v_S) / (v_P − v_S) · Δt',
        principleNote: 'd: merkez üssü uzaklığı (km) · v_P ≈ 6 km/s · v_S ≈ 3,5 km/s · Δt: S ve P varış farkı (s)',
        specs: [
          ['P-Dalgası (Birincil)', 'Boyuna sıkışma-gevşeme · Katı, sıvı ve gazda yayılır'],
          ['S-Dalgası (İkincil)', 'Enine kesme dalgası · Yalnızca katılarda yayılır'],
          ['Erken Uyarı İlkesi', 'P-dalgası algılandığında S-dalgası gelmeden uyarı üretilir'],
          ['Konum Belirleme', 'En az 3 sismograf istasyonunun kesişim noktası (üçgenleme)']
        ],
        turkiyeConnection: 'AFAD Deprem Dairesi ve Boğaziçi Üniversitesi Kandilli Rasathanesi (KRDAE), Türkiye genelindeki yüzlerce geniş bantlı sismograf istasyonuyla 7/24 anlık deprem izleme ve analiz ağı işletmektedir.',
        didYouKnow: 'S-dalgaları sıvılardan geçemediği için Dünya’nın dış çekirdeğinin sıvı demir-nikelden oluştuğu, tam da karşı yarımküredeki S-dalgası gölge bölgesi sayesinde keşfedildi.',
        curriculum: '10. Sınıf · Mekanik Dalgalar (Enine ve Boyuna Dalgalar, Deprem Dalgaları)',
        simCode: 'FİZ.10.4.7',
        simLabel: '10. Sınıf · Deprem Dalgaları ve Sismograf',
        quiz: {
          question: 'Bir istasyona P-dalgasından 10 saniye sonra S-dalgası ulaşıyorsa (v_P ≈ 6 km/s, v_S ≈ 3,5 km/s), merkez üssü yaklaşık kaç km uzaklıktadır?',
          options: [
            'Yaklaşık 84 km',
            'Yaklaşık 10 km',
            'Yaklaşık 350 km'
          ],
          correct: 0,
          explain: 'd ≈ (6 × 3,5) / (6 − 3,5) × 10 = (21 / 2,5) × 10 = 84 km olarak hesaplanır.'
        },
        speech: 'Hassas Sismograf ve P ile S Dalgaları. Deprem odağından önce hızlı boyuna P dalgaları, ardından daha yıkıcı enine S dalgaları yayılır. Sismograf, asılı kütlenin eylemsizliğinden yararlanarak zemin hareketini kaydeder. İki dalganın varış süresi farkı merkez üssü uzaklığını belirler ve erken uyarı sistemlerine kritik saniyeler kazandırır.'
      },
      {
        era: 'Rezonans Koruması',
        tag: 'Taban İzolasyonu',
        title: 'Kurşun Çekirdekli Taban İzolatörleri',
        image: 'assets/exhibits/seismic-isolator.jpg',
        metrics: ['%70–80 İvme Azalımı', 'Periyot Uzatma', 'Şehir Hastaneleri'],
        story: 'Depremde binaları yıkan en büyük etken, zemin sarsıntısının baskın frekansıyla binanın doğal salınım frekansının çakışması yani rezonanstır. Temel ile bina arasına yerleştirilen kurşun-kauçuk izolatörler, yapıyı zeminden esnekçe ayırarak bu rezonansı kırar.',
        howItWorks: [
          'Alternatif vulkanize kauçuk ve çelik levha katmanları, düşeyde binanın devasa ağırlığını taşırken yatayda kontrollü esneklik sağlar.',
          'Yatay rijitlik (k) azaltıldığı için yapının doğal salınım periyodu T = 2π√(m/k) yaklaşık 0,5 saniyeden 2,5–3,5 saniyeye uzar.',
          'Ortadaki saf kurşun çekirdek, deprem sırasında plastik şekil değiştirerek sismik kinetik enerjiyi ısıya dönüştürür ve sönümler.'
        ],
        principle: 'T = 2π · √(m / k)',
        principleNote: 'T: yapının doğal periyodu (s) · m: yapı kütlesi (kg) · k: yatay yay sabiti (N/m) — k küçüldükçe T uzar',
        specs: [
          ['İvme Azaltımı', 'Üst katlara iletilen yatay deprem ivmesinde %70–80 düşüş'],
          ['Yatay Yer Değiştirme', 'Deprem anında ±30 ile ±50 cm kontrollü salınım'],
          ['Sönüm Mekanizması', 'Kurşun çekirdeğin histeretik plastik enerji yutumu'],
          ['Örnek Uygulama', 'Deprem sonrası kesintisiz çalışması gereken hastaneler']
        ],
        turkiyeConnection: 'İstanbul Başakşehir Çam ve Sakura Şehir Hastanesi (2.068 izolatör) başta olmak üzere Türkiye’deki 100 yatak üstü yeni devlet hastaneleri ve viyadükler sismik izolatör teknolojisiyle inşa edilmektedir.',
        didYouKnow: '6 Şubat 2023 depremlerinde sismik izolatörlü bölge hastaneleri ağır sarsıntıya rağmen yapısal hasar almadan ayakta kalarak ameliyat ve acil servis hizmetlerini kesintisiz sürdürdü.',
        curriculum: '10. Sınıf · Rezonans · 12. Sınıf · Basit Harmonik Hareket ve Yay Periyodu',
        simCode: 'FİZ.10.4.6',
        simLabel: '10. Sınıf · Rezonans ve Sismik İzolatör',
        quiz: {
          question: 'Taban izolatörleri bir binanın yatay esnekliğini artırıp (k’yı küçültüp) doğal periyodunu uzattığında hangi tehlikeyi önler?',
          options: [
            'Deprem dalgalarının yüksek enerjili kısa periyotlu bileşenleriyle rezonansa girmeyi',
            'Binanın yerçekimi ağırlığını artırmayı',
            'Rüzgârın yönünü değiştirmeyi'
          ],
          correct: 0,
          explain: 'Deprem enerjisi çoğunlukla 0,2–1,0 saniye periyot bandında yoğunlaşır; izolatör binanın periyodunu 2,5–3,5 saniyeye çekerek rezonans bölgesinden uzaklaştırır.'
        },
        speech: 'Kurşun çekirdekli taban izolatörleri. Temel ile üst yapı arasına yerleştirilen kauçuk ve çelik katmanlar binanın doğal salınım periyodunu uzatarak zemin sarsıntısıyla rezonansa girmesini önler. Ortadaki saf kurşun çekirdek ise deprem enerjisini ısıya dönüştürerek sönümler; böylece üst katlara iletilen ivme yüzde 70 ile 80 oranında azalır.'
      },
      {
        era: 'Yüksek Yapılar',
        tag: 'Pasif Sönümleme',
        title: 'Ayarlı Kütle Sönümleyici (TMD)',
        image: 'assets/exhibits/tmd-damper.jpg',
        metrics: ['Ters Faz Sarkaç', 'Hidrolik Sönüm', 'Gökdelen & Kule'],
        story: 'Yüzlerce metre yüksekliğindeki kule ve gökdelenler güçlü rüzgâr veya uzak depremlerde dev bir ters sarkaç gibi salınır. Yapının üst katlarına asılan yüzlerce tonluk Ayarlı Kütle Sönümleyici (TMD), yapının hareketine ters fazda salınarak tepe ivmesini ve salınım genliğini bastırır.',
        howItWorks: [
          'Dev çelik küre veya blok, çelik halatlarla asılarak salınım frekansı yapının temel doğal frekansına (f_TMD ≈ f_yapı) tam ayarlanır.',
          'Rüzgâr veya sarsıntı binayı bir yöne ittiğinde, eylemsizlik nedeniyle sarkaç kütle faz gecikmesiyle ters yönde karşı kuvvet uygular.',
          'Kütleye bağlı hidrolik pistonlar bu bağıl hareketin kinetik enerjisini akışkan sürtünmesiyle ısıya çevirerek salınımı hızla söndürür.'
        ],
        principle: 'f_TMD = (1 / 2π) · √(g / L) ≈ f_yapı',
        principleNote: 'Sarkaç boyu (L), sönümleyicinin doğal frekansı binanın temel salınım frekansına eşit olacak şekilde tasarlanır',
        specs: [
          ['Tipik Kütle', 'Binanın toplam kütlesinin yaklaşık %1–2’si (300–800 ton)'],
          ['Salınım Azaltımı', 'Tepe ivmesi ve genliğinde %30–45 oranında düşüş'],
          ['Sönümleyici Tipi', 'Pasif sistem — elektrik kesintisinde bile kesintisiz çalışır'],
          ['İkonik Örnek', 'Taipei 101’de 660 tonluk altın renkli çelik sarkaç küre']
        ],
        turkiyeConnection: 'Türkiye’deki yüksek iletişim kuleleri, uzun açıklıklı yaya köprüleri ve yüksek katlı modern yapılarda rüzgâr kaynaklı titreşim konforu ve sismik sönümleme için ayarlı kütle sönümleyici mühendisliği uygulanmaktadır.',
        didYouKnow: 'TMD tamamen pasif bir fizik mekanizmasıdır; hiçbir motor veya dış elektrik kaynağı olmadan, yalnızca kütleçekimi, eylemsizlik ve hidrolik sürtünmeyle yüz binlerce tonluk bir gökdeleni dizginler.',
        curriculum: '11. Sınıf · Eylemsizlik ve Momentum · 12. Sınıf · Basit Sarkaç ve Sönümlü Salınımlar',
        simCode: 'FİZ.10.4.1',
        simLabel: '10. Sınıf · Basit Sarkaç ve Yay Sarkacı',
        quiz: {
          question: 'Ayarlı Kütle Sönümleyici’nin (TMD) bir kuledeki salınımı en verimli biçimde bastırması için doğal frekansı neye eşitlenmelidir?',
          options: [
            'Kulenin kendi temel doğal salınım frekansına',
            'Ses hızının sayısal değerine',
            'Sıfıra (hiç hareket etmeyecek şekilde sabitlenmelidir)'
          ],
          correct: 0,
          explain: 'Sönümleyici yapının doğal frekansına ayarlandığında, yapının titreşim enerjisini rezonans eşleşmesiyle kendi üzerine çeker ve hidrolik pistonlarla ısıya dönüştürür.'
        },
        speech: 'Ayarlı kütle sönümleyici. Yüksek kulelerin ve gökdelenlerin üst katlarına asılan yüzlerce tonluk dev sarkaç kütle, yapının doğal frekansına tam olarak ayarlanır. Rüzgâr veya deprem binayı bir yöne eğdiğinde sarkaç ters fazda karşı kuvvet uygular ve hidrolik pistonlar salınım enerjisini ısıya çevirerek binanın sallantısını yüzde 40’a kadar azaltır.'
      },
      {
        era: 'Deneysel Sismik',
        tag: 'Dinamik Test',
        title: '6 Serbestlik Dereceli Sarsma Tablası ve Yapısal Deney',
        image: 'assets/exhibits/seismic-shake-table.jpg',
        metrics: ['6 Serbestlik Derecesi', 'F = m · a', 'Gerçek Deprem Kaydı'],
        story: 'Yeni köprü ayaklarının, sismik izolatörlerin ve çok katlı bina tasarımlarının gerçek bir depremde nasıl davranacağını anlamak için mühendisler, yapıları laboratuvar ölçeğinde sarsma tablalarına (shake table) yerleştirir. Bilgisayar kontrollü hidrolik pistonlar, geçmiş büyük depremlerin ivme kayıtlarını birebir yeniden oynatır.',
        howItWorks: [
          'Çelik test platformunun altındaki 6 hidrolik aktüatör (Stewart platformu), 3 öteleme (X, Y, Z) ve 3 dönme (yalpa, yunuslama, sapma) hareketini eşzamanlı uygular.',
          'Model yapı üzerindeki ivmeölçerler ve yer değiştirme sensörleri, her katın bağıl ötelenmesini (göreli kat ötelemesi) milimetrenin yüzde biri hassasiyetle kaydeder.',
          'Veriler sayesinde yapıdaki zayıf kolon-kiriş birleşimleri ve burulma riskleri inşaat başlamadan önce tespit edilip güçlendirilir.'
        ],
        principle: 'F_atalet = −m · a_zemin(t)',
        principleNote: 'Hızlı zemin ivmelenmesi (a_zemin) sırasında yapının kütlesi (m) eylemsizlikle ters yönde kesme kuvveti doğurur',
        specs: [
          ['Hareket Ekseni', '6 serbestlik derecesi (3 öteleme + 3 dönme)'],
          ['Tahrik Sistemi', 'Yüksek hızlı servo-hidrolik aktüatörler'],
          ['Ölçüm Ağı', 'İvmeölçer, gerinim ölçer (strain gauge) ve lazer sensörler'],
          ['Test Senaryoları', '1999 Kocaeli, 2023 Kahramanmaraş ve yapay spektrum kayıtları']
        ],
        turkiyeConnection: 'ODTÜ, İTÜ ve Gebze Teknik Üniversitesi başta olmak üzere Türkiye’deki deprem mühendisliği laboratuvarlarındaki sarsma tablalarında bina, tarihi eser onarımı ve yerli taban izolatörü sertifikasyon testleri yürütülmektedir.',
        didYouKnow: 'Dünyanın en büyük sarsma tablalarından biri olan Japonya’daki E-Defense, 1.200 ton ağırlığındaki tam ölçekli 6 katlı betonarme binaları gerçek deprem ivmeleriyle test edebilecek güçtedir.',
        curriculum: '11. Sınıf · Newton’ın Hareket Yasaları ve Eylemsizlik · 10. Sınıf · Deprem Dalgaları',
        simCode: 'FİZ.11.1.4',
        simLabel: '11. Sınıf · Newton’ın Hareket Yasaları',
        quiz: {
          question: 'Deprem sırasında bir sarsma tablası yatay olarak aniden sağa ivmelenirse, üzerindeki ölçekli binanın üst katları eylemsizlik nedeniyle ilk anda hangi yöne eğilir?',
          options: [
            'Sola (zemin ivmesine zıt yöne)',
            'Sağa (zemin ivmesiyle aynı yöne)',
            'Yukarıya (düşey yönde)'
          ],
          correct: 0,
          explain: 'Newton’un 1. ve 2. yasaları gereği taban aniden sağa çekildiğinde üst kat kütlesi başlangıç konumunu korumaya çalışır ve zemine göre sola eğilerek kolonlarda kesme kuvveti oluşturur.'
        },
        speech: 'Altı Serbestlik Dereceli Sarsma Tablası. Bilgisayar kontrollü altı hidrolik pistonla çalışan bu platform, geçmiş büyük depremlerin gerçek ivme kayıtlarını laboratuvarda yeniden üretir. Üzerine kurulan ölçekli binalardaki sensörler, katlar arası ötelenmeyi ve atalet kuvvetlerini ölçerek yapıların deprem dayanıklılığını inşaat öncesinde doğrular.'
      },
      {
        era: 'Geoteknik Mühendislik',
        tag: 'Basınç & Akışkan',
        title: 'Zemin Sıvılaşması Deney Tankı ve Boşluk Suyu Basıncı',
        image: 'assets/exhibits/seismic-liquefaction.jpg',
        metrics: ['σ′ = σ − u', 'Doygun Kumlu Zemin', 'Boşluk Suyu Basıncı'],
        story: 'Büyük depremlerde binaların hiç kırılmadan yana yatmasının başlıca nedenlerinden biri zemin sıvılaşmasıdır. Yeraltı su seviyesi yüksek gevşek kumlu zeminler tekrarlı sarsıntıyla sıkışmaya çalıştığında, su hızla kaçamadığı için boşluk suyu basıncı yükselir; kum taneleri birbirinden ayrılır ve sağlam zemin anlık olarak ağır bir sıvı gibi davranır.',
        howItWorks: [
          'Şeffaf tanktaki suyla doygun gevşek kum tabakasının üzerinde duran model temel, normalde taneler arası sürtünme ve efektif gerilme (σ′) sayesinde yük taşır.',
          'Tekrarlı deprem sarsıntısı uygulandığında kum taneleri daha sıkı dizilmek ister ve aradaki suyu sıkıştırarak piyezometre tüplerinde görülen boşluk suyu basıncını (u) hızla yükseltir.',
          'Boşluk suyu basıncı toplam zemin basıncına eşitlendiğinde (u = σ) efektif gerilme sıfırlanır (σ′ = 0); zemin taşıma gücünü kaybeder ve bina batar veya devrilir.'
        ],
        principle: 'σ′ = σ − u   (u → σ  ⇒  σ′ → 0)',
        principleNote: 'σ′: efektif (taşıyıcı) gerilme · σ: toplam zemin basıncı · u: boşluk suyu basıncı (Pa)',
        specs: [
          ['Riskli Zemin', 'Su tablası yüzeye yakın, gevşek siltli-kumlu alüvyon'],
          ['Fiziksel Değişim', 'Katı taneli taşıyıcı iskeletten süspansiyon/sıvı davranışına geçiş'],
          ['Gözlem Düzeneği', 'Şeffaf tank + boşluk suyu basıncı piyezometre boruları'],
          ['Mühendislik Çözümü', 'Derin kazık temeller, taş kolon ve jet-grout zemin iyileştirme']
        ],
        turkiyeConnection: '1999 Adapazarı ve 2023 İskenderun/Gölbaşı gibi alüvyon zeminli bölgelerde gözlenen sıvılaşma hasarları sonrası, Türkiye Bina Deprem Yönetmeliği’nde zemin sıvılaşma analizi ve temel iyileştirme zorunlu mühendislik adımı hâline getirildi.',
        didYouKnow: 'Sıvılaşan kumlu zeminde yeraltındaki boş borular, yakıt tankları ve hafif yapılar Arşimet kaldırma kuvvetinin etkisiyle bazen toprağın içinden yüzeye doğru yükselerek dışarı çıkar.',
        curriculum: '9. Sınıf · Katı ve Sıvı Basıncı, Kaldırma Kuvveti · 10. Sınıf · Deprem Mühendisliği',
        simCode: 'FİZ.9.3.1',
        simLabel: '9. Sınıf · Katı Basıncı ve Yüzey Alanı',
        quiz: {
          question: 'Deprem sarsıntısı altında suyla doygun gevşek kumlu zeminde sıvılaşma başladığında aşağıdaki fiziksel niceliklerden hangisi meydana gelir?',
          options: [
            'Boşluk suyu basıncı (u) toplam gerilmeye yaklaşır ve efektif taşıyıcı gerilme (σ′) sıfıra düşer',
            'Kum taneleri birbirine kimyasal olarak kaynayarak betonlaşır',
            'Zeminin yoğunluğu sıfıra düşer ve tüm su buharlaşır'
          ],
          correct: 0,
          explain: 'σ′ = σ − u bağıntısına göre sarsıntıyla su basıncı (u) yükselip toplam gerilmeye (σ) eşitlendiğinde taneler arası sürtünme ve taşıma gücü kaybolur.'
        },
        speech: 'Zemin Sıvılaşması Deney Tankı. Yeraltı suyu yüksek gevşek kumlu zeminler deprem sırasında sarsıldığında su hızla dışarı çıkamaz ve boşluk suyu basıncı aniden yükselir. Kum taneleri arasındaki temas ve sürtünme kaybolduğunda zemin birkaç saniyeliğine ağır bir sıvıya dönüşür ve üzerindeki yapılar hasar almadan yana yatabilir. Mühendisler kazık temeller ve zemin iyileştirmeyle bu riski önler.'
      }
    ]
  },

  medical_physics: {
    id: 'medical_physics',
    wing: 'Bilim Lisesi · Biyofizik Kanadı',
    title: 'Tıbbi Fizik ve Görüntüleme Sergisi',
    subtitle: 'İyonlaştırıcı radyasyon olmadan süperiletken MR, antimaddeyle PET tarama ve Doppler ultrason.',
    accent: '#34D399',
    roomTint: 0x091a16,
    exhibits: [
      {
        era: 'Manyetik Rezonans',
        tag: 'Süperiletken Görüntüleme',
        title: 'MR (Süperiletken Manyetik Rezonans Görüntüleme)',
        image: 'assets/exhibits/mri-scanner.jpg',
        metrics: ['3 Tesla Süperiletken', 'Radyasyonsuz', 'Larmor Rezonansı'],
        story: 'Manyetik Rezonans (MR) cihazı X-ışını kullanmadan vücuttaki yumuşak dokuları milimetre altı netlikle görüntüler. Sıvı helyumla soğutulan süperiletken mıknatıs, dokulardaki su moleküllerinin hidrojen protonlarını hizalar ve radyo dalgası yankılarından 3B harita çıkarır.',
        howItWorks: [
          '1,5 veya 3 Tesla şiddetindeki süperiletken ana mıknatıs, vücuttaki hidrojen çekirdeklerinin (protonların) manyetik spinlerini güçlü alan yönünde hizalar.',
          'Larmor rezonans frekansında gönderilen kısa radyo frekansı (RF) darbesi protonları uyararak eksenlerinden saptırır.',
          'RF darbesi kesildiğinde protonlar eski hizalarına dönerken doku tipine özgü zayıf radyo sinyalleri yayar; gradyan bobinleri bu sinyallerden kesitsel görüntü üretir.'
        ],
        principle: 'f_L = (γ / 2π) · B₀',
        principleNote: 'f_L: Larmor rezonans frekansı (MHz) · γ/2π ≈ 42,58 MHz/T (hidrojen protonu) · B₀: ana manyetik alan (T)',
        specs: [
          ['Ana Manyetik Alan', '1,5 T – 3,0 T (Dünya manyetik alanının ~60.000 katı)'],
          ['Rezonans Frekansı', '3 Tesla’da ~127,7 MHz (radyo dalgası bandı)'],
          ['Radyasyon Tipi', 'İyonlaştırıcı radyasyon içermez (tamamen RF + manyetik alan)'],
          ['Soğutma Sistemi', 'Sıvı helyum kriyostatı (−269 °C / 4,2 K)']
        ],
        turkiyeConnection: 'ASELSAN ve Bilkent Üniversitesi UMRAM iş birliğiyle Türkiye’nin ilk yerli manyetik rezonans görüntüleme (MR) sistemi ve süperiletken mıknatıs altyapısı geliştirilmektedir.',
        didYouKnow: 'MR cihazında 3 Tesla manyetik alan o kadar güçlüdür ki ana mıknatıs cihaz kapalı görünse bile 7/24 sürekli açıktır; bu yüzden odaya ferromanyetik metal eşyalarla girilmez.',
        curriculum: '11. Sınıf · Manyetizma · 12. Sınıf · Modern Fiziğin Teknolojideki Uygulamaları (MR Görüntüleme)',
        simCode: 'FİZ.11.2.6',
        simLabel: '11. Sınıf · Akım Makarası Manyetik Alanı',
        quiz: {
          question: 'MR cihazının yumuşak dokuları yüksek kontrastla ve iyonlaştırıcı radyasyon vermeden görüntülemesi hangi fiziksel olaya dayanır?',
          options: [
            'Güçlü manyetik alandaki hidrojen protonlarının radyo dalgalarıyla rezonansa girmesine',
            'Yüksek enerjili X-ışınlarının kemiklerce soğurulmasına',
            'Ses dalgalarının dokudan yansımasına'
          ],
          correct: 0,
          explain: 'MR, dokulardaki su ve yağ yoğunluğuna bağlı hidrojen protonlarının Larmor frekansındaki manyetik rezonans sinyallerini ölçer.'
        },
        speech: 'Süperiletken Manyetik Rezonans Görüntüleme. MR cihazı X ışını kullanmadan yumuşak dokuları yüksek ayrıntıyla görüntüler. Sıvı helyumla soğutulan 3 Tesla gücündeki süperiletken mıknatıs vücuttaki hidrojen protonlarını hizalar; gönderilen radyo dalgalarıyla rezonansa giren protonların geri yaydığı sinyallerden üç boyutlu tıbbi kesitler oluşturulur.'
      },
      {
        era: 'Nükleer Tıp',
        tag: 'Antimadde Tanı',
        title: 'PET Tarayıcı: Pozitron Yok Olması ve Antimadde',
        image: 'assets/exhibits/pet-scanner.jpg',
        metrics: ['511 keV Gama Çifti', '180° Zıt Fotonlar', 'Antimadde Fiziği'],
        story: 'Pozitron Emisyon Tomografisi (PET), antimadde fiziğinin hastanelerde hayat kurtaran en doğrudan uygulamasıdır. Metabolizması hızlı hücrelerde biriken özel işaretli glikozun saldığı pozitronlar, elektronlarla buluşup zıt yönlü iki gama fotonuna dönüşerek hücresel aktiviteyi haritalar.',
        howItWorks: [
          'Hastaya verilen çok düşük dozlu Flor-18 işaretli glikoz (FDG), yüksek enerji tüketen dokularda yoğunlaşır ve beta-artı bozunmasıyla pozitron (e⁺) yayar.',
          'Pozitron yalnızca ~1 mm ilerledikten sonra dokudaki bir elektronla (e⁻) karşılaşır; madde-antimadde yok olmasıyla kütle tamamen enerjiye dönüşür.',
          'Momentumun korunumu gereği tam 180° zıt yönde fırlayan iki 511 keV gama fotonunu halka dedektörler eşzamanlı yakalayarak kaynağın yerini nokta atışı belirler.'
        ],
        principle: 'e⁺ + e⁻ → γ₁ + γ₂   (E_γ = m_e · c² = 511 keV)',
        principleNote: 'Elektron ve pozitronun durgun kütle enerjisi, momentum korunumuyla tam zıt yönlü iki 511 keV gama fotonuna dönüşür',
        specs: [
          ['Foton Enerjisi', 'Her bir gama fotonu tam 511 keV'],
          ['Açısal Dağılım', '180° zıt yönlü eşzamanlı (koinsidans) algılama'],
          ['Dedektör Kristali', 'Lutesyum oksiortosilikat (LSO) sintilasyon blokları'],
          ['Radyoizotop Yarı Ömrü', 'Flor-18 (¹⁸F) yarı ömrü ≈ 109,8 dakika']
        ],
        turkiyeConnection: 'Türkiye genelindeki şehir hastaneleri ve üniversite nükleer tıp merkezlerinde siklotronlarla üretilen Flor-18 izotopları erken kanser ve beyin metabolizması tanısında günlük olarak kullanılmaktadır.',
        didYouKnow: 'Bir PET taraması sırasında vücudun içinde saniyede milyonlarca gerçek madde-antimadde yok olma tepkimesi gerçekleşir ve Einstein’ın E = mc² denklemi doğrudan tıbbi teşhise dönüşür.',
        curriculum: '12. Sınıf · Atom Altı Parçacıklar (Antimadde) · Modern Fiziğin Teknolojideki Uygulamaları (PET)',
        simCode: 'FİZ.12.1.4',
        simLabel: '12. Sınıf · Momentumun Korunumu',
        quiz: {
          question: 'PET tarayıcısında pozitron-elektron yok olmasından çıkan iki 511 keV gama fotonunun tam 180° zıt yönlere gitmesinin fiziksel nedeni nedir?',
          options: [
            'Çizgisel momentumun korunumu',
            'Manyetik alanın fotonları itmesi',
            'Ses dalgalarının kırılması'
          ],
          correct: 0,
          explain: 'Durgun hâle yakın buluşan elektron-pozitron çiftinin toplam momentumu sıfıra yakındır; bu yüzden oluşan iki foton eşit büyüklükte ve zıt yönlü momentumla ayrılır.'
        },
        speech: 'PET Tarayıcı ve Pozitron Yok Olması. Pozitron Emisyon Tomografisi, antimadde fiziğinin hastanelerdeki en çarpıcı uygulamasıdır. İşaretli glikozun yaydığı pozitron dokudaki bir elektronla birleştiğinde kütle enerjiye dönüşür ve momentumun korunumu gereği tam 180 derece zıt yönde iki 511 kiloelektronvolt gama fotonu fırlar. Halka dedektörler bu eşzamanlı ışımayı yakalayarak hücresel aktiviteyi görüntüler.'
      },
      {
        era: 'Tıbbi Akustik',
        tag: 'Piezoelektrik & Doppler',
        title: 'Tıbbi Ultrason ve Doppler Kan Akışı Görüntüleme',
        image: 'assets/exhibits/ultrasound-doppler.jpg',
        metrics: ['2 – 18 MHz Ses', 'Piezoelektrik Prob', 'Doppler Kan Hızı'],
        story: 'Tıbbi ultrason, insan kulağının duyamadığı megahertz frekansındaki ses dalgalarıyla iç organları gerçek zamanlı görüntüler. Renkli Doppler modu ise hareketli alyuvarlardan yansıyan sesin frekans kaymasını ölçerek damarlardaki kan akış hızını ve yönünü canlı olarak gösterir.',
        howItWorks: [
          'Prob içindeki piezoelektrik kristallere yüksek frekanslı alternatif gerilim uygulanır; kristaller titreşerek 2–18 MHz ultrason darbeleri üretir.',
          'Ses dalgaları farklı akustik empedansa sahip doku sınırlarından yansıyıp proba döner; gidiş-dönüş süresi derinliği (d = v·t / 2) verir.',
          'Kan hücreleri proba yaklaşırken yansıyan sesin frekansı artar (kırmızı), uzaklaşırken azalır (mavi); böylece damar tıkanıklıkları anında saptanır.'
        ],
        principle: 'd = (v · t) / 2   ·   Δf = (2 · f₀ · v_kan · cos θ) / c_ses',
        principleNote: 'v ≈ 1.540 m/s (yumuşak dokuda ses hızı) · Δf: Doppler frekans kayması · v_kan: kan akış hızı',
        specs: [
          ['Frekans Bandı', '2 – 18 MHz (yüksek frekans → daha yüksek çözünürlük)'],
          ['Dokuda Ses Hızı', 'Ortalama c_ses ≈ 1.540 m/s'],
          ['Jel Kullanım Nedeni', 'Hava boşluğunu giderip akustik empedans uyumu sağlamak'],
          ['Güvenlik', 'Mekanik ses dalgası — gebelik takibinde tamamen güvenli']
        ],
        turkiyeConnection: 'Üniversitelerimizin biyomedikal mühendisliği bölümleri, yerli ultrason probları ve yapay zekâ destekli Doppler akış analizi yazılımları üzerine klinik projeler yürütmektedir.',
        didYouKnow: 'Ultrason jeli sürülmeden prob doğrudan cilde değdirilirse, aradaki mikroskobik hava tabakası akustik empedans farkı nedeniyle ses dalgalarının %99,9’unu geri yansıtır ve görüntü oluşmaz.',
        curriculum: '10. Sınıf · Ses Dalgaları ve Yankı · 12. Sınıf · Doppler Olayı ve Ultrason Görüntüleme',
        simCode: 'FİZ.10.4.6-doppler',
        simLabel: '10. Sınıf · Doppler Olayı',
        quiz: {
          question: 'Ultrason çekimi öncesinde cilde jel sürülmesinin temel fiziksel amacı nedir?',
          options: [
            'Prob ile cilt arasındaki hava boşluğunu yok ederek ses dalgalarının yansımasını önlemek',
            'Cildi soğutarak süperiletken hâle getirmek',
            'X-ışınlarının cilde geçmesini engellemek'
          ],
          correct: 0,
          explain: 'Hava ile yumuşak doku arasındaki akustik empedans farkı çok büyüktür; jel aradaki havayı uzaklaştırarak ses enerjisinin dokuya verimli geçmesini sağlar.'
        },
        speech: 'Tıbbi Ultrason ve Doppler Kan Akışı Görüntüleme. Prob içindeki piezoelektrik kristaller 2 ile 18 megahertz arasında ses darbeleri üretir. Dokulardan dönen yankıların süresi organların derinliğini haritalarken, hareketli kan hücrelerinden yansıyan sesin Doppler frekans kayması damarlardaki kan akışının hızını ve yönünü canlı olarak gösterir.'
      },
      {
        era: '1971 · 3B Radyoloji',
        tag: 'X-Işını Tomografisi',
        title: 'Bilgisayarlı Tomografi (BT): X-Işını Zayıflaması ve 3B Kesit',
        image: 'assets/exhibits/medical-ct-scanner.jpg',
        metrics: ['Beer-Lambert Yasası', '360° Dönen Tüp', 'Hounsfield Ölçeği'],
        story: 'Klasik röntgen tüm organları tek bir düzlemde üst üste bindirirken, Bilgisayarlı Tomografi (BT) hastanın etrafında saniyede birkaç kez 360 derece dönen X-ışını tüpü ve halka dedektörlerle vücudun milimetre inceliğinde üç boyutlu kesit haritasını çıkarır.',
        howItWorks: [
          'Yüksek gerilimli X-ışını tüpü ile karşısındaki çok sıralı dedektör yay, halka gantri içinde kayma halkaları (slip ring) üzerinden yüksek hızla döner.',
          'X-ışınları kemik, kas, su ve hava gibi farklı yoğunluktaki dokulardan geçerken Beer-Lambert yasasına (I = I₀·e⁻μˣ) göre farklı oranlarda soğurulur.',
          'Yüzlerce açıdan toplanan zayıflama verileri ters Radon dönüşümü algoritmasıyla işlenerek her vokselin Hounsfield yoğunluk değeri hesaplanır ve 3B görüntü oluşturulur.'
        ],
        principle: 'I = I₀ · e^(−μ · x)',
        principleNote: 'I: geçen X-ışını şiddeti · I₀: gelen şiddet · μ: dokunun lineer zayıflatma katsayısı · x: doku kalınlığı',
        specs: [
          ['Gantri Dönüş Hızı', 'Tam 360° tur yalnızca ~0,25 – 0,5 saniye'],
          ['Yoğunluk Ölçeği', 'Hava: −1000 HU · Su: 0 HU · Yoğun kemik: +1000 HU'],
          ['Kesit Kalınlığı', 'Modern çok kesitli BT’de < 0,5 milimetre'],
          ['Foton Enerjisi', 'Tipik 80 – 140 kVp tanısal X-ışını spektrumu']
        ],
        turkiyeConnection: 'Acil travma, akciğer ve damar anjiyografisi tanısında Türkiye genelindeki tüm bölge hastanelerinde yüksek hızlı çok kesitli BT sistemleri ve düşük dozlu yapay zekâ rekonstrüksiyon yazılımları kullanılmaktadır.',
        didYouKnow: '1979 Nobel Tıp Ödülü’nü kazandıran ilk BT tarayıcısının tek bir beyin kesitini hesaplaması saatler sürüyordu; günümüz BT cihazları kalbin tek bir atışı arasında tüm göğüs kafesini 3B tarayabiliyor.',
        curriculum: '12. Sınıf · X-Işınları ve Elektromanyetik Spektrum · Modern Fiziğin Teknolojideki Uygulamaları (BT)',
        simCode: 'FİZ.12.3.5',
        simLabel: '12. Sınıf · Elektromanyetik Dalga Spektrumu',
        quiz: {
          question: 'Bilgisayarlı Tomografi (BT) görüntüsünde kemiklerin parlak beyaz, akciğer içi havanın ise siyah görünmesinin temel fiziksel nedeni nedir?',
          options: [
            'Kemiğin yüksek atom numaralı kalsiyum içeriğiyle X-ışınlarını havaya göre çok daha güçlü soğurması',
            'Kemiklerin kendi kendine görünür ışık yayması',
            'Akciğerdeki havanın X-ışınlarını tamamen geri yansıtması'
          ],
          correct: 0,
          explain: 'Zayıflatma katsayısı μ yoğunluk ve atom numarasıyla büyür; kemik X-ışınlarını güçlü biçimde zayıflatırken hava neredeyse hiç soğurmadan geçirir.'
        },
        speech: 'Bilgisayarlı Tomografi ve X Işını Zayıflaması. Klasik röntgenin aksine BT cihazı, hastanın etrafında saniyede birkaç kez dönen X ışını tüpü ve halka dedektörlerle yüzlerce açıdan veri toplar. Dokuların ışını farklı oranlarda soğurması Beer Lambert yasasıyla hesaplanır ve bilgisayar algoritmaları bu verileri milimetrik üç boyutlu kesitlere dönüştürür.'
      },
      {
        era: 'Hassas Radyoterapi',
        tag: 'Parçacık Tedavisi',
        title: 'Proton Terapi: Bragg Zirvesi ile Nokta Atışı Tedavi',
        image: 'assets/exhibits/medical-proton-therapy.jpg',
        metrics: ['70 – 250 MeV Proton', 'Bragg Zirvesi', 'Sağlıklı Doku Koruması'],
        story: 'Geleneksel X-ışını radyoterapisi vücuttan geçerken tümörün önündeki ve arkasındaki sağlıklı dokulara da doz bırakır. Proton terapide ise siklotronda hızlandırılan protonlar, Bragg Zirvesi fiziği sayesinde enerjilerinin neredeyse tamamını tam hedeflenen derinlikte boşaltıp durur.',
        howItWorks: [
          'Siklotron veya senkrotron hızlandırıcısı, hidrojen çekirdeklerini (protonları) ışık hızının yaklaşık %60’ına (70–250 MeV) çıkarır.',
          'Dönen dev manyetik gantri, Lorentz kuvvetiyle proton demetini milimetre hassasiyetle hedef tümörün 3B geometrisine yönlendirir.',
          'Proton dokuda ilerledikçe yavaşlar; hızı düştükçe çevredeki elektronlarla etkileşim süresi artar ve durmadan hemen önce enerjisinin büyük kısmını keskin bir tepeyle (Bragg Zirvesi) tümöre bırakır.'
        ],
        principle: '−dE / dx ∝ (z² / v²)',
        principleNote: 'Bethe-Bloch durdurma gücü: parçacığın hızı (v) azaldıkça birim mesafede bıraktığı enerji (−dE/dx) hızla yükselir',
        specs: [
          ['Proton Enerjisi', '70 – 250 MeV (enerji ayarıyla 3–30 cm derinlik kontrolü)'],
          ['Çıkış Dozu', 'Bragg Zirvesi’nin hemen arkasında doz neredeyse sıfıra iner'],
          ['Kritik Kullanım', 'Çocukluk çağı tümörleri, beyin tabanı ve göz çevresi dokular'],
          ['Demet Yönlendirme', 'Manyetik tarama bobinleriyle kalem-uç (pencil-beam) boyama']
        ],
        turkiyeConnection: 'Türkiye’deki medikal fizik ve nükleer tıp araştırma merkezleri ile TENMAK hızlandırıcı programları, yüksek hassasiyetli parçacık radyoterapisi ve dozimetri teknolojileri üzerine uzmanlık geliştirmektedir.',
        didYouKnow: 'Protonların vücut içinde tam olarak kaç santimetre derinde duracağını, hızlandırıcıdan çıktıkları kinetik enerji belirler; doktorlar katman katman enerji değiştirerek tümörü 3B bir fırça gibi tarar.',
        curriculum: '11. Sınıf · Yüklü Parçacıklara Manyetik Kuvvet · 12. Sınıf · Parçacık Hızlandırıcılar ve Modern Fizik',
        simCode: 'FİZ.11.2.8-lorentz',
        simLabel: '11. Sınıf · Yüklü Parçacığa Manyetik Kuvvet',
        quiz: {
          question: 'Proton terapinin kritik organların (ör. beyin veya omurilik) yakınındaki tümörlerde X-ışınına göre büyük avantaj sağlamasının temel fiziksel nedeni nedir?',
          options: [
            'Protonların enerjilerinin büyük bölümünü belirli bir derinlikteki Bragg Zirvesi’nde bırakıp arkasındaki dokuya neredeyse hiç doz vermemesi',
            'Protonların ışık hızından daha hızlı hareket etmesi',
            'Protonların yüksüz nötr parçacıklar olması'
          ],
          correct: 0,
          explain: 'Durdurma gücü 1/v² ile büyüdüğü için protonlar tam durma noktasında keskin bir enerji zirvesi yapar ve hemen ardından durarak arka dokuları korur.'
        },
        speech: 'Proton Terapi ve Bragg Zirvesi. Siklotronda hızlandırılan protonlar vücuda girdiğinde yol boyunca yavaşlar ve hızları düştükçe birim mesafede bıraktıkları enerji artar. Böylece enerjilerinin neredeyse tamamını tam hedef derinlikteki Bragg Zirvesi’nde boşaltıp dururlar; tümörün arkasındaki sağlıklı organlar radyasyondan korunur.'
      }
    ]
  },

  teknofest: {
    id: 'teknofest',
    wing: 'Teknoloji Vadisi · TEKNOFEST',
    title: 'TEKNOFEST Yarışma ve İnovasyon Merkezi',
    subtitle: 'Genç takımların yüksek irtifa roketleri, ultra verimli elektrikli araçları ve otonom su altı sistemlerinin fiziği.',
    accent: '#EF4444',
    roomTint: 0x1b0d10,
    exhibits: [
      {
        era: 'Aksaray · Tuz Gölü',
        tag: 'Roket & İtki Fiziği',
        title: 'TEKNOFEST Roket Yarışması: Yüksek İrtifa Roketi',
        image: 'assets/exhibits/teknofest-rocket.jpg',
        metrics: ['3.000+ m İrtifa', 'CP > CG Kararlılığı', 'Çift Paraşüt Kurtarma'],
        story: 'Her yıl Tuz Gölü’nde düzenlenen TEKNOFEST Roket Yarışması’nda lise ve üniversite takımları kendi tasarladıkları yüksek irtifa roketlerini fırlatır. Roketin dümdüz yükselmesi yalnızca motor itkisine değil, ağırlık merkezi (CG) ile aerodinamik basınç merkezi (CP) arasındaki hassas fiziksel dengeye bağlıdır.',
        howItWorks: [
          'Katı yakıtlı roket motoru yüksek hızlı sıcak gazı lüleden aşağı püskürtür; momentumun korunumu gereği roket ters yönde güçlü bir itki kuvvetiyle hızlanır.',
          'Kuyruktaki kanatçıklar aerodinamik basınç merkezini (CP) ağırlık merkezinin (CG) gerisinde tutar; rüzgâr sapması oluştuğunda hava kuvveti roketi otomatik olarak doğrultusuna döndürür.',
          'Avyonik uçuş bilgisayarı barometrik basınç ve ivmeölçer verisiyle tepe noktasını (apogee) algılar; önce sürüklenme paraşütünü, alçak irtifada ise ana paraşütü açarak güvenli kurtarma sağlar.'
        ],
        principle: 'Δv = v_e · ln(m₀ / m_f)',
        principleNote: 'Δv: hız değişimi (m/s) · v_e: egzoz gazı çıkış hızı (m/s) · m₀: fırlatma kütlesi · m_f: yakıt bittikten sonraki kuru kütle',
        specs: [
          ['Kararlılık Kuralı', 'CP, CG’nin en az 1–2 gövde çapı (kalibre) gerisinde olmalı'],
          ['Yarışma Kategorileri', 'Lise, Orta İrtifa (3.000 m), Yüksek İrtifa (6.000+ m) ve Zorlu Görev'],
          ['Uçuş Telemetrisi', 'Canlı GPS konumu, barometrik irtifa ve 3 eksen ivme kaydı'],
          ['Gövde Malzemesi', 'Hafif ve yüksek dayanımlı karbon fiber / fiberglas kompozit']
        ],
        turkiyeConnection: 'ROKETSAN yürütücülüğünde Aksaray Tuz Gölü’nde gerçekleştirilen TEKNOFEST Roket Yarışması, Türkiye’nin uzay ve havacılık mühendisliği insan kaynağını lise ve üniversite sıralarında yetiştiriyor.',
        didYouKnow: 'Roket kalkıştan hemen sonra yakıtını saniyeler içinde tükettiği için ağırlık merkezi (CG) uçuş boyunca öne kayar; takımlar tüm yanma süresi boyunca statik kararlılık marjını korumak zorundadır.',
        curriculum: '11. Sınıf · İtme ve Çizgisel Momentum · 12. Sınıf · Momentumun Korunumu ve Kütle Merkezi',
        simCode: 'FİZ.12.1.4-zengin',
        simLabel: '12. Sınıf · Su Roketi Tasarımı',
        quiz: {
          question: 'Bir yarışma roketinin uçuş sırasında takla atmadan kararlı biçimde yükselmesi için basınç merkezi (CP) ile ağırlık merkezi (CG) nasıl konumlanmalıdır?',
          options: [
            'Basınç merkezi (CP), ağırlık merkezinin (CG) kuyruğa yakın gerisinde olmalıdır',
            'Ağırlık merkezi (CG) kuyruk kanatçıklarının en ucunda olmalıdır',
            'İkisinin de konumu uçuş kararlılığını etkilemez'
          ],
          correct: 0,
          explain: 'CP, CG’nin gerisinde olduğunda rüzgârın oluşturduğu aerodinamik kuvvet roketi daima hareket yönüne geri döndüren düzeltici bir tork üretir.'
        },
        speech: 'TEKNOFEST Roket Yarışması ve Yüksek İrtifa Roketi. Her yıl Aksaray Tuz Gölü’nde genç takımların tasarladığı roketler kilometrelerce yüksekliğe fırlatılır. Roketin kararlı uçuşu için basınç merkezinin ağırlık merkezinin gerisinde kalması şarttır; avyonik uçuş bilgisayarı ise tepe noktasını algılayıp çift kademeli paraşüt sistemiyle roketi güvenle yere indirir.'
      },
      {
        era: 'Kocaeli · Körfez Pisti',
        tag: 'Aerodinamik & Enerji Verimi',
        title: 'Efficiency Challenge: Ultra Aerodinamik Elektrikli Araç',
        image: 'assets/exhibits/teknofest-efficiency-car.jpg',
        metrics: ['C_d < 0,15 Sürtünme', 'Karbon Monokok', 'TÜBİTAK Yarışması'],
        story: 'TÜBİTAK Efficiency Challenge Elektrikli Araç Yarışları’nda amaç en hızlı gitmek değil, birim elektrik enerjisiyle en uzun mesafeyi kat etmektir. Damla biçimli karbon fiber gövde, ultra ince lastikler ve verimli fırçasız motorlarla tek bir kilovat-saat enerjiyle yüzlerce kilometre yol alınır.',
        howItWorks: [
          'Hava direncini yenmek için gereken güç hızın küpüyle (v³) artar; bu yüzden damla kesitli gövde sürtünme katsayısını (C_d) 0,15’in altına indirir.',
          'İnce yüksek basınçlı lastikler ve seramik rulmanlar yuvarlanma direncini (F_y = C_rr · m · g) en aza çeker; karbon fiber monokok toplam kütleyi düşürür.',
          'Yerli tasarım batarya yönetim sistemi (BMS) ve rejeneratif frenleme, virajlardaki kinetik enerjiyi tekrar bataryaya geri kazandırır.'
        ],
        principle: 'P_hava = ½ · ρ · C_d · A · v³',
        principleNote: 'P_hava: hava direncine harcanan güç (W) · ρ: hava yoğunluğu · C_d: sürükleme katsayısı · A: ön kesit alanı (m²) · v: sürat (m/s)',
        specs: [
          ['Hedef Ölçüt', 'En düşük Wh/km (kilometre başına harcanan enerji)'],
          ['Ön Kesit ve Form', 'Dar alın alanı (A) + damla biçimli laminer akış gövdesi'],
          ['Tahrik Sistemi', 'Yüksek verimli fırçasız doğru akım (BLDC) hub motor'],
          ['Yerli Alt Sistemler', 'Motor sürücüsü, BMS, telemetri ve yerleşik şarj birimi']
        ],
        turkiyeConnection: 'TÜBİTAK tarafından düzenlenen Efficiency Challenge, yüzlerce üniversite ve lise takımının yerli elektrikli araç alt sistemleri (BMS, motor sürücü, araç kontrol ünitesi) geliştirmesine öncülük ediyor.',
        didYouKnow: 'Hava direnci gücü hızın küpüyle (v³) orantılı olduğu için, aracın hızını yalnızca 2 katına çıkarmak havayı yarmak için gereken motor gücünü tam 8 kat artırır.',
        curriculum: '10. Sınıf · İş, Güç ve Enerji Verimi · 9. Sınıf · Akışkanlar ve Aerodinamik Direnç',
        simCode: 'FİZ.10.2.3',
        simLabel: '10. Sınıf · Enerji Biçimleri ve Dönüşüm Zinciri',
        quiz: {
          question: 'Efficiency Challenge aracının sabit sürati 2 katına çıkarılırsa, yalnızca hava sürtünmesini yenmek için gereken güç kaç katına çıkar?',
          options: [
            '8 katına (2³)',
            '2 katına',
            '4 katına (2²)'
          ],
          correct: 0,
          explain: 'Hava direnci kuvveti v² ile, bu kuvvete karşı harcanan güç (P = F · v) ise v³ ile orantılıdır; hız 2 katına çıkınca güç 2³ = 8 kat artar.'
        },
        speech: 'TEKNOFEST Efficiency Challenge Elektrikli Araç. Bu yarışmada takımlar en az elektrik enerjisiyle en uzun mesafeyi kat etmeye çalışır. Hava direncine harcanan güç hızın küpüyle arttığı için damla biçimli karbon fiber gövde, ince düşük dirençli tekerlekler ve rejeneratif frenleme kullanılarak olağanüstü enerji verimliliğine ulaşılır.'
      },
      {
        era: 'Havuz Parkuru · Otonom ROV',
        tag: 'Hidrostatik & Sualtı Fiziği',
        title: 'İnsansız Su Altı Sistemleri: Otonom ROV ve Yüzerlik',
        image: 'assets/exhibits/teknofest-rov.jpg',
        metrics: ['Nötr Yüzerlik', '6 Eksen İtici', 'Sualtı Görüntü İşleme'],
        story: 'TEKNOFEST İnsansız Su Altı Sistemleri Yarışması’nda öğrenci takımlarının tasarladığı su altı araçları (ROV/AUV), insan müdahalesi olmadan kapılardan geçip hedefleri bulur. Aracın su altında enerji harcamadan dengede kalması Arşimet kaldırma kuvveti ile ağırlığın hassas eşitlenmesine dayanır.',
        howItWorks: [
          'Araç toplam kütlesi, taşırdığı suyun ağırlığına (F_k = ρ · V · g) neredeyse tam eşitlenerek nötr yüzerlik (hafif pozitif emniyet payı) sağlanır.',
          'Yüzdürme köpüğü üstte, ağır batarya ve basınç tüpü altta konumlandırılarak kaldırma merkezi ağırlık merkezinin üstünde tutulur; böylece araç suda devrilmeden dik kalır.',
          'Altı adet vektörel fırçasız itici (thruster) ve basınç sensörü, hidrostatik basınç (P = P₀ + ρgh) okumasıyla derinliği santimetre hassasiyetinde sabitler.'
        ],
        principle: 'F_k = ρ · V · g   ·   P = P₀ + ρ · g · h',
        principleNote: 'F_k: kaldırma kuvveti (N) · ρ: su yoğunluğu (1.000 kg/m³) · V: batan hacim (m³) · P: derinlik basıncı (Pa)',
        specs: [
          ['Denge İlkesi', 'Kaldırma merkezi (CB), ağırlık merkezinin (CG) üstünde olmalı'],
          ['Sızdırmazlık', 'O-ring contalı akrilik/alüminyum elektronik basınç tüpü'],
          ['Algılama', 'Basınç derinlik sensörü, 9 eksen IMU ve sualtı kamerası'],
          ['Görev Parkuru', 'Otonom kapı geçişi, renk/şekil tespiti ve nesne taşıma']
        ],
        turkiyeConnection: 'ASELSAN yürütücülüğündeki TEKNOFEST İnsansız Su Altı Sistemleri Yarışması, deniz altı savunma teknolojileri, otonom su altı robotiği ve oşinografi alanlarında yüzlerce genç mühendis yetiştiriyor.',
        didYouKnow: 'Su altında her 10 metre derinlikte hidrostatik basınç yaklaşık 1 atmosfer artar; bu yüzden elektronik tüpün milimetrik bir conta hatası bile tüm devrelerin su almasına yol açar.',
        curriculum: '9. Sınıf · Sıvı Basıncı ve Kaldırma Kuvveti (Arşimet İlkesi) · 11. Sınıf · Kuvvet ve Tork Dengesi',
        simCode: 'FİZ.9.3.5',
        simLabel: '9. Sınıf · Kaldırma Kuvvetini Etkileyen Değişkenler',
        quiz: {
          question: 'Bir su altı aracının (ROV) suyun içinde yana yatmadan kendiliğinden dik durabilmesi için ağırlık merkezi (CG) ile kaldırma merkezi (CB) nasıl yerleştirilmelidir?',
          options: [
            'Kaldırma merkezi (CB), ağırlık merkezinin (CG) dikey olarak üstünde olmalıdır',
            'Ağırlık merkezi (CG) aracın en tepesinde olmalıdır',
            'Araç sudan tamamen hafif yapılıp yüzeye çıkarılmalıdır'
          ],
          correct: 0,
          explain: 'Kaldırma kuvveti yukarı, ağırlık aşağı çeker; CB üstte ve CG altta olduğunda araç eğilse bile bu iki kuvvet aracı tekrar dik konuma getiren doğrultucu bir tork oluşturur.'
        },
        speech: 'TEKNOFEST İnsansız Su Altı Sistemleri ve Otonom ROV. Öğrenci takımlarının geliştirdiği su altı robotları, Arşimet kaldırma kuvvetiyle nötr yüzerlik dengesine getirilerek minimum enerjiyle derinlik korur. Kaldırma merkezinin ağırlık merkezinin üstünde tasarlanması aracın devrilmeden dik kalmasını sağlarken, basınç sensörleri ve altı eksenli iticiler otonom görevleri hassasiyetle tamamlar.'
      },
      {
        era: 'Otonom Formasyon',
        tag: 'Sürü Uçuş Fiziği',
        title: 'Sürü İHA Yarışması: Dağıtık Otonom Uçuş ve Haberleşme',
        image: 'assets/exhibits/teknofest-swarm-uav.jpg',
        metrics: ['T = 4·k_T·ω²', 'Çarpışma Önleme', 'Gerçek Zamanlı Sürü'],
        story: 'TEKNOFEST Sürü İHA Yarışması’nda öğrenci takımları, tek bir merkezden kumanda edilmeden birbirleriyle haberleşerek formasyon değiştiren, arama-kurtarma taraması yapan ve çarpışmadan görev paylaşan insansız hava aracı sürüleri geliştirir.',
        howItWorks: [
          'Her döner kanatlı İHA’da dört pervane ters çiftler hâlinde dönerek açısal momentumu dengeler; toplam itki kuvveti (T = 4·k_T·ω²) ağırlığa eşit olduğunda araç havada asılı kalır.',
          'İHA’lar aralarındaki bağıl konumu GNSS, ultra geniş bant (UWB) ve optik akış sensörleriyle saniyede onlarca kez paylaşır.',
          'Yapay potansiyel alan algoritması, araçları hedefe doğru çeken ve birbirlerine tehlikeli yaklaştıklarında iten sanal kuvvet vektörleri hesaplayarak çarpışmasız sürü hareketi üretir.'
        ],
        principle: 'T = Σ (k_T · ω_i²) = m · g   ·   Σ τ_sapma = 0',
        principleNote: 'T: toplam pervane itkisi (N) · ω_i: motor açısal hızı (rad/s) · ters dönen pervane çiftleri net torku sıfırlar',
        specs: [
          ['Denge Mekanizması', '2 saat yönü + 2 saat yönü tersi pervane ile tork sönümleme'],
          ['Konum Paylaşımı', 'Düşük gecikmeli mesh radyo ağı + IMU sensör füzyonu'],
          ['Görev Senaryoları', 'Formasyon uçuşu, dinamik görev paylaşımı, kayıp araç telafisi'],
          ['Yerli Yazılım', 'ROS / PX4 tabanlı özgün sürü karar ve rota algoritmaları']
        ],
        turkiyeConnection: 'HAVELSAN yürütücülüğünde düzenlenen TEKNOFEST Sürü İHA Yarışması, afet sonrası arama-kurtarma, orman yangını erken tespiti ve otonom havacılık alanında genç yazılım ve kontrol mühendisleri yetiştiriyor.',
        didYouKnow: 'Bir quadcopter’da pervanelerin ikisi saat yönünde, ikisi ters yönde dönmese, açısal momentumun korunumu gereği gövde havada pervanenin ters yönünde durmaksızın fırıldak gibi dönerdi.',
        curriculum: '11. Sınıf · Newton’ın Hareket Yasaları ve Kuvvet Bileşenleri · 12. Sınıf · Açısal Momentumun Korunumu',
        simCode: 'FİZ.12.1.6',
        simLabel: '12. Sınıf · Açısal Momentumun Korunumu',
        quiz: {
          question: 'Dört pervaneli bir İHA’da (quadcopter) karşılıklı iki pervanenin saat yönünde, diğer ikisinin saat yönünün tersinde dönmesinin temel fiziksel nedeni nedir?',
          options: [
            'Gövdeye etki eden net tepki torkunu sıfırlayarak aracın kendi ekseni etrafında savrulmasını önlemek',
            'Aracın ağırlığını yerçekimsiz hâle getirmek',
            'Batarya gerilimini iki katına çıkarmak'
          ],
          correct: 0,
          explain: 'Açısal momentumun korunumu gereği her pervane gövdeye ters yönde tork uygular; iki çiftin zıt yönlü dönmesi bu torkları dengeler.'
        },
        speech: 'TEKNOFEST Sürü İHA Yarışması ve Dağıtık Otonom Uçuş. Dört pervaneli her insansız hava aracı, ters yönlü dönen pervane çiftleriyle tork dengesini kurar ve havada asılı kalır. Sürü içindeki araçlar konum verilerini anlık paylaşarak yapay potansiyel alan algoritmalarıyla çarpışmadan formasyon değiştirir ve arama kurtarma görevlerini birlikte tamamlar.'
      },
      {
        era: 'Gebze · Vakum Tüneli',
        tag: 'Manyetik İtki & Vakum',
        title: 'Hyperloop Geliştirme Yarışması: Vakum Tüpünde Manyetik İtki',
        image: 'assets/exhibits/teknofest-hyperloop.jpg',
        metrics: ['Düşük Basınç Tüpü', 'Lineer İndüksiyon', 'Girdap Akımı Freni'],
        story: 'Yüksek hızlı trenlerin önündeki en büyük enerji engeli tekerlek sürtünmesi değil, atmosferin hava direncidir. TÜBİTAK RUTE yerleşkesindeki 208 metrelik vakum tünelinde yarışan TEKNOFEST Hyperloop takımları, havası boşaltılmış tüpte temassız manyetik itki ve levitasyon teknolojilerini test ediyor.',
        howItWorks: [
          'Tünel içindeki hava basıncı atmosfer basıncının küçük bir kesrine indirilir; hava yoğunluğu (ρ) düştüğü için sürükleme kuvveti (F_d = ½ρC_dAv²) dramatik biçimde azalır.',
          'Kapsül altındaki lineer indüksiyon motoru (LIM), alüminyum ray üzerinde yürüyen manyetik alan oluşturarak fiziksel temas olmadan kapsülü öne iter.',
          'Frenlemede güçlü kalıcı mıknatıslar iletken rayın yanına yaklaştırılır; Lenz yasasıyla oluşan girdap akımları (eddy currents) aşınmasız ve güvenli yavaşlama sağlar.'
        ],
        principle: 'F_d = ½ · ρ · C_d · A · v²   ·   ε = −dΦ_B / dt',
        principleNote: 'Vakumda ρ ↓ olduğu için hava direnci F_d keskin düşer; manyetik akı değişimi (dΦ_B/dt) temassız itki ve fren üretir',
        specs: [
          ['Test Altyapısı', 'TÜBİTAK RUTE Gebze — 208 m vakumlu test tüneli'],
          ['İtki Teknolojisi', 'Tek veya çift taraflı Lineer İndüksiyon Motoru (LIM)'],
          ['Frenleme İlkesi', 'Manyetik girdap akımı (eddy current) + mekanik acil fren'],
          ['Levitasyon', 'Elektromanyetik veya elektrodinamik temassız askı']
        ],
        turkiyeConnection: 'TÜBİTAK Raylı Ulaşım Teknolojileri Enstitüsü (RUTE) ev sahipliğinde düzenlenen TEKNOFEST Hyperloop Geliştirme Yarışması, Türkiye’de yeni nesil yüksek hızlı raylı ve manyetik ulaşım mühendisliğini geliştiriyor.',
        didYouKnow: 'Girdap akımı freninde fren balatası raya hiç değmez; hareket enerjisi doğrudan alüminyum rayda indüklenen elektrik akımları üzerinden ısıya dönüşür, bu yüzden aşınma olmaz.',
        curriculum: '11. Sınıf · Elektromanyetik İndüksiyon ve Lenz Yasası · 9. Sınıf · Gaz Basıncı ve Vakum',
        simCode: 'FİZ.11.2.11',
        simLabel: '11. Sınıf · İndüksiyon Akımı ve Gerilimi',
        quiz: {
          question: 'Hyperloop kapsülünün düşük basınçlı (vakumlu) bir tüp içinde hareket ettirilmesinin temel fiziksel amacı nedir?',
          options: [
            'Hava yoğunluğunu (ρ) azaltarak yüksek hızlarda baskın olan aerodinamik sürükleme kuvvetini en aza indirmek',
            'Kapsülün kütlesini sıfırlamak',
            'Tüp içindeki yerçekimini ortadan kaldırmak'
          ],
          correct: 0,
          explain: 'Hava direnci F_d = ½ρC_dAv² formülüyle yoğunluğa doğrudan bağlıdır; vakum ortamı ρ’yu düşürerek çok daha az enerjiyle yüksek hızlara çıkılmasını sağlar.'
        },
        speech: 'TEKNOFEST Hyperloop Geliştirme Yarışması. Gebze’deki TÜBİTAK vakum tünelinde öğrenci takımları geleceğin ultra hızlı ulaşım kapsüllerini test ediyor. Tüpteki hava basıncı düşürülerek aerodinamik sürükleme büyük ölçüde ortadan kaldırılır; lineer indüksiyon motoru kapsülü temassız iterken, Lenz yasasına dayalı girdap akımı freni aşınmasız duruş sağlar.'
      }
    ]
  },

  materials: {
    id: 'materials',
    wing: 'Teknoloji Vadisi · Malzeme Fiziği',
    title: 'İleri Malzeme ve Nanoteknoloji Sergisi',
    subtitle: 'Süperiletken Meissner levitasyonundan tek atom kalınlığında grafene ve dünyanın en hafif katısına.',
    accent: '#60A5FA',
    roomTint: 0x0b1322,
    exhibits: [
      {
        era: 'Kuantum Kilitlenmesi',
        tag: 'Süperiletkenlik',
        title: 'Süperiletken Meissner Etkisi ve Maglev Levitasyonu',
        image: 'assets/exhibits/maglev-meissner.jpg',
        metrics: ['77 K Sıvı Azot', 'Sıfır Direnç', 'Kuantum Kilitlenme'],
        story: 'Yüksek sıcaklık süperiletkeni YBCO seramiği sıvı azotla −196 °C’nin altına soğutulduğunda yalnızca elektrik direncini sıfırlamakla kalmaz, içindeki manyetik alanı da dışlar (Meissner etkisi). Tip-II süperiletkenlerde akı tüplerinin sabitlenmesi sayesinde disk rayın üzerinde sürtünmesiz ve sarsıntısız biçimde havada kilitlenir.',
        howItWorks: [
          'YBCO seramik disk, kritik sıcaklığı olan 93 K’in altına sıvı azot (77 K) ile soğutularak süperiletken faza geçer.',
          'Meissner etkisi manyetik alan çizgilerini malzemenin dışına iter; ancak Tip-II yapıdaki mikroskobik kusurlar bazı akı tüplerini içeri hapseder (akı sabitleme).',
          'Bu kuantum kilitlenmesi sayesinde disk hem ağırlığını taşıyarak havada asılı kalır hem de ters çevrilse dahi raydan düşmeden sürtünmesizce kayar.'
        ],
        principle: 'R = 0 Ω   ·   B_iç = 0 (T < T_c)',
        principleNote: 'Kritik sıcaklığın (T_c) altında direnç sıfırlanır ve manyetik akı dışlanır (Meissner-Ochsenfeld etkisi)',
        specs: [
          ['Kritik Sıcaklık (YBCO)', 'T_c ≈ 93 K (−180 °C) — sıvı azotla (77 K) kolayca soğutulur'],
          ['Sürtünme', 'Mekanik temas sıfır — yalnızca hava direnci kalır'],
          ['Maglev Hız Rekoru', 'Japon L0 Serisi süperiletken Maglev: 603 km/sa'],
          ['Temel Fark', 'Sıradan mıknatıslar dengesiz itişir; kuantum kilitlenme kararlıdır']
        ],
        turkiyeConnection: 'Türkiye’deki üniversitelerin yoğun madde fiziği ve malzeme laboratuvarlarında yüksek sıcaklık süperiletken ince filmleri, manyetik yataklar ve kayıpsız enerji iletim kabloları üzerine aktif çalışmalar yürütülmektedir.',
        didYouKnow: 'Kuantum kilitlenmesi o kadar güçlüdür ki ince bir süperiletken tabaka, kendi kütlesinin 70.000 katına kadar yükü havada asılı tutabilir.',
        curriculum: '11. Sınıf · Manyetik Alan · 12. Sınıf · Süperiletkenler ve Nanoteknoloji',
        simCode: 'FİZ.11.2.7',
        simLabel: '11. Sınıf · Elektromıknatısların Kullanım Alanları',
        quiz: {
          question: 'Süperiletken bir diskin mıknatıs rayı üzerinde yalnızca itilmek yerine havada sabit ve kararlı biçimde kilitli kalmasını sağlayan olay nedir?',
          options: [
            'Meissner etkisiyle birlikte Tip-II süperiletkende manyetik akı tüplerinin sabitlenmesi (kuantum kilitlenme)',
            'Sıvı azot buharının diski roket gibi yukarı itmesi',
            'Yerçekiminin −196 °C’de sıfırlanması'
          ],
          correct: 0,
          explain: 'Klasik mıknatıslar Earnshaw teoremi gereği havada kararlı dengede kalamaz; Tip-II süperiletkenlerde akı sabitleme (flux pinning) diski 3 boyutta sabitler.'
        },
        speech: 'Süperiletken Meissner Etkisi ve Maglev Levitasyonu. Sıvı azotla eksi 196 dereceye soğutulan YBCO seramik süperiletkeni, kritik sıcaklığın altında elektrik direncini sıfırlar ve manyetik alanı dışlar. Akı sabitleme olarak bilinen kuantum kilitlenmesi sayesinde disk, manyetik rayın üzerinde sürtünmesiz ve sarsıntısız biçimde havada asılı kalarak hareket eder.'
      },
      {
        era: '2004 · 2B Malzeme',
        tag: 'Nanoteknoloji',
        title: 'Grafen: Tek Atom Kalınlığında Karbon Ağı',
        image: 'assets/exhibits/graphene-lattice.jpg',
        metrics: ['0,34 nm Kalınlık', 'Çelikten ~200× Güçlü', 'Bal Peteği Örgü'],
        story: 'Kurşun kalem ucundaki grafit, üst üste dizilmiş milyonlarca karbon katmanından oluşur. Bu katmanlardan yalnızca tek bir atom kalınlığında ayrılan grafen, altıgen bal peteği örgüsü sayesinde olağanüstü dayanım, elektrik ve ısı iletkenliği sergileyen iki boyutlu bir süper malzemedir.',
        howItWorks: [
          'Her karbon atomu komşu 3 karbon atomuyla sp² hibrit kovalent bağ kurarak kusursuz altıgen bal peteği düzlemi oluşturur.',
          'Bu sıkı bağ geometrisi grafene çelikten yaklaşık 200 kat daha yüksek çekme dayanımı (130 GPa) ve yüksek esneklik kazandırır.',
          'Bağa katılmayan serbest pi-elektronları örgü boyunca neredeyse hiç saçılmadan akarak bakırdan bile yüksek elektriksel ve ısıl iletkenlik sağlar.'
        ],
        principle: 'σ_çekme ≈ 130 GPa   ·   d = 0,335 nm',
        principleNote: 'Tek karbon atomu kalınlığındaki 2B düzlem, bilinen en güçlü ve en iletken malzemelerden biridir',
        specs: [
          ['Kalınlık', '≈ 0,335 nanometre (insan saçının ~300.000’de biri)'],
          ['Optik Geçirgenlik', 'Görünür ışığın %97,7’sini geçirir (neredeyse şeffaf)'],
          ['Isıl İletkenlik', '≈ 3.000–5.000 W/(m·K) (bakırın 10 katından fazla)'],
          ['Uygulama Alanları', 'Hızlı şarj bataryalar, esnek ekranlar, su arıtma membranları']
        ],
        turkiyeConnection: 'Sabancı Üniversitesi NANOTAM, Bilkent UNAM ve Ankara’da kurulu seri üretim tesisleriyle Türkiye, grafeni laboratuvardan endüstriyel seri üretime taşıyan sayılı ülkeler arasında yer almaktadır.',
        didYouKnow: '1 metrekarelik tek katmanlı bir grafen tabakası yalnızca 0,77 miligram ağırlığındadır — yani bir kedi tüyünden bile hafif olmasına rağmen teorik olarak 4 kilogramlık bir kediyi hamak gibi taşıyabilir.',
        curriculum: '9. Sınıf · Madde ve Özellikleri (Dayanıklılık) · 12. Sınıf · Nanoteknoloji ve İleri Malzemeler',
        simCode: 'FİZ.9.4.6',
        simLabel: '9. Sınıf · Katı Maddelerde Isı İletim Hızı',
        quiz: {
          question: 'Grafenin hem olağanüstü mekanik dayanıma hem de çok yüksek elektrik iletkenliğine sahip olmasının atomik nedeni nedir?',
          options: [
            'Güçlü sp² kovalent altıgen bağ ağı ile düzlem boyunca serbestçe hareket eden pi-elektronları',
            'İçinde çok yüksek oranda kurşun bulunması',
            'Sıvı hâlde olması'
          ],
          correct: 0,
          explain: 'Kısa ve güçlü karbon-karbon sp² bağları yüksek mukavemet sağlarken, delokalize pi-elektronları yüksek hızla yük taşır.'
        },
        speech: 'Grafen, tek atom kalınlığında karbon ağı. Kurşun kalem ucundaki grafitten ayrılan tek bir altıgen bal peteği katmanı, yalnızca 0 virgül 34 nanometre kalınlığında olmasına rağmen çelikten yaklaşık 200 kat daha dayanıklıdır. Serbest hareket eden elektronları sayesinde elektriği ve ısıyı olağanüstü verimle iletir.'
      },
      {
        era: 'Süper Yalıtkan',
        tag: 'Nano-Gözenekli Katı',
        title: 'Silika Aerojel: Dünyanın En Hafif Katı Yalıtkanı',
        image: 'assets/exhibits/silica-aerogel.jpg',
        metrics: ['%99,8 Hava Hacmi', '0,015 W/(m·K)', 'Donmuş Duman'],
        story: 'Görünüşü nedeniyle “donmuş duman” olarak anılan silika aerojel, hacminin %99,8’i nanometre ölçeğinde hava gözeneklerinden oluşan katı bir cam iskelettir. Bir çiçek yaprağını eğmeyecek kadar hafif olmasına karşın, altındaki alevin ısısını üstündeki çiçeğe geçirmeyecek kadar güçlü bir ısı yalıtkanıdır.',
        howItWorks: [
          'Silika jel içindeki sıvı, süperkritik kurutma yöntemiyle yüzey gerilimi oluşturmadan gaz hâline geçirilip dışarı alınır; böylece nano-iskelet çökmeden korunur.',
          '20–50 nanometrelik gözenekler hava moleküllerinin ortalama serbest yolundan küçük olduğu için konveksiyonla ısı taşınımı neredeyse tamamen durur.',
          'Katı silika oranı %0,2’den az olduğundan iletimle ısı geçişi de en aza iner; gözeneklerin Rayleigh saçılması bloğa gökyüzü mavisi parlaklık verir.'
        ],
        principle: 'Q / t = −k · A · (ΔT / Δx)   (k ≈ 0,015 W/m·K)',
        principleNote: 'Isı iletim katsayısı (k), durgun havadan bile (0,026 W/m·K) düşük olduğu için olağanüstü ısıl direnç sağlar',
        specs: [
          ['Yoğunluk', '≈ 1 – 3 kg/m³ (suyun yaklaşık binde biri, havadan azıcık ağır)'],
          ['Isı İletkenliği (k)', '≈ 0,013 – 0,017 W/(m·K) (straforun ~2,5 katı yalıtım)'],
          ['Gözenek Boyutu', '20 – 50 nanometre (Knudsen etkisiyle gaz iletimini bastırır)'],
          ['Kullanım Alanı', 'Mars keşif araçları ısı yalıtımı, kriyojenik tanklar, yüksek verimli binalar']
        ],
        turkiyeConnection: 'Koç Üniversitesi, ODTÜ ve İTÜ’deki malzeme bilimi grupları, yerli silika ve biyopolimer tabanlı esnek aerojel yalıtım battaniyeleri ve çevreci temizlik malzemeleri geliştirmektedir.',
        didYouKnow: 'Silika aerojel bloğuna karanlık arka planda bakıldığında gökyüzünün mavi görünmesine neden olan aynı Rayleigh ışık saçılması yüzünden mavi, ışığa tutulduğunda ise gün batımı gibi sarımsı görünür.',
        curriculum: '9. Sınıf · Isı İletimi, Konveksiyon ve Isı Yalıtımı · Özkütle',
        simCode: 'FİZ.9.4.5',
        simLabel: '9. Sınıf · Isı Aktarım Yolları',
        quiz: {
          question: 'Silika aerojelin durgun havadan bile daha iyi bir ısı yalıtkanı olmasının temel fiziksel mekanizması nedir?',
          options: [
            'Nanometre boyutlu gözeneklerin hava moleküllerinin hareketini (konveksiyon ve gaz iletimini) engellemesi',
            'İçinde elektrikli soğutucu fan bulunması',
            'Metaller gibi serbest elektronlara sahip olması'
          ],
          correct: 0,
          explain: 'Gözenek çapı hava moleküllerinin ortalama serbest yolundan küçük olduğu için gaz molekülleri birbirine çarpıp ısı taşıyamaz (Knudsen etkisi).'
        },
        speech: 'Silika Aerojel, dünyanın en hafif katı yalıtkanı. Hacminin yüzde 99 virgül 8’i nano ölçekli hava gözeneklerinden oluşan bu yarı saydam malzeme, bir çiçek yaprağının üzerinde durabilecek kadar hafiftir. Nanometre çapındaki gözenekler hava moleküllerinin ısı taşımasını durdurduğu için durgun havadan bile daha güçlü bir ısı yalıtımı sağlar.'
      },
      {
        era: 'Akıllı Alaşımlar',
        tag: 'Kristal Faz Hafızası',
        title: 'Şekil Hafızalı Alaşımlar (Nitinol): Kristal Faz Dönüşümü',
        image: 'assets/exhibits/materials-nitinol.jpg',
        metrics: ['Ni–Ti (%50/%50)', 'Martenzit ↔ Östenit', 'Tıbbi Stent & Uzay'],
        story: 'Bükülüp ezildikten sonra yalnızca sıcak suyla temas ettiğinde kendi kendine ilk geometrisine dönen metal mümkün mü? Nikel-Titanyum (Nitinol) alaşımı, atomik bağları koparmadan kristal kafes düzenini değiştirebildiği için şekil hafızası ve süper-esneklik gösterir.',
        howItWorks: [
          'Düşük sıcaklıkta Nitinol kolayca bükülebilen ikizlenmiş martenzit kristal fazındadır; eğildiğinde atomlar kaymak yerine kafes açısı değiştirir.',
          'Alaşım dönüşüm sıcaklığının (örneğin vücut sıcaklığı ~37 °C) üzerine ısıtıldığında atomlar daha simetrik ve sert östenit kristal yapısına anında geçer.',
          'Bu katı-hâl faz dönüşümü yüksek mekanik kuvvet üreterek alaşımı hafızasına programlanmış orijinal şekline kusursuzca geri döndürür.'
        ],
        principle: 'Martenzit (soğuk, esnek)  ⇄  Östenit (sıcak, hafıza şekli)',
        principleNote: 'Atomların komşuluk bağları kopmadan gerçekleşen difüzyonsuz katı-hâl kristal faz dönüşümü',
        specs: [
          ['Bileşim', 'Yaklaşık %50 Nikel – %50 Titanyum (atomik oran)'],
          ['Geri Kazanılabilir Uzama', '%8’e kadar (normal çelikte yalnızca ~%0,5)'],
          ['Biyouyumluluk', 'Damar içi kalp stentleri ve ortodontik diş telleri'],
          ['Uzay Kullanımı', 'Isıtıldığında kendiliğinden açılan uydu anteni ve güneş paneli menteşesi']
        ],
        turkiyeConnection: 'Türkiye’deki metalurji ve biyomedikal araştırma grupları, kalp-damar stentleri, ortodontik teller ve minyatür robotik aktüatörler için Nitinol ısıl işlem ve yorulma testleri yürütmektedir.',
        didYouKnow: 'Vücut sıcaklığına ayarlanmış bir Nitinol damar stenti, soğukken ince bir kateterin içine sıkıştırılıp tıkalı damara taşınır; kanın 37 °C sıcaklığıyla temas ettiği anda kendiliğinden genişleyerek damarı açar.',
        curriculum: '9. Sınıf · Katıların Yapısı ve Hâl Değişimi · Isıl Genleşme ve Faz Dönüşümleri',
        simCode: 'FİZ.9.4.3',
        simLabel: '9. Sınıf · Hâl Değişimi ve Isınma Eğrisi',
        quiz: {
          question: 'Bükülmüş bir Nitinol telin ısıtıldığında programlandığı ilk şekline geri dönmesi hangi fiziksel olaya dayanır?',
          options: [
            'Katı hâlde atomik bağlar kopmadan martenzitten östenite kristal faz dönüşümü gerçekleşmesine',
            'Metalin tamamen sıvılaşıp yeniden donmasına',
            'Telin içindeki havanın genleşmesine'
          ],
          correct: 0,
          explain: 'Nitinol erimeden, yalnızca kristal kafes geometrisini martenzitten östenit fazına çevirerek orijinal şeklini yüksek kuvvetle geri kazanır.'
        },
        speech: 'Şekil Hafızalı Alaşımlar ve Nitinol. Nikel ve titanyumdan oluşan bu akıllı metal, soğukken kolayca bükülebilen martenzit kristal fazındadır. Dönüşüm sıcaklığının üzerine ısıtıldığında atomik bağlar kopmadan östenit fazına geçer ve ilk şekline güçlü biçimde döner; kalp stentlerinden uzay antenlerine kadar pek çok alanda kullanılır.'
      },
      {
        era: 'Yapay Kristaller',
        tag: 'Negatif Kırılma',
        title: 'Elektromanyetik Metamateryaller ve Negatif Kırılma İndisi',
        image: 'assets/exhibits/materials-metamaterial.jpg',
        metrics: ['n < 0 Kırılma', 'Yarık-Halka Rezonatör', 'Süper Mercek'],
        story: 'Doğadaki cam, su ve elmas gibi tüm saydam maddelerin kırılma indisi pozitiftir ve ışık normale yaklaşarak karşı tarafa geçer. Dalga boyundan küçük bakır/altın mikro rezonatörlerle tasarlanan metamateryaller ise doğada bulunmayan negatif kırılma indisi (n < 0) üreterek ışığı ters tarafa büker.',
        howItWorks: [
          'Metamateryal özellikleri kimyasal bileşimden değil, dalga boyundan çok küçük periyodik yarık-halka rezonatör (SRR) ve ince tel geometrisinden doğar.',
          'Belirli frekansta hem elektriksel geçirgenlik (ε < 0) hem manyetik geçirgenlik (μ < 0) aynı anda negatif olduğunda kırılma indisi n = −√(ε·μ) negatif değer alır.',
          'Gelen elektromanyetik dalga Snell yasasına göre normalin karşı tarafı yerine aynı tarafına bükülür; bu sayede dalgaları nesnenin etrafından dolaştırmak veya kırınım sınırını aşan süper mercekler yapmak mümkün olur.'
        ],
        principle: 'n₁ · sin θ₁ = n₂ · sin θ₂   (n₂ < 0 → θ₂ < 0)',
        principleNote: 'Negatif n₂ durumunda kırılan ışın, yüzey normalinin gelen ışınla aynı tarafında kalır',
        specs: [
          ['Yapı Taşı', 'Dalga boyu altı (sub-wavelength) yarık-halka rezonatör dizisi'],
          ['Fiziksel Koşul', 'Aynı frekans bandında ε < 0 ve μ < 0 (çift negatif ortam)'],
          ['Öne Çıkan Uygulama', 'Kompakt uydu antenleri, radar soğurucu kaplamalar, süper mercek'],
          ['Optik Sınır', 'Klasik merceklerin λ/2 kırınım sınırını aşma potansiyeli']
        ],
        turkiyeConnection: 'Bilkent Üniversitesi NANOTAM ve ODTÜ fotonik araştırma grupları, metamateryaller ve negatif kırılma fiziği üzerine uluslararası düzeyde en çok atıf alan öncü çalışmalar yürütmektedir.',
        didYouKnow: 'Negatif kırılma indisli bir su havuzuna batırılan bir kalem, alışık olduğumuzun aksine dışarıdan bakıldığında yüzeye doğru değil ters açıyla kırılmış gibi görünürdü.',
        curriculum: '11. Sınıf · Işığın Kırılması ve Snell Yasası · 12. Sınıf · Elektromanyetik Dalgalar',
        simCode: 'FİZ.11.3.5',
        simLabel: '11. Sınıf · Snell Yasası ve Tam Yansıma',
        quiz: {
          question: 'Bir metamateryalin doğadaki sıradan malzemelerden farklı olarak negatif kırılma indisine (n < 0) sahip olmasını sağlayan temel faktör nedir?',
          options: [
            'Dalga boyundan küçük özel mikro-rezonatör geometrisiyle ε ve μ değerlerinin aynı anda negatif yapılması',
            'Malzemenin çok ağır kurşun atomlarından oluşması',
            'Üzerine yalnızca yüksek voltajlı doğru akım uygulanması'
          ],
          correct: 0,
          explain: 'Metamateryallerin olağanüstü optik özellikleri atom cinsinden değil, dalga boyu altı yapay rezonatör mimarisinin elektromanyetik dalgayla rezonansından kaynaklanır.'
        },
        speech: 'Elektromanyetik Metamateryaller ve Negatif Kırılma İndisi. Doğadaki tüm saydam maddeler ışığı pozitif kırılma indisiyle büker. Dalga boyundan küçük yarık halka rezonatörlerle tasarlanan metamateryaller ise hem elektriksel hem manyetik geçirgenliği negatif yaparak ışığı normalin aynı tarafına, yani ters yöne büker; bu özellik süper mercekler ve ileri anten teknolojilerinin temelini oluşturur.'
      }
    ]
  },

  photonics: {
    id: 'photonics',
    wing: 'Teknoloji Vadisi · Fotonik Merkezi',
    title: 'Fotonik ve Fiber Optik Sergisi',
    subtitle: 'Okyanus altı tam iç yansımalı fiber kablolardan 3B lazer holografiye ve femtosaniye darbelere.',
    accent: '#22D3EE',
    roomTint: 0x08171d,
    exhibits: [
      {
        era: 'Küresel İnternet',
        tag: 'Tam İç Yansıma',
        title: 'Okyanus Altı Fiber Optik ve Tam İç Yansıma',
        image: 'assets/exhibits/fiber-optic-cable.jpg',
        metrics: ['n_çekirdek > n_kılıf', 'Terabit/s Veri', '1,4 milyon km Hat'],
        story: 'Kıtalar arası internet trafiğinin %98’inden fazlası uydulardan değil, okyanus tabanına döşenen saç teli inceliğindeki cam fiber optik kablolardan ışık darbeleri hâlinde akar. Kırılma indisi farkıyla gerçekleşen tam iç yansıma, ışığı binlerce kilometre boyunca neredeyse kayıpsız taşır.',
        howItWorks: [
          'Yüksek kırılma indisli ultra saf silika cam çekirdek (n₁ ≈ 1,48), daha düşük indisli cam kılıfla (n₂ ≈ 1,46) sarılır.',
          'Kritik açıdan (θ_c) büyük açıyla gönderilen kızılötesi lazer darbeleri kılıf sınırından dışarı kaçamadan sürekli tam iç yansımaya uğrar.',
          'Dalgaboyu bölmeli çoğullama (WDM) ile tek bir cam telin içinden onlarca farklı renk lazer aynı anda geçirilerek saniyede onlarca terabit veri taşınır.'
        ],
        principle: 'sin(θ_c) = n₂ / n₁   ·   v = c / n₁',
        principleNote: 'θ_c: sınır (kritik) açısı · n₁: çekirdek kırılma indisi · n₂: kılıf kırılma indisi · v ≈ 200.000 km/s',
        specs: [
          ['Çekirdek Çapı', 'Tek modlu fiberde yalnızca ~9 mikrometre (saç telinin ~1/8’i)'],
          ['İletim Kaybı', '1.550 nm kızılötesi bantta kilometrede yalnızca ~0,2 dB'],
          ['Sinyal Güçlendirici', 'Her ~60–80 km’de Erbiyum katkılı optik yükselteç (EDFA)'],
          ['Zırh Yapısı', 'Çelik tel zırh + yüksek gerilim bakır besleme + polietilen kılıf']
        ],
        turkiyeConnection: 'Türkiye, Avrupa ile Asya ve Orta Doğu arasındaki karasal ve deniz altı fiber optik omurgalarının (MedNautilus, SeaMeWe vb.) stratejik geçiş kavşağı konumundadır.',
        didYouKnow: 'Fiber optik kablo içindeki cam o kadar saftır ki 10 kilometre kalınlığında bir okyanus suyu tamamen bulanık olurken, aynı kalınlıktaki fiber optik camın arkasından karşı tarafı görebilirsiniz.',
        curriculum: '10. Sınıf · Işığın Kırılması, Sınır Açısı ve Tam İç Yansıma',
        simCode: 'FİZ.11.3.7',
        simLabel: '11. Sınıf · Fiber Optik Kablo ve Tam Yansıma',
        quiz: {
          question: 'Bir fiber optik kabloda ışığın çekirdek içinde hapsedilip tam iç yansımayla ilerleyebilmesi için kırılma indisleri arasında hangi koşul sağlanmalıdır?',
          options: [
            'İç çekirdeğin kırılma indisi, dış kılıfın kırılma indisinden büyük olmalıdır (n₁ > n₂)',
            'Dış kılıfın kırılma indisi iç çekirdekten büyük olmalıdır',
            'İkisi de tam olarak 1,00 (boşluk) olmalıdır'
          ],
          correct: 0,
          explain: 'Tam iç yansıma yalnızca ışığın çok yoğun (büyük n) ortamdan az yoğun (küçük n) ortama sınır açısından büyük açıyla gelmesi durumunda gerçekleşir.'
        },
        speech: 'Okyanus Altı Fiber Optik ve Tam İç Yansıma. Kıtalar arası internet trafiğinin neredeyse tamamı, okyanus tabanındaki zırhlı kabloların içindeki saç telinden ince cam liflerden ışık darbeleri olarak taşınır. Çekirdeğin kırılma indisi kılıftan büyük olduğu için lazer ışığı sınır açısını aşarak sürekli tam iç yansımaya uğrar ve binlerce kilometreyi saniyenin kesirlerinde aşar.'
      },
      {
        era: '1947 · Dennis Gabor',
        tag: 'Girişim & Kırınım',
        title: 'Lazer Holografi: 3B Dalga Cephesi Kaydı',
        image: 'assets/exhibits/laser-holography.jpg',
        metrics: ['Genlik + Faz Kaydı', 'Eşfazlı Lazer', 'Gerçek 3B Derinlik'],
        story: 'Normal bir fotoğraf yalnızca ışığın parlaklığını (genliğini) kaydeder; derinlik bilgisini taşıyan fazı kaybeder. Holografi ise eşfazlı lazer ışığını referans ve cisim demetlerine ayırarak ikisinin girişim desenini kaydeder ve bakış açınıza göre değişen gerçek 3 boyutlu ışık alanını yeniden oluşturur.',
        howItWorks: [
          'Tek renkli ve eşfazlı lazer demeti bir ışın bölücüyle ikiye ayrılır: biri doğrudan plakaya (referans), diğeri nesneden yansıyarak plakaya (cisim) ulaşır.',
          'İki demet holografik cam plakada buluştuğunda mikroskobik parlak-karanlık girişim saçakları olarak hem genlik hem de faz bilgisi kaydedilir.',
          'Plaka tekrar referans lazeriyle aydınlatıldığında bu mikroskobik kırınım ağı, nesneden gelen özgün 3B dalga cephesini uzayda birebir yeniden üretir.'
        ],
        principle: 'I(x,y) = |E_ref + E_cisim|² = |E_ref|² + |E_cisim|² + 2·Re(E_ref*·E_cisim)',
        principleNote: 'Girişim terimi, 3 boyutlu derinlik bilgisini taşıyan optik faz farkını plakaya kodlar',
        specs: [
          ['Işık Kaynağı', 'Yüksek eşfazlılık (koherens) uzunluğuna sahip lazer'],
          ['Saçak Sıklığı', 'Milimetrede 1.000’den fazla mikroskobik kırınım çizgisi'],
          ['Benzersiz Özellik', 'Bir hologram plakası kırılırsa her parça nesnenin tamamını gösterir'],
          ['Uygulama Alanı', 'Optik veri depolama, mikro-titreşim interferometrisi, güvenlik']
        ],
        turkiyeConnection: 'Koç Üniversitesi, Bilkent ve ODTÜ fotonik laboratuvarlarında bilgisayar üretimi dinamik 3B hologramlar ve yeni nesil artırılmış gerçeklik optik ekranları geliştirilmektedir.',
        didYouKnow: 'Klasik bir fotoğrafı ortadan ikiye keserseniz resmin yarısını kaybedersiniz; oysa gerçek bir hologram plakasını böldüğünüzde, her küçük parça nesnenin tamamını farklı bir pencereden bakıyormuş gibi yeniden gösterir.',
        curriculum: '12. Sınıf · Işıkta Girişim ve Kırınım · Lazer Fiziği',
        simCode: 'FİZ.12.3.4',
        simLabel: '12. Sınıf · Işıkta Kırınım ve Tek Yarık Deneyi',
        quiz: {
          question: 'Bir hologramın sıradan bir fotoğraftan farklı olarak gerçek 3 boyutlu derinlik algısı vermesinin temel nedeni nedir?',
          options: [
            'Işığın yalnızca şiddetini değil, girişim yoluyla faz bilgisini de kaydetmesi',
            'Fotoğraf kâğıdının daha kalın olması',
            'İçinde küçük aynalı motorların dönmesi'
          ],
          correct: 0,
          explain: 'Nesneden gelen ışık dalgasının fazı yüzey derinliğini kodlar; referans demetiyle girişim bu fazı plakaya kaydeder ve yeniden oluşturur.'
        },
        speech: 'Lazer Holografi ve Üç Boyutlu Dalga Cephesi Kaydı. Sıradan bir fotoğraf yalnızca ışığın parlaklığını kaydederken, holografi eşfazlı lazer ışığını referans ve cisim demetlerine ayırarak iki dalganın girişim desenini kaydeder. Böylece derinlik bilgisini taşıyan faz da saklanır ve bakış açınızı değiştirdiğinizde nesnenin farklı yüzlerini görebileceğiniz gerçek üç boyutlu görüntü oluşur.'
      },
      {
        era: '2018 Nobel · CPA',
        tag: 'Ultra Hızlı Optik',
        title: 'Femtosaniye Lazer ve Ultra Hızlı Optik',
        image: 'assets/exhibits/femtosecond-laser.jpg',
        metrics: ['10⁻¹⁵ s Darbe', 'Soğuk Mikro-İşleme', 'Petawatt Tepe Gücü'],
        story: 'Bir femtosaniye, saniyenin katrilyonda biridir (10⁻¹⁵ s); ışık bu sürede yalnızca 0,3 mikrometre — yani bir bakterinin kalınlığından bile az — ilerler. Cıvıltılı Darbe Yükseltme (CPA) tekniğiyle üretilen bu ultra kısa darbeler, çevresini ısıtmadan mikroskobik hassasiyetle göz ameliyatı ve malzeme işlemesi yapar.',
        howItWorks: [
          'Kısa bir lazer darbesi kırınım ızgaralarından geçirilerek zaman içinde uzatılır (cıvıltı); böylece yükseltici kristal aşırı tepe gücüyle zarar görmez.',
          'Uzatılan darbe titanyum-safir kristalinde milyonlarca kat enerji kazanarak güçlendirilir.',
          'İkinci ızgara çifti darbeyi tekrar birkaç femtosaniyeye sıkıştırır; devasa tepe gücü ısı yayılmadan atomik bağları temizce koparır.'
        ],
        principle: 'P_tepe = E / Δt   ·   ΔE · Δt ≥ ħ / 2',
        principleNote: 'Enerji (E) çok küçük bir zamana (Δt ≈ 10⁻¹⁴ s) sıkıştırıldığında mütevazı enerjilerle gigawatt-petawatt tepe gücüne ulaşılır',
        specs: [
          ['Darbe Süresi', '10 – 100 femtosaniye (1 fs = 10⁻¹⁵ s)'],
          ['Işığın 1 fs Yolu', 'Yalnızca 0,3 mikrometre (300 nanometre)'],
          ['Termal Etki', 'Isı difüzyon süresinden kısa olduğu için “soğuk kesim” sağlar'],
          ['Tıbbi & Bilim Kullanımı', 'Bıçaksız LASIK göz cerrahisi, kimyasal tepkime fotoğraflama']
        ],
        turkiyeConnection: 'Bilkent Üniversitesi, Koç Üniversitesi ve ODTÜ’deki ultra hızlı fiber lazer laboratuvarları, fiber tabanlı femtosaniye lazer mimarilerinde uluslararası patentlere ve öncü yayınlara imza atmaktadır.',
        didYouKnow: '1 femtosaniyenin 1 saniyeye oranı, 1 saniyenin yaklaşık 31,7 milyon yıla oranıyla aynıdır; bu sayede moleküllerin kimyasal bağ kurma anı adeta ağır çekimde izlenebilir.',
        curriculum: '12. Sınıf · Lazerlerin Çalışma İlkesi · Heisenberg Belirsizlik İlkesi (Enerji-Zaman)',
        simCode: 'FİZ.12.4.2',
        simLabel: '12. Sınıf · Fotoelektrik Etki ve Foton',
        quiz: {
          question: 'Femtosaniye lazerlerin göz ameliyatlarında veya hassas çip üretiminde çevredeki dokuyu yakmadan kesim yapabilmesinin nedeni nedir?',
          options: [
            'Darbe süresi ısının çevre dokuya yayılma süresinden çok daha kısa olduğu için enerji yalnızca odak noktasında kalır',
            'Lazer ışığının sıcaklığı −100 °C’dir',
            'Hiç enerji taşımaz'
          ],
          correct: 0,
          explain: 'Isıl iletim pikosaniye-nanosaniye ölçeğinde gerçekleşir; femtosaniye darbe ısı yayılmadan önce hedef noktadaki bağı koparıp kesimi tamamlar.'
        },
        speech: 'Femtosaniye Lazer ve Ultra Hızlı Optik. Bir femtosaniye, saniyenin katrilyonda biridir ve ışık bu sürede yalnızca 300 nanometre ilerler. Cıvıltılı darbe yükseltme yöntemiyle üretilen bu ultra kısa lazer darbeleri, ısı çevre dokuya yayılmadan önce hedef bağları temizce ayırarak bıçaksız göz cerrahisi ve hassas mikro mühendislikte devrim yaratmıştır.'
      },
      {
        era: '2018 · Nobel Fizik',
        tag: 'Foton Momentumu',
        title: 'Optik Cımbız: Lazer Işığının Basıncıyla Hücre Tutma',
        image: 'assets/exhibits/photonics-optical-tweezers.jpg',
        metrics: ['p = h / λ', 'Piko-Newton Kuvvet', 'Temassız Biyofizik'],
        story: 'Fotonların kütlesi sıfırdır ama momentumu (p = h / λ) vardır. Yüksek açıklıklı bir mikroskop merceğinden tek bir noktaya odaklanan lazer demeti, ışığın kırılırken parçacığa aktardığı momentum farkıyla tek bir canlı hücreyi, virüsü veya DNA molekülünü hiç dokunmadan havada tutup taşıyabilir.',
        howItWorks: [
          'Lazer demetinin yoğunluğu merkezde en yüksek, kenarlarda daha düşüktür; mikroskobik saydam küre demet merkezinden hafifçe kayarsa ışık ışınları asimetrik kırılır.',
          'Kırılan fotonların momentum yönü değiştiğinde, etki-tepki yasası gereği parçacığa demetin en parlak odak merkezine doğru bir geri çağırıcı gradyan kuvveti etki eder.',
          'Böylece parçacık üç boyutta piko-Newton (10⁻¹² N) hassasiyetle sabit bir ışık tuzağına hapsedilir ve lazer odağı hareket ettirilerek mikrometre hassasiyetle taşınır.'
        ],
        principle: 'p = h / λ   ·   F = Δp / Δt',
        principleNote: 'p: foton momentumu · h: Planck sabiti · λ: lazer dalga boyu · F: ışık kırılmasıyla oluşan optik tuzak kuvveti',
        specs: [
          ['Kuvvet Ölçeği', '0,1 – 100 piko-Newton (tek bir motor proteinin çekme kuvveti)'],
          ['Tutulabilen Boyut', 'Nanometre ölçeğindeki moleküllerden ~10 µm canlı hücrelere'],
          ['Nobel Ödülü', 'Arthur Ashkin — 2018 Nobel Fizik Ödülü'],
          ['Biyofizik Kullanım', 'DNA sarmalının esnekliğini ve hücre içi taşımayı doğrudan ölçme']
        ],
        turkiyeConnection: 'Koç, Bilkent ve İTÜ’deki biyofotonik laboratuvarlarında optik cımbız düzenekleri, tek hücre mekaniği, alyuvar esnekliği ve nano-parçacık manipülasyonu deneylerinde aktif olarak kullanılmaktadır.',
        didYouKnow: 'Optik cımbızın uyguladığı birkaç piko-Newtonluk kuvvet, bir elmanın ağırlığının yaklaşık yüz milyar kat küçüğüdür — ama tek bir DNA molekülünü germek için tam doğru büyüklüktedir.',
        curriculum: '12. Sınıf · Işığın Tanecik Doğası ve Foton Momentumu (Compton / de Broglie) · 11. Sınıf · Işığın Kırılması',
        simCode: 'FİZ.12.4.2-compton',
        simLabel: '12. Sınıf · Compton Saçılması ve de Broglie Madde Dalgaları',
        quiz: {
          question: 'Durgun kütlesi sıfır olan lazer fotonları bir mikroskobik cam küreyi optik cımbızla nasıl tutup hareket ettirebilir?',
          options: [
            'Fotonlar p = h/λ momentumu taşır; küreden kırılırken yön değiştiren ışınlar etki-tepkiyle küreye odak merkezine doğru kuvvet uygular',
            'Lazer ışığı küreyi mıknatıslayarak demir gibi çeker',
            'Kürenin etrafındaki su tamamen donar'
          ],
          correct: 0,
          explain: 'Kütlesiz olsalar da fotonlar p = h/λ momentumuna sahiptir; kırılma sırasında ışığın momentum değişimi (Δp/Δt) parçacığı demet odağında tutan kuvveti yaratır.'
        },
        speech: 'Optik Cımbız ve Foton Momentumu. Fotonların kütlesi sıfır olsa da momentumları vardır. Mikroskop merceğinden keskin biçimde odaklanan bir lazer demeti, mikroskobik bir parçacık içinden kırılırken momentum değişimiyle onu odak merkezine çeken piko-Newtonluk bir kuvvet oluşturur. Böylece canlı hücreler ve DNA molekülleri hiç dokunmadan ışıkla tutulup taşınabilir.'
      },
      {
        era: '3B Lazer Algılama',
        tag: 'Uçuş Süresi (ToF)',
        title: 'LiDAR 3B Haritalama: Uçuş Süresi Lazer Tarayıcı',
        image: 'assets/exhibits/photonics-lidar.jpg',
        metrics: ['d = c · Δt / 2', 'Milyon Nokta/s', 'Santimetre Hassasiyet'],
        story: 'LiDAR (Light Detection and Ranging), radyo dalgaları yerine saniyede yüz binlerce kısa kızılötesi lazer darbesi göndererek çevrenin santimetre hassasiyetinde üç boyutlu nokta bulutu haritasını çıkarır. Otonom araçların gözü olduğu gibi, yoğun orman örtüsünün altındaki antik kentleri de ortaya çıkarır.',
        howItWorks: [
          'Yarı iletken diyot lazer, göz güvenliği yüksek yakın kızılötesi bantta (905 nm veya 1.550 nm) yalnızca birkaç nanosaniye süren ışık darbeleri yollar.',
          'Dönen çokgen ayna veya katı-hal optik dizi, lazer demetini 360 derecelik yatay ve dikey açılarla sahneye tarar.',
          'Hedef yüzeyden yansıyıp çığ fotodiyot (APD/SPAD) dedektörüne dönen ışığın gidiş-dönüş süresi Δt piko-saniye hassasiyetle ölçülerek uzaklık d = c·Δt / 2 hesaplanır.'
        ],
        principle: 'd = (c · Δt) / 2',
        principleNote: 'd: hedef uzaklığı (m) · c ≈ 3×10⁸ m/s (ışık hızı) · Δt: lazer darbesinin gidiş-dönüş uçuş süresi (s)',
        specs: [
          ['Zaman Çözünürlüğü', '1 santimetre hassasiyet için Δt ≈ 67 piko-saniye ölçüm'],
          ['Veri Hızı', 'Saniyede 300.000 ile 2.000.000+ 3B koordinat noktası'],
          ['Dalga Boyu', '905 nm (silikon dedektör) veya 1.550 nm (uzun menzil)'],
          ['Kullanım Alanları', 'Otonom sürüş, İHA topoğrafya, heyelan izleme, arkeoloji']
        ],
        turkiyeConnection: 'Harita Genel Müdürlüğü’nün hava LiDAR haritalama uçuşları ile yerli savunma ve otomotiv teknolojisi firmalarının geliştirdiği LiDAR algılayıcıları Türkiye’nin 3B dijital ikizini oluşturmada kullanılıyor.',
        didYouKnow: 'Işık 1 nanosaniyede yalnızca 30 santimetre yol alır; bu yüzden LiDAR sensörünün bir nesnenin mesafesini 1,5 santimetre hatasız ölçebilmesi için zamanı saniyenin on milyarda biri hassasiyetle sayması gerekir.',
        curriculum: '10. Sınıf · Sabit Hızlı Hareket (x = v·t) · 12. Sınıf · Lazerler ve Elektromanyetik Dalgalar',
        simCode: 'FİZ.10.1.1',
        simLabel: '10. Sınıf · Yatay Doğrultuda Sabit Hızlı Hareket',
        quiz: {
          question: 'Bir LiDAR sensöründen çıkan lazer darbesi karşıdaki duvardan yansıyıp tam 200 nanosaniye (2×10⁻⁷ s) sonra geri dönüyorsa duvar kaç metre uzaktadır?',
          options: [
            '30 metre',
            '60 metre',
            '300 metre'
          ],
          correct: 0,
          explain: 'Işık gidiş-dönüş toplam 2d yol alır: d = c · Δt / 2 = (3×10⁸ × 2×10⁻⁷) / 2 = 60 / 2 = 30 metre.'
        },
        speech: 'LiDAR 3B Haritalama ve Uçuş Süresi Lazer Tarayıcı. Saniyede yüz binlerce nanosaniye uzunluğunda kızılötesi lazer darbesi gönderen LiDAR, yansıyan ışığın gidiş dönüş süresini piko-saniye hassasiyetle ölçerek çevrenin üç boyutlu nokta bulutunu çıkarır. Otonom araçlardan arkeolojik keşiflere ve heyelan takibine kadar hassas uzamsal algılama sağlar.'
      }
    ]
  },

  fusion: {
    id: 'fusion',
    wing: 'Teknoloji Vadisi · Plazma & Füzyon',
    title: 'Füzyon ve Plazma Fiziği Sergisi',
    subtitle: 'Yıldızların enerji kaynağını yeryüzünde kontrol eden Tokamak, lazer füzyonu ve Stellarator düzenekleri.',
    accent: '#FBBF24',
    roomTint: 0x1b1409,
    exhibits: [
      {
        era: 'ITER · Manyetik Hapis',
        tag: 'Tokamak Füzyonu',
        title: 'Tokamak Manyetik Plazma Hapsi (150 Milyon °C)',
        image: 'assets/exhibits/tokamak-fusion.jpg',
        metrics: ['150 Milyon °C', 'Döteryum + Trityum', 'Süperiletken Kafes'],
        story: 'Yıldızların çekirdeğinde hafif hidrojen çekirdekleri birleşerek helyuma dönüşür ve devasa enerji açığa çıkarır. Tokamak, 150 milyon °C sıcaklıktaki iyonize plazmayı hiçbir fiziksel duvara değdirmeden simit (torus) biçimli güçlü manyetik kafes içinde hapseden füzyon düzeneğidir.',
        howItWorks: [
          'Vakum odasına verilen döteryum (²H) ve trityum (³H) gazı mikrodalga ve nötral demetlerle ısıtılarak 150 milyon °C’lik plazmaya (maddenin 4. hâli) dönüştürülür.',
          'Toroidal süperiletken bobinler ile plazmanın kendi içinden geçirilen elektrik akımı birleşerek sarmal bir manyetik alan kafesi örer.',
          'Yüklü çekirdekler Coulomb itmesini aşıp birleştiğinde helyum-4 ile 14,1 MeV enerjili nötron açığa çıkar; nötron enerjisi duvar battaniyesinde ısıya dönüşür.'
        ],
        principle: '²H + ³H → ⁴He + n + 17,6 MeV   (ΔE = Δm · c²)',
        principleNote: 'Ürünlerin toplam kütlesi girenlerden çok az küçüktür; bu kütle farkı (Δm) tepkime başına 17,6 MeV enerjiye dönüşür',
        specs: [
          ['Plazma Sıcaklığı', '≈ 150 milyon °C (Güneş çekirdeğinin ~10 katı)'],
          ['Yakıt Kaynağı', 'Döteryum (deniz suyundan) + Trityum (lityumdan üretilir)'],
          ['Güvenlik Özelliği', 'Zincirleme patlama riski yok; manyetik alan kesilirse plazma söner'],
          ['Karbon Salımı', 'Sıfır sera gazı, uzun ömürlü yüksek düzeyli radyoaktif atık yok']
        ],
        turkiyeConnection: 'TENMAK (Türkiye Enerji, Nükleer ve Maden Araştırma Kurumu) ve üniversitelerimizin plazma fiziği grupları, manyetik plazma modelleme, radyasyona dayanıklı tungsten duvar malzemeleri ve füzyon mühendisliği alanında uluslararası konsorsiyumlarla çalışmaktadır.',
        didYouKnow: '1 gram döteryum-trityum füzyon yakıtının tam birleşmesi, yaklaşık 8 ton petrolün yanmasıyla elde edilen enerjiye eşdeğer enerji üretir.',
        curriculum: '12. Sınıf · Radyoaktivite, Füzyon (Çekirdek Kaynaşması) ve Kütle-Enerji Eşdeğerliği',
        simCode: 'FİZ.12.4.8',
        simLabel: '12. Sınıf · Fisyon ve Füzyon',
        quiz: {
          question: 'Tokamak reaktöründe 150 milyon °C sıcaklıktaki plazmanın metal duvarları eritmemesi nasıl sağlanır?',
          options: [
            'Plazma yüklü parçacıklardan oluştuğu için güçlü sarmal manyetik alanla duvarlara değmeden havada hapsedilir',
            'Duvarlar buzla kaplanarak soğutulur',
            'Plazma yerçekimiyle tabana yapıştırılır'
          ],
          correct: 0,
          explain: 'İyonize plazmadaki yüklü parçacıklar Lorentz kuvvetiyle manyetik alan çizgileri etrafında sarmal hareket yaparak vakum odasının merkezinde askıda kalır.'
        },
        speech: 'Tokamak Manyetik Plazma Hapsi. Yıldızların enerji kaynağı olan çekirdek kaynaşmasını yeryüzünde gerçekleştirmek için döteryum ve trityum gazı 150 milyon dereceye ısıtılarak plazma hâline getirilir. Güçlü süperiletken mıknatısların ördüğü sarmal manyetik kafes, bu aşırı sıcak plazmayı metal duvarlara değdirmeden boşlukta tutar.'
      },
      {
        era: '2022 · Ateşleme Eşiği',
        tag: 'Eylemsiz Füzyon',
        title: 'Lazerle Eylemsiz Füzyon (NIF Hedef Odası)',
        image: 'assets/exhibits/laser-fusion-nif.jpg',
        metrics: ['192 Lazer Demeti', 'Net Enerji Kazancı (Q>1)', '2 mm Altın Kapsül'],
        story: 'Manyetik kafes yerine devasa lazer gücü kullanan eylemsiz füzyonda, 192 morötesi lazer demeti saniyenin milyarda birinde 2 milimetrelik altın bir silindire odaklanır. Oluşan yoğun X-ışını banyosu içindeki yakıt küreciğini kurşunun yüz katı yoğunluğa sıkıştırarak füzyonu ateşler.',
        howItWorks: [
          '192 güçlü lazer demeti küresel vakum odasının merkezindeki minik altın silindirin (hohlraum) iç duvarlarına eşzamanlı vurur.',
          'Altın duvarların yaydığı homojen X-ışınları, ortadaki karabiber tanesi kadar donmuş döteryum-trityum kapsülünün dışını anında buharlaştırır.',
          'Etki-tepki yasasıyla (roket etkisi) kapsül saniyede 400 km hızla içe doğru çöker; merkezdeki aşırı basınç ve sıcaklık füzyonu ateşler.'
        ],
        principle: 'Q = E_füzyon / E_lazer > 1   (Aralık 2022: 3,15 MJ / 2,05 MJ)',
        principleNote: 'Tarihte ilk kez hedef kapsülden çıkan füzyon enerjisi, hedefe gönderilen lazer enerjisini aştı (ateşleme)',
        specs: [
          ['Lazer Sistemi', '192 demet · 2,05 megajoule morötesi darbe (~500 TW tepe gücü)'],
          ['Sıkıştırma Süresi', 'Yalnızca birkaç nanosaniye (eylemsizlik hapsi)'],
          ['Merkez Basıncı', '≈ 100 milyar atmosferin üzerinde (yıldız içi koşullar)'],
          ['Tarihi Kilometre Taşı', 'Aralık 2022’de ilk kez Q > 1 bilimsel füzyon kazancı']
        ],
        turkiyeConnection: 'Türkiye’deki yüksek güçlü lazer ve optik araştırmacıları, eylemsiz füzyon hedeflerinin optik teşhisi ve plazma-lazer etkileşimi simülasyonları üzerine akademik çalışmalar yürütmektedir.',
        didYouKnow: '192 lazerin birkaç nanosaniyelik atışı sırasındaki anlık tepe gücü (500 terawatt), o anda dünyadaki tüm elektrik santrallerinin toplam anlık gücünün onlarca katına ulaşır.',
        curriculum: '11. Sınıf · Etki-Tepki ve İtme-Momentum · 12. Sınıf · Nükleer Füzyon ve Lazerler',
        simCode: 'FİZ.10.2.5',
        simLabel: '10. Sınıf · Yenilenebilen ve Yenilenemeyen Enerji Kaynakları',
        quiz: {
          question: 'Eylemsiz füzyonda yakıt kapsülünün dış kabuğu X-ışınlarıyla hızla buharlaştığında iç çekirdeğin aşırı basınçla sıkışmasını sağlayan temel yasa hangisidir?',
          options: [
            'Newton’un 3. Yasası (etki-tepkiyle dışa fırlayan kabuğun iç kısmı merkeze doğru sıkıştırması)',
            'Arşimet kaldırma kuvveti',
            'Ohm yasası'
          ],
          correct: 0,
          explain: 'Dış kabuk roket egzozu gibi dışarı doğru patlayarak ayrılırken, momentum korunumu ve etki-tepkiyle içteki yakıtı merkeze doğru muazzam bir kuvvetle sıkıştırır.'
        },
        speech: 'Lazerle Eylemsiz Füzyon. Küresel hedef odasına odaklanan 192 dev lazer demeti, saniyenin milyarda birinde iki milimetrelik altın kapsüle enerji aktarır. Oluşan X ışınları yakıt küreciğinin dışını hızla buharlaştırır; etki tepki yasasıyla içe çöken yakıt yıldız çekirdeği basıncına ulaşarak füzyonu ateşler.'
      },
      {
        era: 'Wendelstein 7-X',
        tag: '3B Manyetik Kafes',
        title: 'Stellarator: Bükümlü 3B Manyetik Plazma Kafesi',
        image: 'assets/exhibits/stellarator-fusion.jpg',
        metrics: ['50 Bükümlü Bobin', 'Kesintisiz Çalışma', 'Sıfır Plazma Akımı'],
        story: 'Tokamak reaktörleri sarmal manyetik alanı tamamlamak için plazmanın içinden milyonlarca amperlik darbeli akım geçirmek zorundadır ve bu akım ani kararsızlıklara yol açabilir. Stellarator ise süper bilgisayarlarla tasarlanmış 3 boyutlu bükümlü bobinleriyle sarmal kafesi tamamen dışarıdan kurarak kesintisiz kararlı çalışma hedefler.',
        howItWorks: [
          'Yüksek performanslı süper bilgisayarlar, plazma parçacıklarının dışarı sızmasını en aza indiren 3 boyutlu kıvrımlı manyetik yüzeyi hesaplar.',
          'Her biri milimetre hassasiyetle üretilmiş 50 adet bükümlü süperiletken bobin, simit yerine bükülmüş şerit biçiminde bir plazma halkası oluşturur.',
          'Plazma içinde büyük bir indüksiyon akımı gerekmediği için ani akım kesilmesi (disruption) riski ortadan kalkar ve uzun süreli kararlı çalışma mümkün olur.'
        ],
        principle: 'F_Lorentz = q · (v × B_3B)   →   Kararlı sürekli hapis',
        principleNote: '3 boyutlu modüler bobin geometrisi, plazma akımına ihtiyaç duymadan sarmal manyetik dönüşümü sağlar',
        specs: [
          ['Bobin Mimarisi', '50 adet 3B bükümlü düzlemsel olmayan süperiletken bobin'],
          ['Tokamak Farkı', 'İç plazma akımı gerektirmez → darbesiz, sürekli çalışma avantajı'],
          ['Mühendislik Zorluğu', 'Bobinlerin milimetrenin kesri hassasiyetle üretilip montajı'],
          ['Öncü Tesis', 'Almanya Greifswald’daki Wendelstein 7-X araştırma tesisi']
        ],
        turkiyeConnection: 'Hesaplamalı fizik ve süper bilgisayar simülasyonu çalışan Türk araştırmacılar, karmaşık 3B manyetik alan optimizasyonu ve plazma türbülans modellemesi alanlarında uluslararası literatüre katkı sağlamaktadır.',
        didYouKnow: 'Stellarator fikri 1951’de ortaya atıldı ancak bobinlerin karmaşık 3 boyutlu şeklini hesaplayacak süper bilgisayarlar ve hassas üretim teknolojisi ancak 21. yüzyılda mümkün olabildi.',
        curriculum: '11. Sınıf · Manyetik Alan ve Lorentz Kuvveti · 12. Sınıf · Plazma ve Füzyon Teknolojileri',
        simCode: 'FİZ.11.2.5',
        simLabel: '11. Sınıf · Düz Telin Manyetik Alanı',
        quiz: {
          question: 'Stellarator tasarımının klasik Tokamak’a göre en önemli fiziksel avantajı nedir?',
          options: [
            'Sarmal manyetik alanı yalnızca dış bobinlerle kurduğu için plazma akımı kaynaklı ani kararsızlıkları önleyip kesintisiz çalışabilmesi',
            'Oda sıcaklığında füzyon yapabilmesi',
            'Hiç mıknatıs kullanmaması'
          ],
          correct: 0,
          explain: 'Tokamak’ta sarmal alan için gereken güçlü plazma akımı ani kopmalara yol açabilir; Stellarator bunu 3B bükümlü dış bobinlerle aşarak kararlı sürekli işletme sunar.'
        },
        speech: 'Stellarator, bükümlü üç boyutlu manyetik plazma kafesi. Tokamakların aksine plazmanın içinden milyonlarca amperlik elektrik akımı geçirmek yerine, süper bilgisayarlarla tasarlanmış 50 adet bükümlü süperiletken bobin sarmal manyetik alanı tamamen dışarıdan oluşturur. Böylece ani plazma kararsızlıkları önlenerek kesintisiz füzyon işletmesi hedeflenir.'
      },
      {
        era: 'Aşırı Isı Mühendisliği',
        tag: 'Plazma Egzozu',
        title: 'Divertör ve Tungsten Zırh: 10 MW/m² Plazma Isı Egzozu',
        image: 'assets/exhibits/fusion-divertor.jpg',
        metrics: ['3.422 °C Tungsten', '10–20 MW/m² Akı', 'Aktif Su Soğutma'],
        story: 'Bir füzyon reaktöründe döteryum ve trityum birleştiğinde ortaya çıkan helyum külü plazmayı kirletmeden dışarı atılmalıdır. Reaktörün tabanındaki Divertör, uzay aracının atmosfere girişinden daha şiddetli olan 10–20 MW/m²’lik plazma ısı akısına dayanmak zorundadır.',
        howItWorks: [
          'Özel biçimlendirilmiş manyetik alan çizgileri, plazmanın dış kenarındaki sıcak parçacıkları ve helyum külünü reaktörün en altındaki divertör kanalına yönlendirir.',
          'Metaller arasında en yüksek erime noktasına (3.422 °C) sahip olan tungsten monobloklar, bu yoğun parçacık bombardımanını erimeden karşılar.',
          'Tungsten blokların içinden geçen yüksek basınçlı bakır alaşımlı su soğutma boruları, ısıyı Fourier ısı iletim yasasıyla hızla çekerek soğutma döngüsüne aktarır.'
        ],
        principle: 'q = P / A   ·   P_iletim = k · A · (ΔT / d)',
        principleNote: 'q: yüzey ısı akısı (10–20 MW/m²) · k: ısı iletkenlik katsayısı (tungsten ve bakır yüksek k değerine sahiptir)',
        specs: [
          ['Zırh Malzemesi', 'Saf tungsten (W) monoblok karolar — erime noktası 3.422 °C'],
          ['Karşılanan Isı Akısı', 'Sürekli 10 MW/m² · anlık patlamalarda 20 MW/m²'],
          ['Soğutma Kanalları', 'CuCrZr bakır alaşımlı borularda yüksek hızlı basınçlı su'],
          ['Ana Görev', 'Helyum külü tahliyesi + plazma safsızlıklarının uzaklaştırılması']
        ],
        turkiyeConnection: 'Türkiye’deki malzeme ve nükleer mühendislik bölümleri, aşırı yüksek ısı akısı altında tungsten-bakır birleştirme ve radyasyon hasarına dayanıklı ilk duvar alaşımları üzerine uluslararası çalışmalara katılmaktadır.',
        didYouKnow: 'Divertör yüzeyindeki 10 MW/m²’lik ısı akısı, Dünya yüzeyine düşen öğle güneş ışığının yoğunluğunun tam 10.000 katıdır.',
        curriculum: '9. Sınıf · Katı Maddelerde Isı İletim Hızı ve Isı Aktarım Yolları · Öz Isı',
        simCode: 'FİZ.9.4.6',
        simLabel: '9. Sınıf · Katı Maddelerde Isı İletim Hızı',
        quiz: {
          question: 'Füzyon reaktörünün divertör zırhında alüminyum veya çelik yerine tungsten (W) kullanılmasının temel fiziksel nedeni nedir?',
          options: [
            'Tüm metaller içinde en yüksek erime noktasına (3.422 °C) ve yüksek ısı iletkenliğine sahip olması',
            'Tungstenin sudan hafif olması',
            'Tungstenin elektriği hiç iletmemesi'
          ],
          correct: 0,
          explain: '10–20 MW/m²’lik plazma ısı akısına erimeden dayanabilmek ve ısıyı soğutma suyuna hızla aktarabilmek için 3.422 °C erime noktalı tungsten tercih edilir.'
        },
        speech: 'Divertör ve Tungsten Zırh. Füzyon reaktörünün tabanında yer alan divertör, plazmadaki helyum külünü tahliye eden egzoz sistemidir. Yüzeyine düşen ısı akısı güneş ışığının on bin katına ulaştığı için tüm metaller arasında en yüksek erime noktasına sahip tungsten bloklar ve içinden basınçlı su geçen bakır soğutma kanallarıyla korunur.'
      },
      {
        era: 'Kapalı Yakıt Döngüsü',
        tag: 'Nötron & Trityum',
        title: 'Lityum Örtüsü ve Trityum Üretimi: Kendi Yakıtını Üreten Reaktör',
        image: 'assets/exhibits/fusion-tritium-blanket.jpg',
        metrics: ['14,1 MeV Nötron', '⁶Li + n → ³H + ⁴He', 'Kendi Yakıtını Üretir'],
        story: 'Döteryum deniz suyunda bolca bulunur; ancak diğer füzyon yakıtı olan Trityum (³H) radyoaktiftir, yarı ömrü 12,3 yıldır ve doğada neredeyse hiç yoktur. Füzyon santralleri bu sorunu plazmayı saran Lityum örtüsüyle çözer: füzyondan çıkan nötronlar lityuma çarparak reaktörün kendi trityum yakıtını içeride üretir.',
        howItWorks: [
          'Döteryum-Trityum füzyonunda açığa çıkan 17,6 MeV enerjinin %80’ini (14,1 MeV) elektriksel olarak yüksüz olan hızlı nötron taşır; manyetik alandan etkilenmeden duvar örtüsüne ulaşır.',
          'Örtü modüllerindeki seramik lityum-silikat bilyelerine çarpan nötronlar, Lityum-6 çekirdeğini parçalayarak yeni bir Trityum (³H) ve Helyum (⁴He) atomu üretir.',
          'Aynı çarpışmalar örtüyü 500–600 °C’ye ısıtır; helyum gazı veya su soğutma kanalları bu ısıyı buhar türbinine taşıyarak elektrik enerjisi üretir.'
        ],
        principle: '⁶Li + ¹n → ⁴He + ³H + 4,8 MeV',
        principleNote: 'Füzyon nötronu Lityum-6 ile etkileşerek hem yeni trityum yakıtı (³H) üretir hem de ek enerji açığa çıkarır',
        specs: [
          ['Yakıt Dengesi', 'Trityum Üretim Oranı (TBR) > 1,05 (tükettiğinden fazlasını üretir)'],
          ['Nötron Enerjisi', '14,1 MeV (manyetik alandan etkilenmeden plazmadan çıkar)'],
          ['Çifte Görev', '1) Trityum yakıtı üretimi  2) Elektrik için ısı yakalama'],
          ['Radyasyon Kalkanı', 'Süperiletken mıknatısları yüksek enerjili nötronlardan korur']
        ],
        turkiyeConnection: 'Türkiye’nin bor ve lityum madeni (Eskişehir Kırka lityum karbonat üretim tesisi) ile nükleer fizik araştırma altyapısı, geleceğin temiz füzyon yakıt döngüsünde stratejik kaynak potansiyeli barındırıyor.',
        didYouKnow: 'Bir insanın tüm ömrü boyunca tüketeceği elektrik enerjisini üretecek füzyon yakıtı, yalnızca bir banyo küvetindeki deniz suyundan çıkarılan döteryum ve bir dizüstü bilgisayar pilindeki lityuma eşdeğerdir.',
        curriculum: '12. Sınıf · Nükleer Füzyon, Çekirdek Tepkimeleri ve Kütle-Enerji Eşdeğerliği',
        simCode: 'FİZ.12.4.8',
        simLabel: '12. Sınıf · Fisyon ve Füzyon',
        quiz: {
          question: 'Füzyon reaktöründe plazmayı çevreleyen Lityum-6 örtüsünün (blanket) iki temel görevi nedir?',
          options: [
            'Füzyon nötronlarını yakalayarak hem yeni trityum yakıtı üretmek hem de elektrik üretimi için ısı toplamak',
            'Plazmayı mutlak sıfıra kadar soğutmak',
            'Manyetik alanı tamamen yok etmek'
          ],
          correct: 0,
          explain: '14,1 MeV enerjili nötronlar Lityum-6 ile tepkimeye girip yeni trityum (³H) üretirken kinetik enerjilerini de buhar türbinini çevirecek ısıya dönüştürür.'
        },
        speech: 'Lityum Örtüsü ve Trityum Üretimi. Döteryum deniz suyunda bol bulunur ancak trityum doğada neredeyse yoktur. Füzyondan çıkan 14 virgül 1 megaelektronvolt enerjili nötronlar reaktör duvarındaki Lityum 6 örtüsüne çarparak hem yeni trityum yakıtı üretir hem de elektrik jeneratörünü çevirecek ısıyı toplar; böylece santral kendi yakıt döngüsünü kapatır.'
      }
    ]
  },
  museum: {
    id: 'museum',
    wing: 'Bilim Lisesi · Tarihsel Eserler Kanadı',
    title: 'Bilim Eserleri Müzesi',
    subtitle: 'Bin yıllık deney geleneğini şekillendiren on dönüm noktası: optikten mekaniğe, basınçtan elektriğe ve nükleer fiziğe.',
    accent: '#D97706',
    roomTint: 0x16120d,
    exhibits: [
      {
        era: '1021 · Kahire',
        tag: 'Deneysel Optik',
        title: 'İbnü’l-Heysem Karanlık Odası (Camera Obscura)',
        image: 'assets/exhibits/museum-camera-obscura.jpg',
        metrics: ['Kitab el-Menazır', 'Doğrusal Işık Yayılımı', 'Ters Gerçek Görüntü'],
        story: '11. yüzyılda İbnü’l-Heysem (Alhazen), ışığın gözden çıktığı yönündeki antik inanışı karanlık oda deneyiyle çürüttü. Küçük bir delikten geçen mum ışınlarının karşı duvarda ters görüntü oluşturduğunu göstererek hem modern optiğin hem de kontrollü bilimsel deney yönteminin temelini attı.',
        howItWorks: [
          'Dışarıdaki aydınlık bir cismin her noktasından çıkan ışınlar doğrusal yol izleyerek küçük iğne deliğinden geçer.',
          'Cismin üst kısmından gelen ışınlar ekranın altına, alt kısmından gelenler üstüne düşer; böylece görüntü baş aşağı oluşur.',
          'Delik çapı küçüldükçe görüntü netleşir, ancak geçen ışık akısı azaldığı için parlaklık düşer.'
        ],
        principle: 'h′ / h = d′ / d',
        principleNote: 'h′: görüntü boyu (m) · h: cisim boyu (m) · d′: delik-ekran uzaklığı (m) · d: cisim-delik uzaklığı (m)',
        specs: [
          ['Eser ve Yıl', 'Kitab el-Menazır (Optik Kitabı), 1011–1021'],
          ['Optik İlke', 'Işığın saydam ortamda doğrusal yayılması'],
          ['Görüntü Özelliği', 'Merceksiz, gerçek ve ters projeksiyon'],
          ['Bilimsel Miras', 'Göz anatomisi, kamera ve fotoğrafçılığın öncüsü']
        ],
        turkiyeConnection: 'İstanbul’daki İslam Bilim ve Teknoloji Tarihi Müzesi’nde İbnü’l-Heysem’in karanlık oda ve ışık kırılması düzeneklerinin birebir çalışan modelleri sergilenmekte; Türkiye’deki optik öğretim programlarında deneysel yöntemin öncüsü olarak işlenmektedir.',
        didYouKnow: '“Kamera” sözcüğü, İbnü’l-Heysem’in Arapça “beytü’l-muzlim” (karanlık oda) ifadesinin Latinceye “camera obscura” olarak çevrilmesinden türemiştir.',
        curriculum: '10. Sınıf · Optik (Işığın Doğrusal Yayılması) · 11. Sınıf · Işığın Kırılması',
        simCode: 'FİZ.11.3.5-destek',
        simLabel: '11. Sınıf · Işığın Kırılması ve Normal Yaklaşımı',
        scientistId: 'ibnul-heysem',
        scientistLabel: 'İbnü’l-Heysem',

        quiz: {
          question: 'Karanlık odada (camera obscura) karşı perdede oluşan görüntünün ters çıkmasının temel nedeni nedir?',
          options: [
            'Işığın doğrusal olarak yayılması ve ışınların küçük delikte çaprazlaşması',
            'Havanın ışığı aşağı doğru bükmesi',
            'Perdenin ayna gibi yansıtıcı olması'
          ],
          correct: 0,
          explain: 'Cismin üstünden çıkan ışınlar delikten düz geçerek ekranın altına, altından çıkanlar üstüne ulaşır; bu doğrusal yayılım ters görüntü oluşturur.'
        },
        speech: 'İbnü’l-Heysem Karanlık Odası. Bin yirmi bir yılında tamamlanan Kitab el-Menazır adlı eserinde İbnü’l-Heysem, ışığın gözden değil nesnelerden göze geldiğini karanlık oda deneyiyle kanıtladı. Küçük bir delikten geçen ışınların doğrusal yayılımı sayesinde karşı duvarda ters bir görüntü oluşur. Bugün kullandığımız kamera kelimesi de bu karanlık oda düzeneğinden doğmuştur.'
      },
      {
        era: '1206 · Cizre',
        tag: 'Sibernetik & Hidrolik',
        title: 'El-Cezeri Fil Su Saati',
        image: 'assets/exhibits/museum-cezeri-clock.jpg',
        metrics: ['30 Dakikalık Çevrim', 'Şamandıra Geri Beslemesi', 'Mekanik Otomasyon'],
        story: 'Artuklu sarayının başmühendisi Bediüzzaman El-Cezeri, 1206’da Cizre’de yazdığı Olağanüstü Mekanik Araçların Bilgisi kitabında suyun kaldırma kuvveti, yerçekimi ve şamandıralı geri besleme ile çalışan anıtsal Fil Su Saati’ni tasarladı. Her yarım saatte bir sesli ve hareketli mekanik gösteri sunan düzenek, tarihteki ilk sibernetik kontrol örneklerinden biridir.',
        howItWorks: [
          'Filin karnındaki su haznesinde bulunan delikli bakır kase, sabit debide su alarak tam 30 dakikada batar.',
          'Batan kaseye bağlı ip, üst kuledeki zümrüdüanka kuşunu döndürür ve bir metal bilyeyi ejderha ağzından serbest bırakır.',
          'Bilyenin düşüşü kâtibin kalemini döndürür, davula vurur ve boşalan kase tekrar yüzeye çıkarak yeni yarım saatlik çevrimi başlatır.'
        ],
        principle: 'F_k = ρ · V_batan · g',
        principleNote: 'F_k: kaldırma kuvveti (N) · ρ: su yoğunluğu (kg/m³) · V_batan: batan hacim (m³) · g: yerçekimi ivmesi (m/s²)',
        specs: [
          ['Kaynak Eser', 'El-Cami Beyne’l-İlm ve’l-Amel en-Nafi fi Sınaati’l-Hiyel (1206)'],
          ['Zaman Birimi', 'Yarım saatlik (30 dk) otomatik mekanik çevrim'],
          ['Kontrol Mekanizması', 'Delikli şamandıra, denge ağırlığı ve kam-krank iletimi'],
          ['Kültürel Sentez', 'Hint fili, Çin ejderhası, Mısır anka kuşu ve İslam mühendisliği']
        ],
        turkiyeConnection: 'El-Cezeri, Şırnak’ın Cizre ilçesinde yaşamış ve eserlerini Anadolu’da kaleme almıştır. İstanbul’daki İslam Bilim ve Teknoloji Tarihi Müzesi ile Cizre’deki kültür merkezlerinde Fil Su Saati’nin çalışan rekonstrüksiyonları öğrencilere hidrolik ve otomasyon ilkelerini öğretmektedir.',
        didYouKnow: 'El-Cezeri’nin şamandıralı seviye kontrolü, modern tuvalet rezervuarından endüstriyel kazanlara kadar pek çok kapalı devre geri besleme sisteminin atası sayılır.',
        curriculum: '9. Sınıf · Akışkanlar ve Kaldırma Kuvveti · 11. Sınıf · Basit Makineler ve Tork',
        simCode: 'FİZ.9.3.6',
        simLabel: '9. Sınıf · Kaldırma Kuvveti ve Sıvı Basınç Kuvveti İlişkisi',
        scientistId: 'el-cezeri',
        scientistLabel: 'El-Cezeri',

        quiz: {
          question: 'El-Cezeri’nin Fil Su Saati’nde zamanın düzenli aralıklarla ölçülmesini sağlayan temel fiziksel mekanizma nedir?',
          options: [
            'Altı delikli bakır kasenin sabit hızda su dolup ağırlığı kaldırma kuvvetini aşınca batması',
            'Fil heykelinin içine yerleştirilen sarmal çelik zemberek',
            'Güneş ışığının gölge boyunu değiştirmesi'
          ],
          correct: 0,
          explain: 'Delikli kase sabit debide su alır; toplam ağırlığı suyun kaldırma kuvvetini aştığı anda batar ve her 30 dakikada bir mekanik zinciri tetikler.'
        },
        speech: 'El-Cezeri Fil Su Saati. Bin iki yüz altı yılında Cizre’de tasarlanan bu anıtsal saat, suyun kaldırma kuvvetini ve şamandıralı geri beslemeyi kullanarak her otuz dakikada bir otomatik mekanik gösteri üretir. Filin içindeki delikli bakır kase sabit hızda su dolup battığında üst kuledeki bilye serbest kalır, kâtip kalemi döner ve saat gongu çalar.'
      },
      {
        era: '1604 · Padova',
        tag: 'Klasik Mekanik',
        title: 'Galileo Eğik Düzlem ve Su Saati',
        image: 'assets/exhibits/museum-galileo-incline.jpg',
        metrics: ['x ∝ t² Yasası', 'a = g · sin θ', 'Yavaşlatılmış Serbest Düşme'],
        story: '17. yüzyıl başında serbest düşen bir cismin hızını kronometre olmadan ölçmek neredeyse imkânsızdı. Galileo Galilei, düşüşü eğik düzlemle “seyrelterek” pirinç bilyenin hareketini gözlemlenebilir hâle getirdi; süreleri ise ince borudan akan suyun kütlesini tartarak ölçtü ve düzgün hızlanan hareketin zamanın karesiyle orantılı olduğunu keşfetti.',
        howItWorks: [
          'Parlatılmış oluklu ahşap kanal küçük bir θ açısıyla eğilir; böylece ivme yerçekiminin yalnızca sin θ bileşenine düşer.',
          'Bilye belirli aralıklarla yerleştirilen küçük pirinç çanlara çarptıkça eşit zaman dilimlerinde 1, 3, 5, 7 tek sayıları oranında yol aldığı duyulur.',
          'Aynı anda açılıp kapatılan su saatinden toplanan suyun kütlesi geçen t süresini hassas biçimde verir ve x = ½·a·t² ilişkisi doğrulanır.'
        ],
        principle: 'x = ½ · g · sin(θ) · t²',
        principleNote: 'x: alınan yol (m) · g: yerçekimi ivmesi (m/s²) · θ: eğim açısı · t: geçen süre (s)',
        specs: [
          ['Deney Kanalı', '~5,5 m uzunluğunda parşömen kaplı ahşap oluk'],
          ['Zaman Ölçümü', 'Sabit basınçlı su saati (akan suyun kütlesi ∝ t)'],
          ['Keşfedilen Oran', 'Eşit sürelerde alınan yollar 1 : 3 : 5 : 7 : 9'],
          ['Bilimsel Devrim', 'Aristoteles fiziğinden nicel kinematiğe geçiş']
        ],
        turkiyeConnection: 'Türkiye’deki fen ve Anadolu liselerinin mekanik laboratuvarlarında hava rayı ve fotokapı sensörleriyle yapılan sabit ivmeli hareket deneyleri, Galileo’nun Padova’daki eğik düzlem düzeneğinin modern devamıdır.',
        didYouKnow: 'Galileo deneyde çanları 1, 4, 9, 16 birim uzaklıklara yerleştirdiğinde bilye yuvarlanırken kulakla bile tam eşit ritimde “tın-tın-tın-tın” sesi duyuluyordu.',
        curriculum: '9. Sınıf · Kuvvet ve Hareket · 11. Sınıf · Sabit İvmeli Hareket ve Kinematik',
        simCode: 'FİZ.11.1.3-egik',
        simLabel: '11. Sınıf · İki Boyutta Sabit İvmeli Hareket',
        scientistId: 'galileo',
        scientistLabel: 'Galileo Galilei',

        quiz: {
          question: 'Galileo’nun eğik düzlem deneyinde durgun hâlden bırakılan bilye ilk 1 saniyede 1 birim yol alıyorsa, toplam 3 saniye sonunda kaç birim yol almış olur?',
          options: [
            '3 birim',
            '6 birim',
            '9 birim'
          ],
          correct: 2,
          explain: 'Sabit ivmeli harekette x = ½·a·t² olduğundan süre 3 katına çıktığında toplam yol 3² = 9 katına (1 + 3 + 5 = 9 birim) çıkar.'
        },
        speech: 'Galileo Eğik Düzlem ve Su Saati. Bin altı yüz dört yılında Padova’da Galileo, serbest düşmeyi incelemek için düşüşü eğik bir ahşap kanalda yavaşlattı ve geçen süreyi ince borudan akan suyun ağırlığını tartarak ölçtü. Bu deneyle durgun hâlden sabit ivmeyle hızlanan cisimlerin aldığı yolun zamanın karesiyle doğru orantılı olduğunu ortaya koydu.'
      },
      {
        era: '1643 · Floransa',
        tag: 'Akışkanlar & Basınç',
        title: 'Evangelista Torricelli Cıvalı Barometresi',
        image: 'assets/exhibits/museum-torricelli-barometer.jpg',
        metrics: ['760 mmHg · 1 atm', 'İlk Yapay Vakum', 'P = ρ · g · h'],
        story: '1643’te Galileo’nun öğrencisi Evangelista Torricelli, su tulumbalarının suyu neden 10,3 metreden yukarı çekemediğini araştırırken bir ucu kapalı cam boruyu cıvayla doldurup cıva dolu çanağa ters çevirdi. Cıva sütunu 76 santimetrede durdu; üstte kalan boşluk tarihteki ilk yapay vakum (Torricelli boşluğu), sütunu tutan kuvvet ise atmosfer basıncıydı.',
        howItWorks: [
          'Cıva dolu çanağın açık yüzeyine atmosferdeki hava sütununun ağırlığı basınç uygular.',
          'Bu dış basınç, ters çevrilmiş kapalı cam boru içindeki cıva sütununu deniz seviyesinde yaklaşık 760 mm yükseklikte dengeler.',
          'Hava basıncı değiştikçe veya yükseklere çıkıldıkça cıva yüksekliği h azalır; borunun en üstünde yalnızca ihmal edilebilir cıva buharı içeren vakum kalır.'
        ],
        principle: 'P₀ = ρ_Hg · g · h',
        principleNote: 'P₀: açık hava basıncı (101.325 Pa) · ρ_Hg: cıva yoğunluğu (13.600 kg/m³) · g: 9,81 m/s² · h: 0,76 m',
        specs: [
          ['Deney Yılı', '1643 · Floransa (Vincenzo Viviani ile birlikte)'],
          ['Standart Yükseklik', 'Deniz seviyesinde 760 mmHg = 101.325 Pa (1 atm)'],
          ['Neden Cıva?', 'Su kullanılsaydı borunun ~10,33 m uzunluğunda olması gerekirdi'],
          ['Bilimsel Miras', 'Meteoroloji, vakum teknolojisi ve havacılık altimetreleri']
        ],
        turkiyeConnection: 'Meteoroloji Genel Müdürlüğü’nün (MGM) Türkiye genelindeki istasyonları ve lise fizik laboratuvarlarındaki açık hava basıncı deneyleri, Torricelli’nin 1643’te kurduğu hidrostatik denge ilkesini temel alır.',
        didYouKnow: '“Doğa boşluktan nefret eder” (horror vacui) dogması 2000 yıl boyunca kabul gördü; Torricelli’nin cam borusunun tepesindeki birkaç santimetrelik boşluk bu inancı tek deneyle yıktı.',
        curriculum: '9. Sınıf · Basınç (Açık Hava Basıncı ve Torricelli Deneyi)',
        simCode: 'FİZ.9.3.4',
        simLabel: '9. Sınıf · Açık Hava Basıncı ve Barometre',
        quiz: {
          question: 'Torricelli deneyinde cıva yerine yoğunluğu çok daha küçük olan su kullanılsaydı, deniz seviyesinde borudaki sıvı yüksekliği nasıl değişirdi?',
          options: [
            'Yaklaşık 10,3 metreye kadar yükselirdi',
            '76 santimetreden daha aşağı inerdi',
            'Hiç değişmez, yine 76 santimetre kalırdı'
          ],
          correct: 0,
          explain: 'P₀ = ρ·g·h eşitliğinde basınç sabitken yoğunluk 13,6 kat küçüldüğü için sıvı yüksekliği 13,6 kat artarak ~10,33 metreye çıkar.'
        },
        speech: 'Evangelista Torricelli Cıvalı Barometresi. Bin altı yüz kırk üç yılında Torricelli, cıva dolu bir cam boruyu cıva çanağına ters çevirdiğinde sütunun yetmiş altı santimetrede dengede kaldığını gördü. Böylece hem havanın bir ağırlığı ve basıncı olduğunu kanıtladı hem de borunun tepesinde tarihteki ilk yapay vakumu oluşturdu.'
      },
      {
        era: '1666 · Cambridge',
        tag: 'Spektroskopi & Optik',
        title: 'Isaac Newton Optik Prizma Deneyi',
        image: 'assets/exhibits/museum-newton-prism.jpg',
        metrics: ['Experimentum Crucis', '400–700 nm Tayf', 'Beyaz Işık Bileşimi'],
        story: '1666’da karantina sırasında pencere kepenginde açtığı küçük delikten sızan güneş ışığını cam prizmadan geçiren Isaac Newton, duvarda uzayan gökkuşağı tayfını gördü. İkinci bir prizma ekleyerek kırmızı ışığın tekrar kırıldığında renk değiştirmediğini kanıtladı; böylece renklerin camdan değil, beyaz ışığın kendi bileşenlerinden geldiğini gösterdi.',
        howItWorks: [
          'Beyaz güneş ışığı, farklı dalga boylarına sahip tüm görünür renklerin birleşiminden oluşur.',
          'Camın kırılma indisi dalga boyuna bağlıdır (dispersiyon): kısa dalga boylu mor ışık kırmızıya göre daha büyük açıyla kırılır.',
          'İkinci bir ters prizma yerleştirildiğinde ayrılan renkler yeniden birleşerek tekrar saf beyaz ışığı oluşturur.'
        ],
        principle: 'n(λ) · sin(θ₂) = sin(θ₁)',
        principleNote: 'n(λ): dalga boyuna bağlı kırılma indisi · θ₁: gelme açısı · θ₂: kırılma açısı · λ: dalga boyu (nm)',
        specs: [
          ['Kritik Deney', 'Experimentum Crucis (çift prizmalı ayrıştırma ve birleştirme)'],
          ['Görünür Tayf', 'Kırmızı (~700 nm) → Mor (~400 nm)'],
          ['Kırılma Farkı', 'Taç camda n_mor ≈ 1,53 · n_kırmızı ≈ 1,51'],
          ['Bilimsel Sonuç', 'Modern spektroskopi ve yıldız tayf analizinin başlangıcı']
        ],
        turkiyeConnection: 'Erzurum’daki Doğu Anadolu Gözlemevi (DAG) ve TÜBİTAK Ulusal Gözlemevi’ndeki (TUG) tayfçekerler, Newton’un prizma deneyindeki dispersiyon ilkesiyle yıldızların kimyasal bileşimini ve uzaklığını ölçmektedir.',
        didYouKnow: 'Newton’un gökkuşağında özellikle 7 renk saymasının nedeni, optik tayfı müzikteki 7 notalık gam düzeniyle uyumlu görmesiydi.',
        curriculum: '10. Sınıf · Renkler ve Prizmalar · 11. Sınıf · Işığın Kırılması ve Dispersiyon',
        simCode: 'FİZ.11.3.8',
        simLabel: '11. Sınıf · Prizmada Beyaz Işığın Renklere Ayrılması',
        scientistId: 'newton',
        scientistLabel: 'Isaac Newton',

        quiz: {
          question: 'Cam prizmaya giren beyaz ışık demetinde mor ışığın kırmızı ışıktan daha fazla sapmasının nedeni nedir?',
          options: [
            'Mor ışığın dalga boyunun daha kısa ve camdaki kırılma indisinin daha büyük olması',
            'Kırmızı ışığın cam içinde tamamen soğurulması',
            'Mor ışığın boşlukta kırmızıdan daha hızlı ilerlemesi'
          ],
          correct: 0,
          explain: 'Normal dispersiyonda dalga boyu kısaldıkça ortamın kırılma indisi artar; bu nedenle mor ışık kırmızıya göre normale daha çok yaklaşır ve daha fazla sapar.'
        },
        speech: 'Isaac Newton Optik Prizma Deneyi. Bin altı yüz altmış altı yılında Newton, karanlık odaya giren ince bir güneş ışığını cam prizmadan geçirerek beyaz ışığın tek bir renk değil, kırmızıdan mora uzanan bir tayfın birleşimi olduğunu kanıtladı. İkinci prizmayla renklerin yeniden beyaz ışığa dönüştüğünü göstererek modern spektroskopinin yolunu açtı.'
      },
      {
        era: '1800 · Como',
        tag: 'Elektrik & Elektrokimya',
        title: 'Alessandro Volta Pili (Voltaik Sütun)',
        image: 'assets/exhibits/museum-volta-pile.jpg',
        metrics: ['İlk Sürekli Akım', 'Cu–Zn Elektrotlar', 'Volt (V) Birimi'],
        story: '1800 yılına kadar bilim insanları yalnızca sürtünme ve Leyden şişeleriyle anlık statik kıvılcımlar üretebiliyordu. Alessandro Volta, bakır ve çinko diskleri tuzlu suya batırılmış keçe katmanlarıyla üst üste dizerek tarihte ilk kez sürekli elektrik akımı sağlayan üreteci — Voltaik Sütun’u — icat etti ve elektrik çağını başlattı.',
        howItWorks: [
          'Her bir çinko–tuzlu keçe–bakır üçlüsü, kimyasal enerjiyi elektrik potansiyel farkına dönüştüren bir galvanik hücre oluşturur.',
          'Hücreler sütun boyunca seri bağlandığı için toplam elektromotor kuvveti (emk) disk çifti sayısıyla doğru orantılı olarak artar.',
          'Sütunun üst ve alt uçları iletken bir telle birleştirildiğinde devreden kesintisiz doğru akım (DC) akar.'
        ],
        principle: 'V_toplam = N · ε_hücre',
        principleNote: 'V_toplam: toplam potansiyel farkı (V) · N: seri hücre sayısı · ε_hücre: tek hücre emk’sı (~0,76–1,1 V)',
        specs: [
          ['İcat Tarihi', 'Mart 1800 · Royal Society’ye sunulan mektup'],
          ['Katman Dizilimi', 'Çinko (Zn) + Tuzlu su/asitli keçe + Bakır (Cu)'],
          ['Ölçü Birimi', 'Elektrik potansiyeli birimi Volt (V) Volta’nın adını taşır'],
          ['Bilimsel Etki', 'Elektroliz, elektromanyetizma ve modern bataryaların doğuşu']
        ],
        turkiyeConnection: 'Türkiye’nin yerli elektrikli araç batarya teknolojileri (Siro/Togg) ve lise elektrik devreleri laboratuvarlarındaki seri-paralel üreteç deneyleri, Volta’nın 1800’de keşfettiği elektrokimyasal hücre prensibine dayanır.',
        didYouKnow: 'Voltaik sütunun icadından yalnızca birkaç hafta sonra William Nicholson, bu pille suyu hidrojen ve oksijen gazlarına ayrıştırarak elektrolizi keşfetti.',
        curriculum: '10. Sınıf · Elektrik ve Manyetizma (Üreteçler ve Potansiyel Farkı)',
        simCode: 'FİZ.10.3.5',
        simLabel: '10. Sınıf · Üreteçleri Seri ve Paralel Bağlama',
        quiz: {
          question: 'Volta pilinde bakır-çinko hücrelerinin üst üste seri şekilde dizilmesinin temel amacı nedir?',
          options: [
            'Her hücrenin gerilimini toplayarak toplam potansiyel farkını artırmak',
            'Elektriği alternatif akıma (AC) çevirmek',
            'Devredeki direnci sıfıra indirmek'
          ],
          correct: 0,
          explain: 'Seri bağlı özdeş üreteçlerde toplam elektromotor kuvveti tek bir hücrenin gerilimi ile hücre sayısının çarpımına (N·ε) eşittir.'
        },
        speech: 'Alessandro Volta Pili. Bin sekiz yüz yılında Volta, bakır ve çinko diskleri tuzlu suya batırılmış keçelerle üst üste dizerek tarihte ilk kez kesintisiz elektrik akımı üreten pili geliştirdi. Bu buluş sayesinde elektrik yalnızca anlık kıvılcımlar olmaktan çıktı ve elektromanyetizma ile modern teknolojinin önü açıldı.'
      },
      {
        era: '1801 · Londra',
        tag: 'Dalga Optiği',
        title: 'Thomas Young Çift Yarık Girişim Düzeneği',
        image: 'assets/exhibits/museum-young-double-slit.jpg',
        metrics: ['Işığın Dalga Doğası', 'Δx = λ · L / d', 'Yapıcı & Yıkıcı Girişim'],
        story: 'Yüz yıl boyunca Newton’un ışığı yalnızca parçacık olarak gören modeli tartışmasız kabul edilmişti. 1801’de Thomas Young, ince bir güneş ışığı demetini iki dar yarıktan geçirip perdeye düşürdüğünde iki parlak çizgi yerine ardışık aydınlık ve karanlık girişim saçakları elde etti; bu sonuç ışığın dalga doğasının en çarpıcı kanıtı oldu.',
        howItWorks: [
          'Tek bir iğne deliğinden gelen eş fazlı ışık, aralarında d mesafesi bulunan iki paralel yarıktan geçerek iki eş kaynak gibi davranır.',
          'Yarıklardan çıkan ışık dalgaları perde üzerinde yol farkı tam dalga boyu (n·λ) olduğunda birbirini güçlendirip aydınlık saçak oluşturur.',
          'Yol farkı yarım dalga boyunun tek katı ((n − ½)·λ) olduğunda dalgalar birbirini söndürür ve karanlık saçaklar ortaya çıkar.'
        ],
        principle: 'Δx = (λ · L) / d',
        principleNote: 'Δx: saçak aralığı (m) · λ: ışığın dalga boyu (m) · L: yarık-perde uzaklığı (m) · d: yarıklar arası mesafe (m)',
        specs: [
          ['Deney Yılı', '1801 · Royal Society Bakerian Konferansı'],
          ['Gözlenen Desen', 'Merkezi aydınlık saçak etrafında simetrik aydınlık/karanlık bantlar'],
          ['Ölçülen Nicelik', 'Görünür ışığın dalga boyunun ilk kez doğrudan ölçümü (~400–700 nm)'],
          ['Kuantum Uzantısı', '20. yüzyılda tek elektronlarla yinelenerek dalga-parçacık ikiliğini gösterdi']
        ],
        turkiyeConnection: 'Türkiye’deki üniversite optik laboratuvarlarında ve 12. sınıf dalga mekaniği derslerinde lazerle yapılan çift yarık deneyleri, Young’ın 1801 düzeneğinin doğrudan devamıdır.',
        didYouKnow: 'Richard Feynman, çift yarık deneyinin kuantum mekaniğinin “tek ve gerçek gizemini” içinde barındırdığını söylemiştir.',
        curriculum: '12. Sınıf · Dalga Mekaniği (Işıkta Girişim ve Çift Yarık Deneyi)',
        simCode: 'FİZ.12.3.3',
        simLabel: '12. Sınıf · Işıkta Girişim ve Çift Yarık Deneyi',
        quiz: {
          question: 'Young’ın çift yarık deneyinde perdedeki saçak aralığını (Δx) büyütmek için aşağıdakilerden hangisi yapılmalıdır?',
          options: [
            'Daha kısa dalga boylu (mor) ışık kullanmak',
            'Yarıklar arası mesafeyi (d) azaltmak veya perdeyi yarıklardan uzaklaştırmak (L’yi artırmak)',
            'Yarık düzlemini perdeye yaklaştırmak'
          ],
          correct: 1,
          explain: 'Δx = λ·L / d bağıntısına göre saçak aralığı L ve λ ile doğru, yarıklar arası d uzaklığı ile ters orantılıdır.'
        },
        speech: 'Thomas Young Çift Yarık Girişim Düzeneği. Bin sekiz yüz bir yılında Young, tek bir kaynaktan gelen ışığı iki dar yarıktan geçirdiğinde perdede iki çizgi yerine ardışık aydınlık ve karanlık bantlar oluştuğunu gösterdi. Bu girişim deseni, ışığın dalga özelliği taşıdığını kanıtladı ve dalga boyunun ölçülmesini sağladı.'
      },
      {
        era: '1831 · Londra',
        tag: 'Elektromanyetizma',
        title: 'Michael Faraday İndüksiyon Demir Halkası',
        image: 'assets/exhibits/museum-faraday-ring.jpg',
        metrics: ['29 Ağustos 1831', 'İlk Transformatör', 'ε = −N · dΦ/dt'],
        story: '29 Ağustos 1831’de Michael Faraday, yumuşak demir bir halkanın iki yanına pamuk yalıtımlı iki ayrı bakır bobin sardı. Birinci bobini pile bağlayıp kestiği an, hiçbir elektriksel teması olmayan ikinci bobindeki galvanometre ibresi sapma gösterdi. Bu sade halka, hem elektromanyetik indüksiyonu hem de modern elektrik şebekelerinin kalbi olan transformatörü doğurdu.',
        howItWorks: [
          'Birinci (primer) bobinden akım geçtiğinde demir halka içinde güçlü bir manyetik akı oluşur.',
          'Akım sabitken ikinci bobinde gerilim oluşmaz; ancak devre açılıp kapandığında manyetik akı hızla değişir.',
          'Değişen manyetik akı, ikinci (sekonder) bobinde Faraday Yasası gereği bir elektromotor kuvveti (emk) ve anlık akım indükler.'
        ],
        principle: 'ε = −N · (dΦ_B / dt)',
        principleNote: 'ε: indüklenen emk (V) · N: sarım sayısı · Φ_B: manyetik akı (Wb) · t: zaman (s)',
        specs: [
          ['Halka Malzemesi', '15 cm çaplı yumuşak dövme demir halka'],
          ['Sargılar', 'Pamuk ipliği ve balmumu yalıtımlı çift bakır bobin'],
          ['Keşif Tarihi', '29 Ağustos 1831 · Royal Institution, Londra'],
          ['Teknolojik Miras', 'Elektrik jeneratörleri, transformatörler ve kablosuz şarj']
        ],
        turkiyeConnection: 'Türkiye’nin elektrik iletim şebekesindeki yüksek gerilim transformatörleri ve hidroelektrik/rüzgâr santrallerindeki tüm jeneratörler, Faraday’ın 1831’de demir halka üzerinde keşfettiği indüksiyon yasasıyla çalışır.',
        didYouKnow: 'Bir politikacının “Bu buluş ne işe yarayacak?” sorusuna Faraday’ın “Bir gün mutlaka bunun üzerinden vergi alacaksınız” yanıtını verdiği anlatılır.',
        curriculum: '11. Sınıf · Elektromanyetik İndüksiyon, Özindüksiyon ve Transformatörler',
        simCode: 'FİZ.11.2.11-ozinduksiyon',
        simLabel: '11. Sınıf · Özindüksiyon Akımı ve Bobin',
        scientistId: 'faraday',
        scientistLabel: 'Michael Faraday',

        quiz: {
          question: 'Faraday’ın demir halka deneyinde ikinci bobindeki galvanometre ibresi hangi anda sapar?',
          options: [
            'Birinci bobindeki akım sabit kaldığı sürece sürekli olarak',
            'Yalnızca birinci bobindeki akım değişirken (devre açılıp kapanırken)',
            'Demir halka tamamen çıkarılıp pil söküldüğünde'
          ],
          correct: 1,
          explain: 'Faraday Yasası’na göre indüksiyon emk’sı manyetik akının büyüklüğüne değil, zamana göre değişim hızına (dΦ/dt) bağlıdır.'
        },
        speech: 'Michael Faraday İndüksiyon Demir Halkası. Yirmi dokuz Ağustos bin sekiz yüz otuz birde Faraday, demir bir halkanın iki yanına sardığı yalıtılmış bobinlerden birine akım verip kestiğinde, diğer bobinde anlık elektrik akımı oluştuğunu gözlemledi. Bu keşif, günümüz elektrik santrallerinin ve transformatörlerinin temelini oluşturdu.'
      },
      {
        era: '1851 · Paris',
        tag: 'Dönme Mekaniği',
        title: 'Léon Foucault Sarkacı',
        image: 'assets/exhibits/museum-foucault-pendulum.jpg',
        metrics: ['67 m Çelik Halat', '28 kg Pirinç Küre', 'Ω = ω_Dünya · sin φ'],
        story: '1851’de Léon Foucault, Paris Panthéon’un 67 metrelik kubbesinden 28 kilogramlık pirinç bir küre sarkıttı. İp yanarak sarkaç serbest bırakıldığında küre her salınımda kum çemberinde hafifçe kayan izler bıraktı ve çevredeki ahşap çubukları sırayla devirdi; böylece gökyüzüne bile bakmadan Dünya’nın kendi ekseni etrafında döndüğünü kanıtladı.',
        howItWorks: [
          'Sarkacın salınım düzlemi, dışarıdan yatay bir tork etkimediği sürece eylemsizlik gereği uzayda sabit kalır.',
          'Altındaki zemin Dünya ile birlikte döndüğü için gözlemciye göre sarkacın salınım düzlemi saat yönünde (Kuzey Yarımküre’de) yavaşça dönüyormuş gibi görünür.',
          'Dönme hızı enleme bağlıdır: Kutuplarda 24 saatte tam tur atarken Ekvator’da hiç dönmez; İstanbul (41° K) enleminde tam tur yaklaşık 36,5 saat sürer.'
        ],
        principle: 'T = 2π · √(L / g)  |  Ω = ω_E · sin(φ)',
        principleNote: 'T: salınım periyodu (s) · L: ip uzunluğu (m) · Ω: düzlem dönme hızı · φ: coğrafi enlem açısı',
        specs: [
          ['Panthéon Düzeneği', '67 m halat uzunluğu · 28 kg pirinç küre · T ≈ 16,4 s'],
          ['Enlem Bağımlılığı', 'Paris (48,8° K): ~31,8 saat · İstanbul (41° K): ~36,5 saat'],
          ['Fiziksel Temel', 'Eylemsizlik ilkesi ve Coriolis (dönen referans) etkisi'],
          ['Bilimsel Miras', 'Dünya’nın dönüşünün doğrudan ve görsel ilk mekanik kanıtı']
        ],
        turkiyeConnection: 'İstanbul’daki bilim merkezleri, ODTÜ Fizik Bölümü ve Türkiye’nin çeşitli üniversite kampüslerinde sergilenen Foucault sarkaçları, öğrencilere hem basit harmonik hareketi hem de Dünya’nın eksen dönüşünü canlı gözlemleme imkânı sunar.',
        didYouKnow: 'Foucault, Panthéon’daki gösterim için halka gönderdiği davetiyede yalnızca tek bir cümle yazmıştı: “Dünya’nın döndüğünü görmeye davetlisiniz.”',
        curriculum: '10. Sınıf · Basit Sarkaç · 12. Sınıf · Çembersel Hareket ve Basit Harmonik Hareket',
        simCode: 'FİZ.12.2.2-bhh',
        simLabel: '12. Sınıf · Basit Harmonik Hareket: Yaylı ve Basit Sarkaç',
        quiz: {
          question: 'Bir Foucault sarkacı Kuzey Kutbu’ndan (90° K) Ekvator’a (0°) götürülürse, salınım düzleminin yere göre dönme hızı nasıl değişir?',
          options: [
            'Giderek artar ve Ekvator’da en büyük değerine ulaşır',
            'Azalır ve tam Ekvator’da sıfır olur (salınım düzlemi dönmez)',
            'Enlemden bağımsızdır, her yerde 24 saatte bir tam tur atar'
          ],
          correct: 1,
          explain: 'Dönme açısal hızı Ω = ω_Dünya · sin(φ) olduğundan sin(0°) = 0’dır; yani Ekvator’da salınım düzlemi yere göre dönmez.'
        },
        speech: 'Léon Foucault Sarkacı. Bin sekiz yüz elli bir yılında Paris Panthéon’un altmış yedi metrelik kubbesinden asılan yirmi sekiz kilogramlık pirinç sarkaç, salınım düzlemini uzayda sabit tutarken altındaki zemin Dünya ile birlikte döndü. Böylece gökyüzüne bakmaya gerek kalmadan Dünya’nın kendi ekseni etrafında döndüğü gözle görülür biçimde kanıtlandı.'
      },
      {
        era: '1898 · Paris',
        tag: 'Nükleer Fizik',
        title: 'Marie Curie Radyoaktivite Elektrometresi',
        image: 'assets/exhibits/museum-curie-electrometer.jpg',
        metrics: ['Polonyum & Radyum', 'Piezoelektrik Kuvars', '2 Nobel Ödülü'],
        story: '1898’de Marie ve Pierre Curie, uranyum filizindeki (pitchblende) gizemli ışımayı ölçmek için Pierre’in keşfettiği piezoelektrik kuvars kristalli hassas elektrometre düzeneğini kullandı. Işımanın kimyasal bağlara değil doğrudan atom çekirdeğine ait bir özellik olduğunu kanıtlayan Marie Curie, bu olguya “radyoaktivite” adını verdi ve polonyum ile radyumu keşfetti.',
        howItWorks: [
          'İyonizasyon odasındaki radyoaktif numune, iki metal plaka arasındaki havayı iyonlaştırarak çok zayıf bir elektrik akımı (pikoamper düzeyinde) oluşturur.',
          'Bu zayıf akım, piezoelektrik kuvars kristaline asılan bilinen ağırlıkların ürettiği karşı yükle hassas biçimde dengelenir.',
          'Aynalı kadran sıfır konumunda tutulduğunda, kronometre ile ölçülen denge süresi numunenin radyoaktivite şiddetini doğrudan verir.'
        ],
        principle: 'N(t) = N₀ · e^(−λt)  |  A = λ · N',
        principleNote: 'N(t): kalan çekirdek sayısı · N₀: başlangıç sayısı · λ: bozunma sabiti (s⁻¹) · A: aktivite (Bq)',
        specs: [
          ['Ölçüm Yöntemi', 'İyonizasyon akımının piezoelektrik kuvars yüküyle sıfırlanması'],
          ['Keşfedilen Elementler', 'Polonyum (Po, Z=84) ve Radyum (Ra, Z=88) · 1898'],
          ['Aktivite Birimi', 'Tarihsel birim Curie (Ci) · Modern SI birimi Becquerel (Bq)'],
          ['Bilimsel Miras', 'Atom çekirdeğinin bölünebilirliğinin ve nükleer tıbbın temeli']
        ],
        turkiyeConnection: 'TENMAK (Türkiye Enerji, Nükleer ve Maden Araştırma Kurumu) radyasyon ölçüm laboratuvarları ve üniversite hastanelerindeki nükleer tıp birimleri, Curie’nin ortaya koyduğu radyoaktif bozunma ve iyonizasyon ilkeleriyle çalışır.',
        didYouKnow: 'Marie Curie, hem Fizik (1903) hem de Kimya (1911) dallarında iki farklı bilim alanında Nobel Ödülü kazanan tarihteki tek bilim insanıdır.',
        curriculum: '12. Sınıf · Atom Fiziğine Giriş ve Radyoaktivite (Bozunma ve Yarı Ömür)',
        simCode: 'FİZ.12.4.8-radyoaktivite',
        simLabel: '12. Sınıf · Radyoaktif Bozunma ve Yarı Ömür',
        scientistId: 'marie-curie',
        scientistLabel: 'Marie Curie',

        quiz: {
          question: 'Marie Curie’nin elektrometre deneyleri radyoaktivite hakkında hangi devrimci gerçeği ortaya çıkardı?',
          options: [
            'Radyoaktivite bileşiğin sıcaklığına ve kimyasal tepkimesine bağlı değildir; doğrudan atomun kendi özelliğidir',
            'Yalnızca güneş ışığı altında kalan metallerde oluşur',
            'Elektrik akımı uygulandığında tamamen durdurulabilir'
          ],
          correct: 0,
          explain: 'Curie, ışıma şiddetinin yalnızca örnekteki radyoaktif element miktarıyla orantılı olduğunu ve kimyasal/fiziksel koşullardan etkilenmediğini göstererek olgunun atom içi kaynaklı olduğunu kanıtladı.'
        },
        speech: 'Marie Curie Radyoaktivite Elektrometresi. Bin sekiz yüz doksan sekizde Marie ve Pierre Curie, radyoaktif numunelerin havayı iyonlaştırarak ürettiği çok zayıf akımı piezoelektrik kuvars kristaliyle dengeleyip hassas biçimde ölçtü. Bu deneyler radyoaktivitenin atomun kendi iç özelliği olduğunu kanıtladı ve polonyum ile radyumun keşfini sağladı.'
      }
    ]
  },

  acoustics: {
    id: 'acoustics',
    wing: 'Bilim Lisesi · Dalga ve Ses Kanadı',
    title: 'Akustik ve Ses Fiziği Sergisi',
    subtitle: 'Mimari rezonatörlerden yankısız laboratuvarlara ve aktif gürültü engellemeye uzanan ses dalgaları bilimi.',
    accent: '#F59E0B',
    roomTint: 0x16120c,
    exhibits: [
      {
        era: '1557 · İstanbul',
        tag: 'Mimari Akustik',
        title: 'Süleymaniye Camii Akustik Küpleri (Rezonatörler)',
        image: 'assets/exhibits/suleymaniye-acoustics.jpg',
        metrics: ['Helmholtz Rezonansı', 'Mimar Sinan', 'Çift Cidarlı Kubbe'],
        story: 'Mimar Sinan, Süleymaniye Camii’nin kubbe ve pandantiflerine ağızları iç mekana bakan içi boş pişmiş toprak küpler yerleştirerek istenmeyen yankıları sönümledi ve insan sesinin tüm hacme berrak biçimde yayılmasını sağladı. Bu düzenek, yüzyıllar sonra Hermann von Helmholtz’un tanımladığı akustik rezonatör ilkesinin anıtsal bir uygulamasıdır.',
        howItWorks: [
          'Küpün dar boynundaki hava sütunu ile iç haznedeki hava hacmi birlikte bir kütle-yay (Helmholtz rezonatörü) sistemi oluşturur.',
          'Belirli düşük ve orta frekanslardaki ses dalgaları küp ağzına ulaştığında içerideki havayı rezonansa sokar.',
          'Sürtünme ve sönümleme yoluyla aşırı yankı enerjisi ısıya dönüştürülerek konuşma anlaşılırlığı yükseltilir.'
        ],
        principle: 'f₀ = (v / 2π) · √(A / (V · L))',
        principleNote: 'f₀: rezonans frekansı (Hz) · v: ses hızı (m/s) · A: boyun kesit alanı (m²) · V: iç hacim (m³) · L: etkin boyun uzunluğu (m)',
        specs: [
          ['Yapım Yılı', '1557 (Mimar Sinan · İstanbul)'],
          ['Malzeme', 'Pişmiş toprak (kilden üretilmiş içi boş küpler)'],
          ['Akustik İşlev', 'Seçici yankı sönümleme ve konuşma berraklığı'],
          ['Sınıf Bağlantısı', 'MEB TYMM · 10. Sınıf Ses Dalgaları ve Rezonans']
        ],
        turkiyeConnection: 'İstanbul’daki Süleymaniye ve Selimiye camilerinde yer alan akustik küpler, günümüz modern konser salonlarında kullanılan rezonans panellerinin dünyadaki en erken ve başarılı mimari öncülerindendir.',
        didYouKnow: 'Caminin akustiğini bozmamak için açılışından önce Mimar Sinan’ın kubbe altında nargile fokurdatarak yankı süresini dinlediğine dair ünlü bir rivayet anlatılır; küpler farklı boyutlarda seçilerek birden fazla frekans bandı dengelenmiştir.',
        curriculum: '10. Sınıf · Dalgalar · Ses ve Rezonans',
        scientistId: 'mimar-sinan',
        scientistLabel: 'Mimar Sinan',
        simCode: 'FİZ.10.4.6-ses',
        simLabel: '10. Sınıf · Ses Dalgaları ve Rezonans',
        quiz: {
          question: 'Süleymaniye Camii kubbesindeki akustik küplerin temel fiziksel görevi nedir?',
          options: [
            'Belirli frekanslarda rezonansa girerek aşırı yankıyı sönümlemek ve sesin anlaşılırlığını artırmak',
            'Ses dalgalarını elektromanyetik dalgalara dönüştürüp dışarıya iletmek',
            'Cami içindeki hava sıcaklığını sabit tutmak'
          ],
          correct: 0,
          explain: 'İçi boş küpler birer Helmholtz rezonatörü gibi davranarak istenmeyen yankı frekanslarını emer ve konuşma sesinin mekanda berrak biçimde dağılmasını sağlar.'
        },
        speech: 'Süleymaniye Camii Akustik Küpleri. Mimar Sinan, bin beş yüz elli yedide tamamladığı Süleymaniye’nin kubbesine ağızları içeri bakan içi boş toprak küpler yerleştirdi. Bu küpler Helmholtz rezonatörü gibi çalışarak aşırı yankıyı sönümledi ve konuşma sesinin dev hacimde berrakça duyulmasını sağladı.'
      },
      {
        era: 'Modern · Akustik Lab',
        tag: 'Ses Yutulması',
        title: 'Yankısız Oda (Anekoik Akustik Laboratuvarı)',
        image: 'assets/exhibits/anechoic-chamber.jpg',
        metrics: ['%99,99 Ses Emilimi', 'Kamalı Fiberglas', 'Arka Plan < 0 dBA'],
        story: 'Yankısız (anekoik) odalar, duvarları, tavanı ve tabanı ses dalgalarını neredeyse hiç yansıtmayan uzun fiberglas veya sünger kamalarla kaplanmış özel laboratuvarlardır. Bu ortamda yalnızca ses kaynağından doğrudan gelen dalga ölçülebildiği için mikrofon, hoparlör ve uçak parçalarının gerçek akustik karakteristiği belirlenir.',
        howItWorks: [
          'Gelen ses dalgası derin kama yüzeyleri arasında çoklu yansımalara uğrayarak her sekmede enerjisini kaybeder.',
          'Gözenekli yalıtım malzemesi içindeki hava sürtünmesi, akustik enerjiyi doğrudan ısıya dönüştürür.',
          'Dış titreşimlerden yaylarla ayrılmış kabuk yapısı, çevresel gürültünün içeri sızmasını engeller.'
        ],
        principle: 'L = 10 · log₁₀(I / I₀)',
        principleNote: 'L: ses düzeyi (dB) · I: ses şiddeti (W/m²) · I₀: işitme eşiği (10⁻¹² W/m²)',
        specs: [
          ['Yansıma Bastırma', 'Çalışma bandında ≥ %99 ses enerjisi emilimi'],
          ['Zemin Yapısı', 'Gerilmiş çelik tel ızgara (altında da kamalar bulunur)'],
          ['Kullanım Alanı', 'Hoparlör, kulaklık, otomotiv ve uzay araçları testi'],
          ['Sınıf Bağlantısı', 'MEB TYMM · 10. Sınıf Ses Şiddeti ve Yayılma']
        ],
        turkiyeConnection: 'Türkiye’de savunma sanayii, beyaz eşya ve otomotiv Ar-Ge merkezleri ile üniversitelerde ürün gürültüsünü düşürmek için tam ve yarı yankısız akustik test odaları aktif olarak kullanılmaktadır.',
        didYouKnow: 'Tam yankısız bir odada dış sesler neredeyse tamamen sıfırlandığı için birkaç dakika sessiz kalındığında kendi kalp atışınızı ve damarlardaki kan akışının hafif uğultusunu duyabilirsiniz.',
        curriculum: '10. Sınıf · Dalgalar · Ses ve Ortam',
        simCode: 'FİZ.10.4.4-ortam',
        simLabel: '10. Sınıf · Ses ve Işık Farklı Ortamlarda',
        quiz: {
          question: 'Yankısız odalarda duvar yüzeylerinin düz yerine derin kamalı yapılmasının temel nedeni nedir?',
          options: [
            'Ses dalgasını kama boşluklarında defalarca yansıtarak enerjisini soğurmak',
            'Odanın iç hacmini küçülterek sesi hızlandırmak',
            'Ses dalgalarını tek noktada odaklayıp yankıyı güçlendirmek'
          ],
          correct: 0,
          explain: 'Kamalı geometri ses dalgasının geri yansımasını engelleyip yüzeyler arasında hapsolmasını sağlar; böylece akustik enerji gözenekli malzemede ısıya dönüşür.'
        },
        speech: 'Yankısız Oda. Duvarları, tavanı ve tabanı ses yutucu derin kamalarla kaplı olan yankısız odalar, gelen ses enerjisinin yüzde doksan dokuzundan fazlasını soğurur. Bu sayede mikrofon, hoparlör ve mühendislik ekipmanlarının yansımadan arındırılmış gerçek ses özellikleri ölçülebilir.'
      },
      {
        era: '1936–Günümüz',
        tag: 'Dalga Girişimi',
        title: 'Aktif Gürültü Engelleme (Yıkıcı Girişim)',
        image: 'assets/exhibits/active-noise-cancel.jpg',
        metrics: ['180° Faz Farkı', 'Yıkıcı Girişim', 'Gerçek Zamanlı DSP'],
        story: 'Pasif yalıtım düşük frekanslı motor ve uğultu seslerini tek başına bastırmakta zorlanır. Aktif gürültü engelleme (ANC) sistemleri ise dış gürültüyü mikrofonla anlık algılayıp tam 180 derece zıt fazda bir karşı-ses dalgası üreterek iki dalgayı kulak önünde yıkıcı girişimle söndürür.',
        howItWorks: [
          'Dış mikrofonlar ortamdaki tekrarlı düşük frekanslı gürültü dalgasını sürekli örnekler.',
          'Sinyal işlemcisi (DSP) bu dalganın aynı genlikte ancak ters fazlı (180° kaydırılmış) kopyasını hesaplar.',
          'Hoparlörden verilen karşı-dalga ile gürültü üst üste bindiğinde tepe ile çukur birbirini sıfırlar.'
        ],
        principle: 'y₁ + y₂ = A·sin(ωt) + A·sin(ωt + π) = 0',
        principleNote: 'y₁: ortam gürültüsü · y₂: ters fazlı karşı-dalga · A: genlik · π: 180° faz farkı',
        specs: [
          ['Temel İlke', 'Dalgaların süperpozisyonu ve yıkıcı girişim'],
          ['En Etkili Bant', 'Düşük frekanslı düzenli uğultular (≈ 50–500 Hz)'],
          ['Tepki Süresi', 'Mikrosaniye mertebesinde gerçek zamanlı işlem'],
          ['Sınıf Bağlantısı', 'MEB TYMM · 10. Sınıf Dalga Girişimi']
        ],
        turkiyeConnection: 'Havacılık, raylı sistemler ve modern kulaklık teknolojilerinde aktif gürültü engelleme algoritmaları Türkiye’deki elektrik-elektronik ve sinyal işleme araştırmalarında yaygın biçimde geliştirilmektedir.',
        didYouKnow: 'Aktif gürültü engelleme fikrinin ilk patenti 1936’da Paul Lueg tarafından alındı; ancak yeterli hızda mikroişlemciler üretilene kadar uçak pilotları ve günlük kulaklıklar için onlarca yıl beklenmesi gerekti.',
        curriculum: '10. Sınıf · Dalgalar · Girişim',
        simCode: 'FİZ.10.4.4-girisim',
        simLabel: '10. Sınıf · Dalga Girişimi Deneyi',
        quiz: {
          question: 'Aktif gürültü engelleme sisteminde ortam gürültüsünü söndürmek için üretilen karşı-sesin özelliği nasıl olmalıdır?',
          options: [
            'Gürültüyle aynı frekans ve genlikte, ancak 180° ters fazda olmalıdır',
            'Gürültüden çok daha yüksek frekanslı ve iki kat genlikte olmalıdır',
            'Gürültüyle aynı fazda ve yarı genlikte olmalıdır'
          ],
          correct: 0,
          explain: 'İki dalganın birbirini yıkıcı girişimle sönümlemesi için frekans ve genliklerinin eşit, fazlarının ise birbirine tam ters (180° / π radyan farklı) olması gerekir.'
        },
        speech: 'Aktif Gürültü Engelleme. Bu teknoloji dış ortam gürültüsünü mikrofonla anlık algılar ve aynı frekans ile genlikte, ancak yüz seksen derece ters fazda bir karşı ses üretir. İki dalga üst üste bindiğinde tepe ile çukur birbirini yıkıcı girişimle söndürerek sessizlik sağlar.'
      },
      {
        era: '1787 · Duran Dalgalar',
        tag: 'Akustik Rezonans',
        title: 'Chladni Titreşim Plakaları ve 2B Duran Dalga Modları',
        image: 'assets/exhibits/acoustics-chladni-plates.jpg',
        metrics: ['2B Duran Dalga', 'Düğüm Çizgileri', 'Fârâbî & Harmonikler'],
        story: 'Ses titreşimleri yalnızca tellerde değil, iki boyutlu levhalar üzerinde de geometrik desenler örer. 1787’de Ernst Chladni, ince metal plakayı keman yayıyla titreştirip üzerine ince kum serptiğinde, titreşmeyen düğüm çizgilerinde göz alıcı simetrik yıldız ve çiçek şekillerinin belirdiğini gösterdi.',
        howItWorks: [
          'Merkezinden elektromanyetik sürücüyle sabit f frekansında titreştirilen ince pirinç plakada iki boyutlu duran dalgalar (özmodlar) oluşur.',
          'Maksimum genlikle titreyen karın bölgelerindeki kum taneleri zıplayarak uzaklaşır ve hareketin sıfır olduğu düğüm çizgilerine yığılır.',
          'Frekans her rezonans değerine (f_mn) getirildiğinde plaka üzerindeki kum aniden yeniden düzenlenerek daha karmaşık ve simetrik bir geometrik desene geçer.'
        ],
        principle: 'f_mn ∝ (m + 2n)²   (kare plaka için)',
        principleNote: 'm ve n: plakanın iki dik eksendeki düğüm çizgisi sayıları · yüksek modlar daha ince geometrik desen üretir',
        specs: [
          ['Gözlenen Fizik', 'İki boyutlu elastik yüzeyde duran dalga özmodları'],
          ['Sürücü Kaynak', 'Ayarlanabilir frekanslı elektromanyetik titreşim jeneratörü'],
          ['Mühendislik Kullanımı', 'Gitar/keman gövde tasarımı, uçak kanadı ve hoparlör testi'],
          ['Görsel İz', 'Kuvars kumunun sıfır genlikli düğüm hatlarında toplanması']
        ],
        turkiyeConnection: 'Türk-İslam bilim tarihinde sesin matematiksel harmoniklerini ve titreşim fiziğini deneysel olarak inceleyen Fârâbî’nin (Kitâbu’l-Mûsîka’l-Kebîr) kuramsal temeli, bugün müzik enstrümanı ve akustik yapı tasarımında Chladni analiziyle buluşuyor.',
        didYouKnow: 'Keman ve gitar yapımcıları, en kaliteli tınıyı yakalamak için ahşap ses tablalarını tıpkı bir Chladni plakası gibi titreştirip düğüm desenlerinin simetrisini kontrol ederler.',
        curriculum: '10. Sınıf · Dalgalar (Duran Dalgalar, Harmonikler ve Rezonans)',
        scientistId: 'farabi',
        scientistLabel: 'Fârâbî',
        simCode: 'FİZ.10.4.6-zengin',
        simLabel: '10. Sınıf · Gerilmiş Telde Frekans ve Harmonikler',
        quiz: {
          question: 'Chladni plakası rezonans frekansında titreşirken serpilen beyaz kum taneleri neden belirli simetrik çizgiler boyunca toplanır?',
          options: [
            'Plakanın hiç titreşmeyen düğüm çizgilerinde genlik sıfır olduğu için kum orada hareketsiz kalır',
            'Manyetik alan kum tanelerini plakanın köşelerine çeker',
            'Kum taneleri yalnızca en yüksek sıcaklıkta olan yerlere yapışır'
          ],
          correct: 0,
          explain: 'Karın noktalarında şiddetle zıplayan kum taneleri, titreşim genliğinin sıfır olduğu düğüm çizgilerine savrulup birikerek 2B duran dalga modunu görünür kılar.'
        },
        speech: 'Chladni Titreşim Plakaları. İnce bir pirinç plaka belirli rezonans frekanslarında titreştirildiğinde yüzeyinde iki boyutlu duran dalgalar oluşur. Üzerine serpilen beyaz kum taneleri şiddetle titreyen karın bölgelerinden uzaklaşır ve hareketsiz kalan düğüm çizgilerinde toplanarak göz alıcı simetrik desenler oluşturur.'
      },
      {
        era: 'Ultrasonik · 40 kHz',
        tag: 'Akustik Radyasyon',
        title: 'Ultrasonik Akustik Levitasyon: Ses Dalgalarıyla Havada Asılı Damlacıklar',
        image: 'assets/exhibits/acoustics-levitation.jpg',
        metrics: ['40 kHz Ultrason', 'λ ≈ 8,5 mm', 'Temassız Tutma'],
        story: 'Ses yalnızca kulak zarımızı titreten zayıf bir dalga değildir; yeterli şiddette odaklandığında yerçekimini yenebilecek kadar gerçek bir akustik radyasyon basıncı uygular. Karşılıklı iki ultrasonik verici arasında oluşan duran ses dalgasının düğüm noktalarında minik su damlacıkları hiçbir şeye değmeden havada asılı kalabilir.',
        howItWorks: [
          'Alt ve üst çanaklardaki 40 kHz piezoelektrik vericiler insan kulağının duyamadığı boyuna ses dalgalarını zıt yönlerde yayar.',
          'İki dalganın üst üste binmesiyle yaklaşık yarım dalga boyu (λ/2 ≈ 4,3 mm) aralıklarla sabit basınç düğümleri ve karınları oluşur.',
          'Basınç karınlarından düğümlere doğru iten net akustik radyasyon kuvveti, hafif su damlacığının m·g ağırlığını tam dengeleyerek temassız askıya alma sağlar.'
        ],
        principle: 'λ = v_ses / f ≈ 343 / 40.000 ≈ 8,58 mm',
        principleNote: 'λ: ultrason dalga boyu · damlacıklar her λ/2 ≈ 4,3 mm’de bir oluşan basınç düğümünde dengede durur',
        specs: [
          ['Çalışma Frekansı', '≈ 40 kHz (insan işitme sınırı olan 20 kHz’in üstünde)'],
          ['Düğüm Aralığı', 'Yarım dalga boyu λ/2 ≈ 4,3 mm'],
          ['Sürücü Eleman', 'İkiz karşıt piezoelektrik ultrasonik transdüser dizisi'],
          ['Uygulama Alanı', 'Temassız ilaç/kimya damlacık deneyleri ve malzeme bilimi']
        ],
        turkiyeConnection: 'Türkiye’deki üniversite ve sağlık teknolojisi araştırma grupları, ilaç kristalizasyonu ve mikro-akışkan analizlerinde kontaminasyonu sıfırlamak için ultrasonik levitasyon düzenekleri geliştiriyor.',
        didYouKnow: 'Akustik levitasyon manyetik levitasyonun aksine nesnenin iletken veya mıknatıslı olmasını gerektirmez; su damlasından küçük köpük tanesine ve böceğe kadar neredeyse her hafif maddeyi havada tutabilir.',
        curriculum: '10. Sınıf · Dalgalar (Enine ve Boyuna Dalgalar, Ultrason ve Duran Dalgalar)',
        simCode: 'FİZ.10.4.2',
        simLabel: '10. Sınıf · Enine ve Boyuna Dalgalar',
        quiz: {
          question: '20 °C havada 40 kHz frekansında çalışan bir akustik levitatörde (v_ses ≈ 343 m/s) iki ardışık su damlacığının asılı durduğu düğümler arası mesafe yaklaşık kaç mm’dir?',
          options: [
            'Yaklaşık 4,3 mm (λ / 2)',
            'Yaklaşık 85 cm (100 · λ)',
            'Yaklaşık 0,04 mm (λ / 200)'
          ],
          correct: 0,
          explain: 'λ = 343 / 40.000 ≈ 8,58 mm olur. Duran dalgada ardışık iki basınç düğümü arasındaki uzaklık yarım dalga boyu, yani λ/2 ≈ 4,3 mm’dir.'
        },
        speech: 'Ultrasonik Akustik Levitasyon. Karşılıklı yerleştirilen 40 kilohertzlik ultrasonik vericiler insan kulağının duyamadığı güçlü ses dalgaları yayarak aralarında duran bir basınç deseni kurar. Küçük su damlacıkları bu görünmez basınç düğümlerinde yerçekimiyle dengelenerek hiçbir yüzeye değmeden havada asılı kalır.'
      }
    ]
  }
});

let styleInjected = false;

function ensureExhibitionStyles() {
  if (styleInjected || document.getElementById('campusExpoStyles')) return;
  styleInjected = true;
  const style = document.createElement('style');
  style.id = 'campusExpoStyles';
  style.textContent = `
    #campusExpoDialog {
      position: fixed;
      inset: 0;
      margin: 0;
      padding: 0;
      width: 100vw;
      height: 100dvh;
      max-width: none;
      max-height: none;
      border: 0;
      background: #070D14;
      color: #F1F5F9;
      overflow: hidden;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }
    #campusExpoDialog::backdrop { background: #040910; }
    .ce-stage-3d {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      cursor: grab;
    }
    .ce-stage-3d:active { cursor: grabbing; }
    .ce-stage-3d canvas { width: 100%; height: 100%; display: block; }
    .ce-topbar {
      position: absolute;
      top: 16px;
      left: 18px;
      right: 18px;
      z-index: 4;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      pointer-events: none;
    }
    .ce-topbar > * { pointer-events: auto; }
    .ce-brand-pill {
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: 11px 16px;
      border-radius: 16px;
      background: rgba(9, 15, 24, 0.86);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(148, 163, 184, 0.24);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }
    .ce-wing {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--ce-accent, #2DD4BF);
    }
    .ce-wing::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--ce-accent, #2DD4BF);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--ce-accent, #2DD4BF) 28%, transparent);
    }
    .ce-brand-pill h2 {
      margin: 0;
      font: 700 clamp(17px, 1.8vw, 22px)/1.15 'Space Grotesk', system-ui, sans-serif;
      letter-spacing: -0.02em;
      color: #FFFFFF;
    }
    .ce-top-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .ce-progress-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 44px;
      padding: 0 13px;
      border-radius: 999px;
      background: rgba(9, 15, 24, 0.84);
      border: 1px solid rgba(148, 163, 184, 0.24);
      font: 700 11.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #CBD5E1;
      backdrop-filter: blur(14px);
    }
    .ce-progress-pill strong { color: var(--ce-accent, #2DD4BF); }
    .ce-audio-btn {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 6px 14px 6px 7px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 55%, rgba(255,255,255,0.2));
      background: rgba(9, 15, 24, 0.86);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      color: #F8FAFC;
      font: 600 13px/1 system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42);
      transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease;
    }
    .ce-audio-btn img {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      object-fit: cover;
      object-position: top;
      border: 1.5px solid var(--ce-accent, #2DD4BF);
    }
    .ce-audio-btn.is-playing {
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 24%, rgba(9, 15, 24, 0.94));
      border-color: var(--ce-accent, #2DD4BF);
    }
    .ce-audio-btn:hover { transform: translateY(-1px); }
    .ce-tour-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 44px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid rgba(251, 191, 36, 0.42);
      background: rgba(9, 15, 24, 0.86);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      color: #FDE68A;
      font: 600 12.5px/1 system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42);
      transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease;
    }
    .ce-tour-btn:hover { transform: translateY(-1px); border-color: #FBBF24; }
    .ce-tour-btn.is-active {
      background: rgba(245, 158, 11, 0.24);
      border-color: #FBBF24;
      color: #FFFBEB;
    }
    .ce-passport-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: 4px;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(245, 158, 11, 0.22);
      border: 1px solid rgba(251, 191, 36, 0.55);
      color: #FDE68A;
      font-size: 10.5px;
    }
    .ce-close {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 44px;
      padding: 0 16px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.3);
      background: rgba(9, 15, 24, 0.84);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      color: #F8FAFC;
      font: 600 13px/1 system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42);
    }
    .ce-close:hover { border-color: var(--ce-accent, #2DD4BF); color: var(--ce-accent, #2DD4BF); }

    .ce-placard {
      position: absolute;
      right: 18px;
      top: 82px;
      bottom: 120px;
      z-index: 3;
      width: min(440px, calc(100vw - 36px));
      display: flex;
      flex-direction: column;
      border-radius: 20px;
      overflow: hidden;
      background: rgba(10, 17, 27, 0.91);
      backdrop-filter: blur(18px) saturate(145%);
      -webkit-backdrop-filter: blur(18px) saturate(145%);
      border: 1px solid rgba(148, 163, 184, 0.25);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.58);
    }
    .ce-media {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 196px;
      background: #070D14;
      overflow: hidden;
      flex-shrink: 0;
    }
    .ce-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 280ms ease;
    }
    .ce-media:hover img { transform: scale(1.03); }
    .ce-media::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(7,13,20,0.28) 0%, transparent 45%, rgba(10,17,27,0.92) 100%);
      pointer-events: none;
    }
    .ce-media-badges {
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .ce-zoom-btn {
      position: absolute;
      right: 10px;
      bottom: 10px;
      z-index: 2;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: rgba(7, 13, 20, 0.8);
      color: #F8FAFC;
      font: 600 11px/1 system-ui, sans-serif;
      cursor: pointer;
      backdrop-filter: blur(8px);
      transition: border-color 140ms ease, color 140ms ease;
    }
    .ce-zoom-btn:hover { border-color: var(--ce-accent, #2DD4BF); color: var(--ce-accent, #2DD4BF); }
    .ce-pill {
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 5px 9px;
      border-radius: 999px;
      background: rgba(7, 13, 20, 0.82);
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 55%, rgba(255,255,255,0.2));
      color: var(--ce-accent, #2DD4BF);
    }
    .ce-pill-muted {
      border-color: rgba(255, 255, 255, 0.22);
      color: #E2E8F0;
    }
    .ce-placard-head {
      padding: 12px 16px 8px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex-shrink: 0;
    }
    .ce-placard-head h3 {
      margin: 0;
      font: 700 17.5px/1.22 'Space Grotesk', system-ui, sans-serif;
      color: #FFFFFF;
    }
    .ce-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .ce-metric {
      font: 700 10.5px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 4px 8px;
      border-radius: 7px;
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 14%, rgba(255,255,255,0.04));
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 34%, transparent);
      color: #F8FAFC;
    }
    .ce-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      padding: 8px 14px 0;
      flex-shrink: 0;
    }
    .ce-tab-btn {
      padding: 7px 8px;
      border-radius: 9px;
      border: 1px solid rgba(148, 163, 184, 0.18);
      background: rgba(15, 23, 36, 0.65);
      color: #94A3B8;
      font: 600 11.5px/1.1 system-ui, sans-serif;
      cursor: pointer;
      transition: all 140ms ease;
    }
    .ce-tab-btn:hover { color: #F1F5F9; border-color: rgba(148, 163, 184, 0.38); }
    .ce-tab-btn[aria-selected="true"] {
      color: #FFFFFF;
      border-color: var(--ce-accent, #2DD4BF);
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 18%, rgba(15, 23, 36, 0.92));
    }
    .ce-placard-body {
      display: flex;
      flex-direction: column;
      gap: 11px;
      padding: 12px 16px 14px;
      overflow-y: auto;
      flex: 1 1 auto;
    }
    .ce-panel[hidden] { display: none; }
    .ce-panel {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .ce-story {
      margin: 0;
      font-size: 13px;
      line-height: 1.56;
      color: #D8E2EE;
    }
    .ce-section-lbl {
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ce-accent, #2DD4BF);
      margin-bottom: 5px;
    }
    .ce-steps {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .ce-steps li {
      display: grid;
      grid-template-columns: 20px minmax(0, 1fr);
      gap: 8px;
      font-size: 12.5px;
      line-height: 1.46;
      color: #CBD5E1;
      padding: 7px 9px;
      border-radius: 10px;
      background: rgba(15, 23, 36, 0.62);
      border: 1px solid rgba(148, 163, 184, 0.12);
    }
    .ce-step-num {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 22%, rgba(7,13,20,0.9));
      color: var(--ce-accent, #2DD4BF);
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 45%, transparent);
    }
    .ce-formula-box {
      padding: 10px 12px;
      border-radius: 11px;
      background: rgba(7, 13, 20, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.2);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .ce-formula {
      font: 700 13px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #FDE68A;
    }
    .ce-formula-note {
      font-size: 11.5px;
      line-height: 1.42;
      color: #94A3B8;
    }
    .ce-spec-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .ce-spec-row {
      display: grid;
      grid-template-columns: 112px minmax(0, 1fr);
      gap: 8px;
      padding: 7px 10px;
      border-radius: 9px;
      background: rgba(15, 23, 36, 0.62);
      border: 1px solid rgba(148, 163, 184, 0.12);
      font-size: 12px;
      line-height: 1.4;
    }
    .ce-spec-row dt {
      color: #94A3B8;
      font-weight: 600;
    }
    .ce-spec-row dd {
      margin: 0;
      color: #F1F5F9;
      font-weight: 500;
    }
    .ce-callout {
      padding: 10px 12px;
      border-radius: 11px;
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 10%, rgba(15, 23, 36, 0.72));
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 30%, transparent);
      font-size: 12.5px;
      line-height: 1.48;
      color: #E2E8F0;
    }
    .ce-callout-warm {
      background: rgba(251, 191, 36, 0.08);
      border-color: rgba(251, 191, 36, 0.28);
    }
    .ce-curriculum {
      font: 600 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #9FB0C3;
      padding: 8px 10px;
      border-radius: 9px;
      background: rgba(7, 13, 20, 0.65);
      border: 1px solid rgba(148, 163, 184, 0.16);
    }
    .ce-sim-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      padding: 10px 12px;
      border-radius: 11px;
      border: 1px solid color-mix(in srgb, var(--ce-accent, #2DD4BF) 48%, rgba(148, 163, 184, 0.25));
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 12%, rgba(9, 15, 24, 0.88));
      color: #F8FAFC;
      font: 600 12.5px/1.35 system-ui, sans-serif;
      text-align: left;
      cursor: pointer;
      transition: transform 120ms ease, background-color 140ms ease, border-color 140ms ease;
    }
    .ce-sim-link:hover {
      transform: translateY(-1px);
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 22%, rgba(9, 15, 24, 0.94));
      border-color: var(--ce-accent, #2DD4BF);
    }
    .ce-sim-link small {
      display: block;
      font: 700 10px/1.1 ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ce-accent, #2DD4BF);
      margin-bottom: 3px;
    }
    .ce-sim-link[hidden] { display: none; }
    .ce-quiz-q {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.48;
      color: #FFFFFF;
    }
    .ce-quiz-opts {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .ce-quiz-opt {
      text-align: left;
      padding: 9px 11px;
      border-radius: 10px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: rgba(15, 23, 36, 0.72);
      color: #E2E8F0;
      font: 500 12.5px/1.4 system-ui, sans-serif;
      cursor: pointer;
      transition: all 140ms ease;
    }
    .ce-quiz-opt:hover:not(:disabled) {
      border-color: var(--ce-accent, #2DD4BF);
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 12%, rgba(15, 23, 36, 0.9));
    }
    .ce-quiz-opt.is-correct {
      border-color: #22C55E;
      background: rgba(34, 197, 94, 0.16);
      color: #DCFCE7;
    }
    .ce-quiz-opt.is-wrong {
      border-color: #EF4444;
      background: rgba(239, 68, 68, 0.16);
      color: #FEE2E2;
    }
    .ce-quiz-feedback {
      font-size: 12.5px;
      line-height: 1.48;
      padding: 9px 11px;
      border-radius: 10px;
      background: rgba(7, 13, 20, 0.75);
      border: 1px solid rgba(148, 163, 184, 0.2);
      color: #E2E8F0;
    }
    .ce-placard-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 14px;
      border-top: 1px solid rgba(148, 163, 184, 0.15);
      background: rgba(7, 13, 20, 0.62);
      flex-shrink: 0;
    }
    .ce-audio-status {
      font-size: 11.5px;
      color: var(--ce-accent, #2DD4BF);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ce-nav-btns {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }
    .ce-nav-btn {
      padding: 6px 11px;
      border-radius: 8px;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(15, 23, 36, 0.85);
      color: #E2E8F0;
      font: 600 11.5px/1 system-ui, sans-serif;
      cursor: pointer;
    }
    .ce-nav-btn:hover { border-color: var(--ce-accent, #2DD4BF); color: var(--ce-accent, #2DD4BF); }

    .ce-lightbox {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 28px;
      background: rgba(4, 8, 14, 0.94);
      backdrop-filter: blur(14px);
    }
    .ce-lightbox[hidden] { display: none; }
    .ce-lightbox img {
      max-width: min(1180px, 94vw);
      max-height: 76dvh;
      border-radius: 14px;
      border: 1px solid rgba(212, 176, 106, 0.45);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.72);
      object-fit: contain;
    }
    .ce-lightbox-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      width: min(1180px, 94vw);
      color: #E2E8F0;
      font-size: 13.5px;
    }

    .ce-strip {
      position: absolute;
      left: 18px;
      right: 18px;
      bottom: 14px;
      z-index: 4;
      display: grid;
      grid-template-columns: repeat(var(--ce-cols, 3), minmax(0, 1fr));
      gap: 10px;
      max-width: 1120px;
      margin: 0 auto;
    }
    .ce-strip.is-scroll {
      display: flex;
      flex-wrap: nowrap;
      overflow-x: auto;
      max-width: 1240px;
      padding-bottom: 4px;
      scrollbar-width: thin;
      scrollbar-color: rgba(217, 119, 6, 0.55) transparent;
    }
    .ce-strip.is-scroll .ce-thumb-card {
      flex: 0 0 218px;
    }
    .ce-stage-3d {
      touch-action: none;
    }
    .ce-era-filters {
      position: absolute;
      top: 66px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 6;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
      max-width: min(100vw - 24px, 920px);
      padding: 0 12px;
    }
    #campusExpoDialog button:focus-visible {
      outline: 2px solid #FDE68A;
      outline-offset: 2px;
    }
    .ce-era-btn {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid rgba(251, 191, 36, 0.32);
      background: rgba(15, 23, 42, 0.72);
      color: #e2e8f0;
      font: 600 11.5px/1.2 system-ui, sans-serif;
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .ce-era-btn:hover { border-color: rgba(251, 191, 36, 0.72); color: #fef3c7; }
    .ce-era-btn.is-active {
      background: rgba(217, 119, 6, 0.34);
      border-color: rgba(251, 191, 36, 0.9);
      color: #fef3c7;
    }
    .ce-thumb-card {
      position: relative;
      display: grid;
      grid-template-columns: 74px minmax(0, 1fr);
      align-items: center;
      gap: 10px;
      padding: 7px;
      border-radius: 14px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: rgba(9, 15, 24, 0.86);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      color: #E2E8F0;
      text-align: left;
      cursor: pointer;
      transition: transform 140ms ease, border-color 140ms ease, background-color 140ms ease;
    }
    .ce-thumb-card:hover {
      transform: translateY(-2px);
      border-color: rgba(148, 163, 184, 0.45);
    }
    .ce-thumb-card[aria-selected="true"] {
      border-color: var(--ce-accent, #2DD4BF);
      background: color-mix(in srgb, var(--ce-accent, #2DD4BF) 18%, rgba(9, 15, 24, 0.94));
      color: #FFFFFF;
    }
    .ce-thumb-card img {
      width: 74px;
      height: 50px;
      border-radius: 9px;
      object-fit: cover;
      display: block;
    }
    .ce-thumb-card small {
      display: block;
      font: 700 10px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--ce-accent, #2DD4BF);
      margin-bottom: 3px;
    }
    .ce-thumb-card strong {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: 12px;
      line-height: 1.26;
      font-weight: 600;
    }
    .ce-visited-dot {
      position: absolute;
      top: 6px;
      right: 7px;
      font-size: 10px;
      color: #22C55E;
      opacity: 0;
      transition: opacity 160ms ease;
    }
    .ce-thumb-card.is-visited .ce-visited-dot { opacity: 1; }
    .ce-hint-3d {
      position: absolute;
      left: 18px;
      bottom: 98px;
      z-index: 3;
      padding: 7px 12px;
      border-radius: 999px;
      background: rgba(9, 15, 24, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.22);
      font-size: 11.5px;
      color: #9FB0C3;
      pointer-events: none;
    }
    @media (max-width: 960px) {
      .ce-placard {
        top: auto;
        left: 12px;
        right: 12px;
        bottom: 84px;
        width: auto;
        max-height: 50dvh;
      }
      .ce-media { max-height: 120px; }
      .ce-strip {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        bottom: 8px;
        gap: 8px;
        padding-bottom: 4px;
      }
      .ce-strip .ce-thumb-card { flex: 0 0 190px; }
      .ce-era-filters { top: 62px; }
      .ce-hint-3d { display: none; }
      .ce-progress-pill { display: none; }
    }
    @media (max-width: 600px) {
      .ce-topbar { flex-wrap: wrap; gap: 6px; }
      .ce-top-actions { flex-wrap: wrap; gap: 5px; }
      .ce-placard { max-height: 54dvh; bottom: 78px; }
      .ce-media { max-height: 102px; }
      .ce-spec-row { grid-template-columns: 94px minmax(0, 1fr); }
      .ce-thumb-card { grid-template-columns: 52px minmax(0, 1fr); }
      .ce-thumb-card img { width: 52px; height: 40px; }
    }
  `;
  document.head.append(style);
}

let cachedMarbleCanvases = null;
let cachedWallCanvas = null;

function createMarbleGalleryTextures(T, maxAniso = 4) {
  if (!cachedMarbleCanvases) {
  const S = 512;
  const cMap = document.createElement('canvas');
  cMap.width = S; cMap.height = S;
  const ctx = cMap.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = S; cRough.height = S;
  const rCtx = cRough.getContext('2d');

  ctx.fillStyle = '#151b23';
  ctx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(62,62,62)';
  rCtx.fillRect(0, 0, S, S);

  let seed = 7331;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const step = S / 2;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x0 = tx * step;
      const y0 = ty * step;
      const v = Math.round(20 + rng() * 8);
      const grad = ctx.createLinearGradient(x0, y0, x0 + step, y0 + step);
      grad.addColorStop(0, `rgb(${v + 4},${v + 8},${v + 14})`);
      grad.addColorStop(1, `rgb(${v - 2},${v + 2},${v + 7})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

      const rv = Math.round(52 + rng() * 18);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 2, y0 + 2, step - 4, step - 4);
      ctx.clip();
      for (let k = 0; k < 6; k++) {
        let vx = x0 + rng() * step;
        let vy = y0 + rng() * step * 0.25;
        ctx.strokeStyle = k % 2 === 0
          ? `rgba(176,188,204,${(0.05 + rng() * 0.06).toFixed(3)})`
          : `rgba(198,170,118,${(0.04 + rng() * 0.05).toFixed(3)})`;
        ctx.lineWidth = 0.8 + rng() * 1.8;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 10; s++) {
          vx += (rng() - 0.35) * 34;
          vy += step / 9 + (rng() - 0.5) * 12;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.strokeStyle = 'rgba(182, 152, 98, 0.28)';
  ctx.lineWidth = 2;
  rCtx.strokeStyle = 'rgb(160,160,160)';
  rCtx.lineWidth = 3;
  for (let i = 0; i <= 2; i++) {
    const p = i * step;
    for (const c of [ctx, rCtx]) {
      c.beginPath();
      c.moveTo(p, 0); c.lineTo(p, S);
      c.moveTo(0, p); c.lineTo(S, p);
      c.stroke();
    }
  }
  cachedMarbleCanvases = { cMap, cRough };
  }

  const map = new T.CanvasTexture(cachedMarbleCanvases.cMap);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(9, 9);
  map.anisotropy = maxAniso;
  if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;

  const roughnessMap = new T.CanvasTexture(cachedMarbleCanvases.cRough);
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping;
  roughnessMap.repeat.set(9, 9);
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

function createWallPanelTexture(T, maxAniso = 4) {
  if (!cachedWallCanvas) {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, S, S);
    const rows = 4, cols = 2, rw = S / cols, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * rw, y = r * rh;
        const g = ctx.createLinearGradient(x, y, x, y + rh);
        g.addColorStop(0, '#1f2937');
        g.addColorStop(1, '#151d28');
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, y + 2, rw - 4, rh - 4);
        ctx.strokeStyle = 'rgba(196,170,124,0.12)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, rw - 4, rh - 4);
      }
    }
    cachedWallCanvas = c;
  }
  const tex = new T.CanvasTexture(cachedWallCanvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.anisotropy = maxAniso;
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function buildMuseumEnvironment(T, renderer) {
  if (!T.PMREMGenerator) return null;
  const pmrem = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene();
  envScene.background = new T.Color(0x0c121a);

  const softboxMatWarm = new T.MeshBasicMaterial({ color: new T.Color(2.4, 2.25, 2.0) });
  const softboxMatCool = new T.MeshBasicMaterial({ color: new T.Color(1.4, 1.75, 2.2) });
  const bounceMat = new T.MeshBasicMaterial({ color: new T.Color(0.55, 0.50, 0.44) });

  const overhead = new T.Mesh(new T.PlaneGeometry(14, 14), softboxMatWarm);
  overhead.position.set(0, 8, 0);
  overhead.rotation.x = Math.PI / 2;
  envScene.add(overhead);

  const sideL = new T.Mesh(new T.PlaneGeometry(12, 6), softboxMatCool);
  sideL.position.set(-9, 3, 2);
  sideL.rotation.y = Math.PI / 2;
  envScene.add(sideL);

  const sideR = new T.Mesh(new T.PlaneGeometry(12, 6), softboxMatWarm);
  sideR.position.set(9, 3, 2);
  sideR.rotation.y = -Math.PI / 2;
  envScene.add(sideR);

  const floorBounce = new T.Mesh(new T.PlaneGeometry(18, 18), bounceMat);
  floorBounce.position.set(0, -4, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  for (const obj of [overhead, sideL, sideR, floorBounce]) obj.geometry.dispose();
  softboxMatWarm.dispose();
  softboxMatCool.dispose();
  bounceMat.dispose();
  return rt;
}

const EXPO_PASSPORT_KEY = 'tymm_campus_expo_passport_v1';
const TOTAL_CAMPUS_EXHIBITS = Object.values(CAMPUS_EXHIBITIONS).reduce((sum, h) => sum + h.exhibits.length, 0);

function loadExpoPassport() {
  try {
    const raw = localStorage.getItem(EXPO_PASSPORT_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && typeof data === 'object') {
      return {
        visited: (data.visited && typeof data.visited === 'object') ? data.visited : {},
        quizzes: (data.quizzes && typeof data.quizzes === 'object') ? data.quizzes : {}
      };
    }
  } catch (_) {}
  return { visited: {}, quizzes: {} };
}

function saveExpoPassport(passport) {
  try { localStorage.setItem(EXPO_PASSPORT_KEY, JSON.stringify(passport)); } catch (_) {}
}

function countPassportVisited(passport) {
  let total = 0;
  for (const [id, hall] of Object.entries(CAMPUS_EXHIBITIONS)) {
    const arr = Array.isArray(passport.visited[id]) ? passport.visited[id] : [];
    total += new Set(arr.filter((i) => Number.isInteger(i) && i >= 0 && i < hall.exhibits.length)).size;
  }
  return total;
}

function applyHallAtmosphere(T, scene, expo, accentColor) {
  const disposables = [];
  const animated = [];
  const accentHex = accentColor.getHex();

  if (expo.id === 'observatory') {
    const starCount = 260;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 11.4 + Math.random() * 0.5;
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      pos[i * 3 + 1] = 4.6 + Math.cos(phi) * 5.2;
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xe8e4ff, size: 0.085, transparent: true, opacity: 0.85 });
    const stars = new T.Points(geo, mat);
    scene.add(stars);
    disposables.push(geo, mat);
    animated.push((t) => { stars.rotation.y = t * 0.015; });
  } else if (expo.id === 'teknofest') {
    const trussMat = new T.MeshStandardMaterial({ color: 0x262d38, roughness: 0.45, metalness: 0.62 });
    const glowMat = new T.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.58 });
    const beamGeo = new T.BoxGeometry(0.18, 0.18, 9.6);
    const stripGeo = new T.BoxGeometry(0.06, 0.05, 8.8);
    for (const x of [-3.6, 0, 3.6]) {
      const beam = new T.Mesh(beamGeo, trussMat);
      beam.position.set(x, 5.25, -1.6);
      scene.add(beam);
      const strip = new T.Mesh(stripGeo, glowMat);
      strip.position.set(x, 5.13, -1.6);
      scene.add(strip);
    }
    disposables.push(beamGeo, stripGeo, trussMat, glowMat);
  } else if (expo.id === 'medical_physics') {
    scene.background = new T.Color(0x102220);
    scene.fog = new T.FogExp2(0x102220, 0.018);
    const ringGeo = new T.TorusGeometry(4.2, 0.045, 10, 64);
    const ringMat = new T.MeshBasicMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.55 });
    const ring = new T.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 5.15, -1.5);
    scene.add(ring);
    disposables.push(ringGeo, ringMat);
  } else if (expo.id === 'hydro') {
    const poolGeo = new T.RingGeometry(1.4, 3.2, 48);
    const poolMat = new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: T.DoubleSide });
    const pool = new T.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.012, -1.2);
    scene.add(pool);
    disposables.push(poolGeo, poolMat);
    animated.push((t) => { poolMat.opacity = 0.12 + 0.06 * Math.sin(t * 1.8); });
  } else if (expo.id === 'fusion' || expo.id === 'particle') {
    const haloGeo = new T.TorusGeometry(5.6, 0.05, 12, 72);
    const haloMat = new T.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.52 });
    const halo = new T.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 5.05, -1.6);
    scene.add(halo);
    const pCount = 72;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2;
      pPos[i * 3] = Math.cos(a) * 5.6;
      pPos[i * 3 + 1] = 5.05 + (Math.random() - 0.5) * 0.28;
      pPos[i * 3 + 2] = -1.6 + Math.sin(a) * 5.6;
    }
    const pGeo = new T.BufferGeometry();
    pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
    const pMat = new T.PointsMaterial({ color: 0xfef08a, size: 0.09, transparent: true, opacity: 0.8 });
    const sparks = new T.Points(pGeo, pMat);
    scene.add(sparks);
    disposables.push(haloGeo, haloMat, pGeo, pMat);
    animated.push((t) => { sparks.rotation.y = t * 0.35; haloMat.opacity = 0.38 + 0.16 * Math.sin(t * 2.1); });
  } else if (expo.id === 'photonics') {
    const beamGeo = new T.CylinderGeometry(0.022, 0.022, 5.2, 8);
    const beamMat = new T.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.64 + (i / 7) * Math.PI * 0.72;
      const beam = new T.Mesh(beamGeo, beamMat);
      beam.position.set(Math.sin(a) * 11.75, 2.75, Math.cos(a) * 11.75);
      scene.add(beam);
    }
    disposables.push(beamGeo, beamMat);
  } else if (expo.id === 'materials') {
    const hexGeo = new T.CylinderGeometry(3.8, 3.8, 0.05, 6, 1, true);
    const hexMat = new T.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true, transparent: true, opacity: 0.32 });
    const hex = new T.Mesh(hexGeo, hexMat);
    hex.position.set(0, 5.15, -1.6);
    scene.add(hex);
    disposables.push(hexGeo, hexMat);
    animated.push((t) => { hex.rotation.y = t * 0.06; });
  } else if (expo.id === 'metrology') {
    const dialGeo = new T.RingGeometry(2.85, 2.92, 64);
    const dialMat = new T.MeshBasicMaterial({ color: 0xd4b06a, transparent: true, opacity: 0.38, side: T.DoubleSide });
    const dial = new T.Mesh(dialGeo, dialMat);
    dial.rotation.x = -Math.PI / 2;
    dial.position.set(0, 0.012, -1.4);
    scene.add(dial);
    disposables.push(dialGeo, dialMat);
  } else if (expo.id === 'seismic_expo') {
    const ribGeo = new T.BoxGeometry(0.12, 5.1, 0.16);
    const ribMat = new T.MeshStandardMaterial({ color: 0x9a3412, metalness: 0.65, roughness: 0.38 });
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.62 + (i / 9) * Math.PI * 0.76;
      const rib = new T.Mesh(ribGeo, ribMat);
      rib.position.set(Math.sin(a) * 11.82, 2.75, Math.cos(a) * 11.82);
      rib.lookAt(0, 2.75, 0);
      scene.add(rib);
    }
    disposables.push(ribGeo, ribMat);
  } else if (expo.id === 'museum') {
    scene.background = new T.Color(0x16120d);
    scene.fog = new T.FogExp2(0x16120d, 0.017);
    const brassMat = new T.MeshStandardMaterial({ color: 0xd4a853, metalness: 0.82, roughness: 0.28 });
    const armillary = new T.Group();
    armillary.position.set(0, 5.05, -1.6);
    const r1Geo = new T.TorusGeometry(2.6, 0.032, 10, 64);
    const r2Geo = new T.TorusGeometry(2.1, 0.026, 10, 64);
    const r1 = new T.Mesh(r1Geo, brassMat);
    r1.rotation.x = Math.PI / 2.4;
    const r2 = new T.Mesh(r2Geo, brassMat);
    r2.rotation.set(Math.PI / 3.1, Math.PI / 4, 0);
    armillary.add(r1, r2);
    scene.add(armillary);
    const compassGeo = new T.RingGeometry(2.75, 2.83, 64);
    const compassMat = new T.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.34, side: T.DoubleSide });
    const compass = new T.Mesh(compassGeo, compassMat);
    compass.rotation.x = -Math.PI / 2;
    compass.position.set(0, 0.012, -1.4);
    scene.add(compass);
    disposables.push(r1Geo, r2Geo, brassMat, compassGeo, compassMat);
    animated.push((t) => { armillary.rotation.y = t * 0.14; });
  } else if (expo.id === 'acoustics') {
    const waveRings = [];
    const ringGeo = new T.TorusGeometry(2.2, 0.024, 8, 64);
    const ringMat = new T.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.35, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const m = new T.Mesh(ringGeo, ringMat.clone());
      m.rotation.x = Math.PI / 2;
      m.position.set(0, 0.08 + i * 0.01, -1.6);
      scene.add(m);
      waveRings.push(m);
      disposables.push(m.material);
    }
    disposables.push(ringGeo, ringMat);
    animated.push((t) => {
      waveRings.forEach((m, i) => {
        const phase = (t * 0.42 + i / waveRings.length) % 1;
        const s = 0.35 + phase * 3.1;
        m.scale.set(s, s, 1);
        m.material.opacity = (1 - phase) * 0.42;
      });
    });
  }

  return {
    update(t) { for (const fn of animated) fn(t); },
    dispose() { for (const d of disposables) d.dispose?.(); }
  };
}

export function openCampusExhibition(exhibitionId, { onClose, onOpenSim, onOpenRelatedHall, relatedHallLabel = 'Bilim İnsanları Müzesi →', onOpenScientist, initialExhibit = 0 } = {}) {
  const expo = CAMPUS_EXHIBITIONS[exhibitionId];
  if (!expo) return false;
  ensureExhibitionStyles();
  const prevDlg = document.getElementById('campusExpoDialog');
  if (prevDlg) {
    if (prevDlg.open) prevDlg.close();
    prevDlg.remove();
  }

  const dlg = document.createElement('dialog');
  dlg.id = 'campusExpoDialog';
  dlg.style.setProperty('--ce-accent', expo.accent);
  dlg.style.setProperty('--ce-cols', String(Math.min(5, expo.exhibits.length)));
  dlg.setAttribute('aria-label', expo.title);

  let startIdx = 0;
  if (typeof initialExhibit === 'number' && initialExhibit >= 0 && initialExhibit < expo.exhibits.length) {
    startIdx = initialExhibit;
  } else if (typeof initialExhibit === 'string' && initialExhibit) {
    const matchBySci = expo.exhibits.findIndex((it) => it.scientistId === initialExhibit);
    if (matchBySci >= 0) startIdx = matchBySci;
  }
  let activeIdx = startIdx;
  let activeTab = 'overview';
  let rafId = 0;
  let isSpeaking = false;
  let guidedTour = false;
  let tourAdvanceTimer = 0;
  let threeState = null;

  const passport = loadExpoPassport();
  const visited = new Set(Array.isArray(passport.visited[expo.id]) ? passport.visited[expo.id] : []);
  visited.add(startIdx);
  passport.visited[expo.id] = [...visited];

  const quizAnswers = new Map();
  const savedQuizzes = passport.quizzes[expo.id];
  if (savedQuizzes && typeof savedQuizzes === 'object') {
    for (const [k, v] of Object.entries(savedQuizzes)) {
      const qi = Number(k);
      if (Number.isInteger(qi) && Number.isInteger(v)) quizAnswers.set(qi, v);
    }
  }

  dlg.innerHTML = `
    <div class="ce-stage-3d" id="ceStage3D"></div>
    <header class="ce-topbar">
      <div class="ce-brand-pill">
        <span class="ce-wing">${expo.wing}</span>
        <h2>${expo.title}</h2>
      </div>
      <div class="ce-top-actions">
        <div class="ce-progress-pill" data-ce-progress>Eser <strong>1 / ${expo.exhibits.length}</strong></div>
        <button type="button" class="ce-tour-btn" id="ceTourBtn" aria-pressed="false" title="Eserler arasında sesli rehberli otomatik turu başlat (T)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>Rehberli Tur</button>
        <button type="button" class="ce-audio-btn" id="ceAudioBtn" aria-pressed="false" title="Ekin sesli rehberini başlat veya durdur (S)">
          <img src="assets/ekin_avatar.webp" alt="Ekin" width="30" height="30" />
          <span data-ce-audio-lbl>Eseri Dinle</span>
        </button>
        ${onOpenRelatedHall ? `<button type="button" class="ce-tour-btn" id="ceRelatedHallBtn" title="İlgili sergi salonuna geç"></button>` : ''}
        <button type="button" class="ce-close" id="ceCloseBtn" aria-label="Kampüse dön">✕ Kampüse Dön</button>
      </div>
    </header>

    <aside class="ce-placard" id="cePlacard">
      <div class="ce-media" id="ceMedia">
        <div class="ce-media-badges">
          <span class="ce-pill" data-ce-era></span>
          <span class="ce-pill ce-pill-muted" data-ce-tag></span>
        </div>
        <img data-ce-img src="" alt="" style="cursor:zoom-in;" />
        <button type="button" class="ce-zoom-btn" id="ceZoomBtn" aria-label="Görseli tam ekran incele"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>Tam Ekran</button>
      </div>
      <div class="ce-placard-head">
        <h3 data-ce-title></h3>
        <div class="ce-metrics" data-ce-metrics></div>
      </div>
      <div class="ce-tabs" role="tablist" aria-label="Eser bilgi sekmeleri">
        <button type="button" class="ce-tab-btn" id="ceTabOverview" data-ce-tab="overview" role="tab" aria-selected="true" aria-controls="cePanelOverview">Genel Bakış</button>
        <button type="button" class="ce-tab-btn" id="ceTabDetails" data-ce-tab="details" role="tab" aria-selected="false" aria-controls="cePanelDetails">Teknik & Bağlam</button>
        <button type="button" class="ce-tab-btn" id="ceTabQuiz" data-ce-tab="quiz" role="tab" aria-selected="false" aria-controls="cePanelQuiz">Kendini Dene</button>
      </div>
      <div class="ce-placard-body" id="cePlacardBody">
        <section class="ce-panel" id="cePanelOverview" role="tabpanel" aria-labelledby="ceTabOverview" data-ce-panel="overview">
          <p class="ce-story" data-ce-story></p>
          <div>
            <div class="ce-section-lbl">Nasıl Çalışır?</div>
            <ol class="ce-steps" data-ce-steps></ol>
          </div>
          <div class="ce-formula-box">
            <div class="ce-section-lbl" style="margin-bottom:0;">Fiziksel İlke</div>
            <div class="ce-formula" data-ce-principle></div>
            <div class="ce-formula-note" data-ce-principle-note></div>
          </div>
        </section>

        <section class="ce-panel" id="cePanelDetails" role="tabpanel" aria-labelledby="ceTabDetails" data-ce-panel="details" hidden>
          <div>
            <div class="ce-section-lbl">Teknik Özellikler</div>
            <dl class="ce-spec-list" data-ce-specs></dl>
          </div>
          <div class="ce-callout">
            <div class="ce-section-lbl">Türkiye Bağlantısı</div>
            <div data-ce-tr></div>
          </div>
          <div class="ce-callout ce-callout-warm">
            <div class="ce-section-lbl" style="color:#FBBF24;">Biliyor muydunuz?</div>
            <div data-ce-fact></div>
          </div>
          <div class="ce-curriculum" data-ce-curriculum></div>
          <button type="button" class="ce-sim-link" id="ceSimLink" hidden>
            <span><small>İlgili Sınıf Deneyi</small><strong data-ce-sim-label></strong></span>
            <span>Aç →</span>
          </button>
          <button type="button" class="ce-sim-link" id="ceScientistLink" hidden style="margin-top:8px;border-color:rgba(217,119,6,.45);">
            <span><small>Bilim İnsanları Müzesi</small><strong data-ce-scientist-label></strong></span>
            <span>Portreye Git →</span>
          </button>
        </section>

        <section class="ce-panel" id="cePanelQuiz" role="tabpanel" aria-labelledby="ceTabQuiz" data-ce-panel="quiz" hidden>
          <div class="ce-section-lbl">Sergi Hızlı Kontrol Sorusu</div>
          <p class="ce-quiz-q" data-ce-quiz-q></p>
          <div class="ce-quiz-opts" data-ce-quiz-opts></div>
          <div class="ce-quiz-feedback" data-ce-quiz-fb hidden></div>
        </section>
      </div>
      <div class="ce-placard-foot">
        <div class="ce-audio-status" data-ce-audio-status role="status"></div>
        <div class="ce-nav-btns">
          <button type="button" class="ce-nav-btn" id="cePrevBtn" aria-label="Önceki eser">← Önceki</button>
          <button type="button" class="ce-nav-btn" id="ceNextBtn" aria-label="Sonraki eser">Sonraki →</button>
        </div>
      </div>
    </aside>

    <div class="ce-lightbox" id="ceLightbox" role="dialog" aria-modal="true" aria-label="Tam ekran eser görseli" hidden>
      <img data-ce-lb-img src="" alt="" />
      <div class="ce-lightbox-bar">
        <strong data-ce-lb-caption></strong>
        <button type="button" class="ce-close" id="ceLbClose">✕ Kapat</button>
      </div>
    </div>

    <div class="ce-hint-3d">Galeride sürükle · Mobilde kaydır · ← → Gez · S: Dinle · T: Rehberli Tur</div>
    ${expo.id === 'museum' ? `<div class="ce-era-filters" id="ceEraFilters" role="group" aria-label="Dönem filtresi"><button type="button" class="ce-era-btn is-active" aria-pressed="true" data-era="all">Tümü (10)</button><button type="button" class="ce-era-btn" aria-pressed="false" data-era="islam">Türk-İslam Dönemi (1021–1206)</button><button type="button" class="ce-era-btn" aria-pressed="false" data-era="rev">Bilimsel Devrim (1604–1666)</button><button type="button" class="ce-era-btn" aria-pressed="false" data-era="modern">Elektromanyetizma &amp; Modern (1800–1898)</button></div>` : ''}
    <nav class="ce-strip${expo.exhibits.length > 5 ? ' is-scroll' : ''}" id="ceStrip" role="tablist" aria-label="Sergi eserleri"></nav>
  `;
  const relBtnInit = dlg.querySelector('#ceRelatedHallBtn');
  if (relBtnInit) relBtnInit.textContent = relatedHallLabel;
  const heroDomImg = dlg.querySelector('[data-ce-img]');
  if (heroDomImg) {
    heroDomImg.onerror = () => { heroDomImg.style.opacity = '0.18'; };
    heroDomImg.onload = () => { heroDomImg.style.opacity = '1'; };
  }

  const audioBtn = dlg.querySelector('#ceAudioBtn');
  const audioLbl = dlg.querySelector('[data-ce-audio-lbl]');
  const tourBtn = dlg.querySelector('#ceTourBtn');
  const audioStatus = dlg.querySelector('[data-ce-audio-status]');
  const progressEl = dlg.querySelector('[data-ce-progress]');
  const stripEl = dlg.querySelector('#ceStrip');
  const stageEl = dlg.querySelector('#ceStage3D');
  const placardBody = dlg.querySelector('#cePlacardBody');
  const lightboxEl = dlg.querySelector('#ceLightbox');
  const simLinkBtn = dlg.querySelector('#ceSimLink');
  const simLinkLbl = dlg.querySelector('[data-ce-sim-label]');
  const sciLinkBtn = dlg.querySelector('#ceScientistLink');
  const sciLinkLbl = dlg.querySelector('[data-ce-scientist-label]');

  function stopGuidedTour({ keepStatus = false } = {}) {
    guidedTour = false;
    if (tourAdvanceTimer) { clearTimeout(tourAdvanceTimer); tourAdvanceTimer = 0; }
    tourBtn.classList.remove('is-active');
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>Rehberli Tur';
    if (!keepStatus && !isSpeaking) audioStatus.textContent = '';
  }

  function speakCurrentExhibit() {
    const item = expo.exhibits[activeIdx];
    const script = item.speech || `${item.title}. ${item.story}`;
    narrator.narrateGuide(script, `expo-${expo.id}-${activeIdx}`);
  }

  const narrator = createTurkishNarratorController({
    onPlaybackChange: (state) => {
      const playing = state === 'playing' || state === 'loading';
      isSpeaking = playing;
      audioBtn.classList.toggle('is-playing', playing);
      audioBtn.setAttribute('aria-pressed', String(playing));
      audioLbl.textContent = state === 'loading' ? 'Ses hazırlanıyor…' : playing ? 'Anlatımı Durdur' : 'Eseri Dinle';
      if (state === 'playing') {
        audioStatus.textContent = guidedTour ? 'Rehberli tur · Ekin anlatıyor…' : 'Ekin sesli anlatıyor…';
      } else if (state === 'ended' && guidedTour) {
        const nextIdx = nextVisibleExhibit(1, false);
        if (nextIdx !== null && nextIdx > activeIdx) {
          audioStatus.textContent = 'Sonraki esere geçiliyor…';
          tourAdvanceTimer = setTimeout(() => {
            tourAdvanceTimer = 0;
            if (!guidedTour || !dlg.isConnected) return;
            selectExhibit(nextIdx, { stopAudio: false, keepTour: true });
            speakCurrentExhibit();
          }, 900);
        } else {
          stopGuidedTour({ keepStatus: true });
          audioStatus.textContent = '✓ Rehberli tur tamamlandı.';
        }
      } else if (!playing && !guidedTour) {
        audioStatus.textContent = '';
      }
    }
  });

  function toggleNarration() {
    if (isSpeaking) {
      stopGuidedTour();
      narrator.stop(true);
      return;
    }
    speakCurrentExhibit();
  }

  function toggleGuidedTour() {
    if (guidedTour) {
      stopGuidedTour();
      narrator.stop(true);
      return;
    }
    guidedTour = true;
    tourBtn.classList.add('is-active');
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.textContent = '⏹ Turu Durdur';
    speakCurrentExhibit();
  }

  audioBtn.onclick = toggleNarration;
  tourBtn.onclick = toggleGuidedTour;

  function setTab(tabName) {
    activeTab = tabName;
    dlg.querySelectorAll('[data-ce-tab]').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.ceTab === tabName));
    });
    dlg.querySelectorAll('[data-ce-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.cePanel !== tabName;
    });
    placardBody.scrollTop = 0;
  }

  dlg.querySelectorAll('[data-ce-tab]').forEach((btn) => {
    btn.onclick = () => setTab(btn.dataset.ceTab);
  });

  function visibleIndices() {
    const cards = stripEl.querySelectorAll('.ce-thumb-card');
    if (!cards.length) return expo.exhibits.map((_, i) => i);
    const out = [];
    cards.forEach((c, i) => { if (!c.hidden) out.push(i); });
    return out.length ? out : expo.exhibits.map((_, i) => i);
  }
  function nextVisibleExhibit(delta, wrap = true) {
    const vis = visibleIndices();
    const pos = Math.max(0, vis.indexOf(activeIdx));
    if (!wrap && (pos + delta < 0 || pos + delta >= vis.length)) return null;
    return vis[((pos + delta) % vis.length + vis.length) % vis.length];
  }

  function renderQuiz(item, idx) {
    const qEl = dlg.querySelector('[data-ce-quiz-q]');
    const optsEl = dlg.querySelector('[data-ce-quiz-opts]');
    const fbEl = dlg.querySelector('[data-ce-quiz-fb]');
    optsEl.replaceChildren();
    if (!item.quiz) {
      qEl.textContent = 'Bu eser için soru bulunmuyor.';
      fbEl.hidden = true;
      return;
    }
    qEl.textContent = item.quiz.question;
    const savedChoice = quizAnswers.has(idx) ? quizAnswers.get(idx) : null;
    // Deterministic permutation so the correct option isn't stuck on 'A'
    const n = item.quiz.options.length;
    const shift = (idx * 2 + expo.id.length) % n;
    const order = Array.from({ length: n }, (_, k) => (k + shift) % n);

    order.forEach((origIdx, dispPos) => {
      const optText = item.quiz.options[origIdx];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ce-quiz-opt';
      btn.textContent = `${String.fromCharCode(65 + dispPos)}) ${optText}`;
      if (savedChoice !== null) {
        btn.disabled = true;
        if (origIdx === item.quiz.correct) btn.classList.add('is-correct');
        else if (origIdx === savedChoice) btn.classList.add('is-wrong');
      }
      btn.onclick = () => {
        quizAnswers.set(idx, origIdx);
        if (!passport.quizzes[expo.id] || typeof passport.quizzes[expo.id] !== 'object') passport.quizzes[expo.id] = {};
        if (origIdx === item.quiz.correct) passport.quizzes[expo.id][idx] = origIdx;
        else delete passport.quizzes[expo.id][idx];
        saveExpoPassport(passport);
        renderQuiz(item, idx);
      };
      optsEl.append(btn);
    });

    if (savedChoice !== null) {
      const ok = savedChoice === item.quiz.correct;
      fbEl.hidden = false;
      fbEl.replaceChildren();
      const msg = document.createElement('span');
      msg.textContent = `${ok ? '✓ Doğru! ' : '✕ Tekrar incele: '}${item.quiz.explain}`;
      fbEl.append(msg);
      if (!ok) {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'ce-era-btn';
        retryBtn.style.marginTop = '8px';
        retryBtn.textContent = '↻ Tekrar Dene';
        retryBtn.onclick = () => {
          quizAnswers.delete(idx);
          renderQuiz(item, idx);
        };
        fbEl.append(document.createElement('br'), retryBtn);
      }
    } else {
      fbEl.hidden = true;
    }
  }

  function selectExhibit(idx, { stopAudio = true, keepTour = false } = {}) {
    if (!keepTour && guidedTour) stopGuidedTour();
    activeIdx = ((idx % expo.exhibits.length) + expo.exhibits.length) % expo.exhibits.length;
    visited.add(activeIdx);
    passport.visited[expo.id] = [...visited];
    saveExpoPassport(passport);
    if (stopAudio && isSpeaking) narrator.stop(true);

    const item = expo.exhibits[activeIdx];
    const totalVisited = countPassportVisited(passport);
    const explorerBadge = totalVisited >= TOTAL_CAMPUS_EXHIBITS ? '<span class="ce-passport-badge">🏅 Bilim Gezgini</span>' : '';
    progressEl.innerHTML = `Eser <strong>${activeIdx + 1} / ${expo.exhibits.length}</strong> · Pasaport <strong>${totalVisited}/${TOTAL_CAMPUS_EXHIBITS}</strong>${explorerBadge}`;
    dlg.querySelector('[data-ce-era]').textContent = item.era;
    dlg.querySelector('[data-ce-tag]').textContent = item.tag;
    const imgEl = dlg.querySelector('[data-ce-img]');
    imgEl.src = item.image;
    imgEl.alt = item.title;
    dlg.querySelector('[data-ce-title]').textContent = item.title;
    dlg.querySelector('[data-ce-story]').textContent = item.story;
    const principleEl = dlg.querySelector('[data-ce-principle]');
    if (principleEl) {
      principleEl.textContent = item.principle || '';
      principleEl.hidden = !item.principle;
    }
    dlg.querySelector('[data-ce-principle-note]').textContent = item.principleNote || '';

    const metricsEl = dlg.querySelector('[data-ce-metrics]');
    metricsEl.replaceChildren();
    (item.metrics || []).forEach((m) => {
      const sp = document.createElement('span');
      sp.className = 'ce-metric';
      sp.textContent = m;
      metricsEl.append(sp);
    });

    const stepsEl = dlg.querySelector('[data-ce-steps]');
    stepsEl.replaceChildren();
    (item.howItWorks || []).forEach((stepText, si) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="ce-step-num">${si + 1}</span><span></span>`;
      li.lastElementChild.textContent = stepText;
      stepsEl.append(li);
    });

    const specsEl = dlg.querySelector('[data-ce-specs]');
    specsEl.replaceChildren();
    (item.specs || []).forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'ce-spec-row';
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      row.append(dt, dd);
      specsEl.append(row);
    });

    dlg.querySelector('[data-ce-tr]').textContent = item.turkiyeConnection || '';
    dlg.querySelector('[data-ce-fact]').textContent = item.didYouKnow || '';
    dlg.querySelector('[data-ce-curriculum]').textContent = item.curriculum ? `MEB TYMM · ${item.curriculum}` : '';
    if (item.simCode && typeof onOpenSim === 'function') {
      simLinkBtn.hidden = false;
      simLinkLbl.textContent = item.simLabel || item.simCode;
      simLinkBtn.onclick = () => {
        const code = item.simCode;
        dlg.close();
        onOpenSim(code);
      };
    } else {
      simLinkBtn.hidden = true;
      simLinkBtn.onclick = null;
    }
    if (sciLinkBtn && item.scientistId && typeof onOpenScientist === 'function') {
      sciLinkBtn.hidden = false;
      sciLinkLbl.textContent = (item.scientistLabel || 'Bilim İnsanı') + ' · Hayat & Portre';
      sciLinkBtn.onclick = () => {
        const sid = item.scientistId;
        dlg.close();
        onOpenScientist(sid);
      };
    } else if (sciLinkBtn) {
      sciLinkBtn.hidden = true;
      sciLinkBtn.onclick = null;
    }

    renderQuiz(item, activeIdx);
    setTab(activeTab);

    stripEl.querySelectorAll('.ce-thumb-card').forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === activeIdx));
      btn.classList.toggle('is-visited', visited.has(i));
      if (i === activeIdx && stripEl.classList.contains('is-scroll')) {
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });

    if (threeState) threeState.focusExhibit(activeIdx);
  }

  const syncLightboxContent = () => {
    const item = expo.exhibits[activeIdx];
    dlg.querySelector('[data-ce-lb-img]').src = item.image;
    dlg.querySelector('[data-ce-lb-img]').alt = item.title;
    dlg.querySelector('[data-ce-lb-caption]').textContent = `${item.era} · ${item.title}`;
  };
  const closeLightbox = () => {
    lightboxEl.hidden = true;
    dlg.querySelector('#ceZoomBtn')?.focus();
  };
  const openLightbox = () => {
    syncLightboxContent();
    lightboxEl.hidden = false;
    dlg.querySelector('#ceLbClose')?.focus();
  };
  dlg.querySelector('#ceZoomBtn').onclick = openLightbox;
  dlg.querySelector('[data-ce-img]').onclick = openLightbox;

  let swipeStartX = 0, swipeStartY = 0, swipeActive = false;
  const placardEl = dlg.querySelector('#cePlacard');
  placardEl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    swipeActive = true;
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
  }, { passive: true });
  placardEl.addEventListener('touchend', (e) => {
    if (!swipeActive || !e.changedTouches.length) return;
    swipeActive = false;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dy = e.changedTouches[0].clientY - swipeStartY;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      selectExhibit(nextVisibleExhibit(dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  dlg.querySelector('#ceLbClose').onclick = closeLightbox;
  lightboxEl.onclick = (e) => { if (e.target === lightboxEl) closeLightbox(); };

  dlg.querySelector('#cePrevBtn').onclick = () => selectExhibit(nextVisibleExhibit(-1));
  dlg.querySelector('#ceNextBtn').onclick = () => selectExhibit(nextVisibleExhibit(1));

  expo.exhibits.forEach((item, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ce-thumb-card';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(i === startIdx));
    btn.dataset.idx = String(i);
    const img = document.createElement('img');
    img.src = item.image; img.alt = ''; img.loading = 'lazy';
    const wrap = document.createElement('div');
    const sm = document.createElement('small'); sm.textContent = item.era;
    const st = document.createElement('strong'); st.textContent = item.title;
    wrap.append(sm, st);
    const dot = document.createElement('span');
    dot.className = 'ce-visited-dot'; dot.setAttribute('aria-hidden', 'true'); dot.textContent = '✓';
    btn.append(img, wrap, dot);
    btn.onclick = () => selectExhibit(i);
    stripEl.append(btn);
  });

  const eraBar = dlg.querySelector('#ceEraFilters');
  if (eraBar) {
    const classifyYear = (eraStr) => {
      const y = parseInt(String(eraStr || ''), 10) || 0;
      if (y > 0 && y < 1400) return 'islam';
      if (y >= 1400 && y < 1750) return 'rev';
      return 'modern';
    };
    eraBar.querySelectorAll('.ce-era-btn').forEach((fbtn) => {
      fbtn.onclick = () => {
        const key = fbtn.dataset.era || 'all';
        eraBar.querySelectorAll('.ce-era-btn').forEach((b) => {
          const active = b === fbtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        let firstShown = -1;
        stripEl.querySelectorAll('.ce-thumb-card').forEach((card, ci) => {
          const match = key === 'all' || classifyYear(expo.exhibits[ci]?.era) === key;
          card.hidden = !match;
          if (match && firstShown < 0) firstShown = ci;
        });
        if (firstShown >= 0 && stripEl.children[activeIdx]?.hidden) {
          selectExhibit(firstShown);
        }
      };
    });
  }

  async function init3DGallery() {
    let envRT = null;
    try {
      const T = await ensureThree();
      if (!dlg.isConnected || !T) return;
      const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(stageEl.clientWidth || window.innerWidth, stageEl.clientHeight || window.innerHeight);
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      if (renderer.shadowMap) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
      }
      stageEl.replaceChildren(renderer.domElement);
      const onCtxLost = (e) => { e.preventDefault(); if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } };
      renderer.domElement.addEventListener('webglcontextlost', onCtxLost);

      const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
      const scene = new T.Scene();
      scene.background = new T.Color(expo.roomTint || 0x0b131d);
      scene.fog = new T.FogExp2(expo.roomTint || 0x0b131d, 0.024);

      envRT = buildMuseumEnvironment(T, renderer);
      if (envRT?.texture) scene.environment = envRT.texture;

      const initW = Math.max(1, stageEl.clientWidth || window.innerWidth);
      const initH = Math.max(1, stageEl.clientHeight || window.innerHeight);
      const camera = new T.PerspectiveCamera(42, initW / initH, 0.1, 100);
      camera.position.set(-2.0, 2.15, 6.0);

      const accentColor = new T.Color(expo.accent);
      scene.add(new T.HemisphereLight(0xf5f8ff, 0x1a1e26, 0.78));

      const keyLight = new T.DirectionalLight(0xfff5e6, 1.55);
      keyLight.position.set(4.5, 9.5, 6.5);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const marbleTex = createMarbleGalleryTextures(T, maxAniso);
      const floorGeo = new T.CircleGeometry(24, 64);
      const floorMat = new T.MeshStandardMaterial({
        map: marbleTex.map,
        roughnessMap: marbleTex.roughnessMap,
        metalness: 0.22,
        roughness: 0.34,
        envMapIntensity: 0.9
      });
      const floor = new T.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallTex = createWallPanelTexture(T, maxAniso);
      const wallGeo = new T.CylinderGeometry(12.2, 12.2, 7.2, 64, 1, true, Math.PI * 0.56, Math.PI * 0.88);
      const wallMat = new T.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.76,
        metalness: 0.12,
        side: T.BackSide
      });
      const wall = new T.Mesh(wallGeo, wallMat);
      wall.position.y = 3.6;
      scene.add(wall);

      const brassMat = new T.MeshStandardMaterial({ color: 0xd4b06a, metalness: 0.86, roughness: 0.26, envMapIntensity: 1.2 });
      const darkMarbleMat = new T.MeshStandardMaterial({ color: 0x141b24, metalness: 0.28, roughness: 0.28, envMapIntensity: 0.95 });
      const frameMetalMat = new T.MeshStandardMaterial({ color: 0x1e2733, metalness: 0.78, roughness: 0.28, envMapIntensity: 1.1 });

      const baseboardGeo = new T.TorusGeometry(12.05, 0.045, 10, 64, Math.PI * 0.88);
      const baseboard = new T.Mesh(baseboardGeo, brassMat);
      baseboard.rotation.x = Math.PI / 2;
      baseboard.rotation.z = Math.PI * 0.56;
      baseboard.position.y = 0.08;
      scene.add(baseboard);

      const cornice = baseboard.clone();
      cornice.position.y = 5.35;
      scene.add(cornice);

      const hallAtmosphere = applyHallAtmosphere(T, scene, expo, accentColor);
      const hasAnimatedAtmo = ['observatory', 'hydro', 'fusion', 'particle', 'materials', 'metrology', 'museum', 'acoustics'].includes(expo.id);

      // Shared geometries across all pedestals (70 -> 7)
      const sharedGeos = {
        base: new T.BoxGeometry(3.62, 0.56, 0.64),
        baseBrass: new T.BoxGeometry(3.66, 0.045, 0.68),
        glowStrip: new T.BoxGeometry(3.48, 0.026, 0.03),
        monolithFrame: new T.BoxGeometry(3.56, 2.16, 0.14),
        outerBrass: new T.BoxGeometry(3.62, 2.22, 0.08),
        heroArt: new T.PlaneGeometry(3.36, 1.92),
        lampBar: new T.BoxGeometry(1.45, 0.045, 0.08)
      };

      // Shared movable lights instead of 2 * N PointLights (20 -> 2 in museum!)
      const activeSpotLight = new T.PointLight(0xfff1dc, 3.0, 9.5, 1.5);
      const activeAccentLight = new T.PointLight(accentColor.getHex(), 1.25, 6.2, 1.9);
      scene.add(activeSpotLight, activeAccentLight);

      const texLoader = new T.TextureLoader();
      const loadedTextures = [];
      const localMaterials = [];
      const pedestals = [];
      const pickables = [];

      const count = expo.exhibits.length;
      const arcSpan = count <= 2 ? Math.PI * 0.32 : count === 3 ? Math.PI * 0.46 : count <= 5 ? Math.PI * 0.66 : Math.min(Math.PI * 1.15, Math.PI * 0.66 + (count - 5) * 0.11);
      const radius = count >= 7 ? 9.2 : count >= 5 ? 7.4 : 6.4;

      expo.exhibits.forEach((item, i) => {
        const angle = count === 1 ? 0 : -arcSpan / 2 + (i / (count - 1)) * arcSpan;
        const px = Math.sin(angle) * radius;
        const pz = -Math.cos(angle) * radius + 1.4;

        const grp = new T.Group();
        grp.position.set(px, 0, pz);
        grp.lookAt(0, 0, 1.8);

        const tex = texLoader.load(
          resolveAssetUrl(item.image),
          () => { needsRender = true; },
          undefined,
          () => { needsRender = true; }
        );
        if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        loadedTextures.push(tex);

        const base = new T.Mesh(sharedGeos.base, darkMarbleMat);
        base.position.set(0, 0.28, -0.35);
        base.castShadow = true;
        base.receiveShadow = true;
        base.userData.exhibitIdx = i;
        pickables.push(base);
        grp.add(base);

        const baseBrass = new T.Mesh(sharedGeos.baseBrass, brassMat);
        baseBrass.position.set(0, 0.57, -0.35);
        grp.add(baseBrass);

        const glowStripMat = new T.MeshBasicMaterial({ color: accentColor.getHex(), transparent: true, opacity: 0.2 });
        localMaterials.push(glowStripMat);
        const glowStrip = new T.Mesh(sharedGeos.glowStrip, glowStripMat);
        glowStrip.position.set(0, 0.04, -0.02);
        grp.add(glowStrip);

        const monolithFrame = new T.Mesh(sharedGeos.monolithFrame, frameMetalMat);
        monolithFrame.position.set(0, 1.90, -0.38);
        monolithFrame.castShadow = true;
        grp.add(monolithFrame);

        const outerBrass = new T.Mesh(sharedGeos.outerBrass, brassMat);
        outerBrass.position.set(0, 1.90, -0.41);
        grp.add(outerBrass);

        const heroMat = new T.MeshBasicMaterial({ map: tex });
        localMaterials.push(heroMat);
        const heroArt = new T.Mesh(sharedGeos.heroArt, heroMat);
        heroArt.position.set(0, 1.90, -0.30);
        heroArt.userData.exhibitIdx = i;
        pickables.push(heroArt);
        grp.add(heroArt);

        const lampBar = new T.Mesh(sharedGeos.lampBar, brassMat);
        lampBar.position.set(0, 3.10, -0.05);
        grp.add(lampBar);

        scene.add(grp);
        pedestals.push({ grp, pos: new T.Vector3(px, 1.82, pz), angle, glowStripMat });
      });

      const targetPos = new T.Vector3();
      const targetCam = new T.Vector3();
      const currentTarget = new T.Vector3();
      let yawOffset = 0;
      let pitchOffset = 0;
      let dragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let moved = false;
      let needsRender = true;
      let focusRightX = 1, focusRightZ = 0;

      function focusExhibit(idx) {
        const p = pedestals[idx];
        if (!p) return;
        yawOffset = 0;
        pitchOffset = 0;
        const dirX = Math.sin(p.angle);
        const dirZ = -Math.cos(p.angle);
        // Local right vector perpendicular to plinth normal (correct across wide arcs)
        focusRightX = Math.cos(p.angle);
        focusRightZ = Math.sin(p.angle);
        const compact = (stageEl.clientWidth || window.innerWidth) <= 960;
        const sideShift = compact ? 0 : 0.72;
        const dist = compact ? 4.6 : 4.25;
        targetPos.set(p.pos.x + focusRightX * sideShift, compact ? 1.38 : 1.82, p.pos.z + focusRightZ * sideShift);
        targetCam.set(p.pos.x - dirX * dist + focusRightX * (sideShift * 0.4), compact ? 1.82 : 2.04, p.pos.z - dirZ * dist + focusRightZ * (sideShift * 0.4));
        activeSpotLight.position.set(p.pos.x - dirX * 1.15, 4.4, p.pos.z - dirZ * 1.15);
        activeAccentLight.position.set(p.pos.x - dirX * 1.35, 1.4, p.pos.z - dirZ * 1.35);
        pedestals.forEach((ped, pi) => {
          ped.glowStripMat.opacity = pi === idx ? 0.92 : 0.16;
        });
        needsRender = true;
      }

      focusExhibit(activeIdx);
      camera.position.copy(targetCam);
      currentTarget.copy(targetPos);

      const raycaster = new T.Raycaster();
      const onPointerDown = (e) => {
        if (!e.isPrimary) return;
        dragging = true;
        moved = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
      };
      const onPointerMove = (e) => {
        if (!dragging || !e.isPrimary) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.hypot(dx, dy) > 5) moved = true;
        yawOffset = Math.max(-0.55, Math.min(0.55, yawOffset - dx * 0.004));
        pitchOffset = Math.max(-0.22, Math.min(0.28, pitchOffset + dy * 0.003));
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        needsRender = true;
      };
      const onPointerCancel = () => { dragging = false; };
      const onPointerUp = (e) => {
        if (!dragging || !e.isPrimary) return;
        dragging = false;
        if (moved) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const mouse = new T.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hit = raycaster.intersectObjects(pickables, false)[0];
        if (hit && typeof hit.object.userData.exhibitIdx === 'number') {
          selectExhibit(hit.object.userData.exhibitIdx);
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);

      const onResize = () => {
        if (!dlg.isConnected) return;
        const w = stageEl.clientWidth || window.innerWidth;
        const h = stageEl.clientHeight || window.innerHeight;
        if (w <= 0 || h <= 0) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        focusExhibit(activeIdx);
        needsRender = true;
      };
      window.addEventListener('resize', onResize);

      threeState = {
        focusExhibit,
        dispose() {
          renderer.domElement.removeEventListener('pointerdown', onPointerDown);
          renderer.domElement.removeEventListener('webglcontextlost', onCtxLost);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerCancel);
          window.removeEventListener('resize', onResize);
          hallAtmosphere?.dispose?.();
          floorGeo.dispose(); floorMat.dispose();
          wallGeo.dispose(); wallMat.dispose();
          baseboardGeo.dispose();
          brassMat.dispose(); darkMarbleMat.dispose(); frameMetalMat.dispose();
          for (const g of Object.values(sharedGeos)) g.dispose();
          for (const m of localMaterials) m.dispose();
          for (const t of loadedTextures) t.dispose();
          marbleTex.map.dispose();
          marbleTex.roughnessMap.dispose();
          wallTex.dispose();
          envRT?.dispose?.();
          renderer.dispose();
        }
      };

      const startTime = performance.now();
      let lastFrame = startTime;
      const animate = (now) => {
        if (!dlg.isConnected) return;
        rafId = requestAnimationFrame(animate);
        if (document.hidden || !lightboxEl.hidden) { lastFrame = now; return; }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) * 0.001));
        lastFrame = now;
        const elapsed = (now - startTime) * 0.001;
        if (hasAnimatedAtmo) hallAtmosphere?.update?.(elapsed);
        const desiredX = targetCam.x + focusRightX * Math.sin(yawOffset) * 2.1;
        const desiredY = targetCam.y + pitchOffset * 1.5;
        const desiredZ = targetCam.z + focusRightZ * Math.sin(yawOffset) * 2.1;
        const k = 1 - Math.exp(-5.0 * dt);
        const distCam = Math.hypot(desiredX - camera.position.x, desiredY - camera.position.y, desiredZ - camera.position.z);
        const distTgt = currentTarget.distanceTo(targetPos);
        const settled = distCam < 0.004 && distTgt < 0.004;
        if (!settled) {
          camera.position.x += (desiredX - camera.position.x) * k;
          camera.position.y += (desiredY - camera.position.y) * k;
          camera.position.z += (desiredZ - camera.position.z) * k;
          currentTarget.lerp(targetPos, Math.min(1, k * 1.15));
          camera.lookAt(currentTarget);
        }
        if (hasAnimatedAtmo || !settled || needsRender) {
          needsRender = false;
          renderer.render(scene, camera);
        }
      };
      rafId = requestAnimationFrame(animate);
    } catch (_) {
      stageEl.style.background = `radial-gradient(circle at 32% 40%, color-mix(in srgb, ${expo.accent} 22%, #09121d), #070d14 75%)`;
    }
  }

  const cleanup = () => {
    stopGuidedTour();
    if (rafId) cancelAnimationFrame(rafId);
    narrator.stop(true);
    narrator.destroy?.();
    threeState?.dispose?.();
    dlg.remove();
    onClose?.();
  };

  const relatedHallBtn = dlg.querySelector('#ceRelatedHallBtn');
  if (relatedHallBtn && onOpenRelatedHall) {
    relatedHallBtn.onclick = () => { dlg.close(); onOpenRelatedHall(); };
  }
  dlg.querySelector('#ceCloseBtn').onclick = () => dlg.close();
  dlg.addEventListener('cancel', (e) => {
    if (!lightboxEl.hidden) {
      e.preventDefault();
      closeLightbox();
    }
  });
  dlg.addEventListener('close', cleanup);
  dlg.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!lightboxEl.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLightbox(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); selectExhibit(nextVisibleExhibit(1)); syncLightboxContent(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); selectExhibit(nextVisibleExhibit(-1)); syncLightboxContent(); }
      return;
    }
    if (e.key === 'ArrowRight') { e.preventDefault(); selectExhibit(nextVisibleExhibit(1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); selectExhibit(nextVisibleExhibit(-1)); }
    else if (e.key === 's' || e.key === 'S') { e.preventDefault(); toggleNarration(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); toggleGuidedTour(); }
  });

  selectExhibit(startIdx, { stopAudio: false });
  document.body.append(dlg);
  dlg.showModal();
  init3DGallery();
  return true;
}
