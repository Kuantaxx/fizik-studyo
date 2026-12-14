# Fizik modelleri, çözümler ve öğrenme görevleri

174 deneyde varsayılan ayarları ve birer denetimin sınırlarını veya seçeneklerini kullanarak 1.692 koşuda 5.054 ölçüm aldım. Ek olarak tekrarlar içeren 11.136 sınır kombinasyonu koşusunda 32.978 ölçümü kontrol ettim. 1/60 saniyelik adımlarla başlangıç, 60. adım ve 320. adım veya erken bitişte ölçüm yaptım. Bu örneklemde tablo başlığı ve satır uzunlukları eşleşti. Ölçüm metinlerinde NaN, Infinity, undefined görmedim. Ana eğriyle işaretli noktanın karşılaştırılabildiği yerlerde anlamlı sapma bulmadım.

Bu tarama ortak bir hatayı paylaşan iki hesaplamayı, her soru metnini veya resmî müfredat uyumunu doğrulamaz. Aşağıda model, çözüm adımları, görev koşulları ve arayüz sözleşmesi arasında ayrıca kontrol ettiğim uyuşmazlıklar var. Sayısal sonuçlar Node üzerinde kaynak modüllerinden alındı. Arayüz görünürlüğü ve kaydırıcı adımları kod üzerinden incelendi.

## F01 · P1 · Elmas seçilince farklı bir kırılma indisi uygulanıyor

FİZ.11.3.5'te n₁ = 1, geliş açısı 45° iken “Elmas (2,42)” seçeneği n₂ = 2,00 uyguluyor. Model 20,7° hesaplıyor. Etikette vaat edilen değerle Snell yasası yaklaşık 17,0° verir. Ortam seçici sınır dışı değeri kırpıp %25'e kadar sapmayı kabul ediyor. FİZ.9.3.5-tasirma'da yağ ve alkol aynı 800 kg/m³ değerini veriyor.

**Kaynak** `src/core/app.js:2314–2415`, `src/sims/grade11/optics.js:2030–2031`, `src/sims/grade9/extra_simulations.js:1330`.

**Ekip kararı ve test** Mevcut aralıkta temsil edilemeyen ortamı gizleyin. Ortam öğretim için gerekiyorsa denetim sınırlarını ve adımını güncelleyin. Her seçenekte etiketin dayandığı fiziksel değeri, durumdaki değeri ve ölçümü karşılaştırın.

## F02 · P1 · Newton'ın üçüncü yasası için Atwood çözümü gösteriliyor

FİZ.11.1.4'te III. yasayı seçin. 4 kg ve 2,5 kg cisimler 25 N ile birbirini ittiğinde ivme büyüklükleri ölçümde 6,25 ve 10,00 m/s². Çözüm paneli asılı ağırlık ve sürtünme kullanıp 2,26 m/s² ivme ve 18,87 N ip gerilmesi veriyor. Panel her modda ikinci yasaya ait düzeneği çözüyor.

**Kaynak** `src/core/formula_and_sweep.js:814–833`, `src/sims/grade11/dynamics.js:489–512,541–581,966–995`.

**Düzeltme ve test** Çözümü lawMode değerine göre üretin. Üç modun her birinde ölçümle çözümü karşılaştırın. III. yasada kuvvetlerin yönlerini ve iki ayrı ivmeyi doğrulayın.

## F03 · P1 · Düşme yeniden başlayınca çözüm önceki zamanı kullanıyor

FİZ.11.1.1 ve FİZ.11.1.2'de varsayılan koşuyu 1 saniye çalıştırıp duraklatın. Yüksekliği 40 m yapın. Yerel saat simT sıfırlanıyor, ölçüm 0 s ve 0 m/s veriyor. Panel genel t değerini kullanarak 1 s, 5 m düşüş ve 10 m/s hız gösteriyor.

**Kaynak** `src/core/formula_and_sweep.js:690–708`, `src/sims/grade10/kinematics.js:611–628`, `src/sims/grade10/extra_tymm.js:773–786`, `src/core/app.js:2121–2143`.

**Düzeltme ve test** Anlık çözüm ve ölçüm için deneyin yerel saatini kullanın. Yükseklik veya ortam değişiminden hemen sonra ve bir adım ilerleyince zaman ve hızı karşılaştırın.

## F04 · P1 · Denizaltı yüzeye yaklaşırken çözüm ilk derinlikte kalıyor

FİZ.9.3.5-zengin için başlangıç derinliği 10 m, doluluk %0, yoğunluk 1.025 kg/m³ olsun. 600 adım sonunda model 1,15 m derinlik ve 8,03 kN kaldırma kuvveti verirken panel 10 m ve 10,06 kN gösteriyor. Panel mevcut olmayan depthNow alanını arayıp ilk değere dönüyor. Model curDepth alanını güncelliyor.

**Kaynak** `src/core/formula_and_sweep.js:2925–2956`, `src/sims/grade9/enrichment_tymm.js:70–92,795–815`.

**Düzeltme ve test** Güncel derinliği ve modelin evalBallastAt hesabını paylaşın. Tam batma, kısmi batma ve dipteki kuvvetleri karşılaştırın.

## F05 · P2 · Sahne değişiyor, çözüm konusu değişmiyor

FİZ.9.1.1 “Yıldırım ve Gök Gürültüsü” sahnesinde 3 km için sesin ulaşma süresi 8,75 s iken çözüm güneş panelinin bağıl ışınımını 0,521 hesaplıyor. FİZ.9.1.4'te MTA seçilince 5 km derinlikte ölçülen 1,92 s yerine panel 200 km radar menzilini ve 1,333 ms süreyi açıklıyor.

**Kaynak** `src/core/formula_and_sweep.js:2217–2229,2274–2286`, `src/sims/grade9/heat_science.js:315–340`, `src/sims/grade9/extra_tymm.js:2205–2220`.

**Düzeltme ve test** sceneIdx ve center üzerinden etkin sahnenin denklemini seçin. Sahneye uygun çözüm yoksa yalnızca geçerli ölçümleri gösterin. Tüm sahnelerde etkin değişkenleri ve birimleri sınayın.

## F06 · P2 · Altı önayar kaydırıcıyla aynen girilemiyor

Önayar düğmesi ham değeri duruma ve yazılı etikete aktarıyor. HTML kaydırıcısının adımları bu değerleri içermiyor. Örneğin “Yetişme Anı” 16 m gerektiriyor, kaydırıcı 15 ve 20 m arasında başka değer sunmuyor.

| Kaynak (src/sims altında) | Önayar değeri | Adım |
|---|---|---|
| grade10/enrichment_tymm_extra.js:143,152–153 | 16 ve 24 m | 5 m |
| grade11/support_tymm.js:403,410 | 25 N | 2 N |
| grade11/enrichment_tymm.js:219,223 | 58 km/h | 5 km/h |
| grade12/extra_tymm.js:1842,1846 | −0,35 m | 0,02 m |
| grade12/support_tymm.js:1460,1466 | 5,7 V | 0,2 V |

**Düzeltme ve test** `src/core/app.js:2272–2314,2437–2455` ile bağlanan bu denetimlerin adımını hassaslaştırın. Her sayısal önayar için (değer − minimum) / adım oranının tolerans içinde tam sayı olduğunu sınayın. Özellikle 8 saniyede yetişme örneğini koruyun.

## F07 · P2 · Gelişmiş ekrandaki sorular gizli değişkenleri istiyor

FİZ.12.1.3 “2. Gelişmiş / Karşılaştırma” ekranında ilk dinamik soru seti m₁ değerini 1,5 kg'dan 4,5 kg'a ve v₁ değerini −2,5 m/s'den 3 m/s'ye değiştirmeyi istiyor. İki denetim de yalnız Temel Keşif ekranında. Soru üretimi visibleWhen koşuluna bakıyor, screen alanını atlıyor.

**Kaynak** `src/core/socratic_missions.js:2495–2498,3278–3292`, `src/core/app.js:2241–2247`, `src/sims/grade12/mechanics.js:517–529`.

**Düzeltme ve test** Soru üretimiyle kontrol panelinde aynı görünürlük koşulunu kullanın. Her ekran için generateYksQuestionsForSim çıktısındaki kontrolün erişilebilir olduğunu sınayın.

## F08 · P2 · Vinç çalıştırılmadan tamamlama rozeti alınabiliyor

FİZ.10.2.2'de 1.100 kg, 20 m ve 30.000 W seçip başlangıçta ölçüm kaydedin. Anlık iş 0 kJ iken görev denetimi başarı döndürüyor. Hesaplanan 215,82 kJ ve 7,19 s öngörüsü, kaldırmanın tamamlandığına kanıt sayılıyor.

**Kaynak** `src/core/socratic_missions.js:366–381,2934–2952`, `src/core/app.js:2602–2609`, `src/sims/grade10/extra_tymm.js:1375–1404`.

**Düzeltme ve test** Görevin “tamamla” koşulu için deneyin bitmesini ve gerçekleşen iş ile süreyi denetleyin. Başlangıç ve yarı yoldaki kayıtlar başarısız, hedefteki kayıt başarılı olmalı.

## F09 · P2 · Eğik atış görevi istenen ayarlardan sapmayı kabul ediyor

FİZ.11.1.3-egik görevinde 0 m ve 45° isteniyor. 20 m/s, 0,5 m ve 46° girildiğinde görev doğru kabul ediyor. Her iki sapma da tam bir kaydırıcı adımı. Yükseklik değiştiğinde 45° için belirtilen maksimum menzil gerekçesi de geçerliliğini kaybediyor.

**Kaynak** `src/core/socratic_missions.js:138–150`, `src/sims/grade11/projectiles.js:1250–1251`.

**Düzeltme ve test** Sayısal yuvarlama dışında sapma kabul etmeyin. 0 m ve 45° başarılı olmalı. Yalnızca yüksekliği 0,5 m veya açıyı 46° yapmak başarısız olmalı.
