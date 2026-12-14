# İkinci inceleme · Ses, çevrimdışı kullanım ve dağıtım

13 Aralık 2026 · 9.46.41. Gerçek JavaScript işlevleri ve servis çalışanı kodu, Node üzerinde ses ve ağ test çiftleriyle sınandı. Fiziksel hoparlör, canlı Vercel ve Pardus kurulumu kullanılmadı. Önceki bulgu kimlikleri izlenebilirlik içindir. Uygulama kodu değiştirilmedi.

## S01 · P1 · Sesli deney metni son adımları atlıyor

**D01 ile ilişkisi.** Önceden de bulunan eksik kapsam. 650 karakterlik kesme düzeldi. Metin daha önceki bir aşamada iki adımla sınırlanıyor. `src/core/turkish_narrator.js:261–282` içindeki `rawSteps.slice(0, 2)` nedeniyle 172 adet üç adımlı ve iki adet dört adımlı deneyden toplam 176 adım üretilen konuşma metnine girmiyor. Hazır ses dosyası bulunmayan 48 deneyin tamamı etkileniyor. Sayım üretilen metne ait, mevcut MP3 kayıtlarının içeriğine ilişkin değil.

**Tekrar.** FİZ.9.2.4-zengin için `node scripts/narration_manifest.mjs` çıktısında 180 derece var fakat `src/sims/grade9/enrichment_tymm.js:196` içindeki “Denge (R = 0)” adımı yok. `tests/verify_distribution_fixes.mjs:10–25` aynı üreticiden gelen metni beklenen değer olarak kullandığı için bu kusuru yakalamıyor.

**Öneri.** Adımların tamamını sırayla aktarın. Özet amaçlanıyorsa özeti ayrı adlandırın ve adımların tamamına erişim verin. Testte beklenen adımları doğrudan deney tanımından okuyun. Kayıtları metin sürümüyle eşleyin. Eski `assets/audio/tr/manifest.json` dosyasının 126 kaydından 55'inin başlığı güncel katalogdan farklı. Bu fark tek başına kaydın hatalı olduğunu kanıtlamaz.

## S02 · P2 · Parçalar arasında duraklatınca sistem sesi başlıyor

**D01 ve D02 ile ilişkisi.** Çok parçalı anlatımla gelen yeni geçiş. Kapatma ve durdurma iptal koruması duraklatmayı kapsamıyor. `src/core/turkish_narrator.js:651–681,692–703,885–897`.

**Tekrar.** FİZ.9.2.4-zengin için ses test çiftinde ilk play başarılı, ilk ses sona erince ikinci play beklemede. Duraklat çağrısında bekleyen play AbortError ile reddedildi. 130 ms sonra iki ses isteği ve bir sistem sesi çağrısı ölçüldü. İkinci parçanın ilk cümlesi öğrenci devam demeden tarayıcı sesine gönderildi.

**Öneri.** Kullanıcının duraklatma isteğini ağ hatasından ayırın. Bekleyen parça numarasını koruyun ve devam komutuna kadar yedek ses başlatmayın.

## S03 · P2 · Güncellenen ses eski HTTP önbelleğinden geri gelebiliyor

**D03 ile ilişkisi.** Taşınacak dosyaların özet denetimi çalışıyor. İlk yeniden erişim bu denetimi atlıyor. `sw.js:207–218,254–265,285–300,313–325`, `vercel.json:33–48`, `packaging/pardus/launcher.py:167–173`.

**Tekrar.** Dağıtım testindeki iki sürüm senaryosunda aynı URL için A kaydı “previous”, B kaydı “edited”. Ağ test çifti normal isteklerde hâlâ geçerli A yanıtını, cache=reload ile B yanıtını verdi. B kurulduktan sonra önce oynatma, sonra paket indirme çalıştırıldı. Eski kayıt normal fetch ile yeniden depolandı. Sayaç 2/2 hazır dedi. Çevrimdışı sonuç “previous” kaldı. Vercel bu URL'lere yedi gün, Pardus bir saat önbellek süresi veriyor. Canlı sunucu üzerinde gözlem yapılmadı.

**Öneri.** İlk yüklemeyi dosya özetiyle sürümleyin veya önbelleği yenileyip beklenen özeti doğrulayın. Hazır sayımında yalnız URL varlığına güvenmeyin.

## S04 · P2 · Güncelleme açık kalmış sekmenin şehir modülünü siliyor

**D04 ile ilişkisi.** Eski etkin sürüm başarısız kurulumda korunuyor. Başarılı güncellemede ise açık sekmelerin sürümü hesaba katılmıyor. Eski sürüm silme davranışı önceden de vardı. `sw.js:191–204,268–276,340–357`, `src/core/app.js:1454–1463,1522–1539`.

**Tekrar.** `tests/verify_deployment.mjs` içindeki iki sürümlü testte giriş modülüne sürüme göre farklı dosya adlarıyla tembel şehir içe aktarımı eklendi. A'nın şehir dosyası çevrimdışı önce 200, B etkinleştikten sonra 0 döndü. B'nin yeni dosyası 200 döndü. A sayfası yenilenmeden ilk kez şehri açarsa kendi dosyasını bulamıyor. Çevrimdışıyken otomatik kurtarma da çalışmıyor.

**Öneri.** Yeni sürüme geçişi kullanıcı kabulüne bağlayın veya açık istemcilerin ihtiyaç duyduğu eski özetli parçaları son sekmeleri kapanana kadar koruyun. Testte B etkinleştikten sonra A'nın ilk dinamik yüklemesini de sınayın.

## S05 · P3 · Kampüs paketi hazır görünürken rehber görselleri eksik

**D03 ile ilişkisi.** Yeni paket kapsamı iki dosyayı dışarıda bırakıyor. `scripts/offline_media.mjs:8–17`, `sw.js:248,309–317,344`, `src/core/city_webgl/portraits_loader.js:60–67`, `src/core/city_webgl/ty100_pavilion_3d.js:5992`.

**Tekrar.** `assets/ekin_cutout.png` ve `assets/ekin_avatar.jpg` diskte var. İkisi de statik kabukta veya kampüs envanterinde yok. Bu dosyalar önceden görüntülenmediyse paket indirildikten sonra çevrimdışı iki istek de 0 döndü. Daha önce erişilmiş olsalar bile sürüm taşınmasında özetleri yok.

**Öneri.** İki görseli kabuğa veya kampüs envanterine ekleyin. Testte temsilî medya listesinin yanında gerçek dosya başvurularını da doğrulayın.

## S06 · P2 · Mikro birim öneki değişken adı gibi okunuyor

**Önceden bulunan dil hatası.** `src/core/turkish_narrator.js:192–207,787–809` içinde μ işareti bağlamdan bağımsız “mü” oluyor. Varsayılan canlı ölçümlerde beş deneyin yedi satırında görüldü. FİZ.11.2.5 manyetik alanı 1,33 μT için ses motoruna “1.33 mü T”, FİZ.12.4.4-zengin baz akımı için “75.0 mü A” gönderiliyor. Fiziksel ses dinlenmedi.

**Öneri.** Birim alanında μT, μN, μC/m² ve μA için mikrotesla, mikronewton, metrekare başına mikrocoulomb ve mikroamper karşılıklarını kullanın. Formüldeki sürtünme katsayısı μ için “mü” korunsun.

## Diğer kontroller

D05'in izlenmeyen çıktıları kontrol eden CI adımı ve D06'nın katalog sayısı denetimi mevcut. D07'nin açık IPv4 girdisi için bağlama denetimi var. Bu üç başlıkta ikinci incelemede yeni doğrulanmış hata bulmadım. Güncel model dosyası ve paketlerin birebir karşılaştırması ekip liderinin ayrı denetimindedir.
