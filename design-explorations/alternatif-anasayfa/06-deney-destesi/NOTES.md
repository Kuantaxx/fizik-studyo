# 06 — Deney Destesi

**Yön:** Toplanabilir kart destesi / butik bilim kutusu. Kadife patlıcan-mor masa (#1A1021), folyo altın (#E9B85C),
nane (#9FE3C2), krema (#F8EFDD). Fraunces başlıklar (italik aksanlar), Outfit gövde, JetBrains Mono kod;
kartlarda 9 tema için özgün tek renk SVG amblem.

## Dosyalar
- `index.html` — tek dosya (CSS + HTML + JS gömülü). Yalnızca `../_shared/fonts.css`, `catalog.js`, `engine.js`.
- Ortak motor: `../_shared/engine.js` (`window.FizikEngine`).

## Öğrenciye / öğretmene değeri
- **Öğrenci:** "Kart çek" — desteden 3D dönerek gelen deney kartı (kod, tema amblemi, kısa kazanım, beceri kodu,
  düzey, "Deneyi aç / Desteme ekle"). Seri amblemleri koleksiyon hissi verir; kartlar tek bakışta okunur.
- **Öğretmen:** "Öğretmen destesi" — 40 dakikalık derse hazır setler (Keşif, Öğrenci merkezli, İşık, Modern fizik);
  her sette gerçek deneyler, kazanım kodu ve düzey; "Destenin tümünü ekle" tek tıkla plana ekler.

## Bölümler
1. Yapışkan başlık (mobil menü, "Destem (n)" sayacı)
2. Hero: "Her deney bir kart. Deste senin." + yelpaze kartlar + büyük "Kart çek" düğmesi + gerçek sayılar (193 / 9 / 4 / 2B+3B)
3. **Dokuz seri**: 9 tema amblemi + ad + sayı; tıklayınca koleksiyon o temaya filtrelenir
4. **Koleksiyon**: arama (`/`), sınıf (193 / 44 / 42 / 63 / 44), 9 seri, düzey (143 / 30 / 20) filtreleri; 4 sütuna kadar kart ızgarası;
   12 kart + "Daha fazla kart"; canlı sonuç sayısı; boş durum
5. **Öğretmen destesi**: 4 hazır set (gerçek deneyler) + "Destenin tümünü ekle"
6. **Keşif mekânları**: 5 gerçek mekân (`FizikEngine.spaces`)
7. Footer + **Ders Destesi** çekmecesi (çıkar, temizle, "Desteyi aç" `?plan=`, "Bağlantıyı kopyala", odak tuzağı, Escape)

## Erişilebilirlik
- Tek `h1`, landmark'lar, `aria-pressed` filtre düğmeleri; "Kart çek" gerçek buton, kart metni `aria-live="polite"` ile duyurulur.
- `:focus-visible` altın 2–3 px; çekmece `role="dialog" aria-modal="true"`, Tab döngüsü, Escape ile kapanıp tetikleyiciye döner.
- `prefers-reduced-motion: reduce` → kart dönüşü ve geçişler kapanır.
- Koyu zeminde küçük metinler için krem/nane kullanıldı; altın yalnız vurgu ve büyük metinde.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920 px: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Arama ("optik" 16, "isik" 15, "FİZ.10.3.1" 1), sınıf/seri/düzey filtreleri, boş durum + temizleme, "Daha fazla kart".
- Plan: kart ekle / desteden ekle (4), yeniden yüklemede kalıcı, çekmece aç/kapat, `?plan=` bağlantısı, bağlantı kopyalama.
- Klavye: `/` aramaya odaklar; Tab sırası görünür.

## Bilinen sınırlar
- "Kart çek" rastgele çalışır (aynı kart art arda gelmez); çekilen kart kalıcı değildir.
- Dil yalnızca Türkçe; ayrı açık/koyu tema anahtarı yok.
- "Deneyi aç" bağlantıları gerçek uygulamaya (`../../index.html?sim=...`) gider.
