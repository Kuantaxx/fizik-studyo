# Fizik Stüdyo 9.46.41 · Düzeltme ve doğrulama

13 Aralık 2026 · [İlk inceleme](README.md)

Dört uzmanlık alanındaki 36 bulgu için yapılan değişiklikler aşağıda. Kimlikler ilk incelemeyle aynıdır. Her satırda önceki hatayı yeniden oluşturacak bir kontrol bulunur. İlk rapordaki satır numaraları 9.46.39 çalışma kopyasına aittir.

## Öğrencinin doğru sonuca ulaşmasını etkileyen 13 bulgu

| Kod | Düzeltilen davranış | Kontrol |
| --- | --- | --- |
| A01 | Geri yüklenen kareye parametre değişimi uygulanmıyor. Grafik ve föy varsa deneyin kendi saatini okuyor. | 174 deneyde ilk saniyedeki ölçüm ve sonraki adımlar geri dönüşten sonra tekrar karşılaştırıldı. |
| A02 | Enerji çubuğu yalnız modelin tanımladığı joule değerlerini topluyor. Elektrik enerjisi her adımda o anki güç ve süreden hesaplanıyor. | 64,8° ve 188 W ısıya dönüşmüyor. Hâl değişimi 240 kJ. İki gerilimle ardışık çalışma 18 J. |
| A03 | Kapılar modelin tanımladığı yatay konumu izliyor. Bu veriyi sağlamayan modellerde kapı kapalı. | 3 ve 9 m kapılarında 0,25 ve 0,75 s geçişlerinden 12 m/s hesaplandı. İvmeli hareket ve yatay atış da sınandı. |
| F01 | Aralık dışında kalan veya kaydırıcı adımına uymayan ortamlar yanlış değerle sunulmuyor. | Kırılma, prizma, yoğunluk ve gezegen seçenekleri denetim sınırlarıyla karşılaştırıldı. |
| F02 | Çözüm Newton yasasına ve düzeneğe göre seçiliyor. | İki cismin 25 N altındaki ivmeleri 6,25 ve 10 m/s². |
| F03 | Düşme çözümü yerel süreyi kullanıyor. | Yükseklik değişince hız ve süre sıfırdan başlıyor. |
| F04 | Çözüm denizaltının güncel derinliğini ve kaldırma kuvvetini kullanıyor. | 1,1 m örneğinde 8,03 kN. Yüzme ve taban durumları ayrıca kontrol edildi. |
| L01 | Kondansatör boşalması kararlı küçük zaman adımlarına ayrıldı. | 25, 30 ve 60 kare/s koşullarında işaret ve azalma ile analitik RC eğrisi karşılaştırıldı. |
| L02 | Pil olmadan da yüklü kondansatör ölçülebiliyor. | Radyoaktivite benzetimindeki ilk kayıt 16 V. |
| L03 | Gerilim örnekleri eleman kimliği ve örnekleme anına bağlı. | İkinci örnek ilkini değiştirmiyor, başka kondansatöre geçiş ayrı seri açıyor. |
| L04 | Grafik metal ve ışık kaynağı için ölçümle aynı hesabı kullanıyor. | Dört metal, üç dalga boyu ve sıfır ışık şiddeti sınandı. |
| L05 | Alan eğrisi probun yönü ve kaynakların bileşkesinden hesaplanıyor. | Sıfır akım, mıknatıs ve birbirini dengeleyen yükler sınandı. |
| D01 | Uzun yönergeler tam metin halinde bölünüp sırayla seslendiriliyor. | 174 metin iki parça sınırında bölünüp yeniden birleştirildi. 180° yönergesi korunuyor. |

## Diğer 23 bulgu

| Kod | Düzeltme ve kontrol |
| --- | --- |
| A04 | Geri yüklenen doğru yanıt kümesi bağımsız kopyalanıyor. İki doğru yanıt tekrar tekrar geri yüklenebiliyor. |
| A05 | Kapı taşındığında geçiş zamanları, hız ve süre temizleniyor. |
| A06 | Föy, yoklama görünümünden bağımsız olarak geçerli turun oylarını okuyor. İki sekmede yanıt ve tur sıfırlama sınanıyor. |
| A07 | Video seçim düğmesi klavyeyle kullanılabiliyor. Tuvalde oklar 1, Shift ile 10 piksel ilerletiyor. Enter ölçüm ekliyor. Düğmelerde Boşluk oynatmayı tetiklemiyor. |
| A08 | Chrome testi 3B yüklemenin sona ermesini bekleyip etkin görünümü denetliyor. Bağlantı erken kapanırsa bekleyen işlemler hata veriyor. |
| A09 | Hidrolik deneyinde grafik odağı ve tablo açılışı kendi düğmeleriyle ayrı sınanıyor. |
| F05 | Çözüm seçilen sahneyle eşleşiyor. Yıldırım ve sismik ölçüm örnekleri sınandı. |
| F06 | Altı hazır ayarın değerleri kaydırıcıyla girilebiliyor. Tüm önayarlar aralık ve adım testinden geçirildi. |
| F07 | Dinamik sorular seçilen ekranda görülebilen kontrollerle sınırlı. Gelişmiş momentum ekranında gizli parametreler sorulmuyor. |
| F08 | Vinçte iş tamamlanmadan rozet verilmiyor. Görev önce başlangıçta, sonra iş sonunda sınandı. |
| F09 | Eğik atışta 46° ve 0,5 m kabul edilmiyor. İstenen 45° ve 0 m koşulu sınandı. |
| L06 | Isı önizlemesi dört düzende 0, 10 ve 90. saniyedeki ölçümle karşılaştırıldı. |
| L07 | Paralel lazerin gövdesi cisim sayılmıyor. Gerçek cisim ve odakta tanımsız görüntü sınandı. |
| L08 | Başa alma kondansatör gerilimini ve hareketli dalga kaynaklarını geri getiriyor. Yeni genlik ayarı korunuyor. |
| L09 | Keşif bağlantıları katalogdaki gerçek başlıkları gösteriyor. Doğrudan karşılığı bulunmayan konularda ilişkili deney kendi adıyla sunuluyor. |
| L10 | Şehir ve istasyon dizilerindeki eski ve eksik kodlar değiştirildi. Listeler güncel katalogla karşılaştırıldı. |
| L11 | Direnç denetimi 1–500 Ω aralığını kapsıyor. 180 Ω ilk değerine geri dönülebiliyor. |
| D02 | Kapatılmış ses oturumunun geciken oynatma sonucu yeni bir anlatım başlatamıyor. Gecikmeli hata taklit edildi. |
| D03 | İçerik özeti eşleşen kampüs ve ses dosyaları güncellemede korunuyor. İki paket ayrı hazırlanabiliyor. Değişmiş kayıtların taşınmadığı sınandı. |
| D04 | HTML, CSS ve JavaScript aynı sürümden sunuluyor. Başarısız kurulum, çevrimdışı açma ve başarılı yükseltme sınandı. |
| D05 | CI yeni ve izlenmeyen derleme dosyalarını da denetliyor. ESM bağımlılıkları diskte izlendi. |
| D06 | README'deki sayı gerçek katalog uzunluğuyla karşılaştırılıyor. Manifest ve Pardus tanıtımından eski sayılar kaldırıldı. |
| D07 | Pardus paylaşım adresi yerel IPv4 bağlamasıyla doğrulanıyor. IPv6 ve geçersiz adresler reddediliyor. |

## Son koşu

- Birim testleri geçti. 174 deney, 5.723 senaryo, 28.615 ölçüm, 27.342 canlı grafik kontrolü ve 303 dinamik soru tarandı. Şehir denetimleri 28/28 geçti.
- Chrome’da üç tarayıcı paketi geçti. Ek iki sekmeli testte öğretmen paneli kapalıyken gelen oy föyde görüldü. Tur sıfırlanınca eski sonuç kalktı. Video izleme alanında klavyeyle bir nokta kaydedildi.
- Doğrudan dosyadan açılışta 174 deney yüklendi. Kırılma deneyinde hava, su ve cam seçenekleri göründü. Sabit hızlı harekette ışık kapısı etkinleşti.
- Sürüm, dağıtım ve çevrimdışı güncelleme kontrolleri geçti. Pardus kurulum paketi ile taşınabilir arşivin SHA-256 özetleri doğrulandı. Her paketteki 648 uygulama dosyası çalışma kopyasıyla birebir eşleşti.

## Tekrar çalıştırma

- `npm run build` ve `npm run check:version` ile tarayıcı paketlerini, medya özetlerini ve sürümü kontrol edin.
- `npm test` içinde [ölçüm araçları](../tests/verify_instruments.mjs), [fizik ve görevler](../tests/verify_fizik_fixes.mjs), [laboratuvar](../tests/verify_lab_fixes.mjs) ve [dağıtım](../tests/verify_distribution_fixes.mjs) testleri de çalışır.
- `node tests/verify_deployment.mjs` servis çalışanının iki sürümünü taklit ederek güncelleme davranışını sınar.
- Yerel sunucu çalışırken `npm run test:browser` ile Chrome senaryolarını çalıştırın. Sunucu adresi `SIM_TEST_URL` ile ayarlanabilir.
- `npm run build:pardus` ile kurulum ve taşınabilir arşivleri üretin.

## Kapsam

Hazır kayıt bulunmayan 48 deneyde yerel hizmet veya cihazın Türkçe sesi kullanılır. Harici hizmetle yeni MP3 üretilmedi. Ses sınamaları metin ve oynatma davranışını denetler. Fiziksel ses kalitesi, ekran okuyucu, gerçek sensör ve WebXR donanımı ile Pardus üzerinde kurulum ayrıca doğrulama gerektirir. Yerel CI kontrolleri uzaktaki GitHub Actions çalışmasının sonucunu göstermez.
