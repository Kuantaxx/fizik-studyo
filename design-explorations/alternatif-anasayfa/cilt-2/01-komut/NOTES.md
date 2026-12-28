# Cilt 2 · 01 — Komut

**Fikir:** Menü yerine tek satır. Sayfa, "Ne öğrenmek istiyorsun?" diye soran bir komut paletinin etrafında kurulu.
Siyah panel + turuncu vurgu (#E8451B), Ferah porselen zemin (#F3F1EC), Outfit + Space Mono.

## Dosya
- `index.html` (tek dosya; CSS + HTML + JS gömülü; `../../_shared/fonts.css`, `catalog.js`, `engine.js`).
- Derin bağlantılar `window.FIZIK_APP_BASE = '../../../../index.html'` üzerinden gerçek uygulamaya gider.

## Yapı
Üst şerit → yapışkan başlık (Planım sayacı, mobil menü) → hero + **komut satırı** → "Bugün" (günün deneyi + 4 sınıf kısayolu)
→ "Katalog" (satır listesi, filtre çipleri, daha fazla, boş durum) → koyu bantta "Öğretmen için" (40 dk akış + sınıfa hazır ders seti)
→ "Deneylerin ötesi" (5 gerçek keşif mekânı) → footer + **Plan çekmecesi**.

## İmza etkileşim: komut satırı
- `/`, `⌘K` veya `Ctrl+K` satıra odaklar; yazdıkça öneri listesi (`role="combobox"` / `role="listbox"`) güncellenir.
- `↑` `↓` ile gezinme, `Enter` seçili deneyi gerçek uygulamada açar, `Esc` listeyi kapatır (yazı kalır), dışarı tıklama kapatır.
- Boş sorguda "Öneriler": günün deneyi + üç seçki. Sorgu varken ilk 6 sonuç; "Katalogda tümünü gör" aynı sorguyu satır listesine indirir.
- Öneri çipleri (mercek, serbest düşme, ohm yasası, doppler, tork, fotoelektrik) sorguyu doldurur.
- Sınıf çipleri hem komut panelinde hem katalogda aynı durumu paylaşır.

## Öğrenci / öğretmen değeri
- Öğrenci: klavyeyle en kısa yol; aradığı kavramı yazıp Enter'a basar, kazanım vurgulu satırları görür.
- Öğretmen: koyu banttaki 4 adımlı akış (5+10+15+10 dk) ve 9/10/11/12. sınıf için üç gerçek deneylik hazır set; "Bu dersi plana ekle" tek tıkla plana yazar.
- Plan çekmecesi: sıralı liste, çıkar, temizle, "Ders planını aç" (`?plan=`), "Bağlantıyı kopyala" (pano yoksa seçilebilir bağlantı).

## Erişilebilirlik
- Tek `h1`, landmark'lar; komut satırı `aria-expanded`, `aria-controls`, `aria-activedescendant` günceller; sonuç sayacı `role="status"`.
- Tüm düğmeler `aria-pressed`; çekmece `role="dialog" aria-modal="true"`, odak tuzağı, `Esc` ile kapanıp tetikleyiciye odak dönüşü.
- Görünür `:focus-visible` (açıkta turuncu, koyuda #FF8A63); dokunma hedefleri ≥ 44 px (komut önerileri ≥ 46 px).
- `prefers-reduced-motion` → geçişler ve kaydırma animasyonu kapalı.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- `/` → `#cmdInput` odak + öneri listesi; "optik" → 16 sonuç, 6 öneri, `<mark>`; "isik" → 15; "FİZ.10.3.1" → 1; "zzzzqq" → boş durum + "Filtreleri temizle".
- Ok tuşları öneri seçimini değiştirir; `Enter` `../../../../index.html?sim=FİZ.11.3.7` adresine gider (gerçek uygulamada deney açılır).
- Sınıf + ünite + düzey filtreleri, temizleme; "Plana ekle" → sayaç 1 → yenilemede kalıcı; çekmece aç/`Esc`/odak dönüşü; `?plan=` bağlantısı doğru.
- Hazır set ekleme (11. sınıf → 3 deney) sayacı 3'e çıkarır.

## Bilinen sınırlar
- Komut listesi ilk 6 sonucu gösterir; tümü katalogda.
- Mobilde komut satırı `Enter` yerine klavye "Git" tuşuyla açılır; dokunmatik kullanıcı öneriye dokunur.
- Dil yalnızca Türkçe.
