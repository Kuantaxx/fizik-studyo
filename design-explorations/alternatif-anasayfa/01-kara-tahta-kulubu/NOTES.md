# 01 — Kara Tahta Kulübü

**Tek dosya:** `index.html` (CSS + JS gömülü, `../_shared/fonts.css`, `catalog.js`, `engine.js` dışında bağımlılık yok).
**Önizleme:** `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/01-kara-tahta-kulubu/`

## Konsept özeti
Ders zilinden sonra kalan bir fizik kulübünün kara tahtası + risograf kulüp posteri.
Koyu yeşilimsi tahta (`#10231D` / `#0D1E19`), sıcak tebeşir beyazı (`#F3EEDF`), tebeşir sarısı (`#F2D25C`),
toz pembe (`#F29A8F`), soluk teal (`#8FD3D0`). Parlama, neon, blur yok; sabit ve düşük opaklıkta
`feTurbulence` grain + tüm tebeşir çizimlerinde `#chalkRough` (displacement) filtresi ile mat, elle çizilmiş his.

- **Tipografi:** Anton (başlıklar, sıkı satır aralığı, büyük harf) · Outfit (gövde) · Caveat (el yazısı notlar) · JetBrains Mono (kod, etiket, sayaç).
- **İmza başlık:** “TAHTAYA SIĞMAYAN FİZİK.” — pembemsi tebeşir alt çizgisiyle.
- **Tebeşir çizimleri (özgün inline SVG):** sarkaç, prizma + renk ayrışması, dalga (λ), devre (direnç + ampul + üreteç).
- **Sıralama:** üst şerit → hero (askılar + günün deneyi bileti + çizim şeridi) → Dolap → Bu dönem tahtada → Öğretmen kürsüsü → Kulüp odası / Keşif → footer. Düz kart ızgarası yok; defter satırları, sınıf sütunları, liste ve akış kullanıldı.

## Öğrenci / öğretmen değeri
- **Öğrenci sırası:** her deneyde kod, büyük başlık, tek cümlelik kısa kazanım (132 karaktere kısaltılır), sınıf / tema / düzey / “2B + 3B” etiketi, “Deneyi aç”, “Derse ekle”.
- **Öğretmen kürsüsü:** aynı satırlarda beceri kodu (örn. FBAB11), düzey, tam kazanım metni (sarı sol şeritli kutu) öne çıkar; “Derse ekle” sarı birincil butona döner; “Öğretmen kürsüsü” bölümü sarı çerçeve + zeminle belirginleşir ve “Kürsüdesiniz” bayrağı görünür.
- **Bu dönem tahtada:** her sınıf için gerçek tema dağılımı (çubuklu) + `FizikEngine.pickCount` ile deterministik 2 editör seçkisi; 11. sınıf (63) “en kalabalık sınıf” notuyla işaretli.
- **Öğretmen kürsüsü:** 40 dk akış (Tahmin et 5 → Kur 10 → Ölç 15 → Tartış 10) + akışa uygun 4 gerçek deney (FİZ.11.1.2, FİZ.10.4.1, FİZ.9.3.2, FİZ.12.2.5) ve “Dördünü de ekle”.
- **Ders Planım:** sağdan açılan, çizgili kâğıt dokulu “öğretmen not defteri” çekmecesi; çıkar, temizle, “Ders planını aç” (`shareUrl()`), “Bağlantıyı kopyala” (panoya yazılamazsa bağlantı seçili inputta görünür).

## İmza etkileşimler
1. **Öğrenci sırası / Öğretmen kürsüsü** segmenti (`aria-pressed`, tercih `localStorage: fizik_kara_tahta_mod_v1`).
2. Hero’daki **sınıf askıları** (9/10/11/12) tıklanınca o sınıfı süzer ve Dolap’a kaydırır.
3. Tebeşirle yazılmış **arama** (alt çizgili dev input, `/` ve `⌘K` kısayolu, `mark` vurgusu başlık/kod/kazanımda).
4. Plan sayacı artınca küçük “bump” mikro animasyonu; `fizik:plan` olayına abone.

## Erişilebilirlik notları
- `<html lang="tr">`, tek `<main>`, tek `h1`, `<header>`, `<footer>`, `<nav aria-label="Ana menü">`, bölümler `aria-labelledby`.
- `:focus-visible` 3px teal; skip-link; çekmece `role="dialog" aria-modal="true"`, açılınca odak kapatma düğmesine girer, Tab döngüsü içeride kalır, Escape/scrim kapatır ve odak tetikleyiciye döner; arka plan kaydırması kilitlenir.
- Mobil menü `aria-expanded` + Escape + dış tıklama + bağlantıya tıklayınca kapanır, odak menü düğmesine döner.
- Kontrast (hesaplandı): tebeşir/tahta 14.1:1, sarı/tahta 11.1:1, pembe/tahta 7.6:1, teal/tahta 9.7:1, soluk metin (`#B7C4B9`/tahta) 9.1:1; koyu metin sarı üzerinde 11.1:1, teal 9.7:1, pembe 7.6:1. Dekoratif `.hand` metinler `aria-hidden`.
- Dokunma hedefleri: 390 px’te tüm görünür `a/button/input` ölçüldü, tamamı ≥ 44×44 px.
- `prefers-reduced-motion: reduce` → tüm `transition`/`animation` kapatılır, `scroll-behavior: auto`, çekmece anında kapanır, kaydırma anlık.
- İkonlar tek renkli özgün SVG (`<symbol>` + `<use>`), emoji yok.

## Test sonuçları (Playwright, `channel:'chrome'`, 54/54 PASS)
Ölçüm betiği: `…/T/opencode/qa/01-kara-tahta-kulubu/qa.cjs`.
- Fontlar yüklendi (Anton, Outfit, Caveat, JetBrains Mono); konsol/page hatası 0; başarısız istek 0; 4xx/5xx 0; harici istek yok.
- Yatay kaydırma yok: 360 / 390 / 768 / 820 / 1024 / 1280 / 1440 / 1920 (`scrollWidth === innerWidth`).
- İlk yükleme: 14 satır + “Daha fazla göster +179”; butona basarak 193’e kadar tümü yüklenir, buton kaybolur; `[hidden]` öğeler gerçekten gizli.
- Arama: `optik` 16, `isik` 15 (aksan bağımsız), `FİZ.10.3.1` 1, `zzzzqqq` 0 → boş durum + iki kurtarma düğmesi çalışıyor.
- Birleşik filtre (10. sınıf + Elektrik + Temel) = 10 sonuç; “Filtreleri temizle” 193’e döndürüyor.
- “Deneyi aç” → `../../index.html?sim=…`; günün deneyi CTA’sı `FizikEngine.daily()` (bugün `FİZ.11.3.8`).
- Mod: öğrenci (0 tam kazanım, 0 beceri kodu) ↔ öğretmen (tam kazanım + beceri kodu + sarı “Derse ekle” + sarı kürsü çerçevesi), `aria-pressed` ve `localStorage` doğru; yeniden yüklemede korunuyor.
- Plan: ekle → rozet 1; akıştan ekle → 2; reload sonrası 2 ve rozet 2; çekmece açılışta odak `#planClose`, odak tuzağı 8 Tab + 2 Shift+Tab içeride; paylaşım bağlantısı `../../index.html?plan=FİZ.9.1.1,FİZ.11.1.2`; panoya yazma reddedilince seçilebilir input görünür; çıkarma, temizleme, boş durum, “Dolaba git”; Escape kapatır, odak `#planBtn`’e döner.
- Klavye: `/` aramaya odaklar, yazarken tekrar tetiklenmez; input içinde Escape aramayı temizler; `⌘K` da bağlı.
- Mobil (820/390): menü aç/kapa (Escape + bağlantı tıklaması), çekmece 390 px’e sığar; `overflow-x: clip` sadece taşan kapalı çekmece kaydırmasını engeller (içerik taşması yok).
- `prefers-reduced-motion: reduce`: transition 0s, animasyon yok, `scroll-behavior: auto`.
- Sayfa yükleme (1440, yerel): DOMContentLoaded ~44 ms, load ~54 ms.

## İnceleme turları (ekran görüntülerinden bulunanlar ve düzeltmeler)
1. **Tur 1:** `[hidden]` öğelerin (arama temizle, boş durum, çekmece) `display:flex/grid` sınıfları yüzünden gizlenmediği görüldü → global `[hidden]{display:none!important}`. `content-visibility` tam sayfa görüntülerinde boş bölüm ürettiği için kaldırıldı. Çekmecede ilk odak rAF yarışında kaçıyordu → odak rAF içinde + ikinci deneme.
2. **Tur 2:** Hero başlık satırları üst üste biniyordu → satır yüksekliği 0.9; mobilde başlık `21vw` ile tek sütun gücüne getirildi. Günün deneyi biletinde kazanım 2 satıra kırpılıyordu → tam metin (3 satır, `text-wrap: pretty`). Ders planı çekmecesi ilk denemede açıkken 486 px’lik geçiş taşması göründü → `overflow-x: clip` ile giderildi.
3. **Tur 3:** 1440’ta deney satırları tek sütunda çok uzundu → `≥1280px` iki sütunlu defter düzeni. Keşif başlığındaki gereksiz satır kırılması `max-width:22ch`. Mobilde “Derse ekle” butonları 44 px’in altına düşüyordu → mobilde tam genişlik + 46 px; filtre çipleri biraz sıkıştırıldı.

## Bilinen sınırlar / riskler
- “Günün deneyi” ve seçkiler `FizikEngine.daily()` / `pickCount()` deterministik fonksiyonlarına bağlı; gün değişince bilet ve seçkiler değişir (tasarım gereği).
- `clip`/`color-mix()` modern tarayıcı gerektirir (Chrome 111+, Safari 16.2+, Firefox 113+); daha eski tarayıcıda yalnızca köşe rengi tonu ve geçiş taşması koruması devre dışı kalır, işlev etkilenmez.
- `overflow-x: clip` yalnızca kapalı çekmecenin `translateX(102%)` taşmasını gizlemek için; herhangi bir içerik taşmasını gizlediği doğrulandı (iç genişlikler 360–1920’de ölçüldü, taşma yok).
- `backdrop-filter`/blur bilinçli olarak kullanılmadı (mat tahta hissi + performans); çekmece arkasındaki karartma düz yarı saydam katman.
- Kopyalama başarısızlığı yalnızca klipboard API’si reddedilerek test edildi; gerçek tarayıcı izin diyaloğu davranışı ortamdan ortama değişebilir (bu durumda input fallback devrede).
