# TYMM Sanal Fizik Laboratuarı · Düzeltme sonuçları

17 Aralık 2026 · Web sürümü 9.46.100

**22 bulgunun tamamı düzeltildi ve yeniden sınandı.** Sekiz yüksek, on orta ve dört düşük öncelikli bulgu ilk rapordaki numaralarını koruyor.

[Görseller ve 174 deneyin sonuçları](Yeniden-kontrol.xlsx) · [İlk denetim](Rapor.md)

## Bulgular

| No | Konu | Değişiklik ve sonuç |
|---|---|---|
| B01 | Vektörler | İki vektörün dikliği, sıfırdan farklı olmaları ve bileşkenin büyüklüğü birlikte sınanıyor. Paralel (3, 0) ve (2, 0) reddedildi. Dik (3, 0) ve (0, 4) kabul edildi. |
| B02 | Araçların geçişi | Geçiş için modeldeki yetişme anının geride kalması ve B’nin öne geçmesi gerekiyor. İlk örnekte 6 s reddedildi, 8 s kabul edildi. Aynı konumda olmak yeterli değil. |
| B03 | Silindirin kayma sınırı | Rozet ekranda yuvarlanmış hızı okumuyor. Yarıçapı 5 m, sürtünmesi 0,25 olan deneyde 2,8 rad/s kayma, 2,9 rad/s tutunma olarak kaydedildi. |
| B04 | Transistörün çalışma bölgesi | Modelin çalışma bölgesi kullanılıyor. 0,8 V, 120 kΩ ve 40 kazanç ile aktif durum kesim sayılmadı. 0,4 V kabul edildi. |
| B05 | Su tesisatı benzetmesi | Başlangıç senaryosu, yönerge ve sesli rehber eşleştirmeyi öğrenciye bırakıyor. Öğrenciden seçimini ölçümleriyle açıklaması isteniyor. |
| B06 | Görev kartlarındaki formüller | Tel direnci, iç direnç, kayan çubuk ve tork görevlerinde hazır bağıntılar kaldırıldı. Tork deneyindeki çözümü veren ön ayar ve yönlendirme de değişti. |
| B07 | Menzil açısı | Görev başlığı, öğretmen sunumu ve ilk ayar doğru açıyı vermiyor. Yerden atış 35° ile başlıyor. |
| B08 | Seri voltmetre | Örnekte ekranda 17,24 µW görülüyor, veri tablosuna 0,000017238 W yazılıyor. Görev watt cinsinden ham gücü kontrol ediyor. |
| B09 | Dönme dengesi | Çubuk artık 60 ve 50 N·m ile dengesiz başlıyor. Sağ kuvvet 30 N yapıldığında iki tork 60 N·m oluyor ve görev tamamlanıyor. |
| B10 | Diyapazonlar | Her iki frekans 500 Hz üzerinde olmalı ve aralarındaki fark en çok 10 Hz olmalı. 500 ve 500 reddedildi, 510 ve 520 kabul edildi. |
| B11 | Karşılaştırma kanıtı | Silindir ve virajda tek kayıt veya tekrarlanan aynı durum rozet kazandırmıyor. Tek ayar değiştirilip iki farklı durum kaydedilince rozet veriliyor. Verileri temizleme karşılaştırma geçmişini de siliyor. |
| B12 | Planör ve aydınlatma | Belirsiz en iyi sonuç yerine sabit koşullarda planörde en az 230 m, aydınlatmada yılda en fazla 80 kWh hedefi kondu. 227,9 m ve 123 kWh yetmedi. 234,6 m ve 73 kWh kabul edildi. |
| B13 | Debi ve hız | Gösterilmeyen yerel hızlar yerine öğrenciden okuduğu debi ve akım değerlerini karşılaştırması isteniyor. |
| B14 | Eksik kayıt sütunları | Devre tablosuna direnç, bardak tablosuna taban alanı eklendi. 3 Ω ve 9 Ω ayrı satırlarda izlenebiliyor. Dışa aktarma aynı başlık ve satırları kullanıyor. |
| B15 | Erken verilen yanıtlar | Bardak, yay ve vektör etkinliklerinde yanıtı veren yönlendirmeler değişti. Yay tablosunda kuvvet ve uzama yer alıyor. Öğrenci ilişkiyi kendi belirliyor. |
| B16 | Mobil çizimler | 375 × 812 boyutunda 2B ve bölünmüş görünümde başlıklar ve ölçümler kendi panellerinde kalıyor. Küçük görünümde pil ve direnç yüksekliği sınırlandı. |
| B17 | Sesli rehbere erişim | Araçlar menüsüne Sesli deney rehberi eklendi. 375, 700 ve 950 pikselde açıldı. 375 pikselde Deneyi Anlat çalıştırıldı. |
| B18 | Güvenlik işaretleri | Her güvenlik işareti liste öğesi olarak tanımlandı. Altı simülasyon ve görev ekranında liste yapısı ihlali kalmadı. |
| B19 | Konik sarkaç | Canlı periyotla aynı değeri gösteren saniye sütunu ölçüm kayıtlarına eklendi. |
| B20 | Grafik düğmeleri | Model ve Zaman düğmelerinin asgari yüksekliği 28 piksele çıkarıldı. Hedef boyutu uyarısı tekrarlanmadı. |
| B21 | Sayaç kontrastı | Açık temadaki sayaçlar koyulaştırıldı. Önceki altı kontrast uyarısı tekrarlanmadı. |
| B22 | Marka bağlantısı | Erişilebilir ad görünür proje adını ve sınıf aralığını içeriyor. Üç boyutta da ad uyuşmazlığı uyarısı kalktı. |

## Testler ve kapsam

- 19 test dosyası geçti. Yeni görev kontrolleri tests/verify_audit.mjs dosyasına eklendi. Tarayıcıda 21 olumlu ve olumsuz rozet denemesi beklenen sonucu verdi.
- 174 deneyin tamamında 2B açılış, ilerletme, ölçüm kaydı ve mod değişikliği kontrol edildi. 3B ve 2B+3B açılışında doğru deney, görünüm, çizim alanı ve 3B bağlamı doğrulandı.
- Katalog testi 5.727 durumda 28.635 ölçüm ve 27.352 grafik noktası sınadı. Ek sınamada 61.837 ölçüm anında sayısal değer, tablo ve grafik kontrolleri geçti.
- Altı deneyin iki ses seçeneği için toplam 12 kayıt yenilendi. 348 dosya tarayıcıda çözüldü. 493 dosyalık ses paketi indirildikten sonra çevrimdışı sayfa yenilendi ve her deney kaydından ilk 100 bayt okundu.
- Chrome ve axe-core 4.14.1 ile 375 × 812, 768 × 1024 ve 1440 × 900 boyutlarında toplam 15 ekran tarandı. Ana sayfa, mod seçimi, simülasyon, görev ve sunumda tahmin ekranında taranan kurallarda ihlal bulunmadı.
- Karşılaştırma için ilk denetimin ekran görüntüleri kullanıldı. Gerçek telefon, ekran okuyucu ve diğer tarayıcılar denenmedi. 3B açılış testi her sahnenin görsel ve bilimsel doğruluğunu tek tek onaylamaz.
- 9.46.100 yerel web sürümüdür. Sunucuya yayın ve kurulum paketi dağıtımı yapılmadı. Daha önce kazanılmış rozetler korundu. Puanlama denemeleri temiz tarayıcı profilinde yapıldı.
