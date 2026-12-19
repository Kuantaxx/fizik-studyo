# 184 simülasyonda fizik ve 3B sahne incelemesi

**Sürüm 9.46.106 · 184 simülasyon · 198 ekran · 8 simülasyonda bulgu**

[Her ekranın ölçümleri ve sonucu](fizik-sorgulari-9.46.106.csv) · [Sahne sorgularının kaynak kodu](../tests/physics_queries.mjs)

Dokuz ekran kaydında uyumsuzluk görüldü. FİZ.12.1.3 iki ekran içerdiğinden etkilenen simülasyon sayısı sekiz. Kalan 176 simülasyonda uygulanan kontroller sorun göstermedi. Bu incelemede uygulama kodu değiştirilmedi.

## Öncelikli bulgular

### FİZ.12.1.3 · İtme ve momentum değişimi

Hem temel hem ileri düzeyde 3B arabalar hesaplanan çarpışmadan önce birbirine giriyor. Varsayılan ayarlarda iki arabanın karşılıklı yüzlerine gönderilen ışınlarla aşağıdaki mesafeler ölçüldü. İki sütun da sahne birimi cinsinden. Negatif değer kesişme derinliğini gösteriyor.

| Zaman (s) | Modelin öngördüğü boşluk | 3B yüzeyler arasındaki boşluk |
|---:|---:|---:|
| 0,8375 | 0,130 | −0,04595 |
| 0,8625 | 0,065 | −0,11095 |
| 0,8875 | 0 | −0,17595 |

Ayrıca ikinci araba hareketini sürdürürken 3B konumu erken sabitleniyor. 1,6833 s ile 1,8167 s arasında modeldeki konum 4,7833 m'den 5,3167 m'ye ilerliyor. 3B merkez her iki anda da 2,9'da kalıyor. Görüntü bu sınıra modelde yaklaşık 4,46 m'de ulaşıyor. Modeldeki ray sınırı ise 6,2 m.

**Öneri** — Tamponları da içeren dış genişliği ve rayın tamamını aynı metre dönüşümüyle çizmek gerekir. Regresyon testi, temas öncesinde boşluğun pozitif olduğunu, temasta sıfırlandığını ve araba durana kadar merkezinin hareket ettiğini ölçmeli.

[Model ve ray sonu](../src/sims/grade12/mechanics.js#L573) · [Tamponlar](../src/core/rigs3d_g12.js#L438) · [Ölçek ve konum](../src/core/rigs3d_g12.js#L466)

### FİZ.12.1.4 · Momentumun korunumu

Merkezî çarpışmada (`impactB = 0`, iki kütle de 2 kg, ilk hız 5 m/s) hesaplanan ilk temas 0,54 s'de gerçekleşiyor. O anda merkez uzaklığı 0,336 sahne birimi. Disklerin aynı yükseklikteki dış kenarları 0,0525 sahne birimi kesişiyor. Ölçek hesabı 0,32 yarıçapını kullanıyor, diskin alt kenarı ise 0,37'ye uzanıyor.

**Öneri** — Diskin en dış yarıçapını modeldeki fiziksel yarıçapa eşlemek ve merkezî temas anında dış kenarlar arasındaki mesafeyi kontrol etmek gerekir. Bu deneyde ve arabalarda ölçülen fark, görsel geometrinin fizik hesabından ayrıldığını gösteriyor. Momentum hesabında hata saptanmadı.

[Model yarıçapları](../src/sims/grade12/extra_tymm.js#L1037) · [Dış kenar](../src/core/rigs3d_g12.js#L396) · [Disk ölçeği](../src/core/rigs3d_g12.js#L473)

### FİZ.11.1.1-vakum · Vakumda serbest düşme

Mars'ta 6 m yükseklikten düşüşte aynı deney iki farklı sonuç veriyor.

| Kaynak | Yerçekimi ivmesi (m/s²) | Çarpma hızı (m/s) |
|---|---:|---:|
| Ölçüm tablosu | 3,71 | 6,67 |
| Adım adım çözüm | 3,72 | 6,68 |

3B düzenek ölçüm tablosuyla aynı ivmeyi kullanıyor. Gezegen seçimi, hesaplama, 3B hareket ve çözüm paneli aynı sabit tablosunu okumalı. Denetim, deney içinde seçilen sayının tutarlılığını ölçüyor.

[Deney sabiti](../src/sims/grade11/projectiles.js#L9) · [3B hareket](../src/core/rigs3d_g10.js#L577) · [Formül sabiti](../src/core/formula_and_sweep.js#L669)

## Başlangıç kadrajı

960 × 600 piksel boyutunda varsayılan kamerayla beş deneyde yedi etkin sürgünün tamamı görüş alanı dışında kaldı. Üç örnekte de aynı sonuç alındı. Kullanıcı, kamerayı oynatmadan bu sürgüleri sahne üzerinde seçemiyor. Yan paneldeki kontrollere erişim bu bulgunun dışında.

| Simülasyon | Kadraj dışında kalan 3B sürgüler |
|---|---|
| FİZ.9.2.6 · Hareketin temel kavramları | Açı, yarıçap ve süre |
| FİZ.11.1.5-asansor · Asansörde dinamometre | İvme |
| FİZ.11.1.9-konik · Konik sarkaç | Kütle |
| FİZ.11.1.9-silindir · Döner silindir | Sürtünme katsayısı |
| FİZ.11.2.5 · Düz telin manyetik alanı | Açı |

**Öneri** — İlk kamera konumu hesaplanırken ölçüm göstergeleriyle birlikte etkin sürgülerin sınırları da hesaba katılmalı. Farklı en boy oranlarında seçilebilirlik yeniden sınanmalı.

[Sürgülerin yerleşimi](../src/core/engine3d.js#L1686) · [Kamera kadrajı](../src/core/engine3d.js#L2864)

## Kapsam ve sınırlamalar

Kurulu `unity-rest-skills-unity-physics` becerisi, Unity Editor içindeki fizik sahnesini REST üzerinden sorguluyor. Proje Canvas ve Three.js kullanıyor. Çalışan bir Unity Editor veya Unity REST bağlantısı bulunamadığı için Unity/PhysX sorgusu yürütülmedi. Becerideki kamera ışını, katman filtresi, küre ve kutu sorguları Three.js sahnelerine uyarlandı.

| Denetim | Sonuç |
|---|---|
| `npm test` | 6.039 senaryo, 30.195 ölçüm ve 29.413 canlı grafik kontrolü geçti |
| `npm run test:scenes` | 198 ekranda 4.773 sahne senaryosu ve 594 görünüm geçişi geçti |
| Yeni kamera taraması | 29.106 ışından 10.592'si geometriye isabet etti. Her örnekte en az bir yüzey doğrulandı |
| İlk isabetin küre ve kutu ile kontrolü | 10.589 yüzey doğrulandı. Üç isabet bu ek kontrole uygun değildi |
| Etkin tutamaçlar | 1.560 kontrolde 21 kadraj dışı kaydı, yani üçer kez ölçülen yedi sürgü |

Her ekranda varsayılan ayarlarla 1/60 s adımlar kullanıldı. Başlangıçta, 43. ve 180. adımda sahne örneklendi. Erken biten deneylerde son durum korundu. Her örnekte 7 × 7 ışın gönderildi. Tezgâh dışındaki görünür geometriler için ilk isabet noktasında 0,001 yarıçaplı küre ve 0,002 kenarlı kutunun aynı üçgenle kesişimi sınandı. Boş alana giden ışınlar hata sayılmadı. Tutamaçlar ayrıca görüş hacmi ve seçme ışınlarıyla kontrol edildi.

Bu yöntem bütün cisim çiftlerini, her parametre birleşimini veya her kareyi sınamıyor. Temas anına özel ölçümler iki çarpışma deneyinde, gezegen karşılaştırması Mars seçilen vakum deneyinde yapıldı. “Taramada bulgu yok” kaydı yalnızca uygulanan kontroller için geçerli.

## Tekrar çalıştırma

Proje kökünü yerel bir HTTP sunucusuyla açıp uygulama yüklendikten sonra tarayıcı konsolunda çalıştırın.

```js
const { auditPhysics } = await import('./tests/physics_queries.mjs')
const { rows } = await auditPhysics()
console.table(rows.filter(r => r.errors.length || r.flags.length ||
  r.noSurface.length || r.contact || r.mars))
```

Bu filtre özel ölçüm yapılan ekranları da gösterir. İstenirse `auditPhysics({ start: 0, end: 16 })` ile ilk 16 simülasyon seçilebilir. Başlangıç dizini dahil, bitiş dizini hariçtir. CSV'deki senaryo sayıları ayrıca çalıştırılan sahne testinden gelir.
