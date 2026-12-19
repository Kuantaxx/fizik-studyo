# Fizik Stüdyo 9.46.106 · 170 deneyde 2B ve 3B karşılaştırması

Önceki çalışmada 3B düzenek eklenen 14 deney bu tablonun dışında. Kalan 170 deneyin 180 ekranında her iki görünüm de incelendi. Aynı fiziksel durumdan alınan eşleştirilmiş görüntüler [çevrimdışı galeride](../dist/deneyler-9.46.106.html), ekran başına sonuçlar [CSV dosyasında](sahne-denetimi-9.46.106.csv) yer alıyor.

| Sınıf | Deney | Ekran | Senaryo | Ek fizik veya düzenek testi bulunan ekran |
|---|---:|---:|---:|---:|
| 9 | 36 | 36 | 893 | 15 |
| 10 | 39 | 39 | 928 | 15 |
| 11 | 55 | 64 | 1.504 | 24 |
| 12 | 40 | 41 | 968 | 14 |
| **Toplam** | **170** | **180** | **4.293** | **68** |

## Bulunan ve düzeltilen başlıca sorunlar

| Deney veya konu | Sorun ve düzeltme |
|---|---|
| 9.2.7 · Lunapark | Gondolun salınımı, yaylı kabin ve yuvarlanan tekerleğin fazı iki görünümde ayrışıyordu. Ortak deney zamanı ve ekran genişliğinden bağımsız çevrim kullanıldı. |
| 9.3.5-tasirma | Çizim, birikmiş sıvı hacmini değiştiriyordu. Batma payı, taşan hacim, kaldırma kuvveti ve iki terazi tek hesapta birleştirildi. Cisim geri çekildiğinde toplama kabındaki su korunuyor. |
| 10.1.1-destek ve 10.1.3-zengin · Hareket grafikleri | Animasyon ilerlerken 3B düzenek ve ölçümler seçili saniyede kalabiliyordu. Bisiklet, iki araç, zaman işareti ve ölçümler aynı anı kullanıyor. |
| 10.2.3 ve 10.2.5 · Enerji | Hidroelektrik ve termik üretim için ayrı düzenekler eklendi. Elektrikli ısıtıcı, yük seçimi ve günlük enerji göstergesi ölçümlerle eşleştirildi. |
| 10.3.7 · Kaçak akım | Koruma açıldıktan sonra rotorun önceki konumu kalabiliyordu. Durum geri yüklendiğinde rotor ve kaçak akım göstergesi yeniden hesaplanıyor. |
| 10.4.2-destek ve 10.4.4-girisim · Dalgalar | 12 cm cetvel, sabit referans eğrisi ve hareketli dalga aynı ölçeğe bağlandı. Yay atmalarının yönü, genişliği, çakışma zamanı ve orta nokta uzanımı iki görünüm ve grafik için ortaklaştırıldı. |
| 10.4.5, 12.3.1 ve 12.3.2 · Su dalgaları | Havuz genişliğine düşen dalga sayısı, kırılma sınırındaki faz, dalga boyu ve prob yüksekliği karşılaştırıldı. Eski kayıtlarda doğrudan verilen dalga boyu da destekleniyor. |
| 11.1 ve 11.2 · Mekanik ve elektromıknatıs | Düşey hareket, sürtünme ve yatay virajda kullanılan değişkenler düzeltildi. Vinç yükünün genişliği ve kaldırılma hareketi ile röle kolunun konumu ilgili deney durumuna bağlandı. |
| 11.3 · Optik | Işınlar ve saydam yüzeyler için koyu ızgaralı panolar eklendi. Pano arka açıdan düzeneği kapatmıyor. |
| 12.1.3-zengin · Balistik sarkaç | Çarpışma daha önce 2B'de 0,72 s, 3B'de 0,45 s anında oluyordu. İki görünüm 0,72 s anında birleşiyor. Çarpışma sonrasındaki sönümsüz salınım doğrusal olmayan sarkaç denklemiyle hesaplanıyor. |
| 12.1.5 · Yuvarlanma | Dört gövdenin yarıçapı ve temas yüksekliği düzeltildi. Kütleyi gösteren göbek ve dönüşü izlemek için işaret eklendi. |
| 12.4.1 · Modern fizik | Ayrıntılı görünüm ve fotoelektrik eşik çizgisi seçilen metale bağlandı. |
| Kadraj ve okunabilirlik | Kamera ayarını atlayan sahneler düzeltildi. Ekran kenarlarında kesilen göstergeler, göstergeyi kapatan direkler ve bisiklet, takip, Ohm yasası deneylerindeki gösterge çakışmaları giderildi. |

## Testlerin kapsamı

- 180 ekranın her birinde sahneye bağlanan bir 3B bileşen ve başlangıç ölçümleri kontrol edildi. Kontrollerin sınırları, seçenekler, hazır ayarlar, farklı zamanlar, duraklatma, ilk duruma dönüş ve dar görünüm denendi. 2B çizim komutları, 3B koordinatlar, ölçümler ve görüntüleme hataları izlendi.
- 43 adım boyunca 3B açıkken oluşan durum, aynı anda 3B sahneyi yeniden kurarak elde edilen durumla karşılaştırıldı. Rastlantısal deneylerde aynı parçacık örneği korundu. İlk duruma dönüş ve tekrar açılışta farklılık saptanmadı.
- 1× ve 2× piksel yoğunluğundaki taramalarda aynı 4.293 senaryo çalıştırıldı. Başlangıç, duraklatma ve tekrar açma gibi ek durumlar dahil tarama başına 5.733 model kontrolü yapıldı. Sayılar iki yoğunluğun toplamı değildir.
- 63 deneyin 68 ekranında seçili fiziksel büyüklükler, düzenek seçenekleri veya hareketler için ek koşullar tanımlandı. Örneğin girişimde 65 noktanın her biri iki darbenin toplamıyla, yuvarlanmada dört gövdenin konum ve açıları ayrı hesaplarla karşılaştırıldı. CSV'deki ek kontrol sütunu bu test dallarına giren durumların sayısıdır. Sıfır, o ekran için ek koşul tanımlanmadığını belirtir.
- Tüm katalogda 184 deney ve 198 ekran için 4.773 sahne senaryosu ile 594 görünüm geçişi geçti. Birim testlerinde 6.039 senaryo, 30.195 ölçüm ve 29.413 canlı grafik kontrolü geçti. Tarayıcı testleri bağlantı, çevrimdışı başlangıç, arayüz, ölçüm ve hazır ayar seçimini de kapsıyor.

## Model varsayımı ve sınırlar

Balistik sarkaçta yüksek enerjiyle tam tur mümkün olduğu için 3B düzeneğin çubuklarına karşılık gelen kütlesiz rijit askı kullanıldı. En yüksek geometrik yükselme iki askı uzunluğudur. Fazla enerji tepede kinetik enerji olarak kalır. Bu varsayım deney açıklamasında da gösteriliyor.

Görseller varsayılan ayarlarda eşzamanlı birer örnektir. Her olası parametre birleşiminin veya her denklemin bağımsız doğrulaması yapılmadı. Tarayıcı testleri Chrome ve WebGL ile yürütüldü. Windows, Pardus ve Android paketleri üretildi ve dosya bütünlüğü sınandı. Fiziksel cihazlarda işletim sistemi başına ayrı kabul testi yapılmadı. Android çıktısı proje arşividir.

## Tekrar çalıştırma

Proje kökünde `npm run build` ve `npm test` çalıştırın. Yerel HTTP sunucusu 8080 numaralı portta açıkken `npm run test:scenes` ve `npm run test:browser` komutlarını kullanın. Farklı port için `SIM_TEST_URL` değişkenini ayarlayın. Ekran başına ham JSON çıktısı için `SIM_TEST_ARTIFACTS` bir çıktı klasörünü gösterebilir.

