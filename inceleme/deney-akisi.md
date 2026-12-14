# Deney ekranı, ölçüm ve sınıf kullanımı

## A01 · P1 · Geri sarma 17 deneyde seçilen kareyi sıfırlıyor

FİZ.11.1.1'i varsayılan 45 m ve 10 m/s² ile iki saniye oynatıp birinci saniyeye dönün. Kayıttaki yükseklik 40 m, hız 10 m/s. Geri yüklemeden hemen sonra yükseklik 45 m, hız 0 m/s ve deney saati 0 s oluyor. Öğrenci aynı kareyi ikinci kez ölçemiyor.

`src/core/app.js:2994–3008` önce kaydı doğru yüklüyor, sonra parametre değişimi gibi `onControlChange(..., 'scrub')` çağırıyor. Örneğin `src/sims/grade10/kinematics.js:611–617` yerel saati sıfırlıyor.

**Tekrar** Proje kökünde `node inceleme/zaman-cizelgesi.mjs` çalıştırın. Varsayılan ilk ekranlarda ölçüm satırı değişen kodlar aşağıda. Her satırda ilk dizi kaydedilen, ikinci dizi geri dönünce görülen değerlerdir.

| Sınıf | Etkilenen kodların FİZ. sonrasındaki bölümleri |
| --- | --- |
| 9 | 9.4.4 |
| 10 | 10.1.1, 10.1.2, 10.1.3, 10.2.1, 10.2.2, 10.2.4, 10.4.1 |
| 11 | 11.1.1, 11.1.2, 11.1.3, 11.1.8 |
| 12 | 12.1.3, 12.2.3, 12.2.4, 12.2.5, 12.4.8-radyoaktivite |

**Karar** Fizik uzmanı aynı taramayı yeniden başlatma çağrısı olmadan tekrarladı. 174 deneyde hem geri yüklenen hem yeniden ilerletilen ölçüm satırları eşleşti. Yükleme sırasında yalnızca türetilmiş verileri yenileyin. F03 ile birlikte çözümde, zaman grafiğinde ve föyde hangi saatin gösterildiğini belirleyin. Grafik ve föy bugün genel süreyi kullanıyor (`app.js:3262,3398`). Geçmiş sırasını modelin sıfırlanabilen saatinden bağımsız tutun. Kabul testinde satırların yanında sayaçları ve canlı ölçümleri de karşılaştırın.

## A02 · P1 · Açı ve güç, enerji çubuğunda joule olarak gösteriliyor

FİZ.9.2.4'te E ile enerji çubuklarını açın. 64,8° bileşke açısı 64,8 J ısı oluyor. FİZ.11.2.5'te 40° pusula açısı 40 J, FİZ.10.2.3'te 188 W kayıp güç 188 J oluyor. FİZ.9.4.3'te başlangıçta aktarılan 240 kJ yerine en son okunan etanol erime ısısı 52 kJ kullanılıyor.

`src/core/sim_enhancements.js:554–565` Türkçe etiketlerde “ısı” arıyor. “açısı” ve “sayısı” da bu harflerle bitiyor. Her eşleşme öncekinin üstüne yazılıyor. `src/core/app.js:2929–2955,3281,5223–5232` sonucu J veya kJ olarak sunuyor. `node inceleme/enerji.mjs` çıktısında deney kodundan sonra adım, toplam J, ısı J, kaynak ölçümler var.

**Karar** Modele birimi ve türü açık enerji bileşenleri ekleyin. Desteklenmeyen durumda paneli devre dışı bırakın. Kabul testinde açıyı değiştirmenin ısı üretmediğini, güçten enerjiye geçişte süre kullanıldığını ve başvuru sabitlerinin canlı ölçümü ezmediğini kontrol edin.

## A03 · P1 · Işık kapısı hareket eden aracı algılamıyor

FİZ.10.1.1'de kapıları 3 ve 9 metreye alın. A aracı 12 m/s ile ilerliyor. A geçişi 0,25 s, B geçişi 0,75 s olmalı. Birinci saniyede konum 12 m iken kapı sistemi hâlâ 0 m görüyor. 1 ve 2 m ile yapılan Node denemesinde FİZ.10.1.1, 10.1.2 ve 11.1.3 için hız boş kaldı. Aynı anda deneyler 12, 3,25 ve 18 m yatay konum bildiriyor.

`src/sims/grade10/kinematics.js:104–116,326–334` konumu zamandan hesaplıyor. `src/core/app.js:3430` ve `src/core/sim_enhancements.js:51–91,249–256` üzerinden kapılar yalnız ham durum alanlarını okuyor. Alan bulunamazsa sıfır kabul ediliyor.

**Karar** Model, izlenen cismin konumunu ve birimini açıkça sağlamalı. Çok cisimli deneyde izlenen aracı belirtin. Konumu desteklenmeyen sahnelerde kapıyı kapatın. Sabit hızlı aracın iki geçişini ve 12 m/s sonucunu sınayın.

## A04 · P2 · Geri sarma doğru yanıtları unutturuyor

FİZ.9.1.1'in disiplinler ekranında 0 ve 1 numaralı olayları doğru eşleştirin. İki eşleşmeyi içeren kareyi kaydedip ilerleyin, o kareye geri dönün. Fizik uzmanının testinde “Kurulan Bağ” 2/6'dan 1/6'ya düştü. A01'deki çağrıyı atlamak bunu çözmüyor.

`src/core/sim_enhancements.js:400–424,522–535` Set nesnelerini kopyalamıyor ve eksik alanları silerek geri yüklüyor. `src/sims/grade9/heat_science.js:360–369,763–772` bu kümeleri kullanıyor. 9.1.2 ve 9.1.4'te de aynı veri tipi var. Öğrenme ilerlemesini fizik kaydından ayırın veya kümeleri bağımsız kopyalayın. Aynı karede doğru sayısı ve açılmış bilgiler değişmemeli.

## A05 · P2 · Işık kapısı taşınınca önceki ölçüm ekranda kalıyor

Geçiş tamamlandıktan sonra bir kapıyı sürükleyin. `src/core/sim_enhancements.js:266–281,349–370` yeni mesafeyi eski süre ve hızla birlikte yazıyor. Örneğin 2 m aralık ve 1 s için 2 m/s sonucundan sonra aralığı 4 m yapınca ekranda 4 m, 1 s ve 2 m/s birlikte kalabiliyor. Sürüklemede ölçümü geçersiz kılın. İki yeni geçiş olmadan sonuç görünmemeli.

## A06 · P2 · Öğretmen penceresi kapalıyken gelen oylar föye yansımıyor

Aynı tarayıcı profilinde öğretmen ve öğrenci sekmeleri açın. Öğretmen yoklamasını açıp kapatın. Diğer sekmeden oy verdikten sonra yoklamayı yeniden açmadan föyü görüntüleyin. Kod yolunda oy sayılıyor fakat föyde önceki toplam kalıyor. İlk oy ise kart hiç oluşmuyor.

`src/core/ar_and_classroom.js:1012–1029,1121–1143,1305–1314,1447–1453` içinde oturum sürüyor ancak föy kopyası yalnız öğretmen görünümü çizildiğinde üretiliyor. `src/core/advanced_features.js:195–202` bu kopyayı okuyor. Föy oluşturulurken deney ve tur kimliğiyle güncel oylara erişin. Açık, kapalı ve öğrenci sekmesinde bulunan öğretmen paneli için aynı toplamı sınayın. İki Chrome sekmesinde öğrenciye kayıt onayı geldi. Föyün okuduğu toplam 0, kart sayısı 0, öğretmen paneli yeniden açıldıktan sonra toplam 1 oldu.

## A07 · P2 · Video analizinde klavye ile yükleme ve nokta işaretleme eksik

`src/core/video_tracker.js:330–350,935–945,1062–1074` içinde dosya alanı display:none, etiketi odaklanamıyor. Nokta eklemek yalnız tuval tıklamasına bağlı. Düğmede Boşluk tuşu ise oynatmayı değiştiriyor. Fare kullanmadan Tab ile video seçip bir konum kaydetmeyi deneyin. Yerel dosya seçicisini klavyeden erişilebilir yapın, oklarla hareket eden bir işaretçi ve koordinat girişi sunun. Oynatma kısayolunu odaktaki düğmelerde durdurun. Chrome’da “Noktaları Temizle” odaktayken gönderilen Boşluk olayının varsayılan davranışı engellendi ve oynatma düğmesi “Duraklat” oldu. Dosya alanı gizli, tuvalin tabIndex değeri −1 idi. Ekran okuyucu testi yapılmadı.

## A08 · P2 · Tarayıcı paketi 3B yüklenmeden karar veriyor

`tests/test_virtual_lab_and_contrast.mjs:215–224` 400 ms bekleyip 3B görünümü kontrol ediyor. İlk koşuda 2B kaldığı için test durdu. Yalnız bu beklemeyi geçici kopyada 6 saniyeye çıkarınca 3B açıldı ve ardından 16 adet 3B denetimi geçti. `src/core/app.js:3080–3101` yükleme tamamlanana dek 2B gösteriyor. Testte süreyi sabit artırmak yerine görünümün etkinleşmesini veya açık hata sonucunu üst süre sınırıyla bekleyin.

## A09 · P2 · Grafik düğmesi için yanlış test beklentisi

Bekleme sorunu aşılınca `tests/test_virtual_lab_and_contrast.mjs:469–525` içindeki 9. testte geniş ve dar akış değerleri 3 ve 0,5 ile doğru çıktı. Yalnız tableOpens=false yüzünden paket durdu. FİZ.10.3.1'in grafiği var. `src/core/app.js:4873–4897` grafik olduğunda grafik panelini açıyor, grafik yoksa tabloya geçiyor. Testte tablo için btnOpenMeasurementTable kullanın. Ayrıca grafik düğmesini grafiği olan ve olmayan iki deneyde ayrı doğrulayın.
