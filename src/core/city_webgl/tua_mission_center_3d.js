/** Interactive Türkiye Uzay Ajansı Görev Kontrol Merkezi. */
import { createCityPostComposer, loadCityGLB, normalizeGLBToBox } from './postfx_and_glb.js';
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import { getThree } from '../three_loader.js';
import { createInteriorGameEnhancer, readInteriorGamepad } from './interior_game_enhancer.js';
import {
  TUA_EXTRA_EXHIBITS,
  createTuaSpaceExhibits,
  makeAerospaceFloorTexture,
  makeAerospaceWallTexture,
  makeSpaceWindowTexture
} from './tua_space_exhibits.js';

const MU_EARTH = 3.986004418e14; // m^3 / s^2
const R_EARTH_KM = 6371;
const C_KM_S = 299792.458;
const G_EARTH = 9.81;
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
  { id: 'imece', label: 'İMECE', distKm: 680, note: 'Alçak yörünge · anlık bağlantı' },
  { id: 'turksat6a', label: 'Türksat 6A', distKm: 35786, note: 'GEO · yer–uydu–yer çift yön ~240 ms' },
  { id: 'moon', label: 'Ay', distKm: 384400, note: 'Derin uzay · hissedilir ~2,6 s yanıt süresi' },
  { id: 'mars', label: 'Mars (yakın)', distKm: 54600000, note: 'En yakın konum · canlı kumanda mümkün değil' }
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
    camPos: [0, 5.15, 7.6],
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
    placement: [-6.65, 2.8, 0.83],
    camPos: [-3.4, 3.6, 6.1],
    camTarget: [-6.60, 1.60, 2.8],
    simCodes: ['FİZ.12.1.3', 'FİZ.11.1.3-egik', 'FİZ.11.1.3']
  },
  {
    id: 'comms',
    key: '3',
    label: 'Haberleşme & Tayf',
    short: 'Haberleşme',
    eyebrow: 'İstasyon B · EM Dalga & Doppler',
    accent: '#f59e0b',
    placement: [6.65, 2.8, -0.83],
    camPos: [3.4, 3.6, 6.1],
    camTarget: [6.60, 1.62, 2.8],
    simCodes: ['FİZ.12.3.5', 'FİZ.12.3.7', 'FİZ.12.4.7']
  },
  {
    id: 'power',
    key: '4',
    label: 'Güç & Kütleçekim',
    short: 'Güç / g',
    eyebrow: 'İstasyon C · Fotoelektrik & Düşüş',
    accent: '#10b981',
    placement: [7.4, -6.2, -1.09],
    camPos: [3.6, 3.7, -3.8],
    camTarget: [7.35, 1.72, -6.2],
    simCodes: ['FİZ.12.4.2', 'FİZ.12.4.3', 'FİZ.11.1.2']
  },
  {
    id: 'missions',
    key: '5',
    label: 'Türkiye Misyonları',
    short: 'Misyonlar',
    eyebrow: 'Görev Panosu · TUA',
    accent: '#e11d48',
    placement: [-7.4, -6.2, 1.09],
    camPos: [-3.6, 3.7, -3.8],
    camTarget: [-7.35, 1.65, -6.2],
    simCodes: ['FİZ.11.1.9', 'FİZ.12.1.3', 'FİZ.12.3.5']
  }
]);

const STATION_BY_ID = new Map(STATIONS.map((s) => [s.id, s]));
const OVERVIEW_CAM = Object.freeze({ pos: [0, 4.95, 13.45], target: [0, 3.03, -3] });
const MISSION_ROOM_LIMITS = Object.freeze({ x: 11.25, minY: 1.2, maxY: 7.7, z: 13.83 });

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

function makeEarthTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const sea = ctx.createLinearGradient(0, 0, 0, 256);
  sea.addColorStop(0, '#13315c');
  sea.addColorStop(0.2, '#0d3b66');
  sea.addColorStop(0.5, '#0b4f78');
  sea.addColorStop(0.8, '#0d3b66');
  sea.addColorStop(1, '#13315c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, 512, 256);

  // Polar ice caps
  ctx.fillStyle = 'rgba(226, 240, 252, 0.85)';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);

  // Subtle lat/lon telemetry grid
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
  ctx.lineWidth = 0.8;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // Stylized landmass silhouettes (equirectangular: lon 0 -> x=256, lat 0 -> y=128)
  const drawBlob = (pts, fill) => {
    ctx.beginPath();
    pts.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * 512;
      const y = ((90 - lat) / 180) * 256;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // North & South America
  drawBlob([[-165, 65], [-130, 70], [-82, 63], [-60, 46], [-80, 26], [-98, 18], [-112, 28], [-126, 48], [-148, 60]], '#2f7d57');
  drawBlob([[-80, 10], [-60, 8], [-36, -8], [-46, -28], [-66, -53], [-74, -40], [-81, -6]], '#2b7652');
  // Greenland
  drawBlob([[-52, 61], [-42, 81], [-18, 76], [-32, 62]], '#d7e6f2');
  // Europe
  drawBlob([[-9, 37], [2, 51], [14, 58], [28, 70], [44, 65], [40, 48], [26, 42], [14, 44], [2, 42]], '#358860');
  // Africa
  drawBlob([[-16, 16], [-6, 35], [12, 34], [33, 31], [44, 12], [50, 10], [38, -16], [22, -34], [14, -22], [8, 4], [-8, 6]], '#5d8b55');
  // Asia
  drawBlob([[26, 41], [44, 65], [105, 73], [168, 66], [142, 48], [122, 38], [120, 22], [102, 10], [92, 22], [78, 8], [67, 25], [52, 26], [36, 36]], '#387f5a');
  // Arabia / Sahara warm tint
  drawBlob([[-10, 28], [28, 30], [32, 16], [-10, 18]], 'rgba(194, 158, 96, 0.55)');
  drawBlob([[36, 32], [58, 24], [48, 14], [38, 22]], 'rgba(194, 158, 96, 0.62)');
  // Australia
  drawBlob([[114, -22], [136, -12], [153, -26], [146, -38], [120, -34]], '#7c8f52');
  // Türkiye highlight accent right around lon 26..45, lat 36..42
  drawBlob([[26, 41.8], [44.5, 41.3], [44.2, 37.1], [35.8, 36.2], [27.2, 36.8]], '#f43f5e');

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCloudTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 68; i++) {
    const x = rand() * 256;
    const y = 16 + rand() * 96;
    const rx = 10 + rand() * 26;
    const ry = 3 + rand() * 7;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
    g.addColorStop(0, 'rgba(241, 248, 255, 0.42)');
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
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#aeb7c4';
  ctx.fillRect(0, 0, 256, 128);
  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = `rgba(100, 112, 130, ${0.18 + rand() * 0.22})`;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 128, 8 + rand() * 20, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 42; i++) {
    const x = rand() * 256;
    const y = rand() * 128;
    const r = 1.5 + rand() * 5.5;
    ctx.fillStyle = 'rgba(71, 82, 99, 0.38)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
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

function makeScreenTexture(THREE, { title, subtitle, accent, kind }) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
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

  if (kind === 'groundtrack') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = 24; x <= 488; x += 4) {
      const t = (x - 24) / 464;
      const y = 148 + Math.sin(t * Math.PI * 2.4 + 0.5) * 58;
      if (x === 24) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(24, 148); ctx.lineTo(488, 148); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(286, 114, 7, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('ANKARA / TUA', 298, 118);
    ctx.fillText('v = √(GM/r)   T = 2π√(r³/GM)   vk = √(2GM/r)', 24, 228);
  } else if (kind === 'launch') {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, 214);
    ctx.quadraticCurveTo(180, 74, 472, 108);
    ctx.stroke();
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Δv HEDEFİ: ≥ 8,9 km/s', 32, 98);
    ctx.fillText('KÁRMÁN HATTI: 100 km', 32, 124);
    ctx.fillText('KAÇIŞ HIZI: 11,2 km/s', 32, 150);
  } else if (kind === 'comms') {
    const grad = ctx.createLinearGradient(28, 0, 484, 0);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.35, '#f59e0b');
    grad.addColorStop(0.65, '#34d399');
    grad.addColorStop(1, '#a78bfa');
    ctx.fillStyle = grad;
    ctx.fillRect(28, 92, 456, 22);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 28; x <= 484; x += 3) {
      const f = 0.04 + ((x - 28) / 456) * 0.16;
      const y = 176 + Math.sin(x * f) * 26;
      if (x === 28) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('LEO: ~2 ms   GEO: ~240 ms   AY: ~1,28 sn', 28, 228);
  } else if (kind === 'power') {
    for (let i = 0; i < 6; i++) {
      const h = 42 + Math.round(Math.sin((i + 1) * 0.45) * 76);
      ctx.fillStyle = i === 3 ? '#10b981' : 'rgba(16, 185, 129, 0.55)';
      ctx.fillRect(36 + i * 72, 206 - h, 48, h);
    }
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('P = Pmax · I · cos(θ)   |   G = m · g', 30, 232);
  } else {
    const rows = [
      ['İMECE', 'LEO 680 km', '#38bdf8'],
      ['TÜRKSAT 6A', 'GEO 35.786 km', '#f59e0b'],
      ['İNSANLI MİSYON', 'ISS 420 km', '#22d3ee'],
      ['AY PROGRAMI', '384.400 km', '#a78bfa']
    ];
    rows.forEach(([name, tag, col], i) => {
      const y = 84 + i * 38;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.fillRect(24, y, 464, 30);
      ctx.fillStyle = col;
      ctx.fillRect(24, y, 6, 30);
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(name, 42, y + 20);
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillStyle = col;
      ctx.fillText(tag, 330, y + 20);
    });
  }

  // Subtle top-left diagonal monitor glass highlight
  const sheen = ctx.createLinearGradient(0, 0, 260, 180);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 254);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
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
    hint: 'Gezegenlerde g sekmesinde Ay’ı seçip 10 m düşüş tüpünü başlat.'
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

  // Interactive station states
  const state = {
    orbitPreset: 'turksat6a',
    altKm: 35786,
    launchAngle: 64,
    launchDv: 9.2,
    launchActive: false,
    launchProgress: 0,
    launchCountdown: 0,
    launchResult: null,
    commsTarget: 'turksat6a',
    commsBand: 'microwave',
    commsPingActive: false,
    commsPingT: 0,
    dopplerVelKmS: 0,
    powerTab: 'solar',
    solarAngle: 18,
    solarIntensity: 90,
    eclipse: false,
    gravityBody: 'moon',
    massKg: 60,
    dropActive: false,
    dropElapsed: 0
  };

  // Animated 3D references
  let earthPivot = null;
  let earthClouds = null;
  let imecePivot = null;
  let turksatPivot = null;
  let downlinkCone = null;
  let moonPivot = null;
  let customRing = null;
  let customPivot = null;
  let customSat = null;
  let customRingRadius = 0;
  let launchRocket = null;
  let launchFlame = null;
  let launchPadOriginY = 1.18;
  let commsDishHead = null;
  const rfPulses = [];
  let rfPulseMat = null;
  let solarWingPivot = null;
  let solarLampLight = null;
  let solarLampBulb = null;
  let dropBallEarth = null;
  let dropBallOther = null;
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
        </nav>
        <div class="tua3d-top-actions">
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaQuests" aria-expanded="false" aria-controls="tuaQuestPopover" title="Komuta odası görevleri">Görev 0/${TUA_QUESTS.length}</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaAudio" aria-pressed="false" title="Hafif roket, ping ve görev ses efektleri">Ses: Kapalı</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSimToggle" aria-pressed="false" title="Yörünge hareketini duraklat / başlat (Boşluk)">Duraklat</button>
          <button type="button" class="tua3d-ctrl-btn" id="btnTuaSimSpeed" title="Yörünge zaman ölçeğini değiştir">1×</button>
          <button type="button" class="tua3d-exit-btn" id="btnTuaExit" title="3B Fizik Şehrine Dön (Esc)">← Şehre Dön</button>
        </div>
      </header>

      <div class="tua3d-quest-pop" id="tuaQuestPopover" role="region" aria-label="TUA Görev Listesi" hidden></div>
      <div class="tua3d-toast" id="tuaToast" role="status" hidden></div>

      <aside class="tua3d-panel" id="tuaStationPanel" aria-label="İstasyon kontrol paneli"></aside>

      <div class="tua3d-status" id="tuaStatusSr" role="status" aria-live="polite"></div>
      <div class="tua3d-hint">WASD: Salonda Gez · Sürükle: Döndür · 1–5: İstasyonlar · Sergilere &amp; 3B Kartlara Tıkla · R: Salon · Esc: Çık</div>
    `;

    hostEl.appendChild(overlayEl);
    canvasEl = overlayEl.querySelector('.tua3d-canvas');
    panelEl = overlayEl.querySelector('#tuaStationPanel');
    statusEl = overlayEl.querySelector('#tuaStatusSr');
    pinsLayerEl = overlayEl.querySelector('.tua3d-pins');
    questPopEl = overlayEl.querySelector('#tuaQuestPopover');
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
      { id: 'orrery', label: 'Güneş Sistemi', accent: '#f59e0b' },
      { id: 'eva', label: 'EVA Giysisi', accent: '#22d3ee' },
      { id: 'rover', label: 'AYAP-1 Ay Aracı', accent: '#a78bfa' },
      { id: 'telescope', label: 'Uzay Teleskobu', accent: '#10b981' }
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
        if (id === 'overview') focusOverview();
        else focusStation(id);
      });
    });
    overlayEl.querySelector('#btnTuaQuests')?.addEventListener('click', () => toggleQuestsPopover());
    overlayEl.querySelector('#btnTuaAudio')?.addEventListener('click', () => {
      sfx.setEnabled(!sfx.isEnabled());
      syncAudioUI();
      if (sfx.isEnabled()) sfx.tick();
      announce(sfx.isEnabled() ? 'Komuta odası ses efektleri açıldı.' : 'Komuta odası ses efektleri kapatıldı.');
    });
    overlayEl.querySelector('#btnTuaExit')?.addEventListener('click', () => close(true));
    overlayEl.querySelector('#btnTuaSimToggle')?.addEventListener('click', toggleSimPaused);
    overlayEl.querySelector('#btnTuaSimSpeed')?.addEventListener('click', cycleSimSpeed);
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) toastEl.hidden = true; }, 3200);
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
          return `<button type="button" class="tua3d-quest-item${ok ? ' done' : ''}" data-quest-station="${q.station}">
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
        focusStation(el.dataset.questStation);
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

    ctx.strokeStyle = 'rgba(56,189,248,0.16)';
    ctx.lineWidth = 1;
    for (let x = 64; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 66); ctx.lineTo(x, 322); ctx.stroke(); }
    for (let y = 98; y < 322; y += 44) { ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(W - 28, y); ctx.stroke(); }

    ctx.fillStyle = '#95d9ca';
    ctx.fillRect(28, 22, 6, 30);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('Canlı yörünge telemetrisi', 44, 44);

    const badge = state.launchActive
      ? { text: 'FIRLATMA AKTİF', bg: '#b45309' }
      : (state.commsPingActive
        ? { text: 'RF PİNG YAYINDA', bg: '#0369a1' }
        : (state.eclipse
          ? { text: 'TUTULMA · BATARYA', bg: '#9f1239' }
          : { text: 'TELEMETRİ NOMİNAL', bg: '#065f46' }));
    ctx.fillStyle = badge.bg;
    ctx.fillRect(W - 246, 20, 218, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(badge.text, W - 230, 41);

    const mapL = 34; const mapW = W - 68; const midY = 194;
    ctx.strokeStyle = 'rgba(226,232,240,0.22)';
    ctx.beginPath(); ctx.moveTo(mapL, midY); ctx.lineTo(mapL + mapW, midY); ctx.stroke();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const phaseShift = simTime * 0.42;
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const px = mapL + u * mapW;
      const py = midY - Math.sin(u * Math.PI * 2 + phaseShift) * 86;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const satU = ((simTime * 0.08) % 1 + 1) % 1;
    const satX = mapL + satU * mapW;
    const satY = midY - Math.sin(satU * Math.PI * 2 + phaseShift) * 86;
    ctx.fillStyle = 'rgba(34,211,238,0.28)';
    ctx.beginPath(); ctx.arc(satX, satY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath(); ctx.arc(satX, satY, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cffafe';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('İMECE (LEO)', Math.min(W - 140, satX + 12), satY - 8);

    const ankX = mapL + mapW * 0.597;
    const ankY = midY - 46;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.arc(ankX, ankY, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(ankX, ankY); ctx.lineTo(ankX, midY); ctx.stroke();
    ctx.beginPath(); ctx.arc(ankX, midY, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('TÜRKSAT 6A · 42°E GEO', ankX + 13, midY + 4);

    const m = computeOrbitMetrics(state.altKm);
    const solarW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * Math.max(0, Math.cos((state.solarAngle * Math.PI) / 180)));
    const cells = [
      ['İRTİFA (h)', `${fmtInt(state.altKm)} km`],
      ['YÖRÜNGE HIZI', `${fmtNum(m.speedKmS, 2)} km/s`],
      ['PERİYOT (T)', fmtPeriod(m.periodSec)],
      ['ÇEKİM (g)', `${fmtNum(m.gravity, 2)} m/s²`],
      ['PANEL GÜCÜ', `${fmtInt(solarW)} W`],
      ['GÖREVLER', `${completedQuests.size} / ${TUA_QUESTS.length}`]
    ];
    const cw = (mapW - 5 * 10) / 6;
    cells.forEach(([lbl, val], i) => {
      const cx = mapL + i * (cw + 10);
      ctx.fillStyle = 'rgba(15,23,42,0.86)';
      ctx.fillRect(cx, 336, cw, 68);
      ctx.strokeStyle = 'rgba(56,189,248,0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, 336.5, cw - 1, 67);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(lbl, cx + 10, 358);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(val, cx + 10, 388);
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
      const act = (activeStationId === null && target === 'overview') || target === activeStationId;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });
    for (const [id, pin] of stationPins) {
      const isEx = id.startsWith('ex:');
      pin.classList.toggle('active', isEx ? id === `ex:${activeExhibitId}` : id === activeStationId);
      pin.classList.toggle('is-hovered', !isEx && id === hoveredStationId);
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

  function updateCustomOrbitGeometry() {
    if (!THREE || !customPivot) return;
    const nextR = altToVisualRadius(state.altKm);
    if (Math.abs(nextR - customRingRadius) < 0.005) return;
    customRingRadius = nextR;
    if (customRing) {
      customRing.geometry?.dispose?.();
      customRing.geometry = new THREE.TorusGeometry(nextR, 0.022, 10, 108);
    }
    if (customSat) {
      customSat.position.set(nextR, 0, 0);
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
  }

  function syncCommsBandVisuals() {
    const band = COMMS_BANDS.find((b) => b.id === state.commsBand) || COMMS_BANDS[1];
    if (rfPulseMat) rfPulseMat.color.setHex(band.color);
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
      const m = computeOrbitMetrics(state.altKm);
      const presetObj = ORBIT_PRESETS.find((p) => p.id === state.orbitPreset);
      const note = presetObj
        ? presetObj.note
        : 'İrtifa arttıkça kütleçekim ivmesi ve kararlı yörünge hızı azalır; Kepler’in 3. yasası gereği periyot hızla büyür.';
      const sliderVal = Math.round(Math.min(42000, state.altKm));
      bodyHtml = `
        <div class="tua3d-chips">
          ${ORBIT_PRESETS.map((p) => `
            <button type="button" class="tua3d-chip${state.orbitPreset === p.id ? ' active' : ''}" data-orbit-preset="${p.id}">${escapeHtml(p.label)}</button>
          `).join('')}
        </div>
        <label class="tua3d-field">
          <span>İrtifa (Dünya yüzeyinden) <strong id="tuaAltVal">${fmtInt(state.altKm)} km</strong></span>
          <input type="range" id="tuaAltRange" min="200" max="42000" step="100" value="${sliderVal}" />
        </label>
        <div class="tua3d-metrics">
          <div class="tua3d-metric"><span>Yörünge Hızı</span><strong id="tuaVelVal">${fmtNum(m.speedKmS, 2)} km/s</strong></div>
          <div class="tua3d-metric"><span>Kaçış Hızı</span><strong id="tuaEscVal">${fmtNum(m.escapeKmS, 2)} km/s</strong></div>
          <div class="tua3d-metric"><span>Periyot (T)</span><strong id="tuaPerVal">${fmtPeriod(m.periodSec)}</strong></div>
          <div class="tua3d-metric"><span>Çekim (g)</span><strong id="tuaGravVal">${fmtNum(m.gravity, 2)} m/s²</strong></div>
        </div>
        <div class="tua3d-btn-row">
          <button type="button" class="tua3d-primary-btn" id="btnTuaHohmann">${hohmannActive ? 'Hohmann Transferini Durdur' : 'Hohmann Transferi (LEO → GEO)'}</button>
        </div>
        <p class="tua3d-note" id="tuaOrbitNote">${escapeHtml(hohmannActive ? 'Eliptik Hohmann transferi: Yerberide Δv₁ ≈ +2,40 km/s, yerötede Δv₂ ≈ +1,46 km/s itkiyle minimum yakıtla LEO’dan GEO’ya çıkılır.' : note)}</p>
        ${renderSimLinksHtml(st.simCodes)}
      `;
    } else if (st.id === 'launch') {
      const res = state.launchResult || evaluateLaunchProfile(state.launchAngle, state.launchDv);
      const btnText = state.launchActive
        ? (state.launchCountdown > 0 ? `T-${Math.ceil(state.launchCountdown)}…` : 'Uçuş Sürüyor…')
        : 'Fırlat (T-3)';
      bodyHtml = `
        <label class="tua3d-field">
          <span>Fırlatma Açısı <strong id="tuaAngleVal">${state.launchAngle}°</strong></span>
          <input type="range" id="tuaAngleRange" min="30" max="90" step="1" value="${state.launchAngle}" />
        </label>
        <label class="tua3d-field">
          <span>Toplam İtki (Δv) <strong id="tuaDvVal">${fmtNum(state.launchDv, 1)} km/s</strong></span>
          <input type="range" id="tuaDvRange" min="2" max="11.8" step="0.1" value="${state.launchDv}" />
        </label>
        <div class="tua3d-btn-row">
          <button type="button" class="tua3d-primary-btn" id="btnTuaLaunch">${btnText}</button>
          <button type="button" class="tua3d-ghost-btn" id="btnTuaLaunchReset">Rampaya Al</button>
        </div>
        <div class="tua3d-callout tone-${res.tone}" id="tuaLaunchOut">
          <strong>${escapeHtml(res.label)}</strong>
          <span>${escapeHtml(res.detail)}</span>
        </div>
        ${renderSimLinksHtml(st.simCodes)}
      `;
    } else if (st.id === 'comms') {
      const target = COMMS_TARGETS.find((t) => t.id === state.commsTarget) || COMMS_TARGETS[1];
      const band = COMMS_BANDS.find((b) => b.id === state.commsBand) || COMMS_BANDS[1];
      const oneWay = target.distKm / C_KM_S;
      const roundTrip = oneWay * 2;
      const shiftLabel = state.dopplerVelKmS === 0
        ? 'Kayma yok (Δλ = 0)'
        : (state.dopplerVelKmS < 0 ? 'Maviye kayma (yaklaşıyor · f artar)' : 'Kırmızıya kayma (uzaklaşıyor · λ artar)');
      const dopplerPct = Math.round(50 + (state.dopplerVelKmS / 50) * 44);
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
        <div class="tua3d-metrics">
          <div class="tua3d-metric"><span>Tek Yön</span><strong>${fmtLightTime(oneWay)}</strong></div>
          <div class="tua3d-metric"><span>Çift Yön (Ping)</span><strong>${fmtLightTime(roundTrip)}</strong></div>
          <div class="tua3d-metric"><span>Frekans</span><strong>${escapeHtml(band.freq)}</strong></div>
          <div class="tua3d-metric"><span>Dalga Boyu</span><strong>${escapeHtml(band.wave)}</strong></div>
        </div>
        <button type="button" class="tua3d-primary-btn" id="btnTuaPing">Sinyal Gönder (Ping)</button>
        <p class="tua3d-note">${escapeHtml(target.note)}. ${escapeHtml(band.note)}</p>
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
          <div class="tua3d-metrics">
            <div class="tua3d-metric"><span>Üretilen Güç</span><strong id="tuaPowOut">${fmtInt(outW)} W</strong></div>
            <div class="tua3d-metric"><span>cos(θ) Verimi</span><strong id="tuaPowEff">%${Math.round(eff * 100)}</strong></div>
            <div class="tua3d-metric"><span>Uydu Yükü</span><strong>${loadW} W</strong></div>
            <div class="tua3d-metric"><span>Batarya Dengesi</span><strong id="tuaPowNet">${netW >= 0 ? '+' : ''}${fmtInt(netW)} W</strong></div>
          </div>
          <p class="tua3d-note">Güneş ışınları panele dik (θ = 0°) geldiğinde güç maksimumdur; tutulma sırasında uydu bataryadan beslenir.</p>
          ${renderSimLinksHtml(['FİZ.12.4.2', 'FİZ.12.4.3'])}
        `;
      } else {
        const body = GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0];
        const wEarth = state.massKg * G_EARTH;
        const wBody = state.massKg * body.g;
        const tEarth = Math.sqrt((2 * DROP_HEIGHT_M) / G_EARTH);
        const tBody = body.g > 0 ? `${fmtNum(Math.sqrt((2 * DROP_HEIGHT_M) / body.g), 2)} sn` : 'Süzülür';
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
          <button type="button" class="tua3d-primary-btn" id="btnTuaDrop">3B Tüpte ${DROP_HEIGHT_M} m’den Bırak</button>
          <div class="tua3d-metrics">
            <div class="tua3d-metric"><span>Dünya Ağırlığı</span><strong id="tuaWEarth">${fmtInt(wEarth)} N</strong></div>
            <div class="tua3d-metric"><span>${escapeHtml(body.label)} Ağırlığı</span><strong id="tuaWBody">${fmtInt(wBody)} N</strong></div>
            <div class="tua3d-metric"><span>Dünya (${DROP_HEIGHT_M} m)</span><strong>${fmtNum(tEarth, 2)} sn</strong></div>
            <div class="tua3d-metric"><span>${escapeHtml(body.label)} (${DROP_HEIGHT_M} m)</span><strong>${tBody}</strong></div>
          </div>
          <p class="tua3d-note">${escapeHtml(body.note)}</p>
          ${renderSimLinksHtml(['FİZ.11.1.2'])}
        `;
      }
    } else if (st.id === 'missions') {
      const byCode = getSimByCodeMap();
      bodyHtml = `
        <div class="tua3d-mission-list">
          ${TUA_MISSIONS.map((m) => {
            const firstSim = m.simCodes.map((c) => byCode.get(c)).find(Boolean);
            return `
              <article class="tua3d-mission-card" style="--m-accent:${m.accent}">
                <div class="tua3d-m-head">
                  <strong>${escapeHtml(m.title)}</strong>
                  <span>${escapeHtml(m.badge)}</span>
                </div>
                <p>${escapeHtml(m.summary)}</p>
                <div class="tua3d-m-phys"><strong>Fizik bağı:</strong> ${escapeHtml(m.physics)}</div>
                <div class="tua3d-m-actions">
                  <button type="button" class="tua3d-ghost-btn" data-mission-focus="${m.station}" data-mission-orbit="${m.orbitPreset}">3B İstasyona Git</button>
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
      const m = computeOrbitMetrics(state.altKm);
      panelEl.querySelector('#tuaAltVal').textContent = `${fmtInt(state.altKm)} km`;
      panelEl.querySelector('#tuaVelVal').textContent = `${fmtNum(m.speedKmS, 2)} km/s`;
      panelEl.querySelector('#tuaEscVal').textContent = `${fmtNum(m.escapeKmS, 2)} km/s`;
      panelEl.querySelector('#tuaPerVal').textContent = fmtPeriod(m.periodSec);
      panelEl.querySelector('#tuaGravVal').textContent = `${fmtNum(m.gravity, 2)} m/s²`;
      panelEl.querySelectorAll('[data-orbit-preset]').forEach((b) => b.classList.remove('active'));
    });

    panelEl.querySelector('#btnTuaHohmann')?.addEventListener('click', () => {
      hohmannActive = !hohmannActive;
      hohmannPhase = 0;
      if (hohmannGroup) hohmannGroup.visible = hohmannActive;
      gameEnhancer?.foley?.selectChime?.();
      if (hohmannActive) {
        gameEnhancer?.addTrauma?.(0.16);
        announce('Hohmann LEO → GEO eliptik transfer yörüngesi başlatıldı.');
      }
      renderPanel();
    });

    panelEl.querySelector('#tuaAngleRange')?.addEventListener('input', (ev) => {
      state.launchAngle = Number(ev.target.value);
      panelEl.querySelector('#tuaAngleVal').textContent = `${state.launchAngle}°`;
      if (!state.launchActive) {
        state.launchResult = null;
        const r = evaluateLaunchProfile(state.launchAngle, state.launchDv);
        const box = panelEl.querySelector('#tuaLaunchOut');
        if (box) {
          box.className = `tua3d-callout tone-${r.tone}`;
          box.innerHTML = `<strong>${escapeHtml(r.label)}</strong><span>${escapeHtml(r.detail)}</span>`;
        }
      }
    });
    panelEl.querySelector('#tuaDvRange')?.addEventListener('input', (ev) => {
      state.launchDv = Number(ev.target.value);
      panelEl.querySelector('#tuaDvVal').textContent = `${fmtNum(state.launchDv, 1)} km/s`;
      if (!state.launchActive) {
        state.launchResult = null;
        const r = evaluateLaunchProfile(state.launchAngle, state.launchDv);
        const box = panelEl.querySelector('#tuaLaunchOut');
        if (box) {
          box.className = `tua3d-callout tone-${r.tone}`;
          box.innerHTML = `<strong>${escapeHtml(r.label)}</strong><span>${escapeHtml(r.detail)}</span>`;
        }
      }
    });
    panelEl.querySelector('#btnTuaLaunch')?.addEventListener('click', () => {
      state.launchResult = evaluateLaunchProfile(state.launchAngle, state.launchDv);
      state.launchActive = true;
      state.launchCountdown = prefersReducedMotion() ? 0 : 1.8;
      state.launchProgress = 0;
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
      if (launchRocket) {
        launchRocket.position.set(0, launchPadOriginY, 0);
        launchRocket.rotation.set(0, 0, 0);
      }
      if (launchFlame) launchFlame.visible = false;
      telemetryDirty = true;
      renderPanel();
    });

    panelEl.querySelectorAll('[data-comms-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.commsTarget = btn.dataset.commsTarget;
        sfx.tick();
        renderPanel();
      });
    });
    panelEl.querySelectorAll('[data-comms-band]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.commsBand = btn.dataset.commsBand;
        syncCommsBandVisuals();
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
      const t = COMMS_TARGETS.find((x) => x.id === state.commsTarget) || COMMS_TARGETS[1];
      announce(`${t.label} yönüne sinyal gönderildi. Çift yön süre: ${fmtLightTime((t.distKm / C_KM_S) * 2)}.`);
    });
    panelEl.querySelector('#tuaDopplerRange')?.addEventListener('input', (ev) => {
      state.dopplerVelKmS = Number(ev.target.value);
      panelEl.querySelector('#tuaDopplerVal').textContent = `${state.dopplerVelKmS > 0 ? '+' : ''}${state.dopplerVelKmS} bin km/s`;
      const cap = state.dopplerVelKmS === 0
        ? 'Kayma yok (Δλ = 0)'
        : (state.dopplerVelKmS < 0 ? 'Maviye kayma (yaklaşıyor · f artar)' : 'Kırmızıya kayma (uzaklaşıyor · λ artar)');
      panelEl.querySelector('#tuaDopplerCap').textContent = cap;
      const marker = panelEl.querySelector('.tua3d-doppler-marker');
      if (marker) marker.style.left = `${Math.round(50 + (state.dopplerVelKmS / 50) * 44)}%`;
    });

    panelEl.querySelectorAll('[data-power-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.powerTab = btn.dataset.powerTab;
        renderPanel();
      });
    });
    panelEl.querySelector('#tuaSolarAngRange')?.addEventListener('input', (ev) => {
      state.solarAngle = Number(ev.target.value);
      syncSolarVisuals();
      const eff = Math.cos((state.solarAngle * Math.PI) / 180);
      const outW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * eff);
      const netW = outW - 480;
      panelEl.querySelector('#tuaSolarAngVal').textContent = `${state.solarAngle}°`;
      panelEl.querySelector('#tuaPowOut').textContent = `${fmtInt(outW)} W`;
      panelEl.querySelector('#tuaPowEff').textContent = `%${Math.round(eff * 100)}`;
      panelEl.querySelector('#tuaPowNet').textContent = `${netW >= 0 ? '+' : ''}${fmtInt(netW)} W`;
    });
    panelEl.querySelector('#tuaSolarIntRange')?.addEventListener('input', (ev) => {
      state.solarIntensity = Number(ev.target.value);
      syncSolarVisuals();
      const eff = Math.cos((state.solarAngle * Math.PI) / 180);
      const outW = state.eclipse ? 0 : Math.round(1200 * (state.solarIntensity / 100) * eff);
      const netW = outW - 480;
      panelEl.querySelector('#tuaSolarIntVal').textContent = `%${state.solarIntensity}`;
      panelEl.querySelector('#tuaPowOut').textContent = `${fmtInt(outW)} W`;
      panelEl.querySelector('#tuaPowNet').textContent = `${netW >= 0 ? '+' : ''}${fmtInt(netW)} W`;
    });
    panelEl.querySelector('#btnTuaEclipse')?.addEventListener('click', () => {
      state.eclipse = !state.eclipse;
      syncSolarVisuals();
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
        sfx.tick();
        renderPanel();
      });
    });
    panelEl.querySelector('#tuaMassRange')?.addEventListener('input', (ev) => {
      state.massKg = Number(ev.target.value);
      const body = GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0];
      panelEl.querySelector('#tuaMassVal').textContent = `${state.massKg} kg`;
      panelEl.querySelector('#tuaWEarth').textContent = `${fmtInt(state.massKg * G_EARTH)} N`;
      panelEl.querySelector('#tuaWBody').textContent = `${fmtInt(state.massKg * body.g)} N`;
    });
    panelEl.querySelector('#btnTuaDrop')?.addEventListener('click', () => {
      state.dropActive = true;
      state.dropElapsed = 0;
      if (dropBallEarth) dropBallEarth.position.y = DROP_TOP_Y;
      if (dropBallOther) dropBallOther.position.y = DROP_TOP_Y;
      sfx.drop();
      if (state.gravityBody === 'moon') completeQuest('moon-drop');
      const body = GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0];
      announce(`Dünya ve ${body.label} çekim ivmeleriyle 10 metre düşüş başlatıldı.`);
    });

    panelEl.querySelectorAll('[data-mission-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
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
    let interactiveHtml = '';
    if (ex.id === 'orrery' && tuaExhibits) {
      const spd = tuaExhibits.getOrrerySpeed?.() ?? 1.0;
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Canlı Yörünge Kontrolü</span>
          <label class="tua3d-slider-row">
            <span>Yörünge Zaman Hızı · <strong id="tuaOrrerySpdVal">${spd.toFixed(1)}×</strong></span>
            <input type="range" id="tuaOrrerySpdRange" min="0.2" max="4.0" step="0.2" value="${spd.toFixed(1)}" />
          </label>
        </div>
      `;
    } else if (ex.id === 'rover' && tuaExhibits) {
      const driving = Boolean(tuaExhibits.isRoverDriving?.());
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Canlı Krater Sürüş Testi</span>
          <button type="button" class="tua3d-primary-btn" id="btnTuaRoverDrive">${driving ? 'Sürüş Testini Durdur' : 'AYAP-1 Sürüş Testini Başlat'}</button>
        </div>
      `;
    } else if (ex.id === 'telescope' && tuaExhibits) {
      const curTgt = tuaExhibits.getTelescopeTarget?.() || 'orion';
      const targets = tuaExhibits.TELE_TARGETS || {};
      const activeInfo = targets[curTgt];
      interactiveHtml = `
        <div class="tua3d-card-box">
          <span class="tua3d-sec-label">Hedef Gök Cismine Yönlendir</span>
          <div class="tua3d-chips">
            ${Object.entries(targets).map(([k, info]) => `
              <button type="button" class="tua3d-chip ${k === curTgt ? 'active' : ''}" data-tele-target="${k}">${escapeHtml(info.label)}</button>
            `).join('')}
          </div>
          ${activeInfo ? `<p class="tua3d-note" style="margin-top:6px">Uzaklık: <strong>${escapeHtml(activeInfo.dist)}</strong></p>` : ''}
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
    panelEl.querySelector('#btnTuaRoverDrive')?.addEventListener('click', () => {
      const next = !tuaExhibits?.isRoverDriving?.();
      tuaExhibits?.setRoverDrive?.(next);
      gameEnhancer?.foley?.selectChime?.();
      if (next) gameEnhancer?.addTrauma?.(0.12);
      renderExtraExhibitPanel(ex);
    });
    panelEl.querySelectorAll('[data-tele-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tuaExhibits?.setTelescopeTarget?.(btn.dataset.teleTarget);
        gameEnhancer?.foley?.selectChime?.();
        renderExtraExhibitPanel(ex);
      });
    });
    bindSimLinks(panelEl);
  }

  function focusExtraExhibit(exhibitId) {
    const ex = TUA_EXTRA_EXHIBITS[exhibitId];
    if (!ex) return;
    activeStationId = null;
    activeExhibitId = ex.id;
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

    // Stepped dark-aerospace pedestal base & brushed titanium side cheeks
    const footing = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.10, 1.72), carbonMat);
    footing.position.y = 0.05;
    group.add(footing);
    for (const lx of [-1.32, 1.32]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.86, 1.12), titaniumMat);
      side.position.set(lx, 0.48, 0.04);
      group.add(side);
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.84, 0.04), bronzeMat);
      sideTrim.position.set(lx, 0.48, 0.61);
      group.add(sideTrim);
    }
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.72, 0.92), carbonMat);
    apron.position.set(0, 0.48, -0.04);
    group.add(apron);

    // Sculpted dark metallic worktop with inlaid backlit control deck
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.11, 1.40), titaniumMat);
    top.position.set(0, 0.96, 0.08);
    group.add(top);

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

    // Sleek angled metallic display housing + HD 1024x512 telemetry glass
    const scrTex = makeScreenTexture(THREE, screenSpec);
    const scrMat = new THREE.MeshBasicMaterial({ map: scrTex });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.96), scrMat);
    screen.position.set(-0.32, 1.56, -0.34);
    screen.rotation.x = -0.14;
    group.add(screen);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.08, 0.065), carbonMat);
    frame.position.set(-0.32, 1.56, -0.38);
    frame.rotation.x = -0.14;
    group.add(frame);
    const frameCap = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.035, 0.08), bronzeMat);
    frameCap.position.set(-0.32, 2.10, -0.45);
    frameCap.rotation.x = -0.14;
    group.add(frameCap);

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
        new THREE.BoxGeometry(30, 16, 34),
        new THREE.MeshBasicMaterial({ color: 0x162436, side: THREE.BackSide })
      );
      const topSoftbox = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 26),
        new THREE.MeshBasicMaterial({ color: 0xdbeeff })
      );
      topSoftbox.rotation.x = Math.PI / 2;
      topSoftbox.position.y = 7.8;
      const warmFillA = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 6),
        new THREE.MeshBasicMaterial({ color: 0xf7dec0, side: THREE.DoubleSide })
      );
      warmFillA.rotation.y = Math.PI / 2;
      warmFillA.position.set(-14.5, 4.0, 0);
      const coolFillB = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 6),
        new THREE.MeshBasicMaterial({ color: 0x8fd4ff, side: THREE.DoubleSide })
      );
      coolFillB.rotation.y = -Math.PI / 2;
      coolFillB.position.set(14.5, 4.0, 0);
      const floorBounce = new THREE.Mesh(
        new THREE.PlaneGeometry(28, 32),
        new THREE.MeshBasicMaterial({ color: 0x2c3c4e })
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
    scene.background = new THREE.Color(0x0d1b2a);
    scene.fog = new THREE.Fog(0x0d1b2a, 34, 72);
    buildTuaEnvironment();

    const hall = new THREE.Group();
    hall.name = 'TUA Görev Kontrol Salonu';
    scene.add(hall);
    const wallTex = makeAerospaceWallTexture(THREE);
    const ceramic = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xc2d4e8, metalness: 0.36, roughness: 0.48 });
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x233344, metalness: 0.56, roughness: 0.36 });
    const floorTex = makeAerospaceFloorTexture(THREE);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, metalness: 0.26, roughness: 0.36 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd4a06a, metalness: 0.78, roughness: 0.26 });
    const spaceWinTex = makeSpaceWindowTexture(THREE);
    const pane = new THREE.MeshStandardMaterial({
      map: spaceWinTex,
      roughness: 0.20,
      metalness: 0.14,
      emissive: 0x1e4e7c,
      emissiveMap: spaceWinTex,
      emissiveIntensity: 0.82
    });
    const overhead = new THREE.MeshBasicMaterial({ color: 0xdbeeff });
    const routeLight = new THREE.MeshBasicMaterial({ color: 0x5bc0f8 });
    const box = (material, size, position) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      hall.add(mesh);
      return mesh;
    };

    scene.add(new THREE.HemisphereLight(0xd8ecff, 0x3b4a5c, 1.55));
    const key = new THREE.DirectionalLight(0xfff4e2, 2.15);
    key.position.set(5, 9, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9bd3f5, 1.25);
    rim.position.set(-8, 6, -9);
    scene.add(rim);
    const earthSpot = new THREE.PointLight(0x7dd3fc, 2.6, 12);
    earthSpot.position.set(0, 5.6, 2.2);
    scene.add(earthSpot);
    const galleryFillL = new THREE.PointLight(0xfde6c4, 1.4, 16);
    galleryFillL.position.set(-7.5, 4.8, 1.5);
    const galleryFillR = new THREE.PointLight(0xd8f0ff, 1.4, 16);
    galleryFillR.position.set(7.5, 4.8, 1.5);
    scene.add(galleryFillL, galleryFillR);

    box(floorMat, [24.4, 0.34, 30], [0, -0.17, 0]);
    box(hullMat, [4.15, 0.02, 29.4], [0, 0.007, 0]);
    for (const x of [-2.02, 2.02]) {
      box(routeLight, [0.035, 0.022, 29.3], [x, 0.019, 0]);
    }
    for (const side of [-1, 1]) {
      const x = 11.9 * side;
      box(ceramic, [0.52, 2.70, 29.6], [x, 1.35, 0]);
      box(pane, [0.34, 3.00, 29.6], [x, 4.2, 0]);
      box(ceramic, [0.53, 2.7, 29.6], [x, 7.06, 0]);
      box(copper, [0.55, 0.13, 29.6], [x, 2.69, 0]);
      for (const z of [-13.8, -9.2, -4.6, 0, 4.6, 9.2, 13.8]) {
        box(hullMat, [0.57, 3.06, 0.13], [x, 4.2, z]);
      }
      box(ceramic, [6.05, 0.4, 29.6], [side * 8.85, 8.62, 0]);
      box(overhead, [0.095, 0.09, 26.8], [side * 6.03, 8.31, 0]);
      box(hullMat, [0.32, 0.54, 29.6], [side * 5.75, 8.8, 0]);
    }
    const clerestory = box(pane, [11.55, 0.22, 29.7], [0, 9.6, 0]);
    clerestory.name = 'TUA boydan boya tavan ışıklığı';
    for (const z of [-11.55, -7.7, -3.85, 0, 3.85, 7.7, 11.55]) {
      const beam = box(hullMat, [11.65, 0.24, 0.32], [0, 9.36, z]);
      beam.rotation.y = 0.10;
      const lamp = box(overhead, [10.8, 0.06, 0.072], [0, 9.215, z]);
      lamp.rotation.y = 0.10;
    }

    // Recessed flight-data wall and visitor entrance portal.
    box(ceramic, [24, 9.4, 0.52], [0, 4.66, -14.78]);
    box(hullMat, [15.85, 6.12, 0.20], [0, 4.3, -14.44]);
    box(copper, [15.9, 0.118, 0.24], [0, 7.42, -14.34]);
    box(overhead, [15.45, 0.074, 0.10], [0, 7.31, -14.24]);
    for (const side of [-1, 1]) {
      box(ceramic, [9.0, 9.2, 0.44], [side * 7.47, 4.59, 14.78]);
    }
    box(hullMat, [6, 5.1, 0.45], [0, 2.55, 14.79]);
    box(pane, [4.98, 4.29, 0.18], [0, 2.23, 14.50]);
    box(copper, [5.3, 0.35, 0.49], [0, 4.48, 14.38]);
    box(hullMat, [0.096, 4.24, 0.23], [0, 2.20, 14.36]);
    box(ceramic, [6, 4.38, 0.44], [0, 7.06, 14.78]);
    for (const side of [-1, 1]) {
      // Sleek rear visitor benches only at z = -10.9 (south alcoves at z = +8.4 house AYAP-1 Rover & Space Telescope)
      box(hullMat, [2.45, 0.44, 0.77], [side * 9.13, 0.22, -10.9]);
      box(copper, [2.53, 0.10, 0.82], [side * 9.13, 0.48, -10.9]);
    }

    const missionSeal = new THREE.Mesh(new THREE.CircleGeometry(4.0, 72),
      new THREE.MeshBasicMaterial({ map: makeAzimuthRingTexture(THREE) }));
    missionSeal.rotation.x = -Math.PI / 2;
    missionSeal.position.y = 0.026;
    hall.add(missionSeal);

    telemetryCanvas = document.createElement('canvas');
    telemetryCanvas.width = 1024;
    telemetryCanvas.height = 432;
    telemetryCtx = telemetryCanvas.getContext('2d');
    telemetryTex = new THREE.CanvasTexture(telemetryCanvas);
    telemetryTex.colorSpace = THREE.SRGBColorSpace;
    drawLiveTelemetryScreen();
    const wallScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(12.9, 5.44),
      new THREE.MeshBasicMaterial({ map: telemetryTex })
    );
    wallScreen.name = 'TUA canlı telemetri duvarı';
    wallScreen.position.set(0, 4.31, -14.29);
    hall.add(wallScreen);

    // Centerpiece holographic orbit projector plinth
    const tableGroup = new THREE.Group();
    tableGroup.name = 'TUA Dünya ve yörünge masası';
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.37, 2.76, 0.62, 48), hullMat);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(2.41, 2.53, 0.15, 48, 1, true), ceramic);
    shell.position.y = 0.51;
    tableGroup.add(shell);
    plinth.position.y = 0.31;
    tableGroup.add(plinth);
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
      new THREE.SphereGeometry(1.42, 42, 28),
      new THREE.MeshStandardMaterial({
        map: makeEarthTexture(THREE),
        roughness: 0.56,
        metalness: 0.12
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
    earthPivot.add(turksatPivot); // locked directly to Earth's rotation!

    // Moon orbit
    const moonR = altToVisualRadius(378029);
    const moonPlane = new THREE.Group();
    moonPlane.rotation.x = 0.09;
    moonPlane.add(makeOrbitRing(THREE, moonR, 0xa78bfa, 0.34, 0.011));
    moonPivot = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 18),
      new THREE.MeshStandardMaterial({ map: makeMoonTexture(THREE), roughness: 0.88, metalness: 0.05 })
    );
    moonMesh.position.set(moonR, 0, 0);
    moonPivot.add(moonMesh);
    moonPlane.add(moonPivot);
    systemRoot.add(moonPlane);

    // Interactive user-selected altitude ring + beacon marker
    customRing = makeOrbitRing(THREE, geoR, 0x2dd4bf, 0.88, 0.022);
    customPivot = new THREE.Group();
    customSat = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0x5eead4 })
    );
    customSat.position.set(geoR, 0, 0);
    customPivot.add(customSat);
    customRingRadius = geoR;
    systemRoot.add(customRing, customPivot);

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
    const rocketBody = new THREE.Group();
    rocketBody.add(rBody, rBand, rNose);
    launchRocket.add(rocketBody, launchFlame);
    upgradeMissionModel('launch-vehicle', 'launch', rocketBody);
    rocketMount.add(launchRocket);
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
    commsDesk.add(commsDishHead);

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
    tube.position.set(1.52, 1.05, -0.02);
    tubeGlass.position.y = 0.77;
    const tubeCapMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const tubeBot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), tubeCapMat);
    const tubeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), tubeCapMat);
    tubeTop.position.y = 1.53;
    tube.add(tubeGlass, tubeBot, tubeTop);
    powerDesk.add(tube);
    upgradeMissionModel('drop-tube', 'power', tube);

    dropBallEarth = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.25 })
    );
    dropBallEarth.position.set(1.42, DROP_TOP_Y, -0.02);
    dropBallOther = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.25 })
    );
    dropBallOther.position.set(1.62, DROP_TOP_Y, -0.02);
    powerDesk.add(dropBallEarth, dropBallOther);

    // Console D: Türkiye Uzay Misyonları board
    buildConsoleDesk('missions', 0xe11d48, {
      title: 'TÜRKİYE UZAY MİSYONLARI',
      subtitle: 'İMECE · TÜRKSAT 6A · ISS · AY',
      accent: '#e11d48',
      kind: 'missions'
    });

    // Enriched 3D Space Exhibits: Solar System Orrery, EVA Suit, AYAP-1 Rover, Space Telescope, Operator Consoles, ISS Truss
    tuaExhibits = createTuaSpaceExhibits(THREE, { scene, hall });
    consoleAnchors.set('ex:orrery', new THREE.Vector3(-9.3, 3.25, -1.8));
    consoleAnchors.set('ex:eva', new THREE.Vector3(9.3, 3.65, -1.8));
    consoleAnchors.set('ex:rover', new THREE.Vector3(-8.6, 2.55, 8.4));
    consoleAnchors.set('ex:telescope', new THREE.Vector3(8.6, 2.85, 8.4));

    // Shared Game-Craft Enhancer: 6 Collectible 3D Space Holocards, Diegetic Ring, Foley SFX, Trauma Shake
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
      enableFocusRing: false,
      enableSound: false,
      prefersReducedMotion
    });

    syncSolarVisuals();
    syncCommsBandVisuals();
    updateCustomOrbitGeometry();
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
    handleResize();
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
    renderer.toneMappingExposure = 1.08;
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.2, 64);
    camera.position.set(...OVERVIEW_CAM.pos);
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, canvasEl);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 3.6;
      controls.maxDistance = 19;
      controls.maxPolarAngle = Math.PI * 0.47;
      controls.minPolarAngle = 0.18;
      controls.target.set(...OVERVIEW_CAM.target);
      updateRoomCamera();
    }
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();

    buildScene();

    try {
      postComposer = createCityPostComposer(THREE, renderer, scene, camera);
      postComposer.setLightingMode('dusk');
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

  function onPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) ptrMoved = true;
    if (ev.buttons > 0) {
      if (canvasEl) canvasEl.style.cursor = 'grabbing';
      return;
    }
    const nextHit = pickStation(ev);
    const next = nextHit?.kind === 'station' ? nextHit.id : null;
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
      if (questsOpen) toggleQuestsPopover(false);
      else if (activeStationId || activeExhibitId) focusOverview();
      else close(true);
      return;
    }
    const lower = String(ev.key || '').toLowerCase();
    if (lower === 'r' || ev.key === '0') {
      focusOverview();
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
    for (const [id, anchor] of consoleAnchors) {
      const pin = stationPins.get(id);
      if (!pin) continue;
      v.copy(anchor).project(camera);
      const vis = Math.abs(v.z) < 1 && Math.abs(v.x) < 0.91 && Math.abs(v.y) < 0.92;
      pin.hidden = !vis;
      if (!vis) continue;
      const sx = (v.x * 0.5 + 0.5) * vpW;
      const sy = (-v.y * 0.5 + 0.5) * vpH;
      pin.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  function updateRoomCamera() {
    controls?.update();
    const { x, minY, maxY, z } = MISSION_ROOM_LIMITS;
    const position = camera.position;
    position.x = Math.max(-x, Math.min(x, position.x));
    position.y = Math.max(minY, Math.min(maxY, position.y));
    position.z = Math.max(-z, Math.min(z, position.z));
    if (controls) {
      const target = controls.target;
      target.x = Math.max(-x + 0.5, Math.min(x - 0.5, target.x));
      target.y = Math.max(minY, Math.min(maxY - 0.6, target.y));
      target.z = Math.max(-z + 0.4, Math.min(z - 0.4, target.z));
      camera.lookAt(target);
    }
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
    tuaExhibits?.update?.(dt, clock.elapsedTime, { reduced });
    gameEnhancer?.update?.(dt, clock.elapsedTime, { camera, checkCamProximity: true });

    if (!simPaused && !reduced) {
      simTime += dt * simSpeed;
      const earthOmega = 0.22; // Türksat 6A is parented to earthPivot, matching Earth's spin exactly
      if (earthPivot) earthPivot.rotation.y = simTime * earthOmega;
      if (earthClouds) earthClouds.rotation.y = simTime * 0.06;
      if (imecePivot) imecePivot.rotation.y = simTime * 1.48;
      if (moonPivot) moonPivot.rotation.y = simTime * 0.075;
      if (customPivot) {
        const m = computeOrbitMetrics(state.altKm);
        const geoPeriod = computeOrbitMetrics(35786).periodSec;
        const relOmega = Math.max(0.05, Math.min(2.6, earthOmega * Math.pow(geoPeriod / m.periodSec, 0.42)));
        customPivot.rotation.y = simTime * relOmega;
      }
      if (downlinkCone?.material) {
        downlinkCone.material.opacity = 0.11 + Math.sin(simTime * 2.8) * 0.04;
      }
      if (commsDishHead) {
        commsDishHead.rotation.y = Math.sin(simTime * 0.45) * 0.55 - 0.35;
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

    // Console beacon subtle pulse for hovered / active console
    for (const [id, mat] of consoleBeacons) {
      mat.opacity = id === activeStationId ? 1.0 : (id === hoveredStationId ? 0.92 : 0.48);
    }

    // Miniature 3D rocket launch animation
    if (state.launchActive && launchRocket) {
      if (state.launchCountdown > 0) {
        const prevCeil = Math.ceil(state.launchCountdown);
        state.launchCountdown = Math.max(0, state.launchCountdown - dt);
        launchRocket.position.x = (Math.random() - 0.5) * 0.015;
        if (launchFlame) {
          launchFlame.visible = true;
          launchFlame.scale.setScalar(0.55 + Math.random() * 0.25);
        }
        if (Math.ceil(state.launchCountdown) !== prevCeil) {
          if (state.launchCountdown > 0) sfx.countdown();
          else {
            sfx.launch(state.launchResult?.outcome === 'orbit' || state.launchResult?.outcome === 'escape');
            gameEnhancer?.addTrauma?.(0.32);
          }
          if (activeStationId === 'launch') {
            const btn = panelEl?.querySelector('#btnTuaLaunch');
            if (btn) btn.textContent = state.launchCountdown > 0 ? `T-${Math.ceil(state.launchCountdown)}…` : 'Uçuş Sürüyor…';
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
        if (launchFlame) {
          launchFlame.visible = !returns || p < 0.48;
          launchFlame.scale.set(0.95, 0.9 + Math.random() * 0.5, 0.95);
        }
        if (p >= 1) {
          state.launchActive = false;
          telemetryDirty = true;
          if (launchFlame) launchFlame.visible = false;
          if (activeStationId === 'launch') {
            const btn = panelEl?.querySelector('#btnTuaLaunch');
            if (btn) btn.textContent = 'Tekrar Fırlat';
          }
        }
      }
    }

    // RF ping pulse rings radiating from dish
    const band = COMMS_BANDS.find((b) => b.id === state.commsBand) || COMMS_BANDS[1];
    if (state.commsPingActive) {
      state.commsPingT += dt * 1.1;
      rfPulses.forEach((ring, i) => {
        const phase = state.commsPingT - i * 0.22;
        if (phase > 0 && phase < 1.15) {
          const k = phase / 1.15;
          ring.material.color.setHex(band.color);
          ring.material.opacity = (1 - k) * 0.9;
          ring.position.set(0, 0.22 + k * 0.55, 0.34 + k * 1.15);
          ring.scale.setScalar(1 + k * 3.8);
        } else {
          ring.material.opacity = 0;
        }
      });
      if (state.commsPingT > 1.7) { state.commsPingActive = false; telemetryDirty = true; }
    } else {
      rfPulses.forEach((ring) => { ring.material.opacity = 0; });
    }

    // Dual-sphere 3D gravity drop tube (10 m mapped to DROP_TOP_Y -> DROP_BOT_Y)
    if (state.dropActive && dropBallEarth && dropBallOther) {
      state.dropElapsed += dt;
      const t = state.dropElapsed;
      const body = GRAVITY_BODIES.find((b) => b.id === state.gravityBody) || GRAVITY_BODIES[0];
      const span = DROP_TOP_Y - DROP_BOT_Y;
      const fracE = Math.min(1, (0.5 * G_EARTH * t * t) / DROP_HEIGHT_M);
      const fracO = body.g > 0 ? Math.min(1, (0.5 * body.g * t * t) / DROP_HEIGHT_M) : 0;
      dropBallEarth.position.y = DROP_TOP_Y - fracE * span;
      dropBallOther.position.y = body.g > 0
        ? DROP_TOP_Y - fracO * span
        : DROP_TOP_Y - 0.18 + Math.sin(t * 2.5) * 0.05;
      if (fracE >= 1 && (body.g === 0 ? t > 3.2 : fracO >= 1)) {
        state.dropActive = false;
      }
    }

    telemetryTimer += dt;
    if (telemetryDirty || (!simPaused && telemetryTimer >= 0.2)) {
      drawLiveTelemetryScreen();
    }
    if (!contextLost) {
      if (postComposer && postComposer.isEnabled?.()) postComposer.render();
      else renderer.render(scene, camera);
    }
    updatePins();
  }

  function open(initialStationId = 'orbit') {
    ensureMounted();
    if (!overlayEl) return;
    overlayEl.hidden = false;
    openState = true;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    initWebGL();
    handleResize();
    syncSimControls();
    syncAudioUI();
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
