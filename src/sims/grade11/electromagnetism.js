/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Elektrik ve Manyetizma Simülasyonları
 * FİZ.11.2.1, FİZ.11.2.2, FİZ.11.2.5, FİZ.11.2.9 (3B WebGL), FİZ.11.2.13
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, rk4Step } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addFieldRotorStand3D } from '../../core/rigs3d_g11.js';
import { addBench, addBindingPostPair, addContactAO, addInstrumentDisplay, addJumperCable, addLabPowerSupply, customMat, pbrMat } from '../../core/rigs3d_helpers.js';

/* ============================================================================
 * PhET-Grade Laboratory Apparatus & Glowing Field Helpers (Grade 11 E&M)
 * ============================================================================ */

function idealTransformer(st) {
  const ratio = st.Ns / st.Np;
  const Vs = st.Vp * ratio;
  const RL = st.lesson === 'advanced' ? st.RL : 60;
  const Is = Vs / RL;
  return { ratio, Vs, Is, Ip: Is * ratio, P: Vs * Is };
}

function drawMagnetPoleShoe(lab, wx, wy, wWorld, hWorld, pole, benchY) {
  const bottom = wy - hWorld / 2;
  const footY = benchY + 0.12;
  lab.drawBlock(wx, (bottom + footY) / 2, wWorld * 0.57, bottom - footY, { color: '#526a7a' });
  lab.drawBlock(wx, footY, wWorld * 1.12, 0.24, { color: '#334b5d' });
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const pw = wWorld * lab.scale;
  const ph = hWorld * lab.scale;
  const x0 = p.x - pw * 0.5;
  const y0 = p.y - ph * 0.5;
  const isN = pole === 'N';

  ctx.save();
  // Soft drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(x0 + 4, y0 + 5, pw, ph, 6);
  ctx.fill();

  // Brushed metallic crimson (N) or cobalt (S) enamel body
  const grad = ctx.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
  if (isN) {
    grad.addColorStop(0, '#f87171');
    grad.addColorStop(0.28, '#dc2626');
    grad.addColorStop(0.65, '#b91c1c');
    grad.addColorStop(1, '#7f1d1d');
  } else {
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.28, '#2563eb');
    grad.addColorStop(0.65, '#1d4ed8');
    grad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x0, y0, pw, ph, 6);
  ctx.fill();

  // Brushed metallic micro-grain horizontal sheen
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, y0, pw, ph, 6);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let y = y0 + 4; y < y0 + ph; y += 5) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + pw, y);
    ctx.stroke();
  }
  // Vertical metallic specular band
  const spec = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  spec.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
  spec.addColorStop(0.75, 'rgba(0, 0, 0, 0.05)');
  spec.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = spec;
  ctx.fillRect(x0, y0, pw, ph);
  ctx.restore();

  // Subtle 3D chamfered bevel rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x0 + 0.8, y0 + 0.8, pw - 1.6, ph - 1.6, 5.5);
  ctx.stroke();

  // Etched bold pole letter with subtle shadow
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.40)';
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1.5;
  ctx.shadowBlur = 1.5;
  ctx.fillText(pole, p.x, p.y + 0.5);
  ctx.restore();
}

function drawGlowingElectricStreamlines(lab, charges, animT = 0, opts = {}) {
  const ctx = lab.ctx;
  const active = charges.filter((ch) => Math.abs(ch.q) > 0.05);
  if (!active.length) return;

  const evalE = (wx, wy) => {
    let ex = 0, ey = 0;
    for (const ch of active) {
      const dx = wx - ch.x;
      const dy = wy - ch.y;
      const r2 = Math.max(0.04, dx * dx + dy * dy);
      const r = Math.sqrt(r2);
      const mag = ch.q / r2;
      ex += mag * (dx / r);
      ey += mag * (dy / r);
    }
    return { ex, ey };
  };

  const boundsX = opts.boundsX || 5.6;
  const boundsY = opts.boundsY || 3.2;
  const linesPerCharge = opts.linesPerCharge || 8;
  const hasPos = active.some((c) => c.q > 0);
  const seeds = active.filter((c) => (hasPos ? c.q > 0 : c.q < 0));

  ctx.save();
  for (const seed of seeds) {
    const dirSign = seed.q > 0 ? 1 : -1;
    for (let k = 0; k < linesPerCharge; k++) {
      const a = (k / linesPerCharge) * Math.PI * 2 + 0.22;
      let wx = seed.x + Math.cos(a) * 0.32;
      let wy = seed.y + Math.sin(a) * 0.32;
      const pts = [{ x: wx, y: wy }];
      const step = 0.14;

      for (let s = 0; s < 58; s++) {
        const f1 = evalE(wx, wy);
        const m1 = Math.hypot(f1.ex, f1.ey);
        if (m1 < 1e-4) break;
        const mx = wx + dirSign * (f1.ex / m1) * step * 0.5;
        const my = wy + dirSign * (f1.ey / m1) * step * 0.5;
        const f2 = evalE(mx, my);
        const m2 = Math.hypot(f2.ex, f2.ey);
        if (m2 < 1e-4) break;

        wx += dirSign * (f2.ex / m2) * step;
        wy += dirSign * (f2.ey / m2) * step;
        pts.push({ x: wx, y: wy });

        if (Math.abs(wx) > boundsX || Math.abs(wy) > boundsY) break;
        let hitSink = false;
        for (const ch of active) {
          if (ch !== seed && Math.hypot(wx - ch.x, wy - ch.y) < 0.30) {
            hitSink = true;
            break;
          }
        }
        if (hitSink) break;
      }

      if (pts.length < 3) continue;
      const pStart = lab.toScreen(pts[0].x, pts[0].y);
      const pEnd = lab.toScreen(pts[pts.length - 1].x, pts[pts.length - 1].y);

      const lineGrad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
      if (seed.q > 0) {
        lineGrad.addColorStop(0, 'rgba(248, 113, 113, 0.52)');
        lineGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.36)');
        lineGrad.addColorStop(1, 'rgba(96, 165, 250, 0.52)');
      } else {
        lineGrad.addColorStop(0, 'rgba(96, 165, 250, 0.45)');
        lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      }

      // Soft outer glow stroke
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 3.4;
      ctx.globalAlpha = opts.alpha ?? 0.45;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const sp = lab.toScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Crisp inner field line core
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = (opts.alpha ?? 0.45) * 1.45;
      ctx.stroke();

      // Crisp directional arrowhead chevron at midpoint (+ -> -) so field direction reads instantly
      if (pts.length >= 6) {
        const midI = Math.floor(pts.length * 0.48);
        const pA = lab.toScreen(pts[midI - 1].x, pts[midI - 1].y);
        const pB = lab.toScreen(pts[midI + 1].x, pts[midI + 1].y);
        const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x) + (dirSign < 0 ? Math.PI : 0);
        ctx.save();
        ctx.translate(pB.x, pB.y);
        ctx.rotate(ang);
        ctx.fillStyle = seed.q > 0 ? '#0284c7' : '#3b82f6';
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.moveTo(4.5, 0);
        ctx.lineTo(-3.5, -3.2);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-3.5, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Moving charge-flow glow bead drifting along field direction (+ to -)
      const flowU = ((animT * 0.42 + k * 0.27) % 1 + 1) % 1;
      const idxFloat = (dirSign > 0 ? flowU : 1 - flowU) * (pts.length - 1);
      const i0 = Math.min(pts.length - 2, Math.floor(idxFloat));
      const frac = idxFloat - i0;
      const bx = pts[i0].x + (pts[i0 + 1].x - pts[i0].x) * frac;
      const by = pts[i0].y + (pts[i0 + 1].y - pts[i0].y) * frac;
      const pb = lab.toScreen(bx, by);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(pb.x, pb.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBezierChargeBeads(lab, x1, y1, x2, y2, phase, intensity, color) {
  const ctx = lab.ctx;
  const a = lab.toScreen(x1, y1);
  const b = lab.toScreen(x2, y2);
  const mx = (a.x + b.x) * 0.5;
  const evalBez = (t) => {
    const mt = 1 - t;
    return {
      x: mt * mt * mt * a.x + 3 * mt * mt * t * mx + 3 * mt * t * t * mx + t * t * t * b.x,
      y: mt * mt * mt * a.y + 3 * mt * mt * t * a.y + 3 * mt * t * t * b.y + t * t * t * b.y
    };
  };

  ctx.save();
  const count = 4;
  const shift = Math.sin(phase) * 0.12 * clamp(intensity, 0.25, 1.4);
  for (let i = 0; i < count; i++) {
    const t = clamp((i + 0.5) / count + shift, 0.06, 0.94);
    const pt = evalBez(t);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChargeSphere(lab, wx, wy, qVal, label) {
  const baseColor = qVal > 0 ? PALETTE.red : qVal < 0 ? PALETTE.blue : PALETTE.slate;
  lab.drawMechanicsBody(wx, wy, 0, {
    color: baseColor,
    label: qVal > 0 ? '+' : qVal < 0 ? '−' : '0',
    minPx: lab.width < 640 ? 14 : 19
  });

  if (label) {
    lab.queueLabel(label, wx, wy - 0.62, { color: baseColor });
  }
}

const SOURCE_CLEARANCE = 0.5;

function probeField(charges, wx, wy) {
  const fields = [];
  for (const charge of charges) {
    const dx = wx - charge.x;
    const dy = wy - charge.y;
    const r = Math.hypot(dx, dy);
    if (charge.q !== 0 && r < SOURCE_CLEARANCE) return null;
    const coefficient = charge.q === 0 ? 0 : CONST.k_e * charge.q * 1e-6 / r ** 3;
    fields.push({ x: coefficient * dx, y: coefficient * dy });
  }
  const [first, second] = fields;
  return { first, second, ex: first.x + second.x, ey: first.y + second.y };
}

export const GRADE11_EM = [
  /* =========================================================================
   * FİZ.11.2.1 — Coulomb Yasası ve Noktasal Yüklerin Etkileşimi
   * ========================================================================= */
  {
    code: 'FİZ.11.2.1',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Elektriksel Kuvvet ve Coulomb Yasası',
    skill: 'FBAB8 • Ters Kare Analizi',
    outcome: 'Yük miktarları ve uzaklık ile elektriksel kuvvet arasındaki ilişkiyi deneyle araştırır.',
    context: 'Sürüklenebilir noktasal yükler arasındaki etki-tepki (Coulomb) kuvvet çifti.',
    steps: [
      'Tahmin Et: Yükü büyük olan q₁ cismi, yükü küçük olan q₂ cismine daha büyük mü elektriksel kuvvet uygular? Uzaklık 2 katına çıkarsa ne olur?',
      'Gözle: Yük büyüklüklerini, işaretlerini ve aralarındaki uzaklığı değiştirerek iki yüke etkiyen kuvvet vektörlerini karşılaştır.',
      'Açıkla: İki yükün kuvvet oklarını karşılaştır. Uzaklığı iki katına çıkardığında gözlemlerin nasıl değişti?'
    ],
    misconception: 'Büyük yükün küçük yüke daha büyük kuvvet uyguladığı sanılır. Oysa Coulomb kuvveti bir etki-tepki çiftidir; iki yük birbirine daima eşit büyüklükte ve zıt yönde kuvvet uygular.',
    boundary: 'Yükler vakum/hava ortamında (kₑ ≈ 9×10⁹ N·m²/C²) ve noktasal kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Pozitif Yük' },
      { color: PALETTE.blue, label: 'Negatif Yük' },
      { color: PALETTE.emerald, label: 'Coulomb Kuvveti' }
    ],
    controls: [
      { id: 'q1', label: 'Yük q₁', min: -10, max: 10, step: 1, default: 4, unit: 'μC' },
      { id: 'q2', label: 'Yük q₂', min: -10, max: 10, step: 1, default: -6, unit: 'μC' },
      { id: 'd', label: 'Uzaklık', min: 0.6, max: 6.0, step: 0.2, default: 2.4, unit: 'm' }
    ],
    presets: [
      { label: 'Zıt Yükler', values: { q1: 5, q2: -5, d: 2.4 } },
      { label: 'Aynı Yükler', values: { q1: 6, q2: 6, d: 2.4 } },
      { label: 'Farklı Büyüklükler', values: { q1: 2, q2: 10, d: 2.0 } },
      { label: 'Yakın Mesafe', values: { q1: 4, q2: -4, d: 1.0 } }
    ],
    probe: {
      question: '+2 μC ve +8 μC büyüklüğündeki iki noktasal yük arasında d uzaklığı vardır. +8 μC\'luk yükün +2 μC\'luk yüke uyguladığı kuvvet F ise, +2 μC\'luk yükün +8 μC\'luk yüke uyguladığı kuvvetin büyüklüğü nedir?',
      options: ['4F', 'F / 4', 'F / 2', 'F'],
      correct: 3,
      explanation: 'Etki-tepki yasası gereği iki yük birbirine eşit büyüklükte ve zıt yönde Coulomb kuvveti uygular.'
    },
    init(st) {
      st.t = 0;
      st.deflect = 0;
      st.deflectV = 0;
      st.x1 = -st.d * 0.5;
      st.x2 = st.d * 0.5;
    },
    onControlChange(st) {
      st.x1 = -st.d * 0.5 - (st.deflect || 0);
      st.x2 = st.d * 0.5 + (st.deflect || 0);
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const dist = Math.max(0.4, st.d || 2.0);
      const fSigned = (st.q1 * st.q2) / (dist * dist);
      const targetDef = clamp(fSigned * 0.011, -0.32, 0.32);
      if (!Number.isFinite(st.deflect)) { st.deflect = 0; st.deflectV = 0; }
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const acc = 30 * (targetDef - st.deflect) - 5.2 * st.deflectV;
        st.deflectV += acc * h;
        st.deflect = clamp(st.deflect + st.deflectV * h, -0.35, 0.35);
      }
      st.x1 = -dist * 0.5 - st.deflect;
      st.x2 = dist * 0.5 + st.deflect;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 10.5);
      lab.drawStudioBay({ mode: 'electricity' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const x1 = Number.isFinite(st.x1) ? st.x1 : -st.d * 0.5;
      const x2 = Number.isFinite(st.x2) ? st.x2 : st.d * 0.5;

      const benchY = -2.35;
      lab.drawLabBench(benchY - 0.10, -5.05, 5.05, { thickness: 0.24, material: 'steel' });
      const railStart = lab.toScreen(-3.50, benchY);
      const railEnd = lab.toScreen(3.50, benchY);
      ctx.save();
      const railWidth = railEnd.x - railStart.x;
      ctx.fillStyle = '#355657';
      ctx.beginPath();
      ctx.roundRect(railStart.x, railStart.y - 7, railWidth, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#b2c9bc';
      for (let i = -6; i <= 6; i++) {
        const mark = lab.toScreen(i * 0.5, benchY);
        ctx.fillRect(mark.x, mark.y - 4, 1, i % 2 === 0 ? 7 : 4);
      }

      for (const x of [x1, x2]) {
        const foot = lab.toScreen(x, benchY);
        const tip = lab.toScreen(x, -0.29);
        ctx.fillStyle = '#43666a';
        ctx.beginPath();
        ctx.roundRect(foot.x - 9, foot.y - 11, 18, 9, 3);
        ctx.fill();
        ctx.fillStyle = lab.isDark ? '#86acaa' : '#73968d';
        ctx.fillRect(tip.x - 2.5, tip.y, 5, foot.y - tip.y - 9);
        for (const y of [-0.55, -0.82, -1.09]) {
          const insulator = lab.toScreen(x, y);
          ctx.fillStyle = '#c5d7ce';
          ctx.fillRect(insulator.x - 4.5, insulator.y, 9, 2);
        }
        ctx.fillStyle = '#c9a771';
        ctx.fillRect(tip.x - 5, tip.y - 2, 10, 5);
        ctx.fillStyle = '#f2d393';
        ctx.fillRect(foot.x - 1, foot.y - 10, 2, 7);
      }
      ctx.restore();

      // Glowing dipole/repulsive electric field streamlines with animated charge flow
      drawGlowingElectricStreamlines(
        lab,
        [
          { x: x1, y: 0, q: st.q1 },
          { x: x2, y: 0, q: st.q2 }
        ],
        st.t || 0,
        { alpha: 0.38, linesPerCharge: 8, boundsX: 5.2, boundsY: 2.6 }
      );

      // Dashed interaction axis
      const p1 = lab.toScreen(x1, 0);
      const p2 = lab.toScreen(x2, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // Distance bracket below
      const by = -1.25;
      const b1 = lab.toScreen(x1, by);
      const b2 = lab.toScreen(x2, by);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y - 6);
      ctx.lineTo(b1.x, b1.y + 6);
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.moveTo(b2.x, b2.y - 6);
      ctx.lineTo(b2.x, b2.y + 6);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`d = ${fmt(st.d, 2)} m`, 0, by - 0.38, { color: PALETTE.amber });

      // Force calculation
      const q1C = st.q1 * 1e-6;
      const q2C = st.q2 * 1e-6;
      const strength = CONST.k_e * Math.abs(q1C * q2C);
      const F = strength / st.d ** 2;
      const product = st.q1 * st.q2;

      if (Math.abs(product) > 0) {
        // Repel if product > 0, attract if product < 0
        const isRepel = product > 0;
        const dir1 = isRepel ? -1 : 1;
        const dir2 = -dir1;
        let fLen = clamp(0.55 + 0.55 * Math.log10(1 + F * 120), 0.65, 2.35);
        // Keep attracting vectors from crossing through each other when d is small
        if (!isRepel) {
          fLen = Math.min(fLen, Math.max(0.32, st.d * 0.44));
        }
        lab.drawVector(x1, 0.14, dir1 * fLen, 0, { color: PALETTE.emerald, label: 'F₂₁' });
        lab.drawVector(x2, 0.14, dir2 * fLen, 0, { color: PALETTE.emerald, label: 'F₁₂' });
      }

      // Live analog electrostatic force dynamometer (mN) in upper-right corner
      const fMilliN = F * 1000;
      const gaugeMax = Math.max(100, Math.ceil(fMilliN / 50) * 50 * 1.25);
      lab.drawAnalogGauge(3.85, 1.95, 0.78, fMilliN, gaugeMax, 'Kuvvet (F)', 'mN', PALETTE.emerald, false);

      const symbolRadius = Math.min(19, Math.max(4, (p2.x - p1.x) * 0.42));
      for (const [x, charge, offset, label] of [[x1, st.q1, -0.18, 'q₁'], [x2, st.q2, 0.18, 'q₂']]) {
        const color = charge > 0 ? PALETTE.red : charge < 0 ? PALETTE.blue : PALETTE.slate;
        lab.drawMechanicsBody(x, 0, 0, { color, label: charge > 0 ? '+' : charge < 0 ? '−' : '0', minPx: symbolRadius });
        lab.queueLabel(label, x + offset, -0.62, { color });
      }
      // Draggable handles for q1 and q2
      lab.registerHandle('q1', x1, 0, (wx) => {
        const clampedX = clamp(wx, -3.0, -0.3);
        st.d = Number(clamp(-clampedX * 2, 0.6, 6.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: st.q1 >= 0 ? PALETTE.red : PALETTE.blue });

      lab.registerHandle('q2', x2, 0, (wx) => {
        const clampedX = clamp(wx, 0.3, 3.0);
        st.d = Number(clamp(clampedX * 2, 0.6, 6.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: st.q2 >= 0 ? PALETTE.red : PALETTE.blue });
    },
    measure(st) {
      const q1C = st.q1 * 1e-6;
      const q2C = st.q2 * 1e-6;
      const strength = CONST.k_e * Math.abs(q1C * q2C);
      const F = strength / st.d ** 2;
      const prod = st.q1 * st.q2;
      const modeTxt = prod === 0 ? 'Etkileşim Yok' : prod > 0 ? 'İtme' : 'Çekme';

      return {
        metrics: [
          { label: 'Kuvvet', value: fmt(F * 1000, 2), unit: 'mN' },
          { label: 'Uzaklık', value: fmt(st.d, 2), unit: 'm' },
          { label: 'Etkileşim', value: modeTxt, unit: '' },
          { label: 'Kuvvet Oranı', value: prod === 0 ? '—' : '1.00', unit: '' }
        ],
        headers: ['q₁ (μC)', 'q₂ (μC)', 'd (m)', 'F (mN)', 'Etkileşim'],
        row: [fmt(st.q1, 0), fmt(st.q2, 0), fmt(st.d, 2), fmt(F * 1000, 2), modeTxt],
        plot: {
          title: 'Coulomb Kuvveti – Uzaklık',
          xLabel: 'd (m)',
          yLabel: 'Kuvvet (mN)',
          xMin: 0.6,
          xMax: 6.0,
          yMin: 0,
          yMax: Math.max(50, Math.ceil(strength * 1100 / (0.6 ** 2))),
          color: PALETTE.emerald,
          curveFn: (dv) => strength * 1000 / dv ** 2,
          point: { x: st.d, y: F * 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.2 — Elektrik Alan Süperpozisyonu ve 2B Alan Çizgileri
   * ========================================================================= */
  {
    code: 'FİZ.11.2.2',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Elektriksel Alan',
    skill: 'FBAB9 • Alan Haritalama',
    outcome: 'Birden fazla noktasal yükün uzayda oluşturduğu bileşke elektrik alanı üst üste binme ilkesiyle belirler.',
    context: 'Elektrik dipolü ve eş işaretli yük çiftinin 2B alan dağılımı ve sürüklenebilir ölçüm ucu.',
    steps: [
      'Tahmin Et: İki yükün ortasındaki veya dışındaki bir noktada bileşke elektrik alan her zaman büyüklüklerin düz toplamına mı eşittir?',
      'Gözle: Sol ve sağ yüklerin işaret/büyüklüklerini ayarla; ölçüm ucunu (x, y) taşıyarak tekil alan oklarını ve bileşke vektörü izle.',
      'Açıkla: Elektrik alanın vektörel toplandığını ve eş/zıt işaretli yüklerde sıfır alan noktasının neden farklı konumda oluştuğunu açıkla.'
    ],
    misconception: 'İki yük arasındaki elektrik alan büyüklüklerinin skaler toplanabileceği sanılır. Oysa elektrik alan vektöreldir; aynı yönlü bileşenler toplanır, zıt yönlüler çıkarılır.',
    boundary: 'İdeal noktasal yükler kullanılır. Probun yüklü elektrotlara 0,50 m’den yakın olduğu konumlarda ölçüm yapılmaz.',
    legend: [
      { color: PALETTE.emerald, label: 'Bileşke Alan' },
      { color: PALETTE.red, label: 'q₁ Kaynaklı Alan' },
      { color: PALETTE.blue, label: 'q₂ Kaynaklı Alan' }
    ],
    controls: [
      { id: 'q1', label: 'Sol Yük', min: -8, max: 8, step: 1, default: 5, unit: 'μC' },
      { id: 'q2', label: 'Sağ Yük', min: -8, max: 8, step: 1, default: -5, unit: 'μC' },
      { id: 'px', label: 'Ölçüm Ucu x', min: -4.2, max: 4.2, step: 0.2, default: 0.0, unit: 'm' },
      { id: 'py', label: 'Ölçüm Ucu y', min: -2.4, max: 2.4, step: 0.2, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Dipol', values: { q1: 5, q2: -5, px: 0, py: 1.6 } },
      { label: 'Eş İşaret', values: { q1: 5, q2: 5, px: 0, py: 0 } },
      { label: 'Asimetrik Yükler', values: { q1: 8, q2: -2, px: 1.4, py: 1.2 } }
    ],
    probe: {
      question: 'Aralarında d uzaklığı bulunan eşit büyüklüklü +q ve +q yüklerinin tam orta noktasında bileşke elektrik alan şiddeti nedir?',
      options: [
        'Sıfırdır.',
        'Bir yükün oluşturduğu alanın iki katı kadardır.',
        'Bir yükün tam d uzaklığında oluşturduğu alan kadardır.',
        'Yüklerden birine doğru yönelmiştir.'
      ],
      correct: 0,
      explanation: 'Her iki +q yükü orta noktada eşit büyüklükte ve zıt yönlü elektrik alan oluşturduğundan vektörel toplam sıfır olur.'
    },
    init(st) {
      st.t = 0;
      st.q1x = -2.2;
      st.q2x = 2.2;
      st.finished = false;
      st.testX = st.px ?? 0;
      st.testY = st.py ?? 1.2;
      st.testVx = 0;
      st.testVy = 0;
      st.testTrail = [];
    },
    onControlChange(st, id) {
      if (id === 'scrub') return;
      st.finished = false;
      st.testX = st.px ?? 0;
      st.testY = st.py ?? 1.2;
      st.testVx = 0;
      st.testVy = 0;
      st.testTrail = [];
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      if (st.finished) return;
      if (!Number.isFinite(st.testX) || !Number.isFinite(st.testY)) {
        st.testX = st.px ?? 0; st.testY = st.py ?? 1.2; st.testVx = 0; st.testVy = 0; st.testTrail = [];
      }
      const h = d / 3;
      for (let i = 0; i < 3; i++) {
        const f = this.fieldAt(st, st.testX, st.testY);
        if (!f) {
          st.finished = true;
          break;
        }
        const eMag = Math.hypot(f.ex, f.ey);
        if (eMag <= 1e-6 && st.testVx === 0 && st.testVy === 0) {
          st.finished = true;
          break;
        }
        const scale = eMag > 1e-6 ? Math.min(eMag, 8e4) / (eMag * 1.4e4) : 0;
        const ax = f.ex * scale;
        const ay = f.ey * scale;
        st.testVx = clamp(st.testVx + ax * h, -4.5, 4.5);
        st.testVy = clamp(st.testVy + ay * h, -4.5, 4.5);
        st.testX += st.testVx * h;
        st.testY += st.testVy * h;
        const nearQ1 = Math.hypot(st.testX + 2.2, st.testY) < 0.42;
        const nearQ2 = Math.hypot(st.testX - 2.2, st.testY) < 0.42;
        const outOfBounds = Math.abs(st.testX) > 5.0 || st.testY > 3.05 || st.testY < -2.65;
        if (nearQ1 || nearQ2 || outOfBounds) {
          st.finished = true;
          break;
        }
      }
      if (!Array.isArray(st.testTrail)) st.testTrail = [];
      st.testTrail.push([st.testX, st.testY]);
      if (st.testTrail.length > 48) st.testTrail.shift();
    },
    fieldAt(st, x = st.px, y = st.py) {
      return probeField([{ x: -2.2, y: 0, q: st.q1 }, { x: 2.2, y: 0, q: st.q2 }], x, y);
    },
    render2D(lab, st) {
      lab.setView(0, -0.15, 11.5, '', 7.85);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const compact = lab.scale < 42;
      const fieldInk = lab.isDark ? '#72d8ed' : '#237991';


      const plotTL = lab.toScreen(-5.13, 3.15);
      const plotBR = lab.toScreen(5.13, -2.76);
      const w = plotBR.x - plotTL.x;
      const h = plotBR.y - plotTL.y;
      ctx.save();
      const plotBg = ctx.createRadialGradient(
        (plotTL.x + plotBR.x) * 0.5, (plotTL.y + plotBR.y) * 0.5, 16,
        (plotTL.x + plotBR.x) * 0.5, (plotTL.y + plotBR.y) * 0.5, Math.max(80, w * 0.62)
      );
      plotBg.addColorStop(0, lab.isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(224, 242, 254, 0.45)');
      plotBg.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.34)' : 'rgba(255, 255, 255, 0.50)');
      ctx.fillStyle = plotBg;
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(15, 107, 99, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(plotTL.x - 7, plotTL.y - 8, w + 14, h + 16, 10);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 107, 99, 0.11)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = -5; i <= 5; i++) {
        const p = lab.toScreen(i, 0);
        ctx.moveTo(p.x, plotTL.y);
        ctx.lineTo(p.x, plotBR.y);
      }
      for (let i = -2; i <= 3; i++) {
        const p = lab.toScreen(0, i);
        ctx.moveTo(plotTL.x, p.y);
        ctx.lineTo(plotBR.x, p.y);
      }
      ctx.stroke();
      const crosshair = lab.toScreen(st.px, st.py);
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = lab.isDark ? '#d9ab6f' : '#91683a';
      ctx.beginPath();
      ctx.moveTo(crosshair.x, plotBR.y);
      ctx.lineTo(crosshair.x, crosshair.y);
      ctx.lineTo(plotTL.x, crosshair.y);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotTL.x, plotTL.y, plotBR.x - plotTL.x, plotBR.y - plotTL.y);
      ctx.clip();

      const x1 = -2.2, y1 = 0;
      const x2 = 2.2, y2 = 0;

      const charges = [{ x: x1, y: y1, q: st.q1 }, { x: x2, y: y2, q: st.q2 }];
      const calcEAt = (wx, wy) => this.fieldAt(st, wx, wy);

      // Live positive test-charge trajectory accelerating along E-field
      if ((st.t || 0) > 0.01 && Array.isArray(st.testTrail) && st.testTrail.length > 1) {
        ctx.save();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        st.testTrail.forEach(([tx, ty], idx) => {
          const tp = lab.toScreen(tx, ty);
          if (idx === 0) ctx.moveTo(tp.x, tp.y);
          else ctx.lineTo(tp.x, tp.y);
        });
        ctx.stroke();
        const tpNow = lab.toScreen(st.testX, st.testY);
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath(); ctx.arc(tpNow.x, tpNow.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 9px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('+', tpNow.x, tpNow.y + 0.5);
        ctx.restore();
      }

      // Glowing electric field streamlines beneath the vector field grid
      drawGlowingElectricStreamlines(
        lab,
        charges,
        st.t || 0,
        { alpha: compact ? 0.29 : 0.34, linesPerCharge: compact ? 7 : 10, boundsX: 5.7, boundsY: 3.1 }
      );

      // Keep local arrowheads separated even when the plot gets narrower.
      ctx.save();
      const stride = compact ? 1.2 : 0.8;
      const head = clamp(lab.scale * 0.12, 3, 6);
      for (let gx = -4.8; gx <= 4.81; gx += stride) {
        for (let gy = -2.4; gy <= 2.41; gy += stride) {
          if (Math.hypot(gx - x1, gy - y1) < 0.65 || Math.hypot(gx - x2, gy - y2) < 0.65) continue;
          const f = calcEAt(gx, gy);
          const mag = Math.hypot(f.ex, f.ey);
          if (mag < 1e-2) continue;
          const ux = f.ex / mag;
          const uy = f.ey / mag;
          const alpha = clamp(0.18 + 0.58 * (1 - Math.exp(-mag / 12000)), 0.16, 0.78);
          const pA = lab.toScreen(gx - ux * 0.22, gy - uy * 0.22);
          const pB = lab.toScreen(gx + ux * 0.22, gy + uy * 0.22);
          const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);

          ctx.strokeStyle = fieldInk;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(pB.x, pB.y);
          ctx.lineTo(pB.x - head * Math.cos(ang - 0.5), pB.y - head * Math.sin(ang - 0.5));
          ctx.moveTo(pB.x, pB.y);
          ctx.lineTo(pB.x - head * Math.cos(ang + 0.5), pB.y - head * Math.sin(ang + 0.5));
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.restore();

      // Source charges
      drawChargeSphere(lab, x1, y1, st.q1, 'q₁');
      drawChargeSphere(lab, x2, y2, st.q2, 'q₂');

      // Test probe P and exact superposition vectors
      const fP = calcEAt(st.px, st.py);
      if (fP) {
        const eNetMag = Math.hypot(fP.ex, fP.ey);
        const maxComp = Math.max(Math.hypot(fP.first.x, fP.first.y), Math.hypot(fP.second.x, fP.second.y), eNetMag, 1);
        const dispScale = 1.85 / maxComp;

        const v1x = fP.first.x * dispScale, v1y = fP.first.y * dispScale;
        const v2x = fP.second.x * dispScale, v2y = fP.second.y * dispScale;
        const vnx = fP.ex * dispScale, vny = fP.ey * dispScale;

        // Parallelogram dashed guide
        if (Math.hypot(v1x, v1y) > 0.15 && Math.hypot(v2x, v2y) > 0.15) {
          const s1 = lab.toScreen(st.px + v1x, st.py + v1y);
          const s2 = lab.toScreen(st.px + v2x, st.py + v2y);
          const sn = lab.toScreen(st.px + vnx, st.py + vny);
          ctx.save();
          ctx.strokeStyle = lab.colors.textMuted;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(sn.x, sn.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
          ctx.restore();
        }

        if (Math.hypot(v1x, v1y) > 0.12) {
          lab.drawVector(st.px, st.py, v1x, v1y, { color: PALETTE.red, label: 'E₁' });
        }
        if (Math.hypot(v2x, v2y) > 0.12) {
          lab.drawVector(st.px, st.py, v2x, v2y, { color: PALETTE.blue, label: 'E₂' });
        }
        if (Math.hypot(vnx, vny) > 0.12) {
          lab.drawVector(st.px, st.py, vnx, vny, { color: PALETTE.emerald, label: 'E_net' });
        }
      }

      // Probe marker
      const sp = lab.toScreen(st.px, st.py);
      ctx.save();
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('P', st.px, st.py - 0.57, { color: PALETTE.amber });
      const fieldReadout = fP ? `P noktasında E = ${fmt(Math.hypot(fP.ex, fP.ey) / 1000, 2)} kN/C` : 'P elektroda çok yakın';
      lab.queueLabel(fieldReadout, 0, -3.02, { color: fieldInk });

      lab.registerHandle('probe', st.px, st.py, (wx, wy) => {
        st.px = Number(clamp(wx, -4.2, 4.2).toFixed(2));
        st.py = Number(clamp(wy, -2.4, 2.4).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber });
    },
    measure(st) {
      const p = this.fieldAt(st);
      const eKV = p ? Math.hypot(p.ex, p.ey) / 1000 : null;
      const angDeg = eKV > 1e-12 ? rad2deg(Math.atan2(p.ey, p.ex)) : null;
      const yMax = Math.max(10, (CONST.k_e * 1e-9 * (Math.abs(st.q1) + Math.abs(st.q2)))
        / Math.max(SOURCE_CLEARANCE, Math.abs(st.py)) ** 2 * 1.05);

      return {
        metrics: [
          { label: 'Bileşke Alan', value: p ? fmt(eKV, 2) : 'Ölçüm dışı', unit: p ? 'kN/C' : '' },
          { label: 'Yatay Alan', value: p ? fmt(p.ex / 1000, 2) : '—', unit: p ? 'kN/C' : '' },
          { label: 'Düşey Alan', value: p ? fmt(p.ey / 1000, 2) : '—', unit: p ? 'kN/C' : '' },
          { label: 'Alan Açısı', value: angDeg === null ? '—' : fmt(angDeg, 1), unit: angDeg === null ? '' : '°' }
        ],
        headers: ['q₁ (μC)', 'q₂ (μC)', 'x (m)', 'y (m)', 'E (kN/C)'],
        row: [fmt(st.q1, 0), fmt(st.q2, 0), fmt(st.px, 2), fmt(st.py, 2), p ? fmt(eKV, 2) : '—'],
        plot: {
          title: 'Bileşke Alan – Konum',
          xLabel: 'x (m)',
          yLabel: 'Alan (kN/C)',
          xMin: -4.2,
          xMax: 4.2,
          yMin: 0,
          yMax,
          color: PALETTE.emerald,
          curveFn: (xv) => {
            const field = this.fieldAt(st, xv, st.py);
            return field ? Math.hypot(field.ex, field.ey) / 1000 : NaN;
          },
          point: p ? { x: st.px, y: eKV } : null
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.5 — Akım Geçen Düz Telin Manyetik Alanı
   * ========================================================================= */
  {
    code: 'FİZ.11.2.5',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Düz Telin Manyetik Alanı',
    skill: 'FBAB9 • Sağ El Kuralı',
    outcome: 'Uzun düz telden geçen akımın oluşturduğu manyetik alanın yönünü ve büyüklüğünü etkileyen değişkenleri analiz eder.',
    context: 'Sayfa düzlemine dik akım taşıyan bakır tel çevresindeki dairesel alan çizgileri ve pusula sapması.',
    steps: [
      'Tahmin Et: Düz bir telden akım geçtiğinde çevresindeki manyetik alan telden dışa doğru mu, yoksa teli saran çemberler şeklinde mi oluşur?',
      'Gözle: Pusula açısını, uzaklığını ve akımın yön/şiddetini değiştirerek pusula iğnesinin sapma yönünü ve alan büyüklüğünü kaydet.',
      'Açıkla: Akım yönünü ve pusulanın tele uzaklığını değiştirdiğinde ne gözledin? Bir yön kuralı öner.'
    ],
    misconception: 'Manyetik alan çizgilerinin elektrik alan gibi telden dışarı doğru ışınsal (radyal) yayıldığı sanılır. Oysa akım geçen telin manyetik alanı kapalı eşmerkezli çemberlerdir.',
    boundary: 'Tel sonsuz uzunlukta ve ince kabul edilir; yer manyetik alanı ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.amber, label: 'Akım Taşıyan Tel' },
      { color: PALETTE.red, label: 'Pusula N Kutbu' }
    ],
    controls: [
      { id: 'I', label: 'Akım Şiddeti', min: -20, max: 20, step: 1, default: 12, unit: 'A' },
      { id: 'r', label: 'Pusula Uzaklığı', min: 0.5, max: 3.5, step: 0.1, default: 1.8, unit: 'm' },
      { id: 'angleDeg', label: 'Pusula Açısı', min: 0, max: 360, step: 5, default: 40, unit: '°' }
    ],
    presets: [
      { label: 'Dışa Akım', values: { I: 12, r: 1.8, angleDeg: 40 } },
      { label: 'İçe Akım', values: { I: -12, r: 1.8, angleDeg: 40 } },
      { label: 'Yakın Ölçüm', values: { I: 18, r: 0.6, angleDeg: 90 } }
    ],
    probe: {
      question: 'Sayfa düzleminden dışarı doğru (⊙) sabit I akımı geçen düz telin sağ tarafındaki bir noktada manyetik alan hangi yöndedir?',
      options: [
        'Aşağı doğru (−y)',
        'Sağa doğru (+x)',
        'Sola doğru (−x)',
        'Yukarı doğru (+y)'
      ],
      correct: 3,
      explanation: 'Sağ el kuralında başparmak dışa (⊙) tutulduğunda dört parmak saat yönünün tersine döner; telin sağ tarafında teğet yön yukarı (+y) olur.'
    },
    init(st) {
      st.t = 0;
      st.fluxPhase = 0;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const sgn = Math.sign(st.I || 0);
      st.fluxPhase = ((st.fluxPhase || 0) + sgn * Math.abs(st.I || 0) * 0.14 * d) % (Math.PI * 200);
    },
    render2D(lab, st) {
      const portrait = lab.width - lab.insets.left - lab.insets.right < 560;
      lab.setView(portrait ? 0 : -0.36, portrait ? -0.35 : 0, portrait ? 7.9 : 9.3, 'm', portrait ? 10.3 : 7.65);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const p0 = lab.toScreen(0, 0);
      const sign = Math.sign(st.I);
      const platter = 3.92 * lab.scale;
      const platGrad = ctx.createRadialGradient(p0.x - platter * 0.22, p0.y - platter * 0.22, platter * 0.08, p0.x, p0.y, platter);
      if (lab.isDark) {
        platGrad.addColorStop(0, 'rgba(30, 41, 59, 0.56)');
        platGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.42)');
        platGrad.addColorStop(1, 'rgba(9, 13, 24, 0.62)');
      } else {
        platGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        platGrad.addColorStop(0.78, 'rgba(226, 232, 240, 0.52)');
        platGrad.addColorStop(1, 'rgba(203, 213, 225, 0.64)');
      }
      ctx.fillStyle = platGrad;
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(51, 65, 85, 0.36)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i + 0.5) * Math.PI / 4;
        ctx.lineTo(p0.x + platter * Math.cos(angle), p0.y + platter * Math.sin(angle));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 8 brass corner mounting bolts around the octagonal acrylic field stage
      for (let i = 0; i < 8; i++) {
        const angle = (i + 0.5) * Math.PI / 4;
        const bx = p0.x + platter * 0.90 * Math.cos(angle);
        const by = p0.y + platter * 0.90 * Math.sin(angle);
        const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.4, bx, by, 3.6);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.65, '#d97706');
        bg.addColorStop(1, '#78350f');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Engraved orientation and center line remain stationary when current is reversed.
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#738c9a' : '#849fa8';
      const outer = lab.scale * 3.37;
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        const inner = outer - lab.scale * (i % 6 === 0 ? 0.18 : 0.085);
        ctx.lineWidth = i % 6 === 0 ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.moveTo(p0.x + Math.cos(a) * inner, p0.y + Math.sin(a) * inner);
        ctx.lineTo(p0.x + Math.cos(a) * outer, p0.y + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // Glowing concentric circular magnetic field lines with animated flux flow
      if (Math.abs(st.I) > 0.1) {
        const radii = [0.8, 1.5, 2.3, 3.2];
        ctx.save();
        radii.forEach((radW, idx) => {
          const rPx = radW * lab.scale;
          const alpha = clamp(0.20 + (Math.abs(st.I) / 20) * (1.2 / radW) * 0.48, 0.16, 0.82);

          // Soft outer glowing halo ring
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = alpha * 0.34;
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp inner field ring
          ctx.strokeStyle = lab.isDark ? '#59badc' : '#17678e';
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
          ctx.stroke();

          // 4 animated directional chevrons + luminous flux beads orbiting with RHR
          const orbPhase = idx * 0.43 + (st.fluxPhase || 0);
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + orbPhase;
            const cx = p0.x + Math.cos(a) * rPx;
            const cy = p0.y - Math.sin(a) * rPx;
            const tangWorld = a + (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
            const screenAng = -tangWorld;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(screenAng);
            ctx.strokeStyle = lab.isDark ? '#b5eafa' : '#165b79';
            ctx.globalAlpha = Math.min(0.95, alpha + 0.18);
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-6, -4.5);
            ctx.lineTo(4.5, 0);
            ctx.lineTo(-6, 4.5);
            ctx.stroke();
            ctx.restore();
          }
        });
        ctx.restore();
      }

      // 3D cylindrical brushed-copper wire cross-section with ceramic insulator collar
      ctx.save();
      const wireR = clamp(lab.scale * 0.32, 9, 17);
      // Ceramic insulating bushing
      ctx.fillStyle = lab.isDark ? '#334155' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, wireR + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.colors.metalLight;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Brushed copper radial core
      const cuGrad = ctx.createRadialGradient(p0.x - 5, p0.y - 5, 2, p0.x, p0.y, wireR);
      cuGrad.addColorStop(0, '#fed7aa');
      cuGrad.addColorStop(0.35, '#ea580c');
      cuGrad.addColorStop(0.8, '#9a3412');
      cuGrad.addColorStop(1, '#431407');
      ctx.fillStyle = cuGrad;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, wireR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      if (st.I > 0) {
        // Out of page ⊙
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (st.I < 0) {
        // Into page ⊗
        ctx.beginPath();
        ctx.moveTo(p0.x - 6, p0.y - 6);
        ctx.lineTo(p0.x + 6, p0.y + 6);
        ctx.moveTo(p0.x + 6, p0.y - 6);
        ctx.lineTo(p0.x - 6, p0.y + 6);
        ctx.stroke();
      }
      ctx.restore();
      lab.queueLabel(st.I > 0 ? 'I (⊙)' : st.I < 0 ? 'I (⊗)' : 'Akım Yok', 0, -0.68, { color: PALETTE.amber });

      // Compass position
      const angRad = deg2rad(st.angleDeg);
      const cxW = st.r * Math.cos(angRad);
      const cyW = st.r * Math.sin(angRad);
      const pc = lab.toScreen(cxW, cyW);

      // The radial carrier gives the compass a physical radius reference.
      const armAngle = -angRad;
      const armLength = 3.54 * lab.scale;
      ctx.save();
      ctx.translate(p0.x, p0.y);
      ctx.rotate(armAngle);
      ctx.fillStyle = lab.isDark ? '#365953' : '#83a49a';
      ctx.beginPath();
      ctx.roundRect(lab.scale * 0.36, -3.5, armLength - lab.scale * 0.36, 7, 3);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#bad6ca' : '#355c51';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let radius = 0.5; radius <= 3.5; radius += 0.25) {
        const x = radius * lab.scale;
        ctx.moveTo(x, -2.5);
        ctx.lineTo(x, radius % 0.5 === 0 ? 2.5 : 0.1);
      }
      ctx.stroke();
      ctx.restore();
      if (st.r >= 0.85) {
        lab.queueLabel(`r = ${fmt(st.r, 1)} m`, cxW * 0.52, cyW * 0.52 + 0.24, { color: PALETTE.amber, size: 11 });
      }

      // Magnetic field direction at compass
      const tangRad = sign === 0 ? Math.PI / 2 : angRad + (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const B = (CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * st.r); // Tesla
      const BuT = B * 1e6;

      if (Math.abs(st.I) > 0.1) {
        const bLen = clamp(0.5 + BuT * 0.28, 0.65, 2.2);
        lab.drawVector(cxW, cyW, Math.cos(tangRad) * bLen, Math.sin(tangRad) * bLen, {
          color: PALETTE.blue,
          label: 'B'
        });
      }

      // Instrument-grade brass-bezel magnetic compass housing + degree ticks + rotating needle
      ctx.save();
      ctx.translate(pc.x, pc.y);
      const compR = clamp(lab.scale * 0.43, 12, 23);
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.arc(2, 3, compR + 2, 0, Math.PI * 2);
      ctx.fill();
      // Brushed brass outer bezel
      const bezGrad = ctx.createLinearGradient(-compR, -compR, compR, compR);
      bezGrad.addColorStop(0, '#fef08a');
      bezGrad.addColorStop(0.45, '#d97706');
      bezGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = bezGrad;
      ctx.beginPath();
      ctx.arc(0, 0, compR + 3, 0, Math.PI * 2);
      ctx.fill();
      // Dial face
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, compR - 1, 0, Math.PI * 2);
      ctx.fill();
      // Degree ticks around bezel
      for (let t = 0; t < 16; t++) {
        const ta = (t * Math.PI) / 8;
        const major = t % 4 === 0;
        ctx.strokeStyle = major
          ? (lab.isDark ? '#94a3b8' : '#475569')
          : (lab.isDark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.35)');
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * (compR - (major ? 6 : 4)), Math.sin(ta) * (compR - (major ? 6 : 4)));
        ctx.lineTo(Math.cos(ta) * (compR - 1.5), Math.sin(ta) * (compR - 1.5));
        ctx.stroke();
      }

      if (sign !== 0) {
        ctx.rotate(-tangRad);
        // Red North half
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.moveTo(compR * 0.74, 0);
        ctx.lineTo(0, -compR * 0.21);
        ctx.lineTo(0, compR * 0.21);
        ctx.closePath();
        ctx.fill();
        // Silver/Slate South half
        ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#475569';
        ctx.beginPath();
        ctx.moveTo(-compR * 0.74, 0);
        ctx.lineTo(0, -compR * 0.21);
        ctx.lineTo(0, compR * 0.21);
        ctx.closePath();
        ctx.fill();
      }
      // Brass jeweled pivot cap
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle curved glass crystal glare
      if (sign !== 0) ctx.rotate(tangRad);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, compR - 4.5, -Math.PI * 0.82, -Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();

      // Drag handle for compass
      lab.registerHandle('compass', cxW, cyW, (wx, wy) => {
        const nr = clamp(Math.hypot(wx, wy), 0.5, 3.5);
        let na = rad2deg(Math.atan2(wy, wx));
        if (na < 0) na += 360;
        st.r = Number(nr.toFixed(2));
        st.angleDeg = Math.round(na);
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: PALETTE.blue });

      // Place the readout below the moving compass on narrow screens.
      const gaugeMax = Math.max(10, Math.ceil(Math.max(1, BuT) / 10) * 10 * 1.2);
      if (portrait) lab.queueLabel(`Manyetik alan ${fmt(BuT, 2)} μT`, 0, -4.35, { color: PALETTE.blue });
      else lab.drawAnalogGauge(-4.71, 1.75, 0.67, BuT, gaugeMax, 'B', 'μT', PALETTE.blue, false);
    },
    measure(st) {
      const BuT = ((CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * st.r)) * 1e6;
      const sign = Math.sign(st.I);
      const angDeg = ((Number(st.angleDeg ?? 40) % 360) + 360) % 360;
      const angRad = deg2rad(angDeg);
      const tangRad = sign === 0 ? Math.PI / 2 : angRad + (sign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const bx = sign === 0 ? 0 : BuT * Math.cos(tangRad);
      const by = sign === 0 ? 0 : BuT * Math.sin(tangRad);
      const fieldDeg = sign === 0 ? null : ((rad2deg(tangRad) % 360) + 360) % 360;
      const dirTxt = st.I > 0 ? 'Saat Yönü Tersi (⊙)' : st.I < 0 ? 'Saat Yönü (⊗)' : 'Alan Yok';

      return {
        metrics: [
          { label: 'Manyetik Alan', value: fmt(BuT, 2), unit: 'μT' },
          { label: 'Pusula Açısı', value: fmt(angDeg, 0), unit: '°' },
          { label: 'Alan Bileşeni (Bx / By)', value: `${fmt(bx, 2)} / ${fmt(by, 2)}`, unit: 'μT' },
          { label: 'Alan Yönü', value: fieldDeg === null ? '—' : fmt(fieldDeg, 0), unit: fieldDeg === null ? '' : '°' },
          { label: 'Yönelim', value: dirTxt, unit: '' }
        ],
        headers: ['I (A)', 'r (m)', 'Pusula Açısı (°)', 'B (μT)', 'Bx (μT)', 'By (μT)', 'Yönelim'],
        row: [fmt(st.I, 0), fmt(st.r, 2), fmt(angDeg, 0), fmt(BuT, 2), fmt(bx, 2), fmt(by, 2), dirTxt],
        plot: {
          title: 'Manyetik Alan – Uzaklık',
          xLabel: 'r (m)',
          yLabel: 'Alan (μT)',
          xMin: 0.4,
          xMax: 3.6,
          yMin: 0,
          yMax: Math.max(4, Math.ceil(((CONST.mu0 * Math.max(1, Math.abs(st.I))) / (2 * Math.PI * 0.5)) * 1e6 * 1.15)),
          color: PALETTE.blue,
          curveFn: (rv) => ((CONST.mu0 * Math.abs(st.I)) / (2 * Math.PI * Math.max(0.3, rv))) * 1e6,
          point: { x: st.r, y: BuT }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([.47, 9.7, 6.65], [0, 0.12, 0], 1.06);
      const root = vp.simRoot;
      const tableY = -0.48;
      const iron = pbrMat(vp, 'castIron');
      const chassis = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const copper = pbrMat(vp, 'copper');
      const ceramic = pbrMat(vp, 'ceramic');
      const glass = pbrMat(vp, 'glass');
      const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      addBench(vp, 8.65, 8.35, tableY);
      // Circular Oersted compass platen, brass protractor rim, pedestal & 6 radial leveling feet
      const deck = addSolid(
        vp.track(new THREE.CylinderGeometry(4.03, 4.08, 0.11, 8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x223843, roughness: 0.87 })),
        0, 0.097, 0
      );
      deck.rotation.y = Math.PI / 8;
      const rim = addSolid(vp.track(new THREE.TorusGeometry(3.70, 0.075, 12, 72)), brass, 0, 0.11, 0);
      rim.rotation.x = Math.PI / 2;
      const base = addSolid(vp.track(new THREE.CylinderGeometry(3.06, 3.16, 0.46, 72)), iron, 0, -0.25, 0);
      addContactAO(vp, root, 0, tableY + 0.004, 0, 7.15, 7.15);
      const lugGeo = vp.track(new THREE.CylinderGeometry(0.058, 0.065, 0.038, 12));
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        addSolid(lugGeo, i % 3 === 0 ? copper : brass, 3.55 * Math.cos(a), 0.165, 3.55 * Math.sin(a), root, false);
      }
      const footGeo = vp.track(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        addSolid(footGeo, brass, 3.24 * Math.cos(a), tableY + 0.07, 3.24 * Math.sin(a));
      }

      // Bolted central bushing, ribbed ceramic insulator, vertical copper conductor & top terminal nut
      addSolid(vp.track(new THREE.CylinderGeometry(0.56, 0.62, 0.07, 28)), iron, 0, 0.185, 0);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 6));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        addSolid(boltGeo, steel, 0.48 * Math.cos(a), 0.232, 0.48 * Math.sin(a), root, false);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 24)), chassis, 0, 0.27, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.21, 0.24, 0.13, 20)), ceramic, 0, 0.39, 0);
      addSolid(vp.track(new THREE.TorusGeometry(0.22, 0.025, 8, 22)), ceramic, 0, 0.39, 0, root, false).rotation.x = Math.PI / 2;
      addContactAO(vp, root, 0, 0.156, 0, 1.48, 1.48);
      addSolid(vp.track(new THREE.CylinderGeometry(0.072, 0.072, 2.22, 22)), copper, 0, 1.32, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.10, 18)), ceramic, 0, 2.34, 0);
      addSolid(vp.track(new THREE.SphereGeometry(0.135, 18, 14)), brass, 0, 2.46, 0);

      // External insulated current return gantry & corner DC bench power supply
      const rx = -3.76;
      addSolid(vp.track(new THREE.CylinderGeometry(0.30, 0.36, 0.12, 20)), iron, rx, tableY + 0.06, 0);
      addContactAO(vp, root, rx, tableY + 0.004, 0, 0.88, 0.88);
      addSolid(vp.track(new THREE.CylinderGeometry(0.065, 0.078, 2.94, 16)), chassis, rx, tableY + 1.56, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.115, 0.09, 16)), brass, rx, 1.25, 0);
      const topArm = addSolid(vp.track(new THREE.CylinderGeometry(0.048, 0.048, 3.82, 14)), copper, rx * 0.5, 2.46, 0);
      topArm.rotation.z = Math.PI / 2;
      addSolid(vp.track(new THREE.BoxGeometry(0.22, 0.20, 0.22)), iron, rx, 2.46, 0);
      const psu = addLabPowerSupply(vp, root, -3.12, tableY, -3.12, 0.88);
      addJumperCable(vp, root, [-2.75, tableY + 0.32, -2.75], [rx, tableY + 0.24, -0.06], 0.18, 0xef4444);
      addJumperCable(vp, root, [-2.68, tableY + 0.24, -2.62], [-2.55, tableY + 0.22, -1.78], 0.16, 0x2563eb);

      const ticks = [];
      for (let i = 0; i < 72; i++) {
        const angle = i * Math.PI / 36;
        const inside = i % 6 === 0 ? 3.38 : 3.54;
        ticks.push(
          new THREE.Vector3(inside * Math.cos(angle), 0.160, inside * Math.sin(angle)),
          new THREE.Vector3(3.64 * Math.cos(angle), 0.160, 3.64 * Math.sin(angle))
        );
      }
      root.add(new THREE.LineSegments(
        vp.track(new THREE.BufferGeometry().setFromPoints(ticks)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x8cbbca }))
      ));

      const iArrow = vp.makeArrow3D(0xffb44f, 0.042);
      const rings = [0.87, 1.67, 2.47, 3.27].map(radius => {
        const ring = new THREE.Mesh(
          vp.track(new THREE.TorusGeometry(radius, 0.017, 10, 72)),
          vp.track(new THREE.MeshBasicMaterial({ color: 0x4999ed, transparent: true, opacity: 0.64 }))
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.18;
        root.add(ring);
        return ring;
      });
      // Tangent directional chevron cones on field circles indicating right-hand rule sense
      const chevronMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x2563eb, emissiveIntensity: 0.45, roughness: 0.25 }));
      const chevronGeo = vp.track(new THREE.ConeGeometry(0.065, 0.19, 10));
      const chevrons = [];
      for (const rad of [1.67, 2.47, 3.27]) {
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          const holder = new THREE.Group();
          holder.position.set(rad * Math.cos(a), 0.195, -rad * Math.sin(a));
          const cone = new THREE.Mesh(chevronGeo, chevronMat);
          cone.rotation.z = -Math.PI / 2;
          holder.add(cone);
          root.add(holder);
          chevrons.push({ holder, angle: a });
        }
      }

      const radialArm = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(3.23, 0.036, 0.113)), chassis, 1.94, 0.177, 0, radialArm);
      const gradGeo = vp.track(new THREE.BoxGeometry(0.013, 0.005, 0.087));
      for (let r = 0.5; r <= 3.5; r += 0.25) {
        const tick = addSolid(gradGeo, steel, r, 0.198, 0, radialArm, false);
        tick.scale.z = r % 0.5 === 0 ? 1 : 0.56;
      }
      root.add(radialArm);

      // Precision brass pocket compass probe with bezel rim, cardinal ticks, glass cover & moving AO
      const casing = new THREE.Group();
      addSolid(vp.track(new THREE.CylinderGeometry(0.285, 0.30, 0.05, 32)), chassis, 0, -0.02, 0, casing);
      addSolid(vp.track(new THREE.CylinderGeometry(0.255, 0.27, 0.085, 32)), brass, 0, 0, 0, casing);
      const bezel = addSolid(vp.track(new THREE.TorusGeometry(0.252, 0.022, 10, 32)), brass, 0, 0.048, 0, casing, false);
      bezel.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.221, 0.221, 0.013, 32)), ceramic, 0, 0.049, 0, casing, false);
      const cTickGeo = vp.track(new THREE.BoxGeometry(0.036, 0.008, 0.012));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const ct = addSolid(cTickGeo, i === 0 ? copper : chassis, 0.188 * Math.cos(a), 0.058, 0.188 * Math.sin(a), casing, false);
        ct.rotation.y = -a;
      }
      const needle = new THREE.Group();
      const tipGeo = vp.track(new THREE.ConeGeometry(0.046, 0.165, 12));
      for (const sign of [-1, 1]) {
        const tip = new THREE.Mesh(tipGeo, pbrMat(vp, 'steel', sign > 0 ? 0xd13b50 : 0x23589e));
        tip.rotation.z = -sign * Math.PI / 2;
        tip.position.set(sign * 0.077, 0.068, 0);
        needle.add(tip);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.026, 0.028, 0.028, 12)), brass, 0, 0.072, 0, casing, false);
      const lensCover = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.238, 0.238, 0.012, 28)), glass);
      lensCover.position.y = 0.088;
      casing.add(needle, lensCover);
      addContactAO(vp, casing, 0, -0.042, 0, 0.78, 0.78);
      root.add(casing);

      // Dual brass riser legs behind digital Hall-probe readout
      for (const dx of [-0.66, 0.86]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.036, 0.044, 0.28, 12)), brass, dx, 0.22, -3.40, root, false);
      }
      const bArrow = vp.makeArrow3D(0x68b9fc, 0.036);
      const readout = addInstrumentDisplay(vp, root, [0.10, 0.44, -3.34], 2.23, 0.69);
      const _simPtLight = new THREE.PointLight(0xfef08a, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { deck, base, psu, iArrow, bArrow, casing, needle, rings, chevrons, radialArm, readout, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.casing) return;
      const dir = Math.sign(st.I);
      ctx.rings.forEach(ring => {
        ring.visible = Boolean(dir);
        ring.material.opacity = 0.28 + Math.abs(st.I) * 0.028;
      });
      ctx.chevrons?.forEach(({ holder, angle }) => {
        holder.visible = Boolean(dir);
        if (dir) {
          const tx = -Math.sin(angle) * dir;
          const tz = -Math.cos(angle) * dir;
          holder.rotation.y = Math.atan2(-tz, tx);
        }
      });
      ctx.iArrow.set([0, dir > 0 ? 0.48 : 2.26, 0.17], [0, 1.78 * dir, 0]);
      const rad = deg2rad(st.angleDeg ?? 40);
      const px = st.r * Math.cos(rad);
      const pz = -st.r * Math.sin(rad);
      const tx = -Math.sin(rad) * dir;
      const tz = -Math.cos(rad) * dir;
      ctx.radialArm.rotation.y = rad;
      ctx.casing.position.set(px, 0.24, pz);
      ctx.needle.rotation.y = Math.atan2(-tz, tx);
      ctx.needle.visible = dir !== 0;
      ctx.bArrow.set([px, 0.31, pz], [tx * 0.86, 0, tz * 0.86]);
      const field = fmt(CONST.mu0 * Math.abs(st.I) / (2 * Math.PI * st.r) * 1e6, 2);
      ctx.readout.paint(field + '|' + st.I, g => {
        g.textAlign = 'left';
        g.font = '700 40px system-ui';
        g.fillStyle = '#eaf6ff';
        g.fillText('Manyetik alan', 24, 59);
        g.font = '650 48px system-ui';
        g.fillStyle = '#89d5ff';
        g.fillText(field + ' μT', 24, 124);
        g.textAlign = 'right';
        g.fillText(st.I + ' A', 488, 124);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.9 — Akım Geçen Çerçevenin Manyetik Alanda Dönmesi (3B DC Motor Torku)
   * ========================================================================= */
  {
    code: 'FİZ.11.2.9',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '3d',
    supports3D: true,
    title: 'Elektrik Motoru ve Manyetik Kuvvet',
    skill: 'FBAB9 • Bilimsel Model Oluşturma',
    outcome: 'Düzgün manyetik alan içinde üzerinden akım geçen iletken çerçevenin kenarlarına etki eden zıt yönlü manyetik kuvvet çiftinin dönme etkisini ve komütatörün sürekli dönüşteki rolünü analiz eder.',
    context: 'Elektrik motorlarında sabit mıknatıs kutupları arasına yerleştirilen akım taşıyan dikdörtgen çerçeve, karşılıklı kenarlara etki eden kuvvet çiftiyle döner ve yarım halka komütatör sayesinde aynı yönde dönmeyi sürdürür.',
    steps: [
      'Tahmin Et: Manyetik alanda akım geçen bir çerçeve komütatör olmadan sürekli aynı yönde dönmeye devam edebilir mi?',
      'Gözle: Komütatörü kapalı ve açık hâlde karşılaştır; ardından akım, manyetik alan ve sarım sayısını değiştirerek tork grafiğini izle.',
      'Açıkla: Çerçeve dik konumu geçerken tork yönünün neden tersine döndüğünü ve komütatörün sürekli dönüşü nasıl sağladığını açıkla.'
    ],
    misconception: 'Akım geçen bir çerçevenin komütatör olmadan da manyetik alanda sürekli aynı yönde dönebileceği sanılır; oysa her yarım turda akım yönü ters çevrilmezse kuvvet çifti çerçeveyi geri döndürür.',
    boundary: 'Düzgün manyetik alan ve sabit çerçeve alanı (0,02 m²) kullanılır. İki modda aynı sürtünme ve hava direnci modeli uygulanır. Başlangıç konumu ve hızı aynıdır.',
    legend: [
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.red, label: 'Kuvvet Çifti' },
      { color: PALETTE.amber, label: 'Akım ve Komütatör' }
    ],
    controls: [
      { id: 'I', label: 'Çerçeve Akımı', min: 0.5, max: 10.0, step: 0.5, default: 4.0, unit: 'A' },
      { id: 'B', label: 'Manyetik Alan', min: 0.2, max: 1.6, step: 0.1, default: 0.8, unit: 'T' },
      { id: 'N', label: 'Sarım Sayısı', min: 10, max: 200, step: 10, default: 60, unit: 'sarım' },
      {
        id: 'komutator',
        type: 'select',
        label: 'Komütatör',
        default: 'acik',
        options: [
          { value: 'acik', label: 'Komütatörlü' },
          { value: 'kapali', label: 'Komütatörsüz' }
        ]
      }
    ],
    presets: [
      { label: 'Temel Motor', values: { I: 4.0, B: 0.8, N: 60, komutator: 'acik' } },
      { label: 'Yüksek Tork', values: { I: 8.5, B: 1.4, N: 160, komutator: 'acik' } },
      { label: 'Komütatörsüz Salınım', values: { I: 4.0, B: 0.8, N: 60, komutator: 'kapali' } }
    ],
    probe: {
      question: 'Düzgün manyetik alan içindeki akım geçen çerçevede komütatör devre dışı bırakılırsa çerçevenin hareketi nasıl değişir?',
      options: [
        'Manyetik alana paralel konumda sabitlenir.',
        'Hiçbir kuvvet etki etmez.',
        'Sürekli daha hızlı döner.',
        'Dik konum çevresinde salınarak durur.'
      ],
      correct: 3,
      explanation: 'Komütatör olmadığında çerçeve alana dik konumu geçtikten sonra aynı sabit akım zıt yönde tork oluşturur; bu nedenle çerçeve dik konum çevresinde salınır.'
    },
    init(st) {
      st.theta = 0.25;
      st.omega = 0;
      st._acc = 0;
    },
    onControlChange(st, id) {
      st._acc = 0;
      if (id === 'komutator' || id === 'preset') {
        this.init(st);
      }
    },
    update(st, dt) {
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const J = 0.45;
      const fixedH = 1 / 480;
      st._acc += dt;
      while (st._acc >= fixedH - 1e-12) {
        const [dTheta, dOmega] = rk4Step([st.theta, st.omega], st.t || 0, fixedH, ([th, om]) => {
          const cNow = Math.cos(th);
          const tNow = hasComm ? tauMax * Math.abs(cNow) : tauMax * cNow;
          const dampingTorque = (0.65 + 0.35 * Math.abs(om)) * om;
          return [om, (tNow - dampingTorque) / J];
        });
        st.omega = dOmega;
        st.theta = ((dTheta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        st._acc -= fixedH;
      }
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 12.4);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const cosT = Math.cos(st.theta);
      const sinT = Math.sin(st.theta);
      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const cy = 0.35;
      const animT = st.t || 0;

      const benchY = -3.35;
      lab.drawLabBench(benchY, -6, 6, { thickness: 0.30, material: 'steel' });
      const left = lab.toScreen(-3.46, 2.06);
      const right = lab.toScreen(3.46, -1.94);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.36)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 107, 99, 0.20)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(left.x, left.y, right.x - left.x, right.y - left.y, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Brushed metallic Alnico stator pole shoes (N on left, S on right -> uniform B along +x)
      drawMagnetPoleShoe(lab, -4.3, cy, 1.35, 3.6, 'N', benchY);
      drawMagnetPoleShoe(lab, 4.3, cy, 1.35, 3.6, 'S', benchY);

      // Glowing magnetic field lines with animated flux chevrons from N -> S
      ctx.save();
      for (let y = cy - 1.4; y <= cy + 1.41; y += 0.7) {
        const sp1 = lab.toScreen(-3.55, y);
        const sp2 = lab.toScreen(3.55, y);
        const fGrad = ctx.createLinearGradient(sp1.x, sp1.y, sp2.x, sp2.y);
        fGrad.addColorStop(0, 'rgba(248, 113, 113, 0.50)');
        fGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.55)');
        fGrad.addColorStop(1, 'rgba(59, 130, 246, 0.60)');

        ctx.strokeStyle = fGrad;
        ctx.lineWidth = 4.2;
        ctx.globalAlpha = 0.22 + clamp(st.B * 0.14, 0, 0.25);
        ctx.beginPath();
        ctx.moveTo(sp1.x, sp1.y);
        ctx.lineTo(sp2.x, sp2.y);
        ctx.stroke();

        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.68;
        ctx.stroke();

        const u = ((animT * 0.42 + (y + 2) * 0.17) % 1 + 1) % 1;
        const mx = sp1.x + (sp2.x - sp1.x) * u;
        ctx.strokeStyle = '#93c5fd';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(mx - 5, sp1.y - 3.5);
        ctx.lineTo(mx + 4, sp1.y);
        ctx.lineTo(mx - 5, sp1.y + 3.5);
        ctx.stroke();
      }
      ctx.restore();

      const rLoop = 1.85;
      const xA = -rLoop * cosT;
      const yA = cy + rLoop * sinT;
      const xB = rLoop * cosT;
      const yB = cy - rLoop * sinT;

      const pA = lab.toScreen(xA, yA);
      const pB = lab.toScreen(xB, yB);
      const pO = lab.toScreen(0, cy);

      // Dashed circular rotor sweep guide & rotation direction arc
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, rLoop * lab.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Optical pickup and shaft encoder travel with the same angle used by the torque graph.
      const encoderR = clamp(lab.scale * 0.68, 25, 51);
      ctx.strokeStyle = lab.isDark ? '#a2bfb7' : '#557d71';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const offset = st.theta + i * Math.PI / 12;
        const short = i % 6 === 0 ? 5 : 2.5;
        ctx.moveTo(pO.x + (encoderR - short) * Math.cos(offset), pO.y + (encoderR - short) * Math.sin(offset));
        ctx.lineTo(pO.x + encoderR * Math.cos(offset), pO.y + encoderR * Math.sin(offset));
      }
      ctx.stroke();
      ctx.fillStyle = '#6e8e82';
      ctx.beginPath();
      ctx.roundRect(pO.x + encoderR - 3, pO.y - 7, 11, 14, 2.5);
      ctx.fill();

      // 3D-shaded copper armature cross-bar connecting active conductor arms A & B
      const barAng = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      const barLen = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      ctx.save();
      ctx.translate(pA.x, pA.y);
      ctx.rotate(barAng);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
      ctx.beginPath();
      ctx.roundRect(0, -3.5, barLen, 10, 4);
      ctx.fill();
      const armGrad = ctx.createLinearGradient(0, -5, 0, 5);
      armGrad.addColorStop(0, '#475569');
      armGrad.addColorStop(0.42, '#e2e8f0');
      armGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.roundRect(0, -4.5, barLen, 9, 4);
      ctx.fill();
      ctx.restore();

      // Stationary carbon commutator brush blocks + brass springs on left & right of hub
      const commR = 17;
      [-1, 1].forEach((side) => {
        const bx = pO.x + side * (commR + 5);
        // Carbon brush block
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(side < 0 ? bx - 10 : bx, pO.y - 6, 10, 12, 2);
        ctx.fill();
        ctx.stroke();
        // Polarity terminal dot (+ on left, - on right)
        ctx.fillStyle = side < 0 ? PALETTE.red : PALETTE.blue;
        ctx.beginPath();
        ctx.arc(bx + side * 14, pO.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Split-ring commutator (or continuous slip ring when disabled)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'butt';
      if (hasComm) {
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, st.theta + Math.PI * 0.5 + 0.18, st.theta + Math.PI * 1.5 - 0.18);
        ctx.stroke();
        ctx.strokeStyle = '#fcd34d';
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, st.theta + Math.PI * 1.5 + 0.18, st.theta + Math.PI * 2.5 - 0.18);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, commR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Steel rotor axle hub
      const hubGrad = ctx.createRadialGradient(pO.x - 2, pO.y - 2, 1, pO.x, pO.y, 8);
      hubGrad.addColorStop(0, '#f8fafc');
      hubGrad.addColorStop(0.6, '#94a3b8');
      hubGrad.addColorStop(1, '#334155');
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // 3D brushed copper active conductor cross-sections (⊙ out of page, ⊗ into page)
      const leftSideIsA = xA <= 0;
      const aCross = hasComm ? !leftSideIsA : false;
      const bCross = hasComm ? leftSideIsA : true;

      const drawWire = (pt, isCross) => {
        const wGrad = ctx.createRadialGradient(pt.x - 4, pt.y - 4, 2, pt.x, pt.y, 14);
        wGrad.addColorStop(0, '#fed7aa');
        wGrad.addColorStop(0.45, '#ea580c');
        wGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        if (isCross) {
          ctx.beginPath();
          ctx.moveTo(pt.x - 5, pt.y - 5);
          ctx.lineTo(pt.x + 5, pt.y + 5);
          ctx.moveTo(pt.x + 5, pt.y - 5);
          ctx.lineTo(pt.x - 5, pt.y + 5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.0, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawWire(pA, aCross);
      drawWire(pB, bCross);
      ctx.restore();

      // Twin analog gauges on the bench
      lab.drawAnalogGauge(-4.3, -2.4, 0.74, st.I, 10, 'Akım', 'A', PALETTE.amber, false);
      lab.drawAnalogGauge(4.3, -2.4, 0.74, tau, Math.max(0.5, tauMax), 'Tork', 'N·m', PALETTE.indigo, !hasComm);

      // Lorentz force couple vectors F₁ & F₂
      const fLen = 1.8 * Math.tanh(tauMax / 7);
      const dirA = hasComm ? (leftSideIsA ? 1 : -1) : 1;
      lab.drawVector(xA, yA, 0, dirA * fLen, { color: PALETTE.red, label: 'F₁' });
      lab.drawVector(xB, yB, 0, -dirA * fLen, { color: PALETTE.red, label: 'F₂' });
      lab.queueLabel('⊙ Dışa   ⊗ İçe', 0, -2.10, { color: lab.colors.textMuted });
      lab.queueLabel('Manyetik Alan (B)', 0, 2.7, { color: PALETTE.cyan });
      lab.queueLabel(hasComm ? 'Komütatör Aktif: Sürekli Dönüş' : 'Komütatörsüz: Salınım', 0, -2.55, {
        color: hasComm ? PALETTE.emerald : PALETTE.amber
      });

      lab.registerScrubHandle(
        'motor_current',
        -4.3,
        -2.4,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.I;
          st.I = clamp(Math.round((base - dyPx / 12) * 2) / 2, 0.5, 10.0);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Akım I', getValue: () => st.I }
      );
      lab.registerScrubHandle(
        'motor_field',
        4.3,
        cy,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.B;
          st.B = clamp(Math.round((base + dxPx / 45) * 10) / 10, 0.2, 1.6);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Alan B', getValue: () => st.B }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.6, 3.4, 6.2], [0, 0.6, 0]);
      vp.makeStudioBench(7.6, 3.4, -0.4);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const rotorY = 1.12;
      const tableY = -0.4;
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Heavy cast-iron motor bedplate & corner leveling bolts
      addSolid(vp.track(new THREE.BoxGeometry(6.6, 0.08, 2.75)), ironMat, 0, tableY + 0.04, 0);
      addContactAO(vp, root, 0, tableY + 0.004, 0, 6.9, 3.0);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.04, 0.04, 0.045, 6));
      for (const bx of [-3.05, 3.05]) {
        for (const bz of [-1.18, 1.18]) addSolid(boltGeo, brassMat, bx, tableY + 0.095, bz, root, false);
      }

      // Bearing journal stanchions with flanged bases, bearing caps & carbon brush bridge
      for (const bz of [-1.55, 1.55]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.46, 0.06, 0.34)), darkMat, 0, tableY + 0.03, bz);
        addContactAO(vp, root, 0, tableY + 0.004, bz, 0.62, 0.48);
        addSolid(vp.track(new THREE.BoxGeometry(0.24, 1.52, 0.16)), ironMat, 0, 0.36, bz);
        const bCap = addSolid(vp.track(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 16)), brassMat, 0, rotorY, bz);
        bCap.rotation.x = Math.PI / 2;
      }
      addSolid(vp.track(new THREE.BoxGeometry(0.74, 0.08, 0.22)), darkMat, 0, rotorY - 0.30, 1.38);
      addSolid(vp.track(new THREE.CylinderGeometry(0.03, 0.03, 1.24, 10)), steelMat, 0, rotorY - 0.90, 1.38);
      for (const bx of [-0.22, 0.22]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.11, 0.13, 0.25)), brassMat, bx, rotorY, 1.38);
        addSolid(vp.track(new THREE.BoxGeometry(0.075, 0.09, 0.18)), darkMat, bx, rotorY, 1.29, root, false);
        addSolid(vp.track(new THREE.BoxGeometry(0.06, 0.18, 0.08)), copperMat, bx, rotorY - 0.15, 1.38, root, false);
      }
      addBindingPostPair(vp, root, -0.22, 0.22, tableY + 0.08, 1.15);

      // Permanent stator magnets with cast-iron yoke shoes, laminated pole faces & clamping bolts
      for (const [sign, colHex] of [[-1, 0xdc2626], [1, 0x2563eb]]) {
        const mx = sign * 2.7;
        addSolid(vp.track(new THREE.BoxGeometry(1.18, 0.12, 2.38)), darkMat, mx, tableY + 0.14, 0);
        addContactAO(vp, root, mx, tableY + 0.084, 0, 1.35, 2.55);
        addSolid(vp.track(new THREE.BoxGeometry(0.95, 2.2, 2.2)), customMat(vp, { color: colHex, roughness: 0.30, metalness: 0.25 }), mx, 0.7, 0);
        addSolid(vp.track(new THREE.BoxGeometry(0.10, 1.92, 2.02)), steelMat, sign * 2.18, 0.7, 0);
        for (const bz of [-0.85, 0.85]) addSolid(boltGeo, brassMat, mx - sign * 0.35, tableY + 0.22, bz, root, false);
      }
      vp.addSceneLabel('N', [-2.7, 2.05, 0], '#fca5a5');
      vp.addSceneLabel('S', [2.7, 2.05, 0], '#93c5fd');

      // Corner DC bench power supply & jumper leads + dual rear gantry posts for readout
      addLabPowerSupply(vp, root, -2.55, tableY, 1.18, 0.35);
      addJumperCable(vp, root, [-2.18, tableY + 0.32, 1.36], [-0.22, tableY + 0.18, 1.15], 0.18, 0xef4444);
      addJumperCable(vp, root, [-2.12, tableY + 0.24, 1.46], [0.22, tableY + 0.18, 1.15], 0.22, 0x2563eb);
      for (const gx of [-1.05, 1.05]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.10, 0.055, 14)), ironMat, gx, tableY + 0.10, -1.12);
        addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.04, 2.62, 12)), steelMat, gx, 0.96, -1.12);
        const arm = addSolid(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 1.12, 10)), darkMat, gx, 2.26, -0.58);
        arm.rotation.x = Math.PI / 2;
      }

      for (const yOff of [-0.1, 0.7, 1.5]) {
        for (const zOff of [-0.55, 0.55]) {
          const bArr = vp.makeArrow3D(0x3b82f6, 0.022);
          bArr.set([-2.0, yOff, zOff], [4.0, 0, 0]);
        }
      }

      // Rotating armature copper coil group
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, rotorY, 0);

      const axle = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 16)),
        steelMat
      );
      axle.rotation.x = Math.PI / 2;
      axle.castShadow = true;
      rotorGroup.add(axle);

      const loops = [];
      const cuMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 }));
      const loopW = 2.4;
      const loopD = 1.8;
      for (let i = 0; i < 6; i++) {
        const off = (i - 2.5) * 0.045;
        const pts = [
          new THREE.Vector3(-loopW * 0.5 - off, 0, -loopD * 0.5),
          new THREE.Vector3(-loopW * 0.5 - off, 0, loopD * 0.5),
          new THREE.Vector3(loopW * 0.5 + off, 0, loopD * 0.5),
          new THREE.Vector3(loopW * 0.5 + off, 0, -loopD * 0.5),
          new THREE.Vector3(-loopW * 0.5 - off, 0, -loopD * 0.5)
        ];
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
        const meshLoop = new THREE.Mesh(vp.track(new THREE.TubeGeometry(curve, 36, 0.035, 8, false)), cuMat);
        meshLoop.castShadow = true;
        rotorGroup.add(meshLoop);
        loops.push(meshLoop);
      }

      // Split-ring commutator halves (komütatörlü) vs continuous slip rings (komütatörsüz) at front of axle
      const commMat1 = vp.track(new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.25 }));
      const commMat2 = vp.track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }));
      const commGroup = new THREE.Group();
      const comm1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 20, 1, false, 0.12, Math.PI - 0.24)), commMat1);
      const comm2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 20, 1, false, Math.PI + 0.12, Math.PI - 0.24)), commMat2);
      comm1.rotation.x = Math.PI / 2;
      comm2.rotation.x = Math.PI / 2;
      comm1.position.z = 1.25;
      comm2.position.z = 1.25;
      comm1.castShadow = true;
      comm2.castShadow = true;
      commGroup.add(comm1, comm2);

      const slipGroup = new THREE.Group();
      const slip1 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 24)), commMat1);
      const slip2 = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 24)), commMat2);
      slip1.rotation.x = Math.PI / 2;
      slip2.rotation.x = Math.PI / 2;
      slip1.position.z = 1.18;
      slip2.position.z = 1.33;
      slip1.castShadow = true;
      slip2.castShadow = true;
      slipGroup.add(slip1, slip2);
      slipGroup.visible = false;

      rotorGroup.add(commGroup, slipGroup);
      root.add(rotorGroup);

      // A keyed encoder disk on the shaft makes angle and direction visible.
      const encoder = new THREE.Group();
      encoder.position.z = 1.48;
      const codeDisk = addSolid(vp.track(new THREE.CylinderGeometry(0.345, 0.345, 0.049, 44)),
        pbrMat(vp, 'darkSteel', 0x3e635d), 0, 0, 0, encoder);
      codeDisk.rotation.x = Math.PI / 2;
      const slotGeo = vp.track(new THREE.BoxGeometry(0.025, 0.052, 0.005));
      for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI / 12;
        const slot = addSolid(slotGeo, i === 0 ? brassMat : steelMat,
          0.30 * Math.cos(angle), 0.30 * Math.sin(angle), 0.029, encoder, false);
        slot.rotation.z = angle - Math.PI / 2;
      }
      rotorGroup.add(encoder);
      const gateMat = customMat(vp, { color: 0x46716c, roughness: 0.46, metalness: 0.20 });
      addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.22, 0.10)), gateMat, 0.41, rotorY, 1.48);
      addSolid(vp.track(new THREE.BoxGeometry(0.12, 0.06, 0.15)), gateMat, 0.41, rotorY + 0.09, 1.48);
      const encoderLed = addSolid(vp.track(new THREE.SphereGeometry(0.026, 10, 8)),
        customMat(vp, { color: 0x95ccb6, emissive: 0x75aa95, emissiveIntensity: 0.2 }),
        0.407, rotorY + 0.108, 1.55, root, false);

      // Live Lorentz force couple arrows on the two active arms
      const arrowF1 = vp.makeArrow3D(0xef4444, 0.036);
      const arrowF2 = vp.makeArrow3D(0xef4444, 0.036);
      const arrowI1 = vp.makeArrow3D(0xf59e0b, 0.028);
      const arrowI2 = vp.makeArrow3D(0xf59e0b, 0.028);
      const readout = addInstrumentDisplay(vp, root, [0, 2.55, 0], 2.55, 0.72);

      const _simPtLight = new THREE.PointLight(0xfef08a, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { rotorGroup, loops, commGroup, slipGroup, arrowF1, arrowF2, arrowI1, arrowI2, readout, encoder, encoderLed, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.rotorGroup) return;
      const theta = st.theta || 0;
      const hasComm = st.komutator !== 'kapali';
      const showVec = vp?.showVectors !== false;
      ctx.rotorGroup.rotation.z = -theta;
      ctx.encoderLed.material.emissiveIntensity = 0.20 + 0.73 * Math.pow(Math.abs(Math.cos(12 * theta)), 7);
      if (ctx.commGroup) ctx.commGroup.visible = hasComm;
      if (ctx.slipGroup) ctx.slipGroup.visible = !hasComm;

      const visLoops = clamp(Math.ceil((st.N / 200) * 6), 1, 6);
      ctx.loops.forEach((lp, idx) => { lp.visible = idx < visLoops; });

      const rArm = 1.2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const ax = -rArm * cosT;
      const ay = ctx.rotorGroup.position.y + rArm * sinT;
      const bx = rArm * cosT;
      const by = ctx.rotorGroup.position.y - rArm * sinT;

      const tauMax = st.N * st.B * st.I * 0.02;
      const fLen = 1.8 * Math.tanh(tauMax / 7);
      const leftIsA = ax <= 0;
      const signA = hasComm ? (leftIsA ? 1 : -1) : 1;

      ctx.arrowF1.set([ax, ay, 0], showVec ? [0, signA * fLen, 0] : [0, 0, 0]);
      ctx.arrowF2.set([bx, by, 0], showVec ? [0, -signA * fLen, 0] : [0, 0, 0]);
      ctx.arrowI1.set([ax, ay, -signA * 0.45], showVec ? [0, 0, signA * 0.9] : [0, 0, 0]);
      ctx.arrowI2.set([bx, by, signA * 0.45], showVec ? [0, 0, -signA * 0.9] : [0, 0, 0]);

      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const tauStr = fmt(tau, 3);
      const rpm = fmt(st.omega * 30 / Math.PI, 0);
      ctx.readout?.paint(`${hasComm}|${tauStr}|${rpm}`, g => {
        g.textAlign = 'left';
        g.font = '700 33px system-ui';
        g.fillStyle = hasComm ? '#86efac' : '#fcd34d';
        g.fillText(hasComm ? 'Komütatör Aktif' : 'Komütatörsüz (Salınım)', 20, 52);
        g.font = '650 38px system-ui';
        g.fillStyle = '#e2e8f0';
        g.fillText(`Tork  ${tauStr} N·m`, 20, 100);
        g.font = '550 25px system-ui';
        g.fillText(`${rpm} dev/dk`, 20, 132);
      });
    },
    measure(st) {
      const A = 0.02;
      const tauMax = st.N * st.B * st.I * A;
      const hasComm = st.komutator !== 'kapali';
      const cosT = Math.cos(st.theta);
      const tau = hasComm ? tauMax * Math.abs(cosT) : tauMax * cosT;
      const deg = ((rad2deg(st.theta) % 360) + 360) % 360;
      const rpm = (st.omega * 60) / (2 * Math.PI);
      const fArm = st.N * st.B * st.I * 0.14;

      return {
        metrics: [
          { label: 'Anlık Tork', value: fmt(tau, 3), unit: 'N·m' },
          { label: 'En Büyük Tork', value: fmt(tauMax, 3), unit: 'N·m' },
          { label: 'Kenar Kuvveti', value: fmt(fArm, 2), unit: 'N' },
          { label: 'İşaretli Dönme Hızı', value: fmt(rpm, 1), unit: 'dev/dk' },
          { label: 'Çerçeve Açısı', value: fmt(deg, 0), unit: '°' }
        ],
        headers: ['Akım (A)', 'Alan (T)', 'Sarım', 'Açı (°)', 'Tork (N·m)', 'Hız (dev/dk)'],
        row: [fmt(st.I, 1), fmt(st.B, 1), fmt(st.N, 0), fmt(deg, 0), fmt(tau, 3), fmt(rpm, 1)],
        plot: {
          title: 'Tork – Dönme Açısı',
          xLabel: 'Açı (°)',
          yLabel: 'Tork (N·m)',
          xMin: 0,
          xMax: 360,
          yMin: hasComm ? 0 : -Math.max(0.5, tauMax * 1.18),
          yMax: Math.max(0.5, tauMax * 1.18),
          color: PALETTE.indigo,
          curveFn: (d) => hasComm ? tauMax * Math.abs(Math.cos(deg2rad(d))) : tauMax * Math.cos(deg2rad(d)),
          point: { x: deg, y: tau }
        }
      };
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.13 — İdeal Transformatör
   * ========================================================================= */
  {
    code: 'FİZ.11.2.13',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'İdeal Transformatör',
    skill: 'FBAB12 • Sistem Analizi',
    outcome: 'Giriş ve çıkış sargılarının sarım sayılarını değiştirerek gerilim ve akım ölçümlerini karşılaştırır. Gözlemlerinden transformatörlerin nerede ve neden kullanıldığını açıklar.',
    context: 'Şehir şebekesinde gerilimi yükselten ve ev aletlerinde düşüren lamine demir çekirdekli transformatör.',
    steps: [
      'Tahmin Et: İkincil sarım sayısı artırıldığında çıkış gerilimi yükselirse ideal transformatörde çıkış akımı da aynı oranda artar mı?',
      'Gözle: Temel görünümde V₁, N₁ ve N₂ değerlerini değiştirip V₂, I₁ ve I₂ okumalarını karşılaştır; istersen zenginleştirme düzeyinde yük direncini ve gücü incele.',
      'Açıkla: Yükseltici ve alçaltıcı transformatörlerde gerilim–akım arasındaki ters oranı enerji (güç) korunumuyla açıkla.'
    ],
    sources: [
      { label: 'OpenStax · Elektrik iletiminde transformatörler', url: 'https://openstax.org/books/physics/pages/20-2-motors-generators-and-transformers' }
    ],
    misconception: 'Yükseltici transformatörde çıkış gerilimi giriş geriliminden yüksek, çıkış akımı ise giriş akımından düşüktür. Çıkış sarım sayısı değiştirilirken yük sabit tutulursa üst üste yapılan ölçümlerde çıkış gerilimi ve çıkış akımı birlikte artabilir.',
    enrichment: true,
    boundary: 'Alternatif gerilim uygulanır ve kayıplar ihmal edilir. Gösterilen gerilim ve akım etkin değerlerdir. Yük direnci, aktarılan güç ve dönüştürme oranı ayrıntıları zenginleştirme görünümündedir.',
    legend: [
      { color: PALETTE.amber, label: 'Primer Sargı' },
      { color: PALETTE.emerald, label: 'Sekonder Sargı' },
      { color: PALETTE.cyan, label: 'Manyetik Akı' }
    ],
    controls: [
      {
        id: 'lesson',
        label: 'İnceleme düzeyi',
        type: 'select',
        default: 'core',
        options: [
          { value: 'core', label: 'Sarım ve gerilim oranı' },
          { value: 'advanced', label: 'Yük direnci ve güç · zenginleştirme' }
        ]
      },
      { id: 'Vp', label: 'Birincil Gerilim', min: 20, max: 240, step: 10, default: 120, unit: 'V' },
      { id: 'Np', label: 'Birincil Sarım Sayısı', min: 50, max: 1000, step: 25, default: 200, unit: 'sarım' },
      { id: 'Ns', label: 'İkincil Sarım Sayısı', min: 50, max: 1000, step: 25, default: 400, unit: 'sarım' },
      { id: 'RL', label: 'Yük Direnci', min: 10, max: 200, step: 10, default: 60, unit: 'Ω', visibleWhen: (st) => st.lesson === 'advanced' }
    ],
    presets: [
      { label: 'Yükseltici', values: { Vp: 120, Np: 200, Ns: 400, RL: 60 } },
      { label: 'Alçaltıcı', values: { Vp: 120, Np: 200, Ns: 100, RL: 60 } },
      { label: 'Eşit Sarım', values: { Vp: 120, Np: 200, Ns: 200, RL: 60 } }
    ],
    probe: {
      question: 'Çıkış sargısında giriş sargısından daha çok sarım varsa çıkış gerilimi nasıl değişir?',
      options: ['Yükselir.', 'Düşer.', 'Aynı kalır.', 'Sıfır olur.'],
      correct: 0,
      explanation: 'İdeal yükseltici transformatörün çıkışında daha yüksek gerilim ölçülür.'
    },
    init(st) {
      st.phase = 0;
    },
    update(st, dt) {
      st.phase = (st.phase + dt * 4.2) % (Math.PI * 2);
    },
    render2D(lab, st) {
      lab.setView(0, -0.1, 13.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;

      const { Vs, Is, Ip, P } = idealTransformer(st);
      const flux = Math.sin(st.phase);
      const iWave = Math.cos(st.phase);

      lab.drawLabBench(-3.05, -6.4, 6.2, { thickness: 0.44, ticks: false });
      lab.drawBlock(0, -2.78, 11.7, 0.26, { color: '#406561' });
      for (const x of [-4.85, 0, 4.55]) {
        lab.drawBlock(x, -2.54, x === 0 ? 4.85 : 2.45, 0.21, { color: '#6b8580' });
      }
      const stripStart = lab.toScreen(-3.25, 3.28);
      const stripEnd = lab.toScreen(3.25, 2.54);
      ctx.save();
      ctx.fillStyle = '#132c30';
      ctx.strokeStyle = '#74a49b';
      ctx.beginPath();
      ctx.roundRect(stripStart.x, stripStart.y, stripEnd.x - stripStart.x, stripEnd.y - stripStart.y, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`GİRİŞ  ${fmt(st.Vp, 1)} V`, -1.86, 2.91, { color: PALETTE.amber });
      lab.queueLabel(`ÇIKIŞ  ${fmt(Vs, 1)} V`, 1.86, 2.91, { color: PALETTE.emerald });

      // Physically closed laminated core with alternating magnetic flux.
      const outerW = 4.5, outerH = 3.5, legW = 0.88;
      lab.drawLaminatedCore(0, 0.25, outerW, outerH, legW, {
        flux,
        phase: st.phase,
        showFluxAlways: true
      });

      if (st.lesson === 'advanced') {
        lab.drawVector(-1.05, 0.55, 0.96, 0, { color: PALETTE.amber, width: 3 });
        lab.drawVector(0.09, 0.55, 0.96, 0, { color: PALETTE.emerald, width: 3 });
        lab.queueLabel(`Güç aktarımı: ${fmt(P, 1)} W`, 0, -0.1, { color: lab.colors.text, bold: true });
      }

      // 2. Wire-by-wire 3D-shaded helical copper windings around Primary & Secondary legs
      const pLegX = -(outerW - legW) * 0.5;
      const sLegX = +(outerW - legW) * 0.5;
      const visNp = clamp(Math.round(4 + st.Np / 55), 5, 22);
      const visNs = clamp(Math.round(4 + st.Ns / 55), 5, 22);

      lab.drawCopperCoil(pLegX, 0.25, legW, 2.05, visNp, {
        phase: st.phase,
        current: iWave * clamp(Ip / 3, 0.2, 1),
        tint: 'copper'
      });
      lab.drawCopperCoil(sLegX, 0.25, legW, 2.05, visNs, {
        phase: st.phase,
        current: iWave * clamp(Is / 3, 0.2, 1),
        tint: 'emerald'
      });

      // 3. Insulated braided laboratory test leads (Primary left & Secondary right)
      const drawLead = (x1, y1, x2, y2, color) => {
        const a = lab.toScreen(x1, y1);
        const b = lab.toScreen(x2, y2);
        const mx = (a.x + b.x) * 0.5;
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 2);
        ctx.bezierCurveTo(mx, a.y + 2, mx, b.y + 2, b.x, b.y + 2);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
        ctx.stroke();
        ctx.restore();
      };

      // Primary leads (AC Source red/black terminals at y = 0.25 ± 2.15*0.25 -> 0.7875 / -0.2875,
      // with return path routed in series through the analog primary ammeter I_p)
      const acTermX = -4.85 + 2.2 * 0.5;
      const acTopY = 0.25 + 2.15 * 0.25;
      const acBotY = 0.25 - 2.15 * 0.25;
      drawLead(acTermX, acTopY, pLegX - 0.54, 1.20, '#ef4444');
      drawLead(acTermX, acBotY, -4.38, -1.45, '#64748b');
      drawLead(-4.10, -1.80, pLegX - 0.54, -0.70, '#64748b');
      drawBezierChargeBeads(lab, acTermX, acTopY, pLegX - 0.54, 1.20, st.phase, Ip / 3, '#f59e0b');
      drawBezierChargeBeads(lab, -4.10, -1.80, pLegX - 0.54, -0.70, st.phase + Math.PI, Ip / 3, '#94a3b8');

      // Secondary leads connected strictly to the E27 Lamp Holder Socket's Left & Right Brass Binding Posts + parallel Voltmeter taps
      const bulbX = 4.55, bulbY = 1.25, bulbR = 0.54;
      const sockTermY = bulbY - bulbR * 1.42;
      const sockTermL = bulbX - bulbR * 0.82;
      const sockTermR = bulbX + bulbR * 0.82;
      drawLead(sLegX + 0.54, 1.24, sockTermL, sockTermY, '#10b981');
      drawLead(sLegX + 0.54, -0.74, sockTermR, sockTermY, '#64748b');
      drawBezierChargeBeads(lab, sLegX + 0.54, 1.24, sockTermL, sockTermY, -st.phase, Is / 3, '#10b981');
      drawBezierChargeBeads(lab, sLegX + 0.54, -0.74, sockTermR, sockTermY, -st.phase + Math.PI, Is / 3, '#94a3b8');
      // Parallel Voltmeter tap leads from socket terminals down to V_s analog meter
      drawLead(sockTermL, sockTermY, 4.15, -0.82, '#10b981');
      drawLead(sockTermR, sockTermY, 4.95, -0.82, '#64748b');

      // 4. Realistic AC Power Supply with Live Sine-Wave Oscilloscope (Left)
      lab.drawACSource(-4.85, 0.25, 2.2, 2.15, st.phase, st.Vp, PALETTE.amber);

      // 5. Realistic Analog Primary Ammeter (Bottom-Left)
      lab.drawAnalogGauge(-4.85, -2.05, 0.84, Ip, Math.max(10, Ip * 1.35), 'Iₚ', 'A', PALETTE.amber);

      // 6. Realistic Incandescent Load Bulb in E27 Socket glowing with real power P = Vs^2 / RL (Right)
      const bulbBrightness = clamp(Math.pow(P / 350, 0.55), 0.08, 1.15);
      lab.drawIncandescentBulb(bulbX, bulbY, bulbR, bulbBrightness, {
        label: st.lesson === 'advanced' ? `Yük (${fmt(st.RL, 0)} Ω)` : `Yük (${fmt(P, 0)} W)`
      });

      // 7. Realistic Analog Secondary Voltmeter (Bottom-Right)
      lab.drawAnalogGauge(4.55, -1.65, 0.96, Vs, Math.max(250, Vs * 1.25), 'Vₛ', 'V', PALETTE.emerald);

      // Clean collision-free labels
      lab.queueLabel(`Primer: ${st.Np}`, pLegX, -1.92, { color: PALETTE.amber });
      lab.queueLabel(`Sekonder: ${st.Ns}`, sLegX, -1.92, { color: PALETTE.emerald });
      lab.queueLabel('Manyetik Akı', 0, 2.28, { color: PALETTE.cyan });

      if (st.lesson === 'advanced') {
        const pBarL = lab.toScreen(-1.15, -2.55);
        const pBarR = lab.toScreen(1.15, -2.55);
        const bw = pBarR.x - pBarL.x;
        const pFrac = clamp(P / 1200, 0.06, 1);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(226, 232, 240, 0.85)';
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pBarL.x, pBarL.y - 7, bw, 14, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.roundRect(pBarL.x + 2, pBarL.y - 5, Math.max(4, (bw - 4) * pFrac), 10, 3);
        ctx.fill();
        ctx.restore();
      }

      // Direct on-apparatus touch-scrub handles (drag directly on coils, AC source, or bulb!)
      lab.registerScrubHandle('tf_np', pLegX, 0.25, (dx, dy) => {
        st.Np = clamp(Math.round((st.Np + (dx - dy) * 2.4) / 25) * 25, 50, 1000);
        if (st.syncUI) st.syncUI();
      }, { radius: 28, color: PALETTE.amber, hint: '⇄ Nₚ' });

      lab.registerScrubHandle('tf_ns', sLegX, 0.25, (dx, dy) => {
        st.Ns = clamp(Math.round((st.Ns + (dx - dy) * 2.4) / 25) * 25, 50, 1000);
        if (st.syncUI) st.syncUI();
      }, { radius: 28, color: PALETTE.emerald, hint: '⇄ Nₛ' });

      lab.registerScrubHandle('tf_vp', -4.85, 0.25, (dx, dy) => {
        st.Vp = clamp(Math.round((st.Vp + (dx - dy) * 0.9) / 10) * 10, 20, 240);
        if (st.syncUI) st.syncUI();
      }, { radius: 30, color: PALETTE.amber, hint: '⇄ Vₚ' });

      if (st.lesson === 'advanced') {
        lab.registerScrubHandle('tf_rl', 4.55, 1.18, (dx, dy) => {
          st.RL = clamp(Math.round((st.RL + (dx - dy) * 0.6) / 10) * 10, 10, 200);
          if (st.syncUI) st.syncUI();
        }, { radius: 24, color: PALETTE.emerald, hint: '⇄ R_L' });
      }
    },
    measure(st) {
      const { ratio, Vs, Is, Ip, P } = idealTransformer(st);
      const typeTxt = st.Ns > st.Np ? 'Yükseltici' : st.Ns < st.Np ? 'Alçaltıcı' : 'Eşit Sarım';

      const detail = st.lesson === 'advanced';
      const metrics = [
        { label: 'İkincil Gerilim (Etkin)', value: fmt(Vs, 1), unit: 'V' },
        { label: 'Birincil Akım (Etkin)', value: fmt(Ip, 2), unit: 'A' },
        { label: 'İkincil Akım (Etkin)', value: fmt(Is, 2), unit: 'A' },
        { label: 'Birincil Gerilim (Etkin)', value: fmt(st.Vp, 1), unit: 'V' },
        { label: 'Tür', value: typeTxt, unit: '' }
      ];
      if (detail) {
        metrics.push(
          { label: 'Dönüştürme Oranı (N₂/N₁)', value: fmt(ratio, 2), unit: '×' },
          { label: 'Aktarılan Güç (P)', value: fmt(P, 1), unit: 'W' }
        );
      }
      return {
        metrics,
        headers: detail
          ? ['V₁ (V)', 'N₁', 'N₂', 'N₂/N₁', 'R (Ω)', 'V₂ (V)', 'I₁ (A)', 'I₂ (A)', 'P (W)', 'Tür']
          : ['V₁ (V)', 'N₁', 'N₂', 'V₂ (V)', 'I₁ (A)', 'I₂ (A)', 'Tür'],
        row: detail
          ? [fmt(st.Vp, 0), fmt(st.Np, 0), fmt(st.Ns, 0), fmt(ratio, 2), fmt(st.RL, 0), fmt(Vs, 1), fmt(Ip, 2), fmt(Is, 2), fmt(P, 1), typeTxt]
          : [fmt(st.Vp, 0), fmt(st.Np, 0), fmt(st.Ns, 0), fmt(Vs, 1), fmt(Ip, 2), fmt(Is, 2), typeTxt],
        plot: {
          title: 'İkincil Gerilim – Sarım Sayısı',
          xLabel: 'İkincil Sarım Sayısı N₂',
          yLabel: 'Gerilim V₂ (V)',
          xMin: 50,
          xMax: 1000,
          yMin: 0,
          yMax: Math.max(60, Math.ceil((st.Vp * (1000 / Math.max(1, st.Np))) * 1.1)),
          color: PALETTE.amber,
          primaryLabel: `V₂ = V₁ · (N₂ / ${fmt(st.Np, 0)})`,
          secondaryLabel: `Birincil gerilim (V₁ = ${fmt(st.Vp, 0)} V)`,
          secondaryColor: PALETTE.blue,
          curveFn: (n2) => st.Vp * (n2 / Math.max(1, st.Np)),
          secondaryFn: () => st.Vp,
          point: { x: st.Ns, y: Vs }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.15, 3.28, 7.5], [0, 0.91, 0], 1.10);
      const root = vp.simRoot;
      addBench(vp, 7.4, 2.95, -0.99);
      const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.15, 0.20, 1.43)), pbrMat(vp, 'darkSteel'));
      base.position.set(0, -0.89, 0);
      base.receiveShadow = true;
      root.add(base);
      const cover = new THREE.Mesh(vp.track(new THREE.BoxGeometry(3.7, 0.055, 0.67)), pbrMat(vp, 'steel'));
      cover.position.set(0, 1.99, 0);
      root.add(cover);
      for (const x of [-1.59, 1.59]) {
        const collar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.89, 0.11, 0.94)), pbrMat(vp, 'darkSteel'));
        collar.position.set(x, 1.38, 0);
        const lower = collar.clone();
        lower.position.y = -0.15;
        root.add(collar, lower);
      }
      addLabPowerSupply(vp, root, -2.79, -0.99, 0.36);
      const powerA = [-2.53, -0.78, 0.73], powerB = [-2.77, -0.78, 0.73];
      addJumperCable(vp, root, powerA, [-1.5, -0.15, 0.45], 0.09, 0xf59e0b);
      addJumperCable(vp, root, powerB, [-1.5, 1.39, 0.45], 0.23, 0xbc373b);
      const readout = addInstrumentDisplay(vp, root, [0, 2.83, 0.15], 3.56, 1.34);
      const supportGeo = vp.track(new THREE.BoxGeometry(0.055, 0.56, 0.055));
      for (const x of [-1.36, 1.36]) {
        const support = new THREE.Mesh(supportGeo, pbrMat(vp, 'darkSteel'));
        support.position.set(x, 2.16, -0.01);
        root.add(support);
      }
      const bulbStand = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.24, 1.27, 22)), pbrMat(vp, 'darkSteel'));
      bulbStand.position.set(2.55, -0.36, 0);
      const fitting = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 22)), pbrMat(vp, 'brass'));
      fitting.position.set(2.55, 0.23, 0);
      root.add(bulbStand, fitting);
      addJumperCable(vp, root, [1.5, -0.15, 0.45], [2.45, 0.04, 0.18], 0.16, 0x35b592);
      addJumperCable(vp, root, [1.5, 1.39, 0.45], [2.65, 0.15, 0.18], 0.25, 0x16839e);
      // Each stamping is a single frame around a common magnetic circuit.
      const frame = new THREE.Shape();
      frame.moveTo(-1.8, -0.8);
      frame.lineTo(1.8, -0.8);
      frame.lineTo(1.8, 2);
      frame.lineTo(-1.8, 2);
      frame.closePath();
      const window = new THREE.Path();
      window.moveTo(-1.2, -0.2);
      window.lineTo(-1.2, 1.4);
      window.lineTo(1.2, 1.4);
      window.lineTo(1.2, -0.2);
      window.closePath();
      frame.holes.push(window);
      const lamination = vp.track(new THREE.ExtrudeGeometry(frame, { depth: 0.037, bevelEnabled: false }));
      const plates = new THREE.Group();
      for (let i = 0; i < 14; i++) {
        const plate = new THREE.Mesh(lamination, pbrMat(vp, i % 2 === 0 ? 'steel' : 'darkSteel'));
        plate.position.z = -0.3 + i * 0.043;
        plate.castShadow = plate.receiveShadow = true;
        plates.add(plate);
      }
      const fluxArrows = [-0.51, 1.72].map(() => vp.makeArrow3D(0x37bdde, 0.025));
      const pCoil = new THREE.Group();
      const sCoil = new THREE.Group();
      const ringGeo = vp.track(new THREE.TorusGeometry(0.51, 0.032, 10, 30));
      const pMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.3 }));
      const sMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.5, roughness: 0.3 }));
      const maxTurns = 22;
      const pRings = [];
      const sRings = [];
      for (let i = 0; i < maxTurns; i++) {
        const pr = new THREE.Mesh(ringGeo, pMat);
        pr.rotation.x = Math.PI / 2;
        pCoil.add(pr);
        pRings.push(pr);
        const sr = new THREE.Mesh(ringGeo, sMat);
        sr.rotation.x = Math.PI / 2;
        sCoil.add(sr);
        sRings.push(sr);
      }
      const loadBulbMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.6, roughness: 0.2 }));
      const loadBulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.28, 18, 16)), loadBulbMat);
      loadBulb.position.set(2.55, 0.6, 0);
      root.add(plates, pCoil, sCoil, loadBulb);
      const _simPtLight = new THREE.PointLight(0xfef08a, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { pRings, sRings, plates, fluxArrows, loadBulbMat, readout, lastNp: -1, lastNs: -1, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.pRings) return;
      const syncPool = (rings, xPos, count) => {
        const turns = clamp(Math.round(count / 44), 3, rings.length);
        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          if (i < turns) {
            r.visible = true;
            const y = -0.1 + (1.4 * i) / Math.max(1, turns - 1);
            r.position.set(xPos, y, 0);
          } else {
            r.visible = false;
          }
        }
      };
      if (ctx.lastNp !== st.Np) {
        syncPool(ctx.pRings, -1.5, st.Np);
        ctx.lastNp = st.Np;
      }
      if (ctx.lastNs !== st.Ns) {
        syncPool(ctx.sRings, 1.5, st.Ns);
        ctx.lastNs = st.Ns;
      }
      const { Vs, Ip, Is, P, ratio } = idealTransformer(st);
      ctx.loadBulbMat.emissiveIntensity = clamp(Math.log10(1 + P) * 0.65, 0, 2.8);
      const flux = Math.sin(st.phase);
      ctx.fluxArrows.forEach((arrow, index) => {
        const direction = index === 0 ? -flux : flux;
        arrow.set([-0.39 * direction, index === 0 ? -0.51 : 1.72, 0.37], [0.78 * direction, 0, 0]);
        arrow.group.visible = Math.abs(flux) > 0.025;
      });
      const readout = [fmt(st.Vp, 1), fmt(Vs, 1), fmt(Ip, 2), fmt(Is, 2), fmt(ratio, 2), st.Np, st.Ns];
      ctx.readout.paint(readout.join('/'), g => {
        g.fillStyle = '#6b938b';
        g.fillRect(253, 24, 2, 139);
        for (const [x, color, label, volts, amps, turns] of [
          [20, '#f3bb76', 'GİRİŞ', readout[0], readout[2], st.Np],
          [273, '#8ae9c4', 'ÇIKIŞ', readout[1], readout[3], st.Ns]
        ]) {
          g.fillStyle = color;
          g.font = '650 23px system-ui';
          g.fillText(`${label} · ${turns} sarım`, x, 53, 221);
          g.font = '700 44px system-ui';
          g.fillText(`${volts} V`, x, 111, 220);
          g.fillStyle = '#e2efe8';
          g.font = '550 24px system-ui';
          g.fillText(`${amps} A`, x, 152, 218);
        }
        g.fillStyle = '#a7c8be';
        g.font = '550 19px system-ui';
        g.textAlign = 'center';
        g.fillText(`N₂/N₁ = ${readout[4]}`, 256, 181);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
