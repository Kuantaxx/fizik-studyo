# Klasik 3B Şehir ile Lise Kampüsü karşılaştırması

**9.46.172** — Klasik şehir varsayılan, Lise Kampüsü alternatif görünüm olarak kalıyor. Aşağıdaki on özellik kampüsün kapsamı dışında. Bunların taşınması, kampüsü varsayılan yapmak için bir koşul oluşturmuyor.

## Kampüste kullanılabilen içerik

- Dört sınıf binası üzerinden **193 deneye** erişiliyor. 9. sınıfta 44, 10. sınıfta 42, 11. sınıfta 63 ve 12. sınıfta 44 deney var. Ad, tema ve kodla arama ve deney modu seçimi kullanılabiliyor.
- Deneyap Atölyesi, Bilim Tarihi Müzesi, Türkiye Uzay Ajansı ve Teknoloji Müzesi açılıyor. Dönüşte kampüsün genel görünümü geliyor. Öğrencinin son yürüyüş konumu korunmuyor.
- Bilim ve Teknoloji Vadisi'nde TEKNOFEST genel görevlere, TÜBİTAK deney kataloğuna, havacılık, deprem ve enerji binaları tematik deney listelerine bağlı.
- Kampüs, vadi ve parkta birinci şahıs yürüyüşü, dokunmatik kontroller, bölge kısayolları, pusula ve hareketli öğrenciler var.
- Fizik Parkı'nda Foucault sarkacı, Newton beşiği, optik prizma, parabolik ses aynaları, manyetik levitasyon, jeneratörlü bisiklet ve Güneş Sistemi yolu çalışıyor. Düzeneklerin parametreleri değiştirilebiliyor ve sonuçları canlı izlenebiliyor.

## Kampüse taşınmayacak özellikler

1. Bilim Kordonu'nun 16 saha deneyi ve bunlara bağlı ders akışı
2. Ölçüm defteri ve grafik karşılaştırmaları
3. Öğretmen kontrollü 40 kişilik canlı sınıf
4. Akıllı tahta, kalem ve lazer araçları
5. Mini harita ve rota sistemi
6. Otomobil, bisiklet, scooter, drone ve monoray
7. Şehir içi çarpışma, frenleme ve hareket deneyleri
8. Gece-gündüz döngüsü ve hava koşulları
9. Enerji şebekesi ve elektrik kesintileri
10. Şehre özgü görevler, rozetler ve bilim pasaportu

Bu kapsam kararı mevcut içerikleri koruyor. Fizik Parkı'nın yedi düzeneği, uygulamanın deney kataloğu ve TEKNOFEST üzerinden açılan genel görevler kullanılmaya devam ediyor.

## Geçişle ilgili teknik notlar

- Grafik kalitesi varsayılan olarak otomatik. Uzun yürüyüşlerde performansın nasıl değiştiğini düşük güçlü okul cihazlarında da ölçmek yararlı olur.
- Dört iç mekân hâlâ klasik şehir denetleyicisi üzerinden açılıyor. Kampüsü varsayılan yapmak bu bağlantıyı etkilemez. Klasik şehir kodu ileride kaldırılacaksa önce iç mekânları ayırmak ve her birine giriş ile kampüse dönüşü yeniden test etmek gerekir.

## Grafik ayarları ve kullanım

Alt çubuğun sağındaki ayarlar simgesinden grafik kalitesi seçilir ve **Bina etiketleri** açılıp kapatılır. İki tercih de bu tarayıcıda saklanır.

Lise yerleşkesinde 16, vadide 6 yapı ve durak etiketlenmiştir. Dış görünümde etikete tıklamak kamerayı yapıya yöneltir. İçeriğe bağlı binalarda **Aç** düğmesi belirir. Yürüyüşte yalnızca yakındaki yapılar etiketlenir. Ekranda yeterli yer yoksa çakışan adlardan biri gizlenir.

- **Otomatik** modda kamera hareket ederken kare süreleri ölçülür. Art arda gecikmeler olursa gölge ve yansımalar daha seyrek güncellenir. Temas gölgelendirmesi piksel başına 18 örnekten önce 14'e, gerekirse 10'a iner. Yeterince uzun süre akıcı çalışırsa kalite kademeli artar. Kamera durduğunda, öğrenciler duraklatılmış olsa bile tam ayrıntılı kare çizilir.
- **En yüksek** modu hareket sırasında da 18 örneği korur ve uyarlamayı kapatır. Her iki modda da ekran çözünürlüğü, dört örnekli kenar yumuşatma, doku, model ve gölge haritası boyutları aynıdır.

Kamera açıları alt çubukta tek menüde toplanır. Duraklatma simgesi öğrencileri kontrol eder. Yürüyüş kısayolları sağ alttaki **?** düğmesinden açılır.

Arazi, ağaç örtüsü ve parktaki bitkiler bölgelere ayrıldı. Kameranın görüş alanı dışında kalan bölgeler çizimden çıkarılır. Su ve cam yansımaları için yüzeylerin kullandığı görüntü alanı hesaplanır.

## 9.46.171 performans kontrolü

Aynı bilgisayarda, aynı rotalarda yapılan bir başlangıç ölçümü ve iki son ölçüm aşağıda yer alıyor. Test yürüyüş tuşunu göndermeden önce yürüyüş modunun açılmasını bekliyor. Genel görünümde kamera sabitken öğrenci hareketleri saniyede yaklaşık 30 kez güncelleniyor.

| Rota | 9.46.170 kare/sn | 9.46.171 kare/sn | P95 kare aralığı, önce → sonra |
| --- | ---: | ---: | ---: |
| Genel görünüm | 30 | 29,9 | 45 → 41 ms |
| Lise yürüyüşü | 51,5 | 58 | 27 → 18–19 ms |
| Vadi yürüyüşü | 53,1 | 60 | 38 → 19 ms |
| Park yürüyüşü | 60 | 57,3–60 | 21 → 20–27 ms |

Bölgelere ayırma, yürüyüş sırasında çizim çağrısı sayısını artırdı ama kare başına işlenen üçgen sayısını yaklaşık yüzde 22–32 azalttı. Lise ve vadide kare aralıkları kısaldı. Parkta ikinci koşu daha yavaştı. Park için tutarlı bir hız artışı ölçülmedi.

## 9.46.170 sürümündeki ilk performans ölçümü

Dış görünümde binaya ilk tıklama kamerayı yönlendiriyor. İçerik **Aç** ile açılıyor. Yürürken bakış yönü giriş seçiminde hesaba katılıyor. Öğrenci **F** tuşu veya ekrandaki düğmeyle girebiliyor.

Kamera, öğrenciler ve deneyler aynı karede tek çizim isteğinde birleşiyor. Görüş dışındaki yansıma yüzeyleri atlanıyor. Kamera sabitse yansıma en fazla 180 ms yeniden kullanılıyor. Tekrarlanan park parçaları birlikte çiziliyor ve görünmeyecek öğrenci ayrıntıları için çizim azaltılıyor. Doku, model ve gölge haritası çözünürlüğü korunuyor.

| Kampüsteki ölçüm | Önce → sonra, kare/sn | Kare aralığı P95, ms | Kare başına çizim çağrısı |
| --- | ---: | ---: | ---: |
| Genel görünüm | 19,4 → 30 | 67 → 40 | 5.255 → 1.012 |
| Lise yürüyüşü | 25,1 → 58 | 59 → 19 | 286 → 240 |
| Vadi yürüyüşü | 28,4 → 60 | 61 → 19 | 284 → 235 |
| Park yürüyüşü | 16,4 → 60 | 103 → 19 | 5.630 → 730 |

Ölçümler yeni kampüsün optimizasyon öncesi ve sonrasına ait. Aynı bilgisayarda Chrome, 1366 × 800 ve 1× piksel oranı kullanıldı. Her açı için 0,9 saniye ısınmadan sonra 3,5 saniye WebGL çizim gönderimleri örneklendi. P95, kare aralıklarının yüzde 95'inin altında kaldığı süreyi gösterir. Bu kısa test ekranda sunulan kareleri veya uzun oturumlardaki ısınmayı ölçmüyor. Gerçek okul cihazlarında sonuçlar değişebilir.

## Denetim kaynakları

- [Kordon kullanım kılavuzu](fizik-sehri-kordon.md), [istasyonlar](../src/core/city_webgl/stations.js), [saha dersleri](../src/core/city_webgl/field_lab.js) ve [klasik şehir](../src/core/home_city_webgl.js)
- [Kampüs bağlantıları](../src/core/school_campus.js), [iç mekân geçişleri](../src/core/app.js), [bina hedefleri](../assets/campus/destinations.js) ve [park kontrolleri](../assets/campus/controls.js)
- [Tarayıcı testi](../tests/verify_school_campus.mjs) için `npm run test:campus`, [performans ölçümü](../tests/profile_school_campus.mjs) için `npm run profile:campus` kullanılır.
