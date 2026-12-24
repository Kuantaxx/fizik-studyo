/**
 * TYMM FİZİK ŞEHRİ — Interactive 3D Deneyap Atölyesi (Fizik Atölyesi & Deney Salonu)
 * Lazy-loaded daylight procedural Three.js workshop matching the sawtooth-roof Deneyap Atölyesi building:
 * - Sawtooth skylight studio hall, terrazzo floor, live formula chalkboard, wooden shelving props
 * - 4 clickable live-physics 3D workbenches with OrbitControls & projected station pins:
 *   1. Sarkaç & Salınım Tezgâhı (length, angle, gravity body, live oscillation, Ek/Ep bar)
 *   2. Optik & Prizma Masası (Snell's law laser refraction, reflection, total internal reflection, RGB dispersion)
 *   3. Eğik Düzlem & Sürtünme Rampası (tilting ramp, 3D force vector arrows, animated accelerated release)
 *   4. Yay-Kütle & Hooke Standı (helical 3D spring, mass & k sliders, damping toggle, impulse oscillation)
 * - Stateless module (no direct browser storage access) and zero external GLB/CDN dependencies.
 */
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import { mergeStaticSubtree } from './perf_optimizer.js';
import { loadCityGLB, normalizeGLBToBox } from './postfx_and_glb.js';
import { createInteriorGameEnhancer, readInteriorGamepad } from './interior_game_enhancer.js';
import { getThree } from '../three_loader.js';

const G_DEFAULT = 10;

export const LAB_GRAVITY_BODIES = Object.freeze([
  { id: 'moon', label: 'Ay', g: 1.62 },
  { id: 'mars', label: 'Mars', g: 3.72 },
  { id: 'earth', label: 'Dünya', g: 10 },
  { id: 'jupiter', label: 'Jüpiter', g: 24.79 }
]);

export const OPTICS_MEDIA = Object.freeze([
  { id: 'air', label: 'Hava (1,00)', n: 1.0, tint: 0xe0f2fe },
  { id: 'water', label: 'Su (1,33)', n: 1.33, tint: 0x38bdf8 },
  { id: 'glass', label: 'Cam (1,52)', n: 1.52, tint: 0x0ea5e9 },
  { id: 'diamond', label: 'Elmas (2,42)', n: 2.42, tint: 0xa78bfa }
]);

export const LAB_STATIONS = Object.freeze([
  {
    id: 'pendulum',
    key: '1',
    short: 'Sarkaç',
    label: 'Sarkaç & Salınım Tezgâhı',
    accent: '#059669',
    camPos: [-3.9, 3.05, 1.55],
    camTarget: [-3.9, 1.55, -2.1],
    pinPos: [-3.9, 3.05, -2.1],
    simCodes: ['FİZ.10.4.1', 'FİZ.10.4.1-zengin', 'FİZ.11.1.9-konik']
  },
  {
    id: 'optics',
    key: '2',
    short: 'Optik',
    label: 'Optik & Prizma Masası',
    accent: '#0284c7',
    camPos: [3.9, 3.35, 1.45],
    camTarget: [3.9, 1.28, -2.1],
    pinPos: [3.9, 2.75, -2.1],
    simCodes: ['FİZ.11.3.5', 'FİZ.11.3.8', 'FİZ.12.3.6', 'FİZ.11.3.7']
  },
  {
    id: 'ramp',
    key: '3',
    short: 'Rampa',
    label: 'Eğik Düzlem & Sürtünme',
    accent: '#d97706',
    camPos: [-3.75, 2.95, 5.45],
    camTarget: [-3.75, 1.35, 1.9],
    pinPos: [-3.75, 2.8, 1.9],
    simCodes: ['FİZ.11.1.5', 'FİZ.11.1.6', 'FİZ.11.1.4', 'FİZ.12.2.4']
  },
  {
    id: 'spring',
    key: '4',
    short: 'Yay',
    label: 'Yay-Kütle & Hooke Standı',
    accent: '#7c3aed',
    camPos: [3.8, 3.05, 5.45],
    camTarget: [3.8, 1.55, 1.9],
    pinPos: [3.8, 3.0, 1.9],
    simCodes: ['FİZ.12.2.2', 'FİZ.12.2.1', 'FİZ.12.2.3', 'FİZ.12.2.2-zengin']
  },
  {
    id: 'faraday',
    key: '5',
    short: 'İndüksiyon',
    label: 'Faraday & İndüksiyon Bobini',
    accent: '#0ea5e9',
    camPos: [0, 2.85, 3.35],
    camTarget: [0, 1.32, -0.35],
    pinPos: [0, 2.48, -0.35],
    simCodes: ['FİZ.11.2.11', 'FİZ.11.2.10', 'FİZ.11.2.6', 'FİZ.11.2.12']
  }
]);

const STATION_BY_ID = new Map(LAB_STATIONS.map((s) => [s.id, s]));
const OVERVIEW_CAM = Object.freeze({ pos: [0, 6.2, 10.6], target: [0, 1.45, -0.3] });

export function computePendulumMetrics(lengthM, angleDeg, g = G_DEFAULT) {
  const L = Math.max(0.1, Number(lengthM) || 1.2);
  const grav = Math.max(0.1, Number(g) || G_DEFAULT);
  const thetaRad = (Math.min(80, Math.max(1, Number(angleDeg) || 20)) * Math.PI) / 180;
  const omega = Math.sqrt(grav / L);
  const periodSec = (2 * Math.PI) / omega;
  const freqHz = 1 / periodSec;
  const maxHeightM = L * (1 - Math.cos(thetaRad));
  const maxSpeedMS = Math.sqrt(2 * grav * maxHeightM);
  return { lengthM: L, gravity: grav, angleDeg: (thetaRad * 180) / Math.PI, omega, periodSec, freqHz, maxHeightM, maxSpeedMS };
}

export function computeSnellRefraction(angleDeg, n1 = 1.0, n2 = 1.52) {
  const theta1Deg = Math.min(85, Math.max(0, Number(angleDeg) || 35));
  const theta1Rad = (theta1Deg * Math.PI) / 180;
  const idx1 = Math.max(1.0, Number(n1) || 1.0);
  const idx2 = Math.max(1.0, Number(n2) || 1.0);
  const sin2 = (idx1 / idx2) * Math.sin(theta1Rad);
  const criticalDeg = idx1 > idx2 ? (Math.asin(idx2 / idx1) * 180) / Math.PI : null;
  if (Math.abs(sin2) > 1) {
    return {
      theta1Deg,
      theta2Deg: null,
      totalInternalReflection: true,
      criticalDeg,
      n1: idx1,
      n2: idx2
    };
  }
  return {
    theta1Deg,
    theta2Deg: (Math.asin(sin2) * 180) / Math.PI,
    totalInternalReflection: false,
    criticalDeg,
    n1: idx1,
    n2: idx2
  };
}

export function computeRampDynamics(angleDeg, massKg, mu = 0.18, g = G_DEFAULT) {
  const deg = Math.min(70, Math.max(2, Number(angleDeg) || 28));
  const rad = (deg * Math.PI) / 180;
  const m = Math.max(0.1, Number(massKg) || 2.0);
  const coeff = Math.max(0, Number(mu) || 0);
  const weightN = m * g;
  const parallelN = weightN * Math.sin(rad);
  const normalN = weightN * Math.cos(rad);
  const maxFrictionN = coeff * normalN;
  const moves = parallelN > maxFrictionN + 1e-4;
  const frictionN = moves ? maxFrictionN : parallelN;
  const netForceN = moves ? parallelN - frictionN : 0;
  const accelMS2 = netForceN / m;
  return { angleDeg: deg, massKg: m, mu: coeff, weightN, parallelN, normalN, frictionN, maxFrictionN, netForceN, accelMS2, moves };
}

export function computeSpringMetrics(k, massKg, ampM = 0.14, g = G_DEFAULT) {
  const stiffness = Math.max(5, Number(k) || 60);
  const m = Math.max(0.1, Number(massKg) || 1.2);
  const amp = Math.max(0.01, Number(ampM) || 0.14);
  const stretchM = (m * g) / stiffness;
  const omega = Math.sqrt(stiffness / m);
  const periodSec = (2 * Math.PI) / omega;
  const freqHz = 1 / periodSec;
  const energyJ = 0.5 * stiffness * amp * amp;
  const maxForceN = stiffness * (stretchM + amp);
  return { k: stiffness, massKg: m, stretchM, omega, periodSec, freqHz, energyJ, maxForceN };
}

export function computeFaradayEmf(turns = 150, freqHz = 0.85, fieldT = 0.65, phaseRad = 0, loadOhm = 12) {
  const N = Math.max(10, Math.min(500, Number(turns) || 150));
  const f = Math.max(0.05, Math.min(5, Number(freqHz) || 0.85));
  const B = Math.max(0.05, Math.min(2.5, Number(fieldT) || 0.65));
  const R = Math.max(1, Number(loadOhm) || 12);
  const areaM2 = 0.0045;
  const omega = 2 * Math.PI * f;
  const fluxMaxWb = B * areaM2;
  const emfPeakV = N * fluxMaxWb * omega;
  const emfInstV = emfPeakV * Math.sin(phaseRad);
  const currentA = emfInstV / R;
  const powerW = Math.abs(emfInstV * currentA);
  return {
    turns: N,
    freqHz: f,
    fieldT: B,
    loadOhm: R,
    omega,
    fluxMaxMwb: fluxMaxWb * 1000,
    emfPeakV,
    emfInstV,
    currentA,
    powerW,
    normalizedEmf: emfPeakV > 1e-6 ? emfInstV / emfPeakV : 0
  };
}

function fmt(val, digits = 2) {
  return Number(val).toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeFloorTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7edf3';
  ctx.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const alt = ((x / tile) + (y / tile)) % 2 === 0;
      ctx.fillStyle = alt ? '#e9eff5' : '#dfe7ef';
      ctx.fillRect(x, y, tile, tile);
      ctx.strokeStyle = 'rgba(100,116,139,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
    }
  }
  // subtle terrazzo flecks
  for (let i = 0; i < 420; i++) {
    const fx = (i * 97) % 512;
    const fy = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(15,118,110,0.09)' : 'rgba(71,85,105,0.08)';
    ctx.fillRect(fx, fy, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  if (tex.wrapS !== undefined && THREE.RepeatWrapping) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat?.set?.(4, 3);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeChalkboardTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 520;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 1024, 520);
  grad.addColorStop(0, '#0f2924');
  grad.addColorStop(0.5, '#13332d');
  grad.addColorStop(1, '#0d2420');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 520);

  // Subtle grid
  ctx.strokeStyle = 'rgba(226,232,240,0.06)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke();
  }
  for (let y = 32; y < 520; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
  }

  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('DENEYAP ATÖLYESİ · ARAŞTIRMA SORULARI', 46, 56);
  ctx.fillStyle = 'rgba(167,243,208,0.45)';
  ctx.fillRect(46, 70, 932, 2);

  const blocks = [
    { x: 52, y: 128, color: '#6ee7b7', title: '1 · BASİT SARKAÇ', question: 'Periyodu ne etkiler?', sub: 'İp boyunu koru ve farklı kütleleri karşılaştır.' },
    { x: 540, y: 128, color: '#7dd3fc', title: '2 · SNELL YASASI', question: 'Işın nasıl ilerler?', sub: 'Geliş açısını değiştir ve ışının izini çiz.' },
    { x: 52, y: 278, color: '#fcd34d', title: '3 · EĞİK DÜZLEM', question: 'Blok ne zaman kayar?', sub: 'Yüzeyi aynı tut ve eğimi adım adım değiştir.' },
    { x: 540, y: 278, color: '#c4b5fd', title: '4 · HOOKE & YAY', question: 'Yay ne kadar uzar?', sub: 'Aynı yaya farklı yükler as ve uzamayı ölç.' }
  ];
  for (const b of blocks) {
    ctx.fillStyle = b.color;
    ctx.font = 'bold 17px monospace';
    ctx.fillText(b.title, b.x, b.y);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText(b.question, b.x, b.y + 42);
    ctx.fillStyle = 'rgba(226,232,240,0.78)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(b.sub, b.x, b.y + 72);
  }
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('5 · FARADAY İNDÜKSİYON YASASI', 52, 412);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 29px Georgia, serif';
  ctx.fillText('Bobindeki akım nasıl değişir?', 52, 452);
  ctx.fillStyle = 'rgba(226,232,240,0.78)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Mıknatısı bobine farklı süratlerle yaklaştır. Her denemede ampulün parlaklığını karşılaştır.', 52, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeGalvanometerTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 180);
  ctx.beginPath();
  ctx.arc(128, 152, 92, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = -4; i <= 4; i++) {
    const a = -Math.PI * 0.5 + i * 0.24;
    const x1 = 128 + Math.cos(a) * 80;
    const y1 = 152 + Math.sin(a) * 80;
    const x2 = 128 + Math.cos(a) * 95;
    const y2 = 152 + Math.sin(a) * 95;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = i === 0 ? '#0ea5e9' : (i < 0 ? '#ef4444' : '#10b981');
    ctx.lineWidth = i === 0 ? 3 : 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('−', 36, 98);
  ctx.fillStyle = '#0f172a';
  ctx.fillText('0', 121, 52);
  ctx.fillStyle = '#10b981';
  ctx.fillText('+', 206, 98);
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('GALVANOMETRE (mV)', 52, 174);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeRulerTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 64, 512);
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i <= 40; i++) {
    const y = 20 + i * 11.8;
    const major = i % 5 === 0;
    ctx.fillRect(0, y, major ? 30 : 16, major ? 2.4 : 1.2);
    if (major) {
      ctx.font = 'bold 12px monospace';
      ctx.fillText(String(i * 2), 34, y + 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeRayCylinder(THREE, colorHex, radius = 0.017) {
  const geom = new THREE.CylinderGeometry(radius, radius, 1, 10);
  geom.rotateZ(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.94 });
  return new THREE.Mesh(geom, mat);
}

function orientRayXZ(mesh, x1, z1, x2, z2, y) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.005) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
  mesh.scale.set(len, 1, 1);
  mesh.rotation.set(0, -Math.atan2(dz, dx), 0);
}

function makeForceArrow(THREE, colorHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 10), mat);
  shaft.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 12), mat);
  head.position.y = 1.06;
  g.add(shaft, head);
  g.userData.shaft = shaft;
  g.userData.head = head;
  return g;
}

function setArrowLength(arrow, len) {
  if (!arrow) return;
  if (len < 0.06) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  const clamped = Math.min(0.95, len);
  arrow.userData.shaft.scale.set(1, clamped, 1);
  arrow.userData.shaft.position.y = clamped * 0.5;
  arrow.userData.head.position.y = clamped + 0.055;
}

export function createSandboxLab3D({
  hostEl,
  getSims,
  onSelectSim,
  onOpenSandbox2D,
  onExit,
  getCurriculumLabel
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

  let activeStationId = 'pendulum';
  let hoveredStationId = null;
  let simPaused = false;
  let simSpeed = 1;
  let simTime = 0;

  const state = {
    pendLen: 1.4,
    pendAngle: 28,
    pendBody: 'earth',
    optAngle: 38,
    optMedium: 'glass',
    optFromDense: false,
    rampAngle: 28,
    rampMass: 3.0,
    rampMu: 0.18,
    rampActive: false,
    rampPos: 0,
    rampVel: 0,
    springK: 65,
    springMass: 1.4,
    springDamp: false,
    springPhase: 0,
    springAmp: 0.22,
    faradayTurns: 160,
    faradayFreq: 0.85,
    faradayField: 0.7,
    faradayAuto: true,
    faradayPhase: 0,
    faradayPulseVel: 0,
    faradayPulsePos: 0
  };

  // 3D dynamic refs
  const pickables = [];
  const benchBeacons = new Map();
  const benchAnchors = new Map();
  let pendPivot = null;
  let pendRod = null;
  let pendBob = null;
  let rayIn = null;
  let rayRefl = null;
  let rayRefr = null;
  let rayDisp = [];
  let laserHead = null;
  let opticsBlockMat = null;
  let rampHinge = null;
  let rampBlock = null;
  let rampArrowPar = null;
  let rampArrowFric = null;
  let rampArrowNorm = null;
  let springCoil = null;
  let springWeight = null;
  let springAnchorY = 0;
  let faradayMagnet = null;
  let faradayBulbMat = null;
  let faradayHaloMat = null;
  let faradayRingMats = [];
  let faradayNeedle = null;
  const faradayScopeHistory = new Array(96).fill(0);
  let faradayScopeAccum = 0;

  let camTween = null;
  let projVec = null;
  let ptrDownX = 0;
  let ptrDownY = 0;
  let ptrMoved = false;
  let lastHoverAt = 0;

  function getSimByCodeMap() {
    const map = new Map();
    for (const s of getSims?.() || []) map.set(String(s.code), s);
    return map;
  }

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function flyTo(posArr, targetArr, dur = 0.68) {
    if (!camera || !controls) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || dur <= 0) {
      camera.position.set(...posArr);
      controls.target.set(...targetArr);
      controls.update();
      camTween = null;
      return;
    }
    camTween = {
      t: 0,
      dur,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...posArr),
      fromTgt: controls.target.clone(),
      toTgt: new THREE.Vector3(...targetArr)
    };
  }

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('section');
    overlayEl.id = 'sandboxLabOverlay';
    overlayEl.className = 'lab3d-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', 'Deneyap Atölyesi');

    overlayEl.innerHTML = `
      <canvas class="lab3d-canvas" aria-label="Deneyap Atölyesi 3B fizik atölyesi sahnesi"></canvas>
      <div class="lab3d-pins"></div>

      <header class="lab3d-topbar">
        <div class="lab3d-brand">
          <span class="lab3d-crest" aria-hidden="true">LAB</span>
          <div class="lab3d-brand-text">
            <strong>Fizik Atölyesi</strong>
            <span>Deneyap Atölyesi · Deney Masaları</span>
          </div>
        </div>
        <nav class="lab3d-nav" role="tablist" aria-label="Atölye tezgâhları">
          <button type="button" class="lab3d-tab" data-lab-station="overview" role="tab" aria-selected="false">Salon</button>
          ${LAB_STATIONS.map((s) => `
            <button type="button" class="lab3d-tab" data-lab-station="${s.id}" role="tab" aria-selected="false" style="--st-accent:${s.accent}" title="${escapeHtml(s.label)} (${s.key})">${escapeHtml(s.short)}</button>
          `).join('')}
        </nav>
        <div class="lab3d-top-actions">
          <button type="button" class="lab3d-ctrl-btn" id="btnLabToggle" aria-pressed="false" title="Hareketi duraklat / başlat (Boşluk)">Duraklat</button>
          <button type="button" class="lab3d-ctrl-btn" id="btnLabSpeed" title="Zaman ölçeğini değiştir">1×</button>
          <button type="button" class="lab3d-studio-btn" id="btnLabOpen2D" title="Serbest Tasarım Stüdyosunu Aç">Tasarım Stüdyosu ↗</button>
          <button type="button" class="lab3d-exit-btn" id="btnLabExit" title="Lise Kampüsüne Dön (Esc)">← Kampüse Dön</button>
        </div>
      </header>

      <aside class="lab3d-panel" id="labStationPanel" aria-label="Deney tezgâhı kontrol paneli"></aside>
      <div class="lab3d-status" id="labStatusSr" role="status" aria-live="polite"></div>
      <div class="lab3d-hint">WASD: Gez · Sürükle: Döndür · 1–5: Tezgâhlar · Boşluk: Duraklat · R: Salon · Esc: Çık</div>
    `;

    hostEl.appendChild(overlayEl);
    canvasEl = overlayEl.querySelector('.lab3d-canvas');
    panelEl = overlayEl.querySelector('#labStationPanel');
    statusEl = overlayEl.querySelector('#labStatusSr');
    pinsLayerEl = overlayEl.querySelector('.lab3d-pins');

    stationPins.clear();
    for (const s of LAB_STATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab3d-pin';
      btn.dataset.stationId = s.id;
      btn.style.setProperty('--st-accent', s.accent);
      btn.innerHTML = `<span class="lab3d-pin-dot"></span><span>${escapeHtml(s.short)}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusStation(s.id);
      });
      pinsLayerEl.appendChild(btn);
      stationPins.set(s.id, btn);
    }

    overlayEl.querySelectorAll('[data-lab-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.labStation;
        if (id === 'overview') focusOverview();
        else focusStation(id);
      });
    });
    overlayEl.querySelector('#btnLabToggle')?.addEventListener('click', toggleSimPaused);
    overlayEl.querySelector('#btnLabSpeed')?.addEventListener('click', cycleSimSpeed);
    overlayEl.querySelector('#btnLabOpen2D')?.addEventListener('click', () => {
      close(false);
      onOpenSandbox2D?.();
    });
    overlayEl.querySelector('#btnLabExit')?.addEventListener('click', () => close(true));
  }

  function syncControlsUI() {
    const tBtn = overlayEl?.querySelector('#btnLabToggle');
    if (tBtn) {
      tBtn.textContent = simPaused ? 'Başlat' : 'Duraklat';
      tBtn.classList.toggle('active', simPaused);
      tBtn.setAttribute('aria-pressed', String(simPaused));
    }
    const sBtn = overlayEl?.querySelector('#btnLabSpeed');
    if (sBtn) sBtn.textContent = `${simSpeed}×`;
  }

  function toggleSimPaused() {
    simPaused = !simPaused;
    syncControlsUI();
    announce(simPaused ? 'Atölye animasyonu duraklatıldı.' : 'Atölye animasyonu başlatıldı.');
  }

  function cycleSimSpeed() {
    const speeds = [0.5, 1, 2];
    simSpeed = speeds[(speeds.indexOf(simSpeed) + 1) % speeds.length];
    syncControlsUI();
  }

  function syncTabs() {
    if (!overlayEl) return;
    overlayEl.querySelectorAll('[data-lab-station]').forEach((btn) => {
      const id = btn.dataset.labStation;
      const act = (id === 'overview' && !activeStationId) || id === activeStationId;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });
    for (const [id, pin] of stationPins) {
      pin.classList.toggle('active', id === activeStationId);
      pin.classList.toggle('is-hovered', id === hoveredStationId);
    }
  }

  function syncOpticsVisuals() {
    if (!rayIn || !rayRefl || !rayRefr) return;
    const med = OPTICS_MEDIA.find((m) => m.id === state.optMedium) || OPTICS_MEDIA[2];
    if (opticsBlockMat) opticsBlockMat.color.setHex(med.tint);
    const n1 = state.optFromDense ? med.n : 1.0;
    const n2 = state.optFromDense ? 1.0 : med.n;
    const res = computeSnellRefraction(state.optAngle, n1, n2);
    const a1 = (res.theta1Deg * Math.PI) / 180;
    const y = 1.15;
    const len = 1.02;
    const inSign = state.optFromDense ? -1 : 1;
    const outSign = -inSign;
    const sx = -Math.sin(a1) * len;
    const sz = inSign * Math.cos(a1) * len;
    orientRayXZ(rayIn, sx, sz, 0, 0, y);
    if (laserHead) {
      laserHead.position.set(sx, y, sz);
      laserHead.lookAt(3.9, y, -2.1);
    }
    const rx = Math.sin(a1) * len;
    const rz = inSign * Math.cos(a1) * len;
    orientRayXZ(rayRefl, 0, 0, rx, rz, y);
    if (res.totalInternalReflection) {
      rayRefr.visible = false;
      rayDisp.forEach((r) => { r.visible = false; });
      rayRefl.material.opacity = 1;
    } else {
      rayRefl.material.opacity = 0.55;
      const a2 = (res.theta2Deg * Math.PI) / 180;
      const tx = Math.sin(a2) * len;
      const tz = outSign * Math.cos(a2) * len;
      orientRayXZ(rayRefr, 0, 0, tx, tz, y);
      const spread = Math.max(0, (med.n - 1) * 0.09);
      rayDisp.forEach((r, idx) => {
        if (spread < 0.01) {
          r.visible = false;
          return;
        }
        const offset = (idx - 1) * spread;
        orientRayXZ(r, 0, 0, Math.sin(a2 + offset) * (len * 0.96), outSign * Math.cos(a2 + offset) * (len * 0.96), y + 0.008);
      });
    }
  }

  function syncRampVisuals() {
    if (!rampHinge || !rampBlock) return;
    const dyn = computeRampDynamics(state.rampAngle, state.rampMass, state.rampMu);
    const rad = (dyn.angleDeg * Math.PI) / 180;
    rampHinge.rotation.z = rad;
    const bx = 2.02 - state.rampPos * 1.82;
    rampBlock.position.set(bx, 0.14, 0);
    const scaleF = 0.015;
    setArrowLength(rampArrowPar, dyn.parallelN * scaleF);
    setArrowLength(rampArrowFric, dyn.frictionN * scaleF);
    setArrowLength(rampArrowNorm, dyn.normalN * scaleF);
  }

  function renderSimLinksHtml(codes) {
    const map = getSimByCodeMap();
    const matched = codes.map((c) => map.get(c)).filter(Boolean);
    if (!matched.length) return '';
    return `
      <div class="lab3d-sim-links">
        <div class="lab3d-sec-label">İlgili Müfredat Deneyleri</div>
        <div class="lab3d-sim-grid">
          ${matched.map((s) => {
            const lbl = typeof getCurriculumLabel === 'function' ? getCurriculumLabel(s) : s.code;
            return `<button type="button" class="lab3d-sim-btn" data-open-sim="${escapeHtml(s.code)}">
              <span class="lab3d-sim-code">${escapeHtml(lbl)}</span>
              <span class="lab3d-sim-title">${escapeHtml(s.title || s.code)}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;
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

    let body = '';
    if (st.id === 'pendulum') {
      const gb = LAB_GRAVITY_BODIES.find((b) => b.id === state.pendBody) || LAB_GRAVITY_BODIES[2];
      const m = computePendulumMetrics(state.pendLen, state.pendAngle, gb.g);
      body = `
        <div class="lab3d-chips">
          ${LAB_GRAVITY_BODIES.map((b) => `<button type="button" class="lab3d-chip${b.id === state.pendBody ? ' active' : ''}" data-pend-body="${b.id}">${escapeHtml(b.label)} (${fmt(b.g, 2)})</button>`).join('')}
        </div>
        <div class="lab3d-field">
          <label for="labPendLen"><span>İp Uzunluğu (L)</span><strong id="labPendLenVal">${fmt(state.pendLen, 2)} m</strong></label>
          <input id="labPendLen" type="range" min="0.3" max="3.0" step="0.05" value="${state.pendLen}" />
        </div>
        <div class="lab3d-field">
          <label for="labPendAng"><span>Başlangıç Açısı (θ₀)</span><strong id="labPendAngVal">${state.pendAngle}°</strong></label>
          <input id="labPendAng" type="range" min="5" max="45" step="1" value="${state.pendAngle}" />
        </div>
        <div class="lab3d-metrics">
          <div class="lab3d-metric"><span>Periyot (T)</span><strong id="labPendT">${fmt(m.periodSec, 2)} s</strong></div>
          <div class="lab3d-metric"><span>Frekans (f)</span><strong id="labPendF">${fmt(m.freqHz, 2)} Hz</strong></div>
          <div class="lab3d-metric"><span>Maks. Hız</span><strong id="labPendV">${fmt(m.maxSpeedMS, 2)} m/s</strong></div>
          <div class="lab3d-metric"><span>Çekim İvmesi (g)</span><strong>${fmt(gb.g, 2)} m/s²</strong></div>
        </div>
        <div class="lab3d-sec-label">Anlık Enerji Dağılımı (Ek / Ep)</div>
        <div class="lab3d-energy-bar"><div class="lab3d-energy-fill" id="labPendEkFill" style="width:50%"></div></div>
        <p class="lab3d-note">İpi 4 katına çıkarırsan periyot 2 katına çıkar; Ay'da aynı sarkaç Dünya'dakinden yaklaşık 2,5 kat yavaş salınır.</p>
      `;
    } else if (st.id === 'optics') {
      const med = OPTICS_MEDIA.find((x) => x.id === state.optMedium) || OPTICS_MEDIA[2];
      const n1 = state.optFromDense ? med.n : 1.0;
      const n2 = state.optFromDense ? 1.0 : med.n;
      const res = computeSnellRefraction(state.optAngle, n1, n2);
      body = `
        <div class="lab3d-chips">
          ${OPTICS_MEDIA.map((x) => `<button type="button" class="lab3d-chip${x.id === state.optMedium ? ' active' : ''}" data-opt-med="${x.id}">${escapeHtml(x.label)}</button>`).join('')}
        </div>
        <div class="lab3d-subtabs">
          <button type="button" class="lab3d-subtab${!state.optFromDense ? ' active' : ''}" data-opt-dir="in">Hava → Ortam</button>
          <button type="button" class="lab3d-subtab${state.optFromDense ? ' active' : ''}" data-opt-dir="out">Ortam → Hava</button>
        </div>
        <div class="lab3d-field">
          <label for="labOptAng"><span>Gelme Açısı (θ₁)</span><strong id="labOptAngVal">${state.optAngle}°</strong></label>
          <input id="labOptAng" type="range" min="10" max="75" step="1" value="${state.optAngle}" />
        </div>
        <div class="lab3d-metrics">
          <div class="lab3d-metric"><span>n₁ → n₂</span><strong>${fmt(n1, 2)} → ${fmt(n2, 2)}</strong></div>
          <div class="lab3d-metric"><span>Kırılma (θ₂)</span><strong id="labOptT2">${res.totalInternalReflection ? 'Tam Yansıma' : `${fmt(res.theta2Deg, 1)}°`}</strong></div>
          <div class="lab3d-metric"><span>Yansıma</span><strong id="labOptRefl">${state.optAngle}°</strong></div>
          <div class="lab3d-metric"><span>Sınır Açısı (θc)</span><strong>${res.criticalDeg !== null ? `${fmt(res.criticalDeg, 1)}°` : 'Yok'}</strong></div>
        </div>
        <p class="lab3d-note" id="labOptNote">${res.totalInternalReflection
          ? 'Gelme açısı sınır açısını aştı; ışın ikinci ortama geçmeden tamamen yansıyor (fiber optik ilkesi).'
          : 'Kırmızı gelen, kehribar yansıyan, mavi ise Snell yasasına göre kırılan lazer ışınını gösterir.'}</p>
      `;
    } else if (st.id === 'ramp') {
      const dyn = computeRampDynamics(state.rampAngle, state.rampMass, state.rampMu);
      body = `
        <div class="lab3d-field">
          <label for="labRampAng"><span>Eğim Açısı (θ)</span><strong id="labRampAngVal">${state.rampAngle}°</strong></label>
          <input id="labRampAng" type="range" min="5" max="55" step="1" value="${state.rampAngle}" />
        </div>
        <div class="lab3d-field">
          <label for="labRampMass"><span>Kütle (m)</span><strong id="labRampMassVal">${fmt(state.rampMass, 1)} kg</strong></label>
          <input id="labRampMass" type="range" min="0.5" max="10" step="0.5" value="${state.rampMass}" />
        </div>
        <div class="lab3d-field">
          <label for="labRampMu"><span>Sürtünme Katsayısı (μ)</span><strong id="labRampMuVal">${fmt(state.rampMu, 2)}</strong></label>
          <input id="labRampMu" type="range" min="0" max="0.8" step="0.02" value="${state.rampMu}" />
        </div>
        <div class="lab3d-metrics">
          <div class="lab3d-metric"><span>Eğim Bileşeni (F∥)</span><strong id="labRampPar">${fmt(dyn.parallelN, 1)} N</strong></div>
          <div class="lab3d-metric"><span>Sürtünme (fs)</span><strong id="labRampFric">${fmt(dyn.frictionN, 1)} N</strong></div>
          <div class="lab3d-metric"><span>Normal (FN)</span><strong id="labRampNorm">${fmt(dyn.normalN, 1)} N</strong></div>
          <div class="lab3d-metric"><span>İvme (a)</span><strong id="labRampAcc">${fmt(dyn.accelMS2, 2)} m/s²</strong></div>
        </div>
        <div class="lab3d-btn-row">
          <button type="button" class="lab3d-primary-btn" id="btnLabRampGo">Bloğu Bırak</button>
          <button type="button" class="lab3d-ghost-btn" id="btnLabRampReset">Yukarı Al</button>
        </div>
        <p class="lab3d-note" id="labRampNote">${dyn.moves
          ? 'Mavi ok F∥, turuncu ok fs, yeşil ok FN kuvvetini gösterir. Net kuvvet aşağı yönlü olduğundan blok hızlanır.'
          : 'F∥ ≤ μ · FN olduğu için sürtünme bloğu rampada tutuyor. Açıyı artır veya sürtünmeyi azalt.'}</p>
      `;
    } else if (st.id === 'spring') {
      const m = computeSpringMetrics(state.springK, state.springMass, 0.14);
      body = `
        <div class="lab3d-field">
          <label for="labSprK"><span>Yay Sabiti (k)</span><strong id="labSprKVal">${state.springK} N/m</strong></label>
          <input id="labSprK" type="range" min="10" max="200" step="5" value="${state.springK}" />
        </div>
        <div class="lab3d-field">
          <label for="labSprM"><span>Kütle (m)</span><strong id="labSprMVal">${fmt(state.springMass, 1)} kg</strong></label>
          <input id="labSprM" type="range" min="0.2" max="5.0" step="0.1" value="${state.springMass}" />
        </div>
        <div class="lab3d-metrics">
          <div class="lab3d-metric"><span>Denge Uzaması (x₀)</span><strong id="labSprX0">${fmt(m.stretchM * 100, 1)} cm</strong></div>
          <div class="lab3d-metric"><span>Periyot (T)</span><strong id="labSprT">${fmt(m.periodSec, 2)} s</strong></div>
          <div class="lab3d-metric"><span>Açısal Hız (ω)</span><strong id="labSprW">${fmt(m.omega, 2)} rad/s</strong></div>
          <div class="lab3d-metric"><span>Enerji (Ep)</span><strong id="labSprE">${fmt(m.energyJ, 2)} J</strong></div>
        </div>
        <div class="lab3d-btn-row">
          <button type="button" class="lab3d-primary-btn" id="btnLabSpringPull">Çek & Bırak</button>
          <button type="button" class="lab3d-ghost-btn${state.springDamp ? ' active' : ''}" id="btnLabSpringDamp">${state.springDamp ? 'Sönüm: Açık' : 'Sönüm: Kapalı'}</button>
        </div>
        <p class="lab3d-note">Yay sabiti büyüdükçe salınım hızlanır ve denge uzaması küçülür; kütle arttıkça periyot √m oranında uzar.</p>
      `;
    } else if (st.id === 'faraday') {
      const fm = computeFaradayEmf(state.faradayTurns, state.faradayFreq, state.faradayField, state.faradayPhase);
      body = `
        <div class="lab3d-field">
          <label for="labFarTurns"><span>Sarım Sayısı (N)</span><strong id="labFarTurnsVal">${state.faradayTurns} sarım</strong></label>
          <input id="labFarTurns" type="range" min="40" max="300" step="10" value="${state.faradayTurns}" />
        </div>
        <div class="lab3d-field">
          <label for="labFarFreq"><span>Salınım Frekansı (f)</span><strong id="labFarFreqVal">${fmt(state.faradayFreq, 2)} Hz</strong></label>
          <input id="labFarFreq" type="range" min="0.2" max="2.0" step="0.05" value="${state.faradayFreq}" />
        </div>
        <div class="lab3d-field">
          <label for="labFarField"><span>Manyetik Alan (B)</span><strong id="labFarFieldVal">${fmt(state.faradayField, 2)} T</strong></label>
          <input id="labFarField" type="range" min="0.2" max="1.2" step="0.05" value="${state.faradayField}" />
        </div>
        <div class="lab3d-metrics">
          <div class="lab3d-metric"><span>Anlık EMK (ε)</span><strong id="labFarEmf">${fmt(fm.emfInstV, 2)} V</strong></div>
          <div class="lab3d-metric"><span>Tepe EMK (εₘₐₖₛ)</span><strong id="labFarPeak">${fmt(fm.emfPeakV, 2)} V</strong></div>
          <div class="lab3d-metric"><span>Akım (I)</span><strong id="labFarCurr">${fmt(fm.currentA * 1000, 0)} mA</strong></div>
          <div class="lab3d-metric"><span>Ampul Gücü (P)</span><strong id="labFarPow">${fmt(fm.powerW, 2)} W</strong></div>
        </div>
        <div class="lab3d-sec-label">Canlı Osiloskop · ε(t) İndüksiyon Dalga Formu</div>
        <canvas id="labFaradayScope" class="lab3d-scope" width="280" height="84" aria-label="Canlı indüksiyon EMK osiloskop grafiği"></canvas>
        <div class="lab3d-btn-row">
          <button type="button" class="lab3d-primary-btn" id="btnLabFarPulse">Mıknatıs Darbesi (İt/Çek)</button>
          <button type="button" class="lab3d-ghost-btn${state.faradayAuto ? ' active' : ''}" id="btnLabFarAuto">${state.faradayAuto ? 'Salınım: Açık' : 'Salınım: Kapalı'}</button>
        </div>
        <p class="lab3d-note">Mıknatıs bobine girerken ve çıkarken galvanometre ibresi zıt yönlere sapar (Lenz Yasası); hız ve sarım arttıkça ampul parlar.</p>
      `;
    }

    panelEl.innerHTML = `
      <div class="lab3d-panel-head">
        <div>
          <span class="lab3d-eyebrow">İSTASYON ${st.key} / ${LAB_STATIONS.length}</span>
          <h2>${escapeHtml(st.label)}</h2>
        </div>
        <button type="button" class="lab3d-panel-close" id="btnLabPanelClose" aria-label="Paneli kapat">✕</button>
      </div>
      <div class="lab3d-panel-body">
        ${body}
        ${renderSimLinksHtml(st.simCodes)}
      </div>
    `;
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    bindPanelEvents();
  }

  function bindPanelEvents() {
    if (!panelEl) return;
    panelEl.querySelector('#btnLabPanelClose')?.addEventListener('click', focusOverview);
    panelEl.querySelectorAll('[data-open-sim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sim = getSimByCodeMap().get(btn.dataset.openSim);
        if (!sim) return;
        close(false);
        onSelectSim?.(sim);
      });
    });

    // Pendulum
    panelEl.querySelectorAll('[data-pend-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pendBody = btn.dataset.pendBody;
        renderPanel();
      });
    });
    const refreshPend = () => {
      const gb = LAB_GRAVITY_BODIES.find((b) => b.id === state.pendBody) || LAB_GRAVITY_BODIES[2];
      const m = computePendulumMetrics(state.pendLen, state.pendAngle, gb.g);
      const lv = panelEl.querySelector('#labPendLenVal');
      const av = panelEl.querySelector('#labPendAngVal');
      if (lv) lv.textContent = `${fmt(state.pendLen, 2)} m`;
      if (av) av.textContent = `${state.pendAngle}°`;
      const tv = panelEl.querySelector('#labPendT');
      const fv = panelEl.querySelector('#labPendF');
      const vv = panelEl.querySelector('#labPendV');
      if (tv) tv.textContent = `${fmt(m.periodSec, 2)} s`;
      if (fv) fv.textContent = `${fmt(m.freqHz, 2)} Hz`;
      if (vv) vv.textContent = `${fmt(m.maxSpeedMS, 2)} m/s`;
    };
    panelEl.querySelector('#labPendLen')?.addEventListener('input', (ev) => {
      state.pendLen = Number(ev.target.value);
      refreshPend();
    });
    panelEl.querySelector('#labPendAng')?.addEventListener('input', (ev) => {
      state.pendAngle = Number(ev.target.value);
      refreshPend();
    });

    // Optics
    panelEl.querySelectorAll('[data-opt-med]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.optMedium = btn.dataset.optMed;
        syncOpticsVisuals();
        renderPanel();
      });
    });
    panelEl.querySelectorAll('[data-opt-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.optFromDense = btn.dataset.optDir === 'out';
        syncOpticsVisuals();
        renderPanel();
      });
    });
    panelEl.querySelector('#labOptAng')?.addEventListener('input', (ev) => {
      state.optAngle = Number(ev.target.value);
      syncOpticsVisuals();
      const med = OPTICS_MEDIA.find((x) => x.id === state.optMedium) || OPTICS_MEDIA[2];
      const n1 = state.optFromDense ? med.n : 1.0;
      const n2 = state.optFromDense ? 1.0 : med.n;
      const res = computeSnellRefraction(state.optAngle, n1, n2);
      const av = panelEl.querySelector('#labOptAngVal');
      const rv = panelEl.querySelector('#labOptRefl');
      const t2 = panelEl.querySelector('#labOptT2');
      const note = panelEl.querySelector('#labOptNote');
      if (av) av.textContent = `${state.optAngle}°`;
      if (rv) rv.textContent = `${state.optAngle}°`;
      if (t2) t2.textContent = res.totalInternalReflection ? 'Tam Yansıma' : `${fmt(res.theta2Deg, 1)}°`;
      if (note) {
        note.textContent = res.totalInternalReflection
          ? 'Gelme açısı sınır açısını aştı; ışın ikinci ortama geçmeden tamamen yansıyor (fiber optik ilkesi).'
          : 'Kırmızı gelen, kehribar yansıyan, mavi ise Snell yasasına göre kırılan lazer ışınını gösterir.';
      }
    });

    // Ramp
    const refreshRamp = () => {
      const dyn = computeRampDynamics(state.rampAngle, state.rampMass, state.rampMu);
      syncRampVisuals();
      const mapTxt = {
        '#labRampAngVal': `${state.rampAngle}°`,
        '#labRampMassVal': `${fmt(state.rampMass, 1)} kg`,
        '#labRampMuVal': fmt(state.rampMu, 2),
        '#labRampPar': `${fmt(dyn.parallelN, 1)} N`,
        '#labRampFric': `${fmt(dyn.frictionN, 1)} N`,
        '#labRampNorm': `${fmt(dyn.normalN, 1)} N`,
        '#labRampAcc': `${fmt(dyn.accelMS2, 2)} m/s²`,
        '#labRampNote': dyn.moves
          ? 'Mavi ok F∥, turuncu ok fs, yeşil ok FN kuvvetini gösterir. Net kuvvet aşağı yönlü olduğundan blok hızlanır.'
          : 'F∥ ≤ μ · FN olduğu için sürtünme bloğu rampada tutuyor. Açıyı artır veya sürtünmeyi azalt.'
      };
      for (const [sel, txt] of Object.entries(mapTxt)) {
        const el = panelEl.querySelector(sel);
        if (el) el.textContent = txt;
      }
    };
    panelEl.querySelector('#labRampAng')?.addEventListener('input', (ev) => { state.rampAngle = Number(ev.target.value); refreshRamp(); });
    panelEl.querySelector('#labRampMass')?.addEventListener('input', (ev) => { state.rampMass = Number(ev.target.value); refreshRamp(); });
    panelEl.querySelector('#labRampMu')?.addEventListener('input', (ev) => { state.rampMu = Number(ev.target.value); refreshRamp(); });
    panelEl.querySelector('#btnLabRampGo')?.addEventListener('click', () => {
      state.rampPos = 0;
      state.rampVel = 0;
      const dyn = computeRampDynamics(state.rampAngle, state.rampMass, state.rampMu);
      state.rampActive = dyn.moves;
      syncRampVisuals();
      announce(dyn.moves ? `Blok ${fmt(dyn.accelMS2, 2)} m/s² ivmeyle kaymaya başladı.` : 'Sürtünme yeterli; blok hareketsiz kaldı.');
    });
    panelEl.querySelector('#btnLabRampReset')?.addEventListener('click', () => {
      state.rampActive = false;
      state.rampPos = 0;
      state.rampVel = 0;
      syncRampVisuals();
    });

    // Spring
    const refreshSpring = () => {
      const m = computeSpringMetrics(state.springK, state.springMass, 0.14);
      const mapTxt = {
        '#labSprKVal': `${state.springK} N/m`,
        '#labSprMVal': `${fmt(state.springMass, 1)} kg`,
        '#labSprX0': `${fmt(m.stretchM * 100, 1)} cm`,
        '#labSprT': `${fmt(m.periodSec, 2)} s`,
        '#labSprW': `${fmt(m.omega, 2)} rad/s`,
        '#labSprE': `${fmt(m.energyJ, 2)} J`
      };
      for (const [sel, txt] of Object.entries(mapTxt)) {
        const el = panelEl.querySelector(sel);
        if (el) el.textContent = txt;
      }
    };
    panelEl.querySelector('#labSprK')?.addEventListener('input', (ev) => { state.springK = Number(ev.target.value); refreshSpring(); });
    panelEl.querySelector('#labSprM')?.addEventListener('input', (ev) => { state.springMass = Number(ev.target.value); refreshSpring(); });
    panelEl.querySelector('#btnLabSpringPull')?.addEventListener('click', () => {
      state.springAmp = 0.28;
      state.springPhase = 0;
      announce('Yay çekilip bırakıldı.');
    });
    panelEl.querySelector('#btnLabSpringDamp')?.addEventListener('click', () => {
      state.springDamp = !state.springDamp;
      renderPanel();
    });

    // Faraday Induction
    const refreshFaraday = () => {
      const fm = computeFaradayEmf(state.faradayTurns, state.faradayFreq, state.faradayField, state.faradayPhase);
      const mapTxt = {
        '#labFarTurnsVal': `${state.faradayTurns} sarım`,
        '#labFarFreqVal': `${fmt(state.faradayFreq, 2)} Hz`,
        '#labFarFieldVal': `${fmt(state.faradayField, 2)} T`,
        '#labFarPeak': `${fmt(fm.emfPeakV, 2)} V`
      };
      for (const [sel, txt] of Object.entries(mapTxt)) {
        const el = panelEl.querySelector(sel);
        if (el) el.textContent = txt;
      }
    };
    panelEl.querySelector('#labFarTurns')?.addEventListener('input', (ev) => { state.faradayTurns = Number(ev.target.value); refreshFaraday(); });
    panelEl.querySelector('#labFarFreq')?.addEventListener('input', (ev) => { state.faradayFreq = Number(ev.target.value); refreshFaraday(); });
    panelEl.querySelector('#labFarField')?.addEventListener('input', (ev) => { state.faradayField = Number(ev.target.value); refreshFaraday(); });
    panelEl.querySelector('#btnLabFarAuto')?.addEventListener('click', () => {
      state.faradayAuto = !state.faradayAuto;
      renderPanel();
    });
    panelEl.querySelector('#btnLabFarPulse')?.addEventListener('click', () => {
      state.faradayAuto = false;
      state.faradayPulsePos = state.faradayPulsePos >= 0 ? -0.58 : 0.58;
      state.faradayPulseVel = state.faradayPulsePos < 0 ? 4.4 : -4.4;
      labGameEnhancer?.foley?.selectChime?.();
      labGameEnhancer?.addTrauma?.(0.14);
      announce('Mıknatıs bobin içinden hızla geçirildi.');
      renderPanel();
    });
  }

  let labGameEnhancer = null;
  let labDustPoints = null;
  let labStepAccum = 0;
  const pressedKeys = new Set();
  let walkFwdVec = null;
  let walkRightVec = null;

  function focusStation(stationId) {
    const st = STATION_BY_ID.get(stationId);
    if (!st) return;
    activeStationId = st.id;
    syncTabs();
    renderPanel();
    flyTo(st.camPos, st.camTarget, 0.68);
    labGameEnhancer?.foley?.selectChime?.();
    labGameEnhancer?.setFocusRing?.(st.camTarget, parseInt(st.accent.replace('#', ''), 16) || 0x059669);
    announce(`${st.label} seçildi.`);
  }

  function focusOverview() {
    activeStationId = null;
    syncTabs();
    renderPanel();
    flyTo(OVERVIEW_CAM.pos, OVERVIEW_CAM.target, 0.72);
    labGameEnhancer?.setFocusRing?.(null);
    announce('Fizik Atölyesi genel görünümü.');
  }

  function tagPickable(obj, stationId) {
    obj.traverse((ch) => {
      if ((ch.isMesh || ch.geometry) && ch.userData.labStationId !== stationId) {
        ch.userData.labStationId = stationId;
        pickables.push(ch);
      }
    });
  }

  function buildWorkbenchBase(x, z, w, d, accentHex, stationId) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    const topMat = new THREE.MeshStandardMaterial({ color: stationId === 'optics' ? 0x1e293b : 0xd6b485, roughness: 0.52, metalness: stationId === 'optics' ? 0.35 : 0.04 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), topMat);
    top.position.y = 0.94;
    g.add(top);

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.05, d - 0.24), legMat);
    shelf.position.y = 0.26;
    g.add(shelf);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), legMat);
        leg.position.set(sx * (w * 0.5 - 0.12), 0.45, sz * (d * 0.5 - 0.12));
        g.add(leg);
      }
    }

    const beaconMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.55 });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.035, 0.035), beaconMat);
    trim.position.set(0, 0.94, d * 0.5 + 0.01);
    g.add(trim);
    benchBeacons.set(stationId, beaconMat);

    scene.add(g);
    tagPickable(g, stationId);
    return g;
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcfdce8);
    scene.fog = new THREE.Fog(0xcfdce8, 18, 38);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 0.74);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 0.85);
    sun.position.set(6, 11, 7);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbae6fd, 0.36);
    fill.position.set(-7, 6, -4);
    scene.add(fill);

    // Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 15),
      new THREE.MeshStandardMaterial({ map: makeFloorTexture(THREE), roughness: 0.72, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.88, side: THREE.DoubleSide });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.8), wallMat);
    backWall.position.set(0, 3.4, -6.2);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(15, 6.8), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-8.6, 3.4, 1.0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(15, 6.8), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(8.6, 3.4, 1.0);
    scene.add(rightWall);

    // Baseboards
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(18, 0.18, 0.08), trimMat);
    backTrim.position.set(0, 0.09, -6.16);
    scene.add(backTrim);

    // Sawtooth daylight skylight roof bays
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4 });
    const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide });
    const roofSolidMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ef, roughness: 0.85, side: THREE.DoubleSide });
    for (let i = -1; i <= 1; i++) {
      const zMid = i * 4.4 - 0.6;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.22, 0.22), beamMat);
      beam.position.set(0, 6.45, zMid - 2.0);
      scene.add(beam);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(17.0, 1.55), skyGlowMat);
      glass.position.set(0, 7.1, zMid - 1.6);
      glass.rotation.x = 0.26;
      scene.add(glass);
      const slope = new THREE.Mesh(new THREE.PlaneGeometry(17.0, 4.15), roofSolidMat);
      slope.position.set(0, 7.1, zMid + 0.55);
      slope.rotation.x = Math.PI / 2 + 0.34;
      scene.add(slope);
    }

    // Center formula chalkboard on rear wall
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 4.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.62 })
    );
    boardFrame.position.set(0, 3.22, -6.12);
    scene.add(boardFrame);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(7.55, 3.84),
      new THREE.MeshBasicMaterial({ map: makeChalkboardTexture(THREE) })
    );
    board.position.set(0, 3.22, -6.05);
    scene.add(board);

    mergeStaticSubtree(THREE, scene, {
      dynamicObjects: new Set([board].filter(Boolean)),
      minGroupSize: 2,
      chunkSize: 16
    });

    // 1. Pendulum workbench (-3.9, -2.1)
    const pendBase = buildWorkbenchBase(-3.9, -2.1, 2.7, 1.5, 0x059669, 'pendulum');
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.78 });
    for (const sx of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.72, 12), metalMat);
      post.position.set(sx, 1.84, 0);
      pendBase.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 2.05, 12), metalMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.68, 0);
    pendBase.add(bar);
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.52, 32, 1, -Math.PI * 0.8, Math.PI * 0.6),
      new THREE.MeshBasicMaterial({ color: 0x059669, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    arc.position.set(0, 2.66, -0.04);
    pendBase.add(arc);
    pendPivot = new THREE.Group();
    pendPivot.position.set(0, 2.66, 0);
    pendRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), metalMat);
    pendRod.position.y = -0.5;
    pendBob = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 24, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.82 })
    );
    pendBob.position.y = -1.0;
    pendPivot.add(pendRod, pendBob);
    pendBase.add(pendPivot);
    tagPickable(pendBase, 'pendulum');

    // 2. Optics workbench (3.9, -2.1)
    const optBase = buildWorkbenchBase(3.9, -2.1, 2.8, 2.1, 0x0284c7, 'optics');
    // Normal line dashed indicator
    const normLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.01, 1.9),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 })
    );
    normLine.position.set(0, 1.005, 0);
    optBase.add(normLine);
    const boundLine = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.01, 0.018),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    boundLine.position.set(0, 1.005, 0);
    optBase.add(boundLine);

    opticsBlockMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.1
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 0.88), opticsBlockMat);
    slab.position.set(0, 1.14, -0.45);
    optBase.add(slab);
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 3), opticsBlockMat);
    prism.position.set(0, 1.17, -0.04);
    optBase.add(prism);

    laserHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.6 })
    );
    optBase.add(laserHead);
    rayIn = makeRayCylinder(THREE, 0xf43f5e, 0.02);
    rayRefl = makeRayCylinder(THREE, 0xfbbf24, 0.015);
    rayRefr = makeRayCylinder(THREE, 0x38bdf8, 0.019);
    rayDisp = [0xef4444, 0x22c55e, 0x8b5cf6].map((c) => makeRayCylinder(THREE, c, 0.01));
    optBase.add(rayIn, rayRefl, rayRefr, ...rayDisp);
    syncOpticsVisuals();
    tagPickable(optBase, 'optics');

    // 3. Inclined plane ramp workbench (-3.75, 1.9)
    const rampBase = buildWorkbenchBase(-3.75, 1.9, 2.9, 1.5, 0xd97706, 'ramp');
    const pivotPed = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 12), metalMat);
    pivotPed.rotation.x = Math.PI / 2;
    pivotPed.position.set(-1.12, 1.03, 0);
    rampBase.add(pivotPed);
    rampHinge = new THREE.Group();
    rampHinge.position.set(-1.12, 1.05, 0);
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(2.25, 0.08, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58 })
    );
    plank.position.set(1.12, 0, 0);
    rampHinge.add(plank);
    rampBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.36, metalness: 0.28 })
    );
    rampArrowPar = makeForceArrow(THREE, 0x2563eb);
    rampArrowPar.rotation.z = Math.PI / 2;
    rampArrowFric = makeForceArrow(THREE, 0xf97316);
    rampArrowFric.rotation.z = -Math.PI / 2;
    rampArrowNorm = makeForceArrow(THREE, 0x10b981);
    rampBlock.add(rampArrowPar, rampArrowFric, rampArrowNorm);
    rampHinge.add(rampBlock);
    rampBase.add(rampHinge);
    syncRampVisuals();
    tagPickable(rampBase, 'ramp');

    // 4. Spring-mass Hooke stand workbench (3.8, 1.9)
    const sprBase = buildWorkbenchBase(3.8, 1.9, 2.5, 1.5, 0x7c3aed, 'spring');
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.62), trimMat);
    foot.position.set(0, 1.02, 0);
    sprBase.add(foot);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.78, 12), metalMat);
    rod.position.set(-0.34, 1.92, 0);
    sprBase.add(rod);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05), metalMat);
    arm.position.set(-0.08, 2.74, 0);
    sprBase.add(arm);
    const ruler = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 1.48),
      new THREE.MeshBasicMaterial({ map: makeRulerTexture(THREE) })
    );
    ruler.position.set(-0.19, 1.88, 0.04);
    sprBase.add(ruler);

    const pts = [];
    const turns = 9;
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = t * turns * Math.PI * 2;
      const r = (i < 4 || i > steps - 4) ? 0.01 : 0.085;
      pts.push(new THREE.Vector3(Math.cos(ang) * r, -t, Math.sin(ang) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    springCoil = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 96, 0.014, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.28, metalness: 0.72 })
    );
    springAnchorY = 2.71;
    springCoil.position.set(0.14, springAnchorY, 0);
    sprBase.add(springCoil);

    springWeight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.14, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.28, metalness: 0.7 })
    );
    springWeight.position.set(0.14, 1.9, 0);
    sprBase.add(springWeight);
    tagPickable(sprBase, 'spring');

    // 5. Faraday & Electromagnetic Induction centerpiece workbench (0, -0.35)
    const farBase = buildWorkbenchBase(0, -0.35, 2.35, 1.35, 0x0ea5e9, 'faraday');
    // Twin brass guide rails for bar magnet
    const railMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.3, metalness: 0.8 });
    for (const rz of [-0.08, 0.08]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.42, 10), railMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(-0.08, 1.18, rz);
      farBase.add(rail);
    }
    for (const rx of [-0.78, 0.62]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.28), trimMat);
      cap.position.set(rx, 1.11, 0);
      farBase.add(cap);
    }
    // Acrylic hollow core tube + multi-turn helical copper solenoid coil
    const coreTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.54, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34, roughness: 0.18, side: THREE.DoubleSide })
    );
    coreTube.rotation.z = Math.PI / 2;
    coreTube.position.set(-0.08, 1.24, 0);
    farBase.add(coreTube);

    const coilPts = [];
    const coilTurns = 18;
    const coilSteps = 180;
    for (let i = 0; i <= coilSteps; i++) {
      const u = i / coilSteps;
      const ang = u * coilTurns * Math.PI * 2;
      coilPts.push(new THREE.Vector3(-0.33 + u * 0.50, 1.24 + Math.cos(ang) * 0.185, Math.sin(ang) * 0.185));
    }
    const coilMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 200, 0.014, 7, false),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.26, metalness: 0.88 })
    );
    farBase.add(coilMesh);

    // Induced current glow rings around coil
    faradayRingMats = [];
    for (const rx of [-0.24, -0.08, 0.08]) {
      const rMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.18 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.011, 8, 28), rMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(rx, 1.24, 0);
      farBase.add(ring);
      faradayRingMats.push(rMat);
    }

    // Sliding N/S Bar Magnet + 3D magnetic flux loop rings
    faradayMagnet = new THREE.Group();
    faradayMagnet.position.set(-0.08, 1.24, 0);
    const poleN = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.10, 0.10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.35 })
    );
    poleN.position.x = -0.11;
    const poleS = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.10, 0.10),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.35 })
    );
    poleS.position.x = 0.11;
    faradayMagnet.add(poleN, poleS);
    const fluxMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38 });
    for (let k = 0; k < 2; k++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.008, 6, 28), fluxMat);
      loop.scale.set(1.35, 0.72, 1);
      loop.rotation.x = k === 0 ? 0.45 : -0.45;
      faradayMagnet.add(loop);
    }
    farBase.add(faradayMagnet);

    // Glowing incandescent bulb on ceramic socket (right side)
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 18), trimMat);
    socket.position.set(0.84, 1.05, 0.16);
    farBase.add(socket);
    faradayBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.88,
      roughness: 0.15
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), faradayBulbMat);
    bulb.position.set(0.84, 1.21, 0.16);
    farBase.add(bulb);
    faradayHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const bulbHalo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), faradayHaloMat);
    bulbHalo.position.set(0.84, 1.21, 0.16);
    farBase.add(bulbHalo);

    // 3D Analog Galvanometer with swinging Lenz-Law needle (back-left)
    const galvBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.16), trimMat);
    galvBox.position.set(-0.78, 1.18, -0.36);
    galvBox.rotation.y = 0.28;
    farBase.add(galvBox);
    const galvFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.40, 0.29),
      new THREE.MeshBasicMaterial({ map: makeGalvanometerTexture(THREE) })
    );
    galvFace.position.set(0, 0, 0.082);
    galvBox.add(galvFace);
    faradayNeedle = new THREE.Group();
    faradayNeedle.position.set(0, -0.09, 0.09);
    const needleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.16, 0.008),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    needleMesh.position.y = 0.08;
    faradayNeedle.add(needleMesh);
    galvBox.add(faradayNeedle);

    // Copper connecting leads from solenoid to bulb & galvanometer
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35, metalness: 0.8 });
    const leadRight = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.016, 0.016), wireMat);
    leadRight.position.set(0.46, 1.005, 0.16);
    const leadLeft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.016, 0.016), wireMat);
    leadLeft.position.set(-0.42, 1.005, -0.26);
    farBase.add(leadRight, leadLeft);
    tagPickable(farBase, 'faraday');

    benchAnchors.clear();
    for (const s of LAB_STATIONS) {
      benchAnchors.set(s.id, new THREE.Vector3(...s.pinPos));
    }

    // Mount curated license-free (CC0 1.0) PBR scientific instruments onto workbench corners
    if (typeof window !== 'undefined' && window.location?.protocol !== 'file:') {
      const owningScene = scene;
      const mountLabProp = (file, parent, pos, targetSize, rotY, stationId) => {
        const url = new URL(`assets/models/cc0/${file}`, document.baseURI).href;
        void loadCityGLB(THREE, url, { cache: false }).then((raw) => {
          if (scene !== owningScene || !parent?.parent) return;
          const fitted = normalizeGLBToBox(THREE, raw, { targetSize, fitBy: 'max', anchor: 'bottom', rotY });
          fitted.position.set(pos[0], pos[1], pos[2]);
          parent.add(fitted);
          if (stationId) tagPickable(fitted, stationId);
        }).catch(() => {});
      };
      mountLabProp('desk_lamp.glb', pendBase, [-1.14, 0.99, -0.48], 0.62, 0.55, 'pendulum');
      mountLabProp('pocket_watch.glb', pendBase, [1.08, 0.99, 0.46], 0.22, -0.35, 'pendulum');
      mountLabProp('industrial_microscope.glb', optBase, [1.14, 0.99, -0.72], 0.56, -0.45, 'optics');
      mountLabProp('magnifying_glass.glb', optBase, [-1.08, 0.99, 0.72], 0.30, 0.5, 'optics');
      mountLabProp('bunsen_burner.glb', rampBase, [1.18, 0.99, -0.46], 0.42, -0.3, 'ramp');
      mountLabProp('desk_lamp.glb', rampBase, [-1.18, 0.99, -0.46], 0.58, 0.45, 'ramp');
      mountLabProp('chemistry_set.glb', sprBase, [0.84, 0.99, -0.36], 0.54, -0.25, 'spring');
      mountLabProp('vintage_microscope.glb', sprBase, [-0.94, 0.99, -0.36], 0.52, 0.4, 'spring');
    }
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
    try {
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
      renderer.toneMappingExposure = 0.86;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }

      camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 80);
      camera.position.set(...OVERVIEW_CAM.pos);
      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, canvasEl);
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.minDistance = 2.6;
        controls.maxDistance = 14.5;
        controls.maxPolarAngle = Math.PI * 0.47;
        controls.minPolarAngle = 0.18;
        controls.target.set(...OVERVIEW_CAM.target);
        controls.update();
      }
      raycaster = new THREE.Raycaster();
      clock = new THREE.Clock();
      buildScene();

      // Sunlit workshop dust motes drifting under the sawtooth skylights
      const dustCount = 96;
      const dPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dPos[i * 3] = (Math.random() - 0.5) * 14;
        dPos[i * 3 + 1] = 1.2 + Math.random() * 4.5;
        dPos[i * 3 + 2] = (Math.random() - 0.5) * 11;
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
      const dMat = new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.065, transparent: true, opacity: 0.45, depthWrite: false });
      labDustPoints = new THREE.Points(dGeo, dMat);
      scene.add(labDustPoints);

      // Shared Game-Craft Enhancer: 6 Collectible 3D Lab Holocards, Diegetic Ring, Foley SFX, Trauma Shake
      labGameEnhancer?.dispose?.();
      labGameEnhancer = createInteriorGameEnhancer(THREE, {
        hallId: 'sandbox',
        hallLabel: 'Deneyap Atölyesi',
        scene,
        overlayEl,
        ringRadius: 1.65,
        ringY: 0.035,
        proximityRadius: 2.9,
        cardScale: 0.22,
        enableCollectibles: false,
        enableHud: false,
        enableFocusRing: false,
        enableSound: false,
        prefersReducedMotion
      });

      canvasEl.addEventListener('pointerdown', onPointerDown);
      canvasEl.addEventListener('pointermove', onPointerMove);
      canvasEl.addEventListener('pointerup', onPointerUp);
      canvasEl.addEventListener('pointerleave', onPointerLeave);
      canvasEl.addEventListener('webglcontextlost', onContextLost);
      canvasEl.addEventListener('webglcontextrestored', onContextRestored);
      window.addEventListener('resize', handleResize);
      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(handleResize);
        resizeObs.observe(overlayEl);
      }
      webglReady = true;
    } catch (err) {
      console.warn('Deneyap 3B WebGL başlatılamadı:', err);
      webglReady = false;
      if (overlayEl && !overlayEl.querySelector('.lab3d-webgl-fallback')) {
        const msg = document.createElement('div');
        msg.className = 'lab3d-webgl-fallback';
        msg.setAttribute('role', 'alert');
        msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#0f172a;color:#e2e8f0;font:600 15px/1.5 system-ui,sans-serif;z-index:40;';
        msg.textContent = '3B atölye görünümü bu cihazda başlatılamadı (WebGL desteği kullanılamıyor). Sayfayı yenileyebilir veya 2B deneyleri açabilirsiniz.';
        overlayEl.appendChild(msg);
      }
    }
  }

  function handleResize() {
    if (!renderer || !camera || !overlayEl) return;
    vpW = Math.max(1, overlayEl.clientWidth || window.innerWidth || 1280);
    vpH = Math.max(1, overlayEl.clientHeight || window.innerHeight || 720);
    camera.aspect = vpW / vpH;
    camera.updateProjectionMatrix();
    renderer.setSize(vpW, vpH, false);
  }

  function pickStation(ev) {
    if (!raycaster || !camera || !canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera({ x, y }, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    return hits[0]?.object?.userData?.labStationId || null;
  }

  function onPointerDown(ev) {
    ptrDownX = ev.clientX;
    ptrDownY = ev.clientY;
    ptrMoved = false;
    camTween = null;
  }

  function onPointerMove(ev) {
    if (Math.hypot(ev.clientX - ptrDownX, ev.clientY - ptrDownY) > 6) ptrMoved = true;
    if (ev.buttons > 0) return;
    const now = performance.now();
    if (now - lastHoverAt < 60) return;
    lastHoverAt = now;
    const hit = pickStation(ev);
    if (hit !== hoveredStationId) {
      hoveredStationId = hit;
      if (hit) labGameEnhancer?.foley?.hoverTick?.();
      if (canvasEl) canvasEl.style.cursor = hit ? 'pointer' : 'grab';
      syncTabs();
    }
  }

  function onPointerUp(ev) {
    if (ptrMoved) return;
    if (labGameEnhancer && raycaster && camera && canvasEl) {
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width && rect.height) {
        raycaster.setFromCamera({
          x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
        }, camera);
        if (labGameEnhancer.pickCard(raycaster)) return;
      }
    }
    const hit = pickStation(ev);
    if (hit) focusStation(hit);
  }

  function onPointerLeave() {
    hoveredStationId = null;
    if (canvasEl) canvasEl.style.cursor = 'grab';
    syncTabs();
  }

  function onKeyUp(ev) {
    pressedKeys.delete(ev.code);
  }

  function onWindowBlur() {
    pressedKeys.clear();
  }

  function onKeyDown(ev) {
    if (!openState) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    pressedKeys.add(ev.code);
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      if (activeStationId) focusOverview();
      else close(true);
      return;
    }
    const lower = String(ev.key || '').toLowerCase();
    if (lower === 'r' || ev.key === '0') focusOverview();
    else if (ev.key === ' ') {
      ev.preventDefault();
      toggleSimPaused();
    } else {
      const m = LAB_STATIONS.find((s) => s.key === ev.key);
      if (m) focusStation(m.id);
    }
  }

  function updatePins() {
    if (!camera || !vpW || !vpH) return;
    const v = projVec || (projVec = new THREE.Vector3());
    for (const [id, anchor] of benchAnchors) {
      const pin = stationPins.get(id);
      if (!pin) continue;
      v.copy(anchor).project(camera);
      const vis = v.z > -1 && v.z < 1;
      pin.hidden = !vis;
      if (!vis) continue;
      const sx = (v.x * 0.5 + 0.5) * vpW;
      const sy = (-v.y * 0.5 + 0.5) * vpH;
      pin.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    const rawDt = Math.min(0.05, clock?.getDelta?.() || 0.016);
    const dt = simPaused ? 0 : rawDt * simSpeed;
    simTime += dt;

    if (camTween && camera && controls) {
      camTween.t = Math.min(1, camTween.t + rawDt / camTween.dur);
      const u = camTween.t;
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, ease);
      camera.position.y += Math.sin(ease * Math.PI) * 0.32;
      controls.target.lerpVectors(camTween.fromTgt, camTween.toTgt, ease);
      if (camTween.t >= 1) camTween = null;
    }
    // WASD / Arrow / Gamepad workshop stroll
    const gp = readInteriorGamepad();
    const fwdIn = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0)
      - (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0)
      - (gp?.moveY || 0);
    const sideIn = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0)
      - (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0)
      + (gp?.moveX || 0);
    if ((Math.abs(fwdIn) > 0.01 || Math.abs(sideIn) > 0.01) && camera && controls) {
      camTween = null;
      if (!walkFwdVec) walkFwdVec = new THREE.Vector3();
      if (!walkRightVec) walkRightVec = new THREE.Vector3();
      camera.getWorldDirection(walkFwdVec);
      walkFwdVec.y = 0;
      if (walkFwdVec.lengthSq() > 1e-5) walkFwdVec.normalize();
      else walkFwdVec.set(0, 0, -1);
      walkRightVec.crossVectors(walkFwdVec, camera.up).normalize();
      const sprint = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') || gp?.sprint;
      const speed = sprint ? 7.4 : 4.6;
      const mag = Math.max(1, Math.hypot(fwdIn, sideIn));
      const dx = ((walkFwdVec.x * fwdIn + walkRightVec.x * sideIn) / mag) * speed * rawDt;
      const dz = ((walkFwdVec.z * fwdIn + walkRightVec.z * sideIn) / mag) * speed * rawDt;
      let nx = Math.max(-7.6, Math.min(7.6, camera.position.x + dx));
      let nz = Math.max(-5.3, Math.min(6.8, camera.position.z + dz));
      const benchPads = [
        [-3.9, -2.1, 1.35 + 0.45, 0.75 + 0.45],
        [3.9, -2.1, 1.40 + 0.45, 1.05 + 0.45],
        [-3.75, 1.9, 1.45 + 0.45, 0.75 + 0.45],
        [3.8, 1.9, 1.25 + 0.45, 0.75 + 0.45],
        [0, -0.35, 1.175 + 0.45, 0.675 + 0.45]
      ];
      for (const [bx, bz, hx, hz] of benchPads) {
        const ox = nx - bx;
        const oz = nz - bz;
        if (Math.abs(ox) < hx && Math.abs(oz) < hz) {
          const px = hx - Math.abs(ox);
          const pz = hz - Math.abs(oz);
          if (px < pz) nx = bx + (ox >= 0 ? hx : -hx);
          else nz = bz + (oz >= 0 ? hz : -hz);
        }
      }
      nx = Math.max(-7.6, Math.min(7.6, nx));
      nz = Math.max(-5.3, Math.min(6.8, nz));
      const adx = nx - camera.position.x;
      const adz = nz - camera.position.z;
      camera.position.x = nx;
      camera.position.z = nz;
      controls.target.x += adx;
      controls.target.z += adz;
      labStepAccum += Math.hypot(adx, adz);
      if (labStepAccum >= 1.7) {
        labStepAccum = 0;
        labGameEnhancer?.foley?.footstep?.(sprint);
      }
    }
    controls?.update?.();
    if (labDustPoints && !prefersReducedMotion()) {
      labDustPoints.rotation.y = (clock?.elapsedTime || 0) * 0.035;
    }
    labGameEnhancer?.update?.(rawDt, clock?.elapsedTime || simTime, { camera, checkCamProximity: true });

    for (const [id, mat] of benchBeacons) {
      mat.opacity = id === activeStationId ? 1 : (id === hoveredStationId ? 0.9 : 0.42);
    }

    // 1. Pendulum live swing
    if (pendPivot && pendRod && pendBob) {
      const gb = LAB_GRAVITY_BODIES.find((b) => b.id === state.pendBody) || LAB_GRAVITY_BODIES[2];
      const pm = computePendulumMetrics(state.pendLen, state.pendAngle, gb.g);
      const visLen = 0.52 + ((state.pendLen - 0.3) / 2.7) * 0.92;
      pendRod.scale.set(1, visLen, 1);
      pendRod.position.y = -visLen * 0.5;
      pendBob.position.y = -visLen;
      const maxRad = (state.pendAngle * Math.PI) / 180;
      const phase = simTime * pm.omega;
      pendPivot.rotation.z = maxRad * Math.cos(phase);
      if (activeStationId === 'pendulum') {
        const ekFill = panelEl?.querySelector('#labPendEkFill');
        if (ekFill) ekFill.style.width = `${Math.round(Math.sin(phase) ** 2 * 100)}%`;
      }
    }

    // 2. Ramp sliding block
    if (state.rampActive && dt > 0) {
      const dyn = computeRampDynamics(state.rampAngle, state.rampMass, state.rampMu);
      if (!dyn.moves) {
        state.rampActive = false;
      } else {
        state.rampVel += dyn.accelMS2 * dt * 0.24;
        state.rampPos += state.rampVel * dt;
        if (state.rampPos >= 1) {
          state.rampPos = 1;
          state.rampVel = 0;
          state.rampActive = false;
          labGameEnhancer?.addTrauma?.(0.20);
          labGameEnhancer?.foley?.selectChime?.();
        }
        syncRampVisuals();
      }
    }

    // 3. Spring-mass vertical oscillation
    if (springCoil && springWeight) {
      const sm = computeSpringMetrics(state.springK, state.springMass);
      state.springPhase += dt * sm.omega;
      if (state.springDamp && dt > 0) {
        state.springAmp *= Math.exp(-0.55 * dt);
      }
      const eqLen = Math.min(1.08, 0.48 + sm.stretchM * 0.45);
      const curLen = Math.max(0.28, Math.min(1.42, eqLen + state.springAmp * Math.cos(state.springPhase)));
      springCoil.scale.set(1, curLen, 1);
      springWeight.position.y = springAnchorY - curLen - 0.11;
      const wScale = 0.78 + Math.min(0.42, state.springMass * 0.08);
      springWeight.scale.set(wScale, 0.85 + state.springMass * 0.05, wScale);
    }

    // 4. Faraday & Electromagnetic Induction live magnet, bulb glow, galvanometer & oscilloscope
    if (faradayMagnet) {
      const omega = 2 * Math.PI * state.faradayFreq;
      let instNorm = 0;
      let magOffsetX = 0;
      if (state.faradayAuto) {
        state.faradayPhase += dt * omega;
        magOffsetX = Math.cos(state.faradayPhase) * 0.42;
        instNorm = Math.sin(state.faradayPhase);
      } else {
        if (dt > 0) {
          state.faradayPulsePos += state.faradayPulseVel * dt;
          state.faradayPulseVel *= Math.exp(-3.4 * dt);
          if (state.faradayPulsePos > 0.58) { state.faradayPulsePos = 0.58; state.faradayPulseVel = 0; }
          if (state.faradayPulsePos < -0.58) { state.faradayPulsePos = -0.58; state.faradayPulseVel = 0; }
        }
        magOffsetX = state.faradayPulsePos;
        const nearCoil = Math.exp(-((magOffsetX * 3.8) ** 2));
        instNorm = Math.max(-1.4, Math.min(1.4, (-state.faradayPulseVel / 3.2) * nearCoil));
      }
      faradayMagnet.position.x = -0.08 + magOffsetX;

      const fm = computeFaradayEmf(state.faradayTurns, state.faradayFreq, state.faradayField, state.faradayPhase);
      const fmRef = state.faradayAuto
        ? fm
        : computeFaradayEmf(state.faradayTurns, 1.5, state.faradayField, 0);
      const peakRefV = Math.max(2.5, fmRef.emfPeakV);
      const instEmfV = state.faradayAuto ? fm.emfInstV : fmRef.emfPeakV * instNorm;
      const instCurrA = instEmfV / fm.loadOhm;
      const instPowW = Math.abs(instEmfV * instCurrA);
      const glow = Math.min(1, Math.abs(instEmfV) / 4.2);

      if (faradayBulbMat) faradayBulbMat.emissiveIntensity = 0.15 + glow * 3.2;
      if (faradayHaloMat) faradayHaloMat.opacity = 0.04 + glow * 0.48;
      for (let i = 0; i < faradayRingMats.length; i++) {
        faradayRingMats[i].opacity = 0.1 + glow * 0.78;
        faradayRingMats[i].color.setHex(instEmfV >= 0 ? 0x10b981 : 0xf43f5e);
      }
      if (faradayNeedle) {
        const targetAngle = Math.max(-0.98, Math.min(0.98, -(instEmfV / peakRefV) * 0.92));
        faradayNeedle.rotation.z += (targetAngle - faradayNeedle.rotation.z) * Math.min(1, rawDt * 14);
      }

      if (dt > 0) {
        faradayScopeAccum += dt;
        while (faradayScopeAccum >= 0.02) {
          faradayScopeAccum -= 0.02;
          faradayScopeHistory.shift();
          faradayScopeHistory.push(Math.max(-1.2, Math.min(1.2, instEmfV / peakRefV)));
        }
      }
      if (activeStationId === 'faraday' && panelEl) {
        const eEl = panelEl.querySelector('#labFarEmf');
        const cEl = panelEl.querySelector('#labFarCurr');
        const pEl = panelEl.querySelector('#labFarPow');
        if (eEl) eEl.textContent = `${fmt(instEmfV, 2)} V`;
        if (cEl) cEl.textContent = `${fmt(instCurrA * 1000, 0)} mA`;
        if (pEl) pEl.textContent = `${fmt(instPowW, 2)} W`;
        const scope = panelEl.querySelector('#labFaradayScope');
        if (scope) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const cssW = Math.max(120, Math.round(scope.clientWidth || scope.width || 280));
          const cssH = Math.max(60, Math.round(scope.clientHeight || scope.height || 84));
          const targetW = Math.round(cssW * dpr);
          const targetH = Math.round(cssH * dpr);
          if (scope.width !== targetW || scope.height !== targetH) {
            scope.width = targetW;
            scope.height = targetH;
          }
          const ctx = scope.getContext('2d');
          if (ctx) {
            const w = scope.width;
            const h = scope.height;
            ctx.fillStyle = '#09111f';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(56,189,248,0.18)';
            ctx.lineWidth = Math.max(1, dpr);
            ctx.beginPath();
            ctx.moveTo(0, h * 0.5);
            ctx.lineTo(w, h * 0.5);
            ctx.stroke();
            ctx.beginPath();
            for (let i = 0; i < faradayScopeHistory.length; i++) {
              const x = (i / (faradayScopeHistory.length - 1)) * w;
              const y = h * 0.5 - faradayScopeHistory[i] * (h * 0.40);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.2 * dpr;
            ctx.stroke();
          }
        }
      }
    }

    if (!contextLost) renderer.render(scene, camera);
    updatePins();
  }

  function open(initialStationId = 'pendulum') {
    ensureMounted();
    if (!overlayEl) return;
    overlayEl.hidden = false;
    openState = true;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onWindowBlur);
    initWebGL();
    handleResize();
    syncControlsUI();
    if (initialStationId && STATION_BY_ID.has(initialStationId)) {
      focusStation(initialStationId);
    } else {
      focusOverview();
    }
    if (webglReady && !animId) {
      clock?.getDelta?.();
      animate();
    }
  }

  function close(triggerCallback = true) {
    if (!openState && overlayEl?.hidden) return;
    openState = false;
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('blur', onWindowBlur);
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
    resizeObs?.disconnect?.();
    resizeObs = null;
    if (canvasEl) {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    }
    labGameEnhancer?.dispose?.();
    labGameEnhancer = null;
    labDustPoints = null;
    faradayMagnet = null;
    faradayBulbMat = null;
    faradayHaloMat = null;
    faradayRingMats = [];
    faradayNeedle = null;
    if (scene) {
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
            m[k]?.dispose?.();
          }
          m.dispose?.();
        }
      });
    }
    controls?.dispose?.();
    renderer?.dispose?.();
    renderer?.forceContextLoss?.();
    pickables.length = 0;
    benchBeacons.clear();
    benchAnchors.clear();
    stationPins.clear();
    scene = null;
    camera = null;
    renderer = null;
    controls = null;
    raycaster = null;
    clock = null;
    webglReady = false;
    overlayEl?.remove?.();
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
    focusStation,
    focusOverview,
    dispose
  };
}
