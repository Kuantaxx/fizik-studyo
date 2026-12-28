# Cilt 2 · 04 — Ders Yılı

**Fikir:** Anasayfa bir deney listesi değil, **9–12. sınıf müfredatının yıllık haritası**: 9 ünite × 4 sınıf matrisi.
Kırık beyaz (#FBFAF5), kiremit (#A8431F), adaçayı (#5E826C), hardal (#E2B33C); Fraunces (serif başlık) + Outfit + JetBrains Mono.

## Dosya
- `index.html` (tek dosya). `../../_shared` + `window.FIZIK_APP_BASE = '../../../../index.html'`.

## Yapı
Yapışkan başlık (Çantam sayacı) → hero ("Bu yıl fizikte nereye gidiyoruz?") + **yıl şeridi** (44/42/63/44 gerçek dağılım)
→ "Yıllık harita" (matris + seçili kesişim paneli) → "Deneyler" (arama + filtreler + 3 sütun kart + daha fazla + boş durum)
→ koyu bantta "Öğretmen için" (40 dk akış + sınıfa hazır set) → "Saha notları" (5 mekân) → footer + **Çanta çekmecesi**.

## İmza etkileşim: yıllık matris
- Satırlar 9 ünite (toplam deney sayısıyla), sütunlar 9/10/11/12. sınıf (sınıf toplamıyla). Hücrelerde o kesişimin deney sayısı;
  boş kesişimler "—" ve tıklanamaz. Koyu hücreler `is-related` ile aynı ünitenin diğer sınıflarını gösterir.
- Hücre → sınıf + ünite seçer; satır başlığı → üniteyi tüm sınıflar için seçer; sütun başlığı → sınıfı seçer (yeniden tıklamak kaldırır).
- Seçim paneli ("10. Sınıf × Elektrik — 15 deney") ilk 6 deneyi listeler (Aç / + çantaya ekle); katalog filtreleri ve kartlar aynı seçime çekilir.
  Katalogdan filtre değiştirmek matris seçimini de senkronlar (iki yönlü).
- ≤760 px: matris gizlenir; sınıf sekmeleri + o sınıfın ünite satırları (sayı rozetleriyle, boş üniteler devre dışı) gelir.
- **Çanta çekmecesi:** plan sınıfa göre gruplanır ("9. SINIF · 1 DENEY"), çıkar/temizle/kopyala/`?plan=`.

## Öğrenci / öğretmen değeri
- Öğrenci: "Bu yıl fizikte nereye gidiyoruz?" sorusuna görsel yanıt; ünitelerin ağırlığı sayılarla görünür.
- Öğretmen: yıl boyu işleyeceklerini kesişimlerden seçip çantaya atar; sınıfa göre gruplanmış yıllık plan; hazır 40 dakikalık setler.

## Erişilebilirlik
- Matris gerçek `<table>` (`caption`, `th scope="col|row"`); hücreler `<button aria-pressed>` + "Optik, 11. sınıf: 16 deney" gibi `aria-label`.
- Seçim paneli `aria-live="polite"`; boş kesişimler `span` (tıklanamaz, açıklayıcı etiketli).
- Çekmece `role="dialog"`, odak tuzağı, `Esc`; `:focus-visible` kiremit (koyuda altın); `prefers-reduced-motion`.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Matris: 9 satır, 15 dolu + 21 boş hücre; `10|Elektrik` → "10. Sınıf × Elektrik", 15 deney, katalog 15 kart; satır "Optik" → 16 (tüm sınıflar);
  sütun 12 (Optik seçiliyken) → 0 deney + boş açıklama; yeniden tıklayınca tema tüm sınıflara döner.
- Katalogdan 11. sınıf + Optik → matriste yalnız `11|Optik` seçili, panel başlığı senkron.
- Arama: "optik" 16, "isik" 15, "zzzzqq" → boş durum; temizleme.
- Çanta: kart ve panelden ekleme, yenilemede kalıcılık, sınıfa göre gruplama, `Esc` + odak dönüşü, `?plan=`; 10. sınıf seti ekleme +3.
- Mobil: matris gizli, sekmeler + liste görünür; 10. sınıf × Elektrik seçimi paneli ve katalogu 15'e getirir.

## Bilinen sınırlar
- Yıllık harita TYMM'nin bu projedeki katalog dağılımını yansıtır (9 ünite); ders saati sayısı gibi dış veriler eklenmedi.
- Çantadaki sıra ekleme sırasına göredir; sürükle-bırak yok.
- Dil yalnızca Türkçe.
