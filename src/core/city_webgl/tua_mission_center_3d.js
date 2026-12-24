/** Interactive Türkiye Uzay Ajansı Görev Kontrol Merkezi. */
import { mergeStaticSubtree } from './perf_optimizer.js';
import { createCityPostComposer, loadCityGLB, normalizeGLBToBox } from './postfx_and_glb.js';
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import { getThree } from '../three_loader.js';
import { pickBestTurkishVoice, toSpokenTurkish } from '../turkish_narrator.js';
import { createInteriorGameEnhancer, readInteriorGamepad } from './interior_game_enhancer.js';
import {
  ORRERY_PLANETS,
  TUA_EXTRA_EXHIBITS,
  createTuaSpaceExhibits,
  makeAerospaceFloorRoughness,
  makeAerospaceFloorTexture,
  makeAerospaceWallTexture,
  makeSpaceWindowTexture
} from './tua_space_exhibits.js';

function resolveTuaAssetUrl(relPath) {
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || '';
    if (base) return new URL(relPath, base).href;
  } catch (_) {}
  return relPath;
}

function resolveTuaAudioUrl(voiceKey, itemId) {
  const folder = voiceKey === 'ahmet' ? 'ahmet' : 'emel';
  const safeId = String(itemId || 'overview').replace(/[^a-z0-9_-]+/gi, '_');
  return resolveTuaAssetUrl(`assets/audio/tua/${folder}/${safeId}.mp3`);
}

const MU_EARTH = 3.986004418e14; // m^3 / s^2
const R_EARTH_KM = 6371;
const C_KM_S = 299792.458;
const G_EARTH = 10;
const DROP_HEIGHT_M = 10;

export const ORBIT_PRESETS = Object.freeze([
  {
    id: 'iss',
    label: 'ISS (LEO)',
    altKm: 420,
    color: '#22d3ee',
    note: 'Uluslararası Uzay İstasyonu alçak yörüngede günde ~15,5 tur atar; astronotlar yerçekimsiz ortamda değil sürekli serbest düşüş hâlindedir.'
  },
  {
    id: 'imece',
    label: 'İMECE (LEO)',
    altKm: 680,
    color: '#38bdf8',
    note: 'Yüksek çözünürlüklü yer gözlem için alçak güneş eşzamanlı yörüngede (~680 km) saniyede 7,5 km’nin üzerinde hızla dolanır.'
  },
  {
    id: 'turksat6a',
    label: 'Türksat 6A (GEO)',
    altKm: 35786,
    color: '#f59e0b',
    note: '35.786 km irtifada yörünge periyodu Dünya’nın kendi ekseninde dönüşüne (23 sa 56 dk) eşitlenir; bu yüzden Türkiye üzerinde sabit kalır.'
  },
  {
    id: 'moon',
    label: 'Ay',
    altKm: 378029, // center distance ~384.400 km
    color: '#a78bfa',
    note: 'Ortalama 384.400 km uzaklıktaki Ay’a gidişte yörünge hızı belirgin biçimde düşer ve bir tur yaklaşık 27,3 gün sürer.'
  }
]);

const COMMS_TARGETS = Object.freeze([
  { id: 'imece', label: 'İMECE', distKm: 680, yaw: -0.68, elev: 0.42, note: 'Alçak yörünge · anlık bağlantı' },
  { id: 'turksat6a', label: 'Türksat 6A', distKm: 35786, yaw: -0.25, elev: 0.14, note: 'GEO · yer–uydu–yer çift yön ~240 ms' },
  { id: 'moon', label: 'Ay', distKm: 384400, yaw: 0.46, elev: 0.28, note: 'Derin uzay · hissedilir ~2,6 s yanıt süresi' },
  { id: 'mars', label: 'Mars (yakın)', distKm: 54600000, yaw: 0.78, elev: 0.08, note: 'En yakın konum · canlı kumanda mümkün değil' }
]);

const COMMS_WEATHER = Object.freeze([
  { id: 'clear', label: 'Açık Gökyüzü' },
  { id: 'cloudy', label: 'Yoğun Bulut' },
  { id: 'storm', label: 'Yağmur Fırtınası' }
]);

const WEATHER_LOSS_DB = Object.freeze({
  radio: Object.freeze({ clear: 0.0, cloudy: 0.4, storm: 1.8 }),
  microwave: Object.freeze({ clear: 0.0, cloudy: 2.5, storm: 9.5 }),
  optical: Object.freeze({ clear: 0.0, cloudy: 18.0, storm: 32.0 })
});

const LAUNCH_PRESETS = Object.freeze([
  { id: 'suborbital', label: 'Yörünge Altı', angle: 78, dv: 3.4 },
  { id: 'leo', label: 'İMECE LEO', angle: 62, dv: 9.2 },
  { id: 'geo', label: 'GEO Transfer', angle: 58, dv: 10.6 },
  { id: 'escape', label: 'Ay / Kaçış', angle: 60, dv: 11.5 }
]);

const TOUR_STEPS = Object.freeze([
  { target: 'orbit', label: 'Yörünge Masası' },
  { target: 'launch', label: 'Fırlatma & İtki' },
  { target: 'comms', label: 'Haberleşme & Tayf' },
  { target: 'power', label: 'Güç & Kütleçekim' },
  { target: 'missions', label: 'Türkiye Misyonları' },
  { target: 'ex:flight', label: 'Uçuş Komuta Konsolu' },
  { target: 'ex:orrery', label: 'Güneş Sistemi' },
  { target: 'ex:eva', label: 'EVA Uzay Giysisi' },
  { target: 'ex:rover', label: 'AYAP-1 Ay Aracı' },
  { target: 'ex:telescope', label: 'Uzay Teleskobu' }
]);

const COMMS_BANDS = Object.freeze([
  { id: 'radio', label: 'Radyo (S-Band)', freq: '2–4 GHz', wave: '7,5–15 cm', color: 0x38bdf8, colorHex: '#38bdf8', note: 'Bulut ve yağmurdan çok az etkilenir; temel telemetri ve komut bağlantısında kullanılır.' },
  { id: 'microwave', label: 'Mikrodalga (Ku/Ka)', freq: '12–32 GHz', wave: '0,9–2,5 cm', color: 0xf59e0b, colorHex: '#f59e0b', note: 'Yüksek veri hızı taşır; Türksat haberleşme uydularında geniş bant yayında tercih edilir.' },
  { id: 'optical', label: 'Lazer / Optik', freq: '~193 THz', wave: '1550 nm', color: 0x34d399, colorHex: '#34d399', note: 'Çok dar demetle yüksek aktarım sağlar ancak bulut örtüsünden doğrudan etkilenir.' }
]);

const GRAVITY_BODIES = Object.freeze([
  { id: 'moon', label: 'Ay', g: 1.62, color: '#cbd5e1', note: 'Dünya çekiminin yaklaşık altıda biri.' },
  { id: 'mars', label: 'Mars', g: 3.72, color: '#fb923c', note: 'Dünya çekiminin yaklaşık %38’i.' },
  { id: 'venus', label: 'Venüs', g: 8.87, color: '#fde047', note: 'Kütle ve yarıçap bakımından Dünya’ya en yakın gezegen.' },
  { id: 'jupiter', label: 'Jüpiter', g: 24.79, color: '#f59e0b', note: 'Yüksek kütle nedeniyle Dünya’nın ~2,5 katı çekim ivmesi.' },
  { id: 'iss', label: 'ISS (mikro-g)', g: 0, color: '#22d3ee', note: '420 km irtifada g ≈ 8,6 m/s² sürer ancak istasyonla birlikte düşüldüğü için görünür ağırlık sıfırdır.' }
]);

const TUA_MISSIONS = Object.freeze([
  {
    id: 'imece',
    title: 'İMECE',
    badge: 'LEO · ~680 km',
    accent: '#38bdf8',
    station: 'orbit',
    orbitPreset: 'imece',
    summary: 'Türkiye’nin yerli ve millî yüksek çözünürlüklü yer gözlem uydusu. Güneş eşzamanlı alçak yörüngede aynı yerel güneş açısıyla görüntü alır.',
    physics: 'Düşük irtifada çekim kuvveti büyük olduğundan yörüngede kalmak için yüksek çizgisel hız (~7,52 km/s) gerekir.',
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6']
  },
  {
    id: 'turksat6a',
    title: 'Türksat 6A',
    badge: 'GEO · 35.786 km',
    accent: '#f59e0b',
    station: 'comms',
    orbitPreset: 'turksat6a',
    summary: 'Türkiye’nin ilk yerli ve millî haberleşme uydusu. Yer eşzamanlı yörüngede sabit kalarak geniş bir coğrafyaya yayın ve veri bağlantısı sunar.',
    physics: 'Açısal hızı Dünya’nın dönüş hızına eşittir; Ku/Ka-band mikrodalga sinyali yer–uydu–yer hattında ~0,24 s gecikir.',
    simCodes: ['FİZ.11.1.9', 'FİZ.12.3.5']
  },
  {
    id: 'human',
    title: 'İlk İnsanlı Uzay Bilim Misyonu',
    badge: 'ISS · ~420 km',
    accent: '#22d3ee',
    station: 'power',
    orbitPreset: 'iss',
    summary: 'Uluslararası Uzay İstasyonu’nda biyoloji, malzeme bilimi, tıp ve fizik alanlarında mikro yerçekimi deneyleri yürütüldü.',
    physics: 'İstasyonda kütleçekim bitmez; yatay hız ile serbest düşüş eğriliği Dünya’nın eğriliğiyle eşleştiği için ağırlıksızlık oluşur.',
    simCodes: ['FİZ.11.1.3', 'FİZ.11.1.2']
  },
  {
    id: 'lunar',
    title: 'Ay Araştırma Programı',
    badge: 'Transfer · ~384.400 km',
    accent: '#a78bfa',
    station: 'launch',
    orbitPreset: 'moon',
    summary: 'Alçak Dünya yörüngesinden ateşlenecek yerli hibrit itki sistemiyle Ay’a ulaşmayı hedefleyen derin uzay teknoloji programı.',
    physics: 'Roket itkisi çizgisel momentumun korunumuna dayanır; Ay’dan gelen sinyaller ışık hızıyla tek yön ~1,28 s’de ulaşır.',
    simCodes: ['FİZ.12.1.3', 'FİZ.12.3.7']
  },
  {
    id: 'fergani',
    title: 'Fergani Uzay (FGN-100-d1 & YTA)',
    badge: 'LEO · ~510 km · Takımyıldız',
    accent: '#06b6d4',
    station: 'orbit',
    orbitPreset: 'iss',
    summary: 'Türkiye’nin özel uzay ekosistemiyle geliştirdiği 100 kg sınıfı mikro uydu ve Yörünge Transfer Aracı (YTA); yerli küresel konumlama takımyıldızının öncüsü.',
    physics: 'Yörünge yükseltmede Hohmann transferi (Δv) uygulanır; GNSS üçgenlemesinde özel ve genel görelilik kaynaklı atom saati kaymaları düzeltilir.',
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6']
  },
  {
    id: 'sors',
    title: 'DeltaV SORS Hibrit Sonda Roketi',
    badge: 'Sonda · 100+ km Kármán',
    accent: '#f97316',
    station: 'launch',
    orbitPreset: 'imece',
    summary: 'Katı yakıt ile sıvı oksitleyiciyi birleştiren yerli hibrit motorlu sonda roketi; uzay sınırını aşarak Ay misyonuna giden itki mimarisini doğruladı.',
    physics: 'Motor verimi ve taşınan yakıt oranı, atmosferik hava direncine karşı roketin ulaşabileceği tepe yüksekliğini belirler.',
    simCodes: ['FİZ.12.1.3', 'FİZ.11.1.3']
  },
  {
    id: 'bkzs',
    title: 'BKZS (Bölgesel Konumlama ve Zamanlama)',
    badge: 'MEO/GEO · Atom Saati',
    accent: '#eab308',
    station: 'comms',
    orbitPreset: 'turksat6a',
    summary: 'Türkiye’nin bağımsız navigasyon, konumlama ve hassas zamanlama altyapısını kurmayı hedefleyen millî uydu takımyıldızı programı.',
    physics: 'En az dört uydudan gelen elektromanyetik dalgaların varış süresi (d = c·Δt) ve atom saati senkronizasyonuyla üç boyutlu konum çözülür.',
    simCodes: ['FİZ.12.3.5', 'FİZ.12.3.7']
  },
  {
    id: 'dag',
    title: 'DAG (Doğu Anadolu Gözlemevi · 4 m)',
    badge: 'Erzurum · 3.170 m · Optik/IR',
    accent: '#10b981',
    station: 'orbit',
    exhibit: 'telescope',
    orbitPreset: 'imece',
    summary: 'Erzurum Karakaya Tepelerinde 3.170 metre rakımda kurulan Türkiye’nin en büyük çaplı (4 m) optik ve kızılötesi astronomi teleskobu.',
    physics: '4 m çukur ayna ışık toplama alanını büyütür; kırınım limiti (θ ≈ 1,22·λ/D) küçülür ve adaptif optik atmosferik türbülansı düzeltir.',
    simCodes: ['FİZ.11.3.10-zengin', 'FİZ.12.3.6']
  },
  {
    id: 'connecta',
    title: 'Plan-S Connecta IoT Küpsat Takımyıldızı',
    badge: 'LEO · ~525 km · CubeSat',
    accent: '#6366f1',
    station: 'power',
    orbitPreset: 'imece',
    summary: 'Türkiye’nin uydu tabanlı nesnelerin interneti (IoT) haberleşmesi için geliştirdiği yerli CubeSat takımyıldızı; uzak bölgelerden düşük güçlü sensör verisi toplar.',
    physics: 'Küçük yüzeyli küpsatlarda güneş paneli verimi, ışık geliş açısı, alçak yörünge geçiş süresi ve radyo bağlantısı birlikte dengelenir.',
    simCodes: ['FİZ.12.4.3', 'FİZ.12.3.5']
  },
  {
    id: 'gokturk_y',
    title: 'Göktürk-Y / İMECE-2 (Optik + SAR Radar)',
    badge: 'LEO · ~680 km · Çoklu Algılayıcı',
    accent: '#ec4899',
    station: 'comms',
    orbitPreset: 'imece',
    summary: 'Yüksek çözünürlüklü optik gözlemi, gece ve yoğun bulut örtüsünden etkilenmeyen Sentetik Açıklıklı Radar (SAR) ile birleştiren yeni nesil uydu mimarisi.',
    physics: 'Mikrodalga SAR darbeleri bulutları aşarak yüzeyden yansır; uydunun yörünge hareketiyle oluşan Doppler kayması yüksek çözünürlüklü görüntü üretir.',
    simCodes: ['FİZ.12.3.5', 'FİZ.10.4.6-doppler']
  }
]);

const STATIONS = Object.freeze([
  {
    id: 'orbit',
    key: '1',
    label: 'Yörünge Masası',
    short: 'Yörünge',
    eyebrow: 'Merkez Hologram · Kepler',
    accent: '#38bdf8',
    camPos: [0, 5.55, 8.6],
    camTarget: [0, 2.35, 0],
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6']
  },
  {
    id: 'launch',
    key: '2',
    label: 'Fırlatma & İtki',
    short: 'Fırlatma',
    eyebrow: 'İstasyon A · Momentum & Atış',
    accent: '#fb923c',
    placement: [-12.4, 0.2, 1.15],
    camPos: [-7.2, 3.45, 2.0],
    camTarget: [-12.3, 1.60, 0.2],
    simCodes: ['FİZ.12.1.3', 'FİZ.11.1.3-egik', 'FİZ.11.1.3']
  },
  {
    id: 'comms',
    key: '3',
    label: 'Haberleşme & Tayf',
    short: 'Haberleşme',
    eyebrow: 'İstasyon B · EM Dalga & Doppler',
    accent: '#f59e0b',
    placement: [12.4, 0.2, -1.15],
    camPos: [7.2, 3.45, 2.0],
    camTarget: [12.3, 1.62, 0.2],
    simCodes: ['FİZ.12.3.5', 'FİZ.12.3.7', 'FİZ.10.4.6-doppler']
  },
  {
    id: 'power',
    key: '4',
    label: 'Güç & Kütleçekim',
    short: 'Güç / g',
    eyebrow: 'İstasyon C · Fotoelektrik & Düşüş',
    accent: '#10b981',
    placement: [13.0, -13.2, -1.18],
    camPos: [7.8, 3.55, -11.4],
    camTarget: [12.9, 1.72, -13.2],
    simCodes: ['FİZ.12.4.2', 'FİZ.12.4.3', 'FİZ.11.1.2']
  },
  {
    id: 'missions',
    key: '5',
    label: 'Türkiye Misyonları',
    short: 'Misyonlar',
    eyebrow: 'Görev Panosu · TUA',
    accent: '#e11d48',
    placement: [-13.0, -13.2, 1.18],
    camPos: [-7.8, 3.55, -11.4],
    camTarget: [-12.9, 1.65, -13.2],
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.3', 'FİZ.12.3.5']
  }
]);

const STATION_BY_ID = new Map(STATIONS.map((s) => [s.id, s]));
const OVERVIEW_CAM = Object.freeze({ pos: [0, 5.2, 22.8], target: [0, 3.3, -12.0] });
const MISSION_ROOM_LIMITS = Object.freeze({ x: 15.2, minY: 1.45, maxY: 8.2, minZ: -23.6, maxZ: 22.8 });

const TUA_NARRATIONS = Object.freeze({
  overview: {
    id: 'overview',
    title: 'TUA Görev Kontrol Merkezi',
    text: 'Türkiye Uzay Ajansı Görev Kontrol Merkezine hoş geldiniz. Karşıdaki canlı telemetri ekranı uydularımızın yörünge verilerini anlık izlerken, merkezdeki hologram masa Kepler hareketini gösterir. Sol ve sağ galerilerdeki istasyonlardan fırlatma, haberleşme, güç, kütleçekim, on millî uzay projesi ve derin uzay sergilerini inceleyebilirsiniz.'
  },
  orbit: {
    id: 'orbit',
    title: 'Yörünge Masası · Kepler',
    text: 'Merkezdeki yörünge masası Kepler yasalarını canlı olarak gösterir. İMECE uydumuz 680 kilometre irtifada saniyede 7,5 kilometrenin üzerinde hızla dolanırken, Türksat 6A 35 bin 786 kilometrede Dünya ile aynı sürede dönerek Türkiye üzerinde sabit kalır. İrtifa, dışmerkezlik ve Hohmann transferini buradan test edebilirsiniz.'
  },
  launch: {
    id: 'launch',
    title: 'Fırlatma & İtki · Momentum',
    text: 'Fırlatma konsolunda çizgisel momentumun korunumu ve itki dengesi gözlemlenir. 100 kilometrelik Kármán hattını aşmak uzaya çıkmak için yeterlidir, ancak yörüngeye yerleşmek için roketin yatayda da yüksek hız kazanması gerekir. Açı ve itki değerlerini değiştirerek yörünge profilini ateşleyebilirsiniz.'
  },
  comms: {
    id: 'comms',
    title: 'Haberleşme & Tayf · EM Dalga',
    text: 'Uzay haberleşmesi elektromanyetik dalgalarla ışık hızında yapılır. Radyo S-bandı bulut ve fırtınadan az etkilenirken, Ku ve Ka mikrodalga bantları yüksek veri hızı sunar. Türksat 6A ile çift yönlü gecikme yaklaşık 240 milisaniyedir; Mars mesafesinde ise sinyal dakikalarca sürer. Doppler kaymasını da buradan izleyebilirsiniz.'
  },
  power: {
    id: 'power',
    title: 'Güç & Kütleçekim · Fotoelektrik',
    text: 'Uydular enerjisini fotoelektrik etkiyle çalışan güneş panellerinden alır ve üretilen güç geliş açısının kosinüsüyle orantılıdır. Dünya gölgesine girildiğinde sistem bataryaya geçer. Düşüş tüpünde ise aynı yükseklikten bırakılan cisimlerin Dünya, Ay, Mars ve ISS mikro yerçekimi koşullarındaki hareketini karşılaştırabilirsiniz.'
  },
  missions: {
    id: 'missions',
    title: 'Türkiye Uzay Misyonları',
    text: 'Bu panoda Türkiye’nin on millî uzay ve astronomi projesi bir arada yer alır: İMECE, Türksat 6A, İlk İnsanlı Uzay Bilim Misyonu, Ay Araştırma Programı, Fergani Uzay, DeltaV SORS Hibrit Sonda Roketi, Bölgesel Konumlama Sistemi BKZS, Doğu Anadolu Gözlemevi DAG, Plan-S Connecta IoT küpsatları ve Göktürk-Y. Her projenin 3 boyutlu hologramını ve sesli anlatımını tek tıkla açabilirsiniz.'
  },
  'ex:orrery': {
    id: 'ex_orrery',
    title: 'Güneş Sistemi Modeli',
    text: 'Güneş Sistemi modelinde gezegenlerin Kepler’in üçüncü yasasına uygun hareketi görülür. Güneş’e yakın iç gezegenler daha büyük çekim kuvveti altında yüksek yörünge hızıyla dönerken, dış gezegenlere gidildikçe hız azalır ve bir tam dolanım periyodu belirgin biçimde uzar.'
  },
  'ex:eva': {
    id: 'ex_eva',
    title: 'EVA Uzay Giysisi',
    text: 'Uzay yürüyüşü giysisi astronot için minyatür bir uzay aracıdır. Vakumda iç basıncı dengeler, çok katmanlı termal yalıtımla güneş ışığı ve gölge arasındaki aşırı sıcaklık farkından korur. Altın kaplı vizör ise zararlı morötesi ve yoğun güneş ışınımını yansıtarak gözleri korur.'
  },
  'ex:rover': {
    id: 'ex_rover',
    title: 'AYAP-1 Ay Aracı',
    text: 'AYAP-1 Ay yüzeyi keşif aracı, Dünya’nın altıda biri kadar olan Ay kütleçekiminde dengeli ilerlemek üzere tasarlanmıştır. Esnek tekerlek süspansiyonu engebeli krater zemininde tutunma sağlarken, güneş panelleri ve termal kontrol sistemi uzun Ay gecelerine karşı enerjiyi yönetir.'
  },
  'ex:telescope': {
    id: 'ex_telescope',
    title: 'Uzay Teleskobu',
    text: 'Atmosferin dışına yerleştirilen uzay teleskopları hava türbülansından ve atmosferik soğurmadan kurtularak çok daha keskin görüntüler elde eder. Birincil ve ikincil aynalardan odaklanan ışınlar görünür ve kızılötesi tayfta incelenerek uzak yıldızların sıcaklığı ve bileşimi analiz edilir.'
  },
  'ex:flight': {
    id: 'ex_flight',
    noMp3: true,
    title: 'Uçuş Komuta Konsolu',
    text: 'Merkezdeki üç ekranlı Uçuş Komuta Konsolu tüm görevin yönetim noktasıdır. Fırlatma öncesinde yörünge, güç, telemetri ve haberleşme birimlerinden sırayla hazır onayı alınır; güneş fırtınası gibi kriz durumlarında ise haberleşme S-bandına geçirilerek uydu güvenli moda alınır.'
  },
  'mission:imece': {
    id: 'mission_imece',
    title: 'İMECE Yer Gözlem Uydusu',
    text: 'İMECE, Türkiye’nin yerli ve millî yüksek çözünürlüklü yer gözlem uydusudur. 680 kilometre irtifadaki güneş eşzamanlı yörüngede saniyede 7,5 kilometrenin üzerinde hızla dolanır ve her geçişte benzer güneş açısıyla net görüntüler alır.'
  },
  'mission:turksat6a': {
    id: 'mission_turksat6a',
    title: 'Türksat 6A Haberleşme Uydusu',
    text: 'Türksat 6A, Türkiye’nin ilk yerli ve millî haberleşme uydusudur. 35 bin 786 kilometre irtifadaki yer eşzamanlı yörüngede Dünya ile aynı açısal hızla döndüğü için Türkiye üzerinde sabit kalır ve geniş bir coğrafyaya yayın ulaştırır.'
  },
  'mission:human': {
    id: 'mission_human',
    title: 'İlk İnsanlı Uzay Bilim Misyonu',
    text: 'İlk İnsanlı Uzay Bilim Misyonunda Uluslararası Uzay İstasyonunda biyoloji, malzeme bilimi, tıp ve fizik deneyleri gerçekleştirildi. İstasyonda kütleçekim bitmez; astronotlar istasyonla birlikte sürekli serbest düşüşte olduğu için mikro yerçekimi oluşur.'
  },
  'mission:lunar': {
    id: 'mission_lunar',
    title: 'Ay Araştırma Programı',
    text: 'Ay Araştırma Programı, alçak Dünya yörüngesinden ateşlenecek yerli hibrit itki sistemiyle Ay’a ulaşmayı hedefler. Roket itkisi çizgisel momentumun korunumuna dayanır; 384 bin 400 kilometre uzaklıktaki Ay’dan gelen sinyaller ışık hızıyla tek yön 1,28 saniyede Dünya’ya ulaşır.'
  },
  'mission:fergani': {
    id: 'mission_fergani',
    title: 'Fergani Uzay · FGN-100-d1 ve YTA',
    text: 'Fergani Uzay’ın geliştirdiği 100 kilogram sınıfı FGN-100-d1 uydusu ve Yörünge Transfer Aracı, Türkiye’nin yerli küresel konumlama takımyıldızının öncüsüdür. Uyduları hedef yörüngeye taşırken Hohmann transferi uygulanır; uydu navigasyonunda ise özel ve genel görelilik kaynaklı saat sapmaları hassas biçimde düzeltilir.'
  },
  'mission:sors': {
    id: 'mission_sors',
    title: 'DeltaV SORS Hibrit Sonda Roketi',
    text: 'DeltaV tarafından geliştirilen SORS, katı yakıt ile sıvı oksitleyiciyi birleştiren yerli hibrit motorlu sonda roketidir. 100 kilometrelik uzay sınırını aşan SORS, hibrit itkinin atmosferik dirence karşı yüksek irtifa performansını gösterir.'
  },
  'mission:bkzs': {
    id: 'mission_bkzs',
    title: 'BKZS · Bölgesel Konumlama ve Zamanlama',
    text: 'Bölgesel Konumlama ve Zamanlama Sistemi, Türkiye’nin bağımsız navigasyon ve hassas zamanlama altyapısını hedefler. En az dört uydudan ışık hızıyla gelen elektromanyetik sinyallerin varış süresi ve atom saati senkronizasyonu kullanılarak üç boyutlu konum santimetre düzeyinde hesaplanır.'
  },
  'mission:dag': {
    id: 'mission_dag',
    title: 'DAG · Doğu Anadolu Gözlemevi',
    text: 'Erzurum Karakaya Tepelerinde 3 bin 170 metre rakımda kurulan Doğu Anadolu Gözlemevi, 4 metre çaplı çukur aynasıyla Türkiye’nin en büyük optik ve kızılötesi teleskobudur. Büyük ayna çapı kırınım limitini küçültürken, adaptif optik sistemi atmosferik türbülansı gerçek zamanlı olarak telafi eder.'
  },
  'mission:connecta': {
    id: 'mission_connecta',
    title: 'Plan-S Connecta IoT Küpsat Takımyıldızı',
    text: 'Plan-S tarafından geliştirilen Connecta IoT küpsat takımyıldızı, yaklaşık 525 kilometre alçak Dünya yörüngesinden uzak bölgelerdeki sensör verilerini toplar. Kompakt küpsat tasarımında güneş paneli güç bütçesi, kısa yörünge geçiş süresi ve düşük güçlü radyo bağlantı bütçesi birlikte optimize edilir.'
  },
  'mission:gokturk_y': {
    id: 'mission_gokturk_y',
    title: 'Göktürk-Y ve İMECE-2 · Optik + SAR Radar',
    text: 'Yeni nesil Göktürk-Y ve İMECE-2 mimarisi, yüksek çözünürlüklü optik gözlemi Sentetik Açıklıklı Radar yani SAR ile birleştirir. Mikrodalga radar darbeleri gece ve yoğun bulut örtüsünü aşarak yüzeyden yansır; uydunun yörünge hareketinden doğan Doppler frekans kayması sayesinde yüksek çözünürlüklü görüntüler üretilir.'
  }
});

const AUDIO_RATES = Object.freeze([0.85, 1, 1.15]);

/** Computes circular Keplerian orbit parameters around Earth for an altitude in km. */
export function computeOrbitMetrics(altKm) {
  const safeAlt = Math.max(120, Math.min(500000, Number(altKm) || 680));
  const rKm = R_EARTH_KM + safeAlt;
  const rM = rKm * 1000;
  const speedMs = Math.sqrt(MU_EARTH / rM);
  const escapeMs = Math.sqrt((2 * MU_EARTH) / rM);
  const periodSec = 2 * Math.PI * Math.sqrt((rM * rM * rM) / MU_EARTH);
  const gravity = MU_EARTH / (rM * rM);
  return {
    altKm: safeAlt,
    radiusKm: rKm,
    speedKmS: speedMs / 1000,
    escapeKmS: escapeMs / 1000,
    periodSec,
    gravity
  };
}

/** Computes Keplerian elliptical orbit metrics from perigee altitude (km) and eccentricity e. */
export function computeEllipticalOrbitMetrics(perigeeAltKm, eccentricity = 0) {
  const safeP = Math.max(160, Math.min(500000, Number(perigeeAltKm) || 680));
  const e = Math.max(0, Math.min(0.55, Number(eccentricity) || 0));
  const rPerigeeKm = R_EARTH_KM + safeP;
  const semiMajorKm = rPerigeeKm / (1 - e);
  const rApogeeKm = semiMajorKm * (1 + e);
  const apogeeAltKm = rApogeeKm - R_EARTH_KM;
  const aM = semiMajorKm * 1000;
  const rPM = rPerigeeKm * 1000;
  const rAM = rApogeeKm * 1000;
  const periodSec = 2 * Math.PI * Math.sqrt((aM * aM * aM) / MU_EARTH);
  const vPerigeeKmS = Math.sqrt(MU_EARTH * (2 / rPM - 1 / aM)) / 1000;
  const vApogeeKmS = Math.sqrt(MU_EARTH * (2 / rAM - 1 / aM)) / 1000;
  const escapeKmS = Math.sqrt((2 * MU_EARTH) / rPM) / 1000;
  const gPerigee = MU_EARTH / (rPM * rPM);
  const gApogee = MU_EARTH / (rAM * rAM);
  const energyMJkg = -MU_EARTH / (2 * aM) / 1e6;
  return {
    perigeeAltKm: safeP,
    apogeeAltKm,
    eccentricity: e,
    rPerigeeKm,
    rApogeeKm,
    semiMajorKm,
    periodSec,
    vPerigeeKmS,
    vApogeeKmS,
    escapeKmS,
    gPerigee,
    gApogee,
    energyMJkg
  };
}

/** Computes Tsiolkovsky rocket equation propellant mass fraction for Δv (km/s) and Isp (s). */
export function computeTsiolkovskyPropellant(deltaVKmS, ispSec = 340) {
  const dv = Math.max(0, Math.min(20, Number(deltaVKmS) || 0));
  const isp = Math.max(100, Math.min(5000, Number(ispSec) || 340));
  const exhaustVelKmS = (isp * 9.80665) / 1000;
  const massRatio = Math.exp(dv / exhaustVelKmS);
  const propellantPct = (1 - 1 / massRatio) * 100;
  const payloadFractionPct = 100 / massRatio;
  return {
    deltaVKmS: dv,
    ispSec: isp,
    exhaustVelKmS,
    massRatio,
    propellantPct,
    payloadFractionPct
  };
}

/** Evaluates space comms link latency, atmospheric loss, quality, and Doppler-shifted H-α line. */
export function computeCommsLinkMetrics(targetId, bandId, weatherId = 'clear', dopplerVelKmS = 0) {
  const target = COMMS_TARGETS.find((t) => t.id === targetId) || COMMS_TARGETS[1];
  const band = COMMS_BANDS.find((b) => b.id === bandId) || COMMS_BANDS[1];
  const weather = COMMS_WEATHER.some((w) => w.id === weatherId) ? weatherId : 'clear';
  const oneWaySec = target.distKm / C_KM_S;
  const roundTripSec = oneWaySec * 2;
  const weatherLossDb = WEATHER_LOSS_DB[band.id]?.[weather] ?? 0;
  const distPenalty = target.id === 'mars' ? 18 : (target.id === 'moon' ? 8 : (target.id === 'turksat6a' ? 3 : 0));
  const signalQualityPct = Math.max(4, Math.min(100, Math.round(100 - weatherLossDb * 2.8 - distPenalty * 0.6)));
  const linkStatus = signalQualityPct >= 75 ? 'Güçlü' : (signalQualityPct >= 40 ? 'Zayıflamış' : 'Kritik / Kesinti');
  const clampedV = Math.max(-50, Math.min(50, Number(dopplerVelKmS) || 0)); // thousand km/s
  const shiftedLambdaNm = 656.3 * (1 + (clampedV * 1000) / C_KM_S);
  return {
    target,
    band,
    weather,
    oneWaySec,
    roundTripSec,
    weatherLossDb,
    signalQualityPct,
    linkStatus,
    dopplerVelKmS: clampedV,
    shiftedLambdaNm
  };
}

/** Computes comparative free-fall metrics between Earth and another body. */
export function computeDropMetrics(bodyId, heightM = 10, massKg = 60) {
  const body = GRAVITY_BODIES.find((b) => b.id === bodyId) || GRAVITY_BODIES[0];
  const h = Math.max(1, Math.min(200, Number(heightM) || 10));
  const m = Math.max(1, Math.min(500, Number(massKg) || 60));
  const weightEarthN = m * G_EARTH;
  const weightBodyN = m * body.g;
  const timeEarthSec = Math.sqrt((2 * h) / G_EARTH);
  const timeBodySec = body.g > 0 ? Math.sqrt((2 * h) / body.g) : null;
  const impactVelEarthMs = Math.sqrt(2 * G_EARTH * h);
  const impactVelBodyMs = body.g > 0 ? Math.sqrt(2 * body.g * h) : 0;
  const impactEnergyBodyJ = body.g > 0 ? m * body.g * h : 0;
  return {
    body,
    heightM: h,
    massKg: m,
    weightEarthN,
    weightBodyN,
    timeEarthSec,
    timeBodySec,
    impactVelEarthMs,
    impactVelBodyMs,
    impactEnergyBodyJ
  };
}

/** Evaluates a simplified launch impulse test for the miniature mission console. */
export function evaluateLaunchProfile(angleDeg, deltaVKmS) {
  const angle = Math.max(30, Math.min(90, Number(angleDeg) || 68));
  const dv = Math.max(1.5, Math.min(12.0, Number(deltaVKmS) || 8.2));
  const rad = (angle * Math.PI) / 180;
  const verticalFactor = Math.sin(rad);
  const horizontalFactor = Math.cos(rad);
  const effectiveLoss = 1.15; // simplified gravity + drag penalty
  const netV = Math.max(0, dv - effectiveLoss);

  if (dv >= 11.2) {
    return {
      outcome: 'escape',
      label: 'Kaçış Hızına Ulaşıldı',
      detail: 'Araç Dünya’nın kütleçekim kuyusundan kurtulup derin uzay yörüngesine geçer.',
      apogeeKm: 384400,
      maxVisualY: 2.35,
      tone: 'accent'
    };
  }
  const vHoriz = netV * Math.max(0.35, horizontalFactor + (90 - angle) / 180);
  if (dv >= 8.9 && angle >= 40 && angle <= 80 && vHoriz >= 4.2) {
    const apogeeKm = Math.round(240 + (dv - 8.9) * 1650 * verticalFactor);
    return {
      outcome: 'orbit',
      label: 'Yörüngeye Yerleşti',
      detail: `Yatay hız dengesi sağlandı; yaklaşık ${fmtInt(apogeeKm)} km irtifada kararlı alçak yörünge oluştu.`,
      apogeeKm,
      maxVisualY: 2.05,
      tone: 'success'
    };
  }
  const apogeeKm = Math.max(8, Math.round(Math.pow(dv * verticalFactor, 2) * 16.5));
  if (apogeeKm >= 100) {
    return {
      outcome: 'suborbital',
      label: 'Uzay Sınırı Geçildi (Yörünge Altı)',
      detail: `Kármán hattı (100 km) aşıldı (~${fmtInt(apogeeKm)} km), ancak yatay hız yetmediği için araç Dünya’ya döner.`,
      apogeeKm,
      maxVisualY: Math.min(1.85, 0.95 + apogeeKm / 900),
      tone: 'warn'
    };
  }
  return {
    outcome: 'atmosphere',
    label: 'Atmosfer İçinde Geri Düştü',
    detail: `Yaklaşık ${fmtInt(apogeeKm)} km tepe yüksekliğine ulaşıldı. Yörünge için daha yüksek itki (~8,9+ km/s) ve 45°–75° arası açı dene.`,
    apogeeKm,
    maxVisualY: Math.max(0.45, (apogeeKm / 100) * 0.9),
    tone: 'danger'
  };
}

function altToVisualRadius(altKm) {
  const minR = 2.06;
  const maxR = 4.65;
  const clamped = Math.max(150, Math.min(400000, altKm));
  const t = (Math.log10(clamped) - Math.log10(150)) / (Math.log10(400000) - Math.log10(150));
  return minR + Math.max(0, Math.min(1, t)) * (maxR - minR);
}

function fmtNum(val, digits = 2) {
  return Number(val).toFixed(digits).replace('.', ',');
}

function fmtInt(val) {
  return Math.round(Number(val)).toLocaleString('tr-TR');
}

function fmtPeriod(sec) {
  if (sec < 7200) return `${fmtNum(sec / 60, 1)} dk`;
  if (sec < 172800) {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.round((sec % 3600) / 60);
    return `${hrs} sa ${mins} dk`;
  }
  return `${fmtNum(sec / 86400, 1)} gün`;
}

function fmtLightTime(sec) {
  if (sec < 1) return `${Math.round(sec * 1000)} ms`;
  if (sec < 120) return `${fmtNum(sec, 2)} sn`;
  return `${fmtNum(sec / 60, 1)} dk`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function disposeMissionMeshes(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((part) => {
    if (part.geometry) geometries.add(part.geometry);
    const list = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of list) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) textures.add(value);
      }
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const map of textures) map.dispose();
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

const EARTH_LAND_POLYGONS = [
  { pts: [[-165, 65], [-130, 70], [-82, 63], [-60, 46], [-80, 26], [-98, 18], [-112, 28], [-126, 48], [-148, 60]], fill: '#2c6c4d', ridge: '#4f7f58' },
  { pts: [[-80, 10], [-60, 8], [-36, -8], [-46, -28], [-66, -53], [-74, -40], [-81, -6]], fill: '#276546', ridge: '#477652' },
  { pts: [[-52, 61], [-42, 81], [-18, 76], [-32, 62]], fill: '#dbe8f4', ridge: '#f1f5f9' },
  { pts: [[-9, 37], [2, 51], [14, 58], [28, 70], [44, 65], [40, 48], [26, 42], [14, 44], [2, 42]], fill: '#337956', ridge: '#528d64' },
  { pts: [[-16, 16], [-6, 35], [12, 34], [33, 31], [44, 12], [50, 10], [38, -16], [22, -34], [14, -22], [8, 4], [-8, 6]], fill: '#577c4e', ridge: '#8a8c58' },
  { pts: [[26, 41], [44, 65], [105, 73], [168, 66], [142, 48], [122, 38], [120, 22], [102, 10], [92, 22], [78, 8], [67, 25], [52, 26], [36, 36]], fill: '#347152', ridge: '#65855e' },
  { pts: [[114, -22], [136, -12], [153, -26], [146, -38], [120, -34]], fill: '#827c4c', ridge: '#a68c58' }
];

function drawEarthPoly(ctx, pts, W, H) {
  ctx.beginPath();
  pts.forEach(([lon, lat], idx) => {
    const x = ((lon + 180) / 360) * W;
    const y = ((90 - lat) / 180) * H;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function makeEarthTexture(THREE) {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#0a1f3f');
  sea.addColorStop(0.18, '#0b2d52');
  sea.addColorStop(0.5, '#084166');
  sea.addColorStop(0.82, '#0b2d52');
  sea.addColorStop(1, '#0a1f3f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  // Subtle ocean bathymetry bands
  let seed = 17;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 42; i++) {
    const bx = rand() * W;
    const by = 40 + rand() * (H - 80);
    const br = 24 + rand() * 72;
    const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    bg.addColorStop(0, 'rgba(30, 128, 178, 0.14)');
    bg.addColorStop(1, 'rgba(8, 30, 58, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  }

  // Polar ice caps with feathered snow line
  const iceTop = ctx.createLinearGradient(0, 0, 0, 38);
  iceTop.addColorStop(0, 'rgba(236, 245, 255, 0.94)');
  iceTop.addColorStop(1, 'rgba(226, 240, 252, 0)');
  ctx.fillStyle = iceTop; ctx.fillRect(0, 0, W, 38);
  const iceBot = ctx.createLinearGradient(0, H - 38, 0, H);
  iceBot.addColorStop(0, 'rgba(226, 240, 252, 0)');
  iceBot.addColorStop(1, 'rgba(236, 245, 255, 0.94)');
  ctx.fillStyle = iceBot; ctx.fillRect(0, H - 38, W, 38);

  // Faint champagne-gold orbital telemetry graticule
  ctx.strokeStyle = 'rgba(226, 184, 120, 0.10)';
  ctx.lineWidth = 0.9;
  for (let x = 0; x <= W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 64; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Coastal turquoise shelves + continents + mountain relief
  for (const poly of EARTH_LAND_POLYGONS) {
    drawEarthPoly(ctx, poly.pts, W, H);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(42, 168, 188, 0.34)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = poly.fill;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let k = 0; k < 22; k++) {
      const [lon, lat] = poly.pts[k % poly.pts.length];
      const px = ((lon + 180) / 360) * W + (rand() - 0.5) * 90;
      const py = ((90 - lat) / 180) * H + (rand() - 0.5) * 45;
      const r = 10 + rand() * 34;
      const rg = ctx.createRadialGradient(px, py, 1, px, py, r);
      rg.addColorStop(0, poly.ridge);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Sahara, Arabia & Central Asia arid plateaus
  const desertBlobs = [
    [[-10, 28], [28, 30], [32, 16], [-10, 18]],
    [[36, 32], [58, 24], [48, 14], [38, 22]],
    [[56, 44], [96, 44], [92, 34], [58, 34]]
  ];
  for (const d of desertBlobs) {
    drawEarthPoly(ctx, d, W, H);
    ctx.fillStyle = 'rgba(198, 162, 102, 0.58)';
    ctx.fill();
  }
  // Crisp Türkiye highlight with golden-crimson outline
  drawEarthPoly(ctx, [[26, 41.8], [44.5, 41.3], [44.2, 37.1], [35.8, 36.2], [27.2, 36.8]], W, H);
  ctx.fillStyle = '#e11d48';
  ctx.fill();
  ctx.strokeStyle = '#f0c47a';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeEarthRoughnessMap(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  // Smooth specular ocean (dark = low roughness ~0.24), matte continents (bright = ~0.82)
  ctx.fillStyle = '#3d3d3d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d4d4d4';
  for (const poly of EARTH_LAND_POLYGONS) {
    drawEarthPoly(ctx, poly.pts, W, H);
    ctx.fill();
  }
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, W, 18);
  ctx.fillRect(0, H - 18, W, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeEarthNightLightsTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  // Warm golden city-light hubs (lon, lat, radius, intensity)
  const hubs = [
    [29, 41, 7, 1.0], [32.8, 39.9, 6.5, 0.95], [27.1, 38.4, 5, 0.75], [35.3, 37.0, 4.5, 0.65], // Türkiye
    [2.3, 48.8, 9, 0.85], [13.4, 52.5, 8, 0.8], [12.5, 41.9, 7, 0.75], [-0.1, 51.5, 8, 0.85], // Europe
    [37.6, 55.7, 7.5, 0.75], [31.2, 30.0, 7, 0.85], [55.3, 25.2, 6, 0.8], // Moscow, Cairo, Gulf
    [77.2, 28.6, 9, 0.85], [116.4, 39.9, 10, 0.9], [121.5, 31.2, 9.5, 0.9], [139.7, 35.7, 9, 0.95], // Asia
    [-74.0, 40.7, 10, 0.9], [-87.6, 41.8, 8, 0.75], [-118.2, 34.0, 8.5, 0.85], [-46.6, -23.5, 7, 0.7] // Americas
  ];
  for (const [lon, lat, r, alpha] of hubs) {
    const x = ((lon + 180) / 360) * W;
    const y = ((90 - lat) / 180) * H;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, `rgba(255, 214, 138, ${alpha})`);
    g.addColorStop(0.45, `rgba(240, 174, 88, ${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCloudTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 110; i++) {
    const x = rand() * W;
    const y = 26 + rand() * (H - 52);
    const rx = 18 + rand() * 48;
    const ry = 5 + rand() * 14;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(244, 250, 255, 0.48)');
    g.addColorStop(0.55, 'rgba(232, 244, 255, 0.22)');
    g.addColorStop(1, 'rgba(241, 248, 255, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeMoonTexture(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b4bcc8';
  ctx.fillRect(0, 0, W, H);
  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Lunar maria (basalt plains)
  for (let i = 0; i < 24; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 16 + rand() * 44;
    const mg = ctx.createRadialGradient(x, y, 2, x, y, r);
    mg.addColorStop(0, `rgba(74, 84, 100, ${0.32 + rand() * 0.22})`);
    mg.addColorStop(1, 'rgba(74, 84, 100, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // High-detail craters with rim highlights & central shadows
  for (let i = 0; i < 96; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 2.0 + rand() * 11.0;
    ctx.fillStyle = 'rgba(58, 66, 80, 0.42)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(232, 238, 246, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMoonBumpMap(THREE) {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);
  let seed = 109;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 24; i++) { rand(); rand(); rand(); rand(); }
  for (let i = 0; i < 96; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 2.0 + rand() * 11.0;
    const cg = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.15);
    cg.addColorStop(0, '#323232');
    cg.addColorStop(0.75, '#484848');
    cg.addColorStop(0.92, '#d8d8d8');
    cg.addColorStop(1, '#808080');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeAzimuthRingTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;
  ctx.fillStyle = '#0b1526';
  ctx.fillRect(0, 0, 512, 512);

  for (const [r, alpha, lw] of [[242, 0.42, 2], [202, 0.22, 1.2], [156, 0.28, 1.5], [108, 0.22, 1.2]]) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const r1 = major ? 218 : 231;
    const r2 = 242;
    ctx.strokeStyle = major ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeConsoleDeckTexture(THREE, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#18222f');
  g.addColorStop(1, '#101822');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  // Subtle recessed dark-glass keypad zones
  ctx.fillStyle = 'rgba(8, 14, 24, 0.85)';
  ctx.fillRect(24, 42, 210, 174);
  ctx.fillRect(256, 42, 232, 174);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 42, 210, 174);
  ctx.strokeRect(256, 42, 232, 174);
  // Illuminated flight-control tactile switches
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const lit = (row + col) % 4 === 0;
      ctx.fillStyle = lit ? accentHex : 'rgba(100, 116, 139, 0.34)';
      ctx.fillRect(38 + col * 37, 62 + row * 36, 26, 20);
    }
  }
  // Right status telemetry strip
  ctx.fillStyle = accentHex;
  ctx.fillRect(272, 62, 198, 6);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.fillRect(272, 90 + i * 28, 120 + (i % 2) * 52, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawConsoleScreenCanvas(canvas, ctx, { title, subtitle, accent, kind }, liveData = null) {
  ctx.save();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#09172a');
  bg.addColorStop(1, '#040b16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 24; x < 512; x += 32) { ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, 236); ctx.stroke(); }
  for (let y = 56; y < 236; y += 28) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(492, y); ctx.stroke(); }

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 5);
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(title, 22, 36);
  ctx.font = '600 13px ui-monospace, monospace';
  ctx.fillStyle = accent;
  ctx.fillText(subtitle, 22, 58);

  if (kind === 'launch') {
    const angle = liveData?.launchAngle ?? 64;
    const dv = liveData?.launchDv ?? 9.2;
    const res = liveData?.launchResult || evaluateLaunchProfile(angle, dv);
    const col = res.tone === 'success' ? '#34d399' : (res.tone === 'accent' ? '#38bdf8' : (res.tone === 'warn' ? '#fbbf24' : '#fb7185'));
    // Kármán line reference
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(24, 152); ctx.lineTo(488, 152); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const tiltFactor = (90 - angle) / 60;
    const peakY = Math.max(76, 208 - Math.min(130, res.maxVisualY * 56));
    const endX = res.outcome === 'atmosphere' || res.outcome === 'suborbital' ? 250 + tiltFactor * 180 : 476;
    ctx.moveTo(36, 214);
    ctx.quadraticCurveTo(36 + (endX - 36) * 0.42, peakY, endX, res.outcome === 'atmosphere' || res.outcome === 'suborbital' ? 214 : Math.max(82, peakY + 18));
    ctx.stroke();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`AÇI: ${angle}°   Δv: ${fmtNum(dv, 1)} km/s`, 28, 92);
    ctx.fillText(`TEPE: ${fmtInt(res.apogeeKm)} km   KÁRMÁN: 100 km`, 28, 114);
    ctx.fillStyle = col;
    ctx.fillText(res.label.toUpperCase(), 28, 236);
  } else if (kind === 'comms') {
    const link = liveData?.commsLink || computeCommsLinkMetrics('turksat6a', 'microwave', 'clear', 0);
    const grad = ctx.createLinearGradient(28, 0, 484, 0);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.35, '#f59e0b');
    grad.addColorStop(0.65, '#34d399');
    grad.addColorStop(1, '#a78bfa');
    ctx.fillStyle = grad;
    ctx.fillRect(28, 78, 456, 18);
    ctx.strokeStyle = link.band.colorHex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const dopplerScale = 1 + link.dopplerVelKmS * 0.012;
    const baseFreq = link.band.id === 'optical' ? 0.14 : (link.band.id === 'microwave' ? 0.09 : 0.05);
    const phase = (liveData?.simTime || 0) * 3.5;
    for (let x = 28; x <= 484; x += 3) {
      const y = 160 + Math.sin(x * baseFreq * dopplerScale - phase) * (10 + (link.signalQualityPct / 100) * 20);
      if (x === 28) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${link.target.label.toUpperCase()} · PING ${fmtLightTime(link.roundTripSec)}`, 28, 212);
    ctx.fillStyle = link.signalQualityPct >= 75 ? '#34d399' : (link.signalQualityPct >= 40 ? '#fbbf24' : '#fb7185');
    ctx.fillText(`KALİTE: %${link.signalQualityPct}  (-${fmtNum(link.weatherLossDb, 1)} dB)  H-α: ${fmtNum(link.shiftedLambdaNm, 1)} nm`, 28, 234);
  } else if (kind === 'power') {
    const outW = liveData?.solarOutW ?? 1020;
    const eclipse = Boolean(liveData?.eclipse);
    const body = liveData?.dropBody || GRAVITY_BODIES[0];
    const solarAngle = liveData?.solarAngle ?? 18;
    const bars = [15, 30, 45, 60, 75, 88];
    bars.forEach((deg, i) => {
      const active = !eclipse && Math.abs(deg - solarAngle) < 12;
      const h = eclipse ? 8 : Math.max(12, Math.round(Math.cos((deg * Math.PI) / 180) * 108));
      ctx.fillStyle = active ? '#34d399' : (eclipse ? 'rgba(244,63,94,0.45)' : 'rgba(16, 185, 129, 0.45)');
      ctx.fillRect(34 + i * 44, 198 - h, 30, h);
    });
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fillRect(306, 86, 180, 112);
    ctx.strokeStyle = 'rgba(16,185,129,0.45)';
    ctx.strokeRect(306, 86, 180, 112);
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillStyle = eclipse ? '#fb7185' : '#34d399';
    ctx.fillText(eclipse ? 'TUTULMA · BATARYA' : `GÜÇ: ${fmtInt(outW)} W`, 320, 116);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`AÇI: ${solarAngle}°`, 320, 144);
    ctx.fillText(`DÜŞÜŞ: ${body.label}`, 320, 172);
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Güneş Paneli Verimi  |  ${body.label} Çekimi: ${fmtNum(body.g, 2)} m/s²`, 28, 232);
  } else {
    const activeMission = liveData?.activeMissionId || 'imece';
    const activeIdx = Math.max(0, TUA_MISSIONS.findIndex((m) => m.id === activeMission));
    const startIdx = Math.max(0, Math.min(TUA_MISSIONS.length - 4, activeIdx - 1));
    const visible = TUA_MISSIONS.slice(startIdx, startIdx + 4);
    visible.forEach((m, i) => {
      const y = 80 + i * 40;
      const sel = m.id === activeMission;
      const col = m.accent || '#38bdf8';
      ctx.fillStyle = sel ? 'rgba(56, 189, 248, 0.22)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fillRect(24, y, 464, 32);
      if (sel) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(24, y, 464, 32);
      }
      ctx.fillStyle = col;
      ctx.fillRect(24, y, sel ? 10 : 6, 32);
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      const shortTitle = m.title.length > 26 ? `${m.title.slice(0, 25)}…` : m.title;
      ctx.fillText(shortTitle.toUpperCase(), 42, y + 21);
      ctx.font = '600 12px ui-monospace, monospace';
      ctx.fillStyle = col;
      const shortBadge = m.badge.split('·').slice(0, 2).join('·').trim();
      ctx.fillText(shortBadge, 326, y + 21);
    });
  }

  const sheen = ctx.createLinearGradient(0, 0, 260, 180);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 254);
  ctx.restore();
}

function makeScreenTexture(THREE, spec) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  drawConsoleScreenCanvas(c, ctx, spec, null);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return { tex, canvas: c, ctx, spec };
}

function makeOrbitRing(THREE, radius, colorHex, opacity = 0.65, tube = 0.018) {
  const geo = new THREE.TorusGeometry(radius, tube, 8, 96);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function makeMiniSatellite(THREE, { bodyColor = 0xfbbf24, wingSpan = 0.72, scale = 1, hasDish = false, dishColor = 0xe2e8f0 } = {}) {
  const g = new THREE.Group();
  const bus = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.72, roughness: 0.28 })
  );
  g.add(bus);

  const wingGeo = new THREE.BoxGeometry(wingSpan * 0.5, 0.015, 0.18);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    metalness: 0.5,
    roughness: 0.25
  });
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.x = -(0.11 + wingSpan * 0.25);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.x = 0.11 + wingSpan * 0.25;
  g.add(leftWing, rightWing);

  if (hasDish) {
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.03, 0.05, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: dishColor, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.3 })
    );
    dish.rotation.x = Math.PI / 2;
    dish.position.z = 0.13;
    g.add(dish);
  }
  g.scale.setScalar(scale);
  return g;
}

export const TUA_QUESTS = Object.freeze([
  {
    id: 'imece-orbit',
    station: 'orbit',
    title: 'İMECE Yörünge Ayarı',
    hint: 'Yörünge irtifasını 640–720 km aralığına getir (LEO ~7,5 km/s).'
  },
  {
    id: 'turksat-geo',
    station: 'orbit',
    title: 'Türksat 6A Kilidi',
    hint: 'Yörünge irtifasını 35.000–36.500 km aralığına ayarla (~23,93 sa).'
  },
  {
    id: 'first-orbit-launch',
    station: 'launch',
    title: 'Kararlı Yörünge Fırlatması',
    hint: 'Fırlatma konsolunda yörüngeye yerleşen bir profille roketi ateşle.'
  },
  {
    id: 'mars-ping',
    station: 'comms',
    title: 'Mars Derin Uzay Ping’i',
    hint: 'Haberleşmede hedefi Mars yapıp sinyal gönder.'
  },
  {
    id: 'moon-drop',
    station: 'power',
    title: 'Ay’da Serbest Düşüş',
    hint: 'Gezegenlerde g sekmesinde Ay’ı seçip düşüş tüpünü başlat.'
  },
  {
    id: 'hohmann-transfer',
    station: 'orbit',
    title: 'Hohmann Transferi',
    hint: 'Yörünge Masası’nda LEO → GEO Hohmann transferini başlat.'
  },
  {
    id: 'eva-thermal',
    exhibit: 'eva',
    title: 'EVA Termal & Vizör Testi',
    hint: 'EVA Uzay Giysisi sergisinde vizör veya termal ortam testini çalıştır.'
  },
  {
    id: 'telescope-ir',
    exhibit: 'telescope',
    title: 'Kızılötesi Işın Analizi',
    hint: 'Uzay Teleskobu sergisinde ışın yolunu veya spektrum filtresini değiştir.'
  }
]);

function createTuaSfx() {
  let ctx = null;
  let enabled = false;
  function ensureCtx() {
    if (!enabled || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
    return ctx;
  }
  function tone(freq, endFreq, dur, gainPeak = 0.05, type = 'sine', delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  return {
    isEnabled: () => enabled,
    setEnabled(next) { enabled = Boolean(next); if (enabled) ensureCtx(); },
    tick: () => tone(520, 680, 0.055, 0.03, 'triangle'),
    countdown: () => tone(660, 660, 0.09, 0.04, 'sine'),
    launch: (ok) => {
      tone(110, ok ? 260 : 85, 0.55, 0.065, 'sawtooth');
      tone(220, ok ? 440 : 140, 0.4, 0.03, 'triangle', 0.08);
    },
    ping: () => {
      tone(980, 1420, 0.14, 0.045, 'sine');
      tone(1420, 1080, 0.18, 0.025, 'sine', 0.22);
    },
    drop: () => tone(420, 180, 0.24, 0.035, 'triangle'),
    questDone: () => {
      tone(523.25, 523.25, 0.12, 0.045, 'triangle', 0);
      tone(659.25, 659.25, 0.12, 0.045, 'triangle', 0.1);
      tone(783.99, 783.99, 0.22, 0.05, 'triangle', 0.2);
    },
    suspend() {
      if (ctx && ctx.state === 'running') ctx.suspend?.().catch?.(() => {});
    },
    dispose() {
      if (ctx) { ctx.close?.().catch?.(() => {}); ctx = null; }
    }
  };
}

export function createTuaMissionCenter3D({
  hostEl,
  getSims,
  onSelectSim,
  onExit,
  getCurriculumLabel,
  getCompletedQuests,
  onCompleteQuest
}) {
  let openState = false;
  let webglReady = false;
  let contextLost = false;
  let animId = 0;

  let overlayEl = null;
  let canvasEl = null;
  let panelEl = null;
  let statusEl = null;
  let pinsLayerEl = null;
  let questPopEl = null;
  let toastEl = null;
  let toastTimer = 0;
  let questsOpen = false;
  const completedQuests = new Set(Array.isArray(getCompletedQuests?.()) ? getCompletedQuests() : []);
  const sfx = createTuaSfx();
  let captionBarEl = null;
  let audioEl = null;
  let audioVoice = 'emel';
  let audioRateIdx = 1;
  let audioMode = 'mp3';
  let isSpeaking = false;
  let speakingItemId = null;
  let speakSeq = 0;
  let speechStartMs = 0;
  let speechEstMs = 0;
  let speechCharRatio = -1;
  let guidedTourActive = false;
  let tourQueue = [];
  let guidedTourTimer = null;
  let telemetryCanvas = null;
  let telemetryCtx = null;
  let telemetryTex = null;
  let telemetryDirty = true;
  let telemetryTimer = 0;
  const stationPins = new Map();

  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let raycaster = null;
  let clock = null;
  let resizeObs = null;
  let vpW = 0;
  let vpH = 0;

  let activeStationId = 'orbit';
  let hoveredStationId = null;
  let simPaused = false;
  let simSpeed = 1;
  let simTime = 0;
  let tourBarEl = null;
  let metStartMs = Date.now();
  const consoleScreens = new Map();
  const conduitMats = new Map();

  // Interactive station states
  const state = {
    orbitPreset: 'turksat6a',
    altKm: 35786,
    orbitEcc: 0,
    orbitInc: 0,
    showOrbitVectors: true,
    showEarthShadow: false,
    showLagrange: false,
    keplerSamples: [],
    launchAngle: 64,
    launchDv: 9.2,
    massRatio: 15.8,
    exhaustVelKmS: 3.33,
    stageSeparated: false,
    launchActive: false,
    launchProgress: 0,
    launchCountdown: 0,
    launchResult: null,
    commsTarget: 'turksat6a',
    commsBand: 'microwave',
    commsWeather: 'clear',
    commsPingActive: false,
    commsPingT: 0,
    dopplerVelKmS: 0,
    powerTab: 'solar',
    solarAngle: 18,
    solarIntensity: 90,
    eclipse: false,
    gravityBody: 'moon',
    massKg: 60,
    dropHeightM: DROP_HEIGHT_M,
    dropActive: false,
    dropElapsed: 0,
    activeMissionId: 'imece',
    cleanView: false,
    crisisActive: false,
    goNoGo: { fido: false, eecom: false, telem: false, capcom: false }
  };

  // Animated 3D references
  let earthPivot = null;
  let earthClouds = null;
  let earthShadowCone = null;
  let ankaraBeaconHalo = null;
  let ankaraUplinkLine = null;
  let overheadHoloRing = null;
  let imecePivot = null;
  let turksatPivot = null;
  let downlinkCone = null;
  let moonPivot = null;
  let customOrbitPlane = null;
  let customRing = null;
  let customPivot = null;
  let customSat = null;
  let customOrbitAngle = 0;
  let customPeriMarker = null;
  let customApoMarker = null;
  let orbitVectorsGroup = null;
  let velArrowShaft = null;
  let velArrowHead = null;
  let gravArrowShaft = null;
  let gravArrowHead = null;
  let customTrailLine = null;
  const customTrailPts = [];
  let lagrangeGroup = null;
  let launchRocket = null;
  let launchBoosterStage = null;
  let launchFlame = null;
  let launchLight = null;
  let launchTrajectoryMesh = null;
  let launchKarmanRing = null;
  let launchMountRef = null;
  let currentHallMood = 'nominal';
  const exhaustPuffs = [];
  let launchPadOriginY = 1.18;
  let commsDishHead = null;
  let commsTargetYaw = -0.25;
  let commsTargetElev = 0.14;
  let commsWaveLine = null;
  let commsUplinkArc = null;
  let commsUplinkPulse = null;
  const rfPulses = [];
  let rfPulseMat = null;
  let solarWingPivot = null;
  let solarLampLight = null;
  let solarLampBulb = null;
  let solarBeamCone = null;
  let eclipseDisc = null;
  let batteryBarMesh = null;
  let dropBallEarth = null;
  let dropBallOther = null;
  let impactRingEarth = null;
  let impactRingOther = null;
  let impactFlashEarth = 0;
  let impactFlashOther = 0;
  let missionHoloPivot = null;
  const missionHoloModels = new Map();
  let hallHemiLight = null;
  let hallKeyLight = null;
  let hallRimLight = null;
  let hallEarthSpot = null;
  let hallGalleryFillL = null;
  let hallGalleryFillR = null;
  const hallOverheadMats = [];
  const DROP_TOP_Y = 2.48;
  const DROP_BOT_Y = 1.16;

  const pickMeshes = [];
  const consoleBeacons = new Map();
  const consoleAnchors = new Map();
  let projVec = null;
  let postComposer = null;
  let tuaExhibits = null;
  let gameEnhancer = null;
  let activeExhibitId = null;
  let hohmannGroup = null;
  let hohmannShip = null;
  let hohmannFlame = null;
  let hohmannActive = false;
  let hohmannPhase = 0;
  let hohmannA = 2.6;
  let hohmannB = 2.4;
  let hohmannC = 0.5;
  const pressedKeys = new Set();
  let walkFwdVec = null;
  let walkRightVec = null;
  let walkStepAccum = 0;

  const camTween = {
    active: false,
    startPos: null,
    endPos: null,
    startTarget: null,
    endTarget: null,
    t: 0,
    dur: 0.72
  };
  let ptrDownX = 0;
  let ptrDownY = 0;
  let ptrMoved = false;

  function getSimByCodeMap() {
    const all = typeof getSims === 'function' ? (getSims() || []) : [];
    return new Map(all.map((s) => [s.code, s]));
  }

  function flyTo(posArr, targetArr, dur = 0.72) {
    if (!camera || !controls) return;
    if (prefersReducedMotion()) {
      camera.position.set(...posArr);
      controls.target.set(...targetArr);
      updateRoomCamera();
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

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('section');
    overlayEl.id = 'tuaMissionOverlay';
    overlayEl.className = 'tua3d-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'Türkiye Uzay Ajansı Görev Kontrol Merkezi');

    overlayEl.innerHTML = `
      <canvas class="tua3d-canvas" aria-label="TUA Görev Kontrol Merkezi sahnesi"></canvas>
      <div class="tua3d-pins" aria-hidden="false"></div>

      <header class="tua3d-topbar">
        <div class="tua3d-brand">
          <span class="tua3d-crest" aria-hidden="true"><svg width="27" height="24" viewBox="0 0 28 24" fill="none"><circle cx="14" cy="12" r="6" stroke="currentColor" stroke-width="1.4"/><ellipse cx="14" cy="12" rx="12" ry="4.1" transform="rotate(-27 14 12)" stroke="currentColor" stroke-width="1.4"/><circle cx="23" cy="6.4" r="1.7" fill="currentColor"/></svg></span>
          <div class="tua3d-brand-text">
            <strong>Görev Kontrol Merkezi</strong>
            <span>Türkiye Uzay Ajansı</span>
          </div>
        </div>
        <nav class="tua3d-nav" role="tablist" aria-label="Komuta odası istasyonları">
          <button type="button" class="tua3d-tab" data-tua-station="overview" role="tab" aria-selected="false">Salon</button>
          ${STATIONS.map((s) => `
            <button type="button" class="tua3d-tab" data-tua-station="${s.id}" role="tab" aria-selected="false" style="--st-accent:${s.accent}" title="${escapeHtml(s.label)} (${s.key})">${escapeHtml(s.short)}</button>
          `).join('')}
          <span class="tua3d-nav-sep" aria-hidden="true"></span>
          <button type="button" class="tua3d-tab tua3d-tab-ex" data-tua-exhibit="flight" style="--st-accent:#e2b878" title="Uçuş Komuta Konsolu (F)">Komuta</button>
          <button type="button" class="tua3d-tab tua3d-tab-ex" data-tua-exhibit="orrery" style="--st-accent:#f59e0b" title="Güneş Sistemi (6)">Güneş</button>
          <button type="button" class="tua3d-tab tua3d-tab-ex" data-tua-exhibit="eva" style="--st-accent:#e2b878" title="EVA Uzay Giysisi (7)">EVA</button>
          <button type="button" class="tua3d-tab tua3d-tab-ex" data-tua-exhibit="rover" style="--st-accent:#a78bfa" title="AYAP-1 Ay Aracı (8)">AYAP-1</button>
          <button type="button" class="tua3d-tab tua3d-tab-ex" data-tua-exhibit="telescope" style="--st-accent:#34d399" title="Uzay Teleskobu (9)">Teleskop</button>
        </nav>
        <div class="tua3d-top-actions">
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSpeak" aria-pressed="false" title="Bulunulan bölümün doğal sesli anlatımını dinle (N)">Dinle</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaTour" aria-pressed="false" title="Doğal sesli rehberli turu başlat (T)">Sesli Tur</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaQuests" aria-expanded="false" aria-controls="tuaQuestPopover" title="Komuta odası görevleri">Görev 0/${TUA_QUESTS.length}</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaAudio" aria-pressed="false" title="Hafif roket, ping ve görev ses efektleri">Ses: Kapalı</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSimToggle" aria-pressed="false" title="Yörünge hareketini duraklat / başlat (Boşluk)">Duraklat</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSimSpeed" title="Yörünge zaman ölçeğini değiştir">1×</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaCleanView" aria-pressed="false" title="Akıllı Tahta / Temiz Görünüm (H)">Tahta</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSnapshot" title="Sahne Ekran Görüntüsü Al (PNG)">PNG</button>
          <button type="button" class="tua3d-exit-btn" id="btnTuaExit" title="Lise Kampüsüne veya Ana Sayfaya Dön (Esc)">← Kampüse Dön</button>
        </div>
      </header>
      <button type="button" class="tua3d-clean-restore" id="btnTuaExitClean" hidden title="Arayüzü Geri Getir (H)">Arayüzü Göster (H)</button>

      <div class="tua3d-quest-pop" id="tuaQuestPopover" role="region" aria-label="TUA Görev Listesi" hidden></div>
      <div class="tua3d-tour-bar" id="tuaTourBar" role="region" aria-label="Rehberli Tur Kontrolü" hidden></div>
      <div class="tua3d-toast" id="tuaToast" role="status" hidden></div>
      <div class="tua3d-caption-bar" id="tuaCaptionBar" role="region" aria-label="Sesli Anlatım Altyazısı" hidden></div>

      <aside class="tua3d-panel" id="tuaStationPanel" aria-label="İstasyon kontrol paneli"></aside>

      <div class="tua3d-status" id="tuaStatusSr" role="status" aria-live="polite"></div>
      <div class="tua3d-hint">WASD: Gez · 1–5: İstasyon · 6–9/F: Sergi &amp; Komuta · L: Lagrange · H: Tahta · N: Dinle · Esc: Çık</div>
    `;

    hostEl.appendChild(overlayEl);
    canvasEl = overlayEl.querySelector('.tua3d-canvas');
    panelEl = overlayEl.querySelector('#tuaStationPanel');
    statusEl = overlayEl.querySelector('#tuaStatusSr');
    captionBarEl = overlayEl.querySelector('#tuaCaptionBar');
    pinsLayerEl = overlayEl.querySelector('.tua3d-pins');
    questPopEl = overlayEl.querySelector('#tuaQuestPopover');
    tourBarEl = overlayEl.querySelector('#tuaTourBar');
    toastEl = overlayEl.querySelector('#tuaToast');

    stationPins.clear();
    for (const s of STATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tua3d-pin';
      btn.dataset.stationId = s.id;
      btn.style.setProperty('--st-accent', s.accent);
      btn.innerHTML = `<span class="tua3d-pin-dot"></span><span>${escapeHtml(s.short)}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusStation(s.id);
      });
      pinsLayerEl.appendChild(btn);
      stationPins.set(s.id, btn);
    }
    const extraPinSpecs = [
      { id: 'flight', label: 'Uçuş Komuta', accent: '#e2b878' },
      { id: 'orrery', label: 'Güneş Sistemi', accent: '#f59e0b' },
      { id: 'eva', label: 'EVA Giysisi', accent: '#e2b878' },
      { id: 'rover', label: 'AYAP-1 Ay Aracı', accent: '#a78bfa' },
      { id: 'telescope', label: 'Uzay Teleskobu', accent: '#34d399' }
    ];
    for (const ex of extraPinSpecs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tua3d-pin';
      btn.dataset.exhibitId = ex.id;
      btn.style.setProperty('--st-accent', ex.accent);
      btn.innerHTML = `<span class="tua3d-pin-dot"></span><span>${escapeHtml(ex.label)}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusExtraExhibit(ex.id);
      });
      pinsLayerEl.appendChild(btn);
      stationPins.set(`ex:${ex.id}`, btn);
    }

    overlayEl.querySelectorAll('[data-tua-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.tuaStation;
        sfx.tick();
        stopAudio(true);
        if (id === 'overview') focusOverview();
        else focusStation(id);
      });
    });
    overlayEl.querySelectorAll('[data-tua-exhibit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.tick();
        stopAudio(true);
        focusExtraExhibit(btn.dataset.tuaExhibit);
      });
    });
    overlayEl.querySelector('#btnTuaSpeak')?.addEventListener('click', () => {
      toggleSpeakCurrent();
    });
    overlayEl.querySelector('#btnTuaTour')?.addEventListener('click', () => {
      toggleGuidedTour();
    });
    overlayEl.querySelector('#btnTuaQuests')?.addEventListener('click', () => toggleQuestsPopover());
    overlayEl.querySelector('#btnTuaAudio')?.addEventListener('click', () => {
      sfx.setEnabled(!sfx.isEnabled());
      gameEnhancer?.foley?.setEnabled?.(sfx.isEnabled());
      syncAudioUI();
      if (sfx.isEnabled()) sfx.tick();
      announce(sfx.isEnabled() ? 'Komuta odası ses efektleri açıldı.' : 'Komuta odası ses efektleri kapatıldı.');
    });
    overlayEl.querySelector('#btnTuaExit')?.addEventListener('click', () => close(true));
    overlayEl.querySelector('#btnTuaSimToggle')?.addEventListener('click', toggleSimPaused);
    overlayEl.querySelector('#btnTuaSimSpeed')?.addEventListener('click', cycleSimSpeed);
    overlayEl.querySelector('#btnTuaCleanView')?.addEventListener('click', () => toggleCleanView());
    overlayEl.querySelector('#btnTuaExitClean')?.addEventListener('click', () => toggleCleanView(false));
    overlayEl.querySelector('#btnTuaSnapshot')?.addEventListener('click', () => captureSnapshot());
  }

  function toggleCleanView(force) {
    state.cleanView = typeof force === 'boolean' ? force : !state.cleanView;
    if (overlayEl) {
      overlayEl.classList.toggle('tua3d-clean-view', state.cleanView);
      const btn = overlayEl.querySelector('#btnTuaCleanView');
      if (btn) btn.setAttribute('aria-pressed', state.cleanView ? 'true' : 'false');
      const restore = overlayEl.querySelector('#btnTuaExitClean');
      if (restore) restore.hidden = !state.cleanView;
    }
    sfx.tick();
    announce(state.cleanView ? 'Akıllı tahta temiz görünümü açıldı. Çıkmak için H tuşuna basın.' : 'Kontrol arayüzü geri yüklendi.');
  }

  function captureSnapshot() {
    if (!renderer || !scene || !camera) return;
    try {
      if (postComposer && postComposer.isEnabled?.()) postComposer.render();
      else renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `tua-gorev-kontrol-${stamp}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      sfx.tick();
      showToast('Ekran görüntüsü PNG olarak kaydedildi.');
    } catch {
      showToast('Ekran görüntüsü alınamadı.');
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) toastEl.hidden = true; }, 3200);
  }

  function getCurrentNarrationKey() {
    if (activeExhibitId) return `ex:${activeExhibitId}`;
    if (activeStationId && TUA_NARRATIONS[activeStationId]) return activeStationId;
    return 'overview';
  }

  function getNarrationEntry(itemId) {
    return TUA_NARRATIONS[itemId] || TUA_NARRATIONS.overview;
  }

  function focusTourStop(targetId) {
    if (targetId === 'overview') focusOverview();
    else if (String(targetId).startsWith('ex:')) focusExtraExhibit(targetId.slice(3));
    else focusStation(targetId);
  }

  function updateAudioUI() {
    const speakBtn = overlayEl?.querySelector('#btnTuaSpeak');
    if (speakBtn) {
      speakBtn.textContent = isSpeaking ? 'Durdur' : 'Dinle';
      speakBtn.classList.toggle('active', isSpeaking);
      speakBtn.setAttribute('aria-pressed', String(isSpeaking));
    }
    const tourBtn = overlayEl?.querySelector('#btnTuaTour');
    if (tourBtn) {
      tourBtn.textContent = guidedTourActive ? 'Turu Durdur' : 'Sesli Tur';
      tourBtn.classList.toggle('active', guidedTourActive);
      tourBtn.setAttribute('aria-pressed', String(guidedTourActive));
    }
    if (!captionBarEl) return;
    const entry = speakingItemId ? getNarrationEntry(speakingItemId) : null;
    captionBarEl.hidden = !isSpeaking || !entry;
    captionBarEl.classList.toggle('speaking', isSpeaking);
    if (!isSpeaking || !entry) return;
    const voiceLabel = audioVoice === 'ahmet' ? 'Ahmet (Doğal)' : 'Ekin (Doğal)';
    const rateVal = AUDIO_RATES[audioRateIdx] || 1;
    const rateLbl = `${String(rateVal).replace('.', ',')}×`;
    const tourIdx = TOUR_STEPS.findIndex((s) => s.target === speakingItemId);
    const stepTag = guidedTourActive
      ? (speakingItemId === 'overview' ? `Giriş · ${TOUR_STEPS.length} Durak` : `Durak ${tourIdx + 1}/${TOUR_STEPS.length}`)
      : (audioMode === 'mp3' ? 'Doğal Ses' : 'Tarayıcı Sesi');
    captionBarEl.innerHTML = `
      <div class="tua3d-cap-head">
        <img class="tua3d-guide-avatar" src="${escapeHtml(resolveTuaAssetUrl('assets/ekin_avatar.webp'))}?v=9.46.159" alt="Sesli rehber" decoding="async" />
        <div class="tua3d-eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        <div class="tua3d-cap-meta">
          <strong class="tua3d-cap-title">${escapeHtml(entry.title)}</strong>
          <span class="tua3d-cap-tag">${escapeHtml(stepTag)}</span>
        </div>
        <div class="tua3d-cap-actions">
          <button type="button" class="tua3d-cap-btn tua3d-cap-voice" id="btnTuaCapVoice" title="Ses rehberini değiştir (Ekin / Ahmet)">${escapeHtml(voiceLabel)}</button>
          <button type="button" class="tua3d-cap-btn" id="btnTuaCapRate" title="Anlatım hızını değiştir">${rateLbl}</button>
          <button type="button" class="tua3d-cap-btn" id="btnTuaCapPrev" title="Önceki Durak" aria-label="Önceki Durak">◀</button>
          <button type="button" class="tua3d-cap-btn" id="btnTuaCapStop" title="Anlatımı Durdur" aria-label="Anlatımı Durdur">⏸</button>
          <button type="button" class="tua3d-cap-btn" id="btnTuaCapNext" title="Sonraki Durak" aria-label="Sonraki Durak">▶</button>
        </div>
      </div>
      <p class="tua3d-cap-text">${escapeHtml(entry.text)}</p>
      <div class="tua3d-cap-track" id="tuaCaptionTrack" title="Anlatım içinde atlamak için tıklayın">
        <div class="tua3d-cap-fill" id="tuaCaptionFill"></div>
      </div>
    `;
    captionBarEl.querySelector('#btnTuaCapVoice')?.addEventListener('click', () => cycleVoice());
    captionBarEl.querySelector('#btnTuaCapRate')?.addEventListener('click', () => cycleRate());
    captionBarEl.querySelector('#btnTuaCapPrev')?.addEventListener('click', () => stepTourStop(-1));
    captionBarEl.querySelector('#btnTuaCapStop')?.addEventListener('click', () => stopAudio(true));
    captionBarEl.querySelector('#btnTuaCapNext')?.addEventListener('click', () => stepTourStop(1));
    captionBarEl.querySelector('#tuaCaptionTrack')?.addEventListener('click', (ev) => {
      if (audioMode !== 'mp3' || !audioEl || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
      const rect = ev.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      audioEl.currentTime = ratio * audioEl.duration;
      updateCaptionProgress();
    });
  }

  function updateCaptionProgress() {
    if (!isSpeaking || !captionBarEl) return;
    let progress = 0;
    if (audioMode === 'mp3' && audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
      progress = Math.max(0, Math.min(1, audioEl.currentTime / audioEl.duration));
    } else {
      const elapsedRatio = speechEstMs > 0 ? (performance.now() - speechStartMs) / speechEstMs : 0;
      progress = Math.max(speechCharRatio >= 0 ? speechCharRatio : 0, elapsedRatio);
      progress = Math.max(0, Math.min(0.99, progress));
    }
    const fillEl = captionBarEl.querySelector('#tuaCaptionFill');
    if (fillEl) fillEl.style.width = `${(progress * 100).toFixed(1)}%`;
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
    const key = TUA_NARRATIONS[itemId] ? itemId : 'overview';
    const entry = getNarrationEntry(key);
    stopAudio(false);
    const seq = ++speakSeq;
    isSpeaking = true;
    speakingItemId = key;
    audioMode = 'mp3';
    updateAudioUI();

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
        const spoken = toSpokenTurkish(entry.text || entry.title);
        const rate = AUDIO_RATES[audioRateIdx] || 1;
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

    if (entry.noMp3) {
      fallbackWebSpeech();
      return;
    }
    try {
      if (!audioEl) audioEl = new Audio();
      audioEl.src = resolveTuaAudioUrl(audioVoice, entry.id || key);
      audioEl.playbackRate = AUDIO_RATES[audioRateIdx] || 1;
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
    const targetId = getCurrentNarrationKey();
    if (isSpeaking && speakingItemId === targetId) {
      stopAudio(true);
      announce('Sesli anlatım durduruldu.');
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
    showToast(`Anlatım hızı: ${String(rate).replace('.', ',')}×`);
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

  function stepTourStop(delta) {
    const wasSpeaking = isSpeaking;
    const wasTour = guidedTourActive;
    const curKey = getCurrentNarrationKey();
    const total = TOUR_STEPS.length;
    const curIdx = TOUR_STEPS.findIndex((s) => s.target === curKey);
    const nextIdx = curIdx < 0 ? (delta > 0 ? 0 : total - 1) : (curIdx + delta + total) % total;
    const nextTarget = TOUR_STEPS[nextIdx].target;
    if (guidedTourTimer) { clearTimeout(guidedTourTimer); guidedTourTimer = null; }
    if (wasTour) {
      const ordered = [...TOUR_STEPS.slice(nextIdx + 1), ...TOUR_STEPS.slice(0, nextIdx)].map((s) => s.target);
      tourQueue = ordered;
    }
    focusTourStop(nextTarget);
    if (wasSpeaking || wasTour) {
      speakItem(nextTarget, wasTour ? () => { if (guidedTourActive) scheduleNextTourStop(); } : null);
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
        showToast('Sesli rehberli tur tamamlandı.');
        return;
      }
      const nextId = tourQueue.shift();
      focusTourStop(nextId);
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
    const ids = TOUR_STEPS.map((s) => s.target);
    const curKey = getCurrentNarrationKey();
    const voiceName = audioVoice === 'emel' ? 'Ekin' : 'Ahmet';
    if (curKey === 'overview') {
      tourQueue = [...ids];
      guidedTourActive = true;
      updateAudioUI();
      showToast(`Sesli rehberli tur başladı (${voiceName} Doğal Ses)`);
      speakItem('overview', () => {
        if (guidedTourActive) scheduleNextTourStop();
      });
      return;
    }
    const startIdx = Math.max(0, ids.indexOf(curKey));
    const ordered = [...ids.slice(startIdx), ...ids.slice(0, startIdx)];
    const firstId = ordered.shift();
    tourQueue = ordered;
    guidedTourActive = true;
    focusTourStop(firstId);
    updateAudioUI();
    showToast(`Sesli rehberli tur başladı (${voiceName} Doğal Ses)`);
    speakItem(firstId, () => {
      if (guidedTourActive) scheduleNextTourStop();
    });
  }

  function syncAudioUI() {
    const btn = overlayEl?.querySelector('#btnTuaAudio');
    if (!btn) return;
    const on = sfx.isEnabled();
    btn.textContent = on ? 'Ses: Açık' : 'Ses: Kapalı';
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  }

  function syncQuestUI() {
    const done = completedQuests.size;
    const total = TUA_QUESTS.length;
    const btn = overlayEl?.querySelector('#btnTuaQuests');
    if (btn) {
      btn.textContent = `Görev ${done}/${total}`;
      btn.classList.toggle('active', questsOpen || done === total);
      btn.setAttribute('aria-expanded', String(questsOpen));
    }
    if (!questPopEl) return;
    questPopEl.hidden = !questsOpen;
    if (!questsOpen) return;
    const pct = Math.round((done / Math.max(1, total)) * 100);
    questPopEl.innerHTML = `
      <div class="tua3d-quest-head">
        <strong>Uçuş Görevleri (${done}/${total})</strong>
        <button type="button" class="tua3d-panel-close" id="btnTuaQuestClose" aria-label="Görev listesini kapat">✕</button>
      </div>
      <div class="tua3d-quest-bar"><span style="width:${pct}%"></span></div>
      <div class="tua3d-quest-list">
        ${TUA_QUESTS.map((q) => {
          const ok = completedQuests.has(q.id);
          const attr = q.exhibit ? `data-quest-exhibit="${q.exhibit}"` : `data-quest-station="${q.station}"`;
          return `<button type="button" class="tua3d-quest-item${ok ? ' done' : ''}" ${attr}>
            <span class="tua3d-quest-mark" aria-hidden="true">${ok ? '✓' : '○'}</span>
            <span><strong>${escapeHtml(q.title)}</strong><small>${escapeHtml(q.hint)}</small></span>
          </button>`;
        }).join('')}
      </div>
    `;
    questPopEl.querySelector('#btnTuaQuestClose')?.addEventListener('click', () => toggleQuestsPopover(false));
    questPopEl.querySelectorAll('[data-quest-station]').forEach((el) => {
      el.addEventListener('click', () => {
        toggleQuestsPopover(false);
        stopAudio(true);
        focusStation(el.dataset.questStation);
      });
    });
    questPopEl.querySelectorAll('[data-quest-exhibit]').forEach((el) => {
      el.addEventListener('click', () => {
        toggleQuestsPopover(false);
        stopAudio(true);
        focusExtraExhibit(el.dataset.questExhibit);
      });
    });
  }

  function toggleQuestsPopover(force) {
    questsOpen = typeof force === 'boolean' ? force : !questsOpen;
    syncQuestUI();
  }

  function completeQuest(id) {
    const q = TUA_QUESTS.find((x) => x.id === id);
    if (!q || completedQuests.has(id)) return;
    completedQuests.add(id);
    onCompleteQuest?.(id, [...completedQuests]);
    telemetryDirty = true;
    sfx.questDone();
    showToast(`✓ Görev tamamlandı: ${q.title} (${completedQuests.size}/${TUA_QUESTS.length})`);
    announce(`Görev tamamlandı: ${q.title}`);
    syncQuestUI();
  }

  function checkOrbitQuests() {
    if (state.altKm >= 640 && state.altKm <= 720) completeQuest('imece-orbit');
    if (state.altKm >= 35000 && state.altKm <= 36500) completeQuest('turksat-geo');
  }

  function updateConsoleScreen(stationId) {
    const entry = consoleScreens.get(stationId);
    if (!entry) return;
    const liveData = {
      simTime,
      launchAngle: state.launchAngle,
      launchDv: state.launchDv,
      launchResult: state.launchResult,
      commsLink: computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS),
      solarAngle: state.solarAngle,
      solarOutW: state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * Math.max(0, Math.cos((state.solarAngle * Math.PI) / 180))),
      eclipse: state.eclipse,
      dropBody: GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0],
      activeMissionId: state.activeMissionId
    };
    drawConsoleScreenCanvas(entry.canvas, entry.ctx, entry.spec, liveData);
    entry.tex.needsUpdate = true;
  }

  function updateAllConsoleScreens() {
    for (const id of consoleScreens.keys()) updateConsoleScreen(id);
  }

  function formatMetClock() {
    const totalSec = Math.max(0, Math.floor((Date.now() - metStartMs) / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `T+${hrs > 0 ? `${pad(hrs)}:` : ''}${pad(mins)}:${pad(secs)}`;
  }

  function drawLiveTelemetryScreen() {
    if (!telemetryCtx || !telemetryCanvas || !telemetryTex) return;
    const ctx = telemetryCtx;
    const W = telemetryCanvas.width;
    const H = telemetryCanvas.height;
    telemetryDirty = false;
    telemetryTimer = 0;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#041022');
    bg.addColorStop(1, '#071b34');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Header bar
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(28, 20, 6, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('TUA · Canlı Yörünge Telemetrisi', 44, 42);

    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillStyle = '#94a3b8';
    const stationObj = STATION_BY_ID.get(activeStationId);
    const exObj = activeExhibitId ? TUA_EXTRA_EXHIBITS[activeExhibitId] : null;
    const modeLbl = stationObj ? stationObj.label : (exObj ? exObj.title : 'Genel Salon');
    ctx.fillText(`MET ${formatMetClock()}  ·  ${modeLbl.toUpperCase()}`, 418, 41);

    const badge = state.launchActive
      ? { text: 'FIRLATMA AKTİF', bg: '#b45309' }
      : (state.commsPingActive
        ? { text: 'RF PİNG YAYINDA', bg: '#0369a1' }
        : (state.eclipse
          ? { text: 'TUTULMA · BATARYA', bg: '#9f1239' }
          : (hohmannActive
            ? { text: 'HOHMANN TRANSFER', bg: '#047857' }
            : { text: 'TELEMETRİ NOMİNAL', bg: '#065f46' })));
    ctx.fillStyle = badge.bg;
    ctx.fillRect(W - 236, 18, 208, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(badge.text, W - 220, 40);

    // Left 68%: Ground-track world map
    const mapL = 28;
    const mapT = 68;
    const mapW = 656;
    const mapH = 250;
    const midY = mapT + mapH * 0.5;
    ctx.fillStyle = 'rgba(7, 22, 42, 0.85)';
    ctx.fillRect(mapL, mapT, mapW, mapH);
    ctx.strokeStyle = 'rgba(56,189,248,0.18)';
    ctx.lineWidth = 1;
    for (let x = mapL + 65; x < mapL + mapW; x += 65) { ctx.beginPath(); ctx.moveTo(x, mapT); ctx.lineTo(x, mapT + mapH); ctx.stroke(); }
    for (let y = mapT + 50; y < mapT + mapH; y += 50) { ctx.beginPath(); ctx.moveTo(mapL, y); ctx.lineTo(mapL + mapW, y); ctx.stroke(); }

    // Simplified world continent silhouettes
    const drawPoly = (pts, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      pts.forEach(([lon, lat], idx) => {
        const px = mapL + ((lon + 180) / 360) * mapW;
        const py = mapT + ((90 - lat) / 180) * mapH;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
    };
    drawPoly([[-160, 65], [-60, 58], [-82, 24], [-105, 18], [-125, 48]], 'rgba(51, 102, 88, 0.42)');
    drawPoly([[-78, 8], [-40, -8], [-64, -52], [-76, -24]], 'rgba(51, 102, 88, 0.42)');
    drawPoly([[-10, 38], [26, 68], [44, 62], [38, 42], [12, 42]], 'rgba(51, 102, 88, 0.45)');
    drawPoly([[-16, 16], [12, 34], [48, 12], [24, -34], [8, 4]], 'rgba(72, 108, 82, 0.42)');
    drawPoly([[26, 41], [105, 70], [160, 60], [120, 22], [75, 12], [38, 34]], 'rgba(51, 102, 88, 0.42)');
    drawPoly([[116, -20], [150, -24], [140, -38], [118, -34]], 'rgba(84, 108, 72, 0.42)');
    // Türkiye highlight
    drawPoly([[26, 42], [44.5, 41.5], [44, 36.8], [27, 36.8]], 'rgba(244, 63, 94, 0.85)');

    // Equator dashed line
    ctx.strokeStyle = 'rgba(226,232,240,0.22)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(mapL, midY); ctx.lineTo(mapL + mapW, midY); ctx.stroke();
    ctx.setLineDash([]);

    // Custom inclined ground track
    const incScale = Math.max(0.08, Math.sin(((state.orbitInc || 22) * Math.PI) / 180));
    const phaseShift = simTime * 0.35;
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const u = i / 96;
      const px = mapL + u * mapW;
      const py = midY - Math.sin(u * Math.PI * 2 + phaseShift) * (mapH * 0.40 * incScale);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // İMECE LEO ground track
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const px = mapL + u * mapW;
      const py = midY - Math.sin(u * Math.PI * 2 + phaseShift * 1.15 + 0.8) * 92;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const satU = ((simTime * 0.08) % 1 + 1) % 1;
    const satX = mapL + satU * mapW;
    const satY = midY - Math.sin(satU * Math.PI * 2 + phaseShift * 1.15 + 0.8) * 92;
    ctx.fillStyle = 'rgba(34,211,238,0.28)';
    ctx.beginPath(); ctx.arc(satX, satY, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath(); ctx.arc(satX, satY, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cffafe';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('İMECE (LEO)', Math.min(mapL + mapW - 88, satX + 10), Math.max(mapT + 14, satY - 8));

    // Ankara ground station + coverage ring + Türksat 6A 42°E GEO lock
    const ankX = mapL + ((32.8 + 180) / 360) * mapW;
    const ankY = mapT + ((90 - 39.9) / 180) * mapH;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ankX, ankY, 28 + Math.sin(simTime * 3) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.arc(ankX, ankY, 4.5, 0, Math.PI * 2); ctx.fill();
    const geoX = mapL + ((42.0 + 180) / 360) * mapW;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(ankX, ankY); ctx.lineTo(geoX, midY); ctx.stroke();
    ctx.beginPath(); ctx.arc(geoX, midY, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('TÜRKSAT 6A · 42°E GEO', geoX + 12, midY + 4);
    ctx.strokeStyle = 'rgba(56,189,248,0.34)';
    ctx.strokeRect(mapL + 0.5, mapT + 0.5, mapW - 1, mapH - 1);

    // Right 32%: Contextual Sub-Panel
    const spX = mapL + mapW + 14;
    const spW = W - spX - 28;
    ctx.fillStyle = 'rgba(10, 24, 44, 0.90)';
    ctx.fillRect(spX, mapT, spW, mapH);
    ctx.strokeStyle = 'rgba(56,189,248,0.32)';
    ctx.strokeRect(spX + 0.5, mapT + 0.5, spW - 1, mapH - 1);

    const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
    const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
    const tsiol = computeTsiolkovskyPropellant(state.launchDv, 340);
    const solarW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * Math.max(0, Math.cos((state.solarAngle * Math.PI) / 180)));

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    if (activeStationId === 'launch') {
      ctx.fillText('FIRLATMA PROFİLİ & TSİOLKOVSKY', spX + 14, mapT + 26);
      const res = state.launchResult || evaluateLaunchProfile(state.launchAngle, state.launchDv);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`Δv ${fmtNum(state.launchDv, 1)} km/s · ${state.launchAngle}°`, spX + 14, mapT + 62);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Tepe İrtifa: ${fmtInt(res.apogeeKm)} km`, spX + 14, mapT + 96);
      ctx.fillText(`Yakıt Oranı: %${fmtNum(tsiol.propellantPct, 1)}`, spX + 14, mapT + 124);
      ctx.fillText(`Kütle Oranı: ${fmtNum(tsiol.massRatio, 1)}×`, spX + 14, mapT + 152);
      ctx.fillStyle = 'rgba(30,41,59,0.9)';
      ctx.fillRect(spX + 14, mapT + 178, spW - 28, 22);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(spX + 14, mapT + 178, ((spW - 28) * Math.min(100, tsiol.propellantPct)) / 100, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(res.label.toUpperCase(), spX + 14, mapT + 226);
    } else if (activeStationId === 'comms') {
      ctx.fillText('BAĞLANTI & TAYF ANALİZİ', spX + 14, mapT + 26);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`${link.target.label} · %${link.signalQualityPct}`, spX + 14, mapT + 62);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Ping: ${fmtLightTime(link.roundTripSec)}`, spX + 14, mapT + 96);
      ctx.fillText(`Kayıp: -${fmtNum(link.weatherLossDb, 1)} dB`, spX + 14, mapT + 124);
      ctx.fillText(`H-α λ': ${fmtNum(link.shiftedLambdaNm, 1)} nm`, spX + 14, mapT + 152);
      ctx.fillStyle = 'rgba(30,41,59,0.9)';
      ctx.fillRect(spX + 14, mapT + 178, spW - 28, 22);
      ctx.fillStyle = link.signalQualityPct >= 75 ? '#34d399' : (link.signalQualityPct >= 40 ? '#fbbf24' : '#fb7185');
      ctx.fillRect(spX + 14, mapT + 178, ((spW - 28) * link.signalQualityPct) / 100, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`DURUM: ${link.linkStatus.toUpperCase()}`, spX + 14, mapT + 226);
    } else if (activeStationId === 'power') {
      const netW = solarW - 480;
      ctx.fillText('GÜÇ & ENERJİ DENGESİ', spX + 14, mapT + 26);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`${fmtInt(solarW)} W / 1200 W`, spX + 14, mapT + 62);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Işık Açısı θ: ${state.solarAngle}°`, spX + 14, mapT + 96);
      ctx.fillText(`Net Denge: ${netW >= 0 ? '+' : ''}${fmtInt(netW)} W`, spX + 14, mapT + 124);
      ctx.fillText(`Düşüş h: ${state.dropHeightM} m`, spX + 14, mapT + 152);
      ctx.fillStyle = 'rgba(30,41,59,0.9)';
      ctx.fillRect(spX + 14, mapT + 178, spW - 28, 22);
      ctx.fillStyle = state.eclipse ? '#fb7185' : (netW >= 0 ? '#10b981' : '#f59e0b');
      ctx.fillRect(spX + 14, mapT + 178, ((spW - 28) * Math.min(1, solarW / 1200)), 22);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(state.eclipse ? 'DÜNYA GÖLGESİ AKTİF' : 'GÜNEŞ AYDINLATMASI NOMİNAL', spX + 14, mapT + 226);
    } else {
      ctx.fillText('KEPLER ENERJİ & YÖRÜNGE', spX + 14, mapT + 26);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`e = ${fmtNum(ell.eccentricity, 2)} · i = ${state.orbitInc}°`, spX + 14, mapT + 62);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Yerberi: ${fmtInt(ell.perigeeAltKm)} km`, spX + 14, mapT + 96);
      ctx.fillText(`Yeröte:  ${fmtInt(ell.apogeeAltKm)} km`, spX + 14, mapT + 124);
      ctx.fillText(`Enerji:  ${fmtNum(ell.energyMJkg, 1)} MJ/kg`, spX + 14, mapT + 152);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillText(`v(p) ${fmtNum(ell.vPerigeeKmS, 2)}  ·  v(a) ${fmtNum(ell.vApogeeKmS, 2)} km/s`, spX + 14, mapT + 190);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(hohmannActive ? 'Hohmann LEO → GEO Aktif' : 'Kepler Yörünge Dengesi', spX + 14, mapT + 226);
    }

    // Bottom 6-cell telemetry strip
    const cells = [
      ['YERBERİ (h)', `${fmtInt(ell.perigeeAltKm)} km`],
      ['YERÖTE (h)', `${fmtInt(ell.apogeeAltKm)} km`],
      ['HIZ (vp)', `${fmtNum(ell.vPerigeeKmS, 2)} km/s`],
      ['PERİYOT (T)', fmtPeriod(ell.periodSec)],
      ['PANEL GÜCÜ', `${fmtInt(solarW)} W`],
      ['GÖREVLER', `${completedQuests.size} / ${TUA_QUESTS.length}`]
    ];
    const fullW = W - 56;
    const cw = (fullW - 5 * 10) / 6;
    cells.forEach(([lbl, val], i) => {
      const cx = 28 + i * (cw + 10);
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.fillRect(cx, 336, cw, 70);
      ctx.strokeStyle = 'rgba(56,189,248,0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, 336.5, cw - 1, 69);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(lbl, cx + 10, 358);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(val, cx + 10, 389);
    });
    telemetryTex.needsUpdate = true;
  }

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function syncSimControls() {
    const tBtn = overlayEl?.querySelector('#btnTuaSimToggle');
    if (tBtn) {
      tBtn.textContent = simPaused ? 'Devam Et' : 'Duraklat';
      tBtn.classList.toggle('active', simPaused);
      tBtn.setAttribute('aria-pressed', String(simPaused));
    }
    const sBtn = overlayEl?.querySelector('#btnTuaSimSpeed');
    if (sBtn) sBtn.textContent = `${simSpeed}×`;
  }

  function toggleSimPaused() {
    simPaused = !simPaused;
    syncSimControls();
    announce(simPaused ? 'Yörünge simülasyonu duraklatıldı.' : 'Yörünge simülasyonu devam ediyor.');
  }

  function cycleSimSpeed() {
    const order = [1, 3, 8];
    simSpeed = order[(order.indexOf(simSpeed) + 1) % order.length];
    syncSimControls();
    announce(`Zaman ölçeği ${simSpeed}× olarak ayarlandı.`);
  }

  function syncTabs() {
    if (!overlayEl) return;
    overlayEl.querySelectorAll('[data-tua-station]').forEach((btn) => {
      const target = btn.dataset.tuaStation;
      const act = (activeStationId === null && !activeExhibitId && target === 'overview') || target === activeStationId;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });
    overlayEl.querySelectorAll('[data-tua-exhibit]').forEach((btn) => {
      const act = btn.dataset.tuaExhibit === activeExhibitId;
      btn.classList.toggle('active', act);
    });
    const anyFocused = Boolean(activeStationId || activeExhibitId);
    for (const [id, pin] of stationPins) {
      const isEx = id.startsWith('ex:');
      const isActive = isEx ? id === `ex:${activeExhibitId}` : id === activeStationId;
      pin.classList.toggle('active', isActive);
      pin.classList.toggle('is-hovered', !isEx && id === hoveredStationId);
      pin.classList.toggle('is-dimmed', anyFocused && !isActive);
    }
  }

  function renderSimLinksHtml(codes) {
    const byCode = getSimByCodeMap();
    const list = (codes || []).map((c) => byCode.get(c)).filter(Boolean);
    if (!list.length) return '';
    return `
      <div class="tua3d-sim-links">
        <span class="tua3d-sec-label">Bağlı TYMM Deneyleri</span>
        <div class="tua3d-sim-grid">
          ${list.map((sim) => {
            const lbl = typeof getCurriculumLabel === 'function' ? getCurriculumLabel(sim) : sim.code;
            return `
              <button type="button" class="tua3d-sim-btn" data-open-sim="${escapeHtml(sim.code)}">
                <span class="tua3d-sim-code">${escapeHtml(lbl)}</span>
                <span class="tua3d-sim-title">${escapeHtml(sim.title)} →</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function bindSimLinks(root) {
    const byCode = getSimByCodeMap();
    root.querySelectorAll('[data-open-sim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sim = byCode.get(btn.dataset.openSim);
        if (!sim) return;
        close(false);
        onSelectSim?.(sim);
      });
    });
  }

  function sampleCustomOrbitPoint(theta) {
    const e = Math.max(0, Math.min(0.55, state.orbitEcc));
    const rPeri = altToVisualRadius(state.altKm);
    const a = rPeri / Math.max(0.25, 1 - e);
    const b = a * Math.sqrt(Math.max(0.05, 1 - e * e));
    const c = a * e;
    const x = Math.cos(theta) * a - c;
    const z = Math.sin(theta) * b;
    // Clamp apogee visually inside the mission hall hologram envelope
    const maxVis = 5.45;
    const dist = Math.hypot(x, z);
    const scale = dist > maxVis ? maxVis / dist : 1;
    return { x: x * scale, z: z * scale, rPeri, a, b, c };
  }

  function updateCustomOrbitGeometry() {
    if (!THREE || !customPivot || !customOrbitPlane) return;
    customOrbitPlane.rotation.z = ((state.orbitInc || 0) * Math.PI) / 180;
    const pts = [];
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const p = sampleCustomOrbitPoint(th);
      pts.push(new THREE.Vector3(p.x, 0, p.z));
    }
    if (customRing) {
      customRing.geometry?.dispose?.();
      const curve = new THREE.CatmullRomCurve3(pts.slice(0, segs), true);
      customRing.geometry = new THREE.TubeGeometry(curve, segs, 0.021, 8, true);
    }
    const peri = sampleCustomOrbitPoint(0);
    const apo = sampleCustomOrbitPoint(Math.PI);
    const showNodes = state.orbitEcc >= 0.04;
    if (customPeriMarker) {
      customPeriMarker.visible = showNodes;
      customPeriMarker.position.set(peri.x, 0, peri.z);
    }
    if (customApoMarker) {
      customApoMarker.visible = showNodes;
      customApoMarker.position.set(apo.x, 0, apo.z);
    }
    if (orbitVectorsGroup) orbitVectorsGroup.visible = state.showOrbitVectors;
    if (earthShadowCone) earthShadowCone.visible = Boolean(state.showEarthShadow || state.eclipse);
    customTrailPts.length = 0;
    updateCustomSatellitePosition();
  }

  function updateCustomSatellitePosition() {
    if (!customSat || !THREE) return;
    const p = sampleCustomOrbitPoint(customOrbitAngle);
    customSat.position.set(p.x, 0, p.z);
    if (orbitVectorsGroup) {
      orbitVectorsGroup.visible = state.showOrbitVectors;
      orbitVectorsGroup.position.set(p.x, 0, p.z);
      const rLen = Math.hypot(p.x, p.z) || 1;
      const eps = 0.03;
      const pNext = sampleCustomOrbitPoint(customOrbitAngle + eps);
      const tx = pNext.x - p.x;
      const tz = pNext.z - p.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
      const fracR = Math.max(0.45, Math.min(1.5, ell.rPerigeeKm / (ell.rPerigeeKm + (rLen - p.rPeri) * 2000)));
      const vLen = 0.55 + Math.min(0.65, fracR * 0.48);
      const gLen = 0.35 + Math.min(0.55, fracR * fracR * 0.36);

      if (velArrowShaft && velArrowHead) {
        const vx = tx / tLen;
        const vz = tz / tLen;
        velArrowShaft.scale.set(1, vLen, 1);
        velArrowShaft.position.set(vx * (vLen * 0.5), 0, vz * (vLen * 0.5));
        velArrowShaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(vx, 0, vz));
        velArrowHead.position.set(vx * (vLen + 0.08), 0, vz * (vLen + 0.08));
        velArrowHead.quaternion.copy(velArrowShaft.quaternion);
      }
      if (gravArrowShaft && gravArrowHead) {
        const gx = -p.x / rLen;
        const gz = -p.z / rLen;
        gravArrowShaft.scale.set(1, gLen, 1);
        gravArrowShaft.position.set(gx * (gLen * 0.5), 0, gz * (gLen * 0.5));
        gravArrowShaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(gx, 0, gz));
        gravArrowHead.position.set(gx * (gLen + 0.07), 0, gz * (gLen + 0.07));
        gravArrowHead.quaternion.copy(gravArrowShaft.quaternion);
      }
    }
    if (customTrailLine) {
      customTrailPts.push(p.x, 0, p.z);
      const maxFloats = 42 * 3;
      if (customTrailPts.length > maxFloats) customTrailPts.splice(0, customTrailPts.length - maxFloats);
      if (customTrailPts.length >= 6) {
        let posAttr = customTrailLine.geometry?.getAttribute?.('position');
        if (!posAttr || posAttr.array.length < maxFloats) {
          customTrailLine.geometry?.dispose?.();
          const geo = new THREE.BufferGeometry();
          posAttr = new THREE.Float32BufferAttribute(new Float32Array(maxFloats), 3);
          geo.setAttribute('position', posAttr);
          customTrailLine.geometry = geo;
        }
        posAttr.array.set(customTrailPts, 0);
        posAttr.needsUpdate = true;
        customTrailLine.geometry.setDrawRange(0, customTrailPts.length / 3);
      }
    }
  }

  function buildLaunchTrajectoryCurve() {
    if (!THREE || !launchMountRef) return;
    const res = evaluateLaunchProfile(state.launchAngle, state.launchDv);
    const tilt = ((90 - state.launchAngle) * Math.PI) / 180;
    const returns = res.outcome === 'atmosphere' || res.outcome === 'suborbital';
    const pts = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const rise = returns ? Math.sin(p * Math.PI) : 1 - Math.pow(1 - p, 2.2);
      pts.push(new THREE.Vector3(-Math.sin(tilt) * p * 0.9, launchPadOriginY + rise * res.maxVisualY, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const colorHex = res.tone === 'success' ? 0x34d399 : (res.tone === 'accent' ? 0x38bdf8 : (res.tone === 'warn' ? 0xfbbf24 : 0xfb7185));
    if (!launchTrajectoryMesh) {
      launchTrajectoryMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.016, 6, false),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78 })
      );
      launchMountRef.add(launchTrajectoryMesh);
    } else {
      launchTrajectoryMesh.geometry?.dispose?.();
      launchTrajectoryMesh.geometry = new THREE.TubeGeometry(curve, 32, 0.016, 6, false);
      launchTrajectoryMesh.material.color.setHex(colorHex);
    }
  }

  function syncSolarVisuals() {
    if (solarWingPivot) {
      solarWingPivot.rotation.z = -(state.solarAngle * Math.PI) / 180;
    }
    if (solarLampLight) {
      solarLampLight.intensity = state.eclipse ? 0.08 : 0.6 + (state.solarIntensity / 100) * 2.2;
    }
    if (solarLampBulb?.material) {
      solarLampBulb.material.emissiveIntensity = state.eclipse ? 0.08 : 0.4 + (state.solarIntensity / 100) * 1.4;
    }
    if (solarBeamCone?.material) {
      solarBeamCone.visible = !state.eclipse;
      solarBeamCone.material.opacity = 0.04 + (state.solarIntensity / 100) * 0.14;
    }
    if (batteryBarMesh) {
      const eff = Math.cos((state.solarAngle * Math.PI) / 180);
      const outW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * eff);
      const frac = Math.max(0.12, Math.min(1, outW / 1200));
      batteryBarMesh.scale.y = frac;
      batteryBarMesh.position.y = 1.05 + 0.36 * frac;
      const col = state.eclipse ? 0xf43f5e : (outW >= 480 ? 0x10b981 : 0xf59e0b);
      batteryBarMesh.material.color.setHex(col);
      batteryBarMesh.material.emissive.setHex(col);
    }
    if (earthShadowCone) earthShadowCone.visible = Boolean(state.showEarthShadow || state.eclipse);
  }

  function syncCommsBandVisuals() {
    const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
    if (rfPulseMat) rfPulseMat.color.setHex(link.band.color);
    commsTargetYaw = link.target.yaw;
    commsTargetElev = link.target.elev;
    if (commsWaveLine?.material) commsWaveLine.material.color.setHex(link.band.color);
  }

  function buildSolarChartSvg(angleDeg, intensityPct, eclipse) {
    const W = 260;
    const H = 68;
    const pts = [];
    for (let d = 0; d <= 90; d += 3) {
      const x = 14 + (d / 90) * (W - 24);
      const pFrac = eclipse ? 0 : (intensityPct / 100) * Math.cos((d * Math.PI) / 180);
      const y = H - 14 - pFrac * (H - 24);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    const curX = 14 + (angleDeg / 90) * (W - 24);
    const curFrac = eclipse ? 0 : (intensityPct / 100) * Math.cos((angleDeg * Math.PI) / 180);
    const curY = H - 14 - curFrac * (H - 24);
    const loadY = H - 14 - (480 / 1200) * (H - 24);
    return `
      <svg class="tua3d-mini-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Güneş paneli güç açısı grafiği">
        <line x1="14" y1="${loadY.toFixed(1)}" x2="${W - 10}" y2="${loadY.toFixed(1)}" stroke="rgba(251,191,36,0.45)" stroke-dasharray="4 3" stroke-width="1"/>
        <text x="${W - 58}" y="${(loadY - 3).toFixed(1)}" fill="#fbbf24" font-size="8.5" font-family="ui-monospace,monospace">Yük 480W</text>
        <polyline fill="none" stroke="${eclipse ? '#fb7185' : '#10b981'}" stroke-width="2" points="${pts.join(' ')}"/>
        <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="4.2" fill="#f8fafc" stroke="${eclipse ? '#fb7185' : '#10b981'}" stroke-width="2"/>
        <text x="14" y="${H - 2}" fill="#94a3b8" font-size="8" font-family="ui-monospace,monospace">0°</text>
        <text x="${(W / 2 - 4).toFixed(0)}" y="${H - 2}" fill="#94a3b8" font-size="8" font-family="ui-monospace,monospace">45°</text>
        <text x="${W - 24}" y="${H - 2}" fill="#94a3b8" font-size="8" font-family="ui-monospace,monospace">90°</text>
      </svg>
    `;
  }

  function syncMissionHolo() {
    for (const [id, mesh] of missionHoloModels) {
      mesh.visible = id === state.activeMissionId;
    }
  }

  function renderPanel() {
    if (!panelEl) return;
    if (!activeStationId) {
      panelEl.classList.remove('open');
      panelEl.setAttribute('aria-hidden', 'true');
      return;
    }
    const st = STATION_BY_ID.get(activeStationId);
    if (!st) return;

    panelEl.style.setProperty('--st-accent', st.accent);
    let bodyHtml = '';

    if (st.id === 'orbit') {
      const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
      const presetObj = ORBIT_PRESETS.find((p) => p.id === state.orbitPreset);
      const note = presetObj
        ? presetObj.note
        : 'İrtifa arttıkça çekim ivmesi azalır. Eksantriklik (e > 0) eklendiğinde araç yerberide hızlanıp yerötede yavaşlar (Kepler 2. Yasası).';
      const sliderVal = Math.round(Math.min(42000, state.altKm));
      bodyHtml = `
        <div class="tua3d-chips">
          ${ORBIT_PRESETS.map((p) => `
            <button type="button" class="tua3d-chip${state.orbitPreset === p.id ? ' active' : ''}" data-orbit-preset="${p.id}">${escapeHtml(p.label)}</button>
          `).join('')}
        </div>
        <label class="tua3d-field">
          <span>Yerberi İrtifası (Dünya’dan) <strong id="tuaAltVal">${fmtInt(state.altKm)} km</strong></span>
          <input type="range" id="tuaAltRange" min="200" max="42000" step="100" value="${sliderVal}" />
        </label>
        <label class="tua3d-field">
          <span>Eksantriklik (e) <strong id="tuaEccVal">${fmtNum(state.orbitEcc, 2)}</strong></span>
          <input type="range" id="tuaEccRange" min="0" max="0.55" step="0.01" value="${state.orbitEcc}" />
        </label>
        <label class="tua3d-field">
          <span>Yörünge Eğimi (i) <strong id="tuaIncVal">${state.orbitInc}°</strong></span>
          <input type="range" id="tuaIncRange" min="0" max="98" step="2" value="${state.orbitInc}" />
        </label>
        <div class="tua3d-metrics">
          <div class="tua3d-metric"><span>Yerberi Hızı</span><strong id="tuaVelVal">${fmtNum(ell.vPerigeeKmS, 2)} km/s</strong></div>
          <div class="tua3d-metric"><span>Yeröte Hızı</span><strong id="tuaVapoVal">${fmtNum(ell.vApogeeKmS, 2)} km/s</strong></div>
          <div class="tua3d-metric"><span>Periyot (T)</span><strong id="tuaPerVal">${fmtPeriod(ell.periodSec)}</strong></div>
          <div class="tua3d-metric"><span>Yeröte / Kaçış</span><strong id="tuaGravVal">${fmtInt(ell.apogeeAltKm)} km</strong></div>
        </div>
        <div class="tua3d-chips">
          <button type="button" class="tua3d-chip${state.showOrbitVectors ? ' active' : ''}" id="btnTuaVectors">Vektörler (v, Fg)</button>
          <button type="button" class="tua3d-chip${state.showEarthShadow ? ' active' : ''}" id="btnTuaShadow">Dünya Gölgesi</button>
          <button type="button" class="tua3d-chip${state.showLagrange ? ' active' : ''}" id="btnTuaLagrange" title="Dünya–Ay Lagrange Denge Noktaları (L)">Lagrange L1–L5</button>
        </div>
        <div class="tua3d-btn-row">
          <button type="button" class="tua3d-primary-btn" id="btnTuaHohmann">${hohmannActive ? 'Hohmann Transferini Durdur' : 'Hohmann Transferi (LEO → GEO)'}</button>
          <button type="button" class="tua3d-ghost-btn" id="btnTuaKeplerLog">Ölçüm Kaydet</button>
        </div>
        ${state.keplerSamples.length ? `
          <div class="tua3d-card-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <span class="tua3d-sec-label" style="margin:0">Yörünge Gözlem Tablosu</span>
              <button type="button" class="tua3d-chip" id="btnTuaKeplerClear" style="padding:2px 7px;font-size:10px">Temizle</button>
            </div>
            <table class="tua3d-kepler-tbl">
              <thead><tr><th>İrtifa (km)</th><th>Hız (km/s)</th><th>Periyot</th></tr></thead>
              <tbody>
                ${state.keplerSamples.map((row) => `<tr><td>${fmtInt(row.hKm)}</td><td>${fmtNum(row.velKmS, 2)}</td><td>${escapeHtml(row.periodLabel)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
        <p class="tua3d-note" id="tuaOrbitNote">${escapeHtml(hohmannActive ? 'Eliptik Hohmann transferi: Yerberide Δv₁ ≈ +2,40 km/s, yerötede Δv₂ ≈ +1,46 km/s itkiyle minimum yakıtla LEO’dan GEO’ya çıkılır.' : note)}</p>
        ${renderSimLinksHtml(st.simCodes)}
      `;
    } else if (st.id === 'launch') {
      const res = state.launchResult || evaluateLaunchProfile(state.launchAngle, state.launchDv);
      const tsiol = computeTsiolkovskyPropellant(state.launchDv, 340);
      const btnText = state.launchActive
        ? (state.launchCountdown > 0 ? `T-${Math.ceil(state.launchCountdown)}…` : 'Uçuş Sürüyor…')
        : 'Fırlat (T-3)';
      bodyHtml = `
        <span class="tua3d-sec-label">Hızlı Görev Profilleri</span>
        <div class="tua3d-chips">
          ${LAUNCH_PRESETS.map((p) => `
            <button type="button" class="tua3d-chip${state.launchAngle === p.angle && Math.abs(state.launchDv - p.dv) < 0.05 ? ' active' : ''}" data-launch-preset="${p.id}">${escapeHtml(p.label)}</button>
          `).join('')}
        </div>
        <label class="tua3d-field">
          <span>Fırlatma Açısı <strong id="tuaAngleVal">${state.launchAngle}°</strong></span>
          <input type="range" id="tuaAngleRange" min="30" max="90" step="1" value="${state.launchAngle}" />
        </label>
        <label class="tua3d-field">
          <span>Toplam İtki (Δv) <strong id="tuaDvVal">${fmtNum(state.launchDv, 1)} km/s</strong></span>
          <input type="range" id="tuaDvRange" min="2" max="11.8" step="0.1" value="${state.launchDv}" />
        </label>
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Roket İtki Ayarları</span>
          <label class="tua3d-field">
            <span>Yakıt / Gövde Oranı <strong id="tuaMassRatioVal">${fmtNum(state.massRatio, 1)}×</strong></span>
            <input type="range" id="tuaMassRatioRange" min="2.0" max="14.0" step="0.2" value="${Math.min(14, Math.max(2, state.massRatio)).toFixed(1)}" />
          </label>
          <label class="tua3d-field">
            <span>Egzoz Çıkış Hızı <strong id="tuaExhaustVelVal">${fmtNum(state.exhaustVelKmS, 2)} km/s</strong></span>
            <input type="range" id="tuaExhaustVelRange" min="2.4" max="4.5" step="0.05" value="${state.exhaustVelKmS.toFixed(2)}" />
          </label>
        </div>
        <div class="tua3d-btn-row">
          <button type="button" class="tua3d-primary-btn" id="btnTuaLaunch">${btnText}</button>
          <button type="button" class="tua3d-ghost-btn" id="btnTuaLaunchReset">Rampaya Al</button>
        </div>
        <div class="tua3d-live-strip" id="tuaLaunchLive">
          <span><strong>İrtifa:</strong> <em id="tuaLiveAlt">0 km</em></span>
          <span><strong>Hız:</strong> <em id="tuaLiveVel">0,0 km/s</em></span>
          <span><strong>Evre:</strong> <em id="tuaLivePhase">${state.launchActive ? (state.launchCountdown > 0 ? 'Geri Sayım' : 'Uçuşta') : 'Rampada'}</em></span>
        </div>
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Tahmini Yakıt Dağılımı</span>
          <div class="tua3d-meter-bar"><div class="tua3d-meter-fill" id="tuaFuelFill" style="width:${Math.min(100, tsiol.propellantPct).toFixed(1)}%;background:#fb923c"></div></div>
          <div class="tua3d-doppler-caption" id="tuaFuelCap">Yakıt: %${fmtNum(tsiol.propellantPct, 1)} · Kütle oranı: ${fmtNum(tsiol.massRatio, 1)}× · Faydalı yük: %${fmtNum(tsiol.payloadFractionPct, 1)}</div>
        </div>
        <div class="tua3d-callout tone-${res.tone}" id="tuaLaunchOut">
          <strong>${escapeHtml(res.label)}</strong>
          <span>${escapeHtml(res.detail)}</span>
        </div>
        ${renderSimLinksHtml(st.simCodes)}
      `;
    } else if (st.id === 'comms') {
      const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
      const shiftLabel = state.dopplerVelKmS === 0
        ? `Kayma yok · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`
        : (state.dopplerVelKmS < 0
          ? `Maviye kayma (yaklaşıyor) · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`
          : `Kırmızıya kayma (uzaklaşıyor) · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`);
      const dopplerPct = Math.round(50 + (state.dopplerVelKmS / 50) * 44);
      const qualCol = link.signalQualityPct >= 75 ? '#10b981' : (link.signalQualityPct >= 40 ? '#f59e0b' : '#fb7185');
      bodyHtml = `
        <span class="tua3d-sec-label">Hedef İstasyon</span>
        <div class="tua3d-chips">
          ${COMMS_TARGETS.map((t) => `
            <button type="button" class="tua3d-chip${state.commsTarget === t.id ? ' active' : ''}" data-comms-target="${t.id}">${escapeHtml(t.label)}</button>
          `).join('')}
        </div>
        <span class="tua3d-sec-label">Frekans Bandı</span>
        <div class="tua3d-chips">
          ${COMMS_BANDS.map((b) => `
            <button type="button" class="tua3d-chip${state.commsBand === b.id ? ' active' : ''}" data-comms-band="${b.id}">${escapeHtml(b.label)}</button>
          `).join('')}
        </div>
        <span class="tua3d-sec-label">Atmosfer / Hava Durumu</span>
        <div class="tua3d-chips">
          ${COMMS_WEATHER.map((w) => `
            <button type="button" class="tua3d-chip${state.commsWeather === w.id ? ' active' : ''}" data-comms-weather="${w.id}">${escapeHtml(w.label)}</button>
          `).join('')}
        </div>
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Bağlantı Kalitesi · ${escapeHtml(link.linkStatus)}</span>
          <div class="tua3d-meter-bar"><div class="tua3d-meter-fill" style="width:${link.signalQualityPct}%;background:${qualCol}"></div></div>
          <div class="tua3d-doppler-caption">Kalite: %${link.signalQualityPct} · Hava Kaybı: -${fmtNum(link.weatherLossDb, 1)} dB</div>
        </div>
        <div class="tua3d-metrics">
          <div class="tua3d-metric"><span>Tek Yön</span><strong>${fmtLightTime(link.oneWaySec)}</strong></div>
          <div class="tua3d-metric"><span>Çift Yön (Ping)</span><strong>${fmtLightTime(link.roundTripSec)}</strong></div>
          <div class="tua3d-metric"><span>Frekans</span><strong>${escapeHtml(link.band.freq)}</strong></div>
          <div class="tua3d-metric"><span>Dalga Boyu</span><strong>${escapeHtml(link.band.wave)}</strong></div>
        </div>
        <button type="button" class="tua3d-primary-btn" id="btnTuaPing">Sinyal Gönder (Ping)</button>
        <div class="tua3d-meter-bar" id="tuaPingBarWrap" style="opacity:${state.commsPingActive ? 1 : 0.3}"><div class="tua3d-meter-fill" id="tuaPingFill" style="width:0%;background:#38bdf8"></div></div>
        <p class="tua3d-note">${escapeHtml(link.target.note)}. ${escapeHtml(link.band.note)}</p>
        <label class="tua3d-field">
          <span>Doppler Bağıl Hız <strong id="tuaDopplerVal">${state.dopplerVelKmS > 0 ? '+' : ''}${state.dopplerVelKmS} bin km/s</strong></span>
          <input type="range" id="tuaDopplerRange" min="-50" max="50" step="2" value="${state.dopplerVelKmS}" />
        </label>
        <div class="tua3d-doppler-bar"><span class="tua3d-doppler-marker" style="left:${dopplerPct}%"></span></div>
        <div class="tua3d-doppler-caption" id="tuaDopplerCap">${shiftLabel}</div>
        ${renderSimLinksHtml(st.simCodes)}
      `;
    } else if (st.id === 'power') {
      const subTabs = `
        <div class="tua3d-subtabs" role="tablist">
          <button type="button" class="tua3d-subtab${state.powerTab === 'solar' ? ' active' : ''}" data-power-tab="solar">Güneş Paneli</button>
          <button type="button" class="tua3d-subtab${state.powerTab === 'gravity' ? ' active' : ''}" data-power-tab="gravity">Gezegenlerde g</button>
        </div>
      `;
      if (state.powerTab === 'solar') {
        const eff = Math.cos((state.solarAngle * Math.PI) / 180);
        const maxW = 1200;
        const outW = state.eclipse ? 0 : Math.round(maxW * (state.solarIntensity / 100) * eff);
        const loadW = 480;
        const netW = outW - loadW;
        bodyHtml = `
          ${subTabs}
          <label class="tua3d-field">
            <span>Işık Geliş Açısı (θ) <strong id="tuaSolarAngVal">${state.solarAngle}°</strong></span>
            <input type="range" id="tuaSolarAngRange" min="0" max="88" step="2" value="${state.solarAngle}" />
          </label>
          <label class="tua3d-field">
            <span>Işık Şiddeti <strong id="tuaSolarIntVal">%${state.solarIntensity}</strong></span>
            <input type="range" id="tuaSolarIntRange" min="20" max="100" step="5" value="${state.solarIntensity}" />
          </label>
          <button type="button" class="tua3d-ghost-btn${state.eclipse ? ' active' : ''}" id="btnTuaEclipse">${state.eclipse ? 'Dünya Gölgesinde (Tutulma Açık)' : 'Dünya Gölgesini Test Et'}</button>
          <div id="tuaSolarChartWrap">${buildSolarChartSvg(state.solarAngle, state.solarIntensity, state.eclipse)}</div>
          <div class="tua3d-metrics">
            <div class="tua3d-metric"><span>Üretilen Güç</span><strong id="tuaPowOut">${fmtInt(outW)} W</strong></div>
            <div class="tua3d-metric"><span>Panel Açısı Verimi</span><strong id="tuaPowEff">%${Math.round(eff * 100)}</strong></div>
            <div class="tua3d-metric"><span>Uydu Yükü</span><strong>${loadW} W</strong></div>
            <div class="tua3d-metric"><span>Batarya Dengesi</span><strong id="tuaPowNet">${netW >= 0 ? '+' : ''}${fmtInt(netW)} W</strong></div>
          </div>
          <p class="tua3d-note">Güneş ışınları panele dik (θ = 0°) geldiğinde güç maksimumdur; tutulma sırasında uydu bataryadan beslenir.</p>
          ${renderSimLinksHtml(['FİZ.12.4.2', 'FİZ.12.4.3'])}
        `;
      } else {
        const dm = computeDropMetrics(state.gravityBody, state.dropHeightM, state.massKg);
        const tBody = dm.timeBodySec !== null ? `${fmtNum(dm.timeBodySec, 2)} sn` : 'Süzülür';
        bodyHtml = `
          ${subTabs}
          <div class="tua3d-chips">
            ${GRAVITY_BODIES.map((b) => `
              <button type="button" class="tua3d-chip${state.gravityBody === b.id ? ' active' : ''}" data-grav-body="${b.id}">${escapeHtml(b.label)}</button>
            `).join('')}
          </div>
          <label class="tua3d-field">
            <span>Cisim Kütlesi (m) <strong id="tuaMassVal">${state.massKg} kg</strong></span>
            <input type="range" id="tuaMassRange" min="10" max="120" step="5" value="${state.massKg}" />
          </label>
          <label class="tua3d-field">
            <span>Düşüş Yüksekliği (h) <strong id="tuaDropHVal">${state.dropHeightM} m</strong></span>
            <input type="range" id="tuaDropHRange" min="5" max="50" step="5" value="${state.dropHeightM}" />
          </label>
          <button type="button" class="tua3d-primary-btn" id="btnTuaDrop">Düşüş Tüpünde ${state.dropHeightM} m’den Bırak</button>
          <div class="tua3d-live-strip" id="tuaDropLive">
            <span><strong>Kronometre:</strong> <em id="tuaDropClock">${fmtNum(state.dropElapsed, 2)} sn</em></span>
            <span><strong>Çarpma Hızı:</strong> <em id="tuaDropVel">${fmtNum(dm.impactVelBodyMs, 1)} m/s</em></span>
            <span><strong>Ek:</strong> <em id="tuaDropE">${fmtInt(dm.impactEnergyBodyJ)} J</em></span>
          </div>
          <div class="tua3d-metrics">
            <div class="tua3d-metric"><span>Dünya Ağırlığı</span><strong id="tuaWEarth">${fmtInt(dm.weightEarthN)} N</strong></div>
            <div class="tua3d-metric"><span>${escapeHtml(dm.body.label)} Ağırlığı</span><strong id="tuaWBody">${fmtInt(dm.weightBodyN)} N</strong></div>
            <div class="tua3d-metric"><span>Dünya (${state.dropHeightM} m)</span><strong id="tuaTEarth">${fmtNum(dm.timeEarthSec, 2)} sn</strong></div>
            <div class="tua3d-metric"><span>${escapeHtml(dm.body.label)} (${state.dropHeightM} m)</span><strong id="tuaTBody">${tBody}</strong></div>
          </div>
          <p class="tua3d-note">${escapeHtml(dm.body.note)}</p>
          ${renderSimLinksHtml(['FİZ.11.1.2'])}
        `;
      }
    } else if (st.id === 'missions') {
      const byCode = getSimByCodeMap();
      bodyHtml = `
        <div class="tua3d-mission-list">
          ${TUA_MISSIONS.map((m) => {
            const firstSim = m.simCodes.map((c) => byCode.get(c)).find(Boolean);
            const isSel = state.activeMissionId === m.id;
            return `
              <article class="tua3d-mission-card${isSel ? ' active' : ''}" data-mission-card="${m.id}" style="--m-accent:${m.accent}">
                <div class="tua3d-m-head">
                  <strong>${escapeHtml(m.title)}</strong>
                  <span>${escapeHtml(m.badge)}</span>
                </div>
                <p>${escapeHtml(m.summary)}</p>
                <div class="tua3d-m-phys"><strong>Fizik bağı:</strong> ${escapeHtml(m.physics)}</div>
                <div class="tua3d-m-actions">
                  <button type="button" class="tua3d-ghost-btn" data-mission-holo="${m.id}">Hologram</button>
                  <button type="button" class="tua3d-ghost-btn" data-mission-speak="${m.id}">Dinle</button>
                  <button type="button" class="tua3d-ghost-btn" data-mission-focus="${m.station}" data-mission-exhibit="${m.exhibit || ''}" data-mission-orbit="${m.orbitPreset}">${m.exhibit ? 'Sergiye Git' : 'İstasyona Git'}</button>
                  ${firstSim ? `<button type="button" class="tua3d-sim-pill" data-open-sim="${escapeHtml(firstSim.code)}">${escapeHtml(firstSim.code)} →</button>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    }

    panelEl.innerHTML = `
      <div class="tua3d-panel-head">
        <div>
          <span class="tua3d-eyebrow">${escapeHtml(st.eyebrow)}</span>
          <h2>${escapeHtml(st.label)}</h2>
        </div>
        <button type="button" class="tua3d-panel-close" aria-label="Paneli kapat">✕</button>
      </div>
      <div class="tua3d-panel-body">${bodyHtml}</div>
    `;

    panelEl.querySelector('.tua3d-panel-close')?.addEventListener('click', () => focusOverview());
    bindPanelEvents();
    bindSimLinks(panelEl);
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
  }

  function bindPanelEvents() {
    if (!panelEl) return;
    panelEl.querySelectorAll('[data-orbit-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = ORBIT_PRESETS.find((x) => x.id === btn.dataset.orbitPreset);
        if (!p) return;
        state.orbitPreset = p.id;
        state.altKm = p.altKm;
        updateCustomOrbitGeometry();
        sfx.tick();
        telemetryDirty = true;
        checkOrbitQuests();
        renderPanel();
      });
    });
    panelEl.querySelector('#tuaAltRange')?.addEventListener('input', (ev) => {
      state.orbitPreset = null;
      state.altKm = Number(ev.target.value);
      updateCustomOrbitGeometry();
      telemetryDirty = true;
      checkOrbitQuests();
      const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
      panelEl.querySelector('#tuaAltVal').textContent = `${fmtInt(state.altKm)} km`;
      panelEl.querySelector('#tuaVelVal').textContent = `${fmtNum(ell.vPerigeeKmS, 2)} km/s`;
      panelEl.querySelector('#tuaVapoVal').textContent = `${fmtNum(ell.vApogeeKmS, 2)} km/s`;
      panelEl.querySelector('#tuaPerVal').textContent = fmtPeriod(ell.periodSec);
      panelEl.querySelector('#tuaGravVal').textContent = `${fmtInt(ell.apogeeAltKm)} km`;
      panelEl.querySelectorAll('[data-orbit-preset]').forEach((b) => b.classList.remove('active'));
    });
    panelEl.querySelector('#tuaEccRange')?.addEventListener('input', (ev) => {
      state.orbitPreset = null;
      state.orbitEcc = Number(ev.target.value);
      updateCustomOrbitGeometry();
      telemetryDirty = true;
      const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
      panelEl.querySelector('#tuaEccVal').textContent = fmtNum(state.orbitEcc, 2);
      panelEl.querySelector('#tuaVelVal').textContent = `${fmtNum(ell.vPerigeeKmS, 2)} km/s`;
      panelEl.querySelector('#tuaVapoVal').textContent = `${fmtNum(ell.vApogeeKmS, 2)} km/s`;
      panelEl.querySelector('#tuaPerVal').textContent = fmtPeriod(ell.periodSec);
      panelEl.querySelector('#tuaGravVal').textContent = `${fmtInt(ell.apogeeAltKm)} km`;
    });
    panelEl.querySelector('#tuaIncRange')?.addEventListener('input', (ev) => {
      state.orbitInc = Number(ev.target.value);
      updateCustomOrbitGeometry();
      telemetryDirty = true;
      panelEl.querySelector('#tuaIncVal').textContent = `${state.orbitInc}°`;
    });
    panelEl.querySelector('#btnTuaVectors')?.addEventListener('click', () => {
      state.showOrbitVectors = !state.showOrbitVectors;
      if (orbitVectorsGroup) orbitVectorsGroup.visible = state.showOrbitVectors;
      sfx.tick();
      renderPanel();
    });
    panelEl.querySelector('#btnTuaShadow')?.addEventListener('click', () => {
      state.showEarthShadow = !state.showEarthShadow;
      if (earthShadowCone) earthShadowCone.visible = Boolean(state.showEarthShadow || state.eclipse);
      sfx.tick();
      renderPanel();
    });
    panelEl.querySelector('#btnTuaLagrange')?.addEventListener('click', () => {
      state.showLagrange = !state.showLagrange;
      if (lagrangeGroup) lagrangeGroup.visible = state.showLagrange;
      sfx.tick();
      announce(state.showLagrange ? 'Dünya–Ay Lagrange L1–L5 denge noktaları gösteriliyor.' : 'Lagrange noktaları gizlendi.');
      renderPanel();
    });
    panelEl.querySelector('#btnTuaKeplerLog')?.addEventListener('click', () => {
      const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
      state.keplerSamples = [...state.keplerSamples.slice(-4), { hKm: state.altKm, velKmS: ell.vPerigeeKmS, periodLabel: fmtPeriod(ell.periodSec) }];
      sfx.tick();
      showToast('Yörünge ölçümü gözlem tablosuna eklendi.');
      renderPanel();
    });
    panelEl.querySelector('#btnTuaKeplerClear')?.addEventListener('click', () => {
      state.keplerSamples = [];
      sfx.tick();
      renderPanel();
    });

    panelEl.querySelector('#btnTuaHohmann')?.addEventListener('click', () => {
      hohmannActive = !hohmannActive;
      hohmannPhase = 0;
      if (hohmannGroup) hohmannGroup.visible = hohmannActive;
      gameEnhancer?.foley?.selectChime?.();
      if (hohmannActive) {
        completeQuest('hohmann-transfer');
        gameEnhancer?.addTrauma?.(0.16);
        announce('Hohmann LEO → GEO eliptik transfer yörüngesi başlatıldı.');
      }
      telemetryDirty = true;
      renderPanel();
    });

    const syncLaunchPreview = () => {
      buildLaunchTrajectoryCurve();
      updateConsoleScreen('launch');
      telemetryDirty = true;
      const r = evaluateLaunchProfile(state.launchAngle, state.launchDv);
      const tsiol = computeTsiolkovskyPropellant(state.launchDv, 340);
      const box = panelEl.querySelector('#tuaLaunchOut');
      if (box) {
        box.className = `tua3d-callout tone-${r.tone}`;
        box.innerHTML = `<strong>${escapeHtml(r.label)}</strong><span>${escapeHtml(r.detail)}</span>`;
      }
      const fuelFill = panelEl.querySelector('#tuaFuelFill');
      if (fuelFill) fuelFill.style.width = `${Math.min(100, tsiol.propellantPct).toFixed(1)}%`;
      const fuelCap = panelEl.querySelector('#tuaFuelCap');
      if (fuelCap) fuelCap.textContent = `Yakıt: %${fmtNum(tsiol.propellantPct, 1)} · Kütle oranı: ${fmtNum(tsiol.massRatio, 1)}× · Faydalı yük: %${fmtNum(tsiol.payloadFractionPct, 1)}`;
    };

    panelEl.querySelectorAll('[data-launch-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = LAUNCH_PRESETS.find((x) => x.id === btn.dataset.launchPreset);
        if (!p) return;
        state.launchAngle = p.angle;
        state.launchDv = p.dv;
        state.launchResult = null;
        buildLaunchTrajectoryCurve();
        updateConsoleScreen('launch');
        telemetryDirty = true;
        sfx.tick();
        renderPanel();
      });
    });

    panelEl.querySelector('#tuaAngleRange')?.addEventListener('input', (ev) => {
      state.launchAngle = Number(ev.target.value);
      panelEl.querySelector('#tuaAngleVal').textContent = `${state.launchAngle}°`;
      if (!state.launchActive) {
        state.launchResult = null;
        syncLaunchPreview();
      }
    });
    const syncTsiolkovskyToDv = () => {
      const dv = Math.max(2.0, Math.min(11.8, state.exhaustVelKmS * Math.log(Math.max(1.2, state.massRatio))));
      state.launchDv = Math.round(dv * 10) / 10;
      const dvRange = panelEl.querySelector('#tuaDvRange');
      if (dvRange) dvRange.value = String(state.launchDv);
      const dvVal = panelEl.querySelector('#tuaDvVal');
      if (dvVal) dvVal.textContent = `${fmtNum(state.launchDv, 1)} km/s`;
      if (!state.launchActive) {
        state.launchResult = null;
        syncLaunchPreview();
      }
    };
    panelEl.querySelector('#tuaMassRatioRange')?.addEventListener('input', (ev) => {
      state.massRatio = Number(ev.target.value);
      const el = panelEl.querySelector('#tuaMassRatioVal');
      if (el) el.textContent = `${fmtNum(state.massRatio, 1)}×`;
      syncTsiolkovskyToDv();
    });
    panelEl.querySelector('#tuaExhaustVelRange')?.addEventListener('input', (ev) => {
      state.exhaustVelKmS = Number(ev.target.value);
      const el = panelEl.querySelector('#tuaExhaustVelVal');
      if (el) el.textContent = `${fmtNum(state.exhaustVelKmS, 2)} km/s`;
      syncTsiolkovskyToDv();
    });
    panelEl.querySelector('#tuaDvRange')?.addEventListener('input', (ev) => {
      state.launchDv = Number(ev.target.value);
      state.massRatio = Math.min(14, Math.max(2, Math.exp(state.launchDv / Math.max(1.5, state.exhaustVelKmS))));
      panelEl.querySelector('#tuaDvVal').textContent = `${fmtNum(state.launchDv, 1)} km/s`;
      const mrEl = panelEl.querySelector('#tuaMassRatioVal');
      const mrRange = panelEl.querySelector('#tuaMassRatioRange');
      if (mrEl) mrEl.textContent = `${fmtNum(state.massRatio, 1)}×`;
      if (mrRange) mrRange.value = state.massRatio.toFixed(1);
      if (!state.launchActive) {
        state.launchResult = null;
        syncLaunchPreview();
      }
    });
    const resetLaunchBooster = () => {
      state.stageSeparated = false;
      if (launchBoosterStage) {
        launchBoosterStage.position.set(0, 0, 0);
        launchBoosterStage.rotation.set(0, 0, 0);
        launchBoosterStage.visible = true;
      }
    };
    panelEl.querySelector('#btnTuaLaunch')?.addEventListener('click', () => {
      state.launchResult = evaluateLaunchProfile(state.launchAngle, state.launchDv);
      state.launchActive = true;
      state.launchCountdown = prefersReducedMotion() ? 0 : 1.8;
      state.launchProgress = 0;
      resetLaunchBooster();
      if (launchRocket) {
        launchRocket.position.set(0, launchPadOriginY, 0);
        launchRocket.rotation.set(0, 0, 0);
      }
      sfx.countdown();
      telemetryDirty = true;
      if (state.launchResult.outcome === 'orbit') completeQuest('first-orbit-launch');
      announce(`Fırlatma başlatıldı: ${state.launchResult.label}`);
      renderPanel();
    });
    panelEl.querySelector('#btnTuaLaunchReset')?.addEventListener('click', () => {
      state.launchActive = false;
      state.launchCountdown = 0;
      state.launchProgress = 0;
      state.launchResult = null;
      resetLaunchBooster();
      if (launchRocket) {
        launchRocket.position.set(0, launchPadOriginY, 0);
        launchRocket.rotation.set(0, 0, 0);
      }
      if (launchFlame) launchFlame.visible = false;
      if (launchLight) launchLight.intensity = 0;
      telemetryDirty = true;
      updateConsoleScreen('launch');
      renderPanel();
    });

    panelEl.querySelectorAll('[data-comms-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.commsTarget = btn.dataset.commsTarget;
        syncCommsBandVisuals();
        updateConsoleScreen('comms');
        telemetryDirty = true;
        sfx.tick();
        renderPanel();
      });
    });
    panelEl.querySelectorAll('[data-comms-band]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.commsBand = btn.dataset.commsBand;
        syncCommsBandVisuals();
        updateConsoleScreen('comms');
        telemetryDirty = true;
        sfx.tick();
        renderPanel();
      });
    });
    panelEl.querySelectorAll('[data-comms-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.commsWeather = btn.dataset.commsWeather;
        updateConsoleScreen('comms');
        telemetryDirty = true;
        sfx.tick();
        renderPanel();
      });
    });
    panelEl.querySelector('#btnTuaPing')?.addEventListener('click', () => {
      state.commsPingActive = true;
      state.commsPingT = 0;
      sfx.ping();
      telemetryDirty = true;
      if (state.commsTarget === 'mars') completeQuest('mars-ping');
      const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
      announce(`${link.target.label} yönüne sinyal gönderildi. Çift yön süre: ${fmtLightTime(link.roundTripSec)}.`);
    });
    panelEl.querySelector('#tuaDopplerRange')?.addEventListener('input', (ev) => {
      state.dopplerVelKmS = Number(ev.target.value);
      const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
      panelEl.querySelector('#tuaDopplerVal').textContent = `${state.dopplerVelKmS > 0 ? '+' : ''}${state.dopplerVelKmS} bin km/s`;
      const cap = state.dopplerVelKmS === 0
        ? `Kayma yok · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`
        : (state.dopplerVelKmS < 0
          ? `Maviye kayma (yaklaşıyor) · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`
          : `Kırmızıya kayma (uzaklaşıyor) · H-α ${fmtNum(link.shiftedLambdaNm, 1)} nm`);
      panelEl.querySelector('#tuaDopplerCap').textContent = cap;
      const marker = panelEl.querySelector('.tua3d-doppler-marker');
      if (marker) marker.style.left = `${Math.round(50 + (state.dopplerVelKmS / 50) * 44)}%`;
      updateConsoleScreen('comms');
    });

    panelEl.querySelectorAll('[data-power-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.powerTab = btn.dataset.powerTab;
        renderPanel();
      });
    });
    const syncSolarPanelReadout = () => {
      syncSolarVisuals();
      updateConsoleScreen('power');
      telemetryDirty = true;
      const eff = Math.cos((state.solarAngle * Math.PI) / 180);
      const outW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * eff);
      const netW = outW - 480;
      const outEl = panelEl.querySelector('#tuaPowOut');
      const effEl = panelEl.querySelector('#tuaPowEff');
      const netEl = panelEl.querySelector('#tuaPowNet');
      const chartWrap = panelEl.querySelector('#tuaSolarChartWrap');
      if (outEl) outEl.textContent = `${fmtInt(outW)} W`;
      if (effEl) effEl.textContent = `%${Math.round(eff * 100)}`;
      if (netEl) netEl.textContent = `${netW >= 0 ? '+' : ''}${fmtInt(netW)} W`;
      if (chartWrap) chartWrap.innerHTML = buildSolarChartSvg(state.solarAngle, state.solarIntensity, state.eclipse);
    };
    panelEl.querySelector('#tuaSolarAngRange')?.addEventListener('input', (ev) => {
      state.solarAngle = Number(ev.target.value);
      panelEl.querySelector('#tuaSolarAngVal').textContent = `${state.solarAngle}°`;
      syncSolarPanelReadout();
    });
    panelEl.querySelector('#tuaSolarIntRange')?.addEventListener('input', (ev) => {
      state.solarIntensity = Number(ev.target.value);
      panelEl.querySelector('#tuaSolarIntVal').textContent = `%${state.solarIntensity}`;
      syncSolarPanelReadout();
    });
    panelEl.querySelector('#btnTuaEclipse')?.addEventListener('click', () => {
      state.eclipse = !state.eclipse;
      syncSolarVisuals();
      updateConsoleScreen('power');
      sfx.tick();
      telemetryDirty = true;
      renderPanel();
    });
    panelEl.querySelectorAll('[data-grav-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gravityBody = btn.dataset.gravBody;
        state.dropActive = false;
        state.dropElapsed = 0;
        if (dropBallEarth) dropBallEarth.position.y = DROP_TOP_Y;
        if (dropBallOther) dropBallOther.position.y = DROP_TOP_Y;
        updateConsoleScreen('power');
        sfx.tick();
        renderPanel();
      });
    });
    const syncDropReadout = () => {
      const dm = computeDropMetrics(state.gravityBody, state.dropHeightM, state.massKg);
      const wE = panelEl.querySelector('#tuaWEarth');
      const wB = panelEl.querySelector('#tuaWBody');
      const tE = panelEl.querySelector('#tuaTEarth');
      const tB = panelEl.querySelector('#tuaTBody');
      const vEl = panelEl.querySelector('#tuaDropVel');
      const eEl = panelEl.querySelector('#tuaDropE');
      const btn = panelEl.querySelector('#btnTuaDrop');
      if (wE) wE.textContent = `${fmtInt(dm.weightEarthN)} N`;
      if (wB) wB.textContent = `${fmtInt(dm.weightBodyN)} N`;
      if (tE) tE.textContent = `${fmtNum(dm.timeEarthSec, 2)} sn`;
      if (tB) tB.textContent = dm.timeBodySec !== null ? `${fmtNum(dm.timeBodySec, 2)} sn` : 'Süzülür';
      if (vEl) vEl.textContent = `${fmtNum(dm.impactVelBodyMs, 1)} m/s`;
      if (eEl) eEl.textContent = `${fmtInt(dm.impactEnergyBodyJ)} J`;
      if (btn) btn.textContent = `Düşüş Tüpünde ${state.dropHeightM} m’den Bırak`;
    };
    panelEl.querySelector('#tuaMassRange')?.addEventListener('input', (ev) => {
      state.massKg = Number(ev.target.value);
      panelEl.querySelector('#tuaMassVal').textContent = `${state.massKg} kg`;
      syncDropReadout();
    });
    panelEl.querySelector('#tuaDropHRange')?.addEventListener('input', (ev) => {
      state.dropHeightM = Number(ev.target.value);
      panelEl.querySelector('#tuaDropHVal').textContent = `${state.dropHeightM} m`;
      telemetryDirty = true;
      syncDropReadout();
    });
    panelEl.querySelector('#btnTuaDrop')?.addEventListener('click', () => {
      state.dropActive = true;
      state.dropElapsed = 0;
      impactFlashEarth = 0;
      impactFlashOther = 0;
      if (dropBallEarth) dropBallEarth.position.y = DROP_TOP_Y;
      if (dropBallOther) dropBallOther.position.y = DROP_TOP_Y;
      sfx.drop();
      if (state.gravityBody === 'moon') completeQuest('moon-drop');
      const body = GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0];
      announce(`Dünya ve ${body.label} çekim ivmeleriyle ${state.dropHeightM} metre düşüş başlatıldı.`);
    });

    panelEl.querySelectorAll('[data-mission-holo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeMissionId = btn.dataset.missionHolo;
        syncMissionHolo();
        updateConsoleScreen('missions');
        sfx.tick();
        renderPanel();
      });
    });

    panelEl.querySelectorAll('[data-mission-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mid = btn.dataset.missionSpeak;
        state.activeMissionId = mid;
        syncMissionHolo();
        updateConsoleScreen('missions');
        sfx.tick();
        renderPanel();
        speakItem(`mission:${mid}`);
      });
    });

    panelEl.querySelectorAll('[data-mission-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exId = btn.dataset.missionExhibit;
        if (exId) {
          focusExtraExhibit(exId);
          return;
        }
        const orbitId = btn.dataset.missionOrbit;
        const p = ORBIT_PRESETS.find((x) => x.id === orbitId);
        if (p) {
          state.orbitPreset = p.id;
          state.altKm = p.altKm;
          updateCustomOrbitGeometry();
        }
        focusStation(btn.dataset.missionFocus || 'orbit');
      });
    });
  }

  function renderExtraExhibitPanel(ex) {
    if (!panelEl || !ex) return;
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    panelEl.style.setProperty('--st-accent', ex.accent);
    let interactiveHtml = '';
    if (ex.id === 'orrery' && tuaExhibits) {
      const spd = tuaExhibits.getOrrerySpeed?.() ?? 1.0;
      const focusP = tuaExhibits.getOrreryFocusPlanet?.() || null;
      const pInfo = ORRERY_PLANETS.find((p) => p.kind === focusP);
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Canlı Yörünge Kontrolü</span>
          <label class="tua3d-slider-row">
            <span>Yörünge Zaman Hızı · <strong id="tuaOrrerySpdVal">${spd.toFixed(1)}×</strong></span>
            <input type="range" id="tuaOrrerySpdRange" min="0.2" max="4.0" step="0.2" value="${spd.toFixed(1)}" />
          </label>
          <span class="tua3d-sec-label" style="margin-top:6px">Gezegen Odakla (Kepler 3. Yasası)</span>
          <div class="tua3d-chips">
            <button type="button" class="tua3d-chip${!focusP ? ' active' : ''}" data-orrery-planet="">Tümü</button>
            ${ORRERY_PLANETS.map((p) => `
              <button type="button" class="tua3d-chip${focusP === p.kind ? ' active' : ''}" data-orrery-planet="${p.kind}">${escapeHtml(p.label)}</button>
            `).join('')}
          </div>
          ${pInfo ? `
            <div class="tua3d-metrics" style="margin-top:6px">
              <div class="tua3d-metric"><span>Güneş’e Uzaklık</span><strong>${fmtNum(pInfo.au, 2)} AU</strong></div>
              <div class="tua3d-metric"><span>Dolanım Süresi</span><strong>${fmtNum(pInfo.periodYr, 2)} yıl</strong></div>
              <div class="tua3d-metric"><span>Yörünge Hızı</span><strong>${fmtNum(pInfo.speedKmS, 1)} km/s</strong></div>
            </div>
          ` : ''}
        </div>
      `;
    } else if (ex.id === 'eva' && tuaExhibits) {
      const cfg = tuaExhibits.getEvaConfig?.() || { visorDown: true, lampsOn: false, thermalMode: 'sun' };
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">EVA Sistem &amp; Termal Test</span>
          <div class="tua3d-chips">
            <button type="button" class="tua3d-chip${cfg.visorDown ? ' active' : ''}" id="btnEvaVisor">${cfg.visorDown ? 'Altın Vizör: Kapalı' : 'Altın Vizör: Açık'}</button>
            <button type="button" class="tua3d-chip${cfg.lampsOn ? ' active' : ''}" id="btnEvaLamps">${cfg.lampsOn ? 'Kask Farları: Açık' : 'Kask Farları: Kapalı'}</button>
          </div>
          <span class="tua3d-sec-label" style="margin-top:6px">Termal Ortam</span>
          <div class="tua3d-chips">
            <button type="button" class="tua3d-chip${cfg.thermalMode === 'sun' ? ' active' : ''}" data-eva-thermal="sun">Güneş Tarafı (+120 °C)</button>
            <button type="button" class="tua3d-chip${cfg.thermalMode === 'shadow' ? ' active' : ''}" data-eva-thermal="shadow">Gölge Tarafı (-150 °C)</button>
          </div>
        </div>
      `;
    } else if (ex.id === 'rover' && tuaExhibits) {
      const driving = Boolean(tuaExhibits.isRoverDriving?.());
      const laserOn = Boolean(tuaExhibits.isRoverLaserActive?.());
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Canlı Krater Sürüş &amp; Analiz</span>
          <div class="tua3d-btn-row">
            <button type="button" class="tua3d-primary-btn" id="btnTuaRoverDrive">${driving ? 'Sürüşü Durdur' : 'Sürüş Testi'}</button>
            <button type="button" class="tua3d-ghost-btn${laserOn ? ' active' : ''}" id="btnTuaRoverLaser">${laserOn ? 'Lazer: Açık' : 'Lazer Spektrometre'}</button>
          </div>
        </div>
      `;
    } else if (ex.id === 'telescope' && tuaExhibits) {
      const curTgt = tuaExhibits.getTelescopeTarget?.() || 'orion';
      const targets = tuaExhibits.TELE_TARGETS || {};
      const activeInfo = targets[curTgt];
      const tCfg = tuaExhibits.getTelescopeConfig?.() || { showRays: true, spectrum: 'ir' };
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Hedef Gök Cismine Yönlendir</span>
          <div class="tua3d-chips">
            ${Object.entries(targets).map(([k, info]) => `
              <button type="button" class="tua3d-chip ${k === curTgt ? 'active' : ''}" data-tele-target="${k}">${escapeHtml(info.label)}</button>
            `).join('')}
          </div>
          ${activeInfo ? `<p class="tua3d-note" style="margin-top:6px">Uzaklık: <strong>${escapeHtml(activeInfo.dist)}</strong></p>` : ''}
          <span class="tua3d-sec-label" style="margin-top:6px">Optik Işın Yolu &amp; Spektrum</span>
          <div class="tua3d-chips">
            <button type="button" class="tua3d-chip${tCfg.showRays ? ' active' : ''}" id="btnTeleRays">${tCfg.showRays ? 'Işın Yolu: Açık' : 'Işın Yolu: Kapalı'}</button>
            <button type="button" class="tua3d-chip${tCfg.spectrum === 'ir' ? ' active' : ''}" data-tele-spec="ir">Kızılötesi (%98)</button>
            <button type="button" class="tua3d-chip${tCfg.spectrum === 'visible' ? ' active' : ''}" data-tele-spec="visible">Görünür Işık</button>
          </div>
        </div>
      `;
    } else if (ex.id === 'flight') {
      const g = state.goNoGo;
      const allGo = g.fido && g.eecom && g.telem && g.capcom;
      const units = [
        { id: 'fido', code: 'YÖRÜNGE', role: 'Uçuş Dinamiği' },
        { id: 'eecom', code: 'GÜÇ & ISI', role: 'Enerji & Termal' },
        { id: 'telem', code: 'TELEMETRİ', role: 'Veri & İzleme' },
        { id: 'capcom', code: 'HABERLEŞME', role: 'Mürettebat Hattı' }
      ];
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Fırlatma Öncesi Hazırlık Yoklaması</span>
          <div class="tua3d-gonogo-grid">
            ${units.map((u) => `
              <button type="button" class="tua3d-gonogo-btn${g[u.id] ? ' is-go' : ''}" data-gonogo-unit="${u.id}">
                <strong>${u.code}</strong>
                <span>${u.role}</span>
                <em>${g[u.id] ? '● HAZIR' : '○ BEKLİYOR'}</em>
              </button>
            `).join('')}
          </div>
          <div class="tua3d-btn-row" style="margin-top:8px">
            <button type="button" class="tua3d-primary-btn" id="btnFlightLaunch" ${allGo ? '' : 'disabled'}>${allGo ? 'T-3 Fırlatma Yetkisi Ver' : '4 Birim Onayı Gerekli'}</button>
            <button type="button" class="tua3d-ghost-btn" id="btnFlightResetPoll">Sıfırla</button>
          </div>
        </div>
        <div class="tua3d-crisis-box${state.crisisActive ? ' is-alert' : ''}">
          <span class="tua3d-sec-label">Güneş Fırtınası Kriz Tatbikatı</span>
          <p class="tua3d-note">${state.crisisActive ? 'ALARM: X-sınıfı güneş patlaması Ka-bandı bağlantısını kesti! Uyduyu korumak için S-bandı güvenli moda geçin.' : 'Salon ışıklarını kırmızı alarma geçirip acil haberleşme protokolünü test edin.'}</p>
          <div class="tua3d-btn-row">
            ${state.crisisActive
              ? '<button type="button" class="tua3d-primary-btn" id="btnFlightCrisisResolve">S-Bandı Güvenli Moda Geç</button>'
              : '<button type="button" class="tua3d-ghost-btn" id="btnFlightCrisisStart">Kriz Tatbikatını Başlat</button>'}
          </div>
        </div>
      `;
    }
    panelEl.innerHTML = `
      <div class="tua3d-panel-head" style="--st-accent:${ex.accent}">
        <div>
          <span class="tua3d-eyebrow">${escapeHtml(ex.eyebrow)}</span>
          <h3>${escapeHtml(ex.title)}</h3>
        </div>
        <button type="button" class="tua3d-panel-close" id="btnTuaPanelClose" aria-label="Paneli kapat">✕</button>
      </div>
      <div class="tua3d-panel-body">
        <p class="tua3d-note">${escapeHtml(ex.summary)}</p>
        ${interactiveHtml}
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Fizik İlkesi</span>
          <p class="tua3d-note">${escapeHtml(ex.physics)}</p>
        </div>
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Öne Çıkan Bilgiler</span>
          <ul class="tua3d-fact-list">
            ${ex.facts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
        ${renderSimLinksHtml(ex.simCodes)}
      </div>
    `;
    panelEl.querySelector('#btnTuaPanelClose')?.addEventListener('click', () => focusOverview());
    panelEl.querySelector('#tuaOrrerySpdRange')?.addEventListener('input', (ev) => {
      const val = parseFloat(ev.target.value) || 1;
      tuaExhibits?.setOrrerySpeed?.(val);
      const lbl = panelEl.querySelector('#tuaOrrerySpdVal');
      if (lbl) lbl.textContent = `${val.toFixed(1)}×`;
    });
    panelEl.querySelectorAll('[data-orrery-planet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tuaExhibits?.setOrreryFocusPlanet?.(btn.dataset.orreryPlanet || null);
        sfx.tick();
        renderExtraExhibitPanel(ex);
      });
    });
    panelEl.querySelector('#btnEvaVisor')?.addEventListener('click', () => {
      const cur = tuaExhibits?.getEvaConfig?.() || { visorDown: true };
      tuaExhibits?.setEvaConfig?.({ visorDown: !cur.visorDown });
      completeQuest('eva-thermal');
      sfx.tick();
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelector('#btnEvaLamps')?.addEventListener('click', () => {
      const cur = tuaExhibits?.getEvaConfig?.() || { lampsOn: false };
      tuaExhibits?.setEvaConfig?.({ lampsOn: !cur.lampsOn });
      sfx.tick();
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelectorAll('[data-eva-thermal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tuaExhibits?.setEvaConfig?.({ thermalMode: btn.dataset.evaThermal });
        completeQuest('eva-thermal');
        sfx.tick();
        renderExtraExhibitPanel(ex);
      });
    });
    panelEl.querySelector('#btnTuaRoverDrive')?.addEventListener('click', () => {
      const next = !tuaExhibits?.isRoverDriving?.();
      tuaExhibits?.setRoverDrive?.(next);
      gameEnhancer?.foley?.selectChime?.();
      if (next) gameEnhancer?.addTrauma?.(0.12);
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelector('#btnTuaRoverLaser')?.addEventListener('click', () => {
      const next = !tuaExhibits?.isRoverLaserActive?.();
      tuaExhibits?.setRoverLaser?.(next);
      sfx.tick();
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelectorAll('[data-tele-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tuaExhibits?.setTelescopeTarget?.(btn.dataset.teleTarget);
        gameEnhancer?.foley?.selectChime?.();
        renderExtraExhibitPanel(ex);
      });
    });
    panelEl.querySelector('#btnTeleRays')?.addEventListener('click', () => {
      const cur = tuaExhibits?.getTelescopeConfig?.() || { showRays: true };
      tuaExhibits?.setTelescopeConfig?.({ showRays: !cur.showRays });
      completeQuest('telescope-ir');
      sfx.tick();
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelectorAll('[data-tele-spec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tuaExhibits?.setTelescopeConfig?.({ spectrum: btn.dataset.teleSpec });
        completeQuest('telescope-ir');
        sfx.tick();
        renderExtraExhibitPanel(ex);
      });
    });
    panelEl.querySelectorAll('[data-gonogo-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const u = btn.dataset.gonogoUnit;
        if (!u || !(u in state.goNoGo)) return;
        state.goNoGo[u] = !state.goNoGo[u];
        sfx.tick();
        renderExtraExhibitPanel(ex);
      });
    });
    panelEl.querySelector('#btnFlightResetPoll')?.addEventListener('click', () => {
      state.goNoGo = { fido: false, eecom: false, telem: false, capcom: false };
      sfx.tick();
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelector('#btnFlightLaunch')?.addEventListener('click', () => {
      const g = state.goNoGo;
      if (!(g.fido && g.eecom && g.telem && g.capcom)) return;
      state.launchAngle = 64;
      state.launchDv = 9.2;
      state.launchResult = evaluateLaunchProfile(state.launchAngle, state.launchDv);
      state.launchActive = true;
      state.launchCountdown = prefersReducedMotion() ? 0 : 2.6;
      state.launchProgress = 0;
      state.stageSeparated = false;
      if (launchBoosterStage) { launchBoosterStage.position.set(0, 0, 0); launchBoosterStage.rotation.set(0, 0, 0); launchBoosterStage.visible = true; }
      if (launchRocket) { launchRocket.position.set(0, launchPadOriginY, 0); launchRocket.rotation.set(0, 0, 0); }
      sfx.countdown();
      completeQuest('first-orbit-launch');
      showToast('Uçuş Komuta: Tüm birimler hazır — Fırlatma rampasına geçiliyor!');
      focusStation('launch');
    });
    panelEl.querySelector('#btnFlightCrisisStart')?.addEventListener('click', () => {
      state.crisisActive = true;
      state.commsWeather = 'storm';
      state.commsBand = 'optical';
      telemetryDirty = true;
      gameEnhancer?.addTrauma?.(0.28);
      sfx.countdown();
      showToast('KRİZ ALARMI: Güneş fırtınası! S-Bandı güvenli moda geçin.');
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelector('#btnFlightCrisisResolve')?.addEventListener('click', () => {
      state.crisisActive = false;
      state.commsBand = 'radio';
      state.commsWeather = 'clear';
      telemetryDirty = true;
      gameEnhancer?.foley?.selectChime?.();
      showToast('Kriz çözüldü: S-Bandı bağlantısı ve salon nominal moda döndü.');
      renderExtraExhibitPanel(ex);
    });
    bindSimLinks(panelEl);
  }

  function focusExtraExhibit(exhibitId) {
    const ex = TUA_EXTRA_EXHIBITS[exhibitId];
    if (!ex) return;
    activeStationId = null;
    activeExhibitId = ex.id;
    telemetryDirty = true;
    syncTabs();
    renderExtraExhibitPanel(ex);
    flyTo(ex.camPos, ex.camTarget);
    gameEnhancer?.foley?.selectChime?.();
    gameEnhancer?.setFocusRing?.(ex.camTarget, parseInt(ex.accent.replace('#', ''), 16) || 0x38bdf8);
    announce(`${ex.title} sergisi inceleniyor.`);
  }

  function focusStation(stationId) {
    const st = STATION_BY_ID.get(stationId);
    if (!st) return;
    activeExhibitId = null;
    activeStationId = st.id;
    telemetryDirty = true;
    syncTabs();
    renderPanel();
    flyTo(st.camPos, st.camTarget);
    gameEnhancer?.foley?.selectChime?.();
    gameEnhancer?.setFocusRing?.(st.camTarget, parseInt(st.accent.replace('#', ''), 16) || 0x38bdf8);
    announce(`${st.label} istasyonu seçildi.`);
  }

  function focusOverview() {
    activeStationId = null;
    activeExhibitId = null;
    telemetryDirty = true;
    syncTabs();
    renderPanel();
    flyTo(OVERVIEW_CAM.pos, OVERVIEW_CAM.target);
    gameEnhancer?.setFocusRing?.(null);
    announce('Komuta odası genel görünümüne dönüldü.');
  }

  function tagPickable(obj, stationId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.tuaStationId = stationId;
        pickMeshes.push(child);
      }
    });
  }

  function upgradeMissionModel(id, stationId, fallback, scale = 1) {
    if (window.location.protocol === 'file:') return;
    const owningScene = scene;
    const parent = fallback.parent;
    const url = new URL(`assets/models/tua/${id}.glb`, document.baseURI).href;
    void loadCityGLB(THREE, url, { cache: false }).then((model) => {
      if (scene !== owningScene || fallback.parent !== parent) {
        disposeMissionMeshes(model);
        return;
      }
      const oldParts = new Set();
      fallback.traverse((part) => oldParts.add(part));
      for (let i = pickMeshes.length - 1; i >= 0; i--) {
        if (oldParts.has(pickMeshes[i])) pickMeshes.splice(i, 1);
      }
      model.name = `TUA GLB · ${id}`;
      model.position.copy(fallback.position);
      model.quaternion.copy(fallback.quaternion);
      model.scale.setScalar(scale);
      model.traverse((part) => {
        if (part.userData.depthWrite === false && part.material) part.material.depthWrite = false;
      });
      parent.add(model);
      tagPickable(model, stationId);
      fallback.removeFromParent();
      disposeMissionMeshes(fallback);
    }).catch((error) => console.warn(`TUA GLB yüklenemedi (${id})`, error));
  }

  function buildConsoleDesk(stationId, accentHex, screenSpec) {
    const station = STATION_BY_ID.get(stationId);
    const [x, z, rotY] = station.placement;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    group.name = `TUA istasyonu · ${station.label}`;
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1b2736, metalness: 0.56, roughness: 0.34 });
    const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x2c3e52, metalness: 0.68, roughness: 0.28 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd4a06a, metalness: 0.80, roughness: 0.26 });

    // Fallback desk chassis (swapped seamlessly by CAD+Blender tua-console-desk.glb when available)
    const deskFallback = new THREE.Group();
    deskFallback.name = 'TUA Konsol Yedek Gövde';
    group.add(deskFallback);

    const footing = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.10, 1.72), carbonMat);
    footing.position.y = 0.05;
    deskFallback.add(footing);
    for (const lx of [-1.32, 1.32]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.86, 1.12), titaniumMat);
      side.position.set(lx, 0.48, 0.04);
      deskFallback.add(side);
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.84, 0.04), bronzeMat);
      sideTrim.position.set(lx, 0.48, 0.61);
      deskFallback.add(sideTrim);
    }
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.72, 0.92), carbonMat);
    apron.position.set(0, 0.48, -0.04);
    deskFallback.add(apron);

    const top = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.11, 1.40), titaniumMat);
    top.position.set(0, 0.96, 0.08);
    deskFallback.add(top);

    const deckTex = makeConsoleDeckTexture(THREE, screenSpec.accent || '#38bdf8');
    const deckOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.58),
      new THREE.MeshBasicMaterial({ map: deckTex })
    );
    deckOverlay.rotation.x = -Math.PI / 2;
    deckOverlay.position.set(-0.46, 1.018, 0.34);
    group.add(deckOverlay);

    const beaconMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.82 });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.032, 0.035), beaconMat);
    beacon.position.set(0, 0.96, 0.785);
    group.add(beacon);
    consoleBeacons.set(stationId, beaconMat);

    // Sleek angled metallic display housing + HD 1024x512 live telemetry glass
    const scrBundle = makeScreenTexture(THREE, screenSpec);
    consoleScreens.set(stationId, scrBundle);
    const scrMat = new THREE.MeshBasicMaterial({ map: scrBundle.tex });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.96), scrMat);
    screen.position.set(-0.32, 1.56, -0.34);
    screen.rotation.x = -0.14;
    group.add(screen);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.08, 0.065), carbonMat);
    frame.position.set(-0.32, 1.56, -0.38);
    frame.rotation.x = -0.14;
    frame.castShadow = true;
    deskFallback.add(frame);
    const frameCap = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.035, 0.08), bronzeMat);
    frameCap.position.set(-0.32, 2.10, -0.45);
    frameCap.rotation.x = -0.14;
    deskFallback.add(frameCap);

    footing.receiveShadow = true;
    top.castShadow = true;
    top.receiveShadow = true;
    apron.castShadow = true;

    upgradeMissionModel('tua-console-desk', stationId, deskFallback, 1);

    const floorPad = new THREE.Mesh(
      new THREE.PlaneGeometry(3.14, 0.045),
      new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
    );
    floorPad.rotation.x = -Math.PI / 2;
    floorPad.position.set(0, 0.022, 0.92);
    group.add(floorPad);

    scene.add(group);
    consoleAnchors.set(stationId, new THREE.Vector3(x, 2.75, z));
    tagPickable(group, stationId);
    return group;
  }

  let envRT = null;
  function buildTuaEnvironment() {
    if (!THREE?.PMREMGenerator || !renderer || !scene) return;
    let pmrem = null;
    let envScene = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      envScene = new THREE.Scene();
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(36, 16, 56),
        new THREE.MeshBasicMaterial({ color: 0x122032, side: THREE.BackSide })
      );
      const topSoftbox = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 36),
        new THREE.MeshBasicMaterial({ color: 0xcce4ff })
      );
      topSoftbox.rotation.x = Math.PI / 2;
      topSoftbox.position.y = 7.8;
      const warmFillA = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 6),
        new THREE.MeshBasicMaterial({ color: 0xf2d6b3, side: THREE.DoubleSide })
      );
      warmFillA.rotation.y = Math.PI / 2;
      warmFillA.position.set(-17.2, 4.0, 0);
      const coolFillB = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 6),
        new THREE.MeshBasicMaterial({ color: 0x7ec8f8, side: THREE.DoubleSide })
      );
      coolFillB.rotation.y = -Math.PI / 2;
      coolFillB.position.set(17.2, 4.0, 0);
      const floorBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 52),
        new THREE.MeshBasicMaterial({ color: 0x243344 })
      );
      floorBounce.rotation.x = -Math.PI / 2;
      floorBounce.position.y = -7.8;
      envScene.add(shell, topSoftbox, warmFillA, coolFillB, floorBounce);
      envRT?.dispose?.();
      envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
    } catch (_) {
      envRT = null;
    } finally {
      if (envScene) disposeMissionMeshes(envScene);
      pmrem?.dispose?.();
    }
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1420);
    scene.fog = new THREE.Fog(0x0c1420, 72, 170);
    buildTuaEnvironment();

    const hall = new THREE.Group();
    hall.name = 'TUA Görev Kontrol Salonu';
    scene.add(hall);
    const wallTex = makeAerospaceWallTexture(THREE);
    const ceramic = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xd4e2f0, metalness: 0.24, roughness: 0.54 });
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x26374a, metalness: 0.54, roughness: 0.36 });
    const floorTex = makeAerospaceFloorTexture(THREE);
    const floorRough = makeAerospaceFloorRoughness(THREE);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughnessMap: floorRough, color: 0xffffff, metalness: 0.20, roughness: 1.0 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd4a06a, metalness: 0.78, roughness: 0.26 });
    const spaceWinTex = makeSpaceWindowTexture(THREE);
    const pane = new THREE.MeshStandardMaterial({
      map: spaceWinTex,
      roughness: 0.18,
      metalness: 0.15,
      emissive: 0x1b3b60,
      emissiveMap: spaceWinTex,
      emissiveIntensity: 0.78
    });
    hallOverheadMats.length = 0;
    const overhead = new THREE.MeshBasicMaterial({ color: 0xd8ecff });
    hallOverheadMats.push(overhead);
    const routeLight = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const fallbackShell = new THREE.Group();
    fallbackShell.name = 'TUA Yedek Salon Kabuğu';
    hall.add(fallbackShell);
    const box = (material, size, position) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      fallbackShell.add(mesh);
      return mesh;
    };

    // Balanced Aerospace Mission Control lighting (crisp contrast, zero bloom blowout)
    hallHemiLight = new THREE.HemisphereLight(0xcbe2fa, 0x28384a, 0.64);
    scene.add(hallHemiLight);
    hallKeyLight = new THREE.DirectionalLight(0xfff3e0, 1.45);
    hallKeyLight.position.set(7, 11.5, 14);
    const isPhoneDev = detectDevicePerfProfile().isPhone;
    if (!isPhoneDev) {
      hallKeyLight.castShadow = true;
      hallKeyLight.shadow.mapSize.set(1024, 1024);
      hallKeyLight.shadow.camera.left = -24;
      hallKeyLight.shadow.camera.right = 24;
      hallKeyLight.shadow.camera.top = 30;
      hallKeyLight.shadow.camera.bottom = -30;
      hallKeyLight.shadow.camera.near = 1;
      hallKeyLight.shadow.camera.far = 68;
      hallKeyLight.shadow.bias = -0.0005;
    }
    scene.add(hallKeyLight);
    hallRimLight = new THREE.DirectionalLight(0x8ec8f6, 0.62);
    hallRimLight.position.set(-12, 8, -14);
    scene.add(hallRimLight);
    hallEarthSpot = new THREE.PointLight(0x60a5fa, 1.45, 18);
    hallEarthSpot.position.set(0, 6.2, 2.4);
    scene.add(hallEarthSpot);
    const wallScreenBounce = new THREE.PointLight(0x93c5fd, 0.85, 24);
    wallScreenBounce.position.set(0, 5.8, -21.5);
    scene.add(wallScreenBounce);
    hallGalleryFillL = new THREE.PointLight(0xfde8cc, 0.88, 26);
    hallGalleryFillL.position.set(-11.5, 6.2, 2.0);
    hallGalleryFillR = new THREE.PointLight(0xd8eeff, 0.88, 26);
    hallGalleryFillR.position.set(11.5, 6.2, 2.0);
    scene.add(hallGalleryFillL, hallGalleryFillR);

    // Full-scale fallback shell matching tua-mission-hall.glb (36m x 56m x 11.4m)
    const floorMesh = box(floorMat, [36.2, 0.34, 56.0], [0, -0.17, 0]);
    floorMesh.receiveShadow = true;
    box(hullMat, [4.2, 0.02, 54.0], [0, 0.007, 0]);
    for (const x of [-2.05, 2.05]) {
      box(routeLight, [0.038, 0.022, 53.6], [x, 0.019, 0]);
    }
    for (const side of [-1, 1]) {
      const x = 17.85 * side;
      box(ceramic, [0.52, 3.10, 55.6], [x, 1.55, 0]);
      box(pane, [0.34, 3.60, 55.6], [x, 4.90, 0]);
      box(ceramic, [0.53, 3.40, 55.6], [x, 8.40, 0]);
      box(copper, [0.56, 0.14, 55.6], [x, 3.10, 0]);
      for (const z of [-24, -18, -12, -6, 0, 6, 12, 18, 24]) {
        box(hullMat, [0.58, 3.66, 0.18], [x, 4.90, z]);
      }
      box(ceramic, [9.2, 0.45, 55.6], [side * 13.2, 10.35, 0]);
      box(overhead, [0.095, 0.09, 50.0], [side * 8.6, 10.06, 0]);
      box(hullMat, [0.34, 0.56, 55.6], [side * 8.4, 10.55, 0]);
    }
    const clerestory = box(pane, [17.0, 0.24, 55.8], [0, 11.45, 0]);
    clerestory.name = 'TUA boydan boya tavan ışıklığı';
    for (const z of [-22, -16.5, -11, -5.5, 0, 5.5, 11, 16.5, 22]) {
      const beam = box(hullMat, [17.2, 0.26, 0.34], [0, 11.18, z]);
      const lamp = box(overhead, [15.4, 0.06, 0.075], [0, 11.02, z]);
      void beam; void lamp;
    }

    // Recessed north telemetry wall and south visitor entrance portal.
    box(ceramic, [36.0, 11.4, 0.52], [0, 5.65, -27.72]);
    box(hullMat, [18.4, 7.9, 0.22], [0, 5.25, -27.36]);
    box(copper, [18.5, 0.12, 0.26], [0, 9.24, -27.26]);
    box(overhead, [18.0, 0.074, 0.10], [0, 9.12, -27.18]);
    for (const side of [-1, 1]) {
      box(ceramic, [14.5, 11.2, 0.44], [side * 10.75, 5.60, 27.65]);
    }
    box(hullMat, [7.2, 5.4, 0.45], [0, 2.70, 27.65]);
    box(pane, [5.8, 4.5, 0.18], [0, 2.35, 27.36]);
    box(copper, [6.2, 0.35, 0.49], [0, 4.72, 27.24]);
    box(hullMat, [0.10, 4.44, 0.23], [0, 2.32, 27.22]);
    box(ceramic, [7.2, 5.9, 0.44], [0, 8.35, 27.65]);

    const missionSeal = new THREE.Mesh(new THREE.CircleGeometry(4.0, 72),
      new THREE.MeshBasicMaterial({ map: makeAzimuthRingTexture(THREE) }));
    missionSeal.rotation.x = -Math.PI / 2;
    missionSeal.position.y = 0.026;
    hall.add(missionSeal);

    // 4 Animated floor data conduits linking central Earth plinth to each station desk
    conduitMats.clear();
    for (const st of STATIONS) {
      if (!st.placement) continue;
      const [sx, sz] = st.placement;
      const len = Math.hypot(sx, sz) - 2.65;
      if (len <= 0.4) continue;
      const cMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(st.accent),
        transparent: true,
        opacity: 0.32
      });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.08, len), cMat);
      strip.rotation.x = -Math.PI / 2;
      const dirX = sx / Math.hypot(sx, sz);
      const dirZ = sz / Math.hypot(sx, sz);
      strip.rotation.z = -Math.atan2(dirX, dirZ);
      strip.position.set(dirX * (2.55 + len * 0.5), 0.024, dirZ * (2.55 + len * 0.5));
      hall.add(strip);
      conduitMats.set(st.id, cMat);
    }

    // Suspended overhead holographic telemetry ring above Earth centerpiece
    overheadHoloRing = new THREE.Group();
    overheadHoloRing.position.set(0, 6.15, 0);
    const oRingA = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.026, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
    );
    oRingA.rotation.x = Math.PI / 2;
    const oRingB = new THREE.Mesh(
      new THREE.TorusGeometry(2.48, 0.014, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xd4a06a, transparent: true, opacity: 0.55 })
    );
    oRingB.rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.14, 0.04),
        new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0x38bdf8 : 0xd4a06a })
      );
      tick.position.set(Math.cos(ang) * 2.65, 0, Math.sin(ang) * 2.65);
      overheadHoloRing.add(tick);
    }
    overheadHoloRing.add(oRingA, oRingB);
    hall.add(overheadHoloRing);

    telemetryCanvas = document.createElement('canvas');
    telemetryCanvas.width = 1024;
    telemetryCanvas.height = 432;
    telemetryCtx = telemetryCanvas.getContext('2d');
    telemetryTex = new THREE.CanvasTexture(telemetryCanvas);
    telemetryTex.colorSpace = THREE.SRGBColorSpace;
    drawLiveTelemetryScreen();
    const wallScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(17.6, 7.42),
      new THREE.MeshBasicMaterial({ map: telemetryTex, side: THREE.DoubleSide, toneMapped: false })
    );
    wallScreen.name = 'TUA canlı telemetri duvarı';
    wallScreen.position.set(0, 5.25, -27.14);
    hall.add(wallScreen);

    mergeStaticSubtree(THREE, fallbackShell, {
      dynamicObjects: new Set(),
      minGroupSize: 2,
      chunkSize: 16
    });

    // Load CAD + Blender architectural Mission Control Hall GLB (replaces legacy box shell when present)
    if (window.location.protocol !== 'file:') {
      const hallGlbUrl = new URL('assets/models/tua/tua-mission-hall.glb', document.baseURI).href;
      void loadCityGLB(THREE, hallGlbUrl, { cache: false }).then((cadHall) => {
        if (!cadHall || !scene || !hall.parent) return;
        cadHall.name = 'TUA CAD Görev Kontrol Salonu';
        cadHall.traverse((child) => {
          if (!child.isMesh) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (!m) return;
            const nm = m.name || '';
            if (nm === 'Mat_CeramicWall') {
              m.map = wallTex;
              m.color?.setHex(0xd4e2f0);
              m.roughness = 0.54;
              m.metalness = 0.24;
              m.needsUpdate = true;
            } else if (nm === 'Mat_FloorDeck') {
              m.map = floorTex;
              m.roughnessMap = floorRough;
              m.color?.setHex(0xffffff);
              m.roughness = 1.0;
              m.metalness = 0.20;
              m.needsUpdate = true;
            } else if (nm === 'Mat_TitaniumHull') {
              m.color?.setHex(0x26374a);
              m.roughness = 0.36;
              m.metalness = 0.54;
              m.needsUpdate = true;
            } else if (nm === 'Mat_TitaniumDark') {
              m.color?.setHex(0x172230);
              m.roughness = 0.38;
              m.metalness = 0.58;
              m.needsUpdate = true;
            } else if (nm === 'Mat_BrushedCopper') {
              m.color?.setHex(0xd4a06a);
              m.roughness = 0.26;
              m.metalness = 0.78;
              m.needsUpdate = true;
            } else if (nm === 'Mat_ViewportGlass') {
              m.map = spaceWinTex;
              m.emissiveMap = spaceWinTex;
              m.emissive?.setHex(0x1b3b60);
              m.emissiveIntensity = 0.78;
              m.needsUpdate = true;
            } else if (nm === 'Mat_AccentCyan') {
              m.color?.setHex(0x38bdf8);
              if (m.emissive) { m.emissive.setHex(0x38bdf8); m.emissiveIntensity = 0.55; }
              m.needsUpdate = true;
            } else if (nm === 'Mat_OverheadLED') {
              m.color?.setHex(0xd8ecff);
              if (m.emissive) {
                m.emissive.setHex(0xd8ecff);
                m.emissiveIntensity = 0.85;
              }
              hallOverheadMats.push(m);
            }
          });
          const mName = child.material?.name || '';
          child.receiveShadow = mName !== 'Mat_OverheadLED' && mName !== 'Mat_AccentCyan' && mName !== 'Mat_ViewportGlass';
          child.castShadow = !isPhoneDev && (mName === 'Mat_TitaniumHull' || mName === 'Mat_TitaniumDark' || mName === 'Mat_BrushedCopper');
        });
        hall.add(cadHall);
        fallbackShell.removeFromParent();
        fallbackShell.visible = false;
        renderer && (renderer.shadowMap.needsUpdate = true);
      }).catch(() => {});
    }

    // Centerpiece holographic orbit projector plinth
    const tableGroup = new THREE.Group();
    tableGroup.name = 'TUA Dünya ve yörünge masası';
    const plinthFallback = new THREE.Group();
    plinthFallback.name = 'TUA Yörünge Kaidesi Yedek';
    tableGroup.add(plinthFallback);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.37, 2.76, 0.62, 48), hullMat);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.41, 2.53, 0.15, 48, 1, true), ceramic);
    shell.position.y = 0.51;
    plinthFallback.add(shell);
    plinth.position.y = 0.31;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinthFallback.add(plinth);
    upgradeMissionModel('tua-orbit-plinth', 'orbit', plinthFallback, 1);
    const emitter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.92, 1.92, 0.08, 32),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.28 })
    );
    emitter.position.y = 0.64;
    tableGroup.add(emitter);
    const orbitBeaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 });
    const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.04, 8, 48), orbitBeaconMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.63;
    tableGroup.add(plinthRing);
    consoleBeacons.set('orbit', orbitBeaconMat);

    // Earth & satellite hologram center at y = 2.55
    const systemRoot = new THREE.Group();
    systemRoot.position.y = 2.55;
    tableGroup.add(systemRoot);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = (-23.4 * Math.PI) / 180;
    systemRoot.add(earthTilt);

    earthPivot = new THREE.Group();
    earthTilt.add(earthPivot);

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 56, 36),
      new THREE.MeshStandardMaterial({
        map: makeEarthTexture(THREE),
        roughnessMap: makeEarthRoughnessMap(THREE),
        emissive: 0xffd28a,
        emissiveMap: makeEarthNightLightsTexture(THREE),
        emissiveIntensity: 0.72,
        roughness: 0.85,
        metalness: 0.14
      })
    );
    earthPivot.add(earthMesh);

    earthClouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.455, 36, 24),
      new THREE.MeshStandardMaterial({
        map: makeCloudTexture(THREE),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        roughness: 0.9
      })
    );
    earthPivot.add(earthClouds);

    // True GLSL Fresnel Rayleigh Scattering Atmosphere Shell around Earth
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.56, 48, 32),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        vertexShader: `
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.4);
            vec3 col = mix(vec3(0.14, 0.58, 0.98), vec3(0.62, 0.90, 1.0), rim);
            gl_FragColor = vec4(col, rim * 0.72);
          }
        `
      })
    );
    earthTilt.add(atmo);

    // Soft additive holographic projection beam rising from plinth emitter to Earth
    const holoCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.88, 1.65, 40, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            float fade = smoothstep(1.0, 0.0, vUv.y) * smoothstep(0.0, 0.14, vUv.y);
            float scan = 0.85 + 0.15 * sin(vUv.y * 42.0);
            gl_FragColor = vec4(0.18, 0.72, 0.98, fade * 0.11 * scan);
          }
        `
      })
    );
    holoCone.position.y = 1.48;
    tableGroup.add(holoCone);

    // İMECE (sun-synchronous inclined LEO ring)
    const imeceR = altToVisualRadius(680);
    const imecePlane = new THREE.Group();
    imecePlane.rotation.z = 1.38; // steep near-polar inclination
    imecePlane.add(makeOrbitRing(THREE, imeceR, 0x38bdf8, 0.48, 0.013));
    imecePivot = new THREE.Group();
    const imeceSat = makeMiniSatellite(THREE, { bodyColor: 0xe2e8f0, wingSpan: 0.62, scale: 0.72 });
    imeceSat.position.set(imeceR, 0, 0);
    imecePivot.add(imeceSat);
    imecePlane.add(imecePivot);
    systemRoot.add(imecePlane);

    // Türksat 6A (equatorial GEO locked above Anatolia longitude ~35°E)
    const geoR = altToVisualRadius(35786);
    earthTilt.add(makeOrbitRing(THREE, geoR, 0xf59e0b, 0.52, 0.015));
    turksatPivot = new THREE.Group();
    const turksatSat = makeMiniSatellite(THREE, { bodyColor: 0xf59e0b, wingSpan: 0.92, scale: 0.85, hasDish: true });
    const trLonRad = ((35 + 180) / 360) * Math.PI * 2;
    const trDirX = -Math.cos(trLonRad);
    const trDirZ = Math.sin(trLonRad);
    turksatSat.position.set(trDirX * geoR, 0, trDirZ * geoR);
    turksatSat.lookAt(0, 0, 0);
    turksatPivot.add(turksatSat);

    // Translucent downlink beam pointing from Türksat 6A to Earth
    const beamLen = geoR - 1.35;
    downlinkCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, beamLen, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    downlinkCone.position.set(trDirX * (1.35 + beamLen * 0.5), 0, trDirZ * (1.35 + beamLen * 0.5));
    downlinkCone.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(trDirX, 0, trDirZ).normalize()
    );
    turksatPivot.add(downlinkCone);

    // Ankara / TUA Ground Station Beacon on Anatolia (39.9°N, 32.8°E) + Uplink Beam to Türksat 6A
    const ankLatRad = (39.9 * Math.PI) / 180;
    const ankLonRad = ((32.8 + 180) / 360) * Math.PI * 2;
    const ankR = 1.44;
    const ankX = -Math.cos(ankLatRad) * Math.cos(ankLonRad) * ankR;
    const ankY = Math.sin(ankLatRad) * ankR;
    const ankZ = Math.cos(ankLatRad) * Math.sin(ankLonRad) * ankR;
    const ankPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    ankPin.position.set(ankX, ankY, ankZ);
    ankaraBeaconHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.075, 0.115, 24),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    ankaraBeaconHalo.position.set(ankX * 1.02, ankY * 1.02, ankZ * 1.02);
    ankaraBeaconHalo.lookAt(ankX * 2, ankY * 2, ankZ * 2);
    const uplinkGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(ankX, ankY, ankZ),
      new THREE.Vector3(trDirX * geoR, 0, trDirZ * geoR)
    ]);
    ankaraUplinkLine = new THREE.Line(
      uplinkGeo,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.7 })
    );
    earthPivot.add(ankPin, ankaraBeaconHalo, ankaraUplinkLine);
    earthPivot.add(turksatPivot); // locked directly to Earth's rotation!

    // Earth Umbra Shadow Cone (visible when Earth Shadow toggle or Eclipse is active)
    earthShadowCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 0.92, 6.2, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    earthShadowCone.rotation.z = Math.PI / 2;
    earthShadowCone.position.set(-4.1, 0, 0);
    earthShadowCone.visible = Boolean(state.showEarthShadow || state.eclipse);
    systemRoot.add(earthShadowCone);

    // Moon orbit
    const moonR = altToVisualRadius(378029);
    const moonPlane = new THREE.Group();
    moonPlane.rotation.x = 0.09;
    moonPlane.add(makeOrbitRing(THREE, moonR, 0xa78bfa, 0.34, 0.011));
    moonPivot = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 32, 24),
      new THREE.MeshStandardMaterial({
        map: makeMoonTexture(THREE),
        bumpMap: makeMoonBumpMap(THREE),
        bumpScale: 0.018,
        roughness: 0.90,
        metalness: 0.04
      })
    );
    moonMesh.position.set(moonR, 0, 0);
    moonPivot.add(moonMesh);

    // Earth-Moon Lagrange equilibrium points (L1-L5) on moonPivot
    lagrangeGroup = new THREE.Group();
    lagrangeGroup.visible = state.showLagrange;
    const lPoints = [
      { id: 'L1', x: moonR * 0.83, z: 0, color: 0xe2b878 },
      { id: 'L2', x: moonR * 1.18, z: 0, color: 0xe2b878 },
      { id: 'L3', x: -moonR * 1.0, z: 0, color: 0xf59e0b },
      { id: 'L4', x: moonR * 0.5, z: -moonR * 0.866, color: 0x34d399 },
      { id: 'L5', x: moonR * 0.5, z: moonR * 0.866, color: 0x34d399 }
    ];
    const lGeo = new THREE.OctahedronGeometry(0.095, 0);
    for (const lp of lPoints) {
      const m = new THREE.Mesh(lGeo, new THREE.MeshBasicMaterial({ color: lp.color }));
      m.position.set(lp.x, 0, lp.z);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.014, 8, 24),
        new THREE.MeshBasicMaterial({ color: lp.color, transparent: true, opacity: 0.72 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(lp.x, 0, lp.z);
      lagrangeGroup.add(m, halo);
    }
    const triPts = [
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(moonR * 0.5, 0, -moonR * 0.866),
      new THREE.Vector3(moonR, 0, 0), new THREE.Vector3(moonR * 0.5, 0, moonR * 0.866),
      new THREE.Vector3(0, 0, 0)
    ];
    lagrangeGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(triPts),
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 })
    ));
    moonPivot.add(lagrangeGroup);
    moonPlane.add(moonPivot);
    systemRoot.add(moonPlane);

    // Interactive user-selected elliptical & inclined orbit plane + Kepler markers + physics vectors + trail
    customOrbitPlane = new THREE.Group();
    customRing = makeOrbitRing(THREE, geoR, 0x2dd4bf, 0.88, 0.022);
    // TubeGeometry curve sits in XZ directly, so reset rotation from TorusGeometry
    customRing.rotation.set(0, 0, 0);
    customPivot = new THREE.Group();
    customSat = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.115, 0),
      new THREE.MeshBasicMaterial({ color: 0x5eead4 })
    );
    customPeriMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    customApoMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa })
    );
    customPeriMarker.visible = false;
    customApoMarker.visible = false;

    orbitVectorsGroup = new THREE.Group();
    const velMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const gravMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    velArrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), velMat);
    velArrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), velMat);
    gravArrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), gravMat);
    gravArrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), gravMat);
    orbitVectorsGroup.add(velArrowShaft, velArrowHead, gravArrowShaft, gravArrowHead);

    customTrailLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.65 })
    );

    customPivot.add(customSat, orbitVectorsGroup);
    customOrbitPlane.add(customRing, customPeriMarker, customApoMarker, customTrailLine, customPivot);
    systemRoot.add(customOrbitPlane);

    // Interactive Hohmann Transfer Orbit (exact tangent ellipse connecting LEO imeceR -> GEO geoR)
    hohmannA = (imeceR + geoR) * 0.5;
    hohmannC = (geoR - imeceR) * 0.5;
    hohmannB = Math.sqrt(imeceR * geoR);
    hohmannGroup = new THREE.Group();
    const hPts = [];
    for (let i = 0; i <= 72; i++) {
      const ang = (i / 72) * Math.PI * 2;
      hPts.push(new THREE.Vector3(Math.cos(ang) * hohmannA - hohmannC, 0, Math.sin(ang) * hohmannB));
    }
    const hCurve = new THREE.CatmullRomCurve3(hPts, true);
    const hTube = new THREE.Mesh(
      new THREE.TubeGeometry(hCurve, 72, 0.018, 6, true),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 })
    );
    const burnMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const perigeeBurn = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), burnMat);
    perigeeBurn.position.set(imeceR, 0, 0);
    const apogeeBurn = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), burnMat);
    apogeeBurn.position.set(-geoR, 0, 0);
    hohmannShip = new THREE.Group();
    const shipCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.22, 10),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    shipCore.rotation.x = Math.PI / 2;
    hohmannFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.20, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
    );
    hohmannFlame.rotation.x = -Math.PI / 2;
    hohmannFlame.position.z = -0.18;
    hohmannShip.add(shipCore, hohmannFlame);
    hohmannGroup.add(hTube, perigeeBurn, apogeeBurn, hohmannShip);
    hohmannGroup.visible = hohmannActive;
    earthTilt.add(hohmannGroup);

    scene.add(tableGroup);
    consoleAnchors.set('orbit', new THREE.Vector3(0, 4.45, 0));
    tagPickable(plinth, 'orbit');
    tagPickable(earthMesh, 'orbit');
    upgradeMissionModel('earth', 'orbit', earthMesh);
    upgradeMissionModel('moon', 'orbit', moonMesh);
    upgradeMissionModel('imece', 'orbit', imeceSat, 0.48);
    upgradeMissionModel('turksat-6a', 'orbit', turksatSat, 0.52);

    // Console A: Launch & Propulsion + miniature 3D rocket diorama
    const launchDesk = buildConsoleDesk('launch', 0xfb923c, {
      title: 'FIRLATMA & İTKİ',
      subtitle: 'MOMENTUM · EĞİK ATIŞ · Δv',
      accent: '#fb923c',
      kind: 'launch'
    });
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    const padDisplay = new THREE.Group();
    padDisplay.position.set(0.95, 1.074, 0.08);
    pad.position.y = -0.024;
    padDisplay.add(pad);
    launchDesk.add(padDisplay);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.88, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 })
    );
    tower.position.set(0.23, 0.416, 0);
    padDisplay.add(tower);
    upgradeMissionModel('launch-pad', 'launch', padDisplay);

    const rocketMount = new THREE.Group();
    rocketMount.position.set(0.95, 0, 0.08);
    launchMountRef = rocketMount;
    launchRocket = new THREE.Group();
    launchRocket.position.y = launchPadOriginY;
    const rBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.075, 0.56, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.25, roughness: 0.35 })
    );
    rBody.position.y = 0.28;
    const rBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 })
    );
    rBand.position.y = 0.38;
    const rNose = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.35 })
    );
    rNose.position.y = 0.65;
    launchFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.34, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
    );
    launchFlame.rotation.x = Math.PI;
    launchFlame.position.y = -0.15;
    launchFlame.visible = false;
    launchLight = new THREE.PointLight(0xfb923c, 0, 3.6);
    launchLight.position.y = -0.12;
    const rocketBody = new THREE.Group();
    rocketBody.add(rBody, rBand, rNose);
    launchBoosterStage = new THREE.Group();
    const bCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.088, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.30 })
    );
    bCore.position.y = 0.09;
    const bGoldRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.086, 0.025, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2b878, metalness: 0.82, roughness: 0.22 })
    );
    bGoldRing.position.y = 0.20;
    launchBoosterStage.add(bCore, bGoldRing);
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.12, 0.065),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
      );
      const ang = (f * Math.PI) / 2;
      fin.position.set(Math.sin(ang) * 0.095, 0.05, Math.cos(ang) * 0.095);
      fin.rotation.y = ang;
      launchBoosterStage.add(fin);
    }
    launchRocket.add(rocketBody, launchBoosterStage, launchFlame, launchLight);
    upgradeMissionModel('launch-vehicle', 'launch', rocketBody);
    rocketMount.add(launchRocket);

    // Glowing Kármán 100 km threshold ring above pad + pooled exhaust smoke puffs
    launchKarmanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.012, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 })
    );
    launchKarmanRing.rotation.x = Math.PI / 2;
    launchKarmanRing.position.set(-0.22, launchPadOriginY + 0.95, 0);
    rocketMount.add(launchKarmanRing);

    exhaustPuffs.length = 0;
    const puffGeo = new THREE.SphereGeometry(0.075, 10, 8);
    for (let i = 0; i < 16; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0 });
      const puff = new THREE.Mesh(puffGeo, pMat);
      puff.visible = false;
      rocketMount.add(puff);
      exhaustPuffs.push({ mesh: puff, phase: i / 16 });
    }
    buildLaunchTrajectoryCurve();
    launchDesk.add(rocketMount);

    // Mount NASA Public Domain Saturn V showcase rocket beside the launch pad on the console
    if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
      const owningScene = scene;
      const saturnUrl = new URL('assets/models/cc0/saturn_v.glb', document.baseURI).href;
      void loadCityGLB(THREE, saturnUrl, { cache: false }).then((raw) => {
        if (scene !== owningScene || !launchDesk?.parent) return;
        const fitted = normalizeGLBToBox(THREE, raw, { targetSize: 0.95, fitBy: 'height', anchor: 'bottom', rotY: 0.35 });
        fitted.position.set(-1.12, 1.02, 0.14);
        launchDesk.add(fitted);
        tagPickable(fitted, 'launch');
      }).catch(() => {});
    }

    // Console B: Comms & Spectrum + rotating 3D parabolic dish & RF pulses
    const commsDesk = buildConsoleDesk('comms', 0xf59e0b, {
      title: 'HABERLEŞME & TAYF',
      subtitle: 'EM DALGALAR · DOPPLER · PİNG',
      accent: '#f59e0b',
      kind: 'comms'
    });
    const dishBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.42, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
    );
    dishBase.position.set(0.92, 1.22, 0.08);
    commsDesk.add(dishBase);
    commsDishHead = new THREE.Group();
    commsDishHead.position.set(0.92, 1.52, 0.08);
    const dishBowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, 0, 1.12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.32 })
    );
    dishBowl.rotation.x = Math.PI * 0.72;
    const feedHorn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.03, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.25 })
    );
    feedHorn.position.set(0, 0.14, 0.22);
    feedHorn.rotation.x = Math.PI * 0.28;
    const reflector = new THREE.Group();
    reflector.add(dishBowl, feedHorn);
    commsDishHead.add(reflector);
    upgradeMissionModel('parabolic-antenna', 'comms', reflector);

    rfPulseMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
    rfPulses.length = 0;
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.11, 24), rfPulseMat.clone());
      ring.position.set(0, 0.22, 0.34);
      ring.rotation.x = -0.35;
      commsDishHead.add(ring);
      rfPulses.push(ring);
    }
    // 3D Modulated EM Wave Beam extending forward from dish horn
    const wavePositions = new Float32Array(48 * 3);
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePositions, 3));
    commsWaveLine = new THREE.Line(
      waveGeo,
      new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
    );
    commsDishHead.add(commsWaveLine);
    commsDesk.add(commsDishHead);

    // 3D Uplink Arc connecting actual comms dish desk ([12.4, 0.2]) toward central Earth hologram
    const arcPts = [
      new THREE.Vector3(12.70, 1.65, 0.90),
      new THREE.Vector3(6.4, 5.15, 0.45),
      new THREE.Vector3(0, 3.0, 0)
    ];
    const arcCurve = new THREE.QuadraticBezierCurve3(...arcPts);
    commsUplinkArc = new THREE.Mesh(
      new THREE.TubeGeometry(arcCurve, 40, 0.016, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.18 })
    );
    commsUplinkPulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    commsUplinkPulse.visible = false;
    commsUplinkArc.userData.curve = arcCurve;
    scene.add(commsUplinkArc, commsUplinkPulse);

    // Mount CC0 PBR vintage spacecraft telemetry instrument on the comms console desk
    if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
      const owningScene = scene;
      const instUrl = new URL('assets/models/cc0/spacecraft_instrument.glb', document.baseURI).href;
      void loadCityGLB(THREE, instUrl, { cache: false }).then((raw) => {
        if (scene !== owningScene || !commsDesk?.parent) return;
        const fitted = normalizeGLBToBox(THREE, raw, { targetSize: 0.44, fitBy: 'max', anchor: 'bottom', rotY: 0.25 });
        fitted.position.set(-1.10, 1.02, 0.14);
        commsDesk.add(fitted);
        tagPickable(fitted, 'comms');
      }).catch(() => {});
    }

    // Console C: Solar Power Wing & 3D Gravity Drop Tube
    const powerDesk = buildConsoleDesk('power', 0x10b981, {
      title: 'GÜÇ & KÜTLEÇEKİM',
      subtitle: 'FOTOELEKTRİK · SERBEST DÜŞÜŞ',
      accent: '#10b981',
      kind: 'power'
    });
    const solarMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.56, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 })
    );
    solarMast.position.set(0.84, 1.29, 0.16);
    powerDesk.add(solarMast);
    solarWingPivot = new THREE.Group();
    solarWingPivot.position.set(0.84, 1.56, 0.16);
    const wingPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.03, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x1e40af, emissive: 0x0ea5e9, emissiveIntensity: 0.35, metalness: 0.45, roughness: 0.22 })
    );
    solarWingPivot.add(wingPlate);
    upgradeMissionModel('solar-wing', 'power', wingPlate);
    powerDesk.add(solarWingPivot);

    solarLampBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 1.5 })
    );
    solarLampBulb.position.set(0.84, 2.55, 0.16);
    powerDesk.add(solarLampBulb);
    solarLampLight = new THREE.PointLight(0xfef08a, 2.2, 4.5);
    solarLampLight.position.set(0.84, 2.42, 0.16);
    powerDesk.add(solarLampLight);

    // Volumetric sunbeam cone between lamp and solar wing + sliding eclipse disc + battery charge column
    solarBeamCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.92, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    solarBeamCone.position.set(0.84, 2.04, 0.16);
    powerDesk.add(solarBeamCone);

    eclipseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.2 })
    );
    eclipseDisc.position.set(-0.25, 2.08, 0.16);
    powerDesk.add(eclipseDisc);

    const battShell = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.78, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.32, wireframe: true })
    );
    battShell.position.set(1.22, 1.44, 0.44);
    batteryBarMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.72, 0.10),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.65 })
    );
    batteryBarMesh.position.set(1.22, 1.41, 0.44);
    powerDesk.add(battShell, batteryBarMesh);

    // Mount CC0 PBR Edison lightbulb fixture on the power console desk
    if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
      const owningScene = scene;
      const bulbUrl = new URL('assets/models/cc0/lightbulb.glb', document.baseURI).href;
      void loadCityGLB(THREE, bulbUrl, { cache: false }).then((raw) => {
        if (scene !== owningScene || !powerDesk?.parent) return;
        const fitted = normalizeGLBToBox(THREE, raw, { targetSize: 0.26, fitBy: 'height', anchor: 'bottom', rotY: 0 });
        fitted.position.set(-1.14, 1.02, 0.16);
        powerDesk.add(fitted);
        tagPickable(fitted, 'power');
      }).catch(() => {});
    }

    // Glass free-fall drop tube standing next to solar panel
    const tubeGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.48, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
    );
    const tube = new THREE.Group();
    tube.position.set(1.22, 1.05, -0.02);
    tubeGlass.position.y = 0.77;
    const tubeCapMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const tubeBot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), tubeCapMat);
    const tubeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), tubeCapMat);
    tubeTop.position.y = 1.53;
    tube.add(tubeGlass, tubeBot, tubeTop);
    // Subtle height graduation rings along the glass free-fall tube
    const gradRingMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.35 });
    for (let gi = 1; gi <= 4; gi++) {
      const gr = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.005, 6, 28), gradRingMat);
      gr.rotation.x = Math.PI / 2;
      gr.position.y = (gi / 5) * 1.48 + 0.03;
      tube.add(gr);
    }
    powerDesk.add(tube);
    upgradeMissionModel('drop-tube', 'power', tube);

    impactRingEarth = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.12, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    impactRingEarth.rotation.x = -Math.PI / 2;
    impactRingEarth.position.set(1.12, DROP_BOT_Y - 0.03, -0.02);
    impactRingOther = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.12, 20),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    impactRingOther.rotation.x = -Math.PI / 2;
    impactRingOther.position.set(1.32, DROP_BOT_Y - 0.03, -0.02);
    powerDesk.add(impactRingEarth, impactRingOther);

    dropBallEarth = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.25 })
    );
    dropBallEarth.position.set(1.12, DROP_TOP_Y, -0.02);
    dropBallOther = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.25 })
    );
    dropBallOther.position.set(1.32, DROP_TOP_Y, -0.02);
    powerDesk.add(dropBallEarth, dropBallOther);

    // Console D: Türkiye Uzay Misyonları board + Interactive 3D Hologram Showcase Pedestal
    const missionsDesk = buildConsoleDesk('missions', 0xe11d48, {
      title: 'TÜRKİYE UZAY MİSYONLARI',
      subtitle: 'İMECE · TÜRKSAT 6A · ISS · AY',
      accent: '#e11d48',
      kind: 'missions'
    });
    const mPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.44, 0.08, 28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 })
    );
    mPad.position.set(0.95, 1.05, 0.08);
    const mRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.015, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.8 })
    );
    mRing.rotation.x = Math.PI / 2;
    mRing.position.set(0.95, 1.09, 0.08);
    missionHoloPivot = new THREE.Group();
    missionHoloPivot.position.set(0.95, 1.62, 0.08);
    missionHoloModels.clear();
    const hImece = makeMiniSatellite(THREE, { bodyColor: 0x38bdf8, wingSpan: 0.75, scale: 0.95 });
    const hTurksat = makeMiniSatellite(THREE, { bodyColor: 0xf59e0b, wingSpan: 0.9, scale: 0.95, hasDish: true, dishColor: 0xfde68a });
    const hHuman = new THREE.Group();
    const hCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 }));
    hCore.rotation.z = Math.PI / 2;
    const hCross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.78), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.45 }));
    hHuman.add(hCore, hCross);
    const hLunar = new THREE.Group();
    const hLander = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.34), new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x6d28d9, emissiveIntensity: 0.35, metalness: 0.65, roughness: 0.25 }));
    hLander.position.y = 0.08;
    const hWheelGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14);
    for (const sx of [-0.18, 0.18]) {
      for (const sz of [-0.12, 0.12]) {
        const hw = new THREE.Mesh(hWheelGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 }));
        hw.rotation.z = Math.PI / 2;
        hw.position.set(sx, 0, sz);
        hLunar.add(hw);
      }
    }
    hLunar.add(hLander);
    // Fergani Uzay (FGN-100-d1 + YTA): microsat + thruster bell
    const hFergani = makeMiniSatellite(THREE, { bodyColor: 0x06b6d4, wingSpan: 0.68, scale: 0.92 });
    const hFerBell = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x0891b2, emissiveIntensity: 0.45, metalness: 0.75, roughness: 0.25 })
    );
    hFerBell.position.y = -0.14;
    hFergani.add(hFerBell);

    // DeltaV SORS Hibrit Sonda Roketi: slender sounding rocket + fins + glowing plume
    const hSors = new THREE.Group();
    const hSorsBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.048, 0.56, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.28 })
    );
    const hSorsNose = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 })
    );
    hSorsNose.position.y = 0.35;
    const hSorsPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85 })
    );
    hSorsPlume.rotation.x = Math.PI;
    hSorsPlume.position.y = -0.35;
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.08, 0.012),
        new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.5, roughness: 0.35 })
      );
      const ang = (f * Math.PI) / 2;
      fin.position.set(Math.cos(ang) * 0.06, -0.22, Math.sin(ang) * 0.06);
      fin.rotation.y = -ang;
      hSors.add(fin);
    }
    hSors.add(hSorsBody, hSorsNose, hSorsPlume);

    // BKZS (Bölgesel Konumlama ve Zamanlama): navigation sat with golden L-band antenna array
    const hBkzs = makeMiniSatellite(THREE, { bodyColor: 0xeab308, wingSpan: 0.82, scale: 0.92, hasDish: true, dishColor: 0xfef08a });
    const hBkzsRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.012, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 })
    );
    hBkzsRing.rotation.x = Math.PI / 2;
    hBkzsRing.position.y = -0.1;
    hBkzs.add(hBkzsRing);

    // DAG (Doğu Anadolu Gözlemevi · 4 m Teleskop): observatory dome + 4m primary mirror
    const hDag = new THREE.Group();
    const hDagBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.45 })
    );
    hDagBase.position.y = -0.1;
    const hDagDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.32 })
    );
    hDagDome.position.y = -0.03;
    const hDagMirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.04, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.12 })
    );
    hDagMirror.rotation.x = Math.PI * 0.32;
    hDagMirror.position.set(0, 0.13, 0.12);
    hDag.add(hDagBase, hDagDome, hDagMirror);

    // Plan-S Connecta IoT Küpsat: compact 3U CubeSat + UHF whip antennas
    const hConnecta = new THREE.Group();
    const hCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.34, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x4338ca, emissiveIntensity: 0.38, metalness: 0.65, roughness: 0.25 })
    );
    const hCubePanelL = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.28, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, emissive: 0x3b82f6, emissiveIntensity: 0.32, metalness: 0.5 })
    );
    hCubePanelL.position.x = -0.18;
    const hCubePanelR = hCubePanelL.clone();
    hCubePanelR.position.x = 0.18;
    const hWhip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 })
    );
    hWhip.position.y = 0.28;
    hConnecta.add(hCube, hCubePanelL, hCubePanelR, hWhip);

    // Göktürk-Y / İMECE-2 (Optik + SAR Radar): dual-payload bus + angled SAR radar panel
    const hGokturk = makeMiniSatellite(THREE, { bodyColor: 0xec4899, wingSpan: 0.72, scale: 0.92 });
    const hSarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.022),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.42, metalness: 0.7, roughness: 0.22 })
    );
    hSarPanel.position.set(0, -0.16, 0.08);
    hSarPanel.rotation.x = 0.48;
    hGokturk.add(hSarPanel);

    for (const [mid, grp] of [
      ['imece', hImece], ['turksat6a', hTurksat], ['human', hHuman], ['lunar', hLunar],
      ['fergani', hFergani], ['sors', hSors], ['bkzs', hBkzs], ['dag', hDag], ['connecta', hConnecta], ['gokturk_y', hGokturk]
    ]) {
      missionHoloModels.set(mid, grp);
      missionHoloPivot.add(grp);
    }
    syncMissionHolo();
    missionsDesk.add(mPad, mRing, missionHoloPivot);

    // Enriched 3D Space Exhibits: Solar System Orrery, EVA Suit, AYAP-1 Rover, Space Telescope, Operator Consoles, ISS Truss
    tuaExhibits = createTuaSpaceExhibits(THREE, { scene, hall });
    consoleAnchors.set('ex:orrery', new THREE.Vector3(-12.8, 3.15, -6.4));
    consoleAnchors.set('ex:eva', new THREE.Vector3(12.8, 3.45, -6.4));
    consoleAnchors.set('ex:rover', new THREE.Vector3(-11.4, 2.45, 6.2));
    consoleAnchors.set('ex:telescope', new THREE.Vector3(11.4, 2.75, 6.2));
    consoleAnchors.set('ex:flight', new THREE.Vector3(0, 2.55, -19.2));

    // Shared Game-Craft Enhancer: Diegetic Focus Ring + Foley + Trauma Shake
    gameEnhancer = createInteriorGameEnhancer(THREE, {
      hallId: 'tua',
      hallLabel: 'TUA Uzay Ajansı',
      scene,
      overlayEl,
      ringRadius: 1.85,
      ringY: 0.036,
      proximityRadius: 3.1,
      cardScale: 0.15,
      enableCollectibles: false,
      enableHud: false,
      enableFocusRing: true,
      enableSound: false,
      prefersReducedMotion
    });

    syncSolarVisuals();
    syncCommsBandVisuals();
    updateCustomOrbitGeometry();
    updateAllConsoleScreens();
  }

  function onContextLost(e) {
    e.preventDefault();
    contextLost = true;
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
  }

  function onContextRestored() {
    contextLost = false;
    buildTuaEnvironment();
    handleResize();
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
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
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !profile.isPhone,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr || 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    if (!profile.isPhone && renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      if (THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.25, 160);
    camera.position.set(...OVERVIEW_CAM.pos);
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, canvasEl);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 3.6;
      controls.maxDistance = 45;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.minPolarAngle = 0.26;
      controls.target.set(...OVERVIEW_CAM.target);
      updateRoomCamera();
    }
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();

    buildScene();

    try {
      postComposer = createCityPostComposer(THREE, renderer, scene, camera);
      postComposer.setLightingMode('night');
      postComposer.setEnabled(!profile.isPhone);
    } catch (_) {
      postComposer = null;
    }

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
    camera.fov = 52 + 34 * Math.max(0, 1 - camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    postComposer?.setSize?.(w, h, renderer.getPixelRatio());
  }

  function pickStation(ev) {
    if (!webglReady || !raycaster || !camera || !canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    if (hits[0]?.object?.userData?.tuaStationId) return { kind: 'station', id: hits[0].object.userData.tuaStationId };
    if (tuaExhibits?.pickTargets?.length) {
      const exHits = raycaster.intersectObjects(tuaExhibits.pickTargets, false);
      if (exHits[0]?.object?.userData?.tuaExhibitId) return { kind: 'exhibit', id: exHits[0].object.userData.tuaExhibitId };
    }
    return null;
  }

  function onPointerDown(ev) {
    ptrDownX = ev.clientX;
    ptrDownY = ev.clientY;
    ptrMoved = false;
    camTween.active = false;
  }

  let lastHoverCast = 0;
  function onPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) ptrMoved = true;
    if (ev.buttons > 0) {
      if (canvasEl) canvasEl.style.cursor = 'grabbing';
      return;
    }
    const now = performance.now();
    if (now - lastHoverCast < 55) return;
    lastHoverCast = now;
    const nextHit = pickStation(ev);
    const next = nextHit ? (nextHit.kind === 'station' ? nextHit.id : `ex:${nextHit.id}`) : null;
    if (next !== hoveredStationId) {
      hoveredStationId = next;
      syncTabs();
      if (nextHit) gameEnhancer?.foley?.hoverTick?.();
    }
    if (canvasEl) canvasEl.style.cursor = nextHit ? 'pointer' : 'grab';
  }

  function onPointerUp(ev) {
    if (ptrMoved) return;
    if (gameEnhancer && raycaster && camera && canvasEl) {
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width && rect.height) {
        raycaster.setFromCamera({
          x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
        }, camera);
        if (gameEnhancer.pickCard(raycaster)) return;
      }
    }
    const hit = pickStation(ev);
    if (hit?.kind === 'station') focusStation(hit.id);
    else if (hit?.kind === 'exhibit') focusExtraExhibit(hit.id);
  }

  function onPointerLeave() {
    if (hoveredStationId) {
      hoveredStationId = null;
      syncTabs();
    }
    if (canvasEl) canvasEl.style.cursor = 'grab';
  }

  function onKeyUp(ev) {
    pressedKeys.delete(ev.code);
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    pressedKeys.add(ev.code);

    if (ev.key === 'Escape') {
      ev.stopPropagation();
      if (state.cleanView) toggleCleanView(false);
      else if (questsOpen) toggleQuestsPopover(false);
      else if (guidedTourActive || isSpeaking) stopAudio(true);
      else if (activeStationId || activeExhibitId) focusOverview();
      else close(true);
      return;
    }
    const lower = String(ev.key || '').toLowerCase();
    if (lower === 'r' || ev.key === '0') {
      focusOverview();
    } else if (lower === 'n') {
      toggleSpeakCurrent();
    } else if (lower === 't') {
      toggleGuidedTour();
    } else if (lower === 'h') {
      toggleCleanView();
    } else if (lower === 'f') {
      focusExtraExhibit('flight');
    } else if (lower === 'l') {
      state.showLagrange = !state.showLagrange;
      if (lagrangeGroup) lagrangeGroup.visible = state.showLagrange;
      sfx.tick();
      showToast(state.showLagrange ? 'Lagrange L1–L5 noktaları açıldı.' : 'Lagrange noktaları kapatıldı.');
      if (activeStationId === 'orbit') renderPanel();
    } else if (ev.key === ' ') {
      ev.preventDefault();
      toggleSimPaused();
    } else {
      const extraKeys = { '6': 'orrery', '7': 'eva', '8': 'rover', '9': 'telescope' };
      if (extraKeys[ev.key]) {
        focusExtraExhibit(extraKeys[ev.key]);
        return;
      }
      const match = STATIONS.find((s) => s.key === ev.key);
      if (match) focusStation(match.id);
    }
  }

  function updatePins() {
    if (!camera || !vpW || !vpH) return;
    camera.updateMatrixWorld();
    const v = projVec || (projVec = new THREE.Vector3());
    const panelOpenDesktop = Boolean((activeStationId || activeExhibitId) && vpW > 900);
    for (const [id, anchor] of consoleAnchors) {
      const pin = stationPins.get(id);
      if (!pin) continue;
      v.copy(anchor).project(camera);
      const sx = (v.x * 0.5 + 0.5) * vpW;
      const sy = (-v.y * 0.5 + 0.5) * vpH;
      const behindPanel = panelOpenDesktop && sx > vpW - 404;
      const vis = Math.abs(v.z) < 1 && Math.abs(v.x) < 0.91 && Math.abs(v.y) < 0.92 && !behindPanel;
      pin.hidden = !vis;
      if (!vis) continue;
      pin.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  function updateRoomCamera() {
    const { x, minY, maxY, minZ, maxZ } = MISSION_ROOM_LIMITS;
    const obs = [
      [0, 0, 3.0],
      [-12.4, 0.2, 2.2], [12.4, 0.2, 2.2], [-10.0, -5.6, 2.2], [10.0, -5.6, 2.2],
      [-11.4, -6.2, 1.9], [11.4, -6.2, 1.9], [-11.4, 6.2, 2.2], [11.4, 6.2, 2.1]
    ];
    const clampCameraPos = () => {
      const position = camera.position;
      position.x = Math.max(-x, Math.min(x, position.x));
      position.z = Math.max(minZ, Math.min(maxZ, position.z));
      if (position.y < 3.0) {
        for (const [ox, oz, r] of obs) {
          const dx = position.x - ox, dz = position.z - oz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r && d2 > 1e-6) {
            const d = Math.sqrt(d2);
            position.x = ox + (dx / d) * r;
            position.z = oz + (dz / d) * r;
          }
        }
      }
      // Follow arched ceiling rib envelope so camera can never clip through side coffers or skylight
      const sideOver = Math.max(0, Math.abs(position.x) - 9.5);
      const ceilCap = Math.max(6.4, maxY - sideOver * 0.34);
      position.y = Math.max(minY, Math.min(ceilCap, position.y));
    };
    if (controls) {
      const target = controls.target;
      target.x = Math.max(-x + 0.6, Math.min(x - 0.6, target.x));
      target.y = Math.max(1.0, Math.min(maxY - 0.6, target.y));
      target.z = Math.max(minZ - 1.8, Math.min(maxZ - 0.6, target.z));
    }
    clampCameraPos();
    controls?.update();
    clampCameraPos();
    if (controls) camera.lookAt(controls.target);
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    if (typeof document !== 'undefined' && document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const reduced = prefersReducedMotion();

    if (camTween.active && camera && controls) {
      camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
      const u = camTween.t;
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
      // Gentle cinematic arc lift on transitions
      camera.position.y += Math.sin(ease * Math.PI) * 0.45;
      controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
      if (camTween.t >= 1) camTween.active = false;
    }
    // WASD / Arrow / Gamepad smooth exploration through TUA Mission Hall
    const gp = readInteriorGamepad();
    const fwdIn = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0)
      - (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0)
      - (gp?.moveY || 0);
    const sideIn = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0)
      - (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0)
      + (gp?.moveX || 0);
    if ((Math.abs(fwdIn) > 0.01 || Math.abs(sideIn) > 0.01) && camera && controls) {
      camTween.active = false;
      if (!walkFwdVec) walkFwdVec = new THREE.Vector3();
      if (!walkRightVec) walkRightVec = new THREE.Vector3();
      camera.getWorldDirection(walkFwdVec);
      walkFwdVec.y = 0;
      if (walkFwdVec.lengthSq() > 1e-5) walkFwdVec.normalize();
      else walkFwdVec.set(0, 0, -1);
      walkRightVec.crossVectors(walkFwdVec, camera.up).normalize();
      const sprint = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') || gp?.sprint;
      const speed = sprint ? 8.2 : 5.0;
      const mag = Math.max(1, Math.hypot(fwdIn, sideIn));
      const dx = ((walkFwdVec.x * fwdIn + walkRightVec.x * sideIn) / mag) * speed * dt;
      const dz = ((walkFwdVec.z * fwdIn + walkRightVec.z * sideIn) / mag) * speed * dt;
      camera.position.x += dx;
      camera.position.z += dz;
      controls.target.x += dx;
      controls.target.z += dz;
      walkStepAccum += Math.hypot(dx, dz);
      if (walkStepAccum >= 1.8) {
        walkStepAccum = 0;
        gameEnhancer?.foley?.footstep?.(sprint);
      }
    }
    updateRoomCamera();
    const nextMood = state.crisisActive ? 'alert' : (state.launchActive ? 'launch' : (state.eclipse ? 'eclipse' : 'nominal'));
    if (nextMood !== currentHallMood) {
      currentHallMood = nextMood;
      tuaExhibits?.setMood?.(nextMood);
      const ledHex = nextMood === 'alert' ? 0xfb7185 : (nextMood === 'launch' ? 0xfbbf24 : (nextMood === 'eclipse' ? 0x93c5fd : 0xd8ecff));
      const keyHex = nextMood === 'alert' ? 0xffb4b4 : (nextMood === 'launch' ? 0xffe4b8 : (nextMood === 'eclipse' ? 0xb8d4ff : 0xfff3e0));
      const keyInt = nextMood === 'eclipse' ? 0.95 : (nextMood === 'alert' ? 1.35 : 1.55);
      hallOverheadMats.forEach((m) => {
        m.color?.setHex(ledHex);
        if (m.emissive) m.emissive.setHex(ledHex);
      });
      if (hallKeyLight) { hallKeyLight.color.setHex(keyHex); hallKeyLight.intensity = keyInt; }
      if (hallEarthSpot) hallEarthSpot.color.setHex(nextMood === 'alert' ? 0xfb7185 : (nextMood === 'launch' ? 0xf59e0b : 0x60a5fa));
    }
    tuaExhibits?.update?.(dt, clock.elapsedTime, { reduced });
    gameEnhancer?.update?.(dt, clock.elapsedTime, { camera, checkCamProximity: true });

    if (!simPaused && !reduced) {
      simTime += dt * simSpeed;
      const earthOmega = 0.22; // Türksat 6A is parented to earthPivot, matching Earth's spin exactly
      if (earthPivot) earthPivot.rotation.y = simTime * earthOmega;
      if (earthClouds) earthClouds.rotation.y = simTime * 0.06;
      if (imecePivot) imecePivot.rotation.y = simTime * 1.48;
      if (moonPivot) moonPivot.rotation.y = simTime * 0.075;
      if (overheadHoloRing) overheadHoloRing.rotation.y = -simTime * 0.12;
      if (ankaraBeaconHalo) {
        const s = 0.9 + Math.sin(simTime * 3.8) * 0.25;
        ankaraBeaconHalo.scale.setScalar(s);
      }
      if (ankaraUplinkLine?.material) {
        ankaraUplinkLine.material.opacity = 0.48 + Math.sin(simTime * 4.5) * 0.22;
      }
      if (missionHoloPivot) {
        missionHoloPivot.rotation.y = simTime * 0.58;
        missionHoloPivot.position.y = 1.62 + Math.sin(simTime * 1.8) * 0.04;
      }
      if (customPivot) {
        // Kepler 2nd Law angular velocity: faster at perigee, slower at apogee
        const ell = computeEllipticalOrbitMetrics(state.altKm, state.orbitEcc);
        const geoPeriod = computeOrbitMetrics(35786).periodSec;
        const baseOmega = Math.max(0.08, Math.min(2.4, earthOmega * Math.pow(geoPeriod / ell.periodSec, 0.42)));
        const rCur = customSat ? Math.hypot(customSat.position.x, customSat.position.z) : altToVisualRadius(state.altKm);
        const rPeri = altToVisualRadius(state.altKm);
        const keplerBoost = Math.max(0.32, Math.min(2.6, (rPeri * rPeri) / Math.max(0.5, rCur * rCur)));
        customOrbitAngle = (customOrbitAngle + dt * simSpeed * baseOmega * keplerBoost) % (Math.PI * 2);
        updateCustomSatellitePosition();
      }
      if (downlinkCone?.material) {
        downlinkCone.material.opacity = 0.11 + Math.sin(simTime * 2.8) * 0.04;
      }
      if (commsDishHead) {
        // Smooth slew toward selected comms target azimuth & elevation
        const kSlew = 1 - Math.exp(-3.8 * dt);
        commsDishHead.rotation.y += (commsTargetYaw - commsDishHead.rotation.y) * kSlew;
        commsDishHead.rotation.x += (commsTargetElev - commsDishHead.rotation.x) * kSlew;
      }
      if (commsWaveLine?.geometry) {
        const attr = commsWaveLine.geometry.attributes.position;
        if (attr) {
          const link = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
          const freqBase = link.band.id === 'optical' ? 22 : (link.band.id === 'microwave' ? 13 : 7);
          const dopplerMult = 1 + link.dopplerVelKmS * 0.01;
          const amp = state.commsPingActive ? 0.09 : 0.045;
          for (let i = 0; i < 48; i++) {
            const u = i / 47;
            const z = 0.34 + u * 1.35;
            const x = Math.sin(u * freqBase * dopplerMult - simTime * 7.5) * amp * (1 - u * 0.35);
            const y = 0.22 + u * 0.38;
            attr.setXYZ(i, x, y, z);
          }
          attr.needsUpdate = true;
          commsWaveLine.material.opacity = (link.signalQualityPct / 100) * (state.commsPingActive ? 0.96 : 0.52);
        }
      }
      if (hohmannActive && hohmannShip) {
        // Kepler 2nd Law visual: faster angular motion near perigee (cos > 0), slower at apogee
        const angRate = 0.72 + 0.52 * Math.cos(hohmannPhase);
        hohmannPhase = (hohmannPhase + dt * simSpeed * angRate) % (Math.PI * 2);
        const hx = Math.cos(hohmannPhase) * hohmannA - hohmannC;
        const hz = Math.sin(hohmannPhase) * hohmannB;
        const tx = -Math.sin(hohmannPhase) * hohmannA;
        const tz = Math.cos(hohmannPhase) * hohmannB;
        hohmannShip.position.set(hx, 0, hz);
        hohmannShip.rotation.y = Math.atan2(tx, tz);
        if (hohmannFlame) {
          const nearBurn = Math.abs(Math.sin(hohmannPhase)) < 0.24;
          hohmannFlame.visible = nearBurn;
          if (nearBurn) hohmannFlame.scale.setScalar(0.85 + Math.random() * 0.4);
        }
      }
    }

    // Smoothly slide eclipse shadow disc between lamp and solar wing
    if (eclipseDisc) {
      const targetX = state.eclipse ? 0.84 : -0.25;
      eclipseDisc.position.x += (targetX - eclipseDisc.position.x) * (1 - Math.exp(-5.5 * dt));
    }

    // Console beacon & floor conduit subtle pulse for hovered / active console
    for (const [id, mat] of consoleBeacons) {
      mat.opacity = id === activeStationId ? 1.0 : (id === hoveredStationId ? 0.92 : 0.48);
    }
    for (const [id, cMat] of conduitMats) {
      const targetOp = id === activeStationId
        ? 0.78 + Math.sin(clock.elapsedTime * 4.2) * 0.16
        : (id === hoveredStationId ? 0.55 : 0.16);
      cMat.opacity = targetOp;
    }

    // Miniature 3D rocket launch animation + pooled exhaust smoke puffs + live panel telemetry
    if (state.launchActive && launchRocket) {
      if (state.launchCountdown > 0) {
        const prevCeil = Math.ceil(state.launchCountdown);
        state.launchCountdown = Math.max(0, state.launchCountdown - dt);
        launchRocket.position.x = (Math.random() - 0.5) * 0.015;
        if (launchFlame) {
          launchFlame.visible = true;
          launchFlame.scale.setScalar(0.55 + Math.random() * 0.25);
        }
        if (launchLight) launchLight.intensity = 2.6 + Math.random() * 1.2;
        if (Math.ceil(state.launchCountdown) !== prevCeil) {
          if (state.launchCountdown > 0) sfx.countdown();
          else {
            sfx.launch(state.launchResult?.outcome === 'orbit' || state.launchResult?.outcome === 'escape');
            gameEnhancer?.addTrauma?.(0.32);
          }
          if (activeStationId === 'launch') {
            const btn = panelEl?.querySelector('#btnTuaLaunch');
            if (btn) btn.textContent = state.launchCountdown > 0 ? `T-${Math.ceil(state.launchCountdown)}…` : 'Uçuş Sürüyor…';
            const phEl = panelEl?.querySelector('#tuaLivePhase');
            if (phEl) phEl.textContent = state.launchCountdown > 0 ? `T-${Math.ceil(state.launchCountdown)}` : 'Ateşleme!';
          }
        }
      } else {
        state.launchProgress = Math.min(1, state.launchProgress + dt * 0.42);
        const p = state.launchProgress;
        const res = state.launchResult || evaluateLaunchProfile(state.launchAngle, state.launchDv);
        const tilt = ((90 - state.launchAngle) * Math.PI) / 180;
        const returns = res.outcome === 'atmosphere' || res.outcome === 'suborbital';
        const rise = returns ? Math.sin(p * Math.PI) : 1 - Math.pow(1 - p, 2.2);
        launchRocket.position.y = launchPadOriginY + rise * res.maxVisualY;
        launchRocket.position.x = -Math.sin(tilt) * p * 0.9;
        launchRocket.rotation.z = returns
          ? (p < 0.5 ? tilt * p * 2 : tilt + (p - 0.5) * 2.1)
          : tilt * Math.min(1, p * 1.4);
        const burning = !returns || p < 0.48;
        if (!returns && p >= 0.42 && launchBoosterStage) {
          if (!state.stageSeparated) {
            state.stageSeparated = true;
            gameEnhancer?.addTrauma?.(0.18);
            sfx.tick();
          }
          const sepT = p - 0.42;
          launchBoosterStage.position.set(sepT * 0.42, -sepT * 1.65, sepT * 0.18);
          launchBoosterStage.rotation.z = -sepT * 3.8;
          launchBoosterStage.visible = sepT < 0.48;
        }
        if (launchFlame) {
          launchFlame.visible = burning;
          launchFlame.material.color.setHex(state.stageSeparated ? 0x93c5fd : 0xfbbf24);
          launchFlame.scale.set(state.stageSeparated ? 0.72 : 0.95, 0.9 + Math.random() * 0.5, state.stageSeparated ? 0.72 : 0.95);
        }
        if (launchLight) launchLight.intensity = burning ? 3.2 + Math.random() * 1.4 : 0;
        if (activeStationId === 'launch') {
          const curAlt = Math.max(0, Math.round(rise * res.apogeeKm));
          const curVel = burning ? state.launchDv * Math.min(1, p * 1.65) : state.launchDv * Math.max(0.1, 1 - p * 0.8);
          const altEl = panelEl?.querySelector('#tuaLiveAlt');
          const velEl = panelEl?.querySelector('#tuaLiveVel');
          const phEl = panelEl?.querySelector('#tuaLivePhase');
          if (altEl) altEl.textContent = `${fmtInt(curAlt)} km`;
          if (velEl) velEl.textContent = `${fmtNum(curVel, 1)} km/s`;
          if (phEl) phEl.textContent = state.stageSeparated ? '2. Kademe · Uzayda' : (curAlt >= 100 ? 'Uzayda' : (burning ? '1. Kademe Tırmanış' : 'Dönüş'));
        }
        if (p >= 1) {
          state.launchActive = false;
          telemetryDirty = true;
          if (launchFlame) launchFlame.visible = false;
          if (launchLight) launchLight.intensity = 0;
          if (activeStationId === 'launch') {
            const btn = panelEl?.querySelector('#btnTuaLaunch');
            if (btn) btn.textContent = 'Tekrar Fırlat';
            const phEl = panelEl?.querySelector('#tuaLivePhase');
            if (phEl) phEl.textContent = returns ? 'Tamamlandı' : 'Yörüngede!';
          }
        }
      }
      // Animate pooled exhaust smoke puffs rising from the launch pad
      for (const puff of exhaustPuffs) {
        puff.phase = (puff.phase + dt * 1.4) % 1;
        const life = puff.phase;
        puff.mesh.visible = state.launchActive;
        const ang = puff.phase * Math.PI * 6;
        puff.mesh.position.set(
          Math.cos(ang) * (0.06 + life * 0.28),
          launchPadOriginY - 0.04 + life * 0.42,
          Math.sin(ang) * (0.06 + life * 0.28)
        );
        puff.mesh.scale.setScalar(0.55 + life * 1.45);
        puff.mesh.material.opacity = (1 - life) * 0.45;
      }
    } else {
      if (launchLight) launchLight.intensity = 0;
      for (const puff of exhaustPuffs) puff.mesh.visible = false;
    }

    // RF ping pulse rings radiating from dish + uplink arc pulse + progress bar
    const linkNow = computeCommsLinkMetrics(state.commsTarget, state.commsBand, state.commsWeather, state.dopplerVelKmS);
    if (state.commsPingActive) {
      state.commsPingT += dt * 1.1;
      rfPulses.forEach((ring, i) => {
        const phase = state.commsPingT - i * 0.22;
        if (phase > 0 && phase < 1.15) {
          const k = phase / 1.15;
          ring.material.color.setHex(linkNow.band.color);
          ring.material.opacity = (1 - k) * 0.9;
          ring.position.set(0, 0.22 + k * 0.55, 0.34 + k * 1.15);
          ring.scale.setScalar(1 + k * 3.8);
        } else {
          ring.material.opacity = 0;
        }
      });
      const pingFrac = Math.min(1, state.commsPingT / 1.7);
      if (commsUplinkPulse && commsUplinkArc?.userData?.curve) {
        commsUplinkPulse.visible = true;
        const u = pingFrac < 0.5 ? pingFrac * 2 : 2 - pingFrac * 2;
        commsUplinkPulse.position.copy(commsUplinkArc.userData.curve.getPointAt(Math.max(0, Math.min(1, u))));
        commsUplinkPulse.material.color.setHex(linkNow.band.color);
        commsUplinkArc.material.opacity = 0.58;
        commsUplinkArc.material.color.setHex(linkNow.band.color);
      }
      if (activeStationId === 'comms') {
        const fill = panelEl?.querySelector('#tuaPingFill');
        const wrap = panelEl?.querySelector('#tuaPingBarWrap');
        if (fill) fill.style.width = `${Math.round(pingFrac * 100)}%`;
        if (wrap) wrap.style.opacity = '1';
      }
      if (state.commsPingT > 1.7) {
        state.commsPingActive = false;
        telemetryDirty = true;
        if (commsUplinkPulse) commsUplinkPulse.visible = false;
        if (commsUplinkArc) commsUplinkArc.material.opacity = 0.16;
        if (activeStationId === 'comms') {
          const fill = panelEl?.querySelector('#tuaPingFill');
          const wrap = panelEl?.querySelector('#tuaPingBarWrap');
          if (fill) fill.style.width = '100%';
          if (wrap) wrap.style.opacity = '0.35';
        }
      }
    } else {
      rfPulses.forEach((ring) => { ring.material.opacity = 0; });
      if (commsUplinkPulse) commsUplinkPulse.visible = false;
      if (commsUplinkArc) commsUplinkArc.material.opacity = 0.14;
    }

    // Dual-sphere 3D gravity drop tube (user-selected height h mapped to DROP_TOP_Y -> DROP_BOT_Y)
    if (state.dropActive && dropBallEarth && dropBallOther) {
      state.dropElapsed += dt;
      const t = state.dropElapsed;
      const dm = computeDropMetrics(state.gravityBody, state.dropHeightM, state.massKg);
      const span = DROP_TOP_Y - DROP_BOT_Y;
      const fracE = Math.min(1, (0.5 * G_EARTH * t * t) / dm.heightM);
      const fracO = dm.body.g > 0 ? Math.min(1, (0.5 * dm.body.g * t * t) / dm.heightM) : 0;
      const prevE = dropBallEarth.position.y;
      const prevO = dropBallOther.position.y;
      dropBallEarth.position.y = DROP_TOP_Y - fracE * span;
      dropBallOther.position.y = dm.body.g > 0
        ? DROP_TOP_Y - fracO * span
        : DROP_TOP_Y - 0.18 + Math.sin(t * 2.5) * 0.05;
      if (fracE >= 1 && prevE > DROP_BOT_Y + 0.01) impactFlashEarth = 1.0;
      if (dm.body.g > 0 && fracO >= 1 && prevO > DROP_BOT_Y + 0.01) impactFlashOther = 1.0;
      if (activeStationId === 'power' && state.powerTab === 'gravity') {
        const clk = panelEl?.querySelector('#tuaDropClock');
        if (clk) clk.textContent = `${fmtNum(t, 2)} sn`;
      }
      if (fracE >= 1 && (dm.body.g === 0 ? t > 3.2 : fracO >= 1)) {
        state.dropActive = false;
      }
    }
    if (impactRingEarth) {
      if (impactFlashEarth > 0) {
        impactFlashEarth = Math.max(0, impactFlashEarth - dt * 1.8);
        impactRingEarth.material.opacity = impactFlashEarth * 0.9;
        impactRingEarth.scale.setScalar(1 + (1 - impactFlashEarth) * 2.4);
      } else impactRingEarth.material.opacity = 0;
    }
    if (impactRingOther) {
      if (impactFlashOther > 0) {
        impactFlashOther = Math.max(0, impactFlashOther - dt * 1.8);
        impactRingOther.material.opacity = impactFlashOther * 0.9;
        impactRingOther.scale.setScalar(1 + (1 - impactFlashOther) * 2.4);
      } else impactRingOther.material.opacity = 0;
    }

    telemetryTimer += dt;
    if (telemetryDirty || (!simPaused && telemetryTimer >= 0.75)) {
      drawLiveTelemetryScreen();
      if (activeStationId === 'comms' || telemetryDirty) updateConsoleScreen('comms');
    }
    if (!contextLost) {
      if (postComposer && postComposer.isEnabled?.()) postComposer.render();
      else renderer.render(scene, camera);
    }
    updateCaptionProgress();
    updatePins();
  }

  function open(initialStationId = 'overview') {
    ensureMounted();
    if (!overlayEl) return;
    overlayEl.hidden = false;
    openState = true;
    metStartMs = Date.now();
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    initWebGL();
    handleResize();
    syncSimControls();
    syncAudioUI();
    updateAudioUI();
    syncQuestUI();
    telemetryDirty = true;
    if (initialStationId && STATION_BY_ID.has(initialStationId)) {
      focusStation(initialStationId);
    } else {
      focusOverview();
    }
    if (webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
  }

  function close(triggerCallback = true) {
    if (!openState && overlayEl?.hidden) return;
    openState = false;
    stopAudio(true);
    sfx.suspend();
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    pressedKeys.clear();
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
    if (overlayEl) overlayEl.hidden = true;
    if (triggerCallback) onExit?.();
  }

  function dispose() {
    stopAudio(true);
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
    tuaExhibits?.dispose?.();
    tuaExhibits = null;
    gameEnhancer?.dispose?.();
    gameEnhancer = null;
    postComposer?.dispose?.();
    postComposer = null;
    envRT?.dispose?.();
    envRT = null;
    if (scene) {
      scene.environment = null;
      disposeMissionMeshes(scene);
      scene.clear?.();
    }
    rfPulseMat?.dispose?.();
    rfPulseMat = null;
    rfPulses.length = 0;
    exhaustPuffs.length = 0;
    missionHoloModels.clear();
    for (const bundle of consoleScreens.values()) bundle?.tex?.dispose?.();
    consoleScreens.clear();
    conduitMats.clear();
    hallOverheadMats.length = 0;
    customTrailPts.length = 0;
    pickMeshes.length = 0;
    consoleBeacons.clear();
    consoleAnchors.clear();
    stationPins.clear();
    controls?.dispose?.();
    controls = null;
    renderer?.dispose?.();
    renderer?.forceContextLoss?.();
    renderer = null;
    scene = null;
    camera = null;
    raycaster = null;
    clock = null;
    clearTimeout(toastTimer);
    sfx.dispose();
    telemetryTex?.dispose?.();
    telemetryTex = null;
    telemetryCtx = null;
    telemetryCanvas = null;
    webglReady = false;
    overlayEl?.remove();
    overlayEl = null;
    canvasEl = null;
    panelEl = null;
    statusEl = null;
    pinsLayerEl = null;
    questPopEl = null;
    toastEl = null;
    tourBarEl = null;
  }

  return {
    open,
    close,
    isOpen: () => openState,
    focusStation,
    focusOverview,
    getQuestProgress: () => ({ done: completedQuests.size, total: TUA_QUESTS.length, ids: [...completedQuests] }),
    dispose
  };
}
