# Fizik Stüdyosu 9.46.107 · 2B denetimi

Katalogdaki 184 simülasyonun 198 ekranı ayrı ayrı çalıştırıldı. [Ekran bazında sonuçlar](2b-denetimi-9.46.107.csv) her deneyin bağlı olduğu öğrenme çıktısını, denenen kare ve senaryo sayısını, düzeltmelerden önceki ve sonraki yerleşim ölçümlerini içerir.

| Sınıf | Simülasyon | 2B ekran | Farklı öğrenme çıktısı |
| --- | ---: | ---: | ---: |
| 9 | 43 | 47 | 24 |
| 10 | 41 | 41 | 22 |
| 11 | 59 | 68 | 33 |
| 12 | 41 | 42 | 27 |
| Toplam | 184 | 198 | 106 |

## Öğrencinin gördüğü değişiklikler

| Deney | Düzeltme ve kontrol |
| --- | --- |
| 9.1.3 | Karanlık odada görüntü boyu seçilen perde uzaklığından hesaplanıyor. Test örneğinde 42 cm uzaklıkta görüntü 16,8 cm. |
| 9.2.3 ve 10.2.1 | Kuvvet tutamaçları hareket boyunca erişilebilir. Aynı sahnedeki kuvvet okları ortak ölçeği kullanıyor. |
| 9.2.4 ve destek deneyi | Sıfır vektörüne yön atanmıyor. Açı gösterimi tutarlı. |
| 9.2.6 destek ve zenginleştirme | Yol ile yer değiştirme büyüklüğünün farkı o andaki konumdan hesaplanıyor. Sürat ile yönlü hız ayrımı korunuyor. |
| Akışkanlar ve elektromanyetizma | Hesap adımlarında Pa ve kPa, m ve cm, T ve nT arasındaki dönüşümler açıkça gösteriliyor. |
| 10.1.1 ve 11.1.3 | Bağıl hız ve düşey hızın işaretleri referans yönüne uyuyor. Yukarı yön pozitifken ilk düşey hızı sıfır olan cisim için g = 10 m/s² ve t = 1 s koşullarında vᵧ = −10 m/s. |
| 10.2.5 | Seçilen enerji kaynağına uygun hesaplama gösteriliyor. Eşzamanlı güncellenen enerji kaynakları içeriği korunarak panel ölçüleri ve iki ses kaydı güncellendi. |
| 11.1.1 vakum | Gezegen seçimi, düşme hesabı, ölçüm tablosu ve çözüm aynı yer çekimi değerini kullanıyor. |
| 11.3.8 | Prizmada malzeme seçimi ve referans dalga boyuna karşılık gelen kırılma indisi birbiriyle eşleşiyor. |
| 12.3.7 | Radar ve sonarda dalga boyu sırasıyla 0,03 m ve 0,05 m. Sonarda 30 cm için gidiş dönüş süresi 400 µs. İyonlaştırma bilgisi ve yankı süresi ayrı alanlardan okunuyor. |
| 12.4.6 | Yük, spin ve durgun kütle doğru parçacığın özelliklerinden okunuyor. Hız oranı boyutsuz ve yüksek hızlarda 1'e yuvarlanması önlendi. |

Ortak 2B çizim katmanında tema renkleri, arka plan, ızgara, vektör işaretleri, etiketler ve dokunma noktaları güncellendi. Yoğun bilgi içeren 24 deneyde çizim alanı daralınca paneller ölçekleniyor. Yakınlaştırmada tutamacın dünya koordinatlarına dönüşümü ayrıca sınandı.

## Dil ve müfredat

[2026 MEB Fizik Dersi Öğretim Programı, s. 61](https://tymm.meb.gov.tr/assets/pdf/fizik-dersi_20260819_142915_270.pdf#page=61) doğrultusunda üç hareket deneyinin başlığı ve ilgili anlatımlar ilk hızın yönünü vurgulayacak şekilde düzenlendi. Seçim alanlarındaki bazı teknik adlar Türkçeleştirildi. Değişen dört dersin Emel ve Ahmet kayıtları yenilendi.

Katalogdaki destek ve zenginleştirme deneyleri bağlı oldukları öğrenme çıktısına göre sayıldı. 106 benzersiz kod programdaki kod kümesiyle eşleşti. Bu karşılaştırma her etkinliğin bütün öğretim süreçlerini karşıladığını kanıtlamaz ve resmî onay anlamına gelmez.

## Ölçüm yöntemi ve sınırlar

- Chrome üzerinde 1440 × 900, 768 × 768 ve 375 × 740 görünüm alanlarında, arayüzün kapladığı kenar boşlukları ayrılarak 0, 1 ve 6. saniyelerde çizimler alındı. Erken biten deneylerde son durum korundu. 1.782 yerleşim karesi incelendi.
- Metin sınırları çizim dönüşümleri uygulanarak ölçüldü. Görünür alanın 2 pikselden fazla dışına taşan yazı bulunan kare sayısı 41'den 0'a, tutamaç merkezi dışarıda olan kare sayısı 6'dan 0'a düştü. Aynı kusur birden çok karede görülebilir.
- İki eksende de 3 pikselden fazla kesişen yazılar için uyarı üretildi. Kalan 75 karedeki üst üste çizimler kumpas ölçeği, kutup harfi gölgeleri ve göz deneyindeki bulanıklıkla eşleşti. Test yalnızca ilgili deneylerdeki belirli tekrarları kabul eder ve bunları kaydetmeyi sürdürür.
- 1.432 ek karede başlangıçta görünür denetimlerin uç değerleri ve seçenekleri tek tek denendi. Bunlarda sayısal geçerlilik, çizim hatası ve ölçümlerin çizimden etkilenmesi kontrol edildi. İki yakınlaştırma denemesiyle toplam 3.216 kare sınandı.
- Birim testleri 6.047 senaryo, 30.235 ölçüm ve 29.453 canlı grafik kontrolü içeriyor. Ayrı sahne testinde 4.781 senaryo ve 594 görünüm geçişi denendi.
- Galerideki 594 görsel her ekranın üç boyuttaki ilk saniye görünümüdür. Her parametre birleşimi, bütün zaman adımları ve her fiziksel cihaz denenmedi. Dar ekranlarda yoğun paneller için yakınlaştırma gerekebilir. Görsellik ve pedagojik nitelik için sınıf içi kullanıcı değerlendirmesi yapılmadı. Bu turda 3B sahnelerin görsel tasarımı yeniden incelenmedi.

## Yeniden çalıştırma

Proje kökünde web paketlerini üretip yerel sunucuyu başlatın.

```sh
npm run build
npm run check:version
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Aynı dizinde ikinci terminalde Chrome testlerini çalıştırın.

```sh
export SIM_TEST_ARTIFACTS="$(mktemp -d)"
npm run test:2d
npm run test:scenes
npm run test:browser
```

Ayrıntılar çıktı klasöründe `canvas-2d.json` ve `scene-audit.json` dosyalarına yazılır.
