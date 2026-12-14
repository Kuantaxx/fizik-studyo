# Serbest laboratuvar, keşif ve 3B mekânlar

İnceleme 13 Aralık 2026 tarihli çalışma dizinini esas alır. Satırlar proje köküne göredir. P1 bulguları ölçümü, sonucu veya deneyin temel işlevini etkiliyor. P2 bulguları belirli akışlarda öğrenciyi yanıltıyor ya da deneyi tekrarlamayı zorlaştırıyor.

## Kapsam ve kanıt

- 174 deneyin her biri için aynı kodda bir serbest laboratuvar önayarı bulundu. Başlangıç verileri `validateWorkshopFile` denetiminden geçti. Bu kontrol her özel düzeneğin kaydedilip geri açıldığını garanti etmez.
- Yerel Three.js ile 174 deneyin varsayılan ilk ekranında kurulum ve bir güncelleme çalıştırıldı. Sahne nesnelerinin dönüşüm matrisleri sonluydu. Node denemesinde DOM, tuval, kamera ve malzeme işlevlerinin bir bölümü taklit edildi. GPU çıktısı, dokunma ve gerçek cihaz performansı bu denemede ölçülmedi.
- Müzedeki 50 kişi için her iki ses dosyası da mevcut. 12 hazine avı hedefi kişi listesinde bulundu. İçeriklerin tamamı dinlenmedi.
- L01–L06 için hesap fonksiyonları Node ile çalıştırıldı. Arayüz sonuçları, çizim ve düğme koşulları kaynak kodundan izlendi. L09–L10 hedefleri katalogla karşılaştırıldı. Bunlar ekran görüntüsüne dayalı tarayıcı testleri değildir.
- Fizik uzmanı ve ekip lideriyle ortak önerimiz, grafik ve ölçüm için aynı hesap fonksiyonunu kullanmak. Tek kaynaklı bir eğride nokta ve eğri aynı değeri vermeli. Hesap ayrıca bağımsız bir örnekle kontrol edilmeli. Zaman serilerinde her örnek ilgili elemanın kimliğini ve o andaki değerini taşımalı.

## P1 bulguları

### L01 · RC boşalması düşük kare hızında enerji üretiyor

`src/core/sandbox_lab.js:488–491,754–759,5852–5855,5876–5877` ve `src/core/sandbox_curriculum_presets.js:1927–1942`.

Araç verimliliği önayarında 16 V yüklü kondansatör iki pasif kola boşalıyor. 25 kare/s hızında gerilim sırasıyla −21,26, +28,24, −37,52 ve +40 V oluyor. Ardından işaret değiştirerek ±40 V sınırında kalıyor. 60 kare/s hızında ilk adımda +0,48 V kalıyor. Bu devrede gerilim sıfıra doğru monoton azalmalı. Açık Euler adımı doğrudan kare süresini kullanıyor. Sınırlandırma kararsızlığı gizliyor.

Öneri, kondansatörü kararlı bir örtük zaman adımı ile devre denklemine katmak. 25, 30 ve 60 kare/s ile ortak zamanlardaki sonuçları analitik RC çözümüyle karşılaştırın. Dış kaynaksız boşalmada enerji artmamalı.

### L02 · Yüklü kondansatörlü hazır devrelerde kayıt ve grafik kapalı

`src/core/sandbox_lab.js:4699–4713,4794–4802,5055–5064` ve `src/core/sandbox_curriculum_presets.js:1927–1942,2161–2174`.

Yarı ömür önayarında 16 V yüklü kondansatörün gerilimi 16 ms sonunda 14,58 V oluyor. Çözücü hata bildirmiyor. Pil veya akım kaynağı bulunmadığı için ölçüm işlevi boş dönüyor. Voltmetre seçildiğinde de kayıt devre dışı kalıyor ve grafik temizleniyor. Araç verimliliği önayarı da aynı koşula takılıyor.

Seçili elemanın geçerli ölçümünü önce değerlendirin. Kaynak denetimini yalnızca kaynak akımına uygulayın. Her iki önayarda ilk ve ikinci gerilim örneğinin günlüğe yazılmasını sınayın.

### L03 · Kondansatör grafiğinde geçmiş değerler son gerilimle değişiyor

`src/core/sandbox_lab.js:4701–4713,4813–4819,4865–4873`.

Pil, direnç ve kondansatör içeren devrede kondansatörü seçin. L02 koşulu pil sayesinde geçilir. Geçmişteki her zaman için aynı güncel `sel.vc` kullanıldığından çizgi yatay kalır. Örneğin 1, 3, 5 V dizisi son karede 5, 5, 5 V olur. Kondansatör seçiliyken kayıt da kaynak akımına düşer.

Örnekleme anında gerilimi volt cinsinden, eleman kimliğiyle saklayın. Eleman değişince geçmişleri ayırın. İki kondansatörle geçmiş değerlerin korunmasını sınayın.

### L04 · Fotoelektrik grafiği her metalde sodyumun iş fonksiyonunu kullanıyor

`src/core/sandbox_experiments.js:90,108–109` ve `src/core/sandbox_lab.js:4495,4607–4614,5028–5040`.

Çinko, 400 nm ve 0 V seçin. Hesapta iş fonksiyonu 4,30 eV, fotoakım sıfır ve elektron çıkışı yok. Grafik katot dizisini nesne olarak okuyup başlığa “undefined” ve 2,28 eV yazıyor. Eğri yaklaşık 0,82 eV kinetik enerji gösteriyor. Ayrıca ilk ışık kaynağı, seçilen tüpe bağlı olmayabilir.

Katot adını ve iş fonksiyonunu aynı diziden alın. Ölçümle aynı tüp ve ışık kaynağını seçin. Dört metalde eşik altı ve üstü dalga boylarını sınayın.

### L05 · Alan grafiği sıfır akımda bile alan gösteriyor

`src/core/sandbox_lab.js:2239–2274,4388–4391,4961–4982`.

Tek telde akımı 0 A yapıp probu 40 piksel yani 1 m öteye yerleştirin. Hesaplanan alan 0 µT iken eğri akımı en az 1 A kabul ederek 0,2 µT verir. Aynı tel bağıntısı mıknatıs için de kullanılıyor. Sıfır yükte elektrik grafiği de en az 1 µC varsayıyor.

Seçili kaynak ile prob doğrultusunda gerçek alan fonksiyonunu örnekleyin. Tek kaynağın eğrisi ile birden fazla kaynağın bileşkesini ayırt edin. Sıfır akımı, sıfır yükü ve eksen üzerinde mıknatıstan iki kat uzaklaşınca alanın sekizde bire inmesini sınayın.

## P2 bulguları

### L06 · Isı grafiği başlangıçta başka bir deneyi gösteriyor

`src/core/sandbox_lab.js:4731,4813–4819,4985–5007` ve `src/core/sandbox_heat.js:29–49,122–173`.

Duraklatılmış önayarda üç farklı zaman örneği oluşmadan grafiği açın. Isıtma 85 °C, soğuma 78 °C, buz 40 °C ile başlıyor. Eğri durum nesnesinde bulunmayan alanları okuyup 22 °C varsayıyor. Buz için yükselen ısınma eğrisi çiziyor. Üç örnekten sonra gerçek seriye geçiliyor.

Başlangıç eğrisinde `readHeat(state,t).waterTemp` kullanın. Dört modda t=0 ve t=10 s değerlerini ölçümle karşılaştırın.

### L07 · Paralel ışında lazerin konumu cisim uzaklığı sayılıyor

`src/core/sandbox_lab.js:1209–1238,3196–3205,4931–4949`.

“Odak ve görüntü ekranı” önayarında paralel ışınlar mercekten 1,25 m ötedeki ekranda odaklanır. Grafik lazer gövdesini 2,75 m uzaktaki noktasal cisim gibi kullanır ve görüntü uzaklığını 2,29 m gösterir. Gerçek cisim elemanı ise aranan türler arasında değildir.

Paralel demeti sonsuzdaki cisim olarak ele alın veya sonlu cisim işaretçisini kaldırın. Lazeri eksen boyunca hareket ettirince odak uzaklığı değişmemeli.

### L08 · Başa al düğmesi yalnızca bazı durumları geri yüklüyor

`src/core/sandbox_lab.js:757–759,2081–2093,5105–5123,5801–5813,6248`.

Yarı ömür önayarında bir adım ilerleyip “Başa al”ı seçin. Saat sıfırlanıyor, kondansatörün ilk 16 V değeri geri gelmiyor. Hareketli dalga kaynağında da konum ve yansıma sonrası hız yönü korunuyor. Aynı başlangıcı yeniden üretmek zorlaşıyor.

Başlatmadan önce dinamik durumu saklayın. Geri sarınca seçili düzeneği ve kullanıcı ayarlarını koruyarak dinamik alanları geri yükleyin. İki ardışık koşunun ilk adımlarını karşılaştırın.

### L09 · Keşif düğmelerinin başlığı ile açılan deney farklı

`src/core/home_discovery_core.js:2061–2062,2343,3058,3245–3246,3260–3261,3511,4074` ve `src/core/home_discovery_studio.js:204–216`.

| Düğme | Katalog kodu | Açılan konu |
|---|---|---|
| Doğayı boz → Madde Dalgaları ve Belirsizlik | FİZ.12.4.4 | Yarı İletkenler ve Işık Diyodu |
| Düello → Atom modelleri ve tayf | FİZ.12.4.1 | Siyah Cisim Işıması ve Planck |
| Düello → Kepler yasaları ve kütleçekim | FİZ.12.2.1 | Yay Sabiti Deneyi |

Üç kod da geçerli olduğundan eksik hedef denetimi bu hatayı bulmaz. Öğretim açısından uygun deney seçilmeli ve bağlantı adı katalogdan üretilmeli. Doğrudan karşılık yoksa ilişki açıklanmalı ya da bağlantı kaldırılmalı. Testte düğme metni ve açılan deney başlığı birlikte kontrol edilmeli.

### L10 · Şehirde sekiz benzersiz deney kodu listelerden sessizce düşüyor

`src/core/home_city_webgl.js:120,132,314–325,1122–1125` ve `src/core/city_webgl/` altındaki dosyalar.

| Dosya ve satırlar | Eşleşmeyen kodlar |
|---|---|
| sandbox_lab_3d.js 41, 52, 74, 399–402, 600–603 | FİZ.12.1.7-bhh, FİZ.11.1.11-konik, FİZ.11.3.8-dispersiyon, FİZ.10.2.4-yay |
| tua_mission_center_3d.js 84, 117, 153, 834–836, 1173–1176 | FİZ.12.1.6-kepler, FİZ.12.3.5-doppler, FİZ.12.4.7-bohr |
| ty100_pavilion_3d.js 414, 443, 5827–5828 | FİZ.9.4.2-genlesme, FİZ.12.1.6-kepler |

L09'dan farklı olarak burada hedef bulunmadığı için bağlantı oluşturulmuyor. Örneğin sarkaç tezgâhında üç koddan yalnızca biri doğrudan eşleşiyor. `canonicalSimCode` konik sarkacı FİZ.11.1.9-konik, dispersiyonu FİZ.11.3.8 olarak çözüyor. Dispersiyon hedefi aynı listede zaten bulunduğundan tekrarları ayıklayın. Kalan altı hedefi öğretim içeriğine göre eşleyin ya da listeden çıkarın. Tüm istasyonları katalogla otomatik karşılaştırın.

### L11 · Hazır devre direnci denetimin aralığı dışında

`src/core/sandbox_curriculum_presets.js:2161–2167` ve `src/core/sandbox_lab.js:3995–4014,4149–4152`.

Yarı ömür modelinde direnç 180 Ω. Kaydırıcı en çok 100 Ω kabul ediyor. Etiket ilk açılışta 180 Ω yazsa da kaydırıcı uçta ve değiştirilince aynı denetimle 180 Ω değerine dönülemiyor. Aralığı önayarlarla uyumlu hale getirin. Her önayar değerinin denetimle yeniden seçilebildiğini sınayın.

## Sayısal tekrar

Proje kökünde Node ile aşağıdaki salt okunur örnekler tekrarlanabilir.

```sh
node --input-type=module <<'JS'
import {buildCurriculumPreset as build} from './src/core/sandbox_curriculum_presets.js'
import {solveCircuitMNA,sampleFieldsAt} from './src/core/sandbox_lab.js'
import {photoelectricSignal} from './src/core/sandbox_experiments.js'
import {configureHeat,readHeat} from './src/core/sandbox_heat.js'
for (const [id,dt] of [['FİZ.12.2.6-zengin',.04],['FİZ.12.2.6-zengin',1/60],['FİZ.12.4.8-radyoaktivite',.016]]) {
  const c=build(id)
  console.log(id,dt,Array.from({length:6},()=>{
    solveCircuitMNA(c,dt)
    return c.components[0].vc
  }))
}
console.log(photoelectricSignal({metal:'zinc',voltage:0},[{intensity:100,wavelength:400}]))
console.log(sampleFieldsAt({items:[{type:'wire',current:0,x:0,y:0}]},40,0))
for(const mode of ['heating','cooling','ice','exchange'])
  console.log(mode,[0,10].map(t=>readHeat(configureHeat({},mode),t).waterTemp))
JS
```
