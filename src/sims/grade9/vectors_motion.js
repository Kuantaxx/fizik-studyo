import * as studioArt from '../studio_illustration.js';
/**
 * 9. Sınıf Fizik — Kuvvet ve Hareket (Vektörler ve Hareket Temelleri)
 * TYMM: FİZ.9.2.4, FİZ.9.2.2, FİZ.9.2.3, FİZ.9.2.6
 */
import { CONST, clamp, deg2rad, rad2deg, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addContactAO, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { drawInstrumentPill } from './g9_visual_kit.js';

const FORCE_CART_LIMIT = 7.2;
const BUMPER_RESTITUTION = 0.45;

function advanceForceCart(state, acceleration, dt) {
  let remaining = dt;
  // Resolve the first time the cart reaches either bumper, including a return to the same bumper.
  while (remaining > 1e-9) {
    const { x, vx } = state;
    const againstBumper = Math.abs(x) === FORCE_CART_LIMIT && vx === 0 && acceleration * x > 0;
    if (againstBumper) return;

    let hitTime = Infinity;
    let hitSide = 0;
    let hitSpeed = 0;
    for (const side of [-1, 1]) {
      const gap = side * FORCE_CART_LIMIT - x;
      const speedSquared = vx * vx + 2 * acceleration * gap;
      if (speedSquared <= 0) continue;
      const incoming = side * Math.sqrt(speedSquared);
      const sum = vx + incoming;
      const time = gap === 0 && vx * side < 0
        ? (acceleration === 0 ? Infinity : (incoming - vx) / acceleration)
        : (sum === 0 ? Infinity : 2 * gap / sum);
      if (time >= 0 && time <= remaining && time < hitTime) {
        hitTime = time;
        hitSide = side;
        hitSpeed = incoming;
      }
    }

    if (hitSide === 0) {
      state.x = clamp(x + vx * remaining + 0.5 * acceleration * remaining ** 2,
        -FORCE_CART_LIMIT, FORCE_CART_LIMIT);
      state.vx = vx + acceleration * remaining;
      return;
    }

    state.x = hitSide * FORCE_CART_LIMIT;
    const rebound = -BUMPER_RESTITUTION * hitSpeed;
    // Below 1 mm/s a cart pressed against a bumper comes to rest there.
    state.vx = Math.abs(rebound) < 0.001 && acceleration * hitSide > 0 ? 0 : rebound;
    remaining -= hitTime;
  }
}

function drawDashedLine(lab, wx1, wy1, wx2, wy2, color, dash = [6, 5], width = 1.6, alpha = 0.78) {
  const p1 = lab.toScreen(wx1, wy1);
  const p2 = lab.toScreen(wx2, wy2);
  const ctx = lab.ctx;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.restore();
}

export const GRADE9_VECTORS_MOTION = [
  /* =========================================================================
   * 1. FİZ.9.2.4 — HERO DEFAULT: 2B Vektör Toplama
   * ========================================================================= */
  {
    code: 'FİZ.9.2.4',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'Vektörlerin Toplanması ve Bileşenlerine Ayrılması',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'İki boyutlu kartezyen koordinat sisteminde vektörlerin bileşkesini uç uca ekleme, paralelkenar ve dik bileşenlere ayırma yöntemleriyle belirler.',
    context: 'İki boyutlu kareli koordinat düzleminde aynı noktaya etki eden iki kuvvetin bileşkesini uç uca ekleme, paralelkenar ve dik bileşenlere ayırma yöntemleriyle belirleyin.',
    steps: [
      'Tahmin Et: İki vektörün büyüklüğünü sabit tutup aralarındaki açıyı 0°’den 180°’ye artırdığında bileşkenin nasıl değişeceğini tahmin et.',
      'Gözle: A ve B vektörlerinin açılarını değiştir; uç uca ekleme ve paralelkenar gösterimleri arasında geçip bileşke uzunluğunu not al.',
      'Açıkla: Bileşkenin ne zaman en büyük, ne zaman en küçük değerini aldığını ve iki farklı çizim yönteminin neden aynı sonucu verdiğini açıkla.'
    ],
    misconception: 'Öğrenciler sıklıkla bileşke vektör büyüklüğünün her zaman iki vektörün doğrudan toplamına eşit olduğunu sanır; oysa aralarındaki açı farkı arttıkça bileşke küçülür.',
    boundary: 'Vektörleri kareli düzlemde toplayın. Dik bileşenleri ızgaradan okuyabilirsiniz. Açılar vektörlerin yönünü ayarlamak için kullanılır.',
    legend: [
      { color: PALETTE.red, label: 'A Vektörü' },
      { color: PALETTE.blue, label: 'B Vektörü' },
      { color: PALETTE.emerald, label: 'Bileşke (R)' },
      { color: PALETTE.amber, label: 'Dik Bileşenler' }
    ],
    controls: [
      { id: 'magA', label: 'A Büyüklüğü', min: 1, max: 10, step: 0.5, default: 6, unit: 'N' },
      { id: 'angA', label: 'A Açısı', min: 0, max: 360, step: 5, default: 25, unit: '°' },
      { id: 'magB', label: 'B Büyüklüğü', min: 1, max: 10, step: 0.5, default: 5, unit: 'N' },
      { id: 'angB', label: 'B Açısı', min: 0, max: 360, step: 5, default: 115, unit: '°' },
      {
        id: 'viewMode',
        label: 'Gösterim',
        type: 'select',
        default: 'all',
        options: [
          { value: 'all', label: 'Tümü' },
          { value: 'tip', label: 'Uç Uca' },
          { value: 'para', label: 'Paralelkenar' },
          { value: 'comp', label: 'Dik Bileşenler' }
        ]
      }
    ],
    presets: [
      { label: 'Dik', values: { magA: 6, angA: 0, magB: 8, angB: 90, viewMode: 'all' } },
      { label: 'Eşit 120°', values: { magA: 6, angA: 0, magB: 6, angB: 120, viewMode: 'para' } },
      { label: 'Zıt Yön', values: { magA: 8, angA: 20, magB: 5, angB: 200, viewMode: 'tip' } },
      { label: 'Sıfır Bileşke', values: { magA: 6, angA: 0, magB: 6, angB: 180, viewMode: 'para' } },
      { label: 'Bileşen Analizi', values: { magA: 7, angA: 35, magB: 5, angB: 130, viewMode: 'comp' } }
    ],
    probe: {
      question: 'Büyüklükleri 6 N ve 8 N olan iki kuvvet arasındaki açı 90° ise bileşke kuvvetin büyüklüğü kaç N olur?',
      options: ['2 N', '10 N', '14 N', '48 N'],
      correct: 1,
      explanation: 'Aralarında 90° bulunan dik vektörlerin bileşkesi dik üçgenin hipotenüs uzunluğuna karşılık gelir; 6-8-10 özel dik üçgeninden bileşke 10 N bulunur.'
    },
    init(state) {
      state.ringX = 0;
      state.ringY = 0;
      state.ringVx = 0;
      state.ringVy = 0;
    },
    update(state, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const radA = deg2rad(state.angA);
      const radB = deg2rad(state.angB);
      const rx = state.magA * Math.cos(radA) + state.magB * Math.cos(radB);
      const ry = state.magA * Math.sin(radA) + state.magB * Math.sin(radB);
      const rMag = Math.hypot(rx, ry);
      const maxOff = 0.34;
      const targetMag = rMag > 0.05 ? clamp(rMag / 14, 0.18, 1) * maxOff : 0;
      const tx = rMag > 0.05 ? (rx / rMag) * targetMag : 0;
      const ty = rMag > 0.05 ? (ry / rMag) * targetMag : 0;
      const k = 95;
      const damp = 14;
      state.ringVx = (state.ringVx || 0) + (k * (tx - (state.ringX || 0)) - damp * (state.ringVx || 0)) * step;
      state.ringVy = (state.ringVy || 0) + (k * (ty - (state.ringY || 0)) - damp * (state.ringVy || 0)) * step;
      state.ringX = clamp((state.ringX || 0) + state.ringVx * step, -maxOff * 1.2, maxOff * 1.2);
      state.ringY = clamp((state.ringY || 0) + state.ringVy * step, -maxOff * 1.2, maxOff * 1.2);
    },
    render2D(lab, state) {
      const radA = deg2rad(state.angA);
      const radB = deg2rad(state.angB);
      const ax = state.magA * Math.cos(radA);
      const ay = state.magA * Math.sin(radA);
      const bx = state.magB * Math.cos(radB);
      const by = state.magB * Math.sin(radB);
      const rx = ax + bx;
      const ry = ay + by;
      const rMag = Math.hypot(rx, ry);
      const radR = Math.atan2(ry, rx);
      const rDeg = (rad2deg(radR) + 360) % 360;
      const mode = state.viewMode || 'all';
      const signed = (v, d = 1) => `${v > 0.005 ? '+' : ''}${fmt(v, d)}`;

      // Keep the pointer-to-world transform stable while a vector end is being dragged.
      if (!state.vectorFrame || !lab._activeHandle) {
        const xMin = Math.min(-6, ax, bx, rx);
        const xMax = Math.max(6, ax, bx, rx);
        const yMin = Math.min(-4, ay, by, ry);
        const yMax = Math.max(6, ay, by, ry);
        state.vectorFrame = [
          (xMin + xMax) / 2,
          (yMin + yMax) / 2 - 0.35,
          Math.max(22, xMax - xMin + 5),
          '',
          Math.max(13.5, yMax - yMin + 4.8)
        ];
      }
      lab.setView(...state.vectorFrame);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const isDark = lab.isDark;
      const pO = lab.toScreen(0, 0);
      const pA = lab.toScreen(ax, ay);
      const pB = lab.toScreen(bx, by);
      const pR = lab.toScreen(rx, ry);

      // Crisp 1 N unit Cartesian square grid (kareli düzlem) so components can be read directly
      {
        const wLeft = Math.floor(lab.toWorld(0, 0).x) - 1;
        const wRight = Math.ceil(lab.toWorld(lab.width, 0).x) + 1;
        const wTop = Math.ceil(lab.toWorld(0, 0).y) + 1;
        const wBot = Math.floor(lab.toWorld(0, lab.height).y) - 1;
        ctx.save();
        for (let gx = wLeft; gx <= wRight; gx += 1) {
          if (gx === 0) continue;
          const px = lab.toScreen(gx, 0).x;
          const major = gx % 2 === 0;
          ctx.strokeStyle = major
            ? (isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.20)')
            : (isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(100, 116, 139, 0.10)');
          ctx.lineWidth = major ? 1.1 : 0.75;
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, lab.height);
          ctx.stroke();
        }
        for (let gy = wBot; gy <= wTop; gy += 1) {
          if (gy === 0) continue;
          const py = lab.toScreen(0, gy).y;
          const major = gy % 2 === 0;
          ctx.strokeStyle = major
            ? (isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.20)')
            : (isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(100, 116, 139, 0.10)');
          ctx.lineWidth = major ? 1.1 : 0.75;
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(lab.width, py);
          ctx.stroke();
        }
        ctx.restore();
      }

      lab.drawAxes('x (N)', 'y (N)');

      // Translucent shaded parallelogram with right-angle marker when A ⊥ B
      if (mode === 'all' || mode === 'para') {
        ctx.save();
        const pGrad = ctx.createLinearGradient(pO.x, pO.y, pR.x, pR.y);
        pGrad.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.07)' : 'rgba(16, 185, 129, 0.06)');
        pGrad.addColorStop(0.55, isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(16, 185, 129, 0.13)');
        pGrad.addColorStop(1, isDark ? 'rgba(16, 185, 129, 0.26)' : 'rgba(5, 150, 105, 0.20)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pA.x, pA.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.closePath();
        ctx.fill();

        const magProd = state.magA * state.magB;
        if (magProd > 0.2 && Math.abs((ax * bx + ay * by) / magProd) < 0.025) {
          const sq = 0.85;
          const uax = ax / state.magA, uay = ay / state.magA;
          const ubx = bx / state.magB, uby = by / state.magB;
          const s1 = lab.toScreen(uax * sq, uay * sq);
          const s2 = lab.toScreen((uax + ubx) * sq, (uay + uby) * sq);
          const s3 = lab.toScreen(ubx * sq, uby * sq);
          ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.85)' : 'rgba(180, 83, 9, 0.82)';
          ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(245, 158, 11, 0.14)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.lineTo(s3.x, s3.y);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.lineTo(s3.x, s3.y);
          ctx.stroke();
        }
        ctx.restore();

        drawDashedLine(lab, ax, ay, rx, ry, PALETTE.blue, [6, 4], 1.7, 0.78);
        drawDashedLine(lab, bx, by, rx, ry, PALETTE.red, [6, 4], 1.7, 0.78);
      }

      // Tip-to-tail shifted B vector with triangle fill and ghost B at origin
      if (mode === 'tip') {
        ctx.save();
        const tGrad = ctx.createLinearGradient(pO.x, pO.y, pR.x, pR.y);
        tGrad.addColorStop(0, isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(37, 99, 235, 0.06)');
        tGrad.addColorStop(1, isDark ? 'rgba(16, 185, 129, 0.20)' : 'rgba(5, 150, 105, 0.16)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pA.x, pA.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        drawDashedLine(lab, 0, 0, bx, by, PALETTE.blue, [4, 5], 1.5, 0.45);
        drawDashedLine(lab, bx, by, rx, ry, PALETTE.slate, [3, 4], 1.2, 0.40);
        lab.drawVector(ax, ay, bx, by, { color: PALETTE.blue, label: `B (${fmt(state.magB, 1)} N)`, width: 3.1 });
      }

      // Orthogonal component projections: show A and B components in 'comp' mode, plus R components
      if (mode === 'comp') {
        drawDashedLine(lab, ax, 0, ax, ay, PALETTE.red, [4, 4], 1.3, 0.55);
        drawDashedLine(lab, 0, ay, ax, ay, PALETTE.red, [4, 4], 1.3, 0.55);
        drawDashedLine(lab, bx, 0, bx, by, PALETTE.blue, [4, 4], 1.3, 0.55);
        drawDashedLine(lab, 0, by, bx, by, PALETTE.blue, [4, 4], 1.3, 0.55);
        if (Math.abs(ax) > 0.25) lab.drawVector(0, 0.12, ax, 0, { color: PALETTE.red, label: 'Aₓ', width: 1.9 });
        if (Math.abs(ay) > 0.25) lab.drawVector(0.12, 0, 0, ay, { color: PALETTE.red, label: 'A_y', width: 1.9 });
        if (Math.abs(bx) > 0.25) lab.drawVector(0, -0.12, bx, 0, { color: PALETTE.blue, label: 'Bₓ', width: 1.9 });
        if (Math.abs(by) > 0.25) lab.drawVector(-0.12, 0, 0, by, { color: PALETTE.blue, label: 'B_y', width: 1.9 });
      }
      if (mode === 'all' || mode === 'comp') {
        const pRx = lab.toScreen(rx, 0);
        const pRy = lab.toScreen(0, ry);
        ctx.save();
        if (Math.abs(rx) > 0.25 && Math.abs(ry) > 0.25) {
          ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.06)' : 'rgba(217, 119, 6, 0.05)';
          ctx.fillRect(Math.min(pO.x, pR.x), Math.min(pO.y, pR.y), Math.abs(pR.x - pO.x), Math.abs(pR.y - pO.y));
        }
        for (const pt of [pRx, pRy]) {
          ctx.fillStyle = PALETTE.amber;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        drawDashedLine(lab, rx, 0, rx, ry, PALETTE.amber, [5, 4], 1.6, 0.8);
        drawDashedLine(lab, 0, ry, rx, ry, PALETTE.amber, [5, 4], 1.6, 0.8);
        if (Math.abs(rx) > 0.25) {
          lab.drawVector(0, 0, rx, 0, { color: PALETTE.amber, label: `Rₓ (${signed(rx, 1)})`, width: 2.5 });
        }
        if (Math.abs(ry) > 0.25) {
          lab.drawVector(0, 0, 0, ry, { color: PALETTE.amber, label: `R_y (${signed(ry, 1)})`, width: 2.5 });
        }
      }

      // Clean angle arcs from +x axis
      if (state.angA > 4 && state.angA < 356) {
        lab.drawAngleArc(0, 0, 1.35, 0, radA, '', PALETTE.red);
      }
      if (rMag > 0.5) {
        const normR = radR < 0 ? radR + Math.PI * 2 : radR;
        if (normR > 0.08 && normR < Math.PI * 2 - 0.08) {
          lab.drawAngleArc(0, 0, 2.05, 0, normR, 'θ_R', PALETTE.emerald);
        }
      }

      // Primary vectors anchored coherently at the origin
      lab.drawVector(0, 0, ax, ay, { color: PALETTE.red, label: `A (${fmt(state.magA, 1)} N)`, width: 3.3 });
      if (mode !== 'tip') {
        lab.drawVector(0, 0, bx, by, { color: PALETTE.blue, label: `B (${fmt(state.magB, 1)} N)`, width: 3.3 });
      }
      if (rMag > 0.08) {
        lab.drawVector(0, 0, rx, ry, { color: PALETTE.emerald, label: `R (${fmt(rMag, 2)} N)`, width: 3.9 });
      }
      if (rMag < 1e-9) lab.queueLabel('Bileşke sıfır · Yön tanımsız', 0, -1.25, { color: PALETTE.emerald });

      // Origin application point (anchored directly where A, B and R meet)
      ctx.save();
      ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
      ctx.strokeStyle = rMag < 0.05 ? PALETTE.emerald : '#f59e0b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rMag < 0.05 ? PALETTE.emerald : '#f59e0b';
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Top-right component breakdown pill in 'comp' mode (clear of top-left telemetry HUD)
      if (mode === 'comp') {
        const compTxt = `A: (${signed(ax, 1)}, ${signed(ay, 1)}) N  |  B: (${signed(bx, 1)}, ${signed(by, 1)}) N  |  R: (${signed(rx, 1)}, ${signed(ry, 1)}) N`;
        ctx.save();
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        const cw = Math.min(lab.width - 28, ctx.measureText(compTxt).width + 20);
        const cx = lab.width - (lab.insets?.right || 12) - cw - 8;
        const cy = (lab.insets?.top || 12) + 8;
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, 24, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(compTxt, cx + cw * 0.5, cy + 12.5, cw - 12);
        ctx.restore();
      }

      // Bottom-center live measurement bar showing active method & resultant readings
      {
        const modeNames = { all: 'Tüm Yöntemler', tip: 'Uç Uca Ekleme', para: 'Paralelkenar', comp: 'Dik Bileşenler' };
        const angTxt = rMag < 1e-9 ? 'Tanımsız' : `${fmt((Math.round(rDeg * 10) % 3600) / 10, 1)}°`;
        const barTxt = `${modeNames[mode] || 'Tüm Yöntemler'}   |   |R|: ${fmt(rMag, 2)} N   |   Açı: ${angTxt}   |   Rₓ: ${signed(rx, 2)} N · R_y: ${signed(ry, 2)} N`;
        ctx.save();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const bw = Math.min(lab.width - 28, ctx.measureText(barTxt).width + 24);
        const bxBar = (lab.width - bw) * 0.5;
        const byBar = lab.height - (lab.insets?.bottom || 12) - 34;
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bxBar, byBar, bw, 25, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(barTxt, bxBar + bw * 0.5, byBar + 13, bw - 14);
        ctx.restore();
      }

      // Subtle glowing halo collars behind draggable vector tip knobs
      const bHandleX = mode === 'tip' ? rx : bx;
      const bHandleY = mode === 'tip' ? ry : by;
      for (const [hx, hy, colIn, colOut] of [
        [ax, ay, 'rgba(239, 68, 68, 0.34)', 'rgba(239, 68, 68, 0)'],
        [bHandleX, bHandleY, 'rgba(59, 130, 246, 0.34)', 'rgba(59, 130, 246, 0)']
      ]) {
        const hp = lab.toScreen(hx, hy);
        ctx.save();
        const hg = ctx.createRadialGradient(hp.x, hp.y, 4, hp.x, hp.y, 17);
        hg.addColorStop(0, colIn);
        hg.addColorStop(1, colOut);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draggable tip handles for A and B
      lab.registerHandle('knobA', ax, ay, (wx, wy) => {
        const m = clamp(Math.round(Math.hypot(wx, wy) * 2) / 2, 1, 10);
        let a = Math.round(rad2deg(Math.atan2(wy, wx)) / 5) * 5;
        if (a < 0) a += 360;
        state.magA = m;
        state.angA = a % 360;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 11 });

      lab.registerHandle('knobB', bHandleX, bHandleY, (wx, wy) => {
        const dx = mode === 'tip' ? wx - ax : wx;
        const dy = mode === 'tip' ? wy - ay : wy;
        const m = clamp(Math.round(Math.hypot(dx, dy) * 2) / 2, 1, 10);
        let a = Math.round(rad2deg(Math.atan2(dy, dx)) / 5) * 5;
        if (a < 0) a += 360;
        state.magB = m;
        state.angB = a % 360;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.blue, radius: 11 });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.4, 10.8, 9.5], [0, -.38, 0], 1.12);

      // The fixed 20 N scale includes the largest supported resultant.
      const sc = 0.24;
      const deckRadius = 20 * sc + 0.30;
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');

      const tableGroup = new THREE.Group();
      vp.simRoot.add(tableGroup);

      // Stepped precision laboratory force-table deck + cast-iron collar skirt & tripod column
      const deck = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(deckRadius, deckRadius + 0.11, 0.10, 64)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.28 }))
      );
      deck.position.set(0, -0.02, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      const subSkirt = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(deckRadius * 0.92, deckRadius * 0.86, 0.11, 48)),
        ironMat
      );
      subSkirt.position.set(0, -0.125, 0);
      const pedestal = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.46, 0.62, 0.56, 28)), ironMat);
      pedestal.position.set(0, -0.45, 0);
      tableGroup.add(deck, subSkirt, pedestal);
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const leg = new THREE.Mesh(vp.track(new THREE.BoxGeometry(2.85, 0.11, 0.28)), ironMat);
        leg.position.set(Math.cos(ang) * 1.48, -0.68, Math.sin(ang) * 1.48);
        leg.rotation.y = -ang;
        const pad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 16)), brassMat);
        pad.position.set(Math.cos(ang) * 2.82, -0.74, Math.sin(ang) * 2.82);
        tableGroup.add(leg, pad);
      }

      // Brushed-brass double protractor bezel rim + inner anodized trim lip
      const rim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(deckRadius + 0.02, 0.065, 16, 72)), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.036, 0);
      rim.castShadow = true;
      rim.receiveShadow = true;
      const innerLip = new THREE.Mesh(vp.track(new THREE.TorusGeometry(deckRadius - 0.26, 0.02, 10, 72)), steelMat);
      innerLip.rotation.x = Math.PI / 2;
      innerLip.position.set(0, 0.033, 0);
      tableGroup.add(rim, innerLip);

      // 36 engraved radial brass/steel compass graduation ticks every 10 degrees
      const tickMinorGeo = vp.track(new THREE.BoxGeometry(0.14, 0.014, 0.026));
      const tickMajorGeo = vp.track(new THREE.BoxGeometry(0.24, 0.020, 0.044));
      const lugGeo = vp.track(new THREE.CylinderGeometry(0.068, 0.076, 0.055, 16));
      for (let deg = 0; deg < 360; deg += 10) {
        const rad = deg2rad(deg);
        const isCardinal = deg % 90 === 0;
        const isMajor = deg % 30 === 0;
        const rMid = deckRadius - (isMajor ? 0.13 : 0.10);
        const tick = new THREE.Mesh(isMajor ? tickMajorGeo : tickMinorGeo, isMajor ? brassMat : steelMat);
        tick.position.set(Math.cos(rad) * rMid, 0.036, -Math.sin(rad) * rMid);
        tick.rotation.y = rad;
        tableGroup.add(tick);
        if (isCardinal) {
          const lug = new THREE.Mesh(lugGeo, brassMat);
          lug.position.set(Math.cos(rad) * (deckRadius + 0.05), 0.052, -Math.sin(rad) * (deckRadius + 0.05));
          lug.castShadow = true;
          tableGroup.add(lug);
        }
      }

      for (let rN = 5; rN <= 20; rN += 5) {
        const ring = new THREE.Mesh(
          vp.track(new THREE.RingGeometry(rN * sc - 0.016, rN * sc + 0.016, 64)),
          vp.track(new THREE.MeshBasicMaterial({
            color: rN === 20 ? 0x94a3b8 : 0x556e7a,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: rN === 20 ? 0.78 : 0.52
          }))
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.034;
        tableGroup.add(ring);
      }

      // Machined tiered central brass vector anchor hub + hex bolts + contact AO
      addContactAO(vp, tableGroup, 0, 0.033, 0, 0.92, 0.92);
      const hubFlange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.32, 0.37, 0.045, 28)), darkMat);
      hubFlange.position.set(0, 0.052, 0);
      hubFlange.castShadow = true;
      hubFlange.receiveShadow = true;
      const hubCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.22, 0.055, 24)), steelMat);
      hubCollar.position.set(0, 0.092, 0);
      hubCollar.castShadow = true;
      const originPin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.135, 24, 18)), brassMat);
      originPin.position.set(0, 0.14, 0);
      originPin.castShadow = true;
      tableGroup.add(hubFlange, hubCollar, originPin);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 6));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const b = new THREE.Mesh(boltGeo, brassMat);
        b.position.set(Math.cos(a) * 0.27, 0.08, Math.sin(a) * 0.27);
        tableGroup.add(b);
      }

      // Sliding rim vernier pulley clamps tracking A, B and resultant R angles
      const makeRimClamp = (hex) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.14, 0.26)), darkMat);
        body.position.set(0.08, 0.045, 0);
        body.castShadow = true;
        const wheel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 18)), steelMat);
        wheel.position.set(0.20, 0.10, 0);
        wheel.castShadow = true;
        const knob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 14)), brassMat);
        knob.rotation.z = Math.PI / 2;
        knob.position.set(0.24, 0.02, 0);
        const badge = new THREE.Mesh(
          vp.track(new THREE.SphereGeometry(0.055, 14, 12)),
          vp.track(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.45, roughness: 0.25 }))
        );
        badge.position.set(0.06, 0.135, 0);
        g.add(body, wheel, knob, badge);
        vp.simRoot.add(g);
        return g;
      };
      const clampA = makeRimClamp(0xff817e);
      const clampB = makeRimClamp(0x78baff);
      const clampR = makeRimClamp(0x55e9b3);

      // Reference axes on X-Z plane
      const axMat = vp.track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 }));
      const xGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-deckRadius, 0.05, 0), new THREE.Vector3(deckRadius, 0.05, 0)
      ]));
      const zGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.05, -deckRadius), new THREE.Vector3(0, 0.05, deckRadius)
      ]));
      vp.simRoot.add(new THREE.Line(xGeo, axMat), new THREE.Line(zGeo, axMat));

      const arrowA = vp.makeArrow3D(0xff817e, 0.052, { overlay: true });
      const arrowB = vp.makeArrow3D(0x78baff, 0.052, { overlay: true });
      const arrowBGhost = vp.makeArrow3D(0x6994c8, 0.026, { overlay: true });
      const arrowR = vp.makeArrow3D(0x55e9b3, 0.058, { overlay: true });
      const arrowRx = vp.makeArrow3D(0xffd070, 0.034, { overlay: true });
      const arrowRy = vp.makeArrow3D(0xffd070, 0.034, { overlay: true });
      const labels = [['A', '#ff9d98'], ['B', '#9ecfff'], ['R', '#89f4cd']]
        .map(([name, color]) => vp.addSceneLabel(name, [0, 0, 0], color));

      const guidePos = new Float32Array(12 * 3);
      const guideGeo = vp.track(new THREE.BufferGeometry());
      guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePos, 3));
      const guideMat = vp.track(new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 }));
      const guideLines = new THREE.LineSegments(guideGeo, guideMat);
      guideLines.frustumCulled = false;
      vp.simRoot.add(guideLines);

      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { arrowA, arrowB, arrowBGhost, arrowR, arrowRx, arrowRy, clampA, clampB, clampR, deckRadius, guideGeo, guidePos, labels, sc };
    },
    update3D(vp, ctx, state) {
      if (!ctx || !ctx.arrowA) return;
      const { sc } = ctx;
      const radA = deg2rad(state.angA);
      const radB = deg2rad(state.angB);
      const ax = state.magA * Math.cos(radA) * sc;
      const az = -state.magA * Math.sin(radA) * sc;
      const bx = state.magB * Math.cos(radB) * sc;
      const bz = -state.magB * Math.sin(radB) * sc;
      const rx = ax + bx;
      const rz = az + bz;
      const y = 0.12;
      const mode = state.viewMode || 'all';

      ctx.arrowA.set([0, y, 0], [ax, 0, az]);
      if (mode === 'tip') {
        ctx.arrowB.set([ax, y, az], [bx, 0, bz]);
        ctx.arrowBGhost.set([0, y - 0.02, 0], [bx, 0, bz]);
      } else {
        ctx.arrowB.set([0, y, 0], [bx, 0, bz]);
        ctx.arrowBGhost.set([0, y, 0], [0, 0, 0]);
      }
      ctx.arrowR.set([0, y + 0.03, 0], [rx, 0, rz]);
      const tipX = mode === 'tip' ? ax * 0.76 + bx * 0.69 : bx * 0.82;
      const tipZ = mode === 'tip' ? az * 0.76 + bz * 0.69 : bz * 0.82;
      ctx.labels[0].position.set(ax * 0.82, 0.36, az * 0.82 + 0.18);
      ctx.labels[1].position.set(tipX, 0.36, tipZ - 0.19);
      const rLen = Math.hypot(rx, rz);
      ctx.labels[2].position.set(rx, 0.40, rz);
      ctx.labels[2].visible = rLen > 0.10;
      const placeClamp = (cl, ang, vis) => {
        if (!cl) return;
        cl.visible = vis;
        if (!vis) return;
        const dr = ctx.deckRadius || 5.1;
        cl.position.set(Math.cos(ang) * dr, 0, -Math.sin(ang) * dr);
        cl.rotation.y = ang;
      };
      placeClamp(ctx.clampA, radA, state.magA > 0.1);
      placeClamp(ctx.clampB, radB, state.magB > 0.1);
      placeClamp(ctx.clampR, Math.atan2(-rz, rx), rLen > 0.10);

      const showComp = mode === 'all' || mode === 'comp';
      ctx.arrowRx.set([0, y - 0.02, 0], showComp ? [rx, 0, 0] : [0, 0, 0]);
      ctx.arrowRy.set([0, y - 0.02, 0], showComp ? [0, 0, rz] : [0, 0, 0]);

      const p = ctx.guidePos;
      p.fill(0);
      if (mode === 'all' || mode === 'para') {
        p[0] = ax; p[1] = y; p[2] = az; p[3] = rx; p[4] = y; p[5] = rz;
        p[6] = bx; p[7] = y; p[8] = bz; p[9] = rx; p[10] = y; p[11] = rz;
      } else if (mode === 'tip') {
        p[6] = bx; p[7] = y; p[8] = bz; p[9] = rx; p[10] = y; p[11] = rz;
      }
      if (showComp) {
        p[12] = rx; p[13] = y; p[14] = 0; p[15] = rx; p[16] = y; p[17] = rz;
        p[18] = 0; p[19] = y; p[20] = rz; p[21] = rx; p[22] = y; p[23] = rz;
      }
      ctx.guideGeo.attributes.position.needsUpdate = true;
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const radA = deg2rad(state.angA);
      const radB = deg2rad(state.angB);
      const ax = state.magA * Math.cos(radA);
      const ay = state.magA * Math.sin(radA);
      const bx = state.magB * Math.cos(radB);
      const by = state.magB * Math.sin(radB);
      const rx = ax + bx;
      const ry = ay + by;
      const rMag = Math.hypot(rx, ry);
      const rAng = (rad2deg(Math.atan2(ry, rx)) + 360) % 360;
      const angleLabel = rMag < 1e-9 ? '—' : fmt((Math.round(rAng * 10) % 3600) / 10, 1);
      let dTheta = Math.abs(state.angA - state.angB) % 360;
      if (dTheta > 180) dTheta = 360 - dTheta;

      return {
        metrics: [
          { label: 'Bileşke |R|', value: fmt(rMag, 2), unit: 'N' },
          { label: 'Bileşke Açısı', value: angleLabel, unit: rMag < 1e-9 ? '' : '°' },
          { label: 'Yatay Bileşen', value: fmt(rx, 2), unit: 'N' },
          { label: 'Düşey Bileşen', value: fmt(ry, 2), unit: 'N' }
        ],
        headers: ['|A| (N)', 'θ_A (°)', '|B| (N)', 'θ_B (°)', 'Δθ (°)', '|R| (N)', 'θ_R (°)'],
        row: [fmt(state.magA, 1), fmt(state.angA, 0), fmt(state.magB, 1), fmt(state.angB, 0), fmt(dTheta, 1), fmt(rMag, 2), angleLabel],
        plot: {
          title: 'Bileşke – Açı Farkı',
          xLabel: 'Açı Farkı (°)',
          yLabel: 'Bileşke (N)',
          xMin: 0,
          xMax: 180,
          yMin: 0,
          yMax: Math.max(12, state.magA + state.magB + 2),
          color: PALETTE.emerald,
          curveFn: (deg) => Math.sqrt(
            Math.max(0, state.magA * state.magA + state.magB * state.magB + 2 * state.magA * state.magB * Math.cos(deg2rad(deg)))
          ),
          point: { x: dTheta, y: rMag }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.2.2 — Skaler (Kütle Terazisi) ve Vektörel Büyüklük (Kuvvet Masası)
   * ========================================================================= */
  {
    code: 'FİZ.9.2.2',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Skaler ve Vektörel Nicelikler',
    skill: 'FBAB2 • Nicelikleri Sınıflandırma ve Karşılaştırma (KB2.7)',
    outcome: 'Fiziksel nicelikleri skaler ve vektörel olarak sınıflandırır; skaler toplam ile vektörel bileşke arasındaki farkı karşılaştırır.',
    context: 'Farklı skaler–vektörel örnek çiftlerini (Kütle↔Kuvvet, Alınan Yol↔Yer Değiştirme, Hacim↔Bileşke Hız) yan yana karşılaştırın: skaler toplam yönden bağımsızken vektörel bileşke açıya bağlıdır.',
    steps: [
      'Tahmin Et: Seçtiğin örnek çiftinde skaler toplam ile aralarında açı bulunan iki vektörün bileşkesi aynı kuralla mı bulunur? Önce tahminini belirle.',
      'Gözle: Örnek çiftleri arasında geçiş yap (Kütle↔Kuvvet, Yol↔Yer Değiştirme, Hacim↔Hız); solda skaler toplamın yönden etkilenmediğini, sağda θ açısı değiştikçe bileşkenin değiştiğini izle.',
      'Açıkla: Farklı fiziksel niceliklerde skaler toplama ile vektörel bileşke arasındaki ortak temel farkı gözlemlerinle açıkla.'
    ],
    misconception: 'Kütle, alınan yol ve hacim gibi skaler büyüklüklere yön atfetmek veya kuvvet, yer değiştirme ve hız gibi vektörel büyüklükleri açıya bakmadan doğrudan toplamak yaygın bir kavram yanılgısıdır.',
    boundary: 'Her örnek çiftinde sol panel skaler toplamı, sağ panel üstten görünümde yatay düzlemdeki vektörel bileşkeyi gösterir; sürtünme ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Skaler Nicelik' },
      { color: PALETTE.red, label: '1. Vektör' },
      { color: PALETTE.blue, label: '2. Vektör' },
      { color: PALETTE.emerald, label: 'Vektörel Bileşke' }
    ],
    controls: [
      {
        id: 'pair',
        label: 'Örnek Çifti',
        type: 'select',
        default: 'mass_force',
        options: [
          { value: 'mass_force', label: 'Kütle ↔ Kuvvet' },
          { value: 'dist_disp', label: 'Alınan Yol ↔ Yer Değiştirme' },
          { value: 'vol_vel', label: 'Hacim ↔ Bileşke Hız' }
        ]
      },
      { id: 'm1', label: 'Skaler 1 (m₁ / d₁ / V₁)', min: 1, max: 10, step: 0.5, default: 4, unit: 'br' },
      { id: 'm2', label: 'Skaler 2 (m₂ / d₂ / V₂)', min: 1, max: 10, step: 0.5, default: 3, unit: 'br' },
      { id: 'F1', label: 'Vektör 1 (F₁ / Δx₁ / v₁)', min: 1, max: 10, step: 0.5, default: 6, unit: 'br' },
      { id: 'F2', label: 'Vektör 2 (F₂ / Δx₂ / v₂)', min: 1, max: 10, step: 0.5, default: 8, unit: 'br' },
      { id: 'theta', label: 'Vektörler Açısı θ', min: 0, max: 180, step: 5, default: 90, unit: '°' }
    ],
    presets: [
      { label: 'Kütle ↔ Dik Kuvvet', values: { pair: 'mass_force', m1: 4, m2: 3, F1: 6, F2: 8, theta: 90 } },
      { label: 'Yol ↔ Yer Değiştirme', values: { pair: 'dist_disp', m1: 6, m2: 8, F1: 6, F2: 8, theta: 90 } },
      { label: 'Geri Dönüş (180°)', values: { pair: 'dist_disp', m1: 6, m2: 6, F1: 6, F2: 6, theta: 180 } },
      { label: 'Hacim ↔ Nehir Hızı', values: { pair: 'vol_vel', m1: 4, m2: 3, F1: 8, F2: 6, theta: 90 } }
    ],
    probe: {
      question: 'Aşağıdaki büyüklük çiftlerinden hangisi sırasıyla SKALER ve VEKTÖREL olarak doğru sınıflandırılmıştır?',
      options: [
        'Kuvvet — Kütle',
        'Kütle — Yer Değiştirme',
        'Hız — İvme',
        'Sürat — Sıcaklık'
      ],
      correct: 1,
      explanation: 'Kütle yalnızca sayı ve birimle ifade edilen skaler bir büyüklüktür; yer değiştirme ise başlangıçtan bitişe yönlü bir vektördür.'
    },
    init(state) {
      const mTot = (state.m1 ?? 4) + (state.m2 ?? 3);
      state.panDisp = clamp(mTot * 0.015, 0, 0.24);
      state.panVel = 0;
      state.m2Angle = 0;
      state.ringX = 0;
      state.ringY = 0;
      state.ringVx = 0;
      state.ringVy = 0;
    },
    update(state, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      // 1) Scalar balance: damped spring-scale pan response
      const mTot = state.m1 + state.m2;
      const targetDisp = clamp(mTot * 0.015, 0, 0.24);
      const panD = state.panDisp ?? targetDisp;
      const panV = state.panVel ?? 0;
      const aPan = 150 * (targetDisp - panD) - 11.5 * panV;
      state.panVel = panV + aPan * step;
      state.panDisp = clamp(panD + state.panVel * step, -0.02, 0.30);

      // 2) Vector force table: 2D damped dynamics of the central brass ring pulled by R = F1 + F2
      const rad = deg2rad(state.theta);
      const rxN = state.F1 + state.F2 * Math.cos(rad);
      const ryN = state.F2 * Math.sin(rad);
      const rMagN = Math.hypot(rxN, ryN);
      const maxRingOff = 0.54;
      const targetMag = rMagN > 0.05 ? clamp(rMagN / 12, 0.22, 1) * maxRingOff : 0;
      const tx = rMagN > 0.05 ? (rxN / rMagN) * targetMag : 0;
      const ty = rMagN > 0.05 ? (ryN / rMagN) * targetMag : 0;
      const rxCur = state.ringX ?? 0;
      const ryCur = state.ringY ?? 0;
      const vxCur = state.ringVx ?? 0;
      const vyCur = state.ringVy ?? 0;
      state.ringVx = vxCur + (110 * (tx - rxCur) - 13 * vxCur) * step;
      state.ringVy = vyCur + (110 * (ty - ryCur) - 13 * vyCur) * step;
      state.ringX = clamp(rxCur + state.ringVx * step, -maxRingOff * 1.15, maxRingOff * 1.15);
      state.ringY = clamp(ryCur + state.ringVy * step, -maxRingOff * 1.15, maxRingOff * 1.15);
    },
    render2D(lab, state) {
      const compact = lab.width - lab.insets.left - lab.insets.right < 460;
      const pair = state.pair || 'mass_force';
      lab.setView(0, 0.15, 22.8, '', 10.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const drawPill = (wx, wy, text, borderColor, textColor = null) => {
        const pt = lab.toScreen(wx, wy);
        ctx.save();
        ctx.font = compact ? '700 8.5px "JetBrains Mono", monospace' : '700 10.5px "JetBrains Mono", monospace';
        const padX = compact ? 10 : 18;
        const maxW = compact ? Math.max(100, (lab.width - 18) * 0.48) : Math.max(120, lab.width - 12);
        const tw = Math.min(ctx.measureText(text).width + padX, maxW);
        const cx = clamp(pt.x, tw * 0.5 + 6, lab.width - tw * 0.5 - 6);
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.roundRect(cx - tw * 0.5, pt.y - 11.5, tw, 23, 7);
        ctx.fill();
        ctx.stroke();
        const safeLightText = textColor === PALETTE.amber ? '#b45309' : (textColor === PALETTE.emerald ? '#047857' : textColor);
        ctx.fillStyle = (lab.isDark ? textColor : safeLightText) || (lab.isDark ? '#f8fafc' : '#0f172a');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, pt.y + 0.5, tw - (compact ? 8 : 12));
        ctx.restore();
      };

      const mTot = state.m1 + state.m2;
      const rad = deg2rad(state.theta);
      const rMagN = Math.hypot(state.F1 + state.F2 * Math.cos(rad), state.F2 * Math.sin(rad));
      const fScalar = state.F1 + state.F2;
      const isBalanced = rMagN < 0.05;
      const sx = -5.85;
      const fx = 4.9;
      const fy = -0.15;

      // Vertical divider between Scalar (left) and Vector (right)
      drawDashedLine(lab, -0.6, -4.6, -0.6, 4.7, c.axis, [6, 6], 1.4, 0.55);

      // ==================== LEFT PANEL: SCALAR QUANTITY ====================
      if (pair === 'mass_force') {
        lab.drawLabBench(-3.15, -10.4, -1.2, { thickness: 0.42, ticks: true });
        drawPill(sx, 3.85, 'SKALER · KÜTLE TERAZİSİ (Yan Görünüm)', PALETTE.amber, PALETTE.amber);

        const baseP = lab.toScreen(sx, -2.35);
        const benchP = lab.toScreen(sx, -3.15);
        const baseW = 5.4 * lab.scale;
        const baseH = 1.42 * lab.scale;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(benchP.x, benchP.y + 1, baseW * 0.54, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(baseP.x - baseW * 0.42, benchP.y - 6, 14, 6);
        ctx.fillRect(baseP.x + baseW * 0.42 - 14, benchP.y - 6, 14, 6);

        const baseGrad = ctx.createLinearGradient(baseP.x, baseP.y - baseH / 2, baseP.x, baseP.y + baseH / 2);
        baseGrad.addColorStop(0, lab.isDark ? '#475569' : '#e2e8f0');
        baseGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#cbd5e1');
        baseGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#94a3b8');
        ctx.fillStyle = baseGrad;
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(baseP.x - baseW / 2, baseP.y - baseH / 2, baseW, baseH, 10);
        ctx.fill();
        ctx.stroke();

        const lcdW = baseW * 0.68;
        const lcdH = baseH * 0.50;
        ctx.fillStyle = lab.isDark ? '#022c22' : '#ecfdf5';
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(baseP.x - lcdW / 2, baseP.y - lcdH / 2, lcdW, lcdH, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#34d399' : '#065f46';
        ctx.font = `700 ${compact ? 11 : 15}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmt(mTot, 1)} kg`, baseP.x, baseP.y + 1, lcdW * 0.88);
        ctx.restore();

        const panDeflect = Number.isFinite(state.panDisp) ? state.panDisp : clamp(mTot * 0.015, 0, 0.24);
        const panY = -1.04 - panDeflect;
        const panP1 = lab.toScreen(sx - 2.6, panY);
        const panP2 = lab.toScreen(sx + 2.6, panY);
        lab.drawSpring(sx, -1.64, sx, panY - 0.06, 5, 0.28, '#64748b');
        ctx.save();
        const panGrad = ctx.createLinearGradient(0, panP1.y - 5, 0, panP1.y + 5);
        panGrad.addColorStop(0, '#f8fafc');
        panGrad.addColorStop(0.5, '#94a3b8');
        panGrad.addColorStop(1, '#475569');
        ctx.fillStyle = panGrad;
        ctx.strokeStyle = c.metalDark;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(panP1.x, panP1.y - 4, panP2.x - panP1.x, 8, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const h1 = clamp(0.85 + state.m1 * 0.14, 0.9, 2.25);
        const h2 = clamp(0.85 + state.m2 * 0.14, 0.9, 2.25);
        const m2Deg = state.m2Angle || 0;
        const m2Rad = deg2rad(m2Deg);
        const m2Cx = sx + 1.12;
        const m2Cy = panY + h2 / 2 + 0.08;
        lab.drawBlock(sx - 1.12, panY + h1 / 2 + 0.08, 1.75, h1, {
          color: PALETTE.amber,
          label: compact ? 'm₁' : `m₁: ${fmt(state.m1, 1)} kg`
        });
        lab.drawBlock(m2Cx, m2Cy, 1.75, h2, {
          color: PALETTE.orange,
          label: compact ? 'm₂' : `m₂: ${fmt(state.m2, 1)} kg`
        });
        const dialY = panY + h2 + 0.42;
        const dialP = lab.toScreen(m2Cx, dialY);
        ctx.save();
        ctx.strokeStyle = PALETTE.orange;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dialP.x, dialP.y, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = lab.isDark ? '#fde68a' : '#9a3412';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(dialP.x, dialP.y);
        ctx.lineTo(dialP.x + Math.cos(m2Rad) * 9, dialP.y - Math.sin(m2Rad) * 9);
        ctx.stroke();
        ctx.restore();
        lab.registerHandle('scalarOrient', m2Cx + Math.cos(m2Rad) * 0.42, dialY + Math.sin(m2Rad) * 0.42, (wx, wy) => {
          let deg = rad2deg(Math.atan2(wy - dialY, wx - m2Cx));
          if (deg < 0) deg += 360;
          state.m2Angle = Math.round(deg / 15) * 15 % 360;
        }, { color: PALETTE.orange, radius: 10, hint: 'Yönü çevir (Kütle değişmez!)' });

        drawPill(sx, -4.15, `Skaler Toplam: ${fmt(mTot, 1)} kg · Yön (${m2Deg}°) Etkilemez`, PALETTE.amber);
      } else if (pair === 'dist_disp') {
        drawPill(sx, 3.85, 'SKALER · ALINAN YOL (Adım Sayacı)', PALETTE.amber, PALETTE.amber);
        const pBoxA = lab.toScreen(sx - 4.1, 2.75);
        const pBoxB = lab.toScreen(sx + 4.1, -3.15);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(248, 250, 252, 0.88)';
        ctx.strokeStyle = c.gridMajor;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(pBoxA.x, pBoxA.y, pBoxB.x - pBoxA.x, pBoxB.y - pBoxA.y, 10);
        ctx.fill();
        ctx.stroke();

        const turnRad = deg2rad(state.m2Angle || 60);
        const scD = 2.6 / Math.max(10, state.m1 + state.m2);
        const x1w = sx - 2.4 + state.m1 * scD * 1.4;
        const y1w = 0.3;
        const x2w = x1w + state.m2 * scD * 1.4 * Math.cos(turnRad);
        const y2w = y1w + state.m2 * scD * 1.4 * Math.sin(turnRad);
        const p0 = lab.toScreen(sx - 2.4, -0.3);
        const p1 = lab.toScreen(x1w, y1w);
        const p2 = lab.toScreen(x2w, y2w);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.orange;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        for (const [pt, col] of [[p0, PALETTE.amber], [p1, c.textMuted], [p2, PALETTE.orange]]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        const pOdo = lab.toScreen(sx, -2.25);
        ctx.fillStyle = lab.isDark ? '#022c22' : '#ecfdf5';
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pOdo.x - 105, pOdo.y - 18, 210, 36, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#fcd34d' : '#92400e';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`d₁ + d₂ : ${fmt(mTot, 1)} m`, pOdo.x, pOdo.y + 1);
        ctx.restore();
        drawPill(sx, -4.15, `Alınan Yol: ${fmt(mTot, 1)} m · Dönüş Açısı Toplamı Değiştirmez`, PALETTE.amber);
      } else {
        lab.drawLabBench(-3.15, -10.4, -1.2, { thickness: 0.42, ticks: true });
        drawPill(sx, 3.85, 'SKALER · SIVI HACMİ (Dereceli Silindir)', PALETTE.amber, PALETTE.amber);
        const drawCylinder = (cx, vol, maxV, col, lbl) => {
          const pTop = lab.toScreen(cx - 0.85, 1.9);
          const pBot = lab.toScreen(cx + 0.85, -2.85);
          const w = pBot.x - pTop.x;
          const h = pBot.y - pTop.y;
          const fillH = clamp(vol / maxV, 0.05, 1) * (h - 8);
          ctx.save();
          ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.65)' : 'rgba(241, 245, 249, 0.82)';
          ctx.strokeStyle = c.metalLight;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(pTop.x, pTop.y, w, h, 5);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.72;
          ctx.fillRect(pTop.x + 3, pBot.y - fillH - 3, w - 6, fillH);
          ctx.globalAlpha = 1;
          ctx.stroke();
          ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
          ctx.font = '700 10.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, pTop.x + w * 0.5, pTop.y - 10);
          ctx.restore();
        };
        drawCylinder(sx - 2.6, state.m1, 10, PALETTE.amber, `V₁: ${fmt(state.m1, 1)} L`);
        drawCylinder(sx - 0.1, state.m2, 10, PALETTE.orange, `V₂: ${fmt(state.m2, 1)} L`);
        drawCylinder(sx + 2.5, mTot, 20, PALETTE.cyan, `Toplam: ${fmt(mTot, 1)} L`);
        drawPill(sx, -4.15, `Skaler Hacim: ${fmt(mTot, 1)} L · Yön Kavramı Yoktur`, PALETTE.amber);
      }

      // ==================== RIGHT PANEL: VECTOR QUANTITY ====================
      if (pair === 'mass_force') {
        const tableR = 3.15;
        const pVecHdr = lab.toScreen(fx, lab.width < 460 ? 4.82 : 4.35);
        drawPill(fx, lab.width < 460 ? 4.82 : 4.35, lab.width < 460 ? 'VEKTÖREL · KUVVET MASASI' : 'VEKTÖREL · YATAY KUVVET MASASI (Üstten Görünüm)', PALETTE.emerald, PALETTE.emerald);
        if (Array.isArray(lab._obstacles)) {
          lab._obstacles.push({ x: pVecHdr.x - 110, y: pVecHdr.y - 16, w: 220, h: 32 });
        }
        const cp = lab.toScreen(fx, fy);
        const rPx = tableR * lab.scale;
        const rimThick = Math.max(10, 0.28 * lab.scale);

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.arc(cp.x + 3, cp.y + 5, rPx + rimThick, 0, Math.PI * 2);
        ctx.fill();
        const rimGrad = ctx.createLinearGradient(cp.x - rPx, cp.y - rPx, cp.x + rPx, cp.y + rPx);
        rimGrad.addColorStop(0, lab.isDark ? '#64748b' : '#f1f5f9');
        rimGrad.addColorStop(0.55, lab.isDark ? '#475569' : '#cbd5e1');
        rimGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#94a3b8');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx + rimThick, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        const deckGrad = ctx.createRadialGradient(cp.x - rPx * 0.25, cp.y - rPx * 0.25, rPx * 0.08, cp.x, cp.y, rPx);
        deckGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#f8fafc');
        deckGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#e2e8f0');
        ctx.fillStyle = deckGrad;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lab.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.26)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        for (let d = 0; d < 360; d += 15) {
          const radT = deg2rad(d);
          const is45 = d % 45 === 0;
          const inner = is45 ? rPx - 5 : rPx;
          const outer = rPx + rimThick * (is45 ? 0.80 : 0.55);
          ctx.strokeStyle = is45 ? (lab.isDark ? '#f8fafc' : '#0f172a') : (lab.isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.40)');
          ctx.lineWidth = is45 ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(cp.x + Math.cos(radT) * inner, cp.y - Math.sin(radT) * inner);
          ctx.lineTo(cp.x + Math.cos(radT) * outer, cp.y - Math.sin(radT) * outer);
          ctx.stroke();
        }
        ctx.fillStyle = c.textMuted;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (lab.width >= 520) {
          [0, 90, 180, 270].forEach((degMark) => {
            const rm = deg2rad(degMark);
            const lx = cp.x + Math.cos(rm) * (rPx - 15) + (degMark === 90 ? -20 : 0);
            const ly = cp.y - Math.sin(rm) * (rPx - 15) + (degMark === 0 ? -12 : 0);
            ctx.fillText(`${degMark}°`, lx, ly);
          });
        }
        ctx.restore();

        const fScale = Math.min(0.25, (tableR - 0.32) / Math.max(10, state.F1 + state.F2));
        const f1x = state.F1 * fScale;
        const f2x = state.F2 * fScale * Math.cos(rad);
        const f2y = state.F2 * fScale * Math.sin(rad);
        const rx = f1x + f2x;
        const ry = f2y;

        const drawRadialDynamometer = (angleRad, forceN, color) => {
          const cosA = Math.cos(angleRad);
          const sinA = Math.sin(angleRad);
          const innerR = tableR + 0.34;
          const outerR = tableR + 1.32;
          const pullR = innerR - clamp(forceN / 10, 0.1, 1) * 0.28;
          lab.drawCord(fx, fy, fx + pullR * cosA, fy + pullR * sinA, color);
          lab.drawDynamometer(
            fx + pullR * cosA, fy + pullR * sinA,
            fx + outerR * cosA, fy + outerR * sinA,
            forceN, 12,
            { color, borderColor: color, borderWidth: 1.6, halfH: 7.5, coils: 5, springWidth: 0.11, showHook: false, showRing: true }
          );
        };
        drawRadialDynamometer(0, state.F1, PALETTE.red);
        drawRadialDynamometer(rad, state.F2, PALETTE.blue);

        const pF1 = lab.toScreen(fx + f1x, fy);
        const pF2 = lab.toScreen(fx + f2x, fy + f2y);
        const pRes = lab.toScreen(fx + rx, fy + ry);
        ctx.save();
        ctx.fillStyle = PALETTE.emerald;
        ctx.globalAlpha = lab.isDark ? 0.16 : 0.12;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(pF1.x, pF1.y);
        ctx.lineTo(pRes.x, pRes.y);
        ctx.lineTo(pF2.x, pF2.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        drawDashedLine(lab, fx + f1x, fy, fx + rx, fy + ry, PALETTE.blue, [5, 4], 1.5, 0.72);
        drawDashedLine(lab, fx + f2x, fy + f2y, fx + rx, fy + ry, PALETTE.red, [5, 4], 1.5, 0.72);
        if (state.theta > 4) lab.drawAngleArc(fx, fy, 1.05, 0, rad, `θ (${fmt(state.theta, 0)}°)`, PALETTE.amber);
        lab.drawVector(fx, fy, f1x, 0, { color: PALETTE.red, label: `F₁ (${fmt(state.F1, 1)} N)`, width: 3.1 });
        lab.drawVector(fx, fy, f2x, f2y, { color: PALETTE.blue, label: `F₂ (${fmt(state.F2, 1)} N)`, width: 3.1 });
        if (Math.hypot(rx, ry) > 0.08) lab.drawVector(fx, fy, rx, ry, { color: PALETTE.emerald, label: `R (${fmt(rMagN, 2)} N)`, width: 3.6 });
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#ffffff';
        ctx.strokeStyle = isBalanced ? PALETTE.emerald : '#f59e0b';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawPill(fx, -4.15, isBalanced ? `Vektörel |R|: 0.00 N (Dengede) · Skaler: ${fmt(fScalar, 1)} N` : `Vektörel |R|: ${fmt(rMagN, 2)} N · Skaler Toplam: ${fmt(fScalar, 1)} N`, PALETTE.emerald);
        lab.registerHandle('forceF2', fx + f2x, fy + f2y, (wx, wy) => {
          let deg = rad2deg(Math.atan2(wy - fy, wx - fx));
          if (deg < 0) deg = Math.abs(deg);
          state.theta = clamp(Math.round(deg / 5) * 5, 0, 180);
          if (state.syncUI) state.syncUI();
        }, { color: PALETTE.blue, radius: 11, hint: 'Açı θ (Sürükle)' });
      } else if (pair === 'dist_disp') {
        drawPill(fx, 4.35, 'VEKTÖREL · YER DEĞİŞTİRME (Harita Üstten Görünüm)', PALETTE.emerald, PALETTE.emerald);
        const pMapA = lab.toScreen(fx - 4.4, 3.4);
        const pMapB = lab.toScreen(fx + 4.4, -3.4);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(248, 250, 252, 0.92)';
        ctx.strokeStyle = c.gridMajor;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pMapA.x, pMapA.y, pMapB.x - pMapA.x, pMapB.y - pMapA.y, 10);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = -4; gx <= 4; gx += 1) {
          const px = lab.toScreen(fx + gx, 0).x;
          ctx.beginPath(); ctx.moveTo(px, pMapA.y); ctx.lineTo(px, pMapB.y); ctx.stroke();
        }
        for (let gy = -3; gy <= 3; gy += 1) {
          const py = lab.toScreen(0, fy + gy).y;
          ctx.beginPath(); ctx.moveTo(pMapA.x, py); ctx.lineTo(pMapB.x, py); ctx.stroke();
        }
        ctx.restore();

        const scM = Math.min(0.28, 3.2 / Math.max(10, state.F1 + state.F2));
        const sx0 = fx - 1.6;
        const sy0 = fy - 1.2;
        const d1x = state.F1 * scM;
        const d2x = state.F2 * scM * Math.cos(rad);
        const d2y = state.F2 * scM * Math.sin(rad);
        const rx = d1x + d2x;
        const ry = d2y;
        lab.drawVector(sx0, sy0, d1x, 0, { color: PALETTE.red, label: `Δx₁ (${fmt(state.F1, 1)} m)`, width: 3.0 });
        lab.drawVector(sx0 + d1x, sy0, d2x, d2y, { color: PALETTE.blue, label: `Δx₂ (${fmt(state.F2, 1)} m)`, width: 3.0 });
        if (Math.hypot(rx, ry) > 0.08) {
          lab.drawVector(sx0, sy0, rx, ry, { color: PALETTE.emerald, label: `Δx (${fmt(rMagN, 2)} m)`, width: 3.8 });
        }
        const pStart = lab.toScreen(sx0, sy0);
        ctx.save();
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pStart.x, pStart.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawPill(fx, -4.15, `Yer Değiştirme |Δx|: ${fmt(rMagN, 2)} m · Toplam Yol: ${fmt(fScalar, 1)} m`, PALETTE.emerald);
        lab.registerHandle('forceF2', sx0 + rx, sy0 + ry, (wx, wy) => {
          let deg = rad2deg(Math.atan2(wy - sy0, wx - (sx0 + d1x)));
          if (deg < 0) deg = Math.abs(deg);
          state.theta = clamp(Math.round(deg / 5) * 5, 0, 180);
          if (state.syncUI) state.syncUI();
        }, { color: PALETTE.blue, radius: 11, hint: '2. Adım Yönü θ (Sürükle)' });
      } else {
        drawPill(fx, 4.35, 'VEKTÖREL · BİLEŞKE HIZ (Tekne + Akıntı)', PALETTE.emerald, PALETTE.emerald);
        const pRivA = lab.toScreen(fx - 4.4, 3.4);
        const pRivB = lab.toScreen(fx + 4.4, -3.4);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(14, 116, 144, 0.24)' : 'rgba(186, 230, 253, 0.55)';
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pRivA.x, pRivA.y, pRivB.x - pRivA.x, pRivB.y - pRivA.y, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const scV = Math.min(0.28, 3.2 / Math.max(10, state.F1 + state.F2));
        const v1x = state.F1 * scV;
        const v2x = state.F2 * scV * Math.cos(rad);
        const v2y = state.F2 * scV * Math.sin(rad);
        const rx = v1x + v2x;
        const ry = v2y;
        drawDashedLine(lab, fx + v1x, fy, fx + rx, fy + ry, PALETTE.blue, [5, 4], 1.5, 0.72);
        drawDashedLine(lab, fx + v2x, fy + v2y, fx + rx, fy + ry, PALETTE.red, [5, 4], 1.5, 0.72);
        if (state.theta > 4) lab.drawAngleArc(fx, fy, 1.05, 0, rad, `θ (${fmt(state.theta, 0)}°)`, PALETTE.amber);
        lab.drawVector(fx, fy, v1x, 0, { color: PALETTE.red, label: `v₁ (${fmt(state.F1, 1)} m/s)`, width: 3.1 });
        lab.drawVector(fx, fy, v2x, v2y, { color: PALETTE.blue, label: `v₂ (${fmt(state.F2, 1)} m/s)`, width: 3.1 });
        if (Math.hypot(rx, ry) > 0.08) {
          lab.drawVector(fx, fy, rx, ry, { color: PALETTE.emerald, label: `v_net (${fmt(rMagN, 2)} m/s)`, width: 3.8 });
        }
        drawPill(fx, -4.15, `Bileşke Hız |v|: ${fmt(rMagN, 2)} m/s · Skaler Toplam: ${fmt(fScalar, 1)} m/s`, PALETTE.emerald);
        lab.registerHandle('forceF2', fx + v2x, fy + v2y, (wx, wy) => {
          let deg = rad2deg(Math.atan2(wy - fy, wx - fx));
          if (deg < 0) deg = Math.abs(deg);
          state.theta = clamp(Math.round(deg / 5) * 5, 0, 180);
          if (state.syncUI) state.syncUI();
        }, { color: PALETTE.blue, radius: 11, hint: 'Akıntı Açısı θ (Sürükle)' });
      }
    },
    measure(state) {
      const pair = state.pair || 'mass_force';
      const mTot = state.m1 + state.m2;
      const fScalar = state.F1 + state.F2;
      const rMag = Math.sqrt(
        Math.max(0, state.F1 * state.F1 + state.F2 * state.F2 + 2 * state.F1 * state.F2 * Math.cos(deg2rad(state.theta)))
      );
      const cfg = pair === 'dist_disp'
        ? { sLbl: 'Alınan Yol', sUnit: 'm', vLbl: 'Yer Değiştirme |Δx|', vUnit: 'm', yLbl: 'Uzunluk (m)', hdrS: 'd_top (m)', hdr1: 'Δx₁ (m)', hdr2: 'Δx₂ (m)', hdrR: '|Δx| (m)' }
        : pair === 'vol_vel'
          ? { sLbl: 'Toplam Hacim', sUnit: 'L', vLbl: 'Bileşke Hız |v|', vUnit: 'm/s', yLbl: 'Hız (m/s)', hdrS: 'V_top (L)', hdr1: 'v₁ (m/s)', hdr2: 'v₂ (m/s)', hdrR: '|v| (m/s)' }
          : { sLbl: 'Toplam Kütle', sUnit: 'kg', vLbl: 'Vektörel Bileşke', vUnit: 'N', yLbl: 'Kuvvet (N)', hdrS: 'm_top (kg)', hdr1: 'F₁ (N)', hdr2: 'F₂ (N)', hdrR: 'R (N)' };
      return {
        metrics: [
          { label: cfg.sLbl, value: fmt(mTot, 1), unit: cfg.sUnit },
          { label: cfg.vLbl, value: fmt(rMag, 2), unit: cfg.vUnit },
          { label: 'Skaler Toplam', value: fmt(fScalar, 1), unit: cfg.vUnit },
          { label: 'Skaler – Bileşke', value: fmt(fScalar - rMag, 2), unit: cfg.vUnit }
        ],
        headers: [cfg.hdrS, cfg.hdr1, cfg.hdr2, 'θ (°)', cfg.hdrR, `Toplam (${cfg.vUnit})`],
        row: [fmt(mTot, 1), fmt(state.F1, 1), fmt(state.F2, 1), fmt(state.theta, 0), fmt(rMag, 2), fmt(fScalar, 1)],
        plot: {
          title: 'Bileşke ve Skaler Toplam',
          xLabel: 'Açı (°)',
          yLabel: cfg.yLbl,
          xMin: 0,
          xMax: 180,
          yMin: 0,
          yMax: Math.max(12, fScalar + 2),
          color: PALETTE.emerald,
          curveFn: (deg) => Math.sqrt(
            Math.max(0, state.F1 * state.F1 + state.F2 * state.F2 + 2 * state.F1 * state.F2 * Math.cos(deg2rad(deg)))
          ),
          primaryLabel: 'Vektörel bileşke',
          secondaryLabel: 'Büyüklüklerin toplamı',
          secondaryFn: () => fScalar,
          secondaryColor: PALETTE.amber,
          point: { x: state.theta, y: rMag }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.2.3 — Aynı Doğrultulu Vektörler, Skaler Çarpım ve Dengeleyici Kuvvet
   * ========================================================================= */
  {
    code: 'FİZ.9.2.3',
    photogateX: s => s.x,
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Aynı Doğrultulu Vektörler',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Aynı doğrultudaki vektörlerin bileşkesini, bir vektörün skalerle çarpımını ve sistemi dengeleyen dengeleyici kuvveti analiz eder.',
    context: 'Sürtünmesiz doğrusal hava rayı üzerindeki dinamik arabaya uygulanan kuvvetlerin net hareket etkisini ve dengeleyici kuvvetin sistemi nasıl dengelediğini gözlemlemek.',
    steps: [
      'Tahmin Et: F₁ vektörünü negatif bir skaler katsayıyla (k < 0) çarptığında yalnızca uzunluğu mu değişir, yoksa yönü de etkilenir mi?',
      'Gözle: Skaler katsayıyı pozitiften negatife çek, F₂ ile bileşkeyi karşılaştır ve dengeleyici (-R) seçeneğini açıp kapatarak arabanın hareketini gözlemle.',
      'Açıkla: Skalerle çarpımın yön ve büyüklük üzerindeki etkisini ve dengeleyici vektörün bileşkeyle ilişkisini yorumla.'
    ],
    misconception: 'Bir vektör negatif bir skaler (k < 0) ile çarpıldığında yalnızca büyüklüğünün küçüldüğü sanılır; oysa negatif skaler vektörün yönünü 180° ters çevirir.',
    boundary: 'Ray sürtünmesizdir. Ray uçlarındaki tampon çarpışmalarında geri sekme hızının büyüklüğü, çarpma hızının %45’idir. Kuvvet ve ivme grafiği tampon teması dışındaki hareketi gösterir.',
    legend: [
      { color: PALETTE.red, label: 'Ölçeklenmiş kuvvet' },
      { color: PALETTE.blue, label: 'F₂ Kuvveti' },
      { color: PALETTE.emerald, label: 'Bileşke R' },
      { color: PALETTE.violet, label: 'Dengeleyici (-R)' }
    ],
    controls: [
      { id: 'F1', label: 'Kuvvet F₁', min: 1, max: 10, step: 0.5, default: 6, unit: 'N' },
      { id: 'k', label: 'Skaler Katsayı', min: -2, max: 3, step: 0.5, default: 1.5, unit: '×' },
      { id: 'F2', label: 'Kuvvet F₂', min: -15, max: 15, step: 1, default: -4, unit: 'N' },
      { id: 'mass', label: 'Araba Kütlesi', min: 1, max: 10, step: 0.5, default: 2, unit: 'kg' },
      {
        id: 'equilibrant',
        label: 'Dengeleyici',
        type: 'select',
        default: 'off',
        options: [
          { value: 'off', label: 'Kapalı' },
          { value: 'on', label: 'Açık (Dengeli)' }
        ]
      }
    ],
    presets: [
      { label: 'Ters Yön', values: { F1: 6, k: -1, F2: 6, mass: 2, equilibrant: 'off' } },
      { label: 'İki Katı', values: { F1: 5, k: 2, F2: -4, mass: 2, equilibrant: 'off' } },
      { label: 'Dengeleyici Açık', values: { F1: 6, k: 1.5, F2: -3, mass: 2, equilibrant: 'on' } }
    ],
    probe: {
      question: 'Doğu (+x) yönünde 6 N büyüklüğündeki F₁ vektörü k = −2 skaler sayısı ile çarpılırsa oluşan vektör nasıl olur?',
      options: [
        'Doğu yönünde 12 N',
        'Batı yönünde 12 N',
        'Batı yönünde 3 N',
        'Doğu yönünde 4 N'
      ],
      correct: 1,
      explanation: 'Vektör bir skaler ile çarpıldığında büyüklüğü katsayının mutlak değeri katına (12 N) çıkar; skaler negatif olduğu için vektör 180° ters dönerek Batı (−x) yönünü gösterir.'
    },
    init(state) {
      state.x = 0;
      state.vx = 0;
    },
    update(state, dt) {
      const netForce = state.equilibrant === 'on' ? 0 : state.k * state.F1 + state.F2;
      advanceForceCart(state, netForce / state.mass, dt);
    },
    render2D(lab, state) {
      // Fit both end dynamometers, the top vector comparison panel, ruler and bottom status bar cleanly.
      lab.setView(0, 0.55, 23.4, 'm', 9.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const trackY = -1.75;
      const benchY = trackY - 0.78;
      lab.drawLabBench(benchY, -10.8, 10.8, { thickness: 0.44, ticks: true });

      const signed = (v, d = 1) => `${v > 0.005 ? '+' : ''}${fmt(v, d)}`;

      // Metallic air-track rail support pedestals with soft contact shadows
      const pL = lab.toScreen(-8.4, trackY);
      const pR = lab.toScreen(8.4, trackY);
      const bY = lab.toScreen(0, benchY).y;
      ctx.save();
      [-7.0, 0, 7.0].forEach((lx) => {
        const lp = lab.toScreen(lx, trackY);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(lp.x, bY + 1, 20, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.metalDark;
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.4;
        ctx.fillRect(lp.x - 9, lp.y + 12, 18, bY - (lp.y + 12));
        ctx.strokeRect(lp.x - 9, lp.y + 12, 18, bY - (lp.y + 12));
        ctx.fillRect(lp.x - 16, bY - 5, 32, 5);
      });

      // Brushed anodized aluminum air-track rail
      const railGrad = ctx.createLinearGradient(0, pL.y, 0, pL.y + 16);
      railGrad.addColorStop(0, lab.isDark ? '#64748b' : '#e2e8f0');
      railGrad.addColorStop(0.45, lab.isDark ? '#334155' : '#94a3b8');
      railGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = railGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pL.x, pL.y, pR.x - pL.x, 16, 3);
      ctx.fill();
      ctx.stroke();

      // Top rail specular gleam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pL.x + 2, pL.y + 1.5);
      ctx.lineTo(pR.x - 2, pL.y + 1.5);
      ctx.stroke();

      // End-stop machined bumpers at track ends
      [pL.x + 4, pR.x - 12].forEach((bx) => {
        ctx.fillStyle = PALETTE.amber;
        ctx.strokeStyle = c.metalDark;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx, pL.y - 16, 8, 16, 2);
        ctx.fill();
        ctx.stroke();
      });

      // Metric ruler ticks (1 m minor, 2 m major) cleanly below the rail
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let xm = -8; xm <= 8; xm += 1) {
        const tp = lab.toScreen(xm, trackY);
        const major = xm % 2 === 0;
        ctx.strokeStyle = major ? c.axis : c.gridMajor;
        ctx.lineWidth = major ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y);
        ctx.lineTo(tp.x, tp.y + (major ? 10 : 6));
        ctx.stroke();
        if (major) {
          const tickTxt = `${xm} m`;
          const tw = ctx.measureText(tickTxt).width + 6;
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.90)';
          ctx.beginPath();
          ctx.roundRect(tp.x - tw * 0.5, tp.y + 18, tw, 13, 3);
          ctx.fill();
          ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#0f172a';
          ctx.fillText(tickTxt, tp.x, tp.y + 28);
        }
      }

      // Soft contact shadow directly underneath dynamics cart
      const cartShadow = lab.toScreen(state.x, trackY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cartShadow.x, cartShadow.y + 1, 1.0 * lab.scale, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const kf1 = state.k * state.F1;
      const R = kf1 + state.F2;
      const eqF = state.equilibrant === 'on' ? -R : 0;
      const netF = state.equilibrant === 'on' ? 0 : R;
      const accel = netF / state.mass;

      // Physical directional tension decomposition: ropes/dynamometers can only PULL in their own direction.
      const rightPull = Math.max(0, kf1) + Math.max(0, state.F2) + Math.max(0, eqF);
      const leftPull = Math.max(0, -kf1) + Math.max(0, -state.F2) + Math.max(0, -eqF);
      const hookY = trackY + 0.42;
      const drawEndDynamometer = (side, pullN) => {
        const anchorX = side * 10.55;
        const bodyLen = 1.42;
        const bodyStart = anchorX - side * 0.16;
        const bodyEnd = bodyStart - side * bodyLen;
        const stretch = clamp(pullN / 45, 0, 1) * 0.48;
        const rodTipX = bodyEnd - side * (0.24 + stretch);
        const cartHookX = state.x + side * 0.96;
        const active = pullN > 0.05;
        const activeColor = side < 0
          ? (state.equilibrant === 'on' && eqF < -0.05 ? PALETTE.violet : (kf1 < -0.05 ? PALETTE.red : PALETTE.blue))
          : (state.equilibrant === 'on' && eqF > 0.05 ? PALETTE.violet : (kf1 > 0.05 ? PALETTE.red : PALETTE.blue));

        // Taut pulling cord when active, gently slack when 0 N
        if (active) {
          lab.drawCord(cartHookX, hookY, rodTipX, hookY, activeColor);
        } else {
          const p1 = lab.toScreen(cartHookX, hookY);
          const p2 = lab.toScreen(rodTipX, hookY);
          const pm = lab.toScreen((cartHookX + rodTipX) * 0.5, hookY - 0.15);
          ctx.save();
          ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(100, 116, 139, 0.36)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(pm.x, pm.y, p2.x, p2.y);
          ctx.stroke();
          ctx.restore();
        }

        // Internal dynamometer spring stretching proportionally to true pulling tension
        lab.drawSpring(bodyStart - side * 0.16, hookY, rodTipX, hookY, 6, 0.13, active ? activeColor : c.metal);

        // Cylindrical dynamometer housing anchored to bench post strictly outside the track bumpers
        const pPostTop = lab.toScreen(anchorX, hookY + 0.22);
        const pPostBot = lab.toScreen(anchorX, benchY);
        const pBodyA = lab.toScreen(Math.min(bodyStart, bodyEnd), hookY + 0.24);
        const pBodyB = lab.toScreen(Math.max(bodyStart, bodyEnd), hookY - 0.24);
        ctx.save();
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pPostTop.x, pPostTop.y);
        ctx.lineTo(pPostBot.x, pPostBot.y);
        ctx.stroke();

        lab.drawDynamometer(bodyEnd, hookY, bodyStart, hookY, pullN, 45, {
          color: active ? activeColor : c.metal,
          borderColor: active ? activeColor : c.metalLight,
          borderWidth: active ? 2 : 1.3,
          halfH: 9.5,
          showSpring: false,
          showHook: false,
          showRing: false
        });

        // Compact dynamometer readout pill cleanly below the housing (zero overlap with ruler or cart vectors)
        const pLbl = lab.toScreen((bodyStart + bodyEnd) * 0.5, benchY + 0.34);
        const lblText = side < 0 ? `← Sol ${fmt(pullN, 1)} N` : `Sağ ${fmt(pullN, 1)} N →`;
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(lblText).width + 12;
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = active ? activeColor : c.gridMajor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pLbl.x - tw * 0.5, pLbl.y - 9, tw, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? activeColor : c.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lblText, pLbl.x, pLbl.y + 0.5);
        ctx.restore();
      };
      drawEndDynamometer(-1, leftPull);
      drawEndDynamometer(1, rightPull);

      // Scale arrows proportionally so extreme forces (up to 45 N) never overflow the viewport
      const maxF = Math.max(15, Math.abs(state.F1), Math.abs(kf1), Math.abs(state.F2), Math.abs(R));
      const fScale = Math.min(0.20, 3.0 / maxF);

      // Top-center Vector Comparison Panel (clear of top-left telemetry HUD and cart vectors below)
      {
        const narrow = lab.width < 580;
        const pTL = lab.toScreen(narrow ? -9.6 : -5.6, 4.45);
        const pBR = lab.toScreen(narrow ? 9.6 : 5.6, narrow ? 1.45 : 1.92);
        const panelW = pBR.x - pTL.x;
        const panelH = Math.max(narrow ? 88 : 0, pBR.y - pTL.y);
        const zeroX = narrow ? 3.2 : 0.55;
        const pZeroTop = { x: lab.toScreen(zeroX, 0).x, y: pTL.y + 20 };
        const pZeroBot = { x: pZeroTop.x, y: pTL.y + panelH - 8 };
        const panelScale = Math.min(narrow ? 0.14 : 0.16, (narrow ? 5.6 : 4.35) / maxF);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.90)';
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(100, 116, 139, 0.28)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, panelW, panelH, 10);
        ctx.fill();
        ctx.stroke();

        // Panel header
        const pHdrX = pTL.x + panelW * 0.5;
        const pHdrY = pTL.y + 11;
        ctx.font = narrow ? '700 9.5px "Inter", system-ui, sans-serif' : '700 10.5px "Inter", system-ui, sans-serif';
        ctx.fillStyle = c.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AYNI DOĞRULTULU KUVVET VEKTÖRLERİ (−x ← 0 → +x)', pHdrX, pHdrY, panelW - 16);

        // Shared dashed zero reference line
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pZeroTop.x, pZeroTop.y);
        ctx.lineTo(pZeroBot.x, pZeroBot.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const rows = [
          { name: narrow ? 'Ref. F₁' : 'Referans F₁', val: state.F1, dec: 1, color: PALETTE.slate },
          { name: narrow ? `${fmt(state.k, 1)}×F₁` : `Skaler (${fmt(state.k, 1)}×F₁)`, val: kf1, dec: 1, color: PALETTE.red },
          { name: narrow ? 'F₂' : 'Kuvvet F₂', val: state.F2, dec: 0, color: PALETTE.blue },
          { name: state.equilibrant === 'on' ? 'Bileşke R / −R' : 'Bileşke R', val: R, dec: 1, color: PALETTE.emerald }
        ];
        const rowTop = pTL.y + 27;
        const rowStep = (panelH - 35) / rows.length;
        const drawPanelArrow = (rowY, forceN, color, dashed = false) => {
          const p0x = pZeroTop.x;
          const p1x = lab.toScreen(zeroX + forceN * panelScale, 0).x;
          ctx.save();
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = dashed ? 2.2 : 2.8;
          if (dashed) ctx.setLineDash([5, 3]);
          if (Math.abs(forceN) < 0.05) {
            ctx.beginPath();
            ctx.arc(p0x, rowY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
          }
          const dir = Math.sign(p1x - p0x);
          const tipX = p1x;
          const shaftEnd = tipX - dir * 8;
          ctx.beginPath();
          ctx.moveTo(p0x, rowY);
          ctx.lineTo(shaftEnd, rowY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(tipX, rowY);
          ctx.lineTo(tipX - dir * 9, rowY - 4.5);
          ctx.lineTo(tipX - dir * 9, rowY + 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        const nameX = pTL.x + 10;
        const valX = narrow ? Math.min(pZeroTop.x - 16, pTL.x + panelW * 0.44) : lab.toScreen(-2.05, 0).x;
        const maxNameW = Math.max(42, valX - nameX - 54);
        rows.forEach((row, idx) => {
          const ry = rowTop + idx * rowStep;
          ctx.font = narrow ? '600 9.8px "Inter", system-ui, sans-serif' : '600 11px "Inter", system-ui, sans-serif';
          ctx.fillStyle = row.color;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(row.name, nameX, ry, maxNameW);

          ctx.font = narrow ? '700 9.8px "JetBrains Mono", monospace' : '700 11px "JetBrains Mono", monospace';
          ctx.fillStyle = lab.isDark ? '#f1f5f9' : '#0f172a';
          ctx.textAlign = 'right';
          ctx.fillText(`${signed(row.val, row.dec)} N`, valX, ry);

          drawPanelArrow(ry, row.val, row.color, false);
        });
        if (state.equilibrant === 'on' && Math.abs(R) > 0.05) {
          drawPanelArrow(rowTop + 3 * rowStep, -R, PALETTE.violet, true);
        }
        ctx.restore();
      }

      // Dynamics cart + motion wake (no 180° sprite flip on a linear rail)
      const cartY = trackY;
      if (Math.abs(state.vx) > 0.15) {
        const dir = Math.sign(state.vx);
        for (let w = 1; w <= 3; w++) {
          const wp = lab.toScreen(state.x - dir * (0.95 + w * 0.36), cartY + 0.36);
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.42 - w * 0.10})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(wp.x, wp.y + (w - 2) * 5);
          ctx.lineTo(wp.x - dir * 16, wp.y + (w - 2) * 5);
          ctx.stroke();
          ctx.restore();
        }
      }
      const pVecCar = lab.toScreen(state.x, cartY);
      const vecCarDrawn = drawSimSprite(ctx, 'lab_cart', pVecCar.x, pVecCar.y + 1, clamp(2.15 * lab.scale, 70, 140), {
        maxH: clamp(0.86 * lab.scale, 28, 56),
        anchorY: 'bottom',
        flipX: false,
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if (!vecCarDrawn) {
        lab.drawCart(state.x, cartY, 1.9, 0.72, {
          style: 'lab',
          color: '#2563eb',
          label: `${fmt(state.mass, 1)} kg`,
          travel: state.x
        });
      } else {
        // Draw mass pill centered directly on cart body so it never collides with the metric ruler below
        ctx.save();
        const massTxt = `${fmt(state.mass, 1)} kg`;
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        const mw = ctx.measureText(massTxt).width + 10;
        const my = pVecCar.y - 20;
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pVecCar.x - mw * 0.5, my - 8.5, mw, 17, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#e0f2fe' : '#0369a1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(massTxt, pVecCar.x, my + 0.5);
        ctx.restore();
      }
      if (state.equilibrant === 'on' || Math.abs(R) < 0.05) {
        const pCol = lab.toScreen(state.x, cartY + 0.36);
        ctx.save();
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(pCol.x, pCol.y, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const vBaseY = cartY + 1.05;

      // Applied force vectors clearly spaced above cart with signed Newton values
      if (Math.abs(state.F2) > 0.05) {
        lab.drawVector(state.x, vBaseY, state.F2 * fScale, 0, {
          color: PALETTE.blue,
          label: `F₂ (${signed(state.F2, 0)} N)`,
          width: 3.0
        });
      }
      if (Math.abs(kf1) > 0.05) {
        lab.drawVector(state.x, vBaseY + 0.62, kf1 * fScale, 0, {
          color: PALETTE.red,
          label: `F₁′ (${signed(kf1, 1)} N)`,
          width: 3.0
        });
      }
      if (Math.abs(R) > 0.05) {
        lab.drawVector(state.x, vBaseY + 1.28, R * fScale, 0, {
          color: PALETTE.emerald,
          label: `R (${signed(R, 1)} N)`,
          width: 3.5
        });
      }
      if (state.equilibrant === 'on' && Math.abs(R) > 0.05) {
        lab.drawVector(state.x, vBaseY + 1.28, -R * fScale, 0, {
          color: PALETTE.violet,
          label: `−R (${signed(-R, 1)} N)`,
          width: 3.5
        });
      }

      // Bottom-center Live Measurement Status Bar so students immediately see what is being measured
      {
        const pTrackRef = lab.toScreen(0, trackY);
        const pBarRaw = lab.toScreen(0, benchY - (lab.width < 600 ? 1.25 : 0.62));
        const pBar = { x: pBarRaw.x, y: Math.min(lab.height - 18, Math.max(pBarRaw.y, pTrackRef.y + 48)) };
        const statusTxt = Math.abs(netF) < 0.05
          ? (Math.abs(state.vx) > 0.05 ? 'DENGEDE · SABİT HIZ' : 'DENGEDE · HAREKETSİZ')
          : (netF > 0 ? 'SAĞA (+x) İVMELENİYOR' : 'SOLA (−x) İVMELENİYOR');
        const statusCol = Math.abs(netF) < 0.05 ? PALETTE.violet : PALETTE.emerald;
        const barTxt = `Net Kuvvet: ${signed(netF, 1)} N   |   İvme: ${signed(accel, 2)} m/s²   |   Hız: ${signed(state.vx, 2)} m/s   |   ${statusTxt}`;
        ctx.save();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const bw = Math.min(lab.width - 28, ctx.measureText(barTxt).width + 26);
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = statusCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pBar.x - bw * 0.5, pBar.y - 13, bw, 26, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(barTxt, pBar.x, pBar.y + 0.5, bw - 14);
        ctx.restore();
      }

      if (!lab._activeHandle) state._dragFScale = fScale;
      const dragFScale = state._dragFScale || fScale;

      lab.registerHandle(
        'kf1_handle',
        state.x + kf1 * fScale,
        vBaseY + 0.62,
        (wx) => {
          const denom = Math.max(0.01, dragFScale * state.F1);
          state.k = clamp(Math.round(((wx - state.x) / denom) * 2) / 2, -2, 3);
          state.syncUI?.();
        },
        { radius: 16, color: PALETTE.red, hint: 'Ölçeklenmiş kuvvet' }
      );
      lab.registerHandle(
        'f2_handle',
        state.x + state.F2 * fScale,
        vBaseY,
        (wx) => {
          state.F2 = clamp(Math.round((wx - state.x) / dragFScale), -15, 15);
          state.syncUI?.();
        },
        { radius: 16, color: PALETTE.blue, hint: 'F₂' }
      );
    },
    measure(state) {
      const kf1 = state.k * state.F1;
      const R = kf1 + state.F2;
      const fNet = state.equilibrant === 'on' ? 0 : R;
      const a = fNet / state.mass;
      return {
        metrics: [
          { label: 'Skaler Çarpım', value: fmt(kf1, 1), unit: 'N' },
          { label: 'Bileşke Kuvvet', value: fmt(R, 1), unit: 'N' },
          { label: 'Dengeleyici', value: fmt(-R, 1), unit: 'N' },
          { label: 'Rayda İvme', value: fmt(a, 2), unit: 'm/s²' },
          { label: 'Araba Hızı', value: fmt(state.vx, 2), unit: 'm/s' }
        ],
        headers: ['k', 'Ölçeklenmiş kuvvet (N)', 'F₂ (N)', 'R (N)', 'F_net (N)', 'a (m/s²)', 'v (m/s)'],
        row: [fmt(state.k, 1), fmt(kf1, 1), fmt(state.F2, 1), fmt(R, 1), fmt(fNet, 1), fmt(a, 2), fmt(state.vx, 2)],
        plot: {
          title: 'İvme – Skaler Katsayı',
          xLabel: 'Skaler Katsayı (k)',
          yLabel: 'İvme (m/s²)',
          xMin: -2,
          xMax: 3,
          yMin: Math.min(-12, Math.floor((-Math.abs(state.F1 * 3) - Math.abs(state.F2)) / state.mass - 2)),
          yMax: Math.max(12, Math.ceil((Math.abs(state.F1 * 3) + Math.abs(state.F2)) / state.mass + 2)),
          color: PALETTE.red,
          curveFn: (kv) => (state.equilibrant === 'on' ? 0 : (kv * state.F1 + state.F2) / state.mass),
          point: { x: state.k, y: a }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.9.2.6 — Konum, Alınan Yol, Yer Değiştirme, Sürat ve Hız
   * ========================================================================= */
  {
    code: 'FİZ.9.2.6',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Hareketin Temel Kavramları',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Konumu bir referans noktasına göre açıklar, alınan yolu yer değiştirmeden ve sürati hızdan ayırt eder. Hızın yönü değiştiğinde sürat sabit olsa bile ivme bulunduğunu gözlemler.',
    context: 'Dairesel bir atletizm pistinde P₁ noktasından harekete başlayan bir aracın izlediği yay uzunluğu (alınan yol) ile başlangıç-bitiş arasındaki en kısa yönlü doğru (yer değiştirme) karşılaştırması.',
    steps: [
      'Tahmin Et: Çembersel pistte yarım tur ve tam tur atan bir aracın aldığı yol ile yer değiştirmesi arasındaki fark ne olur?',
      'Gözle: Taranan açıyı 90°, 180° ve 360° konumlarına getir; ardından otomatik tur modunda anlık hız okunu, ortalama sürati ve ortalama hızı karşılaştır.',
      'Açıkla: Tam tur sonunda ortalama sürat ile ortalama hızın neden farklı çıktığını yol ve yer değiştirme tanımlarıyla açıkla.'
    ],
    misconception: 'Alınan yol ile yer değiştirmenin her zaman eşit olduğu veya tam tur atan bir aracın ortalama hızının sıfırdan farklı olduğu düşünülür.',
    boundary: 'Otomatik turda sürat sabittir. El ile sürüklemede süre, başlangıçtan seçilen noktaya ulaşma süresidir. Pistin merkezi konum vektörlerinin referans noktasıdır.',
    legend: [
      { color: PALETTE.cyan, label: 'Alınan Yol (s)' },
      { color: PALETTE.emerald, label: 'Yer Değiştirme (Δx)' },
      { color: PALETTE.slate, label: 'Konum Vektörleri' },
      { color: PALETTE.amber, label: 'Anlık Hız Yönü (Otomatik Tur)' }
    ],
    controls: [
      { id: 'angleDeg', label: 'Taranan Açı', min: 0, max: 360, step: 5, default: 0, unit: '°' },
      { id: 'radius', label: 'Pist Yarıçapı', min: 2, max: 6, step: 0.5, default: 4, unit: 'm' },
      { id: 'duration', label: 'Süre', min: 1, max: 20, step: 1, default: 10, unit: 's' },
      {
        id: 'motionMode',
        label: 'Hareket Modu',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik Tur' },
          { value: 'manual', label: 'El ile Sürükle' }
        ]
      }
    ],
    presets: [
      { label: 'Çeyrek Tur', values: { angleDeg: 90, radius: 4, duration: 10, motionMode: 'manual' } },
      { label: 'Yarım Tur', values: { angleDeg: 180, radius: 4, duration: 10, motionMode: 'manual' } },
      { label: 'Tam Tur', values: { angleDeg: 360, radius: 4, duration: 10, motionMode: 'manual' } }
    ],
    probe: {
      question: 'Yarıçapı 10 m olan dairesel pistte 10 saniyede tam 1 tur (360°) atan bir koşucunun ortalama hızının büyüklüğü kaç m/s’dir?',
      options: ['0 m/s', '2 m/s', '3,14 m/s', '6,28 m/s'],
      correct: 0,
      explanation: 'Tam tur sonunda koşucu başlangıç noktasına döndüğü için yer değiştirmesi sıfır olur; dolayısıyla birim zamandaki yer değiştirme olan ortalama hız da 0 m/s’dir.'
    },
    init(state) {
      if (state._simRan) {
        state.angleDeg = 0;
        state._simRan = false;
      }
      state.finished = state.angleDeg >= 360;
    },
    onControlChange(state, id) {
      if (id === 'replay') {
        state.angleDeg = 0;
        state.finished = false;
      } else if (id === 'motionMode') {
        if (state.motionMode === 'auto' && state.angleDeg >= 360) {
          state.angleDeg = 0;
        }
        state.finished = state.motionMode === 'auto' && state.angleDeg >= 360;
      } else if (id === 'angleDeg') {
        state.finished = state.angleDeg >= 360;
      } else if (state.motionMode === 'auto' && state.angleDeg >= 360) {
        state.angleDeg = 0;
        state.finished = false;
      }
    },
    update(state, dt) {
      if (state.motionMode === 'auto' && !state.finished) {
        state._simRan = true;
        const raw = state.angleDeg + (360 / state.duration) * dt;
        if (raw >= 360) {
          state.angleDeg = 360;
          state.finished = true;
        } else {
          state.angleDeg = raw;
        }
        state.syncUI?.();
      }
    },
    render2D(lab, state) {
      const R = state.radius;
      lab.setView(0, 0, Math.max(11.0, 2 * R + 3.0), '', Math.max(9.6, 2 * R + 2.4));
      lab.drawStudioBay({ mode: 'mechanics' });
      lab.drawAxes('x (m)', 'y (m)');
      const ctx = lab.ctx;
      const c = lab.colors;

      const phi = deg2rad(state.angleDeg);
      const cp = lab.toScreen(0, 0);
      const rPx = R * lab.scale;
      const road = clamp(Math.min(rPx * .28, lab.scale * .66), 12, 44);

      // Full circular track road with outer/inner curbs & asphalt shading
      ctx.save();
      // Clipped strips of cut turf. Preserve the world axes and the angle guides.
      const rInDisc = Math.max(4, rPx - road / 2);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rInDisc, 0, Math.PI * 2);
      ctx.clip();
      const discGrad = ctx.createRadialGradient(cp.x - rInDisc * .22, cp.y - rInDisc * .34, 0, cp.x, cp.y, rInDisc);
      discGrad.addColorStop(0, lab.isDark ? '#21625894' : '#90c7ac8f');
      discGrad.addColorStop(.92, lab.isDark ? '#154639a6' : '#64a68daf');
      discGrad.addColorStop(1, lab.isDark ? '#0b2727ae' : '#417b6bb8');
      ctx.fillStyle = discGrad;
      ctx.fill();
      studioArt.surface(ctx,'grass',cp.x-rInDisc,cp.y-rInDisc,2*rInDisc,2*rInDisc,.48);
      ctx.translate(cp.x, cp.y);
      ctx.rotate(-.36);
      ctx.fillStyle = '#ffffff12';
      for (let i = -6; i < 6; i += 2) ctx.fillRect(i * rInDisc / 6, -rInDisc, rInDisc / 6, 2 * rInDisc);
      ctx.restore();
      ctx.strokeStyle = lab.isDark ? '#effff933' : '#ffffff75';
      ctx.lineWidth = 0.9;
      for (const frac of [0.42, 0.68, 0.86]) {
        if (rInDisc * frac > 14) {
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, rInDisc * frac, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (let deg = 30; deg < 360; deg += 30) {
        if (deg % 90 === 0) continue;
        const radH = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cp.x + Math.cos(radH) * Math.min(20, rInDisc * 0.25), cp.y - Math.sin(radH) * Math.min(20, rInDisc * 0.25));
        ctx.lineTo(cp.x + Math.cos(radH) * rInDisc, cp.y - Math.sin(radH) * rInDisc);
        ctx.stroke();
      }

      // Recessed anodized outer protractor bezel halo ring + fine 5-deg minor ticks
      const rTickIn = rPx + road / 2 + 2.5;
      ctx.strokeStyle = lab.isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rTickIn + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(71, 85, 105, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rTickIn + 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(100, 116, 139, 0.18)';
      ctx.lineWidth = 0.7;
      for (let deg = 0; deg < 360; deg += 5) {
        if (deg % 15 === 0) continue;
        const radM = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cp.x + Math.cos(radM) * rTickIn, cp.y - Math.sin(radM) * rTickIn);
        ctx.lineTo(cp.x + Math.cos(radM) * (rTickIn + 2.1), cp.y - Math.sin(radM) * (rTickIn + 2.1));
        ctx.stroke();
      }
      // 4 brass cardinal alignment chevrons
      ctx.fillStyle = lab.isDark ? 'rgba(245, 158, 11, 0.72)' : 'rgba(180, 83, 9, 0.72)';
      for (const deg of [0, 90, 180, 270]) {
        const radC = (deg * Math.PI) / 180;
        ctx.save();
        ctx.translate(cp.x + Math.cos(radC) * (rTickIn + 10.5), cp.y - Math.sin(radC) * (rTickIn + 10.5));
        ctx.rotate(-radC);
        ctx.beginPath();
        ctx.moveTo(-3.2, 0); ctx.lineTo(2.4, -2.5); ctx.lineTo(2.4, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Delicate outer protractor degree ticks every 15 deg
      for (let deg = 0; deg < 360; deg += 15) {
        const radT = (deg * Math.PI) / 180;
        const isMajor = deg % 45 === 0;
        const isMid = deg % 30 === 0;
        const tLen = isMajor ? 7.5 : isMid ? 5 : 3;
        ctx.strokeStyle = lab.isDark
          ? (isMajor ? 'rgba(148, 163, 184, 0.52)' : 'rgba(148, 163, 184, 0.24)')
          : (isMajor ? 'rgba(71, 85, 105, 0.48)' : 'rgba(100, 116, 139, 0.24)');
        ctx.lineWidth = isMajor ? 1.3 : 0.9;
        ctx.beginPath();
        ctx.moveTo(cp.x + Math.cos(radT) * rTickIn, cp.y - Math.sin(radT) * rTickIn);
        ctx.lineTo(cp.x + Math.cos(radT) * (rTickIn + tLen), cp.y - Math.sin(radT) * (rTickIn + tLen));
        ctx.stroke();
      }

      // Subtle shaded central angle sector wedge near origin
      if (phi > 0.04) {
        const secR = clamp(rPx * 0.28, 12, 30);
        ctx.fillStyle = lab.isDark ? 'rgba(34, 211, 238, 0.14)' : 'rgba(15, 107, 99, 0.12)';
        ctx.strokeStyle = lab.isDark ? 'rgba(34, 211, 238, 0.55)' : 'rgba(15, 107, 99, 0.52)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.arc(cp.x, cp.y, secR, 0, -phi, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (state.angleDeg >= 20) {
          const midA = phi * 0.5;
          const lblR = secR + 11;
          ctx.fillStyle = lab.isDark ? '#67e8f9' : '#0f6b63';
          ctx.font = '700 9.5px "JetBrains Mono", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${Math.round(state.angleDeg)}°`, cp.x + Math.cos(midA) * lblR, cp.y - Math.sin(midA) * lblR);
        }
      }

      // Subtle track shadow
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.13)';
      ctx.lineWidth = road + 2;
      ctx.beginPath();
      ctx.arc(cp.x + 2, cp.y + 3, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Asphalt, with raised edges lit from the same direction as the rover.
      const asphalt = ctx.createRadialGradient(cp.x, cp.y, rInDisc, cp.x, cp.y, rPx + road / 2);
      asphalt.addColorStop(0, '#182635');
      asphalt.addColorStop(.14, '#405063');
      asphalt.addColorStop(.54, '#344254');
      asphalt.addColorStop(.87, '#48586a');
      asphalt.addColorStop(1, '#1a2737');
      ctx.strokeStyle = asphalt;
      ctx.lineWidth = road;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // İç ve dış beyaz stadyum pist çizgileri
      ctx.strokeStyle = lab.isDark ? 'rgba(248, 250, 252, 0.55)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx + road / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, Math.max(rPx * 0.7, rPx - road / 2), 0, Math.PI * 2);
      ctx.stroke();

      // Alternating kerb paint, separate from the moving distance trace.
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineWidth = Math.min(4, road * .12);
      const kerbR = rPx + road / 2 - ctx.lineWidth / 2;
      const dash = Math.PI * kerbR / 40;
      ctx.strokeStyle = '#f4f5ef';
      ctx.beginPath(); ctx.arc(cp.x, cp.y, kerbR, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([dash, dash]);
      ctx.strokeStyle = '#e35337';
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#ffffffe0';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Checkered start/finish timing line & optical gate bollards at angle 0 deg (R, 0)
      const sfCols = 4;
      const sfRows = 2;
      const cellW = road / sfCols;
      const cellH = 3.2;
      const sfLeft = cp.x + rPx - road * 0.5;
      for (let r = 0; r < sfRows; r++) {
        for (let col = 0; col < sfCols; col++) {
          ctx.fillStyle = (r + col) % 2 === 0 ? 'rgba(248, 250, 252, 0.86)' : 'rgba(15, 23, 42, 0.82)';
          ctx.fillRect(sfLeft + col * cellW, cp.y - cellH + r * cellH, cellW, cellH);
        }
      }
      for (const side of [-1, 1]) {
        const bx = cp.x + rPx + side * (road * 0.5 + 3.8);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(bx, cp.y, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx, cp.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Machined brass central surveyor pedestal hub collar with 6 micro-rivets at origin
      const hubG = ctx.createRadialGradient(cp.x - 2, cp.y - 2, 1, cp.x, cp.y, 9.5);
      hubG.addColorStop(0, '#fef08a');
      hubG.addColorStop(0.55, '#ca8a04');
      hubG.addColorStop(1, '#713f12');
      ctx.fillStyle = lab.isDark ? '#1e293b' : '#cbd5e1';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hubG;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lab.isDark ? '#cbd5e1' : '#334155';
      for (let ri = 0; ri < 6; ri++) {
        const ra = (ri * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(cp.x + Math.cos(ra) * 7.4, cp.y + Math.sin(ra) * 7.4, 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      // Highlighted traveled arc trail (path length s) with soft luminous glow
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, -phi, true);
      ctx.stroke();

      ctx.globalAlpha = 0.96;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, -phi, true);
      ctx.stroke();

      // Directional trail chevrons along traveled arc
      const nChev = Math.ceil(state.angleDeg / 45);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      for (let k = 1; k <= nChev; k++) {
        const aC = (phi * k) / (nChev + 1);
        const cxC = cp.x + Math.cos(aC) * rPx;
        const cyC = cp.y - Math.sin(aC) * rPx;
        ctx.save();
        ctx.translate(cxC, cyC);
        ctx.rotate(-aC - Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-4, -3.5);
        ctx.lineTo(3, 0);
        ctx.lineTo(-4, 3.5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      const p1x = R;
      const p1y = 0;
      const p2x = R * Math.cos(phi);
      const p2y = R * Math.sin(phi);
      const overlapStart = state.angleDeg < 20 || state.angleDeg > 340;

      // Position vectors r1 and r2 from reference origin O (0°/360° çakışmasını engelle)
      lab.drawVector(0, 0, p1x, p1y, { color: PALETTE.slate, label: overlapStart ? '' : 'r₁', width: 2.2 });
      lab.drawVector(0, 0, p2x, p2y, { color: PALETTE.indigo, label: overlapStart ? 'r₁ ≈ r₂' : 'r₂', width: 2.4 });

      // Displacement vector Δx from P1 to P2
      const dx = p2x - p1x;
      const dy = p2y - p1y;
      if (Math.hypot(dx, dy) > 0.12) {
        lab.drawVector(p1x, p1y, dx, dy, { color: PALETTE.emerald, label: 'Δx', width: 3.6 });
      } else if (state.angleDeg > 359.5) {
        lab.queueLabel('Tam tur · Yer değiştirme sıfır', R * 0.65, R + 0.85, { color: PALETTE.emerald });
      }

      if (state.motionMode === 'auto') {
        lab.drawVector(p2x, p2y, -Math.sin(phi) * 1.3, Math.cos(phi) * 1.3, {
          color: PALETTE.amber, label: 'Anlık hız yönü', width: 3
        });
      }
      if (state.angleDeg > 8) {
        const midPhi = phi * 0.5;
        lab.queueLabel('s', (R + 0.78) * Math.cos(midPhi), (R + 0.78) * Math.sin(midPhi), { color: PALETTE.cyan });
      }

      // Yan yana canlı Sürat vs |Hız| karşılaştırma rozetleri
      {
        const sLen = R * phi;
        const dispLen = 2 * R * Math.sin(phi * 0.5);
        const tEl = state.motionMode === 'auto' ? state.duration * state.angleDeg / 360 : state.duration;
        const spdTxt = tEl > 0 ? `${fmt(sLen / tEl, 2)} m/s` : '—';
        const velTxt = tEl > 0 ? `${fmt(dispLen / tEl, 2)} m/s` : '—';
        const pLeft = lab.toScreen(-R - 1.1, R + 0.9);
        const pRight = lab.toScreen(R + 1.1, R + 0.9);
        drawInstrumentPill(ctx, Math.max(14, pLeft.x), Math.max(16, pLeft.y), 'Sürat (s/t)', spdTxt, {
          accent: PALETTE.cyan,
          dark: lab.isDark,
          align: 'left'
        });
        drawInstrumentPill(ctx, Math.min(lab.width - 14, pRight.x), Math.max(16, pRight.y), '|Hız| (Δx/t)', velTxt, {
          accent: PALETTE.emerald,
          dark: lab.isDark,
          align: 'right'
        });
      }

      // Start/Finish checkered line & beacon at P1
      const sP1 = lab.toScreen(p1x, p1y);
      ctx.save();
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#ffffff' : '#0f172a';
          ctx.fillRect(sP1.x - 10 + col * 5, sP1.y - 4 + r * 4, 5, 4);
        }
      }
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(sP1.x, sP1.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('P₁ Başlangıç', p1x, -1.12, { color: PALETTE.amber });

      // Sleek top-down lab rover vehicle at P2 with soft contact shadow
      const sP2 = lab.toScreen(p2x, p2y);
      const topW = Math.max(54, road * 1.92);
      studioArt.overheadCar(ctx,sP2.x,sP2.y,topW*.82,-phi-Math.PI/2,'#ee6131');


      // Draggable vehicle handle
      lab.registerHandle('carP2', p2x, p2y, (wx, wy) => {
        let deg = rad2deg(Math.atan2(wy, wx));
        if (deg < 0 || (deg === 0 && state.angleDeg > 180)) deg += 360;
        state.angleDeg = clamp(Math.round(deg / 5) * 5, 0, 360);
        state.motionMode = 'manual';
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });
    },
    measure(state) {
      const R = state.radius;
      const phi = deg2rad(state.angleDeg);
      const s = R * phi;
      const disp = 2 * R * Math.sin(phi * 0.5);
      const elapsed = state.motionMode === 'auto' ? state.duration * state.angleDeg / 360 : state.duration;
      const vSpeed = elapsed > 0 ? fmt(s / elapsed, 2) : '—';
      const vVel = elapsed > 0 ? fmt(disp / elapsed, 2) : '—';
      const instantaneousSpeed = state.motionMode === 'auto' ? fmt(2 * Math.PI * R / state.duration, 2) : '—';
      return {
        metrics: [
          { label: 'Alınan Yol', value: fmt(s, 2), unit: 'm' },
          { label: 'Yer Değiştirme', value: fmt(disp, 2), unit: 'm' },
          { label: 'Ortalama Sürat', value: vSpeed, unit: 'm/s' },
          { label: 'Ortalama Hızın Büyüklüğü', value: vVel, unit: 'm/s' },
          { label: 'Anlık Sürat (Otomatik Tur)', value: instantaneousSpeed, unit: 'm/s' }
        ],
        headers: ['φ (°)', 'R (m)', 'Süre (s)', 's (m)', '|Δx| (m)', 'Ortalama sürat (m/s)', 'Ortalama hız büyüklüğü (m/s)'],
        row: [fmt(state.angleDeg, 0), fmt(R, 1), fmt(elapsed, 2), fmt(s, 2), fmt(disp, 2), vSpeed, vVel],
        plot: {
          title: 'Alınan Yol ve Yer Değiştirme – Açı',
          xLabel: 'Tur Açısı φ (°)',
          yLabel: 'Uzunluk (m)',
          xMin: 0,
          xMax: 360,
          yMin: 0,
          yMax: Math.max(10, Math.ceil(2 * Math.PI * R * 1.1)),
          color: PALETTE.blue,
          primaryLabel: 'Alınan yol (s)',
          secondaryLabel: 'Yer değiştirme (|Δx|)',
          secondaryColor: PALETTE.emerald,
          curveFn: (deg) => R * deg2rad(deg),
          secondaryFn: (deg) => 2 * R * Math.sin(deg2rad(deg) * 0.5),
          point: { x: state.angleDeg, y: s }
        }
      };
    }
  }
];
