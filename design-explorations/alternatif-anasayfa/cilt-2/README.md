# Cilt 2 — Yeni Yönler

Cilt 1'deki altı "temalı" anasayfa beğenilmedi. Bu turda sayfaların **kostümü değil, omurgası** değişti:
dört sayfa dört farklı etkileşim modeli üzerine kuruldu.

| # | Klasör | Giriş kapısı | İmza etkileşim | Öne çıkan |
|---|--------|--------------|----------------|-----------|
| 01 | `01-komut/` | Arama satırı | Komut paleti (combobox, ok tuşları + Enter) | En kısa yol; klavye dostu |
| 02 | `02-yorunge/` | Ünite haritası | Düğüm haritası + iki yönlü filtre senkronu | Konular arasında gezinme |
| 03 | `03-iki-taraf/` | Denge çubuğu | Sürüklenebilir denge + iki panel + çapraz vurgulama | Öğrenci ve öğretmen aynı sayfada ayrı |
| 04 | `04-ders-yili/` | Yıllık matris | 9×4 matris + seçim paneli + sınıfa göre çanta | Yıllık planlayan öğretmen |

Her klasörde tek dosya `index.html` (CSS + HTML + JS gömülü) ve `NOTES.md` vardır.

## Açma

Depo kökünde:

```bash
python3 -m http.server 8091
```

- Sergi: `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/cilt-2/`
- Tek tek: `…/cilt-2/01-komut/`, `…/cilt-2/02-yorunge/`, `…/cilt-2/03-iki-taraf/`, `…/cilt-2/04-ders-yili/`
- Cilt 1 (eski tur): `http://127.0.0.1:8091/design-explorations/alternatif-anasayfa/`

> Projenin `Fizik-Stüdyo.command` sunucusu yalnız izinli yolları sunduğu için bu klasörü açmaz;
> yukarıdaki statik sunucu gerekir. “Deneyi aç” ve “Ders planını aç” bağlantıları
> `../../../../index.html?sim=KOD` / `?plan=KOD1,KOD2` ile gerçek uygulamayı aynı sunucu kökünden açar.

## Ortak özellikler (dördünde de)

- 193 gerçek deney; sınıf (193 / 44 / 42 / 63 / 44), ünite (9 tema), düzey (143 / 30 / 20) filtreleri ve Türkçe duyarlı,
  aksan bağımsız arama (`isik` → `ışık`).
- Ders planı: `localStorage` + paylaşılabilir `?plan=` bağlantısı, çekmecede çıkar / temizle / kopyala.
- 40 dakikalık ders akışı ve sınıfa hazır üç deneylik setler (öğretmen bölümü).
- 5 gerçek keşif mekânı (`FizikEngine.spaces`), gerçek uygulamaya dönüş, Cilt 1 ve Cilt 2 bağlantıları.
- Sıfır harici istek, canlı deney/simülasyon yok, tek HTML dosyası; 360–1920 px arasında yatay kaydırma yok.
- Klavye ile tam kullanım, görünür odak, `prefers-reduced-motion` desteği, AA kontrast hedefi.

## Ortak zemin

```
../_shared/catalog.js   → 193 deney
../_shared/engine.js    → FizikEngine (sayfalar window.FIZIK_APP_BASE ile kökü bildirir)
../_shared/fonts.css    → yerel fontlar / fonts/
../_shared/BRIEF-CILT2.md → bu turun tasarım ve mühendislik sözleşmesi
```

## Doğrulama

Playwright (Chrome) ile dört sayfa ve sergi; 360, 390, 820, 1440, 1920 px genişliklerde taşma, konsol hatası, başarısız
istek ve harici istek taraması + her sayfanın imza etkileşimi ve ortak işlevleri için işlev testleri yapıldı.
Ayrıntılar her klasörün `NOTES.md` dosyasında.

## Sınırlar

- Dört yön de birer öneridir; seçilen yön mevcut uygulamaya taşınmadan önce onay bekler.
- Dil yalnızca Türkçe; ayrı açık/koyu tema anahtarı yok.
- Gerçek öğrenci/öğretmen oturumuyla kullanılabilirlik testi yapılmadı.
