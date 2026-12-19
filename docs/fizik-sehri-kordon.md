# Fizik Şehri • Bilim Kordonu

3B Şehir ekranında **Kordon** düğmesini aç. **Harita** üzerinden bir kampüse veya doğu kıyısındaki 16 istasyondan birine git. **Görevler** ekranında açık deneyler doğrudan seçilebilir.

## İlk tur

1. **Yarış pisti** istasyonunda sürati 14 m/s yap. Dünya, kuru zemin ve 0,7 sürtünme katsayısı için fren mesafesini tahmin et.
2. **Deneyi çalıştır** ile yaklaşık 14,27 m sonucunu incele. Hız artırılınca mesafenin nasıl değiştiğini seçip kaydet.
3. **Çevre ve enerji** bölümünden yağmuru aç. Model sürtünmesi 0,42 olur. Aynı koşullarda yaklaşık 23,79 m sonucunu karşılaştır. Hesap tepki süresini içermez.
4. **Hedefe ulaş** modunda verilen sonuca %3 tolerans içinde ulaşmak için sürgüyü ayarla. **Başarı odam** tamamlanan istasyonları madalyalarla gösterir. Defter her deneyin son başarılı sonucunu bu tarayıcıda saklar.
5. **Lunapark** bölümünde yüksekliği değiştir ve **Hız trenine bin** düğmesini kullan. **Fizik gözlüğü ve zaman** bölümünden ağır çekim, duraklatma ve tek kare seçeneklerini deneyebilirsin.

## Şehir içinde

- **V** ile yürüyüşe geç. WASD ve Shift ile hareket et. Boşluk ile zıpla. E ile yakınındaki kapıyı, istasyonu veya monoray durağını aç. Dokunmatik ekranda yön çubuğunu kullan.
- **Burada yürü** seçilen istasyona götürür. **Mini haritada rota çiz** ise hedefe kılavuz çizgi ekler. Çizgi sabit ara noktalardan geçer.
- **3. kişi** düğmesi karakteri gösterir. **Yaya** düğmesi bisiklet, scooter, otomobil ve yaya seçenekleri arasında geçiş yapar. Limanın önündeki sarı sandığı yaya olarak alıp köprüye götür.
- **L** ile vektör ve fotokapı katmanını aç. **M** ile treni takip et. A ve B sensörleri arasında alınan yol ve geçen süreden ortalama sürat bulunur. Gösterilen merkezcil ivme, çıkıştaki anlık sürate ve rayın yerel eğriliğine dayanır.
- **Çevre ve enerji** bölümünde panel açısını, hava durumunu, şehir yükünü ve bataryayı değiştir. Modelde gece güneş üretimi durur, tüketim 3 MW artar. Batarya kapasitesi 1 MWh. Üretim ile batarya yetersiz kalırsa monoray, Kordon trafiği ve dış aydınlatma etkilenir.
- **Kişisel laboratuvarım** mevcut Deneyap atölyesini açar. **Q** ile grafik kalitesini, **R** ile genel görünümü seç.

## Ortak sınıf

Node.js bulunan bilgisayarda proje dizininde çalıştır.

```sh
node scripts/city_classroom.mjs
```

[Aynı bilgisayarda sınıfı aç](http://127.0.0.1:8181). Farklı tarayıcı oturumlarıyla deneme yapılabilir. Başka cihazlar için CITY_HOST değerine öğretmen bilgisayarının yerel ağ IP adresi verilir. Örnekteki IP adresini kendi adresinle değiştir.

```sh
CITY_HOST=192.168.1.20 node scripts/city_classroom.mjs
```

Tüm katılımcılar aynı sunucuyu tarayıcıda açar. Örnek adres http://192.168.1.20:8181 olur. Statik dağıtımda sınıf uç noktası bulunmaz.

1. Öğretmen **Kordon → Ortak sınıf → Sınıf oluştur** ile oda kodunu alır.
2. Öğrenciler kodu girip **Katıl** düğmesini kullanır.
3. Öğretmen istasyonu seçip **Seçili deneyi ata** düğmesine basar. Atama öğrencide ilgili deneyi açar ve önceki atamanın sınıf sayacını sıfırlar.
4. Öğrenci doğru yorumunu kaydedince öğretmen tamamlanma sayısını görür. Yürüyen öğrencilerin konumları yaklaşık 1,3 saniyede bir güncellenir. Öğretmen **Sınıfı kapat** ile odayı sonlandırır.

Sunucu en fazla 40 öğrenciyi bir odada tutar. İsim istenmez. Katılımcı numarası, yürüyüş konumu ve tamamlanma durumu diğer oda üyelerine iletilir. Oda durumu bellektedir. Bir dakika boyunca güncelleme göndermeyen öğrenci bağlantıdan çıkar. Öğretmen bir saat boyunca bağlantı kurmazsa oda silinir. Bu HTTP sunucusu güvenilen yerel ağda kullanım içindir. İnternete açık dağıtım için kimlik doğrulaması ve TLS yapılandırılmamıştır.

## Model sınırları ve testler

İstasyonlar ölçekli mühendislik modelleri yerine öğretim amaçlı şematik gösterimler kullanır. Sayısal sonuçlar istasyon formüllerinden gelir. Gezegeni değiştirmek yer çekimini etkiler. Hava yoğunluğu ve sıcaklık ayrıca seçilir. Bina çarpışmaları basit bölgelerle, trafik ve araçlar yön ve hız kurallarıyla modellenir. Sınıfta atama, konum ve görev durumu paylaşılır. Her cihazın simülasyon saati ve deney ayarları bağımsızdır.

```sh
npm run test:city
npm run test:unit
```
