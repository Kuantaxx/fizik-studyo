# TYMM Sanal Fizik Laboratuarı

TYMM Sanal Fizik Laboratuarı, Türkiye Yüzyılı Maarif Modeli (TYMM) 9–12. sınıf fizik programına yönelik 184 etkileşimli deney sunar. Deney kataloğundan 2B ve 3B düzeneklere, serbest laboratuvara, fizik şehrine ve Bilim Tarihi Müzesi'ne ulaşabilirsiniz.

## Tanıtım ve kullanım kılavuzları

[İki dakikalık tanıtım](docs/tanitim/Video/TYMM-Sanal-Fizik-Laboratuari-Tanitim.mp4), 10. sınıf **Basit Devre ve Su Tesisatı** deneyiyle başlıyor. Öğrenciler önce akımı nasıl azaltabileceklerini tahmin ediyor. Ardından iki ölçümü grafikte karşılaştırıp devre günlüğüne kaydediyorlar.

| Başlangıç | Bölüm |
| --- | --- |
| 00∶00 | FİZ.10.3.1 deneyi ve canlı grafik |
| 00∶48 | Ders Sunumu ve sınıfın tahminleri |
| 00∶55 | Simülasyon Modu ve 3B görünüm |
| 01∶05 | Görev Modu, bağlantılı istasyonlar ve portfolyo |
| 01∶22 | Deneyap Atölyesi ve devre kurma |
| 01∶31 | Deney yönergesi, Ekin ve çevrimdışı sesler |
| 01∶41 | Fizik Şehri ve Bilim Tarihi Müzesi |
| 01∶49 | Öğrencinin yeni denemesi |

- [Dikey video](docs/tanitim/Video/TYMM-Sanal-Fizik-Laboratuari-Reels.mp4) ve [resimli sahne akışı](docs/tanitim/Video/Tanitim-Akisi.pdf)
- [51 saniyelik kısa tanıtım](docs/tanitim/Video/Kisa-Surum/TYMM-Sanal-Fizik-Laboratuari-Tanitim.mp4) ve [kısa Reels](docs/tanitim/Video/Kisa-Surum/TYMM-Sanal-Fizik-Laboratuari-Reels.mp4)
- [Öğretmen kılavuzu ve ders planı](docs/tanitim/Kilavuzlar/Ogretmen-Kullanim-Kilavuzu.pdf)
- [Öğrenci kılavuzu ve çalışma sayfası](docs/tanitim/Kilavuzlar/Ogrenci-Kullanim-Kilavuzu.pdf)
- [Instagram görselleri](docs/tanitim/Instagram/)

## Uygulamayı açma

- **Dosyadan** · [index.html](index.html) dosyasına çift tıklayın. Bu kullanım yerel [tarayıcı paketini](vendor/app-bundle.js) ve Three.js dosyasını yükler.
- **Mac'te yerel sunucu** · [Fizik-Stüdyo.command](Fizik-Stüdyo.command) dosyasına çift tıklayın. Terminalde açmak için `./Fizik-Stüdyo.command` komutunu kullanın.
- **Yerel ağ** · Aynı ağdaki bir telefondan erişmek için Mac'te `./Fizik-Stüdyo.command --lan --no-open` çalıştırıp terminalde yazan adresi açın.
- **Geliştirme sunucusu** · Proje kökünde `python3 -m http.server 8080` çalıştırıp [yerel adresi](http://127.0.0.1:8080/) açın.

HTTPS veya localhost üzerinden ilk çevrimiçi açılış tamamlanınca deneyler ve Ekin’in dokuz ana sayfa anlatımı çevrimdışı kullanıma hazır olur. Ekin yalnızca **Ekin’den dinle** seçildiğinde konuşur.

184 deneyin Ekin ve Ahmet sesleriyle kaydedilmiş anlatımlarını internetsiz kullanmak için bir deney açın. **Araçlar → Sesler · indir** düğmesine basın ve sayacın **hazır** durumuna gelmesini bekleyin. Paketi indirmeden dinlediğiniz kayıtlar da tarayıcıda saklanır. Yerel proje klasöründen `index.html` açıldığında kayıtlar doğrudan diskten okunur. Canlı ölçümlerin seslendirilmesi için cihazın Türkçe sesi veya bir ses hizmeti gerekir.

Kamera, bazı cihaz sensörleri ve WebXR için tarayıcının güvenli bağlantı ve donanım koşulları geçerlidir. Sınıf yoklamasında aynı tarayıcı profilindeki sekmeler eşzamanlanır.

## Geliştirme ve doğrulama

```bash
npm ci
npm run build
npm test
node tests/verify_deployment.mjs
```

`src/` altında değişiklik yaptığınızda `npm run build` komutuyla sürüm senkronizasyonunu ve `vendor/app-bundle.js` ile `vendor/esm/app.js` paketlerini güncelleyin. HTTP üzerinden uygulama önce ESM paketini yükler. Paket yüklenemezse kaynak modüllerini kullanır.

Tarayıcı testleri için Mac'te `./Fizik-Stüdyo.command --no-open` ile sunucuyu başlatın ve ayrı bir terminalde `npm run test:browser` çalıştırın. Testler Chrome ve varsayılan olarak `http://127.0.0.1:8080/` adresini kullanır. Gerekirse `CHROME_BIN` ve `SIM_TEST_URL` değişkenlerini ayarlayın.

Aynı sunucuda `npm run test:scenes` komutu katalogdaki 2B ve 3B sahneleri yatay ve dikey boyutlarda sınar. Tarayıcı testlerini sırayla çalıştırın. 184 deneyin tamamında 2B ve 3B görünümler kullanılabilir. [9.46.104 denetim raporu](docs/deney-denetimi-9.46.104.md) yeni 14 düzeneğin sonuçlarını ve [3B görüntülerini](docs/studyo-3b-9.46.104.jpg) içerir. [Önceki denetim](docs/deney-denetimi-9.46.103.md) de arşivde yer alır.

Vercel dağıtımı statik HTML, CSS ve JavaScript kullanır. Dağıtım ayarları [vercel.json](vercel.json) dosyasındadır.

Çevrimdışı önbelleğe giren bir dosya değiştiğinde [package.json](package.json) sürümünü artırıp `npm run build` çalıştırın. Derleme, önbellek ve ders paketi sürümlerini eşitler. Çevrimdışı kaynak listesini uygulamanın bağımlılıklarından üretir. Yeni servis çalışanı gerekli dosyaları indirdikten sonra etkinleşir.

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

Sesli rehberin metinlerini ağ bağlantısı olmadan incelemek için `node scripts/narration_manifest.mjs` çalıştırın. Ekin’in metinlerini görmek için `--ekin` ekleyin.

Kayıtları yenilemek için Python ortamında `edge-tts`, Ekin’in duraklamalarını düzenlemek için de FFmpeg veya `imageio-ffmpeg` gerekir. Aşağıdaki üretim komutları, güncellenmesi gereken metinleri harici ses hizmetine gönderir. Son derleme metni ve dosya özetini kontrol eder. Eski metne ait kayıtlar oynatılmaz.

```sh
python3 scripts/generate_tr_audio.py --ekin
python3 scripts/align_ekin.py
python3 scripts/generate_tr_audio.py
python3 scripts/generate_tr_audio.py --voice tr-TR-AhmetNeural
npm run build
```

Ana sayfa kayıtları değiştiğinde `align_ekin.py` Türkçe metni son MP3 ile eşleştirir. Bu adım için Python 3.12 ortamında `python3 -m pip install torch==2.8.0 transformers==4.57.6 imageio-ffmpeg` kullanabilirsiniz. Betik ilk çalıştırmada [Türkçe konuşma modelini](https://huggingface.co/cahya/wav2vec2-base-turkish-cv8) indirir ve kayıtları yerel olarak işler. `--force` tüm zamanlamaları yeniler. Uygulama yalnızca `manifest.json` içindeki 20 ms aralıklı işaretleri kullanır. Normal derleme ve çevrimdışı oynatma için model gerekmez.

Yeni bir deney eklerken ilgili sınıf dizininde simülasyonu tanımlayın, sınıfın `index.js` dosyası üzerinden kayda ekleyin ve katalog ile fizik testlerini çalıştırın.

Bkz. [Kaynaklar ve lisanslar](CREDITS.md).
