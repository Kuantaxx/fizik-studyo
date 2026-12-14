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
    walkSpawn: [-82, 3.2, -62],
    walkYaw: 0.08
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
    name: 'Bilim Müzesi',
    shortLabel: 'MÜZE',
    fullName: 'Bilim Tarihi Müzesi · Türk-İslam & Dünya Bilim Öncüleri',
    sub: 'Katlanmış çatı, V-kolonlu cephe ve 3B yürüyüş galerisi',
    holoMsg: '3B galeriye girip Türk-İslam ve dünya bilim insanlarının keşiflerini incele.',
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
    sub: `Gözlemevi ile Halka arasındaki sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî projenin 3B etkileşimli sergisi`,
    holoMsg: `Yeni sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî projenin 3B maketlerini ve fizik ilkelerini incele.`,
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
  onOpenSandbox,
  onOpenMissions,
  onOpenRepair,
  getCurriculumLabel
}) {
  let mounted = false;
  let openState = false;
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
  const QUALITY_ORDER = ['low', 'medium', 'high'];
  const QUALITY_META = {
    low:    { label: 'Düşük',  maxDpr: 1.0,  shadowMapSize: 512,  shadowsEnabled: false, lowQuality: true },
    medium: { label: 'Orta',   maxDpr: 1.25, shadowMapSize: 1024, shadowsEnabled: true,  lowQuality: true },
    high:   { label: 'Yüksek', maxDpr: 1.5,  shadowMapSize: 2048, shadowsEnabled: true,  lowQuality: false }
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
    cityStore.actions.syncHudMode({
      museumOpen,
      smartboard: smartboardMode,
      walk: false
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

  const TOUR_STOPS = [
    { preset: 'genel', title: 'Ege XX Fizik Kampüsü', desc: 'Tüm sınıf kampüsleri, bilim müzesi, Deneyap Atölyesi, Türkiye Yüzyılı Teknoloji Merkezi ve uzay ajansına genel bakış.' },
    { preset: 'saat', title: '9. Sınıf · Saat Kulesi', desc: 'Hareket, kuvvet, enerji ve temel ölçüm simülasyonları.' },
    { preset: 'dalga', title: '10. Sınıf · Dalga Havuzu', desc: 'Yüzey dalgaları, optik ve temel elektrik deneyleri.' },
    { preset: 'gozlem', title: '11. Sınıf · Gözlemevi', desc: 'İki boyutta hareket, tork, denge ve elektromanyetizma.' },
    { preset: 'halka', title: '12. Sınıf · Parçacık Halkası', desc: 'Çembersel hareket, Kepler, harmonik salınım ve modern fizik.' },
    { preset: 'lab', title: 'Deneyap Atölyesi · 3B Fizik Atölyesi', desc: 'Sarkaç, Snell optik masası, eğik düzlem ve Hooke yay düzenekleriyle etkileşimli salon.' },
    { preset: 'muze', title: 'Bilim Tarihi Müzesi', desc: '50 bilim insanının 3B portre galerisi, Foucault sarkacı ve ilham zinciri.' },
    { preset: 'tua', title: 'Türkiye Uzay Ajansı', desc: 'Görev Kontrol Merkezi, İMECE ve Türksat 6A yörüngeleri ve 11 uzay deneyi.' },
    { preset: 'ty100', title: 'Türkiye Yüzyılı Teknoloji Merkezi', desc: `Gözlemevi ile Halka arasındaki sergi hangarında ${TY100_DRAWER_PROJECTS.length} millî teknoloji projesi.` }
  ];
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
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    let ctx = null;
    let master = null;
    let nodes = [];
    let suspendTimer = 0;
    let playing = false;

    const ensureGraph = () => {
      if (ctx) return true;
      try {
        ctx = new AudioCtx();
        const sampleRate = ctx.sampleRate || 44100;
        const len = Math.floor(sampleRate * 4);
        const buffer = ctx.createBuffer(1, len, sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.025 * white) / 1.025;
          data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
        }
        const fade = Math.min(2048, Math.floor(len * 0.05));
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          data[len - fade + i] = data[len - fade + i] * (1 - t) + data[i] * t;
        }

        const makeSource = () => {
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          return src;
        };

        const waveSrc = makeSource();
        const waveFilter = ctx.createBiquadFilter();
        waveFilter.type = 'lowpass';
        waveFilter.frequency.value = 260;
        waveFilter.Q.value = 0.7;
        const waveLfo = ctx.createOscillator();
        waveLfo.type = 'sine';
        waveLfo.frequency.value = 0.11;
        const waveLfoGain = ctx.createGain();
        waveLfoGain.gain.value = 150;
        waveLfo.connect(waveLfoGain).connect(waveFilter.frequency);

        const breezeSrc = makeSource();
        const breezeFilter = ctx.createBiquadFilter();
        breezeFilter.type = 'bandpass';
        breezeFilter.frequency.value = 680;
        breezeFilter.Q.value = 0.9;
        const breezeGain = ctx.createGain();
        breezeGain.gain.value = 0.16;
        const breezeLfo = ctx.createOscillator();
        breezeLfo.type = 'sine';
        breezeLfo.frequency.value = 0.06;
        const breezeLfoGain = ctx.createGain();
        breezeLfoGain.gain.value = 210;
        breezeLfo.connect(breezeLfoGain).connect(breezeFilter.frequency);

        master = ctx.createGain();
        master.gain.value = 0.0001;
        waveSrc.connect(waveFilter).connect(master);
        breezeSrc.connect(breezeFilter).connect(breezeGain).connect(master);
        master.connect(ctx.destination);

        waveSrc.start();
        breezeSrc.start();
        waveLfo.start();
        breezeLfo.start();
        nodes = [waveSrc, breezeSrc, waveLfo, breezeLfo];
        return true;
      } catch (_) {
        ctx = null;
        return false;
      }
    };

    return {
      setPlaying(next) {
        const want = Boolean(next);
        if (want === playing && (!want || ctx?.state === 'running')) return;
        if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = 0; }
        if (want) {
          if (!ensureGraph()) return;
          playing = true;
          ctx.resume?.().catch?.(() => {});
          master.gain.setTargetAtTime(0.11, ctx.currentTime, 0.35);
        } else if (ctx && master) {
          playing = false;
          master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.16);
          suspendTimer = setTimeout(() => {
            suspendTimer = 0;
            if (!playing && ctx?.state === 'running') ctx.suspend?.().catch?.(() => {});
          }, 650);
        } else {
          playing = false;
        }
      },
      dispose() {
        playing = false;
        if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = 0; }
        for (const n of nodes) { try { n.stop?.(); } catch (_) {} }
        nodes = [];
        if (ctx) { try { ctx.close?.(); } catch (_) {} }
        ctx = null;
        master = null;
      }
    };
  }

  function syncAmbientPlayback() {
    const shouldPlay = ambientEnabled && openState && !isAnyInteriorOpen()
      && (typeof document === 'undefined' || !document.hidden);
    if (shouldPlay && !ambientEngine) ambientEngine = createAmbientOceanEngine();
    ambientEngine?.setPlaying?.(shouldPlay);
  }

  function setAmbientEnabled(next, { announce = true } = {}) {
    ambientEnabled = Boolean(next);
    syncAmbientPlayback();
    if (announce) hudShell?.announce?.(ambientEnabled ? 'Ege sahil ortam sesi açıldı.' : 'Ortam sesi kapatıldı.');
    return ambientEnabled;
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

  function captureCitySnapshot() {
    if (!webglReady || !renderer || !scene || !camera || !canvasEl || typeof document === 'undefined') return false;
    try {
      renderer.render(scene, camera);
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
    renderer.render(scene, camera);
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
  let shellEl = null;
  let canvasEl = null;
  let labelsLayerEl = null;
  let drawerEl = null;
  let dockRowEl = null;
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
      if (museumInteriorCtrl?.isOpen?.()) museumInteriorCtrl.close(false);
    }
    if (keep !== 'tua') {
      tuaOpenSeq += 1;
      if (tuaMissionCtrl?.isOpen?.()) tuaMissionCtrl.close(false);
    }
    if (keep !== 'sandbox') {
      sandboxOpenSeq += 1;
      if (sandboxLabCtrl?.isOpen?.()) sandboxLabCtrl.close(false);
    }
    if (keep !== 'ty100') {
      ty100OpenSeq += 1;
      if (ty100PavilionCtrl?.isOpen?.()) ty100PavilionCtrl.close(false);
    }
  }

  async function openMuseumInterior(scientistId = null) {
    if (!shellEl) return;
    closeOtherInteriors('museum');
    const seq = ++museumOpenSeq;
    preloadScientistPortraits();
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
              resumeLoopIfAllowed();
              syncAmbientPlayback();
            }
          });
        }
      }
      if (seq !== museumOpenSeq || !openState) return;
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      museumInteriorCtrl.open(scientistId);
      hudShell?.announce('3B Bilim Tarihi Müzesi açıldı.');
    } catch (err) {
      console.error('3B Bilim Müzesi yüklenemedi:', err);
      syncHudMode(false);
    }
  }

  async function openTuaMissionCenter(stationId = 'orbit') {
    if (!shellEl) return;
    closeOtherInteriors('tua');
    const seq = ++tuaOpenSeq;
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
              resumeLoopIfAllowed();
              syncAmbientPlayback();
            }
          });
        }
      }
      if (seq !== tuaOpenSeq || !openState) return;
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      tuaMissionCtrl.open(stationId);
      hudShell?.announce('Türkiye Uzay Ajansı Görev Kontrol Merkezi açıldı.');
    } catch (err) {
      console.error('TUA Görev Kontrol Merkezi yüklenemedi:', err);
      syncHudMode(false);
    }
  }

  async function openSandboxLab(stationId = 'pendulum') {
    if (!shellEl) return;
    closeOtherInteriors('sandbox');
    const seq = ++sandboxOpenSeq;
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
              resumeLoopIfAllowed();
              syncAmbientPlayback();
            }
          });
        }
      }
      if (seq !== sandboxOpenSeq || !openState) return;
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      sandboxLabCtrl.open(stationId);
      hudShell?.announce('Deneyap Atölyesi 3B Fizik Atölyesi açıldı.');
    } catch (err) {
      console.error('Deneyap Atölyesi 3B yüklenemedi:', err);
      syncHudMode(false);
    }
  }

  async function openTy100Pavilion(projectId = null) {
    if (!shellEl) return;
    closeOtherInteriors('ty100');
    const seq = ++ty100OpenSeq;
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
              resumeLoopIfAllowed();
              syncAmbientPlayback();
            }
          });
        }
      }
      if (seq !== ty100OpenSeq || !openState) return;
      stop();
      ambientEngine?.setPlaying?.(false);
      syncHudMode(true);
      ty100PavilionCtrl.open(projectId);
      hudShell?.announce('Türkiye Yüzyılı Teknoloji Merkezi açıldı.');
    } catch (err) {
      console.error('Türkiye Yüzyılı Teknoloji Merkezi yüklenemedi:', err);
      syncHudMode(false);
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

  function ensureMounted() {
    if (mounted && shellEl && rootEl.contains(shellEl)) return;
    if (!rootEl) return;

    rootEl.innerHTML = `
      <div id="cityWebglShell" class="city-shell" data-city-light="${lightingMode}">
        <canvas class="city-canvas" aria-label="Fizik Şehri'nin 3B görünümü"></canvas>
        <img class="city-loading-preview" data-src="assets/models/ege-campus-preview.webp?v=${CAMPUS_ASSET_REVISION}" alt="" hidden>
        <div class="city-labels-layer" aria-hidden="false"></div>

        <header class="city-topbar">
          <div class="city-topbar-left">
            <div class="city-brand">
              ${getCampusIconEmblem('brand', '#0F6B63', 'brand')}
              <span class="city-brand-title">Fizik Şehri</span>
            </div>
            <div class="city-global-search" id="cityGlobalSearchWrap">
              <svg class="city-gs-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.8"/>
                <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              </svg>
              <input type="search" id="cityGlobalSearchInput" placeholder="Deney ara (Hooke, Ayna, Basınç...)" aria-label="Tüm şehirde deney ara" autocomplete="off" />
              <div id="cityGlobalSearchResults" class="city-global-results" role="listbox" aria-hidden="true"></div>
            </div>
          </div>

          <div class="city-grade-bar" role="group" aria-label="Sınıf ve özel kampüsler">
            <button type="button" class="city-chip active" data-city-jump="overview" aria-pressed="true">Şehir</button>
            <button type="button" class="city-chip" data-city-jump="grade9" aria-pressed="false">9. Sınıf</button>
            <button type="button" class="city-chip" data-city-jump="grade10" aria-pressed="false">10. Sınıf</button>
            <button type="button" class="city-chip" data-city-jump="grade11" aria-pressed="false">11. Sınıf</button>
            <button type="button" class="city-chip" data-city-jump="grade12" aria-pressed="false">12. Sınıf</button>
            <details class="city-campus-menu" id="cityCampusMenu">
              <summary class="city-chip city-campus-summary">Kampüsler ▾</summary>
              <div class="city-campus-panel" role="menu" aria-label="Kampüs yapıları">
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
            <div class="city-light-bar" role="group" aria-label="Işık modu">
              <button type="button" class="city-icon-btn active" data-city-light-btn="day" aria-pressed="true">Gündüz</button>
              <button type="button" class="city-icon-btn" data-city-light-btn="dusk" aria-pressed="false">Günbatımı</button>
              <button type="button" class="city-icon-btn" data-city-light-btn="night" aria-pressed="false">Gece</button>
              <button type="button" class="city-icon-btn" data-city-light-btn="auto" aria-pressed="false" title="Yerel saate göre ışık seç">Oto</button>
            </div>
            <button type="button" id="btnCityDiscovery" class="city-icon-btn" title="7 Modlu Keşif Laboratuvarını Aç">Keşif</button>
            <button type="button" id="btnCityFullscreen" class="city-icon-btn" aria-pressed="false" title="Tam ekran aç/kapat (F)">Tam Ekran</button>
            <button type="button" id="btnCityBackClassic" class="city-back-pill" title="2B Deney Listesine Dön">2B Görünüm</button>
          </div>
        </header>

        <!-- KAMPÜS ARAÇLARI (Sade ve Eğitim Odaklı) -->
        <button type="button" id="btnCityMobileTools" class="city-mobile-tools-toggle" aria-expanded="false" aria-controls="cityLiveTools">Araçlar ▾</button>
        <div id="cityLiveTools" class="city-live-tools" role="toolbar" aria-label="Kampüs Araçları">
          <button type="button" id="btnCityQuality" class="city-tool-pill active" aria-pressed="true" title="Grafik kalitesini Düşük / Orta / Yüksek arasında değiştir (Q)">
            <span class="ctp-dot"></span>Kalite: Yüksek
          </button>
          <button type="button" id="btnCityBoardMode" class="city-tool-pill" aria-pressed="false" title="Akıllı Tahta Büyük Punto ve Sunum Modu">
            <span class="ctp-dot"></span>Tahta Modu
          </button>
          <button type="button" id="btnCityDrawOverlay" class="city-tool-pill" aria-pressed="false" title="3B Şehir Üstünde Kalem, Vektör Oku ve Lazer İşaretçi (açıkken arka plan dondurulur)">
            <span class="ctp-dot"></span>Kalem / Lazer
          </button>
          <button type="button" id="btnCitySnapshot" class="city-tool-pill" title="3B sahne ve çizimleri PNG olarak indir">Görüntü Al</button>
          <button type="button" id="btnCityCleanView" class="city-tool-pill" aria-pressed="false" title="Arayüzü gizle / temiz sunum görünümü (H)">
            <span class="ctp-dot"></span>Gizle
          </button>
          <details id="cityCamMenu" class="city-cam-menu">
            <summary id="btnCityCamMenu" class="city-tool-pill" aria-label="Kamera açıları" title="Hazır kamera açıları"><span>Kamera Açısı</span><span class="city-cam-caret" aria-hidden="true">▸</span></summary>
            <div class="city-cam-popover" role="menu" aria-label="Kamera açıları">
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="genel">Kampüs (Genel)</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="ters">Ters Açı</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="kus">Kuşbakışı</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="meydanKus">Ay Yıldız Meydanı · Kuşbakışı</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="meydan">Meydan</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="meydanYakin">Meydan · Yakın Plan</button>
              <button type="button" class="city-cam-item" role="menuitem" data-cam-preset="tren">Monoray Tren</button>
            </div>
          </details>
          <button type="button" id="btnCityTour" class="city-tool-pill" aria-pressed="false" title="Otomatik rehberli kampüs turunu başlat / durdur (T)">
            <span class="ctp-dot"></span>Tur
          </button>
          <button type="button" id="btnCityResetCam" class="city-tool-pill" title="Genel Bakışa Dön (R)">Genel Bakış</button>
          <button type="button" id="btnCityShortcuts" class="city-tool-pill" aria-haspopup="dialog" aria-controls="cityShortcutsModal" title="Klavye kısayolları listesini aç (?)">
            <span class="ctp-kbd" aria-hidden="true">?</span>Kısayollar
          </button>
        </div>

        <div id="cityTourBar" class="city-tour-bar" role="region" aria-label="Rehberli kampüs turu" hidden>
          <div class="city-tour-meta">
            <span id="cityTourStep" class="city-tour-step">1 / 9</span>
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
              <div class="city-shortcut-row"><kbd>5</kbd><span>Bilim Tarihi Müzesi</span></div>
              <div class="city-shortcut-row"><kbd>6</kbd><span>Deneyap Atölyesi</span></div>
              <div class="city-shortcut-row"><kbd>7</kbd><span>Türkiye Uzay Ajansı</span></div>
              <div class="city-shortcut-row"><kbd>8</kbd><span>Türkiye Yüzyılı Teknoloji Merkezi</span></div>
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
        <div id="cityMinimapWrap" class="city-minimap-wrap" aria-label="Etkileşimli Kampüs Mini Haritası">
          <div class="city-minimap-head">
            <span id="cityMinimapMode" class="city-minimap-mode">KUŞ BAKIŞI</span>
            <span class="city-minimap-compass" title="Kuzey">K ▲</span>
          </div>
          <canvas id="cityMinimapCanvas" width="168" height="122" title="Haritaya tıklayarak o noktaya uçun"></canvas>
        </div>

        <nav class="city-dock" aria-label="Ortak kampüsler">
          <div class="city-dock-row"></div>
        </nav>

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
    hudShell?.dispose?.();
    hudShell = attachCityHudShell(shellEl, cityStore);
    canvasEl = shellEl.querySelector('.city-canvas');
    labelsLayerEl = shellEl.querySelector('.city-labels-layer');
    drawerEl = shellEl.querySelector('#cityDrawer');
    dockRowEl = shellEl.querySelector('.city-dock-row');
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
    syncCleanViewUi();

    buildDockAndPins();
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
    mounted = true;
  }

  function buildDockAndPins() {
    dockRowEl.innerHTML = '';
    labelsLayerEl.innerHTML = '';
    pinEls.clear();

    for (const c of CITY_DESTINATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-dock-btn';
      btn.dataset.cityId = c.id;
      btn.style.setProperty('--dist-accent', c.accent);
      btn.innerHTML = `
        ${getCampusIconEmblem(cityIconId(c.id), c.accent, 'sm')}
        <span class="city-dock-label">${escapeHtml(c.name)}</span>
        <span class="city-dock-count">0</span>
      `;
      btn.addEventListener('click', () => focusDistrict(c.id));
      if (c.id === 'museum') {
        const warmMuseum = () => {
          preloadMuseumInteriorModule().catch(() => {});
          preloadScientistPortraits();
        };
        btn.addEventListener('pointerenter', warmMuseum, { once: true, passive: true });
        btn.addEventListener('focus', warmMuseum, { once: true, passive: true });
      } else if (c.id === 'tua') {
        const warmTua = () => {
          preloadTuaMissionModule().catch(() => {});
        };
        btn.addEventListener('pointerenter', warmTua, { once: true, passive: true });
        btn.addEventListener('focus', warmTua, { once: true, passive: true });
      } else if (c.id === 'sandbox') {
        const warmLab = () => {
          preloadSandboxLabModule().catch(() => {});
        };
        btn.addEventListener('pointerenter', warmLab, { once: true, passive: true });
        btn.addEventListener('focus', warmLab, { once: true, passive: true });
      } else if (c.id === 'ty100') {
        const warmTy100 = () => {
          preloadTy100PavilionModule().catch(() => {});
        };
        btn.addEventListener('pointerenter', warmTy100, { once: true, passive: true });
        btn.addEventListener('focus', warmTy100, { once: true, passive: true });
      }
      if (c.kind) dockRowEl.appendChild(btn);

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = c.kind ? 'city-pin city-pin-shared' : 'city-pin';
      pin.hidden = true;
      pin.dataset.cityId = c.id;
      pin.style.setProperty('--dist-accent', c.accent);
      pin.style.setProperty('--pin-color', c.accent);
      pin.innerHTML = `
        ${getCampusIconEmblem(cityIconId(c.id), c.accent, 'pin')}
        <span class="city-pin-name">${escapeHtml(c.name)}</span>
        <span class="city-pin-count">0</span>
        ${c.kind ? '' : '<span class="city-pin-bar" aria-hidden="true"><span class="city-pin-bar-fill"></span></span>'}
      `;
      pin.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusDistrict(c.id);
      });
      labelsLayerEl.appendChild(pin);
      pinEls.set(c.id, pin);
    }

    refreshCounts();
  }

  function refreshCounts() {
    if (!shellEl) return;
    const exploredSet = getCombinedExploredSet();
    for (const c of CITY_DESTINATIONS) {
      const isTy100 = c.kind === 'ty100';
      const hideCount = c.kind === 'sandbox' || c.kind === 'museum';
      const total = isTy100 ? TY100_DRAWER_PROJECTS.length : (hideCount ? 0 : getCitySims(c.id).length);
      const explored = isTy100 ? ty100VisitedProjects.size : (hideCount ? 0 : getCityExploredCount(c.id, exploredSet));
      const countTxt = hideCount ? '' : (explored > 0 ? `${explored}/${total}` : String(total));
      const pinTxt = countTxt;
      const pct = total > 0 ? Math.min(100, Math.round((explored / total) * 100)) : 0;
      const dockBtn = dockRowEl.querySelector(`.city-dock-btn[data-city-id="${c.id}"]`);
      if (dockBtn) {
        const cEl = dockBtn.querySelector('.city-dock-count');
        if (cEl) {
          cEl.textContent = countTxt;
          cEl.hidden = !countTxt;
        }
        dockBtn.classList.toggle('active', activeCityId === c.id);
        dockBtn.setAttribute('aria-pressed', String(activeCityId === c.id));
      }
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
      campusSummary.classList.toggle('active', Boolean(activeObj && activeObj.kind));
    }
  }

  const noop = () => {};

  function setDrawerOpen(open) {
    const wasOpen = Boolean(drawerEl?.classList.contains('open'));
    if (open && !wasOpen) hudShell?.rememberFocus();
    const shouldRestoreFocus = !open && wasOpen && typeof document !== 'undefined' && drawerEl?.contains(document.activeElement);
    drawerEl?.classList.toggle('open', open);
    drawerEl?.setAttribute('aria-hidden', String(!open));
    drawerEl?.toggleAttribute('inert', !open);
    shellEl?.classList.toggle('drawer-open', open);
    cityStore.actions.setActiveCity(open ? activeCityId : null);
    if (shouldRestoreFocus) hudShell?.restoreFocus();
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
            <span>3B Fizik Atölyesinin İçine Gir</span>
          </button>
          <button type="button" class="city-sandbox-cta" id="btnCityLaunchSandbox">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            <span>2B Deneyap Stüdyosunu Aç</span>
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
      enterBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V10"/><path d="M9 21V10"/><path d="M15 21V10"/><path d="M19 21V10"/><path d="M2 10l10-6 10 6z"/></svg><span>3B Bilim Müzesinin İçine Gir</span>`;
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
              <button type="button" class="city-sci-gallery-btn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M6 21V10"/><path d="M12 21V10"/><path d="M18 21V10"/><path d="M2 10l10-6 10 6z"/></svg><span>3B Galeride Gör</span></button>
              ${linkedSim ? `<button type="button" class="city-sci-sim-btn">Deney: ${escapeHtml(linkedSim.code)} →</button>` : ''}
              ${tuaLink ? `<button type="button" class="city-sci-tua-btn" title="${escapeHtml(tuaLink.label)}">TUA 3B →</button>` : ''}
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
      enterTyBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/></svg><span>3B Teknoloji Merkezinin İçine Gir</span>`;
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
                <button type="button" class="city-ty100-3d-btn">3B Maketi İncele</button>
                ${primarySim ? `<button type="button" class="city-ty100-sim-btn">Deney: ${escapeHtml(simLabel)} →</button>` : ''}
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
      tuaBridge.innerHTML = '<span>Türksat 6A & İMECE uzay görevleri için</span><strong>TUA 3B →</strong>';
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
      enterTuaBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="4.2" transform="rotate(-22 12 12)"/><circle cx="19.2" cy="8.2" r="1.3" fill="currentColor" stroke="none"/></svg><span>3B Görev Kontrol Merkezine Gir</span>`;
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

  const WEATHER_WIND = { clear: 1, rain: 1.25, fog: 0.7, wind: 1.55 };

  function setWeatherMode(nextMode) {
    weatherMode = WEATHER_WIND[nextMode] ? nextMode : 'clear';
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
    const mx = ((wx + 260) / 520) * w;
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

    const [hx, hy] = worldToMinimap(0, 0, w, h);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(hx, hy, 4.0, 0, Math.PI * 2); ctx.fill();
  }

  function renderMinimap() {
    if (!minimapCtx || !minimapCanvasEl || !camera) return;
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
    const [cx, cy] = worldToMinimap(camera.position.x, camera.position.z, w, h);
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
    const wx = nx * 520 - 260;
    const wz = nz * 460 - 240;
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
    tourTimer = setTimeout(() => {
      if (!tourActive || tourPaused) return;
      goToTourStep((tourIndex + 1) % TOUR_STOPS.length);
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
    const stopItem = TOUR_STOPS[tourIndex] || TOUR_STOPS[0];
    const stepEl = bar.querySelector('#cityTourStep');
    const titleEl = bar.querySelector('#cityTourTitle');
    const descEl = bar.querySelector('#cityTourDesc');
    const pauseBtn = bar.querySelector('#btnTourPause');
    if (stepEl) stepEl.textContent = `${tourIndex + 1} / ${TOUR_STOPS.length}`;
    if (titleEl) titleEl.textContent = stopItem.title;
    if (descEl) descEl.textContent = stopItem.desc;
    if (pauseBtn) pauseBtn.textContent = tourPaused ? 'Devam' : 'Duraklat';
  }

  function goToTourStep(idx) {
    tourIndex = ((idx % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
    const stopItem = TOUR_STOPS[tourIndex];
    const p = EGE_PRESETS[stopItem.preset];
    if (p) flyCameraTo([...p.pos], [...p.target], 1.15, p.fov);
    syncTourUI();
    scheduleNextTourStep();
  }

  function startCampusTour() {
    if (cleanView) setCleanView(false, { announce: false });
    if (activeCityId) {
      activeCityId = null;
      refreshCounts();
      renderDrawer();
    }
    tourActive = true;
    tourPaused = false;
    goToTourStep(0);
    hudShell?.announce('Rehberli kampüs turu başlatıldı.');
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

  function bindHudEvents() {
    const campusMenuEl = shellEl.querySelector('#cityCampusMenu');
    const camMenuEl = shellEl.querySelector('#cityCamMenu');
    shellEl.querySelectorAll('[data-city-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (campusMenuEl) campusMenuEl.open = false;
        const target = btn.dataset.cityJump;
        if (target === 'overview') resetOverview();
        else focusDistrict(target);
      });
    });
    shellEl.querySelectorAll('[data-cam-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (camMenuEl) camMenuEl.open = false;
        stopCampusTour({ announce: false });
        const p = EGE_PRESETS[btn.dataset.camPreset];
        if (p) flyCameraTo([...p.pos], [...p.target], 0.9, p.fov);
      });
    });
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
      if (camMenuEl && camMenuEl.open && !camMenuEl.contains(ev.target)) {
        camMenuEl.open = false;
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
    shellEl.querySelector('#btnCityBoardMode')?.addEventListener('click', (ev) => {
      smartboardMode = !smartboardMode;
      shellEl.classList.toggle('smartboard-active', smartboardMode);
      const btn = ev.currentTarget;
      btn.classList.toggle('active', smartboardMode);
      btn.setAttribute('aria-pressed', String(smartboardMode));
      if (smartboardMode) {
        document.body.classList.add('smartboard-mode');
      } else {
        document.body.classList.remove('smartboard-mode');
      }
      syncHudMode();
      hudShell?.announce(smartboardMode ? 'Akıllı tahta modu açıldı.' : 'Akıllı tahta modu kapatıldı.');
      handleResize();
    });
    shellEl.querySelector('#btnCityDrawOverlay')?.addEventListener('click', () => {
      boardOverlayCtrl?.toggle();
    });
    shellEl.querySelector('#btnCitySnapshot')?.addEventListener('click', () => {
      captureCitySnapshot();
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
      ev.currentTarget.textContent = open ? 'Araçlar ▴' : 'Araçlar ▾';
    });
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

  function resetOverview() {
    stopCampusTour({ announce: false });
    activeCityId = null;
    activeUnitFilter = 'all';
    refreshCounts();
    renderDrawer();
    flyCameraTo(DEFAULT_CAM_POS, DEFAULT_CAM_TARGET, 0.82, EGE_PRESETS.genel.fov);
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
    if (ev.key === 'Escape' && target === globalSearchInputEl) {
      globalSearchResultsEl?.classList.remove('open');
      globalSearchResultsEl?.setAttribute('aria-hidden', 'true');
      globalSearchInputEl.blur();
      return;
    }
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

    if (ev.key === 'Escape') {
      if (shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }
      const camMenuEl = shellEl?.querySelector('#cityCamMenu');
      if (camMenuEl?.open) {
        camMenuEl.open = false;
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
      camera = new THREE.PerspectiveCamera(EGE_PRESETS.genel.fov || 21, 16 / 10, 0.8, 2800);
      camera.position.set(...DEFAULT_CAM_POS);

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
          const latestQuality = getEffectiveQuality();
          if (built.getQuality && built.getQuality() !== latestQuality) { built.setQuality(latestQuality); }
          glbLoaded.push('ege9_lite.glb');
          if (typeof window !== 'undefined' && window.__cityGLB__) window.__cityGLB__.lastError = null;
          egeCampus.setMood(lightingMode, true);
          if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
          renderSingleFrameIfPaused();
        } catch (err) {
          console.error('Ege kampüs sahnesi yüklenemedi:', err);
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
      h3.textContent = '3B Kampüs Yükleniyor…';
      p.textContent = 'Ege XX kampüs modeli indiriliyor…';
      const track = document.createElement('div');
      track.className = 'city-load-progress is-indeterminate';
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-label', '3B kampüs yükleme durumu');
      const fill = document.createElement('div');
      fill.className = 'city-load-bar-fill';
      track.appendChild(fill);
      const meta = document.createElement('span');
      meta.className = 'city-load-meta';
      meta.textContent = 'Bağlantı kuruluyor…';
      el.append(h3, p, track, meta);
    } else {
      h3.textContent = state === 'file' ? 'Yerel Sunucu Gerekli' : '3B Kampüs Yüklenemedi';
      p.textContent = state === 'file'
        ? 'Tarayıcı güvenliği doğrudan dosya açılışında (file://) 3B kampüs modelini engeller. Klasördeki Fizik-Stüdyo.command dosyasına çift tıklayarak açın.'
        : `Model dosyası yüklenirken sorun oluştu (${detail}). Sayfayı yenileyebilir veya 2B görünüme dönebilirsiniz.`;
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
        backBtn.textContent = '2B Görünüm';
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
      if (p) p.textContent = '3B sahne ve dokular hazırlanıyor…';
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
      <h3>3B Görünüm Başlatılamadı</h3>
      <p>Yukarıdaki sınıf çubuğundan tüm ${getSims?.()?.length || 131} deneye erişebilir veya 2B deney listesine dönebilirsiniz.</p>
    `;
    shellEl.appendChild(fb);
  }

  function applyLighting(mode, instant = true) {
    if (egeCampus) {
      egeCampus.setMood(mode, instant || prefersReducedMotion());
      return;
    }
    if (scene) {
      const bgHex = mode === 'night' ? '#0c162b' : (mode === 'dusk' ? '#c97e63' : '#8ec3e4');
      scene.background = new THREE.Color(bgHex);
    }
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

  function setLightingMode(mode, { persist = true } = {}) {
    if (!LIGHTING_PREFS.has(mode)) return lightingMode;
    const prev = lightingMode;
    lightingPref = mode;
    lightingMode = mode === 'auto' ? resolveAutoLightingMode() : mode;
    if (persist) lightModeStorage.write(lightingPref);
    syncLightingBtns();
    if (webglReady) {
      applyLighting(lightingMode, prev === lightingMode || isDrawingPaused);
      renderSingleFrameIfPaused();
    }
    return lightingMode;
  }

  function flyCameraTo(targetPosArr, lookTargetArr, duration = 0.82, targetFov = null) {
    if (!webglReady || !camera || !controls) return;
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
    hoveredCityId = nextCityId;
    hoveredLandmark = landmark || null;
    egeCampus?.setHoveredLandmark?.(landmark || null);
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
    const picked = pickSceneTarget(ev);
    if (!picked || picked.type !== 'egeLandmark') return;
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
    viewportW = w;
    viewportH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    boardOverlayCtrl?.resize();
    renderer.setSize(w, h, false);
    renderSingleFrameIfPaused();
  }

  function updateProjectedPins() {
    if (!webglReady || !camera || !shellEl) return;
    const w = viewportW || (viewportW = shellEl.clientWidth);
    const h = viewportH || (viewportH = shellEl.clientHeight);
    if (!w || !h) return;

    const proj = pinProjVec || (pinProjVec = new THREE.Vector3());
    for (const c of CITY_DESTINATIONS) {
      const pin = pinEls.get(c.id);
      if (!pin) continue;
      let prev = pinCache.get(c.id);
      if (!prev) {
        prev = { x: -9999, y: -9999, vis: false };
        pinCache.set(c.id, prev);
        pin.style.left = '0px';
        pin.style.top = '0px';
      }
      proj.set(c.pos[0], c.labelY, c.pos[2]).project(camera);
      const visible = proj.z > -1 && proj.z < 1;
      if (!visible) {
        if (prev.vis) {
          pin.style.opacity = '0';
          pin.style.pointerEvents = 'none';
          prev.vis = false;
        }
        continue;
      }
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;
      if (Math.abs(sx - prev.x) >= 0.5 || Math.abs(sy - prev.y) >= 0.5) {
        pin.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        prev.x = sx;
        prev.y = sy;
      }
      if (!prev.vis) {
        pin.style.opacity = '1';
        pin.style.pointerEvents = 'auto';
        prev.vis = true;
      }
    }
  }

  let lastMinimapFrame = -Infinity;

  function animate(now = performance.now()) {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    const reduced = prefersReducedMotion();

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

    if (egeCampus) {
      if (!reduced) {
        egeCampus.stepScene(elapsed, WEATHER_WIND[weatherMode] || 1);
        egeCampus.applyMood(0.08);
      }
      egeCampus.updateFlagFacing(camera);
    }

    // Bidirectional adaptive GPU pixel-ratio guard with hysteresis
    if (renderer) {
      perfGuard.frames += 1;
      perfGuard.accumDt += dt;
      if (perfGuard.frames >= 90) {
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
        const tierDpr = perfGuard.dprTier === 0 ? baseMaxDpr : Math.min(baseMaxDpr, perfGuard.dprTier === 1 ? 1.25 : 1.0);
        cityStore.meta.transient.fps = avgMs > 0 ? Math.round(1000 / avgMs) : 60;
        cityStore.meta.transient.dpr = tierDpr;
        cityStore.actions.setFxTier(perfGuard.dprTier >= 1 ? 'lite' : 'full');
        if (Math.abs(renderer.getPixelRatio() - tierDpr) > 0.05) {
          renderer.setPixelRatio(tierDpr);
          handleResize();
        }
      }
    }

    renderer.render(scene, camera);
    if (egeCampus && shellEl?.querySelector('.city-fallback[data-city-status="loading"]')) setCampusStatus(null);
    updateProjectedPins();
    if (now - lastMinimapFrame >= 50 || minimapBgKey !== `${lightingMode}|${activeCityId || ''}|${minimapCanvasEl?.width}x${minimapCanvasEl?.height}`) {
      lastMinimapFrame = now;
      renderMinimap();
    }
  }

  // --------------------------------------------------------------------------
  // PUBLIC LIFECYCLE API
  // --------------------------------------------------------------------------

  let cityThreeSeq = 0;

  function open() {
    const seq = ++cityThreeSeq;
    ensureMounted();
    if (!rootEl) return;
    rootEl.classList.remove('hidden');
    rootEl.setAttribute('aria-hidden', 'false');
    openState = true;
    if (lightingPref === 'auto') setLightingMode('auto', { persist: false });
    cityStore.actions.setOpen(true);
    syncHudMode();
    refreshCounts();
    syncAmbientPlayback();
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
      handleResize();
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

  function close() {
    setHoveredTarget(null);
    setCleanView(false, { announce: false });
    ambientEngine?.setPlaying?.(false);
    closeOtherInteriors('');
    openState = false;
    cityStore.actions.setOpen(false);
    syncHudMode(false);
    stop();
    if (rootEl) {
      rootEl.classList.add('hidden');
      rootEl.setAttribute('aria-hidden', 'true');
    }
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
      const disposedGeos = new Set();
      const disposedMats = new Set();
      const disposedTextures = new Set();
      scene.traverse((obj) => {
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
  }

  function openMuseum(scientistId = null) {
    open();
    focusDistrict('museum', true);
    openMuseumInterior(scientistId);
  }

  function openTua(stationId = 'orbit') {
    open();
    focusDistrict('tua', true);
    openTuaMissionCenter(stationId);
  }

  function openSandbox3D(stationId = 'pendulum') {
    open();
    focusDistrict('sandbox', true);
    openSandboxLab(stationId);
  }

  function openTy100(projectId = 'togg') {
    open();
    focusDistrict('ty100', true);
    openTy100Pavilion(projectId);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
  }

  return {
    open,
    openMuseum,
    openTua,
    openSandbox3D,
    openTy100,
    close,
    stop,
    isOpen,
    focusDistrict,
    enterWalkMode: noop,
    exitWalkMode: noop,
    setLightingMode,
    setQualityLevel,
    setCleanView,
    setAmbientEnabled,
    captureCitySnapshot,
    refreshCounts,
    setWeatherMode,
    setPhysicsLayer: noop,
    setInteriorCutaway: noop,
    setFollowTarget: noop,
    openMonumentQuest: noop,
    setHoloVisible: noop,
    store: cityStore,
    dispose
  };
}
