# 02 — Atölye Tezgâhı

**Yön:** Türk makerspace / Deneyap atölyesi. Güvenlik sarısı üstüne lacivert mürekkep, pegboard duvarı,
boyayla yazılmış dev "193", maskeleme bandı etiketleri. Ferah, enerjik, "hemen başla" diyen bir giriş.

## Dosyalar
- `index.html` — tek dosya (CSS + HTML + JS gömülü). Yalnızca `../_shared/fonts.css`, `catalog.js`, `engine.js` ve yerel fontları kullanır.
- Ortak motor: `../_shared/engine.js` (`window.FizikEngine`) — arama, filtre, ders planı, derin bağlantı.

## Öğrenciye / öğretmene değeri
- **Öğrenci:** "FİZİĞE ELLEMEK GEREK." başlığı, alet duvarı, "Günün deneyi" bileti ve tek dokunuşla gerçek deneye geçiş.
- **Öğretmen:** İş emri fişi kod + sınıf + ünite + düzey + beceri kodu + tam kazanımı tek yerde gösterir;
  "Öğretmen tezgâhı" 40 dakikalık Tahmin et → Kur → Ölç → Tartış akışını ve üç hazır sepeti (9/10/11) sunar.

## Bölümler
1. Üst bilgi şeridi + yapışkan başlık (mobil menü, sepet sayacı)
2. Hero: dev başlık, pegboard "193" duvarı, günün deneyi, gerçek sayılar (193 / 9 / 4 / 2B + 3B)
3. **Düzeneğini seç** — 3 adımlı iş emri tezgâhı (Sınıf → Ünite → Deney) + canlı iş emri fişi
4. **Deney rafı** — arama (`/` kısayolu), sınıf sekmeleri, 9 ünite çipi, düzey çipleri, sonuç kartları, "Daha fazla göster", boş durum
5. **Öğretmen tezgâhı** — 4 adımlı ders akışı + hazır ders sepetleri
6. **Keşif kapıları** — `FizikEngine.spaces` (5 gerçek mekân)
7. Footer + **Atölye Sepeti** çekmecesi (odak tuzağı, Escape, paylaşım bağlantısı, panoya kopyalama)

## Erişilebilirlik
- Tek `h1`, `main`/`header`/`footer`/`nav` bölümleri, `aria-pressed` filtre düğmeleri, `aria-live` sonuç sayacı ve iş emri fişi.
- Görünür `:focus-visible` (açık zeminde kırmızı, koyu zeminde sarı), dokunma hedefleri ≥ 44 px.
- Sepet çekmecesi: `role="dialog" aria-modal="true"`, açılışta odağı kapat düğmesine taşır, Tab döngüsü, Escape ile kapanır ve tetikleyiciye döner.
- `prefers-reduced-motion: reduce` → tüm geçişler kapatılır.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920 px: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Arama, sınıf + ünite + düzey filtreleri, temizleme, "Daha fazla göster" ve boş durum test edildi.
- İş emri tezgâhı: sınıf/ünite/deney seçimi fişi ve "Sepete ekle" durumunu günceller.
- Sepet: ekle/çıkar/boşalt, `localStorage` kalıcılığı, `?plan=` paylaşım bağlantısı.

## Bilinen sınırlar
- Gerçek kullanıcı testi yapılmadı; kontrast oranları tasarım değerlerine göre seçildi.
- Dil yalnızca Türkçe.
- "Keşif kapıları"ndaki 5 mekândan yalnızca kampüsün doğrudan `?gorunum=kampus` bağlantısı vardır; diğerleri gerçek uygulamanın katalog girişine gider (uygulama içinden mekânlar açılır).
