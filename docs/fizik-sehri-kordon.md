# Fizik Şehri • Bilim Kordonu

3B Şehir ekranında üst çubuktan bir mod seç. Seçim bu tarayıcıda hatırlanır. Mod değiştirirken seçtiğin istasyon ve son deneyin korunur.

- **Ders modu** Kordon panelini açar. Sınıf, deney, defter ve sürüş ölçümleri kullanılabilir. Görevler, ödüller ve sandık taşıma gizlenir.
- **Serbest keşif** ilk açılıştaki moddur. Şehirde gezmek, araç kullanmak ve görevleri görmek için bu modu seç. Deney panelini **Kordon** düğmesiyle aç.

Serbest keşifte **Günün deneyi → Deneye git** ile doğrudan istasyona ulaş. Haritayı açık tutmak için **Araçlar → Mini harita** seçeneğini kullan.

**Kampüsler** menüsünden sınıf düzeyini veya bir yapıyı seç. **Gezi** menüsünde harita, sürüş, ışık ve tam ekran seçenekleri bulunur. Serbest keşifte görevler ve keşif laboratuvarı da buradan açılır.

**Gezi → Kuşbakışı** ile kıyının tamamını incele. **Gezi → Harita** üzerinden sekiz bölgeye dağılan 16 istasyondan birini seç. Renkli kenarlar aynı bölgedeki istasyonları gösterir. Adalara yaya köprüleriyle ulaşabilirsin.

## Deneyleri karşılaştırma

**Deney** sekmesinde sınıf düzeyini seç ve **Sonraki durak** ile o sınıftaki istasyonları gez. Her durakta ilgili kazanım kodu görünür. **Harita** üzerinden konuya göre filtreleyebilir ve çizimi büyütebilirsin.

1. **Liman** deneyinde kütleyi 600 kg, sıvı yoğunluğunu 1000 kg/m³ seç. Tahminini yazıp deneyi çalıştır. Sonuç 0,6 m³ olur. İstersen önce **İpucu** veya **Modeli ve formülü incele** seçeneğini kullan.
2. Kütleyi sabit tutarak yoğunluğu 1200 kg/m³ yap. Bu kez tekne 0,5 m³ sıvı taşırır. **Defter** sekmesinde iki denemeyi karşılaştır. Grafik seçili istasyonun son beş ölçümünü deneme sırasıyla gösterir.
3. Her çalıştırma deftere girer. Başarı için birinci değişkeni artırmanın etkisini doğru yorumla ve **Sonucu kaydet** düğmesine bas. **Tam laboratuvarda incele** ilgili katalog deneyini açar. Taşınabilen ayarlar uygulanır. Birim, ölçek veya model farklıysa açıklama ve şehirdeki değer üstte görünür. **İstasyona dön** ile aynı deneye geri dön.

### Ortak deney defteri

**Kordon → Defter** ve laboratuvardaki **Veri Tablosu → Şehir ve laboratuvar ölçümleri** aynı tarayıcıdaki son 240 kaydı paylaşır. **Bu deneye ait kayıtlar** aynı deney koduna bağlı şehir ve laboratuvar ölçümlerini birlikte gösterir. Farklı eksenlere sahip grafikler ayrı tutulur. **Temizle** yalnızca açık laboratuvar tablosunun kayıtlarını siler.

Defterin tamamını CSV veya JSON olarak indir. JSON dosyası başarı kayıtlarını da içerir. Cihaza yazma uyarısı görürsen sekmeyi kapatmadan önce yedek indir ve yer açtıktan sonra kaydı yeniden dene.

Liman, Asma köprü, Spor alanı, Gözlemevi, Dağıtım merkezi, Baraj, Hastane, Deprem merkezi ve Uzay üssünde iki bağımsız ayar vardır. **Çevre** sekmesinde gezegen, hava, enerji ve zaman ayarları bulunur.

## İlk tur

**Kordon → Deney → Senaryolar** menüsünden **Yağmurda fren** seçip **Başlat** düğmesine bas. Karşılaştırmayı tamamlamak için şu adımları izle.


1. **Yarış pisti** istasyonunda sürati 14 m/s yap. Dünya, kuru zemin ve 0,7 sürtünme katsayısı için fren mesafesini tahmin et.
2. **Deneyi çalıştır** ile yaklaşık 14,27 m sonucunu incele. Hız artırılınca mesafenin nasıl değiştiğini seçip kaydet.
3. **Yağmurda tekrarla** düğmesine bas ve yeni tahminini girerek deneyi çalıştır. Model sürtünmesi 0,42 olur. Aynı koşullarda yaklaşık 23,79 m sonucunu karşılaştır. Hesap tepki süresini içermez.

### Diğer seçenekler

- **Hedefe ulaş** modunda verilen sonuca %3 tolerans içinde ulaşmak için sürgüyü ayarla. **Başarı odam** tamamlanan istasyonları madalyalarla gösterir. Defter her deneyin son başarılı sonucunu bu tarayıcıda saklar.
- **Lunapark** bölümünde yüksekliği değiştir ve **Hız trenine bin** düğmesini kullan. **Fizik gözlüğü ve zaman** bölümünden ağır çekim, duraklatma ve tek kare seçeneklerini deneyebilirsin.

## Şehir içinde

- **V** ile yürüyüşe geç. WASD ve Shift ile hareket et. Boşluk ile zıpla. E ile yakınındaki kapıyı, istasyonu veya monoray durağını aç. Dokunmatik ekranda yön çubuğunu kullan.
- **Burada yürü** seçilen istasyona götürür. **Rota çiz** ise hedefe kılavuz çizgi ekler. Rota, kampüs modelinden çıkarılan bir metrelik karelerde suyu ve duvarları dolaşır. İstasyonun yanındaki rehbere yaklaşıp **E** ile ipucu alabilirsin.
- **3. kişi** düğmesi karakteri gösterir. **Yaya** düğmesi bisiklet, scooter, otomobil ve yaya seçenekleri arasında geçiş yapar. Limanın önündeki sarı sandığı yaya olarak alıp köprüye götür. Kaldırma işini defterde incele. Sandık için 10 kg kütle ve 0,707 m kaldırma yüksekliği kullanılır.
- **Gezi → Sürüşe başla** otomobili boş bir şeride yerleştirir. **W** ile hızlan, **A/D** ile yön ver, **S** ile yavaşlayıp geri git. **Boşluk** veya dokunmatik fren düğmesiyle dur. Yaya geçitlerinde yayalara ve trafik ışıklarına dikkat et.
- **Fren ölçümü** için düz yolda 2 m/s (7,2 km/sa) hızını geç ve durana kadar frene bas. Defterde ilk sürati, ölçülen mesafeyi ve süreyi incele. İdeal mesafe v²/(2μg) ile hesaplanır. Fren şeridi anlık ivmeyi, alınan yolu ve teorik duruş mesafesini gösterir. Anlık fark, aynı sürate inmek için gereken teorik yola göre hesaplanır. Çarpışma, erken fren bırakma, sürtünme veya yer çekimi değişikliği ölçümü iptal eder. **Defter → Son fren ölçümünü laboratuvarda aç** ile ölçümü aktar. İlk sürat laboratuvar sürgüsünün sınırları dışındaysa iki sürati de ekranda görürsün. Mesafeleri karşılaştırırken süratin ve yavaşlama değerlerinin aynı olmasına dikkat et. Tepki yolu yalnızca toplam durma mesafesine eklenir.
- **Çarpışmada momentum** senaryosunda araç temas edince deftere aracın momentum değişiminin büyüklüğü ve öteleme kinetik enerjisindeki değişim yazılır. Hesapta araç kütlesi 1.200 kg kabul edilir. Bu değerler yalnızca kullandığın araca aittir.
- **L** ile vektör ve fotokapı katmanını aç. **M** ile treni takip et. A ve B sensörleri arasında alınan yol ve geçen süreden ortalama sürat bulunur. Gösterilen merkezcil ivme, çıkıştaki anlık sürate ve rayın yerel eğriliğine dayanır.
- **Çevre ve enerji** bölümünde panel açısını, hava durumunu, şehir yükünü ve bataryayı değiştir. Modelde gece güneş üretimi durur, tüketim 3 MW artar. Batarya kapasitesi 1 MWh. Üretim ile batarya yetersiz kalırsa monoray, Kordon trafiği ve dış aydınlatma etkilenir.
- **Şebekeyi kurtar** görevi boş bataryayla başlar. Yükü en az 10 MW tutarak panel açısı ve rüzgârı ayarla. Üretim beş saniye kesintisiz yeterli olursa sonuç deftere eklenir. Türbinler 3 m/s altında üretmez, 22 m/s ve üstünde korunmak için durur.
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

Tüm katılımcılar aynı sunucuyu tarayıcıda açar. Örnek adres http://192.168.1.20:8181 olur. Statik dağıtımda sınıf sunucusu bulunmadığında Sınıf sekmesinde bağlantı bilgisi gösterilir.

1. Öğretmen **Kordon → Sınıf → Sınıf oluştur** ile oda kodunu alır.
2. Öğrenciler kodu girip **Katıl** düğmesini kullanır.
3. Öğretmen istasyonu seçip **Seçili deneyi ata** düğmesine basar. Atama, seçilen sürgü değerlerini ve çevre koşullarını öğrencilere gönderir ve sınıf sayacını sıfırlar. Öğrenciler deneme yaptıktan sonra **Atanan ayarlara dön** ile başlangıç koşullarını geri alabilir.
4. Öğrenci doğru yorumunu kaydedince öğretmen tamamlanma sayısını ve ortalama mutlak tahmin hatasını görür. Sunucu, istasyonun formülüyle ölçümü kontrol eder. Öğretmen **Sonuçları indir** ile CSV dosyasını alabilir.
5. Öğretmen **Sınıfı duraklat** ve **Devam ettir** ile çalışmayı yönetir. **Sınıfı kapat** odayı sonlandırır. Sonuçları odayı kapatmadan indir.

Sunucu en fazla 40 öğrenciyi bir odada tutar. İsim istenmez. Katılımcı numarası, yürüyüş konumu ve tamamlanma durumu diğer oda üyelerine iletilir. Tahmin ve deney ölçümü sınıfta yalnızca öğretmene gösterilir. Konum paylaşımı sırasında istemci yaklaşık 350 ms, boşta 1 saniye aralıklarla güncelleme ister. Oda durumu bellektedir. Bir dakika boyunca güncelleme göndermeyen öğrenci bağlantıdan çıkar. Öğretmen bir saat boyunca bağlantı kurmazsa oda silinir. Bu HTTP sunucusu güvenilen yerel ağda kullanım içindir. İnternete açık dağıtım için kimlik doğrulaması ve TLS yapılandırılmamıştır.

## Model sınırları ve testler

İstasyonlar öğretim amaçlı üç boyutlu gösterimlerdir. Sayısal sonuçlar istasyon formüllerinden gelir. Gezegeni değiştirmek yer çekimini etkiler. Hava yoğunluğu ve sıcaklık ayrıca seçilir. Sürüş modeli saniyede 120 fizik adımıyla hızlanma, frenleme ve yön değişimini hesaplar. Temaslar araç boyunca yerleştirilen dairelerle sınanır. Otomobilin dört tekerleği için ayrı yay ve sönümleme hesabı yapılır. Frenleme, viraj ve kaldırıma çıkma sırasında gövdenin eğimini izle. Ön, arka ve iki yan paneldeki ezilme, darbenin yüzeye dik hızına göre hesaplanır. **Onar** düğmesindeki santimetre değeri en büyük panel ezilmesini gösterir. Tamir için önce dur. Şehri yeniden yüklemek de hasarı sıfırlar. Merkezden uzak darbeler gövdeyi döndürebilir ve araç yana kayabilir. Trafik araçları bir süre sonra şeritlerine döner. Bu model gerçek bir aracın kaza dayanımını tahmin etmek için kullanılamaz. Yayalar ve araçlar geçitlerde ışıklara ve yakındaki trafiğe tepki verir. Her cihazın simülasyon saati ve deney ayarları bağımsızdır.

```sh
npm run test:city
npm run test:unit
```
