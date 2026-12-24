/**
 * TYMM FİZİK ŞEHRİ — Interactive 3D Walkable Museum of Science History (50 Scientists)
 * Features:
 * - 25 Turkish-Islamic + 25 World Scientists with full-bleed 4:5 framed portraits & engraved wall plaques
 * - Starry Planetarium Rotunda Dome + physically oscillating giant brass Foucault Pendulum
 * - Custom animated 3D miniature scientific artifacts in glass vitrines + velvet museum stanchions + volumetric lights
 * - Chronological century timeline inlaid along the grand marble hall
 * - Natural Turkish Neural Audio Guide (Emel & Ahmet Edge Neural MP3s + Web Speech fallback)
 * - Automatic Guided Docent Tour mode
 * - Interactive clickable Floorplan Mini-Map (live position, FOV cone, visited stamps)
 * - Museum Passport & 12-Riddle Treasure-Hunt Quest system (persisted via versioned storage)
 * - Historical "Chain of Inspiration" links between scientists + Discipline Spotlight Filter
 */
import {
  SCIENCE_MUSEUM_SCIENTISTS,
  MUSEUM_DISCIPLINE_FILTERS,
  MUSEUM_INFLUENCE_LINKS,
  MUSEUM_TREASURE_QUESTS,
  TUA_LINKED_SCIENTISTS,
  getScientistCategory
} from './special_campuses.js';
import { detectDevicePerfProfile, setShared3DQualityMode } from './smartboard_and_touch.js';
import {
  getScientistPortraitUrl,
  ensureScientistPortraitsForCanvas
} from './portraits_loader.js';
import { createVersionedStorage } from './city_store.js';
import { createCanvasTexturePool, mergeStaticSubtree } from './perf_optimizer.js';
import { clearCityGLBCache, createCityPostComposer, loadCityGLB, normalizeGLBToBox } from './postfx_and_glb.js';
import { createInteriorGameEnhancer, readInteriorGamepad } from './interior_game_enhancer.js';
import { ensureThree, getThree } from '../three_loader.js';
import { pickBestTurkishVoice, toSpokenTurkish } from '../turkish_narrator.js';

const PASSPORT_STORAGE_KEY = 'fizik_studyo_museum_passport_v1';
const QUALITY_STORAGE_KEY = 'fizik_studyo_museum_quality_v1';
const AMBIENT_STORAGE_KEY = 'fizik_studyo_museum_ambient_v1';
const ARMILLARY_ASTRONOMER_IDS = ['el-biruni', 'ulug-bey', 'ali-kuscu', 'takiyuddin', 'kepler'];
const ARMILLARY_RINGS = Object.freeze({
  meridian: {
    label: 'Meridyen',
    desc: 'Kuzey ve güney gök kutuplarından geçer; gözlemcinin enlemini ve gök cisminin en yüksek geçiş açısını belirler.'
  },
  equator: {
    label: 'Ekvator',
    desc: 'Dünya ekvatorunun gök küresindeki izdüşümüdür; yıldızların dik açıklık (deklinasyon) açıları bu düzlemden ölçülür.'
  },
  ecliptic: {
    label: 'Ekliptik',
    desc: 'Güneş’in yıl boyunca gökyüzünde izlediği görünür yörüngedir; gök ekvatoruyla eksen eğikliği (ε) kadar açı yapar.'
  },
  colure: {
    label: 'Ekinoks',
    desc: 'İlkbahar ve sonbahar ılım noktaları ile gök kutuplarını birleştirerek mevsim geçişlerinin referans çemberini çizer.'
  }
});
const MUSEUM_QUALITY_ORDER = ['high', 'balanced', 'board'];
const MUSEUM_QUALITY_PRESETS = Object.freeze({
  high: { label: 'Yüksek', maxDpr: 2, bloom: true, shadows: true, spots: 3, dust: true, desc: 'Tam çözünürlük, bloom ve gölgeler' },
  balanced: { label: 'Dengeli', maxDpr: 1.35, bloom: false, shadows: true, spots: 2, dust: true, desc: 'Bloom kapalı, net ve akıcı görüntü' },
  board: { label: 'Tahta', maxDpr: 1, bloom: false, shadows: false, spots: 0, dust: false, desc: 'Akıllı tahta ve hafif cihazlar için yüksek hız' }
});

// License-free (CC0 1.0 Poly Haven) PBR GLB upgrades for matching museum scientist vitrines
// Signature custom animated physics miniatures (optics prism, blackhole, tesla, dna, wave) are preserved!
const MUSEUM_CC0_GLB_MAP = Object.freeze({
  'cabir-bin-hayyan': { file: 'chemistry_set.glb', size: 0.36, rotY: 0.3 },
  'marie-curie':      { file: 'chemistry_set.glb', size: 0.36, rotY: -0.25 },
  'boyle':            { file: 'chemistry_set.glb', size: 0.35, rotY: 0.45 },
  'rutherford':       { file: 'industrial_microscope.glb', size: 0.38, rotY: -0.35 },
  'lise-meitner':     { file: 'industrial_microscope.glb', size: 0.38, rotY: 0.35 },
  'niels-bohr':       { file: 'industrial_microscope.glb', size: 0.37, rotY: -0.2 },
  'ibn-rusd':         { file: 'vintage_microscope.glb', size: 0.38, rotY: -0.3 },
  'rontgen':          { file: 'vintage_microscope.glb', size: 0.38, rotY: 0.2 },
  'ibnul-heysem':     { file: 'magnifying_glass.glb', size: 0.35, rotY: 0.4 },
  'el-kindi':         { file: 'magnifying_glass.glb', size: 0.35, rotY: -0.35 },
  'max-planck':       { file: 'vintage_camera.glb', size: 0.35, rotY: -0.32 },
  'galileo':          { file: 'binoculars.glb', size: 0.35, rotY: 0.35 },
  'kepler':           { file: 'binoculars.glb', size: 0.35, rotY: -0.3 },
  'ulug-bey':         { file: 'binoculars.glb', size: 0.35, rotY: 0.25 },
  'ali-kuscu':        { file: 'binoculars.glb', size: 0.35, rotY: -0.25 },
  'el-fergani':       { file: 'binoculars.glb', size: 0.35, rotY: 0.15 },
  'el-battani':       { file: 'binoculars.glb', size: 0.35, rotY: -0.15 },
  'piri-reis':        { file: 'brass_compass.glb', size: 0.33, rotY: 0.25 },
  'faraday':          { file: 'brass_compass.glb', size: 0.33, rotY: -0.35 },
  'ampere':           { file: 'brass_compass.glb', size: 0.33, rotY: 0.45 },
  'coulomb':          { file: 'brass_compass.glb', size: 0.33, rotY: -0.2 },
  'einstein':         { file: 'pocket_watch.glb', size: 0.32, rotY: 0.3 },
  'huygens':          { file: 'pocket_watch.glb', size: 0.32, rotY: -0.3 },
  'takiyuddin':       { file: 'pocket_watch.glb', size: 0.32, rotY: 0.2 },
  'ibn-sina':         { file: 'pocket_watch.glb', size: 0.32, rotY: -0.2 },
  'joule':            { file: 'bunsen_burner.glb', size: 0.36, rotY: 0.25 },
  'kelvin':           { file: 'bunsen_burner.glb', size: 0.36, rotY: -0.25 },
  'pascal':           { file: 'bunsen_burner.glb', size: 0.35, rotY: 0.35 },
  'ohm':              { file: 'lightbulb.glb', size: 0.34, rotY: 0.0 },
  'maxwell':          { file: 'spacecraft_instrument.glb', size: 0.35, rotY: 0.35 },
  'richard-feynman':  { file: 'spacecraft_instrument.glb', size: 0.35, rotY: -0.25 },
  'feza-gursey':      { file: 'spacecraft_instrument.glb', size: 0.35, rotY: 0.15 }
});

const _museumCC0Queue = [];
let _museumCC0Active = 0;
const MUSEUM_CC0_CONCURRENCY = 2;

function _pumpMuseumCC0Queue() {
  while (_museumCC0Active < MUSEUM_CC0_CONCURRENCY && _museumCC0Queue.length > 0) {
    const job = _museumCC0Queue.shift();
    if (!job || !job.isStillValid() || !job.artifactGroup?.parent) continue;
    _museumCC0Active += 1;
    void loadCityGLB(job.THREE, job.url, { cache: job.useCache }).then((rawModel) => {
      if (!job.isStillValid() || !job.artifactGroup?.parent) return;
      const fitted = normalizeGLBToBox(job.THREE, rawModel, {
        targetSize: job.spec.size,
        fitBy: 'max',
        anchor: 'bottom',
        rotY: job.spec.rotY || 0
      });
      fitted.position.y = 0.036;
      fitted.userData.isCC0Exhibit = true;
      for (let i = 2; i < job.artifactGroup.children.length; i++) {
        job.artifactGroup.children[i].visible = false;
      }
      job.artifactGroup.add(fitted);
      job.artifactGroup.userData.updateExhibit = (dt) => {
        fitted.rotation.y += dt * 0.32;
      };
    }).catch(() => {}).finally(() => {
      _museumCC0Active = Math.max(0, _museumCC0Active - 1);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(_pumpMuseumCC0Queue);
      else _pumpMuseumCC0Queue();
    });
  }
}

function upgradeMuseumArtifactWithGLB(THREE, artifactGroup, sc, isStillValid, useCache = true) {
  const spec = MUSEUM_CC0_GLB_MAP[sc?.id];
  if (!spec || typeof window === 'undefined' || window.location?.protocol === 'file:') return;
  const url = new URL(`assets/models/cc0/${spec.file}`, document.baseURI).href;
  _museumCC0Queue.push({ THREE, artifactGroup, spec, url, isStillValid, useCache });
  _pumpMuseumCC0Queue();
}
const SCIENTIST_BY_ID = new Map(SCIENCE_MUSEUM_SCIENTISTS.map((s) => [s.id, s]));
const SCIENTIST_INDEX_BY_ID = new Map(SCIENCE_MUSEUM_SCIENTISTS.map((s, idx) => [s.id, idx]));
const FIRST_WORLD_SCIENTIST_IDX = SCIENCE_MUSEUM_SCIENTISTS.findIndex((s) => s.origin === 'world');

function parseEraBounds(era) {
  const text = String(era || '').trim();
  const parts = text.split(/[–-]/u).map((p) => p.trim());
  const firstBc = /^MÖ\s+(\d+)/i.exec(parts[0] || '');
  const startNum = firstBc ? -Number(firstBc[1]) : Number((/(\d+)/.exec(parts[0] || '') || [])[1] || 0);
  const startLabel = firstBc ? `MÖ ${firstBc[1]}` : String(startNum || parts[0] || '');
  const endRaw = parts[1] || parts[0] || '';
  if (/günümüz/i.test(endRaw)) return { startNum, startLabel, endNum: 9999, endLabel: 'Günümüz' };
  const endBc = /^MÖ\s+(\d+)/i.exec(endRaw);
  const endDigits = Number((/(\d+)/.exec(endRaw) || [])[1] || Math.abs(startNum));
  const isEndBc = Boolean(endBc) || (Boolean(firstBc) && endDigits < Number(firstBc[1]));
  return {
    startNum,
    startLabel,
    endNum: isEndBc ? -endDigits : endDigits,
    endLabel: isEndBc ? `MÖ ${endDigits}` : String(endDigits)
  };
}

function formatWingEraRange(items) {
  if (!items || !items.length) return '';
  const parsed = items.map((sc) => parseEraBounds(sc.era));
  let minItem = parsed[0];
  let maxItem = parsed[0];
  for (const p of parsed) {
    if (p.startNum < minItem.startNum) minItem = p;
    if (p.endNum > maxItem.endNum) maxItem = p;
  }
  return `${minItem.startLabel} – ${maxItem.endLabel}`;
}

// 6 Bespoke Museum Discipline Vector Icons (Synced 1:1 with Figma Page 4, 2-step stroke scale 1.5 / 1.8)
const MUSEUM_DISC_ICONS = {
  all: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10L12 4.5L20 10H4Z" fill="currentColor" fill-opacity="0.20" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 10V18M10.2 10V18M13.8 10V18M17.5 10V18M3.5 18H20.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  optics: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4.5L19.5 18.5H4.5L12 4.5Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M2 13L8.5 11.5M15.8 11.5L22 9M16.5 13.5L22 14.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  astronomy: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2.5V4.5M12 19.5V21.5M2.5 12H4.5M19.5 12H21.5M7 17L17 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  mechanics: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5H19M12 4.5V15.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.5" r="3.2" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 16.5C8.8 19.2 15.2 19.2 16.5 16.5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.5 2" stroke-linecap="round"/></svg>',
  electricity: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13 3L6.5 13H12L11 21L17.5 11H12L13 3Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  modern: '<svg class="m3d-disc-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity="0.10" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 2.2"/><ellipse cx="12" cy="7.4" rx="2.7" ry="4.1" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5"/><ellipse cx="12" cy="16.6" rx="2.7" ry="4.1" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5"/><ellipse cx="7.4" cy="12" rx="4.1" ry="2.7" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5"/><ellipse cx="16.6" cy="12" rx="4.1" ry="2.7" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>'
};

const MUSEUM_DISC_COLORS = {
  all: '#E8C987',
  optics: '#38BDF8',
  astronomy: '#F59E0B',
  mechanics: '#34D399',
  electricity: '#FB923C',
  modern: '#C084FC'
};

const MUSEUM_UI_ICONS = {
  compass: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>',
  volume: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>',
  pause: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  play: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="7 5 19 12 7 19 7 5"/></svg>',
  target: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  bulb: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2Z"/></svg>',
  search: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  sliders: '<svg class="m3d-ui-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2"/></svg>',
  arcOn: '<svg class="m3d-ui-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18a8 8 0 0 1 16 0"/><path d="M8 18a4 4 0 0 1 8 0"/><circle cx="12" cy="18" r="1.5" fill="currentColor"/></svg>',
  arcOff: '<svg class="m3d-ui-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18a8 8 0 0 1 16 0" stroke-dasharray="3 3"/><line x1="4" y1="4" x2="20" y2="20"/></svg>'
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveMuseumAudioUrl(voiceKey, scientistId) {
  const folder = voiceKey === 'ahmet' ? 'ahmet' : 'emel';
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || 'http://localhost/';
    return new URL(`assets/audio/museum/${folder}/${scientistId}.mp3`, base).href;
  } catch (_) {
    return `assets/audio/museum/${folder}/${scientistId}.mp3`;
  }
}

/**
 * Generates a full-bleed 512x640 fine-art museum portrait CanvasTexture
 * that fills 100% of the inner 3D frame edge-to-edge.
 */
function buildScientistPortraitTexture(THREE, sc) {
  const W = 512;
  const H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const [bgCol, accent1] = sc.palette || ['#0f172a', '#d97706'];

  const bg = ctx.createRadialGradient(W * 0.5, H * 0.4, 24, W * 0.5, H * 0.5, W * 0.85);
  bg.addColorStop(0, accent1 + '33');
  bg.addColorStop(0.55, bgCol);
  bg.addColorStop(1, '#070a12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const initials = sc.name.split(' (')[0].split(/\s+/u).map((part) => part[0]).join('');
  ctx.fillStyle = '#f9eac3';
  ctx.font = 'bold 128px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, W / 2, H / 2, W * 0.7);

  if (typeof Image !== 'undefined') {
    ensureScientistPortraitsForCanvas()
      .then(() => {
        const portraitSrc = getScientistPortraitUrl(sc.id);
        if (!portraitSrc) return;
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, W, H);
          const iw = img.naturalWidth || 1;
          const ih = img.naturalHeight || 1;
          const scale = Math.max(W / iw, H / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          const dx = (W - dw) * 0.5;
          const dy = (H - dh) * 0.14;
          ctx.drawImage(img, dx, dy, dw, dh);

          const vig = ctx.createRadialGradient(W * 0.5, H * 0.44, W * 0.44, W * 0.5, H * 0.5, W * 0.86);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, 'rgba(5,8,15,0.26)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, W, H);

          tex.needsUpdate = true;
        };
        img.onerror = () => {};
        img.src = portraitSrc;
      })
      .catch(() => {});
  }

  return tex;
}

/**
 * Deterministic PRNG (Mulberry32) for repeatable procedural stone, plaster, and starfield textures.
 */
function createSeededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveMuseumAssetUrl(relPath) {
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || 'http://localhost/';
    return new URL(relPath, base).href;
  } catch (_) {
    return relPath;
  }
}

function configureTexture(THREE, tex, { srgb = false, repeatX = 1, repeatY = 1, maxAniso = 4, clamp = false } = {}) {
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso || 4));
  tex.needsUpdate = true;
  return tex;
}

function cloneTextureRepeat(tex, repeatX, repeatY) {
  const c = tex.clone();
  c.repeat.set(repeatX, repeatY);
  c.needsUpdate = true;
  return c;
}

function loadOptionalAssetTexture(THREE, relPath, { srgb = true, repeatX = 1, repeatY = 1, maxAniso = 4, registry = null, isDisposed = null, onLoaded } = {}) {
  if (!THREE?.TextureLoader || typeof document === 'undefined') return;
  try {
    const loader = new THREE.TextureLoader();
    loader.load(
      resolveMuseumAssetUrl(relPath),
      (tex) => {
        if (isDisposed && isDisposed()) {
          tex.dispose?.();
          return;
        }
        configureTexture(THREE, tex, { srgb, repeatX, repeatY, maxAniso });
        if (registry) registry.push(tex);
        if (typeof onLoaded === 'function') onLoaded(tex);
      },
      undefined,
      () => {}
    );
  } catch (_) {}
}

function stampMicroGrain(ctx, w, h, alpha = 0.04, seed = 101) {
  const gs = 64;
  const g = document.createElement('canvas');
  g.width = gs;
  g.height = gs;
  const gctx = g.getContext('2d');
  const img = gctx.createImageData(gs, gs);
  const rng = createSeededRng(seed);
  const aByte = Math.max(1, Math.min(255, Math.round(alpha * 255)));
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rng() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = aByte;
  }
  gctx.putImageData(img, 0, 0);
  const pat = ctx.createPattern(g, 'repeat');
  if (pat) {
    ctx.save();
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Generates an editorial brushed-obsidian & brass gallery nameplate mounted beneath each frame.
 */
function buildMuseumPlaqueTexture(THREE, sc, maxAniso = 8) {
  const W = 640;
  const H = 148;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const isTI = sc.origin === 'turk-islam';
  const accent = isTI ? '#e5bf6a' : '#9cc8e8';
  const accentSoft = isTI ? 'rgba(229, 191, 106, 0.28)' : 'rgba(156, 200, 232, 0.28)';

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#19181d');
  g.addColorStop(0.5, '#111116');
  g.addColorStop(1, '#0b0b0f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  stampMicroGrain(ctx, W, H, 0.035, 307);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(7, 7, W - 14, H - 14);
  ctx.strokeStyle = accentSoft;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Subtle corner brass pins
  for (const [rx, ry] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]]) {
    const rg = ctx.createRadialGradient(rx - 1, ry - 1, 0.5, rx, ry, 4);
    rg.addColorStop(0, '#fff3cf');
    rg.addColorStop(1, accent);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f5f2ea';
  ctx.font = '700 35px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(sc.name, W * 0.5, 68, W - 76);

  ctx.strokeStyle = accentSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.24, 82);
  ctx.lineTo(W * 0.76, 82);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${sc.era}  ·  ${sc.field}`.toUpperCase(), W * 0.5, 112, W - 76);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/**
 * Generates paired PBR textures (albedo, roughness, bump) for honed Crema Marfil / Calacatta marble slabs
 * with veins clipped per tile and subtle Emperador dark cabochon corner inlays.
 */
function buildMarbleFloorTextures(THREE, maxAniso = 8) {
  const S = 1024;
  const cells = 4;
  const tile = S / cells;
  const rng = createSeededRng(4219);

  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  // Mortar bed base
  ctx.fillStyle = '#756b5e';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(224,224,224)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(42,42,42)';
  bctx.fillRect(0, 0, S, S);

  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const x0 = gx * tile + 2;
      const y0 = gy * tile + 2;
      const tw = tile - 4;
      const warmShift = (rng() - 0.5) * 18;
      const rBase = Math.round(218 + warmShift);
      const gBase = Math.round(209 + warmShift * 0.92);
      const bBase = Math.round(194 + warmShift * 0.8);
      const roughBase = Math.round(52 + rng() * 28); // ~0.20..0.31 honed gloss

      const clipTile = (target) => {
        target.save();
        target.beginPath();
        target.rect(x0, y0, tw, tw);
        target.clip();
      };

      clipTile(ctx);
      clipTile(rctx);
      clipTile(bctx);

      const angle = rng() * Math.PI * 2;
      const grad = ctx.createLinearGradient(
        x0 + tw * 0.5 - Math.cos(angle) * tw * 0.65,
        y0 + tw * 0.5 - Math.sin(angle) * tw * 0.65,
        x0 + tw * 0.5 + Math.cos(angle) * tw * 0.65,
        y0 + tw * 0.5 + Math.sin(angle) * tw * 0.65
      );
      grad.addColorStop(0, `rgb(${rBase + 8},${gBase + 7},${bBase + 6})`);
      grad.addColorStop(0.55, `rgb(${rBase},${gBase},${bBase})`);
      grad.addColorStop(1, `rgb(${rBase - 11},${gBase - 11},${bBase - 10})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, tw, tw);

      rctx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
      rctx.fillRect(x0, y0, tw, tw);

      bctx.fillStyle = 'rgb(220,220,220)';
      bctx.fillRect(x0, y0, tw, tw);

      // Soft mineral cloud drift inside each slab
      for (let m = 0; m < 4; m++) {
        const mx = x0 + rng() * tw;
        const my = y0 + rng() * tw;
        const mr = tw * (0.28 + rng() * 0.36);
        const darkCloud = rng() > 0.45;
        const cg = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
        cg.addColorStop(0, darkCloud ? 'rgba(138,126,110,0.11)' : 'rgba(252,248,240,0.16)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(x0, y0, tw, tw);

        const rg = rctx.createRadialGradient(mx, my, 4, mx, my, mr);
        rg.addColorStop(0, darkCloud ? 'rgba(128,128,128,0.22)' : 'rgba(38,38,38,0.16)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        rctx.fillStyle = rg;
        rctx.fillRect(x0, y0, tw, tw);
      }

      // Organic tile-clipped primary & branching secondary veins
      const dir = (rng() - 0.5) * 0.9 + (gx + gy) % 2 * 0.65;
      const veinCount = 4 + Math.floor(rng() * 3);
      for (let v = 0; v < veinCount; v++) {
        let vx = x0 - 16;
        let vy = y0 + rng() * tw;
        const isGold = rng() > 0.72;
        const isFine = rng() > 0.5;
        const pts = [[vx, vy]];
        for (let s = 1; s <= 10; s++) {
          vx = x0 - 16 + ((tw + 32) * s) / 10;
          vy += Math.sin(s * 0.9 + v * 2.1 + gx) * 14 + dir * 11 + (rng() - 0.5) * 16;
          pts.push([vx, vy]);
        }
        const strokePts = (target, stroke, width) => {
          target.strokeStyle = stroke;
          target.lineWidth = width;
          target.lineCap = 'round';
          target.beginPath();
          target.moveTo(pts[0][0], pts[0][1]);
          for (let s = 1; s < pts.length - 1; s++) {
            const cx = (pts[s][0] + pts[s + 1][0]) * 0.5;
            const cy = (pts[s][1] + pts[s + 1][1]) * 0.5;
            target.quadraticCurveTo(pts[s][0], pts[s][1], cx, cy);
          }
          target.stroke();
        };
        strokePts(ctx, isGold ? 'rgba(164,136,92,0.13)' : 'rgba(108,101,94,0.14)', isFine ? 3.2 : 7.5);
        strokePts(ctx, isGold ? 'rgba(150,120,76,0.26)' : 'rgba(90,85,80,0.25)', isFine ? 0.9 : 1.7);
        strokePts(ctx, 'rgba(255,252,246,0.18)', 0.7);
        strokePts(rctx, 'rgba(138,138,138,0.34)', isFine ? 1.5 : 3.2);
        strokePts(bctx, 'rgba(176,176,176,0.38)', isFine ? 1.0 : 2.0);
      }

      // Crisp inner hairline edge highlight for micro-bevel
      ctx.strokeStyle = 'rgba(255,251,244,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 + 1, y0 + 1, tw - 2, tw - 2);

      ctx.restore();
      rctx.restore();
      bctx.restore();
    }
  }

  // Dark Emperador diamond cabochon inlays at slab intersections (wrapping across edges cleanly)
  const cab = 15;
  for (let gy = 0; gy <= cells; gy++) {
    for (let gx = 0; gx <= cells; gx++) {
      const cx = gx * tile;
      const cy = gy * tile;
      const drawDiamond = (target, size, fill) => {
        target.fillStyle = fill;
        target.beginPath();
        target.moveTo(cx, cy - size);
        target.lineTo(cx + size, cy);
        target.lineTo(cx, cy + size);
        target.lineTo(cx - size, cy);
        target.closePath();
        target.fill();
      };
      drawDiamond(ctx, cab + 2.2, '#b9964f');
      drawDiamond(ctx, cab, '#2d2621');
      drawDiamond(rctx, cab + 2, 'rgb(64,64,64)');
      drawDiamond(bctx, cab + 2, 'rgb(156,156,156)');
      drawDiamond(bctx, cab, 'rgb(212,212,212)');
    }
  }

  stampMicroGrain(ctx, S, S, 0.025, 4221);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates paired PBR maps for honed Roman travertine ashlar stone blocks.
 */
function buildTravertineWallTextures(THREE, maxAniso = 8) {
  const S = 512;
  const rows = 4;
  const cols = 2;
  const rh = S / rows;
  const cw = S / cols;
  const rng = createSeededRng(7331);

  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = '#8e8271';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(236,236,236)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(64,64,64)';
  bctx.fillRect(0, 0, S, S);

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset + 1.5;
      const by = r * rh + 1.5;
      const bw = cw - 3;
      const bh = rh - 3;
      const jitter = (rng() - 0.5) * 16;
      const rv = Math.round(212 + jitter);
      const gv = Math.round(201 + jitter * 0.94);
      const bv = Math.round(184 + jitter * 0.85);
      const roughV = Math.round(182 + (rng() - 0.5) * 26);

      const clipBlock = (t) => {
        t.save();
        t.beginPath();
        t.rect(bx, by, bw, bh);
        t.clip();
      };
      clipBlock(ctx);
      clipBlock(rctx);
      clipBlock(bctx);

      ctx.fillStyle = `rgb(${rv},${gv},${bv})`;
      ctx.fillRect(bx, by, bw, bh);
      rctx.fillStyle = `rgb(${roughV},${roughV},${roughV})`;
      rctx.fillRect(bx, by, bw, bh);
      bctx.fillStyle = 'rgb(208,208,208)';
      bctx.fillRect(bx, by, bw, bh);

      // Horizontal sedimentary limestone striations & pores
      for (let s = 0; s < 22; s++) {
        const sy = by + rng() * bh;
        const sh = 1 + rng() * 3.8;
        const dark = rng() > 0.4;
        ctx.fillStyle = dark ? `rgba(128,115,96,${0.05 + rng() * 0.09})` : `rgba(248,242,231,${0.08 + rng() * 0.1})`;
        ctx.fillRect(bx, sy, bw, sh);
        if (dark && rng() > 0.52) {
          const px = bx + rng() * bw;
          const pw = 8 + rng() * 34;
          ctx.fillStyle = 'rgba(104,92,76,0.16)';
          ctx.fillRect(px, sy, pw, 1.4);
          rctx.fillStyle = 'rgb(232,232,232)';
          rctx.fillRect(px, sy, pw, 1.8);
          bctx.fillStyle = 'rgb(122,122,122)';
          bctx.fillRect(px, sy, pw, 1.6);
        }
      }

      ctx.strokeStyle = 'rgba(255,250,240,0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

      ctx.restore();
      rctx.restore();
      bctx.restore();
    }
  }

  stampMicroGrain(ctx, S, S, 0.042, 7333);
  stampMicroGrain(bctx, S, S, 0.09, 7339);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates deep velvety Venetian limewash gallery plaster maps for recessed exhibit niches.
 */
function buildNichePlasterTextures(THREE, maxAniso = 8, variant = 'turk-islam') {
  const S = 512;
  const isTI = variant === 'turk-islam';
  const base = isTI ? [40, 34, 41] : [29, 38, 49];
  const rng = createSeededRng(isTI ? 5101 : 6203);

  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(196,196,196)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 64; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 42 + rng() * 115;
    const delta = (rng() - 0.48) * 20;
    const cr = Math.max(12, Math.min(95, Math.round(base[0] + delta)));
    const cg = Math.max(12, Math.min(95, Math.round(base[1] + delta * 0.96)));
    const cb = Math.max(14, Math.min(108, Math.round(base[2] + delta)));

    // Wrap across seams for clean tiling
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        if (x + ox + rad < 0 || x + ox - rad > S || y + oy + rad < 0 || y + oy - rad > S) continue;
        const g = ctx.createRadialGradient(x + ox, y + oy, 4, x + ox, y + oy, rad);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},0.22)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);

        const rv = Math.round(168 + rng() * 54);
        const rg = rctx.createRadialGradient(x + ox, y + oy, 4, x + ox, y + oy, rad);
        rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.24)`);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        rctx.fillStyle = rg;
        rctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
  }

  stampMicroGrain(ctx, S, S, 0.045, isTI ? 5107 : 6211);
  stampMicroGrain(bctx, S, S, 0.14, isTI ? 5113 : 6217);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates paired woven fabric maps for the muted Anatolian crimson-gold ceremonial runner carpet.
 */
function buildRoyalCarpetTextures(THREE, maxAniso = 8) {
  const S = 512;
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  // Deep heritage garnet ground with gentle center sheen
  const bg = ctx.createLinearGradient(0, 0, S, 0);
  bg.addColorStop(0, '#3a0e15');
  bg.addColorStop(0.14, '#5a1620');
  bg.addColorStop(0.5, '#6a1b27');
  bg.addColorStop(0.86, '#5a1620');
  bg.addColorStop(1, '#3a0e15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Subtle tonal diamond damask trellis
  ctx.strokeStyle = 'rgba(42, 8, 14, 0.34)';
  ctx.lineWidth = 3;
  const step = 64;
  for (let y = -step; y <= S + step; y += step) {
    for (let x = 80; x <= S - 80; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x + 24, y);
      ctx.lineTo(x, y + 24);
      ctx.lineTo(x - 24, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Side decorative antique-gold & obsidian-ivory guard borders
  for (const side of [0, 1]) {
    const bx = side === 0 ? 0 : S - 64;
    ctx.fillStyle = '#250c11';
    ctx.fillRect(bx, 0, 64, S);
    const gx1 = side === 0 ? 12 : S - 12;
    const gx2 = side === 0 ? 52 : S - 52;
    const gxMid = side === 0 ? 32 : S - 32;
    ctx.strokeStyle = '#c59f56';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx1, 0); ctx.lineTo(gx1, S);
    ctx.moveTo(gx2, 0); ctx.lineTo(gx2, S);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(229, 207, 158, 0.72)';
    ctx.lineWidth = 2;
    for (let y = 16; y < S; y += 32) {
      ctx.beginPath();
      ctx.moveTo(gxMid, y - 10);
      ctx.lineTo(gxMid + 10, y);
      ctx.lineTo(gxMid, y + 10);
      ctx.lineTo(gxMid - 10, y);
      ctx.closePath();
      ctx.stroke();
    }
    const innerLine = side === 0 ? 74 : S - 74;
    ctx.strokeStyle = 'rgba(197, 159, 86, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(innerLine, 0); ctx.lineTo(innerLine, S);
    ctx.stroke();
  }

  // Central Seljuk-inspired 8-point woven gold medallion
  for (const cy of [128, 384]) {
    const cx = S * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 4);
      ctx.fillStyle = k === 0 ? 'rgba(38, 10, 16, 0.55)' : 'rgba(122, 34, 46, 0.45)';
      ctx.strokeStyle = 'rgba(202, 165, 92, 0.65)';
      ctx.lineWidth = 3;
      ctx.fillRect(-52, -52, 104, 104);
      ctx.strokeRect(-52, -52, 104, 104);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(205, 170, 98, 0.46)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Warp & weft woven pile micro-texture
  rctx.fillStyle = 'rgb(228,228,228)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,245,230,0.03)';
    ctx.fillRect(0, y, S, 1);
    bctx.fillStyle = y % 6 === 0 ? 'rgb(96,96,96)' : 'rgb(158,158,158)';
    bctx.fillRect(0, y, S, 1);
  }
  for (let x = 0; x < S; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,245,230,0.02)';
    ctx.fillRect(x, 0, 1, S);
    bctx.fillStyle = x % 6 === 0 ? 'rgba(84,84,84,0.45)' : 'rgba(174,174,174,0.45)';
    bctx.fillRect(x, 0, 1, S);
  }
  stampMicroGrain(ctx, S, S, 0.06, 8111);
  stampMicroGrain(rctx, S, S, 0.08, 8117);

  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates a concentric 16-point inlaid marble compass-rose medallion for the central Rotunda floor.
 */
function buildRotundaMosaicTextures(THREE, maxAniso = 8) {
  const S = 1024;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const R = S * 0.49;

  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = '#ddd4c4';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(62,62,62)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(214,214,214)';
  bctx.fillRect(0, 0, S, S);

  const ring = (rad, fill, rough = null, stroke = null, lw = 2) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    if (rough !== null) {
      rctx.beginPath();
      rctx.arc(cx, cy, rad, 0, Math.PI * 2);
      rctx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rctx.fill();
    }
    if (stroke) {
      bctx.beginPath();
      bctx.arc(cx, cy, rad, 0, Math.PI * 2);
      bctx.strokeStyle = 'rgb(112,112,112)';
      bctx.lineWidth = lw;
      bctx.stroke();
    }
  };

  ring(R, '#23242b', 56, '#c7a256', 8);
  ring(R * 0.94, '#e3dacb', 58, '#c7a256', 4);

  // Outer alternating stone fret segments
  const segs = 48;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.92, a0, a1);
    ctx.arc(cx, cy, R * 0.85, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#2b2d35' : '#cfc3b0';
    ctx.fill();
  }

  ring(R * 0.84, '#e4dccd', 60, '#c7a256', 5);
  ring(R * 0.80, '#5a1a23', 68, '#b9934c', 3);
  ring(R * 0.76, '#e2d9c8', 58, '#c7a256', 4);

  // 16-point faceted compass starburst extending out from behind the pendulum pit
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const halfA = Math.PI / rays;
    const tipR = i % 2 === 0 ? R * 0.745 : R * 0.65;
    const baseR = R * 0.44;
    const drawHalf = (sign, col) => {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * baseR, cy + Math.sin(a) * baseR);
      ctx.lineTo(cx + Math.cos(a) * tipR, cy + Math.sin(a) * tipR);
      ctx.lineTo(cx + Math.cos(a + sign * halfA * 0.86) * baseR, cy + Math.sin(a + sign * halfA * 0.86) * baseR);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#c49f55';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };
    if (i % 2 === 0) {
      drawHalf(1, '#262831');
      drawHalf(-1, '#b8944e');
    } else {
      drawHalf(1, '#5d1c26');
      drawHalf(-1, '#cfc4b1');
    }
  }

  // Fine inlaid radial stone grout seams
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(105,94,80,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.44, cy + Math.sin(a) * R * 0.44);
    ctx.lineTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84);
    ctx.stroke();
    bctx.strokeStyle = 'rgb(96,96,96)';
    bctx.lineWidth = 2.5;
    bctx.beginPath();
    bctx.moveTo(cx + Math.cos(a) * R * 0.44, cy + Math.sin(a) * R * 0.44);
    bctx.lineTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94);
    bctx.stroke();
  }

  ring(R * 0.47, '#221d1a', 52, '#d4af62', 6);
  stampMicroGrain(ctx, S, S, 0.03, 9001);

  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, clamp: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, clamp: true, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, clamp: true, maxAniso })
  };
}

/**
 * Generates smoked architectural walnut wood textures (used on dado wainscoting, plinths & oak fallback).
 */
function buildWalnutWoodTextures(THREE, maxAniso = 8) {
  const S = 512;
  const rng = createSeededRng(2143);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = '#3b2a20';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(126,126,126)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const wave = Math.sin(y * 0.095) * 0.5 + Math.sin(y * 0.27 + 1.3) * 0.3 + Math.sin(y * 0.61) * 0.2;
    const tone = Math.round(wave * 13 + (rng() - 0.5) * 4);
    ctx.fillStyle = `rgb(${59 + tone},${42 + Math.round(tone * 0.78)},${31 + Math.round(tone * 0.6)})`;
    ctx.fillRect(0, y, S, 1);
    const rv = Math.max(84, Math.min(176, 128 - tone * 2));
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, S, 1);
    const bv = Math.max(80, Math.min(180, 128 + tone * 3));
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, S, 1);
  }

  for (let i = 0; i < 42; i++) {
    const y0 = rng() * S;
    ctx.strokeStyle = rng() > 0.35 ? 'rgba(24,15,10,0.22)' : 'rgba(116,84,58,0.16)';
    ctx.lineWidth = 0.8 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(S * 0.33, y0 + (rng() - 0.5) * 18, S * 0.66, y0 + (rng() - 0.5) * 18, S, y0);
    ctx.stroke();
  }

  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates directional brushed anisotropic metal micro-streak maps for brass & steel fittings.
 */
function buildBrushedMetalTextures(THREE, maxAniso = 4) {
  const S = 256;
  const rng = createSeededRng(3301);
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cRough.width = cBump.width = S;
  cRough.height = cBump.height = S;
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  rctx.fillStyle = 'rgb(76,76,76)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const v = Math.round((rng() - 0.5) * 34);
    rctx.fillStyle = `rgb(${74 + v},${74 + v},${74 + v})`;
    rctx.fillRect(0, y, S, 1);
    bctx.fillStyle = `rgb(${128 + v * 1.4},${128 + v * 1.4},${128 + v * 1.4})`;
    bctx.fillRect(0, y, S, 1);
  }
  return {
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, maxAniso })
  };
}

/**
 * Generates diamond-tufted cognac-espresso leather maps for museum gallery banquettes.
 */
function buildLeatherTextures(THREE, maxAniso = 8) {
  const S = 512;
  const step = 128;
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = S;
  cMap.height = cRough.height = cBump.height = S;

  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = '#472a1c';
  ctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(112,112,112)';
  rctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(176,176,176)';
  bctx.fillRect(0, 0, S, S);

  // Pillow-puff radial highlights in alternating diamond centers
  for (let y = 0; y <= S; y += step * 0.5) {
    const row = Math.round(y / (step * 0.5));
    for (let x = (row % 2) * (step * 0.5); x <= S; x += step) {
      const g = ctx.createRadialGradient(x, y - 6, 4, x, y, step * 0.48);
      g.addColorStop(0, 'rgba(118,74,48,0.52)');
      g.addColorStop(0.7, 'rgba(68,40,26,0.12)');
      g.addColorStop(1, 'rgba(24,13,8,0.45)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, step * 0.48, 0, Math.PI * 2);
      ctx.fill();

      const bg = bctx.createRadialGradient(x, y, 2, x, y, step * 0.48);
      bg.addColorStop(0, 'rgb(244,244,244)');
      bg.addColorStop(1, 'rgb(92,92,92)');
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.arc(x, y, step * 0.48, 0, Math.PI * 2);
      bctx.fill();

      const rg = rctx.createRadialGradient(x, y, 2, x, y, step * 0.48);
      rg.addColorStop(0, 'rgb(88,88,88)');
      rg.addColorStop(1, 'rgb(198,198,198)');
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.arc(x, y, step * 0.48, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  // Diagonal stitch creases & recessed leather tuft buttons
  ctx.strokeStyle = 'rgba(22,12,7,0.72)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = 'rgb(36,36,36)';
  bctx.lineWidth = 5;
  for (let d = -S; d <= S * 2; d += step) {
    for (const t of [ctx, bctx]) {
      t.beginPath();
      t.moveTo(d, 0); t.lineTo(d + S, S);
      t.moveTo(d, 0); t.lineTo(d - S, S);
      t.stroke();
    }
  }

  for (let y = 0; y <= S; y += step * 0.5) {
    const row = Math.round(y / (step * 0.5));
    for (let x = ((row + 1) % 2) * (step * 0.5); x <= S; x += step) {
      ctx.fillStyle = '#1e1009';
      ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6c422a';
      ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 3, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = 'rgb(16,16,16)';
      bctx.beginPath(); bctx.arc(x, y, 8, 0, Math.PI * 2); bctx.fill();
    }
  }

  stampMicroGrain(ctx, S, S, 0.045, 2909);
  return {
    map: configureTexture(THREE, new THREE.CanvasTexture(cMap), { srgb: true, repeatX: 2.5, repeatY: 1, maxAniso }),
    roughnessMap: configureTexture(THREE, new THREE.CanvasTexture(cRough), { srgb: false, repeatX: 2.5, repeatY: 1, maxAniso }),
    bumpMap: configureTexture(THREE, new THREE.CanvasTexture(cBump), { srgb: false, repeatX: 2.5, repeatY: 1, maxAniso })
  };
}

/**
 * Generates a soft frosted warm alabaster diffuser panel texture for recessed chamber skylight laylights.
 */
function buildSkylightLaylightTexture(THREE) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.06, S * 0.5, S * 0.5, S * 0.72);
  g.addColorStop(0, '#fff8e8');
  g.addColorStop(0.55, '#ede0c7');
  g.addColorStop(1, '#afa089');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  stampMicroGrain(ctx, S, S, 0.03, 1901);
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 4 });
}

/**
 * Generates an arched glowing clerestory glass texture for the circular Rotunda drum.
 */
function buildClerestoryWindowTexture(THREE) {
  const W = 256;
  const H = 384;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, H - 14);
  ctx.lineTo(22, 134);
  ctx.arc(W * 0.5, 134, W * 0.5 - 22, Math.PI, 0, false);
  ctx.lineTo(W - 22, H - 14);
  ctx.closePath();
  ctx.clip();

  const g = ctx.createLinearGradient(0, H, 0, 20);
  g.addColorStop(0, '#ffd89a');
  g.addColorStop(0.42, '#f9e7c8');
  g.addColorStop(0.82, '#d5dff0');
  g.addColorStop(1, '#9fb6da');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle translucent edge shade
  const vg = ctx.createRadialGradient(W * 0.5, H * 0.48, 28, W * 0.5, H * 0.48, W * 0.74);
  vg.addColorStop(0, 'rgba(255,255,255,0.18)');
  vg.addColorStop(1, 'rgba(38,34,30,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // Classical bronze arch mullions & transom rosette
  ctx.strokeStyle = '#2d261e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 134); ctx.lineTo(W * 0.5, H);
  ctx.moveTo(18, 134); ctx.lineTo(W - 18, 134);
  ctx.moveTo(18, 252); ctx.lineTo(W - 18, 252);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(W * 0.5, 86, 30, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Golden inner arch bead
  ctx.strokeStyle = '#c5a055';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(22, H - 14);
  ctx.lineTo(22, 134);
  ctx.arc(W * 0.5, 134, W * 0.5 - 22, Math.PI, 0, false);
  ctx.lineTo(W - 22, H - 14);
  ctx.closePath();
  ctx.stroke();

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 4 });
}

/**
 * Generates a full-hemisphere celestial planetarium texture with Milky Way nebula, filigree arcs & constellations.
 */
function buildStarryDomeTexture(THREE) {
  const W = 1024;
  const H = 512;
  const rng = createSeededRng(1054);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // y = 0 zenith -> y = H drum rim horizon
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070b18');
  sky.addColorStop(0.48, '#0c152b');
  sky.addColorStop(0.84, '#17233f');
  sky.addColorStop(1, '#2a2c38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sweeping painterly Milky Way band
  for (let i = 0; i < 68; i++) {
    const t = i / 68;
    const x = t * W;
    const y = H * (0.48 + Math.sin(t * Math.PI * 2 + 0.6) * 0.24) + (rng() - 0.5) * 42;
    const rad = 46 + rng() * 68;
    const mg = ctx.createRadialGradient(x, y, 4, x, y, rad);
    mg.addColorStop(0, i % 3 === 0 ? 'rgba(182, 206, 250, 0.085)' : 'rgba(232, 214, 180, 0.05)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Delicate antique-gold astrolabe projection arcs
  ctx.strokeStyle = 'rgba(218, 182, 104, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 4; i++) {
    const y = (H * i) / 5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = (W * i) / 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  // Sinusoidal dashed ecliptic graduation circle
  ctx.save();
  ctx.strokeStyle = 'rgba(234, 198, 118, 0.34)';
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = H * (0.56 + Math.sin((x / W) * Math.PI * 2) * 0.18);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Subtle geometric constellation diagrams
  ctx.strokeStyle = 'rgba(229, 203, 140, 0.26)';
  ctx.lineWidth = 1.1;
  for (let g = 0; g < 10; g++) {
    let px = (g + 0.3 + rng() * 0.4) * (W / 10);
    let py = 78 + rng() * (H - 180);
    const pts = [[px, py]];
    for (let k = 0; k < 4; k++) {
      px = (px + 18 + rng() * 34) % W;
      py = Math.max(54, Math.min(H - 68, py + (rng() - 0.5) * 62));
      pts.push([px, py]);
    }
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      if (Math.abs(pts[k][0] - pts[k - 1][0]) < 120) ctx.lineTo(pts[k][0], pts[k][1]);
      else ctx.moveTo(pts[k][0], pts[k][1]);
    }
    ctx.stroke();
    for (const [sx, sy] of pts) {
      const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 7);
      sg.addColorStop(0, 'rgba(255,248,224,0.95)');
      sg.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Multi-temperature pinpoint stars
  const starCols = ['#fff8e7', '#e8f1ff', '#fde4ad', '#cfe3ff', '#ffffff'];
  for (let i = 0; i < 620; i++) {
    const x = rng() * W;
    const y = Math.pow(rng(), 0.9) * (H - 22);
    const r = rng() > 0.93 ? 2.1 + rng() * 1.4 : 0.65 + rng() * 1.1;
    const col = starCols[Math.floor(rng() * starCols.length)];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.42 + rng() * 0.58;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, repeatX: 1, repeatY: 1, maxAniso: 4 });
}

function createCelestialDomeMaterial(THREE, map, radius) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTime: { value: 0 },
      uRadius: { value: radius }
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vLocalY;
      void main() {
        vUv = uv;
        vLocalY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uRadius;
      varying vec2 vUv;
      varying float vLocalY;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        float elev = clamp(vLocalY / max(0.01, uRadius), 0.0, 1.0);
        vec3 col = texture2D(uMap, vec2(vUv.x, elev)).rgb;

        // Gentle real-time starlight scintillation on brightest pinpoint stars
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        if (luma > 0.42) {
          float cell = hash21(floor(vec2(vUv.x * 160.0, elev * 80.0)));
          float tw = 0.82 + 0.34 * sin(uTime * (1.8 + cell * 2.8) + cell * 25.0);
          col *= tw;
        }

        // Subtle warm uplight spill rising from the arched clerestory drum cornice
        float rimGlow = pow(1.0 - elev, 4.2);
        col += vec3(0.32, 0.24, 0.15) * rimGlow;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true
  });
}

/**
 * Generates a Fresnel-softened additive volumetric light veil shader (no sharp cone silhouette edges).
 */
function createVolumetricBeamMaterial(THREE, colorHex, opacity = 0.08, topFade = 0.82) {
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
        float vFade = smoothstep(0.0, 0.46, vUv.y) * smoothstep(1.0, uTopFade, vUv.y);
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

/**
 * GPU-animated sunlit atmospheric dust motes drifting lazily beneath the central Rotunda oculus.
 */
function createDustMotesSystem(THREE, count = 110, botY = 1.3, topY = 15.8, botR = 3.5, topR = 1.25) {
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
      uColor: { value: new THREE.Color(0xffe8bc) }
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.28;
        p.z += cos(uTime * 0.23 + aPhase * 1.3) * 0.28;
        p.y += sin(uTime * 0.19 + aPhase * 0.7) * 0.22;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * (190.0 / max(1.5, -mvPos.z)), 1.5, 8.5);
        vAlpha = 0.22 + 0.18 * sin(uTime * 0.9 + aPhase * 2.1);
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

/**
 * Generates an engraved obsidian & brass azimuth compass dial floor inside the Foucault Pendulum pit.
 */
function buildAzimuthDialTexture(THREE, maxAniso = 8) {
  const S = 1024;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const R = S * 0.48;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, R);
  bg.addColorStop(0, '#182235');
  bg.addColorStop(0.55, '#0e1422');
  bg.addColorStop(1, '#080b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Outer brass graduation circles
  const circles = [
    [R * 0.96, '#d9b566', 4],
    [R * 0.87, 'rgba(217,181,102,0.52)', 2],
    [R * 0.72, 'rgba(217,181,102,0.28)', 1.5],
    [R * 0.44, 'rgba(217,181,102,0.24)', 1.5],
    [R * 0.14, '#d9b566', 3]
  ];
  for (const [rad, col, lw] of circles) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Degree tick marks
  for (let deg = 0; deg < 360; deg += 2) {
    const a = (deg * Math.PI) / 180;
    const isMajor = deg % 15 === 0;
    const isMid = deg % 5 === 0;
    const rOut = R * 0.95;
    const rIn = isMajor ? R * 0.85 : (isMid ? R * 0.895 : R * 0.922);
    ctx.strokeStyle = isMajor ? '#ebd08a' : 'rgba(217,181,102,0.42)';
    ctx.lineWidth = isMajor ? 2.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // 16-ray fine compass starburst lines
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(235,208,138,0.44)' : 'rgba(217,181,102,0.16)';
    ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14);
    ctx.lineTo(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72);
    ctx.stroke();
  }

  // Cardinal markers
  ctx.fillStyle = '#f2d998';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cardinals = [['K', 0, -R * 0.785], ['G', 0, R * 0.785], ['D', R * 0.785, 0], ['B', -R * 0.785, 0]];
  for (const [lbl, dx, dy] of cardinals) {
    ctx.fillText(lbl, cx + dx, cy + dy);
  }

  ctx.fillStyle = 'rgba(235, 208, 138, 0.72)';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('FOUCAULT SARKACI  ·  41° K', cx, cy + R * 0.30);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/**
 * Generates soft ambient-occlusion contact shadow decals ('circle', 'pill', or linear wall-floor 'edge').
 */
function buildContactAOTexture(THREE, kind = 'circle') {
  const c = document.createElement('canvas');
  if (kind === 'edge') {
    c.width = 128;
    c.height = 16;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, 'rgba(6, 5, 4, 0.62)');
    g.addColorStop(0.28, 'rgba(6, 5, 4, 0.28)');
    g.addColorStop(1, 'rgba(6, 5, 4, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 16);
  } else {
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.save();
    if (kind === 'pill') {
      ctx.translate(128, 128);
      ctx.scale(1.0, 0.56);
      ctx.translate(-128, -128);
    }
    const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    g.addColorStop(0, 'rgba(5, 4, 4, 0.68)');
    g.addColorStop(0.48, 'rgba(5, 4, 4, 0.34)');
    g.addColorStop(0.8, 'rgba(5, 4, 4, 0.09)');
    g.addColorStop(1, 'rgba(5, 4, 4, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.restore();
  }
  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 2 });
}

/**
 * Generates an asymmetric IES-style gallery wall-wash light scallop texture projected behind portraits.
 */
function buildWallScallopTexture(THREE) {
  const W = 256;
  const H = 384;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // Bright scalloped focal hotspot directly under the picture lamp shade
  const gTop = ctx.createRadialGradient(W * 0.5, H * 0.20, 8, W * 0.5, H * 0.28, W * 0.48);
  gTop.addColorStop(0, 'rgba(255, 245, 224, 0.92)');
  gTop.addColorStop(0.42, 'rgba(255, 236, 198, 0.44)');
  gTop.addColorStop(1, 'rgba(255, 225, 175, 0.0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, W, H);

  // Broad lower wash across canvas & nameplate plaque
  ctx.save();
  ctx.translate(W * 0.5, H * 0.56);
  ctx.scale(0.82, 1.38);
  const gLow = ctx.createRadialGradient(0, 0, 10, 0, 0, W * 0.56);
  gLow.addColorStop(0, 'rgba(255, 238, 206, 0.56)');
  gLow.addColorStop(0.58, 'rgba(255, 226, 180, 0.16)');
  gLow.addColorStop(1, 'rgba(255, 218, 168, 0.0)');
  ctx.fillStyle = gLow;
  ctx.fillRect(-W, -H, W * 2, H * 2);
  ctx.restore();

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso: 2 });
}

/**
 * Generates an inlaid obsidian & antique-brass architectural threshold timeline plaque.
 */
function buildTimelineFloorTexture(THREE, eraTitle, subTitle, maxAniso = 8) {
  const W = 640;
  const H = 124;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#141317');
  g.addColorStop(0.5, '#1d1b22');
  g.addColorStop(1, '#141317');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#cca559';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = 'rgba(204, 165, 89, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = '#ebcb81';
  ctx.font = '700 26px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(eraTitle, W * 0.5, 52, W - 48);

  ctx.fillStyle = '#ddd7cb';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(subTitle, W * 0.5, 89, W - 48);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

function buildWingBannerTexture(THREE, title, sub, accentHex, maxAniso = 8) {
  const W = 896;
  const H = 148;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1920');
  g.addColorStop(1, '#0f1015');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, W - 14, H - 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(15, 15, W - 30, H - 30);

  ctx.fillStyle = '#f6f1e7';
  ctx.font = '700 32px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W * 0.5, 65, W - 64);

  ctx.fillStyle = accentHex;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`◆   ${sub}   ◆`, W * 0.5, 106, W - 64);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

function buildEntranceLintelTexture(THREE, title, sub, maxAniso = 8) {
  return buildWingBannerTexture(THREE, title, sub, '#e2bc6b', maxAniso);
}

/**
 * Generates a crisp curatorial orientation plaque for the angled welcome lectern at the south foyer.
 */
function buildWelcomeBoardTexture(THREE, tiList, wList, maxAniso = 8) {
  const W = 896;
  const H = 448;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#19181f');
  bg.addColorStop(0.55, '#121218');
  bg.addColorStop(1, '#0d0d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  stampMicroGrain(ctx, W, H, 0.032, 4099);

  ctx.strokeStyle = '#d4af62';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.strokeStyle = 'rgba(212, 175, 98, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6f1e6';
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('BİLİM TARİHİ MÜZESİ', W * 0.5, 78);

  ctx.fillStyle = '#e2be70';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(`KRONOLOJİK SERGİ REHBERİ  ·  ${tiList.length + wList.length} BİLİM İNSANI`, W * 0.5, 110);

  ctx.strokeStyle = 'rgba(212, 175, 98, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 134);
  ctx.lineTo(W - 64, 134);
  ctx.moveTo(W * 0.5, 158);
  ctx.lineTo(W * 0.5, 344);
  ctx.stroke();

  const drawWing = (cx, dirLabel, title, range, count, accent, tint) => {
    ctx.fillStyle = tint;
    ctx.fillRect(cx - 178, 160, 356, 180);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 178, 160, 356, 180);
    ctx.globalAlpha = 1;

    ctx.fillStyle = accent;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(dirLabel, cx, 200);

    ctx.fillStyle = '#f7f3ea';
    ctx.font = '700 28px Georgia, "Times New Roman", serif';
    ctx.fillText(title, cx, 246, 326);

    ctx.fillStyle = '#dfd9cd';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(range, cx, 286, 326);

    ctx.fillStyle = accent;
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${count} Sergi · Eskiden Yeniye ↑`, cx, 320);
  };

  drawWing(W * 0.27, '←  SOL KANAT', 'Türk-İslam Bilimi', formatWingEraRange(tiList), tiList.length, '#e7c270', 'rgba(229, 191, 106, 0.08)');
  drawWing(W * 0.73, 'SAĞ KANAT  →', 'Dünya Bilimi', formatWingEraRange(wList), wList.length, '#9bc8e8', 'rgba(155, 200, 232, 0.08)');

  ctx.fillStyle = '#cbc5b9';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('↑ Merkez Rotunda & Foucault Sarkacı   ·   İncelemek için tabloya tıkla veya E tuşuna bas', W * 0.5, 392, W - 76);

  return configureTexture(THREE, new THREE.CanvasTexture(c), { srgb: true, clamp: true, maxAniso });
}

/**
 * Low-profile angled dark-marble, walnut & brass welcome lectern positioned at the south foyer.
 */
function createEntranceLectern(THREE, mats, plaqueTex) {
  const g = new THREE.Group();
  const ao = new THREE.Mesh(mats.aoUnitPlane, mats.aoPillMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.015;
  ao.scale.set(2.35, 1.35, 1);
  g.add(ao);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.085, 0.68), mats.stone);
  base.position.y = 0.0425;
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.024, 0.60), mats.brass);
  baseTrim.position.y = 0.097;
  g.add(base, baseTrim);

  for (const sx of [-0.54, 0.54]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.14), mats.wood);
    leg.position.set(sx, 0.49, 0.02);
    const colBrass = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.03, 0.165), mats.brass);
    colBrass.position.set(sx, 0.87, 0.02);
    g.add(leg, colBrass);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.055, 0.06), mats.darkBrass);
  crossbar.position.set(0, 0.34, 0.02);
  g.add(crossbar);

  const head = new THREE.Group();
  head.position.set(0, 0.96, 0.02);
  head.rotation.x = -0.76;

  const panelW = 1.62;
  const panelH = 0.81;
  const backing = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.09, panelH + 0.09, 0.055), mats.stone);
  const bezel = new THREE.Mesh(createSteppedFrameGeometry(THREE, panelW, panelH, 0.036, 0.036), mats.brass);
  bezel.position.z = 0.016;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(panelW, panelH),
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissive: 0xffffff,
      emissiveMap: plaqueTex,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.14
    })
  );
  face.position.z = 0.030;
  head.add(backing, bezel, face);
  g.add(head);
  return g;
}

// ── Sculpted Classical & Contemporary Museum Geometry Builders ──

function createFlutedShaftGeometry(THREE, botR, topR, height, flutes = 16) {
  const radialSegs = flutes * 4;
  const heightSegs = 8;
  const geo = new THREE.CylinderGeometry(topR, botR, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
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

function createFlutedColumn(THREE, height, radius, stoneMat, brassMat, cache) {
  const key = `${height.toFixed(2)}_${radius.toFixed(2)}`;
  let gSet = cache.get(key);
  if (!gSet) {
    const plinthH = radius * 0.62;
    const baseH = radius * 0.82;
    const capH = radius * 0.88;
    const abacusH = radius * 0.36;
    const shaftH = Math.max(0.5, height - plinthH - baseH - capH - abacusH);

    // Attic torus-scotia-torus molded base profile (LatheGeometry, bottom -> top)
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
      base: new THREE.LatheGeometry(basePts, 28),
      shaft: createFlutedShaftGeometry(THREE, radius, radius * 0.87, shaftH, 16),
      neck: new THREE.TorusGeometry(radius * 0.91, radius * 0.065, 10, 28),
      cap: new THREE.LatheGeometry(capPts, 28),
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

function createArchPortalGeometry(THREE, outerHalfW, innerHalfW, wallTopY, springY, archRise, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-outerHalfW, 0);
  shape.lineTo(-innerHalfW, 0);
  shape.lineTo(-innerHalfW, springY);
  shape.absellipse(0, springY, innerHalfW, archRise, Math.PI, 0, true, 0);
  shape.lineTo(innerHalfW, 0);
  shape.lineTo(outerHalfW, 0);
  shape.lineTo(outerHalfW, wallTopY);
  shape.lineTo(-outerHalfW, wallTopY);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 36
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createArchTrimGeometry(THREE, innerHalfW, springY, archRise, bandW, depth) {
  const shape = new THREE.Shape();
  shape.absellipse(0, springY, innerHalfW + bandW, archRise + bandW, Math.PI, 0, true, 0);
  shape.absellipse(0, springY, innerHalfW, archRise, 0, Math.PI, false, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 36
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createRotundaDeckGeometry(THREE, spanW, spanL, holeRadius, depth) {
  const hw = spanW * 0.5;
  const hl = spanL * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hl);
  shape.lineTo(hw, -hl);
  shape.lineTo(hw, hl);
  shape.lineTo(-hw, hl);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 52
  });
}

function createDrumCollarGeometry(THREE, innerR, outerR, height, segments = 56) {
  const pts = [
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(innerR + 0.06, 0),
    new THREE.Vector2(innerR, height * 0.24),
    new THREE.Vector2(innerR + 0.12, height * 0.46),
    new THREE.Vector2(innerR - 0.06, height * 0.72),
    new THREE.Vector2(innerR - 0.12, height * 0.90),
    new THREE.Vector2(innerR, height),
    new THREE.Vector2(outerR, height),
    new THREE.Vector2(outerR, 0)
  ];
  return new THREE.LatheGeometry(pts, segments);
}

function createSteppedFrameGeometry(THREE, innerW, innerH, borderW, depth) {
  const hw = innerW * 0.5;
  const hh = innerH * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw - borderW, -hh - borderW);
  shape.lineTo(hw + borderW, -hh - borderW);
  shape.lineTo(hw + borderW, hh + borderW);
  shape.lineTo(-hw - borderW, hh + borderW);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-hw, -hh);
  hole.lineTo(-hw, hh);
  hole.lineTo(hw, hh);
  hole.lineTo(hw, -hh);
  hole.closePath();
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2
  });
}

function createGooseneckArmGeometry(THREE) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08, 0.16),
    new THREE.Vector3(0, 0.12, 0.36),
    new THREE.Vector3(0, 0.03, 0.54)
  ]);
  return new THREE.TubeGeometry(curve, 14, 0.015, 8, false);
}

function createTurnedStanchionGeometry(THREE) {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.142, 0.022),
    new THREE.Vector2(0.108, 0.048),
    new THREE.Vector2(0.056, 0.072),
    new THREE.Vector2(0.032, 0.095),
    new THREE.Vector2(0.024, 0.13),
    new THREE.Vector2(0.019, 0.62),
    new THREE.Vector2(0.038, 0.648),
    new THREE.Vector2(0.042, 0.665),
    new THREE.Vector2(0.022, 0.688),
    new THREE.Vector2(0.044, 0.728),
    new THREE.Vector2(0.041, 0.758),
    new THREE.Vector2(0.018, 0.782),
    new THREE.Vector2(0.003, 0.79)
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createCatenaryRopeGeometry(THREE, x1, y1, x2, y2, sag = 0.15) {
  const pts = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = x1 + (x2 - x1) * t;
    const yBase = y1 + (y2 - y1) * t;
    const droop = 4 * t * (1 - t) * sag;
    pts.push(new THREE.Vector3(x, yBase - droop, 0));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.017, 8, false);
}

function createParapetProfileGeometry(THREE) {
  const pts = [
    new THREE.Vector2(2.88, 0),
    new THREE.Vector2(3.56, 0),
    new THREE.Vector2(3.56, 0.10),
    new THREE.Vector2(3.42, 0.14),
    new THREE.Vector2(3.38, 0.42),
    new THREE.Vector2(3.48, 0.48),
    new THREE.Vector2(3.48, 0.56),
    new THREE.Vector2(2.86, 0.56),
    new THREE.Vector2(2.86, 0.46),
    new THREE.Vector2(2.92, 0.42),
    new THREE.Vector2(2.92, 0)
  ];
  return new THREE.LatheGeometry(pts, 64);
}

function createTurnedPinGeometry(THREE) {
  const pts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.040, 0),
    new THREE.Vector2(0.036, 0.028),
    new THREE.Vector2(0.020, 0.055),
    new THREE.Vector2(0.028, 0.14),
    new THREE.Vector2(0.014, 0.24),
    new THREE.Vector2(0.028, 0.285),
    new THREE.Vector2(0.020, 0.315),
    new THREE.Vector2(0.002, 0.33)
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createFoucaultBobGeometry(THREE) {
  const pts = [
    new THREE.Vector2(0.002, -0.74),
    new THREE.Vector2(0.018, -0.56),
    new THREE.Vector2(0.065, -0.42),
    new THREE.Vector2(0.24, -0.32),
    new THREE.Vector2(0.39, -0.14),
    new THREE.Vector2(0.45, -0.02),
    new THREE.Vector2(0.48, 0.0),
    new THREE.Vector2(0.45, 0.02),
    new THREE.Vector2(0.39, 0.14),
    new THREE.Vector2(0.24, 0.32),
    new THREE.Vector2(0.095, 0.44),
    new THREE.Vector2(0.115, 0.49),
    new THREE.Vector2(0.045, 0.56),
    new THREE.Vector2(0.004, 0.62)
  ];
  return new THREE.LatheGeometry(pts, 36);
}

function createUrnPlanter(THREE, mats, cache) {
  if (!cache.urnGeo) {
    const urnPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.38, 0),
      new THREE.Vector2(0.38, 0.08),
      new THREE.Vector2(0.26, 0.14),
      new THREE.Vector2(0.22, 0.28),
      new THREE.Vector2(0.44, 0.52),
      new THREE.Vector2(0.49, 0.78),
      new THREE.Vector2(0.44, 0.94),
      new THREE.Vector2(0.52, 1.02),
      new THREE.Vector2(0.44, 1.04),
      new THREE.Vector2(0.38, 0.94)
    ];
    cache.urnGeo = new THREE.LatheGeometry(urnPts, 24);
    cache.soilGeo = new THREE.CircleGeometry(0.40, 20);
    cache.collarGeo = new THREE.TorusGeometry(0.46, 0.024, 8, 28);
    cache.trunkMain = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.92, 0),
        new THREE.Vector3(0.06, 1.48, 0.04),
        new THREE.Vector3(-0.04, 2.08, -0.03),
        new THREE.Vector3(0.05, 2.52, 0.02)
      ]),
      12, 0.058, 7, false
    );
    cache.branchA = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 1.65, 0.02),
        new THREE.Vector3(-0.28, 2.05, 0.18),
        new THREE.Vector3(-0.46, 2.32, 0.24)
      ]),
      8, 0.030, 6, false
    );
    cache.branchB = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 1.80, -0.02),
        new THREE.Vector3(0.32, 2.16, -0.16),
        new THREE.Vector3(0.48, 2.42, -0.20)
      ]),
      8, 0.028, 6, false
    );
    cache.leafGeo = new THREE.IcosahedronGeometry(0.36, 1);
  }

  const g = new THREE.Group();
  const ao = new THREE.Mesh(mats.aoUnitPlane, mats.aoCircleMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.014;
  ao.scale.set(1.55, 1.55, 1);

  const urn = new THREE.Mesh(cache.urnGeo, mats.stone);
  const collar = new THREE.Mesh(cache.collarGeo, mats.brass);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.93;
  const soil = new THREE.Mesh(cache.soilGeo, mats.soil);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.96;

  const trunk = new THREE.Mesh(cache.trunkMain, mats.bark);
  const bA = new THREE.Mesh(cache.branchA, mats.bark);
  const bB = new THREE.Mesh(cache.branchB, mats.bark);
  g.add(ao, urn, collar, soil, trunk, bA, bB);

  const puffs = [
    [0.02, 2.74, 0.0, 1.18, 0.88, 1.12],
    [-0.44, 2.42, 0.22, 0.94, 0.72, 0.92],
    [0.46, 2.50, -0.18, 0.96, 0.74, 0.90],
    [-0.22, 2.56, -0.34, 0.86, 0.68, 0.88],
    [0.24, 2.46, 0.34, 0.84, 0.66, 0.86],
    [0.0, 3.04, 0.04, 0.74, 0.56, 0.74]
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pz, sx, sy, sz] = puffs[i];
    const lf = new THREE.Mesh(cache.leafGeo, i % 2 === 0 ? mats.leaf : mats.leafLight);
    lf.position.set(px, py, pz);
    lf.scale.set(sx, sy, sz);
    lf.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    g.add(lf);
  }
  return g;
}

function createMuseumBench(THREE, mats) {
  const g = new THREE.Group();
  const len = 3.1;
  const wid = 1.18;

  const ao = new THREE.Mesh(mats.aoUnitPlane, mats.aoPillMat);
  ao.rotation.order = 'YXZ';
  ao.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
  ao.position.y = 0.015;
  ao.scale.set(len + 1.45, wid + 1.05, 1);
  g.add(ao);

  // Brushed steel architectural sled legs
  for (const lz of [-len * 0.34, len * 0.34]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, 0.045, 0.08), mats.steel);
    runner.position.set(0, 0.0225, lz);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, 0.04, 0.07), mats.steel);
    bar.position.set(0, 0.28, lz);
    for (const sx of [-wid * 0.34, wid * 0.34]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.07), mats.steel);
      leg.position.set(sx, 0.15, lz);
      g.add(leg);
    }
    g.add(runner, bar);
  }

  // Oak plinth deck (textured with assets/bench_oak.jpg + walnut fallback)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.095, len), mats.oak);
  deck.position.y = 0.34;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const brassSkirt = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.025, 0.022, len + 0.025), mats.brass);
  brassSkirt.position.y = 0.388;

  // Tufted cognac-espresso leather seat cushion + rounded bolster edges
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.04, 0.135, len - 0.04), mats.leather);
  cushion.position.y = 0.455;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  const edgeRoll = new THREE.CylinderGeometry(0.067, 0.067, len - 0.04, 12);
  for (const sx of [-(wid - 0.04) * 0.5, (wid - 0.04) * 0.5]) {
    const roll = new THREE.Mesh(edgeRoll, mats.leather);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(sx, 0.455, 0);
    g.add(roll);
  }
  const brassBand = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.045, 0.018, 0.06), mats.brass);
  brassBand.position.set(0, 0.525, 0);

  g.add(deck, brassSkirt, cushion, brassBand);
  return g;
}

function createHaloChandelier(THREE, mats, outerR = 2.05, dropLen = 2.4, bulbCount = 10) {
  const g = new THREE.Group();
  const canopyPts = [
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.14, -0.07),
    new THREE.Vector2(0.26, -0.02),
    new THREE.Vector2(0.28, 0)
  ];
  const canopy = new THREE.Mesh(new THREE.LatheGeometry(canopyPts, 20), mats.brass);
  canopy.position.y = dropLen;
  g.add(canopy);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.048, 12, 48), mats.brass);
  ringOuter.rotation.x = Math.PI / 2;
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.58, 0.032, 10, 36), mats.brass);
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = -0.26;
  g.add(ringOuter, ringInner);

  const wireGeo = new THREE.CylinderGeometry(0.008, 0.008, Math.hypot(outerR, dropLen), 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const wire = new THREE.Mesh(wireGeo, mats.cable);
    wire.position.set(Math.cos(a) * outerR * 0.5, dropLen * 0.5, Math.sin(a) * outerR * 0.5);
    wire.lookAt(Math.cos(a) * outerR, 0, Math.sin(a) * outerR);
    wire.rotateX(Math.PI / 2);
    g.add(wire);
  }

  const bulbGeo = new THREE.SphereGeometry(0.072, 10, 8);
  for (let i = 0; i < bulbCount; i++) {
    const a = (i / bulbCount) * Math.PI * 2;
    const bulb = new THREE.Mesh(bulbGeo, mats.bulb);
    bulb.position.set(Math.cos(a) * outerR, -0.08, Math.sin(a) * outerR);
    g.add(bulb);
  }
  for (let i = 0; i < Math.max(4, Math.floor(bulbCount * 0.6)); i++) {
    const a = (i / Math.max(4, Math.floor(bulbCount * 0.6))) * Math.PI * 2;
    const bulb = new THREE.Mesh(bulbGeo, mats.bulb);
    bulb.scale.setScalar(0.8);
    bulb.position.set(Math.cos(a) * outerR * 0.58, -0.32, Math.sin(a) * outerR * 0.58);
    g.add(bulb);
  }
  return g;
}

function createNorthArmillaryMonument(THREE, mats) {
  const g = new THREE.Group();
  const basePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.48, 0),
    new THREE.Vector2(1.48, 0.22),
    new THREE.Vector2(1.22, 0.34),
    new THREE.Vector2(1.08, 1.32),
    new THREE.Vector2(1.28, 1.46),
    new THREE.Vector2(1.28, 1.62),
    new THREE.Vector2(0.01, 1.62)
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(basePts, 36), mats.stone);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.04, 10, 42), mats.brass);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.62;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 16), mats.darkBrass);
  stem.position.y = 1.98;
  g.add(plinth, trim, stem);

  const defaultTiltRad = (23.4 * Math.PI) / 180;
  const ringMats = {
    meridian: mats.brass.clone(),
    equator: mats.brass.clone(),
    ecliptic: mats.brass.clone(),
    colure: mats.brass.clone()
  };

  // Outer stationary meridian frame resting on the pedestal stem
  const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.048, 12, 56), ringMats.meridian);
  meridianRing.position.y = 3.55;
  g.add(meridianRing);

  const tiltPivot = new THREE.Group();
  tiltPivot.position.y = 3.55;
  tiltPivot.rotation.z = -defaultTiltRad;

  const rotor = new THREE.Group();
  const equatorRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.036, 12, 56), ringMats.equator);
  equatorRing.rotation.set(Math.PI / 2, 0, 0);

  const colureRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.028, 12, 56), ringMats.colure);
  colureRing.rotation.set(0, Math.PI / 2, 0);

  const eclipticRing = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.034, 12, 56), ringMats.ecliptic);
  eclipticRing.rotation.set(Math.PI / 2, 0, defaultTiltRad);

  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.74, 10), mats.darkBrass);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), mats.bulb);

  rotor.add(equatorRing, colureRing, eclipticRing, axis, sun);
  tiltPivot.add(rotor);
  g.add(tiltPivot);

  const ringMeshes = [meridianRing, equatorRing, eclipticRing, colureRing];
  g.userData.tiltPivot = tiltPivot;
  g.userData.rotor = rotor;
  g.userData.ringMats = ringMats;
  g.userData.eclipticRing = eclipticRing;
  g.userData.pickables = [plinth, trim, stem, axis, sun, ...ringMeshes];
  return g;
}

/**
 * Computes symmetric grouped gallery chambers flanking the monumental Central Celestial Rotunda (z = 0).
 * For 25 scientists per wing: 3 South chambers (12) + 1 Rotunda Hero Niche + 3 North chambers (12).
 */
function computeMuseumLayout(maxPerWall) {
  const rotundaHalfZ = 8.4;
  const pitch = 3.50;
  const endPad = 2.55;
  const vestibuleDepth = 3.4;
  const perChamber = 4;

  const hasCenterHero = maxPerWall % 2 === 1;
  const halfCount = Math.floor(maxPerWall / 2);

  const splitWing = (n) => {
    const groups = [];
    let rem = n;
    while (rem > 0) {
      const sz = rem > perChamber ? perChamber : rem;
      groups.push(sz);
      rem -= sz;
    }
    return groups;
  };

  const wingSizes = splitWing(halfCount);
  const chambers = [];
  const portalSet = new Set([-rotundaHalfZ, rotundaHalfZ]);
  const northSlots = [];
  const southSlots = [];

  let cursor = rotundaHalfZ;
  for (let i = 0; i < wingSizes.length; i++) {
    const sz = wingSizes[i];
    const span = (sz - 1) * pitch + endPad * 2;
    const zNear = cursor;
    const zFar = cursor + span;
    const zCenter = (zNear + zFar) * 0.5;
    chambers.push({ side: 1, index: i, zNear, zFar, zCenter, span, count: sz });
    chambers.push({ side: -1, index: i, zNear: -zFar, zFar: -zNear, zCenter: -zCenter, span, count: sz });
    portalSet.add(Number(zFar.toFixed(3)));
    portalSet.add(Number((-zFar).toFixed(3)));

    for (let k = 0; k < sz; k++) {
      const d = zNear + endPad + k * pitch;
      southSlots.push(d);
      northSlots.push(-d);
    }
    cursor = zFar;
  }

  // Ordered South (+z) -> Rotunda (0) -> North (-z)
  southSlots.sort((a, b) => b - a);
  northSlots.sort((a, b) => b - a);
  const slotZs = hasCenterHero ? [...southSlots, 0, ...northSlots] : [...southSlots, ...northSlots];
  const portalZs = [...portalSet].sort((a, b) => a - b);
  const halfL = cursor + vestibuleDepth;
  const hallL = halfL * 2;

  return {
    hallW: 22.0,
    hallH: 10.8,
    hallL,
    halfL,
    rotundaHalfZ,
    hasCenterHero,
    slotZs,
    chambers,
    portalZs,
    walkZMax: halfL - 1.9,
    entranceZ: Math.min(halfL - 2.0, (slotZs[0] ?? (halfL - 5.2)) + 3.35)
  };
}

/**
 * Builds rich, recognizable, animated 3D miniature scientific artifacts resting on a dark-brass riser disk.
 */
function createMiniatureExhibit(THREE, sc, brassMat, accentMat, glassMat, darkBrassMat) {
  const g = new THREE.Group();
  const motif = sc.motif || 'atom';
  const animatedParts = [];

  const riserMat = darkBrassMat || brassMat;
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.235, 0.032, 24), riserMat);
  riser.position.y = 0.016;
  const riserLip = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.008, 8, 28), brassMat);
  riserLip.rotation.x = Math.PI / 2;
  riserLip.position.y = 0.032;
  g.add(riser, riserLip);

  const glowMatOf = (hex, intensity = 1.5, opacity = 1) => new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.2,
    transparent: opacity < 1,
    opacity
  });

  if (motif === 'optics') {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.34, 3), glassMat);
    prism.position.y = 0.24;
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.014, 3), brassMat);
    capTop.position.y = 0.415;
    const capBot = capTop.clone();
    capBot.position.y = 0.065;
    const prismGrp = new THREE.Group();
    prismGrp.add(prism, capTop, capBot);
    const whiteBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.23, 8), glowMatOf(0xfffaf0, 1.8));
    whiteBeam.rotation.z = Math.PI / 2;
    whiteBeam.position.set(-0.19, 0.24, 0);
    g.add(prismGrp, whiteBeam);
    const rainbow = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7];
    rainbow.forEach((col, i) => {
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 8), glowMatOf(col, 1.7));
      ray.rotation.z = Math.PI / 2 + (i - 2) * 0.14;
      ray.position.set(0.19, 0.24 + (i - 2) * 0.034, 0);
      g.add(ray);
    });
    animatedParts.push((dt) => { prismGrp.rotation.y += dt * 0.45; });
  } else if (motif === 'gears') {
    const makeGear = (r, teeth, mat) => {
      const gg = new THREE.Group();
      gg.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 10, 24), mat));
      gg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.042, 12), riserMat).rotateX(Math.PI / 2));
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.044, 0.036), mat);
        tooth.position.set(Math.cos(a) * (r + 0.022), Math.sin(a) * (r + 0.022), 0);
        tooth.rotation.z = a;
        gg.add(tooth);
      }
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.86, 0.018, 0.022), mat);
        spoke.rotation.z = (s * Math.PI) / 3;
        gg.add(spoke);
      }
      return gg;
    };
    const g1 = makeGear(0.15, 12, brassMat);
    g1.position.set(-0.10, 0.27, 0);
    const g2 = makeGear(0.105, 8, accentMat);
    g2.position.set(0.155, 0.34, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 10), riserMat);
    post.position.set(-0.10, 0.14, -0.03);
    g.add(post, g1, g2);
    animatedParts.push((dt) => { g1.rotation.z += dt * 1.1; g2.rotation.z -= dt * 1.65; });
  } else if (motif === 'blackhole') {
    const bhCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0x020306 })
    );
    bhCore.position.y = 0.28;
    const disk = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.028, 10, 36), glowMatOf(0xf59e0b, 1.55, 0.88));
    disk.position.y = 0.28;
    disk.rotation.x = Math.PI / 2 - 0.35;
    disk.scale.z = 0.32;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 32), glowMatOf(0xfef3c7, 1.9));
    innerRing.position.y = 0.28;
    innerRing.rotation.x = Math.PI / 2 - 0.35;
    const jetMat = glowMatOf(0x7dd3fc, 1.75, 0.62);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.024, 0.46, 10), jetMat);
    jet.position.y = 0.28;
    jet.rotation.z = -0.35;
    g.add(bhCore, disk, innerRing, jet);
    animatedParts.push((dt, t) => {
      disk.rotation.z += dt * 2.1;
      innerRing.rotation.z -= dt * 3.0;
      jetMat.opacity = 0.44 + Math.sin(t * 4.8) * 0.18;
    });
  } else if (motif === 'tesla') {
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xc87533, roughness: 0.24, metalness: 0.9 });
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.30, 18), copperMat);
    coil.position.y = 0.19;
    for (let i = 0; i < 6; i++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.072 - i * 0.0014, 0.008, 6, 20), brassMat);
      turn.rotation.x = Math.PI / 2;
      turn.position.y = 0.08 + i * 0.044;
      g.add(turn);
    }
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.034, 14, 28), brassMat);
    toroid.rotation.x = Math.PI / 2;
    toroid.position.y = 0.37;
    const sparkMat = glowMatOf(0x38bdf8, 2.0, 0.85);
    const spark = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.009, 6, 24), sparkMat);
    spark.position.y = 0.37;
    g.add(coil, toroid, spark);
    animatedParts.push((_dt, t) => {
      spark.rotation.x = t * 4.2;
      spark.rotation.y = t * 3.1;
      sparkMat.opacity = 0.42 + Math.abs(Math.sin(t * 10.5)) * 0.56;
    });
  } else if (motif === 'magnet') {
    // True curved U-shaped horseshoe magnet via TubeGeometry
    const curveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.135, 0.34, 0),
      new THREE.Vector3(-0.135, 0.18, 0),
      new THREE.Vector3(-0.08, 0.105, 0),
      new THREE.Vector3(0, 0.09, 0)
    ]);
    const curveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.09, 0),
      new THREE.Vector3(0.08, 0.105, 0),
      new THREE.Vector3(0.135, 0.18, 0),
      new THREE.Vector3(0.135, 0.34, 0)
    ]);
    const magN = new THREE.Mesh(new THREE.TubeGeometry(curveL, 16, 0.032, 10, false), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.28 }));
    const magS = new THREE.Mesh(new THREE.TubeGeometry(curveR, 16, 0.032, 10, false), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.28 }));
    for (const sx of [-0.135, 0.135]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.045, 12), brassMat);
      tip.position.set(sx, 0.36, 0);
      g.add(tip);
    }
    const coilLoop = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.015, 10, 26), accentMat);
    coilLoop.position.set(0, 0.29, 0);
    g.add(magN, magS, coilLoop);
    animatedParts.push((dt) => { coilLoop.rotation.y += dt * 2.4; });
  } else if (motif === 'dna') {
    const helix = new THREE.Group();
    helix.position.y = 0.27;
    const matA = glowMatOf(0x34d399, 1.35);
    const matB = glowMatOf(0xf59e0b, 1.35);
    const ptsA = [];
    const ptsB = [];
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.56;
      const y = i * 0.037;
      const r = 0.105;
      ptsA.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      ptsB.push(new THREE.Vector3(-Math.cos(a) * r, y, -Math.sin(a) * r));
      if (Math.abs(i) <= 4) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, r * 2, 6), brassMat);
        bar.position.y = y;
        bar.rotation.z = Math.PI / 2;
        bar.rotation.y = -a;
        helix.add(bar);
      }
    }
    helix.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 24, 0.014, 8, false), matA),
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 24, 0.014, 8, false), matB)
    );
    g.add(helix);
    animatedParts.push((dt) => { helix.rotation.y += dt * 1.35; });
  } else if (motif === 'pendulum') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10), brassMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.44;
    for (const sx of [-0.145, 0.145]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.020, 0.42, 10), brassMat);
      leg.position.set(sx, 0.23, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassMat);
      cap.position.set(sx, 0.44, 0);
      g.add(leg, cap);
    }
    const piv = new THREE.Group();
    piv.position.y = 0.43;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 6), brassMat);
    rod.position.y = -0.14;
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), accentMat);
    bob.position.y = -0.29;
    piv.add(rod, bob);
    g.add(bar, piv);
    animatedParts.push((_dt, t) => { piv.rotation.z = Math.sin(t * 2.8) * 0.46; });
  } else if (motif === 'wave') {
    if (sc.id === 'mimar-sinan') {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.11, 24), riserMat);
      drum.position.y = 0.09;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.192, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
      dome.position.y = 0.145;
      const alem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.010, 0.10, 8), brassMat);
      alem.position.y = 0.38;
      const pulseMat = glowMatOf(0xfbbf24, 1.7, 0.8);
      const pulse = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.010, 8, 28), pulseMat);
      pulse.rotation.x = Math.PI / 2;
      pulse.position.y = 0.19;
      g.add(drum, dome, alem, pulse);
      animatedParts.push((_dt, t) => {
        const ph = (t * 0.72) % 1;
        const s = 0.65 + ph * 0.88;
        pulse.scale.set(s, s, 1);
        pulseMat.opacity = (1 - ph) * 0.85;
      });
    } else {
      const beads = [];
      for (let i = 0; i < 9; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), i % 2 === 0 ? accentMat : brassMat);
        b.position.set(-0.20 + i * 0.05, 0.26, 0);
        g.add(b);
        beads.push(b);
      }
      animatedParts.push((_dt, t) => {
        beads.forEach((b, i) => { b.position.y = 0.26 + Math.sin(t * 3.6 + i * 0.72) * 0.09; });
      });
    }
  } else if (motif === 'atom' || motif === 'relativity') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), accentMat);
    core.position.y = 0.28;
    const eMat = glowMatOf(0x7dd3fc, 1.85);
    const orbits = [];
    for (let i = 0; i < 3; i++) {
      const og = new THREE.Group();
      og.position.y = 0.28;
      og.rotation.set(i * 0.85, i * 1.1, 0.4);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.009, 8, 32), brassMat);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), eMat);
      e.position.x = 0.195;
      og.add(ring, e);
      g.add(og);
      orbits.push(og);
    }
    g.add(core);
    animatedParts.push((dt) => {
      orbits.forEach((o, i) => { o.rotation.z += dt * (1.7 + i * 0.55); });
    });
  } else if (motif === 'buoyancy') {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.34, 24),
      new THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.36, roughness: 0.08, clearcoat: 1.0 })
        : new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.36, roughness: 0.1 })
    );
    tank.position.y = 0.21;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.011, 8, 28), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.38;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 14), brassMat);
    sphere.position.y = 0.27;
    g.add(tank, rim, sphere);
    animatedParts.push((_dt, t) => { sphere.position.y = 0.265 + Math.sin(t * 2.3) * 0.038; });
  } else if (motif === 'astrolabe' || motif === 'orbit' || motif === 'globe') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.11, 10), riserMat);
    stem.position.y = 0.08;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.015, 10, 32), brassMat);
    r1.position.y = 0.295;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.011, 8, 28), brassMat);
    r2.position.y = 0.295;
    r2.rotation.set(0.42, Math.PI / 2, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), accentMat);
    orb.position.y = 0.295;
    const planetPivot = new THREE.Group();
    planetPivot.position.y = 0.295;
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), glowMatOf(0x38bdf8, 1.7));
    planet.position.x = 0.195;
    planetPivot.add(planet);
    g.add(stem, r1, r2, orb, planetPivot);
    animatedParts.push((dt) => {
      r1.rotation.y += dt * 0.65;
      r2.rotation.z -= dt * 0.42;
      planetPivot.rotation.y += dt * 1.85;
    });
  } else {
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.165, 0), brassMat);
    oct.position.y = 0.28;
    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.008, 8, 28), accentMat);
    wire.position.y = 0.28;
    wire.rotation.x = Math.PI / 3;
    g.add(oct, wire);
    animatedParts.push((dt) => { oct.rotation.y += dt * 1.0; oct.rotation.x += dt * 0.38; wire.rotation.z -= dt * 0.65; });
  }

  g.userData.updateExhibit = (dt, t) => {
    for (const fn of animatedParts) fn(dt, t);
  };
  return g;
}

export function createMuseumInterior3D({ hostEl, getSims, onSelectSim, onExit, onOpenTua }) {
  let openState = false;
  let webglReady = false;
  let animId = 0;

  let overlayEl = null;
  let canvasEl = null;
  let cardEl = null;
  let nearEl = null;
  let searchEl = null;
  let searchListEl = null;
  let minimapCanvas = null;
  let passportPanelEl = null;
  let toastEl = null;
  let questRadarEl = null;
  let restoreHudBtn = null;
  let inspectModalEl = null;
  let inspectCanvasEl = null;
  let inspectTitleEl = null;
  let inspectSubEl = null;
  let inspectAutoBtn = null;

  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let postComposer = null;
  let museumGameEnhancer = null;
  let museumStepAccum = 0;
  let skylightRef = null;
  let deviceProfileRef = null;
  let activeSpotLimit = 3;
  let envRT = null;
  let raycaster = null;
  let clock = null;
  let shadowRefreshAccum = 0;
  let wasNearRotunda = true;
  let minimapDrawAccum = 0;
  let minimapDirty = true;
  let nearTextEl = null;
  let lastNearShow = null;
  let lastNearText = '';
  let isDisposed = false;

  const exhibitNodes = [];
  const pickMeshes = [];
  const optionalLoadedTextures = [];
  const portalColliders = [];
  const columnColliders = [];
  const benchColliders = [];
  const pooledSpots = [];
  const portraitTexturePool = createCanvasTexturePool(128);
  let activeIndex = -1;
  let nearbyIndex = -1;
  let nearbySpecial = null;
  let rotundaCrown = null;
  let northArmillaryRotor = null;
  let northArmillaryTiltPivot = null;
  let northArmillaryEcliptic = null;
  let armillaryRingMats = null;
  const armillaryPickMeshes = [];
  let armillaryWorldZ = -56.55;
  let armillaryTiltDeg = 23.4;
  let armillarySpeedMult = 1;
  let armillarySelectedRing = null;
  let armillaryCardEl = null;
  let armillaryOpen = false;
  let foucaultPivot = null;
  let celestialDomeMat = null;
  let dustMotes = null;
  const foucaultPinMats = [];
  const foucaultPickMeshes = [];
  let foucaultPendLen = 17.0;
  let foucaultSwingPhase = 0;
  let foucaultPrecession = 0;
  let foucaultLatDeg = 41;
  let foucaultSpeedMult = 1;
  let foucaultCardEl = null;
  let foucaultOpen = false;
  let lastFoucaultUiAt = 0;
  let influenceArcsGroup = null;
  let influenceArcEntries = [];
  let influenceArcsEnabled = true;
  let hoveredInfluenceIdx = -1;

  // Interactive Features State
  let activeDiscipline = 'all';
  let guidedTourActive = false;
  let guidedTourTimer = null;
  let cleanHudActive = false;
  let questRadarActive = false;
  let lastRadarKey = '';
  let inspectState = null;

  const getDefaultQualityMode = () => {
    const prof = detectDevicePerfProfile();
    if (prof.isSmartboard || prof.isPhone) return 'board';
    if (prof.isTablet) return 'balanced';
    return 'high';
  };
  const qualityStorage = createVersionedStorage(QUALITY_STORAGE_KEY, {
    version: 1,
    fallback: getDefaultQualityMode,
    migrate: (raw) => (MUSEUM_QUALITY_PRESETS[raw] ? raw : getDefaultQualityMode())
  });
  let qualityMode = qualityStorage.read();

  const ambientStorage = createVersionedStorage(AMBIENT_STORAGE_KEY, {
    version: 1,
    fallback: () => false,
    migrate: (raw) => (typeof raw === 'boolean' ? raw : false)
  });
  let ambientEnabled = Boolean(ambientStorage.read());
  let ambientNodes = null;
  let ambientSuspendTimer = null;

  // Natural Turkish Audio Guide State
  let audioEl = null;
  let audioVoice = 'emel'; // 'emel' | 'ahmet'
  let audioRateIdx = 1; // 0: 0.85, 1: 1.0, 2: 1.15
  const AUDIO_RATES = [0.85, 1.0, 1.15];
  let isSpeaking = false;
  let speakingScientistId = null;

  // Museum Passport & Treasure Quests State (versioned cached storage)
  const passportStorage = createVersionedStorage(PASSPORT_STORAGE_KEY, {
    version: 1,
    fallback: () => ({ visited: [], solvedQuests: [], currentQuestIdx: 0 }),
    migrate: (raw) => ({
      visited: Array.isArray(raw?.visited) ? raw.visited : [],
      solvedQuests: Array.isArray(raw?.solvedQuests) ? raw.solvedQuests : [],
      currentQuestIdx: Number.isInteger(raw?.currentQuestIdx) ? raw.currentQuestIdx : 0
    })
  });
  const loadPassport = () => {
    const raw = passportStorage.read();
    return {
      visited: new Set(Array.isArray(raw?.visited) ? raw.visited : []),
      solvedQuests: new Set(Array.isArray(raw?.solvedQuests) ? raw.solvedQuests : []),
      currentQuestIdx: Number.isInteger(raw?.currentQuestIdx) ? raw.currentQuestIdx : 0
    };
  };
  const passport = loadPassport();
  const savePassport = () => {
    passportStorage.write({
      visited: [...passport.visited],
      solvedQuests: [...passport.solvedQuests],
      currentQuestIdx: passport.currentQuestIdx
    });
  };

  const tiCount = SCIENCE_MUSEUM_SCIENTISTS.filter((s) => s.origin === 'turk-islam').length;
  const wCount = SCIENCE_MUSEUM_SCIENTISTS.filter((s) => s.origin === 'world').length;
  const maxPerWall = Math.max(tiCount, wCount, 1);
  const museumLayout = computeMuseumLayout(maxPerWall);
  const hallL = museumLayout.hallL;
  const walkZMax = museumLayout.walkZMax;
  const entranceZ = museumLayout.entranceZ;

  const camState = {
    x: 0,
    y: 2.05,
    z: entranceZ,
    yaw: 0,
    pitch: 0.02,
    keys: new Set(),
    virtualKeys: new Set(),
    dragging: false,
    lastX: 0,
    lastY: 0,
    ptrDownX: 0,
    ptrDownY: 0,
    ptrMoved: false,
    tween: null
  };

  // ── Natural Turkish Audio Guide Engine (Edge Neural MP3 + Web Speech Fallback) ──
  function updateAudioButtonUI() {
    if (!overlayEl) return;
    const playBtn = overlayEl.querySelector('#btnMuseumSpeak');
    const voiceBtn = overlayEl.querySelector('#btnMuseumVoice');
    const rateBtn = overlayEl.querySelector('#btnMuseumRate');
    const tourBtn = overlayEl.querySelector('#btnMuseumTour');
    if (playBtn) {
      playBtn.classList.toggle('playing', isSpeaking);
      playBtn.innerHTML = isSpeaking ? `${MUSEUM_UI_ICONS.pause}Rehberi Durdur` : `${MUSEUM_UI_ICONS.volume}Rehberi Dinle`;
    }
    if (voiceBtn) {
      voiceBtn.textContent = audioVoice === 'emel' ? 'Ekin (Doğal)' : 'Ahmet (Doğal)';
    }
    if (rateBtn) {
      rateBtn.textContent = `${AUDIO_RATES[audioRateIdx]}×`;
    }
    if (tourBtn) {
      tourBtn.classList.toggle('active', guidedTourActive);
      tourBtn.textContent = guidedTourActive ? '⏹ Turu Durdur' : '▶ Rehberli Tur';
    }
    syncAmbientGain();
  }

  function stopAudio(cancelTour = false) {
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
    speakingScientistId = null;
    if (cancelTour) {
      guidedTourActive = false;
      if (guidedTourTimer) { clearTimeout(guidedTourTimer); guidedTourTimer = null; }
    }
    updateAudioButtonUI();
  }

  function speakScientist(sc, onDone = null) {
    stopAudio(false);
    if (!sc) return;
    isSpeaking = true;
    speakingScientistId = sc.id;
    updateAudioButtonUI();

    const finish = () => {
      if (speakingScientistId !== sc.id) return;
      isSpeaking = false;
      speakingScientistId = null;
      updateAudioButtonUI();
      if (typeof onDone === 'function') onDone();
    };

    const fallbackWebSpeech = () => {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        finish();
        return;
      }
      try {
        const cleanName = sc.name.replace(/\s*\([^)]+\)/g, '').trim();
        const spoken = toSpokenTurkish(`${cleanName}. ${sc.field}. ${sc.summary} Ünlü sözü: ${sc.quote}`);
        const utt = new SpeechSynthesisUtterance(spoken);
        const best = pickBestTurkishVoice();
        if (best) utt.voice = best;
        utt.lang = 'tr-TR';
        utt.rate = AUDIO_RATES[audioRateIdx];
        utt.onend = finish;
        utt.onerror = finish;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utt);
      } catch (_) {
        finish();
      }
    };

    // Primary: Play pre-generated studio-quality Microsoft Edge Neural MP3 (Emel / Ahmet)
    try {
      if (!audioEl) audioEl = new Audio();
      audioEl.src = resolveMuseumAudioUrl(audioVoice, sc.id);
      audioEl.playbackRate = AUDIO_RATES[audioRateIdx];
      audioEl.onended = finish;
      audioEl.onerror = () => fallbackWebSpeech();
      const p = audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => fallbackWebSpeech());
      }
    } catch (_) {
      fallbackWebSpeech();
    }
  }

  function scheduleNextTourStop() {
    if (!guidedTourActive || !openState) return;
    if (guidedTourTimer) clearTimeout(guidedTourTimer);
    guidedTourTimer = setTimeout(() => {
      if (!guidedTourActive || !openState) return;
      const total = SCIENCE_MUSEUM_SCIENTISTS.length;
      const next = activeIndex < 0 ? 0 : (activeIndex + 1) % total;
      focusExhibit(next, { fromTour: true });
      const sc = SCIENCE_MUSEUM_SCIENTISTS[next];
      if (sc) {
        speakScientist(sc, () => {
          if (guidedTourActive) scheduleNextTourStop();
        });
      }
    }, 1150);
  }

  function toggleGuidedTour() {
    if (guidedTourActive) {
      stopAudio(true);
      showToast('Rehberli tur durduruldu.');
      return;
    }
    guidedTourActive = true;
    updateAudioButtonUI();
    const startIdx = activeIndex >= 0 ? activeIndex : 0;
    focusExhibit(startIdx, { fromTour: true });
    const sc = SCIENCE_MUSEUM_SCIENTISTS[startIdx];
    showToast(`🎧 Rehberli Tur Başladı (${audioVoice === 'emel' ? 'Ekin' : 'Ahmet'} Doğal Ses)`);
    if (sc) {
      speakScientist(sc, () => {
        if (guidedTourActive) scheduleNextTourStop();
      });
    }
  }

  // ── Toast & Passport / Quest System ──
  let toastTimeout = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('open');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl?.classList.remove('open'), 3400);
  }

  function getPassportRank(count) {
    if (count >= 45) return 'Bilim Tarihçisi';
    if (count >= 25) return 'Müze Küratörü';
    if (count >= 10) return 'Bilim Yolcusu';
    return 'Çırak Kaşif';
  }

  function getActiveQuest() {
    if (!MUSEUM_TREASURE_QUESTS.length) return null;
    const total = MUSEUM_TREASURE_QUESTS.length;
    for (let off = 0; off < total; off++) {
      const idx = (passport.currentQuestIdx + off) % total;
      const q = MUSEUM_TREASURE_QUESTS[idx];
      if (!passport.solvedQuests.has(q.id)) {
        passport.currentQuestIdx = idx;
        return q;
      }
    }
    return null;
  }

  function setActiveWing(wingId) {
    minimapDirty = true;
    if (!overlayEl) return;
    overlayEl.querySelectorAll('.m3d-wing').forEach((b) => {
      b.classList.toggle('active', Boolean(wingId) && b.dataset.wing === wingId);
    });
  }

  function getQuestProximityInfo(activeQ) {
    if (!activeQ) return null;
    const tIdx = SCIENTIST_INDEX_BY_ID.has(activeQ.targetId) ? SCIENTIST_INDEX_BY_ID.get(activeQ.targetId) : -1;
    const tNode = tIdx >= 0 ? exhibitNodes[tIdx] : null;
    if (!tNode) return null;
    const dist = Math.hypot(camState.x - tNode.worldPos.x, camState.z - tNode.worldPos.z);
    const pct = Math.max(8, Math.min(100, Math.round((1 - Math.min(dist, 92) / 92) * 100)));
    const wingShort = tNode.side < 0 ? 'Sol Kanat' : 'Sağ Kanat';
    let label = 'Çok Soğuk';
    let tone = 'cold';
    if (dist <= 6.8) { label = 'Çok Sıcak! Yanındasın'; tone = 'found'; }
    else if (dist <= 15) { label = 'Sıcak'; tone = 'hot'; }
    else if (dist <= 30) { label = 'Ilık'; tone = 'warm'; }
    else if (dist <= 52) { label = 'Serin'; tone = 'cool'; }
    return { dist, pct, wingShort, label, tone, node: tNode };
  }

  function updateQuestRadarUI(force = false) {
    const activeQ = getActiveQuest();
    const info = activeQ ? getQuestProximityInfo(activeQ) : null;
    const showFloat = Boolean(questRadarActive && info && !cleanHudActive);
    const key = showFloat ? `${info.tone}:${info.wingShort}:${Math.round(info.pct / 4)}` : 'off';
    if (questRadarEl && (force || key !== lastRadarKey)) {
      lastRadarKey = key;
      questRadarEl.classList.toggle('open', showFloat);
      questRadarEl.dataset.tone = info?.tone || 'cold';
      questRadarEl.setAttribute('aria-hidden', String(!showFloat));
      if (showFloat) {
        const lbl = questRadarEl.querySelector('.m3d-radar-lbl');
        const fill = questRadarEl.querySelector('.m3d-radar-bar span');
        if (lbl) lbl.textContent = `${info.wingShort} · ${info.label}`;
        if (fill) fill.style.width = `${info.pct}%`;
      }
    }
    if (passportPanelEl?.classList.contains('open') && info) {
      const pLbl = passportPanelEl.querySelector('#m3dPassRadarText');
      const pFill = passportPanelEl.querySelector('#m3dPassRadarFill');
      if (pLbl) pLbl.textContent = `${info.wingShort} · ${info.label}`;
      if (pFill) {
        pFill.style.width = `${info.pct}%`;
        pFill.dataset.tone = info.tone;
      }
    }
  }

  function updateCleanHudUI() {
    if (!overlayEl) return;
    overlayEl.classList.toggle('m3d-clean-hud', cleanHudActive);
    const btn = overlayEl.querySelector('#btnMuseumCleanHud');
    if (btn) btn.setAttribute('aria-pressed', String(cleanHudActive));
    if (restoreHudBtn) restoreHudBtn.setAttribute('aria-hidden', String(!cleanHudActive));
    updateQuestRadarUI(true);
  }

  function toggleCleanHud(force = null) {
    cleanHudActive = typeof force === 'boolean' ? force : !cleanHudActive;
    updateCleanHudUI();
  }

  function updateQualityUI() {
    const btn = overlayEl?.querySelector('#btnMuseumQuality');
    const preset = MUSEUM_QUALITY_PRESETS[qualityMode] || MUSEUM_QUALITY_PRESETS.balanced;
    if (btn) {
      btn.innerHTML = `${MUSEUM_UI_ICONS.sliders}${escapeHtml(preset.label)}`;
      btn.title = `Görüntü Kalitesi: ${preset.label} (${preset.desc}) — Değiştirmek için tıkla`;
    }
  }

  function applyQualityMode(nextMode, { persist = true, notify = false } = {}) {
    qualityMode = MUSEUM_QUALITY_PRESETS[nextMode] ? nextMode : 'balanced';
    if (persist) {
      qualityStorage.write(qualityMode);
      setShared3DQualityMode(qualityMode);
    }
    const preset = MUSEUM_QUALITY_PRESETS[qualityMode];
    activeSpotLimit = deviceProfileRef?.isPhone ? 0 : preset.spots;

    if (renderer && camera && scene) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxDpr));
      renderer.shadowMap.enabled = preset.shadows;
      if (skylightRef) skylightRef.castShadow = preset.shadows;
      if (preset.shadows) renderer.shadowMap.needsUpdate = true;
      if (dustMotes) dustMotes.visible = preset.dust;

      if (preset.bloom && !postComposer && renderer.capabilities?.isWebGL2 && THREE?.HalfFloatType) {
        try {
          postComposer = createCityPostComposer(THREE, renderer, scene, camera);
          postComposer.setLightingMode('day');
        } catch (_) {
          postComposer = null;
        }
      } else if (!preset.bloom && postComposer) {
        postComposer.dispose?.();
        postComposer = null;
      }
      handleResize();
    }

    for (let i = activeSpotLimit; i < pooledSpots.length; i++) {
      pooledSpots[i].light.visible = false;
      pooledSpots[i].assigned = -1;
    }
    updateQualityUI();
    if (notify) showToast(`⚙ Görüntü kalitesi: ${preset.label} — ${preset.desc}`);
  }

  function closeArtifactInspector() {
    if (inspectState) {
      if (inspectState.rafId) cancelAnimationFrame(inspectState.rafId);
      inspectState.cleanup?.();
      inspectState.scene?.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
            m[k]?.dispose?.();
          }
          m.dispose?.();
        });
      });
      inspectState.renderer?.dispose?.();
      inspectState.renderer?.forceContextLoss?.();
      inspectState = null;
    }
    if (inspectModalEl) {
      inspectModalEl.classList.remove('open');
      inspectModalEl.setAttribute('aria-hidden', 'true');
    }
  }

  function openArtifactInspector(sc) {
    if (!sc || !THREE || !inspectModalEl || !inspectCanvasEl) return;
    closeArtifactInspector();
    if (inspectTitleEl) inspectTitleEl.textContent = sc.name;
    if (inspectSubEl) inspectSubEl.textContent = sc.highlight || sc.field;
    inspectModalEl.classList.add('open');
    inspectModalEl.setAttribute('aria-hidden', 'false');

    let iRenderer = null;
    try {
      iRenderer = new THREE.WebGLRenderer({ canvas: inspectCanvasEl, antialias: !deviceProfileRef?.isPhone, alpha: true, powerPreference: 'high-performance' });
    } catch (_) {
      closeArtifactInspector();
      showToast('Bu cihazda yakın inceleme başlatılamadı.');
      return;
    }
    iRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 1.5));
    if (THREE.SRGBColorSpace) iRenderer.outputColorSpace = THREE.SRGBColorSpace;
    iRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    iRenderer.toneMappingExposure = 0.84;

    const iScene = new THREE.Scene();
    const iCam = new THREE.PerspectiveCamera(38, 16 / 10, 0.08, 24);
    iScene.add(new THREE.HemisphereLight(0xfcf6ec, 0x3b3530, 0.72));
    const key = new THREE.DirectionalLight(0xfff7e8, 1.18);
    key.position.set(2.8, 3.8, 3.4);
    const rim = new THREE.DirectionalLight(0xcbe0f7, 0.52);
    rim.position.set(-3.0, 2.2, -2.6);
    const fill = new THREE.DirectionalLight(0xf5e5c8, 0.38);
    fill.position.set(-1.8, -0.8, 2.2);
    iScene.add(key, rim, fill);

    const isTI = sc.origin === 'turk-islam';
    const accentHex = isTI ? 0xeab308 : 0x38bdf8;
    const iBrass = new THREE.MeshStandardMaterial({ color: 0xe0be6f, roughness: 0.28, metalness: 0.88 });
    const iDarkBrass = new THREE.MeshStandardMaterial({ color: 0x4f402a, roughness: 0.42, metalness: 0.78 });
    const iAccent = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.42, roughness: 0.24, metalness: 0.62 });
    const iGlass = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.06, metalness: 0.04, transparent: true, opacity: 0.34, clearcoat: 1.0 })
      : new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.34 });

    const pivot = new THREE.Group();
    const stageBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.76, 0.12, 48),
      new THREE.MeshStandardMaterial({ color: 0x221f1e, roughness: 0.46, metalness: 0.24 })
    );
    stageBase.position.y = -0.06;
    const stageRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.018, 10, 48), iBrass);
    stageRim.rotation.x = Math.PI / 2;
    const artifact = createMiniatureExhibit(THREE, sc, iBrass, iAccent, iGlass, iDarkBrass);
    artifact.scale.setScalar(2.45);
    pivot.add(stageBase, stageRim, artifact);
    pivot.position.y = -0.58;
    iScene.add(pivot);
    upgradeMuseumArtifactWithGLB(THREE, artifact, sc, () => Boolean(inspectState && inspectState.scene === iScene), false);

    const state = {
      renderer: iRenderer,
      scene: iScene,
      camera: iCam,
      pivot,
      artifact,
      clock: new THREE.Clock(),
      rafId: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      yaw: 0.42,
      pitch: 0.32,
      dist: 2.35,
      autoRotate: true,
      cleanup: null
    };
    inspectState = state;
    if (inspectAutoBtn) inspectAutoBtn.innerHTML = `${MUSEUM_UI_ICONS.pause}Döndürmeyi Duraklat`;

    const resizeInspector = () => {
      const rect = inspectCanvasEl.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      iCam.aspect = w / h;
      iCam.updateProjectionMatrix();
      iRenderer.setSize(w, h, false);
    };
    resizeInspector();

    const onDown = (ev) => {
      ev.stopPropagation();
      state.dragging = true;
      state.lastX = ev.clientX;
      state.lastY = ev.clientY;
      inspectCanvasEl.setPointerCapture?.(ev.pointerId);
    };
    const onMove = (ev) => {
      if (!state.dragging) return;
      ev.stopPropagation();
      const dx = ev.clientX - state.lastX;
      const dy = ev.clientY - state.lastY;
      state.lastX = ev.clientX;
      state.lastY = ev.clientY;
      state.yaw += dx * 0.009;
      state.pitch = Math.max(-0.18, Math.min(1.05, state.pitch + dy * 0.007));
    };
    const onUp = (ev) => {
      ev.stopPropagation();
      state.dragging = false;
      inspectCanvasEl.releasePointerCapture?.(ev.pointerId);
    };
    const onWheel = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      state.dist = Math.max(1.25, Math.min(3.5, state.dist + ev.deltaY * 0.0018));
    };
    inspectCanvasEl.addEventListener('pointerdown', onDown);
    inspectCanvasEl.addEventListener('pointermove', onMove);
    inspectCanvasEl.addEventListener('pointerup', onUp);
    inspectCanvasEl.addEventListener('pointercancel', onUp);
    inspectCanvasEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', resizeInspector, { passive: true });
    state.cleanup = () => {
      inspectCanvasEl.removeEventListener('pointerdown', onDown);
      inspectCanvasEl.removeEventListener('pointermove', onMove);
      inspectCanvasEl.removeEventListener('pointerup', onUp);
      inspectCanvasEl.removeEventListener('pointercancel', onUp);
      inspectCanvasEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', resizeInspector);
    };

    const tick = () => {
      if (inspectState !== state) return;
      state.rafId = requestAnimationFrame(tick);
      const dt = Math.min(state.clock.getDelta(), 0.05);
      if (state.autoRotate && !state.dragging) state.yaw += dt * 0.42;
      artifact.userData.updateExhibit?.(dt, state.clock.elapsedTime);
      const cp = Math.cos(state.pitch);
      iCam.position.set(Math.sin(state.yaw) * cp * state.dist, Math.sin(state.pitch) * state.dist + 0.06, Math.cos(state.yaw) * cp * state.dist);
      iCam.lookAt(0, 0.06, 0);
      iRenderer.render(iScene, iCam);
    };
    tick();
  }

  function renderPassportUI() {
    minimapDirty = true;
    if (!overlayEl) return;
    const badge = overlayEl.querySelector('#btnMuseumPassport');
    const vCount = passport.visited.size;
    const total = SCIENCE_MUSEUM_SCIENTISTS.length;
    if (badge) {
      badge.innerHTML = `${MUSEUM_UI_ICONS.compass}Pasaport <strong>${vCount}/${total}</strong>`;
    }
    if (!passportPanelEl) return;
    const pct = Math.round((vCount / total) * 100);
    const rank = getPassportRank(vCount);
    const activeQ = getActiveQuest();
    const solvedN = passport.solvedQuests.size;

    let questHtml = '';
    if (activeQ) {
      const targetSc = SCIENTIST_BY_ID.get(activeQ.targetId);
      const wingHint = targetSc?.origin === 'turk-islam' ? 'Türk-İslam (Sol)' : 'Dünya (Sağ)';
      const prox = getQuestProximityInfo(activeQ);
      questHtml = `
        <div class="m3d-quest-box">
          <div class="m3d-quest-head">
            <span>🔍 Hazine Avı (${solvedN}/${MUSEUM_TREASURE_QUESTS.length})</span>
            <button type="button" id="btnQuestSkip" class="m3d-q-mini">Değiştir ↻</button>
          </div>
          <p class="m3d-quest-clue">${escapeHtml(activeQ.clue)}</p>
          <div class="m3d-radar-meter">
            <div class="m3d-radar-meter-top">
              <span>Yakınlık</span>
              <strong id="m3dPassRadarText">${escapeHtml(prox ? `${prox.wingShort} · ${prox.label}` : wingHint)}</strong>
            </div>
            <div class="m3d-radar-bar"><span id="m3dPassRadarFill" data-tone="${prox?.tone || 'cold'}" style="width:${prox?.pct || 12}%"></span></div>
          </div>
          <div class="m3d-quest-actions">
            <button type="button" id="btnQuestRadar" class="m3d-q-btn ${questRadarActive ? 'active' : ''}">${MUSEUM_UI_ICONS.target}${questRadarActive ? 'Radar Açık' : 'Radarı & Harita Bölgesini Aç'}</button>
            <button type="button" id="btnQuestHint" class="m3d-q-mini">${MUSEUM_UI_ICONS.bulb}Alan</button>
          </div>
        </div>
      `;
    } else {
      questHtml = `
        <div class="m3d-quest-box solved">
          <strong>🏆 Tebrikler! Tüm ${MUSEUM_TREASURE_QUESTS.length} Hazine Avı Görevini Tamamladın!</strong>
        </div>
      `;
    }

    passportPanelEl.innerHTML = `
      <div class="m3d-pass-head">
        <div>
          <div class="m3d-pass-title">Bilim Müzesi Pasaportu</div>
          <div class="m3d-pass-rank">Unvan: <strong>${rank}</strong></div>
        </div>
        <button type="button" id="btnPassportClose" class="m3d-card-close" aria-label="Kapat">✕</button>
      </div>
      <div class="m3d-pass-bar"><span style="width:${pct}%"></span></div>
      <div class="m3d-pass-meta">
        <span>${vCount} / ${total} Bilim İnsanı Keşfedildi (%${pct})</span>
        <span>${solvedN} / ${MUSEUM_TREASURE_QUESTS.length} Görev</span>
      </div>
      ${questHtml}
    `;

    passportPanelEl.querySelector('#btnPassportClose')?.addEventListener('click', () => {
      passportPanelEl.classList.remove('open');
    });
    passportPanelEl.querySelector('#btnQuestSkip')?.addEventListener('click', () => {
      passport.currentQuestIdx = (passport.currentQuestIdx + 1) % MUSEUM_TREASURE_QUESTS.length;
      savePassport();
      renderPassportUI();
      updateQuestRadarUI(true);
    });
    passportPanelEl.querySelector('#btnQuestRadar')?.addEventListener('click', () => {
      questRadarActive = !questRadarActive;
      renderPassportUI();
      updateQuestRadarUI(true);
      showToast(questRadarActive ? '🎯 Görev radarı açıldı: hedef bölge mini-haritada parlıyor.' : 'Görev radarı kapatıldı.');
    });
    passportPanelEl.querySelector('#btnQuestHint')?.addEventListener('click', () => {
      if (!activeQ) return;
      const t = SCIENTIST_BY_ID.get(activeQ.targetId);
      if (t) showToast(`💡 İpucu: ${t.originLabel} kanadında, "${t.field}" alanında ara!`);
    });
  }

  function recordVisit(sc) {
    if (!sc) return;
    let changed = false;
    if (!passport.visited.has(sc.id)) {
      passport.visited.add(sc.id);
      changed = true;
    }
    const activeQ = getActiveQuest();
    if (activeQ && activeQ.targetId === sc.id && !passport.solvedQuests.has(activeQ.id)) {
      passport.solvedQuests.add(activeQ.id);
      passport.currentQuestIdx = (passport.currentQuestIdx + 1) % MUSEUM_TREASURE_QUESTS.length;
      if (!getActiveQuest()) questRadarActive = false;
      changed = true;
      showToast(`🏆 Görev Tamamlandı! ${sc.name} tablosunu buldun!`);
    }
    if (changed) {
      savePassport();
      renderPassportUI();
      updateQuestRadarUI(true);
    }
  }

  // ── Discipline Spotlight Filter ──
  function applyDisciplineFilter(filterId) {
    activeDiscipline = filterId || 'all';
    minimapDirty = true;
    if (overlayEl) {
      overlayEl.querySelectorAll('.m3d-disc-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.disc === activeDiscipline);
      });
    }
    let matchCount = 0;
    for (const node of exhibitNodes) {
      if (!node) continue;
      const matched = activeDiscipline === 'all' || node.category === activeDiscipline;
      node.filteredMatch = matched;
      if (matched) matchCount++;
      if (node.canvasMat) {
        node.canvasMat.color.setHex(matched ? 0xffffff : 0x474f5e);
        if ('emissiveIntensity' in node.canvasMat) {
          node.canvasMat.emissiveIntensity = activeDiscipline === 'all' ? 0.24 : (matched ? 0.32 : 0.04);
        }
      }
      if (node.spotBeamMat?.uniforms?.uOpacity) {
        node.spotBeamMat.uniforms.uOpacity.value = activeDiscipline === 'all' ? 0.056 : (matched ? 0.16 : 0.010);
      } else if (node.spotBeamMat) {
        node.spotBeamMat.opacity = activeDiscipline === 'all' ? 0.056 : (matched ? 0.16 : 0.010);
      }
      if (node.scallopMat) {
        node.scallopMat.opacity = activeDiscipline === 'all' ? 0.24 : (matched ? 0.48 : 0.04);
      }
      if (node.glowRing?.material) {
        node.glowRing.material.opacity = activeDiscipline === 'all' ? 0.22 : (matched ? 0.86 : 0.05);
      }
    }
    if (activeDiscipline !== 'all') {
      const fObj = MUSEUM_DISCIPLINE_FILTERS.find((f) => f.id === activeDiscipline);
      showToast(`🔦 ${fObj?.label || activeDiscipline}: ${matchCount} bilim insanı spot ışıkla vurgulandı.`);
    }
  }

  // ── Offline Procedural Web Audio Museum Ambiance ──
  const AMBIENT_GAIN_ACTIVE = 0.038;
  const AMBIENT_GAIN_DUCKED = 0.0085;
  const AMBIENT_GAIN_MUTED = 0.0001;
  const AMBIENT_RAMP_SEC = 0.45;

  function ensureAmbientAudio() {
    if (ambientNodes) return ambientNodes;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(AMBIENT_GAIN_MUTED, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Soft 4-second looping stereo pink-ish museum room air
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.floor(sampleRate * 4);
      const noiseBuf = ctx.createBuffer(2, frameCount, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = noiseBuf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < frameCount; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
          b6 = white * 0.115926;
          data[i] = pink;
        }
        // Short seamless crossfade across loop seam
        const fade = Math.min(2048, Math.floor(frameCount * 0.02));
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          data[i] = data[i] * t + data[frameCount - fade + i] * (1 - t);
        }
      }

      const airSrc = ctx.createBufferSource();
      airSrc.buffer = noiseBuf;
      airSrc.loop = true;
      const airHp = ctx.createBiquadFilter();
      airHp.type = 'highpass';
      airHp.frequency.value = 95;
      const airLp = ctx.createBiquadFilter();
      airLp.type = 'lowpass';
      airLp.frequency.value = 410;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.48;
      airSrc.connect(airHp);
      airHp.connect(airLp);
      airLp.connect(airGain);
      airGain.connect(masterGain);

      // Warm open-fifth pure-sine pad (D3 - A3 - E4) modulated by a slow 0.075 Hz LFO
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 620;
      padFilter.Q.value = 0.7;
      padFilter.connect(masterGain);

      const sources = [airSrc];
      const padVoices = [
        [146.83, 0.26],
        [220.0, 0.18],
        [329.63, 0.11]
      ];
      for (const [freq, amp] of padVoices) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const vGain = ctx.createGain();
        vGain.gain.value = amp;
        osc.connect(vGain);
        vGain.connect(padFilter);
        osc.start();
        sources.push(osc);
      }

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.075;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start();
      sources.push(lfo);

      airSrc.start();
      ambientNodes = { ctx, masterGain, sources };
      return ambientNodes;
    } catch (_) {
      return null;
    }
  }

  function syncAmbientGain(immediate = false) {
    if (!ambientNodes) return;
    const { ctx, masterGain } = ambientNodes;
    const isHidden = typeof document !== 'undefined' && document.hidden;
    const audible = ambientEnabled && openState && !isDisposed && !isHidden;
    const target = !audible
      ? AMBIENT_GAIN_MUTED
      : (isSpeaking ? AMBIENT_GAIN_DUCKED : AMBIENT_GAIN_ACTIVE);
    const now = ctx.currentTime;
    const dur = immediate ? 0.04 : AMBIENT_RAMP_SEC;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(AMBIENT_GAIN_MUTED, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(target, now + dur);
    } catch (_) {}
  }

  function resumeAmbientAudio() {
    if (!ambientEnabled || !openState || isDisposed) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ambientSuspendTimer) {
      clearTimeout(ambientSuspendTimer);
      ambientSuspendTimer = null;
    }
    const nodes = ensureAmbientAudio();
    if (!nodes) return;
    if (nodes.ctx.state === 'suspended') {
      nodes.ctx.resume().then(() => syncAmbientGain()).catch(() => {});
    }
    syncAmbientGain();
  }

  function suspendAmbientAudio(immediate = false) {
    if (!ambientNodes) return;
    if (ambientSuspendTimer) {
      clearTimeout(ambientSuspendTimer);
      ambientSuspendTimer = null;
    }
    syncAmbientGain(immediate);
    const ctx = ambientNodes.ctx;
    const delayMs = immediate ? 55 : Math.ceil(AMBIENT_RAMP_SEC * 1000) + 40;
    ambientSuspendTimer = setTimeout(() => {
      ambientSuspendTimer = null;
      const shouldStayOff = !ambientEnabled || !openState || isDisposed || (typeof document !== 'undefined' && document.hidden);
      if (shouldStayOff && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }, delayMs);
  }

  function disposeAmbientAudio() {
    if (ambientSuspendTimer) {
      clearTimeout(ambientSuspendTimer);
      ambientSuspendTimer = null;
    }
    if (!ambientNodes) return;
    const { ctx, masterGain, sources } = ambientNodes;
    ambientNodes = null;
    for (const src of sources) {
      try { src.stop(); } catch (_) {}
      try { src.disconnect(); } catch (_) {}
    }
    try { masterGain.disconnect(); } catch (_) {}
    try { ctx.close().catch(() => {}); } catch (_) {}
  }

  function updateAmbientButtonUI() {
    const btn = overlayEl?.querySelector('#btnMuseumAmbient');
    if (!btn) return;
    btn.classList.toggle('active', ambientEnabled);
    btn.setAttribute('aria-pressed', String(ambientEnabled));
    const label = ambientEnabled ? 'Müze Ambiyans Sesini Kapat' : 'Müze Ambiyans Sesini Aç';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = ambientEnabled
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
  }

  function toggleAmbientAudio() {
    ambientEnabled = !ambientEnabled;
    ambientStorage.write(ambientEnabled);
    updateAmbientButtonUI();
    if (ambientEnabled) {
      resumeAmbientAudio();
      showToast('Müze ambiyans sesi açıldı; rehber konuşurken otomatik kısılır.');
    } else {
      suspendAmbientAudio();
      showToast('Müze ambiyans sesi kapatıldı.');
    }
  }

  // ── North Apse Armillary Sphere (Küre-i Mücesseme) Interactive Card ──
  function formatDegTr(val) {
    return val.toFixed(1).replace('.', ',') + '°';
  }

  function describeSeasonContrast(deg) {
    if (deg < 1) return 'Mevsimsiz';
    if (deg < 15) return 'Ilıman';
    if (deg < 24.5) return 'Dengeli';
    if (deg < 35) return 'Belirgin';
    return 'Çok sert';
  }

  function renderArmillaryAstronomerPills() {
    let html = '';
    for (const tid of ARMILLARY_ASTRONOMER_IDS) {
      const tIdx = SCIENTIST_INDEX_BY_ID.has(tid) ? SCIENTIST_INDEX_BY_ID.get(tid) : -1;
      if (tIdx < 0) continue;
      const tSc = SCIENCE_MUSEUM_SCIENTISTS[tIdx];
      const shortName = tSc.name.replace(/\s*\([^)]+\)/g, '');
      html += '<button type="button" class="m3d-inf-pill ' + tSc.origin + '" data-arm-jump="' + tIdx + '">' + escapeHtml(shortName) + '</button>';
    }
    return html;
  }

  function applyArmillaryVisuals() {
    const tiltRad = (armillaryTiltDeg * Math.PI) / 180;
    if (northArmillaryTiltPivot) northArmillaryTiltPivot.rotation.z = -tiltRad;
    if (northArmillaryEcliptic) northArmillaryEcliptic.rotation.z = tiltRad;
    if (!armillaryRingMats) return;
    const activeKey = armillaryOpen ? armillarySelectedRing : null;
    for (const [key, mat] of Object.entries(armillaryRingMats)) {
      if (!mat) continue;
      const isSelected = activeKey === key;
      const isDimmed = Boolean(activeKey) && !isSelected;
      if (mat.emissive) {
        mat.emissive.setHex(isSelected ? 0xf59e0b : 0x000000);
        mat.emissiveIntensity = isSelected ? 1.45 : 0;
      }
      const nextTransparent = isDimmed;
      const nextOpacity = isDimmed ? 0.28 : 1;
      if (mat.transparent !== nextTransparent) {
        mat.transparent = nextTransparent;
        mat.needsUpdate = true;
      }
      mat.opacity = nextOpacity;
    }
  }

  function updateArmillaryCardUI() {
    if (!armillaryCardEl) return;
    const tiltAxis = armillaryCardEl.querySelector('#m3dArmTiltAxis');
    if (tiltAxis) tiltAxis.style.transform = 'rotate(' + armillaryTiltDeg.toFixed(1) + 'deg)';
    const tropicEl = armillaryCardEl.querySelector('#m3dArmTropic');
    const polarEl = armillaryCardEl.querySelector('#m3dArmPolar');
    const seasonEl = armillaryCardEl.querySelector('#m3dArmSeason');
    const tiltValEl = armillaryCardEl.querySelector('#m3dArmTiltVal');
    const slider = armillaryCardEl.querySelector('#m3dArmTiltSlider');
    const ringDescEl = armillaryCardEl.querySelector('#m3dArmRingDesc');

    if (tropicEl) tropicEl.textContent = armillaryTiltDeg < 0.05 ? '0,0°' : '±' + formatDegTr(armillaryTiltDeg);
    if (polarEl) polarEl.textContent = '±' + formatDegTr(Math.max(0, 90 - armillaryTiltDeg));
    if (seasonEl) seasonEl.textContent = describeSeasonContrast(armillaryTiltDeg);
    if (tiltValEl) tiltValEl.textContent = formatDegTr(armillaryTiltDeg);
    if (slider) slider.value = String(armillaryTiltDeg);
    if (ringDescEl) {
      const info = armillarySelectedRing ? ARMILLARY_RINGS[armillarySelectedRing] : null;
      ringDescEl.textContent = info
        ? info.label + ': ' + info.desc
        : 'Bir halka seçerek anıt üzerinde vurgulayabilir ve astronomik görevini görebilirsin.';
    }
    armillaryCardEl.querySelectorAll('[data-arm-ring]').forEach((b) => {
      const active = b.dataset.armRing === armillarySelectedRing;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    armillaryCardEl.querySelectorAll('[data-arm-tilt]').forEach((b) => {
      const preset = Number(b.dataset.armTilt);
      b.classList.toggle('active', Math.abs(preset - armillaryTiltDeg) < 0.05);
    });
    armillaryCardEl.querySelectorAll('[data-arm-speed]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.armSpeed) === armillarySpeedMult);
    });
  }

  function hideArmillaryCard() {
    armillaryOpen = false;
    if (armillaryCardEl) {
      armillaryCardEl.classList.remove('open');
      armillaryCardEl.setAttribute('aria-hidden', 'true');
    }
    applyArmillaryVisuals();
  }

  function openArmillaryCard({ moveCamera = false } = {}) {
    hideCard();
    hideFoucaultCard();
    setActiveWing(null);
    armillaryOpen = true;
    if (moveCamera || Math.hypot(camState.x, camState.z - armillaryWorldZ) > 9.4) {
      flyToPose(0, 2.38, armillaryWorldZ + 5.15, 0, 0.14);
    }
    if (armillaryCardEl) {
      armillaryCardEl.classList.add('open');
      armillaryCardEl.setAttribute('aria-hidden', 'false');
    }
    applyArmillaryVisuals();
    updateArmillaryCardUI();
  }

  const SIDEREAL_EARTH_DEG_H = 360 / 23.9344696;
  const SIN_REF_LAT = Math.sin((41 * Math.PI) / 180);

  function formatLatLabel(deg) {
    const r = Math.round(deg);
    if (r === 0) return '0° (Ekvator)';
    return r > 0 ? `${r}° K` : `${Math.abs(r)}° G`;
  }

  function clearInfluenceArcs() {
    hoveredInfluenceIdx = -1;
    if (influenceArcsGroup) {
      const geos = new Set();
      const mats = new Set();
      influenceArcsGroup.traverse((obj) => {
        if (obj.geometry && !geos.has(obj.geometry)) {
          geos.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material && !mats.has(obj.material)) {
          mats.add(obj.material);
          obj.material.dispose();
        }
      });
      scene?.remove(influenceArcsGroup);
      influenceArcsGroup = null;
    }
    influenceArcEntries = [];
  }

  function applyInfluenceArcHighlight() {
    for (const entry of influenceArcEntries) {
      const hasHover = hoveredInfluenceIdx >= 0;
      const match = entry.targetIdx === hoveredInfluenceIdx;
      const scale = !hasHover ? 1 : (match ? 1.48 : 0.25);
      entry.tubeMat.opacity = Math.min(0.98, entry.baseTubeOp * scale);
      entry.haloMat.opacity = Math.min(0.42, entry.baseHaloOp * scale);
      entry.anchorMat.opacity = !hasHover ? 0.85 : (match ? 1.0 : 0.22);
      const beadScale = !hasHover ? 1.0 : (match ? 1.42 : 0.65);
      for (const b of entry.beads) {
        b.mesh.scale.setScalar(beadScale);
        b.mat.opacity = !hasHover ? 0.96 : (match ? 1.0 : 0.28);
      }
    }
  }

  function setHoveredInfluenceArc(targetIdx) {
    if (hoveredInfluenceIdx === targetIdx) return;
    hoveredInfluenceIdx = targetIdx;
    applyInfluenceArcHighlight();
  }

  function rebuildInfluenceArcs(srcIdx) {
    clearInfluenceArcs();
    if (!influenceArcsEnabled || !THREE || !scene || srcIdx < 0) return;
    const srcNode = exhibitNodes[srcIdx];
    if (!srcNode) return;
    const links = MUSEUM_INFLUENCE_LINKS[srcNode.sc.id];
    if (!links) return;

    const specs = [];
    for (const tid of (links.inspiredBy || [])) {
      const tIdx = SCIENTIST_INDEX_BY_ID.has(tid) ? SCIENTIST_INDEX_BY_ID.get(tid) : -1;
      if (tIdx >= 0 && tIdx !== srcIdx && exhibitNodes[tIdx]) {
        specs.push({ type: 'by', targetIdx: tIdx, fromNode: exhibitNodes[tIdx], toNode: srcNode, color: 0xf59e0b });
      }
    }
    for (const tid of (links.inspired || [])) {
      const tIdx = SCIENTIST_INDEX_BY_ID.has(tid) ? SCIENTIST_INDEX_BY_ID.get(tid) : -1;
      if (tIdx >= 0 && tIdx !== srcIdx && exhibitNodes[tIdx]) {
        specs.push({ type: 'to', targetIdx: tIdx, fromNode: srcNode, toNode: exhibitNodes[tIdx], color: 0x38bdf8 });
      }
    }
    if (!specs.length) return;

    const grp = new THREE.Group();
    grp.name = 'museumInfluenceArcs';
    const beadGeo = new THREE.SphereGeometry(0.088, 10, 8);
    const anchorGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const total = specs.length;

    const getRimPos = (node) => new THREE.Vector3(
      node.worldPos.x + (node.side < 0 ? 0.56 : -0.56),
      4.66,
      node.worldPos.z
    );

    specs.forEach((spec, k) => {
      const fromPt = getRimPos(spec.fromNode);
      const toPt = getRimPos(spec.toNode);
      const dist = fromPt.distanceTo(toPt);
      const sameSide = spec.fromNode.side === spec.toNode.side;
      const spread = (k - (total - 1) * 0.5) * 0.34;
      const midX = sameSide
        ? (spec.fromNode.side < 0 ? Math.max(-4.1, -7.8 + dist * 0.085) : Math.min(4.1, 7.8 - dist * 0.085)) + spread * 0.45
        : spread;
      // Keep arc apexes readable beneath the suspended portal banners (bottom edge y ≈ 6.58 m)
      const midY = Math.min(6.32, 5.02 + dist * 0.024) + (k % 3) * 0.14;
      const midZ = (fromPt.z + toPt.z) * 0.5;
      const curve = new THREE.QuadraticBezierCurve3(fromPt, new THREE.Vector3(midX, midY, midZ), toPt);
      const segs = Math.max(24, Math.min(64, Math.round(dist * 0.9)));

      const baseTubeOp = 0.72;
      const baseHaloOp = 0.17;
      const tubeMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: baseTubeOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: baseHaloOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      grp.add(
        new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.028, 6, false), tubeMat),
        new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.072, 6, false), haloMat)
      );

      const anchorMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const targetAnchor = new THREE.Mesh(anchorGeo, anchorMat);
      targetAnchor.position.copy(getRimPos(exhibitNodes[spec.targetIdx]));
      grp.add(targetAnchor);

      const speed = Math.max(0.14, Math.min(0.42, 0.44 - dist * 0.0028));
      const beads = [0, 0.5].map((offset) => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const halo = new THREE.Mesh(anchorGeo, new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        const mesh = new THREE.Mesh(beadGeo, mat);
        mesh.add(halo);
        curve.getPointAt(offset, mesh.position);
        grp.add(mesh);
        return { mesh, mat, offset };
      });

      influenceArcEntries.push({
        type: spec.type,
        targetIdx: spec.targetIdx,
        curve,
        speed,
        phase: (k * 0.19) % 1,
        tubeMat,
        haloMat,
        anchorMat,
        baseTubeOp,
        baseHaloOp,
        beads
      });
    });

    influenceArcsGroup = grp;
    scene.add(grp);
  }

  function updateInfluenceArcs(dt) {
    if (!influenceArcEntries.length) return;
    for (const entry of influenceArcEntries) {
      entry.phase = (entry.phase + dt * entry.speed) % 1;
      for (const b of entry.beads) {
        const t = (entry.phase + b.offset) % 1;
        entry.curve.getPointAt(t, b.mesh.position);
      }
    }
  }

  function updateFoucaultCardUI(force = false) {
    if (!foucaultCardEl || (!foucaultOpen && !force)) return;
    const latRad = (foucaultLatDeg * Math.PI) / 180;
    const sinLat = Math.sin(latRad);
    const rateDegH = SIDEREAL_EARTH_DEG_H * sinLat;
    const absSin = Math.abs(sinLat);
    const periodText = absSin < 0.005 ? '∞ (dönmez)' : `${(23.9344696 / absSin).toFixed(1).replace('.', ',')} sa`;
    const dirText = absSin < 0.005 ? 'Düzlem sabit' : (sinLat > 0 ? 'Saat yönü' : 'Ters saat yönü');
    const azDeg = (((-foucaultPrecession * 180) / Math.PI) % 360 + 360) % 360;
    const pinA = (Math.round((azDeg / 360) * 24) % 24) + 1;
    const pinB = ((pinA + 11) % 24) + 1;
    const swingPeriod = 2 * Math.PI * Math.sqrt(Math.max(1, foucaultPendLen) / 10);

    const rateEl = foucaultCardEl.querySelector('#m3dFcRate');
    const perEl = foucaultCardEl.querySelector('#m3dFcPeriod');
    const azEl = foucaultCardEl.querySelector('#m3dFcAzimuth');
    const latValEl = foucaultCardEl.querySelector('#m3dFcLatVal');
    const dirEl = foucaultCardEl.querySelector('#m3dFcDir');
    const formEl = foucaultCardEl.querySelector('#m3dFcFormula');
    const needleEl = foucaultCardEl.querySelector('#m3dFcNeedle');
    const sliderEl = foucaultCardEl.querySelector('#m3dFcLatSlider');

    if (rateEl) rateEl.textContent = `${Math.abs(rateDegH).toFixed(1).replace('.', ',')}°/sa`;
    if (perEl) perEl.textContent = periodText;
    if (azEl) azEl.textContent = `${Math.round(azDeg)}° · #${pinA}/#${pinB}`;
    if (latValEl) latValEl.textContent = formatLatLabel(foucaultLatDeg);
    if (dirEl) dirEl.textContent = dirText;
    if (formEl) {
      formEl.textContent = `Kablo Uzunluğu: ${foucaultPendLen.toFixed(1).replace('.', ',')} m  ·  Salınım Süresi: ${swingPeriod.toFixed(1).replace('.', ',')} s`;
    }
    if (needleEl) needleEl.style.transform = `rotate(${azDeg.toFixed(1)}deg)`;
    if (sliderEl && Number(sliderEl.value) !== Math.round(foucaultLatDeg)) {
      sliderEl.value = String(Math.round(foucaultLatDeg));
    }
    foucaultCardEl.querySelectorAll('[data-fc-lat]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.fcLat) === Math.round(foucaultLatDeg));
    });
    foucaultCardEl.querySelectorAll('[data-fc-speed]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.fcSpeed) === foucaultSpeedMult);
    });
  }

  function hideFoucaultCard() {
    foucaultOpen = false;
    if (foucaultCardEl) {
      foucaultCardEl.classList.remove('open');
      foucaultCardEl.setAttribute('aria-hidden', 'true');
    }
  }

  function openFoucaultCard({ moveCamera = false } = {}) {
    hideCard();
    hideArmillaryCard();
    setActiveWing('rotunda');
    foucaultOpen = true;
    if (moveCamera || Math.hypot(camState.x, camState.z) > 9.4) {
      flyToPose(0, 2.38, 8.65, 0, -0.02);
    }
    if (foucaultCardEl) {
      foucaultCardEl.classList.add('open');
      foucaultCardEl.setAttribute('aria-hidden', 'false');
    }
    lastFoucaultUiAt = 0;
    updateFoucaultCardUI(true);
  }

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'scienceMuseum3DOverlay';
    overlayEl.className = 'museum3d-overlay hidden';
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.innerHTML = `
      <canvas class="museum3d-canvas" aria-label="3 Boyutlu Bilim İnsanları Müzesi İç Mekanı"></canvas>

      <header class="museum3d-topbar">
        <div class="museum3d-top-left">
          <button type="button" id="btnMuseumExit" class="m3d-btn m3d-exit">← Kampüse Dön</button>
          <div class="m3d-search-wrap">
            <input type="search" id="museum3DSearch" placeholder="Bilim insanı ara…" autocomplete="off" />
            <div id="museum3DSearchList" class="m3d-search-list" aria-hidden="true"></div>
          </div>
        </div>

        <div class="museum3d-wings" role="group" aria-label="Müze kanatları">
          <button type="button" class="m3d-wing" data-wing="rotunda">Rotunda & Sarkaç</button>
          <button type="button" class="m3d-wing" data-wing="turk-islam">Türk-İslam</button>
          <button type="button" class="m3d-wing" data-wing="world">Dünya Bilimi</button>
        </div>

        <div class="museum3d-tour">
          <button type="button" id="btnMuseumTour" class="m3d-btn m3d-tour-btn" title="Otomatik Sesli Rehberli Tur">▶ Rehberli Tur</button>
          <button type="button" id="btnMuseumPassport" class="m3d-btn m3d-passport-btn" title="Müze Pasaportu ve Görevler">${MUSEUM_UI_ICONS.compass}Pasaport</button>
          <button type="button" id="btnMuseumPrev" class="m3d-btn" title="Önceki Bilim İnsanı" aria-label="Önceki Bilim İnsanı">◀</button>
          <span id="museum3DCounter" class="m3d-counter">0 / ${SCIENCE_MUSEUM_SCIENTISTS.length}</span>
          <button type="button" id="btnMuseumNext" class="m3d-btn" title="Sonraki Bilim İnsanı" aria-label="Sonraki Bilim İnsanı">▶</button>
          <button type="button" id="btnMuseumQuality" class="m3d-btn" title="Görüntü Kalitesi ve Bloom Ayarı"></button>
          <button type="button" id="btnMuseumAmbient" class="m3d-btn m3d-icon-btn" title="Müze Ambiyans Sesini Aç" aria-label="Müze Ambiyans Sesini Aç" aria-pressed="false">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>
          </button>
          <button type="button" id="btnMuseumCleanHud" class="m3d-btn m3d-icon-btn" title="Sade Görünüm (H)" aria-label="Sade Görünüm" aria-pressed="false">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </header>

      <div class="m3d-discipline-bar" role="group" aria-label="Konu filtresi">
        ${MUSEUM_DISCIPLINE_FILTERS.map((f) => `<button type="button" class="m3d-disc-btn ${f.id === 'all' ? 'active' : ''}" data-disc="${f.id}" style="--disc-col:${MUSEUM_DISC_COLORS[f.id] || '#E8C987'}">${MUSEUM_DISC_ICONS[f.id] || ''}<span>${f.label}</span></button>`).join('')}
      </div>

      <aside id="museum3DPassportPanel" class="m3d-passport-panel" aria-label="Müze Pasaportu ve Hazine Avı"></aside>

      <div id="museum3DToast" class="m3d-toast" role="status" aria-live="polite"></div>

      <button type="button" id="museum3DNearPrompt" class="m3d-near-prompt" aria-hidden="true">
        <kbd>E</kbd> <span id="museum3DNearText">Sergiyi İncele</span>
      </button>

      <aside id="museum3DCard" class="m3d-info-card" aria-hidden="true">
        <div class="m3d-card-head">
          <span id="m3dOrigin" class="m3d-origin"></span>
          <span id="m3dEra" class="m3d-era"></span>
          <button type="button" id="btnMuseumCardClose" class="m3d-card-close" aria-label="Kapat">✕</button>
        </div>
        <div class="m3d-card-hero">
          <img id="m3dPortraitImg" class="m3d-portrait-img" alt="" decoding="async" style="display:none" />
          <div>
            <h2 id="m3dName" class="m3d-name"></h2>
            <div id="m3dField" class="m3d-field"></div>
          </div>
        </div>
        <div class="m3d-audio-bar">
          <button type="button" id="btnMuseumSpeak" class="m3d-speak-btn">${MUSEUM_UI_ICONS.volume}Rehberi Dinle</button>
          <button type="button" id="btnMuseumVoice" class="m3d-audio-pill" title="Doğal Türkçe Ses Değiştir">Ekin (Doğal)</button>
          <button type="button" id="btnMuseumRate" class="m3d-audio-pill" title="Okuma Hızı">1×</button>
        </div>
        <blockquote id="m3dQuote" class="m3d-quote"></blockquote>
        <p id="m3dSummary" class="m3d-summary"></p>
        <div id="m3dHighlight" class="m3d-highlight"></div>
        <div id="m3dInfluenceWrap" class="m3d-influence-wrap"></div>
        <button type="button" id="btnMuseumOpenTua" class="m3d-tua-btn" hidden></button>
        <button type="button" id="btnMuseumOpenArtifacts" class="m3d-tua-btn" hidden></button>
        <button type="button" id="btnMuseumInspectArtifact" class="m3d-inspect-btn">${MUSEUM_UI_ICONS.search}Eseri Yakından İncele (360°)</button>
        <div class="m3d-card-actions">
          <button type="button" id="btnMuseumCardPrev" class="m3d-sub-btn">◀ Önceki</button>
          <button type="button" id="btnMuseumOpenSim" class="m3d-sim-btn">İlgili Deneyi Aç</button>
          <button type="button" id="btnMuseumCardNext" class="m3d-sub-btn">Sonraki ▶</button>
        </div>
      </aside>

      <aside id="museum3DFoucaultCard" class="m3d-info-card m3d-foucault-card" aria-label="Foucault Sarkacı Canlı Fizik Kartı" aria-hidden="true">
        <div class="m3d-card-head">
          <span class="m3d-origin turk-islam">Merkez Rotunda</span>
          <span class="m3d-era">1851 · Léon Foucault</span>
          <button type="button" id="btnFoucaultCardClose" class="m3d-card-close" aria-label="Kapat">✕</button>
        </div>
        <div class="m3d-foucault-top">
          <div class="m3d-foucault-compass" aria-hidden="true">
            <span class="fc-n">K</span>
            <span class="fc-e">D</span>
            <span class="fc-s">G</span>
            <span class="fc-w">B</span>
            <div id="m3dFcNeedle" class="m3d-foucault-needle"></div>
          </div>
          <div class="m3d-foucault-heading">
            <h3>Foucault Sarkacı</h3>
            <p>Dünya kendi ekseni etrafında dönerken sarkacın salınım düzlemi eylemsizliğini korur; tabandaki pusulaya göre enleme bağlı hızla döner.</p>
          </div>
        </div>
        <div class="m3d-foucault-stats">
          <div class="m3d-foucault-stat"><span>Presesyon</span><strong id="m3dFcRate">9,9°/sa</strong></div>
          <div class="m3d-foucault-stat"><span>Tam Tur (Tp)</span><strong id="m3dFcPeriod">36,5 sa</strong></div>
          <div class="m3d-foucault-stat"><span>Açı · Pim</span><strong id="m3dFcAzimuth">0° · #1/#13</strong></div>
        </div>
        <div class="m3d-foucault-ctrl">
          <div class="m3d-foucault-row">
            <span>Enlem (φ) · <em id="m3dFcDir">Saat yönü</em></span>
            <strong id="m3dFcLatVal">41° K</strong>
          </div>
          <input type="range" id="m3dFcLatSlider" class="m3d-foucault-slider" min="-90" max="90" step="1" value="41" aria-label="Enlem açısı" />
          <div class="m3d-foucault-presets">
            <button type="button" class="m3d-foucault-chip" data-fc-lat="-34">Sidney 34° G</button>
            <button type="button" class="m3d-foucault-chip" data-fc-lat="0">Ekvator 0°</button>
            <button type="button" class="m3d-foucault-chip active" data-fc-lat="41">İstanbul 41° K</button>
            <button type="button" class="m3d-foucault-chip" data-fc-lat="90">Kutup 90° K</button>
          </div>
        </div>
        <div class="m3d-foucault-ctrl">
          <div class="m3d-foucault-row">
            <span>Görsel Yalpalama Hızı</span>
            <button type="button" id="btnFoucaultReset" class="m3d-inf-toggle">↺ Sıfırla</button>
          </div>
          <div class="m3d-foucault-speeds">
            <button type="button" class="m3d-foucault-chip active" data-fc-speed="1">1× Sergi</button>
            <button type="button" class="m3d-foucault-chip" data-fc-speed="5">5× Hızlı</button>
            <button type="button" class="m3d-foucault-chip" data-fc-speed="15">15× Çok Hızlı</button>
          </div>
        </div>
        <div id="m3dFcFormula" class="m3d-foucault-formula"></div>
        <p class="m3d-foucault-note">Salınım süresi gerçek kubbe kablo uzunluğuna göre belirlenir; yalpalama hareketi izlenebilir olması için zaman-hızlandırmalıdır.</p>
      </aside>

      <aside id="museum3DArmillaryCard" class="m3d-info-card m3d-foucault-card" aria-label="Küre-i Mücesseme Keşif Kartı" aria-hidden="true">
        <div class="m3d-card-head">
          <span class="m3d-origin turk-islam">Kuzey Apse Anıtı</span>
          <span class="m3d-era">Zâtü’l-Halak · Gök Küresi</span>
          <button type="button" id="btnArmillaryCardClose" class="m3d-card-close" aria-label="Kapat">✕</button>
        </div>
        <div class="m3d-foucault-top">
          <div class="m3d-arm-tilt-icon" aria-hidden="true">
            <div id="m3dArmTiltAxis" class="m3d-arm-tilt-axis"></div>
          </div>
          <div class="m3d-foucault-heading">
            <h3>Küre-i Mücesseme</h3>
            <p>Klasik rasathanelerde gök cisimlerinin konumlarını ve Güneş’in yıllık hareketini ölçmek için kullanılan iç içe pirinç halkalı gözlem küresi.</p>
          </div>
        </div>
        <div class="m3d-foucault-stats">
          <div class="m3d-foucault-stat"><span>Dönenceler</span><strong id="m3dArmTropic">±23,4°</strong></div>
          <div class="m3d-foucault-stat"><span>Kutup Dairesi</span><strong id="m3dArmPolar">±66,6°</strong></div>
          <div class="m3d-foucault-stat"><span>Mevsim Farkı</span><strong id="m3dArmSeason">Dengeli</strong></div>
        </div>
        <div class="m3d-foucault-ctrl">
          <div class="m3d-foucault-row">
            <span>Halkaları Vurgula</span>
          </div>
          <div class="m3d-foucault-presets">
            <button type="button" class="m3d-foucault-chip" data-arm-ring="meridian" aria-pressed="false">Meridyen</button>
            <button type="button" class="m3d-foucault-chip" data-arm-ring="equator" aria-pressed="false">Ekvator</button>
            <button type="button" class="m3d-foucault-chip" data-arm-ring="ecliptic" aria-pressed="false">Ekliptik</button>
            <button type="button" class="m3d-foucault-chip" data-arm-ring="colure" aria-pressed="false">Ekinoks</button>
          </div>
          <p id="m3dArmRingDesc" class="m3d-arm-ring-desc">Bir halka seçerek anıt üzerinde vurgulayabilir ve astronomik görevini görebilirsin.</p>
        </div>
        <div class="m3d-foucault-ctrl">
          <div class="m3d-foucault-row">
            <span>Eksen Eğikliği (ε)</span>
            <strong id="m3dArmTiltVal">23,4°</strong>
          </div>
          <input type="range" id="m3dArmTiltSlider" class="m3d-foucault-slider" min="0" max="45" step="0.1" value="23.4" aria-label="Eksen eğikliği açısı" />
          <div class="m3d-foucault-presets">
            <button type="button" class="m3d-foucault-chip" data-arm-tilt="0">0° Mevsimsiz</button>
            <button type="button" class="m3d-foucault-chip active" data-arm-tilt="23.4">23,4° Dünya</button>
            <button type="button" class="m3d-foucault-chip" data-arm-tilt="25.2">25,2° Mars</button>
            <button type="button" class="m3d-foucault-chip" data-arm-tilt="45">45° Aşırı</button>
          </div>
        </div>
        <div class="m3d-foucault-ctrl">
          <div class="m3d-foucault-row">
            <span>Dönüş Hızı</span>
            <button type="button" id="btnArmillaryReset" class="m3d-inf-toggle">↺ Sıfırla</button>
          </div>
          <div class="m3d-foucault-speeds">
            <button type="button" class="m3d-foucault-chip" data-arm-speed="0">Durdur</button>
            <button type="button" class="m3d-foucault-chip active" data-arm-speed="1">1× Sergi</button>
            <button type="button" class="m3d-foucault-chip" data-arm-speed="4">4× Hızlı</button>
          </div>
        </div>
        <div class="m3d-arm-links">
          <div class="m3d-inf-row"><span class="m3d-inf-lbl">Gökbilimciler:</span>${renderArmillaryAstronomerPills()}</div>
        </div>
      </aside>

      <div class="m3d-minimap-wrap" title="Kat Planı — Bilim insanına, Rotunda’ya veya kuzey Küre-i Mücesseme’ye tıkla">
        <div class="m3d-minimap-title">KAT PLANI</div>
        <canvas id="museum3DMinimap" width="122" height="224"></canvas>
      </div>

      <div class="museum3d-walk-dock">
        <div class="m3d-pad">
          <button type="button" class="m3d-key" data-mkey="KeyW" aria-label="İleri yürü">▲</button>
          <button type="button" class="m3d-key" data-mkey="KeyS" aria-label="Geri yürü">▼</button>
          <button type="button" class="m3d-key" data-mkey="KeyA" aria-label="Sola yürü">◀</button>
          <button type="button" class="m3d-key" data-mkey="KeyD" aria-label="Sağa yürü">▶</button>
        </div>
        <span class="m3d-hint"><strong>WASD:</strong> Gez · <strong>Sürükle:</strong> 360° Bak · <strong>Tabloya / Haritaya Tıkla:</strong> İncele · <strong>H:</strong> Sade Görünüm</span>
      </div>

      <button type="button" id="btnMuseumRestoreHud" class="m3d-restore-hud" aria-hidden="true" title="Arayüzü Göster (H)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
        <span>Arayüzü Göster</span>
      </button>

      <div id="museum3DQuestRadar" class="m3d-quest-radar" data-tone="cold" role="status" aria-live="polite" aria-hidden="true">
        <span class="m3d-radar-lbl">Hazine Avı</span>
        <div class="m3d-radar-bar"><span style="width:8%"></span></div>
        <button type="button" id="btnMuseumRadarClose" class="m3d-radar-close" aria-label="Radarı Kapat" title="Radarı Kapat">✕</button>
      </div>

      <div id="museum3DInspectModal" class="m3d-inspect-modal" role="dialog" aria-modal="true" aria-labelledby="m3dInspectTitle" aria-hidden="true">
        <div class="m3d-inspect-dialog">
          <div class="m3d-inspect-head">
            <div>
              <div id="m3dInspectTitle" class="m3d-inspect-title"></div>
              <div id="m3dInspectSub" class="m3d-inspect-sub"></div>
            </div>
            <button type="button" id="btnInspectClose" class="m3d-card-close" aria-label="İnceleyiciyi Kapat">✕</button>
          </div>
          <div class="m3d-inspect-stage">
            <canvas id="museum3DInspectCanvas" class="m3d-inspect-canvas" aria-label="360 derece eser önizlemesi"></canvas>
          </div>
          <div class="m3d-inspect-foot">
            <span>Sürükle: 360° Döndür · Tekerlek: Yakınlaştır · Esc: Kapat</span>
            <div class="m3d-inspect-tools">
              <button type="button" id="btnInspectZoomOut" class="m3d-btn" title="Uzaklaştır">−</button>
              <button type="button" id="btnInspectZoomIn" class="m3d-btn" title="Yakınlaştır">+</button>
              <button type="button" id="btnInspectAuto" class="m3d-btn">${MUSEUM_UI_ICONS.pause}Döndürmeyi Duraklat</button>
              <button type="button" id="btnInspectReset" class="m3d-btn" title="Görünümü Sıfırla">↺ Sıfırla</button>
            </div>
          </div>
        </div>
      </div>
    `;
    hostEl.appendChild(overlayEl);

    canvasEl = overlayEl.querySelector('.museum3d-canvas');
    cardEl = overlayEl.querySelector('#museum3DCard');
    nearEl = overlayEl.querySelector('#museum3DNearPrompt');
    searchEl = overlayEl.querySelector('#museum3DSearch');
    searchListEl = overlayEl.querySelector('#museum3DSearchList');
    minimapCanvas = overlayEl.querySelector('#museum3DMinimap');
    passportPanelEl = overlayEl.querySelector('#museum3DPassportPanel');
    toastEl = overlayEl.querySelector('#museum3DToast');
    questRadarEl = overlayEl.querySelector('#museum3DQuestRadar');
    restoreHudBtn = overlayEl.querySelector('#btnMuseumRestoreHud');
    inspectModalEl = overlayEl.querySelector('#museum3DInspectModal');
    inspectCanvasEl = overlayEl.querySelector('#museum3DInspectCanvas');
    inspectTitleEl = overlayEl.querySelector('#m3dInspectTitle');
    inspectSubEl = overlayEl.querySelector('#m3dInspectSub');
    inspectAutoBtn = overlayEl.querySelector('#btnInspectAuto');
    foucaultCardEl = overlayEl.querySelector('#museum3DFoucaultCard');
    armillaryCardEl = overlayEl.querySelector('#museum3DArmillaryCard');

    overlayEl.querySelector('#btnMuseumExit').addEventListener('click', () => close());
    overlayEl.querySelector('#btnMuseumCardClose').addEventListener('click', () => hideCard());
    overlayEl.querySelector('#btnFoucaultCardClose').addEventListener('click', () => hideFoucaultCard());
    overlayEl.querySelector('#btnArmillaryCardClose').addEventListener('click', () => hideArmillaryCard());
    overlayEl.querySelector('#btnMuseumAmbient')?.addEventListener('click', toggleAmbientAudio);
    armillaryCardEl.querySelectorAll('[data-arm-ring]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.armRing;
        armillarySelectedRing = armillarySelectedRing === key ? null : key;
        applyArmillaryVisuals();
        updateArmillaryCardUI();
      });
    });
    armillaryCardEl.querySelector('#m3dArmTiltSlider').addEventListener('input', (ev) => {
      armillaryTiltDeg = Math.max(0, Math.min(45, Number(ev.target.value) || 0));
      applyArmillaryVisuals();
      updateArmillaryCardUI();
    });
    armillaryCardEl.querySelectorAll('[data-arm-tilt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        armillaryTiltDeg = Math.max(0, Math.min(45, Number(btn.dataset.armTilt) || 0));
        applyArmillaryVisuals();
        updateArmillaryCardUI();
      });
    });
    armillaryCardEl.querySelectorAll('[data-arm-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.armSpeed);
        armillarySpeedMult = Number.isFinite(val) ? val : 1;
        updateArmillaryCardUI();
      });
    });
    armillaryCardEl.querySelector('#btnArmillaryReset').addEventListener('click', () => {
      armillaryTiltDeg = 23.4;
      armillarySpeedMult = 1;
      armillarySelectedRing = null;
      applyArmillaryVisuals();
      updateArmillaryCardUI();
    });
    armillaryCardEl.querySelectorAll('[data-arm-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.armJump);
        if (Number.isInteger(idx) && idx >= 0) {
          stopAudio(true);
          focusExhibit(idx);
        }
      });
    });
    overlayEl.querySelector('#m3dFcLatSlider').addEventListener('input', (ev) => {
      foucaultLatDeg = Math.max(-90, Math.min(90, Number(ev.target.value) || 0));
      updateFoucaultCardUI(true);
    });
    foucaultCardEl.querySelectorAll('[data-fc-lat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        foucaultLatDeg = Number(btn.dataset.fcLat);
        updateFoucaultCardUI(true);
      });
    });
    foucaultCardEl.querySelectorAll('[data-fc-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        foucaultSpeedMult = Number(btn.dataset.fcSpeed) || 1;
        updateFoucaultCardUI(true);
      });
    });
    overlayEl.querySelector('#btnFoucaultReset').addEventListener('click', () => {
      foucaultLatDeg = 41;
      foucaultSpeedMult = 1;
      foucaultPrecession = 0;
      updateFoucaultCardUI(true);
    });
    overlayEl.querySelector('#btnMuseumPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnMuseumNext').addEventListener('click', () => stepExhibit(1));
    overlayEl.querySelector('#btnMuseumCardPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnMuseumCardNext').addEventListener('click', () => stepExhibit(1));
    overlayEl.querySelector('#btnMuseumTour').addEventListener('click', toggleGuidedTour);
    overlayEl.querySelector('#btnMuseumPassport').addEventListener('click', () => {
      renderPassportUI();
      passportPanelEl.classList.toggle('open');
      updateQuestRadarUI(true);
    });
    overlayEl.querySelector('#btnMuseumQuality').addEventListener('click', () => {
      const idx = MUSEUM_QUALITY_ORDER.indexOf(qualityMode);
      const next = MUSEUM_QUALITY_ORDER[(idx + 1) % MUSEUM_QUALITY_ORDER.length];
      applyQualityMode(next, { persist: true, notify: true });
    });
    overlayEl.querySelector('#btnMuseumCleanHud').addEventListener('click', () => toggleCleanHud());
    restoreHudBtn.addEventListener('click', () => toggleCleanHud(false));
    overlayEl.querySelector('#btnMuseumRadarClose').addEventListener('click', () => {
      questRadarActive = false;
      renderPassportUI();
      updateQuestRadarUI(true);
    });
    overlayEl.querySelector('#btnInspectClose').addEventListener('click', () => closeArtifactInspector());
    inspectModalEl.addEventListener('click', (ev) => {
      if (ev.target === inspectModalEl) closeArtifactInspector();
    });
    overlayEl.querySelector('#btnInspectZoomOut').addEventListener('click', () => {
      if (inspectState) inspectState.dist = Math.min(3.5, inspectState.dist + 0.3);
    });
    overlayEl.querySelector('#btnInspectZoomIn').addEventListener('click', () => {
      if (inspectState) inspectState.dist = Math.max(1.25, inspectState.dist - 0.3);
    });
    inspectAutoBtn.addEventListener('click', () => {
      if (!inspectState) return;
      inspectState.autoRotate = !inspectState.autoRotate;
      inspectAutoBtn.innerHTML = inspectState.autoRotate ? `${MUSEUM_UI_ICONS.pause}Döndürmeyi Duraklat` : `${MUSEUM_UI_ICONS.play}Otomatik Döndür`;
    });
    overlayEl.querySelector('#btnInspectReset').addEventListener('click', () => {
      if (!inspectState) return;
      inspectState.yaw = 0.42;
      inspectState.pitch = 0.32;
      inspectState.dist = 2.35;
      inspectState.autoRotate = true;
      inspectAutoBtn.innerHTML = `${MUSEUM_UI_ICONS.pause}Döndürmeyi Duraklat`;
    });

    // Audio Guide Controls
    overlayEl.querySelector('#btnMuseumSpeak').addEventListener('click', () => {
      if (isSpeaking) {
        stopAudio(true);
      } else if (activeIndex >= 0) {
        speakScientist(SCIENCE_MUSEUM_SCIENTISTS[activeIndex]);
      }
    });
    overlayEl.querySelector('#btnMuseumVoice').addEventListener('click', () => {
      audioVoice = audioVoice === 'emel' ? 'ahmet' : 'emel';
      updateAudioButtonUI();
      if (isSpeaking && activeIndex >= 0) {
        speakScientist(SCIENCE_MUSEUM_SCIENTISTS[activeIndex], guidedTourActive ? scheduleNextTourStop : null);
      }
    });
    overlayEl.querySelector('#btnMuseumRate').addEventListener('click', () => {
      audioRateIdx = (audioRateIdx + 1) % AUDIO_RATES.length;
      if (audioEl) audioEl.playbackRate = AUDIO_RATES[audioRateIdx];
      updateAudioButtonUI();
    });

    // Discipline Filter Bar
    overlayEl.querySelectorAll('.m3d-disc-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyDisciplineFilter(btn.dataset.disc));
    });

    // Wing Navigation
    overlayEl.querySelectorAll('.m3d-wing').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopAudio(true);
        const wing = btn.dataset.wing;
        if (wing === 'rotunda') {
          hideCard();
          hideFoucaultCard();
          hideArmillaryCard();
          setActiveWing('rotunda');
          flyToPose(0, 2.35, 9.2, 0, 0.04);
        } else if (wing === 'turk-islam') {
          focusExhibit(0);
        } else if (wing === 'world') {
          if (FIRST_WORLD_SCIENTIST_IDX >= 0) focusExhibit(FIRST_WORLD_SCIENTIST_IDX);
        }
      });
    });

    // Clickable Interactive Floorplan Mini-Map
    minimapCanvas?.addEventListener('click', (ev) => {
      const rect = minimapCanvas.getBoundingClientRect();
      const mx = ((ev.clientX - rect.left) / rect.width) * minimapCanvas.width;
      const my = ((ev.clientY - rect.top) / rect.height) * minimapCanvas.height;
      let best = -1;
      let bestD = 16;
      for (const node of exhibitNodes) {
        if (!node || !node.minimapPos) continue;
        const d = Math.hypot(mx - node.minimapPos.x, my - node.minimapPos.y);
        if (d < bestD) { bestD = d; best = node.index; }
      }
      if (best >= 0) {
        stopAudio(true);
        focusExhibit(best);
      } else if (Math.hypot(mx - minimapCanvas.width * 0.5, my - minimapCanvas.height * 0.5) <= 13) {
        stopAudio(true);
        openFoucaultCard({ moveCamera: true });
      } else if (
        Math.hypot(
          mx - minimapCanvas.width * 0.5,
          my - (minimapCanvas.height * 0.5 + (armillaryWorldZ / (museumLayout.hallL * 0.5)) * (minimapCanvas.height * 0.45))
        ) <= 11
      ) {
        stopAudio(true);
        openArmillaryCard({ moveCamera: true });
      }
    });

    nearEl.addEventListener('click', () => {
      if (nearbyIndex >= 0) focusExhibit(nearbyIndex);
      else if (nearbySpecial === 'foucault') openFoucaultCard();
      else if (nearbySpecial === 'armillary') openArmillaryCard();
    });

    overlayEl.querySelectorAll('[data-mkey]').forEach((btn) => {
      const code = btn.dataset.mkey;
      const down = (ev) => { ev.preventDefault(); camState.tween = null; stopAudio(true); camState.virtualKeys.add(code); };
      const up = () => camState.virtualKeys.delete(code);
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up, { passive: true });
      btn.addEventListener('pointerleave', up, { passive: true });
      btn.addEventListener('pointercancel', up, { passive: true });
    });

    searchEl.addEventListener('input', renderSearch);
    searchEl.addEventListener('focus', renderSearch);
    overlayEl.addEventListener('click', (ev) => {
      if (!openState || !overlayEl) return;
      if (!overlayEl.querySelector('.m3d-search-wrap')?.contains(ev.target)) {
        searchListEl.classList.remove('open');
        searchListEl.setAttribute('aria-hidden', 'true');
      }
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', handleResize, { passive: true });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    renderPassportUI();
    updateAudioButtonUI();
    updateQualityUI();
    updateCleanHudUI();
    updateAmbientButtonUI();
    updateArmillaryCardUI();
  }

  function renderSearch() {
    if (!searchEl || !searchListEl) return;
    const q = searchEl.value.trim().toLocaleLowerCase('tr-TR');
    const matches = SCIENCE_MUSEUM_SCIENTISTS
      .map((sc, idx) => ({ sc, idx }))
      .filter(({ sc }) => !q || `${sc.name} ${sc.field} ${sc.highlight} ${sc.originLabel}`.toLocaleLowerCase('tr-TR').includes(q))
      .slice(0, 12);

    if (!matches.length) {
      searchListEl.classList.remove('open');
      searchListEl.setAttribute('aria-hidden', 'true');
      return;
    }

    searchListEl.innerHTML = matches.map(({ sc, idx }) => `
      <button type="button" class="m3d-search-item" data-sci-idx="${idx}">
        <span class="m3d-si-dot ${sc.origin}"></span>
        <span class="m3d-si-name">${escapeHtml(sc.name)}${passport.visited.has(sc.id) ? ' ✓' : ''}</span>
        <span class="m3d-si-meta">${escapeHtml(sc.era)}</span>
      </button>
    `).join('');

    searchListEl.querySelectorAll('[data-sci-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.sciIdx);
        searchListEl.classList.remove('open');
        searchListEl.setAttribute('aria-hidden', 'true');
        searchEl.value = '';
        stopAudio(true);
        focusExhibit(idx);
      });
    });

    searchListEl.classList.add('open');
    searchListEl.setAttribute('aria-hidden', 'false');
  }

  function buildEnvironment() {
    if (!THREE || !renderer || !scene || !THREE.PMREMGenerator) return;
    let pmrem = null;
    let envScene = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x22201e);

      // Rich low-key gallery bounce shell so brass & marble catch crisp specular highlights without flooding walls
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(28, 14, 48),
        new THREE.MeshBasicMaterial({ color: 0x36322d, side: THREE.BackSide })
      );
      const floorBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 46),
        new THREE.MeshBasicMaterial({ color: 0x1f1c18 })
      );
      floorBounce.rotation.x = -Math.PI / 2;
      floorBounce.position.y = -6.8;

      const skyStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.58, 0.54, 0.48) });
      for (const sz of [-13, 13]) {
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 14), skyStripMat);
        strip.rotation.x = Math.PI / 2;
        strip.position.set(0, 6.7, sz);
        envScene.add(strip);
      }
      const rotundaOculus = new THREE.Mesh(
        new THREE.CircleGeometry(3.8, 24),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.52, 0.58, 0.68) })
      );
      rotundaOculus.rotation.x = Math.PI / 2;
      rotundaOculus.position.set(0, 6.65, 0);

      // Subtle warm-ivory (left) and cool-slate (right) wall-wash reflections
      const leftWash = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 2.4),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.44, 0.39, 0.33) })
      );
      leftWash.rotation.y = Math.PI / 2;
      leftWash.position.set(-13.6, 1.6, 0);

      const rightWash = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 2.4),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.36, 0.40, 0.48) })
      );
      rightWash.rotation.y = -Math.PI / 2;
      rightWash.position.set(13.6, 1.6, 0);

      envScene.add(shell, floorBounce, rotundaOculus, leftWash, rightWash);
      const nextEnvRT = pmrem.fromScene(envScene, 0.055);
      if (envRT?.dispose) envRT.dispose();
      envRT = nextEnvRT;
      scene.environment = envRT.texture;
    } catch (_) {
      if (THREE.RoomEnvironment && pmrem) {
        let fallbackEnv = null;
        try {
          fallbackEnv = new THREE.RoomEnvironment();
          const nextEnvRT = pmrem.fromScene(fallbackEnv, 0.05);
          if (envRT?.dispose) envRT.dispose();
          envRT = nextEnvRT;
          scene.environment = envRT.texture;
        } catch (__) {} finally {
          fallbackEnv?.dispose?.();
        }
      }
    } finally {
      envScene?.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      });
      pmrem?.dispose?.();
    }
  }

  function initWebGL() {
    if (webglReady) return;
    THREE = getThree();
    if (!THREE || !canvasEl) return;
    isDisposed = false;

    const deviceProfile = detectDevicePerfProfile();
    deviceProfileRef = deviceProfile;
    const isCompact = deviceProfile.isPhone || deviceProfile.isTablet;
    const maxAniso = 8;

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !deviceProfile.isPhone, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;

    const hwAniso = Math.min(maxAniso, renderer.capabilities?.getMaxAnisotropy?.() || 4);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x25221f);
    scene.fog = new THREE.Fog(0x25221f, 56, Math.max(154, hallL + 36));

    buildEnvironment();

    camera = new THREE.PerspectiveCamera(53, 16 / 10, 0.15, Math.max(195, hallL + 78));
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();
    shadowRefreshAccum = 0;
    museumGameEnhancer?.dispose?.();
    museumGameEnhancer = createInteriorGameEnhancer(THREE, {
      hallId: 'museum',
      hallLabel: 'Bilim İnsanları Müzesi',
      scene,
      overlayEl,
      ringRadius: 1.55,
      ringY: 0.04,
      proximityRadius: 3.4,
      cardScale: 0.26,
      enableCollectibles: false,
      enableHud: false,
      enableFocusRing: false,
      enableSound: false,
      prefersReducedMotion: () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    });

    // Soft, balanced natural-cream gallery lighting with gentle contrast
    const hemi = new THREE.HemisphereLight(0xfaf4ea, 0x2b2520, 0.38);
    scene.add(hemi);

    // High-density shadow caster tightly focused on the Central Rotunda columns & Foucault Pendulum
    const skylight = new THREE.DirectionalLight(0xfcf6eb, 0.92);
    skylight.position.set(4.5, 22, 5.5);
    skylight.castShadow = true;
    const shadowRes = deviceProfile.shadowMapSize || 2048;
    skylight.shadow.mapSize.set(shadowRes, shadowRes);
    skylight.shadow.camera.near = 2;
    skylight.shadow.camera.far = 42;
    skylight.shadow.camera.left = -14;
    skylight.shadow.camera.right = 14;
    skylight.shadow.camera.top = 14;
    skylight.shadow.camera.bottom = -14;
    skylight.shadow.bias = -0.0004;
    skylight.shadow.normalBias = 0.025;
    scene.add(skylight);
    skylightRef = skylight;

    // Gentle cool sky bounce so fluted travertine columns stay softly modeled
    const coolBounce = new THREE.DirectionalLight(0xd6e3f2, 0.24);
    coolBounce.position.set(-10, 11, -14);
    scene.add(coolBounce);

    // Focused warm pool beneath the Rotunda planetarium drum
    const rotundaLight = new THREE.PointLight(0xfaf2e4, 1.15, 34, 1.32);
    rotundaLight.position.set(0, 9.0, 0);
    scene.add(rotundaLight);

    // Soft champagne-cream chandelier fill lights centered inside each arched gallery chamber
    const uniqueChambers = museumLayout.chambers.filter((ch) => ch.side > 0 || ch.side < 0);
    const seenZ = new Set();
    for (const ch of uniqueChambers) {
      const key = ch.zCenter.toFixed(1);
      if (seenZ.has(key)) continue;
      seenZ.add(key);
      if (isCompact && ch.index % 2 === 1) continue;
      const pl = new THREE.PointLight(0xf8eedc, isCompact ? 0.88 : 0.68, isCompact ? 42 : 30, 1.38);
      pl.position.set(0, 6.75, ch.zCenter);
      scene.add(pl);
    }

    // Smooth-tracking dynamic SpotLight pool (softly feathered highlights on the closest exhibits)
    pooledSpots.length = 0;
    const spotPoolCount = deviceProfile.isPhone ? 0 : 3;
    for (let i = 0; i < spotPoolCount; i++) {
      const sp = new THREE.SpotLight(0xf7ecda, 1.85, 13.0, Math.PI * 0.27, 0.88, 1.38);
      sp.position.set(0, 5.1, 0);
      sp.target.position.set(0, 2.5, 0);
      sp.visible = false;
      scene.add(sp, sp.target);
      pooledSpots.push({ light: sp, target: sp.target, assigned: -1 });
    }

    const sharedResources = buildMuseumArchitecture(hwAniso, isCompact);
    buildScientistExhibits(sharedResources, hwAniso);
    if (foucaultPickMeshes.length) pickMeshes.push(...foucaultPickMeshes);
    if (armillaryPickMeshes.length) pickMeshes.push(...armillaryPickMeshes);

    // Optional multi-pass selective bloom + ACES composite on WebGL2 desktop profiles
    postComposer = null;
    applyQualityMode(qualityMode, { persist: false, notify: false });

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove, { passive: true });
    canvasEl.addEventListener('pointerup', onPointerUp, { passive: true });
    canvasEl.addEventListener('pointercancel', onPointerUp, { passive: true });
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    webglReady = true;
    handleResize();
    applyCameraPose();
  }

  function buildMuseumArchitecture(maxAniso, isCompact) {
    const { hallW, hallH, halfL, rotundaHalfZ, chambers, portalZs, slotZs } = museumLayout;
    portalColliders.length = 0;
    columnColliders.length = 0;
    benchColliders.length = 0;
    foucaultPinMats.length = 0;
    foucaultPickMeshes.length = 0;
    armillaryPickMeshes.length = 0;
    armillaryRingMats = null;
    northArmillaryTiltPivot = null;
    northArmillaryEcliptic = null;

    // ── Procedural PBR texture triplets + non-blocking reuse of bundled photo assets ──
    const marble = buildMarbleFloorTextures(THREE, maxAniso);
    const marbleRepZ = Math.max(22, Math.round(hallL / 3.7));
    marble.map.repeat.set(6, marbleRepZ);
    marble.roughnessMap.repeat.set(6, marbleRepZ);
    marble.bumpMap.repeat.set(6, marbleRepZ);

    const trav = buildTravertineWallTextures(THREE, maxAniso);
    const wallRepX = Math.max(18, Math.round(hallL / 4.8));
    trav.map.repeat.set(wallRepX, 3.2);
    trav.roughnessMap.repeat.set(wallRepX, 3.2);
    trav.bumpMap.repeat.set(wallRepX, 3.2);

    // Separate world-meter UV scale wrappers so ExtrudeGeometry portals & decks avoid UV moiré
    const archMap = cloneTextureRepeat(trav.map, 0.16, 0.16);
    const archRough = cloneTextureRepeat(trav.roughnessMap, 0.16, 0.16);
    const archBump = cloneTextureRepeat(trav.bumpMap, 0.16, 0.16);

    const colMap = cloneTextureRepeat(trav.map, 0.85, 2.6);
    const colRough = cloneTextureRepeat(trav.roughnessMap, 0.85, 2.6);
    const colBump = cloneTextureRepeat(trav.bumpMap, 0.85, 2.6);

    const nicheTI = buildNichePlasterTextures(THREE, maxAniso, 'turk-islam');
    nicheTI.map.repeat.set(4.5, 1.4);
    nicheTI.roughnessMap.repeat.set(4.5, 1.4);
    nicheTI.bumpMap.repeat.set(4.5, 1.4);

    const nicheWorld = buildNichePlasterTextures(THREE, maxAniso, 'world');
    nicheWorld.map.repeat.set(4.5, 1.4);
    nicheWorld.roughnessMap.repeat.set(4.5, 1.4);
    nicheWorld.bumpMap.repeat.set(4.5, 1.4);

    const carpet = buildRoyalCarpetTextures(THREE, maxAniso);
    const runnerSegLen = halfL - rotundaHalfZ - 0.15;
    const carpetRepY = Math.max(12, Math.round(runnerSegLen / 2.9));
    carpet.map.repeat.set(1, carpetRepY);
    carpet.roughnessMap.repeat.set(1, carpetRepY);
    carpet.bumpMap.repeat.set(1, carpetRepY);

    const mosaic = buildRotundaMosaicTextures(THREE, maxAniso);
    const walnut = buildWalnutWoodTextures(THREE, maxAniso);
    walnut.map.repeat.set(14, 1);
    walnut.roughnessMap.repeat.set(14, 1);
    walnut.bumpMap.repeat.set(14, 1);

    const pedWalnutMap = cloneTextureRepeat(walnut.map, 1.2, 1.4);
    const pedWalnutRough = cloneTextureRepeat(walnut.roughnessMap, 1.2, 1.4);
    const pedWalnutBump = cloneTextureRepeat(walnut.bumpMap, 1.2, 1.4);

    const oakMap = cloneTextureRepeat(walnut.map, 2.2, 1.2);
    const brushed = buildBrushedMetalTextures(THREE, maxAniso);
    const leather = buildLeatherTextures(THREE, maxAniso);
    const skylightTex = buildSkylightLaylightTexture(THREE);
    const clerestoryTex = buildClerestoryWindowTexture(THREE);
    const aoCircleTex = buildContactAOTexture(THREE, 'circle');
    const aoPillTex = buildContactAOTexture(THREE, 'pill');
    const aoEdgeTex = buildContactAOTexture(THREE, 'edge');

    // ── Core architectural PBR materials ──
    const floorMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          map: marble.map,
          roughnessMap: marble.roughnessMap,
          bumpMap: marble.bumpMap,
          bumpScale: 0.012,
          roughness: 0.92,
          metalness: 0.04,
          clearcoat: 0.52,
          clearcoatRoughness: 0.24
        })
      : new THREE.MeshStandardMaterial({
          map: marble.map,
          roughnessMap: marble.roughnessMap,
          bumpMap: marble.bumpMap,
          bumpScale: 0.012,
          roughness: 0.9,
          metalness: 0.06
        });

    const mosaicMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          map: mosaic.map,
          roughnessMap: mosaic.roughnessMap,
          bumpMap: mosaic.bumpMap,
          bumpScale: 0.01,
          roughness: 0.88,
          metalness: 0.08,
          clearcoat: 0.58,
          clearcoatRoughness: 0.20
        })
      : new THREE.MeshStandardMaterial({ map: mosaic.map, roughness: 0.28, metalness: 0.1 });

    const wallMat = new THREE.MeshStandardMaterial({
      map: trav.map,
      roughnessMap: trav.roughnessMap,
      bumpMap: trav.bumpMap,
      bumpScale: 0.022,
      color: 0xeae2d4,
      roughness: 0.95,
      metalness: 0.02
    });
    const archStoneMat = new THREE.MeshStandardMaterial({
      map: archMap,
      roughnessMap: archRough,
      bumpMap: archBump,
      bumpScale: 0.024,
      color: 0xefe7da,
      roughness: 0.92,
      metalness: 0.03
    });
    const colStoneMat = new THREE.MeshStandardMaterial({
      map: colMap,
      roughnessMap: colRough,
      bumpMap: colBump,
      bumpScale: 0.018,
      color: 0xf1eadf,
      roughness: 0.84,
      metalness: 0.03
    });
    const nicheTIMat = new THREE.MeshStandardMaterial({
      map: nicheTI.map,
      roughnessMap: nicheTI.roughnessMap,
      bumpMap: nicheTI.bumpMap,
      bumpScale: 0.014,
      roughness: 0.95,
      metalness: 0.03
    });
    const nicheWorldMat = new THREE.MeshStandardMaterial({
      map: nicheWorld.map,
      roughnessMap: nicheWorld.roughnessMap,
      bumpMap: nicheWorld.bumpMap,
      bumpScale: 0.014,
      roughness: 0.95,
      metalness: 0.03
    });
    const wainscotMat = new THREE.MeshStandardMaterial({
      map: walnut.map,
      roughnessMap: walnut.roughnessMap,
      bumpMap: walnut.bumpMap,
      bumpScale: 0.016,
      roughness: 0.92,
      metalness: 0.08
    });
    const pedWoodMat = new THREE.MeshStandardMaterial({
      map: pedWalnutMap,
      roughnessMap: pedWalnutRough,
      bumpMap: pedWalnutBump,
      bumpScale: 0.015,
      color: 0xb89a84,
      roughness: 0.84,
      metalness: 0.08
    });
    const benchOakMat = new THREE.MeshStandardMaterial({
      map: oakMap,
      roughnessMap: pedWalnutRough,
      bumpMap: pedWalnutBump,
      bumpScale: 0.014,
      color: 0xdcc6ac,
      roughness: 0.78,
      metalness: 0.04
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xdcb969,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.005,
      roughness: 0.82,
      metalness: 0.90
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: 0x5c4a2e,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.006,
      roughness: 0.92,
      metalness: 0.80
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e2,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.005,
      roughness: 0.82,
      metalness: 0.88
    });
    const ceilingCofferMat = new THREE.MeshStandardMaterial({
      color: 0x262321,
      roughness: 0.78,
      metalness: 0.10
    });
    const ceilingTrimMat = new THREE.MeshStandardMaterial({
      color: 0x3b332c,
      roughness: 0.64,
      metalness: 0.14
    });
    const darkMarbleMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0x201d1c, roughness: 0.24, metalness: 0.12, clearcoat: 0.65, clearcoatRoughness: 0.18 })
      : new THREE.MeshStandardMaterial({ color: 0x201d1c, roughness: 0.28, metalness: 0.14 });
    const bronzeDoorMat = new THREE.MeshStandardMaterial({
      color: 0x2c241e,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.008,
      roughness: 0.86,
      metalness: 0.74
    });
    const runnerMat = new THREE.MeshStandardMaterial({
      map: carpet.map,
      roughnessMap: carpet.roughnessMap,
      bumpMap: carpet.bumpMap,
      bumpScale: 0.02,
      roughness: 0.98,
      metalness: 0.02
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      map: leather.map,
      roughnessMap: leather.roughnessMap,
      bumpMap: leather.bumpMap,
      bumpScale: 0.028,
      roughness: 0.92,
      metalness: 0.06
    });
    const skylightMat = new THREE.MeshStandardMaterial({
      map: skylightTex,
      emissiveMap: skylightTex,
      emissive: 0xfaf3e6,
      emissiveIntensity: 0.38,
      roughness: 0.58
    });
    const clerestoryMat = new THREE.MeshStandardMaterial({
      map: clerestoryTex,
      emissiveMap: clerestoryTex,
      emissive: 0xf6ecdc,
      emissiveIntensity: 0.40,
      roughness: 0.38
    });
    const coveWarmMat = new THREE.MeshStandardMaterial({
      color: 0xf8f0e2,
      emissive: 0xf1dec2,
      emissiveIntensity: 0.46,
      roughness: 0.35
    });
    const bulbHdrMat = new THREE.MeshStandardMaterial({
      color: 0xfcf8ef,
      emissive: 0xf5e2bf,
      emissiveIntensity: 0.68,
      roughness: 0.24
    });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x2b2928, roughness: 0.45, metalness: 0.82 });
    const aoCircleMat = new THREE.MeshBasicMaterial({ map: aoCircleTex, transparent: true, opacity: 0.72, depthWrite: false });
    const aoPillMat = new THREE.MeshBasicMaterial({ map: aoPillTex, transparent: true, opacity: 0.76, depthWrite: false });
    const aoEdgeMat = new THREE.MeshBasicMaterial({ map: aoEdgeTex, transparent: true, opacity: 0.62, depthWrite: false });
    const aoUnitPlane = new THREE.PlaneGeometry(1, 1);

    // Reuse existing bundled high-resolution photographs asynchronously with zero fallback flash
    loadOptionalAssetTexture(THREE, 'assets/bench_oak.jpg', {
      srgb: true,
      repeatX: 2.2,
      repeatY: 1.0,
      maxAniso,
      registry: optionalLoadedTextures,
      isDisposed: () => isDisposed,
      onLoaded: (tex) => {
        benchOakMat.map = tex;
        benchOakMat.color.setHex(0xc9b092);
        benchOakMat.needsUpdate = true;
      }
    });
    loadOptionalAssetTexture(THREE, 'assets/brushed_steel.jpg', {
      srgb: true,
      repeatX: 1.8,
      repeatY: 1.8,
      maxAniso,
      registry: optionalLoadedTextures,
      isDisposed: () => isDisposed,
      onLoaded: (tex) => {
        steelMat.map = tex;
        steelMat.needsUpdate = true;
      }
    });

    // ── Floor, inlaid Rotunda mosaic medallion & split woven ceremonial runner ──
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallW + 0.6, hallL), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const mosaicDisk = new THREE.Mesh(new THREE.CircleGeometry(7.72, 72), mosaicMat);
    mosaicDisk.rotation.x = -Math.PI / 2;
    mosaicDisk.position.y = 0.004;
    mosaicDisk.receiveShadow = true;
    const mosaicRim = new THREE.Mesh(new THREE.RingGeometry(7.68, 7.80, 72), brassMat);
    mosaicRim.rotation.x = -Math.PI / 2;
    mosaicRim.position.y = 0.009;
    scene.add(mosaicDisk, mosaicRim);

    // Split crimson-gold runners so they stop cleanly against the circular mosaic border
    const runnerGeo = new THREE.PlaneGeometry(3.36, runnerSegLen);
    const runnerTrimGeo = new THREE.PlaneGeometry(0.09, runnerSegLen);
    for (const dir of [-1, 1]) {
      const rz = dir * (rotundaHalfZ - 0.68 + runnerSegLen * 0.5);
      const seg = new THREE.Mesh(runnerGeo, runnerMat);
      seg.rotation.x = -Math.PI / 2;
      seg.position.set(0, 0.010, rz);
      seg.receiveShadow = true;
      scene.add(seg);
      for (const rx of [-1.72, 1.72]) {
        const trim = new THREE.Mesh(runnerTrimGeo, brassMat);
        trim.rotation.x = -Math.PI / 2;
        trim.position.set(rx, 0.013, rz);
        scene.add(trim);
      }
    }

    // Continuous subtle wall-floor ambient occlusion crease strips
    const wallAoGeo = new THREE.PlaneGeometry(1.55, hallL);
    for (const sx of [-1, 1]) {
      const strip = new THREE.Mesh(wallAoGeo, aoEdgeMat);
      strip.rotation.x = -Math.PI / 2;
      if (sx > 0) strip.rotation.z = Math.PI;
      strip.position.set(sx * (hallW * 0.5 - 0.775), 0.007, 0);
      scene.add(strip);
    }

    // Double-sided architectural era banners suspended on twin brass-fitted cables beneath interior portal arches
    const tiSorted = SCIENCE_MUSEUM_SCIENTISTS.filter((s) => s.origin === 'turk-islam');
    const wSorted = SCIENCE_MUSEUM_SCIENTISTS.filter((s) => s.origin === 'world');
    const sortedPortals = [...portalZs].sort((a, b) => a - b);
    const innerPortals = sortedPortals.filter((pz) => Math.abs(pz) > rotundaHalfZ + 0.5 && Math.abs(pz) < halfL - 5);
    const chamberSubs = [
      'ÇAĞDAŞ FİZİK & EVRENİN SINIRLARI',
      'MİMARİ, MATEMATİK & KUANTUM ÇAĞI',
      'MEKANİK, MÜHENDİSLİK & ELEKTROMANYETİZMA',
      'OPTİK, ASTRONOMİ & KLASİK MEKANİK'
    ];
    const eraLabels = innerPortals.map((pz, i) => {
      const pIdx = sortedPortals.indexOf(pz);
      const northBound = pIdx > 0 ? sortedPortals[pIdx - 1] : -halfL;
      const inChamber = (_item, slot) => slotZs[slot] > northBound && slotZs[slot] < pz;
      const tiCh = tiSorted.filter(inChamber);
      const wCh = wSorted.filter(inChamber);
      return [
        `TÜRK-İSLAM ${formatWingEraRange(tiCh)}  ·  DÜNYA ${formatWingEraRange(wCh)}`,
        chamberSubs[i] || chamberSubs[chamberSubs.length - 1]
      ];
    });
    const bannerW = 4.9;
    const bannerH = 0.94;
    const bannerY = 7.05;
    const hangX = bannerW * 0.41;
    const archSpanHalfW = 7.35;
    const archSpringY = 6.15;
    const archRiseH = 3.45;
    const archAnchorY = archSpringY + archRiseH * Math.sqrt(Math.max(0.05, 1 - (hangX / archSpanHalfW) ** 2));
    const bannerBotAnchorY = bannerY + bannerH * 0.5 + 0.032;
    const hangCableLen = Math.max(0.4, archAnchorY - bannerBotAnchorY);
    const bannerCoreGeo = new THREE.BoxGeometry(bannerW + 0.08, bannerH + 0.06, 0.055);
    const bannerFaceGeo = new THREE.PlaneGeometry(bannerW, bannerH);
    const bannerRailGeo = new THREE.CylinderGeometry(0.032, 0.032, bannerW + 0.34, 12);
    const bannerFinialGeo = new THREE.SphereGeometry(0.052, 10, 8);
    const bannerCableGeo = new THREE.CylinderGeometry(0.011, 0.011, hangCableLen, 8);
    const bannerRosetteGeo = new THREE.CylinderGeometry(0.065, 0.048, 0.05, 12);
    const bannerClampGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.075, 10);

    innerPortals.forEach((pz, i) => {
      const pair = eraLabels[i] || eraLabels[eraLabels.length - 1];
      const bTex = buildTimelineFloorTexture(THREE, pair[0], pair[1], maxAniso);
      const bFaceMat = new THREE.MeshStandardMaterial({
        map: bTex,
        emissive: 0xffffff,
        emissiveMap: bTex,
        emissiveIntensity: 0.24,
        roughness: 0.44,
        metalness: 0.14
      });
      const bannerGrp = new THREE.Group();
      bannerGrp.position.set(0, 0, pz);

      const core = new THREE.Mesh(bannerCoreGeo, darkBrassMat);
      core.position.y = bannerY;
      const frontFace = new THREE.Mesh(bannerFaceGeo, bFaceMat);
      frontFace.position.set(0, bannerY, 0.031);
      const backFace = new THREE.Mesh(bannerFaceGeo, bFaceMat);
      backFace.rotation.y = Math.PI;
      backFace.position.set(0, bannerY, -0.031);
      bannerGrp.add(core, frontFace, backFace);

      for (const ry of [bannerY + bannerH * 0.5 + 0.032, bannerY - bannerH * 0.5 - 0.032]) {
        const rail = new THREE.Mesh(bannerRailGeo, brassMat);
        rail.rotation.z = Math.PI / 2;
        rail.position.y = ry;
        bannerGrp.add(rail);
        for (const fx of [-(bannerW * 0.5 + 0.18), bannerW * 0.5 + 0.18]) {
          const fin = new THREE.Mesh(bannerFinialGeo, brassMat);
          fin.position.set(fx, ry, 0);
          bannerGrp.add(fin);
        }
      }

      for (const sx of [-hangX, hangX]) {
        const cable = new THREE.Mesh(bannerCableGeo, cableMat);
        cable.position.set(sx, bannerBotAnchorY + hangCableLen * 0.5, 0);
        const rosette = new THREE.Mesh(bannerRosetteGeo, brassMat);
        rosette.position.set(sx, archAnchorY - 0.015, 0);
        const clamp = new THREE.Mesh(bannerClampGeo, brassMat);
        clamp.position.set(sx, bannerBotAnchorY + 0.03, 0);
        bannerGrp.add(cable, rosette, clamp);
      }

      scene.add(bannerGrp);
    });

    // ── Perimeter walls, smoked-walnut dado wainscoting & sculpted entablature cornice ──
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.6, hallH + 0.8, hallL + 0.8), wallMat);
    wallL.position.set(-hallW * 0.5 - 0.3, (hallH + 0.8) * 0.5, 0);
    wallL.receiveShadow = true;
    const wallR = wallL.clone();
    wallR.position.x = hallW * 0.5 + 0.3;
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(hallW + 1.4, hallH + 0.8, 0.6), wallMat);
    wallN.position.set(0, (hallH + 0.8) * 0.5, -halfL - 0.3);
    const wallS = wallN.clone();
    wallS.position.z = halfL + 0.3;
    scene.add(wallL, wallR, wallN, wallS);

    for (const sx of [-1, 1]) {
      const baseBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, hallL), darkMarbleMat);
      baseBoard.position.set(sx * (hallW * 0.5 - 0.09), 0.08, 0);
      const dado = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, hallL), wainscotMat);
      dado.position.set(sx * (hallW * 0.5 - 0.06), 0.59, 0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, hallL), brassMat);
      rail.position.set(sx * (hallW * 0.5 - 0.08), 1.03, 0);

      // Continuous recessed architrave ledge & projecting entablature frieze above niches
      const friezeLower = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, hallL), colStoneMat);
      friezeLower.position.set(sx * (hallW * 0.5 - 0.21), 5.62, 0);
      const friezeBrass = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, hallL), brassMat);
      friezeBrass.position.set(sx * (hallW * 0.5 - 0.23), 5.72, 0);
      const friezeBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, hallL), ceilingTrimMat);
      friezeBand.position.set(sx * (hallW * 0.5 - 0.14), 6.20, 0);
      const crownCornice = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, hallL), colStoneMat);
      crownCornice.position.set(sx * (hallW * 0.5 - 0.26), 6.76, 0);
      const coveGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, hallL), coveWarmMat);
      coveGlow.position.set(sx * (hallW * 0.5 - 0.42), 6.89, 0);

      scene.add(baseBoard, dado, rail, friezeLower, friezeBrass, friezeBand, crownCornice, coveGlow);
    }

    // Solid light-tight wing ceiling roofs strictly flanking the Rotunda opening
    const wingRoofLen = halfL - rotundaHalfZ + 0.6;
    const wingRoofGeo = new THREE.PlaneGeometry(hallW + 1.0, wingRoofLen);
    for (const dir of [-1, 1]) {
      const roof = new THREE.Mesh(wingRoofGeo, ceilingCofferMat);
      roof.rotation.x = Math.PI / 2;
      roof.position.set(0, 10.55, dir * (rotundaHalfZ + wingRoofLen * 0.5 - 0.2));
      scene.add(roof);
    }

    // ── Recessed dark limewash exhibition alcoves & individual bay pilasters ──
    const pilShaftGeo = new THREE.BoxGeometry(0.44, 4.48, 0.36);
    const pilBaseGeo = new THREE.BoxGeometry(0.50, 0.16, 0.44);
    const pilCapGeo = new THREE.BoxGeometry(0.52, 0.14, 0.46);
    const pilInlayGeo = new THREE.BoxGeometry(0.03, 3.88, 0.04);

    const addEngagedPilaster = (sx, pz) => {
      const px = sx * (hallW * 0.5 - 0.20);
      const shaft = new THREE.Mesh(pilShaftGeo, colStoneMat);
      shaft.position.set(px, 3.30, pz);
      const base = new THREE.Mesh(pilBaseGeo, darkMarbleMat);
      base.position.set(px, 1.14, pz);
      const cap = new THREE.Mesh(pilCapGeo, brassMat);
      cap.position.set(px, 5.47, pz);
      const inlay = new THREE.Mesh(pilInlayGeo, brassMat);
      inlay.position.set(sx * (hallW * 0.5 - 0.425), 3.30, pz);
      scene.add(shaft, base, cap, inlay);
    };

    const chandelierMats = { brass: brassMat, cable: cableMat, bulb: bulbHdrMat };
    const seenChamberZ = new Set();

    for (const ch of chambers) {
      const key = ch.zCenter.toFixed(2);
      if (seenChamberZ.has(key)) continue;
      seenChamberZ.add(key);

      // Deep velvety limewash backing panels along both flanks of the chamber
      const nicheGeo = new THREE.PlaneGeometry(ch.span - 0.9, 4.50);
      for (const sx of [-1, 1]) {
        const panel = new THREE.Mesh(nicheGeo, sx < 0 ? nicheTIMat : nicheWorldMat);
        panel.position.set(sx * (hallW * 0.5 - 0.04), 3.30, ch.zCenter);
        panel.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(panel);
      }

      // Engaged travertine pilasters framing each individual scientist niche inside the chamber
      const localSlots = slotZs.filter((z) => z > ch.zNear && z < ch.zFar).sort((a, b) => a - b);
      for (let i = 0; i < localSlots.length - 1; i++) {
        const midZ = (localSlots[i] + localSlots[i + 1]) * 0.5;
        addEngagedPilaster(-1, midZ);
        addEngagedPilaster(1, midZ);
      }

      // Coffered dark-walnut side ceiling soffits bordering a recessed alabaster skylight laylight
      const cofferW = 7.4;
      const sideSoffitGeo = new THREE.BoxGeometry(cofferW, 0.36, ch.span - 0.9);
      for (const sx of [-1, 1]) {
        const soffit = new THREE.Mesh(sideSoffitGeo, ceilingCofferMat);
        soffit.position.set(sx * (hallW * 0.5 - cofferW * 0.5), 8.48, ch.zCenter);
        scene.add(soffit);
        // Sculpted recessed ceiling coffer frames (3 per side per chamber)
        for (const off of [-ch.span * 0.28, 0, ch.span * 0.28]) {
          const cf = new THREE.Mesh(new THREE.BoxGeometry(cofferW - 1.5, 0.16, ch.span * 0.24), ceilingTrimMat);
          cf.position.set(sx * (hallW * 0.5 - cofferW * 0.5), 8.24, ch.zCenter + off);
          scene.add(cf);
        }
      }

      // Vertical recessed skylight well sidewalls connecting y = 8.48 soffit up to y = 9.75 laylight
      const skyW = hallW - cofferW * 2; // 7.2 m
      const skyLen = ch.span - 1.3;
      const wellSideGeo = new THREE.BoxGeometry(0.18, 1.35, skyLen);
      for (const sx of [-1, 1]) {
        const ws = new THREE.Mesh(wellSideGeo, archStoneMat);
        ws.position.set(sx * (skyW * 0.5), 9.10, ch.zCenter);
        const lip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, skyLen), brassMat);
        lip.position.set(sx * (skyW * 0.5), 8.34, ch.zCenter);
        scene.add(ws, lip);
      }

      const laylight = new THREE.Mesh(new THREE.PlaneGeometry(skyW, skyLen), skylightMat);
      laylight.rotation.x = Math.PI / 2;
      laylight.position.set(0, 9.74, ch.zCenter);
      scene.add(laylight);

      // Crisp dark-bronze architectural skylight grid mullions
      for (const mx of [-skyW * 0.25, 0, skyW * 0.25]) {
        const mLong = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, skyLen), ceilingTrimMat);
        mLong.position.set(mx, 9.69, ch.zCenter);
        scene.add(mLong);
      }
      for (let k = -2; k <= 2; k++) {
        const mCross = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.14, 0.10), ceilingTrimMat);
        mCross.position.set(0, 9.68, ch.zCenter + k * (skyLen / 5));
        scene.add(mCross);
      }

      // Suspended twin-ring spun-brass halo chandelier anchoring the chamber silhouette
      const chandy = createHaloChandelier(THREE, chandelierMats, 2.0, 2.38, isCompact ? 6 : 10);
      chandy.position.set(0, 7.36, ch.zCenter);
      scene.add(chandy);
    }

    // ── Monumental curved ExtrudeGeometry Triumphal Archway Portals + twin fluted columns ──
    const colCache = new Map();
    const portalDepth = 1.28;
    const innerHalfW = 7.35;
    const springY = 6.15;
    const archRise = 3.45;
    const portalGeo = createArchPortalGeometry(THREE, hallW * 0.5 + 0.15, innerHalfW, 10.45, springY, archRise, portalDepth);
    const portalTrimGeo = createArchTrimGeometry(THREE, innerHalfW - 0.02, springY, archRise, 0.18, portalDepth + 0.12);
    const keystoneGeo = new THREE.BoxGeometry(0.56, 0.84, portalDepth + 0.24);
    const jambCapGeo = new THREE.BoxGeometry(1.12, 0.22, portalDepth + 0.26);

    for (const pz of portalZs) {
      const archMesh = new THREE.Mesh(portalGeo, archStoneMat);
      archMesh.position.set(0, 0, pz);
      archMesh.receiveShadow = true;
      const trimMesh = new THREE.Mesh(portalTrimGeo, brassMat);
      trimMesh.position.set(0, 0, pz);
      const keystone = new THREE.Mesh(keystoneGeo, colStoneMat);
      keystone.position.set(0, springY + archRise + 0.12, pz);
      const keyBrass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, portalDepth + 0.29), brassMat);
      keyBrass.position.set(0, springY + archRise + 0.12, pz);
      scene.add(archMesh, trimMesh, keystone, keyBrass);

      for (const sx of [-1, 1]) {
        const jCap = new THREE.Mesh(jambCapGeo, brassMat);
        jCap.position.set(sx * (innerHalfW + 0.42), springY, pz);
        scene.add(jCap);

        const col = createFlutedColumn(THREE, springY - 0.10, 0.34, colStoneMat, brassMat, colCache);
        col.position.set(sx * (innerHalfW + 0.02), 0, pz);
        if (Math.abs(pz) <= rotundaHalfZ + 0.2) {
          col.traverse((m) => { if (m.isMesh) m.castShadow = true; });
        }
        scene.add(col);

        const ao = new THREE.Mesh(aoUnitPlane, aoCircleMat);
        ao.rotation.x = -Math.PI / 2;
        ao.position.set(sx * (innerHalfW + 0.02), 0.014, pz);
        ao.scale.set(1.65, 1.65, 1);
        scene.add(ao);

        portalColliders.push({
          side: sx,
          innerX: innerHalfW - 0.55,
          zMin: pz - portalDepth * 0.5 - 0.42,
          zMax: pz + portalDepth * 0.5 + 0.42
        });
      }
    }

    // ── GRAND CENTRAL CELESTIAL ROTUNDA (z = 0) ──
    // Flanking dark limewash hero niches honoring the central flagship scientists
    const heroNicheGeo = new THREE.PlaneGeometry(rotundaHalfZ * 2 - 1.4, 4.50);
    for (const sx of [-1, 1]) {
      const hp = new THREE.Mesh(heroNicheGeo, sx < 0 ? nicheTIMat : nicheWorldMat);
      hp.position.set(sx * (hallW * 0.5 - 0.04), 3.30, 0);
      hp.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(hp);
      addEngagedPilaster(sx, -2.65);
      addEngagedPilaster(sx, 2.65);
    }

    // Solid ExtrudeGeometry pendentive ceiling deck with a true circular cutout for the drum (r = 6.38m)
    const drumR = 6.38;
    const deckGeo = createRotundaDeckGeometry(THREE, hallW + 0.6, rotundaHalfZ * 2 + 0.4, drumR, 0.54);
    const deckMesh = new THREE.Mesh(deckGeo, ceilingCofferMat);
    deckMesh.rotation.x = Math.PI / 2;
    deckMesh.position.y = 8.84; // underside cleanly at y = 8.30m
    scene.add(deckMesh);

    // 8 monumental fluted travertine columns arranged around the drum ring (wide open N/S & E/W axes)
    const rotColR = 7.42;
    const rotAnglesDeg = [28, 56, 124, 152, -28, -56, -124, -152];
    for (const deg of rotAnglesDeg) {
      const rad = (deg * Math.PI) / 180;
      const cx = Math.cos(rad) * rotColR;
      const cz = Math.sin(rad) * rotColR;
      const col = createFlutedColumn(THREE, 8.30, 0.40, colStoneMat, brassMat, colCache);
      col.position.set(cx, 0, cz);
      col.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      scene.add(col);

      const ao = new THREE.Mesh(aoUnitPlane, aoCircleMat);
      ao.rotation.x = -Math.PI / 2;
      ao.position.set(cx, 0.014, cz);
      ao.scale.set(2.05, 2.05, 1);
      scene.add(ao);
      columnColliders.push({ x: cx, z: cz, r: 0.82 });
    }

    // Stepped circular architectural drum (y = 8.30m .. 11.15m) with 16 arched clerestory windows
    const drumWall = new THREE.Mesh(
      new THREE.CylinderGeometry(drumR + 0.14, drumR + 0.14, 3.08, 56, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x292522, roughness: 0.78, side: THREE.BackSide })
    );
    drumWall.position.y = 9.80;
    scene.add(drumWall);

    const lowerCollar = new THREE.Mesh(createDrumCollarGeometry(THREE, drumR - 0.06, drumR + 0.34, 0.56, 56), colStoneMat);
    lowerCollar.position.y = 8.16;
    const lowerBrass = new THREE.Mesh(new THREE.TorusGeometry(drumR - 0.11, 0.065, 12, 64), brassMat);
    lowerBrass.rotation.x = Math.PI / 2;
    lowerBrass.position.y = 8.66;
    const upperCollar = new THREE.Mesh(createDrumCollarGeometry(THREE, drumR - 0.04, drumR + 0.32, 0.46, 56), colStoneMat);
    upperCollar.position.y = 10.78;
    const upperBrass = new THREE.Mesh(new THREE.TorusGeometry(drumR - 0.09, 0.06, 12, 64), brassMat);
    upperBrass.rotation.x = Math.PI / 2;
    upperBrass.position.y = 11.16;
    scene.add(lowerCollar, lowerBrass, upperCollar, upperBrass);

    const winCount = 16;
    const winGeo = new THREE.PlaneGeometry(1.52, 1.92);
    const drumPilGeo = new THREE.BoxGeometry(0.18, 2.18, 0.18);
    for (let i = 0; i < winCount; i++) {
      const a = (i / winCount) * Math.PI * 2;
      const win = new THREE.Mesh(winGeo, clerestoryMat);
      win.position.set(Math.cos(a) * (drumR + 0.02), 9.76, Math.sin(a) * (drumR + 0.02));
      win.lookAt(0, 9.76, 0);
      scene.add(win);

      const pa = a + Math.PI / winCount;
      const dp = new THREE.Mesh(drumPilGeo, brassMat);
      dp.position.set(Math.cos(pa) * (drumR - 0.01), 9.76, Math.sin(pa) * (drumR - 0.01));
      dp.lookAt(0, 9.76, 0);
      scene.add(dp);
    }

    // Twinkling ShaderMaterial celestial planetarium hemisphere dome + gilded meridian ribs + oculus
    const domeR = drumR + 0.06;
    const domeBaseY = 11.12;
    const starryTex = buildStarryDomeTexture(THREE);
    celestialDomeMat = createCelestialDomeMaterial(THREE, starryTex, domeR);
    const starDome = new THREE.Mesh(
      new THREE.SphereGeometry(domeR, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.5),
      celestialDomeMat
    );
    starDome.position.y = domeBaseY;
    scene.add(starDome);

    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(domeR - 0.06, 0.048, 8, 44, Math.PI), brassMat);
      rib.position.y = domeBaseY;
      rib.rotation.y = (i / 6) * Math.PI;
      scene.add(rib);
    }
    for (const latDeg of [28, 56]) {
      const lat = (latDeg * Math.PI) / 180;
      const ring = new THREE.Mesh(new THREE.TorusGeometry((domeR - 0.07) * Math.cos(lat), 0.036, 8, 56), darkBrassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = domeBaseY + (domeR - 0.07) * Math.sin(lat);
      scene.add(ring);
    }

    const oculusR = 1.38;
    const oculusY = domeBaseY + Math.sqrt(Math.max(0.1, domeR * domeR - oculusR * oculusR));
    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(oculusR, 0.11, 14, 48), brassMat);
    oculusRing.rotation.x = Math.PI / 2;
    oculusRing.position.y = oculusY;
    const oculusPane = new THREE.Mesh(
      new THREE.CircleGeometry(oculusR - 0.04, 40),
      new THREE.MeshStandardMaterial({
        map: skylightTex,
        emissiveMap: skylightTex,
        emissive: 0xfaf2e4,
        emissiveIntensity: 0.56,
        roughness: 0.34
      })
    );
    oculusPane.rotation.x = Math.PI / 2;
    oculusPane.position.y = oculusY + 0.04;
    scene.add(oculusRing, oculusPane);

    // Silky Fresnel volumetric daylight shaft descending from the oculus onto the Foucault Pendulum
    const oculusBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.30, 3.95, 16.5, 40, 1, true),
      createVolumetricBeamMaterial(THREE, 0xf6ecd8, 0.040, 0.88)
    );
    oculusBeam.position.y = 8.95;
    scene.add(oculusBeam);

    dustMotes = isCompact ? null : createDustMotesSystem(THREE, 110, 1.3, 15.8, 3.6, 1.28);
    if (dustMotes) scene.add(dustMotes);

    // Sculpted Foucault Pendulum Sanctuary (LatheGeometry parapet, engraved dial, 24 turned pins, ornate bob)
    const rotunda = new THREE.Group();
    const pitAo = new THREE.Mesh(aoUnitPlane, aoCircleMat);
    pitAo.rotation.x = -Math.PI / 2;
    pitAo.position.y = 0.012;
    pitAo.scale.set(8.6, 8.6, 1);
    const parapet = new THREE.Mesh(createParapetProfileGeometry(THREE), darkMarbleMat);
    parapet.receiveShadow = true;
    parapet.castShadow = true;
    const handrail = new THREE.Mesh(new THREE.TorusGeometry(3.17, 0.068, 14, 64), brassMat);
    handrail.rotation.x = Math.PI / 2;
    handrail.position.y = 0.60;
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(2.94, 64),
      new THREE.MeshStandardMaterial({
        map: buildAzimuthDialTexture(THREE, maxAniso),
        roughness: 0.34,
        metalness: 0.22
      })
    );
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.42;
    dial.receiveShadow = true;
    rotunda.add(pitAo, parapet, handrail, dial);

    const pinGeo = createTurnedPinGeometry(THREE);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const pinMat = new THREE.MeshStandardMaterial({
        color: 0xf0cf7b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.14,
        roughness: 0.24,
        metalness: 0.86
      });
      foucaultPinMats.push(pinMat);
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(Math.cos(a) * 2.82, 0.56, Math.sin(a) * 2.82);
      rotunda.add(pin);
    }

    // Rotating pierced brass armillary crown beneath the oculus
    rotundaCrown = new THREE.Group();
    rotundaCrown.position.y = oculusY - 0.68;
    const cRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.036, 10, 40), brassMat);
    cRing1.rotation.x = Math.PI / 2;
    const cRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.026, 8, 32), brassMat);
    cRing2.rotation.set(0.55, 0.4, 0);
    rotundaCrown.add(cRing1, cRing2);
    rotunda.add(rotundaCrown);

    const anchorY = oculusY - 0.06;
    const pendLen = anchorY - 1.44;
    foucaultPendLen = pendLen;
    foucaultPivot = new THREE.Group();
    foucaultPivot.position.set(0, anchorY, 0);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, pendLen, 8), cableMat);
    wire.position.y = -pendLen * 0.5;
    const bob = new THREE.Mesh(createFoucaultBobGeometry(THREE), brassMat);
    bob.position.y = -pendLen;
    bob.castShadow = true;
    const bobBand = new THREE.Mesh(new THREE.TorusGeometry(0.472, 0.024, 10, 36), darkBrassMat);
    bobBand.rotation.x = Math.PI / 2;
    bobBand.position.y = -pendLen;
    for (const pm of [parapet, handrail, dial, bob, bobBand]) {
      pm.userData.pickRole = 'foucault';
      foucaultPickMeshes.push(pm);
    }
    foucaultPivot.add(wire, bob, bobBand);
    rotunda.add(foucaultPivot);
    scene.add(rotunda);

    // ── North Grand Apse Focal Wall (hero armillary sculpture + wing header friezes) ──
    const apseZ = -halfL + 0.06;
    const apseBacking = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.8), nicheWorldMat);
    apseBacking.position.set(0, 3.55, apseZ + 0.02);
    const apseFrame = new THREE.Mesh(createSteppedFrameGeometry(THREE, 5.1, 6.3, 0.34, 0.24), colStoneMat);
    apseFrame.position.set(0, 3.55, apseZ);
    const apseScallop = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 6.6),
      new THREE.MeshBasicMaterial({ map: buildWallScallopTexture(THREE), color: 0xffe4b2, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    apseScallop.position.set(0, 3.55, apseZ + 0.05);
    const armillary = createNorthArmillaryMonument(THREE, { stone: colStoneMat, brass: brassMat, darkBrass: darkBrassMat, bulb: bulbHdrMat });
    armillaryWorldZ = -halfL + 2.05;
    armillary.position.set(0, 0, armillaryWorldZ);
    columnColliders.push({ x: 0, z: armillaryWorldZ, r: 1.68 });
    northArmillaryRotor = armillary.userData.rotor || null;
    northArmillaryTiltPivot = armillary.userData.tiltPivot || null;
    northArmillaryEcliptic = armillary.userData.eclipticRing || null;
    armillaryRingMats = armillary.userData.ringMats || null;
    for (const mesh of (armillary.userData.pickables || [])) {
      mesh.userData.pickRole = 'armillary';
      armillaryPickMeshes.push(mesh);
    }
    applyArmillaryVisuals();
    scene.add(apseBacking, apseFrame, apseScallop, armillary);

    const tiBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 1.08),
      new THREE.MeshStandardMaterial({ map: buildWingBannerTexture(THREE, 'TÜRK-İSLAM BİLİM TARİHİ KANADI', 'SOL GALERİ', '#e5bf6a', maxAniso), roughness: 0.38, metalness: 0.16 })
    );
    tiBanner.position.set(-6.5, 5.4, apseZ + 0.10);
    const wBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 1.08),
      new THREE.MeshStandardMaterial({ map: buildWingBannerTexture(THREE, 'DÜNYA BİLİM TARİHİ KANADI', 'SAĞ GALERİ', '#9cc8e8', maxAniso), roughness: 0.38, metalness: 0.16 })
    );
    wBanner.position.set(6.5, 5.4, apseZ + 0.10);
    scene.add(tiBanner, wBanner);

    // ── South Grand Entrance Vestibule (recessed bronze double doors + monumental lintel) ──
    const southZ = halfL - 0.06;
    const doorSurround = new THREE.Mesh(createSteppedFrameGeometry(THREE, 4.8, 5.2, 0.42, 0.28), colStoneMat);
    doorSurround.rotation.y = Math.PI;
    doorSurround.position.set(0, 2.68, southZ);
    const doorBrassTrim = new THREE.Mesh(createSteppedFrameGeometry(THREE, 4.72, 5.12, 0.08, 0.32), brassMat);
    doorBrassTrim.rotation.y = Math.PI;
    doorBrassTrim.position.set(0, 2.68, southZ);
    for (const sx of [-1.18, 1.18]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.30, 5.08, 0.14), bronzeDoorMat);
      leaf.position.set(sx, 2.54, southZ - 0.08);
      for (const py of [1.25, 2.85, 4.18]) {
        const inset = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.05, 0.18), darkBrassMat);
        inset.position.set(sx, py, southZ - 0.09);
        scene.add(inset);
      }
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 24), brassMat);
      handle.position.set(sx * 0.22, 1.75, southZ - 0.20);
      scene.add(leaf, handle);
    }
    const lintel = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.08),
      new THREE.MeshStandardMaterial({ map: buildEntranceLintelTexture(THREE, 'BİLİM TARİHİ MÜZESİ', 'İNSANLIĞIN KEŞİF MİRASI', maxAniso), roughness: 0.38, metalness: 0.18 })
    );
    lintel.rotation.y = Math.PI;
    lintel.position.set(0, 6.28, southZ - 0.10);
    scene.add(doorSurround, doorBrassTrim, lintel);

    // ── South foyer angled welcome lectern with dynamic wing year spans ──
    const welcomeTex = buildWelcomeBoardTexture(THREE, tiSorted, wSorted, maxAniso);
    const lectern = createEntranceLectern(
      THREE,
      { stone: darkMarbleMat, wood: pedWoodMat, brass: brassMat, darkBrass: darkBrassMat, aoUnitPlane, aoPillMat },
      welcomeTex
    );
    lectern.position.set(0, 0, 52.35);
    scene.add(lectern);
    benchColliders.push({ z: 52.35, halfX: 1.06, halfZ: 0.60 });

    // ── Sculpted travertine urn planters with branching indoor olive trees ──
    const urnCache = {};
    const urnMats = {
      stone: colStoneMat,
      brass: brassMat,
      soil: new THREE.MeshStandardMaterial({ color: 0x261e17, roughness: 0.96 }),
      bark: new THREE.MeshStandardMaterial({ color: 0x4b3b2d, roughness: 0.92 }),
      leaf: new THREE.MeshStandardMaterial({ color: 0x4a5d43, roughness: 0.82 }),
      leafLight: new THREE.MeshStandardMaterial({ color: 0x627756, roughness: 0.78 }),
      aoUnitPlane,
      aoCircleMat
    };
    const urnPositions = [
      [-6.35, rotundaHalfZ + 1.25],
      [6.35, rotundaHalfZ + 1.25],
      [-6.35, -rotundaHalfZ - 1.25],
      [6.35, -rotundaHalfZ - 1.25],
      [-4.6, -halfL + 1.75],
      [4.6, -halfL + 1.75],
      [-4.6, halfL - 1.75],
      [4.6, halfL - 1.75]
    ];
    for (const [ux, uz] of urnPositions) {
      const urn = createUrnPlanter(THREE, urnMats, urnCache);
      urn.position.set(ux, 0, uz);
      urn.rotation.y = (ux * 0.7 + uz * 0.3);
      scene.add(urn);
      columnColliders.push({ x: ux, z: uz, r: 0.68 });
    }

    // ── Upholstered oak & tufted-leather museum banquettes (outer chambers keep Rotunda approach clear) ──
    const benchMats = { oak: benchOakMat, leather: leatherMat, steel: steelMat, brass: brassMat, aoUnitPlane, aoPillMat };
    for (const ch of chambers) {
      if (ch.index === 0) continue;
      const bench = createMuseumBench(THREE, benchMats);
      bench.position.set(0, 0, ch.zCenter);
      scene.add(bench);
      benchColliders.push({ z: ch.zCenter, halfX: 0.98, halfZ: 1.92 });
    }

    mergeStaticSubtree(THREE, scene, {
      dynamicObjects: new Set([rotunda, armillary, dustMotes, oculusBeam].filter(Boolean)),
      minGroupSize: 2,
      chunkSize: 20
    });

    return { brassMat, darkBrassMat, steelMat, pedWoodMat, darkMarbleMat, aoUnitPlane, aoCircleMat };
  }

  function buildScientistExhibits(shared, maxAniso) {
    exhibitNodes.length = 0;
    pickMeshes.length = 0;

    const { brassMat, darkBrassMat, steelMat, pedWoodMat, darkMarbleMat, aoUnitPlane, aoCircleMat } = shared;
    const pedVelvetMat = new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.94, metalness: 0.04 });
    const pedLedRimMat = new THREE.MeshStandardMaterial({ color: 0xfaf4e6, emissive: 0xf3e2c2, emissiveIntensity: 0.58, roughness: 0.25 });
    const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfcf6e8, emissive: 0xf5e3c1, emissiveIntensity: 0.74, roughness: 0.25 });
    const velvetRopeMat = new THREE.MeshStandardMaterial({ color: 0x6d1824, roughness: 0.86, metalness: 0.04 });
    const glassCaseMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xeaf4ff, roughness: 0.04, metalness: 0.04, transparent: true, opacity: 0.19, clearcoat: 1.0, clearcoatRoughness: 0.04, depthWrite: false })
      : new THREE.MeshStandardMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0.20, depthWrite: false });
    const scallopTex = buildWallScallopTexture(THREE);

    // ── Shared sculpted geometries reused across all 50 exhibit bays ──
    const artW = 2.12;
    const artH = 2.65;
    const artCY = 3.28;

    const scallopGeo = new THREE.PlaneGeometry(3.26, 4.35);
    const frameBackGeo = new THREE.BoxGeometry(artW + 0.14, artH + 0.14, 0.055);
    const canvasGeo = new THREE.PlaneGeometry(artW, artH);
    const outerFrameGeo = createSteppedFrameGeometry(THREE, artW + 0.06, artH + 0.06, 0.135, 0.11);
    const innerFilletGeo = createSteppedFrameGeometry(THREE, artW, artH, 0.032, 0.065);
    const plaqueW = 1.88;
    const plaqueH = 0.43;
    const plaqueBackGeo = new THREE.BoxGeometry(plaqueW + 0.07, plaqueH + 0.07, 0.045);
    const plaqueFaceGeo = new THREE.PlaneGeometry(plaqueW, plaqueH);

    const gooseneckGeo = createGooseneckArmGeometry(THREE);
    const lampMountGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.035, 14);
    const lampShadeGeo = new THREE.CylinderGeometry(0.058, 0.072, 1.02, 16, 1, false, 0, Math.PI * 1.18);
    const lampBulbGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.88, 10);
    const spotBeamGeo = new THREE.ConeGeometry(1.48, 3.65, 22, 1, true);

    const stanchionGeo = createTurnedStanchionGeometry(THREE);
    const ropeLeftGeo = createCatenaryRopeGeometry(THREE, -1.16, 0.665, -0.38, 0.635, 0.15);
    const ropeRightGeo = createCatenaryRopeGeometry(THREE, 0.38, 0.635, 1.16, 0.665, 0.15);
    const claspGeo = new THREE.SphereGeometry(0.026, 8, 8);

    const glowRingGeo = new THREE.RingGeometry(0.57, 0.615, 36);
    const pedBaseStoneGeo = new THREE.BoxGeometry(0.84, 0.08, 0.84);
    const pedBaseBrassGeo = new THREE.BoxGeometry(0.78, 0.026, 0.78);
    const pedBodyGeo = new THREE.BoxGeometry(0.70, 0.66, 0.70);
    const pedTopBrassGeo = new THREE.BoxGeometry(0.77, 0.028, 0.77);
    const pedTopStoneGeo = new THREE.BoxGeometry(0.80, 0.052, 0.80);
    const pedVelvetGeo = new THREE.BoxGeometry(0.65, 0.022, 0.65);
    const pedLedFrameGeo = new THREE.RingGeometry(0.27, 0.295, 32);
    const vitrineGeo = new THREE.BoxGeometry(0.66, 0.56, 0.66);
    const cornerMullionGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.56, 6);
    const topMullionGeo = new THREE.BoxGeometry(0.668, 0.015, 0.015);

    const tiList = SCIENCE_MUSEUM_SCIENTISTS.map((sc, idx) => ({ sc, idx })).filter((x) => x.sc.origin === 'turk-islam');
    const wList = SCIENCE_MUSEUM_SCIENTISTS.map((sc, idx) => ({ sc, idx })).filter((x) => x.sc.origin === 'world');
    const sharedSlots = museumLayout.slotZs;

    const bayStaticRoot = new THREE.Group();
    bayStaticRoot.name = 'MuseumBayStaticProps';
    scene.add(bayStaticRoot);

    const placeWallGallery = (items, sideSign) => {
      const count = items.length;
      const wallX = sideSign * (museumLayout.hallW * 0.5 - 0.05);
      const faceRotY = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;

      items.forEach(({ sc, idx }, slot) => {
        const z = count === sharedSlots.length
          ? sharedSlots[slot]
          : (sharedSlots[0] ?? 40) - (count > 1 ? (slot / (count - 1)) * ((sharedSlots[0] ?? 40) * 2) : 0);
        const isTI = sc.origin === 'turk-islam';
        const frameMat = isTI ? brassMat : steelMat;
        const accentHex = isTI ? 0xeab308 : 0x38bdf8;
        const accentMat = new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.30,
          roughness: 0.22,
          metalness: 0.62
        });

        const grp = new THREE.Group();
        grp.position.set(wallX, 0, z);
        grp.rotation.y = faceRotY;

        const bayStatic = new THREE.Group();
        bayStatic.position.set(wallX, 0, z);
        bayStatic.rotation.y = faceRotY;

        // Soft IES-style wall light wash scallop on the dark limewash niche backing
        const scallopMat = new THREE.MeshBasicMaterial({
          map: scallopTex,
          color: isTI ? 0xf7ead2 : 0xe4eef9,
          transparent: true,
          opacity: 0.15,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const scallop = new THREE.Mesh(scallopGeo, scallopMat);
        scallop.position.set(0, 3.24, 0.02);

        // Stepped mitered ExtrudeGeometry frame + satin gold inner liner + portrait canvas
        const frameBack = new THREE.Mesh(frameBackGeo, darkMarbleMat);
        frameBack.position.set(0, artCY, 0.04);
        frameBack.userData.exhibitIndex = idx;

        const portraitTex = portraitTexturePool.getOrCreate(sc.id, () => buildScientistPortraitTexture(THREE, sc));
        const canvasMat = new THREE.MeshStandardMaterial({
          map: portraitTex,
          emissive: 0xffffff,
          emissiveMap: portraitTex,
          emissiveIntensity: 0.08,
          roughness: 0.42,
          metalness: 0.02
        });
        const canvasMesh = new THREE.Mesh(canvasGeo, canvasMat);
        canvasMesh.position.set(0, artCY, 0.072);
        canvasMesh.userData.exhibitIndex = idx;

        const outerFrame = new THREE.Mesh(outerFrameGeo, frameMat);
        outerFrame.position.set(0, artCY, 0.045);
        outerFrame.userData.exhibitIndex = idx;
        const innerFillet = new THREE.Mesh(innerFilletGeo, isTI ? darkBrassMat : brassMat);
        innerFillet.position.set(0, artCY, 0.06);
        bayStatic.add(innerFillet);

        // Engraved obsidian-and-brass museum nameplate plaque
        const plaqueY = 1.48;
        const plaqueBack = new THREE.Mesh(plaqueBackGeo, frameMat);
        plaqueBack.position.set(0, plaqueY, 0.032);
        bayStatic.add(plaqueBack);
        const plaqueFace = new THREE.Mesh(
          plaqueFaceGeo,
          new THREE.MeshStandardMaterial({
            map: buildMuseumPlaqueTexture(THREE, sc, maxAniso),
            roughness: 0.34,
            metalness: 0.16
          })
        );
        plaqueFace.position.set(0, plaqueY, 0.058);
        plaqueFace.userData.exhibitIndex = idx;

        // Twin curved gooseneck brass picture lamp + spun cylindrical half-hood + HDR glowing bulb
        const lampY = 4.92;
        for (const ax of [-0.30, 0.30]) {
          const mount = new THREE.Mesh(lampMountGeo, brassMat);
          mount.rotation.x = Math.PI / 2;
          mount.position.set(ax, lampY, 0.02);
          const arm = new THREE.Mesh(gooseneckGeo, brassMat);
          arm.position.set(ax, lampY, 0.02);
          bayStatic.add(mount, arm);
        }
        const shade = new THREE.Mesh(lampShadeGeo, brassMat);
        shade.rotation.set(0.38, 0, Math.PI / 2);
        shade.position.set(0, lampY + 0.04, 0.56);
        const bulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
        bulb.rotation.z = Math.PI / 2;
        bulb.position.set(0, lampY + 0.005, 0.55);
        bayStatic.add(shade, bulb);

        // Smooth Fresnel volumetric spotlight veil (custom ShaderMaterial)
        const spotBeamMat = createVolumetricBeamMaterial(THREE, isTI ? 0xf8ebd4 : 0xe6effa, 0.056, 0.80);
        const spotBeam = new THREE.Mesh(spotBeamGeo, spotBeamMat);
        spotBeam.position.set(0, 3.12, 0.38);
        spotBeam.rotation.x = -0.10;

        // Turned LatheGeometry brass stanchion posts + naturally draped catenary velvet guard ropes
        const vitZ = 1.38;
        for (const sx of [-1.16, 1.16]) {
          const post = new THREE.Mesh(stanchionGeo, brassMat);
          post.position.set(sx, 0, vitZ);
          const pAo = new THREE.Mesh(aoUnitPlane, aoCircleMat);
          pAo.rotation.x = -Math.PI / 2;
          pAo.position.set(sx, 0.014, vitZ);
          pAo.scale.set(0.54, 0.54, 1);
          bayStatic.add(post, pAo);
        }
        const ropeL = new THREE.Mesh(ropeLeftGeo, velvetRopeMat);
        ropeL.position.z = vitZ;
        const ropeR = new THREE.Mesh(ropeRightGeo, velvetRopeMat);
        ropeR.position.z = vitZ;
        bayStatic.add(ropeL, ropeR);
        for (const cx of [-0.38, 0.38]) {
          const eyelet = new THREE.Mesh(claspGeo, brassMat);
          eyelet.position.set(cx, 0.635, vitZ);
          bayStatic.add(eyelet);
        }

        // Pedestal contact shadow decal + restrained inlaid floor marker ring
        const pedAo = new THREE.Mesh(aoUnitPlane, aoCircleMat);
        pedAo.rotation.x = -Math.PI / 2;
        pedAo.position.set(0, 0.013, vitZ);
        pedAo.scale.set(1.52, 1.52, 1);
        bayStatic.add(pedAo);

        const glowRing = new THREE.Mesh(
          glowRingGeo,
          new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.22, depthWrite: false })
        );
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(0, 0.016, vitZ);

        // Stepped marble, walnut & brass display plinth with velvet interior deck & mullioned glass hood
        const pedBaseStone = new THREE.Mesh(pedBaseStoneGeo, darkMarbleMat);
        pedBaseStone.position.set(0, 0.04, vitZ);
        const pedBaseBrass = new THREE.Mesh(pedBaseBrassGeo, frameMat);
        pedBaseBrass.position.set(0, 0.093, vitZ);
        const ped = new THREE.Mesh(pedBodyGeo, pedWoodMat);
        ped.position.set(0, 0.436, vitZ);
        ped.receiveShadow = true;
        ped.userData.exhibitIndex = idx;
        const pedTopBrass = new THREE.Mesh(pedTopBrassGeo, frameMat);
        pedTopBrass.position.set(0, 0.78, vitZ);
        const pedTopStone = new THREE.Mesh(pedTopStoneGeo, darkMarbleMat);
        pedTopStone.position.set(0, 0.82, vitZ);
        const pedVelvet = new THREE.Mesh(pedVelvetGeo, pedVelvetMat);
        pedVelvet.position.set(0, 0.855, vitZ);
        const pedLedRing = new THREE.Mesh(pedLedFrameGeo, pedLedRimMat);
        pedLedRing.rotation.x = -Math.PI / 2;
        pedLedRing.position.set(0, 0.868, vitZ);
        bayStatic.add(pedBaseStone, pedBaseBrass, pedTopBrass, pedTopStone, pedVelvet, pedLedRing);

        const vitrine = new THREE.Mesh(vitrineGeo, glassCaseMat);
        vitrine.position.set(0, 1.145, vitZ);
        vitrine.userData.exhibitIndex = idx;

        for (const mx of [-0.33, 0.33]) {
          for (const mz of [-0.33, 0.33]) {
            const mull = new THREE.Mesh(cornerMullionGeo, frameMat);
            mull.position.set(mx, 1.145, vitZ + mz);
            bayStatic.add(mull);
          }
          const tBarZ = new THREE.Mesh(topMullionGeo, frameMat);
          tBarZ.rotation.y = Math.PI / 2;
          tBarZ.position.set(mx, 1.426, vitZ);
          const tBarX = new THREE.Mesh(topMullionGeo, frameMat);
          tBarX.position.set(0, 1.426, vitZ + mx);
          bayStatic.add(tBarZ, tBarX);
        }

        const artifact = createMiniatureExhibit(THREE, sc, brassMat, accentMat, glassCaseMat, darkBrassMat);
        artifact.position.set(0, 0.868, vitZ);
        const owningScene = scene;
        upgradeMuseumArtifactWithGLB(THREE, artifact, sc, () => !isDisposed && scene === owningScene);

        bayStaticRoot.add(bayStatic);
        grp.add(
          scallop, frameBack, canvasMesh, outerFrame,
          plaqueFace, spotBeam, glowRing, ped, vitrine, artifact
        );
        scene.add(grp);

        pickMeshes.push(canvasMesh, frameBack, outerFrame, plaqueFace, ped, vitrine);

        const viewX = sideSign < 0 ? wallX + 4.75 : wallX - 4.75;
        const targetYaw = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;
        const spotOriginX = wallX + (sideSign < 0 ? 1.55 : -1.55);
        exhibitNodes[idx] = {
          sc,
          index: idx,
          side: sideSign,
          category: getScientistCategory(sc),
          filteredMatch: true,
          worldPos: new THREE.Vector3(wallX, 2.6, z),
          spotOrigin: new THREE.Vector3(spotOriginX, 5.15, z),
          spotTarget: new THREE.Vector3(wallX + (sideSign < 0 ? 0.42 : -0.42), 2.55, z),
          viewPos: { x: viewX, y: 2.05, z },
          viewYaw: targetYaw,
          canvasMat,
          spotBeamMat,
          scallopMat,
          artifact,
          glowRing,
          minimapPos: null
        };
      });
    };

    placeWallGallery(tiList, -1);
    placeWallGallery(wList, 1);
    mergeStaticSubtree(THREE, bayStaticRoot, {
      minGroupSize: 2,
      chunkSize: 24
    });

    // Mount two architectural CC0 PBR grandfather clocks flanking the grand south entrance vestibule
    if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
      const owningScene = scene;
      const clockUrl = new URL('assets/models/cc0/grandfather_clock.glb', document.baseURI).href;
      void loadCityGLB(THREE, clockUrl, { cache: true }).then((clockRaw) => {
        if (isDisposed || scene !== owningScene) return;
        for (const [cx, cz, ry] of [[-5.6, 56.2, Math.PI * 0.92], [5.6, 56.2, -Math.PI * 0.92]]) {
          const clone = clockRaw.clone(true);
          const fitted = normalizeGLBToBox(THREE, clone, { targetSize: 2.55, fitBy: 'height', anchor: 'bottom', rotY: ry });
          columnColliders.push({ x: cx, z: cz, r: 0.65 });
          fitted.position.set(cx, 0, cz);
          owningScene.add(fitted);
        }
      }).catch(() => {});
    }
  }

  function renderMinimap() {
    if (!minimapCanvas) return;
    const ctx = minimapCanvas.getContext('2d');
    const W = minimapCanvas.width;
    const H = minimapCanvas.height;
    ctx.clearRect(0, 0, W, H);

    // Architectural obsidian-and-brass blueprint floorplan
    ctx.fillStyle = 'rgba(16, 15, 19, 0.90)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(214, 176, 92, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    const mapX = (wx) => W * 0.5 + (wx / 11.2) * (W * 0.40);
    const mapY = (wz) => H * 0.5 + (wz / (hallL * 0.5)) * (H * 0.45);

    // Projecting triumphal archway portal dividers
    ctx.strokeStyle = 'rgba(222, 196, 140, 0.42)';
    ctx.lineWidth = 2;
    for (const pz of museumLayout.portalZs) {
      const py = mapY(pz);
      ctx.beginPath();
      ctx.moveTo(5, py); ctx.lineTo(22, py);
      ctx.moveTo(W - 22, py); ctx.lineTo(W - 5, py);
      ctx.stroke();
    }

    // Split crimson runner carpet stopping at central rotunda medallion
    const rotR = 13;
    ctx.fillStyle = 'rgba(122, 28, 41, 0.52)';
    ctx.fillRect(W * 0.5 - 5.5, 10, 11, H * 0.5 - rotR - 10);
    ctx.fillRect(W * 0.5 - 5.5, H * 0.5 + rotR, 11, H * 0.5 - rotR - 10);

    ctx.fillStyle = 'rgba(42, 37, 34, 0.72)';
    ctx.strokeStyle = 'rgba(226, 188, 107, 0.68)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, rotR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    // Luminous gold diamond marking the interactive North Apse Armillary Sphere
    const armMx = W * 0.5;
    const armMy = mapY(armillaryWorldZ);
    const armR = armillaryOpen ? 6.2 : 5.0;
    ctx.save();
    ctx.translate(armMx, armMy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = armillaryOpen ? 'rgba(251, 191, 36, 0.36)' : 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(-armR - 2.4, -armR - 2.4, (armR + 2.4) * 2, (armR + 2.4) * 2);
    ctx.fillStyle = armillaryOpen ? '#fde68a' : '#f5b942';
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 1.1;
    ctx.fillRect(-armR * 0.72, -armR * 0.72, armR * 1.44, armR * 1.44);
    ctx.strokeRect(-armR * 0.72, -armR * 0.72, armR * 1.44, armR * 1.44);
    ctx.restore();

    // Softly pulsing Treasure Hunt corridor band along the target wing margin
    if (questRadarActive || passportPanelEl?.classList.contains('open')) {
      const activeQ = getActiveQuest();
      const qIdx = activeQ && SCIENTIST_INDEX_BY_ID.has(activeQ.targetId) ? SCIENTIST_INDEX_BY_ID.get(activeQ.targetId) : -1;
      const qNode = qIdx >= 0 ? exhibitNodes[qIdx] : null;
      if (qNode) {
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0045);
        const yA = mapY(qNode.worldPos.z - 8.2);
        const yB = mapY(qNode.worldPos.z + 8.2);
        const yTop = Math.max(6, Math.min(yA, yB));
        const yBot = Math.min(H - 6, Math.max(yA, yB));
        const bx = qNode.side < 0 ? 6 : W - 26;
        ctx.fillStyle = qNode.side < 0
          ? `rgba(245, 158, 11, ${(0.18 + pulse * 0.22).toFixed(3)})`
          : `rgba(56, 189, 248, ${(0.18 + pulse * 0.22).toFixed(3)})`;
        ctx.fillRect(bx, yTop, 20, Math.max(8, yBot - yTop));
        ctx.strokeStyle = qNode.side < 0
          ? `rgba(251, 191, 36, ${(0.52 + pulse * 0.34).toFixed(3)})`
          : `rgba(125, 211, 252, ${(0.52 + pulse * 0.34).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(bx + 0.5, yTop + 0.5, 19, Math.max(7, yBot - yTop - 1));
      }
    }

    // Mirror active scientist's Chain of Inspiration arcs on the floorplan mini-map
    if (activeIndex >= 0 && influenceArcsEnabled && exhibitNodes[activeIndex]) {
      const sNode = exhibitNodes[activeIndex];
      const sLinks = MUSEUM_INFLUENCE_LINKS[sNode.sc.id];
      if (sLinks) {
        const sx = sNode.side < 0 ? 14 : W - 14;
        const sy = mapY(sNode.worldPos.z);
        const drawMiniArcs = (ids, rgb) => {
          for (const tid of ids) {
            const tIdx = SCIENTIST_INDEX_BY_ID.has(tid) ? SCIENTIST_INDEX_BY_ID.get(tid) : -1;
            const tNode = tIdx >= 0 ? exhibitNodes[tIdx] : null;
            if (!tNode) continue;
            const tx = tNode.side < 0 ? 14 : W - 14;
            const ty = mapY(tNode.worldPos.z);
            const isHover = hoveredInfluenceIdx === tIdx;
            const alpha = hoveredInfluenceIdx >= 0 ? (isHover ? 0.96 : 0.22) : 0.62;
            const cx = sNode.side === tNode.side ? (sNode.side < 0 ? W * 0.42 : W * 0.58) : W * 0.5;
            const cy = (sy + ty) * 0.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(cx, cy, tx, ty);
            ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
            ctx.lineWidth = isHover ? 2.3 : 1.15;
            ctx.stroke();
          }
        };
        drawMiniArcs(sLinks.inspiredBy || [], '251, 191, 36');
        drawMiniArcs(sLinks.inspired || [], '56, 189, 248');
      }
    }

    // Plot all 50 scientist exhibits inside their chambers
    for (const node of exhibitNodes) {
      if (!node) continue;
      const mx = node.side < 0 ? 14 : W - 14;
      const my = mapY(node.worldPos.z);
      node.minimapPos = { x: mx, y: my };
      const visited = passport.visited.has(node.sc.id);
      const isActive = node.index === activeIndex;
      const dimmed = activeDiscipline !== 'all' && !node.filteredMatch;

      ctx.beginPath();
      ctx.arc(mx, my, isActive ? 4.2 : 2.5, 0, Math.PI * 2);
      if (isActive) {
        ctx.fillStyle = '#ffffff';
      } else if (dimmed) {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.24)';
      } else if (visited) {
        ctx.fillStyle = '#34d399';
      } else {
        ctx.fillStyle = node.side < 0 ? '#e5bf6a' : '#7dd3fc';
      }
      ctx.fill();
      if (isActive) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Live player position + FOV cone
    const px = mapX(camState.x);
    const py = mapY(camState.z);
    const dirX = -Math.sin(camState.yaw);
    const dirY = -Math.cos(camState.yaw);
    const ang = Math.atan2(dirY, dirX);

    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, ang - 0.45, ang + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function applyCameraPose() {
    if (!camera) return;
    camera.position.set(camState.x, camState.y, camState.z);
    const euler = new THREE.Euler(camState.pitch, camState.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  }

  function shortestAngleDelta(from, to) {
    let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function flyToPose(x, y, z, yaw, pitch = 0.04) {
    camState.tween = {
      startPos: [camState.x, camState.y, camState.z],
      endPos: [x, y, z],
      startYaw: camState.yaw,
      deltaYaw: shortestAngleDelta(camState.yaw, yaw),
      startPitch: camState.pitch,
      endPitch: pitch,
      t: 0,
      dur: 0.72
    };
  }

  function focusExhibit(index, opts = {}) {
    const node = exhibitNodes[index];
    if (!node) return;
    if (!opts.fromTour && isSpeaking && speakingScientistId !== node.sc.id) {
      stopAudio(false);
    }
    activeIndex = index;
    minimapDirty = true;
    setActiveWing(node.sc.origin);
    const sideShiftZ = node.side < 0 ? -0.94 : 0.94;
    flyToPose(node.viewPos.x, node.viewPos.y, node.viewPos.z + sideShiftZ, node.viewYaw, 0.14);
    showCard(node.sc, index);
    recordVisit(node.sc);
  }

  function stepExhibit(delta) {
    stopAudio(true);
    const total = SCIENCE_MUSEUM_SCIENTISTS.length;
    const next = activeIndex < 0 ? 0 : (activeIndex + delta + total) % total;
    focusExhibit(next);
  }

  function showCard(sc, idx) {
    if (!cardEl) return;
    hideArmillaryCard();
    const counter = overlayEl.querySelector('#museum3DCounter');
    if (counter) counter.textContent = `${idx + 1} / ${SCIENCE_MUSEUM_SCIENTISTS.length}`;

    const originEl = cardEl.querySelector('#m3dOrigin');
    originEl.textContent = sc.originLabel;
    originEl.className = `m3d-origin ${sc.origin}`;
    cardEl.querySelector('#m3dEra').textContent = sc.era;
    const portraitImg = cardEl.querySelector('#m3dPortraitImg');
    if (portraitImg) {
      const pSrc = getScientistPortraitUrl(sc.id);
      if (pSrc) {
        portraitImg.onerror = () => { portraitImg.style.display = 'none'; };
        portraitImg.src = pSrc;
        portraitImg.alt = `${sc.name} portresi`;
        portraitImg.style.display = '';
      } else {
        portraitImg.style.display = 'none';
      }
    }
    cardEl.querySelector('#m3dName').textContent = sc.name;
    cardEl.querySelector('#m3dField').textContent = sc.field;
    cardEl.querySelector('#m3dQuote').textContent = `“${sc.quote}”`;
    cardEl.querySelector('#m3dSummary').textContent = sc.summary;
    cardEl.querySelector('#m3dHighlight').innerHTML = `<strong>Bilime Katkısı:</strong> ${escapeHtml(sc.highlight)}`;

    // Render Chain of Inspiration ("İlham Zinciri") clickable scientist pills!
    const infWrap = cardEl.querySelector('#m3dInfluenceWrap');
    if (infWrap) {
      const links = MUSEUM_INFLUENCE_LINKS[sc.id];
      const byIds = links?.inspiredBy || [];
      const toIds = links?.inspired || [];
      const renderPills = (ids) => ids.map((tid) => {
        const tIdx = SCIENTIST_INDEX_BY_ID.has(tid) ? SCIENTIST_INDEX_BY_ID.get(tid) : -1;
        if (tIdx < 0) return '';
        const tSc = SCIENCE_MUSEUM_SCIENTISTS[tIdx];
        const shortName = tSc.name.replace(/\s*\([^)]+\)/g, '');
        return `<button type="button" class="m3d-inf-pill ${tSc.origin}" data-jump-idx="${tIdx}">${escapeHtml(shortName)}</button>`;
      }).join('');
      const parts = [];
      if (byIds.length || toIds.length) {
        parts.push(`<div class="m3d-inf-head"><span class="m3d-inf-title">İlham Zinciri</span><button type="button" id="btnMuseumToggleArcs" class="m3d-inf-toggle ${influenceArcsEnabled ? 'active' : ''}" aria-pressed="${influenceArcsEnabled}">${influenceArcsEnabled ? `${MUSEUM_UI_ICONS.arcOn}Yaylar Açık` : `${MUSEUM_UI_ICONS.arcOff}Yaylar Kapalı`}</button></div>`);
      }
      if (byIds.length) parts.push(`<div class="m3d-inf-row"><span class="m3d-inf-lbl"><i class="m3d-inf-dot by" aria-hidden="true"></i>Etkilendiği:</span>${renderPills(byIds)}</div>`);
      if (toIds.length) parts.push(`<div class="m3d-inf-row"><span class="m3d-inf-lbl"><i class="m3d-inf-dot to" aria-hidden="true"></i>İlham Verdiği:</span>${renderPills(toIds)}</div>`);
      infWrap.innerHTML = parts.join('');
      infWrap.style.display = parts.length ? '' : 'none';
      const arcToggle = infWrap.querySelector('#btnMuseumToggleArcs');
      if (arcToggle) {
        arcToggle.addEventListener('click', () => {
          influenceArcsEnabled = !influenceArcsEnabled;
          arcToggle.classList.toggle('active', influenceArcsEnabled);
          arcToggle.setAttribute('aria-pressed', String(influenceArcsEnabled));
          arcToggle.innerHTML = influenceArcsEnabled ? `${MUSEUM_UI_ICONS.arcOn}Yaylar Açık` : `${MUSEUM_UI_ICONS.arcOff}Yaylar Kapalı`;
          if (influenceArcsEnabled) rebuildInfluenceArcs(idx);
          else clearInfluenceArcs();
        });
      }
      infWrap.querySelectorAll('[data-jump-idx]').forEach((btn) => {
        const jIdx = Number(btn.dataset.jumpIdx);
        btn.addEventListener('pointerenter', () => setHoveredInfluenceArc(jIdx));
        btn.addEventListener('pointerleave', () => setHoveredInfluenceArc(-1));
        btn.addEventListener('focus', () => setHoveredInfluenceArc(jIdx));
        btn.addEventListener('blur', () => setHoveredInfluenceArc(-1));
        btn.addEventListener('click', () => {
          stopAudio(true);
          focusExhibit(jIdx);
        });
      });
    }
    hideFoucaultCard();
    rebuildInfluenceArcs(idx);

    const simBtn = cardEl.querySelector('#btnMuseumOpenSim');
    const sims = getSims?.() || [];
    const targetSim = sims.find((s) => s.code === sc.simCode);
    if (targetSim) {
      simBtn.textContent = `Deneyi Aç: ${sc.simCode} →`;
      simBtn.onclick = () => {
        close(false);
        onSelectSim?.(targetSim);
      };
    } else {
      simBtn.textContent = 'Kampüse Dön';
      simBtn.onclick = () => close();
    }

    const tuaBtn = cardEl.querySelector('#btnMuseumOpenTua');
    const tuaLink = TUA_LINKED_SCIENTISTS[sc.id];
    if (tuaBtn) {
      if (tuaLink && typeof onOpenTua === 'function') {
        tuaBtn.textContent = tuaLink.label;
        tuaBtn.hidden = false;
        tuaBtn.onclick = () => {
          stopAudio(true);
          close(false);
          onOpenTua(tuaLink.station);
        };
      } else {
        tuaBtn.hidden = true;
        tuaBtn.onclick = null;
      }
    }

    const artBtn = cardEl.querySelector('#btnMuseumOpenArtifacts');
    const ARTIFACT_LINKED_SCIENTISTS = {
      'ibnul-heysem': '🏛️ Bilim Eserleri: Karanlık Oda (Camera Obscura) →',
      'el-cezeri': '🏛️ Bilim Eserleri: Fil Su Saati →',
      'galileo': '🏛️ Bilim Eserleri: Eğik Düzlem ve Su Saati →',
      'newton': '🏛️ Bilim Eserleri: Optik Prizma Deneyi →',
      'faraday': '🏛️ Bilim Eserleri: İndüksiyon Demir Halkası →',
      'marie-curie': '🏛️ Bilim Eserleri: Radyoaktivite Elektrometresi →'
    };
    const artLabel = ARTIFACT_LINKED_SCIENTISTS[sc.id];
    if (artBtn) {
      if (artLabel) {
        artBtn.textContent = artLabel;
        artBtn.hidden = false;
        artBtn.onclick = async () => {
          stopAudio(true);
          close(false);
          try {
            const mod = await import('../campus_exhibitions.js');
            mod.openCampusExhibition('museum', {
              initialExhibit: sc.id,
              onOpenSim: (simCode) => {
                const hit = (getSims?.() || []).find((s) => s.code === simCode);
                if (hit) onSelectSim?.(hit);
              }
            });
          } catch (_) {}
        };
      } else {
        artBtn.hidden = true;
        artBtn.onclick = null;
      }
    }

    const inspectBtn = cardEl.querySelector('#btnMuseumInspectArtifact');
    if (inspectBtn) inspectBtn.onclick = () => openArtifactInspector(sc);

    cardEl.classList.add('open');
    cardEl.setAttribute('aria-hidden', 'false');
    updateAudioButtonUI();
  }

  function hideCard() {
    activeIndex = -1;
    clearInfluenceArcs();
    stopAudio(true);
    if (cardEl) {
      cardEl.classList.remove('open');
      cardEl.setAttribute('aria-hidden', 'true');
    }
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    camState.dragging = true;
    camState.lastX = ev.clientX;
    camState.lastY = ev.clientY;
    camState.ptrDownX = ev.clientX;
    camState.ptrDownY = ev.clientY;
    camState.ptrMoved = false;
    canvasEl?.setPointerCapture?.(ev.pointerId);
  }

  function onPointerMove(ev) {
    if (!camState.dragging) return;
    const dx = ev.clientX - camState.lastX;
    const dy = ev.clientY - camState.lastY;
    camState.lastX = ev.clientX;
    camState.lastY = ev.clientY;
    if (Math.hypot(ev.clientX - camState.ptrDownX, ev.clientY - camState.ptrDownY) > 6) {
      camState.ptrMoved = true;
      camState.tween = null;
      if (guidedTourActive) stopAudio(true);
    }
    camState.yaw -= dx * 0.0042;
    camState.pitch = Math.max(-0.52, Math.min(0.72, camState.pitch - dy * 0.0036));
    applyCameraPose();
  }

  function onPointerUp(ev) {
    camState.dragging = false;
    canvasEl?.releasePointerCapture?.(ev.pointerId);
    if (camState.ptrMoved || !webglReady || !raycaster || !camera) return;
    const rect = canvasEl.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);
    if (museumGameEnhancer?.pickCard?.(raycaster)) return;
    const hits = raycaster.intersectObjects(pickMeshes, false);
    if (hits.length && typeof hits[0].object.userData.exhibitIndex === 'number') {
      museumGameEnhancer?.foley?.selectChime?.();
      stopAudio(true);
      focusExhibit(hits[0].object.userData.exhibitIndex);
    } else if (hits.length && hits[0].object.userData.pickRole === 'foucault') {
      museumGameEnhancer?.foley?.selectChime?.();
      stopAudio(true);
      openFoucaultCard();
    } else if (hits.length && hits[0].object.userData.pickRole === 'armillary') {
      museumGameEnhancer?.foley?.selectChime?.();
      stopAudio(true);
      openArmillaryCard();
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
    buildEnvironment();
    handleResize();
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
    if (openState && webglReady && !animId && !document.hidden) {
      clock?.getDelta();
      animate();
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
      suspendAmbientAudio(true);
    } else if (openState) {
      if (webglReady && !animId) {
        clock?.getDelta();
        animate();
      }
      if (ambientEnabled) resumeAmbientAudio();
    }
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (ev.key === 'Escape') {
      if (inspectState) closeArtifactInspector();
      else if (armillaryOpen) hideArmillaryCard();
      else if (foucaultOpen) hideFoucaultCard();
      else if (activeIndex >= 0) hideCard();
      else close();
      ev.preventDefault();
      return;
    }
    if (ev.code === 'KeyH' && !inspectState) {
      toggleCleanHud();
      ev.preventDefault();
      return;
    }
    if (ev.code === 'KeyE' && (nearbyIndex >= 0 || nearbySpecial === 'foucault' || nearbySpecial === 'armillary')) {
      stopAudio(true);
      if (nearbyIndex >= 0) focusExhibit(nearbyIndex);
      else if (nearbySpecial === 'armillary') openArmillaryCard();
      else openFoucaultCard();
      ev.preventDefault();
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(ev.code)) {
      camState.tween = null;
      if (guidedTourActive) stopAudio(true);
      camState.keys.add(ev.code);
      ev.preventDefault();
    }
  }

  function onKeyUp(ev) {
    camState.keys.delete(ev.code);
  }

  function handleResize() {
    if (!webglReady || !overlayEl || !renderer || !camera) return;
    const w = overlayEl.clientWidth || window.innerWidth;
    const h = overlayEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    postComposer?.setSize(w, h, renderer.getPixelRatio());
  }

  function resolveWalkCollisions(nx, nz) {
    let x = Math.max(-7.35, Math.min(7.35, nx));
    let z = Math.max(-walkZMax, Math.min(walkZMax, nz));

    // Central Foucault Pendulum pit parapet (r = 3.98)
    const rDist = Math.hypot(x, z);
    if (rDist < 3.98 && rDist > 0.001) {
      x = (x / rDist) * 3.98;
      z = (z / rDist) * 3.98;
    }

    // Triumphal archway portal pier jambs
    for (const p of portalColliders) {
      if (z > p.zMin && z < p.zMax) {
        if (p.side < 0 && x < -p.innerX) x = -p.innerX;
        if (p.side > 0 && x > p.innerX) x = p.innerX;
      }
    }

    // Rotunda fluted columns & sculpted urn planters
    for (const c of columnColliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.001) {
        x = c.x + (dx / d) * c.r;
        z = c.z + (dz / d) * c.r;
      }
    }

    // Center gallery tufted-leather banquettes
    for (const b of benchColliders) {
      const dx = x;
      const dz = z - b.z;
      if (Math.abs(dx) < b.halfX && Math.abs(dz) < b.halfZ) {
        const pushX = b.halfX - Math.abs(dx);
        const pushZ = b.halfZ - Math.abs(dz);
        if (pushX < pushZ) x = dx < 0 ? -b.halfX : b.halfX;
        else z = b.z + (dz < 0 ? -b.halfZ : b.halfZ);
      }
    }

    return [x, z];
  }

  function updatePooledSpotlights(dt) {
    if (!pooledSpots.length || !exhibitNodes.length) return;
    const limit = Math.min(pooledSpots.length, activeSpotLimit);
    const nearest = [];
    if (limit > 0) {
      for (const node of exhibitNodes) {
        if (!node || !node.spotOrigin) continue;
        if (activeDiscipline !== 'all' && !node.filteredMatch) continue;
        const d = Math.hypot(camState.x - node.worldPos.x, camState.z - node.worldPos.z);
        if (d > 22) continue;
        if (nearest.length < limit) {
          nearest.push({ node, d });
          nearest.sort((a, b) => a.d - b.d);
        } else if (d < nearest[nearest.length - 1].d) {
          nearest[nearest.length - 1] = { node, d };
          nearest.sort((a, b) => a.d - b.d);
        }
      }
    }
    const lerpAmt = Math.min(1, dt * 8.5);
    for (let i = 0; i < pooledSpots.length; i++) {
      const slot = pooledSpots[i];
      const pick = nearest[i];
      if (i >= limit || !pick) {
        slot.light.visible = false;
        slot.assigned = -1;
        continue;
      }
      const { node, d } = pick;
      const snap = !slot.light.visible || slot.light.position.distanceTo(node.spotOrigin) > 9.5;
      slot.light.visible = true;
      slot.light.color.setHex(node.side < 0 ? 0xf7ebd6 : 0xeaf2fb);
      slot.light.intensity = (node.index === activeIndex ? 2.9 : 2.15) * Math.max(0.28, 1 - d / 24);
      if (snap) {
        slot.light.position.copy(node.spotOrigin);
        slot.target.position.copy(node.spotTarget);
      } else {
        slot.light.position.lerp(node.spotOrigin, lerpAmt);
        slot.target.position.lerp(node.spotTarget, lerpAmt);
      }
      slot.target.updateMatrixWorld?.();
      slot.assigned = node.index;
    }
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (inspectState) return;
    const elapsed = clock.elapsedTime;

    if (camState.tween) {
      const tw = camState.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const e = 1 - Math.pow(1 - tw.t, 3);
      camState.x = tw.startPos[0] + (tw.endPos[0] - tw.startPos[0]) * e;
      camState.y = tw.startPos[1] + (tw.endPos[1] - tw.startPos[1]) * e;
      camState.z = tw.startPos[2] + (tw.endPos[2] - tw.startPos[2]) * e;
      camState.yaw = tw.startYaw + tw.deltaYaw * e;
      camState.pitch = tw.startPitch + (tw.endPitch - tw.startPitch) * e;
      if (tw.t >= 1) camState.tween = null;
      applyCameraPose();
    } else {
      const has = (c) => camState.keys.has(c) || camState.virtualKeys.has(c);
      const gp = readInteriorGamepad();
      if (gp && (Math.abs(gp.lookX) > 0.01 || Math.abs(gp.lookY) > 0.01)) {
        camState.yaw -= gp.lookX * 1.8 * dt;
        camState.pitch = Math.max(-0.55, Math.min(0.65, camState.pitch - gp.lookY * 1.3 * dt));
        applyCameraPose();
      }
      const fwd = (has('KeyW') || has('ArrowUp') ? 1 : 0) - (has('KeyS') || has('ArrowDown') ? 1 : 0) - (gp?.moveY || 0);
      const strafe = (has('KeyD') || has('ArrowRight') ? 1 : 0) - (has('KeyA') || has('ArrowLeft') ? 1 : 0) + (gp?.moveX || 0);
      if (Math.abs(fwd) > 0.01 || Math.abs(strafe) > 0.01) {
        const sprint = has('ShiftLeft') || has('ShiftRight') || gp?.sprint;
        const spd = sprint ? 11.5 : 6.4;
        const sinY = Math.sin(camState.yaw);
        const cosY = Math.cos(camState.yaw);
        let mx = -sinY * fwd + cosY * strafe;
        let mz = -cosY * fwd - sinY * strafe;
        const mag = Math.max(1, Math.hypot(mx, mz));
        mx /= mag; mz /= mag;
        const stepDx = mx * spd * dt;
        const stepDz = mz * spd * dt;
        const [rx, rz] = resolveWalkCollisions(camState.x + stepDx, camState.z + stepDz);
        camState.x = rx;
        camState.z = rz;
        camState.y = 2.05 + Math.sin(elapsed * 8.2) * 0.032;
        museumStepAccum += Math.hypot(stepDx, stepDz);
        if (museumStepAccum >= 2.1) {
          museumStepAccum = 0;
          museumGameEnhancer?.foley?.footstep?.(sprint);
        }
        applyCameraPose();
      }
    }

    // Subtle real-time celestial dome scintillation & sunlit oculus dust drift
    if (celestialDomeMat?.uniforms?.uTime) celestialDomeMat.uniforms.uTime.value = elapsed;
    if (dustMotes?.material?.uniforms?.uTime) dustMotes.material.uniforms.uTime.value = elapsed;
    if (northArmillaryRotor && armillarySpeedMult > 0) northArmillaryRotor.rotation.y += dt * 0.16 * armillarySpeedMult;

    // Animate Giant Foucault Pendulum (true L/g harmonic swing + latitude-accurate precession + aligned HDR pins)
    if (foucaultPivot) {
      const omegaSwing = Math.sqrt(10 / Math.max(1, foucaultPendLen));
      foucaultSwingPhase += dt * omegaSwing;
      const sinLat = Math.sin((foucaultLatDeg * Math.PI) / 180);
      // Negative rotation.y is clockwise viewed from above (+Y), matching Northern Hemisphere precession
      foucaultPrecession -= dt * 0.042 * (sinLat / SIN_REF_LAT) * foucaultSpeedMult;
      foucaultPivot.rotation.y = foucaultPrecession;
      foucaultPivot.rotation.z = Math.sin(foucaultSwingPhase) * 0.162;
      const activePinA = Math.round(((((-foucaultPrecession) % (Math.PI * 2)) / (Math.PI * 2)) * 24 + 24) % 24) % 24;
      const activePinB = (activePinA + 12) % 24;
      for (let i = 0; i < foucaultPinMats.length; i++) {
        foucaultPinMats[i].emissiveIntensity = (i === activePinA || i === activePinB) ? 1.32 : 0.10;
      }
      if (foucaultOpen && elapsed - lastFoucaultUiAt >= 0.12) {
        lastFoucaultUiAt = elapsed;
        updateFoucaultCardUI();
      }
      if (Math.abs(camState.z) < 26) {
        shadowRefreshAccum += dt;
        if (renderer?.shadowMap && (!wasNearRotunda || shadowRefreshAccum >= 0.14)) {
          shadowRefreshAccum = 0;
          wasNearRotunda = true;
          renderer.shadowMap.needsUpdate = true;
        }
      } else {
        wasNearRotunda = false;
      }
    }
    updateInfluenceArcs(dt);
    if (rotundaCrown) rotundaCrown.rotation.y += dt * 0.24;

    // Animate all 50 custom vitrine artifacts + identify closest exhibit
    let bestIdx = -1;
    let bestDist = 5.4;
    for (const node of exhibitNodes) {
      if (!node) continue;
      if (node.artifact?.userData?.updateExhibit) {
        node.artifact.userData.updateExhibit(dt, elapsed);
      }
      const d = Math.hypot(camState.x - node.worldPos.x, camState.z - node.worldPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = node.index;
      }
    }

    if (bestIdx !== nearbyIndex && activeDiscipline === 'all') {
      if (nearbyIndex >= 0 && exhibitNodes[nearbyIndex]?.glowRing?.material) {
        exhibitNodes[nearbyIndex].glowRing.material.opacity = 0.22;
      }
      if (bestIdx >= 0 && exhibitNodes[bestIdx]?.glowRing?.material) {
        exhibitNodes[bestIdx].glowRing.material.opacity = 0.56;
      }
    }

    const rotundaDist = Math.hypot(camState.x, camState.z);
    const armillaryDist = Math.hypot(camState.x, camState.z - armillaryWorldZ);
    nearbyIndex = bestIdx;
    if (bestIdx >= 0) nearbySpecial = null;
    else if (rotundaDist <= 9.6) nearbySpecial = 'foucault';
    else if (armillaryDist <= 9.6) nearbySpecial = 'armillary';
    else nearbySpecial = null;
    if (nearEl) {
      const show = (bestIdx >= 0 && bestIdx !== activeIndex)
        || (nearbySpecial === 'foucault' && !foucaultOpen && activeIndex < 0)
        || (nearbySpecial === 'armillary' && !armillaryOpen && activeIndex < 0);
      if (show !== lastNearShow) {
        lastNearShow = show;
        nearEl.classList.toggle('open', show);
        nearEl.setAttribute('aria-hidden', String(!show));
      }
      if (show) {
        const nextText = bestIdx >= 0
          ? `${exhibitNodes[bestIdx].sc.name} — İncele`
          : (nearbySpecial === 'armillary'
            ? 'Küre-i Mücesseme — Gök Küresi'
            : 'Foucault Sarkacı — Canlı Fizik');
        if (nextText !== lastNearText) {
          lastNearText = nextText;
          if (!nearTextEl) nearTextEl = nearEl.querySelector('#museum3DNearText');
          if (nearTextEl) nearTextEl.textContent = nextText;
        }
      }
    }

    updatePooledSpotlights(dt);
    if (museumGameEnhancer) {
      if (bestIdx >= 0 && exhibitNodes[bestIdx]?.worldPos) {
        museumGameEnhancer.setFocusRing(exhibitNodes[bestIdx].worldPos, 0xfbbf24);
      } else {
        museumGameEnhancer.setFocusRing(null);
      }
      museumGameEnhancer.update(dt, elapsed, { camera, checkCamProximity: true });
    }

    if (postComposer) {
      postComposer.render();
    } else {
      renderer.render(scene, camera);
    }
    minimapDrawAccum += dt;
    if (minimapDirty || minimapDrawAccum >= 0.08) {
      minimapDirty = false;
      minimapDrawAccum = 0;
      renderMinimap();
    }
    updateQuestRadarUI();
  }

  let museumThreeSeq = 0;

  function finishOpen(initialScientistId) {
    initWebGL();
    handleResize();
    minimapDirty = true;
    renderPassportUI();

    if (initialScientistId) {
      const idx = SCIENTIST_INDEX_BY_ID.has(initialScientistId) ? SCIENTIST_INDEX_BY_ID.get(initialScientistId) : -1;
      if (idx >= 0) {
        const node = exhibitNodes[idx];
        if (node) {
          camState.x = node.viewPos.x;
          camState.y = node.viewPos.y;
          camState.z = node.viewPos.z;
          camState.yaw = node.viewYaw;
          camState.pitch = 0.14;
          applyCameraPose();
          focusExhibit(idx);
        }
      }
    } else {
      hideCard();
      hideFoucaultCard();
      hideArmillaryCard();
      setActiveWing(null);
      camState.x = 0;
      camState.y = 2.05;
      camState.z = entranceZ;
      camState.yaw = 0;
      camState.pitch = 0.032;
      camState.tween = null;
      applyCameraPose();
    }

    updateQualityUI();
    updateCleanHudUI();
    updateAmbientButtonUI();
    updateQuestRadarUI(true);
    if (ambientEnabled) resumeAmbientAudio();

    if (webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
  }

  function open(initialScientistId = null) {
    const seq = ++museumThreeSeq;
    ensureMounted();
    overlayEl.classList.remove('hidden');
    overlayEl.setAttribute('aria-hidden', 'false');
    openState = true;
    if (webglReady || getThree()) {
      finishOpen(initialScientistId);
      return Promise.resolve();
    }
    renderPassportUI();
    return ensureThree().then(() => {
      if (seq !== museumThreeSeq || !openState) return;
      finishOpen(initialScientistId);
    });
  }

  function close(triggerCallback = true) {
    museumThreeSeq += 1;
    openState = false;
    closeArtifactInspector();
    hideFoucaultCard();
    hideArmillaryCard();
    clearInfluenceArcs();
    stopAudio(true);
    suspendAmbientAudio(true);
    camState.keys.clear();
    camState.virtualKeys.clear();
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
    if (overlayEl) {
      overlayEl.classList.add('hidden');
      overlayEl.setAttribute('aria-hidden', 'true');
    }
    if (triggerCallback) onExit?.();
  }

  function dispose() {
    isDisposed = true;
    close(false);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', handleResize);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    if (canvasEl) {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    }
    museumGameEnhancer?.dispose?.();
    museumGameEnhancer = null;
    if (scene) {
      const disposedGeos = new Set();
      const disposedMats = new Set();
      const disposedTextures = new Set();
      scene.traverse((obj) => {
        if (obj.geometry?.dispose && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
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
          if (material.uniforms) {
            for (const u of Object.values(material.uniforms)) {
              if (u?.value?.isTexture && u.value.dispose && !disposedTextures.has(u.value)) {
                disposedTextures.add(u.value);
                u.value.dispose();
              }
            }
          }
          material.dispose?.();
        }
      });
      for (const tex of optionalLoadedTextures) {
        if (tex?.dispose && !disposedTextures.has(tex)) {
          disposedTextures.add(tex);
          tex.dispose();
        }
      }
      scene.clear?.();
    }
    optionalLoadedTextures.length = 0;
    portraitTexturePool.clear();
    exhibitNodes.length = 0;
    pickMeshes.length = 0;
    portalColliders.length = 0;
    columnColliders.length = 0;
    benchColliders.length = 0;
    pooledSpots.length = 0;
    disposeAmbientAudio();
    clearInfluenceArcs();
    foucaultPinMats.length = 0;
    foucaultPickMeshes.length = 0;
    armillaryPickMeshes.length = 0;
    if (armillaryRingMats) {
      for (const mat of Object.values(armillaryRingMats)) {
        try { mat?.dispose(); } catch (_) {}
      }
      armillaryRingMats = null;
    }
    nearbySpecial = null;
    rotundaCrown = null;
    northArmillaryRotor = null;
    northArmillaryTiltPivot = null;
    northArmillaryEcliptic = null;
    foucaultPivot = null;
    celestialDomeMat = null;
    dustMotes = null;
    if (postComposer?.dispose) postComposer.dispose();
    postComposer = null;
    if (envRT?.dispose) envRT.dispose();
    envRT = null;
    if (renderer?.dispose) renderer.dispose();
    if (renderer?.forceContextLoss) renderer.forceContextLoss();
    renderer = null;
    scene = null;
    camera = null;
    raycaster = null;
    clock = null;
    webglReady = false;
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }
    canvasEl = null;
    cardEl = null;
    nearEl = null;
    nearTextEl = null;
    lastNearShow = null;
    lastNearText = '';
    searchEl = null;
    searchListEl = null;
    minimapCanvas = null;
    skylightRef = null;
    deviceProfileRef = null;
    passportPanelEl = null;
    toastEl = null;
    questRadarEl = null;
    restoreHudBtn = null;
    inspectModalEl = null;
    inspectCanvasEl = null;
    inspectTitleEl = null;
    inspectSubEl = null;
    inspectAutoBtn = null;
    foucaultCardEl = null;
    armillaryCardEl = null;
  }

  return { open, close, isOpen: () => openState, focusExhibit, dispose };
}
