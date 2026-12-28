# Cilt 2 · 02 — Yörünge

**Fikir:** Liste yerine harita. Ortada 193 deney, çevresinde dokuz ünite düğümü ve dört sınıf izi. İris moru (#4B3BFF),
porselen zemin (#F1F2EE), kayısı vurgu (#FF8A5B); Outfit + Unbounded (sayılar) + Space Mono/JetBrains Mono.

## Dosya
- `index.html` (tek dosya). `../../_shared` dosyaları + `window.FIZIK_APP_BASE = '../../../../index.html'`.

## Yapı
Yapışkan başlık → hero (dev "193 deneyin yörüngesi." + günün deneyi) → **yörünge haritası** + seçili yörünge paneli
→ "Deneyler" (arama + sınıf/ünite/düzey + kart ızgarası, daha fazla, boş durum) → koyu bantta "Öğretmen için"
(akış + sınıfa hazır set) → "Keşif mekânları" → footer + **Plan çekmecesi**.

## İmza etkileşim: yörünge haritası
- SVG halkalar + merkez düğmesi (TÜMÜ 193) + dokuz ünite düğümü (ad + o sınıftaki deney sayısı) + sınıf izi segmenti.
- Sınıf izi seçilince düğüm sayıları o sınıfa göre güncellenir, boş üniteler soluklaşır; merkez "Tümü"ne döner.
- Ünite düğümü seçilince sağdaki panel ünitenin sınıf bazlı dağılımını ve ilk 6 deneyi gösterir (Aç / + plana ekle);
  katalogda sınıf + ünite filtreleri de aynı seçime çekilir. Katalogdan tema seçmek de haritayı senkronlar (iki yönlü).
- Düğümler gerçek `<button>`; ok tuşlarıyla düğümler arasında gezilir. Mobilde (≤820 px) halka yerine merkez kartı + liste düzeni.
- Yerleşim JS ile ölçülür: kenardaki düğümler taşmamak için sola/sağa yaslanır, dikeyde kutu içinde kalır.

## Öğrenci / öğretmen değeri
- Öğrenci: dokuz üniteyi gezilebilir düğümlere çevirir; "bu ünitede kaç deney var?" sorusu düğümün üstünde durur.
- Öğretmen: sınıf seçilince farklı ünitelerden üç gerçek deneyle hazır ders seti; kazanım kodu, düzey ve beceri kodu görünür.
- Plan çekmecesi: çıkar/temizle/kopyala/`?plan=`.

## Erişilebilirlik
- Düğümler `aria-pressed` + açıklayıcı `aria-label` ("Optik: 16 deney"); panel `aria-live="polite"`.
- Kartlarda `mark` vurgusu; boş durumda açıklama + temizleme düğmesi.
- Çekmece odak tuzağı + `Esc` + tetikleyiciye dönüş; `:focus-visible` iri çerçeve; `prefers-reduced-motion`.

## Doğrulama (Playwright / Chrome, 127.0.0.1:8091)
- 360 / 390 / 820 / 1440 / 1920: yatay kaydırma yok, konsol hatası yok, başarısız istek yok, harici istek yok.
- Harita: "Optik" → 16 deney, katalog 16, panel "Optik · 16 deney"; 10. sınıf izi + Optik → 0 deney, panel açıklaması ve boş durum.
- Katalogdan "Elektrik" → haritada Elektrik düğümü seçili, panel başlığı "Elektrik".
- Arama: "optik" 16, "isik" 15, "FİZ.10.3.1" 1; düzey ve temizleme; boş durum.
- Plan: panelden "+" ile ekleme, yenilemede kalıcılık, çekmece, `Esc`, odak dönüşü, `?plan=`, 12. sınıf seti ekleme.
- `/` aramaya odaklar.

## Bilinen sınırlar
- Harita düğümleri tek satırlık adlar kullanır ("Elektrik & Manyetizma"); dar masaüstü genişliklerinde düğümler üst üste binmesin diye
  sabit açılı yerleşim + kenar yaslama kullanılır (çok dar 820–980 aralığında düğümler sıkışık olabilir; 820 altında liste düzenine geçer).
- Dil yalnızca Türkçe.
