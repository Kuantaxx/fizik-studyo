# Fizik Stüdyosu · 3B denetimi ve 2B karşılaştırması

184 simülasyonun 198 ekranı için test edilen senaryolarda açık hata kalmadı. Başlangıçta 6 simülasyonun 7 ekranında, farklı boyut ve zamanlarda toplam 39 kez erişilemeyen tutamaç saptandı. Düzeltmeden sonra 4.743 denemede bu sorun tekrarlanmadı.

[Ekran bazında ölçümler ve önceki sonuçlar](3b-denetimi-9.46.110.csv) dosyasında her satır ayrı bir ekranı gösterir. Temas sütunları yalnızca bağımsız temas testi bulunan satırlarda doludur. Negatif boşluk, model yüzeylerinin iç içe girdiğini gösterir. Uzunluklar 3B sahne birimindedir.

| Sınıf | Çıktı kodu | Simülasyon | Ekran | Ortak senaryo | 2B kare | 3B kamera örneği | Tutamaç hatası, önce → sonra |
|---|---:|---:|---:|---:|---:|---:|---:|
| 9 | 24 | 43 | 47 | 1.217 | 791 | 423 | 9 → 0 |
| 10 | 22 | 41 | 41 | 980 | 674 | 369 | 0 → 0 |
| 11 | 33 | 59 | 68 | 1.596 | 1.082 | 612 | 30 → 0 |
| 12 | 27 | 41 | 42 | 995 | 672 | 378 | 0 → 0 |
| **Toplam** | **106** | **184** | **198** | **4.788** | **3.219** | **1.782** | **39 → 0** |

## Fizik ve görselleştirme

- **FİZ.12.1.3, itme ve momentum.** Araba boyları, tamponlar ve rayın çizim ölçeği ortak hareket modeliyle eşleştirildi. Oklar momentumun yönünü ve büyüklüğünü gösteriyor. Varsayılan senaryoda 0,8375 ve 0,8625 saniyede hesaplanan ve 3B yüzeylerden ölçülen boşluklar sırasıyla 0,086 ve 0,043 oldu. İlk temasta (0,8875 s) önceki −0,17595 değerinin yerini sıfır aldı.
- **FİZ.12.1.4, diskler ve patlama.** Disk çeperi, iz ve hız okları aynı konuma bağlandı. Merkezî çarpışmada 0,54 saniyede ölçülen −0,0525 örtüşme giderildi. İlk cisim masa sınırına ulaştığında gözlem tüm cisimler için aynı anda sonlanıyor. Bu nedenle ilgili ders gözlemi 1,7 saniyeden 1 saniyeye alındı. Beş çarpışma ve patlama seçeneği 30, 60 ve 144 Hz adımlarla momentum ve sınır açısından sınandı.
- **FİZ.9.2.4, FİZ.9.2.6 ve FİZ.11.1.4 destek ekranları.** Vektör tahtasında her kare bir birime karşılık geliyor. Gezginin hızı ve bitiş anı iki görünümde aynı. Ağırlık, normal kuvvet, çekme ve sürtünme okları ortak ölçeği kullanıyor. Yol ile yer değiştirme büyüklüğünün gösterimi ayrıştırıldı.
- **FİZ.10.2.5, enerji.** Jeotermal, biyokütle, dalga, gelgit, hidrojen yakıt hücresi, petrol, doğal gaz ve nükleer enerji için sekiz 3B düzenek eklendi. 12 seçenek aynı güç hesabını kullanıyor. Gelgit türbininin örnek güç katsayısı 0,40 olarak seçildi. Günlük enerji hesabında güç 24 saat sabit kabul ediliyor. Hidrojenin enerji taşıyıcısı olduğu ve çevresel etkisinin üretim yöntemine bağlı olduğu belirtildi. [ABD Enerji Bakanlığı, Hydrogen Fuel Basics](https://www.energy.gov/cmei/fuels/hydrogen-fuel-basics)
- **FİZ.12.3.7, dalga kullanan cihazlar.** Sonar, radyo teleskobu, bagaj tarayıcısı ve metal dedektörü için hareketli 3B düzenekler eklendi. Radar hedefi, ultrason ve PET hareketleri ile gösterge değerleri karşılaştırıldı. On cihazın 2B ve 3B görselleri aynı simülasyon anında kaydedildi.
- **Kamera ve okunabilirlik.** Açılış kadrajında tezgâh, göstergeler ve etkin tutamaçlar hesaba katılıyor. Dar ekranlarda enerji tablosu ölçekleniyor. Gösterge metinlerinin yatay taşması, kısaltmalar ve çizimden çizime taşınan yazı hizası düzeltildi. Küresel aynadaki lazer kontrolleri, asansör, konik sarkaç, döner silindir, düz tel ve hareket deneylerindeki tutamaçlar yeniden sınandı.

## Dil ve öğretim programı

Katalogdaki ana çıktı kodlarıyla [MEB Fizik Dersi Öğretim Programı](https://tymm.meb.gov.tr/assets/pdf/fizik-dersi_20260819_142915_270.pdf#page=61) metninden çıkarılan 106 kodun kümeleri eşleşti. FİZ.11.1.2 ekranında düşey doğrultuda serbest düşme ve ilk hız kavramları kullanıldı. FİZ.10.2.5 kapsamında kaynakların özelliklerini, avantajlarını ve dezavantajlarını karşılaştırma amaçlandı. Düzenek sayısı uygulamanın tasarım tercihidir. İlgili Türkçe seslendirmeler de güncellendi.

Kod eşleşmesi derslerin tüm pedagojik yönlerine ilişkin bir onay sağlamaz. Temsilî cihaz çizimleri ve ölçeklendirilmiş hareketler, gerçek bir cihazın teknik tasarımını veya performansını belirlemek için kullanılamaz.

## Doğrulama ve sınırlar

- Tarayıcıda 960 × 600, 640 × 640 ve 375 × 540 çizim alanları kullanıldı. Başlangıç, 43. ve 180. adım örneklendi. Erken biten deneyler son durumunda tutuldu. Her ekranda 2B ve 3B çizimlerinin ölçüm, tablo ve grafik verilerini değiştirip değiştirmediği kontrol edildi.
- 114.226 kamera ışınından yüzeylere isabet eden 21.373 ışının ilk kesişimi üçgen geometrisiyle doğrulandı. Boş alanlara giden ışınlar beklendik sonuçtur. Seçilebilirlik taraması her olası kamera açısında görünürlüğü garanti etmez.
- 5.748 katalog kontrolü, 615 hedefli sahne kontrolü ve 594 gerçek görünüm geçişi geçti. Geçişlerde deney durumu korundu. Tarayıcı testleri klavye, tema, telefon düzeni, çevrimdışı başlangıç ve 70 hazır seçim kontrolünü de içerdi.
- Fizik ve katalog testleri 6.054 senaryo, 30.270 ölçüm ve 29.488 canlı grafik kontrolünü kapsadı. 216 ders gözlemi ve 336 dinamik soru da sınandı.
- Ayrı HTML galerisi 594 adet 3B görüntü, 198 adet 2B karşılık ve 22 ek düzenek çifti içerir. 836 görüntünün tamamı Chrome'da açıldı. Denetim, görsel tarama, seçili yakın incelemeler ve otomatik ölçümleri birleştirir. Her parametre birleşimi, gerçek telefon donanımı ve bağımsız uzman değerlendirmesi kapsam dışındadır.
- Sahne taraması 9.46.109 web derlemesiyle başlatıldı. Çalışma sırasında ana ekran ve sürüm dosyaları güncellendi. Simülasyon kaynakları aynı kaldı. 9.46.110 için derleme, sürüm ve birim testleri tekrar çalıştırıldı. Mobil paket üretimi ve yayımlama yapılmadı.

## Yeniden çalıştırma

Proje kökünde aşağıdaki komutlar derlemeyi hazırlar ve yerel sunucuyu açar.

```sh
npm run build
npm run check:version
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Ayrı bir terminalde aynı dizinden tarayıcı testlerini çalıştırın. Ham sonuçlar geçici dizine yazılır.

```sh
export SIM_TEST_URL=http://127.0.0.1:8080/
export SIM_TEST_ARTIFACTS="$(mktemp -d)"
echo "$SIM_TEST_ARTIFACTS"
npm run test:2d
npm run test:3d
npm run test:scenes
npm run test:browser
```
