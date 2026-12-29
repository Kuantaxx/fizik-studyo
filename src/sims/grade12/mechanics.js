/**
 * 12. Sınıf TYMM Fizik — Kuvvet, Hareket, Tork, Momentum ve Kütle Çekimi
 * FİZ.12.1.1 (2B), FİZ.12.1.3 (2B), FİZ.12.1.6 (3B), FİZ.12.2.5 (2B)
 */
import { CONST, gliderLength, clamp, deg2rad, rad2deg, fmt, sci, rk4Step } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addBench, addContactAO, addInstrumentDisplay, addJumperCable, makeRigCanvasTex, pbrMat } from '../../core/rigs3d_helpers.js';

const BEAM_HALF = 3.0; // m
const STOP_ANGLE = deg2rad(22);
function beamTorques(s) {
  const fPerp = s.theta === 180 ? 0 : s.F * Math.sin(deg2rad(s.theta));
  const tau1 = -s.r1 * fPerp;
  // Gravity remains vertical while the applied force follows the beam.
  const tau2 = s.m2 * CONST.g * s.r2 * Math.cos(s.phi);
  const tauNet = tau1 + tau2;
  const stopped = Math.abs(s.phi) >= STOP_ANGLE && s.phi * tauNet > 0;
  return { fPerp, tau1, tau2, tauNet, stopped, balanced: Math.abs(tauNet) < 1e-9 };
}

export const GRADE12_MECHANICS = [
  // =========================================================================
  // FİZ.12.1.1 — Tork ve Denge Laboratuvarı
  // =========================================================================
  {
    code: 'FİZ.12.1.1',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Tork ve Dönme Dengesi',
    skill: 'FBAB9 • Modelleme',
    outcome: 'Kuvvetin döndürme etkisini (tork) kuvvet kolu, kuvvet büyüklüğü ve açıya bağlı olarak analiz eder; dönme dengesi şartını doğrular.',
    context: 'İnşaat vinçleri, terazi kolları ve İngiliz anahtarı gibi sistemlerde kuvvetin büyüklüğü kadar dönme eksenine dik uzaklığı ve uygulama açısı da dengeyi belirler.',
    steps: [
      'Tahmin Et: Daha büyük bir kuvvet her zaman daha büyük tork mu üretir? Kuvveti dönme ekseninden geçecek açıyla uygularsan ne olur?',
      'Gözle: Kuvvet kolu r₁, kuvvet F ve açı θ’yı değiştirerek torku ve karşı kütleyle (m₂, r₂) dönme dengesinin sağlandığı koşulu kaydet.',
      'Açıkla: Torkun kuvvet, dik uzaklık ve açı sinüsüne bağlılığını saat yönü ve tersi tork eşitliğiyle açıkla.'
    ],
    misconception: 'Daha büyük kuvvet her zaman daha büyük tork üretmez; kuvvet dönme ekseninden geçiyorsa (θ = 0° veya 180°) tork sıfırdır.',
    boundary: 'Kiriş kütlesizdir. Milin eylemsizlik momenti 14 kg·m² alınır. θ kirişe göre ölçülür. Kiriş yatayla φ açısı yaptığında ağırlığın kuvvet kolu r₂ cosφ olur. Gösterge iki yükün tork toplamını verir. ±22° sınırında durdurucu bu torku dengeler.',
    legend: [
      { color: PALETTE.red, label: 'Uygulanan Kuvvet' },
      { color: PALETTE.emerald, label: 'Dik Bileşen' },
      { color: PALETTE.orange, label: 'Karşı Ağırlık' },
      { color: PALETTE.indigo, label: 'Kuvvet Kolu' }
    ],
    controls: [
      { id: 'r1', label: 'Kuvvet Kolu', min: 0.4, max: 3.0, step: 0.1, default: 2.0, unit: 'm' },
      { id: 'F', label: 'Kuvvet', min: 5, max: 80, step: 0.2, default: 30, unit: 'N' },
      { id: 'theta', label: 'Kuvvet Açısı', min: 0, max: 180, step: 1, default: 90, unit: '°' },
      { id: 'm2', label: 'Karşı Kütle', min: 0.5, max: 10.0, step: 0.5, default: 3.0, unit: 'kg' },
      { id: 'r2', label: 'Karşı Kol', min: 0.5, max: 3.0, step: 0.1, default: 2.0, unit: 'm' }
    ],
    presets: [
      { label: 'Tam Denge', values: { r1: 2.0, F: 30, theta: 90, m2: 3.0, r2: 2.0 } },
      { label: 'Eğik Kuvvet', values: { r1: 2.4, F: 50, theta: 30, m2: 3.0, r2: 2.0 } },
      { label: 'Kuvvet Torku Sıfır', values: { r1: 2.5, F: 60, theta: 0, m2: 2.0, r2: 1.5 } }
    ],
    probe: {
      question: 'Dönme ekseninden r = 2 m uzaklıkta kirişe 30° açıyla 40 N kuvvet uygulanıyor. Bu kuvvetin oluşturduğu torkun büyüklüğü kaç N·m\'dir?',
      options: ['20 N·m', '40 N·m', '69,3 N·m', '80 N·m'],
      correct: 1,
      explanation: 'Tork; kuvvetin dönme eksenine dik bileşeni ile moment kolunun çarpımıdır. 30° açıda dik bileşen 40 N’un yarısı (20 N) olduğundan 2 m kolda tork 40 N·m olur.'
    },
    init(state) {
      state.phi = 0;
      state.omega = 0;
    },
    update(state, dt) {
      const subDt = clamp(dt || 0, 0, .05) / 4;
      const inertia = 14 + state.m2 * state.r2 ** 2;
      for (let i = 0; i < 4; i++) {
        const { tauNet, balanced } = beamTorques(state);
        if (!balanced) state.omega += tauNet / inertia * subDt;
        state.phi += state.omega * subDt;
        if (Math.abs(state.phi) >= STOP_ANGLE) {
          state.phi = Math.sign(state.phi) * STOP_ANGLE;
          if (state.phi * state.omega > 0) state.omega = 0;
        }
      }
    },
    render2D(lab, state) {
      lab.setView(0, -.45, 10.9, 'm', 6.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      // Ground apparatus on photorealistic laboratory bench
      lab.drawLabBench(-2.2, -5.5, 5.5, { thickness: 0.34, ticks: true });

      // Mechanical ±22° safety stop bumpers on the bench
      const bh = 22;
      const stopX = (BEAM_HALF - .15) * Math.cos(STOP_ANGLE);
      [-stopX, stopX].forEach((sx) => {
        const pTop = lab.toScreen(sx, -Math.abs(sx) * Math.tan(STOP_ANGLE));
        pTop.y += bh / (2 * Math.cos(STOP_ANGLE)) + 5;
        const pBot = lab.toScreen(sx, -2.2);
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#334155' : '#64748b';
        ctx.fillRect(pTop.x - 5, pTop.y, 10, pBot.y - pTop.y);
        // Rubber bumper cap
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(pTop.x - 8, pTop.y - 5, 16, 7, 3);
        ctx.fill();
        ctx.restore();
      });

      // Triangular machined brass fulcrum pedestal with bolted steel base plate
      const pTop = lab.toScreen(0, 0);
      const pBL = lab.toScreen(-0.56, -2.2);
      const pBR = lab.toScreen(0.56, -2.2);
      ctx.save();
      // Drop shadow behind pedestal
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.moveTo(pTop.x + 5, pTop.y + 4);
      ctx.lineTo(pBR.x + 6, pBR.y);
      ctx.lineTo(pBL.x + 2, pBL.y);
      ctx.closePath();
      ctx.fill();

      // Brushed brass triangular body
      const brassGrad = ctx.createLinearGradient(pBL.x, pTop.y, pBR.x, pBL.y);
      brassGrad.addColorStop(0, '#92400e');
      brassGrad.addColorStop(0.28, '#d97706');
      brassGrad.addColorStop(0.52, '#fde68a');
      brassGrad.addColorStop(0.76, '#b45309');
      brassGrad.addColorStop(1, '#78350f');
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBR.x, pBR.y - 8);
      ctx.lineTo(pBL.x, pBL.y - 8);
      ctx.closePath();
      ctx.fillStyle = brassGrad;
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner structural bevel ridge on fulcrum
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y + 10);
      ctx.lineTo(pTop.x, pBL.y - 14);
      ctx.stroke();

      // Machined cast-iron base flange with mounting bolts
      const flangeW = (pBR.x - pBL.x) + 22;
      const flangeGrad = ctx.createLinearGradient(0, pBL.y - 10, 0, pBL.y);
      flangeGrad.addColorStop(0, '#64748b');
      flangeGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = flangeGrad;
      ctx.beginPath();
      ctx.roundRect(pTop.x - flangeW * 0.5, pBL.y - 10, flangeW, 10, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      [-flangeW * 0.38, flangeW * 0.38].forEach((bx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(pTop.x + bx, pBL.y - 5, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      const cosP = Math.cos(state.phi);
      const sinP = Math.sin(state.phi);

      // Horizontal reference dashed line
      const refL = lab.toScreen(-3.35, 0);
      const refR = lab.toScreen(3.35, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(refL.x, refL.y);
      ctx.lineTo(refR.x, refR.y);
      ctx.stroke();
      ctx.restore();

      // Rotating graduated oak/aluminum laboratory lever beam
      ctx.save();
      ctx.translate(pTop.x, pTop.y);
      ctx.rotate(-state.phi);
      const halfPx = BEAM_HALF * lab.scale;

      // Beam drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.roundRect(-halfPx - 6, -bh / 2 + 4, (halfPx + 6) * 2, bh, 4);
      ctx.fill();

      // Main oak/warm-wood core with brushed aluminum rail top & bottom edges
      const woodGrad = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
      woodGrad.addColorStop(0, '#e2e8f0');
      woodGrad.addColorStop(0.16, '#94a3b8');
      woodGrad.addColorStop(0.20, '#d9b382');
      woodGrad.addColorStop(0.50, '#c69963');
      woodGrad.addColorStop(0.80, '#a67b48');
      woodGrad.addColorStop(0.84, '#64748b');
      woodGrad.addColorStop(1, '#334155');
      ctx.fillStyle = woodGrad;
      ctx.beginPath();
      ctx.roundRect(-halfPx - 6, -bh / 2, (halfPx + 6) * 2, bh, 4);
      ctx.fill();

      // Subtle wood grain streaks inside center strip
      ctx.strokeStyle = 'rgba(92, 58, 28, 0.18)';
      ctx.lineWidth = 1;
      for (let gy = -bh * 0.22; gy <= bh * 0.22; gy += 3.5) {
        ctx.beginPath();
        ctx.moveTo(-halfPx, gy);
        ctx.lineTo(halfPx, gy);
        ctx.stroke();
      }

      // Machined aluminum end caps
      ctx.fillStyle = '#475569';
      ctx.fillRect(-halfPx - 6, -bh / 2, 7, bh);
      ctx.fillRect(halfPx - 1, -bh / 2, 7, bh);

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-halfPx - 6, -bh / 2, (halfPx + 6) * 2, bh, 4);
      ctx.stroke();

      // Graduated metric scale ticks every 0.25 m & numerals at integers
      ctx.strokeStyle = '#1e293b';
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let d = -3.0; d <= 3.0 + 1e-6; d += 0.25) {
        const tx = d * lab.scale;
        const isInt = Math.abs(d - Math.round(d)) < 0.01;
        const isHalf = Math.abs(d * 2 - Math.round(d * 2)) < 0.01;
        const hTick = isInt ? 7 : (isHalf ? 5 : 3);
        ctx.lineWidth = isInt ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(tx, -bh / 2 + 2);
        ctx.lineTo(tx, -bh / 2 + 2 + hTick);
        ctx.stroke();
        if (isInt && Math.abs(d) >= 1) {
          const nudge = Math.abs(d) >= 3 ? -Math.sign(d) * 7 : 0;
          ctx.fillStyle = lab.isDark ? '#e2e8f0' : '#0f172a';
          ctx.fillText(`${Math.abs(Math.round(d))}m`, tx + nudge, -bh / 2 - 11);
          ctx.fillStyle = '#1e293b';
        }
      }

      // Sliding brass collars at -r2 (counterweight) and +r1 (applied force)
      const drawCollar = (distM, accentCol) => {
        const cx = distM * lab.scale;
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = accentCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cx - 6, -bh / 2 - 3, 12, bh + 6, 3);
        ctx.fill();
        ctx.stroke();
        // Bottom shackle eyelet
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, bh / 2 + 5, 4, 0, Math.PI * 2);
        ctx.stroke();
      };
      drawCollar(-state.r2, PALETTE.orange);
      drawCollar(state.r1, PALETTE.red);
      ctx.restore();

      // Precision brass bearing housing & pivot pin
      ctx.save();
      const pinGrad = ctx.createRadialGradient(pTop.x - 2, pTop.y - 2, 1, pTop.x, pTop.y, 10);
      pinGrad.addColorStop(0, '#fef9c3');
      pinGrad.addColorStop(0.5, '#f59e0b');
      pinGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = pinGrad;
      ctx.beginPath();
      ctx.arc(pTop.x, pTop.y, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(pTop.x, pTop.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Left counterweight at -r2: hanging slotted brass weights on steel rod
      const lx = -state.r2 * cosP;
      const ly = -state.r2 * sinP;
      const eyeletOff = (bh * 0.5 + 5) / lab.scale;
      const hookTopX = lx + sinP * eyeletOff;
      const hookTopY = ly - cosP * eyeletOff;
      const discCount = clamp(Math.round(state.m2 * 0.7), 1, 6);
      const discHWorld = 0.11;
      const stackH = discCount * discHWorld;
      const hookBottomY = Math.max(hookTopY - 0.30, -2.14 + stackH + 0.14);
      const stackCenterY = hookBottomY - stackH * 0.5 - 0.08;

      // Steel hanger rod connected directly to the rotated collar eyelet
      const pWeightTop = lab.toScreen(lx, hookBottomY);
      const weightH = Math.min((hookBottomY + 2.16) * lab.scale, clamp((0.68 + state.m2 * 0.055) * lab.scale, 38, 88));
      lab.drawCord(hookTopX, hookTopY, lx, hookBottomY - 0.06, '#cbd5e1');
      const weightDrawn = drawSimSprite(ctx, 'brass_weight', pWeightTop.x, pWeightTop.y, 0, {
        targetH: weightH,
        anchorY: 'top',
        shadow: true,
        shadowBlur: 10,
        shadowOffsetY: 5
      });
      if (!weightDrawn) {
        lab.drawCord(hookTopX, hookTopY, lx, hookBottomY - stackH - 0.11, '#cbd5e1');
        // Render stacked slotted brass weight discs (fallback)
        const baseW = 0.48 + clamp(state.m2 * 0.032, 0, 0.28);
        ctx.save();
        for (let i = 0; i < discCount; i++) {
          const wy = hookBottomY - 0.08 - (i + 0.5) * discHWorld;
          const pDisc = lab.toScreen(lx, wy);
          const dw = baseW * lab.scale;
          const dh = Math.max(7, discHWorld * lab.scale - 1.2);
          const dGrad = ctx.createLinearGradient(pDisc.x - dw / 2, pDisc.y, pDisc.x + dw / 2, pDisc.y);
          dGrad.addColorStop(0, '#78350f');
          dGrad.addColorStop(0.25, '#d97706');
          dGrad.addColorStop(0.5, '#fde68a');
          dGrad.addColorStop(0.78, '#b45309');
          dGrad.addColorStop(1, '#451a03');
          ctx.fillStyle = dGrad;
          ctx.beginPath();
          ctx.roundRect(pDisc.x - dw / 2, pDisc.y - dh / 2, dw, dh, 2.5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.fillRect(pDisc.x - 2.2, pDisc.y - dh / 2 + 1, 4.4, dh - 2);
        }
        const pPan = lab.toScreen(lx, hookBottomY - 0.08 - stackH - 0.03);
        const panW = (baseW + 0.08) * lab.scale;
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(pPan.x - panW / 2, pPan.y - 2.5, panW, 5, 2);
        ctx.fill();
        ctx.restore();
      }

      lab.queueLabel(`${fmt(state.m2, 1)} kg`, lx - 0.78, stackCenterY + 0.28, { color: PALETTE.amber });

      const gForce = state.m2 * CONST.g;
      const fScale = 0.028;
      lab.drawVector(lx, hookBottomY - weightH / (2 * lab.scale), 0, -clamp(gForce * fScale, 0.35, 1.55), {
        color: PALETTE.orange,
        label: 'G'
      });

      // Right force application point at +r1
      const rx = state.r1 * cosP;
      const ry = state.r1 * sinP;

      // Moment arm r1 vector along beam
      lab.drawVector(0, 0, rx, ry, { color: PALETTE.indigo, label: 'r₁', width: 2.5 });

      // Applied force direction: angle theta clockwise below the beam (+x' axis)
      const worldForceAngle = state.phi - deg2rad(state.theta);
      const fLen = clamp(state.F * fScale, 0.45, 2.1);
      const fx = Math.cos(worldForceAngle) * fLen;
      const fy = Math.sin(worldForceAngle) * fLen;

      // Perpendicular component F_perp (normal to beam, downward)
      const fPerpMag = state.F * Math.sin(deg2rad(state.theta));
      const fPerpLen = fLen * Math.sin(deg2rad(state.theta));
      const perpAngle = state.phi - Math.PI / 2;
      const fpx = Math.cos(perpAngle) * fPerpLen;
      const fpy = Math.sin(perpAngle) * fPerpLen;

      // Dashed projection line from F tip to F_perp tip
      if (fPerpMag > 0.5 && Math.abs(Math.cos(deg2rad(state.theta))) > 0.05) {
        const sTip = lab.toScreen(rx + fx, ry + fy);
        const sPerp = lab.toScreen(rx + fpx, ry + fpy);
        ctx.save();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sTip.x, sTip.y);
        ctx.lineTo(sPerp.x, sPerp.y);
        ctx.stroke();
        ctx.restore();
      }

      if (fPerpLen > 0.12) {
        lab.drawVector(rx, ry, fpx, fpy, { color: PALETTE.emerald, label: 'F_⊥' });
      }
      lab.drawVector(rx, ry, fx, fy, { color: PALETTE.red, label: 'F' });

      // Perpendicular lever arm dashed extension (d_perp = r1 * sin(theta))
      const sinTheta = Math.sin(deg2rad(state.theta));
      const cosTheta = Math.cos(deg2rad(state.theta));
      if (sinTheta > 0.08 && Math.abs(cosTheta) > 0.08) {
        const ux = Math.cos(worldForceAngle);
        const uy = Math.sin(worldForceAngle);
        const sProj = -(rx * ux + ry * uy);
        const qx = rx + sProj * ux;
        const qy = ry + sProj * uy;
        const pPivot = lab.toScreen(0, 0);
        const pForce = lab.toScreen(rx, ry);
        const pFoot = lab.toScreen(qx, qy);
        ctx.save();
        ctx.strokeStyle = c.axis;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pForce.x, pForce.y);
        ctx.lineTo(pFoot.x, pFoot.y);
        ctx.stroke();

        ctx.strokeStyle = PALETTE.indigo;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pPivot.x, pPivot.y);
        ctx.lineTo(pFoot.x, pFoot.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Right-angle corner mark at (qx, qy)
        const dP = Math.hypot(pPivot.x - pFoot.x, pPivot.y - pFoot.y);
        const dF = Math.hypot(pForce.x - pFoot.x, pForce.y - pFoot.y);
        if (dP > 10 && dF > 10) {
          const ax = (pPivot.x - pFoot.x) / dP * 7;
          const ay = (pPivot.y - pFoot.y) / dP * 7;
          const bx = (pForce.x - pFoot.x) / dF * 7;
          const by = (pForce.y - pFoot.y) / dF * 7;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pFoot.x + ax, pFoot.y + ay);
          ctx.lineTo(pFoot.x + ax + bx, pFoot.y + ay + by);
          ctx.lineTo(pFoot.x + bx, pFoot.y + by);
          ctx.stroke();
        }
        ctx.restore();
        const dPerpVal = state.r1 * sinTheta;
        lab.queueLabel(`d_⊥=${fmt(dPerpVal, 2)} m`, qx * 0.52, qy * 0.52 - 0.22, { color: PALETTE.indigo, size: 10 });
      }

      // Angle arc theta
      if (state.theta > 4 && state.theta < 176) {
        lab.drawAngleArc(rx, ry, 0.48, worldForceAngle, state.phi, 'θ', PALETTE.amber);
      }

      // Draggable handle for r1 along beam
      lab.registerHandle('r1_handle', rx, ry, (wx, wy) => {
        const proj = wx * cosP + wy * sinP;
        state.r1 = Math.round(clamp(proj, 0.4, 3.0) * 10) / 10;
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      // Equilibrium badge at top
      const { tauNet, stopped, balanced } = beamTorques(state);
      const statusText = stopped ? 'Mekanik sınır · Durdurucu devrede' : balanced
        ? 'Torklar dengede'
        : (tauNet > 0 ? '↺ Saat Yönü Tersi (+τ)' : '↻ Saat Yönü (−τ)');
      const statusColor = balanced ? PALETTE.emerald : PALETTE.amber;
      lab.queueLabel(statusText, 0, 1.85, { color: statusColor });

      // Bipolar analog net-torque gauge in upper-right corner
      lab.drawAnalogGauge(4.4, 1.8, 0.62, tauNet, 300, 'Στ', 'N·m', PALETTE.indigo, true);
    },
    measure(state) {
      const { fPerp, tau1, tau2, tauNet, stopped, balanced } = beamTorques(state);
      const stateLabel = stopped ? 'Durdurucuda' : balanced ? 'Dengede' : (tauNet > 0 ? 'Saat Yönü Tersi' : 'Saat Yönü');
      return {
        metrics: [
          { label: 'Dik Bileşen F_⊥', value: fmt(fPerp, 1), unit: 'N' },
          { label: 'Kuvvet Torku τ₁', value: fmt(tau1, 1), unit: 'N·m' },
          { label: 'Ağırlık Torku τ₂', value: fmt(tau2, 1), unit: 'N·m' },
          { label: 'Yüklerin Tork Toplamı Στ', value: fmt(tauNet, 1), unit: 'N·m' },
          { label: 'Durum', value: stateLabel, unit: '' }
        ],
        headers: ['r₁ (m)', 'F (N)', 'θ (°)', 'F_⊥ (N)', '|τ₁| (N·m)', 'Στ (N·m)'],
        row: [fmt(state.r1, 1), fmt(state.F, 1), fmt(state.theta, 0), fmt(fPerp, 1), fmt(Math.abs(tau1), 1), fmt(tauNet, 1)],
        plot: {
          title: 'Kuvvet Torku',
          xLabel: 'θ (°)',
          yLabel: 'Tork (N·m)',
          xMin: 0,
          xMax: 180,
          yMin: 0,
          yMax: Math.max(20, Math.ceil((state.r1 * state.F) / 20) * 20),
          color: PALETTE.indigo,
          curveFn: (deg) => state.r1 * state.F * Math.sin(deg2rad(deg)),
          point: { x: state.theta, y: Math.abs(tau1) }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.1.3 — İtme ve Çizgisel Momentumun Korunumu
  // =========================================================================
  {
    code: 'FİZ.12.1.3',
    photogateX: s => s.x1,
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'İtme ve Momentum Değişimi',
    skill: 'FBAB8 • Analiz ve Çıkarım',
    outcome: '1B esnek ve esnek olmayan çarpışmalarda itme-momentum ilişkisini ve toplam çizgisel momentumun korunumunu doğrular.',
    context: 'Sürtünmesiz hava rayında çarpışan iki araba, dış net kuvvet sıfır olduğundan çarpışma türü ne olursa olsun toplam momentumu korur.',
    steps: [
      'Tahmin Et: Tam esnek olmayan çarpışmada kinetik enerji azalırken toplam momentum da azalır mı? Temas süresi Δt uzarsa ortalama çarpışma kuvveti nasıl değişir?',
      'Gözle: Kütleleri, ilk hızları, esnekliği (e) ve temas süresini (Δt) değiştirerek momentum vektörlerini ve F–t itme grafiğinin altındaki alanı kıyasla.',
      'Açıkla: Dış net kuvvet sıfırken momentumun neden korunduğunu ve sabit itmede temas süresini artırmanın (tampon/hava yastığı) tepe kuvvetini nasıl düşürdüğünü açıkla.'
    ],
    misconception: 'Esnek olmayan çarpışmalarda kinetik enerji korunmaz; ancak dış net kuvvet sıfırsa toplam çizgisel momentum HER ZAMAN korunur.',
    boundary: 'Çarpışma süresince dış etkiler ihmal edilir. Kuvvet grafiği temas aralığını gösterir.',
    legend: [
      { color: PALETTE.blue, label: '1. Araba (p₁)' },
      { color: PALETTE.red, label: '2. Araba (p₂)' },
      { color: PALETTE.emerald, label: 'Toplam Momentum' },
      { color: PALETTE.amber, label: 'İtme Alanı (F–t)' }
    ],
    screens: [
      { id: 'basic', label: '1. Temel Keşif' },
      { id: 'advanced', label: '2. Gelişmiş / Karşılaştırma' }
    ],
    controls: [
      { id: 'm1', label: 'Kütle m₁', screen: 'basic', min: 0.5, max: 6.0, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 'v1i', label: 'İlk Hız v₁', screen: 'basic', min: -5.0, max: 6.0, step: 0.5, default: 4.0, unit: 'm/s' },
      { id: 'm2', label: 'Kütle m₂', screen: 'basic', min: 0.5, max: 6.0, step: 0.5, default: 2.0, unit: 'kg' },
      { id: 'v2i', label: 'İlk Hız v₂', screen: 'basic', min: -6.0, max: 5.0, step: 0.5, default: 0.0, unit: 'm/s' },
      { id: 'e', label: 'Esneklik', screen: 'advanced', min: 0.0, max: 1.0, step: 0.1, default: 1.0, unit: '' },
      { id: 'contactMs', label: 'Temas Süresi', screen: 'advanced', min: 10, max: 120, step: 5, default: 50, unit: 'ms', preserveOnFinish: true },
      {
        id: 'plotMode',
        label: 'Grafik',
        screen: 'advanced',
        type: 'select',
        default: 'energy',
        preserveOnFinish: true,
        options: [
          { value: 'energy', label: 'Enerji – Esneklik' },
          { value: 'impulse', label: 'Kuvvet – Zaman (F–t)' }
        ]
      }
    ],
    presets: [
      { label: 'Merkezi Esnek', targetScreen: 'basic', values: { m1: 2.0, v1i: 4.0, m2: 2.0, v2i: 0.0, e: 1.0, contactMs: 50, plotMode: 'energy' } },
      { label: 'Merkezi Esnek Olmayan', targetScreen: 'basic', values: { m1: 3.0, v1i: 4.0, m2: 1.0, v2i: 0.0, e: 0.0, contactMs: 50, plotMode: 'energy' } },
      { label: 'Karşıdan Merkezi Esnek', targetScreen: 'basic', values: { m1: 2.0, v1i: 3.5, m2: 4.0, v2i: -2.0, e: 1.0, contactMs: 50, plotMode: 'energy' } },
      { label: 'Uzun Temas', targetScreen: 'advanced', values: { m1: 3.0, v1i: 4.0, m2: 1.0, v2i: 0.0, e: 0.2, contactMs: 110, plotMode: 'impulse' } }
    ],
    probe: {
      question: 'Sürtünmesiz yatay düzlemde 2 kg kütleli araba 6 m/s hızla durgun 4 kg kütleli arabaya çarpıp kenetleniyor (e = 0). Ortak hız kaç m/s olur?',
      options: ['1 m/s', '2 m/s', '3 m/s', '4 m/s'],
      correct: 1,
      explanation: 'Çarpışma öncesinde toplam momentum 12 kg·m/s’dir; kenetlenme sonrası toplam kütle 6 kg olduğundan ortak hız 2 m/s olur.'
    },
    _resetCollision(state) {
      state.x1 = -3.0;
      state.x2 = 1.6;
      state.v1 = state.v1i;
      state.v2 = state.v2i;
      state.collided = false;
      state.finished = false;
      state.flash = 0;
      state.impulseJ = 0;
      state.pauseTimer = 0;
    },
    init(state) {
      this._resetCollision(state);
    },
    onControlChange(state, changedId) {
      if (changedId === 'plotMode' || changedId === 'contactMs') return;
      this._resetCollision(state);
    },
    update(state, dt) {
      const w1 = gliderLength(state.m1);
      const w2 = gliderLength(state.m2);
      const minDist = (w1 + w2) * 0.5;

      if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.5);

      // Advance both carts to the same instant, even when the end is reached mid-step.
      if (state.finished) return;
      const timeToEnd = (x, v) => v === 0 ? Infinity : (Math.sign(v) * 6.2 - x) / v;
      const advance = duration => {
        const end = Math.min(timeToEnd(state.x1, state.v1), timeToEnd(state.x2, state.v2));
        const elapsed = Math.max(0, Math.min(duration, end));
        state.x1 += state.v1 * elapsed;
        state.x2 += state.v2 * elapsed;
        if (end <= duration) state.finished = true;
      };

      const closingSpeed = state.v1 - state.v2;
      const gap = state.x2 - state.x1 - minDist;
      const contactTime = !state.collided && closingSpeed > 0 ? Math.max(0, gap / closingSpeed) : Infinity;
      const before = Math.min(dt, contactTime);
      advance(before);
      if (state.finished || contactTime > dt) return;

      const { m1, m2, e } = state;
      const impulse = (1 + e) * closingSpeed / (1 / m1 + 1 / m2);
      state.v1 -= impulse / m1;
      state.v2 += impulse / m2;
      state.impulseJ = impulse;
      state.collided = true;
      state.flash = 1;
      state.impactX = state.x1 + w1 * 0.5;
      advance(dt - before);
    },
    render2D(lab, state) {
      lab.setView(0, 0.5, 13.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      // Heavy laboratory bench underneath
      lab.drawLabBench(-1.25, -7.0, 7.0, { thickness: 0.38, ticks: false });

      // Machined adjustable leveling legs supporting the air-track
      [-4.6, 4.6].forEach((lx) => {
        const t = lab.toScreen(lx, -0.5);
        const b = lab.toScreen(lx, -1.25);
        ctx.save();
        const legGrad = ctx.createLinearGradient(t.x - 8, 0, t.x + 8, 0);
        legGrad.addColorStop(0, '#334155');
        legGrad.addColorStop(0.5, '#94a3b8');
        legGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = legGrad;
        ctx.fillRect(t.x - 6, t.y + 12, 12, b.y - t.y - 12);
        // Rubber leveling foot
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(b.x - 14, b.y - 6, 28, 6, [3, 3, 0, 0]);
        ctx.fill();
        ctx.restore();
      });

      // Anodized extruded aluminum air-track rail
      const trL = lab.toScreen(-6.2, -0.5);
      const trR = lab.toScreen(6.2, -0.5);
      const railH = Math.max(16, 0.32 * lab.scale);
      ctx.save();
      const railGrad = ctx.createLinearGradient(0, trL.y, 0, trL.y + railH);
      railGrad.addColorStop(0, '#e2e8f0');
      railGrad.addColorStop(0.22, '#94a3b8');
      railGrad.addColorStop(0.65, '#475569');
      railGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = railGrad;
      ctx.beginPath();
      ctx.roundRect(trL.x, trL.y, trR.x - trL.x, railH, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Metric ruler ticks along air-track rail
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1;
      for (let wx = -6.0; wx <= 6.0 + 1e-6; wx += 0.5) {
        const tp = lab.toScreen(wx, -0.5);
        const isMajor = Math.abs(wx - Math.round(wx)) < 0.01;
        ctx.beginPath();
        ctx.moveTo(tp.x, trL.y + 1);
        ctx.lineTo(tp.x, trL.y + (isMajor ? 8 : 5));
        ctx.stroke();
      }

      // Glowing cyan air-cushion micro-jets along the rail
      for (let wx = -5.8; wx <= 5.8 + 1e-6; wx += 0.55) {
        const hp = lab.toScreen(wx, -0.5);
        ctx.fillStyle = PALETTE.cyan;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(hp.x, trL.y + railH * 0.58, 1.8, 0, Math.PI * 2);
        ctx.fill();
        // Subtle upward air-jet micro-plume
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(hp.x, trL.y);
        ctx.lineTo(hp.x, trL.y - 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Rubber end-bumpers on air track
      [-6.15, 6.15].forEach((bx) => {
        const bp = lab.toScreen(bx, -0.5);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bp.x - 5, bp.y - 16, 10, 18, 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      const w1 = gliderLength(state.m1);
      const w2 = gliderLength(state.m2);

      // Brushed-metal air-track glider renderer
      const drawAirGlider = (wx, wWorld, accent, label, facingRight) => {
        const p = lab.toScreen(wx, -0.5);
        const pw = wWorld * lab.scale;
        const ph = 0.62 * lab.scale;
        const hoverPx = 4; // floating on air cushion!
        const yBot = p.y - hoverPx;
        const yTop = yBot - ph;

        ctx.save();
        // Glowing cyan air-cushion layer beneath glider
        const airGrad = ctx.createLinearGradient(0, p.y - hoverPx - 2, 0, p.y + 2);
        airGrad.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
        airGrad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
        ctx.fillStyle = airGrad;
        ctx.fillRect(p.x - pw * 0.46, p.y - hoverPx - 1, pw * 0.92, hoverPx + 2);

        // Photorealistic anodized air-track glider sprite with procedural fallback
        const gliderSprite = facingRight ? 'air_glider_blue' : 'air_glider_red';
        const gliderDrawn = drawSimSprite(ctx, gliderSprite, p.x, yBot + 1, pw * 1.12, {
          anchorY: 'bottom',
          maxH: ph * 1.95,
          shadow: true,
          shadowBlur: 10,
          shadowOffsetY: 4
        });

        if (!gliderDrawn) {
          // Trapezoidal anodized brushed-metal glider chassis
          ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;
          const bodyGrad = ctx.createLinearGradient(p.x - pw / 2, yTop, p.x + pw / 2, yBot);
          bodyGrad.addColorStop(0, accent);
          bodyGrad.addColorStop(0.45, lab._shadeColor(accent, -10));
          bodyGrad.addColorStop(1, lab._shadeColor(accent, -34));
          ctx.fillStyle = bodyGrad;
          ctx.beginPath();
          ctx.moveTo(p.x - pw * 0.5, yBot);
          ctx.lineTo(p.x - pw * 0.42, yTop);
          ctx.lineTo(p.x + pw * 0.42, yTop);
          ctx.lineTo(p.x + pw * 0.5, yBot);
          ctx.closePath();
          ctx.fill();
          ctx.shadowColor = 'transparent';

          // Brushed steel specular bevel along top edge
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.beginPath();
          ctx.moveTo(p.x - pw * 0.41, yTop + 1);
          ctx.lineTo(p.x + pw * 0.41, yTop + 1);
          ctx.lineTo(p.x + pw * 0.43, yTop + ph * 0.22);
          ctx.lineTo(p.x - pw * 0.43, yTop + ph * 0.22);
          ctx.closePath();
          ctx.fill();

          // Chassis outline
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x - pw * 0.5, yBot);
          ctx.lineTo(p.x - pw * 0.42, yTop);
          ctx.lineTo(p.x + pw * 0.42, yTop);
          ctx.lineTo(p.x + pw * 0.5, yBot);
          ctx.closePath();
          ctx.stroke();

          // Top photogate fin flag
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(p.x - 2, yTop - 9, 4, 9);

          // Front bumper (spring-steel loop when e >= 0.5, velcro/inelastic pad when e < 0.5)
          const dir = facingRight ? 1 : -1;
          const bx = p.x + dir * pw * 0.5;
          const by = yBot - ph * 0.42;
          if (state.e >= 0.5) {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            const radius = Math.min(6, ph * 0.39);
            ctx.arc(bx - dir * (radius + ctx.lineWidth / 2), by, radius, facingRight ? -Math.PI * 0.5 : Math.PI * 0.5, facingRight ? Math.PI * 0.5 : Math.PI * 1.5);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(bx - (facingRight ? 0 : 4), by - 6, 4, 12);
          }
        } else if (state.e < 0.5) {
          // Amber inelastic velcro pad indicator when e < 0.5
          const dir = facingRight ? 1 : -1;
          const bx = p.x + dir * pw * 0.52;
          const by = yBot - ph * 0.38;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(bx - (facingRight ? 0 : 5), by - 6, 5, 12);
        }

        // Etched mass label (high-contrast pill when drawn over sprite)
        ctx.font = '700 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (pw < 46) {
          lab.queueLabel(label, wx, -0.5 - 0.9, { color: accent, size: 10 });
        } else {
          const ly = yBot - ph * 0.34;
          if (gliderDrawn) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            const bw = Math.min(pw * 0.74, 68);
            ctx.beginPath();
            ctx.roundRect(p.x - bw * 0.5, ly - 8, bw, 16, 4);
            ctx.fill();
          }
          ctx.fillStyle = '#ffffff';
          drawRichCtxText(ctx, label, p.x, ly, pw * 0.72);
        }
        ctx.restore();
      };

      drawAirGlider(state.x1, w1, PALETTE.blue, `m₁ = ${fmt(state.m1, 1)} kg`, true);
      drawAirGlider(state.x2, w2, PALETTE.red, `m₂ = ${fmt(state.m2, 1)} kg`, false);

      // Moving Center-of-Mass (KM) crosshair marker traveling at constant v_cm
      const mSum = state.m1 + state.m2;
      const xCM = (state.m1 * state.x1 + state.m2 * state.x2) / mSum;
      const vCM = (state.m1 * state.v1 + state.m2 * state.v2) / mSum;
      const cmTop = lab.toScreen(xCM, 0.36);
      const cmBot = lab.toScreen(xCM, -0.5);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cmTop.x, cmTop.y);
      ctx.lineTo(cmBot.x, cmBot.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const cmPt = lab.toScreen(xCM, -0.18);
      ctx.fillStyle = PALETTE.amber;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cmPt.x, cmPt.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cmPt.x - 4, cmPt.y); ctx.lineTo(cmPt.x + 4, cmPt.y);
      ctx.moveTo(cmPt.x, cmPt.y - 4); ctx.lineTo(cmPt.x, cmPt.y + 4);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`KM (${fmt(vCM, 1)} m/s)`, xCM, lab.width < 520 ? 1.15 : 0.44, { color: PALETTE.amber, size: 9.5 });

      // Multi-layered collision impact shockwave rings + radial burst
      if (state.flash > 0.04) {
        const ip = lab.toScreen(state.impactX || 0, -0.15);
        const prog = 1 - state.flash;
        ctx.save();
        // Outer expanding shockwave ring
        ctx.strokeStyle = PALETTE.amber;
        ctx.globalAlpha = state.flash * 0.85;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(ip.x, ip.y, prog * 58 + 10, 0, Math.PI * 2);
        ctx.stroke();

        // Secondary inner cyan energy ring
        ctx.strokeStyle = '#fef08a';
        ctx.globalAlpha = state.flash * 0.95;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(ip.x, ip.y, prog * 34 + 5, 0, Math.PI * 2);
        ctx.stroke();

        // Radial impact spark lines
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = state.flash * 0.75;
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4 + 0.2;
          const r1 = 8 + prog * 18;
          const r2 = 18 + prog * 44;
          ctx.beginPath();
          ctx.moveTo(ip.x + Math.cos(ang) * r1, ip.y + Math.sin(ang) * r1);
          ctx.lineTo(ip.x + Math.cos(ang) * r2, ip.y + Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Momentum vectors directly above gliders
      const p1 = state.m1 * state.v1;
      const p2 = state.m2 * state.v2;
      const pTot = p1 + p2;
      const pScale = 0.14;

      if (Math.abs(p1) > 0.05) {
        lab.drawVector(state.x1, 0.55, clamp(p1 * pScale, -2.6, 2.6), 0, {
          color: PALETTE.blue,
          label: 'p₁'
        });
      }
      if (Math.abs(p2) > 0.05) {
        lab.drawVector(state.x2, 0.55, clamp(p2 * pScale, -2.6, 2.6), 0, {
          color: PALETTE.red,
          label: 'p₂'
        });
      }

      // Top-left Momentum Conservation Vector Panel
      const panelY = 2.25;
      const originX = -2.45;
      const pTL = lab.toScreen(-5.95, panelY + 0.98);
      const pBR = lab.toScreen(1.05, panelY - 0.68);
      const pW = Math.max(20, pBR.x - pTL.x);
      const pH = Math.max(20, pBR.y - pTL.y);
      ctx.save();
      const darkHud = lab.isDark;
      const panelGrad = ctx.createLinearGradient(pTL.x, pTL.y, pTL.x, pBR.y);
      panelGrad.addColorStop(0, darkHud ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)');
      panelGrad.addColorStop(1, darkHud ? 'rgba(30, 41, 59, 0.88)' : 'rgba(241, 245, 249, 0.95)');
      ctx.fillStyle = panelGrad;
      ctx.strokeStyle = darkHud ? 'rgba(56, 189, 248, 0.32)' : '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pW, pH, 10);
      ctx.fill();
      ctx.stroke();

      const zTop = lab.toScreen(originX, panelY + 0.72);
      const zBot = lab.toScreen(originX, panelY - 0.56);
      ctx.strokeStyle = darkHud ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.38)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(zTop.x, zTop.y);
      ctx.lineTo(zBot.x, zBot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = darkHud ? '#cbd5e1' : '#334155';
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(pW > 260 ? 'MOMENTUM KORUNUMU (kg·m/s)' : (pW > 165 ? 'MOMENTUM (kg·m/s)' : 'MOMENTUM'), pTL.x + 10, pTL.y + 12);
      ctx.textAlign = 'right';
      ctx.fillStyle = darkHud ? '#34d399' : '#047857';
      ctx.fillText(`Σp = ${fmt(pTot, 1)}`, pBR.x - 10, pTL.y + 12);
      ctx.restore();

      const barScale = 0.088;
      const tightPanel = pH < 64;
      const yB1 = panelY + (tightPanel ? 0.22 : 0.52);
      const yB2 = panelY + (tightPanel ? -0.11 : 0.12);
      const yBT = panelY + (tightPanel ? -0.44 : -0.30);
      lab.drawVector(originX, yB1, clamp(p1 * barScale, -2.95, 2.95), 0, { color: PALETTE.blue, label: tightPanel ? '' : 'p₁' });
      lab.drawVector(originX, yB2, clamp(p2 * barScale, -2.95, 2.95), 0, { color: PALETTE.red, label: tightPanel ? '' : 'p₂' });
      lab.drawVector(originX, yBT, clamp(pTot * barScale, -2.95, 2.95), 0, {
        color: PALETTE.emerald,
        label: tightPanel ? '' : 'P_top',
        width: 3.4
      });
      if (tightPanel) {
        ctx.save();
        ctx.font = '700 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#93c5fd';
        drawRichCtxText(ctx, 'p₁', pTL.x + 8, lab.toScreen(originX, yB1).y);
        ctx.fillStyle = '#fca5a5';
        drawRichCtxText(ctx, 'p₂', pTL.x + 8, lab.toScreen(originX, yB2).y);
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('Σp', pTL.x + 8, lab.toScreen(originX, yBT).y);
        ctx.restore();
      }

      // Top-right Live F–t Impulse Graph Card (half-sine pulse conserving Area = |J| = |Δp|)
      const dtMs = clamp(state.contactMs || 50, 10, 120);
      const dtS = dtMs / 1000;
      const closing = Math.max(0, state.v1i - state.v2i);
      const jMag = state.collided ? Math.abs(state.impulseJ) : 0;
      const fAvg = jMag / dtS;
      const fMax = (Math.PI / 2) * fAvg;
      const iTL = lab.toScreen(1.35, panelY + 0.98);
      const iBR = lab.toScreen(5.95, panelY - 0.68);
      const iW = Math.max(20, iBR.x - iTL.x);
      const iH = Math.max(20, iBR.y - iTL.y);

      ctx.save();
      const darkImp = lab.isDark;
      const impGrad = ctx.createLinearGradient(iTL.x, iTL.y, iTL.x, iBR.y);
      impGrad.addColorStop(0, darkImp ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)');
      impGrad.addColorStop(1, darkImp ? 'rgba(30, 41, 59, 0.88)' : 'rgba(241, 245, 249, 0.95)');
      ctx.fillStyle = impGrad;
      ctx.strokeStyle = state.collided ? 'rgba(245, 158, 11, 0.58)' : (darkImp ? 'rgba(148, 163, 184, 0.30)' : '#cbd5e1');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(iTL.x, iTL.y, iW, iH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = darkImp ? '#cbd5e1' : '#334155';
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(iW > 200 ? 'F–t İTME GRAFİĞİ' : (iW > 145 ? 'F–t İTME' : 'F–t'), iTL.x + 10, iTL.y + 12);
      ctx.textAlign = 'right';
      ctx.fillStyle = state.collided ? (darkImp ? '#fbbf24' : '#b45309') : (darkImp ? '#7dd3fc' : '#0369a1');
      ctx.fillText(iW > 120 ? `|J| = ${fmt(jMag, 1)} N·s` : `|J|=${fmt(jMag, 1)}`, iBR.x - 10, iTL.y + 12);

      const gx0 = iTL.x + 14;
      const gy0 = iBR.y - 16;
      const gw = Math.max(10, iBR.x - gx0 - 12);
      const gh = Math.max(10, gy0 - (iTL.y + 22));

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 - gh);
      ctx.lineTo(gx0, gy0);
      ctx.lineTo(gx0 + gw, gy0);
      ctx.stroke();

      // Keep vertical reference scale anchored to 30 ms pulse so stretching Δt visibly lowers peak force
      const refMax = Math.max(80, (Math.PI / 2) * (jMag / 0.03) * 1.12, fMax * 1.12);
      const pulseW = (dtMs / 120) * gw;
      const strokeCol = state.collided ? PALETTE.amber : 'rgba(56, 189, 248, 0.72)';
      const fillCol = state.collided ? 'rgba(245, 158, 11, 0.30)' : 'rgba(56, 189, 248, 0.14)';

      if (jMag > 1e-4) {
        ctx.beginPath();
        ctx.moveTo(gx0, gy0);
        for (let s = 0; s <= 40; s++) {
          const u = s / 40;
          const px = gx0 + u * pulseW;
          const py = gy0 - (fMax * Math.sin(Math.PI * u) / refMax) * gh;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(gx0 + pulseW, gy0);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();

        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const u = s / 40;
          const px = gx0 + u * pulseW;
          const py = gy0 - (fMax * Math.sin(Math.PI * u) / refMax) * gh;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Average force F_ort horizontal dashed reference line across Δt
        const yAvg = gy0 - (fAvg / refMax) * gh;
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(gx0, yAvg);
        ctx.lineTo(gx0 + pulseW, yAvg);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = darkImp ? '#cbd5e1' : '#334155';
      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      const dtLbl = gw < 120 ? `Δt=${fmt(dtMs, 0)}ms` : `Δt=${fmt(dtMs, 0)} ms`;
      ctx.fillText(dtLbl, gx0, iBR.y - 5);
      ctx.textAlign = 'right';
      ctx.fillStyle = darkImp ? '#7dd3fc' : '#0369a1';
      const fLbl = !state.collided
        ? (closing > 0 ? (gw >= 145 ? 'Temas bekleniyor' : 'Bekleniyor') : (gw >= 120 ? 'Çarpışma yok' : 'Temas yok'))
        : (gw >= 195
          ? `F_ort=${fmt(fAvg, 0)} N · F_maks=${fmt(fMax, 0)} N`
          : (gw >= 120 ? `F_ort=${fmt(fAvg, 0)} N` : `Fm=${fmt(fMax, 0)}N`));
      const dtPad = gw < 120 ? 44 : 52;
      ctx.fillText(fLbl, gx0 + gw, iBR.y - 5, Math.max(10, gw - dtPad));
      ctx.restore();

      const regimeLbl = state.e >= 0.99
        ? 'Merkezi Esnek • Momentum ve Eₖ Korundu'
        : (state.e <= 0.01 ? 'Merkezi Esnek Olmayan • Kenetlenme' : 'Kısmi Esnek Olmayan • Momentum Korundu');
      const phaseLbl = state.collided ? regimeLbl : 'Çarpışma Öncesi';
      lab.queueLabel(phaseLbl, 0, 3.45, { color: state.collided ? PALETTE.emerald : c.textMuted });

      if (!lab._activeHandle) {
        state._dragX1 = state.x1;
        state._dragX2 = state.x2;
      }
      const anchorX1 = state._dragX1 ?? -3.0;
      const anchorX2 = state._dragX2 ?? 1.6;
      const resetAfterDrag = () => {
        state.x1 = -3.0;
        state.x2 = 1.6;
        state.v1 = state.v1i;
        state.v2 = state.v2i;
        state.collided = false;
        state.finished = false;
        state.flash = 0;
        state.impulseJ = 0;
        state.pauseTimer = 0;
        state.syncUI?.();
      };
      const vHandleScale = 0.42;
      lab.registerHandle(
        'vel_v1',
        state.x1 + clamp(state.v1i * vHandleScale, -2.5, 2.5),
        0.55,
        (wx) => {
          state.v1i = clamp(Math.round(((wx - anchorX1) / vHandleScale) * 2) / 2, -5.0, 6.0);
          resetAfterDrag();
        },
        { radius: 17, color: PALETTE.blue, hint: 'İlk hız v₁' }
      );
      lab.registerHandle(
        'vel_v2',
        state.x2 + clamp(state.v2i * vHandleScale, -2.5, 2.5),
        0.55,
        (wx) => {
          state.v2i = clamp(Math.round(((wx - anchorX2) / vHandleScale) * 2) / 2, -6.0, 5.0);
          resetAfterDrag();
        },
        { radius: 17, color: PALETTE.red, hint: 'İlk hız v₂' }
      );
    },
    measure(state) {
      const m1 = state.m1, m2 = state.m2, e = state.e;
      const p1 = m1 * state.v1;
      const p2 = m2 * state.v2;
      const pTot = p1 + p2;
      const ekInit = 0.5 * m1 * state.v1i * state.v1i + 0.5 * m2 * state.v2i * state.v2i;
      const ekNow = 0.5 * m1 * state.v1 * state.v1 + 0.5 * m2 * state.v2 * state.v2;
      const dtMs = clamp(state.contactMs || 50, 10, 120);
      const dtS = dtMs / 1000;
      const closing = Math.max(0, state.v1i - state.v2i);
      const jExpected = closing > 0 ? (1 + e) * closing / (1 / m1 + 1 / m2) : 0;
      const jLive = state.collided ? Math.abs(state.impulseJ) : 0;
      const fAvgLive = jLive / dtS;
      const fAvg = (state.collided ? jLive : jExpected) / dtS;
      const fMax = (Math.PI / 2) * fAvg;

      // Analytical post-collision KE as a function of e (only if carts actually approach and collide)
      const ekPost = (eVal) => {
        if (state.v1i <= state.v2i) return ekInit;
        const dv = state.v1i - state.v2i;
        const loss = 0.5 * ((m1 * m2) / (m1 + m2)) * (1 - eVal * eVal) * dv * dv;
        return Math.max(0, ekInit - loss);
      };

      const plot = state.plotMode === 'impulse'
        ? {
            title: 'Kuvvet – Zaman İtme Grafiği',
            xLabel: 't (ms)',
            yLabel: 'Kuvvet (N)',
            xMin: 0,
            xMax: 120,
            yMin: 0,
            yMax: Math.max(50, Math.ceil((fMax * 1.18) / 50) * 50),
            color: PALETTE.amber,
            primaryLabel: 'F(t) Darbe',
            curveFn: (tMs) => (tMs >= 0 && tMs <= dtMs ? fMax * Math.sin(Math.PI * tMs / dtMs) : 0),
            secondaryLabel: 'F_ort',
            secondaryFn: (tMs) => (tMs >= 0 && tMs <= dtMs ? fAvg : 0),
            secondaryColor: PALETTE.cyan,
            point: { x: dtMs * 0.5, y: fMax }
          }
        : {
            title: 'Çarpışma Sonrası Enerji',
            xLabel: 'Esneklik (e)',
            yLabel: 'Kinetik enerji (J)',
            xMin: 0,
            xMax: 1,
            yMin: 0,
            yMax: Math.max(10, Math.ceil(ekInit / 10) * 10),
            color: PALETTE.emerald,
            curveFn: (ev) => ekPost(ev),
            point: { x: e, y: ekPost(e) }
          };

      return {
        metrics: [
          { label: '1. Momentum', value: fmt(p1, 1), unit: 'kg·m/s' },
          { label: '2. Momentum', value: fmt(p2, 1), unit: 'kg·m/s' },
          { label: 'Toplam Momentum', value: fmt(pTot, 1), unit: 'kg·m/s' },
          { label: 'İtme', value: fmt(jLive, 1), unit: 'N·s' },
          { label: 'Kinetik Enerji', value: fmt(ekNow, 1), unit: 'J', energyKind: 'ek', joules: ekNow },
          { label: 'Ort. İtme Kuvveti', value: fmt(fAvgLive, 0), unit: 'N' }
        ],
        headers: ['e', 'v₁ (m/s)', 'v₂ (m/s)', 'P_top (kg·m/s)', '|J| (N·s)', 'Eₖ (J)'],
        row: [fmt(e, 1), fmt(state.v1, 2), fmt(state.v2, 2), fmt(pTot, 2), fmt(Math.abs(state.impulseJ), 2), fmt(ekNow, 2)],
        plot
      };
    }
  },

  // =========================================================================
  // FİZ.12.1.6 — 3B Açısal Momentumun Korunumu (3D WebGL)
  // =========================================================================
  {
    code: 'FİZ.12.1.6',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '3d',
    title: 'Açısal Momentumun Korunumu',
    skill: 'FBAB9 • Modelleme',
    outcome: 'Dış torkun sıfır olduğu bir sistemde kütlelerin dönme eksenine uzaklığı değiştirildiğinde eylemsizlik momenti, açısal hız ve dönme kinetik enerjisinin nasıl değiştiğini analiz eder.',
    context: 'Buz patencisi veya döner taburedeki bir kişi kollarını gövdesine yaklaştırdığında dış tork sıfır kaldığından açısal momentum korunur ve dönüş hızlanır.',
    steps: [
      'Tahmin Et: Serbest dönen platformda kütleler dönme eksenine yaklaştırıldığında platform yavaşlar mı, hızlanır mı? Dönme kinetik enerjisi nasıl değişir?',
      'Gözle: Yarıçap r’yi küçültürken veya "Otomatik Çek–Aç" modunu açarak L (sabit), I (eylemsizlik momenti), ω (açısal hız) ve E_dönme çubuklarını karşılaştır.',
      'Açıkla: İç çekme kuvveti (F_iç) dönme ekseninden geçtiği için neden dış tork üretmediğini, buna rağmen iş yaparak dönme kinetik enerjisini nasıl artırdığını açıkla.'
    ],
    misconception: 'Kütle eksene yaklaşınca platformun yavaşlayacağı veya dönme kinetik enerjisinin de sabit kalacağı sanılabilir. Dış tork sıfırken açısal momentum (L = I·ω) korunur; ancak I küçüldükçe ω artar ve iç kuvvetin yaptığı iş nedeniyle dönme kinetik enerjisi (E = L² / 2I) artar.',
    boundary: 'Yatak sürtünmesi ve hava direnci ihmal edilir (τ_dış = 0). Platform gövdesinin eylemsizlik momenti I₀ = 0,80 kg·m² alınır; toplam eylemsizlik momenti I = I₀ + 2mr² ile hesaplanır.',
    legend: [
      { color: PALETTE.indigo, label: 'Açısal Momentum (L)' },
      { color: PALETTE.orange, label: 'Açısal Hız (ω)' },
      { color: PALETTE.emerald, label: 'Teğetsel Hız (v)' },
      { color: PALETTE.cyan, label: 'İç Çekme Kuvveti (F_iç)' }
    ],
    controls: [
      { id: 'r', label: 'Yarıçap (r)', min: 0.35, max: 2.0, step: 0.05, default: 1.5, unit: 'm' },
      { id: 'm', label: 'Kütle (m)', min: 0.5, max: 3.0, step: 0.1, default: 1.5, unit: 'kg' },
      {
        id: 'L',
        label: 'Açısal Momentum (L)',
        type: 'select',
        default: 8,
        options: [
          { value: 8, label: 'Normal dönüş (8 kg·m²/s)' },
          { value: 14, label: 'Hızlı dönüş (14 kg·m²/s)' },
          { value: 20, label: 'Çok hızlı dönüş (20 kg·m²/s)' }
        ]
      },
      {
        id: 'apparatus',
        label: 'Düzenek Görünümü',
        type: 'select',
        default: 'platform',
        options: [
          { value: 'platform', label: 'Döner Deney Platformu' },
          { value: 'skater', label: 'Döner Tabure (Patenci)' }
        ]
      },
      {
        id: 'motionMode',
        label: 'Kol / Yarıçap Hareketi',
        type: 'select',
        default: 'manual',
        options: [
          { value: 'manual', label: 'Elle Ayarla' },
          { value: 'auto', label: 'Otomatik Çek–Aç' }
        ]
      }
    ],
    presets: [
      { label: 'Kollar Açık (Yavaş)', values: { r: 1.9, m: 1.5, L: 8, motionMode: 'manual' } },
      { label: 'Kollar Kapalı (Hızlı)', values: { r: 0.45, m: 1.5, L: 8, motionMode: 'manual' } },
      { label: 'Otomatik Çek–Aç', values: { r: 1.5, m: 1.5, L: 8, motionMode: 'auto' } },
      { label: 'Patenci Modeli', values: { r: 1.5, m: 1.5, L: 8, apparatus: 'skater', motionMode: 'auto' } },
      { label: 'Yüksek Açısal Momentum', values: { r: 1.0, m: 2.5, L: 14, motionMode: 'manual' } }
    ],
    probe: {
      question: 'Sürtünmesiz döner taburede kolları açık dönen bir öğrenci kollarını gövdesine yaklaştırdığında eylemsizlik momenti (I), açısal hız (ω) ve açısal momentum (L) nasıl değişir?',
      options: [
        'I azalır, ω artar, L sabit kalır.',
        'I artar, ω azalır, L sabit kalır.',
        'I azalır, ω azalır, L azalır.',
        'I sabit kalır, ω artar, L artar.'
      ],
      correct: 0,
      explanation: 'Dış tork sıfır olduğundan açısal momentum L = I·ω korunur. Kollar eksene yaklaştıkça I = I₀ + 2mr² azalır; çarpımın sabit kalması için açısal hız ω artar.'
    },
    init(state) {
      state.theta = 0;
      state.autoPhase = 0;
      state._prevR = state?.r ?? 1.5;
      state._rVel = 0;
      state._uiSyncTimer = 0;
    },
    onControlChange(state, changedId) {
      if (changedId === 'r' && state.motionMode === 'auto') {
        state.motionMode = 'manual';
      }
      if (changedId === 'motionMode' && state.motionMode === 'auto') {
        const curR = clamp(state?.r ?? 1.5, 0.45, 1.85);
        const u = clamp((curR - 0.45) / (1.85 - 0.45), 0, 1);
        state.autoPhase = Math.acos(clamp(u * 2 - 1, -1, 1));
      }
    },
    update(state, dt) {
      const safeDt = clamp(dt || 0, 0, 0.05);
      const prevR = state._prevR ?? (state?.r ?? 1.5);
      if (state.motionMode === 'auto') {
        state.autoPhase = (state.autoPhase || 0) + safeDt * 0.85;
        // Smooth cosine oscillation with gentle dwell near open (1.85 m) and closed (0.45 m)
        const c = Math.cos(state.autoPhase);
        const shaped = Math.sign(c) * Math.pow(Math.abs(c), 0.78);
        const targetR = 0.45 + 0.5 * (1 + shaped) * (1.85 - 0.45);
        state.r = Math.round(targetR * 100) / 100;
        state._uiSyncTimer = (state._uiSyncTimer || 0) + safeDt;
        if (state._uiSyncTimer >= 0.08) {
          state._uiSyncTimer = 0;
          if (state.syncUI) state.syncUI();
        }
      }
      const r = state?.r ?? 1.5;
      state._rVel = safeDt > 1e-4 ? (r - prevR) / safeDt : 0;
      state._prevR = r;

      const I0 = 0.8;
      const L = Number(state.L) || 8;
      const I = I0 + 2 * state.m * r * r;
      const omega = L / I;
      state.theta = (state.theta || 0) + omega * safeDt;
    },
    render2D(lab, state) {
      lab.setView(0.45, 0, 10.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const dark = lab.isDark;
      const I0 = 0.8;
      const r = state?.r ?? 1.5;
      const L = Number(state.L) || 8;
      const I = I0 + 2 * state.m * r * r;
      const omega = L / I;
      const eRot = 0.5 * I * omega * omega;
      const theta = state.theta || 0;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const isSkater = state.apparatus === 'skater';

      const cx = -1.55;
      const cy = 0;
      const cp = lab.toScreen(cx, cy);
      const R = 2.25 * lab.scale;
      const rOrbPx = r * lab.scale;

      // Grounded laboratory surface (walnut bench for rotary apparatus, classroom floor mat for stool)
      const matTL = lab.toScreen(-4.55, 2.72);
      const matBR = lab.toScreen(1.42, -2.72);
      const matW = matBR.x - matTL.x;
      const matH = matBR.y - matTL.y;
      ctx.save();
      if (!isSkater) {
        const woodG = ctx.createLinearGradient(matTL.x, matTL.y, matBR.x, matBR.y);
        woodG.addColorStop(0, dark ? '#2a221c' : '#d6c2a8');
        woodG.addColorStop(0.5, dark ? '#231c17' : '#ccb497');
        woodG.addColorStop(1, dark ? '#1b1612' : '#bfa383');
        ctx.fillStyle = woodG;
        ctx.beginPath();
        ctx.roundRect(matTL.x, matTL.y, matW, matH, 12);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(92, 64, 40, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle horizontal wood grain lines on benchtop
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(matTL.x, matTL.y, matW, matH, 12);
        ctx.clip();
        ctx.strokeStyle = dark ? 'rgba(255, 235, 205, 0.035)' : 'rgba(92, 58, 28, 0.07)';
        ctx.lineWidth = 1;
        for (let gy = matTL.y + 10; gy < matBR.y; gy += 14) {
          ctx.beginPath();
          ctx.moveTo(matTL.x, gy);
          ctx.bezierCurveTo(matTL.x + matW * 0.33, gy + 2.5, matTL.x + matW * 0.66, gy - 2.5, matBR.x, gy);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        const floorG = ctx.createRadialGradient(cp.x, cp.y, R * 0.15, cp.x, cp.y, R * 1.35);
        floorG.addColorStop(0, dark ? '#1e293b' : '#e2e8f0');
        floorG.addColorStop(1, dark ? '#0f172a' : '#cbd5e1');
        ctx.fillStyle = floorG;
        ctx.beginPath();
        ctx.roundRect(matTL.x, matTL.y, matW, matH, 12);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Faint engraved metric radius reference rings (0.5 m – 2.0 m) on bench/floor mat
      [0.5, 1.0, 1.5, 2.0].forEach((rm) => {
        const rPx = rm * lab.scale;
        ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.13)' : 'rgba(30, 41, 59, 0.16)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        if (rm === 2.0) {
          ctx.fillStyle = dark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.55)';
          ctx.font = '600 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(`${fmt(rm, 1)} m`, cp.x, cp.y + rPx + 2);
        }
      });
      ctx.setLineDash([]);

      // Speed-proportional subtle motion-blur arcs at current radius r
      const trailSpan = clamp(omega * 0.12, 0.2, 1.45);
      [-1, 1].forEach((side) => {
        const baseA = side > 0 ? -theta : -theta + Math.PI;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, rOrbPx, baseA, baseA + trailSpan);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Right benchtop digital tachometer & telemetry cabinet bounds (needed for BNC cable endpoint)
      const pTL = lab.toScreen(1.58, 2.55);
      const pBR = lab.toScreen(5.32, -2.55);
      const pw = pBR.x - pTL.x;
      const ph = pBR.y - pTL.y;

      if (!isSkater) {
        // === MODE A: Top-Down PASCO/Leybold Tabletop Rotary Apparatus ===
        // Soft contact shadow under tripod A-base
        const shGrad = ctx.createRadialGradient(cp.x + 5, cp.y + 6, R * 0.18, cp.x + 5, cp.y + 6, R * 0.85);
        shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
        shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(cp.x + 5, cp.y + 6, R * 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Stationary 3-legged cast-iron tripod A-base with knurled brass leveling feet
        const legLen = 1.28 * lab.scale;
        [90, 210, 330].forEach((deg) => {
          const a = deg2rad(deg);
          ctx.save();
          ctx.translate(cp.x, cp.y);
          ctx.rotate(-a);
          // Cast-iron tapered leg
          const lg = ctx.createLinearGradient(0, -10, 0, 10);
          lg.addColorStop(0, '#475569');
          lg.addColorStop(0.5, '#1e293b');
          lg.addColorStop(1, '#0f172a');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(legLen, -6.5);
          ctx.lineTo(legLen, 6.5);
          ctx.lineTo(0, 10);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Knurled brass leveling foot at tip
          const fg = ctx.createRadialGradient(legLen - 2, -2, 1, legLen, 0, 9.5);
          fg.addColorStop(0, '#fde68a');
          fg.addColorStop(0.55, '#b45309');
          fg.addColorStop(1, '#451a03');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(legLen, 0, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();
        });

        // Stationary cast-iron central bearing boss
        const bossR = 0.36 * lab.scale;
        const bossG = ctx.createRadialGradient(cp.x - 4, cp.y - 4, 2, cp.x, cp.y, bossR);
        bossG.addColorStop(0, '#64748b');
        bossG.addColorStop(0.65, '#334155');
        bossG.addColorStop(1, '#0f172a');
        ctx.fillStyle = bossG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, bossR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // 12-sector optical encoder wheel (rotates with shaft)
        const encR = 0.44 * lab.scale;
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(-theta);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, encR, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 12; i++) {
          const a0 = (i * Math.PI * 2) / 12;
          ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#1e293b';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, encR - 2, a0, a0 + Math.PI / 12);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Stationary U-shaped optical photogate sensor at +X side of encoder + coaxial BNC cable to tachometer
        const pgX = cp.x + encR + 5;
        const pgY = cp.y;
        // Coaxial BNC cable curving neatly from photogate to tachometer cabinet
        ctx.save();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pgX + 12, pgY);
        ctx.bezierCurveTo(pgX + 46, pgY + 26, pTL.x - 36, pTL.y + ph * 0.62, pTL.x, pTL.y + ph * 0.56);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();

        // Photogate housing
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pgX - 4, pgY - 10, 18, 20, 3);
        ctx.fill();
        ctx.stroke();
        const gatePulse = Math.sin(theta * 12) > 0;
        ctx.fillStyle = gatePulse ? '#ef4444' : '#7f1d1d';
        ctx.beginPath();
        ctx.arc(pgX + 5, pgY, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Rotating engraved aluminum ruler crossbar + twin chrome guide rods + braided steel pull cords
        const barHalf = 2.08 * lab.scale;
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(-theta);

        // Crossbar drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.roundRect(-barHalf, -9 + 4, barHalf * 2, 18, 3);
        ctx.fill();

        // Twin chrome guide rods above & below ruler beam
        [-11, 11].forEach((ry) => {
          const rodG = ctx.createLinearGradient(0, ry - 2, 0, ry + 2);
          rodG.addColorStop(0, '#f8fafc');
          rodG.addColorStop(0.5, '#94a3b8');
          rodG.addColorStop(1, '#475569');
          ctx.fillStyle = rodG;
          ctx.fillRect(-barHalf + 4, ry - 2, (barHalf - 4) * 2, 4);
        });

        // Brushed aluminum graduated ruler beam
        const beamG = ctx.createLinearGradient(0, -8, 0, 8);
        beamG.addColorStop(0, '#e2e8f0');
        beamG.addColorStop(0.45, '#cbd5e1');
        beamG.addColorStop(1, '#64748b');
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.roundRect(-barHalf, -8, barHalf * 2, 16, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Engraved metric ticks along crossbar
        ctx.strokeStyle = '#1e293b';
        for (let d = -2.0; d <= 2.0 + 1e-6; d += 0.25) {
          const tx = d * lab.scale;
          const major = Math.abs(d * 2 - Math.round(d * 2)) < 0.01;
          ctx.lineWidth = major ? 1.3 : 0.8;
          ctx.beginPath();
          ctx.moveTo(tx, -8);
          ctx.lineTo(tx, major ? -2.5 : -4.5);
          ctx.moveTo(tx, 8);
          ctx.lineTo(tx, major ? 2.5 : 4.5);
          ctx.stroke();
        }

        // Steel end-stops at ±2.08 m
        [-barHalf, barHalf - 6].forEach((ex) => {
          ctx.fillStyle = '#334155';
          ctx.fillRect(ex, -13, 6, 26);
        });

        // Braided steel pulling cords from carriages to twin central brass guide pulleys
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-rOrbPx, 0);
        ctx.lineTo(rOrbPx, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(-rOrbPx, 0);
        ctx.lineTo(rOrbPx, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        // Two miniature brass guide pulleys flanking hollow center spindle
        [-11, 11].forEach((px) => {
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Dark-steel linear carriages underneath each brass mass
        [-rOrbPx, rOrbPx].forEach((mx) => {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(mx - 14, -14, 28, 28, 4);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();

        // Central hollow spindle & L-out-of-page (⊙) indicator cap
        const hubG = ctx.createRadialGradient(cp.x - 3, cp.y - 3, 1, cp.x, cp.y, 12);
        hubG.addColorStop(0, '#c7d2fe');
        hubG.addColorStop(0.55, PALETTE.indigo);
        hubG.addColorStop(1, '#312e81');
        ctx.fillStyle = hubG;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // === MODE B: Top-Down Classroom Rotating Stool & Seated Demonstrator ===
        const stoolR = 0.62 * lab.scale;
        const footRingR = 0.72 * lab.scale;

        // Soft floor shadow under stool
        const shGrad = ctx.createRadialGradient(cp.x + 5, cp.y + 7, stoolR * 0.4, cp.x + 5, cp.y + 7, footRingR * 1.45);
        shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
        shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(cp.x + 5, cp.y + 7, footRingR * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Stationary 5-star cast-aluminum stool base with caster wheels
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          ctx.save();
          ctx.translate(cp.x, cp.y);
          ctx.rotate(a);
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(0, -4, footRingR * 1.18, 8, 3);
          ctx.fill();
          ctx.stroke();
          // Black caster wheel
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(footRingR * 1.12, -5.5, 9, 11, 2.5);
          ctx.fill();
          ctx.restore();
        }

        // Chrome foot-ring
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, footRingR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Rotating seated demonstrator & leather seat cushion
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(-theta);

        // Charcoal leather padded round seat
        const seatG = ctx.createRadialGradient(-6, -6, 4, 0, 0, stoolR);
        seatG.addColorStop(0, '#475569');
        seatG.addColorStop(0.7, '#1e293b');
        seatG.addColorStop(1, '#0f172a');
        ctx.fillStyle = seatG;
        ctx.beginPath();
        ctx.arc(0, 0, stoolR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Knees & sneakers resting forward (+Y in local top-down frame)
        const kneeY = stoolR * 0.78;
        [-12, 12].forEach((kx) => {
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.ellipse(kx, kneeY, 8.5, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(kx, kneeY + 12, 6, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        });

        // Articulated arms from shoulders (±shoulderX, 0) to held brass weights (±rOrbPx, 0)
        const shoulderX = 0.34 * lab.scale;
        [-1, 1].forEach((side) => {
          const sx = side * shoulderX;
          const hx = side * rOrbPx;
          // Natural elbow bend backward when r is close to torso
          const bend = clamp((1.15 - r) * 0.34 * lab.scale, 0, 0.36 * lab.scale);
          const ex = (sx + hx) * 0.52;
          const ey = -bend;

          ctx.strokeStyle = '#1e3a5f';
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(ex, ey);
          ctx.lineTo(hx, 0);
          ctx.stroke();

          ctx.strokeStyle = '#3b6ea5';
          ctx.lineWidth = 8.5;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(ex, ey);
          ctx.lineTo(hx, 0);
          ctx.stroke();

          // Forearm cuff & hand grip
          ctx.fillStyle = '#e0ac84';
          ctx.beginPath();
          ctx.arc(hx, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
        });

        // Navy knit sweater torso / shoulders
        const torsoG = ctx.createLinearGradient(-shoulderX - 8, 0, shoulderX + 8, 0);
        torsoG.addColorStop(0, '#172554');
        torsoG.addColorStop(0.5, '#1e40af');
        torsoG.addColorStop(1, '#172554');
        ctx.fillStyle = torsoG;
        ctx.beginPath();
        ctx.ellipse(0, 0, shoulderX + 9, 0.24 * lab.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Top-down head (dark brown hair + subtle highlight)
        const headR = 0.21 * lab.scale;
        const headG = ctx.createRadialGradient(-headR * 0.3, -headR * 0.3, 2, 0, 0, headR);
        headG.addColorStop(0, '#574032');
        headG.addColorStop(0.6, '#2b1e16');
        headG.addColorStop(1, '#120c09');
        ctx.fillStyle = headG;
        ctx.beginPath();
        ctx.arc(0, 0, headR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Two symmetric lathe-turned brass calibration masses (shared by both modes) + v and F_iç vectors
      [-1, 1].forEach((side) => {
        const mx = cx + side * r * cosT;
        const my = cy + side * r * sinT;
        const mSp = lab.toScreen(mx, my);
        const rad = (0.15 + state.m * 0.045) * lab.scale;
        ctx.save();
        const massDrawn = drawSimSprite(ctx, 'brass_cylinder', mSp.x, mSp.y, rad * 2.1, {
          angle: -theta,
          shadow: true,
          shadowBlur: 7,
          shadowOffsetY: 3
        });
        if (!massDrawn) {
          const mg = ctx.createRadialGradient(mSp.x - rad * 0.3, mSp.y - rad * 0.3, 2, mSp.x, mSp.y, rad);
          mg.addColorStop(0, '#fef3c7');
          mg.addColorStop(0.4, '#d97706');
          mg.addColorStop(0.82, '#92400e');
          mg.addColorStop(1, '#451a03');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mSp.x, mSp.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        // Subtle center machined cap with mass value
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.arc(mSp.x, mSp.y, Math.max(8, rad * 0.66), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.font = '700 8.8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmt(state.m, 1)}`, mSp.x, mSp.y);
        ctx.restore();

        const vMag = clamp(omega * r * 0.22, 0.28, 1.32);
        lab.drawVector(mx, my, -side * sinT * vMag, side * cosT * vMag, { color: PALETTE.emerald, label: side > 0 ? 'v' : '' });
        if (r > 0.55) {
          const fLen = clamp(r * 0.30, 0.25, 0.55);
          lab.drawVector(mx, my, -side * cosT * fLen, -side * sinT * fLen, { color: PALETTE.cyan, label: side > 0 ? 'F_iç' : '', width: 2 });
        }
      });

      // Direct drag handle on primary brass mass to pull r inward/outward on 2D canvas
      const h1x = cx + r * cosT;
      const h1y = cy + r * sinT;
      lab.registerHandle('ang_mom_r', h1x, h1y, (wx, wy) => {
        const dist = Math.hypot(wx - cx, wy - cy);
        state.motionMode = 'manual';
        state.r = clamp(Math.round(dist * 20) / 20, 0.35, 2.0);
        if (state.syncUI) state.syncUI();
      }, { radius: 20, color: PALETTE.amber, hint: 'Yarıçapı Çek (r)' });

      // Right Benchtop Digital Tachometer & Conservation Telemetry Console
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(11, 17, 30, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = dark ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      const narrowCab = pw < 195;
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.font = `700 ${narrowCab ? '8.2' : '10.0'}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(narrowCab ? 'Optik Takometre' : (isSkater ? 'Açısal Momentum Konsolu' : 'Optik Takometre · Konsol'), pTL.x + pw * 0.5, pTL.y + 15);

      const iMax = I0 + 2 * 3.0 * 4.0;
      const rows = [
        { lbl: narrowCab ? 'L' : 'Açısal Momentum (L)', val: `${fmt(L, 1)} kg·m²/s`, frac: clamp(L / 22, 0.1, 1), col: dark ? '#818cf8' : PALETTE.indigo },
        { lbl: narrowCab ? 'I' : 'Eylemsizlik (I)', val: `${fmt(I, 2)} kg·m²`, frac: clamp(I / iMax, 0.05, 1), col: dark ? PALETTE.cyan : '#0284c7' },
        { lbl: narrowCab ? 'ω' : 'Açısal Hız (ω)', val: `${fmt(omega, 2)} rad/s`, frac: clamp(omega / 18, 0.05, 1), col: dark ? PALETTE.orange : '#ea580c' },
        { lbl: narrowCab ? 'E_k' : 'Dönme Enerjisi', val: `${fmt(eRot, 1)} J`, frac: clamp(eRot / 120, 0.05, 1), col: dark ? '#34d399' : PALETTE.emerald }
      ];
      const bx0 = pTL.x + (narrowCab ? 8 : 14);
      const bw = pw - (narrowCab ? 16 : 28);
      const rowFont = narrowCab ? '8.0' : '9.1';
      const rowStep = Math.min(28, Math.max(21, (ph * 0.52) / rows.length));
      rows.forEach((row, idx) => {
        const ry = pTL.y + 30 + idx * rowStep;
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.font = `600 ${rowFont}px "Outfit", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(row.lbl, bx0, ry);
        ctx.textAlign = 'right';
        ctx.font = `700 ${rowFont}px "JetBrains Mono", monospace`;
        ctx.fillStyle = row.col;
        ctx.fillText(row.val, bx0 + bw, ry);

        ctx.fillStyle = dark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(bx0, ry + 4, bw, 7.2, 3.5);
        ctx.fill();
        ctx.fillStyle = row.col;
        ctx.beginPath();
        ctx.roundRect(bx0, ry + 4, Math.max(6, bw * row.frac), 7.2, 3.5);
        ctx.fill();
      });
      ctx.restore();

      // Analog angular speed dial in lower half of console
      lab.drawAnalogGauge(3.45, -1.52, 0.66, omega, Math.max(16, Math.ceil(omega * 1.25)), 'ω', 'rad/s', PALETTE.orange, false);

      const rVel = state._rVel || 0;
      const statusText = rVel < -0.05
        ? 'İçeri çekiliyor · I azalır, ω ve E_dönme artar'
        : (rVel > 0.05 ? 'Dışarı açılıyor · I artar, ω ve E_dönme azalır' : 'Dış tork sıfır · Açısal momentum korunur');
      lab.queueLabel(statusText, cx, 2.88, { color: PALETTE.indigo });
      lab.queueLabel(`Eksene uzaklık: ${fmt(r, 2)} m · L: ${fmt(L, 1)} kg·m²/s`, cx, -2.88, { color: c.text });
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.45, 2.55, 3.85], [0.22, 0.92, -0.10]);

      const darkSteel = pbrMat(vp, 'darkSteel');
      const castIron = pbrMat(vp, 'castIron');
      const steel = pbrMat(vp, 'steel');
      const chrome = pbrMat(vp, 'chrome');
      const brass = pbrMat(vp, 'brass');
      const knurledBrass = pbrMat(vp, 'knurledBrass');
      const knurledSteel = pbrMat(vp, 'knurledSteel');
      const PhysicalMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      // Grounded walnut & dark-steel laboratory workbench + soft contact shadows
      addBench(vp, 6.4, 4.6, 0);
      addContactAO(vp, vp.simRoot, 0, 0.004, 0, 2.6, 2.6);
      addContactAO(vp, vp.simRoot, 1.88, 0.004, -1.22, 1.35, 1.05);

      // --- MODE A: Authentic PASCO/Leybold-Style Rotary Angular Momentum Apparatus ---
      const tripodStatic = new THREE.Group();
      vp.simRoot.add(tripodStatic);

      // Heavy 3-legged cast-iron tripod A-base with knurled brass leveling feet
      const centerBoss = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 32)), castIron);
      centerBoss.position.y = 0.07;
      centerBoss.castShadow = true;
      centerBoss.receiveShadow = true;
      tripodStatic.add(centerBoss);

      const legGeo = vp.track(new THREE.BoxGeometry(0.86, 0.085, 0.14));
      const padGeo = vp.track(new THREE.CylinderGeometry(0.085, 0.095, 0.035, 20));
      const screwGeo = vp.track(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 16));
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const leg = new THREE.Mesh(legGeo, castIron);
        leg.position.set(Math.cos(a) * 0.48, 0.06, Math.sin(a) * 0.48);
        leg.rotation.y = -a;
        leg.castShadow = true;
        leg.receiveShadow = true;
        tripodStatic.add(leg);

        const footX = Math.cos(a) * 0.88;
        const footZ = Math.sin(a) * 0.88;
        const pad = new THREE.Mesh(padGeo, darkSteel);
        pad.position.set(footX, 0.018, footZ);
        const screw = new THREE.Mesh(screwGeo, knurledBrass);
        screw.position.set(footX, 0.09, footZ);
        tripodStatic.add(pad, screw);
      }

      // Precision vertical spindle column & lower ball-bearing housing
      const bearingTower = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.17, 0.36, 32)), knurledSteel);
      bearingTower.position.y = 0.30;
      bearingTower.castShadow = true;
      const bearingCollar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 32)), brass);
      bearingCollar.position.y = 0.49;
      const outerShaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.052, 0.62, 24)), chrome);
      outerShaft.position.y = 0.80;
      outerShaft.castShadow = true;
      tripodStatic.add(bearingTower, bearingCollar, outerShaft);

      // Sliding brass pull-collar along the vertical shaft (visibly moves down to pull masses inward!)
      const pullCollar = new THREE.Group();
      const collarBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 28)), knurledBrass);
      const collarFlangeT = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.145, 0.145, 0.024, 28)), brass);
      collarFlangeT.position.y = 0.06;
      const collarFlangeB = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.145, 0.145, 0.024, 28)), brass);
      collarFlangeB.position.y = -0.06;
      pullCollar.add(collarBody, collarFlangeT, collarFlangeB);
      pullCollar.position.y = 0.72;
      tripodStatic.add(pullCollar);

      // U-shaped optical photogate sensor reading the rotary encoder disc at y = 0.36
      const gateArm = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 0.05, 0.34)), darkSteel);
      gateArm.position.set(0, 0.18, 0.30);
      const gatePost = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 0.24, 0.09)), darkSteel);
      gatePost.position.set(0, 0.29, 0.44);
      const gateTop = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.032, 0.18)), darkSteel);
      gateTop.position.set(0, 0.40, 0.39);
      const gateBot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 0.032, 0.18)), darkSteel);
      gateBot.position.set(0, 0.31, 0.39);
      const tachoLedMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.2
      }));
      const tachoLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.018, 10, 8)), tachoLedMat);
      tachoLed.position.set(0, 0.42, 0.44);
      tripodStatic.add(gateArm, gatePost, gateTop, gateBot, tachoLed);

      // Real coaxial BNC sensor cable curving along the walnut bench from photogate to lab console
      addJumperCable(vp, tripodStatic, [0, 0.18, 0.46], [1.62, 0.12, -1.06], 0.14, 0x1e293b);

      // --- Rotating Assembly Group (rotates by state.theta around Y) ---
      const rotor = new THREE.Group();
      rotor.position.y = 0;
      vp.simRoot.add(rotor);

      // Mode A rotating parts: slotted optical encoder wheel + aluminum ruler crossbar + twin rails + pulleys + cords + carriages
      const platformGroup = new THREE.Group();
      rotor.add(platformGroup);

      // Optical encoder disc (y = 0.355) with 12 dark/silver sectors passing through the photogate
      const encTex = makeRigCanvasTex(vp, 256, 256, (g, w, h) => {
        const cx = w * 0.5, cy = h * 0.5, r = w * 0.48;
        g.fillStyle = '#0f172a';
        g.fillRect(0, 0, w, h);
        for (let k = 0; k < 12; k++) {
          g.fillStyle = k % 2 === 0 ? '#cbd5e1' : '#1e293b';
          g.beginPath();
          g.moveTo(cx, cy);
          g.arc(cx, cy, r, (k * Math.PI) / 6, ((k + 1) * Math.PI) / 6);
          g.closePath();
          g.fill();
        }
        g.fillStyle = '#334155';
        g.beginPath();
        g.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
        g.fill();
      });
      const encDisc = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.36, 0.36, 0.016, 48)),
        [steel, vp.track(new THREE.MeshStandardMaterial({ map: encTex, roughness: 0.4, metalness: 0.5 })), darkSteel]
      );
      encDisc.position.y = 0.355;
      platformGroup.add(encDisc);

      // Central rotating shaft head & anodized aluminum T-slot crossbar (y = 1.12)
      const hubHead = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.12, 0.14, 28)), darkSteel);
      hubHead.position.y = 1.07;
      platformGroup.add(hubHead);

      // High-res engraved millimeter/meter ruler texture for the top of the aluminum crossbar
      const rulerTex = makeRigCanvasTex(vp, 1024, 128, (g, w, h) => {
        g.fillStyle = '#cbd5e1';
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 4) {
          g.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.05)';
          g.fillRect(0, y, w, 2);
        }
        g.fillStyle = '#1e293b';
        g.fillRect(0, h * 0.36, w, h * 0.28);
        const cx = w * 0.5;
        const halfSpan = w * 0.46;
        g.strokeStyle = '#0f172a';
        g.fillStyle = '#0f172a';
        g.font = '700 18px "JetBrains Mono", monospace';
        g.textAlign = 'center';
        for (let cm = -20; cm <= 20; cm++) {
          const x = cx + (cm / 20) * halfSpan;
          const major = cm % 5 === 0;
          const tickH = major ? 24 : 12;
          g.lineWidth = major ? 2.6 : 1.4;
          g.beginPath();
          g.moveTo(x, 0); g.lineTo(x, tickH);
          g.moveTo(x, h); g.lineTo(x, h - tickH);
          g.stroke();
          if (major && cm !== 0) {
            g.fillText(`${(Math.abs(cm) * 0.1).toFixed(1)}m`, x, 38);
          }
        }
      });
      const rulerTopMat = vp.track(new PhysicalMat({
        map: rulerTex, roughness: 0.34, metalness: 0.65, clearcoat: 0.22, envMapIntensity: 1.2
      }));
      const beam = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(2.88, 0.065, 0.22)),
        [darkSteel, darkSteel, rulerTopMat, darkSteel, steel, steel]
      );
      beam.position.y = 1.13;
      beam.castShadow = true;
      beam.receiveShadow = true;
      platformGroup.add(beam);

      // Twin precision chrome guide rods & sculpted end-stops on the crossbar
      const railGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.018, 2.78, 16));
      for (const rz of [-0.078, 0.078]) {
        const rail = new THREE.Mesh(railGeo, chrome);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, 1.22, rz);
        rail.castShadow = true;
        platformGroup.add(rail);
      }
      const endStopGeo = vp.track(new THREE.BoxGeometry(0.07, 0.16, 0.24));
      for (const sx of [-1.42, 1.42]) {
        const stop = new THREE.Mesh(endStopGeo, darkSteel);
        stop.position.set(sx, 1.20, 0);
        stop.castShadow = true;
        platformGroup.add(stop);
      }

      // Twin miniature brass guide pulleys at the center hub routing the draw-cords down the hollow shaft
      const pulleyGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.055, 0.026, 24));
      const clevisGeo = vp.track(new THREE.BoxGeometry(0.04, 0.10, 0.07));
      for (const px of [-0.11, 0.11]) {
        const clevis = new THREE.Mesh(clevisGeo, darkSteel);
        clevis.position.set(px, 1.20, 0);
        const pulley = new THREE.Mesh(pulleyGeo, brass);
        pulley.rotation.x = Math.PI / 2;
        pulley.position.set(px, 1.24, 0);
        platformGroup.add(clevis, pulley);
      }

      // Real dark braided steel draw-cords
      const realCordMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x334155, roughness: 0.72, metalness: 0.28
      }));
      const hCordGeo = vp.track(new THREE.CylinderGeometry(0.008, 0.008, 1, 10));
      const drawCord1 = new THREE.Mesh(hCordGeo, realCordMat);
      drawCord1.rotation.z = Math.PI / 2;
      drawCord1.position.y = 1.24;
      const drawCord2 = new THREE.Mesh(hCordGeo, realCordMat);
      drawCord2.rotation.z = Math.PI / 2;
      drawCord2.position.y = 1.24;
      const vCord1 = new THREE.Mesh(hCordGeo, realCordMat);
      vCord1.position.set(0.068, 0.96, 0);
      const vCord2 = new THREE.Mesh(hCordGeo, realCordMat);
      vCord2.position.set(-0.068, 0.96, 0);
      platformGroup.add(drawCord1, drawCord2, vCord1, vCord2);

      // Precision low-friction linear carriages (darkSteel block + twin brass linear bushings)
      const makeCarriage = () => {
        const g = new THREE.Group();
        const block = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 0.085, 0.24)), darkSteel);
        block.castShadow = true;
        g.add(block);
        const sleeveGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.25, 16));
        for (const rz of [-0.078, 0.078]) {
          const sleeve = new THREE.Mesh(sleeveGeo, brass);
          sleeve.rotation.z = Math.PI / 2;
          sleeve.position.set(0, 0, rz);
          g.add(sleeve);
        }
        platformGroup.add(g);
        return g;
      };
      const carriage1 = makeCarriage();
      const carriage2 = makeCarriage();

      // --- MODE B: Authentic Classroom Rotating Stool & Dumbbell Demonstration ---
      const skaterStatic = new THREE.Group();
      skaterStatic.visible = false;
      vp.simRoot.add(skaterStatic);

      // 5-star cast-aluminum & chrome rotating stool base on rubber glides
      const stoolHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 24)), darkSteel);
      stoolHub.position.y = 0.14;
      skaterStatic.add(stoolHub);
      const sLegGeo = vp.track(new THREE.BoxGeometry(0.46, 0.045, 0.055));
      const glideGeo = vp.track(new THREE.CylinderGeometry(0.042, 0.048, 0.04, 16));
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const sl = new THREE.Mesh(sLegGeo, steel);
        sl.position.set(Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24);
        sl.rotation.y = -a;
        sl.rotation.z = -0.14;
        const glide = new THREE.Mesh(glideGeo, darkSteel);
        glide.position.set(Math.cos(a) * 0.45, 0.02, Math.sin(a) * 0.45);
        skaterStatic.add(sl, glide);
      }
      const gasCol = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.046, 0.44, 24)), chrome);
      gasCol.position.y = 0.34;
      skaterStatic.add(gasCol);

      const skaterGroup = new THREE.Group();
      skaterGroup.visible = false;
      rotor.add(skaterGroup);

      // Dark charcoal leather padded seat + chrome foot-ring
      const leatherMat = vp.track(new PhysicalMat({
        color: 0x1e293b, roughness: 0.62, metalness: 0.06, clearcoat: 0.18, clearcoatRoughness: 0.55
      }));
      const sweaterMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.86, metalness: 0.02 }));
      const trouserMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.02 }));
      const skinMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xd9a982, roughness: 0.68, metalness: 0.02 }));
      const hairMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.82, metalness: 0.04 }));

      const footRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.24, 0.016, 12, 36)), chrome);
      footRing.rotation.x = Math.PI / 2;
      footRing.position.y = 0.24;
      const seat = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.26, 0.25, 0.085, 36)), leatherMat);
      seat.position.y = 0.56;
      seat.castShadow = true;
      const seatPiping = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.255, 0.012, 10, 36)), chrome);
      seatPiping.rotation.x = Math.PI / 2;
      seatPiping.position.y = 0.525;
      skaterGroup.add(footRing, seat, seatPiping);

      // Naturally proportioned seated demonstrator (legs resting on foot-ring, torso, head, arms)
      for (const sx of [-0.11, 0.11]) {
        const thigh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.072, 0.064, 0.30, 16)), trouserMat);
        thigh.rotation.x = Math.PI / 2;
        thigh.position.set(sx, 0.64, 0.14);
        const shin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.056, 0.046, 0.38, 16)), trouserMat);
        shin.position.set(sx, 0.45, 0.27);
        const shoe = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.085, 0.055, 0.15)), darkSteel);
        shoe.position.set(sx, 0.26, 0.30);
        skaterGroup.add(thigh, shin, shoe);
      }

      const torsoProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.16, 0.02),
        new THREE.Vector2(0.155, 0.18),
        new THREE.Vector2(0.19, 0.38),
        new THREE.Vector2(0.22, 0.56),
        new THREE.Vector2(0.16, 0.66),
        new THREE.Vector2(0.075, 0.70),
        new THREE.Vector2(0.0, 0.70)
      ];
      const torso = new THREE.Mesh(vp.track(new THREE.LatheGeometry(torsoProfile, 32)), sweaterMat);
      torso.position.y = 0.62;
      torso.castShadow = true;
      const neck = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.060, 0.09, 18)), skinMat);
      neck.position.y = 1.35;
      const head = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.125, 28, 22)), skinMat);
      head.scale.set(0.92, 1.08, 0.96);
      head.position.y = 1.49;
      head.castShadow = true;
      const hairCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.130, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat);
      hairCap.scale.set(0.94, 1.06, 0.99);
      hairCap.position.set(0, 1.505, -0.015);
      skaterGroup.add(torso, neck, head, hairCap);

      const limbGeo = vp.track(new THREE.CylinderGeometry(0.044, 0.036, 1, 16));
      const elbowGeo = vp.track(new THREE.SphereGeometry(0.044, 14, 12));
      const handGeo = vp.track(new THREE.SphereGeometry(0.040, 14, 12));
      const makeArm = (side) => {
        const shoulder = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.058, 16, 12)), sweaterMat);
        shoulder.position.set(side * 0.22, 1.22, 0.02);
        const upper = new THREE.Mesh(limbGeo, sweaterMat);
        const forearm = new THREE.Mesh(limbGeo, sweaterMat);
        const elbow = new THREE.Mesh(elbowGeo, sweaterMat);
        const hand = new THREE.Mesh(handGeo, skinMat);
        upper.castShadow = true;
        forearm.castShadow = true;
        skaterGroup.add(shoulder, upper, forearm, elbow, hand);
        return { upper, forearm, elbow, hand };
      };
      const armR = makeArm(1);
      const armL = makeArm(-1);

      // Machined lathe-turned brass laboratory calibration masses (mass1 & mass2 — required handle for parity tests)
      const weightProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.16, 0.022),
        new THREE.Vector2(0.16, 0.17),
        new THREE.Vector2(0.13, 0.21),
        new THREE.Vector2(0.055, 0.22),
        new THREE.Vector2(0.055, 0.26),
        new THREE.Vector2(0.085, 0.285),
        new THREE.Vector2(0.085, 0.315),
        new THREE.Vector2(0.0, 0.315)
      ];
      const weightGeo = vp.track(new THREE.LatheGeometry(weightProfile, 36));
      const mass1 = new THREE.Mesh(weightGeo, knurledBrass);
      const mass2 = new THREE.Mesh(weightGeo, knurledBrass);
      mass1.castShadow = true;
      mass2.castShadow = true;
      const massBandGeo = vp.track(new THREE.TorusGeometry(0.158, 0.011, 10, 32));
      const m1Band = new THREE.Mesh(massBandGeo, chrome);
      m1Band.rotation.x = Math.PI / 2;
      m1Band.position.y = 0.095;
      mass1.add(m1Band);
      const m2Band = new THREE.Mesh(massBandGeo, chrome);
      m2Band.rotation.x = Math.PI / 2;
      m2Band.position.y = 0.095;
      mass2.add(m2Band);
      rotor.add(mass1, mass2);

      // Clean, slender 3D Physics Vector Arrows (no neon clutter)
      const arrowL = vp.makeArrow3D(0x6366f1, 0.040);      // Conserved L (vertical on axis)
      const arrowOmega = vp.makeArrow3D(0xf97316, 0.028);  // Dynamic omega (beside L)
      const arrowV1 = vp.makeArrow3D(0x10b981, 0.024);     // Tangential velocity v1
      const arrowV2 = vp.makeArrow3D(0x10b981, 0.024);     // Tangential velocity v2

      // Benchtop Digital Tachometer & Telemetry Console (grounded physically on the walnut bench)
      const consoleGroup = new THREE.Group();
      consoleGroup.position.set(1.90, 0, -1.24);
      consoleGroup.rotation.y = -0.44;
      vp.simRoot.add(consoleGroup);

      const caseBody = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.18, 0.34, 0.62)), darkSteel);
      caseBody.position.y = 0.19;
      caseBody.castShadow = true;
      caseBody.receiveShadow = true;
      const caseBezel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.20, 0.03, 0.64)), steel);
      caseBezel.position.y = 0.36;
      const bncJack = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 14)), chrome);
      bncJack.rotation.x = Math.PI / 2;
      bncJack.position.set(-0.42, 0.12, 0.32);
      const pwrLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.018, 10, 8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.4 }))
      );
      pwrLed.position.set(0.46, 0.12, 0.315);
      const standPost = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.035, 0.042, 0.42, 16)), chrome);
      standPost.position.set(0, 0.56, -0.05);
      consoleGroup.add(caseBody, caseBezel, bncJack, pwrLed, standPost);

      const readout = addInstrumentDisplay(vp, vp.simRoot, [1.90, 1.24, -1.24], 1.78, 0.98);

      // Natural warm studio key light + subtle cool fill light
      const keyLight = new THREE.PointLight(0xfff5e4, 1.25, 12);
      keyLight.position.set(2.6, 3.8, 3.0);
      const rimLight = new THREE.PointLight(0xdbeafe, 0.65, 10);
      rimLight.position.set(-2.8, 2.5, -2.2);
      vp.simRoot.add(keyLight, rimLight);

      return {
        rotor, tripodStatic, platformGroup, skaterStatic, skaterGroup,
        pullCollar, drawCord1, drawCord2, vCord1, vCord2,
        carriage1, carriage2, armR, armL, tachoLedMat,
        mass1, mass2, arrowL, arrowOmega, arrowV1, arrowV2, readout,
        _vUp: new THREE.Vector3(0, 1, 0),
        _vDir: new THREE.Vector3()
      };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.rotor) return;
      const I0 = 0.8;
      const r = state?.r ?? 1.5;
      const L = Number(state.L) || 8;
      const I = I0 + 2 * state.m * r * r;
      const omega = L / I;
      const eRot = 0.5 * I * omega * omega;
      const isSkater = state.apparatus === 'skater';

      ctx3D.rotor.rotation.y = state.theta || 0;
      ctx3D.tripodStatic.visible = !isSkater;
      ctx3D.platformGroup.visible = !isSkater;
      ctx3D.skaterStatic.visible = isSkater;
      ctx3D.skaterGroup.visible = isSkater;

      // Photogate optical encoder red LED flickers as the 12-sector encoder disc spins
      if (ctx3D.tachoLedMat) {
        const slot = Math.sin((state.theta || 0) * 6) > 0;
        ctx3D.tachoLedMat.emissiveIntensity = slot ? 1.8 : 0.2;
      }

      // Realistic tabletop visual radius mapping (physics r ∈ [0.35, 2.0])
      const rNorm = clamp((r - 0.35) / (2.0 - 0.35), 0, 1);
      const scaleM = 0.78 + state.m * 0.13;
      let visR, massY;

      if (!isSkater) {
        visR = 0.26 + rNorm * 1.02;
        massY = 1.26;
        ctx3D.carriage1.position.set(visR, 1.22, 0);
        ctx3D.carriage2.position.set(-visR, 1.22, 0);

        // Horizontal braided cords from central pulleys (±0.11) to carriages (±visR)
        const cordLen = Math.max(0.04, visR - 0.11);
        ctx3D.drawCord1.scale.set(1, cordLen, 1);
        ctx3D.drawCord1.position.set(0.11 + cordLen * 0.5, 1.24, 0);
        ctx3D.drawCord2.scale.set(1, cordLen, 1);
        ctx3D.drawCord2.position.set(-(0.11 + cordLen * 0.5), 1.24, 0);

        // Vertical sliding pull-collar drops downward as r decreases (physically pulling the cords!)
        const collarY = 0.58 + rNorm * 0.34;
        ctx3D.pullCollar.position.y = collarY;
        const vLen = Math.max(0.1, 1.24 - collarY);
        ctx3D.vCord1.scale.set(1, vLen, 1);
        ctx3D.vCord1.position.set(0.068, collarY + vLen * 0.5, 0);
        ctx3D.vCord2.scale.set(1, vLen, 1);
        ctx3D.vCord2.position.set(-0.068, collarY + vLen * 0.5, 0);
      } else {
        // Realistic human arm span: 0.28 (pulled in to chest) to 0.86 (arms outstretched)
        visR = 0.28 + rNorm * 0.58;
        massY = 0.96;
        const placeSegment = (mesh, x1, y1, z1, x2, y2, z2) => {
          const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
          const len = Math.max(0.04, Math.hypot(dx, dy, dz));
          mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
          mesh.scale.set(1, len, 1);
          ctx3D._vDir.set(dx, dy, dz).normalize();
          mesh.quaternion.setFromUnitVectors(ctx3D._vUp, ctx3D._vDir);
        };
        const updateArm = (arm, side) => {
          const sx = side * 0.22, sy = 1.22, sz = 0.02;
          const hx = side * visR, hy = 1.08, hz = 0.14 * (1 - rNorm) + 0.02;
          const dist = Math.hypot(hx - sx, hy - sy, hz - sz);
          const segL = Math.max(0.36, dist * 0.52);
          const halfD = Math.min(dist * 0.5, segL - 0.005);
          const drop = Math.sqrt(Math.max(0, segL * segL - halfD * halfD));
          const ex = (sx + hx) * 0.5;
          const ey = (sy + hy) * 0.5 - drop * 0.72;
          const ez = (sz + hz) * 0.5 - drop * 0.22;
          placeSegment(arm.upper, sx, sy, sz, ex, ey, ez);
          placeSegment(arm.forearm, ex, ey, ez, hx, hy, hz);
          arm.elbow.position.set(ex, ey, ez);
          arm.hand.position.set(hx, hy, hz);
        };
        updateArm(ctx3D.armR, 1);
        updateArm(ctx3D.armL, -1);
      }

      const handZ = isSkater ? (0.14 * (1 - rNorm) + 0.02) : 0;
      ctx3D.mass1.position.set(visR, massY, handZ);
      ctx3D.mass2.position.set(-visR, massY, handZ);
      ctx3D.mass1.scale.setScalar(scaleM);
      ctx3D.mass2.scale.setScalar(scaleM);

      // Clean vertical L (constant) and ω (dynamic) arrows above the rotation axis
      const vecBaseY = isSkater ? 1.72 : 1.42;
      const lenL = clamp(L * 0.085, 0.45, 1.85);
      const lenW = clamp(omega * 0.14, 0.18, 1.95);
      ctx3D.arrowL.set([0, vecBaseY, 0], [0, lenL, 0]);
      ctx3D.arrowOmega.set([0.20, vecBaseY, 0], [0, lenW, 0]);

      // Clean tangential velocity vectors on the two masses
      const cosT = Math.cos(state.theta || 0);
      const sinT = Math.sin(state.theta || 0);
      const vMag = clamp(omega * r * 0.18, 0.16, 1.35);
      const wx1 = visR * cosT + handZ * sinT;
      const wz1 = -visR * sinT + handZ * cosT;
      const vx1 = -sinT * vMag;
      const vz1 = -cosT * vMag;
      const vY = massY + 0.28 * scaleM;
      ctx3D.arrowV1.set([wx1, vY, wz1], [vx1, 0, vz1]);
      ctx3D.arrowV2.set([-visR * cosT + handZ * sinT, vY, visR * sinT + handZ * cosT], [-vx1, 0, -vz1]);

      // Paint crisp lab tachometer LCD display
      const paintKey = `${fmt(r, 2)}|${fmt(I, 2)}|${fmt(omega, 2)}|${fmt(L, 1)}|${fmt(eRot, 1)}`;
      ctx3D.readout.paint(paintKey, (g) => {
        const drawPill = (x, y, w, h, rad) => {
          g.beginPath();
          if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, rad);
          else g.rect(x, y, w, h);
          g.fill();
        };
        g.font = '700 22px system-ui, sans-serif';
        g.fillStyle = '#c7d2fe';
        g.fillText('OPTİK TAKOMETRE · AÇISAL MOMENTUM', 20, 36, 472);

        g.font = '700 20px "JetBrains Mono", monospace';
        g.fillStyle = '#e0e7ff';
        g.fillText(`r: ${fmt(r, 2)} m  ·  L: ${fmt(L, 1)} kg·m²/s`, 20, 66, 472);

        const iMax = I0 + 2 * 3.0 * 4.0;
        const bars = [
          { lbl: 'L (Sabit)', val: `${fmt(L, 1)} kg·m²/s`, frac: clamp(L / 22, 0.08, 1), col: '#818cf8' },
          { lbl: 'I (Eylemsizlik)', val: `${fmt(I, 2)} kg·m²`, frac: clamp(I / iMax, 0.06, 1), col: '#38bdf8' },
          { lbl: 'ω (Açısal Hız)', val: `${fmt(omega, 2)} rad/s`, frac: clamp(omega / 18, 0.06, 1), col: '#fb923c' },
          { lbl: 'E_k (Dönme En.)', val: `${fmt(eRot, 1)} J`, frac: clamp(eRot / 120, 0.06, 1), col: '#34d399' }
        ];
        bars.forEach((b, idx) => {
          const y = 102 + idx * 42;
          g.font = '600 18px system-ui, sans-serif';
          g.fillStyle = '#cbd5e1';
          g.textAlign = 'left';
          g.fillText(b.lbl, 20, y);
          g.font = '700 18px "JetBrains Mono", monospace';
          g.fillStyle = b.col;
          g.textAlign = 'right';
          g.fillText(b.val, 492, y);
          g.textAlign = 'left';

          g.fillStyle = 'rgba(148, 163, 184, 0.22)';
          drawPill(20, y + 8, 472, 12, 6);
          g.fillStyle = b.col;
          drawPill(20, y + 8, Math.max(12, 472 * b.frac), 12, 6);
        });
      });
    },
    measure(state) {
      const I0 = 0.8;
      const r = state?.r ?? 1.5;
      const L = Number(state.L) || 8;
      const I = I0 + 2 * state.m * r * r;
      const omega = L / I;
      const eRot = 0.5 * I * omega * omega;
      return {
        metrics: [
          { label: 'Eksene uzaklık (r)', value: fmt(r, 2), unit: 'm' },
          { label: 'Eylemsizlik Momenti (I)', value: fmt(I, 2), unit: 'kg·m²' },
          { label: 'Açısal Hız (ω)', value: fmt(omega, 2), unit: 'rad/s' },
          { label: 'Dönme Kinetik Enerjisi', value: fmt(eRot, 1), unit: 'J', energyKind: 'ek', joules: eRot },
          { label: 'Açısal Momentum (L)', value: fmt(L, 1), unit: 'kg·m²/s (Sabit)' }
        ],
        headers: ['Eksene uzaklık (m)', 'Kütle (kg)', 'I (kg·m²)', 'Açısal hız (rad/s)', 'E_dönme (J)'],
        row: [fmt(r, 2), fmt(state.m, 1), fmt(I, 2), fmt(omega, 2), fmt(eRot, 1)],
        plot: {
          title: 'Açısal Hız – Yarıçap İlişkisi',
          xLabel: 'Yarıçap r (m)',
          yLabel: 'Açısal hız ω (rad/s)',
          xMin: 0.35,
          xMax: 2.0,
          yMin: 0,
          yMax: Math.ceil((L / (I0 + 2 * state.m * 0.35 * 0.35)) * 1.1),
          color: PALETTE.orange,
          curveFn: (rv) => L / (I0 + 2 * state.m * rv * rv),
          point: { x: r, y: omega }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.2.5 — Mekanik Enerjinin Dönüşümü ve Korunumu
  // =========================================================================
  {
    code: 'FİZ.12.2.5',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    supports3D: true,
    title: 'Enerjinin Dönüşümü ve Korunumu',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Sürtünmesiz ve sürtünmeli eğrisel yörünge boyunca potansiyel, kinetik ve ısıl enerji dönüşümlerini ölçerek mekanik enerjinin korunumunu analiz eder.',
    context: 'Eğrisel bir kaykay pistinde veya sarkaç düzeneğinde serbest bırakılan cisim alçalırken hızlanır, yükselirken yavaşlar; sürtünme varsa mekanik enerjinin bir kısmı ısıya dönüşür.',
    steps: [
      'Tahmin Et: Cisim aşağı inip hızlandıkça toplam enerjisi artar mı? Sürtünme eklendiğinde kaybolan mekanik enerji nereye gider?',
      'Gözle: İlk yükseklik, kütle ve sürtünmeyi değiştirerek hareket boyunca potansiyel, kinetik, ısı ve toplam enerji değerlerini takip et.',
      'Açıkla: Mekanik enerjinin hangi koşulda korunduğunu ve sürtünmeli durumda toplam enerji dengesinin nasıl sağlandığını açıkla.'
    ],
    misconception: 'Cisim aşağı inip hızlandıkça toplam enerjisinin de arttığı ya da sürtünme olduğunda enerjinin tamamen yok olduğu sanılır; oysa enerji yalnızca potansiyel, kinetik ve ısıl biçimler arasında dönüşür.',
    boundary: 'Parabolik ray profili ve noktasal kütle modeli RK4 sayısal integrasyonu ile çözülür; hava direnci ihmal edilip yalnızca yüzey sürtünmesi modellenmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Potansiyel Enerji' },
      { color: PALETTE.emerald, label: 'Kinetik Enerji' },
      { color: PALETTE.orange, label: 'Isıl Kayıp' },
      { color: PALETTE.indigo, label: 'Mekanik Enerji' }
    ],
    controls: [
      { id: 'h0', label: 'İlk Yükseklik', min: 0.5, max: 3.0, step: 0.1, default: 2.4, unit: 'm' },
      { id: 'm', label: 'Kütle', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 'kg' },
      {
        id: 'surtunme',
        type: 'select',
        label: 'Sürtünme',
        default: 'yok',
        options: [
          { value: 'yok', label: 'Sürtünmesiz Ray' },
          { value: 'az', label: 'Düşük Sürtünme' },
          { value: 'yuksek', label: 'Yüksek Sürtünme' }
        ]
      }
    ],
    presets: [
      { label: 'Sürtünmesiz Korunum', values: { h0: 2.4, m: 2.0, surtunme: 'yok' } },
      { label: 'Yüksekten Bırakma', values: { h0: 3.0, m: 3.0, surtunme: 'yok' } },
      { label: 'Sürtünmeli Hareket', values: { h0: 2.6, m: 2.0, surtunme: 'yuksek' } }
    ],
    probe: {
      question: 'Sürtünmesiz eğrisel rayda belirli bir yükseklikten ilk hızsız bırakılan bir cisim, karşı yamaçta durduğu anda hangi sonuca ulaşılır?',
      options: [
        'Bırakıldığı yükseklikle aynı seviyeye ulaşır.',
        'Kütlesi büyükse daha yüksek bir noktaya çıkar.',
        'En alt noktada mekanik enerjisi sıfırlanır.',
        'Bırakıldığı yükseklikten daha yukarı çıkar.'
      ],
      correct: 0,
      explanation: 'Sürtünme olmadığında tüm başlangıç potansiyel enerjisi en alt noktada kinetik enerjiye, karşı tarafta ise yeniden aynı yükseklikteki potansiyel enerjiye dönüşür.'
    },
    _trackA: 0.24,
    _muFor(state) {
      if (state.surtunme === 'az') return 0.08;
      if (state.surtunme === 'yuksek') return 0.20;
      return 0.0;
    },
    _resetTrack(state) {
      state.finished = false;
      const a = this._trackA;
      const x0 = -Math.sqrt(Math.max(0.05, state.h0) / a);
      state.y = [x0, 0];
      state.trail = [{ x: x0, y: a * x0 * x0 }];
      state.eInit = state.m * CONST.g * state.h0;
      state.eThermal = 0;
    },
    init(state) {
      this._resetTrack(state);
    },
    onControlChange(state) {
      this._resetTrack(state);
    },
    update(state, dt) {
      if (!Array.isArray(state.y)) this._resetTrack(state);
      const a = this._trackA;
      const mu = this._muFor(state);
      const g = CONST.g;
      const totalDt = Math.min(Math.max(0, dt), 0.5);
      const sub = Math.min(80, Math.max(6, Math.ceil(totalDt / 0.004)));
      const h = totalDt / sub;

      for (let i = 0; i < sub; i++) {
        const [cx, cvx] = state.y;
        const yp = 2 * a * cx;
        const ypp = 2 * a;
        const s = Math.sqrt(1 + yp * yp);
        const vt = cvx * s;
        const nMass = (g + cvx * cvx * ypp) / s;

        if (mu > 0 && Math.abs(vt) < 0.025 && Math.abs(yp) <= mu) {
          state.finished = true;
          state.y = [cx, 0];
          break;
        }

        const deriv = ([px, pvx]) => {
          const dyp = 2 * a * px;
          const dypp = 2 * a;
          const ds2 = 1 + dyp * dyp;
          const ds = Math.sqrt(ds2);
          const pvt = pvx * ds;
          const fDir = Math.abs(pvt) < 1e-4 ? 0 : Math.sign(pvt);
          const nTerm = Math.max(0, g + pvx * pvx * dypp);
          const ax = (-g * dyp - pvx * pvx * dyp * dypp - fDir * mu * nTerm) / ds2;
          return [pvx, ax];
        };

        const next = rk4Step(state.y, state.t, h, deriv);
        // Prevent zero-crossing overshoot jitter when Coulomb friction stops the ball
        if (mu > 0 && state.y[1] !== 0 && Math.sign(next[1]) !== Math.sign(state.y[1]) && Math.abs(next[1]) < 0.08) {
          const nyp = 2 * a * next[0];
          if (Math.abs(nyp) <= mu) {
            next[1] = 0;
          }
        }
        state.y = next;
      }

      const [px, pvx] = state.y;
      const py = a * px * px;
      const yp = 2 * a * px;
      const vt = pvx * Math.sqrt(1 + yp * yp);
      const eMech = state.m * g * py + 0.5 * state.m * vt * vt;
      const e0 = state.m * g * state.h0;
      state.eInit = e0;
      state.eThermal = mu === 0 ? 0 : clamp(Math.max(state.eThermal || 0, e0 - eMech), 0, e0);

      state.trail.push({ x: px, y: py });
      if (state.trail.length > 90) state.trail.shift();
    },
    render2D(lab, state) {
      lab.setView(0.55, 1.55, 11.8);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const a = this._trackA;

      // Grounded laboratory benchtop
      lab.drawLabBench(-0.32, -5.2, 6.2, { thickness: 0.32, ticks: false });

      // Height elevation guide lines (0.5 m .. 3.0 m) across track bay
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      for (let h = 0.5; h <= 3.05; h += 0.5) {
        const pL = lab.toScreen(-3.8, h);
        const pR = lab.toScreen(3.8, h);
        ctx.globalAlpha = h % 1 === 0 ? 0.28 : 0.14;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        if (h % 1 === 0 || h === 0.5) {
          ctx.globalAlpha = 0.72;
          ctx.fillText(`${fmt(h, 1)} m`, pL.x - 6, pL.y + 3);
        }
      }
      ctx.setLineDash([]);
      ctx.restore();

      // Track truss support struts with cross-bracing, upper rail yokes & bolted baseplates
      ctx.save();
      for (const [xA, xB] of [[-3.1, -1.9], [1.9, 3.1]]) {
        const pAT = lab.toScreen(xA, a * xA * xA + 0.02);
        const pAB = lab.toScreen(xA, -0.32);
        const pBT = lab.toScreen(xB, a * xB * xB + 0.02);
        const pBB = lab.toScreen(xB, -0.32);
        const midY = pBT.y + (pBB.y - pBT.y) * 0.22;
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.52)' : 'rgba(51, 65, 85, 0.56)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pAT.x, midY); ctx.lineTo(pBB.x, pBB.y - 4);
        ctx.moveTo(pBT.x, midY); ctx.lineTo(pAB.x, pAB.y - 4);
        ctx.moveTo(pAT.x, midY); ctx.lineTo(pBT.x, midY);
        ctx.stroke();
      }
      for (const sx of [-3.1, -1.9, 1.9, 3.1]) {
        const sy = a * sx * sx;
        const pTop = lab.toScreen(sx, sy);
        const pBot = lab.toScreen(sx, -0.32);
        const strutGrad = ctx.createLinearGradient(pTop.x - 4, 0, pTop.x + 4, 0);
        strutGrad.addColorStop(0, '#334155');
        strutGrad.addColorStop(0.45, '#cbd5e1');
        strutGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = strutGrad;
        ctx.fillRect(pTop.x - 3.6, pTop.y + 2, 7.2, Math.max(0, pBot.y - pTop.y - 6));
        // Machined upper rail saddle yoke clamp
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(pTop.x - 7, pTop.y + 1, 14, 7, 2);
        ctx.fill();
        ctx.stroke();
        // Bolted cast-steel anchor baseplate on bench
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(pBot.x - 12, pBot.y - 6.5, 24, 6.5, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(pBot.x - 7.5, pBot.y - 3.2, 1.7, 0, Math.PI * 2);
        ctx.arc(pBot.x + 7.5, pBot.y - 3.2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Center equilibrium optical photogate bracket at bottom of parabolic trough (x = 0)
      const pCtrTop = lab.toScreen(0, 0);
      const pCtrBot = lab.toScreen(0, -0.32);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pCtrBot.x - 14, pCtrTop.y + 4, 28, Math.max(8, pCtrBot.y - pCtrTop.y - 4), [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(pCtrBot.x, (pCtrTop.y + pCtrBot.y) * 0.5 + 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Precision metallic U-shaped track rail
      const xMaxTrack = 3.65;
      ctx.save();
      const traceTrack = () => {
        ctx.beginPath();
        const steps = 84;
        for (let i = 0; i <= steps; i++) {
          const tx = -xMaxTrack + (2 * xMaxTrack * i) / steps;
          const ty = a * tx * tx;
          const sp = lab.toScreen(tx, ty);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
      };

      // Rail shadow/body
      ctx.lineCap = 'round';
      ctx.strokeStyle = state.surtunme === 'yok' ? '#334155' : (state.surtunme === 'az' ? '#78350f' : '#9a3412');
      ctx.lineWidth = 11;
      traceTrack();
      ctx.stroke();

      // Specular rail crown
      ctx.strokeStyle = state.surtunme === 'yok' ? '#94a3b8' : '#f59e0b';
      ctx.lineWidth = 3.5;
      traceTrack();
      ctx.stroke();
      // Graduated engraved distance tick pips along parabolic track arc
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.34)' : 'rgba(15, 23, 42, 0.36)';
      ctx.lineWidth = 1;
      for (let tx = -3.0; tx <= 3.01; tx += 0.5) {
        const ty = a * tx * tx;
        const slope = 2 * a * tx;
        const lenN = Math.hypot(-slope, 1);
        const nx = -slope / lenN;
        const ny = 1 / lenN;
        const p1 = lab.toScreen(tx - nx * 0.14, ty - ny * 0.14);
        const p2 = lab.toScreen(tx - nx * (Math.abs(tx % 1) < 0.01 ? 0.27 : 0.20), ty - ny * (Math.abs(tx % 1) < 0.01 ? 0.27 : 0.20));
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      // Anodized end-stop safety bumper caps at left & right rail termini
      for (const sgn of [-1, 1]) {
        const tx = sgn * xMaxTrack;
        const ty = a * tx * tx;
        const pt = lab.toScreen(tx, ty);
        const ang = Math.atan2(-2 * a * tx, 1);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-4.5, -10, 9, 20, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-2, -6.5, 4, 13);
        ctx.restore();
      }
      ctx.restore();

      // Starting height dashed reference line & draggable handle on left track
      const x0 = -Math.sqrt(Math.max(0.05, state.h0) / a);
      const pH0L = lab.toScreen(x0, state.h0);
      const pH0R = lab.toScreen(-x0, state.h0);
      ctx.save();
      ctx.strokeStyle = PALETTE.blue;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pH0L.x, pH0L.y);
      ctx.lineTo(pH0R.x, pH0R.y);
      ctx.stroke();
      ctx.restore();

      lab.registerHandle('release_h0', x0, state.h0, (_wx, wy) => {
        const nh = clamp(Math.round(wy * 10) / 10, 0.5, 3.0);
        if (Math.abs(nh - state.h0) > 1e-4) {
          state.h0 = nh;
          this._resetTrack(state);
          if (state.syncUI) state.syncUI();
        }
      }, { radius: 18, color: PALETTE.blue, hint: 'Bırakma Yüksekliği' });

      // Tapered luminous trajectory trail
      if (state.trail && state.trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < state.trail.length; i++) {
          const p1 = lab.toScreen(state.trail[i - 1].x, state.trail[i - 1].y + 0.14);
          const p2 = lab.toScreen(state.trail[i].x, state.trail[i].y + 0.14);
          const frac = i / state.trail.length;
          ctx.strokeStyle = PALETTE.emerald;
          ctx.globalAlpha = frac * 0.55;
          ctx.lineWidth = 1.2 + frac * 3.0;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      const [px, pvx] = state.y;
      const py = a * px * px;
      const yp = 2 * a * px;
      const tangent = Math.hypot(1, yp);
      const vt = pvx * tangent;
      const radius = 0.19 + state.m * 0.015;
      const bodyX = px - radius * yp / tangent;
      const bodyY = py + radius / tangent;
      const bodySp = lab.toScreen(bodyX, bodyY);
      const sphereDrawn = drawSimSprite(ctx, 'chrome_sphere', bodySp.x, bodySp.y, radius * 2.1 * lab.scale, {
        angle: px / Math.max(0.08, radius),
        shadow: true,
        shadowBlur: 10,
        shadowOffsetY: 4
      });
      if (!sphereDrawn) {
        lab.drawMechanicsBody(bodyX, bodyY, radius, { color: PALETTE.amber });
      }

      // Tangential velocity vector
      if (Math.abs(vt) > 0.15) {
        const vScale = 0.22;
        lab.drawVector(bodyX, bodyY, pvx * vScale, pvx * yp * vScale, {
          color: PALETTE.emerald,
          label: 'Hız'
        });
      }

      // Studio Real-Time Energy Bar Meters Panel on the right (x: 3.9 .. 6.2)
      const e0 = Math.max(1e-4, state.m * CONST.g * state.h0);
      const ePot = clamp(state.m * CONST.g * py, 0, e0 * 1.05);
      const eTherm = clamp(state.eThermal || 0, 0, e0);
      const eKin = clamp(e0 - ePot - eTherm, 0, e0 * 1.05);
      const eMech = ePot + eKin;

      const rawTL = lab.toScreen(3.85, 3.35);
      const rawBR = lab.toScreen(6.35, 0.10);
      const pw = Math.max(132, rawBR.x - rawTL.x);
      const ph = Math.max(120, rawBR.y - rawTL.y);
      const panTL = {
        x: Math.min(rawTL.x, Math.max(12, lab.width - pw - 12)),
        y: rawTL.y
      };

      ctx.save();
      const darkBar = lab.isDark;
      ctx.fillStyle = darkBar ? 'rgba(13, 19, 32, 0.94)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = darkBar ? 'rgba(148, 163, 184, 0.28)' : '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(panTL.x, panTL.y, pw, ph, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = darkBar ? '#e2e8f0' : '#0f172a';
      ctx.font = '600 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Enerji Dağılımı (J)', panTL.x + pw * 0.5, panTL.y + 16);

      const bars = [
        { lbl: 'Pot.', val: ePot, col: '#3b82f6' },
        { lbl: 'Kin.', val: eKin, col: '#10b981' },
        { lbl: 'Isı', val: eTherm, col: '#f97316' },
        { lbl: 'Top.', val: eMech, col: '#6366f1' }
      ];
      const panBotY = panTL.y + ph;
      const barBaseY = panBotY - 26;
      const barMaxH = Math.max(40, ph - 58);
      const slotW = (pw - 20) / bars.length;
      const barW = Math.min(20, slotW * 0.56);

      bars.forEach((b, idx) => {
        const cx = panTL.x + 10 + slotW * (idx + 0.5);
        const frac = clamp(b.val / e0, 0, 1);
        const bh = Math.max(2, frac * barMaxH);

        ctx.fillStyle = darkBar ? 'rgba(148, 163, 184, 0.14)' : '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(cx - barW * 0.5, barBaseY - barMaxH, barW, barMaxH, 3);
        ctx.fill();

        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.roundRect(cx - barW * 0.5, barBaseY - bh, barW, bh, 3);
        ctx.fill();

        ctx.fillStyle = darkBar ? '#cbd5e1' : '#334155';
        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillText(`${fmt(b.val, 0)}`, cx, barBaseY - bh - 6);
        ctx.fillText(b.lbl, cx, panBotY - 10);
      });
      ctx.restore();

      // Analog speedometer positioned cleanly in upper-left clear of track & height labels
      lab.drawAnalogGauge(-4.52, lab.width < 520 ? 4.45 : 3.68, 0.62, Math.abs(vt), 8.0, 'Sürat', 'm/s', PALETTE.emerald, false);
      lab.queueLabel(`h₀ = ${fmt(state.h0, 1)} m`, x0 + 0.62, state.h0 + 0.24, { color: PALETTE.blue });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.4, 3.6, 7.6], [0, 1.4, 0]);

      const bench = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(8.2, 0.22, 2.2)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }))
      );
      bench.position.set(0, 0.05, 0);
      vp.simRoot.add(bench);

      const a = this._trackA;
      const railMaterial = vp.track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.82 }));
      const supportMaterial = pbrMat(vp, 'darkSteel');
      const trackY = x => 0.25 + a * x * x;
      for (const z of [-0.16, 0.16]) {
        const pts = Array.from({ length: 73 }, (_, i) => {
          const x = (i - 36) * 0.1;
          return new THREE.Vector3(x, trackY(x), z);
        });
        const curve = new THREE.CatmullRomCurve3(pts);
        const rail = new THREE.Mesh(vp.track(new THREE.TubeGeometry(curve,72,0.055,12,false)),railMaterial);
        rail.castShadow = true;
        vp.simRoot.add(rail);
      }
      const pedestalGeometry = vp.track(new THREE.BoxGeometry(0.35,0.10,0.86));
      const postGeometry = vp.track(new THREE.CylinderGeometry(0.058,0.083,1,14));
      const saddleGeometry = vp.track(new THREE.BoxGeometry(0.16,0.07,0.49));
      for (const x of [-3.36,-2.45,-1.44,0,1.44,2.45,3.36]) {
        const y = trackY(x);
        const post = new THREE.Mesh(postGeometry,supportMaterial);
        post.scale.y = Math.max(0.025,y-0.21);
        post.position.set(x,(y+0.17)/2,0);
        post.castShadow = true;
        const saddle = new THREE.Mesh(saddleGeometry,supportMaterial);
        saddle.position.set(x,y-0.064,0);
        const pedestal = new THREE.Mesh(pedestalGeometry,supportMaterial);
        pedestal.position.set(x,0.17,0);
        vp.simRoot.add(post,saddle,pedestal);
      }

      const ball = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.22, 24, 18)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.22 }))
      );
      vp.simRoot.add(ball);

      // Orange thermal friction wake puffs trailing along the rail when friction is active
      const wakeBeads = Array.from({ length: 5 }, (_, i) => {
        const mat = vp.track(new THREE.MeshBasicMaterial({
          color: 0xf97316, transparent: true, opacity: 0.7 - i * 0.12, depthWrite: false
        }));
        const bead = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095 - i * 0.012, 12, 10)), mat);
        bead.visible = false;
        vp.simRoot.add(bead);
        return bead;
      });

      // Bench rubber feet, rail cross-ties, end-stop spring bumpers, height ruler & center speed gate
      const footGeo = vp.track(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 14));
      const footMat = pbrMat(vp, 'castIron');
      for (const fx of [-3.75, 3.75]) {
        for (const fz of [-0.85, 0.85]) {
          const ft = new THREE.Mesh(footGeo, footMat);
          ft.position.set(fx, -0.06, fz);
          vp.simRoot.add(ft);
        }
      }
      const tieGeo = vp.track(new THREE.BoxGeometry(0.11, 0.045, 0.44));
      for (const tx of [-3.36, -2.45, -1.44, 0, 1.44, 2.45, 3.36]) {
        const tie = new THREE.Mesh(tieGeo, supportMaterial);
        tie.position.set(tx, trackY(tx) - 0.02, 0);
        vp.simRoot.add(tie);
      }
      const bumperMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 }));
      for (const bx of [-3.62, 3.62]) {
        const by = trackY(bx);
        const post = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.28, 0.48)), footMat);
        post.position.set(bx, by + 0.08, 0);
        const pad = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12)), bumperMat);
        pad.rotation.z = Math.PI / 2;
        pad.position.set(bx + (bx < 0 ? 0.07 : -0.07), by + 0.14, 0);
        vp.simRoot.add(post, pad);
      }
      // Center optical speed-gate arch at x = 0
      const gateArchMat = pbrMat(vp, 'darkSteel');
      for (const gz of [-0.34, 0.34]) {
        const gp = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.07, 0.72, 0.07)), gateArchMat);
        gp.position.set(0, 0.60, gz);
        vp.simRoot.add(gp);
      }
      const gateTop = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.09, 0.07, 0.76)), gateArchMat);
      gateTop.position.set(0, 0.96, 0);
      const gateLedMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const gateLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.045, 10, 8)), gateLedMat);
      gateLed.position.set(0, 0.96, 0.38);
      vp.simRoot.add(gateTop, gateLed);

      // Left height-reference ruler post + sliding cyan height collar
      const rulerPost = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.08, 2.2, 0.08)), pbrMat(vp, 'ruler'));
      rulerPost.position.set(-3.88, 1.25, -0.45);
      const hMarker = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(0.095, 0.025, 8, 20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }))
      );
      hMarker.rotation.x = Math.PI / 2;
      hMarker.position.set(-3.88, 0.5, -0.45);
      const ballLight = new THREE.PointLight(0xf59e0b, 0.7, 4.5);
      ballLight.position.set(0, 1.2, 0.6);
      vp.simRoot.add(rulerPost, hMarker, ballLight);

      const arrowV = vp.makeArrow3D(0x10b981, 0.032);
      const meter = addInstrumentDisplay(vp,vp.simRoot,[0.25,2.52,-0.68],2.25,0.72);
      const ctx3D = { ball, railMaterial, wakeBeads, arrowV, meter, hMarker, ballLight };
      this._ctx3D = ctx3D;
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.ball) return;
      const a = this._trackA;
      const [px, pvx] = Array.isArray(state.y) ? state.y : [0, 0];
      const mScale = clamp(0.76 + (state.m || 2) * 0.08, 0.78, 1.25);
      const rBall = 0.22 * mScale;
      const py = 0.25 + a * px * px + rBall + 0.004;
      ctx3D.ball.scale.setScalar(mScale);
      ctx3D.ball.position.set(px, py, 0);
      if (ctx3D.hMarker) ctx3D.hMarker.position.y = clamp(py, 0.25, 2.3);
      if (ctx3D.ballLight) {
        ctx3D.ballLight.position.set(px, py + 0.4, 0.6);
        ctx3D.ballLight.intensity = 0.45 + clamp(Math.abs(pvx) * 0.12, 0, 0.9);
      }

      // Mirror rail friction finish visually
      if (ctx3D.railMaterial) {
        if (state.surtunme === 'yuksek') {
          ctx3D.railMaterial.color.setHex(0xc2410c);
          ctx3D.railMaterial.roughness = 0.88;
          ctx3D.railMaterial.metalness = 0.15;
        } else if (state.surtunme === 'az') {
          ctx3D.railMaterial.color.setHex(0xd97706);
          ctx3D.railMaterial.roughness = 0.58;
          ctx3D.railMaterial.metalness = 0.45;
        } else {
          ctx3D.railMaterial.color.setHex(0x94a3b8);
          ctx3D.railMaterial.roughness = 0.24;
          ctx3D.railMaterial.metalness = 0.85;
        }
      }

      // Orange friction wake along the rail opposite velocity
      if (ctx3D.wakeBeads) {
        const showWake = state.surtunme !== 'yok' && Math.abs(pvx) > 0.18;
        const dir = pvx >= 0 ? -1 : 1;
        const intensity = state.surtunme === 'yuksek' ? 1.0 : 0.6;
        ctx3D.wakeBeads.forEach((bead, i) => {
          bead.visible = showWake;
          if (!showWake) return;
          const wx = clamp(px + dir * (0.18 + i * 0.16), -3.55, 3.55);
          const wy = 0.25 + a * wx * wx + 0.05;
          bead.position.set(wx, wy, 0);
          bead.material.opacity = clamp((0.72 - i * 0.12) * intensity * Math.min(1, Math.abs(pvx) / 3), 0.08, 0.82);
        });
      }

      const yp = 2 * a * px;
      ctx3D.arrowV.set([px, py + rBall + 0.05, 0], [pvx * 0.28, pvx * yp * 0.28, 0]);
      const values=this.measure(state).metrics;
      const energy=values.slice(0,3).map(item=>item.value);
      ctx3D.meter.paint(energy.join('/'),g=>{
        for (const [i, label] of ['Potansiyel','Kinetik','Isıl kayıp'].entries()) {
          g.font='600 36px system-ui';
          g.fillStyle=['#93c5fd','#86efac','#fdba74'][i];
          g.fillText(`${label}  ${energy[i]} J`,24,52+i*47);
        }
      });
    },
    render3D(vp, ctxOrState, maybeState) {
      const hasState = maybeState && typeof maybeState === 'object';
      const ctx3D = hasState ? (ctxOrState?.ball ? ctxOrState : (maybeState?.ball ? maybeState : (this._ctx3D || vp?._ctx3D))) : (this._ctx3D || vp?._ctx3D);
      const state = hasState ? (ctxOrState?.ball ? maybeState : ctxOrState) : ctxOrState;
      if (!ctx3D || !state) return;
      this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const a = this._trackA;
      const [px, pvx] = Array.isArray(state.y) ? state.y : [-Math.sqrt(state.h0 / a), 0];
      const py = a * px * px;
      const yp = 2 * a * px;
      const vt = Math.abs(pvx * Math.sqrt(1 + yp * yp));
      const e0 = state.m * CONST.g * state.h0;
      const ePot = state.m * CONST.g * py;
      const eTherm = state.surtunme === 'yok' ? 0 : clamp(state.eThermal || 0, 0, e0);
      const eKin = clamp(e0 - ePot - eTherm, 0, e0);
      const eMech = ePot + eKin;

      return {
        metrics: [
          { label: 'Potansiyel Enerji', value: fmt(ePot, 1), unit: 'J', energyKind: 'ep', joules: ePot },
          { label: 'Kinetik Enerji', value: fmt(eKin, 1), unit: 'J', energyKind: 'ek', joules: eKin },
          { label: 'Isıl Kayıp', value: fmt(eTherm, 1), unit: 'J', energyKind: 'eHeat', joules: eTherm },
          { label: 'Mekanik Enerji', value: fmt(eMech, 1), unit: 'J' },
          { label: 'Anlık Sürat', value: fmt(vt, 2), unit: 'm/s' }
        ],
        headers: ['Konum x (m)', 'Yükseklik (m)', 'Potansiyel (J)', 'Kinetik (J)', 'Isıl Kayıp (J)', 'Mekanik Enerji (J)'],
        row: [fmt(px, 2), fmt(py, 2), fmt(ePot, 1), fmt(eKin, 1), fmt(eTherm, 1), fmt(eMech, 1)],
        plot: {
          title: 'Konum ve Enerji Dağılımı',
          xLabel: 'Konum (m)',
          yLabel: 'Enerji (J)',
          xMin: -3.6,
          xMax: 3.6,
          yMin: 0,
          yMax: Math.max(20, Math.ceil(e0 * 1.15)),
          color: PALETTE.blue,
          curveFn: (xv) => state.m * CONST.g * a * xv * xv,
          primaryLabel: 'Potansiyel enerji',
          secondaryLabel: 'Kinetik enerji',
          secondaryFn: (xv) => Math.max(0, eMech - state.m * CONST.g * a * xv * xv),
          secondaryColor: PALETTE.emerald,
          point: { x: clamp(px, -3.6, 3.6), y: ePot }
        }
      };
    }
  }
];
