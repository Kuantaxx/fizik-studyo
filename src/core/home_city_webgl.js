/** Walkable Fizik Şehri with four grade campuses and shared city destinations. */
import {
  createAtmosphericSkyDome,
  buildCityEnvironmentIBL
} from './city_webgl/shaders_env.js';
import {
  createArchMaterials,
  createUniversityFacultyBuilding,
  createCampusClockTower,
  createCampusFlagpole,
  createRealisticTree
} from './city_webgl/arch_assets.js';
import {
  createHydraulicsDamComplex,
  createThermalCalorimetryTower,
  createHighVoltageSubstation,
  createCleanEnergySolarHall,
  createDetailedWindTurbine,
  createAcousticAmphitheater,
  createAstronomicalObservatory,
  createFaradayLabComplex,
  createOpticsLaserTurret,
  createRooftopCentrifugeTrack,
  createSynchrotronComplex,
  createInterferometerArray,
  createCampusStreetLamp
} from './city_webgl/physics_landmarks.js';
import {
  createUltraDetailedCar,
  createCampusElectricShuttle,
  createCampusGatehouse,
  createCampusQuadFountain,
  createCampusLibraryPavilion,
  createCampusParkingBay,
  createCypressTree
} from './city_webgl/ultra_world_assets.js';
import {
  MONORAIL_LOOP,
  FIELD_MONUMENTS,
  buildCampusMonorail,
  buildCampusLife,
  buildSignatureMonuments,
  createWeatherSystem,
  createPhysicsOverlayLayer,
  buildInteriorCutawaySystem
} from './city_webgl/living_metropolis.js';
import { buildModernCentralPlaza } from './city_webgl/photoreal_upgrade.js';
import {
  SCIENCE_MUSEUM_SCIENTISTS,
  SANDBOX_QUICK_TEMPLATES,
  buildSandboxCampus,
  buildScienceMuseumCampus
} from './city_webgl/special_campuses.js';
import {
  getScientistPortraitUrl,
  getEkinCutoutUrl,
  ensureEkinCutoutForCanvas,
  preloadScientistPortraits
} from './city_webgl/portraits_loader.js';
import {
  createCityStore,
  createVersionedStorage,
  createDeferredScheduler
} from './city_webgl/city_store.js';
import { attachCityHudShell } from './city_webgl/city_hud_shell.js';
import { ensureThree, getThree } from './three_loader.js';
import { buildUrbanCity } from './city_webgl/urban_city.js';
import { URBAN_DESTINATIONS, buildUrbanDestination, clearUrbanSignTexturePool } from './city_webgl/urban_destinations.js';
import {
  createProceduralHDREnvironment,
  createCityPostComposer,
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
import {
  createMaterialDeduplicator,
  createFixedTimestepRunner,
  createInstancedFromTemplate,
  createInstancedDistanceLOD,
  mergeStaticSubtree
} from './city_webgl/perf_optimizer.js';
import { getCampusIconEmblem } from './city_webgl/campus_icons.js';
import {
  detectDevicePerfProfile,
  createCityBoardOverlay,
  createTouchJoystick
} from './city_webgl/smartboard_and_touch.js';

const FIZ_HOLO_SVG = `<svg viewBox="0 0 180 230" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fhBody" x1="40" y1="20" x2="140" y2="210" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E0F7FA"/>
      <stop offset="55%" stop-color="#67E8F9"/>
      <stop offset="100%" stop-color="#0891B2"/>
    </linearGradient>
    <linearGradient id="fhVisor" x1="50" y1="58" x2="130" y2="104" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#042F2E"/>
      <stop offset="100%" stop-color="#083344"/>
    </linearGradient>
  </defs>
  <line x1="90" y1="24" x2="90" y2="42" stroke="#67E8F9" stroke-width="4" stroke-linecap="round"/>
  <circle cx="90" cy="18" r="7" fill="#38BDF8" stroke="#E0F7FA" stroke-width="2.2"/>
  <rect x="64" y="182" width="18" height="24" rx="5" fill="#0E7490" stroke="#A5F3FC" stroke-width="2.2"/>
  <rect x="98" y="182" width="18" height="24" rx="5" fill="#0E7490" stroke="#A5F3FC" stroke-width="2.2"/>
  <rect x="57" y="200" width="28" height="14" rx="7" fill="#164E63" stroke="#A5F3FC" stroke-width="2.2"/>
  <rect x="95" y="200" width="28" height="14" rx="7" fill="#164E63" stroke="#A5F3FC" stroke-width="2.2"/>
  <path d="M46 132 C30 135 24 150 28 164" stroke="#A5F3FC" stroke-width="10" stroke-linecap="round"/>
  <circle cx="29" cy="168" r="8" fill="#38BDF8" stroke="#E0F7FA" stroke-width="2.2"/>
  <path d="M134 132 C152 126 160 112 156 96" stroke="#A5F3FC" stroke-width="10" stroke-linecap="round"/>
  <circle cx="155" cy="91" r="8" fill="#38BDF8" stroke="#E0F7FA" stroke-width="2.2"/>
  <rect x="48" y="122" width="84" height="64" rx="18" fill="url(#fhBody)" stroke="#E0F7FA" stroke-width="2.5"/>
  <rect x="61" y="135" width="58" height="32" rx="7" fill="#083344" stroke="#67E8F9" stroke-width="2"/>
  <path d="M67 151 Q76 140 84 151 T101 151 T113 145" stroke="#5EEAD4" stroke-width="2.8" stroke-linecap="round" fill="none"/>
  <circle cx="69" cy="176" r="3.4" fill="#38BDF8"/>
  <circle cx="80" cy="176" r="3.4" fill="#5EEAD4"/>
  <rect x="96" y="172" width="22" height="8" rx="3" fill="#083344"/>
  <text x="107" y="178" text-anchor="middle" fill="#67E8F9" font-family="Space Mono, monospace" font-size="6.5" font-weight="700">FİZ</text>
  <rect x="76" y="112" width="28" height="12" rx="4" fill="#0E7490" stroke="#A5F3FC" stroke-width="2"/>
  <rect x="38" y="42" width="104" height="74" rx="22" fill="url(#fhBody)" stroke="#E0F7FA" stroke-width="2.6"/>
  <rect x="50" y="57" width="80" height="46" rx="13" fill="url(#fhVisor)" stroke="#67E8F9" stroke-width="2"/>
  <circle cx="74" cy="78" r="7" fill="#38BDF8"/>
  <circle cx="106" cy="78" r="7" fill="#38BDF8"/>
  <circle cx="76" cy="75.5" r="2.2" fill="#FFFFFF"/>
  <circle cx="108" cy="75.5" r="2.2" fill="#FFFFFF"/>
  <path d="M79 93 Q90 99 101 93" stroke="#5EEAD4" stroke-width="2.6" stroke-linecap="round" fill="none"/>
</svg>`;

// Grade plots share the same street grid and ground plane.
const CITY_X = 35.0;
const CITY_Z = 26.5;
const CAMPUS_W = 38.0;
const CAMPUS_D = 30.0;
const HUB_SIZE = 20.0;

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
    pos: [-CITY_X, 0, -CITY_Z],
    labelY: 12.2,
    camOffset: [-21.5, 18.5, 26.5],
    walkSpawn: [-CITY_X - 10.6, 2.15, -CITY_Z + 4.4],
    walkYaw: 0.08
  },
  {
    id: 'grade10',
    grade: 10,
    name: '10. Sınıf Kampüsü',
    fullName: '10. Sınıf · Enerji, Elektrik & Dalga Üniversitesi',
    sub: 'Mühendislik Fakültesi · Yüksek Gerilim Trafo · Rüzgar & Güneş Parkı · Akustik Amfi',
    holoMsg: 'Mekanik enerji, elektrik devreleri ve dalga deneyleri.',
    accent: '#F59E0B',
    accentHex: 0xf59e0b,
    pos: [CITY_X, 0, -CITY_Z],
    labelY: 12.8,
    camOffset: [21.5, 19.0, 26.5],
    walkSpawn: [CITY_X + 10.2, 2.15, -CITY_Z + 5.6],
    walkYaw: 0.35
  },
  {
    id: 'grade11',
    grade: 11,
    name: '11. Sınıf Kampüsü',
    fullName: '11. Sınıf · Dinamik, Manyetizma & Optik Üniversitesi',
    sub: 'Optik Lazer Tareti · Titanyum Gözlemevi · Faraday Tesla Labı · Santrifüj Pisti',
    holoMsg: 'Atışlar, dinamik, elektrik-manyetizma ve optik deneyleri.',
    accent: '#00B8D9',
    accentHex: 0x00b8d9,
    pos: [-CITY_X, 0, CITY_Z],
    labelY: 13.5,
    camOffset: [-22.0, 19.2, 27.0],
    walkSpawn: [-CITY_X - 10.4, 2.15, CITY_Z + 4.8],
    walkYaw: -0.18
  },
  {
    id: 'grade12',
    grade: 12,
    name: '12. Sınıf Kampüsü',
    fullName: '12. Sınıf · Modern Fizik & Kuantum Üniversitesi',
    sub: 'Sinkrotron Hızlandırıcı · Kuantum Enstitüsü · Radyo İnterferometre · Kepler Pavyonu',
    holoMsg: 'Çembersel hareket, harmonik salınım, dalga girişimi ve modern fizik deneyleri.',
    accent: '#7C3AED',
    accentHex: 0x7c3aed,
    pos: [CITY_X, 0, CITY_Z],
    labelY: 12.8,
    camOffset: [22.0, 19.0, 27.0],
    walkSpawn: [CITY_X + 10.4, 2.15, CITY_Z + 5.8],
    walkYaw: 0.25
  },
  {
    id: 'sandbox',
    kind: 'sandbox',
    grade: 0,
    name: 'Serbest Lab',
    shortLabel: 'LAB',
    fullName: 'Serbest Lab · Açık İnovasyon & Prototip Kampüsü',
    sub: 'Cam Maker Atölyesi · Kinetik Jiroskop · Açık Hava Deney Masaları · Özgür Tasarım',
    holoMsg: 'Kendi mekanik, optik ve elektrik düzeneklerini serbestçe kurup test et.',
    accent: '#10B981',
    accentHex: 0x10b981,
    pos: [-74.0, 0, 0],
    campusW: 28.0,
    campusD: 24.0,
    labelY: 9.8,
    camOffset: [21.0, 14.5, 22.5],
    walkSpawn: [-66.5, 2.15, 3.8],
    walkYaw: 1.15
  },
  {
    id: 'museum',
    kind: 'museum',
    grade: 0,
    name: 'Bilim Müzesi',
    shortLabel: 'MÜZE',
    fullName: 'Bilim Tarihi Müzesi · Türk-İslam & Dünya Bilim Öncüleri',
    sub: '3B yürüyüş galerisi ve bilim tarihi sergileri',
    holoMsg: '3B galeriye girip Türk-İslam ve dünya bilim insanlarının keşiflerini incele.',
    accent: '#D97706',
    accentHex: 0xd97706,
    pos: [74.0, 0, 0],
    campusW: 28.0,
    campusD: 24.0,
    labelY: 13.4,
    camOffset: [-21.5, 15.5, 24.0],
    walkSpawn: [66.5, 2.15, 3.8],
    walkYaw: -1.15
  },
  ...URBAN_DESTINATIONS
];

const CITY_DESTINATIONS_BY_ID = new Map(CITY_DESTINATIONS.map((c) => [c.id, c]));
const CITY_DESTINATIONS_BY_GRADE = new Map(
  CITY_DESTINATIONS.filter((c) => c.grade > 0).map((c) => [c.grade, c])
);
const FIELD_MONUMENTS_BY_ID = new Map(FIELD_MONUMENTS.map((m) => [m.id, m]));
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

const OVERVIEW_HOLO_MSG = 'Bir sınıf veya kampüs seçip deneylere geçebilirsin.';

const LIGHTING_PRESETS = {
  day: {
    fog: 0xcbe4f8,
    fogNear: 185,
    fogFar: 510,
    hemiSky: 0xc2e2ff,
    hemiGround: 0x6b6052,
    hemiInt: 0.48,
    sunColor: 0xfff3d9,
    sunInt: 3.15,
    sunPos: [84, 58, 52],
    fillColor: 0x9ec5e8,
    fillInt: 0.26,
    beaconOpacity: 0.14,
    poolOpacity: 0.0,
    headlightOpacity: 0.0,
    exposure: 1.04
  },
  dusk: {
    fog: 0x3b2c4c,
    fogNear: 155,
    fogFar: 420,
    hemiSky: 0xf4a272,
    hemiGround: 0x261f33,
    hemiInt: 0.44,
    sunColor: 0xff8538,
    sunInt: 3.25,
    sunPos: [-92, 22, -40],
    fillColor: 0x6d75b5,
    fillInt: 0.30,
    beaconOpacity: 0.30,
    poolOpacity: 0.48,
    headlightOpacity: 0.48,
    exposure: 1.06
  },
  night: {
    fog: 0x0a1326,
    fogNear: 140,
    fogFar: 380,
    hemiSky: 0x385891,
    hemiGround: 0x090f1d,
    hemiInt: 0.36,
    sunColor: 0xaad0ff,
    sunInt: 1.55,
    sunPos: [-58, 62, 46],
    fillColor: 0x22d3ee,
    fillInt: 0.24,
    beaconOpacity: 0.45,
    poolOpacity: 0.85,
    headlightOpacity: 0.88,
    exposure: 1.15
  }
};

const DEFAULT_CAM_POS = [14.0, 76.0, 150.0];
const DEFAULT_CAM_TARGET = [0, 1.5, 14.0];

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

/**
 * Continuous C1-smooth rounded-rectangle closed highway loop (ZERO teleporting!).
 * Returns exact world position (x, z), unit tangent (tx, tz), and local curvature (for realistic cornering speed!).
 */
function sampleRoundedRectLoop(s, halfX, halfZ, cornerR, out = {}) {
  const straightX = Math.max(0.1, 2 * (halfX - cornerR));
  const straightZ = Math.max(0.1, 2 * (halfZ - cornerR));
  const arcLen = 0.5 * Math.PI * cornerR;
  const totalLen = 2 * straightX + 2 * straightZ + 4 * arcLen;
  let d = ((s % totalLen) + totalLen) % totalLen;
  out.totalLen = totalLen;

  if (d < straightX) {
    out.x = -(halfX - cornerR) + d;
    out.z = -halfZ;
    out.tx = 1;
    out.tz = 0;
    out.curvature = 0;
    return out;
  }
  d -= straightX;
  if (d < arcLen) {
    const a = -Math.PI / 2 + d / cornerR;
    out.x = (halfX - cornerR) + Math.cos(a) * cornerR;
    out.z = -(halfZ - cornerR) + Math.sin(a) * cornerR;
    out.tx = -Math.sin(a);
    out.tz = Math.cos(a);
    out.curvature = 1 / cornerR;
    return out;
  }
  d -= arcLen;
  if (d < straightZ) {
    out.x = halfX;
    out.z = -(halfZ - cornerR) + d;
    out.tx = 0;
    out.tz = 1;
    out.curvature = 0;
    return out;
  }
  d -= straightZ;
  if (d < arcLen) {
    const a = d / cornerR;
    out.x = (halfX - cornerR) + Math.cos(a) * cornerR;
    out.z = (halfZ - cornerR) + Math.sin(a) * cornerR;
    out.tx = -Math.sin(a);
    out.tz = Math.cos(a);
    out.curvature = 1 / cornerR;
    return out;
  }
  d -= arcLen;
  if (d < straightX) {
    out.x = (halfX - cornerR) - d;
    out.z = halfZ;
    out.tx = -1;
    out.tz = 0;
    out.curvature = 0;
    return out;
  }
  d -= straightX;
  if (d < arcLen) {
    const a = Math.PI / 2 + d / cornerR;
    out.x = -(halfX - cornerR) + Math.cos(a) * cornerR;
    out.z = (halfZ - cornerR) + Math.sin(a) * cornerR;
    out.tx = -Math.sin(a);
    out.tz = Math.cos(a);
    out.curvature = 1 / cornerR;
    return out;
  }
  d -= arcLen;
  if (d < straightZ) {
    out.x = -halfX;
    out.z = (halfZ - cornerR) - d;
    out.tx = 0;
    out.tz = -1;
    out.curvature = 0;
    return out;
  }
  d -= straightZ;
  const a = Math.PI + d / cornerR;
  out.x = -(halfX - cornerR) + Math.cos(a) * cornerR;
  out.z = -(halfZ - cornerR) + Math.sin(a) * cornerR;
  out.tx = -Math.sin(a);
  out.tz = Math.cos(a);
  out.curvature = 1 / cornerR;
  return out;
}

export function createHomeCityWebGL({
  rootEl,
  getSims,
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
  let lightingMode = 'day';
  let weatherMode = 'clear';
  let physicsLayerOn = false;
  let interiorCutawayOn = false;
  let followMode = null;
  let activeMonumentId = null;
  let nearbyMonumentId = null;
  let searchQuery = '';
  let holoVisible = false;
  const autoTour = { active: false, index: 0, timer: 0 };
  const AUTO_TOUR_STOPS = [
    { pos: [14, 74, 148], tgt: [0, 1.5, 14], label: 'Boğaz & Vadi Metropolü' },
    { pos: [-56, 22, -4], tgt: [-35, 2, -26.5], label: '9. Sınıf Üniversitesi' },
    { pos: [-56, 16, -42], tgt: [-76, 3, -64], label: 'Akışkanlar & Rüzgâr Tüneli' },
    { pos: [56, 17, -42], tgt: [76, 4, -64], label: 'Gözlemevi & Uzay Üssü' },
    { pos: [56, 17, 18], tgt: [74, 3, 0], label: 'Bilim Tarihi Müzesi' },
    { pos: [56, 16, 44], tgt: [76, 3, 64], label: 'Enerji Vadisi & Santral' },
    { pos: [24, 14, 52], tgt: [40, 3, 70], label: 'Boğaz Akustik Amfisi' },
    { pos: [20, 15, 78], tgt: [0, 5, 100], label: 'Boğaz Asma Köprüsü' },
    { pos: [-9, 13, 54], tgt: [-24, 4, 72], label: 'Tarihi Boğaz İskelesi' },
    { pos: [-56, 16, 44], tgt: [-76, 4, 64], label: 'Boğaz Optik Feneri' },
    { pos: [-74, 17, 56], tgt: [-94, 7, 38], label: 'Mekanik Lunapark' },
    { pos: [-56, 16, 18], tgt: [-74, 3, 0], label: 'Serbest Lab' }
  ];
  const perfGuard = { frames: 0, accumDt: 0, dprTier: 0, goodStreak: 0 };
  const cityStore = createCityStore();
  let hudShell = null;
  let museumOpenSeq = 0;
  let deferredGlobalSearch = null;
  let deferredDrawerRender = null;
  const trafficStepper = createFixedTimestepRunner(1 / 60, 4);
  const _loopCur = { x: 0, z: 0, tx: 1, tz: 0, curvature: 0, totalLen: 1 };
  const _loopNext = { x: 0, z: 0, tx: 1, tz: 0, curvature: 0, totalLen: 1 };

  function syncHudMode(museumOpenOverride = null) {
    const museumOpen = museumOpenOverride !== null
      ? Boolean(museumOpenOverride)
      : Boolean(museumInteriorCtrl?.isOpen?.());
    cityStore.actions.syncHudMode({
      museumOpen,
      smartboard: smartboardMode,
      walk: walkState.active
    });
  }

  const EXPLORED_KEY = 'fizik_explored_sims';
  const exploredStorage = createVersionedStorage(EXPLORED_KEY, {
    version: 1,
    fallback: () => [],
    migrate: (raw) => (Array.isArray(raw) ? raw.map(String) : [])
  });
  const exploredSims = new Set(exploredStorage.read());

  const cityProgressCache = new Map();
  let cityProgressKey = '';

  function getCityProgress(cityId) {
    const allLen = typeof getSims === 'function' ? (getSims()?.length || 0) : 0;
    const nextKey = `${allLen}:${exploredSims.size}`;
    if (nextKey !== cityProgressKey) {
      cityProgressKey = nextKey;
      cityProgressCache.clear();
    }
    let cached = cityProgressCache.get(cityId);
    if (cached === undefined) {
      const total = Math.max(1, getCitySims(cityId).length);
      cached = getCityExploredCount(cityId) / total;
      cityProgressCache.set(cityId, cached);
    }
    return cached;
  }

  function markSimExplored(sim) {
    if (!sim?.code) return;
    exploredSims.add(String(sim.code));
    cityProgressCache.clear();
    exploredStorage.write([...exploredSims]);
    refreshCounts();
  }

  function getCityExploredCount(cityId) {
    const sims = getCitySims(cityId);
    let n = 0;
    for (const s of sims) {
      if (exploredSims.has(String(s.code))) n++;
    }
    return n;
  }

  // DOM refs
  let shellEl = null;
  let canvasEl = null;
  let labelsLayerEl = null;
  let drawerEl = null;
  let dockRowEl = null;
  let holoStageEl = null;
  let minimapCanvasEl = null;
  let minimapCtx = null;
  let minimapBgCanvas = null;
  let minimapBgKey = '';
  let minimapModeEl = null;
  const pinCache = new Map();
  let pinProjVec = null;
  let questCardEl = null;
  let nearPromptEl = null;
  let globalSearchInputEl = null;
  let globalSearchResultsEl = null;
  const pinEls = new Map();

  // Living Metropolis & Photoreal sub-controllers
  let monorailCtrl = null;
  let campusLifeCtrl = null;
  let monumentsCtrl = null;
  let weatherCtrl = null;
  let physicsOverlayCtrl = null;
  let cutawayCtrl = null;
  let centralPlazaCtrl = null;
  let urbanCity = null;
  let boardOverlayCtrl = null;
  let touchJoyCtrl = null;
  let smartboardMode = false;
  let deviceProfile = null;
  let museumInteriorCtrl = null;
  const followPickMeshes = [];

  async function openMuseumInterior(scientistId = null) {
    if (!shellEl) return;
    const seq = ++museumOpenSeq;
    preloadScientistPortraits();
    try {
      if (!museumInteriorCtrl) {
        const { createMuseumInterior3D } = await preloadMuseumInteriorModule();
        if (seq !== museumOpenSeq || !shellEl || !openState) return;
        if (!museumInteriorCtrl) {
          museumInteriorCtrl = createMuseumInterior3D({
            hostEl: shellEl,
            getSims,
            onSelectSim: (sim) => {
              markSimExplored(sim);
              close();
              onSelectSim?.(sim);
            },
            onExit: () => {
              syncHudMode(false);
              if (openState && webglReady && !animId) {
                clock?.getDelta();
                animate();
              }
            }
          });
        }
      }
      if (seq !== museumOpenSeq || !openState) return;
      stop(); // Pause outer city WebGL loop while exploring 3D museum interior for full 60fps
      syncHudMode(true);
      museumInteriorCtrl.open(scientistId);
      hudShell?.announce('3B Bilim Tarihi Müzesi açıldı.');
    } catch (err) {
      console.error('3B Bilim Müzesi yüklenemedi:', err);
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
  let hemiLight = null;
  let sunLight = null;
  let fillLight = null;
  let skyCtrl = null;
  let archMats = null;
  let postComposer = null;
  let envMapTex = null;
  let envMapRenderTarget = null;
  let clock = null;
  let resizeObs = null;
  let viewportW = 0;
  let viewportH = 0;
  let followDesPos = null;
  let followDesTgt = null;
  let nearPromptLabelEl = null;
  let lastNearPromptShow = null;
  let lastNearPromptText = '';

  const beaconMats = [];
  const lightPoolMats = [];
  const headlightBeamMats = [];
  const cityGroups = new Map();
  const cityPickMeshes = [];
  const instancedStreetLampSpots = [];
  const instancedOakSpots = [];
  const instancedCypressSpots = [];
  let glbOakLodCtrl = null;
  let instancingStats = null;
  let sceneGeneration = 0;

  function flushInstancedCityProps() {
    const summary = {
      streetLamps: null,
      cypresses: null,
      oaks: null,
      glbPocketOaks: null,
      totalSourceMeshes: 0,
      totalDrawCalls: 0,
      totalDrawCallsSaved: 0
    };
    const record = (key, res) => {
      if (!res) return;
      summary[key] = {
        instances: res.instanceCount,
        meshesPerInstance: res.meshesPerInstance,
        sourceMeshes: res.sourceMeshCount,
        drawCalls: res.drawCalls,
        drawCallsSaved: res.drawCallsSaved
      };
      summary.totalSourceMeshes += res.sourceMeshCount;
      summary.totalDrawCalls += res.drawCalls;
      summary.totalDrawCallsSaved += res.drawCallsSaved;
      if (res.meshes.length > 0) scene.add(res.group);
    };

    if (instancedStreetLampSpots.length > 0) {
      const lampTpl = createCampusStreetLamp(THREE, archMats, lightPoolMats, 1.0);
      lampTpl.traverse((obj) => {
        if (!obj.isMesh) return;
        const isLightPool = Boolean(obj.material && obj.material.map === archMats.softLightPoolTex);
        obj.castShadow = !isLightPool;
        obj.receiveShadow = !isLightPool;
      });
      record(
        'streetLamps',
        createInstancedFromTemplate(THREE, lampTpl, instancedStreetLampSpots, {
          name: 'City_Instanced_StreetLamps'
        })
      );
      instancedStreetLampSpots.length = 0;
    }
    if (instancedCypressSpots.length > 0) {
      const cypressTpl = createCypressTree(THREE, 1.0);
      cypressTpl.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
      });
      record(
        'cypresses',
        createInstancedFromTemplate(THREE, cypressTpl, instancedCypressSpots, {
          name: 'City_Instanced_CampusCypresses'
        })
      );
      instancedCypressSpots.length = 0;
    }
    if (instancedOakSpots.length > 0) {
      const oakTpl = createRealisticTree(THREE, 1.0);
      oakTpl.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
      });
      record(
        'oaks',
        createInstancedFromTemplate(THREE, oakTpl, instancedOakSpots, {
          name: 'City_Instanced_CampusOaks'
        })
      );
      instancedOakSpots.length = 0;
    }
    instancingStats = summary;
  }
  const animState = {
    turbines: [],
    cars: [],
    ships: [],
    radarDishes: [],
    acceleratorPulse: null,
    synchOrbit: null,
    observatoryDome: null,
    laserBeam: null,
    holoRings: [],
    centerHoloSprite: null,
    fountainPlumes: [],
    flagPivots: [],
    waterStreams: [],
    gaugeFloats: [],
    coronaRings: [],
    centrifugeArms: [],
    customUpdaters: []
  };

  const walkState = {
    active: false,
    yaw: 0,
    pitch: -0.05,
    height: 2.15,
    keys: new Set(),
    virtualKeys: new Set(),
    dragging: false,
    lastX: 0,
    lastY: 0,
    bobPhase: 0,
    joyX: 0,
    joyY: 0,
    sprint: false
  };
  let walkHudEl = null;
  let walkToggleBtn = null;

  const lightTween = {
    active: false,
    fromMode: 'day',
    toMode: 'day',
    t: 1,
    dur: 0.65
  };

  const camTween = {
    active: false,
    startPos: null,
    endPos: null,
    startTarget: null,
    endTarget: null,
    t: 0,
    dur: 0.82
  };

  let ptrDownX = 0;
  let ptrDownY = 0;
  let ptrMoved = false;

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
              <div class="city-campus-panel" role="menu" aria-label="Tematik kampüsler">
                <button type="button" class="city-campus-item" data-city-jump="aero" aria-pressed="false">${getCampusIconEmblem('aero', '#0891B2', 'sm')}<span class="city-campus-item-label">Rüzgâr Tüneli &amp; Akış</span><span class="city-campus-item-count" data-campus-count="aero"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="observatory" aria-pressed="false">${getCampusIconEmblem('observatory', '#4F46E5', 'sm')}<span class="city-campus-item-label">Gözlemevi &amp; Uzay</span><span class="city-campus-item-count" data-campus-count="observatory"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="energy" aria-pressed="false">${getCampusIconEmblem('energy', '#059669', 'sm')}<span class="city-campus-item-label">Enerji Vadisi</span><span class="city-campus-item-count" data-campus-count="energy"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="optics" aria-pressed="false">${getCampusIconEmblem('optics', '#0284C7', 'sm')}<span class="city-campus-item-label">Boğaz Optik Feneri</span><span class="city-campus-item-count" data-campus-count="optics"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="pier" aria-pressed="false">${getCampusIconEmblem('pier', '#B45309', 'sm')}<span class="city-campus-item-label">Tarihi Vapur İskelesi</span><span class="city-campus-item-count" data-campus-count="pier"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="ferris" aria-pressed="false">${getCampusIconEmblem('ferris', '#E11D48', 'sm')}<span class="city-campus-item-label">Mekanik Lunapark</span><span class="city-campus-item-count" data-campus-count="ferris"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="amphitheater" aria-pressed="false">${getCampusIconEmblem('amphitheater', '#7C3AED', 'sm')}<span class="city-campus-item-label">Akustik Konser Amfisi</span><span class="city-campus-item-count" data-campus-count="amphitheater"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="sandbox" aria-pressed="false">${getCampusIconEmblem('sandbox', '#10B981', 'sm')}<span class="city-campus-item-label">Serbest Lab</span><span class="city-campus-item-count" data-campus-count="sandbox"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="museum" aria-pressed="false">${getCampusIconEmblem('museum', '#D97706', 'sm')}<span class="city-campus-item-label">Bilim Müzesi</span><span class="city-campus-item-count" data-campus-count="museum"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="transport" aria-pressed="false">${getCampusIconEmblem('transport', '#C8782D', 'sm')}<span class="city-campus-item-label">Ulaşım &amp; Test</span><span class="city-campus-item-count" data-campus-count="transport"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="structures" aria-pressed="false">${getCampusIconEmblem('structures', '#237F78', 'sm')}<span class="city-campus-item-label">Deprem &amp; Yapı</span><span class="city-campus-item-count" data-campus-count="structures"></span></button>
                <button type="button" class="city-campus-item" data-city-jump="repair" aria-pressed="false">${getCampusIconEmblem('repair', '#B45442', 'sm')}<span class="city-campus-item-label">Tamir &amp; Görev</span><span class="city-campus-item-count" data-campus-count="repair"></span></button>
              </div>
            </details>
          </div>

          <div class="city-actions">
            <button type="button" id="btnCityWalkMode" class="city-icon-btn city-walk-btn" aria-pressed="false" title="Sokak seviyesinde gez (WASD)">Sokakta Gez</button>
            <div class="city-light-bar" role="group" aria-label="Işık modu">
              <button type="button" class="city-icon-btn active" data-city-light-btn="day" aria-pressed="true">Gündüz</button>
              <button type="button" class="city-icon-btn" data-city-light-btn="dusk" aria-pressed="false">Günbatımı</button>
              <button type="button" class="city-icon-btn" data-city-light-btn="night" aria-pressed="false">Gece</button>
            </div>
            <button type="button" id="btnCityBackClassic" class="city-back-pill" title="2B Deney Listesine Dön">2B Görünüm</button>
          </div>
        </header>

        <!-- KAMPÜS ARAÇLARI (Sade ve Eğitim Odaklı) -->
        <button type="button" id="btnCityMobileTools" class="city-mobile-tools-toggle" aria-expanded="false" aria-controls="cityLiveTools">Araçlar ▾</button>
        <div id="cityLiveTools" class="city-live-tools" role="toolbar" aria-label="Kampüs Araçları">
          <button type="button" id="btnCityPhysicsLayer" class="city-tool-pill" aria-pressed="false" title="Canlı Fizik Vektörlerini Aç/Kapat">
            <span class="ctp-dot"></span>Fizik Katmanı
          </button>
          <button type="button" id="btnCityCutaway" class="city-tool-pill" aria-pressed="false" title="Fakülte Binalarının İç Laboratuvar Kesitini Göster">
            <span class="ctp-dot"></span>İç Kesit
          </button>
          <button type="button" id="btnCityAutoTour" class="city-tool-pill" aria-pressed="false" title="Şehrin tüm kampüsleri ve Boğaz Köprüsü arasında otomatik tur">
            <span class="ctp-dot"></span>Şehir Turu
          </button>
          <button type="button" id="btnCityFollowTransit" class="city-tool-pill" aria-pressed="false">Treni Takip Et</button>
          <button type="button" id="btnCityFollowFerry" class="city-tool-pill" aria-pressed="false">Vapuru Takip Et</button>
          <button type="button" id="btnCityQuality" class="city-tool-pill active" aria-pressed="true" title="Bloom ve Sinematik Efektleri Aç/Kapat (Yüksek FPS için kapatabilirsiniz)">
            <span class="ctp-dot"></span>Sinematik
          </button>
          <button type="button" id="btnCityBoardMode" class="city-tool-pill" aria-pressed="false" title="Akıllı Tahta Büyük Punto ve Sunum Modu">
            <span class="ctp-dot"></span>Tahta Modu
          </button>
          <button type="button" id="btnCityDrawOverlay" class="city-tool-pill" aria-pressed="false" title="3B Şehir Üstünde Kalem, Vektör Oku ve Lazer İşaretçi">
            <span class="ctp-dot"></span>Kalem / Lazer
          </button>
          <button type="button" id="btnCityResetCam" class="city-tool-pill" title="Genel Bakışa Dön">Genel Bakış</button>
          <button type="button" id="btnCityToggleHolo" class="city-tool-pill" aria-pressed="false">Ekin ve FİZ</button>
        </div>

        <!-- INTERACTIVE TACTICAL MINIMAP & COMPASS (Bottom-Right) -->
        <div id="cityMinimapWrap" class="city-minimap-wrap" aria-label="Etkileşimli Kampüs Mini Haritası">
          <div class="city-minimap-head">
            <span id="cityMinimapMode" class="city-minimap-mode">KUŞ BAKIŞI</span>
            <span class="city-minimap-compass" title="Kuzey">K ▲</span>
          </div>
          <canvas id="cityMinimapCanvas" width="168" height="122" title="Haritaya tıklayarak o noktaya uçun"></canvas>
        </div>

        <!-- WALK-MODE PROXIMITY MONUMENT PROMPT -->
        <button type="button" id="cityNearPrompt" class="city-near-prompt" aria-hidden="true" inert>
          <kbd>E</kbd> <span id="cityNearPromptLabel">Saha Görevini Aç</span>
        </button>

        <!-- CONTEXTUAL FIELD DISCOVERY QUEST CARD -->
        <aside id="cityFieldQuestCard" class="city-quest-card" aria-hidden="true" inert aria-label="Saha Fizik Görevi">
          <div class="city-quest-head">
            <span id="cityQuestBadge" class="city-quest-badge">SAHA GÖREVİ</span>
            <button type="button" id="btnCityQuestClose" class="city-quest-close" aria-label="Görevi kapat">✕</button>
          </div>
          <h3 id="cityQuestTitle" class="city-quest-title"></h3>
          <p id="cityQuestQuestion" class="city-quest-question"></p>
          <div id="cityQuestOptions" class="city-quest-options"></div>
          <p id="cityQuestFeedback" class="city-quest-feedback" aria-live="polite"></p>
          <div class="city-quest-foot">
            <button type="button" id="btnCityQuestOpenSim" class="city-quest-cta">İlgili Deneyi Başlat →</button>
          </div>
        </aside>

        <div id="cityWalkHud" class="city-walk-hud" aria-hidden="true">
          <div class="city-walk-pad" role="group" aria-label="Yürüyüş kontrolleri">
            <button type="button" class="city-walk-key" data-walk-key="KeyW" title="İleri (W)">▲</button>
            <button type="button" class="city-walk-key" data-walk-key="KeyS" title="Geri (S)">▼</button>
            <button type="button" class="city-walk-key" data-walk-key="KeyA" title="Sola (A)">◀</button>
            <button type="button" class="city-walk-key" data-walk-key="KeyD" title="Sağa (D)">▶</button>
            <button type="button" class="city-walk-key" data-walk-key="KeyE" title="Yüksel (E)">+</button>
            <button type="button" class="city-walk-key" data-walk-key="KeyQ" title="Alçal (Q)">−</button>
          </div>
          <div class="city-walk-info"><strong>WASD / Oklar:</strong> Yürü · <strong>Sürükle:</strong> 360° Bak · <strong>Shift:</strong> Hızlı · <strong>Q/E:</strong> İrtifa</div>
          <button type="button" id="btnCityExitWalk" class="city-walk-exit">Kuş Bakışı (ESC)</button>
        </div>

        <!-- EKİN & FİZ HOLOGRAM HUD CARD (3D World Hologram stands directly in the Central Blue Plaza!) -->
        <aside id="cityHoloStage" class="city-holo-stage is-overview hidden-holo" aria-label="Ekin ve FİZ Hologram Rehberi" aria-hidden="true" inert>
          <div class="city-holo-emitter">
            <div class="city-holo-beam" aria-hidden="true"></div>
            <div class="city-holo-figures">
              <img src="${getEkinCutoutUrl()}" alt="Ekin Hologramı" class="city-holo-ekin" decoding="async" />
              <div class="city-holo-fiz" title="FİZ Hologramı">${FIZ_HOLO_SVG}</div>
              <div class="city-holo-scanlines" aria-hidden="true"></div>
            </div>
            <div class="city-holo-pad" aria-hidden="true">
              <span class="city-holo-ring"></span>
            </div>
          </div>

          <div class="city-holo-card">
            <div class="city-holo-head">
              <span class="city-holo-status"><i aria-hidden="true"></i>HOLOGRAM · EKİN &amp; FİZ</span>
              <button type="button" id="btnCityCloseHolo" class="city-holo-close" aria-label="Hologramı gizle">✕</button>
            </div>
            <div id="cityHoloTitle" class="city-holo-title">Bilim Meydanı</div>
            <p id="cityHoloMsg" class="city-holo-msg">${escapeHtml(OVERVIEW_HOLO_MSG)}</p>
          </div>
        </aside>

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
          <button type="button" id="btnCityWalkThisCampus" class="city-drawer-walk-cta"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="M9 20l2-6 3 2v4"/><path d="M10 14l-2-4 4-2 3 2 2-2"/></svg><span>Bu Kampüsün İçinde Gez (WASD)</span></button>
          <div id="cityDrawerUnits" class="city-drawer-units" role="group" aria-label="Ünite filtresi"></div>
          <div class="city-drawer-search">
            <input type="search" id="cityDrawerSearchInput" placeholder="Bu şehirde deney ara..." aria-label="Şehirde deney ara" autocomplete="off" />
          </div>
          <div class="city-sim-list" role="list"></div>
        </aside>
      </div>
    `;

    shellEl = rootEl.querySelector('#cityWebglShell');
    hudShell?.dispose?.();
    hudShell = attachCityHudShell(shellEl, cityStore);
    canvasEl = shellEl.querySelector('.city-canvas');
    labelsLayerEl = shellEl.querySelector('.city-labels-layer');
    drawerEl = shellEl.querySelector('#cityDrawer');
    dockRowEl = shellEl.querySelector('.city-dock-row');
    holoStageEl = shellEl.querySelector('#cityHoloStage');
    walkHudEl = shellEl.querySelector('#cityWalkHud');
    walkToggleBtn = shellEl.querySelector('#btnCityWalkMode');
    minimapCanvasEl = shellEl.querySelector('#cityMinimapCanvas');
    minimapCtx = minimapCanvasEl ? minimapCanvasEl.getContext('2d') : null;
    minimapModeEl = shellEl.querySelector('#cityMinimapMode');
    questCardEl = shellEl.querySelector('#cityFieldQuestCard');
    nearPromptEl = shellEl.querySelector('#cityNearPrompt');
    globalSearchInputEl = shellEl.querySelector('#cityGlobalSearchInput');
    globalSearchResultsEl = shellEl.querySelector('#cityGlobalSearchResults');

    buildDockAndPins();
    boardOverlayCtrl = createCityBoardOverlay(shellEl, {
      onActiveChange: (isOn) => {
        const btn = shellEl?.querySelector('#btnCityDrawOverlay');
        btn?.classList.toggle('active', isOn);
        btn?.setAttribute('aria-pressed', String(isOn));
      }
    });
    touchJoyCtrl = createTouchJoystick(shellEl, walkState);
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
        ${getCampusIconEmblem(c.id, c.accent, 'sm')}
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
        ${getCampusIconEmblem(c.id, c.accent, 'pin')}
        <span class="city-pin-name">${escapeHtml(c.name)}</span>
        <span class="city-pin-count">0</span>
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
    for (const c of CITY_DESTINATIONS) {
      let countTxt;
      let pinTxt;
      if (c.kind === 'sandbox' || c.kind === 'museum' || c.kind === 'shared') {
        countTxt = '';
        pinTxt = '';
      } else {
        const count = getCitySims(c.id).length;
        countTxt = String(count);
        pinTxt = String(count);
      }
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
        pin.classList.toggle('active', activeCityId === c.id);
      }
      const ddCount = shellEl.querySelector(`[data-campus-count="${c.id}"]`);
      if (ddCount) {
        const shortCount = (c.kind === 'sandbox' || c.kind === 'museum' || c.kind === 'shared') ? '' : countTxt;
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

  function updateHologramBriefing(cityId) {
    if (!shellEl) return;
    const titleEl = shellEl.querySelector('#cityHoloTitle');
    const msgEl = shellEl.querySelector('#cityHoloMsg');
    if (!titleEl || !msgEl) return;
    const city = CITY_DESTINATIONS_BY_ID.get(cityId);

    if (!city) {
      titleEl.textContent = 'Bilim Meydanı';
      msgEl.textContent = OVERVIEW_HOLO_MSG;
      if (holoStageEl) {
        holoStageEl.classList.add('is-overview');
        holoStageEl.classList.remove('is-docked');
      }
    } else {
      titleEl.textContent = city.fullName;
      msgEl.textContent = city.holoMsg || city.description;
      if (holoStageEl) {
        holoStageEl.classList.remove('is-overview');
        holoStageEl.classList.add('is-docked');
      }
    }

    // Trigger subtle hologram pulse feedback when briefing changes
    if (holoStageEl && !prefersReducedMotion()) {
      holoStageEl.classList.remove('holo-pulse');
      void holoStageEl.offsetWidth;
      holoStageEl.classList.add('holo-pulse');
    }
  }

  function setHoloVisible(visible) {
    holoVisible = Boolean(visible);
    holoStageEl?.classList.toggle('hidden-holo', !holoVisible);
    holoStageEl?.toggleAttribute('inert', !holoVisible);
    holoStageEl?.setAttribute('aria-hidden', String(!holoVisible));
    shellEl?.querySelector('#btnCityToggleHolo')?.setAttribute('aria-pressed', String(holoVisible));
    if (animState.centerHoloSprite) animState.centerHoloSprite.visible = holoVisible;
  }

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
      emblemSlot.innerHTML = getCampusIconEmblem(city.id, city.accent, 'lg');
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

    // SPECIAL DRAWER 1: SERBEST LAB KAMPÜSÜ
    if (city.kind === 'sandbox') {
      drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
      const drawerSub = drawerEl.querySelector('.city-drawer-sub');
      drawerSub.textContent = city.sub || '';
      drawerSub.hidden = !drawerSub.textContent;
      if (unitsEl) unitsEl.innerHTML = '';
      if (searchWrap) searchWrap.style.display = 'none';
      listEl.innerHTML = `
        <div class="city-sandbox-panel">
          <button type="button" class="city-sandbox-cta" id="btnCityLaunchSandbox">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            <span>Serbest Deney Laboratuvarını Aç</span>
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
            </div>
          `;
          card.querySelector('.city-sci-gallery-btn')?.addEventListener('click', () => {
            openMuseumInterior(sc.id);
          });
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

    if (searchWrap) searchWrap.style.display = '';
    if (searchInputEl) searchInputEl.placeholder = 'Bu kampüste deney ara…';
    drawerEl.querySelector('.city-drawer-title').textContent = city.fullName;
    const drawerSub = drawerEl.querySelector('.city-drawer-sub');
    const subText = city.kind === 'shared' ? (city.description || city.sub || '') : '';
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

    if (!sims.length) {
      listEl.innerHTML = `<div class="city-sim-empty">Bu ünitede veya aramada deney bulunamadı.</div>`;
    } else {
      listEl.innerHTML = '';
      if (city.id === 'observatory') {
        const launchBtn = document.createElement('button');
        launchBtn.type = 'button';
        launchBtn.id = 'btnCityLaunchRocket';
        launchBtn.className = 'city-museum-enter-cta';
        launchBtn.textContent = 'Roketi Fırlat ve Yörüngeyi İzle';
        launchBtn.addEventListener('click', () => {
          const entry = cityGroups.get('observatory');
          entry?.actions?.launchRocket?.();
          flyCameraTo([city.pos[0] - 24, 18.5, city.pos[2] + 26], [city.pos[0] + 5, 11.0, city.pos[2]]);
        });
        listEl.appendChild(launchBtn);
      }
      for (const sim of sims) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'city-sim-item';
        item.setAttribute('role', 'listitem');
        const label = typeof getCurriculumLabel === 'function' ? getCurriculumLabel(sim) : sim.code;
        item.innerHTML = `
          <div class="city-sim-meta">
            <span class="city-sim-code">${escapeHtml(label)}</span>
            <span class="city-sim-grade">${escapeHtml(sim.theme || '')}</span>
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

  function syncWalkHudUI() {
    if (walkHudEl) {
      walkHudEl.classList.toggle('open', walkState.active);
      walkHudEl.setAttribute('aria-hidden', String(!walkState.active));
    }
    if (walkToggleBtn) {
      walkToggleBtn.classList.toggle('active', walkState.active);
      walkToggleBtn.setAttribute('aria-pressed', String(walkState.active));
    }
    touchJoyCtrl?.setVisible(walkState.active);
    if (canvasEl && walkState.active) {
      canvasEl.style.cursor = 'crosshair';
    }
  }

  function enterWalkMode(cityId = activeCityId) {
    if (!webglReady || !camera) return;
    walkState.active = true;
    walkState.keys.clear();
    walkState.virtualKeys.clear();
    camTween.active = false;
    if (controls) controls.enabled = false;

    const city = CITY_DESTINATIONS_BY_ID.get(cityId);
    if (city && city.walkSpawn) {
      activeCityId = city.id;
      refreshCounts();
      camera.position.set(...city.walkSpawn);
      walkState.yaw = city.walkYaw ?? 0;
      walkState.pitch = -0.05;
      walkState.height = city.walkSpawn[1];
    } else {
      // Spawn right on the Central Hologram Plaza looking north toward the bridge & campuses!
      camera.position.set(0, 2.25, 8.6);
      walkState.yaw = 0;
      walkState.pitch = -0.04;
      walkState.height = 2.25;
    }

    // Close drawer & hide floating holo card while strolling so viewport is completely open
    setDrawerOpen(false);
    if (followMode) setFollowTarget(null);
    setHoloVisible(false);
    applyWalkCameraOrientation();
    syncWalkHudUI();
    syncHudMode();
    hudShell?.announce(city ? `${city.name} yürüyüş modu açıldı.` : 'Yürüyüş modu açıldı.');
  }

  function exitWalkMode(flyBack = true) {
    if (!walkState.active) return;
    walkState.active = false;
    walkState.keys.clear();
    walkState.virtualKeys.clear();
    walkState.dragging = false;
    if (controls) {
      controls.enabled = true;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      controls.target.copy(camera.position).addScaledVector(forward, 12);
      controls.target.y = Math.max(0.5, controls.target.y);
      controls.update();
    }
    syncWalkHudUI();
    syncHudMode();
    hudShell?.announce('Kuş bakışı şehir görünümüne dönüldü.');
    if (flyBack) {
      if (activeCityId) focusDistrict(activeCityId);
      else flyCameraTo(DEFAULT_CAM_POS, DEFAULT_CAM_TARGET);
    }
  }

  function applyWalkCameraOrientation() {
    if (!camera) return;
    const euler = new THREE.Euler(walkState.pitch, walkState.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  }

  // --------------------------------------------------------------------------
  // LIVING METROPOLIS CONTROLS (Weather, Physics Layer, Cutaway, Follow, Quest, Search, Minimap)
  // --------------------------------------------------------------------------

  const WEATHER_LABELS = { clear: 'Açık', rain: 'Yağmur', fog: 'Sisli', wind: 'Rüzgarlı' };
  const WEATHER_ORDER = ['clear', 'rain', 'fog', 'wind'];

  function setWeatherMode(nextMode) {
    weatherMode = WEATHER_LABELS[nextMode] ? nextMode : 'clear';
    weatherCtrl?.setMode(weatherMode);
    if (archMats?.asphalt) {
      // Wet asphalt: lower roughness + stronger environment reflections in rain.
      const wet = weatherMode === 'rain';
      archMats.asphalt.roughness = wet ? 0.42 : 0.88;
      archMats.asphalt.metalness = wet ? 0.16 : 0.04;
      archMats.asphalt.envMapIntensity = wet ? 1.35 : 1.0;
      archMats.asphalt.needsUpdate = true;
    }
    if (webglReady) applyLightingBlend(lightingMode, lightingMode, 1);
  }

  function setPhysicsLayer(on) {
    physicsLayerOn = Boolean(on);
    physicsOverlayCtrl?.setVisible(physicsLayerOn);
    if (renderer) renderer.shadowMap.needsUpdate = true;
    const btn = shellEl?.querySelector('#btnCityPhysicsLayer');
    if (btn) {
      btn.classList.toggle('active', physicsLayerOn);
      btn.setAttribute('aria-pressed', String(physicsLayerOn));
    }
  }

  function setInteriorCutaway(on) {
    interiorCutawayOn = Boolean(on);
    cutawayCtrl?.setEnabled(interiorCutawayOn);
    if (renderer) renderer.shadowMap.needsUpdate = true;
    const btn = shellEl?.querySelector('#btnCityCutaway');
    if (btn) {
      btn.classList.toggle('active', interiorCutawayOn);
      btn.setAttribute('aria-pressed', String(interiorCutawayOn));
    }
  }

  function setAutoTour(on) {
    autoTour.active = Boolean(on);
    autoTour.timer = 0;
    const btn = shellEl?.querySelector('#btnCityAutoTour');
    if (btn) {
      btn.classList.toggle('active', autoTour.active);
      btn.setAttribute('aria-pressed', String(autoTour.active));
    }
    if (autoTour.active) {
      if (walkState.active) exitWalkMode(false);
      setFollowTarget(null);
      const stop = AUTO_TOUR_STOPS[autoTour.index % AUTO_TOUR_STOPS.length];
      flyCameraTo(stop.pos, stop.tgt, 1.5);
      if (minimapModeEl) minimapModeEl.textContent = 'OTOMATİK TUR';
    } else if (minimapModeEl && !followMode && !walkState.active) {
      minimapModeEl.textContent = 'KUŞ BAKIŞI';
    }
  }

  function setFollowTarget(target) {
    followMode = target || null;
    if (followMode && autoTour.active) setAutoTour(false);
    if (followMode && walkState.active) exitWalkMode(false);
    const ferryBtn = shellEl?.querySelector('#btnCityFollowFerry');
    if (ferryBtn) {
      const isFerry = followMode?.kind === 'ferry';
      ferryBtn.classList.toggle('active', isFerry);
      ferryBtn.setAttribute('aria-pressed', String(isFerry));
    }
    const transitBtn = shellEl?.querySelector('#btnCityFollowTransit');
    if (transitBtn) {
      const isTransit = Boolean(followMode && followMode.kind !== 'ferry');
      transitBtn.classList.toggle('active', isTransit);
      transitBtn.setAttribute('aria-pressed', String(isTransit));
    }
    if (minimapModeEl) {
      minimapModeEl.textContent = followMode
        ? `TAKİP · ${followMode.label.toUpperCase()}`
        : (walkState.active ? 'YÜRÜYÜŞ (WASD)' : 'KUŞ BAKIŞI');
    }
  }

  function cycleFollowMode() {
    if (!followMode) setFollowTarget({ kind: 'monorail', index: 0, label: 'Tramvay' });
    else if (followMode.kind === 'monorail') setFollowTarget({ kind: 'shuttle', index: 0, label: 'Servis' });
    else if (followMode.kind === 'shuttle') setFollowTarget({ kind: 'ferry', index: 0, label: 'Boğaz Vapuru' });
    else setFollowTarget(null);
  }

  function closeMonumentQuest() {
    activeMonumentId = null;
    if (questCardEl) {
      questCardEl.classList.remove('open');
      questCardEl.setAttribute('aria-hidden', 'true');
      questCardEl.setAttribute('inert', '');
    }
  }

  function openMonumentQuest(monumentId, flyToMonument = true) {
    const m = FIELD_MONUMENTS_BY_ID.get(monumentId);
    const city = m ? CITY_DESTINATIONS_BY_ID.get(m.cityId) : null;
    if (!m || !city || !questCardEl) return;

    activeMonumentId = m.id;
    questCardEl.style.setProperty('--dist-accent', city.accent);
    const qBadgeEl = questCardEl.querySelector('#cityQuestBadge');
    if (qBadgeEl) {
      qBadgeEl.innerHTML = `${getCampusIconEmblem(city.id, city.accent, 'pin')}<span>${escapeHtml(m.badge)}</span>`;
    }
    questCardEl.querySelector('#cityQuestTitle').textContent = m.title;
    questCardEl.querySelector('#cityQuestQuestion').textContent = m.question;
    const fbEl = questCardEl.querySelector('#cityQuestFeedback');
    fbEl.textContent = '';
    fbEl.className = 'city-quest-feedback';

    const optsEl = questCardEl.querySelector('#cityQuestOptions');
    optsEl.innerHTML = '';
    m.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-quest-opt';
      btn.textContent = `${['A', 'B', 'C'][idx]}) ${optText}`;
      btn.addEventListener('click', () => {
        optsEl.querySelectorAll('.city-quest-opt').forEach((b, i) => {
          b.classList.toggle('is-correct', i === m.correct);
          b.classList.toggle('is-wrong', i === idx && idx !== m.correct);
          b.disabled = true;
        });
        const ok = idx === m.correct;
        fbEl.textContent = ok ? `Doğru! ${m.explanation}` : `Tekrar düşün: ${m.explanation}`;
        fbEl.className = `city-quest-feedback ${ok ? 'ok' : 'warn'}`;
      });
      optsEl.appendChild(btn);
    });

    const openBtn = questCardEl.querySelector('#btnCityQuestOpenSim');
    if (openBtn) {
      openBtn.onclick = () => {
        const all = typeof getSims === 'function' ? getSims() : [];
        const sim = all.find((s) => s.code === m.simCode) || all.find((s) => s.code === m.fallbackCode) || all.find((s) => Number(s.grade) === m.grade);
        if (sim) {
          markSimExplored(sim);
          closeMonumentQuest();
          close();
          onSelectSim?.(sim);
        }
      };
    }

    questCardEl.classList.add('open');
    questCardEl.setAttribute('aria-hidden', 'false');
    questCardEl.removeAttribute('inert');

    if (flyToMonument && !walkState.active) {
      setFollowTarget(null);
      const wx = city.pos[0] + m.localPos[0];
      const wz = city.pos[2] + m.localPos[2];
      flyCameraTo([wx + 8.8, 7.6, wz + 10.2], [wx, 2.2, wz]);
    }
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
    const mx = ((wx + 108) / 216) * w;
    const my = ((wz + 82) / 200) * h;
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

    const [m1x, m1y] = worldToMinimap(-MONORAIL_LOOP.halfX, -MONORAIL_LOOP.halfZ, w, h);
    const [m2x, m2y] = worldToMinimap(MONORAIL_LOOP.halfX, MONORAIL_LOOP.halfZ, w, h);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(m1x, m1y, m2x - m1x, m2y - m1y);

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
    for (const tr of (monorailCtrl?.trains || [])) {
      const [tx, ty] = worldToMinimap(tr.leadCar.position.x, tr.leadCar.position.z, w, h);
      ctx.beginPath(); ctx.arc(tx, ty, 2.6, 0, Math.PI * 2); ctx.fill();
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
    const wx = nx * 216 - 108;
    const wz = nz * 200 - 82;
    setFollowTarget(null);
    if (walkState.active) {
      const clampedX = Math.max(-104, Math.min(104, wx));
      const maxZ = Math.abs(clampedX) < 3.4 ? 114 : 81;
      camera.position.set(clampedX, walkState.height, Math.max(-92, Math.min(maxZ, wz)));
      applyWalkCameraOrientation();
    } else {
      flyCameraTo([wx + 12, 22, wz + 22], [wx, 2.0, wz]);
    }
  }

  function bindHudEvents() {
    const campusMenuEl = shellEl.querySelector('#cityCampusMenu');
    shellEl.querySelectorAll('[data-city-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (campusMenuEl) campusMenuEl.open = false;
        if (autoTour.active) setAutoTour(false);
        const target = btn.dataset.cityJump;
        if (walkState.active) {
          if (target === 'overview') {
            exitWalkMode(false);
            resetOverview();
          } else {
            activeCityId = target;
            refreshCounts();
            enterWalkMode(target);
          }
          return;
        }
        if (target === 'overview') resetOverview();
        else focusDistrict(target);
      });
    });

    shellEl.addEventListener('pointerdown', (ev) => {
      if (campusMenuEl && campusMenuEl.open && !campusMenuEl.contains(ev.target)) {
        campusMenuEl.open = false;
      }
    });

    walkToggleBtn?.addEventListener('click', () => {
      if (walkState.active) exitWalkMode(true);
      else enterWalkMode(activeCityId || 'grade9');
    });
    shellEl.querySelector('#btnCityWalkThisCampus')?.addEventListener('click', () => {
      enterWalkMode(activeCityId || 'grade9');
    });
    shellEl.querySelector('#btnCityExitWalk')?.addEventListener('click', () => exitWalkMode(true));

    // Touch/mouse press-and-hold directional pad for Walk Mode
    shellEl.querySelectorAll('[data-walk-key]').forEach((btn) => {
      const code = btn.dataset.walkKey;
      const down = (ev) => { ev.preventDefault(); walkState.virtualKeys.add(code); };
      const up = () => walkState.virtualKeys.delete(code);
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up, { passive: true });
      btn.addEventListener('pointerleave', up, { passive: true });
      btn.addEventListener('pointercancel', up, { passive: true });
    });

    shellEl.querySelector('#btnCityCloseHolo')?.addEventListener('click', () => setHoloVisible(false));
    shellEl.querySelector('#btnCityPhysicsLayer')?.addEventListener('click', () => setPhysicsLayer(!physicsLayerOn));
    shellEl.querySelector('#btnCityCutaway')?.addEventListener('click', () => setInteriorCutaway(!interiorCutawayOn));
    shellEl.querySelector('#btnCityAutoTour')?.addEventListener('click', () => setAutoTour(!autoTour.active));
    shellEl.querySelector('#btnCityFollowFerry')?.addEventListener('click', () => {
      if (followMode?.kind === 'ferry') setFollowTarget(null);
      else setFollowTarget({ kind: 'ferry', index: 0, label: 'Boğaz Vapuru' });
    });
    shellEl.querySelector('#btnCityQuality')?.addEventListener('click', (ev) => {
      if (!postComposer) return;
      const nextOn = !postComposer.isEnabled();
      postComposer.setEnabled(nextOn);
      const btn = ev.currentTarget;
      btn.classList.toggle('active', nextOn);
      btn.setAttribute('aria-pressed', String(nextOn));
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
    shellEl.querySelector('#btnCityMobileTools')?.addEventListener('click', (ev) => {
      const rail = shellEl.querySelector('#cityLiveTools');
      if (!rail) return;
      const open = rail.classList.toggle('mobile-open');
      ev.currentTarget.setAttribute('aria-expanded', String(open));
      ev.currentTarget.textContent = open ? 'Araçlar ▴' : 'Araçlar ▾';
    });
    shellEl.querySelector('#btnCityQuestClose')?.addEventListener('click', () => closeMonumentQuest());
    nearPromptEl?.addEventListener('click', () => {
      if (nearbyMonumentId) openMonumentQuest(nearbyMonumentId, false);
    });
    minimapCanvasEl?.addEventListener('click', handleMinimapClick);
    deferredGlobalSearch = createDeferredScheduler(renderGlobalSearch);
    globalSearchInputEl?.addEventListener('input', () => deferredGlobalSearch.schedule());
    globalSearchInputEl?.addEventListener('focus', renderGlobalSearch);
    document.addEventListener('click', onDocumentClick);

    shellEl.querySelectorAll('[data-city-light-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setLightingMode(btn.dataset.cityLightBtn || 'day'));
    });

    shellEl.querySelector('#btnCityResetCam')?.addEventListener('click', () => {
      if (autoTour.active) setAutoTour(false);
      if (walkState.active) exitWalkMode(false);
      resetOverview();
    });
    shellEl.querySelector('#btnCityBackClassic')?.addEventListener('click', () => onBackToClassic?.());

    shellEl.querySelector('.city-drawer-close')?.addEventListener('click', () => {
      activeCityId = null;
      refreshCounts();
      renderDrawer();
      updateHologramBriefing(null);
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
    window.addEventListener('keyup', onKeyUp);
  }

  function resetOverview() {
    if (walkState.active) exitWalkMode(false);
    setFollowTarget(null);
    closeMonumentQuest();
    activeCityId = null;
    activeUnitFilter = 'all';
    refreshCounts();
    renderDrawer();
    updateHologramBriefing(null);
    flyCameraTo(DEFAULT_CAM_POS, DEFAULT_CAM_TARGET);
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (ev.key === 'Escape') {
      if (boardOverlayCtrl?.isActive()) {
        boardOverlayCtrl.setActive(false);
        return;
      }
      if (activeMonumentId) {
        closeMonumentQuest();
        return;
      }
      if (followMode) {
        setFollowTarget(null);
        return;
      }
      if (walkState.active) {
        exitWalkMode(true);
        return;
      }
      if (activeCityId) {
        activeCityId = null;
        refreshCounts();
        renderDrawer();
        updateHologramBriefing(null);
      }
      return;
    }

    if (walkState.active && ev.code === 'KeyE' && nearbyMonumentId) {
      openMonumentQuest(nearbyMonumentId, false);
      ev.preventDefault();
      return;
    }

    if (walkState.active) {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(ev.code)) {
        walkState.keys.add(ev.code);
        ev.preventDefault();
      }
    }
  }

  function onKeyUp(ev) {
    walkState.keys.delete(ev.code);
  }

  // --------------------------------------------------------------------------
  // PHOTOREALISTIC EXPANDED THREE.JS WEBGL METROPOLIS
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
      instancedStreetLampSpots.length = 0;
      instancedOakSpots.length = 0;
      instancedCypressSpots.length = 0;
      glbOakLodCtrl = null;
      instancingStats = null;
      deviceProfile = detectDevicePerfProfile();
      shellEl?.classList.toggle('is-touch-device', deviceProfile.isTouch);
      shellEl?.classList.toggle('is-compact-device', deviceProfile.isPhone || deviceProfile.isTablet);
      renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: !deviceProfile.isPhone,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // The city is static: refreshing ~550 shadow casters every frame is
      // wasted GPU work. Update shadows only when lighting/scene changes.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.35, 720);
      camera.position.set(...DEFAULT_CAM_POS);

      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, canvasEl);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.maxPolarAngle = Math.PI * 0.482;
        controls.minPolarAngle = 0.14;
        controls.minDistance = 5.5;
        controls.maxDistance = 198;
        controls.target.set(...DEFAULT_CAM_TARGET);
        controls.update();
      }

      raycaster = new THREE.Raycaster();
      clock = new THREE.Clock();

      skyCtrl = createAtmosphericSkyDome(THREE);
      scene.add(skyCtrl.mesh);

      archMats = createArchMaterials(THREE);

      buildLights();
      urbanCity = buildUrbanCity(THREE, scene, {
        campusWidth: CAMPUS_W, campusDepth: CAMPUS_D, gradeX: CITY_X, gradeZ: CITY_Z, hubSize: HUB_SIZE
      });
      if (urbanCity?.update) animState.customUpdaters.push(urbanCity.update);
      if (urbanCity?.ferry) animState.ships.push(urbanCity.ferry);
      buildScienceSquare();
      buildFourExpandedGradeCities();
      buildStreetTraffic();
      flushInstancedCityProps();

      // Living Metropolis Expansion: Monorail, Pedestrians & Cyclists, 4 Physics Monuments, Weather, Physics Vectors, Interior Cutaway
      monorailCtrl = buildCampusMonorail(THREE, scene, archMats);
      campusLifeCtrl = buildCampusLife(THREE, scene, CORE_GRADE_CITIES);
      monumentsCtrl = buildSignatureMonuments(THREE, cityGroups, CORE_GRADE_CITIES, archMats);
      weatherCtrl = createWeatherSystem(THREE, scene, archMats);
      physicsOverlayCtrl = createPhysicsOverlayLayer(THREE, scene, animState, monorailCtrl, CORE_GRADE_CITIES);
      cutawayCtrl = buildInteriorCutawaySystem(THREE, cityGroups, CORE_GRADE_CITIES);

      // Zero-Loss Performance Pass: Deduplicate identical static PBR materials & merge static meshes
      // across all 16 campuses + 8 vehicles (~4,845 draw calls -> <450 draw calls with 0 visual loss!)
      const protectedMats = new Set([
        ...beaconMats,
        ...lightPoolMats,
        ...headlightBeamMats,
        ...(archMats ? Object.values(archMats).filter((m) => m && m.isMaterial) : [])
      ]);
      const dedupeMats = createMaterialDeduplicator(protectedMats);
      dedupeMats(scene);

      const dynamicObjects = new Set([
        ...animState.turbines,
        ...animState.radarDishes,
        animState.acceleratorPulse,
        animState.synchOrbit,
        animState.observatoryDome,
        animState.laserBeam,
        ...animState.holoRings,
        animState.centerHoloSprite,
        ...animState.fountainPlumes,
        ...animState.flagPivots,
        ...animState.waterStreams.flatMap((w) => [w.chute, w.foam]),
        ...animState.gaugeFloats,
        ...animState.coronaRings,
        ...animState.centrifugeArms,
        ...(monumentsCtrl?.pickMeshes || []),
        ...(cutawayCtrl?.getProtectedObjects?.() || [])
      ]);
      for (const entry of cityGroups.values()) {
        if (entry.accentTrim) dynamicObjects.add(entry.accentTrim);
        mergeStaticSubtree(THREE, entry.group, {
          sceneRoot: scene,
          chunkSize: 48,
          dynamicObjects,
          minShadowRadius: 0.38
        });
      }
      for (const car of animState.cars) {
        const wheels = car.userData?.wheels || [];
        mergeStaticSubtree(THREE, car, {
          sceneRoot: scene,
          dynamicObjects: new Set(wheels),
          protectedMaterials: new Set(headlightBeamMats),
          minShadowRadius: 0.45
        });
        for (const w of wheels) {
          mergeStaticSubtree(THREE, w, { sceneRoot: scene, minShadowRadius: 1.0 });
        }
      }
      if (monorailCtrl?.group) {
        const tramCars = (monorailCtrl.trains || []).flatMap((t) => t.cars);
        mergeStaticSubtree(THREE, monorailCtrl.group, {
          sceneRoot: scene,
          chunkSize: 48,
          dynamicObjects: new Set(tramCars),
          minShadowRadius: 0.45
        });
        for (const tc of tramCars) {
          mergeStaticSubtree(THREE, tc, { sceneRoot: scene, minShadowRadius: 0.45 });
        }
      }

      // Register clickable follow-camera targets (Trams, Boğaz Ferry, Campus Shuttles)
      followPickMeshes.length = 0;
      (monorailCtrl?.trains || []).forEach((tr, ti) => {
        tr.cars.forEach((car) => {
          car.traverse((o) => {
            if (o.isMesh) {
              o.userData.followInfo = { kind: 'monorail', index: ti, label: ti === 0 ? 'Tramvay 1' : 'Tramvay 2' };
              followPickMeshes.push(o);
            }
          });
        });
      });
      animState.cars.forEach((car, ci) => {
        if (ci % 4 !== 0) return;
        car.traverse((o) => {
          if (o.isMesh) {
            o.userData.followInfo = { kind: 'shuttle', index: ci, label: 'Kampüs Servisi' };
            followPickMeshes.push(o);
          }
        });
      });
      if (urbanCity?.ferry) {
        urbanCity.ferry.traverse((o) => {
          if (o.isMesh) {
            o.userData.followInfo = { kind: 'ferry', index: 0, label: 'Boğaz Vapuru' };
            followPickMeshes.push(o);
          }
        });
      }

      // Multi-Pass HDR Post-Processing Composer (4x MSAA + Selective Bloom + FXAA + ACES Filmic)
      postComposer = createCityPostComposer(THREE, renderer, scene, camera);
      if (deviceProfile && !deviceProfile.defaultPostFx) {
        postComposer.setEnabled(false);
        const qBtn = shellEl?.querySelector('#btnCityQuality');
        qBtn?.classList.remove('active');
        qBtn?.setAttribute('aria-pressed', 'false');
      }
      const glbLoaded = [];
      if (typeof window !== 'undefined') {
        window.__cityGLB__ = {
          load: (url, opts) => loadCityGLB(THREE, url, opts),
          attach: (group, url, opts) => attachOptionalGLB(THREE, group, url, opts),
          groups: cityGroups,
          loadedModels: glbLoaded,
          defaultDecoderPaths: DEFAULT_GLB_DECODER_PATHS,
          setDecoderPaths: setGLBDecoderPaths,
          getDecoderPaths: getGLBDecoderPaths,
          enableDefaultLocalDecoders: enableDefaultLocalGLBDecoders,
          registerDecoders: registerGLBExtensionDecoders,
          inspectExtensions: inspectGLBExtensions,
          probeDecoders: probeLocalGLBDecoders,
          getInstancingStats: () => instancingStats
        };
      }
      const initScene = scene;
      const initGen = sceneGeneration;

      // Async drop-in offline Binary glTF 2.0 (.glb) 3D models for Cars, Ferry, Trams & Pocket-Park Oak Trees
      // (Non-blocking: city renders instantly with procedural geometry, then upgrades smoothly to .glb meshes!)
      (async () => {
        try {
          const base = (typeof document !== 'undefined' && document.baseURI) || window.location?.href || 'http://localhost/';
          const urlOf = (rel) => new URL(rel, base).href;
          const carColors = [0x1d4ed8, 0xb91c1c, 0x0f766e, 0xd97706, 0x475569, 0x7c3aed, 0x0284c7, 0x334155];
          const jobs = [];

          // 1. Street Cars (.glb sedan with per-car metallic paint tint)
          animState.cars.forEach((car, ci) => {
            if (ci % 4 === 0) return; // Keep campus electric shuttles distinct
            jobs.push(
              attachOptionalGLB(THREE, car, urlOf('assets/models/city_car.glb'), {
                scale: 1.05,
                paintColor: carColors[ci % carColors.length],
                preserveCheck: (ch) => Boolean(ch.userData?.isHeadlightBeam)
              }).then((m) => { if (m) glbLoaded.push('city_car.glb'); })
            );
          });

          // 2. Bosphorus Ferry (.glb Istanbul Şehir Hatları Ferry)
          if (urbanCity?.ferry) {
            jobs.push(
              attachOptionalGLB(THREE, urbanCity.ferry, urlOf('assets/models/city_ferry.glb'), {
                scale: 1.0,
                offset: [0, -0.08, 0],
                preserveCheck: (ch) => ch.isGroup && ch.children.length > 0 && ch.position.y > 4.2
              }).then((m) => { if (m) glbLoaded.push('city_ferry.glb'); })
            );
          }

          // 3. Articulated Street Trams (.glb modern low-floor tram carriage)
          (monorailCtrl?.trains || []).forEach((tr) => {
            if (tr?.leadCar) {
              jobs.push(
                attachOptionalGLB(THREE, tr.leadCar, urlOf('assets/models/city_tram.glb'), {
                  scale: 0.78,
                  offset: [0, -0.04, 0]
                }).then((m) => { if (m) glbLoaded.push('city_tram.glb'); })
              );
            }
          });

          // 4. Landmark Pocket-Park Oak Trees (.glb sculpted multi-branch oaks, instanced 3-tier distance LOD)
          const parkTreeSpots = [
            [-48, -6], [-42, 7], [48, -6], [42, 7],
            [-8, -42], [8, -42], [-9, 41], [9, 41]
          ];
          jobs.push((async () => {
            const treeTemplate = await loadCityGLB(THREE, urlOf('assets/models/city_oak_tree.glb'));
            if (!treeTemplate || !scene || scene !== initScene || sceneGeneration !== initGen) return;
            const midTrunkGeo = new THREE.CylinderGeometry(0.15, 0.24, 1.65, 7);
            const midCrownMainGeo = new THREE.IcosahedronGeometry(1.18, 0);
            const midCrownSideGeo = new THREE.IcosahedronGeometry(0.78, 0);
            const midCrownMat = new THREE.MeshLambertMaterial({ color: 0x458453 });
            const proxyTrunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.5, 5);
            const proxyCrownGeo = new THREE.ConeGeometry(1.35, 2.7, 6);
            const proxyTrunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4f3a });
            const proxyCrownMat = new THREE.MeshLambertMaterial({ color: 0x3f7a4c });
            const midProxy = new THREE.Group();
            const midTrunk = new THREE.Mesh(midTrunkGeo, proxyTrunkMat);
            midTrunk.position.y = 0.825;
            const midMain = new THREE.Mesh(midCrownMainGeo, midCrownMat);
            midMain.position.set(0, 2.72, 0);
            const midLeft = new THREE.Mesh(midCrownSideGeo, midCrownMat);
            midLeft.position.set(-0.68, 2.38, 0.22);
            const midRight = new THREE.Mesh(midCrownSideGeo, proxyCrownMat);
            midRight.position.set(0.66, 2.42, -0.24);
            midProxy.add(midTrunk, midMain, midLeft, midRight);
            const farProxy = new THREE.Group();
            const trunk = new THREE.Mesh(proxyTrunkGeo, proxyTrunkMat);
            trunk.position.y = 0.75;
            const crown = new THREE.Mesh(proxyCrownGeo, proxyCrownMat);
            crown.position.y = 2.65;
            farProxy.add(trunk, crown);
            const parkTransforms = parkTreeSpots.map(([tx, tz], idx) => ({
              x: tx,
              y: 0,
              z: tz,
              ry: idx * 1.17,
              scale: 0.92 + (idx % 3) * 0.14
            }));
            glbOakLodCtrl = createInstancedDistanceLOD(THREE, {
              nearTemplate: treeTemplate,
              midTemplate: midProxy,
              farTemplate: farProxy,
              transforms: parkTransforms,
              midDistance: 55,
              farDistance: 105,
              name: 'GLB_PocketParkOaks'
            });
            scene.add(glbOakLodCtrl.group);
            if (camera) glbOakLodCtrl.update(camera.position, { force: true });
            if (instancingStats) {
              instancingStats.glbPocketOaks = {
                instances: glbOakLodCtrl.instanceCount,
                uninstancedLodMeshes: glbOakLodCtrl.uninstancedMeshCount,
                nearDrawCalls: glbOakLodCtrl.nearDrawCalls,
                midDrawCalls: glbOakLodCtrl.midDrawCalls,
                farDrawCalls: glbOakLodCtrl.farDrawCalls
              };
            }
            glbLoaded.push('city_oak_tree.glb');
          })());

          await Promise.allSettled(jobs);
          if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
        } catch (_) {}
      })();

      applyLighting(lightingMode);

      canvasEl.addEventListener('pointerdown', onCanvasPointerDown);
      canvasEl.addEventListener('pointermove', onCanvasPointerMove, { passive: true });
      canvasEl.addEventListener('pointerup', onCanvasPointerUp, { passive: true });
      canvasEl.addEventListener('wheel', onCanvasWheel, { passive: false });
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

  function showFallback() {
    webglFailed = true;
    if (!shellEl || shellEl.querySelector('.city-fallback')) return;
    const fb = document.createElement('div');
    fb.className = 'city-fallback';
    fb.innerHTML = `
      <h3>3B Görünüm Başlatılamadı</h3>
      <p>Yukarıdaki sınıf çubuğundan tüm ${getSims?.()?.length || 126} deneye erişebilir veya 2B deney listesine dönebilirsiniz.</p>
    `;
    shellEl.appendChild(fb);
  }

  function buildLights() {
    hemiLight = new THREE.HemisphereLight(0xf4f9ff, 0x8b867d, 1.08);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff8eb, 2.25);
    sunLight.position.set(68, 78, 52);
    sunLight.castShadow = true;
    const shadowRes = deviceProfile?.shadowMapSize || 2048;
    sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 360;
    const d = 128;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00025;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    fillLight = new THREE.DirectionalLight(0xc2def7, 0.7);
    fillLight.position.set(-55, 32, -44);
    scene.add(fillLight);
  }

  function createCentralWorldHologram() {
    // High-res 512x512 CanvasTexture projecting Ekin & FİZ side-by-side inside the 3D central blue hologram basin!
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

    const ekinImg = new Image();
    const fizImg = new Image();
    let ekinReady = false;
    let fizReady = false;

    const redraw = () => {
      ctx.clearRect(0, 0, 512, 512);

      // Soft cyan volumetric glow behind figures
      const glow = ctx.createRadialGradient(256, 275, 24, 256, 275, 235);
      glow.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
      glow.addColorStop(0.55, 'rgba(14, 165, 233, 0.16)');
      glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 512, 512);

      // Draw Ekin photographic cutout with cyan holographic tint
      if (ekinReady) {
        ctx.save();
        ctx.globalAlpha = 0.90;
        ctx.filter = 'saturate(0.35) sepia(0.45) hue-rotate(155deg) brightness(1.18) contrast(1.06)';
        const eh = 395;
        const ew = (ekinImg.naturalWidth / Math.max(1, ekinImg.naturalHeight)) * eh;
        ctx.drawImage(ekinImg, 185 - ew * 0.5, 488 - eh, ew, eh);
        ctx.restore();
      }

      // Draw FİZ full-body robot standing right beside Ekin
      if (fizReady) {
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.drawImage(fizImg, 274, 236, 178, 228);
        ctx.restore();
      }

      // Horizontal holographic scanlines
      ctx.save();
      ctx.fillStyle = 'rgba(165, 243, 252, 0.16)';
      for (let y = 40; y < 495; y += 6) {
        ctx.fillRect(36, y, 440, 1.5);
      }
      // Subtle bottom fade into emitter pad
      ctx.globalCompositeOperation = 'destination-out';
      const fade = ctx.createLinearGradient(0, 440, 0, 505);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 440, 512, 72);
      ctx.restore();

      tex.needsUpdate = true;
    };

    ekinImg.onload = () => { ekinReady = true; redraw(); };
    fizImg.onload = () => { fizReady = true; redraw(); };
    ensureEkinCutoutForCanvas()
      .then((src) => { if (src) ekinImg.src = src; })
      .catch(() => {});
    fizImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FIZ_HOLO_SVG)}`;

    const spriteMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.96
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(9.2, 9.2, 1);
    sprite.position.set(0, 5.15, 0);
    scene.add(sprite);
    animState.centerHoloSprite = sprite;
  }

  function buildScienceSquare() {
    const hubDeck = new THREE.Mesh(new THREE.BoxGeometry(HUB_SIZE, 0.24, HUB_SIZE), archMats.travertine);
    hubDeck.position.y = 0.14;
    hubDeck.receiveShadow = true;
    scene.add(hubDeck);

    // Modern Architectural Reflecting Pool + Flush Optical Rings + Teak Benches + Glass Balustrades (NO intrusive blue cone!)
    centralPlazaCtrl = buildModernCentralPlaza(THREE, scene, archMats, HUB_SIZE);

    // Clean unobstructed 3D Ekin & FİZ Hologram standing directly over the reflecting pool glass plinth
    createCentralWorldHologram();

  }

  function registerGradeCity(city, group) {
    group.position.set(...city.pos);
    group.userData.cityId = city.id;

    const halfW = CAMPUS_W / 2;
    const halfD = CAMPUS_D / 2;
    const innerXSign = city.pos[0] > 0 ? -1 : 1;
    const innerZSign = city.pos[2] > 0 ? -1 : 1;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(CAMPUS_W, 0.24, CAMPUS_D), archMats.travertine);
    deck.position.y = 0.14;
    deck.receiveShadow = true;
    group.add(deck);

    // Lush organic park lawn across the university grounds
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(CAMPUS_W - 2.6, 0.08, CAMPUS_D - 2.6), archMats.lawn);
    lawn.position.y = 0.28;
    lawn.receiveShadow = true;
    group.add(lawn);

    // Paved Travertine Campus Pedestrian Promenade Network connecting every academic quadrant!
    const outerWalkX = new THREE.Mesh(new THREE.BoxGeometry(CAMPUS_W - 4.0, 0.06, 2.1), archMats.travertine);
    outerWalkX.position.set(0, 0.305, -innerZSign * 4.4);
    outerWalkX.receiveShadow = true;
    group.add(outerWalkX);

    const outerWalkZ = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, CAMPUS_D - 4.0), archMats.travertine);
    outerWalkZ.position.set(-innerXSign * 10.6, 0.305, 0);
    outerWalkZ.receiveShadow = true;
    group.add(outerWalkZ);

    // Raised Travertine Sidewalks flanking the incoming campus highway boulevards
    const swH = new THREE.Mesh(new THREE.BoxGeometry(halfW + 0.4, 0.062, 5.2), archMats.travertine);
    swH.position.set(innerXSign * (halfW * 0.5), 0.304, 0);
    swH.receiveShadow = true;
    group.add(swH);

    const swV = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.062, halfD + 0.4), archMats.travertine);
    swV.position.set(0, 0.304, innerZSign * (halfD * 0.5));
    swV.receiveShadow = true;
    group.add(swV);

    // Crisp Asphalt Campus Highway Boulevards leading directly onto the grand cable-stayed bridges
    const roadH = new THREE.Mesh(new THREE.BoxGeometry(halfW + 0.5, 0.065, 3.8), archMats.asphalt);
    roadH.position.set(innerXSign * (halfW * 0.5), 0.312, 0);
    roadH.receiveShadow = true;
    group.add(roadH);

    const roadV = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.065, halfD + 0.5), archMats.asphalt);
    roadV.position.set(0, 0.312, innerZSign * (halfD * 0.5));
    roadV.receiveShadow = true;
    group.add(roadV);

    // Wide paved Campus Roundabout Plaza at (0, 0) (accommodates smooth dual-lane turning traffic!)
    const plazaTurn = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.068, 32), archMats.asphalt);
    plazaTurn.position.set(0, 0.314, 0);
    plazaTurn.receiveShadow = true;
    group.add(plazaTurn);

    // Grand University Entrance Gatehouse Arch straddling the incoming bridge boulevard!
    const gatehouse = createCampusGatehouse(THREE, archMats, city.accentHex);
    gatehouse.position.set(innerXSign * 15.2, 0.28, 0);
    group.add(gatehouse);

    // Architectural Campus Streetlamps queued for scene-level InstancedMesh batching
    const baseX = city.pos[0];
    const baseY = city.pos[1] || 0;
    const baseZ = city.pos[2];
    const lampSpots = [
      [-17.4, -13.4], [17.4, -13.4], [-17.4, 13.4], [17.4, 13.4],
      [innerXSign * 11.2, -3.1], [innerXSign * 11.2, 3.1],
      [-3.1, innerZSign * 9.5], [3.1, innerZSign * 9.5]
    ];
    for (const [lx, lz] of lampSpots) {
      instancedStreetLampSpots.push({ x: baseX + lx, y: baseY + 0.28, z: baseZ + lz, scale: 1.0 });
    }

    // Formal Mediterranean Cypress & Multi-Crown Oak Trees queued for scene-level InstancedMesh batching
    for (const tz of [-12.2, -6.4, 6.4, 12.2]) {
      instancedCypressSpots.push({ x: baseX - innerXSign * 16.8, y: baseY + 0.3, z: baseZ + tz, scale: 1.05 });
    }
    for (const [ox, oz, sc] of [
      [-16.2, -12.6, 1.18], [16.2, -12.6, 1.12], [-16.2, 12.6, 1.15], [16.2, 12.6, 1.1],
      [innerXSign * 16.4, -4.4, 1.05], [innerXSign * 16.4, 4.4, 1.05]
    ]) {
      instancedOakSpots.push({ x: baseX + ox, y: baseY + 0.3, z: baseZ + oz, scale: sc });
    }

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(CAMPUS_W + 0.5, 14.0, CAMPUS_D + 0.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 7.0;
    hitProxy.userData.cityId = city.id;
    group.add(hitProxy);
    cityPickMeshes.push(hitProxy);

    group.traverse((obj) => {
      if (obj.isMesh && obj !== hitProxy) {
        const isPool = obj.material && obj.material.map === archMats.softLightPoolTex;
        if (!isPool) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
        obj.userData.cityId = city.id;
      }
    });

    scene.add(group);
    cityGroups.set(city.id, { group });
  }

  function buildFourExpandedGradeCities() {
    // ------------------------------------------------------------------------
    // 1. 9. SINIF ÜNİVERSİTESİ — Temel Bilim Fakültesi, Saat Kulesi, Kütüphane, Baraj & Isı Kulesi
    // ------------------------------------------------------------------------
    {
      const city = CITY_DESTINATIONS[0];
      const g = new THREE.Group();

      // Main U-Shaped Science Faculty + Turkish Flagpole + Grand Quadrangle Reflecting Fountain
      const mainSchool = createUniversityFacultyBuilding(THREE, archMats, {
        w: 9.2, h: 3.6, d: 3.4, roofType: 'terracotta', wallMat: archMats.campusBrick, glassMat: archMats.glassBlue, uShape: true
      });
      mainSchool.position.set(-10.8, 0.3, -9.8);
      g.add(mainSchool);

      const flagpole = createCampusFlagpole(THREE, archMats);
      flagpole.position.set(-10.8, 0.3, -4.4);
      g.add(flagpole);
      if (flagpole.userData.flagPivot) animState.flagPivots.push(flagpole.userData.flagPivot);

      const quadFountain = createCampusQuadFountain(THREE, archMats);
      quadFountain.group.position.set(-10.8, 0.3, -0.2);
      g.add(quadFountain.group);
      animState.fountainPlumes.push(quadFountain.plume);

      // Iconic Campus Clock Tower (Saat Kulesi)
      const clockTower = createCampusClockTower(THREE, archMats);
      clockTower.position.set(-1.6, 0.3, -9.8);
      g.add(clockTower);

      // Kinematics & Motion Lab Hall + Solar EV Campus Parking Bay
      const trackHall = createUniversityFacultyBuilding(THREE, archMats, {
        w: 7.0, h: 2.8, d: 3.2, roofType: 'atrium', wallMat: archMats.travertine, glassMat: archMats.glassBlue
      });
      trackHall.position.set(9.6, 0.3, -9.8);
      g.add(trackHall);

      const evParking9 = createCampusParkingBay(THREE, archMats, [0xf1f5f9, 0x0ea5e9, 0x334155]);
      evParking9.position.set(9.6, 0.3, -4.4);
      g.add(evParking9);

      // Hydroelectric Dam & Flume Complex (SE Research Park)
      const damComplex = createHydraulicsDamComplex(THREE, archMats);
      damComplex.group.position.set(10.2, 0.3, 8.2);
      g.add(damComplex.group);
      animState.waterStreams.push(...damComplex.anim.waterStreams);
      if (damComplex.anim.gaugeFloat) animState.gaugeFloats.push(damComplex.anim.gaugeFloat);

      // Thermal & Calorimetry Tower + Circular University Library & Student Café Pavilion (SW Zone)
      const thermalTower = createThermalCalorimetryTower(THREE, archMats);
      thermalTower.group.position.set(-13.2, 0.3, 8.4);
      g.add(thermalTower.group);

      const lib9 = createCampusLibraryPavilion(THREE, archMats, city.accentHex);
      lib9.scale.setScalar(0.86);
      lib9.position.set(-6.0, 0.3, 8.6);
      g.add(lib9);

      registerGradeCity(city, g);
    }

    // ------------------------------------------------------------------------
    // 2. 10. SINIF ÜNİVERSİTESİ — Mühendislik Fakültesi, HV Trafo, Rüzgar & Güneş Parkı, Akustik Amfi
    // ------------------------------------------------------------------------
    {
      const city = CITY_DESTINATIONS[1];
      const g = new THREE.Group();

      // 3-Story Engineering Faculty Building + Turkish Flagpole
      const engFaculty = createUniversityFacultyBuilding(THREE, archMats, {
        w: 9.4, h: 3.9, d: 3.4, roofType: 'zinc', wallMat: archMats.travertine, glassMat: archMats.glassSlate, uShape: true
      });
      engFaculty.position.set(-10.4, 0.3, -9.8);
      g.add(engFaculty);

      const flagpole10 = createCampusFlagpole(THREE, archMats);
      flagpole10.position.set(-10.4, 0.3, -4.4);
      g.add(flagpole10);
      if (flagpole10.userData.flagPivot) animState.flagPivots.push(flagpole10.userData.flagPivot);

      // High-Voltage Induction Substation Yard
      const substation = createHighVoltageSubstation(THREE, archMats);
      substation.group.position.set(-1.0, 0.3, -9.6);
      g.add(substation.group);

      // Coastal Wind Energy Park (3 Detailed Tapered-Airfoil Wind Turbines) + EV Solar Parking Bay
      for (const [idx, [tx, tz]] of [[9.8, -10.8], [14.4, -9.2], [14.8, -3.2]].entries()) {
        const turbine = createDetailedWindTurbine(THREE, archMats);
        turbine.group.position.set(tx, 0.3, tz);
        turbine.rotor.rotation.z = idx * 0.9;
        g.add(turbine.group);
        animState.turbines.push(turbine.rotor);
      }

      const evParking10 = createCampusParkingBay(THREE, archMats, [0xf59e0b, 0x1e293b, 0xe2e8f0]);
      evParking10.position.set(6.4, 0.3, -5.2);
      g.add(evParking10);

      // East Quadrangle Reflecting Fountain & Benches
      const quadFountain10 = createCampusQuadFountain(THREE, archMats);
      quadFountain10.group.position.set(10.4, 0.3, 0.6);
      g.add(quadFountain10.group);
      animState.fountainPlumes.push(quadFountain10.plume);

      // Clean-Energy Solar Hall + Circular University Library Pavilion (SE Zone)
      const solarHall = createCleanEnergySolarHall(THREE, archMats);
      solarHall.group.position.set(12.2, 0.3, 8.8);
      g.add(solarHall.group);

      const lib10 = createCampusLibraryPavilion(THREE, archMats, city.accentHex);
      lib10.scale.setScalar(0.84);
      lib10.position.set(5.4, 0.3, 8.8);
      g.add(lib10);

      // Ribbed Acoustic Wave Amphitheater (SW Zone)
      const acousticAmph = createAcousticAmphitheater(THREE, archMats);
      acousticAmph.group.position.set(-10.8, 0.3, 8.4);
      g.add(acousticAmph.group);

      registerGradeCity(city, g);
    }

    // ------------------------------------------------------------------------
    // 3. 11. SINIF ÜNİVERSİTESİ — Optik Lazer Tareti, Gözlemevi, Faraday Tesla Labı & Santrifüj Pisti
    // ------------------------------------------------------------------------
    {
      const city = CITY_DESTINATIONS[2];
      const g = new THREE.Group();

      // Photonics & Optics Faculty + Anchored Rooftop Optical Laser Turret (NE Zone)
      const opticsFaculty = createUniversityFacultyBuilding(THREE, archMats, {
        w: 8.6, h: 4.0, d: 3.4, roofType: 'flat', wallMat: archMats.travertine, glassMat: archMats.glassTeal, uShape: false, clearRoof: true
      });
      opticsFaculty.position.set(10.6, 0.3, -8.8);
      g.add(opticsFaculty);

      const laserTurret = createOpticsLaserTurret(THREE, archMats, beaconMats);
      laserTurret.group.position.set(10.6, 0.3 + (opticsFaculty.userData.roofDeckY || 4.73), -8.8);
      g.add(laserTurret.group);
      animState.laserBeam = laserTurret.turretHead;

      // Astronomical Observatory + Circular University Library Pavilion (NW Zone)
      const observatory = createAstronomicalObservatory(THREE, archMats);
      observatory.group.position.set(-12.6, 0.3, -8.4);
      g.add(observatory.group);
      animState.observatoryDome = observatory.domeGroup;

      const lib11 = createCampusLibraryPavilion(THREE, archMats, city.accentHex);
      lib11.scale.setScalar(0.86);
      lib11.position.set(-5.6, 0.3, -8.6);
      g.add(lib11);

      // West Quadrangle Reflecting Fountain & Benches
      const quadFountain11 = createCampusQuadFountain(THREE, archMats);
      quadFountain11.group.position.set(-10.8, 0.3, 0.2);
      g.add(quadFountain11.group);
      animState.fountainPlumes.push(quadFountain11.plume);

      // Faraday Shielded Electromagnetism Lab + Rooftop Twin Tesla Coils (SW Zone)
      const faradayLab = createFaradayLabComplex(THREE, archMats);
      faradayLab.group.position.set(-11.2, 0.3, 8.8);
      g.add(faradayLab.group);
      animState.coronaRings.push(...faradayLab.coronaRings);

      // South-Center Solar EV Campus Parking Bay
      const evParking11 = createCampusParkingBay(THREE, archMats, [0x06b6d4, 0xf8fafc, 0x334155]);
      evParking11.position.set(0.2, 0.3, 9.4);
      g.add(evParking11);

      // Dynamics & Mechanics Faculty + Rooftop Circular-Motion Centrifuge Track (SE Zone)
      const dynFaculty = createUniversityFacultyBuilding(THREE, archMats, {
        w: 7.8, h: 3.4, d: 3.2, roofType: 'flat', wallMat: archMats.campusBrick, glassMat: archMats.glassBlue, clearRoof: true
      });
      dynFaculty.position.set(11.0, 0.3, 8.6);
      g.add(dynFaculty);

      const centrifuge = createRooftopCentrifugeTrack(THREE, archMats);
      centrifuge.group.position.set(11.0, 0.3 + (dynFaculty.userData.roofDeckY || 4.13), 8.6);
      g.add(centrifuge.group);
      animState.centrifugeArms.push(centrifuge.armGroup);

      registerGradeCity(city, g);
    }

    // ------------------------------------------------------------------------
    // 4. 12. SINIF ÜNİVERSİTESİ — Kuantum Enstitüsü, Sinkrotron Hızlandırıcı, İnterferometre & Kepler
    // ------------------------------------------------------------------------
    {
      const city = CITY_DESTINATIONS[3];
      const g = new THREE.Group();

      // Synchrotron Particle Accelerator Complex (SW Research Park)
      const synchrotron = createSynchrotronComplex(THREE, archMats);
      synchrotron.group.position.set(-10.8, 0.3, 8.2);
      g.add(synchrotron.group);
      animState.synchOrbit = synchrotron.pulseOrbit;

      // Contemporary University Quantum Research Institute + Flagpole (NE Academic Core)
      const qInstitute = createUniversityFacultyBuilding(THREE, archMats, {
        w: 9.0, h: 3.9, d: 3.4, roofType: 'atrium', wallMat: archMats.travertine, glassMat: archMats.glassIndigo, uShape: true
      });
      qInstitute.position.set(10.6, 0.3, -9.2);
      g.add(qInstitute);

      const flagpole12 = createCampusFlagpole(THREE, archMats);
      flagpole12.position.set(10.6, 0.3, -3.6);
      g.add(flagpole12);
      if (flagpole12.userData.flagPivot) animState.flagPivots.push(flagpole12.userData.flagPivot);

      // East Quadrangle Reflecting Fountain & Benches
      const quadFountain12 = createCampusQuadFountain(THREE, archMats);
      quadFountain12.group.position.set(10.6, 0.3, 0.8);
      g.add(quadFountain12.group);
      animState.fountainPlumes.push(quadFountain12.plume);

      // Aerospace & Orbital Faculty Pavilion + Circular University Library Pavilion (NW Zone)
      const keplerPavilion = createUniversityFacultyBuilding(THREE, archMats, {
        w: 6.6, h: 3.1, d: 3.0, roofType: 'terracotta', wallMat: archMats.campusBrick, glassMat: archMats.glassBlue
      });
      keplerPavilion.position.set(-13.0, 0.3, -8.8);
      g.add(keplerPavilion);

      const lib12 = createCampusLibraryPavilion(THREE, archMats, city.accentHex);
      lib12.scale.setScalar(0.86);
      lib12.position.set(-5.6, 0.3, -8.8);
      g.add(lib12);

      // South-Center Solar EV Campus Parking Bay
      const evParking12 = createCampusParkingBay(THREE, archMats, [0x7c3aed, 0xf1f5f9, 0x1e293b]);
      evParking12.position.set(0.2, 0.3, 9.4);
      g.add(evParking12);

      // Wave Physics Lab + Elevated Steel Interferometer Array Deck (SE Zone)
      const waveLab = createUniversityFacultyBuilding(THREE, archMats, {
        w: 6.8, h: 2.9, d: 3.4, roofType: 'flat', wallMat: archMats.travertine, glassMat: archMats.glassSlate, clearRoof: true
      });
      waveLab.position.set(11.4, 0.3, 8.6);
      g.add(waveLab);

      const interferometer = createInterferometerArray(THREE, archMats);
      interferometer.group.position.set(11.4, 0.3 + (waveLab.userData.roofDeckY || 3.63), 8.6);
      g.add(interferometer.group);
      animState.radarDishes.push(...interferometer.dishes);

      registerGradeCity(city, g);
    }

    // ------------------------------------------------------------------------
    // Museum, free laboratory and shared city destinations.
    // ------------------------------------------------------------------------
    const registerSpecialCampus = (city, built) => {
      const grp = built.group;
      grp.position.set(...city.pos);
      grp.userData.cityId = city.id;
      const hitProxy = new THREE.Mesh(
        new THREE.BoxGeometry((built.width || 28) + 0.6, 14.0, (built.depth || 24) + 0.6),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 7.0;
      hitProxy.userData.cityId = city.id;
      grp.add(hitProxy);
      cityPickMeshes.push(hitProxy);
      grp.traverse((obj) => {
        if (obj.isMesh && obj !== hitProxy) {
          if (!obj.userData?.noShadow) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
          obj.userData.cityId = city.id;
        }
      });
      if (typeof built.update === 'function') {
        animState.customUpdaters.push(built.update);
      }
      scene.add(grp);
      cityGroups.set(city.id, { group: grp, accentTrim: built.accentTrim, obstacles: built.obstacles, actions: built.actions });
    };

    const sandboxCity = CITY_DESTINATIONS_BY_ID.get('sandbox');
    if (sandboxCity) {
      registerSpecialCampus(sandboxCity, buildSandboxCampus(THREE, archMats, sandboxCity.accentHex, animState));
    }
    const museumCity = CITY_DESTINATIONS_BY_ID.get('museum');
    if (museumCity) {
      registerSpecialCampus(museumCity, buildScienceMuseumCampus(THREE, archMats, museumCity.accentHex, animState));
    }
    for (const city of URBAN_DESTINATIONS) {
      registerSpecialCampus(city, buildUrbanDestination(THREE, archMats, city));
    }
  }

  function buildStreetTraffic() {
    // Trees framing the pedestrian square join the scene-level oak InstancedMesh batch.
    const plazaTrees = [
      [-7.2, -7.2, 1.15], [7.2, -7.2, 1.1], [-7.2, 7.2, 1.18], [7.2, 7.2, 1.12]
    ];
    for (const [x, z, sc] of plazaTrees) {
      instancedOakSpots.push({ x, y: 0.28, z, scale: sc });
    }

    // A light mix of passenger cars and campus shuttles.
    const carPalette = [
      0xf8fafc, 0x1e3a5f, 0x334155, 0x991b1b, 0x0f172a, 0x64748b,
      0xe2e8f0, 0x065f46, 0x475569, 0x1e293b, 0xcbd5e1, 0x7c2d12
    ];
    const shuttleAccents = [0x0ea5e9, 0xf59e0b, 0x00b8d9, 0x7c3aed];
    const loopHalfX = CITY_X;
    const loopHalfZ = CITY_Z;
    const sampleRef = sampleRoundedRectLoop(0, loopHalfX, loopHalfZ, 2.5);
    const totalPerim = sampleRef.totalLen;
    const totalVehicles = 8;

    for (let i = 0; i < totalVehicles; i++) {
      const isShuttle = i % 4 === 0;
      const built = isShuttle
        ? createCampusElectricShuttle(THREE, archMats, shuttleAccents[(i / 4) % 4], headlightBeamMats)
        : createUltraDetailedCar(THREE, archMats, carPalette[i % carPalette.length], headlightBeamMats);

      const isOuter = i % 2 === 0;
      const laneOffset = isOuter ? 0.82 : -0.82;
      // Uniform per-lane cruising speed guarantees vehicles in the same lane NEVER overtake or clip through each other!
      built.group.userData = {
        s: (i / totalVehicles) * totalPerim,
        dir: isOuter ? 1 : -1,
        halfX: loopHalfX + laneOffset,
        halfZ: loopHalfZ + laneOffset,
        cornerR: isOuter ? 3.1 : 1.85,
        maxSpeed: isOuter ? 5.4 : 4.8,
        wheels: built.wheels || [],
        wheelR: isShuttle ? 0.165 : 0.145
      };
      scene.add(built.group);
      animState.cars.push(built.group);
    }

  }

  // --------------------------------------------------------------------------
  // LIGHTING, PMREM IBL & CAMERA FLY-TO
  // --------------------------------------------------------------------------

  function applyLightingBlend(fromMode, toMode, alpha) {
    const a = LIGHTING_PRESETS[fromMode] || LIGHTING_PRESETS.day;
    const b = LIGHTING_PRESETS[toMode] || LIGHTING_PRESETS.day;
    const t = Math.max(0, Math.min(1, alpha));
    const mix = (x, y) => x + (y - x) * t;

    if (scene) {
      const wm = weatherCtrl ? weatherCtrl.getMultipliers() : { fogNearMult: 1, fogFarMult: 1 };
      const fogCol = new THREE.Color(a.fog).lerp(new THREE.Color(b.fog), t);
      if (weatherMode === 'rain') fogCol.lerp(new THREE.Color(0x475569), 0.38);
      else if (weatherMode === 'fog') fogCol.lerp(new THREE.Color(0xdbe7f0), 0.48);
      const fNear = mix(a.fogNear, b.fogNear) * wm.fogNearMult;
      const fFar = mix(a.fogFar, b.fogFar) * wm.fogFarMult;
      if (!scene.fog) scene.fog = new THREE.Fog(fogCol, fNear, fFar);
      else {
        scene.fog.color.copy(fogCol);
        scene.fog.near = fNear;
        scene.fog.far = fFar;
      }
    }
    skyCtrl?.lerpModes?.(fromMode, toMode, t);

    if (archMats?.lightingLevels && archMats?.setLightingValues) {
      const la = archMats.lightingLevels[fromMode] || archMats.lightingLevels.day;
      const lb = archMats.lightingLevels[toMode] || archMats.lightingLevels.day;
      archMats.setLightingValues(mix(la.glass, lb.glass), mix(la.lamp, lb.lamp), mix(la.warn, lb.warn));
    }

    if (hemiLight) {
      hemiLight.color.setHex(a.hemiSky).lerp(new THREE.Color(b.hemiSky), t);
      hemiLight.groundColor.setHex(a.hemiGround).lerp(new THREE.Color(b.hemiGround), t);
      hemiLight.intensity = mix(a.hemiInt, b.hemiInt);
    }
    if (sunLight) {
      sunLight.color.setHex(a.sunColor).lerp(new THREE.Color(b.sunColor), t);
      sunLight.intensity = mix(a.sunInt, b.sunInt);
      sunLight.position.set(
        mix(a.sunPos[0], b.sunPos[0]),
        mix(a.sunPos[1], b.sunPos[1]),
        mix(a.sunPos[2], b.sunPos[2])
      );
    }
    if (fillLight) {
      fillLight.color.setHex(a.fillColor).lerp(new THREE.Color(b.fillColor), t);
      fillLight.intensity = mix(a.fillInt, b.fillInt);
    }
    if (renderer) renderer.toneMappingExposure = mix(a.exposure, b.exposure);
    const bOp = mix(a.beaconOpacity, b.beaconOpacity);
    const pOp = mix(a.poolOpacity, b.poolOpacity);
    const hOp = mix(a.headlightOpacity ?? 0, b.headlightOpacity ?? 0);
    for (const m of beaconMats) m.opacity = bOp;
    for (const m of lightPoolMats) m.opacity = pOp;
    for (const m of headlightBeamMats) m.opacity = hOp;
  }

  function applyLighting(mode, instant = true) {
    if (scene && renderer) {
      const nextEnv = createProceduralHDREnvironment(THREE, renderer, mode) || buildCityEnvironmentIBL(THREE, renderer, mode);
      if (nextEnv?.texture) {
        if (envMapRenderTarget?.dispose) envMapRenderTarget.dispose();
        else if (envMapTex?.dispose) envMapTex.dispose();
        envMapTex = nextEnv.texture;
        envMapRenderTarget = nextEnv.renderTarget;
        scene.environment = envMapTex;
      }
      renderer.shadowMap.needsUpdate = true;
    }
    postComposer?.setLightingMode?.(mode);
    skyCtrl?.setMode?.(mode);
    if (instant || prefersReducedMotion()) {
      lightTween.active = false;
      lightTween.fromMode = mode;
      lightTween.toMode = mode;
      lightTween.t = 1;
      applyLightingBlend(mode, mode, 1);
      skyCtrl?.setMode(mode);
      archMats?.setLightingMode(mode);
    } else {
      lightTween.fromMode = lightTween.toMode || 'day';
      lightTween.toMode = mode;
      lightTween.t = 0;
      lightTween.active = true;
    }
  }

  function setLightingMode(mode) {
    if (!LIGHTING_PRESETS[mode]) return;
    const prev = lightingMode;
    lightingMode = mode;
    if (shellEl) {
      shellEl.setAttribute('data-city-light', mode);
      shellEl.querySelectorAll('[data-city-light-btn]').forEach((b) => {
        const act = b.dataset.cityLightBtn === mode;
        b.classList.toggle('active', act);
        b.setAttribute('aria-pressed', String(act));
      });
    }
    if (webglReady) applyLighting(mode, prev === mode);
  }

  function flyCameraTo(targetPosArr, lookTargetArr, duration = 0.82) {
    if (!webglReady || !camera || !controls) return;
    if (prefersReducedMotion()) {
      camera.position.set(...targetPosArr);
      controls.target.set(...lookTargetArr);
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
    camTween.dur = Number.isFinite(duration) && duration > 0 ? duration : 0.82;
    camTween.t = 0;
  }

  function focusDistrict(cityId) {
    const city = CITY_DESTINATIONS_BY_ID.get(cityId);
    if (!city) return;
    activeCityId = cityId;
    activeUnitFilter = 'all';
    searchQuery = '';
    const searchInput = shellEl?.querySelector('#cityDrawerSearchInput');
    if (searchInput) searchInput.value = '';
    refreshCounts();
    if (walkState.active) {
      enterWalkMode(cityId);
      return;
    }
    renderDrawer();
    // Auto-summon Ekin & FİZ Hologram with grade-specific briefing whenever a Grade City is clicked!
    updateHologramBriefing(cityId, true);

    const [px, , pz] = city.pos;
    const [ox, oy, oz] = city.camOffset;
    flyCameraTo([px + ox, oy, pz + oz], [px, 2.2, pz]);
  }

  // --------------------------------------------------------------------------
  // POINTER INTERACTION (RAYCASTING)
  // --------------------------------------------------------------------------

  function pickSceneTarget(ev) {
    if (!webglReady || !raycaster || !camera || !canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);

    if (monumentsCtrl?.pickMeshes?.length) {
      const mHits = raycaster.intersectObjects(monumentsCtrl.pickMeshes, false);
      if (mHits.length && mHits[0].object.userData.monumentId) {
        return { type: 'monument', monumentId: mHits[0].object.userData.monumentId };
      }
    }
    if (followPickMeshes.length) {
      const fHits = raycaster.intersectObjects(followPickMeshes, false);
      if (fHits.length && fHits[0].object.userData.followInfo) {
        return { type: 'follow', followInfo: fHits[0].object.userData.followInfo };
      }
    }
    const hits = raycaster.intersectObjects(cityPickMeshes, false);
    if (hits.length && hits[0].object.userData.cityId) {
      return { type: 'city', cityId: hits[0].object.userData.cityId };
    }
    return null;
  }

  function onCanvasPointerDown(ev) {
    ptrDownX = ev.clientX;
    ptrDownY = ev.clientY;
    ptrMoved = false;
    camTween.active = false;
    if (autoTour.active) setAutoTour(false);
    if (walkState.active) {
      walkState.dragging = true;
      walkState.lastX = ev.clientX;
      walkState.lastY = ev.clientY;
      canvasEl?.setPointerCapture?.(ev.pointerId);
    }
  }

  function onCanvasPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) {
      ptrMoved = true;
      if (followMode && ev.buttons > 0) setFollowTarget(null);
    }
    if (walkState.active) {
      if (walkState.dragging) {
        const dx = ev.clientX - walkState.lastX;
        const dy = ev.clientY - walkState.lastY;
        walkState.lastX = ev.clientX;
        walkState.lastY = ev.clientY;
        walkState.yaw -= dx * 0.0042;
        walkState.pitch = Math.max(-0.95, Math.min(0.82, walkState.pitch - dy * 0.0036));
        applyWalkCameraOrientation();
      }
      if (canvasEl) canvasEl.style.cursor = walkState.dragging ? 'grabbing' : 'grab';
      return;
    }
    const picked = pickSceneTarget(ev);
    hoveredCityId = picked?.type === 'city' ? picked.cityId : null;
    if (canvasEl) canvasEl.style.cursor = picked ? 'pointer' : 'grab';
  }

  function onCanvasPointerUp(ev) {
    if (walkState.active) {
      walkState.dragging = false;
      canvasEl?.releasePointerCapture?.(ev.pointerId);
      if (!ptrMoved) {
        const picked = pickSceneTarget(ev);
        if (picked?.type === 'monument') openMonumentQuest(picked.monumentId, false);
      }
      return;
    }
    if (ptrMoved) return;
    const picked = pickSceneTarget(ev);
    if (!picked) return;
    if (picked.type === 'monument') openMonumentQuest(picked.monumentId, true);
    else if (picked.type === 'follow') setFollowTarget(picked.followInfo);
    else if (picked.type === 'city') {
      if (picked.cityId === 'museum' && activeCityId === 'museum') {
        openMuseumInterior(null);
      } else {
        focusDistrict(picked.cityId);
      }
    }
  }

  function onCanvasWheel(ev) {
    if (!walkState.active || !camera) return;
    ev.preventDefault();
    walkState.height = Math.max(1.65, Math.min(28.0, walkState.height + ev.deltaY * 0.008));
    camera.position.y = walkState.height;
  }

  function onCanvasContextLost(ev) {
    ev.preventDefault();
    stop();
  }

  function onCanvasContextRestored() {
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
    applyLighting(lightingMode, true);
    if (openState && webglReady && !animId && !museumInteriorCtrl?.isOpen?.()) {
      clock?.getDelta();
      animate();
    }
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
    postComposer?.setSize(w, h, renderer.getPixelRatio());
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
      if (walkState.active) {
        if (prev.vis) {
          pin.style.opacity = '0';
          pin.style.pointerEvents = 'none';
          prev.vis = false;
        }
        continue;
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

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    const reduced = prefersReducedMotion();

    if (walkState.active && camera) {
      const has = (code) => walkState.keys.has(code) || walkState.virtualKeys.has(code);
      const keyFwd = (has('KeyW') || has('ArrowUp') ? 1 : 0) - (has('KeyS') || has('ArrowDown') ? 1 : 0);
      const keyStrafe = (has('KeyD') || has('ArrowRight') ? 1 : 0) - (has('KeyA') || has('ArrowLeft') ? 1 : 0);
      const fwd = Math.max(-1, Math.min(1, keyFwd + (walkState.joyY || 0)));
      const strafe = Math.max(-1, Math.min(1, keyStrafe + (walkState.joyX || 0)));
      const climb = (has('KeyE') ? 1 : 0) - (has('KeyQ') ? 1 : 0);
      const speed = (has('ShiftLeft') || has('ShiftRight') || walkState.sprint) ? 17.5 : 9.2;

      if (Math.abs(fwd) > 0.01 || Math.abs(strafe) > 0.01) {
        const sinY = Math.sin(walkState.yaw);
        const cosY = Math.cos(walkState.yaw);
        // Forward in Three.js camera space is (-sinY, 0, -cosY); right is (cosY, 0, -sinY)
        let mx = -sinY * fwd + cosY * strafe;
        let mz = -cosY * fwd - sinY * strafe;
        const mag = Math.hypot(mx, mz) || 1;
        const scale = Math.min(1, mag);
        mx = (mx / mag) * scale;
        mz = (mz / mag) * scale;
        const nextX = Math.max(-104, Math.min(104, camera.position.x + mx * speed * dt));
        const maxWalkZ = Math.abs(nextX) < 3.4 ? 115 : 81.5;
        camera.position.x = nextX;
        camera.position.z = Math.max(-92, Math.min(maxWalkZ, camera.position.z + mz * speed * dt));
        if (!reduced && walkState.height < 3.4) {
          walkState.bobPhase += dt * (speed > 12 ? 12.0 : 8.2);
        }
      }
      if (climb !== 0) {
        walkState.height = Math.max(1.65, Math.min(28.0, walkState.height + climb * 8.5 * dt));
      }
      const bob = !reduced && walkState.height < 3.4 && (fwd !== 0 || strafe !== 0) ? Math.sin(walkState.bobPhase) * 0.055 : 0;
      const onBridge = Math.abs(camera.position.x) < 3.4 && camera.position.z > 73.5;
      const bridgeLift = onBridge ? Math.min(1, (camera.position.z - 73.5) / 8.5) * 2.3 : 0;
      camera.position.y = walkState.height + bridgeLift + bob;
      applyWalkCameraOrientation();
    } else {
      if (camTween.active && camera && controls) {
        camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
        const ease = 1 - Math.pow(1 - camTween.t, 3);
        camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
        controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
        if (camTween.t >= 1) camTween.active = false;
      }
      if (controls) controls.update();
    }

    if (lightTween.active) {
      lightTween.t = Math.min(1, lightTween.t + dt / lightTween.dur);
      const ease = lightTween.t * lightTween.t * (3 - 2 * lightTween.t);
      applyLightingBlend(lightTween.fromMode, lightTween.toMode, ease);
      if (lightTween.t >= 1) lightTween.active = false;
    }

    for (const [id, entry] of cityGroups.entries()) {
      if (!entry.accentTrim) continue;
      const isFocus = id === activeCityId || id === hoveredCityId;
      const prog = getCityProgress(id);
      entry.accentTrim.material.emissiveIntensity = isFocus ? 0.95 : (0.28 + prog * 0.65);
    }

    const wm = weatherCtrl ? weatherCtrl.getMultipliers() : { turbineMult: 1, flagMult: 1, waveMult: 1 };

    if (!reduced) {
      skyCtrl?.update(elapsed);
      centralPlazaCtrl?.update(elapsed);
      weatherCtrl?.update(dt);
      monorailCtrl?.update(dt);
      campusLifeCtrl?.update(dt, elapsed);
      monumentsCtrl?.update(elapsed);

      for (const rotor of animState.turbines) rotor.rotation.z -= dt * 1.15 * wm.turbineMult;
      if (animState.observatoryDome) animState.observatoryDome.rotation.y = Math.sin(elapsed * 0.24) * 0.62;
      if (animState.laserBeam) animState.laserBeam.rotation.y += dt * 0.28;
      for (const dish of animState.radarDishes) dish.rotation.y += dt * 0.55;
      if (animState.synchOrbit) animState.synchOrbit.rotation.y -= dt * 2.25;
      for (const arm of animState.centrifugeArms) arm.rotation.y += dt * 1.65;
      for (const [idx, pivot] of animState.flagPivots.entries()) {
        pivot.rotation.y = Math.sin(elapsed * (2.6 * wm.flagMult) + idx * 1.7) * (0.16 * Math.min(1.8, wm.flagMult));
      }
      for (const ws of animState.waterStreams) {
        const pulse = 0.78 + 0.18 * Math.sin(elapsed * 5.2 + ws.phase);
        ws.chute.material.opacity = pulse;
        ws.foam.scale.z = 0.88 + 0.24 * Math.sin(elapsed * 4.4 + ws.phase);
      }
      for (const gf of animState.gaugeFloats) {
        gf.position.y = 0.4 + Math.sin(elapsed * 2.1) * 0.045;
      }
      for (const [idx, plume] of animState.fountainPlumes.entries()) {
        const sc = 0.9 + 0.14 * Math.sin(elapsed * 4.6 + idx * 1.3);
        plume.scale.set(1, sc, 1);
      }
      for (const ring of animState.coronaRings) {
        const s = 0.92 + 0.14 * Math.sin(elapsed * 3.8 + ring.userData.phase);
        ring.scale.set(s, s, 1);
        ring.material.opacity = 0.28 + 0.28 * Math.sin(elapsed * 4.5 + ring.userData.phase);
      }
      if (animState.centerHoloSprite) {
        animState.centerHoloSprite.position.y = 5.15 + Math.sin(elapsed * 1.8) * 0.14;
      }
      for (const ring of animState.holoRings) {
        ring.position.y = 0.8 + ring.userData.phase * 0.56 + Math.sin(elapsed * 1.8 + ring.userData.phase) * 0.14;
      }

      // Physics-consistent fixed-timestep closed-loop highway traffic (zero per-frame heap allocations)
      trafficStepper.advance(dt, (fixedDt) => {
        for (const car of animState.cars) {
          const u = car.userData;
          const cur = sampleRoundedRectLoop(u.s, u.halfX, u.halfZ, u.cornerR, _loopCur);
          const speed = u.maxSpeed / (1 + 2.4 * cur.curvature);
          const stepDist = fixedDt * speed;
          u.s = ((u.s + stepDist * u.dir) % cur.totalLen + cur.totalLen) % cur.totalLen;
          const next = sampleRoundedRectLoop(u.s, u.halfX, u.halfZ, u.cornerR, _loopNext);
          car.position.set(next.x, 0.34, next.z);
          const hx = next.tx * u.dir;
          const hz = next.tz * u.dir;
          car.rotation.y = Math.atan2(hx, hz);
          const wheelSpin = stepDist / (u.wheelR || 0.15);
          for (const w of u.wheels || []) w.rotation.x += wheelSpin;
        }
      });

      for (const fn of animState.customUpdaters || []) {
        fn(dt, elapsed, lightingMode, wm.turbineMult);
      }

      physicsOverlayCtrl?.update(wm.turbineMult);
    }

    // Automatic Cinematic City Tour (classroom / smartboard showcase)
    if (autoTour.active && !walkState.active && !followMode) {
      autoTour.timer += dt;
      if (autoTour.timer >= 6.2) {
        autoTour.timer = 0;
        autoTour.index = (autoTour.index + 1) % AUTO_TOUR_STOPS.length;
        const nextStop = AUTO_TOUR_STOPS[autoTour.index];
        flyCameraTo(nextStop.pos, nextStop.tgt, 1.8);
      }
    }

    // Bidirectional adaptive GPU pixel-ratio guard with hysteresis
    if (renderer) {
      perfGuard.frames += 1;
      perfGuard.accumDt += dt;
      if (perfGuard.frames >= 90) {
        const avgMs = (perfGuard.accumDt / perfGuard.frames) * 1000;
        perfGuard.frames = 0;
        perfGuard.accumDt = 0;
        const baseMaxDpr = Math.min(window.devicePixelRatio || 1, deviceProfile?.maxDpr || 1.75);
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

    // Cinematic Follow Camera (Monorail / Boğaz Ferry / Electric Shuttle)
    if (followMode && !walkState.active && camera && controls) {
      let targetObj = null;
      let backDist = 11.5;
      let heightOff = 4.2;
      let sideOff = 2.4;
      if (followMode.kind === 'monorail') {
        targetObj = monorailCtrl?.trains?.[followMode.index || 0]?.leadCar || null;
        backDist = 9.5; heightOff = 3.6; sideOff = 2.2;
      } else if (followMode.kind === 'shuttle') {
        targetObj = animState.cars?.[followMode.index || 0] || null;
        backDist = 8.2; heightOff = 3.2; sideOff = 1.6;
      } else if (followMode.kind === 'ferry') {
        targetObj = urbanCity?.ferry || null;
        backDist = 13.5; heightOff = 5.4; sideOff = 5.5;
      }
      if (targetObj) {
        const p = targetObj.position;
        const yaw = targetObj.rotation.y;
        const isXAxis = targetObj.userData?.axis === 'x';
        const fx = isXAxis ? Math.cos(yaw) : Math.sin(yaw);
        const fz = isXAxis ? -Math.sin(yaw) : Math.cos(yaw);
        const rx = fz;
        const rz = -fx;
        const desPos = (followDesPos || (followDesPos = new THREE.Vector3())).set(p.x - fx * backDist + rx * sideOff, p.y + heightOff, p.z - fz * backDist + rz * sideOff);
        const desTgt = (followDesTgt || (followDesTgt = new THREE.Vector3())).set(p.x + fx * 4.5, p.y + 1.1, p.z + fz * 4.5);
        camera.position.lerp(desPos, 1 - Math.exp(-4.5 * dt));
        controls.target.lerp(desTgt, 1 - Math.exp(-5.5 * dt));
        controls.update();
      }
    }

    // Walk Mode Proximity Check for 4 Campus Physics Monuments
    if (nearPromptEl) {
      let foundId = null;
      let foundTitle = '';
      if (walkState.active && camera) {
        for (const m of FIELD_MONUMENTS) {
          const city = CITY_DESTINATIONS_BY_ID.get(m.cityId);
          if (!city) continue;
          const dist = Math.hypot(
            camera.position.x - (city.pos[0] + m.localPos[0]),
            camera.position.z - (city.pos[2] + m.localPos[2])
          );
          if (dist < 11.5) {
            foundId = m.id;
            foundTitle = m.title;
            break;
          }
        }
      }
      nearbyMonumentId = foundId;
      const showPrompt = Boolean(foundId) && !activeMonumentId;
      if (showPrompt !== lastNearPromptShow) {
        lastNearPromptShow = showPrompt;
        nearPromptEl.classList.toggle('open', showPrompt);
        nearPromptEl.setAttribute('aria-hidden', String(!showPrompt));
        nearPromptEl.toggleAttribute('inert', !showPrompt);
      }
      if (showPrompt) {
        const nextText = `${foundTitle} — Görevi Aç`;
        if (nextText !== lastNearPromptText) {
          lastNearPromptText = nextText;
          if (!nearPromptLabelEl) nearPromptLabelEl = nearPromptEl.querySelector('#cityNearPromptLabel');
          if (nearPromptLabelEl) nearPromptLabelEl.textContent = nextText;
        }
      }
    }

    if (glbOakLodCtrl && camera) glbOakLodCtrl.update(camera.position);
    if (postComposer) postComposer.render();
    else renderer.render(scene, camera);
    updateProjectedPins();
    renderMinimap();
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
    cityStore.actions.setOpen(true);
    syncHudMode();
    trafficStepper.reset();
    refreshCounts();
    updateHologramBriefing(activeCityId);
    if (!webglReady && !webglFailed) {
      if (getThree()) {
        initWebGL();
      } else {
        ensureThree().then(() => {
          if (seq !== cityThreeSeq || !openState || webglReady || webglFailed) return;
          initWebGL();
          if (webglReady && !animId) {
            clock?.getDelta();
            animate();
          }
        });
      }
    } else if (webglReady) {
      handleResize();
    }
    if (webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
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
    } else if (openState && webglReady && !animId && !museumInteriorCtrl?.isOpen?.()) {
      clock?.getDelta();
      animate();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  function close() {
    museumOpenSeq += 1;
    if (museumInteriorCtrl?.isOpen?.()) museumInteriorCtrl.close(false);
    openState = false;
    cityStore.actions.setOpen(false);
    syncHudMode(false);
    stop();
    if (rootEl) {
      rootEl.classList.add('hidden');
      rootEl.setAttribute('aria-hidden', 'true');
    }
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
    boardOverlayCtrl?.dispose();
    boardOverlayCtrl = null;
    touchJoyCtrl?.dispose();
    touchJoyCtrl = null;
    glbOakLodCtrl?.dispose?.({ disposeResources: false });
    glbOakLodCtrl = null;
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onWindowResize);
    window.removeEventListener('pagehide', onPageHide);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('click', onDocumentClick);
    }
    if (resizeObs) resizeObs.disconnect();
    museumInteriorCtrl?.dispose?.();
    museumInteriorCtrl = null;
    if (canvasEl) {
      canvasEl.removeEventListener('pointerdown', onCanvasPointerDown);
      canvasEl.removeEventListener('pointermove', onCanvasPointerMove);
      canvasEl.removeEventListener('pointerup', onCanvasPointerUp);
      canvasEl.removeEventListener('wheel', onCanvasWheel);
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
      scene.clear?.();
    }
    clearCityGLBCache();
    clearUrbanSignTexturePool();
    instancedStreetLampSpots.length = 0;
    instancedOakSpots.length = 0;
    instancedCypressSpots.length = 0;
    instancingStats = null;
    beaconMats.length = 0;
    lightPoolMats.length = 0;
    headlightBeamMats.length = 0;
    cityGroups.clear();
    cityPickMeshes.length = 0;
    pinCache.clear();
    cityProgressCache.clear();
    for (const [k, v] of Object.entries(animState)) {
      if (Array.isArray(v)) v.length = 0;
      else animState[k] = null;
    }
    skyCtrl?.dispose?.();
    skyCtrl = null;
    postComposer?.dispose?.();
    postComposer = null;
    if (controls?.dispose) controls.dispose();
    controls = null;
    envMapRenderTarget?.dispose?.();
    if (!envMapRenderTarget && envMapTex?.dispose) envMapTex.dispose();
    envMapRenderTarget = null;
    envMapTex = null;
    if (renderer?.dispose) renderer.dispose();
    if (renderer?.forceContextLoss) renderer.forceContextLoss();
    renderer = null;
    scene = null;
    camera = null;
    raycaster = null;
    clock = null;
    followDesPos = null;
    followDesTgt = null;
    pinProjVec = null;
    nearPromptLabelEl = null;
    lastNearPromptShow = null;
    lastNearPromptText = '';
    viewportW = 0;
    viewportH = 0;
    webglReady = false;
  }

  function openMuseum(scientistId = null) {
    open();
    focusDistrict('museum', true);
    openMuseumInterior(scientistId);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
  }

  return {
    open,
    openMuseum,
    close,
    stop,
    isOpen,
    focusDistrict,
    enterWalkMode,
    exitWalkMode,
    setLightingMode,
    setWeatherMode,
    setPhysicsLayer,
    setInteriorCutaway,
    setFollowTarget,
    openMonumentQuest,
    setHoloVisible,
    store: cityStore,
    dispose
  };
}
