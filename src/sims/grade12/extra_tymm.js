import * as studioArt from '../studio_illustration.js';
/**
 * 12. Sınıf TYMM Fizik — Ek Resmi MEB Kazanım Simülasyonları (16 Modül)
 * FİZ.12.1.2, FİZ.12.1.4, FİZ.12.1.5, FİZ.12.2.2, FİZ.12.2.3, FİZ.12.2.4, FİZ.12.2.6,
 * FİZ.12.3.2, FİZ.12.3.3, FİZ.12.3.6, FİZ.12.3.7, FİZ.12.4.4, FİZ.12.4.5, FİZ.12.4.6,
 * FİZ.12.4.8
 */
import { addContactAO, addDialGauge, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';
import { CONST, rippleWavelength, clamp, lerp, deg2rad, rad2deg, fmt, sci, wavelengthToColor, screenSinTheta, ledCircuit } from '../../core/math.js';
import { PALETTE, measureRichText, drawRichText, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';

const rippleFields = new WeakMap();

function paintInterferenceSurface(lab, state, tl, br, sourceY) {
  if (!lab.canvas?.ownerDocument) return;
  const effLambda = rippleWavelength(state);
  let field = rippleFields.get(lab.canvas);
  if (!field || field.d !== state.d || field.lambda !== effLambda) {
    const image = field?.image ?? lab.canvas.ownerDocument.createElement('canvas');
    image.width = 300;
    image.height = 172;
    const ctx = image.getContext('2d');
    if (!ctx) return;
    const pixels = ctx.createImageData(image.width, image.height);
    const cos = new Float32Array(image.width * image.height);
    const sin = new Float32Array(cos.length);
    const k = 2 * Math.PI / effLambda;
    for (let j = 0; j < image.height; j++) {
      const y = 3.6 - 5.4 * (j + 0.5) / image.height - sourceY;
      for (let i = 0; i < image.width; i++) {
        const x = -4.8 + 9.6 * (i + 0.5) / image.width;
        const a = k * Math.hypot(x + state.d / 2, y);
        const b = k * Math.hypot(x - state.d / 2, y);
        const index = j * image.width + i;
        cos[index] = (Math.cos(a) + Math.cos(b)) / 2;
        sin[index] = (Math.sin(a) + Math.sin(b)) / 2;
      }
    }
    field = { d: state.d, lambda: effLambda, image, ctx, pixels, cos, sin, frame: -1 };
    rippleFields.set(lab.canvas, field);
  }

  const frame = Math.floor(state.phase * 45);
  if (field.frame !== frame) {
    const phase = 2 * Math.PI * frame / 45;
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    const { data } = field.pixels;
    for (let i = 0; i < field.cos.length; i++) {
      const height = field.cos[i] * c + field.sin[i] * s;
      const env = Math.hypot(field.cos[i], field.sin[i]);
      const crest = Math.max(0, height);
      const trough = Math.max(0, -height);
      const calm = 1 - env;
      data[i * 4] = 10 + 135 * crest + 18 * calm;
      data[i * 4 + 1] = 38 + 182 * crest + 20 * calm;
      data[i * 4 + 2] = 68 + 178 * crest + 16 * calm - 24 * trough;
      data[i * 4 + 3] = 255;
    }
    field.ctx.putImageData(field.pixels, 0, 0);
    field.frame = frame;
  }
  lab.ctx.drawImage(field.image, tl.x, tl.y, br.x - tl.x, br.y - tl.y);
}

function doubleSlitProfile(state) {
  const lambdaMm = state.lambda * 1e-6;
  const theta = Math.asin(lambdaMm / state.d);
  const firstBrightMm = state.L * 1000 * Math.tan(theta);
  return {
    theta,
    firstBrightMm,
    extentMm: Math.max(18, firstBrightMm * 1.35),
    intensityAt: (yMm) => Math.cos(Math.PI * state.d * screenSinTheta(yMm, state.L) / lambdaMm) ** 2
  };
}

function drawWorkPanel(lab, left, top, right, bottom, title, rows, opts = {}) {
  const { ctx } = lab;
  const a = lab.toScreen(left, top);
  const b = lab.toScreen(right, bottom);
  const w = b.x - a.x;
  const h = b.y - a.y;
  const pad = clamp(w * 0.075, 5, 13);
  const fontSize = clamp(w * 0.075, 8, 12);
  const headingH = fontSize * 1.75;
  const rowH = (h - headingH - pad * 0.5) / rows.length;
  const lightCard = opts.matchTheme !== false && !lab.isDark;
  const rad = Math.max(2, Math.min(9, h / 8));

  ctx.save();
  // Dual-layer soft elevation shadow
  ctx.fillStyle = lightCard ? 'rgba(15, 23, 42, 0.06)' : 'rgba(2, 6, 23, 0.36)';
  ctx.beginPath(); ctx.roundRect(a.x, a.y + 3, w, h, rad); ctx.fill();
  ctx.fillStyle = lightCard ? 'rgba(15, 23, 42, 0.05)' : 'rgba(2, 6, 23, 0.24)';
  ctx.beginPath(); ctx.roundRect(a.x, a.y + 1.5, w, h, rad); ctx.fill();

  const cardG = ctx.createLinearGradient(0, a.y, 0, b.y);
  if (lightCard) {
    cardG.addColorStop(0, '#ffffff');
    cardG.addColorStop(1, '#f1f5f9');
  } else if (opts.matchTheme) {
    cardG.addColorStop(0, '#162338');
    cardG.addColorStop(1, '#0b1322');
  } else {
    cardG.addColorStop(0, '#163c47');
    cardG.addColorStop(1, '#0c252d');
  }
  ctx.fillStyle = cardG;
  ctx.strokeStyle = lightCard ? 'rgba(15, 23, 42, 0.14)' : (opts.matchTheme ? 'rgba(226, 232, 240, 0.20)' : '#4c6e78');
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(a.x, a.y, w, h, rad);
  ctx.fill();
  ctx.stroke();

  // Top hairline specular edge
  if (w > rad * 2.2) {
    ctx.strokeStyle = lightCard ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(a.x + rad, a.y + 1);
    ctx.lineTo(b.x - rad, a.y + 1);
    ctx.stroke();
  }

  ctx.fillStyle = lightCard ? '#0f1f23' : '#dceeea';
  ctx.textBaseline = 'middle';
  ctx.font = `650 ${fontSize}px system-ui, sans-serif`;
  ctx.fillText(title, a.x + pad, a.y + headingH * 0.52, w - pad * 2);

  rows.forEach(({ label, value, fraction, color }, i) => {
    const y = a.y + headingH + rowH * i;
    const innerW = w - pad * 2;
    const trackH = clamp(rowH * 0.21, 2.5, 7.5);
    const trRad = trackH * 0.5;
    const textY = y + rowH * 0.31;
    const trackY = y + rowH * 0.62;
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.fillStyle = lightCard ? '#4c6268' : '#b9d2d2';
    ctx.textAlign = 'left';
    ctx.fillText(label, a.x + pad, textY, innerW * 0.52);
    ctx.fillStyle = lightCard ? '#0f1f23' : '#f0f8f6';
    ctx.textAlign = 'right';
    ctx.fillText(value, b.x - pad, textY, innerW * 0.43);

    // Rounded recessed bar track
    ctx.fillStyle = lightCard ? 'rgba(15, 23, 42, 0.08)' : 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.roundRect(a.x + pad, trackY, innerW, trackH, trRad);
    ctx.fill();

    const fillW = innerW * clamp(fraction, 0, 1);
    if (fillW > 0.5) {
      const barG = ctx.createLinearGradient(a.x + pad, trackY, a.x + pad + fillW, trackY);
      barG.addColorStop(0, color);
      barG.addColorStop(1, color);
      ctx.fillStyle = barG;
      ctx.beginPath();
      ctx.roundRect(a.x + pad, trackY, Math.max(trackH, Math.min(innerW, fillW)), trackH, trRad);
      ctx.fill();
      if (fillW > 8 && trackH >= 3.5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(a.x + pad + 2, trackY + 0.8, Math.max(0, fillW - 4), 1.1);
      }
    }
  });
  ctx.restore();
}

const PRISM_HALF_BASE = 1.60;
const PRISM_HEIGHT = 2.80;
const PRISM_BASE_Y = -0.95;
const PRISM_CENTER_X = -0.60;
const PRISM_ENTRY_Y = 0.32;
const PRISM_SOURCE_X = -3.25;
const PRISM_SCREEN_X = 4.40;
const PRISM_INCOMING = Math.PI / 4;
const PRISM_FACE_NORMAL = Math.atan2(PRISM_HALF_BASE, PRISM_HEIGHT);

function dispersionIndex(nBase, wavelength) {
  return nBase + 0.014 / (wavelength * 1e-3) ** 2;
}

function spectrumRay(state, wavelength = state.lambda) {
  const n = dispersionIndex(state.nBase, wavelength);
  const entry = [PRISM_CENTER_X - PRISM_HALF_BASE * (1 - (PRISM_ENTRY_Y - PRISM_BASE_Y) / PRISM_HEIGHT), PRISM_ENTRY_Y];
  const source = [PRISM_SOURCE_X, PRISM_ENTRY_Y - Math.tan(PRISM_INCOMING) * (entry[0] - PRISM_SOURCE_X)];
  const entryArg = clamp(Math.sin(PRISM_INCOMING + PRISM_FACE_NORMAL) / n, -1, 1);
  const insideAngle = -PRISM_FACE_NORMAL + Math.asin(entryArg);
  const faceSlope = PRISM_HEIGHT / PRISM_HALF_BASE;
  const insideSlope = Math.tan(insideAngle);
  const exitX = (PRISM_BASE_Y + faceSlope * (PRISM_CENTER_X + PRISM_HALF_BASE) - entry[1] + insideSlope * entry[0])
    / (faceSlope + insideSlope);
  const exit = [exitX, entry[1] + (exitX - entry[0]) * insideSlope];
  const exitArg = clamp(n * Math.sin(PRISM_FACE_NORMAL - insideAngle), -1, 1);
  const exitAngle = PRISM_FACE_NORMAL - Math.asin(exitArg);
  const screen = [PRISM_SCREEN_X, exit[1] + Math.tan(exitAngle) * (PRISM_SCREEN_X - exit[0])];
  return { source, entry, exit, screen, deviation: rad2deg(PRISM_INCOMING - exitAngle) };
}

const ROLLING_BODIES = [
  { id: 'solid_sphere', name: 'Dolu Küre', c: 2 / 5, color: PALETTE.emerald },
  { id: 'solid_cyl', name: 'Dolu Silindir', c: 1 / 2, color: PALETTE.blue },
  { id: 'hollow_sphere', name: 'Boş Küre', c: 2 / 3, color: PALETTE.amber },
  { id: 'ring', name: 'İnce Halka', c: 1.0, color: PALETTE.red }
];

const IMAGING_DEVICES = {
  xray: {
    name: 'Bilgisayarlı Tomografi (BT)',
    waveType: 'EM Dalga (X Işını)',
    freqHz: 3e18,
    lambdaM: 1e-10,
    ionizing: 'Evet (İyonlaştırıcı)',
    use: 'Dönen X ışını kaynağı ve algılayıcılarla kesit görüntüsü',
    color: PALETTE.violet,
    bandIdx: 5
  },
  mri: {
    name: 'MR (Manyetik Rezonans)',
    waveType: 'Radyo Dalgası ve Manyetik Alan',
    freqHz: 6.4e7,
    lambdaM: 4.7,
    ionizing: 'Hayır (İyonlaştırıcı Değil)',
    use: 'Beyin, omurilik ve yumuşak doku görüntüleme',
    color: PALETTE.blue,
    bandIdx: 1
  },
  ultrasound: {
    name: 'Ultrasonografi (USG)',
    waveType: 'Mekanik (Yüksek Frekanslı Ses)',
    freqHz: 5e6,
    lambdaM: 3.1e-4,
    ionizing: 'Hayır (İyonlaştırıcı Değil)',
    use: 'Gebelik takibi, iç organ ve Doppler kan akışı',
    color: PALETTE.cyan,
    bandIdx: 0
  },
  pet: {
    name: 'PET (Pozitron Emisyon)',
    waveType: 'Elektromanyetik (Gama Işını)',
    freqHz: 1.24e20,
    lambdaM: 2.4e-12,
    ionizing: 'Evet (İyonlaştırıcı)',
    use: 'Kanser metabolizması ve tümör taraması',
    color: PALETTE.red,
    bandIdx: 6
  },
  radar: {
    name: 'Radar (Mikrodalga)',
    waveType: 'Elektromanyetik (Mikrodalga)',
    freqHz: 1e10,
    lambdaM: 0.03,
    ionizing: 'Hayır (İyonlaştırıcı Değil)',
    use: 'Hava trafiği, meteoroloji ve hız tespiti',
    color: PALETTE.emerald,
    bandIdx: 2
  },
  thermal: {
    name: 'Termal Kamera',
    waveType: 'Elektromanyetik (Kızılötesi)',
    freqHz: 3e13,
    lambdaM: 1e-5,
    ionizing: 'Hayır (İyonlaştırıcı Değil)',
    use: 'Isı kaçağı analizi, gece görüş ve ateş ölçümü',
    color: PALETTE.orange,
    bandIdx: 3
  },
  sonar: {
    name: 'Aktif Sonar',
    waveType: 'Mekanik (Suda Ses Dalgası)',
    freqHz: 3e4, lambdaM: 0.05, ionizing: 'Hayır',
    use: 'Suda hedefe veya deniz tabanına olan uzaklığı yankı süresiyle bulur.',
    color: PALETTE.cyan, bandIdx: 0,
    diagram: { stations: ['Dönüştürücü', 'Su', 'Deniz tabanı'], out: 'Ses darbesi →', back: '← Yankı' }
  },
  radio: {
    name: 'Radyo Teleskobu',
    waveType: 'Elektromanyetik (Radyo Dalgası)',
    freqHz: 1.42e9, lambdaM: CONST.c / 1.42e9, ionizing: 'Hayır',
    use: 'Örneğin nötr hidrojenin 21 cm yayımını uzaydan alır.',
    color: PALETTE.blue, bandIdx: 1,
    diagram: { stations: ['Hidrojen bulutu', 'Radyo dalgası', 'Çanak anten'], out: 'Gelen sinyal →' }
  },
  securityXray: {
    name: 'Bagaj X Işını Tarayıcısı',
    waveType: 'EM Dalga (X Işını)',
    freqHz: 1.2e19, lambdaM: CONST.c / 1.2e19, ionizing: 'Evet',
    use: 'Çantadan geçen X ışınlarının zayıflamasını ölçer.',
    color: PALETTE.violet, bandIdx: 5,
    diagram: { stations: ['X ışını kaynağı', 'Bagaj', 'Algılayıcı'], out: '→ Işın · Nesnede kısmen soğurulur' }
  },
  metal: {
    name: 'Metal Dedektörü',
    waveType: 'Değişken Manyetik Yakın Alan',
    freqHz: 1e4, lambdaM: null, ionizing: 'Hayır',
    use: 'Bobin, yakındaki iletkenin manyetik alana verdiği tepkiyi algılar.',
    color: PALETTE.amber, bandIdx: null,
    diagram: { stations: ['Bobin', 'Yakın alan', 'İletken'], out: '→ Değişken manyetik alan', back: '← İndüklenen akımın tepkisi' }
  }
};

// Keep the third significant digit for PET and radio astronomy.
function deviceFrequency(hz) {
  return sci(hz, Number(hz.toPrecision(2)) === hz ? 1 : 2);
}

function drawDeviceSignalDiagram(ctx, diagram, color, x, y, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 480, height / 250);
  ctx.fillStyle = '#102a34';
  ctx.beginPath();
  ctx.roundRect(0, 0, 480, 250, 18);
  ctx.fill();
  const stations = [92, 240, 388];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  diagram.stations.forEach((station, i) => {
    const sx = stations[i];
    ctx.fillStyle = '#173d4a';
    ctx.strokeStyle = '#56929f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sx - 66, 96, 132, 56, 9);
    ctx.fill();
    ctx.stroke();
    ctx.font = '650 18px system-ui';
    ctx.fillStyle = '#f2fafc';
    ctx.fillText(station, sx, 124, 123);
  });
  const arrow = (sx, ex, ay, label, dashed) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = '#e6f5f8';
    ctx.font = '600 20px system-ui';
    ctx.fillText(label, 240, ay + (dashed ? 25 : -25), 410);
    ctx.setLineDash(dashed ? [8, 5] : []);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, ay);
    ctx.lineTo(ex, ay);
    ctx.stroke();
    ctx.setLineDash([]);
    const sign = Math.sign(ex - sx);
    ctx.beginPath();
    ctx.moveTo(ex - sign * 12, ay - 6);
    ctx.lineTo(ex, ay);
    ctx.lineTo(ex - sign * 12, ay + 6);
    ctx.stroke();
  };
  arrow(92, 388, 79, diagram.out, false);
  if (diagram.back) arrow(388, 92, 169, diagram.back, true);
  ctx.restore();
}

const DEVICE_KEYS = Object.keys(IMAGING_DEVICES)
  .sort((a, b) => IMAGING_DEVICES[a].freqHz - IMAGING_DEVICES[b].freqHz);

const SUPERCONDUCTORS = {
  ybco: { name: 'YBCO (Seramik)', Tc: 92, lower: 0.025, upper: 100, color: PALETTE.cyan },
  mgb2: { name: 'MgB₂', Tc: 39, lower: 0.03, upper: 16, color: PALETTE.blue },
  nbti: { name: 'NbTi (MR Bobini)', Tc: 9.8, lower: 0.015, upper: 14.5, color: PALETTE.indigo },
  hg: { name: 'Cıva (Hg)', Tc: 4.2, lower: 0.041, upper: 0.041, color: PALETTE.violet }
};

function magneticPhase(material, temperature, field) {
  const factor = Math.max(0, 1 - (temperature / material.Tc) ** 2);
  const lower = material.lower * factor;
  const upper = material.upper * factor;
  const superconducting = factor > 0 && field < upper;
  return { superconducting, lower, upper, mixed: superconducting && field >= lower,
    resistance: superconducting ? 0 : 0.25 + 0.008 * temperature };
}

const SM_PARTICLES = {
  proton: {
    name: 'Proton (p⁺)',
    category: 'Baryon (Hadron)',
    quarks: [
      { sym: 'u', q: 2 / 3, colorCharge: '#ef4444' },
      { sym: 'u', q: 2 / 3, colorCharge: '#10b981' },
      { sym: 'd', q: -1 / 3, colorCharge: '#3b82f6' }
    ],
    chargeStr: '+1 e',
    massMeV: 938.272,
    spin: '1/2',
    force: 'Güçlü Nükleer (Gluon)'
  },
  neutron: {
    name: 'Nötron (n⁰)',
    category: 'Baryon (Hadron)',
    quarks: [
      { sym: 'u', q: 2 / 3, colorCharge: '#ef4444' },
      { sym: 'd', q: -1 / 3, colorCharge: '#10b981' },
      { sym: 'd', q: -1 / 3, colorCharge: '#3b82f6' }
    ],
    chargeStr: '0 e',
    massMeV: 939.565,
    spin: '1/2',
    force: 'Güçlü Nükleer (Gluon)'
  },
  pion: {
    name: 'Pozitif Piyon (π⁺)',
    category: 'Mezon (Hadron)',
    quarks: [
      { sym: 'u', q: 2 / 3, colorCharge: '#ef4444' },
      { sym: 'd̄', q: 1 / 3, colorCharge: '#06b6d4' }
    ],
    chargeStr: '+1 e',
    massMeV: 139.57,
    spin: '0',
    force: 'Güçlü Nükleer (Gluon)'
  },
  electron: {
    name: 'Elektron (e⁻)',
    category: 'Lepton (Temel)',
    quarks: [],
    chargeStr: '−1 e',
    massMeV: 0.511,
    spin: '1/2',
    force: 'Elektromanyetik ve Zayıf'
  },
  bosons: {
    name: 'Ayar Bozonları ve Higgs',
    category: 'Ayar bozonları ve skaler Higgs',
    quarks: [],
    chargeStr: '0 / ±1 e',
    massMeV: null,
    spin: '1 (H⁰: 0)',
    force: 'γ, g, W±, Z⁰, H⁰'
  }
};

function diskContactTime(p1, p2, radius) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const vx = p2.vx - p1.vx, vy = p2.vy - p1.vy;
  const approach = -(dx * vx + dy * vy);
  const gap = dx * dx + dy * dy - radius * radius;
  const discriminant = approach * approach - (vx * vx + vy * vy) * gap;
  if (approach <= 0 || discriminant <= 0) return Infinity;
  return Math.max(0, gap / (approach + Math.sqrt(discriminant)));
}

// End the observation at the first rim contact. Applying different clamps to
// the two projections would keep a moving disc pinned to a wall.
function advanceFreeDisks(state, dt) {
  const timeToEdge = (x, v, span) => v ? (Math.sign(v)*span - x)/v : Infinity;
  const disks = [state.p1, state.p2, state.p3];
  let limit = Infinity;
  disks.forEach((p, i) => {
    if (!p) return;
    const radius = state['r'+(i+1)];
    limit = Math.min(limit, timeToEdge(p.x,p.vx,4.6-radius), timeToEdge(p.y,p.vy,2.8-radius));
  });
  const elapsed = Math.max(0, Math.min(dt, limit));
  for (const p of disks) if (p) {
    p.x += p.vx * elapsed;
    p.y += p.vy * elapsed;
  }
  if (limit <= dt) {
    state.tRun -= dt - elapsed;
    state.finished = true;
  }
}

function advanceJoinedDisks(state, dt) {
  const joint = state.joint;
  const outside = time => {
    const angle = joint.angle + joint.omega * time;
    const x = joint.x + joint.vx * time, y = joint.y + joint.vy * time;
    return [1,2].some(i => {
      const offset = joint['offset'+i], radius = state['r'+i];
      return Math.abs(x + Math.cos(angle)*offset) + radius > 4.6 ||
        Math.abs(y + Math.sin(angle)*offset) + radius > 2.8;
    });
  };
  // Locate the first boundary crossing without breaking the rigid pair.
  const steps = Math.max(1,Math.ceil(Math.abs(joint.omega * dt)/0.05));
  for (let i=1; i<=steps; i++) {
    let high=dt*i/steps;
    if (!outside(high)) continue;
    let low=dt*(i-1)/steps;
    for (let j=0; j<32; j++) {
      const mid=(low+high)/2;
      if (outside(mid)) high=mid;
      else low=mid;
    }
    state.tRun -= dt-low;
    dt=low;
    state.finished=true;
    break;
  }
  joint.x += joint.vx * dt;
  joint.y += joint.vy * dt;
  joint.angle += joint.omega * dt;
  const c = Math.cos(joint.angle), s = Math.sin(joint.angle);
  for (const [disk, offset] of [[state.p1, joint.offset1], [state.p2, joint.offset2]]) {
    disk.x = joint.x + offset * c;
    disk.y = joint.y + offset * s;
    disk.vx = joint.vx - joint.omega * offset * s;
    disk.vy = joint.vy + joint.omega * offset * c;
  }
}

export const GRADE12_EXTRA_TYMM = [
  // =========================================================================
  // 1. FİZ.12.1.2 — Statik Denge, Kütle Merkezi ve Ağırlık Merkezi
  // =========================================================================
  {
    code: 'FİZ.12.1.2',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Denge, Kütle ve Ağırlık Merkezi',
    skill: 'FBAB9 • Modelleme',
    outcome: 'İki destekli kiriş üzerinde statik denge şartlarını uygular; destek tepkileri ile bileşik sistemin kütle merkezini analiz eder.',
    context: 'Köprü ayakları, inşaat iskeleleri ve vinç platformlarında hareketli yüklerin konumu değiştikçe her iki desteğe düşen tepki kuvveti yeniden dağılır.',
    steps: [
      'Tahmin Et: İki destek üzerindeki kirişte yükler bir tarafa kaydırıldığında iki destek ağırlığı hâlâ eşit mi paylaşır?',
      'Gözle: Kütleleri (m₁, m₂), konumlarını (x₁, x₂) ve kiriş kütlesini değiştirerek kütle merkezini ve destek tepki kuvvetlerini kaydet.',
      'Açıkla: Toplam kuvvet ve toplam tork sıfır koşullarının destek tepkilerini ve kütle merkezi konumunu nasıl belirlediğini açıkla.'
    ],
    misconception: 'Yükler hangi tarafta olursa olsun iki desteğin ağırlığı her zaman eşit paylaştığı düşünülür; oysa tork dengesi gereği kütle merkezine yakın destek daha büyük tepki uygular.',
    boundary: 'Kiriş homojen ve rijit kabul edilmiştir (L = 6,0 m); hesaplama kolaylığı için yer çekimi ivmesi g = 10 m/s² üniform alınmıştır (gerçek Dünya ortalaması ≈ 9,81 m/s²), bu nedenle kütle merkezi ile ağırlık merkezi çakışıktır.',
    legend: [
      { color: PALETTE.emerald, label: 'Destek Tepkileri' },
      { color: PALETTE.orange, label: 'Ağırlık Vektörleri' },
      { color: PALETTE.violet, label: 'Kütle Merkezi' }
    ],
    controls: [
      { id: 'm1', label: 'Kütle 1', min: 1, max: 20, step: 0.5, default: 6, unit: 'kg' },
      { id: 'x1', label: 'Konum 1', min: 0.5, max: 5.5, step: 0.1, default: 1.5, unit: 'm' },
      { id: 'm2', label: 'Kütle 2', min: 1, max: 20, step: 0.5, default: 10, unit: 'kg' },
      { id: 'x2', label: 'Konum 2', min: 0.5, max: 5.5, step: 0.1, default: 4.5, unit: 'm' },
      { id: 'mBeam', label: 'Kiriş Kütlesi', min: 2, max: 20, step: 1, default: 8, unit: 'kg' }
    ],
    presets: [
      { label: 'Simetrik Denge', values: { m1: 8, x1: 1.5, m2: 8, x2: 4.5, mBeam: 8 } },
      { label: 'Sağ Desteğe Yük', values: { m1: 6, x1: 4.2, m2: 14, x2: 5.2, mBeam: 6 } },
      { label: 'Sol Desteğe Yük', values: { m1: 16, x1: 0.8, m2: 4, x2: 2.0, mBeam: 6 } }
    ],
    probe: {
      question: 'Simetrik Denge önayarında kiriş ve yüklerin toplam kütlesi 24 kg. g = 10 m/s² iken her bir desteğin tepki kuvveti ne olur?',
      options: ['120 N', '60 N', '180 N', '240 N'],
      correct: 0,
      explanation: 'Kütle merkezi iki desteğin tam ortasındadır. Toplam ağırlık 24 × 10 = 240 N, her desteğin tepkisi bunun yarısı olan 120 N olur.'
    },
    init(state) {
      state.beamLen = 6.0;
      state.t = 0;
      state.x1Dyn = state.x1 ?? 1.5;
      state.x2Dyn = state.x2 ?? 4.5;
      state.x1Vel = 0;
      state.x2Vel = 0;
    },
    onControlChange(state) {
      state.x1Dyn = clamp(state.x1 ?? 1.5, 0.2, 5.8);
      state.x2Dyn = clamp(state.x2 ?? 4.5, 0.2, 5.8);
      state.x1Vel = 0;
      state.x2Vel = 0;
    },
    update(state, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const t1 = clamp(state.x1 ?? 1.5, 0.2, 5.8);
      const t2 = clamp(state.x2 ?? 4.5, 0.2, 5.8);
      if (!Number.isFinite(state.x1Dyn)) { state.x1Dyn = t1; state.x1Vel = 0; }
      if (!Number.isFinite(state.x2Dyn)) { state.x2Dyn = t2; state.x2Vel = 0; }
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const a1 = 28 * (t1 - state.x1Dyn) - 7.5 * state.x1Vel;
        state.x1Vel += a1 * h;
        state.x1Dyn = clamp(state.x1Dyn + state.x1Vel * h, 0.1, 5.9);
        const a2 = 28 * (t2 - state.x2Dyn) - 7.5 * state.x2Vel;
        state.x2Vel += a2 * h;
        state.x2Dyn = clamp(state.x2Dyn + state.x2Vel * h, 0.1, 5.9);
      }
    },
    render2D(lab, state) {
      lab.setView(3.0, 0.3, 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const L = 6.0;
      const beamY = 0.0;

      lab.drawLabBench(-1.6, -1.5, 7.5, { thickness: 0.34, ticks: false });

      const liveX1 = Number.isFinite(state.x1Dyn) ? state.x1Dyn : state.x1;
      const liveX2 = Number.isFinite(state.x2Dyn) ? state.x2Dyn : state.x2;
      const M = state.mBeam + state.m1 + state.m2;
      const xCM = (state.mBeam * (L / 2) + state.m1 * liveX1 + state.m2 * liveX2) / M;
      const N2 = (M * CONST.g * xCM) / L;
      const N1 = M * CONST.g - N2;
      const gTotal = Math.max(1e-4, M * CONST.g);
      const share1 = clamp(N1 / gTotal, 0, 1);
      const share2 = clamp(N2 / gTotal, 0, 1);
      const cmSc = lab.toScreen(xCM, beamY);
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cmSc.x, cmSc.y, 8 + 2.5 * Math.sin((state.t || 0) * 3.4), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Two machined load-cell pedestals (x=0 hinged pin bearing, x=L dual roller bearing)
      [0, L].forEach((sx, idx) => {
        const isRoller = idx === 1;
        const loadN = idx === 0 ? N1 : N2;
        const loadShare = idx === 0 ? share1 : share2;
        const top = lab.toScreen(sx, beamY - 0.14);
        const apexY = isRoller ? top.y + 11 : top.y + 2;
        const bl = lab.toScreen(sx - 0.48, -1.6);
        const br = lab.toScreen(sx + 0.48, -1.6);
        const bodyBaseY = bl.y - 25;

        ctx.save();
        // Ground contact shadow beneath pedestal flange
        const fw = br.x - bl.x + 18;
        const cSh = ctx.createRadialGradient(top.x, bl.y + 2, 4, top.x, bl.y + 2, fw * 0.62);
        cSh.addColorStop(0, 'rgba(2, 6, 23, 0.42)');
        cSh.addColorStop(1, 'rgba(2, 6, 23, 0)');
        ctx.fillStyle = cSh;
        ctx.beginPath();
        ctx.ellipse(top.x, bl.y + 2, fw * 0.62, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brushed steel triangular support body with subtle shadow depth
        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.34)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 4;
        const pGrad = ctx.createLinearGradient(bl.x, apexY, br.x, bodyBaseY);
        pGrad.addColorStop(0, '#334155');
        pGrad.addColorStop(0.38, '#94a3b8');
        pGrad.addColorStop(0.68, '#475569');
        pGrad.addColorStop(1, '#1e293b');
        ctx.beginPath();
        ctx.moveTo(top.x - (isRoller ? 16 : 9), apexY);
        ctx.lineTo(top.x + (isRoller ? 16 : 9), apexY);
        ctx.lineTo(br.x, bodyBaseY);
        ctx.lineTo(bl.x, bodyBaseY);
        ctx.closePath();
        ctx.fillStyle = pGrad;
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(top.x - (isRoller ? 16 : 9), apexY);
        ctx.lineTo(top.x + (isRoller ? 16 : 9), apexY);
        ctx.lineTo(br.x, bodyBaseY);
        ctx.lineTo(bl.x, bodyBaseY);
        ctx.closePath();
        ctx.stroke();

        // Specular left chamfer bevel highlight
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bl.x + 2.5, bodyBaseY - 1.5);
        ctx.lineTo(top.x - (isRoller ? 14 : 7.5), apexY + 2);
        ctx.stroke();

        // Recessed dark-steel internal truss gusset pocket + cross webbing
        const pocketTopY = lerp(apexY, bodyBaseY, 0.24);
        const pocketBotY = bodyBaseY - 6;
        const halfTop = (br.x - bl.x) * 0.14;
        const halfBot = (br.x - bl.x) * 0.32;
        if (pocketBotY - pocketTopY > 12) {
          const recGrad = ctx.createLinearGradient(0, pocketTopY, 0, pocketBotY);
          recGrad.addColorStop(0, '#0f172a');
          recGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = recGrad;
          ctx.beginPath();
          ctx.moveTo(top.x - halfTop, pocketTopY);
          ctx.lineTo(top.x + halfTop, pocketTopY);
          ctx.lineTo(top.x + halfBot, pocketBotY);
          ctx.lineTo(top.x - halfBot, pocketBotY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(100, 116, 139, 0.62)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(top.x - halfTop, pocketTopY);
          ctx.lineTo(top.x + halfBot, pocketBotY);
          ctx.moveTo(top.x + halfTop, pocketTopY);
          ctx.lineTo(top.x - halfBot, pocketBotY);
          ctx.moveTo(top.x, pocketTopY);
          ctx.lineTo(top.x, pocketBotY);
          ctx.stroke();
        }

        // Bearing apex: hinged pin clevis (Destek 1) vs dual steel roller cylinders on plate (Destek 2)
        if (!isRoller) {
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(top.x, top.y + 1, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const pinGrad = ctx.createRadialGradient(top.x - 2, top.y - 1, 0.8, top.x, top.y + 1, 5.8);
          pinGrad.addColorStop(0, '#fde68a');
          pinGrad.addColorStop(0.55, '#f59e0b');
          pinGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = pinGrad;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(top.x, top.y + 1, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Upper & lower hardened bearing plates + twin steel roller cylinders
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1;
          ctx.fillRect(top.x - 17, top.y - 1, 34, 3);
          ctx.strokeRect(top.x - 17, top.y - 1, 34, 3);
          ctx.fillRect(top.x - 17, apexY - 2, 34, 3);
          ctx.strokeRect(top.x - 17, apexY - 2, 34, 3);
          [-8, 8].forEach((rx) => {
            const rGrad = ctx.createRadialGradient(top.x + rx - 1.3, top.y + 4.2, 0.6, top.x + rx, top.y + 5.5, 4.4);
            rGrad.addColorStop(0, '#f8fafc');
            rGrad.addColorStop(0.55, '#94a3b8');
            rGrad.addColorStop(1, '#334155');
            ctx.fillStyle = rGrad;
            ctx.beginPath();
            ctx.arc(top.x + rx, top.y + 5.5, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }

        // Digital strain-gauge load-cell bezel with live horizontal reaction-share gauge bar
        const bezelX = top.x - fw * 0.5;
        const bezelY = bodyBaseY;
        const bezelH = 26;
        const bezGrad = ctx.createLinearGradient(0, bezelY, 0, bezelY + bezelH);
        bezGrad.addColorStop(0, '#0f172a');
        bezGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = bezGrad;
        ctx.strokeStyle = lab._withAlpha(PALETTE.emerald, 0.85);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(bezelX, bezelY, fw, bezelH, [4, 4, 1, 1]);
        ctx.fill();
        ctx.stroke();

        // Brass anchor bolts seated on base ears
        [bezelX + 5.5, bezelX + fw - 5.5].forEach((bxBolt) => {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(bxBolt, bezelY + 5, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        ctx.fillStyle = '#34d399';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmt(loadN, 0)} N`, top.x, bezelY + 10.5, fw - 16);

        // Live reaction-share micro-bar
        const barX = bezelX + 7;
        const barY = bezelY + 18.5;
        const barW = Math.max(10, fw - 14);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, 4, 2);
        ctx.fill();
        ctx.save();
        ctx.shadowColor = lab._withAlpha(PALETTE.emerald, 0.55);
        ctx.shadowBlur = 4;
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.roundRect(barX, barY, Math.max(2, barW * loadShare), 4, 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
        lab.queueLabel(idx === 0 ? 'Destek 1 · Pim (0 m)' : 'Destek 2 · Makaralı (6 m)', sx, -1.94, { color: c.textMuted });
      });

      // Dashed plumb line from xCM to grounded fulcrum caret + lever-arm brackets
      const cmTop = lab.toScreen(xCM, beamY - 0.14);
      const cmFloor = lab.toScreen(xCM, -1.6);
      ctx.save();
      ctx.strokeStyle = lab._withAlpha(PALETTE.violet, 0.65);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cmTop.x, cmTop.y);
      ctx.lineTo(cmFloor.x, cmFloor.y - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      // Grounded fulcrum caret
      ctx.fillStyle = PALETTE.violet;
      ctx.beginPath();
      ctx.moveTo(cmFloor.x, cmFloor.y - 9);
      ctx.lineTo(cmFloor.x - 6, cmFloor.y);
      ctx.lineTo(cmFloor.x + 6, cmFloor.y);
      ctx.closePath();
      ctx.fill();

      // Subtle lever-arm span brackets (x_KM and L - x_KM)
      const armY = lab.toScreen(0, -0.68).y;
      const drawArm = (xA, xB, text) => {
        const pA = lab.toScreen(xA, 0).x;
        const pB = lab.toScreen(xB, 0).x;
        const span = pB - pA;
        if (span < 18) return;
        ctx.strokeStyle = lab.isDark ? 'rgba(196, 181, 253, 0.42)' : 'rgba(109, 40, 217, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pA + 3, armY);
        ctx.lineTo(pB - 3, armY);
        ctx.moveTo(pA + 3, armY - 4);
        ctx.lineTo(pA + 3, armY + 4);
        ctx.moveTo(pB - 3, armY - 4);
        ctx.lineTo(pB - 3, armY + 4);
        ctx.stroke();
        if (span >= 58) {
          const mid = (pA + pB) * 0.5;
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(248, 250, 252, 0.88)';
          ctx.beginPath();
          ctx.roundRect(mid - 26, armY - 8, 52, 16, 4);
          ctx.fill();
          ctx.fillStyle = lab.isDark ? '#ddd6fe' : '#5b21b6';
          ctx.font = '600 8.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, mid, armY, 48);
        }
      };
      drawArm(0, xCM, `${fmt(xCM, 2)} m`);
      drawArm(xCM, L, `${fmt(L - xCM, 2)} m`);

      // Compact equilibrium summary pill seated neatly between pedestals
      const eqTL = lab.toScreen(1.08, -1.16);
      const eqBR = lab.toScreen(4.92, -1.52);
      const eqW = eqBR.x - eqTL.x;
      const eqH = Math.max(18, eqBR.y - eqTL.y);
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = lab._withAlpha(PALETTE.emerald, 0.55);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(eqTL.x, eqBR.y - eqH, eqW, eqH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.roundRect(eqTL.x, eqBR.y - eqH, 3.5, eqH, [6, 0, 0, 6]);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `ΣF = 0 · Στ = 0 · %${fmt(share1 * 100, 0)} / %${fmt(share2 * 100, 0)}`,
        eqTL.x + eqW * 0.5 + 1.5,
        eqBR.y - eqH * 0.5,
        eqW - 14
      );
      ctx.restore();

      // Anodized I-beam structural bridge girder with recessed web, rivets & metric stamps
      const pL = lab.toScreen(-0.26, beamY + 0.14);
      const pR = lab.toScreen(L + 0.26, beamY - 0.14);
      const bw = pR.x - pL.x;
      const bh = pR.y - pL.y;
      ctx.save();
      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.34)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 5;
      const grad = ctx.createLinearGradient(0, pL.y, 0, pR.y);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.18, '#cbd5e1');
      grad.addColorStop(0.26, '#64748b');
      grad.addColorStop(0.52, '#334155');
      grad.addColorStop(0.76, '#64748b');
      grad.addColorStop(0.86, '#cbd5e1');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(pL.x, pL.y, bw, bh, 3);
      ctx.fill();
      ctx.restore();

      // Recessed inner web channel
      const webInset = Math.max(3.5, bh * 0.22);
      if (bh - webInset * 2 > 4) {
        const webGrad = ctx.createLinearGradient(0, pL.y + webInset, 0, pR.y - webInset);
        webGrad.addColorStop(0, '#1e293b');
        webGrad.addColorStop(0.5, '#334155');
        webGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = webGrad;
        ctx.fillRect(pL.x + 5, pL.y + webInset, bw - 10, bh - webInset * 2);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(pL.x + 5, pR.y - webInset);
        ctx.lineTo(pR.x - 5, pR.y - webInset);
        ctx.stroke();
      }

      // Bright top & subtle bottom flange bevel edge lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pL.x + 2, pL.y + 1.1);
      ctx.lineTo(pR.x - 2, pL.y + 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pL.x, pL.y, bw, bh, 3);
      ctx.stroke();

      // Bolt rivets along recessed web + graduated metric ticks & meter stamps
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      for (let xm = 0; xm <= L + 1e-6; xm += 0.5) {
        const pt = lab.toScreen(xm, beamY + 0.14);
        const isInt = Math.abs(xm - Math.round(xm)) < 0.01;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = isInt ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y + 0.8);
        ctx.lineTo(pt.x, pt.y + (isInt ? Math.min(7, bh * 0.29) : Math.min(4, bh * 0.18)));
        ctx.stroke();
        if (isInt && bh >= 16) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
          ctx.fillText(`${Math.round(xm)}`, pt.x, pL.y + bh * 0.54);
        } else if (!isInt && bh >= 18) {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(pt.x, pL.y + bh * 0.52, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft contact shadows seated beneath m1 and m2 on top flange
      [state.x1, state.x2].forEach((bx) => {
        const bp = lab.toScreen(bx, beamY + 0.14);
        const rx = 0.34 * lab.scale;
        const bSh = ctx.createRadialGradient(bp.x, bp.y, 2, bp.x, bp.y, rx);
        bSh.addColorStop(0, 'rgba(2, 6, 23, 0.45)');
        bSh.addColorStop(1, 'rgba(2, 6, 23, 0)');
        ctx.fillStyle = bSh;
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y, rx, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Blocks m1 & m2 seated flush on top surface of I-beam (beamY + 0.14)
      const h1 = 0.42 + state.m1 * 0.018;
      const h2 = 0.42 + state.m2 * 0.018;
      lab.drawBlock(state.x1, beamY + 0.14 + h1 / 2, 0.56, h1, { color: PALETTE.blue, label: `m_1` });
      // Keep the lever arms unchanged when the two loads share a support point.
      const stacked = Math.abs(state.x2 - state.x1) < 0.56;
      const y2 = beamY + 0.14 + h2 / 2 + (stacked ? h1 : 0);
      lab.drawBlock(state.x2, y2, 0.56, h2, { color: PALETTE.indigo, label: `m_2` });

      // Draggable handles
      lab.registerHandle('m1_pos', state.x1, beamY + 0.14 + h1 / 2, (wx) => {
        state.x1 = Math.round(clamp(wx, 0.5, 5.5) * 10) / 10;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.blue, radius: 14 });
      lab.registerHandle('m2_pos', state.x2, y2, (wx) => {
        state.x2 = Math.round(clamp(wx, 0.5, 5.5) * 10) / 10;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.indigo, radius: 14 });

      // Force vectors
      const fScale = 0.0065;
      lab.drawVector(0, beamY - 0.12, 0, clamp(N1 * fScale, 0.35, 1.9), { color: PALETTE.emerald, label: 'N₁' });
      lab.drawVector(L, beamY - 0.12, 0, clamp(N2 * fScale, 0.35, 1.9), { color: PALETTE.emerald, label: 'N₂' });
      const weights = new Map();
      for (const [x, mass, label] of [[state.x1, state.m1, 'G₁'], [state.x2, state.m2, 'G₂'], [L / 2, state.mBeam, 'Gₖ']]) {
        const load = weights.get(x) || { mass: 0, labels: [] };
        load.mass += mass;
        load.labels.push(label);
        weights.set(x, load);
      }
      for (const [x, load] of weights) {
        lab.drawVector(x, beamY - 0.12, 0, -clamp(load.mass * CONST.g * fScale, 0.3, 1.5), {
          color: load.labels[0] === 'Gₖ' ? PALETTE.amber : PALETTE.orange, label: load.labels.join(' + ')
        });
      }

      // Center of mass crosshair marker with glowing violet radial halo
      const cmPt = lab.toScreen(xCM, beamY);
      ctx.save();
      const haloGrad = ctx.createRadialGradient(cmPt.x, cmPt.y, 2, cmPt.x, cmPt.y, 20);
      haloGrad.addColorStop(0, lab._withAlpha(PALETTE.violet, 0.52));
      haloGrad.addColorStop(0.55, lab._withAlpha(PALETTE.violet, 0.18));
      haloGrad.addColorStop(1, lab._withAlpha(PALETTE.violet, 0));
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cmPt.x, cmPt.y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = lab._withAlpha(PALETTE.violet, 0.78);
      ctx.shadowBlur = 8;
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#ffffff';
      ctx.strokeStyle = PALETTE.violet;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cmPt.x, cmPt.y, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.violet;
      ctx.beginPath();
      ctx.moveTo(cmPt.x, cmPt.y);
      ctx.arc(cmPt.x, cmPt.y, 8.5, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cmPt.x, cmPt.y);
      ctx.arc(cmPt.x, cmPt.y, 8.5, Math.PI, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      lab.queueLabel(`Kütle Merkezi (${fmt(xCM, 2)} m)`, xCM, stacked ? 1.98 : 1.75, { color: PALETTE.violet });
      lab.queueLabel('Statik Denge', 3.0, 2.3, { color: PALETTE.emerald });
    },
    measure(state) {
      const L = 6.0;
      const M = state.mBeam + state.m1 + state.m2;
      const xCM = (state.mBeam * (L / 2) + state.m1 * state.x1 + state.m2 * state.x2) / M;
      const Gtot = M * CONST.g;
      const N2 = (Gtot * xCM) / L;
      const N1 = Gtot - N2;
      return {
        metrics: [
          { label: 'Kütle Merkezi x_KM', value: fmt(xCM, 2), unit: 'm' },
          { label: 'Sol Destek N₁', value: fmt(N1, 1), unit: 'N' },
          { label: 'Sağ Destek N₂', value: fmt(N2, 1), unit: 'N' },
          { label: 'Toplam Ağırlık ΣG', value: fmt(Gtot, 1), unit: 'N' }
        ],
        headers: ['x₁ (m)', 'x₂ (m)', 'x_KM (m)', 'N₁ (N)', 'N₂ (N)'],
        row: [fmt(state.x1, 1), fmt(state.x2, 1), fmt(xCM, 2), fmt(N1, 1), fmt(N2, 1)],
        plot: {
          title: 'Sağ Destek Tepkisi',
          xLabel: 'x₁ (m)',
          yLabel: 'N₂ (N)',
          xMin: 0.5,
          xMax: 5.5,
          yMin: 0,
          yMax: Math.ceil((Gtot * 1.05) / 50) * 50,
          color: PALETTE.emerald,
          curveFn: (xv) => ((state.mBeam * (L / 2) + state.m1 * xv + state.m2 * state.x2) * CONST.g) / L,
          point: { x: state.x1, y: N2 }
        }
      };
    }
  },

  // =========================================================================
  // 2. FİZ.12.1.4 — 2B Hava Masası Çarpışma ve İç Patlama
  // =========================================================================
  {
    code: 'FİZ.12.1.4',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Momentumun Korunumu',
    skill: 'FBAB8 • Veri Analizi',
    outcome: 'İki boyutta esnek/esnek olmayan çarpışmalarda ve durgun cismin iç patlamasında çizgisel momentumun bileşenler bazında korunduğunu doğrular.',
    context: 'Bilardo topları, atom altı parçacık saçılmaları ve roket kademelerinin ayrılması iki boyutta vektörel momentum korunumuna tabidir.',
    steps: [
      'Tahmin Et: İki boyutta çarpışan veya patlayan cisimler farklı yönlere saçıldığında toplam momentum vektörünün yönü değişir mi?',
      'Gözle: Deney modunu, kütleleri, ilk hızı ve sapma mesafesini (b) değiştirerek x ve y eksenlerindeki momentum toplamlarını izle.',
      'Açıkla: İki boyutta momentum korunumunun x ve y bileşenleri için ayrı ayrı geçerli olduğunu vektör toplamıyla açıkla.'
    ],
    misconception: 'Çarpışmadan sonra cisimler farklı yönlere saçıldığında momentumun yön değiştirdiği sanılır; oysa y-eksenindeki momentumlar birbirini sıfırlar ve vektörel toplam momentum sabit kalır.',
    boundary: 'Sürtünmesiz yatay hava masası kabul edilmiştir; dış net kuvvet sıfırdır. Diskler homojendir. Esnek çarpışmada itme temas normali doğrultusundadır. Kenetlenen diskler kütle merkezi çevresinde birlikte dönebilir.',
    legend: [
      { color: PALETTE.blue, label: '1. Cisim' },
      { color: PALETTE.red, label: '2. Cisim' },
      { color: PALETTE.emerald, label: '3. Parça' }
    ],
    controls: [
      {
        id: 'mode',
        type: 'select',
        label: 'Çarpışma Türü',
        default: 'elastic',
        options: [
          { value: 'central_elastic', label: 'Merkezi Esnek (b = 0)' },
          { value: 'central_inelastic', label: 'Merkezi Esnek Olmayan (b = 0)' },
          { value: 'elastic', label: 'Merkezi Olmayan Esnek (b ≠ 0)' },
          { value: 'inelastic', label: 'Merkezi Olmayan Esnek Olmayan (b ≠ 0)' },
          { value: 'explosion', label: 'Üç Parçaya Patlama' }
        ]
      },
      { id: 'm1', label: 'Kütle 1', min: 1, max: 6, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 'm2', label: 'Kütle 2', min: 1, max: 6, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 'v0', label: 'İlk Hız', min: 2, max: 8, step: 0.5, default: 5.0, unit: 'm/s' },
      { id: 'impactB', label: 'Sapma Mesafesi', min: -1.2, max: 1.2, step: 0.05, default: 0.35, unit: 'm', visibleWhen: (st) => st.mode === 'elastic' || st.mode === 'inelastic' }
    ],
    presets: [
      { label: 'Merkezi Esnek', values: { mode: 'central_elastic', m1: 2.0, m2: 2.0, v0: 5.0, impactB: 0.0 } },
      { label: 'Merkezi Esnek Olmayan', values: { mode: 'central_inelastic', m1: 3.0, m2: 2.0, v0: 6.0, impactB: 0.0 } },
      { label: 'Merkezi Olmayan Esnek', values: { mode: 'elastic', m1: 2.0, m2: 2.0, v0: 5.0, impactB: 0.40 } },
      { label: 'Merkezi Olmayan Esnek Olmayan', values: { mode: 'inelastic', m1: 3.0, m2: 2.0, v0: 6.0, impactB: 0.35 } },
      { label: 'Üç Parçaya Patlama', values: { mode: 'explosion', m1: 2.0, m2: 3.0, v0: 5.0, impactB: 0.0 } }
    ],
    probe: {
      question: 'Sürtünmesiz yatay düzlemde durgun halde bulunan bir cisim iç patlama sonucu üç parçaya ayrılıyor. Parçaların çizgisel momentum vektörlerinin toplamı (p₁ + p₂ + p₃) nedir?',
      options: ['Sıfırdır', 'En ağır parçanın momentumuna eşittir', 'Patlama enerjisine eşittir', 'Pozitif x yönündedir'],
      correct: 0,
      explanation: 'İç patlama sırasında dış net kuvvet sıfır olduğundan toplam momentum korunur ve başlangıçtaki gibi sıfır kalır.'
    },
    init(state) {
      this._resetRun(state);
    },
    onControlChange(state) {
      this._resetRun(state);
    },
    _resetRun(state) {
      state.tRun = 0;
      state.finished = false;
      state.collided = false;
      state.joint = null;
      state.contact = null;
      state.exploded = false;
      state.trails = [[], [], []];
      const r1 = 0.28 + state.m1 * 0.035;
      const r2 = 0.28 + state.m2 * 0.035;
      state.r1 = r1;
      state.r2 = r2;
      state.r3 = 0.34;
      if (state.mode === 'explosion') {
        state.p1 = { x: 0, y: 0, vx: 0, vy: 0 };
        state.p2 = { x: 0, y: 0, vx: 0, vy: 0 };
        state.p3 = { x: 0, y: 0, vx: 0, vy: 0 };
        state.m3 = 2.5;
      } else {
        const bEff = (state.mode === 'central_elastic' || state.mode === 'central_inelastic') ? 0 : state.impactB;
        state.p1 = { x: -3.4, y: bEff, vx: state.v0, vy: 0 };
        state.p2 = { x: 0.0, y: 0.0, vx: 0, vy: 0 };
        state.p3 = null;
      }
    },
    update(state, dt) {
      if (state.finished) return;
      const beforeTime = state.tRun;
      state.tRun += dt;
      if (state.mode === 'explosion') {
        if (!state.exploded && state.tRun >= 0.55) {
          state.exploded = true;
          const pMag = state.v0 * 2.2;
          const a1 = deg2rad(15);
          const a2 = deg2rad(140);
          const p1x = pMag * Math.cos(a1);
          const p1y = pMag * Math.sin(a1);
          const p2x = pMag * Math.cos(a2);
          const p2y = pMag * Math.sin(a2);
          const p3x = -(p1x + p2x);
          const p3y = -(p1y + p2y);
          state.p1.vx = p1x / state.m1;
          state.p1.vy = p1y / state.m1;
          state.p2.vx = p2x / state.m2;
          state.p2.vy = p2y / state.m2;
          state.p3.vx = p3x / state.m3;
          state.p3.vy = p3y / state.m3;
        }
        if (state.exploded) {
          advanceFreeDisks(state, state.tRun - Math.max(beforeTime, 0.55));
          [state.p1, state.p2, state.p3].forEach((p, idx) => {
            if (state.trails[idx].length < 90) state.trails[idx].push({ x: p.x, y: p.y });
          });
        }
        if (state.tRun > 2.4) {
          state.finished = true;
        }
        return;
      }

      const { p1, p2, m1, m2 } = state;
      if (state.joint) {
        advanceJoinedDisks(state, dt);
      } else {
        const separation = state.r1 + state.r2;
        const hitTime = state.collided ? Infinity : diskContactTime(p1, p2, separation);
        const beforeHit = Math.min(dt, hitTime);
        advanceFreeDisks(state, beforeHit);

        if (hitTime <= dt) {
          const nx = (p2.x - p1.x) / separation;
          const ny = (p2.y - p1.y) / separation;
          state.collided = true;
          state.contact = { x: p1.x + nx * state.r1, y: p1.y + ny * state.r1 };

          if (state.mode === 'inelastic' || state.mode === 'central_inelastic') {
            const totalMass = m1 + m2;
            const x = (m1 * p1.x + m2 * p2.x) / totalMass;
            const y = (m1 * p1.y + m2 * p2.y) / totalMass;
            const vx = (m1 * p1.vx + m2 * p2.vx) / totalMass;
            const vy = (m1 * p1.vy + m2 * p2.vy) / totalMass;
            const offset1 = -separation * m2 / totalMass;
            const offset2 = separation * m1 / totalMass;
            const spinInertia = 0.5 * (m1 * state.r1 ** 2 + m2 * state.r2 ** 2);
            const inertia = spinInertia + m1 * offset1 ** 2 + m2 * offset2 ** 2;
            const angularMomentum = m1 * ((p1.x - x) * p1.vy - (p1.y - y) * p1.vx)
              + m2 * ((p2.x - x) * p2.vy - (p2.y - y) * p2.vx);
            state.joint = { x, y, vx, vy, offset1, offset2, spinInertia,
              angle: Math.atan2(ny, nx), omega: angularMomentum / inertia };
            advanceJoinedDisks(state, dt - beforeHit);
          } else {
            const closingSpeed = (p1.vx - p2.vx) * nx + (p1.vy - p2.vy) * ny;
            const impulse = 2 * closingSpeed / (1 / m1 + 1 / m2);
            p1.vx -= impulse * nx / m1;
            p1.vy -= impulse * ny / m1;
            p2.vx += impulse * nx / m2;
            p2.vy += impulse * ny / m2;
            advanceFreeDisks(state, dt - beforeHit);
          }
        }
      }

      if (state.trails[0].length < 140) {
        state.trails[0].push({ x: state.p1.x, y: state.p1.y });
        state.trails[1].push({ x: state.p2.x, y: state.p2.y });
      }
      if (state.tRun >= 2.6) {
        state.finished = true;
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0, 10.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      // Studio Anodized Air Table with micro-perforated air-jet grid & metallic bumper frame
      const tl = lab.toScreen(-4.6, 2.8);
      const br = lab.toScreen(4.6, -2.8);
      const tw = br.x - tl.x;
      const th = br.y - tl.y;
      ctx.save();
      // Outer metallic bezel frame
      const frameGrad = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
      frameGrad.addColorStop(0, '#475569');
      frameGrad.addColorStop(0.5, '#94a3b8');
      frameGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = frameGrad;
      ctx.beginPath();
      ctx.roundRect(tl.x - 8, tl.y - 8, tw + 16, th + 16, 10);
      ctx.fill();

      // Inner dark anodized air-table surface
      const surfGrad = ctx.createRadialGradient(tl.x + tw * 0.5, tl.y + th * 0.5, 20, tl.x + tw * 0.5, tl.y + th * 0.5, tw * 0.65);
      surfGrad.addColorStop(0, lab.isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(226, 232, 240, 0.78)');
      surfGrad.addColorStop(1, lab.isDark ? 'rgba(9, 13, 24, 0.92)' : 'rgba(203, 213, 225, 0.88)');
      ctx.fillStyle = surfGrad;
      ctx.beginPath();
      ctx.roundRect(tl.x, tl.y, tw, th, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Micro-perforated air nozzle matrix across table
      ctx.fillStyle = lab.isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.20)';
      ctx.globalAlpha = 1;
      for (let wx = -4.0; wx <= 4.0 + 1e-6; wx += 0.8) {
        for (let wy = -2.2; wy <= 2.2 + 1e-6; wy += 0.75) {
          const np = lab.toScreen(wx, wy);
          ctx.beginPath();
          ctx.arc(np.x, np.y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 4 corner brass hex bolts & graduated bezel edge ticks
      const boltPos = [
        [tl.x - 3, tl.y - 3],
        [br.x + 3, tl.y - 3],
        [tl.x - 3, br.y + 3],
        [br.x + 3, br.y + 3],
      ];
      boltPos.forEach(([bx, by]) => {
        const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 4.2);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.6, '#d97706');
        bg.addColorStop(1, '#78350f');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      for (let wx = -4; wx <= 4; wx += 1) {
        const tp = lab.toScreen(wx, 2.8);
        ctx.beginPath();
        ctx.moveTo(tp.x, tl.y - 6);
        ctx.lineTo(tp.x, tl.y - 1);
        ctx.stroke();
      }
      ctx.restore();

      // Stroboscopic spark-timer trails with glowing spark pips
      const trailColors = [PALETTE.blue, PALETTE.red, PALETTE.emerald];
      state.trails.forEach((tr, i) => {
        if (tr.length < 2) return;
        ctx.save();
        ctx.strokeStyle = trailColors[i];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        tr.forEach((pt, k) => {
          const sp = lab.toScreen(pt.x, pt.y);
          if (k === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 0; k < tr.length; k += 8) {
          const sp = lab.toScreen(tr[k].x, tr[k].y);
          ctx.fillStyle = trailColors[i];
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (state.mode === 'elastic' || state.mode === 'inelastic') {
        const from = lab.toScreen(-3.4, state.impactB);
        const end = lab.toScreen(4.35, state.impactB);
        ctx.save();
        ctx.strokeStyle = c.textMuted;
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.restore();
        if (Math.abs(state.impactB) > 0.03) lab.queueLabel(`b = ${fmt(state.impactB, 2)} m`, 3.4, state.impactB + 0.54, { color: c.textMuted });
      }
      if (state.contact) {
        const { x, y } = lab.toScreen(state.contact.x, state.contact.y);
        ctx.save();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
        ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6);
        ctx.stroke();
        ctx.restore();
      }

      const vScale = 0.28;
      const puck = (p, radius, color, label) => {
        const sp = lab.toScreen(p.x, p.y);
        const rPx = Math.max(10, radius * lab.scale);
        const spriteName = label === '2' ? 'brass_cylinder' : 'chrome_sphere';
        const drawn = drawSimSprite(ctx, spriteName, sp.x, sp.y, rPx * 2.02, {
          anchorY: 'center',
          shadow: true,
          shadowBlur: 8,
          shadowOffsetY: 3
        });
        if (drawn) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, rPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.min(11, rPx * 0.44), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 11px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, sp.x, sp.y + 0.5);
          ctx.restore();
        } else {
          lab.drawMechanicsBody(p.x, p.y, radius, { color, label, disk: true });
        }
      };
      puck(state.p1, state.r1, PALETTE.blue, '1');
      if (state.mode !== 'explosion' || state.exploded) puck(state.p2, state.r2, PALETTE.red, '2');
      if (state.p3 && state.exploded) puck(state.p3, state.r3, PALETTE.emerald, '3');

      if (Math.hypot(state.p1.vx, state.p1.vy) > 0.1) {
        lab.drawVector(state.p1.x, state.p1.y, state.p1.vx * vScale, state.p1.vy * vScale, { color: PALETTE.blue, label: 'v_1' });
      }
      if (Math.hypot(state.p2.vx, state.p2.vy) > 0.1) {
        lab.drawVector(state.p2.x, state.p2.y, state.p2.vx * vScale, state.p2.vy * vScale, { color: PALETTE.red, label: 'v_2' });
      }
      if (state.p3 && state.exploded && Math.hypot(state.p3.vx, state.p3.vy) > 0.1) {
        lab.drawVector(state.p3.x, state.p3.y, state.p3.vx * vScale, state.p3.vy * vScale, { color: PALETTE.emerald, label: 'v_3' });
      }

      const isCentral = state.mode === 'central_elastic' || state.mode === 'central_inelastic';
      const bNow = isCentral ? 0 : state.impactB;
      const modeTitle = state.mode === 'central_elastic'
        ? 'Merkezi Esnek Çarpışma'
        : state.mode === 'central_inelastic'
          ? 'Merkezi Esnek Olmayan Çarpışma'
          : state.mode === 'elastic'
            ? 'Merkezi Olmayan Esnek Çarpışma'
            : 'Merkezi Olmayan Esnek Olmayan Çarpışma';
      const titleTag = state.mode === 'explosion'
        ? (state.exploded ? 'İç Patlama • Momentum Korundu' : 'Patlama Öncesi')
        : (state.joint ? `${modeTitle} • Kenetlendi` : state.collided ? `${modeTitle} • Tamamlandı` :
          Math.abs(bNow) >= state.r1 + state.r2 ? 'Diskler temas etmez' : `${modeTitle} • Temas Öncesi`);
      lab.queueLabel(titleTag, 0, 3.15, { color: PALETTE.amber });
      if (state.mode !== 'explosion') {
        lab.registerHandle(
          'puck_launch',
          -3.4 + state.v0 * 0.25,
          bNow,
          (wx, wy) => {
            state.v0 = clamp(Math.round(((wx + 3.4) / 0.25) * 2) / 2, 2.0, 8.0);
            if (!isCentral) {
              state.impactB = clamp(Math.round(wy * 20) / 20, -1.2, 1.2);
            }
            const bEff = isCentral ? 0 : state.impactB;
            state.tRun = 0;
            state.finished = false;
            state.collided = false;
            state.joint = null;
            state.contact = null;
            state.exploded = false;
            state.trails = [[], [], []];
            state.p1 = { x: -3.4, y: bEff, vx: state.v0, vy: 0 };
            state.p2 = { x: 0, y: 0, vx: 0, vy: 0 };
            state.p3 = null;
            state.syncUI?.();
          },
          { radius: 18, color: PALETTE.blue, hint: isCentral ? 'İlk hız v₀' : 'Hız v₀ ve b' }
        );
      }
    },
    measure(state) {
      const px = state.m1 * state.p1.vx + state.m2 * state.p2.vx + (state.p3 ? state.m3 * state.p3.vx : 0);
      const py = state.m1 * state.p1.vy + state.m2 * state.p2.vy + (state.p3 ? state.m3 * state.p3.vy : 0);
      const ek = 0.5 * state.m1 * (state.p1.vx ** 2 + state.p1.vy ** 2)
        + 0.5 * state.m2 * (state.p2.vx ** 2 + state.p2.vy ** 2)
        + (state.p3 ? 0.5 * state.m3 * (state.p3.vx ** 2 + state.p3.vy ** 2) : 0)
        + (state.joint ? 0.5 * state.joint.spinInertia * state.joint.omega ** 2 : 0);
      const pInit = state.mode === 'explosion' ? 0 : state.m1 * state.v0;
      const modeTr = state.mode === 'explosion'
        ? 'İç Patlama'
        : state.mode === 'central_elastic'
          ? 'Merkezi Esnek'
          : state.mode === 'central_inelastic'
            ? 'Merkezi Esnek Olmayan'
            : state.mode === 'inelastic'
              ? 'Merkezi Olmayan Esnek Olmayan'
              : 'Merkezi Olmayan Esnek';
      const v1Mag = Math.hypot(state.p1.vx, state.p1.vy);
      const v2Mag = Math.hypot(state.p2.vx, state.p2.vy);
      return {
        metrics: [
          { label: 'Toplam pₓ', value: fmt(px, 2), unit: 'kg·m/s' },
          { label: 'Toplam p_y', value: fmt(py, 2), unit: 'kg·m/s' },
          { label: 'Cisim Hızları (v₁ / v₂)', value: `${fmt(v1Mag, 2)} / ${fmt(v2Mag, 2)}`, unit: 'm/s' },
          { label: 'İlk Momentum', value: fmt(pInit, 2), unit: 'kg·m/s' },
          { label: 'Kinetik Enerji', value: fmt(ek, 1), unit: 'J', energyKind: 'ek', joules: ek }
        ],
        headers: ['Mod', 'pₓ (kg·m/s)', 'p_y (kg·m/s)', 'v₁ (m/s)', 'v₂ (m/s)', 'Eₖ (J)'],
        row: [modeTr, fmt(px, 2), fmt(py, 2), fmt(v1Mag, 2), fmt(v2Mag, 2), fmt(ek, 1)],
        plot: {
          title: 'Başlangıç Toplam Momentumu',
          xLabel: 'v₀ (m/s)',
          yLabel: 'Momentum (kg·m/s)',
          xMin: 2,
          xMax: 8,
          yMin: 0,
          yMax: Math.ceil(state.m1 * 8.5),
          color: PALETTE.blue,
          curveFn: (vv) => state.mode === 'explosion' ? 0 : state.m1 * vv,
          point: { x: state.v0, y: pInit }
        }
      };
    }
  },

  // =========================================================================
  // 3. FİZ.12.1.5 — Eylemsizlik Momenti: Eğik Düzlemde 4 Geometri Yuvarlanma Yarışı
  // =========================================================================
  {
    code: 'FİZ.12.1.5',
    enrichment: true,
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'Eylemsizlik Momenti ve Yuvarlanma',
    skill: 'FBAB8 • Bilimsel Çıkarım',
    outcome: 'Kütle dağılımının yuvarlanma hareketine etkisini farklı cisimler üzerinde inceler.',
    context: 'Aynı eğik düzlemden dört farklı cismi birlikte bırakıyorsun. Bitiş sırasını nasıl öngörebilirsin?',
    steps: [
      'Tahmin Et: Aynı eğik düzlemden aynı anda bırakılan dolu küre, içi boş küre, silindir ve çemberden hangisi tabana önce ulaşır? Kütle sonucu değiştirir mi?',
      'Gözle: Önce yarışı izle; ardından kütle m, yarıçap R ve eğim açısı θ’yı değiştirerek sıralamanın ve sürelerin nasıl etkilendiğini kaydet.',
      'Açıkla: Varış sırasını kütle veya yarıçapın değil, kütlenin eksene göre dağılımını gösteren eylemsizlik momenti katsayısının belirlediğini açıkla.'
    ],
    misconception: 'Daha ağır veya daha büyük yarıçaplı cismin eğik düzlemden daha hızlı ineceği sanılır; oysa kaymadan yuvarlanmada kütle ve yarıçap sonucu etkilemez, belirleyici olan kütle dağılımıdır.',
    boundary: 'Tüm cisimler kaymadan yuvarlanır; statik sürtünme iş yapmaz ve mekanik enerji korunur.',
    legend: [
      { color: PALETTE.emerald, label: 'Dolu Küre' },
      { color: PALETTE.blue, label: 'Dolu Silindir' },
      { color: PALETTE.amber, label: 'Boş Küre' },
      { color: PALETTE.red, label: 'İnce Halka' }
    ],
    controls: [
      { id: 'theta', label: 'Eğim Açısı', min: 10, max: 45, step: 1, default: 25, unit: '°' },
      { id: 'L', label: 'Düzlem Boyu', min: 3.0, max: 8.0, step: 0.5, default: 5.0, unit: 'm' },
      { id: 'mass', label: 'Kütle', min: 0.5, max: 10.0, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 'radius', label: 'Yarıçap', min: 0.10, max: 0.40, step: 0.05, default: 0.25, unit: 'm' }
    ],
    presets: [
      { label: 'Standart Yarış', values: { theta: 25, L: 5.0, mass: 2.0, radius: 0.25 } },
      { label: 'Dik Eğim', values: { theta: 40, L: 6.0, mass: 4.0, radius: 0.25 } },
      { label: 'Yatık Eğim', values: { theta: 15, L: 5.0, mass: 1.0, radius: 0.30 } }
    ],
    probe: {
      question: 'Aynı eğik düzlemden aynı anda serbest bırakılıp kaymadan yuvarlanan dolu küre, dolu silindir ve ince halka bitiş çizgisine hangi sırayla ulaşır?',
      options: [
        'İnce halka → Dolu silindir → Dolu küre',
        'Dolu küre → Dolu silindir → İnce halka',
        'Hepsi aynı anda ulaşır',
        'Dolu silindir → Dolu küre → İnce halka'
      ],
      correct: 1,
      explanation: 'Kütlesi dönme eksenine en yakın toplanmış olan dolu küre en küçük eylemsizlik momentine sahip olduğundan en büyük ivmeyle ilk sırada, ince halka ise son sırada ulaşır.'
    },
    init(state) {
      state.tRace = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.tRace = 0;
      state.finished = false;
    },
    update(state, dt) {
      const aSlowest = (CONST.g * Math.sin(deg2rad(state.theta))) / 2.0;
      const tFinish = Math.sqrt((2 * state.L) / Math.max(0.1, aSlowest));
      if (state.tRace < tFinish) {
        state.tRace = Math.min(tFinish, state.tRace + dt);
      }
      if (state.tRace >= tFinish) {
        state.tRace = tFinish;
        state.finished = true;
      }
    },
    render2D(lab, state) {
      const { ctx, colors: c } = lab;
      const rad = deg2rad(state.theta);
      const visL = 6.2;
      const dx = visL * Math.cos(rad);
      const dy = visL * Math.sin(rad);
      if (lab._activeHandle !== 'incline_angle') {
        state._dragDy = dy;
        state._dragXEnd = -dx * 0.5 - 0.8 + dx;
      }
      const viewDy = state._dragDy ?? dy;
      const compact = lab.width < 580;
      lab.setView(compact ? -0.8 : 0, (viewDy + 0.65 - 2.7) / 2,
        compact ? 7.45 : 9.6, '', Math.max(6.4, viewDy + 4.5));
      lab.drawStudioBay({ mode: 'mechanics' });
      const xStart = -dx * 0.5 - 0.8;
      const yBase = -1.9;
      const laneGap = 0.85;
      const rVis = clamp(0.19 + 0.28 * state.radius, 0.20, 0.29);

      const platformY = yBase - 0.47;
      const xEnd = xStart + dx;
      lab.drawLabBench(platformY, xStart - 0.52, xEnd + 0.54, { thickness: 0.27, material: 'steel' });
      for (const side of [0.12, 0.86]) {
        const x = xStart + dx * side;
        const height = (1 - side) * dy + 3 * laneGap + 0.35;
        lab.drawBlock(x, platformY + height / 2, 0.15, height, { color: '#78949f' });
        lab.drawBlock(x, platformY + 0.075, 0.49, 0.15, { color: '#334f5c' });
      }

      const deferredCompactLabels = [];
      ROLLING_BODIES.forEach((body, idx) => {
        const yOff = yBase + (3 - idx) * laneGap;
        const x0 = xStart;
        const y0 = yOff + dy;
        const x1 = xStart + dx;
        const y1 = yOff;

        // Anodized extruded aluminum track rail with start gate and optical photogate finish
        const p0 = lab.toScreen(x0, y0);
        const p1 = lab.toScreen(x1, y1);
        ctx.save();
        const edgeWidth = clamp(lab.scale * 0.15, 4, 11);
        const nxScreen = Math.sin(rad);
        const nyScreen = -Math.cos(rad);
        const railBottomX = -nxScreen * edgeWidth;
        const railBottomY = -nyScreen * edgeWidth;
        const railShadow = ctx.createLinearGradient(p0.x, p0.y, p0.x + railBottomX, p0.y + railBottomY);
        railShadow.addColorStop(0, '#8e9fb1');
        railShadow.addColorStop(0.28, '#33475a');
        railShadow.addColorStop(0.78, '#263545');
        railShadow.addColorStop(1, '#121c25');
        ctx.fillStyle = railShadow;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p1.x + railBottomX, p1.y + railBottomY);
        ctx.lineTo(p0.x + railBottomX, p0.y + railBottomY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = body.color;
        ctx.lineWidth = Math.max(1.5, edgeWidth * 0.22);
        ctx.beginPath();
        ctx.moveTo(p0.x + railBottomX * 0.48, p0.y + railBottomY * 0.48);
        ctx.lineTo(p1.x + railBottomX * 0.48, p1.y + railBottomY * 0.48);
        ctx.stroke();

        ctx.strokeStyle = '#a0b1c0';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = '#ecf1f5';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p0.x + nxScreen * (edgeWidth + 4), p0.y + nyScreen * (edgeWidth + 4));
        ctx.stroke();

        // Finish photogate sensor arch
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(p1.x - 4, p1.y - 18, 8, 22, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y - 13, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Exact physics position
        const a = (CONST.g * Math.sin(rad)) / (1 + body.c);
        const sPhys = Math.min(state.L, 0.5 * a * state.tRace * state.tRace);
        const u = sPhys / state.L;
        const nx = Math.sin(rad);
        const ny = Math.cos(rad);
        const cx = lerp(x0, x1, u) + nx * rVis;
        const cy = lerp(y0, y1, u) + ny * rVis;
        const spin = (sPhys / Math.max(0.05, state.radius));

        const sp = lab.toScreen(cx, cy);
        const rPx = rVis * lab.scale;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(spin);

        const rollSpriteName = body.id === 'ring'
          ? 'brass_hoop'
          : body.id === 'solid_cyl'
            ? 'brass_cylinder'
            : body.id === 'solid_sphere'
              ? 'chrome_sphere'
              : 'brass_hoop';
        const rollDrawn = drawSimSprite(ctx, rollSpriteName, 0, 0, rPx * 2.04, {
          anchorY: 'center'
        });
        if (rollDrawn) {
          if (body.id === 'hollow_sphere') {
            const hsGrad = ctx.createRadialGradient(-rPx * 0.3, -rPx * 0.3, 1, 0, 0, rPx * 0.86);
            hsGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
            hsGrad.addColorStop(0.65, `${body.color}38`);
            hsGrad.addColorStop(1, `${body.color}88`);
            ctx.fillStyle = hsGrad;
            ctx.beginPath();
            ctx.arc(0, 0, rPx * 0.84, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.72)';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(2, rPx * 0.56), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (body.id === 'solid_sphere' || body.id === 'solid_cyl') {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, rPx * 0.90, 0, Math.PI * 0.5);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = body.color;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, rPx, 0, Math.PI * 2);
          ctx.stroke();
        } else if (body.id === 'ring') {
          ctx.strokeStyle = body.color;
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, rPx - 3), 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, rPx - 3), 0, Math.PI * 2);
          ctx.stroke();
        } else if (body.id === 'hollow_sphere') {
          const hsGrad = ctx.createRadialGradient(-rPx * 0.3, -rPx * 0.3, 1, 0, 0, rPx);
          hsGrad.addColorStop(0, 'rgba(255,255,255,0.65)');
          hsGrad.addColorStop(0.55, `${body.color}44`);
          hsGrad.addColorStop(1, body.color);
          ctx.fillStyle = hsGrad;
          ctx.beginPath();
          ctx.arc(0, 0, rPx, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = body.color;
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, rPx - 2.2), 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.68)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, rPx * 0.56), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const sGrad = ctx.createRadialGradient(-rPx * 0.32, -rPx * 0.32, 1.5, 0, 0, rPx);
          sGrad.addColorStop(0, '#ffffff');
          sGrad.addColorStop(0.3, body.color);
          sGrad.addColorStop(1, lab._shadeColor(body.color, -35));
          ctx.fillStyle = sGrad;
          ctx.beginPath();
          ctx.arc(0, 0, rPx, 0, Math.PI * 2);
          ctx.fill();
          if (body.id === 'solid_cyl') {
            ctx.strokeStyle = 'rgba(15,23,42,0.42)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, rPx * 0.62, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, rPx * 0.92, 0, Math.PI * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.78)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, rPx, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Dual perpendicular reference spokes + mass-scaled central hub + rim orientation dot
        ctx.strokeStyle = body.id === 'ring' || body.id === 'hollow_sphere' ? body.color : 'rgba(255,255,255,0.90)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-rPx * 0.80, 0);
        ctx.lineTo(rPx * 0.80, 0);
        ctx.moveTo(0, -rPx * 0.80);
        ctx.lineTo(0, rPx * 0.80);
        ctx.stroke();
        const massHubR = clamp(rPx * (0.14 + 0.18 * clamp((state.mass || 2) / 5, 0.1, 1.4)), 2.5, rPx * 0.44);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.88)';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, massHubR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(rPx * 0.66, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const cLabel = body.id === 'solid_sphere' ? '2/5' : body.id === 'solid_cyl' ? '1/2' : body.id === 'hollow_sphere' ? '2/3' : '1';
        if (compact) {
          if (lab.showLabels) {
            const label = lab.toScreen(x1 - 0.32, y1 + 0.32);
            deferredCompactLabels.push({ x: label.x, y: label.y, text: `${body.name} (${cLabel})` });
          }
        } else {
          lab.queueLabel(`${body.name} (I=${cLabel}mr²)`, x1 + 1.55, y1 + 0.15, { color: body.color });
        }
      });

      if (deferredCompactLabels.length) {
        ctx.save();
        ctx.font = '650 10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        for (const item of deferredCompactLabels) {
          const rw = ctx.measureText(item.text).width + 8;
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)';
          ctx.beginPath();
          ctx.roundRect(item.x - rw + 4, item.y - 9, rw, 13, 3);
          ctx.fill();
          ctx.fillStyle = lab.isDark ? '#f1f5f9' : '#0f172a';
          ctx.fillText(item.text, item.x, item.y);
        }
        ctx.restore();
      }

      const topBaseY = yBase + 3 * laneGap;
      const anchorXEnd = state._dragXEnd ?? xEnd;
      lab.registerHandle(
        'incline_angle',
        xStart,
        topBaseY + dy,
        (wx, wy) => {
          const run = Math.max(0.5, anchorXEnd - wx);
          const rise = Math.max(0, wy - topBaseY);
          state.theta = clamp(Math.round((Math.atan2(rise, run) * 180) / Math.PI), 10, 45);
          state.tRace = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, hint: 'Eğim açısı θ' }
      );
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.35, 4.70, 7.70], [0, 1.65, 0], 1.14);
      if (typeof vp.makeStudioBench === 'function') vp.makeStudioBench(7.4, 4.4, 0);

      const rampGroup = new THREE.Group();
      vp.simRoot.add(rampGroup);

      const rampGeo = vp.track(new THREE.BoxGeometry(5.6, 0.14, 3.6));
      const rampMat = vp.pbr ? vp.pbr('darkSteel', 0x334155) : vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }));
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      rampGroup.add(ramp);
      const edgeMaterial = vp.pbr ? vp.pbr('steel') : vp.track(new THREE.MeshStandardMaterial({ color: 0xa7c2c7, roughness: 0.43, metalness: 0.48 }));
      const castIronMat = vp.pbr ? vp.pbr('castIron') : vp.track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 }));
      const brassMat = vp.pbr ? vp.pbr('brass') : vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.25 }));
      const lineGeometry = vp.track(new THREE.BoxGeometry(5.6, 0.035, 0.034));
      for (const z of [-1.61, -0.8, 0, 0.8, 1.61]) {
        const guide = new THREE.Mesh(lineGeometry, edgeMaterial);
        guide.position.set(0, 0.082, z);
        rampGroup.add(guide);
      }
      const markers = vp.track(new THREE.BoxGeometry(0.036, 0.011, 0.52));
      const startMaterial = vp.pbr ? vp.pbr('glow', 0x38bdf8) : vp.track(new THREE.MeshBasicMaterial({ color: 0xa1e5e3 }));
      const finishMaterial = vp.pbr ? vp.pbr('glow', 0xfbbf24) : vp.track(new THREE.MeshBasicMaterial({ color: 0xffd281 }));
      for (const z of [-1.2, -0.4, 0.4, 1.2]) {
        const start = new THREE.Mesh(markers, startMaterial);
        const finish = new THREE.Mesh(markers, finishMaterial);
        start.position.set(-2.40, 0.077, z);
        finish.position.set(2.40, 0.077, z);
        rampGroup.add(start, finish);
      }
      const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.95, 0.15, 3.78)), castIronMat);
      base.position.y = 0.08;
      base.receiveShadow = true;
      vp.simRoot.add(base);
      const postGeometry = vp.track(new THREE.BoxGeometry(0.14, 1, 0.14));
      const footGeo = vp.track(new THREE.BoxGeometry(0.32, 0.05, 0.32));
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8));
      const tieGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 3.26, 12));
      const clevisGeo = vp.track(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 12));
      const rampPosts = [-2.0, 2.0].flatMap(x => [-1.63, 1.63].map(z => {
        const post = new THREE.Mesh(postGeometry, edgeMaterial);
        post.castShadow = true;
        const foot = new THREE.Mesh(footGeo, castIronMat);
        foot.position.set(x, 0.175, z);
        const bolt = new THREE.Mesh(boltGeo, brassMat);
        bolt.position.set(x, 0.21, z);
        const clevis = new THREE.Mesh(clevisGeo, brassMat);
        clevis.rotation.x = Math.PI / 2;
        vp.simRoot.add(post, foot, bolt, clevis);
        return { x, z, post, foot, bolt, clevis };
      }));
      const tieBars = [-2.0, 2.0].map((x) => {
        const tie = new THREE.Mesh(tieGeo, edgeMaterial);
        tie.rotation.x = Math.PI / 2;
        vp.simRoot.add(tie);
        return { x, tie };
      });

      // Finish-line photogate gantry arch at x = +2.40 with glowing amber LEDs
      const gateMat = castIronMat;
      const gatePostGeo = vp.track(new THREE.BoxGeometry(0.08, 0.78, 0.08));
      for (const gz of [-1.72, 1.72]) {
        const gp = new THREE.Mesh(gatePostGeo, gateMat);
        gp.position.set(2.40, 0.44, gz);
        rampGroup.add(gp);
      }
      const gateBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.09, 3.56)), gateMat);
      gateBar.position.set(2.40, 0.84, 0);
      rampGroup.add(gateBar);
      const ledGeo = vp.track(new THREE.SphereGeometry(0.048, 12, 10));
      const ledMat = finishMaterial;
      for (const lz of [-1.2, -0.4, 0.4, 1.2]) {
        const led = new THREE.Mesh(ledGeo, ledMat);
        led.position.set(2.40, 0.78, lz);
        rampGroup.add(led);
      }

      // Start-gate release bar & lane spacer blocks + brass angle protractor arc on front edge
      const plaqueGeo = vp.track(new THREE.BoxGeometry(0.06, 0.09, 0.24));
      for (const pz of [-1.2, -0.4, 0.4, 1.2]) {
        const plq = new THREE.Mesh(plaqueGeo, castIronMat);
        plq.position.set(-2.72, 0.11, pz);
        rampGroup.add(plq);
      }
      const releaseRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 3.52, 12)), brassMat);
      releaseRod.rotation.x = Math.PI / 2;
      releaseRod.position.set(-2.55, 0.18, 0);
      rampGroup.add(releaseRod);
      const arcRing = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(0.55, 0.022, 8, 24, Math.PI * 0.28)),
        brassMat
      );
      arcRing.position.set(2.65, 0.16, 1.88);
      arcRing.rotation.z = Math.PI * 0.72;
      vp.simRoot.add(arcRing);

      const finishLight = new THREE.PointLight(0xfbbf24, 0.75, 4.5);
      finishLight.position.set(2.40, 0.75, 0);
      rampGroup.add(finishLight);

      const makeBody = (id, col) => {
        const mat = vp.track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.2 }));
        if (id === 'solid_sphere') return new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.24, 24, 18)), mat);
        if (id === 'solid_cyl') {
          const g = vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 24));
          g.rotateX(Math.PI / 2);
          return new THREE.Mesh(g, mat);
        }
        if (id === 'hollow_sphere') {
          const wMat = vp.track(new THREE.MeshStandardMaterial({ color: col, wireframe: true }));
          return new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.24, 16, 12)), wMat);
        }
        return new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.205, 0.035, 14, 40)), mat);
      };

      const hubGeometry = vp.track(new THREE.CylinderGeometry(1, 1, 0.024, 24));
      hubGeometry.rotateX(Math.PI / 2);
      const markerGeometry = vp.track(new THREE.BoxGeometry(0.17, 0.018, 0.013));
      const hubs = [];
      const meshes = ROLLING_BODIES.map((b, i) => {
        const m = makeBody(b.id, b.color);
        m.position.set(-2.4, 0.31, -1.2 + i * 0.8);
        const hub = new THREE.Mesh(hubGeometry, brassMat);
        const spoke = new THREE.Mesh(markerGeometry, brassMat);
        hub.position.z = b.id === 'solid_cyl' ? 0.187 : 0.241;
        spoke.position.set(0.104, 0, hub.position.z);
        m.add(hub, spoke);
        hubs.push(hub);
        rampGroup.add(m);
        return m;
      });

      const ctx3D = { rampGroup, rampPosts, tieBars, meshes, hubs };
      this._ctx3D = ctx3D;
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.rampGroup) return;
      const rad = deg2rad(state.theta);
      ctx3D.rampGroup.rotation.z = -rad;
      const rise = 0.23 + 2.8 * Math.sin(rad);
      ctx3D.rampGroup.position.set(0, rise, 0);
      for (const { x, z, post, foot, bolt, clevis } of ctx3D.rampPosts) {
        const top = rise - x * Math.sin(rad) - 0.07 * Math.cos(rad);
        const px = x * Math.cos(rad);
        post.scale.y = Math.max(0.05, top - 0.15);
        post.position.set(px, (0.15 + top) / 2, z);
        if (foot) foot.position.set(px, 0.175, z);
        if (bolt) bolt.position.set(px, 0.21, z);
        if (clevis) clevis.position.set(px, top, z);
      }
      if (ctx3D.tieBars) {
        for (const { x, tie } of ctx3D.tieBars) {
          const top = rise - x * Math.sin(rad) - 0.07 * Math.cos(rad);
          tie.position.set(x * Math.cos(rad), 0.15 + (top - 0.15) * 0.45, 0);
        }
      }

      const gSin = CONST.g * Math.sin(rad);
      ROLLING_BODIES.forEach((b, idx) => {
        const a = gSin / (1 + b.c);
        const s = Math.min(state.L, 0.5 * a * state.tRace * state.tRace);
        const u = s / state.L;
        const lx = -2.4 + u * 4.8;
        const radius = clamp(0.19 + 0.28 * state.radius, 0.20, 0.29);
        const hubR = .24 * (.14 + .18 * clamp(state.mass / 5, .1, 1.4));
        ctx3D.hubs[idx].scale.set(hubR, hubR, 1);
        ctx3D.meshes[idx].scale.setScalar(radius / .24);
        ctx3D.meshes[idx].position.y = .07 + radius;
        ctx3D.meshes[idx].position.x = lx;
        ctx3D.meshes[idx].rotation.z = -(s / Math.max(0.1, state.radius));
      });
    },
    render3D(vp, ctxOrState, maybeState) {
      const hasSecond = maybeState && typeof maybeState === 'object';
      const ctx3D = hasSecond ? (ctxOrState?.rampGroup ? ctxOrState : (maybeState?.rampGroup ? maybeState : (this._ctx3D || vp?._ctx3D))) : (this._ctx3D || vp?._ctx3D);
      const state = hasSecond ? (ctxOrState?.rampGroup ? maybeState : ctxOrState) : ctxOrState;
      if (!ctx3D || !state) return;
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const gSin = CONST.g * Math.sin(deg2rad(state.theta));
      const aSphere = gSin / (1 + 0.4);
      const aCyl = gSin / (1 + 0.5);
      const aHollow = gSin / (1 + 2 / 3);
      const aRing = gSin / 2.0;
      const iSphere = 0.4 * state.mass * state.radius * state.radius;
      const tSphere = Math.sqrt((2 * state.L) / Math.max(1e-4, aSphere));
      return {
        metrics: [
          { label: 'Dolu Küre (a₁)', value: fmt(aSphere, 2), unit: 'm/s²' },
          { label: 'Dolu Silindir (a₂)', value: fmt(aCyl, 2), unit: 'm/s²' },
          { label: 'İnce Halka (a₄)', value: fmt(aRing, 2), unit: 'm/s²' },
          { label: 'Küre Eylemsizliği (I₁)', value: fmt(iSphere, 3), unit: 'kg·m²' },
          { label: 'Düzlem Boyu (L)', value: fmt(state.L, 1), unit: 'm' },
          { label: 'Küre Varış Süresi (t₁)', value: fmt(tSphere, 2), unit: 's' }
        ],
        headers: ['θ (°)', 'L (m)', 't₁ (s)', 'a_dolu küre (m/s²)', 'a_silindir (m/s²)', 'a_boş küre (m/s²)', 'a_halka (m/s²)'],
        row: [fmt(state.theta, 0), fmt(state.L, 1), fmt(tSphere, 2), fmt(aSphere, 2), fmt(aCyl, 2), fmt(aHollow, 2), fmt(aRing, 2)],
        plot: {
          title: 'Yuvarlanma İvmesi',
          xLabel: 'Geometri Katsayısı c',
          yLabel: 'İvme (m/s²)',
          xMin: 0,
          xMax: 1.0,
          yMin: 0,
          yMax: Math.ceil(gSin * 1.15),
          color: PALETTE.emerald,
          curveFn: (cv) => gSin / (1 + cv),
          point: { x: 0.4, y: aSphere }
        }
      };
    }
  },

  // =========================================================================
  // 4. FİZ.12.2.2 — Hooke Yasası: Yatay Dinamometre ve Geri Çağırıcı Kuvvet
  // =========================================================================
  {
    code: 'FİZ.12.2.2',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    title: 'Yay Sabiti ve Geri Çağırıcı Kuvvet',
    skill: 'FBAB9 • Yay Sabitinin Matematiksel Modellemesi',
    outcome: 'Esnek bir yaya uygulanan kuvvet ile uzama/sıkışma miktarı arasındaki doğrusal ilişkiyi analiz eder ve yay sabitini (k) F-x grafiğinin eğiminden belirler.',
    context: 'Araç süspansiyonları, dinamometreler ve hassas tartılar esneklik sınırları içinde Hooke Yasası’na göre çalışır.',
    steps: [
      'Tahmin Et: Bloğu denge konumundan önce sağa, sonra sola sürükleyin. Her durumda yayın bloğa uyguladığı kuvvet hangi yöne bakar?',
      'Gözle: İlişkilendirme: Yay sabiti k’yı 40 N/m’den 160 N/m’ye çıkararak aynı uzama için gereken kuvvetin artışını karşılaştırın.',
      'Açıkla: Çıkarım Yapma: Kuvvet-uzama grafiğinin eğiminden yay sabiti ile geri çağırıcı kuvvet arasındaki doğrusal ilişkiyi genelleştirin.'
    ],
    misconception: 'Geri çağırıcı kuvvet ifadesindeki eksi işaretinin kuvvetin küçük olduğu anlamına geldiği sanılır; oysa eksi işareti geri çağırıcı kuvvetin uzama vektörüne daima zıt yönlü olduğunu gösterir.',
    boundary: 'Yay kütlesiz ve ideal kabul edilmiştir; uzama miktarı yayın esneklik sınırı içinde kalır.',
    legend: [
      { color: PALETTE.red, label: 'Geri Çağırıcı Kuvvet' },
      { color: PALETTE.blue, label: 'Uygulanan Kuvvet' },
      { color: PALETTE.emerald, label: 'Uzama ve Sıkışma' }
    ],
    controls: [
      { id: 'k', label: 'Yay Sabiti', min: 20, max: 200, step: 10, default: 80, unit: 'N/m' },
      { id: 'x', label: 'Uzanım', min: -0.60, max: 0.60, step: 0.01, default: 0.30, unit: 'm' }
    ],
    presets: [
      { label: 'Uzatma', values: { k: 80, x: 0.40 } },
      { label: 'Sıkıştırma', values: { k: 120, x: -0.35 } },
      { label: 'Denge Konumu', values: { k: 80, x: 0.0 } }
    ],
    probe: {
      question: 'Yay sabiti k = 150 N/m olan ideal bir yay denge konumundan 0,20 m sıkıştırılıyor. Yayın cisme uyguladığı geri çağırıcı kuvvetin büyüklüğü kaç N’dir?',
      options: ['15 N', '30 N', '75 N', '300 N'],
      correct: 1,
      explanation: 'Yay kuvvetinin büyüklüğü yay sabiti ile sıkışma/uzama miktarının çarpımına eşittir (150 · 0,20 = 30 N) ve yönü denge konumuna doğrudur.'
    },
    init(state) {
      state.xCur = state.x ?? 0.30;
      state.vCur = 0;
    },
    update(state, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const xTarget = state.x ?? 0;
      const xC = Number.isFinite(state.xCur) ? state.xCur : xTarget;
      const vC = Number.isFinite(state.vCur) ? state.vCur : 0;
      // Damped harmonic spring response: stiffer k visibly oscillates faster around target x
      const mEff = 0.45;
      const omega = Math.sqrt(Math.max(10, state.k) / mEff);
      const damping = 1.15 * omega;
      const subSteps = Math.max(1, Math.min(12, Math.ceil((omega * step) / 0.15)));
      const subDt = step / subSteps;
      let xNext = xC;
      let vNext = vC;
      for (let i = 0; i < subSteps; i++) {
        const acc = (state.k / mEff) * (xTarget - xNext) - damping * vNext;
        vNext += acc * subDt;
        xNext = clamp(xNext + vNext * subDt, -0.68, 0.68);
      }
      state.vCur = vNext;
      state.xCur = xNext;
    },
    render2D(lab, state) {
      lab.setView(0, 0.25, 10.2);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const benchY = -1.25;
      lab.drawLabBench(benchY, -4.8, 4.8, { thickness: 0.34, ticks: false });

      // Precision anodized linear guide track & millimeter ruler centered at x = 0
      const railL = lab.toScreen(-3.6, benchY + 0.08);
      const railR = lab.toScreen(3.6, benchY);
      ctx.save();
      const railGrad = ctx.createLinearGradient(0, railL.y, 0, railR.y);
      railGrad.addColorStop(0, '#cbd5e1');
      railGrad.addColorStop(0.5, '#64748b');
      railGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = railGrad;
      ctx.fillRect(railL.x, railL.y, railR.x - railL.x, railR.y - railL.y);
      const pEqPulse = lab.toScreen(0, benchY + 0.36);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pEqPulse.x, pEqPulse.y, 5 + 2 * Math.sin((state.t || 0) * 3.6), 0, Math.PI * 2);
      ctx.stroke();

      // Graduated displacement scale (-0.60 m .. +0.60 m) below bench surface
      const scaleY = lab.toScreen(0, benchY - 0.16).y;
      ctx.strokeStyle = c.textMuted;
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let xm = -0.6; xm <= 0.601; xm += 0.1) {
        const wx = xm * 3.2;
        const tp = lab.toScreen(wx, benchY);
        const isMajor = Math.abs(Math.round(xm * 10)) % 2 === 0;
        ctx.lineWidth = isMajor ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y + 1);
        ctx.lineTo(tp.x, tp.y + (isMajor ? 9 : 5));
        ctx.stroke();
        if (isMajor && (lab.width >= 520 || Math.abs(Math.round(xm * 10)) % 4 === 0)) {
          ctx.fillText(`${xm > 0.01 ? '+' : ''}${fmt(xm, 1)}m`, tp.x, scaleY + 9);
        }
      }

      // Machined stainless steel retort stand & brass bosshead anchor on left
      const wTop = lab.toScreen(-4.05, 0.72);
      const wBot = lab.toScreen(-3.68, benchY);
      const postGrad = ctx.createLinearGradient(wTop.x, 0, wBot.x, 0);
      postGrad.addColorStop(0, '#334155');
      postGrad.addColorStop(0.45, '#e2e8f0');
      postGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = postGrad;
      ctx.beginPath();
      ctx.roundRect(wTop.x, wTop.y, wBot.x - wTop.x, wBot.y - wTop.y, [4, 4, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Base mounting flange
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(wTop.x - 10, wBot.y - 8, (wBot.x - wTop.x) + 20, 8, [3, 3, 0, 0]);
      ctx.fill();

      // Brass anchor collar
      const blockW = 0.92;
      const blockH = 0.80;
      const blockY = benchY + 0.08 + blockH / 2;
      const clampY = lab.toScreen(-3.68, blockY).y;
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(wTop.x - 4, clampY - 12, (wBot.x - wTop.x) + 10, 24, 4);
      ctx.fill();
      ctx.stroke();

      // Equilibrium datum line x = 0
      const eqT = lab.toScreen(0, 1.05);
      const eqB = lab.toScreen(0, benchY - 0.08);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(eqT.x, eqT.y);
      ctx.lineTo(eqB.x, eqB.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const xDisp = Number.isFinite(state.xCur) ? state.xCur : state.x;
      const xVis = xDisp * 3.2; // 0.6 m -> 1.92 world units
      const fSpring = -state.k * xDisp;
      const fApp = -fSpring;
      const stressFrac = clamp(Math.abs(fSpring) / 120, 0, 1);
      const springCol = xDisp > 0.01 ? PALETTE.cyan : (xDisp < -0.01 ? PALETTE.amber : PALETTE.emerald);

      // Subtle tension/compression glow behind helical spring
      if (Math.abs(xDisp) > 0.02) {
        const sL = lab.toScreen(-3.66, blockY);
        const sR = lab.toScreen(xVis - blockW / 2, blockY);
        ctx.save();
        const sg = ctx.createLinearGradient(sL.x, 0, sR.x, 0);
        sg.addColorStop(0, 'rgba(0,0,0,0)');
        sg.addColorStop(0.5, springCol);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.globalAlpha = 0.12 + stressFrac * 0.16;
        ctx.fillRect(sL.x, sL.y - 22, sR.x - sL.x, 44);
        ctx.restore();
      }

      lab.drawSpring(-3.66, blockY, xVis - blockW / 2, blockY, 13, 0.42, springCol);
      lab.drawBlock(xVis, blockY, blockW, blockH, { color: PALETTE.blue, label: 'm' });

      // Red vernier pointer needle extending down from block center to metric ruler
      const pNeedleTop = lab.toScreen(xVis, benchY + 0.08);
      const pNeedleBot = lab.toScreen(xVis, benchY - 0.09);
      ctx.save();
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(pNeedleTop.x - 4, pNeedleTop.y);
      ctx.lineTo(pNeedleTop.x + 4, pNeedleTop.y);
      ctx.lineTo(pNeedleBot.x, pNeedleBot.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Drag handle on block
      lab.registerHandle('hooke_block', xVis, blockY, (wx) => {
        state.x = Math.round(clamp(wx / 3.2, -0.60, 0.60) * 50) / 50;
        state.xCur = state.x;
        state.vCur = 0;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.blue, radius: 18, hint: 'Sürükle (Uzat / Sıkıştır)' });

      const fScale = 0.021;
      if (Math.abs(state.x) > 0.01) {
        lab.drawVector(0, 0.35, xVis, 0, { color: PALETTE.emerald, label: 'x', width: 2.4 });
        lab.drawVector(xVis, blockY + 0.15, clamp(fSpring * fScale, -2.1, 2.1), 0, { color: PALETTE.red, label: 'F_yay' });
        lab.drawVector(xVis, blockY - 0.17, clamp(fApp * fScale, -2.1, 2.1), 0, { color: PALETTE.blue, label: 'F_uyg' });
      }

      // Live Embedded F-x Hooke Slope Oscilloscope Panel (top-left)
      const gTL = lab.toScreen(-4.55, 2.75);
      const gBR = lab.toScreen(-1.55, 1.05);
      const gw = gBR.x - gTL.x;
      const gh = gBR.y - gTL.y;
      ctx.save();
      const darkHooke = lab.isDark;
      ctx.fillStyle = darkHooke ? 'rgba(9, 14, 28, 0.88)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = darkHooke ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gTL.x, gTL.y, gw, gh, 8);
      ctx.fill();
      ctx.stroke();

      const midX = gTL.x + gw * 0.5;
      const midY = gTL.y + gh * 0.56;
      const insetX = clamp(gw * 0.11, 6, 14);
      const headingHeight = clamp(gh * 0.27, 11, 20);
      const plotW = gw - insetX * 2;
      const plotH = gh - headingHeight - 9;
      ctx.strokeStyle = darkHooke ? '#64748b' : '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gTL.x + insetX, midY); ctx.lineTo(gBR.x - insetX, midY);
      ctx.moveTo(midX, gTL.y + headingHeight); ctx.lineTo(midX, gBR.y - 5);
      ctx.stroke();

      // Hooke line F = -k*x scaled to maxF = 120 N
      const maxFPlot = 120;
      const x1Plot = midX - plotW * 0.45;
      const x2Plot = midX + plotW * 0.45;
      const y1Plot = midY - clamp((state.k * 0.6) / maxFPlot, -1, 1) * (plotH * 0.44);
      const y2Plot = midY + clamp((state.k * 0.6) / maxFPlot, -1, 1) * (plotH * 0.44);
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1Plot, y1Plot); ctx.lineTo(x2Plot, y2Plot);
      ctx.stroke();

      // Live operating dot
      const dotX = midX + (state.x / 0.6) * (plotW * 0.45);
      const dotY = midY - clamp(fSpring / maxFPlot, -1, 1) * (plotH * 0.44);
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(dotX, dotY, clamp(gh * 0.065, 2, 4.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darkHooke ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = darkHooke ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 9.5px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`F–x   k = ${fmt(state.k, 0)} N/m`, midX, gTL.y + headingHeight * 0.76, gw - 10);
      ctx.restore();

      const stateTxt = Math.abs(state.x) < 0.01
        ? 'Denge Konumu (F_yay = 0)'
        : (state.x > 0 ? 'Yay Uzatılmış • F_yay Sola Çeker' : 'Yay Sıkıştırılmış • F_yay Sağa İter');
      lab.queueLabel(stateTxt, 0.85, 3.12, { color: PALETTE.amber });

      // Bipolar analog dynamometer dial in upper-right clear zone
      lab.drawAnalogGauge(3.65, 1.55, 0.72, fSpring, Math.max(20, state.k * 0.6), 'F_yay', 'N', PALETTE.red, true);
    },
    measure(state) {
      const fSpring = -state.k * state.x;
      const ep = 0.5 * state.k * state.x * state.x;
      return {
        metrics: [
          { label: 'Geri Çağırıcı F_yay', value: fmt(fSpring, 1), unit: 'N' },
          { label: 'Uygulanan F_uyg', value: fmt(-fSpring, 1), unit: 'N' },
          { label: 'Uzama x', value: fmt(state.x, 2), unit: 'm' },
          { label: 'Depolanan Eₚ', value: fmt(ep, 2), unit: 'J', energyKind: 'eSpring', joules: ep }
        ],
        headers: ['k (N/m)', 'x (m)', 'F_yay (N)', 'Eₚ (J)'],
        row: [fmt(state.k, 0), fmt(state.x, 2), fmt(fSpring, 1), fmt(ep, 2)],
        plot: {
          title: 'Yay Kuvveti – Uzanım',
          xLabel: 'x (m)',
          yLabel: 'F_yay (N)',
          xMin: -0.6,
          xMax: 0.6,
          yMin: -state.k * 0.65,
          yMax: state.k * 0.65,
          color: PALETTE.red,
          curveFn: (xv) => -state.k * xv,
          point: { x: state.x, y: fSpring }
        }
      };
    }
  },

  // =========================================================================
  // 5. FİZ.12.2.3 — Esneklik Potansiyel Enerjisi ve F-x Grafiği Alanı
  // =========================================================================
  {
    code: 'FİZ.12.2.3',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    title: 'Esneklik Potansiyel Enerjisi',
    skill: 'FBAB9 • Modelleme',
    outcome: 'Farklı uzamalarda yayda depolanan enerjiyi kuvvet ve uzama grafiğiyle ilişkilendirir.',
    context: 'Yaylı fırlatıcılar, ok-yay mekanizmaları ve saat zemberekleri sıkışma/gerilme ile depolanan esneklik enerjisini kinetik enerjiye aktarır.',
    steps: [
      'Tahmin Et: Bir yayın sıkışma miktarını iki katına çıkarırsan depolanan esneklik potansiyel enerjisi iki katına mı, dört katına mı çıkar?',
      'Gözle: Yay sabiti k, sıkışma x₀ ve kütle m’yi değiştirerek depolanan enerjiyi ve bloğun kazandığı kinetik enerjiyi kaydet.',
      'Açıkla: Uzamayı iki katına çıkardığında depolanan enerji nasıl değişti? Kuvvet grafiğiyle ilişkilendir.'
    ],
    misconception: 'Esneklik enerjisinin uzamayla doğrusal arttığı sanılır; oysa kuvvet uzamayla birlikte arttığı için yapılan iş F-x grafiği altındaki üçgen alanına eşittir ve uzamanın karesiyle orantılı artar.',
    boundary: 'Yatay düzlem sürtünmesizdir; blok yaydan x = 0 noktasında ayrılarak sabit hızla yoluna devam eder.',
    legend: [
      { color: PALETTE.amber, label: 'Esneklik Enerjisi' },
      { color: PALETTE.emerald, label: 'Kinetik Enerji' },
      { color: PALETTE.cyan, label: 'Grafik Altı Alan' }
    ],
    controls: [
      { id: 'k', label: 'Yay Sabiti', min: 40, max: 300, step: 10, default: 120, unit: 'N/m' },
      { id: 'x0', label: 'Sıkışma', min: 0.10, max: 0.70, step: 0.05, default: 0.40, unit: 'm' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 6.0, step: 0.1, default: 1.5, unit: 'kg' }
    ],
    presets: [
      { label: 'Standart Fırlatma', values: { k: 120, x0: 0.40, m: 1.5 } },
      { label: 'Daha Fazla Sıkışma', values: { k: 120, x0: 0.60, m: 1.5 } },
      { label: 'Sert Yay ve Hafif Blok', values: { k: 260, x0: 0.45, m: 0.8 } }
    ],
    probe: {
      question: 'Yay sabiti k = 200 N/m olan bir yay 0,30 m sıkıştırılarak önüne 2 kg kütleli blok konuyor. Sürtünmesiz ortamda blok yaydan ayrıldığında hızı kaç m/s olur?',
      options: ['1,5 m/s', '3,0 m/s', '4,5 m/s', '9,0 m/s'],
      correct: 1,
      explanation: 'F-x grafiği altındaki üçgen alanından yayda depolanan enerji 9 J bulunur; bu enerji tamamen 2 kg kütleli bloğa kinetik enerji olarak aktarıldığında ayrılma hızı 3,0 m/s olur.'
    },
    init(state) {
      state.tLaunch = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.tLaunch = 0;
      state.finished = false;
    },
    _springLaunch(state) {
      const omega = Math.sqrt(state.k / state.m);
      const tHold = 0.35;
      const tDetach = (Math.PI / 2) / omega;
      const vMax = state.x0 * omega;
      const tTotal = tHold + tDetach + 2.4 / vMax;
      const releaseTime = Math.max(0, state.tLaunch - tHold);
      const detached = releaseTime >= tDetach;
      const advance = Math.min(releaseTime, tDetach);
      const springEnd = detached ? 0 : -state.x0 * Math.cos(omega * advance);
      const xPhys = detached ? vMax * (releaseTime - tDetach) : springEnd;
      const vPhys = detached ? vMax : vMax * Math.sin(omega * advance);
      const ep = 0.5 * state.k * springEnd ** 2;
      const ek = 0.5 * state.m * vPhys ** 2;
      return { tTotal, vMax, detached, springEnd, xPhys, vPhys, ep, ek };
    },
    update(state, dt) {
      const { tTotal } = this._springLaunch(state);
      state.tLaunch = Math.min(tTotal, state.tLaunch + dt);
      state.finished = state.tLaunch >= tTotal;
    },
    render2D(lab, state) {
      lab.setView(0.4, 0.4, 10.8, '', 5.3);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const { xPhys, vPhys, springEnd, detached, ep, ek } = this._springLaunch(state);
      const eTot = Math.max(0.01, 0.5 * state.k * state.x0 * state.x0);
      const benchY = -1.35;

      lab.drawLabBench(benchY, -4.6, 5.4, { thickness: 0.34, ticks: true });

      // Machined steel launcher bulkhead & base flange on left
      const wT = lab.toScreen(-4.28, 0.25);
      const wB = lab.toScreen(-3.82, benchY);
      ctx.save();
      const wallGrad = ctx.createLinearGradient(wT.x, 0, wB.x, 0);
      wallGrad.addColorStop(0, '#334155');
      wallGrad.addColorStop(0.45, '#cbd5e1');
      wallGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.roundRect(wT.x, wT.y, wB.x - wT.x, wB.y - wT.y, [4, 4, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Low-friction air-track rail strip along bench top
      const trL = lab.toScreen(-3.82, benchY + 0.08);
      const trR = lab.toScreen(5.1, benchY);
      const trGrad = ctx.createLinearGradient(0, trL.y, 0, trR.y);
      trGrad.addColorStop(0, '#94a3b8');
      trGrad.addColorStop(1, '#334155');
      ctx.fillStyle = trGrad;
      ctx.fillRect(trL.x, trL.y, trR.x - trL.x, trR.y - trL.y);
      // Fine low-friction air-track perforation dots
      const trMidY = (trL.y + trR.y) * 0.5;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.52)';
      for (let px = trL.x + 12; px < trR.x - 10; px += 18) {
        ctx.beginPath(); ctx.arc(px, trMidY, 0.9, 0, Math.PI * 2); ctx.fill();
      }
      // Sol fırlatıcı duvar cıvatalı köşe takozu, yay kilitleme pimi ve sağ uç güvenlik tamponu
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wT.x - 12, wB.y);
      ctx.lineTo(wT.x, wB.y);
      ctx.lineTo(wT.x, wB.y - 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc((wT.x + wB.x) * 0.5, wT.y + 8, 2.2, 0, Math.PI * 2);
      ctx.arc((wT.x + wB.x) * 0.5, wB.y - 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Sağ uç darbe emici kauçuk tampon bloğu + pnömatik hava giriş rakoru
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(trR.x - 12, trL.y - 22, 12, 22, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(trR.x - 24, trR.y + 2, 10, 6);
      ctx.restore();

      const scaleX = 2.4;
      const xOrigin = -1.2;
      const blockW = 0.74;
      const blockH = 0.68;
      const blockY = benchY + 0.08 + blockH / 2;
      const bx = xOrigin + clamp(xPhys, -0.8, 2.5) * scaleX;
      const sx = xOrigin + springEnd * scaleX;

      // Optical photogate arch at detachment line x = 0
      const gateT = lab.toScreen(xOrigin, benchY + 1.25);
      const gateB = lab.toScreen(xOrigin, benchY + 0.08);
      ctx.save();
      ctx.strokeStyle = detached ? PALETTE.emerald : '#64748b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(gateT.x, gateT.y);
      ctx.lineTo(gateB.x, gateB.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // Photogate sensor head
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = detached ? PALETTE.emerald : PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(gateT.x - 10, gateT.y - 12, 20, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = detached ? PALETTE.emerald : PALETTE.amber;
      ctx.beginPath();
      ctx.arc(gateT.x, gateT.y - 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      lab.queueLabel('x = 0 (Ayrılma)', xOrigin, benchY - 0.35, { color: detached ? PALETTE.emerald : c.textMuted });

      // Calibrated compression ruler strip beneath travel zone (x = -0.7 m .. 0)
      ctx.save();
      const scL = lab.toScreen(xOrigin - 0.7 * scaleX, benchY - 0.04);
      const scR = lab.toScreen(xOrigin, benchY - 0.04);
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.44)';
      ctx.lineWidth = 1;
      for (let t = 0; t <= 7; t++) {
        const tx = scR.x - ((scR.x - scL.x) * t) / 7;
        ctx.beginPath();
        ctx.moveTo(tx, scL.y);
        ctx.lineTo(tx, scL.y + (t % 2 === 0 ? 7 : 4));
        ctx.stroke();
      }
      if (springEnd < -0.02) {
        const scCur = lab.toScreen(sx, benchY - 0.04);
        ctx.fillStyle = 'rgba(217, 119, 6, 0.48)';
        ctx.fillRect(scCur.x, scL.y + 1, Math.max(1, scR.x - scCur.x), 3.2);
      }
      ctx.restore();

      // Spring + chamfered satin-metallic pusher platen + motion slip-lines + block
      lab.drawSpring(-3.82, blockY, sx - blockW / 2, blockY, 12, 0.38, PALETTE.amber);
      const plateP = lab.toScreen(sx - blockW / 2, blockY);
      ctx.save();
      const plG = ctx.createLinearGradient(plateP.x - 6, 0, plateP.x + 1, 0);
      plG.addColorStop(0, '#475569');
      plG.addColorStop(0.55, '#cbd5e1');
      plG.addColorStop(1, '#64748b');
      ctx.fillStyle = plG;
      ctx.beginPath(); ctx.roundRect(plateP.x - 6, plateP.y - 18, 6.5, 36, 1.8); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(plateP.x - 1, plateP.y - 16, 2.2, 32);
      if (detached && vPhys > 0.2) {
        const pBlkL = lab.toScreen(bx - blockW / 2, blockY);
        const sLen = clamp(vPhys * 4.2, 8, 28);
        ctx.strokeStyle = lab.isDark ? 'rgba(52, 211, 153, 0.36)' : 'rgba(15, 107, 99, 0.30)';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        for (const [dy, mul] of [[-11, 0.72], [0, 1], [11, 0.64]]) {
          ctx.beginPath();
          ctx.moveTo(pBlkL.x - 5, pBlkL.y + dy);
          ctx.lineTo(pBlkL.x - 5 - sLen * mul, pBlkL.y + dy);
          ctx.stroke();
        }
      }
      ctx.restore();

      lab.drawBlock(bx, blockY, blockW, blockH, { color: PALETTE.emerald, label: `${fmt(state.m, 1)} kg` });

      if (vPhys > 0.15) {
        lab.drawVector(bx, blockY + 0.56, clamp(vPhys * 0.25, 0.32, 2.0), 0, { color: PALETTE.emerald, label: `v=${fmt(vPhys, 1)}` });
      }

      // Studio Embedded F-x Triangle Area Panel (top-left) — slope accurately reflects k!
      const pTL = lab.toScreen(-4.45, 2.85);
      const pBR = lab.toScreen(-0.85, 0.65);
      const gw = pBR.x - pTL.x;
      const gh = pBR.y - pTL.y;
      const darkFx = lab.isDark;
      ctx.save();
      if (!darkFx) {
        ctx.fillStyle = 'rgba(15, 31, 35, 0.05)';
        ctx.beginPath(); ctx.roundRect(pTL.x, pTL.y + 2, gw, gh, 9); ctx.fill();
      }
      ctx.fillStyle = darkFx ? '#0e1726' : '#ffffff';
      ctx.strokeStyle = darkFx ? 'rgba(226, 232, 240, 0.16)' : '#c6d5d2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, gw, gh, 9);
      ctx.fill();
      ctx.stroke();

      const insetX = clamp(gw * 0.11, 6, 17);
      const captionH = clamp(gh * 0.22, 14, 26);
      const ox = pTL.x + insetX;
      const oy = pBR.y - captionH;
      const axW = gw - 2 * insetX;
      const axH = gh - captionH - 18;

      // Subtle grid
      ctx.strokeStyle = darkFx ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 31, 35, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const y = oy - (axH * i) / 3;
        ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox + axW, y); ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = darkFx ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ox, oy - axH); ctx.lineTo(ox, oy); ctx.lineTo(ox + axW, oy);
      ctx.stroke();

      const maxF = 210; // 300 N/m * 0.70 m
      const fPeak = state.k * state.x0;
      const xFrac = state.x0 / 0.72;
      const fFrac = clamp(fPeak / maxF, 0.04, 1);
      const triX = ox + xFrac * axW;
      const triY = oy - fFrac * axH;

      // Full stored work triangle (total E_p0 = 1/2 k x0^2)
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(triX, oy); ctx.lineTo(triX, triY); ctx.closePath();
      ctx.fill();

      // Remaining instantaneous spring potential energy sub-triangle
      const remFrac = Math.abs(springEnd) / Math.max(0.01, state.x0);
      if (remFrac > 0.02) {
        const remX = ox + (xFrac * remFrac) * axW;
        const remY = oy - (fFrac * remFrac) * axH;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.48)';
        ctx.beginPath();
        ctx.moveTo(ox, oy); ctx.lineTo(remX, oy); ctx.lineTo(remX, remY); ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(triX, triY);
      ctx.stroke();

      ctx.fillStyle = darkFx ? '#e2e8f0' : '#0f1f23';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`F–x alanı · ${fmt(eTot, 1)} J`, pTL.x + gw * 0.5, pTL.y + 12, gw - 10);
      ctx.fillStyle = darkFx ? '#94a3b8' : '#4c6268';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `x₀ = ${fmt(state.x0, 2)} m  •  Fₘₐₓ = ${fmt(fPeak, 0)} N`, ox + axW * 0.5, pBR.y - 7, Math.max(20, gw - 10));
      ctx.restore();

      drawWorkPanel(lab, 0.85, 2.93, 5.25, 0.33, 'Enerji dağılımı', [
        { label: 'Yay', value: `${fmt(ep, 1)} J`, fraction: ep / eTot, color: PALETTE.amber },
        { label: 'Kinetik', value: `${fmt(ek, 1)} J`, fraction: ek / eTot, color: PALETTE.emerald },
        { label: 'Toplam', value: `${fmt(ep + ek, 1)} J`, fraction: (ep + ek) / eTot, color: '#0284c7' }
      ], { matchTheme: true });

      lab.registerHandle(
        'spring_compress',
        xOrigin - state.x0 * scaleX,
        blockY,
        (wx) => {
          state.x0 = clamp(Math.round(((xOrigin - wx) / scaleX) * 20) / 20, 0.10, 0.70);
          state.tLaunch = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, hint: 'Sıkışma x₀' }
      );
    },
    measure(state) {
      const epMax = 0.5 * state.k * state.x0 * state.x0;
      const fMax = state.k * state.x0;
      const { vMax, ep, ek } = this._springLaunch(state);
      return {
        metrics: [
          { label: 'En Büyük Kuvvet', value: fmt(fMax, 1), unit: 'N' },
          { label: 'Anlık Esneklik Enerjisi', value: fmt(ep, 2), unit: 'J', energyKind: 'eSpring', joules: ep },
          { label: 'Ayrılma Hızı', value: fmt(vMax, 2), unit: 'm/s' },
          { label: 'Anlık Kinetik Enerji', value: fmt(ek, 2), unit: 'J', energyKind: 'ek', joules: ek }
        ],
        headers: ['k (N/m)', 'x₀ (m)', 'F_max (N)', 'Eₚ,ilk (J)', 'v_max (m/s)', 'Eₚ (J)', 'Eₖ (J)'],
        row: [fmt(state.k, 0), fmt(state.x0, 2), fmt(fMax, 1), fmt(epMax, 2), fmt(vMax, 2), fmt(ep, 2), fmt(ek, 2)],
        plot: {
          title: 'Esneklik Enerjisi',
          xLabel: 'x₀ (m)',
          yLabel: 'Eₚ (J)',
          xMin: 0,
          xMax: 0.7,
          yMin: 0,
          yMax: Math.ceil(0.5 * state.k * 0.49 * 1.1),
          color: PALETTE.amber,
          curveFn: (xv) => 0.5 * state.k * xv * xv,
          point: { x: state.x0, y: epMax }
        }
      };
    }
  },

  // =========================================================================
  // 6. FİZ.12.2.4 — Sürtünme Kuvvetinin Yaptığı İş ve Isıl Kayıp
  // =========================================================================
  {
    code: 'FİZ.12.2.4',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    title: 'Sürtünme Kuvvetinin Yaptığı İş',
    skill: 'FBAB8 • Veri Analizi',
    outcome: 'Sürtünmeli bir yüzeyde durma mesafesini ve enerji değişimini ölçüm verileriyle inceler.',
    context: 'Yatay bir test pistinde farklı yükler ve başlangıç süratleriyle fren denemeleri yapıyorsun. Durma mesafesini hangi değişkenler etkileyebilir?',
    steps: [
      'Tahmin Et: Aynı yüzeyde aynı süratle harekete başlayan iki farklı kütle için nasıl bir durma mesafesi bekliyorsun?',
      'Gözle: İlk hız ve sürtünme katsayısını sabit tutup kütleyi değiştir; ardından ilk hızı iki katına çıkararak durma mesafesini ve ısıl kaybı kaydet.',
      'Açıkla: İki denemede durma mesafesi ve ısıl enerji için hangi sonuçları elde ettin? Kütle ile süratin etkilerini ayrı ayrı yorumla.'
    ],
    misconception: 'Kütle ve sürati aynı anda değiştirirsen hangi sonuçları yorumlamak zorlaşır?',
    boundary: 'Yatay yüzeyde kinetik sürtünme katsayısı μₖ sabit kabul edilmiştir; hava direnci ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Hız Vektörü' },
      { color: PALETTE.orange, label: 'Kinetik Sürtünme' },
      { color: PALETTE.red, label: 'Isıl Enerji' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: 2, max: 14, step: 0.5, default: 8.0, unit: 'm/s' },
      { id: 'muK', label: 'Sürtünme', min: 0.10, max: 0.80, step: 0.05, default: 0.30, unit: '' },
      { id: 'm', label: 'Kütle', min: 1, max: 10, step: 0.5, default: 4.0, unit: 'kg' }
    ],
    presets: [
      { label: 'Kuru Asfalt', values: { v0: 10.0, muK: 0.60, m: 4.0 } },
      { label: 'Islak Zemin', values: { v0: 10.0, muK: 0.25, m: 4.0 } },
      { label: 'Buzlu Yol', values: { v0: 8.0, muK: 0.10, m: 4.0 } }
    ],
    probe: {
      question: 'Islak zemin ayarında 10 m/s ilk süratle kaymaya başlayan cisim yaklaşık kaç metre sonra durur?',
      options: ['10,0 m', '20,0 m', '25,0 m', '40,0 m'],
      correct: 1,
      explanation: 'Islak zeminde μ = 0,25 için sürtünme ivmesi a = μ·g = 2,5 m/s² olur. Durma mesafesi x = v₀² / (2a) = 100 / 5 = 20,0 m bulunur.'
    },
    init(state) {
      state.tSlide = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.tSlide = 0;
      state.finished = false;
    },
    _frictionSlide(state) {
      const a = state.muK * CONST.g;
      const fk = state.m * a;
      const tStop = state.v0 / a;
      const dStop = state.v0 ** 2 / (2 * a);
      const tEff = Math.min(state.tSlide, tStop);
      const xPhys = state.v0 * tEff - 0.5 * a * tEff ** 2;
      const vCurr = Math.max(0, state.v0 - a * tEff);
      const ek0 = 0.5 * state.m * state.v0 ** 2;
      return { fk, tStop, dStop, xPhys, vCurr, ek0, ek: 0.5 * state.m * vCurr ** 2, eHeat: fk * xPhys };
    },
    update(state, dt) {
      const { tStop } = this._frictionSlide(state);
      state.tSlide = Math.min(tStop, state.tSlide + dt);
      if (state.tSlide >= tStop) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0.3, 10.8);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const { fk, dStop, xPhys, vCurr, ek0, ek, eHeat } = this._frictionSlide(state);
      const benchY = -1.25;
      const energyScale = Math.max(1, ek0);
      const heatRatio = clamp(eHeat / energyScale, 0, 1);

      lab.drawLabBench(benchY, -5.0, 5.0, { thickness: 0.36, ticks: false });

      // Material-coded friction track strip on benchtop reflecting μ_k (ice / wet / dry asphalt)
      const trL = lab.toScreen(-4.4, benchY + 0.11);
      const trR = lab.toScreen(4.4, benchY);
      const trW = trR.x - trL.x;
      const trH = Math.max(6, trR.y - trL.y);
      const isIce = state.muK <= 0.18;
      const isWet = !isIce && state.muK <= 0.42;
      const surfLabel = isIce ? 'Buzlu' : (isWet ? 'Islak' : 'Kuru');
      const surfAccent = isIce ? '#38bdf8' : (isWet ? '#94a3b8' : '#f59e0b');

      ctx.save();
      const sGrad = ctx.createLinearGradient(0, trL.y, 0, trL.y + trH);
      if (isIce) {
        sGrad.addColorStop(0, '#bae6fd');
        sGrad.addColorStop(0.45, '#38bdf8');
        sGrad.addColorStop(1, '#0284c7');
      } else if (isWet) {
        sGrad.addColorStop(0, '#64748b');
        sGrad.addColorStop(0.5, '#334155');
        sGrad.addColorStop(1, '#1e293b');
      } else {
        sGrad.addColorStop(0, '#57534e');
        sGrad.addColorStop(0.5, '#334155');
        sGrad.addColorStop(1, '#0f172a');
      }
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.roundRect(trL.x, trL.y, trW, trH, 2);
      ctx.fill();

      // Clip interior texture details to track strip
      ctx.save();
      ctx.beginPath();
      ctx.rect(trL.x, trL.y, trW, trH);
      ctx.clip();
      if (isIce) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        for (let i = 0; i < 14; i++) {
          const sx = trL.x + ((trW + 40) * i) / 14 - 20;
          ctx.beginPath();
          ctx.moveTo(sx, trL.y + trH);
          ctx.lineTo(sx + 10, trL.y);
          ctx.lineTo(sx + 17, trL.y);
          ctx.lineTo(sx + 7, trL.y + trH);
          ctx.closePath();
          ctx.fill();
        }
      } else if (isWet) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
        for (let i = 0; i < 11; i++) {
          const sx = trL.x + (trW * (i + 0.15)) / 11;
          const sw = 18 + ((i * 11) % 18);
          ctx.fillRect(sx, trL.y + 1.5, sw, Math.max(1.8, trH * 0.28));
        }
        const density = Math.round(16 + state.muK * 28);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
        ctx.lineWidth = 1;
        for (let i = 0; i < density; i++) {
          const sx = trL.x + (trW * i) / density;
          ctx.beginPath();
          ctx.moveTo(sx, trL.y + 2);
          ctx.lineTo(sx + 3, trL.y + trH - 1);
          ctx.stroke();
        }
      } else {
        const density = Math.round(22 + state.muK * 40);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
        ctx.lineWidth = 1.15;
        for (let i = 0; i < density; i++) {
          const sx = trL.x + (trW * i) / density;
          const midY = trL.y + trH * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, trL.y + 1);
          ctx.lineTo(sx + 2.8, midY);
          ctx.lineTo(sx, trL.y + trH - 1);
          ctx.stroke();
        }
        // Deterministic coarse aggregate granules
        for (let i = 0; i < 64; i++) {
          const gx = trL.x + ((i * 73 + 19) % 1000) * 0.001 * trW;
          const gy = trL.y + 1.5 + ((i * 37 + 7) % 100) * 0.01 * Math.max(2, trH - 3);
          ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(226, 232, 240, 0.26)';
          ctx.fillRect(gx, gy, 1.8, 1.4);
        }
      }
      ctx.restore();

      ctx.strokeStyle = lab._withAlpha(surfAccent, 0.65);
      ctx.lineWidth = 1;
      ctx.strokeRect(trL.x, trL.y, trW, trH);

      // Clamped brushed-metal end-rail brackets + brass bolts at -4.4 and +4.4
      [-4.4, 4.4].forEach((ex, i) => {
        const ep = lab.toScreen(ex, benchY + 0.13);
        const bw = 11;
        const bh = trH + 4;
        const bx0 = i === 0 ? ep.x - bw + 3 : ep.x - 3;
        const bGrad = ctx.createLinearGradient(0, ep.y, 0, ep.y + bh);
        bGrad.addColorStop(0, '#cbd5e1');
        bGrad.addColorStop(0.55, '#64748b');
        bGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = bGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(bx0, ep.y, bw, bh, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx0 + bw * 0.5, ep.y + bh * 0.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distance scale ticks along bench edge
      const dScale = 7.0 / Math.max(12, dStop * 1.18);
      const xStart = -3.7;
      const dMaxAxis = Math.ceil(7.4 / dScale);
      const stepM = dMaxAxis > 40 ? 10 : (dMaxAxis > 20 ? 5 : 2);
      ctx.strokeStyle = c.textMuted;
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      for (let dm = 0; dm <= dMaxAxis; dm += stepM) {
        const wx = xStart + dm * dScale;
        if (wx > 4.2) break;
        const tp = lab.toScreen(wx, benchY);
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y + 1);
        ctx.lineTo(tp.x, tp.y + 7);
        ctx.stroke();
        ctx.fillText(`${dm}m`, tp.x, tp.y + 17);
      }

      // Start-line electromagnetic launcher block at left edge
      const lnTL = lab.toScreen(-4.82, benchY + 0.68);
      const lnBR = lab.toScreen(-4.30, benchY + 0.09);
      const lnW = lnBR.x - lnTL.x;
      const lnH = lnBR.y - lnTL.y;
      const lnGrad = ctx.createLinearGradient(0, lnTL.y, 0, lnBR.y);
      lnGrad.addColorStop(0, '#64748b');
      lnGrad.addColorStop(0.45, '#334155');
      lnGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = lnGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(lnTL.x, lnTL.y, lnW, lnH, [4, 3, 1, 1]);
      ctx.fill();
      ctx.stroke();
      // Copper solenoid coil ribs inside launcher
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        const rx = lnTL.x + lnW * (0.28 + r * 0.22);
        ctx.beginPath();
        ctx.moveTo(rx, lnTL.y + 5);
        ctx.lineTo(rx, lnBR.y - 5);
        ctx.stroke();
      }
      // Plunger rod + glowing green trigger LED
      const midLnY = (lnTL.y + lnBR.y) * 0.5;
      const plungerEnd = lab.toScreen(-4.12, benchY + 0.38).x;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(lnBR.x, midLnY);
      ctx.lineTo(plungerEnd, midLnY);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(plungerEnd - 2, midLnY - 7, 4, 14);
      ctx.save();
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 7;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(lnTL.x + 7, lnTL.y + 7, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right cushioned rubber hazard stop bumper at x = 4.35
      const bmTL = lab.toScreen(4.32, benchY + 0.62);
      const bmBR = lab.toScreen(4.62, benchY + 0.09);
      const bmW = bmBR.x - bmTL.x;
      const bmH = bmBR.y - bmTL.y;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bmTL.x, bmTL.y, bmW, bmH, [3, 4, 1, 1]);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      for (let sy = bmTL.y - bmW; sy < bmBR.y + bmW; sy += 10) {
        ctx.beginPath();
        ctx.moveTo(bmTL.x - 2, sy);
        ctx.lineTo(bmBR.x + 2, sy + bmW);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(bmTL.x, bmTL.y, bmW, bmH, [3, 4, 1, 1]);
      ctx.stroke();
      // Left rubber pad face
      ctx.fillStyle = '#334155';
      ctx.fillRect(bmTL.x - 3.5, bmTL.y + 4, 3.5, bmH - 8);
      ctx.restore();

      const bx = xStart + xPhys * dScale;
      const xStopVis = xStart + dStop * dScale;
      const blockW = 0.88;
      const blockH = 0.66;
      const blockY = benchY + 0.09 + blockH / 2;

      // Live cyan traveled-distance span bar along bench rim
      if (bx > xStart + 0.04) {
        const spA = lab.toScreen(xStart, benchY + 0.015);
        const spB = lab.toScreen(bx, benchY + 0.015);
        ctx.save();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(spA.x, spA.y);
        ctx.lineTo(spB.x, spB.y);
        ctx.moveTo(spA.x, spA.y - 3.5);
        ctx.lineTo(spA.x, spA.y + 3.5);
        ctx.moveTo(spB.x, spB.y - 3.5);
        ctx.lineTo(spB.x, spB.y + 3.5);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing infrared thermal friction track + rising heat plumes + micro-sparks
      if (bx > xStart + 0.05) {
        const p1 = lab.toScreen(xStart, benchY + 0.06);
        const p2 = lab.toScreen(bx, benchY + 0.06);
        ctx.save();
        const heatFrac = clamp(eHeat / energyScale, 0.1, 1);
        const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.14)');
        grad.addColorStop(0.58, `rgba(249, 115, 22, ${0.48 + heatFrac * 0.42})`);
        grad.addColorStop(1, '#fef08a');
        ctx.save();
        ctx.shadowColor = `rgba(249, 115, 22, ${0.45 + heatFrac * 0.4})`;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();

        // Infrared contact glow ellipse beneath sliding block
        const cGlow = ctx.createRadialGradient(p2.x, p2.y, 2, p2.x, p2.y, 34);
        cGlow.addColorStop(0, `rgba(254, 240, 138, ${0.45 + heatFrac * 0.35})`);
        cGlow.addColorStop(0.45, `rgba(249, 115, 22, ${0.42 + heatFrac * 0.38})`);
        cGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = cGlow;
        ctx.beginPath();
        ctx.ellipse(p2.x, p2.y, 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle shimmering wavy thermal plumes rising from hot trail
        const nPlumes = Math.min(6, Math.max(1, Math.floor((bx - xStart) * 1.05)));
        ctx.lineWidth = 1.45;
        for (let k = 0; k < nPlumes; k++) {
          const fracK = (k + 0.5) / nPlumes;
          const px = lerp(xStart + 0.2, bx - 0.12, fracK);
          const pp = lab.toScreen(px, benchY + 0.11);
          const wave = Math.sin(state.tSlide * 7 + k * 1.7) * 4.5;
          const hPlume = 18 + fracK * 14;
          ctx.strokeStyle = `rgba(251, 146, 60, ${0.28 + fracK * 0.42})`;
          ctx.beginPath();
          ctx.moveTo(pp.x, pp.y);
          ctx.quadraticCurveTo(pp.x + wave, pp.y - hPlume * 0.5, pp.x - wave * 0.55, pp.y - hPlume);
          ctx.stroke();
        }

        // Micro-sparks kicking off rear contact edge during high-friction slide
        if (state.muK > 0.35 && vCurr > 1.2) {
          const rear = lab.toScreen(bx - blockW * 0.44, benchY + 0.10);
          const intensity = clamp(vCurr / 10, 0.3, 1);
          ctx.save();
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 6;
          for (let s = 0; s < 5; s++) {
            const phase = (state.tSlide * 5.2 + s * 0.21) % 1;
            const sx = rear.x - phase * (16 + s * 5.5) * intensity;
            const sy = rear.y - (phase * (14 + (s % 3) * 6) - phase * phase * 11) * intensity;
            ctx.strokeStyle = s % 2 === 0
              ? `rgba(254, 240, 138, ${(1 - phase) * 0.95})`
              : `rgba(251, 146, 60, ${(1 - phase) * 0.9})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 4.5, sy + 2.2);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // Grounded pedestal under stop-distance red laser beacon flag
      const sf1 = lab.toScreen(xStopVis, benchY + 0.08);
      const sf2 = lab.toScreen(xStopVis, benchY + 1.08);
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(sf1.x - 9, sf1.y - 3, 18, 6, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = PALETTE.red;
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(sf1.x, sf1.y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab._withAlpha(PALETTE.red, 0.88);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(sf1.x, sf1.y - 3);
      ctx.lineTo(sf2.x, sf2.y);
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(sf2.x, sf2.y);
      ctx.lineTo(sf2.x + 16, sf2.y + 5.5);
      ctx.lineTo(sf2.x, sf2.y + 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(sf2.x, sf2.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      lab.queueLabel(`d = ${fmt(dStop, 1)} m`, xStopVis, benchY - (lab.width < 520 ? 1.35 : 0.45), { color: PALETTE.red });

      // Soft contact shadow + trailing speed slip-lines behind sliding block
      ctx.save();
      const bFoot = lab.toScreen(bx, benchY + 0.10);
      const shRx = blockW * 0.60 * lab.scale;
      const bSh = ctx.createRadialGradient(bFoot.x, bFoot.y, 3, bFoot.x, bFoot.y, shRx);
      bSh.addColorStop(0, 'rgba(2, 6, 23, 0.44)');
      bSh.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = bSh;
      ctx.beginPath();
      ctx.ellipse(bFoot.x, bFoot.y, shRx, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (vCurr > 0.3) {
        const slipAlpha = clamp(vCurr / 12, 0.15, 0.62);
        const slipLen = clamp(vCurr * 3.8, 10, 42);
        ctx.strokeStyle = lab._withAlpha('#60a5fa', slipAlpha);
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        [-0.20, 0, 0.20].forEach((dy, idx) => {
          const sp = lab.toScreen(bx - blockW * 0.56, blockY + dy);
          const len = slipLen * (idx === 1 ? 1.0 : 0.68);
          ctx.beginPath();
          ctx.moveTo(sp.x - 2, sp.y);
          ctx.lineTo(sp.x - 2 - len, sp.y);
          ctx.stroke();
        });
      }
      ctx.restore();

      lab.drawBlock(bx, blockY, blockW, blockH, { color: PALETTE.blue, label: `${fmt(state.m, 1)}kg` });

      // Force & velocity vectors
      const fSc = 0.024;
      lab.drawVector(bx, blockY + blockH / 2, 0, clamp(state.m * CONST.g * fSc, 0.4, 1.25), { color: PALETTE.emerald, label: 'N' });
      lab.drawVector(bx, blockY - blockH / 2, 0, -clamp(state.m * CONST.g * fSc, 0.4, 1.25), { color: PALETTE.amber, label: 'G' });
      if (vCurr > 0.05) {
        lab.drawVector(bx - blockW / 2, benchY + 0.14, -clamp(fk * fSc, 0.35, 1.6), 0, { color: PALETTE.orange, label: 'f_k' });
        lab.drawVector(bx + blockW / 2, blockY, clamp(vCurr * 0.16, 0.3, 1.8), 0, { color: PALETTE.blue, label: 'v' });
      }

      drawWorkPanel(lab, -4.65, 3.16, -0.35, 0.89, 'Enerji dağılımı', [
        { label: 'Kinetik', value: `${fmt(ek, 0)} J`, fraction: ek / energyScale, color: '#60a5fa' },
        { label: 'Isıl', value: `${fmt(eHeat, 0)} J`, fraction: eHeat / energyScale, color: PALETTE.orange },
        { label: 'Toplam', value: `${fmt(ek0, 0)} J`, fraction: (ek + eHeat) / energyScale, color: PALETTE.emerald }
      ]);

      // Compact vertical thermal gauge / thermometer pill beside energy panel
      const thTL = lab.toScreen(-0.12, 3.16);
      const thBR = lab.toScreen(0.56, 0.89);
      const thW = Math.max(24, thBR.x - thTL.x);
      const thH = thBR.y - thTL.y;
      const thCx = thTL.x + thW * 0.5;
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(248, 250, 252, 0.92)';
      ctx.strokeStyle = lab._withAlpha(PALETTE.orange, 0.48);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(thTL.x, thTL.y, thW, thH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Isı', thCx, thTL.y + 12, thW - 6);

      const tubeW = clamp(thW * 0.24, 6, 11);
      const bulbR = tubeW * 0.92;
      const tubeTop = thTL.y + 23;
      const bulbY = thBR.y - 24;
      const tubeBot = bulbY - bulbR * 0.55;
      const tubeH = Math.max(18, tubeBot - tubeTop);

      ctx.fillStyle = lab.isDark ? '#0b1220' : '#e2e8f0';
      ctx.strokeStyle = lab.isDark ? '#475569' : '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(thCx - tubeW * 0.5, tubeTop, tubeW, tubeH + bulbR * 0.4, tubeW * 0.5);
      ctx.fill();
      ctx.stroke();

      const fillH = Math.max(2, tubeH * heatRatio);
      const tGrad = ctx.createLinearGradient(0, bulbY, 0, tubeTop);
      tGrad.addColorStop(0, '#dc2626');
      tGrad.addColorStop(0.55, '#f97316');
      tGrad.addColorStop(1, '#fbbf24');
      ctx.save();
      if (heatRatio > 0.08) {
        ctx.shadowColor = lab._withAlpha(PALETTE.orange, 0.65);
        ctx.shadowBlur = 7;
      }
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.roundRect(thCx - tubeW * 0.34, tubeBot - fillH, tubeW * 0.68, fillH + bulbR * 0.5, tubeW * 0.34);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(thCx, bulbY, bulbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Thermometer specular glint & quartile tick marks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.arc(thCx - bulbR * 0.3, bulbY - bulbR * 0.3, bulbR * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.textMuted;
      ctx.lineWidth = 0.9;
      for (let q = 0; q <= 4; q++) {
        const ty = lerp(tubeBot, tubeTop, q / 4);
        ctx.beginPath();
        ctx.moveTo(thCx + tubeW * 0.5 + 2, ty);
        ctx.lineTo(thCx + tubeW * 0.5 + (q % 2 === 0 ? 5.5 : 3.5), ty);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.orange;
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillText(`%${fmt(heatRatio * 100, 0)}`, thCx, thBR.y - 9, thW - 4);

      // Compact surface tag pill tucked beneath speedometer
      const stTL = lab.toScreen(2.55, 0.34);
      const stBR = lab.toScreen(4.92, -0.06);
      const stW = stBR.x - stTL.x;
      const stH = Math.max(18, stBR.y - stTL.y);
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = lab._withAlpha(surfAccent, 0.62);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(stTL.x, stTL.y, stW, stH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = surfAccent;
      ctx.beginPath();
      ctx.arc(stTL.x + 9, stTL.y + stH * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${surfLabel} · μₖ = ${fmt(state.muK, 2)}`, stTL.x + stW * 0.5 + 4, stTL.y + stH * 0.5, stW - 18);
      ctx.restore();

      // Live analog speedometer in upper-right clear zone
      lab.drawAnalogGauge(3.75, 1.35, 0.76, vCurr, 14, 'v', 'm/s', PALETTE.blue, false);
      lab.registerScrubHandle(
        'slide_v0',
        3.75,
        1.35,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.v0;
          state.v0 = clamp(Math.round((base + dxPx / 16) * 2) / 2, 2.0, 14.0);
          state.tSlide = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'x', hint: '⇄ İlk hız v₀', getValue: () => state.v0 }
      );
      lab.registerScrubHandle(
        'slide_muk',
        0,
        benchY - 0.18,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.muK;
          state.muK = clamp(Math.round((base + dxPx / 150) * 20) / 20, 0.1, 0.8);
          state.tSlide = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Sürtünme μₖ', getValue: () => state.muK }
      );
    },
    measure(state) {
      const { fk, dStop, xPhys, vCurr, eHeat } = this._frictionSlide(state);
      return {
        metrics: [
          { label: 'Sürtünme fₖ', value: fmt(fk, 1), unit: 'N' },
          { label: 'Durma Mesafesi d', value: fmt(dStop, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(vCurr, 2), unit: 'm/s' },
          { label: 'Sürtünme İşi Wₛ', value: fmt(-eHeat, 1), unit: 'J' },
          { label: 'Isıl Kayıp E_ısı', value: fmt(eHeat, 1), unit: 'J', energyKind: 'eHeat', joules: eHeat }
        ],
        headers: ['v₀ (m/s)', 'μₖ', 'fₖ (N)', 'd_duruş (m)', 'Alınan Yol (m)', 'Wₛ (J)'],
        row: [fmt(state.v0, 1), fmt(state.muK, 2), fmt(fk, 1), fmt(dStop, 2), fmt(xPhys, 2), fmt(-eHeat, 1)],
        plot: {
          title: 'Durma Mesafesi',
          xLabel: 'v₀ (m/s)',
          yLabel: 'Mesafe (m)',
          xMin: 0,
          xMax: 14,
          yMin: 0,
          yMax: Math.ceil((196 / (2 * state.muK * CONST.g)) * 1.1),
          color: PALETTE.orange,
          curveFn: (vv) => (vv * vv) / (2 * state.muK * CONST.g),
          point: { x: state.v0, y: dStop }
        }
      };
    }
  },

  // =========================================================================
  // 7. FİZ.12.2.6 — Mekanik Sistemlerin Verimi: Eğik Düzlem ve Palanga
  // =========================================================================
  {
    code: 'FİZ.12.2.6',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    title: 'Mekanik Sistemlerin Verimi',
    skill: 'FBAB12 • Kanıt Değerlendirme',
    outcome: 'Eğik düzlem ve palanga sistemlerinde mekanik avantajı ve enerji verimini sürtünme kayıplarına bağlı olarak analiz eder.',
    context: 'Basit makineler kuvvetten kazanç sağlasa da yoldan kayıp verir; gerçek makinelerde sürtünme nedeniyle verim her zaman %100’ün altındadır.',
    steps: [
      'Tahmin Et: Bir basit makineyle daha küçük kuvvet uygulamak yapılan işten kazanç sağlar mı? Sürtünme sıfır olduğunda verim kaç olur?',
      'Gözle: Eğik düzlem ve palanga modlarında sürtünme katsayısı, açı ve ip sayısını değiştirerek giriş işi, çıkış işi ve verimi karşılaştır.',
      'Açıkla: Kuvvet kazancı ile yol kaybı arasındaki dengeyi ve sürtünmenin makine verimini neden %100’ün altına düşürdüğünü açıkla.'
    ],
    misconception: 'Basit makinelerin işten veya enerjiden kazanç sağladığı düşünülür; oysa ideal bir makinede dahi alınan iş harcanan işi geçemez (η ≤ %100).',
    boundary: 'Yük sabit hızla kaldırılır (ΔEₖ = 0); alınan faydalı iş yükün kazandığı potansiyel enerji, harcanan iş ise çekme kuvvetinin yaptığı iş olarak hesaplanır.',
    legend: [
      { color: PALETTE.red, label: 'Çekme Kuvveti' },
      { color: PALETTE.amber, label: 'Yük Ağırlığı' },
      { color: PALETTE.emerald, label: 'Verim Göstergesi' }
    ],
    controls: [
      {
        id: 'system',
        type: 'select',
        label: 'Basit Makine',
        default: 'incline',
        options: [
          { value: 'incline', label: 'Eğik Düzlem' },
          { value: 'pulley', label: 'Palanga Sistemi' }
        ]
      },
      { id: 'm', label: 'Yük Kütlesi', min: 2, max: 20, step: 1, default: 10, unit: 'kg' },
      { id: 'theta', label: 'Eğim Açısı', min: 15, max: 60, step: 1, default: 30, unit: '°', visibleWhen: (st) => st.system === 'incline' },
      { id: 'mu', label: 'Sürtünme', min: 0.0, max: 0.40, step: 0.01, default: 0.15, unit: '' },
      { id: 'nRopes', integer: true, label: 'İp Sayısı', min: 2, max: 6, step: 1, default: 4, unit: '', visibleWhen: (st) => st.system === 'pulley' }
    ],
    presets: [
      { label: 'İdeal Eğik Düzlem', values: { system: 'incline', m: 10, theta: 30, mu: 0.0, nRopes: 4 } },
      { label: 'Sürtünmeli Rampa', values: { system: 'incline', m: 12, theta: 25, mu: 0.20, nRopes: 4 } },
      { label: '4 İpli Palanga', values: { system: 'pulley', m: 16, theta: 30, mu: 0.12, nRopes: 4 } }
    ],
    probe: {
      question: '30° eğimli bir eğik düzlemde 100 N ağırlığındaki bir yük sabit hızla çekiliyor. Uygulanan kuvvet F = 62,5 N ise sistemin verimi yüzde kaçtır?',
      options: ['%80', '%100', '%50', '%62,5'],
      correct: 0,
      explanation: 'Alınan yararlı iş yükün yükseltilmesine harcanan potansiyel enerjidir (50·L), harcanan iş ise uygulanan kuvvetin yaptığı iştir (62,5·L); oranları %80 verim verir.'
    },
    init(state) {
      state.phase = 0;
      state.finished = false;
    },
    onControlChange(state) {
      state.phase = 0;
      state.finished = false;
    },
    update(state, dt) {
      state.phase = Math.min(1.0, state.phase + dt * 0.45);
      if (state.phase >= 1.0) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0.25, 0.25, 11.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const G = state.m * CONST.g;
      let eta = 1.0;
      let Fapp = G;
      let wOut = 1;
      let wIn = 1;
      let ima = 1;

      if (state.system === 'incline') {
        const rad = deg2rad(state.theta);
        const L = 4.4;
        const dx = L * Math.cos(rad);
        const dy = L * Math.sin(rad);
        const x0 = -3.8;
        const y0 = -1.85;
        const x1 = x0 + dx;
        const y1 = y0 + dy;

        Fapp = G * (Math.sin(rad) + state.mu * Math.cos(rad));
        wOut = G * (4.0 * Math.sin(rad));
        wIn = Fapp * 4.0;
        eta = wOut / Math.max(1e-4, wIn);
        ima = 1 / Math.max(1e-4, Math.sin(rad));

        lab.drawLabBench(y0, -5.0, 5.4, { thickness: 0.34, ticks: true, material: 'steel' });

        // Machined aluminum incline ramp truss with drop shadow, cross-webbing & rivets
        const p0 = lab.toScreen(x0, y0);
        const p1 = lab.toScreen(x1, y1);
        const p2 = lab.toScreen(x1, y0);
        ctx.save();
        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.36)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 5;
        const rampGrad = ctx.createLinearGradient(p0.x, p1.y, p2.x, p2.y);
        rampGrad.addColorStop(0, lab.isDark ? '#3b4c63' : '#dbe3ee');
        rampGrad.addColorStop(0.55, lab.isDark ? '#1e293b' : '#b4c2d4');
        rampGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#8fa2b8');
        ctx.fillStyle = rampGrad;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Recessed triangular truss interior + vertical & diagonal cross-struts + brass rivets
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x + 12, p0.y - 3);
        ctx.lineTo(p1.x - 5, p1.y + 6);
        ctx.lineTo(p2.x - 5, p2.y - 3);
        ctx.closePath();
        ctx.fillStyle = lab.isDark ? 'rgba(9, 14, 28, 0.44)' : 'rgba(51, 65, 85, 0.14)';
        ctx.fill();
        ctx.clip();

        const nodes = [0.28, 0.56, 0.80].map((frac) => ({
          top: lab.toScreen(lerp(x0, x1, frac), lerp(y0, y1, frac)),
          bot: lab.toScreen(lerp(x0, x1, frac), y0)
        }));
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(51, 65, 85, 0.34)';
        ctx.lineWidth = 2;
        nodes.forEach((nd, i) => {
          ctx.beginPath();
          ctx.moveTo(nd.top.x, nd.top.y);
          ctx.lineTo(nd.bot.x, nd.bot.y);
          ctx.stroke();
          if (i < nodes.length - 1) {
            const nx = nodes[i + 1];
            ctx.beginPath();
            ctx.moveTo(nd.bot.x, nd.bot.y);
            ctx.lineTo(nx.top.x, nx.top.y);
            ctx.moveTo(nd.top.x, nd.top.y);
            ctx.lineTo(nx.bot.x, nx.bot.y);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(nd.bot.x, nd.bot.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        });
        ctx.restore();

        // Brass gusset rivets along vertical truss stations
        [0.28, 0.56, 0.80].forEach((frac) => {
          const rt = lab.toScreen(lerp(x0, x1, frac), lerp(y0, y1, frac));
          const rb = lab.toScreen(lerp(x0, x1, frac), y0);
          [rt.y + 6, rb.y - 5].forEach((ry) => {
            if (ry < rb.y - 1 && ry > rt.y + 1) {
              ctx.fillStyle = '#f59e0b';
              ctx.strokeStyle = '#78350f';
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.arc(rt.x, ry, 2, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          });
        });

        ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.closePath();
        ctx.stroke();

        // Threaded vertical steel elevation jack column under right edge
        const jackX = p2.x - 1;
        const jackW = 10;
        const jackTop = p1.y + 6;
        const jackBot = p2.y - 5;
        if (jackBot - jackTop > 12) {
          const jackGrad = ctx.createLinearGradient(jackX - jackW * 0.5, 0, jackX + jackW * 0.5, 0);
          jackGrad.addColorStop(0, '#334155');
          jackGrad.addColorStop(0.42, '#e2e8f0');
          jackGrad.addColorStop(0.75, '#64748b');
          jackGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = jackGrad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1;
          ctx.fillRect(jackX - jackW * 0.5, jackTop, jackW, jackBot - jackTop);
          ctx.strokeRect(jackX - jackW * 0.5, jackTop, jackW, jackBot - jackTop);
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
          ctx.lineWidth = 0.9;
          for (let ty = jackTop + 4; ty < jackBot - 3; ty += 4.5) {
            ctx.beginPath();
            ctx.moveTo(jackX - jackW * 0.48, ty);
            ctx.lineTo(jackX + jackW * 0.48, ty + 1.4);
            ctx.stroke();
          }
          // Knurled brass locking collar nut
          const collarY = lerp(jackTop, jackBot, 0.62);
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(jackX - jackW * 0.85, collarY - 4, jackW * 1.7, 8, 2);
          ctx.fill();
          ctx.stroke();
        }
        // Bolted jack base plate
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(jackX - 13, p2.y - 5, 26, 5, [2, 2, 0, 0]);
        ctx.fill();
        ctx.stroke();
        [jackX - 9, jackX + 9].forEach((bxBolt) => {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(bxBolt, p2.y - 2.5, 1.7, 0, Math.PI * 2);
          ctx.fill();
        });

        // Metallic inclined friction track rail with micro-grip roughness ticks
        const railGrad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
        if (state.mu > 0.01) {
          railGrad.addColorStop(0, '#b45309');
          railGrad.addColorStop(0.5, '#f59e0b');
          railGrad.addColorStop(1, '#fbbf24');
        } else {
          railGrad.addColorStop(0, '#0284c7');
          railGrad.addColorStop(0.5, '#06b6d4');
          railGrad.addColorStop(1, '#67e8f9');
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        const u = 0.14 + state.phase * 0.66;
        if (state.mu > 0.015) {
          const nTeeth = Math.round(10 + state.mu * 34);
          const nx = Math.sin(rad) * 3.5;
          const ny = Math.cos(rad) * 3.5;
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.58)';
          ctx.lineWidth = 1.1;
          for (let i = 1; i < nTeeth; i++) {
            const f = i / nTeeth;
            const tx = lerp(p0.x, p1.x, f);
            const ty = lerp(p0.y, p1.y, f);
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx - nx, ty - ny);
            ctx.stroke();
          }
          // Glowing orange thermal friction streak behind ascending block
          if (state.phase > 0.02) {
            const fStart = lab.toScreen(lerp(x0, x1, 0.08), lerp(y0, y1, 0.08));
            const fEnd = lab.toScreen(lerp(x0, x1, u), lerp(y0, y1, u));
            const fGrad = ctx.createLinearGradient(fStart.x, fStart.y, fEnd.x, fEnd.y);
            fGrad.addColorStop(0, 'rgba(249, 115, 22, 0.08)');
            fGrad.addColorStop(0.7, 'rgba(249, 115, 22, 0.68)');
            fGrad.addColorStop(1, '#fef08a');
            ctx.save();
            ctx.shadowColor = PALETTE.orange;
            ctx.shadowBlur = 8;
            ctx.strokeStyle = fGrad;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(fStart.x, fStart.y);
            ctx.lineTo(fEnd.x, fEnd.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Bolted brass hinge pivot shoe at (x0, y0)
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(p0.x - 12, p0.y - 4, 22, 6, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(p0.x, p0.y - 1, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(p0.x - 1.3, p0.y - 2.3, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Top pulley clevis bracket anchored rigidly at (x1, y1)
        const pulX = x1 - Math.sin(rad) * 0.28;
        const pulY = y1 + Math.cos(rad) * 0.28;
        const pPul = lab.toScreen(pulX, pulY);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(pPul.x, pPul.y);
        ctx.stroke();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Height dimension bracket h on right side of ramp with arrowhead tips
        const dimX = x1 + 0.35;
        const dBot = lab.toScreen(dimX, y0);
        const dTop = lab.toScreen(dimX, y1);
        ctx.strokeStyle = PALETTE.cyan;
        ctx.fillStyle = PALETTE.cyan;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(dBot.x, dBot.y - 5); ctx.lineTo(dTop.x, dTop.y + 5);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(dBot.x - 6, dBot.y); ctx.lineTo(dBot.x + 6, dBot.y);
        ctx.moveTo(dTop.x - 6, dTop.y); ctx.lineTo(dTop.x + 6, dTop.y);
        ctx.stroke();
        // Top & bottom filled arrowheads
        ctx.beginPath();
        ctx.moveTo(dTop.x, dTop.y);
        ctx.lineTo(dTop.x - 3.5, dTop.y + 7);
        ctx.lineTo(dTop.x + 3.5, dTop.y + 7);
        ctx.closePath();
        ctx.moveTo(dBot.x, dBot.y);
        ctx.lineTo(dBot.x - 3.5, dBot.y - 7);
        ctx.lineTo(dBot.x + 3.5, dBot.y - 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        lab.drawAngleArc(x0, y0, 0.8, 0, rad, 'θ', PALETTE.amber);

        const mScale = clamp(Math.cbrt((state.m || 10) / 10), 0.72, 1.38);
        const blkW = 0.76 * mScale;
        const blkH = 0.56 * mScale;
        const bx = lerp(x0, x1, u) - Math.sin(rad) * (blkH * 0.5);
        const by = lerp(y0, y1, u) + Math.cos(rad) * (blkH * 0.5);
        lab.drawCord(bx, by, pulX, pulY, PALETTE.red);
        lab.drawPulley(pulX, pulY, 0.26, state.phase * 8);
        const pBlk = lab.toScreen(bx, by);
        const crateDrawn = drawSimSprite(ctx, 'wooden_crate', pBlk.x, pBlk.y, blkW * lab.scale * 1.06, {
          maxH: blkH * lab.scale * 1.08,
          anchorY: 'center',
          angle: -rad,
          shadow: true,
          shadowBlur: 8,
          shadowOffsetY: 4
        });
        if (!crateDrawn) {
          lab.drawBlock(bx, by, blkW, blkH, { color: PALETTE.blue, angleRad: rad, label: `${fmt(state.m, 0)}kg` });
        } else {
          ctx.save();
          ctx.translate(pBlk.x, pBlk.y);
          ctx.rotate(-rad);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath();
          ctx.roundRect(-20, -9, 40, 18, 4);
          ctx.fill();
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${fmt(state.m, 0)} kg`, 0, 0.5);
          ctx.restore();
        }

        // Force vectors
        lab.drawVector(bx, by, Math.cos(rad) * 1.25, Math.sin(rad) * 1.25, { color: PALETTE.red, label: 'F' });
        lab.drawVector(bx, by, 0, -1.15, { color: PALETTE.amber, label: 'G' });
        if (state.mu > 0.005) {
          lab.drawVector(bx, by, -Math.cos(rad) * 0.78, -Math.sin(rad) * 0.78, { color: PALETTE.orange, label: 'f_k' });
        }
        lab.queueLabel(`h = ${fmt(4.0 * Math.sin(rad), 2)} m`, dimX + 0.65, (y0 + y1) * 0.5, { color: PALETTE.cyan });
      } else {
        // Studio Overhead Gantry & Multi-Sheave Palanga System
        const n = Math.round(state.nRopes);
        Fapp = (G / n) * (1 + 0.5 * state.mu * n);
        wOut = G * 1.5;
        wIn = Fapp * (n * 1.5);
        eta = wOut / Math.max(1e-4, wIn);
        ima = n;

        lab.drawLabBench(-2.35, -5.0, 5.4, { thickness: 0.32, ticks: false });

        const cL = lab.toScreen(-3.9, 2.55);
        const cR = lab.toScreen(1.3, 2.30);
        const pColB = lab.toScreen(-3.75, -2.35);
        const beamH = cR.y - cL.y;
        const beamW = cR.x - cL.x;
        const colW = 14;
        const lift = state.phase * 0.85;
        const topY = 1.65;
        const botY = -0.35 + lift;
        const xPulley = -1.65;

        ctx.save();
        // Diagonal corner knee-brace with gusset rivets
        const kbTop = lab.toScreen(-2.95, 2.30);
        const kbBot = lab.toScreen(-3.75, 1.50);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 7;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(kbBot.x + colW * 0.35, kbBot.y);
        ctx.lineTo(kbTop.x, kbTop.y - 1);
        ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(kbBot.x + colW * 0.35 - 1.5, kbBot.y - 1.5);
        ctx.lineTo(kbTop.x - 1.5, kbTop.y - 1.5);
        ctx.stroke();

        // Shaded vertical metallic gantry support column with recessed center flute
        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.32)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 3;
        const colGrad = ctx.createLinearGradient(pColB.x - colW * 0.5, 0, pColB.x + colW * 0.5, 0);
        colGrad.addColorStop(0, '#1e293b');
        colGrad.addColorStop(0.32, '#94a3b8');
        colGrad.addColorStop(0.55, '#475569');
        colGrad.addColorStop(0.85, '#64748b');
        colGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = colGrad;
        ctx.fillRect(pColB.x - colW * 0.5, cR.y, colW, pColB.y - cR.y - 6);
        ctx.restore();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(pColB.x - colW * 0.5, cR.y, colW, pColB.y - cR.y - 6);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(pColB.x - 2.2, cR.y + 4, 4.4, pColB.y - cR.y - 14);

        // Bolted flanged base plate with brass anchor bolts
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(pColB.x - 20, pColB.y - 7, 40, 7, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        [-14, 14].forEach((ox) => {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(pColB.x + ox, pColB.y - 3.5, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Shadowed flanged overhead I-beam with bevel lip, rivets & brass end-cap
        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.36)';
        ctx.shadowBlur = 9;
        ctx.shadowOffsetY = 4;
        const beamGrad = ctx.createLinearGradient(0, cL.y, 0, cR.y);
        beamGrad.addColorStop(0, '#f1f5f9');
        beamGrad.addColorStop(0.22, '#94a3b8');
        beamGrad.addColorStop(0.52, '#334155');
        beamGrad.addColorStop(0.82, '#94a3b8');
        beamGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.roundRect(cL.x, cL.y, beamW, beamH, 3);
        ctx.fill();
        ctx.restore();
        const webPad = Math.max(3, beamH * 0.26);
        if (beamH - webPad * 2 > 3) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
          ctx.fillRect(cL.x + 5, cL.y + webPad, beamW - 12, beamH - webPad * 2);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cL.x + 2, cL.y + 1);
        ctx.lineTo(cR.x - 5, cL.y + 1);
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cL.x, cL.y, beamW, beamH, 3);
        ctx.stroke();
        // Spaced flange rivets & brass end-cap
        for (let i = 1; i <= 7; i++) {
          const rx = lerp(cL.x + 12, cR.x - 14, i / 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(rx, cL.y + beamH * 0.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cR.x - 4, cL.y - 1, 6, beamH + 2, [0, 3, 3, 0]);
        ctx.fill();
        ctx.stroke();

        // Bolted ceiling hanger clamp bracket above upper pulley
        const hang = lab.toScreen(xPulley, 2.30);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hang.x - 15, cL.y - 2, 30, beamH + 7, 3);
        ctx.fill();
        ctx.stroke();
        [-9, 9].forEach((ox) => {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(hang.x + ox, hang.y + 2, 2, 0, Math.PI * 2);
          ctx.fill();
        });

        // Vertical lift-height guide ruler bar at x = -3.08
        const rTop = lab.toScreen(-3.08, -0.35);
        const rBot = lab.toScreen(-3.08, -1.50);
        const rCurr = lab.toScreen(-3.08, -1.50 + lift);
        const rH = rBot.y - rTop.y;
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(226, 232, 240, 0.85)';
        ctx.strokeStyle = lab.isDark ? '#475569' : '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(rTop.x - 3.5, rTop.y, 7, rH, 3);
        ctx.fill();
        ctx.stroke();
        const progH = Math.max(2, rBot.y - rCurr.y);
        ctx.save();
        ctx.shadowColor = lab._withAlpha(PALETTE.cyan, 0.55);
        ctx.shadowBlur = 5;
        ctx.fillStyle = PALETTE.cyan;
        ctx.beginPath();
        ctx.roundRect(rTop.x - 2.2, rCurr.y, 4.4, progH, 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = c.textMuted;
        ctx.lineWidth = 0.9;
        for (let t = 0; t <= 6; t++) {
          const ty = lerp(rBot.y, rTop.y, t / 6);
          ctx.beginPath();
          ctx.moveTo(rTop.x - 8, ty);
          ctx.lineTo(rTop.x - 4, ty);
          ctx.stroke();
        }
        // Live pointer caret
        ctx.fillStyle = PALETTE.cyan;
        ctx.beginPath();
        ctx.moveTo(rTop.x + 4, rCurr.y);
        ctx.lineTo(rTop.x + 11, rCurr.y - 4);
        ctx.lineTo(rTop.x + 11, rCurr.y + 4);
        ctx.closePath();
        ctx.fill();

        // Radial orange bearing-friction glow behind upper pulley when μ > 0.05
        const pTopSc = lab.toScreen(xPulley, topY);
        const pBotSc = lab.toScreen(xPulley, botY);
        if (state.mu > 0.05) {
          const glowR = 0.62 * lab.scale;
          const bAlpha = clamp((state.mu - 0.05) * 2.2, 0.14, 0.62);
          ctx.save();
          ctx.shadowColor = lab._withAlpha(PALETTE.orange, bAlpha);
          ctx.shadowBlur = 12;
          const bGlow = ctx.createRadialGradient(pTopSc.x, pTopSc.y, 3, pTopSc.x, pTopSc.y, glowR);
          bGlow.addColorStop(0, lab._withAlpha('#fef08a', bAlpha));
          bGlow.addColorStop(0.45, lab._withAlpha(PALETTE.orange, bAlpha * 0.8));
          bGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = bGlow;
          ctx.beginPath();
          ctx.arc(pTopSc.x, pTopSc.y, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // Distinct multi-strand braided hoist ropes
        for (let i = 0; i < n; i++) {
          const rx = xPulley - 0.36 + (i / Math.max(1, n - 1)) * 0.72;
          lab.drawCord(rx, topY, rx, botY, PALETTE.cyan);
        }
        // Effort pull cord + inline dynamometer badge
        const effX = xPulley + 1.25;
        const effY = topY - 1.45 - lift * 0.45;
        lab.drawCord(xPulley + 0.40, topY, effX, effY, PALETTE.red);

        // Fixed upper & movable lower pulley housings
        lab.drawCord(xPulley, 2.30, xPulley, topY, '#94a3b8');
        lab.drawPulley(xPulley, topY, 0.42, state.phase * 6);
        lab.drawPulley(xPulley, botY, 0.42, -state.phase * 6);

        // Vertical steel pulley yoke straps + brass axle bosses
        ctx.save();
        const drawYoke = (pt, dirY) => {
          const endY = pt.y + dirY * 0.56 * lab.scale;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(pt.x - 4.5, pt.y);
          ctx.lineTo(pt.x - 4.5, endY);
          ctx.moveTo(pt.x + 4.5, pt.y);
          ctx.lineTo(pt.x + 4.5, endY);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        };
        drawYoke(pTopSc, -1);
        drawYoke(pBotSc, 1);
        ctx.restore();

        // Load block hanging from lower pulley (size scaled with mass)
        const mScaleP = clamp(Math.cbrt((state.m || 10) / 10), 0.74, 1.35);
        const loadW = 0.92 * mScaleP;
        const loadH = 0.66 * mScaleP;
        lab.drawCord(xPulley, botY - 0.42, xPulley, botY - 0.82, '#94a3b8');
        const pLoad = lab.toScreen(xPulley, botY - 0.82 - loadH * 0.5);
        const loadCrateDrawn = drawSimSprite(ctx, 'wooden_crate', pLoad.x, pLoad.y, loadW * lab.scale * 1.04, {
          maxH: loadH * lab.scale * 1.06,
          anchorY: 'center',
          shadow: true,
          shadowBlur: 9,
          shadowOffsetY: 4
        });
        if (!loadCrateDrawn) {
          lab.drawBlock(xPulley, botY - 0.82 - loadH * 0.5, loadW, loadH, { color: PALETTE.blue, label: `${fmt(state.m, 0)}kg` });
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath();
          ctx.roundRect(pLoad.x - 22, pLoad.y - 9, 44, 18, 4);
          ctx.fill();
          ctx.font = '700 10.5px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fef3c7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${fmt(state.m, 0)} kg`, pLoad.x, pLoad.y + 0.5);
          ctx.restore();
        }

        lab.drawVector(xPulley, botY - 0.82 - loadH - 0.04, 0, -0.82, { color: PALETTE.amber, label: 'G' });
        lab.drawVector(effX, effY, 0.35, -0.82, { color: PALETTE.red, label: `F=${fmt(Fapp, 0)}N` });
        lab.queueLabel(`${n} Taşıyıcı İp`, xPulley - 1.25, (topY + botY) * 0.5, { color: PALETTE.cyan });
      }

      const wLoss = Math.max(0, wIn - wOut);
      const energyScale = Math.max(1, wIn);
      const ama = G / Math.max(1e-4, Fapp);
      drawWorkPanel(lab, 1.43, 2.65, 5.54, -0.53, 'İş ve verim', [
        { label: 'Verim', value: `%${fmt(eta * 100, 1)}`, fraction: eta, color: PALETTE.emerald },
        { label: 'Yararlı iş', value: `${fmt(wOut, 0)} J`, fraction: wOut / energyScale, color: PALETTE.cyan },
        { label: 'Kayıp', value: `${fmt(wLoss, 0)} J`, fraction: wLoss / energyScale, color: PALETTE.orange }
      ]);

      // Compact accent-striped mechanical advantage summary bar beneath panel
      const sumTL = lab.toScreen(1.43, -0.76);
      const sumBR = lab.toScreen(5.54, -1.44);
      const sumW = sumBR.x - sumTL.x;
      const sumH = Math.max(22, sumBR.y - sumTL.y);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(248, 250, 252, 0.92)';
      ctx.strokeStyle = lab._withAlpha(PALETTE.emerald, 0.52);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(sumTL.x, sumTL.y, sumW, sumH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.roundRect(sumTL.x, sumTL.y, 4, sumH, [7, 0, 0, 7]);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `İKA ${fmt(ima, 2)} · GKA ${fmt(ama, 2)} · F = ${fmt(Fapp, 0)} N`,
        sumTL.x + sumW * 0.5 + 2,
        sumTL.y + sumH * 0.5,
        sumW - 16
      );
      ctx.restore();
      if (state.system === 'incline') {
        const radH = (state.theta * Math.PI) / 180;
        lab.registerHandle(
          'eff_theta',
          -3.8 + 4.4 * Math.cos(radH),
          -1.85 + 4.4 * Math.sin(radH),
          (wx, wy) => {
            state.theta = clamp(Math.round((Math.atan2(Math.max(0.2, wy + 1.85), Math.max(0.5, wx + 3.8)) * 180) / Math.PI), 15, 60);
            state.syncUI?.();
          },
          { radius: 18, color: PALETTE.amber, hint: 'Eğim açısı θ' }
        );
      } else {
        lab.registerScrubHandle(
          'eff_mass',
          -1.8,
          -0.4,
          (_dxPx, dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : state.m;
            state.m = clamp(Math.round(base - dyPx / 10), 2, 20);
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.blue, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => state.m }
        );
      }
    },
    measure(state) {
      const G = state.m * CONST.g;
      let ima, ama, Fapp, eta, wIn, wOut;
      if (state.system === 'incline') {
        const rad = deg2rad(state.theta);
        const L = 4.0;
        const h = L * Math.sin(rad);
        Fapp = G * (Math.sin(rad) + state.mu * Math.cos(rad));
        wOut = G * h;
        wIn = Fapp * L;
        eta = wOut / wIn;
        ima = 1 / Math.sin(rad);
        ama = G / Fapp;
      } else {
        const n = Math.round(state.nRopes);
        const h = 1.5;
        Fapp = (G / n) * (1 + 0.5 * state.mu * n);
        wOut = G * h;
        wIn = Fapp * (n * h);
        eta = wOut / wIn;
        ima = n;
        ama = G / Fapp;
      }
      return {
        metrics: [
          { label: 'Verim (η)', value: fmt(eta * 100, 1), unit: '%' },
          { label: 'Çekme Kuvveti', value: fmt(Fapp, 1), unit: 'N' },
          { label: 'Gerçek Kazanç', value: fmt(ama, 2), unit: '' },
          { label: 'İdeal Kazanç', value: fmt(ima, 2), unit: '' }
        ],
        headers: ['Sistem', 'μ', 'F (N)', 'GMA', 'η (%)'],
        row: [state.system === 'incline' ? 'Eğik Düzlem' : 'Palanga', fmt(state.mu, 2), fmt(Fapp, 1), fmt(ama, 2), fmt(eta * 100, 1)],
        plot: {
          title: 'Sürtünmeye Bağlı Verim',
          xLabel: 'μ',
          yLabel: 'Verim (%)',
          xMin: 0,
          xMax: 0.4,
          yMin: 0,
          yMax: 105,
          color: PALETTE.emerald,
          curveFn: (muV) => {
            if (state.system === 'incline') {
              const r = deg2rad(state.theta);
              return (Math.sin(r) / (Math.sin(r) + muV * Math.cos(r))) * 100;
            }
            const n = Math.round(state.nRopes);
            return (1 / (1 + 0.5 * muV * n)) * 100;
          },
          point: { x: state.mu, y: eta * 100 }
        }
      };
    }
  },

  // =========================================================================
  // 8. FİZ.12.3.2 — Dairesel Su Dalgalarında İki Kaynaklı Girişim
  // =========================================================================
  {
    code: 'FİZ.12.3.2',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Su Dalgalarında Girişim',
    skill: 'FBAB7 • Deney Tasarımı',
    outcome: 'Aynı fazlı iki özdeş noktasal su dalgası kaynağının oluşturduğu girişim deseninde dalga katarı ve düğüm çizgilerini analiz eder.',
    context: 'Dalga leğeninde eş fazlı iki titreşim kaynağı, yapıcı girişimle maksimum genlikli katar çizgileri ve yıkıcı girişimle hareketsiz düğüm çizgileri oluşturur.',
    steps: [
      'Tahmin Et: İki özdeş su dalgası kaynağının oluşturduğu desende tepe–tepe ile tepe–çukur karşılaşan noktalar arasındaki fark nedir?',
      'Gözle: Ölçüm probu P’yi desen içinde taşı; kaynak aralığı, derinlik ve frekansı değiştirerek yol farkını dalga boyu cinsinden incele.',
      'Açıkla: Katar (yapıcı) ve düğüm (yıkıcı) çizgilerinin yol farkı koşullarını ve desendeki çizgi sayısını etkileyen değişkenleri açıkla.'
    ],
    misconception: 'İki dalga tepesi karşılaştığında dalgaların birbirini durdurduğu düşünülür; oysa dalgalar üst üste binerek genliklerini toplar ve geçip gitmeye devam ederler.',
    boundary: 'İki kaynak eş fazlıdır. Model dalgaların geometrik zayıflamasını ihmal eder ve derinliği sabit kabul eder.',
    legend: [
      { color: PALETTE.cyan, label: 'Dalga Tepeleri' },
      { color: PALETTE.emerald, label: 'Katar Çizgisi' },
      { color: PALETTE.violet, label: 'Düğüm Çizgisi' },
      { color: PALETTE.red, label: 'Ölçüm Noktası P' }
    ],
    controls: [
      { id: 'd', label: 'Kaynak Aralığı', min: 2.0, max: 6.0, step: 0.2, default: 3.6, unit: 'cm' },
      { id: 'v', label: 'Dalga Sürati', min: 1.2, max: 4.0, step: 0.2, default: 2.2, unit: 'cm/s' },
      { id: 'freq', label: 'Kaynak Frekansı', min: 1.0, max: 4.0, step: 0.2, default: 2.2, unit: 'Hz' },
      { id: 'px', label: 'Ölçüm x_P', min: -3.5, max: 3.5, step: 0.01, default: 1.2, unit: 'cm' },
      { id: 'py', label: 'Ölçüm y_P', min: 0.8, max: 3.2, step: 0.01, default: 2.0, unit: 'cm' }
    ],
    presets: [
      { label: 'Merkezî Katar', values: { d: 3.6, v: 2.2, freq: 2.2, px: 0.0, py: 2.2 } },
      { label: '1. Düğüm Çizgisi', values: { d: 3.6, v: 2.2, freq: 2.2, px: 0.50, py: 2.0 } },
      { label: '1. Dalga Katarı', values: { d: 3.6, v: 2.2, freq: 2.2, px: 1.03, py: 2.0 } },
      { label: 'Sık Girişim', values: { d: 4.8, v: 2.2, freq: 3.6, px: 1.50, py: 2.2 } }
    ],
    probe: {
      question: 'Aynı fazlı iki özdeş su dalgası kaynağının dalga boyu λ = 4 cm’dir. Kaynaklara uzaklıkları r₁ = 18 cm ve r₂ = 12 cm olan bir P noktası hangi girişim çizgisi üzerindedir?',
      options: ['1. Dalga Katarı', '2. Dalga Katarı', '2. Düğüm Çizgisi', '1. Düğüm Çizgisi'],
      correct: 2,
      explanation: 'Yol farkı 6 cm olup dalga boyunun 1,5 katıdır; yarım tam katlı yol farkı yıkıcı girişim oluşturduğundan P noktası 2. Düğüm Çizgisi üzerindedir.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase = (state.phase + dt * (state.freq || 2.2)) % 1.0;
    },
    render2D(lab, state) {
      lab.setView(0, 0.8, 10.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const s1x = -state.d * 0.5;
      const s2x = state.d * 0.5;
      const sy = -1.1;

      // Illuminated Ripple Tank (Dalga Leğeni) with anodized aluminum bezel & deep aquatic caustic gradient
      const tl = lab.toScreen(-4.8, 3.6);
      const br = lab.toScreen(4.8, -1.8);
      const tw = br.x - tl.x;
      const th = br.y - tl.y;
      ctx.save();
      // Outer metallic tank frame
      const frameGrad = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
      frameGrad.addColorStop(0, '#334155');
      frameGrad.addColorStop(0.5, '#64748b');
      frameGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
      ctx.beginPath();
      ctx.roundRect(tl.x - 6, tl.y - 4, tw + 14, th + 14, 9);
      ctx.fill();
      ctx.fillStyle = frameGrad;
      ctx.beginPath();
      ctx.roundRect(tl.x - 9, tl.y - 9, tw + 18, th + 18, 10);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.5)' : 'rgba(51, 65, 85, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Corner anodized gusset brackets & slotted brass bolts
      for (const [cxB, cyB] of [
        [tl.x - 4.2, tl.y - 4.2], [br.x + 4.2, tl.y - 4.2],
        [tl.x - 4.2, br.y + 4.2], [br.x + 4.2, br.y + 4.2]
      ]) {
        const bG = ctx.createRadialGradient(cxB - 0.8, cyB - 0.8, 0.4, cxB, cyB, 3);
        bG.addColorStop(0, '#fef08a');
        bG.addColorStop(0.65, '#ca8a04');
        bG.addColorStop(1, '#713f12');
        ctx.fillStyle = bG;
        ctx.beginPath();
        ctx.arc(cxB, cyB, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#422006';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(cxB - 1.6, cyB);
        ctx.lineTo(cxB + 1.6, cyB);
        ctx.stroke();
      }

      // Aquatic ripple tank basin
      const waterGrad = ctx.createRadialGradient(tl.x + tw * 0.5, tl.y + th * 0.65, 20, tl.x + tw * 0.5, tl.y + th * 0.5, tw * 0.7);
      if (lab.isDark) {
        waterGrad.addColorStop(0, 'rgba(8, 51, 68, 0.72)');
        waterGrad.addColorStop(0.6, 'rgba(12, 74, 110, 0.45)');
        waterGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
      } else {
        waterGrad.addColorStop(0, 'rgba(186, 230, 253, 0.78)');
        waterGrad.addColorStop(0.6, 'rgba(224, 242, 254, 0.58)');
        waterGrad.addColorStop(1, 'rgba(125, 211, 252, 0.45)');
      }
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(tl.x, tl.y, tw, th, 5);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Clip concentric rings and hyperbolic nodal/antinodal curves to tank
      ctx.beginPath();
      ctx.roundRect(tl.x, tl.y, tw, th, 5);
      ctx.clip();

      paintInterferenceSurface(lab, state, tl, br, sy);
      // Anti-reflection dark sponge beach-damping strips along left, right & top rims
      ctx.save();
      const beachW = 8;
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.56)' : 'rgba(30, 41, 59, 0.28)';
      ctx.fillRect(tl.x, tl.y, beachW, th);
      ctx.fillRect(br.x - beachW, tl.y, beachW, th);
      ctx.fillRect(tl.x + beachW, tl.y, tw - beachW * 2, beachW - 1);
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 0.8;
      for (let by = tl.y + 6; by < br.y - 4; by += 10) {
        ctx.beginPath();
        ctx.moveTo(tl.x + 1, by); ctx.lineTo(tl.x + beachW - 1, by - 4);
        ctx.moveTo(br.x - beachW + 1, by - 4); ctx.lineTo(br.x - 1, by);
        ctx.stroke();
      }
      ctx.restore();

      const drawLocus = (pathDifference, nodal, tag) => {
        const a = pathDifference * 0.5;
        const b2 = (state.d * 0.5) ** 2 - a * a;
        if (b2 <= 0) return;
        const strokeColor = nodal ? '#c4b5fd' : '#34d399';
        ctx.globalAlpha = 0.94;
        ctx.setLineDash(nodal ? [5, 4] : []);
        ctx.beginPath();
        for (let i = 0; i <= 54; i++) {
          const y = -1.8 + 5.4 * i / 54;
          const x = a * Math.sqrt(1 + (y - sy) ** 2 / b2);
          const point = lab.toScreen(x, y);
          if (i === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = nodal ? 3.2 : 3.0;
        ctx.stroke();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = nodal ? 1.65 : 1.55;
        ctx.stroke();
        ctx.setLineDash([]);
        if (tag) {
          const yTag = 3.25;
          const xTag = a * Math.sqrt(1 + (yTag - sy) ** 2 / b2);
          if (Math.abs(xTag) <= 4.35) {
            const tp = lab.toScreen(xTag, yTag);
            ctx.save();
            ctx.font = 'bold 10px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const w = measureRichText(ctx, tag, 10, 'bold', 'Inter, system-ui, sans-serif').width + 8;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.beginPath();
            ctx.roundRect(tp.x - w / 2, tp.y - 7.5, w, 15, 4);
            ctx.fill();
            ctx.fillStyle = strokeColor;
            drawRichCtxText(ctx, tag, tp.x, tp.y + 0.5);
            ctx.restore();
          }
        }
      };
      const effLambda = rippleWavelength(state);
      drawLocus(0, false, 'K₀');
      for (const sign of [-1, 1]) {
        for (let order = 1; order * effLambda < state.d; order++) {
          drawLocus(sign * order * effLambda, false, `K_${order}`);
        }
        for (let order = 0; (order + 0.5) * effLambda < state.d; order++) {
          drawLocus(sign * (order + 0.5) * effLambda, true, `D_${order + 1}`);
        }
      }
      ctx.restore();

      // Anodized scale ticks along ripple tank inner rim
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      for (let gx = -4; gx <= 4; gx += 0.5) {
        const pt = lab.toScreen(gx, 3.6);
        const maj = Math.abs(gx - Math.round(gx)) < 1e-3;
        ctx.beginPath();
        ctx.moveTo(pt.x, tl.y + 1);
        ctx.lineTo(pt.x, tl.y + (maj ? 8 : 4.5));
        ctx.stroke();
      }
      ctx.restore();

      // Overhead twin-dipper vibration crossbar rail & eccentric motor cartridge
      const pBarL = lab.toScreen(Math.min(-2.8, s1x - 0.55), sy);
      const pBarR = lab.toScreen(Math.max(2.8, s2x + 0.55), sy);
      const pBarMid = (pBarL.x + pBarR.x) * 0.5;
      ctx.save();
      const barGrad = ctx.createLinearGradient(0, pBarL.y - 4, 0, pBarL.y + 4);
      barGrad.addColorStop(0, '#cbd5e1');
      barGrad.addColorStop(0.5, '#475569');
      barGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(pBarL.x, pBarL.y - 3, pBarR.x - pBarL.x, 6, 3);
      ctx.fill();
      // Central vibrator motor block
      const motGrad = ctx.createLinearGradient(pBarMid - 18, pBarL.y - 9, pBarMid + 18, pBarL.y + 9);
      motGrad.addColorStop(0, '#475569');
      motGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = motGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pBarMid - 18, pBarL.y - 8, 36, 16, 4);
      ctx.fill();
      ctx.stroke();
      // Side gantry bridge rails clamping crossbar to tank outer frame
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(tl.x - 8, pBarL.y); ctx.lineTo(pBarL.x + 1, pBarL.y);
      ctx.moveTo(pBarR.x - 1, pBarL.y); ctx.lineTo(br.x + 8, pBarL.y);
      ctx.stroke();
      for (const clampX of [tl.x - 9, br.x + 1]) {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(clampX, pBarL.y - 9, 8, 18, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(clampX + 4, pBarL.y - 5, 1.8, 0, Math.PI * 2);
        ctx.arc(clampX + 4, pBarL.y + 5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Coiled silicone drive power cord running neatly to right frame grommet
      ctx.strokeStyle = lab.isDark ? '#0f172a' : '#334155';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pBarMid + 18, pBarL.y + 3);
      ctx.bezierCurveTo(pBarMid + 48, pBarL.y + 18, br.x - 42, pBarL.y + 16, br.x + 2, pBarL.y + 4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      // Heat-sink ribs & eccentric brass counterweight disc on motor block
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.38)';
      ctx.lineWidth = 1;
      for (let rx = -13; rx <= -5; rx += 3) {
        ctx.beginPath();
        ctx.moveTo(pBarMid + rx, pBarL.y - 5.5);
        ctx.lineTo(pBarMid + rx, pBarL.y + 5.5);
        ctx.stroke();
      }
      const flyA = (state.phase || 0) * Math.PI * 2;
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(pBarMid + 2, pBarL.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#422006';
      ctx.beginPath();
      ctx.arc(pBarMid + 2 + Math.cos(flyA) * 2.2, pBarL.y + Math.sin(flyA) * 2.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Sliding brass mounting collar sleeves for S1 and S2
      for (const sxD of [s1x, s2x]) {
        const dp = lab.toScreen(sxD, sy);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(dp.x - 10, dp.y - 5.5, 20, 11, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(dp.x - 2, dp.y - 8, 4, 3);
      }
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(pBarMid + 11.5, pBarL.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Animated phase ripple halos & 3D shaded metallic dipper spheres S1, S2
      const phDip = (state.phase || 0) * Math.PI * 2;
      [{ x: s1x, lbl: 'S₁', ph: phDip }, { x: s2x, lbl: 'S₂', ph: phDip }].forEach((s) => {
        const sp = lab.toScreen(s.x, sy);
        const pulse = (s.ph % (Math.PI * 2)) / (Math.PI * 2);
        ctx.save();
        ctx.strokeStyle = lab._withAlpha(PALETTE.amber, (1 - pulse) * 0.72);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 8 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        lab.drawParticleSphere(s.x, sy, 0.145, '#f59e0b', {
          glow: true, glowScale: 2.0, glowAlpha: 0.34, ringColor: '#ffffff', ringWidth: 1.5
        });
        lab.queueLabel(s.lbl, s.x, sy - 0.44, { color: PALETTE.amber, bold: true });
      });

      // Probe point P and path rays r1, r2
      const px = state.px;
      const py = state.py;
      const r1 = Math.hypot(px - s1x, py - sy);
      const r2 = Math.hypot(px - s2x, py - sy);
      const ds = Math.abs(r1 - r2);
      const ratio = ds / effLambda;
      const ampRel = Math.abs(Math.cos(Math.PI * ratio));
      const pColor = ampRel > 0.7 ? PALETTE.emerald : (ampRel < 0.3 ? PALETTE.red : PALETTE.amber);

      lab.drawCord(s1x, sy, px, py, PALETTE.amber);
      lab.drawCord(s2x, sy, px, py, PALETTE.amber);

      const pScr = lab.toScreen(px, py);
      ctx.save();
      ctx.fillStyle = pColor;
      ctx.beginPath();
      ctx.arc(pScr.x, pScr.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      lab.registerHandle('probe_p', px, py, (wx, wy) => {
        const ny = clamp(wy, 0.8, 3.2);
        const nx = clamp(wx, -3.5, 3.5);
        let bestX = nx;
        let bestDist = 0.12;
        const halfD = state.d * 0.5;
        for (let k = 0; k * 0.5 * effLambda < state.d; k++) {
          const a = k * 0.5 * effLambda * 0.5;
          const b2 = halfD * halfD - a * a;
          if (b2 <= 0) continue;
          const magX = a * Math.sqrt(1 + (ny - sy) ** 2 / b2);
          for (const sgn of (k === 0 ? [1] : [-1, 1])) {
            const candX = sgn * magX;
            const dist = Math.abs(nx - candX);
            if (dist < bestDist) {
              bestDist = dist;
              bestX = candX;
            }
          }
        }
        state.px = Math.round(clamp(bestX, -3.5, 3.5) * 100) / 100;
        state.py = Math.round(ny * 100) / 100;
        if (state.syncUI) state.syncUI();
      }, { color: pColor, radius: 15 });

      const nearestK = Math.round(ratio);
      const nearestD = Math.max(1, Math.round(ratio + 0.5));
      const distK = Math.abs(ratio - nearestK);
      const distD = Math.abs(ratio - (nearestD - 0.5));
      const status = distK < 0.03
        ? (nearestK === 0 ? 'Merkezî Katar (K₀)' : `${nearestK}. Dalga Katarı (K_${nearestK})`)
        : (distD < 0.03 ? `${nearestD}. Düğüm Çizgisi (D_${nearestD})` : 'Ara Girişim');
      lab.queueLabel(`P: Δs = ${fmt(ratio, 2)}λ • ${status}`, px, py + 0.45, { color: pColor });
    },
    measure(state) {
      const effLambda = rippleWavelength(state);
      const effV = effLambda * (state.freq || 2.2);
      const s1x = -state.d * 0.5;
      const s2x = state.d * 0.5;
      const sy = -1.1;
      const r1 = Math.hypot(state.px - s1x, state.py - sy);
      const r2 = Math.hypot(state.px - s2x, state.py - sy);
      const ds = Math.abs(r1 - r2);
      const ratio = ds / effLambda;
      const amp = Math.abs(Math.cos(Math.PI * ratio));
      const nNodal = 2 * Math.max(0, Math.ceil(state.d / effLambda - 0.5 - 1e-9));
      return {
        metrics: [
          { label: 'Yol Farkı Δs', value: fmt(ds, 2), unit: 'cm' },
          { label: 'Oran Δs / λ', value: fmt(ratio, 2), unit: 'λ' },
          { label: 'Bağıl Genlik', value: fmt(amp, 2), unit: 'A_max' },
          { label: 'Kuramsal düğüm sayısı', value: String(nNodal), unit: 'çizgi' },
          { label: 'Dalga Boyu', value: fmt(effLambda, 2), unit: 'cm' },
          { label: 'Dalga Sürati (v)', value: fmt(effV, 1), unit: 'cm/s' }
        ],
        headers: ['d (cm)', 'λ (cm)', 'Δs (cm)', 'Δs/λ', 'Düğüm Sayısı'],
        row: [fmt(state.d, 1), fmt(effLambda, 2), fmt(ds, 2), fmt(ratio, 2), String(nNodal)],
        plot: {
          title: 'Üst Üste Binme Genliği',
          xLabel: 'Δs / λ',
          yLabel: 'Bağıl genlik',
          xMin: 0,
          xMax: Math.max(3, Math.ceil(state.d / effLambda)),
          yMin: 0,
          yMax: 1.1,
          color: PALETTE.cyan,
          curveFn: (u) => Math.abs(Math.cos(Math.PI * u)),
          point: { x: ratio, y: amp }
        }
      };
    }
  },

  // =========================================================================
  // 9. FİZ.12.3.3 — Işıkta Çift Yarıkta Girişim Deneyi (Young)
  // =========================================================================
  {
    code: 'FİZ.12.3.3',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Işıkta Girişim ve Çift Yarık Deneyi',
    skill: 'FBAB7 • Deney Yapma',
    outcome: 'Tek renkli ışığın çift yarıktan geçerek oluşturduğu aydınlık ve karanlık girişim saçaklarını gözlemler; saçak aralığının dalga boyu, yarık aralığı ve ekran uzaklığıyla ilişkisini deneyle belirler.',
    context: 'Thomas Young’ın çift yarık düzeneğinde aynı kaynaktan gelen ışık iki yarıktan çıkarak ekranda yapıcı ve yıkıcı girişim oluşturur; yarığı ve ekranı doğrudan sürükleyerek saçak aralığını inceleyin.',
    steps: [
      'Tahmin Et: Çift yarıkta girişim deneyinde yarıklar arası uzaklığı artırırsan ekrandaki saçaklar genişler mi, yoksa sıklaşır mı?',
      'Gözle: Dalga boyu λ, yarık aralığı d ve ekran uzaklığı L’yi tek tek değiştirerek saçak aralığı Δx’i kaydet.',
      'Açıkla: Saçak aralığının λ, L ve d ile ilişkisini ve çift yarık deseninin ışığın dalga doğasına nasıl kanıt sunduğunu açıkla.'
    ],
    misconception: 'Yarıklar arası uzaklık artırıldığında ekrandaki saçakların da genişleyeceği sanılır; oysa yarıklar birbirinden uzaklaştıkça girişim saçakları sıklaşır ve saçak aralığı küçülür.',
    boundary: 'Fraunhofer uzak alan modeli eş şiddetli, ihmal edilebilir genişlikte iki yarık kullanır. Düzenek çizimi şematiktir.',
    legend: [
      { color: PALETTE.red, label: 'Lazer Demeti' },
      { color: PALETTE.cyan, label: 'Dalga Cepheleri' },
      { color: PALETTE.emerald, label: 'Işık Şiddeti Profili' }
    ],
    controls: [
      { id: 'lambda', label: 'Dalga Boyu', min: 380, max: 720, step: 5, default: 530, unit: 'nm' },
      { id: 'd', label: 'Yarık Aralığı', min: 0.10, max: 0.60, step: 0.02, default: 0.24, unit: 'mm' },
      { id: 'L', label: 'Ekran Uzaklığı', min: 0.8, max: 3.0, step: 0.1, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Yeşil Lazer', values: { lambda: 530, d: 0.24, L: 1.6 } },
      { label: 'Kırmızı Geniş Saçak', values: { lambda: 660, d: 0.14, L: 2.4 } },
      { label: 'Mor Sık Saçak', values: { lambda: 410, d: 0.50, L: 1.2 } }
    ],
    probe: {
      question: 'Çift yarıkta girişim deneyinde kullanılan ışığın dalga boyu sabit tutulurken yarık aralığı yarıya düşürülür ve ekran uzaklığı iki katına çıkarılırsa saçak aralığı nasıl değişir?',
      options: [
        'Değişmez.',
        '2 katına çıkar.',
        '4 katına çıkar.',
        'Dörtte birine iner.'
      ],
      correct: 2,
      explanation: 'Saçak aralığı ekran uzaklığı ile doğru, yarık aralığı ile ters orantılıdır; ekran uzaklığını iki katına çıkarıp yarık aralığını yarıya indirmek saçak aralığını dört kat büyütür.'
    },
    init(state) {
      state.tPhase = 0;
    },
    update(state, dt) {
      state.tPhase = (state.tPhase + dt * 3.6) % (Math.PI * 200);
    },
    render2D(lab, state) {
      lab.setView(0.7, 0, 13, '', 7);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const waveColor = wavelengthToColor(state.lambda);
      const barrierX = -2.2;
      const screenX = 0.85 + state.L * 0.95;
      const slitHalfSep = 0.28 + state.d * 1.45;

      // Graduated optical bench rail
      lab.drawLabBench(-2.85, -5.85, 5.95, { thickness: 0.36, ticks: true });

      const drawOpticalMount = (wx, topY) => {
        lab.drawOpticalBenchMount(wx, topY, -2.85, { stemW: 7, riderW: 28 });
      };
      drawOpticalMount(-5.42, -0.15);
      drawOpticalMount(barrierX, -2.55);
      drawOpticalMount(screenX + 0.18, -2.55);

      // Incident volumetric laser glow & rays
      const beamL = lab.toScreen(-5.12, 0);
      const beamR = lab.toScreen(barrierX - 0.08, 0);
      const beamHalfH = (slitHalfSep + 0.52) * lab.scale;
      ctx.save();
      const beamGrad = ctx.createLinearGradient(0, beamL.y - beamHalfH, 0, beamL.y + beamHalfH);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(0.28, waveColor);
      beamGrad.addColorStop(0.72, waveColor);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = lab.isDark ? 0.18 : 0.13;
      ctx.fillStyle = beamGrad;
      ctx.fillRect(beamL.x, beamL.y - beamHalfH, beamR.x - beamL.x, beamHalfH * 2);
      ctx.restore();

      [-slitHalfSep, 0, slitHalfSep].forEach((ry) => {
        lab.drawLightRay(-5.1, ry, barrierX - 0.1, ry, { color: waveColor });
      });
      lab.drawLaserHousing(-5.2, 0, 0, waveColor);

      // Incident plane wavefronts
      const visLambda = 0.34 + ((state.lambda - 380) / 340) * 0.28;
      const phaseShift = ((state.tPhase / (Math.PI * 2)) % 1) * visLambda;
      ctx.save();
      ctx.strokeStyle = waveColor;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.8;
      for (let wx = -5.0 + phaseShift; wx < barrierX - 0.08; wx += visLambda) {
        const p1 = lab.toScreen(wx, -1.55);
        const p2 = lab.toScreen(wx, 1.55);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();

      // Circular interfering Huygens wavefronts clipped between double-slit plate and screen
      const bScreen = lab.toScreen(barrierX, 0);
      const sScreen = lab.toScreen(screenX, 0);
      const yTopSc = lab.toScreen(0, 2.75).y;
      const yBotSc = lab.toScreen(0, -2.75).y;

      ctx.save();
      ctx.beginPath();
      ctx.rect(bScreen.x, yTopSc, sScreen.x - bScreen.x, yBotSc - yTopSc);
      ctx.clip();

      const maxR = Math.hypot(screenX - barrierX, 2.8);
      [slitHalfSep, -slitHalfSep].forEach((sy) => {
        const sp = lab.toScreen(barrierX, sy);
        for (let r = phaseShift; r <= maxR; r += visLambda) {
          if (r < 0.05) continue;
          const rPx = r * lab.scale;
          const fade = clamp(1 - r / (maxR * 1.12), 0.08, 1);
          ctx.strokeStyle = waveColor;
          ctx.globalAlpha = 0.56 * fade;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, rPx, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.stroke();
        }
      });
      ctx.restore();

      // Double-slit aperture plate
      const slitGap = 0.14;
      const drawBarrierSeg = (y1, y2) => {
        const p1 = lab.toScreen(barrierX, y1);
        const p2 = lab.toScreen(barrierX, y2);
        ctx.save();
        const plateGrad = ctx.createLinearGradient(p1.x - 5, 0, p1.x + 5, 0);
        plateGrad.addColorStop(0, '#475569');
        plateGrad.addColorStop(0.5, '#1e293b');
        plateGrad.addColorStop(1, '#09090b');
        ctx.fillStyle = plateGrad;
        ctx.fillRect(p1.x - 5, p1.y, 10, p2.y - p1.y);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(p1.x - 5, p1.y, 10, p2.y - p1.y);
        ctx.restore();
      };
      drawBarrierSeg(2.75, slitHalfSep + slitGap);
      drawBarrierSeg(slitHalfSep - slitGap, -slitHalfSep + slitGap);
      drawBarrierSeg(-slitHalfSep - slitGap, -2.75);

      // Direct drag handles: slit separation d (vertical on S1) & screen distance L (horizontal on screen)
      lab.registerHandle('young_d', barrierX, slitHalfSep, (_wx, wy) => {
        const sep = clamp(Math.abs(wy), 0.425, 1.15);
        state.d = clamp(Math.round(((sep - 0.28) / 1.45) * 50) / 50, 0.10, 0.60);
        if (state.syncUI) state.syncUI();
      }, { radius: 15, color: PALETTE.amber, hint: 'Yarık Aralığı' });

      lab.registerHandle('young_L', screenX, -2.4, (wx) => {
        const sx = clamp(wx, 0.85 + 0.8 * 0.95, 0.85 + 3.0 * 0.95);
        state.L = clamp(Math.round(((sx - 0.85) / 0.95) * 10) / 10, 0.8, 3.0);
        if (state.syncUI) state.syncUI();
      }, { radius: 16, color: PALETTE.emerald, hint: 'Ekran Uzaklığı' });

      const profile = doubleSlitProfile(state);
      const halfWorldH = 2.65;
      lab.drawFringeScreen(screenX, halfWorldH, { ...profile, color: waveColor, markerMm: profile.firstBrightMm });
      lab.queueLabel(`±${fmt(profile.extentMm, 1)} mm`, screenX + 0.6, -3.02, { color: c.textMuted });

      lab.queueLabel('S₁', barrierX - 0.35, slitHalfSep, { color: waveColor });
      lab.queueLabel('S₂', barrierX - 0.35, -slitHalfSep, { color: waveColor });
      lab.queueLabel(`Saçak Aralığı: ${fmt(profile.firstBrightMm, 2)} mm`, screenX + 0.55, halfWorldH + 0.35, { color: PALETTE.emerald });
    },
    measure(state) {
      const { theta, firstBrightMm, extentMm, intensityAt } = doubleSlitProfile(state);
      const freqTHz = (CONST.c / (state.lambda * 1e-9)) * 1e-12;
      const theta1Deg = rad2deg(theta);

      return {
        metrics: [
          { label: 'Saçak Aralığı', value: fmt(firstBrightMm, 2), unit: 'mm' },
          { label: '1. Aydınlık Açı', value: fmt(theta1Deg, 3), unit: '°' },
          { label: 'Işık Frekansı', value: fmt(freqTHz, 0), unit: 'THz' },
          { label: 'Yarık Aralığı', value: fmt(state.d, 2), unit: 'mm' }
        ],
        headers: ['Dalga Boyu (nm)', 'Yarık Aralığı (mm)', 'Ekran Uzaklığı (m)', 'Saçak Aralığı (mm)', 'Frekans (THz)'],
        row: [fmt(state.lambda, 0), fmt(state.d, 2), fmt(state.L, 1), fmt(firstBrightMm, 2), fmt(freqTHz, 0)],
        plot: {
          title: 'Işık Şiddeti Profili',
          xLabel: 'Ekran Konumu (mm)',
          yLabel: 'Bağıl şiddet',
          xMin: -extentMm,
          xMax: extentMm,
          yMin: 0,
          yMax: 1.05,
          color: wavelengthToColor(state.lambda),
          curveFn: intensityAt,
          point: { x: firstBrightMm, y: intensityAt(firstBrightMm) }
        }
      };
    }
  },

  // =========================================================================
  // 10. FİZ.12.3.6 — Işık Renkleri, Dalga Boyları ve Prizma Dispersiyonu
  // =========================================================================
  {
    code: 'FİZ.12.3.6',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Işık Renkleri ve Renk Ayrışması',
    skill: 'FBAB9 • Modelleme',
    outcome: 'Görünür ışık spektrumunu (tayfını, 380–750 nm) frekans ve foton enerjisiyle ilişkilendirir; cam prizmada renk ayrışmasını ve toplamsal ana renk karışımını analiz eder.',
    context: 'Beyaz ışık bir cam prizmadan geçtiğinde her dalga boyu farklı kırılma indisiyle karşılaştığı için mor en fazla, kırmızı en az saparak gökkuşağı tayfını oluşturur.',
    steps: [
      'Tahmin Et: Kırmızı ve yeşil ışık üst üste düşürüldüğünde boyadaki gibi koyu bir ton mu, yoksa sarı mı oluşur? Prizmada hangi renk daha çok sapar?',
      'Gözle: Renk karışımı ve prizma modlarına geç; RGB şiddetlerini, dalga boyunu ve cam indisini değiştirip sonuçları kaydet.',
      'Açıkla: Işığın toplamsal renk karışımı ile boya karışımının farkını ve camda kısa dalga boyunun neden daha çok saptığını açıkla.'
    ],
    misconception: 'Işık renklerinin boya renkleri gibi (sarı + mavi = yeşil) karıştığı sanılır; oysa ışık toplamsal karışır ve kırmızı ile yeşil ışık sarı rengi üretir.',
    boundary: 'Camın kırılma indisi dalga boyuna göre değişir. Işınlar prizmanın iki yüzünde Snell yasasıyla kırılır. Yansımalar gösterilmez.',
    legend: [
      { color: PALETTE.red, label: 'Kırmızı (650–750 nm)' },
      { color: PALETTE.emerald, label: 'Yeşil (510–560 nm)' },
      { color: PALETTE.blue, label: 'Mavi / Mor (380–470 nm)' }
    ],
    controls: [
      {
        id: 'viewMode',
        type: 'select',
        label: 'Görünüm Modu',
        default: 'prism',
        options: [
          { value: 'prism', label: 'Prizmada Renk Ayrışması' },
          { value: 'rgb', label: 'Ana Renklerin Karışımı' }
        ]
      },
      { id: 'lambda', label: 'Dalga Boyu', min: 380, max: 750, step: 5, default: 550, unit: 'nm', visibleWhen: (st) => st.viewMode === 'prism' },
      { id: 'nBase', label: 'Camın temel indis parametresi', min: 1.45, max: 1.75, step: 0.01, default: 1.52, unit: '', visibleWhen: (st) => st.viewMode === 'prism' },
      { id: 'rPct', label: 'Kırmızı Şiddet', min: 0, max: 100, step: 5, default: 100, unit: '%', visibleWhen: (st) => st.viewMode === 'rgb' },
      { id: 'gPct', label: 'Yeşil Şiddet', min: 0, max: 100, step: 5, default: 100, unit: '%', visibleWhen: (st) => st.viewMode === 'rgb' },
      { id: 'bPct', label: 'Mavi Şiddet', min: 0, max: 100, step: 5, default: 100, unit: '%', visibleWhen: (st) => st.viewMode === 'rgb' }
    ],
    presets: [
      { label: 'Beyaz Işık Prizması', values: { viewMode: 'prism', lambda: 550, nBase: 1.55, rPct: 100, gPct: 100, bPct: 100 } },
      { label: 'Beyaz Işık Karışımı', values: { viewMode: 'rgb', lambda: 550, nBase: 1.52, rPct: 100, gPct: 100, bPct: 100 } },
      { label: 'Kırmızı ve Yeşil', values: { viewMode: 'rgb', lambda: 580, nBase: 1.52, rPct: 100, gPct: 100, bPct: 0 } }
    ],
    probe: {
      question: 'Beyaz ışık cam prizmadan geçirildiğinde mor ışığın kırmızı ışığa göre daha fazla sapmasının temel fiziksel nedeni nedir?',
      options: [
        'Mor ışığın boşlukta ilerlerken kırmızı ışığa göre daha yavaş hareket etmesi',
        'Camın kırılma indisinin kısa dalga boylu (mor) ışık için daha büyük olması',
        'Kırmızı ışığın foton frekansının mor ışığa göre çok daha yüksek olması',
        'Cam prizmanın kırmızı ışığı soğurup yalnızca mor ışığı yüzeye yansıtması'
      ],
      correct: 1,
      explanation: 'Renk ayrışması nedeniyle camın kırılma indisi dalga boyu küçüldükçe artar (n_mor > n_kırmızı); bu yüzden mor ışık daha çok kırılır.'
    },
    spectrumRay,
    init(state) { state.pulseT = 0; },
    update(state, dt) { state.pulseT = (state.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, state) {
      lab.setView(0, -0.26, 11.2, '', 7.25);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      if (state.viewMode === 'prism') {
        // Equilateral 60-deg optical crown glass prism with volumetric multi-stop gradient & specular facet reflections
        const pTop = lab.toScreen(-0.6, 1.85);
        const pBL = lab.toScreen(-2.2, -0.95);
        const pBR = lab.toScreen(1.0, -0.95);

        const benchY = -2.61;
        lab.drawCircuitPanel(-5.32, 2.87, 5.29, -3.86);
        lab.drawLabBench(benchY, -4.96, 4.99, { thickness: 0.25, material: 'steel' });
        const { source, entry } = spectrumRay(state);
        const holders = [source, [-0.60, -0.95], [4.47, -1.25]];
        holders.forEach(([x, y]) => {
          lab.drawBlock(x, (y + benchY) * 0.5, 0.14, y - benchY, { color: '#526f7b' });
          lab.drawBlock(x, benchY + 0.09, 0.57, 0.18, { color: '#263e4a' });
        });
        lab.drawBlock(-0.60, -1.06, 3.32, 0.21, { color: '#3d5966' });
        lab.drawBlock(4.59, -1.05, 0.39, 3.62, { color: '#294954' });
        lab.drawBlock(4.49, -1.05, 0.13, 3.47, { color: '#d2e8e9' });
        ctx.save();

        // Prism glass body
        const prGrad = ctx.createLinearGradient(pBL.x, pTop.y, pBR.x, pBR.y);
        prGrad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
        prGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.22)');
        prGrad.addColorStop(0.7, 'rgba(186, 230, 253, 0.34)');
        prGrad.addColorStop(1, 'rgba(14, 165, 233, 0.28)');
        ctx.fillStyle = prGrad;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pBL.x, pBL.y); ctx.closePath();
        ctx.fill();

        // Internal caustic reflection streak
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(lerp(pTop.x, pBL.x, 0.20) + lab.scale * 0.07, lerp(pTop.y, pBL.y, 0.20));
        ctx.lineTo(lerp(pTop.x, pBL.x, 0.84) + lab.scale * 0.10, lerp(pTop.y, pBL.y, 0.84));
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pBL.x, pBL.y); ctx.closePath();
        ctx.stroke();
        ctx.restore();

        const incidentColor = lab.isDark ? '#f8fafc' : '#607985';
        const pulseT = state.pulseT || 0;
        lab.drawLightRay(...source, ...entry, { color: incidentColor, pulseT });
        lab.drawLaserHousing(...source, PRISM_INCOMING, '#f8fafc', clamp(lab.scale * 0.020, 0.28, 0.74));
        lab.queueLabel('Beyaz ışık', -3.95, -0.62, { color: c.text });

        for (const wl of [700, 620, 580, 530, 470, 430, 400, state.lambda]) {
          const { exit, screen } = spectrumRay(state, wl);
          const color = wavelengthToColor(wl);
          const selected = wl === state.lambda;
          lab.drawLightRay(...entry, ...exit, { color, chevron: false, width: selected ? 4 : 1.7, pulseT: selected ? pulseT : undefined });
          lab.drawLightRay(...exit, ...screen, { color, width: selected ? 4 : 1.7, pulseT: selected ? pulseT : undefined });
          if (selected) {
            const hit = lab.toScreen(...screen);
            ctx.save();
            ctx.fillStyle = color;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(hit.x, hit.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        lab.queueLabel(`Seçili λ = ${fmt(state.lambda, 0)} nm`, 2.52, 2.30, { color: c.text });
        lab.queueLabel('Ekran', 4.38, 1.50, { color: c.text, plain: true });
      } else {
        // RGB Additive Color Mixing
        const rVal = Math.round((state.rPct / 100) * 255);
        const gVal = Math.round((state.gPct / 100) * 255);
        const bVal = Math.round((state.bPct / 100) * 255);

        const cR = lab.toScreen(-1.2, 0.75);
        const cG = lab.toScreen(0.2, 0.75);
        const cB = lab.toScreen(-0.5, -0.45);
        const radPx = 1.35 * lab.scale;

        lab.drawCircuitPanel(-5.13, 3.12, 5.13, -3.64);
        ctx.save();
        // Dark backdrop box so additive screen blending works in both themes
        const boxTL = lab.toScreen(-3.6, 2.55);
        const boxBR = lab.toScreen(2.6, -2.15);
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.roundRect(boxTL.x, boxTL.y, boxBR.x - boxTL.x, boxBR.y - boxTL.y, 8);
        ctx.fill();
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.clip();

        ctx.globalCompositeOperation = 'lighter';
        if (rVal > 0) {
          ctx.fillStyle = `rgb(${rVal},0,0)`;
          ctx.beginPath(); ctx.arc(cR.x, cR.y, radPx, 0, Math.PI * 2); ctx.fill();
        }
        if (gVal > 0) {
          ctx.fillStyle = `rgb(0,${gVal},0)`;
          ctx.beginPath(); ctx.arc(cG.x, cG.y, radPx, 0, Math.PI * 2); ctx.fill();
        }
        if (bVal > 0) {
          ctx.fillStyle = `rgb(0,0,${bVal})`;
          ctx.beginPath(); ctx.arc(cB.x, cB.y, radPx, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Mixed swatch on right
        const sw = lab.toScreen(3.9, 0.35);
        const swatchR = clamp(lab.scale * 0.76, 12, 44);
        ctx.save();
        ctx.fillStyle = `rgb(${rVal},${gVal},${bVal})`;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, swatchR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
        lab.queueLabel('Ortak bölge', 3.87, 1.49, { color: c.text, bold: true });
        const channels = [['Kırmızı', state.rPct, '#c85353'], ['Yeşil', state.gPct, '#38a06a'], ['Mavi', state.bPct, '#5485d9']];
        for (const [index, [name, amount, color]] of channels.entries()) {
          const x = -3.25 + index * 3.25;
          const a = lab.toScreen(x - 1.34, -2.88);
          const b = lab.toScreen(x + 1.34, -2.88);
          ctx.fillStyle = lab.isDark ? '#324c62' : '#b6cad4';
          ctx.fillRect(a.x, a.y, b.x - a.x, 5);
          ctx.fillStyle = color;
          ctx.fillRect(a.x, a.y, (b.x - a.x) * amount / 100, 5);
          lab.queueLabel(`${name} %${amount}`, x, -3.30, { color: c.text });
          const key = ['rPct', 'gPct', 'bPct'][index];
          lab.registerHandle(
            `rgb_${index}`,
            x - 1.34 + 2.68 * (amount / 100),
            -2.88,
            (wx) => {
              state[key] = clamp(Math.round((((wx - (x - 1.34)) / 2.68) * 100) / 5) * 5, 0, 100);
              state.syncUI?.();
            },
            { radius: 16, color, hint: name }
          );
        }
        return;
      }

      // Visible spectrum bar at bottom (380 - 750 nm)
      const barY = -3.16;
      const sL = lab.toScreen(-4.4, barY);
      const sR = lab.toScreen(4.4, barY);
      const barW = sR.x - sL.x;
      const barH = clamp(lab.scale * 0.24, 7, 18);
      ctx.save();
      for (let i = 0; i < 120; i++) {
        const wl = 380 + (i / 119) * 370;
        ctx.fillStyle = wavelengthToColor(wl);
        ctx.fillRect(sL.x + (i / 120) * barW, sL.y, barW / 120 + 1, barH);
      }
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(sL.x, sL.y, barW, barH);

      // Marker for state.lambda
      const mx = sL.x + ((state.lambda - 380) / 370) * barW;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx, sL.y - 5); ctx.lineTo(mx, sL.y + barH + 5);
      ctx.stroke();
      ctx.restore();
      const lamColor = state.lambda < 450 ? '#6366f1' : state.lambda < 495 ? '#38bdf8' : state.lambda < 570 ? '#22c55e' : state.lambda < 590 ? '#eab308' : state.lambda < 620 ? '#f97316' : '#ef4444';
      lab.registerHandle(
        'prism_lambda',
        -4.4 + ((state.lambda - 380) / 370) * 8.8,
        barY,
        (wx) => {
          state.lambda = clamp(Math.round((380 + ((wx + 4.4) / 8.8) * 370) / 5) * 5, 380, 750);
          state.syncUI?.();
        },
        { radius: 18, color: lamColor, hint: 'Dalga boyu λ' }
      );
    },
    measure(state) {
      if (state.viewMode === 'rgb') {
        const names = ['Kırmızı', 'Yeşil', 'Mavi'];
        const values = [state.rPct, state.gPct, state.bPct];
        const r = state.rPct / 100, g = state.gPct / 100, b = state.bPct / 100;
        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        let mixedName = 'Karışık Ton';
        if (maxC < 0.15) mixedName = 'Siyah';
        else if (maxC - minC <= 0.22) mixedName = maxC >= 0.75 ? 'Beyaz' : 'Gri';
        else if (r >= 0.5 && g >= 0.5 && b < 0.35) mixedName = r > g * 1.45 ? 'Turuncu' : 'Sarı';
        else if (g >= 0.5 && b >= 0.5 && r < 0.35) mixedName = 'Camgöbeği';
        else if (r >= 0.5 && b >= 0.5 && g < 0.35) mixedName = b > r * 1.35 ? 'Mor' : 'Eflatun';
        else if (r >= g * 1.6 && r >= b * 1.6) mixedName = 'Kırmızı';
        else if (g >= r * 1.6 && g >= b * 1.6) mixedName = 'Yeşil';
        else if (b >= r * 1.6 && b >= g * 1.6) mixedName = 'Mavi';
        else if (minC >= 0.45) mixedName = 'Açık Pastel';
        return {
          metrics: [
            ...names.map((label, i) => ({ label, value: fmt(values[i], 0), unit: '%' })),
            { label: 'Karışım Rengi', value: mixedName, unit: '' }
          ],
          headers: [...names.map(name => `${name} (%)`), 'Karışım Rengi'],
          row: [...values.map(value => fmt(value, 0)), mixedName]
        };
      }
      const freqTHz = (CONST.c / (state.lambda * 1e-9)) * 1e-12;
      const ePhoton = CONST.hc_eVnm / state.lambda;
      const nEff = dispersionIndex(state.nBase, state.lambda);
      const { deviation } = spectrumRay(state);
      return {
        metrics: [
          { label: 'Dalga Boyu λ', value: fmt(state.lambda, 0), unit: 'nm' },
          { label: 'Frekans f', value: fmt(freqTHz, 0), unit: 'THz' },
          { label: 'Foton Enerjisi E', value: fmt(ePhoton, 2), unit: 'eV' },
          { label: 'Kırılma İndisi n(λ)', value: fmt(nEff, 3), unit: '' },
          { label: 'Sapma Açısı', value: fmt(deviation, 2), unit: '°' }
        ],
        headers: ['λ (nm)', 'f (THz)', 'E (eV)', 'n(λ)', 'Sapma (°)'],
        row: [fmt(state.lambda, 0), fmt(freqTHz, 0), fmt(ePhoton, 2), fmt(nEff, 3), fmt(deviation, 2)],
        plot: {
          title: 'Foton Enerjisi',
          xLabel: 'λ (nm)',
          yLabel: 'Enerji (eV)',
          xMin: 380,
          xMax: 750,
          yMin: 1.5,
          yMax: 3.4,
          color: wavelengthToColor(state.lambda),
          curveFn: (wl) => CONST.hc_eVnm / Math.max(380, wl),
          point: { x: state.lambda, y: ePhoton }
        }
      };
    }
  },

  // =========================================================================
  // 11. FİZ.12.3.7 — Tıbbi ve Mühendislik Görüntüleme Cihazları
  // =========================================================================
  {
    code: 'FİZ.12.3.7',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Dalga Kullanan Cihazlar',
    sources: [
      { label: 'NOAA · Aktif sonar ve yankı', url: 'https://oceanservice.noaa.gov/facts/sonar.html' },
      { label: 'NIST · Bagaj X ışını tarayıcısı', url: 'https://www.nist.gov/laboratories/tools-instruments/cabinet-x-ray-system' },
      { label: 'NIST · Metal algılamanın fiziksel ilkesi', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir6530.pdf' }
    ],
    skill: 'FBAB12 • Kanıt Değerlendirme',
    outcome: 'Sağlık, denizcilik, astronomi ve güvenlikte kullanılan düzenekleri sinyal türüne, algılama biçimine ve iyonlaştırıcı etkisine göre karşılaştırır.',
    context: 'Modern tıp ve mühendislik, elektromanyetik tayfın farklı bantlarını ve yüksek frekanslı ses dalgalarını kullanarak vücut içini veya uzak hedefleri tahribatsız görüntüler.',
    steps: [
      'Tahmin Et: Röntgen, MR, ultrason, sonar ve radar cihazlarından hangileri iyonlaştırıcı radyasyon kullanır, hangileri mekanik dalgayla çalışır?',
      'Gözle: Görüntüleme cihazlarını sırayla seçip kullandıkları dalga türünü, algılama yöntemini ve sinyal yolunu incele.',
      'Açıkla: Günlük teknoloji ve tıbbi görüntüleme cihazlarının kullandıkları dalga özelliklerine göre güvenlik ve kullanım farklarını açıkla.'
    ],
    misconception: 'MR ve Ultrason cihazlarının da röntgen gibi X ışını (iyonlaştırıcı radyasyon) yaydığı sanılır; oysa MR radyo dalgaları ve manyetik alan, Ultrason ise ses dalgası kullanır.',
    boundary: 'Frekanslar örnek değerlerdir. Dalga boyu ses için belirtilen ortamda, elektromanyetik dalgalar için boşlukta verilmiştir. Metal dedektörü yakın alanla çalıştığından dalga boyu gösterilmez. PET ve termal kamera ek karşılaştırma örnekleridir.',
    legend: [
      { color: PALETTE.violet, label: 'İyonlaştırıcı (X Işını, Gama)' },
      { color: PALETTE.blue, label: 'İyonlaştırıcı Değil (MR, Radar)' },
      { color: PALETTE.cyan, label: 'Ses Dalgası (Ultrason)' }
    ],
    controls: [
      {
        id: 'device',
        type: 'select',
        label: 'Görüntüleme Cihazı',
        default: 'xray',
        options: ['xray', 'mri', 'ultrasound', 'sonar', 'radar', 'radio', 'securityXray', 'metal', 'pet', 'thermal']
          .map(value => ({ value, label: IMAGING_DEVICES[value].name }))
      },
      { id: 'scanSpeed', label: 'Tarama / Darbe Hızı', min: 0.4, max: 2.5, step: 0.1, default: 1.2, unit: '×' },
      { id: 'targetDepthCm', visibleWhen: st => ['ultrasound', 'sonar', 'radar', 'metal'].includes(st.device), label: 'Hedef Derinliği', min: 5, max: 150, step: 5, default: 30, unit: 'cm' }
    ],
    presets: [
      { label: 'Tomografi', values: { device: 'xray', scanSpeed: 1.2, targetDepthCm: 30 } },
      { label: 'Ultrason', values: { device: 'ultrasound', scanSpeed: 1.2, targetDepthCm: 20 } },
      { label: 'Aktif Sonar', values: { device: 'sonar', scanSpeed: 1.2, targetDepthCm: 60 } },
      { label: 'Bagaj X Işını', values: { device: 'securityXray', scanSpeed: 1.1, targetDepthCm: 30 } },
      { label: 'Metal Dedektörü', values: { device: 'metal', scanSpeed: 1.2, targetDepthCm: 25 } },
      { label: 'Radyo Teleskobu', values: { device: 'radio', scanSpeed: 1.0, targetDepthCm: 30 } }
    ],
    probe: {
      question: 'Aşağıdaki tıbbi görüntüleme cihazlarından hangisi elektromanyetik dalga yerine yüksek frekanslı mekanik ses dalgası kullanır?',
      options: ['Bilgisayarlı Tomografi (BT)', 'Manyetik Rezonans (MR)', 'Ultrasonografi (USG)', 'PET Tarayıcı'],
      correct: 2,
      explanation: 'Ultrasonografi 2–15 MHz frekanslı yüksek frekanslı mekanik ses dalgalarının dokulardan yankılanması (eko) ile görüntü oluşturur.'
    },
    deviceInfo(state) { return IMAGING_DEVICES[state.device] || IMAGING_DEVICES.xray; },
    drawSignalDiagram: drawDeviceSignalDiagram,
    init(state) {
      state.tScan = 0;
      state.animT = 0;
      state.pulseCooldown = 0;
      state.echoFlash = 0;
      state.detIntensity = 0.5;
      state.beltPos = 0;
      state.coilPhase = 0;
      state.pulses = [];
      state.particles = Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 0.37) % 1),
        y: ((i * 0.61 + 0.13) % 1),
        r: 1.2 + (i % 3) * 0.7,
        vx: 0.04 + (i % 5) * 0.015,
        ph: i * 0.8
      }));
    },
    update(state, dt) {
      const speed = Number(state.scanSpeed) || 1.2;
      const dts = clamp(dt, 0, 0.05) * speed;
      state.tScan = (state.tScan || 0) + dts;
      state.animT = (state.animT || 0) + dts;
      const depthFrac = clamp(((Number(state.targetDepthCm) || 30) - 5) / 145, 0, 1);
      const targetDist = 0.22 + depthFrac * 0.68;
      state.echoFlash = Math.max(0, (state.echoFlash || 0) - dts * 2.2);

      if (!Array.isArray(state.pulses)) state.pulses = [];
      state.pulseCooldown = (state.pulseCooldown || 0) - dts;
      if (state.pulseCooldown <= 0) {
        state.pulses.push({ p: 0, dir: 1, amp: 1, reflected: false });
        state.pulseCooldown = 0.62;
        if (state.pulses.length > 8) state.pulses.shift();
      }
      for (let i = state.pulses.length - 1; i >= 0; i--) {
        const w = state.pulses[i];
        if (w.dir > 0) {
          w.p += dts * 0.78;
          if (w.p >= targetDist && !w.reflected) {
            w.reflected = true;
            w.dir = -1;
            w.amp = Math.exp(-depthFrac * 0.75);
          }
        } else {
          w.p -= dts * 0.78;
          if (w.p <= 0.04) {
            state.echoFlash = Math.min(1, 0.45 + w.amp * 0.55);
            state.pulses.splice(i, 1);
          }
        }
      }

      // Bagaj bandı ve metal dedektörü tarama dinamiği
      state.beltPos = ((state.beltPos || 0) + dts * 0.32) % 1;
      state.coilPhase = (state.coilPhase || 0) + dts * 1.65;
      const coilX = Math.sin(state.coilPhase) * 0.72;
      const metalCoupling = Math.exp(-Math.pow(coilX / 0.24, 2)) * Math.exp(-depthFrac * 1.05);

      if (state.device === 'metal') {
        state.detIntensity = metalCoupling;
        if (metalCoupling > 0.55) state.echoFlash = Math.max(state.echoFlash, metalCoupling);
      } else if (state.device === 'securityXray') {
        const bx = state.beltPos;
        const attOrg = 0.25 * Math.exp(-Math.pow((bx - 0.26) / 0.08, 2));
        const attElec = 0.52 * Math.exp(-Math.pow((bx - 0.50) / 0.07, 2));
        const attMet = 0.88 * Math.exp(-Math.pow((bx - 0.74) / 0.06, 2));
        state.detIntensity = clamp(1 - (attOrg + attElec + attMet), 0.08, 1);
        if (attMet > 0.45) state.echoFlash = Math.max(state.echoFlash, attMet);
      } else if (state.device === 'xray') {
        const ang = state.tScan * 1.1;
        const boneHit = Math.pow(Math.abs(Math.sin(ang)), 4) * 0.55 + 0.18 * Math.pow(Math.cos(ang * 2), 2);
        state.detIntensity = clamp(1 - boneHit, 0.18, 0.96);
      } else if (state.device === 'radio') {
        state.detIntensity = 0.52 + 0.34 * Math.exp(-Math.pow(Math.sin(state.tScan * 0.9), 2) * 3.5);
      } else {
        state.detIntensity = clamp(0.28 + state.echoFlash * 0.72, 0.2, 1);
      }

      if (Array.isArray(state.particles)) {
        for (const pt of state.particles) {
          pt.x = (pt.x + pt.vx * dts) % 1;
        }
      }
    },
    render2D(lab, state) {
      const width = lab.width - lab.insets.left - lab.insets.right;
      const height = lab.height - lab.insets.top - lab.insets.bottom;
      const compact = width / Math.max(1, height) < 1.16;
      lab.setView(compact ? 0 : 0.25, compact ? -0.27 : 0.15,
        compact ? 6.3 : 12, '', compact ? 9.8 : 6.4);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const dev = this.deviceInfo(state);
      const isCustomBench = ['sonar', 'radio', 'securityXray', 'metal'].includes(state.device);
      const depthFrac = clamp(((Number(state.targetDepthCm) || 30) - 5) / 145, 0, 1);
      const isIonizing = dev.ionizing.startsWith('Evet');
      const gx = compact ? 0 : -2.65;
      const gy = compact ? 1.95 : 0.65;
      const ctr = lab.toScreen(gx, gy);
      const rRing = 1.92 * lab.scale;
      const isRadar = state.device === 'radar';
      ctx.save();

      if (isCustomBench) {
        // Özel stüdyo deney kabini (Aktif Sonar, Radyo Teleskobu, Bagaj X Işını, Metal Dedektörü)
        lab.drawLabBench(gy - 2.41, gx - 2.48, gx + 2.48, { thickness: 0.24, material: 'steel' });
        const boxTL = lab.toScreen(gx - 2.25, gy + 1.92);
        const boxBR = lab.toScreen(gx + 2.25, gy - 2.34);
        const bw = boxBR.x - boxTL.x;
        const bh = boxBR.y - boxTL.y;
        const animT = state.animT || state.tScan || 0;
        const pulses = Array.isArray(state.pulses) && state.pulses.length ? state.pulses : [{ p: 0.35, dir: 1, amp: 0.9 }, { p: 0.55, dir: -1, amp: 0.7 }];

        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 23, 0.44)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        const frameG = ctx.createLinearGradient(boxTL.x, boxTL.y, boxTL.x, boxBR.y);
        frameG.addColorStop(0, '#1e293b');
        frameG.addColorStop(1, '#0f172a');
        ctx.fillStyle = frameG;
        ctx.strokeStyle = lab._withAlpha(dev.color, 0.75);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxTL.x, boxTL.y, bw, bh, 12);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = lab._withAlpha(dev.color, 0.75);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxTL.x, boxTL.y, bw, bh, 12);
        ctx.stroke();

        const pad = 10;
        const ix = boxTL.x + pad;
        const iy = boxTL.y + pad;
        const iw = bw - pad * 2;
        const ih = bh - pad * 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(ix, iy, iw, ih, 8);
        ctx.clip();

        if (state.device === 'sonar') {
          const skyH = ih * 0.24;
          const skyG = ctx.createLinearGradient(0, iy, 0, iy + skyH);
          skyG.addColorStop(0, '#0c1b2e');
          skyG.addColorStop(1, '#1e3a5f');
          ctx.fillStyle = skyG;
          ctx.fillRect(ix, iy, iw, skyH);

          const seaG = ctx.createLinearGradient(0, iy + skyH, 0, iy + ih);
          seaG.addColorStop(0, '#0e4f6e');
          seaG.addColorStop(0.55, '#072a40');
          seaG.addColorStop(1, '#031320');
          ctx.fillStyle = seaG;
          ctx.fillRect(ix, iy + skyH, iw, ih - skyH);

          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let x = 0; x <= iw; x += 6) {
            const wy = iy + skyH + Math.sin(x * 0.06 + animT * 2.8) * 2.5;
            if (x === 0) ctx.moveTo(ix + x, wy); else ctx.lineTo(ix + x, wy);
          }
          ctx.stroke();

          const ptsP = state.particles || [];
          ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
          for (const pt of ptsP) {
            ctx.beginPath();
            ctx.arc(ix + pt.x * iw, iy + skyH + 14 + pt.y * (ih - skyH - 28), pt.r * 0.8, 0, Math.PI * 2);
            ctx.fill();
          }

          const shipX = ix + iw * 0.5;
          const shipY = iy + skyH;
          const rock = Math.sin(animT * 2.1) * 0.03;
          ctx.save();
          ctx.translate(shipX, shipY);
          ctx.rotate(rock);
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-42, -8);
          ctx.lineTo(44, -8);
          ctx.lineTo(32, 9);
          ctx.lineTo(-34, 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-16, -22, 26, 14);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-10, -18, 14, 5);
          const flash = state.echoFlash || 0;
          ctx.fillStyle = flash > 0.2 ? '#fbbf24' : '#22d3ee';
          ctx.shadowColor = flash > 0.2 ? '#fbbf24' : '#22d3ee';
          ctx.shadowBlur = 8 + flash * 10;
          ctx.beginPath();
          ctx.roundRect(-8, 8, 16, 6, 3);
          ctx.fill();
          ctx.restore();

          const txY = shipY + 14;
          const targetY = iy + skyH + (ih - skyH) * (0.24 + depthFrac * 0.64);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.moveTo(ix, iy + ih);
          for (let sx = 0; sx <= iw; sx += 18) {
            const ridge = Math.sin(sx * 0.05) * 6 + Math.cos(sx * 0.11) * 4;
            ctx.lineTo(ix + sx, Math.min(iy + ih - 8, targetY + 14 + ridge));
          }
          ctx.lineTo(ix + iw, iy + ih);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(shipX, targetY, 26, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const spanY = Math.max(24, targetY - txY);
          const targetDistNorm = 0.22 + depthFrac * 0.68;
          for (const w of pulses) {
            const frac = clamp(w.p / targetDistNorm, 0, 1);
            if (w.dir > 0) {
              const rArc = 10 + frac * spanY;
              ctx.strokeStyle = `rgba(34, 211, 238, ${clamp(1 - frac * 0.45, 0.2, 0.95)})`;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(shipX, txY, rArc, 0.30 * Math.PI, 0.70 * Math.PI);
              ctx.stroke();
            } else {
              const rEcho = 8 + (1 - frac) * spanY;
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.strokeStyle = `rgba(251, 191, 36, ${clamp(w.amp * (0.35 + frac * 0.65), 0.18, 0.95)})`;
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              ctx.arc(shipX, targetY, rEcho, 1.30 * Math.PI, 1.70 * Math.PI);
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ix + 16, txY);
          ctx.lineTo(ix + 16, targetY);
          ctx.stroke();
          ctx.fillStyle = '#bae6fd';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`d: ${Math.round(Number(state.targetDepthCm) || 30)} cm`, ix + 22, (txY + targetY) * 0.5);
        } else if (state.device === 'radio') {
          const spaceG = ctx.createLinearGradient(ix, iy, ix, iy + ih);
          spaceG.addColorStop(0, '#020617');
          spaceG.addColorStop(0.7, '#0b132b');
          spaceG.addColorStop(1, '#1e293b');
          ctx.fillStyle = spaceG;
          ctx.fillRect(ix, iy, iw, ih);

          const ptsP = state.particles || [];
          for (const pt of ptsP) {
            ctx.fillStyle = `rgba(226, 232, 240, ${0.25 + 0.5 * Math.abs(Math.sin(animT + pt.ph))})`;
            ctx.beginPath();
            ctx.arc(ix + pt.x * iw, iy + pt.y * ih * 0.72, pt.r * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
          const nebX = ix + iw * 0.22;
          const nebY = iy + ih * 0.22;
          const nebG = ctx.createRadialGradient(nebX, nebY, 3, nebX, nebY, iw * 0.24);
          nebG.addColorStop(0, 'rgba(96, 165, 250, 0.72)');
          nebG.addColorStop(0.5, 'rgba(59, 130, 246, 0.24)');
          nebG.addColorStop(1, 'rgba(59, 130, 246, 0)');
          ctx.fillStyle = nebG;
          ctx.beginPath();
          ctx.arc(nebX, nebY, iw * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#bfdbfe';
          ctx.font = '700 9.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('H-I Bulutu (21 cm)', nebX, nebY - 14);

          const dishX = ix + iw * 0.62;
          const dishY = iy + ih * 0.68;
          const tilt = -0.68 + Math.sin(animT * 0.55) * 0.06;
          ctx.fillStyle = '#475569';
          ctx.fillRect(dishX - 10, dishY + 6, 20, iy + ih - dishY - 6);
          ctx.fillStyle = '#334155';
          ctx.fillRect(dishX - 24, iy + ih - 12, 48, 12);

          ctx.save();
          ctx.translate(dishX, dishY);
          ctx.rotate(tilt);
          for (let k = 0; k < 5; k++) {
            const prog = ((animT * 0.65 + k * 0.20) % 1);
            const yWave = -ih * 0.56 + prog * (ih * 0.54);
            ctx.strokeStyle = `rgba(96, 165, 250, ${clamp(0.18 + prog * 0.72, 0.15, 0.9)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-54, yWave);
            ctx.lineTo(54, yWave);
            ctx.stroke();
          }
          const focY = -36;
          [-44, -22, 22, 44].forEach((rx) => {
            const ry = -(rx * rx) / 110;
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(0, focY);
            ctx.stroke();
          });
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(-56, -(56 * 56) / 110);
          ctx.quadraticCurveTo(0, 12, 56, -(56 * 56) / 110);
          ctx.stroke();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-40, -14);
          ctx.lineTo(0, focY);
          ctx.lineTo(40, -14);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, focY, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (state.device === 'securityXray') {
          ctx.fillStyle = '#0b1523';
          ctx.fillRect(ix, iy, iw, ih);
          const tunnelTop = iy + ih * 0.14;
          const beltY = iy + ih * 0.74;

          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(ix + iw * 0.22, tunnelTop, iw * 0.56, beltY - tunnelTop + 6, 8);
          ctx.fill();
          ctx.stroke();

          const srcX = ix + iw * 0.5;
          const srcY = tunnelTop + 14;
          const fanG = ctx.createLinearGradient(0, srcY, 0, beltY);
          fanG.addColorStop(0, 'rgba(167, 139, 250, 0.52)');
          fanG.addColorStop(1, 'rgba(139, 92, 246, 0.10)');
          ctx.fillStyle = fanG;
          ctx.beginPath();
          ctx.moveTo(srcX, srcY);
          ctx.lineTo(srcX - iw * 0.19, beltY);
          ctx.lineTo(srcX + iw * 0.19, beltY);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.roundRect(srcX - 18, srcY - 9, 36, 14, 4);
          ctx.fill();
          ctx.stroke();

          const bx = state.beltPos || 0;
          const bagX = ix - 42 + bx * (iw + 84);
          const bagW = 92;
          const bagH = 54;
          const bagY = beltY - bagH - 3;
          ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(bagX, bagY, bagW, bagH, 7);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.roundRect(bagX + bagW * 0.36, bagY - 8, bagW * 0.28, 8, [4, 4, 0, 0]);
          ctx.stroke();
          // Organik, elektronik ve yoğun metal nesneler
          ctx.fillStyle = 'rgba(251, 146, 60, 0.78)';
          ctx.beginPath();
          ctx.roundRect(bagX + 10, bagY + 16, 20, 26, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(52, 211, 153, 0.82)';
          ctx.fillRect(bagX + 36, bagY + 18, 22, 24);
          ctx.fillStyle = '#a78bfa';
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bagX + 74, bagY + 21, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(bagX + 71, bagY + 26, 6, 18);
          ctx.stroke();

          ctx.fillStyle = '#334155';
          ctx.fillRect(ix, beltY, iw, 12);
          for (let r = 0; r < 9; r++) {
            const rx = ix + 14 + (r * (iw - 28)) / 8;
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(rx, beltY + 6, 4.5, 0, Math.PI * 2);
            ctx.stroke();
            const ra = animT * 4;
            ctx.beginPath();
            ctx.moveTo(rx + Math.cos(ra) * 3.5, beltY + 6 + Math.sin(ra) * 3.5);
            ctx.lineTo(rx - Math.cos(ra) * 3.5, beltY + 6 - Math.sin(ra) * 3.5);
            ctx.stroke();
          }

          const detY = beltY + 18;
          const detW = iw * 0.44;
          const detX = srcX - detW * 0.5;
          const tr = clamp(state.detIntensity ?? 0.8, 0.08, 1);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(detX, detY, detW, 14, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = tr < 0.35 ? '#f87171' : (tr < 0.65 ? '#fbbf24' : '#34d399');
          ctx.fillRect(detX + 3, detY + 3, (detW - 6) * tr, 8);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Geçirgenlik: %${Math.round(tr * 100)}`, srcX, detY + 26);
        } else {
          const groundY = iy + ih * 0.52;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ix, iy, iw, groundY - iy);
          const soilG = ctx.createLinearGradient(0, groundY, 0, iy + ih);
          soilG.addColorStop(0, '#292524');
          soilG.addColorStop(1, '#1c1917');
          ctx.fillStyle = soilG;
          ctx.fillRect(ix, groundY, iw, iy + ih - groundY);
          ctx.strokeStyle = '#78716c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ix, groundY);
          ctx.lineTo(ix + iw, groundY);
          ctx.stroke();

          const tgtX = ix + iw * 0.5;
          const tgtY = groundY + 14 + depthFrac * (ih - (groundY - iy) - 32);
          const coupling = clamp(state.detIntensity ?? 0, 0, 1);

          const coilX = ix + iw * 0.5 + Math.sin(state.coilPhase || 0) * (iw * 0.32);
          const coilY = groundY - 22;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(coilX, coilY - 4);
          ctx.lineTo(coilX + 16, iy + 18);
          ctx.stroke();
          for (let k = 0; k < 3; k++) {
            const fp = ((animT * 1.4 + k / 3) % 1);
            ctx.strokeStyle = `rgba(56, 189, 248, ${clamp(0.75 - fp * 0.6, 0.1, 0.75)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(coilX, coilY + 14 + fp * 22, 18 + fp * 26, 8 + fp * 14, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = coupling > 0.45 ? '#f59e0b' : '#38bdf8';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(coilX, coilY, 26, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (coupling > 0.08) {
            ctx.save();
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = `rgba(251, 191, 36, ${clamp(coupling, 0.15, 0.95)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(tgtX, tgtY - 6, 18 + coupling * 22, 10 + coupling * 16, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          ctx.save();
          ctx.fillStyle = '#fbbf24';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 4 + coupling * 14;
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(tgtX - 18, tgtY - 7, 36, 14, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = coupling > 0.5 ? '#ef4444' : '#334155';
          ctx.beginPath();
          ctx.arc(ix + iw - 22, iy + 22, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`Tepki: %${Math.round(coupling * 100)}`, ix + 14, iy + 24);
        }
        ctx.restore();
      } else {
      // Radial ambient modality halo behind gantry
      const ambGrad = ctx.createRadialGradient(ctr.x, ctr.y, rRing * 0.35, ctr.x, ctr.y, rRing * 1.48);
      ambGrad.addColorStop(0, lab._withAlpha(dev.color, lab.isDark ? 0.22 : 0.13));
      ambGrad.addColorStop(0.65, lab._withAlpha(dev.color, lab.isDark ? 0.08 : 0.04));
      ambGrad.addColorStop(1, lab._withAlpha(dev.color, 0));
      ctx.fillStyle = ambGrad;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y, rRing * 1.48, 0, Math.PI * 2);
      ctx.fill();

      const bezel = clamp(rRing * 0.14, 5, 20);
      lab.drawLabBench(gy - 2.41, gx - 2.48, gx + 2.48, { thickness: 0.24, material: 'steel' });

      // Contact shadow + shadowed machined pedestal stand with louvers, base flange & brass bolts
      const pedTL = lab.toScreen(gx - 1.56, gy - 1.80);
      const pedBR = lab.toScreen(gx + 1.56, gy - 2.41);
      const pedW = pedBR.x - pedTL.x;
      const pedH = pedBR.y - pedTL.y;
      const pedSh = ctx.createRadialGradient(ctr.x, pedBR.y + 1, 6, ctr.x, pedBR.y + 1, pedW * 0.6);
      pedSh.addColorStop(0, 'rgba(2, 6, 23, 0.45)');
      pedSh.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = pedSh;
      ctx.beginPath();
      ctx.ellipse(ctr.x, pedBR.y + 1, pedW * 0.6, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.38)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const pedGrad = ctx.createLinearGradient(pedTL.x, 0, pedBR.x, 0);
      pedGrad.addColorStop(0, '#1e333e');
      pedGrad.addColorStop(0.25, '#526f7d');
      pedGrad.addColorStop(0.5, '#8ca6b3');
      pedGrad.addColorStop(0.75, '#46616f');
      pedGrad.addColorStop(1, '#142630');
      ctx.fillStyle = pedGrad;
      ctx.beginPath();
      ctx.moveTo(pedTL.x + pedW * 0.08, pedTL.y);
      ctx.lineTo(pedBR.x - pedW * 0.08, pedTL.y);
      ctx.lineTo(pedBR.x, pedBR.y - 5);
      ctx.lineTo(pedTL.x, pedBR.y - 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Recessed ventilation louvers across pedestal center
      const louverW = pedW * 0.36;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = 1.6;
      for (let lv = 0; lv < 3; lv++) {
        const ly = lerp(pedTL.y + pedH * 0.32, pedBR.y - 10, lv / 2);
        ctx.beginPath();
        ctx.moveTo(ctr.x - louverW * 0.5, ly);
        ctx.lineTo(ctr.x + louverW * 0.5, ly);
        ctx.stroke();
      }
      // Lower plinth base flange + 4 brass anchor bolts
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pedTL.x - 5, pedBR.y - 6, pedW + 10, 6, [2, 2, 0, 0]);
      ctx.fill();
      ctx.stroke();
      [0.06, 0.22, 0.78, 0.94].forEach((f) => {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(pedTL.x + pedW * f, pedBR.y - 3, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
      // Raylı hasta masası kızak rayı ve yan tarafta kompakt kontrol/monitör konsolu
      if (!isRadar) {
        const bedL = lab.toScreen(gx - 2.38, gy - 0.56);
        const bedR = lab.toScreen(gx - 0.55, gy - 0.68);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bedL.x, bedL.y, Math.max(18, bedR.x - bedL.x), 8, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(bedL.x + 6, bedL.y + 8, 8, Math.max(6, pedBR.y - bedL.y - 8));
      }

      // Outer shadowed radial-bevel metallic gantry ring
      const rMid = rRing + bezel * 0.12;
      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.48)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      const gGrad = ctx.createRadialGradient(ctr.x - rRing * 0.14, ctr.y - rRing * 0.14, rRing * 0.80, ctr.x, ctr.y, rRing + bezel * 0.9);
      gGrad.addColorStop(0, '#1e293b');
      gGrad.addColorStop(0.38, '#94a3b8');
      gGrad.addColorStop(0.62, '#cbd5e1');
      gGrad.addColorStop(0.84, '#475569');
      gGrad.addColorStop(1, '#0f172a');
      ctx.strokeStyle = gGrad;
      ctx.lineWidth = bezel;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y, rMid, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Subtle outer accent trim arc + crown glowing status LED + 4 quadrant mounting bolts
      ctx.save();
      ctx.strokeStyle = lab._withAlpha(dev.color, 0.78);
      ctx.shadowColor = lab._withAlpha(dev.color, 0.6);
      ctx.shadowBlur = 6;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y, rMid + bezel * 0.34, -Math.PI * 0.74, -Math.PI * 0.26);
      ctx.stroke();
      ctx.fillStyle = dev.color;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y - rMid, clamp(bezel * 0.22, 2.2, 4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      [0.25, 0.75, 1.25, 1.75].forEach((qf) => {
        const qa = qf * Math.PI;
        const bx = ctr.x + Math.cos(qa) * rMid;
        const by = ctr.y + Math.sin(qa) * rMid;
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(bx, by, clamp(bezel * 0.15, 1.6, 2.8), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Recessed radial-vignette dark bore cavity
      const rBore = rRing - bezel * 0.30;
      const boreGrad = ctx.createRadialGradient(ctr.x, ctr.y, rBore * 0.12, ctr.x, ctr.y, rBore);
      boreGrad.addColorStop(0, isRadar ? '#06201a' : '#0f1c2e');
      boreGrad.addColorStop(0.72, isRadar ? '#041411' : '#08101f');
      boreGrad.addColorStop(1, '#020617');
      ctx.fillStyle = boreGrad;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y, rBore, 0, Math.PI * 2);
      ctx.fill();

      // Faint calibration crosshairs & 12 perimeter degree ticks inside bore
      ctx.save();
      ctx.strokeStyle = lab._withAlpha(isRadar ? PALETTE.emerald : '#94a3b8', 0.18);
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(ctr.x - rBore * 0.86, ctr.y);
      ctx.lineTo(ctr.x + rBore * 0.86, ctr.y);
      ctx.moveTo(ctr.x, ctr.y - rBore * 0.86);
      ctx.lineTo(ctr.x, ctr.y + rBore * 0.86);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let t = 0; t < 12; t++) {
        const ta = (t * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(ctr.x + Math.cos(ta) * (rBore - 8), ctr.y + Math.sin(ta) * (rBore - 8));
        ctx.lineTo(ctr.x + Math.cos(ta) * (rBore - 3), ctr.y + Math.sin(ta) * (rBore - 3));
        ctx.stroke();
      }
      ctx.restore();

      // 28 radially oriented rounded scintillator detector crystal blocks with active angle glow
      const normAngDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const xrayScreenAng = -state.tScan * 1.1;
      const petScreenAng = -state.tScan * 1.5;
      const radarAng = state.tScan * 1.8;
      const blockLen = clamp(rRing * 0.055, 3, 7);
      const blockThick = clamp(rRing * 0.095, 4, 11);
      for (let k = 0; k < 28; k++) {
        const a = (k * Math.PI * 2) / 28;
        let boost = 0;
        if (state.device === 'xray') {
          boost = Math.max(
            clamp(1 - normAngDiff(a, xrayScreenAng) / 0.35, 0, 1),
            clamp(1 - normAngDiff(a, xrayScreenAng + Math.PI) / 0.52, 0, 1)
          );
        } else if (state.device === 'pet') {
          boost = Math.max(
            clamp(1 - normAngDiff(a, petScreenAng) / 0.32, 0, 1),
            clamp(1 - normAngDiff(a, petScreenAng + Math.PI) / 0.32, 0, 1)
          );
        } else if (state.device === 'ultrasound') {
          boost = clamp(1 - normAngDiff(a, -Math.PI * 0.5) / 0.55, 0, 1);
        } else if (isRadar) {
          boost = clamp(1 - normAngDiff(a, radarAng) / 0.55, 0, 1);
        } else {
          boost = 0.28 + 0.22 * Math.sin(state.tScan * 2.6 + k * 0.45);
        }
        const dx = ctr.x + Math.cos(a) * (rBore + bezel * 0.03);
        const dy = ctr.y + Math.sin(a) * (rBore + bezel * 0.03);
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a);
        ctx.fillStyle = boost > 0.25 || k % 2 === 0 ? dev.color : '#475569';
        ctx.globalAlpha = clamp(0.26 + boost * 0.74, 0.26, 1);
        ctx.beginPath();
        ctx.roundRect(-blockLen * 0.5, -blockThick * 0.5, blockLen, blockThick, 1.4);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      if(['mri','xray','pet'].includes(state.device))studioArt.scannerFace(ctx,ctr.x,ctr.y,rRing,dev.color);
      // Contoured patient cradle & shaded anatomical cross-section phantom (omitted for radar scope)
      if (!isRadar) {
        const cradleGrad = ctx.createLinearGradient(0, ctr.y + rRing * 0.28, 0, ctr.y + rRing * 0.44);
        cradleGrad.addColorStop(0, '#64748b');
        cradleGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = cradleGrad;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ctr.x - rRing * 0.50, ctr.y + rRing * 0.26);
        ctx.quadraticCurveTo(ctr.x, ctr.y + rRing * 0.44, ctr.x + rRing * 0.50, ctr.y + rRing * 0.26);
        ctx.lineTo(ctr.x + rRing * 0.44, ctr.y + rRing * 0.39);
        ctx.quadraticCurveTo(ctr.x, ctr.y + rRing * 0.52, ctr.x - rRing * 0.44, ctr.y + rRing * 0.39);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const phGrad = ctx.createRadialGradient(
          ctr.x - rRing * 0.08, ctr.y - rRing * 0.08, rRing * 0.06,
          ctr.x, ctr.y, rRing * 0.48
        );
        phGrad.addColorStop(0, 'rgba(51, 65, 85, 0.94)');
        phGrad.addColorStop(0.72, 'rgba(30, 41, 59, 0.92)');
        phGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
        ctx.fillStyle = phGrad;
        ctx.beginPath();
        ctx.ellipse(ctr.x, ctr.y, rRing * 0.46, rRing * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lab._withAlpha(dev.color, 0.85);
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner tissue rim outline
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(ctr.x, ctr.y, rRing * 0.40, rRing * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Paired internal anatomical lobes with delicate contours
        ctx.fillStyle = lab._withAlpha(dev.color, 0.24);
        ctx.strokeStyle = lab._withAlpha(dev.color, 0.52);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(ctr.x - rRing * 0.16, ctr.y - 2, rRing * 0.13, rRing * 0.16, -0.2, 0, Math.PI * 2);
        ctx.ellipse(ctr.x + rRing * 0.16, ctr.y - 2, rRing * 0.13, rRing * 0.16, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Central vertebral body + inner spinal canal
        ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y + rRing * 0.12, rRing * 0.064, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y + rRing * 0.12, rRing * 0.028, 0, Math.PI * 2);
        ctx.fill();

        // Calibrated target depth reticle inside phantom driven by state.targetDepthCm
        const depthFrac = clamp(((state.targetDepthCm ?? 30) - 5) / 145, 0, 1);
        const tgtY = ctr.y - rRing * 0.24 + depthFrac * rRing * 0.48;
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ctr.x, tgtY, 6, 0, Math.PI * 2);
        ctx.moveTo(ctr.x - 10, tgtY);
        ctx.lineTo(ctr.x + 10, tgtY);
        ctx.moveTo(ctr.x, tgtY - 10);
        ctx.lineTo(ctr.x, tgtY + 10);
        ctx.stroke();
      }

      // Device-specific live scan animation
      if (state.device === 'xray') {
        const ang = state.tScan * 1.1;
        const sx = gx + Math.cos(ang) * 1.82;
        const sy = gy + Math.sin(ang) * 1.82;
        const spEmit = lab.toScreen(sx, sy);
        const spFanL = lab.toScreen(
          gx - Math.cos(ang) * 1.76 - Math.sin(ang) * 0.52,
          gy - Math.sin(ang) * 1.76 + Math.cos(ang) * 0.52
        );
        const spFanR = lab.toScreen(
          gx - Math.cos(ang) * 1.76 + Math.sin(ang) * 0.52,
          gy - Math.sin(ang) * 1.76 - Math.cos(ang) * 0.52
        );
        // Translucent gradient fan-beam cone
        const fanGrad = ctx.createRadialGradient(spEmit.x, spEmit.y, 4, spEmit.x, spEmit.y, rRing * 1.85);
        fanGrad.addColorStop(0, 'rgba(167, 139, 250, 0.36)');
        fanGrad.addColorStop(0.6, 'rgba(139, 92, 246, 0.14)');
        fanGrad.addColorStop(1, 'rgba(139, 92, 246, 0.02)');
        ctx.fillStyle = fanGrad;
        ctx.beginPath();
        ctx.moveTo(spEmit.x, spEmit.y);
        ctx.lineTo(spFanL.x, spFanL.y);
        ctx.lineTo(spFanR.x, spFanR.y);
        ctx.closePath();
        ctx.fill();

        [-0.32, -0.16, 0, 0.16, 0.32].forEach((off) => {
          const tx = gx - Math.cos(ang) * 1.82 + Math.cos(ang + Math.PI / 2) * off;
          const ty = gy - Math.sin(ang) * 1.82 + Math.sin(ang + Math.PI / 2) * off;
          lab.drawLightRay(sx, sy, tx, ty, { color: PALETTE.violet, chevron: off === 0 });
        });

        // Rotating shielded collimator tube housing pod
        const scAng = Math.atan2(ctr.y - spEmit.y, ctr.x - spEmit.x);
        ctx.save();
        ctx.translate(spEmit.x, spEmit.y);
        ctx.rotate(scAng);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-7, -11, 13, 22, 3);
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor = PALETTE.violet;
        ctx.shadowBlur = 9;
        ctx.fillStyle = '#c4b5fd';
        ctx.fillRect(4, -5, 4, 10);
        ctx.restore();
      } else if (state.device === 'pet') {
        const ang = state.tScan * 1.5;
        const ex = Math.cos(ang) * 1.82;
        const ey = Math.sin(ang) * 1.82;
        lab.drawLightRay(gx, gy, gx + ex, gy + ey, { color: PALETTE.red });
        lab.drawLightRay(gx, gy, gx - ex, gy - ey, { color: PALETTE.red });
        // Pulsing central positron annihilation starburst
        const burst = 0.78 + 0.26 * Math.sin(state.tScan * 8);
        ctx.save();
        const cg = ctx.createRadialGradient(ctr.x, ctr.y, 1, ctr.x, ctr.y, 16 * burst);
        cg.addColorStop(0, '#fef9c3');
        cg.addColorStop(0.42, 'rgba(239, 68, 68, 0.78)');
        cg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, 16 * burst, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        for (let s = 0; s < 6; s++) {
          const sa = (s * Math.PI) / 3 + state.tScan * 2;
          const rSp = (s % 2 === 0 ? 11 : 7) * burst;
          ctx.beginPath();
          ctx.moveTo(ctr.x, ctr.y);
          ctx.lineTo(ctr.x + Math.cos(sa) * rSp, ctr.y + Math.sin(sa) * rSp);
          ctx.stroke();
        }
        ctx.restore();
        // Coincidence detector burst hotspots on opposite gantry walls
        [1, -1].forEach((sgn) => {
          const dp = lab.toScreen(gx + sgn * ex, gy + sgn * ey);
          const dg = ctx.createRadialGradient(dp.x, dp.y, 1, dp.x, dp.y, 17);
          dg.addColorStop(0, '#fef9c3');
          dg.addColorStop(0.45, PALETTE.red);
          dg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 17, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (state.device === 'ultrasound') {
        const probeY = ctr.y - rRing * 0.76;
        // Translucent acoustic sector wedge cone
        const acGrad = ctx.createRadialGradient(ctr.x, probeY, 4, ctr.x, probeY, rRing * 1.55);
        acGrad.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
        acGrad.addColorStop(0.65, 'rgba(6, 182, 212, 0.09)');
        acGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = acGrad;
        ctx.beginPath();
        ctx.moveTo(ctr.x, probeY);
        ctx.arc(ctr.x, probeY, rRing * 1.52, 0.25 * Math.PI, 0.75 * Math.PI);
        ctx.closePath();
        ctx.fill();

        // Propagating cyan acoustic pulses
        for (let w = 0; w < 4; w++) {
          const pulse = (state.tScan * 1.3 + w * 0.25) % 1.0;
          const rPulse = (0.18 + pulse * 1.44) * lab.scale;
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = clamp(1 - pulse, 0.14, 0.92);
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          ctx.arc(ctr.x, probeY, rPulse, 0.26 * Math.PI, 0.74 * Math.PI);
          ctx.stroke();
        }
        // Returning faint dashed amber echo arcs reflecting upward off phantom
        ctx.setLineDash([4, 4]);
        for (let e = 0; e < 2; e++) {
          const ep = (state.tScan * 1.1 + e * 0.5) % 1.0;
          const rEcho = (0.16 + ep * 0.82) * lab.scale;
          ctx.strokeStyle = PALETTE.amber;
          ctx.globalAlpha = clamp((1 - ep) * 0.65, 0.08, 0.65);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ctr.x, ctr.y, rEcho, 1.28 * Math.PI, 1.72 * Math.PI);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        studioArt.piezoHead(ctx,ctr.x,probeY,rRing*.337,rRing*.378);
      } else if (state.device === 'mri') {
        // Superconducting side magnet coil housings left & right
        [-1, 1].forEach((sgn) => {
          const cxCoil = ctr.x + sgn * rRing * 0.72;
          const coilH = rRing * 0.86;
          const coilW = clamp(rRing * 0.14, 7, 15);
          const mGrad = ctx.createLinearGradient(cxCoil - coilW * 0.5, 0, cxCoil + coilW * 0.5, 0);
          mGrad.addColorStop(0, '#1e3a5f');
          mGrad.addColorStop(0.5, '#60a5fa');
          mGrad.addColorStop(1, '#172554');
          ctx.fillStyle = mGrad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(cxCoil - coilW * 0.5, ctr.y - coilH * 0.5, coilW, coilH, 3);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(219, 234, 254, 0.45)';
          ctx.lineWidth = 0.9;
          for (let wr = 1; wr < 6; wr++) {
            const wy = ctr.y - coilH * 0.5 + (coilH * wr) / 6;
            ctx.beginPath();
            ctx.moveTo(cxCoil - coilW * 0.45, wy);
            ctx.lineTo(cxCoil + coilW * 0.45, wy);
            ctx.stroke();
          }
        });
        // Horizontal B0 field lines with subtle directional chevrons
        ctx.strokeStyle = PALETTE.blue;
        ctx.lineWidth = 1.7;
        [-0.9, -0.45, 0, 0.45, 0.9].forEach((dy) => {
          const p1 = lab.toScreen(gx - 1.24, gy + dy * 0.65);
          const p2 = lab.toScreen(gx + 1.24, gy + dy * 0.65);
          ctx.globalAlpha = 0.58;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          const mx = (p1.x + p2.x) * 0.5 + rRing * 0.32;
          ctx.beginPath();
          ctx.moveTo(mx - 4, p1.y - 3);
          ctx.lineTo(mx + 1, p1.y);
          ctx.lineTo(mx - 4, p1.y + 3);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
        // Fading dashed emerald RF Larmor precession pulse rings
        ctx.save();
        ctx.shadowColor = lab._withAlpha(PALETTE.emerald, 0.65);
        ctx.shadowBlur = 6;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        for (let w = 0; w < 3; w++) {
          const pRF = (state.tScan * 0.85 + w / 3) % 1.0;
          const rRF = (0.22 + pRF * 1.26) * lab.scale;
          ctx.strokeStyle = lab._withAlpha(PALETTE.emerald, clamp(1 - pRF, 0.15, 0.92));
          ctx.beginPath();
          ctx.arc(ctr.x, ctr.y, rRF, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        ctx.setLineDash([]);
        ctx.fillStyle = '#93c5fd';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('B₀ →', ctr.x, ctr.y - rRing * 0.64);
      } else if (isRadar) {
        const rScope = rBore * 0.92;
        studioArt.collar(ctx,ctr.x,ctr.y,rScope*1.074,24);
        ctx.save();ctx.translate(ctr.x,ctr.y);
        for(let j=0;j<120;j++){
          ctx.rotate(Math.PI/60);ctx.fillStyle=j%10?'#81999c':'#d5eddf';
          ctx.fillRect(-.5,-rScope*1.085,j%10?1:1.6,rScope*(j%10?.023:.073));
        }
        ctx.restore();
        // 3 concentric polar range rings + 8 radial spokes
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.26)';
        ctx.lineWidth = 1;
        [0.33, 0.66, 0.98].forEach((rf) => {
          ctx.beginPath();
          ctx.arc(ctr.x, ctr.y, rScope * rf, 0, Math.PI * 2);
          ctx.stroke();
        });
        for (let sp = 0; sp < 8; sp++) {
          const sa = (sp * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(ctr.x, ctr.y);
          ctx.lineTo(ctr.x + Math.cos(sa) * rScope, ctr.y + Math.sin(sa) * rScope);
          ctx.stroke();
        }
        // Phosphor microwave sweep wedge
        const sweepGrad = ctx.createRadialGradient(ctr.x, ctr.y, 4, ctr.x, ctr.y, rScope);
        sweepGrad.addColorStop(0, 'rgba(16, 185, 129, 0.48)');
        sweepGrad.addColorStop(0.7, 'rgba(16, 185, 129, 0.18)');
        sweepGrad.addColorStop(1, 'rgba(16, 185, 129, 0.04)');
        ctx.fillStyle = sweepGrad;
        ctx.beginPath();
        ctx.moveTo(ctr.x, ctr.y);
        ctx.arc(ctr.x, ctr.y, rScope, radarAng - 0.68, radarAng);
        ctx.closePath();
        ctx.fill();

        // 3 fading persistence target echo blips (primary target scaled by targetDepthCm)
        const radarDepthR = 0.18 + 0.74 * clamp(((state.targetDepthCm ?? 30) - 5) / 145, 0, 1);
        [
          { a: 0.75, r: radarDepthR },
          { a: 2.35, r: 0.76 },
          { a: 4.45, r: 0.42 }
        ].forEach((tgt) => {
          const lag = ((radarAng - tgt.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          const vis = clamp(1 - lag / (Math.PI * 1.45), 0.16, 1);
          const tx = ctr.x + Math.cos(tgt.a) * rScope * tgt.r;
          const ty = ctr.y + Math.sin(tgt.a) * rScope * tgt.r;
          const bg = ctx.createRadialGradient(tx, ty, 0.8, tx, ty, 10);
          bg.addColorStop(0, `rgba(167, 243, 208, ${vis})`);
          bg.addColorStop(0.5, `rgba(16, 185, 129, ${vis * 0.65})`);
          bg.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(tx, ty, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(236, 253, 245, ${vis})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 2.4, 0, Math.PI * 2);
          ctx.fill();
        });

        // Glowing leading sweep vector
        ctx.save();
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 9;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ctr.x, ctr.y);
        ctx.lineTo(ctr.x + Math.cos(radarAng) * rScope, ctr.y + Math.sin(radarAng) * rScope);
        ctx.stroke();
        ctx.restore();
      } else {
        // Thermal IR ironbow heatmap glow + dashed isotherm ellipses + mini color bar
        const pulse = 1 + 0.06 * Math.sin(state.tScan * 3);
        ctx.save();
        ctx.shadowColor = 'rgba(249, 115, 22, 0.45)';
        ctx.shadowBlur = 12;
        const grad = ctx.createRadialGradient(ctr.x, ctr.y, 4, ctr.x, ctr.y, rRing * 0.62 * pulse);
        grad.addColorStop(0, 'rgba(254, 249, 195, 0.94)');
        grad.addColorStop(0.30, 'rgba(239, 68, 68, 0.82)');
        grad.addColorStop(0.62, 'rgba(245, 158, 11, 0.50)');
        grad.addColorStop(0.86, 'rgba(124, 58, 237, 0.24)');
        grad.addColorStop(1, 'rgba(59, 130, 246, 0.05)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rRing * 0.62 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        [0.24, 0.40, 0.54].forEach((rf, i) => {
          ctx.strokeStyle = i === 0 ? 'rgba(254, 249, 195, 0.72)' : 'rgba(253, 186, 116, 0.48)';
          ctx.beginPath();
          ctx.ellipse(ctr.x, ctr.y, rRing * rf * pulse, rRing * rf * 0.72 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();

        // Vertical mini ironbow color scale bar inside right bore wall
        const barW = Math.max(4, rRing * 0.055);
        const barH = rRing * 0.64;
        const barX = ctr.x + rRing * 0.63;
        const barY = ctr.y - barH * 0.5;
        const ibGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
        ibGrad.addColorStop(0, '#fef08a');
        ibGrad.addColorStop(0.35, '#ef4444');
        ibGrad.addColorStop(0.68, '#7c3aed');
        ibGrad.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = ibGrad;
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 2);
        ctx.fill();
        ctx.stroke();
        if (rRing >= 56) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '600 7.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('38°', barX + barW * 0.5, barY - 6);
          ctx.fillText('22°', barX + barW * 0.5, barY + barH + 7);
        }
      }
      } // isCustomBench else sonu

      // Recessed shadowed clinical/engineering oscilloscope monitor
      const mTL = lab.toScreen(compact ? -2.70 : 0.52, compact ? -0.80 : 2.64);
      const mBR = lab.toScreen(compact ? 2.70 : 5.77, compact ? -3.74 : -1.56);
      const mw = mBR.x - mTL.x;
      const mh = mBR.y - mTL.y;
      const monitorPad = clamp(mw * 0.075, 8, 18);

      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.36)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      const monGrad = ctx.createLinearGradient(0, mTL.y, 0, mBR.y);
      monGrad.addColorStop(0, '#133a45');
      monGrad.addColorStop(0.55, '#0d2932');
      monGrad.addColorStop(1, '#081d24');
      ctx.fillStyle = monGrad;
      ctx.strokeStyle = '#476b76';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(mTL.x, mTL.y, mw, mh, 10);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#476b76';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(mTL.x, mTL.y, mw, mh, 10);
      ctx.stroke();

      const wx0 = mTL.x + monitorPad;
      const ww = mw - monitorPad * 2;
      const scrTop = mTL.y + mh * 0.21;
      const scrH = mh * 0.27;
      const wy0 = scrTop + scrH * 0.5;
      const scopeTitleMap = {
        ultrasound: 'A-Tarama Yankı Osiloskobu (Tx → Eko)',
        sonar: 'Akustik Yankı Osiloskobu (Tx → Eko)',
        radar: 'Mikrodalga Yankı Darbe İzi',
        xray: 'X Işını Zayıflama Profili',
        securityXray: 'Bagaj Geçirgenlik Dedektör İzi',
        mri: 'RF Serbest İndüksiyon Sönümü (FID)',
        pet: '511 keV Eşzamanlı Gama Darbeleri',
        radio: '1420 MHz H-I Tayf Alıcı Sinyali',
        metal: 'Girdap Akımı İndüksiyon Tepkisi',
        thermal: 'Kızılötesi Bolometre Işınım Profili'
      };

      // Header status dot + monitor title
      ctx.save();
      ctx.shadowColor = dev.color;
      ctx.shadowBlur = 6 + (state.echoFlash || 0) * 6;
      ctx.fillStyle = (state.echoFlash || 0) > 0.45 ? '#fbbf24' : dev.color;
      ctx.beginPath();
      ctx.arc(wx0 + 4, mTL.y + mh * 0.115, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e6f4f1';
      ctx.font = '650 11.5px system-ui, sans-serif';
      ctx.fillText(scopeTitleMap[state.device] || 'Canlı Dedektör Sinyali', wx0 + 12, mTL.y + mh * 0.115, ww - 14);

      // Recessed oscilloscope viewport + fine graticule grid
      ctx.fillStyle = '#06151b';
      ctx.strokeStyle = 'rgba(94, 138, 150, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(wx0, scrTop, ww, scrH, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(100, 148, 160, 0.16)';
      ctx.lineWidth = 0.8;
      for (let gxI = 1; gxI < 8; gxI++) {
        const lx = wx0 + (ww * gxI) / 8;
        ctx.beginPath();
        ctx.moveTo(lx, scrTop + 1);
        ctx.lineTo(lx, scrTop + scrH - 1);
        ctx.stroke();
      }
      for (let gyI = 1; gyI < 4; gyI++) {
        const ly = scrTop + (scrH * gyI) / 4;
        ctx.beginPath();
        ctx.moveTo(wx0 + 1, ly);
        ctx.lineTo(wx0 + ww - 1, ly);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(125, 173, 186, 0.42)';
      ctx.beginPath();
      ctx.moveTo(wx0 + 1, wy0);
      ctx.lineTo(wx0 + ww - 1, wy0);
      ctx.stroke();

      // Fizik-güdümlü canlı sinyal izi
      const pts = [];
      const echoU = 0.22 + depthFrac * 0.66;
      const echoAmp = Math.exp(-depthFrac * 0.72) * (0.68 + 0.32 * (state.echoFlash || 0));
      const detVal = clamp(state.detIntensity ?? 0.5, 0.05, 1);
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        let s = 0;
        if (['ultrasound', 'sonar', 'radar'].includes(state.device)) {
          const txSpike = Math.exp(-Math.pow((u - 0.08) / 0.025, 2)) * Math.sin((u - 0.08) * 140);
          const rxEcho = echoAmp * Math.exp(-Math.pow((u - echoU) / 0.036, 2)) * Math.sin((u - echoU) * 110 - state.tScan * 6);
          s = txSpike * 0.92 + rxEcho * 0.88;
        } else if (state.device === 'mri') {
          const env = Math.exp(-u * 3.4) * (0.75 + 0.25 * Math.sin(state.tScan * 2.5));
          s = env * Math.sin(u * Math.PI * 18 - state.tScan * 7);
        } else if (state.device === 'pet') {
          const p1 = Math.exp(-Math.pow((u - 0.30) / 0.024, 2));
          const p2 = Math.exp(-Math.pow((u - 0.70) / 0.024, 2));
          const mod = 0.65 + 0.35 * Math.sin(state.tScan * 8);
          s = (p1 + p2) * mod * 0.92 - 0.25;
        } else if (state.device === 'securityXray' || state.device === 'xray') {
          const base = (detVal - 0.5) * 1.4;
          const dip = Math.exp(-Math.pow((u - ((state.tScan * 0.28) % 1)) / 0.09, 2)) * (1 - detVal) * 0.9;
          s = clamp(base - dip + 0.08 * Math.sin(u * 26 - state.tScan * 5), -0.95, 0.95);
        } else if (state.device === 'metal') {
          const peak = detVal * Math.exp(-Math.pow((u - 0.5) / 0.14, 2));
          s = (0.14 + peak * 0.84) * Math.sin(u * Math.PI * 12 - state.tScan * 6);
        } else if (state.device === 'radio') {
          const line = 0.82 * Math.exp(-Math.pow((u - 0.52) / 0.06, 2));
          const noise = 0.10 * Math.sin(u * 95 + state.tScan * 9) * Math.cos(u * 43 - state.tScan * 5);
          s = (line + noise) * 0.95 - 0.22;
        } else {
          const core = Math.exp(-Math.pow((u - 0.5) / 0.22, 2)) * (0.8 + 0.15 * Math.sin(state.tScan * 3));
          s = core * 1.15 - 0.35;
        }
        pts.push({
          x: wx0 + 2 + u * (ww - 4),
          y: wy0 - clamp(s, -1, 1) * scrH * 0.42
        });
      }
      const areaGrad = ctx.createLinearGradient(0, scrTop, 0, scrTop + scrH);
      areaGrad.addColorStop(0, lab._withAlpha(dev.color, 0.34));
      areaGrad.addColorStop(0.5, lab._withAlpha(dev.color, 0.08));
      areaGrad.addColorStop(1, lab._withAlpha(dev.color, 0.28));
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, wy0);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, wy0);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.shadowColor = lab._withAlpha(dev.color, 0.85);
      ctx.shadowBlur = 7;
      ctx.strokeStyle = dev.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      const headPt = pts[Math.floor(((state.tScan * 0.45) % 1) * (pts.length - 1))];
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Accent-striped ionizing / non-ionizing badge pill
      const badgeY = mTL.y + mh * 0.54;
      const badgeH = mh * 0.17;
      const badgeAccent = isIonizing ? '#f87171' : '#34d399';
      ctx.fillStyle = isIonizing ? 'rgba(127, 29, 29, 0.45)' : 'rgba(6, 78, 59, 0.48)';
      ctx.strokeStyle = lab._withAlpha(badgeAccent, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(wx0, badgeY, ww, badgeH, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = badgeAccent;
      ctx.beginPath();
      ctx.roundRect(wx0, badgeY, 3.8, badgeH, [5, 0, 0, 5]);
      ctx.fill();
      ctx.font = '650 11px system-ui, sans-serif';
      ctx.fillStyle = isIonizing ? '#fecaca' : '#a7f3d0';
      ctx.fillText(isIonizing ? 'İyonlaştırıcı' : 'İyonlaştırıcı değil', wx0 + 10, badgeY + badgeH * 0.5, ww - 16);

      ctx.fillStyle = '#d4e8e6';
      ctx.fillText(dev.waveType, wx0, mTL.y + mh * 0.80, ww);
      ctx.fillStyle = '#b9d6d8';
      ctx.font = '600 10px ui-monospace, monospace';
      const wavelengthLabel = dev.lambdaM ? `λ ≈ ${sci(dev.lambdaM, 2)} m` : 'Yakın alan';
      drawRichCtxText(ctx, `f ≈ ${deviceFrequency(dev.freqHz)} Hz   ${wavelengthLabel}`, wx0, mTL.y + mh * 0.92, ww);

      // Spectrum energy strip with gradient underline bar & active pointer triangle notch
      const bands = compact
        ? ['USG', 'MR', 'Mikro', 'KÖ', 'Görünür', 'X', 'PET']
        : ['Ses (USG)', 'Radyo (MR)', 'Mikrodalga', 'Kızılötesi', 'Görünür', 'X ışını', 'Gama (PET)'];
      const bandY = compact ? -4.08 : -2.12;
      const bandLeft = lab.toScreen(compact ? -2.95 : -5.4, bandY);
      const bandRight = lab.toScreen(compact ? 2.95 : 5.85, bandY);
      const totalBW = bandRight.x - bandLeft.x;
      const bw = totalBW / bands.length;
      const bh = clamp(lab.scale * 0.48, 17, 30);

      bands.forEach((name, i) => {
        const active = i === dev.bandIdx;
        const x = bandLeft.x + i * bw + 1;
        const pw = bw - 2;
        if (active) {
          ctx.save();
          ctx.shadowColor = lab._withAlpha(dev.color, 0.55);
          ctx.shadowBlur = 7;
          ctx.fillStyle = '#173c48';
          ctx.strokeStyle = dev.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(x, bandLeft.y, pw, bh, 5);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          // Active pointer triangle notch above active band
          const midX = x + pw * 0.5;
          ctx.fillStyle = dev.color;
          ctx.beginPath();
          ctx.moveTo(midX, bandLeft.y - 1.5);
          ctx.lineTo(midX - 4.5, bandLeft.y - 7);
          ctx.lineTo(midX + 4.5, bandLeft.y - 7);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = c.pillBg;
          ctx.strokeStyle = c.pillBorder;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x, bandLeft.y, pw, bh, 4);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = active ? '#f3faf9' : c.text;
        ctx.textAlign = 'center';
        ctx.font = active ? '700 10px system-ui, sans-serif' : '600 10px system-ui, sans-serif';
        ctx.fillText(name, x + pw / 2, bandLeft.y + bh / 2, bw - 6);
      });

      const specGrad = ctx.createLinearGradient(bandLeft.x, 0, bandRight.x, 0);
      specGrad.addColorStop(0, '#06b6d4');
      specGrad.addColorStop(0.22, '#3b82f6');
      specGrad.addColorStop(0.42, '#10b981');
      specGrad.addColorStop(0.60, '#f59e0b');
      specGrad.addColorStop(0.76, '#ec4899');
      specGrad.addColorStop(0.88, '#8b5cf6');
      specGrad.addColorStop(1, '#ef4444');
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.roundRect(bandLeft.x + 1, bandLeft.y + bh + 3.5, totalBW - 2, 3, 1.5);
      ctx.fill();
      ctx.restore();

      lab.queueLabel(dev.name, gx, gy + 2.25, { color: dev.color, bold: true });
      const devList = ['xray', 'mri', 'ultrasound', 'sonar', 'radar', 'radio', 'securityXray', 'metal', 'pet', 'thermal'];
      const dvIdx = Math.max(0, devList.indexOf(state.device));
      lab.registerScrubHandle(
        'wave_device',
        gx,
        gy - 2.35,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : dvIdx;
          state.device = devList[clamp(Math.round(base + dxPx / 42), 0, devList.length - 1)];
          state.syncUI?.();
        },
        { radius: 22, color: dev.color, axis: 'x', hint: '⇄ Cihaz seç', getValue: () => dvIdx }
      );
      lab.registerScrubHandle(
        'scan_speed',
        gx + 2.4,
        gy,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.scanSpeed;
          state.scanSpeed = clamp(Number((Math.round((base + dxPx / 80) * 10) / 10).toFixed(1)), 0.4, 2.5);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Tarama hızı', getValue: () => state.scanSpeed }
      );
    },
    measure(state) {
      const dev = this.deviceInfo(state);
      const idx = DEVICE_KEYS.indexOf(state.device) + 1;
      const wavelength = dev.lambdaM ? sci(dev.lambdaM, 2) : '—';
      const ionizing = dev.ionizing.startsWith('Evet') ? 'Evet' : 'Hayır';
      const depthM = Math.max(0.05, (Number(state.targetDepthCm) || 30) / 100);
      const isAcoustic = state.device === 'ultrasound' || state.device === 'sonar';
      const propSpeed = state.device === 'ultrasound' ? 1540 : (state.device === 'sonar' ? 1500 : CONST.c);
      const rtSec = (2 * depthM) / propSpeed;
      const hasEcho = isAcoustic || state.device === 'radar';
      const rtDisplay = !hasEcho ? '—' : isAcoustic ? `${fmt(rtSec * 1e6, 1)} µs` : `${fmt(rtSec * 1e9, 2)} ns`;
      return {
        metrics: [
          { label: 'Sinyal türü', value: dev.waveType, unit: '' },
          { label: 'Örnek frekans', value: deviceFrequency(dev.freqHz), unit: 'Hz' },
          { label: 'Dalga boyu', value: wavelength, unit: dev.lambdaM ? 'm' : '' },
          { label: 'Yankı süresi', value: rtDisplay, unit: '' },
          { label: 'İyonlaştırıcı mı?', value: ionizing, unit: '' }
        ],
        headers: ['Cihaz', 'f (Hz)', 'λ (m)', 'd (cm)', 'Yankı süresi', 'İyonlaştırıcı'],
        row: [dev.name, deviceFrequency(dev.freqHz), wavelength, hasEcho || ['xray', 'mri', 'pet'].includes(state.device) ? fmt(depthM * 100, 0) : '—', rtDisplay, ionizing],
        plot: {
          title: `Karşılaştırılan cihazlar · ${dev.name}`,
          xLabel: 'Cihaz sırası (artan frekans)',
          yLabel: 'log₁₀(f / Hz)',
          xMin: 0.5,
          xMax: DEVICE_KEYS.length + 0.5,
          xTicks: DEVICE_KEYS.map((_, index) => index + 1),
          yMin: 3,
          yMax: 21,
          color: dev.color,
          curveFn: (xPos) => {
            const clamped = clamp(xPos, 1, DEVICE_KEYS.length);
            const i0 = Math.min(DEVICE_KEYS.length - 1, Math.max(0, Math.floor(clamped) - 1));
            const i1 = Math.min(DEVICE_KEYS.length - 1, i0 + 1);
            const frac = clamped - (i0 + 1);
            const y0 = Math.log10(IMAGING_DEVICES[DEVICE_KEYS[i0]].freqHz);
            const y1 = Math.log10(IMAGING_DEVICES[DEVICE_KEYS[i1]].freqHz);
            return y0 + (y1 - y0) * frac;
          },
          referencePoints: DEVICE_KEYS.map((key, index) => ({ x: index + 1, y: Math.log10(IMAGING_DEVICES[key].freqHz) })),
          point: { x: Math.max(1, idx), y: Math.log10(dev.freqHz) }
        }
      };
    }
  },

  // =========================================================================
  // 12. FİZ.12.4.4 — Yarı İletkenler: P-N Eklemi, Diyot ve LED Işıması
  // =========================================================================
  {
    code: 'FİZ.12.4.4',
    enrichment: true,
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Yarı İletkenler ve Işık Diyodu',
    skill: 'FBAB9 • Modelleme',
    outcome: 'LED’in elektrik devresindeki görevini gözlemleyerek yarı iletkenlerin aydınlatma, gösterge ve ekranlarda nasıl kullanıldığını açıklar.',
    context: 'LED, ekran ve aydınlatmada ışık üretir. Diyotlar devrede akım yönünü denetlemek, transistörler ise sinyali anahtarlamak veya yükseltmek için kullanılabilir.',
    steps: [
      'Tahmin Et: Bir LED’i devreye ters bağlarsan daha sönük mü yanar, yoksa hiç akım geçirmez mi? Renk ile eşik gerilimi arasında ilişki var mı?',
      'Gözle: Gerilimi negatiften pozitife artırarak eşik geçişini izle; ardından zenginleştirme görünümünde bant aralığını E_g değiştirip yayılan rengi kaydet.',
      'Açıkla: LED’in tek yönlü akım iletimini ve daha büyük bant aralığının neden daha kısa dalga boylu (yüksek enerjili) ışık ürettiğini açıkla.'
    ],
    misconception: 'Bir LED’in devreye bağlanma yönünün önemsiz olduğu düşünülebilir. Modelde ters bağlantıda görünür ışık üretilmez.',
    boundary: 'Devrede akımı sınırlayan 100 Ω seri direnç vardır. Ters kaçak ve ters kırılma ihmal edilir. Bant aralığı ve P–N eklemi ayrıntıları zenginleştirme görünümündedir.',
    sources: [
      { label: 'OpenStax · Yarı iletkenler ve katkılandırma', url: 'https://openstax.org/books/university-physics-volume-3/pages/9-6-semiconductors-and-doping' },
      { label: 'OpenStax · Yarı iletken aygıtlar ve LED', url: 'https://openstax.org/books/university-physics-volume-3/pages/9-7-semiconductor-devices' }
    ],
    legend: [
      { color: PALETTE.red, label: 'P-Tipi Oyuklar (+)' },
      { color: PALETTE.blue, label: 'N-Tipi Elektronlar (−)' },
      { color: PALETTE.amber, label: 'Işık Diyodu Fotonları' }
    ],
    controls: [
      { id: 'lesson', label: 'İnceleme düzeyi', type: 'select', default: 'circuit', options: [
        { value: 'circuit', label: 'LED devresi' },
        { value: 'junction', label: 'Eklemin iç yapısı · zenginleştirme' }
      ] },
      { id: 'voltage', label: 'Gerilim', min: -3.0, max: 3.5, step: 0.1, default: 2.2, unit: 'V' },
      { id: 'Eg', label: 'Bant Aralığı', min: 1.70, max: 3.10, step: 0.05, default: 2.00, unit: 'eV', visibleWhen: st => st.lesson === 'junction' }
    ],
    presets: [
      { label: 'Kırmızı Işık Diyodu', values: { voltage: 2.2, Eg: 1.90 } },
      { label: 'Yeşil Işık Diyodu', values: { voltage: 2.6, Eg: 2.35 } },
      { label: 'Mavi Işık Diyodu', values: { voltage: 3.1, Eg: 2.75 } },
      { label: 'Ters Kutuplama', values: { voltage: -2.0, Eg: 2.00 } }
    ],
    probe: {
      question: 'Seri dirençli LED devresindeki kaynak gerilimi ters çevrildiğinde görünür ışık neden söner?',
      options: ['Diyottan geçen akım yaklaşık sıfıra iner.', 'Diyodun rengi beyaza döner.', 'Seri direncin değeri sıfıra iner.', 'Diyot yerine transistör oluşur.'],
      correct: 0,
      explanation: 'LED, devreye uygun yönde bağlanıp yeterli gerilim uygulandığında gözle görülür ışık yayar. Modelde ters bağlantıda akım ihmal edilir.'
    },
    init(state) {
      state.tFlow = 0;
    },
    update(state, dt) {
      state.tFlow = (state.tFlow + dt * 2.2) % 1.0;
    },
    render2D(lab, state) {
      lab.setView(0, 0.43, 11.4, '', 7.85);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const lambdaNm = CONST.hc_eVnm / state.Eg;
      const ledColor = wavelengthToColor(lambdaNm);
      const { currentMA: iMa, junctionVoltage, depletionRatio, lit } = ledCircuit(state.voltage, state.Eg);
      const vBi = state.Eg * 0.85;
      const depHalf = 0.48 * depletionRatio;

      if (state.lesson !== 'junction') {
        lab.setView(0, 0.25, 9.8, '', 5.35);
        const panel = [[-4.55, 1.98], [4.55, -1.88]];
        lab.drawCircuitPanel(...panel[0], ...panel[1]);
        const wire = [[-3.45, 0.65], [-0.65, 0.65], [0.70, 0.65], [3.45, 0.65], [3.45, -1.08], [-3.45, -1.08], [-3.45, 0.65]];
        ctx.save();
        ctx.strokeStyle = lit ? (lab.isDark ? '#e2e8f0' : '#334155') : c.textMuted;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < wire.length; i++) {
          const p = lab.toScreen(...wire[i]);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        // Luminous radial halo around LED when forward-biased and conducting
        const ledCenter = lab.toScreen(0.0, 0.65);
        if (lit) {
          const haloR = clamp(lab.scale * 1.35, 36, 86);
          const halo = ctx.createRadialGradient(ledCenter.x, ledCenter.y, 4, ledCenter.x, ledCenter.y, haloR);
          halo.addColorStop(0, lab._withAlpha(ledColor, 0.65));
          halo.addColorStop(0.45, lab._withAlpha(ledColor, 0.22));
          halo.addColorStop(1, lab._withAlpha(ledColor, 0));
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(ledCenter.x, ledCenter.y, haloR, 0, Math.PI * 2);
          ctx.fill();
        }
        // Animated current flow dots along closed loop when conducting
        if (lit) {
          const segs = [
            [[-3.45, -1.08], [-3.45, 0.65]],
            [[-3.45, 0.65], [3.45, 0.65]],
            [[3.45, 0.65], [3.45, -1.08]],
            [[3.45, -1.08], [-3.45, -1.08]]
          ];
          ctx.fillStyle = PALETTE.amber;
          for (const [aPt, bPt] of segs) {
            for (let k = 0; k < 3; k++) {
              const u = (state.tFlow + k / 3) % 1;
              const dp = lab.toScreen(lerp(aPt[0], bPt[0], u), lerp(aPt[1], bPt[1], u));
              ctx.beginPath();
              ctx.arc(dp.x, dp.y, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        studioArt.ledPackage(ctx,ledCenter.x,ledCenter.y,lab.scale,ledColor,lit);
        // Keep a small schematic symbol below the physical device.
        ctx.save();ctx.translate(ledCenter.x,ledCenter.y+lab.scale*.41);
        ctx.scale(lab.scale,lab.scale);ctx.strokeStyle=c.text;ctx.lineWidth=.03;
        ctx.beginPath();ctx.moveTo(-.37,0);ctx.lineTo(.37,0);
        ctx.moveTo(.14,-.148);ctx.lineTo(.14,.148);ctx.stroke();
        ctx.beginPath();ctx.moveTo(-.14,-.148);ctx.lineTo(.14,0);ctx.lineTo(-.14,.148);ctx.closePath();
        ctx.fillStyle=lit?ledColor:c.textMuted;ctx.fill();ctx.stroke();
        ctx.restore();
        ctx.restore();
        lab.drawBlock(2.18, 0.65, 1.06, 0.42, { color: '#b4834b', label: '100 Ω' });
        lab.drawBlock(-2.50, -1.08, 1.32, 0.62, { color: '#334155', label: `${fmt(state.voltage, 1)} V` });
        const fwdBias = state.voltage >= 0;
        lab.queueLabel(fwdBias ? '+' : '−', -3.32, -0.78, { color: fwdBias ? PALETTE.red : PALETTE.blue, bold: true });
        lab.queueLabel(fwdBias ? '−' : '+', -1.68, -0.78, { color: fwdBias ? PALETTE.blue : PALETTE.red, bold: true });
        lab.queueLabel('Anot', -1.27, 0.15);
        lab.queueLabel('Katot', 1.30, 0.15);
        lab.queueLabel(lit ? 'LED ışık yayıyor' : 'LED sönük', 0, 2.48, { color: lit ? ledColor : c.text, bold: true });
        if (lit) {
          lab.drawLightRay(-0.35, 1.25, -0.01, 2.16, { color: ledColor });
          lab.drawLightRay(0.32, 1.23, 0.84, 2.11, { color: ledColor });
        }
        // Mount mA ammeter directly inline on the right circuit branch (x=3.45) so it is physically wired in series
        lab.drawAnalogGauge(3.45, -0.22, 0.68, iMa, 25, 'Akım', 'mA', lit ? ledColor : PALETTE.slate);
        lab.registerScrubHandle(
          'led_voltage',
          -2.5,
          -1.08,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : state.voltage;
            state.voltage = clamp(Math.round((base + dxPx / 40) * 10) / 10, -3.0, 3.5);
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Gerilim V', getValue: () => state.voltage }
        );
        return;
      }

      // Laboratory optical bench under circuit
      lab.drawLabBench(-2.65, -5.2, 5.2, { thickness: 0.30, ticks: false });

      // P-type (left) and N-type (right) semiconductor crystal wafers with gold electrode contacts & epoxy LED dome
      const pTL = lab.toScreen(-3.1, 0.95);
      const pBR = lab.toScreen(0, -0.95);
      const nBR = lab.toScreen(3.1, -0.95);
      const wTot = nBR.x - pTL.x;
      const hTot = pBR.y - pTL.y;
      const hardwareScale = clamp(lab.scale / 60, 0.43, 1);
      const carrierRadius = 6.8 * hardwareScale;

      ctx.save();
      // External circuit wiring loop from gold anode/cathode down to DC PSU & 100 Ω resistor
      const wL = lab.toScreen(-3.22, 0);
      const wR = lab.toScreen(3.22, 0);
      const wOutL = lab.toScreen(-4.15, 0);
      const wOutR = lab.toScreen(4.15, 0);
      const wBotL = lab.toScreen(-4.15, -2.05);
      const wBotR = lab.toScreen(4.15, -2.05);
      ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(wL.x, wL.y);
      ctx.lineTo(wOutL.x, wOutL.y);
      ctx.lineTo(wBotL.x, wBotL.y);
      ctx.lineTo(wBotR.x, wBotR.y);
      ctx.lineTo(wOutR.x, wOutR.y);
      ctx.lineTo(wR.x, wR.y);
      ctx.stroke();

      // Variable DC Power Supply Module on bottom-left wire
      const psuP = lab.toScreen(-1.55, -2.05);
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#f1f5f9';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(psuP.x - 42 * hardwareScale, psuP.y - 16 * hardwareScale, 84 * hardwareScale, 32 * hardwareScale, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.voltage > 0.01 ? '+' : ''}${fmt(state.voltage, 1)} V`, psuP.x, psuP.y, 75 * hardwareScale);
      // Dynamic polarity signs
      const fwd = state.voltage >= 0;
      ctx.font = '700 11px "Outfit", sans-serif';
      ctx.fillStyle = fwd ? PALETTE.red : PALETTE.blue;
      ctx.fillText(fwd ? '+' : '−', psuP.x - 52 * hardwareScale, psuP.y - 8 * hardwareScale);
      ctx.fillStyle = fwd ? PALETTE.blue : PALETTE.red;
      ctx.fillText(fwd ? '−' : '+', psuP.x + 52 * hardwareScale, psuP.y - 8 * hardwareScale);

      // 100 Ω Series Protection Resistor on bottom-right wire
      const resP = lab.toScreen(1.55, -2.05);
      ctx.fillStyle = '#d6b483';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(resP.x - 28 * hardwareScale, resP.y - 9 * hardwareScale, 56 * hardwareScale, 18 * hardwareScale, 4);
      ctx.fill();
      ctx.stroke();
      // Color bands (brown-black-brown = 100 Ohm)
      ['#78350f', '#0f172a', '#78350f', '#eab308'].forEach((bc, bi) => {
        ctx.fillStyle = bc;
        ctx.fillRect(resP.x + (-18 + bi * 11) * hardwareScale, resP.y - 8 * hardwareScale, 4 * hardwareScale, 16 * hardwareScale);
      });
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('R = 100 Ω', resP.x, resP.y + 9 * hardwareScale + 8);

      // Transparent epoxy LED encapsulation dome above P-N wafer
      ctx.fillStyle = lit ? `${ledColor}1c` : (lab.isDark ? 'rgba(148,163,184,0.07)' : 'rgba(148,163,184,0.14)');
      ctx.strokeStyle = lit ? `${ledColor}99` : 'rgba(148,163,184,0.38)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pBR.x, pTL.y, wTot * 0.42, Math.PI, 0, false);
      ctx.fill();
      ctx.stroke();

      // P-type crystal gradient
      const pGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pBR.y);
      pGrad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
      pGrad.addColorStop(1, 'rgba(185, 28, 28, 0.16)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, hTot);

      // N-type crystal gradient
      const nGrad = ctx.createLinearGradient(pBR.x, pTL.y, nBR.x, nBR.y);
      nGrad.addColorStop(0, 'rgba(29, 78, 216, 0.16)');
      nGrad.addColorStop(1, 'rgba(59, 130, 246, 0.38)');
      ctx.fillStyle = nGrad;
      ctx.fillRect(pBR.x, pTL.y, nBR.x - pBR.x, hTot);
      studioArt.crystal(ctx,pTL.x,pTL.y,wTot,hTot);
      for(const y of [pTL.y-6,pBR.y])studioArt.metal(ctx,pTL.x,y,wTot,6,true);

      // Depletion zone with internal electric field barrier shading
      const dL = lab.toScreen(-depHalf, 0.95);
      const dR = lab.toScreen(depHalf, -0.95);
      const depGrad = ctx.createLinearGradient(dL.x, 0, dR.x, 0);
      depGrad.addColorStop(0, 'rgba(239, 68, 68, 0.15)');
      depGrad.addColorStop(0.5, lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(241, 245, 249, 0.80)');
      depGrad.addColorStop(1, 'rgba(59, 130, 246, 0.15)');
      ctx.fillStyle = depGrad;
      ctx.fillRect(dL.x, dL.y, dR.x - dL.x, dR.y - dL.y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(dL.x, dL.y, dR.x - dL.x, dR.y - dL.y);
      ctx.setLineDash([]);

      // Gold metallic anode (left) and cathode (right) ohmic contact plates
      const goldL = ctx.createLinearGradient(pTL.x - 10, pTL.y, pTL.x, pBR.y);
      goldL.addColorStop(0, '#92400e');
      goldL.addColorStop(0.5, '#fde68a');
      goldL.addColorStop(1, '#b45309');
      ctx.fillStyle = goldL;
      ctx.fillRect(pTL.x - 9, pTL.y, 9, hTot);
      ctx.fillRect(nBR.x, pTL.y, 9, hTot);

      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2.0;
      ctx.strokeRect(pTL.x, pTL.y, wTot, hTot);

      // Top-Left Inset Energy Band Diagram (E_c / E_v / E_g)
      const bTL = lab.toScreen(-5.22, 3.52);
      const bBR = lab.toScreen(-2.65, 1.63);
      const bw = bBR.x - bTL.x;
      const bh = bBR.y - bTL.y;
      const darkBand = lab.isDark;
      ctx.fillStyle = darkBand ? 'rgba(9, 14, 28, 0.88)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = darkBand ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bTL.x, bTL.y, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = darkBand ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 9px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Bant aralığı · ${fmt(state.Eg, 2)} eV`, bTL.x + bw * 0.5, bTL.y + bh * 0.19, bw - 8);

      // Conduction band E_c and Valence band E_v stepping across junction barrier
      const barrierPx = clamp((vBi - junctionVoltage) * 0.10, 0.05, 0.29) * bh;
      const ycP = bTL.y + bh * 0.40;
      const ycN = ycP + barrierPx;
      const gapPx = clamp(state.Eg * 0.085, 0.14, 0.25) * bh;
      const bxL = bTL.x + bw * 0.11;
      const bxM1 = bTL.x + bw * 0.40;
      const bxM2 = bTL.x + bw * 0.60;
      const bxR = bBR.x - bw * 0.11;

      ctx.strokeStyle = PALETTE.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bxL, ycP); ctx.lineTo(bxM1, ycP); ctx.lineTo(bxM2, ycN); ctx.lineTo(bxR, ycN);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(bxL, ycP + gapPx); ctx.lineTo(bxM1, ycP + gapPx); ctx.lineTo(bxM2, ycN + gapPx); ctx.lineTo(bxR, ycN + gapPx);
      ctx.stroke();
      ctx.restore();

      // Charge carriers (holes in P, electrons in N)
      const flowShift = iMa > 0.2 ? state.tFlow * 0.65 : 0;
      for (let row = -0.58; row <= 0.58; row += 0.58) {
        for (let col = 0; col < 3; col++) {
          const hx = -2.75 + col * 0.68 + flowShift;
          if (hx < -depHalf + 0.05 || iMa > 0.5) {
            const hp = lab.toScreen(Math.min(hx, -0.08), row);
            ctx.save();
            ctx.strokeStyle = PALETTE.red;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(hp.x, hp.y, carrierRadius, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = PALETTE.red;
            drawRichText(ctx, '+', hp.x, hp.y, 5 + 5.5 * hardwareScale, '700', 'center');
            ctx.restore();
          }
          const ex = 2.75 - col * 0.68 - flowShift;
          if (ex > depHalf - 0.05 || iMa > 0.5) {
            const ep = lab.toScreen(Math.max(ex, 0.08), row);
            ctx.save();
            ctx.fillStyle = PALETTE.blue;
            ctx.beginPath(); ctx.arc(ep.x, ep.y, carrierRadius, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            drawRichText(ctx, '−', ep.x, ep.y, 5 + 5.5 * hardwareScale, '700', 'center');
            ctx.restore();
          }
        }
      }

      // LED recombination glow & emitted photon rays when conducting
      if (lit) {
        const glowAlpha = clamp(iMa / 15, 0.18, 0.92);
        const topCtr = lab.toScreen(0, 1.1);
        ctx.save();
        const grad = ctx.createRadialGradient(topCtr.x, topCtr.y, 4, topCtr.x, topCtr.y, 105 * hardwareScale);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, ledColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = glowAlpha * 0.6;
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(topCtr.x, topCtr.y, 105 * hardwareScale, 0, Math.PI * 2); ctx.fill();

        // Recombination spark flash along junction x = 0
        const jCtr = lab.toScreen(0, 0);
        const jGrad = ctx.createRadialGradient(jCtr.x, jCtr.y, 2, jCtr.x, jCtr.y, 22 * hardwareScale);
        jGrad.addColorStop(0, '#ffffff');
        jGrad.addColorStop(0.5, ledColor);
        jGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(state.tFlow * Math.PI * 2);
        ctx.fillStyle = jGrad;
        ctx.beginPath(); ctx.arc(jCtr.x, jCtr.y, 22 * hardwareScale, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        [-0.75, 0, 0.75].forEach((dx) => {
          lab.drawLightRay(dx * 0.22, 1.0, dx * 1.45, 2.42, { color: ledColor });
        });
      }

      lab.queueLabel('P-Tipi (Oyuk)', -2.15, -1.32, { color: PALETTE.red });
      lab.queueLabel('N-Tipi (Elektron)', 2.15, -1.32, { color: PALETTE.blue });
      lab.queueLabel('Tükenme Bölgesi', 0, -1.32, { color: c.textMuted });
      const biasTxt = state.voltage < 0
        ? 'Ters kutuplama · Akım ≈ 0'
        : (lit ? `Işık yayılıyor · ${fmt(lambdaNm, 0)} nm` : 'Işık algılama sınırının altında');
      lab.queueLabel(biasTxt, 0.35, 3.92, { color: lit ? ledColor : PALETTE.amber });

      // Live analog diode milliammeter in upper-right clear zone
      lab.drawAnalogGauge(4.25, 1.85, 0.72, iMa, 20, 'I', 'mA', lit ? ledColor : PALETTE.slate, false);
      lab.registerScrubHandle(
        'led_voltage',
        0,
        -2.1,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.voltage;
          state.voltage = clamp(Math.round((base + dxPx / 40) * 10) / 10, -3.0, 3.5);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Gerilim V', getValue: () => state.voltage }
      );
      lab.registerScrubHandle(
        'led_eg',
        0,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.Eg;
          state.Eg = clamp(Math.round((base - dyPx / 120) * 20) / 20, 1.7, 3.1);
          state.syncUI?.();
        },
        { radius: 20, color: ledColor, axis: 'y', hint: '↕ Bant aralığı E_g', getValue: () => state.Eg }
      );
    },
    measure(state) {
      const { currentMA: iMa, junctionVoltage, depletionRatio, lit } = ledCircuit(state.voltage, state.Eg);
      const lambdaNm = CONST.hc_eVnm / state.Eg;
      const detail = state.lesson === 'junction';
      const metrics = [
        { label: 'Diyot Akımı I', value: fmt(iMa, 2), unit: 'mA' },
        { label: 'Işık Yayıldığında λ', value: lit ? fmt(lambdaNm, 0) : '—', unit: lit ? 'nm' : '' }
      ];
      if (detail) {
        metrics.push({ label: 'Bağıl Tükenme Genişliği', value: fmt(depletionRatio, 2), unit: '×' },
          { label: 'Eklem Gerilimi', value: fmt(junctionVoltage, 2), unit: 'V' });
      } else {
        metrics.push({ label: 'LED', value: lit ? 'Yanıyor' : 'Sönük', unit: '' });
      }
      return {
        metrics,
        headers: detail ? ['V (V)', 'E_g (eV)', 'I (mA)', 'λ (nm)'] : ['V (V)', 'I (mA)', 'LED'],
        row: detail ? [fmt(state.voltage, 1), fmt(state.Eg, 2), fmt(iMa, 2), lit ? fmt(lambdaNm, 0) : '—']
          : [fmt(state.voltage, 1), fmt(iMa, 2), lit ? 'Yanıyor' : 'Sönük'],
        plot: {
          title: 'Diyot Akım – Gerilim Eğrisi',
          xLabel: 'Gerilim (V)',
          yLabel: 'I (mA)',
          xMin: -3.0,
          xMax: 3.5,
          yMin: 0,
          yMax: 25,
          color: wavelengthToColor(lambdaNm),
          curveFn: (vv) => ledCircuit(vv, state.Eg).currentMA,
          point: { x: state.voltage, y: iMa }
        }
      };
    }
  },

  // =========================================================================
  // 13. FİZ.12.4.5 — Süper İletkenlik: Meissner Levitasyonu ve Kritik Sıcaklık T_c
  // =========================================================================
  {
    code: 'FİZ.12.4.5',
    enrichment: true,
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: true,
    title: 'Süper İletkenlik ve Manyetik Kaldırma',
    skill: 'FBAB8 • Bilimsel Çıkarım',
    outcome: 'Süper iletken bir malzemenin kritik sıcaklık altında elektrik direncinin sıfıra düştüğünü ve manyetik alan çizgilerini dışlayarak (Meissner etkisi) mıknatısı havada tuttuğunu analiz eder.',
    context: 'Bazı manyetik trenlerde, MR cihazlarında ve parçacık hızlandırıcılarında süper iletken mıknatıslar kullanılır. Bobinden sürekli akım geçerken ideal modelde elektriksel direnç kaybı yoktur. Soğutma sistemi enerji tüketir.',
    steps: [
      'Tahmin Et: Bir süper iletken kritik sıcaklığın altına soğutulduğunda direnci çok mu küçülür, yoksa sıfıra mı düşer? Manyetik alan çizgilerine ne olur?',
      'Gözle: Malzeme seçip sıcaklığı T_c altına indir; manyetik alanı B artırarak normal, karma ve süper iletken bölgeleri ile mıknatıs levitasyonunu izle.',
      'Açıkla: Süper iletkenliği sıradan iyi iletkenlikten ayıran iki temel ölçütü (sıfır direnç ve Meissner akı dışlaması) açıkla.'
    ],
    misconception: 'Süper iletkenlerin yalnızca çok düşük dirençli iyi iletkenler olduğu sanılır; oysa süper iletkenlikte direnç tam sıfırdır ve ek olarak Meissner manyetik dışlaması gerçekleşir.',
    boundary: 'Kritik alan eğrileri temsili ve izotropiktir. Tip II malzemelerde B_c1 ile B_c2 arasında manyetik akı kısmen nüfuz eder. Karma hâlde düşük ölçüm akımı ve sabit akı girdapları varsayılır. Normal direnç ve levitasyon yüksekliği şematiktir.',
    sources: [
      { label: 'OpenStax · Süper iletkenlik ve Meissner etkisi', url: 'https://openstax.org/books/university-physics-volume-3/pages/9-8-superconductivity' }
    ],
    legend: [
      { color: PALETTE.cyan, label: 'Süper İletken Disk' },
      { color: PALETTE.blue, label: 'Manyetik Alan Çizgileri' },
      { color: PALETTE.red, label: 'Havada Asılı Mıknatıs' }
    ],
    controls: [
      {
        id: 'material',
        type: 'select',
        label: 'Malzeme',
        default: 'ybco',
        options: [
          { value: 'ybco', label: 'YBCO (Tc = 92 K)' },
          { value: 'mgb2', label: 'MgB₂ (Tc = 39 K)' },
          { value: 'nbti', label: 'NbTi (Tc = 9,8 K)' },
          { value: 'hg', label: 'Cıva Hg (Tc = 4,2 K)' }
        ]
      },
      { id: 'tempK', label: 'Sıcaklık', min: 2, max: 140, step: 1, default: 77, unit: 'K' },
      { id: 'fieldB', label: 'Manyetik Alan', min: 0.005, max: 0.60, step: 0.005, default: 0.01, unit: 'T' }
    ],
    presets: [
      { label: 'YBCO – Sıvı Azot', values: { material: 'ybco', tempK: 77, fieldB: 0.01 } },
      { label: 'Normal Hal', values: { material: 'ybco', tempK: 120, fieldB: 0.20 } },
      { label: 'YBCO – Karma Hâl', values: { material: 'ybco', tempK: 77, fieldB: 0.20 } },
      { label: 'Cıva – Düşük Alan', values: { material: 'hg', tempK: 3, fieldB: 0.01 } }
    ],
    probe: {
      question: 'Zayıf manyetik alanda bir malzeme Meissner hâline geçtiğinde aşağıdakilerden hangisi gerçekleşir?',
      options: [
        'Sadece alternatif akımı iletir',
        'Kütlesi sıfıra düşer',
        'Elektrik direnci artar ve manyetik alanı içine çeker',
        'Elektrik direnci sıfırlanır ve manyetik alan çizgilerini dışlar (Meissner etkisi)'
      ],
      correct: 3,
      explanation: 'T < T_c ve B < B_c(T) koşullarında elektrik direnci tam olarak R = 0 Ω olur ve iç manyetik alan sıfırlanarak alan çizgileri dışlanır.'
    },
    _levitationTarget(state) {
      const mat = SUPERCONDUCTORS[state.material] || SUPERCONDUCTORS.ybco;
      const phase = magneticPhase(mat, state.tempK, state.fieldB);
      return phase.superconducting ? (phase.mixed ? 0.55 : 1.05) : 0;
    },
    init(state) {
      state.levH = this._levitationTarget(state);
      state.tBob = 0;
    },
    onControlChange(state, _reason, playing) {
      if (!playing) state.levH = this._levitationTarget(state);
    },
    update(state, dt) {
      state.levH += (this._levitationTarget(state) - state.levH) * -Math.expm1(-6 * dt);
      state.tBob += dt * 2.6;
    },
    render2D(lab, state) {
      lab.setView(0.42, 0.25, 11.6, '', 6.45);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const mat = SUPERCONDUCTORS[state.material] || SUPERCONDUCTORS.ybco;
      const { superconducting: isSC, mixed } = magneticPhase(mat, state.tempK, state.fieldB);
      const scX = -1.15;

      lab.drawLabBench(-1.75, -5.0, 5.8, { thickness: 0.34, ticks: false });

      // Cryogenic capillary thermometer on far left showing T vs T_c
      const thermX = -4.25;
      const thermYBot = -1.62;
      const thermH = 3.35;
      lab.drawThermometer(thermX, thermYBot, thermH, state.tempK, 0, 140);

      const tcFrac = clamp(mat.Tc / 140, 0, 1);
      const tcWorldY = thermYBot + 0.16 + tcFrac * (thermH - 0.32);
      const pTcL = lab.toScreen(thermX - 0.26, tcWorldY);
      const pTcR = lab.toScreen(thermX + 0.36, tcWorldY);
      ctx.save();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(pTcL.x, pTcL.y); ctx.lineTo(pTcR.x, pTcR.y);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`T_c=${fmt(mat.Tc, 0)}K`, thermX + 0.72, tcWorldY, { color: PALETTE.cyan });
      lab.queueLabel(`${fmt(state.tempK, 0)} K`, thermX, thermYBot + thermH + 0.28, { color: isSC ? PALETTE.emerald : PALETTE.red });

      // Cryogenic liquid-nitrogen Dewar vessel & Superconductor ceramic puck
      const diskY = -1.35;
      const dishTL = lab.toScreen(scX - 1.72, diskY + 0.18);
      const dishBR = lab.toScreen(scX + 1.72, -1.75);
      ctx.save();
      const dishGrad = ctx.createLinearGradient(dishTL.x, 0, dishBR.x, 0);
      dishGrad.addColorStop(0, '#1e293b');
      dishGrad.addColorStop(0.5, '#64748b');
      dishGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = dishGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(dishTL.x, dishTL.y, dishBR.x - dishTL.x, dishBR.y - dishTL.y, [2, 2, 8, 8]);
      ctx.fill();
      ctx.stroke();

      // Liquid-nitrogen meniscus & cryogenic vapor mist plumes when T < 100 K
      if (state.tempK < 100) {
        const mistAlpha = clamp((100 - state.tempK) / 80, 0.14, 0.52);
        for (let m = -1.35; m <= 1.35; m += 0.54) {
          const mp = lab.toScreen(scX + m + Math.sin(state.tBob + m * 2) * 0.14, diskY + 0.12);
          const mGrad = ctx.createRadialGradient(mp.x, mp.y, 2, mp.x, mp.y, 34);
          mGrad.addColorStop(0, `rgba(186, 230, 253, ${mistAlpha})`);
          mGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 34, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Superconducting Meissner aura glow around ceramic puck
      if (isSC) {
        const scP = lab.toScreen(scX, diskY);
        const aura = ctx.createRadialGradient(scP.x, scP.y, 12, scP.x, scP.y, 95);
        aura.addColorStop(0, `${mat.color}66`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(scP.x, scP.y, 95, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const pPuck = lab.toScreen(scX, diskY);
      const puckDrawn = drawSimSprite(ctx, 'superconductor_puck', pPuck.x, pPuck.y + 2, clamp(2.85 * lab.scale, 96, 198), {
        maxH: clamp(1.18 * lab.scale, 40, 84),
        shadow: true,
        shadowBlur: 10,
        shadowOffsetY: 3
      });
      if (!puckDrawn) {
        lab.drawBlock(scX, diskY, 2.75, 0.62, { color: isSC ? mat.color : c.metalDark, label: isSC ? 'Süper İletken (R=0)' : 'Normal İletken' });
      } else {
        ctx.save();
        const lblText = isSC ? 'Süper İletken (R=0)' : 'Normal İletken';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        const tw = ctx.measureText(lblText).width + 14;
        ctx.fillStyle = isSC ? 'rgba(6, 78, 59, 0.86)' : 'rgba(15, 23, 42, 0.84)';
        ctx.strokeStyle = isSC ? mat.color : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(pPuck.x - tw * 0.5, pPuck.y - 6, tw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSC ? '#a7f3d0' : '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lblText, pPuck.x, pPuck.y + 3.5);
        ctx.restore();
      }

      // Magnetic field lines with directional arrowheads (penetrating vs Meissner expelled!)
      ctx.save();
      ctx.strokeStyle = PALETTE.blue;
      ctx.fillStyle = PALETTE.blue;
      ctx.lineWidth = 1.9;
      ctx.globalAlpha = 0.78;
      [-1.0, -0.5, 0, 0.5, 1.0].forEach((xOff) => {
        const wx = scX + xOff;
        const pTop = lab.toScreen(wx, 2.15);
        const pBot = lab.toScreen(wx, -1.95);
        ctx.beginPath();
        if (!isSC || (mixed && Math.abs(xOff) <= 0.5)) {
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
        } else {
          const side = xOff >= 0 ? 1 : -1;
          const deflect = scX + (1.68 + Math.abs(xOff) * 0.42) * side;
          const pMid1 = lab.toScreen(wx, -0.45);
          const pOut = lab.toScreen(deflect, diskY);
          const pMid2 = lab.toScreen(wx, -1.88);
          ctx.moveTo(pTop.x, pTop.y);
          ctx.quadraticCurveTo(pMid1.x, pMid1.y, pOut.x, pOut.y);
          ctx.quadraticCurveTo(pMid2.x, pMid2.y, pBot.x, pBot.y);
        }
        ctx.stroke();
        // Downward field arrowhead near top
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y + 12);
        ctx.lineTo(pTop.x - 3.5, pTop.y + 5);
        ctx.lineTo(pTop.x + 3.5, pTop.y + 5);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      // Photorealistic Alnico N-S bar magnet resting flush on puck when normal (0.31 + 0.27 = 0.58) & levitating when superconducting
      const bob = isSC ? Math.sin(state.tBob) * 0.06 : 0;
      const magY = diskY + 0.58 + state.levH + bob;
      lab.drawBarMagnet(scX, magY, 1.75, 0.54, 0);

      // Right Studio Panel: Live R–T Phase Transition Oscilloscope
      const pTL = lab.toScreen(1.75, 2.45);
      const pBR = lab.toScreen(5.75, -1.15);
      const pw = pBR.x - pTL.x;
      const ph = pBR.y - pTL.y;
      ctx.save();
      const darkRt = lab.isDark;
      ctx.fillStyle = darkRt ? 'rgba(9, 14, 28, 0.90)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = darkRt ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      const gx0 = pTL.x + 34;
      const gy0 = pBR.y - 28;
      const gw = pw - 48;
      const gh = ph - 54;

      // Grid
      ctx.strokeStyle = darkRt ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = gy0 - (gh * i) / 4;
        const x = gx0 + (gw * i) / 4;
        ctx.beginPath();
        ctx.moveTo(gx0, y); ctx.lineTo(gx0 + gw, y);
        ctx.moveTo(x, gy0); ctx.lineTo(x, gy0 - gh);
        ctx.stroke();
      }

      // Shaded superconducting region (T < T_c)
      const cutoff = mat.Tc * Math.sqrt(Math.max(0, 1 - state.fieldB / mat.upper));
      const xTc = gx0 + cutoff / 140 * gw;
      ctx.fillStyle = `${mat.color}22`;
      ctx.fillRect(gx0, gy0 - gh, xTc - gx0, gh);
      ctx.strokeStyle = mat.color;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(xTc, gy0); ctx.lineTo(xTc, gy0 - gh);
      ctx.stroke();
      ctx.setLineDash([]);

      // Axes
      ctx.strokeStyle = darkRt ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 - gh); ctx.lineTo(gx0, gy0); ctx.lineTo(gx0 + gw, gy0);
      ctx.stroke();

      // R(T) step-drop curve
      ctx.strokeStyle = mat.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const tk = i;
        const rVal = magneticPhase(mat, tk, state.fieldB).resistance;
        const px = gx0 + (tk / 140) * gw;
        const py = gy0 - clamp(rVal / 1.5, 0, 1) * gh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Live operating dot
      const curR = isSC ? 0 : (0.25 + 0.008 * state.tempK);
      const dotX = gx0 + (state.tempK / 140) * gw;
      const dotY = gy0 - clamp(curR / 1.5, 0, 1) * gh;
      ctx.fillStyle = isSC ? PALETTE.emerald : PALETTE.amber;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darkRt ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = darkRt ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `Direnç – Sıcaklık (${mat.name})`, pTL.x + pw * 0.5, pTL.y + 15, Math.max(24, pw - 12));
      ctx.fillStyle = darkRt ? '#94a3b8' : '#475569';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.fillText('Sıcaklık T (K)', gx0 + gw * 0.5, pBR.y - 8);
      ctx.restore();

      const status = isSC ? (mixed ? 'Karma hâl · Kısmi akı geçişi' : 'Meissner · Akı dışlanıyor') : 'Normal hâl';
      lab.queueLabel(status, -0.4, 2.75, { color: isSC ? PALETTE.emerald : PALETTE.amber });
      lab.registerScrubHandle(
        'sc_temp',
        scX,
        diskY,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.tempK;
          state.tempK = clamp(Math.round(base + dxPx * 0.6), 2, 140);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Sıcaklık T (K)', getValue: () => state.tempK }
      );
      lab.registerScrubHandle(
        'sc_field',
        scX,
        diskY + 1.65,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.fieldB;
          state.fieldB = clamp(Math.round((base - dyPx / 420) * 200) / 200, 0.005, 0.6);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Alan B (T)', getValue: () => state.fieldB }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([1.90, 2.70, 5.25], [0, 1.15, 0], 1.13);
      vp.makeStudioBench(5.1, 3.5, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const iron = pbrMat(vp, 'castIron');
      const dark = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const copper = pbrMat(vp, 'copper');
      const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Insulated cryogenic vessel base, leveling feet, copper cooling coil & flange bolts
      addSolid(vp.track(new THREE.CylinderGeometry(1.64, 1.74, 0.08, 40)), iron, 0, 0.04, 0);
      addContactAO(vp, root, 0, 0.004, 0, 3.68, 3.68);
      const footGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addSolid(footGeo, brass, Math.cos(a) * 1.54, 0.03, Math.sin(a) * 1.54);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(1.5, 1.3, 0.25, 36)), dark, 0, 0.165, 0);
      const vesselLip = addSolid(vp.track(new THREE.TorusGeometry(1.42, 0.060, 10, 48)), steel, 0, 0.31, 0);
      vesselLip.rotation.x = Math.PI / 2;
      const frostRing = addSolid(
        vp.track(new THREE.TorusGeometry(1.34, 0.045, 10, 42)),
        customMat(vp, { color: 0xe0f2fe, roughness: 0.72, metalness: 0.05 }),
        0, 0.29, 0, root, false
      );
      frostRing.rotation.x = Math.PI / 2;
      const coilRing = addSolid(vp.track(new THREE.TorusGeometry(1.44, 0.028, 8, 42)), copper, 0, 0.15, 0, root, false);
      coilRing.rotation.x = Math.PI / 2;
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 6));
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        addSolid(boltGeo, brass, Math.cos(a) * 1.42, 0.36, Math.sin(a) * 1.42, root, false);
      }

      const scMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x06b6d4, roughness: 0.25, metalness: 0.4, emissive: 0x0891b2, emissiveIntensity: 0.25
      }));
      addSolid(vp.track(new THREE.CylinderGeometry(1.05, 1.05, 0.22, 36)), scMat, 0, 0.38, 0);
      const clampGeo = vp.track(new THREE.BoxGeometry(0.14, 0.09, 0.10));
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const cl = addSolid(clampGeo, brass, Math.cos(a) * 1.08, 0.36, Math.sin(a) * 1.08, root, false);
        cl.rotation.y = -a;
      }

      // Left-rear liquid-nitrogen Dewar flask, pressure gauge & insulated transfer line
      const dx = -1.96;
      const dz = -0.62;
      addSolid(vp.track(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 24)), iron, dx, 0.035, dz);
      addContactAO(vp, root, dx, 0.004, dz, 1.04, 1.04);
      addSolid(vp.track(new THREE.CylinderGeometry(0.34, 0.34, 0.92, 24)), steel, dx, 0.52, dz);
      addSolid(vp.track(new THREE.TorusGeometry(0.35, 0.024, 8, 28)), brass, dx, 0.94, dz, root, false).rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.10, 0.14, 0.18, 16)), copper, dx, 1.06, dz);
      addDialGauge(vp, root, dx + 0.26, 0.96, dz + 0.18, 0.17, 0.42);
      const transferCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx + 0.06, 1.12, dz + 0.04),
        new THREE.Vector3(-1.45, 1.08, -0.45),
        new THREE.Vector3(-1.26, 0.58, -0.24),
        new THREE.Vector3(-1.12, 0.32, -0.14)
      ]);
      addSolid(vp.track(new THREE.TubeGeometry(transferCurve, 22, 0.032, 10, false)), copper, 0, 0, 0);

      // Right-rear dual steel riser stanchions supporting digital phase display
      for (const sx of [0.80, 1.82]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.05, 14)), iron, sx, 0.025, -0.22);
        addContactAO(vp, root, sx, 0.004, -0.22, 0.28, 0.28);
        addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.034, 1.92, 12)), steel, sx, 1.00, -0.22);
      }

      // Levitating N-S Magnet with central steel band & chamfered brass end-caps
      const magGroup = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.65, 0.34, 0.65)), customMat(vp, { color: 0xef4444, roughness: 0.3 }), -0.325, 0, 0, magGroup);
      addSolid(vp.track(new THREE.BoxGeometry(0.65, 0.34, 0.65)), customMat(vp, { color: 0x3b82f6, roughness: 0.3 }), 0.325, 0, 0, magGroup);
      addSolid(vp.track(new THREE.BoxGeometry(0.08, 0.355, 0.665)), steel, 0, 0, 0, magGroup, false);
      for (const ex of [-0.66, 0.66]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.04, 0.30, 0.58)), brass, ex, 0, 0, magGroup, false);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 12)), brass, 0, 0.20, 0, magGroup, false);
      root.add(magGroup);

      for (const x of [-0.325, 0.325]) {
        const pole = vp.addSceneLabel(x < 0 ? 'N' : 'S', [x, 0, 0.36], '#ffffff');
        pole.scale.setScalar(0.29);
        magGroup.add(pole);
      }

      // Qualitative flux guides: expelled everywhere, entering as vortices, or passing through.
      const material = vp.track(new THREE.MeshBasicMaterial({
        color: 0x138d9f, transparent: true, opacity: 0.60, depthWrite: false, toneMapped: false
      }));
      const expelled = new THREE.Group();
      const penetrating = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const build = (group, deflect) => {
          const points = [];
          for (let j = 0; j <= 28; j++) {
            const y = 0.02 + j * 0.068;
            const r = 0.66 + (deflect ? 0.58 * Math.exp(-((y - 0.37) ** 2) / 0.21) : 0);
            points.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
          }
          const cable = new THREE.CatmullRomCurve3(points);
          group.add(new THREE.Mesh(vp.track(new THREE.TubeGeometry(cable, 28, 0.018, 6)), material));
        };
        build(expelled, true);
        build(penetrating, false);
      }
      vp.simRoot.add(expelled, penetrating);
      const display = addInstrumentDisplay(vp, vp.simRoot, [1.31, 2.12, 0], 1.81, 0.57);
      const ctx3D = { scMat, magGroup, expelled, penetrating, material, display };
      this._ctx3D = ctx3D;
      return ctx3D;
    const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
    _simPtLight.position.set(1.8, 2.8, 2.4);
    root.add(_simPtLight);
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.magGroup) return;
      const mat = SUPERCONDUCTORS[state.material] || SUPERCONDUCTORS.ybco;
      const { superconducting: isSC, mixed } = magneticPhase(mat, state.tempK, state.fieldB);

      ctx3D.scMat.color.set(mat.color);
      ctx3D.scMat.emissiveIntensity = isSC ? (mixed ? 0.27 : 0.45) : 0.05;
      ctx3D.expelled.visible = isSC;
      ctx3D.penetrating.visible = !isSC || mixed;
      ctx3D.penetrating.children.forEach((line, i) => { line.visible = !mixed || i % 2 === 0; });
      ctx3D.material.opacity = clamp(0.37 + 0.58 * Math.sqrt(state.fieldB / 0.6), 0.37, 0.95);
      const label = isSC ? (mixed ? 'Karma hâl' : 'Meissner hâli') : 'Normal hâl';
      ctx3D.display.paint([label, state.fieldB, state.tempK, mat.Tc].join(':'), g => {
        g.fillStyle = '#67e8f9';
        g.font = '600 38px system-ui';
        g.fillText(label, 28, 60);
        g.fillStyle = '#dbeafe';
        g.font = '500 32px system-ui';
        drawRichCtxText(g, `${fmt(state.tempK, 0)} K   ·   T_c ${fmt(mat.Tc, 0)} K`, 28, 123);
      });

      const bob = isSC ? Math.sin(state.tBob) * 0.06 : 0;
      ctx3D.magGroup.position.y = 0.64 + state.levH + bob;
      ctx3D.magGroup.rotation.y = 0;
    },
    render3D(vp, ctxOrState, maybeState) {
      const hasSecond = maybeState && typeof maybeState === 'object';
      const ctx3D = hasSecond ? (ctxOrState?.magGroup ? ctxOrState : (maybeState?.magGroup ? maybeState : (this._ctx3D || vp?._ctx3D))) : (this._ctx3D || vp?._ctx3D);
      const state = hasSecond ? (ctxOrState?.magGroup ? maybeState : ctxOrState) : ctxOrState;
      if (!ctx3D || !state) return;
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const mat = SUPERCONDUCTORS[state.material] || SUPERCONDUCTORS.ybco;
      const phase = magneticPhase(mat, state.tempK, state.fieldB);
      const status = phase.superconducting ? 'Süper İletken (Meissner)' : 'Normal İletken';
      const resOhm = phase.resistance;
      return {
        metrics: [
          { label: 'Kritik Sıcaklık T_c', value: fmt(mat.Tc, 1), unit: 'K' },
          { label: 'Sıcaklık (T)', value: fmt(state.tempK, 0), unit: 'K' },
          { label: 'Elektrik Direnci (R)', value: fmt(resOhm, 3), unit: 'Ω' },
          { label: 'Manyetik Alan (B)', value: fmt(state.fieldB, 3), unit: 'T' },
          { label: 'Durum', value: status, unit: '' }
        ],
        headers: ['Malzeme', 'T (K)', 'T_c (K)', 'B (T)', 'R (Ω)', 'Durum'],
        row: [mat.name, fmt(state.tempK, 0), fmt(mat.Tc, 1), fmt(state.fieldB, 3), fmt(resOhm, 3), status],
        plot: {
          title: 'Direnç – Sıcaklık Grafiği',
          xLabel: 'T (K)',
          yLabel: 'R (Ω)',
          xMin: 0,
          xMax: 140,
          yMin: 0,
          yMax: 1.6,
          color: mat.color,
          curveFn: (tk) => magneticPhase(mat, tk, state.fieldB).resistance,
          point: { x: state.tempK, y: resOhm }
        }
      };
    }
  },

  // =========================================================================
  // 14. FİZ.12.4.6 — Standart Model: Kuarklar, Leptonlar ve Kuvvet Taşıyıcı Bozonlar
  // =========================================================================
  {
    code: 'FİZ.12.4.6',
    enrichment: true,
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Standart Model ve Parçacıklar',
    skill: 'FBAB9 • Modelleme',
    outcome: 'Standart Modeldeki temel parçacıkları (kuarklar, leptonlar, ayar bozonları ve Higgs) sınıflandırır; proton (uud) ve nötronun (udd) kuark yük toplamlarını doğrular.',
    context: 'Evrendeki tüm görünür madde kuarklar ve leptonlardan oluşur; bu parçacıklar arasındaki temel etkileşimler foton, gluon, W± ve Z⁰ bozonları aracılığıyla taşınır.',
    steps: [
      'Tahmin Et: Proton ve nötron bölünemez temel parçacıklar mıdır? Elektrik yüklerinin (+1 ve 0) nasıl ortaya çıktığını tahmin et.',
      'Gözle: Parçacık seçiciden baryon, mezon, lepton ve etkileşim parçacıklarını sırayla açıp kuark içeriklerini, yüklerini ve bağlı etkileşimleri incele.',
      'Açıkla: Kuark yüklerinin toplamının proton ve nötron yüklerini nasıl verdiğini, temel ve bileşik parçacık farkıyla açıkla.'
    ],
    misconception: 'Proton ve nötronun bölünemez temel parçacıklar olduğu düşünülür; oysa proton ve nötron üçer kuarktan oluşan bileşik hadronlardır, elektron ise temel bir leptondur.',
    boundary: 'Kuark renk yükleri ve bağları şematiktir. Durgun kütle MeV/c² birimindedir. Foton ve gluon kütlesizdir. W ve Z zayıf etkileşimi taşır. Higgs, ayar bozonlarından ayrı bir skaler bozondur.',
    legend: [
      { color: PALETTE.red, label: 'Yukarı Kuark (u)' },
      { color: PALETTE.blue, label: 'Aşağı Kuark (d)' },
      { color: PALETTE.amber, label: 'Kuvvet Taşıyıcı Bozon' }
    ],
    controls: [
      {
        id: 'particle',
        type: 'select',
        label: 'Parçacık',
        default: 'proton',
        options: [
          { value: 'proton', label: 'Proton (uud • +1 e)' },
          { value: 'neutron', label: 'Nötron (udd • 0 e)' },
          { value: 'pion', label: 'Piyon π⁺ (u d̄ • +1 e)' },
          { value: 'electron', label: 'Elektron (e⁻ • Lepton)' },
          { value: 'bosons', label: 'Ayar bozonları ve Higgs' }
        ]
      },
      { id: 'energyGeV', label: 'Toplam Enerji', min: 1, max: 100, step: 1, default: 2, unit: 'GeV', visibleWhen: (st) => st.particle !== 'bosons' }
    ],
    presets: [
      { label: 'Proton', values: { particle: 'proton', energyGeV: 2 } },
      { label: 'Yüksek Enerjili Proton', values: { particle: 'proton', energyGeV: 20 } },
      { label: 'Nötron', values: { particle: 'neutron', energyGeV: 2 } },
      { label: 'Elektron', values: { particle: 'electron', energyGeV: 2 } },
      { label: 'Ayar Bozonları', values: { particle: 'bosons' } }
    ],
    probe: {
      question: 'Yukarı kuarkın yükü +2/3 e, aşağı kuarkın yükü −1/3 e olduğuna göre bir nötronun (udd) toplam elektrik yükü nedir?',
      options: ['0', '−1 e', '+2/3 e', '+1 e'],
      correct: 0,
      explanation: 'Nötron udd kuarklarından oluşur: (+2/3) + (−1/3) + (−1/3) = 0.'
    },
    _particle(state) {
      return SM_PARTICLES[state.particle] || SM_PARTICLES.proton;
    },
    init(state) {
      state.ang = 0;
    },
    update(state, dt) {
      const p = this._particle(state);
      const eMeV = Math.max(1, Number(state.energyGeV) || 2) * 1000;
      const beta = (p.massMeV && eMeV > p.massMeV) ? Math.sqrt(1 - Math.pow(p.massMeV / eMeV, 2)) : 0.4;
      state.ang += dt * (0.9 + beta * 2.2);
    },
    render2D(lab, state) {
      const compact = lab.width < 650;
      lab.setView(0, 0.1, compact ? 10.6 : 12.1, '', compact ? 9.85 : 7.1);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const p = this._particle(state);

      const cx = compact ? 0 : -2.5;
      const cy = compact ? 2.05 : 0.1;
      const ctr = lab.toScreen(cx, cy);

      // Coaxial particle-detector cross-section collar (segmented calorimeter wedges + cryostat flange)
      ctx.save();
      const rDetIn = 2.02 * lab.scale;
      const rDetMid = 2.18 * lab.scale;
      const rDetOut = 2.34 * lab.scale;
      studioArt.collar(ctx,ctr.x,ctr.y,rDetOut,24);
      studioArt.turbineRing(ctx,ctr.x,ctr.y,rDetOut+5,32,11);
      studioArt.pool(ctx,ctr.x,ctr.y,rDetIn,rDetIn,'#27b3df',.15);
      const segN = 16;
      const gapA = 0.045;
      for (let si = 0; si < segN; si++) {
        const a0 = (si * Math.PI * 2) / segN + gapA;
        const a1 = ((si + 1) * Math.PI * 2) / segN - gapA;
        ctx.fillStyle = si % 2 === 0
          ? (lab.isDark ? 'rgba(51, 65, 85, 0.56)' : 'rgba(100, 116, 139, 0.24)')
          : (lab.isDark ? 'rgba(30, 58, 138, 0.36)' : 'rgba(59, 130, 246, 0.16)');
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(71, 85, 105, 0.36)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rDetOut, a0, a1);
        ctx.arc(ctr.x, ctr.y, rDetMid, a1, a0, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner EM calorimeter crystal block row
        ctx.fillStyle = si % 2 === 0
          ? (lab.isDark ? 'rgba(14, 116, 144, 0.30)' : 'rgba(8, 145, 178, 0.16)')
          : (lab.isDark ? 'rgba(71, 85, 105, 0.32)' : 'rgba(148, 163, 184, 0.20)');
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rDetMid - 1.5, a0 + 0.01, a1 - 0.01);
        ctx.arc(ctr.x, ctr.y, rDetIn, a1 - 0.01, a0 + 0.01, true);
        ctx.closePath();
        ctx.fill();
      }
      // Superconducting solenoid cryostat bezel rim & 8 radial flange bolts
      const rimGrad = ctx.createRadialGradient(ctr.x, ctr.y, rDetOut - 2, ctr.x, ctr.y, rDetOut + 6);
      rimGrad.addColorStop(0, lab.isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.52)');
      rimGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.35)' : 'rgba(148, 163, 184, 0.25)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ctr.x, ctr.y, rDetOut + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      for (let bi = 0; bi < 8; bi++) {
        const ba = (bi * Math.PI) / 4;
        const bx = ctr.x + Math.cos(ba) * (rDetOut + 2.5);
        const by = ctr.y + Math.sin(ba) * (rDetOut + 2.5);
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#475569';
        ctx.beginPath();
        ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Concentric silicon vertex-tracker micro-dashed circles & 4 cardinal calibration ticks
      ctx.strokeStyle = lab.isDark ? 'rgba(103, 232, 249, 0.24)' : 'rgba(14, 116, 144, 0.26)';
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 4]);
      for (const frac of [0.58, 0.80]) {
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, 1.9 * lab.scale * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 1.4;
      for (let ci = 0; ci < 4; ci++) {
        const ca = (ci * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(ctr.x + Math.cos(ca) * (rDetIn - 6), ctr.y + Math.sin(ca) * (rDetIn - 6));
        ctx.lineTo(ctr.x + Math.cos(ca) * (rDetOut + 8), ctr.y + Math.sin(ca) * (rDetOut + 8));
        ctx.stroke();
      }
      ctx.restore();

      if (p.quarks.length > 0) {
        // Volumetric QCD Hadron Confinement Sphere with glowing color-field aura
        ctx.save();
        const rHad = 1.9 * lab.scale;
        const hGrad = ctx.createRadialGradient(ctr.x - rHad * 0.2, ctr.y - rHad * 0.2, 8, ctr.x, ctr.y, rHad * 1.15);
        hGrad.addColorStop(0, lab.isDark ? 'rgba(99, 102, 241, 0.28)' : 'rgba(99, 102, 241, 0.20)');
        hGrad.addColorStop(0.75, lab.isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(56, 189, 248, 0.10)');
        hGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rHad * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = PALETTE.indigo;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rHad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        const qPos = p.quarks.map((q, i) => {
          const a = state.ang + (i * Math.PI * 2) / p.quarks.length;
          return { ...q, x: cx + Math.cos(a) * 1.05, y: cy + Math.sin(a) * 1.05 };
        });

        // Gluon springs connecting every pair of quarks
        for (let i = 0; i < qPos.length; i++) {
          for (let j = i + 1; j < qPos.length; j++) {
            lab.drawSpring(qPos[i].x, qPos[i].y, qPos[j].x, qPos[j].y, 7, 0.22, PALETTE.amber);
          }
        }

        // 3D-shaded Quark spheres with quantum color-charge bloom
        qPos.forEach((q) => {
          lab.drawMechanicsBody(q.x, q.y, 0, { color: q.colorCharge, disk: true, label: q.sym, minPx: 14 });
          const charge = q.q > 0.5 ? '+⅔ e' : q.q < 0 ? '−⅓ e' : '+⅓ e';
          lab.queueLabel(charge, q.x, q.y - 0.5, { color: q.colorCharge, size: 9 });
        });
      } else if (state.particle === 'electron') {
        ctx.save();
        const grad = ctx.createRadialGradient(ctr.x, ctr.y, 4, ctr.x, ctr.y, 58);
        grad.addColorStop(0, PALETTE.cyan);
        grad.addColorStop(1, 'rgba(6,182,212,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(ctr.x, ctr.y, 58, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.blue;
        ctx.beginPath(); ctx.arc(ctr.x, ctr.y, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        drawRichText(ctx, 'e⁻', ctr.x, ctr.y, 15, '700', 'center');
        ctx.restore();
        lab.queueLabel('Noktasal Temel Lepton (Alt Yapısı Yok)', cx, cy - 1.9, { color: PALETTE.cyan });
      } else {
        // 5 Bosons orbiting
        const bs = [
          { sym: 'γ', name: 'Foton', col: PALETTE.amber },
          { sym: 'g', name: 'Gluon', col: PALETTE.emerald },
          { sym: 'W±', name: 'W Bozonu', col: PALETTE.blue },
          { sym: 'Z⁰', name: 'Z Bozonu', col: PALETTE.indigo },
          { sym: 'H⁰', name: 'Higgs', col: PALETTE.violet }
        ];
        bs.forEach((b, i) => {
          const a = state.ang * 0.6 + (i * Math.PI * 2) / 5;
          const bx = cx + Math.cos(a) * 1.45;
          const by = cy + Math.sin(a) * 1.45;
          const sp = lab.toScreen(bx, by);
          ctx.save();
          ctx.fillStyle = b.col;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, 23, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, b.sym, sp.x, sp.y, 13, '700', 'center');
          ctx.restore();
        });
      }

      // Standard Model Mini Table on right
      const cols = [
        { title: 'Kuarklar', items: ['u', 'c', 't', 'd', 's', 'b'], col: PALETTE.violet },
        { title: 'Leptonlar', items: ['e', 'μ', 'τ', 'νₑ', 'ν_μ', 'ν_τ'], col: PALETTE.emerald },
        { title: 'Bozonlar', items: ['γ', 'g', 'W±', 'Z⁰', 'H⁰'], col: PALETTE.amber }
      ];
      const basePt = lab.toScreen(compact ? -3.76 : 0.5, compact ? -0.65 : 2.35);
      const stepX = lab.scale * (compact ? 2.6 : 1.78);
      const cellW = stepX * 0.88;
      const stepY = lab.scale * (compact ? 0.59 : 0.72);
      const cellH = stepY * 0.86;
      ctx.save();
      cols.forEach((grp, gIdx) => {
        const gx = basePt.x + gIdx * stepX;
        if (compact) {
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
          ctx.beginPath();
          ctx.roundRect(gx + 2, basePt.y - 21, cellW - 4, 17, 4);
          ctx.fill();
        }
        ctx.fillStyle = lab.isDark
          ? (grp.col === PALETTE.violet ? '#c4b5fd' : grp.col)
          : (grp.col === PALETTE.violet ? '#5b21b6' : grp.col === PALETTE.emerald ? '#047857' : '#92400e');
        drawRichText(ctx, grp.title, gx + cellW * 0.5, basePt.y - 12, 11, '700', 'center');
        grp.items.forEach((sym, i) => {
          const gy = basePt.y + i * stepY;
          ctx.fillStyle = lab.isDark ? 'rgba(30,41,59,0.85)' : 'rgba(241,245,249,0.95)';
          ctx.strokeStyle = grp.col;
          ctx.lineWidth = 1.4;
          ctx.fillRect(gx, gy, cellW, cellH);
          ctx.strokeRect(gx, gy, cellW, cellH);
          ctx.fillStyle = c.text;
          drawRichText(ctx, sym, gx + cellW * 0.5, gy + cellH * 0.5, 12, '700', 'center');
        });
      });
      ctx.restore();

      lab.queueLabel(`${p.name} · ${p.chargeStr}`, cx, cy + 2.37, { color: PALETTE.emerald });
      const pList = ['proton', 'neutron', 'pion', 'electron', 'bosons'];
      const pIdx = Math.max(0, pList.indexOf(state.particle));
      lab.registerScrubHandle(
        'particle_select',
        cx,
        cy - 2.1,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : pIdx;
          state.particle = pList[clamp(Math.round(base + dxPx / 48), 0, pList.length - 1)];
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'x', hint: '⇄ Parçacık seç', getValue: () => pIdx }
      );
    },
    measure(state) {
      const p = this._particle(state);
      const eGeV = Math.max(1, Number(state.energyGeV) || 2);
      const eMeV = eGeV * 1000;
      const m = p.massMeV;
      const hasMass = typeof m === 'number' && m > 0;
      const gamma = hasMass ? Math.max(1, eMeV / m) : null;
      const beta = (hasMass && eMeV > m) ? Math.sqrt(1 - Math.pow(m / eMeV, 2)) : 0;
      // A massive particle stays below c even if four decimals round to 1.
      const ratio = !hasMass ? '—' : beta >= 0.99995 ? beta.toFixed(12).replace(/0+$/, '') : fmt(beta, 4);
      const masses = [0.511, 139.57, 938.272, 939.565, 125100];
      const logs = masses.map((val) => Math.log10(val));
      return {
        metrics: [
          { label: 'Kategori', value: p.category, unit: '' },
          { label: 'Elektrik Yükü', value: p.chargeStr, unit: '' },
          { label: 'Etkileşim', value: p.force, unit: '' },
          { label: 'Durgun Kütle', value: m === null ? '0–125 100' : fmt(m, 3), unit: 'MeV/c²' },
          ...(hasMass ? [{ label: 'Hız Oranı (v/c)', value: ratio, unit: '' }] : [])
        ],
        headers: ['Parçacık', 'Kategori', 'Yük', 'Etkileşim', 'Kütle (MeV/c²)'],
        row: [p.name, p.category, p.chargeStr, p.force, m === null ? '0–125 100' : fmt(m, 3)],
        plot: hasMass ? {
          title: `${p.name} — Rölativistik Hız – Enerji`,
          xLabel: 'Toplam Enerji E (GeV)',
          yLabel: 'Hız Oranı (v / c)',
          xMin: 1,
          xMax: 100,
          yMin: 0,
          yMax: 1.05,
          color: PALETTE.violet,
          primaryLabel: 'β(E) = √(1 − (mc²/E)²)',
          curveFn: (ev) => (ev * 1000 > m ? Math.sqrt(1 - Math.pow(m / (ev * 1000), 2)) : 0),
          point: { x: eGeV, y: beta }
        } : {
          title: 'Parçacık Kütle Ölçeği',
          xLabel: 'Parçacık (1:e⁻ → 5:Higgs)',
          yLabel: 'log₁₀(mc² / MeV)',
          xMin: 1,
          xMax: 5,
          yMin: -0.5,
          yMax: 5.5,
          color: PALETTE.violet,
          curveFn: (x) => {
            const i = clamp(Math.floor(x) - 1, 0, 3);
            const t = clamp(x - (i + 1), 0, 1);
            return lerp(logs[i], logs[i + 1], t);
          },
          point: null
        }
      };
    }
  },

  // =========================================================================
  // 15. FİZ.12.4.8 — Nükleer Enerji: U-235 Fisyon ve D-T Füzyon
  // =========================================================================
  {
    code: 'FİZ.12.4.8',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Fisyon ve Füzyon',
    sources: [{ label: 'ITER · Füzyonun fiziksel koşulları', url: 'https://www.iter.org/fusion-energy/making-fusion-work' }],
    skill: 'FBAB8 • Veri Analizi',
    outcome: 'U-235 çekirdek fisyonunda kontrol çubuklarının nötron çoğalma faktörüne etkisini ve D-T füzyonunda kütle açığından açığa çıkan enerjiyi karşılaştırır.',
    context: 'Bir nükleer santralde, Güneş’te ve bir füzyon laboratuvarında enerji nasıl açığa çıkıyor? Bu üç örnekte hangi çekirdekler tepkimeye giriyor?',
    steps: [
      'Tahmin Et: Fisyon ve füzyon tepkimelerinde açığa çıkan büyük enerji, toplam nükleon (proton + nötron) sayısının azalmasından mı gelir?',
      'Gözle: Fisyon modunda kontrol çubuğunu, füzyon modunda plazma sıcaklığını değiştirerek tepkime hızını, ürün çekirdeklerini ve enerji çıkışını izle.',
      'Açıkla: Toplam nükleon sayısı korunurken bağlanma enerjisi / kütle farkının enerjiye dönüşümünü ve iki tepkime arasındaki farkı açıkla.'
    ],
    misconception: 'Nükleer enerjide toplam nükleon (proton + nötron) sayısının azaldığı sanılır; oysa nükleon sayısı korunur, enerji bağlanma enerjisi farkından doğan kütle açığından gelir.',
    boundary: 'Zincir tepkimesi ve çekirdek çizimleri şematiktir. Fisyon enerjisi ürünlere göre değişir. D–T animasyonu gerçekleşen tek bir olayı gösterir. Sıcaklık, gerçekleşen olay başına yaklaşık 17,6 MeV olan enerjiyi değil, olay olasılığını etkiler. Model tepkime hızı veya reaktör gücü hesaplamaz.',
    legend: [
      { color: PALETTE.emerald, label: 'U-235 ve Döteryum' },
      { color: PALETTE.amber, label: 'Serbest Nötronlar' },
      { color: PALETTE.red, label: 'Kontrol Çubuğu ve Enerji' }
    ],
    controls: [
      {
        id: 'reaction',
        type: 'select',
        label: 'Nükleer Tepkime',
        default: 'fission',
        options: [
          { value: 'fission', label: 'U-235 Fisyon Zinciri' },
          { value: 'fusion', label: 'D-T Füzyon Tepkimesi' }
        ]
      },
      { id: 'controlRod', label: 'Kontrol Çubuğu', min: 0, max: 100, step: 0.5, default: 62.5, unit: '%', visibleWhen: (st) => st.reaction === 'fission' },
      { id: 'tempMK', label: 'Plazma Sıcaklığı', min: 20, max: 200, step: 5, default: 150, unit: 'MK', visibleWhen: (st) => st.reaction === 'fusion' }
    ],
    presets: [
      { label: 'Kritik Reaktör', values: { reaction: 'fission', controlRod: 62.5, tempMK: 150 } },
      { label: 'Süperkritik Rejim', values: { reaction: 'fission', controlRod: 25, tempMK: 150 } },
      { label: 'D-T Füzyon', values: { reaction: 'fusion', controlRod: 62.5, tempMK: 150 } }
    ],
    probe: {
      question: 'Bir nükleer reaktörde kontrol çubukları reaktör kalbine daha derin daldırıldığında nötron çoğalma faktörü k ve reaksiyon hızı nasıl değişir?',
      options: [
        'Daha fazla nötron soğurulur, k azalır ve reaksiyon yavaşlar',
        'Daha fazla nötron üretilir, k artar',
        'Kütle açığı Δm iki katına çıkar',
        'Fisyon füzyona dönüşür'
      ],
      correct: 0,
      explanation: 'Bor veya kadmiyum içeren kontrol çubukları serbest nötronları soğurarak k_eff faktörünü düşürür ve zincirleme reaksiyonu kontrol altında tutar.'
    },
    init(state) {
      state.tNuc = 0;
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id !== 'scrub') this.init(state);
    },
    update(state, dt) {
      if (state.reaction === 'fission') {
        const kEff = 2.0 * (1 - 0.80 * (state.controlRod / 100));
        if (kEff <= 0.98) {
          state.tNuc = Math.min(1, state.tNuc + dt * 0.9);
          state.finished = state.tNuc >= 1;
        } else {
          const rate = kEff >= 1.02 ? 1.25 : 0.85;
          state.tNuc = (state.tNuc + dt * rate) % 1;
          state.finished = false;
        }
      } else if (state.tempMK >= 100) {
        state.tNuc = (state.tNuc + dt * (0.75 + 0.45 * (state.tempMK / 200))) % 1;
        state.finished = false;
      } else {
        state.tNuc = Math.min(1, state.tNuc + dt * 0.9);
        state.finished = state.tNuc >= 1;
      }
    },
    render2D(lab, state) {
      lab.setView(0.45, 0.1, 12.2);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const c = lab.colors;

      // Helper to render a multi-nucleon shaded nucleus (protons=red, neutrons=slate/blue)
      const drawNucleusCluster = (wx, wy, rPx, nProtons, nNeutrons, coreColor, label) => {
        const sp = lab.toScreen(wx, wy);
        ctx.save();
        // Volumetric halo
        const halo = ctx.createRadialGradient(sp.x, sp.y, rPx * 0.3, sp.x, sp.y, rPx * 1.65);
        halo.addColorStop(0, lab._withAlpha(coreColor, lab.isDark ? 0.36 : 0.20));
        halo.addColorStop(1, lab._withAlpha(coreColor, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rPx * 1.65, 0, Math.PI * 2);
        ctx.fill();

        const total = nProtons + nNeutrons;
        const nucR = Math.max(4.5, rPx * (total <= 4 ? 0.52 : 0.34));
        for (let k = 0; k < total; k++) {
          const isP = k < nProtons;
          const ang = (k / Math.max(1, total)) * Math.PI * 2 + 0.4;
          const dist = total <= 1 ? 0 : (total <= 4 ? rPx * 0.36 : (k % 2 === 0 ? rPx * 0.46 : rPx * 0.22));
          const nx = sp.x + Math.cos(ang) * dist;
          const ny = sp.y + Math.sin(ang) * dist;
          const ng = ctx.createRadialGradient(nx - nucR * 0.3, ny - nucR * 0.3, 1, nx, ny, nucR);
          ng.addColorStop(0, '#ffffff');
          ng.addColorStop(0.35, isP ? '#ef4444' : '#64748b');
          ng.addColorStop(1, isP ? '#7f1d1d' : '#1e293b');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(nx, ny, nucR, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle outer boundary & label
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;
        drawRichText(ctx, label, sp.x, sp.y, 10.5, '700', 'center');
        ctx.restore();
      };

      if (state.reaction === 'fission') {
        const kEff = 2.0 * (1 - 0.80 * (state.controlRod / 100));
        // Heavy Steel Pressurized Water Reactor (PWR) Vessel on left-center
        const rxL = -4.8;
        const rxR = 2.2;
        const tl = lab.toScreen(rxL, 2.25);
        const br = lab.toScreen(rxR, -2.15);
        const rw = br.x - tl.x;
        const rh = br.y - tl.y;

        ctx.save();
        // Coolant inlet & outlet pipes protruding from vessel walls
        const pipeOut = lab.toScreen(rxR, 1.15);
        const pipeIn = lab.toScreen(rxR, -1.15);
        ctx.fillStyle = '#475569';
        ctx.fillRect(pipeOut.x + 6, pipeOut.y - 10, 26, 20);
        ctx.fillRect(pipeIn.x + 6, pipeIn.y - 10, 26, 20);
        ctx.fillStyle = PALETTE.red;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(pipeOut.x + 8, pipeOut.y - 4, 22, 8);
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillRect(pipeIn.x + 8, pipeIn.y - 4, 22, 8);
        ctx.globalAlpha = 1;

        // Outer reinforced steel pressure vessel wall with bolted flange dome

        const vGrad = ctx.createLinearGradient(tl.x, 0, br.x, 0);
        vGrad.addColorStop(0, '#334155');
        vGrad.addColorStop(0.5, '#64748b');
        vGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = vGrad;
        ctx.beginPath();
        ctx.roundRect(tl.x - 10, tl.y - 10, rw + 20, rh + 20, 14);
        ctx.fill();

        studioArt.fasten(ctx,tl.x-9,tl.y-9,rw+18,rh+18);
        for(const d of [-1,1]){
          const x=d<0?tl.x:br.x;
          for(let i=0;i<8;i++)studioArt.collar(ctx,x+d*5,tl.y+rh*(i+.5)/8,4,6);
        }
        // Inner reactor core with Cherenkov radiation blue glow proportional to kEff
        const cherenkov = clamp(kEff / 1.6, 0.14, 0.92);
        const coreGrad = ctx.createRadialGradient(tl.x + rw * 0.5, tl.y + rh * 0.5, 18, tl.x + rw * 0.5, tl.y + rh * 0.5, rw * 0.62);
        coreGrad.addColorStop(0, `rgba(14, 165, 233, ${0.24 + cherenkov * 0.36})`);
        coreGrad.addColorStop(0.7, 'rgba(12, 74, 110, 0.65)');
        coreGrad.addColorStop(1, 'rgba(9, 14, 28, 0.95)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.roundRect(tl.x, tl.y, rw, rh, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Rising luminous Cherenkov coolant bubbles & thermal convection micro-streaks
        ctx.fillStyle = `rgba(125, 211, 252, ${0.22 + cherenkov * 0.34})`;
        for (let b = 0; b < 18; b++) {
          const bx = tl.x + 14 + ((b * 43) % Math.max(16, Math.floor(rw - 28)));
          const prog = (state.tNuc * 1.4 + b * 0.17) % 1;
          const by = br.y - 10 - prog * Math.max(20, rh - 20);
          ctx.beginPath();
          ctx.arc(bx + Math.sin(prog * 10 + b) * 3, by, 2.2 + (b % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Vertical Zircaloy U-235 fuel rod channels
        const fuelXs = [-3.65, -1.3, 1.05];
        fuelXs.forEach((fx) => {
          const fT = lab.toScreen(fx - 0.35, 1.95);
          const fB = lab.toScreen(fx + 0.35, -1.95);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.38)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(fT.x, fT.y, fB.x - fT.x, fB.y - fT.y, 5);
          ctx.fill();
          ctx.stroke();
        });

        // Boron-Carbide Control Rods descending between fuel channels with drive actuators
        const rodDepth = (state.controlRod / 100) * 4.1;
        [-2.48, -0.12].forEach((rx) => {
          const rT = lab.toScreen(rx - 0.22, 2.38);
          const rB = lab.toScreen(rx + 0.22, 2.25 - rodDepth);
          const rodGrad = ctx.createLinearGradient(rT.x, 0, rB.x, 0);
          rodGrad.addColorStop(0, '#7f1d1d');
          rodGrad.addColorStop(0.45, '#ef4444');
          rodGrad.addColorStop(1, '#450a0a');
          ctx.fillStyle = rodGrad;
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(rT.x, rT.y, rB.x - rT.x, Math.max(8, rB.y - rT.y), [2, 2, 5, 5]);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();

        // U-235 nuclei & physically coupled control-rod absorption + chain reaction
        const critical = Math.abs(kEff - 1) < 0.02;
        const subcritical = kEff <= 0.98;
        const supercritical = kEff >= 1.02;
        const rodBottomY = 2.25 - rodDepth;
        const uCoords = [[-3.65, 0.9], [-3.65, -0.9], [-1.3, 0.9], [-1.3, -0.9], [1.05, 0.9], [1.05, -0.9]];
        const drawNeutron = (nx, ny, dirX, dirY) => {
          if (nx < rxL + 0.2 || nx > rxR - 0.2 || ny > 2.1 || ny < -2.0) return;
          const mag = Math.hypot(dirX, dirY) || 1;
          const nsp = lab.toScreen(nx, ny);
          const tail = lab.toScreen(nx - (dirX / mag) * 0.26, ny - (dirY / mag) * 0.26);
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y); ctx.lineTo(nsp.x, nsp.y);
          ctx.stroke();
          ctx.fillStyle = PALETTE.amber;
          ctx.beginPath(); ctx.arc(nsp.x, nsp.y, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        const drawAbsorbPulse = (ax, ay, p) => {
          if (p <= 0 || p > 1) return;
          const sp = lab.toScreen(ax, ay);
          ctx.save();
          ctx.strokeStyle = `rgba(248, 113, 113, ${1 - p})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 5 + p * 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };

        const splitPrimary = state.tNuc >= 0.35;
        const splitSecDown = !subcritical && state.tNuc >= 0.72;
        const splitSecRight = supercritical && state.tNuc >= 0.76;

        uCoords.forEach(([ux, uy], i) => {
          const isSplit = (i === 2 && splitPrimary) || (i === 3 && splitSecDown) || (i === 4 && splitSecRight);
          const tSplit = i === 2 ? 0.35 : (i === 3 ? 0.72 : 0.76);
          if (isSplit) {
            const sep = Math.min(0.82, 0.34 + (state.tNuc - tSplit) * 1.15);
            drawNucleusCluster(ux - sep * 0.85, uy + sep * 0.35, 13, 5, 6, PALETTE.cyan, 'Ba-141');
            drawNucleusCluster(ux + sep * 0.85, uy - sep * 0.35, 11, 4, 5, PALETTE.violet, 'Kr-92');
          } else {
            drawNucleusCluster(ux, uy, 18, 6, 7, PALETTE.emerald, 'U-235');
          }
        });

        // Incident thermal neutron arriving inside center fuel channel to U-235 at (-1.3, 0.9)
        const [u2x, u2y] = uCoords[2];
        if (!splitPrimary) {
          const p = state.tNuc / 0.35;
          const nx = u2x;
          const ny = 1.95 - p * (1.95 - u2y);
          drawNeutron(nx, ny, 0, -1);
        } else {
          // 3 prompt neutrons from Ba-141 + Kr-92 + 3n channel
          const dt1 = state.tNuc - 0.35;
          // Neutron 1: heads left toward left control rod (-2.48, 0.9)
          const tRodL = Math.min(1, dt1 / 0.28);
          const n1x = u2x + (-2.48 - u2x) * tRodL;
          const n1y = u2y;
          const rodLBlocks = rodBottomY <= n1y + 0.15;
          if (rodLBlocks && dt1 >= 0.28) {
            drawAbsorbPulse(-2.48, n1y, (dt1 - 0.28) / 0.25);
          } else if (!rodLBlocks) {
            const freeX = u2x - dt1 * 4.2;
            drawNeutron(freeX, n1y, -1, 0);
          } else {
            drawNeutron(n1x, n1y, -1, 0);
          }

          // Neutron 2: heads right toward right control rod (-0.12, 0.9) and neighbor U-235 (1.05, 0.9)
          const rodRBlocks = rodBottomY <= u2y + 0.15;
          if (rodRBlocks && !supercritical) {
            const tRodR = Math.min(1, dt1 / 0.28);
            if (dt1 < 0.28) drawNeutron(u2x + (-0.12 - u2x) * tRodR, u2y, 1, 0);
            else drawAbsorbPulse(-0.12, u2y, (dt1 - 0.28) / 0.25);
          } else if (state.tNuc < 0.76) {
            const pR = clamp(dt1 / (0.76 - 0.35), 0, 1);
            drawNeutron(u2x + (1.05 - u2x) * pR, u2y, 1, 0);
          } else {
            // Secondary fission at (1.05, 0.9) emits 3 new neutrons in supercritical mode
            const dtR = state.tNuc - 0.76;
            for (let j = 0; j < 3; j++) {
              const a = -0.9 + j * 0.95;
              drawNeutron(1.05 + Math.cos(a) * dtR * 3.6, 0.9 + Math.sin(a) * dtR * 3.6, Math.cos(a), Math.sin(a));
            }
          }

          // Neutron 3: heads downward toward (-1.3, -0.9); absorbed in subcritical mode
          if (subcritical) {
            const tAbs = Math.min(1, dt1 / 0.30);
            const n3x = u2x + (-0.12 - u2x) * tAbs * 0.95;
            const n3y = u2y - tAbs * 0.9;
            if (dt1 < 0.30) drawNeutron(n3x, n3y, 1.1, -0.9);
            else drawAbsorbPulse(-0.12, u2y - 0.9, (dt1 - 0.30) / 0.25);
          } else if (state.tNuc < 0.72) {
            const pD = clamp(dt1 / (0.72 - 0.35), 0, 1);
            drawNeutron(u2x, u2y + (-0.9 - u2y) * pD, 0, -1);
          } else {
            // Secondary fission at (-1.3, -0.9) emits neutrons (1 continues in critical, 3 in supercritical)
            const dtD = state.tNuc - 0.72;
            const count = supercritical ? 3 : 1;
            for (let j = 0; j < count; j++) {
              const a = supercritical ? (-0.7 + j * 1.1) : -0.35;
              drawNeutron(-1.3 + Math.cos(a) * dtD * 3.4, -0.9 + Math.sin(a) * dtD * 3.4, Math.cos(a), Math.sin(a));
            }
          }
        }

        // The multiplication factor describes generation-to-generation change.
        const regCol = critical ? PALETTE.emerald : (kEff > 1 ? PALETTE.red : PALETTE.cyan);
        lab.drawAnalogGauge(4.60, 1.55, 0.76, kEff, 2, lab.width < 520 ? 'Çoğalma' : 'Nötron çoğalması', '', regCol);
        const regime = critical ? 'Kritik (k ≈ 1) · Nötron sayısı sabit'
          : kEff > 1 ? 'Süperkritik (k > 1) · Zincirleme çoğalma'
            : 'Alt kritik (k < 1) · Çubuklar nötronları soğurur';
        lab.queueLabel(regime, -1.2, 2.75, { color: regCol });
      } else {
        // Tokamak Magnetic Confinement D-T Fusion Chamber
        const t = state.tNuc;
        const plasmaTint = state.tempMK / 200;
        const fx = -1.25;
        const fy = 0.05;
        const ctr = lab.toScreen(fx, fy);
        const rOuter = 2.45 * lab.scale;
        const rInner = 1.92 * lab.scale;

        ctx.save();
        // Tokamak toroidal magnetic containment ring & superconducting D-coils
        const ringGrad = ctx.createRadialGradient(ctr.x, ctr.y, rInner * 0.8, ctr.x, ctr.y, rOuter + 12);
        ringGrad.addColorStop(0, '#0f172a');
        ringGrad.addColorStop(0.55, '#475569');
        ringGrad.addColorStop(1, '#1e293b');
        ctx.strokeStyle = ringGrad;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, (rOuter + rInner) * 0.5, 0, Math.PI * 2);
        ctx.stroke();

        studioArt.collar(ctx,ctr.x,ctr.y,rOuter*.962,18,true);
        studioArt.torusCoils(ctx,ctr.x,ctr.y,rOuter);
        // Glowing plasma core background
        const plasmaGrad = ctx.createRadialGradient(ctr.x, ctr.y, 10, ctr.x, ctr.y, rInner);
        plasmaGrad.addColorStop(0, `rgba(245, 158, 11, ${0.24 + 0.45 * plasmaTint})`);
        plasmaGrad.addColorStop(0.55, `rgba(168, 85, 247, ${0.18 + 0.25 * plasmaTint})`);
        plasmaGrad.addColorStop(1, 'rgba(9, 14, 28, 0.92)');
        ctx.fillStyle = plasmaGrad;
        ctx.beginPath();
        ctx.arc(ctr.x, ctr.y, rInner, 0, Math.PI * 2);
        ctx.fill();

        // Toroidal magnetic containment field rings
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 1.4;
        [0.45, 0.72, 0.92].forEach((rf) => {
          ctx.beginPath();
          ctx.arc(ctr.x, ctr.y, rInner * rf, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.restore();

        const fusionOccurs = state.tempMK >= 100;
        if (t < 0.5) {
          // Deuterium (1p+1n) and Tritium (1p+2n) accelerating toward plasma core
          const minSep = fusionOccurs ? 0 : 0.42;
          const sep = minSep + (0.5 - t) * (3.6 - minSep * 2);
          drawNucleusCluster(fx - sep, fy, 20, 1, 1, PALETTE.blue, '^2H (D)');
          drawNucleusCluster(fx + sep, fy, 22, 1, 2, PALETTE.emerald, '^3H (T)');
          if (sep > 0.55) {
            lab.drawVector(fx - sep + 0.4, fy, 0.65, 0, { color: PALETTE.blue });
            lab.drawVector(fx + sep - 0.4, fy, -0.65, 0, { color: PALETTE.emerald });
          }
        } else if (!fusionOccurs) {
          // Below ~100 MK: electrostatic Coulomb repulsion prevents D-T fusion
          const dt2 = t - 0.5;
          const sep = 0.42 + dt2 * 2.5;
          drawNucleusCluster(fx - sep, fy, 20, 1, 1, PALETTE.blue, '^2H (D)');
          drawNucleusCluster(fx + sep, fy, 22, 1, 2, PALETTE.emerald, '^3H (T)');
          lab.drawVector(fx - sep - 0.25, fy, -0.55, 0, { color: PALETTE.red });
          lab.drawVector(fx + sep + 0.25, fy, 0.55, 0, { color: PALETTE.red });
          lab.queueLabel('Coulomb itmesi aşılamadı (T < 100 MK)', fx, -1.65, { color: PALETTE.red });
        } else {
          // Blinding fusion shockwave flash + He-4 (2p+2n) + fast 14.1 MeV neutron recoiling
          const dt2 = t - 0.5;
          if (dt2 < 0.28) {
            const flashAlpha = 1 - dt2 / 0.28;
            ctx.save();
            const fGrad = ctx.createRadialGradient(ctr.x, ctr.y, 4, ctr.x, ctr.y, 20 + dt2 * 260);
            fGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
            fGrad.addColorStop(0.45, `rgba(251, 191, 36, ${flashAlpha * 0.85})`);
            fGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.arc(ctr.x, ctr.y, 20 + dt2 * 260, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          const heX = fx - dt2 * 1.05;
          const heY = fy + dt2 * 0.38;
          const nX = fx + dt2 * 4.2;
          const nY = fy - dt2 * 1.52;
          drawNucleusCluster(heX, heY, 23, 2, 2, PALETTE.violet, '^4He');
          drawNucleusCluster(nX, nY, 12, 0, 1, PALETTE.amber, 'n');
          lab.queueLabel('+ 17,6 MeV Enerji (Δm = 0,0189 u)', fx, -1.65, { color: PALETTE.amber });
        }

        // Right-side Tokamak Plasma Temperature Gauge
        lab.drawAnalogGauge(4.60, 1.35, 0.74, state.tempMK, 200, 'Plazma', 'MK', PALETTE.orange, false);
        lab.queueLabel(fusionOccurs ? '^2H + ^3H → ^4He (3,5 MeV) + n (14,1 MeV)' : '^2H + ^3H · Ateşleme için T ≥ 100 MK gerekir', -1.25, 2.75, { color: fusionOccurs ? PALETTE.cyan : PALETTE.red });
      }

      // Compact Binding Energy per Nucleon (B/A vs A) inset diagram highlighting Fe-56 peak
      {
        const rawTL = lab.toScreen(2.75, -0.82);
        const rawBR = lab.toScreen(6.20, -2.75);
        const pw = Math.max(132, rawBR.x - rawTL.x);
        const ph = Math.max(82, rawBR.y - rawTL.y);
        const panX = Math.min(rawTL.x, Math.max(12, lab.width - pw - 12));
        const panY = Math.min(rawTL.y, Math.max(12, lab.height - ph - 12));

        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(241, 245, 249, 0.94)';
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(panX, panY, pw, ph, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c.text;
        ctx.font = `700 ${pw < 175 ? 8.2 : 9.5}px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(pw < 175 ? 'Bağlanma (B/A)' : 'Nükleon Başına Bağlanma (B/A)', panX + pw * 0.5, panY + 12, Math.max(40, pw - 8));

        const gL = panX + 18, gR = panX + pw - 10, gT = panY + 20, gB = panY + ph - 16;
        const gW = gR - gL, gH = gB - gT;
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gL, gT); ctx.lineTo(gL, gB); ctx.lineTo(gR, gB);
        ctx.stroke();

        // Real B/A (MeV) vs A curve samples
        const baCurve = [[2, 1.11], [3, 2.83], [4, 7.07], [12, 7.68], [24, 8.26], [56, 8.79], [100, 8.62], [160, 8.19], [235, 7.59]];
        const pxA = (A) => gL + (A / 245) * gW;
        const pyBA = (ba) => gB - (ba / 9.8) * gH;

        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        baCurve.forEach(([A, ba], idx) => {
          const x = pxA(A), y = pyBA(ba);
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const dot = (A, ba, col, lbl, dy = -6, textCol = col) => {
          const x = pxA(A), y = pyBA(ba);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = textCol;
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, x, y + dy);
        };
        const inkDark = lab.isDark;
        dot(56, 8.79, PALETTE.amber, 'Fe-56', -6, inkDark ? '#fcd34d' : '#92400e');
        if (state.reaction === 'fission') {
          dot(235, 7.59, PALETTE.emerald, 'U-235', 10, inkDark ? '#6ee7b7' : '#065f46');
          dot(92, 8.51, PALETTE.violet, 'Kr-92', 11, inkDark ? '#c4b5fd' : '#5b21b6');
          dot(141, 8.33, PALETTE.cyan, 'Ba-141', -6, inkDark ? '#67e8f9' : '#0e7490');
        } else {
          dot(2, 1.11, PALETTE.blue, 'D', 9, inkDark ? '#93c5fd' : '#1e40af');
          dot(3, 2.83, PALETTE.emerald, 'T', 2, inkDark ? '#6ee7b7' : '#065f46');
          dot(4, 7.07, PALETTE.violet, 'He-4', -6, inkDark ? '#c4b5fd' : '#5b21b6');
        }

        ctx.fillStyle = c.textMuted;
        ctx.font = '600 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('A', gR, gB + 10);
        ctx.restore();
      }

      if (state.reaction === 'fission') {
        const rodTipY = 2.25 - (state.controlRod / 100) * 4.1;
        lab.registerHandle(
          'control_rod',
          -0.12,
          rodTipY,
          (_wx, wy) => {
            state.controlRod = clamp(Math.round((((2.25 - wy) / 4.1) * 100) * 10) / 10, 0, 100);
            state.syncUI?.();
          },
          { radius: 18, color: PALETTE.red, hint: 'Kontrol çubuğu' }
        );
      } else {
        lab.registerScrubHandle(
          'plasma_temp',
          4.60,
          1.35,
          (_dxPx, dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : state.tempMK;
            state.tempMK = clamp(Math.round((base - dyPx * 1.1) / 5) * 5, 20, 200);
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.orange, axis: 'y', hint: '↕ Plazma (MK)', getValue: () => state.tempMK }
        );
      }
    },
    measure(state) {
      if (state.reaction === 'fission') {
        const kEff = 2.0 * (1 - 0.80 * (state.controlRod / 100));
        return {
          metrics: [
            { label: 'Çoğalma Faktörü k', value: fmt(kEff, 3), unit: '' },
            { label: 'Tipik Fisyon Enerjisi', value: '≈200', unit: 'MeV' },
            { label: 'Kütle Açığı Δm', value: '0.215', unit: 'u' },
            { label: 'Kontrol Çubuğu', value: fmt(state.controlRod, 1), unit: '%' }
          ],
          headers: ['Tepkime', 'Çubuk (%)', 'k_eff', 'Δm (u)', 'E (MeV)'],
          row: ['U-235 + n Fisyon', fmt(state.controlRod, 1), fmt(kEff, 3), '≈0.215', '≈200'],
          plot: {
            title: 'Nötron Çoğalma Faktörü',
            xLabel: 'Kontrol Çubuğu (%)',
            yLabel: 'Çoğalma faktörü',
            xMin: 0,
            xMax: 100,
            yMin: 0.3,
            yMax: 2.1,
            color: PALETTE.emerald,
            curveFn: (r) => 2.0 * (1 - 0.80 * (r / 100)),
            point: { x: state.controlRod, y: kEff }
          }
        };
      }
      const eFusion = 17.6;
      const thermalEnergy = 1.5 * CONST.k_B * state.tempMK * 1e6 / CONST.e / 1000;
      return {
        metrics: [
          { label: 'Tepkime Başına Açığa Çıkan Enerji', value: fmt(eFusion, 1), unit: 'MeV' },
          { label: 'Tepkime Başına Kütle Açığı Δm', value: '0.0189', unit: 'u' },
          { label: 'Plazma Sıcaklığı', value: fmt(state.tempMK, 0), unit: 'MK' },
          { label: 'İyon Başına Ortalama Isıl Kinetik Enerji', value: fmt(thermalEnergy, 2), unit: 'keV' }
        ],
        headers: ['Tepkime', 'T (MK)', 'Δm (u)', 'Açığa çıkan enerji (MeV)', 'Ortalama ısıl kinetik enerji (keV)'],
        row: ['D–T Füzyonu', fmt(state.tempMK, 0), '0.0189', fmt(eFusion, 1), fmt(thermalEnergy, 2)],
        plot: {
          title: 'D–T Tepkimesi Başına Açığa Çıkan Enerji',
          xLabel: 'Plazma sıcaklığı (MK)',
          yLabel: 'Tepkime başına enerji (MeV)',
          xMin: 20,
          xMax: 200,
          yMin: 0,
          yMax: 22,
          color: PALETTE.amber,
          curveFn: () => eFusion,
          point: { x: state.tempMK, y: eFusion }
        }
      };
    }
  },

];
