# Fizik Stüdyo ilk inceleme raporu

> Bu belge düzeltmelerden önceki durumu anlatır. Güncel sonuçlar için [9.46.41 düzeltme ve doğrulama raporuna](duzeltmeler.md) bakın.

13 Aralık 2026 · 9.46.39 · Git tabanı `a5c074d` ve inceleme sırasındaki yerel değişiklikler

**Yayın önerisi** Öğrenciye yanlış fiziksel sonuç veren 13 yüksek öncelikli bulgu giderilip yeniden sınanana kadar bu sürümün sınıf genelinde dağıtımını erteleyin. Özellikle geri sarma, enerji çubukları ve ölçümle çelişen grafikler, öğrencinin doğru gözlemden yanlış sonuç çıkarmasına yol açabiliyor.

## Projenin amacı ve inceleme ölçütü

Fizik Stüdyo, 9–12. sınıf öğrencisine deney kurma, tahmin yürütme, değişkenleri kontrol etme ve gözlemini kanıtla açıklama olanağı veriyor. Keşif, şehir ve müze öğrenciyi bir fizik sorusuna yönlendiriyor. Katalogdaki düzenek, serbest laboratuvar ve 2B/3B görünümler o soruyu farklı yollarla sınamaya yarıyor. Öğretmen aynı süreci sınıf oylaması, akıllı tahta, ölçüm tablosu ve deney föyüyle yönetiyor.

Bu nedenle ana ölçütümüz, **aynı deney koşullarının her gösterimde aynı fiziksel sonucu vermesi** oldu. Öğrencinin bir kareye döndüğünde aynı veriyi okuyabilmesini, deney yönergesini sesli de eksiksiz alabilmesini ve öğretmenin sınıfın gerçek yanıtlarını raporlayabilmesini ayrıca kontrol ettik.

## Bulguların dizini

| Uzmanlık ve ayrıntılı rapor | P1 | P2 | P3 | Toplam |
| --- | ---: | ---: | ---: | ---: |
| [Deney akışı, araçlar ve tarayıcı testleri](deney-akisi.md) | 3 | 6 | 0 | 9 |
| [Fizik, çözümler ve öğrenme görevleri](fizik.md) | 4 | 5 | 0 | 9 |
| [Serbest laboratuvar, keşif ve 3B mekânlar](laboratuvar.md) | 5 | 6 | 0 | 11 |
| [Dağıtım, çevrimdışı kullanım ve ses](dagitim.md) | 1 | 4 | 2 | 7 |
| **Toplam** | **13** | **21** | **2** | **36** |

P1 yanlış öğretim sonucu veya temel deney işlevinin kaybı, P2 belirli bir akışın ya da doğrulama sürecinin bozulması, P3 daha dar kapsamlı bilgi ve uyumluluk hatasıdır. Sayılar bulgu başlıklarını gösterir. Örneğin 17 deneyde tekrarlanan geri sarma hatası tek başlıktır. A08, A09 ve D05 test ve teslim altyapısına aittir.

## Önce giderilmesi gereken 13 bulgu

| Kimlik | Gözlenen sonuç | Düzeltmenin kabul koşulu |
| --- | --- | --- |
| A01 | Geri sarma 17 deneyde ölçümü sıfırlıyor. | Aynı kare ve devamındaki ölçümler ilk oynatmayla eşleşir. |
| A02 | 64,8° açı 64,8 J ısı gösteriyor. | Enerji paneli yalnız tanımlı enerji bileşenlerini kullanır. |
| A03 | Işık kapısı 12 m ilerleyen aracı 0 m'de görüyor. | Kapı geçişlerinden hesaplanan hız 12 m/s olur. |
| F01 | Elmas 2,42 etiketiyle 2,00 uyguluyor. | Etiket, denetim ve modelin kullandığı değer aynıdır. |
| F02 | Newton'ın üçüncü yasasında Atwood çözümü çıkıyor. | İki ivmenin büyüklüğü örnek ayarlarda 6,25 ve 10 m/s² olur. |
| F03 | Yeniden başlatılan düşmede çözüm eski zamanı kullanıyor. | Sıfır anında ölçüm ve çözüm 0 m/s verir. |
| F04 | Denizaltı 1,1 m derinlikteyken çözüm 10 m kullanıyor. | Kuvvet hesabı o andaki derinliği kullanır. |
| L01 | Kaynaksız RC devresinde gerilim büyüyor ve işaret değiştiriyor. | 25, 30 ve 60 kare/s hızlarında boşalma kararlı ve tek yönlüdür. |
| L02 | Yüklü kondansatörde pil yoksa kayıt kapalı. | Boşalma tek başına ölçülüp kaydedilir. |
| L03 | Son gerilim geçmiş örneklerin üzerine yazılıyor. | Her elemanın her örneği kendi anındaki değeri korur. |
| L04 | Çinko grafiği sodyum değerini kullanıyor. | 400 nm ışıkta çinko grafiği ve ölçüm emisyon olmadığını gösterir. |
| L05 | Akımsız telin grafiğinde manyetik alan var. | Prob ve grafik aynı noktada sıfır gösterir. |
| D01 | Yerel seslendirme 180° bilgisini “1” ile kesebiliyor. | Uzun yönergeler sayıları ve birimleriyle eksiksiz okunur. |

## Ekip kararları ve düzeltme sırası

1. **Ölçüm ve fizik.** Fizik ve laboratuvar uzmanlarının karşılaştırmasında grafiklerin bazıları kendi sabitleriyle hesap yapıyordu. Ölçüm, grafik, çözüm ve araçların aynı deney durumunu kullanmasında uzlaştık. Her model için bağımsız sayısal örnek de gerekli. Aynı yanlış hesabı paylaşan iki yüzey birbiriyle tutarlı görünebilir. L01 için ayrıca zaman adımına dayanıklı devre çözümü gerekiyor.
2. **Zaman ve kayıt.** Deney akışı ve fizik incelemesinde A01 ile F03'ü birlikte değerlendirdik. Kayıt sırasını, deneyin yerel saatini ve öğrenme ilerlemesini ayrı tutun. Geri yükleme sırasında parametre değişikliği tetiklemeyin. A04'teki doğru yanıt kümeleri ve L03'teki geçmiş örnekler için ayrı testler ekleyin.
3. **Öğretim ve erişim.** Soru, görev ve yönlendirmeleri ekranda seçilebilen değişkenlerle ve gerçek hedeflerle sınayın. Dağıtım ve ses incelemesinin tespit ettiği kesilme, görsel yönergeyi takip edemeyen öğrencinin aldığı bilgiyi değiştiriyor. D01'i ilk düzeltme grubuna aldık. A06 ve A07 için öğretmen ve öğrenci akışlarını ayrı ayrı sınayın.
4. **Test ve teslim.** A08, A09 ve D05'i düzeltme çalışmalarının başında ele alın. Ardından P1 örneklerini kalıcı testlere ekleyin. D03 ve D04 için bir önceki sürümden güncelleme, kesilen indirme ve çevrimdışı yeniden açma senaryolarını birlikte sınayın.

## Doğrulama kaydı

- Katalogda 174 benzersiz deney var. Sınıf dağılımı sırasıyla 40, 39, 55 ve 40. 174 serbest laboratuvar önayarı başlangıç doğrulamasından geçti.
- `npm run check:version`, `npm test` ve `node tests/verify_deployment.mjs` geçti. Mevcut testler 5.723 senaryo, 28.615 ölçüm, 27.342 canlı grafik kontrolü, 303 dinamik soru ve 27 şehir kontrolü bildirdi. Ek sınır taramaları fizik raporunda.
- **Özgün `npm run test:browser` başarısız.** İlk paket 3B beklemesinde durdu. Geçici kopyada bekleme uzatılınca 3B denetimleri geçti, 9. senaryo tablo beklentisinde durdu. Doğru tablo düğmesiyle ayrı çalıştırılan 9–13. senaryolar geçti. Bunlar arasında katalogda veriyi koruma, akıllı tahta, telefon boyutunda grafik, klavye odağı ve çevrimdışı açılış var. Tema ve panel paketi ile ayna ekranları paketi bağımsız çalıştırıldığında başarı bildirdi. Projedeki test dosyaları değiştirilmedi.
- Chrome'da ek kontroller A01, A02 ve F01'i doğruladı. Serbest düşmede tek geri adım 40 m yerine 45 m gösterdi. Enerji paneli 64,8 J ısı yazdı. Görünür Elmas düğmesinin değeri 2 idi. A06 iki sekmede, A07 odaklanmış düğmeye klavye olayı gönderilerek tekrarlandı.
- 174 deneyin ilk 3B kurulumunda kısmen taklit edilmiş tarayıcı ortamı kullanıldı. Her cihazın GPU çıktısı, fiziksel sensörler, WebXR, ekran okuyucular, gerçek Pardus kurulumu, tüm ses kayıtlarının içeriği ve resmî müfredatın madde madde uyumu doğrulanmadı. İnceleme, bu alanlarda hata bulunmadığı anlamına gelmez.

## Tekrar araçları

Proje kökünde `node inceleme/zaman-cizelgesi.mjs` ile geri yüklemede değişen satırları, `node inceleme/enerji.mjs` ile enerji bileşenlerini ve kaynak ölçümleri okuyabilirsiniz. Bu iki betik gözlem çıktısı üretir. Çıkış kodu hatasızlık göstergesi değildir. [Laboratuvar raporunun](laboratuvar.md) sonunda sayısal tekrar komutu bulunuyor.
