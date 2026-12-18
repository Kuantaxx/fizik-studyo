TYMM Sanal Fizik Laboratuarı — Pardus ETAP 19 / ETAP 23 Kurulum Kılavuzu
===================================================================

Bu paket MEB FATİH etkileşimli tahtalarında çalışan Pardus ETAP 19
(Debian 10 · Python 3.7 · XFCE) ve Pardus ETAP 23 (Debian 12 · Linux 6.1)
sistemleri için özel olarak uyarlanmıştır. 184 deney, yazı tipleri,
3B PBR modeller (WebP GLB) ve Türkçe ses kayıtları tamamen çevrimdışıdır.

Otomatik Donanım Profili (FATİH Faz 1 / Faz 2 / Faz 3)
------------------------------------------------------
Başlatıcı açılışta tahta donanımını (RAM, işlemci, tümleşik Intel GPU)
otomatik algılar ve uygun 3B kalite ile dokunmatik tahta kipini açar:

- FATİH Faz 1 (Vestel · i3-2330M · 4 GB RAM · Intel HD 3000 · 1080p):
  "Tahta" kalite profili (DPR 1.0, gölgeler ve PostFX kapalı, düşük bellek).
  2 noktalı kızılötesi dokunmatik için genişletilmiş 44+ px buton ve sürgüler.
- FATİH Faz 2 (Vestel · i3-4000M / i5 · 8 GB RAM · Intel HD 4600 · 1080p):
  "Dengeli" kalite profili (DPR 1.15, optimize gölgeler, akıcı 2B/3B).
- FATİH Faz 3 / 3+ (Arçelik / Aidata · i5/i7 OPS · 16 GB RAM · 4K UHD):
  4K panelde okunaklı büyük sınıf tipografisi ve GPU dostu DPR sınırı;
  ETAP 23 Wayland çoklu dokunma ve Firefox ESR / Chromium tam uyumu.

ETAP Arayüz Uyumu:
- Varsayılan Firefox ESR veya Chromium izole profille açılır; ilk açılış
  uyarıları kapatılır, sesli anlatım otomatik çalmaya hazırdır.
- Yatay parmak sürüklemelerinde tarayıcının geri/ileri gitmesi engellenir.
- Varsayılan ETAP açılışında pencere tam kaplanır ancak ETAP Kalem ve
  Sanal Klavye paneline erişim kilitlenmez.


1. Yönetici Yetkili Kurulum (.deb paketi — BTR Öğretmenleri İçin)
-----------------------------------------------------------------
Grafik arayüzle:
  tymm-fizik-laboratuvari_<sürüm>_all.deb dosyasına çift tıklayıp
  "Pardus Paket Kurucu" ile kurun.

Uçbirimle (Terminal):
  sudo apt install ./tymm-fizik-laboratuvari_<sürüm>_all.deb

Kurulum sonrası:
  - Tüm mevcut kullanıcıların Masaüstüne (/home/*/Masaüstü) ve gelecekte
    QR/EBA ile açılacak yeni oturumlar için /etc/skel/Masaüstü klasörüne
    güvenilir kısayol otomatik eklenir.
  - Ayrıca Uygulama Menüsü → Eğitim → TYMM Sanal Fizik Laboratuarı altından
    erişilebilir. Kısayola sağ tıklayarak "Faz 1 / Hafif Donanım Kipi",
    "Sınıf Ağıyla Paylaş (LAN)" veya "Uyumlu 3B Kipi" seçilebilir.

Kaldırmak için:
  sudo apt remove tymm-fizik-laboratuvari


2. Yönetici Şifresi Olmadan USB / Taşınabilir Kullanım (.tar.gz)
----------------------------------------------------------------
etapadmin / sudo yetkisi olmayan öğretmenler doğrudan kullanabilir.

1) Arşivi USB belleğe veya Masaüstüne çıkarın:
     tar -xzf tymm-fizik-laboratuvari-<sürüm>-pardus-portable.tar.gz
2) Klasör içindeki Fizik-Studyo-Pardus.sh dosyasına çift tıklayın.
3) İsteğe bağlı olarak Masaustune-Kisayol-Ekle.sh dosyasını çalıştırıp
   mevcut kullanıcı için Masaüstü ve Eğitim menüsü kısayolu ekleyin.


3. Başlatma Seçenekleri
-----------------------
  tymm-fizik-laboratuvari --etap             Pardus ETAP akıllı tahta kipi
  tymm-fizik-laboratuvari --faz1             FATİH Faz 1 (4 GB RAM) hafif kip
  tymm-fizik-laboratuvari --board-tier faz2  Donanım profilini elle seç (faz1/faz2/faz3)
  tymm-fizik-laboratuvari --fullscreen       Tam ekran kipi
  tymm-fizik-laboratuvari --kiosk            Kilitli kiosk kipi
  tymm-fizik-laboratuvari --software-webgl   Eski GPU sürücülerinde yazılımsal WebGL
  tymm-fizik-laboratuvari --lan              Aynı ağdaki öğrenci cihazlarıyla paylaş
  tymm-fizik-laboratuvari --port 8085        Belirli yerel bağlantı noktası seç
  tymm-fizik-laboratuvari --no-open          Yalnız yerel sunucuyu başlat

Taşınabilir sürümde aynı seçenekler ./Fizik-Studyo-Pardus.sh ile kullanılabilir.
LAN paylaşımında okul güvenlik duvarı varsa ilgili TCP portuna (varsayılan 8080)
izin verilmesi gerekir.
