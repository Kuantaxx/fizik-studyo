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
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import {
  getScientistPortraitUrl,
  ensureScientistPortraitsForCanvas
} from './portraits_loader.js';
import { createVersionedStorage } from './city_store.js';
import { createCanvasTexturePool } from './perf_optimizer.js';
import { ensureThree, getThree } from '../three_loader.js';
import { pickBestTurkishVoice, toSpokenTurkish } from '../turkish_narrator.js';

const PASSPORT_STORAGE_KEY = 'fizik_studyo_museum_passport_v1';
const SCIENTIST_BY_ID = new Map(SCIENCE_MUSEUM_SCIENTISTS.map((s) => [s.id, s]));
const SCIENTIST_INDEX_BY_ID = new Map(SCIENCE_MUSEUM_SCIENTISTS.map((s, idx) => [s.id, idx]));
const FIRST_WORLD_SCIENTIST_IDX = SCIENCE_MUSEUM_SCIENTISTS.findIndex((s) => s.origin === 'world');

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
 * Generates a separate engraved museum wall nameplate plaque mounted below the 3D frame.
 */
function buildMuseumPlaqueTexture(THREE, sc) {
  const W = 640;
  const H = 148;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const isTI = sc.origin === 'turk-islam';
  const accent = isTI ? '#f5c542' : '#7dd3fc';

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#131a29');
  g.addColorStop(1, '#090d16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = accent;
  for (const [rx, ry] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sc.name, W * 0.5, 66, W - 72);

  ctx.fillStyle = accent;
  ctx.font = '700 21px ui-monospace, Menlo, monospace';
  ctx.fillText(`${sc.era}  ·  ${sc.field}`, W * 0.5, 108, W - 72);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural veined warm-cream museum marble texture for the gallery floor.
 */
function buildMarbleFloorTexture(THREE) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ebe6dc';
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = 'rgba(120, 113, 102, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = (i / 4) * S;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(130, 122, 110, 0.14)';
  ctx.lineWidth = 1.5;
  for (let v = 0; v < 26; v++) {
    ctx.beginPath();
    let x = (v * 53) % S;
    let y = (v * 31) % S;
    ctx.moveTo(x, y);
    for (let k = 0; k < 8; k++) {
      x += 26;
      y += Math.sin(v + k * 0.9) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates warm architectural travertine limestone ashlar texture for gallery walls.
 */
function buildTravertineWallTexture(THREE) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7dfd2';
  ctx.fillRect(0, 0, S, S);
  const rows = 8;
  const rowH = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4;
    const colW = S / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let k = -1; k <= cols; k++) {
      const shade = ((r * 7 + k * 13) & 7) - 3;
      ctx.fillStyle = `rgb(${231 + shade}, ${223 + shade}, ${209 + shade})`;
      ctx.fillRect(k * colW + offset + 1, y + 1, colW - 2, rowH - 2);
    }
    ctx.strokeStyle = 'rgba(138, 126, 108, 0.20)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
  }
  // Subtle mineral veins
  ctx.strokeStyle = 'rgba(162, 148, 126, 0.14)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 30; i++) {
    const y = (i * 37) % S;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.3, y + 4, S * 0.7, y - 4, S, y + 1);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates rich woven royal crimson gallery runner carpet texture with subtle damask motifs.
 */
function buildRoyalCarpetTexture(THREE) {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#5a121b');
  g.addColorStop(0.12, '#7d1b27');
  g.addColorStop(0.5, '#8c1f2d');
  g.addColorStop(0.88, '#7d1b27');
  g.addColorStop(1, '#5a121b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Subtle woven diamond medallion motif
  ctx.strokeStyle = 'rgba(232, 201, 135, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 32; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(W * 0.5, y - 18);
    ctx.lineTo(W * 0.5 + 22, y);
    ctx.lineTo(W * 0.5, y + 18);
    ctx.lineTo(W * 0.5 - 22, y);
    ctx.closePath();
    ctx.stroke();
  }
  // Inner gold border lines
  ctx.fillStyle = 'rgba(232, 201, 135, 0.52)';
  ctx.fillRect(14, 0, 4, H);
  ctx.fillRect(W - 18, 0, 4, H);
  ctx.fillStyle = 'rgba(232, 201, 135, 0.22)';
  ctx.fillRect(22, 0, 2, H);
  ctx.fillRect(W - 24, 0, 2, H);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a starry celestial planetarium dome interior texture with constellations & meridians.
 */
function buildStarryDomeTexture(THREE) {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#040814');
  g.addColorStop(0.55, '#0b1833');
  g.addColorStop(1, '#1a2c4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle golden celestial longitude & latitude grid
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * W;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let j = 1; j < 4; j++) {
    const y = (j / 4) * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Deterministic starfield + delicate constellation lines
  let seed = 4219;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const brightStars = [];
  for (let i = 0; i < 380; i++) {
    const sx = rnd() * W;
    const sy = rnd() * H * 0.92;
    const sr = rnd() < 0.14 ? 2.2 + rnd() * 1.6 : 0.7 + rnd() * 1.1;
    ctx.fillStyle = rnd() < 0.28 ? '#fde68a' : (rnd() < 0.5 ? '#bae6fd' : '#ffffff');
    ctx.globalAlpha = 0.45 + rnd() * 0.55;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    if (sr > 2.3) brightStars.push([sx, sy]);
  }
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1;
  for (let i = 0; i < brightStars.length - 1; i++) {
    const [x1, y1] = brightStars[i];
    const [x2, y2] = brightStars[i + 1];
    if (Math.hypot(x2 - x1, y2 - y1) < 120) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an inlaid brass & marble floor timeline plaque.
 */
function buildTimelineFloorTexture(THREE, eraTitle, subTitle) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151c2c';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#d6b05c';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 500, 100);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 28px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(eraTitle, 256, 48);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(subTitle, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWingBannerTexture(THREE, title, sub, accentHex) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 768, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 756, 116);
  ctx.fillStyle = accentHex;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 384, 58);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px ui-monospace, monospace';
  ctx.fillText(sub, 384, 96);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds rich, recognizable, animated 3D miniature scientific artifacts tailored to each scientist!
 */
function createMiniatureExhibit(THREE, sc, brassMat, accentMat, glassMat) {
  const g = new THREE.Group();
  const motif = sc.motif || 'atom';
  const animatedParts = [];

  if (motif === 'optics') {
    // Glass dispersion prism + incoming white beam + 5 rainbow spectral beams
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.36, 3), glassMat);
    prism.position.y = 0.24;
    const whiteBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    whiteBeam.rotation.z = Math.PI / 2;
    whiteBeam.position.set(-0.20, 0.24, 0);
    g.add(prism, whiteBeam);
    const rainbow = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7];
    rainbow.forEach((col, i) => {
      const ray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6),
        new THREE.MeshBasicMaterial({ color: col })
      );
      ray.rotation.z = Math.PI / 2 + (i - 2) * 0.14;
      ray.position.set(0.20, 0.24 + (i - 2) * 0.032, 0);
      g.add(ray);
    });
    animatedParts.push((dt) => { prism.rotation.y += dt * 0.45; });
  } else if (motif === 'gears') {
    // Interlocking counter-rotating brass spur gears + crank-piston rod
    const makeGear = (r, teeth) => {
      const gg = new THREE.Group();
      gg.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 8, 20), brassMat));
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.04), brassMat);
        tooth.position.set(Math.cos(a) * (r + 0.025), Math.sin(a) * (r + 0.025), 0);
        tooth.rotation.z = a;
        gg.add(tooth);
      }
      gg.add(new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.024, 0.024), brassMat));
      return gg;
    };
    const g1 = makeGear(0.16, 10);
    g1.position.set(-0.11, 0.28, 0);
    const g2 = makeGear(0.11, 8);
    g2.position.set(0.16, 0.34, 0);
    g.add(g1, g2);
    animatedParts.push((dt) => { g1.rotation.z += dt * 1.2; g2.rotation.z -= dt * 1.65; });
  } else if (motif === 'blackhole') {
    // Pitch-black Event Horizon + swirling golden-orange accretion disk + polar jets
    const bhCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0x020307 })
    );
    bhCore.position.y = 0.28;
    const disk = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.036, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    disk.position.y = 0.28;
    disk.rotation.x = Math.PI / 2 - 0.35;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.016, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    innerRing.position.y = 0.28;
    innerRing.rotation.x = Math.PI / 2 - 0.35;
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.028, 0.48, 8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 })
    );
    jet.position.y = 0.28;
    jet.rotation.z = -0.35;
    g.add(bhCore, disk, innerRing, jet);
    animatedParts.push((dt, t) => {
      disk.rotation.z += dt * 2.2;
      innerRing.rotation.z -= dt * 3.1;
      jet.material.opacity = 0.45 + Math.sin(t * 5) * 0.2;
    });
  } else if (motif === 'tesla') {
    // Copper Tesla Coil tower + pulsing plasma arc toroid
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.32, 14),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 })
    );
    coil.position.y = 0.18;
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 22), brassMat);
    toroid.rotation.x = Math.PI / 2;
    toroid.position.y = 0.36;
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const spark = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.01, 6, 18), sparkMat);
    spark.position.y = 0.36;
    g.add(coil, toroid, spark);
    animatedParts.push((dt, t) => {
      spark.rotation.x = t * 4.5;
      spark.rotation.y = t * 3.2;
      sparkMat.opacity = 0.45 + Math.abs(Math.sin(t * 11)) * 0.55;
    });
  } else if (motif === 'magnet') {
    // Red/Blue Horseshoe Magnet + rotating copper induction coil
    const magN = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
    magN.position.set(-0.14, 0.24, 0);
    const magS = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 }));
    magS.position.set(0.14, 0.24, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.06), brassMat);
    bridge.position.set(0, 0.12, 0);
    const coilLoop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 20), accentMat);
    coilLoop.position.set(0, 0.28, 0);
    g.add(magN, magS, bridge, coilLoop);
    animatedParts.push((dt) => { coilLoop.rotation.y += dt * 2.6; });
  } else if (motif === 'dna') {
    // Rotating Double-Helix Molecular Ladder (Aziz Sancar)
    const helix = new THREE.Group();
    helix.position.y = 0.26;
    const matA = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const matB = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.65;
      const y = i * 0.044;
      const r = 0.11;
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), matA);
      s1.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), matB);
      s2.position.set(-Math.cos(a) * r, y, -Math.sin(a) * r);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, r * 2, 6), brassMat);
      bar.position.y = y;
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -a;
      helix.add(s1, s2, bar);
    }
    g.add(helix);
    animatedParts.push((dt) => { helix.rotation.y += dt * 1.4; });
  } else if (motif === 'pendulum') {
    // Brass A-Frame with physically swinging pendulum bob (Galileo / İbn Sînâ)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), brassMat);
    bar.position.y = 0.44;
    for (const sx of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 8), brassMat);
      leg.position.set(sx, 0.22, 0);
      g.add(leg);
    }
    const piv = new THREE.Group();
    piv.position.y = 0.43;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), brassMat);
    rod.position.y = -0.14;
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), accentMat);
    bob.position.y = -0.29;
    piv.add(rod, bob);
    g.add(bar, piv);
    animatedParts.push((_dt, t) => { piv.rotation.z = Math.sin(t * 2.8) * 0.48; });
  } else if (motif === 'wave') {
    // Live animated sine-wave resonator beads (or acoustic dome arches for Mimar Sinan!)
    if (sc.id === 'mimar-sinan') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.20, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
      dome.position.y = 0.16;
      const pulse = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.012, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 })
      );
      pulse.rotation.x = Math.PI / 2;
      pulse.position.y = 0.20;
      g.add(dome, pulse);
      animatedParts.push((_dt, t) => {
        const s = 0.65 + ((t * 0.8) % 1) * 0.85;
        pulse.scale.set(s, s, 1);
        pulse.material.opacity = 1 - ((t * 0.8) % 1);
      });
    } else {
      const beads = [];
      for (let i = 0; i < 9; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), i % 2 === 0 ? accentMat : brassMat);
        b.position.set(-0.22 + i * 0.055, 0.26, 0);
        g.add(b);
        beads.push(b);
      }
      animatedParts.push((_dt, t) => {
        beads.forEach((b, i) => { b.position.y = 0.26 + Math.sin(t * 3.8 + i * 0.72) * 0.095; });
      });
    }
  } else if (motif === 'atom' || motif === 'relativity') {
    // Glowing nucleus + 3 multi-axis orbiting luminous electrons
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), accentMat);
    core.position.y = 0.28;
    const orbits = [];
    for (let i = 0; i < 3; i++) {
      const og = new THREE.Group();
      og.position.y = 0.28;
      og.rotation.set(i * 0.85, i * 1.1, 0.4);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.011, 8, 24), brassMat);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      e.position.x = 0.20;
      og.add(ring, e);
      g.add(og);
      orbits.push(og);
    }
    g.add(core);
    animatedParts.push((dt) => {
      orbits.forEach((o, i) => { o.rotation.z += dt * (1.8 + i * 0.55); });
    });
  } else if (motif === 'buoyancy') {
    // Floating brass sphere bobbing gently in a transparent fluid vessel (Arşimet / Pascal)
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.34, 18),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.38, roughness: 0.1 })
    );
    tank.position.y = 0.21;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), brassMat);
    sphere.position.y = 0.28;
    g.add(tank, sphere);
    animatedParts.push((_dt, t) => { sphere.position.y = 0.27 + Math.sin(t * 2.4) * 0.04; });
  } else if (motif === 'astrolabe' || motif === 'orbit' || motif === 'globe') {
    // Rotating brass celestial astrolabe / heliocentric orrery
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 24), brassMat);
    r1.position.y = 0.29;
    const r2 = r1.clone(); r2.rotation.y = Math.PI / 2;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), accentMat);
    orb.position.y = 0.29;
    const planetPivot = new THREE.Group();
    planetPivot.position.y = 0.29;
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    planet.position.x = 0.21;
    planetPivot.add(planet);
    g.add(r1, r2, orb, planetPivot);
    animatedParts.push((dt) => {
      r1.rotation.y += dt * 0.7;
      planetPivot.rotation.y += dt * 1.9;
    });
  } else {
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), brassMat);
    oct.position.y = 0.28;
    g.add(oct);
    animatedParts.push((dt) => { oct.rotation.y += dt * 1.1; oct.rotation.x += dt * 0.4; });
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

  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let envRT = null;
  let raycaster = null;
  let clock = null;
  let shadowRefreshAccum = 0;
  let nearTextEl = null;
  let lastNearShow = null;
  let lastNearText = '';

  const exhibitNodes = [];
  const pickMeshes = [];
  const portraitTexturePool = createCanvasTexturePool(128);
  let activeIndex = -1;
  let nearbyIndex = -1;
  let rotundaCrown = null;
  let foucaultPivot = null;
  const foucaultPinMats = [];

  // Interactive Features State
  let activeDiscipline = 'all';
  let guidedTourActive = false;
  let guidedTourTimer = null;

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
  const galleryHalfSpan = Math.max(32.5, ((maxPerWall - 1) * 4.2) * 0.5);
  const hallL = galleryHalfSpan * 2 + 18.0;
  const walkZMax = hallL * 0.5 - 3.6;
  const entranceZ = hallL * 0.5 - 5.2;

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
      playBtn.innerHTML = isSpeaking ? '⏸ Rehberi Durdur' : '🔊 Rehberi Dinle';
    }
    if (voiceBtn) {
      voiceBtn.textContent = audioVoice === 'emel' ? 'Emel (Doğal)' : 'Ahmet (Doğal)';
    }
    if (rateBtn) {
      rateBtn.textContent = `${AUDIO_RATES[audioRateIdx]}×`;
    }
    if (tourBtn) {
      tourBtn.classList.toggle('active', guidedTourActive);
      tourBtn.textContent = guidedTourActive ? '⏹ Turu Durdur' : '▶ Rehberli Tur';
    }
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
    showToast(`🎧 Rehberli Tur Başladı (${audioVoice === 'emel' ? 'Emel' : 'Ahmet'} Doğal Ses)`);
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

  function renderPassportUI() {
    if (!overlayEl) return;
    const badge = overlayEl.querySelector('#btnMuseumPassport');
    const vCount = passport.visited.size;
    const total = SCIENCE_MUSEUM_SCIENTISTS.length;
    if (badge) {
      badge.innerHTML = `🧭 Pasaport <strong>${vCount}/${total}</strong>`;
    }
    if (!passportPanelEl) return;
    const pct = Math.round((vCount / total) * 100);
    const rank = getPassportRank(vCount);
    const activeQ = getActiveQuest();
    const solvedN = passport.solvedQuests.size;

    let questHtml = '';
    if (activeQ) {
      const targetSc = SCIENTIST_BY_ID.get(activeQ.targetId);
      const wingHint = targetSc?.origin === 'turk-islam' ? 'Türk-İslam Kanadı (Sol Duvar)' : 'Dünya Bilimi Kanadı (Sağ Duvar)';
      questHtml = `
        <div class="m3d-quest-box">
          <div class="m3d-quest-head">
            <span>🔍 Hazine Avı Görevi (${solvedN}/${MUSEUM_TREASURE_QUESTS.length})</span>
            <button type="button" id="btnQuestSkip" class="m3d-q-mini">Değiştir ↻</button>
          </div>
          <p class="m3d-quest-clue">${escapeHtml(activeQ.clue)}</p>
          <div class="m3d-quest-actions">
            <button type="button" id="btnQuestHint" class="m3d-q-btn">💡 İpucu: ${escapeHtml(wingHint)}</button>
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
      changed = true;
      showToast(`🏆 Görev Tamamlandı! ${sc.name} tablosunu buldun!`);
    }
    if (changed) {
      savePassport();
      renderPassportUI();
    }
  }

  // ── Discipline Spotlight Filter ──
  function applyDisciplineFilter(filterId) {
    activeDiscipline = filterId || 'all';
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
        node.canvasMat.color.setHex(matched ? 0xffffff : 0x525b6e);
      }
      if (node.spotBeamMat) {
        node.spotBeamMat.opacity = activeDiscipline === 'all' ? 0.085 : (matched ? 0.22 : 0.015);
      }
      if (node.glowRing?.material) {
        node.glowRing.material.opacity = activeDiscipline === 'all' ? 0.45 : (matched ? 0.92 : 0.10);
      }
    }
    if (activeDiscipline !== 'all') {
      const fObj = MUSEUM_DISCIPLINE_FILTERS.find((f) => f.id === activeDiscipline);
      showToast(`🔦 ${fObj?.label || activeDiscipline}: ${matchCount} bilim insanı spot ışıkla vurgulandı.`);
    }
  }

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'scienceMuseum3DOverlay';
    overlayEl.className = 'museum3d-overlay hidden';
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.innerHTML = `
      <canvas class="museum3d-canvas" aria-label="3 Boyutlu Bilim Tarihi Müzesi İç Mekanı"></canvas>

      <header class="museum3d-topbar">
        <div class="museum3d-top-left">
          <button type="button" id="btnMuseumExit" class="m3d-btn m3d-exit">← 3B Şehre Dön</button>
          <div class="m3d-search-wrap">
            <input type="search" id="museum3DSearch" placeholder="Bilim insanı ara..." autocomplete="off" />
            <div id="museum3DSearchList" class="m3d-search-list" aria-hidden="true"></div>
          </div>
        </div>

        <div class="museum3d-wings" role="group" aria-label="Müze kanatları">
          <button type="button" class="m3d-wing active" data-wing="rotunda">Rotunda & Sarkaç</button>
          <button type="button" class="m3d-wing" data-wing="turk-islam">Türk-İslam</button>
          <button type="button" class="m3d-wing" data-wing="world">Dünya Bilimi</button>
        </div>

        <div class="museum3d-tour">
          <button type="button" id="btnMuseumTour" class="m3d-btn m3d-tour-btn" title="Otomatik Sesli Rehberli Tur">▶ Rehberli Tur</button>
          <button type="button" id="btnMuseumPassport" class="m3d-btn m3d-passport-btn" title="Müze Pasaportu ve Görevler">🧭 Pasaport</button>
          <button type="button" id="btnMuseumPrev" class="m3d-btn" title="Önceki Bilim İnsanı">◀</button>
          <span id="museum3DCounter" class="m3d-counter">0 / ${SCIENCE_MUSEUM_SCIENTISTS.length}</span>
          <button type="button" id="btnMuseumNext" class="m3d-btn" title="Sonraki Bilim İnsanı">▶</button>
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
          <img id="m3dPortraitImg" class="m3d-portrait-img" alt="" decoding="async" />
          <div>
            <h2 id="m3dName" class="m3d-name"></h2>
            <div id="m3dField" class="m3d-field"></div>
          </div>
        </div>
        <div class="m3d-audio-bar">
          <button type="button" id="btnMuseumSpeak" class="m3d-speak-btn">🔊 Rehberi Dinle</button>
          <button type="button" id="btnMuseumVoice" class="m3d-audio-pill" title="Doğal Türkçe Ses Değiştir">Emel (Doğal)</button>
          <button type="button" id="btnMuseumRate" class="m3d-audio-pill" title="Okuma Hızı">1×</button>
        </div>
        <blockquote id="m3dQuote" class="m3d-quote"></blockquote>
        <p id="m3dSummary" class="m3d-summary"></p>
        <div id="m3dHighlight" class="m3d-highlight"></div>
        <div id="m3dInfluenceWrap" class="m3d-influence-wrap"></div>
        <button type="button" id="btnMuseumOpenTua" class="m3d-tua-btn" hidden></button>
        <div class="m3d-card-actions">
          <button type="button" id="btnMuseumCardPrev" class="m3d-sub-btn">◀ Önceki</button>
          <button type="button" id="btnMuseumOpenSim" class="m3d-sim-btn">İlgili Deneyi Aç →</button>
          <button type="button" id="btnMuseumCardNext" class="m3d-sub-btn">Sonraki ▶</button>
        </div>
      </aside>

      <div class="m3d-minimap-wrap" title="Kat Planı — Bir bilim insanı noktasına tıkla">
        <div class="m3d-minimap-title">KAT PLANI</div>
        <canvas id="museum3DMinimap" width="122" height="224"></canvas>
      </div>

      <div class="museum3d-walk-dock">
        <div class="m3d-pad">
          <button type="button" class="m3d-key" data-mkey="KeyW">▲</button>
          <button type="button" class="m3d-key" data-mkey="KeyS">▼</button>
          <button type="button" class="m3d-key" data-mkey="KeyA">◀</button>
          <button type="button" class="m3d-key" data-mkey="KeyD">▶</button>
        </div>
        <span class="m3d-hint"><strong>WASD:</strong> Gez · <strong>Sürükle:</strong> 360° Bak · <strong>Tabloya / Haritaya Tıkla:</strong> İncele</span>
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

    overlayEl.querySelector('#btnMuseumExit').addEventListener('click', () => close());
    overlayEl.querySelector('#btnMuseumCardClose').addEventListener('click', () => hideCard());
    overlayEl.querySelector('#btnMuseumPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnMuseumNext').addEventListener('click', () => stepExhibit(1));
    overlayEl.querySelector('#btnMuseumCardPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnMuseumCardNext').addEventListener('click', () => stepExhibit(1));
    overlayEl.querySelector('#btnMuseumTour').addEventListener('click', toggleGuidedTour);
    overlayEl.querySelector('#btnMuseumPassport').addEventListener('click', () => {
      renderPassportUI();
      passportPanelEl.classList.toggle('open');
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
        overlayEl.querySelectorAll('.m3d-wing').forEach((b) => b.classList.toggle('active', b === btn));
        const wing = btn.dataset.wing;
        if (wing === 'rotunda') {
          hideCard();
          flyToPose(0, 2.35, 11.2, 0, 0.14);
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
      }
    });

    nearEl.addEventListener('click', () => {
      if (nearbyIndex >= 0) focusExhibit(nearbyIndex);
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
    if (!THREE || !renderer || !scene) return;
    if (THREE.PMREMGenerator && THREE.RoomEnvironment) {
      let pmrem = null;
      let roomEnv = null;
      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        roomEnv = new THREE.RoomEnvironment();
        const nextEnvRT = pmrem.fromScene(roomEnv, 0.04);
        if (envRT?.dispose) envRT.dispose();
        envRT = nextEnvRT;
        scene.environment = envRT.texture;
      } catch (_) {} finally {
        roomEnv?.dispose?.();
        pmrem?.dispose?.();
      }
    }
  }

  function initWebGL() {
    if (webglReady) return;
    THREE = getThree();
    if (!THREE || !canvasEl) return;

    const deviceProfile = detectDevicePerfProfile();
    const isCompact = deviceProfile.isPhone || deviceProfile.isTablet;
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !deviceProfile.isPhone, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141923);
    scene.fog = new THREE.Fog(0x1f2636, 56, Math.max(150, hallL + 36));

    // Real PBR Museum Gallery Environment Reflections (PMREM + RoomEnvironment) so brass, marble & glass vitrines shine!
    buildEnvironment();

    camera = new THREE.PerspectiveCamera(56, 16 / 10, 0.15, Math.max(210, hallL + 80));
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();
    shadowRefreshAccum = 0;

    const hemi = new THREE.HemisphereLight(0xfff7e8, 0x6b6052, 1.18);
    scene.add(hemi);

    const skylight = new THREE.DirectionalLight(0xfff5e0, 1.42);
    skylight.position.set(8, 22, 10);
    skylight.castShadow = true;
    const shadowRes = deviceProfile.shadowMapSize || 2048;
    skylight.shadow.mapSize.set(shadowRes, shadowRes);
    skylight.shadow.camera.left = -22;
    skylight.shadow.camera.right = 22;
    skylight.shadow.camera.top = hallL * 0.56;
    skylight.shadow.camera.bottom = -hallL * 0.56;
    scene.add(skylight);

    const warmFill = new THREE.DirectionalLight(0xfde68a, 0.65);
    warmFill.position.set(-12, 8, -18);
    scene.add(warmFill);

    const lightCount = isCompact ? 3 : 6;
    const lightDist = isCompact ? 62 : 42;
    const lightIntensity = isCompact ? 1.85 : 1.55;
    for (let i = 0; i < lightCount; i++) {
      const lz = -galleryHalfSpan * 0.88 + (i / (lightCount - 1)) * (galleryHalfSpan * 1.76);
      const pl = new THREE.PointLight(0xfff1d6, lightIntensity, lightDist, 1.35);
      pl.position.set(0, 7.6, lz);
      scene.add(pl);
    }

    buildMuseumArchitecture();
    buildScientistExhibits();

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove, { passive: true });
    canvasEl.addEventListener('pointerup', onPointerUp, { passive: true });
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    webglReady = true;
    handleResize();
    applyCameraPose();
  }

  function buildMuseumArchitecture() {
    const hallW = 22.0;
    const hallH = 9.0;

    const marbleTex = buildMarbleFloorTexture(THREE);
    marbleTex.repeat.set(8, Math.max(26, Math.round(hallL / 3.15)));
    const wallTex = buildTravertineWallTexture(THREE);
    wallTex.repeat.set(Math.max(18, Math.round(hallL / 4.2)), 2);
    const carpetTex = buildRoyalCarpetTexture(THREE);
    carpetTex.repeat.set(1, Math.max(24, Math.round((hallL - 6) / 2.2)));

    const floorMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ map: marbleTex, roughness: 0.16, metalness: 0.08, clearcoat: 0.9, clearcoatRoughness: 0.12 })
      : new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.22, metalness: 0.1 });
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xf4efe6, roughness: 0.78, metalness: 0.04 });
    const wainscotMat = new THREE.MeshStandardMaterial({ color: 0x382b23, roughness: 0.46, metalness: 0.16 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2be6b, roughness: 0.20, metalness: 0.90 });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x3b4459, emissive: 0x1e2536, emissiveIntensity: 0.55, roughness: 0.62, metalness: 0.14 });
    const archBeamMat = new THREE.MeshStandardMaterial({ color: 0xd9d0c1, emissive: 0x3c352b, emissiveIntensity: 0.22, roughness: 0.52, metalness: 0.08 });
    const coveLedMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
    const runnerMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.88, metalness: 0.04 });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x6e4326, roughness: 0.42, metalness: 0.06 });

    // Polished Veined Marble Floor + Central Burgundy-Gold Runner Carpet
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const runner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, hallL - 6), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.y = 0.01;
    runner.receiveShadow = true;
    scene.add(runner);

    for (const rx of [-1.75, 1.75]) {
      const trim = new THREE.Mesh(new THREE.PlaneGeometry(0.10, hallL - 6), brassMat);
      trim.rotation.x = -Math.PI / 2;
      trim.position.set(rx, 0.012, 0);
      scene.add(trim);
    }

    // Chronological Century Timeline Plaques inlaid cleanly along the Grand Hall Floor
    const timelineZones = [
      [44, 'MÖ 3. YY – 9. YY', 'ANTİK ÇAĞ & BEYTÜ’L-HİKME'],
      [22, '10. – 14. YÜZYIL', 'İSLAM BİLİM ALTIN ÇAĞI'],
      [-22, '15. – 18. YÜZYIL', 'RÖNESANS & KLASİK MEKANİK'],
      [-44, '19. – 21. YÜZYIL', 'ELEKTROMANYETİZMA & MODERN FİZİK']
    ];
    for (const [tz, title, sub] of timelineZones) {
      const tp = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 0.92),
        new THREE.MeshBasicMaterial({ map: buildTimelineFloorTexture(THREE, title, sub) })
      );
      tp.rotation.x = -Math.PI / 2;
      tp.position.set(0, 0.018, tz);
      scene.add(tp);
    }

    // Perimeter Exhibition Walls + Dark Wainscoting Dado
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.6, hallH, hallL), wallMat);
    wallL.position.set(-hallW * 0.5 - 0.3, hallH * 0.5, 0);
    wallL.receiveShadow = true;
    const wallR = wallL.clone();
    wallR.position.x = hallW * 0.5 + 0.3;
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(hallW + 1.2, hallH, 0.6), wallMat);
    wallN.position.set(0, hallH * 0.5, -hallL * 0.5 - 0.3);
    const wallS = wallN.clone();
    wallS.position.z = hallL * 0.5 + 0.3;
    scene.add(wallL, wallR, wallN, wallS);

    for (const sx of [-1, 1]) {
      const dado = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, hallL), wainscotMat);
      dado.position.set(sx * (hallW * 0.5 - 0.05), 0.525, 0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, hallL), brassMat);
      rail.position.set(sx * (hallW * 0.5 - 0.05), 1.08, 0);
      scene.add(dado, rail);
    }

    // Coffered Ceiling + Luminous Warm Skylight Strip + Golden Cove LED Cornices!
    for (const sx of [-1, 1]) {
      const ceilSide = new THREE.Mesh(new THREE.BoxGeometry(hallW * 0.34, 0.4, hallL), ceilingMat);
      ceilSide.position.set(sx * (hallW * 0.33), hallH + 0.1, 0);
      const skylightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, hallL), brassMat);
      skylightTrim.position.set(sx * (hallW * 0.168), hallH - 0.10, 0);
      const coveStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, hallL), coveLedMat);
      coveStrip.position.set(sx * (hallW * 0.49), hallH - 0.14, 0);
      const wallCrown = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, hallL), archBeamMat);
      wallCrown.position.set(sx * (hallW * 0.5 - 0.10), hallH - 0.26, 0);
      scene.add(ceilSide, skylightTrim, coveStrip, wallCrown);
    }
    const skyHalfLen = (hallL - 12.8) * 0.5;
    for (const sz of [-(6.4 + skyHalfLen * 0.5), 6.4 + skyHalfLen * 0.5]) {
      const skylightPane = new THREE.Mesh(
        new THREE.PlaneGeometry(hallW * 0.34, skyHalfLen),
        new THREE.MeshBasicMaterial({ color: 0xfaf5e8, side: THREE.DoubleSide })
      );
      skylightPane.rotation.x = Math.PI / 2;
      skylightPane.position.set(0, hallH - 0.05, sz);
      scene.add(skylightPane);
    }

    // STARRY PLANETARIUM ROTUNDA DOME CEILING (directly over z = 0)
    const starryTex = buildStarryDomeTexture(THREE);
    const starDome = new THREE.Mesh(
      new THREE.SphereGeometry(6.35, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshBasicMaterial({ map: starryTex, side: THREE.BackSide })
    );
    starDome.position.set(0, hallH - 0.1, 0);
    scene.add(starDome);

    const domeBaseCollar = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.16, 12, 48), brassMat);
    domeBaseCollar.rotation.x = Math.PI / 2;
    domeBaseCollar.position.set(0, hallH - 0.06, 0);
    scene.add(domeBaseCollar);

    // Golden meridian ribs inside the Starry Planetarium Dome
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(6.28, 0.055, 8, 32, Math.PI), brassMat);
      rib.position.set(0, hallH - 0.1, 0);
      rib.rotation.y = (i / 6) * Math.PI;
      scene.add(rib);
    }

    // Overhead Architectural Travertine Arches with Brass Underside Trim + Classical Bay Pilasters
    const archHalf = Math.floor((hallL * 0.5 - 4.5) / 9) * 9;
    for (let z = -archHalf; z <= archHalf; z += 9) {
      if (Math.abs(z) < 6.8) continue;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(hallW, 0.32, 0.38), archBeamMat);
      arch.position.set(0, hallH - 0.22, z);
      const archTrim = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.8, 0.05, 0.42), brassMat);
      archTrim.position.set(0, hallH - 0.40, z);
      scene.add(arch, archTrim);
    }
    for (const pz of [-(hallL * 0.5 - 1.5), hallL * 0.5 - 1.5]) {
      for (const sx of [-1, 1]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, hallH, 0.52), wallMat);
        pil.position.set(sx * (hallW * 0.5 - 0.18), hallH * 0.5, pz);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.70), brassMat);
        cap.position.set(sx * (hallW * 0.5 - 0.18), hallH - 0.28, pz);
        scene.add(pil, cap);
      }
    }

    // Wing Header Banners on Far Wall
    const tiBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.2),
      new THREE.MeshBasicMaterial({ map: buildWingBannerTexture(THREE, 'TÜRK-İSLAM BİLİM TARİHİ KANADI', 'SOL GALERİ', '#f59e0b') })
    );
    tiBanner.position.set(-5.6, 5.8, -hallL * 0.5 + 0.12);
    const wBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.2),
      new THREE.MeshBasicMaterial({ map: buildWingBannerTexture(THREE, 'DÜNYA BİLİM TARİHİ KANADI', 'SAĞ GALERİ', '#38bdf8') })
    );
    wBanner.position.set(5.6, 5.8, -hallL * 0.5 + 0.12);
    scene.add(tiBanner, wBanner);

    // CENTERPIECE ROTUNDA (z = 0): GIANT WORKING BRASS FOUCAULT PENDULUM + COMPASS PIT + CELESTIAL CROWN
    const rotunda = new THREE.Group();
    const pitOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.55, 0.42, 48), wainscotMat);
    pitOuter.position.y = 0.21;
    const pitInner = new THREE.Mesh(
      new THREE.CylinderGeometry(2.92, 2.92, 0.44, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.35 })
    );
    pitInner.position.y = 0.22;
    const pitBrassRim = new THREE.Mesh(new THREE.TorusGeometry(3.14, 0.09, 12, 48), brassMat);
    pitBrassRim.rotation.x = Math.PI / 2;
    pitBrassRim.position.y = 0.44;
    const innerCompassRing = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.035, 8, 48), brassMat);
    innerCompassRing.rotation.x = Math.PI / 2;
    innerCompassRing.position.y = 0.45;
    rotunda.add(pitOuter, pitInner, pitBrassRim, innerCompassRing);

    // 24 Luminous Brass Compass / Hour Pins around the Foucault Pendulum Pit
    foucaultPinMats.length = 0;
    for (let p = 0; p < 24; p++) {
      const a = (p / 24) * Math.PI * 2;
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xd6b05c,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.18,
        roughness: 0.25,
        metalness: 0.85
      });
      foucaultPinMats.push(pMat);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.36, 8), pMat);
      pin.position.set(Math.sin(a) * 2.55, 0.62, Math.cos(a) * 2.55);
      rotunda.add(pin);
    }

    // Physically Oscillating Giant Foucault Pendulum suspended from the Starry Dome Apex!
    foucaultPivot = new THREE.Group();
    foucaultPivot.position.set(0, hallH + 5.9, 0); // Apex at y = 14.9m
    const pendLen = 13.35;
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, pendLen, 8), brassMat);
    wire.position.y = -pendLen * 0.5;
    const bob = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 18),
      THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.14, metalness: 0.96, clearcoat: 0.8 })
        : brassMat
    );
    bob.position.y = -pendLen;
    bob.castShadow = true;
    const bobTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 12), brassMat);
    bobTip.rotation.x = Math.PI;
    bobTip.position.y = -pendLen - 0.52;
    const bobGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    bobGlow.position.y = -pendLen - 0.65;
    foucaultPivot.add(wire, bob, bobTip, bobGlow);
    rotunda.add(foucaultPivot);

    // Elevated Rotating Golden Armillary Crown Ring circling high above the pendulum
    rotundaCrown = new THREE.Group();
    rotundaCrown.position.y = 7.6;
    const cr1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.055, 10, 48), brassMat);
    cr1.rotation.x = Math.PI / 2 - 0.22;
    const cr2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.04, 10, 44),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.2 })
    );
    cr2.rotation.x = Math.PI / 2 + 0.25;
    rotundaCrown.add(cr1, cr2);
    rotunda.add(rotundaCrown);

    scene.add(rotunda);

    // Gallery Viewing Benches spaced cleanly along center aisle
    for (const bz of [-34, -14, 14, 34]) {
      const b = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 3.0), benchWoodMat);
      seat.position.y = 0.52;
      seat.castShadow = true;
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.14), wainscotMat);
      l1.position.set(0, 0.24, -1.1);
      const l2 = l1.clone(); l2.position.z = 1.1;
      b.add(seat, l1, l2);
      b.position.set(0, 0, bz);
      scene.add(b);
    }
  }

  function buildScientistExhibits() {
    exhibitNodes.length = 0;
    pickMeshes.length = 0;

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2be6b, roughness: 0.20, metalness: 0.90 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8e2ee, roughness: 0.22, metalness: 0.86 });
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x3b2c23, roughness: 0.42, metalness: 0.14 });
    const pedLightPlateMat = new THREE.MeshBasicMaterial({ color: 0xfff5db });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const velvetRopeMat = new THREE.MeshStandardMaterial({ color: 0x8b1e2b, roughness: 0.85, metalness: 0.05 });
    const glassCaseMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.24, clearcoat: 1.0 })
      : new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.24 });

    const tiList = SCIENCE_MUSEUM_SCIENTISTS.map((sc, idx) => ({ sc, idx })).filter((x) => x.sc.origin === 'turk-islam');
    const wList = SCIENCE_MUSEUM_SCIENTISTS.map((sc, idx) => ({ sc, idx })).filter((x) => x.sc.origin === 'world');

    const placeWallGallery = (items, sideSign) => {
      const count = items.length;
      const zStart = galleryHalfSpan;
      const zEnd = -galleryHalfSpan;
      const step = count > 1 ? (zEnd - zStart) / (count - 1) : 0;

      items.forEach(({ sc, idx }, slot) => {
        const z = zStart + slot * step;
        const wallX = sideSign * 10.78;
        const faceRotY = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;
        const frameMat = sc.origin === 'turk-islam' ? brassMat : steelMat;
        const accentHex = sc.origin === 'turk-islam' ? 0xf59e0b : 0x38bdf8;
        const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.42, roughness: 0.24, metalness: 0.5 });

        const grp = new THREE.Group();
        grp.position.set(wallX, 0, z);
        grp.rotation.y = faceRotY;

        // Recessed 4-Rail Gilded/Silver Museum Frame + Full-Bleed Edge-to-Edge Portrait (2.24m x 2.80m, exact 4:5)
        const artW = 2.24;
        const artH = 2.80;
        const artCY = 3.24;
        const railT = 0.12;
        const railD = 0.16;

        const frameBack = new THREE.Mesh(new THREE.BoxGeometry(artW + 0.08, artH + 0.08, 0.06), pedMat);
        frameBack.position.set(0, artCY, 0.03);
        frameBack.castShadow = true;

        const portraitTex = portraitTexturePool.getOrCreate(sc.id, () => buildScientistPortraitTexture(THREE, sc));
        const canvasMat = new THREE.MeshStandardMaterial({ map: portraitTex, roughness: 0.36, metalness: 0.04 });
        const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), canvasMat);
        canvasMesh.position.set(0, artCY, 0.068);
        canvasMesh.userData.exhibitIndex = idx;
        frameBack.userData.exhibitIndex = idx;

        const topRail = new THREE.Mesh(new THREE.BoxGeometry(artW + railT * 2 - 0.04, railT, railD), frameMat);
        topRail.position.set(0, artCY + artH * 0.5 + railT * 0.5 - 0.02, 0.08);
        const botRail = topRail.clone();
        botRail.position.y = artCY - artH * 0.5 - railT * 0.5 + 0.02;
        const leftRail = new THREE.Mesh(new THREE.BoxGeometry(railT, artH + railT * 2 - 0.04, railD), frameMat);
        leftRail.position.set(-artW * 0.5 - railT * 0.5 + 0.02, artCY, 0.08);
        const rightRail = leftRail.clone();
        rightRail.position.x = artW * 0.5 + railT * 0.5 - 0.02;
        [topRail, botRail, leftRail, rightRail].forEach((r) => {
          r.castShadow = true;
          r.userData.exhibitIndex = idx;
        });

        // Separate Engraved Museum Wall Nameplate Plaque mounted cleanly below the frame
        const plaqueW = 1.94;
        const plaqueH = 0.44;
        const plaqueY = 1.44;
        const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.06, plaqueH + 0.06, 0.045), frameMat);
        plaqueBack.position.set(0, plaqueY, 0.025);
        plaqueBack.userData.exhibitIndex = idx;
        const plaqueFace = new THREE.Mesh(
          new THREE.PlaneGeometry(plaqueW, plaqueH),
          new THREE.MeshStandardMaterial({ map: buildMuseumPlaqueTexture(THREE, sc), roughness: 0.34, metalness: 0.14 })
        );
        plaqueFace.position.set(0, plaqueY, 0.052);
        plaqueFace.userData.exhibitIndex = idx;

        // Warm Brass Picture Light Sconce + Soft Volumetric Gallery Spotlight Cone
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), brassMat);
        arm.rotation.x = Math.PI / 2;
        arm.position.set(0, 4.96, 0.28);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.18), brassMat);
        hood.position.set(0, 4.94, 0.52);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.03, 0.10), lampBulbMat);
        bulb.position.set(0, 4.89, 0.52);

        const spotBeamMat = new THREE.MeshBasicMaterial({
          color: sc.origin === 'turk-islam' ? 0xfef3c7 : 0xe0f2fe,
          transparent: true,
          opacity: 0.085,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const spotBeam = new THREE.Mesh(new THREE.ConeGeometry(1.42, 3.25, 16, 1, true), spotBeamMat);
        spotBeam.position.set(0, 3.28, 0.34);
        spotBeam.rotation.x = -0.10;

        // Classic Brass Stanchion Posts & Red Velvet Museum Guard Rope flanking the portrait bay
        for (const sx of [-1.24, 1.24]) {
          const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 12), brassMat);
          sBase.position.set(sx, 0.02, 1.42);
          const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.72, 8), brassMat);
          sPost.position.set(sx, 0.38, 1.42);
          const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), brassMat);
          sCap.position.set(sx, 0.76, 1.42);
          grp.add(sBase, sPost, sCap);
        }
        for (const side of [-1, 1]) {
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 8), velvetRopeMat);
          rope.rotation.z = Math.PI / 2;
          rope.position.set(side * 0.82, 0.62, 1.42);
          grp.add(rope);
        }

        // Gallery floor ring & Low-profile Glass Vitrine with Custom Animated 3D Artifact
        const glowRing = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.64, 28),
          new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(0, 0.02, 1.42);

        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.76, 0.72), pedMat);
        ped.position.set(0, 0.38, 1.42);
        ped.castShadow = true;
        ped.receiveShadow = true;
        ped.userData.exhibitIndex = idx;

        // Brushed Brass Top & Base Plinth Moldings + Warm Frosted LED Light Stage inside Vitrine!
        const pedTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.78), frameMat);
        pedTopTrim.position.set(0, 0.76, 1.42);
        const pedBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.06, 0.80), frameMat);
        pedBaseTrim.position.set(0, 0.03, 1.42);
        const pedLedStage = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.015, 0.56), pedLightPlateMat);
        pedLedStage.position.set(0, 0.788, 1.42);

        const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.68), glassCaseMat);
        vitrine.position.set(0, 1.07, 1.42);
        vitrine.userData.exhibitIndex = idx;

        const artifact = createMiniatureExhibit(THREE, sc, brassMat, accentMat, glassCaseMat);
        artifact.position.set(0, 0.81, 1.42);

        grp.add(
          frameBack, canvasMesh, topRail, botRail, leftRail, rightRail,
          plaqueBack, plaqueFace, arm, hood, bulb, spotBeam, glowRing,
          ped, pedTopTrim, pedBaseTrim, pedLedStage, vitrine, artifact
        );
        scene.add(grp);

        pickMeshes.push(canvasMesh, frameBack, topRail, botRail, leftRail, rightRail, plaqueFace, ped, vitrine);

        const viewX = sideSign < 0 ? wallX + 4.9 : wallX - 4.9;
        const targetYaw = sideSign < 0 ? Math.PI / 2 : -Math.PI / 2;
        exhibitNodes[idx] = {
          sc,
          index: idx,
          side: sideSign,
          category: getScientistCategory(sc),
          filteredMatch: true,
          worldPos: new THREE.Vector3(wallX, 2.6, z),
          viewPos: { x: viewX, y: 2.05, z },
          viewYaw: targetYaw,
          canvasMat,
          spotBeamMat,
          artifact,
          glowRing,
          minimapPos: null
        };
      });
    };

    placeWallGallery(tiList, -1);
    placeWallGallery(wList, 1);
  }

  function renderMinimap() {
    if (!minimapCanvas) return;
    const ctx = minimapCanvas.getContext('2d');
    const W = minimapCanvas.width;
    const H = minimapCanvas.height;
    ctx.clearRect(0, 0, W, H);

    // Dark blueprint floorplan
    ctx.fillStyle = 'rgba(11, 17, 29, 0.88)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(214, 176, 92, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Central red runner carpet & rotunda circle
    ctx.fillStyle = 'rgba(139, 30, 43, 0.42)';
    ctx.fillRect(W * 0.5 - 6, 12, 12, H - 24);
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 11, 0, Math.PI * 2);
    ctx.stroke();

    const mapX = (wx) => W * 0.5 + (wx / 11.2) * (W * 0.40);
    const mapY = (wz) => H * 0.5 + (wz / (hallL * 0.5)) * (H * 0.44);

    // Plot all 50 scientist exhibits
    for (const node of exhibitNodes) {
      if (!node) continue;
      const mx = node.side < 0 ? 15 : W - 15;
      const my = mapY(node.worldPos.z);
      node.minimapPos = { x: mx, y: my };
      const visited = passport.visited.has(node.sc.id);
      const isActive = node.index === activeIndex;
      const dimmed = activeDiscipline !== 'all' && !node.filteredMatch;

      ctx.beginPath();
      ctx.arc(mx, my, isActive ? 4.2 : 2.6, 0, Math.PI * 2);
      if (isActive) {
        ctx.fillStyle = '#ffffff';
      } else if (dimmed) {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
      } else if (visited) {
        ctx.fillStyle = '#34d399';
      } else {
        ctx.fillStyle = node.side < 0 ? '#f59e0b' : '#38bdf8';
      }
      ctx.fill();
      if (isActive) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Live player position + view direction FOV cone
    const px = mapX(camState.x);
    const py = mapY(camState.z);
    // Forward direction in world: (-sin(yaw), -cos(yaw))
    const dirX = -Math.sin(camState.yaw);
    const dirY = -Math.cos(camState.yaw);
    const ang = Math.atan2(dirY, dirX);

    ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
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
    const sideShiftZ = node.side < 0 ? -1.18 : 1.18;
    flyToPose(node.viewPos.x, node.viewPos.y, node.viewPos.z + sideShiftZ, node.viewYaw, 0.16);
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
      if (byIds.length) parts.push(`<div class="m3d-inf-row"><span class="m3d-inf-lbl">Etkilendiği:</span>${renderPills(byIds)}</div>`);
      if (toIds.length) parts.push(`<div class="m3d-inf-row"><span class="m3d-inf-lbl">İlham Verdiği:</span>${renderPills(toIds)}</div>`);
      infWrap.innerHTML = parts.join('');
      infWrap.style.display = parts.length ? '' : 'none';
      infWrap.querySelectorAll('[data-jump-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          stopAudio(true);
          focusExhibit(Number(btn.dataset.jumpIdx));
        });
      });
    }

    const simBtn = cardEl.querySelector('#btnMuseumOpenSim');
    const sims = getSims?.() || [];
    const targetSim = sims.find((s) => s.code === sc.simCode);
    if (targetSim) {
      simBtn.textContent = `Deneyi Aç: ${sc.simCode} →`;
      simBtn.onclick = () => {
        close(false);
        onSelectSim?.(targetSim.id);
      };
    } else {
      simBtn.textContent = '3B Şehre Dön';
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

    cardEl.classList.add('open');
    cardEl.setAttribute('aria-hidden', 'false');
    updateAudioButtonUI();
  }

  function hideCard() {
    activeIndex = -1;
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
    const hits = raycaster.intersectObjects(pickMeshes, false);
    if (hits.length && typeof hits[0].object.userData.exhibitIndex === 'number') {
      stopAudio(true);
      focusExhibit(hits[0].object.userData.exhibitIndex);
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
    } else if (openState && webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (ev.key === 'Escape') {
      if (activeIndex >= 0) hideCard();
      else close();
      ev.preventDefault();
      return;
    }
    if (ev.code === 'KeyE' && nearbyIndex >= 0) {
      stopAudio(true);
      focusExhibit(nearbyIndex);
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
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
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
      const fwd = (has('KeyW') || has('ArrowUp') ? 1 : 0) - (has('KeyS') || has('ArrowDown') ? 1 : 0);
      const strafe = (has('KeyD') || has('ArrowRight') ? 1 : 0) - (has('KeyA') || has('ArrowLeft') ? 1 : 0);
      if (fwd !== 0 || strafe !== 0) {
        const spd = has('ShiftLeft') || has('ShiftRight') ? 11.5 : 6.4;
        const sinY = Math.sin(camState.yaw);
        const cosY = Math.cos(camState.yaw);
        let mx = -sinY * fwd + cosY * strafe;
        let mz = -cosY * fwd - sinY * strafe;
        const mag = Math.hypot(mx, mz) || 1;
        mx /= mag; mz /= mag;
        let nx = Math.max(-8.2, Math.min(8.2, camState.x + mx * spd * dt));
        let nz = Math.max(-walkZMax, Math.min(walkZMax, camState.z + mz * spd * dt));
        // Prevent walking into central Foucault Pendulum pit (r = 3.85)
        const rDist = Math.hypot(nx, nz);
        if (rDist < 3.85 && rDist > 0.01) {
          nx = (nx / rDist) * 3.85;
          nz = (nz / rDist) * 3.85;
        }
        camState.x = nx;
        camState.z = nz;
        camState.y = 2.05 + Math.sin(elapsed * 8.5) * 0.035;
        applyCameraPose();
      }
    }

    // Animate Giant Foucault Pendulum (harmonic swing + Earth-rotation precession + luminous compass pins!)
    if (foucaultPivot) {
      const swing = Math.sin(elapsed * 1.45) * 0.215;
      const precession = elapsed * 0.045;
      foucaultPivot.rotation.y = precession;
      foucaultPivot.rotation.z = swing;
      const activePinA = Math.round((((precession % (Math.PI * 2)) / (Math.PI * 2)) * 24 + 24) % 24) % 24;
      const activePinB = (activePinA + 12) % 24;
      for (let i = 0; i < foucaultPinMats.length; i++) {
        foucaultPinMats[i].emissiveIntensity = (i === activePinA || i === activePinB) ? 1.35 : 0.16;
      }
      // Refresh shadow map at ~10Hz for the swinging Foucault bob instead of every frame
      shadowRefreshAccum += dt;
      if (shadowRefreshAccum >= 0.1 && renderer?.shadowMap) {
        shadowRefreshAccum = 0;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (rotundaCrown) rotundaCrown.rotation.y += dt * 0.28;

    // Animate all 50 custom vitrine artifacts + check nearest exhibit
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

    nearbyIndex = bestIdx;
    if (nearEl) {
      const show = bestIdx >= 0 && bestIdx !== activeIndex;
      if (show !== lastNearShow) {
        lastNearShow = show;
        nearEl.classList.toggle('open', show);
        nearEl.setAttribute('aria-hidden', String(!show));
      }
      if (show) {
        const nextText = `${exhibitNodes[bestIdx].sc.name} — İncele`;
        if (nextText !== lastNearText) {
          lastNearText = nextText;
          if (!nearTextEl) nearTextEl = nearEl.querySelector('#museum3DNearText');
          if (nearTextEl) nearTextEl.textContent = nextText;
        }
      }
    }

    renderer.render(scene, camera);
    renderMinimap();
  }

  let museumThreeSeq = 0;

  function finishOpen(initialScientistId) {
    initWebGL();
    handleResize();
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
          camState.pitch = 0.16;
          applyCameraPose();
          focusExhibit(idx);
        }
      }
    } else {
      hideCard();
      camState.x = 0;
      camState.y = 2.05;
      camState.z = entranceZ;
      camState.yaw = 0;
      camState.pitch = 0.03;
      camState.tween = null;
      applyCameraPose();
    }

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
    stopAudio(true);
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
    if (scene) {
      const disposedTextures = new Set();
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const material of materials) {
          if (!material) continue;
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
    portraitTexturePool.clear();
    exhibitNodes.length = 0;
    pickMeshes.length = 0;
    foucaultPinMats.length = 0;
    rotundaCrown = null;
    foucaultPivot = null;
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
    passportPanelEl = null;
    toastEl = null;
  }

  return { open, close, isOpen: () => openState, focusExhibit, dispose };
}
