# Fizik Stüdyo 9.46.159 deney denetimi

[231 ekranın kontrol değerleri ve test sayıları](sahne-denetimi-9.46.159.csv)

| Sınıf | Deney | Ekran | Sahne senaryosu | 2B kare | 3B ışın | Görünüm geçişi |
|---|---:|---:|---:|---:|---:|---:|
| 9 | 44 | 57 | 1.469 | 964 | 28.981 | 171 |
| 10 | 42 | 49 | 1.170 | 805 | 40.829 | 147 |
| 11 | 63 | 76 | 1.783 | 1.212 | 36.399 | 228 |
| 12 | 44 | 49 | 1.175 | 793 | 22.570 | 147 |
| **Toplam** | **193** | **231** | **5.597** | **3.774** | **128.779** | **693** |

Chrome otomasyonu her ekranda bir görünür kontrolü değiştirdi ve ölçümleri okudu. Ayrı bir turda 2B görünümden 3B, bölünmüş ve tekrar 2B görünüme geçerken deney durumunun korunduğunu doğruladı. Sahne testleri hazır deneyleri, seçenekleri ve sınır değerlerini çalıştırdı. 2B çizimler 375, 768 ve 1440 piksel genişlikte kontrol edildi. 3B ışınlar nesne yüzeylerini ve etkileşim noktalarını sınar.

Katalog testi 7.080 senaryoda 35.400 ölçüm ve 34.645 grafik kontrolünden geçti. Varsayılan gösterge değerleri gerileme testi için kaydedildi. Bunlar tek başına fiziksel doğruluğu kanıtlamaz. Seçili modeller ayrıca bağımsız formüller ve aşağıdaki örneklerle sınandı. Her olası ayar birleşimi veya her kare elle incelenmedi.

## Derste yeniden denenebilecek örnekler

| Deney | Deneme ve beklenen gözlem |
|---|---|
| 9.3.2 U borusu | Sol yükseklik 26 cm, yoğunluklar 1.500 ve 600 kg/m³ iken sağ kol 65 cm olur. 3B göstergedeki eski 42 cm sınırı kaldırıldı. Temas düzeyinin 10 cm üstünde sol ve sağ gösterge basınçları 2,40 ve 3,30 kPa olur. 5 cm altında ikisi de 4,65 kPa olur. |
| 9.3.7 Kanat ve çatı | Çatı seçildiğinde içerideki hava durgundur. Dış akımın oluşturduğu basınç farkı ve çatının kalkmaya başladığı eşik iki görünümde de aynı modelden gelir. |
| 10.3.3 Tel direnci | Varsayılan 2,24 Ω tel ve 2 Ω lamba seri bağlıdır. 12 V altında akım 2,83 A, lambanın gücü yaklaşık 16 W olur. Çözümde lambanın direnci artık açıkça yer alıyor. |
| 11.1.8 Limit hız | Paraşüt görevi, ölçüm eksik olduğunda da deneyle aynı g = 10 m/s² değerini kullanır. |
| 11.2.1 Coulomb | Yüklerden birini sıfırlayınca noktasal yük modelinde kuvvet sıfır olur. Çözüm artık itme göstermiyor. Varsayılan yükler ve 2,4 m aralık için k = 9×10⁹ N·m²/C² ile çekme kuvveti 37,5 mN olur. |
| 11.2.8 Paralel teller | İkinci akımı ters çevirince kuvvetin büyüklüğü aynı kalır, çekme itmeye döner. Çözüm büyüklüğü ve yönü ayrı verir. |
| 11.2.11 Kayan çubuk | Lenz modunda zayıf alanda çubuk çizimin kenarında yapay olarak durmaz. Hız üstel azalır. Alan ters çevrilince akım yönü değişir, sürat sıfırlanmaz. Ölçüm tablosuna iki yön de eklendi. |
| 12.3.5 Elektromanyetik dalga | E₀ = 60 V/m için çözüm ve ölçüm aynı c = 3×10⁸ m/s değerini kullanır. B₀ = 200 nT olur. |

## Diğer bulgular

Şehirde araçlar görünür yollarda başlıyor. Trafik testi görünür araçların birbirine ve yayalara uzaklığını ölçüyor. Tünel çıkışlarını birleştiren görünmez dönüş yolları çarpışma hesabına katılmıyor.

Genel test dizisi ses paketinin güncellik denetiminde durdu. 193 deneyde Emel için 9, Ahmet için 97 önceden kaydedilmiş anlatım güncel metinle eşleşmiyor. CSV aynı deneyin farklı ekranlarında bu bilgiyi tekrarlar. Uygulama bu kayıtları atlayarak yerel ses sunucusunu veya tarayıcı seslendirmesini dener. Bu denetimde sesler yeniden üretilmedi.

## 9.46.160 ses güncellemesi

CSV dosyasındaki ses sütunu 9.46.159 sürümünün durumunu gösterir. 9.46.160 sürümünde Ekin için 9 ve Ahmet için 97 kayıt güncel metinlerle yeniden üretildi. Her iki ses için 193 dersin tamamı doğrulandı. Yenilenen 106 MP3, Chrome'da çevrimiçi ve çevrimdışı olarak açıldı ve dosya içerikleri güncel kayıtlarla karşılaştırıldı.
