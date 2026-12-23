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
    context: 'Bir halatla çekme deneyinde farklı doğrultulardaki iki kuvvetin birlikte etkisini geometrik yöntemlerle bulun.',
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
      const mode = state.viewMode || 'all';

      // Keep the pointer-to-world transform stable while a vector end is being dragged.
      if (!state.vectorFrame || !lab._activeHandle) {
        const xMin = Math.min(0, ax, bx, rx);
        const xMax = Math.max(0, ax, bx, rx);
        const yMin = Math.min(0, ay, by, ry);
        const yMax = Math.max(0, ay, by, ry);
        state.vectorFrame = [(xMin + xMax) / 2, (yMin + yMax) / 2,
          Math.max(22, xMax - xMin + 4), '', Math.max(12.4, yMax - yMin + 4)];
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
      const tableR = 10 * lab.scale;
      const bezelW = clamp(lab.scale * 0.48, 8, 16);

      // Precision circular Force Table / engraved laboratory protractor deck centered at origin
      ctx.save();
      const ambientR = tableR + bezelW + 22;
      const ambGrad = ctx.createRadialGradient(pO.x, pO.y, tableR * 0.2, pO.x, pO.y, ambientR);
      ambGrad.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(14, 165, 233, 0.06)');
      ambGrad.addColorStop(0.72, isDark ? 'rgba(15, 23, 42, 0.24)' : 'rgba(15, 23, 42, 0.05)');
      ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ambGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, ambientR, 0, Math.PI * 2);
      ctx.fill();

      // Radial brushed-steel force-table leveling brackets with brass thumbscrews
      for (const deg of [45, 135, 225, 315]) {
        const ra = (deg * Math.PI) / 180;
        const bx = pO.x + Math.cos(ra) * (tableR + bezelW + 6);
        const by = pO.y + Math.sin(ra) * (tableR + bezelW + 6);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ra);
        const brG = ctx.createLinearGradient(-10, -8, 12, 8);
        brG.addColorStop(0, isDark ? '#475569' : '#94a3b8');
        brG.addColorStop(1, isDark ? '#1e293b' : '#475569');
        ctx.fillStyle = brG;
        ctx.beginPath();
        ctx.roundRect(-10, -7.5, 21, 15, 4);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(3.5, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = isDark ? '#e2e8f0' : '#f8fafc';
        ctx.beginPath();
        ctx.arc(3.5, 0, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Subtle outer alignment vernier ticks around the force table collar
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(51, 65, 85, 0.24)';
      ctx.lineWidth = 1;
      for (let di = 0; di < 12; di++) {
        const da = (di * Math.PI) / 6;
        const r1 = tableR + bezelW + 1;
        const r2 = r1 + (di % 3 === 0 ? 7 : 4);
        ctx.beginPath();
        ctx.moveTo(pO.x + Math.cos(da) * r1, pO.y + Math.sin(da) * r1);
        ctx.lineTo(pO.x + Math.cos(da) * r2, pO.y + Math.sin(da) * r2);
        ctx.stroke();
      }

      // Brushed metallic outer protractor bezel with soft elevation shadow
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.18)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 5;
      const rimGrad = ctx.createLinearGradient(pO.x - tableR, pO.y - tableR, pO.x + tableR, pO.y + tableR);
      if (isDark) {
        rimGrad.addColorStop(0, '#64748b');
        rimGrad.addColorStop(0.28, '#334155');
        rimGrad.addColorStop(0.65, '#1e293b');
        rimGrad.addColorStop(1, '#475569');
      } else {
        rimGrad.addColorStop(0, '#f8fafc');
        rimGrad.addColorStop(0.32, '#cbd5e1');
        rimGrad.addColorStop(0.7, '#94a3b8');
        rimGrad.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, tableR + bezelW, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Thin outer rim bevel edge
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.24)' : 'rgba(51, 65, 85, 0.30)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, tableR + bezelW, 0, Math.PI * 2);
      ctx.stroke();

      // Recessed matte glass force-table deck surface
      const deckGrad = ctx.createRadialGradient(pO.x - tableR * 0.28, pO.y - tableR * 0.28, 6, pO.x, pO.y, tableR);
      if (isDark) {
        deckGrad.addColorStop(0, 'rgba(30, 41, 59, 0.72)');
        deckGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.76)');
        deckGrad.addColorStop(1, 'rgba(2, 6, 23, 0.86)');
      } else {
        deckGrad.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
        deckGrad.addColorStop(0.68, 'rgba(241, 245, 249, 0.86)');
        deckGrad.addColorStop(1, 'rgba(226, 232, 240, 0.90)');
      }
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, tableR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(71, 85, 105, 0.30)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Engraved diagonal specular sheen streak across upper-left quadrant of glass deck
      ctx.save();
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, tableR - 1, 0, Math.PI * 2);
      ctx.clip();
      const sheenGrad = ctx.createLinearGradient(pO.x - tableR, pO.y - tableR, pO.x + tableR * 0.3, pO.y + tableR * 0.3);
      sheenGrad.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.55)');
      sheenGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(pO.x - tableR, pO.y - tableR, tableR * 2, tableR * 2);

      // Subtle 30° radial compass guide spokes inside deck
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(71, 85, 105, 0.08)';
      ctx.lineWidth = 1;
      for (let deg = 0; deg < 180; deg += 30) {
        if (deg % 90 === 0) continue;
        const r = deg2rad(deg);
        ctx.beginPath();
        ctx.moveTo(pO.x - Math.cos(r) * tableR, pO.y + Math.sin(r) * tableR);
        ctx.lineTo(pO.x + Math.cos(r) * tableR, pO.y - Math.sin(r) * tableR);
        ctx.stroke();
      }
      ctx.restore();

      // Engraved degree graduations around the brushed metallic bezel (5° minor, 15° mid, 45° major)
      for (let deg = 0; deg < 360; deg += 5) {
        const rad = deg2rad(deg);
        const cs = Math.cos(rad);
        const sn = -Math.sin(rad);
        const isMaj = deg % 45 === 0;
        const isMid = deg % 15 === 0;
        const tLen = isMaj ? bezelW * 0.72 : isMid ? bezelW * 0.48 : bezelW * 0.28;
        ctx.strokeStyle = isMaj
          ? (isDark ? 'rgba(251, 191, 36, 0.78)' : 'rgba(146, 64, 14, 0.72)')
          : isMid
            ? (isDark ? 'rgba(226, 232, 240, 0.48)' : 'rgba(30, 41, 59, 0.46)')
            : (isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(51, 65, 85, 0.24)');
        ctx.lineWidth = isMaj ? 1.5 : isMid ? 1.0 : 0.7;
        ctx.beginPath();
        ctx.moveTo(pO.x + cs * (tableR + 0.8), pO.y + sn * (tableR + 0.8));
        ctx.lineTo(pO.x + cs * (tableR + 0.8 + tLen), pO.y + sn * (tableR + 0.8 + tLen));
        ctx.stroke();
      }

      // Outer subtle degree badges at 45° intervals strictly inside playable insets
      const insV = lab.insets || { top: 8, right: 8, bottom: 8, left: 8 };
      const inPlayable = (px, py, mx = 16, my = 10) => (
        px >= insV.left + mx && px <= lab.width - insV.right - mx &&
        py >= insV.top + my && py <= lab.height - insV.bottom - my
      );
      if (tableR >= 110) {
        ctx.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isDark ? 'rgba(203, 213, 225, 0.62)' : 'rgba(51, 65, 85, 0.62)';
        for (const deg of [45, 135, 225, 315]) {
          const rad = deg2rad(deg);
          const lblR = tableR + bezelW + 13;
          const lx = pO.x + Math.cos(rad) * lblR;
          const ly = pO.y - Math.sin(rad) * lblR;
          if (inPlayable(lx, ly, 18, 10)) ctx.fillText(`${deg}°`, lx, ly);
        }
      }

      // Polar range rings (2 N intervals) with soft alternating emphasis and diagonal numeric ticks
      for (let rN = 2; rN <= 8; rN += 2) {
        const rPx = rN * lab.scale;
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(71, 85, 105, 0.16)';
        ctx.lineWidth = rN === 6 ? 1.15 : 0.9;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(pO.x, pO.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        if (lab.scale >= 14 && (rN === 4 || rN === 8)) {
          const rxLbl = pO.x + rPx * 0.707 + 2;
          const ryLbl = pO.y + rPx * 0.707 + 1;
          if (inPlayable(rxLbl + 8, ryLbl + 5, 10, 8)) {
            ctx.save();
            ctx.setLineDash([]);
            ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
            ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.52)' : 'rgba(71, 85, 105, 0.52)';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(`${rN}N`, rxLbl, ryLbl);
            ctx.restore();
          }
        }
      }
      ctx.setLineDash([]);
      ctx.restore();

      lab.drawAxes('x (N)', 'y (N)');

      // Translucent shaded parallelogram with multi-stop diagonal emerald gradient & rim edge
      if (mode === 'all' || mode === 'para') {
        ctx.save();
        const pGrad = ctx.createLinearGradient(pO.x, pO.y, pR.x, pR.y);
        pGrad.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.07)' : 'rgba(16, 185, 129, 0.06)');
        pGrad.addColorStop(0.55, isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(16, 185, 129, 0.13)');
        pGrad.addColorStop(1, isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(5, 150, 105, 0.22)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.lineTo(pA.x, pA.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.closePath();
        ctx.fill();

        // Crisp subtle inner edge highlight on opposite faces
        ctx.strokeStyle = isDark ? 'rgba(110, 231, 183, 0.24)' : 'rgba(5, 150, 105, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Right-angle square marker when A and B are perpendicular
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

        drawDashedLine(lab, ax, ay, rx, ry, PALETTE.blue, [6, 4], 1.8, 0.8);
        drawDashedLine(lab, bx, by, rx, ry, PALETTE.red, [6, 4], 1.8, 0.8);
      }

      // Tip-to-tail shifted B vector with soft triangle fill and ghost trail at origin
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
        lab.drawVector(ax, ay, bx, by, { color: PALETTE.blue, label: 'B', width: 2.9 });
      }

      // Orthogonal component projections with axis foot nodes and right-angle ticks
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
          lab.drawVector(0, 0, rx, 0, { color: PALETTE.amber, label: 'Rₓ', width: 2.4 });
        }
        if (Math.abs(ry) > 0.25) {
          lab.drawVector(0, 0, 0, ry, { color: PALETTE.amber, label: 'R_y', width: 2.4 });
        }
      }

      // Translucent shaded angular sectors behind angle arcs
      ctx.save();
      if (state.angA > 4 && state.angA < 356) {
        ctx.fillStyle = isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(220, 38, 38, 0.10)';
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.arc(pO.x, pO.y, 1.35 * lab.scale, 0, -radA, true);
        ctx.closePath();
        ctx.fill();
      }
      if (rMag > 0.5) {
        const normR = radR < 0 ? radR + Math.PI * 2 : radR;
        if (normR > 0.08 && normR < Math.PI * 2 - 0.08) {
          ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.11)' : 'rgba(5, 150, 105, 0.08)';
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.arc(pO.x, pO.y, 2.05 * lab.scale, 0, -normR, true);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // Angle arcs
      if (state.angA > 4 && state.angA < 356) {
        lab.drawAngleArc(0, 0, 1.35, 0, radA, '', PALETTE.red);
      }
      if (rMag > 0.5) {
        const normR = radR < 0 ? radR + Math.PI * 2 : radR;
        if (normR > 0.08 && normR < Math.PI * 2 - 0.08) {
          lab.drawAngleArc(0, 0, 2.05, 0, normR, 'θ_R', PALETTE.emerald);
        }
      }

      // Kuvvet masası kenar makaraları ve dinamik merkez halkasına bağlanan çekme halatları
      const ringWx = state.ringX || 0;
      const ringWy = state.ringY || 0;
      {
        const pulWorldR = tableR / Math.max(10, lab.scale) + 0.56;
        const pAx = pulWorldR * Math.cos(radA);
        const pAy = pulWorldR * Math.sin(radA);
        lab.drawCord(ringWx, ringWy, pAx, pAy, isDark ? 'rgba(248, 113, 113, 0.44)' : 'rgba(220, 38, 38, 0.38)');
        lab.drawPulley(pAx, pAy, 0.34, radA + ringWx * 0.4);
        if (mode !== 'tip') {
          const pBx = pulWorldR * Math.cos(radB);
          const pBy = pulWorldR * Math.sin(radB);
          lab.drawCord(ringWx, ringWy, pBx, pBy, isDark ? 'rgba(96, 165, 250, 0.44)' : 'rgba(37, 99, 235, 0.38)');
          lab.drawPulley(pBx, pBy, 0.34, radB + ringWy * 0.4);
        }
      }

      // Soft luminous under-glow trails beneath primary vectors for studio depth
      const drawGlowShaft = (p1, p2, rgba, width) => {
        ctx.save();
        ctx.strokeStyle = rgba;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      };
      drawGlowShaft(pO, pA, isDark ? 'rgba(248, 113, 113, 0.24)' : 'rgba(239, 68, 68, 0.16)', 9);
      if (mode !== 'tip') {
        drawGlowShaft(pO, pB, isDark ? 'rgba(96, 165, 250, 0.24)' : 'rgba(59, 130, 246, 0.16)', 9);
      } else {
        drawGlowShaft(pA, pR, isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(59, 130, 246, 0.14)', 8);
      }
      if (rMag > 0.08) {
        drawGlowShaft(pO, pR, isDark ? 'rgba(52, 211, 153, 0.30)' : 'rgba(16, 185, 129, 0.20)', 11);
      }

      // Primary vectors
      lab.drawVector(0, 0, ax, ay, { color: PALETTE.red, label: 'A', width: 3.3 });
      if (mode !== 'tip') {
        lab.drawVector(0, 0, bx, by, { color: PALETTE.blue, label: 'B', width: 3.3 });
      }
      if (rMag > 0.08) {
        lab.drawVector(0, 0, rx, ry, { color: PALETTE.emerald, label: 'R', width: 3.9 });
      }

      if (rMag < 1e-9) lab.queueLabel('Bileşke sıfır · Yön tanımsız', 0, -1.15, { color: PALETTE.emerald });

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

      // Dynamic hollow brass force-table ring (pulls toward R; centers cleanly only when R = 0)
      const pRing = lab.toScreen(ringWx, ringWy);
      const isEq2D = rMag < 0.05;
      ctx.save();
      ctx.shadowColor = isEq2D ? 'rgba(16, 185, 129, 0.55)' : 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = isEq2D ? 10 : 7;
      ctx.shadowOffsetY = 2;
      ctx.strokeStyle = isEq2D ? PALETTE.emerald : '#f59e0b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(pRing.x, pRing.y, 10.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const pinGrad = ctx.createRadialGradient(pO.x - 2.2, pO.y - 2.2, 0.8, pO.x, pO.y, 6.8);
      pinGrad.addColorStop(0, '#fef9c3');
      pinGrad.addColorStop(0.45, '#f59e0b');
      pinGrad.addColorStop(0.85, '#b45309');
      pinGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = pinGrad;
      ctx.beginPath();
      ctx.arc(pO.x, pO.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.metalDark;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Tiny inner specular highlight glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(pO.x - 2, pO.y - 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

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
    context: 'İki kütleyi dijital teraziye koyduğumuzda yönün önemi yoktur (skaler toplama), ancak kuvvet masasında iki ipin arasındaki açı değiştiğinde bileşke kuvvet dramatik biçimde değişir (vektörel toplama).',
    steps: [
      'Tahmin Et: İki kütlenin toplamı ile aynı doğrultuda olmayan iki kuvvetin bileşkesi aynı kuralla mı hesaplanır? Önce tahminini belirle.',
      'Gözle: İki kütleyi karşılaştır, ardından F₁ ve F₂ kuvvetlerini sabit tutup aralarındaki açıyı değiştirerek bileşke büyüklüğünü izle.',
      'Açıkla: Skaler ve vektörel büyüklüklerin toplanma biçimindeki temel farkı açı değişiminin etkisine dayanarak açıkla.'
    ],
    misconception: 'Kütle, sıcaklık ve zaman gibi skaler büyüklüklere yön atfetmek veya vektörel kuvvetleri açıya bakmadan doğrudan toplamak yaygın bir kavram yanılgısıdır.',
    boundary: 'Kütleler klasik mekanik sınırında sabit kabul edilir; kuvvet masası yatay düzlemde sürtünmesiz ve eşmerkezli halka modeliyle ele alınır.',
    legend: [
      { color: PALETTE.amber, label: 'Skaler Kütle' },
      { color: PALETTE.red, label: 'F₁ Kuvveti' },
      { color: PALETTE.blue, label: 'F₂ Kuvveti' },
      { color: PALETTE.emerald, label: 'Bileşke R' }
    ],
    controls: [
      { id: 'm1', label: 'Kütle 1', min: 1, max: 10, step: 0.5, default: 4, unit: 'kg' },
      { id: 'm2', label: 'Kütle 2', min: 1, max: 10, step: 0.5, default: 3, unit: 'kg' },
      { id: 'F1', label: 'Kuvvet F₁', min: 1, max: 10, step: 0.5, default: 6, unit: 'N' },
      { id: 'F2', label: 'Kuvvet F₂', min: 1, max: 10, step: 0.5, default: 8, unit: 'N' },
      { id: 'theta', label: 'Kuvvetler Açısı', min: 0, max: 180, step: 5, default: 90, unit: '°' }
    ],
    presets: [
      { label: 'Aynı Yön', values: { F1: 6, F2: 4, theta: 0 } },
      { label: 'Dik Kuvvet', values: { F1: 6, F2: 8, theta: 90 } },
      { label: 'Eşit 120°', values: { F1: 7, F2: 7, theta: 120 } },
      { label: 'Zıt Yön', values: { F1: 8, F2: 5, theta: 180 } }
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
      lab.setView(0, 0.2, 22);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      // Vertical divider between Scalar (left) and Vector (right) benches
      drawDashedLine(lab, -0.5, -5.2, -0.5, 5.4, c.axis, [6, 6], 1.5, 0.6);

      // ---- LEFT SIDE: SCALAR DIGITAL BALANCE ----
      const sx = -5.8;
      lab.drawLabBench(-3.4, -10.5, -1.0, { thickness: 0.44, ticks: true });
      lab.queueLabel('SKALER: KÜTLE TERAZİSİ', sx, 4.6, { color: PALETTE.amber });

      // Soft contact shadow under scale base on oak bench
      const baseP = lab.toScreen(sx, -2.58);
      const benchP = lab.toScreen(sx, -3.4);
      const baseW = 5.5 * lab.scale;
      const baseH = 1.48 * lab.scale;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(benchP.x, benchP.y + 1, baseW * 0.54, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rubber leveling feet
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(baseP.x - baseW * 0.42, benchP.y - 6, 14, 6);
      ctx.fillRect(baseP.x + baseW * 0.42 - 14, benchP.y - 6, 14, 6);

      // Brushed anodized aluminum scale chassis
      const baseGrad = ctx.createLinearGradient(baseP.x, baseP.y - baseH / 2, baseP.x, baseP.y + baseH / 2);
      baseGrad.addColorStop(0, lab.isDark ? '#475569' : '#e2e8f0');
      baseGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#cbd5e1');
      baseGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#94a3b8');
      ctx.fillStyle = baseGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(baseP.x - baseW / 2, baseP.y - baseH / 2, baseW, baseH, 10);
      ctx.fill();
      ctx.stroke();

      // Top chassis specular bevel
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(baseP.x - baseW / 2 + 10, baseP.y - baseH / 2 + 2);
      ctx.lineTo(baseP.x + baseW / 2 - 10, baseP.y - baseH / 2 + 2);
      ctx.stroke();

      // Recessed digital LCD readout
      const lcdW = baseW * 0.68;
      const lcdH = baseH * 0.48;
      ctx.fillStyle = lab.isDark ? '#022c22' : '#ecfdf5';
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(baseP.x - lcdW / 2, baseP.y - lcdH / 2, lcdW, lcdH, 5);
      ctx.fill();
      ctx.stroke();

      const mTot = state.m1 + state.m2;
      ctx.fillStyle = lab.isDark ? '#34d399' : '#065f46';
      ctx.font = `700 ${compact ? 11 : 15}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fmt(mTot, 1)} kg`, baseP.x, baseP.y + 1, lcdW * 0.88);
      ctx.restore();

      // Stainless steel weighing pan stem, compression spring & plate with live damped deflection
      const panDeflect = Number.isFinite(state.panDisp) ? state.panDisp : clamp(mTot * 0.015, 0, 0.24);
      const panY = -1.36 - panDeflect;
      const stemTop = lab.toScreen(sx, panY);
      const stemBot = lab.toScreen(sx, -1.84);
      const panP1 = lab.toScreen(sx - 2.65, panY);
      const panP2 = lab.toScreen(sx + 2.65, panY);
      lab.drawSpring(sx, -1.84, sx, panY, 6, 0.26, '#64748b');
      ctx.save();
      const stemGrad = ctx.createLinearGradient(stemTop.x - 7, 0, stemTop.x + 7, 0);
      stemGrad.addColorStop(0, '#475569');
      stemGrad.addColorStop(0.45, '#e2e8f0');
      stemGrad.addColorStop(1, '#334155');
      ctx.fillStyle = stemGrad;
      ctx.fillRect(stemTop.x - 5, stemTop.y, 10, stemBot.y - stemTop.y);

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

      // Two scalar mass blocks (m2 can be rotated/reoriented to prove direction does not change scalar sum!)
      const h1 = clamp(0.85 + state.m1 * 0.14, 0.9, 2.3);
      const h2 = clamp(0.85 + state.m2 * 0.14, 0.9, 2.3);
      const m2Deg = state.m2Angle || 0;
      const m2Rad = deg2rad(m2Deg);
      const m2Cx = sx + 1.15;
      const m2Cy = panY + h2 / 2 + 0.08;
      lab.drawBlock(sx - 1.15, panY + h1 / 2 + 0.08, 1.8, h1, {
        color: PALETTE.amber,
        label: compact ? '1' : `${fmt(state.m1, 1)} kg`
      });
      lab.drawBlock(m2Cx, m2Cy, 1.8, h2, {
        color: PALETTE.orange,
        label: compact ? '2' : `${fmt(state.m2, 1)} kg`
      });
      // Orientation indicator dial on m2 showing it can be turned in any direction with zero change in Σm
      const dialP = lab.toScreen(m2Cx, panY + h2 + 0.36);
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
      lab.registerHandle('scalarOrient', m2Cx + Math.cos(m2Rad) * 0.42, panY + h2 + 0.36 + Math.sin(m2Rad) * 0.42, (wx, wy) => {
        let deg = rad2deg(Math.atan2(wy - (panY + h2 + 0.36), wx - m2Cx));
        if (deg < 0) deg += 360;
        state.m2Angle = Math.round(deg / 15) * 15 % 360;
      }, { color: PALETTE.orange, radius: 10, hint: 'Yönü çevir (Kütle değişmez!)' });

      // Üst kancalı pirinç standart kütle halkası (m1)
      lab.drawCircuitTerminal(sx - 1.15, panY + h1 + 0.14, '#d97706');
      if (compact) {
        lab.queueLabel(`1: ${fmt(state.m1, 1)} kg · 2: ${fmt(state.m2, 1)} kg`, sx, 1.78, { color: c.text });
      }
      lab.queueLabel(`Toplam: ${fmt(mTot, 1)} kg · Yön (${m2Deg}°) etkilemez`, sx, 3.32, { color: PALETTE.amber });

      // ---- RIGHT SIDE: GRADUATED METALLIC VECTOR FORCE TABLE ----
      const fx = 4.6;
      const fy = -0.2;
      const tableR = 3.95;
      lab.queueLabel('VEKTÖREL: KUVVET MASASI', fx, 4.6, { color: PALETTE.emerald });

      const cp = lab.toScreen(fx, fy);
      const rPx = tableR * lab.scale;
      const rimThick = Math.max(12, 0.34 * lab.scale);

      ctx.save();
      // Soft drop shadow beneath circular force table
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(cp.x + 4, cp.y + 7, rPx + rimThick, 0, Math.PI * 2);
      ctx.fill();

      // Outer graduated brushed metallic rim (machined aluminum/brass bezel)
      const rimGrad = ctx.createLinearGradient(cp.x - rPx, cp.y - rPx, cp.x + rPx, cp.y + rPx);
      if (lab.isDark) {
        rimGrad.addColorStop(0, '#64748b');
        rimGrad.addColorStop(0.35, '#94a3b8');
        rimGrad.addColorStop(0.65, '#475569');
        rimGrad.addColorStop(1, '#1e293b');
      } else {
        rimGrad.addColorStop(0, '#f1f5f9');
        rimGrad.addColorStop(0.35, '#cbd5e1');
        rimGrad.addColorStop(0.7, '#94a3b8');
        rimGrad.addColorStop(1, '#64748b');
      }
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx + rimThick, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner brushed metallic table deck
      const deckGrad = ctx.createRadialGradient(cp.x - rPx * 0.25, cp.y - rPx * 0.25, rPx * 0.08, cp.x, cp.y, rPx);
      deckGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#f8fafc');
      deckGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#e2e8f0');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle concentric force calibration rings on deck
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.14)';
      ctx.lineWidth = 1;
      for (const frac of [0.33, 0.66]) {
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Fine degree tick marks every 5° / 15° / 45° etched on metallic rim
      for (let d = 0; d < 360; d += 5) {
        const radT = deg2rad(d);
        const is45 = d % 45 === 0;
        const is15 = d % 15 === 0;
        const inner = is45 ? rPx - 6 : (is15 ? rPx : rPx + 3);
        const outer = rPx + rimThick * (is45 ? 0.78 : (is15 ? 0.62 : 0.42));
        ctx.strokeStyle = is45 ? (lab.isDark ? '#f8fafc' : '#0f172a') : (lab.isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.45)');
        ctx.lineWidth = is45 ? 1.7 : (is15 ? 1.2 : 0.8);
        ctx.beginPath();
        ctx.moveTo(cp.x + Math.cos(radT) * inner, cp.y - Math.sin(radT) * inner);
        ctx.lineTo(cp.x + Math.cos(radT) * outer, cp.y - Math.sin(radT) * outer);
        ctx.stroke();
      }

      // Cardinal angle markings on deck inner edge
      ctx.fillStyle = c.textMuted;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (lab.width >= 520) {
        [0, 90, 180, 270].forEach((degMark) => {
          const rm = deg2rad(degMark);
          ctx.fillText(`${degMark}°`, cp.x + Math.cos(rm) * (rPx - 18), cp.y - Math.sin(rm) * (rPx - 18));
        });
      }
      ctx.restore();

      // Scale forces nicely into table radius so even max resultant (F1 + F2 = 20 N) stays cleanly inside the deck
      const fScale = Math.min(0.30, (tableR - 0.35) / Math.max(10, state.F1 + state.F2));
      const rad = deg2rad(state.theta);
      const f1x = state.F1 * fScale;
      const f1y = 0;
      const f2x = state.F2 * fScale * Math.cos(rad);
      const f2y = state.F2 * fScale * Math.sin(rad);
      const rx = f1x + f2x;
      const ry = f1y + f2y;

      // Rim-mounted grooved pulley wheels with brass hubs for F₁ (0°) and F₂ (θ)
      const ringWx = fx + (state.ringX || 0);
      const ringWy = fy + (state.ringY || 0);
      const pulR = tableR + 0.48;
      const p1Wx = fx + pulR;
      const p1Wy = fy;
      const p2Wx = fx + pulR * Math.cos(rad);
      const p2Wy = fy + pulR * Math.sin(rad);
      const cordShift1 = Math.hypot(p1Wx - ringWx, p1Wy - ringWy) - pulR;
      const cordShift2 = Math.hypot(p2Wx - ringWx, p2Wy - ringWy) - pulR;
      const hang1 = clamp(0.54 - cordShift1 * 0.45, 0.28, 0.92);
      const hang2 = clamp(0.56 - cordShift2 * 0.45, 0.28, 0.92);

      // Taut force cords running from the PHYSICALLY DISPLACED brass ring to rim pulleys + moving hanging weights
      lab.drawCord(ringWx, ringWy, p1Wx, p1Wy, lab.isDark ? 'rgba(248, 113, 113, 0.62)' : 'rgba(220, 38, 38, 0.56)');
      lab.drawCord(ringWx, ringWy, p2Wx, p2Wy, lab.isDark ? 'rgba(96, 165, 250, 0.62)' : 'rgba(37, 99, 235, 0.56)');
      lab.drawCord(p1Wx + 0.18, p1Wy, p1Wx + 0.18, p1Wy - hang1, PALETTE.red);
      lab.drawBlock(p1Wx + 0.18, p1Wy - hang1 - 0.13, 0.36, 0.26 + state.F1 * 0.018, { color: PALETTE.red });
      lab.drawCord(p2Wx, p2Wy - 0.18, p2Wx, p2Wy - hang2, PALETTE.blue);
      lab.drawBlock(p2Wx, p2Wy - hang2 - 0.13, 0.36, 0.26 + state.F2 * 0.018, { color: PALETTE.blue });
      lab.drawPulley(p1Wx, p1Wy, 0.34, 0.25 - cordShift1 * 2.2);
      lab.drawPulley(p2Wx, p2Wy, 0.34, rad - cordShift2 * 2.2);

      // Shaded parallelogram + crisp construction guides anchored at displaced ring
      const pRing = lab.toScreen(ringWx, ringWy);
      const pF1 = lab.toScreen(ringWx + f1x, ringWy + f1y);
      const pF2 = lab.toScreen(ringWx + f2x, ringWy + f2y);
      const pRes = lab.toScreen(ringWx + rx, ringWy + ry);
      ctx.save();
      ctx.fillStyle = PALETTE.emerald;
      ctx.globalAlpha = lab.isDark ? 0.15 : 0.11;
      ctx.beginPath();
      ctx.moveTo(pRing.x, pRing.y);
      ctx.lineTo(pF1.x, pF1.y);
      ctx.lineTo(pRes.x, pRes.y);
      ctx.lineTo(pF2.x, pF2.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawDashedLine(lab, ringWx + f1x, ringWy + f1y, ringWx + rx, ringWy + ry, PALETTE.blue, [5, 4], 1.5, 0.72);
      drawDashedLine(lab, ringWx + f2x, ringWy + f2y, ringWx + rx, ringWy + ry, PALETTE.red, [5, 4], 1.5, 0.72);

      if (state.theta > 4) {
        lab.drawAngleArc(ringWx, ringWy, 1.15, 0, rad, 'θ', PALETTE.amber);
      }

      lab.drawVector(ringWx, ringWy, f1x, f1y, { color: PALETTE.red, label: 'F₁', width: 3.1 });
      lab.drawVector(ringWx, ringWy, f2x, f2y, { color: PALETTE.blue, label: 'F₂', width: 3.1 });
      const rMagN = Math.hypot(state.F1 + state.F2 * Math.cos(rad), state.F2 * Math.sin(rad));
      const isBalanced = rMagN < 0.05;
      if (Math.hypot(rx, ry) > 0.08) {
        lab.drawVector(ringWx, ringWy, rx, ry, { color: PALETTE.emerald, label: 'R', width: 3.6 });
      }

      // Fixed center stop-pin at (fx, fy) + physically displaced hollow brass ring at (ringWx, ringWy)
      ctx.save();
      ctx.fillStyle = c.metalDark;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isBalanced ? PALETTE.emerald : '#f59e0b';
      ctx.lineWidth = 3.4;
      if (isBalanced) {
        ctx.shadowColor = 'rgba(16, 185, 129, 0.55)';
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.arc(pRing.x, pRing.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      lab.queueLabel(
        isBalanced ? 'DENGEDE (R = 0 N · Halka merkezde)' : `R = ${fmt(rMagN, 2)} N → Halka R yönüne çekiliyor`,
        fx,
        fy - tableR - 0.78,
        { color: isBalanced ? PALETTE.emerald : PALETTE.amber }
      );

      // Interactive handle on F2 tip to rotate angle theta (magnitude via F2 slider)
      lab.registerHandle('forceF2', ringWx + f2x, ringWy + f2y, (wx, wy) => {
        const dx = wx - fx;
        const dy = wy - fy;
        let deg = rad2deg(Math.atan2(dy, dx));
        if (deg < 0) deg = Math.abs(deg);
        state.theta = clamp(Math.round(deg / 5) * 5, 0, 180);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.blue, radius: 11, hint: 'Açı θ (Sürükle)' });
    },
    measure(state) {
      const mTot = state.m1 + state.m2;
      const fScalar = state.F1 + state.F2;
      const rMag = Math.sqrt(
        Math.max(0, state.F1 * state.F1 + state.F2 * state.F2 + 2 * state.F1 * state.F2 * Math.cos(deg2rad(state.theta)))
      );
      return {
        metrics: [
          { label: 'Toplam Kütle', value: fmt(mTot, 1), unit: 'kg' },
          { label: 'Vektörel Bileşke', value: fmt(rMag, 2), unit: 'N' },
          { label: 'Skaler Toplam', value: fmt(fScalar, 1), unit: 'N' },
          { label: 'Skaler – Bileşke', value: fmt(fScalar - rMag, 2), unit: 'N' }
        ],
        headers: ['m_top (kg)', 'F₁ (N)', 'F₂ (N)', 'θ (°)', 'R (N)', 'F₁+F₂ (N)'],
        row: [fmt(mTot, 1), fmt(state.F1, 1), fmt(state.F2, 1), fmt(state.theta, 0), fmt(rMag, 2), fmt(fScalar, 1)],
        plot: {
          title: 'Bileşke ve Skaler Toplam',
          xLabel: 'Açı (°)',
          yLabel: 'Kuvvet (N)',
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
      // Fit both pulleys, the ruler and the moving force tips throughout a run.
      lab.setView(0, 0.6, 22, 'm', 8.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const trackY = -1.6;
      const benchY = trackY - 0.72;
      lab.drawLabBench(benchY, -9.8, 9.8, { thickness: 0.44, ticks: true });

      // Metallic air-track rail support pedestals with soft contact shadows
      const pL = lab.toScreen(-8.8, trackY);
      const pR = lab.toScreen(8.8, trackY);
      const bY = lab.toScreen(0, benchY).y;
      ctx.save();
      [-7.2, 0, 7.2].forEach((lx) => {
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

      // Metric ruler ticks (1 m minor, 2 m major)
      ctx.fillStyle = c.textMuted;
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

      // End-mounted brass-hub lab pulleys with mounting brackets & taut force cords to cart hooks
      const pulR = 0.28;
      const pulY = trackY + 0.14;
      const cordY = pulY + pulR; // exact top tangent = trackY + 0.42 (aligned with cart body center)
      ctx.save();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 3.2;
      for (const side of [-1, 1]) {
        const brRail = lab.toScreen(side * 8.75, trackY - 0.02);
        const brHub = lab.toScreen(side * 9.0, pulY);
        ctx.beginPath();
        ctx.moveTo(brRail.x, brRail.y);
        ctx.lineTo(brHub.x, brHub.y);
        ctx.stroke();
      }
      ctx.restore();
      const cordColor = lab.isDark ? 'rgba(203, 213, 225, 0.72)' : 'rgba(51, 65, 85, 0.72)';
      const kf1 = state.k * state.F1;
      const R = kf1 + state.F2;
      // Horizontal cords from cart left/right hooks to pulley top tangents
      lab.drawCord(state.x - 0.92, cordY, -9.0, cordY, cordColor);
      lab.drawCord(state.x + 0.92, cordY, 9.0, cordY, cordColor);
      // Vertical hanging cord drops over outer pulley tangents with proportional brass loads
      const leftLoadH = clamp(0.28 + Math.abs(kf1) * 0.02, 0.28, 0.85);
      const rightLoadH = clamp(0.28 + Math.abs(state.F2) * 0.02, 0.28, 0.85);
      const leftDropY = clamp(-0.2 - Math.abs(kf1) * 0.04, benchY + 0.55, pulY - 0.7);
      const rightDropY = clamp(-0.2 - Math.abs(state.F2) * 0.04, benchY + 0.55, pulY - 0.7);
      lab.drawCord(-9.0 - pulR, pulY, -9.0 - pulR, leftDropY, cordColor);
      lab.drawCord(9.0 + pulR, pulY, 9.0 + pulR, rightDropY, cordColor);
      lab.drawBlock(-9.0 - pulR, leftDropY - leftLoadH * 0.5, 0.58, leftLoadH, { color: kf1 < 0 ? PALETTE.red : '#475569' });
      lab.drawBlock(9.0 + pulR, rightDropY - rightLoadH * 0.5, 0.58, rightLoadH, { color: state.F2 > 0 ? PALETTE.blue : '#475569' });
      lab.drawPulley(-9.0, pulY, pulR, state.x / pulR);
      lab.drawPulley(9.0, pulY, pulR, state.x / pulR);
      // Scale arrows proportionally so extreme forces (up to 45 N) never overflow the viewport
      const maxF = Math.max(15, Math.abs(state.F1), Math.abs(kf1), Math.abs(state.F2), Math.abs(R));
      const fScale = Math.min(0.22, 3.2 / maxF);

      // Reference F1 bar at top-left so students see scalar scaling clearly
      lab.queueLabel(`Referans: F₁ = +${fmt(state.F1, 1)} N`, -6.2, 3.8, { color: c.textMuted });
      lab.drawVector(-7.8, 3.1, state.F1 * fScale, 0, { color: PALETTE.slate, label: 'F₁', width: 2.4 });

      // Dynamics cart + motion wake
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
      const vecCarDrawn = drawSimSprite(ctx, 'sedan', pVecCar.x, pVecCar.y + 1, clamp(2.15 * lab.scale, 70, 140), {
        maxH: clamp(0.86 * lab.scale, 28, 56),
        anchorY: 'bottom',
        flipX: state.vx < -0.05,
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if (!vecCarDrawn) {
        lab.drawCart(state.x, cartY, 1.9, 0.72, {
          style: 'road',
          color: '#2563eb',
          label: `${fmt(state.mass, 1)} kg`,
          travel: state.x
        });
      } else {
        lab.queueLabel(`${fmt(state.mass, 1)} kg`, state.x, cartY - 0.34, { color: PALETTE.cyan, size: 10 });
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

      const vOriginY = cartY + 0.76;

      // Applied vectors offset vertically slightly for razor-sharp readability
      if (Math.abs(kf1) > 0.05) {
        lab.drawVector(state.x, vOriginY + 0.55, kf1 * fScale, 0, {
          color: PALETTE.red,
          label: 'F₁′',
          width: 3.1
        });
      }
      if (Math.abs(state.F2) > 0.05) {
        lab.drawVector(state.x, vOriginY, state.F2 * fScale, 0, {
          color: PALETTE.blue,
          label: 'F₂',
          width: 3.1
        });
      }
      if (Math.abs(R) > 0.05) {
        lab.drawVector(state.x, vOriginY + 1.35, R * fScale, 0, {
          color: PALETTE.emerald,
          label: 'R',
          width: 3.6
        });
      }
      if (state.equilibrant === 'on' && Math.abs(R) > 0.05) {
        lab.drawVector(state.x, vOriginY + 1.35, -R * fScale, 0, {
          color: PALETTE.violet,
          label: '-R',
          width: 3.6
        });
      }
      if (Math.abs(R) < 0.05 || state.equilibrant === 'on') {
        const eqText = Math.abs(state.vx) > 0.05 ? 'NET KUVVET = 0 (a = 0, Sabit Hız)' : 'DENGEDE (Net Kuvvet: 0 N)';
        lab.queueLabel(eqText, clamp(state.x, -5.5, 5.5), vOriginY + 2.35, { color: PALETTE.violet });
      }
      if (!lab._activeHandle) state._dragFScale = fScale;
      const dragFScale = state._dragFScale || fScale;

      lab.registerHandle(
        'kf1_handle',
        state.x + kf1 * fScale,
        vOriginY + 0.55,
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
        vOriginY,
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
      const topW = Math.max(38, road * 1.65);
      const topDrawn = drawSimSprite(ctx, 'car_topdown', sP2.x, sP2.y, topW, {
        maxH: Math.max(22, road * 0.95),
        angle: -phi - Math.PI / 2,
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 2
      });
      if (!topDrawn) {
        lab.drawCarPx(sP2.x, sP2.y, Math.max(30, road * 1.44), Math.max(16, road * .76), {
          view: 'top',
          color: '#ef4444',
          angleRad: -phi - Math.PI / 2,
          headlights: true,
          beamLen: 22
        });
      }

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
