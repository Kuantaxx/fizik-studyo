# Fizik Stüdyo · İkinci inceleme

13 Aralık 2026 · 9.46.41 ve çalışma sırasında gelen 9.46.42 · [İlk inceleme](README.md) · [Önceki düzeltmeler](duzeltmeler.md)

**28 bulgu kaydedildi.** Önceki 36 bulgu için yazılmış örnekler büyük ölçüde korunuyor. Ekran ve mod değiştirme, zaman kayıtları, birden çok optik eleman, gerilim sınırları ve açık sekme varken çevrimdışı sürüm geçişi gibi yeni örneklerde hatalar tekrarlandı. Önceki “36/36” sayımı ilk rapordaki belirli senaryoları esas alıyordu. Bu senaryoların daha geniş kullanım koşullarını da kapsadığını söylemek fazla kesindi.

| Alan | Yüksek | Orta | Düşük | Toplam |
| --- | ---: | ---: | ---: | ---: |
| [Fizik, formüller ve öğrenme soruları](ikinci-fizik.md) | 5 | 1 | 0 | 6 |
| [Serbest laboratuvar, devre, optik ve hazır deneyler](ikinci-lab.md) | 4 | 4 | 0 | 8 |
| [Zaman çizelgesi, ölçüm ve video araçları](ikinci-araclar.md) | 2 | 5 | 0 | 7 |
| [Ses ve çevrimdışı güncelleme](ikinci-dagitim.md) | 1 | 4 | 1 | 6 |
| Kampüs modeli ile dağıtım dosyalarının eşleşmesi | 1 | 0 | 0 | 1 |
| **Toplam** | **13** | **14** | **1** | **28** |

## Önceki düzeltmelerle ilişki

- **Doğrulanan yeni gerilemeler.** C01'de genel grafik ve föy deneyin yerel saatini seçmeye başladı. Atwood'un II. yasa dalı bu saati ilerletmediği için hız 2,26 m/s'ye ulaşırken süre 0,00 s kaldı. S02'de çok parçalı seslendirme sırasında duraklatmak, bekleyen ses parçası hata verince sistem sesini başlatabiliyor. S05'te yeni çevrimdışı kampüs paketi iki rehber görselini kapsamıyor.
- **Önceden bulunan veya düzeltme senaryosunun dışında kalan hatalar.** Bazı formüller diğer ekranın gizli ayarlarını kullanıyor, sesli metin son adımları atlıyor ve ışık kapısı gidiş ile dönüşü aynı ölçüme katıyor. B01'de görüntü uzaklığı hesabı düzelmiş olsa da üç cisimli optik deneyinde grafik ve kayıt için hâlâ lazer aranıyor. B08'de farklı devrelerde aynı eleman numarasına sahip ölçümler aynı regresyona girebiliyor. Her bulgunun kökeni ve kanıt düzeyi ayrıntılı raporlarda belirtiliyor.
- **Düzeltme sırasında ele alınması gereken ortak davranış.** C01, C02, E03–E05 için deney saati, model durumu ve ekran birlikte geri yüklenmeli. B01–B03, E01–E02 için grafik, föy ve gösterge aynı ölçüm kaynağını ve birimi kullanmalı. S01–S04 için ses adımlarını doğrudan deney tanımıyla karşılaştıran test ve güncelleme sırasında açık kalan sekmeyle test gerekli.

## P01 · Yüksek · Güncel kampüs modeliyle eski paket aynı sürümde

Denetim sırasında çalışma kopyasındaki `assets/models/ege9_lite.glb`, `src/core/city_webgl/postfx_and_glb.js` ve `src/core/city_webgl/ege_campus_scene.js` değişti. Bunlar oluşturulmuş 9.46.41 Pardus arşivindeki karşılıklarından farklı. Çalışma kopyasındaki modelin 12 dokusu da kaynak görüntüyü yalnız `EXT_texture_webp` uzantısında belirtiyor. Pardus arşivindeki önceki modelde her dokunun doğrudan `source` alanı mevcut. Çalışma kopyasındaki yeni yükleyici uzantıyı okuyor. Diskteki 9.46.41 tarayıcı paketinin üretilmiş olduğu eski yükleyici yalnız doğrudan alanı okuyor ve 12 doku için boş referans seçiyor. Görsel sonuç ayrıca kampüs içinde ölçülmedi.

`npm run check:version` bu kopyada `assets/offline-media.json` uyuşmazlığı nedeniyle duruyor. Bellekteki yeniden derleme IIFE ve ESM girişinin değiştiğini ve yeni özetli modüller gerektiğini gösterdi. Pardus paketleri kendi SHA-256 listesiyle eşleşiyor. Bu doğrulama 9.46.41 arşivlerinin bütünlüğü için geçerli. Güncel yayın için model, yükleyici, çevrimdışı özet ve paketler tek bir kaynak anından üretilmeli. [Yükleyici](../src/core/city_webgl/postfx_and_glb.js#L958) · [Özet üretimi](../scripts/offline_media.mjs#L8) · [Pardus arşiv üretimi](../scripts/build_pardus.py#L420)

**Son durum.** İnceleme sürerken çalışma kopyası 9.46.42'ye yükseltildi ve tarayıcı paketleri yenilendi. Güncel çalışma kopyasında `npm run check:version` geçti. Bellekte derlenen IIFE ve 13 ESM dosyası disktekilerle birebir eşleşti. P01 ilk 9.46.41 karşılaştırmasında tespit edilen sürüm uyuşmazlığı olarak sayıldı. 9.46.41 Pardus arşivleri mevcut ve kendi dosya özetleri geçerli. 9.46.42 için Pardus arşivi inceleme sonunda bulunmuyordu.

## Test kayıtları ve kapsam

- Çalışma kopyasındaki mevcut tarayıcı paketlerinde üç Chrome test paketi geçti. Bunlar katalog, 2B/3B geçiş, mobil boyut, grafik, klavye, iki sekmeli sınıf oylaması ve çevrimdışı başlangıcı kapsıyor. Atwood saati, ekran geçişi, kronometre turu ve tek adım hatalarını hem 9.46.41 hem 9.46.42'de doğrudan dosyadan açarak tekrar ettim. Ara kopyadaki tam Chrome tekrarı yavaşlık nedeniyle yedinci senaryoda kapatıldı. İlk beş senaryonun 3B kontrolleri geçti.
- Geçici kopyada güncellenmiş dosyalar yeniden derlenince sürüm, birim ve dağıtım denetimleri geçti. Sonrasında çalışma dizinindeki 9.46.42'de birim, sürüm ve dağıtım denetimlerinin tamamı yeniden geçti. Fizik taramasında 174 deney ve 4.770 formül çıktısı kontrol edildi. 702 dinamik soru gösterimi ayrıca sınandı. Devre, ısı ve şehir testleri de çalıştı. Denetim için üretim dosyalarını yalnız geçici kopyada oluşturdum.
- Üç alandaki uzmanlar farklı sorumluluklarla ikinci tur raporu hazırladı. Bazı oturumlar kredi sınırına takıldı. Diskte tamamlanan üç uzman raporu, iletilen test sonuçları ve kendi tekrarlarım kullanıldı.
- Her mobil cihaz, fiziksel sensör, WebXR, ekran okuyucu, mevcut MP3'lerin içeriği, resmî müfredatın tüm maddeleri ve gerçek Pardus kurulumu bu turda doğrulanmadı.
