# 04 — Sefer Tahtası

**Yön:** Havalimanı/gar split-flap kalkış tahtası ile bilim merkezi tabelası. Gece siyahı, sıcak flap beyazı,
kehribar, sinyal yeşili. "Fizik bir soruyla başlar." — soru panosu + sefer tablosu + biniş kartı.

## Dosyalar
- `index.html` — tek dosya (CSS + HTML + JS gömülü). Yalnızca `../_shared/fonts.css`, `catalog.js`, `engine.js` ve yerel fontları kullanır.
- Ortak motor: `../_shared/engine.js` (`window.FizikEngine`).

## Öğrenciye / öğretmene değeri
- **Öğrenci:** Split-flap soru panosu ("Gökyüzü neden mavi?", "Uçak nasıl havada kalır?" …) — "Soruyu değiştir" ile harfler
  döner, altında o soruyu açan **3 gerçek deney** çıkar. Merak → deney bağlantısı tek tıkla.
- **Öğretmen:** "Öğretmen kontuarı"nda 40 dakikalık akış (5+10+15+10) ve sınıfa göre hazır "biniş kartı" (9/10/11/12);
  kart tek tıkla plana eklenir. Biniş kartı paneli paylaşım bağlantısı üretir.

## Bölümler
1. Durum şeridi (canlı saat, İstanbul) + yapışkan başlık (mobil menü, "Biniş kartım" sayacı)
2. Hero: dev başlık + **split-flap soru panosu** (6 soru, 18 gerçek deney), günün seferi bileti
3. **Terminaller ve seferler**: 5 terminal (Tümü 193 / T9 44 / T10 42 / T11 63 / T12 44), arama (`/`), 9 hat (ünite) çipi,
   düzey çipleri; "sefer" satırları (terminal, kod, başlık + kazanım, hat, düzey, "Aç", "Karta ekle"); "Daha fazla sefer"; boş durum
4. **Öğretmen kontuarı**: 4 adımlı akış + sınıf bazlı biniş kartı önizlemesi
5. **Aktarmalı keşifler**: 5 gerçek mekân (`FizikEngine.spaces`)
6. Footer + **Biniş Kartı** çekmecesi (odak tuzağı, Escape, kopyala, temizle, `?plan=`)

## Erişilebilirlik
- Soru panosu: harf karoları `aria-hidden`, erişilebilir tam metin `aria-live="polite"`; "Soruyu değiştir" gerçek buton.
- Filtre düğmeleri `aria-pressed`, sonuç sayacı `role="status"`.
- `:focus-visible` kehribar 3 px; biniş kartı `role="dialog" aria-modal="true"`, Tab döngüsü, Escape ile kapanıp tetikleyiciye döner.
- `prefers-reduced-motion: reduce` → harf dönüşü ve geçişler kapanır (soru anında gelir).

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920 px: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Arama ("optik" 16, "isik" 15, "FİZ.10.3.1" 1), terminal/hat/düzey filtreleri, boş durum ve temizleme.
- Kontuar kartı: 3 gerçek deney, "Kartı biniş kartıma ekle" → `?plan=` bağlantısı; kalıcılık; çekmece aç/kapat, odak dönüşü.
- Klavye: `/` aramaya odaklar; Tab sırası görünür.

## Bilinen sınırlar
- Soru→deney eşleştirmeleri editör seçkisidir (6 soru × 3 deney); her deney yalnızca bir soruya bağlı değildir.
- "Aç" bağlantıları gerçek uygulamaya (`../../index.html?sim=...`) gider; bu ağaçta uygulama dosyası yoksa 404 döner (tasarım gereği).
- Dil yalnızca Türkçe.
