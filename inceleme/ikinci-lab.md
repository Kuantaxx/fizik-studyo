# İkinci inceleme · Serbest laboratuvar

`tests/verify_{lab_fixes,sandbox,sandbox_circuit,sandbox_heat}.mjs` dosyalarının dördü de Node ile geçti. Aşağıdaki ek kontrollerde hesapları Node ile sınadım, arayüzün davranışını kaynak koddan izledim. Tarayıcıda elle doğrulama yapmadım. Aksi belirtilmedikçe satırlar `src/core/sandbox_lab.js` içindedir. HEAD ile karşılaştırma, bu bulguların son düzeltmelerden kaynaklandığını kesinleştirmiyor.

## B01 · Yüksek · Üç optik deneyinde grafik ve kayıt kapalı

L07'nin düzelttiği hesap doğru sonuç veriyor ama önceki açı koşulu hâlâ devrede. `sandbox_curriculum_presets.js:1653,1660,1718` içindeki FİZ.11.3.4, FİZ.11.3.4-destek ve FİZ.11.3.10 deneylerini sırayla açın. `opticalImagePlot` sırasıyla 1,780 m, 1,907 m ve −1,882 m görüntü uzaklığı hesaplıyor. Hiçbirinde lazer yok. 1236–1266 ve 5887'de çıkış açısı oluşmayınca 4860 boş ölçüm döndürüyor. 4944–4952 kaydı kapatıp grafiği siliyor ve 5077 çalışmıyor. Cisimli düzende görüntü uzaklığını ölçüm olarak kullanın ve grafiği açı koşulundan ayırın. Üç önayarda da grafiği ve düğmeyi birlikte sınayın.

## B02 · Yüksek · İkinci mercekte çizim ile grafik ters sonuç veriyor

L07 grafik ve çizim için ortak optik eleman seçimi sağlamıyor. Yatay eksende cismi x=100, ince kenarlı merceği x=400, kalın kenarlı merceği x=600 konumuna koyun. Odak büyüklüklerini 100 piksel seçin. B01 engelini aşmak için bir lazer ekleyin ve ikinci merceği seçin. 2974–2987 grafikte seçili mercek için 5 m cisim uzaklığında −0,833 m sanal görüntü veriyor. 1363–1377 ve `sandbox_3d_circuit_optics.js:710–737` ilk merceği kullanıyor. Çizim hesabı 3 m cisim uzaklığında +1,5 m gerçek görüntü veriyor. Önceki sürümde de seçim ayrışıyordu. Grafik ve iki çizim aynı cisim ve eleman çiftini kullanmalı, tek eleman yaklaşımı açıkça belirtilmeli.

## B03 · Yüksek · Kondansatör boşalırken yüklerin toplam gücü sıfır görünüyor

FİZ.12.2.6-zengin için `solveCircuitMNA(c,0)` çağrısında 3 numaralı ampul 5,534245 W, diğer yükler 0,614916, 2,619761 ve 1,164338 W tüketiyor. Toplam 9,93326 W. Kondansatörün −9,93326 W katkısıyla ekrandaki toplam yaklaşık 8,64 × 10⁻¹⁴ W oluyor. 16 ms sonra 1,625 W tüketim yine sıfıra yakın görünüyor. 780–784, 4415 ve 4812'de işaretli güç toplamı yük gücü olarak sunuluyor. 4701'deki görev de devre akımını yalnız kaynak akımıyla sınadığı için bu durumda geçmiyor. L01–L02 sonrasında kalan sorunu çözmek için enerji depolayan elemanların gücünü ayrı gösterin, akım görevinde dal akımlarına bakın.

## B04 · Yüksek · Kondansatör gerilimi uyarısız sabitleniyor

1 A akım kaynağıyla başlangıçta yüksüz 1000 µF kondansatörün aynı adlı uçlarını bağlayın. İki kez `solveCircuitMNA(c,0.04)` çağırın. Seçilen yön için gerilim −40 V ardından −80 V olmalı. İki adımda da iç gerilim −40 V kalıyor. Akım −1 A, uç geriliminin büyüklüğü 41,5 V ve hata bayrağı kapalı. 681–685, 771–777, 4308 ve 4337'de izin verilen değerler bu sınıra hemen ulaşıyor. Önceden de bulunan sınırda simülasyonu açıklama ile durdurun veya fiziksel durumu koruyun. Kayıt biçimindeki `sandbox_save.js` ±50 V sınırını da birlikte sınayın.

## B05 · Orta · En az 49 önayarda ayar değeri kaydırıcıyla seçilemiyor

174 önayarın başlangıç değerlerini ilgili kontrollerin alt sınır, üst sınır ve adımlarıyla karşılaştırdım. 11 önayarda aralık aşımı, 38 ek önayarda adım uyuşmazlığı var. FİZ.11.2.13-iletim 36 V ile açılıyor ancak üst sınır 24 V. FİZ.11.1.1-vakum 0,4 kg, alt sınır 0,5 kg. FİZ.10.1.3 rampası 10,5 m, üst sınır 8,5 m. FİZ.12.3.7-zengin 5,5 Hz, üst sınır 4,5 Hz. 23 dalga kaynağında −65 ile +65 arasında 2 adımlı hız kontrolü sıfıra dönmeyi engelliyor. 4160–4187, 4303–4308, 4456–4469 ve 4491–4495'i inceleyin. L11 denetimini tüm parametrelere genişletin ve her başlangıç değerinin geri seçilebildiğini sınayın.

## B06 · Orta · Alan görevi ölçümden farklı birim kullanıyor

10 A teli (500,260), probu (520,260) konumuna koyun. 2289–2294'te hesaplanan 0,004 mT, 4868–4869'da 4 µT görünüyor. 4718'deki >2 görevi ise elektrik ve manyetik alanın ham büyüklüklerini karşılaştırıyor. 4556'daki akım sınırı ve 0,15 m asgari uzaklıkla tek telde en fazla 0,0133 mT elde ediliyor. Görevi etkin ölçümün değeri ve açıkça belirtilen birimiyle değerlendirin.

## B07 · Orta · Isı kaydı yapılmadan görev tamamlanıyor

Isı deneyini açıp 1,5 saniyeden fazla çalıştırın. Kayıt düğmesine dokunmayın. 4725'teki “Isı deneyini başlat ve kaydet” koşulu yalnızca saate bakıyor. 4760–4768 ve 5142–5149'daki görev ve kayıt akışlarını bağlayarak aynı deneyde en az bir kayıt arayın.

## B08 · Orta · Farklı devrelerden ölçümler aynı regresyona giriyor

FİZ.10.2.5 ve FİZ.12.2.6-zengin önayarlarında 3 numaralı ampulün gücünü farklı zamanlarda kaydedin. İlk güçler sırasıyla 5,06039 ve 5,534245 W. 3292, 3430 ve 6413–6425'te deney yüklenince saat sıfırlanıyor fakat 4916–4935 ve 5142'de kayıtlar sekmeye göre saklanıyor. L03 filtresi birim, etiket ve bileşen kimliği aynı olduğundan farklı deneylerin satırlarını aynı doğruya katıyor. Kayıtlara deney oturumu kimliği ekleyin ve önceki ölçümleri erişilebilir tutarak uyumu oturuma göre ayırın.
