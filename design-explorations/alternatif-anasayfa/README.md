# Alternatif Anasayfa Tasarımları — Tasarım Koridoru

> **Yeni: Cilt 2 — Yeni Yönler.** İlk turdaki altı temalı konsept beğenilmediği için ikinci turda dört farklı
> **yapı** kuruldu: Komut (arama-öncelikli), Yörünge (harita-öncelikli), İki Taraf (denge çubuğu) ve
> Ders Yılı (9×4 yıllık müfredat matrisi). Sergi: [`cilt-2/index.html`](cilt-2/index.html) ·
> Notlar: [`cilt-2/README.md`](cilt-2/README.md). Bu README Cilt 1'i (aşağıdaki altı konsepti) anlatır.

Fizik Stüdyo / TYMM Fizik Laboratuvarı için mevcut anasayfaya (`../../index.html`) **dokunmadan**
hazırlanmış 6 özgün 2B anasayfa konsepti + bunları karşılaştıran bir sergi sayfası.

> Mevcut uygulama dosyaları (`index.html`, `css/`, `src/`, `vendor/`) değiştirilmedi. Tüm çalışma
> `design-explorations/alternatif-anasayfa/` altındadır.

## Nasıl açılır?

Depo kökünde basit bir statik sunucu yeterlidir (framework, derleme, kurulum yok):

```bash
python3 -m http.server 8091
# Tarayıcı: http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/
```

Sergi sayfası (`index.html`) 6 konsepti canlı önizleme alanında gösterir; sekmelerden, `1–6`
tuşlarından veya kartlardan geçilir; masaüstü / tablet (820 px) / telefon (390 px) genişlikleri
denenebilir. Her konsept ayrıca tam ekran açılabilir.

> Not: Proje kökündeki `Fizik-Stüdyo.command` sunucusu yalnız izinli yolları sunduğundan bu klasör
> o sunucuyla açılmaz; yukarıdaki `python3 -m http.server` kullanılmalıdır. Konseptlerin “Deneyi aç”
> ve “Ders planını aç” bağlantıları `../../index.html` adresine gider; yani gerçek uygulamayı aynı
> sunucu kökünden açar (`http://127.0.0.1:8091/index.html?sim=...`).

## Konseptler

| # | Klasör | Karakter | İmza fikir |
|---|--------|----------|------------|
| 01 | `01-kara-tahta-kulubu/` | Tebeşir, kulüp posteri, koyu yeşil | Öğrenci sırası ↔ Öğretmen kürsüsü anahtarı; not defteri plan paneli |
| 02 | `02-atolye-tezgahi/` | Güvenlik sarısı, pegboard, maker atölyesi | 3 adımlı “Düzeneğini seç” iş emri tezgâhı + Atölye Sepeti |
| 03 | `03-frekans/` | İsviçre tipografisi, kobalt, radyo kadranı | Frekans kadranı (9•10•11•12) + “çalma listesi” katalog |
| 04 | `04-sefer-tahtasi/` | Split-flap tabela, gece siyahı, kehribar | Harf harf dönen soru panosu + “Bugünün seferleri” + biniş kartı |
| 05 | `05-fizik-defterim/` | Kareli defter, studygram, fosforlu sarı | Sınıf sekmeleri + Öğrenci defteri ↔ Öğretmen föyü anahtarı |
| 06 | `06-deney-destesi/` | Koleksiyon kartı, kadife mor, folyo altın | “Kart çek” destesi + 9 tema amblemi + Ders Destesi |

Her klasörde `index.html` (tek dosya: CSS + HTML + JS gömülü) ve `NOTES.md` (konsept özeti,
erişilebilirlik, test sonuçları, sınırlar) bulunur.

## Ortak yapı taşları

```
_shared/
  catalog.js   → 193 gerçek deney (window.FIZIK_CATALOG) — katalog verisi
  engine.js    → window.FizikEngine: arama, filtre, ders planı, derin bağlantılar
  fonts.css    → yerel @font-face tanımları (çevrimdışı)
  fonts/       → woff2 dosyaları (OFL lisanslı: Anton, Bricolage Grotesque, Caveat, Fraunces,
                 Space Mono, Unbounded + projede zaten bulunan Outfit ve JetBrains Mono)
  BRIEF.md     → tasarım ve mühendislik sözleşmesi
```

- **Sıfır harici istek:** CDN, Google Fonts, uzak görsel, analytics yok. 05’teki 5 mekân fotoğrafı
  projedeki yerel `assets/home/*.jpg` dosyalarından gelir.
- **Canlı deney yok:** konseptlerde canvas deneyi, simülasyon veya uygulama iframe’i yoktur.
  “Deneyi aç” gerçek uygulamayı `?sim=KOD` ile açar; “Ders planını aç” `?plan=KOD1,KOD2` ile
  uygulamadaki ders planını içe aktarır; kampüs bağlantısı `?gorunum=kampus` kullanır.
- **Ortak işlev seti:** arama (Türkçe duyarlı, aksan bağımsız), sınıf (193 / 44 / 42 / 63 / 44),
  tema (9 ünite), düzey (143 / 30 / 20) filtreleri, canlı sonuç sayısı, “Daha fazla göster”,
  boş durum, ders planı (localStorage + paylaşılabilir bağlantı), mobil menü, `⌘`/`/` arama kısayolu.
- **Erişilebilirlik:** tek `h1`, landmark’lar, `aria-pressed` / `role="dialog"` / odak tuzağı,
  Escape ile kapanma ve tetikleyiciye odak dönüşü, görünür `:focus-visible`, `prefers-reduced-motion`.
- **Veri:** tüm sayılar ve kazanım metinleri katalogdan gelir; uydurma istatistik yoktur.

## Doğrulama

Playwright (Chrome) ile 6 konsept + sergi sayfası; 360, 390, 820, 1440 ve 1920 px genişliklerde:

- yatay kaydırma yok (`scrollWidth === innerWidth`),
- konsol hatası yok, başarısız istek yok, harici istek yok,
- arama / sınıf / tema / düzey filtreleri, boş durum, “Daha fazla göster”,
- “ekle” → plan sayacı → sayfa yenilemede kalıcılık → panel açma → Escape → odak dönüşü → `?plan=` bağlantısı,
- `/` kısayolu ile aramaya odak, Tab sırası ve görünür odak.

## Bilinen sınırlar

- Tasarımlar birer **öneri**dir; seçilen yön mevcut uygulamaya taşınmadan önce karar bekler.
- Dil yalnızca Türkçe; her konsept kendi tek tonunda kurgulandı (ayrı açık/koyu tema anahtarı yok).
- Gerçek kullanıcı testi (öğrenci/öğretmen oturumu) yapılmadı.
