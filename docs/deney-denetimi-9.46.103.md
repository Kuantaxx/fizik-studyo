# Fizik Stüdyo 9.46.103 deney denetimi

184 deneyin tamamında 2B çizim ve ölçüm, 170 deneyde ayrıca 3B sahne kontrol edildi. Katalogda birden fazla sekme içeren deneyler toplamı 198 ekrana çıkarıyor. Bunlardan 180'i 3B düzenek içeriyor. Yalnızca 2B sunulan 14 deneye yeni 3B model eklenmedi.

## Ölçümle çelişen 3B göstergeler

Aşağıdaki değerler aynı varsayılan ayarlarda, düzeltmeden önceki ve sonraki taramalarda okundu. Son sütun ortak fizik modeline göre düzeltilmiş göstergeyi verir.

| Deney | Önce | Sonra |
|---|---|---|
| 9.2.4-zengin · Vektör bileşkesi | 2,75 br ve 45° | 9,62 br ve 41,5° |
| 9.4.6-zengin · Isı geçirgenliği ve akı büyüklüğü | 0,46 W/(m²·K) ve 10,1 W/m² | 0,43 W/(m²·K) ve 9,5 W/m² |
| 10.2.5-zengin · Aydınlatma | 63 W ve 11,3 kWh/ay | 83 W kurulu güç ve sensör etkisiyle 137 kWh/yıl |
| 10.3.4-destek · Seri devre | 3 V ve 0,30 A | 12 V ve 1,20 A |
| 10.4.6-zengin · Tel frekansı ve dalga hızı | 246,4 Hz ve 320 m/s | 236,0 Hz ve 307 m/s |
| 12.1.4-zengin · Su roketinin tahmini yüksekliği | 48,9 m | 34,0 m |
| 12.2.6-zengin · Elektrikli ve benzinli araç verimi | %88 ve %20 | %70 ve %14 |

## Diğer düzeltmeler

- **Dar çizim alanları.** Öz ısı, vektör bileşenleri ve fotoelektrik deneylerinde sabit boşluklar küçülen şekillerden büyük olabiliyordu. Isıtıcı genişliği, açı ölçeği ve tüp çeperi kullanılabilir alana bağlandı.
- **Kuvvet ve hareket.** Fren deneyinde araç bir karede engeli geçip durduğunda yazılım artık tamponun temas ettiği anı ve o andaki hızı hesaplıyor. Grafik bu zamanı kullanıyor. Simülasyon saati geriye alınmıyor. Eğimli virajda araç ve kuvvet okları birlikte kayıyor. Eğik düzlemde sürtünme oku yükün hareketine ters yöneliyor.
- **Kaldırma kuvveti.** Denizaltının 3B konumu ve kuvvetleri anlık derinliği izliyor. Para yüklenen kabın 2B ve 3B modelleri aynı suya batma oranını kullanıyor.
- **Isı ve elektrik.** Yalıtımsız duvarın grafik noktası 0 cm'de. Sıcaklık profili, ısı akısı ve formül çözümü güncel iç sıcaklığa bağlı. Sıcaklığın iletken direncine etkisi ve Wheatstone köprüsünün yük altındaki gerilimi ortak hesaplara taşındı.
- **Optik ve dalgalar.** İnce konum ayarı hem görüntü uzaklığını hem sınıflandırmayı değiştiriyor. Birleşik optik ekranda işlevsiz ayarlar gizlendi. Ses ve ışık karşılaştırması seçilen uzaklığı ve hava sıcaklığını kullanıyor. Gidiş dönüş süresi ultrason, sonar ve radarda gösteriliyor.
- **Yay ve atom.** Yayın seçilen tablo satırı, ek yükü, cetveli ve grafiği eşleştirildi. 20 N/m yayda 35 N için denge uzaması 175 cm. Öğrenci yükü değiştirince kancanın geçici salınımı denge değerinden ayrılabiliyor. Elektronsuz hidrojen iyonunda uyarılma ayarı ve elektron enerjisi grafiği gizlendi.
- **Zamanlama.** Transistördeki yük akışı, planör, rota ve çeşitli 3B hareketler simülasyon saatini izliyor. Duraklatma sırasında yeni kare çizilmesi hareketi ilerletmiyor.

## Denetim yöntemi ve sonuçlar

| Kontrol | Sonuç |
|---|---|
| Fizik ve katalog | 6.026 senaryo, 30.130 ölçüm ve 29.517 canlı grafik kontrolü geçti |
| Tarayıcıda 2B ve 3B | 4.761 senaryo geçti. Çizim veya duraklatma kontrolünde başarısız ekran kalmadı |
| Uygulama | Görünüm geçişleri, birlikte çalışan saatler, ekran boyutları ve 70 hazır ayar seçimi geçti |
| Dağıtım | Sürüm, çevrimdışı çalışma, web derlemesi ve dört dağıtım arşivinin SHA-256 kontrolleri geçti |

Fizik taraması varsayılanları, hazır ayarları, uç değerleri ve deney başına 16 değişken ayar kümesini kullandı. Her senaryoda beş kez ölçüm yapıldı. Canlı grafik noktalarının sınırları ve varsa eğriyle uyumu denetlendi. Deneyin bitişinden sonraki ölçümler son durumu okudu.

Chrome'da Canvas ve WebGL ile 4.761 senaryonun tamamı hem standart hem de iki kat piksel yoğunluğunda çalıştırıldı. Tabloda aynı senaryo bir kez sayıldı. 2B için 960 × 600 ve 375 × 610, 3B için 480 × 300 ve 300 × 480 ölçüleri seçildi. Ayrıca 2B çizim 96 × 96 pikselde 0,6 kat yakınlaştırmayla sınandı. Bu stres testi çok küçük alanda çizim hatası arar, metinlerin bu boyutta okunabildiğini göstermez. 3B başlangıçta ve 73 adım sonrasında ekrana çizildi. Daha erken biten deneylerde son kare kullanıldı. Diğer örneklerde sahne güncellendi ve görünür nesnelerin dönüşümleri ile köşe koordinatları denetlendi. Duraklatma testinde aynı durum art arda çizilerek geometri ve ölçümler karşılaştırıldı. Altı deneyin 3B göstergelerindeki başlangıç değerleri ayrıca testte kayıtlı beklenen sayılarla karşılaştırıldı.

**Kapsam sınırı.** Sayılar farklı test gruplarına aittir ve birbirleriyle örtüşebilir. Her kombinasyonun fiziksel doğruluğu bağımsız bir referansla karşılaştırılmadı. Denetim piksel düzeyinde görsel onay veya fiziksel cihaz testi içermiyor. Geometrinin aynı kalması, yalnızca göstergeyi, grafiği veya belirli bir çalışma koşulunu etkileyen kontrollerde beklenebilir.

### Yeniden çalıştırma

Proje kökünde `npm run build` ve `npm test` komutlarını çalıştırın. Yerel sunucuyu `python3 -m http.server 8080 --bind 127.0.0.1` ile açın. İkinci terminalde `npm run test:browser` ve ardından `npm run test:scenes` komutlarını çalıştırın. Sahne taraması sonuçları `scene-audit.json` dosyasına kaydeder ve konumunu terminalde gösterir.

## Deney bazında kapsam

Ekran sayısı aynı deneyin farklı sekmelerini içerir. **Yalnız 2B** satırlarında katalogda 3B düzenek bulunmuyor. Grafik sütunu, canlı noktası bulunan grafiklerdeki kontrol sayısıdır.

### 9. sınıf · 43 deney

| Kod | Deney | Görünüm | Ekran | Sahne senaryosu | Fizik senaryosu | Ölçüm | Grafik |
|---|---|---|---:|---:|---:|---:|---:|
| FİZ.9.1.1 | Fizik Bilimi ve Diğer Disiplinlerle İlişkisi | **Yalnız 2B** | 2 | 74 | 120 | 600 | 600 |
| FİZ.9.1.1-yontem | Bilimsel Yöntem ve Kontrollü Deney | 2B ve 3B | 1 | 30 | 35 | 175 | 175 |
| FİZ.9.1.2 | Fiziğin Alt Dalları ve Teknolojik Uygulamalar | **Yalnız 2B** | 2 | 55 | 96 | 480 | 480 |
| FİZ.9.1.3 | Fizik Bilimine Yön Verenler | **Yalnız 2B** | 2 | 60 | 82 | 410 | 410 |
| FİZ.9.1.4 | Bilimsel Araştırma Merkezleri | **Yalnız 2B** | 2 | 67 | 104 | 520 | 520 |
| FİZ.9.2.1 | Temel ve Türetilmiş Nicelikler | 2B ve 3B | 1 | 27 | 32 | 160 | 160 |
| FİZ.9.2.1-kumpas | Kumpas ve Mikrometre ile Hassas Ölçüm | **Yalnız 2B** | 1 | 27 | 33 | 165 | 165 |
| FİZ.9.2.2 | Skaler ve Vektörel Nicelikler | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.9.2.3 | Aynı Doğrultulu Vektörler | 2B ve 3B | 1 | 26 | 30 | 150 | 150 |
| FİZ.9.2.4 | Vektörlerin Toplanması ve Bileşenlerine Ayrılması | 2B ve 3B | 1 | 30 | 34 | 170 | 170 |
| FİZ.9.2.4-zengin | Ölçekli Vektörlerin Bileşkesi (k₁A + k₂B + k₃C) | 2B ve 3B | 1 | 31 | 33 | 165 | 165 |
| FİZ.9.2.4-destek | İki Vektörün Adım Adım Toplanması (Kareli Düzlem) | 2B ve 3B | 1 | 27 | 31 | 155 | 155 |
| FİZ.9.2.5 | Doğadaki Dört Temel Kuvvet | 2B ve 3B | 1 | 20 | 27 | 135 | 135 |
| FİZ.9.2.6 | Hareketin Temel Kavramları (Konum, Yol, Yer Değiştirme, Sürat, Hız) | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.9.2.6-zengin | Sürat Göstergesinden Hız Göstergesine (Pusula + GPS) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.9.2.6-destek | Alınan Yol ve Yer Değiştirme (Adım Adım) | **Yalnız 2B** | 1 | 20 | 26 | 130 | 130 |
| FİZ.9.2.7 | Hareket Türleri (Öteleme, Dönme, Titreşim ve Yuvarlanma) | 2B ve 3B | 1 | 18 | 25 | 125 | 125 |
| FİZ.9.3.1 | Basınç ve Yüzey Alanı (Katı Basıncı) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.9.3.2 | Sıvı Basıncı ve Bileşik Kaplar | 2B ve 3B | 1 | 22 | 29 | 145 | 145 |
| FİZ.9.3.2-uboru | U-Borusu ve Sıvı Basıncı | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.9.3.3 | Sıvılarda Basıncın Günlük Hayat Uygulamaları (Pascal İlkesi ve Hidrolik) | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.9.3.4 | Açık Hava Basıncı ve Barometre | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.9.3.4-manometre | Açık ve Kapalı Uçlu Manometre | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.9.3.5 | Kaldırma Kuvvetini Etkileyen Değişkenler (Arşimet İlkesi) | 2B ve 3B | 1 | 28 | 33 | 165 | 67 |
| FİZ.9.3.5-tasirma | Taşırma Kabı ve Kaldırma Kuvveti | 2B ve 3B | 1 | 24 | 29 | 145 | 58 |
| FİZ.9.3.5-zengin | Hava Kesesi ve Denizaltı Dalış Dengesi | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.9.3.5-destek | Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.9.3.6 | Kaldırma Kuvveti ve Sıvı Basınç Kuvveti İlişkisi | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.9.3.7 | Akışkanlarda Sürat–Basınç İlişkisi: Bernoulli İlkesi (Venturi Borusu) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.9.3.7-kanat | Bernoulli İlkesi: Kanat ve Çatı | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.9.3.7-zengin | Motorsuz Model Uçak (Planör) ve Süzülme Menzili | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.9.3.7-destek | İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi) | 2B ve 3B | 1 | 19 | 25 | 125 | 125 |
| FİZ.9.4.1 | İç Enerji, Isı ve Sıcaklık | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.9.4.2 | Öz Isı ve Isı Sığası | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.9.4.2-zengin | Özel Termometre Tasarımı ve Ölçeklendirme (°X – °C – K) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.9.4.3 | Hâl Değişimi ve Isınma Eğrisi | 2B ve 3B | 1 | 19 | 25 | 125 | 125 |
| FİZ.9.4.3-destek | Öz Isı ve Sıcaklık Artışı (İki Kap Karşılaştırması) | **Yalnız 2B** | 1 | 21 | 27 | 135 | 135 |
| FİZ.9.4.4 | Isıl Denge ve Kalorimetre | 2B ve 3B | 1 | 28 | 32 | 160 | 160 |
| FİZ.9.4.4-buzsu | Buz–Su Karışımında Isıl Denge | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.9.4.5 | Isı Aktarım Yolları | 2B ve 3B | 1 | 26 | 32 | 160 | 160 |
| FİZ.9.4.5-zengin | Bimetal Termostat ve Isı Pompası | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.9.4.6 | Katı Maddelerde Isı İletim Hızı | 2B ve 3B | 1 | 30 | 34 | 170 | 170 |
| FİZ.9.4.6-zengin | Çok Katmanlı Bina Isı Yalıtımı ve U-Değeri | 2B ve 3B | 1 | 27 | 32 | 160 | 160 |

### 10. sınıf · 41 deney

| Kod | Deney | Görünüm | Ekran | Sahne senaryosu | Fizik senaryosu | Ölçüm | Grafik |
|---|---|---|---:|---:|---:|---:|---:|
| FİZ.10.1.1 | Yatay Doğrultuda Sabit Hızlı Hareket | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.10.1.1-destek | Günlük Hayattan Adım Adım Hareket Grafiği Okuma | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.10.1.2 | İvme ve Hız Değişimi (Bir Boyutta Sabit İvmeli Hareket) | 2B ve 3B | 1 | 18 | 24 | 120 | 120 |
| FİZ.10.1.3 | Yatay Doğrultuda Sabit İvmeli Hareket Grafikleri | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.10.1.3-fren | Tepki Süresi ve Durma Mesafesi | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.10.1.3-zengin | Çoklu Hareketli ve Hareket Grafikleri | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.10.2.1 | İş ve Kuvvet–Yer Değiştirme Grafiği | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.10.2.1-destek | İş ve Kinetik Enerji Temeli | **Yalnız 2B** | 1 | 21 | 26 | 130 | 130 |
| FİZ.10.2.2 | İş ve Güç (Kule Vinç) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.10.2.3 | Enerji Biçimleri ve Dönüşüm Zinciri | 2B ve 3B | 1 | 24 | 30 | 150 | 150 |
| FİZ.10.2.4 | Mekanik Enerjinin Korunumu | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.10.2.5 | Yenilenebilen ve Yenilenemeyen Enerji Kaynakları | 2B ve 3B | 1 | 22 | 28 | 140 | 140 |
| FİZ.10.2.5-zengin | Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.10.3.1 | Elektrik Devresi ve Potansiyel Farkı (Su Tesisatı Analojisi) | 2B ve 3B | 1 | 19 | 25 | 125 | 125 |
| FİZ.10.3.2 | Elektrik Yükünün Hareketi ve Elektrik Akımı (Katı–Sıvı İletimi) | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.10.3.2-destek | Ohm Yasası Temel Devre | **Yalnız 2B** | 1 | 18 | 24 | 120 | 120 |
| FİZ.10.3.3 | Elektrik Akımı ve Ohm Yasası | 2B ve 3B | 1 | 18 | 24 | 120 | 120 |
| FİZ.10.3.3-direnc | İletkenin Direnci ve Reosta | 2B ve 3B | 1 | 25 | 30 | 150 | 150 |
| FİZ.10.3.3-zengin | Sıcaklığın Dirence Etkisi ve Direnç Renk Kodları | 2B ve 3B | 1 | 24 | 30 | 150 | 150 |
| FİZ.10.3.4 | Dirençlerin Seri, Paralel ve Birleşik Bağlanması (Karışık Devre) | 2B ve 3B | 1 | 27 | 31 | 155 | 155 |
| FİZ.10.3.4-lamba | Lamba Parlaklığı ve Elektriksel Güç | 2B ve 3B | 1 | 25 | 31 | 155 | 155 |
| FİZ.10.3.4-olcum | Ampermetre ve Voltmetre Bağlantısı | 2B ve 3B | 1 | 22 | 28 | 140 | 140 |
| FİZ.10.3.4-zengin | Wheatstone Köprüsü ve Bilinmeyen Direnç | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.10.3.4-destek | Temel Seri ve Paralel Devre (Rehberli Veri Tablosu) | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.10.3.5 | Üreteçleri Seri ve Paralel Bağlama | 2B ve 3B | 1 | 22 | 28 | 140 | 115 |
| FİZ.10.3.5-zengin | EMK (ε), İç Dirençli Üreteç ve Batarya Süresi | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.10.3.6 | Aşırı Yük ve Sigorta Koruması | 2B ve 3B | 1 | 26 | 30 | 150 | 150 |
| FİZ.10.3.7 | Topraklama ve Kaçak Akım Rölesi | 2B ve 3B | 1 | 21 | 28 | 140 | 140 |
| FİZ.10.4.1 | Periyodik Hareketler: Basit Sarkaç ve Yay Sarkacı | 2B ve 3B | 1 | 30 | 32 | 160 | 160 |
| FİZ.10.4.1-zengin | Sarkaç ve Yay Periyodu Deneyi | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.10.4.2 | Enine ve Boyuna Dalgalar | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.10.4.2-destek | Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.10.4.3 | Dalgaların Sınıflandırılması | 2B ve 3B | 1 | 25 | 30 | 150 | 110 |
| FİZ.10.4.4 | Yay Dalgaları ve Yansıma | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.10.4.4-ortam | Ses ve Işık Dalgalarının Farklı Ortamlarda Yayılması | 2B ve 3B | 1 | 28 | 34 | 170 | 170 |
| FİZ.10.4.4-girisim | Yay Atmalarının Girişimi | 2B ve 3B | 1 | 25 | 30 | 150 | 150 |
| FİZ.10.4.5 | Su Dalgalarında Yansıma ve Kırılma | 2B ve 3B | 1 | 27 | 31 | 155 | 140 |
| FİZ.10.4.6 | Rezonans ve Sismik İzolatör | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.10.4.6-ses | Ses Dalgaları ve Rezonans | 2B ve 3B | 1 | 27 | 32 | 160 | 160 |
| FİZ.10.4.6-zengin | Gerilmiş Müzik Teli: Frekans ve Harmonikler | 2B ve 3B | 1 | 28 | 34 | 170 | 170 |
| FİZ.10.4.7 | Deprem Dalgaları ve Sismograf | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |

### 11. sınıf · 59 deney

| Kod | Deney | Görünüm | Ekran | Sahne senaryosu | Fizik senaryosu | Ölçüm | Grafik |
|---|---|---|---:|---:|---:|---:|---:|
| FİZ.11.1.1 | Serbest Düşme | 2B ve 3B | 1 | 25 | 30 | 150 | 150 |
| FİZ.11.1.1-vakum | Vakumda Serbest Düşme | 2B ve 3B | 1 | 22 | 29 | 145 | 145 |
| FİZ.11.1.2 | Yer Çekimi İvmesi Ölçümü | 2B ve 3B | 1 | 22 | 28 | 140 | 140 |
| FİZ.11.1.2-dusey | İlk Hızlı Serbest Düşme (Düşey Atış) | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.11.1.2-zengin | Gezegenlerde Çekim İvmesi ve Hareketli Referans | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.11.1.2-destek | Serbest Düşme Adım Adım | **Yalnız 2B** | 1 | 20 | 26 | 130 | 130 |
| FİZ.11.1.3 | İki Boyutta Sabit İvmeli Hareket (Yatay Atış) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.1.3-egik | İki Boyutta Sabit İvmeli Hareket (Eğik Atış) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.1.3-zengin | İki Boyutta Sabit İvmeli Hareket: Hareketli Referans ve Farklı Yükseklikler | 2B ve 3B | 1 | 26 | 30 | 150 | 150 |
| FİZ.11.1.3-destek | Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma | 2B ve 3B | 1 | 21 | 28 | 140 | 140 |
| FİZ.11.1.4 | Newton’ın Hareket Yasaları (Atwood Düzeneği) | 2B ve 3B | 2 | 60 | 76 | 380 | 298 |
| FİZ.11.1.4-destek | Tek Cisimde Newton Yasaları ve Yatay Sürtünme | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.11.1.5 | Serbest Cisim Diyagramı (Eğik Düzlem) | 2B ve 3B | 1 | 24 | 28 | 140 | 99 |
| FİZ.11.1.5-asansor | Asansörde Dinamometre | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.11.1.6 | Statik ve Kinetik Sürtünme | 2B ve 3B | 1 | 27 | 31 | 155 | 155 |
| FİZ.11.1.7 | Sürtünme Kuvveti ve Temas Alanı | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.11.1.8 | Limit Hız ve Hava Direnci | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.1.9 | Düzgün Çembersel Hareket: Yörünge ve Hız Vektörü | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.11.1.9-konik | Düzgün Çembersel Hareket: Konik Sarkaç | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.1.9-silindir | Düzgün Çembersel Hareket: Döner Silindir | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.11.1.9-zengin | Yarış Arabası Aerodinamiği: Bastırma Kuvveti ve Viraj Hızı | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.1.10 | Düzgün Çembersel Hareket: Eğimli Viraj ve Merkezcil Kuvvet | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.11.1.10-yatay | Düzgün Çembersel Hareket: Yatay Viraj | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.11.1.10-zengin | Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.2.1 | Elektriksel Kuvvet (Coulomb Yasası) | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.11.2.2 | Elektriksel Alan (2B Bileşke) | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.11.2.3 | Faraday Kafesi ve Zırhlama | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.11.2.4 | Mıknatıs ve Manyetik Alan | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.11.2.4-zengin | Diyamanyetik, Paramanyetik ve Ferromanyetik Maddeler | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.11.2.5 | Düz Telin Manyetik Alanı | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.2.6 | Akım Makarası Manyetik Alanı | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.2.7 | Elektromıknatısların Kullanım Alanları | 2B ve 3B | 1 | 27 | 32 | 160 | 160 |
| FİZ.11.2.8 | Akım Geçen Tele Manyetik Kuvvet | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.2.8-paralel | Paralel Teller Arası Manyetik Kuvvet | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.2.9 | Elektrik Motorunun Çalışma Prensibi ve Manyetik Kuvvet | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.11.2.10 | Manyetik Akı ve Yüzey Açısı | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.11.2.11 | İndüksiyon Akımı ve İndüksiyon Gerilimi (Faraday–Lenz Yasaları) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.2.11-ozinduksiyon | Özindüksiyon Akımı ve Bobin (RL Devresi) | **Yalnız 2B** | 1 | 24 | 29 | 145 | 145 |
| FİZ.11.2.11-ray | Manyetik Alanda Kayan Çubuk | 2B ve 3B | 1 | 29 | 33 | 165 | 165 |
| FİZ.11.2.11-zengin | Metal Dedektörü: Girdap Akımı ve Cevher Tespiti | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.11.2.12 | Alternatif (Değişken) Akım (Alternatör) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.2.13 | İdeal Transformatör | 2B ve 3B | 1 | 26 | 30 | 150 | 150 |
| FİZ.11.2.13-iletim | Elektrik İletim Hattı ve Transformatör | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.11.3.1 | Işık Şiddeti, Işık Akısı ve Aydınlanma | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.11.3.1-golge | Tam Gölge, Yarı Gölge ve Tutulmalar | **Yalnız 2B** | 1 | 30 | 34 | 170 | 170 |
| FİZ.11.3.2 | Düzlem Aynada Yansıma | 2B ve 3B | 4 | 75 | 144 | 720 | 720 |
| FİZ.11.3.3 | Küresel Aynalar: 4 Temel Özel Işın | 2B ve 3B | 1 | 22 | 29 | 145 | 145 |
| FİZ.11.3.4 | Küresel Aynalar: Odak Keşfi ve Görüntü | 2B ve 3B | 3 | 85 | 135 | 675 | 675 |
| FİZ.11.3.4-destek | Hazır Modelde Küresel Ayna ve Mercek Görüntüsü | 2B ve 3B | 1 | 25 | 31 | 155 | 155 |
| FİZ.11.3.5 | Snell Yasası ve Tam Yansıma | 2B ve 3B | 1 | 22 | 27 | 135 | 120 |
| FİZ.11.3.5-zengin | Paralel Yüzlü Ortamda Yanal Kayma ve Refraktometre | 2B ve 3B | 1 | 25 | 31 | 155 | 155 |
| FİZ.11.3.5-destek | Işığın Kırılması ve Normal Yaklaşımı | **Yalnız 2B** | 1 | 18 | 24 | 120 | 120 |
| FİZ.11.3.6 | Görünür Derinlik ve Kırılma | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.11.3.7 | Fiber Optik Kablo ve Tam Yansıma | 2B ve 3B | 1 | 21 | 26 | 130 | 125 |
| FİZ.11.3.8 | Prizmalar ve Birleşik Sistemlerde Işın Yolu | 2B ve 3B | 2 | 45 | 80 | 400 | 350 |
| FİZ.11.3.9 | Mercekler: Odak Keşfi ve Görüntü | 2B ve 3B | 3 | 84 | 132 | 660 | 660 |
| FİZ.11.3.10 | Mercekler: Görüntü Hesabı ve Büyüteç | 2B ve 3B | 1 | 23 | 28 | 140 | 140 |
| FİZ.11.3.10-goz | Göz Kusurları ve Mercekler | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.11.3.10-zengin | Birleşik Optik Sistem: Teleskop (Kepler) ve Mikroskop | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |

### 12. sınıf · 41 deney

| Kod | Deney | Görünüm | Ekran | Sahne senaryosu | Fizik senaryosu | Ölçüm | Grafik |
|---|---|---|---:|---:|---:|---:|---:|
| FİZ.12.1.1 | Tork ve Dönme Dengesi | 2B ve 3B | 1 | 27 | 30 | 150 | 150 |
| FİZ.12.1.1-destek | Dik Kuvvetle Tork ve Kütle Merkezi | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.12.1.2 | Denge, Kütle Merkezi ve Ağırlık Merkezi | 2B ve 3B | 1 | 27 | 30 | 150 | 150 |
| FİZ.12.1.3 | İtme (İmpuls) ve Momentum Değişimi | 2B ve 3B | 2 | 45 | 70 | 350 | 350 |
| FİZ.12.1.3-zengin | Balistik Sarkaç ve Momentum–Enerji Korunumu | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.12.1.4 | Momentumun Korunumu (Çarpışma ve Patlama) | 2B ve 3B | 1 | 31 | 35 | 175 | 175 |
| FİZ.12.1.4-zengin | Su Roketi Tasarımı (Basınç, Su Oranı ve İrtifa) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.12.1.5 | Eylemsizlik Momenti ve Yuvarlanma | 2B ve 3B | 1 | 24 | 28 | 140 | 140 |
| FİZ.12.1.6 | Açısal Momentumun Korunumu | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.12.2.1 | Yay Sabiti Deneyi (Hooke Yasası) | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.12.2.1-destek | Hazır Veri Tablosuyla Yay Deneyi | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.12.2.2 | Yay Sabiti ve Geri Çağırıcı Kuvvet (Hooke Yasası) | 2B ve 3B | 1 | 18 | 24 | 120 | 120 |
| FİZ.12.2.2-zengin | Yayların Seri, Paralel ve Karışık Bağlanması | 2B ve 3B | 1 | 28 | 32 | 160 | 160 |
| FİZ.12.2.3 | Esneklik Potansiyel Enerjisi | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.12.2.4 | Sürtünme Kuvvetinin Yaptığı İş | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.12.2.5 | Enerjinin Dönüşümü ve Korunumu (Yay ve Eğik Düzlem) | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.12.2.6 | Mekanik Sistemlerin Verimi | 2B ve 3B | 1 | 26 | 30 | 150 | 150 |
| FİZ.12.2.6-zengin | Elektrikli ve Benzinli Araç Enerji Verimliliği | 2B ve 3B | 1 | 22 | 28 | 140 | 140 |
| FİZ.12.3.1 | Su Dalgalarında Kırınım | 2B ve 3B | 1 | 21 | 26 | 130 | 80 |
| FİZ.12.3.2 | Su Dalgalarında Girişim | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.12.3.3 | Işıkta Girişim: Çift Yarık Deneyi (Young) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.12.3.3-destek | Su Dalgası Analojisiyle Çift Yarıkta Işık Girişimi | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.12.3.4 | Işıkta Kırınım (Tek Yarık Deneyi) | 2B ve 3B | 1 | 21 | 26 | 130 | 130 |
| FİZ.12.3.5 | Elektromanyetik Dalga Spektrumu (Tayfı) | 2B ve 3B | 1 | 26 | 32 | 160 | 160 |
| FİZ.12.3.5-zengin | Elektromanyetik Dalgaların Polarizasyonu (Malus Yasası) | 2B ve 3B | 1 | 24 | 29 | 145 | 145 |
| FİZ.12.3.6 | Işık Renkleri ve Renk Ayrışması | 2B ve 3B | 1 | 26 | 32 | 160 | 110 |
| FİZ.12.3.7 | Dalga Kullanan Cihazlar | 2B ve 3B | 1 | 29 | 35 | 175 | 175 |
| FİZ.12.3.7-zengin | Ultrason Transdüseri ve Tıbbi Görüntüleme (Piezoelektrik) | 2B ve 3B | 1 | 25 | 29 | 145 | 145 |
| FİZ.12.4.1 | Siyah Cisim Işıması ve Planck | 2B ve 3B | 1 | 26 | 33 | 165 | 165 |
| FİZ.12.4.2 | Fotoelektrik Etki ve Foton (Fotoelektrik Olay) | 2B ve 3B | 1 | 25 | 30 | 150 | 150 |
| FİZ.12.4.2-destek | Fotoelektrik Analojisi: GSM Faturası ve 1 Kuruş (Planck) | 2B ve 3B | 1 | 22 | 27 | 135 | 135 |
| FİZ.12.4.3 | Fotoelektrik Etkinin Uygulamaları | 2B ve 3B | 1 | 25 | 30 | 150 | 150 |
| FİZ.12.4.4 | Yarı İletkenler ve Işık Diyodu | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.12.4.4-zengin | NPN Transistör: Anahtarlama ve Akım Yükseltme | 2B ve 3B | 1 | 28 | 31 | 155 | 155 |
| FİZ.12.4.4-destek | Diyotun Düz ve Ters Bağlanması (Tek Yönlü Valf) | 2B ve 3B | 1 | 21 | 27 | 135 | 135 |
| FİZ.12.4.5 | Süper İletkenlik ve Manyetik Kaldırma (Meissner Etkisi) | 2B ve 3B | 1 | 23 | 29 | 145 | 145 |
| FİZ.12.4.6 | Standart Model ve Parçacıklar | 2B ve 3B | 1 | 22 | 29 | 145 | 115 |
| FİZ.12.4.7 | Modern Atom Teorisi ve Atomun Yapısı | 2B ve 3B | 1 | 22 | 29 | 145 | 120 |
| FİZ.12.4.7-rutherford | Rutherford Altın Levha Saçılması ve Atom Modelleri | **Yalnız 2B** | 1 | 25 | 31 | 155 | 155 |
| FİZ.12.4.8 | Nükleer Enerji: Fisyon ve Füzyon | 2B ve 3B | 1 | 20 | 26 | 130 | 130 |
| FİZ.12.4.8-radyoaktivite | Nükleer Enerji ve Radyasyon (Radyoaktif Bozunma ve Yarı Ömür) | 2B ve 3B | 1 | 23 | 30 | 150 | 150 |
