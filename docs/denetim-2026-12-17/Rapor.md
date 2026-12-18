# TYMM Sanal Fizik Laboratuarı · Simülasyon denetimi

17 Aralık 2026 · Sürüm 9.46.99 · 99e02e5 tabanlı yerel çalışma kopyası

**174 deney · 22 bulgu grubu · 8 yüksek, 10 orta ve 4 düşük öncelik**

Önce B01–B04 için ters örnekleri testlere ekleyin. Sonra B05–B08 kapsamındaki görev metinlerini ve ölçü birimlerini düzeltin. 18 deney kodu için özel bulgu var. Ortak ekranlar ayrıca listelendi. Bulgu sayısı, hatalı deney sayısını göstermez.

[Ekran görüntülü rapor](Rapor.html) · [Filtrelenebilir deney listesi](Deneyler.xlsx)

## Kapsam ve sınırlar

9. sınıfta 40, 10. sınıfta 39, 11. sınıfta 55, 12. sınıfta 40 deney incelendi. MEB’in 15 ünite sayfasındaki 106 öğrenme çıktısı kodunun her biri için ana deney bulundu. 68 ek deney ilgili ana kodla eşleştirildi. Kod eşleşmesi pedagojik uygunluğun tamamını kanıtlamaz.

MEB’in 10. sınıf Elektrik ünitesinde öğrencinin su ve devre arasındaki benzerliklerden çıkarım yapması bekleniyor. B05 bu süreç açısından incelendi. Formül ve sonuçları öğrenciye hazır vermeme ölçütü projenin öğrenme tercihidir.

Projedeki 18 test dosyası ve sürüm kontrolü geçti. Katalog testinde 5.727 durum, 28.635 ölçüm, 27.352 grafik noktası kontrol edildi. Ek sınamada 61.838 ölçüm anında sonlu olmayan değer, bozuk satır veya denetlenen grafik noktalarında eksen taşması görülmedi. Bunlar her modelin fiziksel doğruluğunu tek başına sınamaz.

Chrome’da 174 deney için 2B açılış, bir adım ilerletme, ölçüm kaydı, görev paneli ve simülasyona dönüş denendi. Süre ve ölçüm sayacı korundu. 3B ve 2B+3B için 174’er açılışta doğru deney, görünüm, çizim alanı ve 3B bağlamı kontrol edildi. Her sahnenin geometrisi tek tek değerlendirilmedi.

Proje testleri 9. sınıfın dört portfolyosunu ve 10–12. sınıflardaki 11 portfolyonun 82 istasyonu ile 216 gözlemini kapsıyor. Bireysel rozet örnekleri ayrıca denendi. Her istasyonda öğrenci gibi metin yazıp son dosyayı elle inceleme yapılmadı.

İki ses seçeneğindeki 348 dosya tarayıcıda çözüldü ve sessiz olmadıkları kontrol edildi. Kayıt listelerindeki metinler güncel üretim metinleriyle eşleşti. 493 dosyalık ses paketi indirildi. Tarayıcı çevrimdışıyken sayfa yeniden açıldı ve 348 dosyanın her birinden ilk 100 bayt alındı. Telaffuz ve ses doğallığı tek tek dinlenmedi.

375 × 812, 768 × 1024 ve 1440 × 900 boyutlarında ana sayfa, seçim, simülasyon, görev ve sunumda tahmin ekranı axe-core 4.14.1 ile tarandı. Ana örnek 10.3.1 idi. Gerçek telefon, ekran okuyucu ve farklı tarayıcılar denenmedi. Önceki sürümle karşılaştırılabilir görsel referans yoktu.

Rozetleri tekrar denemek için yeni tarayıcı profili kullanın. İlgili kodu açıp Görev modunu seçin. Belirtilmeyen ayarlar başlangıç değerlerinde kalsın. “Ölç ve görevi kontrol et” düğmesine basın. B03 ve B11 aynı deneyde farklı kontrolleri inceliyor. B12 görsellerindeki ikinci denemeler daha iyi sonucun mümkün olduğunu gösteriyor.

## Bulgular

### B01 · Paralel vektörler dik kabul ediliyor

**Yüksek** · Puanlama · 9.2.4-destek

A için (3, 0), B için (2, 0) gir. İki ok da sağa bakarken bileşke 5 oluyor ve rozet veriliyor.

**Öneri** — Bileşke büyüklüğüne ek olarak iki vektörün de sıfırdan farklı olduğunu ve diklik koşulunu denetle. Bu örnek reddedilmeli.

Kaynak konumu `src/core/socratic_missions.js 2371`

### B02 · B aracı 14 m gerideyken geçiş rozeti veriliyor

**Yüksek** · Puanlama · 10.1.3-zengin

A başlangıçta 20 m önde. Hızlar 10 ve 2 m/s. B ivmesini 3 m/s², zamanı 6 s yap. A 80 m, B 66 m konumunda. Yetişme zamanı 7,19 s görünürken rozet kazanılıyor.

**Öneri** — Konumları ve geçiş anını modelden denetle. Aynı koşullarda 6 s reddedilmeli, 8 s kabul edilmeli. Yetişme ile geçme ayrımını metinde koru.

Kaynak konumu `src/core/socratic_missions.js 2477 ve src/sims/grade10/enrichment_tymm_extra.js 175`

### B03 · “Kayıyor” durumu görevi geçirmiyor

**Yüksek** · Puanlama · 11.1.9-silindir

Yarıçapı 5 m, sürtünmeyi 0,25, açısal hızı 2,8 rad/s yap. Sürtünme üst sınırı 588 N, ağırlık 589 N. Model kaymayı gösteriyor. Kontrol yaklaşık 2,8014 değerini ekranda 2,80 olarak okuyup kayma koşulunu reddediyor.

**Öneri** — Durum ve rozet için aynı yuvarlanmamış değeri kullan. Bu denemeyi kayma kanıtı say. Karşılaştırma şartını ayrıca kontrol et.

Kaynak konumu `src/core/socratic_missions.js 2136 ve src/sims/grade11/circular_motion.js 1318–1329`

### B04 · Aktif transistöre kesim rozeti veriliyor

**Yüksek** · Puanlama · 12.4.4-zengin

Baz gerilimini 0,8 V, baz direncini 120 kΩ, akım kazancını 40 yap. Diğer ayarlar başlangıçta kalsın. Tablo “Aktif (Yükselteç)” gösteriyor. 0,03 mA ölçümü kesim sayılıyor.

**Öneri** — Küçük akım eşiği yerine modelin çalışma bölgesini denetle. Bu değerleri reddet ve 0,4 V kesim ön ayarını kabul et.

Kaynak konumu `src/core/socratic_missions.js 2344 ve src/sims/grade12/enrichment_tymm.js 154–174, 1641`

### B05 · Eşleştirme yanıtları açılışta veriliyor

**Yüksek** · Öğrenme · 10.3.1

Mod seçiminde “Açıkla” bölümünü oku. Pompa, basınç farkı, dar boru ve debinin devredeki karşılıkları henüz deney başlamadan yazılı. İlk istasyon öğrenciden bunları bulmasını istiyor.

**Öneri** — “Boru daraldığında hangi ölçüm değişti? Devrede benzer etkiyi nasıl elde edersin?” gibi sorular sor. Senaryo ve sesli rehberi de aynı ölçüte göre gözden geçir.

Kaynak konumu `src/sims/grade10/electricity.js 375–379 ve src/sims/course_projects.js 48–49`

### B06 · Dört görev kartı bağıntıyı baştan gösteriyor

**Yüksek** · Öğrenme · 10.3.3-direnc · 10.3.5-zengin · 11.2.11-ray · 12.1.1-destek

Görev moduna gir. Sırasıyla tel direnci formülü, yük ve iç direncin eşitliği, indüksiyon gerilimi formülü ve tork eşitliği doğrudan yazılı.

**Öneri** — Ölçülebilir hedefi ve değişkenleri bırak. Öğrenciden ilişkiyi kendi kayıtlarıyla ifade etmesini iste. Kontrolde kullanılan bağıntıyı öğrenciye gösterme.

Kaynak konumu `src/core/socratic_missions.js 1924, 1998, 2206, 2620`

### B07 · Menzil sorusunun cevabı görev başlığında

**Yüksek** · Öğrenme · 11.1.3-egik

Öğrenciye en uzun menzili veren açı soruluyor. Görev başlığı ve ders sunumunda “Görevi göster” ekranı 45° yanıtını veriyor.

**Öneri** — Aynı hız ve eşit başlangıç ile bitiş yüksekliğinde üç açıyı denet. Öğrenci en uzun menzili veren açıyı veriye göre belirlesin.

Kaynak konumu `src/core/socratic_missions.js 141`

### B08 · Küçük lamba gücü sıfır olarak öğretiliyor

**Yüksek** · Fizik dili · 10.3.4-olcum

12 V ve 12 Ω ile voltmetreyi seri bağla. Akım 1,20 mA, lamba gücü 0,00 W görünür. Görev gücün sıfırlandığını söylüyor. Modelin kendi dirençleriyle güç yaklaşık 17,2 µW.

**Öneri** — Küçük değerlerde birimi µW veya mW olarak değiştir. Öğrenciden parlaklığı ve gücü karşılaştırmasını iste. Sonucu peşinen söyleme.

Kaynak konumu `src/core/socratic_missions.js 1968 ve src/sims/grade10/curriculum_additions.js 88–90, 119–125, 647–657`

### B09 · Dengedeki düzenek için yanlış geri bildirim

**Orta** · Puanlama · 12.1.1-destek

İlk açılışta sol 20 N ve 3 m, sağ 30 N ve 2 m. Torklar 60 ve 60 N·m. “DENGEDE” yazarken kontrol yeniden deneme istiyor. Başlangıçtan farklı bir ayar şartı görünmüyor.

**Öneri** — Başlangıcı dengesiz kur veya öğrenciden ikinci bir dengeli düzenek iste. Dengeye ulaşma ve ayarı değiştirme için ayrı geri bildirim ver.

Kaynak konumu `src/core/socratic_missions.js 2620 ve 3282–3285`

### B10 · Eşik değeri yönergeyle çelişiyor

**Orta** · Puanlama · 10.4.6-ses

Rezonans modunda iki frekansı da 500 Hz yap. “500 Hz üzerinde” şartı sağlanmadığı hâlde rozet geliyor. “Eşitle” ifadesiyle birlikte 10 Hz fark da kabul ediliyor.

**Öneri** — Hedef 500 Hz üzeriyse 500 değerini reddet. Tolerans amaçlanıyorsa izin verilen farkı açıkça anlat.

Kaynak konumu `src/core/socratic_missions.js 2041`

### B11 · İki ölçüm isteyen görev tek kayıtla bitiyor

**Orta** · Puanlama · 11.1.9-silindir · 11.1.10-yatay

Yeni profilde silindirde yalnız açısal hızı 2 rad/s, yatay virajda yalnız hızı 21 m/s yap. Her deneyde ilk kontrolde tek kayıtla rozet geliyor. Önceki durumla karşılaştırma aranmıyor.

**Öneri** — İki farklı duruma ait kayıt iste. Aynı düzeneğin yalnız bir değişkeni değişmiş olmalı. İlk kayıttan sonra ikinci denemeyi tarif et.

Kaynak konumu `src/core/socratic_missions.js 2129–2154 ve src/core/app.js 2499–2509`

### B12 · En iyi sonuç isteniyor ama yalnız ayar aralığı kontrol ediliyor

**Orta** · Puanlama · 9.3.7-zengin · 10.2.5-zengin

Planörde açıklık oranı 14 ve açı 8° ile 227,9 m ödül alıyor. 16 ve 6° ile 234,6 m mümkün. Aydınlatmada 100 lm/W ve %30 ile 123 kWh ödül alıyor. 120 lm/W ve %50 ile 73 kWh mümkün. Diğer ayarlar aynı.

**Öneri** — Hedef aralıksa bunu açıkça yaz. En iyi sonucu aratacaksan aynı koşullarda farklı denemeleri karşılaştırıp iyileşmeyi ölç.

Kaynak konumu `src/core/socratic_missions.js 2412 ve 2490`

### B13 · Hız soruluyor, debi ölçülüyor

**Orta** · Fizik dili · 10.3.1

“Gözle” adımında farklı noktalardaki akış hızları isteniyor. Ekran tek bir debi değeri veriyor. L/s cinsindeki hacimsel debi iki noktadaki yerel hızları göstermiyor.

**Öneri** — Soruyu gösterilen debi ve akıma göre düzenle. Hız karşılaştırması korunacaksa farklı kesitlerde ayrı hız ölçümleri ekle.

Kaynak konumu `src/sims/grade10/electricity.js 378, 525–531`

### B14 · Değiştirilen büyüklük veri tablosunda yok

**Orta** · Veri · 10.3.1 · 9.3.5-destek

Devrede 6 V ile önce 3 Ω sonra 9 Ω seç. Her seferinde “Ölçümü kaydet” düğmesine bas. Föyde iki satır var ancak direnç sütunu yok. Bardak deneyinde taban alanı da kaydedilmiyor. İstasyonun kendi etiketli kayıtları ayrı tutuluyor.

**Öneri** — Ölçüm satırı ve dışa aktarma başlıklarına sırasıyla direnç ve taban alanı ekle. Aynı ayarlarla iki satırın tekrar kurulabildiğini doğrula.

Kaynak konumu `src/sims/grade10/electricity.js 531–532 ve src/sims/grade9/support_tymm.js 400`

### B15 · Senaryo ve görev metinleri keşfi kısaltıyor

**Orta** · Öğrenme · 9.3.5-destek · 12.2.1-destek · 9.2.4-destek

Bardak senaryosunda kaldırma kuvvetinin nasıl değişeceği açıklanıyor. Yay görevinde oranın sabitliği söyleniyor. Vektörlerde doğru iki koordinat örnek olarak veriliyor.

**Öneri** — Her birinde ilk ekranda ölçme sorusu bırak. Örneğin “Hangi iki satırı seçtin ve aralarında nasıl bir ilişki buldun?”

Kaynak konumu `src/sims/grade9/support_tymm.js 335 ve src/core/socratic_missions.js 2648, 2371`

### B16 · Küçük ekranda etiketler yanlış düzeneğe yaklaşıyor

**Orta** · Mobil · 10.3.1

375 × 812 boyutunda görev paneli açıkken 2B görünümde pompa ve üreteç yazıları çizimlerin altında kalıyor. 2B+3B görünümünde basınç etiketi elektrik devresinin üzerine taşıyor.

**Öneri** — Dar görünümde iki şemayı sırala veya etiketleri kendi şeması altında sabit alanlara taşı. Panel açık ve kapalıyken tekrar dene.

Kaynak konumu `src/sims/grade10/electricity.js içinde 10.3.1 çizimi`

### B17 · Deney içindeki sesli rehber düğmesi kayboluyor

**Orta** · Mobil · Ortak

375 × 812 boyutunda “Sesli” düğmesinin genişliği sıfır. Araçlar menüsünde aynı işlev bulunamadı. 768 ve 1440 pikselde görünüyor. CSS ayrıca 901–1010 piksel aralığını etkiliyor.

**Öneri** — Yer kalmadığında sesli rehberi Araçlar menüsüne taşı. Deneyden ayrılmadan erişim sağla.

Kaynak konumu `css/workspace-tf7.css 4806–4815 ve index.html 209`

### B18 · Güvenlik işaretlerinin liste yapısı hatalı

**Orta** · Erişilebilirlik · Ortak

10.3.1 simülasyon ve görev ekranlarında üç boyutta da axe-core aria-required-children ihlali buldu. Listeye doğrudan düğmeler ekleniyor.

**Öneri** — Her düğmeyi bir liste öğesi içine al veya uygun adlandırılmış bir düğme grubu kullan. Ekran okuyucuyla sırayı doğrula.

Kaynak konumu `src/core/safety_signs.js 267, 283`

### B19 · Periyot yalnız canlı ölçümde kalıyor

**Düşük** · Veri · 11.1.9-konik

Ölçümler bölümünde periyot var. Kayıt satırının yedi sütununda periyot yok. Geçmiş periyotları doğrudan karşılaştırmak mümkün olmuyor.

**Öneri** — Periyot karşılaştırması için tabloya saniye cinsinden ayrı sütun ekle. Bu bir kapsam iyileştirmesi.

Kaynak konumu `src/sims/grade11/circular_motion.js 795–798`

### B20 · Grafik düğmeleri dar

**Düşük** · Erişilebilirlik · Ortak

1440 × 900 boyutunda Model ve Zaman düğmelerinin yüksekliği 20 piksel. axe-core hem boyut hem komşu boşluk kontrolünde uyarıyor.

**Öneri** — Tıklama yüksekliğini en az 24 piksele çıkar ve bitişik hedeflere mesafe bırak.

Kaynak konumu `index.html 648–649, data-gmode`

### B21 · Altı filtre sayacının kontrastı düşük

**Düşük** · Erişilebilirlik · Ana sayfa

1440 × 900 boyutunda altı sayaç için ölçülen kontrast 4,46. Küçük yazı kontrolü 4,50 bekliyor.

**Öneri** — Sayaç metnini koyulaştır. Aynı temada tekrar ölç.

Kaynak konumu `src/core/home_tf7.js 1175–1178, .fchip-count`

### B22 · Marka bağlantısının sesli adı görünen adla uyuşmuyor

**Düşük** · Erişilebilirlik · Ana sayfa

Üç boyutta da görünen “TYMM Sanal Fizik Laboratuarı” adı erişilebilir adın içinde yok. Bağlantı “TYMM Fizik başa dön” olarak adlandırılmış.

**Öneri** — Görünen tam adı erişilebilir adın başında kullan. Ardından bağlantının işlevini ekle.

Kaynak konumu `src/core/home_tf7.js 1290–1294`

## MEB ünite sayfaları

[9.1 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/43)

[9.2 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/57)

[9.3 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/65)

[9.4 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/82)

[10.1 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/100)

[10.2 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/108)

[10.3 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/111)

[10.4 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/122)

[11.1 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/243)

[11.2 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/248)

[11.3 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/259)

[12.1 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/266)

[12.2 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/268)

[12.3 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/273)

[12.4 · TYMM Fizik](https://tymm.meb.gov.tr/fizik-dersi/unite/279)
