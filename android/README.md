# Fizik Stüdyo — Android Uygulaması (Çevrimdışı)

Simülasyonlar ve Deneyap Atölyesi yerel WebView içinde çalışır. Kamera yalnızca kullanıcı izin verirse açılır. Video ve JSON içe aktarma Android belge seçicisini kullanır.

Git deposundan derliyorsanız proje kökünde önce `npm ci`, ardından `npm run build` ve `npm run build:android` çalıştırın. Son komut Android kaynaklarını ve web içeriğini yeniden üretir. Kalıcı şablon düzenlemelerini `scripts/build_android.py` içinde yapın. Hazır Android proje ZIP dosyası web içeriğini zaten içerir.

## APK Derleme Seçenekleri
1. **Android Studio (Önerilen):** `android/` klasörünü Android Studio ile açın ve **Build > Build Bundle(s) / APK(s) > Build APK(s)** seçin.
2. **Komut Satırı (Gradle kuruluysa):**
   ```bash
   cd android
   gradle assembleDebug
   # APK: app/build/outputs/apk/debug/app-debug.apk
   ```
3. **GitHub Actions (Otomatik):** Bir `v*` etiketi gönderdiğinizde veya elle başlattığınızda `.github/workflows/build-apps.yml` iş akışı Android debug APK, Pardus `.deb` ve Windows `.zip` paketlerini otomatik derler.
