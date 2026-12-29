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
import { CONST, PLANETS, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawMetalRect, drawPill, drawShadedSphere, drawStatusLED, rgbaFromHex, rrect, toneColor } from '../enrichment_helpers.js';
import { resolveDopplerVehicle, drawDopplerEnvironment, drawDopplerVehicle } from '../doppler_visuals.js';
import { resolveKeplerBody, drawKeplerOrbiter, drawSimSprite } from '../realistic_sprites.js';

const G = CONST.g || 10;

/* -------------------------------------------------------------------------
 * Shared Physics & Visual Helpers
 * ------------------------------------------------------------------------- */

const PLANET_GRAVITY = {
  dunya: { label: 'Dünya', g: G },
  ay: { label: 'Ay', g: 1.62 },
  mars: { label: 'Mars', g: PLANETS.mars.g }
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
  E: -13.6 / (n * n)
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
    misconception: 'Sarkacın periyodunu karşılaştırmak için hangi koşulları aynı tutarsın?',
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
      { label: 'Yay Sarkacı', values: { duzenek: 'yay', referans: 'acik', gezegen: 'dunya', m: 2.0, k: 40, A: 1.0 } },
      { label: 'Yay Sarkacı', values: { duzenek: 'yay', referans: 'acik', gezegen: 'ay', m: 2.0, k: 40, A: 1.0 } },
      { label: 'Basit Sarkaç', values: { duzenek: 'basit', referans: 'acik', gezegen: 'dunya', m: 2.0, L: 1.8, theta0: 30 } },
      { label: 'Basit Sarkaç', values: { duzenek: 'basit', referans: 'kapali', gezegen: 'ay', m: 2.0, L: 1.8, theta0: 30 } },
      { label: 'Büyük Açı Salınımı', values: { duzenek: 'basit', referans: 'kapali', gezegen: 'dunya', m: 2.0, L: 1.8, theta0: 70 } }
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
      explanation: 'Dünya ve Ay ayarlarında her sistemin on salınım süresini karşılaştır. Ölçümlerin tahminini destekliyor mu?'
    },
    init(st) {
      st.t = 0;
      st.oscT = 0;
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
        st.oscT = 0;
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
      st.oscT = (st.oscT || 0) + dt;
      if (st.duzenek === 'yay') {
        const w = Math.sqrt(st.k / Math.max(0.1, st.m));
        st.phase += w * dt;
        st.x = st.A * Math.cos(st.phase);
        st.v = -st.A * w * Math.sin(st.phase);
        st.history.push({ t: st.oscT, y: st.x });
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
        st.phase = st.oscT * ((2 * Math.PI) / exactPendulumPeriod(st.L, gVal, (st.theta0 * Math.PI) / 180));
        st.history.push({ t: st.oscT, y: (st.theta * 180) / Math.PI });
      }
      if (st.history.length > 140) st.history.shift();
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.0, 'm', 7.2);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const pl = PLANET_GRAVITY[st.gezegen] || PLANET_GRAVITY.dunya;
      const isSpring = st.duzenek === 'yay';
      const showRef = st.referans === 'acik';
      const period = isSpring
        ? 2 * Math.PI * Math.sqrt(Math.max(0.1, st.m) / Math.max(0.5, st.k))
        : exactPendulumPeriod(st.L, pl.g, (st.theta0 * Math.PI) / 180);

      const frame = lab.drawScienceFrame(-6.7, 3.3, 6.7, -3.25, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#050b16' : '#f1f5f9',
        dark ? '#0c1527' : '#f8fafc',
        dark ? '#030712' : '#e2e8f0',
        0.58
      );

      // Oscillator anchor position left-of-center; reference circle optional alongside; oscilloscope below-right
      const oscXW = showRef ? -2.95 : -1.55;
      let bobPx = { x: fx + fw * 0.25, y: fy + fh * 0.5 };
      let refAng = Number(st.phase) || 0;

      if (isSpring) {
        // Grounded vertical spring rig suspended from bolted ceiling gantry beam
        lab.drawLabBench(-2.58, -6.7, 0.25, { thickness: 0.36 });
        const cL = lab.toScreen(oscXW - 1.35, 2.75);
        const cR = lab.toScreen(oscXW + 1.35, 2.38);
        drawMetalRect(ctx, cL.x, cL.y, cR.x - cL.x, cR.y - cL.y, { tone: 'steel', radius: 4, rivets: true, bevel: true, shadow: 3 });
        const eqYW = 0.05;
        const ampW = clamp(st.A * 1.15, 0.45, 1.55);
        const normX = st.A > 1e-4 ? clamp((Number(st.x) || 0) / st.A, -1.1, 1.1) : 0;
        const bobYW = eqYW + normX * ampW;

        const pEq = lab.toScreen(oscXW, eqYW);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.42)' : 'rgba(51,65,85,0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pEq.x - 52, pEq.y); ctx.lineTo(pEq.x + 56, pEq.y); ctx.stroke();
        ctx.setLineDash([]);

        lab.drawSpring(oscXW, 2.38, oscXW, bobYW + 0.28, 12, 0.34, PALETTE.cyan);
        drawBrassPin(ctx, lab.toScreen(oscXW, 2.38).x, cR.y, 4.8, 'brass');

        bobPx = lab.toScreen(oscXW, bobYW);
        const benchY = lab.toScreen(0, -2.58).y;
        const mw = clamp(44 + st.m * 4.5, 46, 68);
        drawContactShadow(ctx, bobPx.x, benchY + 2, mw * 0.56, 5, clamp(0.38 - (benchY - bobPx.y) * 0.0014, 0.1, 0.38));
        const weightDrawn = drawSimSprite(ctx, 'brass_weight', bobPx.x, bobPx.y - 22, 0, { targetH: clamp(46 + st.m * 3.5, 48, 66), anchorY: 'top', shadow: true, shadowBlur: 8, shadowOffsetY: 4 });
        if (!weightDrawn) {
          drawMetalRect(ctx, bobPx.x - mw * 0.5, bobPx.y - 20, mw, 40, { tone: 'brass', dir: 'h', radius: 6, bevel: true, shadow: 4 });
        }
        const bLbl = `${fmt(st.m, 1)} kg`;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        const bW = Math.min(mw - 8, ctx.measureText(bLbl).width + 10);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(bobPx.x - bW * 0.5, bobPx.y - 8, bW, 16, 3);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bLbl, bobPx.x, bobPx.y);

        if (lab.showVectors !== false) {
          const vPx = clamp((-(Number(st.v) || 0)) * 12, -54, 54);
          const aPx = clamp(normX * 48, -48, 48);
          if (Math.abs(vPx) > 4) drawArrowPx(ctx, bobPx.x - mw * 0.5 - 12, bobPx.y, bobPx.x - mw * 0.5 - 12, bobPx.y + vPx, PALETTE.emerald, 2.8, 7.5, { outline: true });
          if (Math.abs(aPx) > 4) drawArrowPx(ctx, bobPx.x + mw * 0.5 + 12, bobPx.y, bobPx.x + mw * 0.5 + 12, bobPx.y + aPx, PALETTE.red, 2.8, 7.5, { outline: true });
        }

        if (showRef) {
          const rcPx = lab.toScreen(0.55, eqYW);
          const rPx = Math.abs(lab.toScreen(0.55, eqYW + ampW).y - rcPx.y);
          ctx.fillStyle = rgbaFromHex(PALETTE.violet, dark ? 0.08 : 0.06);
          ctx.strokeStyle = rgbaFromHex(PALETTE.violet, 0.55);
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(rcPx.x, rcPx.y, Math.max(12, rPx), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          const phX = rcPx.x + Math.sin(refAng) * rPx;
          const phY = rcPx.y - Math.cos(refAng) * rPx;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.72);
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(bobPx.x + mw * 0.5, bobPx.y); ctx.lineTo(phX, phY); ctx.stroke();
          ctx.setLineDash([]);
          drawArrowPx(ctx, rcPx.x, rcPx.y, phX, phY, PALETTE.violet, 2.2, 6.5);
          drawBrassPin(ctx, rcPx.x, rcPx.y, 3.6, 'steel');
          drawShadedSphere(ctx, phX, phY, 7.2, PALETTE.amber, { glow: 0.6 });
        }
      } else {
        // Simple pendulum with bolted pivot beam, translucent brass protractor & glowing spherical bob
        const piv = lab.toScreen(oscXW, 2.38);
        drawMetalRect(ctx, piv.x - 66, piv.y - 16, 132, 16, { tone: 'steel', radius: 4, rivets: true, bevel: true });
        const th0 = (st.theta0 * Math.PI) / 180;
        const th = Number(st.theta) || 0;
        const rodPx = clamp(102 + st.L * 54, 118, 212);
        ctx.fillStyle = rgbaFromHex(PALETTE.amber, 0.14);
        ctx.beginPath();
        ctx.moveTo(piv.x, piv.y);
        ctx.arc(piv.x, piv.y, 44, Math.PI * 0.5 - th0, Math.PI * 0.5 + th0);
        ctx.closePath(); ctx.fill();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.36)' : 'rgba(51,65,85,0.32)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(piv.x, piv.y); ctx.lineTo(piv.x, piv.y + rodPx + 14);
        ctx.arc(piv.x, piv.y, rodPx, Math.PI * 0.5 - th0, Math.PI * 0.5 + th0);
        ctx.stroke();
        ctx.setLineDash([]);

        bobPx = { x: piv.x + Math.sin(th) * rodPx, y: piv.y + Math.cos(th) * rodPx };
        ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(piv.x, piv.y); ctx.lineTo(bobPx.x, bobPx.y); ctx.stroke();
        drawBrassPin(ctx, piv.x, piv.y, 5.8, 'brass');
        const bobR = clamp(13 + st.m * 1.4, 14, 21);
        if (!drawSimSprite(ctx, 'brass_bob', bobPx.x, bobPx.y, bobR * 2.25, { shadow: true, shadowBlur: 10, shadowOffsetY: 4 })) {
          drawShadedSphere(ctx, bobPx.x, bobPx.y, bobR, '#f59e0b', { glow: 0.45, specular: 0.85 });
        }

        if (showRef && th0 > 0.04) {
          const rPx = Math.sin(th0) * rodPx;
          const rcX = piv.x, rcY = piv.y + rodPx + 36;
          const ratioT = clamp(th / th0, -1, 1);
          const angR = Math.acos(ratioT) * ((Number(st.omega) || 0) <= 0 ? 1 : -1);
          ctx.strokeStyle = rgbaFromHex(PALETTE.violet, 0.52);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(rcX, rcY, Math.max(12, rPx), 18, 0, 0, Math.PI * 2); ctx.stroke();
          const phX = rcX + Math.cos(angR) * rPx, phY = rcY + Math.sin(angR) * 18;
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.65);
          ctx.beginPath(); ctx.moveTo(bobPx.x, bobPx.y + 15); ctx.lineTo(phX, phY); ctx.stroke();
          ctx.setLineDash([]);
          drawShadedSphere(ctx, phX, phY, 5.5, PALETTE.violet, { glow: 0.55 });
        }
      }

      // Right recessed oscilloscope real-time harmonic trace + digital period LCD readout
      const sideW = clamp(fw * 0.31, 198, 250);
      const sideX = fx + fw - sideW - 14;
      drawDigitalMeter(ctx, sideX, fy + 16, sideW, 70, {
        title: `PERİYOT T (${pl.label})`,
        value: fmt(period, 2),
        unit: 's',
        sub: `f = ${fmt(1 / Math.max(0.01, period), 2)} Hz · g = ${fmt(pl.g, 2)} m/s²`,
        accent: PALETTE.cyan,
        dark,
        radius: 9
      });

      const scY = fy + 100, scH = 148;
      drawMetalRect(ctx, sideX - 3, scY - 3, sideW + 6, scH + 6, { tone: 'dark', radius: 11, rivets: true, rivetInset: 4 });
      ctx.fillStyle = '#030a12';
      rrect(ctx, sideX, scY, sideW, scH, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const gy = scY + (scH * i) / 4;
        ctx.beginPath(); ctx.moveTo(sideX + 6, gy); ctx.lineTo(sideX + sideW - 6, gy); ctx.stroke();
      }
      const hist = Array.isArray(st.history) ? st.history.slice(-110) : [];
      if (hist.length > 2) {
        const maxY = Math.max(0.05, isSpring ? st.A : (st.theta0 * Math.PI) / 180) * 1.2;
        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const px = sideX + 10 + (idx / Math.max(1, hist.length - 1)) * (sideW - 22);
          const py = scY + scH * 0.54 - (clamp(pt.y, -maxY, maxY) / maxY) * (scH * 0.36);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)'; ctx.lineWidth = 5.5; ctx.stroke();
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.stroke();
        const last = hist[hist.length - 1];
        const lx = sideX + sideW - 12;
        const ly = scY + scH * 0.54 - (clamp(last.y, -maxY, maxY) / maxY) * (scH * 0.36);
        drawShadedSphere(ctx, lx, ly, 4, '#a7f3d0', { glow: 0.9 });
      }
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6ee7b7';
      ctx.textAlign = 'left';
      ctx.fillText(isSpring ? 'UZANIM x(t) — OSİLOSKOP' : 'AÇI θ(t) — OSİLOSKOP', sideX + 10, scY + 15);

      drawPill(ctx, fx + 14, fy + 22, isSpring ? 'Yay Sarkacı' : 'Basit Sarkaç', PALETTE.cyan, dark, { align: 'left', fontSize: 10, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
    },
    measure(st) {
      const gInfo = PLANET_GRAVITY[st.gezegen] || PLANET_GRAVITY.dunya;
      if (st.duzenek === 'yay') {
        const w = Math.sqrt(st.k / Math.max(0.1, st.m));
        const T = (2 * Math.PI) / w;
        const fRest = -st.k * st.x;
        const tMod = (st.oscT || 0) % T;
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
      const tMod = (st.oscT || 0) % TExact;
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
      },
      {
        id: 'gokcismi',
        label: 'Gökcismi',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik' },
          { value: 'planet', label: 'Gezegen' },
          { value: 'satellite', label: 'Haberleşme Uydusu' },
          { value: 'comet', label: 'Kuyruklu Yıldız' }
        ]
      }
    ],
    presets: [
      { label: 'Eliptik Yörünge', values: { yildizK: 1.0, v0: 1.18, alanlar: 'acik', gokcismi: 'planet' } },
      { label: 'Dairesel Yörünge', values: { yildizK: 1.0, v0: 1.00, alanlar: 'acik', gokcismi: 'satellite' } },
      { label: 'Kuyruklu Yıldız', values: { yildizK: 1.0, v0: 1.30, alanlar: 'acik', gokcismi: 'comet' } },
      { label: 'Kaçış Yörüngesi', values: { yildizK: 1.0, v0: 1.50, alanlar: 'kapali', gokcismi: 'comet' } }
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
      st.animT = (st.animT || 0) + dt;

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
      lab.setView(-0.85, 0, 11.4, 'AB', 6.4);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const mu = 10 * st.yildizK;
      const rNow = Math.max(0.2, Math.hypot(st.x, st.y));
      const vNow = Math.hypot(st.vx, st.vy);
      const eps = 0.5 * vNow * vNow - mu / rNow;
      const hAng = st.x * st.vy - st.y * st.vx;
      const ecc = Math.sqrt(Math.max(0, 1 + (2 * eps * hAng * hAng) / Math.max(1e-4, mu * mu)));
      const orbitName = ecc < 0.06 ? 'Dairesel' : ecc < 0.99 ? 'Eliptik' : ecc < 1.03 ? 'Parabolik' : 'Hiperbolik (Kaçış)';

      const frame = lab.drawScienceFrame(-6.25, 2.98, 4.55, -2.98, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Deep-space astronomical observatory canvas with layered cosmic nebula glow & stars
      drawAtmosphere(ctx, fx, fy, fw, fh, '#02040b', '#060c1f', '#020510', 0.55);
      const neb = ctx.createRadialGradient(fx + fw * 0.35, fy + fh * 0.45, 16, fx + fw * 0.35, fy + fh * 0.45, fw * 0.55);
      neb.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
      neb.addColorStop(0.55, 'rgba(139, 92, 246, 0.07)');
      neb.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(fx, fy, fw, fh);
      for (let i = 0; i < 64; i++) {
        const sx = fx + ((i * 89 + 17) % 100) / 100 * fw;
        const sy = fy + ((i * 53 + 11) % 100) / 100 * fh;
        const tw = 0.35 + 0.55 * Math.abs(Math.sin((st.animT || st.t || 0) * 1.4 + i * 2.1));
        ctx.fillStyle = i % 9 === 0 ? `rgba(186, 230, 253, ${tw})` : i % 11 === 0 ? `rgba(254, 243, 199, ${tw})` : `rgba(248, 250, 252, ${tw * 0.8})`;
        ctx.beginPath(); ctx.arc(sx, sy, 0.65 + (i % 3) * 0.45, 0, Math.PI * 2); ctx.fill();
      }

      const pStar = lab.toScreen(0, 0);
      // Subtle polar distance range rings centered on primary focus star
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.lineWidth = 1;
      for (const rr of [1.5, 3.0, 4.5]) {
        const rp = Math.abs(lab.toScreen(rr, 0).x - pStar.x);
        ctx.beginPath(); ctx.arc(pStar.x, pStar.y, Math.max(8, rp), 0, Math.PI * 2); ctx.stroke();
      }

      // Kepler's 2nd-law equal-time swept translucent orbital wedges
      if (st.alanlar === 'acik') {
        const pal = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#22d3ee'];
        const drawWedge = (pts, col, alpha) => {
          if (!Array.isArray(pts) || pts.length < 2) return;
          ctx.fillStyle = rgbaFromHex(col, alpha);
          ctx.strokeStyle = rgbaFromHex(col, alpha + 0.25);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(pStar.x, pStar.y);
          for (const p of pts) {
            const sp = lab.toScreen(p.x, p.y);
            ctx.lineTo(sp.x, sp.y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };
        if (Array.isArray(st.wedges)) {
          st.wedges.forEach((w, i) => drawWedge(w.pts || w, pal[(w.idx ?? i) % pal.length], 0.20));
        }
        if (Array.isArray(st.curWedge)) drawWedge(st.curWedge, '#38bdf8', 0.28);
      }

      // Tapered luminous orbital trajectory trail
      const trail = Array.isArray(st.trail) ? st.trail : [];
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const u = i / trail.length;
          const a = lab.toScreen(trail[i - 1].x, trail[i - 1].y);
          const b = lab.toScreen(trail[i].x, trail[i].y);
          ctx.strokeStyle = `rgba(125, 211, 252, ${0.12 + u * 0.78})`;
          ctx.lineWidth = 1.1 + u * 2.1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // Radius position tether connecting star focus to orbiting planet
      const pPlan = lab.toScreen(st.x, st.y);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pStar.x, pStar.y); ctx.lineTo(pPlan.x, pPlan.y); ctx.stroke();
      ctx.setLineDash([]);

      // Radiant golden-white star at primary focus scaled gently by mass yildizK
      const starR = clamp(16 + st.yildizK * 6.5, 18, 32);
      const cor = ctx.createRadialGradient(pStar.x, pStar.y, starR * 0.3, pStar.x, pStar.y, starR * 2.8);
      cor.addColorStop(0, 'rgba(255, 255, 240, 0.96)');
      cor.addColorStop(0.28, 'rgba(253, 224, 71, 0.62)');
      cor.addColorStop(0.60, 'rgba(249, 115, 22, 0.20)');
      cor.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = cor;
      ctx.beginPath(); ctx.arc(pStar.x, pStar.y, starR * 2.8, 0, Math.PI * 2); ctx.fill();
      if (!drawSimSprite(ctx, 'sun_star', pStar.x, pStar.y, starR * 2.35, { shadow: false })) {
        drawShadedSphere(ctx, pStar.x, pStar.y, starR, '#fbbf24', { glow: 0.4, specular: 0.92 });
      }

      // Instantaneous velocity & gravitational pull vectors
      if (lab.showVectors !== false) {
        const vSc = 15;
        drawArrowPx(ctx, pPlan.x, pPlan.y, pPlan.x + st.vx * vSc, pPlan.y - st.vy * vSc, PALETTE.emerald, 2.5, 7.5, { outline: true });
        const gLen = clamp((mu / (rNow * rNow)) * 14, 18, 62);
        const gx = -st.x / rNow, gy = -st.y / rNow;
        drawArrowPx(ctx, pPlan.x, pPlan.y, pPlan.x + gx * gLen, pPlan.y - gy * gLen, PALETTE.amber, 2.4, 7, { outline: true });
      }

      // Photorealistic orbiting celestial body (planet, communications satellite, or comet)
      const bodyKind = resolveKeplerBody(st.gokcismi, ecc, 'planet');
      drawKeplerOrbiter(ctx, {
        x: pPlan.x,
        y: pPlan.y,
        starX: pStar.x,
        starY: pStar.y,
        vx: st.vx,
        vy: -st.vy,
        kind: bodyKind,
        size: bodyKind === 'satellite' ? 34 : 28,
        t: st.t || 0,
        speedRatio: vNow / 2.5,
        distRatio: rNow / 2.2
      });

      // Right observatory dark LCD telemetry gauges
      const mW = 132;
      drawDigitalMeter(ctx, fx + fw - mW - 14, fy + 14, mW, 56, { title: 'YÖRÜNGE HIZI v', value: fmt(vNow, 2), unit: 'br/s', accent: PALETTE.emerald, dark: true, radius: 8 });
      drawDigitalMeter(ctx, fx + fw - mW - 14, fy + 78, mW, 56, { title: 'ODAK UZAKLIĞI r', value: fmt(rNow, 2), unit: 'AB', sub: `e = ${fmt(ecc, 2)} (${orbitName})`, accent: PALETTE.cyan, dark: true, radius: 8 });
      drawPill(ctx, fx + 14, fy + 22, `Yıldız M = ${fmt(st.yildizK, 1)} M☉ · v₀ = ${fmt(st.v0, 2)} v_d · ${orbitName}`, PALETTE.amber, true, { align: 'left', fontSize: 10.1, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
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
        id: 'arac',
        label: 'Kaynak Aracı',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik (Hıza Göre)' },
          { value: 'ambulans', label: '112 Ambulans' },
          { value: 'jet', label: 'Süpersonik Jet' }
        ],
        visibleWhen: (st) => st.mod === 'ses'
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
        label: 'Gökada Hızı',
        min: -0.30,
        max: 0.35,
        step: 0.02,
        default: 0.14,
        unit: 'c',
        visibleWhen: (st) => st.mod === 'isik'
      }
    ],
    presets: [
      { label: '112 Ambulans Sireni', values: { mod: 'ses', arac: 'ambulans', vSes: 90, f0: 600 } },
      { label: 'Ses Altı Jet', values: { mod: 'ses', arac: 'jet', vSes: 200, f0: 440 } },
      { label: 'Ses Duvarı', values: { mod: 'ses', arac: 'jet', vSes: 343, f0: 440 } },
      { label: 'Ses Üstü Mach Konisi', values: { mod: 'ses', arac: 'jet', vSes: 480, f0: 440 } },
      { label: 'Uzaklaşan Gökada', values: { mod: 'isik', beta: 0.18 } },
      { label: 'Yaklaşan Gökada', values: { mod: 'isik', beta: -0.16 } }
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
      st.animT = (st.animT || 0) + dt;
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
      lab.setView(0, 0, 14.0, 'm', 6.8);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const cAir = CONST.c_sound_air || 343;

      const frame = lab.drawScienceFrame(-6.7, 3.12, 6.7, -3.05, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      if (st.mod === 'ses') {
        const mach = st.vSes / cAir;
        const isSupersonic = mach >= 1.0;
        const fFront = mach < 0.99 ? st.f0 / (1 - mach) : null;
        const fBack = st.f0 / (1 + mach);

        const midY = lab.toScreen(0, 0).y;
        const vehicleKind = resolveDopplerVehicle(st.arac, st.vSes);
        drawDopplerEnvironment(ctx, fx, fy, fw, fh, midY, vehicleKind, isSupersonic, dark, st.animT || st.t || 0);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.22)';
        ctx.beginPath(); ctx.moveTo(fx, midY); ctx.lineTo(fx + fw, midY); ctx.stroke();
        ctx.setLineDash([]);

        // Concentric Doppler acoustic wavefront rings (soft outer glow + sharp crest)
        const rings = Array.isArray(st.rings) ? st.rings : [];
        const sc = lab.scale;
        const animT = st.animT || st.t || 0;
        for (const rg of rings) {
          const pr = lab.toScreen(rg.x, rg.y);
          const rPx = Math.max(2, rg.r * sc);
          const alpha = clamp(1 - rg.r / 9.2, 0.08, 0.88);
          const lg = ctx.createLinearGradient(pr.x - rPx, pr.y, pr.x + rPx, pr.y);
          lg.addColorStop(0, rgbaFromHex(PALETTE.red, alpha));
          lg.addColorStop(0.5, rgbaFromHex(PALETTE.cyan, alpha * 0.82));
          lg.addColorStop(1, rgbaFromHex('#38bdf8', alpha));
          ctx.strokeStyle = lg;
          ctx.lineWidth = 5.2;
          ctx.globalAlpha = 0.22;
          ctx.beginPath(); ctx.arc(pr.x, pr.y, rPx, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineWidth = isSupersonic ? 2.0 : 2.2;
          ctx.beginPath(); ctx.arc(pr.x, pr.y, rPx, 0, Math.PI * 2); ctx.stroke();
        }

        // Supersonic luminous Mach shockwave cone + Prandtl-Glauert vapor cone + μ arc
        const pSrc = lab.toScreen(st.srcX, 0);
        if (isSupersonic) {
          const sinMu = clamp(1 / mach, 0.2, 1);
          const halfAng = Math.asin(sinMu);
          const coneLen = fw * 0.85;
          const xTip = pSrc.x + 14;
          const xEnd = xTip - Math.cos(halfAng) * coneLen;
          const yTop = pSrc.y - Math.sin(halfAng) * coneLen;
          const yBot = pSrc.y + Math.sin(halfAng) * coneLen;

          const cGrad = ctx.createLinearGradient(xTip, pSrc.y, xEnd, pSrc.y);
          cGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
          cGrad.addColorStop(0.32, 'rgba(248, 113, 113, 0.14)');
          cGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = cGrad;
          ctx.beginPath(); ctx.moveTo(xEnd, yTop); ctx.lineTo(xTip, pSrc.y); ctx.lineTo(xEnd, yBot); ctx.closePath(); ctx.fill();

          ctx.save();
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 12;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.40)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(xEnd, yTop); ctx.lineTo(xTip, pSrc.y); ctx.lineTo(xEnd, yBot);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();

          const arcR = 46;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(xTip, pSrc.y, arcR, Math.PI - halfAng, Math.PI); ctx.stroke();
          ctx.fillStyle = dark ? '#fef08a' : '#b45309';
          ctx.font = '700 10.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`μ = ${fmt((halfAng * 180) / Math.PI, 1)}°`, xTip - arcR - 6, pSrc.y - 10);
        }

        // Wavelength dimension brackets (λ_arka vs λ_ön)
        const lamRear = (cAir + st.vSes) / Math.max(100, st.f0);
        const lamFront = !isSupersonic ? (cAir - st.vSes) / Math.max(100, st.f0) : 0;
        const brY = midY + 46;
        const drawLamBracket = (x1, x2, col, txt) => {
          if (x2 - x1 < 20) return;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x1, brY - 4); ctx.lineTo(x1, brY + 4);
          ctx.moveTo(x1, brY); ctx.lineTo(x2, brY);
          ctx.moveTo(x2, brY - 4); ctx.lineTo(x2, brY + 4);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(txt, (x1 + x2) * 0.5, brY + 14);
        };
        const baseStepPx = clamp(0.24 * (440 / Math.max(200, st.f0)), 0.14, 0.34) * 2.6 * sc;
        if (pSrc.x - fx > 120) {
          const rSpan = clamp(baseStepPx * (1 + mach), 28, Math.max(30, pSrc.x - fx - 90));
          drawLamBracket(pSrc.x - 26 - rSpan, pSrc.x - 26, dark ? '#fca5a5' : '#dc2626', `λ_arka = ${fmt(lamRear, 2)} m`);
        }
        if (!isSupersonic && fx + fw - pSrc.x > 120) {
          const fSpan = clamp(baseStepPx * Math.max(0.22, 1 - mach), 22, Math.max(24, fx + fw - pSrc.x - 90));
          drawLamBracket(pSrc.x + 26, pSrc.x + 26 + fSpan, dark ? '#7dd3fc' : '#0284c7', `λ_ön = ${fmt(lamFront, 2)} m`);
        }

        // Studio condenser microphones (left rear & right front observers) with arrival pulses
        const drawMic = (px, lbl, col) => {
          const hit = rings.some((rg) => Math.abs(Math.abs(lab.toScreen(rg.x, rg.y).x - px) - rg.r * sc) < 7);
          if (hit) {
            ctx.strokeStyle = rgbaFromHex(col, 0.58);
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(px, midY - 4, 17, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = rgbaFromHex(col, 0.22);
            ctx.beginPath(); ctx.arc(px, midY - 4, 25, 0, Math.PI * 2); ctx.stroke();
          }
          const micDrawn = drawSimSprite(ctx, 'condenser_mic', px, midY + 48, 0, {
            targetH: 64,
            anchorY: 'bottom',
            shadow: true,
            shadowBlur: 8,
            shadowOffsetY: 3
          });
          if (!micDrawn) {
            ctx.strokeStyle = dark ? '#64748b' : '#475569';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(px, midY + 12); ctx.lineTo(px, midY + 40); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(px - 10, midY + 46); ctx.lineTo(px, midY + 38); ctx.lineTo(px + 10, midY + 46); ctx.stroke();
            rrect(ctx, px - 4.5, midY - 2, 9, 14, 4);
            ctx.fillStyle = '#334155'; ctx.fill();
            drawShadedSphere(ctx, px, midY - 4, 8, col, { glow: 0.65 });
          }
          drawPill(ctx, px, midY + 62, lbl, col, dark, { fontSize: 9.2, height: 18, padX: 6 });
        };
        drawMic(fx + 44, 'Arka Gözlemci', PALETTE.red);
        drawMic(fx + fw - 44, 'Ön Gözlemci', PALETTE.cyan);

        // Ultra-realistic 112 Ambulance or 5th-Gen Supersonic Fighter Jet sprite
        drawDopplerVehicle(ctx, pSrc.x, pSrc.y, vehicleKind, mach, st.vSes, animT);

        // Bottom twin-channel live oscilloscope comparing rear vs front perceived waves
        const oscH = 44;
        const oscY = fy + fh - oscH - 10;
        const oscW = (fw - 38) * 0.5;
        const drawOsc = (ox, col, fRatio, lbl, shock) => {
          rrect(ctx, ox, oscY, oscW, oscH, 7);
          ctx.fillStyle = dark ? 'rgba(4, 12, 24, 0.86)' : 'rgba(15, 23, 42, 0.86)';
          ctx.fill();
          ctx.strokeStyle = rgbaFromHex(col, 0.5);
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = '700 8.8px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(lbl, ox + 8, oscY + 12);
          const cyO = oscY + 29;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const u = i / 72;
            let y;
            if (shock) {
              const p = ((u * 3 - animT * 1.4) % 1 + 1) % 1;
              y = cyO - Math.exp(-Math.pow((p - 0.5) * 18, 2)) * 10 * Math.cos((p - 0.5) * 32);
            } else {
              y = cyO + Math.sin(u * Math.PI * 2 * clamp(2.6 * fRatio, 1.1, 10) - animT * 9) * 9.5;
            }
            if (i === 0) ctx.moveTo(ox + 8 + u * (oscW - 16), y);
            else ctx.lineTo(ox + 8 + u * (oscW - 16), y);
          }
          ctx.stroke();
        };
        drawOsc(fx + 14, '#f87171', fBack / Math.max(100, st.f0), `ARKA DALGA · ${fmt(fBack, 0)} Hz`, false);
        drawOsc(fx + 24 + oscW, '#38bdf8', fFront ? fFront / Math.max(100, st.f0) : 4, fFront ? `ÖN DALGA · ${fmt(fFront, 0)} Hz` : 'ÖN · ŞOK DALGASI (MACH ≥ 1)', !fFront);

        const mW = 128;
        drawDigitalMeter(ctx, fx + 14, fy + 12, mW, 54, { title: 'ARKA (DÜŞÜK f)', value: fmt(fBack, 0), unit: 'Hz', accent: PALETTE.red, dark, radius: 8 });
        drawDigitalMeter(ctx, fx + fw * 0.5 - mW * 0.5, fy + 12, mW, 54, { title: 'MACH SAYISI', value: fmt(mach, 2) + ' M', unit: '', sub: isSupersonic ? 'SONİK PATLAMA!' : `v = ${fmt(st.vSes, 0)} m/s`, accent: isSupersonic ? PALETTE.amber : PALETTE.emerald, dark, radius: 8 });
        drawDigitalMeter(ctx, fx + fw - mW - 14, fy + 12, mW, 54, { title: 'ÖN (YÜKSEK f)', value: fFront ? fmt(fFront, 0) : 'ŞOK', unit: fFront ? 'Hz' : '', accent: PALETTE.cyan, dark, radius: 8 });
      } else {
        // Relativistic optical Doppler shift & Balmer galaxy spectroscope
        const beta = clamp(Number(st.beta) || 0, -0.45, 0.55);
        const factor = Math.sqrt((1 + beta) / (1 - beta));
        const z = factor - 1;
        const isRed = beta > 0.005;
        const isBlue = beta < -0.005;
        const tint = isRed ? '#ef4444' : isBlue ? '#38bdf8' : '#e2e8f0';
        const animT = st.animT || st.t || 0;

        drawAtmosphere(ctx, fx, fy, fw, fh, '#02040a', '#060c1f', '#020612', 0.58);
        const neb = ctx.createRadialGradient(fx + fw * 0.62, fy + fh * 0.28, 12, fx + fw * 0.62, fy + fh * 0.28, fw * 0.48);
        neb.addColorStop(0, rgbaFromHex(tint, 0.14));
        neb.addColorStop(0.55, 'rgba(30, 58, 138, 0.10)');
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.fillRect(fx, fy, fw, fh * 0.55);

        for (let i = 0; i < 64; i++) {
          ctx.fillStyle = `rgba(248, 250, 252, ${0.24 + (i % 5) * 0.15})`;
          ctx.beginPath();
          ctx.arc(fx + ((i * 79 + 13) % 100) / 100 * fw, fy + ((i * 47 + 9) % 52) / 100 * fh, 0.65 + (i % 3) * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }

        const gy = fy + fh * 0.28;
        const telX = fx + 54;
        const gx = fx + fw * 0.56 + beta * 145;

        // Animated light wave traveling from galaxy to observatory telescope (stretches red / compresses blue)
        const waveStart = gx - 58;
        const waveEnd = telX + 26;
        if (waveStart > waveEnd + 20) {
          ctx.save();
          ctx.strokeStyle = rgbaFromHex(tint, 0.85);
          ctx.shadowColor = tint;
          ctx.shadowBlur = 8;
          ctx.lineWidth = 2.0;
          const kVis = clamp(0.11 / factor, 0.055, 0.20);
          ctx.beginPath();
          for (let px = waveEnd; px <= waveStart; px += 2) {
            const env = Math.sin(((px - waveEnd) / (waveStart - waveEnd)) * Math.PI);
            const py = gy + Math.sin(px * kVis + animT * 8.5) * 9.5 * env;
            if (px === waveEnd) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Photorealistic Optical Observatory Telescope Dome on left
        const domeDrawn = drawSimSprite(ctx, 'observatory_dome', telX, gy + 22, 54, {
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 10,
          shadowOffsetY: 4
        });
        if (!domeDrawn) {
          ctx.save();
          ctx.translate(telX, gy);
          ctx.fillStyle = '#1e293b';
          rrect(ctx, -22, 6, 44, 16, 4); ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath(); ctx.arc(0, 6, 20, Math.PI, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(24, -8); ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath(); ctx.arc(24, -8, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        drawPill(ctx, telX, gy + 34, 'Gözlemevi', PALETTE.cyan, true, { fontSize: 9.2, height: 18, padX: 7 });

        // Glowing spiral galaxy shifting away/toward telescope
        const gg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 72);
        gg.addColorStop(0, '#ffffff');
        gg.addColorStop(0.24, rgbaFromHex(tint, 0.82));
        gg.addColorStop(0.62, rgbaFromHex(tint, 0.22));
        gg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.ellipse(gx, gy, 72, 30, -0.22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgbaFromHex(tint, 0.72);
        ctx.lineWidth = 2.2;
        for (const arm of [0, Math.PI]) {
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) {
            const a = arm + i * 0.22 + animT * 0.4;
            const rr = i * 2.15;
            const sx = gx + Math.cos(a) * rr, sy = gy + Math.sin(a) * rr * 0.38;
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        if (Math.abs(beta) > 0.01) {
          drawArrowPx(ctx, gx, gy - 28, gx + beta * 175, gy - 28, tint, 2.8, 8, { outline: true });
        }

        // Dual laboratory vs observed Doppler-shifted emission spectrum bars + continuous rainbow scale
        const spX = fx + 44, spW = fw - 88, spH = 32;
        const yLab = fy + fh * 0.54, yObs = fy + fh * 0.76;
        const nmToX = (nm) => spX + clamp((nm - 360) / (780 - 360), 0, 1) * spW;

        const rbY = yLab + spH + 10;
        const rbGrad = ctx.createLinearGradient(spX, rbY, spX + spW, rbY);
        rbGrad.addColorStop(0.05, 'rgba(139,92,246,0.35)');
        rbGrad.addColorStop(0.24, 'rgba(59,130,246,0.35)');
        rbGrad.addColorStop(0.45, 'rgba(16,185,129,0.35)');
        rbGrad.addColorStop(0.65, 'rgba(234,179,8,0.35)');
        rbGrad.addColorStop(0.88, 'rgba(239,68,68,0.38)');
        ctx.fillStyle = rbGrad;
        rrect(ctx, spX, rbY, spW, 5, 2.5); ctx.fill();

        const drawSpecBar = (y, lbl, mult, showNames) => {
          drawMetalRect(ctx, spX - 3, y - 3, spW + 6, spH + 6, { tone: 'dark', radius: 6 });
          ctx.fillStyle = '#03060c';
          rrect(ctx, spX, y, spW, spH, 4); ctx.fill();
          ctx.font = '700 9.6px "Outfit", sans-serif';
          ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'left';
          ctx.fillText(lbl, spX, y - 8);
          for (const ln of BALMER_LINES) {
            const nm = ln.nm * mult;
            if (nm < 360 || nm > 780) continue;
            const lx = nmToX(nm);
            ctx.fillStyle = wavelengthToColor(nm, 0.38);
            ctx.fillRect(lx - 4.5, y, 9, spH);
            ctx.fillStyle = wavelengthToColor(nm, 1);
            ctx.fillRect(lx - 1.5, y, 3, spH);
            if (showNames && ln.name) {
              ctx.fillStyle = '#e2e8f0';
              ctx.font = '700 8.5px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillText(ln.name, lx, y + 11);
            }
          }
        };
        drawSpecBar(yLab, 'Durgun Laboratuvar Tayfı (Hidrojen Balmer)', 1, true);
        drawSpecBar(yObs, `Gözlenen Gökada Tayfı (${isRed ? 'Kırmızıya Kayma' : isBlue ? 'Maviye Kayma' : 'Kayma Yok'} · z = ${z >= 0 ? '+' : ''}${fmt(z, 3)})`, factor, false);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const nm of [400, 450, 500, 550, 600, 650, 700, 750]) {
          const tx = nmToX(nm);
          ctx.fillRect(tx - 0.5, yObs + spH + 4, 1, 4);
          ctx.fillText(`${nm} nm`, tx, yObs + spH + 16);
        }

        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = rgbaFromHex(tint, 0.72);
        ctx.lineWidth = 1.35;
        for (const ln of BALMER_LINES) {
          const nm2 = ln.nm * factor;
          if (nm2 >= 360 && nm2 <= 780) {
            ctx.beginPath(); ctx.moveTo(nmToX(ln.nm), yLab + spH + 2); ctx.lineTo(nmToX(nm2), yObs - 2); ctx.stroke();
          }
        }
        ctx.setLineDash([]);

        drawDigitalMeter(ctx, fx + fw - 166, fy + 14, 152, 56, { title: 'KAYMA ORANI z', value: (z >= 0 ? '+' : '') + fmt(z, 3), unit: '', sub: `v = ${beta >= 0 ? '+' : ''}${fmt(beta, 2)} c`, accent: tint, dark: true, radius: 8 });
      }

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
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
          title: 'Gözlenen Hidrojen Dalga Boyu – Gökada Hızı',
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
      { label: 'Compton 75°', values: { mod: 'compton', lambda0: 50, theta: 75 } },
      { label: 'Compton 90°', values: { mod: 'compton', lambda0: 40, theta: 90 } },
      { label: 'Compton 165°', values: { mod: 'compton', lambda0: 30, theta: 165 } },
      { label: 'de Broglie', values: { mod: 'debroglie', voltaj: 150, yarik: 0.25 } },
      { label: 'de Broglie', values: { mod: 'debroglie', voltaj: 500, yarik: 0.25 } }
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
      st.cycle = (st.cycle + dt * 0.42) % 1.0;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.0, '', 6.8);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const cyc = Number(st.cycle) || 0;

      const frame = lab.drawScienceFrame(-6.7, 3.12, 6.7, -3.05, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();
      drawAtmosphere(ctx, fx, fy, fw, fh, '#020612', '#081022', '#030712', 0.56);

      if (st.mod === 'compton') {
        const lambdaC = 2.4263; // pm
        const thRad = (st.theta * Math.PI) / 180;
        const dLam = lambdaC * (1 - Math.cos(thRad));
        const lamOut = st.lambda0 + dLam;
        const tanPhi = Math.sin(thRad) > 1e-4 ? 1 / ((1 + lambdaC / st.lambda0) * Math.tan(thRad * 0.5)) : 0;
        const phiRad = Math.atan(Math.max(0, tanPhi));
        const phiDeg = (phiRad * 180) / Math.PI;

        const cx = fx + fw * 0.44;
        const cy = fy + fh * 0.54;

        // Translucent precision scattering goniometer protractor ring
        const gR = 86;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(cx, cy, gR, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, gR * 0.58, 0, Math.PI * 2); ctx.stroke();
        for (let d = 0; d < 360; d += 30) {
          const r = (d * Math.PI) / 180;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(r) * (gR - 6), cy + Math.sin(r) * (gR - 6));
          ctx.lineTo(cx + Math.cos(r) * gR, cy + Math.sin(r) * gR);
          ctx.stroke();
        }
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
        ctx.beginPath(); ctx.moveTo(fx + 86, cy); ctx.lineTo(fx + fw - 38, cy); ctx.stroke();
        ctx.setLineDash([]);

        // Shaded scattering angle θ wedge & recoil angle φ wedge
        ctx.fillStyle = 'rgba(251, 146, 60, 0.20)';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 46, -thRad, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 40, 0, phiRad); ctx.closePath(); ctx.fill();

        // Left armored X-ray collimator emitter housing
        const gunX = fx + 26;
        drawMetalRect(ctx, gunX, cy - 22, 62, 44, { tone: 'anodized', radius: 6, rivets: true, bevel: true });
        drawMetalRect(ctx, gunX + 60, cy - 11, 16, 22, { tone: 'brass', radius: 2 });
        drawStatusLED(ctx, gunX + 12, cy - 12, 3.2, '#a78bfa', true, true);
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ddd6fe'; ctx.textAlign = 'center';
        ctx.fillText('X-IŞINI', gunX + 31, cy + 4);

        // Phase-synced incoming X-ray photon -> impact flash -> scattered photon + recoiling electron
        const tHit = 0.36;
        const lenIn = cx - (gunX + 80);
        if (cyc < tHit) {
          const u = cyc / tHit;
          const headX = gunX + 84 + u * lenIn;
          const tailX = Math.max(gunX + 78, headX - 78);
          drawWavepacket(ctx, tailX, cy, headX, cy, 7.5, 9, '#c084fc', 3.0);
          drawShadedSphere(ctx, cx, cy, 9.5, '#38bdf8', { glow: 0.75 });
        } else {
          const u = (cyc - tHit) / (1 - tHit);
          const distP = 24 + u * 185;
          const distTail = Math.max(4, distP - 84);
          const sx1 = cx + Math.cos(-thRad) * distTail, sy1 = cy + Math.sin(-thRad) * distTail;
          const sx2 = cx + Math.cos(-thRad) * distP, sy2 = cy + Math.sin(-thRad) * distP;
          drawWavepacket(ctx, sx1, sy1, sx2, sy2, 5.2, 9.5, '#fb923c', 3.0);

          // Recoiling electron wake trail + shaded glowing cyan sphere
          const distE = u * 162;
          const ex = cx + Math.cos(phiRad) * distE, ey = cy + Math.sin(phiRad) * distE;
          const eg = ctx.createLinearGradient(cx, cy, ex, ey);
          eg.addColorStop(0, 'rgba(56, 189, 248, 0)');
          eg.addColorStop(1, 'rgba(56, 189, 248, 0.85)');
          ctx.strokeStyle = eg;
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
          drawShadedSphere(ctx, ex, ey, 8.8, '#38bdf8', { glow: 0.9 });

          const fl = clamp(1 - u * 4.2, 0, 1);
          if (fl > 0.02) {
            const fg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38 * fl);
            fg.addColorStop(0, `rgba(255,255,255,${fl})`);
            fg.addColorStop(0.5, `rgba(192,132,252,${fl * 0.75})`);
            fg.addColorStop(1, 'rgba(192,132,252,0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, 38 * fl), 0, Math.PI * 2); ctx.fill();
          }
          drawPill(ctx, cx + 88, cy - Math.sin(thRad) * 62 - 14, `Saçılan Foton (θ=${fmt(st.theta, 0)}°)`, '#fb923c', true, { fontSize: 9.2, height: 18, padX: 6 });
          drawPill(ctx, cx + 82, cy + Math.sin(phiRad) * 58 + 18, `Elektron e⁻ (φ=${fmt(phiDeg, 1)}°)`, PALETTE.cyan, true, { fontSize: 9.2, height: 18, padX: 6 });
        }

        drawDigitalMeter(ctx, fx + fw - 172, fy + 14, 158, 60, { title: 'SAÇILAN λ′', value: fmt(lamOut, 2), unit: 'pm', sub: `Gelen λ₀ = ${fmt(st.lambda0, 0)} pm`, accent: '#fb923c', dark: true, radius: 9 });
        drawDigitalMeter(ctx, fx + fw - 172, fy + 82, 158, 56, { title: 'DALGA BOYU FARKI Δλ', value: '+' + fmt(dLam, 2), unit: 'pm', accent: '#c084fc', dark: true, radius: 9 });
        drawPill(ctx, fx + 14, fy + 22, 'Compton Saçılması', '#c084fc', true, { align: 'left', fontSize: 10.2, height: 22, dot: true });
      } else {
        // de Broglie electron double-slit diffraction chamber
        const V = Math.max(10, Number(st.voltaj) || 150);
        const lamPm = 1226.4 / Math.sqrt(V); // h / sqrt(2 m e V) in pm
        const dNm = Math.max(0.1, Number(st.yarik) || 0.25);
        const ratio = clamp((lamPm * 0.001) / dNm, 0.12, 1.4);

        const gunX = fx + 28;
        const slitX = fx + fw * 0.42;
        const scrX = fx + fw * 0.77;
        const midY = fy + fh * 0.54;
        const slitGap = clamp(24 + dNm * 62, 28, 62);

        // Electron accelerator gun housing
        drawMetalRect(ctx, gunX, midY - 28, 72, 56, { tone: 'anodized', radius: 7, rivets: true, bevel: true });
        const filG = ctx.createRadialGradient(gunX + 18, midY, 1, gunX + 18, midY, 16);
        filG.addColorStop(0, '#fef08a'); filG.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = filG;
        ctx.beginPath(); ctx.arc(gunX + 18, midY, 16, 0, Math.PI * 2); ctx.fill();
        drawMetalRect(ctx, gunX + 70, midY - 14, 14, 28, { tone: 'brass', radius: 2 });

        // Coherent plane de Broglie wavefronts arriving at crystal slit barrier
        const waveStep = clamp(12 + lamPm * 0.14, 12, 32);
        const off = (cyc * waveStep * 5) % waveStep;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.58)';
        ctx.lineWidth = 2;
        for (let wx = gunX + 92 + off; wx < slitX - 6; wx += waveStep) {
          ctx.beginPath(); ctx.moveTo(wx, midY - 68); ctx.lineTo(wx, midY + 68); ctx.stroke();
        }

        // Secondary cylindrical interference arcs emanating from upper & lower crystal slits
        ctx.save();
        ctx.beginPath(); ctx.rect(slitX, fy + 44, scrX - slitX, fh - 60); ctx.clip();
        for (const sy of [midY - slitGap * 0.5, midY + slitGap * 0.5]) {
          for (let r = off + 4; r < scrX - slitX + 60; r += waveStep) {
            ctx.strokeStyle = `rgba(52, 211, 153, ${clamp(0.45 - r / 360, 0.06, 0.45)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(slitX, sy, Math.max(2, r), -Math.PI * 0.46, Math.PI * 0.46); ctx.stroke();
          }
        }
        ctx.restore();

        // Metallic double-slit diffraction grating plates
        drawMetalRect(ctx, slitX - 5, fy + 50, 10, (midY - slitGap * 0.5 - 6) - (fy + 50), { tone: 'steel', radius: 2 });
        drawMetalRect(ctx, slitX - 5, midY - slitGap * 0.5 + 6, 10, slitGap - 12, { tone: 'steel', radius: 2 });
        drawMetalRect(ctx, slitX - 5, midY + slitGap * 0.5 + 6, 10, (fy + fh - 18) - (midY + slitGap * 0.5 + 6), { tone: 'steel', radius: 2 });

        // Glowing phosphor detector screen + plotted cos²(β)·sinc²(α) intensity envelope
        const scrTop = fy + 56, scrBot = fy + fh - 22, scrH = scrBot - scrTop;
        ctx.fillStyle = '#03120c';
        ctx.fillRect(scrX, scrTop, 16, scrH);
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const y = scrTop + (scrH * i) / 140;
          const dy = (y - midY) / (scrH * 0.5);
          const beta = (dy * Math.PI * 3.8) / ratio;
          const alpha = beta * 0.24;
          const sinc = Math.abs(alpha) < 1e-4 ? 1 : Math.sin(alpha) / alpha;
          const I = Math.pow(Math.cos(beta) * sinc, 2);
          ctx.fillStyle = `rgba(52, 211, 153, ${clamp(I * 0.96, 0.03, 0.96)})`;
          ctx.fillRect(scrX, y, 16, scrH / 138 + 0.8);
          const px = scrX + 24 + I * (fw * 0.14);
          if (i === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        drawDigitalMeter(ctx, fx + fw - 166, fy + 14, 152, 56, { title: 'de BROGLIE λ', value: fmt(lamPm, 1), unit: 'pm', sub: `V = ${fmt(V, 0)} V · d = ${fmt(dNm, 2)} nm`, accent: PALETTE.emerald, dark: true, radius: 8 });
        drawPill(ctx, fx + 14, fy + 22, 'de Broglie Madde Dalgası', PALETTE.emerald, true, { align: 'left', fontSize: 10.2, height: 22, dot: true });
      }

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
    },
    measure(st) {
      const lambdaC = 2.42631;
      const meC2_keV = 510.999;
      if (st.mod === 'compton') {
        const thRad = (st.theta * Math.PI) / 180;
        const dLambda = lambdaC * (1 - Math.cos(thRad));
        const lambdaPrime = st.lambda0 + dLambda;
        const E0 = CONST.hc_eVnm / st.lambda0;
        const E1 = CONST.hc_eVnm / lambdaPrime;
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
      { label: 'Balmer-α Kırmızı', values: { uyarma: 'foton', enerji: 12.10 } },
      { label: 'Balmer-β Camgöbeği', values: { uyarma: 'foton', enerji: 12.75 } },
      { label: 'Lyman-α Morötesi', values: { uyarma: 'foton', enerji: 10.20 } },
      { label: 'Soğurulmayan Ara Foton', values: { uyarma: 'foton', enerji: 11.40 } },
      { label: 'Elektron Çarpışması', values: { uyarma: 'elektron', enerji: 12.50 } },
      { label: 'İyonlaşma', values: { uyarma: 'foton', enerji: 14.00 } }
    ],
    probe: {
      question: 'Temel durumdaki (birinci yörüngedeki) bir hidrojen atomuna 11,50 eV enerjili bir foton ile 11,50 eV kinetik enerjili bir elektron ayrı ayrı gönderildiğinde ne gerçekleşir?',
      options: [
        'Her ikisi de atomu ikinci enerji düzeyine uyarır.',
        'Foton atomu uyarır, elektron etkileşmeden geçer.',
        'Foton soğurulmadan geçer; elektron atomu ikinci düzeye uyarır ve kalan kinetik enerjisiyle ayrılır.',
        'Her ikisi de atomu iyonlaştırır.'
      ],
      correct: 2,
      explanation: 'Hidrojenin birinci uyarılma enerjisi 10,20 eV, ikinci uyarılma enerjisi 12,09 eV’tur. 11,50 eV’luk foton hiçbir geçişe tam uymadığı için soğurulmaz; aynı enerjili elektron ise 10,20 eV aktararak atomu uyarır ve 1,30 eV enerjiyle uzaklaşır.'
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
      st.cycle = (st.cycle + dt * 0.28) % 1.0;
      const activeN = st.cycle > 0.30 && st.cycle < 0.72 && st.absorbed ? st.targetN : st.cycle >= 0.72 && st.absorbed && st.targetN >= 3 ? 2 : 1;
      const speed = 3.2 / Math.sqrt(activeN);
      st.angle += speed * dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.4, '', 7.0);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const cyc = Number(st.cycle) || 0;
      const ang = Number(st.angle) || 0;

      const frame = lab.drawScienceFrame(-6.8, 3.18, 6.8, -3.12, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();
      drawAtmosphere(ctx, fx, fy, fw, fh, '#020510', '#070f23', '#030612', 0.58);

      // Left: Concentric quantized Bohr hydrogen atom chamber (n = 1..6)
      const atomX = fx + fw * 0.30;
      const atomY = fy + fh * 0.45;
      const maxR = Math.min(fw * 0.21, fh * 0.34);
      const orbitR = (n) => 18 + ((n - 1) / 5) * (maxR - 18);

      const inExcited = cyc > 0.30 && cyc < 0.72 && st.absorbed;
      const inEmitted = cyc >= 0.72 && st.absorbed;
      const curN = st.ionized && cyc > 0.30 ? 7 : inExcited ? st.targetN : (inEmitted && st.targetN >= 3 ? 2 : 1);

      for (let n = 1; n <= 6; n++) {
        const r = orbitR(n);
        const active = n === curN;
        ctx.strokeStyle = active ? 'rgba(56, 189, 248, 0.92)' : 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = active ? 2.2 : 1.1;
        if (!active) ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(atomX, atomY, r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = active ? '#7dd3fc' : 'rgba(148,163,184,0.58)';
        ctx.textAlign = 'center';
        ctx.fillText(`n=${n}`, atomX, atomY - r - 2.5);
      }

      // Radiant hydrogen proton nucleus glow
      const ng = ctx.createRadialGradient(atomX, atomY, 1, atomX, atomY, 18);
      ng.addColorStop(0, '#fecaca'); ng.addColorStop(0.45, '#ef4444'); ng.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = ng;
      ctx.beginPath(); ctx.arc(atomX, atomY, 18, 0, Math.PI * 2); ctx.fill();
      drawShadedSphere(ctx, atomX, atomY, 7.5, '#ef4444', { glow: 0.4 });
      ctx.font = '800 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText('+', atomX, atomY + 3);

      // Incoming exciting photon wavepacket / electron beam
      if (cyc <= 0.32) {
        const u = cyc / 0.30;
        const headX = fx + 18 + u * (atomX - orbitR(1) - (fx + 18));
        if (st.uyarma === 'foton') {
          drawWavepacket(ctx, Math.max(fx + 8, headX - 58), atomY, headX, atomY, 6, 7.5, '#fbbf24', 2.6);
        } else {
          drawShadedSphere(ctx, headX, atomY, 5.5, '#22d3ee', { glow: 0.85 });
        }
      } else if (!st.absorbed) {
        const u = (cyc - 0.30) / 0.70;
        const headX = atomX + u * (maxR + 44);
        if (st.uyarma === 'foton') {
          drawWavepacket(ctx, headX - 52, atomY, headX, atomY, 6, 7, 'rgba(251,191,36,0.48)', 2.0);
        } else {
          drawShadedSphere(ctx, headX, atomY, 4.8, '#22d3ee', { glow: 0.45 });
        }
      }

      // Orbiting atomic electron + glowing circular arc wake (or ionized escaping trajectory)
      if (curN <= 6) {
        const er = orbitR(curN);
        const ex = atomX + Math.cos(ang) * er;
        const ey = atomY + Math.sin(ang) * er;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(atomX, atomY, er, ang - 0.9, ang); ctx.stroke();
        drawShadedSphere(ctx, ex, ey, 6.2, '#38bdf8', { glow: 0.9 });
      } else {
        const u = clamp((cyc - 0.30) / 0.70, 0, 1);
        const ex = atomX + (26 + u * (maxR + 40)) * Math.cos(-0.65);
        const ey = atomY + (26 + u * (maxR + 40)) * Math.sin(-0.65);
        drawShadedSphere(ctx, ex, ey, 6.2, '#f43f5e', { glow: 0.95 });
      }

      // Emitted Balmer/Lyman photon wavepacket departing during de-excitation
      if (inEmitted && st.emittedNm) {
        const u = (cyc - 0.72) / 0.28;
        const col = wavelengthToColor(st.emittedNm, 1);
        const d1 = orbitR(2) + u * 54;
        const d2 = d1 + 58;
        drawWavepacket(ctx, atomX + d1 * 0.82, atomY - d1 * 0.56, atomX + d2 * 0.82, atomY - d2 * 0.56, 5.5, 7.5, col, 2.8);
      }

      // Right: Calibrated Grotrian energy-level ladder (-13.6 eV to 0 eV)
      const ladX = fx + fw * 0.58;
      const ladW = fw * 0.36;
      const ladTop = fy + 48;
      const ladBot = fy + fh * 0.74;
      drawCard(ctx, ladX - 10, ladTop - 22, ladW + 20, ladBot - ladTop + 36, true, { title: 'Hidrojen Enerji Düzeyleri (eV)', accent: PALETTE.cyan, radius: 10 });
      const eToY = (eVal) => ladTop + 14 + ((-eVal) / 14.0) * (ladBot - ladTop - 16);

      // Ionization continuum dashed boundary (E = 0)
      const y0 = eToY(0);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.beginPath(); ctx.moveTo(ladX + 26, y0); ctx.lineTo(ladX + ladW - 46, y0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fda4af'; ctx.textAlign = 'right'; ctx.fillText('0.00', ladX + ladW - 4, y0 + 3);

      for (const lv of BOHR_LEVELS) {
        const ly = eToY(lv.E);
        const isHit = st.absorbed && lv.n === st.targetN;
        ctx.strokeStyle = isHit ? '#38bdf8' : 'rgba(203, 213, 225, 0.52)';
        ctx.lineWidth = isHit ? 2.4 : 1.3;
        ctx.beginPath(); ctx.moveTo(ladX + 26, ly); ctx.lineTo(ladX + ladW - 46, ly); ctx.stroke();
        ctx.fillStyle = isHit ? '#7dd3fc' : '#94a3b8';
        ctx.textAlign = 'left'; ctx.fillText(`n=${lv.n}`, ladX, ly + 3);
        ctx.textAlign = 'right'; ctx.fillText(fmt(lv.E, 2), ladX + ladW - 4, ly + 3);
      }
      if (st.absorbed) {
        const yFrom = eToY(BOHR_LEVELS[0].E);
        const yTo = st.ionized ? y0 - 8 : eToY(BOHR_LEVELS[st.targetN - 1].E);
        drawArrowPx(ctx, ladX + ladW * 0.38, yFrom, ladX + ladW * 0.38, yTo, '#fbbf24', 2.4, 7);
        if (!st.ionized && st.targetN >= 2 && st.emittedNm) {
          const yEnd = eToY(BOHR_LEVELS[st.targetN >= 3 ? 1 : 0].E);
          drawArrowPx(ctx, ladX + ladW * 0.58, yTo, ladX + ladW * 0.58, yEnd, wavelengthToColor(st.emittedNm, 1), 2.5, 7);
        }
      }

      // Bottom beveled dark Balmer visible emission spectrum strip
      const spX = fx + 24, spW = fw - 48, spY = fy + fh - 48, spH = 28;
      drawMetalRect(ctx, spX - 3, spY - 3, spW + 6, spH + 6, { tone: 'dark', radius: 6 });
      ctx.fillStyle = '#02040a';
      rrect(ctx, spX, spY, spW, spH, 4); ctx.fill();
      for (const ln of BALMER_LINES) {
        const lx = spX + ((ln.nm - 380) / (700 - 380)) * spW;
        const active = st.emittedNm && Math.abs(st.emittedNm - ln.nm) < 4;
        ctx.fillStyle = wavelengthToColor(ln.nm, active ? 0.52 : 0.22);
        ctx.fillRect(lx - (active ? 8 : 4), spY, active ? 16 : 8, spH);
        ctx.fillStyle = wavelengthToColor(ln.nm, active ? 1 : 0.72);
        ctx.fillRect(lx - (active ? 2.2 : 1.2), spY, active ? 4.4 : 2.4, spH);
        ctx.font = active ? '700 8.8px "JetBrains Mono", monospace' : '500 8px "JetBrains Mono", monospace';
        ctx.fillStyle = active ? '#ffffff' : '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText(`${ln.name} (${fmt(ln.nm, 0)} nm)`, lx, spY - 5);
      }

      const hdr = st.ionized
        ? `İYONLAŞMA! (E ≥ 13.6 eV · Artan ${fmt(st.residualE, 2)} eV)`
        : st.absorbed
          ? `Uyarıldı: n=1 → n=${st.targetN}${st.emittedNm ? ` · Emisyon λ = ${fmt(st.emittedNm, 1)} nm` : ''}`
          : `Uyarma Yok (${fmt(st.enerji, 2)} eV · Foton enerjisi tam eşleşmeli)`;
      drawPill(ctx, fx + 14, fy + 22, hdr, st.ionized ? PALETTE.red : st.absorbed ? PALETTE.emerald : PALETTE.amber, true, { align: 'left', fontSize: 10, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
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
          curveFn: (n) => -13.6 / (Math.max(1, n) * Math.max(1, n)),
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
    outcome: 'Kararsız atom çekirdeklerinin rastgele (stokastik) bozunarak ürün çekirdeklere dönüşmesini, alfa-beta-gama ışımalarını ve yarı ömür kavramını üstel azalma eğrisi üzerinden analiz eder.',
    context: '100 kararsız izotop çekirdeğinden oluşan örneğin zamanla alfa, beta veya gama ışıması yaparak bozunması.',
    steps: [
      'Tahmin Et: Bir yarı ömür sonunda çekirdeklerin yarısı bozunduğuna göre ikinci yarı ömür sonunda tamamı biter mi?',
      'Gözle: İzotop, ışıma türü ve yarı ömür ölçeğini değiştirip 1, 2 ve 3 yarı ömür sonundaki kalan çekirdek yüzdesini eğri üzerinde oku.',
      'Açıkla: Radyoaktif bozunmanın neden doğrusal değil üstel azaldığını ve her yarı ömürde o an kalan miktarın yarısının bozunduğunu açıkla.'
    ],
    misconception: 'Bir yarı ömürde örneğin yarısı bozunduğuna göre ikinci yarı ömürde tamamının biteceği sanılır. Gerçekte her yarı ömürde o an mevcut olan kararsız çekirdeklerin yarısı bozunur; bu nedenle çekirdek sayısı üstel olarak azalır.',
    boundary: 'Işıma seçimi tek bir geçişteki değişimi gösterir. Seçili izotopun gerçek bozunma zincirinden bağımsızdır. Çekirdek bozunması rastgele ve bağımsız olaylar olarak modellenir; sıcaklık, basınç ve kimyasal bağlar bozunma hızını etkilemez. Ekrandaki zaman ölçeklenmiş model saniyesidir (gerçek yarı ömürler: C-14: 5730 yıl, I-131: 8 gün, Co-60: 5,27 yıl, Ra-226: 1600 yıl).',
    legend: [
      { color: PALETTE.violet, label: 'Kararsız Ana Çekirdek' },
      { color: PALETTE.emerald, label: 'Ürün Çekirdek' },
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
        label: 'Bağımsız geçiş örneği (ΔA, ΔZ)',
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
      { label: 'Karbon-14', values: { izotop: 'c14', bozunma: 'beta', yariOmur: 3.0 } },
      { label: 'İyot-131', values: { izotop: 'i131', bozunma: 'beta', yariOmur: 2.0 } },
      { label: 'Kobalt-60', values: { izotop: 'co60', bozunma: 'gama', yariOmur: 4.5 } },
      { label: 'Radyum-226', values: { izotop: 'ozel', bozunma: 'alfa', yariOmur: 2.5 } }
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
      // The comparison control describes a single transition, independent of the sample.
      st.emissions = st.izotop === 'co60' ? ['beta', 'gama'] : [iso.defaultDecay];
      const rand = mulberry32(iso.seed + Math.round(st.yariOmur * 17));
      st.nuclei = [];
      st.rays = [];
      st.finished = false;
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
      if (key === 'bozunma') return;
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
          for (const [i, kind] of st.emissions.entries()) {
            const speed = kind === 'alfa' ? 2.4 : kind === 'beta' ? 4.2 : 5.5;
            const angle = n.angle + i * 2.4;
            st.rays.push({
              x: n.x, y: n.y, row: n.row, col: n.col,
              vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
              life: 1, kind
            });
          }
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
      st.finished = rem === 0 && !st.rays.length && st.nuclei.every(n => n.flash <= 0);
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.0, '', 6.8);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const iso = ISOTOPE_DATA[st.izotop] || ISOTOPE_DATA.c14;
      const parentCol = PALETTE.violet;
      const nuclei = Array.isArray(st.nuclei) ? st.nuclei : [];
      const rays = Array.isArray(st.rays) ? st.rays : [];
      const rem = Number(st.remaining ?? 100);
      const halfLives = (Number(st.t) || 0) / Math.max(0.5, st.yariOmur);

      const frame = lab.drawScienceFrame(-6.7, 3.12, 6.7, -3.05, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();
      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#060c18' : '#e2e8f0',
        dark ? '#0f172a' : '#f1f5f9',
        dark ? '#030712' : '#cbd5e1',
        0.58
      );

      // Armored lead-lined sample counting well enclosing the 10x10 isotope lattice
      const wellTL = lab.toScreen(-4.35, 2.82);
      const wellBR = lab.toScreen(2.65, -2.78);
      const wellW = wellBR.x - wellTL.x;
      const wellH = wellBR.y - wellTL.y;
      drawMetalRect(ctx, wellTL.x - 7, wellTL.y - 7, wellW + 14, wellH + 14, { tone: 'anodized', radius: 13, rivets: true, rivetInset: 5, shadow: 6 });
      ctx.save();
      rrect(ctx, wellTL.x, wellTL.y, wellW, wellH, 9);
      ctx.fillStyle = '#050a14';
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        const gx = wellTL.x + (wellW * i) / 10;
        const gy = wellTL.y + (wellH * i) / 10;
        ctx.beginPath(); ctx.moveTo(gx, wellTL.y); ctx.lineTo(gx, wellTL.y + wellH);
        ctx.moveTo(wellTL.x, gy); ctx.lineTo(wellTL.x + wellW, gy); ctx.stroke();
      }

      let anyFlash = false;
      for (const n of nuclei) {
        const sp = lab.toScreen(n.x, n.y);
        const jx = n.decayed ? 0 : Math.sin((st.t || 0) * 6.5 + n.jitter) * 1.15;
        const jy = n.decayed ? 0 : Math.cos((st.t || 0) * 5.8 + n.jitter * 1.4) * 1.15;
        if (n.flash > 0.03) {
          anyFlash = true;
          const fg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 18 * n.flash);
          fg.addColorStop(0, `rgba(255,255,255,${n.flash})`);
          fg.addColorStop(0.5, rgbaFromHex(parentCol, n.flash * 0.72));
          fg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, Math.max(2, 18 * n.flash), 0, Math.PI * 2); ctx.fill();
        }
        if (!n.decayed) {
          drawShadedSphere(ctx, sp.x + jx, sp.y + jy, 7.2, parentCol, { glow: 0.34, specular: 0.78 });
        } else {
          drawShadedSphere(ctx, sp.x, sp.y, 6.0, '#475569', { glow: 0, specular: 0.35 });
        }
      }

      // Escaping ionizing radiation particles (α heavy amber orbs, β⁻ crisp cyan streaks, γ violet rays)
      for (const ray of rays) {
        const sp = lab.toScreen(ray.x, ray.y);
        const a = clamp(ray.life, 0, 1);
        const spTail = lab.toScreen(ray.x - ray.vx * 0.14, ray.y - ray.vy * 0.14);
        const rCol = ray.kind === 'alfa' ? '#fbbf24' : ray.kind === 'beta' ? '#38bdf8' : '#c084fc';
        ctx.strokeStyle = rgbaFromHex(rCol, a * 0.85);
        ctx.lineWidth = ray.kind === 'alfa' ? 3.4 : 2.0;
        ctx.beginPath(); ctx.moveTo(spTail.x, spTail.y); ctx.lineTo(sp.x, sp.y); ctx.stroke();
        drawShadedSphere(ctx, sp.x, sp.y, ray.kind === 'alfa' ? 4.4 : 3.0, rCol, { glow: a * 0.9 });
      }
      ctx.restore();

      // Right recessed Geiger-Müller studio counter deck
      const deckW = clamp(fx + fw - (wellBR.x + 26), 178, 232);
      const deckX = fx + fw - deckW - 14;
      const meterHeight = clamp((fh - 150) / 2, 46, 69);
      drawDigitalMeter(ctx, deckX, fy + 10, deckW, meterHeight, {
        title: 'KALAN ANA ÇEKİRDEK SAYISI',
        value: `${rem}`,
        unit: '/ 100',
        sub: `${iso.name} (${iso.realHalf})`,
        accent: parentCol,
        dark,
        ledOn: anyFlash || rem > 0,
        radius: 9
      });
      drawDigitalMeter(ctx, deckX, fy + 18 + meterHeight, deckW, meterHeight, {
        title: 'GEÇEN YARI ÖMÜR',
        value: fmt(halfLives, 2),
        unit: 'T₁/₂',
        sub: `t = ${fmt(st.t || 0, 1)} s · T₁/₂ = ${fmt(st.yariOmur, 1)} s`,
        accent: PALETTE.emerald,
        dark,
        radius: 9
      });

      // Parent vs daughter stacked composition card
      const compactCard = fh < 320;
      const cY = fy + 26 + meterHeight * 2;
      const cardH = Math.max(76, Math.min(114, fy + fh - 38 - cY));
      drawCard(ctx, deckX, cY, deckW, cardH, dark, { title: 'Çekirdek Dağılımı', accent: parentCol, radius: 10 });
      const barX = deckX + 12, barW = deckW - 24, barY = cY + (compactCard ? 30 : 46), barH = compactCard ? 14 : 18;
      const pFrac = clamp(rem / 100, 0, 1);
      ctx.save();
      rrect(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      ctx.fillStyle = parentCol;
      ctx.fillRect(barX, barY, barW * pFrac, barH);
      ctx.fillStyle = '#475569';
      ctx.fillRect(barX + barW * pFrac, barY, barW * (1 - pFrac), barH);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(barX, barY, barW, barH * 0.4);
      ctx.restore();
      ctx.font = `600 ${compactCard ? 8.6 : 9.6}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = toneColor(parentCol, dark);
      const yAna = Math.min(cY + cardH - 22, barY + (compactCard ? 25 : 34));
      const yUrun = Math.min(cY + cardH - 8, yAna + (compactCard ? 13 : 17));
      ctx.fillText(`● Ana: %${rem}`, barX, yAna, barW);
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.fillText(`● Ürün (${iso.daughter.split(' ')[0]}): %${100 - rem}`, barX, yUrun, barW);
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      const kindLbl = st.izotop === 'co60' ? 'Örneklem · β⁻ ardından γ'
        : iso.defaultDecay === 'alfa' ? 'Örneklem · Alfa (α · ⁴He)' : 'Örneklem · Beta (β⁻ · e⁻)';
      drawPill(ctx, deckX + deckW * 0.5, fy + fh - 16, kindLbl, parentCol, dark, { fontSize: compactCard ? 8.8 : 9.6, height: 20, dot: true, maxWidth: deckW });

      // Seçili geçiş modeli (st.bozunma): örneklem rays'ten bağımsız görsel karşılaştırma
      const selMode = st.bozunma === 'alfa' || st.bozunma === 'gama' ? st.bozunma : 'beta';
      const modeCol = selMode === 'alfa' ? '#fbbf24' : selMode === 'beta' ? '#38bdf8' : '#c084fc';
      const modeEq = selMode === 'alfa'
        ? 'X → Y(A−4, Z−2) + α(⁴He)'
        : selMode === 'beta'
          ? 'X → Y(A, Z+1) + β⁻(e⁻)'
          : 'X* → X(A, Z) + γ';
      const modeDelta = selMode === 'alfa' ? 'ΔA = −4 · ΔZ = −2' : selMode === 'beta' ? 'ΔA = 0 · ΔZ = +1' : 'ΔA = 0 · ΔZ = 0';
      const miniH = compactCard ? 36 : 42;
      const miniY = fy + fh - 28 - miniH;
      const miniX = deckX + 4;
      const miniW = deckW - 8;
      if (miniY > cY + cardH + 2) {
        ctx.save();
        rrect(ctx, miniX, miniY, miniW, miniH, 8);
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(241,245,249,0.95)';
        ctx.fill();
        ctx.strokeStyle = rgbaFromHex(modeCol, 0.55);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = '700 8.8px "JetBrains Mono", monospace';
        ctx.fillStyle = modeCol;
        ctx.textAlign = 'left';
        ctx.fillText(`Model: ${modeEq}`, miniX + 8, miniY + 14, miniW - 16);
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.font = '600 8.4px "JetBrains Mono", monospace';
        ctx.fillText(modeDelta, miniX + 8, miniY + 28, miniW - 34);
        const px = miniX + miniW - 18, py = miniY + 24;
        if (selMode === 'alfa') {
          drawShadedSphere(ctx, px, py, 5.2, modeCol, { glow: 0.7 });
        } else if (selMode === 'beta') {
          drawShadedSphere(ctx, px, py, 3.6, modeCol, { glow: 0.75 });
          ctx.strokeStyle = modeCol; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(px - 10, py); ctx.lineTo(px, py); ctx.stroke();
        } else {
          ctx.strokeStyle = modeCol; ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i <= 14; i++) {
            const u = i / 14;
            const wx = px - 12 + u * 20;
            const wy = py + Math.sin(u * Math.PI * 3) * 3.5;
            if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
      const isoList = ['c14', 'i131', 'co60', 'ozel'];
      const isoIdx = Math.max(0, isoList.indexOf(st.izotop));
      lab.registerScrubHandle(
        'rad_iso',
        -3.4,
        -2.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : isoIdx;
          st.izotop = isoList[clamp(Math.round(base + dxPx / 48), 0, isoList.length - 1)];
          this.onControlChange(st, 'izotop');
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ İzotop seç', getValue: () => isoIdx }
      );
      lab.registerScrubHandle(
        'rad_half',
        2.4,
        -2.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.yariOmur;
          st.yariOmur = clamp(Math.round((base + dxPx / 22) * 2) / 2, 1.5, 10);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Yarı ömür T½', getValue: () => st.yariOmur }
      );
    },
    measure(st) {
      const iso = ISOTOPE_DATA[st.izotop] || ISOTOPE_DATA.c14;
      const [emission, deltaA, deltaZ] = st.bozunma === 'alfa' ? ['α', -4, -2]
        : st.bozunma === 'gama' ? ['γ', 0, 0] : ['β⁻', 0, 1];
      const halfLives = st.t / Math.max(0.5, st.yariOmur);
      const expected = 100 * Math.pow(0.5, halfLives);
      const activity = (Math.LN2 / Math.max(0.5, st.yariOmur)) * st.remaining;
      const tMax = Math.max(st.yariOmur * 4, st.t);
      const tPlot = clamp(st.t, 0, tMax);
      const curveFn = (tv) => 100 * Math.pow(0.5, tv / Math.max(0.5, st.yariOmur));
      return {
        metrics: [
          { label: 'Kalan Çekirdek', value: `${st.remaining}`, unit: '/ 100' },
          { label: 'Bağımsız geçiş', value: emission, unit: '' },
          { label: 'Kütle Sayısı ΔA', value: String(deltaA), unit: '' },
          { label: 'Atom Numarası ΔZ', value: deltaZ > 0 ? '+1' : String(deltaZ), unit: '' },
          { label: 'Kuramsal Beklenti', value: fmt(expected, 1), unit: '' },
          { label: 'Geçen Yarı Ömür', value: fmt(halfLives, 2), unit: 'T½' },
          { label: 'Anlık Aktivite', value: fmt(activity, 1), unit: 'boz/model-s' }
        ],
        headers: ['İzotop', 'Süre (model-s)', 'Yarı Ömür Sayısı', 'Kalan Çekirdek', 'Ürün Çekirdek', 'Aktivite (boz/model-s)', 'Bağımsız geçiş', 'ΔA', 'ΔZ'],
        row: [iso.name, fmt(st.t, 1), fmt(halfLives, 2), `${st.remaining}`, `${100 - st.remaining}`, fmt(activity, 1), emission, String(deltaA), String(deltaZ)],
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
