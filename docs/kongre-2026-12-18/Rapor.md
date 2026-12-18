# TYMM Sanal Fizik Laboratuarı · İnceleme kongresi

> **Düzeltme sonrası kontrol · 9.46.101**  
> Aşağıdaki rapor ve CSV, 9.46.100 incelemesinin tarihsel kaydıdır. 9.46.101 sürümünde 15 birim ve regresyon testi dosyası, üç Chrome test dosyası ve dağıtım kontrolü geçti. Normal çevrimdışı açılışta ve ESM giriş paketi test önbelleğinden çıkarıldığında 184 deneyde görev içeriği ve ölçüm kaydı doğrulandı. Portfolyo ve ders planı için depolama hatası Chrome'da yeniden üretildi. Portfolyo, hata sırasında indirme uyarısı verdi ve tekrar denemede kaydedildi. AccessLint ana sayfa ve FİZ.10.3.1 bağlantısı taramalarında ihlal bildirmedi. Dört paketin SHA-256 özetleri ve her birindeki 946 uygulama dosyası doğrulandı. Android APK derlemesi, işletim sistemlerinde kurulum ve ekran okuyucuyla kullanım henüz doğrulanmadı.

## İlk inceleme

18 Aralık 2026 · Web 9.46.100 · 99e02e5 tabanlı çalışma klasörü · [184 deneyin sonuçları](Deneyler.csv)

**Karar — Geniş dağıtımı erteleyin.** Öğrenci çalışmasının kaybolabilmesi, iki deneyde ölçümün yanlış yorumlanması ve on deneyde boş görev modu sınıf kullanımını doğrudan etkiliyor. Dağıtım kontrolü de başarısız. Buna karşılık normal çevrimdışı açılışta 184 deneyin tamamında ölçüm satırı eklenebildi.

Üç uzman ajan fizik ve öğretim tasarımı, uygulama ve veri yönetimi, platform ve dağıtım alanlarını inceledi. Koordinatör ajan depo, test, tarayıcı, erişilebilirlik ve medya kontrollerini yürüttü. Bulgular yerel çalışma kopyasına ait. Başlangıçta 110 değişiklik, 7 silme ve 40 izlenmeyen Git girdisi vardı. [Önceki inceleme](../denetim-2026-12-17/Duzeltmeler.md) aynı web sürümünde 174 deney içeriyor. Sürüm numarası tek başına bu iki içeriği ayırt etmiyor.

## Son kaynak kontrolü · İki çizim hatası

İnceleme sürerken çalışma klasöründe ek düzenlemeler yapıldı. Aşağıdaki tarayıcı, paket ve CSV sonuçları ilk ölçümdeki 9.46.100 paketine aittir. Son kontrolde kaynak koddan bellekte üretilen tarayıcı paketi disktekinden farklıydı. Bu sırada npm test ilk dosyada 182/184 sonucuyla durdu. Ayrı çalıştırılan katalog testi yine geçti.

**Yayın önceliği.** FİZ.11.1.10 [eğimli velodrom](../../src/sims/grade11/extra_tymm_a.js#L1195) ve FİZ.11.2.10 [manyetik akı](../../src/sims/grade11/extra_tymm_a.js#L3009) çizimlerinde `lerp is not defined` hatası alındı. [Matematik modülündeki işlev](../../src/core/math.js#L33) ilgili dosyanın içe aktarımında eksikti. Kaynak sabitlenince işlevi içe aktarıp iki çizimi, tam test dizisini ve yeniden üretilmiş paketi kontrol edin.

## İlk ölçümün doğrulama sonuçları

| Sınıf | Deney | Senaryo | Ölçüm | Canlı grafik kontrolü | Görev öğesi bulunan |
|---|---:|---:|---:|---:|---:|
| 9 | 43 | 1.542 | 7.710 | 7.525 | 40 |
| 10 | 41 | 1.173 | 5.865 | 5.785 | 39 |
| 11 | 59 | 2.087 | 10.435 | 10.242 | 55 |
| 12 | 41 | 1.224 | 6.120 | 5.990 | 40 |
| Toplam | 184 | 6.026 | 30.130 | 29.542 | 174 |

- Node 24.20.0 ile `npm test` kapsamındaki 15 dosya geçti. 335 dinamik soru, 31 şehir kontrolü, serbest laboratuvar, QR, ölçüm araçları ve portfolyo senaryoları dahil. [Katalog testi](../../tests/verify_catalogue.mjs#L61) ön ayarları, sınırları ve rastgele girişleri tarıyor. Canlı noktanın modelle uyumu aynı modeldeki fizik hatalarını veya eğrinin geri kalanını tek başına doğrulayamıyor.
- `npm run check:version` geçti. Geçici kopyada `npm run build` sonrasında vendor içeriği mevcut dosyalarla birebir eşleşti. `node tests/verify_deployment.mjs` derlemeden önce ve sonra aynı satırda durdu.
- Chrome'da `npm run test:browser` ilk dosyayı geçti. İkinci dosyada 7. testte durdu. Üçüncü dosya `node tests/test_mirror_phet_screens.mjs` ayrıca çalıştırıldı ve geçti. İlk dosyada iki sekmeli sınıf raporu, telefon, tahta, 2B/3B geçiş, çevrimdışı açılış ve ses sınandı. İkinci dosyanın hata sonrasındaki adımları belirsiz.
- Ek Playwright taramasında her deney uygulamanın test girişinden 2B yüklendi. Görev modu açılıp kart, çalışma sayfası veya proje anahtarı arandı. Aynı tarama servis çalışanı hazır olduktan sonra ağ kapatılıp sayfa yenilenerek tekrarlandı. Simülasyona dönülüp Tek adım ve Ölçümü kaydet düğmeleri çalıştırıldı. Etkin kod ve satır artışı doğrulandı. CSV'deki görev sütunu DOM'da öğe varlığını gösterir. Görevin çözülebilirliği ve tüm 3B sahnelerin görüntü kalitesi ayrıca değerlendirilmelidir.

## Yayın öncesi öncelikler

### 1 · Öğrenci kaydı başarısızken başarı bildiriliyor

**Doğrulandı.** [Portfolyo deposunda](../../src/core/science_fair.js#L38) yazma hatası yakalanıyor ancak [teslim işlemi](../../src/core/science_fair.js#L69) başarılı dönüyor. Depolama kotası hatası taklit edildiğinde sayaç 1 oldu, depo yeniden açılınca 0'a düştü. [Çalışma sayfası](../../src/core/study_sheet.js#L301) kayıt sonucunu anında göstermeli. [Ders planı](../../src/core/app.js#L587) da yazma sonucunu beklemeden bildirim veriyor.

Kayıt sonucunu arayüze döndürün, kaydedilemeyen taslağı bellekte tutup indirme sunun. Kabul testi, yazma engelliyken başarı mesajı çıkmaması ve tekrar denemede aynı kaydın bir kez kalıcılaşmasıdır.

### 2 · On deneyin görev modu boş

**İki taramada doğrulandı.** [Tarayıcı testinde](../../tests/test_inspector_and_themes.mjs#L378) ilk hata kumpasta. [Görev araması](../../src/core/socratic_missions.js#L3291) kodu eşleştiremeyince [kart oluşturma](../../src/core/app.js#L2149) erken dönüyor. Aşağıdaki deneylerde alternatif çalışma sayfası da oluşmadı.

| Sınıf | Etkilenen deney kodları |
|---|---|
| 9 | FİZ.9.2.1-kumpas, FİZ.9.2.6-destek, FİZ.9.4.3-destek |
| 10 | FİZ.10.2.1-destek, FİZ.10.3.2-destek |
| 11 | FİZ.11.1.2-destek, FİZ.11.2.11-ozinduksiyon, FİZ.11.3.1-golge, FİZ.11.3.5-destek |
| 12 | FİZ.12.4.7-rutherford |

Her biri için gözlenebilir başarı koşulu ve ölçüme dayalı geri bildirim ekleyin. Yeni katalog kaydını görev veya çalışma sayfası eşleşmesine bağlayın. Kabul için 184 kartın varlığını, on yeni görevde yanlış ve doğru ölçüme verilen yanıtı sınayın.

### 3 · Özindüksiyonda anahtar akımı yapay olarak yükseltiyor

**Sayısal olarak doğrulandı.** 2 H, 8 Ω, 12 V devrede model zamanı 0,05 s iken akım yaklaşık 0,27 A. Anahtar açıldığında [alt sınır](../../src/sims/grade11/self_induction_shadow.js#L208) akımı 1,38 A'ya yükseltiyor. Zaman penceresi dolduğunda açık anahtarda akım tekrar başlatılıyor. Anahtarlama anında önceki akımı koruyun. Tekrarı kullanıcının başlatmasını sağlayın. Erken ve geç anahtarlamada akım sürekliliğini ve sonrasındaki azalmayı sınayın.

### 4 · Rutherford sayacı anlatımla çelişiyor

**Sayısal olarak doğrulandı.** [Metin](../../src/sims/grade12/rutherford_scattering.js#L99) binde birden söz ediyor. Altın, 5,5 MeV, sabit tohum ve 80.000 adet 1/60 saniyelik adımda 9.995 taneciğin 1.013'ü geri saçıldı (%10,1). [Yakın geçişleri sıklaştıran örnekleme](../../src/sims/grade12/rutherford_scattering.js#L178) sayaca doğrudan yansıyor. Binde bir değeri burada uygulamanın kendi iddiasıdır. Deney koşullarından bağımsız bir referans oran olarak alınmamalı.

Görsel örneklemeyi açıklayın, nicel sayaç için uygun ağırlıklandırma veya ayrı örneklem kullanın. Thomson seçeneğinde modelin yaklaşık 1,72° üst sınırı ile [grafiğin](../../src/sims/grade12/rutherford_scattering.js#L215) 20°'deki 0,9 değeri de uyuşmuyor. Histogramı aynı modelin örnekleriyle karşılaştırın.

### 5 · Çevrimdışı yedek yol ve teslim kontrolleri

**Doğrulandı.** [Dağıtım testi](../../tests/verify_deployment.mjs#L35) ile esbuild bağımlılık grafiği karşılaştırıldığında [önbellek listesinde](../../sw.js#L6) beş modül eksik.

- src/sims/grade9/physics_six_worlds.js
- src/sims/grade9/unit1_alternatives.js
- src/sims/grade9/caliper_micrometer.js
- src/sims/grade11/self_induction_shadow.js
- src/sims/grade12/rutherford_scattering.js

[ESM paketi](../../sw.js#L265) ayrı önbelleğe alındığı için normal yol geçti. [Kaynak modüle dönüş](../../index.html#L1091) gerektiğinde bu beş dosyanın çevrimdışı bulunması garanti edilmiyor. Geçici olarak beş girdinin eklenmesiyle dağıtım testi geçti. Listeyi derleme grafiğinden üretin, sürümü artırın ve önceki önbellekten yükseltmeyi sınayın. [Test iş akışı](../../.github/workflows/tests.yml#L19) dağıtım testini çalıştırıyor. [Paket üretimi](../../.github/workflows/build-apps.yml#L19) bu sonuca bağlı değil. İki iş akışında tarayıcı ve dağıtım testlerini ortak yayın koşulu yapın.

## İkinci öncelik

| Alan | Kanıt ve etki | Kabul ölçütü |
|---|---|---|
| [Mikrometre](../../src/sims/grade9/caliper_micrometer.js#L37) | 2,73 mm tel, 2,74 mm açıklıkta sıkıştırılmış sayılıyor. 0,015 mm tolerans çözünürlüğü aşıyor. | Bir adım boşlukta temas bildirilmemeli veya çene temas anında doğru değere oturmalı. |
| [Serbest düşme](../../src/sims/grade10/kinematics.js#L999) | 15 m ve 10 m/s² ile çarpma 1,73 s, hız 17,32 m/s. Eğri 2 s için 20 m/s üretiyor. | Canlı ve kaydedilmiş eğri uçuş sonunda kesilmeli. |
| [Kanıt zinciri](../../src/core/science_fair.js#L69) | 10.1 projesinde A1 kanıtı B2 ile değişince ikinci istasyonun A1 atfı geçerli kaldı. | Bağlı istasyonları tekrar doğrulayın ve geçersiz atfı işaretleyin. |
| [Kronometre](../../src/core/app.js#L2945) | 5 s'de tur, 2 s'ye dönüş, 3 s'de tur işlemi eski tur referansı nedeniyle 0 veriyor. | Tur geçmişi ve gösterge zaman çizelgesiyle birlikte geri dönmeli. |
| [Ekran geçişi](../../src/core/app.js#L2939) | FİZ.11.3.2 yansıma → görüntü → geri sar akışında model yansımaya dönüyor. Sekme ve kontrollerin eşleşmesi kod incelemesinde riskli. | Tarayıcıda seçili sekme, kontrol listesi ve grafiği modelle karşılaştırın. |

184 modelde varsayılan durumda 100 adım sonrasında zaman çizelgesinden geri yüklenen ölçümlerin JSON çıktısı eşleşti. Bu kontrol aynı ekrandaki sayısal durumu kapsıyor.

## Platform, medya ve bakım

- **Windows · yüksek risk, statik inceleme.** [Başlatıcı](../../scripts/build_windows.py#L45) her çalıştırmada serbest port seçiyor. Port değişince tarayıcı eski ders planı ve geçmişin bulunduğu depoya erişemez. Sabit yerel adres ve tek örnek kontrolü kullanın. Aynı profilde iki açılış arasında kayıtların göründüğünü sınayın.
- **Android · statik inceleme.** [Sürüm hesabı](../../scripts/build_android.py#L296) 9.46.100 ve 9.47.0 için 94700 üretiyor. Benzersiz artan kod kullanın. [WebView](../../scripts/build_android.py#L219) dosya seçimi ve kamera izni için özel akış içermiyor. Video içe aktarma, atölye JSON yükleme ve kamerayı cihazda sınayın. Temiz klonda Android Studio öncesi web içeriğini hazırlayan npm run build:android adımı kılavuza eklenmeli.
- **Paketler.** Yerel dist ve [Android projesi](../../android/app/build.gradle.kts#L15) 9.46.99. İzole kopyada npm run build:apps ile 9.46.100 Pardus deb ve tar.gz, Windows ZIP ve Android proje ZIP dosyaları üretildi. Dördünün SHA-256 özeti doğrulandı. APK derleme, işletim sistemlerine kurulum, macOS başlatıcısı, gerçek cihaz sensörleri ve canlı Vercel yayını sınanmadı.
- **Ses ve belgeler.** 636 medya özeti diskteki içerikle eşleşti. Her iki ses için 184'er deney dosyası ve 9 ana sayfa kaydı mevcut. [README](../../README.md#L35), [Android](../../scripts/build_android.py#L257) ve [Pardus](../../scripts/build_pardus.py#L393) açıklamalarında 174 kalmış. Sayıyı katalogdan üretin. README yerel bağlantı hedefleri mevcut. Kayıtların tamamının telaffuz ve içerik doğruluğu dinlenerek incelenmedi.
- **Mimari.** Giriş HTML → ESM veya yerel paket → app.js → sınıf kayıtları → init/update/measure → çizim, grafik ve kayıt. app.js 6.022, sandbox_lab.js 7.819 satır. İlk ayrıştırma adayı, ekran geçişi ile geri sarma sırasında yinelenen durum güncellemeleri. 3,7 MiB ESM giriş dosyasına ek olarak çevrimdışı listede yaklaşık 9,5 MB kaynak kod var. Başlangıç indirmesini ölçerken tarayıcı önbelleği ve servis çalışanı kurulumunu ayrı izleyin. Gerçek ağda hız veya kare süresi ölçülmedi.
- **Veri ve kaynaklar.** Portfolyo varsayılan olarak sekme oturumuna yazılıyor. Kalıcı seçimde aynı profili kullanan başka öğrenciler çalışmayı görebilir. Ortak cihazda saklama seçimi, temizleme ve yeniden açma birlikte sınanmalı. [Kaynaklar](../../CREDITS.md) model, portre ve yazı tipi kayıtlarına yönlendiriyor. Harici lisans koşulları ve resmî müfredatın tüm kazanımları bağımsız olarak doğrulanmadı.

## Erişilebilirlik ve arayüz

WCAG 2.2 AA hedefiyle HTML, Canvas ve WebGL tabanlı uygulamada ana sayfa ve FİZ.10.3.1 bağlantısı örneklendi. AccessLint iki URL'de aynı dört işareti verdi. İkinci bağlantıda deney metni bekleme süresinde doğrulanamadı. Sonuçlar ortak sayfa yapısıyla sınırlı.

- **Orta, inceleme gerekli.** [guideReader](../../index.html#L940) için yinelenen bölge adı bildirildi. Açık yönergede iki bölgenin aynı anda erişilebilirlik ağacında yer alıp almadığını denetleyin.
- **Düşük, kaynakta doğrulandı.** [stageToolRail](../../index.html#L445) ve [catalogDrawer](../../index.html#L782) aside öğelerine araç çubuğu ve diyalog rolleri atanmış. Uygun kapsayıcı kullanın ve klavye odağını yeniden sınayın.
- **Düşük, dinamik durum.** [modeExperiment](../../index.html#L897) başlangıçta boş. [Seçim sırasında dolduruluyor](../../src/core/app.js#L1916). Açık diyalogda başlığın okunması değerlendirilmeli.

375, 768 ve 1440 piksel genişlikte ana sayfanın belge genişliği ekranı aşmadı. İlk altı Tab adımı marka, deney dolabı, müze, atölye, görevler ve temaya ulaştı. Telefon defteri odağı ve ayna klavye kısayolu testleri geçti. WCAG 1.3.1, 1.4.10, 2.1.1, 2.4.3 ve 4.1.2 için tam uygunluk belirsiz. Diğer ölçütler kapsam dışında. NVDA ve Chrome, VoiceOver ve Safari ile deney seçimi, ölçüm, görev, portfolyo ve çıkışın tamamı insan değerlendirmesi gerektiriyor. Rastgele sayfa seçimi ve görsel referans karşılaştırması yapılmadı.

## Yeniden kontrol sırası

1. Depolama hatası, anahtarlama ve saçılma için bağımsız beklenen sonuçları testlere ekleyin.
2. On görev eşleşmesini tamamlayıp tüm tarayıcı dizisini baştan çalıştırın.
3. Önbellek listesini ve sürümü yenileyin. Temiz kurulum, yükseltme ve kaynak yedeğini ağ kapalıyken sınayın.
4. Paketlerin aynı kaynaktan üretildiğini doğrulayın. Windows'ta iki açılış, Android'de dosya seçimi ve Pardus'ta kurulum kontrolünden sonra dağıtım kararını yenileyin.
