# Alternatif Anasayfa Tasarımları — Ortak Tasarım ve Mühendislik Sözleşmesi

Bu klasör, **Fizik Stüdyo / TYMM Fizik Laboratuvarı** için mevcut anasayfaya (`../../index.html`)
dokunmadan üretilen bağımsız 2B anasayfa konseptleridir. Her konsept kendi klasöründe tek bir
`index.html` dosyasıdır ve gerçek 193 deneylik katalogla çalışır.

## 1. Dosya düzeni ve sınırlar

```
design-explorations/alternatif-anasayfa/
  _shared/
    catalog.js      → window.FIZIK_CATALOG (193 gerçek deney; DEĞİŞTİRME)
    engine.js       → window.FizikEngine (arama, filtre, plan, derin bağlantı; DEĞİŞTİRME)
    fonts.css       → yerel @font-face tanımları (tüm fontlar çevrimdışı, DEĞİŞTİRME)
    fonts/          → woff2 dosyaları (DEĞİŞTİRME)
    BRIEF.md        → bu dosya
  index.html        → sergi galerisi (lider tarafından yazılır; DOKUNMA)
  01-kara-tahta-kulubu/index.html
  02-atolye-tezgahi/index.html
  03-frekans/index.html
  04-sefer-tahtasi/index.html
  05-fizik-defterim/index.html
  06-deney-destesi/index.html
```

- **Yalnızca kendi klasörüne** yaz. `_shared/`, galeri `index.html`'i, diğer konsept klasörlerini,
  ana uygulamanın `index.html`'ini veya başka dosyalarını değiştirme.
- Sayfa tek dosyadır: CSS ve JS `index.html` içine gömülür. Gerekirse kendi klasörüne ek SVG/JSON
  koyabilirsin; ama tüm işlev tek HTML + `_shared` ile çalışmalı.
- **Dış ağ bağımlılığı yok**: CDN, Google Fonts, uzak resim, ikon paketi, framework, analytics yok.
  Fontlar `../_shared/fonts.css` üzerinden gelir. İzinli yerel görseller: `../../assets/home/*.jpg`
  (gerekirse) ve kendi çizdiğin SVG/CSS grafikler.
- **Canlı deney / simülasyon gösterimi yasak**: canvas deneyi, animasyonlu fizik simülasyonu, gerçek
  uygulamanın iframe'i, sahte canlı ölçüm/grafik yok. Statik illüstrasyon, ikon ve dekoratif mikro
  etkileşimler serbesttir. Bir deneye tıklamak gerçek uygulamada açar.
- **Mevcut anasayfaya benzerlik yok**: açık kitap ("Merak Akışı"), koyu petrol yeşili + pembe,
  Ekin/FİZ maskotlu hero, 4'lü görsel mekân kartları kopyalanmaz.

## 2. Gerçek proje bilgileri (yalnızca bunları iddia et)

- 193 etkileşimli deney; 9. sınıf **44**, 10. sınıf **42**, 11. sınıf **63**, 12. sınıf **44**.
- Düzeyler: Temel **143**, Zenginleştirme **30**, Destekleme **20**.
- 9 ünite/tema: Fizik Bilimi ve Kariyer Keşfi (5), Kuvvet ve Hareket (53), Akışkanlar (15),
  Enerji (29), Elektrik (15), Dalgalar (24), Elektrik ve Manyetizma (22), Optik (16), Madde ve Doğası (14).
- Her deney 2B ve 3B görünüme sahiptir (katalogda `is3D: true`).
- Türkiye Yüzyılı Maarif Modeli (TYMM) 9–12. sınıf fizik kazanımlarıyla eşleşir; her deneyin
  kazanım metni (`outcome`), beceri kodu (`skill`, örn. FBAB10) ve kodu (`code`, örn. FİZ.10.3.1) vardır.
- Özellikler: formülsüz keşif/keşfetme pedagojisi, çoklu ekran, 2B/2B+3B/3B, canlı grafik, ölçüm
  defteri, akıllı tahta ders sunumu, Türkçe sesli deney rehberi, Deneyap serbest atölyesi, Fizik Şehri /
  Lise Kampüsü, Bilim İnsanları Müzesi (50 bilim insanı), Uzay Ajansı, Teknoloji Müzesi, Bilim Eserleri Müzesi.
- Çevrimdışı PWA, sıfır harici izleyici/CDN, WCAG AAA yüksek kontrast katmanı, Okabe-Ito renk körü
  paleti, klavye erişimi, `prefers-reduced-motion` desteği.
- Uydurma istatistik, yorum, ödül, kullanıcı sayısı, fiyat, "en iyi" iddiası yazma. Sayı uydurma.

## 3. Ortak motor (`window.FizikEngine`) — `../_shared/engine.js`

Betik sırası (sayfa sonunda veya `<head>`'de `defer`):

```html
<link rel="stylesheet" href="../_shared/fonts.css" />
<script src="../_shared/catalog.js"></script>
<script src="../_shared/engine.js"></script>
```

API:

- `FizikEngine.items` → 193 deney. Alanlar: `code`, `grade` (9–12 sayı), `theme` (tam ad),
  `themeShort`, `themeSlug`, `title`, `skill`, `outcome`, `tier` (`temel|zengin|destek`),
  `tierLabel`, `tierShort`, `gradeLabel`.
- `FizikEngine.themes` → `[{name, short, slug, count}]` (9 tema).
- `FizikEngine.counts` → `{total, grade:{9:44,...}, theme:{...}, tier:{...}}`.
- `FizikEngine.spaces` → `[{id, name, desc, url}]` (5 keşif mekânı).
- `FizikEngine.search(query, {grade, theme, tier})` → filtrelenmiş + akıllı sıralı dizi.
  `grade: 'all'|9|10|11|12`, `theme: 'all'|tam tema adı`, `tier: 'all'|'temel'|'zengin'|'destek'`.
  Arama Türkçe duyarlı ve aksan bağımsızdır (ı/i, ş/s, ğ/g, ç/c, ö/o, ü/u).
- `FizikEngine.get(code)` → deney veya `null` (Türkçe büyük/küçük harf duyarsız).
- `FizikEngine.openUrl(code, view?)` → `../../index.html?sim=KOD` (gerçek uygulamada deneyi açar).
- `FizikEngine.catalogUrl(grade?)` → `../../index.html?gorunum=katalog` (gerçek katalog).
- `FizikEngine.plan.codes() / items() / has(code) / toggle(code) / remove(code) / clear() / shareUrl()`.
  Plan `localStorage`'da saklanır; değişince `window` üzerinde `fizik:plan` CustomEvent yayılır.
  `shareUrl()` → `../../index.html?plan=KOD1,KOD2` (uygulamada ders planını içe aktarır).
- `FizikEngine.daily()` → bugünün deneyi (deterministik, gerçek bir deney nesnesi).
- `FizikEngine.pickCount(dizi, n, seed?)` → deterministik seçki.
- `FizikEngine.fold(str)` (arama normalizasyonu), `esc(str)` (HTML kaçışı), `highlight(text, q)` (güvenli `<mark>`).
- `FizikEngine.debounce(fn, ms)`, `FizikEngine.param(name)`.

Kullanıcı metinlerini (deney adı, kazanım) **her zaman** `esc()` veya `highlight()` ile bas.

## 4. Her konseptin zorunlu işlevleri

1. **Marka + üst navigasyon**: "Fizik Stüdyo" / "Fizik Laboratuvarı" kimliği; Deneyler (sayfa içi
   katalog bölümüne kaydırır), Keşif Mekânları, Öğretmen, Ders Planım (plan sayacı) gibi bağlantılar.
   Mobilde menü taşmaz (ya sadeleşir ya da erişilebilir bir açılır menü olur).
2. **Hero**: Tek bir baskın tipografik/kompozisyon fikri; net değer önerisi; birincil CTA kataloğa
   indirir; ikincil CTA gerçek bir deneyi açar (örn. günün deneyi). 3 saniyede ne olduğu anlaşılır.
3. **Sınıf filtresi** (Tümü 193 / 9:44 / 10:42 / 11:63 / 12:44), **tema filtresi** (9 tema),
   **düzey filtresi** (Tümü / Temel 143 / Zenginleştirme 30 / Destekleme 20) ve **arama**.
   Filtreler birlikte çalışır; sonuç sayısı canlı güncellenir; "Filtreleri temizle" vardır;
   sonuç yoksa açıklayıcı boş durum + temizleme önerisi çıkar.
4. **Deney listesi**: Her satır/kart kodu, başlığı, sınıfı, temasını, düzeyini gösterir; kazanım
   (outcome) öğrenci/öğretmen moduna göre veya "kazanımı gör" ile açılabilir; **"Deneyi aç"**
   gerçek uygulamaya `openUrl(code)` ile gider; **"Derse ekle / çıkar"** planı günceller.
   İlk yüklemede çok fazla DOM basma: örn. 12–24 sonuç + "Daha fazla göster" (veya sayfalama).
5. **Ders Planı (öğretmen aracı)**: Buton/drawer/panel; plandaki deneyleri listeler, çıkarır,
   temizler, "Ders planını aç" (`shareUrl()`) ve "Bağlantıyı kopyala" (panoya kopyalar, başarısızlıkta
   bağlantıyı seçilebilir gösterir) sunar. `fizik:plan` olayına abone olup sayaçları günceller.
6. **Öğretmen ve öğrenciye birlikte hitap**: Öğretmen için kazanım kodu, düzey, ders akışı/plan;
   öğrenci için merak uyandıran başlık, sade dil, hızlı erişim. En az bir yerde öğretmene özel
   içerik bölümü (ör. "Öğretmen masası / kürsü / kontuar") olmalı.
7. **Keşif mekânları**: `FizikEngine.spaces` gerçek adlarıyla ve bağlantılarıyla yer alır.
8. **Footer**: gerçek uygulamaya dönüş, kısa açıklama, "Mevcut anasayfa" ve diğer konseptlere bağlantı
   (`../index.html`), 9–12. sınıf / TYMM notu.

## 5. Erişilebilirlik, performans, kalite çıtası

- `<html lang="tr">`, tek `<main>`, `<header>`, `<footer>`, `<nav aria-label>`, başlık hiyerarşisi (tek `h1`).
- Klavye: tüm kontroller Tab ile erişilir, görünür `:focus-visible` çerçevesi (en az 2px, marka rengiyle
  yeterli kontrast), Enter/Space ile çalışır; arama `/` veya `⌘K` kısayolu (input içindeyken değil);
  Escape açık paneli/menüyü kapatır; modal/drawer açılınca odak içine girer, kapanınca tetikleyiciye döner.
- Dokunma hedefleri ≥ 44×44 px. Kontrast: metin en az 4.5:1, büyük başlık 3:1.
- `prefers-reduced-motion: reduce` → tüm animasyon/geçişler kapanır veya anlık olur.
- Responsive: **360 px** (küçük telefon), **390 px**, **768–820 px** (tablet), **1024–1440 px** (dizüstü),
  **1920 px** (akıllı tahta). Hiçbir genişlikte yatay kaydırma yok (`documentElement.scrollWidth <= innerWidth`).
  Uzun başlıklar taşmaz (ör. `overflow-wrap:anywhere`, `min-width:0`). Sabit genişlikli px değerleri
  yerine `clamp()`, `minmax()`, `%` kullan. 1920'de içerik aşırı gerilmesin (max genişlik).
- Performans: framework yok, sıfır ağ isteği (yerel fontlar dahil), JS ilk yükte < ~40 ms render;
  görünmeyen bölümler için `content-visibility:auto` kullanılabilir; `loading="lazy"` + `width/height`
  öznitelikleri resimlerde zorunlu; gereksiz `box-shadow`/`filter`/`backdrop-filter` yağmuru yok.
- İkonlar tek renkli özgün SVG (emoji ikon olarak kullanılmaz). Süsleme için boş çizgi/rozet yığını yok.
- Tipografi: gövde metni en az 16 px (mobilde 15–16 px), satır yüksekliği 1.5–1.65; başlıklar
  `clamp()` ile akışkan; Türkçe karakterler (ğ, ş, İ, ı, ö, ü, ç) tüm fontlarda doğru görünür.
- İçerik dili: akıcı, doğal Türkçe; İngilizce slogan/terim kirliliği yok; "lorem ipsum" yok;
  yapay zekâ klişeleri ("devrim niteliğinde", "sınırları zorla", "geleceği keşfet") yok.
  Ton: lise öğrencisine havalı ama yapmacıksız, öğretmene saygılı ve pratik.

## 6. Test ve teslim

- Önizleme adresi: `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/<klasör>/`
  (yerel sunucu çalışıyor; çalışmıyorsa repo kökünde `python3 -m http.server 8080`).
- Playwright: `/Users/hasanbozkurt/Documents/Varsayılan Proje/node_modules/playwright`,
  `chromium.launch({ channel: 'chrome' })`. Ekran görüntülerini
  `/private/var/folders/bj/qg5g_9_n3wv2dfdqjdhnc5z80000gn/T/opencode/qa/<klasör>/` altına al.
- **Kendin doğrula** (1440×900, 820×1180, 390×844 + tam sayfa):
  1. Konsol hatası yok, başarısız istek yok (404 yok).
  2. `scrollWidth <= innerWidth` üç genişlikte de doğru.
  3. Arama ("optik", "isik", "FİZ.10.3.1"), sınıf + tema + düzey filtreleri ve temizleme çalışıyor.
  4. "Derse ekle" → plan sayacı artıyor; yeniden yüklemede korunuyor; panelden çıkarma ve
     "Ders planını aç" bağlantısı (`?plan=`) doğru.
  5. "Deneyi aç" bağlantısı `../../index.html?sim=...` biçiminde.
  6. Klavye: `/` aramaya odaklar, Escape paneli kapatır, Tab sırası görünür.
  7. Ekran görüntülerini **kendin incele**; tipografi taşması, sıkışma, boşluk dengesizliği,
     düşük kontrast varsa düzelt. En az iki iyileştirme turu yap.
- Kendi klasörüne `NOTES.md` bırak: konsept özeti, öğrenci/öğretmen değeri, imza etkileşim,
  erişilebilirlik notları, test sonuçları, bilinen sınırlar.
- Bitirince kısa bir rapor ver: dosya yolu, doğrulama sonuçları, ekran görüntüsü yolları, kalan riskler.
