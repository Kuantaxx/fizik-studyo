TYMM Fizik Laboratuvarı — Pardus ve ETAP Çevrimdışı Kurulum Kılavuzu
====================================================================

Uygulama tüm simülasyonları, yazı tiplerini, 3B modelleri ve
mevcut Türkçe ses kayıtlarını yerel olarak içerir. Hazır kaydı bulunmayan
deneylerde çevrimdışı anlatım için cihazda Türkçe sistem sesi gerekir.

Uyumlu Sistemler
----------------
- Pardus ETAP 19 / ETAP 23 (Etkileşimli Tahta)
- Pardus 21 / Pardus 23 (XFCE / GNOME)
- Debian / Ubuntu tabanlı diğer Linux dağıtımları

Gereksinimler: python3 (Pardus'ta yerleşik) ve Chromium veya Firefox ESR.


1. Yönetici Yetkili Kurulum (.deb paketi)
-----------------------------------------
Okul bilişim rehber öğretmenleri için önerilir.

Grafik arayüzle:
  tymm-fizik-laboratuvari_<sürüm>_all.deb dosyasına çift tıklayıp
  "Pardus Paket Kurucu" ile kurun.

Uçbirimle (Terminal):
  sudo apt install ./tymm-fizik-laboratuvari_<sürüm>_all.deb

Kurulum sonrası:
  Uygulama Menüsü → Eğitim → TYMM Fizik Laboratuvarı
  Kısayola sağ tıklayarak "Tam Ekran (Akıllı Tahta)",
  "Sınıf Ağıyla Paylaş (LAN)" veya "Uyumlu 3B Kipi (Yazılımsal WebGL)"
  seçeneklerini kullanabilirsiniz.

Kaldırmak için:
  sudo apt remove tymm-fizik-laboratuvari


2. Yönetici Şifresi Olmadan USB / Taşınabilir Kullanım (.tar.gz)
----------------------------------------------------------------
etapadmin / sudo yetkisi olmayan öğretmenler doğrudan kullanabilir.

1) Arşivi USB belleğe veya Masaüstüne çıkarın:
     tar -xzf tymm-fizik-laboratuvari-<sürüm>-pardus-portable.tar.gz
2) Klasör içindeki Fizik-Studyo-Pardus.sh dosyasına çift tıklayın
   (ilk açılışta çalıştırma izni sorulursa "Çalıştır" deyin).
3) İsteğe bağlı olarak Masaustune-Kisayol-Ekle.sh dosyasını çalıştırıp
   mevcut kullanıcı için Masaüstü ve Eğitim menüsü kısayolu ekleyin.


3. Yararlı Başlatma Seçenekleri
-------------------------------
  tymm-fizik-laboratuvari --fullscreen       Tam ekran akıllı tahta kipi
  tymm-fizik-laboratuvari --kiosk            Kilitli kiosk kipi
  tymm-fizik-laboratuvari --windowed         Standart pencere kipi
  tymm-fizik-laboratuvari --software-webgl   Eski ETAP sürücülerinde 3B uyumluluk
  tymm-fizik-laboratuvari --lan              Aynı ağdaki öğrenci cihazlarıyla paylaş
  tymm-fizik-laboratuvari --port 8085        Belirli yerel bağlantı noktası seç
  tymm-fizik-laboratuvari --no-open          Yalnız yerel sunucuyu başlat

Taşınabilir sürümde aynı seçenekler ./Fizik-Studyo-Pardus.sh ile kullanılabilir.
LAN paylaşımında okul güvenlik duvarı varsa ilgili TCP portuna (varsayılan 8080)
izin verilmesi gerekir.
