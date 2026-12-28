# 03 — Frekans 9–12 · Tasarım Notları

**Dosya:** `design-explorations/alternatif-anasayfa/03-frekans/index.html` (tek dosya, CSS + JS gömülü; yalnızca `../_shared/fonts.css`, `catalog.js`, `engine.js` kullanılır).
**Önizleme:** `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/03-frekans/`

## Konsept özeti
İsviçre tipografisi + radyo frekans kadranı + kültür dergisi kapağı. Açık kâğıt zemin, kobalt blok,
sinyal turuncusu ve az miktarda asit yeşili; gradyan, gölge, cam efekti yok (yalnızca sert ofset
kaymaları: kobalt/turuncu bloklar ve 3 px'lik kâğıt üstü "regiştir" gölgesi olarak düz renk blok).
Tipografi: **Unbounded** (300–800 başlık), **Outfit** (gövde/UI), **JetBrains Mono** (tüm sayısal
etiket, kod, frekans, süre). Font adları `_shared/fonts.css` ile doğrulandı.

Bölümler: ince bilgi şeridi → yapışkan header (logotype + nav + Liste sayacı + mobil menü) → hero
("FİZİK" ince + turuncu ofset, "YAYINDA." kobalt blokta; equalizer SVG; günün deneyi kartı) → kobalt
frekans kadranı → çalma listesi kataloğu → siyah öğretmen masası (3 hazır 40 dk akış) → keşif
mekânları indeksi → footer → sağdan açılan koyu ders planı çekmecesi.

## Öğrenci / öğretmen değeri
- **Öğrenci:** "Günün deneyi" her gün deterministik değişir, tek tıkla gerçek deneye gider; kadranla
  sınıfını seçince o sınıftan öne çıkan deney ve kısa kazanım hemen görünür; çalma listesi satırında
  ders kodu, tema, düzey, "2B+3B", beceri kodu (FBAB…) ve düzey etiketi vardır; "Kazanımı gör" ile
  kazanım metni açılır (varsayılan kapalı).
- **Öğretmen:** Sınıf + tema + düzey + arama birlikte çalışır. "Öğretmen masası"nda 3 adet 40 dakikalık
  akış (10. sınıf Dalgalar, 10. sınıf Elektrik, 9. sınıf Enerji) dakika aralıklarıyla listelenir; "Sınıfa
  hazır listeyi ekle" planı bu 4 deneyle doldurur ve çekmeceyi açar. Çekmecede çıkar / temizle /
  "Ders planını aç" (`shareUrl()` → `../../index.html?plan=KOD1,KOD2`) / "Bağlantıyı kopyala"
  (pano başarısızsa bağlantı seçilebilir bir metin kutusunda gösterilir).

## İmza etkileşimler
1. **Frekans kadranı** — 5 durak (TÜMÜ, 9, 10, 11, 12) `role="radiogroup"` / `role="radio"` +
   `aria-checked`; ok tuşları, Home/End roving tabindex ile gezinir. Seçim: (a) katalog sınıf filtresi,
   (b) "Bu frekansta öne çıkan" kartı o sınıftan gerçek bir deney + kazanım + `openUrl`, (c) ibre
   `left` geçişiyle yumuşakça kayar (`prefers-reduced-motion`'da anında). Kadran altındaki okuma
   ("10 MHz"), en kalabalık temayı ve düzey dağılımını canlı gösterir.
2. **Çalma listesi** — numaralı satırlar (01, 02…), hover/focus'ta turuncu dikey bar ve hafif iç
   kayma; arama "alıcı ekranı" gibi mono input (`/` ve `⌘/Ctrl+K` odaklar), `mark` vurgusu,
   ilk 14 sonuç + "Daha fazla göster (+12)".
3. **Öğretmenin çalma listesi** — koyu sağ çekmece, `role="dialog" aria-modal="true"`, odak tuzağı,
   Escape ile kapanır ve odağı tetikleyiciye döndürür.

## Erişilebilirlik
- `<html lang="tr">`, tek `<main>`, tek `<h1>`, header/footer/nav `aria-label`'lı; "İçeriğe geç" bağlantısı.
- Kontrast (hesaplanan): kobalt üzerine kâğıt (#F4EFE3) 6.90:1; kobalt üzerine beyaz 7.92:1; turuncu
  üzerine mürekkep 6.15:1; asit üzerine mürekkep 14.52:1; kobalt üzerine asit 6.04:1. Kobalt zemin üzerindeki küçük Mono
  etiketler kâğıt renginde; `.tuner-freq` asit.
- `:focus-visible` 3 px turuncu (koyu/kobalt bölümde asit); çekmece içinde `offset` yok ama kalın çerçeve.
- Tüm dokunma hedefleri ≥ 44×44 px (satır içi `Kazanımı gör`, chip'ler, footer bağlantıları, menü).
- `prefers-reduced-motion: reduce`: tüm geçiş/animasyonlar 0.01 ms'ye iner, kaydırma davranışı auto.
- Klavye: `/`, `⌘K`, Escape (çekmece → menü sırasıyla), çekmecede Tab döngüsü.

## Doğrulama (Playwright, `channel:'chrome'`, 8091)
- 1440 / 1920 / 820 / 390 / 360: `scrollWidth === innerWidth`, taşan öğe yok, konsol hatası yok,
  başarısız istek yok, harici istek 0 (10 kaynak: 3 script + 7 woff2).
- İşlev: 193 → 14 satır + daha fazla (26/44); kadran tıklama ve ok tuşları (10→42, 11→63, 12→44,
  Home→193); "optik"→16, "isik"→15 (Türkçe duyarsız), "FİZ.10.3.1"→1; Optik + Zenginleştirme→2;
  boş durum + "Tüm filtreleri temizle"→193; kazanım aç/kapa; plan ekle (2), kalıcılık, `?plan=`
  bağlantısı, panoya kopyalama, çekmeceden çıkar/temizle; akış ekle→4; `/` odak; mobil menü + Escape.
- Fontlar: Unbounded 300–900, Outfit 100–900, JetBrains Mono 100–800 yüklendi.

## Bilinen sınırlar / riskler
- `?sinif=` gibi URL parametresiyle kadran başlangıcı yok (briefte istenmedi); sayfa her zaman TÜMÜ ile açılır.
- "Ders planını aç" ve "Deneyi aç" gerçek uygulamaya gider; bu konsept klasöründe uygulama sayfası yoksa
  bağlantı gerçek uygulamanın köküne göre çözülür (`../../index.html`).
- Pano API'si yalnız güvenli bağlamda çalışır; `file://` veya izinsiz tarayıcıda seçilebilir metin
  kutusu yedeği devreye girer.
- Kadran ibresi `left` özelliğiyle animasyonlanır (layout); tek öğe olduğu için maliyeti ihmal edilebilir.
- 360 px'te katalog satırları tek sütuna iner ve sayfa uzar (~10.7k px); içerik eksiksiz, sanal liste yok.
