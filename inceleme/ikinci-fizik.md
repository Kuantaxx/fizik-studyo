# İkinci denetim · Fizik ve öğretim · 9.46.41

13 Aralık 2026. Uygulama dosyaları değiştirilmedi. `node tests/verify_fizik_fixes.mjs` geçti. 174 modelde ekranlar ve tek tek kontrol seçenekleri, sayısal alt sınır, üst sınır ve başlangıç değeri ile 4.770 çözüm çıktısını taradım. Başlangıç ile 60 × 1/60 s veya erken bitiş durumlarında NaN, undefined ve Infinity metni bulmadım. Sayısal başlangıç ve üst sınırların hiçbiri kontrol adımının dışında kalmadı. Bu tarama tüm parametre kombinasyonlarını veya her eşitliğin fiziksel doğruluğunu kapsamaz.

Aşağıdaki sayılar Node testinden. C01 ayrıca ekip liderinin Chrome denemesiyle doğrulandı. Yaş ayrımı için ilk denetim kayıtları ve Git tabanı `a5c074d` kullanıldı. İlk rapordaki hataların doğrudan örnekleri yeni testleri geçiyor. C02–C06 aynı sorun ailelerinin farklı durumları veya daha önce de bulunan hatalar.

## C01 · P1 · Atwood düzeneğinde süre sıfırda kalıyor

**Yeni regresyon, A01 ile ilişkili.** FİZ.11.1.4, II. yasa, varsayılan koşullar. Bir saniyede model 1,1508 m yol alıyor, hız 2,2638 m/s ve genel sayaç 1 s. Fakat simT başlangıçta 0, II. yasa dalında artırılmıyor. Grafik ve föy 0 s gösteriyor. Git tabanında bu iki yer genel süreyi okuyordu. 174 deneyde varsayılan ve tek seçimli modları taradığımda genel saat ilerlerken yerel saatin sıfırda kaldığı bu modeli buldum.

`src/core/app.js:3197,3334`, `src/sims/grade11/dynamics.js:528,546,564,577–613`. II. yasa dalında da simT ilerlemeli. Hareket ve statik dengede birer saniye, yeniden başlatma ve geri sarma sonrası zamanları sınayın. Genel saate topluca dönmek C02'deki uyumsuzluğu büyütür.

## C02 · P1 · Dört çözüm paneli eski süreyle hesap yapıyor

**Önceden var, F03 kapsamı dışında kalmış.** Her satırda deneyi 1 s çalıştırın, duraklatıp belirtilen ayarı değiştirin. Yerel ölçüm sıfır anına dönüyor. Çözüm hâlâ 1 s kullanıyor.

| Deney | Yeni ayar | Model | Panel |
| --- | --- | --- | --- |
| 10.1.1 | A hızı 10 m/s | A 0, B 36 m | A 10, B 42 m |
| 10.1.2 | İlk hız 4 m/s | 4 m/s, 0 m | 6,5 m/s, 5,25 m |
| 10.1.3 | İlk hız 2 m/s | 2 m/s, 0 m | 4 m/s, 3 m |
| 11.1.3 | Kule 40 m | Başlangıçta yatay hız 18, düşey hız 0 m/s | Bileşke 20,59, düşey hız büyüklüğü 10 m/s |

`src/core/formula_and_sweep.js:677,745–758,1087–1114,2427–2442`, `src/sims/grade10/kinematics.js:94–106,318–330,1036–1048`, `src/sims/grade10/extra_tymm.js:422–433`. Çözümün anlık adımında her modelin ölçüm saati kullanılmalı. Başlangıç dışında değişimden 0,5 s sonrasını da karşılaştırın.

## C03 · P1 · Einstein fotoelektrik deneyine Galileo çözümü geliyor

**Önceden var, F05 ile ilişkili.** 9.1.3'te Bilim İnsanı listesinden Einstein'ı seçin. Frekans 7,4 × 10¹⁴ Hz iken foton 3,06 eV, maksimum kinetik enerji 0,76 eV. Çözüm 25° rampa, 2,96 m/s² ivme ve eşit zamanlarda alınan yolları anlatıyor. El-Cezerî su çarkında da aynısı var.

`src/core/formula_and_sweep.js:2293–2304,3497–3517`, `src/sims/grade9/extra_tymm.js:1208–1225,2139–2146`. Altı bilim insanını ayrı ele alın. Hazır çözümü olmayan sahnelerde ölçümü gösterip ilgisiz adımları kaldırın.

## C04 · P1 · Elmas prizma çözümünü diğer ekrandaki gizli indis belirliyor

**Önceden var, F01'den farklı kök neden.** 11.3.8'de ayrışma ekranına geçip Elmas seçin. Gelme 58°, tepe 60°. Ölçüm kırmızı ve mor için tam yansıma verirken panel n = 1,35 ve sınır 47,8° yazıyor. İlk ekrandaki n'yi 1,75 yapıp aynı elmas deneyine dönün. Ölçüm aynı, sınır bu kez 34,8°. Modelin 580 nm'deki Cauchy bağıntısı n ≈ 2,4134, kritik açı ≈ 24,48° verir.

`src/sims/grade11/extra_tymm_b.js:277–305,385–415,798–819`, `src/core/formula_and_sweep.js:2695–2707`. Ayrışma ekranında dalga boyu belirtilmiş malzeme indisini kullanın. İlk ekranda da gizli theta1 ve apex yerine mevcut ışın geometrisine dayanın. Diğer ekranın denetimlerini değiştirerek bağımsızlık testi yapın.

## C05 · P1 · Aşağı atışta yanlış ara eşitlikler

**Önceden var.** 11.1.2-dusey, ilk hız −10 m/s, yükseklik 10 m, g = 10 m/s². Çözüm “−10 / 10 = 0 s” ve “10 + (−10)²/(2×10) = 10 m” yazıyor. Sol taraflar −1 s ve 15 m. Sonuçların fiziksel anlamı doğru, yazılan hesaplar yanlış.

`src/core/formula_and_sweep.js:728–740`, `src/sims/grade11/projectiles.js:303–305`. İlk hız aşağıysa gözlem aralığında en yüksek konumun başlangıç noktası olduğunu açıklayın. Negatif, sıfır ve pozitif hızlarla metindeki eşitlikleri sınayın.

## C06 · P2 · Alt mod değişince soru hangi düzeneğe ait olduğunu söylemiyor

**Önceden var, F07'nin kalan kullanım sorunu.** Farklı seçimleri birer birer deneyerek 702 dinamik soru gösterimini kontrol ettim. Tekrarlar dahil 30 gösterimde sorulan kontrol o alt modda gizliydi. Etkilenen 11 deney 9.1.1, 9.1.3, 9.1.4, 9.4.5, 9.4.6-zengin, 10.4.3, 10.4.5, 11.1.4, 12.2.6, 12.3.6 ve 12.4.8.

11.1.4 temel ekranda I. yasayı seçip kavram testine geçin. İkinci dinamik karşılaştırma m₂'yi 6 kg'dan 2 kg'a değiştirmeyi istiyor. m₂ bu modda gizli. Soru “diğer ayarlar varsayılan” diyor ve II. yasaya dönünce yapılabiliyor. Bu bir cevap anahtarı hatası değil. Testin başlığında gereken alt modu açıkça adlandırın veya seçili alt modu koruyarak iki koşuyu yeniden üretin. Soru önbelleği de buna göre yenilenmeli.

`src/core/socratic_missions.js:2494–2497,2551,3276–3291`, `src/sims/grade11/dynamics.js:489–503`. Test görünürlük denetimini yalnız varsayılan seçimle yapan `tests/verify_fizik_fixes.mjs:43–54` kapsamını genişletin.
