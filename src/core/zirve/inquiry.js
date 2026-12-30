// Ekin asks for a prediction or an explanation. Fiz points to evidence
// the student can check, without supplying the conclusion.
export const inquiries = {
  'FİZ.9.1.1': ['Bu olayı başka bir derste incelesen yine neyi ölçerdin?', 'İki disiplin seç. Ortak bir ölçüm ya da enerji dönüşümü ara.'],
  'FİZ.9.1.1-yontem': ['Bu sonuç hipotezini sınamaya yeter mi?', 'İki denemede yalnız bir özelliği değiştir. Aynı sayıda salınımı zamanla.'],
  'FİZ.9.1.2': ['Bu teknolojide iki farklı fizik dalı birlikte çalışıyor olabilir mi?', 'Bir parçayı seç. Ne yaptığını ve hangi olaya dayandığını düşün.'],
  'FİZ.9.1.3': ['Buradaki hangi gözlem bilim insanının fikrini sınar?', 'Düzenekte değiştirilen büyüklükle ölçülen büyüklüğü ayır.'],
  'FİZ.9.1.4': ['Bu merkezin ölçümünde küçük bir hata neyi etkilerdi?', 'Seçtiğin merkezin görevini ölçtüğü büyüklükle eşleştir.'],
  'FİZ.9.2.1': ['Bu büyüklüğü bulmak için hangi temel ölçümler gerekli?', 'Bir seferde sadece kütleyi, uzunluğu ya da zamanı değiştir.'],
  'FİZ.9.2.1-kumpas': ['Aynı numunede iki aletin son basamağına eşit ölçüde güvenir misin?', 'İki aletin ayırt edebildiği en küçük aralıkları karşılaştır.'],
  'FİZ.9.2.2': ['Yalnızca açıyı değiştirirsen hangi toplam değişir?', 'İki oku önce aynı yöne, sonra zıt yönlere çevir.'],
  'FİZ.9.2.3': ['Arabanın ivmesini nasıl sıfırlarsın?', 'Kuvvet oklarının yönlerini ve uzunluklarını karşılaştır.'],
  'FİZ.9.2.4': ['İki okun toplamı tek bir oktan daha kısa olabilir mi?', 'Okları uç uca ekle. İlk başlangıçla son uç arasına bak.'],
  'FİZ.9.2.4-zengin': ['Üçüncü vektör ilk ikisini nasıl dengeler?', 'İlk iki oku uç uca koy. Başlangıca dönmek için gereken oku düşün.'],
  'FİZ.9.2.4-destek': ['Bileşke hangi durumda yalnızca yatay olur?', 'İki okun düşey bileşenlerini ayrı ayrı incele.'],
  'FİZ.9.2.5': ['Uzaklık artınca hangi etkileşimin etkisi daha çabuk kayboluyor?', 'İki etkileşimi aynı uzaklık aralığında karşılaştır.'],
  'FİZ.9.2.6': ['Tam turda hangi hareket göstergesi sıfıra döner?', 'Pistteki izi ve başlangıçtan bitişe çizilen oku karşılaştır.'],
  'FİZ.9.2.6-zengin': ['Göstergedeki sürat sabitken ortalama hız sıfır olabilir mi?', 'Yolun ortasında tam geri dön. Başlangıçla bitişi karşılaştır.'],
  'FİZ.9.2.6-destek': ['Eve geri dönünce yürüdüğün yol nasıl hesaplanır?', 'Her adımı say. Sonra ilk ve son konum arasındaki uzaklığa bak.'],
  'FİZ.9.2.7': ['Düzeneğin her noktası aynı hareketi mi yapıyor?', 'Merkezdeki bir noktayla kenardaki bir noktanın izlerini takip et.'],
  'FİZ.9.3.1': ['Bloğu hafifletmeden zemine yaptığı basıncı nasıl azaltırsın?', 'Eğimi sabit tut. Aynı kütleyi iki temas alanında dene.'],
  'FİZ.9.3.2': ['Kap şekli değişse aynı derinlikte ne okurdun?', 'Aynı sıvıda serbest yüzeyden aşağı doğru eşit mesafeler seç.'],
  'FİZ.9.3.2-uboru': ['Hangi kolda daha kısa bir sıvı sütunu denge sağlar?', 'İki koldaki yüksekliği aynı yatay seviyeden ölç.'],
  'FİZ.9.3.3': ['Kuvvetten kazandığında pistonların aldığı yollar nasıl değişir?', 'Her iki pistonun hareketini aynı giriş mesafesinde karşılaştır.'],
  'FİZ.9.3.4': ['Boruyu eğince basınç okuması değişmeli mi?', 'Boru boyunca sıvı uzunluğunu ve düşey yüksekliği ayrı izle.'],
  'FİZ.9.3.4-manometre': ['Dış basınç hangi manometrenin okumasını etkiler?', 'Gaz basıncını sabitle. Açık uçla kapalı ucu karşılaştır.'],
  'FİZ.9.3.5': ['Cismi sıvıya daldırırken dinamometre neden farklı okuyor?', 'Sıvının içinde kalan hacmi ve kaldırma kuvvetini birlikte izle.'],
  'FİZ.9.3.5-tasirma': ['Taşan sıvıyı tartarak hangi kuvveti bulabilirsin?', 'Taşan sıvının ağırlığını cisme etki eden kuvvetlerle karşılaştır.'],
  'FİZ.9.3.5-zengin': ['Aynı derinlikte asılı kalmak için neyi dengelersin?', 'Ağırlık ve kaldırma kuvveti oklarının boylarına bak.'],
  'FİZ.9.3.5-destek': ['Bir para daha eklersen su çizgisi nereye gelir?', 'Son iki parayı eklerken bardaktaki batma miktarını karşılaştır.'],
  'FİZ.9.3.6': ['Prizmayı daha derine indirince iki kuvvetin farkı değişir mi?', 'Üst ve alt yüzeye etki eden kuvvetleri aynı anda izle.'],
  'FİZ.9.3.7': ['Borunun en dar yerinde basınç nasıl değişiyor?', 'Girişle dar kesitteki akış süratlerini ve basınçları karşılaştır.'],
  'FİZ.9.3.7-kanat': ['Hava akışı hangi yüzeyde daha düşük basınç oluşturuyor?', 'İki yüzeydeki basınç farkından net kuvvetin yönünü tahmin et.'],
  'FİZ.9.3.7-zengin': ['En fazla kaldırma en uzun süzülmeyi sağlar mı?', 'Aynı yükseklikte iki açı seç. Sürüklemeyi de hesaba kat.'],
  'FİZ.9.3.7-destek': ['Daha hızlı üflersen kâğıtların aralığı ne olur?', 'Kâğıtların arasındaki havayla dışarıdaki havayı karşılaştır.'],
  'FİZ.9.4.1': ['Eşit ısı alan iki kap aynı sıcaklığa ulaşır mı?', 'Önce kütleleri eşitle. Sonra yalnızca sıvının türünü değiştir.'],
  'FİZ.9.4.1-genlesme': ['Sıcaklık artarken hacmin azaldığı bir aralık bulabilir misin?', 'Suyun donma noktasının hemen üzerindeki hacim değişimini izle.'],
  'FİZ.9.4.2': ['Kütleyi artırınca aynı sıcaklık artışı için ne yaparsın?', 'Isıtıcı gücünü sabitle. Aynı sıcaklık farkına ulaşma sürelerine bak.'],
  'FİZ.9.4.2-zengin': ['Bölme sayısı değişince ölçtüğün sıcaklık da değişir mi?', 'Aynı ortamda iki ölçekte bir bölmenin karşılığını bul.'],
  'FİZ.9.4.3': ['Eğrinin yatay bölümünde verilen enerji nereye gidiyor?', 'Sıcaklık sabitken maddenin hangi hâllerde bulunduğuna bak.'],
  'FİZ.9.4.3-destek': ['Aynı ısıyla hangi madde daha çok ısınır?', 'Kütleleri eşitle. Başlangıca göre sıcaklık artışlarını karşılaştır.'],
  'FİZ.9.4.4': ['Denge sıcaklığı hangi başlangıç sıcaklığına daha yakın?', 'Sıcak maddeyle soğuk suyun kütlelerini ve öz ısılarını karşılaştır.'],
  'FİZ.9.4.4-buzsu': ['Dengeye gelince kapta buz kalacağını nasıl anlarsın?', 'Suyun sıfır dereceye kadar verebileceği ısıyı buzun ihtiyacıyla karşılaştır.'],
  'FİZ.9.4.5': ['Arada madde olmasa hangi aktarım yolu işlerdi?', 'Enerjiyi neyin taşıdığını her aktarım yolu için ayrı düşün.'],
  'FİZ.9.4.5-zengin': ['Termostat hangi anda ısıtıcıyı kapatmalı?', 'Oda sıcaklığı ayar değerine yaklaşırken anahtarı izle.'],
  'FİZ.9.4.6': ['Aynı duvardan geçen ısıyı nasıl yarıya indirirsin?', 'Yüzey sıcaklıklarını sabitle. Yalnızca kalınlığı değiştir.'],
  'FİZ.9.4.6-zengin': ['Hangi katman ısı geçişini en çok sınırlıyor?', 'Katmanların iki yüzü arasındaki sıcaklık farklarını karşılaştır.'],

  'FİZ.10.1.1': ['Araçların buluşacağı anı grafikten nasıl bulursun?', 'Konum grafiğinde aynı anda iki aracın da geçtiği noktayı ara.'],
  'FİZ.10.1.1-destek': ['Başlangıç durağı değişince grafiğin eğimi değişir mi?', 'Hızı sabit tut. İki başlangıç için bir saniyedeki konum farkına bak.'],
  'FİZ.10.1.2': ['İvme varken sürat azalabilir mi?', 'İlk hızla ivmeyi zıt yönlerde seç. Hızın sıfıra yaklaştığı anı izle.'],
  'FİZ.10.1.3': ['Konum grafiğinin eğimi hangi anda en büyük?', 'Seçtiğin anda hız grafiğinin değerini kontrol et.'],
  'FİZ.10.1.3-fren': ['Sürücü daha geç tepki verirse yolun hangi kısmı uzar?', 'Frene basılana kadar alınan yolu fren mesafesinden ayrı izle.'],
  'FİZ.10.1.3-zengin': ['Araçlar yan yana geldiğinde hızları da eşit mi?', 'Konum eğrilerinin kesiştiği andaki eğimlerini karşılaştır.'],
  'FİZ.10.2.1': ['Çekme açısı büyürse aynı yolda yapılan iş ne olur?', 'Kuvvetin hareket yönündeki bileşenini ve grafiğin altında kalan alanı izle.'],
  'FİZ.10.2.1-destek': ['Kütle değişse aynı iş ne kadar kinetik enerji kazandırır?', 'Kuvveti ve yer değiştirmeyi sabitle. İki kütlenin son süratlerine bak.'],
  'FİZ.10.2.2': ['Daha güçlü motor aynı yükü kaldırırken daha fazla iş yapar mı?', 'Yükü ve yüksekliği sabitle. İşi ve kaldırma süresini ayrı karşılaştır.'],
  'FİZ.10.2.3': ['Giriş enerjisinin ne kadarı istediğin biçime dönüştü?', 'Dönüşüm zincirinde her adımın girişini ve çıkışını izle.'],
  'FİZ.10.2.4': ['Cisim karşı tarafta ilk yüksekliğine ulaşabilir mi?', 'Aynı noktadan sürtünmeli ve sürtünmesiz iki deneme yap.'],
  'FİZ.10.2.5': ['Ünite sayısını artırmak üretimi her zaman artırır mı?', 'Kaynağın en düşük ve en yüksek şiddetinde aynı üniteleri dene.'],
  'FİZ.10.2.5-zengin': ['Aynı ışık akısını daha az enerjiyle nasıl sağlarsın?', 'Lamba sayısını ve kullanım süresini sabitle. Işık etkinliğini değiştir.'],
  'FİZ.10.3.1': ['Aynı potansiyel farkında akımı nasıl azaltırsın?', 'Su akışını zorlaştıran etkiyle devredeki direnci eşleştir.'],
  'FİZ.10.3.2': ['Ortam değişince akımı hangi parçacıklar taşıyor?', 'Taşıyıcıların yük işaretini ve hareket yönünü birlikte izle.'],
  'FİZ.10.3.2-destek': ['Pil gerilimi artınca akımın aynı kalması mümkün mü?', 'Gerilimi artırdıktan sonra yalnızca direnci ayarla.'],
  'FİZ.10.3.3': ['Hangi iki ölçüm direncin sabit kaldığını gösterir?', 'İki farklı gerilimde akımın kaç katına çıktığını karşılaştır.'],
  'FİZ.10.3.3-direnc': ['Teli uzatıp direnci aynı tutabilir misin?', 'Malzemeyi sabitle. Uzunluk ve kesit alanını birlikte düşün.'],
  'FİZ.10.3.3-zengin': ['İki malzemenin direnci ısınınca aynı yönde mi değişiyor?', 'Oda sıcaklığındaki dirençleri eşitle. Aynı sıcaklık artışını uygula.'],
  'FİZ.10.3.4': ['Hangi bağlantıda kaynaktan daha fazla akım çekilir?', 'Gerilimi sabitle. Aynı dirençleri seri ve paralel bağlayıp ana akımı oku.'],
  'FİZ.10.3.4-lamba': ['Anahtarı değiştirince hangi lambanın parlaklığı değişir?', 'Her lambanın uçlarındaki gerilimi ve harcadığı gücü izle.'],
  'FİZ.10.3.4-olcum': ['Ölçü aleti devrenin çalışmasını değiştirmiş olabilir mi?', 'Ampermetreden geçen yolu ve voltmetrenin iki ucunu takip et.'],
  'FİZ.10.3.4-zengin': ['Köprünün orta kolunda akımı nasıl sıfırlarsın?', 'Ayarlı direnci değiştirirken orta kolun iki ucundaki potansiyelleri karşılaştır.'],
  'FİZ.10.3.4-destek': ['İkinci direnci ekleyince akım hangi bağlantıda artar?', 'Pil gerilimini koru. Akımın izleyebildiği farklı yolları say.'],
  'FİZ.10.3.5': ['Bir pil daha eklersen yükün gerilimi nasıl değişir?', 'Aynı sayıda pili iki farklı biçimde bağla ve yükü sabit tut.'],
  'FİZ.10.3.5-zengin': ['Yük akımı artınca pilin uç gerilimi ne olur?', 'İç dirençteki gerilim düşümünü ve yük gerilimini birlikte izle.'],
  'FİZ.10.3.6': ['Hangi cihazlar birlikte çalışınca sigorta sınırı aşılır?', 'Cihazları sırayla ekle. Her adımda toplam akımı sınırla karşılaştır.'],
  'FİZ.10.3.7': ['Röle hangi akım farkını algılıyor?', 'Simülasyonda arıza varken giden ve dönen akımları karşılaştır.'],
  'FİZ.10.4.1': ['Kütle değişince iki sarkacın periyodu da değişir mi?', 'İp boyunu ve yay sertliğini sabitle. Tam salınım sürelerini karşılaştır.'],
  'FİZ.10.4.1-zengin': ['İki salınımı aynı sürede tamamlatabilir misin?', 'Önce ip boyunu seç. Sonra yalnızca yay sabitini değiştir.'],
  'FİZ.10.4.2': ['Dalga ilerlerken bir tanecik hangi yönde gidip geliyor?', 'Tek bir taneciği seç. Hareketini dalganın ilerleme yönüyle karşılaştır.'],
  'FİZ.10.4.2-destek': ['Genliği artırırsan iki tepe birbirinden uzaklaşır mı?', 'Dalga boyunu sabitle. Tepe yüksekliğini ve tepeler arası uzaklığı izle.'],
  'FİZ.10.4.3': ['Bu iki dalgayı hangi özelliğe göre ayırırsın?', 'Titreşim yönünü ve yayılmak için ortama ihtiyaç duyup duymadıklarını incele.'],
  'FİZ.10.4.4': ['Atma hangi uçtan ters dönerek yansıyor?', 'Aynı yönde bir atmayı sabit uca ve serbest uca gönder.'],
  'FİZ.10.4.4-ortam': ['Ortamı değiştirince hangi sinyalin varış süresi değişir?', 'Yol uzunluğunu sabitle. Sesle ışığı aynı ortamlarda karşılaştır.'],
  'FİZ.10.4.4-girisim': ['Karşılaşma anında yay dümdüz görünürse atmalar yok mu olur?', 'Zıt yönlü, eşit genlikli atmaların karşılaşmadan sonraki hâlini izle.'],
  'FİZ.10.4.5': ['Derinlik değişince dalga tepelerinin aralığı ne olur?', 'Kaynağı sabit tut. İki bölgedeki ardışık dalga tepelerini karşılaştır.'],
  'FİZ.10.4.6': ['Zemin daha hızlı titreşince bina hep daha çok mu sallanır?', 'Zemin genliğini sabit tutarak en büyük salınımı veren frekansı ara.'],
  'FİZ.10.4.6-ses': ['İkinci diyapazon hangi seste en güçlü titreşir?', 'Ses şiddetini sabitle. Kaynak frekansını ikinci diyapazonunkine yaklaştır.'],
  'FİZ.10.4.6-doppler': ['Araç yanından geçerken duyduğun ses neden değişiyor?', 'Aracın önündeki ve arkasındaki dalga cephelerinin aralığına bak.'],
  'FİZ.10.4.6-zengin': ['Bir üst harmoniğe geçince telde kaç karın oluşur?', 'Telin boyunu ve gerginliğini koru. Hareketsiz noktaları say.'],
  'FİZ.10.4.7': ['İki dalganın varış farkından uzaklığı tahmin edebilir misin?', 'Dalga hızlarını sabitle. İki uzaklıkta ilk sinyaller arasındaki süreyi oku.'],

  'FİZ.11.1.1': ['Cisim hangi fotokapıdan daha hızlı geçiyor?', 'Kapıları aşağı kaydır. Aralarındaki uzaklığı koruyarak geçiş süresini ölç.'],
  'FİZ.11.1.1-vakum': ['Tüpteki havayı boşaltınca hangi cisim önce düşer?', 'Aynı gezegende aynı yüksekliği seç. İki varış anını karşılaştır.'],
  'FİZ.11.1.2': ['Kürenin kütlesini iki katına çıkarınca düşme süresi ne olur?', 'Kule yüksekliğini ve ortamı değiştirmeden iki süre ölç.'],
  'FİZ.11.1.2-dusey': ['İlk hız değişirse yere çarpma hızı nasıl değişir?', 'Kule yüksekliğini sabitle. Bir denemeye sıfır hızla başla.'],
  'FİZ.11.1.2-zengin': ['Vagon hızlanırsa cismin havada kaldığı süre değişir mi?', 'Aynı gök cisminde düşme süresini ve yatay uzaklığı ayrı izle.'],
  'FİZ.11.1.2-destek': ['Ardışık saniyelerde hız aynı miktarda mı değişiyor?', 'Hız grafiğinde eşit zaman aralıklarının uçlarını karşılaştır.'],
  'FİZ.11.1.3': ['Yatay hız artınca cisim daha mı geç yere düşer?', 'Aynı kuleden farklı yatay hızlarla at. Düşme sürelerine bak.'],
  'FİZ.11.1.3-egik': ['Aynı menzile iki farklı açıyla ulaşabilir misin?', 'Yerden aynı süratle at. Toplamı doksan derece olan iki açı dene.'],
  'FİZ.11.1.3-zengin': ['Araçtaki ve yerdeki gözlemci aynı yolu mu görür?', 'Aynı atışı iki gözlemcinin yatay hareketine göre düşün.'],
  'FİZ.11.1.3-destek': ['Hangi açıda iki bileşen eşit uzunlukta olur?', 'Oku döndürürken iki eksen üzerindeki izdüşümlerini karşılaştır.'],
  'FİZ.11.1.4': ['Eşit büyüklükteki kuvvetler hep birbirini dengeler mi?', 'Her kuvvetin hangi cisme uygulandığını tek tek belirle.'],
  'FİZ.11.1.4-destek': ['Çekme kuvveti varken ivme sıfır olabilir mi?', 'Yatay kuvvetle sürtünmenin yönlerini ve büyüklüklerini karşılaştır.'],
  'FİZ.11.1.5': ['Eğim artınca ağırlığın hangi bileşeni büyüyor?', 'Ağırlık okunun yüzeye paralel ve dik izdüşümlerini izle.'],
  'FİZ.11.1.5-asansor': ['Dinamometreyi hareket yönü mü, ivme yönü mü etkiliyor?', 'Önce ivmeyi sıfırla. Sonra aynı kütleyle iki ivme yönünü karşılaştır.'],
  'FİZ.11.1.6': ['Kızak harekete geçtiği anda sürtünme ne oluyor?', 'Kuvveti küçük adımlarla artır. İlk hareketin hemen öncesiyle sonrasını karşılaştır.'],
  'FİZ.11.1.7': ['Bloğu geniş yüzüne yatırırsan sürtünme değişir mi?', 'Kütleyi ve sürtünme katsayısını aynı tut. İki yüzü dene.'],
  'FİZ.11.1.8': ['Hız sabitlendiğinde hava direnci ne kadar olur?', 'Düşüş boyunca ağırlık ve hava direnci oklarının boylarını izle.'],
  'FİZ.11.1.9': ['İp koparsa cisim ilk anda hangi yöne gider?', 'Kopma noktasında hız okunun çemberle yaptığı açıya bak.'],
  'FİZ.11.1.9-konik': ['Kütle artınca koninin açısı da artar mı?', 'Açısal hızı sabitle. İp gerilmesiyle koni açısını ayrı ayrı karşılaştır.'],
  'FİZ.11.1.9-silindir': ['Silindir yavaşlarken kayma hangi anda başlar?', 'Duvarın uygulayabildiği en büyük sürtünmeyi ağırlıkla karşılaştır.'],
  'FİZ.11.1.9-zengin': ['Ters kanat virajdaki tutunmayı nasıl etkiliyor?', 'Aynı virajda iki kanat ayarı için yere basma kuvvetine bak.'],
  'FİZ.11.1.10': ['Viraj genişlerse aynı süratte gereken merkezcil ivme ne olur?', 'İki yarıçap seç. Süratin iki denemede de aynı kaldığını kontrol et.'],
  'FİZ.11.1.10-yatay': ['Aynı virajda daha ağır araç daha erken mi kayar?', 'Yarıçapı ve yol yüzeyini sabitle. Sınır süratlerini karşılaştır.'],
  'FİZ.11.1.10-kepler': ['Gezegen aynı sürede nerede daha uzun yol alıyor?', 'En yakın ve en uzak konumdaki alan dilimlerini ve hız oklarını karşılaştır.'],
  'FİZ.11.1.10-zengin': ['Yavaş ve hızlı araçlarda sürtünme aynı yöne mi bakar?', 'Eğimi sabit tut. Sürtünmenin yön değiştirdiği sürati ara.'],
  'FİZ.11.2.1': ['Bir yükün işareti değişirse kuvvetin hangi özelliği değişir?', 'Yük büyüklüklerini ve uzaklığı koru. İki kuvvet okunu izle.'],
  'FİZ.11.2.1-elektroskop': ['Çubuğu uzaklaştırınca yapraklar eski hâline döner mi?', 'Dokunma ve etki ile elektriklenmede yük aktarımını karşılaştır.'],
  'FİZ.11.2.2': ['İki yükün arasında alanın sıfır olduğu bir nokta var mı?', 'Eşit büyüklükte aynı işaretli yükler seç. Ölçüm ucunu ortaya taşı.'],
  'FİZ.11.2.2-zengin': ['Levhalar yaklaşınca aynı gerilimde ne kadar yük depolanır?', 'Kaynak bağlıyken levha alanını sabitle. İki aralıkta yükü karşılaştır.'],
  'FİZ.11.2.3': ['Dış alan artınca kafesin içindeki alan ne olur?', 'Aynı dış alanı kafes varken ve yokken dene.'],
  'FİZ.11.2.4': ['Bir mıknatısı çevirince aradaki alan nasıl değişiyor?', 'Kutuplar arasındaki uzaklığı koru. Merkezdeki alan çizgilerine bak.'],
  'FİZ.11.2.4-zengin': ['Aynı dış alanda her numune aynı tepkiyi veriyor mu?', 'Sıcaklığı sabitle. Farklı malzemelerin mıknatıslanmasını karşılaştır.'],
  'FİZ.11.2.5': ['Telden uzaklaşan pusulada ne değişir?', 'Akımı sabit tut. İki uzaklıktaki alan şiddetini karşılaştır.'],
  'FİZ.11.2.6': ['Makarayı uzatırken alanı nasıl sabit tutarsın?', 'Akımı değiştirmeden birim uzunluğa düşen sarım sayısını izle.'],
  'FİZ.11.2.7': ['Bobin akımı kesilince düzenekte hangi parça hareket eder?', 'Akımı açıp kapat. Demir yükü ya da röle kontağını izle.'],
  'FİZ.11.2.8': ['Akım varken tele etki eden manyetik kuvvet sıfır olabilir mi?', 'Telin alana paralel ve dik olduğu konumları karşılaştır.'],
  'FİZ.11.2.8-paralel': ['Yalnız bir telde akımı ters çevirirsen ne olur?', 'Akım oklarının yönlerini ve tellerin birbirine uyguladığı kuvvetleri izle.'],
  'FİZ.11.2.8-lorentz': ['Parçacığın yük işareti sapma yönünü nasıl etkiler?', 'Aynı hız ve alan için zıt işaretli iki parçacığın ilk sapmasına bak.'],
  'FİZ.11.2.9': ['Komütatör devreden çıkarsa motor dönmeyi sürdürür mü?', 'Çerçevenin her yarım turunda akım yönünü kontrol et.'],
  'FİZ.11.2.10': ['Çerçeve hangi konumda en fazla manyetik akı alır?', 'Açının yüzeyle mi, yüzeye dik doğruyla mı ölçüldüğüne bak.'],
  'FİZ.11.2.11': ['Mıknatıs bobinin yanında durursa gerilim oluşur mu?', 'Mıknatıs hareket ederken ve dururken akının değişimini izle.'],
  'FİZ.11.2.11-ozinduksiyon': ['Anahtar kapanınca akım son değerine hemen ulaşır mı?', 'Direnci sabitle. İki farklı bobinle akımın yükselişini karşılaştır.'],
  'FİZ.11.2.11-ray': ['Alanı ters çevirince lambanın parlaklığı değişir mi?', 'Çubuğun süratini koru. Akımın yönüyle büyüklüğünü ayır.'],
  'FİZ.11.2.11-zengin': ['Dedektörün en güçlü sinyali hangi konumda gelir?', 'Derinliği sabitle. Başlığı hedefin bir yanından diğerine taşı.'],
  'FİZ.11.2.12': ['Dönme hızını artırırsan aynı sürede kaç tam dalga görürsün?', 'Gerilim grafiğinde eşit sürelerdeki tepe sayılarını karşılaştır.'],
  'FİZ.11.2.13': ['İkincil gerilimi yükseltmek için hangi sarımı değiştirirsin?', 'Giriş gerilimini sabitle. İki bobinin sarım sayılarına bak.'],
  'FİZ.11.2.13-iletim': ['Aynı gücü taşırken hat kaybını nasıl azaltırsın?', 'Hat direncini sabitle. Gerilim yükselirken akımı ve kaybı izle.'],
  'FİZ.11.3.1': ['Perde iki kat uzağa giderse aydınlanma ne kadar azalır?', 'Kaynağı ve eğimi koru. Aynı ışığın yayıldığı alanı düşün.'],
  'FİZ.11.3.1-golge': ['Işık kaynağı büyürse tam gölgenin sınırı nereye kayar?', 'Kaynağın iki ucundan engelin kenarlarına giden ışınları izle.'],
  'FİZ.11.3.2': ['Cisim aynaya yaklaşınca görüntüyle arasındaki uzaklık nasıl değişir?', 'Cismin ve görüntünün aynaya uzaklıklarını ayrı ayrı ölç.'],
  'FİZ.11.3.3': ['Asal eksene paralel gelen ışın nereden geçer?', 'Çukur ve tümsek aynada yansıyan ışını ve geriye uzantısını incele.'],
  'FİZ.11.3.4': ['Cisim odağı geçince görüntü aynanın hangi tarafında oluşuyor?', 'Çukur ayna seç. İki ışının ya da uzantılarının kesişimini ara.'],
  'FİZ.11.3.4-destek': ['Tek ışın görüntünün yerini belirlemeye yeter mi?', 'Işınları sırayla aç. İkinci ışının hangi bilgiyi eklediğine bak.'],
  'FİZ.11.3.5': ['Hangi ortamdan geçerken tam yansıma mümkün?', 'İki ortamın yerini değiştir. Gelme açısını kademeli artır.'],
  'FİZ.11.3.5-zengin': ['Levha kalınlaşınca çıkan ışının yönü mü, yeri mi değişir?', 'Gelen ışının doğrultusunu uzat. Çıkan ışınla arasındaki kaymayı ölç.'],
  'FİZ.11.3.5-destek': ['Işın hangi ortama geçerken normale yaklaşır?', 'İki açıyı da yüzeye dik çizgiden başlayarak oku.'],
  'FİZ.11.3.6': ['Cisim yerinde dururken daha yakın görünebilir mi?', 'Gerçek derinliği koru. İki farklı ortamda görünen derinliği oku.'],
  'FİZ.11.3.7': ['Işık hangi giriş açısında kablodan kaçmaya başlar?', 'Çekirdek ile kabuk sınırında ilk yansımanın olduğu yere bak.'],
  'FİZ.11.3.8': ['İkinci prizma ilk prizmanın etkisini geri alabilir mi?', 'Ters prizmayı ekle. Işınların çıkış yönlerini karşılaştır.'],
  'FİZ.11.3.9': ['Merceğe yaklaşırken görüntünün yönü ne zaman değişir?', 'İnce kenarlı mercekte cismi odağın iki yanına yerleştir.'],
  'FİZ.11.3.10': ['Büyüteçte gördüğün görüntüyü perdeye düşürebilir misin?', 'Cismi odakla mercek arasına koy. Işınların nerede kesiştiğini incele.'],
  'FİZ.11.3.10-goz': ['Gözlük merceği görüntüyü retinaya nasıl taşır?', 'Mercek gücünü değiştirirken odak noktasının retinaya uzaklığını izle.'],
  'FİZ.11.3.10-zengin': ['Göz merceğinin odağı kısalınca büyütme ne olur?', 'Objektifi değiştirmeden iki göz merceği ayarını karşılaştır.'],

  'FİZ.12.1.1': ['Aynı kuvvet hangi açıda en büyük döndürme etkisini yapar?', 'Kolu sabitle. Kuvvetin kola dik bileşenini izle.'],
  'FİZ.12.1.1-makineler': ['Daha küçük kuvvet kullanınca daha az iş mi yaparsın?', 'Yükü aynı yüksekliğe çıkar. Kuvvetin uygulandığı yolu karşılaştır.'],
  'FİZ.12.1.1-destek': ['Küçük kuvvetle büyük kuvveti nasıl dengelersin?', 'Küçük kuvveti dönme noktasından aşamalı olarak uzaklaştır.'],
  'FİZ.12.1.2': ['Kiriş ağırlaştıkça sistemin kütle merkezi nereye kayıyor?', 'Diğer iki kütleyi sabitle. Kirişin kendi merkezini işaret olarak kullan.'],
  'FİZ.12.1.3': ['Temas uzayınca aynı momentum değişimi için ne kadar kuvvet gerekir?', 'Kuvvet grafiğinde tepeyi ve altında kalan alanı ayrı karşılaştır.'],
  'FİZ.12.1.3-zengin': ['Sarkacın yükseldiği noktadan çarpışma hızını nasıl tahmin edersin?', 'Çarpışma anını ve birlikte yükselme evresini ayrı incele.'],
  'FİZ.12.1.4': ['Çarpışmadan sonra iki yönde de toplam momentum korunuyor mu?', 'Her cismin yatay ve düşey momentumlarını ayrı ayrı topla.'],
  'FİZ.12.1.4-zengin': ['Daha çok su roketi her zaman daha yükseğe taşır mı?', 'İlk basıncı sabitle. İtme bittiğinde şişede su kalıp kalmadığına bak.'],
  'FİZ.12.1.5': ['Kütleleri eşit olan cisimler yarışı birlikte mi bitirir?', 'Kütlenin dönme eksenine göre nasıl dağıldığını karşılaştır.'],
  'FİZ.12.1.6': ['Kollar içeri çekilince bir tur ne kadar sürer?', 'Açısal momentumu sabitle. İki yarıçapta dönme hızını izle.'],
  'FİZ.12.2.1': ['Hangi yay aynı yükte daha az uzuyor?', 'Kütleyi ve ek kuvveti sabitle. Her yayın ilk boyuna göre uzamasını oku.'],
  'FİZ.12.2.1-destek': ['Bir sonraki yükte yayın ne kadar uzayacağını öngörebilir misin?', 'Tabloda eşit kuvvet artışlarına karşılık gelen uzama farklarını bul.'],
  'FİZ.12.2.2': ['Yayı aynı miktarda sıkıştırıp uzatınca kuvvet nasıl değişir?', 'Denge noktasının iki yanında kuvvet oklarının yönlerine bak.'],
  'FİZ.12.2.2-bhh': ['Blok en hızlıyken çemberdeki nokta nerede?', 'Çemberdeki noktanın izdüşümünü blok dengeyi geçerken izle.'],
  'FİZ.12.2.2-zengin': ['Aynı yayları hangi biçimde bağlarsan daha az uzarlar?', 'Asılan yükü sabitle. Seri ve paralel düzende toplam uzamaya bak.'],
  'FİZ.12.2.3': ['Yayı iki kat sıkıştırırsan enerji de iki kat mı olur?', 'Aynı yayda iki sıkışma değeri seç. Depolanan enerjileri karşılaştır.'],
  'FİZ.12.2.4': ['Sürtünme artınca durana kadar kaybedilen kinetik enerji değişir mi?', 'İlk hızı ve kütleyi sabitle. Durma yoluna ve yapılan işe bak.'],
  'FİZ.12.2.5': ['Sürtünmeyle azalan mekanik enerjiyi nerede ararsın?', 'Aynı yükseklikten başla. Tüm enerji türlerini hesaba kat.'],
  'FİZ.12.2.6': ['Daha az kuvvet isteyen makine daha mı verimli?', 'Aynı yükte giriş işiyle yararlı çıkış işini karşılaştır.'],
  'FİZ.12.2.6-zengin': ['Fren enerjisini geri kazanmak hangi sürüşte daha etkili?', 'Aynı bataryayla duraklamaları sık ve seyrek iki sürüşü karşılaştır.'],
  'FİZ.12.3.1': ['Yarığın arkasında dalgalar ne zaman daha çok yayılıyor?', 'Yarık genişliğini bir dalga boyuna yaklaştır. Cephelerin biçimini izle.'],
  'FİZ.12.3.2': ['Ölçüm noktasında iki dalga birbirini nasıl söndürür?', 'Noktanın kaynaklara uzaklıkları arasındaki farkı dalga boyuyla karşılaştır.'],
  'FİZ.12.3.3': ['Yarıkları yaklaştırınca parlak saçaklar da yaklaşır mı?', 'Perdeyi sabitle. Merkezle ilk parlak saçak arasını ölç.'],
  'FİZ.12.3.3-destek': ['Perdeyi uzaklaştırırsan aynı genişliğe kaç saçak sığar?', 'Yarık aralığını ve ışığın rengini sabit tutarak say.'],
  'FİZ.12.3.4': ['Yarık daralınca merkezdeki aydınlık bölge ne olur?', 'Merkezin iki yanındaki ilk karanlık noktaların aralığını izle.'],
  'FİZ.12.3.5': ['Dalga boyu kısalırken foton enerjisi nasıl değişiyor?', 'Tayfta birbirine komşu iki bant seç. Frekanslarını da karşılaştır.'],
  'FİZ.12.3.5-zengin': ['Bir filtre daha eklemek geçen ışığı artırabilir mi?', 'Dış filtreleri birbirine dik ayarla. Ortadaki filtreyi yavaşça döndür.'],
  'FİZ.12.3.6': ['Sarı görünen iki ışığın tayfı aynı olmak zorunda mı?', 'Tek renkli sarıyı kırmızı ve yeşil ışık karışımıyla karşılaştır.'],
  'FİZ.12.3.7': ['Bu cihaz hedefin yerini hangi sinyalden anlıyor?', 'Kaynakla algılayıcı arasındaki yolu seçtiğin cihazda takip et.'],
  'FİZ.12.3.7-zengin': ['Yankının gücünü doku sınırında ne belirliyor?', 'Derinliği koru. İki dokunun akustik empedanslarını birbirine yaklaştır.'],
  'FİZ.12.4.1': ['Cisim ısınırken tayfın tepesi hangi yöne kayıyor?', 'İki sıcaklıkta en güçlü ışımanın dalga boyunu oku.'],
  'FİZ.12.4.2': ['Işığı güçlendirmek her dalga boyunda elektron koparır mı?', 'Aynı metalde akımın kesildiği dalga boyunu bul. Sonra ışık şiddetini artır.'],
  'FİZ.12.4.2-compton': ['Foton daha büyük açıyla saçılırsa dalga boyu ne olur?', 'Gelen dalga boyunu sabitle. İki açı için saçılan fotonu izle.'],
  'FİZ.12.4.2-destek': ['Ödeme eşiğin altındaysa kişi sayısı sonucu değiştirir mi?', 'Her kişinin tek başına yaptığı ödemeyi alt sınırla karşılaştır.'],
  'FİZ.12.4.3': ['Işık yolu kapanınca algılayıcının sinyali ne olur?', 'Engeli ışık yoluna getirip çıkar. Diğer ayarları koru.'],
  'FİZ.12.4.4': ['Bant aralığı değişince LED hangi renkte ışık verir?', 'Işık yayan iki farklı ayarda renk ve foton enerjisini karşılaştır.'],
  'FİZ.12.4.4-zengin': ['Baz gerilimini artırınca çıkış akımı hep artar mı?', 'Eğrinin yataylaştığı bölgelerde akım değerlerini kontrol et.'],
  'FİZ.12.4.4-destek': ['Pil aynıyken diyotu çevirirsen akım ne olur?', 'Koruma direncini sabitle. Düz ve ters bağlantıdaki akımı oku.'],
  'FİZ.12.4.5': ['Manyetik kaldırma hangi sıcaklıkta kayboluyor?', 'Alanı sabitle. Kritik sıcaklığın hemen altını ve üstünü dene.'],
  'FİZ.12.4.6': ['Parçacığın yükünü kuark içeriğinden bulabilir misin?', 'Bir baryon seç. Bileşenlerinin yüklerini işaretleriyle birlikte topla.'],
  'FİZ.12.4.7': ['Atom iyonlaşınca elementin kimliği değişir mi?', 'Aynı elementin nötr ve iyon hâllerinde proton ve elektron sayılarına bak.'],
  'FİZ.12.4.7-rutherford': ['Büyük açılı sapmaları hangi atom modeli açıklayabiliyor?', 'Aynı levhada iki modeli dene. Geri saçılan taneciklere odaklan.'],
  'FİZ.12.4.8': ['İki tepkimede oluşan çekirdeklerin büyüklüğü nasıl farklılaşıyor?', 'Fisyon ve füzyonda başlangıç çekirdekleriyle ürünleri karşılaştır.'],
  'FİZ.12.4.8-radyoaktivite': ['İkinci yarı ömürde ilkinde olduğu kadar çekirdek mi bozunur?', 'İlk iki eşit zaman aralığında kalan çekirdek sayılarını ayrı ayrı oku.'],
};

// More specific prompts for independent setups within a lesson. Read only
// the selected controls, never run the simulation or calculate new readings.
const disciplines = [
  ['Tel kısaldıkça ses inceliyor mu, kalınlaşıyor mu?', 'Telin uzunluğunu değiştirirken titreşim sıklığına bak.'],
  ['Cisim yaklaşınca göz nasıl yeniden netler?', 'Merceği ayarlarken ışınların retinada buluştuğu yeri izle.'],
  ['Aynı boya farklı ışıkta aynı renkte görünür mü?', 'Boyayı sabitle. Sadece stüdyo ışığını değiştir.'],
  ['Şeker hangi sıcaklıkta daha çabuk çözünür?', 'İki su sıcaklığında aynı sürede çözünen miktara bak.'],
  ['Parlak görünen yıldız her zaman daha mı yakındır?', 'İki gök cisminin uzaklığını ve parlaklığını karşılaştır.'],
  ['Grafiğin hangi bölümünde hareket daha hızlı?', 'Eşit sürelerdeki konum değişimlerine bak.'],
];

function focusedInquiry(code, s, id) {
  switch (code) {
    case 'FİZ.9.1.1':
      if (s.activeScreen === 'worlds') return disciplines[s.worldIdx];
      break;
    case 'FİZ.9.3.1':
      if (id === 'mass') return ['Kütle artarken basıncı nasıl aynı tutarsın?', 'Zemin eğimini koru. Temas alanını kütleyle aynı oranda değiştirmeyi dene.'];
      if (id === 'inclineDeg') return ['Eğim artınca zemine dik kuvvet nasıl değişti?', 'Yatay zemine dön. Aynı bloğun iki konumdaki basınçlarını karşılaştır.'];
      break;
    case 'FİZ.9.3.5':
      if (s.suspendMode === 'free') return ['Cisim hangi koşulda sıvıda askıda kalır?', 'Cismin özkütlesini sıvının özkütlesine yaklaştır. Batma oranını izle.'];
      break;
    case 'FİZ.9.4.1-genlesme':
      if (s.mode === 'cubuk') return ['İlk boyu daha büyük olan çubuk daha çok mu uzar?', 'Aynı metali ve sıcaklık farkını kullanarak ibreyi izle.'];
      if (s.mode === 'gravesande') return ['Küre hangi sıcaklıkta halkadan geçebilir?', 'Küre çapıyla halkanın iç çapını karşılaştır.'];
      break;
    case 'FİZ.10.3.4':
      if (id === 'V') return ['Gerilimi geri alırsan akım da ilk değerine döner mi?', 'Bağlantıyı koru. İki gerilimde eşdeğer direncin değişip değişmediğine bak.'];
      if (id && id.startsWith('R')) return ['Bu direnci büyütürsen ana akımı nasıl etkilersin?', 'Kaynak gerilimini koru. Önce eşdeğer direnci, sonra ana akımı karşılaştır.'];
      if (s.conn === 'mixed') return ['İki paralel koldan hangisi daha çok akım taşır?', 'Aynı iki noktaya bağlı dirençleri bul. Kol akımlarını karşılaştır.'];
      break;
    case 'FİZ.10.4.1':
      if (id === 'L' || id === 'theta0') return ['Sarkacın bir tam salınımı ne kadar sürüyor?', 'Bir uçtan başlayıp aynı uca dönene kadar geçen süreyi ölç.'];
      if (id === 'k') return ['Daha sert bir yay aynı sürede kaç kez salınır?', 'Kütleyi sabitle. İki yay sertliğinde periyotları karşılaştır.'];
      if (id === 'A') return ['Yayı daha fazla çekmek salınım süresini değiştirir mi?', 'Kütleyi ve yay sertliğini koru. İki farklı genlikte tam salınımları say.'];
      break;
    case 'FİZ.10.4.5':
      if (s.scenario === 'reflection') return ['Yansıyan dalganın yönünü önceden çizebilir misin?', 'Gelen ve yansıyan dalgaların normalle yaptığı açıları karşılaştır.'];
      break;
    case 'FİZ.10.4.6-ses':
      if (s.expMode === 'timbre') return ['İki çalgı aynı notada nasıl ayırt edilir?', 'Frekansı sabitle. Çalgıyı değiştirince dalga biçimini karşılaştır.'];
      break;
    case 'FİZ.11.1.3-egik':
      if (id === 'h0' || s.h0 > 0) return ['Yüksekten atınca en uzun menzili hangi açı verir?', 'İlk sürati koru. Kırk beş derecenin iki yanında yakın açılar dene.'];
      break;
    case 'FİZ.11.1.4':
      if (s.lawMode === 'first') return ['Net kuvvet sıfırken cisim hareket edebilir mi?', 'İlk hızı sıfırdan farklı seç. Eşit sürelerde alınan yolları izle.'];
      if (s.lawMode === 'second') return ['Aynı net kuvvet daha büyük kütleye nasıl bir ivme verir?', 'İki denemede net kuvveti kontrol et. İvmeleri karşılaştır.'];
      break;
    case 'FİZ.11.1.9':
      if (s.activeScreen === 'analogy') return ['Çember üzerinde hızın yönü nerede değişiyor?', 'Eşit zaman aralıklarında ardışık iki konumu birleştiren okları düşün.'];
      break;
    case 'FİZ.11.1.10':
      if (s.activeScreen === 'model') return ['Tur süresi sabitken yarıçap artarsa sürat ne olur?', 'Bir tam turda alınan yolu iki çember için karşılaştır.'];
      break;
    case 'FİZ.11.3.2':
      if (s.activeScreen === 'reflection') return ['Aynaya daha eğik gelen ışın hangi yönde yansır?', 'Gelme ve yansıma açılarını aynı normalden ölç.'];
      if (s.activeScreen === 'periscope') return s.modelScenario === 'corner'
        ? ['İki yansımadan sonra ışın hangi yöne gider?', 'İlk aynadan çıkan ışının ikinci aynaya geliş açısına bak.']
        : ['Üst aynayı eğersen ışın gözlemciye ulaşır mı?', 'İlk yansımadan sonra ışının alt aynaya nereden geldiğini izle.'];
      break;
    case 'FİZ.11.3.4':
      if (s.activeScreen === 'rays' || s.mirrorType === 'convex') return ['Yansıyan ışınlar mı, uzantıları mı kesişiyor?', 'Eksene paralel ışınları seç. Yansıma sonrası doğrultularını izle.'];
      break;
    case 'FİZ.11.3.8':
      if (s.activeScreen === 'prisms') return ['Prizmanın yönünü değiştirince ışın nereden çıkar?', 'Her yüzeyde ışının normale göre yönünü kontrol et.'];
      break;
    case 'FİZ.11.3.9':
      if (s.activeScreen === 'rays' || s.lensType === 'concave') return ['Mercekten çıkan ışınlar birbirine yaklaşıyor mu?', 'Eksene paralel gelen iki ışının mercekten sonraki yollarını izle.'];
      break;
    case 'FİZ.12.1.3':
      if (s.activeScreen === 'basic') return ['Çarpışmada hangi cismin momentumu daha çok değişir?', 'İki cismin ilk ve son momentum oklarını ayrı ayrı karşılaştır.'];
      break;
    case 'FİZ.12.1.4':
      if (s.mode === 'explosion') return ['Parçalar zıt yönlerde giderken toplam momentum ne olur?', 'Parçaların momentumlarını yönlerini dikkate alarak topla.'];
      break;
    case 'FİZ.12.3.6':
      if (s.viewMode === 'prism') return ['Prizmada hangi renk daha çok sapıyor?', 'Aynı malzemede kırmızı ve mor ışığın çıkış yönlerini karşılaştır.'];
      break;
    case 'FİZ.12.4.2':
      if (id === 'voltage') return ['Elektronlar kopsa bile akım sıfır olabilir mi?', 'Işığı değiştirmeden gerilimi ayarla. Elektronların karşı yüzeye ulaşıp ulaşmadığına bak.'];
      break;
    case 'FİZ.12.4.2-compton':
      if (s.qMode === 'debroglie') return ['Hızlanan elektronun dalga boyu nasıl değişir?', 'İki hızlandırıcı gerilim seç. Elektronun momentumunu ve dalga boyunu karşılaştır.'];
      break;
    case 'FİZ.12.4.4':
      if (s.lesson === 'circuit') return ['LED hangi gerilimde ışık vermeye başlıyor?', 'Gerilimi küçük adımlarla artır. Akımla parlaklığı birlikte izle.'];
      break;
    case 'FİZ.12.4.7':
      if (id === 'energyLevel') return ['Uyarılma ile iyonlaşmayı nasıl ayırt edersin?', 'Enerji düzeyini değiştirirken bağlı elektron sayısını kontrol et.'];
  }
}

export function inquiryFor(code, state = {}, controlId) {
  return focusedInquiry(code, state, controlId) || inquiries[code];
}

// Keep the evidence and both sides of the exchange together. A second
// adjustment offers a way to test the previous question instead of repeating it.
export function guideReaction(base, kind, {code, state, controlId, previous}) {
  if (!base) return null;
  const pair = inquiryFor(code, state, controlId);
  if (!pair) return base;
  const [question, clue] = pair;
  const predict = kind === 'start' && pair === inquiries[code] && base.text !== previous?.text;
  const showClue = !predict && (base.same || kind === 'pause' || kind === 'reset' ||
    kind === 'speed' || (kind !== 'finish' && previous?.text === question));
  const text = predict ? base.text : showClue ? clue : question;
  const speaker = showClue ? 'fiz' : base.speaker;
  const gesture = base.same ? 'inspect' : base.success ? 'lift' :
    kind === 'start' || kind === 'release' ? 'nod' :
      kind === 'pause' || kind === 'change' && speaker === 'fiz' ? 'inspect' : undefined;
  return {
    ...base, speaker, text, gesture, success:base.success && !base.same,
    observation: kind === 'speed' ? base.text : base.observation,
    reply: {speaker: speaker === 'ekin' ? 'fiz' : 'ekin', text: showClue ? question : clue},
    showClue,
  };
}
