import { campusMap } from './city_webgl/campus_map.js';
import { cityWalls } from './city_webgl/city_motion.js';
import { createStopMeter } from './city_webgl/road_lab.js';
import { stations } from './city_webgl/stations.js';
import { installClassroom } from './city_webgl/classroom.js';
import { installGrid } from './city_webgl/grid.js';
import { createExhibits } from './city_webgl/quay_exhibits.js';
import { brakingDistance } from './math.js';
import { fieldNumber, t as fieldText } from './city_webgl/field_i18n.js';
import { createLabTransfer } from './city_webgl/lab_transfer.js';
import { installFieldLab } from './city_webgl/field_lab.js';
import { createStreet } from './city_webgl/street.js';
import { createCoast } from './city_webgl/coast.js';
/** Ege XX 3D Fizik Şehri with four grade campuses and shared city destinations. */
import {
  SCIENCE_MUSEUM_SCIENTISTS,
  SANDBOX_QUICK_TEMPLATES,
  TUA_LINKED_SCIENTISTS
} from './city_webgl/special_campuses.js';
import {
  getScientistPortraitUrl,
  preloadScientistPortraits
} from './city_webgl/portraits_loader.js';
import {
  createCityStore,
  createVersionedStorage,
  createDeferredScheduler
} from './city_webgl/city_store.js';
import { attachCityHudShell } from './city_webgl/city_hud_shell.js';
import { ensureThree, getThree } from './three_loader.js';
import {
  loadCityGLB,
  attachOptionalGLB,
  clearCityGLBCache,
  createCityPostComposer,
  DEFAULT_GLB_DECODER_PATHS,
  setGLBDecoderPaths,
  getGLBDecoderPaths,
  enableDefaultLocalGLBDecoders,
  registerGLBExtensionDecoders,
  inspectGLBExtensions,
  probeLocalGLBDecoders
} from './city_webgl/postfx_and_glb.js';
import { getCampusIconEmblem } from './city_webgl/campus_icons.js';
import {
  detectDevicePerfProfile,
  createCityBoardOverlay
} from './city_webgl/smartboard_and_touch.js';
import { EGE_PRESETS, TY100_SITE, createEgeCampusScene } from './city_webgl/ege_campus_scene.js';
import { NEW_TY100_PROJECTS } from './city_webgl/ty100_new_exhibits.js';
import { CAMERA_MODES, createCityCameraRig } from './city_webgl/city_camera_rig.js';
import { WORLD_COLLECTIBLES, createCityLivingWorld } from './city_webgl/city_living_world.js';
import { createCityPhysicsLayer } from './city_webgl/city_physics_layer.js';
import { createCitySpatialAudio } from './city_webgl/city_spatial_audio.js';
import { createCityQuestTracker } from './city_webgl/city_game_quests.js';

const CAMPUS_ASSET_REVISION = 'ege-xx';

const cityIconId = (id) => (id === 'tua' ? 'observatory' : (id === 'ty100' ? 'structures' : id));

const TY100_DRAWER_CATEGORIES = [
  ['all', 'Tümü'],
  ['mobilite', 'Mobilite'],
  ['havacilik', 'Havacılık'],
  ['uzay', 'Uzay'],
  ['denizcilik', 'Denizcilik'],
  ['enerji', 'Enerji'],
  ['altyapi', 'Altyapı']
];

const TY100_DRAWER_PROJECTS = [
  {
    id: 'togg',
    title: 'Togg T10X',
    category: 'mobilite',
    categoryLabel: 'Mobilite',
    location: 'Gemlik · Bursa',
    badge: '160 kW · Elektrikli SUV',
    accent: '#0ea5e9',
    summary: 'Türkiye’nin doğuştan elektrikli yerli otomobili. Tabana yayılı batarya ağırlık merkezini düşürür; rejeneratif frenleme enerjiyi geri kazanır.',
    physics: 'Ek = ½mv² kinetik enerji ve Faraday–Lenz indüksiyonuyla enerji geri kazanımı.',
    simCodes: ['FİZ.11.2.9', 'FİZ.11.2.11', 'FİZ.10.2.5']
  },
  {
    id: 'kaan',
    title: 'MMU KAAN',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    location: 'Kahramankazan · Ankara',
    badge: '5. Nesil · Çift Motor',
    accent: '#dc2626',
    summary: 'İlk uçuşunu 21 Şubat 2024’te yapan çift motorlu millî muharip uçak. Eğimli ikiz kuyruk ve köşeli gövde hatlarıyla yüksek manevra hedefler.',
    physics: 'İrtifa–ses hızı ilişkisi, dinamik basınç ve sin(α) = 1/M Mach şok konisi.',
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.12.1.3', 'FİZ.10.4.6-ses']
  },
  {
    id: 'kizilelma',
    title: 'Bayraktar Kızılelma',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    location: 'İstanbul · Baykar',
    badge: 'Jet İnsansız Savaş Uçağı',
    accent: '#f97316',
    summary: 'İlk uçuşunu 14 Aralık 2022’de yapan jet motorlu insansız muharip hava aracı. Ön kanard yüzeyleri ve delta kanat kısa pist kabiliyeti sunar.',
    physics: 'Hücum açısına bağlı Bernoulli taşıma kuvveti (FK = ½ρv²·A·CL) ve yük faktörü.',
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.9.3.7', 'FİZ.11.1.8']
  },
  {
    id: 'anadolu',
    title: 'TCG Anadolu',
    category: 'denizcilik',
    categoryLabel: 'Denizcilik',
    location: 'Tuzla · İstanbul',
    badge: '231 m · ~27.436 ton',
    accent: '#0284c7',
    summary: '2023’te hizmete giren 231 metrelik çok maksatlı amfibi hücum gemisi. Baş kısmındaki 12° ski-jump rampası kısa güverteden kalkışı destekler.',
    physics: 'Arşimet kaldırma kuvveti (G = ρ·Vb·g), deniz suyu yoğunluğu ve draft değişimi.',
    simCodes: ['FİZ.9.3.5', 'FİZ.9.3.6', 'FİZ.9.3.2']
  },
  {
    id: 'akkuyu',
    title: 'Akkuyu NGS',
    category: 'enerji',
    categoryLabel: 'Enerji',
    location: 'Gülnar · Mersin',
    badge: '4 × 1.200 MWe · VVER-1200',
    accent: '#10b981',
    summary: 'Türkiye’nin ilk nükleer güç santrali. Dört VVER-1200 basınçlı su reaktörüyle toplam 4.800 MWe kesintisiz baz yük elektrik üretimi hedeflenir.',
    physics: 'Kontrollü nükleer fisyon ısısı, ~%37,5 ısıl verim ve alternatörle elektrik üretimi.',
    simCodes: ['FİZ.12.4.8', 'FİZ.11.2.12', 'FİZ.11.2.13-iletim']
  },
  {
    id: 'canakkale',
    title: '1915 Çanakkale Köprüsü',
    category: 'altyapi',
    categoryLabel: 'Altyapı',
    location: 'Lapseki – Gelibolu',
    badge: '2.023 m Açıklık · 318 m Kule',
    accent: '#b91c1c',
    summary: '18 Mart 2022’de açılan ve 2.023 metrelik orta açıklığıyla dünyanın en uzun asma köprüsü. İkiz kutu tabliyesi Boğaz rüzgârlarına göre tasarlanmıştır.',
    physics: 'Parabolik askı kablosu yatay gerilmesi (H = wL² / 8f) ve aerodinamik salınım.',
    simCodes: ['FİZ.12.1.2', 'FİZ.10.4.6', 'FİZ.12.1.1']
  },
  {
    id: 'turksat6a',
    title: 'Türksat 6A',
    category: 'uzay',
    categoryLabel: 'Uzay',
    location: 'Kahramankazan · Ankara',
    badge: '35.786 km GEO · Millî Uydu',
    accent: '#8b5cf6',
    summary: 'Türkiye’nin ilk yerli ve millî haberleşme uydusu. 35.786 km yer sabit yörüngede Dünya ile eş zamanlı dolanır.',
    physics: 'Kepler yasaları ve dairesel yörünge sürati (v = √(GM/r)); güneş kanadı güç hesabı.',
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.6', 'FİZ.12.1.1']
  },
  {
    id: 'karapinar',
    title: 'Karapınar GES',
    category: 'enerji',
    categoryLabel: 'Enerji',
    location: 'Karapınar · Konya',
    badge: '1.350 MWp · Güneş Santrali',
    accent: '#f59e0b',
    summary: '3,26 milyonu aşkın güneş paneliyle Avrupa’nın en büyük tek sahalı güneş enerjisi santrallerinden biri.',
    physics: 'Fotoelektrik etki ve güneş ışınımı geliş açısı yasası (P = η · I · A · cos θ).',
    simCodes: ['FİZ.12.4.3', 'FİZ.10.2.5', 'FİZ.11.2.13']
  },
  {
    id: 'hurjet',
    title: 'HÜRJET',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    location: 'Kahramankazan · Ankara',
    badge: '1,4 Mach · Jet Eğitim Uçağı',
    accent: '#ef4444',
    summary: 'İlk uçuşunu 25 Nisan 2023’te yapan yerli ve millî süpersonik jet eğitim ve hafif taarruz uçağı.',
    physics: 'İrtifa–ses hızı ilişkisi (M = v / c_s), Mach şok konisi ve dinamik basınç.',
    simCodes: ['FİZ.9.3.7-kanat', 'FİZ.10.4.6-ses', 'FİZ.12.1.3']
  },
  {
    id: 'gokbey',
    title: 'T625 GÖKBEY',
    category: 'havacilik',
    categoryLabel: 'Havacılık',
    location: 'Kahramankazan · Ankara',
    badge: '6.050 kg · Çift Motor Helikopter',
    accent: '#14b8a6',
    summary: 'TEI-TS1400 motorlarıyla uçan, 12 yolcu kapasiteli yerli ve millî genel maksat helikopteri.',
    physics: 'Ana rotor tepki torku ile kuyruk rotoru dengelemesi (τ_ana + τ_kuyruk = 0) ve açısal momentum.',
    simCodes: ['FİZ.12.1.1', 'FİZ.12.1.6', 'FİZ.9.3.7']
  },
  {
    id: 'tcgistanbul',
    title: 'TCG İstanbul',
    category: 'denizcilik',
    categoryLabel: 'Denizcilik',
    location: 'Tuzla · İstanbul',
    badge: '113,2 m · İ-Sınıfı Fırkateyn',
    accent: '#3b82f6',
    summary: 'Ocak 2024’te envantere giren MİLGEM İ-sınıfı ilk millî fırkateyn; CENK-S AESA radar taşır.',
    physics: 'Hidrodinamik güç küp yasası (P ∝ v³) ve S-bant radar Doppler kayması.',
    simCodes: ['FİZ.12.3.5', 'FİZ.10.4.6', 'FİZ.9.3.5']
  },
  ...NEW_TY100_PROJECTS
];

const CITY_X = 35.0;
const CITY_Z = 26.5;
const CAMPUS_W = 38.0;
const CAMPUS_D = 30.0;

const CITY_DESTINATIONS = [
  {
    id: 'grade9',
    grade: 9,
    name: '9. Sınıf Kampüsü',
    fullName: '9. Sınıf · Temel Bilim, Akışkanlar & Isı Üniversitesi',
    sub: 'Bilim Fakültesi · Saat Kulesi · Hidroelektrik Baraj · Kalorimetri Kulesi · Kütüphane',
    holoMsg: 'Temel nicelikler, hareket grafikleri, akışkanlar ve ısı-sıcaklık deneyleri.',
    accent: '#0EA5E9',
    accentHex: 0x0ea5e9,
    preset: 'saat',
    pos: [-82, 0, -91],
    labelY: 32,
    camOffset: [EGE_PRESETS.saat.pos[0] + 82, EGE_PRESETS.saat.pos[1], EGE_PRESETS.saat.pos[2] + 91],
    walkSpawn: [-54, 3.2, -48],
    walkYaw: 0.42
  },
  {
    id: 'grade10',
    grade: 10,
    name: '10. Sınıf Kampüsü',
    fullName: '10. Sınıf · Enerji, Elektrik & Dalga Üniversitesi',
    sub: 'Dalga Havuzu · Rüzgar & Güneş Parkı · Elektrik & Optik Laboratuvarları',
    holoMsg: 'Mekanik enerji, elektrik devreleri ve dalga deneyleri.',
    accent: '#F59E0B',
    accentHex: 0xf59e0b,
    preset: 'dalga',
    pos: [-72, 0, 101],
    labelY: 22,
    camOffset: [EGE_PRESETS.dalga.pos[0] + 72, EGE_PRESETS.dalga.pos[1], EGE_PRESETS.dalga.pos[2] - 101],
    walkSpawn: [-72, 3.2, 74],
    walkYaw: 0.35
  },
  {
    id: 'grade11',
    grade: 11,
    name: '11. Sınıf Kampüsü',
    fullName: '11. Sınıf · Dinamik, Manyetizma & Optik Üniversitesi',
    sub: 'Döner Bakır Gözlemevi · Çekim Alanları · Tork & Elektromanyetizma',
    holoMsg: 'Atışlar, dinamik, elektrik-manyetizma ve optik deneyleri.',
    accent: '#00B8D9',
    accentHex: 0x00b8d9,
    preset: 'gozlem',
    pos: [107, 0, -108],
    labelY: 32,
    camOffset: [EGE_PRESETS.gozlem.pos[0] - 107, EGE_PRESETS.gozlem.pos[1], EGE_PRESETS.gozlem.pos[2] + 108],
    walkSpawn: [107, 3.2, -80],
    walkYaw: -0.18
  },
  {
    id: 'grade12',
    grade: 12,
    name: '12. Sınıf Kampüsü',
    fullName: '12. Sınıf · Modern Fizik & Kuantum Üniversitesi',
    sub: 'Halka Araştırma Merkezi · Çembersel Hareket · Dalga Mekaniği & Modern Fizik',
    holoMsg: 'Çembersel hareket, harmonik salınım, dalga girişimi ve modern fizik deneyleri.',
    accent: '#7C3AED',
    accentHex: 0x7c3aed,
    preset: 'halka',
    pos: [82, 0, 104],
    labelY: 24,
    camOffset: [EGE_PRESETS.halka.pos[0] - 82, EGE_PRESETS.halka.pos[1], EGE_PRESETS.halka.pos[2] - 104],
    walkSpawn: [82, 3.2, 76],
    walkYaw: 0.25
  },
  {
    id: 'sandbox',
    kind: 'sandbox',
    grade: 0,
    name: 'Deneyap Atölyesi',
    shortLabel: 'LAB',
    fullName: 'Deneyap Atölyesi · Açık İnovasyon & Prototip Kampüsü',
    sub: 'Testere dişli güneş çatılı açık deney ve tasarım laboratuvarı',
    holoMsg: 'Kendi mekanik, optik ve elektrik düzeneklerini serbestçe kurup test et.',
    accent: '#10B981',
    accentHex: 0x10b981,
    preset: 'lab',
    pos: [-60, 0, -160],
    campusW: 32.0,
    campusD: 26.0,
    labelY: 24,
    camOffset: [EGE_PRESETS.lab.pos[0] + 60, EGE_PRESETS.lab.pos[1], EGE_PRESETS.lab.pos[2] + 160],
    walkSpawn: [-60, 3.2, -132],
    walkYaw: 1.15
  },
  {
    id: 'museum',
    kind: 'museum',
    grade: 0,
    name: 'Bilim İnsanları Müzesi',
    shortLabel: 'MÜZE',
    fullName: 'Bilim İnsanları Müzesi · Türk-İslam & Dünya Bilim Öncüleri',
    sub: 'Katlanmış çatı, V-kolonlu cephe ve yürüyüş galerisi',
    holoMsg: 'Galeriye girip Türk-İslam ve dünya bilim insanlarının keşiflerini incele.',
    accent: '#D97706',
    accentHex: 0xd97706,
    preset: 'muze',
    pos: [-148, 0, -104],
    campusW: 34.0,
    campusD: 28.0,
    labelY: 28,
    camOffset: [EGE_PRESETS.muze.pos[0] + 148, EGE_PRESETS.muze.pos[1], EGE_PRESETS.muze.pos[2] + 104],
    walkSpawn: [-148, 3.2, -76],
    walkYaw: -1.15
  },
  {
    id: 'tua',
    kind: 'shared',
    grade: 0,
    name: 'Türkiye Uzay Ajansı',
    shortLabel: 'TUA',
    fullName: 'Türkiye Uzay Ajansı · Uydu & Yörünge Merkezi',
    sub: 'Hareketli parabolik uydu anteni, güneş çatısı ve uzay teknolojileri merkezi',
    description: 'Hareketli parabolik uydu anteni, güneş çatısı ve uzay fiziği görev deneyleri.',
    holoMsg: 'Atışlar, uydu yörüngeleri ve elektromanyetik alan deneylerini incele.',
    accent: '#0EA5E9',
    accentHex: 0x0ea5e9,
    preset: 'tua',
    pos: [49, 0, -178],
    campusW: 34.0,
    campusD: 28.0,
    labelY: 28.0,
    camOffset: [EGE_PRESETS.tua.pos[0] - 49, EGE_PRESETS.tua.pos[1], EGE_PRESETS.tua.pos[2] + 178],
    walkSpawn: [49, 3.2, -148],
    walkYaw: 0.0,
    simCodes: [
      'FİZ.11.1.9',
      'FİZ.12.1.6',
      'FİZ.12.1.3',
      'FİZ.11.1.3-egik',
      'FİZ.11.1.3',
      'FİZ.11.1.2',
      'FİZ.12.3.5',
      'FİZ.12.3.7',
      'FİZ.12.4.7',
      'FİZ.12.4.2',
      'FİZ.12.4.3'
    ]
  },
  {
    id: 'ty100',
    kind: 'ty100',
    grade: 0,
    name: 'Türkiye Yüzyılı',
    shortLabel: 'TY100',
    fullName: 'Türkiye Yüzyılı Teknoloji Merkezi',
    sub: `Gözlemevi ile Halka arasındaki sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî projenin sergisi`,
    holoMsg: `Yeni sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî projenin maketlerini ve fizik ilkelerini incele.`,
    accent: '#DC2626',
    accentHex: 0xdc2626,
    preset: 'ty100',
    pos: [...TY100_SITE.origin],
    campusW: 40.0,
    campusD: 34.0,
    labelY: 18,
    camOffset: EGE_PRESETS.ty100.pos.map((value, axis) => value - TY100_SITE.origin[axis]),
    walkSpawn: [...TY100_SITE.entrance],
    walkYaw: 0.0
  }
];

const CITY_DESTINATIONS_BY_ID = new Map(CITY_DESTINATIONS.map((c) => [c.id, c]));
const CITY_DESTINATIONS_BY_GRADE = new Map(
  CITY_DESTINATIONS.filter((c) => c.grade > 0).map((c) => [c.grade, c])
);
const CORE_GRADE_CITIES = CITY_DESTINATIONS.filter((c) => c.grade > 0);

let museumInteriorModulePromise = null;
export function preloadMuseumInteriorModule() {
  if (!museumInteriorModulePromise) {
    museumInteriorModulePromise = import('./city_webgl/museum_interior_3d.js').catch((err) => {
      museumInteriorModulePromise = null;
      throw err;
    });
  }
  return museumInteriorModulePromise;
}

let tuaMissionModulePromise = null;
export function preloadTuaMissionModule() {
  if (!tuaMissionModulePromise) {
    tuaMissionModulePromise = import('./city_webgl/tua_mission_center_3d.js').catch((err) => {
      tuaMissionModulePromise = null;
      throw err;
    });
  }
  return tuaMissionModulePromise;
}

let sandboxLabModulePromise = null;
export function preloadSandboxLabModule() {
  if (!sandboxLabModulePromise) {
    sandboxLabModulePromise = import('./city_webgl/sandbox_lab_3d.js').catch((err) => {
      sandboxLabModulePromise = null;
      throw err;
    });
  }
  return sandboxLabModulePromise;
}

let ty100PavilionModulePromise = null;
export function preloadTy100PavilionModule() {
  if (!ty100PavilionModulePromise) {
    ty100PavilionModulePromise = import('./city_webgl/ty100_pavilion_3d.js').catch((err) => {
      ty100PavilionModulePromise = null;
      throw err;
    });
  }
  return ty100PavilionModulePromise;
}

const LIGHTING_MODES = new Set(['day', 'dusk', 'night']);
const LIGHTING_PREFS = new Set(['day', 'dusk', 'night', 'auto']);
const LIGHTING_CYCLE = ['day', 'dusk', 'night'];

function resolveAutoLightingMode(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 6 && hour < 18) return 'day';
  if (hour >= 18 && hour < 21) return 'dusk';
  return 'night';
}

const DEFAULT_CAM_POS = [...EGE_PRESETS.genel.pos];
const DEFAULT_CAM_TARGET = [...EGE_PRESETS.genel.target];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

let _reducedMotionMql = null;
let _reducedMotionCached = false;
function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  if (!_reducedMotionMql) {
    _reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    _reducedMotionCached = _reducedMotionMql.matches;
    const onChange = (ev) => { _reducedMotionCached = ev.matches; };
    if (typeof _reducedMotionMql.addEventListener === 'function') _reducedMotionMql.addEventListener('change', onChange);
    else if (typeof _reducedMotionMql.addListener === 'function') _reducedMotionMql.addListener(onChange);
  }
  return _reducedMotionCached;
}

export function createHomeCityWebGL({
  rootEl,
  getSims,
  getVisitedSims,
  onSelectSim,
  onBackToClassic,
  onOpenCampus,
  onOpenSandbox,
  onOpenMissions,
  onOpenRepair,
  getCurriculumLabel
}) {
  let mounted = false;
  let openState = false;
  const cityModeStorage=createVersionedStorage('fizik_city_learning_mode',{fallback:'explore'});
  let lessonMode=cityModeStorage.read()==='lesson';
  let webglReady = false;
  let webglFailed = false;
  let animId = 0;

  let activeCityId = null;
  let activeUnitFilter = 'all';
  let hoveredCityId = null;
  let hoveredLandmark = null;
  let hoveredLandmarkKey = null;
  const lightModeStorage = createVersionedStorage('fizik_city_light_mode', {
    version: 1,
    fallback: () => 'day',
    migrate: (raw) => (LIGHTING_PREFS.has(raw) ? raw : 'day')
  });
  let lightingPref = lightModeStorage.read();
  let lightingMode = lightingPref === 'auto' ? resolveAutoLightingMode() : lightingPref;
  let weatherMode = 'clear';
  let cleanView = false;
  let isDrawingPaused = false;
  let ambientEnabled = false;
  let ambientEngine = null;
  let postComposer = null;
  let lastContact=null,contactAt=-Infinity;
  let quayRoot, updateCoast, street, field, exhibits, grid, classroom, terrain;
  let cameraRig = null;
  let livingWorld = null;
  let physicsLayerCtrl = null;
  let physicsLayerEnabled = false;
  let questsPanelOpen = false;
  let photoMode = false;
  let photoWatermark = true;
  let toastTimer = 0;
  let lastTelemetryUiAt = 0;
  const questTracker = createCityQuestTracker();
  const QUALITY_ORDER = ['low', 'medium', 'high'];
  const QUALITY_META = {
    low:    { label: 'Düşük',  maxDpr: 1.0,  shadowMapSize: 512,  shadowsEnabled: false, lowQuality: true },
    medium: { label: 'Orta',   maxDpr: 1.25, shadowMapSize: 1024, shadowsEnabled: true,  lowQuality: true },
    high:   { label: 'Yüksek', maxDpr: 2.0,  shadowMapSize: 2048, shadowsEnabled: true,  lowQuality: false }
  };
  const qualityStorage = createVersionedStorage('fizik_city_quality', {
    version: 1,
    fallback: () => null,
    migrate: (raw) => (QUALITY_META[raw] ? raw : null)
  });
  let qualityLevel = qualityStorage.read();
  let searchQuery = '';
  const perfGuard = { frames: 0, accumDt: 0, dprTier: 0, goodStreak: 0 };
  const cityStore = createCityStore();
  let hudShell = null;
  let museumOpenSeq = 0;
  let tuaOpenSeq = 0;
  let sandboxOpenSeq = 0;
  let ty100OpenSeq = 0;
  let deferredGlobalSearch = null;
  let deferredDrawerRender = null;
  function isAnyInteriorOpen() {
    return Boolean(museumInteriorCtrl?.isOpen?.() || tuaMissionCtrl?.isOpen?.() || sandboxLabCtrl?.isOpen?.() || ty100PavilionCtrl?.isOpen?.());
  }
  function syncHudMode(museumOpenOverride = null) {
    const museumOpen = museumOpenOverride !== null
      ? Boolean(museumOpenOverride)
      : isAnyInteriorOpen();
    const isWalk = cameraRig?.getMode?.() === CAMERA_MODES.WALK;
    cityStore.actions.syncHudMode({
      museumOpen,
      smartboard: smartboardMode,
      walk: isWalk
    });
  }

  const EXPLORED_KEY = 'fizik_explored_sims';
  const exploredStorage = createVersionedStorage(EXPLORED_KEY, {
    version: 1,
    fallback: () => [],
    migrate: (raw) => (Array.isArray(raw) ? raw.map(String) : [])
  });
  const exploredSims = new Set(exploredStorage.read());
  const tuaQuestsStorage = createVersionedStorage('fizik_tua_quests_v1', {
    version: 1,
    fallback: () => [],
    migrate: (raw) => (Array.isArray(raw) ? raw.map(String) : [])
  });
  const tuaCompletedQuests = new Set(tuaQuestsStorage.read());
  const ty100VisitedStorage = createVersionedStorage('fizik_ty100_visited_v1', {
    version: 1,
    fallback: () => [],
    migrate: (raw) => (Array.isArray(raw) ? raw.map(String) : [])
  });
  const ty100VisitedProjects = new Set(ty100VisitedStorage.read());
  const welcomeDismissedStorage = createVersionedStorage('fizik_city_welcome_v1', {
    version: 1,
    fallback: () => false,
    migrate: (raw) => Boolean(raw)
  });
  let welcomeDismissed = Boolean(welcomeDismissedStorage.read());
  let lastWindTel = null;
  let currentClockHour = lightingMode === 'night' ? 22.5 : (lightingMode === 'dusk' ? 18.5 : 12.5);
  let clockIsAuto = lightingPref === 'auto';
  let activeDockTab = 'city';
  let timePopoverOpen = false;
  const cinemaIntroSeenStorage = createVersionedStorage('fizik_city_cinema_intro_v1', {
    version: 1,
    fallback: () => false,
    migrate: (raw) => Boolean(raw)
  });
  let cinemaIntroSeen = Boolean(cinemaIntroSeenStorage.read());
  let boardRadialOpen = false;
  let boardSalonsOpen = false;
  let currentContextAction = 'kordon';

  const TOUR_STOPS = [
    { preset: 'genel', title: 'Ege XX Fizik Kampüsü', desc: 'Tüm sınıf kampüsleri, bilim müzesi, Deneyap Atölyesi, Türkiye Yüzyılı Teknoloji Merkezi ve uzay ajansına genel bakış.' },
    { preset: 'saat', title: '9. Sınıf · Saat Kulesi', desc: 'Hareket, kuvvet, enerji ve temel ölçüm simülasyonları.' },
    { preset: 'dalga', title: '10. Sınıf · Dalga Havuzu', desc: 'Yüzey dalgaları, optik ve temel elektrik deneyleri.' },
    { preset: 'gozlem', title: '11. Sınıf · Gözlemevi', desc: 'İki boyutta hareket, tork, denge ve elektromanyetizma.' },
    { preset: 'halka', title: '12. Sınıf · Parçacık Halkası', desc: 'Çembersel hareket, Kepler, harmonik salınım ve modern fizik.' },
    { preset: 'lab', title: 'Deneyap Atölyesi', desc: 'Sarkaç, Snell optik masası, eğik düzlem ve Hooke yay düzenekleri.' },
    { preset: 'muze', title: 'Bilim İnsanları Müzesi', desc: '50 bilim insanının portre galerisi, Foucault sarkacı ve ilham zinciri.' },
    { preset: 'tua', title: 'Türkiye Uzay Ajansı', desc: 'Görev Kontrol Merkezi, İMECE ve Türksat 6A yörüngeleri ve 11 uzay deneyi.' },
    { preset: 'ty100', title: 'Türkiye Yüzyılı Teknoloji Merkezi', desc: `Gözlemevi ile Halka arasındaki sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî teknoloji projesi.` }
  ];
  const TOUR_BY_PRESET = new Map(TOUR_STOPS.map((s) => [s.preset, s]));
  const TOUR_ROUTES = {
    all: { label: 'Tüm Kampüs', stops: TOUR_STOPS },
    space: {
      label: 'Uzay & Havacılık',
      stops: ['tua', 'gozlem', 'ty100', 'halka'].map((p) => TOUR_BY_PRESET.get(p)).filter(Boolean)
    },
    energy: {
      label: 'Enerji & Akışkanlar',
      stops: ['saat', 'dalga', 'ty100', 'lab'].map((p) => TOUR_BY_PRESET.get(p)).filter(Boolean)
    },
    history: {
      label: 'Bilim Tarihi',
      stops: [
        TOUR_BY_PRESET.get('muze'),
        { preset: 'meydan', title: 'Ay Yıldız Meydanı', desc: 'Kampüsün kalbi; bilim tarihi, sanat ve buluşma ekseni.' },
        TOUR_BY_PRESET.get('gozlem'),
        TOUR_BY_PRESET.get('halka')
      ].filter(Boolean)
    }
  };
  let activeTourRoute = 'all';
  function getActiveTourStops() {
    return TOUR_ROUTES[activeTourRoute]?.stops || TOUR_STOPS;
  }
  let tourActive = false;
  let tourPaused = false;
  let tourIndex = 0;
  let tourTimer = 0;
  let shortcutsOpen = false;
  const cityProgressCache = new Map();

  function getCombinedExploredSet() {
    const ext = typeof getVisitedSims === 'function' ? getVisitedSims() : null;
    if (!Array.isArray(ext) || !ext.length) return exploredSims;
    const merged = new Set(exploredSims);
    for (const code of ext) if (code) merged.add(String(code));
    return merged;
  }

  function markSimExplored(sim) {
    if (!sim?.code) return;
    exploredSims.add(String(sim.code));
    cityProgressCache.clear();
    exploredStorage.write([...exploredSims]);
    refreshCounts();
  }

  function getCityExploredCount(cityId, exploredSet = getCombinedExploredSet()) {
    const sims = getCitySims(cityId);
    let n = 0;
    for (const s of sims) {
      if (exploredSet.has(String(s.code))) n++;
    }
    return n;
  }

  function createAmbientOceanEngine() {
    return createCitySpatialAudio();
  }

  function syncAmbientPlayback() {
    const shouldPlay = ambientEnabled && openState && !isAnyInteriorOpen()
      && (typeof document === 'undefined' || !document.hidden);
    if (shouldPlay && !ambientEngine) ambientEngine = createAmbientOceanEngine();
    ambientEngine?.setEnabled?.(ambientEnabled);
    ambientEngine?.setPlaying?.(shouldPlay);
    const soundBtn = shellEl?.querySelector('#btnCitySound');
    if (soundBtn) {
      soundBtn.classList.toggle('active', ambientEnabled);
      soundBtn.setAttribute('aria-pressed', String(ambientEnabled));
      soundBtn.innerHTML = `<span class="ctp-dot"></span>${ambientEnabled ? 'Ortam Sesi: Açık' : 'Ortam Sesi'}`;
    }
  }

  function setAmbientEnabled(next, { announce = true } = {}) {
    ambientEnabled = Boolean(next);
    syncAmbientPlayback();
    if (ambientEnabled) ambientEngine?.playSelectChime?.();
    if (announce) hudShell?.announce?.(ambientEnabled ? 'Mekânsal şehir sesi açıldı.' : 'Şehir sesi kapatıldı.');
    return ambientEnabled;
  }

  function showGameToast(eyebrow, title, body = '') {
    if (!shellEl) return;
    const toast = shellEl.querySelector('#cityGameToast');
    if (!toast) return;
    const eyEl = toast.querySelector('.cgt-eyebrow');
    const tiEl = toast.querySelector('.cgt-title');
    const boEl = toast.querySelector('.cgt-body');
    if (eyEl) eyEl.textContent = eyebrow || '';
    if (tiEl) tiEl.textContent = title || '';
    if (boEl) {
      boEl.textContent = body || '';
      boEl.hidden = !body;
    }
    toast.classList.add('visible');
    toast.setAttribute('aria-hidden', 'false');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('visible');
      toast.setAttribute('aria-hidden', 'true');
    }, 4800);
  }

  function renderQuestsPanel() {
    if (!shellEl) return;
    const snap = questTracker.getSnapshot();
    const pass = snap.passport || { worlds: [], totalCollected: snap.collectedCards.length, totalPossible: 32 };
    const badgeEl = shellEl.querySelector('#cityQuestBtnBadge');
    if (badgeEl) badgeEl.textContent = `${snap.completedCount}/${snap.totalQuests}`;
    const rankEl = shellEl.querySelector('#cityQuestRank');
    if (rankEl) {
      const level=Math.min(50,1+Math.floor(snap.xp/60));
      const title=['Meraklı Öğrenci','Bilim Kaşifi','Fizik Araştırmacısı','Deney Uzmanı','Şehir Mühendisi','Bilim İnsanı','Fizik Ustası'][[5,10,20,30,40,50].filter(n=>level>=n).length];
      rankEl.textContent = title+' · Seviye '+level;
    }
    const xpEl = shellEl.querySelector('#cityQuestXp');
    if (xpEl) xpEl.textContent = `${snap.xp} XP · Pasaport ${pass.totalCollected}/${pass.totalPossible} Kart`;
    const passEl = shellEl.querySelector('#cityPassportGrid');
    syncStatusPill();
    if (passEl && pass.worlds?.length) {
      passEl.innerHTML = pass.worlds.map((w) => `
        <button type="button" class="cqp-pass-chip ${w.collected >= w.total ? 'is-complete' : ''}" data-passport-world="${w.id}">
          <span>${escapeHtml(w.label)}</span>
          <strong>${w.collected}/${w.total}</strong>
        </button>
      `).join('');
      passEl.querySelectorAll('[data-passport-world]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.passportWorld;
          setQuestsPanelOpen(false);
          if (id === 'tua') openTuaMissionCenter('overview');
          else if (id === 'museum') openMuseumInterior(null);
          else if (id === 'ty100') openTy100Pavilion(null);
          else if (id === 'sandbox') openSandboxLab('pendulum');
          else enterWalkMode('meydan');
        });
      });
    }
    const listEl = shellEl.querySelector('#cityQuestList');
    if (!listEl) return;
    listEl.innerHTML = snap.quests.map((q) => `
      <div class="cq-item ${q.done ? 'is-done' : ''}">
        <div class="cq-head">
          <strong>${q.done ? '✓ ' : ''}${escapeHtml(q.title)}</strong>
          <span class="cq-xp">${q.done ? 'Tamam' : `+${q.xp} XP`}</span>
        </div>
        <p class="cq-desc">${escapeHtml(q.desc)}</p>
        <div class="cq-meta">
          ${stations.some(s=>s.id===q.id)?`<button type="button" data-experiment="${q.id}" class="city-tour-btn">Deneye git</button>`:''}
          <span class="cq-tag">${escapeHtml(q.badge)}</span>
          <span class="cq-prog">${q.current}/${q.target}</span>
        </div>
      </div>
    `).join('');
  }

  function setPhysicsLayer(next, { announce = true } = {}) {
    physicsLayerEnabled = Boolean(next);
    cityStore.actions.setPhysicsLayer(physicsLayerEnabled);
    physicsLayerCtrl?.setEnabled?.(physicsLayerEnabled);
    const btn = shellEl?.querySelector('#btnCityPhysicsLayer');
    if (btn) {
      btn.classList.toggle('active', physicsLayerEnabled);
      btn.setAttribute('aria-pressed', String(physicsLayerEnabled));
    }
    const leg = shellEl?.querySelector('#cityPhysicsLegend');
    if (leg) leg.hidden = !physicsLayerEnabled;
    if (physicsLayerEnabled) {
      ambientEngine?.playSelectChime?.();
      questTracker.advanceQuest('vector_observer', 1, { absolute: true });
    }
    if (announce) {
      hudShell?.announce?.(physicsLayerEnabled ? 'Fizik Vektör Katmanı ve Monoray Hız Tuzağı açıldı.' : 'Fizik Katmanı kapatıldı.');
    }
    renderSingleFrameIfPaused();
    return physicsLayerEnabled;
  }

  function guideToNearestCard() {
    const collected = new Set(questTracker.getSnapshot().collectedCards);
    const remaining = WORLD_COLLECTIBLES.filter((c) => !collected.has(c.id));
    if (!remaining.length) {
      showGameToast('TÜM ŞEHİR KARTLARI TAMAMLANDI', '8/8 Bilim Kartı Toplandı!', 'İç mekân pasaport kartlarını da keşfedebilirsin.');
      return null;
    }
    const refPos = camera?.position || { x: 0, z: 0 };
    remaining.sort((a, b) => {
      const da = Math.hypot(a.pos[0] - refPos.x, a.pos[2] - refPos.z);
      const db = Math.hypot(b.pos[0] - refPos.x, b.pos[2] - refPos.z);
      return da - db;
    });
    const target = remaining[0];
    physicsLayerCtrl?.showWaypoint?.(target.pos, 12);
    setQuestsPanelOpen(false);
    ambientEngine?.playSelectChime?.();
    if (cameraRig?.getMode?.() === CAMERA_MODES.ORBIT) {
      flyCameraTo([target.pos[0] + 34, 34, target.pos[2] + 44], [target.pos[0], target.pos[1], target.pos[2]], 0.95, 28);
    }
    showGameToast('EN YAKIN BİLİM KARTI', target.title, 'Altın işaret sütununa tıkla veya yürüyüş modunda yaklaş.');
    return target;
  }

  function setPhotoMode(next) {
    photoMode = Boolean(next);
    if (photoMode) {
      setQuestsPanelOpen(false);
      setHoveredTarget(null);
    }
    shellEl?.classList.toggle('city-photo-mode', photoMode);
    const bar = shellEl?.querySelector('#cityPhotoBar');
    if (bar) bar.hidden = !photoMode;
    const btn = shellEl?.querySelector('#btnCityPhotoMode');
    if (btn) {
      btn.classList.toggle('active', photoMode);
      btn.setAttribute('aria-pressed', String(photoMode));
    }
    const fovSlider = shellEl?.querySelector('#cityPhotoFov');
    const fovOut = shellEl?.querySelector('#cityPhotoFovVal');
    if (photoMode && camera && fovSlider) {
      const f = Math.round(camera.fov || 24);
      fovSlider.value = String(Math.max(16, Math.min(64, f)));
      if (fovOut) fovOut.textContent = `${fovSlider.value}°`;
    }
  }

  function focusFieldStation(s) {
    const fieldOfView = Math.min(92, Math.max(45, 49 / (camera?.aspect || 1)));
    flyCameraTo([s.x + (s.x > 221 ? -11 : 11), 19, s.z + 32], [s.x, 8, s.z], 0.85, fieldOfView);
  }

  function setLessonMode(enabled, userAction=false) {
    lessonMode=enabled;
    if (!shellEl) return;
    shellEl.dataset.activity=enabled?'lesson':'explore';
    const selector=shellEl.querySelector('#cityLearningMode');
    if (selector) selector.value=shellEl.dataset.activity;
    field.setLesson(enabled);
    if(userAction && selector)cityModeStorage.write(selector.value);
    if(enabled) {
      setQuestsPanelOpen(false);
      if(userAction){
        stopCampusTour({announce:false});
        exitWalkMode();
        field.open();
        focusFieldStation(field.station());
      }
    } else if(userAction){
      field.close();
      selector.focus({preventScroll:true});
    }
  }

  function dismissCampusDrawer() {
    if (!activeCityId) return;
    activeCityId = null;
    renderDrawer();
    refreshCounts();
  }

  function setQuestsPanelOpen(next) {
    if(next && lessonMode)return;
    questsPanelOpen = Boolean(next);
    if (next) {
      dismissCampusDrawer();
      field?.close();
    }
    const panel = shellEl?.querySelector('#cityQuestsPanel');
    const btn = shellEl?.querySelector('#btnCityQuests');
    if (panel) {
      panel.hidden = !questsPanelOpen;
      if (questsPanelOpen) renderQuestsPanel();
    }
    if (btn) {
      btn.classList.toggle('active', questsPanelOpen);
      btn.setAttribute('aria-pressed', String(questsPanelOpen));
    }
  }

  function syncModeHud(mode = cameraRig?.getMode?.() || CAMERA_MODES.ORBIT) {
    if (!shellEl) return;
    const bar = shellEl.querySelector('#cityModeHud');
    const joyWrap = shellEl.querySelector('#cityTouchJoy');
    const labelEl = shellEl.querySelector('#cityModeHudTitle');
    const subEl = shellEl.querySelector('#cityModeHudSub');
    const povBtn = shellEl.querySelector('#btnCityTrainPov');
    const walkKitEl = shellEl.querySelector('#walkKit');
    if (walkKitEl) walkKitEl.hidden = mode !== CAMERA_MODES.WALK;
    const isSpecial = mode !== CAMERA_MODES.ORBIT;
    if (bar) bar.hidden = !isSpecial;
    if (joyWrap) {
      const showJoy = (mode === CAMERA_MODES.WALK || mode === CAMERA_MODES.DRONE) && Boolean(deviceProfile?.isTouch || smartboardMode);
      joyWrap.hidden = !showJoy;
    }
    const modeNames = {
      [CAMERA_MODES.ORBIT]: 'KUŞ BAKIŞI',
      [CAMERA_MODES.WALK]: 'YÜRÜYÜŞ MODU',
      [CAMERA_MODES.DRONE]: 'DRONE UÇUŞU',
      [CAMERA_MODES.TRAIN]: 'MONORAY YOLCULUĞU',
      [CAMERA_MODES.BOAT]: 'KÖRFEZ TEKNE TURU'
    };
    if (minimapModeEl) minimapModeEl.textContent = modeNames[mode] || 'KUŞ BAKIŞI';
    if (labelEl) labelEl.textContent = modeNames[mode] || 'YÜRÜYÜŞ';
    if (subEl) {
      if (mode === CAMERA_MODES.WALK) subEl.textContent = 'WASD ile yürü · Sürükle bak · Shift koş · E kapıdan gir';
      else if (mode === CAMERA_MODES.DRONE) subEl.textContent = 'WASD uç · E/Space yüksel · Q/Shift alçal · Gamepad destekli';
      else if (mode === CAMERA_MODES.TRAIN) subEl.textContent = 'Canlı monoray hattı · Sürüş açısını değiştirebilirsin';
      else if (mode === CAMERA_MODES.BOAT) subEl.textContent = 'Ege kıyı teknesi canlı takip kamerası';
    }
    if (povBtn) {
      povBtn.hidden = mode !== CAMERA_MODES.TRAIN;
      povBtn.textContent = cameraRig?.getTrainView?.() === 'pov' ? 'Takip Açısı' : 'Sürücü Kabini';
    }
    shellEl.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      const act = btn.dataset.camMode === mode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    syncHudMode();
  }

  function updateNearbyGatePrompt(dest) {
    const promptEl = shellEl?.querySelector('#cityNearPrompt');
    if (!promptEl) return;
    if (!dest) {
      promptEl.hidden = true;
      promptEl.dataset.destId = '';
      return;
    }
    promptEl.hidden = false;
    promptEl.dataset.destId = dest.id;
    const titleEl = promptEl.querySelector('.cnp-title');
    if (titleEl) titleEl.textContent = `${dest.name} · İncele / Giriş Yap`;
  }

  let localStop=null;
  function updateStreetPrompt() {
    if(cameraRig.getMode()!==CAMERA_MODES.WALK){
      if(localStop) updateNearbyGatePrompt(cameraRig.getNearbyDestination());
      localStop=null;
      return;
    }
    const {pos,vehicle}=cameraRig.getPlayer();
    if(vehicle){
      const nearPrompt = shellEl?.querySelector('#cityNearPrompt');
      if(localStop || (nearPrompt && !nearPrompt.hidden)) updateNearbyGatePrompt(null);
      localStop=null;
      return;
    }
    const nearby=stations.find(s=>Math.hypot(s.x-pos.x,s.z-pos.z)<17);
    const stop=nearby || ([[-59,-58],[59,-58],[-60,69],[60,69]].some(([x,z])=>Math.hypot(pos.x-x,pos.z-z)<12)?{id:'train',name:'Monoray durağı'}:null);
    const guide=nearby && Math.hypot(pos.x-nearby.x+6,pos.z-nearby.z-13.5)<4;
    if(stop?.id===localStop?.id && !!guide===!!localStop?.guide)return;
    localStop=guide ? {...stop,guide:true,name:'Rehber · '+stop.name} : stop;
    updateNearbyGatePrompt(localStop || cameraRig.getNearbyDestination());
  }
  function triggerNearbyGateAction() {
    if(localStop && cameraRig?.getMode()===CAMERA_MODES.WALK){
      if(localStop.id==='train')setFollowTarget('train');
      else {field.open();field.select(stations.findIndex(s=>s.id===localStop.id),false); if(localStop.guide)field.hint();}
      return true;
    }
    const near = cameraRig?.getNearbyDestination?.();
    if (!near) return false;
    ambientEngine?.playSelectChime?.();
    if (near.id === 'museum') { openMuseumInterior(null); return true; }
    if (near.id === 'tua') { openTuaMissionCenter('overview'); return true; }
    if (near.id === 'sandbox') { openSandboxLab('pendulum'); return true; }
    if (near.id === 'ty100') { openTy100Pavilion(null); return true; }
    focusDistrict(near.id);
    return true;
  }

  function enterWalkMode(destId = null) {
    exhibits?.cancel();
    stopCampusTour({ announce: false });
    if (cleanView) setCleanView(false, { announce: false });
    const targetId = destId || activeCityId || 'meydan';
    cameraRig?.setMode?.(CAMERA_MODES.WALK, { destinationId: targetId });
    ambientEngine?.playCameraWhoosh?.();
    syncModeHud(CAMERA_MODES.WALK);
    hudShell?.announce?.('Kampüs yürüyüş modu açıldı. WASD ile hareket edebilirsiniz.');
  }

  function exitWalkMode() {
    if (!cameraRig) return;
    cameraRig.setMode(CAMERA_MODES.ORBIT);
    syncModeHud(CAMERA_MODES.ORBIT);
    updateNearbyGatePrompt(null);
  }

  function setFollowTarget(targetName) {
    stopCampusTour({ announce: false });
    if (targetName === 'train' || targetName === 'monorail') {
      cameraRig?.setMode?.(CAMERA_MODES.TRAIN);
      syncModeHud(CAMERA_MODES.TRAIN);
      ambientEngine?.playCameraWhoosh?.();
    } else if (targetName === 'boat' || targetName === 'ferry') {
      cameraRig?.setMode?.(CAMERA_MODES.BOAT);
      syncModeHud(CAMERA_MODES.BOAT);
      ambientEngine?.playCameraWhoosh?.();
    } else if (targetName === 'drone') {
      cameraRig?.setMode?.(CAMERA_MODES.DRONE);
      syncModeHud(CAMERA_MODES.DRONE);
      ambientEngine?.playCameraWhoosh?.();
    } else {
      exitWalkMode();
    }
  }

  function syncCleanViewUi() {
    shellEl?.classList.toggle('city-clean-view', cleanView);
    const btn = shellEl?.querySelector('#btnCityCleanView');
    if (btn) {
      btn.classList.toggle('active', cleanView);
      btn.setAttribute('aria-pressed', String(cleanView));
    }
  }

  function setCleanView(next, { announce = true } = {}) {
    const want = Boolean(next);
    if (want === cleanView && shellEl?.classList.contains('city-clean-view') === want) return cleanView;
    cleanView = want;
    if (cleanView) {
      setHoveredTarget(null);
      globalSearchResultsEl?.classList.remove('open');
      globalSearchResultsEl?.setAttribute('aria-hidden', 'true');
    }
    syncCleanViewUi();
    if (announce) hudShell?.announce?.(cleanView ? 'Temiz görünüm açıldı. Geri dönmek için H tuşuna basın.' : 'Arayüz yeniden gösteriliyor.');
    return cleanView;
  }

  // Centre an experiment in the visible portion of the canvas. Keep raycasts
  // and labels on the same projection, including when the drawer closes.
  function frameExperiment(){
    if(!camera || !field || !viewportW || !viewportH)return;
    const show=field.visible && !cleanView && camera.position.x>170 &&
      camera.position.y<60 && cameraRig?.getMode()===CAMERA_MODES.ORBIT;
    if(!show){
      if(camera.view?.enabled)camera.clearViewOffset();
      return;
    }
    const mobile=viewportW<=820;
    const dx=mobile?0:Math.min(201,viewportW*.21);
    const dy=mobile?Math.round(viewportH*.19):0;
    const v=camera.view;
    if(!v?.enabled||v.offsetX!==dx||v.offsetY!==dy||v.fullWidth!==viewportW||v.fullHeight!==viewportH)
      camera.setViewOffset(viewportW,viewportH,dx,dy,viewportW,viewportH);
  }
  function renderCityFrame() {
    if (!renderer || !scene || !camera) return;
    if (postComposer && postComposer.isEnabled?.()) {
      postComposer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function syncPostComposerState() {
    if (!postComposer) return;
    const effQ = getEffectiveQuality();
    // Use direct calibrated Three.js ACES rendering in crisp daylight (zero bloom haze/double-tonemap);
    // engage selective HDR bloom in dusk & night where glowing windows, plaza & accents shine.
    const allowPost = lightingMode !== 'day' && effQ !== 'low' && perfGuard.dprTier < 2;
    postComposer.setEnabled(allowPost);
    postComposer.setLightingMode(lightingMode);
  }

  function captureCitySnapshot() {
    if (!webglReady || !renderer || !scene || !camera || !canvasEl || typeof document === 'undefined') return false;
    try {
      renderCityFrame();
      const w = canvasEl.width || viewportW || 1280;
      const h = canvasEl.height || viewportH || 720;
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return false;
      ctx.drawImage(canvasEl, 0, 0, w, h);
      const overlayCanvas = boardOverlayCtrl?.getCanvas?.();
      if (overlayCanvas && boardOverlayCtrl?.hasStrokes?.()) {
        ctx.drawImage(overlayCanvas, 0, 0, w, h);
      }
      if (photoMode && photoWatermark) {
        const padX = Math.round(w * 0.022);
        const padY = Math.round(h * 0.028);
        const boxW = Math.min(340, Math.round(w * 0.28));
        const boxH = 54;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(w - boxW - padX, h - boxH - padY, boxW, boxH);
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(w - boxW - padX, h - boxH - padY, 4, boxH);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        ctx.fillText('EGE XX · FİZİK ŞEHRİ', w - boxW - padX + 16, h - boxH - padY + 24);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 11.5px ui-monospace, monospace';
        const modeTag = lightingMode === 'night' ? 'GECE' : (lightingMode === 'dusk' ? 'GÜNBATIMI' : 'GÜNDÜZ');
        ctx.fillText(`Fizik Laboratuvarı · ${modeTag}`, w - boxW - padX + 16, h - boxH - padY + 42);
        ctx.restore();
      }
      if (photoMode && shellEl) {
        const fl = shellEl.querySelector('#cityPhotoFlash');
        if (fl) {
          fl.classList.remove('active');
          void fl.offsetWidth;
          fl.classList.add('active');
        }
        ambientEngine?.playSelectChime?.();
      }
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
      const filename = `ege-fizik-kampusu-${stamp}.png`;
      const trigger = (href, revoke = false) => {
        const a = document.createElement('a');
        a.href = href;
        a.download = filename;
        a.click();
        if (revoke) setTimeout(() => URL.revokeObjectURL(href), 1500);
      };
      if (typeof out.toBlob === 'function') {
        out.toBlob((blob) => {
          if (blob) trigger(URL.createObjectURL(blob), true);
        }, 'image/png');
      } else {
        trigger(out.toDataURL('image/png'));
      }
      hudShell?.announce?.('Kampüs görüntüsü PNG olarak indirildi.');
      return true;
    } catch (err) {
      console.warn('Kampüs görüntüsü alınamadı:', err);
      return false;
    }
  }

  function renderSingleFrameIfPaused() {
    if (!isDrawingPaused || !openState || !webglReady || !renderer || !scene || !camera) return;
    if (egeCampus) {
      egeCampus.applyMood(1.0);
      egeCampus.updateFlagFacing(camera);
    }
    renderCityFrame();
    if (egeCampus && shellEl?.querySelector('.city-fallback[data-city-status="loading"]')) setCampusStatus(null);
    updateProjectedPins();
    renderMinimap();
  }

  function resumeLoopIfAllowed() {
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (openState && webglReady && !animId && !isDrawingPaused && !hidden && !isAnyInteriorOpen()) {
      clock?.getDelta();
      animate();
    }
  }

  // DOM refs
  let mountedMode = null;
  let shellEl = null;
  let canvasEl = null;
  let labelsLayerEl = null;
  let drawerEl = null;

  let minimapCanvasEl = null;
  let minimapCtx = null;
  let minimapBgCanvas = null;
  let minimapBgKey = '';
  let minimapModeEl = null;
  const pinCache = new Map();
  let pinProjVec = null;
  let globalSearchInputEl = null;
  let globalSearchResultsEl = null;
  let hoverTipEl = null;
  let hoverTipEyebrowEl = null;
  let hoverTipTitleEl = null;
  const pinEls = new Map();

  function getEffectiveQuality() {
    if (qualityLevel && QUALITY_META[qualityLevel]) return qualityLevel;
    if(typeof navigator!=='undefined' && (navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2)) return 'low';
    return (deviceProfile?.isPhone || deviceProfile?.isTablet || (deviceProfile?.shadowMapSize || 2048) <= 1024)
      ? 'medium'
      : 'high';
  }

  function syncQualityBtn() {
    const btn = shellEl?.querySelector('#btnCityQuality');
    if (!btn) return;
    const level = getEffectiveQuality();
    const meta = QUALITY_META[level];
    btn.innerHTML = `<span class="ctp-dot"></span>Kalite: ${meta.label}`;
    btn.classList.toggle('active', level === 'high');
    btn.setAttribute('aria-pressed', String(level === 'high'));
    btn.dataset.quality = level;
    btn.title = `Grafik kalitesi: ${meta.label} (Düşük / Orta / Yüksek arasında değiştir)`;
  }

  function setQualityLevel(nextLevel, { persist = true } = {}) {
    const level = QUALITY_META[nextLevel] ? nextLevel : getEffectiveQuality();
    const meta = QUALITY_META[level];
    qualityLevel = level;
    if (persist) qualityStorage.write(level);
    perfGuard.dprTier = 0;
    perfGuard.frames = 0;
    perfGuard.accumDt = 0;
    perfGuard.goodStreak = 0;
    if (renderer) {
      const targetDpr = Math.min(window.devicePixelRatio || 1, meta.maxDpr);
      renderer.setPixelRatio(targetDpr);
      if (renderer.shadowMap) renderer.shadowMap.enabled = meta.shadowsEnabled;
    }
    egeCampus?.setQuality?.(level);
    livingWorld?.setQuality?.(level);
    syncPostComposerState();
    if (webglReady) handleResize();
    renderSingleFrameIfPaused();
    cityStore.actions.setFxTier(level === 'high' ? 'full' : 'lite');
    syncQualityBtn();
    hudShell?.announce?.(`Grafik kalitesi ${meta.label} olarak ayarlandı.`);
    return level;
  }

  let egeCampus = null;
  let boardOverlayCtrl = null;
  let smartboardMode = false;
  let deviceProfile = null;
  let museumInteriorCtrl = null;
  let tuaMissionCtrl = null;
  let sandboxLabCtrl = null;
  let ty100PavilionCtrl = null;

  function closeOtherInteriors(keep = '') {
    stopCampusTour({ announce: false });
    setShortcutsOpen(false);
    if (keep !== 'museum') {
      museumOpenSeq += 1;
      if (museumInteriorCtrl) {
        if (museumInteriorCtrl.isOpen?.()) museumInteriorCtrl.close(false);
        museumInteriorCtrl.dispose?.();
        museumInteriorCtrl = null;
      }
    }
    if (keep !== 'tua') {
      tuaOpenSeq += 1;
      if (tuaMissionCtrl) {
        if (tuaMissionCtrl.isOpen?.()) tuaMissionCtrl.close(false);
        tuaMissionCtrl.dispose?.();
        tuaMissionCtrl = null;
      }
    }
    if (keep !== 'sandbox') {
      sandboxOpenSeq += 1;
      if (sandboxLabCtrl) {
        if (sandboxLabCtrl.isOpen?.()) sandboxLabCtrl.close(false);
        sandboxLabCtrl.dispose?.();
        sandboxLabCtrl = null;
      }
    }
    if (keep !== 'ty100') {
      ty100OpenSeq += 1;
      if (ty100PavilionCtrl) {
        if (ty100PavilionCtrl.isOpen?.()) ty100PavilionCtrl.close(false);
        ty100PavilionCtrl.dispose?.();
        ty100PavilionCtrl = null;
      }
    }
  }

  let returnToSchool = false;
  let interiorLoadOverlayEl = null;

  function showInteriorStatus(message, { error = false } = {}) {
    if (!shellEl) return;
    if (!interiorLoadOverlayEl || !shellEl.contains(interiorLoadOverlayEl)) {
      interiorLoadOverlayEl = document.createElement('div');
      interiorLoadOverlayEl.id = 'cityInteriorLoader';
      interiorLoadOverlayEl.style.cssText = 'position:fixed;inset:0;z-index:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(13,20,26,0.94);color:#f1f5f9;font:600 15px system-ui,sans-serif;text-align:center;padding:24px;';
      shellEl.appendChild(interiorLoadOverlayEl);
    }
    interiorLoadOverlayEl.hidden = false;
    interiorLoadOverlayEl.replaceChildren();
    const msg = document.createElement('div');
    msg.textContent = message;
    interiorLoadOverlayEl.appendChild(msg);
    if (error) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = returnToSchool ? '‹ Kampüse dön' : '‹ Geri dön';
      btn.style.cssText = 'padding:10px 18px;border-radius:10px;border:1px solid rgba(255,235,190,0.4);background:#175950;color:#fff;font:600 14px system-ui;cursor:pointer;';
      btn.onclick = () => {
        const goSchool = returnToSchool;
        close();
        if (goSchool) onOpenCampus?.();
        else onBackToClassic?.();
      };
      interiorLoadOverlayEl.appendChild(btn);
    }
  }

  function hideInteriorStatus() {
    if (interiorLoadOverlayEl) interiorLoadOverlayEl.hidden = true;
  }

  function recoverInteriorLoadError(label, err) {
    console.error(`${label} yüklenemedi:`, err);
    syncHudMode(false);
    const goSchool = returnToSchool;
    if (rootEl?.classList.contains('interior-only')) {
      showInteriorStatus(`${label} yüklenemedi. Lütfen tekrar deneyin.`, { error: true });
      return;
    }
    close();
    if (goSchool) onOpenCampus?.();
  }

  function openCampusInterior(kind, subTarget = null) {
    const halls = {
      museum: () => openMuseum(subTarget || null),
      tua: () => openTua(subTarget || 'overview'),
      ty100: () => openTy100(subTarget || null),
      sandbox: () => openSandbox3D(subTarget || 'pendulum')
    };
    if (!Object.hasOwn(halls, kind)) return onOpenCampus?.();
    returnToSchool = true;
    halls[kind]();
  }

  function releaseInteriorOnExit(kind) {
    queueMicrotask(() => {
      if (kind === 'museum' && museumInteriorCtrl && !museumInteriorCtrl.isOpen?.()) {
        museumInteriorCtrl.dispose?.();
        museumInteriorCtrl = null;
      } else if (kind === 'tua' && tuaMissionCtrl && !tuaMissionCtrl.isOpen?.()) {
        tuaMissionCtrl.dispose?.();
        tuaMissionCtrl = null;
      } else if (kind === 'sandbox' && sandboxLabCtrl && !sandboxLabCtrl.isOpen?.()) {
        sandboxLabCtrl.dispose?.();
        sandboxLabCtrl = null;
      } else if (kind === 'ty100' && ty100PavilionCtrl && !ty100PavilionCtrl.isOpen?.()) {
        ty100PavilionCtrl.dispose?.();
        ty100PavilionCtrl = null;
      }
      const anyOpen = Boolean(
        museumInteriorCtrl?.isOpen?.() ||
        tuaMissionCtrl?.isOpen?.() ||
        sandboxLabCtrl?.isOpen?.() ||
        ty100PavilionCtrl?.isOpen?.()
      );
      if (!anyOpen && openState) {
        if (returnToSchool) {
          returnToSchool = false;
          onOpenCampus?.();
        } else {
          onBackToClassic?.();
        }
      }
    });
  }

  async function openMuseumInterior(scientistId = null) {
    if (!shellEl) return;
    closeOtherInteriors('museum');
    const seq = ++museumOpenSeq;
    preloadScientistPortraits();
    showInteriorStatus('Bilim İnsanları Müzesi hazırlanıyor…');
    try {
      if (!getThree()) {
        await ensureThree();
        if (seq !== museumOpenSeq || !shellEl || !openState) return;
      }
      if (!museumInteriorCtrl) {
        const { createMuseumInterior3D } = await preloadMuseumInteriorModule();
        if (seq !== museumOpenSeq || !shellEl || !openState) return;
        if (!museumInteriorCtrl) {
          museumInteriorCtrl = createMuseumInterior3D({
            hostEl: shellEl,
            getSims,
            onOpenTua: (stationId) => openTuaMissionCenter(stationId || 'orbit'),
            onSelectSim: (sim) => {
              markSimExplored(sim);
              close();
              onSelectSim?.(sim);
            },
            onExit: () => {
              syncHudMode(false);
              questTracker.syncInteriorPassportProgress();
              renderQuestsPanel();
              const stayClosed = returnToSchool || Boolean(rootEl?.classList.contains('interior-only'));
              releaseInteriorOnExit('museum');
              if (!stayClosed) {
                resumeLoopIfAllowed();
                syncAmbientPlayback();
              }
            }
          });
        }
      }
      if (seq !== museumOpenSeq || !openState) return;
      hideInteriorStatus();
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      museumInteriorCtrl.open(scientistId);
      hudShell?.announce('Bilim İnsanları Müzesi açıldı.');
    } catch (err) {
      if (seq !== museumOpenSeq) return;
      recoverInteriorLoadError('3B Bilim Müzesi', err);
    }
  }

  async function openTuaMissionCenter(stationId = 'overview') {
    if (!shellEl) return;
    closeOtherInteriors('tua');
    const seq = ++tuaOpenSeq;
    showInteriorStatus('Türkiye Uzay Ajansı Görev Merkezi hazırlanıyor…');
    try {
      if (!getThree()) {
        await ensureThree();
        if (seq !== tuaOpenSeq || !shellEl || !openState) return;
      }
      if (!tuaMissionCtrl) {
        const { createTuaMissionCenter3D } = await preloadTuaMissionModule();
        if (seq !== tuaOpenSeq || !shellEl || !openState) return;
        if (!tuaMissionCtrl) {
          tuaMissionCtrl = createTuaMissionCenter3D({
            hostEl: shellEl,
            getSims,
            getCurriculumLabel,
            getCompletedQuests: () => [...tuaCompletedQuests],
            onCompleteQuest: (_id, allIds) => {
              tuaCompletedQuests.clear();
              for (const qid of allIds || []) tuaCompletedQuests.add(String(qid));
              tuaQuestsStorage.write([...tuaCompletedQuests]);
            },
            onSelectSim: (sim) => {
              markSimExplored(sim);
              close();
              onSelectSim?.(sim);
            },
            onExit: () => {
              syncHudMode(false);
              questTracker.syncInteriorPassportProgress();
              renderQuestsPanel();
              const stayClosed = returnToSchool || Boolean(rootEl?.classList.contains('interior-only'));
              releaseInteriorOnExit('tua');
              if (!stayClosed) {
                resumeLoopIfAllowed();
                syncAmbientPlayback();
              }
            }
          });
        }
      }
      if (seq !== tuaOpenSeq || !openState) return;
      hideInteriorStatus();
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      tuaMissionCtrl.open(stationId);
      hudShell?.announce('Türkiye Uzay Ajansı Görev Kontrol Merkezi açıldı.');
    } catch (err) {
      if (seq !== tuaOpenSeq) return;
      recoverInteriorLoadError('TUA Görev Kontrol Merkezi', err);
    }
  }

  async function openSandboxLab(stationId = 'pendulum') {
    if (!shellEl) return;
    closeOtherInteriors('sandbox');
    const seq = ++sandboxOpenSeq;
    showInteriorStatus('Deneyap Fizik Atölyesi hazırlanıyor…');
    try {
      if (!getThree()) {
        await ensureThree();
        if (seq !== sandboxOpenSeq || !shellEl || !openState) return;
      }
      if (!sandboxLabCtrl) {
        const { createSandboxLab3D } = await preloadSandboxLabModule();
        if (seq !== sandboxOpenSeq || !shellEl || !openState) return;
        if (!sandboxLabCtrl) {
          sandboxLabCtrl = createSandboxLab3D({
            hostEl: shellEl,
            getSims,
            getCurriculumLabel,
            onOpenSandbox2D: () => {
              close();
              onOpenSandbox?.();
            },
            onSelectSim: (sim) => {
              markSimExplored(sim);
              close();
              onSelectSim?.(sim);
            },
            onExit: () => {
              syncHudMode(false);
              questTracker.syncInteriorPassportProgress();
              renderQuestsPanel();
              const stayClosed = returnToSchool || Boolean(rootEl?.classList.contains('interior-only'));
              releaseInteriorOnExit('sandbox');
              if (!stayClosed) {
                resumeLoopIfAllowed();
                syncAmbientPlayback();
              }
            }
          });
        }
      }
      if (seq !== sandboxOpenSeq || !openState) return;
      hideInteriorStatus();
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      sandboxLabCtrl.open(stationId);
      hudShell?.announce('Deneyap Fizik Atölyesi açıldı.');
    } catch (err) {
      if (seq !== sandboxOpenSeq) return;
      recoverInteriorLoadError('Deneyap Atölyesi 3B', err);
    }
  }

  async function openTy100Pavilion(projectId = null) {
    if (!shellEl) return;
    closeOtherInteriors('ty100');
    const seq = ++ty100OpenSeq;
    showInteriorStatus('Türkiye Yüzyılı Teknoloji Merkezi hazırlanıyor…');
    try {
      if (!getThree()) {
        await ensureThree();
        if (seq !== ty100OpenSeq || !shellEl || !openState) return;
      }
      if (!ty100PavilionCtrl) {
        const { createTy100Pavilion3D } = await preloadTy100PavilionModule();
        if (seq !== ty100OpenSeq || !shellEl || !openState) return;
        if (!ty100PavilionCtrl) {
          ty100PavilionCtrl = createTy100Pavilion3D({
            hostEl: shellEl,
            getSims,
            getCurriculumLabel,
            getVisitedProjects: () => [...ty100VisitedProjects],
            onVisitProject: (_id, allIds) => {
              ty100VisitedProjects.clear();
              for (const pid of allIds || []) ty100VisitedProjects.add(String(pid));
              ty100VisitedStorage.write([...ty100VisitedProjects]);
              refreshCounts();
              if (activeCityId === 'ty100') renderDrawer();
            },
            onOpenTua: (stationId) => openTuaMissionCenter(stationId || 'missions'),
            onSelectSim: (sim) => {
              markSimExplored(sim);
              close();
              onSelectSim?.(sim);
            },
            onExit: () => {
              syncHudMode(false);
              questTracker.syncInteriorPassportProgress();
              renderQuestsPanel();
              const stayClosed = returnToSchool || Boolean(rootEl?.classList.contains('interior-only'));
              releaseInteriorOnExit('ty100');
              if (!stayClosed) {
                resumeLoopIfAllowed();
                syncAmbientPlayback();
              }
            }
          });
        }
      }
      if (seq !== ty100OpenSeq || !openState) return;
      hideInteriorStatus();
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      ty100PavilionCtrl.open(projectId);
      hudShell?.announce('Türkiye Yüzyılı Teknoloji Merkezi açıldı.');
    } catch (err) {
      if (seq !== ty100OpenSeq) return;
      recoverInteriorLoadError('Türkiye Yüzyılı Teknoloji Merkezi', err);
    }
  }

  // Three.js refs
  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let raycaster = null;
  let clock = null;
  let resizeObs = null;
  let viewportW = 0;
  let viewportH = 0;
  let sceneGeneration = 0;

  const camTween = {
    active: false,
    startPos: null,
    endPos: null,
    startTarget: null,
    endTarget: null,
    startFov: EGE_PRESETS.genel.fov || 21,
    endFov: EGE_PRESETS.genel.fov || 21,
    t: 0,
    dur: 0.82
  };

  let ptrDownX = 0;
  let ptrDownY = 0;
  let ptrMoved = false;
  let lastHoverPickAt = 0;

  function onDocumentClick(ev) {
    if (!shellEl?.querySelector('#cityGlobalSearchWrap')?.contains(ev.target)) {
      globalSearchResultsEl?.classList.remove('open');
      globalSearchResultsEl?.setAttribute('aria-hidden', 'true');
    }
    const rail = shellEl?.querySelector('#cityLiveTools');
    const toggleBtn = shellEl?.querySelector('#btnCityMobileTools');
    if (rail?.classList.contains('mobile-open')
      && !rail.contains(ev.target)
      && !toggleBtn?.contains(ev.target)) {
      rail.classList.remove('mobile-open');
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.classList.remove('active');
      }
    }
    const clockWrap = shellEl?.querySelector('#cityClockWrap');
    if (timePopoverOpen && clockWrap && !clockWrap.contains(ev.target)) {
      setTimePopoverOpen(false);
    }
  }

  function onWindowResize() {
    handleResize();
  }

  function onPageHide(event) {
    if (!event.persisted) dispose();
  }

  // --------------------------------------------------------------------------
  // DATA HELPERS (4 GRADE-LEVEL CITIES)
  // --------------------------------------------------------------------------

  let cachedSimsRef = null;
  let cachedSimsByCode = new Map();
  function getSimByCodeMap() {
    const all = typeof getSims === 'function' ? getSims() : [];
    if (all !== cachedSimsRef) {
      cachedSimsRef = all;
      cachedSimsByCode = new Map(all.map((sim) => [sim.code, sim]));
    }
    return cachedSimsByCode;
  }

  function getCitySims(cityId) {
    const city = CITY_DESTINATIONS_BY_ID.get(cityId);
    if (!city) return [];
    const all = typeof getSims === 'function' ? getSims() : [];
    if (city.simCodes) {
      const byCode = getSimByCodeMap();
      return city.simCodes.map((code) => byCode.get(code)).filter(Boolean);
    }
    return all.filter((sim) => Number(sim.grade) === city.grade);
  }

  function getCityUnits(cityId) {
    const sims = getCitySims(cityId);
    const map = new Map();
    for (const s of sims) {
      const t = s.theme || 'Genel';
      map.set(t, (map.get(t) || 0) + 1);
    }
    return [...map.entries()];
  }

  function getFilteredDrawerSims(cityId) {
    const base = getCitySims(cityId);
    const byUnit = activeUnitFilter === 'all' ? base : base.filter((s) => s.theme === activeUnitFilter);
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    if (!q) return byUnit;
    return byUnit.filter((sim) => {
      const hay = `${sim.code} ${sim.title} ${sim.theme} ${sim.skill || ''} ${sim.outcome || ''}`.toLocaleLowerCase('tr');
      return hay.includes(q);
    });
  }

  // --------------------------------------------------------------------------
  // DOM MOUNT
  // --------------------------------------------------------------------------

  function ensureMounted({ interiorOnly = false } = {}) {
    if (!rootEl) return;
    if (mountedMode === 'full' && shellEl && rootEl.contains(shellEl)) return;
    if (interiorOnly) {
      if (mountedMode === 'interior' && shellEl && rootEl.contains(shellEl)) return;
      rootEl.innerHTML = `<div id="cityWebglShell" class="city-shell" data-city-light="${lightingMode}"></div>`;
      shellEl = rootEl.querySelector('#cityWebglShell');
      mountedMode = 'interior';
      mounted = true;
      return;
    }
    const preservedOverlays = (mountedMode === 'interior' && shellEl)
      ? Array.from(shellEl.children).filter((el) => el.matches?.('.museum3d-overlay, .tua3d-overlay, .lab3d-overlay, .ty3d-overlay, #cityInteriorLoadOverlay'))
      : [];

    rootEl.innerHTML = `
      <div id="cityWebglShell" class="city-shell" data-city-light="${lightingMode}">
        <canvas class="city-canvas" tabindex="0" aria-label="Fizik Şehri görünümü"></canvas>
        <img class="city-loading-preview" data-src="assets/models/ege-campus-preview.webp?v=${CAMPUS_ASSET_REVISION}" alt="" hidden>
        <div class="city-labels-layer" aria-hidden="false"></div>

        <header class="city-topbar city-topbar-lg3">
          <div class="city-navigation city-lg-top-cluster">
            <div class="city-global-search lg-surface lg-pill" id="cityGlobalSearchWrap">
              <button type="button" id="btnCitySearchOrb" class="city-lg-search-orb" aria-label="Deney ara" title="Deney ara (/)">
                <svg class="city-gs-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.8"/>
                  <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
              </button>
              <input type="search" id="cityGlobalSearchInput" placeholder="193 deneyde ara…" aria-label="Tüm şehirde deney ara" autocomplete="off" />
              <kbd aria-hidden="true">/</kbd>
              <div id="cityGlobalSearchResults" class="city-global-results lg-surface" role="listbox" aria-hidden="true"></div>
            </div>

            <div class="city-lg-top-pill lg-surface lg-pill">
              <div class="city-grade-bar" role="group" aria-label="Sınıf ve özel kampüsler">
                <details class="city-campus-menu" id="cityCampusMenu">
                  <summary class="city-chip city-campus-summary" title="Kampüsler"><svg class="nav-glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9 12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18"/></svg><span>Kampüsler</span></summary>
                  <div class="city-campus-panel lg-surface" role="group" aria-label="Sınıflar ve kampüsler">
                    <div class="city-grade-options">
                      <button type="button" class="city-chip active" data-city-jump="overview" aria-pressed="true">Şehir</button>
                      <button type="button" class="city-chip" data-city-jump="grade9" aria-pressed="false">9. Sınıf</button>
                      <button type="button" class="city-chip" data-city-jump="grade10" aria-pressed="false">10. Sınıf</button>
                      <button type="button" class="city-chip" data-city-jump="grade11" aria-pressed="false">11. Sınıf</button>
                      <button type="button" class="city-chip" data-city-jump="grade12" aria-pressed="false">12. Sınıf</button>
                    </div>
                    <button type="button" class="city-campus-item" data-city-jump="museum" aria-pressed="false">${getCampusIconEmblem('museum', '#D97706', 'sm')}<span class="city-campus-item-label">Bilim Müzesi</span><span class="city-campus-item-count" data-campus-count="museum"></span></button>
                    <button type="button" class="city-campus-item" data-city-jump="sandbox" aria-pressed="false">${getCampusIconEmblem('sandbox', '#10B981', 'sm')}<span class="city-campus-item-label">Deneyap Atölyesi</span><span class="city-campus-item-count" data-campus-count="sandbox"></span></button>
                    <button type="button" class="city-campus-item" data-city-jump="tua" aria-pressed="false">${getCampusIconEmblem('observatory', '#0EA5E9', 'sm')}<span class="city-campus-item-label">Türkiye Uzay Ajansı</span><span class="city-campus-item-count" data-campus-count="tua"></span></button>
                    <button type="button" class="city-campus-item" data-city-jump="ty100" aria-pressed="false">${getCampusIconEmblem('structures', '#DC2626', 'sm')}<span class="city-campus-item-label">Türkiye Yüzyılı Teknoloji Merkezi</span><span class="city-campus-item-count" data-campus-count="ty100"></span></button>
                    <button type="button" class="city-campus-item" data-city-jump="preset:meydan" aria-pressed="false">${getCampusIconEmblem('brand', '#0F6B63', 'sm')}<span class="city-campus-item-label">Açı · Merkez Meydan</span></button>
                    <button type="button" class="city-campus-item" data-city-jump="preset:tren" aria-pressed="false">${getCampusIconEmblem('transport', '#C8782D', 'sm')}<span class="city-campus-item-label">Açı · Monoray Tren</span></button>
                    <button type="button" class="city-campus-item" data-city-jump="preset:ters" aria-pressed="false">${getCampusIconEmblem('optics', '#0284C7', 'sm')}<span class="city-campus-item-label">Açı · Ters Panorama</span></button>
                    <button type="button" class="city-campus-item" data-city-jump="preset:kus" aria-pressed="false">${getCampusIconEmblem('aero', '#0891B2', 'sm')}<span class="city-campus-item-label">Açı · Kuşbakışı</span></button>
                  </div>
                </details>
              </div>
              <div class="city-actions">
                <button type="button" id="fieldButton" class="city-icon-btn city-lg-accent-btn" aria-controls="fieldLab"><svg class="nav-glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6m-5 0v7L4 19a1.3 1.3 0 0 0 1.2 2h13.6A1.3 1.3 0 0 0 20 19l-6-9V3M8 14h8"/></svg><span id="fieldButtonLabel">Kordon</span></button>
                <button type="button" id="quayTools" class="city-icon-btn" aria-expanded="false" aria-controls="quayMenu" title="Gezi"><svg class="nav-glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/></svg><span id="quayToolsLabel">Gezi</span></button>
              </div>
            </div>

            <button type="button" id="btnCityBackClassic" class="city-back-pill lg-surface lg-pill lg-interactive" title="Deney Listesine Dön" aria-label="Ana Sayfa">Ana Sayfa</button>
          </div>
        </header>

        <nav id="quayMenu" class="lg-surface" aria-label="Gezi araçları" hidden>
          <div class="city-quay-label">Çalışma Biçimi</div>
          <div class="city-quay-mode-row">
            <select id="cityLearningMode" aria-label="Şehir kullanım biçimi"><option value="explore">Serbest keşif</option><option value="lesson">Ders modu</option></select>
          </div>
          <button type="button" id="citySwitchCampus">Lise Kampüsü · Alternatif şehir</button>
          <button type="button" id="map">Harita</button><button type="button" id="route">Rota çiz</button>
          <button type="button" id="drive">Sürüşe başla</button><button type="button" id="overlook">Kuşbakışı</button>
          <button type="button" id="btnCityQuests" class="city-icon-btn" aria-controls="cityQuestsPanel">Görevler <span id="cityQuestBtnBadge"></span></button>
          <button type="button" id="btnCityDiscovery" class="city-icon-btn" title="7 Modlu Keşif Laboratuvarını Aç">Keşif</button>
          <div class="city-quay-label">Kamera Modu</div>
          <div class="city-quay-group" role="group" aria-label="Kamera modu">
            <button type="button" class="city-quay-chip active" data-cam-mode="orbit" aria-pressed="true">Orbit</button>
            <button type="button" class="city-quay-chip" data-cam-mode="walk" aria-pressed="false">Yürüyüş</button>
            <button type="button" class="city-quay-chip" data-cam-mode="train" aria-pressed="false">Monoray</button>
            <button type="button" class="city-quay-chip" data-cam-mode="drone" aria-pressed="false">Drone</button>
          </div>
          <div class="city-quay-label">Hava Durumu</div>
          <div class="city-quay-group" role="group" aria-label="Hava durumu">
            <button type="button" class="city-quay-chip active" data-weather-mode="clear" aria-pressed="true">Açık</button>
            <button type="button" class="city-quay-chip" data-weather-mode="wind" aria-pressed="false">Rüzgâr</button>
            <button type="button" class="city-quay-chip" data-weather-mode="rain" aria-pressed="false">Yağmur</button>
            <button type="button" class="city-quay-chip" data-weather-mode="fog" aria-pressed="false">Sis</button>
          </div>
          <div class="city-quay-sun">
            <label for="citySunHourSlider"><span>Güneş Saati</span><strong id="citySunHourVal">Oto</strong></label>
            <div class="city-quay-sun-row">
              <input type="range" id="citySunHourSlider" min="0" max="23.75" step="0.25" value="12.5" aria-label="Canlı güneş saati" />
              <button type="button" id="btnCitySunHourReset" class="city-quay-mini" title="Otomatik güneş açısına dön">Oto</button>
            </div>
          </div>
          <div class="city-light-bar" role="group" aria-label="Işık modu">
            <button type="button" class="city-icon-btn active" data-city-light-btn="day" aria-pressed="true">Gündüz</button>
            <button type="button" class="city-icon-btn" data-city-light-btn="dusk" aria-pressed="false">Günbatımı</button>
            <button type="button" class="city-icon-btn" data-city-light-btn="night" aria-pressed="false">Gece</button>
            <button type="button" class="city-icon-btn" data-city-light-btn="auto" aria-pressed="false" title="Yerel saate göre ışık seç">Oto</button>
          </div>
          <div class="city-quay-label">Tematik Rotalar</div>
          <div class="city-quay-group city-quay-routes" role="group" aria-label="Tematik tur rotaları">
            <button type="button" class="city-quay-chip" data-tour-route="space">Uzay</button>
            <button type="button" class="city-quay-chip" data-tour-route="energy">Enerji</button>
            <button type="button" class="city-quay-chip" data-tour-route="history">Tarih</button>
          </div>
          <button type="button" id="btnCityBoardModeQuay" class="city-icon-btn" aria-pressed="false" title="4m sınıf okunurluğu ve sol dokunmatik ray">Tahta Modu</button>
          <button type="button" id="btnCityFullscreen" class="city-icon-btn" aria-pressed="false" title="Tam ekran aç/kapat (F)">Tam Ekran</button>
        </nav>
        <!-- KAMPÜS ARAÇLARI (Liquid Glass Popover — dock içindeki Araçlar küresi ile açılır) -->
        <div id="cityLiveTools" class="city-live-tools lg-surface" role="toolbar" aria-label="Kampüs Araçları">
          <button type="button" id="cityStatusPill" class="city-status-pill" aria-controls="cityQuestsPanel" title="Canlı şehir telemetrisi ve Ege Bilim Pasaportu">
            <span class="csp-dot" aria-hidden="true"></span>
            <span id="cityStatusWeather">7,2 m/s · 2,4 MW</span>
            <span class="csp-sep" aria-hidden="true">·</span>
            <span id="cityStatusPassport">0/32 Kart · 0 XP</span>
          </button>
          <button type="button" id="btnCityPhysicsLayer" class="city-tool-pill" aria-pressed="false" title="Fizik Vektör Katmanı ve Monoray Hız Tuzağı (L)">
            <span class="ctp-dot"></span>Vektörler (L)
          </button>
          <button type="button" id="btnCitySound" class="city-tool-pill" aria-pressed="false" title="Mekânsal şehir seslerini aç/kapat">
            <span class="ctp-dot"></span>Ortam Sesi
          </button>
          <button type="button" id="btnCityPhotoMode" class="city-tool-pill" aria-pressed="false" title="Fotoğraf ve kartpostal stüdyosu (P)">
            <span class="ctp-dot"></span>Fotoğraf (P)
          </button>
          <button type="button" id="btnCityQuality" class="city-tool-pill active" aria-pressed="true" title="Grafik kalitesini Düşük / Orta / Yüksek arasında değiştir (Q)">
            <span class="ctp-dot"></span>Kalite: Yüksek
          </button>
          <button type="button" id="btnCityBoardMode" class="city-tool-pill" aria-pressed="false" title="Akıllı Tahta Büyük Punto ve Sunum Modu">
            <span class="ctp-dot"></span>Tahta Modu
          </button>
          <button type="button" id="btnCityDrawOverlay" class="city-tool-pill" aria-pressed="false" title="Şehir Üstünde Kalem, Vektör Oku ve Lazer İşaretçi (açıkken arka plan dondurulur)">
            <span class="ctp-dot"></span>Kalem / Lazer
          </button>
          <button type="button" id="btnCitySnapshot" class="city-tool-pill" title="Sahne ve çizimleri PNG olarak indir">Görüntü Al</button>
          <button type="button" id="btnCityCleanView" class="city-tool-pill" aria-pressed="false" title="Arayüzü gizle / temiz sunum görünümü (H)">
            <span class="ctp-dot"></span>Gizle
          </button>
          <button type="button" id="btnCityTour" class="city-tool-pill" aria-pressed="false" title="Otomatik rehberli kampüs turunu başlat / durdur (T)">
            <span class="ctp-dot"></span>Tur
          </button>
          <button type="button" id="cityMapToggle" class="city-tool-pill" aria-pressed="false" aria-controls="cityMinimapWrap">Mini harita</button>
          <button type="button" id="btnCityResetCam" class="city-tool-pill" title="Genel Bakışa Dön (R)">Genel Bakış</button>
          <button type="button" id="btnCityShortcuts" class="city-tool-pill" aria-haspopup="dialog" aria-controls="cityShortcutsModal" title="Klavye kısayolları listesini aç (?)">
            <span class="ctp-kbd" aria-hidden="true">?</span>Kısayollar
          </button>
          <div class="city-daily city-daily-popover">
            <svg class="city-daily-icon" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M14 6h12m-9 0v10L8 31q-1 3 3 3h18q4 0 3-3l-9-15V6M13 23q4-3 8 0t6 0"/>
              <circle cx="17" cy="28" r="1"/><circle cx="22" cy="19" r="1"/>
            </svg>
            <div><small id="cityDailyLabel"></small><strong id="cityDailyTitle"></strong></div>
            <button type="button" id="cityDailyGo"><b id="cityDailyAction"></b> <span aria-hidden="true">→</span></button>
          </div>
        </div>

        <!-- SAHA GÖREVLERİ & CANLI FİZİK KONTROL PANELİ -->
        <aside id="fieldLab" aria-label="Kordon deneyleri" hidden></aside>
        <aside id="cityQuestsPanel" class="city-quests-panel" role="region" aria-label="Saha görevleri ve canlı fizik kontrolleri" hidden>
          <div class="cqp-head">
            <div>
              <span class="cqp-eyebrow">EGE BİLİM PASAPORTU</span>
              <h3 id="cityQuestRank">Kampüs Kaşifi</h3>
              <p id="cityQuestXp" class="cqp-sub">0 XP · Pasaport 0/32 Kart</p>
            </div>
            <button type="button" class="city-tour-btn" id="btnCityQuestsClose" aria-label="Görev panelini kapat">✕</button>
          </div>
          <div class="cqp-section-title">Dünya Kartları (Tıkla &amp; Git)</div>
          <div id="cityPassportGrid" class="cqp-pass-grid"></div>
          <div class="cqp-physics-box">
            <div class="cqp-section-title">Canlı Şehir Fiziği</div>
            <label class="cqp-slider-row">
              <span>Rüzgâr · <strong id="cityWindReadout">7.2 m/s · 2.4 MW</strong></span>
              <input type="range" id="cityWindSlider" min="0" max="5" step="any" value="1.0" />
            </label>
            <label class="cqp-slider-row">
              <span>Dalga Havuzu Frekansı · <strong id="cityWaveFreqReadout">1.0×</strong></span>
              <input type="range" id="cityWaveFreqSlider" min="0.5" max="2.2" step="0.1" value="1.0" />
            </label>
            <label class="cqp-slider-row">
              <span>Dalga Genliği · <strong id="cityWaveAmpReadout">1.0×</strong></span>
              <input type="range" id="cityWaveAmpSlider" min="0.4" max="1.9" step="0.1" value="1.0" />
            </label>
            <label class="cqp-slider-row">
              <span>Monoray Sürati · <strong id="cityTrainReadout">14.5 m/s</strong></span>
              <input type="range" id="cityTrainSlider" min="0.0" max="2.4" step="0.1" value="1.0" />
            </label>
            <div class="cqp-actions-row">
              <button type="button" id="btnCityRocketLaunch" class="cqp-action-btn">TUA Roket Fırlat</button>
              <button type="button" id="btnCityQuickWalk" class="cqp-action-btn cqp-action-alt">Yürüyüşe Başla</button>
            </div>
            <div class="cqp-actions-row">
              <button type="button" id="btnCityNearestCard" class="cqp-action-btn cqp-action-alt">En Yakın Kartı Göster</button>
              <button type="button" id="btnCityToggleVectors" class="cqp-action-btn cqp-action-alt">Vektör Katmanı (L)</button>
            </div>
          </div>
          <div class="cqp-section-title">Saha Görevleri</div>
          <div id="cityQuestList" class="cqp-quest-list"></div>
        </aside>

        <!-- YÜRÜYÜŞ / DRONE / SÜRÜŞ MODU HUD ÇUBUĞU -->
        <output id="brakeTelemetry" hidden></output>
        <div id="cityModeHud" class="city-mode-hud" role="region" aria-label="Aktif kamera modu" hidden>
          <div class="cmh-meta">
            <strong id="cityModeHudTitle">YÜRÜYÜŞ MODU</strong>
            <span id="cityModeHudSub">WASD ile yürü · Sürükle bak · E kapıdan gir</span>
          </div>
          <div class="cmh-actions">
            <span id="walkKit" hidden>
              <button type="button" class="city-tour-btn" id="walkView">3. kişi</button>
              <button type="button" class="city-tour-btn" id="walkRide">Yaya</button>
              <button type="button" class="city-tour-btn" id="cargo">Sandık</button>
              <button type="button" class="city-tour-btn" id="walkBrake" aria-pressed="false" hidden>Fren</button>
              <button class="city-tour-btn" id="carRepair" type="button" hidden>Onar</button>
              <button type="button" class="city-tour-btn" id="walkJump">Zıpla</button>
              <input type="color" value="#f27438" id="walkColor" aria-label="Karakter rengi">
            </span>
            <button type="button" id="btnCityTrainPov" class="city-tour-btn" hidden>Sürücü Kabini</button>
            <button type="button" id="btnCityExitMode" class="city-tour-btn city-tour-stop">Orbit'e Dön (Esc)</button>
          </div>
        </div>

        <!-- YAKIN KAPI ETKİLEŞİM UYARISI -->
        <button type="button" id="cityNearPrompt" class="city-near-prompt" hidden>
          <kbd>E</kbd>
          <span class="cnp-title">Kampüse Giriş Yap</span>
        </button>

        <!-- DOKUNMATİK / AKILLI TAHTA SANAL JOYSTICK -->
        <div id="cityTouchJoy" class="city-touch-joy" aria-label="Yürüyüş yön kontrolü" hidden>
          <div class="ctj-base"><div class="ctj-knob"></div></div>
        </div>

        <!-- 3B FİZİK VEKTÖR KATMANI LEJANTI -->
        <div id="cityPhysicsLegend" class="city-physics-legend" role="region" aria-label="Fizik vektör renk açıklaması ve hız kontrolü" hidden>
          <span class="cpl-item"><i style="background:#22d3ee"></i>v (Hız)</span>
          <span class="cpl-item"><i style="background:#f59e0b"></i>aᶜ (Merkezcil)</span>
          <span class="cpl-item"><i style="background:#10b981"></i>Fᵏ</span>
          <span class="cpl-item"><i style="background:#ef4444"></i>G</span>
          <span class="cpl-item"><i style="background:#fde047"></i>λ</span>
          <span class="cpl-sep" aria-hidden="true"></span>
          <span id="cityPhysicsLiveStats" class="cpl-live">v: 14,5 m/s · aᶜ: 2,63 m/s²</span>
          <div class="cpl-speed-pills" role="group" aria-label="Monoray hız çarpanı">
            <button type="button" class="cpl-spd-btn" data-phys-train-speed="0.5" title="Yavaş monoray (0.5×)">0.5×</button>
            <button type="button" class="cpl-spd-btn active" data-phys-train-speed="1" title="Normal monoray (1×)">1×</button>
            <button type="button" class="cpl-spd-btn" data-phys-train-speed="2" title="Hızlı monoray (2× — aᶜ 4 kat artar)">2×</button>
          </div>
        </div>

        <!-- FOTOĞRAF / KARTPOSTAL STÜDYO ÇUBUĞU -->
        <div id="cityPhotoBar" class="city-photo-bar" role="region" aria-label="Fotoğraf ve kartpostal stüdyosu" hidden>
          <label class="cpb-lens">
            <span>Lens <strong id="cityPhotoFovVal">24°</strong></span>
            <input type="range" id="cityPhotoFov" min="16" max="64" step="1" value="24" />
          </label>
          <div class="cpb-light-pills" role="group" aria-label="Fotoğraf ışığı">
            <button type="button" class="city-tour-btn" data-photo-light="day">Gün</button>
            <button type="button" class="city-tour-btn" data-photo-light="dusk">Batım</button>
            <button type="button" class="city-tour-btn" data-photo-light="night">Gece</button>
          </div>
          <label class="cpb-check">
            <input type="checkbox" id="cityPhotoStamp" checked />
            <span>Kartpostal Damgası</span>
          </label>
          <button type="button" id="btnCityPhotoShoot" class="cqp-action-btn">Fotoğraf Çek (PNG)</button>
          <button type="button" id="btnCityPhotoExit" class="city-tour-btn">Çık (P)</button>
        </div>
        <div id="cityPhotoFlash" class="city-photo-flash" aria-hidden="true"></div>

        <!-- KEŞİF & KART BİLDİRİM TOAST -->
        <div id="cityGameToast" class="city-game-toast" role="status" aria-live="polite" aria-hidden="true">
          <span class="cgt-eyebrow"></span>
          <strong class="cgt-title"></strong>
          <p class="cgt-body"></p>
        </div>

        <div id="cityTourBar" class="city-tour-bar" role="region" aria-label="Rehberli kampüs turu" hidden>
          <div class="city-tour-meta">
            <div class="city-tour-head-row">
              <span id="cityTourStep" class="city-tour-step">1 / 9</span>
              <div class="city-tour-routes" role="group" aria-label="Tur rotası seçimi">
                <button type="button" class="city-tour-route-chip active" data-tour-route="all">Tümü</button>
                <button type="button" class="city-tour-route-chip" data-tour-route="space">Uzay</button>
                <button type="button" class="city-tour-route-chip" data-tour-route="energy">Enerji</button>
                <button type="button" class="city-tour-route-chip" data-tour-route="history">Tarih</button>
              </div>
            </div>
            <strong id="cityTourTitle"></strong>
            <p id="cityTourDesc"></p>
          </div>
          <div class="city-tour-actions">
            <button type="button" class="city-tour-btn" id="btnTourPrev" aria-label="Önceki durak">◀</button>
            <button type="button" class="city-tour-btn" id="btnTourPause">Duraklat</button>
            <button type="button" class="city-tour-btn" id="btnTourNext" aria-label="Sonraki durak">▶</button>
            <button type="button" class="city-tour-btn city-tour-stop" id="btnTourStop" aria-label="Turu bitir">✕</button>
          </div>
        </div>

        <div id="cityShortcutsModal" class="city-shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="cityShortcutsTitle" hidden>
          <div class="city-shortcuts-card">
            <div class="city-shortcuts-head">
              <div>
                <h3 id="cityShortcutsTitle">Klavye Kısayolları</h3>
                <p class="city-shortcuts-sub">Fareyle sürükleyerek döndür, kaydırarak yakınlaş veya aşağıdaki tuşları kullan.</p>
              </div>
              <button type="button" class="city-tour-btn" id="btnCityShortcutsClose" aria-label="Kapat">✕</button>
            </div>
            <div class="city-shortcuts-grid">
              <div class="city-shortcut-row"><kbd>1–4</kbd><span>9.–12. sınıf kampüsleri</span></div>
              <div class="city-shortcut-row"><kbd>5</kbd><span>Bilim İnsanları Müzesi</span></div>
              <div class="city-shortcut-row"><kbd>6</kbd><span>Deneyap Atölyesi</span></div>
              <div class="city-shortcut-row"><kbd>7</kbd><span>Türkiye Uzay Ajansı</span></div>
              <div class="city-shortcut-row"><kbd>8</kbd><span>Türkiye Yüzyılı Teknoloji Merkezi</span></div>
              <div class="city-shortcut-row"><kbd>L</kbd><span>Fizik Vektör Katmanı &amp; Hız Tuzağı</span></div>
              <div class="city-shortcut-row"><kbd>P</kbd><span>Fotoğraf / Kartpostal modu</span></div>
              <div class="city-shortcut-row"><kbd>V</kbd><span>Kampüs yürüyüş modu</span></div>
              <div class="city-shortcut-row"><kbd>M</kbd><span>Monoray yolculuğu kamerası</span></div>
              <div class="city-shortcut-row"><kbd>W A S D</kbd><span>Yürü, uç, sür · W/S gaz ve geri · A/D direksiyon</span></div>
              <div class="city-shortcut-row"><kbd>Boşluk</kbd><span>Yürürken zıpla, araçta fren yap</span></div>
              <div class="city-shortcut-row"><kbd>E</kbd><span>Yürürken yakındaki kampüse gir</span></div>
              <div class="city-shortcut-row"><kbd>R</kbd><span>Genel bakışa dön</span></div>
              <div class="city-shortcut-row"><kbd>T</kbd><span>Rehberli kampüs turu</span></div>
              <div class="city-shortcut-row"><kbd>F</kbd><span>Tam ekran aç / kapat</span></div>
              <div class="city-shortcut-row"><kbd>G</kbd><span>Aydınlatma (Gün / Gün batımı / Gece / Oto)</span></div>
              <div class="city-shortcut-row"><kbd>Q</kbd><span>Grafik kalitesi</span></div>
              <div class="city-shortcut-row"><kbd>H</kbd><span>Temiz sunum görünümü</span></div>
              <div class="city-shortcut-row"><kbd>/</kbd><span>Deneylerde ara</span></div>
              <div class="city-shortcut-row"><kbd>?</kbd><span>Bu kısayol penceresi</span></div>
              <div class="city-shortcut-row"><kbd>Esc</kbd><span>Paneli / turu / modu kapat</span></div>
            </div>
          </div>
        </div>

        <!-- INTERACTIVE TACTICAL MINIMAP & COMPASS (Bottom-Right) -->
        <div id="cityMinimapWrap" class="city-minimap-wrap" aria-label="Kampüs Mini Haritası">
          <div class="city-minimap-head">
            <span id="cityMinimapMode" class="city-minimap-mode">KUŞ BAKIŞI</span>
            <span class="city-minimap-compass" title="Kuzey">K ▲</span>
          </div>
          <canvas id="cityMinimapCanvas" width="168" height="122" title="Haritaya tıklayarak o noktaya uçun"></canvas>
        </div>

        <section class="city-dock city-dock-lg3" aria-label="Hızlı erişim ve zaman kontrolü">
          <div id="cityWelcomeStrip" class="city-welcome-strip" role="region" aria-label="Hızlı başlangıç" hidden>
            <span class="cws-label">Nereden başlamak istersin?</span>
            <div class="cws-actions">
              <button type="button" class="cws-btn" data-welcome-action="classes">Sınıf Deneyleri</button>
              <button type="button" class="cws-btn" data-welcome-action="tour">Turu Başlat</button>
              <button type="button" class="cws-btn" data-welcome-action="field">Kordon’da Ölçüm</button>
            </div>
            <button type="button" id="btnCityWelcomeClose" class="cws-close" aria-label="Hızlı başlangıç şeridini kapat">✕</button>
          </div>

          <div id="cityClockWrap" class="city-clock-wrap">
            <div id="cityTimePopover" class="city-time-popover lg-surface lg-pill" role="dialog" aria-label="24 saatlik güneş ve gece/gündüz saati" hidden>
              <div class="ctp-dial-head">
                <span>Gökyüzü Saati</span>
                <strong id="cityDialPhase">Gündüz</strong>
              </div>
              <svg id="cityTimeDialSvg" class="city-time-dial-svg" viewBox="0 0 168 168" role="slider" aria-label="Zamanı sürükleyerek değiştir" aria-valuemin="0" aria-valuemax="24" aria-valuenow="12.5" tabindex="0">
                <defs>
                  <linearGradient id="citySkyArcGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f59e0b"/>
                    <stop offset="28%" stop-color="#38bdf8"/>
                    <stop offset="52%" stop-color="#fb923c"/>
                    <stop offset="76%" stop-color="#312e81"/>
                    <stop offset="100%" stop-color="#f59e0b"/>
                  </linearGradient>
                  <filter id="cityOrbGlow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                  </filter>
                </defs>
                <!-- Subtle face plate -->
                <circle cx="84" cy="84" r="70" fill="rgba(15,23,42,0.14)" stroke="rgba(255,255,255,0.18)" stroke-width="1"/>
                <!-- 24h orbital gradient ring -->
                <circle cx="84" cy="84" r="60" fill="none" stroke="url(#citySkyArcGrad)" stroke-width="10" stroke-linecap="round" opacity="0.88"/>
                <circle cx="84" cy="84" r="60" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
                <!-- Cardinal ticks & labels -->
                <g class="city-dial-labels" font-size="9.5" font-weight="700" text-anchor="middle" fill="currentColor" opacity="0.82">
                  <text x="84" y="12">12</text>
                  <text x="157" y="87">18</text>
                  <text x="84" y="163">00</text>
                  <text x="11" y="87">06</text>
                </g>
                <!-- Analog clock hands -->
                <line id="cityDialHandHour" x1="84" y1="84" x2="84" y2="54" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>
                <line id="cityDialHandMin" x1="84" y1="84" x2="84" y2="42" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
                <circle cx="84" cy="84" r="3.5" fill="currentColor"/>
                <!-- Center digital readout -->
                <rect x="52" y="96" width="64" height="22" rx="11" fill="rgba(15,23,42,0.34)"/>
                <text id="cityDialReadout" x="84" y="111" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff" style="font-variant-numeric:tabular-nums">12:30</text>
                <!-- Draggable Sun/Moon orb handle -->
                <g id="cityDialHandle" transform="translate(84,24)" filter="url(#cityOrbGlow)">
                  <circle r="10.5" fill="#fbbf24" stroke="#ffffff" stroke-width="2"/>
                  <circle id="cityDialHandleCore" r="4" fill="#fffbeb"/>
                </g>
              </svg>
              <button type="button" id="btnCityDialContext" class="ctp-context-btn" title="Bu saatte öne çıkan deney alanına git">
                <span class="ctp-ctx-dot" aria-hidden="true"></span>
                <span id="cityDialContextText">Gündüz · Kordon &amp; Mekanik</span>
                <span aria-hidden="true">→</span>
              </button>
              <div class="ctp-presets" role="group" aria-label="Hızlı saat seçimi">
                <button type="button" class="ctp-preset-btn" data-time-preset="8">Sabah</button>
                <button type="button" class="ctp-preset-btn" data-time-preset="13">Öğle</button>
                <button type="button" class="ctp-preset-btn" data-time-preset="18.5">Batım</button>
                <button type="button" class="ctp-preset-btn" data-time-preset="22.5">Gece</button>
                <button type="button" class="ctp-preset-btn" data-time-preset="auto">Oto</button>
              </div>
            </div>
            <button type="button" id="btnCityTimeDial" class="city-clock-orb lg-surface lg-pill lg-interactive" aria-expanded="false" aria-controls="cityTimePopover" title="Zamanı ve gece/gündüz modunu değiştir">
              <svg class="city-clock-mini-svg" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.65"/>
                <line id="cityMiniHandHour" x1="12" y1="12" x2="12" y2="7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <line id="cityMiniHandMin" x1="12" y1="12" x2="12" y2="5.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
                <circle id="cityMiniOrbDot" cx="12" cy="2.5" r="2.2" fill="#fbbf24"/>
              </svg>
              <span id="cityClockDigital" class="city-clock-digital">12:30</span>
            </button>
          </div>

          <nav id="cityPortalStrip" class="city-portal-strip lg-surface lg-pill" aria-label="İç mekânlara hızlı geçiş">
            <span id="cityDockLens" class="city-dock-lens" aria-hidden="true"></span>
            <button type="button" class="city-portal-btn active" data-portal-tab="city">Şehir</button>
            <button type="button" class="city-portal-btn" data-portal-open="museum" data-portal-tab="museum">Müze</button>
            <button type="button" class="city-portal-btn" data-portal-open="tua" data-portal-tab="tua">TUA</button>
            <button type="button" class="city-portal-btn" data-portal-open="ty100" data-portal-tab="ty100">TY100</button>
            <button type="button" class="city-portal-btn" data-portal-open="sandbox" data-portal-tab="sandbox">Atölye</button>
            <button type="button" id="btnCityResumeSim" class="city-portal-btn city-portal-resume" hidden></button>
          </nav>

          <button type="button" id="btnCityMobileTools" class="city-mobile-tools-toggle city-tools-orb lg-surface lg-pill lg-interactive" aria-expanded="false" aria-controls="cityLiveTools" aria-label="Kampüs araçları" title="Kampüs araçları ve Günün Deneyi">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
              <path d="M4 7h16M4 17h16M9 4v6M15 14v6"/>
            </svg>
          </button>
        </section>

        <!-- AKILLI TAHTA STÜDYO RAYI & RADYAL DERS ÇAPASI (Sadece Tahta Modu açıkken görünür) -->
        <aside id="cityBoardRail" class="city-board-rail" aria-label="Akıllı tahta hızlı erişim rayı">
          <div class="cbr-group">
            <button type="button" class="cbr-btn cbr-primary" data-board-action="radial" aria-expanded="false" aria-controls="cityBoardRadial" title="9–12. Sınıf Radyal Ders Çapası">
              <strong>9–12</strong>
            </button>
            <button type="button" class="cbr-btn" data-board-action="interiors" aria-expanded="false" aria-controls="cityBoardSalons" title="Salonlar (Müze, TUA, TY100, Atölye)">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 4l9 6H3Z"/><path d="M5 10v8m5-8v8m4-8v8m5-8v8M3 20h18"/></svg>
              <span>Salon</span>
            </button>
            <button type="button" class="cbr-btn" data-board-action="kordon" title="Kordon Saha Deneyleri">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6m-5 0v6L5 19a1.2 1.2 0 0 0 1 2h12a1.2 1.2 0 0 0 1-2l-5-10V3"/></svg>
              <span>Kordon</span>
            </button>
            <button type="button" class="cbr-btn" data-board-action="draw" title="Kalem / Lazer İşaretçi">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              <span>Kalem</span>
            </button>
          </div>
          <div class="cbr-group">
            <button type="button" class="cbr-btn cbr-clock" data-board-action="clock" title="Gökyüzü Saati (Gece / Gündüz)">
              <span class="cbr-orb" id="cityBoardOrbDot" aria-hidden="true"></span>
              <span id="cityBoardClock">12:30</span>
            </button>
            <button type="button" class="cbr-btn" data-board-action="exit-board" title="Liquid Glass Görünümüne Dön">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              <span>Çık</span>
            </button>
            <button type="button" class="cbr-btn cbr-2d" data-board-action="2d" title="Deney Listesine Dön">
              <strong>Liste</strong>
            </button>
          </div>
        </aside>

        <div id="cityBoardRadial" class="city-board-radial" role="dialog" aria-label="Radyal Ders Çapası (9–12. Sınıf)" hidden>
          <button type="button" class="cbrad-center" data-radial-grade="overview">Şehir</button>
          <button type="button" class="cbrad-slice cbrad-n" data-radial-grade="grade9" style="--slice-col:#0EA5E9">9. Sınıf</button>
          <button type="button" class="cbrad-slice cbrad-e" data-radial-grade="grade10" style="--slice-col:#F59E0B">10. Sınıf</button>
          <button type="button" class="cbrad-slice cbrad-s" data-radial-grade="grade11" style="--slice-col:#00B8D9">11. Sınıf</button>
          <button type="button" class="cbrad-slice cbrad-w" data-radial-grade="grade12" style="--slice-col:#7C3AED">12. Sınıf</button>
        </div>

        <div id="cityBoardSalons" class="city-board-salons" role="dialog" aria-label="Salonlar Hızlı Seçim" hidden>
          <button type="button" class="cbs-tile" data-board-salon="museum" style="--tile-col:#D97706">
            <strong>Bilim Müzesi</strong><span>50 Portre &amp; Sarkaç</span>
          </button>
          <button type="button" class="cbs-tile" data-board-salon="tua" style="--tile-col:#0EA5E9">
            <strong>Uzay Ajansı</strong><span>Görev Kontrol Merkezi</span>
          </button>
          <button type="button" class="cbs-tile" data-board-salon="ty100" style="--tile-col:#DC2626">
            <strong>TY100 Merkezi</strong><span>17 Millî Teknoloji Projesi</span>
          </button>
          <button type="button" class="cbs-tile" data-board-salon="sandbox" style="--tile-col:#10B981">
            <strong>Deneyap Atölyesi</strong><span>Fizik Laboratuvarı</span>
          </button>
        </div>

        <!-- SİNEMATİK İLK AÇILIŞ PERDESİ (Tek seferlik; tıkla & eriyerek kaybolsun) -->
        <div id="cityCinemaIntro" class="city-cinema-intro" role="dialog" aria-modal="true" aria-labelledby="cityCinemaTitle"${cinemaIntroSeen ? ' hidden' : ''}>
          <div class="cci-top-meta">
            <span>FİZİK KAMPÜSÜ</span>
            <span id="cityCinemaClock">12:30 · Gündüz</span>
          </div>
          <div class="cci-card">
            <h1 id="cityCinemaTitle" class="cci-title">Ege XX</h1>
            <p id="cityCinemaSub" class="cci-sub">193 simülasyon, 4 tematik salon ve Kordon saha laboratuvarı.</p>
            <div class="cci-actions">
              <button type="button" class="cci-btn cci-btn-primary" data-cinema-action="explore">Keşfe Başla</button>
              <button type="button" class="cci-btn cci-btn-glass lg-surface" data-cinema-action="classes">Sınıf Deneyleri</button>
              <button type="button" class="cci-btn cci-btn-ghost" data-cinema-action="board">Akıllı Tahta Modu</button>
            </div>
          </div>
        </div>

        <aside id="cityDrawer" class="city-drawer" aria-hidden="true" inert aria-label="Kampüs ve deneyler">
          <div class="city-drawer-head">
            <div class="city-drawer-head-main">
              <div id="cityDrawerEmblem" class="city-drawer-emblem" aria-hidden="true"></div>
              <div class="city-drawer-head-text">
                <h2 class="city-drawer-title"></h2>
                <p class="city-drawer-sub"></p>
              </div>
            </div>
            <button type="button" class="city-drawer-close" aria-label="Paneli kapat">✕</button>
          </div>

          <div id="cityDrawerUnits" class="city-drawer-units" role="group" aria-label="Ünite filtresi"></div>
          <div class="city-drawer-search">
            <input type="search" id="cityDrawerSearchInput" placeholder="Bu şehirde deney ara..." aria-label="Şehirde deney ara" autocomplete="off" />
          </div>
          <div class="city-sim-list" role="list"></div>
        </aside>
        <div id="cityHoverTip" class="city-hover-tip" aria-hidden="true">
          <span class="cht-eyebrow"></span>
          <strong class="cht-title"></strong>
        </div>
        <button type="button" id="btnCityExitClean" class="city-exit-clean-btn" aria-label="Arayüzü tekrar göster">Görünümü Göster (H)</button>
      </div>
    `;

    shellEl = rootEl.querySelector('#cityWebglShell');
    for (const ov of preservedOverlays) shellEl?.appendChild(ov);
    hudShell?.dispose?.();
    hudShell = attachCityHudShell(shellEl, cityStore);
    canvasEl = shellEl.querySelector('.city-canvas');
    labelsLayerEl = shellEl.querySelector('.city-labels-layer');
    drawerEl = shellEl.querySelector('#cityDrawer');

    minimapCanvasEl = shellEl.querySelector('#cityMinimapCanvas');
    minimapCtx = minimapCanvasEl ? minimapCanvasEl.getContext('2d') : null;
    minimapModeEl = shellEl.querySelector('#cityMinimapMode');
    globalSearchInputEl = shellEl.querySelector('#cityGlobalSearchInput');
    globalSearchResultsEl = shellEl.querySelector('#cityGlobalSearchResults');
    hoverTipEl = shellEl.querySelector('#cityHoverTip');
    hoverTipEyebrowEl = hoverTipEl?.querySelector('.cht-eyebrow') || null;
    hoverTipTitleEl = hoverTipEl?.querySelector('.cht-title') || null;
    syncQualityBtn();
    syncLightingBtns();
    syncAmbientPlayback();
    syncStatusPill();
    syncClockUI();
    syncResumeSimBtn();
    syncCleanViewUi();
    requestAnimationFrame(() => syncDockLens(activeDockTab));

    buildCampusPins();
    boardOverlayCtrl = createCityBoardOverlay(shellEl, {
      onActiveChange: (isOn) => {
        const active = Boolean(isOn);
        const btn = shellEl?.querySelector('#btnCityDrawOverlay');
        btn?.classList.toggle('active', active);
        btn?.setAttribute('aria-pressed', String(active));
        isDrawingPaused = active;
        if (active) {
          setHoveredTarget(null);
          stop();
          renderSingleFrameIfPaused();
        } else {
          resumeLoopIfAllowed();
        }
      }
    });
    bindHudEvents();
    mountedMode = 'full';
    mounted = true;
  }

  const SPECIAL_PIN_LABELS = {
    museum: 'Bilim Müzesi',
    sandbox: 'Deneyap',
    tua: 'Uzay Ajansı',
    ty100: 'Teknoloji M.'
  };

  function openSpecialInterior(id) {
    if (id === 'museum') openMuseumInterior(null);
    else if (id === 'tua') openTuaMissionCenter('overview');
    else if (id === 'ty100') openTy100Pavilion(null);
    else if (id === 'sandbox') openSandboxLab('pendulum');
  }

  function preloadSpecialInterior(id) {
    if (id === 'museum') {
      preloadMuseumInteriorModule().catch(() => {});
      preloadScientistPortraits();
    } else if (id === 'tua') {
      preloadTuaMissionModule().catch(() => {});
    } else if (id === 'sandbox') {
      preloadSandboxLabModule().catch(() => {});
    } else if (id === 'ty100') {
      preloadTy100PavilionModule().catch(() => {});
    }
  }

  function syncStatusPill(windTel = null) {
    if (!shellEl) return;
    if (windTel) lastWindTel = windTel;
    const wEl = shellEl.querySelector('#cityStatusWeather');
    if (wEl) {
      const wLabel = WEATHER_LABELS[weatherMode] || 'Açık';
      const w = lastWindTel;
      const windStr = w ? `${String(w.windMs).replace('.', ',')} m/s · ${String(w.totalMw).replace('.', ',')} MW` : '7,2 m/s · 2,4 MW';
      wEl.textContent = `${wLabel} · ${windStr}`;
    }
    const pEl = shellEl.querySelector('#cityStatusPassport');
    if (pEl) {
      const snap = questTracker.getSnapshot();
      const pass = snap.passport || { totalCollected: snap.collectedCards.length, totalPossible: 32 };
      pEl.textContent = `${pass.totalCollected}/${pass.totalPossible} Kart · ${snap.xp} XP`;
    }
  }

  function formatClockTime(hour) {
    const norm = ((Number(hour) % 24) + 24) % 24;
    const hh = Math.floor(norm);
    const mm = Math.round((norm - hh) * 60) % 60;
    const carry = Math.round((norm - hh) * 60) === 60 ? 1 : 0;
    return `${String((hh + carry) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  function hourToLightingMode(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    if (h >= 7.5 && h < 17.25) return 'day';
    if ((h >= 5.5 && h < 7.5) || (h >= 17.25 && h < 19.75)) return 'dusk';
    return 'night';
  }

  function hourToPhaseLabel(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    if (h >= 5.5 && h < 7.5) return 'Şafak';
    if (h >= 7.5 && h < 17.25) return 'Gündüz';
    if (h >= 17.25 && h < 19.75) return 'Günbatımı';
    return 'Gece';
  }

  function setTimePopoverOpen(next) {
    timePopoverOpen = Boolean(next);
    const pop = shellEl?.querySelector('#cityTimePopover');
    const btn = shellEl?.querySelector('#btnCityTimeDial');
    if (pop) pop.hidden = !timePopoverOpen;
    if (btn) {
      btn.setAttribute('aria-expanded', String(timePopoverOpen));
      btn.classList.toggle('active', timePopoverOpen);
    }
    if (timePopoverOpen) {
      const rail = shellEl?.querySelector('#cityLiveTools');
      const toolsBtn = shellEl?.querySelector('#btnCityMobileTools');
      if (rail?.classList.contains('mobile-open')) {
        rail.classList.remove('mobile-open');
        toolsBtn?.setAttribute('aria-expanded', 'false');
        toolsBtn?.classList.remove('active');
      }
      const quayMenuEl = shellEl?.querySelector('#quayMenu');
      if (quayMenuEl && !quayMenuEl.hidden) {
        quayMenuEl.hidden = true;
        shellEl?.querySelector('#quayTools')?.setAttribute('aria-expanded', 'false');
      }
      syncClockUI();
    }
  }

  function syncClockUI() {
    if (!shellEl) return;
    const h = ((Number(currentClockHour) % 24) + 24) % 24;
    const txt = formatClockTime(h);
    const phase = hourToPhaseLabel(h);
    const digEl = shellEl.querySelector('#cityClockDigital');
    if (digEl) digEl.textContent = txt;
    const readEl = shellEl.querySelector('#cityDialReadout');
    if (readEl) readEl.textContent = txt;
    const phaseEl = shellEl.querySelector('#cityDialPhase');
    if (phaseEl) phaseEl.textContent = clockIsAuto ? `Oto · ${phase}` : phase;
    const dialSvg = shellEl.querySelector('#cityTimeDialSvg');
    if (dialSvg) dialSvg.setAttribute('aria-valuenow', h.toFixed(2));
    const hourDeg = ((h % 12) / 12) * 360;
    const minDeg = (h % 1) * 360;
    const hHand = shellEl.querySelector('#cityDialHandHour');
    const mHand = shellEl.querySelector('#cityDialHandMin');
    if (hHand) hHand.setAttribute('transform', `rotate(${hourDeg.toFixed(1)} 84 84)`);
    if (mHand) mHand.setAttribute('transform', `rotate(${minDeg.toFixed(1)} 84 84)`);
    const miniH = shellEl.querySelector('#cityMiniHandHour');
    const miniM = shellEl.querySelector('#cityMiniHandMin');
    if (miniH) miniH.setAttribute('transform', `rotate(${hourDeg.toFixed(1)} 12 12)`);
    if (miniM) miniM.setAttribute('transform', `rotate(${minDeg.toFixed(1)} 12 12)`);
    // Orbital 24h handle: 00 bottom (+90°), 06 left (180°), 12 top (-90°), 18 right (0°)
    const rad = ((h / 24) * Math.PI * 2) + Math.PI / 2;
    const hx = 84 + 60 * Math.cos(rad);
    const hy = 84 + 60 * Math.sin(rad);
    const handle = shellEl.querySelector('#cityDialHandle');
    if (handle) {
      handle.setAttribute('transform', `translate(${hx.toFixed(1)},${hy.toFixed(1)})`);
      const orbColor = phase === 'Gündüz' ? '#fbbf24' : (phase === 'Gece' ? '#93c5fd' : '#fb923c');
      const coreColor = phase === 'Gündüz' ? '#fffbeb' : (phase === 'Gece' ? '#e0f2fe' : '#ffedd5');
      handle.querySelector('circle')?.setAttribute('fill', orbColor);
      shellEl.querySelector('#cityDialHandleCore')?.setAttribute('fill', coreColor);
      shellEl.querySelector('#cityMiniOrbDot')?.setAttribute('fill', orbColor);
      const boardDot = shellEl.querySelector('#cityBoardOrbDot');
      if (boardDot) boardDot.style.background = orbColor;
    }
    const ctxMap = {
      'Şafak': { text: 'Şafak · Rüzgâr & Termodinamik', action: 'grade9' },
      'Gündüz': { text: 'Gündüz · Kordon & Mekanik', action: 'kordon' },
      'Günbatımı': { text: 'Batım · TY100 & Optik', action: 'ty100' },
      'Gece': { text: 'Gece · TUA & Müze Spotları', action: 'tua' }
    };
    const ctx = ctxMap[phase] || ctxMap['Gündüz'];
    currentContextAction = ctx.action;
    const ctxEl = shellEl.querySelector('#cityDialContextText');
    if (ctxEl) ctxEl.textContent = ctx.text;
    const boardClk = shellEl.querySelector('#cityBoardClock');
    if (boardClk) boardClk.textContent = txt;
    const cinClk = shellEl.querySelector('#cityCinemaClock');
    if (cinClk) cinClk.textContent = `${txt} · ${phase}`;
    const sunSlider = shellEl.querySelector('#citySunHourSlider');
    const sunVal = shellEl.querySelector('#citySunHourVal');
    if (sunSlider) sunSlider.value = String(h);
    if (sunVal) sunVal.textContent = clockIsAuto ? 'Oto' : txt;
    shellEl.querySelectorAll('[data-time-preset]').forEach((btn) => {
      const pv = btn.dataset.timePreset;
      const act = pv === 'auto' ? clockIsAuto : (!clockIsAuto && Math.abs(Number(pv) - h) < 0.6);
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
  }

  function applyTimeOfDay(hour, { auto = false, persist = false } = {}) {
    const h = ((Number(hour) % 24) + 24) % 24;
    currentClockHour = h;
    clockIsAuto = Boolean(auto);
    if (field?.settings) field.settings.hour = auto ? null : h;
    egeCampus?.setSunHour?.(h);
    const targetMode = auto ? 'auto' : hourToLightingMode(h);
    setLightingMode(targetMode, { persist, fromClock: true });
    syncClockUI();
    renderSingleFrameIfPaused();
  }

  function syncDockLens(tabId = activeDockTab) {
    activeDockTab = tabId || 'city';
    const strip = shellEl?.querySelector('#cityPortalStrip');
    const lens = shellEl?.querySelector('#cityDockLens');
    if (!strip || !lens) return;
    const btns = [...strip.querySelectorAll('[data-portal-tab]')];
    const target = btns.find((b) => b.dataset.portalTab === activeDockTab) || btns[0];
    if (!target) return;
    for (const b of btns) b.classList.toggle('active', b === target);
    const w = target.offsetWidth;
    if (w > 0) {
      lens.style.width = `${w}px`;
      lens.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
      lens.style.opacity = '1';
    }
  }

  function getLastVisitedSimObject() {
    const byCode = getSimByCodeMap();
    const ext = typeof getVisitedSims === 'function' ? getVisitedSims() : null;
    const list = [];
    if (Array.isArray(ext)) for (const c of ext) if (c) list.push(String(c));
    for (const c of exploredSims) if (c) list.push(String(c));
    for (let i = list.length - 1; i >= 0; i--) {
      const sim = byCode.get(list[i]);
      if (sim) return sim;
    }
    return null;
  }

  function syncResumeSimBtn() {
    const btn = shellEl?.querySelector('#btnCityResumeSim');
    if (!btn) return;
    const sim = getLastVisitedSimObject();
    if (!sim) {
      btn.hidden = true;
      btn.dataset.simCode = '';
      return;
    }
    const shortTitle = sim.title.length > 22 ? `${sim.title.slice(0, 21)}…` : sim.title;
    btn.hidden = false;
    btn.dataset.simCode = String(sim.code);
    btn.title = `Son deneye devam et: ${sim.title} (${sim.code})`;
    btn.innerHTML = `<span class="cpr-arrow" aria-hidden="true">↺</span>${escapeHtml(shortTitle)}`;
  }

  function buildCampusPins() {
    labelsLayerEl.innerHTML = '';
    pinEls.clear();

    for (const c of CITY_DESTINATIONS) {
      const btn = shellEl.querySelector('#cityCampusMenu [data-city-jump="' + c.id + '"]');
      if (c.kind) {
        const warm = () => preloadSpecialInterior(c.id);
        btn?.addEventListener('pointerenter', warm, { once: true, passive: true });
        btn?.addEventListener('focus', warm, { once: true, passive: true });
      }
      const isSpecial = Boolean(c.kind);
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = isSpecial ? 'city-pin is-special' : 'city-pin';
      pin.hidden = true;
      pin.dataset.cityId = c.id;
      pin.style.setProperty('--dist-accent', c.accent);
      pin.style.setProperty('--pin-color', c.accent);
      const pinLabel = c.grade ? `${c.grade}. Sınıf` : (SPECIAL_PIN_LABELS[c.id] || c.name);
      pin.innerHTML = `
        ${getCampusIconEmblem(cityIconId(c.id), c.accent, 'pin')}
        <span class="city-pin-name">${escapeHtml(pinLabel)}</span>
        <span class="city-pin-count">0</span>
        ${isSpecial ? '' : '<span class="city-pin-bar" aria-hidden="true"><span class="city-pin-bar-fill"></span></span>'}
      `;
      pin.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusDistrict(c.id);
      });
      if (isSpecial) {
        pin.title = `${c.name} — Odaklanmak için tıkla, içeri girmek için çift tıkla`;
        pin.addEventListener('dblclick', (ev) => {
          ev.stopPropagation();
          openSpecialInterior(c.id);
        });
        pin.addEventListener('pointerenter', () => preloadSpecialInterior(c.id), { once: true, passive: true });
      }
      labelsLayerEl.appendChild(pin);
      pinEls.set(c.id, pin);
    }

    refreshCounts();
  }

  function refreshCounts() {
    if (!shellEl) return;
    const exploredSet = getCombinedExploredSet();
    const districtProgress = {};
    for (const c of CITY_DESTINATIONS) {
      const isTy100 = c.kind === 'ty100';
      const hideCount = c.kind === 'sandbox' || c.kind === 'museum';
      const total = isTy100 ? TY100_DRAWER_PROJECTS.length : (hideCount ? 0 : getCitySims(c.id).length);
      const explored = isTy100 ? ty100VisitedProjects.size : (hideCount ? 0 : getCityExploredCount(c.id, exploredSet));
      districtProgress[c.id] = total > 0 ? Math.min(1, explored / total) : (activeCityId === c.id ? 0.45 : 0.15);
      const countTxt = hideCount ? '' : (explored > 0 ? `${explored}/${total}` : String(total));
      const pinTxt = countTxt;
      const pct = total > 0 ? Math.min(100, Math.round((explored / total) * 100)) : 0;
      const pin = pinEls.get(c.id);
      if (pin) {
        const cEl = pin.querySelector('.city-pin-count');
        if (cEl) {
          cEl.textContent = pinTxt;
          cEl.hidden = !pinTxt;
        }
        const barFill = pin.querySelector('.city-pin-bar-fill');
        if (barFill) barFill.style.width = `${pct}%`;
        pin.classList.toggle('has-progress', !hideCount && explored > 0);
        pin.classList.toggle('is-complete', !hideCount && total > 0 && explored >= total);
        const unitNoun = isTy100 ? 'proje' : 'deney';
        pin.setAttribute('aria-label', !hideCount && explored > 0 ? `${c.name} — ${explored}/${total} ${unitNoun} incelendi` : c.name);
        pin.classList.toggle('active', activeCityId === c.id);
      }
      const ddCount = shellEl.querySelector(`[data-campus-count="${c.id}"]`);
      if (ddCount) {
        const shortCount = hideCount ? '' : countTxt;
        ddCount.textContent = shortCount;
        ddCount.hidden = !shortCount;
      }
    }

    shellEl.querySelectorAll('[data-city-jump]').forEach((b) => {
      const target = b.dataset.cityJump;
      const isAct = (activeCityId === null && target === 'overview') || target === activeCityId;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-pressed', String(isAct));
    });
    const campusSummary = shellEl.querySelector('#cityCampusMenu > summary');
    if (campusSummary) {
      const activeObj = CITY_DESTINATIONS_BY_ID.get(activeCityId);
      campusSummary.classList.toggle('active', Boolean(activeObj));
      campusSummary.querySelector('span').textContent = activeObj?.grade ? activeObj.grade + '. Sınıf' : 'Kampüsler';
    }
    livingWorld?.setDistrictProgress?.(districtProgress);
    syncResumeSimBtn();
  }

  const noop = () => {};

  function setDrawerOpen(open) {
    if (open) {
      if (field?.visible) field.close();
      if (questsPanelOpen) setQuestsPanelOpen(false);
    }
    const wasOpen = Boolean(drawerEl?.classList.contains('open'));
    if (open && !wasOpen) hudShell?.rememberFocus();
    const shouldRestoreFocus = !open && wasOpen && typeof document !== 'undefined' && drawerEl?.contains(document.activeElement);
    drawerEl?.classList.toggle('open', open);
    drawerEl?.setAttribute('aria-hidden', String(!open));
    drawerEl?.toggleAttribute('inert', !open);
    shellEl?.classList.toggle('drawer-open', open);
    cityStore.actions.setActiveCity(open ? activeCityId : null);
    if (shouldRestoreFocus) hudShell?.restoreFocus();
    if (!open) requestAnimationFrame(() => syncDockLens(activeDockTab));
  }

  function renderDrawer() {
    if (!drawerEl) return;
    if (!activeCityId) {
      setDrawerOpen(false);
      return;
    }

    const city = CITY_DESTINATIONS_BY_ID.get(activeCityId);
    if (!city) return;

    drawerEl.style.setProperty('--dist-accent', city.accent);
    const head = drawerEl.querySelector('.city-drawer-head');
    if (head) head.style.borderTop = `3px solid ${city.accent}`;
    const emblemSlot = drawerEl.querySelector('#cityDrawerEmblem');
    if (emblemSlot) {
      emblemSlot.innerHTML = getCampusIconEmblem(cityIconId(city.id), city.accent, 'lg');
    }
    const unitsEl = drawerEl.querySelector('#cityDrawerUnits');
    const searchWrap = drawerEl.querySelector('.city-drawer-search');
    const searchInputEl = drawerEl.querySelector('#cityDrawerSearchInput');
    const listEl = drawerEl.querySelector('.city-sim-list');

    if (city.kind === 'shared' && city.id === 'repair') {
      drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
      const drawerSub = drawerEl.querySelector('.city-drawer-sub');
      drawerSub.textContent = city.sub || '';
      drawerSub.hidden = !drawerSub.textContent;
      unitsEl.replaceChildren();
      searchWrap.style.display = 'none';
      listEl.innerHTML = `
        <div class="city-sandbox-panel">
          <p class="city-sandbox-desc">${escapeHtml(city.description)}</p>
          <button type="button" class="city-sandbox-cta" id="btnCityOpenRepair">${escapeHtml(city.actionLabel)}</button>
          <button type="button" class="city-sci-sim-btn" id="btnCityOpenMissions">Sokratik görevleri aç</button>
        </div>`;
      listEl.querySelector('#btnCityOpenRepair').onclick = () => { close(); onOpenRepair?.(); };
      listEl.querySelector('#btnCityOpenMissions').onclick = () => { close(); onOpenMissions?.(); };
      setDrawerOpen(true);
      return;
    }

    // SPECIAL DRAWER 1: DENEYAP ATÖLYESİ
    if (city.kind === 'sandbox') {
      drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
      const drawerSub = drawerEl.querySelector('.city-drawer-sub');
      drawerSub.textContent = city.sub || '';
      drawerSub.hidden = !drawerSub.textContent;
      if (unitsEl) unitsEl.innerHTML = '';
      if (searchWrap) searchWrap.style.display = 'none';
      listEl.innerHTML = `
        <div class="city-sandbox-panel">
          <button type="button" class="city-lab-enter-cta" id="btnCityEnterSandbox3D">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/></svg>
            <span>Fizik Atölyesinin İçine Gir</span>
          </button>
          <button type="button" class="city-sandbox-cta" id="btnCityLaunchSandbox">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            <span>Deneyap Stüdyosunu Aç</span>
          </button>
          <p class="city-sandbox-desc">
            Kendi düzeneklerini sıfırdan tasarla, kuvvetleri, ışınları ve elektrik devrelerini serbestçe birleştirerek anlık ölçümler al.
          </p>
          <div class="city-sandbox-grid">
            ${SANDBOX_QUICK_TEMPLATES.map((t) => `
              <button type="button" class="city-sandbox-tpl">
                <span class="city-sandbox-ico">${t.icon}</span>
                <span>
                  <strong>${escapeHtml(t.title)}</strong>
                  <small>${escapeHtml(t.sub)}</small>
                </span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
      const enterLabBtn = listEl.querySelector('#btnCityEnterSandbox3D');
      if (enterLabBtn) {
        const warmLab = () => { preloadSandboxLabModule().catch(() => {}); };
        enterLabBtn.addEventListener('pointerenter', warmLab, { once: true, passive: true });
        enterLabBtn.addEventListener('focus', warmLab, { once: true, passive: true });
        enterLabBtn.addEventListener('click', () => openSandboxLab('pendulum'));
      }
      listEl.querySelector('#btnCityLaunchSandbox')?.addEventListener('click', () => {
        close();
        onOpenSandbox?.();
      });
      listEl.querySelectorAll('.city-sandbox-tpl').forEach((btn) => {
        btn.addEventListener('click', () => {
          close();
          onOpenSandbox?.();
        });
      });
      setDrawerOpen(true);
      return;
    }

    // SPECIAL DRAWER 2: BİLİM TARİHİ MÜZESİ KAMPÜSÜ (Türk-İslam & Dünya Bilim İnsanları)
    if (city.kind === 'museum') {
      drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
      const drawerSub = drawerEl.querySelector('.city-drawer-sub');
      drawerSub.textContent = city.sub || '';
      drawerSub.hidden = !drawerSub.textContent;
      if (searchWrap) searchWrap.style.display = '';
      if (searchInputEl) searchInputEl.placeholder = 'Bilim insanı, alan veya keşif ara...';

      if (unitsEl) {
        unitsEl.innerHTML = '';
        const pills = [
          ['all', 'Tümü'],
          ['turk-islam', 'Türk-İslam Bilimi'],
          ['world', 'Dünya Bilimi']
        ];
        for (const [val, lbl] of pills) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `city-unit-pill${activeUnitFilter === val ? ' active' : ''}`;
          b.textContent = lbl;
          b.addEventListener('click', () => {
            activeUnitFilter = val;
            renderDrawer();
          });
          unitsEl.appendChild(b);
        }
      }

      const q = searchQuery.trim().toLocaleLowerCase('tr');
      const filteredSci = SCIENCE_MUSEUM_SCIENTISTS.filter((sc) => {
        if (activeUnitFilter !== 'all' && sc.origin !== activeUnitFilter) return false;
        if (!q) return true;
        const hay = `${sc.name} ${sc.era} ${sc.field} ${sc.summary} ${sc.highlight} ${sc.originLabel}`.toLocaleLowerCase('tr');
        return hay.includes(q);
      });

      listEl.innerHTML = '';
      // Prominent primary CTA to step INSIDE the 3D Walkable Science History Museum!
      const enterBtn = document.createElement('button');
      enterBtn.type = 'button';
      enterBtn.id = 'btnCityEnterMuseum3D';
      enterBtn.className = 'city-museum-enter-cta';
      enterBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V10"/><path d="M9 21V10"/><path d="M15 21V10"/><path d="M19 21V10"/><path d="M2 10l10-6 10 6z"/></svg><span>Bilim Müzesinin İçine Gir</span>`;
      const warmMuseum = () => {
        preloadMuseumInteriorModule().catch(() => {});
        preloadScientistPortraits();
      };
      enterBtn.addEventListener('pointerenter', warmMuseum, { once: true, passive: true });
      enterBtn.addEventListener('focus', warmMuseum, { once: true, passive: true });
      enterBtn.addEventListener('click', () => openMuseumInterior(null));
      listEl.appendChild(enterBtn);

      if (!filteredSci.length) {
        const emp = document.createElement('div');
        emp.className = 'city-sim-empty';
        emp.textContent = 'Aramaya uygun bilim insanı bulunamadı.';
        listEl.appendChild(emp);
      } else {
        const simsByCode = getSimByCodeMap();
        for (const sc of filteredSci) {
          const card = document.createElement('article');
          card.className = 'city-scientist-card';
          card.setAttribute('role', 'listitem');
          const linkedSim = simsByCode.get(sc.simCode);
          const tuaLink = TUA_LINKED_SCIENTISTS[sc.id];
          const pUri = getScientistPortraitUrl(sc.id) || '';
          card.innerHTML = `
            <div class="city-sci-head">
              <span class="city-sci-origin ${sc.origin}">${escapeHtml(sc.originLabel)}</span>
              <span class="city-sci-era">${escapeHtml(sc.era)}</span>
            </div>
            <div class="city-sci-profile">
              ${pUri ? `<img class="city-sci-avatar" src="${pUri}" alt="${escapeHtml(sc.name)}" loading="lazy" decoding="async" />` : ''}
              <div>
                <h3 class="city-sci-name">${escapeHtml(sc.name)}</h3>
                <div class="city-sci-field">${escapeHtml(sc.field)}</div>
              </div>
            </div>
            <p class="city-sci-summary">${escapeHtml(sc.summary)}</p>
            <div class="city-sci-highlight"><strong>Öne Çıkan Katkı:</strong> ${escapeHtml(sc.highlight)}</div>
            <div class="city-sci-actions">
              <button type="button" class="city-sci-gallery-btn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M6 21V10"/><path d="M12 21V10"/><path d="M18 21V10"/><path d="M2 10l10-6 10 6z"/></svg><span>Galeride Gör</span></button>
              ${linkedSim ? `<button type="button" class="city-sci-sim-btn">Deneyi Aç: ${escapeHtml(linkedSim.code)}</button>` : ''}
              ${tuaLink ? `<button type="button" class="city-sci-tua-btn" title="${escapeHtml(tuaLink.label)}">Uzay Ajansı</button>` : ''}
            </div>
          `;
          card.querySelector('.city-sci-gallery-btn')?.addEventListener('click', () => {
            openMuseumInterior(sc.id);
          });
          if (tuaLink) {
            card.querySelector('.city-sci-tua-btn')?.addEventListener('click', () => {
              openTuaMissionCenter(tuaLink.station);
            });
          }
          if (linkedSim) {
            card.querySelector('.city-sci-sim-btn')?.addEventListener('click', () => {
              markSimExplored(linkedSim);
              close();
              onSelectSim?.(linkedSim);
            });
          }
          listEl.appendChild(card);
        }
      }

      setDrawerOpen(true);
      return;
    }

    // SPECIAL DRAWER 3: TÜRKİYE YÜZYILI TEKNOLOJİ MERKEZİ
    if (city.kind === 'ty100') {
      drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
      const drawerSub = drawerEl.querySelector('.city-drawer-sub');
      const doneCount = ty100VisitedProjects.size;
      drawerSub.textContent = doneCount > 0
        ? `${doneCount}/${TY100_DRAWER_PROJECTS.length} proje incelendi · ${city.sub}`
        : city.sub;
      drawerSub.hidden = !drawerSub.textContent;
      if (searchWrap) searchWrap.style.display = '';
      if (searchInputEl) searchInputEl.placeholder = 'Proje, şehir veya fizik konusu ara...';

      if (unitsEl) {
        unitsEl.innerHTML = '';
        for (const [val, lbl] of TY100_DRAWER_CATEGORIES) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `city-unit-pill${activeUnitFilter === val ? ' active' : ''}`;
          b.textContent = lbl;
          b.addEventListener('click', () => {
            activeUnitFilter = val;
            renderDrawer();
          });
          unitsEl.appendChild(b);
        }
      }

      const q = searchQuery.trim().toLocaleLowerCase('tr');
      const filtered = TY100_DRAWER_PROJECTS.filter((proj) => {
        if (activeUnitFilter !== 'all' && proj.category !== activeUnitFilter) return false;
        if (!q) return true;
        const hay = `${proj.title} ${proj.categoryLabel} ${proj.location} ${proj.badge} ${proj.summary} ${proj.physics}`.toLocaleLowerCase('tr');
        return hay.includes(q);
      });

      listEl.innerHTML = '';
      const enterTyBtn = document.createElement('button');
      enterTyBtn.type = 'button';
      enterTyBtn.id = 'btnCityEnterTy1003D';
      enterTyBtn.className = 'city-ty100-enter-cta';
      enterTyBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/></svg><span>Teknoloji Merkezinin İçine Gir</span>`;
      const warmTy100 = () => { preloadTy100PavilionModule().catch(() => {}); };
      enterTyBtn.addEventListener('pointerenter', warmTy100, { once: true, passive: true });
      enterTyBtn.addEventListener('focus', warmTy100, { once: true, passive: true });
      enterTyBtn.addEventListener('click', () => openTy100Pavilion(null));
      listEl.appendChild(enterTyBtn);

      if (!filtered.length) {
        const emp = document.createElement('div');
        emp.className = 'city-sim-empty';
        emp.textContent = 'Aramaya uygun proje bulunamadı.';
        listEl.appendChild(emp);
      } else {
        const simsByCode = getSimByCodeMap();
        for (const proj of filtered) {
          const visited = ty100VisitedProjects.has(proj.id);
          const primarySim = proj.simCodes.map((code) => simsByCode.get(code)).find(Boolean);
          const simLabel = primarySim
            ? (typeof getCurriculumLabel === 'function' ? getCurriculumLabel(primarySim) : primarySim.code)
            : '';
          const card = document.createElement('article');
          card.className = `city-ty100-card${visited ? ' is-visited' : ''}`;
          card.setAttribute('role', 'listitem');
          card.style.setProperty('--proj-accent', proj.accent);
          card.innerHTML = `
            <div class="city-ty100-body">
              <div class="city-ty100-head">
                <span class="city-ty100-cat">${escapeHtml(proj.categoryLabel)}</span>
                <span class="city-ty100-loc">${escapeHtml(proj.location)}</span>
                ${visited ? '<span class="city-ty100-done" aria-label="İncelendi">✓</span>' : ''}
              </div>
              <h3 class="city-ty100-title">
                <button type="button" class="city-ty100-title-btn">${escapeHtml(proj.title)}</button>
              </h3>
              <span class="city-ty100-badge">${escapeHtml(proj.badge)}</span>
              <p class="city-ty100-summary">${escapeHtml(proj.summary)}</p>
              <div class="city-ty100-physics"><strong>Fizik Bağı:</strong> ${escapeHtml(proj.physics)}</div>
              <div class="city-ty100-actions">
                <button type="button" class="city-ty100-3d-btn">Maketi İncele</button>
                ${primarySim ? `<button type="button" class="city-ty100-sim-btn">Deneyi Aç: ${escapeHtml(simLabel)}</button>` : ''}
              </div>
            </div>
          `;
          card.querySelector('.city-ty100-title-btn')?.addEventListener('click', () => {
            openTy100Pavilion(proj.id);
          });
          card.querySelector('.city-ty100-3d-btn')?.addEventListener('click', () => {
            openTy100Pavilion(proj.id);
          });
          if (primarySim) {
            card.querySelector('.city-ty100-sim-btn')?.addEventListener('click', () => {
              markSimExplored(primarySim);
              close();
              onSelectSim?.(primarySim);
            });
          }
          listEl.appendChild(card);
        }
      }

      const tuaBridge = document.createElement('button');
      tuaBridge.type = 'button';
      tuaBridge.className = 'city-ty100-tua-bridge';
      tuaBridge.innerHTML = '<span>Türksat 6A & İMECE uzay görevleri için</span><strong>Uzay Ajansı →</strong>';
      tuaBridge.addEventListener('click', () => openTuaMissionCenter('missions'));
      listEl.appendChild(tuaBridge);

      setDrawerOpen(true);
      return;
    }

    if (searchWrap) searchWrap.style.display = '';
    if (searchInputEl) searchInputEl.placeholder = 'Bu kampüste deney ara…';
    drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
    const exploredSet = getCombinedExploredSet();
    const drawerTotal = getCitySims(activeCityId).length;
    const drawerExplored = getCityExploredCount(activeCityId, exploredSet);
    const drawerSub = drawerEl.querySelector('.city-drawer-sub');
    const baseShared = city.description || city.sub || '';
    const progressPrefix = drawerExplored > 0 && drawerTotal > 0 ? `${drawerExplored}/${drawerTotal} deney incelendi` : '';
    const subText = city.kind === 'shared'
      ? (progressPrefix ? `${progressPrefix} · ${baseShared}` : baseShared)
      : progressPrefix;
    drawerSub.textContent = subText;
    drawerSub.hidden = !subText;

    if (unitsEl) {
      const units = getCityUnits(activeCityId);
      const total = getCitySims(activeCityId).length;
      unitsEl.innerHTML = '';
      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = `city-unit-pill${activeUnitFilter === 'all' ? ' active' : ''}`;
      allBtn.textContent = `Tümü (${total})`;
      allBtn.addEventListener('click', () => {
        activeUnitFilter = 'all';
        renderDrawer();
      });
      unitsEl.appendChild(allBtn);

      for (const [unitName, count] of units) {
        const uBtn = document.createElement('button');
        uBtn.type = 'button';
        uBtn.className = `city-unit-pill${activeUnitFilter === unitName ? ' active' : ''}`;
        uBtn.textContent = `${unitName} (${count})`;
        uBtn.addEventListener('click', () => {
          activeUnitFilter = unitName;
          renderDrawer();
        });
        unitsEl.appendChild(uBtn);
      }
    }

    const sims = getFilteredDrawerSims(activeCityId);
    listEl.innerHTML = '';

    if (city.id === 'tua') {
      const enterTuaBtn = document.createElement('button');
      enterTuaBtn.type = 'button';
      enterTuaBtn.id = 'btnCityEnterTua3D';
      enterTuaBtn.className = 'city-tua-enter-cta';
      enterTuaBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(-22 12 12)"/><circle cx="19.2" cy="8.2" r="1.3" fill="currentColor" stroke="none"/></svg><span>Görev Kontrol Merkezine Gir</span>`;
      const warmTua = () => {
        preloadTuaMissionModule().catch(() => {});
      };
      enterTuaBtn.addEventListener('pointerenter', warmTua, { once: true, passive: true });
      enterTuaBtn.addEventListener('focus', warmTua, { once: true, passive: true });
      enterTuaBtn.addEventListener('click', () => openTuaMissionCenter('overview'));
      listEl.appendChild(enterTuaBtn);
    }

    if (!sims.length) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'city-sim-empty';
      emptyEl.textContent = 'Bu ünitede veya aramada deney bulunamadı.';
      listEl.appendChild(emptyEl);
    } else {
      for (const sim of sims) {
        const isExplored = exploredSet.has(String(sim.code));
        const item = document.createElement('button');
        item.type = 'button';
        item.className = isExplored ? 'city-sim-item is-explored' : 'city-sim-item';
        item.setAttribute('role', 'listitem');
        const label = typeof getCurriculumLabel === 'function' ? getCurriculumLabel(sim) : sim.code;
        item.innerHTML = `
          <div class="city-sim-meta">
            <span class="city-sim-code">${escapeHtml(label)}</span>
            <span class="city-sim-grade">${escapeHtml(sim.theme || '')}</span>
            ${isExplored ? '<span class="city-sim-done" aria-label="İncelendi">✓</span>' : ''}
          </div>
          <div class="city-sim-title">${escapeHtml(sim.title)}</div>
        `;
        item.addEventListener('click', () => {
          markSimExplored(sim);
          close();
          onSelectSim?.(sim);
        });
        listEl.appendChild(item);
      }
    }

    setDrawerOpen(true);
  }

  const WEATHER_WIND = { clear: 1, rain: 1.25, fog: 0.7, wind: 1.75 };
  const WEATHER_LABELS = { clear: 'Açık', rain: 'Yağmur', fog: 'Sis', wind: 'Rüzgâr' };

  function setWeatherMode(nextMode) {
    weatherMode = WEATHER_WIND[nextMode] ? nextMode : 'clear';
    cityStore.actions.setWeather(weatherMode);
    grid?.sync(weatherMode);
    egeCampus?.setWeatherVisuals?.(weatherMode);
    livingWorld?.setWeather?.(weatherMode);
    const wSummary = shellEl?.querySelector('#btnCityWeatherMenu > span:first-child');
    if (wSummary) wSummary.textContent = `Hava: ${WEATHER_LABELS[weatherMode] || 'Açık'}`;
    shellEl?.querySelectorAll('[data-weather-mode]').forEach((b) => {
      const act = b.dataset.weatherMode === weatherMode;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    syncStatusPill();
    renderSingleFrameIfPaused();
    return weatherMode;
  }

  function renderGlobalSearch() {
    if (!globalSearchInputEl || !globalSearchResultsEl) return;
    const q = (globalSearchInputEl.value || '').trim().toLocaleLowerCase('tr');
    if (!q) {
      globalSearchResultsEl.innerHTML = '';
      globalSearchResultsEl.classList.remove('open');
      globalSearchResultsEl.setAttribute('aria-hidden', 'true');
      return;
    }
    const all = typeof getSims === 'function' ? getSims() : [];
    const matches = all.filter((sim) => {
      const hay = `${sim.code} ${sim.title} ${sim.theme || ''} ${sim.grade}. sınıf`.toLocaleLowerCase('tr');
      return hay.includes(q);
    }).slice(0, 7);

    globalSearchResultsEl.innerHTML = '';
    if (!matches.length) {
      globalSearchResultsEl.innerHTML = '<div class="city-gs-empty">Eşleşen deney bulunamadı.</div>';
    } else {
      for (const sim of matches) {
        const city = CITY_DESTINATIONS_BY_GRADE.get(Number(sim.grade));
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'city-gs-item';
        row.innerHTML = `
          ${getCampusIconEmblem(city?.id || 'grade9', city?.accent || '#0ea5e9', 'sm')}
          <span class="city-gs-main">
            <strong>${escapeHtml(sim.title)}</strong>
            <small>${escapeHtml(sim.code)} · ${sim.grade}. Sınıf · ${escapeHtml(sim.theme || '')}</small>
          </span>
        `;
        row.addEventListener('click', () => {
          globalSearchInputEl.value = '';
          renderGlobalSearch();
          if (city) focusDistrict(city.id);
          markSimExplored(sim);
          close();
          onSelectSim?.(sim);
        });
        globalSearchResultsEl.appendChild(row);
      }
    }
    globalSearchResultsEl.classList.add('open');
    globalSearchResultsEl.setAttribute('aria-hidden', 'false');
  }

  function worldToMinimap(wx, wz, w, h) {
    const mx = ((wx + 260) / 590) * w;
    const my = ((wz + 240) / 460) * h;
    return [mx, my];
  }

  function renderMinimapBackground(w, h) {
    if (!minimapBgCanvas) minimapBgCanvas = document.createElement('canvas');
    if (minimapBgCanvas.width !== w || minimapBgCanvas.height !== h) {
      minimapBgCanvas.width = w;
      minimapBgCanvas.height = h;
    }
    const ctx = minimapBgCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = lightingMode === 'night' ? '#071324' : (lightingMode === 'dusk' ? '#1e2438' : '#164e63');
    ctx.fillRect(0, 0, w, h);

    // Fizik Boğazı strait band along the southern edge
    ctx.save();
    ctx.beginPath();
    for (let sx = -108; sx <= 108; sx += 12) {
      const sz = 99 + 3.2 * Math.sin(sx * 0.018);
      const [px, py] = worldToMinimap(sx, sz - 13, w, h);
      if (sx === -108) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let sx = 108; sx >= -108; sx -= 12) {
      const sz = 99 + 3.2 * Math.sin(sx * 0.018);
      const [px, py] = worldToMinimap(sx, sz + 13, w, h);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lightingMode === 'night' ? 'rgba(14, 116, 144, 0.58)' : 'rgba(56, 189, 248, 0.45)';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 2.6;
    const drawLine = (x1, z1, x2, z2) => {
      const [ax, ay] = worldToMinimap(x1, z1, w, h);
      const [bx, by] = worldToMinimap(x2, z2, w, h);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    };
    drawLine(-CITY_X, -CITY_Z, CITY_X, -CITY_Z);
    drawLine(-CITY_X, CITY_Z, CITY_X, CITY_Z);
    drawLine(-CITY_X, -CITY_Z, -CITY_X, CITY_Z);
    drawLine(CITY_X, -CITY_Z, CITY_X, CITY_Z);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
    ctx.lineWidth = 1.8;
    drawLine(-104, -50.5, 104, -50.5);
    drawLine(-104, 50.5, 104, 50.5);
    drawLine(-59, -78, -59, 78);
    drawLine(59, -78, 59, 78);
    drawLine(0, -44, 0, 82);

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 3.0;
    drawLine(0, 81, 0, 116);

    for (const c of CITY_DESTINATIONS) {
      const cw = c.campusW || CAMPUS_W;
      const cd = c.campusD || CAMPUS_D;
      const [x1, y1] = worldToMinimap(c.pos[0] - cw * 0.5, c.pos[2] - cd * 0.5, w, h);
      const [x2, y2] = worldToMinimap(c.pos[0] + cw * 0.5, c.pos[2] + cd * 0.5, w, h);
      ctx.fillStyle = activeCityId === c.id ? c.accent : 'rgba(241, 245, 249, 0.24)';
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = activeCityId === c.id ? 2 : 1.2;
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 7.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.shortLabel || `${c.grade}.S`, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
    }

    for (const s of stations) {
      const [x,y]=worldToMinimap(s.x,s.z,w,h);
      ctx.fillStyle='#78e2db';
      ctx.fillRect(x-3,y-3,6,6);
    }
    const [hx, hy] = worldToMinimap(0, 0, w, h);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(hx, hy, 4.0, 0, Math.PI * 2); ctx.fill();
  }

  function renderMinimap() {
    if (!minimapCtx || !minimapCanvasEl || !camera) return;
    if (!shellEl.classList.contains('show-minimap') && shellEl.dataset.hudMode !== 'walk') return;
    const ctx = minimapCtx;
    const w = minimapCanvasEl.width;
    const h = minimapCanvasEl.height;

    const bgKey = `${lightingMode}|${activeCityId || ''}|${w}x${h}`;
    if (bgKey !== minimapBgKey || !minimapBgCanvas) {
      minimapBgKey = bgKey;
      renderMinimapBackground(w, h);
    }
    ctx.drawImage(minimapBgCanvas, 0, 0);

    ctx.fillStyle = '#fbbf24';
    const egeLead = egeCampus?.getTrainLeadCar?.();
    if (egeLead) {
      const [tx, ty] = worldToMinimap(egeLead.position.x, egeLead.position.z, w, h);
      ctx.beginPath(); ctx.arc(tx, ty, 3.0, 0, Math.PI * 2); ctx.fill();
    }
    const observer = cameraRig?.getMode() === CAMERA_MODES.WALK ? cameraRig.getPlayer().pos : camera.position;
    const [cx, cy] = worldToMinimap(observer.x, observer.z, w, h);
    if(field?.route && cameraRig?.getMode()===CAMERA_MODES.WALK){
      const {x,z}=field.station();
      ctx.strokeStyle='#ffcb47';ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(cx,cy);
      for(const [wx,wz] of terrain?.path(observer.x,observer.z,x,z+14)||[])ctx.lineTo(...worldToMinimap(wx,wz,w,h));
      ctx.stroke();
    }
    const fwd = (pinProjVec || (pinProjVec = new THREE.Vector3())).set(0, 0, -1).applyQuaternion(camera.quaternion);
    const ang = Math.atan2(fwd.z, fwd.x);
    ctx.fillStyle = 'rgba(20, 184, 166, 0.30)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 15, ang - 0.42, ang + 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F6B63';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  function handleMinimapClick(ev) {
    if (!minimapCanvasEl || !webglReady || !camera) return;
    const rect = minimapCanvasEl.getBoundingClientRect();
    const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
    const nz = (ev.clientY - rect.top) / Math.max(1, rect.height);
    const wx = nx * 590 - 260;
    const wz = nz * 460 - 240;
    const i=stations.findIndex(s=>Math.hypot(s.x-wx,s.z-wz)<18);
    if(i>=0){field.open();field.select(i);return;}
    flyCameraTo([wx + 48, 56, wz + 72], [wx, 8.0, wz], 0.82, 24);
  }

  function setShortcutsOpen(next) {
    shortcutsOpen = Boolean(next);
    const modal = shellEl?.querySelector('#cityShortcutsModal');
    if (modal) modal.hidden = !shortcutsOpen;
  }

  function scheduleNextTourStep() {
    clearTimeout(tourTimer);
    if (!tourActive || tourPaused) return;
    const stops = getActiveTourStops();
    tourTimer = setTimeout(() => {
      if (!tourActive || tourPaused) return;
      goToTourStep((tourIndex + 1) % stops.length);
    }, 5500);
  }

  function syncTourUI() {
    const bar = shellEl?.querySelector('#cityTourBar');
    const btn = shellEl?.querySelector('#btnCityTour');
    if (btn) {
      btn.classList.toggle('active', tourActive);
      btn.setAttribute('aria-pressed', String(tourActive));
    }
    if (!bar) return;
    bar.hidden = !tourActive;
    if (!tourActive) return;
    const stops = getActiveTourStops();
    const stopItem = stops[tourIndex] || stops[0];
    const stepEl = bar.querySelector('#cityTourStep');
    const titleEl = bar.querySelector('#cityTourTitle');
    const descEl = bar.querySelector('#cityTourDesc');
    const pauseBtn = bar.querySelector('#btnTourPause');
    if (stepEl) stepEl.textContent = `${tourIndex + 1} / ${stops.length}`;
    if (titleEl) titleEl.textContent = stopItem.title;
    if (descEl) descEl.textContent = stopItem.desc;
    if (pauseBtn) pauseBtn.textContent = tourPaused ? 'Devam' : 'Duraklat';
    bar.querySelectorAll('[data-tour-route]').forEach((chip) => {
      const act = chip.dataset.tourRoute === activeTourRoute;
      chip.classList.toggle('active', act);
      chip.setAttribute('aria-pressed', String(act));
    });
  }

  function goToTourStep(idx) {
    const stops = getActiveTourStops();
    tourIndex = ((idx % stops.length) + stops.length) % stops.length;
    const stopItem = stops[tourIndex];
    const p = EGE_PRESETS[stopItem.preset];
    if (p) flyCameraTo([...p.pos], [...p.target], 1.15, p.fov);
    syncTourUI();
    scheduleNextTourStep();
  }

  function startCampusTour(routeId = activeTourRoute) {
    if (routeId && TOUR_ROUTES[routeId]) activeTourRoute = routeId;
    if (cleanView) setCleanView(false, { announce: false });
    if (activeCityId) {
      activeCityId = null;
      refreshCounts();
      renderDrawer();
    }
    tourActive = true;
    tourPaused = false;
    goToTourStep(0);
    const routeName = TOUR_ROUTES[activeTourRoute]?.label || 'Kampüs';
    hudShell?.announce(`${routeName} rehberli turu başlatıldı.`);
  }

  function stopCampusTour({ announce = true } = {}) {
    clearTimeout(tourTimer);
    tourTimer = 0;
    if (!tourActive) return;
    tourActive = false;
    tourPaused = false;
    syncTourUI();
    if (announce) hudShell?.announce('Kampüs turu durduruldu.');
  }

  function closeAllFloatingPopovers(except = '') {
    if (except !== 'campus') {
      const cm = shellEl?.querySelector('#cityCampusMenu');
      if (cm?.open) cm.open = false;
    }
    if (except !== 'quay') {
      const qm = shellEl?.querySelector('#quayMenu');
      if (qm && !qm.hidden) {
        qm.hidden = true;
        shellEl?.querySelector('#quayTools')?.setAttribute('aria-expanded', 'false');
      }
    }
    if (except !== 'time' && timePopoverOpen) {
      setTimePopoverOpen(false);
    }
    if (except !== 'tools') {
      const rail = shellEl?.querySelector('#cityLiveTools');
      const toolsBtn = shellEl?.querySelector('#btnCityMobileTools');
      if (rail?.classList.contains('mobile-open')) {
        rail.classList.remove('mobile-open');
        toolsBtn?.setAttribute('aria-expanded', 'false');
        toolsBtn?.classList.remove('active');
      }
    }
    if (except !== 'radial' && boardRadialOpen) {
      boardRadialOpen = false;
      const rad = shellEl?.querySelector('#cityBoardRadial');
      if (rad) rad.hidden = true;
      shellEl?.querySelector('[data-board-action="radial"]')?.setAttribute('aria-expanded', 'false');
    }
    if (except !== 'salons' && boardSalonsOpen) {
      boardSalonsOpen = false;
      const sal = shellEl?.querySelector('#cityBoardSalons');
      if (sal) sal.hidden = true;
      shellEl?.querySelector('[data-board-action="interiors"]')?.setAttribute('aria-expanded', 'false');
    }
  }

  function setSmartboardMode(next, { announce = true } = {}) {
    smartboardMode = Boolean(next);
    shellEl?.classList.toggle('smartboard-active', smartboardMode);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('smartboard-mode', smartboardMode);
    }
    for (const sel of ['#btnCityBoardMode', '#btnCityBoardModeQuay']) {
      const btn = shellEl?.querySelector(sel);
      if (!btn) continue;
      btn.classList.toggle('active', smartboardMode);
      btn.setAttribute('aria-pressed', String(smartboardMode));
    }
    closeAllFloatingPopovers('none');
    syncHudMode();
    if (announce) hudShell?.announce?.(smartboardMode ? 'Akıllı tahta modu açıldı.' : 'Akıllı tahta modu kapatıldı.');
    handleResize();
    requestAnimationFrame(() => syncDockLens(activeDockTab));
    return smartboardMode;
  }

  function dismissCinemaIntro(action = 'explore') {
    cinemaIntroSeen = true;
    cinemaIntroSeenStorage.write(true);
    const intro = shellEl?.querySelector('#cityCinemaIntro');
    if (intro && !intro.hidden) {
      if (prefersReducedMotion()) {
        intro.hidden = true;
      } else {
        intro.classList.add('is-leaving');
        setTimeout(() => {
          intro.hidden = true;
          intro.classList.remove('is-leaving');
        }, 260);
      }
    }
    if (action === 'classes') {
      const cm = shellEl?.querySelector('#cityCampusMenu');
      if (cm) cm.open = true;
      else focusDistrict('grade9');
    } else if (action === 'board') {
      setSmartboardMode(true);
    } else {
      requestAnimationFrame(() => syncDockLens(activeDockTab));
    }
  }

  function clampPopoverToViewport(el, margin = 12) {
    if (!el || typeof window === 'undefined') return;
    el.style.transform = '';
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const vw = window.innerWidth;
    let dx = 0;
    if (r.right > vw - margin) dx = (vw - margin) - r.right;
    else if (r.left < margin) dx = margin - r.left;
    if (Math.abs(dx) > 0.5) el.style.transform = `translateX(${dx.toFixed(1)}px)`;
  }

  function bindHudEvents() {
    const campusMenuEl = shellEl.querySelector('#cityCampusMenu');
    campusMenuEl.addEventListener('toggle', () => {
      const panel = campusMenuEl.querySelector('.city-campus-panel');
      if (campusMenuEl.open) {
        closeAllFloatingPopovers('campus');
        requestAnimationFrame(() => clampPopoverToViewport(panel));
      } else if (panel) {
        panel.style.transform = '';
      }
    });
    campusMenuEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !campusMenuEl.open) return;
      event.preventDefault();
      event.stopPropagation();
      campusMenuEl.open = false;
      campusMenuEl.querySelector('summary').focus();
    });
    shellEl.addEventListener('focusin', (event) => {
      if (!campusMenuEl.contains(event.target)) campusMenuEl.open = false;
    });
    shellEl.querySelector('#quayTools')?.addEventListener('click', () => {
      requestAnimationFrame(() => {
        const qm = shellEl?.querySelector('#quayMenu');
        if (qm && !qm.hidden) closeAllFloatingPopovers('quay');
      });
    });
    shellEl.querySelector('#fieldButton')?.addEventListener('click', () => {
      closeAllFloatingPopovers('none');
    });
    shellEl.querySelectorAll('[data-city-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (campusMenuEl) campusMenuEl.open = false;
        const target = btn.dataset.cityJump;
        if (target === 'overview') resetOverview();
        else focusDistrict(target);
      });
    });
    shellEl.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const quayMenuEl = shellEl.querySelector('#quayMenu');
        if (quayMenuEl && quayMenuEl.contains(btn)) {
          quayMenuEl.hidden = true;
          shellEl.querySelector('#quayTools')?.setAttribute('aria-expanded', 'false');
        }
        const m = btn.dataset.camMode;
        if (m === 'walk') enterWalkMode();
        else if (m === 'drone' || m === 'train' || m === 'boat') setFollowTarget(m);
        else exitWalkMode();
      });
    });
    shellEl.querySelectorAll('[data-cam-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopCampusTour({ announce: false });
        const p = EGE_PRESETS[btn.dataset.camPreset];
        if (p) flyCameraTo([...p.pos], [...p.target], 0.9, p.fov);
      });
    });
    shellEl.querySelectorAll('[data-weather-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const quayMenuEl = shellEl.querySelector('#quayMenu');
        if (quayMenuEl && quayMenuEl.contains(btn)) {
          quayMenuEl.hidden = true;
          shellEl.querySelector('#quayTools')?.setAttribute('aria-expanded', 'false');
        }
        setWeatherMode(btn.dataset.weatherMode || 'clear');
        ambientEngine?.playSelectChime?.();
      });
    });
    shellEl.querySelector('#btnCitySearchOrb')?.addEventListener('click', () => {
      globalSearchInputEl?.focus();
    });
    shellEl.addEventListener('pointermove', (ev) => {
      if (prefersReducedMotion()) return;
      const surf = ev.target?.closest?.('.lg-surface');
      if (!surf) return;
      const r = surf.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const mx = ((ev.clientX - r.left) / r.width) * 100;
      const my = ((ev.clientY - r.top) / r.height) * 100;
      surf.style.setProperty('--mx', `${mx.toFixed(1)}%`);
      surf.style.setProperty('--my', `${my.toFixed(1)}%`);
    }, { passive: true });
    shellEl.querySelector('#btnCityTimeDial')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = !timePopoverOpen;
      if (willOpen) closeAllFloatingPopovers('time');
      setTimePopoverOpen(willOpen);
      if (willOpen) requestAnimationFrame(() => clampPopoverToViewport(shellEl?.querySelector('#cityTimePopover')));
    });
    const dialSvg = shellEl.querySelector('#cityTimeDialSvg');
    if (dialSvg) {
      let dialDragging = false;
      const setHourFromPointer = (clientX, clientY) => {
        const rect = dialSvg.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
        const rawHour = (((deg - 90 + 360) % 360) / 360) * 24;
        const snapped = Math.round(rawHour * 4) / 4;
        applyTimeOfDay(snapped, { auto: false, persist: false });
      };
      dialSvg.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        dialDragging = true;
        dialSvg.setPointerCapture?.(ev.pointerId);
        dialSvg.classList.add('is-dragging');
        setHourFromPointer(ev.clientX, ev.clientY);
      });
      dialSvg.addEventListener('pointermove', (ev) => {
        if (!dialDragging) return;
        setHourFromPointer(ev.clientX, ev.clientY);
      });
      const endDialDrag = (ev) => {
        if (!dialDragging) return;
        dialDragging = false;
        dialSvg.classList.remove('is-dragging');
        if (dialSvg.hasPointerCapture?.(ev.pointerId)) dialSvg.releasePointerCapture(ev.pointerId);
      };
      dialSvg.addEventListener('pointerup', endDialDrag);
      dialSvg.addEventListener('pointercancel', endDialDrag);
      dialSvg.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          applyTimeOfDay(currentClockHour + 0.5, { auto: false, persist: false });
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          applyTimeOfDay(currentClockHour - 0.5, { auto: false, persist: false });
        }
      });
    }
    shellEl.querySelectorAll('[data-time-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pv = btn.dataset.timePreset;
        if (pv === 'auto') {
          const now = new Date();
          applyTimeOfDay(now.getHours() + now.getMinutes() / 60, { auto: true, persist: true });
        } else {
          applyTimeOfDay(Number(pv), { auto: false, persist: false });
        }
      });
    });
    shellEl.querySelectorAll('[data-portal-tab]').forEach((btn) => {
      const tabId = btn.dataset.portalTab;
      if (tabId === 'city') {
        btn.addEventListener('click', () => {
          syncDockLens('city');
          resetOverview();
        });
      } else {
        btn.addEventListener('click', () => {
          syncDockLens(tabId);
        });
      }
    });
    shellEl.querySelector('#btnCityDialContext')?.addEventListener('click', () => {
      setTimePopoverOpen(false);
      if (currentContextAction === 'kordon') {
        field?.open();
        if (field?.station) focusFieldStation(field.station());
      } else if (currentContextAction) {
        focusDistrict(currentContextAction);
      }
    });
    shellEl.querySelectorAll('[data-cinema-action]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        dismissCinemaIntro(btn.dataset.cinemaAction || 'explore');
      });
    });
    shellEl.querySelector('#cityCinemaIntro')?.addEventListener('click', (ev) => {
      if (ev.target?.id === 'cityCinemaIntro') dismissCinemaIntro('explore');
    });
    shellEl.querySelectorAll('[data-board-action]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.boardAction;
        if (act === 'radial') {
          const next = !boardRadialOpen;
          closeAllFloatingPopovers('radial');
          boardRadialOpen = next;
          const rad = shellEl?.querySelector('#cityBoardRadial');
          if (rad) rad.hidden = !next;
          btn.setAttribute('aria-expanded', String(next));
        } else if (act === 'interiors') {
          const next = !boardSalonsOpen;
          closeAllFloatingPopovers('salons');
          boardSalonsOpen = next;
          const sal = shellEl?.querySelector('#cityBoardSalons');
          if (sal) sal.hidden = !next;
          btn.setAttribute('aria-expanded', String(next));
        } else if (act === 'kordon') {
          closeAllFloatingPopovers('none');
          if (field?.visible) field.close();
          else field?.open();
        } else if (act === 'draw') {
          closeAllFloatingPopovers('none');
          boardOverlayCtrl?.toggle();
        } else if (act === 'clock') {
          const next = !timePopoverOpen;
          if (next) closeAllFloatingPopovers('time');
          setTimePopoverOpen(next);
        } else if (act === 'exit-board') {
          setSmartboardMode(false);
        } else if (act === '2d') {
          onBackToClassic?.();
        }
      });
    });
    shellEl.querySelectorAll('[data-radial-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllFloatingPopovers('none');
        const g = btn.dataset.radialGrade;
        if (g === 'overview') resetOverview();
        else focusDistrict(g);
      });
    });
    shellEl.querySelectorAll('[data-board-salon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllFloatingPopovers('none');
        openSpecialInterior(btn.dataset.boardSalon);
      });
    });
    shellEl.querySelector('#btnCityBoardModeQuay')?.addEventListener('click', () => {
      setSmartboardMode(!smartboardMode);
    });
    shellEl.querySelector('#cityStatusPill')?.addEventListener('click', () => {
      setQuestsPanelOpen(!questsPanelOpen);
    });
    shellEl.querySelectorAll('[data-portal-open]').forEach((btn) => {
      const id = btn.dataset.portalOpen;
      const warm = () => preloadSpecialInterior(id);
      btn.addEventListener('pointerenter', warm, { once: true, passive: true });
      btn.addEventListener('focus', warm, { once: true, passive: true });
      btn.addEventListener('click', () => {
        dismissCampusDrawer();
        openSpecialInterior(id);
      });
    });
    shellEl.querySelector('#btnCityResumeSim')?.addEventListener('click', (ev) => {
      const code = ev.currentTarget.dataset.simCode;
      const sim = code ? getSimByCodeMap().get(code) : getLastVisitedSimObject();
      if (!sim) return;
      markSimExplored(sim);
      onSelectSim?.(sim);
    });
    shellEl.querySelectorAll('[data-tour-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const quayMenuEl = shellEl.querySelector('#quayMenu');
        if (quayMenuEl && quayMenuEl.contains(btn)) {
          quayMenuEl.hidden = true;
          shellEl.querySelector('#quayTools')?.setAttribute('aria-expanded', 'false');
        }
        startCampusTour(btn.dataset.tourRoute || 'all');
      });
    });
    const sunSlider = shellEl.querySelector('#citySunHourSlider');
    sunSlider?.addEventListener('input', () => {
      const hr = Math.max(0, Math.min(23.75, Number(sunSlider.value) || 12));
      applyTimeOfDay(hr, { auto: false, persist: false });
    });
    shellEl.querySelector('#btnCitySunHourReset')?.addEventListener('click', () => {
      const now = new Date();
      applyTimeOfDay(now.getHours() + now.getMinutes() / 60, { auto: true, persist: true });
    });
    const dismissWelcome = () => {
      welcomeDismissed = true;
      welcomeDismissedStorage.write(true);
      const strip = shellEl?.querySelector('#cityWelcomeStrip');
      if (strip) strip.hidden = true;
    };
    shellEl.querySelector('#btnCityWelcomeClose')?.addEventListener('click', dismissWelcome);
    shellEl.querySelectorAll('[data-welcome-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.welcomeAction;
        dismissWelcome();
        if (action === 'classes') {
          if (campusMenuEl) campusMenuEl.open = true;
          else focusDistrict('grade9');
        } else if (action === 'tour') {
          startCampusTour('all');
        } else if (action === 'field') {
          field?.open();
          if (field?.station) focusFieldStation(field.station());
        }
      });
    });

    shellEl.querySelector('#btnCityPhysicsLayer')?.addEventListener('click', () => {
      setPhysicsLayer(!physicsLayerEnabled);
    });
    shellEl.querySelector('#btnCityToggleVectors')?.addEventListener('click', () => {
      setPhysicsLayer(!physicsLayerEnabled);
    });
    shellEl.querySelector('#btnCityNearestCard')?.addEventListener('click', () => {
      guideToNearestCard();
    });
    shellEl.querySelectorAll('[data-photo-light]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setLightingMode(btn.dataset.photoLight || 'day', { persist: false });
      });
    });
    shellEl.querySelector('#btnCitySound')?.addEventListener('click', () => {
      setAmbientEnabled(!ambientEnabled);
    });
    shellEl.querySelector('#btnCityQuests')?.addEventListener('click', () => {
      setQuestsPanelOpen(!questsPanelOpen);
    });
    shellEl.querySelector('#btnCityQuestsClose')?.addEventListener('click', () => {
      setQuestsPanelOpen(false);
    });
    shellEl.querySelector('#cityQuestList').onclick=e=>{
      const i=stations.findIndex(s=>s.id===e.target.dataset.experiment);
      if(i>=0){field.open();field.select(i);}
    };
    field = installFieldLab(shellEl,{
      storageWarning:(title,body)=>showGameToast(title,'',body),
      refreshLanguage:()=>{
        exhibits?.refreshLanguage();
        grid?.refreshLanguage?.();
        classroom?.refreshLanguage?.();
      },
      fullLab:(station,x,settings,y)=>{
        const code=station.simCode;
        const sim=getSimByCodeMap().get(code);
        if(!sim)return showGameToast('LABORATUVAR','Deney yüklenemedi',code);
        markSimExplored(sim);
        const transfer=createLabTransfer(station,x,settings,sim);
        onSelectSim?.(sim,{...transfer,stationId:station.id,title:station.name,
          reading:station.parameter+' · '+fieldNumber(x)+' '+station.unit+
            (station.secondary?' · '+station.secondary.label+' '+fieldNumber(settings.secondary)+' '+station.secondary.unit:'')+
            (y==null?'':' → '+fieldNumber(y)+' '+station.output)});
      },
      overlook:()=>{
        stopCampusTour({announce:false});
        exhibits?.cancel();
        flyCameraTo([181,135,309],[221,3,43],1.1,camera?.aspect<.85?53:37);
      },
      drive:()=>{
        if(!cameraRig)return;
        stopCampusTour({announce:false});
        exhibits?.cancel();
        cameraRig.moveTo(...(street?.driveSpawn() || [223.6,100,0]));
        if(cameraRig.getPlayer().vehicle===3 && !cameraRig.getPlayer().visible) shellEl.querySelector('#walkView').click();
        for(let n=0;n<3 && cameraRig.getPlayer().vehicle!==3;n++) shellEl.querySelector('#walkRide').click();
        field.settings.rate=1;
        field.find('time').value='1';
        canvasEl.focus({preventScroll:true});
        showGameToast('SÜRÜŞ DENEYİ','W ile hızlan, boşlukla frenle','2 m/s üzerinde frene bas ve durana kadar bırakma.');
      },
      ride:height=>{
        cameraRig?.flyTo([216,21,-121],[202,8,-154],42,0);
        field.settings.rate=1;field.find('time').value='1';
        exhibits?.ride(height,simulationTime);
      },
      room:done=>{
        exhibits?.room(done);
        flyCameraTo([221,9,-170],[221,8,-197],.9,34);
        showGameToast('BAŞARI ODAM',done.filter(Boolean).length+' / 16 madalya','Her tamamlanan deney için bir altın madalya.');
      },
      lab:()=>openSandboxLab('pendulum'),
      route:()=>{if(cameraRig?.getMode()!==CAMERA_MODES.WALK)enterWalkMode();},
      terrain:()=>terrain,
      path:(pos,s)=>terrain?.path(pos.x,pos.z,s.x,s.z+14),
      position:()=>cameraRig?.getMode()===CAMERA_MODES.WALK ? cameraRig.getPlayer().pos : controls?.target,
      campus:()=>CITY_DESTINATIONS,
      visit:id=>focusDistrict(id),
      hideQuests: () => {
        dismissCampusDrawer();
        setQuestsPanelOpen(false);
      },
      focus:s=>{stopCampusTour({announce:false});focusFieldStation(s);},
      walk:s=>{
        exhibits?.cancel();
        cameraRig?.moveTo(s.x,s.z+14);
        for(let n=0;n<3 && cameraRig?.getPlayer().vehicle;n++) shellEl.querySelector('#walkRide').click();
      },
      vectors:()=>setPhysicsLayer(!physicsLayerEnabled),
      complete:(id,trial)=>{questTracker.advanceQuest(id,1,{absolute:true});classroom.complete(id,trial);},
      run:(s,x,y)=>{
        focusFieldStation(s);
        exhibits?.start(s,x,y,simulationTime,field.settings);
        if(s.id!=='wind_power' || y>0) ambientEngine?.playStation?.(s,x,camera);
        if(s.id==='wind_power'){
          const wind=shellEl.querySelector('#cityWindSlider');
          wind.step='any';
          wind.value=x/(7.2*WEATHER_WIND[weatherMode]);
          wind.dispatchEvent(new Event('input'));
        }
        if (s.id==='wave_resonance') {
          const slider=shellEl.querySelector('#cityWaveFreqSlider');
          slider.value=x;
          slider.dispatchEvent(new Event('input'));
        }
      }
    });
    const daily = field.station();
    shellEl.querySelector('#cityDailyGo').onclick = () => {
      field.open();
      if (field.station() === daily) focusFieldStation(daily);
      else field.select(stations.indexOf(daily));
    };
    setLessonMode(lessonMode);
    shellEl.querySelector('#cityLearningMode').onchange=e=>setLessonMode(e.target.value==='lesson',true);
    classroom=installClassroom(field,()=>{
      const p=cameraRig?.getPlayer().pos;
      return p && cameraRig.getMode()===CAMERA_MODES.WALK ? [p.x,p.z] : null;
    });
    grid=installGrid(field,{wind:value=>{
      const slider=shellEl.querySelector('#cityWindSlider');
      slider.step='any';slider.value=value;
      slider.dispatchEvent(new Event('input'));
    },gravity:g=>cameraRig?.setGravity(g),weather:setWeatherMode,current:()=>weatherMode,light:mode=>setLightingMode(mode,{persist:false})});
    shellEl.querySelector('#cargo').onclick=()=>{
      if(lessonMode)return;
      const held=street?.isCarrying();
      const message=street?.toggleCargo(cameraRig, field?.settings?.gravity ?? 10)||'Şehir yükleniyor.';
      if(!held && street?.isCarrying()){
        const mass=10, height=4.327-3.62;
        const work=mass*field.settings.gravity*height;
        const result='10 kg × '+field.settings.gravity+' m/s² × 0,707 m = '+work.toFixed(2)+' J';
        field.record('Sandığı kaldırma işi',result,{scenario:'cargo',mass,height,gravity:field.settings.gravity,work});
        showGameToast('İŞ VE ENERJİ','Sandık kaldırıldı',result+' · Sabit yükseklikte yatay taşırken yer çekimi iş yapmaz.');
      } else showGameToast('KARGO','Liman → Köprü',message);
    };
    const brake = shellEl.querySelector('#walkBrake');
    const repair = shellEl.querySelector('#carRepair');
    repair.onclick = () => {
      if(cameraRig.repairCar()){
        repair.hidden = true;
        showGameToast('SERVİS','Gövde onarıldı','Yeni bir çarpışma deneyi yapabilirsin.');
      } else showGameToast('SERVİS','Önce aracı durdur','Frene basıp araç durduktan sonra tekrar dene.');
      canvasEl.focus({preventScroll:true});
    };
    brake.onpointerdown = event => {
      brake.setPointerCapture(event.pointerId);
      cameraRig?.setBrake(true);
      brake.setAttribute('aria-pressed','true');
    };
    brake.onlostpointercapture = brake.onpointercancel = brake.onpointerup = () => {
      cameraRig?.setBrake(false);
      brake.setAttribute('aria-pressed','false');
    };
    const view = shellEl.querySelector('#walkView');
    view.onclick = () => { view.textContent = cameraRig.toggleView() ? '1. kişi' : '3. kişi'; };
    shellEl.querySelector('#walkRide').onclick = e => {
      const vehicle = cameraRig.cycleVehicle();
      e.currentTarget.textContent = ['Yaya','Bisiklet','Scooter','Otomobil'][vehicle];
      if(minimapModeEl) minimapModeEl.textContent=vehicle?'SÜRÜŞ':'YÜRÜYÜŞ';
      shellEl.querySelector('#walkJump').hidden = !!vehicle;
      shellEl.querySelector('#cargo').hidden = !!vehicle;
      brake.hidden = !vehicle;
      repair.hidden = true;
      localStop=null;
      if(!vehicle)updateNearbyGatePrompt(cameraRig.getNearbyDestination());
      e.currentTarget.blur();
      view.textContent = '1. kişi';
    };
    shellEl.querySelector('#walkJump').onclick = () => cameraRig.leap();
    shellEl.querySelector('#walkColor').oninput = e => cameraRig.setColor(parseInt(e.target.value.slice(1),16));
    shellEl.querySelector('#btnCityTrainPov')?.addEventListener('click', () => {
      cameraRig?.toggleTrainView?.();
      syncModeHud(CAMERA_MODES.TRAIN);
    });
    shellEl.querySelector('#btnCityExitMode')?.addEventListener('click', () => {
      exitWalkMode();
    });
    shellEl.querySelector('#cityNearPrompt')?.addEventListener('click', () => {
      triggerNearbyGateAction();
    });
    shellEl.querySelector('#btnCityQuickWalk')?.addEventListener('click', () => {
      setQuestsPanelOpen(false);
      enterWalkMode();
    });
    shellEl.querySelector('#btnCityRocketLaunch')?.addEventListener('click', () => {
      if (!livingWorld) return;
      setLightingMode('night',{persist:false});
      livingWorld.triggerRocketLaunch();
      cameraRig?.addTrauma?.(0.32);
      ambientEngine?.playRocketIgnite?.();
      questTracker.advanceQuest('night_orbit', 1, { absolute: true });
      showGameToast('TÜRKİYE UZAY AJANSI', 'Roket Fırlatma Gösterisi Başladı!', 'TUA fırlatma rampasından yörüngeye tırmanışı izleyebilirsin.');
      if (EGE_PRESETS.tua && cameraRig?.getMode?.() === CAMERA_MODES.ORBIT) {
        flyCameraTo([...EGE_PRESETS.tua.pos], [49, 46, -176], 0.95, 28);
      }
    });

    // Live physics toy sliders
    const windSlider = shellEl.querySelector('#cityWindSlider');
    windSlider?.addEventListener('input', () => {
      const val = Number(windSlider.value);
      egeCampus?.setPhysicsControls?.({ windScale: val });
      field.find('windControl').value=val;
    });
    const waveFreqSlider = shellEl.querySelector('#cityWaveFreqSlider');
    waveFreqSlider?.addEventListener('input', () => {
      const val = parseFloat(waveFreqSlider.value) || 1;
      egeCampus?.setPhysicsControls?.({ waveFreq: val });
      const out = shellEl.querySelector('#cityWaveFreqReadout');
      if (out) out.textContent = `${val.toFixed(1)}×`;
    });
    const waveAmpSlider = shellEl.querySelector('#cityWaveAmpSlider');
    waveAmpSlider?.addEventListener('input', () => {
      const val = parseFloat(waveAmpSlider.value) || 1;
      egeCampus?.setPhysicsControls?.({ waveAmp: val });
      const out = shellEl.querySelector('#cityWaveAmpReadout');
      if (out) out.textContent = `${val.toFixed(1)}×`;
    });
    const trainSlider = shellEl.querySelector('#cityTrainSlider');
    const syncTrainSpeedUi = (val) => {
      if (trainSlider) trainSlider.value = String(val);
      const out = shellEl.querySelector('#cityTrainReadout');
      if (out) out.textContent = `${(14.5 * val).toFixed(1)} m/s`;
      shellEl.querySelectorAll('[data-phys-train-speed]').forEach((b) => {
        const active = Math.abs(parseFloat(b.dataset.physTrainSpeed) - val) < 0.12;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    };
    trainSlider?.addEventListener('input', () => {
      const val = parseFloat(trainSlider.value) || 0;
      egeCampus?.setPhysicsControls?.({ trainSpeed: val });
      syncTrainSpeedUi(val);
    });
    shellEl.querySelectorAll('[data-phys-train-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = parseFloat(btn.dataset.physTrainSpeed) || 1;
        egeCampus?.setPhysicsControls?.({ trainSpeed: val });
        syncTrainSpeedUi(val);
        ambientEngine?.playSelectChime?.();
      });
    });

    // Touch virtual joystick bindings for Walk / Drone modes
    const joyBase = shellEl.querySelector('#cityTouchJoy .ctj-base');
    const joyKnob = shellEl.querySelector('#cityTouchJoy .ctj-knob');
    if (joyBase && joyKnob) {
      let joyPtr = null;
      const updateJoy = (clientX, clientY) => {
        const r = joyBase.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const maxR = Math.max(18, r.width * 0.38);
        let dx = clientX - cx;
        let dy = clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        cameraRig?.setJoystick?.(dx / maxR, dy / maxR, true);
      };
      joyBase.addEventListener('pointerdown', (e) => {
        joyPtr = e.pointerId;
        joyBase.setPointerCapture?.(joyPtr);
        updateJoy(e.clientX, e.clientY);
      });
      joyBase.addEventListener('pointermove', (e) => {
        if (e.pointerId === joyPtr) updateJoy(e.clientX, e.clientY);
      });
      const releaseJoy = (e) => {
        if (e.pointerId !== joyPtr) return;
        joyPtr = null;
        joyKnob.style.transform = 'translate3d(0, 0, 0)';
        cameraRig?.setJoystick?.(0, 0, false);
      };
      joyBase.addEventListener('pointerup', releaseJoy);
      joyBase.addEventListener('pointercancel', releaseJoy);
      joyBase.addEventListener('lostpointercapture', releaseJoy);
    }

    questTracker.subscribe((_snap, evt) => {
      renderQuestsPanel();
      if (!lessonMode && evt?.type === 'quest_complete' && evt.quest) {
        ambientEngine?.playQuestComplete?.();
        cameraRig?.addTrauma?.(0.18);
        showGameToast(`GÖREV TAMAMLANDI · +${evt.quest.xp} XP`, evt.quest.title, evt.quest.desc);
      }
    });
    renderQuestsPanel();
    shellEl.querySelector('#btnCityTour')?.addEventListener('click', () => {
      if (tourActive) stopCampusTour();
      else startCampusTour();
    });
    shellEl.querySelector('#btnTourPrev')?.addEventListener('click', () => goToTourStep(tourIndex - 1));
    shellEl.querySelector('#btnTourNext')?.addEventListener('click', () => goToTourStep(tourIndex + 1));
    shellEl.querySelector('#btnTourPause')?.addEventListener('click', () => {
      tourPaused = !tourPaused;
      syncTourUI();
      if (tourPaused) clearTimeout(tourTimer);
      else scheduleNextTourStep();
    });
    shellEl.querySelector('#btnTourStop')?.addEventListener('click', () => stopCampusTour());
    shellEl.querySelector('#btnCityDrawOverlay')?.addEventListener('click', () => stopCampusTour({ announce: false }));
    shellEl.querySelector('#btnCityShortcuts')?.addEventListener('click', () => setShortcutsOpen(!shortcutsOpen));
    shellEl.querySelector('#btnCityShortcutsClose')?.addEventListener('click', () => setShortcutsOpen(false));
    shellEl.querySelector('#cityShortcutsModal')?.addEventListener('click', (ev) => {
      if (ev.target?.id === 'cityShortcutsModal') setShortcutsOpen(false);
    });

    shellEl.addEventListener('pointerdown', (ev) => {
      if (campusMenuEl && campusMenuEl.open && !campusMenuEl.contains(ev.target)) {
        campusMenuEl.open = false;
      }
    });


    const fsBtn = shellEl.querySelector('#btnCityFullscreen');
    if (fsBtn && typeof document !== 'undefined') {
      const targetEl = document.documentElement;
      const canFullscreen = Boolean(targetEl?.requestFullscreen || targetEl?.webkitRequestFullscreen);
      if (!canFullscreen) {
        fsBtn.hidden = true;
      } else {
        fsBtn.addEventListener('click', () => {
          const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
          try {
            const req = active
              ? (document.exitFullscreen?.() || document.webkitExitFullscreen?.())
              : (targetEl.requestFullscreen?.() || targetEl.webkitRequestFullscreen?.());
            req?.catch?.(() => {});
          } catch (_) {}
        });
        document.addEventListener('fullscreenchange', syncFullscreenBtn);
        document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);
        syncFullscreenBtn();
      }
    }
    shellEl.querySelector('#btnCityQuality')?.addEventListener('click', () => {
      const curIdx = QUALITY_ORDER.indexOf(getEffectiveQuality());
      const next = QUALITY_ORDER[(curIdx + 1) % QUALITY_ORDER.length];
      setQualityLevel(next, { persist: true });
    });
    shellEl.querySelector('#btnCityBoardMode')?.addEventListener('click', () => {
      setSmartboardMode(!smartboardMode);
    });
    shellEl.querySelector('#btnCityDrawOverlay')?.addEventListener('click', () => {
      boardOverlayCtrl?.toggle();
    });
    shellEl.querySelector('#btnCitySnapshot')?.addEventListener('click', () => {
      captureCitySnapshot();
    });
    shellEl.querySelector('#btnCityPhotoMode')?.addEventListener('click', () => {
      setPhotoMode(!photoMode);
    });
    shellEl.querySelector('#btnCityPhotoExit')?.addEventListener('click', () => {
      setPhotoMode(false);
    });
    shellEl.querySelector('#btnCityPhotoShoot')?.addEventListener('click', () => {
      captureCitySnapshot();
    });
    const photoFov = shellEl.querySelector('#cityPhotoFov');
    photoFov?.addEventListener('input', () => {
      const f = Math.max(16, Math.min(64, Number(photoFov.value) || 24));
      if (camera) {
        camera.fov = f;
        camera.updateProjectionMatrix();
      }
      const out = shellEl.querySelector('#cityPhotoFovVal');
      if (out) out.textContent = `${f}°`;
    });
    shellEl.querySelector('#cityPhotoStamp')?.addEventListener('change', (ev) => {
      photoWatermark = Boolean(ev.currentTarget.checked);
    });
    shellEl.querySelector('#btnCityCleanView')?.addEventListener('click', () => {
      setCleanView(!cleanView);
    });
    shellEl.querySelector('#btnCityExitClean')?.addEventListener('click', () => {
      setCleanView(false);
    });
    shellEl.querySelector('#btnCityMobileTools')?.addEventListener('click', (ev) => {
      const rail = shellEl.querySelector('#cityLiveTools');
      if (!rail) return;
      const open = rail.classList.toggle('mobile-open');
      ev.currentTarget.setAttribute('aria-expanded', String(open));
      ev.currentTarget.classList.toggle('active', open);
      if (open) closeAllFloatingPopovers('tools');
    });
    shellEl.querySelector('#cityMapToggle').onclick = (event) => {
      const shown = shellEl.classList.toggle('show-minimap');
      event.currentTarget.setAttribute('aria-pressed', String(shown));
      event.currentTarget.classList.toggle('active', shown);
    };
    minimapCanvasEl?.addEventListener('click', handleMinimapClick);
    deferredGlobalSearch = createDeferredScheduler(renderGlobalSearch);
    globalSearchInputEl?.addEventListener('input', () => deferredGlobalSearch.schedule());
    globalSearchInputEl?.addEventListener('focus', renderGlobalSearch);
    document.addEventListener('click', onDocumentClick);

    shellEl.querySelectorAll('[data-city-light-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setLightingMode(btn.dataset.cityLightBtn || 'day'));
    });

    shellEl.querySelector('#btnCityResetCam')?.addEventListener('click', () => resetOverview());
    shellEl.querySelector('#btnCityDiscovery')?.addEventListener('click', () => window.__openDiscoveryPage__?.());
    shellEl.querySelector('#citySwitchCampus')?.addEventListener('click', () => onOpenCampus?.());
    shellEl.querySelector('#btnCityBackClassic')?.addEventListener('click', () => onBackToClassic?.());

    shellEl.querySelector('.city-drawer-close')?.addEventListener('click', () => {
      activeCityId = null;
      refreshCounts();
      renderDrawer();
      hudShell?.restoreFocus();
    });

    const searchInput = shellEl.querySelector('#cityDrawerSearchInput');
    if (searchInput) {
      deferredDrawerRender = createDeferredScheduler(() => renderDrawer());
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value || '';
        cityStore.actions.setSearchQuery(searchQuery);
        deferredDrawerRender.schedule();
      });
    }

    window.addEventListener('keydown', onKeyDown);
  }

  function overviewPosition(aspect = shellEl.clientWidth / (shellEl.clientHeight || 1)) {
    return aspect < 0.85 ? [0, 355, 332] : DEFAULT_CAM_POS;
  }

  function overviewFov(aspect = shellEl.clientWidth / (shellEl.clientHeight || 1)) {
    // Keep the four faculties in view on tall screens.
    return Math.min(68, Math.max(EGE_PRESETS.genel.fov, 360 / Math.PI * Math.atan(0.29 / aspect)));
  }

  function resetOverview() {
    stopCampusTour({ announce: false });
    activeCityId = null;
    activeUnitFilter = 'all';
    refreshCounts();
    renderDrawer();
    syncDockLens('city');
    flyCameraTo(overviewPosition(), DEFAULT_CAM_TARGET, 0.82, overviewFov());
  }

  const SHORTCUT_TARGETS = {
    '1': 'grade9',
    '2': 'grade10',
    '3': 'grade11',
    '4': 'grade12',
    '5': 'museum',
    '6': 'sandbox',
    '7': 'tua',
    '8': 'ty100'
  };

  function onKeyDown(ev) {
    if (!openState || isAnyInteriorOpen()) return;
    const target = ev.target;
    if(shellEl.querySelector('#mapList')?.open)return;
    if(ev.key==='Escape' && !shellEl.querySelector('#quayMenu').hidden){
      shellEl.querySelector('#quayTools').click();
      return;
    }
    if (ev.key === 'Escape' && target === globalSearchInputEl) {
      globalSearchResultsEl?.classList.remove('open');
      globalSearchResultsEl?.setAttribute('aria-hidden', 'true');
      globalSearchInputEl.blur();
      return;
    }
    if (ev.key === 'Escape' && field?.visible) { field.close(); return; }
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

    if (ev.key === 'Escape') {
      const intro = shellEl?.querySelector('#cityCinemaIntro');
      if (intro && !intro.hidden) {
        dismissCinemaIntro('explore');
        return;
      }
      if (boardRadialOpen || boardSalonsOpen) {
        closeAllFloatingPopovers('none');
        return;
      }
      if (shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }
      if (timePopoverOpen) {
        setTimePopoverOpen(false);
        return;
      }
      const openToolsRail = shellEl?.querySelector('#cityLiveTools.mobile-open');
      if (openToolsRail) {
        openToolsRail.classList.remove('mobile-open');
        const tBtn = shellEl?.querySelector('#btnCityMobileTools');
        tBtn?.setAttribute('aria-expanded', 'false');
        tBtn?.classList.remove('active');
        return;
      }
      if (photoMode) {
        setPhotoMode(false);
        return;
      }
      if (questsPanelOpen) {
        setQuestsPanelOpen(false);
        return;
      }
      if (cameraRig && cameraRig.getMode() !== CAMERA_MODES.ORBIT) {
        exitWalkMode();
        return;
      }
      if (timePopoverOpen) {
        setTimePopoverOpen(false);
        return;
      }
      if (tourActive) {
        stopCampusTour();
        return;
      }
      if (globalSearchResultsEl?.classList.contains('open')) {
        globalSearchResultsEl.classList.remove('open');
        globalSearchResultsEl.setAttribute('aria-hidden', 'true');
        return;
      }
      if (boardOverlayCtrl?.isActive()) {
        boardOverlayCtrl.setActive(false);
        return;
      }
      if (cleanView) {
        setCleanView(false);
        return;
      }
      if (activeCityId) {
        activeCityId = null;
        refreshCounts();
        renderDrawer();
      } else if (rootEl?.classList.contains('interior-only')) {
        const anyOpen = Boolean(
          museumInteriorCtrl?.isOpen?.() ||
          tuaMissionCtrl?.isOpen?.() ||
          sandboxLabCtrl?.isOpen?.() ||
          ty100PavilionCtrl?.isOpen?.()
        );
        if (!anyOpen) {
          const goSchool = returnToSchool;
          close();
          if (goSchool) onOpenCampus?.();
          else onBackToClassic?.();
        }
      }
      return;
    }
    if (ev.key === '?') {
      ev.preventDefault();
      setShortcutsOpen(!shortcutsOpen);
      return;
    }
    if (ev.key === '/') {
      ev.preventDefault();
      if (cleanView) setCleanView(false, { announce: false });
      globalSearchInputEl?.focus();
      globalSearchInputEl?.select?.();
      return;
    }
    if (SHORTCUT_TARGETS[ev.key]) {
      if (cleanView) setCleanView(false, { announce: false });
      focusDistrict(SHORTCUT_TARGETS[ev.key]);
      return;
    }
    const lower = String(ev.key || '').toLowerCase();
    if (lower === 'r') {
      resetOverview();
    } else if (lower === 'f') {
      const fsBtn = shellEl?.querySelector('#btnCityFullscreen');
      if (fsBtn && !fsBtn.hidden) fsBtn.click();
    } else if (lower === 'g') {
      const idx = LIGHTING_CYCLE.indexOf(lightingMode);
      setLightingMode(LIGHTING_CYCLE[(idx + 1) % LIGHTING_CYCLE.length], { persist: true });
    } else if (lower === 'q') {
      const idx = QUALITY_ORDER.indexOf(getEffectiveQuality());
      setQualityLevel(QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length], { persist: true });
    } else if (lower === 'h') {
      setCleanView(!cleanView);
    } else if (lower === 't') {
      if (tourActive) stopCampusTour();
      else startCampusTour();
    } else if (lower === 'v') {
      if (cameraRig?.getMode?.() === CAMERA_MODES.WALK) exitWalkMode();
      else enterWalkMode();
    } else if (lower === 'm') {
      if (cameraRig?.getMode?.() === CAMERA_MODES.TRAIN) exitWalkMode();
      else setFollowTarget('train');
    } else if (lower === 'p') {
      setPhotoMode(!photoMode);
    } else if (lower === 'l') {
      setPhysicsLayer(!physicsLayerEnabled);
    } else if (lower === 'e' && (cameraRig?.getMode?.() === CAMERA_MODES.WALK || cameraRig?.getMode?.() === CAMERA_MODES.DRONE)) {
      triggerNearbyGateAction();
    }
  }

  // --------------------------------------------------------------------------
  // EGE XVII THREE.JS WEBGL CAMPUS
  // --------------------------------------------------------------------------

  function initWebGL() {
    if (webglReady || webglFailed) return;
    THREE = getThree();
    if (!THREE || !canvasEl) {
      showFallback();
      return;
    }

    try {
      sceneGeneration += 1;
      deviceProfile = detectDevicePerfProfile();
      shellEl?.classList.toggle('is-touch-device', deviceProfile.isTouch);
      shellEl?.classList.toggle('is-compact-device', deviceProfile.isPhone || deviceProfile.isTablet);
      renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: !deviceProfile.isPhone,
        powerPreference: 'high-performance'
      });
      const initialQuality = getEffectiveQuality();
      const initialMeta = QUALITY_META[initialQuality];
      if (!qualityLevel) qualityLevel = initialQuality;
      syncQualityBtn();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initialMeta.maxDpr));
      renderer.shadowMap.enabled = initialMeta.shadowsEnabled;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#8ec3e4');
      camera = new THREE.PerspectiveCamera(overviewFov(), 16 / 10, 0.8, 2800);
      camera.position.set(...overviewPosition());

      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, canvasEl);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.maxPolarAngle = Math.PI * 0.486;
        controls.minPolarAngle = 0.14;
        controls.minDistance = 24;
        controls.maxDistance = 1250;
        controls.target.set(...DEFAULT_CAM_TARGET);
        controls.update();
      }

      raycaster = new THREE.Raycaster();
      clock = new THREE.Clock();

      // Multi-pass HDR Selective Bloom + ACES + FXAA/MSAA Post-Composer
      try {
        postComposer = createCityPostComposer(THREE, renderer, scene, camera);
        postComposer.setLightingMode(lightingMode);
        syncPostComposerState();
      } catch (_) {
        postComposer = null;
      }

      // Cinemachine-style Camera Rig (Arc Fly-Bys, Walk, Drone, Monorail, Boat, Gamepad)
      cameraRig = createCityCameraRig(THREE, {
        camera,
        controls,
        canvasEl,
        destinations: CITY_DESTINATIONS,
        getCampus: () => egeCampus,
        prefersReducedMotion,
        onModeChange: (nextMode) => syncModeHud(nextMode),
        onNearbyChange: (dest) => updateNearbyGatePrompt(dest),
        onFootstep: (sprint) => ambientEngine?.playFootstep?.(sprint),
        onWalkVisit: (_dest, count) => {
          questTracker.advanceQuest('campus_walker', count, { absolute: true });
        }
      });

      // Living World: GPU Rain, Breeze, Clouds, Seagulls, Electric Shuttles, Rockets & Collectibles
      const worldBase = (typeof document !== 'undefined' && document.baseURI) || window.location?.href || 'http://localhost/';
      livingWorld = createCityLivingWorld(THREE, {
        scene,
        destinations: CITY_DESTINATIONS,
        baseUrl: worldBase,
        initialCollectedIds: questTracker.getSnapshot().collectedCards,
        onCollectCard: (card, count, total) => {
          questTracker.recordCardCollected(card);
          ambientEngine?.playCollectCard?.();
          cameraRig?.addTrauma?.(0.20);
          showGameToast(`BİLİM KARTI (${count}/${total}) · +45 XP`, card.title, card.fact);
        }
      });
      livingWorld.setWeather(weatherMode);
      livingWorld.setLighting(lightingMode);
      livingWorld.setQuality(initialQuality);

      // Live 3D Physics Vector Layer & Monorail Laser Photogate Speed Trap
      physicsLayerCtrl = createCityPhysicsLayer(THREE, {
        scene,
        onPhotogateMeasure: ({ dtSec, speedMs, centripetalMs2, spanM }) => {
          ambientEngine?.playSelectChime?.();
          const acTxt = Number.isFinite(centripetalMs2) ? ` · aᶜ = ${centripetalMs2} m/s²` : '';
          showGameToast(
            'MONORAY LAZER FOTOKAPI ÖLÇÜMÜ',
            `v = ${spanM} m / ${dtSec} s = ${speedMs} m/s`,
            `Geçiş süresi Δt = ${dtSec} s (${(speedMs * 3.6).toFixed(1)} km/sa)${acTxt}.`
          );
          field.record('Monoray',spanM+' m / '+dtSec+' s = '+speedMs+' m/s');
          questTracker.advanceQuest('monorail_ride', 1, { absolute: true });
        }
      });
      physicsLayerCtrl.setEnabled(physicsLayerEnabled);
      refreshCounts();

      const glbLoaded = [];
      if (typeof window !== 'undefined') {
        window.__cityGLB__ = {
          load: (url, opts) => loadCityGLB(THREE, url, opts),
          attach: (group, url, opts) => attachOptionalGLB(THREE, group, url, opts),
          loadedModels: glbLoaded,
          defaultDecoderPaths: DEFAULT_GLB_DECODER_PATHS,
          setDecoderPaths: setGLBDecoderPaths,
          getDecoderPaths: getGLBDecoderPaths,
          enableDefaultLocalDecoders: enableDefaultLocalGLBDecoders,
          registerDecoders: registerGLBExtensionDecoders,
          inspectExtensions: inspectGLBExtensions,
          probeDecoders: probeLocalGLBDecoders,
          getInstancingStats: () => egeCampus?.getStats?.() || null
        };
      }
      const initScene = scene;
      const initGen = sceneGeneration;
      const loadCampusScene = async () => {
        const isFileProtocol = typeof window !== 'undefined' && window.location?.protocol === 'file:';
        if (isFileProtocol) {
          const fileErr = new Error('file:// protokolünde GLB yüklenemez');
          if (typeof window !== 'undefined' && window.__cityGLB__) window.__cityGLB__.lastError = fileErr.message;
          setCampusStatus('file');
          return;
        }
        setCampusStatus('loading');
        try {
          const base = (typeof document !== 'undefined' && document.baseURI) || window.location?.href || 'http://localhost/';
          const urlOf = (rel) => new URL(rel, base).href;
          const activeQuality = getEffectiveQuality();
          const built = await createEgeCampusScene(THREE, {
            scene: initScene,
            renderer,
            camera,
            glbUrl: urlOf(`assets/models/ege9_lite.glb?v=${CAMPUS_ASSET_REVISION}`),
            quality: activeQuality,
            onNearDetailReady: () => {
              if (scene === initScene && sceneGeneration === initGen) renderSingleFrameIfPaused();
            },
            onProgress: (info) => {
              if (scene === initScene && sceneGeneration === initGen) updateCampusProgress(info);
            }
          });
          if (!scene || scene !== initScene || sceneGeneration !== initGen) {
            built?.dispose?.();
            return;
          }
          egeCampus = built;
          terrain = campusMap(THREE, built.root, cityWalls(CITY_DESTINATIONS));
          cameraRig.setTerrain(terrain);
          if (openState) mountQuay();
          if (lessonMode && field.visible && openState && !activeCityId && cameraRig.getMode() === CAMERA_MODES.ORBIT) {
            focusFieldStation(field.station());
          }
          if (shellEl.querySelector('#fieldLab').hidden && !prefersReducedMotion() && openState && cameraRig.getMode() === CAMERA_MODES.ORBIT && !activeCityId) {
            camera.position.set(-48, 214, 486);
            flyCameraTo(overviewPosition(), DEFAULT_CAM_TARGET, 2.4, overviewFov());
          }
          const latestQuality = getEffectiveQuality();
          if (built.getQuality && built.getQuality() !== latestQuality) { built.setQuality(latestQuality); }
          glbLoaded.push('ege9_lite.glb');
          if (typeof window !== 'undefined' && window.__cityGLB__) window.__cityGLB__.lastError = null;
          egeCampus.setMood(lightingMode, true);
          egeCampus.setWeatherVisuals?.(weatherMode);
          setCampusStatus(null);
          if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
          renderSingleFrameIfPaused();
        } catch (err) {
          console.error('Kampüs sahnesi yüklenemedi:', err);
          if (!scene || scene !== initScene || sceneGeneration !== initGen) return;
          const msg = err?.message || 'Bilinmeyen yükleme hatası';
          if (typeof window !== 'undefined' && window.__cityGLB__) window.__cityGLB__.lastError = msg;
          setCampusStatus('error', msg, loadCampusScene);
        }
      };
      void loadCampusScene();

      canvasEl.addEventListener('pointerdown', onCanvasPointerDown);
      canvasEl.addEventListener('pointermove', onCanvasPointerMove, { passive: true });
      canvasEl.addEventListener('pointerup', onCanvasPointerUp, { passive: true });
      canvasEl.addEventListener('pointerleave', onCanvasPointerLeave, { passive: true });
      canvasEl.addEventListener('webglcontextlost', onCanvasContextLost);
      canvasEl.addEventListener('webglcontextrestored', onCanvasContextRestored);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(handleResize);
        resizeObs.observe(shellEl);
      } else {
        window.addEventListener('resize', onWindowResize, { passive: true });
      }

      webglReady = true;
      handleResize();
    } catch (err) {
      console.warn('WebGL City init failed:', err);
      showFallback();
    }
  }

  function setCampusStatus(state, detail = '', onRetry = null) {
    if (!shellEl) return;
    const existing = shellEl.querySelector('.city-fallback[data-city-status]');
    const poster = shellEl.querySelector('.city-loading-preview');
    if (poster) {
      poster.hidden = state !== 'loading' || lightingMode !== 'day';
      if (!poster.hidden && !poster.hasAttribute('src')) poster.src = poster.dataset.src;
    }
    if (!state) {
      existing?.remove?.();
      return;
    }
    const el = existing || document.createElement('div');
    el.className = 'city-fallback';
    el.dataset.cityStatus = state;
    el.innerHTML = '';
    const h3 = document.createElement('h3');
    const p = document.createElement('p');
    if (state === 'loading') {
      h3.textContent = 'Kampüs Yükleniyor…';
      p.textContent = 'Ege XX kampüs modeli indiriliyor…';
      const track = document.createElement('div');
      track.className = 'city-load-progress is-indeterminate';
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-label', 'Kampüs yükleme durumu');
      const fill = document.createElement('div');
      fill.className = 'city-load-bar-fill';
      track.appendChild(fill);
      const meta = document.createElement('span');
      meta.className = 'city-load-meta';
      meta.textContent = 'Bağlantı kuruluyor…';
      el.append(h3, p, track, meta);
    } else {
      h3.textContent = state === 'file' ? 'Yerel Sunucu Gerekli' : 'Kampüs Yüklenemedi';
      p.textContent = state === 'file'
        ? 'Tarayıcı güvenliği doğrudan dosya açılışında (file://) kampüs modelini engeller. Klasördeki Fizik-Stüdyo.command dosyasına çift tıklayarak açın.'
        : `Model dosyası yüklenirken sorun oluştu (${detail}). Sayfayı yenileyebilir veya deney listesine dönebilirsiniz.`;
      el.appendChild(h3);
      el.appendChild(p);
      if (onRetry && state === 'error') {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.textContent = 'Tekrar Dene';
        retryBtn.style.marginRight = '8px';
        retryBtn.addEventListener('click', () => onRetry());
        el.appendChild(retryBtn);
      }
      if (typeof onBackToClassic === 'function') {
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.textContent = 'Deney Listesi';
        backBtn.addEventListener('click', () => onBackToClassic());
        el.appendChild(backBtn);
      }
    }
    if (!existing) shellEl.appendChild(el);
  }

  function updateCampusProgress(info) {
    if (!shellEl || !info) return;
    const el = shellEl.querySelector('.city-fallback[data-city-status="loading"]');
    if (!el) return;
    const p = el.querySelector('p');
    const track = el.querySelector('.city-load-progress');
    const fill = el.querySelector('.city-load-bar-fill');
    const meta = el.querySelector('.city-load-meta');
    const fmtMb = (b) => (b / 1048576).toFixed(1).replace('.', ',');
    if (info.phase === 'parse') {
      if (p) p.textContent = 'Sahne ve dokular hazırlanıyor…';
      track?.classList.remove('is-indeterminate');
      track?.setAttribute('aria-valuenow', '100');
      if (fill) fill.style.width = '100%';
      if (meta) meta.textContent = info.total ? `%100 · ${fmtMb(info.total)} MB` : '%100';
      return;
    }
    if (typeof info.percent === 'number') {
      track?.classList.remove('is-indeterminate');
      track?.setAttribute('aria-valuenow', String(info.percent));
      if (fill) fill.style.width = `${info.percent}%`;
      if (meta) meta.textContent = `%${info.percent} · ${fmtMb(info.loaded)} / ${fmtMb(info.total)} MB`;
    } else if (info.loaded > 0) {
      track?.classList.add('is-indeterminate');
      if (meta) meta.textContent = `${fmtMb(info.loaded)} MB indirildi…`;
    }
  }

  function showFallback() {
    setCampusStatus(null);
    webglFailed = true;
    if (!shellEl || shellEl.querySelector('.city-fallback')) return;
    const fb = document.createElement('div');
    fb.className = 'city-fallback';
    fb.innerHTML = `
      <h3>Görünüm Başlatılamadı</h3>
      <p>Yukarıdaki sınıf çubuğundan tüm ${getSims?.()?.length || 193} deneye erişebilir veya deney listesine dönebilirsiniz.</p>
    `;
    shellEl.appendChild(fb);
  }

  function applyLighting(mode, instant = true) {
    if (egeCampus) {
      egeCampus.setMood(mode, instant || prefersReducedMotion());
    } else if (scene) {
      const bgHex = mode === 'night' ? '#0c162b' : (mode === 'dusk' ? '#c97e63' : '#8ec3e4');
      scene.background = new THREE.Color(bgHex);
    }
    livingWorld?.setLighting?.(mode);
    syncPostComposerState();

  }

  function syncLightingBtns() {
    if (!shellEl) return;
    shellEl.setAttribute('data-city-light', lightingMode);
    shellEl.querySelectorAll('[data-city-light-btn]').forEach((b) => {
      const act = b.dataset.cityLightBtn === lightingPref;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
  }

  function setLightingMode(mode, { persist = true, fromClock = false } = {}) {
    if (!LIGHTING_PREFS.has(mode)) return lightingMode;
    const prev = lightingMode;
    lightingPref = mode;
    lightingMode = mode === 'auto' ? resolveAutoLightingMode() : mode;
    if (persist) lightModeStorage.write(lightingPref);
    if (!fromClock) {
      if (mode === 'auto') {
        const now = new Date();
        currentClockHour = now.getHours() + now.getMinutes() / 60;
        clockIsAuto = true;
      } else {
        currentClockHour = mode === 'night' ? 22.5 : (mode === 'dusk' ? 18.5 : 12.5);
        clockIsAuto = false;
      }
      syncClockUI();
    }
    syncLightingBtns();
    if (webglReady) {
      applyLighting(lightingMode, prev === lightingMode || isDrawingPaused);
      renderSingleFrameIfPaused();
    }
    return lightingMode;
  }

  function flyCameraTo(targetPosArr, lookTargetArr, duration = 0.82, targetFov = null) {
    if (!webglReady || !camera || !controls) return;
    exhibits?.cancel();
    if (cameraRig) {
      cameraRig.flyTo(targetPosArr, lookTargetArr, targetFov, duration);
      ambientEngine?.playCameraWhoosh?.();
      return;
    }
    if (prefersReducedMotion()) {
      camera.position.set(...targetPosArr);
      controls.target.set(...lookTargetArr);
      if (Number.isFinite(targetFov)) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      controls.update();
      return;
    }
    camTween.active = true;
    if (!camTween.startPos) camTween.startPos = new THREE.Vector3();
    if (!camTween.endPos) camTween.endPos = new THREE.Vector3();
    if (!camTween.startTarget) camTween.startTarget = new THREE.Vector3();
    if (!camTween.endTarget) camTween.endTarget = new THREE.Vector3();
    camTween.startPos.copy(camera.position);
    camTween.endPos.set(targetPosArr[0], targetPosArr[1], targetPosArr[2]);
    camTween.startTarget.copy(controls.target);
    camTween.endTarget.set(lookTargetArr[0], lookTargetArr[1], lookTargetArr[2]);
    camTween.startFov = camera.fov;
    camTween.endFov = Number.isFinite(targetFov) ? targetFov : camera.fov;
    camTween.dur = Number.isFinite(duration) && duration > 0 ? duration : 0.82;
    camTween.t = 0;
  }

  function focusDistrict(cityId) {
    stopCampusTour({ announce: false });
    if (typeof cityId === 'string' && cityId.startsWith('preset:')) {
      const preset = EGE_PRESETS[cityId.slice(7)];
      if (!preset) return;
      activeCityId = null;
      activeUnitFilter = 'all';
      refreshCounts();
      renderDrawer();
      flyCameraTo([...preset.pos], [...preset.target], 0.82, preset.fov);
      return;
    }
    const city = CITY_DESTINATIONS_BY_ID.get(cityId);
    if (!city) return;
    activeCityId = cityId;
    activeUnitFilter = 'all';
    searchQuery = '';
    shellEl?.classList.remove('city-clean-view');
    const searchInput = shellEl?.querySelector('#cityDrawerSearchInput');
    if (searchInput) searchInput.value = '';
    refreshCounts();
    renderDrawer();
    if (['museum', 'tua', 'ty100', 'sandbox'].includes(cityId)) syncDockLens(cityId);
    const simList = drawerEl?.querySelector('.city-sim-list');
    if (simList) simList.scrollTop = 0;

    if (city.preset && EGE_PRESETS[city.preset]) {
      const preset = EGE_PRESETS[city.preset];
      flyCameraTo([...preset.pos], [...preset.target], 0.82, preset.fov);
      return;
    }
    const [px, , pz] = city.pos;
    const [ox, oy, oz] = city.camOffset;
    flyCameraTo([px + ox, oy, pz + oz], [px, 2.2, pz]);
  }

  // --------------------------------------------------------------------------
  // POINTER INTERACTION (RAYCASTING)
  // --------------------------------------------------------------------------

  function pickSceneTarget(ev) {
    if (!webglReady || !raycaster || !camera || !canvasEl || !egeCampus) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);
    const landmark = egeCampus.pickFromRay
      ? egeCampus.pickFromRay(raycaster)
      : null;
    return landmark ? { type: 'egeLandmark', landmark } : null;
  }

  function positionHoverTip(clientX, clientY) {
    if (!hoverTipEl || !shellEl || clientX === null || clientY === null) return;
    const rect = shellEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const tipW = hoverTipEl.offsetWidth || 180;
    const tipH = hoverTipEl.offsetHeight || 48;
    let tx = clientX - rect.left + 16;
    let ty = clientY - rect.top + 14;
    if (tx + tipW > rect.width - 10) tx = clientX - rect.left - tipW - 14;
    if (ty + tipH > rect.height - 10) ty = clientY - rect.top - tipH - 12;
    tx = Math.max(8, tx);
    ty = Math.max(8, ty);
    hoverTipEl.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`;
  }

  function setHoveredTarget(landmark, clientX = null, clientY = null) {
    const nextCityId = landmark?.cityId || null;
    const nextKey = landmark ? (landmark.cityId || landmark.preset || landmark.title) : null;
    if (hoveredCityId && hoveredCityId !== nextCityId) {
      pinEls.get(hoveredCityId)?.classList.remove('is-hovered');
    }
    if (nextCityId && nextCityId !== hoveredCityId) {
      pinEls.get(nextCityId)?.classList.add('is-hovered');
    }
    const prevHoveredKey = hoveredLandmarkKey;
    hoveredCityId = nextCityId;
    hoveredLandmark = landmark || null;
    egeCampus?.setHoveredLandmark?.(landmark || null);
    if (landmark && nextKey && nextKey !== prevHoveredKey) {
      ambientEngine?.playHoverTick?.();
    }
    if (livingWorld) {
      const hlDest = nextCityId ? CITY_DESTINATIONS_BY_ID.get(nextCityId) : null;
      const presetTarget = !hlDest && landmark?.preset && EGE_PRESETS[landmark.preset]?.target;
      const hlPos = hlDest?.pos || presetTarget || null;
      livingWorld.setHighlightTarget(hlPos, hlDest?.accentHex || 0x38bdf8);
    }
    if (!hoverTipEl) {
      hoveredLandmarkKey = nextKey;
      return;
    }
    if (!landmark) {
      hoveredLandmarkKey = null;
      hoverTipEl.classList.remove('visible');
      hoverTipEl.setAttribute('aria-hidden', 'true');
      return;
    }
    if (nextKey !== hoveredLandmarkKey) {
      hoveredLandmarkKey = nextKey;
      if (hoverTipEyebrowEl) hoverTipEyebrowEl.textContent = landmark.eyebrow || '';
      if (hoverTipTitleEl) hoverTipTitleEl.textContent = landmark.title || '';
    }
    positionHoverTip(clientX, clientY);
    hoverTipEl.classList.add('visible');
    hoverTipEl.setAttribute('aria-hidden', 'false');
  }

  function onCanvasPointerLeave() {
    setHoveredTarget(null);
    if (canvasEl) canvasEl.style.cursor = 'grab';
  }

  function onCanvasPointerDown(ev) {
    ptrDownX = ev.clientX;
    ptrDownY = ev.clientY;
    ptrMoved = false;
    camTween.active = false;
    cameraRig?.cancelTransition?.();
    if (tourActive && !tourPaused) {
      tourPaused = true;
      clearTimeout(tourTimer);
      syncTourUI();
    }
  }

  function onCanvasPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) {
      ptrMoved = true;
    }
    if (ev.buttons > 0) {
      if (hoveredLandmark) setHoveredTarget(null);
      if (canvasEl) canvasEl.style.cursor = 'grabbing';
      return;
    }
    if (hoveredLandmark) positionHoverTip(ev.clientX, ev.clientY);
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastHoverPickAt < 65) return;
    lastHoverPickAt = now;
    const picked = pickSceneTarget(ev);
    const lm = picked?.type === 'egeLandmark' ? picked.landmark : null;
    setHoveredTarget(lm, ev.clientX, ev.clientY);
    if (canvasEl) canvasEl.style.cursor = lm ? 'pointer' : 'grab';
  }

  function onCanvasPointerUp(ev) {
    if (ptrMoved) return;
    if (livingWorld && raycaster && camera && canvasEl) {
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width && rect.height) {
        raycaster.setFromCamera({
          x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
        }, camera);
        const collected = livingWorld.pickCollectible(raycaster);
        if (collected) return;
        const index = exhibits?.pick(raycaster);
        if (index != null) { field.open();field.select(index);return; }
      }
    }
    const picked = pickSceneTarget(ev);
    if (!picked || picked.type !== 'egeLandmark') return;
    ambientEngine?.playSelectChime?.();
    const lm = picked.landmark;
    if (lm.cityId === 'museum' && activeCityId === 'museum') {
      openMuseumInterior(null);
    } else if (lm.cityId === 'tua' && activeCityId === 'tua') {
      openTuaMissionCenter('overview');
    } else if (lm.cityId === 'sandbox' && activeCityId === 'sandbox') {
      openSandboxLab('pendulum');
    } else if (lm.cityId === 'ty100' && activeCityId === 'ty100' && drawerEl?.classList.contains('open')) {
      openTy100Pavilion(null);
    } else if (lm.cityId) {
      focusDistrict(lm.cityId);
    } else if (lm.preset && EGE_PRESETS[lm.preset]) {
      const p = EGE_PRESETS[lm.preset];
      flyCameraTo([...p.pos], [...p.target], 0.82, p.fov);
    }
  }

  function onCanvasContextLost(ev) {
    ev.preventDefault();
    stop();
  }

  function onCanvasContextRestored() {
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
    applyLighting(lightingMode, true);
    if (isDrawingPaused) renderSingleFrameIfPaused();
    else resumeLoopIfAllowed();
  }

  // --------------------------------------------------------------------------
  // ANIMATION LOOP & 3D->2D LABEL PROJECTION
  // --------------------------------------------------------------------------

  function handleResize() {
    if (!webglReady || !shellEl || !renderer || !camera) return;
    const w = shellEl.clientWidth || window.innerWidth;
    const h = shellEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    if (Math.abs(camera.fov - overviewFov(camera.aspect)) < 0.01 && !field?.visible && !activeCityId) {
      const prior = overviewPosition(camera.aspect);
      if (camera.position.distanceToSquared(new THREE.Vector3(...prior)) < 1) {
        camera.position.set(...overviewPosition(w / h));
        controls?.update();
      }
      camera.fov = overviewFov(w / h);
    }
    viewportW = w;
    viewportH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    boardOverlayCtrl?.resize();
    renderer.setSize(w, h, false);
    postComposer?.setSize?.(w, h, renderer.getPixelRatio());
    syncDockLens(activeDockTab);
    renderSingleFrameIfPaused();
  }

  function updateProjectedPins() {
    if (!webglReady || !camera || !shellEl) return;
    const w = viewportW || (viewportW = shellEl.clientWidth);
    const h = viewportH || (viewportH = shellEl.clientHeight);
    if (!w || !h) return;

    // Leave generous vertical room for the 3D scene with LG-3 minimal top-right HUD.
    const pinMinY = 74;
    const occupied = [];
    const pinWidth = w <= 680 ? 82 : 144;
    const rightPanelOpen = w > 900 && (
      Boolean(activeCityId)
      || questsPanelOpen
      || Boolean(shellEl.querySelector('#fieldLab:not([hidden])'))
    );
    const maxPinX = rightPanelOpen ? Math.max(pinWidth, w - 418) : (w - pinWidth / 2);
    const proj = pinProjVec || (pinProjVec = new THREE.Vector3());
    for (const c of CITY_DESTINATIONS) {
      const pin = pinEls.get(c.id);
      if (!pin) continue;
      let prev = pinCache.get(c.id);
      if (!prev) {
        prev = { x: -9999, y: -9999, vis: false, op: '' };
        pinCache.set(c.id, prev);
        pin.style.left = '0px';
        pin.style.top = '0px';
      }
      proj.set(c.pos[0], c.labelY, c.pos[2]).project(camera);
      const sy = (-proj.y * 0.5 + 0.5) * h;
      const sx = (proj.x * 0.5 + 0.5) * w;
      const visible = proj.z > -1 && proj.z < 1 && sy >= pinMinY && sy < h - 108 &&
        sx >= pinWidth / 2 && sx <= maxPinX &&
        !occupied.some(p => Math.abs(sx - p.x) < pinWidth && Math.abs(sy - p.y) < 54);
      if (visible) occupied.push({ x:sx, y:sy });
      if (prev.vis !== visible) pin.hidden = !visible;
      if (!visible) {
        if (prev.vis) {
          pin.style.opacity = '0';
          pin.style.pointerEvents = 'none';
          prev.vis = false;
          prev.op = '0';
        }
        continue;
      }
      const isDimmed = Boolean(activeCityId && activeCityId !== c.id);
      pin.classList.toggle('is-dimmed', isDimmed);
      if (Math.abs(sx - prev.x) >= 0.5 || Math.abs(sy - prev.y) >= 0.5) {
        pin.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        prev.x = sx;
        prev.y = sy;
      }
      const targetOp = isDimmed ? '0.46' : '1';
      if (!prev.vis || prev.op !== targetOp) {
        pin.style.opacity = targetOp;
        pin.style.pointerEvents = 'auto';
        prev.vis = true;
        prev.op = targetOp;
      }
    }
  }

  let lastMinimapFrame = -Infinity;

  const stopMeter = createStopMeter();
  let simulationTime = 0;
  function animate(now = performance.now()) {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);

    const frameSeconds = clock.getDelta();
    const wallDt = Math.min(frameSeconds, 0.1);
    const dt = field.settings.classPaused ? 0 : wallDt * field.settings.rate + field.settings.step;
    field.settings.step = 0;
    simulationTime += dt;
    const elapsed = simulationTime;
    const reduced = prefersReducedMotion();

    if (cameraRig) {
      cameraRig.setRoadConditions?.(field.settings.friction);
      cameraRig.update(wallDt, elapsed, dt);
      const driverState=cameraRig.getPlayer();
      const contact=driverState.contact;
      if(contact && contact!==lastContact && driverState.active && driverState.vehicle===3){
        lastContact=contact;
        if(elapsed-contactAt>.45){
          contactAt=elapsed;
          const value=fieldNumber(contact.from,1)+' → '+fieldNumber(contact.to,1)+' m/s · |Δp| = '+fieldNumber(contact.deltaP,1)+' N·s · ΔK = '+fieldNumber(contact.deltaK/1000,2)+' kJ';
          field.record(fieldText('field.impactLog'),value,{scenario:'impact',...contact});
          showGameToast(fieldText('field.impact'),fieldText('field.impactLog'),value);
        }
      }
      const stopResult = stopMeter(driverState,field.settings,elapsed);
      const readout=shellEl.querySelector('#brakeTelemetry'),live=stopMeter.live;
      readout.hidden=!live;
      if(live)readout.textContent='Sürat '+Math.abs(cameraRig.getPlayer().speed).toFixed(1)+' m/s · İvme '+live.acceleration.toFixed(2)+' m/s² · Yol '+live.distance.toFixed(2)+' m · Teorik duruş '+live.theory.toFixed(2)+' m · Anlık fark '+live.difference.toFixed(2)+' m';
      if(stopResult) {
        if(stopResult.cancelled) showGameToast('FREN DENEYİ','Ölçüm kesildi','Düz bir hat seç ve durana kadar freni basılı tut.');
        else {
          const record = stopResult.speed.toFixed(1)+' m/s · '+stopResult.distance.toFixed(2)+' m · '+stopResult.seconds.toFixed(2)+' s';
          field.record(fieldText('field.roadLog'),record+' · μ = '+stopResult.friction.toFixed(2)+' · Teorik '+stopResult.theory.toFixed(2)+' m',
            {scenario:'brake',simCode:stations.find(s=>s.id==='race').simCode,weather:weatherMode,...stopResult});
          showGameToast('FREN DENEYİ',record,'Teorik mesafe '+stopResult.theory.toFixed(2)+' m. Defterden laboratuvara aktarabilirsin.');
        }
      }
      frameExperiment();
      const economical=getEffectiveQuality()==='low'||perfGuard.dprTier===2;
      exhibits?.update(camera,elapsed,field.settings,reduced,lessonMode,economical);
      street?.update(cameraRig,elapsed,dt,grid.power,reduced,classroom.peers(dt),camera,lessonMode,economical,lightingMode === 'night',weatherMode === 'rain');
    } else {
      if (camTween.active && camera && controls) {
        camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
        const ease = 1 - Math.pow(1 - camTween.t, 3);
        camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
        controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
        if (Math.abs(camTween.endFov - camTween.startFov) > 0.001) {
          camera.fov = camTween.startFov + (camTween.endFov - camTween.startFov) * ease;
          camera.updateProjectionMatrix();
        }
        if (camTween.t >= 1) camTween.active = false;
      }
      if (controls) controls.update();
    }

    const baseWind = WEATHER_WIND[weatherMode] || 1;
    const phys = egeCampus?.getPhysicsControls?.();
    const effWind = Math.min(25/7.2,baseWind * (phys?.windScale ?? 1));

    if (egeCampus) {
      const closeToQuay = camera.position.x > 153 && camera.position.y < 85;
      egeCampus.focusShadowTarget(closeToQuay ? camera.position : null,closeToQuay ? 74 : 238);
      egeCampus.setSunHour(field.settings.hour);
      if (dt > 0) {
        grid.step(dt,elapsed,egeCampus.getWindTelemetry(),lightingMode);
        egeCampus.stepScene(elapsed, baseWind, grid.power,field.settings.density,field.settings.direction);
      }
      egeCampus.applyMood(reduced ? 1 : 1 - Math.exp(-5 * wallDt));
      egeCampus.updateFlagFacing(camera);
    }

    if (livingWorld) {
      livingWorld.update(dt, elapsed, { camera, windEff: effWind*field.settings.direction, reduced });
      const activeMode = cameraRig?.getMode?.();
      if (!lessonMode && (activeMode === CAMERA_MODES.WALK || activeMode === CAMERA_MODES.DRONE)) {
        livingWorld.checkProximityCollect(activeMode === CAMERA_MODES.WALK ? cameraRig.getPlayer().pos : camera.position);
      }
    }
    if (physicsLayerCtrl) {
      physicsLayerCtrl.update(dt, elapsed, { campus: egeCampus, windEff: effWind, direction: field.settings.direction, gravity: field.settings.gravity, reduced });
    }

    if (ambientEngine && camera) {
      const trainTel = egeCampus?.getTrainTelemetry?.();
      if (cameraRig) ambientEngine.updateDriving?.(cameraRig.getPlayer(),dt,reduced);
      ambientEngine.updateSpatial({
        camPos: camera.position,
        trainPos: trainTel?.pos || null,
        trainSpeedMs: trainTel?.speedMs ?? 14.5,
        windEff: effWind,
        weatherMode,
        lightingMode,
        temp: field.settings.temp,
        dt
      });
    }

    if (now - lastTelemetryUiAt >= 250 && egeCampus) {
      lastTelemetryUiAt = now;
      updateCoast?.(camera, lightingMode === 'night', weatherMode === 'rain',grid.power,field.settings.angle);
      updateStreetPrompt();
      field.sample(elapsed,egeCampus.getTrainTelemetry().speedMs);
      const liveWindTel = egeCampus.getWindTelemetry?.();
      syncStatusPill(liveWindTel);
      if (questsPanelOpen) {
        const windOut = shellEl?.querySelector('#cityWindReadout');
        if (windOut && liveWindTel) windOut.textContent = `${liveWindTel.windMs} m/s · ${liveWindTel.totalMw} MW`;
      }
      if (physicsLayerEnabled) {
        const liveEl = shellEl?.querySelector('#cityPhysicsLiveStats');
        const tr = egeCampus.getTrainTelemetry?.();
        if (liveEl && tr?.pos) {
          const ac = tr.acceleration.toFixed(2).replace('.', ',');
          const trap = physicsLayerCtrl?.getTrapStats?.();
          const trapSuffix = trap?.lastDtSec ? ` · Δt: ${String(trap.lastDtSec).replace('.', ',')} s` : '';
          liveEl.textContent = `v: ${String(tr.speedMs).replace('.', ',')} m/s · aᶜ: ${ac} m/s²${trapSuffix}`;
        }
      }
      const activeMode = cameraRig?.getMode?.();
      if (activeMode === CAMERA_MODES.TRAIN || activeMode === CAMERA_MODES.WALK) {
        const subEl = shellEl?.querySelector('#cityModeHudSub');
        if (subEl) {
          if (activeMode === CAMERA_MODES.TRAIN) {
            const tr = egeCampus.getTrainTelemetry?.();
            const kmh = tr ? (tr.speedMs * 3.6).toFixed(1) : '52.2';
            const wt = egeCampus.getWindTelemetry?.();
            subEl.textContent = `Sürat: ${tr?.speedMs ?? 14.5} m/s (${kmh} km/sa) · Hat: ${Math.round(tr?.trackLength || 840)} m · Türbin: ${wt?.totalMw ?? 8.5} MW`;
          } else if (cameraRig.getPlayer().vehicle) {
            const driver = cameraRig.getPlayer();
            const dent = driver.vehicle===3 ? Math.max(...driver.damage.map(zone=>zone.depth)) : 0;
            const repair = shellEl.querySelector('#carRepair');
            repair.hidden = !dent;
            if(dent) repair.textContent='Onar · '+Math.max(1,Math.round(dent*100))+' cm';
            const state = driver.impact > 0.4 ? 'Temas' : driver.slip > 0.22 ? 'Kayma' : driver.braking ? 'Fren' : driver.speed < -0.1 ? 'Geri' : 'İleri';
            const stopping = brakingDistance(driver.speed,field.settings.gravity*field.settings.friction);
            subEl.textContent = state+' · '+Math.abs(driver.speed * 3.6).toFixed(1)+' km/sa · Teorik fren '+stopping.toFixed(1)+' m';
            shellEl.querySelector('#cityModeHudTitle').textContent = 'SÜRÜŞ · W/S Gaz ve geri · A/D Direksiyon';
          } else {
            shellEl.querySelector('#cityModeHudTitle').textContent = 'YÜRÜYÜŞ MODU';
            const ws = cameraRig.getWalkStats?.();
            const fwd = (pinProjVec || (pinProjVec = new THREE.Vector3())).set(0, 0, -1).applyQuaternion(camera.quaternion);
            const deg = ((Math.atan2(fwd.x, -fwd.z) * 180) / Math.PI + 360) % 360;
            const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
            const compass = dirs[Math.round(deg / 45) % 8];
            subEl.textContent = `Pusula: ${compass} (${Math.round(deg)}°) · Yürünen: ${ws?.movedMeters || 0} m · WASD yürür, E kapıdan girer`;
          }
        }
      }
    }

    // Bidirectional adaptive GPU pixel-ratio guard with hysteresis
    if (renderer) {
      perfGuard.frames += 1;
      perfGuard.accumDt += Math.min(frameSeconds, 0.5);
      if (perfGuard.frames >= 90 || perfGuard.accumDt >= 2.5) {
        const avgMs = (perfGuard.accumDt / perfGuard.frames) * 1000;
        perfGuard.frames = 0;
        perfGuard.accumDt = 0;
        const qCap = QUALITY_META[getEffectiveQuality()]?.maxDpr || deviceProfile?.maxDpr || 1.5;
        const baseMaxDpr = Math.min(window.devicePixelRatio || 1, qCap);
        if (avgMs > 28 && perfGuard.dprTier < 2) {
          perfGuard.dprTier += 1;
          perfGuard.goodStreak = 0;
        } else if (avgMs < 18 && perfGuard.dprTier > 0) {
          perfGuard.goodStreak += 1;
          if (perfGuard.goodStreak >= 3) {
            perfGuard.dprTier -= 1;
            perfGuard.goodStreak = 0;
          }
        } else {
          perfGuard.goodStreak = 0;
        }
        const tierDpr = perfGuard.dprTier === 0 ? baseMaxDpr : baseMaxDpr * (perfGuard.dprTier === 1 ? .85 : .70);
        cityStore.meta.transient.fps = avgMs > 0 ? Math.round(1000 / avgMs) : 60;
        cityStore.meta.transient.dpr = tierDpr;
        cityStore.actions.setFxTier(perfGuard.dprTier >= 1 || getEffectiveQuality()!=='high' ? 'lite' : 'full');
        syncPostComposerState();
        if (Math.abs(renderer.getPixelRatio() - tierDpr) > 0.05) {
          renderer.setPixelRatio(tierDpr);
          handleResize();
        }
      }
    }

    renderCityFrame();
    if (egeCampus && shellEl?.querySelector('.city-fallback[data-city-status="loading"]')) setCampusStatus(null);
    updateProjectedPins();
    if (now - lastMinimapFrame >= (getEffectiveQuality()==='low'?120:50) || minimapBgKey !== `${lightingMode}|${activeCityId || ''}|${minimapCanvasEl?.width}x${minimapCanvasEl?.height}`) {
      lastMinimapFrame = now;
      renderMinimap();
    }
  }

  // --------------------------------------------------------------------------
  // PUBLIC LIFECYCLE API
  // --------------------------------------------------------------------------

  let cityThreeSeq = 0;

  function releaseResources(root, sharedAtlas) {
    const disposedGeos = new Set();
    const disposedMats = new Set();
    const disposedTextures = new Set([sharedAtlas]);
    root.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose?.();
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose?.();
      }
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of materials) {
        if (!material || disposedMats.has(material)) continue;
        disposedMats.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture && value.dispose && !disposedTextures.has(value)) {
            disposedTextures.add(value);
            value.dispose();
          }
        }
        material.dispose?.();
      }
    });
  }

  function mountQuay() {
    if (!scene || !egeCampus || quayRoot) return;
    quayRoot = new THREE.Group();
    quayRoot.name = 'Bilim Kordonu';
    scene.add(quayRoot);
    exhibits = createExhibits(THREE, quayRoot);
    street = createStreet(THREE, quayRoot);
    updateCoast = createCoast(THREE, quayRoot, egeCampus.coastPlants);
    egeCampus.setPhysicsControls?.({ windScale: Number(shellEl.querySelector('#cityWindSlider').value) });
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
  }

  function releaseQuay() {
    if (!quayRoot) return;
    cameraRig?.setDynamicObstacles?.([]);
    quayRoot.removeFromParent();
    // Campus foliage and the coast borrow the same atlas across visits.
    releaseResources(quayRoot, egeCampus?.coastPlants?.atlas);
    renderer?.renderLists?.dispose?.();
    quayRoot = exhibits = street = updateCoast = null;
  }

  function open(opts = {}) {
    const seq = ++cityThreeSeq;
    const isInteriorOnly = Boolean(opts?.interiorOnly);
    ensureMounted({ interiorOnly: isInteriorOnly });
    if (!rootEl) return;
    rootEl.classList.toggle('interior-only', isInteriorOnly);
    rootEl.classList.remove('hidden');
    rootEl.setAttribute('aria-hidden', 'false');
    openState = true;
    if (isInteriorOnly) {
      cityStore.actions.setOpen(true);
      return;
    }
    if(lessonMode && !field.visible) field.open();
    if (lightingPref === 'auto') setLightingMode('auto', { persist: false });
    cityStore.actions.setOpen(true);
    syncHudMode();
    questTracker.syncInteriorPassportProgress();
    renderQuestsPanel();
    refreshCounts();
    syncAmbientPlayback();
    syncClockUI();
    requestAnimationFrame(() => syncDockLens(activeDockTab));
    if (!webglReady && !webglFailed) {
      if (getThree()) {
        initWebGL();
      } else {
        ensureThree().then(() => {
          if (seq !== cityThreeSeq || !openState || webglReady || webglFailed) return;
          initWebGL();
          if (isDrawingPaused) renderSingleFrameIfPaused();
          else resumeLoopIfAllowed();
        });
      }
    } else if (webglReady) {
      mountQuay();
      handleResize();
      if (lessonMode && !activeCityId && cameraRig?.getMode() === CAMERA_MODES.ORBIT) focusFieldStation(field.station());
    }
    if (isDrawingPaused) renderSingleFrameIfPaused();
    else resumeLoopIfAllowed();
  }

  function stop() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      stop();
      ambientEngine?.setPlaying?.(false);
    } else {
      resumeLoopIfAllowed();
      syncAmbientPlayback();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  function close(keepSession = false) {
    returnToSchool = false;
    field?.close();
    if (keepSession!==true) classroom?.leave();
    setHoveredTarget(null);
    setCleanView(false, { announce: false });
    ambientEngine?.setPlaying?.(false);
    closeOtherInteriors('');
    openState = false;
    cityStore.actions.setOpen(false);
    syncHudMode(false);
    stop();
    releaseQuay();
    if (rootEl) {
      rootEl.classList.remove('interior-only');
      rootEl.classList.add('hidden');
      rootEl.setAttribute('aria-hidden', 'true');
    }
    hideInteriorStatus();
  }

  function syncFullscreenBtn() {
    const fsBtn = shellEl?.querySelector('#btnCityFullscreen');
    const active = typeof document !== 'undefined' && Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (fsBtn) {
      fsBtn.classList.toggle('active', active);
      fsBtn.setAttribute('aria-pressed', String(active));
      fsBtn.textContent = active ? 'Tam Ekrandan Çık' : 'Tam Ekran';
    }
    if (webglReady) handleResize();
  }

  function isOpen() {
    return openState;
  }

  function dispose() {
    sceneGeneration += 1;
    close();
    deferredGlobalSearch?.cancel?.();
    deferredDrawerRender?.cancel?.();
    hudShell?.dispose?.();
    hudShell = null;
    cityStore.actions.destroy();
    ambientEngine?.dispose?.();
    ambientEngine = null;
    cameraRig?.dispose?.();
    cameraRig = null;
    livingWorld?.dispose?.();
    livingWorld = null;
    physicsLayerCtrl?.dispose?.();
    physicsLayerCtrl = null;
    postComposer?.dispose?.();
    postComposer = null;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
    boardOverlayCtrl?.dispose();
    boardOverlayCtrl = null;
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onWindowResize);
    window.removeEventListener('pagehide', onPageHide);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('fullscreenchange', syncFullscreenBtn);
      document.removeEventListener('webkitfullscreenchange', syncFullscreenBtn);
    }
    if (resizeObs) resizeObs.disconnect();
    clearTimeout(tourTimer);
    museumInteriorCtrl?.dispose?.();
    museumInteriorCtrl = null;
    tuaMissionCtrl?.dispose?.();
    tuaMissionCtrl = null;
    sandboxLabCtrl?.dispose?.();
    sandboxLabCtrl = null;
    ty100PavilionCtrl?.dispose?.();
    ty100PavilionCtrl = null;
    if (canvasEl) {
      canvasEl.removeEventListener('pointerdown', onCanvasPointerDown);
      canvasEl.removeEventListener('pointermove', onCanvasPointerMove);
      canvasEl.removeEventListener('pointerup', onCanvasPointerUp);
      canvasEl.removeEventListener('pointerleave', onCanvasPointerLeave);
      canvasEl.removeEventListener('webglcontextlost', onCanvasContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onCanvasContextRestored);
    }
    if (scene) {
      releaseResources(scene);
      egeCampus?.dispose?.();
      egeCampus = null;
      scene.clear?.();
    }
    setCampusStatus(null);
    egeCampus?.dispose?.();
    egeCampus = null;
    clearCityGLBCache();
    pinCache.clear();
    cityProgressCache.clear();
    if (controls?.dispose) controls.dispose();
    controls = null;
    if (renderer?.dispose) renderer.dispose();
    if (renderer?.forceContextLoss) renderer.forceContextLoss();
    renderer = null;
    scene = null;
    camera = null;
    raycaster = null;
    clock = null;
    pinProjVec = null;
    viewportW = 0;
    viewportH = 0;
    webglReady = false;
    mountedMode = null;
    mounted = false;
    shellEl = null;
    interiorLoadOverlayEl = null;
    if (rootEl) rootEl.innerHTML = '';
  }

  function openMuseum(scientistId = null) {
    open({ interiorOnly: true });
    openMuseumInterior(scientistId);
  }

  function openTua(stationId = 'overview') {
    open({ interiorOnly: true });
    openTuaMissionCenter(stationId);
  }

  function openSandbox3D(stationId = 'pendulum') {
    open({ interiorOnly: true });
    openSandboxLab(stationId);
  }

  function openTy100(projectId = null) {
    open({ interiorOnly: true });
    openTy100Pavilion(projectId);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
  }

  return {
    open,
    resumeField() {
      field.open();
      focusFieldStation(field.station());
    },
    openMuseum,
    openCampusInterior,
    openTua,
    openSandbox3D,
    openTy100,
    close,
    stop,
    isOpen,
    focusDistrict,
    enterWalkMode,
    exitWalkMode,
    setLightingMode,
    setQualityLevel,
    setCleanView,
    setAmbientEnabled,
    captureCitySnapshot,
    refreshCounts,
    setWeatherMode,
    setPhysicsLayer,
    guideToNearestCard,
    setPhotoMode,
    setInteriorCutaway: noop,
    setFollowTarget,
    openMonumentQuest: () => setQuestsPanelOpen(true),
    setHoloVisible: noop,
    questTracker,
    store: cityStore,
    dispose
  };
}
