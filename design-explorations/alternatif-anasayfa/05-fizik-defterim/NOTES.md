# 05 — Fizik Defterim (NOTES)

## Konsept özeti
Lise öğrencilerinin "studygram" / bullet-journal alışkanlığından yola çıkan sıcak krem kareli defter sayfası. Mürekkep laciverti (#1E2B52) kontur ve metin, fosforlu sarı (#FFE45C), işaretleyici pembe (#FF8FA3), nane (#A9E5C8), leylak (#C9B8FF) vurgular; sol kenarda (mobilde üstte) spiral cilt, washi bantlar, ≤0.8° eğik yapışkan notlar, el çizimi oklar. Tipografi: Outfit (başlık/UI), Caveat (yalnızca kısa notlar), JetBrains Mono (kod/beceri).

## Öğrenci / öğretmen değeri
- **Öğrenci defteri modu:** başlık "Bu defterde formül yok, deney var.", günün deneyi fosforlu yapışkan notu, kartlar bantlı not kartı gibi; kazanım 2 satıra kısaltılır, "Deneyi aç" önce gelir.
- **Öğretmen föyü modu:** bantlar/dekor/ızgara kaybolur, düz fotokopi föy düzeni; her kartta beceri kodu (`FBAB…`), düzey, tam kazanım ve tam genişlik "Ders planına ekle" öne çıkar, "föy: KOD" etiketi görünür. Mod `localStorage` (`fizik_defterim_mod_v1`) ve `aria-pressed` ile saklanır.

## İmza etkileşimler
1. **Sınıf sekmeleri** (Tümü 193 / 9:44 / 10:42 / 11:63 / 12:44): defter üstünden taşan renkli indeks sekmeleri; tıklanınca katalog o sınıfa yumuşak bir "sayfa çevirme" geçişiyle filtrelenir, başlık "Sekme: 10. Sınıf" olur, o sınıfın öne çıkan 1 deneyi (deterministik `pickCount`) şeritte çıkar. Mobilde 4'lü kompakt sekme + "Tümü".
2. **Günün deneyi** gerçek `FizikEngine.daily()`; CTA'lar `openUrl()` ve plana ekleme.
3. **Katalog:** arama (Türkçe duyarsız, `highlight` ile `<mark>`), 9 tema ayracı, 4 düzey çipi, canlı sayaç, 16'lık sayfalama + "Daha fazla göster", açıklayıcı boş durum + öneri çipleri + "Filtreleri temizle".
4. **Ders planım:** sağdan açılan defter sayfası; elle çizilmiş kutucuk (yapıldı işareti), çıkar, temizle, `shareUrl()` ile "Ders planını aç", "Bağlantıyı kopyala" (pano başarısızsa seçilebilir bağlantı alanı).
5. **Bu hafta defterde:** 40 dakikalık 3 adımlı akış (Tahmin et 5 dk → Deneyi aç 20 dk → Kazanımı tartış 15 dk) + haftalık deterministik 3 deney önerisi.
6. **Keşif mekânları:** `FizikEngine.spaces` 5 mekân, bantlanmış polaroid kartlar, gerçek yerel görseller (`width/height`, `loading="lazy"`, Türkçe `alt`).

## Erişilebilirlik
- `lang="tr"`, tek `<main>`, tek `h1`, `<nav aria-label>` (ana + mobil), bölümler `aria-labelledby`.
- `:focus-visible` 3px mürekkep çerçevesi; tüm kontroller ≥44px; `/` ve `⌘/Ctrl+K` aramaya odaklar; Escape önce çekmeceyi, sonra mobil menüyü, sonra aramayı temizler; çekmecede odak tuzağı ve kapanınca tetikleyiciye dönüş; `aria-pressed` sekmeler/çipler/mod; `role="status"` sayaç.
- Kontrast: koyu mürekkep açık sarı/pembe/nane/leylak üzerine (≥7:1), gövde metni krem üzerine (~12:1).
- `prefers-reduced-motion: reduce` → geçiş/animasyonlar kapalı, eğimler düz.
- `[hidden]{display:none!important}` ile "Filtreleri temizle" yalnız filtre varken görünür.

## Test sonuçları (Playwright, channel: chrome)
- 1440×900, 820×1180, 390×844, 360×780, 1920×1080: `scrollWidth === innerWidth`, konsol hatası 0, HTTP ≥400 yok, 5 polaroid görseli yükleniyor (`naturalWidth>0`).
- `FizikEngine.items.length === 193`; günün deneyi "Prizmalar ve Birleşik Sistemlerde Işın Yolu" (`../../index.html?sim=F%C4%B0Z.11.3.8`).
- İlk yükte 16 kart + "Daha fazla göster" → 32. "optik" → 16/193, `<mark>` var; "isik" → 15 (aksan bağımsız ışık eşleşmesi); "FİZ.10.3.1" → 1.
- Sekme 10 → 42/193, "Sekme: 10. Sınıf", öne çıkan "Su Dalgalarında Yansıma ve Kırılma"; + Enerji → 7; + Zenginleştirme → 1.
- "zzzzqq" → boş durum görünür, "Filtreleri temizle" → 193.
- Plan: 2 ekleme → sayaç 2, yeniden yüklemede korunuyor; çekmece açık/kapalı, odak içeride ve tetikleyicide; `?plan=KOD1,KOD2`; çıkar → 1; temizle → 0 + boş durum.
- Mod: öğretmen → `data-mode=ogretmen`, etiket "Ders planına ekle", beceri kodu görünür, yeniden yüklemede korunuyor.
- Klavye: `/` → `#q` odaklı; Escape çekmeceyi kapatıyor ve odağı "Planım"a döndürüyor; mobil menü açılıp bağlantıyla kapanıyor.

## İyileştirme turları
1. Tur: polaroid grid 12 kolona geçirildi (4. kart 5 kolon ortalanmış, alt sıra simetrik); mobil sekme çubuğu kaydırmalı yerine 4'lü ızgaraya çevrildi (taşan sayı rozetleri sorunu); `[hidden]` çakışması giderildi ("Filtreleri temizle" boşta görünüyordu); mobil spiral halkaları üst çubuğa dönüştü.
2. Tur: uzun kazanımlar "-webkit-line-clamp" ile son kelimeyi ("…tanıma" gibi) kesiyordu → yumuşak maske (fade) ile 2 satır; mobilde kart düğmeleri tek satırda; mobil başlık rozetleri `aria-label` ile korundu; plan kutucuk işareti yalnız "yapıldı" seçilince görünür oldu; mobil mod ipucu/etiket kontrastı koyulaştırıldı.

## Bilinen sınırlar / riskler
- Görseller `../../../assets/home/*.jpg` göreli yolundan gelir; sayfa repo kök sunucusunda (`/design-explorations/...`) çalışırken doğru, yalnız `alternatif-anasayfa/` klasörü tek başına sunulursa görseller 404 olur (BRIEF'teki `../../assets/home/` yolu da bu derinlikte aynı sonucu verir).
- 3B simülasyon, canlı ölçüm ya da deney içeriği yoktur (BRIEF gereği); tüm "Deneyi aç" bağlantıları gerçek uygulamaya gider.
- Panoya kopyalama `execCommand` yedeğiyle denenir; her iki yöntem de engellenirse bağlantı seçilebilir alanda gösterilir.
- Caveat yalnızca kısa etiket ve notlarda kullanılır; uzun kazanım metinleri Outfit'tir.
