# Fizik Stüdyo 9.46.104 · 2B ve 3B deney denetimi

184 deneyin 198 ekranı hem 2B hem 3B olarak açıldı. Önceki sürümde yalnızca 2B çalışan 14 deney için 3B düzenekler eklendi. İlk dört deneyde ikişer ekran var. Kumpas ve mikrometre aynı deneyde seçilebilen iki ayrı ölçü aleti.

[14 deneyin 3B görüntülerini açın](studyo-3b-9.46.104.jpg)

## Yeni düzeneklerde sınanan davranışlar

Her satırda senaryo sayısı ve o senaryolarla birlikte başlangıç, duraklatma ve etkileşim anlarında yapılan ek kontroller yer alıyor. Her ek kontrol bir sahne durumunu değerlendiriyor ve birden çok koşul içerebiliyor.

| Deney | Denetim örneği | Senaryo | Ek kontrol |
|---|---|---:|---:|
| 9.1.1 · Fizik ve diğer disiplinler | Tel boyu, mercek, renk, sıcaklık, foton konumu ve grafikteki araç | 74 | 84 |
| 9.1.2 · Alt dallar ve teknoloji | Cihaz kesitleri, parça seçimi ve sınıflandırma tuşları | 55 | 79 |
| 9.1.3 · Fizik bilimine yön verenler | Karanlık oda, su çarkı, 8 m eğik düzlem, prizma ve fotoelektrik eşik | 60 | 70 |
| 9.1.4 · Araştırma merkezleri | Radar menzili, zırh kalınlığı, yörüngeler, dedektör izleri ve yanıt kartları | 67 | 82 |
| 9.2.1-kumpas · Hassas ölçüm | Numune genişliği, temas sınırı, 20 ve 50 bölmeli verniyer, 0,5 mm/tur mikrometre | 27 | 36 |
| 9.2.6-destek · Yol ve yer değiştirme | Rota köşeleri, köşegen ve başlangıca dönüşte sıfır yer değiştirme | 20 | 25 |
| 9.4.3-destek · Öz ısı | İki kaptaki sıcaklık artışı ve termometre yüksekliği | 21 | 26 |
| 10.2.1-destek · İş ve kinetik enerji | Arabanın konumu, hedef ve iş–enerji eşitliği | 21 | 26 |
| 10.3.2-destek · Ohm yasası | Akım ve ampermetre ibresinin açısı | 18 | 23 |
| 11.1.2-destek · Serbest düşme | Geçen süreye ve yerçekimi ivmesine göre yükseklik | 20 | 25 |
| 11.2.11-ozinduksiyon · RL devresi | Anahtar konumu, geçişte akım sürekliliği ve indüksiyon gerilimi | 24 | 33 |
| 11.3.1-golge · Gölge ve tutulmalar | Kaynak, cisim ve perde aralıkları ile üç gölge yarıçapı | 30 | 35 |
| 11.3.5-destek · Kırılma | Gelen ve kırılan ışın yönlerinin Snell yasasıyla uyumu | 18 | 23 |
| 12.4.7-rutherford · Altın levha | Parçacık konumları, saçılma açıları ve dedektör parlamalarının sayısı | 25 | 30 |
| **Toplam** | **14 deney, 18 ekran** | **480** | **597** |

## Sonuçlar ve kapsam

[198 ekranın test sonuçlarını CSV olarak açın](sahne-denetimi-9.46.104.csv). İki piksel yoğunluğunda aynı senaryolar kullanıldığı için her senaryo bir kez sayıldı. Yeni düzenek kontrolleri sütunu önceki sürümde 3B modeli bulunan deneylerde boş bırakıldı.

- `npm test` kapsamında 184 deneyde 6.039 senaryo, 30.195 ölçüm ve 29.413 canlı grafik kontrolü geçti.
- `npm run test:scenes` ile 4.773 sahne senaryosu geçti. Chrome'da 1× ve 2× piksel yoğunluklarında 198 ekranın tümü denendi. Geçersiz koordinat, WebGL hatası veya duraklatılmış karelerde kayma saptanmadı.
- Yeni ekranlarda 2B → 3B → yan yana → 2B sırası 54 gerçek düğme geçişiyle sınandı. Seçili ekran ve deney durumu korundu. Ayrı bir fare denemesinde 3B kumpas 12,35 mm'lik numuneye dayandığında 12,35 mm okundu. Kariyer ekranındaki dört yanıtın her biri 3B yüzeyden seçilebildi.
- Üç tarayıcı test paketi ve 70 hazır ayar seçimi geçti. Windows, Pardus ve Android için üretilen dört arşivin SHA-256 değerleri doğrulandı.
- Sürüm eşleşmesi, çevrimdışı açılış ve ses denetimleri geçti. Lunapark Hareket Haritası için iki Türkçe ses kaydı yeni ders metniyle yenilendi.

## Fiziksel yorum ve sınırlar

2B ve 3B aynı deney saatini, kontrol değerlerini ve ölçüm durumunu kullanır. Gösterim ölçekleri öğretim amaçlıdır. Örneğin gökcisimleri arasındaki uzaklıklar ve uydu yükseklikleri ekrana sığacak şekilde ölçeklenir. Yörünge hareketinde açısal hız kütleçekim parametresi ve yarıçaptan hesaplanır. Alçak yörüngede zaman 780 kat, Galileo örneğinde 3.600 kat hızlandırılır. Prizmada yedi örnek ışın için kırılma indisi 1,50–1,54 aralığındadır.

Sahne denetimi, çizim ve ölçüm hatalarını seçilmiş girişlerde arar. 597 özel kontrol yalnızca bu sürümde 3B eklenen 14 deney için çalışır. Diğer 170 deney genel katalog ve sahne denetiminden geçti. Test kapsamı her olası parametre birleşiminin, gerçek laboratuvar kalibrasyonunun veya her cihazdaki görsel kalitenin garantisini vermez. Windows, Pardus ve Android üzerinde fiziksel cihaz denemesi yapılmadı.
