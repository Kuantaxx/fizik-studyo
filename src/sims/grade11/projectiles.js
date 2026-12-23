/** TYMM 11. sınıf atış, serbest düşme ve limit hız deneyleri. */
import { CONST, PLANETS, clamp, deg2rad, rad2deg, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addContactAO, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSimSprite } from '../realistic_sprites.js';


function drawProtractorArc(lab, wx, wy, rWorld, startRad, endRad, label, color = PALETTE.amber) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const r = rWorld * lab.scale;
  const minA = Math.min(startRad, endRad);
  const maxA = Math.max(startRad, endRad);

  ctx.save();
  // Translucent brass/glass protractor quadrant backdrop (0° to 90°)
  ctx.fillStyle = lab.isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(217, 119, 6, 0.09)';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.arc(p.x, p.y, r, 0, -Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();

  // Outer brass protractor rim
  ctx.strokeStyle = lab.isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(180, 83, 9, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, -Math.PI * 0.5, true);
  ctx.stroke();

  // Graduated degree ticks every 5° (major every 15°)
  for (let d = 0; d <= 90; d += 5) {
    const a = deg2rad(d);
    const major = d % 15 === 0;
    const rIn = r - (major ? 8 : 4.5);
    ctx.strokeStyle = major
      ? (lab.isDark ? 'rgba(253, 224, 71, 0.55)' : 'rgba(146, 64, 14, 0.55)')
      : (lab.isDark ? 'rgba(253, 224, 71, 0.25)' : 'rgba(146, 64, 14, 0.28)');
    ctx.lineWidth = major ? 1.3 : 0.9;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * rIn, p.y - Math.sin(a) * rIn);
    ctx.lineTo(p.x + Math.cos(a) * r, p.y - Math.sin(a) * r);
    ctx.stroke();
  }

  // Highlighted angle wedge
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.20;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.arc(p.x, p.y, r, -minA, -maxA, true);
  ctx.closePath();
  ctx.fill();

  // Crisp active arc stroke
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -minA, -maxA, true);
  ctx.stroke();
  ctx.restore();

  if (label) {
    const mid = (startRad + endRad) * 0.5;
    const lr = rWorld + 0.38;
    lab.queueLabel(label, wx + Math.cos(mid) * lr, wy + Math.sin(mid) * lr, { color });
  }
}

function drawMachinedCannon(lab, wx, wy, angleRad, barrelLenPx, muzzleFlash = 0) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Heavy cast-iron carriage cheek plate resting on bench/pedestal
  const carriageGrad = ctx.createLinearGradient(0, -4, 0, 18);
  carriageGrad.addColorStop(0, '#475569');
  carriageGrad.addColorStop(0.5, '#1e293b');
  carriageGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = carriageGrad;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, 14);
  ctx.lineTo(-10, -4);
  ctx.lineTo(10, -4);
  ctx.lineTo(16, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bolted steel base flange
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-20, 12, 40, 5, 2);
  ctx.fill();

  // Rotating machined steel cannon barrel
  ctx.save();
  ctx.rotate(-angleRad);

  // Subtle muzzle flash puff on launch
  if (muzzleFlash > 0.02) {
    const fR = 16 * muzzleFlash + 6;
    const flash = ctx.createRadialGradient(barrelLenPx + 4, 0, 2, barrelLenPx + 8, 0, fR);
    flash.addColorStop(0, `rgba(254, 249, 195, ${0.9 * muzzleFlash})`);
    flash.addColorStop(0.5, `rgba(251, 146, 60, ${0.65 * muzzleFlash})`);
    flash.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(barrelLenPx + 6, 0, fR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tapered machined steel barrel body (3D cylindrical shading)
  const bGrad = ctx.createLinearGradient(0, -10, 0, 10);
  bGrad.addColorStop(0, '#cbd5e1');
  bGrad.addColorStop(0.22, '#94a3b8');
  bGrad.addColorStop(0.52, '#475569');
  bGrad.addColorStop(0.82, '#1e293b');
  bGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, -9.5);
  ctx.lineTo(barrelLenPx, -6.8);
  ctx.lineTo(barrelLenPx, 6.8);
  ctx.lineTo(-12, 9.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular top steel highlight strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.moveTo(-10, -7.2);
  ctx.lineTo(barrelLenPx - 2, -5.0);
  ctx.lineTo(barrelLenPx - 2, -2.5);
  ctx.lineTo(-10, -4.0);
  ctx.closePath();
  ctx.fill();

  // Reinforced brass breech & muzzle rings
  const ringGrad = ctx.createLinearGradient(0, -10, 0, 10);
  ringGrad.addColorStop(0, '#fef08a');
  ringGrad.addColorStop(0.45, '#d97706');
  ringGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = ringGrad;
  // Muzzle band
  ctx.beginPath();
  ctx.roundRect(barrelLenPx - 6, -8.2, 6.5, 16.4, 2);
  ctx.fill();
  // Breech band
  ctx.beginPath();
  ctx.roundRect(-13, -10.5, 5, 21, 2);
  ctx.fill();
  // Breech cascabel knob
  ctx.beginPath();
  ctx.arc(-16, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Spoked brass pivot elevation wheel
  const wheelR = 11.5;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.beginPath();
  ctx.arc(0, 2, wheelR, 0, Math.PI * 2);
  ctx.fill();

  // Brass spokes
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + angleRad * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(Math.cos(a) * (wheelR - 1), 2 + Math.sin(a) * (wheelR - 1));
    ctx.stroke();
  }

  // Outer brass rim
  const rimGrad = ctx.createLinearGradient(-wheelR, 2 - wheelR, wheelR, 2 + wheelR);
  rimGrad.addColorStop(0, '#fef08a');
  rimGrad.addColorStop(0.5, '#d97706');
  rimGrad.addColorStop(1, '#78350f');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 2, wheelR, 0, Math.PI * 2);
  ctx.stroke();

  // Steel axle nut
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawTargetBullseye(lab, wx, wy, hitPulse = 0) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Hit glow pulse when projectile lands
  if (hitPulse > 0.02) {
    const gR = 26 + hitPulse * 14;
    const g = ctx.createRadialGradient(0, -2, 2, 0, -2, gR);
    g.addColorStop(0, `rgba(16, 185, 129, ${0.55 * hitPulse})`);
    g.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -2, gR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Steel base plate flush on bench
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-18, -3, 36, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Concentric horizontal perspective bullseye pad
  const rings = [
    { rx: 16, ry: 5.5, color: '#ef4444' },
    { rx: 11.5, ry: 4.0, color: '#f8fafc' },
    { rx: 7.0, ry: 2.6, color: '#ef4444' },
    { rx: 3.0, ry: 1.2, color: '#facc15' }
  ];
  rings.forEach((rg) => {
    ctx.fillStyle = rg.color;
    ctx.beginPath();
    ctx.ellipse(0, -2.5, rg.rx, rg.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Small upright target flag pin at back edge
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(0, -18);
  ctx.stroke();

  ctx.fillStyle = PALETTE.emerald;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, -14);
  ctx.lineTo(0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const GRADE11_PROJECTILES = [
  /* =========================================================================
   * FİZ.11.1.2-dusey — Düşey Atış ve Serbest Düşme İvme Kulesi
   * ========================================================================= */
  {
    code: 'FİZ.11.1.2-dusey',
    outcomeCode: 'FİZ.11.1.2',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Düşey Doğrultuda Serbest Düşme ve İlk Hız',
    skill: 'FBAB8 • Kinematik Analiz · Tepe Noktası ve Simetri',
    outcome: 'Yalnızca yer çekimi etkisinde düşey doğrultuda hareket eden cisimlerin ilk hızlarına göre konum ve hız değişimlerini karşılaştırır.',
    context: 'Kulede ilk hızı yukarı yönlü, sıfır ve aşağı yönlü olan cisimlerin konum, hız ve ivmelerini gözlemleyin.',
    steps: [
      'Tahmin Et: Düşey yukarı fırlatılan bir cismin en üst (tepe) noktasında hızı ve ivmesi kaç olur?',
      'Gözle: İlk hız, kule yüksekliği ve yer çekimini değiştirip çıkış–iniş sürelerini, hız ve ivme vektörlerini tepe noktasında izle.',
      'Açıkla: Tepe noktasında anlık hız sıfır olmasına rağmen ivmenin neden sıfır olmadığını ve aynı seviyedeki hız simetrisini açıkla.'
    ],
    misconception: 'Yukarı atılan cismin tepe noktasında ivmesinin de sıfır olduğu sanılır. Oysa tepe noktasında yalnızca hız sıfırdır; yer çekimi ivmesi g her an aşağı yönde sabittir.',
    boundary: 'Hava direnci ihmal edilir; yer çekimi ivmesi kule yüksekliği boyunca sabit kabul edilir.',
    legend: [
      { color: PALETTE.emerald, label: 'Yukarı Hız' },
      { color: PALETTE.red, label: 'Aşağı Hız' },
      { color: PALETTE.orange, label: 'Yer çekimi İvmesi' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: -20, max: 30, step: 1, default: 20, unit: 'm/s' },
      { id: 'h0', label: 'Kule Yüksekliği', min: 0, max: 40, step: 1, default: 10, unit: 'm' },
      { id: 'g', label: 'Yer çekimi İvmesi', min: 1.6, max: 25, step: 0.01, default: 10.0, unit: 'm/s²' }
    ],
    presets: [
      { label: 'Yukarı Yönlü İlk Hız', values: { v0: 20, h0: 10, g: 10.0 } },
      { label: 'Serbest Düşme', values: { v0: 0, h0: 30, g: 10.0 } },
      { label: 'Aşağı Yönlü İlk Hız', values: { v0: -12, h0: 30, g: 10.0 } },
      { label: 'Ay Yüzeyi', values: { v0: 10, h0: 5, g: 1.6 } }
    ],
    probe: {
      question: 'Hava direncinin ihmal edildiği ortamda (g = 10 m/s²) yerden 20 m/s ilk hızla düşey yukarı atılan cisim tepe noktasına ulaştığında hızı ve ivmesi nedir?',
      options: [
        'Hızı 0 m/s, ivmesi 0 m/s²',
        'Hızı 0 m/s, ivmesi 10 m/s² (aşağı yönlü)',
        'Hızı 10 m/s, ivmesi 10 m/s² (yukarı yönlü)',
        'Hızı 20 m/s, ivmesi 10 m/s² (aşağı yönlü)'
      ],
      correct: 1,
      explanation: 'Tepe noktasında cismin anlık hızı sıfır olur; ancak Dünya\'nın çekim kuvveti kesilmediği için ivme her an aşağı yönlü ve sabit kalır.'
    },
    init(st) {
      st.tLocal = 0;
      st.finished = false;
    },
    onControlChange(st) {
      st.t = 0;
      st.tLocal = 0;
      st.finished = false;
    },
    update(st) {
      const g = Math.max(0.5, st.g);
      const disc = Math.max(0, st.v0 * st.v0 + 2 * g * st.h0);
      const tFlight = st.h0 <= 0 && st.v0 <= 0 ? 0 : (st.v0 + Math.sqrt(disc)) / g;
      st.tFlight = tFlight;
      if (st.t >= tFlight) {
        st.tLocal = tFlight;
        st.finished = true;
      } else {
        st.tLocal = st.t;
        st.finished = false;
      }
    },
    render2D(lab, st) {
      const g = Math.max(0.5, st.g);
      const hMax = st.v0 > 0 ? st.h0 + (st.v0 * st.v0) / (2 * g) : st.h0;
      const topH = Math.max(12, hMax * 1.18 + 3);
      const worldW = topH * 1.45;
      // Keep the same velocity scale throughout the fall, including just before impact.
      const impactSpeed = Math.sqrt(st.v0 ** 2 + 2 * g * st.h0);
      const vScale = topH / Math.max(95, 4 * impactSpeed);
      lab.setView(0, topH * .38, worldW, 'm', topH * 1.4);
      lab.drawStudioBay({ mode: 'mechanics' });

      const ctx = lab.ctx;
      const c = lab.colors;
      const t = st.tLocal || 0;
      const y = Math.max(0, st.h0 + st.v0 * t - 0.5 * g * t * t);
      const v = st.v0 - g * t;

      const isDark = lab.isDark;
      const traceEllipse = (cx, cy, rx, ry) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.01, rx), Math.max(0.01, ry));
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };

      // Subtle atmospheric studio radial wash behind vertical drop shaft
      ctx.save();
      const pShaftMid = lab.toScreen(0, topH * 0.48);
      const washR = Math.max(70, topH * 0.68 * lab.scale);
      const washG = ctx.createRadialGradient(pShaftMid.x, pShaftMid.y, washR * 0.06, pShaftMid.x, pShaftMid.y, washR);
      washG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(14, 165, 233, 0.08)');
      washG.addColorStop(0.6, isDark ? 'rgba(99, 102, 241, 0.05)' : 'rgba(59, 130, 246, 0.03)');
      washG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = washG;
      ctx.fillRect(0, 0, lab.width, lab.height);
      ctx.restore();

      // Photorealistic laboratory floor bench with shock-absorbing hazard-striped impact pad
      lab.drawLabBench(0, -worldW * 0.55, worldW * 0.55, { thickness: topH * 0.032, ticks: false });
      const pPad = lab.toScreen(0, 0);
      const padW = lab.width < 480 ? 44 : 62;
      ctx.save();
      const padAO = ctx.createRadialGradient(pPad.x, pPad.y + 2, 4, pPad.x, pPad.y + 2, padW * 0.68);
      padAO.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.28)');
      padAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = padAO;
      traceEllipse(pPad.x, pPad.y + 2, padW * 0.68, 5);
      ctx.fill();

      const padG = ctx.createLinearGradient(0, pPad.y - 7, 0, pPad.y + 2);
      padG.addColorStop(0, '#475569');
      padG.addColorStop(0.5, '#1e293b');
      padG.addColorStop(1, '#0f172a');
      ctx.fillStyle = padG;
      ctx.beginPath();
      ctx.roundRect(pPad.x - padW * 0.5, pPad.y - 7, padW, 8, 3);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pPad.x - padW * 0.5, pPad.y - 7, padW, 8, 3);
      ctx.clip();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
      ctx.lineWidth = 2.6;
      for (let hx = pPad.x - padW * 0.6; hx < pPad.x + padW * 0.6; hx += 11) {
        ctx.beginPath();
        ctx.moveTo(hx, pPad.y + 2);
        ctx.lineTo(hx + 6, pPad.y - 7);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(pPad.x - padW * 0.44, pPad.y - 6.5, padW * 0.88, 1.8);
      ctx.restore();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pPad.x - padW * 0.5, pPad.y - 7, padW, 8, 3);
      ctx.stroke();
      ctx.restore();

      // Right-side anodized vertical altimeter ruler rail with live altitude indicator needle
      const rulX = topH * 0.21;
      const pRulBot = lab.toScreen(rulX, 0);
      const pRulTop = lab.toScreen(rulX, topH * 0.94);
      const rulH = Math.max(10, pRulBot.y - pRulTop.y);
      ctx.save();
      const rulG = ctx.createLinearGradient(pRulBot.x - 4, 0, pRulBot.x + 4, 0);
      rulG.addColorStop(0, isDark ? '#1e293b' : '#cbd5e1');
      rulG.addColorStop(0.5, isDark ? '#475569' : '#f1f5f9');
      rulG.addColorStop(1, isDark ? '#0f172a' : '#94a3b8');
      ctx.fillStyle = rulG;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pRulBot.x - 3.5, pRulTop.y, 7, rulH, 3);
      ctx.fill();
      ctx.stroke();

      const rawStep = topH / 6;
      const step = rawStep <= 2 ? 2 : rawStep <= 5 ? 5 : rawStep <= 10 ? 10 : rawStep <= 20 ? 20 : 25;
      ctx.font = '600 8.8px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let hv = 0; hv <= topH * 0.93; hv += step * 0.5) {
        const py = lab.toScreen(rulX, hv).y;
        const maj = Math.abs((hv / step) - Math.round(hv / step)) < 0.01;
        ctx.strokeStyle = maj
          ? (isDark ? 'rgba(226, 232, 240, 0.68)' : 'rgba(30, 41, 59, 0.62)')
          : (isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(100, 116, 139, 0.28)');
        ctx.lineWidth = maj ? 1.3 : 0.85;
        ctx.beginPath();
        ctx.moveTo(pRulBot.x - 3.5, py);
        ctx.lineTo(pRulBot.x - (maj ? 10 : 6.5), py);
        ctx.stroke();
        if (maj && Math.abs(hv - hMax) > step * 0.28) {
          ctx.fillStyle = isDark ? 'rgba(203, 213, 225, 0.72)' : 'rgba(51, 65, 85, 0.74)';
          ctx.fillText(`${hv.toFixed(0)}m`, pRulBot.x + 6, py);
        }
      }
      // Sliding elevation pointer caret synced to live height y
      const pCurY = lab.toScreen(rulX, y).y;
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.moveTo(pRulBot.x - 12, pCurY);
      ctx.lineTo(pRulBot.x - 4, pCurY - 4);
      ctx.lineTo(pRulBot.x - 4, pCurY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Cantilever launcher on a lead-screw elevation stand.
      const towerX = -topH * 0.22;
      const towerW = Math.max(1.2, topH * 0.085);
      if (st.h0 > 0.2) {
        const pTop = lab.toScreen(towerX, st.h0);
        const pBot = lab.toScreen(towerX, 0);
        const pw = Math.max(10, towerW * lab.scale);
        const ph = Math.max(4, pBot.y - pTop.y);
        ctx.save();
        const left = pTop.x - pw * 0.5;
        const post = ctx.createLinearGradient(left, 0, left + pw, 0);
        post.addColorStop(0, '#29444d');
        post.addColorStop(0.26, '#97aab2');
        post.addColorStop(0.68, '#425c67');
        post.addColorStop(1, '#16282f');
        ctx.fillStyle = post;
        ctx.fillRect(left, pTop.y, pw, ph);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, pTop.y, pw, ph);
        ctx.clip();
        ctx.fillStyle = '#101c22';
        ctx.fillRect(left + pw * 0.34, pTop.y, pw * 0.32, ph);
        ctx.strokeStyle = '#c6a476';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let yy = pTop.y + 3; yy < pBot.y; yy += 5) {
          ctx.moveTo(left + pw * 0.37, yy);
          ctx.lineTo(left + pw * 0.64, yy + 2);
        }
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.58)' : '#475569';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pTop.x - pw * 0.5, pTop.y, pw, ph);

        // Bolted steel anchor base flange
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(pBot.x - pw * 0.68, pBot.y - 6, pw * 1.36, 6, 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(pBot.x - pw * 0.58, pBot.y - 8, 3, 2.2);
        ctx.fillRect(pBot.x + pw * 0.58 - 3, pBot.y - 8, 3, 2.2);

        // Diagonal knee-brace strut supporting cantilever launch deck
        const pPlat = lab.toScreen(0, st.h0);
        const strutDrop = Math.min(ph * 0.55, 28);
        if (strutDrop > 6) {
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(pTop.x + pw * 0.48, pTop.y + strutDrop);
          ctx.lineTo(pPlat.x - 10, pTop.y + 3);
          ctx.stroke();
        }

        // Cantilever launch platform deck & glowing brass solenoid pin
        const deckX = pTop.x - pw * 0.58;
        const deckW = Math.max(16, (pPlat.x - deckX) + 14);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 2;
        const deckGrad = ctx.createLinearGradient(0, pTop.y - 4, 0, pTop.y + 5);
        deckGrad.addColorStop(0, '#e2e8f0');
        deckGrad.addColorStop(0.5, '#64748b');
        deckGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = deckGrad;
        ctx.beginPath();
        ctx.roundRect(deckX, pTop.y - 4, deckW, 8.5, 3);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
        ctx.fillRect(deckX + 3, pTop.y - 3.2, deckW - 6, 1.5);

        const pinX = pTop.x + pw * 0.25;
        const pinY = pTop.y + 0.2;
        const pinG = ctx.createRadialGradient(pinX - 1, pinY - 1, 0.5, pinX, pinY, 5);
        pinG.addColorStop(0, '#fef3c7');
        pinG.addColorStop(0.5, '#f59e0b');
        pinG.addColorStop(1, '#92400e');
        ctx.fillStyle = pinG;
        ctx.beginPath();
        ctx.arc(pinX, pinY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Luminous vertical elevation guide track & h_max dashed laser marker
      const pTrackBot = lab.toScreen(0, 0);
      const pTrackTop = lab.toScreen(0, hMax);
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.16)' : 'rgba(2, 132, 199, 0.12)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(pTrackBot.x, pTrackBot.y);
      ctx.lineTo(pTrackTop.x, pTrackTop.y);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pTrackBot.x, pTrackBot.y);
      ctx.lineTo(pTrackTop.x, pTrackTop.y);
      ctx.stroke();

      if (hMax > 0.5) {
        const pL = lab.toScreen(-topH * 0.14, hMax);
        const pR = lab.toScreen(topH * 0.22, hMax);
        ctx.setLineDash([]);
        ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.22)' : 'rgba(217, 119, 6, 0.16)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Diamond apex marker centered on h_max
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(pTrackTop.x, pTrackTop.y - 4.5);
        ctx.lineTo(pTrackTop.x + 4.5, pTrackTop.y);
        ctx.lineTo(pTrackTop.x, pTrackTop.y + 4.5);
        ctx.lineTo(pTrackTop.x - 4.5, pTrackTop.y);
        ctx.closePath();
        ctx.fill();
        lab.queueLabel('h_max', topH * 0.24, hMax, { color: PALETTE.amber });
      }
      ctx.restore();

      const ballR = Math.max(0.35, topH * 0.028);
      const ballRPx = Math.max(7, ballR * lab.scale);

      // Stroboscopic equal-time ghost echo markers tracing recent vertical motion
      ctx.save();
      if (t > 0.06 && y > 0.001) {
        const echoDt = 0.20;
        for (let k = 1; k <= 6; k++) {
          const tk = t - k * echoDt;
          if (tk < 0) break;
          const yk = st.h0 + st.v0 * tk - 0.5 * g * tk * tk;
          if (yk < 0) continue;
          const pk = lab.toScreen(0, yk + ballR);
          const alpha = (1 - k / 7) * 0.34;
          ctx.fillStyle = isDark ? `rgba(96, 165, 250, ${alpha.toFixed(2)})` : `rgba(37, 99, 235, ${alpha.toFixed(2)})`;
          ctx.strokeStyle = isDark ? `rgba(191, 219, 254, ${(alpha * 1.1).toFixed(2)})` : `rgba(30, 64, 175, ${(alpha * 0.9).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(pk.x, pk.y, Math.max(2.5, ballRPx * (0.78 - k * 0.08)), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Altitude-responsive drop shadow on impact pad
      const hRatio = clamp(y / Math.max(1, hMax), 0, 1);
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.44 - hRatio * 0.28).toFixed(2)})`;
      traceEllipse(pPad.x, pPad.y - 5.5, ballRPx * (1.05 - hRatio * 0.45), Math.max(1.8, 3.2 - hRatio * 1.4));
      ctx.fill();

      // Subtle glowing halo centered on the projectile sphere
      const pBall = lab.toScreen(0, y + ballR);
      const haloG = ctx.createRadialGradient(pBall.x, pBall.y, ballRPx * 0.3, pBall.x, pBall.y, ballRPx * 2.3);
      haloG.addColorStop(0, isDark ? 'rgba(96, 165, 250, 0.48)' : 'rgba(59, 130, 246, 0.30)');
      haloG.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = haloG;
      ctx.beginPath();
      ctx.arc(pBall.x, pBall.y, ballRPx * 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawMechanicsBody(0, y + ballR, ballR, { color: PALETTE.blue });

      // Velocity vector
      if (Math.abs(v) > 0.35) {
        lab.drawVector(0, y + ballR, 0, v * vScale, {
          color: v >= 0 ? PALETTE.emerald : PALETTE.red,
          label: 'v'
        });
      } else {
        lab.queueLabel('Tepe Noktası', topH * 0.14, y + ballR, { color: PALETTE.emerald });
      }

      // Constant gravity acceleration vector g (always downward, offset right for clarity)
      const gLen = clamp(g * (topH / 55), topH * 0.08, topH * 0.22);
      lab.drawVector(topH * 0.11, y + ballR, 0, -gLen, {
        color: PALETTE.orange,
        label: 'g'
      });

      // Live bipolar speedometer dial on the right side
      const vGaugeMax = Math.max(40, Math.ceil(Math.sqrt(st.v0 * st.v0 + 2 * g * st.h0) / 5) * 5);
      lab.drawAnalogGauge(topH * 0.42, topH * 0.65, topH * 0.085, v, vGaugeMax, 'Hız (v)', 'm/s', v >= 0 ? PALETTE.emerald : PALETTE.red, true);

      // Direct drag handle on tower platform to adjust launch height h0
      lab.registerHandle('tower_h0', towerX, st.h0, (wx, wy) => {
        st.h0 = Math.round(clamp(wy, 0, 40));
        st.t = 0;
        st.tLocal = 0;
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Yükseklik (h₀)' });
    },
    measure(st) {
      const g = Math.max(0.5, st.g);
      const t = st.tLocal || 0;
      const y = Math.max(0, st.h0 + st.v0 * t - 0.5 * g * t * t);
      const v = st.v0 - g * t;
      const hMax = st.v0 > 0 ? st.h0 + (st.v0 * st.v0) / (2 * g) : st.h0;
      const disc = Math.max(0, st.v0 * st.v0 + 2 * g * st.h0);
      const tFlight = st.h0 <= 0 && st.v0 <= 0 ? 0 : (st.v0 + Math.sqrt(disc)) / g;
      const vMaxPlot = Math.max(25, Math.abs(st.v0) + g * tFlight);
      return {
        metrics: [
          { label: 'Anlık Yükseklik', value: fmt(y, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'En Yüksek Nokta', value: fmt(hMax, 2), unit: 'm' },
          { label: 'Toplam Uçuş Süresi', value: fmt(tFlight, 2), unit: 's' }
        ],
        headers: ['v₀ (m/s)', 'h₀ (m)', 'g (m/s²)', 'h_en (m)', 't_uçuş (s)'],
        row: [fmt(st.v0, 1), fmt(st.h0, 1), fmt(g, 2), fmt(hMax, 2), fmt(tFlight, 2)],
        plot: {
          title: 'Hız – Zaman',
          xLabel: 't (s)',
          yLabel: 'Hız (m/s)',
          xMin: 0,
          xMax: Math.max(1, tFlight),
          yMin: -vMaxPlot,
          yMax: vMaxPlot,
          color: PALETTE.emerald,
          curveFn: (ti) => st.v0 - g * ti,
          point: { x: t, y: v }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.1-vakum — Gezegensel Vakum Tüpü ve Fotokapı Deneyi
   * ========================================================================= */
  {
    code: 'FİZ.11.1.1-vakum',
    outcomeCode: 'FİZ.11.1.1',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Vakum Tüpünde Tüy ve Bilye Deneyi',
    skill: 'FBAB7 • Kontrollü Deney · Hava Direnci ve Gezegenler',
    outcome: 'Farklı kütlelerdeki cisimlerin düşüş sürelerini hava ve vakum ortamlarında karşılaştırır.',
    context: 'Vakumlanmış cam tüpte tüy ile demir bilyenin serbest düşme karşılaştırması ve fotokapı zaman ölçümü.',
    steps: [
      'Tahmin Et: Havasız bir cam tüpte aynı anda bırakılan ağır bilye ile tüy yere nasıl ulaşır? Gezegen değişirse süre farkı oluşur mu?',
      'Gözle: Tüp ortamını hava ve vakum arasında değiştir; farklı gezegen ve yüksekliklerde iki cismin düşüş sürelerini karşılaştır.',
      'Açıkla: Ortam değiştiğinde iki cismin düşüş süreleri için hangi sonuçlara ulaştın? İki ölçümle gerekçelendir.'
    ],
    misconception: 'Kütlenin etkisini araştırırken ortamı da değiştirirsen sonuçları nasıl yorumlarsın?',
    boundary: 'Vakumda basınç 0 Pa kabul edilir. Hava doluyken tüye karesel hava direnci uygulanır. Seçilen boyut ve hız aralığında bilyeye etki eden hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.slate, label: 'Demir Bilye' },
      { color: PALETTE.amber, label: 'Kuş Tüyü' },
      { color: PALETTE.red, label: 'Fotokapı Lazeri' }
    ],
    controls: [
      {
        id: 'planet',
        type: 'select',
        label: 'Gezegen',
        default: 'earth',
        options: ['earth', 'moon', 'mars', 'jupiter'].map(value => ({
          value, label: `${PLANETS[value].name} (${String(PLANETS[value].g).replace('.', ',')} m/s²)`
        }))
      },
      {
        id: 'vacuum',
        type: 'select',
        label: 'Tüp Ortamı',
        default: 1,
        options: [
          { value: 1, label: 'Vakum' },
          { value: 0, label: 'Hava Dolu' }
        ]
      },
      { id: 'H', label: 'Düşme Yüksekliği', min: 2, max: 10, step: 0.5, default: 6, unit: 'm' }
    ],
    presets: [
      { label: 'Dünya – Vakum', values: { planet: 'earth', vacuum: 1, H: 6 } },
      { label: 'Dünya – Hava', values: { planet: 'earth', vacuum: 0, H: 6 } },
      { label: 'Ay – Vakum', values: { planet: 'moon', vacuum: 1, H: 6 } },
      { label: 'Jüpiter – Vakum', values: { planet: 'jupiter', vacuum: 1, H: 6 } }
    ],
    probe: {
      question: 'Havası tamamen boşaltılmış bir cam tüpün tepesinden aynı anda serbest bırakılan 1 kg demir bilye ile 1 g kuş tüyü için hangisi doğrudur?',
      options: [
        'Demir bilye daha büyük ivmeyle düşer ve önce yere ulaşır.',
        'Her ikisi de aynı yer çekimi ivmesiyle düşer ve tabana aynı anda ulaşır.',
        'Tüy havasız ortamda süzülür ve aşağı inmez.',
        'İkisinin de yere çarpma momentumu eşittir.'
      ],
      correct: 1,
      explanation: 'Aynı yükseklik ve gezegende önce hava, sonra vakum için iki cismin varış sürelerini karşılaştır.'
    },
    init(st) {
      st.tLocal = 0;
      st.finished = false;
    },
    onControlChange(st) {
      st.t = 0;
      st.tLocal = 0;
      st.finished = false;
    },
    update(st) {
      const pInfo = PLANETS[st.planet] || PLANETS.earth;
      const g = pInfo.g;
      const isVac = Number(st.vacuum) === 1;
      const tBall = Math.sqrt((2 * st.H) / g);
      const vLimF = Math.sqrt(g / 2.2); // feather terminal velocity in air
      const tFeather = isVac ? tBall : (vLimF / g) * Math.acosh(Math.exp((g * st.H) / (vLimF * vLimF)));
      const tMax = Math.max(tBall, tFeather);
      if (st.t >= tMax) {
        st.tLocal = tMax;
        st.finished = true;
      } else {
        st.tLocal = st.t;
        st.finished = false;
      }
    },
    render2D(lab, st) {
      const pInfo = PLANETS[st.planet] || PLANETS.earth;
      const g = pInfo.g;
      const isVac = Number(st.vacuum) === 1;
      const H = st.H;
      const t = st.tLocal || 0;

      lab.setView(0, H * 0.5, Math.max(10, H * 1.30), 'm', H * 1.22 + 1.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      lab.drawLabBench(0, -8, 8, { thickness: H * 0.055, ticks: false });

      // Cylindrical Borosilicate Glass Vacuum Chamber with Anodized End Flanges
      const tubeHalfW = Math.max(1.55, H * 0.23);
      const pTL = lab.toScreen(-tubeHalfW, H + 0.55);
      const pBR = lab.toScreen(tubeHalfW, 0);
      const tw = pBR.x - pTL.x;
      const th = pBR.y - pTL.y;

      ctx.save();
      // Cylindrical glass reflection gradient
      const glassGrad = ctx.createLinearGradient(pTL.x, 0, pBR.x, 0);
      if (isVac) {
        glassGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
        glassGrad.addColorStop(0.18, 'rgba(224, 242, 254, 0.14)');
        glassGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.04)');
        glassGrad.addColorStop(0.85, 'rgba(14, 165, 233, 0.12)');
        glassGrad.addColorStop(1, 'rgba(56, 189, 248, 0.26)');
      } else {
        glassGrad.addColorStop(0, 'rgba(148, 163, 184, 0.30)');
        glassGrad.addColorStop(0.2, 'rgba(226, 232, 240, 0.22)');
        glassGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.12)');
        glassGrad.addColorStop(1, 'rgba(100, 116, 139, 0.28)');
      }
      ctx.fillStyle = glassGrad;
      ctx.fillRect(pTL.x, pTL.y, tw, th);

      // Subtle suspended air-molecule motes inside glass chamber ONLY in Air mode (crystal-clear in Vacuum!)
      if (!isVac) {
        ctx.fillStyle = lab.isDark ? 'rgba(203, 213, 225, 0.30)' : 'rgba(71, 85, 105, 0.22)';
        for (let m = 0; m < 26; m++) {
          const mx = pTL.x + 12 + ((m * 47 + Math.sin(t * 2 + m) * 6) % Math.max(12, tw - 24));
          const my = pTL.y + 14 + ((m * 39 + Math.cos(t * 1.6 + m) * 5) % Math.max(12, th - 28));
          ctx.beginPath();
          ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Vertical glass glare highlight strip
      const glareGrad = ctx.createLinearGradient(pTL.x + 10, 0, pTL.x + 26, 0);
      glareGrad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      glareGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glareGrad;
      ctx.fillRect(pTL.x + 10, pTL.y + 10, 16, Math.max(0, th - 20));

      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(pTL.x, pTL.y, tw, th);

      // A divided optical sight protects the glass without implying a partition in the chamber.
      for (const x of [pTL.x - 5, pBR.x + 5]) {
        const rail = ctx.createLinearGradient(x - 2, 0, x + 3, 0);
        rail.addColorStop(0, '#355661');
        rail.addColorStop(0.5, '#a7d1d7');
        rail.addColorStop(1, '#2a4d57');
        ctx.fillStyle = rail;
        ctx.fillRect(x - 2, pTL.y + 7, 5, Math.max(1, th - 14));
      }
      const sight = ctx.createLinearGradient(pTL.x, 0, pBR.x, 0);
      sight.addColorStop(0, 'transparent');
      sight.addColorStop(0.5, isVac ? 'rgba(119,223,219,.50)' : 'rgba(155,181,191,.60)');
      sight.addColorStop(1, 'transparent');
      ctx.fillStyle = sight;
      ctx.fillRect(pTL.x, pBR.y - 5, tw, 2);

      // Top & Bottom Anodized Steel Sealing Flanges with Brass Bolts & Electromagnetic Release Coils
      const flangeH = 12;
      const flGrad = ctx.createLinearGradient(pTL.x - 10, 0, pBR.x + 10, 0);
      flGrad.addColorStop(0, '#1e293b');
      flGrad.addColorStop(0.3, '#64748b');
      flGrad.addColorStop(0.7, '#475569');
      flGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = flGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pTL.x - 10, pTL.y - flangeH * 0.6, tw + 20, flangeH, 4);
      ctx.roundRect(pTL.x - 12, pBR.y - flangeH * 0.7, tw + 24, flangeH, 4);
      ctx.fill();
      ctx.stroke();

      // Compressed dark-rubber O-ring vacuum sealing gasket lips flush against glass cylinder ends
      ctx.fillStyle = '#090d16';
      ctx.fillRect(pTL.x - 2, pTL.y + flangeH * 0.36, tw + 4, 3.2);
      ctx.fillRect(pTL.x - 2, pBR.y - flangeH * 0.7 - 3, tw + 4, 3.2);

      // Machined hex flange bolt stud rows across top & bottom sealing caps
      for (let bi = 0; bi < 7; bi++) {
        const bx = (pTL.x - 4) + ((pBR.x + 4) - (pTL.x - 4)) * (bi / 6);
        for (const by of [pTL.y, pBR.y - 2.4]) {
          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#422006';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Secondary narrow right-side borosilicate cylindrical specular highlight & metric altitude hatch ticks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(pBR.x - 11, pTL.y + 10, 4.5, Math.max(0, th - 20));
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.28)' : 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 0.9;
      for (let ti = 1; ti < 10; ti++) {
        const ty = (pBR.y - 10) + ((pTL.y + 10) - (pBR.y - 10)) * (ti / 10);
        const maj = ti % 5 === 0;
        ctx.beginPath();
        ctx.moveTo(pBR.x - 1, ty);
        ctx.lineTo(pBR.x - (maj ? 11 : 6), ty);
        ctx.stroke();
      }

      // Dual upper electromagnetic drop-release solenoid coils with copper wire windings
      for (const sgn of [-1, 1]) {
        const sxC = (pTL.x + pBR.x) * 0.5 + sgn * Math.min(tw * 0.25, 42);
        const syC = pTL.y + flangeH * 0.4 + 2;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(sxC - 11, syC, 22, 11, 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.2;
        for (let wy = 3; wy <= 8.5; wy += 2.6) {
          ctx.beginPath(); ctx.moveTo(sxC - 8.5, syC + wy); ctx.lineTo(sxC + 8.5, syC + wy); ctx.stroke();
        }
        ctx.fillStyle = t > 0.01 ? '#22c55e' : '#ef4444';
        ctx.beginPath(); ctx.arc(sxC + 7.5, syC - 4, 1.8, 0, Math.PI * 2); ctx.fill();
      }

      // Brass vacuum evacuation manifold valve & T-handle on lower left of chamber
      ctx.fillStyle = '#d97706';
      ctx.fillRect(pTL.x - 24, pBR.y - 34, 14, 7);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pTL.x - 17, pBR.y - 34);
      ctx.lineTo(pTL.x - 17, pBR.y - 43);
      ctx.moveTo(pTL.x - 23, pBR.y - 43);
      ctx.lineTo(pTL.x - 11, pBR.y - 43);
      ctx.stroke();

      // Flexible braided evacuation hose looping into compact benchtop rotary-vane vacuum pump
      const pumpW = 58;
      const pumpH = 34;
      const pumpX = pTL.x - 94;
      const pumpY = pBR.y - pumpH - 2;
      ctx.strokeStyle = lab.isDark ? '#334155' : '#475569';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pTL.x - 24, pBR.y - 30.5);
      ctx.bezierCurveTo(pTL.x - 42, pBR.y - 30, pTL.x - 40, pumpY - 12, pumpX + pumpW - 14, pumpY - 2);
      ctx.stroke();
      ctx.strokeStyle = isVac ? 'rgba(56, 189, 248, 0.52)' : 'rgba(148, 163, 184, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Rubber isolation feet
      ctx.fillStyle = '#090d16';
      ctx.fillRect(pumpX + 6, pBR.y - 3.5, 11, 3.8);
      ctx.fillRect(pumpX + pumpW - 17, pBR.y - 3.5, 11, 3.8);
      // Chrome carry handle atop pump motor
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pumpX + 11, pumpY);
      ctx.lineTo(pumpX + 14, pumpY - 8);
      ctx.lineTo(pumpX + 34, pumpY - 8);
      ctx.lineTo(pumpX + 37, pumpY);
      ctx.stroke();
      // Cast-metal rotary pump chassis
      const pmGrad = ctx.createLinearGradient(pumpX, pumpY, pumpX, pumpY + pumpH);
      pmGrad.addColorStop(0, lab.isDark ? '#475569' : '#94a3b8');
      pmGrad.addColorStop(0.55, lab.isDark ? '#1e293b' : '#475569');
      pmGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = pmGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pumpX, pumpY, pumpW, pumpH, 4);
      ctx.fill();
      ctx.stroke();
      // Cooling radiator ribs on left half
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 1.4;
      for (let fy = pumpY + 7; fy <= pumpY + pumpH - 7; fy += 4.5) {
        ctx.beginPath(); ctx.moveTo(pumpX + 5, fy); ctx.lineTo(pumpX + 27, fy); ctx.stroke();
      }
      // Miniature circular analog vacuum Bourdon dial gauge (low vacuum left when isVac, atm right otherwise)
      const gX = pumpX + pumpW - 15;
      const gY = pumpY + 15;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(gX, gY, 8.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const needleA = isVac ? Math.PI * 1.18 : -Math.PI * 0.18;
      ctx.strokeStyle = isVac ? '#0284c7' : '#dc2626';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gX, gY);
      ctx.lineTo(gX + Math.cos(needleA) * 6.2, gY + Math.sin(needleA) * 6.2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(gX, gY, 1.5, 0, Math.PI * 2); ctx.fill();
      // Pump active status pilot LED
      ctx.fillStyle = isVac ? '#22d3ee' : '#64748b';
      ctx.beginPath(); ctx.arc(pumpX + pumpW - 15, pumpY + pumpH - 5.5, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Photogate laser sensor modules at y = 0.4 m
      const gateY = 0.4;
      const pGL = lab.toScreen(-tubeHalfW, gateY);
      const pGR = lab.toScreen(tubeHalfW, gateY);
      ctx.save();
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pGL.x - 12, pGL.y - 7, 12, 14, 2);
      ctx.roundRect(pGR.x, pGR.y - 7, 12, 14, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      lab.drawLightRay(-tubeHalfW, gateY, tubeHalfW, gateY, { color: PALETTE.red, dashed: true, chevron: false });
      lab.queueLabel('Fotokapı Sensörü', tubeHalfW + 1.25, gateY, { color: PALETTE.red });

      // Analog vacuum manometer gauge on the left
      lab.drawAnalogGauge(-tubeHalfW - 1.55, H * 0.65, H * 0.13, isVac ? 0 : 101.3, 120, 'Basınç', 'kPa', isVac ? PALETTE.cyan : PALETTE.amber, false);
      lab.queueLabel(`${pInfo.name} (${fmt(g, 2)} m/s²)`, 0, H + 1.05, { color: pInfo.accent });

      // Compute exact positions
      const dBall = Math.min(H, 0.5 * g * t * t);
      const yBall = Math.max(0.25, H - dBall);
      const vLimF = Math.sqrt(g / 2.2);
      const dFeather = isVac
        ? dBall
        : Math.min(H, ((vLimF * vLimF) / g) * Math.log(Math.cosh((g * t) / vLimF)));
      const yFeather = Math.max(0.25, H - dFeather);

      const xBall = -tubeHalfW * 0.42;
      lab.drawMechanicsBody(xBall, yBall, 0, { color: '#7b8fa5', minPx: 11 });
      lab.queueLabel('Bilye', xBall - 0.55, yBall + 0.35, { color: c.textMuted });

      // Draw Detailed Barbed Feather (right) with aerodynamic leaf-flutter sway & slipstream curls in Air mode
      const flutter = (!isVac && yFeather > 0.30) ? Math.sin(t * 3.6) * Math.min(0.32, tubeHalfW * 0.22) : 0;
      const xF = tubeHalfW * 0.42 + flutter;
      const pF = lab.toScreen(xF, yFeather);
      if (!isVac && yFeather > 0.35 && t > 0.05) {
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.34)';
        ctx.lineWidth = 1.4;
        for (const ox of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(pF.x + ox, pF.y + 10);
          ctx.quadraticCurveTo(pF.x + ox + Math.sin(t * 7 + ox) * 4, pF.y + 20, pF.x + ox * 1.2, pF.y + 28);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(pF.x, pF.y);
      ctx.rotate(isVac ? -0.35 : -0.35 + Math.cos(t * 3.6) * 0.34);
      const featherDrawn = drawSimSprite(ctx, 'bird_feather', 0, 0, {
        targetW: 52,
        maxH: 20,
      });
      if (!featherDrawn) {
        const fGrad = ctx.createLinearGradient(-18, -6, 18, 6);
        fGrad.addColorStop(0, '#fef08a');
        fGrad.addColorStop(0.5, '#f59e0b');
        fGrad.addColorStop(1, '#b45309');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.quadraticCurveTo(-2, -9, 19, 0);
        ctx.quadraticCurveTo(-2, 9, -18, 0);
        ctx.fill();
        // Feather vane barb ridges
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 0.9;
        for (let bx = -12; bx <= 14; bx += 4) {
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 3, -5);
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 3, 5);
          ctx.stroke();
        }
        // Central quill shaft (rachis)
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(19, 0);
        ctx.stroke();
      }
      ctx.restore();
      lab.queueLabel('Tüy', xF + 0.55, yFeather + 0.35, { color: PALETTE.amber });

      // Acceleration / gravity vectors
      const vLen = clamp(g * 0.08, 0.45, 1.5);
      if (yBall > 0.3) lab.drawVector(xBall, yBall, 0, -vLen, { color: PALETTE.orange, label: 'g' });
      if (yFeather > 0.3) {
        const aF = isVac ? g : g / Math.pow(Math.cosh((g * t) / vLimF), 2);
        const aLen = Math.min(aF * 0.08, 1.5);
        if (aLen * lab.scale >= 6) {
          lab.drawVector(xF, yFeather, 0, -aLen, { color: PALETTE.emerald, label: isVac ? 'g' : 'a_tüy' });
        }
      }
      const vacNow = Number(st.vacuum) === 1 ? 1 : 0;
      lab.registerHandle(
        'vac_height',
        0,
        H,
        (_wx, wy) => {
          st.H = clamp(Math.round(wy * 2) / 2, 2, 10);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 18, color: PALETTE.cyan, hint: 'Yükseklik H (m)' }
      );
      lab.registerScrubHandle(
        'vac_toggle',
        0,
        H * 0.18,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : vacNow;
          st.vacuum = clamp(Math.round(base + dxPx / 48), 0, 1);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: vacNow ? PALETTE.emerald : PALETTE.amber, axis: 'x', hint: '⇄ Hava / Vakum', getValue: () => vacNow }
      );
    },
    measure(st) {
      const pInfo = PLANETS[st.planet] || PLANETS.earth;
      const g = pInfo.g;
      const isVac = Number(st.vacuum) === 1;
      const tBall = Math.sqrt((2 * st.H) / g);
      const tFeatherAt = (gx) => {
        const gg = Math.max(0.5, gx);
        const vLim = Math.sqrt(gg / 2.2);
        return (vLim / gg) * Math.acosh(Math.exp((gg * st.H) / (vLim * vLim)));
      };
      const tFeather = isVac ? tBall : tFeatherAt(g);
      const vImpact = Math.sqrt(2 * g * st.H);
      const yMaxPlot = isVac
        ? Math.sqrt((2 * st.H) / 1.5) * 1.08
        : Math.max(Math.sqrt((2 * st.H) / 1.5), tFeatherAt(1.5)) * 1.08;
      return {
        metrics: [
          { label: 'Bilye Süresi', value: fmt(tBall, 2), unit: 's' },
          { label: 'Tüy Süresi', value: fmt(tFeather, 2), unit: 's' },
          { label: 'Süre Farkı', value: fmt(Math.abs(tFeather - tBall), 2), unit: 's' },
          { label: 'Bilyenin Çarpma Sürati', value: fmt(vImpact, 2), unit: 'm/s' }
        ],
        headers: ['Gezegen', 'g (m/s²)', 'Ortam', 't_bilye (s)', 't_tüy (s)'],
        row: [pInfo.name, fmt(g, 2), isVac ? 'Vakum' : 'Hava', fmt(tBall, 2), fmt(tFeather, 2)],
        plot: {
          title: 'Düşüş Süresi – Çekim İvmesi',
          xLabel: 'g (m/s²)',
          yLabel: 'Süre (s)',
          xMin: 1.5,
          xMax: 26,
          yMin: 0,
          yMax: yMaxPlot,
          color: PALETTE.cyan,
          primaryLabel: 'Bilye',
          curveFn: (gx) => Math.sqrt((2 * st.H) / Math.max(0.5, gx)),
          secondaryFn: !isVac ? tFeatherAt : undefined,
          secondaryColor: PALETTE.amber,
          secondaryLabel: 'Tüy',
          point: { x: g, y: tBall },
          secondaryPoint: !isVac ? { x: g, y: tFeather } : undefined
        }
      };
    }
  },
  /* =========================================================================
   * FİZ.11.1.3-egik — İki Boyutta Sabit İvmeli Hareket (Eğik Atış)
   * ========================================================================= */
  {
    code: 'FİZ.11.1.3-egik',
    photogateX: s => s.v0 * Math.cos(deg2rad(s.theta)) * s.tLocal,
    outcomeCode: 'FİZ.11.1.3',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'İki Boyutta Sabit İvmeli Hareket: Eğik İlk Hız',
    skill: 'FBAB9 • Matematiksel Modelleme',
    outcome: 'Yalnızca yer çekimi etkisiyle gerçekleşen iki boyutlu hareketin yatay ve düşey bileşenlerini karşılaştırır.',
    context: 'Balistik fırlatıcı, su fıskiyeleri ve spor toplarının havadaki parabolik yörüngesi.',
    steps: [
      'Tahmin Et: Yatay düzlemde aynı ilk süratle atılan bir cisim hangi fırlatma açısında en uzağa düşer? Tepe noktasında hız tamamen sıfır olur mu?',
      'Gözle: İlk hızı ve yüksekliği sabit tutup açıyı (tümler açılar dâhil) değiştirerek menzil, maksimum yükseklik ve hız bileşenlerini kaydet.',
      'Açıkla: Tümler açıların menzil ilişkisini ve tepe noktasında yatay hız ile düşey ivmenin durumunu açıkla.'
    ],
    misconception: 'Tepe noktasında cismin hızı ve ivmesi sıfır olur sanılır. Oysa tepe noktasında yalnızca düşey hız sıfır olur; yatay hız ve yer çekimi ivmesi sabit olarak devam eder.',
    boundary: 'Hava direnci ve Dünya eğriliği ihmal edilir; seçilen yer çekimi ivmesi yörünge boyunca sabit alınır.',
    legend: [
      { color: PALETTE.emerald, label: 'Bileşke Hız' },
      { color: PALETTE.red, label: 'Yatay Hız' },
      { color: PALETTE.blue, label: 'Düşey Hız' },
      { color: PALETTE.orange, label: 'Yer çekimi İvmesi' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: 6, max: 28, step: 0.5, default: 18, unit: 'm/s' },
      { id: 'theta', label: 'İlk Hızın Yatayla Açısı', min: 10, max: 85, step: 1, default: 35, unit: '°' },
      { id: 'h0', label: 'İlk Yükseklik', min: 0, max: 10, step: 0.5, default: 0, unit: 'm' },
      { id: 'g', label: 'Yer çekimi İvmesi', min: 1.6, max: 25, step: 0.01, default: 10.0, unit: 'm/s²' }
    ],
    presets: [
      { label: 'Yerden atış', values: { v0: 18, theta: 35, h0: 0 } },
      { label: 'Düşük Tümler Açı', values: { v0: 18, theta: 30, h0: 0 } },
      { label: 'Yüksek Tümler Açı', values: { v0: 18, theta: 60, h0: 0 } },
      { label: 'Yüksekten Atış', values: { v0: 16, theta: 35, h0: 6 } }
    ],
    probe: {
      question: 'Yalnızca yer çekimi etkisinde hareket eden ve ilk hızı yatayla θ açısı yapan bir cismin tepe noktasındaki hızı ve ivmesi hakkında ne söylenebilir?',
      options: [
        'Hem hızı hem de ivmesi sıfırdır.',
        'Hızı sıfırdır, ivmesi aşağı yönlüdür.',
        'Yatay hızı korunur, ivmesi aşağı yönlüdür.',
        'Yalnızca düşey hızı vardır, ivmesi sıfırdır.'
      ],
      correct: 2,
      explanation: 'Tepe noktasında yalnızca düşey hız bileşeni sıfır olur. Yatay hız bileşeni korunur ve yer çekimi ivmesi her an aşağı yönlüdür.'
    },
    init(st) {
      st.tFlight = 0;
      st.tLocal = 0;
      st.finished = false;
    },
    onControlChange(st) {
      st.t = 0;
      st.tLocal = 0;
      st.finished = false;
    },
    update(st) {
      const g = Number.isFinite(st.g) ? st.g : CONST.g;
      const rad = deg2rad(st.theta);
      const v0y = st.v0 * Math.sin(rad);
      const tFlight = (v0y + Math.sqrt(Math.max(0, v0y * v0y + 2 * g * st.h0))) / g;
      st.tFlight = tFlight;
      if (st.t >= tFlight) {
        st.tLocal = tFlight;
        st.finished = true;
      } else {
        st.tLocal = st.t;
        st.finished = false;
      }
    },
    render2D(lab, st) {
      const g = Number.isFinite(st.g) ? st.g : CONST.g;
      const rad = deg2rad(st.theta);
      const v0x = st.v0 * Math.cos(rad);
      const v0y = st.v0 * Math.sin(rad);
      const tFlight = (v0y + Math.sqrt(Math.max(0, v0y * v0y + 2 * g * st.h0))) / g;
      const tPeak = v0y / g;
      const hMax = st.h0 + (v0y * v0y) / (2 * g);
      const xPeak = v0x * tPeak;
      const rangeX = v0x * tFlight;

      const worldW = Math.max(18, rangeX * 1.28 + 5);
      const centerX = rangeX * 0.48;
      const clearance = Math.max(2.5, hMax * 0.12);
      lab.setView(centerX, hMax / 2, worldW, 'm', hMax + 2 * clearance);
      lab.drawStudioBay({ mode: 'mechanics' });

      const ctx = lab.ctx;
      const c = lab.colors;

      // Photorealistic laboratory track bench
      lab.drawLabBench(0, -10, Math.max(20, rangeX + 12), { thickness: worldW * 0.028, ticks: true });

      // Orthogonal calibration panel frames the complete parabola.
      const frameTL = lab.toScreen(0, hMax + clearance * 0.55);
      const frameBR = lab.toScreen(rangeX, 0);
      if (frameBR.x - frameTL.x > 45) {
        ctx.save();
        const pw = frameBR.x - frameTL.x;
        const ph = frameBR.y - frameTL.y;
        const glass = ctx.createLinearGradient(0, frameTL.y, 0, frameBR.y);
        glass.addColorStop(0, lab.isDark ? '#298dce23' : '#ffffffaa');
        glass.addColorStop(1, lab.isDark ? '#102c4777' : '#8bc3d74d');
        ctx.fillStyle = glass;
        ctx.strokeStyle = lab.isDark ? '#82c9e366' : '#49778970';
        ctx.beginPath();
        ctx.roundRect(frameTL.x, frameTL.y, pw, ph, [8,8,0,0]);
        ctx.fill(); ctx.stroke();
        // Equal time samples make the change in vertical velocity visible.
        if (pw > 260 && ph > 80) {
          for (let k = 1; k < 10; k++) {
            const t = tFlight * k / 10;
            const sample = lab.toScreen(v0x*t, st.h0 + v0y*t - g*t*t/2);
            ctx.beginPath(); ctx.arc(sample.x,sample.y,4.2,0,Math.PI*2);
            ctx.fillStyle = lab.isDark ? '#082a41' : '#f6fbff';
            ctx.fill();
            ctx.strokeStyle = lab.isDark ? '#80d8ff' : '#147ca2';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }
        ctx.beginPath();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 107, 99, 0.12)';
        for (let i = 1; i < 8; i++) {
          const px = frameTL.x + (frameBR.x - frameTL.x) * i / 8;
          ctx.moveTo(px, frameTL.y);
          ctx.lineTo(px, frameBR.y);
        }
        for (let i = 1; i < 5; i++) {
          const py = frameTL.y + (frameBR.y - frameTL.y) * i / 5;
          ctx.moveTo(frameTL.x, py);
          ctx.lineTo(frameBR.x, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Machined launcher anchor flange, bench photogates & calibrated landing pad
      ctx.save();
      const origP = lab.toScreen(0, 0);
      const flG = ctx.createLinearGradient(0, origP.y - 7, 0, origP.y + 1);
      flG.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
      flG.addColorStop(0.55, lab.isDark ? '#334155' : '#64748b');
      flG.addColorStop(1, lab.isDark ? '#0f172a' : '#334155');
      ctx.fillStyle = flG;
      ctx.beginPath();
      ctx.roundRect(origP.x - 32, origP.y - 6, 64, 7, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (const dx of [-24, -12, 12, 24]) {
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(origP.x + dx, origP.y - 2.6, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      // Cushioned landing target pad at horizontal range
      const landP = lab.toScreen(rangeX, 0);
      const padHalf = clamp(rangeX * 0.055 * lab.scale, 18, 42);
      const padG = ctx.createLinearGradient(0, landP.y - 6, 0, landP.y);
      padG.addColorStop(0, lab.isDark ? '#1e293b' : '#475569');
      padG.addColorStop(1, lab.isDark ? '#0f172a' : '#1e293b');
      ctx.fillStyle = padG;
      ctx.beginPath();
      ctx.roundRect(landP.x - padHalf, landP.y - 6, padHalf * 2, 6, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.58)' : 'rgba(2, 132, 199, 0.68)';
      ctx.lineWidth = 1.15;
      ctx.stroke();
      for (let ti = -3; ti <= 3; ti++) {
        const tx = landP.x + (ti / 3.3) * (padHalf - 4);
        ctx.strokeStyle = ti === 0 ? '#f59e0b' : 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = ti === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(tx, landP.y - 6);
        ctx.lineTo(tx, landP.y - (ti === 0 ? 0.5 : 2.6));
        ctx.stroke();
      }
      // Subtle low-profile bench timing markers
      for (const frac of [0.25, 0.5, 0.75]) {
        const gp = lab.toScreen(rangeX * frac, 0);
        if (Math.abs(gp.x - origP.x) < 38 || Math.abs(gp.x - landP.x) < padHalf + 8) continue;
        ctx.fillStyle = lab.isDark ? '#334155' : '#64748b';
        ctx.fillRect(gp.x - 3.5, gp.y - 14, 7, 14);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(gp.x, gp.y - 11.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Machined steel truss pedestal if h0 > 0
      if (st.h0 > 0.05) {
        const pTop = lab.toScreen(0, st.h0);
        const pBot = lab.toScreen(0, 0);
        const pw = clamp(1.1 * lab.scale, 28, 56);
        const ph = pBot.y - pTop.y;
        ctx.save();
        const pedGrad = ctx.createLinearGradient(pTop.x - pw * 0.5, 0, pTop.x + pw * 0.5, 0);
        pedGrad.addColorStop(0, '#1e293b');
        pedGrad.addColorStop(0.35, '#475569');
        pedGrad.addColorStop(0.7, '#334155');
        pedGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = pedGrad;
        ctx.fillRect(pTop.x - pw * 0.5, pTop.y + 12, pw, Math.max(0, ph - 12));
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pTop.x - pw * 0.5, pTop.y + 12, pw, Math.max(0, ph - 12));

        // Truss cross-bracing
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
        ctx.lineWidth = 1.3;
        const bays = Math.max(1, Math.round(ph / 36));
        const bayH = Math.max(0, ph - 12) / bays;
        for (let b = 0; b < bays; b++) {
          const y1 = pTop.y + 12 + b * bayH;
          const y2 = y1 + bayH;
          ctx.beginPath();
          ctx.moveTo(pTop.x - pw * 0.45, y1);
          ctx.lineTo(pTop.x + pw * 0.45, y2);
          ctx.moveTo(pTop.x + pw * 0.45, y1);
          ctx.lineTo(pTop.x - pw * 0.45, y2);
          ctx.stroke();
        }
        // Top mounting platform & bolted base plate
        ctx.fillStyle = '#64748b';
        ctx.fillRect(pTop.x - pw * 0.62, pTop.y + 10, pw * 1.24, 5);
        ctx.fillRect(pTop.x - pw * 0.68, pBot.y - 4, pw * 1.36, 5);
        ctx.restore();
      }

      // Analytical trajectory parabola
      ctx.save();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      const samples = 80;
      for (let i = 0; i <= samples; i++) {
        const ti = (tFlight * i) / samples;
        const px = v0x * ti;
        const py = st.h0 + v0y * ti - 0.5 * g * ti * ti;
        const sp = lab.toScreen(px, Math.max(0, py));
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.restore();

      // h_max marker
      if (hMax > 0.2) {
        const pPeakTop = lab.toScreen(xPeak, hMax);
        const pPeakBot = lab.toScreen(xPeak, 0);
        ctx.save();
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pPeakTop.x, pPeakTop.y);
        ctx.lineTo(pPeakBot.x, pPeakBot.y);
        ctx.stroke();
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(pPeakTop.x, pPeakTop.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        lab.queueLabel('h_max', xPeak, hMax + 0.5, { color: PALETTE.amber });
      }

      // Projectile current position & velocities
      const t = st.tLocal || 0;
      const x = v0x * t;
      const y = Math.max(0, st.h0 + v0y * t - 0.5 * g * t * t);
      const vx = v0x;
      const vy = v0y - g * t;

      // Target bullseye at landing range X (pulses on impact!)
      const hitPulse = t >= tFlight - 0.06 ? clamp(1 - (t - (tFlight - 0.06)) * 2, 0.25, 1) : 0;
      drawTargetBullseye(lab, rangeX, 0, hitPulse);
      lab.queueLabel('X', rangeX, -0.85, { color: PALETTE.emerald });

      // Crisp brass protractor angle arc & machined steel cannon barrel with brass pivot wheel
      drawProtractorArc(lab, 0, st.h0, Math.max(1.35, worldW * 0.072), 0, rad, 'θ', PALETTE.amber);
      const barrelLen = clamp(lab.scale * 1.5, 32, 58);
      const muzzleFlash = t < 0.14 ? (1 - t / 0.14) : 0;
      const pCan = lab.toScreen(0, st.h0);
      const canSprite = drawSimSprite(ctx, 'ballistic_launcher', pCan.x, pCan.y, clamp(barrelLen * 1.38, 48, 84), {
        maxH: 52,
        angle: -rad,
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!canSprite) {
        drawMachinedCannon(lab, 0, st.h0, rad, barrelLen, muzzleFlash);
      }

      // Direct drag handle near cannon muzzle to aim angle θ
      const aimR = Math.max(1.6, worldW * 0.09);
      lab.registerHandle('cannon_aim', Math.cos(rad) * aimR, st.h0 + Math.sin(rad) * aimR, (wx, wy) => {
        const ang = rad2deg(Math.atan2(wy - st.h0, Math.max(0.05, wx)));
        st.theta = Math.round(clamp(ang, 10, 85));
        st.t = 0;
        st.tLocal = 0;
        if (st.syncUI) st.syncUI();
      }, { radius: 14, color: PALETTE.amber });

      lab.drawMechanicsBody(x, y, 0, { color: PALETTE.amber, minPx: 9 });

      // Proportional velocity & gravity vectors
      const vScale = Math.max(0.08, worldW * 0.0085);
      lab.drawVector(x, y, vx * vScale, 0, { color: PALETTE.red, label: 'v_x' });
      if (Math.abs(vy) > 0.35) {
        lab.drawVector(x, y, 0, vy * vScale, { color: PALETTE.blue, label: 'v_y' });
      }
      lab.drawVector(x, y, vx * vScale, vy * vScale, { color: PALETTE.emerald, label: 'v' });
      lab.drawVector(x, y, 0, -g * vScale * 0.72, { color: PALETTE.orange, label: 'g' });
    },
    measure(st) {
      const g = Number.isFinite(st.g) ? st.g : CONST.g;
      const rad = deg2rad(st.theta);
      const v0x = st.v0 * Math.cos(rad);
      const v0y = st.v0 * Math.sin(rad);
      const tFlight = (v0y + Math.sqrt(Math.max(0, v0y * v0y + 2 * g * st.h0))) / g;
      const hMax = st.h0 + (v0y * v0y) / (2 * g);
      const rangeX = v0x * tFlight;
      const t = st.tLocal || 0;
      const x = v0x * t;
      const y = Math.max(0, st.h0 + v0y * t - 0.5 * g * t * t);
      const vy = v0y - g * t;
      const vMag = Math.hypot(v0x, vy);

      return {
        metrics: [
          { label: 'Menzil', value: fmt(rangeX, 2), unit: 'm' },
          { label: 'En Yüksek Nokta', value: fmt(hMax, 2), unit: 'm' },
          { label: 'Toplam Uçuş Süresi', value: fmt(tFlight, 2), unit: 's' },
          { label: 'Anlık Hız', value: fmt(vMag, 2), unit: 'm/s' },
          { label: 'Yatay / Düşey Hız', value: `${fmt(v0x, 1)} / ${fmt(vy, 1)}`, unit: 'm/s' }
        ],
        headers: ['v₀ (m/s)', 'θ (°)', 'h₀ (m)', 'h_en (m)', 'X (m)', 't_uçuş (s)'],
        row: [fmt(st.v0, 1), fmt(st.theta, 0), fmt(st.h0, 1), fmt(hMax, 2), fmt(rangeX, 2), fmt(tFlight, 2)],
        plot: {
          title: 'Yörünge Grafiği',
          xLabel: 'x (m)',
          yLabel: 'Yükseklik (m)',
          xMin: 0,
          xMax: Math.max(10, Math.ceil(rangeX * 1.1)),
          yMin: 0,
          yMax: Math.max(5, Math.ceil(hMax * 1.2)),
          color: PALETTE.cyan,
          curveFn: (xv) => {
            if (v0x < 1e-4) return st.h0;
            const ti = xv / v0x;
            const yv = st.h0 + v0y * ti - 0.5 * g * ti * ti;
            return Math.max(0, yv);
          },
          point: { x, y }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([1.0, 4.6, 10.5], [0.1, 2.15, 0], 1.10);
      vp.makeStudioBench(10.2, 2.8, 0);

      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const brassMat = pbrMat(vp, 'brass');
      const steelMat = pbrMat(vp, 'steel');
      const redMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.18 }));
      const whiteMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.1 }));
      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Flush sensor tiles under the entire trajectory and a calibrated range strip.
      addContactAO(vp, root, 0.1, 0.004, 0, 9.28, 1.18);
      const bedMat = pbrMat(vp, 'darkSteel');
      const sensorMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x315759, roughness: 0.67 }));
      const sensorGeo = vp.track(new THREE.BoxGeometry(0.49, 0.012, 0.48));
      const trackBed = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.96, 0.045, 0.93)), bedMat);
      trackBed.position.set(0.1, 0.0225, 0);
      trackBed.receiveShadow = true;
      root.add(trackBed);
      for (let index = 0; index < 16; index++) {
        const tile = new THREE.Mesh(sensorGeo, sensorMat);
        tile.position.set(-4.12 + index * 0.56, 0.051, 0);
        root.add(tile);
      }
      const rangeBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.76, 0.009, 0.19)), pbrMat(vp, 'ruler'));
      rangeBar.position.set(0.1, 0.051, 0.34);
      root.add(rangeBar);

      // Framed rear calibration grid stanchions anchored cleanly behind firing plane
      const framePostGeo = vp.track(new THREE.CylinderGeometry(0.038, 0.042, 4.26, 14));
      const shoeGeo = vp.track(new THREE.BoxGeometry(0.30, 0.06, 0.36));
      for (const fx of [-4.04, 4.04]) {
        addContactAO(vp, root, fx, 0.004, -0.44, 0.48, 0.52);
        const shoe = new THREE.Mesh(shoeGeo, ironMat);
        shoe.position.set(fx, 0.03, -0.44);
        shoe.castShadow = true;
        shoe.receiveShadow = true;
        const post = new THREE.Mesh(framePostGeo, darkMat);
        post.position.set(fx, 2.15, -0.44);
        post.castShadow = true;
        const finial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.046, 0.07, 14)), brassMat);
        finial.position.set(fx, 4.30, -0.44);
        root.add(shoe, post, finial);
      }
      const screen = new THREE.Mesh(
        vp.track(new THREE.PlaneGeometry(8.10, 4.18)),
        vp.track(new THREE.MeshStandardMaterial({
          color: 0x39575d, roughness: 0.86, side: THREE.DoubleSide
        }))
      );
      screen.position.set(0, 2.15, -0.47);
      screen.userData.backingPanel = true;
      root.add(screen);
      const topRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.16, 0.05, 0.05)), steelMat);
      topRail.position.set(0, 4.27, -0.44);
      topRail.castShadow = true;
      const botRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.16, 0.045, 0.06)), darkMat);
      botRail.position.set(0, 0.04, -0.44);
      root.add(topRail, botRail);

      const gridLines = [];
      for (let x = -4; x <= 4; x++) gridLines.push(x, 0.05, -0.42, x, 4.25, -0.42);
      for (let y = 0.05; y <= 4.25; y += 0.7) gridLines.push(-4, y, -0.42, 4, y, -0.42);
      const gridGeometry = vp.track(new THREE.BufferGeometry());
      gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridLines, 3));
      const grid = new THREE.LineSegments(gridGeometry, vp.track(new THREE.LineBasicMaterial({
        color: 0x95c9d8, transparent: true, opacity: 0.42, depthWrite: false
      })));
      root.add(grid);

      // Concentric bullseye landing target saucer with contact AO
      const landing = new THREE.Group();
      addContactAO(vp, landing, 0, -0.014, 0, 0.94, 0.94);
      const tgtBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.36, 0.41, 0.035, 32)), darkMat);
      tgtBase.receiveShadow = true;
      const tgtOuter = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.31, 0.032, 12, 32)), brassMat);
      tgtOuter.rotation.x = -Math.PI / 2; tgtOuter.position.y = 0.018;
      const tgtRed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 28)), redMat);
      const tgtMid = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.145, 0.145, 0.044, 24)), whiteMat);
      const tgtCore = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.065, 0.048, 20)), redMat);
      landing.add(tgtBase, tgtOuter, tgtRed, tgtMid, tgtCore);
      root.add(landing);

      // Heavy gusseted cast-iron launch tower pedestal + hex bolts + telescoping column
      addContactAO(vp, root, -4, 0.004, 0, 1.38, 1.38);
      const towerBase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.42, 0.54, 0.14, 28)), ironMat);
      towerBase.position.set(-4, 0.07, 0);
      towerBase.castShadow = true;
      towerBase.receiveShadow = true;
      const baseCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.21, 0.26, 0.11, 22)), brassMat);
      baseCollar.position.set(-4, 0.18, 0);
      baseCollar.castShadow = true;
      root.add(towerBase, baseCollar);
      const gusGeo = vp.track(new THREE.BoxGeometry(0.26, 0.13, 0.048));
      const bGeo = vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.026, 6));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const gus = new THREE.Mesh(gusGeo, ironMat);
        gus.position.set(-4 + Math.cos(a) * 0.28, 0.16, Math.sin(a) * 0.28);
        gus.rotation.y = -a;
        root.add(gus);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const bolt = new THREE.Mesh(bGeo, brassMat);
        bolt.position.set(-4 + Math.cos(a) * 0.43, 0.148, Math.sin(a) * 0.43);
        root.add(bolt);
      }
      const towerPillar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.115, 0.13, 1, 20)), steelMat);
      towerPillar.position.set(-4, 0.5, 0);
      towerPillar.castShadow = true;
      towerPillar.receiveShadow = true;

      // Machined ballistic launcher turntable, twin trunnion cheeks, protractor arc & stepped barrel
      const pad = new THREE.Group();
      const platform = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.39, 0.44, 0.10, 28)), darkMat);
      platform.position.y = -0.14;
      platform.castShadow = true;
      platform.receiveShadow = true;
      const platRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.40, 0.022, 10, 28)), brassMat);
      platRim.rotation.x = Math.PI / 2; platRim.position.y = -0.095;
      const cheekGeo = vp.track(new THREE.BoxGeometry(0.26, 0.26, 0.048));
      for (const cz of [-0.195, 0.195]) {
        const cheek = new THREE.Mesh(cheekGeo, ironMat);
        cheek.position.set(0, -0.01, cz);
        cheek.castShadow = true;
        pad.add(cheek);
      }
      const axle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, 0.48, 16)), steelMat);
      axle.rotation.x = Math.PI / 2;
      const quadArc = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.34, 0.018, 8, 24, Math.PI * 0.5)), brassMat);
      quadArc.position.set(0, 0, 0.225);
      pad.add(platform, platRim, axle, quadArc);

      const barrel = new THREE.Group();
      const breech = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.165, 0.175, 0.24, 22)), darkMat);
      breech.position.y = -0.02;
      breech.castShadow = true;
      const tube = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.132, 0.158, 0.58, 24)), brassMat);
      tube.position.y = 0.28;
      tube.castShadow = true;
      const band1 = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.154, 0.018, 10, 24)), steelMat);
      band1.rotation.x = Math.PI / 2; band1.position.y = 0.16;
      const band2 = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.142, 0.018, 10, 24)), steelMat);
      band2.rotation.x = Math.PI / 2; band2.position.y = 0.40;
      const muzzle = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.162, 0.140, 0.085, 22)), brassMat);
      muzzle.position.y = 0.56;
      muzzle.castShadow = true;
      const bore = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 18)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x090d16 }))
      );
      bore.position.y = 0.602;
      const plungerRod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 12)), steelMat);
      plungerRod.position.y = -0.21;
      const plungerKnob = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.062, 14, 12)), redMat);
      plungerKnob.position.y = -0.32;
      barrel.add(breech, tube, band1, band2, muzzle, bore, plungerRod, plungerKnob);
      barrel.rotation.z = -Math.PI / 2;
      pad.add(barrel);
      pad.position.set(-4, 0.24, 0);

      const ball = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.24, 28, 24)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.20, metalness: 0.48 }))
      );
      ball.castShadow = true;
      ball.receiveShadow = true;

      // Dynamic ground drop shadow gliding directly beneath the airborne projectile
      const ballShadowMat = vp.track(pbrMat(vp, 'contactAO').clone());
      ballShadowMat.userData = { isContactAO: true };
      const ballShadow = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.76, 0.56)), ballShadowMat);
      ballShadow.rotation.x = -Math.PI / 2;
      ballShadow.position.set(-4, 0.053, 0);
      ballShadow.renderOrder = 2;
      ballShadow.userData.isContactAO = true;

      // Stroboscopic equal-time trajectory ghost beads + apex elevation beacon
      const ghostGeo = vp.track(new THREE.SphereGeometry(0.092, 14, 12));
      const ghosts = Array.from({ length: 6 }, (_, i) => {
        const m = new THREE.Mesh(ghostGeo, vp.track(new THREE.MeshStandardMaterial({
          color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.28, transparent: true, opacity: 0.34 + i * 0.05, roughness: 0.3
        })));
        root.add(m);
        return m;
      });
      const apexPin = new THREE.Mesh(
        vp.track(new THREE.OctahedronGeometry(0.095, 0)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2 }))
      );
      root.add(apexPin, ballShadow);

      const maxPts = 140;
      const positions = new Float32Array(maxPts * 3);
      const trailGeo = vp.track(new THREE.BufferGeometry());
      trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const trailLine = new THREE.Line(
        trailGeo,
        vp.track(new THREE.LineBasicMaterial({ color: 0x085e83, toneMapped: false }))
      );
      trailLine.frustumCulled = false;
      const vArrow = vp.makeArrow3D(0x057756, 0.035, { overlay: true });
      const gArrow = vp.makeArrow3D(0xb54b0b, 0.030, { overlay: true });
      root.add(towerPillar, pad, ball, trailLine);
      const _simPtLight = new THREE.PointLight(0xfff7ed, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { ball, ballShadow, ghosts, apexPin, pad, barrel, towerPillar, trailGeo, positions, vArrow, gArrow, maxPts, landing };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.ball) return;
      const g = Number.isFinite(st.g) ? st.g : CONST.g;
      const rad = (st.theta * Math.PI) / 180;
      const v0x = st.v0 * Math.cos(rad);
      const v0y = st.v0 * Math.sin(rad);
      const disc = v0y * v0y + 2 * g * st.h0;
      const tFlight = (v0y + Math.sqrt(Math.max(0, disc))) / g;
      const t = Math.min(st.tLocal || 0, tFlight);
      const range = v0x * tFlight;
      const tPeak = Math.max(0, v0y / g);
      const peak = st.h0 + v0y * v0y / (2 * g);
      const scale = Math.min(8 / Math.max(range, 12), 3.94 / Math.max(peak, 0.01));
      const x3 = -4 + v0x * t * scale;
      const y3 = 0.24 + Math.max(0, st.h0 + v0y * t - 0.5 * g * t * t) * scale;
      const padY = 0.24 + st.h0 * scale;
      ctx.ball.position.set(x3, y3, 0);
      ctx.pad.position.set(-4, padY, 0);
      ctx.landing.position.set(-4 + range * scale, 0.068, 0);
      if (ctx.ballShadow) {
        const hAbove = Math.max(0, y3 - 0.24);
        const spread = 1 + Math.min(0.95, hAbove * 0.22);
        ctx.ballShadow.position.set(x3, 0.053, 0);
        ctx.ballShadow.scale.set(spread, spread, 1);
        ctx.ballShadow.material.opacity = 0.68 / (1 + hAbove * 0.58);
      }
      if (ctx.apexPin) {
        const ax = -4 + v0x * Math.min(tPeak, tFlight) * scale;
        const ay = 0.24 + peak * scale + 0.22;
        ctx.apexPin.position.set(ax, ay, 0);
        ctx.apexPin.visible = v0y > 0.25 && peak > st.h0 + 0.08;
      }
      if (ctx.ghosts) {
        ctx.ghosts.forEach((gm, idx) => {
          const tg = (tFlight * (idx + 1)) / (ctx.ghosts.length + 1);
          const gx = -4 + v0x * tg * scale;
          const gy = 0.24 + Math.max(0, st.h0 + v0y * tg - 0.5 * g * tg * tg) * scale;
          gm.position.set(gx, gy, -0.02);
          gm.visible = tFlight > 0.08 && Math.hypot(gx - x3, gy - y3) > 0.28;
        });
      }
      if (ctx.barrel) ctx.barrel.rotation.z = rad - Math.PI / 2;
      if (ctx.towerPillar) {
        ctx.towerPillar.visible = padY > 0.22;
        const pH = Math.max(0.1, padY - 0.14);
        ctx.towerPillar.scale.y = pH;
        ctx.towerPillar.position.set(-4, 0.14 + pH * 0.5, 0);
      }
      const vy = v0y - g * t;
      ctx.vArrow.set([x3, y3, 0], [v0x * 0.08, vy * 0.08, 0]);
      ctx.gArrow.set([x3, y3, 0], [0, -0.9, 0]);
      let count = 0;
      for (let i = 0; i < ctx.maxPts; i++) {
        const ti = (tFlight * i) / (ctx.maxPts - 1);
        const px = -4 + v0x * ti * scale;
        const py = 0.24 + Math.max(0, st.h0 + v0y * ti - 0.5 * g * ti * ti) * scale;
        ctx.positions[i * 3] = px;
        ctx.positions[i * 3 + 1] = py;
        ctx.positions[i * 3 + 2] = 0;
        count++;
      }
      ctx.trailGeo.attributes.position.needsUpdate = true;
      ctx.trailGeo.setDrawRange(0, count);
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];

// The shared projectile solvers also support the 10th-grade terminal-speed experiment.
export const TERMINAL_SPEED_SIM = {
  code: 'FİZ.11.1.8',
  grade: 11,
  theme: 'Kuvvet ve Hareket',
  mode: '2d',
  title: 'Limit Hız ve Hava Direnci',
  skill: 'FBAB8 • Bilimsel Çıkarım',
  outcome: 'Hava direnci olan bir ortamda düşen cismin kuvvet, hız ve ivme verilerini ilişkilendirir.',
  context: 'Düşey rüzgâr tünelinde paraşütçü veya aerodinamik kapsülün limit hız dengesi.',
  steps: [
    'Tahmin Et: Hava direnci altında düşen bir cisim limit hıza ulaştığında havada durur mu, yoksa hareketine nasıl devam eder?',
    'Gözle: Kütle, kesit alanı ve sürüklenme katsayısını değiştirerek ağırlık, hava direnci oklarını ve hız–zaman grafiğini izle.',
    'Açıkla: Limit hız çevresinde hız, net kuvvet ve ivme ölçümlerini karşılaştır. Okların yönlerini nasıl yorumlarsın?'
  ],
  misconception: 'Limit hıza ulaşan cismin havada durduğu veya hızının sıfırlandığı sanılır. Oysa limit hızda net kuvvet ve ivme sıfırlanır; cisim sabit maksimum hızla (v_lim) aşağı inmeye devam eder.',
  boundary: 'Hava yoğunluğu 1.225 kg/m³ sabit kabul edilir; yüksek hızlarda karesel hava direnci modeli geçerlidir.',
  legend: [
    { color: PALETTE.orange, label: 'Ağırlık' },
    { color: PALETTE.cyan, label: 'Hava Direnci' },
    { color: PALETTE.emerald, label: 'Hız' }
  ],
  controls: [
    { id: 'm', label: 'Kütle', min: 10, max: 120, step: 5, default: 75, unit: 'kg' },
    { id: 'A', label: 'Kesit Alanı', min: 0.2, max: 4.0, step: 0.1, default: 0.8, unit: 'm²' },
    { id: 'Cd', label: 'Sürüklenme Katsayısı', min: 0.2, max: 1.5, step: 0.05, default: 1.0, unit: '' },
    {
      id: 'nesne',
      label: 'Düşen Cisim',
      type: 'select',
      default: 'auto',
      options: [
        { value: 'auto', label: 'Otomatik' },
        { value: 'skydiver_freefall', label: 'Serbest Düşüş (Paraşütçü)' },
        { value: 'skydiver_chute', label: 'Paraşütçü (Açık)' },
        { value: 'space_capsule', label: 'Uzay Kapsülü' }
      ]
    }
  ],
  presets: [
    { label: 'Serbest Düşüş', values: { m: 75, A: 0.7, Cd: 1.0, nesne: 'skydiver_freefall' } },
    { label: 'Paraşüt Açık', values: { m: 75, A: 3.6, Cd: 1.35, nesne: 'skydiver_chute' } },
    { label: 'Kapsül', values: { m: 40, A: 0.3, Cd: 0.3, nesne: 'space_capsule' } }
  ],
  probe: {
    question: 'Hava ortamında serbest bırakılan bir cisim limit hıza ulaştığı anda cismin ivmesi ve etki eden hava direnci kuvveti için hangisi doğrudur?',
    options: [
      'İvmesi sıfırdır, hava direnci cismin ağırlığına eşittir.',
      'Hem ivmesi hem de hava direnci sıfırdır.',
      'İvmesi yer çekimi ivmesinin yarısıdır, hava direnci ağırlığın yarısıdır.',
      'İvmesi yer çekimi ivmesine eşittir, hava direnci sıfırdır.'
    ],
    correct: 0,
    explanation: 'Limit hızda yukarı yönlü hava direnci aşağı yönlü ağırlığa eşitlenir. Böylece net kuvvet ve ivme sıfırlanır, cisim sabit limit hızla düşer.'
  },
  init(st) {
    st.v = 0;
    st.tSim = 0;
    st.flowOffset = 0;
  },
  onControlChange(st) {
    st.v = 0;
    st.tSim = 0;
  },
  update(st, dt) {
    const rho = 1.225;
    const k = 0.5 * rho * st.Cd * st.A;
    const vLim = Math.sqrt((st.m * CONST.g) / k);
    st.tSim += dt;
    st.v = vLim * Math.tanh(CONST.g * st.tSim / vLim);
    st.flowOffset = (st.flowOffset + (1.5 + st.v * 0.18) * dt) % 1.0;
  },
  render2D(lab, st) {
    lab.setView(0, -0.15, 11.5, '', 9.5);
    lab.drawStudioBay({ mode: 'mechanics' });
    const ctx = lab.ctx;
    const rho = 1.225;
    const G = st.m * CONST.g;
    const Fd = 0.5 * rho * st.Cd * st.A * st.v * st.v;
    const vLim = Math.sqrt((2 * G) / Math.max(1e-4, rho * st.Cd * st.A));

    // Glass observation chamber on a visible intake fan and mounting rail.
    const wallX = 3.2;
    const pL1 = lab.toScreen(-wallX, 3.4);
    const pL2 = lab.toScreen(-wallX, -3.4);
    const pR1 = lab.toScreen(wallX, 3.4);
    const pR2 = lab.toScreen(wallX, -3.4);
    const wPx = pR1.x - pL1.x;
    const hPx = pL2.y - pL1.y;
    const s = lab.scale;
    const vFraction = clamp(st.v / vLim, 0, 1);

    lab.drawLabBench(-4.48, -4.16, 4.16, { thickness: 0.24, material: 'steel' });
    lab.drawBlock(-2.58, -4.27, 0.66, 0.40, { color: '#3e6462' });
    lab.drawBlock(2.58, -4.27, 0.66, 0.40, { color: '#3e6462' });
    const route = [[-2.3, 3.54], [-3.86, 3.54], [-3.86, -3.83], [-1.16, -3.83]];
    const returnPath = route.map(([x, y]) => lab.toScreen(x, y));
    ctx.save();
    ctx.lineJoin = 'round';
    for (const [width, color] of [[0.39, '#233e43'], [0.27, '#5f8580']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, width * s);
      ctx.beginPath();
      for (const [index, point] of returnPath.entries()) {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    lab.drawBlock(0, -3.88, 6.30, 0.98, { color: '#34585b' });
    lab.drawBlock(0, 3.56, 6.60, 0.35, { color: '#5a8580' });

    const fan = lab.toScreen(0, -3.89);
    const fanR = 0.37 * s;
    ctx.save();
    ctx.fillStyle = '#162638';
    ctx.strokeStyle = '#8aa7b6';
    ctx.lineWidth = Math.max(1.5, 0.045 * s);
    ctx.beginPath();
    ctx.arc(fan.x, fan.y, fanR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.translate(fan.x, fan.y);
    ctx.rotate(st.flowOffset * Math.PI * 2);
    ctx.strokeStyle = '#72aeba';
    ctx.lineWidth = Math.max(1.5, 0.075 * s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * 2 / 5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(fanR * 0.60, -fanR * 0.23, fanR * 0.70, fanR * 0.14);
      ctx.stroke();
    }
    ctx.restore();

    for (const side of [-1, 1]) {
      for (let slot = 0; slot < 4; slot++) {
        const vent = lab.toScreen(side * (1.32 + slot * 0.34), -3.88);
        ctx.fillStyle = '#142436';
        ctx.fillRect(vent.x - 0.055 * s, vent.y - 0.22 * s, 0.11 * s, 0.44 * s);
      }
    }

    ctx.save();
    // Subtle glass wind-tunnel test section tint
    const ductGrad = ctx.createLinearGradient(pL1.x, 0, pR1.x, 0);
    ductGrad.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
    ductGrad.addColorStop(0.18, 'rgba(56, 189, 248, 0.06)');
    ductGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.02)');
    ductGrad.addColorStop(0.82, 'rgba(56, 189, 248, 0.06)');
    ductGrad.addColorStop(1, 'rgba(15, 23, 42, 0.35)');
    ctx.fillStyle = ductGrad;
    ctx.fillRect(pL1.x, pL1.y, wPx, hPx);

    // Anodized steel tunnel walls
    const frameWidth = clamp(0.14 * s, 3.5, 13);
    [-wallX, wallX].forEach((wxPos) => {
      const pw = lab.toScreen(wxPos, 3.4);
      const wallGrad = ctx.createLinearGradient(pw.x - frameWidth * 0.5, 0, pw.x + frameWidth * 0.5, 0);
      wallGrad.addColorStop(0, '#1e293b');
      wallGrad.addColorStop(0.45, '#94a3b8');
      wallGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(pw.x - frameWidth * 0.5, pL1.y, frameWidth, hPx);
      for (const wy of [-2.75, -1.8, -0.9, 0, 0.9, 1.8, 2.75]) {
        const tick = lab.toScreen(wxPos, wy);
        ctx.fillStyle = lab.isDark ? '#99c9dd' : '#385166';
        ctx.fillRect(tick.x, tick.y, -Math.sign(wxPos) * 0.19 * s, 1);
      }
    });

    // Pressure tap pairs lie either side of the canopy plane.
    for (const y of [1.62, -1.40]) {
      for (const side of [-1, 1]) {
        const tap = lab.toScreen(side * (wallX - 0.13), y);
        ctx.fillStyle = '#b48b5a';
        ctx.fillRect(tap.x - 0.09 * s, tap.y - 0.035 * s, 0.18 * s, 0.07 * s);
        ctx.fillStyle = lab.isDark ? '#c6f5e5' : '#356b5a';
        ctx.fillRect(tap.x - 0.027 * s, tap.y - 0.027 * s, 0.054 * s, 0.054 * s);
      }
    }

    // Bottom turbine fan honeycomb grille
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.fillRect(pL2.x - frameWidth * 0.5, pL2.y - 0.14 * s, wPx + frameWidth, 0.14 * s);
    ctx.strokeRect(pL2.x - frameWidth * 0.5, pL2.y - 0.14 * s, wPx + frameWidth, 0.14 * s);

    // Upward animated airflow streamlines & glowing air particles
    for (let xi = -2.4; st.v > 0.01 && xi <= 2.41; xi += 0.8) {
      for (let k = -3; k <= 3; k++) {
        const wy = k * 1.05 + st.flowOffset * 1.05 - 0.52;
        if (wy < -3.1 || wy > 2.9) continue;
        const sp1 = lab.toScreen(xi, wy);
        const sp2 = lab.toScreen(xi, wy + 0.52);
        const sGrad = ctx.createLinearGradient(sp1.x, sp1.y, sp2.x, sp2.y);
        sGrad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
        sGrad.addColorStop(1, lab.isDark ? `rgba(103, 220, 241, ${0.30 + 0.35 * vFraction})` : `rgba(4, 114, 144, ${0.24 + 0.30 * vFraction})`);
        ctx.strokeStyle = sGrad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sp1.x, sp1.y);
        ctx.lineTo(sp2.x, sp2.y);
        ctx.stroke();

        ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
        ctx.beginPath();
        ctx.arc(sp2.x, sp2.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Mode-aware photorealistic falling body (skydiver freefall, open parachute, or reentry capsule)
    const bodyKind = (st.nesne === 'skydiver_chute' || st.nesne === 'skydiver_freefall' || st.nesne === 'space_capsule')
      ? st.nesne
      : (st.A >= 1.6 ? 'skydiver_chute' : st.Cd <= 0.55 ? 'space_capsule' : 'skydiver_freefall');
    const canopyW = clamp(0.85 + st.A * 0.55, 0.95, 3.05);
    const pBody = lab.toScreen(0, bodyKind === 'skydiver_chute' ? 0.15 : -0.05);
    const sway = Math.sin((st.tSim || 0) * 3.1) * (0.02 + 0.04 * vFraction);
    const spriteW = bodyKind === 'skydiver_chute'
      ? clamp(canopyW * 0.92 * s, 100, 210)
      : bodyKind === 'space_capsule'
        ? clamp((1.22 + st.A * 0.42) * s, 74, 134)
        : clamp((1.65 + st.A * 0.44) * s, 102, 180);
    const spriteMaxH = bodyKind === 'skydiver_chute' ? clamp(3.75 * s, 135, 260) : clamp(2.35 * s, 92, 178);
    const drawn = drawSimSprite(ctx, bodyKind, pBody.x, pBody.y, spriteW, {
      maxH: spriteMaxH,
      angle: sway,
      shadow: true,
      shadowBlur: 12,
      shadowOffsetY: 4
    });
    if (!drawn) {
      lab.drawBlock(0, -0.45, 0.92, 0.56, { color: '#4f46e5', label: `${st.m} kg` });
    } else {
      lab.queueLabel(`${st.m} kg · A=${fmt(st.A, 1)} m²`, 1.48, -0.78, { color: PALETTE.amber, size: 10.5 });
    }

    // Force vectors: Weight G (down) & Drag F_hava (up)
    const scaleF = 1.85 / Math.max(100, G);
    const vecBotY = bodyKind === 'skydiver_chute' ? -1.15 : -0.75;
    const vecTopY = bodyKind === 'skydiver_chute' ? 1.38 : 0.72;
    lab.drawVector(0, vecBotY, 0, -G * scaleF, { color: PALETTE.orange, label: 'G' });
    if (Fd > 2) {
      lab.drawVector(0, vecTopY, 0, Fd * scaleF, { color: PALETTE.cyan, label: 'F_hava' });
    }

    // Live Anemometer (v) and Drag Force (F_hava) Analog Dials outside tunnel walls
    lab.drawAnalogGauge(-4.55, 1.55, 0.79, st.v, Math.max(40, Math.ceil(vLim * 1.15)), 'Hız', 'm/s', PALETTE.emerald, false);
    lab.drawAnalogGauge(4.55, 1.55, 0.79, Fd, Math.max(200, Math.ceil(G * 1.15)), 'F_hava', 'N', PALETTE.cyan, false);

    // Direct drag handle on parachute canopy edge to resize cross-sectional area A
    lab.registerHandle('canopy_area', canopyW * 0.5, 0.6, (wx) => {
      const wNew = clamp(Math.abs(wx) * 2, 0.95, 3.05);
      st.A = Number(clamp((wNew - 0.85) / 0.55, 0.2, 4.0).toFixed(1));
      st.v = 0;
      st.tSim = 0;
      if (st.syncUI) st.syncUI();
    }, { radius: 15, color: PALETTE.blue, hint: 'Kesit Alanı (A)' });

    lab.queueLabel(`Limit Hız: %${fmt(clamp((st.v / vLim) * 100, 0, 100), 0)}`, 0, 2.95, { color: PALETTE.emerald });
  },
  measure(st) {
    const rho = 1.225;
    const G = st.m * CONST.g;
    const Fd = 0.5 * rho * st.Cd * st.A * st.v * st.v;
    const vLim = Math.sqrt((2 * G) / Math.max(1e-4, rho * st.Cd * st.A));
    const fNet = G - Fd;
    const tSpan = Math.max(6, (3.2 * vLim) / CONST.g, st.tSim);
    return {
      metrics: [
        { label: 'Anlık Hız', value: fmt(st.v, 2), unit: 'm/s' },
        { label: 'Limit Hız', value: fmt(vLim, 2), unit: 'm/s' },
        { label: 'Hava Direnci', value: fmt(Fd, 1), unit: 'N' },
        { label: 'Net Kuvvet', value: fmt(fNet, 1), unit: 'N' }
      ],
      headers: ['m (kg)', 'A (m²)', 'v (m/s)', 'v_lim (m/s)', 'F_hava (N)'],
      row: [fmt(st.m, 0), fmt(st.A, 1), fmt(st.v, 2), fmt(vLim, 2), fmt(Fd, 1)],
      plot: {
        title: 'Hız – Zaman',
        xLabel: 't (s)',
        yLabel: 'Hız (m/s)',
        xMin: 0,
        xMax: tSpan,
        yMin: 0,
        yMax: vLim * 1.15,
        color: PALETTE.emerald,
        curveFn: (ti) => vLim * Math.tanh((CONST.g * ti) / Math.max(0.1, vLim)),
        point: { x: st.tSim, y: st.v }
      }
    };
  }
};
