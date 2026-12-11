/**
 * TYMM Fizik Laboratuvarı v2 — 12. Sınıf Ek Fizik Simülasyonları
 * MEB TYMM 2024:
 *   1. FİZ.12.1.7-bhh          — Basit Harmonik Hareket: Yaylı ve Basit Sarkaç
 *   2. FİZ.12.1.6-kepler       — Kepler Yasaları ve Uydu Yörüngeleri
 *   3. FİZ.12.3.5-doppler      — Doppler Olayı ve Kırmızıya Kayma
 *   4. FİZ.12.4.2-compton      — Compton Saçılması ve de Broglie Madde Dalgaları
 *   5. FİZ.12.4.7-bohr         — Bohr Atom Modeli ve Emisyon Spektrumları
 *   6. FİZ.12.4.8-radyoaktivite — Radyoaktif Bozunma ve Yarı Ömür
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';

const G = CONST.g || 9.81;

/* -------------------------------------------------------------------------
 * Shared Physics & Visual Helpers
 * ------------------------------------------------------------------------- */

const PLANET_GRAVITY = {
  dunya: { label: 'Dünya', g: G },
  ay: { label: 'Ay', g: 1.62 },
  mars: { label: 'Mars', g: 3.71 }
};

/** Exact nonlinear pendulum period using arithmetic-geometric mean (AGM) */
function exactPendulumPeriod(L, gVal, theta0Rad) {
  const tSmall = 2 * Math.PI * Math.sqrt(Math.max(0.05, L) / Math.max(0.1, gVal));
  let a = 1;
  let b = Math.cos(clamp(Math.abs(theta0Rad), 0, Math.PI * 0.49) * 0.5);
  for (let i = 0; i < 6; i++) {
    const an = 0.5 * (a + b);
    const bn = Math.sqrt(a * b);
    a = an;
    b = bn;
  }
  return tSmall / Math.max(1e-6, a);
}

/** Approximate visible light wavelength (380-750 nm) to crisp RGB hex/rgb */
function wavelengthToColor(nm, alpha = 1) {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 380) {
    r = 0.55; g = 0.25; b = 0.95; // UV indicator violet
  } else if (nm < 440) {
    r = -(nm - 440) / 60; g = 0; b = 1;
  } else if (nm < 490) {
    r = 0; g = (nm - 440) / 50; b = 1;
  } else if (nm < 510) {
    r = 0; g = 1; b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70; g = 1; b = 0;
  } else if (nm < 645) {
    r = 1; g = -(nm - 645) / 65; b = 0;
  } else if (nm <= 750) {
    r = 1; g = 0.08; b = 0.05;
  } else {
    r = 0.72; g = 0.14; b = 0.12; // IR indicator deep red
  }
  let factor = 1;
  if (nm >= 380 && nm < 420) factor = 0.45 + 0.55 * ((nm - 380) / 40);
  else if (nm > 700 && nm <= 750) factor = 0.45 + 0.55 * ((750 - nm) / 50);
  const R = Math.round(clamp(r * factor, 0, 1) * 255);
  const Gc = Math.round(clamp(g * factor, 0, 1) * 255);
  const B = Math.round(clamp(b * factor, 0, 1) * 255);
  return alpha >= 1 ? `rgb(${R},${Gc},${B})` : `rgba(${R},${Gc},${B},${alpha})`;
}

/** Draw a sinusoidal wavepacket along a segment (sx1, sy1) -> (sx2, sy2) in screen px */
function drawWavepacket(ctx, sx1, sy1, sx2, sy2, waves, amp, color, lineWidth = 2.4) {
  const dx = sx2 - sx1;
  const dy = sy2 - sy1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const steps = Math.max(24, Math.round(len * 0.6));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const env = Math.sin(Math.PI * u);
    const osc = Math.sin(u * waves * Math.PI * 2) * amp * env;
    const px = sx1 + dx * u + nx * osc;
    const py = sy1 + dy * u + ny * osc;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Small directional arrowhead at leading tip
  const head = 7;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sx2, sy2);
  ctx.lineTo(sx2 - ux * head + nx * (head * 0.48), sy2 - uy * head + ny * (head * 0.48));
  ctx.lineTo(sx2 - ux * head - nx * (head * 0.48), sy2 - uy * head - ny * (head * 0.48));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draw a crisp rounded rectangle path */
function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** Deterministic PRNG (Mulberry32) for clean reproducible stochastic nuclear decay */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOHR_LEVELS = [1, 2, 3, 4, 5, 6].map((n) => ({
  n,
  E: -13.6057 / (n * n)
}));

const BALMER_LINES = [
  { name: 'H-δ', nFrom: 6, nm: 410.2 },
  { name: 'H-γ', nFrom: 5, nm: 434.0 },
  { name: 'H-β', nFrom: 4, nm: 486.1 },
  { name: 'H-α', nFrom: 3, nm: 656.3 }
];

const ISOTOPE_DATA = {
  c14: { name: 'Karbon-14', daughter: 'Azot-14', realHalf: '5730 yıl', defaultDecay: 'beta', seed: 1401 },
  i131: { name: 'İyot-131', daughter: 'Ksenon-131', realHalf: '8.02 gün', defaultDecay: 'beta', seed: 1317 },
  co60: { name: 'Kobalt-60', daughter: 'Nikel-60 (β⁻ + γ)', realHalf: '5.27 yıl', defaultDecay: 'gama', seed: 6042 },
  ozel: { name: 'Radyum-226', daughter: 'Radon-222', realHalf: '1600 yıl', defaultDecay: 'alfa', seed: 2269 }
};

export const GRADE12_EXTRA_SIMS = [
  /* =========================================================================
   * 1. FİZ.12.1.7-bhh — Basit Harmonik Hareket: Yaylı ve Basit Sarkaç
   * ========================================================================= */
  {
    code: 'FİZ.12.1.7-bhh',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Basit Harmonik Hareket: Yaylı ve Basit Sarkaç',
    relatedCodes: ['FİZ.12.1.7', 'FİZ.12.1.8'],
    skill: 'Bilimsel Modelleme ve Deneysel Analiz',
    outcome: 'Yaylı sarkaç ve basit sarkaç sistemlerinde geri çağırıcı kuvvet, hız, ivme ve periyodu etkileyen değişkenleri karşılaştırarak basit harmonik hareketin düzgün çembersel hareketin izdüşümüyle ilişkisini analiz eder.',
    context: 'Yay sarkacı ve basit sarkacın farklı kütle, esneklik, uzunluk ve yer çekimi ortamlarında salınım davranışı.',
    steps: [
      'Yay sarkacı düzeninde kütleyi ve yay sabitini değiştirerek periyodun nasıl etkilendiğini ve referans çemberindeki izdüşümü gözlemle.',
      'Ortamı Dünya, Ay ve Mars arasında değiştirerek yay sarkacı ile basit sarkacın yer çekimine tepkisini karşılaştır.',
      'Basit sarkaç modunda başlangıç açısını büyük değerlere çıkararak küçük açı yaklaşımı ile gerçek salınım periyodu arasındaki farkı incele.'
    ],
    misconception: 'Yay sarkacının periyodunun yer çekimi ivmesine bağlı olduğu ve basit sarkacın periyodunun asılan kütleye bağlı olduğu sıkça karıştırılır. Gerçekte yay sarkacının periyodu yer çekiminden bağımsızdır; basit sarkacın periyodu ise kütleden bağımsız olup ip uzunluğu ve yer çekimi ivmesine bağlıdır.',
    boundary: 'Yay kütlesiz ve ideal kabul edilir; sürtünme ve hava direnci ihmal edilmiştir. Basit sarkaçta büyük açılar için doğrusal olmayan tam hareket denklemi çözülür.',
    legend: [
      { color: PALETTE.emerald, label: 'Anlık Hız Vektörü' },
      { color: PALETTE.red, label: 'Geri Çağırıcı Kuvvet' },
      { color: PALETTE.cyan, label: 'Referans Çember İzdüşümü' }
    ],
    controls: [
      {
        id: 'duzenek',
        label: 'Sarkaç Türü',
        type: 'select',
        default: 'yay',
        options: [
          { value: 'yay', label: 'Yay Sarkacı' },
          { value: 'basit', label: 'Basit Sarkaç' }
        ]
      },
      {
        id: 'referans',
        label: 'Referans Çemberi',
        type: 'select',
        default: 'acik',
        options: [
          { value: 'acik', label: 'Açık' },
          { value: 'kapali', label: 'Kapalı' }
        ]
      },
      {
        id: 'gezegen',
        label: 'Yer çekimi Ortamı',
        type: 'select',
        default: 'dunya',
        options: [
          { value: 'dunya', label: 'Dünya' },
          { value: 'ay', label: 'Ay' },
          { value: 'mars', label: 'Mars' }
        ]
      },
      { id: 'm', label: 'Cisim Kütlesi', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 'kg' },
      {
        id: 'k',
        label: 'Yay Sabiti',
        min: 10,
        max: 120,
        step: 5,
        default: 40,
        unit: 'N/m',
        visibleWhen: (st) => st.duzenek === 'yay'
      },
      {
        id: 'A',
        label: 'Salınım Genliği',
        min: 0.3,
        max: 1.4,
        step: 0.1,
        default: 1.0,
        unit: 'm',
        visibleWhen: (st) => st.duzenek === 'yay'
      },
      {
        id: 'L',
        label: 'İp Uzunluğu',
        min: 0.6,
        max: 3.0,
        step: 0.2,
        default: 1.8,
        unit: 'm',
        visibleWhen: (st) => st.duzenek === 'basit'
      },
      {
        id: 'theta0',
        label: 'Başlangıç Açısı',
        min: 10,
        max: 75,
        step: 5,
        default: 35,
        unit: '°',
        visibleWhen: (st) => st.duzenek === 'basit'
      }
    ],
    presets: [
      { label: 'Yay Sarkacı (Dünya)', values: { duzenek: 'yay', referans: 'acik', gezegen: 'dunya', m: 2.0, k: 40, A: 1.0 } },
      { label: 'Yay Sarkacı (Ay)', values: { duzenek: 'yay', referans: 'acik', gezegen: 'ay', m: 2.0, k: 40, A: 1.0 } },
      { label: 'Basit Sarkaç (Dünya)', values: { duzenek: 'basit', referans: 'acik', gezegen: 'dunya', m: 2.0, L: 1.8, theta0: 30 } },
      { label: 'Basit Sarkaç (Ay · Yavaş)', values: { duzenek: 'basit', referans: 'kapali', gezegen: 'ay', m: 2.0, L: 1.8, theta0: 30 } },
      { label: 'Büyük Açı Salınımı (70°)', values: { duzenek: 'basit', referans: 'kapali', gezegen: 'dunya', m: 2.0, L: 1.8, theta0: 70 } }
    ],
    probe: {
      question: 'Özdeş bir yay sarkacı ile bir basit sarkaç Dünya’dan Ay’a götürüldüğünde salınım periyotları nasıl değişir?',
      options: [
        'İkisinin de periyodu artar.',
        'Yay sarkacının periyodu değişmez, basit sarkacın periyodu artar.',
        'Yay sarkacının periyodu azalır, basit sarkacın periyodu değişmez.',
        'İkisinin de periyodu değişmez.'
      ],
      correct: 1,
      explanation: 'Yay sarkacının periyodu yalnızca cismin kütlesine ve yayın esneklik sabitine bağlı olduğundan yer çekimi değişiminden etkilenmez. Basit sarkaçta geri çağırıcı kuvvet ağırlıktan kaynaklandığı için Ay’daki daha küçük yer çekimi ivmesi salınımı yavaşlatır ve periyodu büyütür.'
    },
    init(st) {
      st.t = 0;
      st.phase = 0.55;
      st.x = st.A * Math.cos(st.phase);
      st.v = -st.A * Math.sqrt(st.k / st.m) * Math.sin(st.phase);
      st.theta = (st.theta0 * Math.PI) / 180;
      st.omega = 0;
      st.history = [];
    },
    onControlChange(st, key) {
      if (key === 'theta0' || key === 'duzenek' || key === 'L' || (key === 'gezegen' && st.duzenek === 'basit')) {
        st.theta = (st.theta0 * Math.PI) / 180;
        st.omega = 0;
        st.t = 0;
        st.history = [];
      }
      if (key === 'A' || key === 'k' || key === 'm') {
        const w = Math.sqrt(st.k / Math.max(0.1, st.m));
        st.x = st.A * Math.cos(st.phase);
        st.v = -st.A * w * Math.sin(st.phase);
      }
    },
    update(st, dt) {
      const gVal = (PLANET_GRAVITY[st.gezegen] || PLANET_GRAVITY.dunya).g;
      st.t += dt;
      if (st.duzenek === 'yay') {
        const w = Math.sqrt(st.k / Math.max(0.1, st.m));
        st.phase += w * dt;
        st.x = st.A * Math.cos(st.phase);
        st.v = -st.A * w * Math.sin(st.phase);
        st.history.push({ t: st.t, y: st.x });
      } else {
        // Exact nonlinear pendulum ODE with 8 RK4 substeps
        const sub = 8;
        const h = dt / sub;
        const gOverL = gVal / Math.max(0.2, st.L);
        let th = st.theta;
        let om = st.omega;
        for (let i = 0; i < sub; i++) {
          const k1t = om;
          const k1o = -gOverL * Math.sin(th);
          const k2t = om + 0.5 * h * k1o;
          const k2o = -gOverL * Math.sin(th + 0.5 * h * k1t);
          const k3t = om + 0.5 * h * k2o;
          const k3o = -gOverL * Math.sin(th + 0.5 * h * k2t);
          const k4t = om + h * k3o;
          const k4o = -gOverL * Math.sin(th + h * k3t);
          th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
          om += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
        }
        st.theta = th;
        st.omega = om;
        st.phase = st.t * ((2 * Math.PI) / exactPendulumPeriod(st.L, gVal, (st.theta0 * Math.PI) / 180));
        st.history.push({ t: st.t, y: (st.theta * 180) / Math.PI });
      }
      if (st.history.length > 140) st.history.shift();
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const gInfo = PLANET_GRAVITY[st.gezegen] || PLANET_GRAVITY.dunya;
      const ink = lab.isDark ? '#e2e8f0' : '#1e293b';
      const muted = lab.isDark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.38)';

      if (st.duzenek === 'yay') {
        lab.setView(0, -0.35, 6.2, 'm', 4.6);
        const railY = 0.72;
        const wallX = -2.45;
        const blockW = 0.54;
        const blockH = 0.52;
        const massX = st.x;

        // Horizontal frictionless laboratory bench & optical track flush with block bottom
        const trackY = railY - blockH * 0.5;
        lab.drawLabBench(trackY, -2.75, 2.75, { thickness: 0.24, ticks: true });

        ctx.save();
        // Anchor wall on left with machined steel face
        const pWallTop = lab.toScreen(wallX, railY + 0.62);
        const pWallBot = lab.toScreen(wallX, trackY);
        ctx.fillStyle = lab.isDark ? '#334155' : '#94a3b8';
        ctx.fillRect(pWallTop.x - 14, pWallTop.y, 14, pWallBot.y - pWallTop.y);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pWallTop.x, pWallTop.y);
        ctx.lineTo(pWallBot.x, pWallBot.y);
        ctx.stroke();

        // Equilibrium dashed line
        const pEqTop = lab.toScreen(0, railY + 0.68);
        const pEqBot = lab.toScreen(0, st.referans === 'acik' ? -2.25 : railY - 0.7);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = muted;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pEqTop.x, pEqTop.y);
        ctx.lineTo(pEqBot.x, pEqBot.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Amplitude markers (-A, +A)
        [-st.A, st.A].forEach((ax) => {
          const pA = lab.toScreen(ax, trackY);
          ctx.strokeStyle = PALETTE.amber;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y - 6);
          ctx.lineTo(pA.x, pA.y + 12);
          ctx.stroke();
        });

        // Photorealistic 3D helical spring from wall to mass block left edge
        lab.drawSpring(wallX, railY, massX - blockW * 0.5, railY, 12, 0.30);

        // Photorealistic machined metallic mass block
        lab.drawBlock(massX, railY, blockW, blockH, {
          color: '#2563eb',
          label: `${fmt(st.m, 1)} kg`
        });

        // Reference circle projection directly beneath
        if (st.referans === 'acik') {
          const pMass = lab.toScreen(massX, railY);
          const bh = blockH * lab.scale;
          const cy = -1.12;
          const pC = lab.toScreen(0, cy);
          const rPx = st.A * lab.scale;
          ctx.strokeStyle = lab.isDark ? 'rgba(6,182,212,0.55)' : 'rgba(8,145,178,0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pC.x, pC.y, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // Crosshair inside reference circle
          ctx.strokeStyle = muted;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pC.x - rPx - 8, pC.y);
          ctx.lineTo(pC.x + rPx + 8, pC.y);
          ctx.stroke();

          // Rotating reference particle
          const rx = st.A * Math.cos(st.phase);
          const ry = cy + st.A * Math.sin(st.phase);
          const pRef = lab.toScreen(rx, ry);

          // Radius arm
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pC.x, pC.y);
          ctx.lineTo(pRef.x, pRef.y);
          ctx.stroke();

          // Vertical projection line to oscillating mass
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pRef.x, pRef.y);
          ctx.lineTo(pMass.x, pMass.y + bh * 0.5);
          ctx.stroke();
          ctx.setLineDash([]);

          lab.drawMechanicsBody(rx, ry, 0.12, { color: PALETTE.cyan, minPx: 7 });
        }

        // Vectors
        if (lab.showVectors) {
          const vMax = Math.max(0.5, st.A * Math.sqrt(st.k / st.m));
          const vLen = (st.v / vMax) * 1.1;
          if (Math.abs(vLen) > 0.06) {
            lab.drawVector(massX, railY + 0.36, vLen, 0, { color: PALETTE.emerald, label: 'v' });
          }
          const fMax = Math.max(1, st.k * st.A);
          const fVal = -st.k * st.x;
          const fLen = (fVal / fMax) * 1.1;
          if (Math.abs(fLen) > 0.06) {
            lab.drawVector(massX, railY - 0.02, fLen, 0, { color: PALETTE.red, label: 'F_gc' });
          }
        }

        const T = 2 * Math.PI * Math.sqrt(st.m / st.k);
        lab.queueLabel(
          `Yay Sarkacı (${gInfo.label}) · Periyot: ${fmt(T, 2)} s · Uzanım: ${fmt(st.x, 2)} m`,
          0,
          1.72,
          { color: lab.isDark ? '#cbd5e1' : '#334155' }
        );
        ctx.restore();
      } else {
        // Simple pendulum mode
        const thMax = (st.theta0 * Math.PI) / 180;
        const refRWorld = st.L * Math.sin(thMax);
        const extraRefSpan = st.referans === 'acik' ? refRWorld * 2 + 0.65 : 0;
        const span = Math.max(4.6, st.L * 2.25 + extraRefSpan);
        const viewCy = st.referans === 'acik' ? -st.L * 0.45 - extraRefSpan * 0.28 : -st.L * 0.45;
        lab.setView(0, viewCy, span * 1.35, 'm', span);
        const pivotX = 0;
        const pivotY = st.L * 0.55;
        const bobX = pivotX + st.L * Math.sin(st.theta);
        const bobY = pivotY - st.L * Math.cos(st.theta);
        const pPivot = lab.toScreen(pivotX, pivotY);
        const pBob = lab.toScreen(bobX, bobY);

        ctx.save();
        // Steel ceiling support beam
        lab.drawLabBench(pivotY + 0.16, -0.95, 0.95, { material: 'steel', thickness: 0.16 });

        // Equilibrium vertical dashed line
        const pEqEnd = lab.toScreen(pivotX, pivotY - st.L - 0.25);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = muted;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pEqEnd.x, pEqEnd.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Swept swing arc path
        const rPx = st.L * lab.scale;
        ctx.strokeStyle = lab.isDark ? 'rgba(245,158,11,0.32)' : 'rgba(217,119,6,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pPivot.x, pPivot.y, rPx, Math.PI * 0.5 - thMax, Math.PI * 0.5 + thMax);
        ctx.stroke();

        // Angle sector near pivot
        const sectorR = Math.min(44, rPx * 0.28);
        ctx.fillStyle = lab.isDark ? 'rgba(6,182,212,0.22)' : 'rgba(6,182,212,0.18)';
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        if (st.theta >= 0) {
          ctx.arc(pPivot.x, pPivot.y, sectorR, Math.PI * 0.5 - st.theta, Math.PI * 0.5);
        } else {
          ctx.arc(pPivot.x, pPivot.y, sectorR, Math.PI * 0.5, Math.PI * 0.5 - st.theta);
        }
        ctx.closePath();
        ctx.fill();

        // Pendulum string
        lab.drawCord(pivotX, pivotY, bobX, bobY, lab.isDark ? '#cbd5e1' : '#334155');

        // Pivot pin
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pPivot.x, pPivot.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Photorealistic metallic pendulum bob
        const bobRWorld = clamp(0.16 + st.m * 0.025, 0.18, 0.30);
        lab.drawMechanicsBody(bobX, bobY, bobRWorld, {
          color: PALETTE.amber,
          label: `${fmt(st.m, 1)}`,
          minPx: 13
        });

        // Optional reference circle projection below pendulum (true horizontal amplitude L·sin(θ₀))
        if (st.referans === 'acik') {
          const refR = Math.max(0.22, refRWorld);
          const refCx = 0;
          const refCy = pivotY - st.L - refR - 0.36;
          const pRefC = lab.toScreen(refCx, refCy);
          const refRPx = refR * lab.scale;
          ctx.strokeStyle = lab.isDark ? 'rgba(6,182,212,0.5)' : 'rgba(8,145,178,0.5)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(pRefC.x, pRefC.y, refRPx, 0, Math.PI * 2);
          ctx.stroke();

          // Horizontal axis & rotating radius arm aligned with pendulum horizontal displacement
          const cosProj = clamp(bobX / Math.max(1e-4, refR), -1, 1);
          const sinProj = Math.sin(st.phase) >= 0 ? Math.sqrt(Math.max(0, 1 - cosProj * cosProj)) : -Math.sqrt(Math.max(0, 1 - cosProj * cosProj));
          const rxW = refCx + cosProj * refR;
          const ryW = refCy + sinProj * refR;
          const pRef = lab.toScreen(rxW, ryW);

          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pRefC.x, pRefC.y);
          ctx.lineTo(pRef.x, pRef.y);
          ctx.stroke();

          // Dashed vertical projection line from reference particle up to pendulum bob
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(pRef.x, pRef.y);
          ctx.lineTo(pBob.x, pBob.y);
          ctx.stroke();
          ctx.setLineDash([]);

          lab.drawMechanicsBody(rxW, ryW, 0.09, { color: PALETTE.cyan, minPx: 5.5 });
        }

        // Tangential velocity & restoring force vectors
        if (lab.showVectors) {
          const tx = Math.cos(st.theta);
          const ty = Math.sin(st.theta);
          const vTan = st.L * st.omega;
          const vMax = Math.max(0.5, Math.sqrt(2 * gInfo.g * st.L * (1 - Math.cos(thMax))));
          const vScale = (vTan / vMax) * (st.L * 0.42);
          if (Math.abs(vScale) > 0.05) {
            lab.drawVector(bobX, bobY, tx * vScale, ty * vScale, { color: PALETTE.emerald, label: 'v' });
          }
          const fRest = -st.m * gInfo.g * Math.sin(st.theta);
          const fMax = Math.max(1, st.m * gInfo.g * Math.sin(thMax));
          const fScale = (fRest / fMax) * (st.L * 0.42);
          if (Math.abs(fScale) > 0.05) {
            lab.drawVector(bobX, bobY, tx * fScale, ty * fScale, { color: PALETTE.red, label: 'F_gc' });
          }
        }

        const TExact = exactPendulumPeriod(st.L, gInfo.g, thMax);
        lab.queueLabel(
          `Basit Sarkaç (${gInfo.label}) · Periyot: ${fmt(TExact, 2)} s · Açı: ${fmt((st.theta * 180) / Math.PI, 1)}°`,
          0,
          pivotY + 0.34,
          { color: lab.isDark ? '#cbd5e1' : '#334155' }
        );
        ctx.restore();
      }
    },
    measure(st) {
      const gInfo = PLANET_GRAVITY[st.gezegen] || PLANET_GRAVITY.dunya;
      if (st.duzenek === 'yay') {
        const w = Math.sqrt(st.k / Math.max(0.1, st.m));
        const T = (2 * Math.PI) / w;
        const fRest = -st.k * st.x;
        const tMod = st.t % T;
        const phi0 = st.phase - w * tMod;
        return {
          metrics: [
            { label: 'Salınım Periyodu', value: fmt(T, 2), unit: 's' },
            { label: 'Anlık Uzanım', value: fmt(st.x, 2), unit: 'm' },
            { label: 'Anlık Hız', value: fmt(st.v, 2), unit: 'm/s' },
            { label: 'Geri Çağırıcı Kuvvet', value: fmt(fRest, 1), unit: 'N' }
          ],
          headers: ['Ortam', 'Kütle (kg)', 'Yay Sabiti (N/m)', 'Periyot (s)', 'Uzanım (m)', 'Hız (m/s)'],
          row: [gInfo.label, fmt(st.m, 1), fmt(st.k, 0), fmt(T, 2), fmt(st.x, 2), fmt(st.v, 2)],
          plot: {
            title: 'Uzanım – Zaman İlişkisi',
            xLabel: 'Zaman (s)',
            yLabel: 'Uzanım (m)',
            xMin: 0,
            xMax: Number(T.toFixed(2)),
            yMin: -st.A * 1.15,
            yMax: st.A * 1.15,
            color: PALETTE.cyan,
            curveFn: (tv) => st.A * Math.cos(w * tv + phi0),
            point: { x: tMod, y: st.x }
          }
        };
      }
      const th0 = (st.theta0 * Math.PI) / 180;
      const TExact = exactPendulumPeriod(st.L, gInfo.g, th0);
      const TSmall = 2 * Math.PI * Math.sqrt(st.L / gInfo.g);
      const degNow = (st.theta * 180) / Math.PI;
      const vTan = st.L * st.omega;
      const tMod = st.t % TExact;
      return {
        metrics: [
          { label: 'Gerçek Periyot', value: fmt(TExact, 2), unit: 's' },
          { label: 'Küçük Açı Periyodu', value: fmt(TSmall, 2), unit: 's' },
          { label: 'Anlık Açı', value: fmt(degNow, 1), unit: '°' },
          { label: 'Teğetsel Hız', value: fmt(vTan, 2), unit: 'm/s' }
        ],
        headers: ['Ortam', 'Uzunluk (m)', 'Başlangıç Açısı (°)', 'Gerçek Periyot (s)', 'Anlık Açı (°)', 'Hız (m/s)'],
        row: [gInfo.label, fmt(st.L, 1), fmt(st.theta0, 0), fmt(TExact, 2), fmt(degNow, 1), fmt(vTan, 2)],
        plot: {
          title: 'Açısal Uzanım – Zaman İlişkisi',
          xLabel: 'Zaman (s)',
          yLabel: 'Açı (°)',
          xMin: 0,
          xMax: Number(TExact.toFixed(2)),
          yMin: -st.theta0 * 1.15,
          yMax: st.theta0 * 1.15,
          color: PALETTE.amber,
          curveFn: (tv) => st.theta0 * Math.cos((2 * Math.PI * tv) / TExact),
          point: { x: tMod, y: degNow }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.12.1.6-kepler — Kepler Yasaları ve Uydu Yörüngeleri
   * ========================================================================= */
  {
    code: 'FİZ.12.1.6-kepler',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Kepler Yasaları ve Uydu Yörüngeleri',
    relatedCodes: ['FİZ.12.1.5', 'FİZ.12.1.6'],
    skill: 'Uzay-Zaman Modelleme ve Korunum Analizi',
    outcome: 'Kütleçekim etkisi altındaki uyduların eliptik yörünge hareketini, yarıçap vektörünün eşit sürelerde eşit alanlar taramasını ve yörünge hızının merkeze uzaklıkla değişimini analiz eder.',
    context: 'Bir yıldız çevresinde dairesel, eliptik, kuyruklu yıldız ve kaçış yörüngelerinde dolanan gökcisimleri.',
    steps: [
      'Eliptik Yörünge önayarında uydunun yıldıza en yakın (günberi) ve en uzak (günöte) konumlarındaki hız değişimini gözlemle.',
      'Eşit Zaman Alanları seçeneği açıkken taranan renkli dilimlerin farklı biçimlerde olsa da aynı alana sahip olduğunu karşılaştır.',
      'Başlangıç teğet hızını artırarak yörüngenin daireselden eliptiğe ve ardından kaçış yörüngesine geçişini incele.'
    ],
    misconception: 'Gezegen ve uyduların yörüngeleri boyunca sabit süratle hareket ettiği düşünülür. Oysa açısal momentum korunduğu için gökcismi merkeze yaklaştıkça hızlanır, uzaklaştıkça yavaşlar.',
    boundary: 'İki cisim problemi ele alınır; merkez yıldızın kütlesi uydudan çok büyük olduğundan yıldız sabit kabul edilir ve göreli etkiler ihmal edilir.',
    legend: [
      { color: PALETTE.emerald, label: 'Yörünge Hızı' },
      { color: PALETTE.orange, label: 'Kütleçekim Kuvveti' },
      { color: PALETTE.violet, label: 'Eşit Zaman Dilimleri' }
    ],
    controls: [
      { id: 'yildizK', label: 'Yıldız Kütlesi', min: 0.5, max: 2.5, step: 0.1, default: 1.0, unit: 'M☉' },
      { id: 'v0', label: 'Başlangıç Teğet Hızı', min: 0.65, max: 1.55, step: 0.05, default: 1.18, unit: 'v_d' },
      {
        id: 'alanlar',
        label: 'Eşit Zaman Alanları',
        type: 'select',
        default: 'acik',
        options: [
          { value: 'acik', label: 'Açık' },
          { value: 'kapali', label: 'Kapalı' }
        ]
      }
    ],
    presets: [
      { label: 'Eliptik Yörünge', values: { yildizK: 1.0, v0: 1.18, alanlar: 'acik' } },
      { label: 'Dairesel Yörünge', values: { yildizK: 1.0, v0: 1.00, alanlar: 'acik' } },
      { label: 'Kuyruklu Yıldız', values: { yildizK: 1.0, v0: 1.30, alanlar: 'acik' } },
      { label: 'Kaçış Yörüngesi', values: { yildizK: 1.0, v0: 1.50, alanlar: 'kapali' } }
    ],
    probe: {
      question: 'Eliptik yörüngede dolanan bir gezegen yıldıza en yakın konumdan (günberi) en uzak konuma (günöte) doğru ilerlerken sürati ve birim zamanda taradığı alan nasıl değişir?',
      options: [
        'Sürati azalır, birim zamanda taradığı alan azalır.',
        'Sürati azalır, birim zamanda taradığı alan değişmez.',
        'Sürati artar, birim zamanda taradığı alan değişmez.',
        'Hem sürati hem de taradığı alan sabit kalır.'
      ],
      correct: 1,
      explanation: 'Kütleçekim kuvveti her zaman merkeze yöneldiği için tork oluşturmaz ve açısal momentum korunur. Gezegen uzaklaştıkça sürati azalır; ancak yarıçap vektörünün birim zamanda taradığı alan (alansal hız) yörünge boyunca sabit kalır.'
    },
    init(st) {
      const r0 = 2.2;
      const mu = 10 * st.yildizK;
      const vcBase = Math.sqrt(10 / r0);
      st.r0 = r0;
      st.x = r0;
      st.y = 0;
      st.vx = 0;
      st.vy = st.v0 * vcBase;
      st.t = 0;
      st.trail = [{ x: st.x, y: st.y }];
      st.wedges = [];
      st.curWedge = [{ x: st.x, y: st.y }];
      st.wedgeTimer = 0;
      st.wedgeDuration = 0.42;
      st.lastArea = 0;
      st.mu = mu;
      // Pre-seed a short initial arc so the orbit looks rich even near t=0
      st.stars = [];
      const rand = mulberry32(9917);
      for (let i = 0; i < 48; i++) {
        st.stars.push({
          x: (rand() - 0.5) * 18,
          y: (rand() - 0.5) * 12,
          r: 0.7 + rand() * 1.4,
          a: 0.25 + rand() * 0.6
        });
      }
    },
    onControlChange(st, key) {
      if (key === 'yildizK' || key === 'v0') {
        this.init(st);
      }
    },
    update(st, dt) {
      const mu = 10 * st.yildizK;
      st.mu = mu;
      const sub = 12;
      const h = dt / sub;
      let { x, y, vx, vy } = st;

      // Velocity Verlet integration for exact energy & angular momentum conservation
      let r2 = x * x + y * y;
      let r = Math.max(0.35, Math.sqrt(r2));
      let ax = (-mu * x) / (r * r * r);
      let ay = (-mu * y) / (r * r * r);

      for (let i = 0; i < sub; i++) {
        x += vx * h + 0.5 * ax * h * h;
        y += vy * h + 0.5 * ay * h * h;
        r2 = x * x + y * y;
        r = Math.max(0.35, Math.sqrt(r2));
        const axNew = (-mu * x) / (r * r * r);
        const ayNew = (-mu * y) / (r * r * r);
        vx += 0.5 * (ax + axNew) * h;
        vy += 0.5 * (ay + ayNew) * h;
        ax = axNew;
        ay = ayNew;
      }

      st.x = x;
      st.y = y;
      st.vx = vx;
      st.vy = vy;
      st.t += dt;

      // Wrap escape trajectory gently if it flies very far out
      if (Math.hypot(x, y) > 13.5) {
        this.init(st);
        return;
      }

      st.trail.push({ x, y });
      if (st.trail.length > 260) st.trail.shift();

      st.wedgeTimer += dt;
      st.curWedge.push({ x, y });
      if (st.wedgeTimer >= st.wedgeDuration) {
        // Compute swept area of polygon (0,0) -> curWedge points
        let area = 0;
        for (let i = 0; i < st.curWedge.length - 1; i++) {
          const p1 = st.curWedge[i];
          const p2 = st.curWedge[i + 1];
          area += 0.5 * Math.abs(p1.x * p2.y - p2.x * p1.y);
        }
        st.lastArea = area;
        st.wedges.push({ pts: st.curWedge.slice(), area, idx: st.wedges.length });
        if (st.wedges.length > 6) st.wedges.shift();
        st.curWedge = [{ x, y }];
        st.wedgeTimer = 0;
      }
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const mu = 10 * st.yildizK;
      const rNow = Math.hypot(st.x, st.y);
      const vNow = Math.hypot(st.vx, st.vy);
      const eps = 0.5 * vNow * vNow - mu / Math.max(0.2, rNow);
      const hAng = st.x * st.vy - st.y * st.vx;
      const eMag = Math.sqrt(Math.max(0, 1 + (2 * eps * hAng * hAng) / (mu * mu)));
      const aSemi = eps < -1e-4 ? -mu / (2 * eps) : 4.5;
      const rAp = eps < -1e-4 ? aSemi * (1 + eMag) : 6.2;
      const span = clamp(Math.max(7.2, rAp * 2.35), 7.2, 15.5);
      const cxOffset = eps < -1e-4 ? -clamp(aSemi * eMag * 0.65, 0, 3.2) : 0;

      lab.setView(cxOffset, 0, span * 1.32, 'AB', span);

      ctx.save();
      // Subtle starfield background
      for (const s of st.stars) {
        const ps = lab.toScreen(s.x + cxOffset, s.y);
        ctx.fillStyle = lab.isDark ? `rgba(226,232,240,${s.a * 0.55})` : `rgba(100,116,139,${s.a * 0.25})`;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Theoretical conic orbit preview (dashed)
      if (eps < -0.05 && aSemi < 20) {
        const pSemi = (hAng * hAng) / mu;
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.28)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const nu = (i / 120) * Math.PI * 2;
          const rCurve = pSemi / (1 + eMag * Math.cos(nu));
          // Align perihelion with eccentricity vector
          const ex = (st.vy * hAng) / mu - st.x / rNow;
          const ey = (-st.vx * hAng) / mu - st.y / rNow;
          const phi0 = Math.atan2(ey, ex);
          const px = rCurve * Math.cos(nu + phi0);
          const py = rCurve * Math.sin(nu + phi0);
          const sp = lab.toScreen(px, py);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const pStar = lab.toScreen(0, 0);

      // Equal-time Kepler swept wedges
      if (st.alanlar === 'acik') {
        const drawWedge = (pts, fillStyle, strokeStyle) => {
          if (pts.length < 2) return;
          ctx.fillStyle = fillStyle;
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pStar.x, pStar.y);
          for (const pt of pts) {
            const sp = lab.toScreen(pt.x, pt.y);
            ctx.lineTo(sp.x, sp.y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };
        st.wedges.forEach((w, i) => {
          const isAlt = w.idx % 2 === 0;
          const alpha = 0.14 + (i / Math.max(1, st.wedges.length)) * 0.16;
          drawWedge(
            w.pts,
            isAlt ? `rgba(139,92,246,${alpha})` : `rgba(16,185,129,${alpha})`,
            isAlt ? 'rgba(139,92,246,0.45)' : 'rgba(16,185,129,0.45)'
          );
        });
        // Active growing wedge
        drawWedge(st.curWedge, 'rgba(6,182,212,0.22)', 'rgba(6,182,212,0.55)');
      }

      // Satellite trail
      if (st.trail.length > 1) {
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        st.trail.forEach((pt, idx) => {
          const sp = lab.toScreen(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      }

      // Radius vector line
      const pSat = lab.toScreen(st.x, st.y);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = lab.isDark ? 'rgba(251,191,36,0.4)' : 'rgba(180,83,9,0.35)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pStar.x, pStar.y);
      ctx.lineTo(pSat.x, pSat.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Central star with radiant corona
      const starR = clamp(16 + st.yildizK * 5, 16, 28);
      const corona = ctx.createRadialGradient(pStar.x, pStar.y, starR * 0.3, pStar.x, pStar.y, starR * 2.4);
      corona.addColorStop(0, 'rgba(254,240,138,0.95)');
      corona.addColorStop(0.35, 'rgba(245,158,11,0.55)');
      corona.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(pStar.x, pStar.y, starR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      const starCore = ctx.createRadialGradient(pStar.x - 4, pStar.y - 4, 2, pStar.x, pStar.y, starR);
      starCore.addColorStop(0, '#fef9c3');
      starCore.addColorStop(0.65, '#f59e0b');
      starCore.addColorStop(1, '#ea580c');
      ctx.fillStyle = starCore;
      ctx.beginPath();
      ctx.arc(pStar.x, pStar.y, starR, 0, Math.PI * 2);
      ctx.fill();

      // Satellite planet body
      const satR = 9;
      const satGrad = ctx.createRadialGradient(pSat.x - 3, pSat.y - 3, 1, pSat.x, pSat.y, satR);
      satGrad.addColorStop(0, '#bae6fd');
      satGrad.addColorStop(0.6, '#0284c7');
      satGrad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = satGrad;
      ctx.beginPath();
      ctx.arc(pSat.x, pSat.y, satR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#e0f2fe' : '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Vectors
      if (lab.showVectors) {
        const vScale = 0.42;
        lab.drawVector(st.x, st.y, st.vx * vScale, st.vy * vScale, { color: PALETTE.emerald, label: 'v' });
        const fMag = clamp(mu / (rNow * rNow), 0.35, 3.2);
        const fScale = 0.52 * fMag;
        lab.drawVector(st.x, st.y, (-st.x / rNow) * fScale, (-st.y / rNow) * fScale, {
          color: PALETTE.orange,
          label: 'F_g'
        });
      }

      const orbitType = eps >= 0 ? 'Kaçış (Hiperbolik)' : eMag < 0.04 ? 'Dairesel' : eMag > 0.55 ? 'Yüksek Dışmerkezlikli Elips' : 'Eliptik';
      lab.queueLabel(
        `${orbitType} · Dışmerkezlik: ${fmt(eMag, 2)} · Alansal Hız: ${fmt(Math.abs(hAng) * 0.5, 2)} AB²/yıl`,
        cxOffset,
        span * 0.43,
        { color: lab.isDark ? '#e2e8f0' : '#1e293b' }
      );
      ctx.restore();
    },
    measure(st) {
      const mu = 10 * st.yildizK;
      const rNow = Math.max(0.2, Math.hypot(st.x, st.y));
      const vNow = Math.hypot(st.vx, st.vy);
      const eps = 0.5 * vNow * vNow - mu / rNow;
      const hAng = Math.abs(st.x * st.vy - st.y * st.vx);
      const eMag = Math.sqrt(Math.max(0, 1 + (2 * eps * hAng * hAng) / (mu * mu)));
      const aSemi = eps < -1e-4 ? -mu / (2 * eps) : Infinity;
      const period = Number.isFinite(aSemi) ? 2 * Math.PI * Math.sqrt((aSemi * aSemi * aSemi) / mu) : Infinity;
      const rMin = Number.isFinite(aSemi) ? Math.max(0.5, aSemi * (1 - eMag)) : 1.0;
      const rMax = Number.isFinite(aSemi) ? Math.min(12, aSemi * (1 + eMag)) : 8.0;
      const vMaxPlot = Math.sqrt(Math.max(0.1, 2 * (eps + mu / rMin))) * 1.15;

      return {
        metrics: [
          { label: 'Merkeze Uzaklık', value: fmt(rNow, 2), unit: 'AB' },
          { label: 'Yörünge Hızı', value: fmt(vNow, 2), unit: 'birim' },
          { label: 'Dışmerkezlik', value: fmt(eMag, 2), unit: '' },
          { label: 'Yörünge Periyodu', value: Number.isFinite(period) ? fmt(period, 2) : 'Kaçış', unit: Number.isFinite(period) ? 'yıl' : '' }
        ],
        headers: ['Yıldız Kütlesi (M☉)', 'Uzaklık (AB)', 'Hız', 'Dışmerkezlik', 'Alansal Hız', 'Periyot (yıl)'],
        row: [
          fmt(st.yildizK, 1),
          fmt(rNow, 2),
          fmt(vNow, 2),
          fmt(eMag, 2),
          fmt(hAng * 0.5, 2),
          Number.isFinite(period) ? fmt(period, 2) : 'Kaçış'
        ],
        plot: {
          title: 'Yörünge Hızı – Uzaklık İlişkisi',
          xLabel: 'Merkeze Uzaklık (AB)',
          yLabel: 'Yörünge Hızı',
          xMin: Number(Math.max(0.4, rMin * 0.9).toFixed(2)),
          xMax: Number(Math.max(rMin + 1.5, rMax * 1.05).toFixed(2)),
          yMin: 0,
          yMax: Number(Math.max(3, vMaxPlot).toFixed(1)),
          color: PALETTE.emerald,
          curveFn: (rv) => {
            const val = 2 * (eps + mu / Math.max(0.25, rv));
            return val > 0 ? Math.sqrt(val) : 0;
          },
          point: { x: rNow, y: vNow }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.12.3.5-doppler — Doppler Olayı ve Kırmızıya Kayma
   * ========================================================================= */
  {
    code: 'FİZ.12.3.5-doppler',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Doppler Olayı ve Kırmızıya Kayma',
    relatedCodes: ['FİZ.12.3.5', 'FİZ.12.3.6'],
    skill: 'Dalga Modelleme ve Tayf Analizi',
    outcome: 'Hareketli ses kaynaklarında dalga cephelerinin sıkışması ve Mach şok konisini analiz eder; astronomik gözlemlerdeki kırmızıya ve maviye tayf kaymasını evrenin genişlemesiyle ilişkilendirir.',
    context: 'Ses altı ve ses üstü hızlarda ilerleyen kaynakların oluşturduğu dalga cepheleri ile uzak gökadaların hidrojen tayf çizgilerindeki kayma.',
    steps: [
      'Ses Dalgası modunda kaynak süratini artırarak ön ve arka gözlemcilerin algıladığı dalga boyu ve frekans farkını gözlemle.',
      'Kaynak süratini ses hızına (343 m/s) ve üzerine çıkararak ses duvarı ile Mach şok konisinin oluşumunu incele.',
      'Işık ve Tayf Kayması moduna geçip gökada hızını pozitif (uzaklaşma) ve negatif (yaklaşma) değerlere getirerek hidrojen çizgilerinin kırmızıya ve maviye kayışını karşılaştır.'
    ],
    misconception: 'Doppler olayında kaynağın kendi ürettiği frekansın değiştiği sanılır. Gerçekte kaynağın titreşim frekansı sabittir; değişen, hareket nedeniyle gözlemciye ulaşan dalga tepelerinin sıklığı ve algılanan dalga boyudur.',
    boundary: 'Ses dalgaları 20 °C durgun havada (343 m/s) yayılır; ışık modunda göreli boyuna Doppler kayması hidrojenin görünür Balmer serisi üzerinden gösterilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Genişleyen Dalga Cepheleri' },
      { color: PALETTE.red, label: 'Şok Konisi / Kırmızıya Kayma' },
      { color: PALETTE.emerald, label: 'Gözlemci / Referans Tayf' }
    ],
    controls: [
      {
        id: 'mod',
        label: 'İnceleme Modu',
        type: 'select',
        default: 'ses',
        options: [
          { value: 'ses', label: 'Ses Dalgası' },
          { value: 'isik', label: 'Işık ve Tayf Kayması' }
        ]
      },
      {
        id: 'vSes',
        label: 'Kaynak Sürati',
        min: 0,
        max: 520,
        step: 10,
        default: 180,
        unit: 'm/s',
        visibleWhen: (st) => st.mod === 'ses'
      },
      {
        id: 'f0',
        label: 'Kaynak Frekansı',
        min: 200,
        max: 800,
        step: 20,
        default: 440,
        unit: 'Hz',
        visibleWhen: (st) => st.mod === 'ses'
      },
      {
        id: 'beta',
        label: 'Gökada Hızı (Işık Hızı Oranı)',
        min: -0.30,
        max: 0.35,
        step: 0.02,
        default: 0.14,
        unit: 'c',
        visibleWhen: (st) => st.mod === 'isik'
      }
    ],
    presets: [
      { label: 'Ses Altı Doppler (180 m/s)', values: { mod: 'ses', vSes: 180, f0: 440 } },
      { label: 'Ses Duvarı (343 m/s)', values: { mod: 'ses', vSes: 340, f0: 440 } },
      { label: 'Ses Üstü Mach Konisi (480 m/s)', values: { mod: 'ses', vSes: 480, f0: 440 } },
      { label: 'Uzaklaşan Gökada (Kırmızıya Kayma)', values: { mod: 'isik', beta: 0.18 } },
      { label: 'Yaklaşan Gökada (Maviye Kayma)', values: { mod: 'isik', beta: -0.16 } }
    ],
    probe: {
      question: 'Uzak bir gökadadan gelen hidrojen tayf çizgilerinin laboratuvar referansına göre daha uzun dalga boylarına (kırmızıya) kaydığı ölçülüyor. Bu gözlem neyi kanıtlar?',
      options: [
        'Gökada Dünya’ya doğru hızla yaklaşmaktadır.',
        'Gökada Dünya’dan uzaklaşmaktadır.',
        'Gökadadaki hidrojen atomlarının enerji düzeyleri değişmiştir.',
        'Işık uzay boşluğunda ilerlerken süratini kaybetmiştir.'
      ],
      correct: 1,
      explanation: 'Işık kaynağı gözlemciden uzaklaşırken ardışık dalga tepeleri arasındaki uzaklık artar; algılanan dalga boyu büyür ve tayf çizgileri kırmızı bölgeye doğru kayar.'
    },
    init(st) {
      st.t = 0;
      st.srcX = -2.2;
      st.rings = [];
      st.emitAcc = 0;
      // Pre-seed wavefront rings so t=0.45s thumbnail is rich and balanced
      const cVisual = 2.6;
      const vVisual = (st.vSes / CONST.c_sound_air) * cVisual;
      const emitDt = 0.24;
      for (let i = 9; i >= 1; i--) {
        const age = i * emitDt;
        const xEmit = st.srcX - vVisual * age;
        st.rings.push({ x: xEmit, y: 0, r: cVisual * age });
      }
    },
    onControlChange(st, key) {
      if (key === 'mod' || key === 'vSes') {
        this.init(st);
      }
    },
    update(st, dt) {
      st.t += dt;
      if (st.mod === 'ses') {
        const cVisual = 2.6;
        const vVisual = (st.vSes / CONST.c_sound_air) * cVisual;
        st.srcX += vVisual * dt;
        for (const ring of st.rings) {
          ring.r += cVisual * dt;
        }
        st.emitAcc += dt;
        const emitInterval = clamp(0.24 * (440 / Math.max(200, st.f0)), 0.14, 0.34);
        if (st.emitAcc >= emitInterval) {
          st.emitAcc -= emitInterval;
          st.rings.push({ x: st.srcX, y: 0, r: 0.02 });
        }
        st.rings = st.rings.filter((r) => r.r < 9.5);
        if (st.srcX > 4.2) {
          st.srcX = -4.0;
          st.rings = [];
          const emitDt = 0.22;
          for (let i = 5; i >= 1; i--) {
            const age = i * emitDt;
            st.rings.push({ x: st.srcX - vVisual * age, y: 0, r: cVisual * age });
          }
        }
      }
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      if (st.mod === 'ses') {
        lab.setView(0, 0, 11.2, 'm', 7.0);
        const cSound = CONST.c_sound_air;
        const mach = st.vSes / cSound;

        ctx.save();
        // Faint horizontal travel axis
        const pL = lab.toScreen(-5.4, 0);
        const pR = lab.toScreen(5.4, 0);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.25)' : 'rgba(71,85,105,0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Expanding wavefront rings
        for (const ring of st.rings) {
          const p = lab.toScreen(ring.x, ring.y);
          const rPx = ring.r * lab.scale;
          const alpha = clamp(1 - ring.r / 9.2, 0.08, 0.85);
          ctx.strokeStyle = mach >= 1
            ? `rgba(249,115,22,${alpha * 0.85})`
            : `rgba(6,182,212,${alpha * 0.9})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Supersonic Mach shock cone tangent lines
        const pSrc = lab.toScreen(st.srcX, 0);
        if (mach > 1.01) {
          const halfAngle = Math.asin(1 / mach);
          const coneLen = 420;
          const dx = -Math.cos(halfAngle) * coneLen;
          const dy = Math.sin(halfAngle) * coneLen;
          ctx.strokeStyle = PALETTE.red;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(pSrc.x + dx, pSrc.y - dy);
          ctx.lineTo(pSrc.x, pSrc.y);
          ctx.lineTo(pSrc.x + dx, pSrc.y + dy);
          ctx.stroke();
        } else if (mach >= 0.96) {
          // Sonic barrier vertical compression glow
          ctx.strokeStyle = PALETTE.red;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(pSrc.x + 8, pSrc.y - 90);
          ctx.lineTo(pSrc.x + 8, pSrc.y + 90);
          ctx.stroke();
        }

        // Rear and Front observers
        const drawObserver = (wx, wy, title, color) => {
          const p = lab.toScreen(wx, wy);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = lab.isDark ? '#0f172a' : '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
          ctx.font = '600 11px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(title, p.x, p.y + 22);
        };
        drawObserver(-4.5, -1.75, 'Arka Gözlemci', PALETTE.blue);
        drawObserver(4.5, -1.75, 'Ön Gözlemci', PALETTE.emerald);

        // Sleek moving jet / sound source glyph
        ctx.fillStyle = mach >= 1 ? PALETTE.red : PALETTE.amber;
        ctx.beginPath();
        ctx.moveTo(pSrc.x + 15, pSrc.y);
        ctx.lineTo(pSrc.x - 11, pSrc.y - 9);
        ctx.lineTo(pSrc.x - 6, pSrc.y);
        ctx.lineTo(pSrc.x - 11, pSrc.y + 9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = lab.isDark ? '#fef3c7' : '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (lab.showVectors && st.vSes > 5) {
          lab.drawVector(st.srcX, 0.35, clamp(mach * 1.1, 0.3, 1.8), 0, { color: PALETTE.amber, label: 'v_k' });
        }

        const regime = mach > 1.01
          ? `Ses Üstü (Mach ${fmt(mach, 2)} · Şok Konisi)`
          : mach >= 0.96
            ? 'Ses Duvarı (Mach 1.0)'
            : `Ses Altı (Mach ${fmt(mach, 2)})`;
        lab.queueLabel(regime, 0, 2.95, { color: mach >= 0.96 ? PALETTE.red : PALETTE.cyan });
        ctx.restore();
      } else {
        // Light & Spectral Shift Mode
        lab.setView(0, 0, 10.6, 'nm', 6.8);
        const shiftFactor = Math.sqrt((1 + st.beta) / (1 - st.beta));
        const isRed = st.beta > 0.005;
        const isBlue = st.beta < -0.005;

        ctx.save();
        // Top half: Observatory on left, moving galaxy on right, animated light waves between
        const pObs = lab.toScreen(-3.8, 1.65);
        const pGal = lab.toScreen(3.5, 1.65);

        // Light wave train traveling from galaxy to observer
        const waveColor = isRed ? '#ef4444' : isBlue ? '#3b82f6' : '#10b981';
        const waveCount = clamp(Math.round(8 / shiftFactor), 4, 14);
        const phaseShift = (st.t * 2.8) % 1;
        ctx.strokeStyle = waveColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        const steps = 110;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const px = pObs.x + 28 + (pGal.x - pObs.x - 62) * u;
          const py = pObs.y + Math.sin((u * waveCount + phaseShift) * Math.PI * 2) * 16;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Telescope / Spectroscope on left
        ctx.fillStyle = lab.isDark ? '#334155' : '#475569';
        roundRectPath(ctx, pObs.x - 24, pObs.y - 14, 46, 28, 6);
        ctx.fill();
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillRect(pObs.x + 18, pObs.y - 11, 6, 22);
        ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
        ctx.font = '600 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Gözlemevi', pObs.x, pObs.y + 30);

        // Spiral Galaxy glow on right
        const gGrad = ctx.createRadialGradient(pGal.x, pGal.y, 4, pGal.x, pGal.y, 34);
        gGrad.addColorStop(0, '#ffffff');
        gGrad.addColorStop(0.35, isRed ? 'rgba(248,113,113,0.85)' : isBlue ? 'rgba(96,165,250,0.85)' : 'rgba(167,243,208,0.85)');
        gGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(pGal.x, pGal.y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
        ctx.fillText('Uzak Gökada', pGal.x, pGal.y + 34);

        if (lab.showVectors && Math.abs(st.beta) > 0.01) {
          lab.drawVector(3.5, 2.32, st.beta * 4.5, 0, {
            color: isRed ? PALETTE.red : PALETTE.blue,
            label: isRed ? 'Uzaklaşma' : 'Yaklaşma'
          });
        }

        // Stacked Spectrum Bars (360 nm .. 860 nm)
        const minNm = 360;
        const maxNm = 860;
        const barL = lab.toScreen(-4.4, 0).x;
        const barR = lab.toScreen(4.4, 0).x;
        const barW = barR - barL;
        const barH = 38;
        const yRef = lab.toScreen(0, -0.35).y;
        const yObs = lab.toScreen(0, -1.75).y;

        const drawSpectrumBar = (yTop, label, factor) => {
          ctx.fillStyle = '#090d16';
          roundRectPath(ctx, barL, yTop, barW, barH, 6);
          ctx.fill();
          ctx.strokeStyle = lab.isDark ? '#475569' : '#64748b';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
          ctx.font = '600 11px "Outfit", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(label, barL, yTop - 8);

          for (const line of BALMER_LINES) {
            const nm = line.nm * factor;
            if (nm < minNm || nm > maxNm) continue;
            const xPos = barL + ((nm - minNm) / (maxNm - minNm)) * barW;
            const col = wavelengthToColor(nm);
            // Glow
            ctx.strokeStyle = wavelengthToColor(nm, 0.38);
            ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.moveTo(xPos, yTop + 3);
            ctx.lineTo(xPos, yTop + barH - 3);
            ctx.stroke();
            // Crisp spectral line
            ctx.strokeStyle = col;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(xPos, yTop + 2);
            ctx.lineTo(xPos, yTop + barH - 2);
            ctx.stroke();
          }
        };

        drawSpectrumBar(yRef, 'Laboratuvar Referans Hidrojen Tayfı', 1);
        drawSpectrumBar(yObs, 'Gözlenen Kaymış Hidrojen Tayfı', shiftFactor);

        // Wavelength scale ticks beneath observed spectrum bar
        ctx.fillStyle = lab.isDark ? '#94a3b8' : '#475569';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const nmTick of [400, 500, 600, 700, 800]) {
          const tx = barL + ((nmTick - minNm) / (maxNm - minNm)) * barW;
          ctx.fillText(`${nmTick} nm`, tx, yObs + barH + 14);
        }

        // Shift arrows connecting H-α between reference and observed
        const xHaRef = barL + ((656.3 - minNm) / (maxNm - minNm)) * barW;
        const haObsNm = clamp(656.3 * shiftFactor, minNm + 8, maxNm - 8);
        const xHaObs = barL + ((haObsNm - minNm) / (maxNm - minNm)) * barW;
        ctx.strokeStyle = isRed ? PALETTE.red : isBlue ? PALETTE.blue : PALETTE.emerald;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(xHaRef, yRef + barH + 2);
        ctx.lineTo(xHaObs, yObs - 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const status = isRed
          ? `Kırmızıya Kayma · H-α Gözlenen: ${fmt(656.3 * shiftFactor, 1)} nm`
          : isBlue
            ? `Maviye Kayma · H-α Gözlenen: ${fmt(656.3 * shiftFactor, 1)} nm`
            : 'Durgun Kaynak · Kayma Yok (656.3 nm)';
        lab.queueLabel(status, 0, 2.95, { color: isRed ? PALETTE.red : isBlue ? PALETTE.blue : PALETTE.emerald });
        ctx.restore();
      }
    },
    measure(st) {
      if (st.mod === 'ses') {
        const cSound = CONST.c_sound_air;
        const mach = st.vSes / cSound;
        const fFront = st.vSes < cSound - 1 ? st.f0 * (cSound / (cSound - st.vSes)) : Infinity;
        const fRear = st.f0 * (cSound / (cSound + st.vSes));
        return {
          metrics: [
            { label: 'Mach Sayısı', value: fmt(mach, 2), unit: 'M' },
            { label: 'Ön Gözlemci Frekansı', value: Number.isFinite(fFront) ? fmt(fFront, 0) : 'Şok', unit: Number.isFinite(fFront) ? 'Hz' : '' },
            { label: 'Arka Gözlemci Frekansı', value: fmt(fRear, 0), unit: 'Hz' },
            { label: 'Kaynak Frekansı', value: fmt(st.f0, 0), unit: 'Hz' }
          ],
          headers: ['Kaynak Sürati (m/s)', 'Mach', 'Kaynak (Hz)', 'Ön Frekans (Hz)', 'Arka Frekans (Hz)'],
          row: [
            fmt(st.vSes, 0),
            fmt(mach, 2),
            fmt(st.f0, 0),
            Number.isFinite(fFront) ? fmt(fFront, 0) : 'Şok',
            fmt(fRear, 0)
          ],
          plot: {
            title: 'Algılanan Frekans – Kaynak Hızı',
            xLabel: 'Kaynak Sürati (m/s)',
            yLabel: 'Ön Gözlemci Frekansı (Hz)',
            xMin: 0,
            xMax: 320,
            yMin: Math.floor(st.f0 * 0.5),
            yMax: Math.ceil(st.f0 * 4.5),
            color: PALETTE.cyan,
            curveFn: (vs) => st.f0 * (cSound / Math.max(20, cSound - vs)),
            point: { x: Math.min(315, st.vSes), y: Number.isFinite(fFront) ? Math.min(st.f0 * 4.5, fFront) : st.f0 * 4.5 }
          }
        };
      }
      const shiftFactor = Math.sqrt((1 + st.beta) / (1 - st.beta));
      const z = shiftFactor - 1;
      const haObs = 656.3 * shiftFactor;
      return {
        metrics: [
          { label: 'Kırmızıya Kayma (z)', value: fmt(z, 3), unit: '' },
          { label: 'H-α Referans', value: '656.3', unit: 'nm' },
          { label: 'H-α Gözlenen', value: fmt(haObs, 1), unit: 'nm' },
          { label: 'Yönelim', value: st.beta > 0 ? 'Uzaklaşma' : st.beta < 0 ? 'Yaklaşma' : 'Durgun', unit: '' }
        ],
        headers: ['Gökada Hızı (c)', 'Kayma (z)', 'H-α Referans (nm)', 'H-α Gözlenen (nm)'],
        row: [fmt(st.beta, 2), fmt(z, 3), '656.3', fmt(haObs, 1)],
        plot: {
          title: 'Gözlenen H-α Dalga Boyu – Gökada Hızı',
          xLabel: 'Gökada Hızı (c)',
          yLabel: 'Dalga Boyu (nm)',
          xMin: -0.32,
          xMax: 0.36,
          yMin: 460,
          yMax: 980,
          color: PALETTE.red,
          curveFn: (b) => 656.3 * Math.sqrt((1 + b) / (1 - b)),
          point: { x: st.beta, y: haObs }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.12.4.2-compton — Compton Saçılması ve de Broglie Madde Dalgaları
   * ========================================================================= */
  {
    code: 'FİZ.12.4.2-compton',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Compton Saçılması ve de Broglie Madde Dalgaları',
    relatedCodes: ['FİZ.12.4.2', 'FİZ.12.4.3'],
    skill: 'Kuantum Modelleme ve Kanıt Değerlendirme',
    outcome: 'X-ışını fotonlarının serbest elektronlarla esnek çarpışmasında dalga boyu artışını ve enerji-momentum korunumunu inceler; hızlandırılan elektronların de Broglie kırınım desenini analiz eder.',
    context: 'Işığın tanecik doğasını kanıtlayan Compton saçılması ile elektronların dalga doğasını gösteren de Broglie kırınım deneyi.',
    steps: [
      'Compton Saçılması modunda saçılma açısını artırarak saçılan fotonun dalga boyunun büyüdüğünü ve elektrona aktarılan kinetik enerjinin arttığını gözlemle.',
      'Saçılma açısını 180°’ye yaklaştırarak en büyük dalga boyu kaymasını ve elektronun ileri doğru geri tepmesini incele.',
      'de Broglie Kırınımı moduna geçip hızlandırıcı gerilimi yükselterek elektronların dalga boyu küçüldükçe kırınım saçaklarının nasıl sıklaştığını gözlemle.'
    ],
    misconception: 'Compton saçılmasında saçılan fotonun süratinin azaldığı düşünülür. Oysa foton boşlukta daima ışık hızıyla hareket eder; enerji kaybı süratinde değil, frekansının azalması ve dalga boyunun büyümesiyle kendini gösterir.',
    boundary: 'Hedef elektron başlangıçta serbest ve durgun kabul edilir; Compton kayması yalnızca saçılma açısına bağlıdır. de Broglie kırınımında göreli olmayan elektron hızı kullanılır.',
    legend: [
      { color: PALETTE.cyan, label: 'Gelen Foton / Elektron Dalgası' },
      { color: PALETTE.amber, label: 'Saçılan Foton (Uzun Dalga Boyu)' },
      { color: PALETTE.emerald, label: 'Geri Tepen Elektron / Kırınım Deseni' }
    ],
    controls: [
      {
        id: 'mod',
        label: 'Deney Modu',
        type: 'select',
        default: 'compton',
        options: [
          { value: 'compton', label: 'Compton Saçılması' },
          { value: 'debroglie', label: 'de Broglie Kırınımı' }
        ]
      },
      {
        id: 'lambda0',
        label: 'Gelen Foton Dalga Boyu',
        min: 20,
        max: 120,
        step: 5,
        default: 50,
        unit: 'pm',
        visibleWhen: (st) => st.mod === 'compton'
      },
      {
        id: 'theta',
        label: 'Saçılma Açısı',
        min: 15,
        max: 165,
        step: 5,
        default: 75,
        unit: '°',
        visibleWhen: (st) => st.mod === 'compton'
      },
      {
        id: 'voltaj',
        label: 'Hızlandırıcı Gerilim',
        min: 50,
        max: 600,
        step: 25,
        default: 150,
        unit: 'V',
        visibleWhen: (st) => st.mod === 'debroglie'
      },
      {
        id: 'yarik',
        label: 'Kristal Aralık Genişliği',
        min: 0.15,
        max: 0.50,
        step: 0.05,
        default: 0.25,
        unit: 'nm',
        visibleWhen: (st) => st.mod === 'debroglie'
      }
    ],
    presets: [
      { label: 'Compton 75° (Klasik Saçılma)', values: { mod: 'compton', lambda0: 50, theta: 75 } },
      { label: 'Compton 90° (Dik Saçılma)', values: { mod: 'compton', lambda0: 40, theta: 90 } },
      { label: 'Compton 165° (Geri Saçılma)', values: { mod: 'compton', lambda0: 30, theta: 165 } },
      { label: 'de Broglie (150 V Geniş Saçak)', values: { mod: 'debroglie', voltaj: 150, yarik: 0.25 } },
      { label: 'de Broglie (500 V Sık Saçak)', values: { mod: 'debroglie', voltaj: 500, yarik: 0.25 } }
    ],
    probe: {
      question: 'Compton saçılmasında bir X-ışını fotonu durgun bir serbest elektrona çarpıp saçıldığında, saçılan fotonun sürati ve dalga boyu için ne söylenebilir?',
      options: [
        'Sürati azalır, dalga boyu büyür.',
        'Sürati değişmez, dalga boyu büyür.',
        'Sürati değişmez, dalga boyu küçülür.',
        'Hem sürati hem de dalga boyu sabit kalır.'
      ],
      correct: 1,
      explanation: 'Foton enerjisinin bir bölümünü elektrona kinetik enerji olarak aktarır. Boşlukta fotonun sürati daima ışık hızıdır; enerjisi azaldığı için frekansı düşer ve dalga boyu büyür.'
    },
    init(st) {
      // Start cycle at 0.35 so at t=0.45s both scattered photon and recoiling electron are vividly visible
      st.cycle = 0.42;
      st.t = 0;
    },
    onControlChange(st, key) {
      if (key === 'mod') {
        st.cycle = 0.42;
      }
    },
    update(st, dt) {
      st.t += dt;
      st.cycle = (st.cycle + dt * 0.42) % 1.0;
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const lambdaC = 2.42631; // pm
      const meC2_keV = 510.999;

      if (st.mod === 'compton') {
        lab.setView(0, 0, 10.2, 'pm', 6.4);
        const thRad = (st.theta * Math.PI) / 180;
        const dLambda = lambdaC * (1 - Math.cos(thRad));
        const lambdaPrime = st.lambda0 + dLambda;
        const E0_keV = 1239.842 / st.lambda0;
        const alpha = E0_keV / meC2_keV;
        const cotPhi = (1 + alpha) * Math.tan(thRad * 0.5);
        const phiRad = Math.atan2(1, cotPhi);

        const pO = lab.toScreen(0, 0);
        ctx.save();

        // Reference dashed horizontal axis
        const pL = lab.toScreen(-4.8, 0);
        const pR = lab.toScreen(4.8, 0);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(71,85,105,0.28)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Guide trajectories for scattered photon (+theta) and electron (-phi)
        const pPhEnd = lab.toScreen(4.1 * Math.cos(thRad), 4.1 * Math.sin(thRad));
        const pElEnd = lab.toScreen(3.9 * Math.cos(phiRad), -3.9 * Math.sin(phiRad));
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(245,158,11,0.4)';
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pPhEnd.x, pPhEnd.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(16,185,129,0.4)';
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pElEnd.x, pElEnd.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Angle arcs for theta and phi
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, 44, -thRad, 0);
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#fbbf24' : '#b45309';
        ctx.font = '700 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('θ', pO.x + Math.cos(-thRad * 0.5) * 56, pO.y + Math.sin(-thRad * 0.5) * 56);

        ctx.strokeStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, 34, 0, phiRad);
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#34d399' : '#047857';
        ctx.fillText('φ', pO.x + Math.cos(phiRad * 0.5) * 46, pO.y + Math.sin(phiRad * 0.5) * 46);

        // Phase animation: 0..0.38 incoming, 0.38..1.0 post-collision scattering
        const split = 0.38;
        if (st.cycle < split) {
          const u = st.cycle / split;
          const headX = -4.6 + 4.55 * u;
          const tailX = headX - 1.5;
          const pTail = lab.toScreen(tailX, 0);
          const pHead = lab.toScreen(headX, 0);
          drawWavepacket(ctx, pTail.x, pTail.y, pHead.x, pHead.y, 7, 10, PALETTE.cyan, 2.8);

          // Resting electron at origin
          ctx.fillStyle = PALETTE.emerald;
          ctx.beginPath();
          ctx.arc(pO.x, pO.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 11px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('e⁻', pO.x, pO.y);
        } else {
          const u = (st.cycle - split) / (1 - split);
          // Collision flash ring
          if (u < 0.35) {
            const flashAlpha = 1 - u / 0.35;
            ctx.strokeStyle = `rgba(251,191,36,${flashAlpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(pO.x, pO.y, 12 + u * 85, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Scattered photon wavepacket (fewer waves = longer wavelength!)
          const distPh = 0.4 + 3.8 * u;
          const tailPh = Math.max(0.05, distPh - 1.65);
          const p1 = lab.toScreen(tailPh * Math.cos(thRad), tailPh * Math.sin(thRad));
          const p2 = lab.toScreen(distPh * Math.cos(thRad), distPh * Math.sin(thRad));
          const stretchedWaves = clamp(7 * (st.lambda0 / lambdaPrime), 3.5, 6.8);
          drawWavepacket(ctx, p1.x, p1.y, p2.x, p2.y, stretchedWaves, 11, PALETTE.amber, 2.8);

          // Recoiling electron
          const distEl = 0.25 + 3.4 * u;
          const ex = distEl * Math.cos(phiRad);
          const ey = -distEl * Math.sin(phiRad);
          const pEl = lab.toScreen(ex, ey);
          ctx.fillStyle = PALETTE.emerald;
          ctx.beginPath();
          ctx.arc(pEl.x, pEl.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = lab.isDark ? '#0f172a' : '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 11px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('e⁻', pEl.x, pEl.y);

          if (lab.showVectors) {
            lab.drawVector(ex, ey, 1.05 * Math.cos(phiRad), -1.05 * Math.sin(phiRad), {
              color: PALETTE.emerald,
              label: 'p_e'
            });
          }
        }

        // Anodized X-ray photon source housing on far left
        lab.drawLaserHousing(-4.65, 0, 0, PALETTE.cyan, 0.92);

        lab.queueLabel(
          `Dalga Boyu Artışı: ${fmt(dLambda, 2)} pm · Elektron Tepme Açısı: ${fmt((phiRad * 180) / Math.PI, 1)}°`,
          0,
          2.68,
          { color: lab.isDark ? '#e2e8f0' : '#1e293b' }
        );
        ctx.restore();
      } else {
        // de Broglie Electron Diffraction Mode
        lab.setView(0, 0, 10.6, 'nm', 6.4);
        const pEl = Math.sqrt(2 * CONST.m_e * CONST.e * st.voltaj);
        const lambdaNm = (CONST.h / pEl) * 1e9; // nm
        const lambdaPm = lambdaNm * 1000;

        ctx.save();
        // Electron gun on left
        const pGun = lab.toScreen(-4.5, 0);
        ctx.fillStyle = lab.isDark ? '#334155' : '#475569';
        roundRectPath(ctx, pGun.x - 24, pGun.y - 20, 48, 40, 6);
        ctx.fill();
        ctx.fillStyle = PALETTE.cyan;
        ctx.font = '700 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${st.voltaj} V`, pGun.x, pGun.y);

        // Animated incoming electron plane waves from gun to crystal barrier
        const pSlit = lab.toScreen(-1.1, 0);
        const waveSpacingPx = clamp(lambdaPm * 0.28, 12, 34);
        const offsetPx = (st.t * 48) % waveSpacingPx;
        ctx.strokeStyle = lab.isDark ? 'rgba(6,182,212,0.55)' : 'rgba(8,145,178,0.55)';
        ctx.lineWidth = 2;
        for (let x = pGun.x + 30 + offsetPx; x < pSlit.x - 8; x += waveSpacingPx) {
          ctx.beginPath();
          ctx.moveTo(x, pSlit.y - 68);
          ctx.lineTo(x, pSlit.y + 68);
          ctx.stroke();
        }

        // Double-slit / crystal grating barrier at x = -1.1
        const slitGapPx = clamp(st.yarik * 95, 16, 46);
        ctx.fillStyle = lab.isDark ? '#64748b' : '#334155';
        ctx.fillRect(pSlit.x - 5, pSlit.y - 125, 10, 125 - slitGapPx - 8);
        ctx.fillRect(pSlit.x - 5, pSlit.y - slitGapPx + 8, 10, (slitGapPx - 8) * 2);
        ctx.fillRect(pSlit.x - 5, pSlit.y + slitGapPx + 8, 10, 125 - slitGapPx - 8);

        // Phosphor detector screen position
        const pScr = lab.toScreen(3.3, 0);

        // Circular diffracting wavelets reaching all the way to the detector screen
        const maxWaveR = Math.max(80, pScr.x - pSlit.x - 12);
        ctx.strokeStyle = lab.isDark ? 'rgba(16,185,129,0.28)' : 'rgba(5,150,105,0.25)';
        ctx.lineWidth = 1.5;
        for (let r = offsetPx + 12; r < maxWaveR; r += waveSpacingPx) {
          ctx.beginPath();
          ctx.arc(pSlit.x + 5, pSlit.y - slitGapPx, r, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pSlit.x + 5, pSlit.y + slitGapPx, r, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
        }

        // Phosphor detector screen & intensity curve on right
        const scrH = 240;
        ctx.fillStyle = '#071318';
        roundRectPath(ctx, pScr.x - 10, pScr.y - scrH * 0.5, 22, scrH, 4);
        ctx.fill();

        const fringeScale = (st.yarik / Math.max(0.02, lambdaNm)) * 1.05;
        // Glowing interference fringes on phosphor bar + intensity profile graph
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = -110; i <= 110; i += 2) {
          const yNorm = i / 110; // -1..1
          const phase = Math.PI * fringeScale * yNorm;
          const env = Math.exp(-2.1 * yNorm * yNorm);
          const intensity = Math.pow(Math.cos(phase), 2) * env;
          const py = pScr.y + i;
          // Phosphor glow strip
          ctx.fillStyle = `rgba(16,185,129,${clamp(intensity * 0.95, 0.03, 0.95)})`;
          ctx.fillRect(pScr.x - 8, py - 1, 18, 2.4);
          // Profile curve to the right
          const px = pScr.x + 18 + intensity * 68;
          if (i === -110) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        lab.queueLabel(
          `de Broglie Dalga Boyu: ${fmt(lambdaPm, 1)} pm · Gerilim: ${st.voltaj} V`,
          0,
          2.68,
          { color: lab.isDark ? '#e2e8f0' : '#1e293b' }
        );
        ctx.restore();
      }
    },
    measure(st) {
      const lambdaC = 2.42631;
      const meC2_keV = 510.999;
      if (st.mod === 'compton') {
        const thRad = (st.theta * Math.PI) / 180;
        const dLambda = lambdaC * (1 - Math.cos(thRad));
        const lambdaPrime = st.lambda0 + dLambda;
        const E0 = 1239.842 / st.lambda0;
        const E1 = 1239.842 / lambdaPrime;
        const Ke = E0 - E1;
        const phiDeg = (Math.atan2(1, (1 + E0 / meC2_keV) * Math.tan(thRad * 0.5)) * 180) / Math.PI;
        return {
          metrics: [
            { label: 'Dalga Boyu Kayması', value: fmt(dLambda, 2), unit: 'pm' },
            { label: 'Saçılan Dalga Boyu', value: fmt(lambdaPrime, 2), unit: 'pm' },
            { label: 'Elektron Kinetik Enerjisi', value: fmt(Ke, 2), unit: 'keV' },
            { label: 'Tepme Açısı', value: fmt(phiDeg, 1), unit: '°' }
          ],
          headers: ['Gelen (pm)', 'Açı (°)', 'Kayma (pm)', 'Saçılan (pm)', 'Elektron Enerjisi (keV)', 'Tepme (°)'],
          row: [fmt(st.lambda0, 0), fmt(st.theta, 0), fmt(dLambda, 2), fmt(lambdaPrime, 2), fmt(Ke, 2), fmt(phiDeg, 1)],
          plot: {
            title: 'Dalga Boyu Kayması – Saçılma Açısı',
            xLabel: 'Saçılma Açısı (°)',
            yLabel: 'Dalga Boyu Kayması (pm)',
            xMin: 0,
            xMax: 180,
            yMin: 0,
            yMax: 5.2,
            color: PALETTE.amber,
            curveFn: (deg) => lambdaC * (1 - Math.cos((deg * Math.PI) / 180)),
            point: { x: st.theta, y: dLambda }
          }
        };
      }
      const pEl = Math.sqrt(2 * CONST.m_e * CONST.e * st.voltaj);
      const lambdaPm = (CONST.h / pEl) * 1e12;
      const vKmS = pEl / CONST.m_e / 1000;
      return {
        metrics: [
          { label: 'de Broglie Dalga Boyu', value: fmt(lambdaPm, 1), unit: 'pm' },
          { label: 'Elektron Sürati', value: fmt(vKmS, 0), unit: 'km/s' },
          { label: 'Kinetik Enerji', value: fmt(st.voltaj, 0), unit: 'eV' },
          { label: 'Kristal Aralığı', value: fmt(st.yarik * 1000, 0), unit: 'pm' }
        ],
        headers: ['Gerilim (V)', 'Dalga Boyu (pm)', 'Elektron Sürati (km/s)', 'Aralık (pm)'],
        row: [fmt(st.voltaj, 0), fmt(lambdaPm, 1), fmt(vKmS, 0), fmt(st.yarik * 1000, 0)],
        plot: {
          title: 'de Broglie Dalga Boyu – Hızlandırıcı Gerilim',
          xLabel: 'Hızlandırıcı Gerilim (V)',
          yLabel: 'Dalga Boyu (pm)',
          xMin: 50,
          xMax: 600,
          yMin: 0,
          yMax: 190,
          color: PALETTE.emerald,
          curveFn: (v) => (CONST.h / Math.sqrt(2 * CONST.m_e * CONST.e * Math.max(10, v))) * 1e12,
          point: { x: st.voltaj, y: lambdaPm }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.12.4.7-bohr — Bohr Atom Modeli ve Emisyon Spektrumları
   * ========================================================================= */
  {
    code: 'FİZ.12.4.7-bohr',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Bohr Atom Modeli ve Emisyon Spektrumları',
    relatedCodes: ['FİZ.12.4.6', 'FİZ.12.4.7'],
    skill: 'Kuantum Düzeyleri ve Spektrum Yorumlama',
    outcome: 'Hidrojen atomundaki kesikli enerji düzeylerini, foton ve elektronla uyarma koşullarını ve üst yörüngelerden alt yörüngelere geçişte yayılan Balmer emisyon tayf çizgilerini analiz eder.',
    context: 'Bohr hidrojen atomunun foton veya hızlandırılmış elektronla uyarılması ve kesikli çizgi spektrumunun oluşumu.',
    steps: [
      'Foton Gönder modunda gelen enerjiyi 12.09 eV değerine getirerek elektronun 3. yörüngeye sıçramasını ve 2. yörüngeye inerken kırmızı Balmer-α ışığı yaymasını gözlemle.',
      'Foton enerjisini iki düzey arasında kalan bir değere (örneğin 11.40 eV) ayarlayıp fotonun soğurulmadan geçtiğini incele.',
      'Elektronla Uyar moduna geçerek aynı ara enerjiyle (11.40 eV) elektronun atomu 2. düzeye uyarabildiğini ve artan enerjiyle yoluna devam ettiğini karşılaştır.'
    ],
    misconception: 'Fotonun da tıpkı hızlandırılmış elektron gibi enerjisinin bir kısmını atoma bırakıp kalan enerjisiyle yoluna devam edebileceği sanılır. Oysa foton ya tam geçiş enerjisine eşit olduğunda bütünüyle soğurulur ya da atomu hiç uyarmadan geçer.',
    boundary: 'Tek elektronlu hidrojen atomu için Bohr modeli esas alınır; ince yapı yarılmaları ve göreli düzeltmeler ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Yörünge Elektronu' },
      { color: PALETTE.amber, label: 'Uyarma Fotonu / Elektronu' },
      { color: PALETTE.red, label: 'Yayılan Balmer Emisyon Çizgisi' }
    ],
    controls: [
      {
        id: 'uyarma',
        label: 'Uyarma Yöntemi',
        type: 'select',
        default: 'foton',
        options: [
          { value: 'foton', label: 'Foton Gönder' },
          { value: 'elektron', label: 'Elektronla Uyar' }
        ]
      },
      { id: 'enerji', label: 'Gelen Parçacık Enerjisi', min: 9.5, max: 14.2, step: 0.05, default: 12.10, unit: 'eV' }
    ],
    presets: [
      { label: 'Balmer-α Kırmızı (12.10 eV Foton)', values: { uyarma: 'foton', enerji: 12.10 } },
      { label: 'Balmer-β Camgöbeği (12.75 eV Foton)', values: { uyarma: 'foton', enerji: 12.75 } },
      { label: 'Lyman-α Morötesi (10.20 eV Foton)', values: { uyarma: 'foton', enerji: 10.20 } },
      { label: 'Soğurulmayan Ara Foton (11.40 eV)', values: { uyarma: 'foton', enerji: 11.40 } },
      { label: 'Elektron Çarpışması (12.50 eV)', values: { uyarma: 'elektron', enerji: 12.50 } },
      { label: 'İyonlaşma (14.00 eV)', values: { uyarma: 'foton', enerji: 14.00 } }
    ],
    probe: {
      question: 'Temel durumdaki (birinci yörüngedeki) bir hidrojen atomuna 11.50 eV enerjili bir foton ile 11.50 eV kinetik enerjili bir elektron ayrı ayrı gönderildiğinde ne gerçekleşir?',
      options: [
        'Her ikisi de atomu ikinci enerji düzeyine uyarır.',
        'Foton atomu uyarır, elektron etkileşmeden geçer.',
        'Foton soğurulmadan geçer; elektron atomu ikinci düzeye uyarır ve kalan kinetik enerjisiyle ayrılır.',
        'Her ikisi de atomu iyonlaştırır.'
      ],
      correct: 2,
      explanation: 'Hidrojenin birinci uyarılma enerjisi 10.20 eV, ikinci uyarılma enerjisi 12.09 eV’tur. 11.50 eV’luk foton hiçbir geçişe tam uymadığı için soğurulmaz; aynı enerjili elektron ise 10.20 eV aktararak atomu uyarır ve 1.30 eV enerjiyle uzaklaşır.'
    },
    init(st) {
      st.t = 0;
      st.angle = 0.7;
      st.cycle = 0.56; // Start right around excitation/emission so thumbnail at t=0.45s is vibrant
      st.emittedNm = 656.3;
      st.targetN = 3;
      st.absorbed = true;
      st.ionized = false;
      st.residualE = 0;
      this._evaluateExcitation(st);
    },
    _evaluateExcitation(st) {
      const E1 = BOHR_LEVELS[0].E; // -13.6057
      const ionThreshold = Math.abs(E1);
      st.ionized = false;
      st.absorbed = false;
      st.targetN = 1;
      st.residualE = 0;
      st.emittedNm = null;

      if (st.enerji >= ionThreshold - 0.04) {
        st.ionized = true;
        st.absorbed = true;
        st.targetN = 6;
        st.residualE = Math.max(0, st.enerji - ionThreshold);
        return;
      }

      if (st.uyarma === 'foton') {
        for (let i = 1; i < BOHR_LEVELS.length; i++) {
          const dE = BOHR_LEVELS[i].E - E1;
          if (Math.abs(st.enerji - dE) <= 0.075) {
            st.absorbed = true;
            st.targetN = BOHR_LEVELS[i].n;
            break;
          }
        }
      } else {
        // Electron collision excites to highest level with dE <= E_electron
        for (let i = BOHR_LEVELS.length - 1; i >= 1; i--) {
          const dE = BOHR_LEVELS[i].E - E1;
          if (st.enerji >= dE - 0.02) {
            st.absorbed = true;
            st.targetN = BOHR_LEVELS[i].n;
            st.residualE = Math.max(0, st.enerji - dE);
            break;
          }
        }
      }

      if (st.absorbed && st.targetN >= 3) {
        const dEBalmer = BOHR_LEVELS[st.targetN - 1].E - BOHR_LEVELS[1].E;
        st.emittedNm = CONST.hc_eVnm / dEBalmer;
      } else if (st.absorbed && st.targetN === 2) {
        const dELyman = BOHR_LEVELS[1].E - BOHR_LEVELS[0].E;
        st.emittedNm = CONST.hc_eVnm / dELyman;
      }
    },
    onControlChange(st) {
      this._evaluateExcitation(st);
      st.cycle = 0.08;
    },
    update(st, dt) {
      st.t += dt;
      st.cycle = (st.cycle + dt * 0.28) % 1.0;
      const activeN = st.cycle > 0.30 && st.cycle < 0.72 && st.absorbed ? st.targetN : st.cycle >= 0.72 && st.absorbed && st.targetN >= 3 ? 2 : 1;
      const speed = 3.2 / Math.sqrt(activeN);
      st.angle += speed * dt;
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      lab.setView(0, -0.15, 11.4, 'eV', 7.0);

      const atomCx = -2.45;
      const atomCy = 0.45;
      const pAtom = lab.toScreen(atomCx, atomCy);
      const orbitR = (n) => (0.36 + (n - 1) * 0.37) * lab.scale;

      // Determine current visual state along cycle
      let curN = 1;
      let emitting = false;
      let emitProg = 0;
      if (st.absorbed) {
        if (st.ionized && st.cycle >= 0.30) {
          curN = 6;
        } else if (st.cycle >= 0.30 && st.cycle < 0.62) {
          curN = st.targetN;
        } else if (st.cycle >= 0.62) {
          curN = st.targetN >= 3 ? 2 : 1;
          emitting = true;
          emitProg = (st.cycle - 0.62) / 0.38;
        }
      }

      ctx.save();
      // Draw 6 quantized Bohr orbits on left
      for (const lvl of BOHR_LEVELS) {
        const rPx = orbitR(lvl.n);
        const isActive = lvl.n === curN && !st.ionized;
        ctx.strokeStyle = isActive
          ? PALETTE.cyan
          : lab.isDark
            ? 'rgba(148,163,184,0.28)'
            : 'rgba(71,85,105,0.28)';
        ctx.lineWidth = isActive ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.arc(pAtom.x, pAtom.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        // Orbit label
        ctx.fillStyle = isActive ? PALETTE.cyan : lab.isDark ? '#94a3b8' : '#64748b';
        ctx.font = '600 10px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`n:${lvl.n}`, pAtom.x, pAtom.y - rPx - 4);
      }

      // Glowing proton nucleus
      const nucGrad = ctx.createRadialGradient(pAtom.x - 2, pAtom.y - 2, 1, pAtom.x, pAtom.y, 11);
      nucGrad.addColorStop(0, '#fca5a5');
      nucGrad.addColorStop(0.6, '#ef4444');
      nucGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = nucGrad;
      ctx.beginPath();
      ctx.arc(pAtom.x, pAtom.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', pAtom.x, pAtom.y + 0.5);

      // Orbiting (or escaping if ionized) electron
      const eR = st.ionized && st.cycle >= 0.30 ? orbitR(6) + (st.cycle - 0.30) * 95 : orbitR(curN);
      const ex = pAtom.x + Math.cos(st.angle) * eR;
      const ey = pAtom.y + Math.sin(st.angle) * eR;
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#0f172a' : '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Incoming photon or electron projectile
      if (st.cycle < 0.32 || (!st.absorbed && st.cycle < 0.65)) {
        const u = st.absorbed ? st.cycle / 0.32 : st.cycle / 0.65;
        const startX = -5.4;
        const endX = st.absorbed ? atomCx - 0.35 : 0.4;
        const curX = startX + (endX - startX) * u;
        if (st.uyarma === 'foton') {
          const p1 = lab.toScreen(curX - 0.85, atomCy);
          const p2 = lab.toScreen(curX, atomCy);
          drawWavepacket(ctx, p1.x, p1.y, p2.x, p2.y, 5, 7, PALETTE.amber, 2.4);
        } else {
          const pe = lab.toScreen(curX, atomCy);
          ctx.fillStyle = PALETTE.amber;
          ctx.beginPath();
          ctx.arc(pe.x, pe.y, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (st.uyarma === 'elektron' && st.absorbed && st.residualE > 0.05 && st.cycle < 0.72) {
        // Departing residual electron
        const u = (st.cycle - 0.32) / 0.40;
        const pe = lab.toScreen(atomCx + 0.4 + u * 2.1, atomCy - u * 0.9);
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pe.x, pe.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Emitted photon wavepacket during downward transition
      if (emitting && st.emittedNm) {
        const emColor = wavelengthToColor(st.emittedNm);
        const dist = 0.5 + emitProg * 2.4;
        const p1 = lab.toScreen(atomCx + (dist - 0.8) * 0.85, atomCy + (dist - 0.8) * 0.52);
        const p2 = lab.toScreen(atomCx + dist * 0.85, atomCy + dist * 0.52);
        drawWavepacket(ctx, p1.x, p1.y, p2.x, p2.y, 5.5, 8, emColor, 2.8);
      }

      // Right side: Nonlinear Compressed Energy Level Ladder (n=1..6 and 0 eV)
      // Guarantees monotonically narrowing quantum spacing with ZERO label overlap
      const diagL = lab.toScreen(1.45, 0).x;
      const diagR = lab.toScreen(4.15, 0).x;
      const LEVEL_NORM = {
        1: 0.00,
        2: 0.28,
        3: 0.50,
        4: 0.67,
        5: 0.80,
        6: 0.91,
        ion: 1.00
      };
      const mapLevelY = (key) => {
        const norm = LEVEL_NORM[key] ?? 0;
        return lab.toScreen(0, -1.60 + norm * 3.95).y;
      };

      // Ionization line (0 eV)
      const yIon = mapLevelY('ion');
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = PALETTE.violet;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(diagL, yIon);
      ctx.lineTo(diagR, yIon);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = lab.isDark ? '#c4b5fd' : '#6d28d9';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('İyonlaşma (0 eV)', diagR, yIon - 5);

      ctx.textBaseline = 'middle';
      for (const lvl of BOHR_LEVELS) {
        const ly = mapLevelY(lvl.n);
        const isLvlActive = lvl.n === curN;
        ctx.strokeStyle = isLvlActive ? PALETTE.cyan : lab.isDark ? '#64748b' : '#475569';
        ctx.lineWidth = isLvlActive ? 2.8 : 1.6;
        ctx.beginPath();
        ctx.moveTo(diagL, ly);
        ctx.lineTo(diagR, ly);
        ctx.stroke();

        ctx.fillStyle = isLvlActive ? (lab.isDark ? '#22d3ee' : '#0284c7') : lab.isDark ? '#cbd5e1' : '#1e293b';
        ctx.font = `${isLvlActive ? '700' : '600'} 10px "Outfit", sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(`n:${lvl.n}`, diagL - 8, ly);
        ctx.textAlign = 'left';
        ctx.fillText(`${fmt(lvl.E, 2)} eV`, diagR + 8, ly);
      }

      // Transition arrows on energy diagram
      if (st.absorbed && st.targetN > 1) {
        const y1 = mapLevelY(1);
        const yT = st.ionized ? yIon : mapLevelY(st.targetN);
        const axUp = diagL + (diagR - diagL) * 0.32;
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(axUp, y1);
        ctx.lineTo(axUp, yT + 4);
        ctx.stroke();
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.moveTo(axUp, yT);
        ctx.lineTo(axUp - 5, yT + 9);
        ctx.lineTo(axUp + 5, yT + 9);
        ctx.closePath();
        ctx.fill();

        if (!st.ionized && st.targetN >= 2) {
          const yDest = mapLevelY(st.targetN >= 3 ? 2 : 1);
          const axDn = diagL + (diagR - diagL) * 0.68;
          const emCol = wavelengthToColor(st.emittedNm || 656.3);
          ctx.strokeStyle = emCol;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(axDn, yT);
          ctx.lineTo(axDn, yDest - 4);
          ctx.stroke();
          ctx.fillStyle = emCol;
          ctx.beginPath();
          ctx.moveTo(axDn, yDest);
          ctx.lineTo(axDn - 5, yDest - 9);
          ctx.lineTo(axDn + 5, yDest - 9);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Bottom glowing Balmer Emission Spectrum Bar (380..700 nm)
      const spL = lab.toScreen(-4.9, 0).x;
      const spR = lab.toScreen(4.9, 0).x;
      const spY = lab.toScreen(0, -2.42).y;
      const spH = 32;
      ctx.fillStyle = '#070b14';
      roundRectPath(ctx, spL, spY, spR - spL, spH, 6);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#475569' : '#64748b';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (const line of BALMER_LINES) {
        const u = (line.nm - 380) / (700 - 380);
        const lx = spL + u * (spR - spL);
        const isHit = st.absorbed && !st.ionized && st.targetN === line.nFrom;
        const col = wavelengthToColor(line.nm);
        ctx.strokeStyle = wavelengthToColor(line.nm, isHit ? 0.65 : 0.22);
        ctx.lineWidth = isHit ? 11 : 5;
        ctx.beginPath();
        ctx.moveTo(lx, spY + 3);
        ctx.lineTo(lx, spY + spH - 3);
        ctx.stroke();

        ctx.strokeStyle = col;
        ctx.lineWidth = isHit ? 3.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(lx, spY + 2);
        ctx.lineTo(lx, spY + spH - 2);
        ctx.stroke();

        // High-contrast 2-line Balmer label (crisp in both Light & Dark modes, zero horizontal collision)
        if (isHit) {
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          roundRectPath(ctx, lx - 28, spY + spH + 4, 56, 28, 5);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = isHit
          ? (lab.isDark ? '#f8fafc' : '#0f172a')
          : (lab.isDark ? '#94a3b8' : '#334155');
        ctx.font = `${isHit ? '700' : '600'} 9.5px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(line.name, lx, spY + spH + 7);
        ctx.font = `${isHit ? '700' : '500'} 8.8px "JetBrains Mono", monospace`;
        ctx.fillText(`${Math.round(line.nm)} nm`, lx, spY + spH + 19);
      }

      const banner = st.ionized
        ? `İyonlaşma Gerçekleşti · Serbest Elektron Enerjisi: ${fmt(st.residualE, 2)} eV`
        : st.absorbed
          ? `Uyarma Başarılı (n:1 → n:${st.targetN})${st.emittedNm ? ` · Yayılan Işık: ${fmt(st.emittedNm, 1)} nm` : ''}`
          : 'Uyumsuz Foton Enerjisi · Atom Uyarılmadan Geçti';
      lab.queueLabel(banner, 0, 2.98, { color: st.absorbed ? PALETTE.emerald : PALETTE.red });
      ctx.restore();
    },
    measure(st) {
      const E1 = BOHR_LEVELS[0].E;
      const activeN = st.absorbed ? st.targetN : 1;
      const activeE = st.ionized ? 0 : BOHR_LEVELS[activeN - 1].E;
      return {
        metrics: [
          { label: 'Ulaşılan Yörünge', value: st.ionized ? 'İyonize' : `n:${activeN}`, unit: '' },
          { label: 'Yörünge Enerjisi', value: fmt(activeE, 2), unit: 'eV' },
          { label: 'Yayılan Dalga Boyu', value: st.emittedNm ? fmt(st.emittedNm, 1) : '—', unit: st.emittedNm ? 'nm' : '' },
          { label: 'Durum', value: st.ionized ? 'İyonlaşma' : st.absorbed ? 'Uyarıldı' : 'Soğurulmadı', unit: '' }
        ],
        headers: ['Yöntem', 'Gelen Enerji (eV)', 'Ulaşılan Düzey', 'Yayılan (nm)', 'Artan Enerji (eV)'],
        row: [
          st.uyarma === 'foton' ? 'Foton' : 'Elektron',
          fmt(st.enerji, 2),
          st.ionized ? 'İyonize' : `n:${activeN}`,
          st.emittedNm ? fmt(st.emittedNm, 1) : '—',
          fmt(st.residualE, 2)
        ],
        plot: {
          title: 'Enerji Düzeyi – Yörünge İlişkisi',
          xLabel: 'Baş Kuantum Sayısı (n)',
          yLabel: 'Enerji Düzeyi (eV)',
          xMin: 1,
          xMax: 6,
          yMin: -14.5,
          yMax: 0.5,
          color: PALETTE.cyan,
          curveFn: (n) => -13.6057 / (Math.max(1, n) * Math.max(1, n)),
          point: st.ionized ? null : { x: activeN, y: activeE }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.12.4.8-radyoaktivite — Radyoaktif Bozunma ve Yarı Ömür
   * ========================================================================= */
  {
    code: 'FİZ.12.4.8-radyoaktivite',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    title: 'Radyoaktif Bozunma ve Yarı Ömür',
    relatedCodes: ['FİZ.12.4.8', 'FİZ.12.4.7'],
    skill: 'FBAB9 • Olasılıksal Modelleme ve Grafik Yorumlama',
    outcome: 'Kararsız atom çekirdeklerinin rastgele (stokastik) bozunarak kararlı ürün çekirdeklere dönüşmesini, alfa-beta-gama ışımalarını ve yarı ömür kavramını üstel azalma eğrisi üzerinden analiz eder.',
    context: '100 kararsız izotop çekirdeğinden oluşan örneğin zamanla alfa, beta veya gama ışıması yaparak bozunması.',
    steps: [
      'Tahmin Et: Bir yarı ömür sonunda çekirdeklerin yarısı bozunduğuna göre ikinci yarı ömür sonunda tamamı biter mi?',
      'Gözle: İzotop, ışıma türü ve yarı ömür ölçeğini değiştirip 1, 2 ve 3 yarı ömür sonundaki kalan çekirdek yüzdesini eğri üzerinde oku.',
      'Açıkla: Radyoaktif bozunmanın neden doğrusal değil üstel azaldığını ve her yarı ömürde o an kalan miktarın yarısının bozunduğunu açıkla.'
    ],
    misconception: 'Bir yarı ömürde örneğin yarısı bozunduğuna göre ikinci yarı ömürde tamamının biteceği sanılır. Gerçekte her yarı ömürde o an mevcut olan kararsız çekirdeklerin yarısı bozunur; bu nedenle çekirdek sayısı üstel olarak azalır.',
    boundary: 'Çekirdek bozunması rastgele ve bağımsız olaylar olarak modellenir; sıcaklık, basınç ve kimyasal bağlar bozunma hızını etkilemez.',
    legend: [
      { color: PALETTE.violet, label: 'Kararsız Ana Çekirdek' },
      { color: PALETTE.emerald, label: 'Kararlı Ürün Çekirdek' },
      { color: PALETTE.amber, label: 'Bozunma Işıması (α / β⁻ / γ)' }
    ],
    controls: [
      {
        id: 'izotop',
        label: 'İzotop Seçimi',
        type: 'select',
        default: 'c14',
        options: [
          { value: 'c14', label: 'Karbon-14' },
          { value: 'i131', label: 'İyot-131' },
          { value: 'co60', label: 'Kobalt-60' },
          { value: 'ozel', label: 'Özel (Radyum-226)' }
        ]
      },
      {
        id: 'bozunma',
        label: 'Işıma Türü',
        type: 'select',
        default: 'beta',
        options: [
          { value: 'beta', label: 'Beta (β⁻) Işıması' },
          { value: 'alfa', label: 'Alfa (α) Işıması' },
          { value: 'gama', label: 'Gama (γ) Işıması' }
        ]
      },
      { id: 'yariOmur', label: 'Yarı Ömür Ölçeği', min: 1.5, max: 10.0, step: 0.5, default: 3.0, unit: 's' }
    ],
    presets: [
      { label: 'Karbon-14 (Yaş Tayini)', values: { izotop: 'c14', bozunma: 'beta', yariOmur: 3.0 } },
      { label: 'İyot-131 (Tıbbi İzotop)', values: { izotop: 'i131', bozunma: 'beta', yariOmur: 2.0 } },
      { label: 'Kobalt-60 (Gama Kaynağı)', values: { izotop: 'co60', bozunma: 'gama', yariOmur: 4.5 } },
      { label: 'Radyum-226 (Alfa Işıması)', values: { izotop: 'ozel', bozunma: 'alfa', yariOmur: 2.5 } }
    ],
    probe: {
      question: 'Başlangıçta 1000 kararsız çekirdek içeren bir radyoaktif örnekte 2 yarı ömür süresi geçtiğinde yaklaşık kaç kararsız çekirdek kalır?',
      options: [
        '0 çekirdek (tamamı bozunur).',
        '500 çekirdek.',
        '250 çekirdek.',
        '125 çekirdek.'
      ],
      correct: 2,
      explanation: 'İlk yarı ömür sonunda çekirdeklerin yarısı (500) kalır; ikinci yarı ömür sonunda ise kalan 500 çekirdeğin yarısı bozunarak yaklaşık 250 kararsız çekirdek kalır.'
    },
    init(st) {
      st.t = 0;
      const iso = ISOTOPE_DATA[st.izotop] || ISOTOPE_DATA.c14;
      const rand = mulberry32(iso.seed + Math.round(st.yariOmur * 17));
      st.nuclei = [];
      st.rays = [];
      const lam = Math.LN2 / Math.max(0.5, st.yariOmur);
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const u = clamp(rand(), 0.002, 0.998);
          const tDecay = -Math.log(u) / lam;
          st.nuclei.push({
            row: r,
            col: c,
            x: -3.65 + c * 0.62,
            y: 2.35 - r * 0.52,
            tDecay,
            decayed: false,
            flash: 0,
            jitter: rand() * Math.PI * 2,
            angle: rand() * Math.PI * 2
          });
        }
      }
      st.remaining = 100;
    },
    onControlChange(st, key) {
      if (key === 'izotop') {
        const iso = ISOTOPE_DATA[st.izotop];
        if (iso) st.bozunma = iso.defaultDecay;
      }
      this.init(st);
    },
    update(st, dt) {
      let rem = 0;
      for (const n of st.nuclei) {
        if (!n.decayed && st.t >= n.tDecay) {
          n.decayed = true;
          n.flash = 1.0;
          const speed = st.bozunma === 'alfa' ? 2.4 : st.bozunma === 'beta' ? 4.2 : 5.5;
          st.rays.push({
            x: n.x,
            y: n.y,
            vx: Math.cos(n.angle) * speed,
            vy: Math.sin(n.angle) * speed,
            life: 1.0,
            kind: st.bozunma
          });
        }
        if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 1.9);
        if (!n.decayed) rem++;
      }
      st.remaining = rem;

      for (const ray of st.rays) {
        ray.x += ray.vx * dt;
        ray.y += ray.vy * dt;
        ray.life -= dt * 1.35;
      }
      st.rays = st.rays.filter((r) => r.life > 0);
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const iso = ISOTOPE_DATA[st.izotop] || ISOTOPE_DATA.c14;
      lab.setView(0, 0, 11.4, 's', 6.8);

      ctx.save();
      // Specimen chamber frame (lead-lined radiation cell) around the 10x10 nuclei grid
      const pBoxTL = lab.toScreen(-4.2, 2.85);
      const pBoxBR = lab.toScreen(2.45, -2.85);
      const chGrad = ctx.createLinearGradient(pBoxTL.x, pBoxTL.y, pBoxTL.x, pBoxBR.y);
      if (lab.isDark) {
        chGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
        chGrad.addColorStop(1, 'rgba(30, 27, 75, 0.80)');
      } else {
        chGrad.addColorStop(0, 'rgba(241, 245, 249, 0.94)');
        chGrad.addColorStop(1, 'rgba(226, 232, 240, 0.92)');
      }
      ctx.fillStyle = chGrad;
      roundRectPath(ctx, pBoxTL.x, pBoxTL.y, pBoxBR.x - pBoxTL.x, pBoxBR.y - pBoxTL.y, 12);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#475569' : '#64748b';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // 100 nuclei grid with subtle radioactive glow aura on unstable parent nuclei
      for (const n of st.nuclei) {
        const wob = n.decayed ? 0 : Math.sin(st.t * 9 + n.jitter) * 0.025;
        const p = lab.toScreen(n.x + wob, n.y - wob * 0.7);
        const rad = clamp(lab.scale * 0.17, 6.5, 11.5);

        if (!n.decayed) {
          ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 1.38, 0, Math.PI * 2);
          ctx.fill();
        }

        if (n.flash > 0) {
          ctx.strokeStyle = `rgba(245,158,11,${n.flash})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad + (1 - n.flash) * 20, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (!n.decayed) {
          const grad = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, rad);
          grad.addColorStop(0, '#ddd6fe');
          grad.addColorStop(0.55, '#8b5cf6');
          grad.addColorStop(1, '#4c1d95');
          ctx.fillStyle = grad;
        } else {
          const grad = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, rad);
          grad.addColorStop(0, '#a7f3d0');
          grad.addColorStop(0.65, '#10b981');
          grad.addColorStop(1, '#065f46');
          ctx.fillStyle = grad;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Emitted radiation particles (alpha / beta / gamma)
      for (const ray of st.rays) {
        const p = lab.toScreen(ray.x, ray.y);
        const pPrev = lab.toScreen(ray.x - ray.vx * 0.14, ray.y - ray.vy * 0.14);
        if (ray.kind === 'alfa') {
          ctx.fillStyle = `rgba(245,158,11,${ray.life})`;
          ctx.beginPath();
          ctx.arc(p.x - 2, p.y - 2, 3.5, 0, Math.PI * 2);
          ctx.arc(p.x + 2.5, p.y + 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (ray.kind === 'beta') {
          ctx.strokeStyle = `rgba(6,182,212,${ray.life})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pPrev.x, pPrev.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.fillStyle = `rgba(103,232,249,${ray.life})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawWavepacket(ctx, pPrev.x, pPrev.y, p.x, p.y, 3.5, 5, `rgba(244,63,94,${ray.life})`, 2.2);
        }
      }

      // Right-hand proportion meter & isotope badge
      const panelL = lab.toScreen(2.85, 2.5).x;
      const panelT = lab.toScreen(2.85, 2.5).y;
      const panelW = lab.toScreen(5.25, 2.5).x - panelL;
      const panelH = lab.toScreen(2.85, -2.5).y - panelT;

      ctx.fillStyle = lab.isDark ? 'rgba(30,41,59,0.75)' : 'rgba(255,255,255,0.88)';
      roundRectPath(ctx, panelL, panelT, panelW, panelH, 10);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const barX = panelL + panelW * 0.16;
      const barW = panelW * 0.44;
      const barTop = panelT + 46;
      const barH = Math.max(80, panelH - 92);
      const remFrac = st.remaining / 100;

      // Decayed (daughter) portion
      ctx.fillStyle = PALETTE.emerald;
      roundRectPath(ctx, barX, barTop, barW, barH, 6);
      ctx.fill();
      // Remaining (parent) portion from bottom
      const remH = barH * remFrac;
      ctx.fillStyle = PALETTE.violet;
      ctx.fillRect(barX, barTop + (barH - remH), barW, remH);

      // 50% half-life reference tick
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(barX - 8, barTop + barH * 0.5);
      ctx.lineTo(barX + barW + 8, barTop + barH * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = lab.isDark ? '#fbbf24' : '#b45309';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('%50', barX + barW + 10, barTop + barH * 0.5);

      ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#1e293b';
      ctx.font = '700 12px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(iso.name, panelL + panelW * 0.5, panelT + 20);
      // Live Geiger-Müller activity pulse indicator
      const activity = (Math.LN2 / Math.max(0.5, st.yariOmur)) * st.remaining;
      const hasPulse = st.rays.length > 0;
      ctx.fillStyle = hasPulse ? '#f59e0b' : (lab.isDark ? '#475569' : '#94a3b8');
      ctx.beginPath();
      ctx.arc(panelL + 16, panelT + 34, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lab.isDark ? '#fbbf24' : '#b45309';
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Geiger: ${fmt(activity, 1)} /s`, panelL + 24, panelT + 37);

      ctx.textAlign = 'center';
      ctx.font = '600 11px "Outfit", sans-serif';
      ctx.fillStyle = lab.isDark ? '#a78bfa' : '#6d28d9';
      ctx.fillText(`Kalan: ${st.remaining}`, panelL + panelW * 0.5, barTop + barH + 18);
      ctx.fillStyle = lab.isDark ? '#34d399' : '#047857';
      ctx.fillText(`Ürün: ${100 - st.remaining}`, panelL + panelW * 0.5, barTop + barH + 34);

      const halfLives = st.t / Math.max(0.5, st.yariOmur);
      const decayRule = st.bozunma === 'alfa'
        ? 'Alfa (α): ΔZ = −2, ΔA = −4'
        : st.bozunma === 'beta'
          ? 'Beta (β⁻): ΔZ = +1, ΔA = 0'
          : 'Gama (γ): ΔZ = 0, ΔA = 0 (Element değişmez)';
      const transitionText = st.bozunma === iso.defaultDecay
        ? `${iso.name} → ${iso.daughter}`
        : `${iso.name} · ${decayRule}`;
      lab.queueLabel(
        `${transitionText} · Geçen Yarı Ömür: ${fmt(halfLives, 2)} · Gerçek Yarı Ömür: ${iso.realHalf}`,
        -0.5,
        3.12,
        { color: lab.isDark ? '#e2e8f0' : '#1e293b' }
      );
      ctx.restore();
    },
    measure(st) {
      const iso = ISOTOPE_DATA[st.izotop] || ISOTOPE_DATA.c14;
      const halfLives = st.t / Math.max(0.5, st.yariOmur);
      const expected = 100 * Math.pow(0.5, halfLives);
      const activity = (Math.LN2 / Math.max(0.5, st.yariOmur)) * st.remaining;
      const tMax = Number((st.yariOmur * 4).toFixed(1));
      const tPlot = clamp(st.t, 0, tMax);
      const curveFn = (tv) => 100 * Math.pow(0.5, tv / Math.max(0.5, st.yariOmur));
      return {
        metrics: [
          { label: 'Kalan Çekirdek', value: `${st.remaining}`, unit: '/ 100' },
          { label: 'Kuramsal Beklenti', value: fmt(expected, 1), unit: '' },
          { label: 'Geçen Yarı Ömür', value: fmt(halfLives, 2), unit: 'T½' },
          { label: 'Anlık Aktivite', value: fmt(activity, 1), unit: 'boz/s' }
        ],
        headers: ['İzotop', 'Süre (s)', 'Yarı Ömür Sayısı', 'Kalan Çekirdek', 'Ürün Çekirdek', 'Aktivite'],
        row: [iso.name, fmt(st.t, 1), fmt(halfLives, 2), `${st.remaining}`, `${100 - st.remaining}`, fmt(activity, 1)],
        plot: {
          title: 'Kalan Çekirdek Sayısı – Zaman',
          xLabel: 'Zaman (s)',
          yLabel: 'Kalan Çekirdek Sayısı',
          xMin: 0,
          xMax: tMax,
          yMin: 0,
          yMax: 105,
          color: PALETTE.violet,
          curveFn,
          referencePoints: [{ x: tPlot, y: st.remaining }],
          point: { x: tPlot, y: curveFn(tPlot) }
        }
      };
    }
  }
];
