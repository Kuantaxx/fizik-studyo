import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Ek Simülasyonlar A (Mekanik + Elektromanyetizma)
 * FİZ.11.1.6, FİZ.11.1.7, FİZ.11.1.10,
 * FİZ.11.2.3, FİZ.11.2.4, FİZ.11.2.8, FİZ.11.2.6, FİZ.11.2.10, FİZ.11.2.11, FİZ.11.2.12
 */
import { CONST, clamp, lerp, deg2rad, rad2deg, fmt, sci, rk4Step, solveDryFriction, bankedTurnBalance, inductionCoilState, electromagnetForceN, electromagnetState } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addFieldBench3D, addFieldRotorStand3D } from '../../core/rigs3d_g11.js';
import { addBench, addBindingPostPair, addContactAO, addDialGauge, addInstrumentDisplay, addJumperCable, addLabPowerSupply, customMat, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

const CORE_MATERIALS = {
  iron: { name: 'Yumuşak Demir', muR: 400, bSat: 1.6, color: '#64748b' },
  steel: { name: 'Silisli Çelik', muR: 180, bSat: 1.4, color: '#475569' },
  air: { name: 'Hava Çekirdek', muR: 1, bSat: 100, color: '#38bdf8' }
};

function wireForce(st, angle = st.theta) {
  if (angle === 0 || angle === 180 || st.I === 0) return 0;
  return -st.B * st.I * st.L * Math.sin(deg2rad(angle));
}

function drawMagnetBar(lab, cx, cy, lenW, hW, flipNS = false) {
  lab.drawBarMagnet(cx, cy, lenW, hW, flipNS ? 0 : Math.PI);
}

function drawPoleShoeA(lab, wx, wy, wWorld, hWorld, pole, benchY) {
  const bottom = wy - hWorld / 2;
  const footY = benchY + 0.13;
  lab.drawBlock(wx, (bottom + footY) / 2, wWorld * 0.49, bottom - footY, { color: '#526a7a' });
  lab.drawBlock(wx, footY, wWorld * 0.94, 0.26, { color: '#334b5d' });
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const pw = wWorld * lab.scale;
  const ph = hWorld * lab.scale;
  const x0 = p.x - pw * 0.5;
  const y0 = p.y - ph * 0.5;
  const isN = pole === 'N';

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.roundRect(x0 + 3.5, y0 + 4.5, pw, ph, 6);
  ctx.fill();

  const grad = ctx.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
  if (isN) {
    grad.addColorStop(0, '#f87171');
    grad.addColorStop(0.3, '#dc2626');
    grad.addColorStop(0.7, '#b91c1c');
    grad.addColorStop(1, '#7f1d1d');
  } else {
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.3, '#2563eb');
    grad.addColorStop(0.7, '#1d4ed8');
    grad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x0, y0, pw, ph, 6);
  ctx.fill();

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
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x0 + 0.8, y0 + 0.8, pw - 1.6, ph - 1.6, 5.5);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1.5;
  ctx.shadowBlur = 1.5;
  ctx.fillText(pole, p.x, p.y + 0.5);
  ctx.restore();
}

function drawTubularDynamometer(lab, hookX, pullX, yWorld, forceVal, maxForce = 80) {
  lab.drawDynamometer(hookX, yWorld, pullX, yWorld, forceVal, maxForce, {
    color: PALETTE.amber,
    halfH: 11,
    coils: 7,
    springWidth: 0.18
  });
}

function fluxSection(B, A, thetaDeg) {
  const count = clamp(Math.round(B * 7) + 3, 5, 15);
  const loopHalf = 1.44 * Math.sqrt(A / 0.20);
  const cosine = thetaDeg === 90 ? 0 : Math.cos(deg2rad(thetaDeg));
  const projectedHalf = loopHalf * Math.abs(cosine);
  const offsets = Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * 2.9);
  const crossing = offsets.map(offset => Math.abs(offset) < projectedHalf);
  return { offsets, crossing, loopHalf, projectedHalf, fluxWb: B * A * cosine,
    totalLines: count, piercingCount: crossing.filter(Boolean).length };
}

export const GRADE11_EXTRA_A = [
  {
    code: 'FİZ.11.2.7',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Elektromıknatısların Kullanım Alanları',
    skill: 'FBAB1 • Elektromıknatıs Uygulamalarında Bilgi Toplama (KB2.6)',
    outcome: 'Elektromıknatısların kullanım alanlarına ilişkin kaynak bulur, bilgiyi doğrular ve kaydeder.',
    context: 'Bir hurda vinci demir parçalarını tutar ve bırakır. Elektromekanik rölede ise bobin, yaylı bir hareketli parçayı çekerek başka bir devrenin kontağını kapatır.',
    steps: [
      'Tahmin Et: Hurda vincinde ve elektromekanik rölede bobinden geçen akım açılıp kesildiğinde ortak olarak hangi fiziksel etki devreye girer?',
      'Gözle: Her iki düzenekte bobin akımını kesik ve var konumları arasında değiştirerek yükün ve röle kontağının hareketini izle.',
      'Açıkla: Akımla kontrol edilebilen geçici mıknatıslanmanın kaldırma ve anahtarlama görevlerinde nasıl farklı amaçlarla kullanıldığını açıkla.'
    ],
    sources: [
      { label: 'OpenStax · Elektromıknatıs örnekleri', url: 'https://openstax.org/books/college-physics-ap-courses/pages/22-2-ferromagnets-and-electromagnets' },
      { label: 'OMRON · Elektromekanik röle', url: 'https://www.ia.omron.com/support/guide/36/introduction.html' }
    ],
    misconception: 'Her elektromıknatıs aynı görevi yapar düşüncesi. Alanın oluşturduğu hareket vince yük kaldırma, röleye kontak açıp kapama olanağı verir.',
    boundary: 'Zaman gecikmeleri ve artık mıknatıslanma ihmal edilir. Röle normalde açık kontaklıdır.',
    legend: [
      { color: PALETTE.amber, label: 'Enerjilenen Bobin' },
      { color: PALETTE.cyan, label: 'Manyetik Alan' },
      { color: PALETTE.emerald, label: 'Yük / Kontak Devresi' }
    ],
    controls: [
      { id: 'device', label: 'Düzenek', type: 'select', default: 'crane', options: [
        { value: 'crane', label: 'Hurda vinci' }, { value: 'relay', label: 'Elektromekanik röle' }
      ] },
      { id: 'powered', label: 'Bobin akımı', type: 'select', default: 0, options: [
        { value: 0, label: 'Kesik' }, { value: 1, label: 'Var' }
      ] },
      { id: 'coilCurrent', label: 'Akım Şiddeti', visibleWhen: (st) => Number(st.powered) === 1, min: 0.5, max: 5, step: 0.5, default: 3, unit: 'A' },
      { id: 'turns', label: 'Sarım Sayısı', visibleWhen: (st) => Number(st.powered) === 1, min: 100, max: 600, step: 50, default: 300, unit: 'sarım' },
      { id: 'loadKg', label: 'Demir Yük Kütlesi', visibleWhen: (st) => st.device === 'crane', min: 100, max: 1500, step: 100, default: 600, unit: 'kg' }
    ],
    presets: [
      { label: 'Vinç · Akım Kesik', values: { device: 'crane', powered: 0, coilCurrent: 3, turns: 300, loadKg: 600 } },
      { label: 'Vinç · Akım Var', values: { device: 'crane', powered: 1, coilCurrent: 3, turns: 300, loadKg: 600 } },
      { label: 'Vinç · Aşırı Yük', values: { device: 'crane', powered: 1, coilCurrent: 2, turns: 250, loadKg: 1300 } },
      { label: 'Röle · Akım Kesik', values: { device: 'relay', powered: 0, coilCurrent: 3, turns: 300 } },
      { label: 'Röle · Akım Var', values: { device: 'relay', powered: 1, coilCurrent: 3, turns: 300 } }
    ],
    probe: {
      question: 'Normalde açık bir elektromekanik rölenin kontağını ne hareket ettirir?',
      options: ['Yükün tükettiği ışık', 'Bobin telinin ağırlığı', 'Kontak üzerindeki su basıncı', 'Bobinin ürettiği manyetik kuvvet'],
      correct: 3,
      explanation: 'Bobinden akım geçtiğinde oluşan alan hareketli demir parçayı çeker. Bu hareket kontağı kapatır.'
    },
    init(st) {
      st.liftPos = 0;
      const { isCrane, ok } = electromagnetState(st);
      st.relayPos = !isCrane && ok ? 1 : 0;
    },
    update(st, dt) {
      const { isCrane, ok } = electromagnetState(st);
      const liftTarget = isCrane && ok ? 1 : 0;
      const relayTarget = !isCrane && ok ? 1 : 0;
      const d = clamp(dt || 0, 0, 0.05);
      st.animT = (st.animT || 0) + d;
      const step = Math.min(1, d * 3.5);
      st.liftPos = (st.liftPos ?? liftTarget) + (liftTarget - (st.liftPos ?? liftTarget)) * step;
      st.relayPos = (st.relayPos ?? relayTarget) + (relayTarget - (st.relayPos ?? relayTarget)) * step;
    },
    render2D(lab, st) {
      const { isCrane, active, I, N, visibleTurns, ni, fMagN, loadKg, loadG, ok } = electromagnetState(st);
      const canLift = isCrane && ok;
      const canClose = !isCrane && ok && (st.relayPos ?? 1) >= 0.995;
      const liftFrac = clamp(Number(st.liftPos ?? (canLift ? 1 : 0)), 0, 1);
      const relayFrac = canClose ? 1 : clamp(st.relayPos ?? 0, 0, 1);
      const { colors, ctx } = lab;
      const steel = lab.isDark ? '#687d91' : '#5d7186';
      const brass = '#ac7537';
      const stateColor = lab.isDark ? '#fcd34d' : '#854d0e';
      lab.setView(0, 0, 11.3, '', 7);
      lab.drawStudioBay({ mode: 'em' });

      lab.queueLabel(isCrane ? 'Hurda vinci' : 'Elektromekanik röle', 0, 2.96, {
        color: colors.text, bold: true, size: 15
      });

      if (isCrane) {
        const zoneLeft = lab.toScreen(-2.50, -2.78);
        const zoneRight = lab.toScreen(2.80, -2.78);
        const zoneWidth = zoneRight.x - zoneLeft.x;
        ctx.save();
        ctx.fillStyle = '#344843';
        ctx.beginPath();
        ctx.roundRect(zoneLeft.x, zoneLeft.y - 7, zoneWidth, 12, 3);
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = '#bd9d68';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = zoneLeft.x; x < zoneRight.x + 10; x += 11) {
          ctx.moveTo(x - 5, zoneLeft.y + 4);
          ctx.lineTo(x + 6, zoneLeft.y - 7);
        }
        ctx.stroke();
        ctx.restore();
        const craneX = 0.1;
        const magnetY = -1.28 + liftFrac * 1.96;
        const magnetBottom = magnetY - 0.72;
        // Glowing magnetic field loops around electromagnet scaled by N·I strength
        if (active) {
          const pMag = lab.toScreen(craneX, magnetY - 0.18);
          const niScale = clamp(ni / 900, 0.45, 1.85);
          const pulse = 1 + 0.04 * Math.sin((st.animT || 0) * 5.2);
          ctx.save();
          for (const rx of [0.85 * niScale, 1.25 * niScale]) {
            ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(2, 132, 199, 0.36)';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.ellipse(pMag.x, pMag.y + 8, rx * pulse * lab.scale, 0.62 * niScale * pulse * lab.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          const glowR = clamp(0.95 * niScale, 0.55, 1.75) * lab.scale;
          const glow = ctx.createRadialGradient(pMag.x, pMag.y + 12, 8, pMag.x, pMag.y + 12, glowR);
          glow.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
          glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pMag.x, pMag.y + 12, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Industrial truss gantry mast & boom with diagonal cross-bracing
        const drawTrussSegment = (x1, y1, x2, y2, thickness, segments) => {
          const p1 = lab.toScreen(x1, y1);
          const p2 = lab.toScreen(x2, y2);
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * thickness * 0.5;
          const ny = (dx / len) * thickness * 0.5;
          ctx.save();
          // Outer steel chords
          ctx.strokeStyle = lab.isDark ? '#eab308' : '#ca8a04';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p1.x + nx, p1.y + ny); ctx.lineTo(p2.x + nx, p2.y + ny);
          ctx.moveTo(p1.x - nx, p1.y - ny); ctx.lineTo(p2.x - nx, p2.y - ny);
          ctx.stroke();
          // Zig-zag interior lattice
          ctx.strokeStyle = lab.isDark ? 'rgba(250, 204, 21, 0.72)' : 'rgba(161, 98, 7, 0.78)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i <= segments; i++) {
            const u = i / segments;
            const px = p1.x + dx * u + (i % 2 === 0 ? nx : -nx);
            const py = p1.y + dy * u + (i % 2 === 0 ? ny : -ny);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        };
        // Concrete/steel pedestal base + diagonal gusset knee brace
        lab.drawLabBench(-2.68, -5.2, 4.6, { thickness: 0.28, ticks: false, material: 'steel' });
        drawTrussSegment(-3.58, -2.35, -3.58, 2.02, 22, 10);
        drawTrussSegment(-3.82, 1.97, 1.85, 1.97, 20, 12);
        // Diagonal steel corner strut from mast to boom
        const pMastKnee = lab.toScreen(-3.36, 0.72);
        const pBoomKnee = lab.toScreen(-2.05, 1.84);
        ctx.save();
        ctx.strokeStyle = lab.isDark ? '#facc15' : '#a16207';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(pMastKnee.x, pMastKnee.y); ctx.lineTo(pBoomKnee.x, pBoomKnee.y); ctx.stroke();
        ctx.restore();
        lab.drawBlock(-3.57, -2.42, 1.55, 0.34, { color: '#334155' });
        // Control cabinet with power status LED on crane mast
        lab.drawBlock(-3.58, -0.45, 0.64, 0.68, { color: '#1e293b' });
        const pLed = lab.toScreen(-3.58, -0.45);
        ctx.save();
        ctx.fillStyle = active ? '#10b981' : '#ef4444';
        ctx.shadowColor = active ? '#10b981' : '#ef4444';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pLed.x, pLed.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Motorized trolley carriage on boom
        lab.drawBlock(craneX, 1.72, 1.32, 0.36, { color: '#334155' });
        lab.drawPulley(craneX, 1.51, 0.22);
        lab.drawCord(craneX - 0.18, 1.51, craneX - 0.18, magnetY + 0.24, '#475569');
        lab.drawCord(craneX + 0.18, 1.51, craneX + 0.18, magnetY + 0.24, '#475569');
        lab.drawBlock(craneX, magnetY - 0.18, 0.78, 0.88, { color: steel });
        lab.drawCopperCoil(craneX, magnetY - 0.16, 0.82, 0.56, visibleTurns);
        lab.drawBlock(craneX, magnetBottom + 0.1, 1.72, 0.26, { color: active ? '#0284c7' : '#364655' });
        const feY = canLift ? magnetBottom - 0.02 : -2.47;
        const pScrap = lab.toScreen(craneX, feY);
        const scrapW = clamp((2.15 + clamp((loadKg - 600) / 2800, -0.22, 0.42)) * lab.scale, 86, 178);
        const scrapDrawn = drawSimSprite(ctx, 'scrap_car', pScrap.x, pScrap.y, scrapW, {
          maxH: clamp(0.92 * lab.scale, 36, 76),
          anchorY: canLift ? 'top' : 'bottom',
          angle: canLift ? 0 : -0.05,
          shadow: true,
          shadowBlur: 9,
          shadowOffsetY: 3
        });
        if (!scrapDrawn) {
          lab.drawBlock(craneX, canLift ? magnetBottom - 0.18 : -2.21, 1.38 + clamp((loadKg - 600) / 3000, -0.25, 0.35), 0.38, { color: '#475569', label: `${loadKg} kg Fe`, angleRad: canLift ? 0 : -0.05 });
        } else {
          lab.queueLabel(`${loadKg} kg Fe`, craneX + 1.55, canLift ? magnetBottom - 0.45 : -2.02, { color: PALETTE.amber, size: 10.2, bold: true });
        }
        for (const [x, y, width, angle] of [[-1.58, -2.33, 0.78, 0.14], [1.46, -2.34, 0.72, -0.15], [2.15, -2.34, 0.38, 0.18]]) {
          lab.drawBlock(x, y, width, 0.23, { color: '#64748b', angleRad: angle });
        }
        lab.drawBlock(0.13, -2.57, 4.94, 0.19, { color: '#334155' });
        lab.queueLabel(`Bobin: ${fmt(I, 1)} A · ${N} sarım`, 2.38, magnetY - 0.24, { color: colors.text });
        const craneStatus = !active ? 'Akım kesik — Demir yük tablaya bırakıldı' : (canLift ? `Yük kaldırıldı (F = ${fmt(fMagN / 1000, 2)} kN ≥ G = ${fmt(loadG / 1000, 2)} kN)` : `Aşırı yük! (F = ${fmt(fMagN / 1000, 2)} kN < G = ${fmt(loadG / 1000, 2)} kN)`);
        lab.queueLabel(craneStatus, 0, -2.99, { color: !active ? colors.text : (canLift ? PALETTE.emerald : PALETTE.red), bold: true });
      } else {
        const path = (points, color) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          points.forEach(([x, y], i) => {
            const point = lab.toScreen(x, y);
            if (i === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
          });
          ctx.stroke();
          ctx.restore();
        };
        const panel = lab.toScreen(-4.73, 2.28);
        const end = lab.toScreen(4.48, -2.46);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.38)';
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(panel.x, panel.y, end.x - panel.x, end.y - panel.y, 7);
        ctx.fill();
        ctx.stroke();
        const split = lab.toScreen(0.02, 0);
        ctx.strokeStyle = lab.isDark ? '#557571' : '#9eb7ab';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(split.x, panel.y + 7);
        ctx.lineTo(split.x, end.y - 7);
        ctx.stroke();
        ctx.restore();
        const controlColor = lab.isDark ? '#91bbd7' : '#33586e';
        const loadColor = lab.isDark ? '#edbd6b' : '#98622a';
        const ironX = -1.21;
        const contactX = 0.52;
        const contactY = 0.47;
        const endY = 1.03 - relayFrac * (1.03 - contactY);
        const pivot = [-2.2, 1.19];
        const tip = [contactX - 0.09, endY];
        const pivotAngle = Math.atan2(tip[1] - pivot[1], tip[0] - pivot[0]);
        const pivotLength = Math.hypot(tip[0] - pivot[0], tip[1] - pivot[1]);

        const tSpring = (-1.61 - pivot[0]) / (tip[0] - pivot[0]);
        const springAttachY = pivot[1] + tSpring * (tip[1] - pivot[1]) + 0.08;

        path([[-1.61, -0.17], [-3.48, -0.17], [-3.48, -1.61], [-2.5, -1.61]], controlColor);
        path([[-2.5, -2.15], [-2.05, -2.15]], controlColor);
        path([[-1.45, -2.15], [-0.58, -2.15], [-0.58, -0.96], [-0.74, -0.96]], controlColor);
        lab.drawCircuitTerminal(-2.5, -1.61, controlColor);
        lab.drawCircuitTerminal(-2.5, -2.15, controlColor);
        lab.drawBlock(-2.5, -1.88, 0.68, 0.28, { color: '#334458' });
        // Coil circuit switch (closes when active, opens when powered = 0)
        lab.drawCircuitTerminal(-2.05, -2.15, controlColor);
        lab.drawCircuitTerminal(-1.45, -2.15, controlColor);
        path(active
          ? [[-2.05, -2.15], [-1.45, -2.15]]
          : [[-2.05, -2.15], [-1.52, -1.80]], active ? '#34d399' : '#f87171');
        lab.drawBlock(ironX, -0.71, 0.71, 1.72, { color: steel });
        lab.drawCopperCoil(ironX, -0.55, 0.72, 0.98, visibleTurns);
        lab.drawBlock(ironX, -1.5, 1.47, 0.27, { color: '#435468' });

        const bulbX = 2.87;
        const bulbY = 0.1;
        const bulbR = 0.41;
        const sockY = bulbY - 1.42 * bulbR;
        const sockL = bulbX - 0.82 * bulbR;
        const sockR = bulbX + 0.82 * bulbR;
        path([[contactX, contactY], [1.52, contactY], [1.52, sockY], [sockL, sockY]], loadColor);
        path([[sockR, sockY], [3.83, sockY], [3.83, -1.86], [2.4, -1.86]], loadColor);
        path([[1.75, -1.86], [0.08, -1.86], [0.08, -2.32], [-4.27, -2.32], [-4.27, 1.19], pivot], loadColor);
        lab.drawBlock(2.08, -1.86, 0.65, 0.33, { color: '#5a4939' });
        lab.drawCircuitTerminal(1.75, -1.86, loadColor);
        lab.drawCircuitTerminal(2.4, -1.86, loadColor);
        lab.drawBlock(-1.61, 2.16, 0.44, 0.08, { color: steel });
        lab.drawSpring(-1.61, springAttachY, -1.61, 2.12, 6, 0.16, colors.metal);
        lab.drawBlock((pivot[0] + tip[0]) / 2, (pivot[1] + tip[1]) / 2, pivotLength, 0.17, { color: steel, angleRad: pivotAngle });
        lab.drawCircuitTerminal(...pivot, brass);
        lab.drawCircuitTerminal(contactX, contactY, loadColor);
        lab.drawIncandescentBulb(bulbX, bulbY, bulbR, canClose ? 0.86 : 0);
        lab.queueLabel('Geri dönüş yayı', -1.16, 2.4, { color: colors.text });
        lab.queueLabel(`Bobin (${fmt(I, 1)} A · ${N} sarım)`, -1.4, -2.65, { color: controlColor });
        lab.queueLabel(active ? 'Anahtar kapalı' : 'Anahtar açık', -1.75, -1.52, { color: active ? '#34d399' : '#f87171', size: 11 });
        lab.queueLabel(canClose ? 'Kontak kapalı' : (active ? 'Çekim yetersiz' : 'Kontak açık'), 1.81, 1.17, { color: canClose ? PALETTE.emerald : loadColor, bold: true });
        lab.queueLabel('Yük devresi', 2.17, -2.6, { color: loadColor });
      }
      lab.queueLabel(active ? 'Bobin akımı var' : 'Bobin akımı kesik', 0, isCrane ? 2.45 : -3.01, {
        color: active ? stateColor : colors.textMuted
      });
      const pwrNow = Number(st.powered) === 1 ? 1 : 0;
      const devOrder = ['crane', 'relay'];
      const dIdx = Math.max(0, devOrder.indexOf(st.device));
      lab.registerScrubHandle(
        'em_power',
        isCrane ? -3.1 : -1.75,
        isCrane ? -0.4 : -0.85,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : pwrNow;
          st.powered = clamp(Math.round(base + dxPx / 48), 0, 1);
          st.syncUI?.();
        },
        { radius: 22, color: pwrNow ? '#34d399' : '#f87171', axis: 'x', hint: '⇄ Akım anahtarı', getValue: () => pwrNow }
      );
      lab.registerScrubHandle(
        'em_device',
        isCrane ? 3.2 : 2.15,
        isCrane ? 1.85 : 2.15,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : dIdx;
          st.device = devOrder[clamp(Math.round(base + dxPx / 48), 0, 1)];
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Vinç / Röle', getValue: () => dIdx }
      );
    },
    measure(st) {
      const { isCrane: crane, I, N, ni, fMagN, threshN, ok, result } = electromagnetState(st);
      return {
        metrics: [
          { label: 'Manyetik Çekme', value: fmt(fMagN / 1000, 2), unit: 'kN' },
          { label: crane ? 'Yük Ağırlığı' : 'Yay Eşiği', value: fmt(threshN / 1000, 2), unit: 'kN' },
          { label: 'Amper-Sarım (N·I)', value: fmt(ni, 0), unit: 'A·sarım' },
          { label: 'Sonuç', value: result, unit: '' }
        ],
        headers: ['Düzenek', 'Akım (A)', 'Sarım', 'F_m (kN)', 'Eşik (kN)', 'Sonuç'],
        row: [crane ? 'Vinç' : 'Röle', fmt(I, 1), N, fmt(fMagN / 1000, 2), fmt(threshN / 1000, 2), result],
        plot: {
          title: 'Manyetik Çekme Kuvveti – Amper-Sarım',
          xLabel: 'Amper-Sarım (A·sarım)',
          yLabel: 'Kuvvet (kN)',
          xMin: 0,
          xMax: 3000,
          yMin: 0,
          yMax: Math.max(25, threshN / 1000 * 1.4, fMagN / 1000 * 1.25),
          color: ok ? PALETTE.emerald : PALETTE.red,
          primaryLabel: 'Elektromıknatıs çekimi',
          secondaryLabel: crane ? 'Yük ağırlığı (G)' : 'Yay eşiği',
          secondaryColor: PALETTE.amber,
          curveFn: (xNi) => electromagnetForceN(xNi) / 1000,
          secondaryFn: () => threshN / 1000,
          point: { x: ni, y: fMagN / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.6 — Dinamometreli Kızak: Statik Eşik ve Kinetik Sürtünme
   * ========================================================================= */
  {
    code: 'FİZ.11.1.6',
    photogateX: s => s.x,
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Statik, Kinetik Sürtünme ve Temas Alanı',
    skill: 'FBAB8 • Veri ve Grafik Yorumlama',
    outcome: 'Duran ve kayan cisimlerde sürtünme kuvvetini deneyle karşılaştırır.',
    context: 'Yatay düzlemde dinamometre ile çekilen kızağın harekete geçme eşiği, kayma sürtünmesi ve geniş/dar temas yüzeyi karşılaştırması.',
    steps: [
      'Tahmin Et: Masa üzerinde duran bir kızağa küçük bir kuvvet uyguladığında statik sürtünme her zaman maksimum değerinde midir?',
      'Gözle: Uygulanan kuvveti sıfırdan başlayarak artır; kızak harekete geçmeden önce ve geçtikten sonra sürtünme kuvvetini grafikte izle.',
      'Açıkla: Statik sürtünmenin eşiğe kadar uygulanan kuvvete neden uyum sağladığını, kayma başlayınca kinetik sürtünmenin farkını açıkla.'
    ],
    misconception: 'Statik sürtünme kuvvetinin daima maksimum sınır değerinde olduğu sanılır. Oysa statik sürtünme uygulanan kuvvete eşit ve zıt olup yalnızca kopma eşiğinde maksimum değerine ulaşır.',
    boundary: 'Coulomb kuru sürtünme modeli geçerlidir; kinetik sürtünme katsayısı statik katsayıdan küçük veya eşit kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Uygulanan Kuvvet' },
      { color: PALETTE.orange, label: 'Sürtünme Kuvveti' },
      { color: PALETTE.emerald, label: 'Normal Kuvvet' }
    ],
    controls: [
      { id: 'fApp', label: 'Uygulanan Kuvvet', min: 0, max: 80, step: 1, default: 20, unit: 'N' },
      { id: 'm', label: 'Kızak Kütlesi', min: 1, max: 10, step: 0.5, default: 5, unit: 'kg' },
      { id: 'muS', label: 'Statik Katsayı', min: 0.2, max: 0.9, step: 0.05, default: 0.6, unit: '' },
      { id: 'muK', label: 'Kinetik Katsayı', min: 0.1, max: 0.7, step: 0.05, default: 0.35, unit: '' },
      {
        id: 'contactFace',
        type: 'select',
        label: 'Temas Yüzeyi',
        default: 'wide',
        options: [
          { value: 'wide', label: 'Geniş Yüzey (2A)' },
          { value: 'narrow', label: 'Dar Yüzey (A)' }
        ]
      }
    ],
    presets: [
      { label: 'Statik Denge', values: { fApp: 20, m: 5, muS: 0.6, muK: 0.35, contactFace: 'wide' } },
      { label: 'Kopma Eşiği', values: { fApp: 29, m: 5, muS: 0.6, muK: 0.35, contactFace: 'wide' } },
      { label: 'Kinetik Kayma', values: { fApp: 35, m: 5, muS: 0.6, muK: 0.35, contactFace: 'wide' } },
      { label: 'Dar Yüzey', values: { fApp: 35, m: 5, muS: 0.6, muK: 0.35, contactFace: 'narrow' } }
    ],
    probe: {
      question: 'Yatay düzlemdeki 5 kg\'lık cisme (statik katsayı 0,6, kinetik katsayı 0,4, yer çekimi ivmesi 10 m/s²) yatay 20 N kuvvet uygulanıyor. Cisme etki eden sürtünme kuvveti kaç Newton\'dur?',
      options: ['0 N', '20 N', '30 N', '50 N'],
      correct: 1,
      explanation: 'Statik sürtünmenin maksimum değeri 30 N\'dur. Uygulanan 20 N kuvvet eşiği aşamadığı için cisim durur ve statik sürtünme kuvveti uygulanan kuvvete eşit (20 N) olur.'
    },
    init(st) {
      st.x = -2.0;
      st.v = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (st.muK > st.muS) st.muK = st.muS;
      if (id === 'm' || id === 'muS' || id === 'muK' || st.finished) {
        st.x = -2.0;
        st.v = 0;
        st.finished = false;
      }
    },
    update(st, dt) {
      if (st.finished) return;
      const N = st.m * CONST.g;
      const effMuK = Math.min(st.muK, st.muS);
      const res = solveDryFriction(st.fApp, N, st.muS, effMuK, st.v);
      const a = res.fNet / st.m;
      if (res.isSliding) {
        const nextV = st.v + a * dt;
        const elapsed = nextV < 0 && a < 0 ? -st.v / a : dt;
        st.x += st.v * elapsed + 0.5 * a * elapsed ** 2;
        if (st.x >= 3.6) {
          st.x = 3.6;
          st.v = 0;
          st.finished = true;
          return;
        }
        if (st.v > 0 && nextV <= 0 && st.fApp <= res.fsMax) {
          st.v = 0;
        } else {
          st.v = Math.max(0, nextV);
        }
      } else {
        st.v = 0;
      }
    },
    render2D(lab, st) {
      const isNarrow = st.contactFace === 'narrow';
      const bw = isNarrow ? 0.95 : 1.85;
      const bh = isNarrow ? 1.85 : 0.95;
      const bx = st.x ?? -2.0;
      const by = bh * 0.5;
      const pullY = isNarrow ? 0.62 : by;
      const stretch = 1.15 + (st.fApp / 80) * 1.45;
      const hookX = bx + bw * 0.5;
      const pullX = hookX + stretch;
      const fScale = 0.042;
      const right = Math.max(6.75, pullX + st.fApp * fScale + 0.48);
      lab.setView((right - 6.75) / 2, 1.15, right + 6.75, '', 6.35);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const N = st.m * CONST.g;
      const effMuK = Math.min(st.muK, st.muS);
      const res = solveDryFriction(st.fApp, N, st.muS, effMuK, st.v);

      // Photorealistic laboratory track bench + uç stoperleri
      lab.drawLabBench(0, -6.5, 6.5, { thickness: 0.36, ticks: true, material: 'steel' });
      ctx.save();
      for (const endX of [-6.35, 6.35]) {
        const pe = lab.toScreen(endX, 0);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pe.x - 5, pe.y - 12, 10, 12, [2, 2, 0, 0]);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // A force threshold scale gives the pull test its own instrument face (centered between analog gauges).
      if (lab.width - lab.insets.left - lab.insets.right > 460) {
        const meterLeft = lab.toScreen(-2.35, 2.95);
        const meterRight = lab.toScreen(2.35, 2.95);
        const w = meterRight.x - meterLeft.x;
        const ratio = clamp(st.fApp / Math.max(1, res.fsMax), 0, 1.5);
        const scaleW = w - 16;
        ctx.save();
        ctx.fillStyle = '#172a2d';
        ctx.beginPath();
        ctx.roundRect(meterLeft.x, meterLeft.y, w, 31, 3);
        ctx.fill();
        ctx.font = '600 10px Outfit, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e5efec';
        ctx.fillText('Kuvvet / statik sınır', meterLeft.x + 8, meterLeft.y + 12, scaleW);
        ctx.fillStyle = '#37555a';
        ctx.fillRect(meterLeft.x + 8, meterLeft.y + 20, scaleW, 4);
        ctx.fillStyle = ratio > 1 ? '#f3af7b' : '#77cbbb';
        ctx.fillRect(meterLeft.x + 8, meterLeft.y + 20, scaleW * ratio / 1.5, 4);
        ctx.fillStyle = '#f4eee0';
        ctx.fillRect(meterLeft.x + 8 + scaleW / 1.5, meterLeft.y + 17, 1, 11);
        ctx.restore();
      }
      // Textured high-friction emery/rubber strip bonded to lab benchtop
      const pTrackL = lab.toScreen(-6.2, 0.03);
      const pTrackR = lab.toScreen(6.2, 0.03);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(245, 158, 11, 0.32)' : 'rgba(180, 83, 9, 0.32)';
      ctx.lineWidth = 4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(pTrackL.x, pTrackL.y);
      ctx.lineTo(pTrackR.x, pTrackR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Friction pad micro-asperity contact glow under sled
      const pPadL = lab.toScreen(bx - bw * 0.48, 0.02);
      const pPadR = lab.toScreen(bx + bw * 0.48, 0.02);
      ctx.strokeStyle = res.isSliding ? PALETTE.red : PALETTE.amber;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(pPadL.x, pPadL.y);
      ctx.lineTo(pPadR.x, pPadR.y);
      ctx.stroke();

      // Subtle motion streaks behind sled when sliding
      if (res.isSliding && st.v > 0.25) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 3; k++) {
          const sy = by - 0.28 + k * 0.28;
          const s1 = lab.toScreen(bx - bw * 0.55 - 0.15, sy);
          const s2 = lab.toScreen(bx - bw * 0.55 - clamp(st.v * 0.16, 0.25, 0.9), sy);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      lab.drawBlock(bx, by, bw, bh, {
        color: res.isSliding ? '#2563eb' : '#4f46e5',
        label: `${fmt(st.m, 1)} kg`
      });

      // Calibrated tubular spring dynamometer attached to right side of block
      drawTubularDynamometer(lab, hookX, pullX, pullY, st.fApp, 80);

      if (st.fApp > 0.2) {
        lab.drawVector(pullX, pullY, st.fApp * fScale, 0, { color: PALETTE.red, label: 'F' });
      }
      if (Math.abs(res.friction) > 0.2) {
        lab.drawVector(bx - bw * 0.5, 0.14, res.friction * fScale, 0, {
          color: PALETTE.orange,
          label: res.isSliding ? 'f_k' : 'f_s'
        });
      }
      const nLen = clamp(N * 0.02, 0.78, 1.55);
      lab.drawVector(bx, by + bh * 0.5, 0, nLen, { color: PALETTE.emerald, label: 'N' });
      lab.drawVector(bx, by - bh * 0.5, 0, -nLen, { color: PALETTE.slate, label: 'G' });

      // Live Analog Dynamometer Force Gauge & Friction Gauge in upper corners
      lab.drawAnalogGauge(-4.5, 2.55, 0.78, st.fApp, 80, 'Çekme (F)', 'N', PALETTE.red, false);
      lab.drawAnalogGauge(4.5, 2.55, 0.78, Math.abs(res.friction), 80, 'Sürtünme (f)', 'N', PALETTE.orange, false);

      // Direct drag handle on dynamometer pull ring to adjust applied force fApp
      lab.registerHandle('pull_force', pullX, pullY, (wx) => {
        const rawStretch = clamp(wx - hookX, 1.15, 2.60);
        st.fApp = Math.round(((rawStretch - 1.15) / 1.45) * 80);
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.red, hint: 'Çekme Kuvveti (F)' });

      const faceTag = isNarrow ? 'Dar Yüzey (A)' : 'Geniş Yüzey (2A)';
      lab.queueLabel(`${res.isSliding ? 'Kinetik Kayma' : 'Statik Denge'} · ${faceTag}`, 0, 3.25, {
        color: res.isSliding ? PALETTE.emerald : PALETTE.amber
      });
    },
    measure(st) {
      const N = st.m * CONST.g;
      const effMuK = Math.min(st.muK, st.muS);
      const res = solveDryFriction(st.fApp, N, st.muS, effMuK, st.v);
      const a = res.fNet / st.m;
      return {
        metrics: [
          { label: 'Sürtünme', value: fmt(Math.abs(res.friction), 1), unit: 'N' },
          { label: 'Statik Eşik', value: fmt(res.fsMax, 1), unit: 'N' },
          { label: 'Kinetik Sürtünme', value: fmt(res.fkMag, 1), unit: 'N' },
          { label: 'İvme', value: fmt(a, 2), unit: 'm/s²' }
        ],
        headers: ['F (N)', 'f_eşik (N)', 'fₖ (N)', 'f_aktif (N)', 'a (m/s²)'],
        row: [fmt(st.fApp, 1), fmt(res.fsMax, 1), fmt(res.fkMag, 1), fmt(Math.abs(res.friction), 1), fmt(a, 2)],
        plot: {
          title: 'Sürtünme – Uygulanan Kuvvet',
          xLabel: 'F (N)',
          yLabel: 'Sürtünme (N)',
          xMin: 0,
          xMax: 80,
          yMin: 0,
          yMax: Math.max(40, res.fsMax * 1.25),
          color: PALETTE.orange,
          curveFn: (fx) => (fx <= res.fsMax ? fx : res.fkMag),
          point: { x: st.fApp, y: Math.abs(res.friction) }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.7 — Kinetik Sürtünme ve Temas Alanı Bağımsızlığı
   * ========================================================================= */
  {
    code: 'FİZ.11.1.7',
    photogateX: s => s.x,
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Sürtünme Kuvveti ve Temas Alanı',
    skill: 'FBAB6 • Değişken Kontrolü ve Sürtünme Modeli',
    outcome: 'Farklı yüzey ve yüklerle yaptığı ölçümlerden sürtünme kuvveti için bir model önerir.',
    context: 'Aynı dikdörtgenler prizması bloğun geniş, orta ve dar yüzeyleri üzerinde sabit hızla çekilmesi.',
    steps: [
      'Tahmin Et: Aynı bloğu geniş yüzeyinden dar yüzeyine çevirip sabit hızla çektiğinde kinetik sürtünme kuvveti ve taban basıncı nasıl değişir?',
      'Gözle: Kütleyi ve zemini aynı tutarak temas alanını değiştir. Basınç ve dinamometre ölçümlerini kaydet.',
      'Açıkla: Kütleyi ve yüzey türünü ayrı ayrı değiştirdiğinde ne gözledin? Sürtünmeyi hangi verilerle açıklayabilirsin?'
    ],
    misconception: 'Yüzey alanı genişledikçe sürtünme kuvvetinin artacağı sanılır. Oysa alan büyüdükçe birim alana düşen basınç aynı oranda azalır; toplam gerçek mikroskopik temas alanı ve kinetik sürtünme kuvveti sabit kalır.',
    boundary: 'Sert kuru yüzeyler için Amontons-Coulomb kuru sürtünme modeli geçerlidir.',
    legend: [
      { color: PALETTE.red, label: 'Çekme Kuvveti' },
      { color: PALETTE.orange, label: 'Kinetik Sürtünme' },
      { color: PALETTE.cyan, label: 'Taban Basıncı' }
    ],
    controls: [
      {
        id: 'orient',
        type: 'select',
        label: 'Temas Yüzeyi',
        default: 'wide',
        options: [
          { value: 'wide', label: 'Geniş (0.24 m²)' },
          { value: 'medium', label: 'Orta (0.12 m²)' },
          { value: 'narrow', label: 'Dar (0.06 m²)' }
        ]
      },
      { id: 'm', label: 'Blok Kütlesi', min: 1, max: 12, step: 0.5, default: 4, unit: 'kg' },
      { id: 'muK', label: 'Kinetik Katsayı', min: 0.1, max: 0.7, step: 0.05, default: 0.3, unit: '' }
    ],
    presets: [
      { label: 'Geniş Yüzey', values: { orient: 'wide', m: 4, muK: 0.3 } },
      { label: 'Orta Yüzey', values: { orient: 'medium', m: 4, muK: 0.3 } },
      { label: 'Dar Yüzey', values: { orient: 'narrow', m: 4, muK: 0.3 } }
    ],
    probe: {
      question: 'Özdeş yüzeyde sabit hızla çekilen dikdörtgenler prizması blok, geniş yüzeyinden dar yüzeyine çevrilerek tekrar sabit hızla çekilirse kinetik sürtünme kuvveti ve taban basıncı nasıl değişir?',
      options: [
        'Hem kinetik sürtünme hem basınç değişmez.',
        'Kinetik sürtünme azalır, basınç artar.',
        'Kinetik sürtünme artar, basınç azalır.',
        'Kinetik sürtünme değişmez, basınç artar.'
      ],
      correct: 3,
      explanation: 'Kinetik sürtünme temas alanından bağımsızdır ve değişmez. Basınç ise temas alanı küçüldükçe artar.'
    },
    init(st) {
      st.x = -2.2;
      st.finished = false;
    },
    onControlChange(st) {
      st.x = -2.2;
      st.finished = false;
    },
    update(st, dt) {
      if (st.x >= 3.2) {
        st.x = 3.2;
        st.finished = true;
        return;
      }
      st.x = Math.min(3.2, st.x + 1.4 * dt);
      if (st.x >= 3.2) st.finished = true;
    },
    render2D(lab, st) {
      const areaMap = {
        wide: { A: 0.24, w: 2.6, h: 0.75 },
        medium: { A: 0.12, w: 1.5, h: 1.3 },
        narrow: { A: 0.06, w: 0.85, h: 2.3 }
      };
      const cfg = areaMap[st.orient] || areaMap.wide;
      const N = st.m * CONST.g;
      const fk = st.muK * N;
      const P = N / cfg.A;
      const bx = st.x ?? -2.2;
      const by = cfg.h * 0.5;
      const springLen = 1.25 + clamp(fk * 0.018, 0.15, 0.95);
      const hookX = bx + cfg.w * 0.5;
      const fLen = clamp(fk * 0.065, 0.5, 2.4);
      const right = Math.max(6.75, hookX + springLen + fLen + 0.48);
      lab.setView((right - 6.75) / 2, 1.15, right + 6.75, '', 6.35);
      lab.drawStudioBay({ mode: 'mechanics' });
      // Transparent instrument bed with etched load-cell fiducials.
      const surface = lab.toScreen(-6.5, 0);
      const bottom = lab.toScreen(6.5, -0.8);
      const bed = lab.ctx;
      bed.save();
      const glass = bed.createLinearGradient(0, surface.y, 0, bottom.y);
      glass.addColorStop(0, lab.isDark ? '#2e5865' : '#98c2cd');
      glass.addColorStop(0.24, lab.isDark ? '#243b4a' : '#d5e9ec');
      glass.addColorStop(1, lab.isDark ? '#142735' : '#abc6cc');
      bed.fillStyle = glass;
      bed.fillRect(surface.x, surface.y, bottom.x - surface.x, bottom.y - surface.y);
      bed.fillStyle = lab.isDark ? '#83cedb' : '#2b6778';
      bed.fillRect(surface.x, surface.y, bottom.x - surface.x, 1.8);
      for (let mark = -6; mark <= 6; mark += 0.5) {
        const { x, y } = lab.toScreen(mark, -0.593);
        bed.fillRect(x, y, 1, mark % 1 === 0 ? 5 : 2);
      }
      bed.restore();
      {
        const ctxEnd = lab.ctx;
        ctxEnd.save();
        for (const endX of [-6.35, 6.35]) {
          const pe = lab.toScreen(endX, 0);
          ctxEnd.fillStyle = '#334155';
          ctxEnd.strokeStyle = '#94a3b8';
          ctxEnd.lineWidth = 1;
          ctxEnd.beginPath();
          ctxEnd.roundRect(pe.x - 5, pe.y - 12, 10, 12, [2, 2, 0, 0]);
          ctxEnd.fill();
          ctxEnd.stroke();
        }
        ctxEnd.restore();
      }
      lab.drawBlock(bx, by, cfg.w, cfg.h, {
        color: '#287872',
        label: `${fmt(st.m, 1)} kg`
      });

      // Pressure distribution arrows & glowing contact stress footprint underneath block
      const ctx = lab.ctx;
      const pCount = st.orient === 'narrow' ? 4 : st.orient === 'medium' ? 6 : 9;
      const pBarH = st.orient === 'narrow' ? 0.58 : st.orient === 'medium' ? 0.36 : 0.22;
      const pL0 = lab.toScreen(bx - cfg.w * 0.48, 0);
      const pR0 = lab.toScreen(bx + cfg.w * 0.48, -pBarH);
      ctx.save();
      const stressGrad = ctx.createLinearGradient(0, pL0.y, 0, pR0.y);
      stressGrad.addColorStop(0, st.orient === 'narrow' ? 'rgba(244, 63, 94, 0.45)' : 'rgba(6, 182, 212, 0.35)');
      stressGrad.addColorStop(1, 'rgba(6, 182, 212, 0.04)');
      ctx.fillStyle = stressGrad;
      ctx.fillRect(pL0.x, pL0.y, pR0.x - pL0.x, pR0.y - pL0.y);

      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2;
      for (let i = 0; i < pCount; i++) {
        const u = pCount === 1 ? 0 : (i / (pCount - 1) - 0.5) * (cfg.w * 0.85);
        const p1 = lab.toScreen(bx + u, 0);
        const p2 = lab.toScreen(bx + u, -pBarH);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.moveTo(p2.x - 3, p2.y - 4);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x + 3, p2.y - 4);
        ctx.stroke();
      }
      ctx.restore();
      lab.queueLabel(`A = ${fmt(cfg.A, 2)} m²`, bx, -pBarH - 0.42, { color: PALETTE.cyan });

      // Constant velocity motion streaks & calibrated tubular spring dynamometer
      if (!st.finished) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) {
          const sy = clamp(by - 0.24 + k * 0.24, 0.18, cfg.h - 0.12);
          const s1 = lab.toScreen(bx - cfg.w * 0.5 - 0.12, sy);
          const s2 = lab.toScreen(bx - cfg.w * 0.5 - 0.62, sy);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawTubularDynamometer(lab, hookX, hookX + springLen, by, fk, 80);

      lab.drawVector(hookX + springLen, by, fLen, 0, { color: PALETTE.red, label: 'F' });
      lab.drawVector(bx - cfg.w * 0.5, 0.16, -fLen, 0, { color: PALETTE.orange, label: 'f_k' });
      lab.drawVector(bx, cfg.h, 0, 1.15, { color: PALETTE.emerald, label: 'N' });
      lab.drawVector(bx, 0.1, 0, -1.15, { color: PALETTE.slate, label: 'G' });

      // Twin analog gauges: Kinetic Friction (invariant with area!) vs Contact Pressure (changes 4x!)
      lab.drawAnalogGauge(-4.35, 2.65, 0.76, fk, 80, 'Sürtünme (fₖ)', 'N', PALETTE.orange, false);
      lab.drawAnalogGauge(4.35, 2.65, 0.76, P, 2000, 'Basınç (P)', 'Pa', PALETTE.cyan, false);

      lab.registerScrubHandle(
        'block_mass',
        bx,
        by,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.m;
          st.m = clamp(Math.round((base - dyPx / 18) * 2) / 2, 1.0, 12.0);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'y', hint: '↕ Kütle m', getValue: () => st.m }
      );
      lab.registerScrubHandle(
        'friction_muk',
        -4.35,
        2.65,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.muK;
          st.muK = clamp(Math.round((base + dxPx / 160) * 20) / 20, 0.1, 0.7);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.orange, axis: 'x', hint: '⇄ Sürtünme μₖ', getValue: () => st.muK }
      );
    },
    measure(st) {
      const areaMap = { wide: 0.24, medium: 0.12, narrow: 0.06 };
      const A = areaMap[st.orient] || 0.24;
      const N = st.m * CONST.g;
      const fk = st.muK * N;
      const P = N / A;
      return {
        metrics: [
          { label: 'Kinetik Sürtünme', value: fmt(fk, 2), unit: 'N' },
          { label: 'Temas Alanı', value: fmt(A, 2), unit: 'm²' },
          { label: 'Taban Basıncı', value: fmt(P, 1), unit: 'Pa' },
          { label: 'Normal Kuvvet', value: fmt(N, 1), unit: 'N' }
        ],
        headers: ['A (m²)', 'm (kg)', 'μₖ', 'fₖ (N)', 'P (Pa)'],
        row: [fmt(A, 2), fmt(st.m, 1), fmt(st.muK, 2), fmt(fk, 2), fmt(P, 1)],
        plot: {
          title: 'Sürtünme – Temas Alanı',
          xLabel: 'A (m²)',
          yLabel: 'Sürtünme (N)',
          xMin: 0.04,
          xMax: 0.28,
          yMin: 0,
          yMax: Math.max(30, fk * 1.6),
          color: PALETTE.orange,
          curveFn: () => fk,
          point: { x: A, y: fk }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.10 — Eğimli Velodrom Virajı ve Merkezcil Kuvvet
   * ========================================================================= */
  {
    code: 'FİZ.11.1.10',
    relatedCodes: ['FİZ.11.1.9'],
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Çembersel Hareket Modelleme ve Viraj',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Düzgün çembersel hareketin yarıçap, periyot, frekans, açısal hız, çizgisel hız, merkezcil ivme ve merkezcil kuvvet değişkenleri arasındaki ilişkileri deney verileriyle modeller ve eğimli viraja uygular.',
    context: 'Döner laboratuvar tablasında fotoselli periyot ölçümü ve merkezcil kuvvet dinamometresi ile değişken modelleme; ardından eğimli velodrom virajında güvenli hız analizi.',
    steps: [
      'Tahmin Et: Düzgün çembersel hareket yapan bir cismin yörünge yarıçapı sabitken periyodu yarıya inerse çizgisel sürati ve merkezcil kuvveti nasıl değişir?',
      'Gözle: 1. ekranda yarıçap, periyot ve kütleyi sırayla değiştirerek fotosel geçişlerini, dinamometre okumalarını ve çizilen grafikleri incele; ardından 2. ekranda eğimli viraja geç.',
      'Açıkla: Değişkenler arasındaki doğrusal, ters veya karesel ilişkileri genelle; eğim açısı, yarıçap ve sürtünmenin güvenli dönüş hız aralığını nasıl belirlediğini kuvvet bileşenleriyle açıkla.'
    ],
    misconception: 'Periyot arttıkça çizgisel süratin artacağı veya virajda araca dışa doğru gerçek bir "merkezkaç kuvveti" etki ettiği sanılır. Oysa periyot büyüdükçe dönüş yavaşlar; merkeze doğru net merkezcil kuvvet cismi dairesel yörüngede tutar.',
    boundary: 'Modelleme ekranında sürtünmesiz yatay düzlemde düzgün çembersel hareket alınır; viraj ekranında kayma başladıktan sonraki araç yörüngesi çözümlenmez.',
    legend: [
      { color: PALETTE.emerald, label: 'Çizgisel Hız / Normal Kuvvet' },
      { color: PALETTE.orange, label: 'Merkezcil İvme / Ağırlık' },
      { color: PALETTE.red, label: 'Merkezcil Kuvvet' },
      { color: PALETTE.amber, label: 'Fotosel / Statik Sürtünme' }
    ],
    screens: [
      { id: 'model', label: '1. Değişken Modelleme' },
      { id: 'banked', label: '2. Eğimli Viraj' }
    ],
    controls: [
      { id: 'rModel', label: 'Yarıçap (r)', screen: 'model', min: 0.5, max: 3.0, step: 0.1, default: 1.5, unit: 'm' },
      { id: 'period', label: 'Periyot (T)', screen: 'model', min: 0.5, max: 6.0, step: 0.1, default: 2.0, unit: 's' },
      { id: 'mass', label: 'Kütle (m)', screen: 'model', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 'kg' },
      {
        id: 'graphMode',
        label: 'İncelenen İlişki',
        screen: 'model',
        type: 'select',
        default: 'v_r',
        options: [
          { value: 'v_r', label: 'Çizgisel Sürat – Yarıçap' },
          { value: 'v_T', label: 'Çizgisel Sürat – Periyot' },
          { value: 'a_v', label: 'Merkezcil İvme – Sürat' },
          { value: 'F_r', label: 'Merkezcil Kuvvet – Yarıçap' },
          { value: 'F_w', label: 'Merkezcil Kuvvet – Açısal Hız' }
        ]
      },
      { id: 'theta', label: 'Eğim Açısı', screen: 'banked', min: 5, max: 45, step: 1, default: 25, unit: '°' },
      { id: 'r', label: 'Viraj Yarıçapı', screen: 'banked', min: 15, max: 100, step: 5, default: 40, unit: 'm' },
      { id: 'v', label: 'Araç Hızı', screen: 'banked', min: 5, max: 40, step: 0.01, default: 13.5, unit: 'm/s' },
      { id: 'muS', label: 'Sürtünme Katsayısı', screen: 'banked', min: 0, max: 0.8, step: 0.05, default: 0.25, unit: '' }
    ],
    presets: [
      { label: 'Temel Veri Seti', targetScreen: 'model', values: { rModel: 1.5, period: 2.0, mass: 2.0, graphMode: 'v_r' } },
      { label: 'Periyot Değişimi', targetScreen: 'model', values: { rModel: 1.5, period: 1.0, mass: 2.0, graphMode: 'v_T' } },
      { label: 'Merkezcil İvme', targetScreen: 'model', values: { rModel: 2.0, period: 1.5, mass: 2.0, graphMode: 'a_v' } },
      { label: 'Kuvvet – Açısal Hız', targetScreen: 'model', values: { rModel: 1.5, period: 1.2, mass: 3.0, graphMode: 'F_w' } },
      { label: 'Viraj: İdeal Hız', targetScreen: 'banked', values: { theta: 25, r: 40, v: 13.66, muS: 0 } },
      { label: 'Viraj: Yüksek Hız', targetScreen: 'banked', values: { theta: 25, r: 40, v: 20, muS: 0.35 } }
    ],
    probe: {
      question: 'Düzgün çembersel hareket yapan bir cismin yörünge yarıçapı sabit tutulup periyodu yarıya indirilirse, çizgisel sürati ve merkezcil ivmesi nasıl değişir?',
      options: [
        'Sürati yarıya iner, merkezcil ivmesi dörtte birine düşer.',
        'Sürati iki katına çıkar, merkezcil ivmesi dört katına çıkar.',
        'Sürati iki katına çıkar, merkezcil ivmesi iki katına çıkar.',
        'Sürati sabit kalır, yalnızca merkezcil ivmesi iki katına çıkar.'
      ],
      correct: 1,
      explanation: 'Periyot yarıya indiğinde birim zamandaki tur sayısı (frekans) ve açısal hız iki katına çıkar; bu nedenle çizgisel sürat iki katına, merkezcil ivme ise dört katına yükselir.'
    },
    init(st) {
      st.dashPhase = 0;
      st.finished = false;
      st.slipOff = 0;
      st.slipVel = 0;
      st.modelAngle = 0.45;
      st.revCount = 0;
      st.gateFlash = 0;
    },
    onControlChange(st, id) {
      st.finished = false;
      st.slipOff = 0;
      st.slipVel = 0;
      if (id === 'activeScreen') {
        st.revCount = 0;
        st.gateFlash = 0;
      }
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      if (st.activeScreen !== 'banked') {
        const T = clamp(Number(st.period) || 2.0, 0.5, 6.0);
        const omega = (2 * Math.PI) / T;
        const prev = st.modelAngle || 0;
        const next = prev + omega * d;
        const prevTurn = Math.floor(prev / (2 * Math.PI));
        const nextTurn = Math.floor(next / (2 * Math.PI));
        if (nextTurn > prevTurn) {
          st.revCount = (st.revCount || 0) + (nextTurn - prevTurn);
          st.gateFlash = 1.0;
        } else {
          st.gateFlash = Math.max(0, (st.gateFlash || 0) - d * 2.8);
        }
        st.modelAngle = next;
        return;
      }
      st.dashPhase = ((st.dashPhase || 0) + d * Math.max(0.5, Number(st.v) || 10) * 0.45) % 1000;
      const bal = bankedTurnBalance(st);
      if (!Number.isFinite(st.slipOff)) { st.slipOff = 0; st.slipVel = 0; }
      if (!bal.slips) {
        const acc = -16 * st.slipOff - 6 * st.slipVel;
        st.slipVel += acc * d;
        st.slipOff = clamp(st.slipOff + st.slipVel * d, -1.6, 1.6);
      } else {
        const dir = st.v > bal.idealSpeed ? 1 : -1;
        st.slipVel = clamp(st.slipVel + dir * 2.4 * d - 1.4 * st.slipVel * d, -1.8, 1.8);
        st.slipOff = clamp(st.slipOff + st.slipVel * d, -1.6, 1.6);
        st.finished = Math.abs(st.slipOff) >= 1.6;
      }
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const portrait = lab.width - lab.insets.left - lab.insets.right < 560;

      if (st.activeScreen !== 'banked') {
        // Screen 1: MEB TYMM FİZ.11.1.10 — Stüdyo Kalitesinde Değişken Modelleme Laboratuvarı
        const r = clamp(Number(st.rModel) || 1.5, 0.5, 3.0);
        const T = clamp(Number(st.period) || 2.0, 0.5, 6.0);
        const m = clamp(Number(st.mass) || 2.0, 0.5, 5.0);
        const omega = (2 * Math.PI) / T;
        const v = omega * r;
        const ac = omega * omega * r;
        const Fm = m * ac;
        const ang = st.modelAngle || 0.45;
        const mx = r * Math.cos(ang);
        const my = r * Math.sin(ang);

        lab.setView(portrait ? 0 : 0.65, 0, portrait ? 7.8 : 10.8, 'm', 7.8);
        lab.drawStudioBay({ mode: 'mechanics' });

        const p0 = lab.toScreen(0, 0);
        const diskR = 3.35 * lab.scale;
        const rPx = r * lab.scale;

        ctx.save();
        // Octagonal precision optical tracking deck beneath turntable
        const octR = 3.92 * lab.scale;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.34)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = lab.isDark ? '#14232d' : '#d5e0da';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 4) * Math.PI;
          const ox = p0.x + Math.cos(a) * octR;
          const oy = p0.y + Math.sin(a) * octR;
          if (i === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = lab.isDark ? '#4a6b73' : '#6b8c85';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 4) * Math.PI;
          const ox = p0.x + Math.cos(a) * octR;
          const oy = p0.y + Math.sin(a) * octR;
          if (i === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
        }
        ctx.closePath();
        ctx.stroke();

        // Brushed-alloy rotary platen with recessed bevel shadow & brass perimeter collar
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.32)';
        ctx.shadowBlur = 12;
        const plateGrad = ctx.createRadialGradient(p0.x - diskR * 0.25, p0.y - diskR * 0.25, diskR * 0.04, p0.x, p0.y, diskR);
        plateGrad.addColorStop(0, lab.isDark ? '#2e5862' : '#f7fbf8');
        plateGrad.addColorStop(0.65, lab.isDark ? '#1b3a44' : '#d2e0da');
        plateGrad.addColorStop(1, lab.isDark ? '#0f232b' : '#9eb4ac');
        ctx.fillStyle = plateGrad;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Machined chamfered outer bezel ring & 12 brass clamping lugs
        studioArt.collar(ctx, p0.x, p0.y, diskR * 1.01, 24, false);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          studioArt.dome(ctx, p0.x + Math.cos(a) * diskR * 1.07, p0.y + Math.sin(a) * diskR * 1.07, 4.2, i % 3 === 0 ? '#d99b38' : '#94a3b8');
        }

        // Concentric 1 m, 2 m, 3 m engraved calibration rings & 72 protractor ticks
        ctx.strokeStyle = lab.isDark ? 'rgba(186, 230, 253, 0.24)' : 'rgba(30, 58, 66, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const radM of [1, 2, 3]) {
          ctx.moveTo(p0.x + radM * lab.scale, p0.y);
          ctx.arc(p0.x, p0.y, radM * lab.scale, 0, Math.PI * 2);
        }
        for (let i = 0; i < 72; i++) {
          const a = (i * Math.PI) / 36;
          const rIn = diskR * (i % 6 === 0 ? 0.89 : (i % 2 === 0 ? 0.93 : 0.955));
          ctx.moveTo(p0.x + Math.cos(a) * rIn, p0.y + Math.sin(a) * rIn);
          ctx.lineTo(p0.x + Math.cos(a) * diskR * 0.985, p0.y + Math.sin(a) * diskR * 0.985);
        }
        ctx.stroke();

        // Subtle metric labels along -Y radial axis
        ctx.fillStyle = lab.isDark ? 'rgba(186, 230, 253, 0.62)' : 'rgba(30, 58, 66, 0.68)';
        ctx.font = '600 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        for (const radM of [1, 2, 3]) {
          ctx.fillText(`${radM} m`, p0.x, p0.y + radM * lab.scale - 3);
        }

        // Luminous circular orbit track
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Studio optical photogate laser bridge at theta = 0 (measures T and f)
        const gateIn = lab.toScreen(0.32, 0);
        const gateOut = lab.toScreen(3.38, 0);
        const flash = clamp(st.gateFlash || 0, 0, 1);
        ctx.strokeStyle = flash > 0.08
          ? `rgba(52, 211, 153, ${0.45 + flash * 0.55})`
          : 'rgba(245, 158, 11, 0.32)';
        ctx.lineWidth = flash > 0.08 ? 6.5 : 3.5;
        ctx.beginPath();
        ctx.moveTo(gateIn.x, gateIn.y);
        ctx.lineTo(gateOut.x, gateOut.y);
        ctx.stroke();
        ctx.strokeStyle = flash > 0.08 ? '#a7f3d0' : '#fbbf24';
        ctx.lineWidth = flash > 0.08 ? 2.2 : 1.3;
        ctx.setLineDash(flash > 0.08 ? [] : [4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Machined steel photogate sensor housing on right rim
        studioArt.metal(ctx, gateOut.x - 4, gateOut.y - 13, 24, 26);
        studioArt.knurl(ctx, gateOut.x + 15, gateOut.y - 9, 6, 18, true);
        studioArt.dome(ctx, gateOut.x + 7, gateOut.y, 4.6, flash > 0.08 ? '#10b981' : '#f59e0b');

        // Telescoping stainless guide rail + glass-tube spring dynamometer along radius
        const pMass = lab.toScreen(mx, my);
        const rodLen = Math.hypot(pMass.x - p0.x, pMass.y - p0.y);
        const rodAng = Math.atan2(pMass.y - p0.y, pMass.x - p0.x);
        ctx.save();
        ctx.translate(p0.x, p0.y);
        ctx.rotate(rodAng);
        // Twin machined stainless guide rods
        studioArt.metal(ctx, 10, -2.6, Math.max(0, rodLen - 16), 5.2);
        // Glass-tube spring dynamometer barrel centered along the arm
        const barLen = clamp(rodLen * 0.48, 22, 62);
        const barX = (rodLen - barLen) * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(barX, -7.5, barLen, 15, 4);
        ctx.fill();
        ctx.stroke();
        // Helical spring coils inside glass tube
        const fillRatio = clamp(Fm / 180, 0.12, 0.94);
        const springEnd = barX + 4 + (barLen - 8) * fillRatio;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const coils = 7;
        for (let ci = 0; ci <= coils; ci++) {
          const sx = barX + 4 + ((springEnd - (barX + 4)) * ci) / coils;
          const sy = ci === 0 || ci === coils ? 0 : (ci % 2 === 0 ? -4.2 : 4.2);
          if (ci === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        // Crimson tension indicator collar
        ctx.fillStyle = PALETTE.red;
        ctx.fillRect(springEnd - 2, -6, 4, 12);
        // Glass tube top specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.fillRect(barX + 2, -6, barLen - 4, 3);
        // Brass endcaps on dynamometer barrel
        studioArt.metal(ctx, barX - 2, -8, 4, 16, true);
        studioArt.metal(ctx, barX + barLen - 2, -8, 4, 16, true);
        ctx.restore();

        // Central machined brass optical encoder hub
        studioArt.collar(ctx, p0.x, p0.y, 13, 14, true);
        studioArt.dome(ctx, p0.x, p0.y, 7.5, '#d99b38');
        ctx.restore();

        // Mass puck body
        lab.drawMechanicsBody(mx, my, 0, { disk: true, label: 'm', minPx: 14 });

        // Tangent velocity vector v, inward acceleration a_m and inward force F_m
        const tx = -Math.sin(ang);
        const ty = Math.cos(ang);
        const rx = -Math.cos(ang);
        const ry = -Math.sin(ang);
        const vDisp = clamp(0.65 + v * 0.085, 0.75, 2.0);
        const amDisp = clamp(0.45 + ac * 0.028, 0.55, Math.min(r * 0.72, 1.55));
        const fmDisp = clamp(0.60 + Fm * 0.012, 0.70, Math.min(r * 0.88, 1.95));
        lab.drawVector(mx + tx * 0.36, my + ty * 0.36, tx * vDisp, ty * vDisp, { color: PALETTE.emerald, label: 'v' });
        lab.drawVector(mx + tx * 0.14, my + ty * 0.14, rx * fmDisp, ry * fmDisp, { color: PALETTE.red, label: 'Fₘ' });
        lab.drawVector(mx - tx * 0.28, my - ty * 0.28, rx * amDisp, ry * amDisp, { color: PALETTE.orange, label: 'a_m' });

        // Studio analog dynamometer & digital LCD photogate readout panel
        if (portrait) {
          lab.queueLabel(`Fotosel tur: ${st.revCount || 0} · Fₘ: ${fmt(Fm, 1)} N`, 0, -3.55, { color: PALETTE.red });
        } else {
          lab.drawAnalogGauge(4.65, 1.85, 0.82, Fm, Math.max(120, Math.ceil(Fm * 1.2)), 'Fₘ', 'N', PALETTE.red, false);
          // Recessed digital LCD photogate counter module
          const lcdP = lab.toScreen(4.65, -1.55);
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.32)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(lcdP.x - 62, lcdP.y - 34, 124, 68, 10);
          ctx.fill();
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(lcdP.x - 62, lcdP.y - 34, 124, 68, 10);
          ctx.stroke();
          // LCD screen recessed well
          ctx.fillStyle = '#09191f';
          ctx.beginPath();
          ctx.roundRect(lcdP.x - 53, lcdP.y - 12, 106, 38, 6);
          ctx.fill();
          ctx.strokeStyle = flash > 0.08 ? '#10b981' : '#334155';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 9.5px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('FOTOSEL SAYACI', lcdP.x - 52, lcdP.y - 19);
          studioArt.dome(ctx, lcdP.x + 48, lcdP.y - 22, 3.6, flash > 0.08 ? '#10b981' : '#f59e0b');
          ctx.fillStyle = '#34d399';
          ctx.font = '700 18px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${String(st.revCount || 0).padStart(3, '0')} TUR`, lcdP.x, lcdP.y + 13);
          ctx.restore();
        }

        // Interactive radius drag handle
        lab.registerHandle('model_r', mx, my, (wx, wy) => {
          st.rModel = Number(clamp(Math.hypot(wx, wy), 0.5, 3.0).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.blue, hint: 'Yarıçap (r)' });
        return;
      }

      // Screen 2: Eğimli Velodrom Virajı (preserved intact)
      const c = lab.colors;
      const { angle: rad, idealSpeed: vIdeal, centripetal: ac, normal: nAcc, friction: fs, slips } = bankedTurnBalance(st);
      const g = CONST.g;
      const x0 = -3.8;
      const x1 = 3.8;
      const y0 = 0;
      const y1 = (x1 - x0) * Math.tan(rad);
      const sceneTop = Math.max(4.5, y1 + 0.9);
      lab.setView(0, (sceneTop - 0.8) / 2, 11.8, '', sceneTop + 0.8);
      lab.drawStudioBay({ mode: 'mechanics' });
      // Banked track cross-section, with the center of curvature to the left.
      const p0 = lab.toScreen(x0, y0);
      const p1 = lab.toScreen(x1, y1);
      lab.drawLabBench(y0, -5.6, 5.6, { thickness: 0.30, ticks: true, material: 'steel' });
      ctx.save();
      // Two height-adjustable supports hold the open road cross-section.
      for (const local of [0.25, 0.76]) {
        const x = x0 + local * (x1 - x0);
        const foot = lab.toScreen(x, y0);
        const head = lab.toScreen(x, y1 * local);
        const shaft = ctx.createLinearGradient(foot.x - 5, 0, foot.x + 5, 0);
        shaft.addColorStop(0, '#39575b');
        shaft.addColorStop(0.5, '#a1b7ae');
        shaft.addColorStop(1, '#4e6f6b');
        ctx.fillStyle = shaft;
        ctx.fillRect(foot.x - 4, head.y, 8, foot.y - head.y);
        ctx.fillStyle = '#345756';
        const sleeveHeight = Math.min(26, foot.y - head.y);
        ctx.beginPath();
        ctx.roundRect(foot.x - 9, foot.y - sleeveHeight, 18, sleeveHeight, 3);
        ctx.fill();
        ctx.fillStyle = '#d5aa6d';
        ctx.fillRect(foot.x - 8, foot.y - sleeveHeight - 1, 16, 2);
      }
      const level = lab.toScreen(x0, y0 + 0.04);
      const levelEnd = lab.toScreen(x1, y0 + 0.04);
      ctx.strokeStyle = lab.isDark ? '#a6cbc0' : '#658d82';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(level.x, level.y);
      ctx.lineTo(levelEnd.x, levelEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer safety barrier post & red/white reflector rail
      ctx.fillStyle = '#334155';
      ctx.fillRect(p1.x - 3, p1.y - 24, 6, 26);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p1.x - 10, p1.y - 22, 16, 7);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(p1.x - 6, p1.y - 22, 6, 7);

      // Asphalt/velodrome banked surface rail
      ctx.strokeStyle = '#283d42';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -(st.dashPhase || 0) * 14;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 2);
      ctx.lineTo(p1.x, p1.y - 2);
      ctx.stroke();
      ctx.lineDashOffset = 0;
      ctx.setLineDash([]);
      // Animated speed chevron beads along banked road
      const muNorm = clamp((Number(st.muS) || 0) / 0.8, 0, 1);
      for (let bi = 0; bi < 4; bi++) {
        const u = ((bi * 0.25 + (st.dashPhase || 0) * 0.08) % 1 + 1) % 1;
        const bx = lerp(p0.x, p1.x, u);
        const by = lerp(p0.y, p1.y, u) - 2;
        ctx.fillStyle = muNorm > 0.25 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(56, 189, 248, 0.72)';
        ctx.beginPath(); ctx.arc(bx, by, 2.2 + muNorm * 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      lab.drawAngleArc(x0, y0, 1.45, 0, rad, 'θ', PALETTE.amber);

      // Detailed rear-view racing car chassis & tires on banked slope (with real radial slip + grip response)
      const slipW = Number.isFinite(st.slipOff) ? st.slipOff : 0;
      const cx = clamp(-0.35 + slipW, x0 + 0.9, x1 - 0.9);
      const cy = (cx - x0) * Math.tan(rad) + 0.48 / Math.cos(rad);
      const pCar = lab.toScreen(cx, cy);
      ctx.save();
      ctx.translate(pCar.x, pCar.y);
      ctx.rotate(-rad);
      const carScale = lab.scale * 0.48 / 23;
      ctx.scale(carScale, carScale);

      // Photorealistic rear-profile sports sedan resting flush on banked slope (y = 23)
      const rearBankDrawn = drawSimSprite(ctx, 'car_rear', 0, 23, 112, {
        maxH: 66,
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if(rearBankDrawn)studioArt.diffuser(ctx,0,23,rearBankDrawn.w);
      if (!rearBankDrawn) {
        lab.drawCarPx(0, 23, 78, 49, {
          view: 'rear',
          color: '#2563eb'
        });
      }
      ctx.restore();

      // Force analysis (per unit mass m=1 -> scaled to world units)
      const s = Math.min(0.14, 3 / Math.max(g, Math.abs(fs), ac, nAcc));
      // Weight G (downward)
      lab.drawVector(cx, cy, 0, -g * s, { color: PALETTE.orange, label: 'G' });
      // Normal force N (perpendicular up-left) + dashed vertical/horizontal component rectangle (N·cosθ & N·sinθ)
      const nx = -nAcc * Math.sin(rad) * s;
      const ny = nAcc * Math.cos(rad) * s;
      const pNTip = lab.toScreen(cx + nx, cy + ny);
      const pNY = lab.toScreen(cx, cy + ny);
      const pNX = lab.toScreen(cx + nx, cy);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(5, 150, 105, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pCar.x, pCar.y);
      ctx.lineTo(pNY.x, pNY.y);
      ctx.lineTo(pNTip.x, pNTip.y);
      ctx.lineTo(pNX.x, pNX.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = lab.isDark ? '#6ee7b7' : '#064e3b';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Düşey bileşen', pNY.x + 6, (pCar.y + pNY.y) * 0.5);
      ctx.textAlign = 'center';
      ctx.fillText('Yatay bileşen', (pNY.x + pNTip.x) * 0.5, pNY.y - 12);
      ctx.restore();
      lab.drawVector(cx, cy, nx, ny, { color: PALETTE.emerald, label: 'N' });
      // Horizontal centripetal force F_m pointing left toward curve center
      const fmLen = ac * s;
      lab.drawVector(cx, cy, -fmLen, 0, { color: PALETTE.red, label: 'F_gerekli' });

      // Friction along slope if significant
      if (Math.abs(fs) > 0.02) {
        const fx = -fs * Math.cos(rad) * s;
        const fy = -fs * Math.sin(rad) * s;
        lab.drawVector(cx, cy, fx, fy, { color: PALETTE.amber, label: 'f_s' });
      }

      // Speedometer analog gauge on top-left
      lab.drawAnalogGauge(-4.2, 2.75, 0.9, st.v, 40, 'Hız', 'm/s', slips ? PALETTE.red : PALETTE.emerald, false);

      // Direct drag handle on top of banked track to adjust angle theta
      lab.registerHandle('bank_angle', x1, y1, (wx, wy) => {
        const ang = rad2deg(Math.atan2(wy - y0, Math.max(1.5, wx - x0)));
        st.theta = Math.round(clamp(ang, 5, 45));
        if (st.syncUI) st.syncUI();
      }, { radius: 15, color: PALETTE.amber, hint: 'Eğim Açısı (θ)' });

      const status = slips
        ? (st.v > vIdeal ? 'Dışa Savrulma Riski!' : 'İçe Kayma Riski!')
        : 'Güvenli Viraj Dengesi';
      lab.queueLabel(status, -0.8, sceneTop - 0.35, { color: slips ? PALETTE.red : PALETTE.emerald });
    },
    measure(st) {
      if (st.activeScreen !== 'banked') {
        const r = clamp(Number(st.rModel) || 1.5, 0.5, 3.0);
        const T = clamp(Number(st.period) || 2.0, 0.5, 6.0);
        const m = clamp(Number(st.mass) || 2.0, 0.5, 5.0);
        const f = 1 / T;
        const omega = (2 * Math.PI) / T;
        const v = omega * r;
        const ac = omega * omega * r;
        const Fm = m * ac;
        const mode = st.graphMode || 'v_r';

        let plot;
        if (mode === 'v_T') {
          plot = {
            title: 'Çizgisel Sürat – Periyot',
            xLabel: 'Periyot T (s)',
            yLabel: 'Sürat (m/s)',
            xMin: 0.5,
            xMax: 6.0,
            yMin: 0,
            yMax: Math.max(12, Math.ceil(((2 * Math.PI * r) / 0.5) * 1.1)),
            color: PALETTE.emerald,
            curveFn: (per) => (2 * Math.PI * r) / Math.max(0.2, per),
            point: { x: T, y: v }
          };
        } else if (mode === 'a_v') {
          const vMax = Math.max(12, Math.ceil(v * 1.6));
          plot = {
            title: 'Merkezcil İvme – Çizgisel Sürat',
            xLabel: 'Çizgisel Sürat v (m/s)',
            yLabel: 'İvme (m/s²)',
            xMin: 0,
            xMax: vMax,
            yMin: 0,
            yMax: Math.max(20, Math.ceil(((vMax * vMax) / r) * 1.1)),
            color: PALETTE.orange,
            curveFn: (spd) => (spd * spd) / r,
            point: { x: v, y: ac }
          };
        } else if (mode === 'F_r') {
          plot = {
            title: 'Merkezcil Kuvvet – Yarıçap',
            xLabel: 'Yarıçap r (m)',
            yLabel: 'Kuvvet (N)',
            xMin: 0.5,
            xMax: 3.0,
            yMin: 0,
            yMax: Math.max(20, Math.ceil(m * omega * omega * 3.0 * 1.15)),
            color: PALETTE.red,
            curveFn: (rad) => m * omega * omega * rad,
            point: { x: r, y: Fm }
          };
        } else if (mode === 'F_w') {
          const wMax = Math.max(8, Math.ceil(omega * 1.4));
          plot = {
            title: 'Merkezcil Kuvvet – Açısal Hız',
            xLabel: 'Açısal Hız ω (rad/s)',
            yLabel: 'Kuvvet (N)',
            xMin: 0,
            xMax: wMax,
            yMin: 0,
            yMax: Math.max(30, Math.ceil(m * wMax * wMax * r * 1.1)),
            color: PALETTE.red,
            curveFn: (w) => m * w * w * r,
            point: { x: omega, y: Fm }
          };
        } else {
          plot = {
            title: 'Çizgisel Sürat – Yarıçap',
            xLabel: 'Yarıçap r (m)',
            yLabel: 'Sürat (m/s)',
            xMin: 0.5,
            xMax: 3.0,
            yMin: 0,
            yMax: Math.max(10, Math.ceil(omega * 3.0 * 1.15)),
            color: PALETTE.emerald,
            curveFn: (rad) => omega * rad,
            point: { x: r, y: v }
          };
        }

        return {
          metrics: [
            { label: 'Frekans', value: fmt(f, 2), unit: 'Hz' },
            { label: 'Açısal Hız', value: fmt(omega, 2), unit: 'rad/s' },
            { label: 'Çizgisel Sürat', value: fmt(v, 2), unit: 'm/s' },
            { label: 'Merkezcil İvme', value: fmt(ac, 2), unit: 'm/s²' },
            { label: 'Merkezcil Kuvvet', value: fmt(Fm, 2), unit: 'N' }
          ],
          headers: ['r (m)', 'T (s)', 'f (Hz)', 'ω (rad/s)', 'v (m/s)', 'aₘ (m/s²)', 'Fₘ (N)'],
          row: [fmt(r, 1), fmt(T, 1), fmt(f, 2), fmt(omega, 2), fmt(v, 2), fmt(ac, 2), fmt(Fm, 2)],
          plot
        };
      }

      const { idealSpeed: vIdeal, minSpeed: vMin, maxSpeed: vMax, centripetal: ac, slips } = bankedTurnBalance(st);
      const g = CONST.g;
      return {
        metrics: [
          { label: 'İdeal Hız', value: fmt(vIdeal, 2), unit: 'm/s' },
          { label: 'Güvenli Aralık', value: `${fmt(vMin, 2)}–${fmt(vMax, 2)}`, unit: 'm/s' },
          { label: 'Gerekli Merkezcil İvme', value: fmt(ac, 2), unit: 'm/s²' },
          { label: 'Durum', value: slips ? 'Kayar' : 'Güvenli', unit: '' }
        ],
        headers: ['θ (°)', 'r (m)', 'v (m/s)', 'v_ideal (m/s)', 'aₘ (m/s²)'],
        row: [fmt(st.theta, 0), fmt(st.r, 0), fmt(st.v, 1), fmt(vIdeal, 2), fmt(ac, 2)],
        plot: {
          title: 'İdeal Hız – Eğim Açısı',
          xLabel: 'θ (°)',
          yLabel: 'Hız (m/s)',
          xMin: 5,
          xMax: 45,
          yMin: 0,
          yMax: Math.sqrt(g * st.r * Math.tan(deg2rad(45))) * 1.15,
          color: PALETTE.red,
          curveFn: (deg) => Math.sqrt(g * st.r * Math.tan(deg2rad(deg))),
          point: { x: st.theta, y: vIdeal }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.3 — Faraday Kafesi ve Elektrostatik Zırhlama
   * ========================================================================= */
  {
    code: 'FİZ.11.2.3',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Faraday Kafesi ve Zırhlama',
    skill: 'FBAB8 • Alan ve Zırhlama Analizi',
    outcome: 'Dış elektrik alan içine konulan kapalı iletken kabuğun serbest yüklerinin yeniden dağılarak iç bölgede elektrik alanı sıfırladığını açıklar.',
    context: 'Kapalı metal muhafaza, hassas ölçüm cihazlarını dış elektrik alanlardan koruyabilir. MR odasının radyo frekansı zırhı ve uçak gövdesinin yıldırım koruması benzer bir iletken kabuk kullanır.',
    steps: [
      'Tahmin Et: Güçlü bir dış elektrik alan içine konulan içi boş kapalı metal kafesin içindeki net elektrik alan kafes yarıçapına bağlı mıdır?',
      'Gözle: Dış alanı ve kafes yarıçapını değiştirerek iç alanı ölç; ardından kafesi kaldırıp iç alan çizgilerindeki değişimi karşılaştır.',
      'Açıkla: İletken yüzeyindeki serbest yüklerin yeniden dağılımının kafes içindeki alanı nasıl sıfırladığını (Faraday zırhlaması) açıkla.'
    ],
    sources: [
      { label: 'OpenStax · Elektrostatik denge ve Faraday kafesi', url: 'https://openstax.org/books/college-physics-ap-courses/pages/18-3-conductors-and-electric-fields-in-static-equilibrium' }
    ],
    misconception: 'Zırhlama, iletken yüzeydeki serbest yüklerin elektrostatik dengeye gelene kadar yeniden dağılmasıyla gerçekleşir. İçeride bu yüklerin oluşturduğu alan dış alanı dengeler.',
    boundary: 'İdeal iletken silindirik kabuğun kesiti gösterilir. Dış alan statiktir ve boşluğun içinde yük yoktur. Geçici olaylar ile radyo frekansı zırhlaması modellenmez.',
    legend: [
      { color: PALETTE.cyan, label: 'Dış Elektrik Alan' },
      { color: PALETTE.blue, label: 'İndüklenen (−) Yük' },
      { color: PALETTE.red, label: 'İndüklenen (+) Yük' }
    ],
    controls: [
      { id: 'E0', label: 'Dış Elektrik Alan', min: 0, max: 50, step: 2, default: 30, unit: 'kV/m' },
      {
        id: 'cageIntact',
        type: 'select',
        label: 'Faraday Kafesi',
        default: 1,
        options: [
          { value: 1, label: 'Kapalı Kafes' },
          { value: 0, label: 'Kafes Yok' }
        ]
      },
      { id: 'rCage', label: 'Kafes Yarıçapı', visibleWhen: (st) => Number(st.cageIntact ?? 1) === 1, min: 1.0, max: 2.3, step: 0.1, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Aktif Zırhlama', values: { E0: 30, cageIntact: 1, rCage: 1.6 } },
      { label: 'Yıldırım', values: { E0: 50, cageIntact: 1, rCage: 1.8 } },
      { label: 'Kafessiz', values: { E0: 30, cageIntact: 0, rCage: 1.6 } }
    ],
    probe: {
      question: 'Şiddetli bir düzgün dış elektrik alan (E₀) içine yerleştirilen kapalı, içi boş metal bir kürenin iç boşluğundaki net elektrik alan kaçtır?',
      options: ['Dış alan kadar', 'Dış alanın yarısı', 'Dış alanın iki katı', 'Sıfır'],
      correct: 3,
      explanation: 'İletken yüzeydeki serbest yükler dış alana karşı koyacak biçimde yeniden dağılır ve elektrostatik dengede kapalı iletken boşluğun içinde net elektrik alan daima sıfır olur.'
    },
    init(st) {
      st.t = 0;
      st.chargeShift = Number(st.cageIntact) === 1 ? 1 : 0;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const target = (Number(st.cageIntact) === 1 && (st.E0 || 0) > 0.5) ? 1 : 0;
      if (!Number.isFinite(st.chargeShift)) st.chargeShift = target;
      st.chargeShift += (target - st.chargeShift) * (1 - Math.exp(-7 * d));
    },
    render2D(lab, st) {
      lab.setView(0, -0.2, 12.2);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const intact = Number(st.cageIntact) === 1;
      const R = st.rCage;

      // Capacitor test bay with electrodes on insulating, indexed fixtures.
      const left = lab.toScreen(-4.80, 2.75);
      const right = lab.toScreen(4.80, 2.75);
      const bottom = lab.toScreen(0, -2.75);
      const pPlateL = left, pPlateR = right;
      const plateH = bottom.y - left.y;
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.roundRect(left.x - 12, left.y - 8, right.x - left.x + 24, plateH + 16, 9);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.stroke();
      for (const [side, p, shade] of [[-1, left, '#a7534f'], [1, right, '#466a90']]) {
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.roundRect(p.x + (side < 0 ? -14 : 0), p.y, 14, plateH, 3);
        ctx.fill();
        const ceramic = lab.toScreen(side * 4.80, -3.08);
        ctx.fillStyle = '#b1c3bc';
        ctx.fillRect(p.x - 5 + side * 7, p.y + plateH, 10, Math.max(3, ceramic.y - p.y - plateH));
      }
      lab.drawLabBench(-3.08, -5.6, 5.6, { thickness: 0.27, ticks: false, material: 'steel' });

      // + / - terminals along plate edges
      ctx.font = '800 13px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = 0; k < 6; k++) {
        const py = pPlateL.y + ((k + 0.5) / 6) * plateH;
        ctx.fillStyle = '#ffffff';
        ctx.fillText('+', pPlateL.x - 8, py);
        ctx.fillText('−', pPlateR.x + 8, py);
      }
      ctx.restore();

      // Glowing Electric Field Lines with Animated Flux Beads
      if (st.E0 > 0.5) {
        const animT = st.t || 0;
        ctx.save();
        const yVals = [-2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2];
        yVals.forEach((y0, idx) => {
          const drawSegment = (pts) => {
            if (pts.length < 2) return;
            ctx.strokeStyle = PALETTE.cyan;
            ctx.globalAlpha = 0.25;
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            pts.forEach((pt, i) => {
              const sp = lab.toScreen(pt.x, pt.y);
              if (i === 0) ctx.moveTo(sp.x, sp.y);
              else ctx.lineTo(sp.x, sp.y);
            });
            ctx.stroke();

            ctx.globalAlpha = 0.82;
            ctx.lineWidth = 1.7;
            ctx.stroke();

            const u = ((animT * 0.45 + idx * 0.19) % 1 + 1) % 1;
            const pIdx = Math.min(pts.length - 1, Math.floor(u * pts.length));
            const spB = lab.toScreen(pts[pIdx].x, pts[pIdx].y);
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(spB.x, spB.y, 2.4, 0, Math.PI * 2);
            ctx.fill();
          };

          if (!intact) {
            const pts = [];
            for (let i = 0; i <= 24; i++) {
              pts.push({ x: -4.65 + (i / 24) * 9.3, y: y0 });
            }
            drawSegment(pts);
            return;
          }
          const entranceX = -4.65;
          const stream = y0 * (1 + R * R / (entranceX * entranceX + y0 * y0));
          const hitsShell = Math.abs(stream) < 2 * R;
          const surfaceY = stream / 2;
          const endX = hitsShell ? -Math.sqrt(R * R - surfaceY * surfaceY) : 0;
          const left = Array.from({ length: 37 }, (_, i) => {
            const x = entranceX + (endX - entranceX) * i / 36;
            let lo = Math.abs(x) < R ? Math.sqrt(Math.max(0, R * R - x * x)) : 0;
            let hi = Math.abs(stream);
            for (let j = 0; j < 18; j++) {
              const y = (lo + hi) / 2;
              if (y * (1 + R * R / (x * x + y * y)) < Math.abs(stream)) lo = y;
              else hi = y;
            }
            return { x, y: Math.sign(stream) * (lo + hi) / 2 };
          });
          const right = left.map(({ x, y }) => ({ x: -x, y })).reverse();
          if (hitsShell) {
            drawSegment(left);
            drawSegment(right);
          } else {
            drawSegment([...left, ...right.slice(1)]);
          }
        });
        ctx.restore();
      }

      // Faraday conducting copper/steel mesh shell
      const pCenter = lab.toScreen(0, 0);
      const rPx = R * lab.scale;
      if (intact) {
        studioArt.collar(ctx,pCenter.x,pCenter.y,rPx,22,true);
      studioArt.wireShell(ctx,pCenter.x,pCenter.y,rPx);
        ctx.save();
        const cageGrad = ctx.createRadialGradient(pCenter.x, pCenter.y, rPx * 0.15, pCenter.x, pCenter.y, rPx);
        cageGrad.addColorStop(0, 'rgba(16, 185, 129, 0.03)');
        cageGrad.addColorStop(0.85, 'rgba(16, 185, 129, 0.10)');
        cageGrad.addColorStop(1, 'rgba(52, 211, 153, 0.24)');
        ctx.fillStyle = cageGrad;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, rPx, 0, Math.PI * 2);
        ctx.fill();

        // Sectioned shell rim and mounting flange leave the cavity readable.
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#bf925f';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, Math.max(2, rPx - 4), 0, Math.PI * 2);
        ctx.stroke();
        const flangeY = pCenter.y + rPx;
        ctx.fillStyle = '#72968d';
        ctx.fillRect(pCenter.x - 11, flangeY - 2, 22, 7);
        ctx.restore();

        // Induced charges along outer surface
        if (st.E0 > 2) {
          const angles = [-0.95, -0.48, 0, 0.48, 0.95];
          ctx.save();
          ctx.font = '800 13px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (const a of angles) {
            const pNeg = lab.toScreen(-(R + 0.26) * Math.cos(a), (R + 0.26) * Math.sin(a));
            ctx.fillStyle = PALETTE.blue;
            ctx.beginPath();
            ctx.arc(pNeg.x, pNeg.y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText('−', pNeg.x, pNeg.y + 0.5);

            const pPos = lab.toScreen((R + 0.26) * Math.cos(a), (R + 0.26) * Math.sin(a));
            ctx.fillStyle = PALETTE.red;
            ctx.beginPath();
            ctx.arc(pPos.x, pPos.y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText('+', pPos.x, pPos.y + 0.5);
          }
          ctx.restore();
        }

        // Direct drag handle on Faraday cage rim to resize radius R
        lab.registerHandle('cage_radius', 0, R, (wx, wy) => {
          st.rCage = Number(clamp(Math.hypot(wx, wy), 1.0, 2.3).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 15, color: PALETTE.emerald, hint: 'Kafes Yarıçapı (R)' });
      }

      // Internal electrostatic field sensor / smartphone RF probe at center (0, 0)
      const probeW = clamp(R * 0.42 * lab.scale, 28, 48);
      const probeDrawn = drawSimSprite(ctx, 'rf_probe_device', pCenter.x, pCenter.y, probeW, {
        maxH: clamp(R * 0.88 * lab.scale, 52, 92),
        shadow: true,
        shadowBlur: 9,
        shadowOffsetY: 3
      });
      ctx.save();
      if (probeDrawn) {
        const indCol = intact ? PALETTE.emerald : PALETTE.red;
        ctx.fillStyle = indCol;
        ctx.shadowColor = indCol;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y - probeDrawn.h * 0.12, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = '700 7.5px "JetBrains Mono", monospace';
        ctx.fillStyle = intact ? '#6ee7b7' : '#fca5a5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(intact ? '0 kV/m' : `${fmt(st.E0, 0)}`, pCenter.x, pCenter.y + probeDrawn.h * 0.10);
      } else {
        ctx.fillStyle = intact ? PALETTE.emerald : PALETTE.red;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      const outerProbe = lab.toScreen(-3.66, 1.72);
      ctx.save();
      ctx.strokeStyle = '#d6b486';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(outerProbe.x - 5, outerProbe.y);
      ctx.lineTo(outerProbe.x + 5, outerProbe.y);
      ctx.moveTo(outerProbe.x, outerProbe.y - 5);
      ctx.lineTo(outerProbe.x, outerProbe.y + 5);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`E₀ = ${fmt(st.E0, 0)} kV/m`, -3.66, 1.47, { color: PALETTE.cyan });

      // Analog Field Meter in bottom-right showing E_iç
      const eInside = intact ? 0 : st.E0;
      lab.drawAnalogGauge(3.6, -2.15, 0.74, eInside, 50, 'İç Alan (E_iç)', 'kV/m', intact ? PALETTE.emerald : PALETTE.red, false);

      const narrowCage = lab.width < 520;
      lab.queueLabel(
        intact ? (narrowCage ? 'E_iç = 0 (Zırhlı)' : 'İç Alan: 0 kV/m (Zırhlı)') : `İç Alan: ${fmt(st.E0, 0)} kV/m`,
        0,
        narrowCage ? 0.1 : -0.55,
        { color: intact ? PALETTE.emerald : PALETTE.red, size: narrowCage ? 9.5 : undefined }
      );
      if (st.E0 > 1) {
        lab.drawVector(-4.1, 2.55, 1.3, 0, { color: PALETTE.cyan, label: 'E₀' });
      }
    },
    measure(st) {
      const intact = Number(st.cageIntact) === 1;
      const eInside = intact ? 0 : st.E0;
      const shieldPct = st.E0 > 0 ? (intact ? '100' : '0') : '—';
      return {
        metrics: [
          { label: 'Dış Alan', value: fmt(st.E0, 0), unit: 'kV/m' },
          { label: 'İç Alan', value: fmt(eInside, 1), unit: 'kV/m' },
          { label: 'Alan Azalması', value: shieldPct, unit: st.E0 > 0 ? '%' : '' },
          { label: 'Serbest Yük Dağılımı', value: intact && st.E0 > 0 ? 'Dış Yüzeyde' : 'Yok', unit: '' }
        ],
        headers: ['Kafes', 'E₀ (kV/m)', 'R (m)', 'E_iç (kV/m)', 'Zırhlama (%)'],
        row: [intact ? 'Kapalı' : 'Yok', fmt(st.E0, 0), intact ? fmt(st.rCage, 1) : '—', fmt(eInside, 1), shieldPct],
        plot: {
          title: 'Elektrik Alan – Konum',
          xLabel: 'x (m)',
          yLabel: 'Alan (kV/m)',
          xMin: -4,
          xMax: 4,
          yMin: 0,
          yMax: Math.max(10, st.E0 * (intact ? 2.2 : 1.25)),
          color: PALETTE.cyan,
          curveFn: (x) => {
            if (!intact) return st.E0;
            return Math.abs(x) < st.rCage ? 0 : st.E0 * (1 + (st.rCage / x) ** 2);
          },
          point: { x: 0, y: eInside }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.4 — Mıknatısların Etkileşimi ve Manyetik Alan Çizgileri
   * ========================================================================= */
  {
    code: 'FİZ.11.2.4',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Mıknatıs ve Manyetik Alan',
    skill: 'FBAB9 • Alan Çizgileri ve Vektör Analizi',
    outcome: 'İki çubuk mıknatıs arasındaki çekme-itme etkileşimini, manyetik alan çizgilerinin N\'den S\'ye yönelimini ve pusula sapmasını analiz eder.',
    context: 'İki çubuk mıknatısın zıt (N-S) ve aynı (N-N) kutup yerleşimleri ile pusula matrisi.',
    steps: [
      'Tahmin Et: İki mıknatıs yaklaştırıldığında alan çizgileri birbirini kesebilir mi? Eş ve zıt kutuplar arasındaki desen nasıl farklılaşır?',
      'Gözle: Kutup yönelimini, mesafesini ve mıknatıs şiddetini değiştirerek pusula/alan çizgisi dağılımını gözlemle.',
      'Açıkla: Alan çizgilerinin yönü ve sıklığıyla ilgili hangi örüntüleri buldun? Farklı kutup düzenlerine çizerek uygula.'
    ],
    misconception: 'Manyetik alan çizgilerinin birbirini kesebileceği veya yalnızca mıknatısların dışında var olduğu sanılır. Oysa alan çizgileri asla kesişmez ve mıknatıs içinde S\'den N\'ye kapalı döngüler oluşturur.',
    boundary: 'Alan çizgileri nitel kutup modeliyle çizilir. Sayısal alan ve kuvvet, noktasal dipol yaklaşımına dayanır. Ortam havadır ve mıknatıslar özdeştir.',
    legend: [
      { color: PALETTE.red, label: 'N Kutbu' },
      { color: PALETTE.blue, label: 'S Kutbu' },
      { color: PALETTE.cyan, label: 'Manyetik Alan' },
      { color: PALETTE.emerald, label: 'Etkileşim Kuvveti' }
    ],
    controls: [
      {
        id: 'config',
        type: 'select',
        label: 'Kutup Yönelimi',
        default: 'attract',
        options: [
          { value: 'attract', label: 'Zıt Kutuplar (Çekme)' },
          { value: 'repel', label: 'Aynı Kutuplar (İtme)' }
        ]
      },
      { id: 'dist', label: 'Kutup Mesafesi', min: 1.4, max: 5.2, step: 0.2, default: 2.8, unit: 'm' },
      { id: 'mStrength', label: 'Mıknatıs Şiddeti', min: 1, max: 5, step: 0.5, default: 3, unit: 'A·m²' }
    ],
    presets: [
      { label: 'N–S Çekme', values: { config: 'attract', dist: 2.2, mStrength: 3.5 } },
      { label: 'N–N İtme', values: { config: 'repel', dist: 2.2, mStrength: 3.5 } },
      { label: 'Uzak Etkileşim', values: { config: 'attract', dist: 4.8, mStrength: 3.0 } }
    ],
    probe: {
      question: 'İki özdeş çubuk mıknatısın N kutupları birbirine bakacak şekilde yaklaştırıldığında tam orta noktadaki bileşke manyetik alan hakkında ne söylenebilir?',
      options: [
        'İki mıknatısın alan çizgileri ortada dik kesişerek yukarı yönelir.',
        'Orta noktadaki alan yalnızca sol taraftaki mıknatısın kutbuna bağlıdır.',
        'İki mıknatısın alanları aynı yönde toplanarak maksimum değere ulaşır.',
        'İki mıknatısın alanları eşit ve zıt yönlü olduğu için bileşke alan sıfırdır.'
      ],
      correct: 3,
      explanation: 'İki özdeş N kutbundan çıkan manyetik alan vektörleri tam orta noktada eşit büyüklükte ve zıt yönlüdür; bu nedenle bileşke manyetik alan sıfır olur.'
    },
    init(st) {
      st.t = 0;
      st.needleAng = 0;
      st.needleOmega = 0;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const { fieldAt } = this.fieldMap(st);
      const { bx, by } = fieldAt(0, 1.55);
      const bMag = Math.hypot(bx, by);
      const targetAng = bMag > 1e-5 ? Math.atan2(-by, bx) : 0;
      if (!Number.isFinite(st.needleAng)) { st.needleAng = targetAng; st.needleOmega = 0; }
      // Magnetic dipole torque tau = m * B * sin(theta_target - theta)
      const torqueGain = clamp(18 * Math.min(bMag, 4), 4, 48);
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const diff = Math.atan2(Math.sin(targetAng - st.needleAng), Math.cos(targetAng - st.needleAng));
        const alpha = torqueGain * Math.sin(diff) - 4.8 * st.needleOmega;
        st.needleOmega += alpha * h;
        st.needleAng += st.needleOmega * h;
      }
    },
    fieldMap(st) {
      const isAttract = st.config === 'attract';
      const magLen = 2.0;
      const halfGap = st.dist * 0.5;
      const c1 = -(halfGap + magLen * 0.5);
      const c2 = halfGap + magLen * 0.5;

      // Magnetic poles: Left magnet is S(left) - N(right)
      // Right magnet: attract => S(left) - N(right); repel => N(left) - S(right)
      const poles = [
        { x: c1 - magLen * 0.42, y: 0, q: -st.mStrength },
        { x: c1 + magLen * 0.42, y: 0, q: st.mStrength },
        { x: c2 - magLen * 0.42, y: 0, q: isAttract ? -st.mStrength : st.mStrength },
        { x: c2 + magLen * 0.42, y: 0, q: isAttract ? st.mStrength : -st.mStrength }
      ];

      const fieldAt = (x, y) => {
        let bx = 0;
        let by = 0;
        for (const p of poles) {
          const dx = x - p.x;
          const dy = y - p.y;
          const r2 = dx * dx + dy * dy + 0.04;
          const r3 = r2 * Math.sqrt(r2);
          bx += (p.q * dx) / r3;
          by += (p.q * dy) / r3;
        }
        return { bx, by };
      };

      return { c1, c2, poles, fieldAt };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.5);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const isAttract = st.config === 'attract';
      const magLen = 2.0;
      const magH = 0.65;
      const { c1, c2, poles, fieldAt } = this.fieldMap(st);
      // Framed borosilicate magnetic field inspection plate
      const upper = lab.toScreen(-5.64, 3.24);
      const lower = lab.toScreen(5.64, -2.12);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.32)' : 'rgba(255, 255, 255, 0.52)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(15, 107, 99, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(upper.x, upper.y, lower.x - upper.x, lower.y - upper.y, 10);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(upper.x + 12, upper.y + 1);
      ctx.lineTo(lower.x - 12, upper.y + 1);
      ctx.stroke();
      ctx.restore();

      // Jewel-bearing miniature laboratory compass array showing exact B direction
      ctx.save();
      for (let gx = -5.2; gx <= 5.2; gx += 0.95) {
        for (let gy = -1.9; gy <= 2.85; gy += 0.95) {
          if (Math.abs(gy) < 0.55 && (Math.abs(gx - c1) < 1.2 || Math.abs(gx - c2) < 1.2)) continue;
          const { bx, by } = fieldAt(gx, gy);
          const mag = Math.hypot(bx, by);
          if (mag < 1e-4) continue;
          const ang = Math.atan2(-by, bx); // screen Y down
          const sp = lab.toScreen(gx, gy);
          ctx.save();
          ctx.translate(sp.x, sp.y);
          // Subtle glass compass bezel & shadow
          ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.72)';
          ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.34)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.rotate(ang);
          // Tapered diamond N (red) & S (cobalt/slate) compass needle
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(9.5, 0);
          ctx.lineTo(0, -2.5);
          ctx.lineTo(0, 2.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = lab.isDark ? '#60a5fa' : '#2563eb';
          ctx.beginPath();
          ctx.moveTo(-9.5, 0);
          ctx.lineTo(0, -2.5);
          ctx.lineTo(0, 2.5);
          ctx.closePath();
          ctx.fill();
          // Brass pivot pin
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // Trace glowing field streamlines from positive (N) poles
      const animT = st.t || 0;
      ctx.save();
      const nPoles = poles.filter((p) => p.q > 0);
      for (const np of nPoles) {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          let x = np.x + Math.cos(a) * 0.22;
          let y = np.y + Math.sin(a) * 0.22;
          const pts = [{ x, y }];
          for (let step = 0; step < 90; step++) {
            const { bx, by } = fieldAt(x, y);
            const m = Math.hypot(bx, by);
            if (m < 1e-4) break;
            x += (bx / m) * 0.14;
            y += (by / m) * 0.14;
            if (Math.abs(x) > 6.4 || Math.abs(y) > 3.8) break;
            pts.push({ x, y });
            if (poles.some((p) => p.q < 0 && Math.hypot(x - p.x, y - p.y) < 0.22)) break;
          }
          if (pts.length < 3) continue;

          // Soft outer glow
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 4.0;
          ctx.beginPath();
          pts.forEach((pt, idx) => {
            const sp = lab.toScreen(pt.x, pt.y);
            if (idx === 0) ctx.moveTo(sp.x, sp.y);
            else ctx.lineTo(sp.x, sp.y);
          });
          ctx.stroke();

          // Crisp inner core
          ctx.globalAlpha = 0.78;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Crisp N -> S directional arrowhead chevron along streamline
          if (pts.length >= 8) {
            const midI = Math.floor(pts.length * 0.46);
            const pA = lab.toScreen(pts[midI - 1].x, pts[midI - 1].y);
            const pB = lab.toScreen(pts[midI + 1].x, pts[midI + 1].y);
            const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
            ctx.save();
            ctx.translate(pB.x, pB.y);
            ctx.rotate(ang);
            ctx.fillStyle = '#0284c7';
            ctx.globalAlpha = 0.88;
            ctx.beginPath();
            ctx.moveTo(5, 0);
            ctx.lineTo(-3.5, -3.5);
            ctx.lineTo(-1.6, 0);
            ctx.lineTo(-3.5, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Moving flux bead
          const u = ((animT * 0.4 + k * 0.21) % 1 + 1) % 1;
          const bIdx = Math.min(pts.length - 1, Math.floor(u * pts.length));
          const spB = lab.toScreen(pts[bIdx].x, pts[bIdx].y);
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(spB.x, spB.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Grounded laboratory rail & non-magnetic brass sliding carriers under magnets
      lab.drawLabBench(-2.35, -5.8, 5.8, { thickness: 0.34, ticks: true });
      [c1, c2].forEach((mx) => {
        const pTop = lab.toScreen(mx, -0.32);
        const pBot = lab.toScreen(mx, -2.35);
        ctx.save();
        const postG = ctx.createLinearGradient(pTop.x - 4.5, 0, pTop.x + 4.5, 0);
        postG.addColorStop(0, '#475569');
        postG.addColorStop(0.38, '#e2e8f0');
        postG.addColorStop(1, '#1e293b');
        ctx.fillStyle = postG;
        ctx.fillRect(pTop.x - 4.5, pTop.y, 9, pBot.y - pTop.y - 6);
        const baseG = ctx.createLinearGradient(0, pBot.y - 9, 0, pBot.y);
        baseG.addColorStop(0, '#475569');
        baseG.addColorStop(1, '#0f172a');
        ctx.fillStyle = baseG;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(pBot.x - 17, pBot.y - 9, 34, 9, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(pBot.x + 10, pBot.y - 4.5, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw photorealistic brushed Alnico bar magnets (S on left, N on right when flipNS=false)
      const drawPhotorealMagnet = (cxWorld, flipNS) => {
        lab.drawBarMagnet(cxWorld, 0, magLen, magH, flipNS ? Math.PI : 0);
      };
      drawPhotorealMagnet(c1, false);
      drawPhotorealMagnet(c2, !isAttract);

      // Interaction force vectors
      const fDir = isAttract ? 1 : -1;
      const fLen = clamp((st.mStrength * st.mStrength) / (st.dist * st.dist) * 0.55, 0.45, 2.0);
      lab.drawVector(c1, 0.55, fDir * fLen, 0, { color: PALETTE.emerald, label: 'F' });
      lab.drawVector(c2, 0.55, -fDir * fLen, 0, { color: PALETTE.emerald, label: 'F' });

      const midpoint = lab.toScreen(0, 0);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#f5d4a2' : '#916636';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(midpoint.x, midpoint.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('Orta nokta', 0, -0.39, { color: PALETTE.amber });
      // Draggable handles on left and right magnets to adjust separation distance d
      lab.registerHandle('mag_left', c1, 0, (wx) => {
        const halfG = clamp(-wx - magLen * 0.5, 0.7, 2.6);
        st.dist = Number((halfG * 2).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: PALETTE.red, hint: 'Mesafe (d)' });

      lab.registerHandle('mag_right', c2, 0, (wx) => {
        const halfG = clamp(wx - magLen * 0.5, 0.7, 2.6);
        st.dist = Number((halfG * 2).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 22, color: isAttract ? PALETTE.blue : PALETTE.red, hint: 'Mesafe (d)' });
    },
    measure(st) {
      const isAttract = st.config === 'attract';
      const dCenter = st.dist + 2.0;
      const rMid = dCenter * 0.5;
      // Exact axial magnetic dipole field B = (μ0 / 4π) * (2M / r^3) * 2 (two dipoles aligned when attracting)
      const bMid = isAttract
        ? 2 * (CONST.mu0 / (4 * Math.PI)) * (2 * st.mStrength) / Math.pow(rMid, 3) * 1e6
        : 0; // μT
      // Exact axial dipole-dipole force F = (3 μ0 / 2π) * M^2 / d_center^4 (in μN)
      const fDipole = (3 * CONST.mu0 / (2 * Math.PI)) * (st.mStrength * st.mStrength) / Math.pow(dCenter, 4) * 1e6;
      return {
        metrics: [
          { label: 'Etkileşim', value: isAttract ? 'Çekme (N–S)' : 'İtme (N–N)', unit: '' },
          { label: 'Merkez Alan', value: fmt(bMid, 2), unit: 'μT' },
          { label: 'Dipol Kuvveti', value: fmt(fDipole, 3), unit: 'μN' },
          { label: 'Mesafe', value: fmt(st.dist, 1), unit: 'm' }
        ],
        headers: ['Düzen', 'd (m)', 'M (A·m²)', 'B_orta (μT)', 'F (μN)'],
        row: [isAttract ? 'N-S' : 'N-N', fmt(st.dist, 1), fmt(st.mStrength, 1), fmt(bMid, 2), fmt(fDipole, 3)],
        plot: {
          title: 'Manyetik Kuvvet – Kutup Aralığı',
          xLabel: 'd (m)',
          yLabel: 'Kuvvet (μN)',
          xMin: 1.4,
          xMax: 5.4,
          yMin: 0,
          yMax: (3 * CONST.mu0 / (2 * Math.PI)) * (st.mStrength * st.mStrength) / Math.pow(1.4 + 2.0, 4) * 1e6 * 1.15,
          color: PALETTE.emerald,
          curveFn: (dx) => (3 * CONST.mu0 / (2 * Math.PI)) * (st.mStrength * st.mStrength) / Math.pow(dx + 2.0, 4) * 1e6,
          point: { x: st.dist, y: fDipole }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.8 — Akım Geçen Düz İletken Tele Manyetik Alanda Etki Eden Kuvvet
   * ========================================================================= */
  {
    code: 'FİZ.11.2.8',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Akım Geçen Tele Manyetik Kuvvet',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Düzgün manyetik alanda akım geçen düz iletken tele etki eden manyetik kuvvetin yönünü ve büyüklüğünü akım, manyetik alan, tel uzunluğu ve açıya bağlı olarak deneyle belirler.',
    context: 'Mıknatıs kutupları arasına gerilen bakır iletken tel üzerinden akım geçirildiğinde telin yana sapmasını ve manyetik ray düzeneğindeki kuvveti inceleyin.',
    steps: [
      'Tahmin Et: Akım taşıyan bir tel manyetik alan çizgilerine paralel yerleştirildiğinde üzerine manyetik kuvvet etki eder mi?',
      'Gözle: Tel–alan açısını 0°’den 90°’ye değiştir; ardından akım, manyetik alan ve tel uzunluğunu oynatıp kuvvet vektörünü kaydet.',
      'Açıkla: Açı ile kuvvet büyüklüğü arasındaki ilişkiyi üç ölçümle yorumla. Akımın yönü değiştiğinde ne oldu?'
    ],
    misconception: 'Manyetik alan çizgileri yönünde akım geçen tele de kuvvet etki ettiği sanılır; oysa tel manyetik alan çizgilerine paralel konuma geldiğinde tele etki eden manyetik kuvvet sıfır olur.',
    boundary: 'Tel düzgün ve homojen manyetik alan bölgesinde yer alır; yer çekimi ve temas sürtünmesi kuvvet ölçümünden ayrıştırılmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'Manyetik Alan' },
      { color: PALETTE.amber, label: 'Akım Taşıyan Tel' },
      { color: PALETTE.red, label: 'Manyetik Kuvvet' }
    ],
    controls: [
      { id: 'B', label: 'Manyetik Alan', min: 0.2, max: 2.0, step: 0.1, default: 1.0, unit: 'T' },
      { id: 'I', label: 'Akım Şiddeti', min: -8.0, max: 8.0, step: 0.5, default: 4.0, unit: 'A' },
      { id: 'L', label: 'Tel Uzunluğu', min: 0.2, max: 1.2, step: 0.05, default: 0.6, unit: 'm' },
      { id: 'theta', label: 'Tel – Alan Açısı', min: 0, max: 180, step: 5, default: 90, unit: '°' }
    ],
    presets: [
      { label: 'Alana Dik', values: { B: 1.0, I: 4.0, L: 0.6, theta: 90 } },
      { label: 'Ters Akım', values: { B: 1.0, I: -4.0, L: 0.6, theta: 90 } },
      { label: 'Eğik Tel', values: { B: 1.2, I: 5.0, L: 0.8, theta: 30 } },
      { label: 'Paralel', values: { B: 1.5, I: 6.0, L: 0.8, theta: 0 } }
    ],
    probe: {
      question: 'Düzgün manyetik alan içinde sabit akım taşıyan düz bir tel, alan çizgilerine dik konumdan paralel konuma getirilirse tele etki eden manyetik kuvvet nasıl değişir?',
      options: [
        'Yönü tersine döner ama büyüklüğü değişmez.',
        'Artarak iki katına çıkar.',
        'Değişmez, aynı kalır.',
        'Azalarak sıfıra iner.'
      ],
      correct: 3,
      explanation: 'Tele etki eden manyetik kuvvet telin manyetik alana dik bileşeniyle oluşur; tel alan çizgilerine paralel konuma yaklaştıkça dik bileşen küçülür ve tam paralelde kuvvet sıfırlanır.'
    },
    init(st) {
      st.phase = 0;
    },
    update(st, dt) {
      st.phase = (st.phase + st.I * dt * 0.7) % (Math.PI * 200);
    },
    render2D(lab, st) {
      lab.setView(0, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const rad = deg2rad(st.theta);
      const signedForce = wireForce(st);

      const benchY = -2.95;
      lab.drawLabBench(benchY, -5.8, 5.8, { thickness: 0.28, material: 'steel' });
      const panelTop = lab.toScreen(-3.47, 1.82);
      const panelFloor = lab.toScreen(3.47, -1.56);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.38)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(panelTop.x, panelTop.y, panelFloor.x - panelTop.x, panelFloor.y - panelTop.y, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Left N and Right S Alnico magnet pole shoes producing horizontal uniform B
      drawPoleShoeA(lab, -4.45, 0.25, 2.0, 2.9, 'N', benchY);
      drawPoleShoeA(lab, 4.45, 0.25, 2.0, 2.9, 'S', benchY);

      // Horizontal uniform B field lines between poles (-3.3 to +3.3)
      ctx.save();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      const alphaB = 0.24 + clamp(st.B * 0.22, 0.1, 0.45);
      ctx.globalAlpha = alphaB;
      for (let y = -0.95; y <= 1.5; y += 0.6) {
        const p1 = lab.toScreen(-3.35, y);
        const p2 = lab.toScreen(3.35, y);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const mid = lab.toScreen(-1.9, y);
        ctx.beginPath();
        ctx.moveTo(mid.x - 5, mid.y - 4);
        ctx.lineTo(mid.x + 5, mid.y);
        ctx.lineTo(mid.x - 5, mid.y + 4);
        ctx.stroke();
      }
      ctx.restore();

      // Straight copper conductor centered at (0, 0.25) at angle theta to +X B-field
      const cx = 0;
      const cy = 0.25;
      const halfL = 0.55 + st.L * 1.15;
      const dx = Math.cos(rad) * halfL;
      const dy = Math.sin(rad) * halfL;

      const pA = lab.toScreen(cx - dx, cy - dy);
      const pB = lab.toScreen(cx + dx, cy + dy);
      const pC = lab.toScreen(cx, cy);

      ctx.save();
      // Support pivot stand behind conductor
      const pStand = lab.toScreen(cx, -2.95);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pC.x, pC.y);
      ctx.lineTo(pStand.x, pStand.y);
      ctx.stroke();

      const pivotRadius = Math.max(13, 0.44 * lab.scale);
      ctx.strokeStyle = '#b89d6f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pC.x, pC.y, pivotRadius, Math.PI, 2 * Math.PI);
      ctx.stroke();
      for (let degree = 0; degree <= 180; degree += 15) {
        const t = degree * Math.PI / 180;
        const inner = pivotRadius - (degree % 45 === 0 ? 4 : 2);
        ctx.beginPath();
        ctx.moveTo(pC.x + Math.cos(t) * inner, pC.y - Math.sin(t) * inner);
        ctx.lineTo(pC.x + Math.cos(t) * pivotRadius, pC.y - Math.sin(t) * pivotRadius);
        ctx.stroke();
      }

      // 3D cylindrical copper wire body
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      // Animated current drift chevrons along wire
      if (Math.abs(st.I) > 0.1) {
        const sgn = Math.sign(st.I);
        const wireAng = Math.atan2(pB.y - pA.y, pB.x - pA.x) + (sgn < 0 ? Math.PI : 0);
        for (let k = 0; k < 4; k++) {
          const u = (((k / 4) + (st.phase * 0.12)) % 1 + 1) % 1;
          const qx = pA.x + (pB.x - pA.x) * u;
          const qy = pA.y + (pB.y - pA.y) * u;
          ctx.save();
          ctx.translate(qx, qy);
          ctx.rotate(wireAng);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-4, -3.5);
          ctx.lineTo(4, 0);
          ctx.lineTo(-4, 3.5);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Out-of-page (⊙) / Into-page (⊗) magnetic force badge at wire center
      if (Math.abs(signedForce) > 1e-9) {
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.arc(pC.x, pC.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        if (signedForce > 0) {
          ctx.beginPath();
          ctx.arc(pC.x, pC.y, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(pC.x - 5, pC.y - 5); ctx.lineTo(pC.x + 5, pC.y + 5);
          ctx.moveTo(pC.x + 5, pC.y - 5); ctx.lineTo(pC.x - 5, pC.y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Angle arc between B (+X) and wire
      if (st.theta > 4 && st.theta < 176) {
        lab.drawAngleArc(cx, cy, 0.9, 0, rad, 'θ', PALETTE.amber);
      }

      // Direct drag handle at wire tip to rotate angle theta and adjust length L
      lab.registerHandle('wire_tip', cx + dx, cy + dy, (wx, wy) => {
        const rx = wx - cx;
        const ry = Math.max(0, wy - cy);
        const ang = clamp(Math.round(rad2deg(Math.atan2(ry, rx)) / 5) * 5, 0, 180);
        const dist = clamp(Math.hypot(rx, ry), 0.78, 1.93);
        const newL = clamp(Math.round(((dist - 0.55) / 1.15) * 20) / 20, 0.2, 1.2);
        st.theta = ang;
        st.L = newL;
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber, hint: 'Açı ve Uzunluk' });

      // The inset depicts the sign of the displacement along its own rails.
      const railBoxTL = lab.toScreen(-3.88, -1.55);
      const railBoxBR = lab.toScreen(-0.72, -2.73);
      const railW = railBoxBR.x - railBoxTL.x;
      const railH = railBoxBR.y - railBoxTL.y;
      ctx.save();
      const darkRail = lab.isDark;
      ctx.fillStyle = darkRail ? 'rgba(9, 14, 28, 0.85)' : 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = darkRail ? '#475569' : '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(railBoxTL.x, railBoxTL.y, railBoxBR.x - railBoxTL.x, railBoxBR.y - railBoxTL.y, 7);
      ctx.fill();
      ctx.stroke();

      const rMidY = railBoxTL.y + railH * 0.64;
      const rMidX = (railBoxTL.x + railBoxBR.x) * 0.5;
      const railGap = Math.min(12, railH * 0.18);
      const railPad = railW * 0.12;
      ctx.fillStyle = darkRail ? '#cbd5e1' : '#334155';
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ray sapması', rMidX, railBoxTL.y + railH * 0.24, railW * 0.86);

      // Parallel conductive rails
      ctx.strokeStyle = darkRail ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(railBoxTL.x + railPad, rMidY - railGap); ctx.lineTo(railBoxBR.x - railPad, rMidY - railGap);
      ctx.moveTo(railBoxTL.x + railPad, rMidY + railGap); ctx.lineTo(railBoxBR.x - railPad, rMidY + railGap);
      ctx.stroke();

      // Sliding rod displaced by signedForce
      const rodShift = clamp(signedForce / 14, -1, 1) * railW * 0.29;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.min(6, railH * 0.11);
      ctx.beginPath();
      ctx.moveTo(rMidX + rodShift, rMidY - railGap - 1);
      ctx.lineTo(rMidX + rodShift, rMidY + railGap + 1);
      ctx.stroke();
      ctx.restore();

      // Live bipolar analog dynamometer & ammeter centered cleanly between rail inset and right S magnet pedestal
      lab.drawAnalogGauge(0.45, -2.14, 0.62, st.I, 8, 'Akım', 'A', PALETTE.amber, true);
      lab.drawAnalogGauge(1.92, -2.14, 0.62, signedForce, 19.2, 'Kuvvet', 'N', PALETTE.red, true);

      lab.queueLabel('Manyetik Alan', 0, 2.05, { color: PALETTE.cyan });
      lab.queueLabel(
        Math.abs(signedForce) < 0.05 ? 'Kuvvet Sıfır' : signedForce > 0 ? 'Kuvvet Dışa (⊙)' : 'Kuvvet İçe (⊗)',
        0, -0.82, { color: PALETTE.red }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.4, 3.35, 7.1], [0, 0.40, 0], 1.09);
      addFieldBench3D(vp, 2.63, 0.7);
      const { simRoot: root } = vp;
      const pivot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 20)), pbrMat(vp, 'darkSteel'));
      pivot.rotation.x = Math.PI / 2;
      pivot.position.set(0, 0.7, -0.42);
      const support = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.23, 1.86, 0.22)), pbrMat(vp, 'steel'));
      support.position.set(0, -0.23, -0.76);
      root.add(pivot, support);

      const fields = [-0.06, 0.70, 1.46].map(() => vp.makeArrow3D(0x138fbb, 0.023));
      const readout = addInstrumentDisplay(vp, root, [0, 2.18, 0], 1.76, 0.55);

      const wire = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.06, 0.06, 1, 16)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 }))
      );
      wire.position.set(0, 0.7, 0);
      vp.simRoot.add(wire);

      const arrowI = vp.makeArrow3D(0xf59e0b, 0.032);
      const arrowF = vp.makeArrow3D(0xef4444, 0.040);
      const capGeo = vp.track(new THREE.CylinderGeometry(0.088, 0.088, 0.20, 16));
      const capMat = pbrMat(vp, 'ceramic');
      const endCaps = [-1, 1].map(() => {
        const cap = new THREE.Mesh(capGeo, capMat);
        root.add(cap);
        return cap;
      });
      const particleGeo = vp.track(new THREE.SphereGeometry(0.045, 10, 8));
      const particleMat = vp.track(new THREE.MeshBasicMaterial({ color: 0xffcf71 }));
      const markers = Array.from({length: 6}, () => {
        const marker = new THREE.Mesh(particleGeo, particleMat);
        root.add(marker);
        return marker;
      });

      // Machined support flange, brass binding posts, rotary protractor dial & braided feeder leads
      const supBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.09, 0.56)), pbrMat(vp, 'castIron'));
      supBase.position.set(0, -1.29, -0.76);
      const protRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.38, 0.022, 10, 32)), pbrMat(vp, 'brass'));
      protRing.position.set(0, 0.7, -0.34);
      const protHub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.20, 0.20, 0.04, 20)), pbrMat(vp, 'steel'));
      protHub.rotation.x = Math.PI / 2;
      protHub.position.set(0, 0.7, -0.34);
      root.add(supBase, protRing, protHub);
      for (let t = 0; t < 8; t++) {
        const ang = (t * Math.PI) / 4;
        const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.018, 0.075, 0.018)), pbrMat(vp, 'brass'));
        tick.position.set(Math.cos(ang) * 0.34, 0.7 + Math.sin(ang) * 0.34, -0.33);
        tick.rotation.z = ang - Math.PI / 2;
        root.add(tick);
      }

      const forceRailMat = customMat(vp, { color: 0x40625c, metalness: 0.40, roughness: 0.48 });
      const forceRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.06, 1.61)), forceRailMat);
      forceRail.position.set(0, -1.24, 0.18);
      const notchGeo = vp.track(new THREE.BoxGeometry(0.112, 0.006, 0.014));
      const notchMat = pbrMat(vp, 'steel');
      for (let i = -5; i <= 5; i++) {
        const notch = new THREE.Mesh(notchGeo, notchMat);
        notch.position.set(0, -1.207, 0.18 + i * 0.138);
        root.add(notch);
      }
      const forcePointer = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.055, 0.054)), pbrMat(vp, 'brass'));
      forcePointer.position.set(0, -1.18, 0.18);
      const angleCursor = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.064, 0.064, 0.022)),
        customMat(vp, { color: 0xe5bb74, emissive: 0x9f6338, emissiveIntensity: 0.23 }));
      root.add(forceRail, forcePointer, angleCursor);
      const collarGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16));
      const collarMat = pbrMat(vp, 'brass');
      const collars = [-1, 1].map(() => {
        const cl = new THREE.Mesh(collarGeo, collarMat);
        root.add(cl);
        return cl;
      });
      addBindingPostPair(vp, root, -0.45, 0.45, -1.32, 0.55);
      addJumperCable(vp, root, [-0.45, -1.22, 0.55], [-0.95, 0.25, 0.12], 0.18, 0xef4444);
      addJumperCable(vp, root, [0.45, -1.22, 0.55], [0.95, 0.25, 0.12], 0.18, 0x3b82f6);

      const wireLight = new THREE.PointLight(0xf59e0b, 0.65, 4.2);
      wireLight.position.set(0, 0.75, 0.35);
      root.add(wireLight);

      return { wire, arrowI, arrowF, endCaps, collars, fields, readout, markers, wireLight, forcePointer, angleCursor, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.wire) return;
      const rad = deg2rad(st.theta);
      const len = 0.8 + st.L * 2.0;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);
      ctx.wire.scale.y = len;
      ctx.wire.rotation.z = rad - Math.PI / 2;

      ctx.angleCursor.position.set(0.38 * dx, 0.7 + 0.38 * dy, -0.31);
      const signI = Math.sign(st.I);
      ctx.endCaps.forEach((cap, i) => {
        const t = (i === 0 ? -1 : 1) * len / 2;
        cap.position.set(t * dx, 0.7 + t * dy, 0);
        cap.rotation.z = ctx.wire.rotation.z;
        if (ctx.collars?.[i]) {
          const tc = t * 0.92;
          ctx.collars[i].position.set(tc * dx, 0.7 + tc * dy, 0);
          ctx.collars[i].rotation.z = ctx.wire.rotation.z;
        }
      });
      if (ctx.wireLight) ctx.wireLight.intensity = 0.2 + Math.min(1.4, Math.abs(st.I) * 0.18);
      ctx.fields.forEach((arrow, i) => {
        const span = 3.1 + (st.B - 0.2) * 0.54;
        arrow.set([-span / 2, [-0.06, 0.70, 1.46][i], -0.17], [span, 0, 0]);
      });
      ctx.markers.forEach((marker, i) => {
        const cycle = (i / ctx.markers.length + (st.phase || 0) * 0.32) % 1;
        const t = (cycle < 0 ? cycle + 0.5 : cycle - 0.5) * len;
        marker.position.set(t * dx, 0.7 + t * dy, 0.076);
        marker.visible = signI !== 0;
      });
      if (signI !== 0) {
        ctx.arrowI.set([-dx * len * 0.4 * signI, 0.7 - dy * len * 0.4 * signI, 0.14], [dx * len * 0.8 * signI, dy * len * 0.8 * signI, 0]);
      } else {
        ctx.arrowI.set([0, 0.7, 0], [0, 0, 0]);
      }

      const force = wireForce(st);
      ctx.forcePointer.position.z = 0.18 + 0.67 * Math.tanh(force / 4);
      ctx.arrowF.set([0, 0.7, 0], [0, 0, 2.0 * Math.tanh(force / 4)]);
      const text = fmt(force, 2);
      ctx.readout.paint(text, g => {
        g.font = '700 37px system-ui';
        g.fillStyle = '#e4f9ff';
        g.fillText('Manyetik kuvvet', 21, 56);
        g.font = '650 48px system-ui';
        g.fillStyle = '#ffb3b9';
        g.fillText(text + ' N', 21, 117);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    },
    measure(st) {
      const signedForce = wireForce(st);
      const fMag = Math.abs(signedForce);
      const dirTxt = fMag < 1e-5 ? 'Kuvvet Yok' : signedForce > 0 ? 'Sayfadan Dışa (⊙)' : 'Sayfadan İçe (⊗)';

      return {
        metrics: [
          { label: 'Kuvvet Büyüklüğü', value: fmt(fMag, 2), unit: 'N' },
          { label: 'Kuvvetin z Bileşeni', value: fmt(signedForce, 2), unit: 'N' },
          { label: 'Kuvvet Yönü', value: dirTxt, unit: '' },
          { label: 'Akım Şiddeti', value: fmt(st.I, 1), unit: 'A' },
          { label: 'Tel Uzunluğu', value: fmt(st.L, 2), unit: 'm' }
        ],
        headers: ['Alan (T)', 'Akım (A)', 'Uzunluk (m)', 'Açı (°)', 'F_z (N)'],
        row: [fmt(st.B, 1), fmt(st.I, 1), fmt(st.L, 2), fmt(st.theta, 0), fmt(signedForce, 2)],
        plot: {
          title: 'Manyetik Kuvvet – Tel Açısı',
          xLabel: 'Açı (°)',
          yLabel: 'İşaretli Kuvvet F_z (N) [+Dışa / −İçe]',
          xMin: 0,
          xMax: 180,
          yMin: -19.5,
          yMax: 19.5,
          color: PALETTE.red,
          curveFn: (d) => wireForce(st, d),
          point: { x: st.theta, y: signedForce }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.6 — Akım Makarasının (Selenoid) Oluşturduğu Manyetik Alan
   * ========================================================================= */
  {
    code: 'FİZ.11.2.6',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Akım Makarası Manyetik Alanı',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Üzerinden akım geçen bobinin (selenoid) merkez ekseninde oluşturduğu manyetik alanın yönünü ve büyüklüğünü akım, sarım sayısı ve makara uzunluğuna bağlı olarak deneyle inceler.',
    context: 'Laboratuvar akım makarasının içinde oluşan düzgün manyetik alan çizgilerini ve akım yönüne göre kutup değişimini inceleyin.',
    steps: [
      'Tahmin Et: Bir akım makarasının sarım sayısını sabit tutup boyunu iki katına uzatırsan içindeki manyetik alan değişir mi?',
      'Gözle: Akım şiddeti, sarım sayısı ve makara uzunluğunu tek tek değiştirerek merkezdeki manyetik alan büyüklüğünü ve yönünü ölç.',
      'Açıkla: Bobinin uzunluğunu ve sarım sayısını ayrı ayrı değiştir. Hangi ayarlarda benzer alanlar ölçtün?'
    ],
    misconception: 'Selenoidin manyetik alanının yalnızca toplam sarım sayısına bağlı olduğu sanılır; oysa belirleyici olan birim uzunluğa düşen sarım sıklığıdır.',
    boundary: 'Uzun ideal selenoid yaklaşımı kullanılır; merkez eksenindeki düzgün alan hesaplanır.',
    legend: [
      { color: PALETTE.amber, label: 'Bobin Akımı' },
      { color: PALETTE.cyan, label: 'İç Manyetik Alan' },
      { color: PALETTE.red, label: 'N Kutbu' }
    ],
    controls: [
      { id: 'I', label: 'Akım Şiddeti', min: -10, max: 10, step: 0.5, default: 4, unit: 'A' },
      { id: 'N', label: 'Sarım Sayısı', min: 100, max: 1000, step: 50, default: 400, unit: 'sarım' },
      { id: 'L', label: 'Makara Uzunluğu', min: 0.1, max: 0.6, step: 0.05, default: 0.25, unit: 'm' }
    ],
    presets: [
      { label: 'Temel Bobin', values: { I: 4, N: 400, L: 0.25 } },
      { label: 'Ters Akım', values: { I: -4, N: 400, L: 0.25 } },
      { label: 'Sık Sarım', values: { I: 6, N: 1000, L: 0.2 } }
    ],
    probe: {
      question: 'Uzunluğu L, sarım sayısı N olan bir selenoidden sabit akım geçerken merkezdeki manyetik alan ölçülüyor. Hem sarım sayısı hem makara uzunluğu iki katına çıkarılırsa merkezdeki manyetik alan nasıl değişir?',
      options: ['İki katına çıkar.', 'Dört katına çıkar.', 'Yarıya iner.', 'Sabit kalır, değişmez.'],
      correct: 3,
      explanation: 'Selenoidin merkezindeki manyetik alan birim uzunluktaki sarım sayısına (sarım yoğunluğuna) bağlıdır. Hem sarım sayısı hem uzunluk iki katına çıkarsa sarım yoğunluğu değişmez; dolayısıyla manyetik alan sabit kalır.'
    },
    init(st) {
      st.animT = 0;
      st.phase = 0;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      st.animT = (st.animT || 0) + d;
      st.phase = (st.phase || 0) + Math.abs(st.I) * 0.45 * d;
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 12.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const B_mT = CONST.mu0 * (st.N / st.L) * st.I * 1e3;
      const dir = Math.sign(st.I);
      const halfL = 1.10 + (st.L - 0.10) * 4.70;
      const radY = 1.05;
      const cy = 0.25;
      const animT = st.animT || 0;

      const benchY = -3.25;
      lab.drawLabBench(benchY, -6.2, 6.2, { thickness: 0.29, material: 'steel' });
      const baseLeft = lab.toScreen(-4.18, benchY + 0.2);
      const baseRight = lab.toScreen(4.18, benchY + 0.2);
      ctx.save();
      ctx.fillStyle = '#3d605c';
      ctx.beginPath();
      ctx.roundRect(baseLeft.x, baseLeft.y - 3, baseRight.x - baseLeft.x, 11, 4);
      ctx.fill();
      ctx.strokeStyle = '#aac2b7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -8; i <= 8; i++) {
        const tick = lab.toScreen(i * 0.5, benchY + 0.2);
        ctx.moveTo(tick.x, tick.y);
        ctx.lineTo(tick.x, tick.y + (i % 2 === 0 ? 6 : 3));
      }
      ctx.stroke();
      ctx.restore();

      // Curved external dipole magnetic field return loops (emerging from N pole, returning to S pole)
      if (Math.abs(st.I) > 0.1) {
        ctx.save();
        const alphaB = clamp(0.22 + (Math.abs(st.I) / 10) * 0.45, 0.2, 0.72);
        const loopHeights = [1.85, 2.55];
        for (const lh of loopHeights) {
          for (const side of [-1, 1]) {
            const pExit = lab.toScreen(dir * halfL, cy + side * radY * 0.55);
            const pEntry = lab.toScreen(-dir * halfL, cy + side * radY * 0.55);
            const pCtrl1 = lab.toScreen(dir * (halfL + 1.8), cy + side * lh);
            const pCtrl2 = lab.toScreen(-dir * (halfL + 1.8), cy + side * lh);

            // Soft outer glow
            ctx.strokeStyle = PALETTE.cyan;
            ctx.globalAlpha = alphaB * 0.35;
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(pExit.x, pExit.y);
            ctx.bezierCurveTo(pCtrl1.x, pCtrl1.y, pCtrl2.x, pCtrl2.y, pEntry.x, pEntry.y);
            ctx.stroke();

            // Crisp return loop core
            ctx.globalAlpha = alphaB * 0.85;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Directional chevron at top/bottom apex of return loop (points opposite to internal B!)
            const pApex = lab.toScreen(0, cy + side * (lh * 0.78 + radY * 0.15));
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(pApex.x + dir * 5, pApex.y - 3.8);
            ctx.lineTo(pApex.x - dir * 5, pApex.y);
            ctx.lineTo(pApex.x + dir * 5, pApex.y + 3.8);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Translucent acrylic solenoid bobbin cylinder with brass end flanges & bench stanchions
      const pTL = lab.toScreen(-halfL, cy + radY);
      const pBR = lab.toScreen(halfL, cy - radY);
      const pBench = lab.toScreen(0, -3.25);
      ctx.save();
      // Left & right steel mounting stanchions to bench
      [-halfL + 0.18, halfL - 0.18].forEach((sx) => {
        const ps = lab.toScreen(sx, cy - radY);
        const stGrad = ctx.createLinearGradient(ps.x - 5, 0, ps.x + 5, 0);
        stGrad.addColorStop(0, '#334155');
        stGrad.addColorStop(0.45, '#cbd5e1');
        stGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = stGrad;
        ctx.fillRect(ps.x - 4.5, ps.y, 9, pBench.y - ps.y);
      });

      // Cylindrical glass/acrylic core sleeve
      const bobGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      bobGrad.addColorStop(0, lab.isDark ? 'rgba(186, 230, 253, 0.24)' : 'rgba(186, 230, 253, 0.48)');
      bobGrad.addColorStop(0.35, 'rgba(6, 182, 212, 0.08)');
      bobGrad.addColorStop(0.75, 'rgba(14, 165, 233, 0.14)');
      bobGrad.addColorStop(1, 'rgba(15, 23, 42, 0.30)');
      ctx.fillStyle = bobGrad;
      ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Brass end-flange collars
      const flGrad = ctx.createLinearGradient(0, pTL.y - 6, 0, pBR.y + 6);
      flGrad.addColorStop(0, '#fef08a');
      flGrad.addColorStop(0.5, '#d97706');
      flGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = flGrad;
      ctx.fillRect(pTL.x - 5, pTL.y - 6, 7, (pBR.y - pTL.y) + 12);
      ctx.fillRect(pBR.x - 2, pTL.y - 6, 7, (pBR.y - pTL.y) + 12);

      // Glowing internal uniform magnetic field lines with animated flux beads
      if (Math.abs(st.I) > 0.1) {
        const lineCount = clamp(Math.round(Math.abs(B_mT) / 3) + 2, 3, 7);
        for (let i = 0; i < lineCount; i++) {
          const wy = cy + ((i / (lineCount - 1)) - 0.5) * (radY * 1.48);
          const sp1 = lab.toScreen(-halfL - 1.15, wy);
          const sp2 = lab.toScreen(halfL + 1.15, wy);
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 4.4;
          ctx.beginPath();
          ctx.moveTo(sp1.x, sp1.y);
          ctx.lineTo(sp2.x, sp2.y);
          ctx.stroke();

          ctx.globalAlpha = 0.85;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Animated flux bead flowing inside solenoid along B direction
          const uRaw = ((animT * 0.48 * dir + i * 0.19) % 1 + 1) % 1;
          const bx = sp1.x + (sp2.x - sp1.x) * uRaw;
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(bx, sp1.y, 2.4, 0, Math.PI * 2);
          ctx.fill();

          for (const endX of [-halfL - 0.65, halfL + 0.65]) {
            const mp = lab.toScreen(endX, wy);
            ctx.beginPath();
            ctx.moveTo(mp.x - dir * 5, mp.y - 4);
            ctx.lineTo(mp.x + dir * 5, mp.y);
            ctx.lineTo(mp.x - dir * 5, mp.y + 4);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // 3D-shaded helical copper coil windings
      const visTurns = clamp(Math.round((st.N / 1000) * 16) + 6, 7, 22);
      const pCenter = lab.toScreen(0, cy);
      ctx.save();
      ctx.translate(pCenter.x, pCenter.y);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-pCenter.x, -pCenter.y);
      lab.drawCopperCoil(0, cy, radY * 1.9, halfL * 2, visTurns, {
        phase: st.phase || 0,
        current: st.I / 10,
        tint: 'copper'
      });
      ctx.restore();

      // Insulated red/black braided leads closing the solenoid-ammeter DC circuit, plus Hall probe line to Teslameter
      ctx.save();
      const l1 = lab.toScreen(-halfL + 0.12, cy - radY - 0.05);
      const l2 = lab.toScreen(-halfL + 0.12, -2.05);
      const l3 = lab.toScreen(-2.2, -2.05);
      const r1 = lab.toScreen(halfL - 0.12, cy - radY - 0.05);
      const r2 = lab.toScreen(halfL - 0.12, -2.85);
      const r3 = lab.toScreen(-2.2, -2.85);
      const r4 = lab.toScreen(-2.2, -2.55);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = st.I >= 0 ? '#ef4444' : '#3b82f6';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(l1.x, l1.y); ctx.lineTo(l2.x, l2.y); ctx.lineTo(l3.x, l3.y);
      ctx.stroke();
      ctx.strokeStyle = st.I >= 0 ? '#3b82f6' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y);
      ctx.stroke();

      // Dashed Hall-effect sensor probe line from solenoid center to Magnetic Field gauge
      const sensorBase = lab.toScreen(0, -1.36);
      const sensorTip = lab.toScreen(0, cy);
      ctx.fillStyle = '#446560';
      ctx.fillRect(sensorBase.x - 6, sensorBase.y - 4, 12, 8);
      ctx.strokeStyle = '#b8d7ce';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sensorBase.x, sensorBase.y);
      ctx.lineTo(sensorTip.x, sensorTip.y);
      ctx.stroke();
      ctx.fillStyle = '#88c9bb';
      ctx.fillRect(sensorTip.x - 4, sensorTip.y - 3, 8, 6);

      const pHallA = lab.toScreen(0, cy);
      const pHallB = lab.toScreen(2.2, -1.62);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pHallA.x, pHallA.y);
      ctx.quadraticCurveTo(pHallB.x, pHallA.y + 40, pHallB.x, pHallB.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // External magnetic compass on right side of solenoid aligning with axial B
      const pComp = lab.toScreen(halfL + 1.55, cy);
      ctx.save();
      ctx.translate(pComp.x, pComp.y);
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (dir !== 0) {
        const compAng = dir > 0 ? 0 : Math.PI;
        ctx.rotate(compAng);
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(0, -3.8); ctx.lineTo(0, 3.8); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(-12, 0); ctx.lineTo(0, -3.8); ctx.lineTo(0, 3.8); ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      lab.drawAnalogGauge(-2.2, -2.3, 0.78, st.I, 10, 'Akım', 'A', PALETTE.amber, true);
      lab.drawAnalogGauge(2.2, -2.3, 0.78, B_mT, 30, 'Alan', 'mT', PALETTE.cyan, true);

      lab.registerHandle('solenoid_L', halfL, cy, (wx) => {
        const newLength = 0.10 + (Math.abs(wx) - 1.10) / 4.70;
        st.L = Number(clamp(Math.round(newLength / 0.05) * 0.05, 0.1, 0.6).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Makara Uzunluğu' });

      if (Math.abs(st.I) > 0.1) {
        const bLen = clamp(Math.abs(B_mT) * 0.1, 0.75, 2.5) * dir;
        lab.drawVector(-bLen * 0.5, cy + radY + 0.62, bLen, 0, { color: PALETTE.blue, label: 'B' });
        lab.queueLabel(dir > 0 ? 'S' : 'N', -halfL - 0.55, cy + radY + 0.42, { color: dir > 0 ? PALETTE.blue : PALETTE.red, bold: true });
        lab.queueLabel(dir > 0 ? 'N' : 'S', halfL + 0.55, cy + radY + 0.42, { color: dir > 0 ? PALETTE.red : PALETTE.blue, bold: true });
      } else {
        lab.queueLabel('Akım Yok', 0, cy + radY + 0.62, { color: c.textMuted });
      }
    },
    measure(st) {
      const nDens = st.N / st.L;
      const B_mT = CONST.mu0 * nDens * st.I * 1e3;
      const maxB = CONST.mu0 * nDens * 10 * 1e3;
      return {
        metrics: [
          { label: 'Manyetik Alan', value: fmt(Math.abs(B_mT), 2), unit: 'mT' },
          { label: 'Sarım Yoğunluğu', value: fmt(nDens, 0), unit: 'sarım/m' },
          { label: 'Alan Yönü', value: st.I > 0 ? '+x (Sağa)' : st.I < 0 ? '−x (Sola)' : 'Yok', unit: '' },
          { label: 'Akım Şiddeti', value: fmt(st.I, 1), unit: 'A' }
        ],
        headers: ['Akım (A)', 'Sarım', 'Uzunluk (m)', 'Yoğunluk (1/m)', 'Alan (mT)'],
        row: [fmt(st.I, 1), fmt(st.N, 0), fmt(st.L, 2), fmt(nDens, 0), fmt(B_mT, 2)],
        plot: {
          title: 'Manyetik Alan – Akım',
          xLabel: 'Akım (A)',
          yLabel: 'Alan (mT)',
          xMin: -10,
          xMax: 10,
          yMin: -maxB * 1.1,
          yMax: maxB * 1.1,
          color: PALETTE.cyan,
          curveFn: (ix) => CONST.mu0 * nDens * ix * 1e3,
          point: { x: st.I, y: B_mT }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.8, 3.0, 6.0], [0, 0.68, 0], 1.15);
      addBench(vp, 6.95, 2.70, -0.36);
      const root = vp.simRoot;
      const chassis = customMat(vp, { color: 0x395e59, metalness: 0.36, roughness: 0.46 });
      const railBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.45, 0.079, 1.74)), chassis);
      railBase.position.set(0, -0.319, 0);
      railBase.castShadow = railBase.receiveShadow = true;
      root.add(railBase);
      for (const side of [-1, 1]) {
        const runner = new THREE.Mesh(vp.track(new THREE.BoxGeometry(4.26, 0.021, 0.093)), pbrMat(vp, 'steel'));
        runner.position.set(0, -0.272, side * 0.64);
        root.add(runner);
      }
      const sensor = new THREE.Group();
      const stem = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.017, 0.024, 1.01, 14)), pbrMat(vp, 'ceramic'));
      stem.position.set(0, 0.17, 0);
      const hall = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.093, 0.066, 0.050)), chassis);
      hall.position.set(0, 0.68, 0);
      const led = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.041, 0.024, 0.028)),
        customMat(vp, { color: 0xa6d6ce, emissive: 0x75aa9d, emissiveIntensity: 0 }));
      led.position.set(0.018, 0.69, 0.029);
      sensor.add(stem, hall, led);
      root.add(sensor);
      const core = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.65, 0.65, 1, 36, 1, true)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x2e9ab5, transparent: true, opacity: 0.24,
          roughness: 0.25, depthWrite: false, side: THREE.DoubleSide }))
      );
      core.rotation.z = Math.PI / 2;
      core.position.y = 0.68;
      const coils = new THREE.Group();
      coils.position.y = 0.68;
      const winding = new THREE.Mesh(new THREE.BufferGeometry(), pbrMat(vp, 'brass', 0xc47840));
      coils.add(winding);
      const cradle = (x) => {
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.46, 0.13, 1.47)), pbrMat(vp, 'darkSteel'));
        foot.position.set(x, -0.29, 0);
        const stem = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.43, 0.78)), pbrMat(vp, 'steel'));
        stem.position.set(x, -0.04, 0);
        const collar = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.69, 0.064, 12, 32)), pbrMat(vp, 'darkSteel'));
        collar.rotation.y = Math.PI / 2;
        collar.position.set(x, 0.68, 0);
        const end = new THREE.Group();
        end.add(foot, stem, collar);
        root.add(end);
        return end;
      };
      const cradles = [cradle(0), cradle(0)];
      addLabPowerSupply(vp, root, -2.47, -0.36, 0.28);
      addContactAO(vp, root, -2.47, -0.356, 0.28, 1.05, 0.95);
      addContactAO(vp, root, -0.8, -0.356, 0, 1.1, 1.65);
      addContactAO(vp, root, 0.8, -0.356, 0, 1.1, 1.65);
      const readout = addInstrumentDisplay(vp, root, [0, 1.70, 0], 2.15, 0.62);

      // Axial brass tie-rods, brass end-flanges & central ruler bar on solenoid core
      const tieRods = [0.76, -0.76].map((tz) => {
        const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.018, 0.018, 1, 10)), pbrMat(vp, 'brass'));
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, 0.68, tz);
        root.add(rod);
        return rod;
      });
      const endFlanges = [-1, 1].map(() => {
        const fl = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.67, 0.022, 10, 32)), pbrMat(vp, 'brass'));
        fl.rotation.y = Math.PI / 2;
        fl.position.set(0, 0.68, 0);
        root.add(fl);
        return fl;
      });
      const rulerBar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1, 0.025, 0.14)), pbrMat(vp, 'ruler'));
      rulerBar.position.set(0, -0.34, 0.72);
      root.add(rulerBar);

      // 3D magnetic compass probe on brass pedestal in front of solenoid
      const compPed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.20, 0.12, 20)), pbrMat(vp, 'castIron'));
      compPed.position.set(0, -0.30, 1.05);
      const compCase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24)), pbrMat(vp, 'brass'));
      compCase.position.set(0, -0.21, 1.05);
      const compDial = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 20)), pbrMat(vp, 'ceramic'));
      compDial.position.set(0, -0.175, 1.05);
      const compassNeedle = new THREE.Group();
      compassNeedle.position.set(0, -0.15, 1.05);
      const nHalf = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.036, 0.15, 10)), customMat(vp, { color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 }));
      nHalf.rotation.z = -Math.PI / 2;
      nHalf.position.x = 0.075;
      const sHalf = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.036, 0.15, 10)), pbrMat(vp, 'steel'));
      sHalf.rotation.z = Math.PI / 2;
      sHalf.position.x = -0.075;
      compassNeedle.add(nHalf, sHalf);
      root.add(compPed, compCase, compDial, compassNeedle);

      const fieldLight = new THREE.PointLight(0x3b82f6, 0.6, 3.4);
      fieldLight.position.set(0, 0.75, 0);
      root.add(fieldLight);

      const leadGeo = vp.track(new THREE.CylinderGeometry(0.025, 0.025, 1, 10));
      const leads = [0x245ca4, 0xd24345].map(color => {
        const material = vp.track(new THREE.MeshStandardMaterial({ color, roughness: 0.42 }));
        return Array.from({ length: 4 }, () => {
          const segment = new THREE.Mesh(leadGeo, material);
          root.add(segment);
          return segment;
        });
      });
      const bArrows = [];
      for (let i = 0; i < 3; i++) {
        bArrows.push(vp.makeArrow3D(0x3b82f6, 0.028));
      }
      vp.simRoot.add(core, coils);
      return { core, winding, cradles, leads, bArrows, readout, tieRods, endFlanges, rulerBar, compassNeedle, fieldLight, led, lastN: -1, lastL: -1, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.winding) return;
      if (ctx.lastN !== st.N || ctx.lastL !== st.L) {
        const turns = Math.round(clamp(st.N / 35, 4, 28));
        const len = 1.3 + (st.L - 0.1) * 4.4;
        const points = Array.from({ length: turns * 16 + 1 }, (_, i) => {
          const t = i / (turns * 16);
          const theta = t * turns * 2 * Math.PI;
          return new vp.THREE.Vector3((t - 0.5) * len, 0.70 * Math.cos(theta), 0.70 * Math.sin(theta));
        });
        const winding = new vp.THREE.TubeGeometry(new vp.THREE.CatmullRomCurve3(points), points.length - 1, 0.028, 7, false);
        ctx.winding.geometry.dispose();
        ctx.winding.geometry = winding;
        ctx.core.scale.y = len + 0.23;
        ctx.cradles.forEach((end, index) => { end.position.x = (index === 0 ? -1 : 1) * (len / 2 + 0.10); });
        if (ctx.tieRods) ctx.tieRods.forEach((rod) => { rod.scale.y = len + 0.22; });
        if (ctx.endFlanges) ctx.endFlanges.forEach((fl, index) => { fl.position.x = (index === 0 ? -1 : 1) * (len / 2); });
        if (ctx.rulerBar) ctx.rulerBar.scale.x = len + 0.25;
        ctx.leads.forEach((lead, i) => {
          const x = (i === 0 ? -1 : 1) * len / 2;
          const startX = -2.22 - 0.16 * i;
          const z = i === 0 ? 0.76 : -0.76;
          const points = [[startX, -0.14, 0.65], [startX, -0.24, z], [x, -0.23, z],
            [x, 1.36, z], [x, 1.38, 0]];
          lead.forEach((segment, j) => orientCylinderSegment(vp.THREE, segment, ...points[j], ...points[j + 1]));
        });
        ctx.lastN = st.N;
        ctx.lastL = st.L;
      }
      const bMilliT = CONST.mu0 * st.N * st.I / st.L * 1000;
      const field = fmt(bMilliT, 2);
      ctx.led.material.emissiveIntensity = 1.4 * Math.tanh(Math.abs(bMilliT) / 8);
      ctx.readout.paint(field + '|' + st.N + '|' + st.L, g => {
        g.textAlign = 'left';
        g.font = '700 37px system-ui';
        g.fillStyle = '#dbf6ff';
        g.fillText('Eksen alanı', 24, 51);
        g.font = '650 45px system-ui';
        g.fillStyle = '#9ae5ff';
        g.fillText(field + ' mT', 24, 115);
        g.textAlign = 'right';
        g.font = '650 29px system-ui';
        g.fillText(fmt(st.N / st.L, 0) + ' sarım/m', 488, 135);
      });
      const dir = Math.sign(st.I);
      if (ctx.compassNeedle) {
        // Outside the coil at its midplane, return flux opposes the axial field inside.
        ctx.compassNeedle.visible = dir !== 0;
        ctx.compassNeedle.rotation.y = dir > 0 ? Math.PI : 0;
      }
      if (ctx.fieldLight) {
        ctx.fieldLight.intensity = dir ? clamp(Math.abs(st.I) * 0.08, 0.2, 0.85) : 0;
      }
      const yOffsets = [0.3, 0.6, 0.9];
      ctx.bArrows.forEach((arr, idx) => {
        if (dir === 0) {
          arr.set([0, yOffsets[idx], 0], [0, 0, 0]);
        } else {
          const bLen = (0.32 + 2.0 * Math.tanh(Math.abs(bMilliT) / 8)) * dir;
          arr.set([-bLen * 0.5, yOffsets[idx], 0], [bLen, 0, 0]);
        }
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.2.10 — Manyetik Akı Kavramı
   * ========================================================================= */
  {
    code: 'FİZ.11.2.10',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Manyetik Akı ve Yüzey Açısı',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Düzgün manyetik alan içindeki iletken çerçevenin yüzeyinden geçen manyetik alan çizgi sayısının alan büyüklüğü, manyetik alan şiddeti ve çerçeve açısına bağlılığını inceleyerek manyetik akı kavramını çıkarır.',
    context: 'Mıknatıs kutupları arasına yerleştirilen tel çerçeveyi döndürerek yüzeyi delen manyetik alan çizgi sayısının ve Weber cinsinden akı ölçümünün nasıl değiştiğini keşfedin.',
    steps: [
      'Tahmin Et: Çerçeve düzlemi manyetik alan çizgilerine paralel olduğunda manyetik akı en büyük değerinde midir, yoksa sıfır mıdır?',
      'Gözle: Normal–alan açısını 0°’den 90°’ye değiştir; ardından alan şiddeti ve çerçeve alanını oynatıp çerçeveden geçen çizgi sayısını ölç.',
      'Açıkla: Farklı açılarda ölçtüğün akıyı yüzeyin alana göre konumuyla nasıl ilişkilendirirsin?'
    ],
    misconception: 'Çerçeve düzlemi manyetik alan çizgilerine paralel olduğunda akının en büyük olacağı sanılır; oysa bu konumda alan çizgileri çerçevenin içinden geçmediği için manyetik akı sıfırdır.',
    boundary: 'Mıknatıs kutupları arasındaki manyetik alan düzgün kabul edilmiştir; çerçeve tek sarımlı düzlemsel yüzey olarak modellenmiştir.',
    legend: [
      { color: PALETTE.cyan, label: 'Geçen Alan Çizgileri' },
      { color: PALETTE.emerald, label: 'Yüzey Normali' },
      { color: PALETTE.indigo, label: 'Manyetik Akı' }
    ],
    controls: [
      { id: 'B', label: 'Manyetik Alan', min: 0.2, max: 2.0, step: 0.1, default: 1.0, unit: 'T' },
      { id: 'A', label: 'Çerçeve Alanı', min: 0.02, max: 0.20, step: 0.02, default: 0.10, unit: 'm²' },
      { id: 'thetaDeg', label: 'Normal – Alan Açısı', min: 0, max: 180, step: 5, default: 30, unit: '°' }
    ],
    presets: [
      { label: 'En Büyük Akı', values: { B: 1.0, A: 0.10, thetaDeg: 0 } },
      { label: 'Eğik Çerçeve', values: { B: 1.0, A: 0.10, thetaDeg: 60 } },
      { label: 'Sıfır Akı', values: { B: 1.0, A: 0.10, thetaDeg: 90 } },
      { label: 'Güçlü Alan', values: { B: 1.8, A: 0.18, thetaDeg: 0 } }
    ],
    probe: {
      question: 'Düzgün manyetik alan içindeki iletken bir çerçeve, yüzey normali manyetik alan çizgilerine paralel konumdan dik konuma döndürülürse çerçeveden geçen manyetik akı nasıl değişir?',
      options: [
        'Değişmez, sabit kalır.',
        'Önce azalır, sonra artar.',
        'Sıfırdan en büyük değerine yükselir.',
        'En büyük değerinden sıfıra iner.'
      ],
      correct: 3,
      explanation: 'Yüzey normali alana paralelken çerçeve düzlemi alana diktir ve en fazla sayıda alan çizgisi yüzeyden geçer; normal alana dik olduğunda ise çizgiler çerçeveye teğet geçer ve akı sıfırlanır.'
    },
    init(st) {
      st.animT = 0;
    },
    update(st, dt) {
      st.animT = (st.animT + dt) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0.45, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const rad = deg2rad(st.thetaDeg);
      const { offsets, crossing, loopHalf, projectedHalf, fluxWb, totalLines, piercingCount } = fluxSection(st.B, st.A, st.thetaDeg);
      const phiMWb = fluxWb * 1000;

      const benchY = -2.95;
      lab.drawLabBench(benchY, -5.8, 5.8, { thickness: 0.26, material: 'steel' });
      const panelTop = lab.toScreen(-3.72, 2.08);
      const panelEnd = lab.toScreen(1.89, -1.63);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.38)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(panelTop.x, panelTop.y, panelEnd.x - panelTop.x, panelEnd.y - panelTop.y, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Brushed Alnico N and S pole shoes (N on left, S on right -> uniform B along +x)
      drawPoleShoeA(lab, -4.35, 0.25, 1.35, 3.4, 'N', benchY);
      drawPoleShoeA(lab, 2.55, 0.25, 1.35, 3.4, 'S', benchY);

      // Frame geometry centered at (-0.9, 0.25) — shared exact line-counting with measure()
      const cx = -0.9;
      const cy = 0.25;

      // Glowing magnetic field lines across gap (-3.6 to +1.8)
      ctx.save();
      for (let i = 0; i < totalLines; i++) {
        const wy = cy + offsets[i];
        const hitsLoop = crossing[i];

        const p1 = lab.toScreen(-3.6, wy);
        const p2 = lab.toScreen(1.8, wy);
        if (hitsLoop) {
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        ctx.strokeStyle = hitsLoop ? PALETTE.cyan : c.axis;
        ctx.globalAlpha = hitsLoop ? 0.90 : 0.22;
        ctx.lineWidth = hitsLoop ? 2.1 : 1.1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const arrow = lab.toScreen(0.92, wy);
        ctx.globalAlpha = hitsLoop ? 0.95 : 0.48;
        ctx.beginPath();
        ctx.moveTo(arrow.x - 4, arrow.y - 3);
        ctx.lineTo(arrow.x, arrow.y);
        ctx.lineTo(arrow.x - 4, arrow.y + 3);
        ctx.stroke();
        // Live magnetic flux pulse bead traveling N -> S at speed scaled by B
        const uPulse = (((st.animT || 0) * (0.45 + (st.B || 0.8) * 0.35) + i * 0.17) % 1 + 1) % 1;
        const pxBead = lerp(p1.x, p2.x, uPulse);
        ctx.fillStyle = hitsLoop ? PALETTE.cyan : c.axis;
        ctx.globalAlpha = hitsLoop ? 0.92 : 0.35;
        ctx.beginPath(); ctx.arc(pxBead, p1.y, hitsLoop ? 3.2 : 2.0, 0, Math.PI * 2); ctx.fill();
      }
      if (projectedHalf > 0) {
        const top = lab.toScreen(-3.27, cy + projectedHalf);
        const bottom = lab.toScreen(-3.27, cy - projectedHalf);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(top.x + 5, top.y);
        ctx.lineTo(top.x, top.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.lineTo(bottom.x + 5, bottom.y);
        ctx.stroke();
      }
      ctx.restore();

      // Rotatable wire loop cross-section (plane is perpendicular to normal at angle rad)
      const fX = -Math.sin(rad);
      const fY = Math.cos(rad);
      const x1 = cx + fX * loopHalf;
      const y1 = cy + fY * loopHalf;
      const x2 = cx - fX * loopHalf;
      const y2 = cy - fY * loopHalf;

      const s1 = lab.toScreen(x1, y1);
      const s2 = lab.toScreen(x2, y2);
      const sC = lab.toScreen(cx, cy);
      const sBench = lab.toScreen(cx, -2.95);
      ctx.save();
      // Stainless mounting stanchion from pivot down to bench
      const stGrad = ctx.createLinearGradient(sC.x - 4, 0, sC.x + 4, 0);
      stGrad.addColorStop(0, '#334155');
      stGrad.addColorStop(0.5, '#cbd5e1');
      stGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = stGrad;
      ctx.fillRect(sC.x - 3.5, sC.y, 7, sBench.y - sC.y);

      // Subtle graduated brass protractor ring around loop pivot
      ctx.strokeStyle = lab.isDark ? 'rgba(251, 191, 36, 0.26)' : 'rgba(180, 83, 9, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sC.x, sC.y, 0.85 * lab.scale, 0, Math.PI * 2);
      ctx.stroke();

      // Shaded projected aperture highlight showing effective A·cos(θ)
      const topProj = lab.toScreen(cx, cy + projectedHalf);
      const botProj = lab.toScreen(cx, cy - projectedHalf);
      ctx.fillStyle = fluxWb >= 0 ? 'rgba(6, 182, 212, 0.18)' : 'rgba(99, 102, 241, 0.18)';
      ctx.fillRect(lab.toScreen(cx - 0.18, 0).x, topProj.y, 0.36 * lab.scale, botProj.y - topProj.y);

      // 3D-shaded cylindrical copper loop frame bar
      const barAng = Math.atan2(s2.y - s1.y, s2.x - s1.x);
      const barLen = Math.hypot(s2.x - s1.x, s2.y - s1.y);
      ctx.save();
      ctx.translate(s1.x, s1.y);
      ctx.rotate(barAng);
      const cuGrad = ctx.createLinearGradient(0, -5, 0, 5);
      cuGrad.addColorStop(0, '#7c2d12');
      cuGrad.addColorStop(0.35, '#f59e0b');
      cuGrad.addColorStop(0.55, '#fef08a');
      cuGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = cuGrad;
      ctx.beginPath();
      ctx.roundRect(0, -4.8, barLen, 9.6, 4.5);
      ctx.fill();
      ctx.restore();

      // Copper end nodes
      for (const pt of [s1, s2]) {
        const nGrad = ctx.createRadialGradient(pt.x - 2, pt.y - 2, 1, pt.x, pt.y, 8);
        nGrad.addColorStop(0, '#fef08a');
        nGrad.addColorStop(0.55, '#d97706');
        nGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = nGrad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();

      // Surface normal vector n
      const nX = Math.cos(rad) * 1.45;
      const nY = Math.sin(rad) * 1.45;
      lab.drawVector(cx, cy, nX, nY, { color: PALETTE.emerald, label: 'Normal' });

      if (st.thetaDeg > 4 && st.thetaDeg < 176) {
        lab.drawAngleArc(cx, cy, 0.85, 0, rad, 'θ', PALETTE.amber);
      }

      // Direct drag handle on surface normal tip to rotate thetaDeg directly
      lab.registerHandle('flux_angle', cx + nX, cy + nY, (wx, wy) => {
        const ang = clamp(Math.round(rad2deg(Math.atan2(Math.max(0, wy - cy), wx - cx)) / 5) * 5, 0, 180);
        st.thetaDeg = ang;
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.emerald, hint: 'Çerçeveyi Döndür' });

      const inset = lab.toScreen(4.51, -1.24);
      const areaSide = Math.max(12, Math.min(40, lab.scale * 0.68)) * Math.sqrt(st.A / 0.10);
      const projectionWidth = st.thetaDeg === 90 ? 0 : areaSide * Math.abs(Math.cos(rad));
      ctx.save();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = lab.isDark ? '#8ca8a0' : '#67897d';
      ctx.strokeRect(inset.x - areaSide / 2, inset.y - areaSide / 2, areaSide, areaSide);
      ctx.fillStyle = fluxWb < 0 ? '#b38edc' : '#5cbbb0';
      if (projectionWidth > 0.25) ctx.fillRect(inset.x - projectionWidth / 2, inset.y - areaSide / 2, projectionWidth, areaSide);
      else ctx.fillRect(inset.x - 0.5, inset.y - areaSide / 2, 1, areaSide);
      ctx.restore();
      lab.queueLabel('Alana dik izdüşüm', 4.51, -2.25, { color: PALETTE.cyan, size: 10 });

      // Live Fluxmeter & piercing line counter on right studio zone
      lab.drawAnalogGauge(4.65, 0.85, 0.96, phiMWb, 400, 'Akı', 'mWb', PALETTE.indigo, true);

      lab.queueLabel(`Yüzeyi kesen: ${piercingCount} / ${totalLines}`, cx, 2.35, { color: PALETTE.cyan });
      lab.queueLabel(`Alan: ${fmt(st.A, 2)} m²`, cx, -2.15, { color: PALETTE.amber });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.55, 3.05, 6.95], [0, 0.31, 0], 1.08);
      addFieldBench3D(vp, 2.58, 0.7);
      addFieldRotorStand3D(vp, 0.7);
      const root = new THREE.Group();
      vp.simRoot.add(root);
      const castMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const box = (w, h, d, mat, x, y, z, parent = root) => {
        const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const cyl = (rt, rb, h, seg, mat, x, y, z, parent = root, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (rz) m.rotation.z = rz;
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Grounding contact AOs under bench assembly, poles and azimuth turntable
      addContactAO(vp, root, 0, -1.336, 0, 6.56, 2.18);
      addContactAO(vp, root, 0, -1.156, 0, 1.38, 1.38);
      addContactAO(vp, root, -2.58, -1.156, 0, 1.04, 1.66);
      addContactAO(vp, root, 2.58, -1.156, 0, 1.04, 1.66);

      // Graduated rotary protractor ring & 12 brass azimuth ticks around rotor stand
      const protRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.62, 0.024, 10, 36)), steelMat);
      protRing.rotation.x = Math.PI / 2;
      protRing.position.set(0, -1.132, 0);
      protRing.castShadow = protRing.receiveShadow = true;
      root.add(protRing);
      const tickGeo = vp.track(new THREE.BoxGeometry(0.024, 0.028, 0.09));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tick = new THREE.Mesh(tickGeo, i % 3 === 0 ? copperMat : brassMat);
        tick.position.set(Math.sin(a) * 0.62, -1.116, Math.cos(a) * 0.62);
        tick.rotation.y = a;
        tick.castShadow = tick.receiveShadow = true;
        root.add(tick);
      }
      box(0.04, 0.045, 0.14, copperMat, 0, -1.11, 0.72);

      // Magnet top anchor caps and rear yoke stiffener ribs
      for (const side of [-1, 1]) {
        for (const pz of [-0.48, 0.48]) {
          cyl(0.055, 0.062, 0.05, 6, brassMat, side * 2.58, 1.765, pz);
        }
        box(0.24, 0.24, 0.34, darkMat, side * 2.18, -0.12, -0.96);
      }
      for (const rx of [-1.2, 0, 1.2]) {
        box(0.09, 0.36, 0.08, castMat, rx, -0.12, -1.29);
      }

      // Left-front Hall-effect probe stand and terminal anchor block
      box(0.56, 0.13, 0.36, castMat, -1.36, -1.095, 0.46);
      addContactAO(vp, root, -1.36, -1.156, 0.46, 0.74, 0.54);
      cyl(0.022, 0.026, 0.54, 12, brassMat, -1.48, -0.76, 0.40);
      box(0.11, 0.06, 0.032, copperMat, -1.48, -0.47, 0.40);
      addBindingPostPair(vp, root, -1.36, -1.16, -1.03, 0.54);

      // Right-front benchtop analog magnetic fluxmeter pedestal
      const meterGrp = new THREE.Group();
      meterGrp.position.set(1.42, -1.16, 0.42);
      meterGrp.rotation.y = -0.26;
      box(0.76, 0.44, 0.40, darkMat, 0, 0.22, 0, meterGrp);
      box(0.80, 0.04, 0.44, brassMat, 0, 0.445, 0, meterGrp);
      box(0.80, 0.045, 0.44, castMat, 0, 0.0225, 0, meterGrp);
      const fluxGauge = addDialGauge(vp, meterGrp, 0, 0.24, 0.21, 0.18, 0);
      addBindingPostPair(vp, meterGrp, -0.20, 0.20, 0.46, -0.06);
      const pwrLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.022, 10, 8)),
        customMat(vp, { color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.0 })
      );
      pwrLed.position.set(0.27, 0.36, 0.205);
      meterGrp.add(pwrLed);
      root.add(meterGrp);
      addContactAO(vp, root, 1.42, -1.156, 0.42, 0.96, 0.66);

      addJumperCable(vp, root, [-1.36, -0.90, 0.54], [1.22, -0.68, 0.39], 0.09, 0x10b981);
      addJumperCable(vp, root, [-1.16, -0.90, 0.54], [1.60, -0.68, 0.31], 0.09, 0x1e293b);

      // Dual rear steel stanchions supporting the overhead flux display
      const readout = addInstrumentDisplay(vp, vp.simRoot, [0, 2.08, 0.15], 2.10, 0.56);
      for (const sx of [-0.86, 0.86]) {
        box(0.28, 0.05, 0.26, castMat, sx, -1.315, -1.15);
        addContactAO(vp, root, sx, -1.336, -1.15, 0.42, 0.38);
        cyl(0.026, 0.03, 3.42, 12, steelMat, sx, 0.37, -1.15);
        cyl(0.048, 0.048, 0.08, 12, brassMat, sx, -0.12, -1.15);
        box(0.05, 0.05, 1.28, darkMat, sx, 2.08, -0.51);
        box(0.11, 0.11, 0.06, brassMat, sx, 2.08, 0.12);
      }

      const fields = [-0.06, 0.7, 1.40].map(() => vp.makeArrow3D(0x138fbb, 0.021));
      const coilGroup = new THREE.Group();
      coilGroup.position.set(0, 0.7, 0);
      const amberMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.25 }));
      const frame = new THREE.Mesh(vp.track(new THREE.TorusGeometry(1.05, 0.055, 12, 4)), amberMat);
      frame.rotation.z = Math.PI / 4;
      frame.castShadow = frame.receiveShadow = true;
      const midLoop = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.96, 0.034, 10, 4)), copperMat);
      midLoop.rotation.z = Math.PI / 4;
      midLoop.castShadow = midLoop.receiveShadow = true;
      const innerLoop = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.87, 0.026, 10, 4)), brassMat);
      innerLoop.rotation.z = Math.PI / 4;
      innerLoop.castShadow = innerLoop.receiveShadow = true;
      const aperture = new THREE.Mesh(
        vp.track(new THREE.PlaneGeometry(1.16, 1.16)),
        customMat(vp, { color: 0x38bdf8, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false })
      );
      aperture.renderOrder = 1;
      coilGroup.add(frame, midLoop, innerLoop, aperture);
      for (const cx of [-0.74, 0.74]) {
        for (const cy of [-0.74, 0.74]) {
          box(0.11, 0.11, 0.12, brassMat, cx, cy, 0, coilGroup);
        }
      }
      cyl(0.048, 0.048, 0.12, 12, steelMat, 0, -0.77, 0, coilGroup);
      cyl(0.042, 0.042, 0.10, 12, steelMat, 0, 0.77, 0, coilGroup);
      // The reference plate is normal to the field. Its insert shows the projected width.
      const projection = new THREE.Group();
      projection.position.set(1.53, 0.70, -0.19);
      const projectionVertices = [
        [-0.58, -0.58], [0.58, -0.58], [0.58, 0.58], [-0.58, 0.58], [-0.58, -0.58]
      ].map(([x, y]) => new THREE.Vector3(x, y, 0));
      const outline = new THREE.Line(vp.track(new THREE.BufferGeometry().setFromPoints(projectionVertices)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x90b9ad })));
      const fill = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(1.16, 1.16)),
        customMat(vp, { color: 0x76cfc2, opacity: 0.34, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      fill.position.z = 0.003;
      const collapse = new THREE.Line(vp.track(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.58, 0.006), new THREE.Vector3(0, 0.58, 0.006)
      ])), vp.track(new THREE.LineBasicMaterial({ color: 0xe8c797 })));
      projection.rotation.y = Math.PI / 2;
      projection.add(outline, fill, collapse);
      root.add(projection);
      const nArrow = vp.makeArrow3D(0x10b981, 0.032);
      vp.simRoot.add(coilGroup);
      const _simPtLight = new THREE.PointLight(0xfef08a, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { coilGroup, nArrow, fields, readout, projection, fill, collapse, fluxNeedle: fluxGauge.needle, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.coilGroup) return;
      const rad = deg2rad(st.thetaDeg);
      const sc = Math.sqrt(st.A / 0.10);
      ctx.coilGroup.scale.set(sc, sc, 1);
      ctx.coilGroup.rotation.y = rad + Math.PI / 2;
      const { fluxWb: phiWb, piercingCount, totalLines } = fluxSection(st.B, st.A, st.thetaDeg);
      const projectionFraction = st.thetaDeg === 90 ? 0 : Math.abs(Math.cos(rad));
      ctx.projection.scale.set(sc, sc, 1);
      ctx.fill.scale.x = projectionFraction;
      ctx.fill.visible = projectionFraction > 0.001;
      ctx.fill.material.color.setHex(phiWb < 0 ? 0xb28de2 : 0x76cfc2);
      ctx.collapse.visible = !ctx.fill.visible;
      if (ctx.fluxNeedle) ctx.fluxNeedle.rotation.z = clamp((-phiWb / 0.22) * 1.15, -1.25, 1.25);
      ctx.nArrow.set([0, 0.7, 0], [Math.cos(rad) * 1.15, 0, -Math.sin(rad) * 1.15]);
      ctx.fields.forEach((arrow, i) => {
        const span = 3.2 + Math.min(0.92, st.B * 0.56);
        arrow.set([-span / 2, [-0.06, 0.7, 1.40][i], -0.30], [span, 0, 0]);
      });
      const flux = fmt(phiWb * 1000, 1);
      ctx.readout.paint(`${flux}/${piercingCount}/${totalLines}`, g => {
        g.font = '700 38px system-ui';
        g.fillStyle = '#e4f9ff';
        g.fillText('Manyetik akı', 21, 54);
        g.font = '650 47px system-ui';
        g.fillStyle = '#83ecda';
        g.fillText(flux + ' mWb', 21, 111);
        g.textAlign = 'right';
        g.font = '600 25px system-ui';
        g.fillText(`${piercingCount} / ${totalLines}`, 488, 112);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    },
    measure(st) {
      const { fluxWb: phiWb, totalLines, piercingCount } = fluxSection(st.B, st.A, st.thetaDeg);
      const phiMWb = phiWb * 1000;
      const maxMWb = st.B * st.A * 1000;

      return {
        metrics: [
          { label: 'Manyetik Akı', value: fmt(phiMWb, 1), unit: 'mWb' },
          { label: 'Akı (SI)', value: fmt(phiWb, 4), unit: 'Wb' },
          { label: 'Şematik Çizgi Sayısı', value: `${piercingCount} / ${totalLines}`, unit: '' },
          { label: 'Normal Açısı', value: fmt(st.thetaDeg, 0), unit: '°' }
        ],
        headers: ['Alan (T)', 'Yüzey (m²)', 'Açı (°)', 'Akı (mWb)', 'Akı (Wb)'],
        row: [fmt(st.B, 1), fmt(st.A, 2), fmt(st.thetaDeg, 0), fmt(phiMWb, 1), fmt(phiWb, 4)],
        plot: {
          title: 'Manyetik Akı – Açı',
          xLabel: 'Açı (°)',
          yLabel: 'Akı (mWb)',
          xMin: 0,
          xMax: 180,
          yMin: -Math.max(50, Math.ceil(maxMWb * 1.15)),
          yMax: Math.max(50, Math.ceil(maxMWb * 1.15)),
          color: PALETTE.indigo,
          curveFn: (d) => d === 90 ? 0 : maxMWb * Math.cos(deg2rad(d)),
          point: { x: st.thetaDeg, y: phiMWb }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.11 — Faraday ve Lenz Yasası: İndüksiyon Gerilimi ve Manyetik Frenleme
   * ========================================================================= */
  {
    code: 'FİZ.11.2.11',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'İndüksiyon Akımı ve Gerilimi',
    skill: 'FBAB8 • Değişim Hızı ve İndüksiyon',
    outcome: 'Manyetik akı değişim hızının indüksiyon emk\'sini oluşturduğunu ve Lenz Yasası gereği indüklenen akımın harekete karşı koyduğunu açıklar.',
    context: 'Bobin içine yaklaşıp uzaklaşan mıknatısın galvanometre ibresini saptırması ve manyetik frenleme kuvveti.',
    steps: [
      'Tahmin Et: Güçlü bir mıknatısı bobinin içinde hareketsiz tutarsan galvanometre akım gösterir mi? Mıknatısı ters yönde çekersen ne olur?',
      'Gözle: Mıknatıs hızını, yönünü, alan şiddetini ve sarım sayısını değiştirerek indüksiyon akımının büyüklüğünü ve işaretini kaydet.',
      'Açıkla: İndüksiyon emk’sini alanın kendisinin değil manyetik akıdaki değişim hızının doğurduğunu ve yönün Lenz yasasına uyduğunu açıkla.'
    ],
    misconception: 'Bobin içinde güçlü bir manyetik alan bulunmasının tek başına indüksiyon akımı üreteceği sanılır. Oysa indüksiyon için alanın varlığı değil, zamana göre akı değişimi (ΔΦ/Δt ≠ 0) şarttır.',
    boundary: 'Bobin alanı 0,01 m² ve devre direnci 5 Ω alınır. Özindüksiyon ihmal edilir. Dış kuvvet geçiş boyunca hızı sabit tutar. Mıknatıs rayın ucunda durur.',
    legend: [
      { color: PALETTE.emerald, label: 'Mıknatıs Hızı' },
      { color: PALETTE.orange, label: 'Lenz Fren Kuvveti' },
      { color: PALETTE.amber, label: 'İndüksiyon Gerilimi' }
    ],
    controls: [
      { id: 'vMag', label: 'Mıknatıs Hızı', min: -4, max: 4, step: 0.2, default: 2.0, unit: 'm/s' },
      { id: 'N', label: 'Sarım Sayısı', min: 50, max: 500, step: 25, default: 200, unit: 'sarım' },
      { id: 'B0', label: 'Mıknatıs Alanı', min: 0.1, max: 1.0, step: 0.05, default: 0.5, unit: 'T' }
    ],
    presets: [
      { label: 'Sağa Hareket', values: { vMag: 2.0, N: 200, B0: 0.5 } },
      { label: 'Hızlı Geçiş', values: { vMag: 4.0, N: 350, B0: 0.7 } },
      { label: 'Durağan', values: { vMag: 0, N: 200, B0: 0.5 } }
    ],
    probe: {
      question: 'Bir çubuk mıknatısın N kutbu iletken bir bobine doğru yaklaştırılırken Lenz Yasası\'na göre bobinin mıknatısa bakan ucunda hangi manyetik kutup indüklenir?',
      options: [
        'Hiçbir kutup oluşmaz',
        'Kutup yalnızca mıknatıs durunca oluşur',
        'S kutbu (mıknatısı çeker)',
        'N kutbu (mıknatısın yaklaşmasına karşı koyup iter)'
      ],
      correct: 3,
      explanation: 'Lenz Yasası gereği indüklenen akım, kendisini doğuran akı artışına karşı koyar. N kutbunun yaklaşmasını engellemek için bobinin yakın ucunda N kutbu oluşur ve itme (frenleme) kuvveti uygular.'
    },
    init(st) {
      st.xMag = st.vMag === 0 ? 0 : -Math.sign(st.vMag) * 3.2;
      st.finished = false;
      st.dragActive = false;
      st.dragVel = 0;
      st.dragTs = 0;
    },
    onControlChange(st, id) {
      st.dragActive = false;
      st.dragVel = 0;
      st.dragTs = 0;
      if (st.finished || (id === 'vMag' && st.t === 0)) this.init(st);
    },
    update(st, dt) {
      if (st.dragActive) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - (st.dragTs || 0) > 180) {
          st.dragVel = (st.dragVel || 0) * Math.exp(-dt * 12);
          if (Math.abs(st.dragVel) < 0.04) {
            st.dragVel = 0;
            st.dragActive = false;
          }
        }
        return;
      }
      if (st.finished) return;
      if (!st.vMag) { st.finished = true; return; }
      const next = st.xMag + st.vMag * dt;
      st.xMag = clamp(next, -4, 4);
      st.finished = st.vMag > 0 ? next >= 4 : next <= -4;
    },
    render2D(lab, st) {
      lab.setView(0, 0.35, 12.6);
      const ctx = lab.ctx;
      const A = 0.01;
      const w = 1.25;
      const R = 5.0;
      const x = st.xMag || 0;
      if (st.dragActive) {
        const nowTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowTs - (st.dragTs || 0) > 220) {
          st.dragVel = 0;
          st.dragActive = false;
        }
      }
      const { fluxSlope: dPhiDx, emf, force: fLenz, velocity } = inductionCoilState(st);
      const peakRef = Math.max(0.5, st.N * st.B0 * A * (1.2 / w) * Math.max(1.5, Math.abs(st.vMag)));
      const emfNorm = clamp(Math.abs(emf) / peakRef, 0, 1.2);
      const coilY = -0.15;

      lab.drawStudioBay({ mode: 'electricity' });
      lab.drawLabBench(-2.65, -6.2, 6.2, { thickness: 0.28, material: 'steel' });
      const axisStart = lab.toScreen(-4.95, coilY - 0.56);
      const axisEnd = lab.toScreen(4.95, coilY - 0.56);
      ctx.save();
      ctx.fillStyle = '#3f645f';
      ctx.beginPath();
      ctx.roundRect(axisStart.x, axisStart.y, axisEnd.x - axisStart.x, 9, 3);
      ctx.fill();
      ctx.strokeStyle = '#aecbc2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let half = -8; half <= 8; half++) {
        const p = lab.toScreen(half / 2, coilY - 0.56);
        ctx.moveTo(p.x, p.y + 1.5);
        ctx.lineTo(p.x, p.y + (half % 2 === 0 ? 7 : 4));
      }
      ctx.stroke();
      const datum = lab.toScreen(0, coilY - 0.56);
      ctx.fillStyle = '#d6a36f';
      ctx.fillRect(datum.x - 1.3, datum.y - 2, 2.6, 14);
      ctx.restore();

      // Glowing dipole magnetic field lines moving with the bar magnet (S left, N right)
      ctx.save();
      const magHalf = 0.95;
      const nX = x + magHalf * 0.82;
      const sX = x - magHalf * 0.82;
      const loopSpans = [0.78, 1.35, 2.05];
      for (const ly of loopSpans) {
        for (const side of [-1, 1]) {
          const pN = lab.toScreen(nX, coilY + side * 0.14);
          const pS = lab.toScreen(sX, coilY + side * 0.14);
          const c1 = lab.toScreen(nX + 0.95, coilY + side * ly);
          const c2 = lab.toScreen(sX - 0.95, coilY + side * ly);
          ctx.strokeStyle = PALETTE.cyan;
          ctx.globalAlpha = 0.16 + st.B0 * 0.24;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(pN.x, pN.y);
          ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, pS.x, pS.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Translucent acrylic solenoid bobbin + brass flanges & bench stanchions at x = 0
      const halfC = 1.25;
      const radC = 0.95;
      const pC1 = lab.toScreen(-halfC, coilY + radC);
      const pC2 = lab.toScreen(halfC, coilY - radC);
      const pBench = lab.toScreen(0, -2.65);
      ctx.save();
      [-halfC + 0.15, halfC - 0.15].forEach((sx) => {
        const ps = lab.toScreen(sx, coilY - radC);
        ctx.fillStyle = '#475569';
        ctx.fillRect(ps.x - 4, ps.y, 8, pBench.y - ps.y);
      });
      const bobGrad = ctx.createLinearGradient(0, pC1.y, 0, pC2.y);
      bobGrad.addColorStop(0, lab.isDark ? 'rgba(186, 230, 253, 0.20)' : 'rgba(186, 230, 253, 0.44)');
      bobGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      bobGrad.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
      ctx.fillStyle = bobGrad;
      ctx.fillRect(pC1.x, pC1.y, pC2.x - pC1.x, pC2.y - pC1.y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pC1.x, pC1.y, pC2.x - pC1.x, pC2.y - pC1.y);

      // Brass end flanges
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(pC1.x - 4, pC1.y - 5, 6, (pC2.y - pC1.y) + 10);
      ctx.fillRect(pC2.x - 2, pC1.y - 5, 6, (pC2.y - pC1.y) + 10);

      // Closed series induction circuit: Coil Left -> Galvanometer -> Load Bulb (E27 socket terminals) -> Coil Right
      // Shared coordinates guarantee wires ALWAYS lock cleanly to exact instrument terminals (zero disconnection!)
      const galvX = -3.15;
      const galvY = 2.72;
      const galvR = 0.86;
      const bulbX = 2.95;
      const bulbY = 2.48;
      const bulbR = 0.44;
      const sockY = bulbY - 1.38 * bulbR;
      const sockL = bulbX - 0.82 * bulbR;
      const sockR = bulbX + 0.82 * bulbR;
      const tL = lab.toScreen(-halfC + 0.18, coilY + radC);
      const tR = lab.toScreen(halfC - 0.18, coilY + radC);
      const gBot = lab.toScreen(galvX + 0.12, galvY - galvR);
      const gRight = lab.toScreen(galvX + galvR, galvY - 0.08);
      const bTermL = lab.toScreen(sockL, sockY);
      const bTermR = lab.toScreen(sockR, sockY);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(tL.x, tL.y);
      ctx.bezierCurveTo(tL.x, gBot.y + 32, gBot.x, gBot.y + 32, gBot.x, gBot.y);
      ctx.stroke();

      // Bridge lead connecting Galvanometer right terminal to Bulb left socket binding post
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(gRight.x, gRight.y);
      ctx.bezierCurveTo((gRight.x + bTermL.x) * 0.5, gRight.y, (gRight.x + bTermL.x) * 0.5, bTermL.y, bTermL.x, bTermL.y);
      ctx.stroke();

      // Return lead from Bulb right socket binding post back to Coil right terminal
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(bTermR.x, bTermR.y);
      ctx.bezierCurveTo(bTermR.x + 14, bTermR.y + 42, tR.x, tR.y - 28, tR.x, tR.y);
      ctx.stroke();

      // Brass coil solder terminals at tL & tR
      for (const pt of [tL, tR]) {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Moving bar magnet (S left, N right) rendered cleanly through the transparent bobbin
      drawMagnetBar(lab, x, coilY, 1.9, 0.58, true);

      // 3D-shaded helical copper solenoid windings wrapping over the magnet path
      const visTurns = clamp(Math.round(st.N / 32) + 4, 6, 18);
      const pCen = lab.toScreen(0, coilY);
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.translate(pCen.x, pCen.y);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-pCen.x, -pCen.y);
      lab.drawCopperCoil(0, coilY, radC * 1.92, halfC * 2, visTurns, {
        phase: (st.t || 0) * 4,
        current: clamp(emf / peakRef, -1, 1),
        tint: 'copper'
      });
      ctx.restore();

      // Live Lenz's Law induced pole indicators on coil faces when |emf| is significant
      if (Math.abs(emf) > 0.04) {
        // When approaching from left (x < 0, v > 0), flux increases (+x), coil opposes by inducing N on left face (pushes back!)
        // In general, dPhi/dt = dPhiDx * vMag: if > 0, coil induces B_ind in -x (N on left, S on right); if < 0, B_ind in +x (S on left, N on right)
        const dPhiDt = dPhiDx * velocity;
        const leftPole = dPhiDt > 0 ? 'N' : 'S';
        const rightPole = dPhiDt > 0 ? 'S' : 'N';
        lab.queueLabel(`İndüklenen: ${leftPole}`, -halfC - 0.15, coilY + radC + 0.36, {
          color: leftPole === 'N' ? PALETTE.red : PALETTE.blue,
          size: 11,
          bold: true
        });
        lab.queueLabel(`İndüklenen: ${rightPole}`, halfC + 0.15, coilY + radC + 0.36, {
          color: rightPole === 'N' ? PALETTE.red : PALETTE.blue,
          size: 11,
          bold: true
        });
      }

      // Real bipolar Analog Galvanometer (top-left) & Glowing Load Bulb (top-right) using shared terminal coordinates
      lab.drawAnalogGauge(galvX, galvY, galvR, emf / R, Math.max(0.2, peakRef / R), 'Galvanometre', 'A', PALETTE.amber, true);
      lab.drawIncandescentBulb(bulbX, bulbY, bulbR, emfNorm, { label: 'İndüksiyon Lambası' });

      // Velocity & opposing Lenz braking force vectors
      if (Math.abs(velocity) > 0.1) {
        lab.drawVector(x, coilY + 0.62, velocity * 0.36, 0, { color: PALETTE.emerald, label: 'v' });
      }
      if (Math.abs(fLenz) > 0.002) {
        const fDir = Math.sign(fLenz);
        const fLen = clamp(Math.abs(fLenz) * 4.5, 0.5, 1.85) * fDir;
        lab.drawVector(x, coilY - 0.66, fLen, 0, { color: PALETTE.orange, label: 'F_Lenz' });
      }

      lab.registerHandle('magnet', x, coilY, (wx) => {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const prevX = Number.isFinite(st.xMag) ? st.xMag : 0;
        const nextX = Number(clamp(wx, -4.0, 4.0).toFixed(2));
        const dtSec = st.dragTs ? Math.max(0.016, Math.min(0.2, (now - st.dragTs) / 1000)) : 0.032;
        const instV = clamp((nextX - prevX) / dtSec, -6.0, 6.0);
        st.xMag = nextX;
        st.dragActive = true;
        st.dragVel = st.dragTs && (now - st.dragTs) < 250 ? ((st.dragVel || 0) * 0.35 + instV * 0.65) : instV;
        st.dragTs = now;
        st.finished = false;
      }, { radius: 22, color: PALETTE.red, hint: 'Mıknatısı Sürükle (ΔΦ/Δt)' });
    },
    measure(st) {
      const x = st.xMag || 0;
      const { phi, emf, current: iInd, force: brakingForce, velocity } = inductionCoilState(st);
      const calcEmf = xi => inductionCoilState(st, xi).emf;
      const peakEmf = Math.max(0.5, Math.abs(calcEmf(0.625)) * 1.2);
      return {
        metrics: [
          { label: 'İndüksiyon EMK', value: fmt(emf, 2), unit: 'V' },
          { label: 'İndüksiyon Akımı', value: fmt(iInd, 2), unit: 'A' },
          { label: 'Manyetik Akı', value: fmt(phi * 1e3, 2), unit: 'mWb' },
          { label: 'Fren Kuvveti', value: fmt(brakingForce, 3), unit: 'N' },
          { label: 'Konum', value: fmt(x, 2), unit: 'm' }
        ],
        headers: ['x (m)', 'v (m/s)', 'Φ (mWb)', 'ε (V)', 'I (A)', 'Fₓ (N)'],
        row: [fmt(x, 2), fmt(velocity, 1), fmt(phi * 1e3, 2), fmt(emf, 2), fmt(iInd, 2), fmt(brakingForce, 3)],
        plot: {
          title: 'İndüksiyon Gerilimi – Konum',
          xLabel: 'x (m)',
          yLabel: 'Gerilim (V)',
          xMin: -4,
          xMax: 4,
          yMin: -peakEmf,
          yMax: peakEmf,
          color: PALETTE.amber,
          curveFn: calcEmf,
          point: { x, y: emf }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.2.12 — İndüklenme ile AC Alternatör ve Sinüzoidal Dalga
   * ========================================================================= */
  {
    code: 'FİZ.11.2.12',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: true,
    title: 'Alternatif Akım',
    skill: 'FBAB8 • Dalga ve Faz Analizi',
    outcome: 'Düzgün manyetik alanda sabit açısal hızla dönen bobinin sinüzoidal alternatif gerilim ürettiğini modeller.',
    context: 'Santral alternatörlerinde mekanik dönme enerjisinin alternatif akıma dönüşümü.',
    steps: [
      'Tahmin Et: Alternatörün dönme frekansını iki katına çıkardığında sinüs dalgasının yalnızca sıklığı mı artar, tepe gerilimi de değişir mi?',
      'Gözle: Dönme frekansı, manyetik alan ve sarım sayısını ayrı ayrı değiştirerek dalga biçiminin periyodunu ve genliğini kaydet.',
      'Açıkla: İki farklı dönüş hızında frekans ve tepe gerilimini karşılaştır. Yeni bir dönüş hızı için tahminini sına.'
    ],
    misconception: 'Alternatörün frekansı artırıldığında yalnızca dalganın sıklığının arttığı, genliğin sabit kalacağı sanılır. Oysa akı değişim hızı dönme sıklığıyla doğrudan arttığından frekans artışı gerilimin genliğini de doğrusal olarak artırır.',
    boundary: 'Düzgün manyetik alan, sabit yük direnci R = 10 Ω ve bobin alanı A = 0.025 m² kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Gerilim Dalgası' },
      { color: PALETTE.cyan, label: 'Manyetik Alan' },
      { color: PALETTE.emerald, label: 'Anlık Faz' }
    ],
    controls: [
      { id: 'freq', label: 'Dönme Frekansı', min: 0.5, max: 5.0, step: 0.5, default: 1.5, unit: 'Hz' },
      { id: 'B', label: 'Manyetik Alan', min: 0.1, max: 1.2, step: 0.1, default: 0.5, unit: 'T' },
      { id: 'N', label: 'Sarım Sayısı', min: 20, max: 200, step: 10, default: 100, unit: 'sarım' }
    ],
    presets: [
      { label: 'Temel', values: { freq: 1.5, B: 0.5, N: 100 } },
      { label: 'Yüksek Frekans', values: { freq: 4.0, B: 0.5, N: 100 } },
      { label: 'Güçlü Üreteç', values: { freq: 3.0, B: 1.0, N: 180 } }
    ],
    probe: {
      question: 'Düzgün manyetik alanda dönen bir alternatör bobininin dönme frekansı 2 katına çıkarılırsa üretilen en büyük gerilim (ε_tepe) nasıl değişir?',
      options: ['2 katına çıkar', '4 katına çıkar', 'Yarıya iner', 'Değişmez'],
      correct: 0,
      explanation: 'Alternatör bobininin dönme frekansı iki katına çıktığında manyetik akı değişim hızı da iki katına çıkar; dolayısıyla maksimum indüksiyon gerilimi 2 katına yükselir.'
    },
    init(st) {
      st.phase = 0;
    },
    onControlChange() {},
    update(st, dt) {
      const omega = 2 * Math.PI * st.freq;
      st.phase = (st.phase + omega * dt) % (Math.PI * 2);
    },
    render2D(lab, st) {
      const compact = lab.width < 650;
      lab.setView(0, compact ? -0.2 : 0, compact ? 9 : 13.4, '', compact ? 11.2 : 7.1);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const A = 0.025;
      const omega = 2 * Math.PI * st.freq;
      const eMax = st.N * st.B * A * omega;
      const emf = eMax * Math.sin(st.phase);


      const benchY = compact ? -0.65 : -3.2;
      const cx = compact ? 0 : -3.35;
      const cy = compact ? 2.55 : 0.65;
      const instrumentY = cy - 2.55;
      lab.drawLabBench(benchY, compact ? -3.75 : -6.4, compact ? 3.75 : 6.4, {
        thickness: compact ? 0.24 : 0.29, material: 'steel'
      });
      const testZone = lab.toScreen(cx - 1.55, cy + 1.38);
      const testEnd = lab.toScreen(cx + 1.55, cy - 1.48);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.38)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(testZone.x, testZone.y, testEnd.x - testZone.x, testEnd.y - testZone.y, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawPoleShoeA(lab, cx - 2.1, cy, 1.1, 2.75, 'N', benchY);
      drawPoleShoeA(lab, cx + 2.1, cy, 1.1, 2.75, 'S', benchY);

      // Glowing uniform B-field lines with animated flux chevrons
      ctx.save();
      for (let dy = -0.9; dy <= 0.91; dy += 0.45) {
        const b1 = lab.toScreen(cx - 1.5, cy + dy);
        const b2 = lab.toScreen(cx + 1.5, cy + dy);
        ctx.strokeStyle = PALETTE.cyan;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(b1.x, b1.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.stroke();

        ctx.globalAlpha = 0.68;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const u = 0.22 + dy * 0.08;
        const mx = b1.x + (b2.x - b1.x) * u;
        ctx.strokeStyle = '#93c5fd';
        ctx.beginPath();
        ctx.moveTo(mx - 4, b1.y - 3);
        ctx.lineTo(mx + 3.5, b1.y);
        ctx.lineTo(mx - 4, b1.y + 3);
        ctx.stroke();
      }

      // 3D-shaded rotating copper armature bar (phase=0 => vertical / Φ=max, ε=0; phase=π/2 => horizontal / Φ=0, ε=max)
      const rC = 1.05;
      const p1 = lab.toScreen(cx - rC * Math.sin(st.phase), cy + rC * Math.cos(st.phase));
      const p2 = lab.toScreen(cx + rC * Math.sin(st.phase), cy - rC * Math.cos(st.phase));
      const pHub = lab.toScreen(cx, cy);
      const barAng = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const barLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);

      ctx.save();
      ctx.translate(p1.x, p1.y);
      ctx.rotate(barAng);
      const cuGrad = ctx.createLinearGradient(0, -5, 0, 5);
      cuGrad.addColorStop(0, '#7c2d12');
      cuGrad.addColorStop(0.35, '#f59e0b');
      cuGrad.addColorStop(0.55, '#fef08a');
      cuGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = cuGrad;
      ctx.beginPath();
      ctx.roundRect(0, -4.5, barLen, 9, 4);
      ctx.fill();
      ctx.restore();

      // Copper coil end caps
      for (const ep of [p1, p2]) {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Brass slip-ring hub & carbon brush contacts
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(pHub.x, pHub.y, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Closed parallel AC circuit from alternator slip-ring brushes to Load Bulb socket terminals & Voltmeter
      const bulbX = cx - 1.35;
      const bulbY = instrumentY + 0.16;
      const bulbR = 0.44;
      const sockY = bulbY - 1.42 * bulbR;
      const sockL = bulbX - 0.82 * bulbR;
      const sockR = bulbX + 0.82 * bulbR;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pL1 = lab.toScreen(cx - 0.16, cy - 0.25);
      const pR1 = lab.toScreen(cx + 0.16, cy - 0.25);
      const pSockL = lab.toScreen(sockL, sockY);
      const pSockR = lab.toScreen(sockR, sockY);
      const pBusTopL = lab.toScreen(cx - 0.16, sockY + 0.28);
      const pBusBotR = lab.toScreen(cx + 0.16, sockY);
      const pVoltTop = lab.toScreen(cx + 0.62, instrumentY + 0.22);
      const pVoltBot = lab.toScreen(cx + 0.62, instrumentY - 0.22);

      // Hot lead (red): left brush -> bulb left binding post + voltmeter upper tap
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pL1.x, pL1.y);
      ctx.lineTo(pBusTopL.x, pBusTopL.y);
      ctx.lineTo(pSockL.x, pBusTopL.y);
      ctx.lineTo(pSockL.x, pSockL.y);
      ctx.moveTo(pBusTopL.x, pBusTopL.y);
      ctx.lineTo(pVoltTop.x, pVoltTop.y);
      ctx.stroke();

      // Return lead (slate): right brush -> bulb right binding post + voltmeter lower tap
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(pR1.x, pR1.y);
      ctx.lineTo(pBusBotR.x, pBusBotR.y);
      ctx.lineTo(pSockR.x, pSockR.y);
      ctx.moveTo(pBusBotR.x, pBusBotR.y);
      ctx.lineTo(pVoltBot.x, pVoltBot.y);
      ctx.stroke();

      // Right side: Instrument-grade CRT Oscilloscope Panel x in [0.3, 6.0], y in [-2.6, 2.4]
      const oscTL = compact ? lab.toScreen(-3.95, -1.75) : lab.toScreen(0.35, 2.35);
      const oscBR = compact ? lab.toScreen(3.95, -4.85) : lab.toScreen(6.05, -2.45);
      const oscW = oscBR.x - oscTL.x;
      const oscH = oscBR.y - oscTL.y;

      // Recessed display and calibration keys form the AC measurement module.
      ctx.fillStyle = '#345552';
      ctx.strokeStyle = '#86a89c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(oscTL.x - 8, oscTL.y - 8, oscW + 16, oscH + 16, 8);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const x = oscBR.x - 13 - i * 10;
        ctx.fillStyle = i === 0 ? '#91c9ae' : '#a4b9af';
        ctx.fillRect(x - 2, oscBR.y + 3, 6, 2);
      }

      // Deep phosphor CRT screen cavity
      ctx.fillStyle = '#07101f';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(oscTL.x, oscTL.y, oscW, oscH, 6);
      ctx.fill();
      ctx.stroke();

      // Oscilloscope graticule grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 8; gx++) {
        const xx = oscTL.x + (gx / 8) * oscW;
        ctx.beginPath();
        ctx.moveTo(xx, oscTL.y);
        ctx.lineTo(xx, oscBR.y);
        ctx.stroke();
      }
      for (let gy = 1; gy < 6; gy++) {
        const yy = oscTL.y + (gy / 6) * oscH;
        ctx.beginPath();
        ctx.moveTo(oscTL.x, yy);
        ctx.lineTo(oscBR.x, yy);
        ctx.stroke();
      }

      // Zero-volt center axis
      const midY = (oscTL.y + oscBR.y) * 0.5;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(oscTL.x + 6, midY);
      ctx.lineTo(oscBR.x - 6, midY);
      ctx.stroke();

      // Sine wave amplitude scaled inside CRT screen
      const voltRange = Math.max(5, Math.ceil(eMax / 5) * 5);
      const ampPx = (eMax / voltRange) * oscH * 0.35;
      const padX = 14;
      const plotW = oscW - padX * 2;

      // Dashed RMS level guide (+ε_etkin)
      const rmsPx = ampPx / Math.SQRT2;
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.42)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(oscTL.x + padX, midY - rmsPx);
      ctx.lineTo(oscBR.x - padX, midY - rmsPx);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing amber phosphor sine trace
      const tracePath = () => {
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const u = i / 90;
          const ang = u * Math.PI * 2;
          const px = oscTL.x + padX + u * plotW;
          const py = midY - ampPx * Math.sin(ang);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      };
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.30)';
      ctx.lineWidth = 6.5;
      tracePath();
      ctx.stroke();

      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.4;
      tracePath();
      ctx.stroke();

      // Live vertical phase cursor & glowing phase dot
      const uNow = st.phase / (Math.PI * 2);
      const dotX = oscTL.x + padX + uNow * plotW;
      const dotY = midY - ampPx * Math.sin(st.phase);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(dotX, oscTL.y + 6);
      ctx.lineTo(dotX, oscBR.y - 6);
      ctx.stroke();
      ctx.setLineDash([]);

      const dGlow = ctx.createRadialGradient(dotX, dotY, 1, dotX, dotY, 13);
      dGlow.addColorStop(0, 'rgba(52, 211, 153, 0.95)');
      dGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = dGlow;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 10px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#dce9f8';
      ctx.textAlign = 'left';
      ctx.fillText(`±${voltRange} V`, oscTL.x + 9, oscTL.y + 13);
      ctx.fillText('0', oscTL.x + padX, oscBR.y - 5);
      ctx.textAlign = 'right';
      ctx.fillText(`${fmt(1 / st.freq, 2)} s`, oscBR.x - 9, oscBR.y - 5);
      ctx.restore();

      // Photorealistic glowing incandescent load bulb & live bipolar analog voltmeter
      const bulbBright = clamp(Math.pow(Math.abs(emf) / Math.max(12, eMax * 0.85), 0.85), 0, 1.15);
      lab.drawIncandescentBulb(bulbX, bulbY, bulbR, bulbBright, { label: 'Yük' });
      lab.drawAnalogGauge(cx + 1.25, instrumentY, 0.74, emf, Math.max(5, eMax), 'ε(t)', 'V', PALETTE.amber, true);

      lab.queueLabel('Alternatör', cx, cy + 1.88, { color: PALETTE.cyan });
      lab.queueLabel('Osiloskop · ε(t)', compact ? 0 : 3.2, compact ? -1.4 : 2.75, { color: PALETTE.amber });

      lab.registerScrubHandle(
        'alt_freq',
        cx,
        cy,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.freq;
          st.freq = clamp(Math.round((base + dxPx / 32) * 2) / 2, 0.5, 5.0);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Frekans f', getValue: () => st.freq }
      );
      lab.registerScrubHandle(
        'alt_field',
        cx + 2.1,
        cy,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.B;
          st.B = clamp(Math.round((base - dyPx / 75) * 10) / 10, 0.1, 1.2);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Alan B', getValue: () => st.B }
      );
    },
    measure(st) {
      const A = 0.025;
      const omega = 2 * Math.PI * st.freq;
      const eMax = st.N * st.B * A * omega;
      const eRms = eMax / Math.SQRT2;
      const emf = eMax * Math.sin(st.phase);
      const deg = rad2deg(st.phase);
      return {
        metrics: [
          { label: 'Anlık Gerilim', value: fmt(emf, 2), unit: 'V' },
          { label: 'Tepe Gerilim', value: fmt(eMax, 2), unit: 'V' },
          { label: 'Etkin Gerilim', value: fmt(eRms, 2), unit: 'V' },
          { label: 'Açısal Hız', value: fmt(omega, 1), unit: 'rad/s' }
        ],
        headers: ['f (Hz)', 'B (T)', 'N', 'ε_tepe (V)', 'ε_etkin (V)'],
        row: [fmt(st.freq, 1), fmt(st.B, 1), fmt(st.N, 0), fmt(eMax, 2), fmt(eRms, 2)],
        plot: {
          title: 'Alternatif Gerilim – Açı',
          xLabel: 'θ (°)',
          yLabel: 'Gerilim (V)',
          xMin: 0,
          xMax: 360,
          yMin: -Math.max(5, eMax * 1.15),
          yMax: Math.max(5, eMax * 1.15),
          color: PALETTE.amber,
          curveFn: (d) => eMax * Math.sin(deg2rad(d)),
          point: { x: deg, y: emf }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.55, 3.05, 6.95], [0, 0.31, 0], 1.08);
      addFieldBench3D(vp, 2.58, 0.6);
      addFieldRotorStand3D(vp, 0.6);
      const root = new THREE.Group();
      vp.simRoot.add(root);
      const castMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const ceramicMat = pbrMat(vp, 'ceramic');
      const box = (w, h, d, mat, x, y, z, parent = root) => {
        const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const cyl = (rt, rb, h, seg, mat, x, y, z, parent = root, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (rz) m.rotation.z = rz;
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Grounding ambient occlusion pads on bench and magnet baseplate
      addContactAO(vp, root, 0, -1.336, 0, 6.56, 2.18);
      addContactAO(vp, root, 0, -1.156, 0, 1.24, 1.24);
      addContactAO(vp, root, -2.58, -1.156, 0, 1.04, 1.66);
      addContactAO(vp, root, 2.58, -1.156, 0, 1.04, 1.66);

      // Magnet top anchor caps & rear yoke reinforcing ribs
      for (const side of [-1, 1]) {
        for (const pz of [-0.48, 0.48]) {
          cyl(0.055, 0.062, 0.05, 6, brassMat, side * 2.58, 1.665, pz);
        }
        box(0.24, 0.24, 0.34, darkMat, side * 2.18, -0.22, -0.96);
      }
      for (const rx of [-1.2, 0, 1.2]) {
        box(0.09, 0.36, 0.08, castMat, rx, -0.22, -1.29);
      }

      // Dual concentric brass slip rings, carbon brushes and insulated holder posts
      for (const ry of [-0.78, -0.60]) {
        const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.15, 0.028, 10, 24)), brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, ry, 0);
        ring.castShadow = ring.receiveShadow = true;
        root.add(ring);
        const side = ry < -0.69 ? -1 : 1;
        box(0.12, 0.065, 0.08, castMat, side * 0.21, ry, 0);
        box(0.26, 0.028, 0.045, copperMat, side * 0.35, ry, 0);
      }
      for (const side of [-1, 1]) {
        cyl(0.085, 0.10, 0.06, 14, castMat, side * 0.48, -1.13, 0);
        cyl(0.036, 0.042, 0.58, 12, ceramicMat, side * 0.48, -0.84, 0);
        cyl(0.048, 0.048, 0.045, 12, brassMat, side * 0.48, -0.54, 0);
      }

      // Left-front load resistor & glowing AC indicator lamp terminal module
      const loadGrp = new THREE.Group();
      loadGrp.position.set(-1.38, -1.16, 0.44);
      box(0.76, 0.14, 0.44, castMat, 0, 0.07, 0, loadGrp);
      cyl(0.065, 0.065, 0.34, 14, ceramicMat, -0.14, 0.22, -0.05, loadGrp, 0, Math.PI / 2);
      cyl(0.072, 0.072, 0.045, 14, copperMat, -0.24, 0.22, -0.05, loadGrp, 0, Math.PI / 2);
      cyl(0.072, 0.072, 0.045, 14, copperMat, -0.04, 0.22, -0.05, loadGrp, 0, Math.PI / 2);
      cyl(0.075, 0.09, 0.11, 16, brassMat, 0.22, 0.19, -0.04, loadGrp);
      const lampMat = customMat(vp, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4, transparent: true, opacity: 0.9 });
      const lampBulb = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.11, 16, 12)), lampMat);
      lampBulb.position.set(0.22, 0.32, -0.04);
      loadGrp.add(lampBulb);
      addBindingPostPair(vp, loadGrp, -0.20, 0.20, 0.14, 0.13);
      root.add(loadGrp);
      addContactAO(vp, root, -1.38, -1.156, 0.44, 0.92, 0.62);

      // Right-front benchtop analog AC voltmeter pedestal
      const meterGrp = new THREE.Group();
      meterGrp.position.set(1.42, -1.16, 0.42);
      meterGrp.rotation.y = -0.26;
      box(0.76, 0.44, 0.40, darkMat, 0, 0.22, 0, meterGrp);
      box(0.80, 0.04, 0.44, brassMat, 0, 0.445, 0, meterGrp);
      box(0.80, 0.045, 0.44, castMat, 0, 0.0225, 0, meterGrp);
      const acGauge = addDialGauge(vp, meterGrp, 0, 0.24, 0.21, 0.18, 0);
      addBindingPostPair(vp, meterGrp, -0.20, 0.20, 0.46, -0.06);
      const pwrLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.022, 10, 8)),
        customMat(vp, { color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.0 })
      );
      pwrLed.position.set(0.27, 0.36, 0.205);
      meterGrp.add(pwrLed);
      root.add(meterGrp);
      addContactAO(vp, root, 1.42, -1.156, 0.42, 0.96, 0.66);

      // Jumper leads linking brush standoffs to load module and AC voltmeter
      addJumperCable(vp, root, [-0.48, -0.54, 0], [-1.18, -0.89, 0.56], 0.10, 0xef4444);
      addJumperCable(vp, root, [0.48, -0.54, 0], [1.22, -0.68, 0.39], 0.10, 0x1e293b);
      addJumperCable(vp, root, [-1.58, -0.89, 0.56], [1.60, -0.68, 0.31], 0.09, 0xf59e0b);

      // Dual rear stanchions supporting overhead readout display
      const readout = addInstrumentDisplay(vp, vp.simRoot, [0, 2.18, 0.15], 2.35, 0.92);
      for (const sx of [-0.86, 0.86]) {
        box(0.28, 0.05, 0.26, castMat, sx, -1.315, -1.15);
        addContactAO(vp, root, sx, -1.336, -1.15, 0.42, 0.38);
        cyl(0.026, 0.03, 3.42, 12, steelMat, sx, 0.37, -1.15);
        cyl(0.048, 0.048, 0.08, 12, brassMat, sx, -0.22, -1.15);
        box(0.05, 0.05, 1.28, darkMat, sx, 2.08, -0.51);
        box(0.11, 0.11, 0.06, brassMat, sx, 2.08, 0.12);
      }

      const fields = [-0.06, 0.6, 1.40].map(() => vp.makeArrow3D(0x138fbb, 0.021));
      const cyanMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.6, roughness: 0.25 }));
      const rotor = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.95, 0.06, 12, 4)), cyanMat);
      rotor.rotation.z = Math.PI / 4;
      rotor.castShadow = rotor.receiveShadow = true;
      const rotorMid = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.86, 0.036, 10, 4)), copperMat);
      rotorMid.rotation.z = Math.PI / 4;
      rotorMid.castShadow = rotorMid.receiveShadow = true;
      const rotorInner = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.78, 0.028, 10, 4)), cyanMat);
      rotorInner.rotation.z = Math.PI / 4;
      rotorInner.castShadow = rotorInner.receiveShadow = true;
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0.6, 0);
      rotorGroup.add(rotor, rotorMid, rotorInner);
      cyl(0.036, 0.036, 1.38, 12, steelMat, 0, 0, 0, rotorGroup);
      box(0.16, 0.72, 0.12, darkMat, 0, 0, 0, rotorGroup);
      for (const ky of [-0.24, 0, 0.24]) {
        box(0.24, 0.055, 0.16, steelMat, 0, ky, 0, rotorGroup);
      }
      for (const cx of [-0.67, 0.67]) {
        for (const cy of [-0.67, 0.67]) {
          box(0.12, 0.12, 0.13, brassMat, cx, cy, 0, rotorGroup);
        }
      }
      vp.simRoot.add(rotorGroup);
      const _simPtLight = new THREE.PointLight(0xfef08a, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { rotorGroup, windingLayers: [rotorMid, rotorInner], fields, readout, acNeedle: acGauge.needle, lampMat, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.rotorGroup) return;
      const phase = st.phase || 0;
      const sVal = Math.sin(phase);
      ctx.rotorGroup.rotation.y = phase + Math.PI / 2;
      const eMax = st.N * st.B * 0.025 * (2 * Math.PI * st.freq);
      const volts = eMax * sVal;
      ctx.windingLayers[0].visible = st.N >= 80;
      ctx.windingLayers[1].visible = st.N >= 150;
      if (ctx.acNeedle) ctx.acNeedle.rotation.z = -1.22 * Math.tanh(volts / 45);
      if (ctx.lampMat) ctx.lampMat.emissiveIntensity = 1.55 * Math.tanh(Math.abs(volts) / 60);
      ctx.fields.forEach((arrow, i) => {
        const span = 3.2 + Math.min(0.92, st.B * 0.56);
        arrow.set([-span / 2, [-0.06, 0.6, 1.40][i], -0.30], [span, 0, 0]);
      });
      const output = fmt(volts, 1);
      const samplePhase = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
      const range = Math.max(5, Math.ceil(eMax / 5) * 5);
      ctx.readout.paint([output, st.freq, range, samplePhase.toFixed(3)].join('/'), g => {
        g.font = '650 32px system-ui';
        g.fillStyle = '#dcece5';
        g.fillText(`${output} V`, 24, 39);
        g.textAlign = 'right';
        g.fillText(`${st.freq} Hz`, 488, 39);
        const start = 26, end = 486, center = 113;
        g.strokeStyle = '#5b7974';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(start, center);
        g.lineTo(end, center);
        for (let i = 0; i <= 8; i++) {
          const x = start + (end - start) * i / 8;
          g.moveTo(x, 66);
          g.lineTo(x, 161);
        }
        g.stroke();
        const amp = 43 * eMax / range;
        g.strokeStyle = '#f3bd7d';
        g.lineWidth = 2.3;
        g.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = start + (end - start) * i / 80;
          const y = center - amp * Math.sin(i * Math.PI / 40);
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
        g.fillStyle = '#f9d097';
        g.beginPath();
        g.arc(start + (end - start) * samplePhase, center - amp * sVal, 4.8, 0, Math.PI * 2);
        g.fill();
        g.font = '550 19px system-ui';
        g.fillStyle = '#a7c8be';
        g.fillText(`T = ${fmt(1 / st.freq, 2)} s   ·   ±${range} V`, 488, 184);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
