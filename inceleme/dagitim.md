# Dağıtım, çevrimdışı kullanım ve sesli rehber

13 Aralık 2026 günü 9.46.39 çalışma kopyası incelendi. D01 öğrenme içeriğini değiştiriyor. D02–D05 kullanım ve teslim güvenilirliğini etkiliyor. D06–D07 bilgi tutarlılığı ve sınırlı bir başlatma seçeneğiyle ilgili.

| Kimlik | Öncelik | Sonuç |
| --- | --- | --- |
| D01 | P1 | Yerel seslendirme 180° yönergesini “1” ile bitiriyor. |
| D02 | P2 | Yüklenirken kapatılan sesli rehber konuşmaya başlayabiliyor. |
| D03 | P2 | Güncelleme önceden indirilen 3B kampüs ve sesleri siliyor. |
| D04 | P2 | Başarısız güncellemeden sonra farklı sürümlerin sayfa ve kaynakları karışıyor. |
| D05 | P2 | CI teslim edilmeyen yeni JavaScript dosyalarını kaçırabiliyor. |
| D06 | P3 | Uygulama tanıtımları 126 ve 148 deney bildiriyor. Katalogda 174 deney var. |
| D07 | P3 | Pardus başlatıcı IPv6 girdisinden kullanılamayan paylaşım bağlantısı üretiyor. |

## D01 · Sesli yönergede açı bilgisi kesiliyor

**Kanıt.** [Sesli rehber](../src/core/turkish_narrator.js#L690) satır 690, 776–799 ve 827–869. [Vektör deneyinin yönergesi](../src/sims/grade9/enrichment_tymm.js#L194) satır 194.

**Tekrar.** Yerel TTS hizmeti hazırken Emel veya Ahmet sesini seçin. FİZ.9.2.4-zengin deneyinde “Deneyi Anlat” komutunu çalıştırın. Statik MP3 bulunmadığında yerel TTS isteğinin metnini tam yönergeyle karşılaştırın. Denetimde gerçek `narrateExperiment()` işlevini kullandım. Ses çalma ve ağ yanıtlarını test çiftleriyle taklit ettim, MP3 varlığını dosya sisteminde kontrol ettim.

**Sonuç.** Kod eşlemeleri uygulandığında her iki ses için de 174 deneyin 126’sında kayıt var. Eksik 48 kaydın 43’ünde metin 650 karakteri geçiyor. Örnek deneyin 835 karakterlik metni sunucuya “doğrultusunu koruyup yönünü 1” ile biten 650 karakter olarak gidiyor. Tam yönergede “180° ters çevirdiğini gözlemle” yazıyor. Başarılı çalma sonrasında kalan metin gönderilmiyor. Yerel TTS bulunmadığında tarayıcı sesine geçiş ayrı bir yol izliyor. Fiziksel ses çıkışı dinlenmedi.

**Ekip kararı.** Görsel yönergeyi takip edemeyen öğrenciler için sayının anlamı kayboluyor. Uzun metni cümle ve sözcük sınırlarında bölün, sayı ile birimini birlikte tutun ve parçaları sırayla çalın. Eksik çevrimdışı kayıtları tamamlayın. Mevcut kayıtların güncel deney metniyle eşleşmesini kontrol edin.

**Kabul testi.** 174 deney ve iki ses için kayıt kapsamını kontrol edin. Ayrıca MP3 eksikliğini taklit ederek yerel TTS parçalarını sırayla birleştirin. Normalize edilen metin özgün anlatımla eşleşmeli, örnekte “180 derece” tam okunmalı ve son yönergeye ulaşılmalı.

## D02 · Durdurulan seslendirme yeniden başlıyor

**Kanıt.** [Sesli rehber](../src/core/turkish_narrator.js#L527) satır 527–540, 602–675, 851–869, 890–897 ve 1012–1016.

**Tekrar.** MP3 yüklemesini geciktirin. “Deneyi Anlat” seçildikten sonra çalma başlamadan rehberi kapatın. Test çiftinde `Audio.play()` beklemedeyken `pause()` çağrısıyla çalma isteğini reddettim. Sistem sesine yapılan çağrıları saydım.

**Sonuç.** Rehber kapalı olduğu halde `isOpen() === false`, anlatım sonucu `true` ve sistem sesine bir çağrı elde edildi. İptal edilen isteğin hata yolu yedek seslendirmeyi başlatıyor. Eski isteğin temizleme işlevi o anda etkin olan başka bir sesi de etkileyebilir.

**Düzeltme.** Her bekleme sonrasında çalışma kimliğini kontrol edin. İptal ile yükleme hatasını ayırın. Zaman aşımını, dinleyicileri ve temizleme işlemini ilgili ses nesnesiyle sınırlandırın.

**Kabul testi.** Yüklenirken durdurma, kapatma ve ikinci bir deneye geçişi ayrı ayrı sınayın. İlk iki durumda hiçbir ses başlamamalı. Son durumda yalnız yeni deney okunmalı. Gerçek bir 404 yanıtında yedek ses çalışmaya devam etmeli.

## D03 · Güncelleme, önceden indirilen kampüsü ve kayıtları siliyor

**Kanıt.** [Servis çalışanı](../sw.js#L192) satır 192–198, 202–214, 241–260 ve 289–304. [Hazır durumu](../src/core/extra_lab_tools.js#L337) satır 203–208 ve 337–339. [Kampüsün açılışı](../src/core/home_city_webgl.js#L2490) satır 2490–2530 ve 2587–2605. [Model yükleyicisi](../src/core/city_webgl/ege_campus_scene.js#L670) satır 670.

**Tekrar.** İlk çevrimiçi kurulumdan sonra kampüsü açın ve bir ses kaydı oynatın. Çevrimdışı erişimi doğrulayın. Aynı model ve ses dosyalarını taşıyan yeni uygulama sürümünü etkinleştirin. Bu iki içeriği tekrar açmadan bağlantıyı kesin. Tarayıcının HTTP önbelleğinin sonucu maskelememesi için yalnız servis çalışanı önbelleğiyle sınayın.

**Sonuç.** Node sanal ortamında aynı servis çalışanının iki sürüm anahtarıyla kurulum ve etkinleştirme olaylarını çalıştırdım. Aşağıdaki 0, `Response.error()` anlamına gelir.

| Çevrimdışı kontrol | ege9_lite.glb | fiz-9-1-1.mp3 | src/core/app.js |
| --- | --- | --- | --- |
| İlk kurulumda, içerikler hiç açılmadan | 0 | 0 | 200 |
| İçerikler çevrimiçi açıldıktan sonra | 200 | 200 | 200 |
| Sürüm değişiminden sonra | 0 | 0 | 200 |

**Ekip kararı.** 3B laboratuvar incelemesinde kampüsün model olmadan başlayamadığı doğrulandı. Hata ekranı tekrar deneme ve 2B dönüş sunuyor. İlk kullanımda isteğe bağlı indirme beklenen davranış. Sorun, daha önce indirilen içeriklerin kaybı ve genel “Çevrimdışı hazır” göstergesinin bu ayrımı göstermemesi. Değişmeyen içerikleri dosya özetiyle koruyun. Kampüs ve sesler için hazırlama seçeneği ve ayrı durum gösterin.

**Kabul testi.** İlk kurulum, isteğe bağlı indirme, aynı içerikle güncelleme ve değişen dosyayla güncelleme senaryolarını sınayın. Değişmeyen dosyalar çevrimdışı açılmalı. Değişen dosya indirilememişse hazır durumu bunu yansıtmalı.

## D04 · Yeni sayfa eski kaynaklarla aynı önbelleğe giriyor

**Kanıt.** [Servis çalışanı](../sw.js#L263) satır 263–276 ve 284–307. [Sayfa kaynakları](../index.html#L38) satır 38–51 ve 1038–1039.

**Tekrar.** A sürümünü etkinleştirin. Sunucudan B sürümünü sunarken A çalışanının kontrolünde yeniden gezinme isteği gönderin. B kurulurken bir zorunlu dosya isteğini başarısız kılın. Sonra çevrimdışı aynı sayfayı yeniden açın.

**Sonuç.** Kaynaklara sürüm işaretleri veren Node sanal testinde ilk gezinmede HTML B, CSS A geldi. B kurulumu başarısız olduğunda çevrimdışı HTML B, CSS A, kaynak JavaScript A döndü. Gezinme yanıtı A’nın önbelleğine yazılırken diğer isteklerde sürüm sorgusu siliniyor. Belirli bir ekranın bozulması sürümler arasındaki değişikliklere bağlı.

**Düzeltme.** HTML, CSS ve JavaScript dosyalarını tutarlı bir sürüm halinde etkinleştirin. Yeni sürüm eksiksiz kurulana kadar etkin kabuğu değiştirmeyin.

**Kabul testi.** Başarısız yükseltmeden sonra üç dosya da A olmalı. Başarılı yükseltme ve yenilemeden sonra üçü de B olmalı. Çevrimdışı derin deney bağlantısı ayrıca açılmalı.

## D05 · CI yeni paket dosyalarının teslimini doğrulamıyor

**Kanıt.** [GitHub Actions iş akışı](../.github/workflows/tests.yml#L16) satır 16–20. [Derleme ayarları](../package.json) ve [Vercel ayarları](../vercel.json#L4).

**Tekrar.** Üretilmiş fakat Git tarafından izlenmeyen bir ESM parçasında aşağıdaki iki salt okunur komutu karşılaştırın.

```sh
git status --porcelain -- vendor/esm/ty100_pavilion_3d-QX4U3XRH.js
git diff --exit-code -- vendor/esm/ty100_pavilion_3d-QX4U3XRH.js
```

**Sonuç.** İlk komut `??` bildirdi, ikincisi 0 ile çıktı. Çalışma kopyasında sekiz yeni ESM dosyası bu durumda. Mevcut dosyalar eksiksiz. Bir parça teslimden eksik kalırsa CI derlemesi onu yeniden oluşturabiliyor, son kontrol ise onu görmüyor. Vercel yapılandırmasında ayrı bir derleme komutu yok. Bu, teslim sürecindeki bir açık. Canlı dağıtımda eksik dosya gözlemlenmedi.

**Düzeltme.** Temiz CI çalışma dizininde derleme sonrası izlenmeyen dosyalar dahil çıktı değişikliklerini kontrol edin. Dağıtıma girecek ESM girişinden tüm dinamik bağımlılıkların çözülebildiğini sınayın.

**Kabul testi.** Geçici bir kopyadaki teslim listesinden bir dinamik ESM parçasını çıkarın. CI başarısız olmalı. Eksiksiz ve aynı kaynaklardan yeniden üretilebilen teslim geçmeli.

## D06 · Tanıtımlarda deney sayısı tutarsız

**Kanıt.** [PWA açıklaması](../manifest.webmanifest#L4) 126 bildiriyor. [README](../README.md#L3), [Pardus kılavuzu](../packaging/pardus/README.pardus.txt#L4), [masaüstü kısayolu](../packaging/pardus/tymm-fizik-laboratuvari.desktop#L6) ve [paket betiği](../scripts/build_pardus.py#L71) satır 71 ve 349 ise 148 bildiriyor. [Fizik testi](../tests/verify_physics.mjs#L606) 174 bekliyor.

**Tekrar ve sonuç.** `src/sims/index.js` içindeki `ALL_SIMS` dizisinin uzunluğunu ve tekil kod sayısını karşılaştırdım. İkisi de 174. Sınıflara göre 9’da 40, 10’da 39, 11’de 55 ve 12’de 40 deney var.

**Düzeltme ve kabul testi.** Tanıtım sayılarını katalogdan üretin veya değişken sayıyı sabit metinlerden çıkarın. Katalog güncellendiğinde PWA açıklaması, dağıtım belgeleri, kısayol ve paket açıklamasının birlikte güncellendiğini doğrulayın.

## D07 · Pardus başlatıcı IPv6 için geçersiz paylaşım bağlantısı gösteriyor

**Kanıt.** [Pardus başlatıcı](../packaging/pardus/launcher.py#L302) satır 302–305, 333–345, 458–478.

**Tekrar ve sonuç.** Ağ sunucusu açmadan, bağlama işlevini 8080 döndüren bir test çiftiyle değiştirip başlatıcıya `--lan ::1 --no-open` verdim. Üretilen adres `http://::1:8080/` oldu. Adres denetimi IPv6 kabul ediyor, sunucu IPv4 üzerinden dinliyor ve bağlantı IPv6 köşeli parantezlerini içermiyor.

**Düzeltme ve kabul testi.** IPv4 ile sınırlı kullanımda geçersiz veya paylaşım için uygun olmayan adresleri anlaşılır hatayla reddedin. IPv6 desteklenecekse sunucu ve bağlantı biçimini birlikte düzenleyin. IPv4, IPv6 ve döngü adreslerini ayrı sınayın. Başarı bildirilen bağlantı aynı ağdaki ikinci cihazdan açılmalı.

## Doğrulanmış diğer kontroller ve sınırlar

- `node scripts/sync_version.mjs --check` ve `node tests/verify_deployment.mjs` geçti. Kaynak kodu diske yazmadan aynı esbuild ayarlarıyla yeniden derledim. IIFE dosyası ile 13 ESM dosyası çalışma kopyasındaki karşılıklarıyla bayt düzeyinde eşleşti.
- Müzenin 50 bilim insanı için portreler ve her iki ses dosyası mevcut. Dosya varlığı, içeriğin bilimsel doğruluğu veya fiziksel ses çıkışı hakkında sonuç vermiyor.
- Pardus paketleme betiği 646 uygulama dosyası topladı. Yerel `dist/pardus` dizininde en yeni hazır arşiv 9.46.32 idi. Kaynak 9.46.39. Paketler yeniden oluşturulmadı, Pardus cihazına kurulmadı ve canlı Vercel dağıtımı sınanmadı.
