# Cilt 2 — Ortak Tasarım ve Mühendislik Sözleşmesi

Fizik Stüdyo için **ikinci tur** alternatif anasayfalar. Kullanıcı Cilt 1'deki 6 "temalı" konsepti
(tebeşir tahtası, atölye, dergi kapağı, split-flap tabela, kareli defter, koleksiyon kartı) beğenmedi.
Ders: **kıyafet değiştiren sayfalar değil, yapısı ve etkileşimi baştan farklı, modern, ürün gibi
hissettiren sayfalar** istiyor. Kostüm/afiş/oyun metaforu yok; bunun yerine gerçek bir arayüz fikri.

## Dosya düzeni

```
design-explorations/alternatif-anasayfa/
  _shared/                    → DOKUNMA (catalog.js, engine.js, fonts.css, fonts/)
  cilt-2/
    index.html                → Cilt 2 sergi galerisi (lider yazar; DOKUNMA)
    01-komut/index.html
    02-yorunge/index.html
    03-iki-taraf/index.html
    04-ders-yili/index.html
```

- Yalnızca **kendi klasörüne** yaz (`cilt-2/<klasör>/index.html` + `NOTES.md`). Başka hiçbir dosyayı değiştirme.
- Tek dosya: CSS + HTML + JS `index.html` içine gömülür. Ek dosya gerekmez.
- Sayfa başında, fontlar ve motor şu sırayla yüklenir (derinlik `cilt-2/<klasör>/`):

```html
<link rel="stylesheet" href="../../_shared/fonts.css" />
...
<script>window.FIZIK_APP_BASE = '../../../../index.html';</script>
<script src="../../_shared/catalog.js"></script>
<script src="../../_shared/engine.js"></script>
```

  `FIZIK_APP_BASE` sayesinde `FizikEngine.openUrl`, `catalogUrl`, `plan.shareUrl()` ve `spaces`
  bağlantıları doğru köke (`../../../../index.html`) gider. Yerel görsel gerekirse
  `../../../../assets/home/*.jpg` (proje kökündeki `assets/home`).
- **Dış ağ bağımlılığı yok**: CDN, Google Fonts, uzak görsel, ikon paketi, framework, analytics yasak.
- **Canlı deney / simülasyon yasak**: canvas deneyi, animasyonlu fizik simülasyonu, uygulama iframe'i,
  sahte canlı ölçüm/grafik yok. Dekoratif SVG, statik görsel, mikro etkileşim serbest.
- **Mevcut anasayfaya ve Cilt 1'e benzerlik yok**: açık kitap, petrol yeşili, maskot; tebeşir tahtası,
  pegboard/sarı atölye, kobalt dergi kapağı, split-flap siyah tabela, kareli defter, mor-altın kart destesi
  tekrar edilmez.

## Gerçek proje bilgileri (yalnızca bunlar)

- 193 etkileşimli deney: 9. sınıf 44, 10. sınıf 42, 11. sınıf 63, 12. sınıf 44.
- Düzey: Temel 143, Zenginleştirme 30, Destekleme 20.
- 9 ünite/tema ve sayıları `FizikEngine.themes` içinde (Fizik Bilimi ve Kariyer Keşfi 5, Kuvvet ve Hareket 53,
  Akışkanlar 15, Enerji 29, Elektrik 15, Dalgalar 24, Elektrik ve Manyetizma 22, Optik 16, Madde ve Doğası 14).
- Her deneyde `code`, `grade`, `theme`, `themeShort`, `title`, `skill` (örn. FBAB10), `outcome`, `tier`,
  `tierLabel`, `gradeLabel`, `is3D`.
- Özellikler (yalnız gerçek olanlar): TYMM 9–12 kazanımları, 2B/2B+3B/3B görünüm, canlı grafik, ölçüm defteri,
  akıllı tahta ders sunumu, Türkçe sesli deney rehberi, Deneyap Atölyesi, Fizik Şehri / Lise Kampüsü,
  Bilim İnsanları Müzesi (50 bilim insanı), Uzay Ajansı, Teknoloji Müzesi, Bilim Eserleri Müzesi,
  çevrimdışı PWA, sıfır harici izleyici, WCAG AAA yüksek kontrast katmanı, Okabe-Ito renk körü paleti.
- Uydurma sayı/istatistik/süre/ödül/yorum yazma.

## Motor (`window.FizikEngine`) — `../../_shared/engine.js`

- `items` (193), `themes` ([{name, short, slug, count}]), `counts` ({total, grade, theme, tier}), `spaces` ([{id,name,desc,url}]).
- `search(q, {grade, theme, tier})` → `grade: 'all'|9|10|11|12`, `theme: 'all'|tam ad`, `tier: 'all'|'temel'|'zengin'|'destek'`.
  Arama Türkçe duyarlı ve aksan bağımsızdır.
- `get(code)` → deney veya null. `openUrl(code)` → `../../../../index.html?sim=KOD`. `catalogUrl(grade?)`.
- `plan.codes() / items() / has(code) / toggle(code) / remove(code) / clear() / shareUrl()`; değişince
  `window` üzerinde `fizik:plan` olayı yayılır. `shareUrl()` → `../../../../index.html?plan=KOD1,KOD2`.
- `daily()` → bugünün deneyi; `pickCount(dizi, n, seed?)`; `fold`, `esc`, `highlight(text, q)`, `debounce`, `param`.
- Kullanıcı metinlerini daima `esc()` / `highlight()` ile bas.

## Zorunlu işlevler (hepsi görünür ve çalışır olmalı)

1. Marka + üst navigasyon; mobilde taşmayan menü (erişilebilir açılır menü).
2. Güçlü bir giriş (3 saniyede ne olduğu anlaşılır): tek baskın fikir, net değer önerisi, kataloğa giden
   birincil eylem ve gerçek bir deneyi açan ikincil eylem.
3. **Tüm 193 deneye erişim**: sınıf filtresi (Tümü 193 / 9:44 / 10:42 / 11:63 / 12:44), tema filtresi (9 tema),
   düzey filtresi (Tümü / Temel 143 / Zenginleştirme 30 / Destekleme 20), arama; birlikte çalışır;
   canlı sonuç sayısı; “Filtreleri temizle”; sonuç yoksa açıklayıcı boş durum; ilk yükte 12–24 sonuç + “Daha fazla”.
4. Her deneyde kod, başlık, sınıf, tema, düzey; kazanım (tam veya açılır); **“Deneyi aç”** → `openUrl(code)`;
   **derse/plana ekle** → plan.
5. **Ders Planı (öğretmen aracı)**: panel/çekmece; plandaki deneyleri listeler, çıkarır, temizler,
   “Ders planını aç” (`shareUrl()`) ve “Bağlantıyı kopyala” (panoya; olmazsa seçilebilir bağlantı).
   Sayaç `fizik:plan` ile canlı güncellenir.
6. **Öğretmen + öğrenci dengesi**: öğretmene özel bir alan (kazanım kodu, düzey, 40 dakikalık akış ya da
   hazır ders seti gibi somut bir değer) ve öğrenciye merak/kolaylık veren bir giriş.
7. **Keşif mekânları**: `FizikEngine.spaces` gerçek adları ve bağlantılarıyla.
8. Footer: gerçek uygulamaya dönüş, kısa açıklama, `../index.html` (Cilt 2 galerisi) ve `../../index.html`
   (Cilt 1) bağlantısı, 9–12. sınıf / TYMM notu.

## Erişilebilirlik, performans, tasarım çıtası

- `<html lang="tr">`, tek `<main>`, `<header>`, `<footer>`, `<nav aria-label>`, tek `h1`, başlık hiyerarşisi.
- Klavye: tüm kontroller Tab ile erişilir, görünür `:focus-visible` (en az 2px, yeterli kontrast), Enter/Space;
  `/` veya `⌘K` aramaya odaklar (input içindeyken değil); Escape açık panel/menüyü kapatır; panel açılınca odak
  içine girer, kapanınca tetikleyiciye döner; `role="dialog" aria-modal="true"`.
- Dokunma hedefleri ≥ 44 px. Metin kontrastı en az 4.5:1, büyük başlık 3:1.
- `prefers-reduced-motion: reduce` → animasyon/geçişler kapalı veya anlık.
- 360, 390, 820, 1440, 1920 px: yatay kaydırma yok (`scrollWidth <= innerWidth`); uzun başlıklar taşmaz
  (`overflow-wrap:anywhere`, `min-width:0`); `clamp()`, `minmax()`, `%` kullan; 1920'de içerik gerilmesin.
- Framework yok, sıfır ağ isteği, JS render'ı hızlı; görsellerde `width`/`height`/`alt`/`loading="lazy"`.
- İkonlar tek renkli özgün SVG; emoji ikon yok. Gradyan yağmuru, cam efekti, neon glow yok.
- **İçerik:** doğal, akıcı Türkçe; lise öğrencisine havalı ama yapmacıksız, öğretmene saygılı ve pratik.
  Yapay zekâ klişeleri (“devrim”, “sınırları zorla”, “geleceğe yolculuk”) ve İngilizce slogan kirliliği yok.
- **Tasarım karakteri:** ürün gibi — net hiyerarşi, bol boşluk, tutarlı ızgara, ölçülü süs. Bir güçlü imza
  etkileşim + sakin bir çerçeve. Renk paleti az sayıda ve bilinçli; tipografi karakterli ama okunaklı.

## Test ve teslim

- Önizleme: `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/cilt-2/<klasör>/`
  (8091 sunucusu çalışıyor; 8080'i kullanma).
- Playwright: `/Users/hasanbozkurt/Documents/Varsayılan Proje/node_modules/playwright`,
  `chromium.launch({ channel: 'chrome' })`. Ekran görüntüleri:
  `/private/var/folders/bj/qg5g_9_n3wv2dfdqjdhnc5z80000gn/T/opencode/qa/cilt2-<klasör>/`.
- Kendin doğrula: konsol hatası/başarısız istek/harici istek yok; 360/390/820/1440/1920 taşma yok; arama
  ("optik" 16, "isik" 15, "FİZ.10.3.1" 1), filtreler, temizleme, boş durum, daha fazla; ekle → sayaç →
  yenilemede kalıcı → panel → Escape → odak dönüşü → `?plan=`; “Deneyi aç” `../../../../index.html?sim=...`;
  `/` aramaya odak; ekran görüntülerini incele, en az iki iyileştirme turu yap.
- Kendi klasörüne `NOTES.md`: konsept, öğrenci/öğretmen değeri, imza etkileşim, erişilebilirlik, test sonuçları,
  sınırlar.
