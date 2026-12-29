/**
 * Free-form canvas laboratory with independent experiment benches.
 */
import { CONST } from './math.js';
import { formatMathHTML } from './canvas2d.js';
import { experimentLibrary, blackbodyReading, CATHODES, createGasState, gasPressure, gasGeometry, volumeAtPiston,
  createQuantumState, makeQuantumElement, linkedTubes, photoelectricSignal, configureQuantum,
  renderGas, renderQuantum } from './sandbox_experiments.js';
import { HEAT_EXPERIMENTS, HEAT_STATE_KEYS, createHeatState, configureHeat,
  heatControls, heatOptions, heatReadouts, heatModelNote, renderHeatCanvas, readHeat } from './sandbox_heat.js';
import { CURRICULUM_PRESETS, CURRICULUM_OPTIONS_BY_TAB, getCurriculumPreset,
  isCurriculumPreset, buildCurriculumPreset, normalizeSearchTr } from './sandbox_curriculum_presets.js';
import { drawOscilloscope } from './oscilloscope.js';
import { validateWorkshopFile } from './sandbox_save.js';
import { renderBenchSafetySigns } from './safety_signs.js';
import { CIRCUIT_INSTRUMENTS, drawApparatusBench, drawPatchCable, drawBindingPost, drawCircuitInstrument,
  drawOpticalMount, drawFieldApparatus, drawMechanicalBlock, drawTankFrame, drawLabToolPreview,
  drawConcaveMirror, drawConvexMirror, drawSpring, drawWaveActuator, drawProbeTip, drawMaterialSample,
  drawMechanicalRamp, drawTankLiquid, drawFieldCompassFace, getSandbox2DPalette, drawViewportBackdrop,
  drawVectorArrow, drawCurrentChevron, drawPillBadge, withAlpha,
  drawPulleySystem, drawWaveShallowZone } from './sandbox_apparatus.js';

import { createSandbox3D } from './sandbox_3d.js';
import { ensureThree, getThree, preloadThree } from './three_loader.js';
import { renderCircuit3D, renderOptics3D } from './sandbox_3d_circuit_optics.js';
import { renderMechanics3D, renderWaves3D, renderFields3D, renderFluids3D } from './sandbox_3d_classical.js';
import { renderHeat3D, renderGas3D, renderQuantum3D } from './sandbox_3d_thermal.js';
import {
  ATOMIC_GASES, evaluateSpectrumTube,
  SOLID_MATERIALS, createSolidState, configureSolidState, evaluateSolidState, solidStatePlot, renderSolidState2D, renderSolidState3D,
  NUCLEAR_SOURCES, NUCLEAR_SHIELDS, createNuclearState, configureNuclearState, evaluateNuclear, nuclearDecayPlot, renderNuclear2D, renderNuclear3D,
  PARTICLE_SPECIES, createPlasmaState, configurePlasmaState, evaluatePlasma, plasmaPlot, renderPlasma2D, renderPlasma3D,
} from './sandbox_modern_benches.js';

const MODAL_ID = 'sandboxLabModal';
const CIRCUIT_GRID = 28;
export const RESISTANCE_RANGE = Object.freeze([1, 500, 1]);
const CIRCUIT_HALF = 28;
const PIXELS_PER_METER = 40;
const OPTICS_PIXELS_PER_METER = 100;
const G_ACCEL = 10;
const WORK_WIDTH = 900;
const WORK_HEIGHT = 520;
const STORAGE_KEY = 'fizik-studyo-serbest-lab-v1';
const RENDERER_STORAGE_KEY = 'fizik-studyo-serbest-lab-renderer-v1';
const APPEARANCE_STORAGE_KEY = 'fizik-studyo-serbest-lab-appearance-v1';
const MAX_ITEMS = 30;

function readSavedAppearance() {
  try {
    const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  const t = globalThis.document?.documentElement?.dataset?.theme || '';
  return ['midnight', 'chalkboard', 'blueprint'].includes(t) ? 'dark' : 'light';
}

function saveAppearance(mode) {
  try {
    if (mode === 'light' || mode === 'dark') localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
  } catch {}
}

function readSavedRendererMode() {
  try {
    const saved = localStorage.getItem(RENDERER_STORAGE_KEY);
    return saved === '2d' || saved === '3d' ? saved : '3d';
  } catch {
    return '3d';
  }
}

function saveRendererMode(mode) {
  try {
    if (mode === '2d' || mode === '3d') localStorage.setItem(RENDERER_STORAGE_KEY, mode);
  } catch {}
}


const PHYSICS_BRANCHES = [
  { id: 'mechanics', label: 'Mekanik', full: 'Mekanik', tabs: ['mechanics', 'fluids', 'waves'] },
  { id: 'em', label: 'Elektromanyetizma', full: 'Elektromanyetizma', tabs: ['circuit', 'fields'] },
  { id: 'optics', label: 'Optik', full: 'Optik', tabs: ['optics'] },
  { id: 'thermo', label: 'Termodinamik', full: 'Termodinamik', tabs: ['heat', 'gas'] },
  { id: 'atom', label: 'Atom', full: 'Atom Fiziği', tabs: ['quantum'] },
  { id: 'solidstate', label: 'Katıhâl', full: 'Katıhâl Fiziği', tabs: ['solidstate'] },
  { id: 'nuclear', label: 'Nükleer', full: 'Nükleer Fizik', tabs: ['nuclear'] },
  { id: 'plasma', label: 'Yüksek Enerji', full: 'Yüksek Enerji ve Plazma Fiziği', tabs: ['plasma'] },
];

const BENCH_TABS = [
  { id: 'circuit', label: 'Elektrik Devreleri', branch: 'em' },
  { id: 'optics', label: 'Optik', branch: 'optics' },
  { id: 'mechanics', label: 'Kuvvet & Hareket', branch: 'mechanics' },
  { id: 'waves', label: 'Mekanik Dalgalar', branch: 'mechanics' },
  { id: 'fields', label: 'Elektrik & Manyetik Alan', branch: 'em' },
  { id: 'fluids', label: 'Akışkanlar', branch: 'mechanics' },
  { id: 'heat', label: 'Isı ve Sıcaklık', branch: 'thermo' },
  { id: 'gas', label: 'İdeal Gazlar', branch: 'thermo' },
  { id: 'quantum', label: 'Atom Fiziği', branch: 'atom' },
  { id: 'solidstate', label: 'Katıhâl Fiziği', branch: 'solidstate' },
  { id: 'nuclear', label: 'Nükleer Fizik', branch: 'nuclear' },
  { id: 'plasma', label: 'Yüksek Enerji & Plazma', branch: 'plasma' },
];

const BENCH_FULL_LABELS = {
  circuit: 'Elektromanyetizma · Elektrik Devreleri',
  optics: 'Optik · Işık ve Görüntü',
  mechanics: 'Mekanik · Kuvvet ve Hareket',
  waves: 'Mekanik · Dalga Havuzu',
  fields: 'Elektromanyetizma · Elektrik ve Manyetik Alan',
  fluids: 'Mekanik · Akışkanlar',
  heat: 'Termodinamik · Isı ve Hal Değişimi',
  gas: 'Termodinamik · İdeal Gazlar',
  quantum: 'Atom Fiziği · Fotoelektrik, Işıma ve Atom Tayfı',
  solidstate: 'Katıhâl Fiziği · Yarı İletken, Band Aralığı ve Süper İletkenlik',
  nuclear: 'Nükleer Fizik · Radyoaktivite, Zırhlama ve Yarı Ömür',
  plasma: 'Yüksek Enerji ve Plazma Fiziği · Parçacık Hızlandırıcı',
};

const BENCH_GUIDES = {
  circuit: 'Uçları kabloyla birleştir, akım ve gerilimi ölç.',
  optics: 'Işık kaynağını hizala, ışının izlediği yolu incele.',
  mechanics: 'Kütleleri yerleştir, hareket ve kuvvetleri karşılaştır.',
  waves: 'Kaynakları yerleştir, probla dalgayı ölç.',
  fields: 'Kaynakları taşı, probla alanın yönünü ve büyüklüğünü ölç.',
  fluids: 'Numuneleri sıvıya bırak, basıncı ve kaldırma kuvvetini ölç.',
  heat: 'Düzeneği seç, sıcaklığın zamanla değişimini izle.',
  gas: 'Pistonu sürükle, basıncın hacimle nasıl değiştiğini izle.',
  quantum: 'Işığı katoda hizala, fırının ışıma tayfını ya da gaz boşalma çizgilerini incele.',
  solidstate: 'Numuneyi seç, sıcaklığı değiştirerek band aralığı ile Meissner süper iletkenliğini gözlemle.',
  nuclear: 'α, β⁻ veya γ kaynağı seç; kâğıt, alüminyum, kurşun zırh ekleyip Geiger sayımı ile yarı ömrü ölç.',
  plasma: 'Parçacık demetlerini seç; B ve E alanlarıyla Lorentz sapması ve Wien hız seçiciyi test et.',
};

const TOOL_PURPOSE = {
  battery: 'Gerilim uygular', resistor: 'Akımı sınırlar', rheostat: 'Sürgülü ayarlı direnç (1–500 Ω)', bulb: 'Harcanan güce göre parlar',
  switch: 'Devreyi açar ve kapatır', ammeter: 'Seri koldaki akımı ölçer',
  voltmeter: 'İki uç arasındaki gerilimi ölçer', current: 'Sabit akım verir',
  thermistor: 'Isındıkça direnci azalır', ldr: 'Aydınlandıkça direnci azalır',
  led: 'Tek yönlü ışık yayan diyot (~1,8 V)', diode: 'Tek yönlü silisyum diyot (~0,7 V)',
  motor: 'Akıma ve yöne bağlı döner (12 Ω)', buzzer: 'Akımda ses dalgası üretir (30 Ω)',
  fuse: 'Aşırı akımda devreyi keser', capacitor: 'Yük ve enerji depolar (RC)',
  laser: 'Tek ışın gönderir', white: 'Renklerin ayrışmasını gösterir',
  laser3: 'Paralel ışınlar gönderir', convex: 'Işınları odakta toplar',
  concave: 'Işınları dağıtır', mirror_flat: 'Işını yansıtır', mirror_concave: 'Yansıyan ışınları toplar',
  mirror_convex: 'Yansıyan ışınları dağıtır (sanal odak)', aperture: 'Ortası açık diyafram / ince yarık',
  filter: 'Yalnızca seçilen rengi geçirir',
  prism: 'Işığı renklere ayırır', blocker: 'Işını durdurur', slab: 'Işını kırarak kaydırır',
  screen: 'Işının düştüğü yeri gösterir', object: 'Gerçek/sanal görüntü boyutunu gösterir',
  block: 'Hareketi gözlemlemek için kütle ekler', heavy_block: '6 kg yüksek eylemsizlikli çelik kütle',
  launch_block: 'Başlangıç hızıyla (v₀ = 6 m/s) fırlatılır',
  ramp: 'Eğim ve sürtünmeyi değiştirir',
  spring: 'Bloğa geri çağırıcı kuvvet uygular', force: 'Bloğa yönlü kuvvet uygular',
  pulley: 'Atwood veya sarkaç ipi bağlar', pendulum: 'İp ucunda salınım oluşturur',
  actuator: 'Havuzda dairesel dalga üretir', plane: 'Paralel düzlem dalga cephesi üretir',
  barrier: 'Yarıkta kırınım oluşturur', probe: 'Ölçüm noktasını başlangıca alır',
  shallow: 'Sığ bölgede dalga hızını düşürür (kırılma)', doppler: 'Hareketli dalga kaynağı (Doppler)',
  charge_pos: 'Dışa yönelen elektrik alanı üretir', charge_neg: 'İçe yönelen elektrik alanı üretir',
  plate: 'Düzgün alan için yüklü paralel levha',
  magnet: 'Kutupları çevresinde alan oluşturur', coil: 'Akımla güçlü eksenel manyetik alan üretir',
  wire: 'Akımla manyetik alan oluşturur',
  compass: 'Alan probunu başlangıca alır',
  sensor: 'Gaz basıncını ölçer', thermometer: 'Gaz sıcaklığını ölçer', molecules: 'Tanecik hareketini gösterir',
  heating: 'Isıtıcı gücünün etkisini izle', exchange: 'Metal ile suyun sıcaklıklarını karşılaştır',
  iceMelt: 'Erime süresince sıcaklığı izle', cooling: 'Ortamla ısı alışverişini ölç',
  source: 'Katoda ayarlanabilir ışık gönderir', tube: 'Fotoelektrik akımı ölçer',
  furnace: 'Sıcaklığa bağlı ışıma tayfı verir', spectrum: 'H, He, Ne, Na, Hg atom çizgi tayfı üretir',
  ybco: 'T_c = 92 K yüksek sıcaklıklı süper iletken', niobium: 'T_c = 9,25 K metalik süper iletken',
  silicon: 'E_g = 1,12 eV saf yarı iletken kristal', silicon_n: 'Fosfor katkılı — fazla elektron (N-tipi)',
  silicon_p: 'Bor katkılı — fazla deşik (P-tipi)', germanium: 'E_g = 0,67 eV dar bantlı yarı iletken',
  copper: 'Sıcaklıkla direnci artan iletken metal', quartz: 'E_g = 9,0 eV geniş bantlı yalıtkan',
  alpha: 'He²⁺ (q = +2e, m = 4 u) ağır iyon / alfa', beta: 'Hızlı elektron demeti, Al levhada zayıflar',
  gamma: 'Yüksek enerjili foton, kurşunda üstel zayıflar',
  paper: 'Alfa ışınlarını tamamen durdurur', aluminum: 'Beta ışınlarını durduran metal zırh', lead: 'Gama ışınlarını yüksek yoğunlukla zırhlar', concrete: 'Kalın yapısal radyasyon zırhı',
  proton: 'q = +1e, m = 1,00 u pozitif çekirdek', deuteron: 'q = +1e, m = 2,01 u hidrojen izotopu',
  electron: 'q = −1e hafif negatif parçacık', positron: 'q = +1e elektronun antiparçacığı', neutron: 'q = 0 yüksüz, manyetik alanda sapmaz',
};

const TOOL_NAMES = {
  laser: 'Lazer', white: 'Beyaz ışık kaynağı', laser3: 'Üçlü ışık kaynağı',
  convex: 'İnce kenarlı mercek', concave: 'Kalın kenarlı mercek', mirror_flat: 'Düzlem ayna',
  mirror_concave: 'Çukur ayna', mirror_convex: 'Tümsek ayna', aperture: 'Diyafram / Yarık', filter: 'Renk filtresi',
  prism: 'Cam prizma', blocker: 'Opak engel', slab: 'Cam levha',
  screen: 'Görüntü ekranı', object: 'Cisim oku', block: 'Kütle bloğu', heavy_block: 'Ağır çelik blok', launch_block: 'Atış cismi',
  ramp: 'Eğik düzlem', spring: 'Yay', force: 'Kuvvet oku',
  pulley: 'Makara', pendulum: 'Basit sarkaç',
  actuator: 'Dalga kaynağı', plane: 'Düzlem dalga üreteci', barrier: 'Bariyer', shallow: 'Sığlık bölgesi', doppler: 'Hareketli kaynak',
  charge_pos: 'Pozitif yük', charge_neg: 'Negatif yük', plate: 'Yüklü levha',
  magnet: 'Çubuk mıknatıs', coil: 'Bobin', wire: 'Akım taşıyan tel', source: 'Işık kaynağı',
  tube: 'Fotoelektrik tüp', furnace: 'Siyah cisim fırını', spectrum: 'Gaz boşalma tayf tüpü', thermistor: 'NTC termistör',
  led: 'LED diyot', diode: 'Silisyum diyot', rheostat: 'Reosta', motor: 'DC Motor', buzzer: 'Zil / Buzzer', fuse: 'Sigorta', capacitor: 'Kondansatör',
  ybco: 'YBCO Süper İletken', niobium: 'Niyobyum Süper İletken', silicon: 'Saf Silisyum', silicon_n: 'N-Tipi Silisyum', silicon_p: 'P-Tipi Silisyum', germanium: 'Germanyum', quartz: 'Kuartz',
  alpha: 'Alfa Kaynağı', beta: 'Beta Kaynağı', gamma: 'Gama Kaynağı',
  paper: 'Kâğıt Zırh', lead: 'Kurşun Blok', concrete: 'Beton Duvar',
  proton: 'Proton', deuteron: 'Döteron', electron: 'Elektron', positron: 'Pozitron', neutron: 'Nötron',
};

const BASE_BENCH_EXPERIMENTS = { ...experimentLibrary, heat: HEAT_EXPERIMENTS };
const BENCH_EXPERIMENTS = Object.fromEntries(
  Object.entries(BASE_BENCH_EXPERIMENTS).map(([key, list]) => [key, [...list, ...(CURRICULUM_OPTIONS_BY_TAB[key] || [])]])
);
const BENCH_LABELS = Object.fromEntries(BENCH_TABS.map((t) => [t.id, t.label]));
export const SANDBOX_SNAPSHOT_KEYS = {
  circuit: ['nextId','components','wires','selectedCompId','selectedWireId'],
  optics: ['nextId','elements','selectedId'],
  mechanics: ['nextId','blocks','ramps','springs','forces','pulleys','selectedId','muFloor','restitution'],
  waves: ['nextId','sources','barriers','zones','selectedId','probe','waveSpeed'],
  fields: ['nextId','items','selectedId','probe','showElectric','showMagnetic'],
  fluids: ['nextId','blocks','selectedId','fluidKey','fluidMass','fluidTemp','probeDepth','thermal'],
  heat: HEAT_STATE_KEYS,
  gas: ['volume','temperature','amount','mode','sensor','thermometer','molecules'],
  quantum: ['nextId','elements','selectedId'],
  solidstate: ['material','temperature','fieldB','voltage','light'],
  nuclear: ['nextId','sourceType','halfLife','initialNuclei','shields','detectorX','selectedId'],
  plasma: ['particles','accelKv','fieldB','fieldE'],
};

const FLUID_TYPES = {
  water: { id: 'water', name: 'Su', rho: 1000, c: 4184, colorTop: 'rgba(14, 165, 233, 0.44)', colorBot: 'rgba(3, 105, 161, 0.72)', line: '#38bdf8' },
  oil: { id: 'oil', name: 'Zeytinyağı', rho: 910, c: 2000, colorTop: 'rgba(245, 158, 11, 0.42)', colorBot: 'rgba(180, 83, 9, 0.68)', line: '#fbbf24' },
  glycerin: { id: 'glycerin', name: 'Gliserin', rho: 1260, c: 2430, colorTop: 'rgba(167, 139, 250, 0.36)', colorBot: 'rgba(109, 40, 217, 0.62)', line: '#a78bfa' },
  mercury: { id: 'mercury', name: 'Cıva', rho: 13600, c: 140, colorTop: 'rgba(203, 213, 225, 0.76)', colorBot: 'rgba(71, 85, 105, 0.92)', line: '#e2e8f0' },
};

const MATERIAL_PRESETS = {
  cork: { key: 'cork', name: 'Mantar', rho: 240, c: 1800, color: '#c89b62', stroke: '#f3d5a5', defaultTemp: 22, defaultMass: 0.4 },
  wood: { key: 'wood', name: 'Ahşap', rho: 650, c: 1700, color: '#b45309', stroke: '#f59e0b', defaultTemp: 22, defaultMass: 1.2 },
  ice: { key: 'ice', name: 'Buz', rho: 917, c: 2100, color: '#bae6fd', stroke: '#38bdf8', defaultTemp: -5, defaultMass: 1.0 },
  brick: { key: 'brick', name: 'Tuğla', rho: 2000, c: 840, color: '#b94a36', stroke: '#f29e84', defaultTemp: 24, defaultMass: 1.8 },
  aluminum: { key: 'aluminum', name: 'Alüminyum', rho: 2700, c: 897, color: '#94a3b8', stroke: '#e2e8f0', defaultTemp: 65, defaultMass: 1.5 },
  iron: { key: 'iron', name: 'Demir', rho: 7870, c: 450, color: '#475569', stroke: '#94a3b8', defaultTemp: 90, defaultMass: 2.0 },
  copper: { key: 'copper', name: 'Bakır', rho: 8960, c: 385, color: '#d97745', stroke: '#fed7aa', defaultTemp: 75, defaultMass: 2.2 },
  gold: { key: 'gold', name: 'Altın', rho: 19300, c: 129, color: '#eab308', stroke: '#fef08a', defaultTemp: 80, defaultMass: 2.5 },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

function normalizeDeg(deg) {
  let a = deg % 360;
  if (a < 0) a += 360;
  return a;
}

function snap(v, step) {
  return Math.round(v / step) * step;
}

function distPtSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const BENCH_PALETTE = {
  light: false,
  accent: '#99e8d5',
  bg: '#18242f',
  gridMajor: '#b6d2e54a',
  gridMinor: '#c9dfea24',
  gridDot: '#c9dfea59',
  text: '#f5eee0',
  textMuted: '#c3d1d9',
  wire: '#d1dce3',
  wireDim: '#8ea5b6',
  panel: '#152530f2',
  border: '#a6bfca66',
};

function drawArrow(ctx, x1, y1, x2, y2, color, width = 2.2, headLen = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const hl = Math.min(headLen, len * 0.45);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - ux * hl * 0.65, y2 - uy * hl * 0.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * hl + px * hl * 0.48, y2 - uy * hl + py * hl * 0.48);
  ctx.lineTo(x2 - ux * hl - px * hl * 0.48, y2 - uy * hl - py * hl * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
 * BENCH 1: ELEKTRİK DEVRE TAHTASI (MNA NODAL SOLVER + DRAG & WIRE)
 * ========================================================================== */

function createCircuitState() {
  return {
    nextId: 1,
    components: [], // { id, type, x, y, rot, voltage, resistance, closed, label }
    wires: [],      // { id, from: { compId, pin }, to: { compId, pin } }
    selectedCompId: null,
    selectedWireId: null,
    wireMode: false,
    cutMode: false,
    hoverWireId: null,
    showFlow: false,
    wireStart: null, // { compId, pin }
    pointerPos: { x: 0, y: 0 },
    hoverPin: null,
    phase: 0,
    solution: {
      shortCircuit: false,
      fault: false,
      shortMsg: '',
      compResults: new Map(), // compId -> { i, dv, power }
      wireCurrents: new Map(), // wireId -> current (from -> to)
      totalPower: 0,
      totalSourceCurrent: 0,
      nodeVoltages: new Map(),
    },
  };
}

function formatCircuitValue(value, unit) {
  if (!Number.isFinite(value)) return '—';
  const magnitude = Math.abs(value);
  if (magnitude > 1e-12 && magnitude < .005) {
    const micro = magnitude < .001;
    return `${(value * (micro ? 1e6 : 1e3)).toFixed(2)} ${micro ? 'µ' : 'm'}${unit}`;
  }
  return `${(magnitude < 1e-12 ? 0 : value).toFixed(2)} ${unit}`;
}

function terminalLabel(component, pin) {
  if (component.type === 'voltmeter' || component.type === 'battery') return pin === 'a' ? '−' : '+';
  if (component.type === 'ammeter') return pin === 'a' ? '+' : '−';
  return pin.toUpperCase();
}

function circuitEndpointKey({ compId, pin }) {
  return `${compId}:${pin}`;
}

function parseCircuitEndpoint(value) {
  if (!value) return null;
  const [id, pin] = value.split(':');
  return { compId: Number(id), pin };
}

function circuitWireExists(circuit, a, b) {
  const start = circuitEndpointKey(a);
  const end = circuitEndpointKey(b);
  return circuit.wires.some(({from,to}) => {
    const left = circuitEndpointKey(from);
    const right = circuitEndpointKey(to);
    return (left === start && right === end) || (left === end && right === start);
  });
}

function getCompPinPos(comp, pin) {
  const rad = degToRad(comp.rot || 0);
  const sign = pin === 'a' ? -1 : 1;
  return {
    x: comp.x + Math.cos(rad) * CIRCUIT_HALF * sign,
    y: comp.y + Math.sin(rad) * CIRCUIT_HALF * sign,
  };
}

const circuitRouteCache = new WeakMap();

function circuitRoutes(circuit) {
  const signature = JSON.stringify([
    circuit.components.map(({id,type,x,y,rot}) => [id,type,x,y,rot]),
    circuit.wires
  ]);
  const saved = circuitRouteCache.get(circuit);
  if (saved?.signature === signature) return saved.routes;

  const components = new Map(circuit.components.map(part => [part.id, part]));
  const boxes = circuit.components.map(part => {
    const [, halfX, halfY] = CIRCUIT_INSTRUMENTS[part.type];
    const rad = degToRad(part.rot || 0);
    const c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    return { id: part.id, left: part.x - c * halfX - s * halfY - 7, right: part.x + c * halfX + s * halfY + 7,
      top: part.y - s * halfX - c * halfY - 7, bottom: part.y + s * halfX + c * halfY + 7 };
  });

  const routes = new Map();
  for (const wire of circuit.wires) {
    const ports = [wire.from, wire.to].map(end => {
      const comp = components.get(end.compId);
      if (!comp) return null;
      const pin = getCompPinPos(comp, end.pin);
      const dx = (pin.x - comp.x) / CIRCUIT_HALF, dy = (pin.y - comp.y) / CIRCUIT_HALF;
      return { pin, lead: { x: pin.x + dx * 20, y: pin.y + dy * 20 }, dx, dy };
    });
    if (ports.every(Boolean)) routes.set(wire.id, routeCable(ports, boxes));
  }
  circuitRouteCache.set(circuit, { signature, routes });
  return routes;
}

function routeCable([a,b], boxes) {
  const p = a.lead, q = b.lead;
  const xTracks = [p.x, q.x, (p.x+q.x)/2, 15, WORK_WIDTH-15];
  const yTracks = [p.y, q.y, (p.y+q.y)/2, 15, WORK_HEIGHT-15];
  for (const box of boxes) {
    xTracks.push(box.left-6, box.right+6);
    yTracks.push(box.top-6, box.bottom+6);
  }
  const xs = [...new Set(xTracks.filter(x => x >= 10 && x <= WORK_WIDTH-10))];
  const ys = [...new Set(yTracks.filter(y => y >= 10 && y <= WORK_HEIGHT-10))];
  let bestPath = [p, q];
  let bestCost = Infinity;
  let bestClear = false;

  const consider = (bends) => {
    const path = [p, ...bends, q].filter((point,i,list) => !i || Math.hypot(point.x-list[i-1].x,point.y-list[i-1].y) > .01);
    if (path.length < 2) return;
    const next = path[1], previous = path.at(-2);
    const reverses = (next.x-p.x)*a.dx+(next.y-p.y)*a.dy < -.01 ||
      (previous.x-q.x)*b.dx+(previous.y-q.y)*b.dy < -.01;
    let blocks = 0;
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const start = path[i-1], end = path[i];
      length += Math.hypot(start.x-end.x,start.y-end.y);
      const minX = Math.min(start.x,end.x), maxX = Math.max(start.x,end.x);
      const minY = Math.min(start.y,end.y), maxY = Math.max(start.y,end.y);
      for (const box of boxes) {
        if (minX < box.right && maxX > box.left && minY < box.bottom && maxY > box.top) blocks++;
      }
    }
    const cost = length + (path.length-2)*12 + blocks*2000 + (reverses ? 3000 : 0);
    if (cost < bestCost) {
      bestPath = path;
      bestCost = cost;
      bestClear = !blocks && !reverses;
    }
  };

  for (const x of xs) consider([{x,y:p.y},{x,y:q.y}]);
  for (const y of ys) consider([{x:p.x,y},{x:q.x,y}]);
  if (!bestClear) {
    for (const x of xs) {
      for (const y of ys) {
        consider([{x:p.x,y},{x,y},{x,y:q.y}]);
        consider([{x,y:p.y},{x,y},{x:q.x,y}]);
      }
    }
  }
  return roundedCable([a.pin,...bestPath,b.pin]);
}

function roundedCable(points) {
  const path=[points[0]];
  for(let i=1;i<points.length-1;i++) {
    const [a,b,c]=points.slice(i-1,i+2);
    const ab=Math.hypot(b.x-a.x,b.y-a.y),bc=Math.hypot(c.x-b.x,c.y-b.y);
    if(ab<.2||bc<.2)continue;
    const radius=Math.min(14,ab*.44,bc*.44);
    const begin={x:b.x+(a.x-b.x)*radius/ab,y:b.y+(a.y-b.y)*radius/ab};
    const end={x:b.x+(c.x-b.x)*radius/bc,y:b.y+(c.y-b.y)*radius/bc};
    for(let step=0;step<=5;step++) {
      const t=step/5,u=1-t;
      path.push({x:u*u*begin.x+2*u*t*b.x+t*t*end.x,y:u*u*begin.y+2*u*t*b.y+t*t*end.y});
    }
  }
  path.push(points.at(-1));
  return path;
}

function cableFinish(wire, parts) {
  for(const terminal of [wire.from,wire.to]) {
    if(parts.get(terminal.compId)?.type==='battery')return terminal.pin==='b'?'red':'navy';
  }
  if([wire.from,wire.to].some(end=>parts.get(end.compId)?.type==='voltmeter'))return 'amber';
  return 'blue';
}

function populateDefaultCircuit(c, w, h) {
  c.components = [];
  c.wires = [];
  c.nextId = 1;
  c.wireStart = null;
  c.cutMode = false;
  c.selectedWireId = null;

  const cx = snap(w * 0.5, CIRCUIT_GRID);
  const cy = snap(h * 0.5, CIRCUIT_GRID);
  const dx = CIRCUIT_GRID * 9;
  const dy = CIRCUIT_GRID * 4;

  const bat = { id: c.nextId++, type: 'battery', x: cx - dx, y: cy, rot: 270, voltage: 12, resistance: 0, closed: true };
  const sw = { id: c.nextId++, type: 'switch', x: cx - CIRCUIT_GRID * 4, y: cy - dy, rot: 0, voltage: 0, resistance: 0, closed: true };
  const amm = { id: c.nextId++, type: 'ammeter', x: cx + CIRCUIT_GRID * 4, y: cy - dy, rot: 0, voltage: 0, resistance: 0, closed: true };
  const res = { id: c.nextId++, type: 'resistor', x: cx + dx, y: cy, rot: 90, voltage: 0, resistance: 20, closed: true };
  const bulb = { id: c.nextId++, type: 'bulb', x: cx, y: cy + dy, rot: 180, voltage: 0, resistance: 15, closed: true };
  const volt = { id: c.nextId++, type: 'voltmeter', x: cx, y: cy + dy + CIRCUIT_GRID * 3, rot: 0, voltage: 0, resistance: 0, closed: true };

  c.components.push(bat, sw, amm, res, bulb, volt);
  const addW = (c1, p1, c2, p2) => c.wires.push({ id: c.nextId++, from: { compId: c1.id, pin: p1 }, to: { compId: c2.id, pin: p2 } });
  addW(bat, 'b', sw, 'a');
  addW(sw, 'b', amm, 'a');
  addW(amm, 'b', res, 'a');
  addW(res, 'b', bulb, 'a');
  addW(bulb, 'b', bat, 'a');
  addW(bulb, 'a', volt, 'b');
  addW(bulb, 'b', volt, 'a');

  c.selectedCompId = bat.id;
  solveCircuitMNA(c);
}

function gaussianElimination(A, b) {
  const n = b.length;
  if (n === 0) return { ok: true, x: [] };
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-11) {
      return { ok: false, x: new Array(n).fill(0) };
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const piv = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / piv;
      if (Math.abs(factor) < 1e-15) continue;
      for (let k = col; k <= n; k++) {
        M[r][k] -= factor * M[col][k];
      }
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return { ok: true, x };
}

function componentResistance(comp) {
  if (comp.type === 'resistor' || comp.type === 'bulb' || comp.type === 'rheostat') return Math.max(0.5, comp.resistance ?? 10);
  if (comp.type === 'motor') return Math.max(2, comp.resistance ?? 12);
  if (comp.type === 'buzzer') return 30;
  if (comp.type === 'fuse') return comp.blown ? 1e9 : 0.05;
  if (comp.type === 'capacitor') return 0.5;
  if (comp.type === 'led') return comp._conducting ? 15 : 1e6;
  if (comp.type === 'diode') return comp._conducting ? 8 : 1e6;
  if (comp.type === 'thermistor') {
    const tempC = clamp(comp.temp ?? 25, -50, 300);
    const r = 47 * Math.exp(3400 * (1 / (tempC + 273.15) - 1 / 298.15));
    return Number.isFinite(r) ? r : 1e6;
  }
  if (comp.type === 'ldr') return 470 / (1 + 29 * (comp.light ?? 50) / 100);
  return null;
}

function capacitanceFarads(comp) {
  return Math.max(1e-6, (comp.capacitance ?? 100) * 1e-6);
}

function circuitBranchResistance(comp, dt = 0) {
  // Backward Euler companion: Vab = Vc(previous) + (ESR + dt/C) Iab.
  if (comp.type === 'capacitor') return componentResistance(comp) + dt / capacitanceFarads(comp);
  if (comp.type === 'voltmeter') return 10e6;
  if (comp.type === 'ammeter') return .01;
  if (comp.type === 'switch') return comp.closed ? .01 : null;
  return componentResistance(comp);
}

function solveCircuitMNA(c, dt = 0) {
  // Limit integration error on fast RC transients without tying stability to display FPS.
  const steps = dt > 0 && c.components.some(comp => comp.type === 'capacitor')
    ? Math.min(48, Math.ceil(dt / 0.001)) : 1;
  for (let i = 0; i < steps; i++) {
    solveCircuitStep(c, dt / steps, i === steps - 1);
    if (c.solution.fault) break;
  }
}

function solveCircuitStep(c, dt, finalStep) {
  const sol = {
    shortCircuit: false,
    fault: false,
    shortMsg: '',
    compResults: new Map(),
    wireCurrents: new Map(),
    totalPower: 0,
    totalSourceCurrent: 0,
    nodeVoltages: new Map(),
  };

  c.solution = sol;
  if (c.components.length === 0) return;

  const setFault = (message, isShort = false) => {
    sol.fault = true;
    sol.shortCircuit = isShort;
    sol.shortMsg = message;
  };

  // Assign terminal indices
  const termKey = (compId, pin) => `${compId}:${pin}`;
  const termToIdx = new Map();
  const terms = [];
  c.components.forEach((comp) => {
    ['a', 'b'].forEach((pin) => {
      const idx = terms.length;
      termToIdx.set(termKey(comp.id, pin), idx);
      terms.push({ compId: comp.id, pin, idx });
    });
  });

  // Union-Find over wires to form electrical nodes
  const parent = terms.map((_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  c.wires.forEach((w) => {
    const ia = termToIdx.get(termKey(w.from.compId, w.from.pin));
    const ib = termToIdx.get(termKey(w.to.compId, w.to.pin));
    if (ia !== undefined && ib !== undefined) union(ia, ib);
  });

  // Map root -> electrical node id
  const rootToNode = new Map();
  const termNode = new Array(terms.length);
  for (let i = 0; i < terms.length; i++) {
    const r = find(i);
    if (!rootToNode.has(r)) rootToNode.set(r, rootToNode.size);
    termNode[i] = rootToNode.get(r);
  }
  const numNodes = rootToNode.size;

  // Find connected components of nodes via circuit elements to pick 1 ground per island
  const islandParent = Array.from({ length: numNodes }, (_, i) => i);
  const findIsl = (i) => {
    while (islandParent[i] !== i) {
      islandParent[i] = islandParent[islandParent[i]];
      i = islandParent[i];
    }
    return i;
  };
  const unionIsl = (a, b) => {
    const ra = findIsl(a);
    const rb = findIsl(b);
    if (ra !== rb) islandParent[rb] = ra;
  };

  c.components.forEach((comp) => {
    const na = termNode[termToIdx.get(termKey(comp.id, 'a'))];
    const nb = termNode[termToIdx.get(termKey(comp.id, 'b'))];
    if (comp.type === 'battery' || circuitBranchResistance(comp) !== null) unionIsl(na, nb);
  });

  // An ideal current source needs a return path. A balanced floating group has
  // a known net current but no defined voltage between the separate references.
  const islandInjection = new Map();
  for (const comp of c.components) {
    if (comp.type !== 'current' || !comp.current) continue;
    const a = findIsl(termNode[termToIdx.get(termKey(comp.id, 'a'))]);
    const b = findIsl(termNode[termToIdx.get(termKey(comp.id, 'b'))]);
    if (a === b) continue;
    islandInjection.set(a, (islandInjection.get(a) ?? 0) - comp.current);
    islandInjection.set(b, (islandInjection.get(b) ?? 0) + comp.current);
  }
  if (islandInjection.size) {
    const open = [...islandInjection.values()].some(value => Math.abs(value) > 1e-9);
    setFault(open ? 'Akım kaynağının uçları arasında dönüş yolu kur.'
      : 'Akım kaynaklarının ortak gerilim referansı yok.');
    return;
  }

  // Choose preferred ground node for each island (battery 'a' terminal if available)
  const islandGround = new Map();
  c.components.forEach((comp) => {
    if (comp.type === 'battery') {
      const na = termNode[termToIdx.get(termKey(comp.id, 'a'))];
      const isl = findIsl(na);
      if (!islandGround.has(isl)) islandGround.set(isl, na);
    }
  });
  for (let n = 0; n < numNodes; n++) {
    const isl = findIsl(n);
    if (!islandGround.has(isl)) islandGround.set(isl, n);
  }
  const groundNodes = new Set(islandGround.values());

  // Map non-ground nodes to matrix indices
  const nodeToVar = new Map();
  let varCount = 0;
  for (let n = 0; n < numNodes; n++) {
    if (!groundNodes.has(n)) nodeToVar.set(n, varCount++);
  }

  const vBranches = [];
  for (const comp of c.components) {
    if (comp.type !== 'battery') continue;
    const na = termNode[termToIdx.get(termKey(comp.id, 'a'))];
    const nb = termNode[termToIdx.get(termKey(comp.id, 'b'))];
    const targetV = comp.voltage ?? 12;
    if (na === nb) {
      setFault(targetV ? 'Kısa devre: Gerilim kaynağının uçları aynı düğümde.'
        : 'İdeal 0 V kaynağının akımı belirlenemiyor.', Boolean(targetV));
      return;
    }
    vBranches.push({ comp, na, nb, targetV, varIdx: varCount++ });
  }

  let vNode = new Array(numNodes).fill(0);
  const vBranchMap = new Map();
  const hasNonlinear = c.components.some((comp) => comp.type === 'led' || comp.type === 'diode' || comp.type === 'fuse');
  const maxPasses = hasNonlinear ? 8 : 1;

  for (let pass = 0; pass < maxPasses; pass++) {
    const A = Array.from({ length: varCount }, () => new Array(varCount).fill(0));
    const z = new Array(varCount).fill(0);

    // Stamp conductances & Norton companions (LED threshold, Capacitor Vc)
    c.components.forEach((comp) => {
      const na = termNode[termToIdx.get(termKey(comp.id, 'a'))];
      const nb = termNode[termToIdx.get(termKey(comp.id, 'b'))];
      const resistance = circuitBranchResistance(comp, dt);
      if (na === nb) return;
      if (comp.type === 'current') {
        const va = nodeToVar.get(na), vb = nodeToVar.get(nb);
        if (va !== undefined) z[va] -= comp.current ?? 0;
        if (vb !== undefined) z[vb] += comp.current ?? 0;
        return;
      }
      if (resistance === null) return;
      const g = 1 / resistance;
      const va = nodeToVar.get(na);
      const vb = nodeToVar.get(nb);
      if (va !== undefined) A[va][va] += g;
      if (vb !== undefined) A[vb][vb] += g;
      if (va !== undefined && vb !== undefined) {
        A[va][vb] -= g;
        A[vb][va] -= g;
      }
      if ((comp.type === 'led' || comp.type === 'diode') && comp._conducting) {
        const vf = comp.type === 'diode' ? 0.7 : 1.8;
        if (va !== undefined) z[va] += g * vf;
        if (vb !== undefined) z[vb] -= g * vf;
      } else if (comp.type === 'capacitor') {
        const vc = comp.vc ?? 0;
        if (va !== undefined) z[va] += g * vc;
        if (vb !== undefined) z[vb] -= g * vc;
      }
    });

    // The ideal source imposes Vb - Va. Positive branch current flows from a to b.
    vBranches.forEach((br) => {
      const va = nodeToVar.get(br.na);
      const vb = nodeToVar.get(br.nb);
      const k = br.varIdx;
      if (vb !== undefined) {
        A[vb][k] -= 1;
        A[k][vb] += 1;
      }
      if (va !== undefined) {
        A[va][k] += 1;
        A[k][va] -= 1;
      }
      z[k] = br.targetV;
    });

    const solved = gaussianElimination(A, z);
    if (!solved.ok) {
      setFault('İdeal gerilim kaynakları kapalı bir çevrim oluşturuyor. Kaynaklardan birini ayır.');
      return;
    }

    vNode = Array.from({ length: numNodes }, (_, node) =>
      nodeToVar.has(node) ? solved.x[nodeToVar.get(node)] : 0);
    vBranchMap.clear();
    vBranches.forEach((br) => vBranchMap.set(br.comp.id, solved.x[br.varIdx]));

    let changed = false;
    for (const comp of c.components) {
      const na = termNode[termToIdx.get(termKey(comp.id, 'a'))];
      const nb = termNode[termToIdx.get(termKey(comp.id, 'b'))];
      const va = vNode[na];
      const vb = vNode[nb];
      if (comp.type === 'led' || comp.type === 'diode') {
        const vf = comp.type === 'diode' ? 0.7 : 1.8;
        const shouldConduct = (va - vb) > vf;
        if (Boolean(comp._conducting) !== shouldConduct) {
          comp._conducting = shouldConduct;
          changed = true;
        }
      } else if (comp.type === 'fuse' && !comp.blown) {
        const r = circuitBranchResistance(comp);
        const iFuse = (va - vb) / r;
        if (Math.abs(iFuse) > (comp.rating ?? 1)) {
          comp.blown = true;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  for (const comp of c.components) {
    if (comp.type !== 'current' || Math.abs(comp.current ?? 0) <= 1e-9) continue;
    const va = vNode[termNode[termToIdx.get(termKey(comp.id, 'a'))]];
    const vb = vNode[termNode[termToIdx.get(termKey(comp.id, 'b'))]];
    if (!Number.isFinite(va) || !Number.isFinite(vb) || Math.abs(vb - va) > 1000) {
      setFault('Akım kaynağının dönüş yolu kesildi (sigorta attı veya ters diyot devreyi kesti).');
      return;
    }
  }
  vNode.forEach((voltage, node) => sol.nodeVoltages.set(node, voltage));

  // Extract signed component currents and passive-sign-convention power.
  const termInjected = new Array(terms.length).fill(0); // current flowing INTO wire network from terminal
  c.components.forEach((comp) => {
    const idxA = termToIdx.get(termKey(comp.id, 'a'));
    const idxB = termToIdx.get(termKey(comp.id, 'b'));
    const va = vNode[termNode[idxA]];
    const vb = vNode[termNode[idxB]];
    const dv = findIsl(termNode[idxA]) === findIsl(termNode[idxB]) ? vb - va : null;
    const resistance = circuitBranchResistance(comp, dt);
    let currentAB = 0;
    if (vBranchMap.has(comp.id)) currentAB = vBranchMap.get(comp.id);
    else if (comp.type === 'current') currentAB = comp.current ?? 0;
    else if ((comp.type === 'led' || comp.type === 'diode') && comp._conducting && resistance !== null) currentAB = (va - vb - (comp.type === 'diode' ? 0.7 : 1.8)) / resistance;
    else if (comp.type === 'capacitor' && resistance !== null) currentAB = (va - vb - (comp.vc ?? 0)) / resistance;
    else if (resistance !== null) currentAB = (va - vb) / resistance;

    if (comp.type === 'capacitor' && dt > 0 && dv !== null) {
      const capF = capacitanceFarads(comp);
      comp.vc = clamp((comp.vc ?? 0) + (currentAB * dt) / capF, -40, 40);
    }

    const signedPower = dv === null ? 0 : -currentAB * dv;
    const source = comp.type === 'battery' || comp.type === 'current';
    sol.compResults.set(comp.id, { i: currentAB, dv, power: Math.abs(signedPower), signedPower });
    if (source) sol.totalSourceCurrent += Math.abs(currentAB);
    else if (comp.type === 'capacitor' && signedPower < 0) sol.totalSourceCurrent += Math.abs(currentAB);
    else sol.totalPower += signedPower;

    // Current entering wire network at pin b is +currentAB; at pin a is -currentAB
    termInjected[idxB] += currentAB;
    termInjected[idxA] -= currentAB;
  });

  if (!finalStep) return;

  // Use equal cable resistances to visualize current sharing inside each ideal node.
  const nodeTerms = new Map();
  for (let i = 0; i < terms.length; i++) {
    const n = termNode[i];
    if (!nodeTerms.has(n)) nodeTerms.set(n, []);
    nodeTerms.get(n).push(i);
  }
  const nodeWires = new Map();
  c.wires.forEach((w) => {
    const ia = termToIdx.get(termKey(w.from.compId, w.from.pin));
    const ib = termToIdx.get(termKey(w.to.compId, w.to.pin));
    if (ia === undefined || ib === undefined) return;
    const n = termNode[ia];
    if (!nodeWires.has(n)) nodeWires.set(n, []);
    nodeWires.get(n).push({ w, ia, ib });
  });

  nodeWires.forEach((wiresInNode, n) => {
    const tList = nodeTerms.get(n) || [];
    if (tList.length <= 1) return;
    const localIdx = new Map();
    tList.forEach((ti, k) => localIdx.set(ti, k));
    const m = tList.length - 1; // ground last terminal in local node
    const L = Array.from({ length: m }, () => new Array(m).fill(0));
    const rhs = new Array(m).fill(0);
    for (let k = 0; k < m; k++) {
      rhs[k] = termInjected[tList[k]];
    }
    wiresInNode.forEach(({ ia, ib }) => {
      const la = localIdx.get(ia);
      const lb = localIdx.get(ib);
      if (la < m) L[la][la] += 1;
      if (lb < m) L[lb][lb] += 1;
      if (la < m && lb < m) {
        L[la][lb] -= 1;
        L[lb][la] -= 1;
      }
    });
    const res = gaussianElimination(L, rhs);
    if (res.ok) {
      const u = [...res.x, 0];
      wiresInNode.forEach(({ w, ia, ib }) => {
        const la = localIdx.get(ia);
        const lb = localIdx.get(ib);
        sol.wireCurrents.set(w.id, u[la] - u[lb]);
      });
    }
  });

}

function renderCircuitCanvas(ctx, w, h, c, pal, dt, scale) {
  c.phase = (c.phase + dt * 60) % 10000;
  drawApparatusBench(ctx, w, h, pal, 'circuit');
  const parts = new Map(c.components.map(item => [item.id, item]));
  const plugs = new Map();
  const routes = circuitRoutes(c);
  for (const wire of c.wires) {
    const points = routes.get(wire.id);
    if (!points) continue;
    const finish = cableFinish(wire, parts);
    drawPatchCable(ctx, points, finish, wire.id === c.selectedWireId || wire.id === c.hoverWireId);
    for (const end of [wire.from, wire.to]) plugs.set(`${end.compId}:${end.pin}`, finish);
    const current = c.solution.wireCurrents.get(wire.id) ?? 0;
    if (!c.showFlow || Math.abs(current) < 0.005) continue;
    const direction = Math.sign(current);
    const flowSpeed = clamp(0.28 + Math.log1p(Math.abs(current)) * 0.24, 0.28, 0.92);
    const step = 46;
    let next = ((c.phase * flowSpeed * direction) % step + step) % step;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points.slice(i - 1, i + 1);
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      while (length > 0.01 && next < length) {
        const x = a.x + (b.x - a.x) * next / length;
        const y = a.y + (b.y - a.y) * next / length;
        const angle = Math.atan2((b.y - a.y) * direction, (b.x - a.x) * direction);
        ctx.save();
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 7.5);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.46)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawCurrentChevron(ctx, x, y, angle, '#fef08a', 4.4, 2.0);
        next += step;
      }
      next -= length;
    }
  }

  if (c.wireStart) {
    const comp = parts.get(c.wireStart.compId);
    if (comp) {
      const from = getCompPinPos(comp, c.wireStart.pin);
      const target = c.hoverPin && parts.get(c.hoverPin.compId);
      const to = target ? getCompPinPos(target, c.hoverPin.pin) : c.pointerPos;
      const lead = { x: from.x + (from.x - comp.x) * 0.65, y: from.y + (from.y - comp.y) * 0.65 };
      ctx.save();
      ctx.globalAlpha = 0.82;
      drawPatchCable(ctx, roundedCable([from, lead, to]), comp.type === 'battery' && c.wireStart.pin === 'b' ? 'red' : 'blue', false);
      ctx.restore();
    }
  }

  for (const comp of c.components) {
    const reading = c.solution.compResults.get(comp.id) || { i: 0, dv: 0, power: 0, invalid: true };
    drawCircuitInstrument(
      ctx, comp, reading, componentResistance(comp),
      comp.id === c.selectedCompId, scale, Boolean(c.wireMode || c.cutMode || c.wireStart), true, pal
    );
    for (const pin of ['a', 'b']) {
      const p = getCompPinPos(comp, pin);
      const cable = plugs.get(`${comp.id}:${pin}`);
      const highlighted = [c.hoverPin, c.wireStart].some(end => end?.compId === comp.id && end.pin === pin);
      const finish = comp.type === 'battery' ? (pin === 'b' ? 'red' : 'navy') : cable || 'navy';
      drawBindingPost(ctx, p.x, p.y, finish, Boolean(cable), highlighted);
      if (c.wireMode || c.wireStart || highlighted) {
        const terminal = terminalLabel(comp, pin);
        const offset = Math.max(14, 7 / scale);
        const dx = (p.x - comp.x) / CIRCUIT_HALF;
        const dy = (p.y - comp.y) / CIRCUIT_HALF;
        const vertical = Math.abs(dy) > Math.abs(dx);
        const x = p.x + (vertical ? 0.9 : dx) * offset;
        const y = p.y + (vertical ? dy * 0.3 : dy) * offset;
        const size = Math.max(8, 11 / Math.max(0.4, scale));
        ctx.save();
        ctx.font = `700 ${size}px ${pal.fontSans || 'system-ui, sans-serif'}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.2 / Math.max(0.5, scale);
        ctx.strokeStyle = pal.light ? 'rgba(248, 250, 252, 0.95)' : 'rgba(15, 23, 42, 0.92)';
        ctx.strokeText(terminal, x, y);
        ctx.fillStyle = pal.light
          ? (highlighted ? '#b45309' : '#0f172a')
          : (highlighted ? '#fde68a' : '#f1f5f9');
        ctx.fillText(terminal, x, y);
        ctx.restore();
      }
    }
  }
}

/* ============================================================================
 * BENCH 2: OPTİK TEZGÂHI (RAY TRACING + PRISM RGB DISPERSION)
 * ========================================================================== */

function createOpticsState() {
  return {
    nextId: 1,
    selectedId: null,
    elements: [],
    lastStats: { rays: 0, interactions: 0, exitAngle: null, powerD: null },
  };
}

function populateDefaultOptics(opt, w, h) {
  const cy = h * 0.5;
  opt.nextId = 1;
  opt.elements = [
    { id: opt.nextId++, type: 'white', x: Math.max(75, w * 0.12), y: cy, angle: 0, f: 0, halfLen: 28 },
    { id: opt.nextId++, type: 'convex', x: w * 0.38, y: cy, angle: 0, f: 125, halfLen: 72 },
    { id: opt.nextId++, type: 'prism', x: w * 0.64, y: cy, angle: 0, f: 0, halfLen: 50 },
    { id: opt.nextId++, type: 'screen', x: w * 0.82, y: h * 0.85, angle: 90, f: 0, halfLen: 86 },
  ];
  opt.selectedId = opt.elements[1].id;
}

function intersectRaySegment(ox, oy, dx, dy, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-7) return null;
  const qpx = ax - ox;
  const qpy = ay - oy;
  const t = (qpx * vy - qpy * vx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t > 1e-3 && u >= 0 && u <= 1) {
    return { t, u, x: ox + t * dx, y: oy + t * dy };
  }
  return null;
}

function getPrismVertices(el) {
  const r = el.halfLen || 46;
  const rad = degToRad(el.angle || 0);
  const verts = [];
  for (let i = 0; i < 3; i++) {
    const a = rad - Math.PI / 2 + (i * 2 * Math.PI) / 3;
    verts.push({ x: el.x + Math.cos(a) * r, y: el.y + Math.sin(a) * r });
  }
  return verts;
}

function refractSnell(dx, dy, nx, ny, n1, n2) {
  // Ensure normal faces against incoming ray
  let nnx = nx;
  let nny = ny;
  let cosI = -(dx * nnx + dy * nny);
  if (cosI < 0) {
    nnx = -nnx;
    nny = -nny;
    cosI = -cosI;
  }
  const eta = n1 / n2;
  const k = 1 - eta * eta * (1 - cosI * cosI);
  if (k < 0) {
    // Total internal reflection
    const dot = dx * nnx + dy * nny;
    return { dx: dx - 2 * dot * nnx, dy: dy - 2 * dot * nny, tir: true };
  }
  const cosT = Math.sqrt(k);
  const rx = eta * dx + (eta * cosI - cosT) * nnx;
  const ry = eta * dy + (eta * cosI - cosT) * nny;
  const len = Math.hypot(rx, ry) || 1;
  return { dx: rx / len, dy: ry / len, tir: false };
}

function intersectRayConcaveArc(ox, oy, dx, dy, el) {
  const f = Math.max(40, Math.abs(el.f || 110));
  const R = 2 * f;
  const rad = degToRad(el.angle);
  const nx = -Math.cos(rad);
  const ny = -Math.sin(rad);
  const cx = el.x + nx * R;
  const cy = el.y + ny * R;
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const maxHalfAngle = Math.min(Math.asin(clamp(el.halfLen / R, 0.1, 0.92)), 0.78);
  const baseAngle = Math.atan2(-ny, -nx);
  const candidates = [(-b - sqrtD) * 0.5, (-b + sqrtD) * 0.5];
  let best = null;
  for (let i = 0; i < candidates.length; i++) {
    const t = candidates[i];
    if (t <= 1e-3) continue;
    const hx = ox + t * dx;
    const hy = oy + t * dy;
    const ang = Math.atan2(hy - cy, hx - cx);
    let diff = ang - baseAngle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    if (Math.abs(diff) <= maxHalfAngle && (!best || t < best.t)) {
      const nLen = Math.hypot(cx - hx, cy - hy) || 1;
      best = { t, x: hx, y: hy, nx: (cx - hx) / nLen, ny: (cy - hy) / nLen };
    }
  }
  return best;
}

function intersectRayConvexArc(ox, oy, dx, dy, el) {
  const f = Math.max(40, Math.abs(el.f || 110));
  const R = 2 * f;
  const rad = degToRad(el.angle);
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const cx = el.x + nx * R;
  const cy = el.y + ny * R;
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const maxHalfAngle = Math.min(Math.asin(clamp(el.halfLen / R, 0.1, 0.92)), 0.78);
  const baseAngle = Math.atan2(-ny, -nx);
  const candidates = [(-b - sqrtD) * 0.5, (-b + sqrtD) * 0.5];
  let best = null;
  for (let i = 0; i < candidates.length; i++) {
    const t = candidates[i];
    if (t <= 1e-3) continue;
    const hx = ox + t * dx;
    const hy = oy + t * dy;
    const ang = Math.atan2(hy - cy, hx - cx);
    let diff = ang - baseAngle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    if (Math.abs(diff) <= maxHalfAngle && (!best || t < best.t)) {
      const nLen = Math.hypot(hx - cx, hy - cy) || 1;
      best = { t, x: hx, y: hy, nx: (hx - cx) / nLen, ny: (hy - cy) / nLen };
    }
  }
  return best;
}

function traceOpticsRay(ox, oy, dx, dy, elements, w, h, color = '#fb7185', nPrism = 1.5145, insidePrismId = null, depth = 1) {
  const segments = [];
  const pts = [{ x: ox, y: oy }];
  let curX = ox;
  let curY = oy;
  let curDx = dx;
  let curDy = dy;
  let curInside = insidePrismId;
  let interactions = 0;
  let spectralExit = null;
  let screenHit = false;
  const MAX_STEPS = 14;

  for (let step = 0; step < MAX_STEPS; step++) {
    let closest = null;

    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      if (el.type === 'laser' || el.type === 'laser3' || el.type === 'white' || el.type === 'object') continue;

      if (el.type === 'mirror_concave') {
        const hit = intersectRayConcaveArc(curX, curY, curDx, curDy, el);
        if (hit && (!closest || hit.t < closest.t)) closest = { ...hit, el };
      } else if (el.type === 'mirror_convex') {
        const hit = intersectRayConvexArc(curX, curY, curDx, curDy, el);
        if (hit && (!closest || hit.t < closest.t)) closest = { ...hit, el };
      } else if (el.type === 'prism' || el.type === 'slab') {
        const angle = degToRad(el.angle);
        const verts = el.type === 'prism' ? getPrismVertices(el) : [[-19,-el.halfLen],[19,-el.halfLen],[19,el.halfLen],[-19,el.halfLen]].map(([x,y])=>({
          x:el.x + x*Math.cos(angle)-y*Math.sin(angle), y:el.y + x*Math.sin(angle)+y*Math.cos(angle)
        }));
        for (let e = 0; e < verts.length; e++) {
          const p1 = verts[e];
          const p2 = verts[(e + 1) % verts.length];
          const hit = intersectRaySegment(curX, curY, curDx, curDy, p1.x, p1.y, p2.x, p2.y);
          if (hit && (!closest || hit.t < closest.t)) {
            const ex = p2.x - p1.x;
            const ey = p2.y - p1.y;
            const len = Math.hypot(ex, ey) || 1;
            closest = { ...hit, el, nx: ey / len, ny: -ex / len };
          }
        }
      } else {
        const rad = degToRad(el.angle);
        const tx = -Math.sin(rad);
        const ty = Math.cos(rad);
        const ax = el.x - tx * el.halfLen;
        const ay = el.y - ty * el.halfLen;
        const bx = el.x + tx * el.halfLen;
        const by = el.y + ty * el.halfLen;
        const hit = intersectRaySegment(curX, curY, curDx, curDy, ax, ay, bx, by);
        if (hit && (!closest || hit.t < closest.t)) {
          closest = { ...hit, el, tx, ty, ax: Math.cos(rad), ay: Math.sin(rad) };
        }
      }
    }

    if (!closest) {
      const far = Math.hypot(w, h) + 200;
      pts.push({ x: curX + curDx * far, y: curY + curDy * far });
      break;
    }

    pts.push({ x: closest.x, y: closest.y });
    interactions++;
    const el = closest.el;

    if (el.type === 'blocker' || el.type === 'screen') {
      screenHit = el.type === 'screen';
      break;
    } else if (el.type === 'aperture') {
      const hLocal = (closest.x - el.x) * closest.tx + (closest.y - el.y) * closest.ty;
      const gap = Math.max(12, el.halfLen * 0.30);
      if (Math.abs(hLocal) > gap) break;
    } else if (el.type === 'filter') {
      const fMap = { red: '#ef4444', green: '#22c55e', blue: '#3b82f6' };
      const targetCol = fMap[el.filterColor || 'red'] || '#ef4444';
      const isWhite = color === '#ffecb4' || color === '#fef3c7' || color === '#ffffff';
      if (isWhite) {
        const sub = traceOpticsRay(closest.x + curDx * 1.1, closest.y + curDy * 1.1, curDx, curDy, elements, w, h, targetCol, nPrism, curInside, depth + 1);
        segments.push(...sub.segments);
        interactions += sub.interactions;
        spectralExit = sub.exitAngle;
        break;
      }
      if (color === '#fb7185' && (el.filterColor || 'red') === 'red') {
        // Red laser passes red filter
      } else if (color !== targetCol) {
        break;
      }
    } else if (el.type === 'mirror_convex') {
      const dot = curDx * closest.nx + curDy * closest.ny;
      if (dot >= 0) break;
      curDx -= 2 * dot * closest.nx;
      curDy -= 2 * dot * closest.ny;
      const ext = clamp(Math.abs(el.f || 110) * 1.35, 110, 240);
      segments.push({
        pts: [{ x: closest.x, y: closest.y }, { x: closest.x - curDx * ext, y: closest.y - curDy * ext }],
        color,
        virtual: true,
      });
    } else if (el.type === 'mirror_flat') {
      const dot = curDx * closest.ax + curDy * closest.ay;
      curDx -= 2 * dot * closest.ax;
      curDy -= 2 * dot * closest.ay;
      segments.push({
        pts: [{ x: closest.x, y: closest.y }, { x: closest.x - curDx * 180, y: closest.y - curDy * 180 }],
        color,
        virtual: true,
      });
    } else if (el.type === 'mirror_concave') {
      const dot = curDx * closest.nx + curDy * closest.ny;
      if (dot >= 0) break;
      curDx -= 2 * dot * closest.nx;
      curDy -= 2 * dot * closest.ny;
      const rad = degToRad(el.angle || 0);
      const ax = Math.cos(rad);
      const ay = Math.sin(rad);
      const tx = -ay;
      const ty = ax;
      const hLocal = (closest.x - el.x) * tx + (closest.y - el.y) * ty;
      const vAx = curDx * ax + curDy * ay;
      const vTn = curDx * tx + curDy * ty;
      if (Math.abs(vAx) > 0.05 && (hLocal * (vTn / Math.abs(vAx))) > 0.015) {
        const ext = clamp(Math.abs(hLocal / (vTn / Math.abs(vAx))) * 1.25, 110, 260);
        segments.push({
          pts: [{ x: closest.x, y: closest.y }, { x: closest.x - curDx * ext, y: closest.y - curDy * ext }],
          color,
          virtual: true,
        });
      }
    } else if (el.type === 'convex' || el.type === 'concave') {
      const hLocal = (closest.x - el.x) * closest.tx + (closest.y - el.y) * closest.ty;
      const vAxis = curDx * closest.ax + curDy * closest.ay;
      const vTan = curDx * closest.tx + curDy * closest.ty;
      const forwardSign = vAxis >= 0 ? 1 : -1;
      const absAxis = Math.max(1e-7, Math.abs(vAxis));
      const fAbs = Math.abs(el.f || 120);
      const fSigned = el.type === 'convex' ? fAbs : -fAbs;
      const slopeOut = vTan / absAxis - hLocal / fSigned;
      const norm = Math.hypot(forwardSign, slopeOut) || 1;
      curDx = (forwardSign * closest.ax + slopeOut * closest.tx) / norm;
      curDy = (forwardSign * closest.ay + slopeOut * closest.ty) / norm;
      if (el.type === 'concave' || (hLocal * slopeOut > 0.015)) {
        const crossDist = Math.abs(slopeOut) > 0.02 ? Math.abs(hLocal / slopeOut) * 1.3 : fAbs * 1.6;
        const ext = clamp(crossDist, 105, Math.max(220, fAbs * 1.95));
        segments.push({
          pts: [{ x: closest.x, y: closest.y }, { x: closest.x - curDx * ext, y: closest.y - curDy * ext }],
          color,
          virtual: true,
        });
      }
    } else if (el.type === 'slab') {
      const entering = curInside !== el.id;
      const index = el.index ?? 1.5;
      const ref = refractSnell(curDx,curDy,closest.nx,closest.ny,entering?1:index,entering?index:1);
      curDx=ref.dx; curDy=ref.dy;
      if (!ref.tir) curInside=entering?el.id:null;
    } else if (el.type === 'prism') {
      if (curInside !== el.id && depth === 0) {
        // Chromatic RGB dispersion split on entering prism!
        const spectrum = [
          { n: 1.5145, color: '#ef4444' },
          { n: 1.5185, color: '#22c55e' },
          { n: 1.5253, color: '#3b82f6' }
        ];
        spectrum.forEach((sp) => {
          const ref = refractSnell(curDx, curDy, closest.nx, closest.ny, 1.0, sp.n);
          const sub = traceOpticsRay(
            closest.x + ref.dx * 1.1,
            closest.y + ref.dy * 1.1,
            ref.dx,
            ref.dy,
            elements,
            w,
            h,
            sp.color,
            sp.n,
            ref.tir ? null : el.id,
            depth + 1
          );
          segments.push(...sub.segments);
          interactions += sub.interactions;
          if (sp.color === '#22c55e') spectralExit = sub.exitAngle;
        });
        break;
      } else {
        const entering = curInside !== el.id;
        const n1 = entering ? 1.0 : nPrism;
        const n2 = entering ? nPrism : 1.0;
        const ref = refractSnell(curDx, curDy, closest.nx, closest.ny, n1, n2);
        curDx = ref.dx;
        curDy = ref.dy;
        if (!ref.tir) curInside = entering ? el.id : null;
      }
    }

    const len = Math.hypot(curDx, curDy) || 1;
    curDx /= len;
    curDy /= len;
    curX = closest.x + curDx * 1.1;
    curY = closest.y + curDy * 1.1;
  }

  segments.unshift({ pts, color, screenHit });
  return {
    segments,
    interactions,
    exitAngle: spectralExit ?? normalizeDeg(radToDeg(Math.atan2(curDy, curDx))),
  };
}

const opticsRenderCache = new WeakMap();

function opticsRays(opt, w, h) {
  const key = JSON.stringify([opt.elements, opt.selectedId, w, h]);
  const cached = opticsRenderCache.get(opt);
  if (cached?.key === key) return cached.rays;
  let totalRays = 0;
  const rays = [];
  let totalInteractions = 0;
  let primaryExitAngle = null;

  const sources = opt.elements.filter(e => ['laser', 'laser3', 'white'].includes(e.type));
  const measuredSource = sources.find(source => source.id === opt.selectedId) ?? sources[0];
  sources.forEach((laser) => {
      const rad = degToRad(laser.angle);
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      const px = -dy;
      const py = dx;
      const offsets = laser.type === 'laser3' ? [-20, 0, 20] : [0];

      offsets.forEach((off, idx) => {
        const ox = laser.x + dx * 22 + px * off;
        const oy = laser.y + dy * 22 + py * off;
        const white=laser.type==='white';
        const traced = traceOpticsRay(ox,oy,dx,dy,opt.elements,w,h,
          white?'#ffecb4':'#fb7185',1.5145,null,white?0:1);
        totalRays++;
        totalInteractions += traced.interactions;
        if (laser === measuredSource && idx === Math.floor(offsets.length / 2)) primaryExitAngle = traced.exitAngle;

        rays.push(...traced.segments);
      });
    });

  const sel = opt.elements.find((e) => e.id === opt.selectedId);
  const powerD = sel && (sel.type === 'convex' || sel.type === 'concave')
    ? (sel.type === 'convex' ? 1 : -1) * OPTICS_PIXELS_PER_METER / Math.max(20, Math.abs(sel.f))
    : null;
  opt.lastStats = { rays: totalRays, interactions: totalInteractions, exitAngle: primaryExitAngle, powerD };
  opticsRenderCache.set(opt, {key, rays});
  return rays;
}

function renderOpticsCanvas(ctx, w, h, opt, pal) {
  drawApparatusBench(ctx, w, h, pal, 'optics');
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(18, h * 0.5);
  ctx.lineTo(w - 18, h * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  for (let tx = 100; tx < w; tx += 100) {
    ctx.beginPath();
    ctx.moveTo(tx, h * 0.5 - 4);
    ctx.lineTo(tx, h * 0.5 + 4);
    ctx.stroke();
  }
  ctx.restore();

  const spots = [];
  for (const seg of opticsRays(opt, w, h)) {
    if (seg.screenHit && !seg.virtual) spots.push({ ...seg.pts.at(-1), color: seg.color });
    if (seg.pts.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const tracePath = () => {
      ctx.beginPath();
      seg.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    };
    if (seg.virtual) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = seg.color;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 4.4;
      tracePath();
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.55;
      tracePath();
      ctx.restore();
      continue;
    }
    ctx.strokeStyle = seg.color;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 7.5;
    tracePath();
    ctx.globalAlpha = 0.96;
    ctx.lineWidth = 2.3;
    tracePath();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.85;
    tracePath();
    ctx.globalAlpha = 0.88;
    for (let i = 1; i < seg.pts.length; i++) {
      const a = seg.pts[i - 1];
      const b = seg.pts[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > 56) {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        drawCurrentChevron(ctx, mx, my, Math.atan2(b.y - a.y, b.x - a.x), seg.color, 4.2, 1.8);
      }
    }
    ctx.restore();
  }

  // Draw optical elements
  opt.elements.forEach((el) => {
    const isSel = el.id === opt.selectedId;
    ctx.save();
    ctx.translate(el.x, el.y);
    ctx.rotate(degToRad(el.angle));

    drawOpticalMount(ctx, el.type, el.halfLen, isSel, el.filterColor);
    if (el.type === 'convex' || el.type === 'concave') {
      const signedFocus = el.type === 'convex' ? el.f : -el.f;
      drawFocalDot(ctx, -signedFocus, 0, 'F', pal);
      drawFocalDot(ctx, signedFocus, 0, "F'", pal);
    }
    if (el.type === 'mirror_concave') {
      const f = Math.max(40, Math.abs(el.f || 110));
      const R = 2 * f;
      drawConcaveMirror(ctx, el.halfLen, R, isSel);
      drawFocalDot(ctx, -f, 0, 'F', pal);
      drawFocalDot(ctx, -R, 0, 'M', pal);
    }
    if (el.type === 'mirror_convex') {
      const f = Math.max(40, Math.abs(el.f || 110));
      const R = 2 * f;
      drawConvexMirror(ctx, el.halfLen, R, isSel);
      drawFocalDot(ctx, f, 0, 'F', pal);
      drawFocalDot(ctx, R, 0, 'M', pal);
    }
    ctx.restore();
  });
  // Image arrow from thin-lens / spherical-mirror equation when an object arrow is present
  const lens = opt.elements.find((e) => e.type === 'convex' || e.type === 'concave' || e.type === 'mirror_concave' || e.type === 'mirror_convex');
  if (lens) {
    for (const obj of opt.elements) {
      if (obj.type !== 'object') continue;
      const isMirror = lens.type === 'mirror_concave' || lens.type === 'mirror_convex';
      const fVal = Math.max(40, Math.abs(lens.f || 110));
      const fSigned = (lens.type === 'concave' || lens.type === 'mirror_convex') ? -fVal : fVal;
      const dx = lens.x - obj.x;
      // opticalImagePlot ile aynı kural: mercek iki yönlü, ayna yalnızca ön yüzden.
      const d_o = isMirror ? dx : Math.abs(dx);
      if (d_o <= 4 || Math.abs(d_o - fSigned) <= 2) continue;
      const d_i = 1 / (1 / fSigned - 1 / d_o);
      if (!Number.isFinite(d_i) || Math.abs(d_i) > 900) continue;
      const m = -d_i / d_o;
      const imgX = isMirror ? lens.x - d_i : lens.x + (Math.sign(dx) || 1) * d_i;
      if (imgX < 18 || imgX > w - 18) continue;
      const hObj = Math.max(24, obj.halfLen || 55) * 0.5;
      const hImg = clamp(-hObj * m, -140, 140);
      const isReal = d_i > 0;
      const col = isReal ? '#14b8a6' : '#f59e0b';
      const objTipY = obj.y - hObj;
      const imgTipY = lens.y + hImg;
      ctx.save();
      ctx.strokeStyle = withAlpha(col, isReal ? 0.56 : 0.44);
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(obj.x, objTipY);
      ctx.lineTo(lens.x, objTipY);
      ctx.moveTo(obj.x, objTipY);
      ctx.lineTo(lens.x, lens.y);
      ctx.stroke();
      if (!isReal) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(lens.x, objTipY);
      ctx.lineTo(imgX, imgTipY);
      ctx.moveTo(lens.x, lens.y);
      ctx.lineTo(imgX, imgTipY);
      ctx.stroke();
      drawVectorArrow(ctx, imgX, lens.y, imgX, imgTipY, col, {
        dark: !pal.light, width: 2.6, headLen: 9, halo: true,
      });
      ctx.setLineDash([]);
      drawPillBadge(ctx, `m = ${m.toFixed(2)}× (${isReal ? 'Gerçek' : 'Sanal'})`, clamp(imgX, 68, w - 68), clamp(lens.y + hImg + (hImg >= 0 ? 18 : -18), 20, h - 20), {
        dark: !pal.light, mono: true, size: 10, color: col,
      });
      ctx.restore();
    }
  }

  for (const spot of spots) {
    ctx.save();
    const outer = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 14);
    outer.addColorStop(0, '#ffffff');
    outer.addColorStop(0.24, withAlpha(spot.color, 0.95));
    outer.addColorStop(0.55, withAlpha(spot.color, 0.36));
    outer.addColorStop(1, withAlpha(spot.color, 0));
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFocalDot(ctx, x, y, label, pal) {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 9);
  halo.addColorStop(0, 'rgba(45, 212, 191, 0.45)');
  halo.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x, y + 6);
  ctx.stroke();
  ctx.fillStyle = '#5eead4';
  ctx.beginPath();
  ctx.arc(x, y, 2.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `700 10.5px ${pal.fontMono || '"JetBrains Mono", monospace'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(9, 14, 24, 0.88)';
  ctx.strokeText(label, x, y - 8);
  ctx.fillStyle = '#ccfbf1';
  ctx.fillText(label, x, y - 8);
  ctx.restore();
}

/* ============================================================================
 * BENCH 3: MEKANİK & HAREKET (BLOCKS, RAMPS, SPRINGS, FORCE VECTORS)
 * ========================================================================== */

function createMechanicsState() {
  return {
    nextId: 1,
    running: false,
    selectedId: null,
    muFloor: 0.15,
    restitution: 0.78,
    blocks: [],  // { id, x, y, initX, initY, vx, vy, ax, ay, mass, size, color, trail }
    ramps: [],   // { id, x, y, width, angle, mu } (x,y is bottom-left base corner)
    springs: [], // { id, x, y, k, restLen, attachedBlockId }
    forces: [],  // { id, x, y, mag, angle, attachedBlockId }
    pulleys: [], // { id, x, y, radius, ropeLen, blockAId, blockBId }
  };
}

function getRampFrame(r) {
  const rad = degToRad(r.angle);
  const rampH = r.width * Math.tan(rad);
  const topX = r.x;
  const topY = r.y - rampH;
  const slen = Math.hypot(r.width, rampH) || 1;
  const tx = r.width / slen;
  const ty = rampH / slen;
  return { rad, rampH, topX, topY, botX: r.x + r.width, botY: r.y, slen, tx, ty, nx: ty, ny: -tx };
}

function getMechanicsBlockAngle(b, ramps, floorY) {
  const half = b.size * 0.5;
  let tilt = 0;
  for (let i = 0; i < ramps.length; i++) {
    const f = getRampFrame(ramps[i]);
    const relX = b.x - f.topX;
    const relY = b.y - f.topY;
    const proj = relX * f.tx + relY * f.ty;
    const dist = relX * f.nx + relY * f.ny;
    if (proj >= -half * 0.25 && proj <= f.slen + half * 0.25 && dist <= half + 3.5 && dist > -half) {
      tilt = f.rad;
      break;
    }
  }
  if (tilt > 0 && Number.isFinite(floorY)) {
    const hFloor = floorY - b.y;
    const maxCornerDrop = half * (Math.sin(tilt) + Math.cos(tilt));
    if (hFloor < maxCornerDrop) {
      const k = clamp(hFloor / half, 1, Math.SQRT2);
      tilt = Math.min(tilt, Math.max(0, Math.asin(clamp(k / Math.SQRT2, -1, 1)) - Math.PI / 4));
    }
  }
  return tilt;
}

function snapBlockToRamp(b, r, proj) {
  const f = getRampFrame(r);
  const half = b.size * 0.5;
  const s = clamp(proj, half, Math.max(half, f.slen - half));
  b.x = f.topX + s * f.tx + half * f.nx;
  b.y = f.topY + s * f.ty + half * f.ny;
}

function updateRampWithSeatedBlocks(m, r, mutate) {
  const seated = [];
  if (!m.running) {
    const prev = getRampFrame(r);
    m.blocks.forEach((b) => {
      const half = b.size * 0.5;
      const relX = b.x - prev.topX;
      const relY = b.y - prev.topY;
      const proj = relX * prev.tx + relY * prev.ty;
      const dist = relX * prev.nx + relY * prev.ny;
      if (proj >= 0 && proj <= prev.slen && Math.abs(dist - half) <= 4) {
        seated.push({ b, proj });
      }
    });
  }
  mutate();
  seated.forEach(({ b, proj }) => {
    snapBlockToRamp(b, r, proj);
    b.initX = b.x;
    b.initY = b.y;
    m.forces.forEach((f) => {
      if (f.attachedBlockId === b.id) { f.x = b.x; f.y = b.y; }
    });
  });
}

function populateDefaultMechanics(m, w, h) {
  m.nextId = 1;
  m.running = false;
  const floorY = h - 42;
  const rampW = 320;
  const rampAng = 29;
  const rampX = Math.max(70, w * 0.20);
  const ramp = { id: m.nextId++, x: rampX, y: floorY, width: rampW, angle: rampAng, mu: 0.12 };
  const b1 = {
    id: m.nextId++, x: 0, y: 0, initX: 0, initY: 0,
    vx: 0, vy: 0, ax: 0, ay: 0, mass: 3.0, size: 38, color: '#10b981', trail: [],
  };
  snapBlockToRamp(b1, ramp, 46);
  b1.initX = b1.x;
  b1.initY = b1.y;
  const b2x = Math.min(w - 130, rampX + rampW + 170);
  const b2 = {
    id: m.nextId++, x: b2x, y: floorY - 20, initX: b2x, initY: floorY - 20,
    vx: 0, vy: 0, ax: 0, ay: 0, mass: 2.0, size: 40, color: '#38bdf8', trail: [],
  };
  const sp = {
    id: m.nextId++, x: Math.min(w - 40, b2x + 165), y: floorY - 20,
    k: 65, restLen: 110, attachedBlockId: b2.id,
  };
  const f1 = {
    id: m.nextId++, x: b1.x, y: b1.y, mag: 24, angle: 0, attachedBlockId: b1.id,
  };

  m.ramps = [ramp];
  m.blocks = [b1, b2];
  m.springs = [sp];
  m.forces = [f1];
  m.selectedId = b1.id;
}

function resetMechanicsDynamic(m) {
  m.running = false;
  m.blocks.forEach((b) => {
    b.x = b.initX;
    b.y = b.initY;
    b.vx = b.initVx ?? 0;
    b.vy = b.initVy ?? 0;
    b.ax = 0;
    b.ay = 0;
    b.trail = [];
  });
}

function stepMechanics(m, w, h, dt) {
  if (!m.running || dt <= 0) return;
  const floorY = h - 42;
  const substeps = Math.ceil(dt / 0.008);
  const hdt = dt / substeps;
  const initialVelocities = m.blocks.map(({ vx, vy }) => ({ vx, vy }));

  const calcBlockAccel = (b, px, py) => {
    let fx = 0;
    let fy = b.mass * G_ACCEL;
    m.forces.forEach((f) => {
      if (f.attachedBlockId === b.id) {
        const rad = degToRad(f.angle);
        fx += f.mag * Math.cos(rad);
        fy += f.mag * Math.sin(rad);
      }
    });
    m.springs.forEach((sp) => {
      if (sp.attachedBlockId === b.id) {
        const dx = px - sp.x;
        const dy = py - sp.y;
        const distPx = Math.hypot(dx, dy) || 1;
        const extM = (distPx - sp.restLen) / PIXELS_PER_METER;
        const fMag = -sp.k * extM;
        fx += fMag * (dx / distPx);
        fy += fMag * (dy / distPx);
      }
    });
    return [fx / b.mass, fy / b.mass];
  };

  for (let s = 0; s < substeps; s++) {
    m.blocks.forEach((b) => {
      // 2nd-order Velocity Verlet integration for position & velocity (conserves spring/orbital energy)
      const prevX = b.x;
      const prevY = b.y;
      const [ax0, ay0] = calcBlockAccel(b, b.x, b.y);
      b.x += (b.vx * hdt + 0.5 * ax0 * hdt * hdt) * PIXELS_PER_METER;
      b.y += (b.vy * hdt + 0.5 * ay0 * hdt * hdt) * PIXELS_PER_METER;
      const [ax1, ay1] = calcBlockAccel(b, b.x, b.y);
      b.vx += 0.5 * (ax0 + ax1) * hdt;
      b.vy += 0.5 * (ay0 + ay1) * hdt;

      const half = b.size * 0.5;
      // Floor collision
      if (b.y + half >= floorY) {
        b.y = floorY - half;
        if (b.vy > 0) {
          const outgoingVy = b.vy < 0.8 ? 0 : -0.15 * b.vy;
          const frictionDv = Math.sign(b.vx) * Math.min(Math.abs(b.vx), m.muFloor * (b.vy - outgoingVy));
          b.vx -= frictionDv;
          if (Math.abs(b.vx) <= 1e-12 && Math.abs(frictionDv) > 0) {
            b.x = prevX;
            b.vx = 0;
          } else {
            b.x -= 0.5 * frictionDv * PIXELS_PER_METER * hdt;
          }
          b.vy = outgoingVy;
        }
      }
      // Walls
      if (b.x - half < 12) { b.x = 12 + half; b.vx = Math.abs(b.vx) * 0.5; }
      if (b.x + half > w - 12) { b.x = w - 12 - half; b.vx = -Math.abs(b.vx) * 0.5; }

      // Ramp collisions (right triangle sloping down to the right)
      m.ramps.forEach((r) => {
        const rampH = r.width * Math.tan(degToRad(r.angle));
        const topX = r.x;
        const topY = r.y - rampH;
        const botX = r.x + r.width;
        const botY = r.y;
        if (b.x + half > topX && b.x - half < botX && b.y + half > topY - 10 && b.y - half < botY) {
          const sx = botX - topX;
          const sy = botY - topY;
          const slen = Math.hypot(sx, sy) || 1;
          const tx = sx / slen;
          const ty = sy / slen;
          // Outward normal pointing up-right
          const nx = ty;
          const ny = -tx;
          const relX = b.x - topX;
          const relY = b.y - topY;
          const dist = relX * nx + relY * ny;
          const proj = relX * tx + relY * ty;
          const contactRadius = half;
          if (proj >= 0 && proj <= slen && dist <= contactRadius && dist > -half) {
            const pen = contactRadius - dist;
            b.x += nx * pen;
            b.y += ny * pen;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= vn * nx;
              b.vy -= vn * ny;
              const vt = b.vx * tx + b.vy * ty;
              const dv = Math.min(Math.abs(vt), (r.mu || 0) * -vn) * Math.sign(vt);
              b.vx -= dv * tx;
              b.vy -= dv * ty;
              if (Math.hypot(b.vx, b.vy) <= 1e-12 && Math.abs(dv) > 0) {
                b.x = prevX;
                b.y = prevY;
                b.vx = 0;
                b.vy = 0;
              } else {
                b.x -= 0.5 * dv * tx * PIXELS_PER_METER * hdt;
                b.y -= 0.5 * dv * ty * PIXELS_PER_METER * hdt;
              }
            }
          }
        }
      });
    });

    // Restitution controls the normal impulse between blocks
    for (let i = 0; i < m.blocks.length; i++) {
      for (let j = i + 1; j < m.blocks.length; j++) {
        const a = m.blocks[i];
        const b = m.blocks[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const contactWidth = (a.size + b.size) * 0.5;
        const overlapX = contactWidth - Math.abs(dx);
        const overlapY = contactWidth - Math.abs(dy);
        if (overlapX <= 0 || overlapY <= 0) continue;

        const horizontal = overlapX <= overlapY;
        const nx = horizontal ? Math.sign(dx) || 1 : 0;
        const ny = horizontal ? 0 : Math.sign(dy) || 1;
        const invA = 1 / a.mass;
        const invB = 1 / b.mass;
        const invSum = invA + invB;
        const correction = Math.min(overlapX, overlapY) / invSum;
        a.x -= nx * correction * invA; a.y -= ny * correction * invA;
        b.x += nx * correction * invB; b.y += ny * correction * invB;
        const normalSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (normalSpeed < 0) {
          const impulse = -(1 + m.restitution) * normalSpeed / invSum;
          a.vx -= impulse * invA * nx;
          a.vy -= impulse * invA * ny;
          b.vx += impulse * invB * nx;
          b.vy += impulse * invB * ny;
        }
      }
    }

    // Pulley (Atwood & Pendulum) rope constraints
    for (const p of (m.pulleys || [])) {
      const a = m.blocks.find((blk) => blk.id === p.blockAId);
      const b = p.blockBId ? m.blocks.find((blk) => blk.id === p.blockBId) : null;
      if (a && b) {
        const r = p.radius || 18;
        a.x = p.x - r;
        b.x = p.x + r;
        a.vx = 0;
        b.vx = 0;
        const invA = 1 / a.mass;
        const invB = 1 / b.mass;
        const invSum = invA + invB;
        const err = (a.y - p.y) + (b.y - p.y) - (p.ropeLen || 220);
        const corr = err / invSum;
        a.y = Math.max(p.y + 14, a.y - corr * invA);
        b.y = Math.max(p.y + 14, b.y - corr * invB);
        const vErr = a.vy + b.vy;
        const vLambda = -vErr / invSum;
        a.vy += vLambda * invA;
        b.vy += vLambda * invB;
      } else if (a) {
        const dx = a.x - p.x;
        const dy = a.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const len = p.ropeLen || 160;
        if (dist > len) {
          const nx = dx / dist;
          const ny = dy / dist;
          a.x = p.x + nx * len;
          a.y = p.y + ny * len;
          const vn = a.vx * nx + a.vy * ny;
          if (vn > 0) {
            a.vx -= vn * nx;
            a.vy -= vn * ny;
          }
        }
      }
    }
  }

  // Report net acceleration over the elapsed step, including contact impulses.
  m.blocks.forEach((b, index) => {
    const previous = initialVelocities[index];
    b.ax = (b.vx - previous.vx) / dt;
    b.ay = (b.vy - previous.vy) / dt;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 65) b.trail.shift();
  });
  m.forces.forEach((f) => {
    if (f.attachedBlockId) {
      const b = m.blocks.find((x) => x.id === f.attachedBlockId);
      if (b) { f.x = b.x; f.y = b.y; }
    }
  });
}

function renderMechanicsCanvas(ctx, w, h, m, pal) {
  drawApparatusBench(ctx, w, h, pal, 'mechanics');
  const isDark = !pal.light;

  // Pulleys & Pendulums
  for (const p of (m.pulleys || [])) {
    const a = m.blocks.find((b) => b.id === p.blockAId);
    const b = p.blockBId ? m.blocks.find((blk) => blk.id === p.blockBId) : null;
    drawPulleySystem(ctx, p, a, b, p.id === m.selectedId, pal);
  }

  // Ramps
  m.ramps.forEach((r) => {
    const isSel = r.id === m.selectedId;
    const rampH = r.width * Math.tan(degToRad(r.angle));
    drawMechanicalRamp(ctx, r.x, r.y, r.width, rampH, isSel, pal);
    const badgeX = clamp(r.x + Math.min(r.width * 0.54, r.width - 54), 78, w - 78);
    const badgeY = clamp(rampH > 46 ? r.y - 18 : r.y + 18, 22, h - 18);
    drawPillBadge(ctx, `θ = ${r.angle}° · μ = ${r.mu.toFixed(2)}`, badgeX, badgeY, {
      dark: isDark,
      mono: true,
      size: 10.5,
      selected: isSel,
    });
  });

  // Springs
  m.springs.forEach((sp) => {
    const isSel = sp.id === m.selectedId;
    const att = m.blocks.find((b) => b.id === sp.attachedBlockId);
    const ex = att ? att.x : sp.x - sp.restLen;
    const ey = att ? att.y : sp.y;
    drawSpring(ctx, sp.x, sp.y, ex, ey, isSel, pal);
    drawPillBadge(ctx, `k = ${sp.k} N/m`, clamp((sp.x + ex) * 0.5, 58, w - 58), clamp((sp.y + ey) * 0.5 - 24, 20, h - 20), {
      dark: isDark,
      mono: true,
      size: 10.5,
      color: isDark ? '#fbbf24' : '#b45309',
      selected: isSel,
    });
  });

  // Trails & Blocks
  m.blocks.forEach((b) => {
    const count = b.trail.length;
    if (count > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < count; i++) {
        const t = i / count;
        ctx.strokeStyle = withAlpha(b.color, 0.08 + t * 0.48);
        ctx.lineWidth = 1.1 + t * 2.4;
        ctx.beginPath();
        ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y);
        ctx.lineTo(b.trail[i].x, b.trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const blockAngle = getMechanicsBlockAngle(b, m.ramps, h - 42);
    drawMechanicalBlock(ctx, b.x, b.y, b.size, b.color, b.id === m.selectedId, pal, blockAngle);
    ctx.save();
    ctx.translate(b.x, b.y);
    if (blockAngle) ctx.rotate(blockAngle);
    ctx.font = `700 11.5px ${pal.fontMono || '"JetBrains Mono", monospace'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeText(`${b.mass.toFixed(1)} kg`, 0, 0);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${b.mass.toFixed(1)} kg`, 0, 0);
    ctx.restore();

    // Live velocity arrow
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 0.25) {
      const vxEnd = b.x + clamp(b.vx * 14, -140, 140);
      const vyEnd = b.y + clamp(b.vy * 14, -140, 140);
      const vColor = isDark ? '#38bdf8' : '#0284c7';
      drawVectorArrow(ctx, b.x, b.y, vxEnd, vyEnd, vColor, { dark: isDark, width: 2.5, headLen: 9, halo: true });
      drawPillBadge(ctx, `v = ${speed.toFixed(1)} m/s`, clamp(vxEnd, 56, w - 56), clamp(vyEnd - 15, 20, h - 20), {
        dark: isDark,
        mono: true,
        size: 10,
        color: vColor,
      });
    }
  });

  // Force vectors
  m.forces.forEach((f) => {
    const isSel = f.id === m.selectedId;
    const rad = degToRad(f.angle);
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const len = clamp(f.mag * 1.4, 24, 130);
    const tx = f.x + ux * len;
    const ty = f.y + uy * len;
    const color = isSel ? (isDark ? '#fde047' : '#d97706') : (isDark ? '#fb7185' : '#e11d48');
    drawVectorArrow(ctx, f.x, f.y, tx, ty, color, {
      dark: isDark,
      width: isSel ? 3.5 : 2.9,
      headLen: 11,
      halo: true,
      tailDot: true,
    });
    if (isSel) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const lx = clamp(tx + ux * 28, 48, w - 48);
    const ly = clamp(ty + uy * 16 + (Math.abs(uy) < 0.45 ? -15 : 0), 20, h - 20);
    drawPillBadge(ctx, `F = ${f.mag} N`, lx, ly, {
      dark: isDark,
      mono: true,
      size: 10.5,
      color,
      selected: isSel,
    });
  });
}

/* ============================================================================
 * BENCH 4: DALGA & GİRİŞİM HAVUZU (RIPPLE TANK + SLITS + OSCILLOSCOPE)
 * ========================================================================== */

function createWavesState() {
  return {
    nextId: 1,
    running: true,
    t: 0,
    waveSpeed: 78,
    selectedId: null,
    sources: [],  // { id, x, y, freq, amp, phaseDeg, vx?, vy? }
    barriers: [], // { id, x, y, len, angle, slits, slitGap, slitWidth }
    zones: [],    // { id, x, y, w, h, n }
    probe: { x: 0, y: 0, history: [], lastVal: 0, intensity: 0 },
    offCanvas: null,
    offCtx: null,
  };
}

function populateDefaultWaves(wv, w, h) {
  wv.nextId = 1;
  wv.running = true;
  wv.t = 0;
  wv.sources = [
    { id: wv.nextId++, x: w * 0.28, y: h * 0.36, freq: 2.2, amp: 1.0, phaseDeg: 0 },
    { id: wv.nextId++, x: w * 0.28, y: h * 0.64, freq: 2.2, amp: 1.0, phaseDeg: 0 },
  ];
  wv.barriers = [
    { id: wv.nextId++, x: w * 0.54, y: h * 0.5, len: Math.min(240, h * 0.62), angle: 90, slits: 2, slitGap: 68, slitWidth: 24 },
  ];
  wv.probe = { x: w * 0.76, y: h * 0.5, history: [], lastVal: 0, intensity: 0 };
  wv.selectedId = wv.sources[0].id;
}

function getBarrierSegments(bar) {
  const rad = degToRad(bar.angle);
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const half = bar.len * 0.5;
  const segs = [];
  if (bar.slits === 0) {
    segs.push([-half, half]);
  } else if (bar.slits === 1) {
    const sw = Math.min(bar.slitWidth * 0.5, half * 0.78);
    segs.push([-half, -sw], [sw, half]);
  } else {
    const g = Math.min(bar.slitGap * 0.5, half * 0.68);
    const sw = Math.min(bar.slitWidth * 0.5, g * 0.76, (half - g)*0.86);
    segs.push([-half, -g - sw], [-g + sw, g - sw], [g + sw, half]);
  }
  return segs.map(([s1, s2]) => ({
    ax: bar.x + dx * s1,
    ay: bar.y + dy * s1,
    bx: bar.x + dx * s2,
    by: bar.y + dy * s2,
  }));
}

function segsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) => (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy)
    && ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy);
}

function prepareWaveBarriers(barriers, shortestWavelength = 20) {
  return barriers.map(bar => {
    const segments=getBarrierSegments(bar);
    const apertures=[];
    for(let i=1;i<segments.length;i++) {
      const a=segments[i-1], b=segments[i];
      const width=Math.hypot(b.ax-a.bx,b.ay-a.by);
      const sampleCount = clamp(Math.ceil(3 * width / shortestWavelength), 3, 16);
      for (let n = 0; n < sampleCount; n++) {
        const part = (n + 0.5) / sampleCount;
        apertures.push({
          x: a.bx + part * (b.ax - a.bx),
          y: a.by + part * (b.ay - a.by),
          weight: width / (24 * sampleCount),
        });
      }
    }
    return {segments,apertures,ax:segments[0].ax,ay:segments[0].ay,bx:segments.at(-1).bx,by:segments.at(-1).by};
  });
}

function evalWaveField(wv,x,y,barriers) {
  let field=0;
  const zone=(wv.zones||[]).find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h);
  const nZone=zone?(zone.n||1.45):1;
  for(const source of wv.sources) {
    const angularFrequency=2*Math.PI*source.freq;
    const phase=degToRad(source.phaseDeg)-angularFrequency*wv.t;
    const kBase=angularFrequency/wv.waveSpeed;
    const amplitude=(distance)=>1/Math.sqrt(1+distance/42);
    let barrier;
    let nearest = 1;
    for (const candidate of barriers) {
      const hit = intersectRaySegment(source.x, source.y, x - source.x, y - source.y,
        candidate.ax, candidate.ay, candidate.bx, candidate.by);
      if (hit && hit.t < nearest) {
        barrier = candidate;
        nearest = hit.t;
      }
    }
    if(!barrier) {
      const dx=x-source.x, dy=y-source.y;
      const r=source.plane ? Math.abs(dx) : Math.hypot(dx,dy);
      let doppler=1;
      if ((source.vx||source.vy) && r>1e-3) {
        const vr=((source.vx||0)*dx+(source.vy||0)*dy)/r;
        doppler=1/clamp(1-vr/Math.max(20,wv.waveSpeed),0.35,2.5);
      }
      field+=source.amp*(source.plane ? 0.85 : amplitude(r))*Math.sin(kBase*nZone*doppler*r+phase);
      continue;
    }
    // Each aperture contributes secondary wavelets. This is a qualitative 2D model.
    for(const slit of barrier.apertures) {
      const isBlocked=barriers.some(b=>b!==barrier && b.segments.some(seg=>
        segsIntersect(source.x,source.y,slit.x,slit.y,seg.ax,seg.ay,seg.bx,seg.by) ||
        segsIntersect(slit.x,slit.y,x,y,seg.ax,seg.ay,seg.bx,seg.by)));
      if(isBlocked) continue;
      const a=Math.hypot(slit.x-source.x,slit.y-source.y), b=Math.hypot(x-slit.x,y-slit.y);
      field+=source.amp*slit.weight*amplitude(a)*amplitude(b)*Math.sin(kBase*(a+nZone*b)+phase);
    }
  }
  return field;
}

function updateWaveProbe(wv, barriers, geometryKey) {
  const probeKey = `${geometryKey}:${wv.probe.x},${wv.probe.y}`;
  if (wv.probe.sampleKey !== probeKey) {
    wv.probe.sampleKey = probeKey;
    wv.probe.history = [];
  }

  const pVal = evalWaveField(wv, wv.probe.x, wv.probe.y, barriers);
  wv.probe.lastVal = pVal;
  if (wv.running && wv.probe.history.at(-1)?.t !== wv.t) {
    wv.probe.history.push({t:wv.t,y:pVal});
    while (wv.probe.history.length > 600 || (wv.probe.history[0]?.t ?? wv.t) < wv.t - 3) {
      wv.probe.history.shift();
    }
  }
  wv.probe.intensity = wv.probe.history.reduce((peak, point) => Math.max(peak, Math.abs(point.y)), 0);

}

const waveRenderCache = new WeakMap();

function waveSurface(wv, w, h) {
  const width = 93, height = 55;
  const geometryKey = JSON.stringify([wv.waveSpeed, wv.sources, wv.barriers, wv.zones]);
  const key = `${wv.t}:${geometryKey}`;
  const cached = waveRenderCache.get(wv);
  if (cached?.key === key && cached.x === wv.probe.x && cached.y === wv.probe.y) return cached.field;
  const maxFrequency = Math.max(.1, ...wv.sources.map(source => source.freq));
  const barriers = prepareWaveBarriers(wv.barriers, wv.waveSpeed / maxFrequency);
  const values = cached?.key === key ? cached.field.values : new Float32Array(width*height);
  if (cached?.key !== key) for (let z=0; z<height; z++) for (let x=0; x<width; x++) {
    values[z*width+x] = evalWaveField(wv, x*w/(width-1), z*h/(height-1), barriers);
  }
  updateWaveProbe(wv, barriers, geometryKey);
  const field = {width, height, values};
  waveRenderCache.set(wv,{key,field,x:wv.probe.x,y:wv.probe.y});
  return field;
}

function renderWavesCanvas(ctx, w, h, wv, pal, dt) {
  if (wv.running) {
    wv.t += dt;
    if (dt > 0) {
      for (const s of wv.sources) {
        if (!s.vx && !s.vy) continue;
        s.x += (s.vx || 0) * dt;
        s.y += (s.vy || 0) * dt;
        if (s.x < 34) { s.x = 34; s.vx = Math.abs(s.vx || 0); }
        if (s.x > w - 34) { s.x = w - 34; s.vx = -Math.abs(s.vx || 0); }
        if (s.y < 34) { s.y = 34; s.vy = Math.abs(s.vy || 0); }
        if (s.y > h - 34) { s.y = h - 34; s.vy = -Math.abs(s.vy || 0); }
      }
    }
  }

  const gw = 200;
  const gh = Math.max(112, Math.round((gw * h) / Math.max(1, w)));
  if (!wv.offCanvas || wv.offCanvas.width !== gw || wv.offCanvas.height !== gh) {
    wv.offCanvas = document.createElement('canvas');
    wv.offCanvas.width = gw;
    wv.offCanvas.height = gh;
    wv.offCtx = wv.offCanvas.getContext('2d');
  }

  const maxFrequency = Math.max(0.1, ...wv.sources.map(source => source.freq));
  const barriers = prepareWaveBarriers(wv.barriers, wv.waveSpeed / maxFrequency);
  const geometryKey = JSON.stringify([wv.waveSpeed, wv.sources, wv.barriers, wv.zones]);
  const fieldKey = `${wv.t}:${geometryKey}`;
  if (wv.imgKey !== fieldKey) {
    wv.imgKey = fieldKey;
    const img = wv.offCtx.createImageData(gw, gh);
    const data = img.data;
    const sx = w / gw;
    const sy = h / gh;
    const elevations = new Float32Array(gw * gh);
    for (let row = 0; row < gh; row++) {
      for (let col = 0; col < gw; col++) {
        elevations[row * gw + col] = clamp(evalWaveField(wv, (col + 0.5) * sx, (row + 0.5) * sy, barriers), -1.6, 1.6);
      }
    }

    // Combine the modeled height with specular caustic reflection from the local water slope.
    for (let row = 0; row < gh; row++) {
      const ny = row / gh;
      for (let col = 0; col < gw; col++) {
        const nx = col / gw;
        const index = row * gw + col;
        const height = elevations[index] / 1.6;
        const dx = elevations[index + (col < gw - 1 ? 1 : 0)] - elevations[index - (col > 0 ? 1 : 0)];
        const dy = elevations[index + (row < gh - 1 ? gw : 0)] - elevations[index - (row > 0 ? gw : 0)];
        const reflected = Math.max(0, -dx * 0.56 - dy * 0.78);
        const caustic = Math.pow(reflected, 2.2) * 0.58;
        const shoulder = 0.13 + 0.085 * (1 - ny) + 0.03 * (1 - nx);
        const light = clamp(shoulder + 0.25 * height + reflected * 0.68 + caustic, 0, 0.98);
        const spec = Math.max(0, light - 0.68) * 1.4;
        const pixel = index * 4;
        data[pixel] = Math.min(255, 7 + 128 * light + 92 * spec);
        data[pixel + 1] = Math.min(255, 28 + 186 * light + 52 * spec);
        data[pixel + 2] = Math.min(255, 50 + 184 * light + 36 * spec);
        data[pixel + 3] = 255;
      }
    }
    wv.offCtx.putImageData(img, 0, 0);
  }

  drawApparatusBench(ctx, w, h, pal, 'waves');
  ctx.save();
  ctx.beginPath();
  ctx.rect(25, 24, w - 50, h - 48);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(wv.offCanvas, 0, 0, w, h);
  for (const z of (wv.zones || [])) {
    drawWaveShallowZone(ctx, z, z.id === wv.selectedId);
  }
  const reflection = ctx.createLinearGradient(0, 24, 0, 128);
  reflection.addColorStop(0, 'rgba(186, 230, 253, 0.20)');
  reflection.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = reflection;
  ctx.fillRect(25, 24, w - 50, 104);
  ctx.restore();

  drawTankFrame(ctx, 21, 20, w - 21, h - 20, true, pal);

  // Draw barriers
  wv.barriers.forEach((bar) => {
    const isSel = bar.id === wv.selectedId;
    const segs = getBarrierSegments(bar);
    ctx.save();
    ctx.lineCap = 'round';
    segs.forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(s.ax, s.ay);
      ctx.lineTo(s.bx, s.by);
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.62)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = isSel ? '#fbbf24' : '#64748b';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = isSel ? '#fef3c7' : 'rgba(226, 232, 240, 0.68)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      for (const [ex, ey] of [[s.ax, s.ay], [s.bx, s.by]]) {
        ctx.fillStyle = isSel ? '#fde68a' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  });

  wv.sources.forEach((source, index) => {
    if (source.plane) {
      const sel = source.id === wv.selectedId;
      ctx.save();
      ctx.strokeStyle = sel ? '#f59e0b' : '#38bdf8';
      ctx.lineWidth = sel ? 6 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(source.x, 32);
      ctx.lineTo(source.x, h - 32);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(source.x - 1, 36);
      ctx.lineTo(source.x - 1, h - 36);
      ctx.stroke();
      ctx.restore();
    }
    drawWaveActuator(ctx, source.x, source.y, source.id === wv.selectedId, source.plane ? `D${index + 1}` : `S${index + 1}`, wv.t * source.freq);
  });

  // Update & draw probe
  updateWaveProbe(wv, barriers, geometryKey);
  const lastVal = Number.isFinite(wv.probe.lastVal) ? wv.probe.lastVal : 0;
  drawProbeTip(ctx, wv.probe.x, wv.probe.y, '#fbbf24');
  drawPillBadge(
    ctx,
    `Prob · ${lastVal >= 0 ? '+' : ''}${lastVal.toFixed(2)}`,
    clamp(wv.probe.x + (wv.probe.x > w - 128 ? -64 : 64), 86, w - 86),
    clamp(wv.probe.y - 18, 42, h - 42),
    { dark: true, mono: true, size: 10.5, color: '#fcd34d' }
  );
}

/* ============================================================================
 * BENCH 5: MANYETİZMA & ELEKTRİK ALAN (CHARGES, MAGNETS, WIRES, COMPASS)
 * ========================================================================== */

function createFieldsState() {
  return {
    nextId: 1,
    selectedId: null,
    showMagnetic: false,
    items: [], // { id, type: 'charge_pos'|'charge_neg'|'magnet'|'wire', x, y, q, angle, moment, current }
    probe: { x: 0, y: 0, ex: 0, ey: 0, bx: 0, by: 0, emag: 0, bmag: 0, angleDeg: 0 },
  };
}

function populateDefaultFields(fd, w, h) {
  fd.nextId = 1;
  const cy = h * 0.5;
  fd.items = [
    { id: fd.nextId++, type: 'charge_pos', x: w * 0.28, y: cy, q: 5, angle: 0, moment: 0, current: 0 },
    { id: fd.nextId++, type: 'charge_neg', x: w * 0.56, y: cy, q: -5, angle: 0, moment: 0, current: 0 },
    { id: fd.nextId++, type: 'magnet', x: w * 0.78, y: cy - 70, q: 0, angle: 25, moment: 6, current: 0 },
  ];
  fd.probe = { x: w * 0.42, y: cy - 85, ex: 0, ey: 0, bx: 0, by: 0, emag: 0, bmag: 0, angleDeg: 0 };
  fd.selectedId = fd.items[0].id;
}

function sampleFieldsAt(fd, x, y) {
  let ex = 0, ey = 0, bx = 0, by = 0;
  let validE = true, validB = true;
  for (const item of fd.items) {
    const dx = (x - item.x) / PIXELS_PER_METER, dy = (y - item.y) / PIXELS_PER_METER;
    const r2 = dx * dx + dy * dy;
    const outsideMarker = r2 >= 0.15 ** 2;
    if (!outsideMarker && item.type.startsWith('charge')) {
      validE &&= !item.q;
      continue;
    }
    if (!outsideMarker && item.type === 'wire') {
      validB &&= !item.current;
      continue;
    }
    // The point-dipole model is intended outside the drawn bar magnet.
    if (item.type === 'magnet' && r2 < (42 / PIXELS_PER_METER) ** 2) {
      validB &&= !item.moment;
      continue;
    }
    if (item.type === 'plate') {
      const ang = degToRad(item.angle || 0);
      const tx = -Math.sin(ang), ty = Math.cos(ang);
      const qSub = (item.q ?? 5) / 5;
      for (const off of [-44, -22, 0, 22, 44]) {
        const px = (x - (item.x + tx * off)) / PIXELS_PER_METER;
        const py = (y - (item.y + ty * off)) / PIXELS_PER_METER;
        const pr2 = px * px + py * py;
        if (pr2 < 0.14 ** 2) { validE &&= !qSub; continue; }
        const pr = Math.sqrt(pr2);
        const k = 8.9875517923 * qSub / (pr2 * pr);
        ex += k * px; ey += k * py;
      }
      continue;
    }
    if (item.type === 'coil') {
      if (r2 < (38 / PIXELS_PER_METER) ** 2) { validB &&= !item.current; continue; }
      const angle = degToRad(item.angle || 0);
      const mom = (item.current ?? 6) * 1.6;
      const mx = mom * Math.cos(angle), my = mom * Math.sin(angle);
      const proj = (mx * dx + my * dy) / r2;
      const scale = 1e-4 / (r2 * Math.sqrt(r2));
      bx += scale * (3 * proj * dx - mx); by += scale * (3 * proj * dy - my);
      continue;
    }
    const r = Math.sqrt(r2);
    if (item.type.startsWith('charge')) {
      const k=8.9875517923 * item.q / (r2*r); // µC → kN/C
      ex+=k*dx; ey+=k*dy;
    } else if(item.type==='magnet') {
      const angle=degToRad(item.angle);
      const mx=item.moment*Math.cos(angle), my=item.moment*Math.sin(angle);
      const proj=(mx*dx+my*dy)/r2;
      const scale=1e-4/(r2*r); // µ0/(4π) → mT
      bx+=scale*(3*proj*dx-mx); by+=scale*(3*proj*dy-my);
    } else if(item.type==='wire') {
      const scale=2e-4*item.current/r2;
      bx+=scale*dy; by-=scale*dx; // +I out of the page, screen y increases downwards
    }
  }
  return { ex, ey, bx, by, emag: Math.hypot(ex, ey), bmag: Math.hypot(bx, by), validE, validB };
}

function fieldChannels(state) {
  return {
    electric:state.items.some(item=>item.type.startsWith('charge') || item.type==='plate'),
    magnetic:state.items.some(item=>item.type==='magnet'||item.type==='wire'||item.type==='coil')
  };
}

function updateFieldProbe(fd, useB) {
  const pf = sampleFieldsAt(fd, fd.probe.x, fd.probe.y);
  Object.assign(fd.probe, pf);
  const visible = useB ? pf.validB && pf.bmag > 1e-12 : pf.validE && pf.emag > 1e-12;
  const ang = useB ? Math.atan2(pf.by, pf.bx) : Math.atan2(pf.ey, pf.ex);
  fd.probe.angleDeg = visible ? normalizeDeg(-radToDeg(ang)) : null;

  return { visible, ang };
}

const fieldLinesCache = new WeakMap();

function getFieldStreamlines(fd, w, h, useB) {
  const key = `${useB ? 'B' : 'E'}:${w}x${h}:${JSON.stringify(fd.items)}`;
  const cached = fieldLinesCache.get(fd);
  if (cached?.key === key) return cached.lines;
  const lines = [];
  const dirAt = (x, y) => {
    const f = sampleFieldsAt(fd, x, y);
    if (!(useB ? f.validB : f.validE)) return null;
    const fx = useB ? f.bx : f.ex;
    const fy = useB ? f.by : f.ey;
    const mag = Math.hypot(fx, fy);
    if (mag < 1e-6) return null;
    return [fx / mag, fy / mag];
  };
  const trace = (sx, sy, sign) => {
    const pts = [[sx, sy]];
    let x = sx;
    let y = sy;
    const ds = 9;
    for (let i = 0; i < 68; i++) {
      const k1 = dirAt(x, y);
      if (!k1) break;
      const mx = x + k1[0] * sign * ds * 0.5;
      const my = y + k1[1] * sign * ds * 0.5;
      const k2 = dirAt(mx, my);
      if (!k2) break;
      x += k2[0] * sign * ds;
      y += k2[1] * sign * ds;
      if (x < 10 || x > w - 10 || y < 10 || y > h - 10) {
        pts.push([clamp(x, 10, w - 10), clamp(y, 10, h - 10)]);
        break;
      }
      pts.push([x, y]);
      if (i > 8 && Math.hypot(x - sx, y - sy) < ds * 0.9) {
        pts.push([sx, sy]);
        break;
      }
      let hitCore = false;
      for (const it of fd.items) {
        if ((it.type === 'charge_pos' || it.type === 'charge_neg') && !useB && Math.hypot(x - it.x, y - it.y) < 16) {
          hitCore = true;
          break;
        }
        if (it.type === 'magnet' && useB) {
          const rad = degToRad(it.angle || 0);
          const px = Math.cos(rad) * 34;
          const py = Math.sin(rad) * 34;
          if (Math.hypot(x - (it.x - px), y - (it.y - py)) < 12 || Math.hypot(x - (it.x + px), y - (it.y + py)) < 12) {
            hitCore = true;
            break;
          }
        }
      }
      if (hitCore) break;
    }
    if (pts.length > 3) lines.push(pts);
  };
  if (!useB) {
    const pos = fd.items.filter(it => it.type === 'charge_pos' || (it.type === 'plate' && (it.q ?? 5) > 0));
    const seeds = pos.length ? pos : fd.items.filter(it => it.type === 'charge_neg' || (it.type === 'plate' && (it.q ?? 5) < 0));
    for (const it of seeds) {
      if (it.type === 'plate') {
        const ang = degToRad(it.angle || 0);
        const nx = Math.cos(ang), ny = Math.sin(ang);
        const tx = -ny, ty = nx;
        const sign = (it.q ?? 5) >= 0 ? 1 : -1;
        for (const off of [-42, -21, 0, 21, 42]) {
          trace(it.x + tx * off + nx * 12, it.y + ty * off + ny * 12, sign);
          trace(it.x + tx * off - nx * 12, it.y + ty * off - ny * 12, sign);
        }
        continue;
      }
      const n = 10;
      const sign = it.type === 'charge_pos' ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.15;
        trace(it.x + Math.cos(a) * 19, it.y + Math.sin(a) * 19, sign);
      }
    }
  } else {
    for (const it of fd.items) {
      if (it.type === 'magnet' || it.type === 'coil') {
        const rad = degToRad(it.angle || 0) + (it.type === 'coil' && (it.current ?? 6) < 0 ? Math.PI : 0);
        const nx = it.x + Math.cos(rad) * 38;
        const ny = it.y + Math.sin(rad) * 38;
        for (let i = -4; i <= 4; i++) {
          const a = rad + i * 0.31;
          trace(nx + Math.cos(a) * 11, ny + Math.sin(a) * 11, 1);
        }
      } else if (it.type === 'wire') {
        for (const r of [42, 76, 114, 156]) {
          trace(it.x + r, it.y, 1);
        }
      }
    }
  }
  fieldLinesCache.set(fd, { key, lines });
  return lines;
}

function renderFieldsCanvas(ctx, w, h, fd, pal) {
  drawApparatusBench(ctx, w, h, pal, 'fields');
  const isDark = !pal.light;
  const channels = fieldChannels(fd);
  const useB = channels.magnetic && (!channels.electric || fd.showMagnetic);

  // Cached RK2 field streamlines
  const lines = getFieldStreamlines(fd, w, h, useB);
  if (lines.length) {
    ctx.save();
    ctx.strokeStyle = useB
      ? (isDark ? 'rgba(56, 189, 248, 0.26)' : 'rgba(2, 132, 199, 0.28)')
      : (isDark ? 'rgba(52, 211, 153, 0.26)' : 'rgba(5, 150, 105, 0.28)');
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pts of lines) {
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Vector field grid
  const step = 38;
  for (let y = 36; y < h - 26; y += step) {
    for (let x = 36; x < w - 26; x += step) {
      const f = sampleFieldsAt(fd, x, y);
      if (!(useB ? f.validB : f.validE)) continue;
      const fx = useB ? f.bx : f.ex;
      const fy = useB ? f.by : f.ey;
      const mag = Math.hypot(fx, fy);
      const mappedMag = useB ? mag * 1000 : mag;
      if (mappedMag < 0.002) continue;
      const ux = fx / mag;
      const uy = fy / mag;
      const strength = clamp(Math.log1p(mappedMag) / (useB ? 1.7 : 3.4), 0.16, 1);
      const len = 10 + strength * 14;
      const alpha = isDark ? 0.28 + strength * 0.66 : 0.34 + strength * 0.60;
      const color = useB
        ? (isDark ? `rgba(56, 189, 248, ${alpha})` : `rgba(2, 132, 199, ${alpha})`)
        : (isDark ? `rgba(52, 211, 153, ${alpha})` : `rgba(4, 120, 87, ${alpha})`);
      drawArrow(ctx, x - ux * len * 0.5, y - uy * len * 0.5, x + ux * len * 0.5, y + uy * len * 0.5, color, 1.75, 6.2);
    }
  }

  fd.items.forEach(item => drawFieldApparatus(ctx, item, item.id === fd.selectedId, pal));

  // Sample & draw compass/test probe
  const { visible, ang } = updateFieldProbe(fd, useB);

  ctx.save();
  ctx.translate(fd.probe.x, fd.probe.y);
  drawFieldCompassFace(ctx);

  if (visible) {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(16.5, 0); ctx.lineTo(0, -4.8); ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(16.5, 0); ctx.lineTo(0, 4.8); ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-16.5, 0); ctx.lineTo(0, -4.8); ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(-16.5, 0); ctx.lineTo(0, 4.8); ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const cap = ctx.createRadialGradient(-1, -1, 0.4, 0, 0, 3.6);
  cap.addColorStop(0, '#fef08a');
  cap.addColorStop(0.65, '#d97706');
  cap.addColorStop(1, '#78350f');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 17, Math.PI * 1.12, Math.PI * 1.56);
  ctx.stroke();
  ctx.restore();

  const valid = useB ? fd.probe.validB : fd.probe.validE;
  const label = valid
    ? (useB
      ? `B = ${(fd.probe.bmag * 1000).toFixed(2)} µT · ${(fd.probe.angleDeg ?? 0).toFixed(0)}°`
      : `E = ${fd.probe.emag.toFixed(2)} kN/C · ${(fd.probe.angleDeg ?? 0).toFixed(0)}°`)
    : (useB ? 'B = —' : 'E = —');
  drawPillBadge(ctx, label, clamp(fd.probe.x, 82, w - 82), clamp(fd.probe.y + 36, 26, h - 18), {
    dark: isDark,
    mono: true,
    size: 10,
    color: useB ? (isDark ? '#38bdf8' : '#0284c7') : (isDark ? '#34d399' : '#047857'),
  });
}

/* ============================================================================
 * BENCH 6: HYDROSTATICS AND BUOYANCY
 * ========================================================================== */

const FLUID_PX_PER_M = 480;
const TANK_AREA = 0.075;

export function hydrostaticPressure(density, depth) {
  return density * G_ACCEL * depth / 1000;
}

export function buoyantForce(density, volume) {
  return density * G_ACCEL * volume;
}

function fluidTankGeometry(fl,w,h) {
  const tankLeft = Math.max(46, w * 0.12);
  const tankRight = w - tankLeft;
  const tankBottom = h - 44;
  const tankTop = h * 0.14;
  const fluid = FLUID_TYPES[fl.fluidKey];
  const volume = fl.fluidMass / fluid.rho;
  const containedFraction = (b, surfaceY) => {
    const half = b.size / 2;
    const across = clamp((Math.min(tankRight,b.x+half)-Math.max(tankLeft,b.x-half))/b.size,0,1);
    return across * clamp((Math.min(tankBottom,b.y+half)-Math.max(surfaceY,b.y-half))/b.size,0,1);
  };
  // A·height − submerged solids = the fixed volume of liquid in the vessel.
  let low = tankTop;
  let high = tankBottom;
  for (let i=0;i<20;i++) {
    const middle = (low+high)/2;
    let available = TANK_AREA*(tankBottom-middle)/FLUID_PX_PER_M;
    for (const block of fl.blocks) available -= containedFraction(block,middle)*block.mass/MATERIAL_PRESETS[block.matKey].rho;
    if (available>=volume) low=middle;
    else high=middle;
  }
  const waterY=(low+high)/2;
  return {tankLeft,tankRight,tankBottom,tankTop,waterY,containedFraction};
}

function pressureReading(fl,geom) {
  const maxDepth=(geom.tankBottom-geom.waterY)/FLUID_PX_PER_M;
  const depth=fl.probeDepth*maxDepth;
  const density=FLUID_TYPES[fl.fluidKey].rho;
  return {depth,maxDepth,density,value:hydrostaticPressure(density,depth)};
}

export function createFluidsState() {
  return {
    nextId: 1,
    t: 0,
    fluidKey: 'water',
    fluidMass: 14.0, // kg of fluid in tank
    probeDepth: 0.5,
    thermal: false,
    startPositions: new Map(),
    startTemperature: null,
    fluidTemp: 20.0, // °C
    selectedId: null,
    blocks: [], // { id, matKey, x, y, vy, mass, temp, size, fSub, fk, weight }
    tempHistory: [], // { fluid, block }
    tEq: 20.0,
  };
}

function populateDefaultFluids(fl, w, h) {
  fl.nextId = 1;
  fl.t = 0;
  fl.fluidKey = 'water';
  fl.fluidTemp = 20.0;
  fl.tempHistory = [];
  const tankBottom = h-44;
  const waterY = tankBottom-FLUID_PX_PER_M*fl.fluidMass/(TANK_AREA*FLUID_TYPES.water.rho);
  fl.blocks = [
    { id: fl.nextId++, matKey: 'wood', x: w * 0.36, y: waterY - 12, vy: 0, mass: 1.2, temp: 22, size: 54, fSub: 0, fk: 0, weight: 0 },
    { id: fl.nextId++, matKey: 'iron', x: w * 0.64, y: waterY + 25, vy: 0, mass: 2.2, temp: 90, size: 50, fSub: 0, fk: 0, weight: 0 },
  ];
  fl.selectedId = fl.blocks[1].id;
}

export function stepFluids(fl, w, h, dt, draggedBlockId) {
  const fluid = FLUID_TYPES[fl.fluidKey];
  const hdt = Math.min(dt, 0.025);
  fl.t += hdt;
  for (const b of fl.blocks) b.size = FLUID_PX_PER_M*Math.cbrt(b.mass/MATERIAL_PRESETS[b.matKey].rho);
  const geom = fluidTankGeometry(fl,w,h);
  const {tankLeft,tankRight,tankBottom,waterY,containedFraction}=geom;
  let liquidCapacity=fl.fluidMass*fluid.c;
  const exchanging=[];
  for (const b of fl.blocks) {
    const mat=MATERIAL_PRESETS[b.matKey];
    const half=b.size/2;
    b.fSub=containedFraction(b,waterY);
    b.weight=b.mass*G_ACCEL;
    b.fk=buoyantForce(fluid.rho,b.fSub*b.mass/mat.rho);
    if (hdt>0 && b.id!==draggedBlockId) {
      const damping=b.fSub>0?2.6+4.5*b.fSub:0;
      b.vy+=(G_ACCEL-b.fk/b.mass-damping*b.vy)*hdt;
      b.y+=b.vy*FLUID_PX_PER_M*hdt;
      if (b.y+half>tankBottom) {
        b.y=tankBottom-half;
        b.vy=Math.min(0,b.vy);
      }
      b.x=clamp(b.x,tankLeft+half+4,tankRight-half-4);
    }
    if (fl.thermal && b.fSub>0.05) {
      if (b.matKey!=='ice') {
        const solidCapacity=b.mass*mat.c;
        exchanging.push({block:b,capacity:solidCapacity});
        const diff=b.temp-fl.fluidTemp;
        const invCapacity=1/solidCapacity+1/liquidCapacity;
        const q=-diff*Math.expm1(-450*b.fSub*invCapacity*hdt)/invCapacity;
        b.temp-=q/solidCapacity;
        fl.fluidTemp+=q/liquidCapacity;
      } else {
        const curT = Number.isFinite(b.temp) ? b.temp : (Number.isFinite(b.tempC) ? b.tempC : -5);
        const ICE_FUSION = 334000;
        const iceCap = Math.max(1e-3, b.mass * mat.c);
        if (curT < 0) {
          const diff = fl.fluidTemp - curT;
          const invCap = 1 / iceCap + 1 / liquidCapacity;
          let q = diff * (-Math.expm1(-450 * b.fSub * invCap * hdt)) / invCap;
          const maxSensible = (0 - curT) * iceCap;
          if (q > maxSensible) {
            q = maxSensible;
            b.temp = 0;
          } else {
            b.temp = curT + q / iceCap;
          }
          fl.fluidTemp -= q / liquidCapacity;
          if (Number.isFinite(b.tempC)) b.tempC = b.temp;
          exchanging.push({block:b,capacity:iceCap});
        } else if (fl.fluidTemp > 0 && b.mass > 0.02) {
          b.temp = 0;
          if (Number.isFinite(b.tempC)) b.tempC = 0;
          const maxMeltQ = Math.min(fl.fluidTemp * liquidCapacity, (b.mass - 0.02) * ICE_FUSION);
          const qMelt = clamp(450 * b.fSub * fl.fluidTemp * hdt, 0, Math.max(0, maxMeltQ));
          const dMass = qMelt / ICE_FUSION;
          b.mass = Math.max(0.02, b.mass - dMass);
          b.melted = (b.melted || 0) + dMass;
          if (fl.fluidKey === 'water') {
            const newLiquidMass = fl.fluidMass + dMass;
            fl.fluidTemp = Math.max(0, (fl.fluidMass * fluid.c * fl.fluidTemp - qMelt) / (newLiquidMass * fluid.c));
            fl.fluidMass = newLiquidMass;
            liquidCapacity = fl.fluidMass * fluid.c;
          } else {
            fl.fluidTemp -= qMelt / liquidCapacity;
          }
        }
      }
    }
  }
  const energy=exchanging.reduce((sum,item)=>sum+item.capacity*item.block.temp,liquidCapacity*fl.fluidTemp);
  const capacity=exchanging.reduce((sum,item)=>sum+item.capacity,liquidCapacity);
  fl.tEq=energy/capacity;
  if (fl.thermal && hdt && fl.t-(fl.tempHistory.at(-1)?.t??-1)>=0.07) {
    const block=fl.blocks.find(b=>b.id===fl.selectedId);
    fl.tempHistory.push({t:fl.t,fluid:fl.fluidTemp,block:block?.temp??fl.fluidTemp});
    if (fl.tempHistory.length>150) fl.tempHistory.shift();
  }
  return geom;
}

function renderFluidsCanvas(ctx, w, h, fl, pal, geom, time = 0) {
  const fluid = FLUID_TYPES[fl.fluidKey] || FLUID_TYPES.water;
  const { tankLeft, tankRight, tankBottom, tankTop, waterY } = geom;
  const isDark = !pal.light;

  drawApparatusBench(ctx, w, h, pal, 'fluids');

  // Faint borosilicate interior tint behind liquid
  ctx.save();
  const glassBg = ctx.createLinearGradient(tankLeft, tankTop, tankRight, tankBottom);
  glassBg.addColorStop(0, isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(224, 242, 254, 0.34)');
  glassBg.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.30)' : 'rgba(241, 245, 249, 0.16)');
  ctx.fillStyle = glassBg;
  ctx.fillRect(tankLeft + 2, tankTop, tankRight - tankLeft - 4, tankBottom - tankTop - 2);
  ctx.restore();

  drawTankLiquid(ctx, tankLeft, waterY, tankRight, tankBottom, fluid.colorTop, fluid.colorBot, fluid.line, {
    time,
    meniscusRy: 6,
  });

  // Blocks + F_k / G arrows
  fl.blocks.forEach((b) => {
    const mat = MATERIAL_PRESETS[b.matKey] || MATERIAL_PRESETS.iron;
    const isSel = b.id === fl.selectedId;
    const lightMat = b.matKey === 'ice' || b.matKey === 'gold';
    drawMaterialSample(ctx, b.x, b.y, b.size, b.matKey, isSel);
    ctx.save();
    ctx.font = `700 10.5px ${pal.fontMono || '"JetBrains Mono", monospace'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = lightMat ? 'rgba(255, 255, 255, 0.72)' : 'rgba(15, 23, 42, 0.72)';
    ctx.fillStyle = lightMat ? '#0f172a' : '#f8fafc';
    const nameY = b.y - (fl.thermal ? 7 : 0);
    const maxW = Math.max(14, b.size - 6);
    ctx.strokeText(mat.name, b.x, nameY, maxW);
    ctx.fillText(mat.name, b.x, nameY, maxW);
    if (fl.thermal) {
      ctx.strokeText(`${b.temp.toFixed(1)}°C`, b.x, b.y + 8, maxW);
      ctx.fillText(`${b.temp.toFixed(1)}°C`, b.x, b.y + 8, maxW);
    }
    ctx.restore();

    const forceScale = 80 / Math.max(40, b.weight, b.fk);
    const gLen = b.weight * forceScale;
    const fkLen = b.fk * forceScale;
    const gColor = isDark ? '#fb7185' : '#e11d48';
    const fkColor = isDark ? '#38bdf8' : '#0284c7';
    drawVectorArrow(ctx, b.x - 10, b.y, b.x - 10, b.y + gLen, gColor, {
      dark: isDark,
      width: 2.6,
      headLen: 9,
      halo: true,
    });
    drawPillBadge(ctx, `G = ${b.weight.toFixed(1)} N`, clamp(b.x - 10, tankLeft + 46, tankRight - 46), clamp(b.y + gLen + 14, tankTop + 14, h - 16), {
      dark: isDark,
      mono: true,
      size: 9.8,
      color: gColor,
      rich: true,
    });
    if (fkLen > 4) {
      drawVectorArrow(ctx, b.x + 10, b.y, b.x + 10, b.y - fkLen, fkColor, {
        dark: isDark,
        width: 2.6,
        headLen: 9,
        halo: true,
      });
      drawPillBadge(ctx, `F_k = ${b.fk.toFixed(1)} N`, clamp(b.x + 10, tankLeft + 48, tankRight - 48), clamp(b.y - fkLen - 14, 22, tankBottom - 16), {
        dark: isDark,
        mono: true,
        size: 9.8,
        color: fkColor,
        rich: true,
      });
    }
  });

  drawTankFrame(ctx, tankLeft, tankTop, tankRight, tankBottom, false, pal);

  const reading = pressureReading(fl, geom);
  const probeX = tankRight - 55;
  const probeY = waterY + reading.depth * FLUID_PX_PER_M;
  ctx.save();
  // Slender probe cable up over rim
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.72)' : 'rgba(51, 65, 85, 0.72)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(probeX, probeY - 6);
  ctx.lineTo(probeX, tankTop - 14);
  ctx.quadraticCurveTo(probeX, tankTop - 22, probeX + 12, tankTop - 22);
  ctx.stroke();
  // Depth guide between surface and sensor
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = isDark ? 'rgba(253, 224, 71, 0.72)' : 'rgba(180, 83, 9, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(probeX - 10, waterY);
  ctx.lineTo(probeX - 10, probeY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(probeX - 14, waterY);
  ctx.lineTo(probeX - 6, waterY);
  ctx.moveTo(probeX - 14, probeY);
  ctx.lineTo(probeX - 6, probeY);
  ctx.stroke();
  ctx.restore();
  drawProbeTip(ctx, probeX, probeY, '#fbbf24');

  const volumeL = (1000 * fl.fluidMass) / fluid.rho;
  drawPillBadge(ctx, `${fluid.name} · ${fluid.rho} kg/m³ · ${volumeL.toFixed(1)} L`, tankLeft + 4, tankTop - 16, {
    dark: isDark,
    mono: true,
    size: 10.5,
    align: 'left',
  });
  drawPillBadge(
    ctx,
    `h = ${reading.depth.toFixed(3)} m · ${reading.value.toFixed(2)} kPa`,
    clamp(probeX - 96, tankLeft + 92, tankRight - 92),
    clamp(probeY - 18, tankTop + 18, tankBottom - 18),
    { dark: isDark, mono: true, size: 10, color: isDark ? '#fcd34d' : '#b45309' }
  );
}

/* ============================================================================
 * MINI GRAPH RENDERERS (OSCILLOSCOPE & CALORIMETRY CURVE)
 * ========================================================================== */

function renderThermalCurve(canvas, fl, pal) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(200, Math.round(canvas.clientWidth || 250));
  const h = Math.max(90, Math.round(canvas.clientHeight || 115));
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = pal.light ? '#f1f5f9' : '#090b10';
  ctx.fillRect(0, 0, w, h);

  const hist = fl.tempHistory;
  if (hist.length < 2) return;
  let minT = -10, maxT = 100;
  hist.forEach((p) => {
    minT = Math.min(minT, p.fluid - 5, p.block - 5);
    maxT = Math.max(maxT, p.fluid + 5, p.block + 5);
  });
  const mapY = (t) => h - 8 - ((t - minT) / Math.max(1, maxT - minT)) * (h - 16);

  // Equilibrium dashed line
  const eqY = mapY(fl.tEq);
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(0, eqY);
  ctx.lineTo(w, eqY);
  ctx.stroke();
  ctx.restore();

  // Fluid curve (cyan)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  hist.forEach((p, i) => {
    const x = (p.t-hist[0].t)/(hist.at(-1).t-hist[0].t)*w;
    const y = mapY(p.fluid);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Selected block curve (amber)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  hist.forEach((p, i) => {
    const x = (p.t-hist[0].t)/(hist.at(-1).t-hist[0].t)*w;
    const y = mapY(p.block);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

/* ============================================================================
 * MAIN MODAL CONTROLLER
 * ========================================================================== */

export function circuitMetric(circuit, selectedPreset) {
  if (circuit.solution.fault) return null;
  const item = circuit.components.find(part => part.id === circuit.selectedCompId);
  const reading = circuit.solution.compResults.get(item?.id);
  if (reading && !reading.invalid) {
    const componentId = item.id;
    if (item.type === 'capacitor') return { componentId, label:'Kondansatör gerilimi', value:item.vc ?? 0, unit:'V' };
    if (item.type === 'ammeter') return { componentId, label:'Ampermetre akımı', value:reading.i, unit:'A' };
    if (item.type === 'voltmeter') return { componentId, label:'Voltmetre gerilimi', value:reading.dv, unit:'V' };
    if (item.type === 'bulb') return { componentId, label:'Ampul gücü', value:reading.power, unit:'W' };
    if (item.type === 'resistor' && selectedPreset === 'ohm') return { componentId, label:'Direnç akımı', value:reading.i, unit:'A' };
  }
  const count = circuit.components.filter(c => c.type === 'battery' || c.type === 'current').length;
  if (!count) return null;
  return { label: count > 1 ? 'Kaynak akımı büyüklükleri toplamı' : 'Kaynak akımı büyüklüğü',
    value: circuit.solution.totalSourceCurrent, unit:'A' };
}

function metricName(row) {
  return row.componentId == null ? row.label : `${row.label} #${row.componentId}`;
}

export function appendMetricSample(samples, metric, time) {
  const last = samples?.at(-1);
  if (last?.label !== metric.label || last?.componentId !== metric.componentId) samples = [];
  const point = {t:time, ...metric};
  if (samples.at(-1)?.t === time) samples[samples.length-1] = point;
  else {
    samples.push(point);
    if (samples.length > 110) samples.shift();
  }
  return samples;
}

function phototubeMeasurement(quantum) {
  const selected = quantum.elements.find(item => item.id === quantum.selectedId);
  const {tubes, links} = linkedTubes(quantum);
  const tube = selected?.type === 'source'
    ? links.find(link => link.source === selected)?.tube
    : tubes.find(item => item === selected) || tubes[0];
  if (!tube) return null;
  const sources = links.filter(link => link.tube === tube).map(link => link.source);
  // The shortest active wavelength determines the maximum energy of the emitted electrons.
  const source = sources.filter(s => s.intensity > 0).sort((a,b) => a.wavelength - b.wavelength)[0];
  return {tube, source, reading: photoelectricSignal(tube, sources)};
}

export function photoelectricPlot(quantum) {
  const measurement = phototubeMeasurement(quantum);
  if (!measurement) return null;
  const {tube, source, reading} = measurement;
  const [name, work] = CATHODES[tube.metal];
  const nmTHz = CONST.c / 1000;
  const curveFn = f => photoelectricSignal(tube, [{wavelength:nmTHz / f, intensity:100}]).maxEnergy;
  return {
    title: `Fotoelektrik (${name} · Φ=${work.toFixed(2)} eV)`,
    xLabel:'Frekans (THz)', yLabel:'E_k,max (eV)', color:'#a78bfa',
    xMin:300, xMax:1700, yMin:0, yMax:Math.max(3, curveFn(1700) * 1.1),
    curveFn, point:source ? {x:nmTHz / source.wavelength, y:reading.maxEnergy} : null,
  };
}

export function fieldDistancePlot(fields) {
  const {electric, magnetic} = fieldChannels(fields);
  const useB = magnetic && (fields.showMagnetic || !electric);
  const sources = fields.items.filter(it => useB ? it.type === 'wire' || it.type === 'magnet' : it.type.startsWith('charge'));
  const target = sources.find(it => it.id === fields.selectedId) || sources[0];
  if (!target) return null;
  const dx = fields.probe.x - target.x, dy = fields.probe.y - target.y;
  const dist = Math.hypot(dx, dy);
  const ux = dist ? dx/dist : 1, uy = dist ? dy/dist : 0;
  const curveFn = r => {
    const field = sampleFieldsAt(fields, target.x + r*ux*PIXELS_PER_METER, target.y + r*uy*PIXELS_PER_METER);
    if (useB) return field.validB ? field.bmag * 1000 : NaN;
    return field.validE ? field.emag : NaN;
  };
  const x = dist / PIXELS_PER_METER, y = curveFn(x);
  const xMax = Math.max(8, x * 1.05);
  const peak = Array.from({length:101}, (_,i) => curveFn(xMax*i/100)).filter(Number.isFinite);
  return {
    title: (sources.length > 1 ? 'Bileşke ' : '') + (useB ? 'Manyetik Alan – Uzaklık' : 'Elektrik Alan – Uzaklık'),
    xLabel:'Uzaklık r (m)', yLabel:useB ? 'B (µT)' : 'E (kN/C)', color:useB ? '#38bdf8' : '#34d399',
    xMin:0, xMax, yMin:0, yMax:Math.max(0.001, ...peak, Number.isFinite(y) ? y : 0) * 1.08,
    curveFn, point:Number.isFinite(y) ? {x,y} : null,
  };
}

export function heatPreviewPlot(heat) {
  const curveFn = t => readHeat(heat, t).waterTemp;
  return {
    title:'Su Sıcaklığı', xLabel:'Süre (s)', yLabel:'Sıcaklık (°C)', color:'#fb923c',
    xMin:0, xMax:Math.max(90, heat.t), yMin:0, yMax:105,
    curveFn, point:{x:heat.t, y:curveFn(heat.t)},
  };
}

export function opticalImagePlot(optics) {
  const selected = optics.elements.find(el => el.id === optics.selectedId);
  const isLens = el => ['convex','concave','mirror_concave','mirror_convex'].includes(el.type);
  const lens = selected && isLens(selected) ? selected : optics.elements.find(isLens);
  if (!lens) return null;
  const mirror = lens.type === 'mirror_concave' || lens.type === 'mirror_convex';
  const f = (lens.type === 'concave' || lens.type === 'mirror_convex' ? -1 : 1) * Math.max(40, Math.abs(lens.f || 110)) / OPTICS_PIXELS_PER_METER;
  const object = selected?.type === 'object' ? selected : optics.elements.find(el => el.type === 'object');
  const dx = object ? (lens.x - object.x) / OPTICS_PIXELS_PER_METER : null;
  // Kural: mercek iki yönlü (|dx|), ayna yalnızca ön (sol) yüzden yansıtır (işaretli dx).
  const distance = object ? (mirror ? dx : Math.abs(dx)) : null;
  const curveFn = d => Math.abs(d-f) < 1e-9 ? NaN : f*d/(d-f);
  const point = distance > 0 && Number.isFinite(curveFn(distance)) ? {x:distance, y:curveFn(distance)} : null;
  return {
    title: lens.type === 'mirror_convex' ? 'Tümsek Ayna (d_i – d_o)' : mirror ? 'Çukur Ayna (d_i – d_o)' : 'İnce Mercek (d_i – d_o)',
    xLabel:'Cisim uzaklığı d_o (m)', yLabel:'Görüntü d_i (m)', color:'#f472b6',
    xMin:0, xMax:Math.max(4.5, distance || 0), yMin:-6, yMax:6,
    curveFn, point,
  };
}

// Keep transient baselines outside workshop files. Replaced components and sources
// automatically get a new baseline after preset changes, imports, undo or redo.
const startingDynamics = new WeakMap();

export function rememberDynamics(state) {
  for (const item of state.components || state.sources || []) {
    if (startingDynamics.has(item)) continue;
    if (item.type === 'capacitor') startingDynamics.set(item, {vc:item.vc ?? 0});
    else if (item.type === 'fuse') startingDynamics.set(item, {blown:!!item.blown});
    else if (state.sources) startingDynamics.set(item, {x:item.x, y:item.y, vx:item.vx, vy:item.vy});
  }
}

export function rewindDynamics(state) {
  for (const item of state.components || state.sources || []) {
    const initial = startingDynamics.get(item);
    if (initial) Object.assign(item, initial);
    startingDynamics.delete(item);
  }
  if (state.components) {
    state.phase = 0;
    solveCircuitMNA(state);
  } else if (state.sources) {
    state.t = 0;
    state.probe.history = [];
    waveRenderCache.delete(state);
  }
}

export function createSandboxLabController({ showToast } = {}) {
  let modalEl = null;
  let canvas2d = null;
  let canvas = null;
  let ctx = null;
  let webgl = null;
  let renderMode = readSavedRendererMode();
  let webglUnavailable = false;
  let rendererBusy = false;
  const boundCanvases = new WeakSet();
  const use3D = () => Boolean(webgl && renderMode === '3d');
  let orbitDrag = null;
  let dragPlaneOffset = 0;
  let paletteEl = null;
  let inspectorEl = null;
  let inspectorPanes;
  let inspectorView = 'parameters';
  let dataView = 'measurements';
  let hintEl = null;
  let tabBtns = [];
  const branchLastTab = new Map();

  let openState = false;
  let activeTab = 'circuit';
  let rafId = null;
  let lastTime = 0;
  const canvasW = WORK_WIDTH;
  const canvasH = WORK_HEIGHT;
  let viewW = canvasW, viewH = canvasH;
  let dpr = 1;
  let zoom = 1, panX = 0, panY = 0;
  let paused = true, tick = false, speed = 1;
  let selectedPreset = '';
  let focusBefore;
  let panelMode = 'workspace';
  let cameraRegion = null;
  let dragStart = null;
  let panMode = false;
  let rulerMode = false;
  let ruler = null;
  let protractorMode = false;
  let protractor = null;
  let smartGuides = [];
  let labelsVisible = true;
  let teacherGoal = '';
  let mobileTab = 'parameters';
  let sbAppearance = readSavedAppearance();
  const paletteGroupOpen = new Map();
  const records = new Map();
  const clocks = new Map();
  const notes = new Map();
  const presets = new Map();
  const recentSamples = new Map();

  const histories = new Map();

  let initializedTabs = new Set();

  const circuit = createCircuitState();
  const optics = createOpticsState();
  const mechanics = createMechanicsState();
  const waves = createWavesState();
  const fields = createFieldsState();
  const fluids = createFluidsState();
  const gas = createGasState();
  const quantum = createQuantumState();
  const heat = createHeatState();
  const solidstate = createSolidState();
  const nuclear = createNuclearState();
  const plasma = createPlasmaState();
  const states = { circuit, optics, mechanics, waves, fields, fluids, heat, gas, quantum, solidstate, nuclear, plasma };
  const layouts = {
    circuit: ['components', 'wires'], optics: ['elements'], mechanics: ['blocks','ramps','springs','forces','pulleys'],
    waves: ['sources', 'barriers', 'zones'], fields: ['items'], fluids: ['blocks'], quantum: ['elements'],
    heat: [], gas: [], solidstate: [], nuclear: ['shields'], plasma: []
  };
  const snapshotKeys = SANDBOX_SNAPSHOT_KEYS;

  function snapshot(tab = activeTab) {
    const state = states[tab];
    const copy = Object.fromEntries(snapshotKeys[tab].filter(key => state[key] !== undefined).map(key => [key,state[key]]));
    if (tab === 'mechanics') copy.blocks = copy.blocks.map(b => ({
      ...b, x:b.initX, y:b.initY, vx:b.initVx ?? 0, vy:b.initVy ?? 0, trail:[]
    }));
    if (tab === 'waves') copy.probe = { x:copy.probe.x, y:copy.probe.y, history:[], lastVal:0, intensity:0 };
    if (tab === 'fields') copy.probe = { x:copy.probe.x, y:copy.probe.y, ex:0, ey:0, bx:0, by:0, emag:0, bmag:0, angleDeg:0 };
    return structuredClone(copy);
  }

  function restore(tab, data) {
    const makers = { circuit:createCircuitState, optics:createOpticsState, mechanics:createMechanicsState,
      waves:createWavesState, fields:createFieldsState, fluids:createFluidsState, heat:createHeatState, gas:createGasState, quantum:createQuantumState,
      solidstate:createSolidState, nuclear:createNuclearState, plasma:createPlasmaState };
    Object.assign(states[tab], makers[tab](), structuredClone(data));
    if (tab === 'circuit') solveCircuitMNA(circuit);
    if (tab === 'fluids') fluids.fluidMass=Math.min(fluids.fluidMass,0.014*FLUID_TYPES[fluids.fluidKey].rho);
    initializedTabs.add(tab);
  }

  function history() {
    if (!histories.has(activeTab)) histories.set(activeTab,{ past:[],future:[] });
    return histories.get(activeTab);
  }

  function remember(before, outcome = snapshot()) {
    const withoutSelection=(key,value)=>key.startsWith('selected')?undefined:value;
    if (!before || JSON.stringify(before,withoutSelection) === JSON.stringify(outcome,withoutSelection)) return;
    const log = history();
    log.past.push(before);
    if (log.past.length > 40) log.past.shift();
    log.future.length = 0;
    updateWorkbench();
  }

  function swapHistory(undo) {
    const log = history();
    const source = undo ? log.past : log.future;
    const target = undo ? log.future : log.past;
    if (!source.length) return;
    target.push(snapshot());
    restore(activeTab, source.pop());
    presets.delete(activeTab);
    selectedPreset='';
    modalEl.querySelector('#sbPreset').value='';
    updateBenchHeading();
    clocks.set(activeTab, 0);
    recentSamples.delete(activeTab);
    renderPalette();
    renderInspector();
    updateWorkbench();
  }

  function setInspectorView(view) {
    if (!Object.hasOwn(inspectorPanes,view)) return;
    inspectorView = view;
    if (view !== 'parameters') dataView = view;
    for (const [name,pane] of Object.entries(inspectorPanes)) pane.hidden = name !== view;
    for (const button of inspectorEl.querySelectorAll('[data-inspector-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.inspectorView === view));
    }
  }

  function setMore(open, restoreFocus = false) {
    const button=modalEl.querySelector('.sb-more-toggle');
    button.setAttribute('aria-expanded',String(open));
    if (restoreFocus) button.focus();
  }

  function setPanel(mode) {
    if (mode === 'tools') mode='settings';
    if (mode === 'settings') setInspectorView('parameters');
    if (mode === 'analysis') setInspectorView(dataView);
    panelMode=mode;
    modalEl.dataset.panel=mode;
    const shown=mode!=='workspace';
    modalEl.querySelector('#sbSidePanel').hidden=!shown;
    modalEl.querySelector('.sb-stock').hidden = !shown;
    const control=modalEl.querySelector('.sb-panel-toggle');
    control.setAttribute('aria-expanded',String(shown));
    control.textContent=shown?'Odak':'Paneller';
    control.title=shown?'Tezgâha odaklan (panelleri gizle)':'Ekipman ve veri panellerini aç';
    resizeCanvas();
  }

  function updateWorkbench() {
    if (!modalEl) return;
    const log = history();
    modalEl.querySelector('[data-action="undo"]').disabled = !log.past.length;
    modalEl.querySelector('[data-action="redo"]').disabled = !log.future.length;
    const timeButton = modalEl.querySelector('[data-action="play"]');
    timeButton.innerHTML = paused
      ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg> <span>Başlat</span>'
      : '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg> <span>Duraklat</span>';
    timeButton.setAttribute('aria-pressed', String(!paused));
    const clock = modalEl.querySelector('#sbClock');
    clock.classList.toggle('is-running', !paused);
    modalEl.querySelector('[data-action="pan"]').setAttribute('aria-pressed', String(panMode));
    modalEl.querySelector('[data-action="ruler"]').setAttribute('aria-pressed', String(rulerMode));
    modalEl.querySelector('[data-action="protractor"]')?.setAttribute('aria-pressed', String(protractorMode));
    const count = (records.get(activeTab) || []).length;
    modalEl.querySelector('[data-action="record"]').textContent = count ? `Kaydet (${count})` : 'Kaydet';
    const measBtn = modalEl.querySelector('[data-inspector-view="measurements"]');
    if (measBtn) measBtn.textContent = count ? `Ölçümler (${count})` : 'Ölçümler';
    const tools3d = modalEl.querySelector('.sb-3d-tools');
    if (tools3d) tools3d.hidden = !use3D();
    const labelBtn = modalEl.querySelector('[data-action="toggle-labels"]');
    if (labelBtn) labelBtn.setAttribute('aria-pressed', String(labelsVisible));
    syncAppearanceUI();
    const fit = modalEl.querySelector('#sbZoom');
    const zoomLabel = cameraRegion ? 'Odak' : `${Math.round(zoom * 100)}%`;
    fit.textContent = zoomLabel;
    fit.setAttribute('aria-label', `${zoomLabel} · Tüm tezgâhı sığdır`);
    const focusBtn = modalEl.querySelector('[data-action="focus-circuit"]');
    if (focusBtn) {
      focusBtn.hidden = activeTab !== 'circuit';
      focusBtn.disabled = !circuit.components.length;
    }
    const presetReset = modalEl.querySelector('[data-action="preset"]');
    if (presetReset) presetReset.disabled = !modalEl.querySelector('#sbPreset')?.value;
  }

  function syncAppearanceUI() {
    if (!modalEl) return;
    modalEl.dataset.sbAppearance = sbAppearance;
    const btn = modalEl.querySelector('#sbAppearanceBtn');
    if (!btn) return;
    const isDark = sbAppearance === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.title = isDark ? 'Açık endüstriyel moda geç' : 'Koyu endüstriyel moda geç';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = isDark
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }

  function syncGroupCollapseButton() {
    const btn = modalEl?.querySelector('[data-action="toggle-all-groups"]');
    if (!btn || !paletteEl) return;
    const groups = [...paletteEl.querySelectorAll('details.sb-pal-accordion')];
    btn.hidden = groups.length < 2;
    if (btn.hidden) return;
    const anyOpen = groups.some((g) => g.open);
    btn.textContent = anyOpen ? 'Daralt' : 'Aç';
    btn.title = anyOpen ? 'Tüm ekipman gruplarını kapat' : 'Tüm ekipman gruplarını aç';
  }

  function currentExperiment() {
    return BENCH_EXPERIMENTS[activeTab].find(([key]) => key === selectedPreset);
  }

  function updateBenchHeading() {
    if (!modalEl) return;
    const heading = modalEl.querySelector('#sbBenchHeading');
    const guide = modalEl.querySelector('#sbBenchGuide');
    const stageHeading = modalEl.querySelector('.sb-stage-heading');
    const baseLabel = BENCH_LABELS[activeTab] || activeTab;
    const fullLabel = BENCH_FULL_LABELS[activeTab] || baseLabel;
    const meta = getCurriculumPreset(selectedPreset);
    if (meta && meta.tab === activeTab) {
      if (heading) heading.textContent = `${baseLabel} · ${meta.code}`;
      const gTxt = `${meta.title} — ${meta.guide}`;
      if (guide) guide.textContent = gTxt;
      if (stageHeading) stageHeading.title = `${fullLabel} · ${gTxt}`;
    } else {
      if (heading) heading.textContent = baseLabel;
      const gTxt = BENCH_GUIDES[activeTab] || '';
      if (guide) guide.textContent = gTxt;
      if (stageHeading) stageHeading.title = `${fullLabel} — ${gTxt}`;
    }
  }


  let drag = null;
  let lastInspectorTick = 0;

  let toastTimer;
  function toast(msg) {
    const feedback=modalEl?.querySelector('#sbFeedback');
    if(!feedback || !openState) {if (typeof showToast === 'function') showToast(msg);return;}
    clearTimeout(toastTimer);
    feedback.hidden=false;
    feedback.textContent=msg;
    toastTimer=setTimeout(()=>{feedback.hidden=true;},3400);
  }

  function resizeCanvas() {
    const host = (canvas || canvas2d)?.parentElement;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.floor(rect.width);
    viewH = Math.floor(rect.height);
    if (use3D()) { webgl.resize(viewW, viewH); return; }
    if (!canvas2d) return;
    const w = Math.floor(viewW * dpr);
    const h = Math.floor(viewH * dpr);
    if (canvas2d.width !== w || canvas2d.height !== h) {
      canvas2d.width = w;
      canvas2d.height = h;
    }
  }

  function viewTransform() {
    const portrait = activeTab === 'heat' && viewW < 600 && viewW / viewH < 1.15;
    const w = portrait ? 520 : canvasW;
    const h = portrait ? 650 : canvasH;
    const {left,top,width,height} = cameraRegion ?? {left:0,top:0,width:w,height:h};
    const scale = Math.min(viewW / Math.max(200, width - 16), viewH / Math.max(160, height - 14)) * zoom;
    return {w,h,scale,x:(viewW-width*scale)/2-left*scale+panX,y:(viewH-height*scale)/2-top*scale+panY};
  }

  function resetCamera(region = null) {
    cameraRegion = region;
    zoom = 1;
    panX = panY = 0;
    if (use3D()) webgl.fit({ region });
  }

  function focusCircuit() {
    if (activeTab !== 'circuit' || !circuit.components.length) return;
    const margin = 72;
    const parts = circuit.components.map(({x,y})=>({x,y}));
    const points = [...parts,...[...circuitRoutes(circuit).values()].flat()];
    const axis = (key,limit,minimum) => {
      const coords=points.map(point=>clamp(point[key],0,limit));
      const low=Math.min(...coords);
      const high=Math.max(...coords);
      const span=Math.min(limit,Math.max(minimum,high-low+2*margin));
      return [clamp((low+high-span)/2,0,limit-span),span];
    };
    const [left,width]=axis('x',canvasW,430);
    const [top,height]=axis('y',canvasH,340);
    resetCamera({left,top,width,height});
  }

  function ensureTabInitialized(tab) {
    if (initializedTabs.has(tab)) return;
    initializedTabs.add(tab);
    loadExperiment(tab, BENCH_EXPERIMENTS[tab][0][0]);
  }

  function loadExperiment(tab, preset) {
    const w=canvasW, h=canvasH;
    if (use3D() && tab === activeTab) webgl.clear();
    restore(tab, {});
    const curriculumData = isCurriculumPreset(preset) ? buildCurriculumPreset(preset, w, h) : null;
    if (curriculumData) {
      restore(tab, curriculumData);
      if (tab === 'fluids') stepFluids(fluids, w, h, 0);
      else if (tab === 'gas') gas.running = true;
      else if (tab === 'waves') { waves.running = true; waves.t = 0; }
      else if (tab === 'quantum') { quantum.running = true; quantum.t = 0; }
      else if (tab === 'heat') heat.t = 0;
    } else if (tab === 'circuit') {
      if (preset === 'series') populateDefaultCircuit(circuit, w, h);
      else if (preset !== 'empty') {
        const c = circuit;
        const add = (type, x, y, rot, resistance = 0) => {
          const part = { id:c.nextId++, type, x, y, rot, resistance, voltage:12, current:0.3, closed:true };
          c.components.push(part);
          return part;
        };
        const join = (a, ap, b, bp) => c.wires.push({
          id: c.nextId++, from: { compId: a.id, pin: ap }, to: { compId: b.id, pin: bp }
        });
        const source = add(preset === 'current' ? 'current' : 'battery', 210, 252, 270);
        if (preset === 'bridge') {
          const topLeft = add('resistor', 392, 140, 90, 20);
          const lowLeft = add('resistor', 392, 364, 90, 40);
          const topRight = add('resistor', 672, 140, 90, 30);
          const lowRight = add('resistor', 672, 364, 90, 60);
          const meter = add('voltmeter', 532, 252, 0);
          for (const [top, low, pin] of [[topLeft, lowLeft, 'a'], [topRight, lowRight, 'b']]) {
            join(source,'b',top,'a');
            join(top,'b',low,'a');
            join(low,'b',source,'a');
            join(top,'b',meter,pin);
          }
          c.selectedCompId = lowRight.id;
        } else {
          const r1 = add(preset === 'switch' ? 'bulb' : 'resistor', 476, 154, 0, 20);
          if (preset === 'ohm') {
            const ammeter = add('ammeter', 322, 154, 0);
            const voltmeter = add('voltmeter', 476, 320, 180);
            join(source,'b',ammeter,'a'); join(ammeter,'b',r1,'a'); join(r1,'b',source,'a');
            join(r1,'a',voltmeter,'b'); join(r1,'b',voltmeter,'a');
          } else {
            join(source,'b',r1,'a');
            if (preset === 'parallel') {
              const r2 = add('resistor',476,350,0,40);
              join(source,'b',r2,'a');
              join(r1,'b',source,'a'); join(r2,'b',source,'a');
            } else if (preset === 'divider') {
              const r2 = add('resistor',588,322,90,40);
              const volt = add('voltmeter',735,322,270);
              join(r1,'b',r2,'a'); join(r2,'b',source,'a');
              join(r2,'a',volt,'b'); join(r2,'b',volt,'a');
            } else if (preset === 'switch') {
              const sw = add('switch',476,336,180);
              sw.closed = false;
              join(r1,'b',sw,'a'); join(sw,'b',source,'a');
            } else join(r1,'b',source,'a');
          }
          c.selectedCompId = r1.id;
        }
        solveCircuitMNA(c);
      }
    } else if(tab === 'optics') {
      populateDefaultOptics(optics,w,h);
      if(preset !== 'bench') {
        const optical=(type,x,y,props={})=>({id:optics.nextId++,type,x,y,angle:0,f:125,halfLen:76,index:1.5,...props});
        const parallel = ['focus', 'diverging', 'concaveMirror'].includes(preset);
        const source=optical(parallel?'laser3':preset==='prism'?'white':'laser',175,preset==='slab'?160:preset==='prism'?220:260,
          {angle:preset==='mirror'?-17:preset==='slab'?19:0,halfLen:25});
        const types={focus:'convex',mirror:'mirror_flat',prism:'prism',slab:'slab',diverging:'concave',concaveMirror:'mirror_concave'};
        const apparatus=optical(types[preset],450,preset==='mirror'?178:260,{halfLen:preset==='prism'?68:96,angle:preset==='mirror'?10:preset==='prism'?2:0});
        optics.elements=[source,apparatus];
        if(preset==='prism') optics.elements.push(optical('screen',476,405,{halfLen:220,angle:90}));
        else if(!['mirror','concaveMirror'].includes(preset)) optics.elements.push(optical('screen',preset==='focus'?575:735,260,{halfLen:125}));
        optics.selectedId=apparatus.id;
      }
    } else if(tab === 'mechanics') {
      populateDefaultMechanics(mechanics,w,h);
      const [a,b]=mechanics.blocks;
      mechanics.forces=[];
      if(preset==='ramp') { mechanics.blocks=[a]; mechanics.springs=[]; }
      else {
        mechanics.ramps=[];
        mechanics.muFloor=0;
        if (preset==='spring') { mechanics.blocks=[b]; mechanics.selectedId=b.id; }
        else {
          mechanics.springs=[];
          const airborne = ['projectile','freefall'].includes(preset);
          const y = airborne ? 210 : h - 42 - a.size * 0.5;
          const vx = preset === 'freefall' ? 0 : 4;
          const bY = h - 42 - b.size * 0.5;
          Object.assign(a,{x:225,y,initX:225,initY:y,initVx:vx,vx});
          Object.assign(b,{x:640,y:bY,initX:640,initY:bY,initVx:-3,vx:-3});
          if(airborne) mechanics.blocks=[a];
          else mechanics.restitution=1;
        }
      }
    } else if(tab === 'waves') {
      populateDefaultWaves(waves,w,h);
      if (!['interference','antiphase'].includes(preset)) {
        waves.sources=waves.sources.slice(0,1);
        waves.sources[0].y=h/2;
      }
      if(preset==='single') waves.barriers[0].slits=1;
      if (['interference','antiphase','pulse'].includes(preset)) waves.barriers = [];
      if (preset === 'antiphase') waves.sources[1].phaseDeg = 180;
    } else if(tab === 'fields') {
      populateDefaultFields(fields,w,h);
      const [a,b,m]=fields.items;
      if(preset==='dipole'||preset==='like') {
        fields.items=[a,b];
        if(preset==='like') { b.type='charge_pos'; b.q=5; }
      } else if(preset==='wire') fields.items=[{...m,type:'wire',x:w/2,y:h/2,current:8}];
      else fields.items=[{...m,x:320,y:260}, {...m,id:fields.nextId++,x:615,y:260,angle:180}];
      fields.selectedId=fields.items[0].id;
    } else if(tab === 'fluids') {
      populateDefaultFluids(fluids,w,h);
      if(preset==='pressure') { fluids.blocks=[]; fluids.selectedId=null; }
      if(preset==='oil') { fluids.fluidKey='oil'; fluids.blocks[1].matKey='ice'; }
      if(preset==='mercury') { fluids.fluidKey='mercury'; fluids.blocks[0].matKey='aluminum'; }
      fluids.fluidMass=0.014*FLUID_TYPES[fluids.fluidKey].rho;
    } else if(tab === 'heat') {
      configureHeat(heat,preset);
    } else if(tab === 'gas') {
      gas.mode = preset === 'pressure' ? 'temperature' : preset === 'amount' ? 'amount' : 'volume';
      gas.running = true;
    } else if (tab==='quantum') configureQuantum(quantum,preset);
    else if (tab==='solidstate') configureSolidState(solidstate,preset);
    else if (tab==='nuclear') configureNuclearState(nuclear,preset);
    else if (tab==='plasma') configurePlasmaState(plasma,preset);
    presets.set(tab,preset);
    selectedPreset=preset;
    if(modalEl) {
      modalEl.querySelector('#sbPreset').value=preset;
      modalEl.querySelector('#sbFeedback').hidden=true;
      updateBenchHeading();
    }
    clocks.set(tab,0);
    recentSamples.delete(tab);
  }

  function updateStagePrompt() {
    renderCircuitTools();
    if (!hintEl) return;
    const message = activeTab === 'circuit' && circuit.solution.fault
      ? circuit.solution.shortMsg
      : '';
    hintEl.hidden = !message;
    if (hintEl.textContent !== message) hintEl.textContent = message;
  }

  let circuitToolsSignature = '';

  function circuitEndpointText(endpoint) {
    const part = circuit.components.find(({ id }) => id === endpoint.compId);
    if (!part) return '—';
    return `${CIRCUIT_INSTRUMENTS[part.type][0]} ${part.id} · ${terminalLabel(part, endpoint.pin)}`;
  }

  function renderCircuitTools() {
    const panel = modalEl?.querySelector('#sbCircuitTools');
    if (!panel) return;
    const root = modalEl.querySelector('.sb-body') || modalEl;
    const buttons = root.querySelector('#sbCircuitButtons');
    const isCircuit=activeTab==='circuit';
    buttons.hidden=!isCircuit;
    if (!isCircuit) { panel.hidden=true; return; }
    if (!panel.childElementCount) {
      panel.className = 'sb-circuit-tools';
      panel.innerHTML = `
        <div class="sb-circuit-tools-row" role="group" aria-label="Kablo araçları">
          <button type="button" class="sb-btn" data-circuit-tool="connect" aria-pressed="false">Kablo bağla</button>
          <button type="button" class="sb-btn" data-circuit-tool="cut" aria-pressed="false">Kablo çıkar</button>
          <button type="button" class="sb-btn" data-circuit-tool="parts">Eleman ekle</button>
          <button type="button" class="sb-btn" data-action="focus-circuit">Devreye odaklan</button>
          <output class="sb-circuit-count" aria-label="Kablo sayısı"></output>
        </div>
        <div class="sb-circuit-edit">
          <p class="sb-circuit-guide" aria-live="polite"></p>
          <div class="sb-circuit-endpoints">
            <select aria-label="İlk klemens" data-circuit-select="start"></select>
            <select aria-label="İkinci klemens" data-circuit-select="end"></select>
            <button type="button" class="sb-btn" data-circuit-tool="join">Bağla</button>
          </div>
          <div class="sb-circuit-existing">
            <select aria-label="Çıkarılacak kablo" data-circuit-select="wire"></select>
            <button type="button" class="sb-btn is-danger" data-circuit-tool="remove">Çıkar</button>
          </div>
        </div>`;
      buttons.appendChild(panel.querySelector('.sb-circuit-tools-row'));
      root.addEventListener('click', (event) => {
        const tool = event.target.closest('[data-circuit-tool]')?.dataset.circuitTool;
        if (!tool) return;
        if (tool === 'parts') {
          setPanel('tools');
          mobileTab = 'stock';
          modalEl.dataset.mobileTab = 'stock';
          modalEl.querySelectorAll('#sbMobileNav [data-mobile-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mobileTab === 'stock')));
          paletteEl.querySelector('button')?.focus();
          return;
        }
        const before = snapshot();
        if (tool === 'connect' || tool === 'cut') {
          const wasConnecting = circuit.wireMode;
          const wasCutting = circuit.cutMode;
          circuit.wireMode = tool === 'connect' && !wasConnecting;
          circuit.cutMode = tool === 'cut' && !wasCutting;
          circuit.wireStart = null;
          circuit.hoverWireId = null;
          if (circuit.wireMode || circuit.cutMode) {
            panMode = false;
            rulerMode = false;
            ruler = null;
          }
        } else if (tool === 'join') {
          const end = parseCircuitEndpoint(root.querySelector('[data-circuit-select=end]').value);
          if (addWireBetween(circuit.wireStart, end)) {
            circuit.wireStart = null;
            root.querySelector('[data-circuit-select=end]').value = '';
          }
        } else if (tool === 'remove' && circuit.selectedWireId != null) {
          deleteSelectedCircuit();
          toast('Kablo çıkarıldı.');
          root.querySelector(circuit.wires.length && circuit.cutMode
            ? '[data-circuit-select=wire]' : '[data-circuit-tool=connect]').focus();
        }
        renderCircuitTools();
        remember(before);
        updateWorkbench();
      });
      panel.addEventListener('change', (event) => {
        const field = event.target.dataset.circuitSelect;
        if (field === 'start') {
          circuit.wireStart = parseCircuitEndpoint(event.target.value);
          const part = circuit.components.find(({ id }) => id === circuit.wireStart?.compId);
          if (part) circuit.pointerPos = getCompPinPos(part, circuit.wireStart.pin);
        } else if (field === 'wire') {
          circuit.selectedWireId = Number(event.target.value) || null;
          circuit.selectedCompId = null;
          renderInspector();
        } else if (field !== 'end') return;
        renderCircuitTools();
      });
    }

    const { components, wires, wireMode, wireStart, cutMode, selectedWireId } = circuit;
    for (const [tool, pressed] of [['connect',wireMode], ['cut',cutMode]]) {
      const button = root.querySelector(`[data-circuit-tool=${tool}]`);
      button.setAttribute('aria-pressed', String(pressed));
      button.disabled = tool === 'connect' ? !components.length : !wires.length && !cutMode;
    }
    const count = root.querySelector('.sb-circuit-count');
    const countLabel = `${wires.length} kablo`;
    if (count.textContent !== countLabel) count.textContent = countLabel;
    const editing = wireMode || cutMode || selectedWireId;
    panel.hidden = !editing;
    if (!editing) return;
    root.querySelector('.sb-circuit-endpoints').hidden = !(wireMode || wireStart);
    root.querySelector('.sb-circuit-existing').hidden = wireMode || !(cutMode || selectedWireId);
    const guidance = root.querySelector('.sb-circuit-guide');
    const next = cutMode ? 'Çıkarmak için kabloya dokun veya listeden seç.'
      : wireStart ? `${circuitEndpointText(wireStart)} seçildi. İkinci klemensi seç.`
      : wireMode ? 'Tezgâhtan veya listeden iki klemens seç.' : '';
    if (guidance.textContent !== next) guidance.textContent = next;
    guidance.hidden = !next;

    const start = root.querySelector('[data-circuit-select=start]');
    const end = root.querySelector('[data-circuit-select=end]');
    const existing = root.querySelector('[data-circuit-select=wire]');
    const signature = JSON.stringify([
      components.map(({id,type}) => [id,type]),
      wires.map(({id,from,to}) => [id,from,to])
    ]);
    if (signature !== circuitToolsSignature || !start.options.length) {
      const endpoints = () => components.flatMap(part => ['a','b'].map(pin => {
        const endpoint = { compId: part.id, pin };
        return new Option(circuitEndpointText(endpoint), circuitEndpointKey(endpoint));
      }));
      start.replaceChildren(new Option('İlk klemens', ''), ...endpoints());
      end.replaceChildren(new Option('İkinci klemens', ''), ...endpoints());
      existing.replaceChildren(new Option('Bir kablo seç', ''), ...wires.map(({id,from,to}) =>
        new Option(`${circuitEndpointText(from)} ↔ ${circuitEndpointText(to)}`, String(id))));
      circuitToolsSignature = signature;
    }
    start.value = wireStart ? circuitEndpointKey(wireStart) : '';
    existing.value = selectedWireId != null ? String(selectedWireId) : '';
    for (const option of end.options) {
      const other = parseCircuitEndpoint(option.value);
      option.disabled = Boolean(other && (!wireStart || circuitWireExists(circuit, wireStart, other)
        || circuitEndpointKey(wireStart) === option.value));
    }
    if (end.selectedOptions[0]?.disabled) end.value = '';
    end.disabled = !wireStart;
    root.querySelector('[data-circuit-tool=join]').disabled = !(wireStart && end.value);
    root.querySelector('[data-circuit-tool=remove]').disabled = !selectedWireId;
  }

  /* ---------------- EQUIPMENT TRAY BUILDER ---------------- */

  function toolPreview(bench, type, className) {
    const image = document.createElement('canvas');
    image.className = className;
    image.width = 104;
    image.height = 84;
    image.setAttribute('aria-hidden', 'true');
    drawLabToolPreview(image.getContext('2d'), bench, type);
    return image;
  }

  function updateTrayControls() {
    const controls = modalEl.querySelector('.sb-tray-controls');
    const rail = paletteEl.querySelector('.sb-pal-grid');
    const remaining = rail ? rail.scrollWidth - rail.clientWidth : 0;
    controls.hidden = remaining < 2;
    if (controls.hidden) return;
    controls.firstElementChild.disabled = rail.scrollLeft < 2;
    controls.lastElementChild.disabled = remaining - rail.scrollLeft < 2;
  }

  function renderPalette() {
    if (!paletteEl) return;
    const scroll = paletteEl.dataset.bench === activeTab ? paletteEl.querySelector('.sb-pal-grid')?.scrollLeft ?? 0 : 0;
    paletteEl.dataset.bench = activeTab;
    paletteEl.replaceChildren();

    const addTitle = (txt) => {
      const d = document.createElement('div');
      d.className = 'sb-sec-title';
      d.textContent = txt;
      paletteEl.appendChild(d);
    };
    const addDivider = () => {
      const d = document.createElement('div');
      d.className = 'sb-divider';
      paletteEl.appendChild(d);
    };
    const makeBtn = (label, onClick, cls = '', tool = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `sb-btn ${cls}`.trim();
      b.textContent = label;
      if (tool) {
        b.classList.add('sb-apparatus-tool');
        b.dataset.tool = tool;
        const preview = toolPreview(activeTab, tool === 'iceMelt' ? 'ice' : tool, 'sb-tool-preview');
        const copy = document.createElement('span');
        copy.className = 'sb-tool-copy';
        const title = document.createElement('strong');
        title.textContent = label.replace(/^\+ /, '');
        const purpose = document.createElement('small');
        purpose.textContent = toolPurpose(tool);
        copy.append(title, purpose);
        b.replaceChildren(preview, copy);
      }
      b.addEventListener('click', () => {
        const before = snapshot();
        const heldFocus = document.activeElement === b;
        onClick();
        remember(before);
        updateWorkbench();
        if (tool && heldFocus && !b.isConnected) paletteEl.querySelector(`[data-tool="${tool}"]`)?.focus({preventScroll:true});
      });
      return b;
    };

    const grid = document.createElement('div');
    grid.className = 'sb-pal-grid';

    const addGroup = (groupId, title, buttons, defaultOpen = true) => {
      const key = `${activeTab}:${groupId}`;
      const isOpen = paletteGroupOpen.has(key) ? paletteGroupOpen.get(key) : defaultOpen;
      const details = document.createElement('details');
      details.className = 'sb-pal-accordion';
      details.dataset.groupId = groupId;
      details.open = isOpen;
      const summary = document.createElement('summary');
      const labelSpan = document.createElement('span');
      labelSpan.textContent = title;
      const meta = document.createElement('span');
      meta.className = 'sb-acc-meta';
      const countSpan = document.createElement('span');
      countSpan.className = 'sb-acc-count';
      countSpan.textContent = String(buttons.length);
      meta.appendChild(countSpan);
      summary.append(labelSpan, meta);
      const body = document.createElement('div');
      body.className = 'sb-pal-acc-body';
      for (const btn of buttons) body.appendChild(btn);
      details.append(summary, body);
      details.addEventListener('toggle', () => {
        paletteGroupOpen.set(key, details.open);
        syncGroupCollapseButton();
      });
      grid.appendChild(details);
    };

    if (activeTab === 'circuit') {
      addTitle('Devre Elemanları');
      const spawnComp = (type) => {
        if (circuit.components.length >= MAX_ITEMS) return toast('Tezgâhta en çok 30 devre elemanı olabilir.');
        const centers = [];
        for (let y = 70; y < canvasH - 50; y += 84) {
          for (let x = 70; x < canvasW - 50; x += 84) centers.push({ x, y });
        }
        const clearance = ({x,y}) => Math.min(110, ...circuit.components.map(part => Math.hypot(part.x - x, part.y - y)));
        const distanceToCenter = ({x,y}) => Math.hypot(x - canvasW / 2, y - canvasH / 2);
        const best = centers.sort((a,b) => (clearance(b) - clearance(a)) * 4 + distanceToCenter(a) - distanceToCenter(b))[0];
        const item = {
          id: circuit.nextId++,
          type,
          x: best.x,
          y: best.y,
          rot: 0,
          voltage: type === 'battery' ? 12 : 0,
          current: 0.3, temp: 25, light: 50,
          resistance: type === 'resistor' ? 20 : type === 'rheostat' ? 50 : type === 'bulb' ? 15 : type === 'motor' ? 12 : type === 'buzzer' ? 30 : 0,
          closed: true,
          rating: type === 'fuse' ? 1.5 : undefined,
          blown: type === 'fuse' ? false : undefined,
          capacitance: type === 'capacitor' ? 100 : undefined,
          vc: type === 'capacitor' ? 0 : undefined,
        };
        circuit.components.push(item);
        if (cameraRegion) focusCircuit();
        circuit.selectedCompId = item.id;
        circuit.selectedWireId = null;
        solveCircuitMNA(circuit);
        renderInspector();
      };
      const groups = [
        ['sources', 'Kaynaklar', ['battery', 'current'], true],
        ['parts', 'Devre Elemanları', ['resistor', 'rheostat', 'bulb', 'switch', 'motor', 'buzzer', 'fuse', 'capacitor'], true],
        ['semi', 'Yarı İletken & Sensörler', ['diode', 'led', 'thermistor', 'ldr'], true],
        ['meters', 'Ölçüm Aletleri', ['ammeter', 'voltmeter'], true],
      ];
      for (const [gid, groupTitle, instruments, openDef] of groups) {
        addGroup(gid, groupTitle, instruments.map((type) => makeBtn(toolName(type), () => spawnComp(type), '', type)), openDef);
      }
      paletteEl.appendChild(grid);
      addDivider();
      addTitle('Araçlar');
      const flow=makeBtn('Akım yönünü göster',()=>{
        circuit.showFlow=!circuit.showFlow;
        renderPalette();
      },circuit.showFlow?'is-toggle-on':'');
      flow.setAttribute('aria-pressed',String(circuit.showFlow));
      paletteEl.appendChild(flow);
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Döndür (90°)', () => {
        const sel = circuit.components.find((x) => x.id === circuit.selectedCompId);
        if (!sel) return;
        sel.rot = (sel.rot + 90) % 360;
        renderInspector();
      }, 'is-center'));
      row.appendChild(makeBtn('Seçiliyi Sil', () => deleteSelectedCircuit(), 'is-danger is-center'));
      paletteEl.appendChild(row);
      addDivider();
      paletteEl.appendChild(makeBtn('Temizle', () => {
        circuit.components = [];
        circuit.wires = [];
        circuit.selectedCompId = null;
        circuit.selectedWireId = null;
        circuit.wireStart = null;
        circuit.wireMode = false;
        circuit.cutMode = false;
        solveCircuitMNA(circuit);
        renderInspector();
      }, 'is-danger is-center'));
    } else if (activeTab === 'optics') {
      addTitle('Optik Elemanlar');
      const spawnOpt = (type) => {
        if (optics.elements.length >= MAX_ITEMS) return toast('Tezgâhta en çok 30 optik eleman olabilir.');
        const item = {
          id: optics.nextId++,
          type,
          x: clamp(canvasW * 0.5 + (Math.random() - 0.5) * 140, 60, canvasW - 60),
          y: clamp(canvasH * 0.5 + (Math.random() - 0.5) * 100, 60, canvasH - 60),
          angle: 0,
          index: 1.5,
          f: type === 'convex' || type === 'concave' ? 120 : (type === 'mirror_concave' || type === 'mirror_convex') ? 110 : 0,
          filterColor: type === 'filter' ? 'red' : undefined,
          halfLen: (type.startsWith('laser') || type==='white') ? 28 : type === 'prism' ? 46 : type === 'object' ? 46 : 68,
        };
        optics.elements.push(item);
        optics.selectedId = item.id;
        renderInspector();
      };
      addGroup('opt-sources', 'Işık Kaynakları', [
        makeBtn('+ Lazer', () => spawnOpt('laser'), '', 'laser'),
        makeBtn('+ Beyaz Işık', () => spawnOpt('white'), '', 'white'),
        makeBtn("+ 3'lü Işın", () => spawnOpt('laser3'), '', 'laser3'),
      ], true);
      addGroup('opt-lenses', 'Mercek ve Aynalar', [
        makeBtn('+ İnce kenarlı mercek', () => spawnOpt('convex'), '', 'convex'),
        makeBtn('+ Kalın kenarlı mercek', () => spawnOpt('concave'), '', 'concave'),
        makeBtn('+ Düzlem Ayna', () => spawnOpt('mirror_flat'), '', 'mirror_flat'),
        makeBtn('+ Çukur Ayna', () => spawnOpt('mirror_concave'), '', 'mirror_concave'),
        makeBtn('+ Tümsek Ayna', () => spawnOpt('mirror_convex'), '', 'mirror_convex'),
      ], true);
      addGroup('opt-other', 'Prizma, Filtre ve Ekran', [
        makeBtn('+ Prizma (RGB)', () => spawnOpt('prism'), '', 'prism'),
        makeBtn('+ Cam Levha', () => spawnOpt('slab'), '', 'slab'),
        makeBtn('+ Renk Filtresi', () => spawnOpt('filter'), '', 'filter'),
        makeBtn('+ Diyafram / Yarık', () => spawnOpt('aperture'), '', 'aperture'),
        makeBtn('+ Engel', () => spawnOpt('blocker'), '', 'blocker'),
        makeBtn('+ Görüntü Ekranı', () => spawnOpt('screen'), '', 'screen'),
        makeBtn('+ Cisim Oku', () => spawnOpt('object'), '', 'object'),
      ], true);
      paletteEl.appendChild(grid);
      addDivider();
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Döndür (+15°)', () => {
        const sel = optics.elements.find((e) => e.id === optics.selectedId);
        if (!sel) return;
        sel.angle = ((sel.angle + 15 + 180) % 360) - 180;
        renderInspector();
      }, 'is-center'));
      row.appendChild(makeBtn('Sil', () => {
        optics.elements = optics.elements.filter((e) => e.id !== optics.selectedId);
        optics.selectedId = optics.elements[0]?.id ?? null;
        renderInspector();
      }, 'is-danger is-center'));
      paletteEl.appendChild(row);
      addDivider();
      paletteEl.appendChild(makeBtn('Temizle', () => {
        optics.elements = [];
        optics.selectedId = null;
        renderInspector();
      }, 'is-danger is-center'));
    } else if (activeTab === 'mechanics') {
      addTitle('Mekanik Parçalar');
      const floorY = canvasH - 42;
      const mechBodyBtns = [
        makeBtn('+ Kütle Bloğu', () => {
          if (mechanics.blocks.length >= MAX_ITEMS) return toast('Cisim sınırına ulaştın.');
          const colors = ['#10b981', '#38bdf8', '#f59e0b', '#a855f7', '#ec4899'];
          const x = clamp(canvasW * 0.45 + (Math.random() - 0.5) * 160, 50, canvasW - 50);
          const y = floorY - 22;
          const b = {
            id: mechanics.nextId++, x, y, initX: x, initY: y,
            vx: 0, vy: 0, ax: 0, ay: 0, mass: 2.5, size: 40,
            color: colors[mechanics.blocks.length % colors.length], trail: [],
          };
          mechanics.blocks.push(b);
          mechanics.selectedId = b.id;
          renderInspector();
        }, '', 'block'),
        makeBtn('+ Ağır Çelik Blok (6 kg)', () => {
          if (mechanics.blocks.length >= MAX_ITEMS) return toast('Cisim sınırına ulaştın.');
          const x = clamp(canvasW * 0.55 + (Math.random() - 0.5) * 140, 56, canvasW - 56);
          const y = floorY - 26;
          const b = {
            id: mechanics.nextId++, x, y, initX: x, initY: y,
            vx: 0, vy: 0, ax: 0, ay: 0, mass: 6.0, size: 48,
            color: '#64748b', trail: [],
          };
          mechanics.blocks.push(b);
          mechanics.selectedId = b.id;
          renderInspector();
        }, '', 'heavy_block'),
        makeBtn('+ Atış Cismi (v₀)', () => {
          if (mechanics.blocks.length >= MAX_ITEMS) return toast('Cisim sınırına ulaştın.');
          const x = clamp(canvasW * 0.20, 48, canvasW - 120);
          const y = Math.max(82, floorY - 140);
          const b = {
            id: mechanics.nextId++, x, y, initX: x, initY: y,
            vx: 6, vy: 0, initVx: 6, initVy: 0, ax: 0, ay: 0, mass: 1.5, size: 32,
            color: '#f0622d', trail: [],
          };
          mechanics.blocks.push(b);
          mechanics.selectedId = b.id;
          renderInspector();
        }, '', 'launch_block'),
        makeBtn('+ Eğik Düzlem', () => {
          if (mechanics.ramps.length >= MAX_ITEMS) return toast('Eğik düzlem sınırına ulaştın.');
          const r = {
            id: mechanics.nextId++,
            x: clamp(canvasW * 0.2 + mechanics.ramps.length * 60, 40, canvasW - 220),
            y: floorY, width: 210, angle: 25, mu: 0.12,
          };
          mechanics.ramps.push(r);
          mechanics.selectedId = r.id;
          renderInspector();
        }, '', 'ramp'),
      ];
      const mechSysBtns = [
        makeBtn('+ Yay', () => {
          if (mechanics.springs.length >= MAX_ITEMS) return toast('Yay sınırına ulaştın.');
          const target = mechanics.blocks.find((b) => b.id === mechanics.selectedId) || mechanics.blocks[0] || null;
          const sp = {
            id: mechanics.nextId++,
            x: target ? clamp(target.x + 120, 40, canvasW - 30) : canvasW * 0.72,
            y: target ? target.y : floorY - 22,
            k: 60, restLen: 110, attachedBlockId: target ? target.id : null,
          };
          mechanics.springs.push(sp);
          mechanics.selectedId = sp.id;
          renderInspector();
        }, '', 'spring'),
        makeBtn('+ Kuvvet Oku', () => {
          if (mechanics.forces.length >= MAX_ITEMS) return toast('Kuvvet sınırına ulaştın.');
          const target = mechanics.blocks.find((b) => b.id === mechanics.selectedId) || mechanics.blocks[0] || null;
          const f = {
            id: mechanics.nextId++,
            x: target ? target.x : canvasW * 0.5,
            y: target ? target.y : canvasH * 0.5,
            mag: 30, angle: 0, attachedBlockId: target ? target.id : null,
          };
          mechanics.forces.push(f);
          mechanics.selectedId = f.id;
          renderInspector();
        }, '', 'force'),
        makeBtn('+ Makara (Atwood)', () => {
          if ((mechanics.pulleys || []).length >= MAX_ITEMS || mechanics.blocks.length >= MAX_ITEMS - 1) return toast('Eleman sınırına ulaştın.');
          mechanics.pulleys ??= [];
          const px = clamp(canvasW * 0.52 + (Math.random() - 0.5) * 140, 90, canvasW - 90);
          const py = 92;
          const bA = { id: mechanics.nextId++, x: px - 18, y: py + 110, initX: px - 18, initY: py + 110, vx: 0, vy: 0, ax: 0, ay: 0, mass: 2.0, size: 34, color: '#10b981', trail: [] };
          const bB = { id: mechanics.nextId++, x: px + 18, y: py + 110, initX: px + 18, initY: py + 110, vx: 0, vy: 0, ax: 0, ay: 0, mass: 3.5, size: 38, color: '#38bdf8', trail: [] };
          const p = { id: mechanics.nextId++, x: px, y: py, radius: 18, ropeLen: 220, blockAId: bA.id, blockBId: bB.id };
          mechanics.blocks.push(bA, bB);
          mechanics.pulleys.push(p);
          mechanics.selectedId = p.id;
          renderInspector();
        }, '', 'pulley'),
        makeBtn('+ Basit Sarkaç', () => {
          if ((mechanics.pulleys || []).length >= MAX_ITEMS || mechanics.blocks.length >= MAX_ITEMS) return toast('Eleman sınırına ulaştın.');
          mechanics.pulleys ??= [];
          const px = clamp(canvasW * 0.45 + (Math.random() - 0.5) * 140, 90, canvasW - 90);
          const py = 86;
          const len = 175;
          const bA = { id: mechanics.nextId++, x: px + len * 0.65, y: py + len * 0.75, initX: px + len * 0.65, initY: py + len * 0.75, vx: 0, vy: 0, ax: 0, ay: 0, mass: 2.0, size: 32, color: '#f59e0b', trail: [] };
          const p = { id: mechanics.nextId++, x: px, y: py, radius: 12, ropeLen: len, blockAId: bA.id, blockBId: null };
          mechanics.blocks.push(bA);
          mechanics.pulleys.push(p);
          mechanics.selectedId = p.id;
          renderInspector();
        }, '', 'pendulum'),
      ];
      addGroup('mech-body', 'Cisim ve Yüzey', mechBodyBtns, true);
      addGroup('mech-sys', 'Kuvvet ve Sistemler', mechSysBtns, true);
      paletteEl.appendChild(grid);
      addDivider();
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Sıfırla', () => {
        resetMechanicsDynamic(mechanics);
        paused = true;
        clocks.set('mechanics', 0);
        recentSamples.delete('mechanics');
        renderPalette();
        renderInspector();
        updateWorkbench();
      }, 'is-center'));
      row.appendChild(makeBtn('Sil', () => {
        const id = mechanics.selectedId;
        mechanics.blocks = mechanics.blocks.filter((b) => b.id !== id);
        mechanics.ramps = mechanics.ramps.filter((r) => r.id !== id);
        mechanics.springs = mechanics.springs.filter((s) => s.id !== id);
        mechanics.forces = mechanics.forces.filter((f) => f.id !== id);
        mechanics.pulleys = (mechanics.pulleys || []).filter((p) => p.id !== id);
        mechanics.selectedId = mechanics.blocks[0]?.id ?? null;
        renderInspector();
      }, 'is-danger is-center'));
      paletteEl.appendChild(row);
      addDivider();
      paletteEl.appendChild(makeBtn('Temizle', () => {
        mechanics.running = false;
        mechanics.blocks = []; mechanics.ramps = []; mechanics.springs = []; mechanics.forces = []; mechanics.pulleys = [];
        mechanics.selectedId = null;
        renderPalette();
        renderInspector();
      }, 'is-danger is-center'));
    } else if (activeTab === 'waves') {
      addTitle('Dalga Havuzu');
      addGroup('wave-src', 'Kaynaklar', [
        makeBtn('+ Dalga Kaynağı', () => {
          if (waves.sources.length >= 5) {
            toast('En fazla 5 dalga kaynağı ekleyebilirsin.');
            return;
          }
          const s = {
            id: waves.nextId++,
            x: clamp(canvasW * 0.3 + (Math.random() - 0.5) * 100, 45, canvasW - 45),
            y: clamp(canvasH * 0.5 + (Math.random() - 0.5) * 140, 45, canvasH - 45),
            freq: 2.2, amp: 1.0, phaseDeg: 0,
          };
          waves.sources.push(s);
          waves.selectedId = s.id;
          renderInspector();
        }, '', 'actuator'),
        makeBtn('+ Hareketli Kaynak (Doppler)', () => {
          if (waves.sources.length >= 5) return toast('En fazla 5 dalga kaynağı ekleyebilirsin.');
          const s = {
            id: waves.nextId++,
            x: clamp(canvasW * 0.25, 45, canvasW - 45),
            y: clamp(canvasH * 0.5, 45, canvasH - 45),
            freq: 2.2, amp: 1.0, phaseDeg: 0, vx: 42, vy: 0,
          };
          waves.sources.push(s);
          waves.selectedId = s.id;
          renderInspector();
        }, '', 'doppler'),
        makeBtn('+ Düzlem Dalga', () => {
          if (waves.sources.length >= 5) return toast('En fazla 5 dalga kaynağı ekleyebilirsin.');
          const s = {
            id: waves.nextId++,
            x: clamp(canvasW * 0.16, 48, canvasW - 60),
            y: canvasH * 0.5,
            freq: 2.0, amp: 1.0, phaseDeg: 0, plane: true,
          };
          waves.sources.push(s);
          waves.selectedId = s.id;
          renderInspector();
        }, '', 'plane'),
      ], true);
      addGroup('wave-env', 'Engel ve Ölçüm', [
        makeBtn('+ Bariyer / Yarık', () => {
          if (waves.barriers.length >= MAX_ITEMS) return toast('Bariyer sınırına ulaştın.');
          const bar = {
            id: waves.nextId++,
            x: canvasW * 0.55, y: canvasH * 0.5,
            len: Math.min(220, canvasH * 0.6), angle: 90,
            slits: 2, slitGap: 68, slitWidth: 24,
          };
          waves.barriers.push(bar);
          waves.selectedId = bar.id;
          renderInspector();
        }, '', 'barrier'),
        makeBtn('+ Sığlık Bölgesi', () => {
          waves.zones ??= [];
          if (waves.zones.length >= 6) return toast('En fazla 6 sığlık bölgesi ekleyebilirsin.');
          const z = {
            id: waves.nextId++,
            x: clamp(canvasW * 0.52, 40, canvasW - 220),
            y: clamp(canvasH * 0.28, 36, canvasH - 180),
            w: 170, h: 150, n: 1.55,
          };
          waves.zones.push(z);
          waves.selectedId = z.id;
          renderInspector();
        }, '', 'shallow'),
        makeBtn('Dalga probunu ortala', () => {
          waves.probe.x = canvasW * 0.72;
          waves.probe.y = canvasH * 0.5;
          waves.probe.history = [];
        }, '', 'probe'),
      ], true);
      paletteEl.appendChild(grid);
      addDivider();
      paletteEl.appendChild(makeBtn('Seçiliyi Sil', () => {
        const id = waves.selectedId;
        waves.sources = waves.sources.filter((s) => s.id !== id);
        waves.barriers = waves.barriers.filter((b) => b.id !== id);
        waves.zones = (waves.zones || []).filter((z) => z.id !== id);
        waves.selectedId = waves.sources[0]?.id ?? waves.barriers[0]?.id ?? waves.zones[0]?.id ?? null;
        renderInspector();
      }, 'is-danger is-center'));
      addDivider();
      paletteEl.appendChild(makeBtn('Temizle', () => {
        waves.sources = [];
        waves.barriers = [];
        waves.zones = [];
        waves.probe.history = [];
        waves.selectedId = null;
        renderInspector();
      }, 'is-danger is-center'));
    } else if (activeTab === 'fields') {
      addTitle('Alan Kaynakları');
      const spawnFd = (type) => {
        if (fields.items.length >= MAX_ITEMS) return toast('Alan kaynağı sınırına ulaştın.');
        const it = {
          id: fields.nextId++,
          type,
          x: clamp(canvasW * 0.5 + (Math.random() - 0.5) * 160, 50, canvasW - 50),
          y: clamp(canvasH * 0.5 + (Math.random() - 0.5) * 120, 50, canvasH - 50),
          q: type === 'charge_pos' ? 5 : type === 'charge_neg' ? -5 : type === 'plate' ? 8 : 0,
          angle: 0,
          moment: type === 'magnet' ? 6 : 0,
          current: (type === 'wire' || type === 'coil') ? 6 : 0,
        };
        fields.items.push(it);
        fields.selectedId = it.id;
        renderPalette();
        renderInspector();
      };
      addGroup('field-elec', 'Elektrik Kaynakları', [
        makeBtn('+ Pozitif yük', () => spawnFd('charge_pos'), '', 'charge_pos'),
        makeBtn('+ Negatif yük', () => spawnFd('charge_neg'), '', 'charge_neg'),
        makeBtn('+ Yüklü Levha', () => spawnFd('plate'), '', 'plate'),
      ], true);
      addGroup('field-mag', 'Manyetizma ve Prob', [
        makeBtn('+ Çubuk Mıknatıs', () => spawnFd('magnet'), '', 'magnet'),
        makeBtn('+ Akım taşıyan tel', () => spawnFd('wire'), '', 'wire'),
        makeBtn('+ Bobin (Solenoid)', () => spawnFd('coil'), '', 'coil'),
        makeBtn('Alan probunu ortala', () => {
          fields.probe.x = canvasW * 0.5;
          fields.probe.y = canvasH * 0.3;
        }, '', 'compass'),
      ], true);
      paletteEl.appendChild(grid);
      const {electric,magnetic}=fieldChannels(fields);
      const showMagnetic=magnetic&&(!electric||fields.showMagnetic);
      const channel=makeBtn(showMagnetic?'Alan çizimi · Manyetik':'Alan çizimi · Elektrik',()=>{
        fields.showMagnetic=!fields.showMagnetic;renderPalette();
      },showMagnetic?'is-toggle-on is-center':'is-center');
      channel.disabled=!electric||!magnetic;
      channel.setAttribute('aria-pressed',String(showMagnetic));
      paletteEl.appendChild(channel);
      addDivider();
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Döndür (+30°)', () => {
        const sel = fields.items.find((i) => i.id === fields.selectedId);
        if (sel && (sel.type === 'magnet' || sel.type === 'coil' || sel.type === 'plate')) {
          sel.angle = (sel.angle - 30) % 360;
          renderInspector();
        }
      }, 'is-center'));
      row.appendChild(makeBtn('Sil', () => {
        fields.items = fields.items.filter((i) => i.id !== fields.selectedId);
        fields.selectedId = fields.items[0]?.id ?? null;
        renderPalette();renderInspector();
      }, 'is-danger is-center'));
      paletteEl.appendChild(row);
      addDivider();
      paletteEl.appendChild(makeBtn('Temizle', () => {
        fields.items = [];
        fields.selectedId = null;
        renderPalette();renderInspector();
      }, 'is-danger is-center'));
    } else if (activeTab === 'fluids') {
      addTitle('Cisim Ekle');
      const spawnMat = (matKey) => {
        if (fluids.blocks.length >= MAX_ITEMS) return toast('Cisim sınırına ulaştın.');
        const mat = MATERIAL_PRESETS[matKey];
        const b = {
          id: fluids.nextId++,
          matKey,
          x: clamp(canvasW * 0.5 + (Math.random() - 0.5) * 140, 100, canvasW - 100),
          y: Math.max(70, canvasH * 0.26),
          vy: 0,
          mass: mat.defaultMass,
          temp: mat.defaultTemp,
          size: 52,
          fSub: 0, fk: 0, weight: 0,
        };
        fluids.blocks.push(b);
        fluids.selectedId = b.id;
        renderInspector();
      };
      addGroup('fluid-samples', 'Katı Numuneler', [
        makeBtn('+ Mantar', () => spawnMat('cork'), '', 'cork'),
        makeBtn('+ Ahşap Blok', () => spawnMat('wood'), '', 'wood'),
        makeBtn('+ Buz', () => spawnMat('ice'), '', 'ice'),
        makeBtn('+ Tuğla', () => spawnMat('brick'), '', 'brick'),
        makeBtn('+ Alüminyum', () => spawnMat('aluminum'), '', 'aluminum'),
        makeBtn('+ Demir', () => spawnMat('iron'), '', 'iron'),
        makeBtn('+ Bakır', () => spawnMat('copper'), '', 'copper'),
        makeBtn('+ Altın', () => spawnMat('gold'), '', 'gold'),
      ], true);
      paletteEl.appendChild(grid);
      addDivider();
      addTitle('Sıvı Türü');
      const seg = document.createElement('div');
      seg.className = 'sb-seg sb-seg-fluids';
      ['water', 'oil', 'glycerin', 'mercury'].forEach((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = FLUID_TYPES[k].name;
        if (fluids.fluidKey === k) b.classList.add('is-active');
        b.addEventListener('click', () => {
          const before = snapshot();
          const volume=fluids.fluidMass/FLUID_TYPES[fluids.fluidKey].rho;
          fluids.fluidKey = k;
          fluids.fluidMass=volume*FLUID_TYPES[k].rho;
          fluids.tempHistory = [];
          renderPalette();
          renderInspector();
          remember(before);
        });
        seg.appendChild(b);
      });
      paletteEl.appendChild(seg);
      addDivider();
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Sil', () => {
        fluids.blocks = fluids.blocks.filter((b) => b.id !== fluids.selectedId);
        fluids.selectedId = fluids.blocks[0]?.id ?? null;
        renderInspector();
      }, 'is-danger is-center'));
      row.appendChild(makeBtn('Temizle', () => {
        fluids.blocks = [];
        fluids.tempHistory = [];
        fluids.selectedId = null;
        renderInspector();
      }, 'is-danger is-center'));
      paletteEl.appendChild(row);
    } else if (activeTab === 'gas') {
      addTitle('Piston ve ölçüm araçları');
      addGroup('gas-tools', 'Ölçüm ve Görünüm', [['sensor','Manometre'],['thermometer','Termometre'],['molecules','Tanecikler']].map(([field,label]) => {
        const button=makeBtn(label,()=>{gas[field]=!gas[field];renderPalette();renderInspector();},gas[field]?'is-toggle-on':'',field);
        button.setAttribute('aria-pressed',String(gas[field]));
        return button;
      }), true);
      paletteEl.appendChild(grid);
    } else if (activeTab === 'heat') {
      addTitle('Isı Deney Düzenekleri');
      addGroup('heat-setups', 'Hazır Isı Deneyleri', HEAT_EXPERIMENTS.map(([id, label]) => {
        const toolKey = id === 'ice' ? 'iceMelt' : id;
        const btn = makeBtn(label, () => {
          loadExperiment('heat', id);
          paused = true;
          clocks.set('heat', 0);
          renderPalette();
          renderInspector();
        }, heat.mode === id ? 'is-toggle-on' : '', toolKey);
        btn.setAttribute('aria-pressed', String(heat.mode === id));
        return btn;
      }), true);
      paletteEl.appendChild(grid);
      addDivider();
      paletteEl.appendChild(makeBtn('Düzeneği Sıfırla', () => {
        loadExperiment('heat', heat.mode || 'heating');
        paused = true;
        clocks.set('heat', 0);
        renderPalette();
        renderInspector();
      }, 'is-center'));
    } else if (activeTab === 'quantum') {
      addTitle('Atom ve ışıma araçları');
      addGroup('quantum-tools', 'Atom, Işıma ve Tayf', [
        ['source','+ Işık Kaynağı'],
        ['tube','+ Fotoelektrik Tüp'],
        ['furnace','+ Siyah Cisim Fırını'],
        ['spectrum','+ Gaz Tayf Tüpü (H/He/Na)'],
      ].map(([type,label]) =>
        makeBtn(label,()=>{
          if(quantum.elements.length>=MAX_ITEMS) return toast('Eleman sınırına ulaştın.');
          const x=type==='source'?190:type==='tube'?680:450;
          const y=135+(quantum.elements.filter(e=>e.type===type).length%3)*135;
          const item=makeQuantumElement(type,quantum.nextId++,x,y);
          quantum.elements.push(item);
          quantum.selectedId=item.id;
          renderInspector();
        }, '', type)
      ), true);
      paletteEl.appendChild(grid);
      addDivider();
      paletteEl.appendChild(makeBtn('Seçiliyi Sil',()=>removeSelection(),'is-danger'));
      paletteEl.appendChild(makeBtn('Temizle',()=>{quantum.elements=[];quantum.selectedId=null;renderInspector();},'is-danger'));
    } else if (activeTab === 'solidstate') {
      addTitle('Katıhâl Numuneleri');
      addGroup('ss-materials', 'Malzeme Numuneleri', Object.entries(SOLID_MATERIALS).map(([key, mat]) => {
        const b = makeBtn(mat.name, () => {
          solidstate.material = key;
          renderPalette();
          renderInspector();
        }, solidstate.material === key ? 'is-toggle-on' : '', key);
        b.setAttribute('aria-pressed', String(solidstate.material === key));
        return b;
      }), true);
      addGroup('ss-cryo', 'Sıcaklık Kısayolları', [
        ['Sıvı Helyum (4 K)', 4],
        ['Sıvı Azot (77 K)', 77],
        ['Oda Sıcaklığı (300 K)', 300],
        ['Yüksek Sıcaklık (500 K)', 500],
      ].map(([label, temp]) => makeBtn(label, () => {
        solidstate.temperature = temp;
        renderInspector();
      }, Math.abs(solidstate.temperature - temp) < 4 ? 'is-toggle-on is-center' : 'is-center')), true);
      paletteEl.appendChild(grid);
    } else if (activeTab === 'nuclear') {
      addTitle('Radyoaktivite ve Zırhlama');
      addGroup('nuc-sources', 'Radyoaktif Kaynaklar', Object.entries(NUCLEAR_SOURCES).map(([key, src]) => {
        const b = makeBtn(src.name, () => {
          nuclear.sourceType = key;
          nuclear.halfLife = src.halfLife;
          nuclear.t = 0;
          clocks.set('nuclear', 0);
          renderPalette();
          renderInspector();
        }, nuclear.sourceType === key ? 'is-toggle-on' : '', key);
        b.setAttribute('aria-pressed', String(nuclear.sourceType === key));
        return b;
      }), true);
      addGroup('nuc-shields', 'Zırh Plakaları Ekle', Object.entries(NUCLEAR_SHIELDS).map(([key, sh]) =>
        makeBtn(`+ ${sh.name}`, () => {
          if (nuclear.shields.length >= 6) return toast('En fazla 6 zırh plakası yerleştirebilirsin.');
          const x = clamp(320 + nuclear.shields.length * 76, 230, nuclear.detectorX - 65);
          const item = { id: nuclear.nextId++, type: key, x, thicknessMm: sh.defaultMm };
          nuclear.shields.push(item);
          nuclear.selectedId = item.id;
          renderInspector();
        }, '', key)
      ), true);
      paletteEl.appendChild(grid);
      addDivider();
      const row = document.createElement('div');
      row.className = 'sb-btn-row';
      row.appendChild(makeBtn('Zırhı Sil', () => removeSelection(), 'is-danger is-center'));
      row.appendChild(makeBtn('Zırhları Temizle', () => { nuclear.shields = []; nuclear.selectedId = null; renderInspector(); }, 'is-danger is-center'));
      paletteEl.appendChild(row);
    } else if (activeTab === 'plasma') {
      addTitle('Parçacık Demetleri');
      addGroup('plasma-beams', 'Parçacık Türleri (Aç/Kapat)', Object.entries(PARTICLE_SPECIES).map(([key, sp]) => {
        const active = (plasma.particles || []).includes(key);
        const b = makeBtn(sp.name, () => {
          const list = new Set(plasma.particles || []);
          if (list.has(key) && list.size > 1) list.delete(key);
          else list.add(key);
          plasma.particles = [...list];
          renderPalette();
          renderInspector();
        }, active ? 'is-toggle-on' : '', key);
        b.setAttribute('aria-pressed', String(active));
        return b;
      }), true);
      paletteEl.appendChild(grid);
      addDivider();
      paletteEl.appendChild(makeBtn('B Yönünü Ters Çevir (⊗ ↔ ⊙)', () => {
        plasma.fieldB = Number((-plasma.fieldB).toFixed(3));
        renderInspector();
        toast(`Manyetik alan ters çevrildi: B = ${plasma.fieldB.toFixed(2)} T`);
      }, 'is-center'));
      paletteEl.appendChild(makeBtn('Wien Dengesi Kur (E = vB)', () => {
        const info = evaluatePlasma(plasma);
        const p = info.primary;
        if (p && Math.abs(plasma.fieldB) > 0.01) {
          plasma.fieldE = clamp(Math.round((p.speed * plasma.fieldB) / 1000), -600, 600);
          renderInspector();
          toast(`Wien dengesi ayarlandı: E = ${plasma.fieldE} kV/m`);
        }
      }, 'is-center'));
    }
    grid.scrollLeft = scroll;
    updateTrayControls();
    syncGroupCollapseButton();
  }

  function removeSelection() {
    if (activeTab==='circuit') { deleteSelectedCircuit(); return; }
    const st=states[activeTab];
    const id=st.selectedId;
    if (id==null) return;
    for(const key of layouts[activeTab]) st[key]=st[key].filter(item=>item.id!==id);
    if(activeTab==='fields') renderPalette();
    if(activeTab==='mechanics') for(const part of [...st.forces,...st.springs]) {
      if(part.attachedBlockId===id) part.attachedBlockId=null;
    }
    st.selectedId=null;
    renderInspector();
  }


  function deleteSelectedCircuit() {
    if (circuit.selectedWireId) {
      circuit.wires = circuit.wires.filter((w) => w.id !== circuit.selectedWireId);
      circuit.selectedWireId = null;
    } else if (circuit.selectedCompId) {
      const id = circuit.selectedCompId;
      circuit.components = circuit.components.filter((c) => c.id !== id);
      circuit.wires = circuit.wires.filter((w) => w.from.compId !== id && w.to.compId !== id);
      circuit.selectedCompId = circuit.components[0]?.id ?? null;
      if (circuit.wireStart?.compId === id) circuit.wireStart = null;
    }
    circuit.hoverWireId = null;
    solveCircuitMNA(circuit);
    renderInspector();
    renderCircuitTools();
  }

  /* ---------------- RIGHT INSPECTOR BUILDER ---------------- */

  function addSlider(parent, label, value, min, max, step, unit, onInput) {
    const decimals = String(step).split('.')[1]?.length ?? 0;
    const wrap = document.createElement('div');
    wrap.className = 'sb-field';
    const head = document.createElement('div');
    head.className = 'sb-field-head';
    const lbl = document.createElement('span');
    lbl.innerHTML = formatMathHTML(label);
    const valEl = document.createElement('span');
    valEl.className = 'sb-mono';
    valEl.innerHTML = formatMathHTML(`${Number(value).toFixed(decimals)} ${unit}`.trim());
    head.appendChild(lbl);
    head.appendChild(valEl);
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.setAttribute('aria-label', label);
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step);
    inp.value = String(value);
    let before = null;
    inp.addEventListener('input', () => {
      before ??= snapshot();
      const v = Number(inp.value);
      valEl.innerHTML = formatMathHTML(`${v.toFixed(decimals)} ${unit}`.trim());
      onInput(v);
    });
    const recordChange = () => { if (before) remember(before); before = null; };
    inp.addEventListener('change', recordChange);
    inp.addEventListener('blur', recordChange);
    wrap.appendChild(head);
    wrap.appendChild(inp);
    parent.appendChild(wrap);
  }

  function createReadoutGrid(items) {
    const g = document.createElement('div');
    g.className = 'sb-readout-grid';
    items.forEach((it) => {
      const s = document.createElement('div');
      s.className = `sb-stat ${it.wide ? 'is-wide' : ''}`.trim();
      const l = document.createElement('span');
      l.className = 'sb-stat-label';
      l.innerHTML = formatMathHTML(it.label);
      const v = document.createElement('span');
      v.className = `sb-stat-val ${it.cls || ''}`.trim();
      if (it.id) v.dataset.statId = it.id;
      v.innerHTML = formatMathHTML(it.val);
      s.appendChild(l);
      s.appendChild(v);
      g.appendChild(s);
    });
    return g;
  }

  function sceneObjects() {
    if (activeTab === 'circuit') return circuit.components.map(item => [item, item.type, 'circuit_comp']);
    if (activeTab === 'optics') return optics.elements.map(item => [item, item.type, 'optics']);
    if (activeTab === 'mechanics') {
      return [
        ...mechanics.blocks.map(item => [item, 'block', 'mech_block']),
        ...mechanics.ramps.map(item => [item, 'ramp', 'mech_ramp']),
        ...mechanics.springs.map(item => [item, 'spring', 'mech_spring']),
        ...mechanics.forces.map(item => [item, 'force', 'mech_force']),
        ...(mechanics.pulleys || []).map(item => [item, item.blockBId ? 'pulley' : 'pendulum', 'mech_pulley']),
      ];
    }
    if (activeTab === 'waves') return [
      ...waves.sources.map(item => [item, item.plane ? 'plane' : (item.vx || item.vy) ? 'doppler' : 'actuator', 'waves_src']),
      ...waves.barriers.map(item => [item, 'barrier', 'waves_bar']),
      ...(waves.zones || []).map(item => [item, 'shallow', 'waves_zone']),
    ];
    if (activeTab === 'fields') return fields.items.map(item => [item, item.type, 'fields_item']);
    if (activeTab === 'fluids') return fluids.blocks.map(item => [item, item.matKey, 'fluids_block']);
    if (activeTab === 'quantum') return quantum.elements.map(item => [item, item.type, 'quantum']);
    if (activeTab === 'nuclear') return (nuclear.shields || []).map(item => [item, item.type, 'nuclear_shield']);
    return [];
  }

  function selectedObjectId() {
    return activeTab === 'circuit' ? circuit.selectedCompId : states[activeTab].selectedId;
  }

  function toolName(type) {
    return TOOL_NAMES[type] ?? CIRCUIT_INSTRUMENTS[type]?.[0] ?? MATERIAL_PRESETS[type]?.name;
  }

  function toolPurpose(type) {
    if (activeTab === 'fluids') {
      const sample = MATERIAL_PRESETS[type];
      if (sample) return `${sample.rho.toLocaleString('tr-TR')} kg/m³`;
    }
    return TOOL_PURPOSE[type] || '';
  }

  function updateObjectPicker() {
    const picker = modalEl.querySelector('#sbObjectSelect');
    const options = sceneObjects();
    picker.parentElement.hidden = !options.length;
    if (!options.length) return;
    const chosen = selectedObjectId();
    picker.replaceChildren(new Option('Nesne seç', ''), ...options.map(([item,type]) => {
      return new Option(`${toolName(type)} · ${item.id}`, item.id);
    }));
    picker.value = chosen ?? '';
  }

  function renderObjectDetail(parameters) {
    parameters.querySelector('.sb-object-detail')?.remove();
    const selected = sceneObjects().find(([item]) => item.id === selectedObjectId());
    if (!selected) return;
    const [, type] = selected;
    const detail = document.createElement('div');
    detail.className = 'sb-object-detail';
    const copy = document.createElement('div');
    copy.className = 'sb-object-copy';
    const name = document.createElement('strong');
    name.textContent = toolName(type);
    const purpose = document.createElement('small');
    purpose.textContent = toolPurpose(type);
    copy.append(name, purpose);
    detail.append(toolPreview(activeTab, type, 'sb-object-image'), copy);
    parameters.prepend(detail);
  }

  function renderInspector() {
    if (!inspectorEl) return;
    updateObjectPicker();
    const { parameters, measurements, graph } = inspectorPanes;
    parameters.replaceChildren();
    measurements.replaceChildren();
    graph.replaceChildren();
    renderObjectDetail(parameters);

    const addTitle = (txt, target = parameters) => {
      const d = document.createElement('div');
      d.className = 'sb-sec-title';
      d.textContent = txt;
      target.appendChild(d);
    };

    if (activeTab === 'circuit') {
      const card = document.createElement('div');
      card.className = 'sb-card';
      const sel = circuit.components.find((c) => c.id === circuit.selectedCompId);
      if (sel) {
        if (sel.type === 'battery') {
          addSlider(card, 'Gerilim (V)', sel.voltage, 1, 24, 1, 'V', (v) => {
            sel.voltage = v;
            solveCircuitMNA(circuit);
          });
        } else if (sel.type === 'current') {
          addSlider(card, 'Akım', sel.current, -2, 2, 0.05, 'A', (v) => { sel.current = v; solveCircuitMNA(circuit); });
        } else if (sel.type === 'thermistor') {
          addSlider(card, 'Sıcaklık', sel.temp, -10, 100, 1, '°C', (v) => { sel.temp = v; solveCircuitMNA(circuit); });
        } else if (sel.type === 'ldr') {
          addSlider(card, 'Bağıl Işık Şiddeti', sel.light, 0, 100, 1, '%', (v) => { sel.light = v; solveCircuitMNA(circuit); });
        } else if (sel.type === 'resistor' || sel.type === 'bulb') {
          addSlider(card, 'Direnç (R)', sel.resistance, ...RESISTANCE_RANGE, 'Ω', (v) => {
            sel.resistance = v;
            solveCircuitMNA(circuit);
          });
        } else if (sel.type === 'rheostat') {
          addSlider(card, 'Sürgü Direnci (R)', sel.resistance ?? 50, 1, 500, 1, 'Ω', (v) => {
            sel.resistance = v;
            solveCircuitMNA(circuit);
          });
        } else if (sel.type === 'motor') {
          addSlider(card, 'Motor İç Direnci', sel.resistance ?? 12, 2, 60, 1, 'Ω', (v) => {
            sel.resistance = v;
            solveCircuitMNA(circuit);
          });
        } else if (sel.type === 'fuse') {
          addSlider(card, 'Sigorta Eşiği', sel.rating ?? 1.5, 0.2, 5, 0.1, 'A', (v) => {
            sel.rating = v;
            solveCircuitMNA(circuit);
          });
          const rst = document.createElement('button');
          rst.type = 'button';
          rst.className = `sb-btn is-center ${sel.blown ? 'is-danger' : ''}`;
          rst.textContent = sel.blown ? 'Sigortayı Yenile (Attı!)' : 'Sigorta Sağlam';
          rst.disabled = !sel.blown;
          rst.addEventListener('click', () => {
            const before = snapshot();
            sel.blown = false;
            solveCircuitMNA(circuit);
            renderInspector();
            remember(before);
          });
          card.appendChild(rst);
        } else if (sel.type === 'capacitor') {
          addSlider(card, 'Sığa (C)', sel.capacitance ?? 100, 10, 1000, 10, 'µF', (v) => {
            sel.capacitance = v;
            solveCircuitMNA(circuit);
          });
          const dch = document.createElement('button');
          dch.type = 'button';
          dch.className = 'sb-btn is-center';
          dch.textContent = `Deşarj Et (${(sel.vc ?? 0).toFixed(1)} V)`;
          dch.addEventListener('click', () => {
            const before = snapshot();
            sel.vc = 0;
            solveCircuitMNA(circuit);
            renderInspector();
            remember(before);
          });
          card.appendChild(dch);
        } else if (sel.type === 'switch') {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `sb-btn is-center ${sel.closed ? 'is-toggle-on' : ''}`;
          btn.textContent = sel.closed ? 'Anahtar kapalı' : 'Anahtar açık';
          btn.setAttribute('aria-pressed',String(sel.closed));
          btn.addEventListener('click', () => {
            const before=snapshot();
            sel.closed = !sel.closed;
            solveCircuitMNA(circuit);
            renderInspector();
            remember(before);
          });
          card.appendChild(btn);
        }
        if (sel.type==='ammeter' || sel.type==='voltmeter') {
          const readings=document.createElement('button');
          readings.type='button';
          readings.className='sb-btn';
          readings.dataset.openMeasurements='';
          readings.textContent='Ölçümleri aç';
          card.appendChild(readings);
        }
        addTitle(toolName(sel.type), measurements);
        if (['battery','current','ammeter','voltmeter','bulb','switch','led','diode','rheostat','motor','buzzer','fuse','capacitor'].includes(sel.type)) {
          const model = document.createElement('p');
          model.className = 'sb-empty-note';
          model.textContent = {
            battery:'İdeal DC kaynak.',
            current:'İdeal DC kaynak. Pozitif akım, A ucundan B ucuna akar.',
            ammeter:'Seri bağla. İç direnç 0,01 Ω.',
            voltmeter:'Paralel bağla. Giriş direnci 10 MΩ.',
            bulb:'Sabit dirençli ampul modeli.',
            rheostat:'1 Ω – 500 Ω arası sürekli ayarlanabilir sürgülü reosta.',
            switch:'Temas direnci 0,01 Ω.',
            diode:'Silisyum diyot modeli: tek yönlü iletim eşiği ~0,7 V (A → B).',
            led:'Doğrusal olmayan diyot modeli: iletim eşiği ~1,8 V (A → B).',
            motor:'DC motor modeli: geçen akımın yönüne ve büyüklüğüne göre döner (Başlat ile izle).',
            buzzer:'Elektromanyetik zil / buzzer (30 Ω): |I| > 50 mA olduğunda ses halkaları yayar.',
            fuse:'Akım eşiği aşıldığında devreyi keser.',
            capacitor:'RC zaman adımlı sığaç modeli (başlat ile şarj/deşarj izlenir).'
          }[sel.type];
          card.appendChild(model);
        }
        measurements.appendChild(createReadoutGrid([
          { label: 'Akım (A → B)', val: '—', id: 'c_sel_i', cls: 'is-accent' },
          { label: 'Gerilim (B − A)', val: '—', id: 'c_sel_v' },
          { label: 'Soğurulan güç', val: '—', id: 'c_sel_p', wide: true },
        ]));
      } else if (circuit.selectedWireId) {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Kablo seçili.';
        card.appendChild(p);
      } else {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Tezgâhtan bir araç seç.';
        card.appendChild(p);
      }
      if (card.childElementCount) parameters.appendChild(card);

      addTitle('Devre', measurements);
      const multipleSources = circuit.components.filter(c => c.type === 'battery' || c.type === 'current').length > 1;
      measurements.appendChild(createReadoutGrid([
        { label: multipleSources ? 'Kaynak akımı büyüklükleri toplamı' : 'Kaynak akımı büyüklüğü', val: '—', id: 'c_tot_i', cls: 'is-accent' },
        { label: 'Yüklerin gücü', val: '—', id: 'c_tot_p' },
        { label: 'Eleman / Kablo', val: `${circuit.components.length} / ${circuit.wires.length}`, id: 'c_cnt', wide: true },
      ]));
    } else if (activeTab === 'optics') {
      const card = document.createElement('div');
      card.className = 'sb-card';
      const sel = optics.elements.find((e) => e.id === optics.selectedId);
      if (sel) {
        addSlider(card, 'Açı (+x ekseninden)', normalizeDeg(180 - sel.angle) - 180, -180, 180, 1, '°', (v) => { sel.angle = -v; });
        if (sel.type === 'slab') {
          addSlider(card,'Camın Kırılma İndisi',sel.index ?? 1.5,1.1,2.2,0.01,'',(v)=>{sel.index=v;});
        }
        if (sel.type === 'convex' || sel.type === 'concave' || sel.type === 'mirror_concave' || sel.type === 'mirror_convex') {
          addSlider(card, 'Odak Uzaklığı (f)', sel.f, 40, 240, 5, 'cm', (v) => { sel.f = v; });
        }
        if (sel.type === 'filter') {
          const seg = document.createElement('div');
          seg.className = 'sb-seg';
          [['red', 'Kırmızı'], ['green', 'Yeşil'], ['blue', 'Mavi']].forEach(([col, lbl]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = lbl;
            if ((sel.filterColor || 'red') === col) b.classList.add('is-active');
            b.addEventListener('click', () => {
              const before = snapshot();
              sel.filterColor = col;
              renderInspector();
              remember(before);
            });
            seg.appendChild(b);
          });
          card.appendChild(seg);
        }
        if (sel.type === 'object') {
          addSlider(card, 'Cisim Boyu', sel.halfLen || 46, 18, 90, 2, 'px', (v) => { sel.halfLen = v; });
        }
      } else {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Tezgâhtan bir araç seç.';
        card.appendChild(p);
      }
      if (card.childElementCount) parameters.appendChild(card);
      measurements.appendChild(createReadoutGrid([
        { label: 'Aktif Işın', val: String(optics.lastStats.rays), id: 'o_rays' },
        { label: 'Etkileşim', val: String(optics.lastStats.interactions), id: 'o_int', cls: 'is-accent' },
        { label: 'Işın yönü (+x ekseninden)', val: '—', id: 'o_ang' },
        { label: 'Mercek gücü', val: '—', id: 'o_pow' },
      ]));
    } else if (activeTab === 'mechanics') {
      const card = document.createElement('div');
      card.className = 'sb-card';
      const selB = mechanics.blocks.find((b) => b.id === mechanics.selectedId);
      const selR = mechanics.ramps.find((r) => r.id === mechanics.selectedId);
      const selS = mechanics.springs.find((s) => s.id === mechanics.selectedId);
      const selF = mechanics.forces.find((f) => f.id === mechanics.selectedId);
      const selP = (mechanics.pulleys || []).find((p) => p.id === mechanics.selectedId);

      if (selB) {
        addSlider(card, 'Kütle (m)', selB.mass, 0.5, 20, 0.5, 'kg', (v) => { selB.mass = v; });
      } else if (selR) {
        addSlider(card, 'Eğim Açısı (θ)', selR.angle, 8, 55, 1, '°', (v) => { updateRampWithSeatedBlocks(mechanics, selR, () => { selR.angle = v; }); });
        addSlider(card, 'Sürtünme (μ)', selR.mu, 0, 0.7, 0.02, '', (v) => { selR.mu = v; });
        addSlider(card, 'Taban uzunluğu', selR.width / PIXELS_PER_METER, 3, 8.5, 0.25, 'm', (v) => { updateRampWithSeatedBlocks(mechanics, selR, () => { selR.width = v * PIXELS_PER_METER; }); });
      } else if (selS) {
        addSlider(card, 'Yay Sabiti (k)', selS.k, 10, 200, 5, 'N/m', (v) => { selS.k = v; });
        addSlider(card, 'Doğal Boy (L₀)', selS.restLen / PIXELS_PER_METER, 1.25, 5, 0.125, 'm', (v) => { selS.restLen = v * PIXELS_PER_METER; });
      } else if (selF) {
        addSlider(card, 'Büyüklük (F)', selF.mag, 5, 150, 5, 'N', (v) => { selF.mag = v; });
        addSlider(card, 'Yön (+x ekseninden)', -selF.angle, -180, 180, 5, '°', (v) => { selF.angle = -v; });
      } else if (selP) {
        addSlider(card, 'İp Uzunluğu', selP.ropeLen || 180, 90, 340, 5, 'px', (v) => { selP.ropeLen = v; });
        if (selP.blockBId) addSlider(card, 'Makara Yarıçapı', selP.radius || 18, 12, 34, 1, 'px', (v) => { selP.radius = v; });
      } else {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Tezgâhtan bir araç seç.';
        card.appendChild(p);
      }
      if (card.childElementCount) parameters.appendChild(card);

      measurements.appendChild(createReadoutGrid([
        { label: 'Hız |v|', val: '0.00 m/s', id: 'm_v', cls: 'is-accent' },
        { label: 'Ortalama ivme |a|', val: '0.00 m/s²', id: 'm_a' },
        { label: 'Kinetik (E_k)', val: '0.0 J', id: 'm_ek' },
        { label: 'Potansiyel (E_p)', val: '0.0 J', id: 'm_ep' },
      ]));
    } else if (activeTab === 'waves') {
      const card = document.createElement('div');
      card.className = 'sb-card';
      const selS = waves.sources.find((s) => s.id === waves.selectedId);
      const selB = waves.barriers.find((b) => b.id === waves.selectedId);
      const selZ = (waves.zones || []).find((z) => z.id === waves.selectedId);
      if (selS) {
        addSlider(card, 'Frekans (f)', selS.freq, 0.5, 4.5, 0.1, 'Hz', (v) => { selS.freq = v; });
        addSlider(card, 'Genlik (A)', selS.amp, 0.2, 2.0, 0.1, '', (v) => { selS.amp = v; });
        addSlider(card, 'Faz (φ)', selS.phaseDeg, 0, 360, 15, '°', (v) => { selS.phaseDeg = v; });
        addSlider(card, 'Hız X (Doppler)', (selS.vx || 0) / PIXELS_PER_METER, -1.6, 1.6, 0.05, 'm/s', (v) => { selS.vx = v * PIXELS_PER_METER; });
        addSlider(card, 'Hız Y (Doppler)', (selS.vy || 0) / PIXELS_PER_METER, -1.6, 1.6, 0.05, 'm/s', (v) => { selS.vy = v * PIXELS_PER_METER; });
      } else if (selB) {
        const seg = document.createElement('div');
        seg.className = 'sb-seg';
        [0, 1, 2].forEach((n) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = n === 0 ? 'Duvar' : n === 1 ? 'Tek Yarık' : 'Çift Yarık';
          if (selB.slits === n) b.classList.add('is-active');
          b.addEventListener('click', () => { const before=snapshot(); selB.slits = n; renderInspector(); remember(before); });
          seg.appendChild(b);
        });
        card.appendChild(seg);
        addSlider(card, 'Açı (θ)', selB.angle, 0, 180, 5, '°', (v) => { selB.angle = v; });
        if (selB.slits === 2) addSlider(card,'Yarık Aralığı',selB.slitGap,32,150,2,'px',(v)=>{selB.slitGap=v;});
        if (selB.slits > 0) {
          addSlider(card, 'Yarık Genişliği', selB.slitWidth, 12, 48, 2, 'px', (v) => { selB.slitWidth = v; });
        }
      } else if (selZ) {
        addSlider(card, 'Kırılma İndisi (n)', selZ.n ?? 1.55, 1.1, 2.4, 0.05, '', (v) => { selZ.n = v; });
        addSlider(card, 'Genişlik', selZ.w, 60, 360, 10, 'px', (v) => { selZ.w = v; });
        addSlider(card, 'Yükseklik', selZ.h, 60, 320, 10, 'px', (v) => { selZ.h = v; });
      } else {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Tezgâhtan bir araç seç.';
        card.appendChild(p);
      }
      if (card.childElementCount) parameters.appendChild(card);

      if (waves.barriers.length) {
        const model = document.createElement('p');
        model.className = 'sb-empty-note';
        model.textContent = 'Yarık kırınımı Huygens yaklaşımıyla hesaplanır. Duvarlar soğurucu kabul edilir.';
        measurements.appendChild(model);
      }
      measurements.appendChild(createReadoutGrid([
        { label: 'Bağıl yer değiştirme', val: '0.00', id: 'w_u', cls: 'is-accent' },
        { label: 'Ölçülen tepe', val: '—', id: 'w_peak' },
        { label: 'Dalga boyu (λ)', val: '—', id: 'w_lambda' },
        { label: 'Kaynak frekansları', val: '—', id: 'w_state' },
      ]));
    } else if (activeTab === 'fields') {
      const card = document.createElement('div');
      card.className = 'sb-card';
      const sel = fields.items.find((i) => i.id === fields.selectedId);
      if (sel) {
        if (sel.type === 'charge_pos' || sel.type === 'charge_neg') {
          addSlider(card, 'Elektrik Yükü (q)', sel.q, -10, 10, 1, 'μC', (v) => {
            sel.q = v;
            const type = sel.q >= 0 ? 'charge_pos' : 'charge_neg';
            if (sel.type !== type) {
              sel.type = type;
              updateObjectPicker();
              renderObjectDetail(parameters);
            }
          });
        } else if (sel.type === 'magnet') {
          addSlider(card, 'Kutup açısı (+x ekseninden)', normalizeDeg(-sel.angle), 0, 360, 5, '°', (v) => { sel.angle = -v; });
          addSlider(card, 'Manyetik Dipol Momenti', sel.moment, 0, 12, 1, 'A·m²', (v) => { sel.moment = v; });
        } else if (sel.type === 'wire') {
          addSlider(card, 'Tel Akımı (I)', sel.current, -10, 10, 1, 'A', (v) => { sel.current = v; });
        } else if (sel.type === 'coil') {
          addSlider(card, 'Bobin açısı (+x ekseninden)', normalizeDeg(-sel.angle), 0, 360, 5, '°', (v) => { sel.angle = -v; });
          addSlider(card, 'Bobin Akımı (I)', sel.current ?? 6, -12, 12, 1, 'A', (v) => { sel.current = v; });
        } else if (sel.type === 'plate') {
          addSlider(card, 'Levha açısı (+x ekseninden)', normalizeDeg(-sel.angle), 0, 360, 5, '°', (v) => { sel.angle = -v; });
          addSlider(card, 'Levha Yükü (q)', sel.q ?? 8, -15, 15, 1, 'μC', (v) => { sel.q = v; });
        }
      } else {
        const p = document.createElement('div');
        p.className = 'sb-empty-note';
        p.textContent = 'Tezgâhtan bir araç seç.';
        card.appendChild(p);
      }
      if (card.childElementCount) parameters.appendChild(card);

      measurements.appendChild(createReadoutGrid([
        { label: 'Elektrik |E|', val: '0.00 kN/C', id: 'f_e', cls: 'is-accent' },
        { label: 'Manyetik |B|', val: '0.00 µT', id: 'f_b' },
        { label: 'Yön (+x ekseninden)', val: '—', id: 'f_ang', wide: true },
      ]));
    } else if (activeTab === 'fluids') {
      const fluid=FLUID_TYPES[fluids.fluidKey];
      addSlider(parameters,'Sıvı hacmi',1000*fluids.fluidMass/fluid.rho,1,14,0.1,'L',
        v=>{fluids.fluidMass=v*fluid.rho/1000;});
      addSlider(parameters,'Prob derinliği',fluids.probeDepth*100,0,100,1,'%',
        v=>{fluids.probeDepth=v/100;});
      const sel=fluids.blocks.find(b=>b.id===fluids.selectedId);
      if (sel) {
        addSlider(parameters,'Cisim kütlesi',sel.mass,0.2,8,0.1,'kg',v=>{sel.mass=v;});
      }
      if (fluids.thermal) {
        const tc = document.createElement('canvas');
        tc.className = 'sb-mini-canvas';
        tc.width = 250;
        tc.height = 100;
        tc.dataset.miniCanvas = 'fluids';
        tc.setAttribute('aria-label', 'Eski düzenek için sıcaklık grafiği');
        graph.appendChild(tc);
      }
      measurements.appendChild(createReadoutGrid([
        {label:'Gösterge basıncı',val:'—',id:'fl_p',cls:'is-accent'},
        {label:'Yüzeyden derinlik',val:'—',id:'fl_h'},
        {label:'Kaldırma kuvveti',val:'—',id:'fl_fk'},
        {label:'Batan hacim oranı',val:'—',id:'fl_sub'},
        {label:'Ağırlık',val:'—',id:'fl_weight'},
        ...(fluids.thermal?[{label:'Sıvı sıcaklığı',val:'—',id:'fl_tf'},{label:'Denge sıcaklığı',val:'—',id:'fl_teq'}]:[])
      ]));
      const assumptions=document.createElement('p');
      assumptions.className='sb-empty-note';
      assumptions.textContent=fluids.thermal?'Eski ısı alışverişi modeli sabit öz ısı kullanır. Faz değişimi için Isı ve Sıcaklık tezgâhını aç.':
        'Açık tankta gösterge basıncı ρgh. Cisimler birbirleriyle çarpışmadan düşey hareket eder. Sıvının, tank tabanındaki cisimlerin altına ulaşabildiği varsayılır.';
      measurements.appendChild(assumptions);
    } else if (activeTab === 'heat') {
      const editHeat = (key,value) => {
        heat[key] = value;
        heat.t = 0;
        paused = true;
        clocks.set(activeTab,0);
        recentSamples.delete(activeTab);
        updateWorkbench();
      };
      const options = heatOptions(heat);
      if (options) {
        const field = document.createElement('label');
        field.className = 'sb-heat-option';
        field.textContent = options.label;
        const picker = document.createElement('select');
        for (const [value,label] of options.values) picker.add(new Option(label,value));
        picker.value = heat[options.key];
        picker.addEventListener('change',() => {
          const before = snapshot();
          editHeat(options.key,picker.value);
          remember(before);
        });
        field.appendChild(picker);
        parameters.appendChild(field);
      }
      for (const {key,label,min,max,step,unit} of heatControls(heat)) {
        addSlider(parameters,label,heat[key],min,max,step,unit,(value)=>editHeat(key,value));
      }
      measurements.appendChild(createReadoutGrid(heatReadouts(heat).map((reading,index)=>({
        label:reading.label, val:'—', id:`heat_${index}`, cls:index===0?'is-accent':''
      }))));
      const assumptions = document.createElement('p');
      assumptions.className = 'sb-empty-note';
      assumptions.textContent = heatModelNote(heat);
      measurements.appendChild(assumptions);
    } else if (activeTab === 'gas') {
      addSlider(parameters,'Hacim',gas.volume,3,30,0.1,'L',(v)=>{gas.volume=v;});
      addSlider(parameters,'Sıcaklık',gas.temperature,150,1000,1,'K',(v)=>{gas.temperature=v;});
      addSlider(parameters,'Madde Miktarı',gas.amount,0.05,2,0.01,'mol',(v)=>{gas.amount=v;});
      measurements.appendChild(createReadoutGrid([
        {label:'Basınç',val:'—',id:'gas_p',cls:'is-accent'},
        {label:'PV',val:'—',id:'gas_pv'}
      ]));
    } else if (activeTab === 'quantum') {
      const item=quantum.elements.find(e=>e.id===quantum.selectedId);
      if (!item) {
        const prompt=document.createElement('p');
        prompt.className='sb-empty-note';
        prompt.textContent='Tezgâhtan bir araç seç.';
        parameters.appendChild(prompt);
      }
      if (item?.type==='source') {
        addSlider(parameters,'Dalga Boyu',item.wavelength,180,850,1,'nm',(v)=>{item.wavelength=v;});
        addSlider(parameters,'Bağıl foton akısı',item.intensity,0,100,1,'%',(v)=>{item.intensity=v;});
      } else if (item?.type==='tube') {
        const picker=document.createElement('select');
        picker.setAttribute('aria-label','Katot Metali');
        for(const [id,[name,work]] of Object.entries(CATHODES)) picker.add(new Option(`${name} · ${work.toFixed(2)} eV`,id));
        picker.value=item.metal;
        picker.addEventListener('change',()=>{const before=snapshot();item.metal=picker.value;remember(before);});
        parameters.appendChild(picker);
        addSlider(parameters,'Anot Gerilimi',item.voltage,-5,5,0.1,'V',(v)=>{item.voltage=v;});
      } else if (item?.type==='furnace') {
        addSlider(parameters,'Fırın Sıcaklığı',item.temperature,1500,8000,10,'K',(v)=>{item.temperature=v;});
      } else if (item?.type==='spectrum') {
        const picker = document.createElement('select');
        picker.setAttribute('aria-label', 'Gaz Türü');
        for (const [id, g] of Object.entries(ATOMIC_GASES)) picker.add(new Option(`${g.name} · Eşik ${g.thresholdV} V`, id));
        picker.value = item.gas || 'hydrogen';
        picker.addEventListener('change', () => { const before = snapshot(); item.gas = picker.value; remember(before); });
        parameters.appendChild(picker);
        addSlider(parameters, 'Uyarılma Gerilimi', item.voltage ?? 14, 0, 26, 0.5, 'V', (v) => { item.voltage = v; });
      }
      if (item) measurements.appendChild(createReadoutGrid([
        {label:item.type==='furnace'?'Tepe dalga boyu':item.type==='spectrum'?'Baskın tayf çizgisi':'Fotoakım',val:'—',id:'q_primary',cls:'is-accent'},
        {label:item.type==='furnace'?'Yüzeyden yayılan güç / alan':item.type==='spectrum'?'Foton enerjisi (hc/λ)':'En büyük kinetik enerji',val:'—',id:'q_secondary',wide:true},
        ...(item.type==='furnace' || item.type==='spectrum' ? [] : [{label:'Durdurma gerilimi',val:'—',id:'q_stop',wide:true}])
      ]));
      if (item && item.type !== 'furnace' && item.type !== 'spectrum') {
        const note = document.createElement('p');
        note.className = 'sb-empty-note';
        note.textContent = 'Modelde %100 foton akısı, kaynak başına 12 mA doyum akımına karşılık gelir.';
        measurements.appendChild(note);
      }
    } else if (activeTab === 'solidstate') {
      addSlider(parameters, 'Sıcaklık (T)', solidstate.temperature, 4, 600, 1, 'K', (v) => { solidstate.temperature = v; });
      addSlider(parameters, 'Manyetik Alan (B)', solidstate.fieldB, 0, 2.0, 0.05, 'T', (v) => { solidstate.fieldB = v; });
      addSlider(parameters, 'Uygulanan Gerilim (V)', solidstate.voltage, 0.5, 12, 0.5, 'V', (v) => { solidstate.voltage = v; });
      addSlider(parameters, 'Işık Şiddeti (Fotokond.)', solidstate.light, 0, 100, 5, '%', (v) => { solidstate.light = v; });
      measurements.appendChild(createReadoutGrid([
        { label: 'Direnç (R)', val: '—', id: 'ss_r', cls: 'is-accent' },
        { label: 'Durum', val: '—', id: 'ss_state' },
        { label: 'Yasak Band / T_c', val: '—', id: 'ss_band', wide: true },
      ]));
    } else if (activeTab === 'nuclear') {
      addSlider(parameters, 'Yarı Ömür (T₁/₂)', nuclear.halfLife, 2, 60, 1, 's', (v) => { nuclear.halfLife = v; });
      addSlider(parameters, 'Başlangıç Çekirdeği (N₀)', nuclear.initialNuclei, 100, 2000, 100, '', (v) => { nuclear.initialNuclei = v; });
      const selSh = (nuclear.shields || []).find((s) => s.id === nuclear.selectedId);
      if (selSh) {
        addSlider(parameters, `${(NUCLEAR_SHIELDS[selSh.type]?.name || 'Zırh')} Kalınlığı`, selSh.thicknessMm, 0.5, 80, 0.5, 'mm', (v) => { selSh.thicknessMm = v; });
      }
      measurements.appendChild(createReadoutGrid([
        { label: 'Geiger Sayımı', val: '—', id: 'nuc_cpm', cls: 'is-accent' },
        { label: 'Geçirgenlik', val: '—', id: 'nuc_tr' },
        { label: 'Kalan Çekirdek N(t)', val: '—', id: 'nuc_rem', wide: true },
      ]));
    } else if (activeTab === 'plasma') {
      addSlider(parameters, 'Hızlandırıcı Gerilim (V)', plasma.accelKv, 1, 50, 1, 'kV', (v) => { plasma.accelKv = v; });
      addSlider(parameters, 'Manyetik Alan (B)', plasma.fieldB, -1.5, 1.5, 0.02, 'T', (v) => { plasma.fieldB = v; });
      addSlider(parameters, 'Elektrik Alanı (E · Wien)', plasma.fieldE, -600, 600, 10, 'kV/m', (v) => { plasma.fieldE = v; });
      measurements.appendChild(createReadoutGrid([
        { label: 'Sapma Yarıçapı (r)', val: '—', id: 'pl_r', cls: 'is-accent' },
        { label: 'Giriş Hızı (v)', val: '—', id: 'pl_v' },
        { label: 'Siklotron Frekansı', val: '—', id: 'pl_fc', wide: true },
      ]));
    }
    if (activeTab === 'mechanics') {
      const block=mechanics.blocks.find(b=>b.id===mechanics.selectedId);
      if(block) {
        addSlider(parameters,'Başlangıç hızı X',block.initVx??0,-15,15,0.1,'m/s',(v)=>{block.initVx=v;if(paused)block.vx=v;});
        addSlider(parameters,'Başlangıç hızı Y',-(block.initVy??0),-15,15,0.1,'m/s',(v)=>{block.initVy=-v;if(paused)block.vy=-v;});
      }
      addTitle('Zemin ve çarpışma');
      addSlider(parameters,'Zemin Sürtünmesi',mechanics.muFloor,0,0.8,0.01,'',(v)=>{mechanics.muFloor=v;});
      addSlider(parameters,'Esneklik katsayısı',mechanics.restitution,0,1,0.01,'',(v)=>{mechanics.restitution=v;});
    }
    if (activeTab === 'waves') addSlider(parameters,'Dalga Hızı',waves.waveSpeed/40,0.5,5.5,0.05,'m/s',(v)=>{waves.waveSpeed=v*40;});
    const chart=document.createElement('canvas');
    chart.className='sb-analysis-plot';
    chart.setAttribute('aria-label','Canlı deney grafiği');
    const graphFit = document.createElement('div');
    graphFit.className = 'sb-regression-pill sb-graph-fit';
    graphFit.hidden = true;
    graph.prepend(chart, graphFit);
    renderMissions(parameters);
    updateNotebook();
  }

  function benchMissions(tab) {
    const list = {
      circuit: [
        { id: 'c1', text: 'Devrede akım geçir', check: () => circuit.solution.totalSourceCurrent > 0.05 },
        { id: 'c2', text: 'LED veya kondansatör bağla', check: () => circuit.components.some(c => (c.type === 'led' && c._conducting) || (c.type === 'capacitor' && Math.abs(c.vc || 0) > 0.5)) },
      ],
      optics: [
        { id: 'o1', text: 'Işını ekrana veya merceğe düşür', check: () => optics.lastStats.interactions >= 1 },
        { id: 'o2', text: 'Cisim okuyla görüntü oluştur', check: () => optics.elements.some(e => e.type === 'object') && optics.elements.some(e => ['convex','concave','mirror_concave','mirror_convex'].includes(e.type)) },
      ],
      mechanics: [
        { id: 'm1', text: 'Bir cismi harekete geçir', check: () => mechanics.blocks.some(b => Math.hypot(b.vx, b.vy) > 0.3) },
        { id: 'm2', text: 'Makara veya sarkaç ekle', check: () => (mechanics.pulleys || []).length > 0 },
      ],
      waves: [
        { id: 'w1', text: 'Probla dalga genliği ölç', check: () => waves.probe.intensity > 0.12 },
        { id: 'w2', text: 'Sığlık bölgesi veya Doppler kaynağı dene', check: () => (waves.zones || []).length > 0 || waves.sources.some(s => s.vx || s.vy) },
      ],
      fields: [
        { id: 'f1', text: 'En az 2 alan kaynağı yerleştir', check: () => fields.items.length >= 2 },
        { id: 'f2', text: 'Probla güçlü alan (> 2) yakala', check: () => Math.max(fields.probe.emag, fields.probe.bmag) > 2 },
      ],
      fluids: [
        { id: 'fl1', text: 'Cisimlerin sıvı dengesini gözlemle', check: () => fluids.blocks.length >= 1 },
        { id: 'fl2', text: 'Derinlik probuyla > 5 kPa basınç ölç', check: () => (sampleMetric()?.value ?? 0) > 5 },
      ],
      heat: [
        { id: 'h1', text: 'Isı deneyini başlat ve kaydet', check: () => (clocks.get('heat') || 0) > 1.5 },
      ],
      gas: [
        { id: 'g1', text: 'Pistonu sıkıştırıp > 200 kPa elde et', check: () => gasPressure(gas.volume, gas.temperature, gas.amount) > 200 },
      ],
      quantum: [
        { id: 'q1', text: 'Fotoakım, fırın veya atom tayfı ölç', check: () => (selectedPhototubeReading()?.current ?? 0) > 0.1 || quantum.elements.some(e => e.type === 'furnace' || e.type === 'spectrum') },
      ],
      solidstate: [
        { id: 'ss1', text: 'Süper iletken fazda Meissner kaldırmayı gözlemle', check: () => evaluateSolidState(solidstate).superconducting },
        { id: 'ss2', text: 'Yarı iletkende sıcaklığı artırıp direncin düşmesini izle', check: () => ['silicon', 'germanium'].includes(solidstate.material) && solidstate.temperature > 340 },
      ],
      nuclear: [
        { id: 'n1', text: 'Zırh plakasıyla sayımı %50 altına düşür', check: () => evaluateNuclear(nuclear).transmission < 0.5 },
        { id: 'n2', text: 'Başlat ile en az 1 yarı ömür (T₁/₂) gözlemle', check: () => nuclear.t >= nuclear.halfLife },
      ],
      plasma: [
        { id: 'p1', text: 'Aynı alanda en az 2 farklı parçacığı karşılaştır', check: () => (plasma.particles || []).length >= 2 },
        { id: 'p2', text: 'Wien hız seçici için elektrik alanı (E) uygula', check: () => Math.abs(plasma.fieldE) >= 20 },
      ],
    };
    return list[tab] || [];
  }

  function renderMissions(container) {
    const missions = benchMissions(activeTab);
    if (!missions.length) return;
    const card = document.createElement('div');
    card.className = 'sb-mission-card';
    const title = document.createElement('div');
    title.className = 'sb-mission-title';
    title.textContent = 'Görevler';
    card.appendChild(title);
    const ul = document.createElement('ul');
    ul.className = 'sb-mission-list';
    for (const m of missions) {
      const li = document.createElement('li');
      const done = Boolean(m.check());
      li.dataset.missionId = m.id;
      li.className = done ? 'is-done' : '';
      li.textContent = m.text;
      ul.appendChild(li);
    }
    card.appendChild(ul);
    container.appendChild(card);
  }

  function updateMissionsStatus() {
    const missions = benchMissions(activeTab);
    for (const m of missions) {
      const li = inspectorEl?.querySelector(`[data-mission-id="${m.id}"]`);
      if (!li) continue;
      const done = Boolean(m.check());
      li.classList.toggle('is-done', done);
      if (li.textContent !== m.text) li.textContent = m.text;
    }
  }

  function formatMetricNumber(val) {
    if (!Number.isFinite(val)) return '—';
    const abs = Math.abs(val);
    if (abs < 1e-9) return '0.00';
    if (abs >= 100) return val.toFixed(1);
    return val.toFixed(2);
  }

  function computePedagogyHint() {
    if (activeTab === 'circuit') {
      if (circuit.solution.fault) {
        return { tone: 'warn', text: circuit.solution.shortMsg || 'Devrede kısa devre veya çelişkili kaynak bağlantısı var.' };
      }
      const blownFuse = circuit.components.find(c => c.type === 'fuse' && c.blown);
      if (blownFuse) {
        return { tone: 'warn', text: 'Sigorta akım sınırını aştığı için attı; direnci artırıp sigortayı yenileyebilirsin.' };
      }
      const openSwitch = circuit.components.find(c => c.type === 'switch' && !c.closed);
      if (openSwitch && circuit.solution.totalSourceCurrent < 0.005) {
        return { tone: 'info', text: 'Anahtar açık olduğu için akım geçmiyor. Devreyi kapatmak için anahtara tıkla.' };
      }
      const reverseLed = circuit.components.find(c => {
        if (c.type !== 'led' || c._conducting) return false;
        const r = circuit.solution.compResults.get(c.id);
        return r && !r.invalid && Math.abs(r.dv) > 0.15;
      });
      if (reverseLed) {
        return { tone: 'info', text: 'LED ters kutuplanmış veya 1,8 V eşik geriliminin altında; pil yönünü ya da gerilimi kontrol et.' };
      }
      const hasVoltmeter = circuit.components.some(c => c.type === 'voltmeter');
      const hasBattery = circuit.components.some(c => c.type === 'battery' && Math.abs(c.voltage) > 0.2);
      if (hasVoltmeter && hasBattery && circuit.wires.length >= 2 && circuit.solution.totalSourceCurrent < 0.002 && !openSwitch) {
        return { tone: 'info', text: 'Voltmetre devreye seri bağlanırsa yüksek iç direnci akımı keser; ölçülecek elemana paralel bağla.' };
      }
      return null;
    }
    if (activeTab === 'optics') {
      const obj = optics.elements.find(e => e.type === 'object');
      const convex = optics.elements.find(e => e.type === 'convex');
      if (obj && convex && Math.abs(obj.x - convex.x) < convex.f * 0.98) {
        return { tone: 'info', text: 'Cisim odak içinde (d < f): Mercek arkasında düz ve büyük sanal görüntü oluşur.' };
      }
      if (optics.elements.some(e => ['laser', 'laser3', 'white'].includes(e.type)) && optics.elements.length > 1 && optics.lastStats.interactions === 0) {
        return { tone: 'info', text: 'Işın henüz optik elemanlara isabet etmiyor; kaynağı veya merceği hizala.' };
      }
      return null;
    }
    if (activeTab === 'fluids') {
      const sel = fluids.blocks.find(b => b.id === fluids.selectedId) || fluids.blocks[0];
      if (sel) {
        const mat = MATERIAL_PRESETS[sel.matKey];
        const fl = FLUID_TYPES[fluids.fluidKey];
        if (mat && fl) {
          if (mat.rho > fl.rho) {
            return { tone: 'info', text: `${mat.name} (${mat.rho} kg/m³) > ${fl.name} (${fl.rho} kg/m³): Ağırlık kaldırma kuvvetinden büyük, cisim batar.` };
          }
          return { tone: 'info', text: `${mat.name} (${mat.rho} kg/m³) < ${fl.name} (${fl.rho} kg/m³): Cisim yoğunluk oranında batarak yüzer.` };
        }
      }
      return null;
    }
    if (activeTab === 'gas') {
      if (gas.mode === 'volume') return { tone: 'info', text: 'Boyle Yasası (T, n sabit): Hacmi küçültünce basınç ters orantılı artar (P·V sabit).' };
      if (gas.mode === 'temperature') return { tone: 'info', text: 'Gay-Lussac Yasası (V, n sabit): Sıcaklık arttıkça basınç doğru orantılı yükselir.' };
      return { tone: 'info', text: 'Avogadro İlkesi (V, T sabit): Mol sayısı arttıkça kap duvarına çarpma ve basınç artar.' };
    }
    if (activeTab === 'solidstate') {
      const info = evaluateSolidState(solidstate);
      if (info.superconducting) return { tone: 'info', text: `T < T_c (${info.mat.tc} K) ve B < B_c: Direnç sıfırlandı ve manyetik akı dışlandı (Meissner etkisi).` };
      if (info.mat.kind === 'semiconductor') return { tone: 'info', text: `Yarı iletkenlerde (E_g = ${info.mat.eg} eV) sıcaklık ve ışık arttıkça iletkenlik bandına geçen elektron sayısı artar, direnç düşer.` };
      if (info.mat.kind === 'metal') return { tone: 'info', text: 'Metaller ısınınca örgü titreşimleri arttığı için elektron saçılması ve direnç yükselir.' };
      return null;
    }
    if (activeTab === 'nuclear') {
      const info = evaluateNuclear(nuclear);
      if (info.srcKey === 'alpha' && info.transmission < 0.05) return { tone: 'info', text: 'Alfa (⁴He) parçacıkları büyük kütle ve +2e yük nedeniyle ince bir kâğıt tabakasında bile tamamen durdurulur.' };
      if (info.srcKey === 'gamma') return { tone: 'info', text: 'Gama fotonları yüksüzdür ve yüksek giriciliğe sahiptir; zayıflatmak için yoğun kurşun veya kalın beton gerekir.' };
      return null;
    }
    if (activeTab === 'plasma') {
      if (Math.abs(plasma.fieldE) >= 20 && Math.abs(plasma.fieldB) > 0.02) {
        return { tone: 'info', text: 'Wien Hız Seçici: qE = qvB sağlandığında (v = E/B) net Lorentz kuvveti sıfırlanır ve parçacık sapmadan ilerler.' };
      }
      return { tone: 'info', text: 'Lorentz Kuvveti (r = mv / |q|B): Kütlesi büyük parçacık daha geniş yarıçapla döner, nötron (q=0) sapmaz.' };
    }
    return null;
  }

  let lastPedagogyKey = '';
  function updatePedagogyHint() {
    const el = modalEl?.querySelector('#sbPedagogyHint');
    if (!el) return;
    const hint = computePedagogyHint();
    const key = hint ? `${hint.tone}:${hint.text}` : '';
    if (key === lastPedagogyKey) return;
    lastPedagogyKey = key;
    if (!hint) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    el.dataset.tone = hint.tone;
    el.textContent = hint.text;
  }

  function updateTeacherGoalBanner() {
    const el = modalEl?.querySelector('#sbTeacherGoal');
    if (!el) return;
    if (!teacherGoal) {
      el.hidden = true;
      el.replaceChildren();
      return;
    }
    el.hidden = false;
    const badge = document.createElement('strong');
    badge.textContent = 'Öğretmen Görevi:';
    const text = document.createElement('span');
    text.textContent = teacherGoal;
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'sb-goal-dismiss';
    dismiss.setAttribute('aria-label', 'Görev notunu gizle');
    dismiss.textContent = '×';
    dismiss.addEventListener('click', () => { teacherGoal = ''; updateTeacherGoalBanner(); });
    el.replaceChildren(badge, text, dismiss);
  }


  function selectedPhototubeReading() {
    return phototubeMeasurement(quantum)?.reading;
  }

  function updateLiveInspectorStats(pal) {
    if (!inspectorEl) return;
    const setStat = (id, text) => {
      const el = inspectorEl.querySelector(`[data-stat-id="${id}"]`);
      if (el) el.textContent = text;
    };

    if (activeTab === 'heat') {
      heatReadouts(heat).forEach(({value,unit,digits},index)=>{
        setStat(`heat_${index}`,`${value.toFixed(digits)} ${unit}`.trim());
      });
    } else if (activeTab === 'gas') {
      const p=gasPressure(gas.volume,gas.temperature,gas.amount);
      setStat('gas_p',`${p.toFixed(2)} kPa`);
      setStat('gas_pv',`${(p*gas.volume).toFixed(1)} J`);
    } else if(activeTab==='quantum') {
      const selItem=quantum.elements.find(e=>e.id===quantum.selectedId);
      if(selItem?.type==='furnace') {
        const {peakNm, exitanceKw} = blackbodyReading(selItem.temperature);
        setStat('q_primary',`${peakNm.toFixed(1)} nm`);
        setStat('q_secondary',`${exitanceKw.toFixed(1)} kW/m²`);
      } else if (selItem?.type==='spectrum') {
        const sp = evaluateSpectrumTube(selItem);
        setStat('q_primary', sp.excited ? `${sp.strongest.nm} nm` : 'Eşik altı');
        setStat('q_secondary', sp.excited ? `${sp.photonEv.toFixed(2)} eV` : `≥ ${sp.gas.thresholdV} V gerekli`);
      } else {
        const r=selectedPhototubeReading();
        setStat('q_primary',r?`${r.current.toFixed(2)} mA`:'—');
        setStat('q_secondary',r?.stoppingVoltage != null ? `${r.maxEnergy.toFixed(2)} eV` : '—');
        setStat('q_stop',r?.stoppingVoltage != null ? `${r.stoppingVoltage.toFixed(2)} V` : '—');
      }
    } else if (activeTab === 'solidstate') {
      const info = evaluateSolidState(solidstate);
      setStat('ss_r', info.superconducting ? '0.000 Ω' : info.R > 1e5 ? '> 100 kΩ' : `${info.R.toFixed(2)} Ω`);
      setStat('ss_state', info.superconducting ? 'Süper İletken' : info.mat.kind === 'semiconductor' ? 'Yarı İletken' : info.mat.kind === 'metal' ? 'Normal Metal' : 'Yalıtkan');
      setStat('ss_band', info.mat.tc ? `T_c = ${info.mat.tc} K` : `E_g = ${info.mat.eg.toFixed(2)} eV`);
    } else if (activeTab === 'nuclear') {
      const info = evaluateNuclear(nuclear);
      setStat('nuc_cpm', `${info.cpm} CPM`);
      setStat('nuc_tr', `%${(info.transmission * 100).toFixed(1)}`);
      setStat('nuc_rem', `${Math.round(info.remainingNuclei)} / ${nuclear.initialNuclei}`);
    } else if (activeTab === 'plasma') {
      const info = evaluatePlasma(plasma);
      const p = info.primary;
      setStat('pl_r', p && Number.isFinite(p.radiusCm) ? `${p.radiusCm.toFixed(1)} cm` : '∞ (Sapmasız)');
      setStat('pl_v', p ? `${(p.speed / 1e6).toFixed(2)} Mm/s` : '—');
      setStat('pl_fc', p && p.cyclotronMHz > 0 ? `${p.cyclotronMHz.toFixed(2)} MHz` : '0 MHz');
    } else if (activeTab === 'circuit') {
      const sel = circuit.components.find((c) => c.id === circuit.selectedCompId);
      if (sel) {
        const r = circuit.solution.compResults.get(sel.id);
        setStat('c_sel_i', formatCircuitValue(r?.i, 'A'));
        setStat('c_sel_v', formatCircuitValue(r?.dv, 'V'));
        setStat('c_sel_p', formatCircuitValue(r?.signedPower, 'W'));
      }
      setStat('c_tot_i', formatCircuitValue(circuit.solution.fault ? null : circuit.solution.totalSourceCurrent, 'A'));
      setStat('c_tot_p', formatCircuitValue(circuit.solution.fault ? null : circuit.solution.totalPower, 'W'));
      setStat('c_cnt', `${circuit.components.length} / ${circuit.wires.length}`);
    } else if (activeTab === 'optics') {
      setStat('o_rays', String(optics.lastStats.rays));
      setStat('o_int', String(optics.lastStats.interactions));
      setStat('o_ang', optics.lastStats.exitAngle == null ? '—' : `${normalizeDeg(-optics.lastStats.exitAngle).toFixed(1)}°`);
      setStat('o_pow', optics.lastStats.powerD == null ? '—' : `${optics.lastStats.powerD.toFixed(2)} D`);
    } else if (activeTab === 'mechanics') {
      const b = mechanics.blocks.find((x) => x.id === mechanics.selectedId) || mechanics.blocks[0];
      if (b) {
        const v = Math.hypot(b.vx, b.vy);
        const a = Math.hypot(b.ax, b.ay);
        const ek = 0.5 * b.mass * v * v;
        const hM = Math.max(0, (canvasH - 42 - (b.y + b.size * 0.5)) / PIXELS_PER_METER);
        const ep = b.mass * G_ACCEL * hM;
        setStat('m_v', `${v.toFixed(2)} m/s`);
        setStat('m_a', `${a.toFixed(2)} m/s²`);
        setStat('m_ek', `${ek.toFixed(1)} J`);
        setStat('m_ep', `${ep.toFixed(1)} J`);
      }
    } else if (activeTab === 'waves') {
      setStat('w_u', waves.probe.lastVal.toFixed(2));
      setStat('w_peak', waves.probe.history.length ? waves.probe.intensity.toFixed(2) : '—');
      const selected = waves.sources.find(source => source.id === waves.selectedId) ?? waves.sources[0];
      setStat('w_lambda', selected ? `${(waves.waveSpeed / (PIXELS_PER_METER * selected.freq)).toFixed(2)} m` : '—');
      const stateTxt=waves.sources.length===0?'Kaynak yok':waves.sources.length===1?'Tek kaynak':
        waves.sources.every(source=>source.freq===waves.sources[0].freq)?'Eş frekans':'Farklı frekanslar';
      setStat('w_state', stateTxt);
    } else if (activeTab === 'fields') {
      setStat('f_e', fields.probe.validE ? `${fields.probe.emag.toFixed(2)} kN/C` : '—');
      setStat('f_b', fields.probe.validB ? `${(fields.probe.bmag*1000).toFixed(2)} µT` : '—');
      setStat('f_ang', fields.probe.angleDeg == null ? '—' : `${fields.probe.angleDeg.toFixed(1)}°`);
    } else if (activeTab === 'fluids') {
      renderThermalCurve(inspectorEl.querySelector('[data-mini-canvas="fluids"]'), fluids, pal);
      const sel = fluids.blocks.find((b) => b.id === fluids.selectedId);
      const {depth,value} = pressureReading(fluids,fluidTankGeometry(fluids,canvasW,canvasH));
      setStat('fl_p',`${value.toFixed(2)} kPa`);
      setStat('fl_h',`${depth.toFixed(2)} m`);
      setStat('fl_weight',sel?`${sel.weight.toFixed(2)} N`:'—');
      setStat('fl_tf', `${fluids.fluidTemp.toFixed(1)} °C`);
      setStat('fl_teq', `${fluids.tEq.toFixed(1)} °C`);
      setStat('fl_fk', sel ? `${sel.fk.toFixed(2)} N` : '—');
      setStat('fl_sub', sel ? `%${(sel.fSub * 100).toFixed(1)}` : '—');
    }
  }

  function sampleMetric() {
    if (activeTab === 'circuit') return circuitMetric(circuit, selectedPreset);
    if(activeTab==='optics') return optics.lastStats.exitAngle == null ? null : {label:'Işın yönü',value:normalizeDeg(-optics.lastStats.exitAngle),unit:'°'};
    if(activeTab==='mechanics') {
      const b=mechanics.blocks.find(x=>x.id===mechanics.selectedId)||mechanics.blocks[0];
      return b?{label:'Sürat',value:Math.hypot(b.vx,b.vy),unit:'m/s'}:null;
    }
    if(activeTab==='waves') return {label:'Prob genliği',value:waves.probe.lastVal,unit:'bağıl'};
    if(activeTab==='fields') {
      const {electric,magnetic}=fieldChannels(fields);
      if (magnetic && (fields.showMagnetic || !electric)) {
        return fields.probe.validB ? {label:'Manyetik alan',value:fields.probe.bmag*1000,unit:'µT'} : null;
      }
      return fields.probe.validE ? {label:'Elektrik alanı',value:fields.probe.emag,unit:'kN/C'} : null;
    }
    if(activeTab==='fluids') {
      const reading=pressureReading(fluids,fluidTankGeometry(fluids,canvasW,canvasH));
      return {label:'Gösterge basıncı',value:reading.value,unit:'kPa'};
    }
    if(activeTab==='heat') return heatReadouts(heat)[0];
    if(activeTab==='gas') return {label:'Basınç',value:gasPressure(gas.volume,gas.temperature,gas.amount),unit:'kPa'};
    if(activeTab==='solidstate') {
      const info = evaluateSolidState(solidstate);
      return {label:'Direnç', value: info.R > 1e5 ? 1e5 : info.R, unit:'Ω'};
    }
    if(activeTab==='nuclear') {
      const info = evaluateNuclear(nuclear);
      return {label:'Geiger sayımı', value: info.cpm, unit:'CPM'};
    }
    if(activeTab==='plasma') {
      const info = evaluatePlasma(plasma);
      const p = info.primary;
      if (p && Number.isFinite(p.radiusCm)) return {label:'Sapma yarıçapı', value: p.radiusCm, unit:'cm'};
      return p ? {label:'Giriş hızı', value: p.speed / 1e6, unit:'Mm/s'} : null;
    }
    const item=quantum.elements.find(e=>e.id===quantum.selectedId);
    if(item?.type==='furnace') return {label:'Tayf tepe dalga boyu',value:blackbodyReading(item.temperature).peakNm,unit:'nm'};
    if(item?.type==='spectrum') {
      const sp = evaluateSpectrumTube(item);
      return {label:'Baskın tayf çizgisi', value: sp.strongest.nm, unit:'nm'};
    }
    const reading=selectedPhototubeReading();
    return reading?{label:'Fotoakım',value:reading.current,unit:'mA'}:null;
  }

  function linearRegression(points) {
    const n = points.length;
    if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    for (const p of points) { sx += p.t; sy += p.value; sxx += p.t * p.t; sxy += p.t * p.value; syy += p.value * p.value; }
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-12) return null;
    const m = (n * sxy - sx * sy) / denom;
    const b = (sy - m * sx) / n;
    const ssTot = syy - (sy * sy) / n;
    const ssRes = points.reduce((acc, p) => acc + (p.value - (m * p.t + b)) ** 2, 0);
    const r2 = ssTot > 1e-12 ? Math.max(0, 1 - ssRes / ssTot) : 1;
    return { m, b, r2 };
  }

  function buildNotebook() {
    const panel=inspectorPanes.journal;
    panel.innerHTML=`
      <label>Deney notu<textarea rows="3" maxlength="4000"></textarea></label>
      <div class="sb-regression-pill" hidden></div>
      <div class="sb-log-wrap"><table class="sb-log-table" aria-label="Son ölçümler"><thead><tr><th>t (s)</th><th>Ölçüm</th><th>Değer</th></tr></thead><tbody class="sb-log"></tbody></table></div>
      <button type="button" class="sb-btn" data-log-clear>Ölçümleri temizle</button>`;
    const textarea=panel.querySelector('textarea');
    textarea.addEventListener('input',()=>notes.set(activeTab,textarea.value));
    panel.querySelector('[data-log-clear]').addEventListener('click',()=>{records.delete(activeTab);updateWorkbench();updateNotebook();});
  }

  function updateNotebook() {
    const list=inspectorEl?.querySelector('.sb-log');
    const regEl=inspectorEl?.querySelector('.sb-regression-pill');
    if(!list) return;
    const readings=records.get(activeTab)||[];
    list.replaceChildren(...readings.slice(-10).reverse().map(row=>{
      const tr=document.createElement('tr');
      tr.insertCell().textContent = row.t.toFixed(2);
      tr.insertCell().textContent = metricName(row);
      const value = tr.insertCell();
      value.className = 'sb-mono';
      value.textContent = `${formatMetricNumber(row.value)} ${row.unit}`;
      return tr;
    }));
    if(!readings.length) {
      const tr=document.createElement('tr'); tr.innerHTML='<td colspan="3">Henüz ölçüm yok.</td>'; list.appendChild(tr);
    }
    const last = readings.at(-1);
    const matching = last ? readings.filter(r => r.unit === last.unit && r.label === last.label && r.componentId === last.componentId) : [];
    const fit = matching.length >= 2 ? linearRegression(matching) : null;
    const fitText = fit ? `Doğrusal uyum: y = ${fit.m.toPrecision(3)}t ${fit.b >= 0 ? '+' : '−'} ${Math.abs(fit.b).toPrecision(3)}  •  R² = ${fit.r2.toFixed(3)}` : '';
    for (const pill of inspectorEl.querySelectorAll('.sb-regression-pill')) {
      pill.hidden = !fit;
      if (fit) pill.textContent = fitText;
    }
    inspectorEl.querySelector('[data-log-clear]').disabled=!readings.length;
  }

  function updateAnalysis() {
    const chart=inspectorEl.querySelector('.sb-analysis-plot');
    const metric=sampleMetric();
    const live=modalEl.querySelector('#sbStageReadout');
    const record = modalEl.querySelector('.sb-record');
    record.disabled = !metric || !Number.isFinite(metric.value);
    if (record.disabled) {
      if (live.title) {
        live.title = '';
        live.firstElementChild.textContent = 'Ölçüm';
        live.lastElementChild.textContent = '—';
      }
      chart?.getContext('2d').clearRect(0,0,chart.width,chart.height);
      return;
    }
    const label = activeTab === 'circuit' && metric.label === 'Kaynak akımı büyüklüğü' ? 'Kaynak akımı' : metric.label;
    const rounded = formatMetricNumber(metric.value);
    const number = activeTab === 'circuit' ? formatCircuitValue(metric.value, metric.unit) : `${rounded} ${metric.unit}`;
    const readout=`${label} ${number}`;
    if (live.title!==readout) {
      live.title=readout;
      live.firstElementChild.textContent=label;
      live.lastElementChild.textContent=number;
    }
    const time=clocks.get(activeTab)||0;
    const samples = appendMetricSample(recentSamples.get(activeTab), metric, time);
    recentSamples.set(activeTab,samples);
    if(!chart?.clientWidth) return;
    const theme = sbAppearance === 'dark' ? 'midnight' : 'okul-lab';
    if (activeTab === 'gas') {
      const values = {
        volume: [3, 30, 'Hacim (L)', v => gasPressure(v, gas.temperature, gas.amount)],
        temperature: [150, 1000, 'Sıcaklık (K)', v => gasPressure(gas.volume, v, gas.amount)],
        amount: [0.05, 2, 'Miktar (mol)', v => gasPressure(gas.volume, gas.temperature, v)],
      };
      const [min, max, xLabel, curveFn] = values[gas.mode];
      drawOscilloscope(chart, {
        title: 'İdeal gaz modeli', xLabel, yLabel: 'Basınç (kPa)', color: '#63d6db',
        xMin: min, xMax: max, yMin: 0, yMax: Math.max(curveFn(min), curveFn(max)) * 1.12,
        curveFn, point: { x: gas[gas.mode], y: metric.value },
      }, theme);
    } else if (activeTab === 'fluids') {
      const { depth, maxDepth, density, value } = pressureReading(fluids, fluidTankGeometry(fluids, canvasW, canvasH));
      drawOscilloscope(chart, {
        title: 'Hidrostatik basınç', xLabel: 'Yüzeyden derinlik (m)', yLabel: 'Gösterge basıncı (kPa)',
        color: '#8daafa', xMin: 0, xMax: maxDepth, yMin: 0, yMax: hydrostaticPressure(density, maxDepth) * 1.1,
        curveFn: d => hydrostaticPressure(density, d), point: { x: depth, y: value },
      }, theme);
    } else if (activeTab === 'circuit') {
      const sel = circuit.components.find(part => part.id === circuit.selectedCompId);
      const reading = sel ? circuit.solution.compResults.get(sel.id) : null;
      if (sel && sel.type === 'thermistor' && (!reading || reading.invalid || Math.abs(reading.dv) < 0.05)) {
        const rFn = (t) => componentResistance({ ...sel, temp: t });
        drawOscilloscope(chart, {
          title: 'NTC Direnç – Sıcaklık', xLabel: 'Sıcaklık (°C)', yLabel: 'Direnç (Ω)', color: '#fb923c',
          xMin: -10, xMax: 100, yMin: 0, yMax: Math.max(10, rFn(-10) * 1.08),
          curveFn: rFn, point: { x: sel.temp ?? 25, y: componentResistance(sel) },
        }, theme);
      } else if (sel && sel.type === 'ldr' && (!reading || reading.invalid || Math.abs(reading.dv) < 0.05)) {
        const rFn = (l) => componentResistance({ ...sel, light: l });
        drawOscilloscope(chart, {
          title: 'LDR Direnç – Işık', xLabel: 'Işık şiddeti (%)', yLabel: 'Direnç (Ω)', color: '#facc15',
          xMin: 0, xMax: 100, yMin: 0, yMax: Math.max(10, rFn(0) * 1.08),
          curveFn: rFn, point: { x: sel.light ?? 60, y: componentResistance(sel) },
        }, theme);
      } else if (sel && sel.type === 'led' && reading && !reading.invalid) {
        const extent = Math.max(5, Math.abs(reading.dv) * 1.2);
        drawOscilloscope(chart, {
          title: 'LED I–V Karakteristiği', xLabel: 'Gerilim (V)', yLabel: 'Akım (A)', color: '#fb7185',
          xMin: -extent, xMax: extent, yMin: -0.05, yMax: Math.max(0.25, Math.abs(reading.i) * 1.25),
          curveFn: v => (v > 1.8 ? (v - 1.8) / 15 : v * 1e-6), point: { x: -reading.dv, y: reading.i },
        }, theme);
      } else if (sel && sel.type === 'capacitor') {
        const vcSeries = samples.map(p => ({ t: p.t, y: p.value }));
        const ys = vcSeries.map(p => p.y);
        const min = Math.min(0, ...ys), max = Math.max(12, ...ys);
        drawOscilloscope(chart, {
          title: 'Kondansatör Gerilimi', xLabel: 'Süre (s)', yLabel: 'Vc (V)', color: '#38bdf8',
          xMin: vcSeries[0].t, xMax: Math.max(vcSeries[0].t + 1, time), yMin: min - 1, yMax: max + 1,
          series: vcSeries, point: { x: time, y: metric.value },
        }, theme);
      } else if (sel && ['resistor', 'bulb', 'thermistor', 'ldr', 'fuse'].includes(sel.type) && reading && !reading.invalid) {
        const resistance = Math.max(0.01, componentResistance(sel));
        const extent = Math.max(12, Math.abs(reading.dv) * 1.15);
        drawOscilloscope(chart, {
          title: `${toolName(sel.type)} I–V Karakteristiği`, xLabel: 'Gerilim (V)', yLabel: 'Akım (A)', color: '#63d6db',
          xMin: -extent, xMax: extent, yMin: -extent / resistance, yMax: extent / resistance,
          curveFn: v => v / resistance, point: { x: -reading.dv, y: reading.i },
        }, theme);
      } else {
        const ys = samples.map(x => x.value);
        const min = Math.min(...ys), max = Math.max(...ys);
        const pad = Math.max((max - min) * 0.17, 0.02 * Math.max(1, Math.abs(max)));
        drawOscilloscope(chart, {
          title: metric.label, xLabel: 'Deney süresi (s)', yLabel: metric.unit, color: '#63d6db',
          xMin: samples[0].t, xMax: Math.max(samples[0].t + 1, time), yMin: min - pad, yMax: max + pad,
          series: samples.map(p => ({ t: p.t, y: p.value })), point: { x: time, y: metric.value },
        }, theme);
      }
    } else if (activeTab === 'waves') {
      const series = waves.probe.history;
      const left = series[0]?.t ?? waves.t;
      const extent = Math.max(0.05, Math.abs(metric.value), waves.probe.intensity) * 1.15;
      drawOscilloscope(chart, {
        title: 'Prob genliği', xLabel: 'Deney süresi (s)', yLabel: 'Bağıl genlik', color: '#63d6db',
        xMin: left, xMax: Math.max(left + 1, waves.t), yMin: -extent, yMax: extent,
        series, point: { x: waves.t, y: metric.value },
      }, theme);
    } else if (activeTab === 'mechanics') {
      const b = mechanics.blocks.find(x => x.id === mechanics.selectedId) || mechanics.blocks[0];
      const sp = mechanics.springs.find(s => s.id === mechanics.selectedId)
        || (b && mechanics.springs.find(s => s.attachedBlockId === b.id));
      if (samples.length > 2) {
        const ys = samples.map(x => x.value);
        const min = Math.min(...ys), max = Math.max(...ys);
        const pad = Math.max((max - min) * 0.18, 0.25);
        drawOscilloscope(chart, {
          title: 'Sürat – Zaman', xLabel: 'Deney süresi (s)', yLabel: 'Sürat (m/s)', color: '#38bdf8',
          xMin: samples[0].t, xMax: Math.max(samples[0].t + 1, time), yMin: Math.max(0, min - pad), yMax: max + pad,
          series: samples.map(p => ({ t: p.t, y: p.value })), point: { x: time, y: metric.value },
        }, theme);
      } else if (sp && mechanics.selectedId === sp.id) {
        const maxX = 1.5;
        drawOscilloscope(chart, {
          title: 'Hooke Yasası', xLabel: 'Uzama (m)', yLabel: 'Yay kuvveti (N)', color: '#fbbf24',
          xMin: 0, xMax: maxX, yMin: 0, yMax: sp.k * maxX * 1.08,
          curveFn: x => sp.k * x,
        }, theme);
      } else if (b) {
        const vCur = Math.hypot(b.vx, b.vy);
        const vMax = Math.max(12, vCur * 1.25);
        const ekFn = v => 0.5 * b.mass * v * v;
        drawOscilloscope(chart, {
          title: 'Kinetik Enerji', xLabel: 'Sürat (m/s)', yLabel: 'Enerji (J)', color: '#34d399',
          xMin: 0, xMax: vMax, yMin: 0, yMax: Math.max(10, ekFn(vMax) * 1.08),
          curveFn: ekFn, point: { x: vCur, y: ekFn(vCur) },
        }, theme);
      }
    } else if (activeTab === 'optics') {
      const plot = opticalImagePlot(optics);
      if (plot) {
        drawOscilloscope(chart, plot, theme);
      } else {
        const ys = samples.map(x => x.value);
        const min = Math.min(...ys), max = Math.max(...ys);
        const pad = Math.max((max - min) * 0.17, 1);
        drawOscilloscope(chart, {
          title: metric.label, xLabel: 'Deney süresi (s)', yLabel: metric.unit, color: '#f472b6',
          xMin: samples[0].t, xMax: Math.max(samples[0].t + 1, time), yMin: min - pad, yMax: max + pad,
          series: samples.map(p => ({ t: p.t, y: p.value })), point: { x: time, y: metric.value },
        }, theme);
      }
    } else if (activeTab === 'fields') {
      const plot = fieldDistancePlot(fields);
      if (plot) drawOscilloscope(chart, plot, theme);
      else chart.getContext('2d').clearRect(0, 0, chart.width, chart.height);
    } else if (activeTab === 'heat') {
      if (samples.length > 2) {
        const ys = samples.map(x => x.value);
        const min = Math.min(...ys), max = Math.max(...ys);
        const pad = Math.max((max - min) * 0.18, 2);
        drawOscilloscope(chart, {
          title: `${metric.label} – Zaman`, xLabel: 'Deney süresi (s)', yLabel: metric.unit, color: '#fb923c',
          xMin: samples[0].t, xMax: Math.max(samples[0].t + 1, time), yMin: min - pad, yMax: max + pad,
          series: samples.map(p => ({ t: p.t, y: p.value })), point: { x: time, y: metric.value },
        }, theme);
      } else {
        drawOscilloscope(chart, heatPreviewPlot(heat), theme);
      }
    } else if (activeTab === 'solidstate') {
      drawOscilloscope(chart, solidStatePlot(solidstate), theme);
    } else if (activeTab === 'nuclear') {
      drawOscilloscope(chart, nuclearDecayPlot(nuclear), theme);
    } else if (activeTab === 'plasma') {
      drawOscilloscope(chart, plasmaPlot(plasma), theme);
    } else if (activeTab === 'quantum') {
      const furnace = quantum.elements.find(e => e.id === quantum.selectedId && e.type === 'furnace')
        || quantum.elements.find(e => e.type === 'furnace');
      if (furnace && (!quantum.selectedId || quantum.elements.find(e => e.id === quantum.selectedId)?.type === 'furnace')) {
        const T = furnace.temperature || 4400;
        const { peakNm } = blackbodyReading(T);
        const planck = (nm) => {
          const l = Math.max(150, nm) * 1e-9;
          const c2 = 0.014388;
          return 1 / (Math.pow(l, 5) * (Math.exp(Math.min(70, c2 / (l * T))) - 1));
        };
        const pMax = planck(peakNm) || 1;
        drawOscilloscope(chart, {
          title: `Planck Işıma Tayfı (${T} K)`, xLabel: 'Dalga boyu (nm)', yLabel: 'Bağıl şiddet (%)', color: '#f59e0b',
          xMin: 250, xMax: 2000, yMin: 0, yMax: 112,
          curveFn: nm => (planck(nm) / pMax) * 100,
          point: { x: clamp(peakNm, 250, 2000), y: 100 },
        }, theme);
      } else {
        const plot = photoelectricPlot(quantum);
        if (plot) drawOscilloscope(chart, plot, theme);
      }
    } else {
      const ys = samples.map(x => x.value);
      const min = Math.min(...ys), max = Math.max(...ys);
      const pad = Math.max((max - min) * 0.17, 0.02 * Math.max(1, Math.abs(max)));
      drawOscilloscope(chart, {
        title: metric.label, xLabel: 'Deney süresi (s)', yLabel: metric.unit, color: '#63d6db',
        xMin: samples[0].t, xMax: Math.max(samples[0].t + 1, time), yMin: min - pad, yMax: max + pad,
        series: samples.map(p => ({ t: p.t, y: p.value })), point: { x: time, y: metric.value },
      }, theme);
    }
  }

  function recordPoint() {
    const value=sampleMetric();
    if(!value||!Number.isFinite(value.value)) return toast('Ölçüm için sahneye bir araç ekle.');
    const readings=records.get(activeTab)||[];
    if(readings.length>=300) return toast('300 ölçüm kaydedildi. Yeni kayıt için günlüğü dışa aktar ve temizle.');
    readings.push({t:clocks.get(activeTab)||0,...value});
    records.set(activeTab,readings);
    updateNotebook();updateWorkbench();
    toast(`${value.label} kaydedildi.`);
  }

  function download(data, name, type) {
    const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
    const link=document.createElement('a');
    link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }

  function exportFile() {
    return {version:1,tab:activeTab,setup:snapshot(),preset:selectedPreset,
      rows:records.get(activeTab)||[],notes:notes.get(activeTab)||'',
      ...(teacherGoal ? { goal: teacherGoal } : {})};
  }

  function applyFile(doc) {
    const file=validateWorkshopFile(doc,snapshotKeys,MAX_ITEMS);
    const before=initializedTabs.has(file.tab)?snapshot(file.tab):null;
    restore(file.tab,file.setup);
    if (file.tab==='fluids' && file.preset==='thermal') fluids.thermal=true;
    presets.set(file.tab,file.preset);
    records.set(file.tab,file.rows);
    notes.set(file.tab,file.notes);
    teacherGoal = file.goal || '';
    paused=true;
    clocks.set(file.tab,0);
    recentSamples.delete(file.tab);
    switchTab(file.tab);
    updateTeacherGoalBanner();
    remember(before);
    toast('Düzenek açıldı.');
  }

  function printLabReport() {
    if (use3D()) webgl.render(() => draw3D(0, activeTab === 'fluids' ? stepFluids(fluids, canvasW, canvasH, 0) : undefined));
    let snapshotUrl = '';
    try { snapshotUrl = canvas.toDataURL('image/png'); } catch {}
    const readings = records.get(activeTab) || [];
    const noteText = (notes.get(activeTab) || '').trim();
    const esc = (s) => String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const benchTitle = BENCH_FULL_LABELS[activeTab] || BENCH_LABELS[activeTab] || activeTab;
    const presetMeta = getCurriculumPreset(selectedPreset);
    const presetTitle = presetMeta ? `${presetMeta.code} — ${presetMeta.title}` : (currentExperiment()?.[1] || 'Serbest Düzenek');
    const last = readings.at(-1);
    const matching = last ? readings.filter(r => r.unit === last.unit && r.label === last.label && r.componentId === last.componentId) : [];
    const fit = matching.length >= 2 ? linearRegression(matching) : null;
    const fitHtml = fit ? `<p class="fit">Doğrusal uyum: y = ${fit.m.toPrecision(3)}t ${fit.b >= 0 ? '+' : '−'} ${Math.abs(fit.b).toPrecision(3)} &nbsp;•&nbsp; R² = ${fit.r2.toFixed(3)}</p>` : '';
    const rowsHtml = readings.length
      ? readings.map((r, i) => `<tr><td>${i + 1}</td><td>${r.t.toFixed(2)} s</td><td>${esc(metricName(r))}</td><td>${esc(formatMetricNumber(r.value))} ${esc(r.unit)}</td></tr>`).join('')
      : '<tr><td colspan="4">Henüz ölçüm kaydedilmedi.</td></tr>';
    const goalHtml = teacherGoal ? `<div class="goal"><strong>Öğretmen Görevi:</strong> ${esc(teacherGoal)}</div>` : '';
    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Deney Raporu — ${esc(benchTitle)}</title>
      <style>
        body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;max-width:860px;margin:24px auto;padding:0 20px;line-height:1.5}
        header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0f6b63;padding-bottom:10px;margin-bottom:16px}
        h1{margin:0;font-size:20px;color:#0f6b63} .meta{font-size:12px;color:#475569;text-align:right}
        .goal{padding:10px 12px;border-left:4px solid #0f6b63;background:#f0fdfa;margin:0 0 14px;font-size:13px}
        figure{margin:0 0 16px;text-align:center} figure img{max-width:100%;max-height:360px;border:1px solid #cbd5e1;border-radius:8px}
        h2{font-size:15px;margin:16px 0 8px;color:#0f172a}
        table{width:100%;border-collapse:collapse;font-size:12.5px} th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left} th{background:#f1f5f9}
        .fit{font-family:ui-monospace,monospace;font-size:12.5px;color:#0f6b63;font-weight:600;margin:8px 0}
        .notes{white-space:pre-wrap;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;min-height:48px;font-size:13px}
        footer{margin-top:24px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:11.5px;color:#64748b;display:flex;justify-content:space-between}
        @media print{body{margin:0}}
      </style></head><body>
      <header><div><h1>Deneyap Atölyesi — Deney Raporu</h1><div>${esc(benchTitle)} · ${esc(presetTitle)}</div></div>
      <div class="meta">Tarih: ${new Date().toLocaleDateString('tr-TR')}<br>Öğrenci: ________________________</div></header>
      ${goalHtml}
      ${snapshotUrl ? `<figure><img src="${snapshotUrl}" alt="Deney düzeneği görüntüsü"></figure>` : ''}
      <h2>Ölçüm Tablosu</h2>
      <table><thead><tr><th>#</th><th>Zaman</th><th>Ölçüm</th><th>Değer</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      ${fitHtml}
      <h2>Gözlem ve Sonuç Notları</h2>
      <div class="notes">${esc(noteText || '—')}</div>
      <footer><span>TYMM Sanal Fizik Laboratuvarı · Deneyap Atölyesi</span><span>© 2026 Uzm. Fiz. Öğr. Hasan BOZKURT</span></footer>
      <script>window.addEventListener('load',()=>setTimeout(()=>window.print(),180));</script>
      </body></html>`;
    const win = window.open('', '_blank', 'width=940,height=780');
    if (!win) {
      download(html, `deney-raporu-${activeTab}.html`, 'text/html;charset=utf-8');
      toast('Açılır pencere engellendi; rapor HTML olarak indirildi.');
      return;
    }
    const blobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    win.location.replace(blobUrl);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }

  function action(name) {
    if(name==='undo'||name==='redo') return swapHistory(name==='undo');
    if(name==='toggle-panel') {setPanel(panelMode==='workspace'?'settings':'workspace');return;}
    if (name === 'stock-prev' || name === 'stock-next') {
      const rail = paletteEl.querySelector('.sb-pal-grid');
      const step = name === 'stock-prev' ? -.73 : .73;
      rail?.scrollBy({ left: rail.clientWidth * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      return;
    }
    if(name==='play') paused=!paused;
    if(name==='step') {paused=true;tick=true;}
    if(name==='rewind') {
      paused=true;tick=false;clocks.set(activeTab,0);recentSamples.delete(activeTab);
      if(activeTab==='mechanics') resetMechanicsDynamic(mechanics);
      else if ('t' in states[activeTab]) states[activeTab].t=0;
      if (activeTab === 'waves' || activeTab === 'circuit') {
        rewindDynamics(states[activeTab]);
        renderInspector();
        lastInspectorTick = -Infinity;
      }
      if(activeTab==='fluids') {
        for (const block of fluids.blocks) {
          const initial=fluids.startPositions.get(block.id);
          if (initial) Object.assign(block,initial);
        }
        if (fluids.startTemperature!==null) fluids.fluidTemp=fluids.startTemperature;
        if (fluids.startFluidMass!=null) fluids.fluidMass=fluids.startFluidMass;
        fluids.startPositions.clear();
        fluids.startTemperature=null;
        fluids.startFluidMass=null;
        fluids.tempHistory=[];
      }
    }
    if(name==='record') return recordPoint();
    if (name === 'zoom-in' || name === 'zoom-out') {
      const factor = name === 'zoom-in' ? 1.27 : 1 / 1.27;
      const nextZoom = clamp(zoom * factor, 0.65, 3.5);
      if (use3D() && nextZoom !== zoom) webgl.zoomBy(zoom / nextZoom);
      zoom = nextZoom;
    }
    if(name==='fit') resetCamera();
    if(name==='cam-top' && use3D()) webgl.fit({ region: cameraRegion, angle: 'top' });
    if(name==='cam-iso' && use3D()) webgl.fit({ region: cameraRegion });
    if(name==='toggle-labels') {
      labelsVisible = !labelsVisible;
      if (use3D()) webgl.setLabelsVisible(labelsVisible);
    }
    if(name==='toggle-appearance') {
      sbAppearance = sbAppearance === 'dark' ? 'light' : 'dark';
      saveAppearance(sbAppearance);
      syncAppearanceUI();
      lastInspectorTick = -Infinity;
      return;
    }
    if(name==='toggle-all-groups') {
      const groups = [...(paletteEl?.querySelectorAll('details.sb-pal-accordion') || [])];
      const nextOpen = !groups.some((g) => g.open);
      for (const g of groups) {
        g.open = nextOpen;
        if (g.dataset.groupId) paletteGroupOpen.set(`${activeTab}:${g.dataset.groupId}`, nextOpen);
      }
      syncGroupCollapseButton();
      return;
    }
    if(name==='focus-circuit') focusCircuit();
    if(name==='pan') {
      panMode=!panMode; rulerMode=false; protractorMode=false;
      if (activeTab === 'circuit') {
        circuit.wireMode = false; circuit.cutMode = false; circuit.wireStart = null;
        renderCircuitTools(); updateStagePrompt();
      }
      canvas.style.cursor=panMode?'grab':'';
    }
    if(name==='ruler') {
      rulerMode=!rulerMode; panMode=false; protractorMode=false;
      if(!rulerMode) ruler=null;
      if (activeTab === 'circuit') {
        circuit.wireMode = false; circuit.cutMode = false; circuit.wireStart = null;
        renderCircuitTools(); updateStagePrompt();
      }
      canvas.style.cursor=rulerMode?'crosshair':'';
    }
    if(name==='protractor') {
      protractorMode=!protractorMode; panMode=false; rulerMode=false;
      if(!protractorMode) protractor=null;
      else if(!protractor) protractor={ x: canvasW * 0.5, y: canvasH * 0.5, angle: 0, radius: 74 };
      if (activeTab === 'circuit') {
        circuit.wireMode = false; circuit.cutMode = false; circuit.wireStart = null;
        renderCircuitTools(); updateStagePrompt();
      }
      canvas.style.cursor=protractorMode?'crosshair':'';
    }
    if(name==='save') {
      try {localStorage.setItem(STORAGE_KEY,JSON.stringify(exportFile()));toast('Düzenek bu tarayıcıya kaydedildi.');}
      catch {toast('Yerel kayıt yapılamadı. Düzenek dosyasını indirebilirsin.');}
    }
    if(name==='load') {
      try {
        const data=localStorage.getItem(STORAGE_KEY);
        if(!data) {toast('Tarayıcıda kayıtlı düzenek yok.');return;}
        applyFile(JSON.parse(data));
      } catch(e) {toast(e.message);}
    }
    if(name==='export') download(JSON.stringify(exportFile(),null,2),`serbest-lab-${activeTab}.json`,'application/json');
    if(name==='import') modalEl.querySelector('#sbImport').click();
    if (name === 'image') {
      if (use3D()) webgl.render(() => draw3D(0, activeTab === 'fluids' ? stepFluids(fluids, canvasW, canvasH, 0) : undefined));
      canvas.toBlob(blob => { if (blob) download(blob, `serbest-lab-${activeTab}.png`, 'image/png'); });
    }
    if (name === 'copy-image') {
      if (use3D()) webgl.render(() => draw3D(0, activeTab === 'fluids' ? stepFluids(fluids, canvasW, canvasH, 0) : undefined));
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            toast('Sahne görüntüsü panoya kopyalandı.');
          } else {
            toast('Panoya kopyalama desteklenmiyor; PNG olarak indirebilirsiniz.');
          }
        } catch {
          toast('Panoya kopyalama izni alınamadı.');
        }
      }, 'image/png');
    }
    if (name === 'print-report') {
      printLabReport();
      return;
    }
    if (name === 'share-task') {
      const entered = window.prompt('Öğrenciye gösterilecek tek satırlık görev notunu yaz:', teacherGoal || '');
      if (entered === null) return;
      teacherGoal = entered.trim().slice(0, 280);
      updateTeacherGoalBanner();
      name = 'share-link';
    }
    if (name === 'share-link') {
      try {
        const json = JSON.stringify(exportFile());
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
        const hash = '#sb=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        try { history.replaceState?.(null, '', hash); } catch {}
        const url = location.href.split('#')[0] + hash;
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(url).then(() => toast('Paylaşım bağlantısı panoya kopyalandı.')).catch(() => toast('Bağlantı adres çubuğuna eklendi.'));
        } else {
          toast('Bağlantı adres çubuğuna eklendi.');
        }
      } catch {
        toast('Paylaşım bağlantısı oluşturulamadı.');
      }
    }
    if(name==='csv') {
      const readings=records.get(activeTab)||[];
      if(!readings.length){toast('Önce ölçüm kaydet.');return;}
      const q=v=>'"'+String(v).replaceAll('"','""')+'"';
      const rows=readings.map(p=>[p.t.toFixed(4),metricName(p),p.value.toPrecision(8),p.unit].map(q).join(','));
      download('\ufeff'+['Zaman (s),Ölçüm,Değer,Birim',...rows].join('\r\n'),`olcum-${activeTab}.csv`,'text/csv;charset=utf-8');
    }
    updateWorkbench();
  }

  /* ---------------- POINTER INTERACTIONS ---------------- */

  function getCanvasPos(ev, offset = dragPlaneOffset) {
    const rect = canvas.getBoundingClientRect();
    if (use3D()) {
      return webgl.pointAt(ev.clientX, ev.clientY, rect, offset) || { x: canvasW / 2, y: canvasH / 2 };
    }
    const v = viewTransform();
    return { x: (ev.clientX - rect.left - v.x) / v.scale, y: (ev.clientY - rect.top - v.y) / v.scale };
  }

  function activeHitScale() {
    return Math.max(0.15, use3D() ? webgl.scale() : viewTransform().scale);
  }

  function findCircuitPinAt(x, y, touch = false) {
    let closest = null;
    const fingerRadius = (touch ? 21 : 12) / activeHitScale();
    let distance = circuit.wireMode || circuit.wireStart ? Math.max(11, fingerRadius)
      : Math.min(CIRCUIT_HALF * .8, Math.max(11, fingerRadius));
    for (const comp of circuit.components) {
      for (const pin of ['a', 'b']) {
        const p = getCompPinPos(comp, pin);
        const d = Math.hypot(x - p.x, y - p.y);
        if (d <= distance) {
          closest = { compId: comp.id, pin };
          distance = d;
        }
      }
    }
    return closest;
  }

  function findCircuitWireAt(pos, touch) {
    let closest = null;
    let distance = Math.max(7, (touch ? 16 : 8) / activeHitScale());
    for (const [id, points] of circuitRoutes(circuit)) {
      if (!points) continue;
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]];
        const d = distPtSeg(pos.x, pos.y, a.x, a.y, b.x, b.y);
        if (d <= distance) {
          closest = id;
          distance = d;
        }
      }
    }
    return closest;
  }

  function addWireBetween(a, b) {
    if (!a || !b || circuitEndpointKey(a) === circuitEndpointKey(b)) return false;
    if (circuitWireExists(circuit,a,b)) {
      toast('Bu klemensler zaten aynı kabloyla bağlı.');
      return false;
    }
    if (circuit.wires.length >= 100) {
      toast('Tezgâhta en çok 100 kablo olabilir.');
      return false;
    }
    circuit.wires.push({ id: circuit.nextId++, from: { ...a }, to: { ...b } });
    circuit.selectedWireId = null;
    solveCircuitMNA(circuit);
    renderInspector();
    toast('Kablo bağlandı.');
    return true;
  }

  function onPointerDown(ev) {
    if (!ev.isPrimary || ev.button > 2) return;
    canvas.setPointerCapture?.(ev.pointerId);
    orbitDrag = null;
    dragPlaneOffset = 0;

    const is3D = use3D();
    if (is3D && (panMode || ev.button === 1 || ev.button === 2)) {
      orbitDrag = { x: ev.clientX, y: ev.clientY, mode: (panMode || ev.button === 1) ? 'pan' : 'orbit', moved: false };
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const hit = is3D ? webgl.pick(ev.clientX, ev.clientY, rect) : null;
    const wirePick3D = is3D && activeTab === 'circuit' && !hit && !rulerMode && !protractorMode && !circuit.wireStart && !circuit.wireMode && !circuit.cutMode
      ? findCircuitWireAt(getCanvasPos(ev, 8), ev.pointerType !== 'mouse')
      : null;
    if (is3D && !hit && wirePick3D == null && !rulerMode && !protractorMode && !(activeTab === 'circuit' && (circuit.wireStart || circuit.wireMode || circuit.cutMode))) {
      orbitDrag = { x: ev.clientX, y: ev.clientY, mode: 'orbit', moved: false };
      return;
    }
    if (hit) dragPlaneOffset = hit.offset;
    const pos = hit ? { ...hit.logical } : getCanvasPos(ev, dragPlaneOffset);
    const dragPos = hit ? { ...hit.projected } : pos;

    dragStart = snapshot();
    if (panMode || ev.button === 1) {
      drag = { tab: 'pan', x: ev.clientX, y: ev.clientY, panX, panY };
      return;
    }
    if (rulerMode) {
      const rPos = is3D ? getCanvasPos(ev, 10) : pos;
      ruler = { x: rPos.x, y: rPos.y, endX: rPos.x, endY: rPos.y };
      drag = { tab: 'ruler' };
      return;
    }
    if (protractorMode) {
      const pPos = is3D ? getCanvasPos(ev, 10) : pos;
      if (!protractor) {
        protractor = { x: pPos.x, y: pPos.y, angle: 0, radius: 74 };
        drag = { tab: 'protractor_rot' };
      } else {
        const dCenter = Math.hypot(pPos.x - protractor.x, pPos.y - protractor.y);
        if (dCenter <= 24) {
          drag = { tab: 'protractor_move', ox: pPos.x - protractor.x, oy: pPos.y - protractor.y };
        } else if (dCenter <= (protractor.radius || 74) + 22) {
          drag = { tab: 'protractor_rot' };
        } else {
          protractor.x = pPos.x;
          protractor.y = pPos.y;
          drag = { tab: 'protractor_move', ox: 0, oy: 0 };
        }
      }
      return;
    }
    if (activeTab==='gas') {
      const g=gasGeometry(gas.volume);
      if(Math.abs(pos.x-g.pistonX)<Math.max(28,14/activeHitScale()) && pos.y>g.top-30 && pos.y<g.bottom+30) {
        drag={tab:'piston',offset:dragPos.x-g.pistonX};
      }
      return;
    }
    if (activeTab==='quantum') {
      const item=[...quantum.elements].reverse().find(e=>Math.abs(pos.x-e.x)<(e.type==='furnace'?163:e.type==='spectrum'?152:76) && Math.abs(pos.y-e.y)<(e.type==='furnace'?87:e.type==='spectrum'?74:58));
      quantum.selectedId=item?.id??null;
      if(item)drag={tab:'quantum',item,ox:dragPos.x-item.x,oy:dragPos.y-item.y};
      renderInspector();
      return;
    }
    if (activeTab==='nuclear') {
      if (Math.abs(pos.x - nuclear.detectorX) < 46 && Math.abs(pos.y - canvasH * 0.48) < 50) {
        drag = { tab: 'nuclear_det', ox: dragPos.x - nuclear.detectorX };
        return;
      }
      const sh = [...(nuclear.shields || [])].reverse().find(s => Math.abs(pos.x - s.x) < 26 && Math.abs(pos.y - canvasH * 0.48) < 76);
      nuclear.selectedId = sh?.id ?? null;
      if (sh) drag = { tab: 'nuclear_shield', item: sh, ox: dragPos.x - sh.x };
      renderInspector();
      return;
    }

    if (activeTab === 'circuit') {
      circuit.pointerPos = dragPos;
      const touch = ev.pointerType !== 'mouse';
      if (circuit.cutMode) {
        const wireId = findCircuitWireAt(pos, touch);
        if (wireId != null) drag = { tab: 'circuit_cut', wireId };
        return;
      }
      const pinHit = findCircuitPinAt(pos.x, pos.y, touch);
      circuit.hoverPin = pinHit;
      if (pinHit) {
        const pending = circuit.wireStart;
        if (pending && circuitEndpointKey(pending) !== circuitEndpointKey(pinHit)) {
          drag = { tab: 'circuit_wire', first: pending, prior: pending, next: pinHit, x: pos.x, y: pos.y };
        } else {
          circuit.wireStart = pinHit;
          drag = { tab: 'circuit_wire', first: pinHit, prior: pending, x: pos.x, y: pos.y };
        }
        renderCircuitTools();
        return;
      }

      if (circuit.wireStart || circuit.wireMode) {
        circuit.wireStart = null;
        renderCircuitTools();
        return;
      }

      // Match the rotated hit area to the chassis visible on the workbench.
      for (let i = circuit.components.length - 1; i >= 0; i--) {
        const comp = circuit.components[i];
        const [,halfX,halfY]=CIRCUIT_INSTRUMENTS[comp.type];
        const radians=degToRad(comp.rot||0),dx=pos.x-comp.x,dy=pos.y-comp.y;
        const x=dx*Math.cos(radians)+dy*Math.sin(radians);
        const y=-dx*Math.sin(radians)+dy*Math.cos(radians);
        if (Math.abs(x)<=halfX+4&&Math.abs(y)<=halfY+4) {
          circuit.selectedCompId = comp.id;
          circuit.selectedWireId = null;
          drag = {
            tab: 'circuit_comp',
            item: comp,
            ox: dragPos.x - comp.x,
            oy: dragPos.y - comp.y,
            startX: dragPos.x,
            startY: dragPos.y,
            moved: false,
          };
          renderInspector();
          return;
        }
      }

      circuit.selectedWireId = findCircuitWireAt(pos, touch);
      circuit.selectedCompId = null;
      renderInspector();
      renderCircuitTools();
    } else if (activeTab === 'optics') {
      for (let i = optics.elements.length - 1; i >= 0; i--) {
        const el = optics.elements[i];
        const angle = degToRad(el.angle);
        const dx = pos.x - el.x, dy = pos.y - el.y;
        const x = dx * Math.cos(angle) + dy * Math.sin(angle);
        const y = -dx * Math.sin(angle) + dy * Math.cos(angle);
        const source = el.type.startsWith('laser') || el.type === 'white';
        const inside = el.type === 'prism' ? Math.hypot(x, y) <= el.halfLen + 5
          : Math.abs(x) <= (source ? 37 : (el.type === 'mirror_concave' || el.type === 'mirror_convex') ? 56 : 28)
            && Math.abs(y) <= (source ? 32 : el.halfLen + 8);
        if (inside) {
          optics.selectedId = el.id;
          drag = { tab: 'optics', item: el, ox: dragPos.x - el.x, oy: dragPos.y - el.y };
          renderInspector();
          return;
        }
      }
      optics.selectedId = null;
      renderInspector();
    } else if (activeTab === 'mechanics') {
      // Force arrows first
      for (let i = mechanics.forces.length - 1; i >= 0; i--) {
        const f = mechanics.forces[i];
        const rad = degToRad(f.angle);
        const len = clamp(f.mag * 1.4, 24, 130);
        const tx = f.x + Math.cos(rad) * len;
        const ty = f.y + Math.sin(rad) * len;
        if (Math.hypot(pos.x - tx, pos.y - ty) <= 18) {
          mechanics.selectedId = f.id;
          drag = { tab: 'mech_force_tip', item: f };
          renderInspector();
          return;
        }
        if (distPtSeg(pos.x, pos.y, f.x, f.y, tx, ty) <= 12) {
          mechanics.selectedId = f.id;
          drag = { tab: 'mech_force', item: f, ox: dragPos.x - f.x, oy: dragPos.y - f.y };
          renderInspector();
          return;
        }
      }
      // Blocks
      for (let i = mechanics.blocks.length - 1; i >= 0; i--) {
        const b = mechanics.blocks[i];
        if (Math.abs(pos.x - b.x) <= b.size * 0.6 && Math.abs(pos.y - b.y) <= b.size * 0.6) {
          mechanics.selectedId = b.id;
          drag = { tab: 'mech_block', item: b, ox: dragPos.x - b.x, oy: dragPos.y - b.y };
          renderInspector();
          return;
        }
      }
      // Springs
      for (let i = mechanics.springs.length - 1; i >= 0; i--) {
        const sp = mechanics.springs[i];
        if (Math.hypot(pos.x - sp.x, pos.y - sp.y) <= 18) {
          mechanics.selectedId = sp.id;
          drag = { tab: 'mech_spring', item: sp, ox: dragPos.x - sp.x, oy: dragPos.y - sp.y };
          renderInspector();
          return;
        }
      }
      // Ramps
      for (let i = mechanics.ramps.length - 1; i >= 0; i--) {
        const r = mechanics.ramps[i];
        const rh = r.width * Math.tan(degToRad(r.angle));
        if (pos.x >= r.x && pos.x <= r.x + r.width && pos.y <= r.y && pos.y >= r.y - rh) {
          mechanics.selectedId = r.id;
          drag = { tab: 'mech_ramp', item: r, ox: dragPos.x - r.x };
          renderInspector();
          return;
        }
      }
      for (let i = (mechanics.pulleys?.length || 0) - 1; i >= 0; i--) {
        const p = mechanics.pulleys[i];
        if (Math.hypot(pos.x - p.x, pos.y - p.y) <= (p.radius || 18) + 12) {
          mechanics.selectedId = p.id;
          drag = { tab: 'mech_pulley', item: p, ox: dragPos.x - p.x, oy: dragPos.y - p.y };
          renderInspector();
          return;
        }
      }
      mechanics.selectedId = null;
      renderInspector();
    } else if (activeTab === 'waves') {
      if (Math.hypot(pos.x - waves.probe.x, pos.y - waves.probe.y) <= 20) {
        drag = { tab: 'waves_probe', ox: dragPos.x - waves.probe.x, oy: dragPos.y - waves.probe.y };
        return;
      }
      for (let i = waves.sources.length - 1; i >= 0; i--) {
        const s = waves.sources[i];
        if (Math.hypot(pos.x - s.x, pos.y - s.y) <= 18) {
          waves.selectedId = s.id;
          drag = { tab: 'waves_src', item: s, ox: dragPos.x - s.x, oy: dragPos.y - s.y };
          renderInspector();
          return;
        }
      }
      for (let i = waves.barriers.length - 1; i >= 0; i--) {
        const bar = waves.barriers[i];
        const segs = getBarrierSegments(bar);
        if (segs.some((s) => distPtSeg(pos.x, pos.y, s.ax, s.ay, s.bx, s.by) <= 14)) {
          waves.selectedId = bar.id;
          drag = { tab: 'waves_bar', item: bar, ox: dragPos.x - bar.x, oy: dragPos.y - bar.y };
          renderInspector();
          return;
        }
      }
      for (let i = (waves.zones?.length || 0) - 1; i >= 0; i--) {
        const z = waves.zones[i];
        if (pos.x >= z.x && pos.x <= z.x + z.w && pos.y >= z.y && pos.y <= z.y + z.h) {
          waves.selectedId = z.id;
          drag = { tab: 'waves_zone', item: z, ox: dragPos.x - z.x, oy: dragPos.y - z.y };
          renderInspector();
          return;
        }
      }
      waves.selectedId = null;
      renderInspector();
    } else if (activeTab === 'fields') {
      if (Math.hypot(pos.x - fields.probe.x, pos.y - fields.probe.y) <= 24) {
        drag = { tab: 'fields_probe', ox: dragPos.x - fields.probe.x, oy: dragPos.y - fields.probe.y };
        return;
      }
      for (let i = fields.items.length - 1; i >= 0; i--) {
        const it = fields.items[i];
        const angle = degToRad(it.angle || 0);
        const dx = pos.x - it.x, dy = pos.y - it.y;
        const x = dx * Math.cos(angle) + dy * Math.sin(angle);
        const y = -dx * Math.sin(angle) + dy * Math.cos(angle);
        const hitItem = it.type === 'magnet' ? Math.abs(x) <= 47 && Math.abs(y) <= 22
          : it.type === 'coil' ? Math.abs(x) <= 46 && Math.abs(y) <= 24
          : it.type === 'plate' ? Math.abs(x) <= 18 && Math.abs(y) <= 62
          : Math.abs(dx) <= 26 && Math.abs(dy) <= 24;
        if (hitItem) {
          fields.selectedId = it.id;
          drag = { tab: 'fields_item', item: it, ox: dragPos.x - it.x, oy: dragPos.y - it.y };
          renderInspector();
          return;
        }
      }
      fields.selectedId = null;
      renderInspector();
    } else if (activeTab === 'fluids') {
      const tank=fluidTankGeometry(fluids,canvasW,canvasH);
      const probeY=tank.waterY+fluids.probeDepth*(tank.tankBottom-tank.waterY);
      if (Math.hypot(pos.x-(tank.tankRight-55),pos.y-probeY)<=22) {
        drag={tab:'fluids_probe',dy:dragPos.y-probeY};
        return;
      }
      for (let i = fluids.blocks.length - 1; i >= 0; i--) {
        const b = fluids.blocks[i];
        if (Math.abs(pos.x - b.x) <= b.size * 0.6 && Math.abs(pos.y - b.y) <= b.size * 0.6) {
          fluids.selectedId = b.id;
          drag = { tab: 'fluids_block', item: b, ox: dragPos.x - b.x, oy: dragPos.y - b.y };
          renderInspector();
          return;
        }
      }
    }
  }

  function onPointerMove(ev) {
    if (!ev.isPrimary) return;
    if (orbitDrag && use3D()) {
      const dx = ev.clientX - orbitDrag.x;
      const dy = ev.clientY - orbitDrag.y;
      if (Math.hypot(dx, dy) > 2) orbitDrag.moved = true;
      orbitDrag.x = ev.clientX;
      orbitDrag.y = ev.clientY;
      if (orbitDrag.mode === 'pan') webgl.pan(dx, dy);
      else webgl.orbit(dx, dy);
      return;
    }
    const pos = getCanvasPos(ev);
    if(drag?.tab==='pan') {
      panX=clamp(drag.panX+ev.clientX-drag.x,-viewW,viewW);
      panY=clamp(drag.panY+ev.clientY-drag.y,-viewH,viewH);
      return;
    }
    if(drag?.tab==='ruler') {ruler.endX=pos.x;ruler.endY=pos.y;return;}
    if(drag?.tab==='protractor_move' && protractor) {
      protractor.x=clamp(pos.x-drag.ox,20,canvasW-20);
      protractor.y=clamp(pos.y-drag.oy,20,canvasH-20);
      return;
    }
    if(drag?.tab==='protractor_rot' && protractor) {
      protractor.angle=radToDeg(Math.atan2(pos.y-protractor.y,pos.x-protractor.x));
      return;
    }
    if(drag?.tab==='piston') {
      gas.volume = volumeAtPiston(pos.x - drag.offset);
      return;
    }
    if (activeTab === 'circuit') {
      circuit.pointerPos = pos;
      circuit.hoverPin = circuit.cutMode ? null : findCircuitPinAt(pos.x, pos.y, ev.pointerType !== 'mouse');
      circuit.hoverWireId = circuit.cutMode ? findCircuitWireAt(pos, ev.pointerType !== 'mouse') : null;
      if (!panMode && !rulerMode && !protractorMode) {
        canvas.style.cursor = circuit.cutMode ? 'crosshair' : drag?.tab === 'circuit_comp' ? 'grabbing'
          : circuit.hoverPin || circuit.wireMode || circuit.wireStart ? 'crosshair' : 'default';
      }
    }
    if (!drag) return;

    if (drag.tab === 'circuit_comp' && Math.hypot(pos.x - drag.startX, pos.y - drag.startY) > 5) {
      drag.moved = true;
    }
    if (drag.tab === 'mech_force_tip') {
      const dx = pos.x - drag.item.x;
      const dy = pos.y - drag.item.y;
      drag.item.angle = Math.round(radToDeg(Math.atan2(dy, dx)));
      drag.item.mag = clamp(Math.round(Math.hypot(dx, dy) / 1.4), 5, 150);
    } else if (drag.tab === 'fluids_probe') {
      const tank = fluidTankGeometry(fluids, canvasW, canvasH);
      fluids.probeDepth = clamp((pos.y - drag.dy - tank.waterY) / (tank.tankBottom - tank.waterY), 0, 1);
    } else translateObject(drag.tab, drag.item, pos.x - drag.ox, pos.y - drag.oy, ev.shiftKey);
  }

  function snapSmartGuides(type, item, rawX, rawY, disableSnap = false) {
    smartGuides = [];
    if (use3D() || disableSnap || type === 'circuit_comp' || type === 'mech_ramp') return { x: rawX, y: rawY };
    const threshold = 6;
    const xs = [canvasW * 0.5];
    const ys = [canvasH * 0.5];
    for (const [other] of sceneObjects()) {
      if (!other || other === item || typeof other.x !== 'number' || typeof other.y !== 'number') continue;
      xs.push(other.x);
      ys.push(other.y);
    }
    let bestX = rawX;
    let minDx = threshold + 1;
    for (const tx of xs) {
      const d = Math.abs(rawX - tx);
      if (d < minDx) { minDx = d; bestX = tx; }
    }
    let bestY = rawY;
    let minDy = threshold + 1;
    for (const ty of ys) {
      const d = Math.abs(rawY - ty);
      if (d < minDy) { minDy = d; bestY = ty; }
    }
    if (minDx <= threshold) smartGuides.push({ axis: 'x', pos: bestX });
    if (minDy <= threshold) smartGuides.push({ axis: 'y', pos: bestY });
    return { x: minDx <= threshold ? bestX : rawX, y: minDy <= threshold ? bestY : rawY };
  }

  function translateObject(type, item, x, y, shiftKey = false) {
    const snapped = snapSmartGuides(type, item, x, y, shiftKey);
    const sx = snapped.x;
    const sy = snapped.y;
    if (type === 'circuit_comp') {
      item.x = clamp(snap(x, CIRCUIT_GRID), CIRCUIT_GRID * 2, canvasW - CIRCUIT_GRID * 2);
      item.y = clamp(snap(y, CIRCUIT_GRID), CIRCUIT_GRID * 2, canvasH - CIRCUIT_GRID * 2);
    } else if (type === 'quantum') {
      const pad = item.type === 'furnace' ? 165 : item.type === 'spectrum' ? 156 : 70;
      item.x = clamp(sx, pad, canvasW - pad);
      item.y = clamp(sy, 83, canvasH - 83);
    } else if (type === 'nuclear_shield') {
      item.x = clamp(sx, 210, nuclear.detectorX - 48);
    } else if (type === 'nuclear_det') {
      nuclear.detectorX = clamp(sx, 260, canvasW - 76);
    } else if (type === 'optics') {
      item.x = clamp(sx, 36, canvasW - 36);
      item.y = clamp(sy, 36, canvasH - 36);
    } else if (type === 'mech_block') {
      item.x = clamp(sx, 28, canvasW - 28);
      item.y = clamp(sy, 28, canvasH - 62);
      const half = item.size * 0.5;
      for (const r of mechanics.ramps) {
        const f = getRampFrame(r);
        const relX = item.x - f.topX;
        const relY = item.y - f.topY;
        const proj = relX * f.tx + relY * f.ty;
        const dist = relX * f.nx + relY * f.ny;
        if (proj >= 0 && proj <= f.slen && dist <= half + 8 && dist > -half * 0.75) {
          snapBlockToRamp(item, r, proj);
          break;
        }
      }
      item.vx = 0; item.vy = 0;
      if (!mechanics.running) {
        item.initX = item.x;
        item.initY = item.y;
      }
      mechanics.forces.forEach((f) => {
        if (f.attachedBlockId === item.id) { f.x = item.x; f.y = item.y; }
      });
    } else if (type === 'mech_ramp') {
      item.x = clamp(x, 16, canvasW - item.width - 16);
    } else if (type === 'mech_spring') {
      item.x = clamp(sx, 20, canvasW - 20);
      item.y = clamp(sy, 20, canvasH - 46);
    } else if (type === 'mech_pulley') {
      item.x = clamp(sx, 24, canvasW - 24);
      item.y = clamp(sy, 24, canvasH - 60);
    } else if (type === 'mech_force') {
      item.x = clamp(sx, 20, canvasW - 20);
      item.y = clamp(sy, 20, canvasH - 46);
      // Auto-snap to nearby block
      const near = mechanics.blocks.find((b) => Math.hypot(b.x - item.x, b.y - item.y) < 38);
      item.attachedBlockId = near ? near.id : null;
      if (near) { item.x = near.x; item.y = near.y; }
    } else if (type === 'waves_probe') {
      waves.probe.x = clamp(x, 16, canvasW - 16);
      waves.probe.y = clamp(y, 16, canvasH - 16);
    } else if (type === 'waves_src' || type === 'waves_bar') {
      item.x = clamp(sx, 24, canvasW - 24);
      item.y = clamp(sy, 24, canvasH - 24);
    } else if (type === 'waves_zone') {
      item.x = clamp(sx, 8, Math.max(8, canvasW - item.w - 8));
      item.y = clamp(sy, 8, Math.max(8, canvasH - item.h - 8));
    } else if (type === 'fields_probe') {
      fields.probe.x = clamp(x, 22, canvasW - 22);
      fields.probe.y = clamp(y, 22, canvasH - 22);
    } else if (type === 'fields_item') {
      item.x = clamp(sx, 28, canvasW - 28);
      item.y = clamp(sy, 28, canvasH - 28);
    } else if (type === 'fluids_block') {
      const half=item.size/2;
      item.x = clamp(sx,Math.max(46,canvasW*.12)+half+4,canvasW-Math.max(46,canvasW*.12)-half-4);
      item.y = clamp(sy,half+8,canvasH-44-half);
      item.vy = 0;
    }
  }

  function moveFromKeyboard(event) {
    const direction = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] }[event.key];
    if (!direction) return false;
    const object = sceneObjects().find(([item]) => item.id === selectedObjectId());
    if (!object) return false;
    const [item, , movement] = object;
    if (movement === 'mech_ramp' && direction[1]) return true;
    const before = snapshot();
    const step = movement === 'circuit_comp' ? CIRCUIT_GRID : event.shiftKey ? 42 : 8;
    translateObject(movement, item, item.x + step * direction[0], item.y + step * direction[1]);
    remember(before);
    return true;
  }

  function onPointerUp(ev) {
    if(!openState || !ev.isPrimary) return;
    if (orbitDrag) {
      if (!orbitDrag.moved) {
        if (activeTab === 'circuit') { circuit.selectedCompId = null; circuit.selectedWireId = null; }
        else if (states[activeTab] && 'selectedId' in states[activeTab]) states[activeTab].selectedId = null;
        renderInspector();
      }
      orbitDrag = null;
      return;
    }
    const pos = getCanvasPos(ev);
    if (drag) {
      if (drag.tab === 'circuit_wire') {
        const moved = Math.hypot(pos.x - drag.x, pos.y - drag.y) * activeHitScale() > 5;
        const end = moved ? findCircuitPinAt(pos.x, pos.y, ev.pointerType !== 'mouse') : drag.next;
        if (end && addWireBetween(drag.first, end)) circuit.wireStart = null;
        else if (moved || (drag.prior && !drag.next)) circuit.wireStart = null;
        renderCircuitTools();
      } else if (drag.tab === 'circuit_cut') {
        if (findCircuitWireAt(pos, ev.pointerType !== 'mouse') === drag.wireId) {
          circuit.selectedWireId = drag.wireId;
          circuit.selectedCompId = null;
          deleteSelectedCircuit();
          toast('Kablo çıkarıldı.');
        }
      } else if (drag.tab === 'circuit_comp' && !drag.moved && drag.item.type === 'switch') {
        drag.item.closed = !drag.item.closed;
        solveCircuitMNA(circuit);
        renderInspector();
      } else if (drag.tab === 'mech_force_tip' || drag.tab==='piston' || drag.tab==='fluids_probe') {
        renderInspector();
      }
    }
    remember(dragStart);
    dragStart=null;
    drag = null;
    smartGuides = [];
    canvas.style.cursor = panMode ? 'grab' : (rulerMode || protractorMode) ? 'crosshair' : '';
  }

  /* ---------------- RENDER LOOP & MODAL LIFECYCLE ---------------- */

  function draw3D(dt, geom) {
    const v = webgl;
    if (activeTab === 'circuit') {
      circuit.phase = (circuit.phase + dt * 60) % 10000;
      renderCircuit3D(v,circuit,{routes:circuitRoutes(circuit),pinPosition:getCompPinPos,resistance:componentResistance});
    } else if (activeTab === 'optics') {
      renderOptics3D(v,optics,{rays:opticsRays(optics,canvasW,canvasH).filter(seg => !seg.virtual)});
    } else if (activeTab === 'mechanics') {
      renderMechanics3D(v,mechanics,{floorY:canvasH-42,blockAngle:(b)=>getMechanicsBlockAngle(b,mechanics.ramps,canvasH-42)});
    } else if (activeTab === 'waves') {
      waves.running = dt > 0;
      waves.t += dt;
      if (dt > 0) {
        for (const s of waves.sources) {
          if (!s.vx && !s.vy) continue;
          s.x += (s.vx || 0) * dt;
          s.y += (s.vy || 0) * dt;
          if (s.x < 34) { s.x = 34; s.vx = Math.abs(s.vx || 0); }
          if (s.x > canvasW - 34) { s.x = canvasW - 34; s.vx = -Math.abs(s.vx || 0); }
          if (s.y < 34) { s.y = 34; s.vy = Math.abs(s.vy || 0); }
          if (s.y > canvasH - 34) { s.y = canvasH - 34; s.vy = -Math.abs(s.vy || 0); }
        }
      }
      renderWaves3D(v,waves,{field:waveSurface(waves,canvasW,canvasH),barrierSegments:getBarrierSegments});
    } else if (activeTab === 'fields') {
      const channels = fieldChannels(fields);
      const magnetic = channels.magnetic && (!channels.electric || fields.showMagnetic);
      updateFieldProbe(fields,magnetic);
      renderFields3D(v,fields,{sample:(x,y)=>sampleFieldsAt(fields,x,y),magnetic});
    } else if (activeTab === 'fluids') {
      const pressure = pressureReading(fluids,geom);
      const fluid = FLUID_TYPES[fluids.fluidKey];
      const color = {water:'#3a98af',oil:'#b99232',glycerin:'#8b6ec4',mercury:'#80959e'}[fluids.fluidKey];
      renderFluids3D(v,fluids,{ geometry:geom, pressure,
        probe:{x:geom.tankRight-55,y:geom.waterY+pressure.depth*FLUID_PX_PER_M},
        liquid:{name:fluid.name,rho:fluid.rho,color} });
    } else if (activeTab === 'heat') {
      renderHeat3D(v,heat,{reading:readHeat(heat),options:heatOptions(heat)});
    } else if (activeTab === 'gas') {
      renderGas3D(v,gas,{geometry:gasGeometry(gas.volume),pressure:gasPressure(gas.volume,gas.temperature,gas.amount)});
    } else if (activeTab === 'quantum') {
      renderQuantum3D(v,quantum,linkedTubes(quantum));
    } else if (activeTab === 'solidstate') {
      renderSolidState3D(v,solidstate);
    } else if (activeTab === 'nuclear') {
      renderNuclear3D(v,nuclear);
    } else if (activeTab === 'plasma') {
      renderPlasma3D(v,plasma);
    }
    if (ruler) {
      const a = v.world(ruler.x,ruler.y,10);
      const b = v.world(ruler.endX,ruler.endY,10);
      const d = Math.hypot(ruler.endX-ruler.x,ruler.endY-ruler.y);
      const unit = activeTab === 'optics' ? OPTICS_PIXELS_PER_METER
        : ['mechanics','waves','fields'].includes(activeTab) ? PIXELS_PER_METER : null;
      const rule = v.node('bench-ruler', group => {
        group.userData.line = v.path(group,[a,b],2.4,v.material('#f2c177',.42,.3));
        group.userData.caption = v.label(group,'',105,26,0,0,0,
          ['mechanics','fluids'].includes(activeTab) ? 'front' : 'up');
      });
      v.setPath(rule.userData.line,[a,b],2.4);
      rule.userData.caption.position.set(...v.world((ruler.x+ruler.endX)/2,(ruler.y+ruler.endY)/2-18,14));
      v.text(rule.userData.caption,unit ? `${(d/unit).toFixed(2)} m` : `${d.toFixed(1)} px`);
    }
  }

  function frame(now) {
    if (!openState) return;
    const elapsed=lastTime?Math.min((now-lastTime)/1000,0.05):0;
    lastTime=now;
    const dt=tick?1/60:paused?0:elapsed*speed;
    tick=false;
    if (dt) {
      if (activeTab === 'waves' || activeTab === 'circuit') rememberDynamics(states[activeTab]);
      clocks.set(activeTab,(clocks.get(activeTab)||0)+dt);
    }
    const pal = getSandbox2DPalette();
    const v=viewTransform();
    let geom;
    try {
    if (activeTab === 'mechanics') {
      mechanics.running = dt > 0;
      const steps = Math.max(1,Math.ceil(dt/.025));
      for (let i=0; i<steps; i++) stepMechanics(mechanics,canvasW,canvasH,dt/steps);
    } else if (activeTab === 'fluids') {
      if (dt) {
        fluids.startTemperature??=fluids.fluidTemp;
        fluids.startFluidMass??=fluids.fluidMass;
        for (const {id,x,y,vy,temp,mass,melted} of fluids.blocks) {
          if (!fluids.startPositions.has(id)) fluids.startPositions.set(id,{x,y,vy,temp,mass,melted:melted||0});
        }
        const dragged=drag?.tab==='fluids_block'?drag.item.id:null;
        const steps=Math.ceil(dt/0.025);
        for(let i=0;i<steps;i++)stepFluids(fluids,canvasW,canvasH,dt/steps,dragged);
      }
      geom=stepFluids(fluids,canvasW,canvasH,0);
    } else if (activeTab === 'circuit' && dt > 0) {
      for (const comp of circuit.components) {
        if (comp.type === 'motor') {
          const r = circuit.solution.compResults.get(comp.id);
          if (r && Number.isFinite(r.i) && Math.abs(r.i) > 0.01) {
            comp._spin = ((comp._spin || 0) + r.i * dt * 10) % (Math.PI * 2);
          }
        }
      }
      if (circuit.components.some(c => c.type === 'capacitor')) {
        // RC transients can finish before the inspector refreshes (135 ms).
        const before = circuitMetric(circuit, selectedPreset);
        const time = clocks.get('circuit');
        solveCircuitMNA(circuit, dt);
        const after = circuitMetric(circuit, selectedPreset);
        if (before && after && Number.isFinite(before.value) && Number.isFinite(after.value)) {
          let samples = recentSamples.get('circuit');
          if (!samples?.length || samples.at(-1).componentId !== before.componentId) {
            samples = appendMetricSample(samples, before, time - dt);
          }
          recentSamples.set('circuit', appendMetricSample(samples, after, time));
        }
      }
    } else if (activeTab === 'heat') heat.t += dt;
    else if (activeTab === 'gas') gas.t += dt;
    else if (activeTab === 'quantum') quantum.t += dt;
    else if (activeTab === 'solidstate') solidstate.t += dt;
    else if (activeTab === 'nuclear') nuclear.t += dt;
    else if (activeTab === 'plasma') plasma.t += dt;
    if (use3D()) webgl.render(() => draw3D(dt, geom));
    else if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawViewportBackdrop(ctx, viewW, viewH, pal, v, activeTab);
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.scale(v.scale, v.scale);
      if (activeTab === 'circuit') renderCircuitCanvas(ctx, canvasW, canvasH, circuit, pal, dt, v.scale);
      else if (activeTab === 'optics') renderOpticsCanvas(ctx, canvasW, canvasH, optics, pal);
      else if (activeTab === 'mechanics') {
        renderMechanicsCanvas(ctx, canvasW, canvasH, mechanics, pal);
      } else if (activeTab === 'waves') {
        waves.running = dt > 0;
        renderWavesCanvas(ctx, canvasW, canvasH, waves, pal, dt);
      } else if (activeTab === 'fields') renderFieldsCanvas(ctx, canvasW, canvasH, fields, pal);
      else if (activeTab === 'fluids') {
        renderFluidsCanvas(ctx, canvasW, canvasH, fluids, pal, geom, clocks.get('fluids') || 0);
      } else if (activeTab === 'heat') {
        renderHeatCanvas(ctx, v.w, v.h, heat, pal, dt);
      } else if (activeTab === 'gas') {
        renderGas(ctx, canvasW, canvasH, gas, pal);
      } else if (activeTab === 'quantum') {
        renderQuantum(ctx, canvasW, canvasH, quantum, pal);
      } else if (activeTab === 'solidstate') {
        renderSolidState2D(ctx, canvasW, canvasH, solidstate, pal);
      } else if (activeTab === 'nuclear') {
        renderNuclear2D(ctx, canvasW, canvasH, nuclear, pal);
      } else if (activeTab === 'plasma') {
        renderPlasma2D(ctx, canvasW, canvasH, plasma, pal);
      }
      if (ruler) {
        const dx = ruler.endX - ruler.x;
        const dy = ruler.endY - ruler.y;
        const d = Math.hypot(dx, dy);
        const inv = 1 / Math.max(0.35, v.scale);
        const angle = Math.atan2(dy, dx);
        const barH = 18 * inv;
        ctx.save();
        ctx.translate(ruler.x, ruler.y);
        ctx.rotate(angle);
        if (d > 4) {
          ctx.fillStyle = pal.light ? 'rgba(255, 251, 235, 0.84)' : 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = pal.light ? 'rgba(217, 119, 6, 0.85)' : 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 1.2 * inv;
          ctx.beginPath();
          ctx.roundRect(0, -barH * 0.5, d, barH, 4 * inv);
          ctx.fill();
          ctx.stroke();
          const divisions = Math.max(5, Math.min(40, Math.round(d / (10 * inv))));
          ctx.strokeStyle = pal.light ? 'rgba(146, 64, 14, 0.75)' : 'rgba(253, 224, 71, 0.72)';
          ctx.lineWidth = 0.95 * inv;
          for (let i = 1; i < divisions; i++) {
            const tx = (d * i) / divisions;
            const tickLen = (i % 5 === 0 ? 0.48 : 0.26) * barH;
            ctx.beginPath();
            ctx.moveTo(tx, -barH * 0.5);
            ctx.lineTo(tx, -barH * 0.5 + tickLen);
            ctx.stroke();
          }
        }
        for (const px of [0, d]) {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4 * inv;
          ctx.beginPath();
          ctx.arc(px, 0, 4 * inv, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        const unitScale = activeTab === 'optics' ? OPTICS_PIXELS_PER_METER : ['mechanics', 'waves', 'fields'].includes(activeTab) ? PIXELS_PER_METER : null;
        const readout = unitScale ? `${(d / unitScale).toFixed(2)} m` : `${d.toFixed(1)} px`;
        ctx.save();
        ctx.translate((ruler.x + ruler.endX) * 0.5, (ruler.y + ruler.endY) * 0.5 - 20 * inv);
        ctx.scale(inv, inv);
        drawPillBadge(ctx, readout, 0, 0, {
          dark: !pal.light,
          mono: true,
          size: 11.5,
          color: pal.light ? '#b45309' : '#fcd34d',
          selected: true,
        });
        ctx.restore();
      }
      if (smartGuides.length) {
        const inv = 1 / Math.max(0.35, v.scale);
        ctx.save();
        ctx.strokeStyle = pal.light ? 'rgba(15, 118, 110, 0.72)' : 'rgba(45, 212, 191, 0.78)';
        ctx.lineWidth = 1.2 * inv;
        ctx.setLineDash([5 * inv, 4 * inv]);
        for (const g of smartGuides) {
          ctx.beginPath();
          if (g.axis === 'x') { ctx.moveTo(g.pos, 0); ctx.lineTo(g.pos, canvasH); }
          else { ctx.moveTo(0, g.pos); ctx.lineTo(canvasW, g.pos); }
          ctx.stroke();
        }
        ctx.restore();
      }
      if (protractor) {
        const inv = 1 / Math.max(0.35, v.scale);
        const rad = (protractor.radius || 74) * inv;
        const ang = degToRad(protractor.angle || 0);
        ctx.save();
        ctx.translate(protractor.x, protractor.y);
        ctx.fillStyle = pal.light ? 'rgba(240, 253, 250, 0.78)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = pal.light ? 'rgba(13, 148, 136, 0.85)' : 'rgba(45, 212, 191, 0.88)';
        ctx.lineWidth = 1.4 * inv;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let deg = 0; deg < 360; deg += 10) {
          const a = degToRad(deg);
          const inner = deg % 30 === 0 ? rad * 0.76 : rad * 0.86;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          ctx.stroke();
        }
        ctx.strokeStyle = pal.light ? 'rgba(100, 116, 139, 0.65)' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1 * inv;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.5, 0); ctx.lineTo(rad * 0.5, 0);
        ctx.moveTo(0, -rad * 0.5); ctx.lineTo(0, rad * 0.5);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2 * inv;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 4 * inv, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        const normDeg = ((Math.round(-(protractor.angle || 0)) % 360) + 360) % 360;
        ctx.save();
        ctx.translate(protractor.x, protractor.y - rad - 18 * inv);
        ctx.scale(inv, inv);
        drawPillBadge(ctx, `θ = ${normDeg}°`, 0, 0, {
          dark: !pal.light,
          mono: true,
          size: 11.5,
          color: pal.light ? '#0f766e' : '#2dd4bf',
          selected: true,
        });
        ctx.restore();
      }
      ctx.restore();
    }
    if (now-lastInspectorTick>135) {
      lastInspectorTick=now;
      updateStagePrompt();
      updateLiveInspectorStats(pal);
      updateAnalysis();
      updateMissionsStatus();
      updatePedagogyHint();
      modalEl.querySelector('#sbClock').textContent=`${(clocks.get(activeTab)||0).toFixed(2)} s`;
    }
    } catch (err) {
      console.error('Sandbox frame error:', err);
    }
    rafId=requestAnimationFrame(frame);
  }

  function switchTab(tabId) {
    const alias = tabId === 'vectors' ? 'mechanics' : tabId;
    const valid = BENCH_TABS.some((t) => t.id === alias) ? alias : 'circuit';
    activeTab = valid;
    if (use3D()) webgl.setBench(valid);
    orbitDrag = null;
    lastInspectorTick = -Infinity;
    modalEl.dataset.bench = valid;
    modalEl.querySelector('#sbBenchHeading').textContent = BENCH_FULL_LABELS[valid] || BENCH_LABELS[valid] || valid;
    modalEl.querySelector('#sbBenchGuide').textContent = BENCH_GUIDES[valid];
    modalEl.querySelector('#sbBenchSelect').value = valid;
    setPanel(panelMode);
    paused=true;
    drag=null;
    dragStart=null;
    circuit.wireStart=null;
    panMode=false;
    rulerMode=false;
    ruler=null;
    protractorMode=false;
    protractor=null;
    smartGuides=[];
    canvas.style.cursor='';
    resetCamera();
    const listing=modalEl.querySelector('#sbPreset');
    const baseGroup=document.createElement('optgroup');
    baseGroup.label=`Temel düzenekler (${BASE_BENCH_EXPERIMENTS[valid].length})`;
    for (const [id,label] of BASE_BENCH_EXPERIMENTS[valid]) baseGroup.appendChild(new Option(label,id));
    const curItems=CURRICULUM_OPTIONS_BY_TAB[valid]||[];
    const nodes=[new Option('Hazır düzenek seç',''),baseGroup];
    if (curItems.length) {
      const curGroup=document.createElement('optgroup');
      curGroup.label=`Müfredat düzenekleri (${curItems.length})`;
      for (const [id,label] of curItems) curGroup.appendChild(new Option(label,id));
      nodes.push(curGroup);
    }
    listing.replaceChildren(...nodes);
    const branch = PHYSICS_BRANCHES.find((b) => b.tabs.includes(valid)) || PHYSICS_BRANCHES[0];
    branchLastTab.set(branch.id, valid);
    tabBtns.forEach((btn) => {
      const selected = btn.dataset.branch === branch.id;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    const subTabs = modalEl.querySelector('#sbSubTabs');
    modalEl.dataset.hasSubtabs = String(branch.tabs.length > 1);
    if (subTabs) {
      if (branch.tabs.length > 1) {
        subTabs.hidden = false;
        subTabs.replaceChildren(...branch.tabs.map((tid) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `sb-sub-tab${tid === valid ? ' is-active' : ''}`;
          btn.dataset.tab = tid;
          btn.setAttribute('aria-pressed', String(tid === valid));
          btn.textContent = BENCH_LABELS[tid] || tid;
          return btn;
        }));
      } else {
        subTabs.hidden = true;
        subTabs.replaceChildren();
      }
    }
    ensureTabInitialized(valid);
    focusCircuit();
    selectedPreset=presets.get(valid)||'';
    listing.value=currentExperiment()?selectedPreset:'';
    updateBenchHeading();
    renderBenchSafetySigns(modalEl.querySelector('#sbSafetySigns'), valid, { compact: true, tooltipPlacement: 'top' });
    renderPalette();
    renderInspector();
    updateStagePrompt();
    resizeCanvas();
    inspectorPanes.journal.querySelector('textarea').value=notes.get(activeTab)||'';
    updateNotebook();
    updateWorkbench();
  }

  function buildModal() {
    if (modalEl) return;

    modalEl = document.createElement('div');
    modalEl.id = MODAL_ID;
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby','sbHeading');
    modalEl.tabIndex=-1;
    modalEl.dataset.panel=panelMode;

    const tabsHtml = PHYSICS_BRANCHES.map(
      (b) => `<button type="button" class="sb-tab" data-branch="${b.id}" title="${b.full}">${b.label}</button>`
    ).join('');
    const benchSelectHtml = PHYSICS_BRANCHES.map(
      (b) => `<optgroup label="${b.full}">${b.tabs.map((tid) => `<option value="${tid}">${BENCH_LABELS[tid] || tid}</option>`).join('')}</optgroup>`
    ).join('');

    modalEl.innerHTML = `
      <div class="sb-shell">
        <header class="sb-header">
          <div class="sb-brand">
            <div class="sb-badge" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3"/>
              </svg>
            </div>
            <div class="sb-brand-copy">
              <h2 class="sb-title" id="sbHeading">Deneyap Atölyesi</h2>
              <div class="sb-renderer-switch" id="sbRendererBadge" role="group" aria-label="Görünüm modu">
                <button type="button" class="sb-renderer-btn" data-renderer-mode="2d" aria-pressed="false" title="2 boyutlu yüksek çözünürlüklü tezgâh">2B</button>
                <button type="button" class="sb-renderer-btn is-active" data-renderer-mode="3d" aria-pressed="true" title="3 boyutlu tezgâh">3B</button>
              </div>
              <button type="button" id="sbAppearanceBtn" class="sb-btn sb-appearance-btn" data-action="toggle-appearance" aria-pressed="false" title="Açık / koyu mod değiştir"></button>
            </div>
          </div>
          <div class="sb-bench-nav">
            <nav class="sb-tabs" aria-label="Fiziğin alt dalları">${tabsHtml}</nav>
            <select id="sbBenchSelect" aria-label="Deney tezgâhı">${benchSelectHtml}</select>
          </div>
          <div class="sb-header-actions">
            <button type="button" id="sbCatalogBtn" class="sb-btn sb-catalog-btn" aria-expanded="false" aria-controls="sbCatalogPanel" title="Tüm müfredat deney düzeneklerinde ara">Hazır Deneyler</button>
            <details class="sb-files">
              <summary>Dosya</summary>
              <div class="sb-filemenu">
                <button type="button" data-action="save">Tarayıcıya kaydet</button>
                <button type="button" data-action="load">Yerel kaydı aç</button>
                <button type="button" data-action="export">Düzenek indir (.json)</button>
                <button type="button" data-action="import">Düzenek aç (.json)</button>
                <button type="button" data-action="csv">Ölçümleri indir (.csv)</button>
                <button type="button" data-action="print-report">Deney raporu yazdır / PDF</button>
                <button type="button" data-action="image">Sahneyi indir (.png)</button>
                <button type="button" data-action="copy-image">Görüntüyü panoya kopyala</button>
                <button type="button" data-action="share-link">Paylaşım bağlantısı kopyala</button>
                <button type="button" data-action="share-task">Öğretmen göreviyle paylaş</button>
              </div>
            </details>
            <input type="file" id="sbImport" accept=".json,application/json" hidden>
            <button type="button" class="sb-btn sb-panel-toggle" data-action="toggle-panel" aria-controls="sbSidePanel sbStock" aria-expanded="true" title="Tezgâha odaklan (panelleri gizle)">Odak</button>
            <button type="button" class="sb-close" id="sbCloseBtn" aria-label="Kapat" title="Kapat (Esc)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <section id="sbCatalogPanel" class="sb-catalog-panel" aria-label="Müfredat deney düzenekleri" hidden>
            <div class="sb-cat-head">
              <div>
                <h3 class="sb-cat-title">Müfredat Düzenekleri</h3>
                <p class="sb-cat-sub" id="sbCatalogCount"></p>
              </div>
              <button type="button" class="sb-btn sb-cat-close" id="sbCatalogClose" aria-label="Kataloğu kapat">Kapat</button>
            </div>
            <div class="sb-cat-controls">
              <input type="search" id="sbCatalogSearch" class="sb-cat-search" placeholder="Kod, konu veya deney ara (ör. Ohm, FİZ.11.3.5, yay)…" autocomplete="off">
              <div class="sb-cat-filters">
                <div class="sb-cat-grades" role="group" aria-label="Sınıf filtresi">
                  <button type="button" class="sb-cat-chip is-active" data-cat-grade="all" aria-pressed="true">Tümü</button>
                  <button type="button" class="sb-cat-chip" data-cat-grade="9" aria-pressed="false">9. Sınıf</button>
                  <button type="button" class="sb-cat-chip" data-cat-grade="10" aria-pressed="false">10. Sınıf</button>
                  <button type="button" class="sb-cat-chip" data-cat-grade="11" aria-pressed="false">11. Sınıf</button>
                  <button type="button" class="sb-cat-chip" data-cat-grade="12" aria-pressed="false">12. Sınıf</button>
                </div>
                <button type="button" class="sb-cat-chip" id="sbCatalogBenchOnly" aria-pressed="false">Yalnızca bu tezgâh</button>
              </div>
            </div>
            <div class="sb-cat-list" id="sbCatalogList" role="list"></div>
          </section>
        </header>
        <div class="sb-body">
          <aside class="sb-stock" id="sbStock" aria-labelledby="sbStockHeading">
            <div class="sb-side-heading">
              <h3 id="sbStockHeading">Ekipman</h3>
              <button type="button" class="sb-btn sb-acc-toggle-all" data-action="toggle-all-groups" hidden>Daralt</button>
              <div class="sb-tray-controls" hidden>
                <button type="button" class="sb-btn" data-action="stock-prev" aria-label="Önceki ekipman" title="Önceki ekipman">‹</button>
                <button type="button" class="sb-btn" data-action="stock-next" aria-label="Sonraki ekipman" title="Sonraki ekipman">›</button>
              </div>
            </div>
            <div class="sb-palette" id="sbPalette"></div>
          </aside>
          <div class="sb-workspace">
            <div class="sb-stage-heading">
              <div class="sb-stage-title-wrap">
                <div class="sb-stage-title-row">
                  <h3 id="sbBenchHeading"></h3>
                  <div class="sb-sub-tabs" id="sbSubTabs" role="group" aria-label="Alt tezgâhlar" hidden></div>
                </div>
                <p id="sbBenchGuide"></p>
              </div>
              <div class="sb-stage-telemetry">
                <div class="sb-preset">
                  <select id="sbPreset" aria-label="Hazır düzenek"></select>
                  <button type="button" data-action="preset" class="sb-btn" aria-label="Seçili düzeneği sıfırla" title="Seçili düzeneği sıfırla">Sıfırla</button>
                </div>
                <output class="sb-stage-readout" id="sbStageReadout" aria-live="off"><span>Ölçüm</span><b>—</b></output>
                <button type="button" data-action="record" class="sb-btn sb-record" title="Anlık ölçümü tabloya kaydet" disabled>Kaydet</button>
              </div>
            </div>
            <div id="sbTeacherGoal" class="sb-teacher-goal" hidden></div>
            <div id="sbCircuitButtons" class="sb-circuit-bar" hidden></div>
            <div id="sbCircuitTools" class="sb-circuit-tools" hidden></div>
            <div class="sb-stage">
              <div class="sb-viewport">
                <canvas class="sb-canvas" id="sbCanvas" tabindex="0" aria-label="Deney tezgâhı. Seçilen nesneyi yön tuşlarıyla taşı."></canvas>
                <div id="sbSafetySigns" class="sb-safety-signs" aria-label="Laboratuvar Güvenlik İşaretleri"></div>
                <div class="sb-hint" id="sbHint" role="status" hidden></div>
                <p class="sb-renderer-note" hidden>3B grafik desteği bulunamadığı için 2B tezgâh etkin.</p>
              </div>
            </div>
          </div>
          <div class="sb-command-area sb-stage-hud">
            <div class="sb-hud-heading"><span>Deney Kontrolleri</span></div>
            <div class="sb-transport" role="group" aria-label="Deney kontrolleri">
              <div class="sb-command-primary">
                <button type="button" data-action="play" class="sb-btn is-primary"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg> <span>Başlat</span></button>
                <output id="sbClock" aria-live="off">0.00 s</output>
                <select id="sbSpeed" aria-label="Deney zaman hızı">
                  <option value="0.25">0,25×</option><option value="0.5">0,5×</option>
                  <option value="1" selected>1×</option><option value="2">2×</option>
                </select>
                <button type="button" data-action="step" class="sb-btn" title="1/60 saniye ilerle">+Δt</button>
                <button type="button" data-action="rewind" class="sb-btn">Başa al</button>
                <div class="sb-edit-tools" role="group" aria-label="Düzenleme">
                  <button type="button" data-action="undo" class="sb-btn" aria-label="Geri al" title="Geri al"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg></button>
                  <button type="button" data-action="redo" class="sb-btn" aria-label="Yinele" title="Yinele"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13"/></svg></button>
                </div>
              </div>
              <div class="sb-more">
                <button type="button" class="sb-more-toggle" aria-expanded="false" aria-controls="sbMoreMenu" aria-label="Görünüm ve deney kontrolleri" title="Görünüm ve deney kontrolleri"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button>
                <div class="sb-more-menu" id="sbMoreMenu">
                  <div class="sb-viewport-tools" role="group" aria-label="Sahne araçları">
                    <button type="button" class="sb-btn" data-action="pan" aria-pressed="false">Kaydır</button>
                    <button type="button" class="sb-btn" data-action="ruler" aria-pressed="false">Cetvel</button>
                    <button type="button" class="sb-btn" data-action="protractor" aria-pressed="false">Açıölçer</button>
                    <button type="button" class="sb-btn" data-action="zoom-out" aria-label="Uzaklaştır">−</button>
                    <button type="button" class="sb-btn" data-action="fit" id="sbZoom" aria-label="Tüm tezgâhı sığdır">100%</button>
                    <button type="button" class="sb-btn" data-action="zoom-in" aria-label="Yakınlaştır">+</button>
                  </div>
                  <div class="sb-3d-tools" role="group" aria-label="3B Kamera ve Etiketler">
                    <button type="button" class="sb-btn" data-action="cam-top" title="Üstten dik bakış">Üstten</button>
                    <button type="button" class="sb-btn" data-action="cam-iso" title="Standart 3B izometrik açı">3B Açı</button>
                    <button type="button" class="sb-btn" data-action="toggle-labels" aria-pressed="true" title="3B parça etiketlerini göster/gizle">Etiket</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <nav class="sb-mobile-nav" id="sbMobileNav" aria-label="Mobil panel seçimi">
            <button type="button" data-mobile-tab="stock" aria-pressed="false">Ekipman</button>
            <button type="button" data-mobile-tab="parameters" aria-pressed="true">Ayarlar</button>
            <button type="button" data-mobile-tab="measurements" aria-pressed="false">Ölçüm</button>
            <button type="button" data-mobile-tab="graph" aria-pressed="false">Grafik</button>
            <button type="button" data-mobile-tab="journal" aria-pressed="false">Günlük</button>
          </nav>
          <aside class="sb-side-panel" id="sbSidePanel" aria-label="Deney paneli">
            <div class="sb-side-heading sb-data-heading">
              <h3>Veriler</h3>
              <label class="sb-object-picker" hidden>
                <select id="sbObjectSelect" aria-label="Seçili nesne"></select>
              </label>
            </div>
            <div id="sbPedagogyHint" class="sb-pedagogy-hint" role="status" aria-live="polite" hidden></div>
            <div class="sb-inspector" id="sbInspector" aria-label="Değişkenler ve veriler">
              <nav class="sb-inspector-nav" aria-label="Ayar ve veri panelleri">
                <button type="button" data-inspector-view="parameters" aria-controls="sbParameters">Değişkenler</button>
                <button type="button" data-inspector-view="measurements" aria-controls="sbMeasurements">Ölçümler</button>
                <button type="button" data-inspector-view="graph" aria-controls="sbGraph">Grafik</button>
                <button type="button" data-inspector-view="journal" aria-controls="sbJournal">Günlük</button>
              </nav>
              <section id="sbParameters" class="sb-inspector-pane sb-param-grid" aria-label="Parametreler"></section>
              <section id="sbMeasurements" class="sb-inspector-pane" aria-label="Ölçümler" hidden></section>
              <section id="sbGraph" class="sb-inspector-pane" aria-label="Grafik" hidden></section>
              <section id="sbJournal" class="sb-inspector-pane sb-notebook" aria-label="Deney günlüğü" hidden></section>
            </div>
          </aside>
        </div>
        <output id="sbFeedback" role="status" hidden></output>
      </div>
    `;

    document.body.appendChild(modalEl);
    canvas2d = modalEl.querySelector('#sbCanvas');
    ctx = canvas2d.getContext('2d');
    if (renderMode === '3d' && !webglUnavailable && getThree()) {
      webgl = createSandbox3D(canvas2d.parentElement);
      if (!webgl) {
        webglUnavailable = true;
        renderMode = '2d';
      }
    }
    applyRendererCanvas();
    if (typeof ResizeObserver === 'function' && canvas2d.parentElement) {
      new ResizeObserver(() => { if (openState) resizeCanvas(); }).observe(canvas2d.parentElement);
    }
    modalEl.querySelector('#sbRendererBadge').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-renderer-mode]');
      if (!btn || btn.disabled) return;
      setRendererMode(btn.dataset.rendererMode);
    });
    paletteEl = modalEl.querySelector('#sbPalette');
    inspectorEl = modalEl.querySelector('#sbInspector');
    inspectorPanes=Object.fromEntries([
      ['parameters','sbParameters'],['measurements','sbMeasurements'],['graph','sbGraph'],['journal','sbJournal']
    ].map(([name,id])=>[name,document.getElementById(id)]));
    buildNotebook();
    setInspectorView('parameters');
    hintEl = modalEl.querySelector('#sbHint');
    tabBtns = Array.from(modalEl.querySelectorAll('.sb-tab'));

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const branch = PHYSICS_BRANCHES.find((b) => b.id === btn.dataset.branch);
        if (!branch) return;
        switchTab(branchLastTab.get(branch.id) || branch.tabs[0]);
      });
    });
    modalEl.querySelector('#sbSubTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn || btn.dataset.tab === activeTab) return;
      switchTab(btn.dataset.tab);
    });

    setPanel('settings');
    modalEl.dataset.mobileTab = mobileTab;
    syncAppearanceUI();
    if (use3D()) webgl.setLabelsVisible(labelsVisible);
    const applySelectedPreset = (chosen) => {
      if (!chosen) {
        updateWorkbench();
        return;
      }
      const before = snapshot();
      loadExperiment(activeTab, chosen);
      paused = true;
      resetCamera();
      focusCircuit();
      remember(before);
      renderPalette(); renderInspector(); updateStagePrompt(); updateWorkbench();
      resizeCanvas();
    };
    modalEl.querySelector('#sbPreset').addEventListener('change', (e) => applySelectedPreset(e.target.value));

    const catalogBtn = modalEl.querySelector('#sbCatalogBtn');
    const catalogPanel = modalEl.querySelector('#sbCatalogPanel');
    const catalogSearch = modalEl.querySelector('#sbCatalogSearch');
    const catalogList = modalEl.querySelector('#sbCatalogList');
    const catalogCount = modalEl.querySelector('#sbCatalogCount');
    const catalogBenchOnly = modalEl.querySelector('#sbCatalogBenchOnly');
    let catGrade = 'all';
    let catOnlyActiveBench = false;

    const renderCatalog = () => {
      const q = normalizeSearchTr(catalogSearch.value.trim());
      const matches = CURRICULUM_PRESETS.filter((item) => {
        if (catGrade !== 'all' && String(item.grade) !== catGrade) return false;
        if (catOnlyActiveBench && item.tab !== activeTab) return false;
        if (!q) return true;
        return normalizeSearchTr(`${item.code} ${item.title} ${item.guide} ${BENCH_LABELS[item.tab] || ''}`).includes(q);
      });
      catalogCount.textContent = `${matches.length} / ${CURRICULUM_PRESETS.length} düzenek`;
      const frag = document.createDocumentFragment();
      if (!matches.length) {
        const empty = document.createElement('p');
        empty.className = 'sb-cat-empty';
        empty.textContent = 'Arama ölçütüne uyan müfredat düzeneği bulunamadı.';
        frag.appendChild(empty);
      } else {
        for (const item of matches) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sb-cat-item';
          if (item.tab === activeTab && item.id === selectedPreset) btn.classList.add('is-active');
          btn.dataset.catPreset = item.id;
          btn.dataset.catTab = item.tab;
          const metaRow = document.createElement('span');
          metaRow.className = 'sb-cat-meta';
          const codeEl = document.createElement('span');
          codeEl.className = 'sb-cat-code';
          codeEl.textContent = item.code;
          const benchEl = document.createElement('span');
          benchEl.className = 'sb-cat-tag';
          benchEl.textContent = BENCH_LABELS[item.tab] || item.tab;
          const modeEl = document.createElement('span');
          modeEl.className = `sb-cat-tag ${item.mode === 'native' ? 'is-native' : 'is-model'}`;
          modeEl.textContent = item.mode === 'native' ? 'Doğrudan' : 'Model';
          metaRow.append(codeEl, benchEl, modeEl);
          const titleEl = document.createElement('strong');
          titleEl.className = 'sb-cat-name';
          titleEl.textContent = item.title;
          const guideEl = document.createElement('span');
          guideEl.className = 'sb-cat-guide';
          guideEl.textContent = item.guide;
          btn.append(metaRow, titleEl, guideEl);
          frag.appendChild(btn);
        }
      }
      catalogList.replaceChildren(frag);
    };

    const setCatalogOpen = (open, restoreFocus = false) => {
      catalogPanel.hidden = !open;
      catalogBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        renderCatalog();
        catalogSearch.focus();
      } else if (restoreFocus) {
        catalogBtn.focus();
      }
    };

    catalogBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setCatalogOpen(catalogPanel.hidden);
    });
    modalEl.querySelector('#sbCatalogClose').addEventListener('click', () => setCatalogOpen(false, true));
    catalogSearch.addEventListener('input', renderCatalog);
    catalogBenchOnly.addEventListener('click', () => {
      catOnlyActiveBench = !catOnlyActiveBench;
      catalogBenchOnly.classList.toggle('is-active', catOnlyActiveBench);
      catalogBenchOnly.setAttribute('aria-pressed', String(catOnlyActiveBench));
      renderCatalog();
    });
    modalEl.querySelectorAll('[data-cat-grade]').forEach((chip) => {
      chip.addEventListener('click', () => {
        catGrade = chip.dataset.catGrade;
        modalEl.querySelectorAll('[data-cat-grade]').forEach((c) => {
          const active = c.dataset.catGrade === catGrade;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        renderCatalog();
      });
    });
    catalogList.addEventListener('click', (e) => {
      const card = e.target.closest('[data-cat-preset]');
      if (!card) return;
      const targetTab = card.dataset.catTab;
      const targetPreset = card.dataset.catPreset;
      setCatalogOpen(false);
      if (targetTab !== activeTab) switchTab(targetTab);
      applySelectedPreset(targetPreset);
    });
    modalEl.querySelector('#sbBenchSelect').addEventListener('change',e=>switchTab(e.target.value));
    modalEl.querySelector('#sbObjectSelect').addEventListener('change', event => {
      const id = event.target.value ? Number(event.target.value) : null;
      if (activeTab === 'circuit') {
        circuit.selectedCompId = id;
        circuit.selectedWireId = null;
      } else states[activeTab].selectedId = id;
      setInspectorView('parameters');
      renderInspector();
    });
    modalEl.querySelector('#sbSpeed').addEventListener('change',e=>{speed=Number(e.target.value);});
    modalEl.addEventListener('click',e=>{
      const more=modalEl.querySelector('.sb-more-toggle');
      const menuOpen=more.getAttribute('aria-expanded')==='true' && more.offsetWidth>0;
      if (e.target.closest('.sb-more-toggle')) {
        setMore(!menuOpen);
        return;
      }
      if (menuOpen && !e.target.closest('.sb-more')) setMore(false);
      const files = modalEl.querySelector('.sb-files');
      if (files?.open && !e.target.closest('.sb-files')) files.open = false;
      if (!catalogPanel.hidden && !e.target.closest('#sbCatalogPanel') && !e.target.closest('#sbCatalogBtn')) setCatalogOpen(false);
      const view=e.target.closest('[data-inspector-view]');
      if(view){setInspectorView(view.dataset.inspectorView);return;}
      const mob=e.target.closest('#sbMobileNav [data-mobile-tab]');
      if(mob){
        mobileTab = mob.dataset.mobileTab;
        modalEl.dataset.mobileTab = mobileTab;
        modalEl.querySelectorAll('#sbMobileNav [data-mobile-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mobileTab === mobileTab)));
        if (mobileTab !== 'stock') setInspectorView(mobileTab);
        return;
      }
      if(e.target.closest('[data-open-measurements]')){
        dataView='measurements';setPanel('analysis');setInspectorView(dataView);return;
      }
      const button=e.target.closest('[data-action]');
      if(!button)return;
      if (button.dataset.action === 'preset') {
        const chosen = modalEl.querySelector('#sbPreset').value;
        if (!chosen) return;
        applySelectedPreset(chosen);
      } else {
        action(button.dataset.action);
        if (button.classList.contains('sb-panel-close')) modalEl.querySelector('.sb-panel-toggle').focus();
      }
      if (menuOpen && ['fit','focus-circuit','pan','ruler','record'].includes(button.dataset.action)) {
        setMore(false,true);
      }
      if(button.closest('.sb-files'))button.closest('.sb-files').open=false;
    });
    modalEl.querySelector('#sbImport').addEventListener('change',async e=>{
      const file=e.target.files[0];
      e.target.value='';
      if(!file)return;
      try {
        if(file.size>250000)throw new Error('Düzenek dosyası 250 KB sınırını aşıyor.');
        applyFile(JSON.parse(await file.text()));
      } catch(error) {toast(error instanceof SyntaxError?'Geçerli bir JSON düzenek dosyası seç.':error.message);}
    });
    modalEl.querySelector('#sbCloseBtn').addEventListener('click', close);
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) close();
    });

    bindCanvasEvents(canvas);
    new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
    new ResizeObserver(updateTrayControls).observe(paletteEl);
    paletteEl.addEventListener('scroll', updateTrayControls, true);
    window.addEventListener('keydown',e=>{
      if(!openState)return;
      if (e.key==='Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const more=modalEl.querySelector('.sb-more-toggle');
        const files=modalEl.querySelector('.sb-files');
        if (!catalogPanel.hidden) {
          setCatalogOpen(false, true);
        } else if (more.offsetWidth>0 && more.getAttribute('aria-expanded')==='true') {
          setMore(false,true);
        } else if (files.open) {
          files.open=false;
          files.querySelector('summary').focus();
        } else if (activeTab==='circuit' && (circuit.wireMode || circuit.cutMode || circuit.wireStart)) {
          circuit.wireMode=false;
          circuit.cutMode=false;
          circuit.wireStart=null;
          circuit.hoverWireId=null;
          modalEl.querySelector('[data-circuit-tool=connect]:enabled')?.focus();
          updateStagePrompt();
        } else close();
        return;
      }
      if(e.key==='Tab') {
        const focusable=[...modalEl.querySelectorAll('button:not(:disabled),select:not(:disabled),textarea,input:not([hidden]),summary,canvas[tabindex]')]
          .filter(el=>el.offsetWidth && el.offsetHeight);
        const first=focusable[0],last=focusable.at(-1);
        if(!modalEl.contains(document.activeElement)||(e.shiftKey?document.activeElement===first:document.activeElement===last)) {
          e.preventDefault();
          (e.shiftKey?last:first)?.focus();
        }
        return;
      }
      if(!modalEl.contains(document.activeElement))return;
      if (e.target === canvas && moveFromKeyboard(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea,select')) {
        e.preventDefault();e.stopImmediatePropagation();action(e.shiftKey?'redo':'undo');
      } else if (e.target.matches('input,textarea,select,button,summary')) e.stopPropagation();
      else if(e.key==='Delete') {
        e.preventDefault();e.stopImmediatePropagation();
        const before=snapshot();removeSelection();remember(before);
      } else if(e.code==='Space') {
        e.preventDefault();e.stopImmediatePropagation();action('play');
      }
    },true);
  }

  function clearInteractionState() {
    drag = null;
    orbitDrag = null;
    dragStart = null;
    circuit.wireStart = null;
    circuit.hoverPin = null;
    circuit.hoverWireId = null;
  }

  function bindCanvasEvents(el) {
    if (!el || boundCanvases.has(el)) return;
    boundCanvases.add(el);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('contextmenu', e => { if (use3D()) e.preventDefault(); });
    el.addEventListener('pointercancel', () => {
      clearInteractionState();
      renderCircuitTools();
    });
    el.addEventListener('pointerleave', () => {
      circuit.hoverPin = null;
      circuit.hoverWireId = null;
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      action(e.deltaY < 0 ? 'zoom-in' : 'zoom-out');
    }, { passive: false });
  }

  function syncRendererUI() {
    if (!modalEl) return;
    const activeMode = use3D() ? '3d' : '2d';
    modalEl.dataset.renderer = activeMode;
    modalEl.querySelectorAll('#sbRendererBadge [data-renderer-mode]').forEach((btn) => {
      const mode = btn.dataset.rendererMode;
      const selected = mode === activeMode;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-pressed', String(selected));
      btn.disabled = rendererBusy || (mode === '3d' && webglUnavailable);
      if (mode === '3d') {
        btn.title = webglUnavailable
          ? 'Bu tarayıcıda 3B grafik desteği kullanılamıyor'
          : '3 boyutlu tezgâh';
      }
    });
    const note = modalEl.querySelector('.sb-renderer-note');
    if (note) note.hidden = !webglUnavailable;
  }

  function applyRendererCanvas() {
    if (!canvas2d) return;
    const is3D = use3D();
    const cursor = canvas?.style.cursor || '';
    if (webgl) {
      webgl.canvas.hidden = !is3D;
      if (is3D) webgl.canvas.id = 'sbCanvas';
      else webgl.canvas.removeAttribute('id');
      webgl.canvas.style.cursor = is3D ? cursor : '';
    }
    canvas2d.hidden = is3D;
    if (!is3D) canvas2d.id = 'sbCanvas';
    else canvas2d.removeAttribute('id');
    canvas2d.style.cursor = !is3D ? cursor : '';
    canvas = is3D ? webgl.canvas : canvas2d;
    bindCanvasEvents(canvas);
    syncRendererUI();
  }

  async function setRendererMode(targetMode) {
    const next = targetMode === '2d' ? '2d' : '3d';
    if (rendererBusy) return;
    if (next === (use3D() ? '3d' : '2d')) {
      saveRendererMode(next);
      return;
    }
    if (next === '3d') {
      if (webglUnavailable) { syncRendererUI(); return; }
      if (!webgl) {
        rendererBusy = true;
        syncRendererUI();
        try {
          if (!getThree()) await ensureThree();
          if (!modalEl || !canvas2d) return;
          webgl = createSandbox3D(canvas2d.parentElement);
          if (!webgl) webglUnavailable = true;
        } catch {
          webglUnavailable = true;
        } finally {
          rendererBusy = false;
        }
        if (webglUnavailable) {
          renderMode = '2d';
          applyRendererCanvas();
          toast('3B grafik desteği bulunamadı; 2B tezgâh kullanılıyor.');
          return;
        }
      }
    }
    renderMode = next;
    saveRendererMode(next);
    clearInteractionState();
    renderCircuitTools();
    applyRendererCanvas();
    if (use3D()) {
      webgl.setBench(activeTab);
      webgl.setLabelsVisible(labelsVisible);
    }
    resizeCanvas();
    if (activeTab === 'circuit' && circuit.components.length) focusCircuit();
    else resetCamera();
    lastTime = 0;
    updateWorkbench();
  }

  let openSeq = 0;

  function finishOpen(initialTab, initialPreset = null) {
    modalEl.classList.add('is-open');
    setPanel('settings');
    modalEl.dataset.mobileTab = mobileTab;
    syncAppearanceUI();
    if (use3D()) webgl.setLabelsVisible(labelsVisible);
    setMore(false);
    modalEl.focus();
    requestAnimationFrame(() => {
      if (!openState) return;
      resizeCanvas();
      let loadedFromHash = false;
      const hash = typeof location !== 'undefined' ? location.hash : '';
      if (hash.startsWith('#sb=')) {
        try {
          const b64 = hash.slice(4).replace(/-/g, '+').replace(/_/g, '/');
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
          const json = new TextDecoder().decode(bytes);
          applyFile(JSON.parse(json));
          loadedFromHash = true;
          toast('Paylaşılan düzenek açıldı.');
        } catch {
          loadedFromHash = false;
        }
      }
      if (!loadedFromHash) {
        switchTab(initialTab);
        if (initialPreset && BENCH_EXPERIMENTS[activeTab]?.some(([k]) => k === initialPreset)) {
          loadExperiment(activeTab, initialPreset);
          paused = true;
          resetCamera();
          focusCircuit();
          renderPalette();
          renderInspector();
          updateStagePrompt();
          updateWorkbench();
          resizeCanvas();
        }
      }
      lastTime = 0;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    });
  }

  function open(initialTab = 'circuit', initialPreset = null, initialRenderer = null) {
    if (initialRenderer === '2d') {
      if (modalEl) setRendererMode('2d');
      else renderMode = '2d';
    }
    const seq = ++openSeq;
    if (!openState) focusBefore = document.activeElement;
    openState = true;
    if (modalEl || renderMode === '2d' || webglUnavailable || getThree()) {
      buildModal();
      finishOpen(initialTab, initialPreset);
      return Promise.resolve();
    }
    return ensureThree().then(() => {
      if (seq !== openSeq || !openState) return;
      buildModal();
      finishOpen(initialTab, initialPreset);
    }, () => {
      if (seq !== openSeq || !openState) return;
      webglUnavailable = true;
      renderMode = '2d';
      buildModal();
      finishOpen(initialTab, initialPreset);
    });
  }

  function openForSim(simCode) {
    const meta = getCurriculumPreset(simCode);
    if (meta) return open(meta.tab, meta.id);
    return open('circuit');
  }

  function close() {
    openSeq += 1;
    openState = false;
    if (!modalEl) {
      focusBefore?.focus();
      return;
    }
    modalEl.classList.remove('is-open');
    drag=null;dragStart=null;
    focusBefore?.focus();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function isOpen() {
    return openState;
  }

  return { open, openForSim, close, isOpen, preload: () => preloadThree() };
}

export { solveCircuitMNA, componentResistance, sampleFieldsAt, traceOpticsRay, prepareWaveBarriers, evalWaveField, stepMechanics };
