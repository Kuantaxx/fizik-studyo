# İkinci inceleme · Ölçüm ve deney araçları

Chrome'da dağıtılan 9.46.41 paketini doğrudan dosyadan açarak ekran geçişini, kronometreyi ve kare kaydını sınadım. [Sayısal tekrar betiği](ikinci-olcum.mjs) ışık kapısı ve enerji hesaplarını Node ile, video kayıt olaylarını kontrollü test çiftleriyle çalıştırır.

## E01 · P1 · Işık kapısı gidiş ve dönüş geçişlerini eşleştiriyor

FİZ.10.2.4'te varsayılan koşullarda −1,6 m ve +1,6 m kapılarını açıp oynatın. İlk geçiş çifti 0,8832 ve 1,3442 s. Sonuç 6,9404 m/s. Cisim dönüp +1,6 m kapısını 3,1104 s'de geçtiğinde diğer kapının eski 0,8832 s kaydıyla eşleştiriliyor ve 1,4368 m/s çıkıyor. Bu sırada cisim dönüş yolunda ikinci kapıya henüz ulaşmadı. FİZ.11.1.9'da da benzer durum var. Eşleştirme kusuru önceki kodda da bulunuyordu. A03 sonrasında çalışan geçiş ölçümünde devam ediyor. Ölçümü tek geçiş yönü ve tek geçiş çiftine bağlayın. Kavisli sahnelerde sonucun yatay ortalama sürat olduğunu açıkça yazın. [Geçiş hesabı](../src/core/sim_enhancements.js#L260)

## E02 · P1 · Sürtünme deneyinde toplam enerji yanlış

FİZ.12.2.4'te enerji panelini açın. Model başlangıçta 128 J kinetik enerji hesaplıyor, panel 0 J toplam veriyor. Bir saniye sonra kinetik enerji 51,1465 J ve ısıl artış 76,8535 J. Sahnenin kendi hesabındaki toplam 128 J iken genel panel 76,8535 J gösteriyor. A02 kaynak göstermeden enerji tahmin etme sorununu giderdi. Bu deneyde yalnız ısı etiketlendiği için genel panel eksik bileşeni sıfır kabul ediyor. Modelden kinetik bileşeni de alın ve panel toplamını sahneyle karşılaştırın. Kusurun önceki sürümdeki sayısal çıktısı ayrıca karşılaştırılmadı. [Enerji bileşenleri](../src/sims/grade12/extra_tymm.js#L3037) · [Toplama](../src/core/sim_enhancements.js#L557)

## E03 · P2 · Geri sarma model ekranını değiştiriyor, sekme ve denetimler eski ekranda kalıyor

FİZ.11.3.2'nin Yansıma ekranında altı kez adımlayın. Görüntü Oluşumu'na geçip dört kez adımlayın. Zaman çubuğunda ilk kayıtlı kareye dönün. Chrome'da model yansımaya döndü. Seçili sekme Görüntü Oluşumu olarak kaldı. Cisim uzaklığı denetimi görünürken gelme açısı denetimi yoktu. A01'in ilk ekranla sınırlı testi bu durumu kapsamıyor. Önceki kodda da geri yüklemeden sonra sekme ve denetimler yeniden oluşturulmuyordu. Kayıtları ekran bazında ayırın veya geri yüklenen ekranı sekme, denetim ve açıklama ile birlikte değiştirin. [Ekran değişimi](../src/core/app.js#L2634) · [Kare yükleme](../src/core/app.js#L2926)

## E04 · P2 · Geri sarma kronometrenin önceki turunu koruyor

FİZ.10.1.1'de kronometreyi sıfırlayıp başlatın. 30 adım sonra tur kaydedin. Zaman çubuğunda üçüncü kareye dönün ve altı adım daha ilerleyip yeni tur alın. Chrome'da geri dönüşte kronometre 0,20 s, önceki tur 1,00 s idi. Yeni tur 0,40 s toplam zamanda 0,00 s fark gösterdi. Sorun önceki kaynakta da var. Kronometreyi zaman çizelgesine tam durumuyla bağlayın veya geri dönüşte tur temelini açıkça sıfırlayın. [Saatin geri yüklenmesi](../src/core/app.js#L2932) · [Tur hesabı](../src/core/app.js#L4949)

## E05 · P2 · Tek adım gözlemleniyor fakat zaman çizelgesine kaydedilmiyor

FİZ.10.1.1'de zaman çubuğunu açın ve bir kez adımlayın. Chrome'da model 0,0333 s ilerledi. Zaman çubuğu 0,00 / 0,00 s gösterdi ve geri düğmesi kapalı kaldı. 45 ms örnekleme sınırı elle adımı da atlıyor. Bu kontrol eski kaynakta da vardı. Oynatma sırasında örnekleme uygulanabilir. Her kullanıcı adımını ayrı kaydedin. [Adım düğmesi](../src/core/app.js#L4785) · [Örnekleme](../src/core/sim_enhancements.js#L525)

## E06 · P2 · Bazı varsayılan kapılar aracın erişemediği yerde

FİZ.10.2.1'de kapıları açıp hazır ayarlarla sonuna kadar oynatın. Kapılar −1,6 ve +1,6 m, araç 0–12 m yol alıyor. A kapısı geçilmiyor. FİZ.9.2.3, FİZ.10.1.3-fren ve FİZ.11.1.3-egik aynı tarafta başlıyor. FİZ.12.1.3'te izlenen ilk araç +0,55 m'ye kadar gidiyor ve B'ye ulaşamıyor. Bunlar test edilmiş başlangıç koşulları. Kapılar taşınarak ölçüm alınabilir. A03 sonrası varsayılan yerleşimi modelin izlenen cismine ve yoluna göre seçin. [Başlangıç konumları](../src/core/app.js#L2803)

## E07 · P2 · Geciken video kapanışı sonraki kaydın durumunu siliyor

İlk kaydı durdurun. MediaRecorder son veri ve kapanış olaylarını iletmeden ikinci deneyi yükleyip yeni kaydı başlatın. Olay sırası kontrollü olarak çalıştırıldığında ilk dosya ikinci deneyin adıyla indirildi ve önceki veri parçasını kaybetti. İkinci kaydın MediaRecorder durumu kayıt gösterirken uygulama kaydın kapalı olduğunu bildirdi. Bu kod önceki düzeltmelerde değişmedi. Kayıt verisini, zamanlayıcıyı ve deney adını her MediaRecorder oturumuna bağlayın. Eski kapanışın yeni kayıt durumuna dokunmadığını sınayın. [Kayıt yöneticisi](../src/core/studio_power_tools.js#L217)
