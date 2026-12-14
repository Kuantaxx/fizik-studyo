# Fizik Stüdyo

Fizik Stüdyo, Türkiye Yüzyılı Maarif Modeli (TYMM) 9–12. sınıf fizik programına yönelik 174 etkileşimli deney sunar. Deney kataloğundan 2B ve 3B düzeneklere, serbest laboratuvara, fizik şehrine ve Bilim Tarihi Müzesi'ne ulaşabilirsiniz.

## Uygulamayı açma

- **Dosyadan** · [index.html](index.html) dosyasına çift tıklayın. Bu kullanım yerel [tarayıcı paketini](vendor/app-bundle.js) ve Three.js dosyasını yükler.
- **Mac'te yerel sunucu** · [Fizik-Stüdyo.command](Fizik-Stüdyo.command) dosyasına çift tıklayın. Terminalde açmak için `./Fizik-Stüdyo.command` komutunu kullanın.
- **Yerel ağ** · Aynı ağdaki bir telefondan erişmek için Mac'te `./Fizik-Stüdyo.command --lan --no-open` çalıştırıp terminalde yazan adresi açın.
- **Geliştirme sunucusu** · Proje kökünde `python3 -m http.server 8080` çalıştırıp [yerel adresi](http://127.0.0.1:8080/) açın.

Tarayıcı HTTPS veya localhost üzerinden ilk çevrimiçi yüklemeyi tamamlayınca uygulama kabuğu ve deneyler çevrimdışı önbelleğe alınır. Deney ekranındaki menüden kampüs varlıklarını ve mevcut ses kayıtlarını ayrıca indirebilirsiniz. İndirme sayacı her grubun çevrimdışı durumunu gösterir. İndirmediğiniz içerikler ilk kullanımda alınır. Hazır MP3 bulunmayan deneylerde Türkçe anlatım, yapılandırılmış ses hizmetine veya tarayıcının Türkçe ses desteğine bağlıdır. Kamera, bazı cihaz sensörleri ve WebXR için tarayıcının güvenli bağlantı ve donanım koşulları geçerlidir. Sınıf yoklamasında aynı tarayıcı profilindeki sekmeler eşzamanlanır.

## Geliştirme ve doğrulama

```bash
npm ci
npm run build
npm test
node tests/verify_deployment.mjs
```

`src/` altında değişiklik yaptığınızda `npm run build` komutuyla sürüm senkronizasyonunu ve `vendor/app-bundle.js` ile `vendor/esm/app.js` paketlerini güncelleyin. HTTP üzerinden uygulama önce ESM paketini yükler. Paket yüklenemezse kaynak modüllerini kullanır.

Tarayıcı testleri için Mac'te `./Fizik-Stüdyo.command --no-open` ile sunucuyu başlatın ve ayrı bir terminalde `npm run test:browser` çalıştırın. Testler Chrome ve varsayılan olarak `http://127.0.0.1:8080/` adresini kullanır. Gerekirse `CHROME_BIN` ve `SIM_TEST_URL` değişkenlerini ayarlayın.

Vercel dağıtımı statik HTML, CSS ve JavaScript kullanır. Dağıtım ayarları [vercel.json](vercel.json) dosyasındadır.

Çevrimdışı önbelleğe giren bir dosya değiştiğinde [package.json](package.json) sürümünü artırıp `npm run build` çalıştırın. Derleme, önbellek ve ders paketi sürümlerini eşitler. Yeni servis çalışanı gerekli dosyaları indirdikten sonra etkinleşir.

## Proje yapısı

| Konum | İçerik |
| --- | --- |
| [index.html](index.html) | Uygulama giriş noktası |
| [src/core](src/core) | Deney ekranı, veri görselleştirme, serbest laboratuvar, sesli anlatım ve 3B sahneler |
| [src/sims](src/sims) | Sınıfa göre fizik modelleri, kontrol tanımları ve ölçümler |
| [css](css) | Katalog, deney ekranı ve 3B sahne arayüzleri |
| [assets](assets) | Yerel dokular, simgeler ve ses kayıtları |
| [vendor](vendor) | Yerel tarayıcı paketi, kütüphaneler ve yazı tipleri |
| [scripts](scripts) | Ses üretim betikleri ve isteğe bağlı yerel seslendirme sunucusu |
| [tests](tests) | Sayısal doğrulama, katalog ve tarayıcı testleri |

Sesli rehberin güncel metinlerini `node scripts/narration_manifest.mjs` ile ağ bağlantısı olmadan inceleyebilirsiniz. İsteğe bağlı `scripts/generate_tr_audio.py` betiği çalıştırıldığında metinleri harici ses hizmetine gönderir. MP3 ekledikten sonra `npm run build` ile kayıt listesini ve çevrimdışı dosya özetlerini yenileyin.

Yeni bir deney eklerken ilgili sınıf dizininde simülasyonu tanımlayın, sınıfın `index.js` dosyası üzerinden kayda ekleyin ve katalog ile fizik testlerini çalıştırın.

Bkz. [Kaynaklar ve lisanslar](CREDITS.md).
