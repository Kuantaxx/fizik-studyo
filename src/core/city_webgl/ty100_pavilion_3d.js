/**
 * TYMM Fizik Şehri interactive Türkiye Yüzyılı Teknoloji Merkezi.
 * The gallery combines walkable exhibits, educational GLB models and physics demonstrations.
 */
import { NEW_TY100_PROJECTS } from './ty100_new_exhibits.js';
import { createVersionedStorage } from './city_store.js';
import {
  TY100_CATEGORIES,
  TY100_CHALLENGES,
  TY100_COMPARISONS,
  evaluateTy100Challenges,
  buildComparisonHtml,
  buildProjectChartSvg,
  createTy100PhysicsOverlays
} from './ty100_interactive_kit.js';
import { mergeStaticSubtree } from './perf_optimizer.js';
import { loadCityGLB } from './postfx_and_glb.js';
import { createInteriorGameEnhancer, readInteriorGamepad } from './interior_game_enhancer.js';
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import { getThree } from '../three_loader.js';
import { pickBestTurkishVoice, toSpokenTurkish } from '../turkish_narrator.js';

const G_ACCEL = 10;
const AUDIO_RATES = Object.freeze([0.85, 1, 1.15]);

function resolveTy100AssetUrl(relPath) {
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || '';
    if (base) return new URL(relPath, base).href;
  } catch (_) {}
  return relPath;
}

function resolveTy100AudioUrl(voiceKey, itemId) {
  const folder = voiceKey === 'ahmet' ? 'ahmet' : 'emel';
  return resolveTy100AssetUrl(`assets/audio/ty100/${folder}/${itemId}.mp3`);
}

const commonsPhoto = (filename) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(filename.replaceAll(' ', '_'))}`;

const TY100_PHOTO_META = Object.freeze({
  togg: Object.freeze({
    src: 'assets/ty100/photos/togg.jpg',
    posX: 0.42,
    posY: 0.54,
    cssPos: '42% 54%',
    credit: 'Alexander-93',
    license: 'CC BY-SA 4.0',
    source: commonsPhoto('Togg T10X IAA 2025 DSC 1648.jpg'),
    caption: 'Togg T10X — Doğuştan elektrikli yerli SUV'
  }),
  kaan: Object.freeze({
    src: 'assets/ty100/photos/kaan.jpg',
    posX: 0.50,
    posY: 0.48,
    cssPos: '50% 48%',
    credit: 'Dimir',
    license: 'CC BY-SA 4.0',
    source: commonsPhoto('IMG-TAI-TFX.jpg'),
    caption: 'MMU KAAN — Beşinci nesil millî muharip uçak'
  }),
  kizilelma: Object.freeze({
    src: 'assets/ty100/photos/kizilelma.jpg',
    posX: 0.48,
    posY: 0.54,
    cssPos: '48% 54%',
    credit: 'Erişim',
    license: 'CC BY-SA 4.0',
    source: commonsPhoto('Teknofest İstanbul 2023.jpg'),
    caption: 'Bayraktar Kızılelma — İnsansız savaş uçağı'
  }),
  anadolu: Object.freeze({
    src: 'assets/ty100/photos/anadolu.jpg',
    posX: 0.50,
    posY: 0.56,
    cssPos: '50% 56%',
    credit: 'Adem',
    license: 'CC BY-SA 4.0',
    source: commonsPhoto('TCG Anadolu (L-400) on the Bosphorus.jpg'),
    caption: 'TCG Anadolu (L-400) — İstanbul Boğazı geçişi'
  }),
  akkuyu: Object.freeze({
    src: 'assets/ty100/photos/akkuyu.jpg',
    posX: 0.50,
    posY: 0.50,
    cssPos: '50% 50%',
    credit: 'Rosatom Digital Press Office',
    license: 'CC BY 4.0',
    source: commonsPhoto('Akkuyu Nuclear Power Plant.jpg'),
    caption: 'Akkuyu Nükleer Güç Santrali — Gülnar, Mersin'
  }),
  canakkale: Object.freeze({
    src: 'assets/ty100/photos/canakkale.jpg',
    posX: 0.50,
    posY: 0.48,
    cssPos: '50% 48%',
    credit: 'Zafer',
    license: 'Kamu Malı',
    source: commonsPhoto('1915 Çanakkale Bridge 20220327.jpg'),
    caption: '1915 Çanakkale Köprüsü — 2.023 m orta açıklık'
  }),
  turksat6a: Object.freeze({
    src: 'assets/ty100/photos/turksat6a.jpg',
    posX: 0.50,
    posY: 0.48,
    cssPos: '50% 48%',
    credit: 'Kayra',
    license: 'CC BY 4.0',
    source: commonsPhoto('Türksat 6A maketi.jpg'),
    caption: 'Türksat 6A — Sergilenen uydu maketi'
  }),
  karapinar: Object.freeze({
    src: 'assets/ty100/photos/karapinar.jpg',
    posX: 0.50,
    posY: 0.50,
    cssPos: '50% 50%',
    credit: 'Fizik Laboratuvarı',
    license: 'Özgün Görsel',
    source: '',
    caption: 'Karapınar GES — Konya güneş enerjisi santrali hava görünümü'
  }),
  hurjet: Object.freeze({
    src: 'assets/ty100/photos/hurjet.jpg',
    posX: 0.52,
    posY: 0.48,
    cssPos: '52% 48%',
    credit: 'tolgaozbekcom',
    license: 'CC BY 3.0',
    source: commonsPhoto('TAI Hürjet Teknofest 2023.jpg'),
    caption: 'HÜRJET — TEKNOFEST 2023'
  }),
  gokbey: Object.freeze({
    src: 'assets/ty100/photos/gokbey.jpg',
    posX: 0.50,
    posY: 0.50,
    cssPos: '50% 50%',
    credit: 'CeeGee',
    license: 'CC BY-SA 4.0',
    source: commonsPhoto('TAI T625 Teknofest2019 (1).jpg'),
    caption: 'T625 GÖKBEY — TEKNOFEST 2019'
  }),
  tcgistanbul: Object.freeze({
    src: 'assets/ty100/photos/tcgistanbul.jpg',
    posX: 0.50,
    posY: 0.50,
    cssPos: '50% 50%',
    credit: 'Karaahmet',
    license: 'CC BY 4.0',
    source: commonsPhoto('TCG Istanbul.jpg'),
    caption: 'TCG İstanbul — İstanbul Boğazı geçişi'
  }),
  mikromobilite: Object.freeze({
    src: 'assets/ty100/photos/mikromobilite.jpg',
    posX: 0.50,
    posY: 0.55,
    cssPos: '50% 55%',
    credit: '1998alexkane · Wikimedia Commons',
    license: 'CC0 1.0',
    source: 'https://commons.wikimedia.org/wiki/File:Quantiassta%C3%9Fe_bike_lane.jpg',
    caption: 'Bisiklet yolu ve şehir içi mikromobilite şeridi'
  }),
  sifiratik: Object.freeze({
    src: 'assets/ty100/photos/sifiratik.jpg',
    posX: 0.50,
    posY: 0.55,
    cssPos: '50% 55%',
    credit: 'Peulle · Wikimedia Commons',
    license: 'CC0 1.0',
    source: 'https://commons.wikimedia.org/wiki/File:Recycling_bins_Drammen.jpg',
    caption: 'Ayrıştırılmış geri dönüşüm atık toplama üniteleri'
  }),
  surdtarim: Object.freeze({
    src: 'assets/ty100/photos/surdtarim.jpg',
    posX: 0.50,
    posY: 0.50,
    cssPos: '50% 50%',
    credit: 'W.carter · Wikimedia Commons',
    license: 'CC0 1.0',
    source: 'https://commons.wikimedia.org/wiki/File:Small_greenhouse_with_grapevines_escaping.jpg',
    caption: 'Sürdürülebilir sera ve tarımsal yetiştirme alanı'
  })
});

function getTy100PhotoMeta(id) {
  return TY100_PHOTO_META[id] || null;
}

function drawImageCover(ctx, img, x, y, w, h, posX = 0.5, posY = 0.5) {
  const iw = img?.naturalWidth || img?.width || 0;
  const ih = img?.naturalHeight || img?.height || 0;
  if (!iw || !ih || !w || !h) return false;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * posX));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * posY));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  return true;
}

function loadOptionalAssetTexture(THREE, relPath, {
  srgb = true,
  repeatX = 1,
  repeatY = 1,
  maxAniso = 4,
  clamp = false,
  registry = null,
  isDisposed = null,
  onLoaded
} = {}) {
  if (!THREE?.TextureLoader || typeof document === 'undefined') return;
  try {
    const loader = new THREE.TextureLoader();
    loader.load(
      resolveTy100AssetUrl(relPath),
      (tex) => {
        if (isDisposed && isDisposed()) {
          tex.dispose?.();
          return;
        }
        configureTexture(THREE, tex, { srgb, repeatX, repeatY, maxAniso, clamp });
        if (registry) registry.push(tex);
        if (typeof onLoaded === 'function') onLoaded(tex);
      },
      undefined,
      () => {}
    );
  } catch (_) {}
}

function polishModelMaterials(THREE, root) {
  if (!root?.traverse) return;
  const seen = new Set();
  root.traverse((obj) => {
    if (!obj?.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || seen.has(mat)) continue;
      seen.add(mat);
      if (!mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial) continue;
      const curEnv = typeof mat.envMapIntensity === 'number' ? mat.envMapIntensity : 0.78;
      if (mat.metalness >= 0.72) {
        mat.envMapIntensity = Math.min(Math.max(curEnv, 0.92), 1.16);
      } else if (mat.clearcoat && mat.clearcoat > 0.25) {
        mat.envMapIntensity = Math.min(Math.max(curEnv, 0.76), 0.96);
        if (THREE.MeshPhysicalMaterial && mat.isMeshPhysicalMaterial && typeof mat.clearcoatRoughness === 'number') {
          mat.clearcoatRoughness = Math.max(Math.min(mat.clearcoatRoughness, 0.24), 0.12);
        }
      } else if (mat.roughness <= 0.36) {
        mat.envMapIntensity = Math.min(Math.max(curEnv, 0.66), 0.84);
      } else {
        mat.envMapIntensity = Math.min(curEnv, 0.50);
      }
      mat.needsUpdate = true;
    }
  });
}


const TY100_OVERVIEW_STORY = Object.freeze({
  id: 'overview',
  title: 'Türkiye Yüzyılı Teknoloji Merkezi',
  accent: '#e8c987',
  narration: 'Türkiye Yüzyılı Teknoloji Merkezine hoş geldiniz. Bu salonda on yedi projeyi inceleyebilirsiniz. Girişe yakın sergilerde Sürdürülebilir Tarım, Mikromobilite ve Sıfır Atık uygulamalarıyla tanışabilirsiniz. İlerledikçe ulaşım, uzay, havacılık, denizcilik, enerji ve altyapı örnekleri sizi karşılıyor. Bir sergi seçerek sesli anlatımı dinleyebilir ve fizik etkinliğinde değerleri değiştirebilirsiniz.',
  storySteps: Object.freeze([
    { label: 'Hoş Geldiniz', caption: 'Türkiye Yüzyılı Teknoloji Merkezinde on yedi proje bir arada.' },
    { label: 'Giriş Galerisi', caption: 'Sürdürülebilir Tarım, Mikromobilite ve Sıfır Atık durakları ana kapıya yakındır.' },
    { label: 'Ana Salon', caption: 'Ulaşım, uzay, havacılık, denizcilik, enerji ve altyapı projelerini keşfedebilirsin.' },
    { label: 'Etkileşim', caption: 'Her durakta rehberi dinleyip fizik etkinliğinde değerleri değiştirebilirsin.' }
  ])
});

export const TY100_PROJECTS = Object.freeze([
  {
    id: 'togg',
    key: '1',
    title: 'Togg T10X',
    short: 'Togg',
    category: 'mobilite',
    categoryLabel: 'Mobilite',
    year: '2023',
    formula: 'Ek = ½mv²',
    location: 'Gemlik · Bursa',
    badge: '160 kW · Elektrikli SUV',
    accent: '#0ea5e9',
    accentHex: 0x0ea5e9,
    camPos: [-2.45, 2.78, 6.45],
    camTarget: [-5.7, 1.48, 4.2],
    specs: ['Güç: 160 kW (218 BG)', 'Batarya: 52,4 / 88,5 kWh', 'Mimari: Doğuştan EV'],
    quote: 'Doğuştan elektrikli mimari, enerjiyi hareketten yeniden depolamaya taşıyan iki yönlü bir fizik döngüsüdür.',
    highlight: 'Taban şasiye bütünleşik batarya paketi ile düşük ağırlık merkezi ve Faraday–Lenz tabanlı rejeneratif frenleme.',
    summary: 'Türkiye’nin doğuştan elektrikli yerli otomobili. Tabana yayılı lityum-iyon batarya paketi ağırlık merkezini aşağı çekerek yol tutuşunu artırır; yavaşlamada elektrik motoru jeneratöre dönerek enerjiyi bataryaya aktarır.',
    physics: 'Hareket enerjisi sürat arttıkça çok hızlı büyür; rejeneratif frenlemede mekanik enerji yeniden elektrik enerjisine dönüşür.',
    narration: 'Togg T10X, Bursa Gemlik tesislerinde üretilen ve 2023 yılında yollara çıkan, Türkiye’nin doğuştan elektrikli yerli otomobilidir. 160 kilovat, yani 218 beygir güç üreten elektrik motoru ve tabana yayılan 52,4 ile 88,5 kilovatsaat batarya seçenekleri sayesinde ağırlık merkezi aşağı iner, viraj dengesi güçlenir. Yavaşlama sırasında motor jeneratör gibi çalışarak Faraday-Lenz indüksiyonuyla kinetik enerjiyi yeniden bataryaya aktarır. Kinetik enerji süratin karesiyle büyüdüğü için hız kontrolü menzili doğrudan belirler.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Bursa Gemlik’te üretilen ve 2023’te yollara çıkan 160 kW (218 BG) elektrikli yerli SUV.' },
      { label: 'Düşük Denge', caption: 'Tabana yayılı 52,4 / 88,5 kWh batarya paketi ağırlık merkezini aşağı çekip yol tutuşunu artırır.' },
      { label: 'Rejeneratif', caption: 'Yavaşlamada elektrik motoru jeneratöre dönerek kinetik enerjinin bir bölümünü bataryaya geri kazandırır.' },
      { label: 'Fizik Özeti', caption: 'Hareket enerjisi sürat arttıkça hızla büyüdüğünden sürat kontrolü menzili doğrudan belirler.' }
    ],
    simCodes: ['FİZ.11.2.9', 'FİZ.11.2.11', 'FİZ.10.2.5']
  },
  {
    id: 'kaan',
    key: '2',
    title: 'MMU KAAN',
    short: 'KAAN',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    year: '2024',
    formula: 'sin(α) = 1 / M',
    location: 'Kahramankazan · Ankara',
    badge: '5. Nesil · Çift Motor',
    accent: '#dc2626',
    accentHex: 0xdc2626,
    camPos: [-2.35, 2.94, 0.58],
    camTarget: [-5.9, 1.84, 0.0],
    specs: ['İlk Uçuş: 21 Şubat 2024', 'İtki: Çift Art Yakıcılı', 'Gövde: Düşük RKA'],
    quote: 'Ses hızının ötesinde geometri yalnızca rüzgârı değil, radar ve basınç dalgalarını da yönlendirir.',
    highlight: 'Düşük radar kesit alanlı kırımlı gövde, gövde içi silah yuvaları ve çift art yakıcılı süpersonik platform.',
    summary: 'TUSAŞ tarafından geliştirilen ve ilk uçuşunu 21 Şubat 2024’te gerçekleştiren çift motorlu millî muharip uçak. Eğimli ikiz kuyruk ve köşeli gövde hatları radar kesit alanını küçültürken yüksek manevra kabiliyeti hedefler.',
    physics: 'İrtifa yükseldikçe hava yoğunluğu ve ses hızı düşer; ses hızı aşıldığında basınç dalgaları uçağın arkasında daralan bir şok konisinde birleşir.',
    narration: 'Millî Muharip Uçak KAAN, TUSAŞ tarafından geliştirilen ve ilk uçuşunu 21 Şubat 2024 tarihinde gerçekleştiren çift motorlu beşinci nesil savaş uçağıdır. Dışa eğimli ikiz kuyrukları, gövde içine gizlenen silah yuvaları ve kırımlı köşeli hatları radar kesit alanını küçültür. Uçak yükseldikçe hava yoğunluğu ve ses hızı azalır. Ses hızı aşıldığında, yani Mach sayısı biri geçtiğinde basınç dalgaları, sinüs alfa eşittir bir bölü Mach açılı konik bir şok cephesinde birleşir.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'TUSAŞ tarafından geliştirilen ve 21 Şubat 2024’te ilk uçuşunu yapan çift motorlu 5. nesil uçak.' },
      { label: 'Düşük RKA', caption: 'Eğimli ikiz kuyruk ve kırımlı gövde yüzeyleri gelen radar dalgalarını farklı yönlere saptırır.' },
      { label: 'Şok Konisi', caption: 'İrtifa arttıkça ses hızı düşer; Mach > 1 olduğunda basınç dalgaları konik şok cephesinde birleşir.' },
      { label: 'Fizik Özeti', caption: 'Uçuş hızı ses hızının üzerine çıktıkça şok konisinin açısı belirgin biçimde daralır.' }
    ],
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.12.1.3', 'FİZ.10.4.6-ses']
  },
  {
    id: 'kizilelma',
    key: '3',
    title: 'Bayraktar Kızılelma',
    short: 'Kızılelma',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    year: '2022',
    formula: 'FK = ½ρv²·A·CL',
    location: 'İstanbul · Baykar',
    badge: 'Jet İnsansız Savaş Uçağı',
    accent: '#f97316',
    accentHex: 0xf97316,
    camPos: [-2.45, 2.88, -1.98],
    camTarget: [-5.7, 1.8, -4.2],
    specs: ['İlk Uçuş: 14 Aralık 2022', 'Konfigürasyon: Kanard-Delta', 'Görev: Kısa Pist / LHD'],
    quote: 'Kanat üzerindeki ince bir açı değişimi, kısa bir güverteden gökyüzüne açılan kaldırma dengesini belirler.',
    highlight: 'Kanard-delta kontrol geometrisi sayesinde yüksek manevra çevikliği ve kısa pistli gemi görev uyumu.',
    summary: 'İlk uçuşunu 14 Aralık 2022’de yapan jet motorlu insansız muharip hava aracı. Ön kanard yüzeyleri ve delta kanat geometrisi kısa pistli gemilerden kalkış ve çevik yatış-yunuslama kontrolü için tasarlanmıştır.',
    physics: 'Hücum açısı ve hava sürati arttıkça kanat alt-üst basınç farkından doğan taşıma kuvveti büyür.',
    narration: 'Bayraktar Kızılelma, Baykar tarafından geliştirilen ve ilk uçuşunu 14 Aralık 2022 tarihinde yapan jet motorlu insansız muharip hava aracıdır. Ön kanard yüzeyleri ile kırpık delta kanat geometrisi, uçağa yüksek çeviklik ve kısa pistli gemilerden kalkış kabiliyeti kazandırır. Uçuşta hava sürati ve hücum açısı arttıkça kanat alt ve üst yüzeyi arasındaki basınç farkından doğan taşıma kuvveti büyür; ancak hücum açısı kritik sınırı aşarsa akım ayrılarak tutunma kaybı riski doğar.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Baykar tarafından geliştirilen ve 14 Aralık 2022’de ilk uçuşunu yapan jet insansız savaş uçağı.' },
      { label: 'Kanard-Delta', caption: 'Ön kanard yüzeyleri kırpık delta kanatla birlikte çalışarak çevik yunuslama kontrolü sağlar.' },
      { label: 'Taşıma Gücü', caption: 'Sürat ve hücum açısı arttıkça kanat alt-üst basınç farkı büyüyerek FK taşıma kuvvetini artırır.' },
      { label: 'Kritik Sınır', caption: 'Hücum açısı kritik değeri aştığında hava akımı yüzeyden ayrılır ve stall (tutunma kaybı) riski doğar.' }
    ],
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.9.3.7', 'FİZ.11.1.8']
  },
  {
    id: 'anadolu',
    key: '4',
    title: 'TCG Anadolu',
    short: 'Anadolu',
    category: 'denizcilik',
    categoryLabel: 'Denizcilik',
    year: '2023',
    formula: 'G = ρ · Vb · g',
    location: 'Tuzla · İstanbul',
    badge: '231 m · ~27.436 ton',
    accent: '#0284c7',
    accentHex: 0x0284c7,
    camPos: [2.45, 2.86, 6.45],
    camTarget: [5.7, 1.46, 4.2],
    specs: ['Borda: L-400 · 231 m', 'Rampa: 12° Ski-Jump', 'Deplasman: ~27.436 t'],
    quote: 'Yirmi yedi bin tonluk çeliği yüzeyde tutan sır, gövdenin ittiği deniz suyunun sessiz ağırlığıdır.',
    highlight: '231 m çok maksatlı uçuş güvertesi, 12° eğimli ski-jump rampası ve farklı deniz yoğunluklarına göre draft dengesi.',
    summary: '2023’te hizmete giren 231 metre uzunluğundaki çok maksatlı amfibi hücum gemisi. Baş kısmındaki 12° eğimli ski-jump rampası hava araçlarının kısa güvertede tırmanma açısı kazanmasına yardımcı olur.',
    physics: 'Arşimet ilkesine göre geminin batma derinliği, yer değiştiren deniz suyunun ağırlığı geminin ağırlığına eşitlenene dek artar.',
    narration: 'TCG Anadolu, 2023 yılında hizmete giren, L-400 borda numaralı, 231 metre uzunluğunda ve yaklaşık 27 bin 436 ton deplasmanlı çok maksatlı amfibi hücum gemisidir. Baş bölümündeki 12 derece eğimli ski-jump rampası, hava araçlarının kısa uçuş güvertesinde hızla tırmanma açısı kazanmasına yardımcı olur. Geminin suda dengeye gelmesini Arşimet ilkesi belirler: yer değiştiren deniz suyunun ağırlığı gemi ağırlığına eşitlenene dek gövde batar; bu yüzden daha tuzlu ve yoğun olan Akdeniz’de gemi biraz daha az batar.',
    storySteps: [
      { label: 'Genel Bakış', caption: '2023’te hizmete giren L-400 borda numaralı, 231 m uzunluk ve ~27.436 ton deplasmanlı amfibi gemi.' },
      { label: 'Ski-Jump', caption: 'Baş kısımdaki 12° eğimli rampa, hava araçlarının kısa pistte yukarı yönlü hız bileşeni kazanmasını sağlar.' },
      { label: 'Arşimet', caption: 'Gemi ağırlığı, yer değiştiren deniz suyunun kaldırma kuvvetine (ρ·Vb·g) eşit olunca denge kurulur.' },
      { label: 'Deniz Farkı', caption: 'Akdeniz daha tuzlu ve yoğun olduğu için aynı yükte geminin batan hacmi ve draftı azalır.' }
    ],
    simCodes: ['FİZ.9.3.5', 'FİZ.9.3.6', 'FİZ.9.3.2']
  },
  {
    id: 'akkuyu',
    key: '5',
    title: 'Akkuyu NGS',
    short: 'Akkuyu',
    category: 'enerji',
    categoryLabel: 'Enerji',
    year: 'VVER-1200',
    formula: 'η = Pe / Pt ≈ %37,5',
    location: 'Gülnar · Mersin',
    badge: '4 × 1.200 MWe · VVER-1200',
    accent: '#10b981',
    accentHex: 0x10b981,
    camPos: [2.35, 2.94, 0.58],
    camTarget: [5.9, 1.56, 0.0],
    specs: ['Kurulu Güç: 4.800 MWe', 'Tip: 4 × VVER-1200', 'Üretim: Baz Yük Enerji'],
    quote: 'Atom çekirdeğindeki düzenli ısı, kapalı buhar çevrimiyle milyonlarca hanenin sürekli ışığına dönüşür.',
    highlight: '4 × 1.200 MWe VVER-1200 basınçlı su reaktörü ile hava koşullarından bağımsız baz yük elektrik üretimi hedefi.',
    summary: 'Türkiye’nin ilk nükleer güç santrali projesi. Dört VVER-1200 basınçlı su reaktörü devreye alındığında toplam 4.800 MWe kurulu güçle kesintisiz baz yük elektrik üretimi hedeflenir.',
    physics: 'Uranyum çekirdeklerinin kontrollü fisyonu ısı üretir; buhar türbini–alternatör zinciriyle ısıl enerjinin ~%37,5’i elektriğe dönüştürülür.',
    narration: 'Mersin Gülnar’da inşa edilen Akkuyu Nükleer Güç Santrali, Türkiye’nin ilk nükleer elektrik üretim projesidir. Dört adet VVER-1200 basınçlı su reaktörü devreye alındığında toplam 4 bin 800 megavat elektrik kurulu güçle hava koşullarından bağımsız, kesintisiz baz yük enerji üretimi hedeflenir. Çekirdek içindeki kontrollü uranyum fisyonu yüksek ısı açığa çıkarır; kapalı devre buhar üreteci, türbin ve alternatör zinciriyle ısıl enerjinin yaklaşık yüzde 37,5’i elektriğe dönüştürülür.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Mersin Gülnar’da inşa edilen, 4 × VVER-1200 üniteli Türkiye’nin ilk nükleer güç santrali.' },
      { label: 'Fisyon Isısı', caption: 'Çekirdekteki kontrollü uranyum fisyonu yüksek sıcaklıkta basınçlı su döngüsünü besler.' },
      { label: 'Buhar Çevrimi', caption: 'İkincil devrede üretilen buhar türbini ve alternatörü döndürerek mekanik enerjiyi elektriğe çevirir.' },
      { label: 'Verim & Güç', caption: 'Isıl gücün yaklaşık %37,5’i elektriğe dönüşür; dört ünitede hedef toplam 4.800 MWe güçtür.' }
    ],
    simCodes: ['FİZ.12.4.8', 'FİZ.11.2.12', 'FİZ.11.2.13-iletim']
  },
  {
    id: 'canakkale',
    key: '6',
    title: '1915 Çanakkale Köprüsü',
    short: 'Çanakkale',
    category: 'altyapi',
    categoryLabel: 'Altyapı',
    year: '2022',
    formula: 'H = wL² / 8f',
    location: 'Lapseki – Gelibolu',
    badge: '2.023 m Açıklık · 318 m Kule',
    accent: '#b91c1c',
    accentHex: 0xb91c1c,
    camPos: [2.45, 2.96, -1.98],
    camTarget: [5.7, 1.66, -4.2],
    specs: ['Orta Açıklık: 2.023 m', 'Kule Yüksekliği: 318 m', 'Açılış: 18 Mart 2022'],
    quote: 'İki kıta arasına gerilen parabolik çelik kablolar, tarihi simgeleyen ölçülerle statik dengeyi buluşturur.',
    highlight: '2.023 m orta açıklıkla dünyanın en uzun asma köprüsü, 318 m kırmızı kuleler ve rüzgâra dayanıklı ikiz kutu tabliye.',
    summary: '18 Mart 2022’de açılan ve 2.023 metrelik orta açıklığıyla dünyanın en uzun asma köprüsü. 318 metrelik kırmızı çelik kuleleri ve ikiz kutu aerodinamik tabliyesi Boğaz’ın güçlü rüzgârlarına göre tasarlanmıştır.',
    physics: 'Düzgün yayılı tabliye yükü parabolik ana kablolarda yatay çekme kuvveti oluşturur; kuleler ise düşey yükü temele aktarır.',
    narration: 'Lapseki ile Gelibolu’yu birleştiren 1915 Çanakkale Köprüsü, 18 Mart 2022 tarihinde açılmıştır. Cumhuriyetin yüzüncü yılını simgeleyen 2 bin 23 metrelik orta açıklığıyla dünyanın en uzun asma köprüsüdür; kırmızı çelik kuleleri ise 18 Mart’a atıfla 318 metre yüksekliğe ulaşır. Düzgün yayılı tabliye yükü parabolik ana kablolarda yatay çekme kuvveti doğurur, kuleler ise düşey yükü temele aktarır. İkiz kutu aerodinamik tabliye kesiti, Çanakkale Boğazı’nın sert rüzgârlarında kararlılık sağlar.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Lapseki ile Gelibolu’yu birleştiren köprü 18 Mart 2022 tarihinde hizmete açıldı.' },
      { label: 'Simgeler', caption: '2.023 m orta açıklık Cumhuriyetin 100. yılını, 318 m kırmızı kuleler ise 18 Mart’ı simgeler.' },
      { label: 'Kablo Dengesi', caption: 'Parabolik ana kablolar yatay gerilmeyi, kuleler ise düşey yükü güvenle temele taşır.' },
      { label: 'Rüzgâr Kesiti', caption: 'İkiz kutu aerodinamik tabliye kesiti hava geçişine izin vererek güçlü rüzgâr salınımını azaltır.' }
    ],
    simCodes: ['FİZ.12.1.2', 'FİZ.10.4.6', 'FİZ.12.1.1']
  },
  {
    id: 'turksat6a',
    key: '7',
    title: 'Türksat 6A',
    short: 'Türksat 6A',
    category: 'uzay',
    categoryLabel: 'Uzay',
    year: '2024',
    formula: 'v = √(GM / r)',
    location: 'Kahramankazan · Ankara',
    badge: '35.786 km GEO · Millî Uydu',
    accent: '#8b5cf6',
    accentHex: 0x8b5cf6,
    camPos: [-2.45, 2.88, 10.65],
    camTarget: [-5.7, 1.72, 8.4],
    specs: ['Yörünge: 35.786 km (GEO)', 'Fırlatma: 9 Temmuz 2024', 'Kanat Gücü: ~8,4 kW'],
    quote: 'Yer sabit yörüngede uydu, Dünya ile aynı açısal hızla dönerek gökyüzünde aynı noktada sabit görünür.',
    highlight: 'Türkiye’nin ilk yerli ve millî haberleşme uydusu; Kepler yasaları ve güneş kanadı enerji dönüşümüyle 42° Doğu boylamında görev yapar.',
    summary: 'TÜBİTAK UZAY, TUSAŞ, ASELSAN ve CTech iş birliğiyle geliştirilen Türkiye’nin ilk yerli haberleşme uydusu. 35.786 km irtifadaki yer sabit yörüngede Dünya’nın dönüşüyle eş zamanlı dolanır.',
    physics: 'Yörünge sürati irtifaya göre belirlenir; 35.786 km yükseklikte dolanım süresi 23 saat 56 dakikaya eşitlenerek uydu yerden sabit görünür.',
    narration: 'Türksat 6A, Türkiye’nin yerli ve millî imkânlarla geliştirilen ilk haberleşme uydusudur ve Temmuz 2024’te uzaya fırlatılmıştır. 35 bin 786 kilometre irtifadaki yer sabit yörüngede Dünya ile aynı açısal hızla döndüğü için yer istasyonlarından gökyüzünde hep aynı noktada görünür. Yörünge sürati kütleçekimi ile merkezcil ivmenin dengesinden hesaplanır; açılır güneş panelleri ise güneş ışınımını elektrik enerjisine dönüştürerek uydu sistemlerini besler.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Temmuz 2024’te fırlatılan Türkiye’nin ilk yerli ve millî haberleşme uydusu.' },
      { label: 'Yer Sabit Yörünge', caption: '35.786 km yükseklikte dolanma periyodu Dünya’nın kendi ekseni dönüşüyle (23 sa 56 dk) eşleşir.' },
      { label: 'Kepler Dengesi', caption: 'Yörünge yarıçapı büyüdükçe uydunun sürati azalır ve bir tam tur süresi uzar.' },
      { label: 'Güneş Kanatları', caption: 'Uzay boşluğunda açılan kanatlar panel eğim açısına bağlı olarak cos(θ) yasasıyla güç üretir.' }
    ],
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6', 'FİZ.12.1.1']
  },
  {
    id: 'karapinar',
    key: '8',
    title: 'Karapınar GES',
    short: 'Karapınar',
    category: 'enerji',
    categoryLabel: 'Enerji',
    year: '2023',
    formula: 'P = η · I · A · cos(θ)',
    location: 'Karapınar · Konya',
    badge: '1.350 MWp · Güneş Santrali',
    accent: '#f59e0b',
    accentHex: 0xf59e0b,
    camPos: [2.45, 2.84, 10.65],
    camTarget: [5.7, 1.56, 8.4],
    specs: ['Kurulu Güç: 1.350 MWp', 'Panel Sayısı: ~3,26 Milyon', 'Yıllık Hedef: ~3 TWh'],
    quote: 'Tek eksenli takip mekanizması, gün boyu geliş açısını küçülterek her fotondan en yüksek verimi alır.',
    highlight: 'Avrupa’nın en büyük tek sahalı güneş santrallerinden biri; fotoelektrik etki ve güneş izleme geometrisiyle yıllık ~2 milyon haneye eşdeğer temiz elektrik üretir.',
    summary: 'Konya Karapınar’da 20 milyon m² alanda kurulu 1.350 MWp gücündeki dev güneş enerjisi santrali. Güneşi izleyen paneller gün boyunca ışın geliş açısını dik tutmaya çalışır.',
    physics: 'Fotonlar yarı iletken eklemde fotoelektrik etkiyle elektron koparır; etkin ışınım I·cos(θ) ile değiştiğinden panel açısı doğrudan elektrik gücünü belirler.',
    narration: 'Konya’daki Karapınar Güneş Enerjisi Santrali, 1.350 megavat pik kurulu gücü ve 3 milyonu aşkın paneliyle Türkiye’nin yenilenebilir enerji dönüşümünün simge tesislerinden biridir. Yarı iletken güneş hücrelerine düşen fotonlar fotoelektrik etkiyle elektronları harekete geçirir ve doğru akım üretir. Güneş ışınlarının geliş açısı dikleştikçe birim alana düşen ışınım kosinüs yasasıyla artar; tek eksenli takip sistemleri bu açıyı gün boyu en verimli aralıkta tutar.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Konya Karapınar’da 1.350 MWp güce ulaşan dev fotovoltaik güneş enerjisi santrali.' },
      { label: 'Fotoelektrik', caption: 'Eşik enerjisini aşan fotonlar silisyum hücrelerde elektron-boşluk çifti oluşturarak akım başlatır.' },
      { label: 'Geliş Açısı', caption: 'Etkin ışınım I·cos(θ) ile değişir; eğim farkı sıfıra yaklaştıkça güç maksimuma çıkar.' },
      { label: 'Şebeke Akışı', caption: 'Üretilen doğru akım eviricilerle alternatif akıma çevrilip ulusal şebekeye aktarılır.' }
    ],
    simCodes: ['FİZ.12.4.3', 'FİZ.10.2.5', 'FİZ.11.2.13']
  },
  {
    id: 'hurjet',
    key: '9',
    title: 'HÜRJET',
    short: 'HÜRJET',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    year: '2023',
    formula: 'M = v / c_s',
    location: 'Kahramankazan · Ankara',
    badge: '1,4 Mach · Jet Eğitim Uçağı',
    accent: '#ef4444',
    accentHex: 0xef4444,
    camPos: [-2.45, 2.78, 14.85],
    camTarget: [-5.7, 1.56, 12.6],
    specs: ['Azami Sürat: 1,4 Mach', 'Servis Tavanı: 13.716 m', 'İlk Uçuş: 25 Nisan 2023'],
    quote: 'Ses duvarını aşan her uçuş, akışkanın sıkıştırılabilirliğiyle kurulan hassas bir dinamik basınç dengesidir.',
    highlight: 'Türkiye’nin ilk jet motorlu süpersonik eğitim ve hafif taarruz uçağı; yüksek manevra kabiliyetiyle 5. nesil pilot eğitimine köprü kurar.',
    summary: 'TUSAŞ tarafından geliştirilen, ilk uçuşunu 25 Nisan 2023’te gerçekleştiren süpersonik jet eğitim uçağı. 1,4 Mach hıza ve 45.000 ft irtifaya çıkabilir.',
    physics: 'Ses hızı irtifa ve sıcaklıkla azaldığından uçuş rejimi aynı kalsa bile gerçek hava sürati ve hava direnci değişir.',
    narration: 'TUSAŞ tarafından geliştirilen HÜRJET, Türkiye’nin ilk yerli ve millî jet motorlu süpersonik eğitim uçağıdır. 25 Nisan 2023’te ilk uçuşunu başarıyla tamamlayan HÜRJET, 1,4 Mach hıza ve yaklaşık 13.700 metre servis tavanına ulaşabilir. Yükseldikçe hava sıcaklığı ve yoğunluğu düştüğünden ses hızı da azalır; bu nedenle yüksek irtifada ses duvarını aşmak için gereken gerçek sürat deniz seviyesine göre daha düşüktür.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'TUSAŞ tasarımı 1,4 Mach süpersonik jet eğitim ve hafif taarruz uçağı.' },
      { label: 'Ses Hızı ve İrtifa', caption: 'İrtifa arttıkça hava sıcaklığı düşer ve buna bağlı olarak ses hızı da azalır.' },
      { label: 'Mach Konisi', caption: 'Ses hızı aşıldığında basınç dalgaları uçağın arkasında geriye doğru daralan bir şok konisi oluşturur.' },
      { label: 'Dinamik Basınç', caption: 'Kontrol yüzeylerindeki aerodinamik kuvvet hava yoğunluğu ve uçuş süratiyle birlikte artar.' }
    ],
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.10.4.6-ses', 'FİZ.12.1.3']
  },
  {
    id: 'gokbey',
    key: 'G',
    title: 'T625 GÖKBEY',
    short: 'GÖKBEY',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    year: '2024',
    formula: 'τ_ana + τ_kuyruk = 0',
    location: 'Kahramankazan · Ankara',
    badge: '6.050 kg · Çift Motor Helikopter',
    accent: '#14b8a6',
    accentHex: 0x14b8a6,
    camPos: [2.45, 2.78, 14.85],
    camTarget: [5.7, 1.56, 12.6],
    specs: ['Azami Kalkış: 6.050 kg', 'Ana Rotor Çapı: 13,2 m', 'Motor: 2 × TEI-TS1400'],
    quote: 'Dönen her ana rotor gövdeye zıt yönde tork uygular; gökyüzünde askıda kalmak kuyruk rotoruyla kurulan mükemmel bir tork dengesidir.',
    highlight: 'Yerli TS1400 turboşaft motorlarıyla uçan genel maksat helikopteri; zorlu iklim ve yüksek irtifa koşullarında açısal momentum dengesini sergiler.',
    summary: 'TUSAŞ tarafından geliştirilen ve TEI-TS1400 motorlarıyla güçlendirilen T625 GÖKBEY, 12 yolcu kapasiteli çok amaçlı millî helikopterdir.',
    physics: 'Ana rotor palalarının dönüşü gövdeyi ters yöne döndürmek ister; kuyruk rotorunun ürettiği yatay itki bu dönme etkisini dengeler.',
    narration: 'T625 GÖKBEY, Türkiye’nin zorlu coğrafya ve yüksek irtifa görevleri için geliştirdiği çift motorlu genel maksat helikopteridir. 5 palalı ana rotor havayı aşağı iterek kaldırma kuvveti üretirken, açısal momentumun korunumu gereği gövdeyi ters yönde döndürmeye çalışır. Kuyruk rotoru bu tepki torkunu tam olarak dengeleyerek helikopterin havada sabit yönelimde askıda kalmasını sağlar.',
    storySteps: [
      { label: 'Genel Bakış', caption: '6.050 kg kalkış ağırlığına sahip çift motorlu T625 GÖKBEY genel maksat helikopteri.' },
      { label: 'Rotor Kaldırması', caption: 'Palaların hücum açısı ve dönüş hızı arttıkça aşağı itilen hava akışı ve kaldırma kuvveti artar.' },
      { label: 'Tork Dengesi', caption: 'Ana rotorun tepki torku, kuyruk rotorunun uzun kuyruk kolu üzerinden ürettiği kuvvetle dengelenir.' },
      { label: 'Açısal Momentum', caption: 'Motor devri ve pala açısı değiştiğinde gövde ve kuyruk rotoru yeni bir dengeye oturur.' }
    ],
    simCodes: ['FİZ.12.1.1', 'FİZ.12.1.6', 'FİZ.9.3.7']
  },
  {
    id: 'tcgistanbul',
    key: 'I',
    title: 'TCG İstanbul',
    short: 'TCG İstanbul',
    category: 'denizcilik',
    categoryLabel: 'Denizcilik',
    year: '2024',
    formula: 'f_d = 2v · f₀ / c',
    location: 'Tuzla · İstanbul',
    badge: '113,2 m · İ-Sınıfı Fırkateyn',
    accent: '#3b82f6',
    accentHex: 0x3b82f6,
    camPos: [-2.45, 2.78, 19.05],
    camTarget: [-5.7, 1.56, 16.8],
    specs: ['Boy: 113,2 m · 3.100 ton', 'Hız: 29+ Knot', 'Radar: CENK-S AESA'],
    quote: 'Düşük radar kesitli eğimli gövde ve üç boyutlu AESA radar, dalga fiziğini açık denizlerde stratejik üstünlüğe dönüştürür.',
    highlight: 'MİLGEM projesinin ilk millî fırkateyni; hidrodinamik güç-hız küp yasası ve S-bant AESA radar Doppler kaymasıyla deniz fiziğini birleştirir.',
    summary: 'Ocak 2024’te envantere giren 113,2 metrelik İ-sınıfı millî fırkateyn. MİDLAS dikey atım sistemi ve CENK-S üç boyutlu radarıyla donatılmıştır.',
    physics: 'Su direnci hız arttıkça çok hızlı yükseldiğinden gereken tahrik gücü de katlanarak büyür; S-bant radar ise Doppler kaymasıyla hedef süratini ölçer.',
    narration: 'MİLGEM projesinin beşinci gemisi ve ilk millî fırkateynimiz TCG İstanbul, 113,2 metre uzunluğa ve 3.100 ton deplasmana sahiptir. Denizde sürtünme ve dalga direnci hız arttıkça hızla yükseldiği için geminin hızını iki katına çıkarmak yaklaşık sekiz kat daha fazla tahrik gücü gerektirir. Entegre direğindeki CENK-S AESA radarı ise elektromanyetik dalgaların Doppler frekans kaymasından yararlanarak hedeflerin hızını ve yönünü anlık hesaplar.',
    storySteps: [
      { label: 'Genel Bakış', caption: 'Ocak 2024’te hizmete giren 3.100 tonluk İ-sınıfı millî fırkateyn TCG İstanbul.' },
      { label: 'Su Direnci ve Güç', caption: 'Hidrodinamik sürüklenme hızla arttığından, hızı iki katına çıkarmak çok daha yüksek motor gücü gerektirir.' },
      { label: 'CENK-S AESA Radar', caption: '3 GHz elektromanyetik dalgalar hareketli hedeften yansırken Doppler frekans kaymasına uğrar.' },
      { label: 'Stealth Geometri', caption: 'Eğimli gövde panelleri gelen radar dalgalarını kaynağa geri döndürmeyip farklı açılara saçar.' }
    ],
    simCodes: ['FİZ.12.3.5', 'FİZ.10.4.6', 'FİZ.9.3.5']
  },
  ...NEW_TY100_PROJECTS
]);

const PROJECT_BY_ID = new Map(TY100_PROJECTS.map((p) => [p.id, p]));
const HALL_REAR_Z = -9.6;
const HALL_LENGTH_SCALE = 1.28;
const hallZ = (z) => HALL_REAR_Z + (z - HALL_REAR_Z) * HALL_LENGTH_SCALE;
const HALL = Object.freeze({
  halfWidth: 12.8, minZ: HALL_REAR_Z, maxZ: hallZ(30.4),
  ceilingY: 7.005, runnerWidth: 4.85, exhibitShift: 1.45
});
const ENTRY_CAM = Object.freeze({ pos: [0, 2.10, HALL.maxZ - 1.8], target: [0, 2.65, HALL.maxZ - 17.2] });
const MINIMAP_INSET = 12;

const EXHIBIT_SLOTS = Object.freeze([
  { id: 'togg',        x: -5.7, z:  4.2, rotY:  Math.PI * 0.36, side: -1, anchorY: 2.52 },
  { id: 'kaan',        x: -5.9, z:  0.0, rotY:  Math.PI * 0.50, side: -1, anchorY: 2.86 },
  { id: 'kizilelma',   x: -5.7, z: -4.2, rotY:  Math.PI * 0.64, side: -1, anchorY: 2.82 },
  { id: 'anadolu',     x:  5.7, z:  4.2, rotY: -Math.PI * 0.36, side:  1, anchorY: 2.54 },
  { id: 'akkuyu',      x:  5.9, z:  0.0, rotY: -Math.PI * 0.50, side:  1, anchorY: 2.82 },
  { id: 'canakkale',   x:  5.7, z: -4.2, rotY: -Math.PI * 0.64, side:  1, anchorY: 2.86 },
  { id: 'turksat6a',   x: -5.7, z:  8.4, rotY:  Math.PI * 0.28, side: -1, anchorY: 2.84 },
  { id: 'karapinar',   x:  5.7, z:  8.4, rotY: -Math.PI * 0.28, side:  1, anchorY: 2.58 },
  { id: 'hurjet',      x: -5.7, z: 12.6, rotY:  Math.PI * 0.24, side: -1, anchorY: 2.74 },
  { id: 'gokbey',      x:  5.7, z: 12.6, rotY: -Math.PI * 0.24, side:  1, anchorY: 2.74 },
  { id: 'tcgistanbul', x: -5.7, z: 16.8, rotY:  Math.PI * 0.22, side: -1, anchorY: 2.74 },
  { id: 'yenisakarya', x:  5.7, z: 16.8, rotY: -Math.PI * 0.29, side:  1, anchorY: 2.55 },
  { id: 'imece',       x: -7.25, z: -7.95, rotY:  Math.PI * 0.41, side: -1, anchorY: 2.65 },
  { id: 'yusufeli',     x:  7.25, z: -7.95, rotY: -Math.PI * 0.41, side:  1, anchorY: 2.62 },
  { id: 'mikromobilite', x: -5.7, z: 21.0, rotY:  Math.PI * 0.28, side: -1, anchorY: 2.58 },
  { id: 'sifiratik',     x:  5.7, z: 21.0, rotY: -Math.PI * 0.29, side:  1, anchorY: 2.70 },
  { id: 'surdtarim',     x: -5.7, z: 25.2, rotY:  Math.PI * 0.31, side: -1, anchorY: 2.62 }
].map((slot) => ({ ...slot, x: slot.x + slot.side * HALL.exhibitShift, z: hallZ(slot.z) })));

const SEA_WATERS = Object.freeze([
  { id: 'fresh', label: 'Tatlı Su', rho: 1000 },
  { id: 'black', label: 'Karadeniz', rho: 1014 },
  { id: 'marmara', label: 'Marmara', rho: 1022 },
  { id: 'med', label: 'Akdeniz', rho: 1029 }
]);

const BATTERY_PACKS = Object.freeze([
  { id: 'std', label: '52,4 kWh', kwh: 52.4, massKg: 1940 },
  { id: 'long', label: '88,5 kWh', kwh: 88.5, massKg: 2126 }
]);

/** Computes kinetic energy and regenerative braking recovery for Togg T10X. */
export function computeToggMetrics(speedKmh, regenPct, packId = 'long') {
  const pack = BATTERY_PACKS.find((b) => b.id === packId) || BATTERY_PACKS[1];
  const v = Math.max(0, Math.min(200, Number(speedKmh) || 0)) / 3.6;
  const regen = Math.max(0, Math.min(0.45, (Number(regenPct) || 0) / 100));
  const ekJ = 0.5 * pack.massKg * v * v;
  const recoveredKJ = (ekJ * regen) / 1000;
  const heatLossKJ = (ekJ * (1 - regen)) / 1000;
  const pRoll = 0.009 * pack.massKg * G_ACCEL * v;
  const pAero = 0.5 * 1.225 * 0.72 * v * v * v;
  const cruiseKw = (pRoll + pAero) / 1000;
  const estRangeKm = v > 1 && cruiseKw > 0.5 ? Math.round((pack.kwh / cruiseKw) * (v * 3.6) * (0.9 + regen * 0.25)) : 0;
  return {
    massKg: pack.massKg,
    kwh: pack.kwh,
    ekKJ: ekJ / 1000,
    recoveredKJ,
    heatLossKJ,
    cruiseKw,
    estRangeKm: Math.min(720, estRangeKm)
  };
}

/** Computes simplified ISA atmosphere speed of sound, TAS, dynamic pressure and Mach angle. */
export function computeKaanMetrics(mach, altKm) {
  const m = Math.max(0.3, Math.min(2.0, Number(mach) || 0.9));
  const h = Math.max(0, Math.min(16, Number(altKm) || 9));
  const tempK = h <= 11 ? 288.15 - 6.5 * h : 216.65;
  const soundMs = Math.sqrt(1.4 * 287.05 * tempK);
  const rho = h <= 11
    ? 1.225 * Math.pow(tempK / 288.15, 4.256)
    : 0.3639 * Math.exp(-(h - 11) / 6.34);
  const speedMs = m * soundMs;
  const dynPressKPa = (0.5 * rho * speedMs * speedMs) / 1000;
  const machAngleDeg = m > 1.001 ? (Math.asin(1 / m) * 180) / Math.PI : null;
  const regime = m < 0.85 ? 'Ses Altı (Subsonik)' : (m <= 1.15 ? 'Ses Geçişi (Transonik)' : 'Ses Üstü (Süpersonik)');
  return { soundMs, rho, speedMs, speedKmh: speedMs * 3.6, dynPressKPa, machAngleDeg, regime };
}

/** Computes linearized aerodynamic lift metrics for Bayraktar Kızılelma (reference mass 6.000 kg, wing area 26 m²). */
export function computeKizilelmaMetrics(aoaDeg, speedMs) {
  const aoa = Math.max(0, Math.min(18, Number(aoaDeg) || 4));
  const v = Math.max(60, Math.min(260, Number(speedMs) || 150));
  const refMassKg = 6000;
  const wingArea = 26;
  const rho = 0.91;
  const cl = aoa <= 15 ? 0.14 + aoa * 0.088 : Math.max(0.75, 1.46 - (aoa - 15) * 0.22);
  const liftKN = (0.5 * rho * v * v * wingArea * cl) / 1000;
  const weightKN = (refMassKg * G_ACCEL) / 1000;
  const loadFactor = liftKN / weightKN;
  return { cl, liftKN, weightKN, loadFactor, stallRisk: aoa > 15 };
}

/** Computes Archimedes buoyant force and draft shift for TCG Anadolu (base 24.500 t, waterline area 5.200 m²). */
export function computeAnadoluMetrics(payloadTons, waterId = 'marmara') {
  const water = SEA_WATERS.find((w) => w.id === waterId) || SEA_WATERS[2];
  const baseTons = 24500;
  const load = Math.max(0, Math.min(4500, Number(payloadTons) || 0));
  const totalTons = baseTons + load;
  const massKg = totalTons * 1000;
  const dispVolM3 = massKg / water.rho;
  const baseVolM3 = (baseTons * 1000) / 1025;
  const waterplaneM2 = 5200;
  const draftDeltaCm = ((dispVolM3 - baseVolM3) / waterplaneM2) * 100;
  const buoyantMN = (massKg * G_ACCEL) / 1e6;
  return { water, totalTons, dispVolM3, draftDeltaCm, buoyantMN };
}

/** Computes electrical/thermal power and annual generation for Akkuyu NGS (4 × 1.200 MWe VVER-1200). */
export function computeAkkuyuMetrics(activeUnits, loadPct) {
  const units = Math.max(1, Math.min(4, Math.round(Number(activeUnits) || 4)));
  const load = Math.max(40, Math.min(100, Number(loadPct) || 90)) / 100;
  const efficiency = 0.375;
  const powerMWe = units * 1200 * load;
  const thermalMWt = powerMWe / efficiency;
  const annualTWh = (powerMWe * 8760) / 1e6;
  const estHomesM = annualTWh / 3.2;
  return { units, loadPct: Math.round(load * 100), powerMWe, thermalMWt, annualTWh, estHomesM, efficiencyPct: 37.5 };
}

/** Computes parabolic main suspension cable tension for 1915 Çanakkale Bridge (span 2.023 m, sag 224 m). */
export function computeCanakkaleMetrics(deckLoadKNm, windMs) {
  const spanM = 2023;
  const sagM = 224;
  const w = Math.max(180, Math.min(420, Number(deckLoadKNm) || 260));
  const wind = Math.max(0, Math.min(55, Number(windMs) || 14));
  const horizMN = (w * spanM * spanM) / (8 * sagM * 1000);
  const slope = (4 * sagM) / spanM;
  const angleDeg = (Math.atan(slope) * 180) / Math.PI;
  const totalTensionMN = horizMN * Math.sqrt(1 + slope * slope);
  const perCableMN = totalTensionMN * 0.5;
  const windFactor = (wind / 55) ** 2;
  return { spanM, sagM, horizMN, totalTensionMN, perCableMN, angleDeg, windFactor };
}

/** Computes Keplerian circular orbital velocity, period and solar array power for Türksat 6A. */
export function computeTurksatMetrics(altKm, tiltDeg = 10) {
  const GM = 3.986004418e14;
  const rEarthKm = 6371;
  const hKm = Math.max(400, Math.min(36000, Number(altKm) || 35786));
  const tilt = Math.max(0, Math.min(60, Number(tiltDeg) || 0));
  const rMeters = (rEarthKm + hKm) * 1000;
  const velKms = Math.sqrt(GM / rMeters) / 1000;
  const periodMin = (2 * Math.PI * Math.sqrt((rMeters ** 3) / GM)) / 60;
  const periodHours = periodMin / 60;
  const gravMs2 = GM / (rMeters * rMeters);
  const solarPowerKw = 8.4 * Math.cos((tilt * Math.PI) / 180);
  const isGeo = Math.abs(hKm - 35786) <= 450;
  return { hKm, rKm: rEarthKm + hKm, velKms, periodHours, gravMs2, solarPowerKw, isGeo };
}

/** Computes active solar farm output, effective irradiance and daily energy for Karapınar GES. */
export function computeKarapinarMetrics(irradianceWm2, tiltDeg = 12, effPct = 21) {
  const irr = Math.max(200, Math.min(1100, Number(irradianceWm2) || 920));
  const tilt = Math.max(0, Math.min(65, Number(tiltDeg) || 0));
  const eff = Math.max(15, Math.min(26, Number(effPct) || 21));
  const cosTheta = Math.cos((tilt * Math.PI) / 180);
  const effIrrWm2 = irr * cosTheta;
  const powerMW = 1350 * (effIrrWm2 / 1000) * (eff / 21);
  const dailyMWh = powerMW * 6.4;
  const estHomesK = (dailyMWh * 1000) / 8.5;
  return { irr, tilt, eff, cosTheta, effIrrWm2, powerMW, dailyMWh, estHomesK };
}

/** Computes speed of sound, true airspeed, dynamic pressure and Mach angle for HÜRJET. */
export function computeHurjetMetrics(mach, altKm = 9) {
  const m = Math.max(0.45, Math.min(1.45, Number(mach) || 1.2));
  const alt = Math.max(0, Math.min(14, Number(altKm) || 9));
  const tempK = alt <= 11 ? (288.15 - 6.5 * alt) : 216.65;
  const soundSpeedMs = 20.05 * Math.sqrt(tempK);
  const trueSpeedMs = m * soundSpeedMs;
  const trueSpeedKmh = trueSpeedMs * 3.6;
  const airDensity = 1.225 * Math.exp(-alt / 8.5);
  const dynPressKpa = (0.5 * airDensity * trueSpeedMs * trueSpeedMs) / 1000;
  const machAngleDeg = m > 1 ? (Math.asin(1 / m) * 180) / Math.PI : null;
  return { mach: m, altKm: alt, soundSpeedMs, trueSpeedKmh, dynPressKpa, machAngleDeg };
}

/** Computes main rotor lift, reaction torque and tail rotor counter-force for T625 GÖKBEY. */
export function computeGokbeyMetrics(rpmPct = 100, pitchDeg = 8) {
  const rpm = Math.max(75, Math.min(105, Number(rpmPct) || 100));
  const pitch = Math.max(2, Math.min(14, Number(pitchDeg) || 8));
  const omegaRad = ((310 * (rpm / 100)) * 2 * Math.PI) / 60;
  const tipSpeedMs = omegaRad * 6.6;
  const liftKn = 59.3 * ((rpm / 100) ** 2) * (pitch / 8.5);
  const torqueKnm = liftKn * 0.65 * (pitch / 8.5);
  const tailForceKn = torqueKnm / 7.8;
  return { rpmPct: rpm, pitchDeg: pitch, tipSpeedMs, liftKn, torqueKnm, tailForceKn };
}

/** Computes hydrodynamic power cube law and S-band Doppler shift for TCG İstanbul. */
export function computeTcgIstanbulMetrics(speedKnots = 20, seaState = 3) {
  const kn = Math.max(6, Math.min(30, Number(speedKnots) || 20));
  const ss = Math.max(1, Math.min(6, Number(seaState) || 3));
  const speedMs = kn * 0.514444;
  const powerMw = 0.00115 * (kn ** 3);
  const dopplerHz = (2 * speedMs * 3.0e9) / 2.99792458e8;
  const waveHeightM = 0.25 * (ss ** 1.35);
  return { speedKnots: kn, seaState: ss, speedMs, powerMw, dopplerHz, waveHeightM };
}

function fmtNum(val, digits = 1) {
  return Number(val).toFixed(digits).replace('.', ',');
}

function fmtInt(val) {
  return Math.round(Number(val)).toLocaleString('tr-TR');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. PROCEDURAL PBR TEXTURE TRIPLETS & CURATORIAL ARTWORK
 * ═══════════════════════════════════════════════════════════════════════════ */

function createSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function configureTexture(THREE, tex, { srgb = false, repeatX = 1, repeatY = 1, maxAniso = 4, clamp = false } = {}) {
  const wrap = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  if (srgb && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function cloneTextureRepeat(tex, repeatX, repeatY) {
  const c = tex.clone();
  c.repeat.set(repeatX, repeatY);
  c.needsUpdate = true;
  return c;
}

function stampMicroGrain(ctx, w, h, alpha = 0.04, seed = 101, count = 4200) {
  const rng = createSeededRng(seed);
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const s = 1 + rng() * 2;
    const bright = rng() > 0.5 ? 255 : 18;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},${(rng() * alpha).toFixed(3)})`;
    ctx.fillRect(x, y, s, s);
  }
}

function drawEightPointStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCrescentStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx + r * 0.28, cy, r * 0.79, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = color;
  const sx = cx + r * 0.88;
  const sr = r * 0.34;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI;
    const rad = i % 2 === 0 ? sr : sr * 0.39;
    const x = sx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Honed Calacatta cream marble tiles with dark Emperador diamond cabochons & beveled grout. */
function buildMarbleFloorTextures(THREE, maxAniso = 8) {
  const S = 512;
  const [cMap, mCtx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rng = createSeededRng(4207);

  mCtx.fillStyle = '#ddd4c5';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(64,64,64)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(218,218,218)';
  bCtx.fillRect(0, 0, S, S);

  const tiles = 2;
  const step = S / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x0 = tx * step;
      const y0 = ty * step;
      const tone = Math.round(224 + (rng() - 0.5) * 14);
      const grad = mCtx.createLinearGradient(x0, y0, x0 + step, y0 + step);
      grad.addColorStop(0, `rgb(${tone},${tone - 7},${tone - 18})`);
      grad.addColorStop(0.55, `rgb(${tone - 6},${tone - 13},${tone - 24})`);
      grad.addColorStop(1, `rgb(${tone - 11},${tone - 18},${tone - 29})`);
      mCtx.fillStyle = grad;
      mCtx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

      const rough = Math.round(52 + rng() * 20);
      rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rCtx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

      // Subtle dark mineral veining clipped to each marble slab
      mCtx.save();
      mCtx.beginPath();
      mCtx.rect(x0 + 2, y0 + 2, step - 4, step - 4);
      mCtx.clip();
      for (let v = 0; v < 5; v++) {
        let vx = x0 + rng() * step;
        let vy = y0 + rng() * step * 0.25;
        const warmVein = rng() > 0.55;
        mCtx.strokeStyle = warmVein
          ? `rgba(148,128,104,${(0.11 + rng() * 0.14).toFixed(3)})`
          : `rgba(104,102,106,${(0.10 + rng() * 0.13).toFixed(3)})`;
        mCtx.lineWidth = 0.9 + rng() * 2.4;
        mCtx.beginPath();
        mCtx.moveTo(vx, vy);
        for (let s = 0; s < 11; s++) {
          vx += (rng() - 0.36) * 38;
          vy += step / 10 + (rng() - 0.5) * 14;
          mCtx.lineTo(vx, vy);
        }
        mCtx.stroke();
      }
      // Subtle inset hairline brass-grey border framing each slab
      mCtx.strokeStyle = 'rgba(130,115,96,0.22)';
      mCtx.lineWidth = 1.5;
      mCtx.strokeRect(x0 + 10, y0 + 10, step - 20, step - 20);
      mCtx.restore();
    }
  }

  // Grout joints
  mCtx.strokeStyle = '#8b7f70';
  mCtx.lineWidth = 4;
  rCtx.strokeStyle = 'rgb(205,205,205)';
  rCtx.lineWidth = 5;
  bCtx.strokeStyle = 'rgb(76,76,76)';
  bCtx.lineWidth = 5;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    for (const ctx of [mCtx, rCtx, bCtx]) {
      ctx.beginPath();
      ctx.moveTo(p, 0); ctx.lineTo(p, S);
      ctx.moveTo(0, p); ctx.lineTo(S, p);
      ctx.stroke();
    }
  }

  // Dark Emperador diamond cabochons with antique brass micro-outline at tile intersections
  const cab = 26;
  for (const cy of [0, step, S]) {
    for (const cx of [0, step, S]) {
      for (const [ctx, col] of [[mCtx, '#2d2420'], [rCtx, 'rgb(44,44,44)'], [bCtx, 'rgb(198,198,198)']]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx, cy - cab);
        ctx.lineTo(cx + cab, cy);
        ctx.lineTo(cx, cy + cab);
        ctx.lineTo(cx - cab, cy);
        ctx.closePath();
        ctx.fill();
      }
      mCtx.strokeStyle = 'rgba(202,168,104,0.72)';
      mCtx.lineWidth = 2;
      mCtx.stroke();
    }
  }

  stampMicroGrain(mCtx, S, S, 0.03, 4211, 3600);
  stampMicroGrain(rCtx, S, S, 0.05, 4219, 2600);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/** Warm cut Istanbul travertine ashlar stone triplet for walls, arches, and fluted columns. */
function buildTravertineWallTextures(THREE, maxAniso = 8) {
  const S = 512;
  const [cMap, mCtx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rng = createSeededRng(1923);

  mCtx.fillStyle = '#d9cebc';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(206,206,206)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(192,192,192)';
  bCtx.fillRect(0, 0, S, S);

  const rows = 8;
  const rowH = S / rows;
  const blockW = 128;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (blockW * 0.5);
    for (let x = -blockW; x < S + blockW; x += blockW) {
      const bx = x + off;
      const by = r * rowH;
      const base = Math.round(218 + (rng() - 0.5) * 18);
      mCtx.fillStyle = `rgb(${base},${base - 10},${base - 25})`;
      mCtx.fillRect(bx + 2, by + 2, blockW - 3, rowH - 3);
      const rg = Math.round(184 + rng() * 34);
      rCtx.fillStyle = `rgb(${rg},${rg},${rg})`;
      rCtx.fillRect(bx + 2, by + 2, blockW - 3, rowH - 3);
      const bp = Math.round(182 + rng() * 28);
      bCtx.fillStyle = `rgb(${bp},${bp},${bp})`;
      bCtx.fillRect(bx + 2, by + 2, blockW - 3, rowH - 3);

      // Sedimentary horizontal travertine veins & tiny pitted pores
      for (let s = 0; s < 5; s++) {
        const sy = by + 6 + rng() * (rowH - 12);
        const dark = rng() > 0.45;
        mCtx.fillStyle = dark ? 'rgba(138,122,98,0.14)' : 'rgba(250,244,232,0.16)';
        mCtx.fillRect(bx + 4, sy, blockW - 8, 1 + rng() * 2.2);
        bCtx.fillStyle = dark ? 'rgba(92,92,92,0.22)' : 'rgba(235,235,235,0.16)';
        bCtx.fillRect(bx + 4, sy, blockW - 8, 1.3);
      }
      // Subtle top bevel catchlight
      mCtx.fillStyle = 'rgba(255,250,240,0.22)';
      mCtx.fillRect(bx + 2, by + 2, blockW - 3, 2);
      mCtx.strokeStyle = 'rgba(142,128,110,0.22)';
      mCtx.lineWidth = 1.2;
      mCtx.strokeRect(bx + 1, by + 1, blockW - 1, rowH - 1);
      rCtx.strokeStyle = 'rgb(214,214,214)';
      rCtx.lineWidth = 1.5;
      rCtx.strokeRect(bx + 1, by + 1, blockW - 1, rowH - 1);
      bCtx.strokeStyle = 'rgb(138,138,138)';
      bCtx.lineWidth = 1.6;
      bCtx.strokeRect(bx + 1, by + 1, blockW - 1, rowH - 1);
    }
  }
  stampMicroGrain(mCtx, S, S, 0.036, 1931, 4800);
  stampMicroGrain(bCtx, S, S, 0.08, 1937, 4200);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/** Deep burgundy-obsidian Venetian stucco plaster triplet for arched exhibition alcoves. */
/** Rich Anatolian walnut woodgrain triplet for wainscoting, coffered beams, and pedestal drums. */
function buildWalnutWoodTextures(THREE, maxAniso = 8) {
  const S = 512;
  const [cMap, mCtx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rng = createSeededRng(3083);

  mCtx.fillStyle = '#3f281b';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(142,142,142)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(146,146,146)';
  bCtx.fillRect(0, 0, S, S);

  for (let x = 0; x < S; x += 2) {
    const wave = Math.sin(x * 0.085) * 0.5 + Math.sin(x * 0.21 + 1.1) * 0.3 + (rng() - 0.5) * 0.22;
    const r = Math.round(62 + wave * 17);
    const g = Math.round(39 + wave * 12);
    const b = Math.round(25 + wave * 8);
    mCtx.fillStyle = `rgb(${r},${g},${b})`;
    mCtx.fillRect(x, 0, 2, S);
    const rv = Math.round(138 - wave * 28);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, 0, 2, S);
    const bv = Math.round(145 + wave * 34);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 2, S);
  }
  // Vertical architectural boiserie grooves
  for (let p = 0; p < 4; p++) {
    const px = p * 128;
    mCtx.fillStyle = 'rgba(20,12,8,0.48)';
    mCtx.fillRect(px, 0, 3, S);
    mCtx.fillStyle = 'rgba(135,96,66,0.22)';
    mCtx.fillRect(px + 3, 0, 2, S);
    bCtx.fillStyle = 'rgb(48,48,48)';
    bCtx.fillRect(px, 0, 4, S);
  }
  stampMicroGrain(mCtx, S, S, 0.025, 3089, 2600);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/** Woven crimson ceremonial gallery runner carpet with gilded double Seljuk geometric borders. */
/** Brushed antique brass & architectural steel micro-streak roughness/bump maps. */
function buildBrushedMetalTextures(THREE, maxAniso = 4) {
  const S = 256;
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rng = createSeededRng(9127);
  rCtx.fillStyle = 'rgb(74,74,74)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const d = (rng() - 0.5) * 32;
    const rv = Math.max(38, Math.min(124, Math.round(72 + d)));
    const bv = Math.max(84, Math.min(176, Math.round(128 + d * 1.1)));
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, S, 1);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, S, 1);
  }
  return {
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, repeatX: 2, repeatY: 2, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, repeatX: 2, repeatY: 2, maxAniso })
  };
}

/** Tufted cognac leather triplet for central neoclassical gallery benches. */
/** 1024×1024 inlaid marble, porphyry crimson & brushed brass central 100. Yıl rotunda mosaic medallion. */
function buildRotundaMosaicTextures(THREE, maxAniso = 8) {
  const S = 1024;
  const cx = S / 2;
  const cy = S / 2;
  const [cMap, mCtx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);

  mCtx.fillStyle = '#1b1718';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(54,54,54)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(208,208,208)';
  bCtx.fillRect(0, 0, S, S);

  const bg = mCtx.createRadialGradient(cx, cy, 36, cx, cy, 498);
  bg.addColorStop(0, '#4f141e');
  bg.addColorStop(0.36, '#321118');
  bg.addColorStop(0.60, '#1d1b20');
  bg.addColorStop(0.80, '#dfd4c1');
  bg.addColorStop(0.87, '#261e1c');
  bg.addColorStop(1, '#1a1617');
  mCtx.fillStyle = bg;
  mCtx.beginPath();
  mCtx.arc(cx, cy, 498, 0, Math.PI * 2);
  mCtx.fill();

  // Alternating obsidian & cream compass petals
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const da = Math.PI / 16;
    mCtx.fillStyle = i % 2 === 0 ? '#cfc2ac' : '#2b2220';
    mCtx.beginPath();
    mCtx.moveTo(cx + Math.cos(a) * 392, cy + Math.sin(a) * 392);
    mCtx.lineTo(cx + Math.cos(a - da * 0.62) * 296, cy + Math.sin(a - da * 0.62) * 296);
    mCtx.lineTo(cx + Math.cos(a + da * 0.62) * 296, cy + Math.sin(a + da * 0.62) * 296);
    mCtx.closePath();
    mCtx.fill();
    mCtx.strokeStyle = 'rgba(216,180,106,0.75)';
    mCtx.lineWidth = 2.5;
    mCtx.stroke();
  }

  // Interlocking double Seljuk 8-pointed brass star geometry
  mCtx.save();
  for (const [rot, col, lw] of [[0, '#e3c37b', 6], [Math.PI / 8, 'rgba(216,180,106,0.58)', 3.5]]) {
    mCtx.save();
    mCtx.translate(cx, cy);
    mCtx.rotate(rot);
    drawEightPointStar(mCtx, 0, 0, 294, 214);
    mCtx.fillStyle = rot === 0 ? 'rgba(84,18,29,0.78)' : 'rgba(42,15,21,0.45)';
    mCtx.fill();
    mCtx.strokeStyle = col;
    mCtx.lineWidth = lw;
    mCtx.stroke();
    mCtx.restore();
  }
  mCtx.restore();

  // Concentric antique brass inlay grooves
  for (const [r, col, lw] of [
    [492, '#d9b56c', 11],
    [468, '#b58d46', 4],
    [442, '#e6c882', 6],
    [396, '#d9b56c', 7],
    [304, '#e6c882', 6],
    [206, '#d9b56c', 5],
    [190, 'rgba(232,201,135,0.45)', 2.5]
  ]) {
    mCtx.strokeStyle = col;
    mCtx.lineWidth = lw;
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.stroke();
    rCtx.strokeStyle = 'rgb(34,34,34)';
    rCtx.lineWidth = lw + 2;
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
    bCtx.strokeStyle = 'rgb(112,112,112)';
    bCtx.lineWidth = lw + 1;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Degree tick marks around outer dark marble azimuth band
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    mCtx.strokeStyle = major ? '#e7c986' : 'rgba(216,180,106,0.38)';
    mCtx.lineWidth = major ? 4 : 1.8;
    mCtx.beginPath();
    mCtx.moveTo(cx + Math.cos(a) * (major ? 404 : 418), cy + Math.sin(a) * (major ? 404 : 418));
    mCtx.lineTo(cx + Math.cos(a) * 436, cy + Math.sin(a) * 436);
    mCtx.stroke();
  }

  // Center porphyry disc with bold Centennial typography
  const coreG = mCtx.createRadialGradient(cx, cy, 12, cx, cy, 188);
  coreG.addColorStop(0, '#6c1623');
  coreG.addColorStop(0.75, '#421019');
  coreG.addColorStop(1, '#2a0b11');
  mCtx.fillStyle = coreG;
  mCtx.beginPath();
  mCtx.arc(cx, cy, 188, 0, Math.PI * 2);
  mCtx.fill();

  const emb = makeCanvas(160, 160);
  drawCrescentStar(emb[1], 68, 80, 36, 'rgba(232,201,135,0.22)');
  mCtx.drawImage(emb[0], cx - 80, cy - 178);

  mCtx.fillStyle = '#faf1e2';
  mCtx.font = '800 148px Georgia, "Times New Roman", serif';
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';
  mCtx.fillText('100', cx, cy - 6);

  mCtx.fillStyle = '#ebd08f';
  mCtx.font = '700 26px ui-monospace, monospace';
  mCtx.fillText('TÜRKİYE YÜZYILI', cx, cy + 88);
  mCtx.fillStyle = 'rgba(248,238,218,0.72)';
  mCtx.font = '600 18px Georgia, serif';
  mCtx.fillText('1923 · 2023 · MİLLÎ TEKNOLOJİ', cx, cy + 124);

  stampMicroGrain(mCtx, S, S, 0.025, 2023, 4500);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, clamp: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, clamp: true, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, clamp: true, maxAniso })
  };
}

/** Sunlit arched coastal maritime window texture with gilded bronze mullions & soft horizon sheen. */
function buildCoastalWindowTexture(THREE, fanlightOnly = false) {
  const W = 512;
  const H = fanlightOnly ? 320 : 768;
  const [c, ctx] = makeCanvas(W, H);

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (fanlightOnly) {
    sky.addColorStop(0, '#b9dcf5');
    sky.addColorStop(0.58, '#e9f1f5');
    sky.addColorStop(1, '#ffebd0');
  } else {
    sky.addColorStop(0, '#6ba6d6');
    sky.addColorStop(0.42, '#c8e1f2');
    sky.addColorStop(0.68, '#ffe7c6');
    sky.addColorStop(0.70, '#2c6c91');
    sky.addColorStop(0.84, '#1e5070');
    sky.addColorStop(1, '#143850');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft sunlit diagonal glass glare & morning mist haze
  const sunGlow = ctx.createRadialGradient(W * 0.5, fanlightOnly ? H * 0.92 : H * 0.58, 12, W * 0.5, fanlightOnly ? H * 0.92 : H * 0.58, W * 0.72);
  sunGlow.addColorStop(0, 'rgba(255,244,218,0.82)');
  sunGlow.addColorStop(0.55, 'rgba(255,235,200,0.22)');
  sunGlow.addColorStop(1, 'rgba(255,235,200,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  if (!fanlightOnly) {
    // Distant silhouetted Anatolian coastal hills & subtle sun sparkle on the sea
    ctx.fillStyle = 'rgba(72,102,126,0.34)';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.69);
    ctx.quadraticCurveTo(W * 0.28, H * 0.61, W * 0.58, H * 0.67);
    ctx.quadraticCurveTo(W * 0.82, H * 0.63, W, H * 0.68);
    ctx.lineTo(W, H * 0.70);
    ctx.lineTo(0, H * 0.70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,206,0.52)';
    for (let i = 0; i < 16; i++) {
      const y = H * 0.72 + i * 11;
      const w = 130 - i * 5 + Math.sin(i * 2.1) * 18;
      ctx.fillRect(W * 0.5 - w * 0.5, y, w, 2.5);
    }
  }

  // Diagonal frosted glass reflection streaks
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(W * 0.14, 0); ctx.lineTo(W * 0.34, 0); ctx.lineTo(0, H * 0.55); ctx.lineTo(0, H * 0.32);
  ctx.closePath();
  ctx.fill();

  // Gilded bronze neoclassical radial fanlight muntins
  ctx.strokeStyle = '#3d3024';
  ctx.lineWidth = 10;
  const fcy = fanlightOnly ? H : W * 0.5;
  const fr = W * 0.48;
  ctx.beginPath();
  ctx.arc(W * 0.5, fcy, fr * 0.52, Math.PI, 0);
  ctx.stroke();
  for (let i = 1; i < 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(W * 0.5 + Math.cos(a) * fr * 0.16, fcy + Math.sin(a) * fr * 0.16);
    ctx.lineTo(W * 0.5 + Math.cos(a) * fr * 1.1, fcy + Math.sin(a) * fr * 1.1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(216,180,106,0.68)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(W * 0.5, fcy, fr * 0.52, Math.PI, 0);
  ctx.stroke();

  if (!fanlightOnly) {
    ctx.fillStyle = '#35291f';
    ctx.fillRect(0, fcy - 9, W, 18);
    ctx.fillStyle = '#b9934c';
    ctx.fillRect(0, fcy - 2, W, 4);
    for (const mx of [W * 0.25, W * 0.5, W * 0.75]) {
      ctx.fillStyle = '#35291f';
      ctx.fillRect(mx - 5, fcy, 10, H - fcy);
    }
    for (const ty of [H * 0.52, H * 0.70, H * 0.86]) {
      ctx.fillStyle = '#35291f';
      ctx.fillRect(0, ty - 5, W, 10);
    }
  }
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 4 });
}

/** Deep sapphire-obsidian vaulted rotunda dome with gilded meridians, coffers & starfield. */
function buildContactAOTexture(THREE) {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(8,6,5,0.62)');
  g.addColorStop(0.55, 'rgba(10,8,6,0.34)');
  g.addColorStop(0.84, 'rgba(12,9,7,0.10)');
  g.addColorStop(1, 'rgba(12,9,7,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 2 });
}

/** Frosted warm-alabaster backlit skylight laylight texture matching 3B Bilim Müzesi. */
/** Seamless veined cream limestone triplet (no mortar grid) for fluted columns & pedestal caps. */
function buildSmoothLimestoneTextures(THREE, maxAniso = 8) {
  const S = 512;
  const [cMap, mCtx] = makeCanvas(S, S);
  const [cRough, rCtx] = makeCanvas(S, S);
  const [cBump, bCtx] = makeCanvas(S, S);
  const rng = createSeededRng(4117);

  mCtx.fillStyle = '#f2ebe0';
  mCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(172,172,172)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(132,132,132)';
  bCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 64; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 28 + rng() * 90;
    const g = mCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rng() > 0.45 ? 'rgba(255,252,245,0.18)' : 'rgba(192,179,158,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = g;
    mCtx.beginPath();
    mCtx.arc(x, y, rad, 0, Math.PI * 2);
    mCtx.fill();
  }
  for (let v = 0; v < 26; v++) {
    const startY = rng() * S;
    mCtx.strokeStyle = v % 3 === 0 ? 'rgba(255,252,246,0.26)' : 'rgba(176,164,146,0.16)';
    mCtx.lineWidth = 0.8 + rng() * 2.0;
    bCtx.strokeStyle = 'rgba(116,116,116,0.18)';
    bCtx.lineWidth = mCtx.lineWidth;
    mCtx.beginPath();
    bCtx.beginPath();
    for (let step = 0; step <= 16; step++) {
      const px = (step / 16) * S;
      const py = startY + Math.sin(step * 0.65 + v * 1.3) * 14 + Math.cos(step * 1.1 - v) * 6;
      if (step === 0) { mCtx.moveTo(px, py); bCtx.moveTo(px, py); }
      else { mCtx.lineTo(px, py); bCtx.lineTo(px, py); }
    }
    mCtx.stroke();
    bCtx.stroke();
  }
  stampMicroGrain(mCtx, S, S, 0.025, 4129, 4200);
  stampMicroGrain(rCtx, S, S, 0.05, 4133, 3200);
  stampMicroGrain(bCtx, S, S, 0.04, 4139, 3200);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

function buildWallScallopTexture(THREE) {
  const W = 128;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.14, 6, W * 0.5, H * 0.44, H * 0.58);
  g.addColorStop(0, 'rgba(255,232,188,0.54)');
  g.addColorStop(0.36, 'rgba(255,222,166,0.24)');
  g.addColorStop(0.75, 'rgba(255,214,152,0.06)');
  g.addColorStop(1, 'rgba(255,214,152,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 2 });
}

function drawArrow2D(ctx, x1, y1, x2, y2, color, width = 2.6, head = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - ux * head * 0.65, y2 - uy * head * 0.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * head - uy * head * 0.52, y2 - uy * head + ux * head * 0.52);
  ctx.lineTo(x2 - ux * head + uy * head * 0.52, y2 - uy * head - ux * head * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDiagramChip(ctx, x, y, text, border = 'rgba(232,201,135,0.68)', fg = '#f8fafc') {
  ctx.save();
  ctx.font = '700 12px ui-monospace, monospace';
  const tw = ctx.measureText(text).width;
  const pw = tw + 14;
  const ph = 22;
  ctx.fillStyle = 'rgba(10, 16, 29, 0.80)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, 6);
  else ctx.rect(x - pw / 2, y - ph / 2, pw, ph);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

/**
 * Renders a layered atmospheric museum exhibition plate with interactive physics vectors.
 * Shared by the 3D framed gallery murals (512×640 inset) and the animated panel story stage (640×360).
 */
const NEW_EXPERIMENTS = Object.freeze({
  yenisakarya: {
    min: 40, max: 160, step: 10, initial: 80, label: 'Başlangıç hızı', unit: 'km/sa',
    resultLabel: 'Örnek duruş mesafesi', resultUnit: 'm',
    calculate: (speed) => (speed / 3.6) ** 2 / (2 * 0.8),
    note: 'Sabit 0,8 m/s² yavaşlama varsayımıyla, frenin uygulanmasından itibaren.'
  },
  imece: {
    min: 4, max: 32, step: 4, initial: 12, label: 'Kenar başına piksel', unit: 'piksel',
    resultLabel: 'Bir pikselin karşılığı', resultUnit: 'm',
    calculate: (pixels) => 120 / pixels,
    note: '120 m genişliğinde temsili bir alan ve basitleştirilmiş örnekleme.'
  },
  yusufeli: {
    min: 40, max: 320, step: 20, initial: 160, label: 'Türbinden geçen su debisi', unit: 'm³/s',
    resultLabel: 'Örnek elektrik gücü', resultUnit: 'MW',
    calculate: (flow) => 1000 * 10 * flow * 180 * 0.90 / 1e6,
    note: 'Net düşü 180 m, verim %90 kabul edilir. Sonuç santralin anlık üretim verisi değildir.'
  },
  mikromobilite: {
    min: 5, max: 25, step: 1, initial: 10, label: 'Başlangıç hızı', unit: 'km/sa',
    resultLabel: 'Örnek kinetik enerji', resultUnit: 'J',
    calculate: (speed) => 0.5 * 85 * (speed / 3.6) ** 2,
    note: 'Sürücü ve aracın toplam kütlesi örnekte 85 kg alınır.'
  },
  sifiratik: {
    min: 600, max: 1400, step: 50, initial: 850, label: 'Numunenin yoğunluğu', unit: 'kg/m³',
    resultLabel: 'Sudaki davranış', resultUnit: '',
    calculate: (density) => density - 1000,
    format: (difference) => difference < 0 ? 'Yüzer' : difference > 0 ? 'Batar' : 'Askıda kalır',
    note: 'Örnek su yoğunluğu 1.000 kg/m³. Homojen numune ve durgun su kabul edilir.'
  },
  surdtarim: {
    min: 0.5, max: 5, step: 0.5, initial: 2, label: 'Depo ile çıkış arasındaki yükseklik', unit: 'm',
    resultLabel: 'Örnek basınç farkı', resultUnit: 'kPa',
    calculate: (height) => 10 * height,
    note: 'Su yoğunluğu 1.000 kg/m³ kabul edilir. Hesap hidrostatik basınç farkını gösterir.'
  }
});

function formatTy100ExperimentResult(experiment, value) {
  const result = experiment.calculate(value);
  return experiment.format ? experiment.format(result) : `${fmtNum(result, 2)} ${experiment.resultUnit}`;
}

function drawProjectArtwork(ctx, W, H, project, opts = {}) {
  const phase = Number(opts.phase) || 0;
  const stepIdx = Number.isFinite(opts.stepIdx) ? opts.stepIdx : 0;
  const st = {
    toggSpeed: 90, toggRegen: 28, toggPack: 'long',
    kaanMach: 1.35, kaanAlt: 10,
    kizilAoa: 5, kizilSpeed: 165,
    anadoluLoad: 1800, anadoluWater: 'marmara',
    akkuyuUnits: 4, akkuyuLoad: 92,
    canakkaleLoad: 260, canakkaleWind: 16,
    turksatAlt: 35786, turksatTilt: 10,
    karapinarIrr: 920, karapinarTilt: 12, karapinarEff: 21,
    hurjetMach: 1.2, hurjetAlt: 9,
    gokbeyRpm: 100, gokbeyPitch: 8,
    tcgSpeed: 20, tcgSea: 3,
    ...(opts.state || {})
  };
  const showHud = opts.showHud !== false;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // Thematic sky / atmosphere gradient per exhibit
  const palettes = {
    togg:        ['#091b2e', '#0f3c5c', '#1c6d8c', '#0e1726'],
    kaan:        ['#070d1f', '#12244a', '#24477a', '#3b2434'],
    kizilelma:   ['#131126', '#331d3d', '#8c3b2b', '#1b1d2b'],
    anadolu:     ['#091d36', '#10446e', '#23749e', '#0a2742'],
    akkuyu:      ['#071d1f', '#0d3f44', '#166b64', '#0b1e24'],
    canakkale:   ['#1a1026', '#5e1d2d', '#c25934', '#10253f'],
    turksat6a:   ['#050816', '#11163a', '#1e1b4b', '#070b1a'],
    karapinar:   ['#1a1409', '#452b0c', '#854d0e', '#0f172a'],
    hurjet:      ['#0b1120', '#1e293b', '#4c1d24', '#0f172a'],
    gokbey:      ['#061a1d', '#0f3b3e', '#115e59', '#0b1622'],
    tcgistanbul: ['#07162a', '#0c2d52', '#1d4e89', '#091a30'],
    yenisakarya: ['#103245', '#23728a', '#4c9aa4', '#0c2030'],
    imece: ['#10112d', '#20335a', '#244e74', '#091324'],
    yusufeli: ['#0b2432', '#224958', '#427d76', '#102d39'],
    mikromobilite: ['#082036', '#195574', '#3a7790', '#102535'],
    sifiratik: ['#102522', '#21564a', '#43755b', '#102d26'],
    surdtarim: ['#172836', '#3e614d', '#9c874a', '#2a3522']
  };
  const pal = palettes[project.id] || palettes.togg;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(0.46, pal[1]);
  bg.addColorStop(0.74, pal[2]);
  bg.addColorStop(1, pal[3]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizon aura
  const sunY = H * (project.id === 'kaan' ? 0.62 : 0.66);
  const sunX = W * (project.id === 'canakkale' ? 0.50 : project.id === 'kizilelma' ? 0.72 : 0.64);
  const aura = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, W * 0.48);
  aura.addColorStop(0, 'rgba(255, 226, 168, 0.36)');
  aura.addColorStop(0.45, `${project.accent}2c`);
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle stars in upper sky band
  ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 97 + 31) % 100) * 0.01 * W;
    const sy = ((i * 53 + 17) % 42) * 0.01 * H;
    const sr = i % 4 === 0 ? 1.5 : 0.9;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint architectural blueprint coordinate overlay
  ctx.strokeStyle = 'rgba(232, 201, 135, 0.07)';
  ctx.lineWidth = 1;
  const stepG = Math.max(26, Math.round(W / 18));
  for (let x = stepG; x < W; x += stepG) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = stepG; y < H; y += stepG) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Scale normalized 640×360 art coordinates into target box
  const sx = W / 640;
  const sy = H / 360;
  const sc = Math.min(sx, sy);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(sc, sc);

  const flow = (phase * 1.4) % 1;

  if (project.id === 'togg') {
    // Coastal hills & gleaming asphalt promenade
    ctx.fillStyle = 'rgba(8, 22, 36, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-340, 58);
    ctx.quadraticCurveTo(-180, -6, -30, 42);
    ctx.quadraticCurveTo(140, -14, 340, 46);
    ctx.lineTo(340, 82);
    ctx.lineTo(-340, 82);
    ctx.closePath();
    ctx.fill();

    const road = ctx.createLinearGradient(0, 74, 0, 190);
    road.addColorStop(0, '#162234');
    road.addColorStop(1, '#090f19');
    ctx.fillStyle = road;
    ctx.fillRect(-340, 74, 680, 120);
    // Moving speed stripes scaled by live toggSpeed
    const laneShift = (phase * (st.toggSpeed * 1.9)) % 88;
    ctx.fillStyle = 'rgba(232, 201, 135, 0.42)';
    for (let lx = -360 - laneShift; lx < 360; lx += 88) {
      ctx.fillRect(lx, 128, 44, 4);
    }

    // Ground soft shadow
    const sh = ctx.createRadialGradient(0, 86, 20, 0, 86, 210);
    sh.addColorStop(0, 'rgba(0,0,0,0.72)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(-230, 62, 460, 48);

    // Sculpted Gemlik teal-blue T10X side body
    const bodyGrad = ctx.createLinearGradient(0, -66, 0, 68);
    bodyGrad.addColorStop(0, '#2bb8d6');
    bodyGrad.addColorStop(0.45, '#0b6d8a');
    bodyGrad.addColorStop(1, '#073b4f');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#9be7f5';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-190, 56);
    ctx.lineTo(-194, 4);
    ctx.quadraticCurveTo(-180, -48, -118, -62);
    ctx.lineTo(42, -62);
    ctx.quadraticCurveTo(96, -54, 136, -12);
    ctx.lineTo(194, 2);
    ctx.quadraticCurveTo(212, 16, 206, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Smoked glass greenhouse
    const glass = ctx.createLinearGradient(0, -56, 0, -6);
    glass.addColorStop(0, '#93c5fd');
    glass.addColorStop(0.35, '#1e293b');
    glass.addColorStop(1, '#0f172a');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(-152, -8);
    ctx.quadraticCurveTo(-132, -46, -98, -51);
    ctx.lineTo(36, -51);
    ctx.quadraticCurveTo(78, -46, 114, -8);
    ctx.closePath();
    ctx.fill();

    // Headlight beam & crimson rear tailbar
    const beam = ctx.createLinearGradient(204, 16, 330, 52);
    beam.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
    beam.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(202, 10);
    ctx.lineTo(330, -8);
    ctx.lineTo(330, 72);
    ctx.lineTo(204, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.fillRect(-193, 6, 18, 8);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(184, 12, 20, 8);

    // Highlighted underfloor battery pack
    const batHi = stepIdx === 1 || stepIdx === 2 || stepIdx === 3;
    ctx.fillStyle = batHi ? 'rgba(56, 189, 248, 0.85)' : 'rgba(56, 189, 248, 0.42)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = batHi ? 2.2 : 1.2;
    ctx.fillRect(-78, 36, 158, 17);
    ctx.strokeRect(-78, 36, 158, 17);
    for (let bx = -58; bx < 72; bx += 22) {
      ctx.fillStyle = 'rgba(12, 74, 110, 0.72)';
      ctx.fillRect(bx, 39, 14, 11);
    }

    // Twin rotating alloy wheels
    for (const wx of [-122, 124]) {
      ctx.save();
      ctx.translate(wx, 56);
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.stroke();
      ctx.rotate(phase * (st.toggSpeed / 20));
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.strokeStyle = '#e8c987'; ctx.lineWidth = 2.4; ctx.stroke();
      }
      ctx.restore();
    }

    // Center of gravity & regenerative energy arrows
    if (stepIdx === 1 || stepIdx === 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(2, 26, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 26); ctx.lineTo(16, 26); ctx.moveTo(2, 12); ctx.lineTo(2, 40); ctx.stroke();
      drawDiagramChip(ctx, 2, -92, `Ağırlık Merkezi (Düşük CG) · ${st.toggPack === 'long' ? '88,5' : '52,4'} kWh`, '#fbbf24', '#fef3c7');
      drawArrow2D(ctx, 2, -78, 2, 12, 'rgba(251,191,36,0.78)', 2, 8);
    }
    if (stepIdx === 2 || stepIdx === 3) {
      const pulseX = 114 - flow * 88;
      drawArrow2D(ctx, 120, 20, 44, 40, '#34d399', 3.2, 10);
      drawArrow2D(ctx, -118, 20, -42, 40, '#34d399', 3.2, 10);
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath(); ctx.arc(pulseX, 24 + flow * 18, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-pulseX, 24 + flow * 18, 4.5, 0, Math.PI * 2); ctx.fill();
      const m = computeToggMetrics(st.toggSpeed, st.toggRegen, st.toggPack);
      drawDiagramChip(ctx, 0, -96, `Rejeneratif %${st.toggRegen} → +${fmtInt(m.recoveredKJ)} kJ geri kazanım`, '#34d399', '#d1fae5');
    }
    drawArrow2D(ctx, -206, -98, -108, -98, '#38bdf8', 2.6, 8);
    drawDiagramChip(ctx, -156, -120, `v = ${st.toggSpeed} km/sa`, '#38bdf8', '#e0f2fe');
  } else if (project.id === 'kaan') {
    const m = computeKaanMetrics(st.kaanMach, st.kaanAlt);
    // High-altitude speed streaks
    ctx.strokeStyle = 'rgba(191, 219, 254, 0.28)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const syLine = -132 + i * 24;
      const sxLine = ((i * 113 + phase * (180 + st.kaanMach * 140)) % 720) - 360;
      ctx.beginPath(); ctx.moveTo(-sxLine, syLine); ctx.lineTo(-sxLine + 56, syLine); ctx.stroke();
    }

    // Mach shock cone when supersonic (or curved acoustic wave fronts when subsonic)
    const noseX = 165;
    if (m.machAngleDeg) {
      const rad = (m.machAngleDeg * Math.PI) / 180;
      const dx = 460;
      const dy = Math.tan(rad) * dx;
      const coneGrad = ctx.createLinearGradient(noseX, 0, noseX - 360, 0);
      coneGrad.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
      coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(noseX, 0);
      ctx.lineTo(noseX - dx, -dy);
      ctx.lineTo(noseX - dx, dy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = stepIdx >= 2 ? '#7dd3fc' : 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = stepIdx >= 2 ? 3.2 : 2.0;
      ctx.beginPath();
      ctx.moveTo(noseX - dx, -dy);
      ctx.lineTo(noseX, 0);
      ctx.lineTo(noseX - dx, dy);
      ctx.stroke();
      drawDiagramChip(ctx, -12, -112, `Mach ${fmtNum(st.kaanMach, 2)} · Şok Açısı α = ${fmtNum(m.machAngleDeg, 1)}°`, '#7dd3fc', '#e0f2fe');
    } else {
      for (let r = 1; r <= 4; r++) {
        const rr = ((r * 58 + flow * 58) % 232) + 28;
        ctx.beginPath();
        ctx.arc(noseX - rr * st.kaanMach * 0.62, 0, rr, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - rr / 260) * 0.55})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      drawDiagramChip(ctx, 0, -112, `Ses Altı · Mach ${fmtNum(st.kaanMach, 2)} (Şok Konisi Yok)`, '#e8c987', '#fef3c7');
    }

    // Deflected radar wave illustration for stealth step
    if (stepIdx === 1) {
      drawArrow2D(ctx, 250, -118, 92, -32, '#f87171', 2.4, 8);
      drawArrow2D(ctx, 92, -32, 34, -126, '#fbbf24', 2.4, 8);
      drawDiagramChip(ctx, 182, -128, 'Düşük RKA Yansıtma', '#fbbf24', '#fef3c7');
    }

    // Twin afterburner plumes
    const flameLen = 48 + st.kaanMach * 58 + Math.sin(phase * 18) * 9;
    for (const fy of [-22, 22]) {
      const fg = ctx.createLinearGradient(-150, fy, -150 - flameLen, fy);
      fg.addColorStop(0, '#fff7ed');
      fg.addColorStop(0.32, '#fb923c');
      fg.addColorStop(0.72, '#ef4444');
      fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-148, fy - 11);
      ctx.lineTo(-148 - flameLen, fy);
      ctx.lineTo(-148, fy + 11);
      ctx.closePath();
      ctx.fill();
    }

    // Top-down chined 5th-gen KAAN fighter planform
    const jetGrad = ctx.createLinearGradient(0, -118, 0, 118);
    jetGrad.addColorStop(0, '#94a3b8');
    jetGrad.addColorStop(0.5, '#475569');
    jetGrad.addColorStop(1, '#334155');
    ctx.fillStyle = jetGrad;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(164, 0);
    ctx.lineTo(82, -26);
    ctx.lineTo(42, -40);
    ctx.lineTo(-34, -122);
    ctx.lineTo(-74, -108);
    ctx.lineTo(-68, -42);
    ctx.lineTo(-132, -74);
    ctx.lineTo(-154, -36);
    ctx.lineTo(-144, -12);
    ctx.lineTo(-158, 0);
    ctx.lineTo(-144, 12);
    ctx.lineTo(-154, 36);
    ctx.lineTo(-132, 74);
    ctx.lineTo(-68, 42);
    ctx.lineTo(-74, 108);
    ctx.lineTo(-34, 122);
    ctx.lineTo(42, 40);
    ctx.lineTo(82, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold-ITO tinted canopy & crimson tail accents
    const can = ctx.createLinearGradient(112, 0, 42, 0);
    can.addColorStop(0, '#fde68a');
    can.addColorStop(1, '#92400e');
    ctx.fillStyle = can;
    ctx.beginPath();
    ctx.ellipse(80, 0, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-130, -52, 22, 6);
    ctx.fillRect(-130, 46, 22, 6);
    drawDiagramChip(ctx, -182, 116, `İrtifa ${st.kaanAlt} km · a = ${fmtInt(m.soundMs)} m/s`, '#e8c987', '#faf6ef');
  } else if (project.id === 'kizilelma') {
    const m = computeKizilelmaMetrics(st.kizilAoa, st.kizilSpeed);
    const tiltRad = (-st.kizilAoa * Math.PI) / 180;
    // Airflow streamlines bending over airfoil
    for (let i = -3; i <= 3; i++) {
      const by = i * 32;
      ctx.beginPath();
      const bump = Math.exp(-(i * i) / 5.5) * (14 + st.kizilAoa * 1.4);
      ctx.strokeStyle = m.stallRisk && i < 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(125, 211, 252, 0.46)';
      ctx.lineWidth = i === 0 ? 2.2 : 1.5;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -phase * (st.kizilSpeed * 0.9);
      ctx.moveTo(-310, by);
      ctx.quadraticCurveTo(0, by - (i <= 0 ? bump : -bump * 0.32), 310, by + st.kizilAoa * 1.2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Horizon carrier flight deck stripe
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fillRect(-340, 118, 680, 72);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-340, 118, 680, 3);

    // Pitched Kızılelma side silhouette
    ctx.save();
    ctx.translate(0, 6);
    ctx.rotate(tiltRad);
    const fl = 44 + (st.kizilSpeed / 260) * 58;
    const fg = ctx.createLinearGradient(-158, 0, -158 - fl, 0);
    fg.addColorStop(0, '#fef08a');
    fg.addColorStop(0.5, '#f97316');
    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-154, -9); ctx.lineTo(-154 - fl, 0); ctx.lineTo(-154, 9);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(176, 6);
    ctx.lineTo(108, -18);
    ctx.lineTo(22, -26);
    ctx.lineTo(-92, -22);
    ctx.lineTo(-148, -66);
    ctx.lineTo(-162, -62);
    ctx.lineTo(-148, -14);
    ctx.lineTo(-160, 8);
    ctx.lineTo(-110, 18);
    ctx.lineTo(92, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Forward canard highlight
    ctx.fillStyle = stepIdx === 1 ? '#fb923c' : '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(92, 2); ctx.lineTo(54, -10); ctx.lineTo(44, 6);
    ctx.closePath(); ctx.fill();
    // Crimson dorsal identity stripe
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-82, -21, 108, 5);
    ctx.restore();

    // Aerodynamic force vectors
    const liftLen = Math.min(118, Math.max(40, m.liftKN * 0.72));
    drawArrow2D(ctx, 6, 0, 6, -liftLen, m.stallRisk ? '#fb923c' : '#34d399', 3.4, 10);
    drawArrow2D(ctx, 6, 18, 6, 86, '#f87171', 2.8, 9);
    drawArrow2D(ctx, 88, 6, 206, 6, '#38bdf8', 2.8, 9);
    drawDiagramChip(ctx, 8, -liftLen - 16, `FK = ${fmtNum(m.liftKN, 0)} kN`, m.stallRisk ? '#fb923c' : '#34d399', '#f8fafc');
    drawDiagramChip(ctx, -184, -112, `α = ${st.kizilAoa}° · v = ${st.kizilSpeed} m/s`, '#fb923c', '#ffedd5');
    if (m.stallRisk) {
      drawDiagramChip(ctx, 178, -112, 'Kritik Hücum: Stall Riski', '#ef4444', '#fee2e2');
    }
  } else if (project.id === 'anadolu') {
    const m = computeAnadoluMetrics(st.anadoluLoad, st.anadoluWater);
    const sinkPx = Math.max(-8, Math.min(18, m.draftDeltaCm * 0.16));

    // Distant horizon clouds
    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.beginPath();
    ctx.ellipse(-160, -78, 86, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(140, -96, 104, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sea below waterline
    const seaGrad = ctx.createLinearGradient(0, 56, 0, 190);
    seaGrad.addColorStop(0, '#0369a1');
    seaGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-340, 56, 680, 136);

    // L-400 side hull shifted vertically by Archimedes draft
    ctx.save();
    ctx.translate(0, sinkPx);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-206, 48, 392, 24);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-212, 48);
    ctx.lineTo(-220, -2);
    ctx.lineTo(148, -2);
    ctx.quadraticCurveTo(190, -10, 214, -30);
    ctx.lineTo(188, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Superstructure island & radar mast
    ctx.fillStyle = '#334155';
    ctx.fillRect(-44, -64, 96, 62);
    ctx.strokeRect(-44, -64, 96, 62);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(14, -52, 30, 8);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, -64); ctx.lineTo(4, -106);
    ctx.moveTo(-18, -94); ctx.lineTo(26, -94);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText('L-400', -164, 28);
    ctx.restore();

    // Curved animated 12° ski-jump launch arc
    ctx.strokeStyle = stepIdx === 1 ? '#fbbf24' : 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -phase * 48;
    ctx.beginPath();
    ctx.moveTo(110, -4 + sinkPx);
    ctx.quadraticCurveTo(212, -26 + sinkPx, 294, -118);
    ctx.stroke();
    ctx.setLineDash([]);
    const tArc = flow;
    const ax = (1 - tArc) * (1 - tArc) * 110 + 2 * (1 - tArc) * tArc * 212 + tArc * tArc * 294;
    const ay = (1 - tArc) * (1 - tArc) * (-4 + sinkPx) + 2 * (1 - tArc) * tArc * (-26 + sinkPx) + tArc * tArc * -118;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(ax, ay, 5.5, 0, Math.PI * 2); ctx.fill();

    // Animated wave crest over keel
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = -330; x <= 330; x += 18) {
      const y = 56 + Math.sin(x * 0.045 + phase * 3.8) * 3.5;
      if (x === -330) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Archimedes buoyant vs weight arrows
    drawArrow2D(ctx, -118, 146, -118, 66, '#38bdf8', 3.4, 10);
    drawArrow2D(ctx, -64, -76, -64, -6, '#f87171', 3.2, 10);
    drawDiagramChip(ctx, -118, 128, 'Fk = ρ·Vb·g ↑', '#38bdf8', '#e0f2fe');
    drawDiagramChip(ctx, 186, -124, '12° Ski-Jump', '#fbbf24', '#fef3c7');
    drawDiagramChip(ctx, 126, 128, `${m.water.label} (${m.water.rho} kg/m³) · ${m.draftDeltaCm >= 0 ? '+' : ''}${fmtNum(m.draftDeltaCm, 1)} cm`, '#e8c987', '#faf6ef');
  } else if (project.id === 'akkuyu') {
    const m = computeAkkuyuMetrics(st.akkuyuUnits, st.akkuyuLoad);
    ctx.fillStyle = '#0c272e';
    ctx.fillRect(-340, 88, 680, 102);

    // Reactor containment cutaway card (left) + turbine-generator loop (right)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-228, 88);
    ctx.lineTo(-228, -28);
    ctx.arc(-154, -28, 74, Math.PI, 0);
    ctx.lineTo(-80, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing fission core inside containment
    const heat = (st.akkuyuUnits / 4) * (st.akkuyuLoad / 100);
    const cg = ctx.createRadialGradient(-154, 34, 4, -154, 34, 42);
    cg.addColorStop(0, '#fef08a');
    cg.addColorStop(0.45, `rgba(249, 115, 22, ${0.45 + heat * 0.5})`);
    cg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(-154, 34, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-172, 12, 36, 44);

    // Steam loop pipe connecting reactor -> turbine -> grid
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-136, 16);
    ctx.lineTo(-136, -34);
    ctx.lineTo(44, -34);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(44, 52);
    ctx.lineTo(-136, 52);
    ctx.stroke();

    // Animated thermal pulse beads along loop
    const bxTop = -136 + flow * 180;
    const bxBot = 44 - flow * 180;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(bxTop, -34, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(bxBot, 52, 4.4, 0, Math.PI * 2); ctx.fill();

    // Steam turbine housing + spinning rotor
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.fillRect(28, -56, 108, 126);
    ctx.strokeRect(28, -56, 108, 126);
    ctx.save();
    ctx.translate(82, 8);
    ctx.rotate(phase * (1.2 + heat * 4.2));
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(-4, -34, 8, 28);
    }
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c987'; ctx.fill();
    ctx.restore();

    // 4 active unit status dots at bottom left
    for (let u = 0; u < 4; u++) {
      const ux = -212 + u * 38;
      ctx.fillStyle = u < st.akkuyuUnits ? '#10b981' : '#334155';
      ctx.beginPath(); ctx.arc(ux, 124, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(u + 1), ux, 124.5);
    }

    // Power transmission arrow to grid tower
    drawArrow2D(ctx, 144, 8, 218, 8, '#fde047', 3.4, 10);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(234, 88); ctx.lineTo(256, -42); ctx.lineTo(278, 88);
    ctx.moveTo(226, -12); ctx.lineTo(286, -12);
    ctx.moveTo(232, 22); ctx.lineTo(280, 22);
    ctx.stroke();

    drawDiagramChip(ctx, -154, -122, 'VVER-1200 Fisyon', '#fb923c', '#ffedd5');
    drawDiagramChip(ctx, 82, -122, 'Türbin · η ≈ %37,5', '#34d399', '#d1fae5');
    drawDiagramChip(ctx, 118, 124, `${st.akkuyuUnits} Ünite · ${fmtInt(m.powerMWe)} MWe (${fmtNum(m.annualTWh, 1)} TWh/yıl)`, '#e8c987', '#faf6ef');
  } else if (project.id === 'canakkale') {
    const m = computeCanakkaleMetrics(st.canakkaleLoad, st.canakkaleWind);
    const sway = Math.sin(phase * 3.0) * Math.pow(st.canakkaleWind / 55, 2) * 8;
    // Strait water
    const sea = ctx.createLinearGradient(0, 74, 0, 190);
    sea.addColorStop(0, '#1e3a5f');
    sea.addColorStop(1, '#091627');
    ctx.fillStyle = sea;
    ctx.fillRect(-340, 74, 680, 116);
    // Golden sunset reflection band
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    for (let ry = 82; ry < 168; ry += 12) {
      const rw = 42 + (ry - 82) * 0.9 + Math.sin(phase * 3 + ry) * 10;
      ctx.fillRect(-rw / 2, ry, rw, 4);
    }

    // Main parabolic suspension cables
    ctx.strokeStyle = '#f7e5b7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-320, 48);
    ctx.lineTo(-152, -96);
    ctx.quadraticCurveTo(0, 56 + sway, 152, -96);
    ctx.lineTo(320, 48);
    ctx.stroke();

    // Dense vertical hanger cables
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.42)';
    ctx.lineWidth = 1.4;
    for (let hx = -132; hx <= 132; hx += 22) {
      const u = hx / 152;
      const v = hx / 330;
      const cy = -96 + (1 - u * u) * (76 + sway * 0.5);
      const dy = 34 + (1 - v * v) * sway * 0.5;
      ctx.beginPath(); ctx.moveTo(hx, cy); ctx.lineTo(hx, dy); ctx.stroke();
    }

    // Twin iconic 318 m crimson steel towers
    for (const tx of [-152, 152]) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(tx - 10, -104, 8, 190);
      ctx.fillRect(tx + 2, -104, 8, 190);
      ctx.fillStyle = '#f8fafc';
      for (const by of [-86, -42, 4]) ctx.fillRect(tx - 10, by, 20, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(tx - 6, -108, 4, 0, Math.PI * 2); ctx.arc(tx + 6, -108, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Aerodynamic twin-box steel deck
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-330, 34);
    ctx.quadraticCurveTo(0, 34 + sway, 330, 34);
    ctx.stroke();

    // Tension force triangle at left tower saddle
    drawArrow2D(ctx, -152, -96, -74, -96, '#38bdf8', 3.0, 9);
    drawArrow2D(ctx, -152, -96, -152, -24, '#34d399', 3.0, 9);
    drawArrow2D(ctx, -152, -96, -86, -48, '#fbbf24', 3.0, 9);
    // Wind gust cue
    if (st.canakkaleWind > 0) {
      const wx = -64 + flow * 96;
      drawArrow2D(ctx, wx, 12, wx + 44, 12, 'rgba(186,230,253,0.78)', 2.2, 7);
    }
    drawDiagramChip(ctx, 0, -122, '2.023 m Orta Açıklık · 318 m Kule', '#f7e5b7', '#fffbeb');
    drawDiagramChip(ctx, -124, 124, `H = ${fmtNum(m.horizMN, 0)} MN`, '#38bdf8', '#e0f2fe');
    drawDiagramChip(ctx, 122, 124, `Rüzgâr ${st.canakkaleWind} m/s · T = ${fmtNum(m.totalTensionMN, 0)} MN`, '#fbbf24', '#fef3c7');
  } else if (project.id === 'turksat6a') {
    const m = computeTurksatMetrics(st.turksatAlt, st.turksatTilt);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 97) % 620) - 310;
      const sy = ((i * 53) % 250) - 125;
      ctx.fillRect(sx, sy, 2, 2);
    }
    const earthGrad = ctx.createRadialGradient(-18, -10, 8, 0, 0, 52);
    earthGrad.addColorStop(0, '#38bdf8');
    earthGrad.addColorStop(0.55, '#1d4ed8');
    earthGrad.addColorStop(1, '#0b1d45');
    ctx.fillStyle = earthGrad;
    ctx.beginPath(); ctx.arc(0, 8, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    const orbitR = 76 + (m.hKm / 36000) * 86;
    ctx.beginPath(); ctx.ellipse(0, 8, orbitR * 1.45, orbitR * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const satAng = phase * (1.5 - (m.hKm / 36000) * 1.1);
    const sx = Math.cos(satAng) * orbitR * 1.45;
    const sy = 8 + Math.sin(satAng) * orbitR * 0.62;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-10, -8, 20, 16);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-34, -5, 21, 10);
    ctx.fillRect(13, -5, 21, 10);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-34, -5, 21, 10);
    ctx.strokeRect(13, -5, 21, 10);
    ctx.restore();
    const vx = -Math.sin(satAng);
    const vy = Math.cos(satAng) * 0.45;
    drawArrow2D(ctx, sx, sy, sx + vx * 52, sy + vy * 52, '#34d399', 2.8, 8);
    drawDiagramChip(ctx, 0, -122, m.isGeo ? '35.786 km Yer Sabit Yörünge (GEO)' : `İrtifa: ${fmtInt(m.hKm)} km`, '#a78bfa', '#f3e8ff');
    drawDiagramChip(ctx, -124, 124, `v = ${fmtNum(m.velKms, 2)} km/s`, '#34d399', '#d1fae5');
    drawDiagramChip(ctx, 124, 124, `T = ${fmtNum(m.periodHours, 1)} sa · ${fmtNum(m.solarPowerKw, 1)} kW`, '#f59e0b', '#fef3c7');
  } else if (project.id === 'karapinar') {
    const m = computeKarapinarMetrics(st.karapinarIrr, st.karapinarTilt, st.karapinarEff);
    const rad = (m.tilt * Math.PI) / 180;
    const sunX = -Math.sin(rad) * 145;
    const sunY = -108 + (1 - Math.cos(rad)) * 28;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 44);
    sunGlow.addColorStop(0, '#fef08a');
    sunGlow.addColorStop(0.4, '#f59e0b');
    sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
    for (const dx of [-56, 0, 56]) {
      drawArrow2D(ctx, sunX + dx * 0.4, sunY + 26, dx, 24, 'rgba(253, 224, 71, 0.85)', 2.4, 7);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-200, 32, 400, 26);
    ctx.fillStyle = '#1e3a8a';
    for (let px = -192; px < 190; px += 48) {
      ctx.fillRect(px, 35, 42, 20);
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, 35, 42, 20);
    }
    const eX = -150 + flow * 300;
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < 4; i++) {
      const ex = ((eX + i * 75 + 150) % 300) - 150;
      ctx.beginPath(); ctx.arc(ex, 78, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    drawArrow2D(ctx, -160, 78, 160, 78, 'rgba(56, 189, 248, 0.45)', 2.2, 8);
    drawDiagramChip(ctx, 0, -122, `Etkin Işınım: ${fmtInt(m.effIrrWm2)} W/m² (cos θ = ${fmtNum(m.cosTheta, 2)})`, '#fbbf24', '#fef3c7');
    drawDiagramChip(ctx, -124, 124, `Anlık Güç: ${fmtInt(m.powerMW)} MW`, '#34d399', '#d1fae5');
    drawDiagramChip(ctx, 124, 124, `Günlük ~${fmtInt(m.dailyMWh)} MWh`, '#38bdf8', '#e0f2fe');
  } else if (project.id === 'hurjet') {
    const m = computeHurjetMetrics(st.hurjetMach, st.hurjetAlt);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(-320, -120, 640, 240);
    if (m.machAngleDeg !== null) {
      const rad = (m.machAngleDeg * Math.PI) / 180;
      const coneLen = 230;
      const coneH = Math.tan(rad) * coneLen;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(78, 0); ctx.lineTo(78 - coneLen, -coneH);
      ctx.moveTo(78, 0); ctx.lineTo(78 - coneLen, coneH);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(78, 0); ctx.lineTo(-22, -14); ctx.lineTo(-78, -56); ctx.lineTo(-96, -56);
    ctx.lineTo(-68, -14); ctx.lineTo(-104, -10); ctx.lineTo(-104, 10);
    ctx.lineTo(-68, 14); ctx.lineTo(-96, 56); ctx.lineTo(-78, 56);
    ctx.lineTo(-22, 14); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-104, -7, 14, 14);
    const jetLen = 34 + (m.mach - 0.5) * 48 + Math.sin(phase * 12) * 5;
    drawArrow2D(ctx, -106, 0, -106 - jetLen, 0, m.mach >= 1 ? '#f59e0b' : '#38bdf8', 4, 8);
    drawDiagramChip(ctx, 0, -122, m.machAngleDeg ? `Süpersonik Şok Konisi · α = ${fmtNum(m.machAngleDeg, 1)}°` : 'Ses Altı Akış Rejimi', '#ef4444', '#fee2e2');
    drawDiagramChip(ctx, -124, 124, `v = ${fmtInt(m.trueSpeedKmh)} km/sa`, '#34d399', '#d1fae5');
    drawDiagramChip(ctx, 124, 124, `c_s = ${fmtInt(m.soundSpeedMs)} m/s · q = ${fmtNum(m.dynPressKpa, 1)} kPa`, '#fbbf24', '#fef3c7');
  } else if (project.id === 'gokbey') {
    const m = computeGokbeyMetrics(st.gokbeyRpm, st.gokbeyPitch);
    const spin = phase * (m.rpmPct / 45);
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath(); ctx.ellipse(-18, 16, 76, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -2, 46, 18);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(-170, 8, 92, 10);
    ctx.fillRect(-178, -16, 14, 34);
    const bladeR = 136 * Math.abs(Math.cos(spin));
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-18 - bladeR, -16); ctx.lineTo(-18 + bladeR, -16); ctx.stroke();
    drawArrow2D(ctx, -18, -16, -18, -96, '#34d399', 3.2, 9);
    drawArrow2D(ctx, -170, 12, -170, 74, '#fbbf24', 3.0, 9);
    drawDiagramChip(ctx, 0, -122, `Kaldırma: ${fmtNum(m.liftKn, 1)} kN · Pala Ucu: ${fmtInt(m.tipSpeedMs)} m/s`, '#14b8a6', '#ccfbf1');
    drawDiagramChip(ctx, -124, 124, `τ_ana = ${fmtNum(m.torqueKnm, 1)} kN·m`, '#fbbf24', '#fef3c7');
    drawDiagramChip(ctx, 124, 124, `F_kuyruk = ${fmtNum(m.tailForceKn, 2)} kN`, '#38bdf8', '#e0f2fe');
  } else if (project.id === 'tcgistanbul') {
    const m = computeTcgIstanbulMetrics(st.tcgSpeed, st.tcgSea);
    ctx.fillStyle = '#0c2340';
    ctx.fillRect(-340, 48, 680, 142);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(-150, 56); ctx.lineTo(140, 56); ctx.lineTo(175, 22);
    ctx.lineTo(-140, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-60, -14, 110, 36);
    ctx.fillRect(-12, -58, 24, 44);
    const waveR = 45 + ((phase * 45) % 130);
    ctx.strokeStyle = `rgba(59, 130, 246, ${1 - waveR / 185})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -48, waveR, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    drawArrow2D(ctx, 175, 36, 175 + m.speedKnots * 2.6, 36, '#34d399', 3.0, 8);
    drawDiagramChip(ctx, 0, -122, `CENK-S AESA · Doppler f_d = ${fmtInt(m.dopplerHz)} Hz`, '#3b82f6', '#dbeafe');
    drawDiagramChip(ctx, -124, 124, `Hız: ${m.speedKnots} kn (${fmtNum(m.speedMs, 1)} m/s)`, '#34d399', '#d1fae5');
    drawDiagramChip(ctx, 124, 124, `Güç (P ∝ v³): ${fmtNum(m.powerMw, 1)} MW`, '#fbbf24', '#fef3c7');
  } else if (project.id === 'yenisakarya') {
    const experiment = NEW_EXPERIMENTS.yenisakarya;
    const speed = st.yenisakarya ?? experiment.initial;
    const distance = experiment.calculate(speed);
    ctx.fillStyle = '#162c3d';
    ctx.fillRect(-290, 43, 580, 42);
    ctx.fillStyle = '#b8cbdb';
    for (let x = -260; x < 275; x += 28) ctx.fillRect(x, 50, 3, 30);
    ctx.fillRect(-285, 52, 570, 4);
    ctx.fillRect(-285, 75, 570, 4);
    ctx.fillStyle = '#f4f7f9';
    ctx.beginPath();
    ctx.moveTo(-218, 10); ctx.lineTo(109, 10); ctx.quadraticCurveTo(140, 12, 156, 34);
    ctx.lineTo(-218, 36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#05a7c7';
    ctx.fillRect(-218, 31, 363, 5);
    ctx.fillStyle = '#123753';
    for (let x = -208; x <= 112; x += 29) ctx.fillRect(x, 15, 22, 9);
    drawArrow2D(ctx, -220, 105, -220 + distance / experiment.calculate(experiment.max) * 452, 105, '#fbbf24', 3, 7);
    drawDiagramChip(ctx, 0, -108, `${speed} km/sa · ${fmtNum(distance, 1)} m`, '#22d3ee', '#cffafe');
  } else if (project.id === 'imece') {
    const experiment = NEW_EXPERIMENTS.imece;
    const pixels = st.imece ?? experiment.initial;
    const cell = 182 / pixels;
    for (let row = 0; row < pixels; row++) {
      for (let col = 0; col < pixels; col++) {
        const x = (col + 0.5) / pixels;
        const y = (row + 0.5) / pixels;
        const shore = 0.36 + 0.105 * Math.sin(y * 7) + y * 0.27;
        const road = Math.abs(y - x * 0.53 - 0.13) < 0.014;
        ctx.fillStyle = x < shore ? '#256693' : road ? '#e2ce8d' : ((Math.floor(x * 12) + Math.floor(y * 9)) % 3 === 0 ? '#4c824b' : '#827d51');
        ctx.fillRect(-91 + col * cell, -78 + row * cell, cell + 0.15, cell + 0.15);
      }
    }
    ctx.strokeStyle = '#c4ccff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-91, -78, 182, 182);
    drawDiagramChip(ctx, 0, -108, 'Temsili kıyı görüntüsü', '#a5b4fc', '#e0e7ff');
    drawDiagramChip(ctx, 0, 126, `${pixels} × ${pixels} piksel · ${fmtNum(experiment.calculate(pixels), 2)} m/piksel`, '#a5b4fc', '#e0e7ff');
  } else if (project.id === 'yusufeli') {
    const experiment = NEW_EXPERIMENTS.yusufeli;
    const flow = st.yusufeli ?? experiment.initial;
    ctx.fillStyle = '#348eaa';
    ctx.fillRect(-220, -42, 196, 114);
    ctx.fillRect(64, 60, 156, 12);
    ctx.fillStyle = '#89918d';
    ctx.beginPath();
    ctx.moveTo(-24, -78); ctx.lineTo(8, -78); ctx.lineTo(48, 72);
    ctx.lineTo(-46, 72); ctx.quadraticCurveTo(-22, 24, -24, -78);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b1f1ef';
    ctx.lineWidth = 2 + flow / 35;
    ctx.beginPath();
    ctx.moveTo(-95, -28); ctx.lineTo(-70, -28); ctx.lineTo(46, 48);
    ctx.lineTo(119, 48); ctx.stroke();
    const bladeAngle = phase * flow * 0.026;
    ctx.fillStyle = '#163d52';
    ctx.beginPath(); ctx.arc(122, 48, 20, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(122, 48);
    ctx.rotate(bladeAngle);
    ctx.fillStyle = '#f5df9b';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-1, -15, 5, 15);
    }
    ctx.restore();
    drawDiagramChip(ctx, 0, -114, 'Suyun enerjisinden elektrik üretimi', '#2dd4bf', '#ccfbf1');
    drawDiagramChip(ctx, 0, 122, `${flow} m³/s · ${fmtNum(experiment.calculate(flow), 1)} MW`, '#2dd4bf', '#ccfbf1');
  } else if (project.id === 'mikromobilite') {
    const experiment = NEW_EXPERIMENTS.mikromobilite;
    const speed = st.mikromobilite ?? experiment.initial;
    ctx.strokeStyle = '#d5e7ee';
    ctx.lineWidth = 8;
    for (const x of [-112, 108]) {
      ctx.beginPath(); ctx.arc(x, 45, 29, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-112, 45); ctx.lineTo(-80, 52); ctx.lineTo(73, 52);
    ctx.lineTo(100, 26); ctx.lineTo(70, -93); ctx.lineTo(96, -93);
    ctx.stroke();
    drawArrow2D(ctx, -130, 102, -130 + speed * 10, 102, '#fbbf24', 3, 8);
    drawDiagramChip(ctx, 0, 134, `${speed} km/sa · ${formatTy100ExperimentResult(experiment, speed)}`, '#38bdf8', '#e0f2fe');
  } else if (project.id === 'sifiratik') {
    const experiment = NEW_EXPERIMENTS.sifiratik;
    const density = st.sifiratik ?? experiment.initial;
    const targetY = density < 1000 ? -34 : density === 1000 ? 22 : 77;
    ctx.fillStyle = '#2d8096';
    ctx.fillRect(-126, -24, 252, 116);
    ctx.strokeStyle = '#c9f2ed';
    ctx.lineWidth = 4;
    ctx.strokeRect(-126, -64, 252, 156);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-16, targetY - 12, 32, 24);
    drawDiagramChip(ctx, 0, -104, 'Yoğunluğa göre ayırma', '#4ade80', '#dcfce7');
    drawDiagramChip(ctx, 0, 128, `${density} kg/m³ · ${formatTy100ExperimentResult(experiment, density)}`, '#4ade80', '#dcfce7');
  } else if (project.id === 'surdtarim') {
    const experiment = NEW_EXPERIMENTS.surdtarim;
    const height = st.surdtarim ?? experiment.initial;
    const waterY = 35 - height * 20;
    ctx.fillStyle = '#34add1';
    ctx.fillRect(-142, waterY, 59, 43);
    ctx.strokeStyle = '#b5edf0';
    ctx.lineWidth = 4;
    ctx.strokeRect(-142, waterY - 4, 59, 48);
    ctx.beginPath();
    ctx.moveTo(-111, waterY + 43); ctx.lineTo(-111, 76); ctx.lineTo(147, 76); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    for (let x = -62; x < 140; x += 42) {
      ctx.beginPath(); ctx.ellipse(x, 88, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawDiagramChip(ctx, 0, -110, 'Depo yüksekliği ve çıkış basıncı', '#fbbf24', '#fef3c7');
    drawDiagramChip(ctx, 0, 122, `${fmtNum(height, 1)} m · ${formatTy100ExperimentResult(experiment, height)}`, '#fbbf24', '#fef3c7');
  }

  ctx.restore();

  if (showHud) {
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    const badgeText = project.badge || project.title;
    const badgeW = Math.max(118, Math.min(260, Math.ceil(ctx.measureText(badgeText).width) + 24));
    ctx.fillStyle = 'rgba(10, 16, 29, 0.72)';
    ctx.strokeStyle = 'rgba(232, 201, 135, 0.44)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(14, 12, badgeW, 24, 999);
    else ctx.rect(14, 12, badgeW, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7e5b7';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 26, 24.5, badgeW - 20);

    if (opts.isSpeaking) {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.88)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(W - 148, 12, 134, 24, 999);
      else ctx.rect(W - 148, 12, 134, 24);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('● ANLATILIYOR', W - 81, 24.5);
    }
  }
  ctx.restore();
}

/** Full-bleed museum exhibition visual (edge-to-edge like 3B Bilim Müzesi, zero text clutter inside frame). */
function renderBlueprintMuralCanvas(ctx, W, H, project, photoImg = null) {
  const photoMeta = getTy100PhotoMeta(project.id);
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  const drewPhoto = Boolean(photoImg && drawImageCover(
    ctx,
    photoImg,
    0,
    0,
    W,
    H,
    photoMeta?.posX ?? 0.5,
    photoMeta?.posY ?? 0.5
  ));
  if (!drewPhoto) {
    ctx.save();
    ctx.scale(W / 480, H / 358);
    drawProjectArtwork(ctx, 480, 358, project, { phase: 0.35, stepIdx: 2, showHud: false });
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(W * 0.5, H * 0.46, W * 0.38, W * 0.5, H * 0.5, W * 0.80);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,9,16,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Full-bleed 1024×820 gallery visual texture filling 100% of the inner brass frame behind each model. */
function buildBlueprintMuralTexture(THREE, project, maxAniso = 8, photoImg = null) {
  const W = 1024;
  const H = 820;
  const [c, ctx] = makeCanvas(W, H);
  renderBlueprintMuralCanvas(ctx, W, H, project, photoImg);
  const tex = configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
  return {
    tex,
    redraw(img) {
      renderBlueprintMuralCanvas(ctx, W, H, project, img);
      tex.needsUpdate = true;
    }
  };
}

/** Engraved obsidian-and-brass museum wall nameplate mounted cleanly beneath each exhibit frame (matching 3B Bilim Müzesi). */
function buildGalleryWallPlaqueTexture(THREE, project, maxAniso = 8) {
  const W = 1024;
  const H = 220;
  const [c, ctx] = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#16141c');
  bg.addColorStop(1, '#221c22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = project.accent;
  ctx.fillRect(0, 0, 14, H);
  ctx.strokeStyle = 'rgba(232,202,134,0.78)';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#faf5ea';
  ctx.font = '700 54px Georgia, "Times New Roman", serif';
  ctx.fillText(project.title, W * 0.5, 90, W - 80);

  ctx.fillStyle = '#ebd08f';
  ctx.font = '600 28px system-ui, -apple-system, sans-serif';
  const metaLine = [project.year, project.location].filter(Boolean).join('  ·  ');
  ctx.fillText(metaLine, W * 0.5, 148, W - 80);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(project.badge, W * 0.5, 190, W - 80);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/** Official Law No. 2893 proportioned (3:2) woven-silk Turkish flag PBR texture triplet. */
function buildTurkishFlagTextures(THREE, maxAniso = 8) {
  const H = 1024;
  const W = 1536; // Exact 3:2 ratio (1.5 × G)
  const G = H;
  const [cMap, mCtx] = makeCanvas(W, H);
  const [cRough, rCtx] = makeCanvas(W, H);
  const [cBump, bCtx] = makeCanvas(W, H);

  // Official Turkish flag crimson (#E30A17)
  mCtx.fillStyle = '#e30a17';
  mCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = 'rgb(168,168,168)';
  rCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, W, H);

  // Slim white hoist band (1/30 × G)
  const hoistW = G / 30;
  mCtx.fillStyle = '#f8f6f2';
  mCtx.fillRect(0, 0, hoistW, H);

  // Crescent constructed via destination-out on an offscreen layer for crisp edges
  const [cSym, sCtx] = makeCanvas(W, H);
  const outerCx = hoistW + 0.5 * G;
  const cy = 0.5 * G;
  const outerR = 0.25 * G;
  const innerCx = outerCx + 0.0625 * G;
  const innerR = 0.20 * G;
  sCtx.fillStyle = '#ffffff';
  sCtx.beginPath();
  sCtx.arc(outerCx, cy, outerR, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.beginPath();
  sCtx.arc(innerCx, cy, innerR, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.globalCompositeOperation = 'source-over';

  // 5-pointed star tilted directly toward the crescent axis (official Law No. 2893 distance)
  const innerLeftEdge = innerCx - innerR;
  const starR = 0.125 * G;
  const starInnerR = starR * (Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10));
  const starCx = innerLeftEdge + G / 3 + starR;
  sCtx.fillStyle = '#ffffff';
  sCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? starR : starInnerR;
    const px = starCx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) sCtx.moveTo(px, py);
    else sCtx.lineTo(px, py);
  }
  sCtx.closePath();
  sCtx.fill();
  mCtx.drawImage(cSym, 0, 0);

  // Fine silk twill weave ridges for museum textile realism
  mCtx.fillStyle = 'rgba(255,255,255,0.022)';
  bCtx.fillStyle = 'rgba(154,154,154,0.34)';
  for (let y = 0; y < H; y += 4) {
    mCtx.fillRect(0, y, W, 1);
    bCtx.fillRect(0, y, W, 1);
  }
  mCtx.fillStyle = 'rgba(0,0,0,0.024)';
  bCtx.fillStyle = 'rgba(104,104,104,0.28)';
  for (let x = 0; x < W; x += 6) {
    mCtx.fillRect(x, 0, 1, H);
    bCtx.fillRect(x, 0, 1, H);
  }

  // Subtle silk drapery sheen synced with the 3D wave mesh (without dark vertical banding)
  for (let x = 0; x < W; x += 4) {
    const u = x / W;
    const shade = Math.sin(u * Math.PI * 5.0 + 0.35);
    mCtx.fillStyle = shade > 0
      ? `rgba(255,240,236,${(shade * 0.020).toFixed(3)})`
      : `rgba(80,6,14,${(-shade * 0.028).toFixed(3)})`;
    mCtx.fillRect(x, 0, 4, H);
    const rVal = Math.round(166 - shade * 18);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(x, 0, 4, H);
  }
  // Slight seam stitch shadow along edges
  mCtx.strokeStyle = 'rgba(70,6,12,0.28)';
  mCtx.lineWidth = 6;
  mCtx.strokeRect(3, 3, W - 6, H - 6);

  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, clamp: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, clamp: true, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, clamp: true, maxAniso })
  };
}

/** Renders the framed Mustafa Kemal Atatürk museum portrait (upgrades seamlessly when assets/ty100/photos/ataturk.jpg is saved). */
function renderAtaturkPortraitCanvas(ctx, W, H, photoImg = null) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  const bg = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.5, H * 0.72);
  bg.addColorStop(0, '#5a4a3a');
  bg.addColorStop(0.56, '#362b22');
  bg.addColorStop(1, '#1b1511');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(232,202,134,0.88)';
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = 'rgba(232,202,134,0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  const px = 46;
  const py = 46;
  const pw = W - 92;
  const ph = H - 208;

  const drewPhoto = Boolean(photoImg && (() => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    const ok = drawImageCover(ctx, photoImg, px, py, pw, ph, 0.5, 0.22);
    ctx.restore();
    return ok;
  })());

  if (!drewPhoto) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    const cx = W * 0.5;
    const studioBg = ctx.createRadialGradient(cx, py + ph * 0.36, 40, cx, py + ph * 0.45, ph * 0.65);
    studioBg.addColorStop(0, '#6c5a47');
    studioBg.addColorStop(0.58, '#413429');
    studioBg.addColorStop(1, '#221a14');
    ctx.fillStyle = studioBg;
    ctx.fillRect(px, py, pw, ph);

    const coatGrad = ctx.createLinearGradient(cx - 320, py + ph * 0.62, cx + 320, py + ph);
    coatGrad.addColorStop(0, '#14171f');
    coatGrad.addColorStop(0.45, '#1d222d');
    coatGrad.addColorStop(1, '#0e1017');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.moveTo(px + 20, py + ph);
    ctx.quadraticCurveTo(cx - 330, py + ph * 0.72, cx - 140, py + ph * 0.64);
    ctx.lineTo(cx + 140, py + ph * 0.64);
    ctx.quadraticCurveTo(cx + 330, py + ph * 0.72, px + pw - 20, py + ph);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f3eee4';
    ctx.beginPath();
    ctx.moveTo(cx - 72, py + ph * 0.64);
    ctx.lineTo(cx + 72, py + ph * 0.64);
    ctx.lineTo(cx + 22, py + ph);
    ctx.lineTo(cx - 22, py + ph);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#11141b';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 66, py + ph * 0.64);
      ctx.lineTo(cx + side * 144, py + ph * 0.72);
      ctx.lineTo(cx + side * 34, py + ph * 0.98);
      ctx.lineTo(cx + side * 20, py + ph * 0.98);
      ctx.closePath();
      ctx.fill();
    }

    const skinNeck = ctx.createLinearGradient(cx - 50, py + ph * 0.52, cx + 50, py + ph * 0.66);
    skinNeck.addColorStop(0, '#c89b79');
    skinNeck.addColorStop(0.5, '#dfb594');
    skinNeck.addColorStop(1, '#b68766');
    ctx.fillStyle = skinNeck;
    ctx.fillRect(cx - 56, py + ph * 0.50, 112, 130);

    ctx.fillStyle = '#f8f5ee';
    ctx.beginPath();
    ctx.moveTo(cx - 66, py + ph * 0.59);
    ctx.lineTo(cx - 12, py + ph * 0.65);
    ctx.lineTo(cx + 12, py + ph * 0.65);
    ctx.lineTo(cx + 66, py + ph * 0.59);
    ctx.lineTo(cx + 58, py + ph * 0.67);
    ctx.lineTo(cx, py + ph * 0.69);
    ctx.lineTo(cx - 58, py + ph * 0.67);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#faf8f2';
    ctx.strokeStyle = 'rgba(160,148,132,0.5)';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, py + ph * 0.675);
      ctx.lineTo(cx + side * 58, py + ph * 0.652);
      ctx.quadraticCurveTo(cx + side * 66, py + ph * 0.675, cx + side * 56, py + ph * 0.700);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, py + ph * 0.676, 12, 0, Math.PI * 2);
    ctx.fill();

    const hy = py + ph * 0.34;
    const faceGrad = ctx.createRadialGradient(cx - 18, hy - 14, 18, cx, hy + 10, 178);
    faceGrad.addColorStop(0, '#edd0b4');
    faceGrad.addColorStop(0.62, '#d8aa86');
    faceGrad.addColorStop(1, '#ae7f5e');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(cx, hy + 12, 128, 166, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c49270';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 128, hy + 18, 16, 36, side * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const hairGrad = ctx.createLinearGradient(cx - 130, hy - 180, cx + 130, hy - 30);
    hairGrad.addColorStop(0, '#8f7b5b');
    hairGrad.addColorStop(0.45, '#b8a27c');
    hairGrad.addColorStop(1, '#756248');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 126, hy - 18);
    ctx.quadraticCurveTo(cx - 140, hy - 142, cx - 54, hy - 168);
    ctx.quadraticCurveTo(cx + 12, hy - 186, cx + 88, hy - 154);
    ctx.quadraticCurveTo(cx + 138, hy - 118, cx + 126, hy - 18);
    ctx.quadraticCurveTo(cx + 98, hy - 96, cx, hy - 104);
    ctx.quadraticCurveTo(cx - 96, hy - 96, cx - 126, hy - 18);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#7b6647';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 18, hy - 18);
      ctx.quadraticCurveTo(cx + side * 52, hy - 34, cx + side * 86, hy - 22);
      ctx.stroke();
    }

    for (const side of [-1, 1]) {
      const ex = cx + side * 48;
      const ey = hy - 2;
      ctx.fillStyle = '#f2ede6';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 19, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4b7494';
      ctx.beginPath();
      ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18222c';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(136,92,66,0.52)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, hy - 10);
    ctx.lineTo(cx - 5, hy + 46);
    ctx.lineTo(cx + 14, hy + 52);
    ctx.stroke();
    ctx.strokeStyle = '#99624d';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx - 32, hy + 94);
    ctx.quadraticCurveTo(cx, hy + 98, cx + 32, hy + 94);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(238,210,148,0.86)';
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);

  const plateY = py + ph + 24;
  ctx.fillStyle = '#f7ebd0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  ctx.fillText('MUSTAFA KEMAL ATATÜRK', W * 0.5, plateY + 54, W - 120);
  ctx.fillStyle = '#d9b974';
  ctx.font = '700 28px ui-monospace, monospace';
  ctx.fillText('1881  –  193∞', W * 0.5, plateY + 98);
  ctx.restore();
}

function buildAtaturkPortraitBundle(THREE, maxAniso = 8, photoImg = null) {
  const W = 1024;
  const H = 1360;
  const [c, ctx] = makeCanvas(W, H);
  renderAtaturkPortraitCanvas(ctx, W, H, photoImg);
  const tex = configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
  return {
    tex,
    redraw(img) {
      renderAtaturkPortraitCanvas(ctx, W, H, img);
      tex.needsUpdate = true;
    }
  };
}

/** Paints a 768×244 lectern brass-bordered curatorial plaque with optional real photo thumbnail. */
function renderPlaqueCanvas(ctx, W, H, project, photoImg = null) {
  const photoMeta = getTy100PhotoMeta(project.id);
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#141219');
  bg.addColorStop(1, '#211922');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = project.accent;
  ctx.fillRect(0, 0, 16, H);
  ctx.strokeStyle = 'rgba(230,200,130,0.82)';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = 'rgba(230,200,130,0.30)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  let hasThumb = false;
  if (photoImg) {
    const tx = W - 232;
    const ty = 32;
    const tw = 198;
    const th = 180;
    ctx.save();
    ctx.beginPath();
    ctx.rect(tx, ty, tw, th);
    ctx.clip();
    hasThumb = drawImageCover(ctx, photoImg, tx, ty, tw, th, photoMeta?.posX ?? 0.5, photoMeta?.posY ?? 0.5);
    ctx.restore();
    if (hasThumb) {
      ctx.strokeStyle = 'rgba(234,204,138,0.78)';
      ctx.lineWidth = 3;
      ctx.strokeRect(tx, ty, tw, th);
    }
  }

  const maxTextW = hasThumb ? W - 294 : W - 76;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ebd08f';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText(`${project.categoryLabel.toLocaleUpperCase('tr-TR')} · ${project.location.toLocaleUpperCase('tr-TR')}`, 42, 62, maxTextW);

  ctx.fillStyle = '#faf6ee';
  ctx.font = '700 50px Georgia, "Times New Roman", serif';
  ctx.fillText(project.title, 42, 134, maxTextW);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 23px system-ui, -apple-system, sans-serif';
  const badgeLine = [project.badge, project.year].filter(Boolean).join('  ·  ');
  ctx.fillText(badgeLine, 42, 192, maxTextW);
  ctx.restore();
}

/** High-resolution lectern brass-bordered curatorial plaque texture with photo redraw hook. */
function makePlaqueTexture(THREE, project, maxAniso = 8, photoImg = null) {
  const W = 768;
  const H = 244;
  const [c, ctx] = makeCanvas(W, H);
  renderPlaqueCanvas(ctx, W, H, project, photoImg);
  const tex = configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
  return {
    tex,
    redraw(img) {
      renderPlaqueCanvas(ctx, W, H, project, img);
      tex.needsUpdate = true;
    }
  };
}

/** Entrance reverse-wall carved header lintel plaque. */
function buildEntranceLintelTexture(THREE, title, sub, maxAniso = 6) {
  const W = 768;
  const H = 160;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#1e161a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.fillStyle = '#faf3e4';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, 78);
  ctx.fillStyle = '#e5c67f';
  ctx.font = '700 20px ui-monospace, monospace';
  ctx.fillText(sub, W / 2, 122);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/** Satin stealth aircraft skin texture with crisp sawtooth RAM panel seams. */
function buildStealthSkinTexture(THREE, baseHex, seamHex, accentHex = null) {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  const rng = createSeededRng(accentHex ? 515 : 818);
  for (let i = 0; i < 24; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(x, y, 48 + rng() * 110, 28 + rng() * 70);
  }
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  for (const y of [86, 178, 256, 334, 426]) {
    ctx.beginPath();
    for (let x = 0; x <= S; x += 32) {
      const zy = y + ((x / 32) % 2 === 0 ? -8 : 8);
      if (x === 0) ctx.moveTo(x, zy);
      else ctx.lineTo(x, zy);
    }
    ctx.stroke();
  }
  for (const x of [96, 198, 314, 416]) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 18, S);
    ctx.stroke();
  }
  if (accentHex) {
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 242, S, 28);
  }
  stampMicroGrain(ctx, S, S, 0.025, 909, 1800);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, maxAniso: 4 });
}

/** Illuminated Togg T10X signature tulip (lale) front grille texture. */
function buildToggGrilleTexture(THREE) {
  const W = 512;
  const H = 160;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 12, W - 16, H - 24);
  // Signature angled metallic tulip blades mirroring from center emblem
  for (let i = 1; i <= 7; i++) {
    const dx = 34 + i * 28;
    const h = 44 - i * 2.5;
    for (const sgn of [-1, 1]) {
      const cx = W / 2 + sgn * dx;
      ctx.strokeStyle = i <= 4 ? '#e2e8f0' : '#94a3b8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx - sgn * 8, H / 2 - h);
      ctx.lineTo(cx + sgn * 8, H / 2);
      ctx.lineTo(cx - sgn * 8, H / 2 + h);
      ctx.stroke();
    }
  }
  // Glowing dual-arrow Togg emblem centered in the grille
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 22, H / 2 - 22); ctx.lineTo(W / 2 - 4, H / 2); ctx.lineTo(W / 2 - 22, H / 2 + 22);
  ctx.moveTo(W / 2 + 22, H / 2 - 22); ctx.lineTo(W / 2 + 4, H / 2); ctx.lineTo(W / 2 + 22, H / 2 + 22);
  ctx.stroke();
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 4 });
}

/** High-resolution 1024×256 TCG Anadolu (L-400) non-skid flight deck markings. */
function buildDeckTexture(THREE, maxAniso = 6) {
  const W = 1024;
  const H = 256;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, W, H);
  stampMicroGrain(ctx, W, H, 0.055, 400, 5600);
  // Subtle wheel-touchdown rubber streaks along launch lane
  const streak = ctx.createLinearGradient(80, 0, 920, 0);
  streak.addColorStop(0, 'rgba(15,23,42,0.06)');
  streak.addColorStop(0.5, 'rgba(15,23,42,0.34)');
  streak.addColorStop(1, 'rgba(15,23,42,0.08)');
  ctx.fillStyle = streak;
  ctx.fillRect(72, 68, 860, 72);

  ctx.strokeStyle = 'rgba(248,250,252,0.84)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 22, W - 40, H - 44);
  ctx.strokeStyle = 'rgba(251,191,36,0.72)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(28, 30, W - 56, H - 60);

  // Dashed STOL runway axis & ramp chevron bars
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.setLineDash([28, 20]);
  ctx.beginPath();
  ctx.moveTo(46, 102);
  ctx.lineTo(960, 102);
  ctx.stroke();
  ctx.setLineDash([]);

  // 6 numbered helicopter / UCAV landing spots
  const spots = [140, 280, 420, 560, 700, 840];
  spots.forEach((sx, i) => {
    ctx.strokeStyle = 'rgba(251,191,36,0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, 102, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248,250,252,0.9)';
    ctx.font = '800 22px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), sx, 103);
  });

  // Aircraft elevator safety perimeter framing
  for (const ex of [210, 625]) {
    ctx.strokeStyle = 'rgba(239,68,68,0.82)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(ex, 166, 98, 56);
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('L-400', 816, 202);
  ctx.fillText('400', 54, 202);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/** Animated marine basin surface ripples texture for Anadolu & Çanakkale dioramas. */
function buildWaterRippleTexture(THREE) {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const rng = createSeededRng(771);
  ctx.fillStyle = '#0c4f78';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 65; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const w = 18 + rng() * 54;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(125,211,252,0.16)' : 'rgba(7,37,62,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.2 + rng() * 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, repeatX: 2.4, repeatY: 2.4, maxAniso: 4 });
}

/** Reinforced pre-stressed concrete tendon & gallery texture for Akkuyu VVER-1200 cylinders. */
function buildReactorConcreteTexture(THREE) {
  const W = 256;
  const H = 128;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#e5e0d5';
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 16) {
    ctx.fillStyle = 'rgba(110,104,95,0.26)';
    ctx.fillRect(x, 0, 2, H);
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.fillRect(x + 2, 0, 1.5, H);
  }
  for (const y of [28, 64, 98]) {
    ctx.fillStyle = 'rgba(92,88,82,0.24)';
    ctx.fillRect(0, y, W, 2);
  }
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 14, W, 6);
  stampMicroGrain(ctx, W, H, 0.03, 1200, 900);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, repeatX: 2, repeatY: 1, maxAniso: 4 });
}

/** Dual-carriageway asphalt lane stripes texture for 1915 Çanakkale bridge deck. */
function buildRoadDeckTexture(THREE) {
  const W = 256;
  const H = 64;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#29303b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(248,250,252,0.72)';
  ctx.fillRect(0, 8, W, 2.5);
  ctx.fillRect(0, H - 10.5, W, 2.5);
  ctx.fillStyle = 'rgba(248,250,252,0.62)';
  for (let x = 8; x < W; x += 28) {
    ctx.fillRect(x, H * 0.36, 14, 2);
    ctx.fillRect(x, H * 0.64, 14, 2);
  }
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, repeatX: 5, repeatY: 1, maxAniso: 4 });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. ARCHITECTURAL GEOMETRY HELPERS & ATMOSPHERIC SHADERS
 * ═══════════════════════════════════════════════════════════════════════════ */

function createVolumetricBeamMaterial(THREE, colorHex, opacity = 0.075, topFade = 0.80) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTopFade: { value: topFade }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTopFade;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edge = pow(clamp(ndv, 0.0, 1.0), 1.95);
        float vFade = smoothstep(0.0, 0.44, vUv.y) * smoothstep(1.0, uTopFade, vUv.y);
        float alpha = edge * vFade * uOpacity;
        if (alpha < 0.001) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide
  });
}

function createDustMotesSystem(THREE, count = 96, botY = 1.1, topY = 11.4, botR = 4.2, topR = 1.4) {
  const rng = createSeededRng(8849);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const hFrac = rng();
    const y = botY + hFrac * (topY - botY);
    const maxR = botR + (topR - botR) * hFrac;
    const rad = Math.sqrt(rng()) * maxR;
    const ang = rng() * Math.PI * 2;
    positions[i * 3] = Math.cos(ang) * rad;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(ang) * rad;
    phases[i] = rng() * Math.PI * 2;
    sizes[i] = 1.0 + rng() * 1.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffe7ba) }
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.26;
        p.z += cos(uTime * 0.23 + aPhase * 1.3) * 0.26;
        p.y += sin(uTime * 0.19 + aPhase * 0.7) * 0.20;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * (165.0 / max(1.5, -mvPos.z)), 1.5, 7.5);
        vAlpha = 0.20 + 0.18 * sin(uTime * 0.9 + aPhase * 2.1);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float soft = smoothstep(0.5, 0.06, d);
        if (soft < 0.01) discard;
        gl_FragColor = vec4(uColor, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

function createFlutedShaftGeometry(THREE, botR, topR, height, flutes = 16) {
  const geo = new THREE.CylinderGeometry(topR, botR, height, flutes * 4, 8, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 1e-4) continue;
    const t = (y + height * 0.5) / height;
    const entasis = 1.0 + 0.032 * Math.sin(t * Math.PI);
    const endFade = Math.min(1, Math.min(t / 0.09, (1 - t) / 0.09));
    const smoothFade = endFade * endFade * (3 - 2 * endFade);
    const theta = Math.atan2(z, x);
    const fluteWave = Math.pow(Math.abs(Math.sin(theta * flutes * 0.5)), 1.55);
    const scale = entasis * (1.0 - 0.052 * smoothFade * fluteWave);
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function createFlutedColumn(THREE, height, radius, stoneMat, brassMat, cache, castShadow = true) {
  const key = `${height.toFixed(2)}_${radius.toFixed(2)}`;
  let gSet = cache.get(key);
  if (!gSet) {
    const plinthH = radius * 0.62;
    const baseH = radius * 0.82;
    const capH = radius * 0.86;
    const abacusH = radius * 0.36;
    const shaftH = Math.max(0.4, height - plinthH - baseH - capH - abacusH);
    const basePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(radius * 1.38, 0),
      new THREE.Vector2(radius * 1.42, baseH * 0.16),
      new THREE.Vector2(radius * 1.32, baseH * 0.34),
      new THREE.Vector2(radius * 1.14, baseH * 0.52),
      new THREE.Vector2(radius * 1.24, baseH * 0.72),
      new THREE.Vector2(radius * 1.18, baseH * 0.86),
      new THREE.Vector2(radius * 1.02, baseH)
    ];
    const capPts = [
      new THREE.Vector2(radius * 0.88, 0),
      new THREE.Vector2(radius * 0.99, capH * 0.14),
      new THREE.Vector2(radius * 0.93, capH * 0.28),
      new THREE.Vector2(radius * 1.12, capH * 0.62),
      new THREE.Vector2(radius * 1.34, capH * 0.86),
      new THREE.Vector2(radius * 1.38, capH),
      new THREE.Vector2(0.01, capH)
    ];
    gSet = {
      plinthH, baseH, capH, abacusH, shaftH,
      plinth: new THREE.BoxGeometry(radius * 2.95, plinthH, radius * 2.95),
      base: new THREE.LatheGeometry(basePts, 26),
      shaft: createFlutedShaftGeometry(THREE, radius, radius * 0.87, shaftH, 16),
      neck: new THREE.TorusGeometry(radius * 0.91, radius * 0.065, 10, 26),
      cap: new THREE.LatheGeometry(capPts, 26),
      abacus: new THREE.BoxGeometry(radius * 2.92, abacusH, radius * 2.92)
    };
    cache.set(key, gSet);
  }
  const grp = new THREE.Group();
  const plinth = new THREE.Mesh(gSet.plinth, stoneMat);
  plinth.position.y = gSet.plinthH * 0.5;
  const base = new THREE.Mesh(gSet.base, stoneMat);
  base.position.y = gSet.plinthH;
  const shaft = new THREE.Mesh(gSet.shaft, stoneMat);
  shaft.position.y = gSet.plinthH + gSet.baseH + gSet.shaftH * 0.5;
  shaft.castShadow = castShadow;
  shaft.receiveShadow = true;
  const neck = new THREE.Mesh(gSet.neck, brassMat);
  neck.rotation.x = Math.PI / 2;
  neck.position.y = gSet.plinthH + gSet.baseH + gSet.shaftH;
  const cap = new THREE.Mesh(gSet.cap, stoneMat);
  cap.position.y = gSet.plinthH + gSet.baseH + gSet.shaftH;
  const abacus = new THREE.Mesh(gSet.abacus, stoneMat);
  abacus.position.y = height - gSet.abacusH * 0.5;
  grp.add(plinth, base, shaft, neck, cap, abacus);
  return grp;
}

function createArchBayGeometry(THREE, outerHalfW, innerHalfW, baseY, topY, springY, archRise, depth) {
  const s = new THREE.Shape();
  s.moveTo(-outerHalfW, baseY);
  s.lineTo(-innerHalfW, baseY);
  s.lineTo(-innerHalfW, springY);
  const segs = 28;
  for (let i = 1; i < segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    s.lineTo(Math.cos(a) * innerHalfW, springY + Math.sin(a) * archRise);
  }
  s.lineTo(innerHalfW, springY);
  s.lineTo(innerHalfW, baseY);
  s.lineTo(outerHalfW, baseY);
  s.lineTo(outerHalfW, topY);
  s.lineTo(-outerHalfW, topY);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 24
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createArchTrimGeometry(THREE, innerHalfW, springY, archRise, bandW, depth) {
  const s = new THREE.Shape();
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    const x = Math.cos(a) * (innerHalfW + bandW);
    const y = springY + Math.sin(a) * (archRise + bandW);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = (i / segs) * Math.PI;
    s.lineTo(Math.cos(a) * innerHalfW, springY + Math.sin(a) * archRise);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createSteppedFrameGeometry(THREE, innerW, innerH, borderW, depth) {
  const hw = innerW * 0.5;
  const hh = innerH * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-(hw + borderW), -(hh + borderW));
  s.lineTo(hw + borderW, -(hh + borderW));
  s.lineTo(hw + borderW, hh + borderW);
  s.lineTo(-(hw + borderW), hh + borderW);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-hw, -hh);
  hole.lineTo(hw, -hh);
  hole.lineTo(hw, hh);
  hole.lineTo(-hw, hh);
  hole.closePath();
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createRotundaDeckGeometry(THREE, halfW, zMin, zMax, holeRadius, depth) {
  const s = new THREE.Shape();
  // After rotateX(-PI/2), shape (x, y) maps to world (x, z_ext, -y)
  s.moveTo(-halfW, -zMax);
  s.lineTo(halfW, -zMax);
  s.lineTo(halfW, -zMin);
  s.lineTo(-halfW, -zMin);
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 56 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createDrumCollarGeometry(THREE, innerR, outerR, height, segments = 56) {
  const pts = [
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(innerR + 0.06, 0),
    new THREE.Vector2(innerR, height * 0.16),
    new THREE.Vector2(innerR + 0.09, height * 0.34),
    new THREE.Vector2(innerR + 0.02, height * 0.58),
    new THREE.Vector2(innerR - 0.04, height * 0.84),
    new THREE.Vector2(innerR, height),
    new THREE.Vector2(outerR, height)
  ];
  return new THREE.LatheGeometry(pts, segments);
}

function createPleatedDrapeGeometry(THREE, width, height) {
  const geo = new THREE.PlaneGeometry(width, height, 22, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width * 0.5) / width;
    const v = (y + height * 0.5) / height; // 0 bottom, 1 top
    const pinch = 1.0 - 0.34 * Math.exp(-Math.pow((v - 0.34) / 0.18, 2));
    const nx = x * pinch;
    const fold = Math.sin(u * Math.PI * 10) * (0.095 + (1 - v) * 0.03) + Math.sin(u * Math.PI * 5 + 0.7) * 0.045;
    pos.setX(i, nx);
    pos.setZ(i, fold + (1 - pinch) * 0.14);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGooseneckLamp(THREE, brassMat, bulbMat) {
  const g = new THREE.Group();
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.03, 14), brassMat);
  rose.rotation.x = Math.PI / 2;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.09, 0.16),
    new THREE.Vector3(0, 0.06, 0.38),
    new THREE.Vector3(0, -0.04, 0.50)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.014, 8, false), brassMat);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 12), brassMat);
  hood.rotation.z = Math.PI / 2;
  hood.position.set(0, -0.055, 0.52);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.04), bulbMat);
  strip.rotation.x = Math.PI * 0.62;
  strip.position.set(0, -0.082, 0.50);
  g.add(rose, arm, hood, strip);
  return g;
}

function createMuseumBench(THREE, seatMaterial, frameMaterial) {
  const bench = new THREE.Group();
  const seat = exhibitBox(THREE, seatMaterial, [2.50, 0.13, 0.70], [0, 0.47, 0]);
  seat.castShadow = true;
  bench.add(seat);
  for (const x of [-0.88, 0.88]) {
    bench.add(exhibitBox(THREE, frameMaterial, [0.10, 0.42, 0.63], [x, 0.21, 0]));
  }
  return bench;
}

function createChandelier(THREE, brassMat, bulbMat) {
  const g = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.12, 24), brassMat);
  canopy.position.y = 0.80;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.78, 12), brassMat);
  stem.position.y = 0.40;
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.038, 12, 48), brassMat);
  outerRing.rotation.x = Math.PI / 2;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.026, 10, 36), brassMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -0.18;
  g.add(canopy, stem, outerRing, innerRing);

  const globeGeo = new THREE.SphereGeometry(0.095, 14, 12);
  const cupGeo = new THREE.CylinderGeometry(0.055, 0.03, 0.05, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gx = Math.cos(a) * 1.18;
    const gz = Math.sin(a) * 1.18;
    const cup = new THREE.Mesh(cupGeo, brassMat);
    cup.position.set(gx, 0.05, gz);
    const globe = new THREE.Mesh(globeGeo, bulbMat);
    globe.position.set(gx, 0.135, gz);
    g.add(cup, globe);
    if (i % 2 === 0) {
      const rodPts = [new THREE.Vector3(0, 0.74, 0), new THREE.Vector3(gx, 0.02, gz)];
      const rod = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(rodPts[0], rodPts[1]), 2, 0.008, 6, false), brassMat);
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 6), brassMat);
      spoke.position.set(Math.cos(a) * 0.9, -0.08, Math.sin(a) * 0.9);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a;
      g.add(rod, spoke);
    }
  }
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), bulbMat);
  finial.position.y = -0.22;
  g.add(finial);
  return g;
}

function createPlanterUrn(THREE, stoneMat, darkMat, brassMat, aoTex, leafMats, seed = 1) {
  const g = new THREE.Group();
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 1.52),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.56, depthWrite: false })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.016;
  g.add(ao);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.76), darkMat);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.64), stoneMat);
  step.position.y = 0.28;
  const brassBase = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 24), brassMat);
  brassBase.rotation.x = Math.PI / 2;
  brassBase.position.y = 0.34;
  g.add(plinth, step, brassBase);

  const urnPts = [
    new THREE.Vector2(0.01, 0.32),
    new THREE.Vector2(0.25, 0.32),
    new THREE.Vector2(0.22, 0.40),
    new THREE.Vector2(0.15, 0.50),
    new THREE.Vector2(0.28, 0.66),
    new THREE.Vector2(0.39, 0.88),
    new THREE.Vector2(0.41, 1.06),
    new THREE.Vector2(0.46, 1.14),
    new THREE.Vector2(0.38, 1.15),
    new THREE.Vector2(0.34, 1.06)
  ];
  const urn = new THREE.Mesh(new THREE.LatheGeometry(urnPts, 24), stoneMat);
  urn.castShadow = true;
  urn.receiveShadow = true;
  const rimBrass = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.016, 8, 28), brassMat);
  rimBrass.rotation.x = Math.PI / 2;
  rimBrass.position.y = 1.135;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.33, 0.05, 18),
    new THREE.MeshStandardMaterial({ color: 0x3b2e24, roughness: 0.98 })
  );
  soil.position.y = 1.08;
  g.add(urn, rimBrass, soil);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, 1.05, 10), barkMat);
  trunk.position.y = 1.56;
  trunk.rotation.z = (seed % 2 === 0 ? 1 : -1) * 0.04;
  g.add(trunk);

  const branchOffsets = [
    [-0.14, 2.02,  0.09,  0.26,  0.14],
    [ 0.15, 2.06, -0.08, -0.24, -0.16],
    [ 0.03, 2.12,  0.14,  0.06, -0.24]
  ];
  for (const [bx, by, bz, rz, rx] of branchOffsets) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.034, 0.56, 7), barkMat);
    br.position.set(bx * 0.55, by - 0.16, bz * 0.55);
    br.rotation.set(rx, 0, rz);
    g.add(br);
  }

  const rng = createSeededRng(9100 + seed * 73);
  const clusterGeo = new THREE.IcosahedronGeometry(0.24, 1);
  for (let i = 0; i < 13; i++) {
    const a = (i / 11) * Math.PI * 2 + rng() * 0.45;
    const tier = i < 6 ? 0 : (i < 11 ? 1 : 2);
    const rad = tier === 0 ? 0.28 + rng() * 0.14 : (tier === 1 ? 0.18 + rng() * 0.11 : 0.04 + rng() * 0.06);
    const cy = 2.02 + tier * 0.28 + (rng() - 0.5) * 0.14;
    const leaf = new THREE.Mesh(clusterGeo, leafMats[i % leafMats.length]);
    leaf.position.set(Math.cos(a) * rad, cy, Math.sin(a) * rad);
    const sx = 0.88 + rng() * 0.46;
    const sy = 0.68 + rng() * 0.34;
    const sz = 0.88 + rng() * 0.46;
    leaf.scale.set(sx, sy, sz);
    leaf.rotation.set(rng() * 1.4, rng() * 3.1, rng() * 1.4);
    leaf.castShadow = false;
    g.add(leaf);
  }
  return g;
}

function createTorchere(THREE, stoneMat, brassMat, bulbMat, aoTex) {
  const g = new THREE.Group();
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.65, depthWrite: false })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.018;
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.30, 0.09),
    new THREE.Vector2(0.20, 0.18),
    new THREE.Vector2(0.11, 0.28),
    new THREE.Vector2(0.095, 1.28),
    new THREE.Vector2(0.16, 1.44),
    new THREE.Vector2(0.26, 1.56),
    new THREE.Vector2(0.23, 1.62),
    new THREE.Vector2(0.01, 1.60)
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), stoneMat);
  body.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 24), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.32;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.02, 8, 28), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.58;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), bulbMat);
  bowl.position.y = 1.56;
  g.add(ao, body, collar, rim, bowl);
  return g;
}

function createSweptDisplayPylon(THREE, brassMat, steelMat, height = 0.78) {
  const g = new THREE.Group();
  const basePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.27, 0.028),
    new THREE.Vector2(0.19, 0.056),
    new THREE.Vector2(0.09, 0.085),
    new THREE.Vector2(0.01, 0.09)
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(basePts, 28), brassMat));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.01, 8, 32), steelMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.022;
  g.add(ring);

  const blade = new THREE.Shape();
  blade.moveTo(-0.08, 0.05);
  blade.lineTo(0.09, 0.05);
  blade.quadraticCurveTo(0.15, height * 0.48, 0.04, height);
  blade.lineTo(-0.05, height);
  blade.quadraticCurveTo(0.04, height * 0.48, -0.08, 0.05);
  const bladeGeo = new THREE.ExtrudeGeometry(blade, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.016);
  const strut = new THREE.Mesh(bladeGeo, steelMat);
  strut.castShadow = true;
  g.add(strut);

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), brassMat);
  joint.position.y = height;
  g.add(joint);
  return g;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. SCULPTED 3D ENGINEERING SCALE MODELS
 * ═══════════════════════════════════════════════════════════════════════════ */

// Cross sections along X give the exhibit shells rounded corners and tapered ends.
function loftExhibitShell(THREE, stations, material, segments = 32) {
  const positions = [];
  const indices = [];
  for (const [x, bottom, top, halfWidth] of stations) {
    for (let i = 0; i < segments; i++) {
      const angle = i * Math.PI * 2 / segments;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      positions.push(
        x,
        (top + bottom) / 2 + Math.sign(cos) * Math.abs(cos) ** 0.65 * (top - bottom) / 2,
        Math.sign(sin) * Math.abs(sin) ** 0.68 * halfWidth
      );
    }
  }
  for (let section = 0; section < stations.length - 1; section++) {
    for (let i = 0; i < segments; i++) {
      const a = section * segments + i;
      const b = section * segments + (i + 1) % segments;
      indices.push(a, b, a + segments, b, b + segments, a + segments);
    }
  }
  for (const section of [0, stations.length - 1]) {
    const [x, bottom, top] = stations[section];
    const center = positions.length / 3;
    positions.push(x, (bottom + top) / 2, 0);
    for (let i = 0; i < segments; i++) {
      const a = section * segments + i;
      const b = section * segments + (i + 1) % segments;
      if (section === 0) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shell = new THREE.Mesh(geometry, material);
  shell.castShadow = true;
  return shell;
}

function exhibitTextMaterial(THREE, text, color = '#f3f4f6', background = null) {
  const [canvas, ctx] = makeCanvas(256, 64);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 256, 64);
  }
  ctx.fillStyle = color;
  ctx.font = 'bold 45px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33, 244);
  const map = configureTexture(THREE, new THREE.CanvasTexture(canvas), { srgb: true, clamp: true });
  return new THREE.MeshStandardMaterial({ map, alphaTest: 0.40, roughness: 0.68, polygonOffset: true, polygonOffsetFactor: -1 });
}

function exhibitMark(THREE, material, size, position, rotationY = 0) {
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
  mark.position.set(...position);
  mark.rotation.y = rotationY;
  return mark;
}

function exhibitBox(THREE, material, size, position) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  box.position.set(...position);
  return box;
}

function addDeckRail(THREE, parent, material, from, to, y, z) {
  const length = to - from;
  const railHeight = 0.030;
  const rail = exhibitBox(THREE, material, [length, 0.005, 0.005], [(from + to) / 2, y + railHeight, z]);
  parent.add(rail);
  const posts = Math.ceil(length / 0.095);
  const postGeo = new THREE.BoxGeometry(0.0045, railHeight, 0.0045);
  for (let i = 0; i <= posts; i++) {
    const post = new THREE.Mesh(postGeo, material);
    post.position.set(from + length * i / posts, y + railHeight / 2, z);
    parent.add(post);
  }
}

function makeExhibitFlagMaterial(THREE) {
  const [canvas, ctx] = makeCanvas(144, 96);
  ctx.fillStyle = '#d30e22';
  ctx.fillRect(0, 0, 144, 96);
  ctx.fillStyle = '#fefefe';
  ctx.beginPath();
  ctx.arc(48, 48, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d30e22';
  ctx.beginPath();
  ctx.arc(54, 48, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fefefe';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI + i * Math.PI / 5;
    const radius = i % 2 === 0 ? 13 : 5.2;
    ctx.lineTo(80 + Math.cos(angle) * radius, 48 + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  return new THREE.MeshStandardMaterial({
    map: configureTexture(THREE, new THREE.CanvasTexture(canvas), { srgb: true, clamp: true }),
    roughness: 0.65,
    side: THREE.DoubleSide
  });
}

function addDisplayLandingGear(THREE, aircraft, legs) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x9ca3a8, metalness: 0.55, roughness: 0.49 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.87 });
  for (const [x, z, length, radius] of legs) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.20, length, 10), metal);
    post.position.set(x, -length / 2, z);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.57, 20), tire);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, -length, z);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.57, radius * 0.57, radius * 0.60, 16), metal);
    cap.rotation.copy(wheel.rotation);
    cap.position.copy(wheel.position);
    aircraft.add(post, wheel, cap);
  }
}

function buildToggModel(THREE, brassMat) {
  const root = new THREE.Group();
  const bodyMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x183c55,
        metalness: 0.62,
        roughness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
        envMapIntensity: 1.15
      })
    : new THREE.MeshStandardMaterial({ color: 0x183c55, metalness: 0.66, roughness: 0.22 });
  const glassMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x0c1524,
        metalness: 0.15,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.35
      })
    : new THREE.MeshStandardMaterial({ color: 0x0c1524, metalness: 0.85, roughness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.56, metalness: 0.22 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, metalness: 0.92, roughness: 0.14 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.82, metalness: 0.06 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.86, roughness: 0.30 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.5, roughness: 0.32 });

  // Underfloor segmented lithium-ion battery status pack
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.52,
    roughness: 0.28,
    metalness: 0.35
  });
  const chassisTray = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 0.78), trimMat);
  chassisTray.position.set(0.01, 0.20, 0);
  const battery = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.063, 0.72), batteryMat);
  battery.position.set(0.0, 0.215, 0);
  root.add(chassisTray, battery);

  const lowerBody = loftExhibitShell(THREE, [
    [-1.055, 0.27, 0.57, 0.34], [-0.95, 0.23, 0.63, 0.41],
    [-0.64, 0.21, 0.655, 0.442], [-0.29, 0.22, 0.644, 0.413],
    [0.30, 0.22, 0.643, 0.412], [0.59, 0.22, 0.627, 0.441],
    [0.84, 0.23, 0.594, 0.416], [0.995, 0.24, 0.558, 0.370],
    [1.055, 0.28, 0.538, 0.31]
  ], bodyMat);
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // Sculpted fastback SUV greenhouse (tinted glass core + body-color roof crown & C-pillar)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.77, 0.61);
  cabShape.lineTo(0.40, 0.60);
  cabShape.quadraticCurveTo(0.24, 0.84, 0.04, 0.90);
  cabShape.lineTo(-0.56, 0.89);
  cabShape.quadraticCurveTo(-0.71, 0.85, -0.77, 0.61);
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 0.64,
    bevelEnabled: true,
    bevelThickness: 0.068,
    bevelSize: 0.032,
    bevelSegments: 3
  });
  cabGeo.translate(0, 0, -0.32);
  const cabin = new THREE.Mesh(cabGeo, glassMat);
  cabin.castShadow = true;
  root.add(cabin);

  // Painted roof arch cap + subtle integrated rear spoiler + roof rails + shark-fin antenna
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.74, 0.88);
  roofShape.lineTo(0.06, 0.905);
  roofShape.quadraticCurveTo(-0.08, 0.96, -0.58, 0.945);
  roofShape.lineTo(-0.80, 0.91);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.018,
    bevelSegments: 3
  });
  roofGeo.translate(0, 0, -0.31);
  root.add(new THREE.Mesh(roofGeo, bodyMat));

  const moonroof = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.016, 0.50), glassMat);
  moonroof.position.set(-0.27, 0.962, 0);
  root.add(moonroof);

  for (const sz of [-0.28, 0.28]) {
    const side = Math.sign(sz);
    const windowOutline = [[-0.72, 0.635], [-0.59, 0.836], [-0.12, 0.868], [0.08, 0.847], [0.33, 0.637]];
    const glassFrame = flatProfile(THREE, windowOutline, 0.010, chromeMat);
    glassFrame.position.z = side * 0.349;
    const sideGlass = flatProfile(THREE, [[-0.685, 0.653], [-0.58, 0.816], [-0.12, 0.849], [0.07, 0.829], [0.30, 0.653]], 0.012, glassMat);
    sideGlass.position.z = side * 0.357;
    const bPillar = flatProfile(THREE, [[-0.258, 0.646], [-0.249, 0.856], [-0.204, 0.860], [-0.218, 0.646]], 0.015, trimMat);
    bPillar.position.z = side * 0.361;
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.043, 0.028), trimMat);
    rocker.position.set(0, 0.269, side * 0.381);
    const rockerEdge = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.009, 0.012), chromeMat);
    rockerEdge.position.set(0, 0.271, side * 0.398);
    const doorJoint = flatProfile(THREE, [[-0.235, 0.615], [-0.226, 0.615], [-0.243, 0.322], [-0.251, 0.325]], 0.003, trimMat);
    doorJoint.position.z = side * 0.414;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.022), chromeMat);
    rail.position.set(-0.29, 0.968, sz);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.018, 0.014), chromeMat);
    belt.position.set(-0.18, 0.625, sz * 1.45);
    // Painted sculpted C-pillar wing
    const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.27, 0.03), bodyMat);
    cPil.position.set(-0.66, 0.76, sz * 1.32);
    cPil.rotation.z = 0.42;
    // Flush door handle blades
    const hF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.018), chromeMat);
    hF.position.set(0.05, 0.54, sz * 1.66);
    const hR = hF.clone();
    hR.position.x = -0.36;
    // Aerodynamic wing mirror
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8), bodyMat);
    mir.scale.set(1.25, 0.72, 1.55);
    mir.position.set(0.28, 0.65, sz * 1.66);
    root.add(glassFrame, sideGlass, bPillar, rocker, rockerEdge, doorJoint, rail, belt, cPil, hF, hR, mir);
  }
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 4), trimMat);
  fin.rotation.z = 0.55;
  fin.position.set(-0.62, 0.98, 0);
  root.add(fin);

  // Signature tulip front grille, brushed aluminum skid plates, sharp LED DRLs & rear crimson lightbar
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.174),
    new THREE.MeshBasicMaterial({ map: buildToggGrilleTexture(THREE) })
  );
  grille.rotation.y = Math.PI / 2;
  grille.position.set(1.064, 0.44, 0);
  root.add(grille);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.051, 0.065, 0.59), trimMat);
  bumper.position.set(1.009, 0.292, 0);
  const plateMat = exhibitTextMaterial(THREE, 'T10X', '#1f2937', '#edf2f7');
  root.add(bumper, exhibitMark(THREE, plateMat, [0.20, 0.048], [1.067, 0.309, 0], Math.PI / 2));
  root.add(exhibitMark(THREE, plateMat, [0.19, 0.046], [-1.068, 0.418, 0], -Math.PI / 2));

  const skidF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.58), chromeMat);
  skidF.position.set(0.95, 0.21, 0);
  skidF.rotation.z = 0.28;
  const skidR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.60), chromeMat);
  skidR.position.set(-0.94, 0.22, 0);
  skidR.rotation.z = -0.24;
  root.add(skidF, skidR);

  const drlMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const sz of [-0.31, 0.31]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.019, 0.154), drlMat);
    lamp.position.set(1.042, 0.517, sz);
    lamp.rotation.y = sz > 0 ? 0.32 : -0.32;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.044, 0.162), glassMat);
    housing.position.set(1.026, 0.499, sz);
    housing.rotation.y = lamp.rotation.y;
    const fang = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.028), drlMat);
    fang.position.set(1.045, 0.34, sz * 1.08);
    fang.rotation.x = sz > 0 ? 0.24 : -0.24;
    root.add(housing, lamp, fang);
  }
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.78), trimMat);
  tailHousing.position.set(-1.028, 0.51, 0);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.034, 0.74), tailMat);
  tailBar.position.set(-1.042, 0.51, 0);
  root.add(tailHousing, tailBar);

  // Wheel-arch flare trims & detailed 5-twin-spoke alloy wheels with rotors & calipers
  const wheels = [];
  const archGeo = new THREE.TorusGeometry(0.228, 0.026, 8, 22, Math.PI * 1.06);
  const tireGeo = new THREE.TorusGeometry(0.155, 0.056, 12, 28);
  const rimBarrelGeo = new THREE.CylinderGeometry(0.132, 0.132, 0.11, 24);
  rimBarrelGeo.rotateX(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(0.102, 0.102, 0.024, 20);
  rotorGeo.rotateX(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.009, 0.088, 0.015);

  for (const [wx, wz] of [[0.59, 0.44], [0.59, -0.44], [-0.59, 0.44], [-0.59, -0.44]]) {
    const sgn = wz > 0 ? 1 : -1;
    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.set(wx, 0.22, sgn * 0.445);
    arch.rotation.z = -0.09;
    root.add(arch);

    // Recessed dark wheel well drum
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 18), rubberMat);
    well.rotation.x = Math.PI / 2;
    well.position.set(wx, 0.22, sgn * 0.37);
    root.add(well);

    const wg = new THREE.Group();
    wg.position.set(wx, 0.21, wz);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.scale.z = 1.08;
    const barrel = new THREE.Mesh(rimBarrelGeo, trimMat);
    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.z = sgn * 0.025;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.118, 12), chromeMat);
    hub.rotation.x = Math.PI / 2;
    const capDot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.124, 10), brassMat);
    capDot.rotation.x = Math.PI / 2;
    wg.add(tire, barrel, rotor, hub, capDot);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      for (const split of [-0.084, 0.084]) {
        const sp = new THREE.Mesh(spokeGeo, chromeMat);
        sp.rotation.z = a + split;
        sp.position.set(-Math.sin(a + split) * 0.078, Math.cos(a + split) * 0.078, sgn * 0.062);
        wg.add(sp);
      }
    }
    root.add(wg);
    wheels.push(wg);

    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.042), caliperMat);
    cal.position.set(wx - 0.068, 0.23, wz + sgn * 0.026);
    root.add(cal);
  }

  root.position.y = 0.015;
  return { group: root, wheels, batteryMat };
}

function buildKaanModel(THREE, brassMat) {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x6c7a89, metalness: 0.86, roughness: 0.22 });
  root.add(createSweptDisplayPylon(THREE, brassMat, steelMat, 0.78));

  const jet = new THREE.Group();
  jet.position.y = 0.92;
  jet.rotation.set(0.08, -0.35, 0.10);

  const skinTex = buildStealthSkinTexture(THREE, '#6b7a8c', 'rgba(30,41,59,0.52)');
  const hullMat = new THREE.MeshStandardMaterial({ map: skinTex, color: 0xcbd5e1, metalness: 0.56, roughness: 0.34, envMapIntensity: 0.95 });
  const radomeMat = new THREE.MeshStandardMaterial({ color: 0x58656f, metalness: 0.28, roughness: 0.42 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x263140, metalness: 0.78, roughness: 0.28 });
  const canopyMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x445562,
        emissive: 0x5c2d0c,
        emissiveIntensity: 0.18,
        metalness: 0.65,
        roughness: 0.10,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
      })
    : new THREE.MeshStandardMaterial({ color: 0x445562, metalness: 0.58, roughness: 0.14 });

  // Blended 5th-generation chined stealth fuselage planform (faces +X)
  const fuseShape = new THREE.Shape();
  fuseShape.moveTo(1.48, 0);
  fuseShape.quadraticCurveTo(1.06, 0.13, 0.66, 0.18);
  fuseShape.lineTo(0.46, 0.30);
  fuseShape.lineTo(-0.82, 0.29);
  fuseShape.lineTo(-0.94, 0.18);
  fuseShape.lineTo(-0.84, 0.06);
  fuseShape.lineTo(-0.96, 0);
  fuseShape.lineTo(-0.84, -0.06);
  fuseShape.lineTo(-0.94, -0.18);
  fuseShape.lineTo(-0.82, -0.29);
  fuseShape.lineTo(0.46, -0.30);
  fuseShape.lineTo(0.66, -0.18);
  fuseShape.quadraticCurveTo(1.06, -0.13, 1.48, 0);
  const fuseGeo = new THREE.ExtrudeGeometry(fuseShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.025,
    bevelSegments: 3
  });
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.translate(0, 0.05, 0);
  const fuse = new THREE.Mesh(fuseGeo, hullMat);
  fuse.castShadow = true;
  jet.add(fuse);

  // Faceted radar nosecone tip
  const radome = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.44, 6), radomeMat);
  radome.rotation.z = -Math.PI / 2;
  radome.scale.set(1, 1, 0.68);
  radome.position.set(1.30, 0, 0);
  jet.add(radome);

  // Twin dorsal sculpted engine nacelle humps + cockpit spine fairing
  for (const nz of [-0.145, 0.145]) {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.108, 1.24, 14), hullMat);
    nac.rotation.z = Math.PI / 2;
    nac.scale.set(1, 0.72, 1.05);
    nac.position.set(-0.24, 0.065, nz);
    jet.add(nac);
    // Caret/DSI angled side supersonic air intake lip & dark recessed compressor mouth
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.125, 0.14), hullMat);
    intake.position.set(0.40, -0.005, nz * 1.66);
    intake.rotation.y = nz > 0 ? -0.18 : 0.18;
    const throat = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.095), new THREE.MeshBasicMaterial({ color: 0x090d14 }));
    throat.rotation.y = Math.PI / 2 + (nz > 0 ? -0.25 : 0.25);
    throat.position.set(0.562, -0.005, nz * 1.60);
    jet.add(intake, throat);
  }

  // Forward cockpit spine, subtle ejection seat headrest, green HUD glass & gold-ITO bubble canopy
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.115, 0.88, 12), hullMat);
  spine.rotation.z = Math.PI / 2;
  spine.scale.set(1, 0.74, 0.96);
  spine.position.set(0.02, 0.09, 0);
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.04), new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
  hud.position.set(0.74, 0.125, 0);
  hud.rotation.set(0, Math.PI / 2, -0.45);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), canopyMat);
  canopy.scale.set(2.14, 0.89, 0.72);
  canopy.position.set(0.54, 0.065, 0);
  const canopySill = new THREE.Mesh(new THREE.SphereGeometry(0.18, 30, 12), darkMat);
  canopySill.scale.set(2.18, 0.15, 0.735);
  canopySill.position.copy(canopy.position);
  jet.add(spine, hud, canopySill, canopy);
  addDisplayLandingGear(THREE, jet, [[0.79, 0, 0.205, 0.041], [-0.26, -0.248, 0.229, 0.048], [-0.26, 0.248, 0.229, 0.048]]);

  // Subtle chin EOTS electro-optical targeting diamond prism
  const eots = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), canopyMat);
  eots.position.set(0.92, -0.068, 0);
  jet.add(eots);

  // Beveled trapezoidal diamond main wings + subtle low-viz Turkish crimson tip mark
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.48, 0.23);
  wingShape.lineTo(-0.18, 1.06);
  wingShape.lineTo(-0.52, 0.94);
  wingShape.lineTo(-0.62, 0.24);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  wingGeo.rotateX(Math.PI / 2);
  const wR = new THREE.Mesh(wingGeo, hullMat);
  wR.position.y = 0.012;
  wR.castShadow = true;
  const wL = wR.clone();
  wL.scale.z = -1;
  jet.add(wR, wL);

  const badgeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.2 });
  for (const sz of [-0.66, 0.66]) {
    const rd = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.052, 18), badgeMat);
    rd.rotation.x = -Math.PI / 2;
    rd.position.set(-0.22, 0.024, sz);
    jet.add(rd);
  }

  // Swept beveled all-moving horizontal stabilators
  const stabShape = new THREE.Shape();
  stabShape.moveTo(-0.60, 0.24);
  stabShape.lineTo(-0.88, 0.62);
  stabShape.lineTo(-1.08, 0.54);
  stabShape.lineTo(-0.92, 0.22);
  stabShape.closePath();
  const stabGeo = new THREE.ExtrudeGeometry(stabShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
  stabGeo.rotateX(Math.PI / 2);
  const sR = new THREE.Mesh(stabGeo, darkMat);
  sR.position.y = 0.008;
  const sL = sR.clone();
  sL.scale.z = -1;
  jet.add(sR, sL);

  // Swept trapezoidal twin outward-canted vertical tails
  const finShape = new THREE.Shape();
  finShape.moveTo(0.24, 0);
  finShape.lineTo(-0.08, 0.42);
  finShape.lineTo(-0.30, 0.37);
  finShape.lineTo(-0.22, 0);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 1 });
  finGeo.translate(0, 0, -0.008);
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, hullMat);
    fin.position.set(-0.68, 0.06, sgn * 0.25);
    fin.rotation.x = sgn * 0.49;
    fin.castShadow = true;
    const flash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.032), badgeMat);
    flash.position.set(-0.14, 0.33, 0);
    flash.rotation.z = -0.15;
    fin.add(flash);
    jet.add(fin);
  }

  // Twin serrated vectoring exhaust nozzles + layered Mach shock-diamond afterburner plumes
  const flames = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const nz of [-0.145, 0.145]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.092, 0.11, 16), steelMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(-0.84, 0.01, nz);
    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.082, 0.15, 12), darkMat);
    petals.rotation.z = Math.PI / 2;
    petals.position.set(-0.95, 0.01, nz);
    const coreDisc = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), innerFlameMat);
    coreDisc.rotation.y = -Math.PI / 2;
    coreDisc.position.set(-1.026, 0.01, nz);
    jet.add(collar, petals, coreDisc);

    const flGrp = new THREE.Group();
    flGrp.position.set(-1.14, 0.01, nz);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.44, 14), flameMat);
    outer.rotation.z = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 10), innerFlameMat);
    inner.rotation.z = Math.PI / 2;
    inner.position.x = 0.06;
    flGrp.add(outer, inner);
    jet.add(flGrp);
    flames.push(flGrp);
  }

  // Soft Fresnel-faded aerodynamic Mach shock cone (visible when Mach > 1)
  const shockMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x93e2ff) } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.55);
        float lenFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float alpha = (0.06 + rim * 0.34) * lenFade;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const shockCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.52, 36, 1, true), shockMat);
  shockCone.rotation.z = -Math.PI / 2;
  shockCone.position.set(0.24, 0, 0);
  shockCone.visible = false;
  jet.add(shockCone);

  root.add(jet);
  return { group: root, jet, flames, flameMat, shockCone };
}

function buildKizilelmaModel(THREE, brassMat) {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x5c6672, metalness: 0.84, roughness: 0.24 });
  root.add(createSweptDisplayPylon(THREE, brassMat, steelMat, 0.76));

  const uav = new THREE.Group();
  uav.position.y = 0.90;
  uav.rotation.y = -0.35;

  const skinTex = buildStealthSkinTexture(THREE, '#7f898e', 'rgba(26,32,43,0.33)');
  const hullMat = new THREE.MeshStandardMaterial({ map: skinTex, color: 0xc8d0da, metalness: 0.62, roughness: 0.30, envMapIntensity: 0.98 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.76, roughness: 0.26 });
  const accentMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0x962830, roughness: 0.32, metalness: 0.25, clearcoat: 0.30 })
    : new THREE.MeshStandardMaterial({ color: 0x962830, roughness: 0.37, metalness: 0.3 });

  // Sleek chined stealth unmanned fuselage planform
  const fuseShape = new THREE.Shape();
  fuseShape.moveTo(1.38, 0);
  fuseShape.quadraticCurveTo(0.92, 0.11, 0.44, 0.15);
  fuseShape.lineTo(0.28, 0.22);
  fuseShape.lineTo(-0.74, 0.19);
  fuseShape.lineTo(-0.84, 0.08);
  fuseShape.lineTo(-0.84, -0.08);
  fuseShape.lineTo(-0.74, -0.19);
  fuseShape.lineTo(0.28, -0.22);
  fuseShape.lineTo(0.44, -0.15);
  fuseShape.quadraticCurveTo(0.92, -0.11, 1.38, 0);
  const fuseGeo = new THREE.ExtrudeGeometry(fuseShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.044,
    bevelSize: 0.02,
    bevelSegments: 3
  });
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.translate(0, 0.042, 0);
  const fuse = new THREE.Mesh(fuseGeo, hullMat);
  fuse.castShadow = true;
  uav.add(fuse);

  // Sculpted dorsal avionics fairing + signature crimson Baykar stripe
  const spine = new THREE.Mesh(new THREE.SphereGeometry(0.14, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hullMat);
  spine.scale.set(5.4, 1.17, 0.85);
  spine.position.set(0.08, 0.042, 0);
  uav.add(spine);

  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(0.68, 0);
  stripeShape.lineTo(0.36, 0.055);
  stripeShape.lineTo(-0.48, 0.036);
  stripeShape.lineTo(-0.56, 0);
  stripeShape.lineTo(-0.48, -0.036);
  stripeShape.lineTo(0.36, -0.055);
  stripeShape.closePath();
  const stripeGeo = new THREE.ExtrudeGeometry(stripeShape, { depth: 0.012, bevelEnabled: false });
  stripeGeo.rotateX(Math.PI / 2);
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.scale.set(0.67, 1, 0.54);
  stripe.position.set(-0.11, 0.197, 0);
  uav.add(stripe);

  // Flush lateral DSI intakes + chin EOTS optical turret
  for (const sgn of [-1, 1]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.092, 0.085), darkMat);
    lip.position.set(0.24, 0.005, sgn * 0.195);
    lip.rotation.y = sgn * -0.22;
    uav.add(lip);
  }
  const eots = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.03, 0),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.12 })
  );
  eots.position.set(0.84, -0.058, 0);
  uav.add(eots);

  // Swept beveled controllable forward canards
  const canardPivot = new THREE.Group();
  canardPivot.position.set(0.50, 0.024, 0);
  const canShape = new THREE.Shape();
  canShape.moveTo(0.14, 0.10);
  canShape.lineTo(-0.08, 0.36);
  canShape.lineTo(-0.19, 0.31);
  canShape.lineTo(-0.10, 0.10);
  canShape.closePath();
  const canGeo = new THREE.ExtrudeGeometry(canShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 });
  canGeo.rotateX(Math.PI / 2);
  const cR = new THREE.Mesh(canGeo, hullMat);
  cR.position.y = 0.007;
  const cL = cR.clone();
  cL.scale.z = -1;
  canardPivot.add(cR, cL);
  uav.add(canardPivot);
  addDisplayLandingGear(THREE, uav, [[0.68, 0, 0.165, 0.032], [-0.36, -0.228, 0.195, 0.041], [-0.36, 0.228, 0.195, 0.041]]);

  // Beveled cropped-delta main wing with subtle crimson wingtip stripe
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.26, 0.17);
  wingShape.lineTo(-0.44, 0.90);
  wingShape.lineTo(-0.72, 0.80);
  wingShape.lineTo(-0.64, 0.16);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  wingGeo.rotateX(Math.PI / 2);
  const wR = new THREE.Mesh(wingGeo, hullMat);
  wR.position.y = 0.01;
  wR.castShadow = true;
  const wL = wR.clone();
  wL.scale.z = -1;
  uav.add(wR, wL);

  // Swept beveled twin outward-canted V-tails
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.22, 0);
  tailShape.lineTo(-0.10, 0.34);
  tailShape.lineTo(-0.28, 0.29);
  tailShape.lineTo(-0.18, 0);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 });
  tailGeo.translate(0, 0, -0.007);
  for (const sgn of [-1, 1]) {
    const tFin = new THREE.Mesh(tailGeo, hullMat);
    tFin.position.set(-0.58, 0.05, sgn * 0.16);
    tFin.rotation.x = sgn * 0.56;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.028), accentMat);
    tip.position.set(-0.16, 0.27, 0);
    tip.rotation.z = -0.22;
    tFin.add(tip);
    uav.add(tFin);
  }

  // Petaled single turbofan nozzle & layered glowing exhaust plume
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.08, 0.17, 14), darkMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(-0.88, 0.01, 0);
  const exhaust = new THREE.Group();
  exhaust.position.set(-1.12, 0.01, 0);
  const exOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.062, 0.38, 14),
    new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.80, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  exOuter.rotation.z = Math.PI / 2;
  const exInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.22, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  exInner.rotation.z = Math.PI / 2;
  exInner.position.x = 0.06;
  exhaust.add(exOuter, exInner);
  uav.add(nozzle, exhaust);

  root.add(uav);
  return { group: root, uav, canardPivot, exhaust };
}

function buildAnadoluModel(THREE, brassMat, maxAniso = 6) {
  const root = new THREE.Group();

  // Brass-trimmed circular museum harbor basin diorama
  const rimPts = [
    new THREE.Vector2(1.20, 0),
    new THREE.Vector2(1.26, 0),
    new THREE.Vector2(1.26, 0.21),
    new THREE.Vector2(1.22, 0.24),
    new THREE.Vector2(1.18, 0.21),
    new THREE.Vector2(1.18, 0.02)
  ];
  root.add(new THREE.Mesh(new THREE.LatheGeometry(rimPts, 48), brassMat));
  const seaBed = new THREE.Mesh(
    new THREE.CylinderGeometry(1.19, 1.19, 0.05, 40),
    new THREE.MeshStandardMaterial({ color: 0x062c44, roughness: 0.72 })
  );
  seaBed.position.y = 0.025;
  root.add(seaBed);

  const waterTex = buildWaterRippleTexture(THREE);
  const waterMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        map: waterTex,
        color: 0x0e6e9e,
        emissive: 0x063d5c,
        emissiveIntensity: 0.24,
        roughness: 0.14,
        metalness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.10,
        transparent: true,
        opacity: 0.86
      })
    : new THREE.MeshStandardMaterial({ map: waterTex, color: 0x075985, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.86 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.19, 1.19, 0.16, 44), waterMat);
  water.position.y = 0.12;
  water.receiveShadow = true;
  root.add(water);

  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x9fa2a1, metalness: 0.20, roughness: 0.58 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.54, metalness: 0.35 });
  const redKeel = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.52 });
  const deckMat = new THREE.MeshStandardMaterial({ map: buildDeckTexture(THREE, maxAniso), roughness: 0.66, metalness: 0.12 });
  const windowGlow = new THREE.MeshStandardMaterial({ color: 0x243642, metalness: 0.30, roughness: 0.24 });

  // Sculpted tapered naval hull planform (bow faces +X)
  const hullPlan = new THREE.Shape();
  hullPlan.moveTo(-1.00, -0.17);
  hullPlan.lineTo(0.62, -0.185);
  hullPlan.quadraticCurveTo(0.92, -0.15, 1.06, 0);
  hullPlan.quadraticCurveTo(0.92, 0.15, 0.62, 0.185);
  hullPlan.lineTo(-1.00, 0.17);
  hullPlan.closePath();

  const keelGeo = new THREE.ExtrudeGeometry(hullPlan, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.015, bevelSize: -0.012, bevelSegments: 2 });
  keelGeo.rotateX(Math.PI / 2);
  const keel = new THREE.Mesh(keelGeo, redKeel);
  keel.position.y = 0.095;

  const bootGeo = new THREE.ExtrudeGeometry(hullPlan, { depth: 0.028, bevelEnabled: false });
  bootGeo.rotateX(Math.PI / 2);
  const boot = new THREE.Mesh(bootGeo, darkSteel);
  boot.position.y = 0.122;

  const upperHullGeo = new THREE.ExtrudeGeometry(hullPlan, { depth: 0.21, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
  upperHullGeo.rotateX(Math.PI / 2);
  const upperHull = new THREE.Mesh(upperHullGeo, hullMat);
  upperHull.position.y = 0.33;
  upperHull.castShadow = true;

  // Recessed stern amphibious well-dock gate
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.22), darkSteel);
  gate.position.set(-1.01, 0.19, 0);
  ship.add(keel, boot, upperHull, gate);

  // Broad flight deck overhang + subtle perimeter coaming & side sponsons
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-1.04, -0.235);
  deckShape.lineTo(0.76, -0.235);
  deckShape.lineTo(1.06, -0.16);
  deckShape.lineTo(1.06, 0.19);
  deckShape.lineTo(0.76, 0.235);
  deckShape.lineTo(-1.04, 0.235);
  deckShape.closePath();
  const deckEdge = new THREE.ExtrudeGeometry(deckShape, { depth: 0.032, bevelEnabled: false });
  deckEdge.rotateX(-Math.PI / 2);
  const deckBox = new THREE.Mesh(deckEdge, hullMat);
  deckBox.position.y = 0.328;
  const deckTop = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.44), deckMat);
  deckTop.rotation.x = -Math.PI / 2;
  deckTop.position.set(0.01, 0.363, 0);
  deckTop.receiveShadow = true;
  ship.add(deckBox, deckTop);
  const hullNumber = exhibitTextMaterial(THREE, 'L 400', '#e5e3d8');
  for (const side of [-1, 1]) {
    const z = side * 0.186;
    ship.add(exhibitMark(THREE, hullNumber, [0.29, 0.067], [0.47, 0.247, z], side === 1 ? 0 : Math.PI));
    for (const x of [-0.81, -0.68, -0.20, 0.01, 0.74]) {
      ship.add(exhibitBox(THREE, darkSteel, [0.064, 0.023, 0.008], [x, 0.238, side * 0.179]));
    }
    addDeckRail(THREE, ship, hullMat, -0.98, -0.68, 0.36, side * 0.221);
    addDeckRail(THREE, ship, hullMat, 0.38, 0.56, 0.36, side * 0.221);
  }

  // Subtle side sponsons & white lifeboat pods
  const podMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
  for (const [sx, sz] of [[-0.58, -0.24], [0.46, -0.24], [-0.48, 0.24]]) {
    const spon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.075), hullMat);
    spon.position.set(sx, 0.285, sz);
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8) : new THREE.BoxGeometry(0.08, 0.03, 0.03), podMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(sx, 0.32, sz * 1.04);
    ship.add(spon, pod);
  }

  // Smooth parabolic 12° bow ski-jump takeoff ramp
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(0.38, 0);
  rampShape.lineTo(0.38, 0.095);
  rampShape.quadraticCurveTo(0.20, 0.025, 0, 0.01);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 0.25, bevelEnabled: false });
  rampGeo.translate(0, 0, -0.125);
  const ramp = new THREE.Mesh(rampGeo, hullMat);
  ramp.position.set(0.68, 0.358, -0.055);
  ramp.castShadow = true;
  ship.add(ramp);

  // Sculpted starboard stealth island superstructure, glowing bridge windows, twin funnels & SMART-S radar
  const island = new THREE.Group();
  island.position.set(0.06, 0.36, 0.148);
  const islBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.17, 0.135), hullMat);
  islBase.position.y = 0.085;
  islBase.castShadow = true;
  const islUpper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.115), hullMat);
  islUpper.position.set(0.05, 0.22, 0);
  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.122), windowGlow);
  bridgeGlass.position.set(0.205, 0.225, 0);
  const priFly = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.022), windowGlow);
  priFly.position.set(-0.08, 0.215, -0.062);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.13, 6), hullMat);
  funnel.position.set(-0.18, 0.23, 0);
  const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.025, 6), darkSteel);
  funnelCap.position.set(-0.18, 0.30, 0);
  const mastPyr = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.064, 0.22, 4), hullMat);
  mastPyr.rotation.y = Math.PI / 4;
  mastPyr.position.set(0.11, 0.38, 0);
  const radar = new THREE.Group();
  radar.position.set(0.11, 0.505, 0);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.028), podMat);
  radarBar.rotation.x = 0.22;
  radar.add(radarBar);
  for (const rx of [-0.04, 0.21]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), podMat);
    dome.position.set(rx, 0.295, 0);
    island.add(dome);
  }
  island.add(islBase, islUpper, bridgeGlass, priFly, funnel, funnelCap, mastPyr, radar);
  for (const side of [-1, 1]) {
    for (const px of [0.151, 0.184, 0.217, 0.250]) {
      island.add(exhibitBox(THREE, hullMat, [0.009, 0.031, 0.010], [px, 0.225, side * 0.063]));
    }
  }
  const flag = exhibitMark(THREE, makeExhibitFlagMaterial(THREE), [0.078, 0.052], [0.168, 0.397, 0.012]);
  island.add(flag);
  ship.add(island);

  // Subtle translucent foam wake outline around waterline
  const wake = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.28, 28),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false })
  );
  wake.rotation.x = -Math.PI / 2;
  wake.scale.set(4.1, 0.92, 1);
  wake.position.y = 0.075;
  ship.add(wake);

  // Detailed miniature delta UCAVs & helicopters parked along the flight deck
  const miniAirMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.35 });
  const deltaShape = new THREE.Shape();
  deltaShape.moveTo(0.09, 0); deltaShape.lineTo(-0.06, 0.085); deltaShape.lineTo(-0.04, 0); deltaShape.lineTo(-0.06, -0.085); deltaShape.closePath();
  const deltaGeo = new THREE.ExtrudeGeometry(deltaShape, { depth: 0.012, bevelEnabled: false });
  deltaGeo.rotateX(Math.PI / 2);
  for (const [mx, mz, ry] of [[-0.68, -0.09, 0.18], [-0.36, -0.10, 0.12], [0.44, -0.08, 0.0]]) {
    const u = new THREE.Mesh(deltaGeo, miniAirMat);
    u.position.set(mx, 0.376, mz);
    u.rotation.y = ry;
    ship.add(u);
  }
  const heliRotors = [];
  for (const [hx, hz] of [[-0.08, -0.11], [0.18, -0.11]]) {
    const hg = new THREE.Group();
    hg.position.set(hx, 0.382, hz);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), podMat);
    body.scale.set(2.2, 0.78, 0.82);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.01), podMat);
    boom.position.x = -0.065;
    const rot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.004, 0.012), darkSteel);
    rot.position.y = 0.026;
    hg.add(body, boom, rot);
    ship.add(hg);
    heliRotors.push(rot);
  }

  ship.position.y = 0.14;
  ship.rotation.y = 0.22;
  root.add(ship);
  return { group: root, ship, radar, waterMat, heliRotors };
}

function buildAkkuyuModel(THREE, brassMat) {
  const root = new THREE.Group();

  // Circular coastal architectural diorama disk bordered in brushed brass
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.026, 10, 48), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.07;
  root.add(rim);

  const seaSlice = new THREE.Mesh(
    new THREE.CylinderGeometry(1.21, 1.22, 0.065, 44),
    new THREE.MeshStandardMaterial({ color: 0x2e91a9, roughness: 0.32, metalness: 0.15 })
  );
  seaSlice.position.y = 0.032;
  root.add(seaSlice);

  const landShape = new THREE.Shape();
  landShape.absarc(0, 0, 1.20, -0.34, Math.PI + 0.34, false);
  landShape.quadraticCurveTo(0, -0.58, Math.cos(-0.34) * 1.20, Math.sin(-0.34) * 1.20);
  const landGeo = new THREE.ExtrudeGeometry(landShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
  landGeo.rotateX(-Math.PI / 2);
  const terrace = new THREE.Mesh(landGeo, new THREE.MeshStandardMaterial({ color: 0xa08a6b, roughness: 0.89, metalness: 0.03 }));
  terrace.position.y = 0.04;
  terrace.receiveShadow = true;
  root.add(terrace);

  // Warm Mediterranean limestone headland ridge behind reactors
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6f6758, roughness: 0.88 });
  for (const [hx, hz, sx, sy, sz] of [[-0.62, -0.78, 0.46, 0.14, 0.26], [0.05, -0.84, 0.56, 0.17, 0.28], [0.66, -0.76, 0.42, 0.13, 0.24]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
    hill.scale.set(sx, sy, sz);
    hill.position.set(hx, 0.095, hz);
    root.add(hill);
  }

  const concMat = new THREE.MeshStandardMaterial({ map: buildReactorConcreteTexture(THREE), roughness: 0.58, metalness: 0.06 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.48, metalness: 0.1 });
  const auxMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.62, metalness: 0.14 });
  const hallMat = new THREE.MeshStandardMaterial({ color: 0x748b96, roughness: 0.48, metalness: 0.30 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xd5dce4, metalness: 0.80, roughness: 0.24 });
  const intakeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x998976, roughness: 0.91 });
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xb17a2e, roughness: 0.65, metalness: 0.26 });
  const craneCableMat = new THREE.MeshStandardMaterial({ color: 0x554a3f, roughness: 0.80 });
  const earthwork = flatProfile(THREE, [[-0.95, -0.13], [-0.75, -0.63], [0.56, -0.65], [1.03, -0.25], [0.82, 0.36], [-0.83, 0.39]], 0.021, gravelMat);
  earthwork.position.y = 0.11;
  earthwork.rotation.x = Math.PI / 2;
  root.add(earthwork);
  for (const [x, z, angle] of [[-0.95, -0.28, 0.18], [0.55, -0.61, -0.36]]) {
    const crane = new THREE.Group();
    crane.position.set(x, 0.12, z);
    crane.rotation.y = angle;
    crane.add(exhibitBox(THREE, concMat, [0.11, 0.05, 0.10], [0, 0.025, 0]));
    for (const corner of [-0.020, 0.020]) {
      crane.add(exhibitBox(THREE, craneMat, [0.007, 0.78, 0.007], [corner, 0.40, -0.016]));
      crane.add(exhibitBox(THREE, craneMat, [0.007, 0.78, 0.007], [corner, 0.40, 0.016]));
    }
    for (let level = 1; level <= 8; level++) {
      crane.add(exhibitBox(THREE, craneMat, [0.047, 0.006, 0.040], [0, level * 0.088, 0]));
    }
    crane.add(
      exhibitBox(THREE, craneMat, [0.57, 0.022, 0.023], [0.16, 0.79, 0]),
      exhibitBox(THREE, craneMat, [0.035, 0.085, 0.028], [0.024, 0.826, 0]),
      exhibitBox(THREE, gravelMat, [0.075, 0.045, 0.036], [-0.100, 0.760, 0]),
      exhibitBox(THREE, craneCableMat, [0.003, 0.21, 0.003], [0.370, 0.68, 0])
    );
    root.add(crane);
  }

  const domeRings = [];
  const xs = [-0.73, -0.245, 0.245, 0.73];
  for (const rx of xs) {
    // Stepped octagonal auxiliary reactor pedestal bunker
    const bunker = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.16, 0.41), auxMat);
    bunker.position.set(rx, 0.18, -0.22);
    bunker.castShadow = true;
    // Double-walled containment cylinder + buttress ribs
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.176, 0.42, 24), concMat);
    cyl.position.set(rx, 0.36, -0.22);
    cyl.castShadow = true;
    const cornice = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.012, 8, 24), auxMat);
    cornice.rotation.x = Math.PI / 2;
    cornice.position.set(rx, 0.565, -0.22);
    // Ogive dome + PHRS passive heat-removal louvered crown shroud + vent stack
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
    dome.scale.y = 0.88;
    dome.position.set(rx, 0.565, -0.22);
    const phrs = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.09, 0.065, 16), hallMat);
    phrs.position.set(rx, 0.72, -0.22);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.22, 8), pipeMat);
    stack.position.set(rx + 0.15, 0.56, -0.35);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.92 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.011, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(rx, 0.545, -0.22);

    // Ribbed steel turbine hall + clerestory roof ridge + twin curved main steam pipelines
    const hall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.44), hallMat);
    hall.position.set(rx, 0.19, 0.26);
    hall.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.036, 0.40), auxMat);
    ridge.position.set(rx, 0.295, 0.26);
    for (const ribX of [-0.114, -0.066, -0.022, 0.022, 0.066, 0.114]) {
      root.add(exhibitBox(THREE, auxMat, [0.009, 0.015, 0.424], [rx + ribX, 0.282, 0.26]));
    }
    for (const po of [-0.045, 0.045]) {
      const pCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx + po, 0.34, -0.06),
        new THREE.Vector3(rx + po, 0.36, 0.02),
        new THREE.Vector3(rx + po, 0.26, 0.09)
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(pCurve, 8, 0.013, 6, false), pipeMat));
    }
    // Cooling seawater channel strip leading toward the harbor basin
    const chStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.28), intakeMat);
    chStrip.rotation.x = -Math.PI / 2;
    chStrip.position.set(rx, 0.072, 0.68);

    root.add(bunker, cyl, cornice, dome, phrs, stack, ring, hall, ridge, chStrip);
    domeRings.push(ringMat);
  }

  // Stylized precision atomic energy core indicator floating above the 4 units
  const corePivot = new THREE.Group();
  corePivot.position.set(0, 1.12, -0.08);
  const pMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.72, roughness: 0.2 });
  const nMat = new THREE.MeshStandardMaterial({ color: 0xe6c882, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.22 });
  for (const [nx, ny, nz, isP] of [[0, 0, 0, true], [0.045, 0.03, 0.02, false], [-0.042, 0.026, -0.025, false], [0.01, -0.045, 0.03, true], [-0.025, -0.02, 0.04, true]]) {
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), isP ? pMat : nMat);
    nuc.position.set(nx, ny, nz);
    corePivot.add(nuc);
  }
  const orbitMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.65 });
  const elecMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (const [rx, ry] of [[0.52, 0.18], [-0.52, 0.85], [1.14, -0.44]]) {
    const og = new THREE.Group();
    og.rotation.set(rx, ry, 0);
    og.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.0085, 8, 40), orbitMat));
    const el = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), elecMat);
    el.position.x = 0.28;
    og.add(el);
    corePivot.add(og);
  }
  root.add(corePivot);
  return { group: root, domeRings, corePivot };
}

function buildCanakkaleModel(THREE, brassMat) {
  const root = new THREE.Group();

  // Brass-framed elliptical Dardanelles Strait diorama
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.025, 10, 52), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.068;
  root.add(rim);

  const waterTex = buildWaterRippleTexture(THREE);
  const sea = new THREE.Mesh(
    new THREE.CylinderGeometry(1.21, 1.22, 0.075, 48),
    new THREE.MeshStandardMaterial({ map: waterTex, color: 0x0b527a, roughness: 0.18, metalness: 0.24 })
  );
  sea.position.y = 0.038;
  sea.receiveShadow = true;
  root.add(sea);

  // Sloped Gelibolu & Lapseki coastal headlands with concrete cable gravity anchorages
  const shoreMat = new THREE.MeshStandardMaterial({ color: 0x5d6754, roughness: 0.88 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.64 });
  for (const sgn of [-1, 1]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), shoreMat);
    mound.scale.set(0.68, 0.42, 1.15);
    mound.position.set(sgn * 1.03, 0.065, 0);
    const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.44), concMat);
    anchor.position.set(sgn * 1.07, 0.14, 0);
    root.add(mound, anchor);
  }

  const towerMat = new THREE.MeshStandardMaterial({ color: 0xa9363c, metalness: 0.34, roughness: 0.42 });
  const whiteBand = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.12 });
  const fairingMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.62, roughness: 0.34 });
  const roadMat = new THREE.MeshStandardMaterial({ map: buildRoadDeckTexture(THREE), roughness: 0.72 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x707c89, metalness: 0.38, roughness: 0.55 });

  // Seyit Onbaşı artillery-shell finial profile (LatheGeometry) crowning each tower leg
  const shellPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.034, 0),
    new THREE.Vector2(0.034, 0.052),
    new THREE.Vector2(0.028, 0.088),
    new THREE.Vector2(0.014, 0.118),
    new THREE.Vector2(0.001, 0.132)
  ];
  const shellGeo = new THREE.LatheGeometry(shellPts, 14);

  const towerXs = [-0.60, 0.60];
  const towerH = 1.14;
  for (const tx of towerXs) {
    // Concrete caisson pedestal piers rising from the strait
    const caisson = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.12, 18), concMat);
    caisson.scale.set(1, 1, 2.55);
    caisson.position.set(tx, 0.085, 0);
    root.add(caisson);

    for (const tz of [-0.185, 0.185]) {
      const leg = flatProfile(THREE, [
        [-0.043, 0.10], [0.043, 0.10], [0.031, 0.52], [0.026, 1.24], [-0.026, 1.24], [-0.031, 0.52]
      ], 0.065, towerMat);
      leg.position.set(tx, 0, tz);
      leg.castShadow = true;
      // Saddle housing + Seyit Onbaşı finial cap
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.062), brassMat);
      saddle.position.set(tx, 0.10 + towerH + 0.012, tz);
      const finial = new THREE.Mesh(shellGeo, whiteBand);
      finial.position.set(tx, 0.10 + towerH + 0.024, tz);
      root.add(leg, saddle, finial);
    }
    // Signature alternating crimson-and-white portal struts reflecting the Turkish flag
    const beams = [
      [0.26, towerMat, 0.049],
      [0.61, towerMat, 0.045],
      [0.89, whiteBand, 0.032],
      [1.17, towerMat, 0.039]
    ];
    for (const [by, bMat, bh] of beams) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.052, bh, 0.37), bMat);
      beam.position.set(tx, by, 0);
      root.add(beam);
    }
  }

  // Twin-box aerodynamic hexagonal steel girder deck with crossbeams & warm median LED dots
  const deckGroup = new THREE.Group();
  deckGroup.position.y = 0.38;
  const boxShape = new THREE.Shape();
  boxShape.moveTo(-0.068, 0);
  boxShape.lineTo(-0.048, 0.016);
  boxShape.lineTo(0.048, 0.016);
  boxShape.lineTo(0.068, 0);
  boxShape.lineTo(0.044, -0.016);
  boxShape.lineTo(-0.044, -0.016);
  boxShape.closePath();
  const boxGeo = new THREE.ExtrudeGeometry(boxShape, { depth: 2.22, bevelEnabled: false });
  boxGeo.rotateY(Math.PI / 2);
  boxGeo.translate(-1.11, 0, 0);
  for (const dz of [-0.088, 0.088]) {
    const girder = new THREE.Mesh(boxGeo, fairingMat);
    girder.position.z = dz;
    girder.castShadow = true;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(2.22, 0.096), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.017, dz);
    deckGroup.add(girder, road);
  }
  const lampDotMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  for (let i = -9; i <= 9; i++) {
    const gx = i * 0.115;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.14), fairingMat);
    strut.position.x = gx;
    const post = exhibitBox(THREE, fairingMat, [0.004, 0.034, 0.004], [gx, 0.031, 0.014]);
    const lamp = exhibitBox(THREE, lampDotMat, [0.009, 0.003, 0.011], [gx, 0.048, 0.010]);
    deckGroup.add(strut, post, lamp);
  }
  for (const z of [-0.152, 0.024, 0.152]) {
    deckGroup.add(exhibitBox(THREE, cableMat, [2.22, 0.006, 0.005], [0, 0.027, z]));
  }
  root.add(deckGroup);

  // Smooth parabolic twin main suspension cables & dense vertical steel hangers
  const topY = 0.10 + towerH + 0.016;
  const hangerGeo = new THREE.CylinderGeometry(0.0023, 0.0023, 1, 5);
  for (const cz of [-0.185, 0.185]) {
    const mainPts = [];
    const spanPts = 36;
    for (let i = 0; i <= spanPts; i++) {
      const u = -1 + (i / spanPts) * 2;
      const x = u * 0.60;
      const y = 0.44 + u * u * (topY - 0.44);
      mainPts.push(new THREE.Vector3(x, y, cz));
      if (Math.abs(u) < 0.93) {
        const hLen = y - 0.38;
        const hanger = new THREE.Mesh(hangerGeo, cableMat);
        hanger.scale.y = hLen;
        hanger.position.set(x, 0.38 + hLen * 0.5, cz);
        root.add(hanger);
      }
    }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainPts), 48, 0.011, 8, false), cableMat));

    for (const sgn of [-1, 1]) {
      const sidePts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const x = sgn * (0.60 + t * 0.47);
        const y = topY * (1 - t) + 0.18 * t - 4 * t * (1 - t) * 0.065;
        sidePts.push(new THREE.Vector3(x, y, cz));
        if (t > 0.14 && t < 0.68 && i % 2 === 0 && y > 0.41) {
          const hLen = y - 0.38;
          const hanger = new THREE.Mesh(hangerGeo, cableMat);
          hanger.scale.y = hLen;
          hanger.position.set(x, 0.38 + hLen * 0.5, cz);
          root.add(hanger);
        }
      }
      root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 16, 0.014, 8, false), cableMat));
    }
  }

  root.scale.y = 0.82;
  return { group: root, deckGroup, cableMat, waterMat: sea.material };
}

/** 7) TÜRKSAT 6A — Geostationary satellite with dual solar wings and gold reflectors. */
function buildTurksatModel(THREE, brassMat) {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x161d2e, roughness: 0.48, metalness: 0.44 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.12, 32), baseMat);
  base.position.y = 0.06;
  base.receiveShadow = true;
  root.add(base);

  const earthMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x0b2545, emissiveIntensity: 0.35, roughness: 0.65, metalness: 0.12 });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(0.48, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), earthMat);
  earth.position.set(0, -0.18, 0);
  root.add(earth);

  const orbitMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.72 });
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.012, 8, 56), orbitMat);
  orbitRing.rotation.x = Math.PI * 0.46;
  orbitRing.position.y = 0.86;
  root.add(orbitRing);

  const satPivot = new THREE.Group();
  satPivot.position.set(0, 0.96, 0);
  satPivot.rotation.set(0.18, 0.25, -0.08);

  const busMat = new THREE.MeshStandardMaterial({ color: 0x333236, roughness: 0.45, metalness: 0.48 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe6bf7c, roughness: 0.34, metalness: 0.58, side: THREE.DoubleSide });
  const solarMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, roughness: 0.18, metalness: 0.35, clearcoat: 0.78, clearcoatRoughness: 0.12 })
    : new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.24, metalness: 0.42 });
  solarMat.map = buildSolarCellTexture(THREE);

  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.34), busMat);
  bus.castShadow = true;
  satPivot.add(bus);
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0xb49153, metalness: 0.61, roughness: 0.43 });
  const foilMat = new THREE.MeshStandardMaterial({ color: 0x918981, metalness: 0.50, roughness: 0.54 });
  for (const x of [-0.155, 0.155]) {
    for (const y of [-0.165, 0.165]) {
      satPivot.add(exhibitBox(THREE, blanketMat, [0.51, 0.012, 0.009], [0, y, x]));
    }
    satPivot.add(exhibitBox(THREE, foilMat, [0.016, 0.40, 0.29], [x, 0.005, 0]));
  }
  const equipment = loftExhibitShell(THREE, [[-0.164, 0.193, 0.245, 0.10], [0.166, 0.193, 0.245, 0.10]], blanketMat, 16);
  satPivot.add(equipment);

  for (const [x, y, z, radius] of [[0.075, 0.137, 0.214, 0.146], [-0.087, -0.091, 0.221, 0.114], [0.056, 0.028, -0.213, 0.12]]) {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), dishMat);
    dish.scale.y = 0.30;
    dish.rotation.x = Math.sign(z) * Math.PI * 0.47;
    dish.position.set(x, y, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.996, 0.004, 6, 32), blanketMat);
    rim.position.set(x, y, z);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.12, 8), brassMat);
    feed.rotation.x = Math.PI / 2;
    feed.position.set(x, y, z + Math.sign(z) * 0.047);
    satPivot.add(dish, rim, feed);
  }

  const wingL = new THREE.Group();
  const wingR = new THREE.Group();
  const makeWing = (dir) => {
    const g = new THREE.Group();
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.96, 8), brassMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = dir * 0.56;
    g.add(boom);
    for (let s = 0; s < 3; s++) {
      const panel = new THREE.Group();
      panel.position.x = dir * (0.34 + s * 0.31);
      addSolarModule(THREE, panel, 0.300, 0.265, blanketMat, solarMat);
      g.add(panel);
    }
    return g;
  };
  wingL.add(makeWing(-1));
  wingR.add(makeWing(1));
  satPivot.add(wingL, wingR);
  root.add(satPivot);
  return { group: root, satPivot, wingL, wingR, orbitRing, orbitMat };
}

function addSolarModule(THREE, group, width, depth, frameMat, cellMat) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 0.018, depth), frameMat);
  frame.castShadow = true;
  const cells = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.006, depth - 0.006), cellMat);
  cells.rotation.x = -Math.PI / 2;
  cells.position.y = 0.010;
  group.add(frame, cells);
}

function buildSolarCellTexture(THREE) {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#9baac3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let col = 0; col < 8; col++) {
    for (let row = 0; row < 4; row++) {
      const x = col * 32 + 1;
      const y = row * 32 + 1;
      ctx.fillStyle = (col + row) % 2 ? '#778cb7' : '#637ba9';
      ctx.fillRect(x, y, 30, 30);
      ctx.fillStyle = '#8fa3c9';
      for (const offset of [7, 15, 23]) ctx.fillRect(x + offset, y, 1, 30);
    }
  }
  return configureTexture(THREE, new THREE.CanvasTexture(canvas), { srgb: true, clamp: true });
}

/** 8) KARAPINAR GES — Repeated solar panel rows and a moving sun marker. */
function buildKarapinarModel(THREE) {
  const root = new THREE.Group();
  const desertMat = new THREE.MeshStandardMaterial({ color: 0xc2a882, roughness: 0.90, metalness: 0.02 });
  const desert = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.0, 0.12, 32), desertMat);
  desert.position.y = 0.06;
  desert.receiveShadow = true;
  root.add(desert);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.36, metalness: 0.78 });
  const pvMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0x172554, roughness: 0.15, metalness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.10 })
    : new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.22, metalness: 0.4 });
  pvMat.map = buildSolarCellTexture(THREE);

  const dirtLaneMat = new THREE.MeshStandardMaterial({ color: 0xd1ba95, roughness: 0.94 });
  const fieldMat = new THREE.MeshStandardMaterial({ color: 0x68734e, roughness: 0.93 });
  const ground = flatProfile(THREE, [[-0.87, -0.30], [-0.67, -0.61], [-0.20, -0.79], [0.60, -0.69], [0.87, -0.23], [0.61, 0.46], [0.32, 0.75], [-0.30, 0.71]], 0.009, dirtLaneMat);
  ground.position.y = 0.124;
  ground.rotation.x = Math.PI / 2;
  root.add(ground);
  for (const [x, z, w, d] of [[-0.65, 0.51, 0.20, 0.18], [-0.76, 0.25, 0.20, 0.22], [-0.52, 0.67, 0.15, 0.13], [-0.81, -0.02, 0.13, 0.15]]) {
    const field = exhibitBox(THREE, fieldMat, [w, 0.006, d], [x, 0.124, z]);
    field.rotation.y = -0.20;
    root.add(field);
  }
  const panelPivots = [];
  // Staggered blocks and unpaved tracks follow the footprint visible in Sentinel-2.
  for (const [rz, startX, columns] of [[-0.63, -0.44, 4], [-0.48, -0.52, 5], [-0.33, -0.57, 6], [-0.18, -0.51, 6], [0.037, -0.39, 6], [0.19, -0.27, 5], [0.34, -0.15, 5], [0.49, -0.015, 4], [0.64, 0.04, 3]]) {
    for (let j = 0; j < columns; j++) {
      const rx = startX + j * 0.176;
      const piv = new THREE.Group();
      piv.position.set(rx, 0.212, rz);
      addSolarModule(THREE, piv, 0.16, 0.109, steelMat, pvMat);
      for (const dx of [-0.043, 0.043]) {
        root.add(exhibitBox(THREE, steelMat, [0.008, 0.09, 0.008], [rx + dx, 0.166, rz]));
      }
      root.add(piv);
      panelPivots.push(piv);
    }
  }

  const invMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.25 });
  const inv = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.095, 0.16), invMat);
  inv.position.set(-0.23, 0.173, 0.65);
  inv.castShadow = true;
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.011, 0.008), ledMat);
  led.position.set(-0.23, 0.186, 0.732);
  root.add(inv, led);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), sunMat);
  sunOrb.position.set(0, 1.04, -0.15);
  root.add(sunOrb);

  return { group: root, panelPivots, sunOrb, ledMat };
}

function flatProfile(THREE, outline, depth, material) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
}

function buildHurjetModel(THREE, brassMat) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.42, roughness: 0.34 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.32, roughness: 0.42 });
  const canopyMat = new THREE.MeshPhysicalMaterial({ color: 0x242c38, metalness: 0.22, roughness: 0.12, clearcoat: 0.9 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88 });
  const jet = new THREE.Group();
  jet.position.y = 0.72;
  const fuselageProfile = [[0.002, -1.11], [0.083, -1.08], [0.109, -0.88], [0.135, -0.58], [0.16, -0.26], [0.151, 0.20], [0.137, 0.49], [0.108, 0.72], [0.063, 0.98], [0.011, 1.28], [0.002, 1.32]];
  const fuselagePoints = fuselageProfile.map(([radius, x]) => new THREE.Vector2(radius, x));
  const fuse = new THREE.Mesh(new THREE.LatheGeometry(fuselagePoints, 32), bodyMat);
  fuse.rotation.set(0, 0, -Math.PI / 2);
  fuse.castShadow = true;
  const belly = new THREE.Mesh(new THREE.LatheGeometry(fuselagePoints, 16, 0, Math.PI), trimMat);
  belly.rotation.copy(fuse.rotation);
  belly.scale.set(1.003, 1, 1.003);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), canopyMat);
  canopy.scale.set(0.51, 0.125, 0.117);
  canopy.position.set(0.30, 0.116, 0);
  for (const [x, radius, height] of [[0.36, 0.115, 1.04], [0.58, 0.091, 0.96]]) {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 8, 24, Math.PI), bodyMat);
    bow.rotation.y = Math.PI / 2;
    bow.scale.y = height;
    bow.position.set(x, 0.117, 0);
    jet.add(bow);
  }
  const wing = flatProfile(THREE, [[0.27, 0], [-0.23, 0.80], [-0.50, 0.78], [-0.42, 0], [-0.50, -0.78], [-0.23, -0.80]], 0.034, trimMat);
  wing.rotation.x = Math.PI / 2;
  wing.position.y = -0.02;
  wing.castShadow = true;
  const tail = flatProfile(THREE, [[-0.43, 0.05], [-0.89, 0.47], [-1.02, 0.45], [-0.95, 0.04]], 0.035, trimMat);
  const flag = makeExhibitFlagMaterial(THREE);
  jet.add(
    exhibitMark(THREE, flag, [0.135, 0.090], [-0.91, 0.36, 0.018]),
    exhibitMark(THREE, flag, [0.135, 0.090], [-0.91, 0.36, -0.018], Math.PI)
  );
  const tailplane = flatProfile(THREE, [[-0.65, 0], [-0.99, 0.39], [-1.15, 0.36], [-1.05, 0], [-1.15, -0.36], [-0.99, -0.39]], 0.023, trimMat);
  tailplane.rotation.x = Math.PI / 2;
  const intakeMat = new THREE.MeshStandardMaterial({ color: 0x323944, roughness: 0.64 });
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), trimMat);
    cheek.scale.set(0.38, 0.089, 0.080);
    cheek.position.set(-0.11, -0.013, side * 0.125);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(0.056, 24), intakeMat);
    intake.rotation.y = Math.PI * 0.43;
    intake.scale.set(0.80, 1.10, 1);
    intake.position.set(0.214, -0.013, side * 0.160);
    jet.add(cheek, intake);
  }
  addDisplayLandingGear(THREE, jet, [[0.56, 0, 0.204, 0.030], [-0.41, -0.20, 0.213, 0.041], [-0.41, 0.20, 0.213, 0.041]]);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 16), flameMat);
  flame.rotation.z = Math.PI / 2;
  flame.position.set(-1.24, 0, 0);
  const shockMat = new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true, transparent: true, opacity: 0.32 });
  const shockCone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.95, 20, 1, true), shockMat);
  shockCone.visible = false;
  shockCone.rotation.z = -Math.PI / 2;
  shockCone.position.x = 0.42;
  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.66, 12), brassMat);
  pylon.position.set(-0.05, 0.34, 0);
  jet.add(fuse, belly, canopy, wing, tail, tailplane, flame, shockCone);
  root.add(pylon, jet);
  return { group: root, jet, flame, flameMat, shockCone };
}

function buildGokbeyModel(THREE) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x17446a, metalness: 0.34, roughness: 0.30, clearcoat: 0.58 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xbacada, metalness: 0.48, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.25, roughness: 0.10, clearcoat: 0.85 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.24, roughness: 0.48 });
  const heli = new THREE.Group();
  heli.position.y = 0.42;
  const cabin = loftExhibitShell(THREE, [
    [-0.63, -0.09, 0.15, 0.092], [-0.48, -0.17, 0.24, 0.17],
    [-0.28, -0.208, 0.27, 0.215], [0.04, -0.216, 0.259, 0.232],
    [0.24, -0.196, 0.220, 0.212], [0.41, -0.151, 0.130, 0.175],
    [0.57, -0.116, 0.055, 0.132], [0.655, -0.080, -0.006, 0.078],
    [0.679, -0.059, -0.028, 0.026]
  ], bodyMat, 40);
  const glass = loftExhibitShell(THREE, [
    [0.091, 0.083, 0.265, 0.219], [0.20, 0.077, 0.242, 0.222],
    [0.34, 0.042, 0.184, 0.200], [0.45, 0.005, 0.121, 0.167],
    [0.51, 0.002, 0.073, 0.125]
  ], glassMat, 32);
  const boom = loftExhibitShell(THREE, [
    [-1.29, 0.086, 0.165, 0.046], [-1.17, 0.057, 0.159, 0.056],
    [-0.83, 0.007, 0.139, 0.073], [-0.51, -0.079, 0.150, 0.121]
  ], bodyMat);
  const screenBar = flatProfile(THREE, [[0.122, 0.264], [0.165, 0.267], [0.491, 0.092], [0.485, 0.075]], 0.022, bodyMat);
  const tailFin = flatProfile(THREE, [[-1.02, 0.02], [-1.18, 0.36], [-1.30, 0.34], [-1.27, 0.03]], 0.044, bodyMat);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.051, 0.12, 18), rotorMat);
  head.position.set(0.05, 0.28, 0);
  heli.add(head);
  const rotorHub = new THREE.Group();
  rotorHub.position.set(0.05, 0.34, 0);
  for (let i = 0; i < 5; i++) {
    const b = flatProfile(THREE, [[0.03, -0.02], [0.16, -0.043], [0.83, -0.039], [0.94, -0.021], [0.88, 0.033], [0.16, 0.031]], 0.014, rotorMat);
    b.rotation.y = (i * Math.PI * 2) / 5;
    const bladePivot = new THREE.Group();
    bladePivot.rotation.y = b.rotation.y;
    b.rotation.set(Math.PI / 2, 0, 0);
    bladePivot.add(b);
    rotorHub.add(bladePivot);
  }
  const tailRotor = new THREE.Group();
  tailRotor.position.set(-1.24, 0.18, 0.06);
  for (let i = 0; i < 4; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.014), rotorMat);
    tb.rotation.z = (i * Math.PI) / 2;
    tailRotor.add(tb);
  }
  const nameMat = exhibitTextMaterial(THREE, 'GÖKBEY');
  for (const side of [-1, 1]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.008), stripeMat);
    belt.position.set(0.009, -0.072, side * 0.226);
    heli.add(belt);
    for (const [x, width, z] of [[-0.34, 0.118, 0.182], [-0.13, 0.135, 0.207], [0.065, 0.110, 0.218]]) {
      const surround = flatProfile(THREE, [[x, -0.030], [x + width, -0.030], [x + width, 0.151], [x + 0.021, 0.152], [x, 0.119]], 0.020, stripeMat);
      surround.position.z = side * z;
      const window = flatProfile(THREE, [[x + 0.010, -0.019], [x + width - 0.009, -0.019], [x + width - 0.009, 0.136], [x + 0.024, 0.139], [x + 0.010, 0.115]], 0.016, glassMat);
      window.position.z = side * (z + 0.010);
      heli.add(surround, window);
    }
    heli.add(exhibitMark(THREE, nameMat, [0.15, 0.036], [0.49, -0.029, side * 0.159], side === 1 ? 0.20 : Math.PI - 0.20));
  }
  for (const [x, z] of [[-0.24, -0.19], [-0.24, 0.19], [0.44, 0]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 10), stripeMat);
    strut.position.set(x, -0.245, z);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.033, 18), rotorMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, -0.314, z);
    heli.add(strut, wheel);
  }
  heli.add(cabin, glass, screenBar, boom, tailFin, rotorHub, tailRotor);
  root.add(heli);
  return { group: root, heli, rotorHub, tailRotor };
}

function buildTcgIstanbulModel(THREE) {
  const root = new THREE.Group();
  const basin = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 1.05), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 }));
  basin.position.y = 0.04;
  const waterMat = new THREE.MeshStandardMaterial({ map: buildWaterRippleTexture(THREE), color: 0x4997b0, roughness: 0.26, metalness: 0.16, transparent: true, opacity: 0.88 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 0.94), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.086;
  const ship = new THREE.Group();
  ship.position.y = 0.12;
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x9ca7b1, metalness: 0.28, roughness: 0.49 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x67707b, metalness: 0.18, roughness: 0.65 });
  const hullProfile = [[1.09, 0], [0.68, 0.15], [-0.72, 0.15], [-1.04, 0.105], [-1.04, -0.105], [-0.72, -0.15], [0.68, -0.15]];
  const hull = loftExhibitShell(THREE, [
    [-1.045, -0.064, 0.084, 0.110], [-0.78, -0.079, 0.087, 0.148],
    [-0.45, -0.084, 0.090, 0.150], [0.44, -0.086, 0.098, 0.152],
    [0.67, -0.072, 0.112, 0.148], [0.84, -0.052, 0.134, 0.106],
    [1.03, -0.027, 0.131, 0.046], [1.09, 0.015, 0.134, 0.009]
  ], hullMat, 32);
  const deck = flatProfile(THREE, hullProfile, 0.008, deckMat);
  deck.rotation.x = Math.PI / 2;
  deck.position.y = 0.095;
  deck.scale.set(0.965, 0.68, 1);
  const bridge = flatProfile(THREE, [[-0.68, 0.09], [0.44, 0.09], [0.37, 0.210], [0.26, 0.225], [0.20, 0.295], [-0.17, 0.29], [-0.28, 0.213], [-0.64, 0.21]], 0.218, hullMat);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x334a59, roughness: 0.28 });
  const bridgeWindows = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.021, 0.226), glassMat);
  bridgeWindows.position.set(0.14, 0.263, 0);
  const hangar = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.105, 0.23), hullMat);
  hangar.position.set(-0.52, 0.16, 0);
  ship.add(exhibitBox(THREE, glassMat, [0.01, 0.078, 0.122], [-0.729, 0.155, 0]));
  for (const x of [-0.21, -0.34]) {
    const funnel = exhibitBox(THREE, hullMat, [0.105, 0.129, 0.117], [x, 0.274, 0]);
    funnel.rotation.z = -0.19;
    const vent = exhibitBox(THREE, glassMat, [0.095, 0.013, 0.106], [x + 0.013, 0.335, 0]);
    ship.add(funnel, vent);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.077, 0.29, 4), hullMat);
  mast.rotation.y = Math.PI / 4;
  mast.position.set(0.075, 0.40, 0);
  const radar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.053, 0.135), hullMat);
  radar.position.set(0.075, 0.566, 0);
  const markMat = exhibitTextMaterial(THREE, 'F 515', '#e2e7ec');
  for (const side of [-1, 1]) {
    ship.add(exhibitMark(THREE, markMat, [0.19, 0.047], [0.52, 0.022, side * 0.151], side === 1 ? 0 : Math.PI));
    addDeckRail(THREE, ship, hullMat, -1.0, -0.75, 0.096, side * 0.101);
    addDeckRail(THREE, ship, hullMat, 0.44, 0.70, 0.102, side * 0.115);
    for (const x of [0.092, 0.136, 0.185]) {
      ship.add(exhibitBox(THREE, hullMat, [0.006, 0.025, 0.008], [x, 0.263, side * 0.114]));
    }
    for (const x of [-0.62, -0.57, -0.51, -0.46]) {
      ship.add(exhibitBox(THREE, glassMat, [0.021, 0.013, 0.005], [x, 0.181, side * 0.115]));
    }
  }
  ship.add(exhibitBox(THREE, hullMat, [0.004, 0.11, 0.004], [-1.00, 0.143, 0]));
  ship.add(exhibitMark(THREE, makeExhibitFlagMaterial(THREE), [0.075, 0.050], [-0.966, 0.179, 0]));
  const landingMarkMat = new THREE.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.76 });
  const landingRing = new THREE.Mesh(new THREE.RingGeometry(0.067, 0.075, 32), landingMarkMat);
  landingRing.rotation.x = -Math.PI / 2;
  landingRing.position.set(-0.86, 0.102, 0);
  ship.add(landingRing);
  for (const [x, z, w, d] of [[-0.88, 0, 0.007, 0.09], [-0.839, 0, 0.007, 0.09], [-0.860, 0, 0.04, 0.008]]) {
    const marking = new THREE.Mesh(new THREE.PlaneGeometry(w, d), landingMarkMat);
    marking.rotation.x = -Math.PI / 2;
    marking.position.set(x, 0.102, z);
    ship.add(marking);
  }
  ship.rotation.y = 0.20;
  ship.add(hull, deck, bridge, bridgeWindows, hangar, mast, radar);
  root.add(basin, water, ship);
  return { group: root, ship, radar, waterMat };
}

function buildImeceModel(THREE, brassMat) {
  const group = new THREE.Group();
  const charcoal = new THREE.MeshStandardMaterial({ color: 0x172032, roughness: 0.48, metalness: 0.55 });
  const alloy = new THREE.MeshStandardMaterial({ color: 0xbfcbd7, roughness: 0.35, metalness: 0.68 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x425d96, roughness: 0.18, metalness: 0.35, clearcoat: 0.65 });
  const cells = new THREE.MeshStandardMaterial({ color: 0x354a86, map: buildSolarCellTexture(THREE), roughness: 0.27, metalness: 0.34 });
  group.add(exhibitBox(THREE, charcoal, [1.3, 0.12, 0.86], [0, 0.06, 0]));
  const stand = createSweptDisplayPylon(THREE, brassMat, alloy, 0.60);
  group.add(stand);
  const satellite = new THREE.Group();
  satellite.position.set(0, 1.00, 0);
  satellite.rotation.set(0.19, -0.29, -0.24);
  satellite.add(
    exhibitBox(THREE, charcoal, [0.58, 0.50, 0.48], [0, 0, 0]),
    exhibitBox(THREE, alloy, [0.51, 0.025, 0.41], [0, 0.26, 0]),
    exhibitBox(THREE, brassMat, [0.60, 0.035, 0.50], [0, -0.238, 0])
  );
  for (const x of [-0.28, 0.28]) {
    for (const z of [-0.225, 0.225]) {
      satellite.add(exhibitBox(THREE, alloy, [0.025, 0.50, 0.025], [x, 0, z]));
    }
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.148, 0.25, 26), alloy);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.10, 0.35);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.112, 32), glass);
  lens.position.set(0, -0.10, 0.477);
  satellite.add(barrel, lens);
  for (const side of [-1, 1]) {
    satellite.add(exhibitBox(THREE, alloy, [0.20, 0.038, 0.056], [side * 0.35, 0.15, 0]));
    for (const x of [0.54, 0.87]) {
      const panel = new THREE.Group();
      panel.position.set(side * x, 0.15, 0);
      addSolarModule(THREE, panel, 0.325, 0.34, brassMat, cells);
      satellite.add(panel);
    }
  }
  const bodyPanel = new THREE.Group();
  bodyPanel.position.set(0.294, 0, 0);
  bodyPanel.rotation.z = -Math.PI / 2;
  addSolarModule(THREE, bodyPanel, 0.44, 0.43, charcoal, cells);
  satellite.add(bodyPanel);
  group.add(satellite);
  return { group };
}

function buildYeniSakaryaModel(THREE) {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.76, roughness: 0.44 });
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f7, roughness: 0.38, clearcoat: 0.56 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x008bb2, roughness: 0.49 });
  const glazing = new THREE.MeshPhysicalMaterial({ color: 0x193047, roughness: 0.21, metalness: 0.21, clearcoat: 0.68 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xe1f6ff });
  group.add(exhibitBox(THREE, dark, [2.55, 0.11, 0.68], [0, 0.055, 0]));
  for (const z of [-0.124, 0.124]) {
    group.add(exhibitBox(THREE, steel, [2.44, 0.029, 0.023], [0, 0.142, z]));
  }
  for (let i = -8; i <= 8; i++) {
    group.add(exhibitBox(THREE, dark, [0.058, 0.025, 0.36], [i * 0.144, 0.118, 0]));
  }
  const coach = new THREE.Group();
  coach.add(loftExhibitShell(THREE, [
    [-0.36, 0.20, 0.55, 0.18], [-0.29, 0.20, 0.60, 0.20],
    [0.10, 0.20, 0.60, 0.20], [0.24, 0.20, 0.57, 0.18],
    [0.34, 0.22, 0.46, 0.13], [0.38, 0.25, 0.38, 0.08]
  ], paint));
  coach.add(loftExhibitShell(THREE, [[0.11, 0.378, 0.555, 0.181], [0.23, 0.352, 0.556, 0.181], [0.34, 0.352, 0.471, 0.137], [0.375, 0.339, 0.414, 0.083]], glazing));
  for (const side of [-1, 1]) {
    coach.add(
      exhibitBox(THREE, blue, [0.58, 0.038, 0.014], [-0.075, 0.285, side * 0.179]),
      exhibitBox(THREE, glazing, [0.45, 0.079, 0.016], [-0.118, 0.423, side * 0.193]),
      exhibitBox(THREE, lamp, [0.012, 0.022, 0.046], [0.381, 0.333, side * 0.064])
    );
    for (const x of [-0.27, -0.14, -0.01]) {
      coach.add(exhibitBox(THREE, paint, [0.009, 0.084, 0.019], [x, 0.423, side * 0.197]));
    }
    for (const x of [-0.24, 0.19]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.027, 16), steel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.179, side * 0.137);
      coach.add(wheel);
    }
  }
  const rear = coach.clone();
  coach.position.x = 0.76;
  rear.position.x = -0.76;
  rear.rotation.y = Math.PI;
  group.add(coach, rear);
  group.add(loftExhibitShell(THREE, [[-0.35, 0.20, 0.55, 0.18], [-0.30, 0.20, 0.60, 0.20], [0.30, 0.20, 0.60, 0.20], [0.35, 0.20, 0.55, 0.18]], paint));
  for (const side of [-1, 1]) {
    group.add(exhibitBox(THREE, blue, [0.62, 0.037, 0.014], [0, 0.285, side * 0.177]));
    for (const x of [-0.24, -0.08, 0.08, 0.24]) {
      group.add(exhibitBox(THREE, glazing, [0.124, 0.077, 0.012], [x, 0.423, side * 0.194]));
    }
    for (const x of [-0.23, 0.23]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.027, 16), steel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.179, side * 0.137);
      group.add(wheel);
    }
  }
  const pantograph = flatProfile(THREE, [[-0.15, 0.60], [0.09, 0.71], [-0.07, 0.78], [-0.07, 0.755], [0.035, 0.71], [-0.19, 0.617]], 0.025, steel);
  group.add(pantograph, exhibitBox(THREE, dark, [0.19, 0.014, 0.085], [-0.073, 0.778, 0]));
  return { group };
}

function buildYusufeliModel(THREE, brassMat) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x253732, roughness: 0.72 });
  const rockMats = [0x807b70, 0x8a8476, 0x6f756f].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.93, flatShading: true })
  );
  const wallMats = [0xbac0b8, 0xaeb5ae, 0xc7cac0].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.76, side: THREE.DoubleSide })
  );
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x258995, roughness: 0.29, metalness: 0.19 });
  group.add(exhibitBox(THREE, baseMat, [2.62, 0.15, 1.90], [0, 0.075, 0]));
  group.add(exhibitBox(THREE, brassMat, [2.59, 0.022, 1.88], [0, 0.138, 0]));

  const lake = flatProfile(THREE, [[-0.71, 0.15], [-0.60, 0.51], [-0.40, 0.90], [0.50, 0.90], [0.74, 0.59], [0.75, 0.15], [0.42, 0.22], [0, 0.28], [-0.44, 0.22]], 0.031, waterMat);
  lake.rotation.x = Math.PI / 2;
  lake.position.y = 0.74;
  group.add(lake);
  const river = flatProfile(THREE, [[-0.10, -0.93], [0.16, -0.93], [0.11, -0.55], [0.19, -0.24], [0.12, 0.20], [-0.17, 0.20], [-0.12, -0.20], [-0.20, -0.58]], 0.018, waterMat);
  river.rotation.x = Math.PI / 2;
  river.position.y = 0.161;
  group.add(river);

  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const side of [-1, 1]) {
    const rockSpots = [[0.95, 0.38, 0.01, 0.43, 0.55, 0.53], [1.02, 0.58, 0.37, 0.38, 0.49, 0.51], [0.91, 0.50, 0.68, 0.46, 0.52, 0.27], [0.89, 0.24, -0.63, 0.38, 0.32, 0.37]];
    rockSpots.forEach(([x, y, z, sx, sy, sz], index) => {
      const rock = new THREE.Mesh(rockGeo, rockMats[index % rockMats.length]);
      rock.position.set(side * x, y, z);
      rock.scale.set(sx, sy, sz);
      rock.rotation.set(0.18 * index, side * 0.72, side * 0.19);
      group.add(rock);
    });
  }

  // Segment the curved wall from the narrow valley floor to the broad crest.
  const wallPoint = (u, height, upstream) => [
    u * (0.42 + 0.47 * height),
    0.16 + 0.76 * height,
    0.23 - 0.25 * u ** 2 + 0.12 * (1 - height) ** 2 + (upstream ? 0.07 : -0.045)
  ];
  const faces = [
    0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7,
    0, 2, 4, 2, 6, 4, 1, 5, 3, 3, 5, 7,
    2, 3, 6, 3, 7, 6, 0, 4, 1, 1, 4, 5
  ];
  for (let i = 0; i < 14; i++) {
    const left = -1 + i * 2 / 14 + 0.002;
    const right = -1 + (i + 1) * 2 / 14 - 0.002;
    const geometry = new THREE.BufferGeometry();
    const points = [false, true].flatMap(upstream =>
      [0, 1].flatMap(height => [left, right].flatMap(u => wallPoint(u, height, upstream)))
    );
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setIndex(faces);
    const segmentGeometry = geometry.toNonIndexed();
    geometry.dispose();
    // A normal per face keeps the joints visible under the gallery lighting.
    segmentGeometry.computeVertexNormals();
    const segment = new THREE.Mesh(segmentGeometry, wallMats[i % wallMats.length]);
    segment.castShadow = true;
    group.add(segment);
  }
  const crest = Array.from({ length: 25 }, (_, i) => {
    const [x, y, z] = wallPoint(-1 + i / 12, 1, false);
    return new THREE.Vector3(x, y + 0.012, z + 0.05);
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crest), 30, 0.025, 8, false), wallMats[2]));
  return { group };
}

function exhibitRod(THREE, material, radius, from, to) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const axis = end.clone().sub(start);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, axis.length(), 12), material);
  rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  rod.position.copy(start).lerp(end, 0.5);
  return rod;
}

function buildMikromobiliteModel(THREE) {
  const group = new THREE.Group();
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x3d4140, roughness: 0.94 });
  const lane = new THREE.MeshStandardMaterial({ color: 0x0878d1, roughness: 0.88, side: THREE.DoubleSide });
  const promenade = new THREE.MeshStandardMaterial({ color: 0xb57668, roughness: 0.91, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: 0xf4f2dd, side: THREE.DoubleSide });
  const yellow = new THREE.MeshBasicMaterial({ color: 0xffbf39, side: THREE.DoubleSide });
  const grass = new THREE.MeshStandardMaterial({ color: 0x526e35, roughness: 0.96, side: THREE.DoubleSide });
  const bikePaint = new THREE.MeshPhysicalMaterial({ color: 0x2b8b8b, roughness: 0.31, clearcoat: 0.51 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xbac7c8, metalness: 0.66, roughness: 0.35 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1d2120, roughness: 0.85 });
  group.add(exhibitBox(THREE, asphalt, [2.56, 0.10, 1.57], [0, 0.05, 0]));
  const laneCenter = (x) => 0.09 + 0.20 * Math.sin(x * 1.38);
  const strip = (material, x0, x1, lower, upper, height) => {
    const positions = [];
    const indices = [];
    for (let i = 0; i <= 24; i++) {
      const x = x0 + (x1 - x0) * i / 24;
      positions.push(x, height, lower(x), x, height, upper(x));
      if (i > 0) {
        const j = i * 2;
        indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, material));
  };
  strip(lane, -1.28, 1.28, x => laneCenter(x) - 0.27, x => laneCenter(x) + 0.27, 0.102);
  strip(promenade, -1.28, 1.28, x => laneCenter(x) + 0.29, () => 0.785, 0.102);
  strip(grass, -1.28, 1.28, () => -0.785, () => -0.54, 0.104);
  for (const edge of [-0.27, 0.27]) {
    strip(white, -1.28, 1.28, x => laneCenter(x) + edge - 0.012, x => laneCenter(x) + edge + 0.012, 0.105);
  }
  for (const x of [-1.12, -0.61, -0.10, 0.41, 0.92]) {
    strip(yellow, x, x + 0.22, () => -0.45, () => -0.428, 0.106);
  }

  const bike = new THREE.Group();
  bike.name = 'Turkuaz sepetli şehir bisikleti';
  bike.position.set(0, 0.102, laneCenter(0));
  bike.rotation.y = -0.25;
  const rear = [-0.46, 0.23, 0];
  const front = [0.46, 0.23, 0];
  for (const axle of [rear, front]) {
    for (const [radius, thickness, material] of [[0.213, 0.018, rubber], [0.187, 0.009, metal]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 8, 36), material);
      ring.position.set(...axle);
      bike.add(ring);
    }
    bike.add(exhibitRod(THREE, metal, 0.027, [axle[0], axle[1], -0.044], [axle[0], axle[1], 0.044]));
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const spoke = [axle[0] + Math.cos(angle) * 0.185, axle[1] + Math.sin(angle) * 0.185, 0];
      bike.add(exhibitRod(THREE, metal, 0.0024, [axle[0], axle[1], i % 2 ? -0.025 : 0.025], spoke));
    }
    const mudguard = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.012, 7, 24, Math.PI * 0.75), metal);
    mudguard.position.set(...axle);
    mudguard.rotation.z = Math.PI * 0.16;
    bike.add(mudguard);
  }

  const crank = [-0.05, 0.25, 0];
  const saddleTube = [-0.23, 0.62, 0];
  const headTube = [0.30, 0.58, 0];
  bike.add(
    exhibitRod(THREE, bikePaint, 0.022, rear, crank),
    exhibitRod(THREE, bikePaint, 0.016, rear, saddleTube),
    exhibitRod(THREE, bikePaint, 0.025, crank, saddleTube),
    exhibitRod(THREE, bikePaint, 0.029, crank, headTube),
    exhibitRod(THREE, bikePaint, 0.016, [-0.15, 0.43, 0], headTube),
    exhibitRod(THREE, metal, 0.015, saddleTube, [-0.26, 0.72, 0]),
    exhibitBox(THREE, rubber, [0.18, 0.033, 0.097], [-0.26, 0.725, 0]),
    exhibitRod(THREE, bikePaint, 0.019, [0.27, 0.70, 0], headTube),
    exhibitRod(THREE, metal, 0.013, [0.27, 0.70, 0], [0.28, 0.79, 0]),
    exhibitRod(THREE, metal, 0.010, [0.26, 0.79, -0.145], [0.26, 0.79, 0.145])
  );
  for (const side of [-1, 1]) {
    bike.add(
      exhibitRod(THREE, bikePaint, 0.013, [0.31, 0.575, side * 0.019], [front[0], front[1], side * 0.038]),
      exhibitRod(THREE, rubber, 0.016, [0.25, 0.79, side * 0.093], [0.25, 0.79, side * 0.15]),
      exhibitRod(THREE, metal, 0.007, crank, [crank[0] + side * 0.045, 0.25 + side * 0.062, side * 0.048]),
      exhibitBox(THREE, rubber, [0.061, 0.013, 0.046], [crank[0] + side * 0.045, 0.25 + side * 0.062, side * 0.068])
    );
  }
  for (const z of [-0.105, 0.105]) {
    bike.add(exhibitRod(THREE, metal, 0.007, [0.32, 0.735, z], [0.57, 0.735, z]));
    for (const x of [0.33, 0.385, 0.44, 0.495, 0.55]) {
      bike.add(exhibitRod(THREE, metal, 0.0032, [x, 0.64, z * 0.79], [x, 0.735, z]));
    }
  }
  for (const x of [0.32, 0.57]) {
    bike.add(exhibitRod(THREE, metal, 0.007, [x, 0.735, -0.105], [x, 0.735, 0.105]));
    for (const z of [-0.060, 0, 0.060]) {
      bike.add(exhibitRod(THREE, metal, 0.0032, [x, 0.735, z], [x + (x < 0.5 ? 0.021 : -0.025), 0.64, z]));
    }
  }
  bike.add(exhibitBox(THREE, metal, [0.20, 0.012, 0.17], [0.445, 0.64, 0]));
  group.add(bike);
  return { group };
}

function buildSifirAtikModel(THREE) {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x916a4d, roughness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb3ad9f, metalness: 0.68, roughness: 0.37 });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x252624, roughness: 0.80 });
  const compartments = [
    ['PLASTİK', 0xd1df26, '▯'], ['KAĞIT', 0x156ac8, '◇'], ['CAM', 0x1fbb80, '♢'],
    ['METAL', 0xce2446, '▭'], ['ORGANİK', 0x292b2e, '✿']
  ];
  for (let i = 0; i < 10; i++) {
    const plank = exhibitBox(THREE, wood, [2.56, 0.096, 0.142], [0, 0.048, (i - 4.5) * 0.145]);
    group.add(plank);
  }

  const station = new THREE.Group();
  station.name = 'Beş gözlü paslanmaz atık toplama ünitesi';
  station.position.z = -0.14;
  const profile = [[-0.34, 0.20], [-0.34, 0.98], [-0.23, 1.10], [0.36, 0.55], [0.36, 0.20]];
  for (const x of [-1.09, 1.09]) {
    const side = flatProfile(THREE, profile, 0.036, steel);
    side.rotation.y = -Math.PI / 2;
    side.position.x = x;
    station.add(side);
  }
  station.add(
    exhibitBox(THREE, steel, [2.18, 0.76, 0.035], [0, 0.58, -0.339]),
    exhibitBox(THREE, steel, [2.18, 0.36, 0.036], [0, 0.37, 0.36]),
    exhibitBox(THREE, shadow, [2.10, 0.045, 0.62], [0, 0.21, 0])
  );

  const face = new THREE.Group();
  face.position.set(0, 0.825, 0.065);
  face.rotation.x = -Math.atan2(0.59, 0.55);
  const faceHeight = Math.hypot(0.59, 0.55);
  for (const y of [-0.23, 0.363]) {
    face.add(exhibitBox(THREE, steel, [2.19, y < 0 ? 0.34 : 0.077, 0.042], [0, y, 0]));
  }
  for (let i = 0; i <= 5; i++) {
    face.add(exhibitBox(THREE, steel, [0.040, faceHeight, 0.054], [-1.08 + i * 0.432, 0, 0]));
  }
  for (const [i, [label, color, icon]] of compartments.entries()) {
    const x = -0.864 + i * 0.432;
    const liner = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.08 });
    face.add(
      exhibitBox(THREE, shadow, [0.392, 0.359, 0.023], [x, 0.147, -0.086]),
      exhibitBox(THREE, liner, [0.346, 0.277, 0.018], [x, 0.153, -0.059])
    );
    for (let fold = 0; fold < 5; fold++) {
      const xFold = x + (fold - 2) * 0.055;
      face.add(exhibitRod(THREE, liner, 0.009 + (fold % 2) * 0.005, [xFold - 0.016, 0.029, -0.052], [xFold + 0.012, 0.292, -0.039]));
    }
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#25292b';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillRect(0, 49, 128, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText(icon, 64, 27);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(label, 64, 44);
    const map = configureTexture(THREE, new THREE.CanvasTexture(canvas), { srgb: true, clamp: true });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.321, 0.150), new THREE.MeshBasicMaterial({ map }));
    sign.position.set(x, -0.205, 0.024);
    face.add(sign);
  }
  station.add(face);
  for (const x of [-0.88, 0.88]) {
    for (const z of [-0.22, 0.24]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.045, 14), shadow);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.15, z);
      station.add(wheel);
    }
  }
  group.add(station);

  // The transparent sample tray links the collection station to the density experiment.
  const water = new THREE.MeshStandardMaterial({
    color: 0x62b6c6, roughness: 0.27, transparent: true, opacity: 0.46, depthWrite: false
  });
  const sample = new THREE.MeshStandardMaterial({ color: 0xd9bd54, roughness: 0.49 });
  group.add(
    exhibitBox(THREE, steel, [0.70, 0.026, 0.28], [0.48, 0.11, 0.48]),
    exhibitBox(THREE, water, [0.66, 0.137, 0.24], [0.48, 0.189, 0.48]),
    exhibitBox(THREE, sample, [0.10, 0.07, 0.077], [0.33, 0.249, 0.46]),
    exhibitBox(THREE, shadow, [0.088, 0.034, 0.076], [0.62, 0.14, 0.51])
  );
  return { group };
}

function buildSurdTarimModel(THREE) {
  const group = new THREE.Group();
  group.name = 'Paralel ekim parselleri ve damla sulama hattı';
  const dirt = new THREE.MeshStandardMaterial({ color: 0xa58b6e, roughness: 0.98 });
  const furrow = new THREE.MeshStandardMaterial({ color: 0x80684b, roughness: 0.96 });
  const pipe = new THREE.MeshStandardMaterial({ color: 0x333934, roughness: 0.73 });
  const reservoir = new THREE.MeshStandardMaterial({ color: 0x6993a4, metalness: 0.30, roughness: 0.42 });
  const plant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, side: THREE.DoubleSide });
  group.add(exhibitBox(THREE, dirt, [2.56, 0.16, 1.63], [0, 0.08, 0]));

  const positions = [];
  const colors = [];
  const shades = [0x365428, 0x4d6734, 0x638441, 0x78964c].map(value => new THREE.Color(value));
  const beds = [-0.60, -0.20, 0.20, 0.60];
  for (const [bedIndex, bed] of beds.entries()) {
    for (const offset of [-0.094, 0, 0.094]) {
      const z = bed + offset;
      group.add(exhibitBox(THREE, furrow, [2.00, 0.023, 0.063], [0.105, 0.17, z]));
      group.add(exhibitRod(THREE, pipe, 0.005, [-0.91, 0.187, z - 0.023], [1.10, 0.187, z - 0.023]));
      for (let i = 0; i < 24; i++) {
        const seed = i * 1.73 + z * 39;
        const x = -0.852 + i * 0.082 + 0.014 * Math.sin(seed);
        const height = 0.024 + 0.018 * (0.5 + 0.5 * Math.sin(seed * 3.1)) + bedIndex * 0.005;
        for (let leaf = 0; leaf < 4; leaf++) {
          const angle = seed + leaf * Math.PI / 2;
          const cx = Math.cos(angle);
          const cz = Math.sin(angle);
          const root = [x, 0.182, z];
          const top = [x + cx * height * 0.92, 0.189 + height, z + cz * height * 0.74];
          const fold = [x + cx * height * 0.44, 0.19 + height * 0.68, z + cz * height * 0.45];
          const left = [fold[0] - cz * height * 0.27, fold[1] - 0.008, fold[2] + cx * height * 0.27];
          const right = [fold[0] + cz * height * 0.27, fold[1] - 0.008, fold[2] - cx * height * 0.27];
          positions.push(...root, ...left, ...fold, ...left, ...top, ...fold, ...root, ...fold, ...right, ...right, ...fold, ...top);
          const half = shades[(i + bedIndex + leaf) % shades.length];
          const other = shades[(i + bedIndex + leaf + 1) % shades.length];
          for (let v = 0; v < 6; v++) colors.push(half.r, half.g, half.b);
          for (let v = 0; v < 6; v++) colors.push(other.r, other.g, other.b);
        }
      }
    }
  }
  const canopy = new THREE.BufferGeometry();
  canopy.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopy.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  canopy.computeVertexNormals();
  group.add(new THREE.Mesh(canopy, plant));

  // The small elevated tank retains the demonstration of pressure at the field edge.
  const tankX = -1.04;
  const tankZ = -0.55;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.120, 0.225, 24), reservoir);
  tank.position.set(tankX, 0.568, tankZ);
  group.add(tank);
  for (const xOffset of [-0.077, 0.077]) {
    for (const zOffset of [-0.077, 0.077]) {
      group.add(exhibitRod(THREE, pipe, 0.009, [tankX + xOffset, 0.16, tankZ + zOffset], [tankX + xOffset, 0.464, tankZ + zOffset]));
    }
  }
  group.add(
    exhibitRod(THREE, pipe, 0.009, [tankX, 0.46, tankZ], [tankX, 0.186, tankZ]),
    exhibitRod(THREE, pipe, 0.009, [tankX, 0.186, tankZ], [-0.91, 0.186, tankZ]),
    exhibitRod(THREE, pipe, 0.011, [-0.91, 0.186, -0.73], [-0.91, 0.186, 0.72])
  );
  return { group };
}

const TY100_MODEL_BUILDERS = {
  togg: buildToggModel,
  kaan: buildKaanModel,
  kizilelma: buildKizilelmaModel,
  anadolu: buildAnadoluModel,
  akkuyu: buildAkkuyuModel,
  canakkale: buildCanakkaleModel,
  turksat6a: buildTurksatModel,
  karapinar: buildKarapinarModel,
  hurjet: buildHurjetModel,
  gokbey: buildGokbeyModel,
  tcgistanbul: buildTcgIstanbulModel,
  yenisakarya: buildYeniSakaryaModel,
  imece: buildImeceModel,
  yusufeli: buildYusufeliModel,
  mikromobilite: buildMikromobiliteModel,
  sifiratik: buildSifirAtikModel,
  surdtarim: buildSurdTarimModel
};

// Named glTF nodes and materials let the same physics controls drive either rig.
function visitRigBindings(rig, visit) {
  for (const [key, value] of Object.entries(rig)) {
    if (key === 'shockCone') continue;
    if (Array.isArray(value)) {
      value.forEach((part, index) => visit(key, part, `rig-${key}-${index}`, index));
    } else {
      visit(key, value, `rig-${key}`);
    }
  }
}

export function makeTy100ExhibitForExport(THREE, id, brassMat) {
  const rig = TY100_MODEL_BUILDERS[id](THREE, brassMat);
  rig.shockCone?.removeFromParent();
  visitRigBindings(rig, (_key, part, name) => { part.name = name; });
  rig.group.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.userData.castShadow = obj.castShadow;
    obj.userData.receiveShadow = obj.receiveShadow;
    if (obj.material.depthWrite === false) obj.userData.depthWrite = false;
    if (obj.material.blending === THREE.AdditiveBlending) obj.userData.additive = true;
  });
  return rig.group;
}

function bindTy100GLB(model, fallback) {
  const nodes = new Map();
  const materials = new Map();
  model.traverse((part) => {
    if (part.name) nodes.set(part.name, part);
    if (part.material?.name) materials.set(part.material.name, part.material);
  });
  const rig = {};
  visitRigBindings(fallback, (key, previous, name, index) => {
    const part = (previous.isMaterial ? materials : nodes).get(name);
    if (!part) throw new Error(`Sergi modeli bağlantısı eksik: ${name}`);
    if (index == null) rig[key] = part;
    else (rig[key] ??= [])[index] = part;
    if (key !== 'group' && previous.isObject3D) {
      part.position.copy(previous.position);
      part.quaternion.copy(previous.quaternion);
      part.scale.copy(previous.scale);
    }
  });
  if (fallback.shockCone) {
    rig.shockCone = fallback.shockCone;
    rig.jet.add(rig.shockCone);
  }
  return rig;
}

function disposeTy100Model(root, sharedMaterial) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    geometries.add(obj.geometry);
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const material of list) {
      if (material === sharedMaterial || materials.has(material)) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) textures.add(value);
      }
    }
  });
  root.removeFromParent();
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 4. PAVILION CONTROLLER
 * ═══════════════════════════════════════════════════════════════════════════ */

export function createTy100Pavilion3D({
  hostEl,
  getSims,
  onSelectSim,
  onOpenTua,
  onExit,
  getCurriculumLabel,
  getVisitedProjects,
  onVisitProject
}) {
  let openState = false;
  let webglReady = false;
  let isDisposed = false;
  let animId = 0;
  const optionalLoadedTextures = [];

  let overlayEl = null;
  let canvasEl = null;
  let panelEl = null;
  let lightboxEl = null;
  let statusEl = null;
  let pinsLayerEl = null;
  let bannerCanvas = null;
  let bannerCtx = null;
  let bannerTex = null;
  let ataturkPortraitRedraw = null;
  let ataturkPhotoImg = null;
  const projectPins = new Map();
  const visitedProjects = new Set(Array.isArray(getVisitedProjects?.()) ? getVisitedProjects() : []);
  const challengesStorage = createVersionedStorage('fizik_ty100_challenges_v1', {
    version: 1,
    fallback: () => []
  });
  const completedChallenges = new Set(challengesStorage.read());
  const tyCalcs = {
    computeToggMetrics,
    computeKaanMetrics,
    computeKizilelmaMetrics,
    computeAnadoluMetrics,
    computeAkkuyuMetrics,
    computeCanakkaleMetrics,
    computeTurksatMetrics,
    computeKarapinarMetrics,
    computeHurjetMetrics,
    computeGokbeyMetrics,
    computeTcgIstanbulMetrics
  };

  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let raycaster = null;
  let clock = null;
  let resizeObs = null;
  let envRT = null;
  let postComposer = null;
  let ty100GameEnhancer = null;
  let ty100StepAccum = 0;
  let dustMotes = null;
  let shadowRefreshAccum = 0;
  let vpW = 0;
  let vpH = 0;

  let activeProjectId = null;
  let hoveredProjectId = null;
  let activeCategory = 'all';
  let lightingMode = 'day'; // 'day' | 'gala'
  let inspectSpin = false;
  let challengesOpen = false;
  let compareOpen = false;
  let compareGroup = 'enerji';
  let challengePopEl = null;
  let compareModalEl = null;
  let physicsOverlays = null;
  let hallHemiLight = null;
  let hallSkylight = null;
  let hallCoolBounce = null;
  let hallDomePool = null;
  let hallHonorFill = null;
  const hallNaveLights = [];
  let hallCeilingLightMat = null;
  let hallAccentLightMat = null;
  let simPaused = false;
  let simTime = 0;
  const pressedKeys = new Set();
  let walkFwdVec = null;
  let walkRightVec = null;

  const state = {
    toggSpeed: 90,
    toggRegen: 28,
    toggPack: 'long',
    kaanMach: 1.35,
    kaanAlt: 10,
    kizilAoa: 5,
    kizilSpeed: 165,
    anadoluLoad: 1800,
    anadoluWater: 'marmara',
    akkuyuUnits: 4,
    akkuyuLoad: 92,
    canakkaleLoad: 260,
    canakkaleWind: 16,
    turksatAlt: 35786,
    turksatTilt: 10,
    karapinarIrr: 920,
    karapinarTilt: 12,
    karapinarEff: 21,
    hurjetMach: 1.2,
    hurjetAlt: 9,
    gokbeyRpm: 100,
    gokbeyPitch: 8,
    tcgSpeed: 20,
    tcgSea: 3,
    yenisakarya: 80,
    imece: 12,
    yusufeli: 160,
    mikromobilite: 10,
    sifiratik: 850,
    surdtarim: 2
  };

  let toggRig = null;
  let toggTurntable = null;
  let kaanRig = null;
  let kizilRig = null;
  let anadoluRig = null;
  let akkuyuRig = null;
  let canakkaleRig = null;
  let turksatRig = null;
  let karapinarRig = null;
  let hurjetRig = null;
  let gokbeyRig = null;
  let tcgIstanbulRig = null;
  let centerRing = null;
  let focusSpot = null;
  const pickMeshes = [];
  const beacons = new Map();
  const anchors = new Map();
  const slotPosMap = new Map(EXHIBIT_SLOTS.map((s) => [s.id, s]));
  let projVec = null;
  const pinWidths = new WeakMap();

  const camTween = {
    active: false,
    startPos: null,
    endPos: null,
    startTarget: null,
    endTarget: null,
    t: 0,
    dur: 0.72
  };
  let toastEl = null;
  let captionEl = null;
  let minimapCanvas = null;
  let storyCanvasEl = null;
  let storyPhotoEl = null;
  let panelMediaMode = 'photo';
  let toastTimeout = null;

  let audioEl = null;
  let audioVoice = 'emel';
  let audioRateIdx = 1;
  let isSpeaking = false;
  let speakingItemId = null;
  let audioMode = 'mp3';
  let speakSeq = 0;
  let speechStartMs = 0;
  let speechEstMs = 20000;
  let speechCharRatio = -1;
  let guidedTourActive = false;
  let guidedTourTimer = null;
  let tourQueue = [];
  let activeStoryStep = 0;
  let manualOrbitDuringSpeech = false;
  let storyDrawAccum = 0;
  let minimapDrawAccum = 0;
  const muralMats = new Map();
  const muralRedrawers = new Map();
  const plaqueRedrawers = new Map();
  const loadedPhotos = new Map();
  const exhibitBeamMats = new Map();

  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.hidden = true;
    lightboxEl.setAttribute('aria-hidden', 'true');
  }

  function openLightbox(proj) {
    if (!lightboxEl || !proj) return;
    const meta = getTy100PhotoMeta(proj.id);
    if (!meta) return;
    const img = lightboxEl.querySelector('#ty100LbImg');
    const title = lightboxEl.querySelector('#ty100LbTitle');
    const credit = lightboxEl.querySelector('#ty100LbCredit');
    if (img) {
      img.hidden = false;
      img.src = resolveTy100AssetUrl(meta.src);
      img.alt = meta.caption || proj.title;
    }
    if (title) title.textContent = proj.title;
    if (credit) {
      credit.textContent = `${meta.caption} · ${meta.credit} (${meta.license})`;
      credit.href = meta.source;
    }
    lightboxEl.hidden = false;
    lightboxEl.setAttribute('aria-hidden', 'false');
    lightboxEl.querySelector('#btnTyLbClose')?.focus?.();
  }

  function syncPanelMediaMode(mode) {
    panelMediaMode = mode === 'diagram' ? 'diagram' : 'photo';
    if (!panelEl) return;
    const isPhoto = panelMediaMode === 'photo';
    storyPhotoEl?.classList.toggle('ty3d-media-hidden', !isPhoto);
    storyCanvasEl?.classList.toggle('ty3d-media-hidden', isPhoto);
    panelEl.querySelector('#btnTyExpandPhoto')?.classList.toggle('ty3d-media-hidden', !isPhoto);
    panelEl.querySelector('#ty100PhotoCredit')?.classList.toggle('ty3d-media-hidden', !isPhoto);
    panelEl.querySelectorAll('[data-media-mode]').forEach((btn) => {
      const act = btn.dataset.mediaMode === panelMediaMode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    if (!isPhoto) renderStoryCanvas();
  }

  let ptrDownX = 0;
  let ptrDownY = 0;
  let ptrMoved = false;
  let lastHoverAt = 0;

  function getNarrationItem(id) {
    if (id === 'overview') return TY100_OVERVIEW_STORY;
    return PROJECT_BY_ID.get(id) || null;
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('open');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl?.classList.remove('open'), 3200);
  }

  function syncStoryStepUI(stepIdx) {
    const item = getNarrationItem(activeProjectId || speakingItemId || 'overview');
    const steps = item?.storySteps || [];
    const safeIdx = Math.max(0, Math.min(Math.max(0, steps.length - 1), stepIdx));
    const step = steps[safeIdx];
    if (panelEl && activeProjectId && item && item.id === activeProjectId && step) {
      const cap = panelEl.querySelector('#ty100StoryCaption');
      if (cap) cap.innerHTML = `<strong>${escapeHtml(step.label)}:</strong> ${escapeHtml(step.caption)}`;
      if (storyPhotoEl) storyPhotoEl.dataset.storyStep = String(safeIdx);
      panelEl.querySelectorAll('[data-story-step]').forEach((b) => {
        const act = Number(b.dataset.storyStep) === safeIdx;
        b.classList.toggle('active', act);
        b.setAttribute('aria-selected', String(act));
      });
    }
    const spokenItem = getNarrationItem(speakingItemId);
    if (captionEl && spokenItem && isSpeaking) {
      const sSteps = spokenItem.storySteps || [];
      const sIdx = Math.max(0, Math.min(Math.max(0, sSteps.length - 1), stepIdx));
      const sStep = sSteps[sIdx] || { label: 'Anlatım', caption: spokenItem.narration };
      const stepEl = captionEl.querySelector('#ty100CaptionStep');
      const textEl = captionEl.querySelector('#ty100CaptionText');
      if (stepEl) stepEl.textContent = `${sIdx + 1}/${Math.max(1, sSteps.length)} · ${sStep.label}`;
      if (textEl) textEl.textContent = sStep.caption;
    }
  }

  function selectStoryStep(stepIdx, seekAudio = false) {
    const item = getNarrationItem(activeProjectId || 'overview');
    const count = item?.storySteps?.length || 1;
    activeStoryStep = Math.max(0, Math.min(count - 1, stepIdx));
    if (seekAudio && isSpeaking && speakingItemId === item?.id && audioEl && audioMode === 'mp3' && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
      audioEl.currentTime = (activeStoryStep / count) * audioEl.duration;
    }
    syncStoryStepUI(activeStoryStep);
    renderStoryCanvas();
  }

  function updateAudioUI() {
    if (!overlayEl) return;
    const voiceLabel = audioVoice === 'emel' ? 'Ekin (Doğal)' : 'Ahmet (Doğal)';
    const rateLabel = `${AUDIO_RATES[audioRateIdx]}×`;
    const tourBtn = overlayEl.querySelector('#btnTyTour');
    if (tourBtn) {
      tourBtn.classList.toggle('active', guidedTourActive);
      tourBtn.textContent = guidedTourActive ? '⏹ Turu Durdur' : '▶ Rehberli Tur';
    }
    const TY_ICO_VOL = '<svg class="ty3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>';
    const TY_ICO_PAUSE = '<svg class="ty3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    const topSpeakBtn = overlayEl.querySelector('#btnTyTopSpeak');
    if (topSpeakBtn) {
      topSpeakBtn.classList.toggle('active', isSpeaking);
      if (isSpeaking) topSpeakBtn.innerHTML = `${TY_ICO_PAUSE}Durdur`;
      else topSpeakBtn.innerHTML = activeProjectId ? `${TY_ICO_VOL}Dinle` : `${TY_ICO_VOL}Salon Tanıtımı`;
    }
    const counterEl = overlayEl.querySelector('#ty100Counter');
    if (counterEl) {
      const idx = activeProjectId ? TY100_PROJECTS.findIndex((p) => p.id === activeProjectId) : -1;
      counterEl.textContent = idx >= 0 ? `${idx + 1} / ${TY100_PROJECTS.length}` : 'Salon';
    }
    const playingThis = Boolean(isSpeaking && speakingItemId && speakingItemId === activeProjectId);
    const speakBtn = overlayEl.querySelector('#btnTySpeak');
    if (speakBtn) {
      speakBtn.classList.toggle('playing', playingThis);
      speakBtn.innerHTML = playingThis ? `${TY_ICO_PAUSE}Rehberi Durdur` : `${TY_ICO_VOL}Rehberi Dinle`;
    }
    if (storyPhotoEl) {
      storyPhotoEl.classList.toggle('speaking', playingThis);
    }
    const voiceBtn = overlayEl.querySelector('#btnTyVoice');
    if (voiceBtn) voiceBtn.textContent = voiceLabel;
    const rateBtn = overlayEl.querySelector('#btnTyRate');
    if (rateBtn) rateBtn.textContent = rateLabel;
    if (captionEl) {
      const spokenItem = getNarrationItem(speakingItemId);
      const visible = Boolean(isSpeaking && spokenItem);
      captionEl.classList.toggle('open', visible);
      captionEl.classList.toggle('panel-shifted', Boolean(activeProjectId));
      captionEl.setAttribute('aria-hidden', String(!visible));
      if (spokenItem) {
        captionEl.style.setProperty('--st-accent', spokenItem.accent || '#e8c987');
        const titleEl = captionEl.querySelector('#ty100CaptionTitle');
        const vEl = captionEl.querySelector('#ty100CaptionVoice');
        if (titleEl) titleEl.textContent = spokenItem.title;
        if (vEl) vEl.textContent = audioMode === 'mp3' ? voiceLabel : 'Tarayıcı Sesi (TR)';
        syncStoryStepUI(activeStoryStep);
      } else {
        const fillEl = captionEl.querySelector('#ty100CaptionFill');
        if (fillEl) fillEl.style.width = '0%';
      }
    }
  }

  function updateCaptionProgress() {
    if (!isSpeaking || !captionEl) return;
    const item = getNarrationItem(speakingItemId);
    if (!item) return;
    let progress = 0;
    if (audioMode === 'mp3' && audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
      progress = Math.max(0, Math.min(1, audioEl.currentTime / audioEl.duration));
    } else {
      const elapsedRatio = speechEstMs > 0 ? (performance.now() - speechStartMs) / speechEstMs : 0;
      progress = Math.max(speechCharRatio >= 0 ? speechCharRatio : 0, elapsedRatio);
      progress = Math.max(0, Math.min(0.99, progress));
    }
    const fillEl = captionEl.querySelector('#ty100CaptionFill');
    if (fillEl) fillEl.style.width = `${(progress * 100).toFixed(1)}%`;
    const count = item.storySteps?.length || 1;
    const nextStep = Math.min(count - 1, Math.floor(progress * count));
    if (nextStep !== activeStoryStep) {
      activeStoryStep = nextStep;
      syncStoryStepUI(nextStep);
      renderStoryCanvas();
    }
  }

  function stopAudio(cancelTour = false) {
    speakSeq += 1;
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
        audioEl.onended = null;
        audioEl.onerror = null;
      } catch (_) {}
    }
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
    isSpeaking = false;
    speakingItemId = null;
    speechCharRatio = -1;
    if (cancelTour) {
      guidedTourActive = false;
      tourQueue = [];
      if (guidedTourTimer) {
        clearTimeout(guidedTourTimer);
        guidedTourTimer = null;
      }
    }
    updateAudioUI();
  }

  function speakItem(itemId, onDone = null) {
    const item = getNarrationItem(itemId);
    if (!item) return;
    stopAudio(false);
    const seq = ++speakSeq;
    isSpeaking = true;
    speakingItemId = item.id;
    audioMode = 'mp3';
    activeStoryStep = 0;
    manualOrbitDuringSpeech = false;
    updateAudioUI();
    renderStoryCanvas();

    const finish = () => {
      if (seq !== speakSeq) return;
      isSpeaking = false;
      speakingItemId = null;
      speechCharRatio = -1;
      updateAudioUI();
      if (typeof onDone === 'function') onDone();
    };

    const fallbackWebSpeech = () => {
      if (seq !== speakSeq) return;
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        showToast('Bu tarayıcıda sesli anlatım desteklenmiyor.');
        finish();
        return;
      }
      try {
        audioMode = 'speech';
        const spoken = toSpokenTurkish(item.narration || `${item.title}. ${item.summary || ''}`);
        const rate = AUDIO_RATES[audioRateIdx];
        const wordCount = Math.max(12, spoken.split(/\s+/).length);
        speechEstMs = (wordCount / (2.35 * rate)) * 1000;
        speechStartMs = performance.now();
        speechCharRatio = 0;
        const utt = new SpeechSynthesisUtterance(spoken);
        const best = pickBestTurkishVoice();
        if (best) utt.voice = best;
        utt.lang = 'tr-TR';
        utt.rate = rate;
        utt.onboundary = (ev) => {
          if (seq !== speakSeq || !spoken.length) return;
          if (typeof ev.charIndex === 'number') {
            speechCharRatio = Math.max(0, Math.min(0.98, ev.charIndex / spoken.length));
          }
        };
        utt.onend = finish;
        utt.onerror = finish;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utt);
        updateAudioUI();
      } catch (_) {
        finish();
      }
    };

    try {
      if (!audioEl) audioEl = new Audio();
      audioEl.src = resolveTy100AudioUrl(audioVoice, item.id);
      audioEl.playbackRate = AUDIO_RATES[audioRateIdx];
      audioEl.onended = finish;
      audioEl.onerror = () => fallbackWebSpeech();
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          if (seq !== speakSeq) return;
          if (err?.name === 'AbortError') return;
          fallbackWebSpeech();
        });
      }
    } catch (_) {
      fallbackWebSpeech();
    }
  }

  function toggleSpeakCurrent() {
    const targetId = activeProjectId || 'overview';
    if (isSpeaking && speakingItemId === targetId) {
      stopAudio(true);
    } else {
      speakItem(targetId);
    }
  }

  function cycleVoice() {
    audioVoice = audioVoice === 'emel' ? 'ahmet' : 'emel';
    const label = audioVoice === 'emel' ? 'Ekin (Doğal)' : 'Ahmet (Doğal)';
    showToast(`Ses rehberi: ${label}`);
    if (isSpeaking && speakingItemId) {
      const resumeId = speakingItemId;
      const resumeTour = guidedTourActive;
      speakItem(resumeId, resumeTour ? () => { if (guidedTourActive) scheduleNextTourStop(); } : null);
    } else {
      updateAudioUI();
    }
  }

  function cycleRate() {
    audioRateIdx = (audioRateIdx + 1) % AUDIO_RATES.length;
    const rate = AUDIO_RATES[audioRateIdx];
    showToast(`Anlatım hızı: ${rate}×`);
    if (isSpeaking && audioMode === 'mp3' && audioEl) {
      audioEl.playbackRate = rate;
      updateAudioUI();
    } else if (isSpeaking && speakingItemId) {
      const resumeId = speakingItemId;
      const resumeTour = guidedTourActive;
      speakItem(resumeId, resumeTour ? () => { if (guidedTourActive) scheduleNextTourStop(); } : null);
    } else {
      updateAudioUI();
    }
  }

  function scheduleNextTourStop() {
    if (!guidedTourActive || !openState) return;
    if (guidedTourTimer) clearTimeout(guidedTourTimer);
    guidedTourTimer = setTimeout(() => {
      if (!guidedTourActive || !openState) return;
      if (!tourQueue.length) {
        guidedTourActive = false;
        updateAudioUI();
        showToast('Rehberli tur tamamlandı.');
        return;
      }
      const nextId = tourQueue.shift();
      if (nextId === 'overview') focusOverview({ fromTour: true });
      else focusProject(nextId, { fromTour: true });
      speakItem(nextId, () => {
        if (guidedTourActive) scheduleNextTourStop();
      });
    }, 1050);
  }

  function toggleGuidedTour() {
    if (guidedTourActive) {
      stopAudio(true);
      showToast('Rehberli tur durduruldu.');
      return;
    }
    const ids = TY100_PROJECTS.map((p) => p.id);
    if (!activeProjectId) {
      tourQueue = [...ids];
      guidedTourActive = true;
      updateAudioUI();
      showToast(`Rehberli tur başladı (${audioVoice === 'emel' ? 'Ekin' : 'Ahmet'} Doğal Ses)`);
      speakItem('overview', () => {
        if (guidedTourActive) scheduleNextTourStop();
      });
      return;
    }
    const startIdx = Math.max(0, ids.indexOf(activeProjectId));
    const ordered = [...ids.slice(startIdx), ...ids.slice(0, startIdx)];
    const firstId = ordered.shift();
    tourQueue = ordered;
    guidedTourActive = true;
    focusProject(firstId, { fromTour: true });
    updateAudioUI();
    showToast(`Rehberli tur başladı (${audioVoice === 'emel' ? 'Ekin' : 'Ahmet'} Doğal Ses)`);
    speakItem(firstId, () => {
      if (guidedTourActive) scheduleNextTourStop();
    });
  }

  function stepProject(delta) {
    const wasSpeaking = isSpeaking;
    const total = TY100_PROJECTS.length;
    const curIdx = activeProjectId ? TY100_PROJECTS.findIndex((p) => p.id === activeProjectId) : (delta > 0 ? -1 : 0);
    const nextIdx = (curIdx + delta + total) % total;
    const nextProj = TY100_PROJECTS[nextIdx];
    stopAudio(true);
    focusProject(nextProj.id);
    if (wasSpeaking) speakItem(nextProj.id);
  }

  function renderStoryCanvas() {
    if (!storyCanvasEl || !activeProjectId) return;
    const proj = PROJECT_BY_ID.get(activeProjectId);
    if (!proj) return;
    const ctx = storyCanvasEl.getContext('2d');
    if (!ctx) return;
    drawProjectArtwork(ctx, storyCanvasEl.width, storyCanvasEl.height, proj, {
      phase: simTime,
      stepIdx: activeStoryStep,
      state,
      isSpeaking: isSpeaking && speakingItemId === proj.id,
      compact: false
    });
  }

  function renderMinimap() {
    if (!minimapCanvas) return;
    const ctx = minimapCanvas.getContext('2d');
    if (!ctx) return;
    const W = minimapCanvas.width;
    const H = minimapCanvas.height;
    const mapWidth = W - 2 * MINIMAP_INSET;
    const mapHeight = H - 2 * MINIMAP_INSET;
    const toX = (wx) => (wx + HALL.halfWidth) / (2 * HALL.halfWidth) * mapWidth + MINIMAP_INSET;
    const toY = (wz) => (wz - HALL.minZ) / (HALL.maxZ - HALL.minZ) * mapHeight + MINIMAP_INSET;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0c1322';
    ctx.fillRect(0, 0, W, H);

    // Hall marble outline
    ctx.fillStyle = '#162035';
    ctx.strokeStyle = 'rgba(232,201,135,0.52)';
    ctx.lineWidth = 2;
    ctx.fillRect(MINIMAP_INSET, MINIMAP_INSET, mapWidth, mapHeight);
    ctx.strokeRect(MINIMAP_INSET, MINIMAP_INSET, mapWidth, mapHeight);

    // Rear ceremonial apse highlight
    ctx.fillStyle = 'rgba(232,201,135,0.34)';
    ctx.fillRect(W * 0.28, 12, W * 0.44, 6);

    // Crimson central runner
    ctx.fillStyle = 'rgba(136,24,40,0.68)';
    ctx.fillRect(toX(-HALL.runnerWidth / 2), 20, toX(HALL.runnerWidth / 2) - toX(-HALL.runnerWidth / 2), H - 40);

    // Central 100. Yıl rotunda medallion
    const rcx = toX(0);
    const rcy = toY(0);
    ctx.beginPath();
    ctx.arc(rcx, rcy, 30, 0, Math.PI * 2);
    ctx.fillStyle = activeProjectId === null ? 'rgba(232,201,135,0.28)' : 'rgba(232,201,135,0.12)';
    ctx.fill();
    ctx.strokeStyle = activeProjectId === null ? '#fbbf24' : 'rgba(232,201,135,0.55)';
    ctx.lineWidth = activeProjectId === null ? 2.4 : 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f7e5b7';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', rcx, rcy);

    // Main door and arrival point at the bottom of the map.
    ctx.fillStyle = '#e8c987';
    ctx.fillRect(W / 2 - 10, H - MINIMAP_INSET - 2, 20, 4);
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText('GİRİŞ', W / 2, H - 22);

    // Exhibit nodes.
    for (const slot of EXHIBIT_SLOTS) {
      const p = PROJECT_BY_ID.get(slot.id);
      if (!p) continue;
      const px = toX(slot.x);
      const py = toY(slot.z);
      const isAct = activeProjectId === p.id;
      const isSpk = isSpeaking && speakingItemId === p.id;
      const isVis = visitedProjects.has(p.id);
      const inCat = activeCategory === 'all' || p.category === activeCategory;
      ctx.globalAlpha = inCat || isAct ? 1 : 0.28;

      if (isSpk) {
        const pulse = (simTime * 1.4) % 1;
        ctx.beginPath();
        ctx.arc(px, py, 14 + pulse * 14, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56,189,248,${(1 - pulse) * 0.85})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      if (isVis || isAct) {
        ctx.beginPath();
        ctx.arc(px, py, 14.5, 0, Math.PI * 2);
        ctx.strokeStyle = isAct ? '#ffffff' : 'rgba(232,201,135,0.82)';
        ctx.lineWidth = isAct ? 2.4 : 1.5;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(px, py, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = p.accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.key, px, py + 0.5);
    }
    ctx.globalAlpha = 1;

    // Live camera position & view cone
    if (camera && controls) {
      const cx = toX(camera.position.x);
      const cy = toY(camera.position.z);
      const tx = toX(controls.target.x);
      const ty = toY(controls.target.z);
      const ang = Math.atan2(ty - cy, tx - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 28, -0.42, 0.42);
      ctx.closePath();
      ctx.fillStyle = 'rgba(248,250,252,0.18)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  function getSimByCodeMap() {
    const all = typeof getSims === 'function' ? (getSims() || []) : [];
    return new Map(all.map((s) => [s.code, s]));
  }

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function markVisited(id) {
    if (!id || !PROJECT_BY_ID.has(id) || visitedProjects.has(id)) return;
    visitedProjects.add(id);
    onVisitProject?.(id, [...visitedProjects]);
    syncVisitedCounter();
    drawHeroWall();
  }

  function syncVisitedCounter() {
    const badge = overlayEl?.querySelector('#ty100VisitedBadge');
    if (badge) {
      badge.textContent = `Keşif ${visitedProjects.size}/${TY100_PROJECTS.length}`;
      badge.classList.toggle('complete', visitedProjects.size >= TY100_PROJECTS.length);
    }
    for (const [id, pin] of projectPins) {
      pin.classList.toggle('visited', visitedProjects.has(id));
    }
  }

  function drawHeroWall() {
    if (!bannerCtx || !bannerCanvas || !bannerTex) return;
    const ctx = bannerCtx;
    const W = bannerCanvas.width;
    const H = bannerCanvas.height;

    ctx.save();
    const bg = ctx.createLinearGradient(0, 0, W, 0);
    bg.addColorStop(0, '#221418');
    bg.addColorStop(0.5, '#33151d');
    bg.addColorStop(1, '#221418');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(234,204,138,0.84)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = 'rgba(234,204,138,0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    ctx.fillStyle = '#e30a17';
    ctx.fillRect(48, 38, 12, H - 76);
    ctx.fillStyle = '#e8c987';
    ctx.fillRect(66, 38, 3, H - 76);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fcf8f0';
    ctx.font = '700 54px Georgia, "Times New Roman", serif';
    ctx.fillText('TÜRKİYE YÜZYILI TEKNOLOJİ MERKEZİ', 96, 98, W - 460);

    ctx.fillStyle = '#f1dfba';
    ctx.font = 'italic 500 32px Georgia, "Times New Roman", serif';
    ctx.fillText('“Hayatta en hakiki mürşit ilimdir.”  —  Mustafa Kemal Atatürk', 96, 148, W - 460);

    const badgeW = 286;
    const badgeX = W - 48 - badgeW;
    const badgeY = (H - 76) * 0.5;
    ctx.fillStyle = 'rgba(232,201,135,0.14)';
    ctx.fillRect(badgeX, badgeY, badgeW, 76);
    ctx.strokeStyle = 'rgba(232,201,135,0.62)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(badgeX, badgeY, badgeW, 76);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8e6ba';
    ctx.font = '700 28px ui-monospace, monospace';
    ctx.fillText(`${visitedProjects.size} / ${TY100_PROJECTS.length} İNCELENDİ`, badgeX + badgeW * 0.5, badgeY + 39);

    ctx.restore();
    bannerTex.needsUpdate = true;
  }

  function flyTo(posArr, targetArr, dur = 0.72) {
    if (!camera || !controls) return;
    if (dur <= 0 || prefersReducedMotion()) {
      camTween.active = false;
      camera.position.set(...posArr);
      controls.target.set(...targetArr);
      updateHallCamera();
      return;
    }
    if (!camTween.startPos) camTween.startPos = new THREE.Vector3();
    if (!camTween.endPos) camTween.endPos = new THREE.Vector3();
    if (!camTween.startTarget) camTween.startTarget = new THREE.Vector3();
    if (!camTween.endTarget) camTween.endTarget = new THREE.Vector3();
    camTween.startPos.copy(camera.position);
    camTween.endPos.set(posArr[0], posArr[1], posArr[2]);
    camTween.startTarget.copy(controls.target);
    camTween.endTarget.set(targetArr[0], targetArr[1], targetArr[2]);
    camTween.t = 0;
    camTween.dur = dur;
    camTween.active = true;
  }

  function syncFocusSpot() {
    if (!focusSpot) return;
    const slot = slotPosMap.get(hoveredProjectId || activeProjectId);
    if (!slot) {
      focusSpot.position.set(0, 6.2, 1.2);
      focusSpot.target.position.set(0, 0.2, 0);
      focusSpot.intensity = 2.4;
    } else {
      focusSpot.position.set(slot.x * 0.56, 5.95, slot.z + (slot.z > 1 ? 0.5 : (slot.z < -1 ? -0.5 : 0.35)));
      focusSpot.target.position.set(slot.x, 1.55, slot.z);
      focusSpot.intensity = 4.6;
    }
    focusSpot.target.updateMatrixWorld?.();
  }

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('section');
    overlayEl.id = 'ty100PavilionOverlay';
    overlayEl.className = 'ty3d-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'Türkiye Yüzyılı Teknoloji Merkezi');

    overlayEl.innerHTML = `
      <canvas class="ty3d-canvas" aria-label="Türkiye Yüzyılı Teknoloji Merkezi sahnesi"></canvas>
      <div class="ty3d-pins" aria-hidden="false"></div>

      <header class="ty3d-topbar">
        <div class="ty3d-brand">
          <span class="ty3d-crest" aria-hidden="true">100</span>
          <div class="ty3d-brand-text">
            <strong>Türkiye Yüzyılı Teknoloji Merkezi</strong>
            <span>Millî Teknoloji & Fizik Sergisi</span>
          </div>
        </div>
        <nav class="ty3d-nav" role="tablist" aria-label="Sergi projeleri">
          <button type="button" class="ty3d-tab" data-ty-project="overview" role="tab" aria-selected="false">Giriş</button>
          ${TY100_PROJECTS.map((p) => `
            <button type="button" class="ty3d-tab" data-ty-project="${p.id}" data-ty-cat="${p.category}" role="tab" aria-selected="false" style="--st-accent:${p.accent}" title="${escapeHtml(p.title)} (${p.key})">${escapeHtml(p.short)}</button>
          `).join('')}
        </nav>
        <div class="ty3d-cat-bar" role="group" aria-label="Proje kategori filtresi">
          ${TY100_CATEGORIES.map((c) => `
            <button type="button" class="ty3d-cat-btn${c.id === 'all' ? ' active' : ''}" data-ty-filter="${c.id}">${escapeHtml(c.label)}</button>
          `).join('')}
        </div>
        <div class="ty3d-top-actions">
          <button type="button" class="ty3d-ctrl-btn ty3d-tour-btn" id="btnTyTour" title="Otomatik Sesli Rehberli Tur (T)">▶ Rehberli Tur</button>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyTopSpeak" title="Aktif sergiyi veya salonu sesli dinle (N)"><svg class="ty3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>Dinle</button>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyChallenges" aria-expanded="false" aria-controls="ty100ChallengePop" title="Mühendislik görevleri">Görev ${completedChallenges.size}/${TY100_CHALLENGES.length}</button>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyCompare" aria-expanded="false" aria-controls="ty100CompareModal" title="Projeleri yan yana kıyasla">Kıyasla</button>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyLighting" aria-pressed="false" title="Müze gündüz / akşam gala aydınlatması">Gala</button>
          <div class="ty3d-step-mini" aria-label="Sergiler arası geçiş">
            <button type="button" class="ty3d-icon-btn" id="btnTyPrev" title="Önceki Sergi (←)" aria-label="Önceki Sergi">◀</button>
            <span class="ty3d-counter" id="ty100Counter">1 / ${TY100_PROJECTS.length}</span>
            <button type="button" class="ty3d-icon-btn" id="btnTyNext" title="Sonraki Sergi (→)" aria-label="Sonraki Sergi">▶</button>
          </div>
          <span class="ty3d-badge" id="ty100VisitedBadge">Keşif 0/${TY100_PROJECTS.length}</span>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyTuaJump" title="Uzay projeleri için Türkiye Uzay Ajansı merkezine geç">Uzay Ajansı</button>
          <button type="button" class="ty3d-ctrl-btn" id="btnTyPause" aria-pressed="false" title="Maket hareketlerini duraklat / başlat (Boşluk)">Duraklat</button>
          <button type="button" class="ty3d-exit-btn" id="btnTyExit" title="Lise Kampüsüne Dön (Esc)">← Kampüse Dön</button>
        </div>
      </header>

      <div class="ty3d-challenge-pop" id="ty100ChallengePop" role="region" aria-label="Mühendislik Görevleri" hidden></div>
      <div class="ty3d-compare-modal" id="ty100CompareModal" role="dialog" aria-modal="true" aria-label="Fizik Karşılaştırma" hidden>
        <div class="ty3d-compare-dialog">
          <div class="ty3d-panel-head">
            <div>
              <span class="ty3d-eyebrow">Yan Yana Fizik Kıyaslayıcı</span>
              <h3>Türkiye Yüzyılı Sistemleri</h3>
            </div>
            <button type="button" class="ty3d-panel-close" id="btnTyCompareClose" aria-label="Karşılaştırmayı kapat">✕</button>
          </div>
          <div class="ty3d-compare-tabs" role="tablist">
            ${Object.values(TY100_COMPARISONS).map((g) => `<button type="button" class="ty3d-chip" data-cmp-tab="${g.id}">${escapeHtml(g.label)}</button>`).join('')}
          </div>
          <div class="ty3d-compare-body" id="ty100CompareBody"></div>
        </div>
      </div>

      <div class="ty3d-toast" id="ty100Toast" role="status" aria-live="polite"></div>

      <section class="ty3d-caption-bar" id="ty100CaptionBar" aria-label="Canlı sesli anlatım altyazısı" aria-hidden="true">
        <div class="ty3d-caption-head">
          <img class="ty3d-guide-avatar" id="ty100GuideAvatar" src="${escapeHtml(resolveTy100AssetUrl('assets/ekin_avatar.webp'))}?v=9.46.98" alt="Sesli rehber" decoding="async" />
          <div class="ty3d-eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
          <div class="ty3d-caption-meta">
            <strong id="ty100CaptionTitle">Türkiye Yüzyılı Teknoloji Merkezi</strong>
            <span class="ty3d-caption-tag" id="ty100CaptionStep">1/4 · Genel Bakış</span>
            <span class="ty3d-caption-tag" id="ty100CaptionVoice">Ekin (Doğal)</span>
          </div>
          <button type="button" class="ty3d-icon-btn" id="btnTyCapPrev" title="Önceki Sergi" aria-label="Önceki Sergi">◀</button>
          <button type="button" class="ty3d-icon-btn" id="btnTyCapStop" title="Anlatımı Durdur" aria-label="Anlatımı Durdur">⏸</button>
          <button type="button" class="ty3d-icon-btn" id="btnTyCapNext" title="Sonraki Sergi" aria-label="Sonraki Sergi">▶</button>
        </div>
        <p class="ty3d-caption-text" id="ty100CaptionText"></p>
        <div class="ty3d-caption-track" id="ty100CaptionTrack" title="Anlatım içinde atlamak için tıklayın">
          <div class="ty3d-caption-fill" id="ty100CaptionFill"></div>
        </div>
      </section>

      <div class="ty3d-minimap-wrap" title="Kat planında bir sergiyi veya ana girişi seç">
        <div class="ty3d-minimap-title">KAT PLANI</div>
        <canvas id="ty100Minimap" class="ty3d-minimap-canvas" width="248" height="296"></canvas>
      </div>

      <aside class="ty3d-panel" id="ty100ProjectPanel" aria-label="Proje görsel, sesli ve fizik paneli"></aside>
      <div class="ty3d-lightbox" id="ty100Lightbox" role="dialog" aria-modal="true" aria-labelledby="ty100LbTitle" aria-hidden="true" hidden>
        <div class="ty3d-lightbox-dialog">
          <img id="ty100LbImg" class="ty3d-lightbox-img" alt="" hidden />
          <div class="ty3d-lightbox-bar">
            <div>
              <strong id="ty100LbTitle"></strong>
              <a id="ty100LbCredit" target="_blank" rel="noopener noreferrer"></a>
            </div>
            <button type="button" id="btnTyLbClose" class="ty3d-panel-close" aria-label="Fotoğrafı kapat">✕</button>
          </div>
        </div>
      </div>
      <div class="ty3d-status" id="ty100StatusSr" role="status" aria-live="polite"></div>
      <div class="ty3d-hint">WASD / ↑↓: Yürü · Sürükle: Döndür · V: 360° İncele · 1–9, G, I / ←→: Projeler · N: Sesli Rehber · T: Tur · R: Salon · Esc: Çık</div>
    `;

    hostEl.appendChild(overlayEl);
    canvasEl = overlayEl.querySelector('.ty3d-canvas');
    panelEl = overlayEl.querySelector('#ty100ProjectPanel');
    lightboxEl = overlayEl.querySelector('#ty100Lightbox');
    statusEl = overlayEl.querySelector('#ty100StatusSr');
    lightboxEl?.addEventListener('click', (ev) => {
      if (ev.target === lightboxEl) closeLightbox();
    });
    lightboxEl?.querySelector('#btnTyLbClose')?.addEventListener('click', closeLightbox);
    pinsLayerEl = overlayEl.querySelector('.ty3d-pins');
    toastEl = overlayEl.querySelector('#ty100Toast');
    captionEl = overlayEl.querySelector('#ty100CaptionBar');
    minimapCanvas = overlayEl.querySelector('#ty100Minimap');
    challengePopEl = overlayEl.querySelector('#ty100ChallengePop');
    compareModalEl = overlayEl.querySelector('#ty100CompareModal');

    const avatarImg = overlayEl.querySelector('#ty100GuideAvatar');
    if (avatarImg) {
      avatarImg.addEventListener('error', () => { avatarImg.style.display = 'none'; });
    }

    projectPins.clear();
    for (const p of TY100_PROJECTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ty3d-pin';
      btn.dataset.projectId = p.id;
      btn.style.setProperty('--st-accent', p.accent);
      btn.innerHTML = `<span class="ty3d-pin-dot"></span><span>${escapeHtml(p.title)}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusProject(p.id);
      });
      pinsLayerEl.appendChild(btn);
      projectPins.set(p.id, btn);
    }

    overlayEl.querySelectorAll('[data-ty-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.tyProject;
        if (id === 'overview') focusOverview();
        else focusProject(id);
      });
    });
    overlayEl.querySelectorAll('[data-ty-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.tyFilter || 'all';
        syncCategoryFilterUI();
        renderMinimap();
      });
    });
    overlayEl.querySelector('#btnTyTour')?.addEventListener('click', toggleGuidedTour);
    overlayEl.querySelector('#btnTyTopSpeak')?.addEventListener('click', toggleSpeakCurrent);
    overlayEl.querySelector('#btnTyChallenges')?.addEventListener('click', () => toggleChallengesPopover());
    overlayEl.querySelector('#btnTyCompare')?.addEventListener('click', () => toggleCompareModal());
    overlayEl.querySelector('#btnTyCompareClose')?.addEventListener('click', () => toggleCompareModal(false));
    compareModalEl?.addEventListener('click', (ev) => {
      if (ev.target === compareModalEl) toggleCompareModal(false);
    });
    compareModalEl?.querySelectorAll('[data-cmp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        compareGroup = btn.dataset.cmpTab || 'enerji';
        renderCompareModal();
      });
    });
    overlayEl.querySelector('#btnTyLighting')?.addEventListener('click', () => {
      setLightingMode(lightingMode === 'gala' ? 'day' : 'gala');
    });
    overlayEl.querySelector('#btnTyPrev')?.addEventListener('click', () => stepProject(-1));
    overlayEl.querySelector('#btnTyNext')?.addEventListener('click', () => stepProject(1));
    overlayEl.querySelector('#btnTyCapPrev')?.addEventListener('click', () => stepProject(-1));
    overlayEl.querySelector('#btnTyCapStop')?.addEventListener('click', () => stopAudio(true));
    overlayEl.querySelector('#btnTyCapNext')?.addEventListener('click', () => stepProject(1));
    overlayEl.querySelector('#ty100CaptionTrack')?.addEventListener('click', (ev) => {
      const track = ev.currentTarget;
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(0.98, (ev.clientX - rect.left) / rect.width));
      const item = getNarrationItem(speakingItemId || activeProjectId || 'overview');
      const count = item?.storySteps?.length || 4;
      activeStoryStep = Math.min(count - 1, Math.floor(ratio * count));
      if (audioEl && audioMode === 'mp3' && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = ratio * audioEl.duration;
      }
      syncStoryStepUI(activeStoryStep);
      renderStoryCanvas();
    });
    minimapCanvas?.addEventListener('click', (ev) => {
      const rect = minimapCanvas.getBoundingClientRect();
      const px = (ev.clientX - rect.left) / Math.max(1, rect.width) * minimapCanvas.width;
      const py = (ev.clientY - rect.top) / Math.max(1, rect.height) * minimapCanvas.height;
      const nx = (px - MINIMAP_INSET) / (minimapCanvas.width - 2 * MINIMAP_INSET);
      const nz = (py - MINIMAP_INSET) / (minimapCanvas.height - 2 * MINIMAP_INSET);
      const wx = (nx * 2 - 1) * HALL.halfWidth;
      const wz = HALL.minZ + nz * (HALL.maxZ - HALL.minZ);
      let best = null;
      let bestD = 3.1;
      for (const slot of EXHIBIT_SLOTS) {
        const d = Math.hypot(wx - slot.x, wz - slot.z);
        if (d < bestD) { bestD = d; best = slot.id; }
      }
      if (best) {
        focusProject(best);
      } else if (Math.hypot(wx, wz) < 3.6 || (Math.abs(wx) < 2.2 && wz > HALL.maxZ - 3.0)) {
        focusOverview();
      }
    });
    overlayEl.querySelector('#btnTyTuaJump')?.addEventListener('click', () => {
      close(false);
      onOpenTua?.('missions');
    });
    overlayEl.querySelector('#btnTyPause')?.addEventListener('click', togglePaused);
    overlayEl.querySelector('#btnTyExit')?.addEventListener('click', () => close(true));
  }

  function togglePaused() {
    simPaused = !simPaused;
    const btn = overlayEl?.querySelector('#btnTyPause');
    if (btn) {
      btn.textContent = simPaused ? 'Devam Et' : 'Duraklat';
      btn.classList.toggle('active', simPaused);
      btn.setAttribute('aria-pressed', String(simPaused));
    }
    announce(simPaused ? 'Sergi animasyonları duraklatıldı.' : 'Sergi animasyonları devam ediyor.');
  }

  function syncCategoryFilterUI() {
    if (!overlayEl) return;
    overlayEl.querySelectorAll('[data-ty-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tyFilter === activeCategory);
    });
    overlayEl.querySelectorAll('[data-ty-project]').forEach((btn) => {
      const cat = btn.dataset.tyCat;
      if (!cat) return;
      btn.hidden = activeCategory !== 'all' && cat !== activeCategory;
    });
    for (const [id, pin] of projectPins) {
      const proj = PROJECT_BY_ID.get(id);
      const outOfCat = activeCategory !== 'all' && proj?.category !== activeCategory && id !== activeProjectId;
      pin.classList.toggle('is-dimmed', outOfCat || (Boolean(activeProjectId) && id !== activeProjectId));
    }
  }

  function setLightingMode(nextMode) {
    lightingMode = nextMode === 'gala' ? 'gala' : 'day';
    const isGala = lightingMode === 'gala';
    if (scene) {
      const bgHex = isGala ? 0x0b1220 : 0xeef2f6;
      const fogHex = isGala ? 0x121c2c : 0xe4eaf0;
      scene.background?.setHex?.(bgHex);
      if (scene.fog) scene.fog.color.setHex(fogHex);
    }
    if (renderer) renderer.toneMappingExposure = isGala ? 0.80 : 0.84;
    if (hallHemiLight) hallHemiLight.intensity = isGala ? 0.28 : 0.54;
    if (hallSkylight) hallSkylight.intensity = isGala ? 0.42 : 0.74;
    if (hallCoolBounce) hallCoolBounce.intensity = isGala ? 0.16 : 0.22;
    if (hallDomePool) hallDomePool.intensity = isGala ? 1.15 : 0.78;
    if (hallHonorFill) hallHonorFill.intensity = isGala ? 1.45 : 1.15;
    for (const pl of hallNaveLights) pl.intensity = isGala ? 0.30 : 0.68;
    if (focusSpot) focusSpot.intensity = isGala ? 4.6 : 1.55;
    if (hallCeilingLightMat) hallCeilingLightMat.color.setHex(isGala ? 0x5c7288 : 0xf4fbf9);
    if (hallAccentLightMat) hallAccentLightMat.color.setHex(isGala ? 0x38bdf8 : 0xbcf1f6);
    const btn = overlayEl?.querySelector('#btnTyLighting');
    if (btn) {
      btn.textContent = isGala ? 'Gündüz' : 'Gala';
      btn.classList.toggle('active', isGala);
      btn.setAttribute('aria-pressed', String(isGala));
    }
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
    announce(isGala ? 'Akşam galası aydınlatması açıldı.' : 'Müze gündüz aydınlatması açıldı.');
  }

  function syncChallengesUI() {
    const btn = overlayEl?.querySelector('#btnTyChallenges');
    const done = completedChallenges.size;
    const total = TY100_CHALLENGES.length;
    if (btn) {
      btn.textContent = `Görev ${done}/${total}`;
      btn.classList.toggle('active', challengesOpen || done === total);
      btn.setAttribute('aria-expanded', String(challengesOpen));
    }
    if (!challengePopEl) return;
    challengePopEl.hidden = !challengesOpen;
    if (!challengesOpen) return;
    const pct = Math.round((done / Math.max(1, total)) * 100);
    challengePopEl.innerHTML = `
      <div class="ty3d-quest-head">
        <strong>Mühendislik Görevleri (${done}/${total})</strong>
        <button type="button" class="ty3d-panel-close" id="btnTyChClose" aria-label="Görevleri kapat">✕</button>
      </div>
      <div class="ty3d-challenge-bar"><span style="width:${pct}%"></span></div>
      <div class="ty3d-challenge-list">
        ${TY100_CHALLENGES.map((ch) => {
          const ok = completedChallenges.has(ch.id);
          return `<button type="button" class="ty3d-challenge-item${ok ? ' done' : ''}" data-ch-proj="${ch.projectId}">
            <span class="ty3d-ch-mark">${ok ? '✓' : '○'}</span>
            <span><strong>${escapeHtml(ch.title)}</strong><small>${escapeHtml(ch.hint)}</small></span>
          </button>`;
        }).join('')}
      </div>
    `;
    challengePopEl.querySelector('#btnTyChClose')?.addEventListener('click', () => toggleChallengesPopover(false));
    challengePopEl.querySelectorAll('[data-ch-proj]').forEach((el) => {
      el.addEventListener('click', () => {
        toggleChallengesPopover(false);
        focusProject(el.dataset.chProj);
      });
    });
  }

  function toggleChallengesPopover(force) {
    challengesOpen = typeof force === 'boolean' ? force : !challengesOpen;
    if (challengesOpen && compareOpen) toggleCompareModal(false);
    syncChallengesUI();
  }

  function checkChallenges() {
    const met = evaluateTy100Challenges(state, tyCalcs);
    let newly = 0;
    for (const id of met) {
      if (completedChallenges.has(id)) continue;
      completedChallenges.add(id);
      newly += 1;
      const ch = TY100_CHALLENGES.find((x) => x.id === id);
      if (ch) {
        ty100GameEnhancer?.foley?.milestone?.();
        showToast(`✓ Görev tamamlandı: ${ch.title} (${completedChallenges.size}/${TY100_CHALLENGES.length})`);
      }
    }
    if (newly > 0) {
      challengesStorage.write([...completedChallenges]);
      syncChallengesUI();
    }
  }

  function renderCompareModal() {
    if (!compareModalEl) return;
    compareModalEl.querySelectorAll('[data-cmp-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cmpTab === compareGroup);
    });
    const body = compareModalEl.querySelector('#ty100CompareBody');
    if (!body) return;
    body.innerHTML = buildComparisonHtml(compareGroup, state, tyCalcs, escapeHtml);
    body.querySelectorAll('[data-compare-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        toggleCompareModal(false);
        focusProject(b.dataset.compareJump);
      });
    });
  }

  function toggleCompareModal(force) {
    compareOpen = typeof force === 'boolean' ? force : !compareOpen;
    if (compareOpen && challengesOpen) toggleChallengesPopover(false);
    const btn = overlayEl?.querySelector('#btnTyCompare');
    if (btn) {
      btn.classList.toggle('active', compareOpen);
      btn.setAttribute('aria-expanded', String(compareOpen));
    }
    if (!compareModalEl) return;
    compareModalEl.hidden = !compareOpen;
    if (compareOpen) renderCompareModal();
  }

  function syncInspectBtn() {
    const btn = panelEl?.querySelector('#btnTyInspect');
    if (!btn) return;
    btn.classList.toggle('active', inspectSpin);
    btn.setAttribute('aria-pressed', String(inspectSpin));
    btn.textContent = inspectSpin ? '360° Durdur' : '360° İncele';
  }

  function refreshLiveChart() {
    const wrap = panelEl?.querySelector('#ty100LiveChart');
    if (!wrap || !activeProjectId) return;
    wrap.innerHTML = buildProjectChartSvg(activeProjectId, state, tyCalcs);
  }

  function syncTabs() {
    if (!overlayEl) return;
    overlayEl.querySelectorAll('[data-ty-project]').forEach((btn) => {
      const target = btn.dataset.tyProject;
      const act = (activeProjectId === null && target === 'overview') || target === activeProjectId;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });
    for (const [id, pin] of projectPins) {
      const proj = PROJECT_BY_ID.get(id);
      const outOfCat = activeCategory !== 'all' && proj?.category !== activeCategory && id !== activeProjectId;
      pin.classList.toggle('active', id === activeProjectId);
      pin.classList.toggle('is-hovered', id === hoveredProjectId);
      pin.classList.toggle('is-dimmed', outOfCat || (Boolean(activeProjectId) && id !== activeProjectId));
    }
    syncFocusSpot();
  }

  function renderSimLinksHtml(codes) {
    const byCode = getSimByCodeMap();
    const list = (codes || []).map((c) => byCode.get(c)).filter(Boolean);
    if (!list.length) return '';
    return `
      <div class="ty3d-sim-links">
        <span class="ty3d-sec-label">Bağlı TYMM Deneyleri</span>
        <div class="ty3d-sim-grid">
          ${list.map((sim) => {
            const lbl = typeof getCurriculumLabel === 'function' ? getCurriculumLabel(sim) : sim.code;
            return `
              <button type="button" class="ty3d-sim-btn" data-open-sim="${escapeHtml(sim.code)}">
                <span class="ty3d-sim-code">${escapeHtml(lbl)}</span>
                <span class="ty3d-sim-title">${escapeHtml(sim.title)} →</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function syncExhibitVisuals() {
    renderStoryCanvas();
    if (toggRig) {
      const intensity = 0.25 + (state.toggRegen / 40) * 0.85;
      toggRig.batteryMat.emissiveIntensity = intensity;
      toggRig.batteryMat.emissive.setHex(state.toggRegen >= 26 ? 0x10b981 : 0x0ea5e9);
    }
    if (kaanRig) {
      const m = computeKaanMetrics(state.kaanMach, state.kaanAlt);
      const scaleLen = 0.45 + ((state.kaanMach - 0.4) / 1.4) * 1.15;
      for (const fl of kaanRig.flames) {
        fl.scale.set(scaleLen, 1, 1);
        fl.position.x = -1.03 - scaleLen * 0.20;
      }
      kaanRig.flameMat.color.setHex(state.kaanMach >= 1.15 ? 0xf59e0b : 0x38bdf8);
      if (m.machAngleDeg !== null) {
        kaanRig.shockCone.visible = true;
        const rad = (m.machAngleDeg * Math.PI) / 180;
        const coneR = Math.max(0.45, Math.min(1.5, Math.tan(rad) * 1.45));
        kaanRig.shockCone.scale.set(coneR / 1.15, 1, coneR / 1.15);
      } else {
        kaanRig.shockCone.visible = false;
      }
    }
    if (kizilRig) {
      const rad = (state.kizilAoa * Math.PI) / 180;
      kizilRig.uav.rotation.z = rad * 0.85;
      kizilRig.canardPivot.rotation.z = -rad * 0.55;
      const thrustScale = 0.5 + ((state.kizilSpeed - 80) / 170) * 0.9;
      kizilRig.exhaust.scale.set(thrustScale, 1, 1);
      kizilRig.exhaust.position.x = -0.96 - thrustScale * 0.16;
    }
    if (anadoluRig) {
      const m = computeAnadoluMetrics(state.anadoluLoad, state.anadoluWater);
      anadoluRig.ship.userData.baseY = 0.145 - Math.max(-0.04, Math.min(0.08, m.draftDeltaCm * 0.00075));
      const tint = state.anadoluWater === 'fresh' ? 0x0e7490 : (state.anadoluWater === 'med' ? 0x0369a1 : 0x075985);
      anadoluRig.waterMat.color.setHex(tint);
    }
    if (akkuyuRig) {
      const bright = 0.35 + (state.akkuyuLoad / 100) * 0.65;
      akkuyuRig.domeRings.forEach((mat, idx) => {
        const active = idx < state.akkuyuUnits;
        mat.color.setHex(active ? 0x10b981 : 0x475569);
        mat.opacity = active ? bright : 0.28;
      });
    }
    if (canakkaleRig) {
      const loadT = (state.canakkaleLoad - 180) / 240;
      canakkaleRig.cableMat.color.setRGB(0.44 + loadT * 0.50, 0.49 - loadT * 0.15, 0.54 - loadT * 0.23, THREE.SRGBColorSpace);
    }
    if (turksatRig) {
      const tiltRad = (state.turksatTilt * Math.PI) / 180;
      turksatRig.wingL.rotation.x = tiltRad;
      turksatRig.wingR.rotation.x = tiltRad;
      const s = 0.65 + (state.turksatAlt / 36000) * 0.42;
      turksatRig.orbitRing.scale.set(s, s, s);
    }
    if (karapinarRig) {
      const tiltRad = (state.karapinarTilt * Math.PI) / 180;
      for (const piv of karapinarRig.panelPivots) piv.rotation.x = 0.28 + tiltRad * 0.65;
      karapinarRig.sunOrb.position.set(Math.sin(tiltRad) * 0.62, 1.04 - Math.sin(tiltRad) * 0.14, -0.15);
      const bright = 0.4 + (state.karapinarIrr / 1100) * 0.6;
      karapinarRig.ledMat.color.setRGB(0.96 * bright, 0.62 * bright, 0.06 * bright);
    }
    if (hurjetRig) {
      const m = computeHurjetMetrics(state.hurjetMach, state.hurjetAlt);
      const scaleLen = 0.5 + ((state.hurjetMach - 0.5) / 0.9) * 1.1;
      hurjetRig.flame.scale.set(scaleLen, 1, 1);
      hurjetRig.flame.position.x = -1.12 - scaleLen * 0.14;
      hurjetRig.flameMat.color.setHex(state.hurjetMach >= 1.0 ? 0xf59e0b : 0x38bdf8);
      if (m.machAngleDeg !== null) {
        hurjetRig.shockCone.visible = true;
        const rad = (m.machAngleDeg * Math.PI) / 180;
        const coneR = Math.max(0.4, Math.min(1.35, Math.tan(rad) * 1.15));
        hurjetRig.shockCone.scale.set(coneR, 1, coneR);
      } else {
        hurjetRig.shockCone.visible = false;
      }
    }
    if (gokbeyRig) {
      gokbeyRig.heli.position.y = 0.42 + (state.gokbeyPitch - 8) * 0.012;
    }
    physicsOverlays?.sync?.(state, tyCalcs);
    refreshLiveChart();
    checkChallenges();
  }

  function renderPanel() {
    if (!panelEl) return;
    if (!activeProjectId) {
      panelEl.classList.remove('open');
      panelEl.setAttribute('aria-hidden', 'true');
      return;
    }
    const proj = PROJECT_BY_ID.get(activeProjectId);
    if (!proj) return;
    panelEl.style.setProperty('--st-accent', proj.accent);

    const experiment = NEW_EXPERIMENTS[proj.id];
    let labHtml = '';
    if (experiment) {
      const value = state[proj.id] ?? experiment.initial;
      labHtml = `
        <label class="ty3d-field">
          <span>${experiment.label} <strong id="tyExtraValue">${fmtNum(value, Number.isInteger(value) ? 0 : 1)} ${experiment.unit}</strong></span>
          <input type="range" id="tyExtraInput" min="${experiment.min}" max="${experiment.max}" step="${experiment.step}" value="${value}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>${experiment.resultLabel}</span><strong id="tyExtraResult">${formatTy100ExperimentResult(experiment, value)}</strong></div>
        </div>
        <p class="ty3d-note">${experiment.note}</p>
      `;
    } else if (proj.id === 'togg') {
      const m = computeToggMetrics(state.toggSpeed, state.toggRegen, state.toggPack);
      labHtml = `
        <div class="ty3d-chips">
          ${BATTERY_PACKS.map((b) => `<button type="button" class="ty3d-chip${state.toggPack === b.id ? ' active' : ''}" data-togg-pack="${b.id}">${b.label}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Sürat <strong id="tyToggSpdVal">${state.toggSpeed} km/sa</strong></span>
          <input type="range" id="tyToggSpd" min="30" max="180" step="5" value="${state.toggSpeed}" />
        </label>
        <label class="ty3d-field">
          <span>Rejeneratif Geri Kazanım <strong id="tyToggRegVal">%${state.toggRegen}</strong></span>
          <input type="range" id="tyToggReg" min="10" max="38" step="2" value="${state.toggRegen}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Kinetik Enerji</span><strong id="tyToggEk">${fmtInt(m.ekKJ)} kJ</strong></div>
          <div class="ty3d-metric"><span>Bataryaya Dönen</span><strong id="tyToggRec">${fmtInt(m.recoveredKJ)} kJ</strong></div>
          <div class="ty3d-metric"><span>Seyir Gücü</span><strong id="tyToggPow">${fmtNum(m.cruiseKw, 1)} kW</strong></div>
          <div class="ty3d-metric"><span>Tahmini Menzil</span><strong id="tyToggRng">~${fmtInt(m.estRangeKm)} km</strong></div>
        </div>
      `;
    } else if (proj.id === 'kaan') {
      const m = computeKaanMetrics(state.kaanMach, state.kaanAlt);
      labHtml = `
        <label class="ty3d-field">
          <span>Mach Sayısı <strong id="tyKaanMachVal">Mach ${fmtNum(state.kaanMach, 2)}</strong></span>
          <input type="range" id="tyKaanMach" min="0.4" max="1.8" step="0.05" value="${state.kaanMach}" />
        </label>
        <label class="ty3d-field">
          <span>Uçuş İrtifası <strong id="tyKaanAltVal">${state.kaanAlt} km</strong></span>
          <input type="range" id="tyKaanAlt" min="0" max="15" step="1" value="${state.kaanAlt}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Hava Sürati</span><strong id="tyKaanSpd">${fmtInt(m.speedKmh)} km/sa</strong></div>
          <div class="ty3d-metric"><span>Ses Hızı</span><strong id="tyKaanSnd">${fmtInt(m.soundMs)} m/s</strong></div>
          <div class="ty3d-metric"><span>Dinamik Basınç</span><strong id="tyKaanQ">${fmtNum(m.dynPressKPa, 1)} kPa</strong></div>
          <div class="ty3d-metric"><span>Mach Konisi (α)</span><strong id="tyKaanAng">${m.machAngleDeg ? `${fmtNum(m.machAngleDeg, 1)}°` : 'Oluşmaz'}</strong></div>
        </div>
        <div class="ty3d-pill-note" id="tyKaanRegime">Akış rejimi: <strong>${m.regime}</strong></div>
      `;
    } else if (proj.id === 'kizilelma') {
      const m = computeKizilelmaMetrics(state.kizilAoa, state.kizilSpeed);
      labHtml = `
        <label class="ty3d-field">
          <span>Hücum Açısı (α) <strong id="tyKizAoaVal">${state.kizilAoa}°</strong></span>
          <input type="range" id="tyKizAoa" min="0" max="17" step="1" value="${state.kizilAoa}" />
        </label>
        <label class="ty3d-field">
          <span>Hava Sürati <strong id="tyKizSpdVal">${state.kizilSpeed} m/s</strong></span>
          <input type="range" id="tyKizSpd" min="80" max="250" step="5" value="${state.kizilSpeed}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Taşıma (FK)</span><strong id="tyKizLift">${fmtNum(m.liftKN, 1)} kN</strong></div>
          <div class="ty3d-metric"><span>Ref. Ağırlık (6 t)</span><strong>${fmtNum(m.weightKN, 1)} kN</strong></div>
          <div class="ty3d-metric"><span>Yük Faktörü (n)</span><strong id="tyKizG">${fmtNum(m.loadFactor, 2)} g</strong></div>
          <div class="ty3d-metric"><span>Taşıma Katsayısı</span><strong id="tyKizCl">${fmtNum(m.cl, 2)}</strong></div>
        </div>
        <div class="ty3d-pill-note${m.stallRisk ? ' warn' : ''}" id="tyKizState">${m.stallRisk ? 'Yüksek açı: akış ayrılması (stall) riski başlıyor.' : (m.loadFactor >= 1 ? 'Taşıma kuvveti referans ağırlığı karşılıyor.' : 'Tırmanma/düz uçuş için sürati veya açıyı artır.')}</div>
      `;
    } else if (proj.id === 'anadolu') {
      const m = computeAnadoluMetrics(state.anadoluLoad, state.anadoluWater);
      labHtml = `
        <div class="ty3d-chips">
          ${SEA_WATERS.map((w) => `<button type="button" class="ty3d-chip${state.anadoluWater === w.id ? ' active' : ''}" data-sea-water="${w.id}">${w.label}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Ek Görev Yükü <strong id="tyAnaLoadVal">+${fmtInt(state.anadoluLoad)} ton</strong></span>
          <input type="range" id="tyAnaLoad" min="0" max="4500" step="100" value="${state.anadoluLoad}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Toplam Kütle</span><strong id="tyAnaMass">${fmtInt(m.totalTons)} ton</strong></div>
          <div class="ty3d-metric"><span>Su Yoğunluğu</span><strong>${m.water.rho} kg/m³</strong></div>
          <div class="ty3d-metric"><span>Batan Hacim</span><strong id="tyAnaVol">${fmtInt(m.dispVolM3)} m³</strong></div>
          <div class="ty3d-metric"><span>Draft Değişimi</span><strong id="tyAnaDraft">${m.draftDeltaCm >= 0 ? '+' : ''}${fmtNum(m.draftDeltaCm, 1)} cm</strong></div>
        </div>
      `;
    } else if (proj.id === 'akkuyu') {
      const m = computeAkkuyuMetrics(state.akkuyuUnits, state.akkuyuLoad);
      labHtml = `
        <div class="ty3d-chips">
          ${[1, 2, 3, 4].map((u) => `<button type="button" class="ty3d-chip${state.akkuyuUnits === u ? ' active' : ''}" data-akk-units="${u}">${u} Ünite</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Güç Seviyesi <strong id="tyAkkLoadVal">%${state.akkuyuLoad}</strong></span>
          <input type="range" id="tyAkkLoad" min="50" max="100" step="2" value="${state.akkuyuLoad}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Elektrik Gücü</span><strong id="tyAkkElec">${fmtInt(m.powerMWe)} MWe</strong></div>
          <div class="ty3d-metric"><span>Isıl Güç (~%37,5)</span><strong id="tyAkkTh">${fmtInt(m.thermalMWt)} MWt</strong></div>
          <div class="ty3d-metric"><span>Yıllık Üretim</span><strong id="tyAkkTwh">${fmtNum(m.annualTWh, 1)} TWh</strong></div>
          <div class="ty3d-metric"><span>Eşdeğer Hane</span><strong id="tyAkkHome">~${fmtNum(m.estHomesM, 1)} M</strong></div>
        </div>
      `;
    } else if (proj.id === 'canakkale') {
      const m = computeCanakkaleMetrics(state.canakkaleLoad, state.canakkaleWind);
      labHtml = `
        <label class="ty3d-field">
          <span>Yayılı Tabliye Yükü (w) <strong id="tyCanLoadVal">${state.canakkaleLoad} kN/m</strong></span>
          <input type="range" id="tyCanLoad" min="180" max="420" step="10" value="${state.canakkaleLoad}" />
        </label>
        <label class="ty3d-field">
          <span>Boğaz Rüzgârı <strong id="tyCanWindVal">${state.canakkaleWind} m/s</strong></span>
          <input type="range" id="tyCanWind" min="0" max="55" step="1" value="${state.canakkaleWind}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Yatay Gerilme (H)</span><strong id="tyCanH">${fmtNum(m.horizMN, 0)} MN</strong></div>
          <div class="ty3d-metric"><span>Toplam Kablo (T)</span><strong id="tyCanT">${fmtNum(m.totalTensionMN, 0)} MN</strong></div>
          <div class="ty3d-metric"><span>Ana Kablo Başına</span><strong id="tyCanOne">${fmtNum(m.perCableMN, 0)} MN</strong></div>
          <div class="ty3d-metric"><span>Kule Tepe Açısı</span><strong>${fmtNum(m.angleDeg, 1)}°</strong></div>
        </div>
      `;
    } else if (proj.id === 'turksat6a') {
      const m = computeTurksatMetrics(state.turksatAlt, state.turksatTilt);
      labHtml = `
        <div class="ty3d-chips">
          ${[[680, 'LEO (680 km)'], [10000, 'MEO (10 bin)'], [35786, 'GEO (35.786)']].map(([h, lbl]) => `<button type="button" class="ty3d-chip${Math.abs(state.turksatAlt - h) < 400 ? ' active' : ''}" data-turksat-alt="${h}">${lbl}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Yörünge İrtifası (h) <strong id="tySatAltVal">${fmtInt(state.turksatAlt)} km</strong></span>
          <input type="range" id="tySatAlt" min="400" max="36000" step="100" value="${state.turksatAlt}" />
        </label>
        <label class="ty3d-field">
          <span>Güneş Kanadı Açısı (θ) <strong id="tySatTiltVal">${state.turksatTilt}°</strong></span>
          <input type="range" id="tySatTilt" min="0" max="60" step="2" value="${state.turksatTilt}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Yörünge Sürati</span><strong id="tySatVel">${fmtNum(m.velKms, 2)} km/s</strong></div>
          <div class="ty3d-metric"><span>Dolanma Periyodu</span><strong id="tySatPer">${fmtNum(m.periodHours, 1)} sa</strong></div>
          <div class="ty3d-metric"><span>Kütleçekim (g_h)</span><strong id="tySatG">${fmtNum(m.gravMs2, 2)} m/s²</strong></div>
          <div class="ty3d-metric"><span>Kanat Gücü</span><strong id="tySatPow">${fmtNum(m.solarPowerKw, 1)} kW</strong></div>
        </div>
      `;
    } else if (proj.id === 'karapinar') {
      const m = computeKarapinarMetrics(state.karapinarIrr, state.karapinarTilt, state.karapinarEff);
      labHtml = `
        <div class="ty3d-chips">
          ${[18, 21, 24].map((ef) => `<button type="button" class="ty3d-chip${state.karapinarEff === ef ? ' active' : ''}" data-kar-eff="${ef}">%${ef} Verim</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Güneş Işınımı (I) <strong id="tyKarIrrVal">${state.karapinarIrr} W/m²</strong></span>
          <input type="range" id="tyKarIrr" min="200" max="1100" step="20" value="${state.karapinarIrr}" />
        </label>
        <label class="ty3d-field">
          <span>Geliş Açısı Farkı (θ) <strong id="tyKarTiltVal">${state.karapinarTilt}°</strong></span>
          <input type="range" id="tyKarTilt" min="0" max="65" step="1" value="${state.karapinarTilt}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Etkin Işınım</span><strong id="tyKarEffIrr">${fmtInt(m.effIrrWm2)} W/m²</strong></div>
          <div class="ty3d-metric"><span>Anlık Güç</span><strong id="tyKarPow">${fmtInt(m.powerMW)} MW</strong></div>
          <div class="ty3d-metric"><span>Günlük Üretim</span><strong id="tyKarDay">${fmtInt(m.dailyMWh)} MWh</strong></div>
          <div class="ty3d-metric"><span>Eşdeğer Hane</span><strong id="tyKarHome">~${fmtInt(m.estHomesK)} B</strong></div>
        </div>
      `;
    } else if (proj.id === 'hurjet') {
      const m = computeHurjetMetrics(state.hurjetMach, state.hurjetAlt);
      labHtml = `
        <div class="ty3d-chips">
          ${[[0.85, '0,85 M Ses Altı'], [1.0, '1,00 M Ses Duvarı'], [1.4, '1,40 M Süpersonik']].map(([mv, lbl]) => `<button type="button" class="ty3d-chip${Math.abs(state.hurjetMach - mv) < 0.03 ? ' active' : ''}" data-hur-mach="${mv}">${lbl}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Mach Sayısı (M) <strong id="tyHurMachVal">${fmtNum(state.hurjetMach, 2)} M</strong></span>
          <input type="range" id="tyHurMach" min="0.50" max="1.40" step="0.05" value="${state.hurjetMach}" />
        </label>
        <label class="ty3d-field">
          <span>Uçuş İrtifası <strong id="tyHurAltVal">${state.hurjetAlt} km</strong></span>
          <input type="range" id="tyHurAlt" min="0" max="14" step="1" value="${state.hurjetAlt}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Gerçek Sürat</span><strong id="tyHurVel">${fmtInt(m.trueSpeedKmh)} km/sa</strong></div>
          <div class="ty3d-metric"><span>Ses Hızı (c_s)</span><strong id="tyHurCs">${fmtInt(m.soundSpeedMs)} m/s</strong></div>
          <div class="ty3d-metric"><span>Dinamik Basınç</span><strong id="tyHurQ">${fmtNum(m.dynPressKpa, 1)} kPa</strong></div>
          <div class="ty3d-metric"><span>Mach Açısı (α)</span><strong id="tyHurAng">${m.machAngleDeg ? `${fmtNum(m.machAngleDeg, 1)}°` : 'Ses Altı'}</strong></div>
        </div>
      `;
    } else if (proj.id === 'gokbey') {
      const m = computeGokbeyMetrics(state.gokbeyRpm, state.gokbeyPitch);
      labHtml = `
        <div class="ty3d-chips">
          ${[[80, 'Rölanti (%80)'], [100, 'Askıda (%100)'], [105, 'Tam Güç (%105)']].map(([rv, lbl]) => `<button type="button" class="ty3d-chip${state.gokbeyRpm === rv ? ' active' : ''}" data-gok-rpm="${rv}">${lbl}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Rotor Devri <strong id="tyGokRpmVal">%${state.gokbeyRpm}</strong></span>
          <input type="range" id="tyGokRpm" min="75" max="105" step="1" value="${state.gokbeyRpm}" />
        </label>
        <label class="ty3d-field">
          <span>Pala Hücum Açısı (θ) <strong id="tyGokPitchVal">${state.gokbeyPitch}°</strong></span>
          <input type="range" id="tyGokPitch" min="2" max="14" step="1" value="${state.gokbeyPitch}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Kaldırma (F_L)</span><strong id="tyGokLift">${fmtNum(m.liftKn, 1)} kN</strong></div>
          <div class="ty3d-metric"><span>Ana Rotor Torku</span><strong id="tyGokTorq">${fmtNum(m.torqueKnm, 1)} kN·m</strong></div>
          <div class="ty3d-metric"><span>Kuyruk İtkisi</span><strong id="tyGokTail">${fmtNum(m.tailForceKn, 2)} kN</strong></div>
          <div class="ty3d-metric"><span>Pala Uç Hızı</span><strong id="tyGokTip">${fmtInt(m.tipSpeedMs)} m/s</strong></div>
        </div>
      `;
    } else if (proj.id === 'tcgistanbul') {
      const m = computeTcgIstanbulMetrics(state.tcgSpeed, state.tcgSea);
      labHtml = `
        <div class="ty3d-chips">
          ${[[14, 'Devriye (14 kn)'], [20, 'Seyir (20 kn)'], [29, 'Azami (29 kn)']].map(([sv, lbl]) => `<button type="button" class="ty3d-chip${state.tcgSpeed === sv ? ' active' : ''}" data-tcg-spd="${sv}">${lbl}</button>`).join('')}
        </div>
        <label class="ty3d-field">
          <span>Gemi Hızı <strong id="tyTcgSpdVal">${state.tcgSpeed} knot</strong></span>
          <input type="range" id="tyTcgSpd" min="6" max="30" step="1" value="${state.tcgSpeed}" />
        </label>
        <label class="ty3d-field">
          <span>Deniz Durumu (Beaufort) <strong id="tyTcgSeaVal">${state.tcgSea} (${fmtNum(m.waveHeightM, 1)} m)</strong></span>
          <input type="range" id="tyTcgSea" min="1" max="6" step="1" value="${state.tcgSea}" />
        </label>
        <div class="ty3d-metrics">
          <div class="ty3d-metric"><span>Tahrik Gücü (P ∝ v³)</span><strong id="tyTcgPow">${fmtNum(m.powerMw, 1)} MW</strong></div>
          <div class="ty3d-metric"><span>Sürat (m/s)</span><strong id="tyTcgMs">${fmtNum(m.speedMs, 1)} m/s</strong></div>
          <div class="ty3d-metric"><span>AESA Doppler (f_d)</span><strong id="tyTcgDop">${fmtInt(m.dopplerHz)} Hz</strong></div>
          <div class="ty3d-metric"><span>Dalga Yüksekliği</span><strong id="tyTcgWave">${fmtNum(m.waveHeightM, 1)} m</strong></div>
        </div>
      `;
    }

    const idx = TY100_PROJECTS.findIndex((x) => x.id === proj.id);
    const prevProj = TY100_PROJECTS[(idx - 1 + TY100_PROJECTS.length) % TY100_PROJECTS.length];
    const nextProj = TY100_PROJECTS[(idx + 1) % TY100_PROJECTS.length];

    const steps = proj.storySteps || [];
    const curStep = steps[Math.min(activeStoryStep, Math.max(0, steps.length - 1))] || { label: proj.short, caption: proj.summary };
    const photoMeta = getTy100PhotoMeta(proj.id);
    const photoUrl = photoMeta ? resolveTy100AssetUrl(photoMeta.src) : '';
    const showPhoto = Boolean(photoUrl && panelMediaMode === 'photo');
    const photoCreditText = photoMeta ? `${photoMeta.credit} · ${photoMeta.license}` : '';
    const speakingThis = Boolean(isSpeaking && speakingItemId === proj.id);

    panelEl.innerHTML = `
      <div class="ty3d-panel-head">
        <div>
          <span class="ty3d-eyebrow">${escapeHtml(proj.categoryLabel)} · ${escapeHtml(proj.location)}</span>
          <h2>${escapeHtml(proj.title)}</h2>
        </div>
        <button type="button" class="ty3d-panel-close" aria-label="Paneli kapat">✕</button>
      </div>
      <div class="ty3d-panel-body">
        <div class="ty3d-story-card" aria-label="${escapeHtml(proj.title)} görsel anlatımı">
          <div class="ty3d-media-stage">
            ${photoUrl ? `<img id="ty100StoryPhoto" class="ty3d-story-photo${showPhoto ? '' : ' ty3d-media-hidden'}${speakingThis ? ' speaking' : ''}" src="${escapeHtml(photoUrl)}" alt="${escapeHtml(photoMeta.caption || proj.title)}" data-story-step="${activeStoryStep}" style="object-position: ${escapeHtml(photoMeta.cssPos || '50% 50%')};" decoding="async" />` : ''}
            <canvas id="ty100StoryCanvas" class="ty3d-story-canvas${showPhoto ? ' ty3d-media-hidden' : ''}" width="640" height="400"></canvas>
            <div class="ty3d-media-scrim"></div>
            ${photoUrl ? `
              <div class="ty3d-media-toolbar">
                <div class="ty3d-mode-switch" role="group" aria-label="Görsel görünüm modu">
                  <button type="button" class="ty3d-mode-btn${showPhoto ? ' active' : ''}" data-media-mode="photo" aria-pressed="${showPhoto}">Gerçek Fotoğraf</button>
                  <button type="button" class="ty3d-mode-btn${showPhoto ? '' : ' active'}" data-media-mode="diagram" aria-pressed="${!showPhoto}">Fizik Şeması</button>
                </div>
                <button type="button" id="btnTyExpandPhoto" class="ty3d-expand-btn${showPhoto ? '' : ' ty3d-media-hidden'}" title="Fotoğrafı tam ekran aç" aria-label="Fotoğrafı tam ekran aç">⤢</button>
              </div>
              ${photoCreditText ? (photoMeta?.source
                ? `<a id="ty100PhotoCredit" class="ty3d-photo-credit${showPhoto ? '' : ' ty3d-media-hidden'}" href="${escapeHtml(photoMeta.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(photoCreditText)}</a>`
                : `<span id="ty100PhotoCredit" class="ty3d-photo-credit${showPhoto ? '' : ' ty3d-media-hidden'}">${escapeHtml(photoCreditText)}</span>`) : ''}
            ` : ''}
          </div>
          <div class="ty3d-story-overlay">
            <p class="ty3d-story-caption" id="ty100StoryCaption"><strong>${escapeHtml(curStep.label)}:</strong> ${escapeHtml(curStep.caption)}</p>
            <div class="ty3d-story-steps" role="tablist" aria-label="Görsel anlatım adımları">
              ${steps.map((st, sIdx) => `
                <button type="button" class="ty3d-story-step${sIdx === activeStoryStep ? ' active' : ''}" data-story-step="${sIdx}" role="tab" aria-selected="${sIdx === activeStoryStep}">${escapeHtml(st.label)}</button>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="ty3d-audio-bar">
          <button type="button" id="btnTySpeak" class="ty3d-speak-btn${speakingThis ? ' playing' : ''}">${speakingThis ? '<svg class="ty3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>Rehberi Durdur' : '<svg class="ty3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>Rehberi Dinle'}</button>
          <button type="button" id="btnTyInspect" class="ty3d-audio-pill${inspectSpin ? ' active' : ''}" aria-pressed="${inspectSpin}" title="Maketi 360° döndürerek incele (V)">${inspectSpin ? '360° Durdur' : '360° İncele'}</button>
          <button type="button" id="btnTyVoice" class="ty3d-audio-pill" title="Doğal Türkçe Ses Değiştir">${audioVoice === 'emel' ? 'Ekin (Doğal)' : 'Ahmet (Doğal)'}</button>
          <button type="button" id="btnTyRate" class="ty3d-audio-pill" title="Okuma Hızı">${AUDIO_RATES[audioRateIdx]}×</button>
        </div>
        ${proj.quote ? `<blockquote class="ty3d-quote">“${escapeHtml(proj.quote)}”</blockquote>` : ''}
        <p class="ty3d-summary">${escapeHtml(proj.summary)}</p>
        ${proj.highlight ? `<div class="ty3d-highlight"><strong>Mühendislik Katkısı:</strong> ${escapeHtml(proj.highlight)}</div>` : ''}
        <div class="ty3d-lab-box">
          <span class="ty3d-sec-label">Canlı Fizik Hesaplayıcı</span>
          ${labHtml}
          <div id="ty100LiveChart">${buildProjectChartSvg(proj.id, state, tyCalcs)}</div>
        </div>
        <p class="ty3d-note"><strong>Fizik bağı:</strong> ${escapeHtml(proj.physics)}</p>
        ${proj.source ? `<p class="ty3d-note"><a href="${escapeHtml(proj.source)}" target="_blank" rel="noopener noreferrer">Resmî proje kaynağı</a></p>` : ''}
        ${renderSimLinksHtml(proj.simCodes)}
        <div class="ty3d-step-row">
          <button type="button" class="ty3d-ghost-btn" data-jump-proj="${prevProj.id}">← ${escapeHtml(prevProj.short)}</button>
          <button type="button" class="ty3d-ghost-btn" data-jump-proj="${nextProj.id}">${escapeHtml(nextProj.short)} →</button>
        </div>
      </div>
    `;

    storyPhotoEl = panelEl.querySelector('#ty100StoryPhoto');
    storyCanvasEl = panelEl.querySelector('#ty100StoryCanvas');
    if (storyPhotoEl) {
      storyPhotoEl.addEventListener('click', () => openLightbox(proj));
      storyPhotoEl.addEventListener('error', () => syncPanelMediaMode('diagram'));
    }
    panelEl.querySelector('#btnTyExpandPhoto')?.addEventListener('click', () => openLightbox(proj));
    panelEl.querySelectorAll('[data-media-mode]').forEach((btn) => {
      btn.addEventListener('click', () => syncPanelMediaMode(btn.dataset.mediaMode));
    });
    if (!showPhoto) renderStoryCanvas();
    if (experiment) {
      panelEl.querySelector('#tyExtraInput')?.addEventListener('input', (ev) => {
        const value = Number(ev.target.value);
        state[proj.id] = value;
        panelEl.querySelector('#tyExtraValue').textContent = `${fmtNum(value, Number.isInteger(value) ? 0 : 1)} ${experiment.unit}`;
        panelEl.querySelector('#tyExtraResult').textContent = formatTy100ExperimentResult(experiment, value);
        renderStoryCanvas();
        syncExhibitVisuals();
      });
    }

    panelEl.querySelector('.ty3d-panel-close')?.addEventListener('click', () => focusOverview());
    panelEl.querySelector('#btnTySpeak')?.addEventListener('click', () => {
      if (isSpeaking && speakingItemId === proj.id) stopAudio(true);
      else speakItem(proj.id);
    });
    panelEl.querySelector('#btnTyInspect')?.addEventListener('click', () => {
      inspectSpin = !inspectSpin;
      syncInspectBtn();
      announce(inspectSpin ? '360 derece maket inceleme açıldı.' : '360 derece maket inceleme durduruldu.');
    });
    panelEl.querySelector('#btnTyVoice')?.addEventListener('click', cycleVoice);
    panelEl.querySelector('#btnTyRate')?.addEventListener('click', cycleRate);
    panelEl.querySelectorAll('[data-story-step]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextStep = Number(b.dataset.storyStep) || 0;
        selectStoryStep(nextStep, true);
      });
    });
    panelEl.querySelectorAll('[data-jump-proj]').forEach((b) => {
      b.addEventListener('click', () => focusProject(b.dataset.jumpProj));
    });
    const byCode = getSimByCodeMap();
    panelEl.querySelectorAll('[data-open-sim]').forEach((b) => {
      b.addEventListener('click', () => {
        const sim = byCode.get(b.dataset.openSim);
        if (!sim) return;
        close(false);
        onSelectSim?.(sim);
      });
    });

    bindPanelInputs();
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    updateAudioUI();
  }

  function bindPanelInputs() {
    if (!panelEl) return;
    panelEl.querySelectorAll('[data-togg-pack]').forEach((b) => {
      b.addEventListener('click', () => { state.toggPack = b.dataset.toggPack; renderPanel(); syncExhibitVisuals(); });
    });
    const updateTogg = () => {
      const m = computeToggMetrics(state.toggSpeed, state.toggRegen, state.toggPack);
      panelEl.querySelector('#tyToggSpdVal').textContent = `${state.toggSpeed} km/sa`;
      panelEl.querySelector('#tyToggRegVal').textContent = `%${state.toggRegen}`;
      panelEl.querySelector('#tyToggEk').textContent = `${fmtInt(m.ekKJ)} kJ`;
      panelEl.querySelector('#tyToggRec').textContent = `${fmtInt(m.recoveredKJ)} kJ`;
      panelEl.querySelector('#tyToggPow').textContent = `${fmtNum(m.cruiseKw, 1)} kW`;
      panelEl.querySelector('#tyToggRng').textContent = `~${fmtInt(m.estRangeKm)} km`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyToggSpd')?.addEventListener('input', (e) => { state.toggSpeed = Number(e.target.value); updateTogg(); });
    panelEl.querySelector('#tyToggReg')?.addEventListener('input', (e) => { state.toggRegen = Number(e.target.value); updateTogg(); });

    const updateKaan = () => {
      const m = computeKaanMetrics(state.kaanMach, state.kaanAlt);
      panelEl.querySelector('#tyKaanMachVal').textContent = `Mach ${fmtNum(state.kaanMach, 2)}`;
      panelEl.querySelector('#tyKaanAltVal').textContent = `${state.kaanAlt} km`;
      panelEl.querySelector('#tyKaanSpd').textContent = `${fmtInt(m.speedKmh)} km/sa`;
      panelEl.querySelector('#tyKaanSnd').textContent = `${fmtInt(m.soundMs)} m/s`;
      panelEl.querySelector('#tyKaanQ').textContent = `${fmtNum(m.dynPressKPa, 1)} kPa`;
      panelEl.querySelector('#tyKaanAng').textContent = m.machAngleDeg ? `${fmtNum(m.machAngleDeg, 1)}°` : 'Oluşmaz';
      panelEl.querySelector('#tyKaanRegime').innerHTML = `Akış rejimi: <strong>${m.regime}</strong>`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyKaanMach')?.addEventListener('input', (e) => { state.kaanMach = Number(e.target.value); updateKaan(); });
    panelEl.querySelector('#tyKaanAlt')?.addEventListener('input', (e) => { state.kaanAlt = Number(e.target.value); updateKaan(); });

    const updateKizil = () => {
      const m = computeKizilelmaMetrics(state.kizilAoa, state.kizilSpeed);
      panelEl.querySelector('#tyKizAoaVal').textContent = `${state.kizilAoa}°`;
      panelEl.querySelector('#tyKizSpdVal').textContent = `${state.kizilSpeed} m/s`;
      panelEl.querySelector('#tyKizLift').textContent = `${fmtNum(m.liftKN, 1)} kN`;
      panelEl.querySelector('#tyKizG').textContent = `${fmtNum(m.loadFactor, 2)} g`;
      panelEl.querySelector('#tyKizCl').textContent = fmtNum(m.cl, 2);
      const box = panelEl.querySelector('#tyKizState');
      box.classList.toggle('warn', m.stallRisk);
      box.textContent = m.stallRisk
        ? 'Yüksek açı: akış ayrılması (stall) riski başlıyor.'
        : (m.loadFactor >= 1 ? 'Taşıma kuvveti referans ağırlığı karşılıyor.' : 'Tırmanma/düz uçuş için sürati veya açıyı artır.');
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyKizAoa')?.addEventListener('input', (e) => { state.kizilAoa = Number(e.target.value); updateKizil(); });
    panelEl.querySelector('#tyKizSpd')?.addEventListener('input', (e) => { state.kizilSpeed = Number(e.target.value); updateKizil(); });

    panelEl.querySelectorAll('[data-sea-water]').forEach((b) => {
      b.addEventListener('click', () => { state.anadoluWater = b.dataset.seaWater; renderPanel(); syncExhibitVisuals(); });
    });
    panelEl.querySelector('#tyAnaLoad')?.addEventListener('input', (e) => {
      state.anadoluLoad = Number(e.target.value);
      const m = computeAnadoluMetrics(state.anadoluLoad, state.anadoluWater);
      panelEl.querySelector('#tyAnaLoadVal').textContent = `+${fmtInt(state.anadoluLoad)} ton`;
      panelEl.querySelector('#tyAnaMass').textContent = `${fmtInt(m.totalTons)} ton`;
      panelEl.querySelector('#tyAnaVol').textContent = `${fmtInt(m.dispVolM3)} m³`;
      panelEl.querySelector('#tyAnaDraft').textContent = `${m.draftDeltaCm >= 0 ? '+' : ''}${fmtNum(m.draftDeltaCm, 1)} cm`;
      syncExhibitVisuals();
    });

    panelEl.querySelectorAll('[data-akk-units]').forEach((b) => {
      b.addEventListener('click', () => { state.akkuyuUnits = Number(b.dataset.akkUnits); renderPanel(); syncExhibitVisuals(); });
    });
    panelEl.querySelector('#tyAkkLoad')?.addEventListener('input', (e) => {
      state.akkuyuLoad = Number(e.target.value);
      const m = computeAkkuyuMetrics(state.akkuyuUnits, state.akkuyuLoad);
      panelEl.querySelector('#tyAkkLoadVal').textContent = `%${state.akkuyuLoad}`;
      panelEl.querySelector('#tyAkkElec').textContent = `${fmtInt(m.powerMWe)} MWe`;
      panelEl.querySelector('#tyAkkTh').textContent = `${fmtInt(m.thermalMWt)} MWt`;
      panelEl.querySelector('#tyAkkTwh').textContent = `${fmtNum(m.annualTWh, 1)} TWh`;
      panelEl.querySelector('#tyAkkHome').textContent = `~${fmtNum(m.estHomesM, 1)} M`;
      syncExhibitVisuals();
    });

    const updateCan = () => {
      const m = computeCanakkaleMetrics(state.canakkaleLoad, state.canakkaleWind);
      panelEl.querySelector('#tyCanLoadVal').textContent = `${state.canakkaleLoad} kN/m`;
      panelEl.querySelector('#tyCanWindVal').textContent = `${state.canakkaleWind} m/s`;
      panelEl.querySelector('#tyCanH').textContent = `${fmtNum(m.horizMN, 0)} MN`;
      panelEl.querySelector('#tyCanT').textContent = `${fmtNum(m.totalTensionMN, 0)} MN`;
      panelEl.querySelector('#tyCanOne').textContent = `${fmtNum(m.perCableMN, 0)} MN`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyCanLoad')?.addEventListener('input', (e) => { state.canakkaleLoad = Number(e.target.value); updateCan(); });
    panelEl.querySelector('#tyCanWind')?.addEventListener('input', (e) => { state.canakkaleWind = Number(e.target.value); updateCan(); });

    panelEl.querySelectorAll('[data-turksat-alt]').forEach((b) => {
      b.addEventListener('click', () => { state.turksatAlt = Number(b.dataset.turksatAlt); renderPanel(); syncExhibitVisuals(); });
    });
    const updateSat = () => {
      const m = computeTurksatMetrics(state.turksatAlt, state.turksatTilt);
      panelEl.querySelector('#tySatAltVal').textContent = `${fmtInt(state.turksatAlt)} km`;
      panelEl.querySelector('#tySatTiltVal').textContent = `${state.turksatTilt}°`;
      panelEl.querySelector('#tySatVel').textContent = `${fmtNum(m.velKms, 2)} km/s`;
      panelEl.querySelector('#tySatPer').textContent = `${fmtNum(m.periodHours, 1)} sa`;
      panelEl.querySelector('#tySatG').textContent = `${fmtNum(m.gravMs2, 2)} m/s²`;
      panelEl.querySelector('#tySatPow').textContent = `${fmtNum(m.solarPowerKw, 1)} kW`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tySatAlt')?.addEventListener('input', (e) => { state.turksatAlt = Number(e.target.value); updateSat(); });
    panelEl.querySelector('#tySatTilt')?.addEventListener('input', (e) => { state.turksatTilt = Number(e.target.value); updateSat(); });

    panelEl.querySelectorAll('[data-kar-eff]').forEach((b) => {
      b.addEventListener('click', () => { state.karapinarEff = Number(b.dataset.karEff); renderPanel(); syncExhibitVisuals(); });
    });
    const updateKar = () => {
      const m = computeKarapinarMetrics(state.karapinarIrr, state.karapinarTilt, state.karapinarEff);
      panelEl.querySelector('#tyKarIrrVal').textContent = `${state.karapinarIrr} W/m²`;
      panelEl.querySelector('#tyKarTiltVal').textContent = `${state.karapinarTilt}°`;
      panelEl.querySelector('#tyKarEffIrr').textContent = `${fmtInt(m.effIrrWm2)} W/m²`;
      panelEl.querySelector('#tyKarPow').textContent = `${fmtInt(m.powerMW)} MW`;
      panelEl.querySelector('#tyKarDay').textContent = `${fmtInt(m.dailyMWh)} MWh`;
      panelEl.querySelector('#tyKarHome').textContent = `~${fmtInt(m.estHomesK)} B`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyKarIrr')?.addEventListener('input', (e) => { state.karapinarIrr = Number(e.target.value); updateKar(); });
    panelEl.querySelector('#tyKarTilt')?.addEventListener('input', (e) => { state.karapinarTilt = Number(e.target.value); updateKar(); });

    panelEl.querySelectorAll('[data-hur-mach]').forEach((b) => {
      b.addEventListener('click', () => { state.hurjetMach = Number(b.dataset.hurMach); renderPanel(); syncExhibitVisuals(); });
    });
    const updateHur = () => {
      const m = computeHurjetMetrics(state.hurjetMach, state.hurjetAlt);
      panelEl.querySelector('#tyHurMachVal').textContent = `${fmtNum(state.hurjetMach, 2)} M`;
      panelEl.querySelector('#tyHurAltVal').textContent = `${state.hurjetAlt} km`;
      panelEl.querySelector('#tyHurVel').textContent = `${fmtInt(m.trueSpeedKmh)} km/sa`;
      panelEl.querySelector('#tyHurCs').textContent = `${fmtInt(m.soundSpeedMs)} m/s`;
      panelEl.querySelector('#tyHurQ').textContent = `${fmtNum(m.dynPressKpa, 1)} kPa`;
      panelEl.querySelector('#tyHurAng').textContent = m.machAngleDeg ? `${fmtNum(m.machAngleDeg, 1)}°` : 'Ses Altı';
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyHurMach')?.addEventListener('input', (e) => { state.hurjetMach = Number(e.target.value); updateHur(); });
    panelEl.querySelector('#tyHurAlt')?.addEventListener('input', (e) => { state.hurjetAlt = Number(e.target.value); updateHur(); });

    panelEl.querySelectorAll('[data-gok-rpm]').forEach((b) => {
      b.addEventListener('click', () => { state.gokbeyRpm = Number(b.dataset.gokRpm); renderPanel(); syncExhibitVisuals(); });
    });
    const updateGok = () => {
      const m = computeGokbeyMetrics(state.gokbeyRpm, state.gokbeyPitch);
      panelEl.querySelector('#tyGokRpmVal').textContent = `%${state.gokbeyRpm}`;
      panelEl.querySelector('#tyGokPitchVal').textContent = `${state.gokbeyPitch}°`;
      panelEl.querySelector('#tyGokLift').textContent = `${fmtNum(m.liftKn, 1)} kN`;
      panelEl.querySelector('#tyGokTorq').textContent = `${fmtNum(m.torqueKnm, 1)} kN·m`;
      panelEl.querySelector('#tyGokTail').textContent = `${fmtNum(m.tailForceKn, 2)} kN`;
      panelEl.querySelector('#tyGokTip').textContent = `${fmtInt(m.tipSpeedMs)} m/s`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyGokRpm')?.addEventListener('input', (e) => { state.gokbeyRpm = Number(e.target.value); updateGok(); });
    panelEl.querySelector('#tyGokPitch')?.addEventListener('input', (e) => { state.gokbeyPitch = Number(e.target.value); updateGok(); });

    panelEl.querySelectorAll('[data-tcg-spd]').forEach((b) => {
      b.addEventListener('click', () => { state.tcgSpeed = Number(b.dataset.tcgSpd); renderPanel(); syncExhibitVisuals(); });
    });
    const updateTcg = () => {
      const m = computeTcgIstanbulMetrics(state.tcgSpeed, state.tcgSea);
      panelEl.querySelector('#tyTcgSpdVal').textContent = `${state.tcgSpeed} knot`;
      panelEl.querySelector('#tyTcgSeaVal').textContent = `${state.tcgSea} (${fmtNum(m.waveHeightM, 1)} m)`;
      panelEl.querySelector('#tyTcgPow').textContent = `${fmtNum(m.powerMw, 1)} MW`;
      panelEl.querySelector('#tyTcgMs').textContent = `${fmtNum(m.speedMs, 1)} m/s`;
      panelEl.querySelector('#tyTcgDop').textContent = `${fmtInt(m.dopplerHz)} Hz`;
      panelEl.querySelector('#tyTcgWave').textContent = `${fmtNum(m.waveHeightM, 1)} m`;
      syncExhibitVisuals();
    };
    panelEl.querySelector('#tyTcgSpd')?.addEventListener('input', (e) => { state.tcgSpeed = Number(e.target.value); updateTcg(); });
    panelEl.querySelector('#tyTcgSea')?.addEventListener('input', (e) => { state.tcgSea = Number(e.target.value); updateTcg(); });
  }

  function focusProject(id, { fromTour = false, instant = false } = {}) {
    const p = PROJECT_BY_ID.get(id);
    if (!p) return;
    if (!fromTour && (isSpeaking || guidedTourActive) && speakingItemId !== p.id) {
      stopAudio(true);
    }
    activeProjectId = p.id;
    activeStoryStep = 0;
    manualOrbitDuringSpeech = false;
    markVisited(p.id);
    syncTabs();
    renderPanel();
    updateAudioUI();
    renderMinimap();
    const slot = slotPosMap.get(id);
    const [targetX, targetY, targetZ] = p.camTarget;
    const [x, y, z] = p.camPos;
    flyTo([x + slot.x - targetX, y, z + slot.z - targetZ], [slot.x, targetY, slot.z], instant ? 0 : 0.72);
    announce(`${p.title} sergisi açıldı.`);
  }

  function focusOverview({ fromTour = false, instant = false } = {}) {
    inspectSpin = false;
    if (!fromTour && (isSpeaking || guidedTourActive) && speakingItemId !== 'overview') {
      stopAudio(true);
    }
    activeProjectId = null;
    activeStoryStep = 0;
    storyCanvasEl = null;
    storyPhotoEl = null;
    closeLightbox();
    manualOrbitDuringSpeech = false;
    syncTabs();
    renderPanel();
    updateAudioUI();
    renderMinimap();
    flyTo(ENTRY_CAM.pos, ENTRY_CAM.target, instant ? 0 : 0.72);
    announce('Türkiye Yüzyılı Teknoloji Merkezi ana girişine dönüldü.');
  }

  function tagPickable(obj, projectId) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.tyProjectId = projectId;
        pickMeshes.push(ch);
      }
    });
  }

  /** Curated warm-cool museum PMREM environment map matching 3B Bilim Müzesi reflections. */
  function buildEnvironment() {
    if (!THREE.PMREMGenerator || !renderer) return;
    let pmrem = null;
    let envScene = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      envScene = new THREE.Scene();
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(28, 15, 36),
        new THREE.MeshBasicMaterial({ color: 0x3a342f, side: THREE.BackSide })
      );
      const floorBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 34),
        new THREE.MeshBasicMaterial({ color: 0x766a5e })
      );
      floorBounce.rotation.x = -Math.PI / 2;
      floorBounce.position.y = -7.2;

      const skyStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.72, 0.68, 0.62) });
      for (const sz of [-8.5, 8.5]) {
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 10.5), skyStripMat);
        strip.rotation.x = Math.PI / 2;
        strip.position.set(0, 7.1, sz);
        envScene.add(strip);
      }
      const oculus = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 24),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.58, 0.62, 0.70) })
      );
      oculus.rotation.x = Math.PI / 2;
      oculus.position.set(0, 7.05, 0);

      const leftWash = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 2.8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.50, 0.46, 0.40) })
      );
      leftWash.rotation.y = Math.PI / 2;
      leftWash.position.set(-13.6, 1.8, 0);

      const rightWash = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 2.8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.44, 0.48, 0.54) })
      );
      rightWash.rotation.y = -Math.PI / 2;
      rightWash.position.set(13.6, 1.8, 0);

      envScene.add(shell, floorBounce, oculus, leftWash, rightWash);
      const nextRT = pmrem.fromScene(envScene, 0.04);
      envRT?.dispose?.();
      envRT = nextRT;
      scene.environment = envRT.texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.96;
    } catch (_) {
      if (THREE.RoomEnvironment && pmrem) {
        let fb = null;
        try {
          fb = new THREE.RoomEnvironment();
          const nextRT = pmrem.fromScene(fb, 0.04);
          envRT?.dispose?.();
          envRT = nextRT;
          scene.environment = envRT.texture;
          if ('environmentIntensity' in scene) scene.environmentIntensity = 0.86;
        } catch (__) {} finally {
          fb?.dispose?.();
        }
      }
    } finally {
      envScene?.traverse?.((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      pmrem?.dispose?.();
    }
  }

  function buildScene(hwAniso, isCompact, shadowRes) {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f6);
    scene.fog = new THREE.Fog(0xe4eaf0, 56, 98);
    buildEnvironment();

    // ── Bright natural-ivory daylight museum hierarchy matching 3B Bilim Müzesi ──
    hallHemiLight = new THREE.HemisphereLight(0xfbf6ed, 0x685c51, 0.54);
    scene.add(hallHemiLight);

    const skylight = new THREE.DirectionalLight(0xfcf6eb, 0.74);
    hallSkylight = skylight;
    skylight.position.set(5.0, 25, 16.0);
    skylight.target.position.set(0, 0, 13.0);
    skylight.castShadow = true;
    skylight.shadow.mapSize.set(shadowRes, shadowRes);
    const shadowHalfWidth = HALL.halfWidth + 4;
    Object.assign(skylight.shadow.camera, { near: 2, far: 62, left: -shadowHalfWidth, right: shadowHalfWidth, top: 31, bottom: -29 });
    skylight.shadow.bias = -0.00035;
    skylight.shadow.normalBias = 0.022;
    scene.add(skylight, skylight.target);

    const coolBounce = new THREE.DirectionalLight(0xd6e4f4, 0.22);
    hallCoolBounce = coolBounce;
    coolBounce.position.set(-10, 10.5, -11);
    scene.add(coolBounce);

    const domePool = new THREE.PointLight(0xe0f8ff, 0.78, 36, 1.28);
    hallDomePool = domePool;
    domePool.position.set(0, 6.7, hallZ(0));
    scene.add(domePool);

    const naveInten = isCompact ? 0.84 : 0.68;
    hallNaveLights.length = 0;
    for (const lz of [-5.8, 6.3, 12.6, 18.2, 24.6, 28.1]) {
      const pl = new THREE.PointLight(0xf8eedc, naveInten, 28, 1.30);
      pl.position.set(0, 6.35, hallZ(lz));
      hallNaveLights.push(pl);
      scene.add(pl);
    }

    focusSpot = null;
    if (!isCompact && THREE.SpotLight) {
      focusSpot = new THREE.SpotLight(0xfff5e4, 1.55, 15, Math.PI * 0.26, 0.80, 1.32);
      focusSpot.position.set(0, 6.2, 1.2);
      scene.add(focusSpot, focusSpot.target);
    }

    // ── Handcrafted procedural stone triplets & shared daylight gallery materials ──
    const marble = buildMarbleFloorTextures(THREE, hwAniso);
    marble.map.repeat.set(6.0, 9.1);
    marble.roughnessMap.repeat.set(6.0, 9.1);
    marble.bumpMap.repeat.set(6.0, 9.1);

    const trav = buildTravertineWallTextures(THREE, hwAniso);
    trav.map.repeat.set(5.4, 2.2);
    trav.roughnessMap.repeat.set(5.4, 2.2);
    trav.bumpMap.repeat.set(5.4, 2.2);

    const smoothStone = buildSmoothLimestoneTextures(THREE, hwAniso);
    const colMap = smoothStone.map;
    colMap.repeat.set(1.2, 2.8);
    const colRough = smoothStone.roughnessMap;
    colRough.repeat.set(1.2, 2.8);
    const colBump = smoothStone.bumpMap;
    colBump.repeat.set(1.2, 2.8);

    const walnut = buildWalnutWoodTextures(THREE, hwAniso);

    const brushed = buildBrushedMetalTextures(THREE, Math.min(4, hwAniso));
    const mosaic = buildRotundaMosaicTextures(THREE, hwAniso);
    const aoTex = buildContactAOTexture(THREE);
    const scallopTex = buildWallScallopTexture(THREE);
    const vistaWinTex = buildCoastalWindowTexture(THREE, false);

    const floorMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          map: marble.map,
          roughnessMap: marble.roughnessMap,
          bumpMap: marble.bumpMap,
          bumpScale: 0.006,
          color: 0xd7e1df,
          roughness: 0.78,
          metalness: 0.02,
          clearcoat: 0.44,
          clearcoatRoughness: 0.24,
          envMapIntensity: 0.60
        })
      : new THREE.MeshStandardMaterial({ map: marble.map, roughnessMap: marble.roughnessMap, color: 0xd7e1df, roughness: 0.66, metalness: 0.02 });

    const mosaicMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          map: mosaic.map,
          roughnessMap: mosaic.roughnessMap,
          bumpMap: mosaic.bumpMap,
          bumpScale: 0.006,
          color: 0xf6f1e8,
          roughness: 0.74,
          metalness: 0.04,
          clearcoat: 0.42,
          clearcoatRoughness: 0.24,
          envMapIntensity: 0.58
        })
      : new THREE.MeshStandardMaterial({ map: mosaic.map, color: 0xf6f1e8, roughness: 0.64, metalness: 0.04 });

    const darkMarbleMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          color: 0x2d2725,
          roughness: 0.52,
          metalness: 0.06,
          clearcoat: 0.36,
          clearcoatRoughness: 0.26,
          envMapIntensity: 0.52
        })
      : new THREE.MeshStandardMaterial({
          color: 0x2d2725,
          roughness: 0.50,
          metalness: 0.06,
          envMapIntensity: 0.48
        });

    const wallMat = new THREE.MeshStandardMaterial({
      map: trav.map,
      roughnessMap: trav.roughnessMap,
      bumpMap: trav.bumpMap,
      bumpScale: 0.009,
      color: 0xe4eeec,
      roughness: 0.90,
      metalness: 0.01,
      envMapIntensity: 0.34
    });
    const colStoneMat = new THREE.MeshStandardMaterial({
      map: colMap,
      roughnessMap: colRough,
      bumpMap: colBump,
      bumpScale: 0.007,
      color: 0xf4eee4,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.40
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      map: walnut.map,
      roughnessMap: walnut.roughnessMap,
      bumpMap: walnut.bumpMap,
      bumpScale: 0.012,
      color: 0xc6a88c,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.38
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd6b264,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.004,
      metalness: 0.84,
      roughness: 0.35,
      envMapIntensity: 0.84
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x52616a,
      roughness: 0.90,
      metalness: 0.02,
      envMapIntensity: 0.32
    });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4db });
    const vistaWinMat = new THREE.MeshBasicMaterial({ map: vistaWinTex, color: 0xf4f7fa });
    const scallopMat = new THREE.MeshBasicMaterial({
      map: scallopTex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const frameGlassMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          color: 0xf4f7fb,
          transparent: true,
          opacity: 0.04,
          roughness: 0.08,
          metalness: 0.0,
          clearcoat: 0.65,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.72,
          depthWrite: false
        })
      : null;
    const trackHousingMat = new THREE.MeshStandardMaterial({
      color: 0x232428,
      roughness: 0.40,
      metalness: 0.78,
      envMapIntensity: 0.95
    });

    // Progressively upgrade gallery surfaces with 1024×1024 CC0 Poly Haven PBR texture sets
    const pbrCheckDisposed = () => isDisposed;
    const applyNormal = (mat, tex, s) => {
      mat.normalMap = tex;
      if (THREE.Vector2) mat.normalScale = new THREE.Vector2(s, s);
      mat.bumpMap = null;
      mat.needsUpdate = true;
    };
    // Apply photographic material maps to the walnut seating and brushed brass details.
    loadOptionalAssetTexture(THREE, 'assets/ty100/pbr/walnut_diff.jpg', {
      srgb: true, repeatX: 1.8, repeatY: 1.0, maxAniso: hwAniso, registry: optionalLoadedTextures, isDisposed: pbrCheckDisposed,
      onLoaded: (tex) => {
        if (walnutMat.map && walnutMat.map !== tex) walnutMat.map.dispose?.();
        walnutMat.map = tex;
        walnutMat.color.setHex(0xc8ab90);
        walnutMat.envMapIntensity = 0.38;
        walnutMat.needsUpdate = true;
      }
    });
    loadOptionalAssetTexture(THREE, 'assets/ty100/pbr/walnut_nor.jpg', {
      srgb: false, repeatX: 1.8, repeatY: 1.0, maxAniso: hwAniso, registry: optionalLoadedTextures, isDisposed: pbrCheckDisposed,
      onLoaded: (tex) => {
        if (walnutMat.bumpMap && walnutMat.bumpMap !== tex) {
          walnutMat.bumpMap.dispose?.();
        }
        applyNormal(walnutMat, tex, 0.34);
      }
    });
    loadOptionalAssetTexture(THREE, 'assets/ty100/pbr/walnut_rough.jpg', {
      srgb: false, repeatX: 1.8, repeatY: 1.0, maxAniso: hwAniso, registry: optionalLoadedTextures, isDisposed: pbrCheckDisposed,
      onLoaded: (tex) => {
        if (walnutMat.roughnessMap && walnutMat.roughnessMap !== tex) walnutMat.roughnessMap.dispose?.();
        walnutMat.roughnessMap = tex;
        walnutMat.roughness = 0.78;
        walnutMat.needsUpdate = true;
      }
    });
    loadOptionalAssetTexture(THREE, 'assets/brushed_steel.jpg', {
      srgb: false, repeatX: 2.2, repeatY: 2.2, maxAniso: Math.min(6, hwAniso), registry: optionalLoadedTextures, isDisposed: pbrCheckDisposed,
      onLoaded: (tex) => {
        if (brassMat.roughnessMap && brassMat.roughnessMap !== tex) brassMat.roughnessMap.dispose?.();
        if (brassMat.bumpMap && brassMat.bumpMap !== tex) brassMat.bumpMap.dispose?.();
        brassMat.roughnessMap = tex;
        brassMat.bumpMap = tex;
        brassMat.bumpScale = 0.004;
        brassMat.metalness = 0.86;
        brassMat.roughness = 0.34;
        brassMat.envMapIntensity = 0.88;
        brassMat.needsUpdate = true;
      }
    });

    // Light terrazzo with a graphite circulation strip and flush guide lines.
    const hallWidth = HALL.halfWidth * 2;
    const shellCenterZ = (HALL.minZ + HALL.maxZ) / 2;
    const shellLength = HALL.maxZ - HALL.minZ + 0.8;
    const hallWallZ = HALL.maxZ + 0.2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth + 1.6, shellLength + 0.4), floorMat);
    floor.name = 'Modern sergi salonu zemini';
    for (const texture of [marble.map, marble.roughnessMap, marble.bumpMap]) {
      texture.repeat.set(hallWidth * 0.32, shellLength * 0.36);
    }
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = shellCenterZ;
    floor.receiveShadow = true;
    scene.add(floor);

    const routeMat = new THREE.MeshStandardMaterial({ color: 0x32434d, roughness: 0.82 });
    const pathRun = new THREE.Mesh(new THREE.PlaneGeometry(HALL.runnerWidth, shellLength - 1), routeMat);
    pathRun.rotation.x = -Math.PI / 2;
    pathRun.position.set(0, 0.012, shellCenterZ);
    pathRun.receiveShadow = true;
    scene.add(pathRun);
    const accentLight = new THREE.MeshBasicMaterial({ color: 0xbcf1f6 });
    hallAccentLightMat = accentLight;
    const ceilingLight = new THREE.MeshBasicMaterial({ color: 0xf4fbf9 });
    hallCeilingLightMat = ceilingLight;
    const modernPanel = new THREE.MeshStandardMaterial({ color: 0x354449, roughness: 0.78 });
    const powderWhite = new THREE.MeshStandardMaterial({ color: 0xdfe9e7, roughness: 0.71 });
    const aluminum = new THREE.MeshStandardMaterial({ color: 0x273943, roughness: 0.43, metalness: 0.38 });
    for (const side of [-1, 1]) {
      const guide = new THREE.Mesh(new THREE.PlaneGeometry(0.032, shellLength - 1.4), accentLight);
      guide.rotation.x = -Math.PI / 2;
      guide.position.set(side * (HALL.runnerWidth / 2 - 0.10), 0.015, shellCenterZ);
      scene.add(guide);
    }
    const wallBadgeFloor = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64), mosaicMat);
    wallBadgeFloor.rotation.x = -Math.PI / 2;
    wallBadgeFloor.position.set(0, 0.017, hallZ(0));
    scene.add(wallBadgeFloor);
    centerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.39, 2.42, 72),
      new THREE.MeshBasicMaterial({ color: 0x89e1e6, transparent: true, opacity: 0.48, depthWrite: false })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 0.019, hallZ(0));
    scene.add(centerRing);

    // Flat display panels, individually lit and aligned with the three-dimensional exhibits.
    const artW = 3.68;
    const artH = 2.40;
    const artGeo = new THREE.PlaneGeometry(artW, artH);
    const plaqueGeo = new THREE.PlaneGeometry(2.60, 0.42);
    const artFrameGeo = createSteppedFrameGeometry(THREE, artW + 0.015, artH + 0.015, 0.032, 0.044);
    for (const side of [-1, 1]) {
      const wx = side * HALL.halfWidth;
      const angle = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      const sideWall = exhibitBox(THREE, wallMat, [0.40, 7.12, shellLength], [wx, 3.55, shellCenterZ]);
      sideWall.receiveShadow = true;
      scene.add(
        sideWall,
        exhibitBox(THREE, modernPanel, [0.43, 0.21, shellLength], [wx - side * 0.032, 0.11, shellCenterZ]),
        exhibitBox(THREE, ceilingLight, [0.032, 0.029, shellLength - 0.8], [wx - side * 0.22, 6.37, shellCenterZ])
      );
      for (const slot of EXHIBIT_SLOTS.filter((item) => item.side === side)) {
        const project = PROJECT_BY_ID.get(slot.id);
        const bay = new THREE.Group();
        bay.position.set(wx - side * 0.205, 0, slot.z);
        bay.rotation.y = angle;
        const widthScale = slot.z === hallZ(-7.95) ? 0.84 : 1;
        bay.scale.x = widthScale;
        const photo = buildBlueprintMuralTexture(THREE, project, hwAniso, loadedPhotos.get(project.id) || null);
        muralRedrawers.set(project.id, photo.redraw);
        const artMat = new THREE.MeshStandardMaterial({
          map: photo.tex, roughness: 0.49, emissive: 0xffffff, emissiveMap: photo.tex, emissiveIntensity: 0.24
        });
        muralMats.set(project.id, artMat);
        const art = new THREE.Mesh(artGeo, artMat);
        art.name = `${project.title} sergi panosu`;
        art.position.set(0, 3.57, 0.112);
        const frame = new THREE.Mesh(artFrameGeo, aluminum);
        frame.position.copy(art.position);
        const plaque = new THREE.Mesh(plaqueGeo, new THREE.MeshStandardMaterial({
          map: buildGalleryWallPlaqueTexture(THREE, project, hwAniso), roughness: 0.60
        }));
        plaque.position.set(0, 1.94, 0.116);
        bay.add(
          exhibitBox(THREE, modernPanel, [4.16, 4.77, 0.095], [0, 3.36, 0.042]),
          exhibitBox(THREE, ceilingLight, [3.73, 0.045, 0.082], [0, 4.91, 0.151]),
          exhibitBox(THREE, aluminum, [2.68, 0.50, 0.035], [0, 1.94, 0.091]),
          art, frame, plaque
        );
        scene.add(bay);
        tagPickable(art, project.id);
        tagPickable(plaque, project.id);
      }
    }

    const endWallWidth = hallWidth + 0.65;
    scene.add(
      exhibitBox(THREE, wallMat, [endWallWidth, 7.31, 0.46], [0, 3.65, -9.86]),
      exhibitBox(THREE, modernPanel, [12.6, 6.2, 0.12], [0, 3.55, -9.53]),
      exhibitBox(THREE, ceilingLight, [10.4, 0.044, 0.09], [0, 6.51, -9.40])
    );

    // Honor wall with a centered portrait and freestanding flag
    const honorFill = new THREE.PointLight(0xfff4e0, 1.75, 16, 1.15);
    hallHonorFill = honorFill;
    honorFill.position.set(0, 5.55, -6.8);
    scene.add(honorFill);

    const honorCy = 4.25;
    const flagStand = new THREE.Group();
    flagStand.name = 'Türkiye bayrağı · Kaideli makam bayrağı';
    flagStand.position.set(-5.16, 0, -8.78);
    flagStand.rotation.y = 0.02;

    const standAo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 1.06),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.62, depthWrite: false })
    );
    standAo.rotation.x = -Math.PI / 2;
    standAo.position.y = 0.013;
    flagStand.add(standAo);

    const poleH = 3.22;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xc0a068, metalness: 0.80, roughness: 0.26, envMapIntensity: 0.91 });
    const baseProfile = [[0, 0], [0.156, 0], [0.172, 0.017], [0.172, 0.034], [0.148, 0.047], [0.135, 0.049], [0.126, 0.068], [0.097, 0.078], [0.087, 0.092], [0.051, 0.129], [0.037, 0.150], [0, 0.150]];
    const standBase = new THREE.Mesh(
      new THREE.LatheGeometry(baseProfile.map(([radius, y]) => new THREE.Vector2(radius, y)), 40),
      poleMat
    );
    standBase.name = 'Bayrak kaidesi';
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.163, 0.010, 40), darkMarbleMat);
    basePad.position.y = 0.008;
    const poleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, poleH - 0.13, 20), poleMat);
    poleShaft.name = 'Bayrak direği';
    poleShaft.position.y = (poleH + 0.13) / 2;
    poleShaft.castShadow = true;
    flagStand.add(basePad, standBase, poleShaft);

    const finialFoot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), brassMat);
    finialFoot.position.y = poleH;
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 10, 28, Math.PI * 1.42), brassMat);
    crescent.position.set(-0.012, poleH + 0.103, 0);
    crescent.rotation.z = Math.PI * 0.30;
    const starOutline = Array.from({ length: 10 }, (_, i) => {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 0.027 : 0.011;
      return [r * Math.cos(angle), r * Math.sin(angle)];
    });
    const star = flatProfile(THREE, starOutline, 0.013, brassMat);
    star.position.set(0.038, poleH + 0.103, 0.006);
    flagStand.add(finialFoot, crescent, star);

    // Cloth silhouette sampled from the supplied front view, with depth added for a folded satin surface.
    const profile = [
      [4, 62, 69], [16, 60, 70], [40, 55, 71], [74, 48, 75], [106, 42, 78],
      [140, 33, 82], [174, 26, 85], [208, 18, 89], [242, 11, 92], [276, 4, 96],
      [310, 7, 100], [344, 21, 103], [370, 34, 105], [391, 45, 91], [410, 55, 69], [415, 59, 66]
    ];
    const columns = 28;
    const flagGeo = new THREE.PlaneGeometry(1, 1, columns, profile.length - 1);
    const positions = flagGeo.attributes.position;
    const uv = flagGeo.attributes.uv;
    const clothTop = poleH - 0.18;
    for (const [row, [py, left, right]] of profile.entries()) {
      for (let col = 0; col <= columns; col++) {
        const t = col / columns;
        const px = left + (right - left) * t;
        const index = row * (columns + 1) + col;
        const fold = (right - left) * 0.0014 * Math.sin(Math.PI * t) * (0.84 + 0.16 * Math.sin(t * 3 * Math.PI));
        positions.setXYZ(index, (px - 66) * 0.0060, clothTop - (py - 4) * 0.00586, 0.023 + fold);
        uv.setXY(index, (px + 0.5) / 112, 1 - (py + 0.5) / 420);
      }
    }
    flagGeo.computeVertexNormals();
    const flagTex = buildTurkishFlagTextures(THREE, hwAniso);
    const fabricMat = new THREE.MeshStandardMaterial({
      map: flagTex.map,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: flagTex.map,
      emissiveIntensity: 0.16,
      roughnessMap: flagTex.roughnessMap,
      bumpMap: flagTex.bumpMap,
      bumpScale: 0.0011,
      roughness: 0.52,
      alphaTest: 0.30,
      side: THREE.DoubleSide
    });
    const cloth = new THREE.Mesh(flagGeo, fabricMat);
    cloth.name = 'Direğe bağlı Türk bayrağı kumaşı';
    cloth.castShadow = !isCompact;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.11, 18), new THREE.MeshStandardMaterial({ color: 0x8f1228, roughness: 0.67 }));
    sleeve.position.set(0, clothTop - 0.022, 0.008);
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 8, 20), brassMat);
    eyelet.rotation.x = Math.PI / 2;
    eyelet.position.y = clothTop + 0.032;
    flagStand.add(cloth, sleeve, eyelet);
    const flagStandRight = flagStand.clone(true);
    flagStandRight.name = 'Türkiye bayrağı · Kaideli makam bayrağı (sağ)';
    flagStandRight.position.set(5.16, 0, -8.78);
    flagStandRight.rotation.y = -0.02;
    scene.add(flagStand, flagStandRight);
    const flagScene = scene;
    loadOptionalAssetTexture(THREE, 'assets/ty100/photos/makam-bayragi-kumas.png', {
      clamp: true, maxAniso: hwAniso,
      isDisposed: () => isDisposed || scene !== flagScene,
      onLoaded: (tex) => {
        fabricMat.map.dispose();
        fabricMat.map = tex;
        fabricMat.emissiveMap = tex;
        fabricMat.needsUpdate = true;
      }
    });

    const portW = 2.68;
    const portH = 3.36;
    const portCx = 0;
    const ataturkBundle = buildAtaturkPortraitBundle(THREE, hwAniso, ataturkPhotoImg);
    ataturkPortraitRedraw = ataturkBundle.redraw;
    const portraitMat = new THREE.MeshStandardMaterial({
      map: ataturkBundle.tex,
      roughness: 0.30,
      metalness: 0.03,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: ataturkBundle.tex,
      emissiveIntensity: 0.48
    });
    const portraitMesh = new THREE.Mesh(new THREE.PlaneGeometry(portW, portH), portraitMat);
    portraitMesh.name = 'Atatürk portresi';
    portraitMesh.position.set(portCx, honorCy, -9.34);
    const portraitFrame = new THREE.Mesh(createSteppedFrameGeometry(THREE, portW, portH, 0.16, 0.13), brassMat);
    portraitFrame.position.set(portCx, honorCy, -9.32);
    scene.add(portraitMesh, portraitFrame);
    if (frameGlassMat) {
      const portraitGlass = new THREE.Mesh(new THREE.PlaneGeometry(portW - 0.02, portH - 0.02), frameGlassMat);
      portraitGlass.position.set(portCx, honorCy, -9.308);
      scene.add(portraitGlass);
    }
    for (const [lx, ly, wy] of [
      [portCx - 0.80, honorCy + portH * 0.5 + 0.20, honorCy],
      [portCx + 0.80, honorCy + portH * 0.5 + 0.20, honorCy]
    ]) {
      const lamp = createGooseneckLamp(THREE, brassMat, bulbMat);
      lamp.position.set(lx, ly, -9.30);
      scene.add(lamp);
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), scallopMat);
      sw.position.set(lx, wy, -9.38);
      scene.add(sw);
    }

    // Wide engraved ceremonial dedication frieze below the Turkish flag & Atatürk portrait
    bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 2048;
    bannerCanvas.height = 186;
    bannerCtx = bannerCanvas.getContext('2d');
    bannerTex = configureTexture(THREE, new THREE.CanvasTexture(bannerCanvas), { srgb: true, clamp: true, maxAniso: hwAniso });
    drawHeroWall();
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(6.45, 0.64),
      new THREE.MeshStandardMaterial({
        map: bannerTex,
        roughness: 0.36,
        metalness: 0.04,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: bannerTex,
        emissiveIntensity: 0.28
      })
    );
    banner.name = 'Onur duvarı yazısı';
    banner.position.set(0, 1.76, -9.36);
    const bannerFrame = new THREE.Mesh(createSteppedFrameGeometry(THREE, 6.45, 0.64, 0.035, 0.05), brassMat);
    bannerFrame.position.set(0, 1.76, -9.34);
    scene.add(banner, bannerFrame);

    // Glazed entrance and clear-span ceiling with continuous linear luminaires.
    scene.add(
      exhibitBox(THREE, wallMat, [endWallWidth, 7.30, 0.42], [0, 3.65, hallWallZ]),
      exhibitBox(THREE, aluminum, [5.66, 4.46, 0.16], [0, 2.34, hallWallZ - 0.25])
    );
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.36, 4.16), vistaWinMat);
    doorGlass.rotation.y = Math.PI;
    doorGlass.position.set(0, 2.34, hallWallZ - 0.35);
    scene.add(doorGlass, exhibitBox(THREE, aluminum, [0.11, 4.23, 0.052], [0, 2.34, hallWallZ - 0.40]));
    const lintel = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 0.88), new THREE.MeshBasicMaterial({
      map: buildEntranceLintelTexture(THREE, 'TÜRKİYE YÜZYILI', 'TEKNOLOJİ MERKEZİ', hwAniso)
    }));
    lintel.rotation.y = Math.PI;
    lintel.position.set(0, 5.16, hallWallZ - 0.36);
    scene.add(lintel);

    const ceiling = exhibitBox(THREE, ceilingMat, [hallWidth + 0.78, 0.29, shellLength], [0, HALL.ceilingY + 0.145, shellCenterZ]);
    ceiling.name = 'Modern sergi salonu tavanı';
    scene.add(ceiling);
    for (const x of [-9.38, -4.52, 4.52, 9.38]) {
      scene.add(
        exhibitBox(THREE, aluminum, [0.19, 0.088, shellLength - 1.15], [x, 6.99, shellCenterZ]),
        exhibitBox(THREE, ceilingLight, [0.092, 0.036, shellLength - 1.30], [x, 6.937, shellCenterZ])
      );
    }
    for (const z of [hallZ(-4.6), hallZ(4.8), hallZ(14.7), hallZ(25.9)]) {
      scene.add(
        exhibitBox(THREE, modernPanel, [4.75, 0.063, 0.13], [0, 6.87, z]),
        exhibitBox(THREE, accentLight, [4.54, 0.025, 0.063], [0, 6.823, z])
      );
    }
    dustMotes = null;

    // Benches flank the runner so the route from the main door stays clear.
    for (const [bx, bz] of [[-3.23, -5.35], [3.23, 10.5], [-3.23, 15.25], [3.34, 24.35]]) {
      const bench = createMuseumBench(THREE, walnutMat, aluminum);
      bench.position.set(bx, 0, hallZ(bz));
      bench.rotation.y = bx > 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(bench);
    }

    // Neoclassical limestone campana urn planters with Mediterranean olive/laurel foliage
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f6448, roughness: 0.84, envMapIntensity: 0.28 }),
      new THREE.MeshStandardMaterial({ color: 0x5f7454, roughness: 0.82, envMapIntensity: 0.30 }),
      new THREE.MeshStandardMaterial({ color: 0x3e513a, roughness: 0.86, envMapIntensity: 0.24 })
    ];
    const urnSpots = [
      [-9.40, -2.1], [9.40, -2.1],
      [-9.40,  6.3], [9.40,  6.3],
      [-9.40, 14.7], [9.40, 14.7],
      [-5.55, 28.6], [5.55, 28.6]
    ];
    urnSpots.forEach(([ux, uz], idx) => {
      const urn = createPlanterUrn(THREE, colStoneMat, darkMarbleMat, brassMat, aoTex, leafMats, idx + 1);
      urn.position.set(ux, 0, hallZ(uz));
      scene.add(urn);
    });

    mergeStaticSubtree(THREE, scene, {
      dynamicObjects: new Set([flagStand, flagStandRight, portraitMesh, portraitFrame, banner, bannerFrame, doorGlass].filter(Boolean)),
      minGroupSize: 2,
      chunkSize: 16
    });

    // Modular exhibition plinths and angled information stands
    const pedBaseGeo = new THREE.BoxGeometry(2.52, 0.17, 2.26);
    const pedDrumGeo = new THREE.BoxGeometry(2.66, 0.76, 2.42);
    const pedCapGeo = new THREE.BoxGeometry(2.92, 0.11, 2.72);
    const pedAccentGeo = new THREE.BoxGeometry(1.98, 0.026, 0.018);
    const lecFootGeo = new THREE.BoxGeometry(0.42, 0.044, 0.35);
    const lecStemGeo = new THREE.BoxGeometry(0.065, 0.72, 0.058);
    const exhibitBeamMat = createVolumetricBeamMaterial(THREE, 0xffeacc, isCompact ? 0.028 : 0.048, 0.78);
    const exhibitBeamGeo = new THREE.CylinderGeometry(0.48, 1.56, 5.4, 24, 1, true);

    const buildPedestal = (slot, modelGroup) => {
      const project = PROJECT_BY_ID.get(slot.id);
      const g = new THREE.Group();
      g.position.set(slot.x, 0, slot.z);
      g.rotation.y = slot.rotY;

      const ao = new THREE.Mesh(
        new THREE.PlaneGeometry(3.85, 3.85),
        new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.74, depthWrite: false })
      );
      ao.rotation.x = -Math.PI / 2;
      ao.position.y = 0.017;

      const subBase = new THREE.Mesh(pedBaseGeo, aluminum);
      subBase.position.y = 0.085;
      subBase.receiveShadow = true;
      const drum = new THREE.Mesh(pedDrumGeo, modernPanel);
      drum.position.y = 0.55;
      drum.castShadow = true;
      drum.receiveShadow = true;
      const cap = new THREE.Mesh(pedCapGeo, powderWhite);
      cap.position.y = 0.985;
      cap.receiveShadow = true;

      const beaconMat = new THREE.MeshBasicMaterial({ color: project.accentHex, transparent: true, opacity: 0.62, depthWrite: false });
      const beacon = new THREE.Mesh(pedAccentGeo, beaconMat);
      beacon.position.set(0, 0.82, 1.22);
      beacons.set(project.id, beaconMat);
      g.add(ao, subBase, drum, cap, beacon);

      // Angled information stand
      const lectern = new THREE.Group();
      lectern.position.set(0, 0, 1.78);
      const lFoot = new THREE.Mesh(lecFootGeo, aluminum);
      lFoot.position.y = 0.022;
      const lStem = new THREE.Mesh(lecStemGeo, aluminum);
      lStem.position.y = 0.39;
      const lHead = new THREE.Group();
      lHead.position.y = 0.77;
      lHead.rotation.x = -0.58;
      const lBack = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.39, 0.028), aluminum);
      lBack.position.z = -0.016;
      const plaqueBundle = makePlaqueTexture(THREE, project, hwAniso, loadedPhotos.get(project.id) || null);
      plaqueRedrawers.set(project.id, plaqueBundle.redraw);
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.306), new THREE.MeshBasicMaterial({ map: plaqueBundle.tex }));
      plaque.position.z = 0.008;
      lHead.add(lBack, plaque);
      lectern.add(lFoot, lStem, lHead);
      g.add(lectern);

      // Contact shadow grounds the model on the plinth.
      const isAirborne = project.category === 'havacilik' || project.category === 'uzay';
      const capAoSize = isAirborne ? 1.88 : 2.18;
      const capAo = new THREE.Mesh(
        new THREE.PlaneGeometry(capAoSize, capAoSize),
        new THREE.MeshBasicMaterial({
          map: aoTex,
          transparent: true,
          opacity: isAirborne ? 0.34 : 0.56,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1
        })
      );
      capAo.rotation.x = -Math.PI / 2;
      capAo.position.y = 1.0415;
      g.add(capAo);

      // Subtle overhead spotlight down-wash volumetric cone (unique material for speech highlight)
      const slotBeamMat = exhibitBeamMat.clone();
      const beam = new THREE.Mesh(exhibitBeamGeo, slotBeamMat);
      beam.position.y = 3.95;
      g.add(beam);
      exhibitBeamMats.set(project.id, slotBeamMat);

      // Ceiling track spotlight
      const fx = slot.x + slot.side * 1.22;
      const fy = 7.00;
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.06, 16), trackHousingMat);
      mount.position.set(fx, fy - 0.01, slot.z);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 10), trackHousingMat);
      stem.position.set(fx, fy - 0.30, slot.z);
      const spotHead = new THREE.Group();
      spotHead.position.set(fx, fy - 0.57, slot.z);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.082, 0.26, 20), trackHousingMat);
      can.rotation.x = Math.PI / 2;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.010, 8, 24), trackHousingMat);
      collar.position.z = 0.128;
      const sLens = new THREE.Mesh(new THREE.CircleGeometry(0.065, 18), bulbMat);
      sLens.position.z = 0.131;
      spotHead.add(can, collar, sLens);
      spotHead.lookAt(slot.x, 1.75, slot.z);
      scene.add(mount, stem, spotHead);

      polishModelMaterials(THREE, modelGroup);
      const stage = new THREE.Group();
      stage.position.y = 1.04;
      stage.add(modelGroup);
      g.add(stage);

      scene.add(g);
      anchors.set(project.id, new THREE.Vector3(slot.x, slot.anchorY, slot.z));
      tagPickable(subBase, project.id);
      tagPickable(drum, project.id);
      tagPickable(cap, project.id);
      tagPickable(lectern, project.id);
      tagPickable(stage, project.id);
      return stage;
    };

    const setRig = {
      togg: (rig) => { toggRig = rig; },
      kaan: (rig) => { kaanRig = rig; },
      kizilelma: (rig) => { kizilRig = rig; },
      anadolu: (rig) => { anadoluRig = rig; },
      akkuyu: (rig) => { akkuyuRig = rig; },
      canakkale: (rig) => { canakkaleRig = rig; },
      turksat6a: (rig) => { turksatRig = rig; },
      karapinar: (rig) => { karapinarRig = rig; },
      hurjet: (rig) => { hurjetRig = rig; },
      gokbey: (rig) => { gokbeyRig = rig; },
      tcgistanbul: (rig) => { tcgIstanbulRig = rig; }
    };
    const exhibitScene = scene;
    physicsOverlays?.dispose?.();
    physicsOverlays = createTy100PhysicsOverlays(THREE);
    EXHIBIT_SLOTS.forEach((slot) => {
      const { id } = slot;
      const fallback = TY100_MODEL_BUILDERS[id](THREE, brassMat, hwAniso);
      const stage = buildPedestal(slot, fallback.group);
      physicsOverlays.attach(id, stage);
      setRig[id]?.(fallback);
      if (id === 'togg') toggTurntable = stage;

      if (window.location.protocol === 'file:') return;
      const url = resolveTy100AssetUrl(`assets/ty100/models/${id}.glb`);
      // The animated materials and textures belong to this pavilion instance.
      void loadCityGLB(THREE, url, { cache: false }).then((model) => {
        if (isDisposed || scene !== exhibitScene || fallback.group.parent !== stage) {
          disposeTy100Model(model);
          return;
        }
        const oldPickables = new Set();
        fallback.group.traverse((part) => oldPickables.add(part));
        let rig;
        try {
          rig = bindTy100GLB(model, fallback);
        } catch (error) {
          disposeTy100Model(model);
          throw error;
        }
        for (let i = pickMeshes.length - 1; i >= 0; i--) {
          if (oldPickables.has(pickMeshes[i])) pickMeshes.splice(i, 1);
        }
        disposeTy100Model(fallback.group, brassMat);
        polishModelMaterials(THREE, rig.group);
        stage.add(rig.group);
        tagPickable(rig.group, id);
        setRig[id]?.(rig);
        syncExhibitVisuals();
        renderer.shadowMap.needsUpdate = true;
      }).catch((error) => console.warn(`Sergi GLB modeli yüklenemedi (${id})`, error));
    });

    syncExhibitVisuals();
    syncFocusSpot();
    exhibitBeamMat.dispose?.();

    // Progressively decode real high-resolution project photography for 3B murals, rear showcase & plaques
    if (typeof Image !== 'undefined') {
      for (const proj of TY100_PROJECTS) {
        const meta = getTy100PhotoMeta(proj.id);
        if (!meta) continue;
        const cached = loadedPhotos.get(proj.id);
        if (cached) {
          muralRedrawers.get(proj.id)?.(cached);
          plaqueRedrawers.get(proj.id)?.(cached);
          continue;
        }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (isDisposed || !img.naturalWidth) return;
          loadedPhotos.set(proj.id, img);
          muralRedrawers.get(proj.id)?.(img);
          plaqueRedrawers.get(proj.id)?.(img);
          drawHeroWall();
        };
        img.onerror = () => {};
        img.src = resolveTy100AssetUrl(meta.src);
      }
      if (ataturkPhotoImg) {
        ataturkPortraitRedraw?.(ataturkPhotoImg);
      } else {
        const ataImg = new Image();
        ataImg.decoding = 'async';
        ataImg.onload = () => {
          if (isDisposed || !ataImg.naturalWidth) return;
          ataturkPhotoImg = ataImg;
          ataturkPortraitRedraw?.(ataImg);
        };
        ataImg.onerror = () => {};
        ataImg.src = resolveTy100AssetUrl('assets/ty100/photos/ataturk.jpg');
      }

    }
  }

  function onContextLost(ev) {
    ev.preventDefault();
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
  }

  function onContextRestored() {
    if (openState && webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
  }

  function initWebGL() {
    if (webglReady || !canvasEl) return;
    THREE = getThree();
    if (!THREE) return;
    const profile = detectDevicePerfProfile();
    const isCompact = Boolean(profile.isPhone || profile.isTablet);
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !profile.isPhone,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr || 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    const hwAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
    const shadowRes = isCompact ? 1024 : (profile.shadowMapSize || 2048);

    camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.2, 76);
    camera.position.set(...ENTRY_CAM.pos);
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, canvasEl);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 2.4;
      controls.maxDistance = 18.5;
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.minPolarAngle = 0.20;
      controls.target.set(...ENTRY_CAM.target);
      updateHallCamera();
    }
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();
    shadowRefreshAccum = 0;
    buildScene(hwAniso, isCompact, shadowRes);

    // Render directly with hardware MSAA + ACESFilmicToneMapping so interior PBR stone/wood grain
    // stays crisp and avoids outdoor day-mode bloom/exposure lift.
    postComposer = null;

    ty100GameEnhancer?.dispose?.();
    ty100GameEnhancer = createInteriorGameEnhancer(THREE, {
      hallId: 'ty100',
      hallLabel: 'Teknoloji Merkezi',
      scene,
      overlayEl,
      ringRadius: 1.85,
      ringY: 0.045,
      proximityRadius: 3.4,
      cardScale: 0.25,
      enableCollectibles: false,
      enableHud: false,
      enableFocusRing: true,
      enableSound: false,
      prefersReducedMotion
    });

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove, { passive: true });
    canvasEl.addEventListener('pointerup', onPointerUp, { passive: true });
    canvasEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(handleResize);
      resizeObs.observe(overlayEl);
    }
    window.addEventListener('resize', handleResize, { passive: true });
    webglReady = true;
    handleResize();
  }

  function handleResize() {
    if (!webglReady || !overlayEl || !renderer || !camera) return;
    const w = overlayEl.clientWidth || window.innerWidth;
    const h = overlayEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    vpW = w;
    vpH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    postComposer?.setSize?.(w, h, renderer.getPixelRatio());
  }

  function pickProject(ev) {
    if (!webglReady || !raycaster || !camera || !canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    return hits[0]?.object?.userData?.tyProjectId || null;
  }

  function onPointerDown(ev) {
    ptrDownX = ev.clientX;
    ptrDownY = ev.clientY;
    ptrMoved = false;
    camTween.active = false;
    manualOrbitDuringSpeech = true;
    if (inspectSpin) { inspectSpin = false; syncInspectBtn(); }
  }

  function onPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) ptrMoved = true;
    if (ev.buttons > 0) {
      if (canvasEl) canvasEl.style.cursor = 'grabbing';
      return;
    }
    const now = performance.now();
    if (now - lastHoverAt < 60) return;
    lastHoverAt = now;
    const next = pickProject(ev);
    if (next !== hoveredProjectId) {
      hoveredProjectId = next;
      syncTabs();
      if (canvasEl) canvasEl.style.cursor = next ? 'pointer' : 'grab';
    }
  }

  function onPointerUp(ev) {
    if (ptrMoved) return;
    if (ty100GameEnhancer && raycaster && camera && canvasEl) {
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width && rect.height) {
        raycaster.setFromCamera({
          x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
        }, camera);
        if (ty100GameEnhancer.pickCard(raycaster)) return;
      }
    }
    const hit = pickProject(ev);
    if (hit) {
      ty100GameEnhancer?.foley?.selectChime?.();
      focusProject(hit);
    }
  }

  function onPointerLeave() {
    if (hoveredProjectId) {
      hoveredProjectId = null;
      syncTabs();
    }
    if (canvasEl) canvasEl.style.cursor = 'grab';
  }

  const WALK_KEY_CODES = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'
  ]);

  function onKeyUp(ev) {
    if (ev?.code) pressedKeys.delete(ev.code);
  }

  function onWindowBlur() {
    pressedKeys.clear();
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      pressedKeys.clear();
      if (compareModalEl && !compareModalEl.hidden) toggleCompareModal(false);
      else if (challengesOpen) toggleChallengesPopover(false);
      else if (lightboxEl && !lightboxEl.hidden) closeLightbox();
      else if (activeProjectId) focusOverview();
      else close(true);
      return;
    }
    if ((compareModalEl && !compareModalEl.hidden) || challengesOpen || (lightboxEl && !lightboxEl.hidden)) {
      return;
    }
    if (WALK_KEY_CODES.has(ev.code)) {
      if (ev.code !== 'ShiftLeft' && ev.code !== 'ShiftRight') {
        ev.preventDefault();
        ev.stopPropagation();
        camTween.active = false;
        manualOrbitDuringSpeech = true;
      }
      pressedKeys.add(ev.code);
      return;
    }
    const lower = String(ev.key || '').toLowerCase();
    if (lower === 'r' || ev.key === '0') {
      ev.stopPropagation();
      focusOverview();
    } else if (lower === 'n') {
      ev.preventDefault();
      ev.stopPropagation();
      toggleSpeakCurrent();
    } else if (lower === 't') {
      ev.preventDefault();
      ev.stopPropagation();
      toggleGuidedTour();
    } else if (lower === 'v') {
      if (activeProjectId) {
        ev.preventDefault();
        ev.stopPropagation();
        inspectSpin = !inspectSpin;
        syncInspectBtn();
      }
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      ev.stopPropagation();
      stepProject(1);
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      ev.stopPropagation();
      stepProject(-1);
    } else if (ev.key === ' ') {
      ev.preventDefault();
      ev.stopPropagation();
      togglePaused();
    } else {
      const match = TY100_PROJECTS.find((p) => p.key.toLowerCase() === lower);
      if (match) {
        ev.stopPropagation();
        focusProject(match.id);
      }
    }
  }

  function updatePins() {
    if (!camera || !vpW || !vpH) return;
    camera.updateMatrixWorld();
    const projected = projVec || (projVec = new THREE.Vector3());
    const candidates = [];
    for (const [id, anchor] of anchors) {
      const pin = projectPins.get(id);
      if (!pin) continue;
      const priority = id === activeProjectId ? 2 : Number(id === hoveredProjectId);
      const distance = anchor.distanceToSquared(camera.position);
      projected.copy(anchor).project(camera);
      if ((!priority && distance > 21 ** 2) || Math.abs(projected.z) >= 1
        || Math.abs(projected.x) >= 0.97 || Math.abs(projected.y) >= 0.94) {
        pin.hidden = true;
        continue;
      }
      candidates.push({
        pin, priority, distance,
        x: (projected.x * 0.5 + 0.5) * vpW,
        y: (-projected.y * 0.5 + 0.5) * vpH
      });
    }

    candidates.sort((a, b) => b.priority - a.priority || a.distance - b.distance);
    const visible = [];
    for (const candidate of candidates) {
      const { pin, x, y } = candidate;
      let width = pinWidths.get(pin);
      if (!width) {
        pin.hidden = false;
        width = pin.offsetWidth;
        pinWidths.set(pin, width);
      }
      const overlaps = visible.some((other) => Math.abs(x - other.x) < (width + other.width) / 2 + 8
        && Math.abs(y - other.y) < 36);
      const behindPanel = Boolean(activeProjectId && vpW > 900 && x > vpW - 418 && pin.dataset.projectId !== activeProjectId);
      pin.hidden = overlaps || behindPanel;
      if (overlaps || behindPanel) continue;
      pin.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      visible.push({ x, y, width });
    }
  }

  function updateHallCamera() {
    if (!camera) return;
    controls?.update();
    if (controls) {
      // Bound the orbit target as well as the camera so panning stays inside the gallery.
      controls.target.x = Math.max(-HALL.halfWidth + 0.4, Math.min(HALL.halfWidth - 0.4, controls.target.x));
      controls.target.y = Math.max(0.55, Math.min(HALL.ceilingY - 0.75, controls.target.y));
      controls.target.z = Math.max(HALL.minZ + 0.4, Math.min(HALL.maxZ - 0.4, controls.target.z));
    }
    const position = camera.position;
    position.x = Math.max(-HALL.halfWidth + 0.9, Math.min(HALL.halfWidth - 0.9, position.x));
    position.y = Math.max(1.15, Math.min(HALL.ceilingY - 0.80, position.y));
    position.z = Math.max(HALL.minZ + 1.2, Math.min(HALL.maxZ - 1.4, position.z));
    if (controls) camera.lookAt(controls.target);
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const reduced = prefersReducedMotion();

    if (camTween.active && camera && controls) {
      camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
      const u = camTween.t;
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
      camera.position.y += Math.sin(ease * Math.PI) * 0.35;
      controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
      if (camTween.t >= 1) camTween.active = false;
    }
    const gp = readInteriorGamepad();
    const fwd = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0)
      - (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0)
      - (gp?.moveY || 0);
    const strafe = (pressedKeys.has('KeyD') ? 1 : 0) - (pressedKeys.has('KeyA') ? 1 : 0) + (gp?.moveX || 0);
    if ((Math.abs(fwd) > 0.01 || Math.abs(strafe) > 0.01) && camera && controls && THREE) {
      if (!walkFwdVec) walkFwdVec = new THREE.Vector3();
      if (!walkRightVec) walkRightVec = new THREE.Vector3();
      camera.getWorldDirection(walkFwdVec);
      walkFwdVec.y = 0;
      if (walkFwdVec.lengthSq() > 1e-6) walkFwdVec.normalize();
      else walkFwdVec.set(0, 0, -1);
      walkRightVec.crossVectors(walkFwdVec, camera.up).normalize();
      const sprint = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') || gp?.sprint;
      const speed = sprint ? 9.5 : 5.6;
      const step = speed * dt / Math.max(1, Math.hypot(fwd, strafe));
      const dx = (walkFwdVec.x * fwd + walkRightVec.x * strafe) * step;
      const dz = (walkFwdVec.z * fwd + walkRightVec.z * strafe) * step;
      const walkLimitX = HALL.halfWidth - 1.8;
      let nextX = Math.max(-walkLimitX, Math.min(walkLimitX, camera.position.x + dx));
      let nextZ = Math.max(HALL.minZ + 2, Math.min(ENTRY_CAM.pos[2], camera.position.z + dz));
      for (const slot of EXHIBIT_SLOTS) {
        const rx = 1.78;
        const rz = 1.68;
        const ox = nextX - slot.x;
        const oz = nextZ - slot.z;
        if (Math.abs(ox) < rx && Math.abs(oz) < rz) {
          const px = rx - Math.abs(ox);
          const pz = rz - Math.abs(oz);
          if (px < pz) nextX = slot.x + (ox >= 0 ? rx : -rx);
          else nextZ = slot.z + (oz >= 0 ? rz : -rz);
        }
      }
      nextX = Math.max(-walkLimitX, Math.min(walkLimitX, nextX));
      nextZ = Math.max(HALL.minZ + 2, Math.min(ENTRY_CAM.pos[2], nextZ));
      const adx = nextX - camera.position.x;
      const adz = nextZ - camera.position.z;
      camera.position.x = nextX;
      camera.position.z = nextZ;
      controls.target.x += adx;
      controls.target.z += adz;
      ty100StepAccum += Math.hypot(adx, adz);
      if (ty100StepAccum >= 2.0) {
        ty100StepAccum = 0;
        ty100GameEnhancer?.foley?.footstep?.(sprint);
      }
    }

    if (!simPaused && !reduced) {
      simTime += dt;
      if (dustMotes?.material?.uniforms?.uTime) {
        dustMotes.material.uniforms.uTime.value = simTime;
      }
      if (toggTurntable) toggTurntable.rotation.y = Math.sin(simTime * 0.42) * 0.58;
      if (toggRig) {
        const wRate = (state.toggSpeed / 30) * 2.2;
        for (const w of toggRig.wheels) w.rotation.z -= dt * wRate;
      }
      if (kaanRig) {
        kaanRig.jet.position.y = 0.92 + Math.sin(simTime * 2.1) * 0.032;
        kaanRig.jet.rotation.x = 0.08 + Math.sin(simTime * 1.4) * 0.055;
        kaanRig.flameMat.opacity = 0.68 + Math.sin(simTime * 24) * 0.14;
      }
      if (kizilRig) {
        kizilRig.uav.position.y = 0.90 + Math.sin(simTime * 2.4 + 1.1) * 0.03;
        kizilRig.uav.rotation.x = Math.sin(simTime * 1.6) * 0.065;
      }
      if (anadoluRig) {
        const baseY = anadoluRig.ship.userData.baseY ?? 0.14;
        anadoluRig.ship.position.y = baseY + Math.sin(simTime * 1.7) * 0.011;
        anadoluRig.ship.rotation.x = Math.sin(simTime * 1.3) * 0.014;
        anadoluRig.radar.rotation.y = simTime * 2.4;
        if (anadoluRig.waterMat.map) anadoluRig.waterMat.map.offset.x = (simTime * 0.04) % 1;
        if (anadoluRig.heliRotors) {
          for (const hr of anadoluRig.heliRotors) hr.rotation.y += dt * 7.5;
        }
      }
      if (akkuyuRig) {
        const spin = 0.5 + (state.akkuyuUnits / 4) * (state.akkuyuLoad / 100) * 1.9;
        akkuyuRig.corePivot.rotation.y += dt * spin;
        akkuyuRig.corePivot.rotation.x = Math.sin(simTime * 0.9) * 0.25;
      }
      if (canakkaleRig) {
        const amp = Math.pow(state.canakkaleWind / 55, 2) * 0.045;
        canakkaleRig.deckGroup.rotation.x = Math.sin(simTime * 3.1) * amp;
        canakkaleRig.deckGroup.position.y = 0.38 + Math.sin(simTime * 2.2) * amp * 0.35;
        if (canakkaleRig.waterMat.map) canakkaleRig.waterMat.map.offset.x = (simTime * 0.032) % 1;
      }
      if (turksatRig) {
        turksatRig.satPivot.rotation.y += dt * 0.45;
        turksatRig.satPivot.position.y = 0.96 + Math.sin(simTime * 1.5) * 0.024;
      }
      if (hurjetRig) {
        hurjetRig.jet.rotation.x = Math.sin(simTime * 2.1) * 0.035;
        hurjetRig.jet.position.y = 0.72 + Math.sin(simTime * 1.8) * 0.014;
      }
      if (gokbeyRig) {
        const spin = (state.gokbeyRpm / 100) * 14.0;
        gokbeyRig.rotorHub.rotation.y += dt * spin;
        gokbeyRig.tailRotor.rotation.z += dt * spin * 2.4;
      }
      if (tcgIstanbulRig) {
        const waveAmp = 0.008 + state.tcgSea * 0.0035;
        tcgIstanbulRig.ship.position.y = 0.12 + Math.sin(simTime * 1.9) * waveAmp;
        tcgIstanbulRig.ship.rotation.x = Math.sin(simTime * 1.5) * (0.008 + state.tcgSea * 0.004);
        tcgIstanbulRig.radar.rotation.y = simTime * 2.8;
        if (tcgIstanbulRig.waterMat?.map) tcgIstanbulRig.waterMat.map.offset.x = (simTime * 0.036) % 1;
      }
      if (centerRing?.material) {
        centerRing.material.opacity = 0.36 + Math.sin(simTime * 1.8) * 0.12;
      }
      physicsOverlays?.update?.(dt, simTime, state, tyCalcs);
      if (inspectSpin && activeProjectId && !camTween.active && camera && controls) {
        const dx = camera.position.x - controls.target.x;
        const dz = camera.position.z - controls.target.z;
        const ang = 0.48 * dt;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        camera.position.x = controls.target.x + dx * ca - dz * sa;
        camera.position.z = controls.target.z + dx * sa + dz * ca;
      }
      shadowRefreshAccum += dt;
      if (renderer?.shadowMap && shadowRefreshAccum >= 1.25) {
        shadowRefreshAccum = 0;
        if (activeProjectId === 'togg' || activeProjectId === 'kaan' || activeProjectId === 'kizilelma'
          || activeProjectId === 'anadolu' || activeProjectId === 'gokbey' || activeProjectId === 'turksat6a') {
          renderer.shadowMap.needsUpdate = true;
        }
      }
    }

    for (const [id, mat] of beacons) {
      if (isSpeaking && speakingItemId === id) {
        mat.opacity = 0.72 + Math.sin(simTime * 5.6) * 0.28;
      } else {
        mat.opacity = id === activeProjectId ? 0.94 : (id === hoveredProjectId ? 0.80 : 0.34);
      }
    }
    for (const [id, mat] of muralMats) {
      mat.emissiveIntensity = (isSpeaking && speakingItemId === id)
        ? 0.42 + Math.sin(simTime * 3.2) * 0.04
        : (id === activeProjectId ? 0.38 : 0.30);
    }
    if (exhibitBeamMats) {
      for (const [id, mat] of exhibitBeamMats) {
        if (mat?.uniforms?.uOpacity) {
          const boost = lightingMode === 'gala' ? 1.85 : 1.0;
          mat.uniforms.uOpacity.value = ((isSpeaking && speakingItemId === id)
            ? 0.056 + Math.sin(simTime * 3.0) * 0.014
            : (id === activeProjectId ? 0.036 : 0.0)) * boost;
        }
      }
    }

    if (isSpeaking && !camTween.active && !manualOrbitDuringSpeech && !simPaused && !reduced && camera && controls) {
      const dx = camera.position.x - controls.target.x;
      const dz = camera.position.z - controls.target.z;
      const ang = (speakingItemId === 'overview' ? 0.045 : 0.055) * dt * Math.cos(simTime * 0.34);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      camera.position.x = controls.target.x + dx * ca - dz * sa;
      camera.position.z = controls.target.z + dx * sa + dz * ca;
    }

    updateHallCamera();
    if (ty100GameEnhancer) {
      const focusId = hoveredProjectId || activeProjectId;
      const focusSlot = focusId ? slotPosMap.get(focusId) : null;
      if (focusSlot) {
        const focusProj = PROJECT_BY_ID.get(focusId);
        const hex = focusProj?.accent ? parseInt(focusProj.accent.replace('#', ''), 16) : 0x38bdf8;
        ty100GameEnhancer.setFocusRing([focusSlot.x, 0.045, focusSlot.z], hex);
      } else {
        ty100GameEnhancer.setFocusRing(null);
      }
      ty100GameEnhancer.update(dt, simTime, { camera, checkCamProximity: true });
    }
    if (isSpeaking) updateCaptionProgress();
    storyDrawAccum += dt;
    if ((panelMediaMode === 'diagram' || !getTy100PhotoMeta(activeProjectId)) && storyCanvasEl && activeProjectId && storyDrawAccum >= 0.05) {
      storyDrawAccum = 0;
      renderStoryCanvas();
    }
    minimapDrawAccum += dt;
    if (minimapCanvas && minimapDrawAccum >= 0.09) {
      minimapDrawAccum = 0;
      renderMinimap();
    }

    if (postComposer) postComposer.render();
    else renderer.render(scene, camera);
    updatePins();
  }

  function onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden && isSpeaking) {
      stopAudio(true);
    }
  }

  function open(initialProjectId = null) {
    isDisposed = false;
    stopAudio(true);
    pressedKeys.clear();
    ensureMounted();
    if (!overlayEl) return;
    overlayEl.hidden = false;
    openState = true;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onWindowBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    try {
      initWebGL();
      handleResize();
      syncVisitedCounter();
      syncChallengesUI();
      syncCategoryFilterUI();
      if (initialProjectId && PROJECT_BY_ID.has(initialProjectId)) {
        focusProject(initialProjectId, { instant: true });
      } else {
        focusOverview({ instant: true });
      }
      updateAudioUI();
      renderMinimap();
      if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
      if (webglReady && !animId) {
        clock?.getDelta();
        animate();
      }
    } catch (err) {
      console.error('Teknoloji Merkezi sahne hatası:', err);
      if (panelEl) {
        panelEl.classList.add('open');
        panelEl.setAttribute('aria-hidden', 'false');
        panelEl.innerHTML = `
          <div class="ty3d-panel-head">
            <span class="ty3d-cat">Sahne Hatası</span>
            <button type="button" class="ty3d-panel-close" aria-label="Kapat">✕</button>
          </div>
          <h2 class="ty3d-title">Sahne Başlatılamadı</h2>
          <p class="ty3d-summary">${escapeHtml(err?.message || String(err))}</p>
          <div class="ty3d-panel-actions">
            <button type="button" class="ty3d-exit-btn" id="btnTyErrBack">← Kampüse Dön</button>
          </div>
        `;
        panelEl.querySelector('.ty3d-panel-close')?.addEventListener('click', () => close(true));
        panelEl.querySelector('#btnTyErrBack')?.addEventListener('click', () => close(true));
      }
      showToast(`Sahne başlatılamadı: ${err?.message || 'WebGL hatası'}`);
    }
  }

  function close(triggerCallback = true) {
    if (!openState && overlayEl?.hidden) return;
    closeLightbox();
    if (challengesOpen) toggleChallengesPopover(false);
    if (compareOpen) toggleCompareModal(false);
    inspectSpin = false;
    stopAudio(true);
    pressedKeys.clear();
    openState = false;
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('blur', onWindowBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    if (toastTimeout) {
      clearTimeout(toastTimeout);
      toastTimeout = null;
    }
    toastEl?.classList.remove('open');
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
    if (overlayEl) overlayEl.hidden = true;
    if (triggerCallback) onExit?.();
  }

  function dispose() {
    isDisposed = true;
    close(false);
    window.removeEventListener('resize', handleResize);
    resizeObs?.disconnect();
    resizeObs = null;
    if (canvasEl) {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    }
    ty100GameEnhancer?.dispose?.();
    ty100GameEnhancer = null;
    physicsOverlays?.dispose?.();
    physicsOverlays = null;
    hallHemiLight = null;
    hallSkylight = null;
    hallCoolBounce = null;
    hallDomePool = null;
    hallHonorFill = null;
    hallNaveLights.length = 0;
    hallCeilingLightMat = null;
    hallAccentLightMat = null;
    challengePopEl = null;
    compareModalEl = null;
    postComposer?.dispose?.();
    postComposer = null;
    envRT?.dispose?.();
    envRT = null;
    const texs = new Set();
    if (scene) {
      const geos = new Set();
      const mats = new Set();
      scene.traverse((obj) => {
        if (obj.geometry && !geos.has(obj.geometry)) { geos.add(obj.geometry); obj.geometry.dispose?.(); }
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of list) {
          if (!mat || mats.has(mat)) continue;
          mats.add(mat);
          for (const v of Object.values(mat)) {
            if (v?.isTexture && !texs.has(v)) { texs.add(v); v.dispose?.(); }
          }
          mat.dispose?.();
        }
      });
      scene.clear?.();
    }
    for (const tex of optionalLoadedTextures) {
      if (tex?.isTexture && !texs.has(tex)) {
        texs.add(tex);
        tex.dispose?.();
      }
    }
    optionalLoadedTextures.length = 0;
    muralMats.clear();
    muralRedrawers.clear();
    plaqueRedrawers.clear();
    loadedPhotos.clear();
    exhibitBeamMats.clear();
    storyPhotoEl = null;
    lightboxEl = null;
    bannerTex = null;
    bannerCtx = null;
    bannerCanvas = null;
    ataturkPortraitRedraw = null;
    ataturkPhotoImg = null;
    pickMeshes.length = 0;
    beacons.clear();
    anchors.clear();
    projectPins.clear();
    controls?.dispose?.();
    controls = null;
    renderer?.dispose?.();
    renderer?.forceContextLoss?.();
    renderer = null;
    scene = null;
    camera = null;
    raycaster = null;
    clock = null;
    toggRig = null;
    toggTurntable = null;
    kaanRig = null;
    kizilRig = null;
    anadoluRig = null;
    akkuyuRig = null;
    canakkaleRig = null;
    turksatRig = null;
    karapinarRig = null;
    hurjetRig = null;
    gokbeyRig = null;
    tcgIstanbulRig = null;
    centerRing = null;
    focusSpot = null;
    dustMotes = null;
    audioEl = null;
    toastEl = null;
    captionEl = null;
    minimapCanvas = null;
    storyCanvasEl = null;
    webglReady = false;
    overlayEl?.remove();
    overlayEl = null;
    canvasEl = null;
    panelEl = null;
    statusEl = null;
    pinsLayerEl = null;
  }

  return {
    open,
    close,
    isOpen: () => openState,
    focusProject,
    focusOverview,
    startTour: () => { if (!guidedTourActive) toggleGuidedTour(); },
    stopNarration: () => stopAudio(true),
    getVisitedProgress: () => ({ done: visitedProjects.size, total: TY100_PROJECTS.length, ids: [...visitedProjects] }),
    dispose
  };
}
