# Cilt 2 · 03 — İki Taraf

**Fikir:** Sayfa fiziksel olarak ikiye bölünmüş: solda sıcak, oyuncu **öğrenci** paneli (krem #FFF4EA, mandalina #FF5A2E,
yumuşak köşeler, Bricolage Grotesque); sağda soğuk, yoğun **öğretmen** paneli (şist #16212E, mavi #7FB6FF, net köşeler, JetBrains Mono).
Ortada **denge çubuğu**.

## Dosya
- `index.html` (tek dosya). `../../_shared` + `window.FIZIK_APP_BASE = '../../../../index.html'`.

## Yapı
Koyu ortak başlık → hero ("Bir tarafta merak, bir tarafta plan.") → **denge çubuğu** → ortak filtreler (arama + sınıf/ünite/düzey)
→ sonuç şeridi → **iki panel** (Öğrenci görev kartları | Öğretmen kazanım künyeleri) + "Daha fazla" → "İki tarafın kendi alanı"
(Öğrenci: günün deneyi + sıradaki üç deney; Öğretmen: 40 dk akış + sınıfa hazır set) → "Keşif mekânları" → footer + **Plan çekmecesi**.

## İmza etkileşim: denge çubuğu
- Masaüstünde `role="slider"` bir ray: sürüklenebilir (pointer capture) veya tıklanabilir; `←` `→` `↑` `↓` `Home` `End` ile
  3 konum (Öğrenci ağırlıklı · Dengeli · Öğretmen ağırlıklı). CSS grid oranları (`--l`, `--r`) yumuşak geçişle değişir.
- ≤900 px'te ray yerine 3'lü segment (`aria-pressed`) görünür; konum panellerin **sırasını** belirler (öğretmen ağırlıklıysa öğretmen önce).
- İki panel aynı filtrelenmiş kümeden beslenir. Bir kart/künye üzerine gelmek veya odaklanmak diğer paneldeki eşini vurgular (`is-linked`).
- Eklemeler iki tarafta da anında yansır (aynı `data-add` kodu, `fizik:plan` olayı).

## Öğrenci / öğretmen değeri
- Öğrenci tarafı: kısa görev kartları, yuvarlak "Deneyi aç", tek dokunuşla "+ plana ekle"; günün deneyi ve aynı sınıftan üç öneri.
- Öğretmen tarafı: kod, beceri kodu, düzey, tam kazanım; 40 dakikalık akış ve sınıfa hazır set; çantada sınıfa göre gruplama yok (tek liste).

## Erişilebilirlik
- Denge çubuğu: `aria-valuemin/max/now/valuetext`, `aria-describedby` ile kısa yardım metni; klavye ile tam kullanım.
- Her iki panelde başlık hiyerarşisi (`h2` panel, `h3` öğe); `aria-pressed` ekleme düğmeleri; `mark` vurgusu.
- Çekmece `role="dialog"`, odak tuzağı, `Esc`; odak halkaları öğrenci tarafında koyu, öğretmen tarafında açık mavi.
- `prefers-reduced-motion` → grid oranı geçişi dahil tüm geçişler kapalı.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Denge: başlangıç 664/664 px; `←` → 949/379 (Öğrenci ağırlıklı); sürükleme sağa → 379/949 (Öğretmen ağırlıklı); `Home`/`End` uçlara.
- Bağlantılı vurgu: bir karta gelince her iki panelde 1'er `is-linked`.
- Filtreler: 11. sınıf + Optik → 16; "mercek" → 5; "zzzzqq" → iki panelde boş durum; temizle → 193.
- Plan: öğrenci yuvarlak "+" ve öğretmen "+ Plana ekle" aynı deneyi ekler; yenilemede kalıcı; çekmece/`Esc`/odak dönüşü; `?plan=`.
- Mobil (390 px): ray gizli, segment görünür; "Öğretmen" seçilince öğretmen paneli önce gelir.

## Bilinen sınırlar
- Denge tercihi kalıcı değil (sayfa yenilenince "Dengeli").
- Mobilde iki panel alt alta olduğundan "denge" yalnızca sırayı değiştirir; genişlik değişmez.
- Dil yalnızca Türkçe.
