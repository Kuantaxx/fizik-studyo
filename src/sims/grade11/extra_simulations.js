import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Ek Fizik Simülasyonları
 * MEB TYMM 2024:
 * - FİZ.11.1.5-asansor: Asansörde Dinamometre ve Görünür Ağırlık
 * - FİZ.11.2.8-paralel: Paralel Akım Taşıyan Teller Arası Manyetik Kuvvet
 * - FİZ.11.2.11-ray: Manyetik Alanda Kayan İletken Çubuk ve Lenz Freni
 * - FİZ.11.2.13-iletim: Elektrik İletim Hattında Transformatör ve Hat Kaybı
 * - FİZ.11.3.8-dispersiyon: Prizmada Beyaz Işığın Renklere Ayrılması
 * - FİZ.11.3.10-goz: Göz Kusurları ve Merceklerle Düzeltme
 */
import { CONST, parallelWireForces, transmissionLine, calcEyeOptics, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawDimBracket, drawGlassSlab, drawMetalRect, drawPill, drawShadedSphere, rgbaFromHex, rrect, toneColor } from '../enrichment_helpers.js';

const G = CONST.g || 10;
const MU0 = CONST.mu0 || (4 * Math.PI * 1e-7);

/* =========================================================================
 * Yardımcı Optik ve Çizim Fonksiyonları
 * ========================================================================= */

const PRISM_MATERIALS = {
  crown: { label: 'Taç Cam', A: 1.5046, B: 0.00420, tintDark: 'rgba(147, 197, 253, 0.16)', tintLight: 'rgba(59, 130, 246, 0.14)', edge: '#60a5fa' },
  flint: { label: 'Flint Cam', A: 1.6980, B: 0.01342, tintDark: 'rgba(165, 180, 252, 0.19)', tintLight: 'rgba(99, 102, 241, 0.16)', edge: '#818cf8' },
  diamond: { label: 'Elmas', A: 2.3780, B: 0.01190, tintDark: 'rgba(103, 232, 249, 0.22)', tintLight: 'rgba(6, 182, 212, 0.18)', edge: '#22d3ee' }
};

const SPECTRAL_RAYS = [
  { name: 'Kırmızı', lambda: 656, color: '#ef4444' },
  { name: 'Turuncu', lambda: 610, color: '#f97316' },
  { name: 'Sarı', lambda: 580, color: '#eab308' },
  { name: 'Yeşil', lambda: 532, color: '#22c55e' },
  { name: 'Camgöbeği', lambda: 490, color: '#06b6d4' },
  { name: 'Mavi', lambda: 450, color: '#3b82f6' },
  { name: 'Mor', lambda: 405, color: '#8b5cf6' }
];

function cauchyIndex(materialKey, lambdaNm) {
  const mat = PRISM_MATERIALS[materialKey] || PRISM_MATERIALS.flint;
  const lamUm = lambdaNm / 1000;
  return mat.A + mat.B / (lamUm * lamUm);
}

function prismRayDeviation(materialKey, lambdaNm, theta1Deg, apexDeg) {
  const n = cauchyIndex(materialKey, lambdaNm);
  const th1 = (theta1Deg * Math.PI) / 180;
  const apex = (apexDeg * Math.PI) / 180;
  const sinR1 = clamp(Math.sin(th1) / n, -1, 1);
  const r1 = Math.asin(sinR1);
  const r2 = apex - r1;
  const sinTh2 = n * Math.sin(r2);
  if (Math.abs(sinTh2) >= 0.9999) {
    return { n, r1, r2, theta2: null, tir: true, devDeg: null };
  }
  const theta2 = Math.asin(sinTh2);
  const devDeg = ((th1 + theta2 - apex) * 180) / Math.PI;
  return { n, r1, r2, theta2, tir: false, devDeg };
}

function raySegmentIntersect(ox, oy, dx, dy, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((ax - ox) * vy - (ay - oy) * vx) / denom;
  const u = ((ax - ox) * dy - (ay - oy) * dx) / denom;
  if (t > 1e-5 && u >= -1e-4 && u <= 1 + 1e-4) {
    return { t, u, x: ox + t * dx, y: oy + t * dy };
  }
  return null;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawFieldSymbol(ctx, x, y, r, isIntoPage, strokeColor, fillColor) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (isIntoPage) {
    const d = r * 0.56;
    ctx.beginPath();
    ctx.moveTo(x - d, y - d);
    ctx.lineTo(x + d, y + d);
    ctx.moveTo(x + d, y - d);
    ctx.lineTo(x - d, y + d);
    ctx.stroke();
  } else {
    ctx.fillStyle = fillColor || strokeColor;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* =========================================================================
 * 11. Sınıf Ek Simülasyonlar Dizisi
 * ========================================================================= */

export const GRADE11_EXTRA_SIMS = [
  /* =========================================================================
   * 1. FİZ.11.1.5-asansor — Asansörde Dinamometre ve Görünür Ağırlık
   * ========================================================================= */
  {
    code: 'FİZ.11.1.5-asansor',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Asansörde Dinamometre ve Görünür Ağırlık',
    relatedCodes: ['FİZ.11.1.4', 'FİZ.11.1.5'],
    skill: 'FBAB8 • Bilimsel Muhakeme ve Veri Analizi',
    outcome: 'İvmelenen bir asansör kabininde baskülün ve yaylı dinamometrenin gösterdiği görünür ağırlığın ivme yönüne ve büyüklüğüne göre nasıl değiştiğini analiz eder.',
    context: 'Yukarı veya aşağı yönde hızlanan, yavaşlayan, sabit hızlı ve serbest düşen asansör kabininde ağırlık ölçümü.',
    steps: [
      'Tahmin Et: Yukarı doğru hareket eden bir asansörde dinamometrenin gösterdiği görünür ağırlık her zaman gerçek ağırlıktan büyük müdür?',
      'Gözle: Yukarı ve aşağı yönlerde pozitif, sıfır ve negatif ivmeler seçerek dinamometre okumasını cismin ağırlığıyla karşılaştır.',
      'Açıkla: Görünür ağırlığı hareket yönünün değil ivme yönünün belirlediğini net kuvvet eşitliğiyle açıkla.'
    ],
    misconception: 'Asansör yukarı çıkarken görünür ağırlığın her zaman arttığı düşünülür. Oysa görünür ağırlığı belirleyen hareket yönü değil ivme yönüdür; yukarı çıkarken yavaşlayan bir asansörde ivme aşağı yönlü olduğundan görünür ağırlık azalır.',
    boundary: 'Hava direnci ve ray sürtünmesi ihmal edilir; yer çekimi ivmesi sabittir ve kabin tek boyutlu düşey doğrultuda hareket eder.',
    legend: [
      { color: PALETTE.orange, label: 'Gerçek Ağırlık' },
      { color: PALETTE.emerald, label: 'Tepki / Görünür Ağırlık' },
      { color: PALETTE.cyan, label: 'Asansör İvmesi' }
    ],
    controls: [
      {
        id: 'motionDir',
        label: 'Hareket Yönü',
        type: 'select',
        default: 'up',
        options: [
          { value: 'up', label: 'Yukarı Yönlü' },
          { value: 'down', label: 'Aşağı Yönlü' }
        ]
      },
      { id: 'm', label: 'Cisim Kütlesi', min: 10, max: 120, step: 5, default: 60, unit: 'kg' },
      { id: 'a', label: 'Asansör İvmesi', min: -10, max: 6.0, step: 0.01, default: 2.6, unit: 'm/s²' }
    ],
    presets: [
      { label: 'Yukarı Hızlanan', values: { motionDir: 'up', m: 60, a: 2.6 } },
      { label: 'Yukarı Yavaşlayan', values: { motionDir: 'up', m: 60, a: -2.6 } },
      { label: 'Sabit Hızlı', values: { motionDir: 'up', m: 60, a: 0.0 } },
      { label: 'Aşağı Hızlanan', values: { motionDir: 'down', m: 60, a: -3.0 } },
      { label: 'Aşağı Yavaşlayan', values: { motionDir: 'down', m: 60, a: 3.0 } },
      { label: 'Serbest Düşme', values: { motionDir: 'down', m: 60, a: -10 } }
    ],
    probe: {
      question: 'Yukarı doğru hareket etmekte olan bir asansör üst kata yaklaşırken yavaşlamaya başlıyor. Kabin içindeki baskülün gösterdiği değer gerçek ağırlığa göre nasıl değişir?',
      options: [
        'Gerçek ağırlıktan daha büyük bir değer gösterir.',
        'Gerçek ağırlıktan daha küçük bir değer gösterir.',
        'Gerçek ağırlığa tam olarak eşit kalır.',
        'Anında sıfıra düşer.'
      ],
      correct: 1,
      explanation: 'Yukarı doğru yavaşlayan asansörün ivmesi aşağı yönlüdür. Aşağı yönlü ivme oluşabilmesi için yer çekimi kuvveti baskülün yukarı yönlü tepki kuvvetinden büyük olmalıdır; bu nedenle baskül daha küçük bir değer okur.'
    },
    init(st) {
      st.shaftOffset = 0;
      st.pulleyAngle = 0;
      st.speedVis = 2.4;
      st.tElapsed = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub' && id !== 'm') this.init(st);
    },
    update(st, dt) {
      if (st.finished) return;
      const dirSign = st.motionDir === 'down' ? -1 : 1;
      const aAlong = dirSign * st.a * 0.45;
      // End the displayed segment at rest or at the shaft display speed limit.
      const limit = aAlong < 0 ? 0 : Math.abs(st.a) > 8.5 ? 7.4 : 5.4;
      const remaining = aAlong === 0 ? Infinity : (limit - st.speedVis) / aAlong;
      const step = Math.min(dt, Math.max(0, remaining));
      const distance = dirSign * (st.speedVis * step + 0.5 * aAlong * step ** 2);
      st.tElapsed += step;
      st.finished = dt >= remaining;
      st.speedVis = st.finished ? limit : st.speedVis + aAlong * step;
      st.shaftOffset = (st.shaftOffset + distance) % 2.4;
      st.pulleyAngle += distance * 1.6;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.8, 'm', 6.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const realWeight = st.m * G;
      const apparentWeight = Math.max(0, st.m * (G + st.a));
      const apparentMass = apparentWeight / G;
      const ratio = realWeight > 0 ? apparentWeight / realWeight : 0;
      const isFreeFall = st.a <= -G + 0.12;
      const moveUp = st.motionDir === 'up';

      let stateText = 'Sabit Hızlı Hareket';
      let stColor = PALETTE.cyan;
      if (isFreeFall) { stateText = 'Serbest Düşme (Ağırlıksızlık!)'; stColor = PALETTE.red; }
      else if (moveUp && st.a > 0.05) { stateText = 'Yukarı Hızlanan (Ağırlaşma Hissi)'; stColor = PALETTE.amber; }
      else if (moveUp && st.a < -0.05) { stateText = 'Yukarı Yavaşlayan (Hafifleme Hissi)'; stColor = PALETTE.violet; }
      else if (!moveUp && st.a < -0.05) { stateText = 'Aşağı Hızlanan (Hafifleme Hissi)'; stColor = PALETTE.violet; }
      else if (!moveUp && st.a > 0.05) { stateText = 'Aşağı Yavaşlayan (Ağırlaşma Hissi)'; stColor = PALETTE.amber; }

      const frame = lab.drawScienceFrame(-6.1, 3.05, 6.1, -3.02, { radius: 14 });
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

      // Draw the moving shaft behind an open instrument cage.
      const narrowElev = fw < 540;
      const sideW = clamp(fw * 0.29, narrowElev ? Math.min(134, fw * 0.35) : 178, 224);
      const sideX = fx + fw - sideW - 10;
      const leftMargin = narrowElev ? 48 : 12;
      const shaftW = clamp(fw * 0.46, narrowElev ? Math.min(176, fw - sideW - leftMargin - 18) : 240, 320);
      const shaftX = narrowElev ? fx + leftMargin : fx + fw * 0.42 - shaftW * 0.5;
      ctx.fillStyle = dark ? '#10242a' : '#c5d3cd';
      ctx.fillRect(shaftX, fy, shaftW, fh);
      ctx.fillStyle = dark ? '#163037' : '#dae5de';
      ctx.fillRect(shaftX + 20, fy, shaftW - 40, fh);

      // Scrolling horizontal floor slabs & illuminated level tags synced to st.shaftOffset
      const floorStep = 74;
      const offPx = (((Number(st.shaftOffset) || 0) * 52) % floorStep + floorStep) % floorStep;
      for (let y = fy - floorStep + offPx; y < fy + fh + floorStep; y += floorStep) {
        ctx.fillStyle = dark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(51, 65, 85, 0.35)';
        ctx.fillRect(shaftX + 4, y, shaftW - 8, 6);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(shaftX, y + 6); ctx.lineTo(shaftX + shaftW, y + 6); ctx.stroke();
      }

      // Twin vertical brushed-steel T-section guide rails along shaft sides
      drawMetalRect(ctx, shaftX + 10, fy, 7, fh, { tone: 'steel', dir: 'h', radius: 0 });
      drawMetalRect(ctx, shaftX + shaftW - 17, fy, 7, fh, { tone: 'steel', dir: 'h', radius: 0 });

      // Overhead hoistway machine room beam + spinning traction pulley + steel wire cables
      const cabCenterX = shaftX + shaftW * 0.5;
      const cabW = Math.max(92, shaftW - (narrowElev ? 36 : 56));
      const cabH = clamp(fh * 0.58, Math.min(148, fh - 54), 250);
      const cabX = cabCenterX - cabW * 0.5;
      const cabY = Math.max(fy + 38, fy + fh * 0.56 - cabH * 0.5);

      studioArt.surface(ctx,'alloy',shaftX,fy,shaftW,fh,.42);
      for(const x of [shaftX+12,shaftX+shaftW-18]){
        studioArt.metal(ctx,x,fy,6,fh);
        for(const y of [cabY+9,cabY+cabH-9])studioArt.collar(ctx,x+3,y,8,6);
      }
      drawMetalRect(ctx, shaftX - 8, fy, shaftW + 16, 16, { tone: 'anodized', radius: 2, rivets: true });
      // Braided steel suspension cables (slack wavy cue in free fall!)
      ctx.strokeStyle = isFreeFall ? '#fb7185' : '#cbd5e1';
      ctx.lineWidth = 2.6;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(cabCenterX + dx, fy + 16);
        if (isFreeFall) {
          ctx.bezierCurveTo(cabCenterX + dx - 14, (fy + 16 + cabY) * 0.45, cabCenterX + dx + 14, (fy + 16 + cabY) * 0.72, cabCenterX + dx, cabY - 4);
        } else {
          ctx.lineTo(cabCenterX + dx, cabY - 4);
        }
        ctx.stroke();
      }
      drawBrassPin(ctx, cabCenterX, fy + 26, 12, 'steel');
      drawBrassPin(ctx, cabCenterX, fy + 26, 4.5, 'brass');
      drawMetalRect(ctx, cabCenterX - 24, cabY - 9, 48, 10, { tone: 'brass', radius: 3, bevel: true });

      drawContactShadow(ctx, cabCenterX, cabY + cabH + 8, cabW * 0.46, 7, 0.36);
      drawGlassSlab(ctx, cabX, cabY, cabW, cabH, {
        tint: '#50ad9e', radius: 7, dark, opacity: 0.72
      });
      drawMetalRect(ctx, cabX - 3, cabY - 3, cabW + 6, 11, { tone: 'anodized', radius: 3, rivets: true });
      drawMetalRect(ctx, cabX - 3, cabY + cabH - 4, cabW + 6, 10, { tone: 'anodized', radius: 3, rivets: true });
      const dividerX = cabCenterX;
      ctx.strokeStyle = dark ? '#659b93' : '#557e77';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(dividerX, cabY + 21);
      ctx.lineTo(dividerX, cabY + cabH - 17);
      ctx.stroke();

      studioArt.metal(ctx,cabX+4,cabY+10,5,cabH-16);
      studioArt.metal(ctx,cabX+cabW-9,cabY+10,5,cabH-16);
      studioArt.knurl(ctx,cabX+cabW*.3,cabY+10,cabW*.4,8);
      studioArt.facadePane(ctx,cabX+10,cabY+20,cabW-20,cabH-28);
      studioArt.liftInterior(ctx,cabX+10,cabY+20,cabW-20,cabH-28);
      // Top external direction indicator display above shaft door
      drawMetalRect(ctx, cabCenterX - 44, cabY - 32, 88, 20, { tone: 'dark', radius: 5, stroke: stColor });
      ctx.font = '700 10.2px "JetBrains Mono", monospace';
      ctx.fillStyle = stColor;
      ctx.textAlign = 'center';
      ctx.fillText(`${moveUp ? '▲ YUKARI' : '▼ AŞAĞI'} ${st.a >= 0 ? '+' : ''}${fmt(st.a, 1)}`, cabCenterX, cabY - 18.5);

      // Split cabin interior cleanly: LEFT = hanging spring dynamometer, RIGHT = floor digital weigh scale
      const dynX = cabCenterX - cabW * 0.24;
      const sclX = cabCenterX + cabW * 0.24;
      const ceilInY = cabY + 11;
      const floorInY = cabY + cabH - 8;
      const stretchFrac = clamp(apparentWeight / (120 * (G + 6)), 0, 1);
      const floatGap = isFreeFall ? 14 : 0;

      // 1) Hanging acrylic tubular spring dynamometer (left side of cabin)
      const tubeTop = ceilInY + 6;
      const tubeH = 74;
      drawBrassPin(ctx, dynX, ceilInY + 2, 3.8, 'brass');
      drawGlassSlab(ctx, dynX - 13, tubeTop, 26, tubeH, { tint: '#38bdf8', radius: 6, dark, opacity: 0.9 });
      // Coiled inner spring proportional to apparent weight
      const sprLen = 14 + stretchFrac * (tubeH - 24);
      ctx.strokeStyle = toneColor(stColor, dark);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dynX, tubeTop + 4);
      const coils = 8;
      for (let i = 1; i <= coils; i++) {
        const yy = tubeTop + 4 + (sprLen * i) / (coils + 1);
        ctx.lineTo(dynX + (i % 2 === 0 ? -6.5 : 6.5), yy);
      }
      ctx.lineTo(dynX, tubeTop + 4 + sprLen);
      ctx.stroke();
      // Graduated tick marks & bright crimson indicator collar
      const ptrY = tubeTop + 4 + sprLen;
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 0.9;
      for (let k = 0; k <= 5; k++) {
        const ty = tubeTop + 12 + (k / 5) * (tubeH - 22);
        ctx.beginPath(); ctx.moveTo(dynX + 7, ty); ctx.lineTo(dynX + 12, ty); ctx.stroke();
      }
      const staticMark = tubeTop + 18 + (realWeight / (120 * (G + 6))) * (tubeH - 24);
      ctx.fillStyle = dark ? '#e4d7a5' : '#755d27';
      ctx.fillRect(dynX + 10, staticMark, 10, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(dynX - 10, ptrY - 2, 20, 4);
      // Hanging rod + machined brass weight cylinder
      const hangY = ptrY + 22 - floatGap * 0.4;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dynX, ptrY + 2); ctx.lineTo(dynX, hangY); ctx.stroke();
      const massW = clamp(32 + st.m * 0.14, 34, 48);
      const massH = clamp(32 + st.m * 0.12, 34, 46);
      drawMetalRect(ctx, dynX - massW * 0.5, hangY, massW, massH, { tone: 'brass', dir: 'h', radius: 5, bevel: true, shadow: 3 });
      ctx.font = '700 9.4px "JetBrains Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmt(st.m, 0)}kg`, dynX, hangY + massH * 0.5 + 3.5);

      // 2) Floor digital bathroom/lab scale + cobalt steel block (right side of cabin)
      const platW = clamp(massW + 24, 58, 76);
      const platH = 22;
      const platY = floorInY - platH;
      drawMetalRect(ctx, sclX - platW * 0.5, platY, platW, platH, { tone: 'anodized', radius: 4, bevel: true });
      ctx.fillStyle = '#040b14';
      rrect(ctx, sclX - platW * 0.36, platY + 4, platW * 0.72, 13, 2.5);
      ctx.fill();
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = stColor;
      ctx.fillText(`${fmt(apparentMass, 1)} kg`, sclX, platY + 13.5);
      const blkY = platY - massH - floatGap;
      if (!isFreeFall) drawContactShadow(ctx, sclX, platY, massW * 0.48, 3.2, 0.35);
      const stuH = clamp(cabH * 0.64, 72, 128);
      const stuDrawn = drawSimSprite(ctx, 'student_scale', sclX, platY - floatGap + 2, 0, {
        targetH: stuH,
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if (!stuDrawn) {
        drawMetalRect(ctx, sclX - massW * 0.5, blkY, massW, massH, { tone: 'steel', dir: 'h', radius: 5, bevel: true, shadow: 3 });
        ctx.font = '700 9.4px JetBrains Mono, monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`${fmt(st.m, 0)}kg`, sclX, blkY + massH * 0.5 + 3.5);
      }

      // Left-of-shaft kinematic motion (v) & acceleration (a) vector column
      const kinX = Math.max(fx + 26, shaftX - (narrowElev ? 22 : 38));
      const kinOff = narrowElev ? 11 : 18;
      const kinMidY = cabY + cabH * 0.5;
      if (lab.showVectors !== false) {
        const vDir = moveUp ? -1 : 1;
        const vSpan = Math.min(26, cabH * 0.20);
        drawArrowPx(ctx, kinX - kinOff, kinMidY - vDir * vSpan, kinX - kinOff, kinMidY + vDir * vSpan, PALETTE.emerald, 3.0, 8.5, { outline: true });
        drawPill(ctx, kinX - kinOff, clamp(kinMidY + vDir * (vSpan + 14), fy + 16, fy + fh - 16), 'v⃗', PALETTE.emerald, dark, { fontSize: 10, height: 18, padX: 5 });
        if (Math.abs(st.a) > 0.08) {
          const aDir = st.a > 0 ? -1 : 1;
          const aLen = clamp(Math.abs(st.a) * 5.2, 12, Math.min(46, cabH * 0.28));
          drawArrowPx(ctx, kinX + kinOff * 0.7, kinMidY, kinX + kinOff * 0.7, kinMidY + aDir * aLen, PALETTE.amber, 3.0, 8.5, { outline: true });
          drawPill(ctx, kinX + kinOff * 0.7, clamp(kinMidY + aDir * (aLen + 14), fy + 16, fy + fh - 16), 'a⃗', PALETTE.amber, dark, { fontSize: 10, height: 18, padX: 5 });
        }
        // Free-body vectors on floor block (mg down vs N up)
        const fSc = 42 / Math.max(200, realWeight);
        const mgL = clamp(realWeight * fSc, 22, 46);
        const nL = clamp(apparentWeight * fSc, 0, 62);
        const bxC = sclX, byC = blkY + massH * 0.5;
        drawArrowPx(ctx, bxC + 6, byC, bxC + 6, byC + mgL, PALETTE.orange, 2.6, 7, { outline: true });
        if (nL > 4) drawArrowPx(ctx, bxC - 6, byC, bxC - 6, byC - nL, PALETTE.emerald, 2.6, 7, { outline: true });
      }

      // Right recessed digital studio telemetry stack (scales cleanly on narrow/short split & mobile)
      const stackGap = fh < 250 ? 6 : 12;
      const stackTop = fy + (fh < 250 ? 8 : 16);
      const availStackH = fh - (fh < 250 ? 16 : 32);
      const m1H = Math.min(74, Math.max(54, Math.floor((availStackH - stackGap * 2) * 0.35)));
      const m2H = Math.min(66, Math.max(50, Math.floor((availStackH - stackGap * 2) * 0.31)));
      const c3Y = stackTop + m1H + stackGap + m2H + stackGap;
      const c3H = Math.min(74, Math.max(46, fy + fh - 8 - c3Y));
      drawDigitalMeter(ctx, sideX, stackTop, sideW, m1H, {
        title: 'GÖRÜNÜR AĞIRLIK',
        value: fmt(apparentWeight, 0),
        unit: 'N',
        sub: `Baskül: ${fmt(apparentMass, 1)} kg (${fmt(ratio, 2)} g)`,
        accent: stColor,
        dark,
        radius: 9
      });
      drawDigitalMeter(ctx, sideX, stackTop + m1H + stackGap, sideW, m2H, {
        title: 'GERÇEK AĞIRLIK',
        value: fmt(realWeight, 0),
        unit: 'N',
        sub: `m = ${fmt(st.m, 0)} kg · g = ${fmt(G, 2)} m/s²`,
        accent: PALETTE.orange,
        dark,
        radius: 9
      });
      drawCard(ctx, sideX, c3Y, sideW, c3H, dark, { title: 'Ölçüm karşılaştırması', accent: stColor, radius: 10 });
      ctx.font = '700 10.2px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText('Baskül ve ağırlık', sideX + sideW * 0.5, c3Y + Math.min(36, c3H * 0.52), sideW - 14);
      ctx.font = '600 9.2px "Outfit", sans-serif';
      ctx.fillStyle = toneColor(stColor, dark);
      ctx.fillText(stateText, sideX + sideW * 0.5, c3Y + Math.min(56, c3H - 10), sideW - 14);

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
      lab.registerScrubHandle(
        'elev_a',
        -2.2,
        0.4,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.a;
          st.a = clamp(Number((Math.round((base - dyPx * 0.08) * 5) / 5).toFixed(2)), -10, 6);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ İvme a (m/s²)', getValue: () => st.a }
      );
      lab.registerScrubHandle(
        'elev_m',
        0.2,
        -0.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.m;
          st.m = clamp(Math.round((base - dyPx * 0.6) / 5) * 5, 10, 120);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => st.m }
      );
    },
    measure(st) {
      const realW = st.m * G;
      const appW = Math.max(0, st.m * (G + st.a));
      const appM = appW / G;
      const ratio = realW > 0 ? appW / realW : 0;
      const yMax = Math.ceil(st.m * (G + 6.5) / 100) * 100;
      return {
        metrics: [
          { label: 'Gerçek Ağırlık', value: fmt(realW, 1), unit: 'N' },
          { label: 'Görünür Ağırlık', value: fmt(appW, 1), unit: 'N' },
          { label: 'Baskül Okuması', value: fmt(appM, 1), unit: 'kg' },
          { label: 'Ağırlık Oranı', value: fmt(ratio, 2), unit: 'kat' }
        ],
        headers: ['Kütle (kg)', 'İvme (m/s²)', 'Gerçek Ağırlık (N)', 'Görünür Ağırlık (N)', 'Baskül (kg)'],
        row: [fmt(st.m, 0), fmt(st.a, 2), fmt(realW, 1), fmt(appW, 1), fmt(appM, 1)],
        plot: {
          title: 'Görünür Ağırlık – İvme',
          xLabel: 'Asansör İvmesi (m/s²)',
          yLabel: 'Görünür Ağırlık (N)',
          xMin: -10,
          xMax: 6,
          yMin: 0,
          yMax,
          color: PALETTE.emerald,
          curveFn: (aVal) => Math.max(0, st.m * (G + aVal)),
          point: { x: st.a, y: appW }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.11.2.8-paralel — Paralel Akım Taşıyan Teller Arası Manyetik Kuvvet
   * ========================================================================= */
  {
    code: 'FİZ.11.2.8-paralel',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Paralel Akım Taşıyan Teller Arası Manyetik Kuvvet',
    relatedCodes: ['FİZ.11.2.7', 'FİZ.11.2.8'],
    skill: 'FBAB8 • Bilimsel Çıkarım ve Modelleme',
    outcome: 'Aynı yönlü akım taşıyan paralel tellerin birbirini çektiğini, zıt yönlü akım taşıyanların ise ittiğini ve kuvvetin akım şiddetleri ile tel uzaklığına bağlılığını analiz eder.',
    context: 'Laboratuvar baralarına bağlı iki paralel iletken telin oluşturduğu manyetik alanlar ve karşılıklı etkileşimi.',
    steps: [
      'Tahmin Et: Aynı yönlü akım taşıyan iki paralel tel birbirini iter mi, çeker mi? Önce tahminini belirle.',
      'Gözle: İki telin akımlarını aynı yönlü, zıt yönlü ve farklı büyüklüklerde ayarla; teller arası uzaklık ve boyu değiştirip kuvvetleri ölç.',
      'Açıkla: Birinci telin oluşturduğu manyetik alanın ikinci tele uyguladığı kuvveti sağ el kuralıyla birleştirerek çekme–itme kuralını açıkla.'
    ],
    misconception: 'Aynı işaretli elektrik yükleri birbirini ittiği için aynı yönlü akım taşıyan tellerin de birbirini iteceği sanılır. Oysa manyetik alan etkileşimi gereği aynı yönlü akımlar birbirini çeker, zıt yönlü akımlar birbirini iter.',
    boundary: 'Teller çok uzun ve ince kabul edilir; uç etkileri ile yerin manyetik alanı ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Akım Yönü' },
      { color: PALETTE.blue, label: 'Manyetik Alan (⊙ / ⊗)' },
      { color: PALETTE.emerald, label: 'Çekme Kuvveti' },
      { color: PALETTE.red, label: 'İtme Kuvveti' }
    ],
    controls: [
      { id: 'I1', label: '1. Tel Akımı', min: -20, max: 20, step: 1, default: 12, unit: 'A' },
      { id: 'I2', label: '2. Tel Akımı', min: -20, max: 20, step: 1, default: 12, unit: 'A' },
      { id: 'd', label: 'Teller Arası Uzaklık', min: 2, max: 20, step: 1, default: 6, unit: 'cm' },
      { id: 'L', label: 'Tel Uzunluğu', min: 0.5, max: 4.0, step: 0.5, default: 2.0, unit: 'm' }
    ],
    presets: [
      { label: 'Aynı Yönlü Akımlar', values: { I1: 12, I2: 12, d: 6, L: 2.0 } },
      { label: 'Zıt Yönlü Akımlar', values: { I1: 12, I2: -12, d: 6, L: 2.0 } },
      { label: 'Yakın ve Güçlü Akım', values: { I1: 18, I2: 16, d: 3, L: 3.0 } },
      { label: 'Uzak Teller', values: { I1: 10, I2: 10, d: 18, L: 2.0 } }
    ],
    probe: {
      question: 'Paralel iki telden aynı yönde akım geçerken aralarındaki uzaklık yarıya indirilirse, tellerin birbirine uyguladığı manyetik kuvvet nasıl değişir?',
      options: [
        'İki katına çıkar ve çekme yönünde kalır.',
        'Dört katına çıkar ve çekme yönünde kalır.',
        'Değişmez.',
        'Yarıya düşer ve itme yönüne döner.'
      ],
      correct: 0,
      explanation: 'Paralel teller arasındaki manyetik kuvvet teller arası uzaklıkla ters orantılıdır. Uzaklık yarıya indiğinde kuvvet iki katına çıkar ve akımlar aynı yönlü olduğu için çekme etkileşimi sürer.'
    },
    init(st) {
      st.phase1 = 0;
      st.phase2 = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.phase1 += st.I1 * dt * 0.14;
      st.phase2 += st.I2 * dt * 0.14;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.6, 'cm', 6.4);
      lab.drawStudioBay({ mode: 'electricity' });
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const { fPerL, totalF, product, deflection } = parallelWireForces(st);
      const isAttract = product > 0;
      const isRepel = product < 0;

      // Görsel tel konumları (d: 2..20 cm -> yarı açıklık 1.1..4.2 dünya birimi)
      const halfSpan = clamp(0.85 + (st.d / 20) * 3.15, 1.1, 4.0);
      const x1 = -halfSpan;
      const x2 = halfSpan;
      const yTop = 1.33 + 0.23 * st.L;
      const yBot = -yTop;

      // Side tension towers keep the insulating clamps aligned while their span changes.
      lab.drawLabBench(yBot - 0.19, -5.36, 5.36, { thickness: 0.24, material: 'steel' });
      for (const side of [-1, 1]) {
        const tower = lab.toScreen(side * 4.79, yTop + 0.19);
        const foot = lab.toScreen(side * 4.79, yBot);
        drawMetalRect(ctx, tower.x - 6, tower.y, 12, foot.y - tower.y + 4,
          { tone: 'anodized', radius: 3, rivets: true });
      }
      const bowMag = Math.abs(deflection);
      const bowSign = Math.sign(deflection);
      const ctrlX1 = x1 + deflection;
      const ctrlX2 = x2 - deflection;

      // Teller arası manyetik basınç yoğunluğu dolgusu (zıt akımda güçlenir/iter, aynı akımda zayıflar/çeker)
      const pGapTL = lab.toScreen(x1, yTop - 0.12);
      const pGapBR = lab.toScreen(x2, yBot + 0.12);
      const gapW = Math.max(8, pGapBR.x - pGapTL.x);
      const gapH = Math.max(12, pGapBR.y - pGapTL.y);
      if (bowSign !== 0) {
        const densGrad = ctx.createLinearGradient(pGapTL.x, 0, pGapBR.x, 0);
        const col = isRepel ? '239, 68, 68' : '16, 185, 129';
        const peakA = clamp(0.06 + bowMag * 0.24, 0.06, 0.24);
        densGrad.addColorStop(0, `rgba(${col}, 0)`);
        densGrad.addColorStop(0.5, `rgba(${col}, ${isRepel ? peakA : peakA * 0.55})`);
        densGrad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = densGrad;
        ctx.fillRect(pGapTL.x, pGapTL.y, gapW, gapH);
      }

      // Anotlanmış üst ve alt taşıyıcı alüminyum bara rayları
      for (const railY of [yTop, yBot]) {
        const pRL = lab.toScreen(-5.15, railY);
        const pRR = lab.toScreen(5.15, railY);
        const rg = ctx.createLinearGradient(0, pRL.y - 6, 0, pRL.y + 6);
        rg.addColorStop(0, dark ? '#64748b' : '#94a3b8');
        rg.addColorStop(0.5, dark ? '#334155' : '#64748b');
        rg.addColorStop(1, '#0f172a');
        ctx.fillStyle = rg;
        drawRoundedRect(ctx, pRL.x, pRL.y - 6, pRR.x - pRL.x, 12, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(pRL.x + 6, pRL.y - 4.5, Math.max(4, pRR.x - pRL.x - 12), 1.6);
      }

      // Bileşke manyetik alan sembolleri (B_z ∝ -(I1/(x-x1) + I2/(x-x2)))
      const symColor = dark ? 'rgba(96, 165, 250, 0.62)' : 'rgba(37, 99, 235, 0.54)';
      const yRows = [-1.45, -0.5, 0.5, 1.45];
      const sampleCols = [x1 - 1.12, 0, x2 + 1.12];
      for (const wx of sampleCols) {
        const bz = -(st.I1 / (wx - x1) + st.I2 / (wx - x2));
        if (Math.abs(bz) < 0.15) {
          if (wx === 0 && (Math.abs(st.I1) > 0.1 || Math.abs(st.I2) > 0.1)) {
            const pMidZero = lab.toScreen(0, -1.16);
            ctx.save();
            ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(241, 245, 249, 0.90)';
            ctx.strokeStyle = dark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(5, 150, 105, 0.45)';
            ctx.lineWidth = 1.1;
            drawRoundedRect(ctx, pMidZero.x - 24, pMidZero.y - 11, 48, 22, 11);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = dark ? '#6ee7b7' : '#047857';
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('B ≈ 0', pMidZero.x, pMidZero.y);
            ctx.restore();
          }
          continue;
        }
        const isInto = bz < 0;
        const magScale = clamp(0.82 + Math.abs(bz) * 0.04, 0.82, 1.18);
        for (const wy of yRows) {
          const ps = lab.toScreen(wx, wy);
          drawFieldSymbol(ctx, ps.x, ps.y, 7.2 * magScale, isInto, symColor);
        }
      }

      // Perspektif 3B eş merkezli manyetik alan halkaları (sağ el kuralına tam uygun: I > 0 iken önde SOLDAN SAĞA)
      const drawFieldRings = (xBase, xMid, current, frontPass) => {
        if (Math.abs(current) < 0.15) return;
        const pT = lab.toScreen(xBase, yTop);
        const pB = lab.toScreen(xBase, yBot);
        const pC = lab.toScreen(xMid, 0);
        const strength = clamp(Math.abs(current) / 10, 0.45, 1.35);
        const ringColor = current > 0 ? (dark ? '#38bdf8' : '#0284c7') : (dark ? '#c084fc' : '#7e22ce');
        ctx.save();
        for (const u of [0.24, 0.5, 0.76]) {
          const omt = 1 - u;
          const cx = omt * omt * pB.x + 2 * omt * u * pC.x + u * u * pT.x;
          const cy = omt * omt * pB.y + 2 * omt * u * pC.y + u * u * pT.y;
          for (const [k, mul] of [[0, 0.64], [1, 1.0]]) {
            const rx = clamp(lab.scale * (0.48 + strength * 0.24) * mul, 14, 48);
            const ry = rx * 0.30;
            ctx.strokeStyle = lab._withAlpha(ringColor, frontPass ? (k === 0 ? 0.76 : 0.46) : (k === 0 ? 0.30 : 0.18));
            ctx.lineWidth = frontPass ? (k === 0 ? 1.85 : 1.25) : 1.15;
            ctx.setLineDash(frontPass ? [] : [3.5, 3.5]);
            ctx.beginPath();
            // Canvas y aşağı: 0..PI ön yay, PI..2PI arka yay
            ctx.ellipse(cx, cy, rx, ry, 0, frontPass ? 0 : Math.PI, frontPass ? Math.PI : Math.PI * 2);
            ctx.stroke();
            if (frontPass && k === 0) {
              // Sağ el kuralı: I yukarı (+y) -> sol taraf ⊙ (dışarı), sağ taraf ⊗ (içeri), dolayısıyla ön yay +x yönünde (sağa)!
              const dir = current > 0 ? 1 : -1;
              const ay = cy + ry;
              ctx.fillStyle = ringColor;
              ctx.beginPath();
              ctx.moveTo(cx + dir * 5.2, ay);
              ctx.lineTo(cx - dir * 3.4, ay - 3.2);
              ctx.lineTo(cx - dir * 1.8, ay);
              ctx.lineTo(cx - dir * 3.4, ay + 3.2);
              ctx.closePath();
              ctx.fill();
            }
          }
        }
        ctx.restore();
      };

      // Yivli sırlı porselen izolatör ve pirinç somunlu bağlantı kelepçesi
      const drawClamp = (wx, wy) => {
        const p = lab.toScreen(wx, wy);
        ctx.save();
        const cerGrad = ctx.createLinearGradient(p.x - 16, 0, p.x + 16, 0);
        cerGrad.addColorStop(0, dark ? '#475569' : '#cbd5e1');
        cerGrad.addColorStop(0.4, dark ? '#cbd5e1' : '#ffffff');
        cerGrad.addColorStop(1, dark ? '#1e293b' : '#64748b');
        ctx.fillStyle = cerGrad;
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 1.2;
        for (const dy of [-7, 0, 7]) {
          drawRoundedRect(ctx, p.x - 15, p.y + dy - 3.6, 30, 7.2, 3.5);
          ctx.fill();
          ctx.stroke();
        }
        const brass = ctx.createRadialGradient(p.x - 2, p.y - 2, 0.5, p.x, p.y, 6.5);
        brass.addColorStop(0, '#fef08a');
        brass.addColorStop(0.55, '#d97706');
        brass.addColorStop(1, '#78350f');
        ctx.fillStyle = brass;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      };

      // İletken bakır telleri arka-halka -> gövde -> ön-halka derinlik sırasıyla çiz
      const drawWire = (xBase, xMid, current, phase, labelText) => {
        const pT = lab.toScreen(xBase, yTop);
        const pB = lab.toScreen(xBase, yBot);
        const pC = lab.toScreen(xMid, 0);

        if (Math.abs(xMid - xBase) > 0.04) {
          ctx.save();
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(100,116,139,0.28)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(pT.x, pT.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
          ctx.restore();
        }

        drawFieldRings(xBase, xMid, current, false);

        ctx.save();
        ctx.lineCap = 'round';
        // Gölge
        ctx.strokeStyle = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.18)';
        ctx.lineWidth = 10.5;
        ctx.beginPath(); ctx.moveTo(pB.x + 2, pB.y); ctx.quadraticCurveTo(pC.x + 2, pC.y, pT.x + 2, pT.y); ctx.stroke();
        // Dış koyu bakır kenar
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 9.2;
        ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.quadraticCurveTo(pC.x, pC.y, pT.x, pT.y); ctx.stroke();
        // Orta parlak bakır gövde
        ctx.strokeStyle = dark ? '#f59e0b' : '#d97706';
        ctx.lineWidth = 6.8;
        ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.quadraticCurveTo(pC.x, pC.y, pT.x, pT.y); ctx.stroke();
        // İnce speküler parıltı hattı
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(pB.x - 1.5, pB.y); ctx.quadraticCurveTo(pC.x - 1.5, pC.y, pT.x - 1.5, pT.y); ctx.stroke();
        ctx.restore();

        // Akım yönünde hareket eden yönlü parlak ok/şevron işaretçileri
        if (Math.abs(current) > 0.1) {
          const count = 6;
          const dirSign = current > 0 ? -1 : 1; // canvas y yukarı negatif
          for (let i = 0; i < count; i++) {
            const u = ((i / count + (phase % 1)) % 1 + 1) % 1;
            const omt = 1 - u;
            const px = omt * omt * pB.x + 2 * omt * u * pC.x + u * u * pT.x;
            const py = omt * omt * pB.y + 2 * omt * u * pC.y + u * u * pT.y;
            ctx.save();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(px - 3.6, py - dirSign * 3.4);
            ctx.lineTo(px, py + dirSign * 2.8);
            ctx.lineTo(px + 3.6, py - dirSign * 3.4);
            ctx.stroke();
            ctx.restore();
          }
        }

        drawFieldRings(xBase, xMid, current, true);
        drawClamp(xBase, yTop);
        drawClamp(xBase, yBot);

        const dirWord = current > 0 ? '▲ Yukarı' : current < 0 ? '▼ Aşağı' : 'Akım Yok';
        lab.queueLabel(`${labelText}: ${fmt(Math.abs(current), 0)} A (${dirWord})`, xBase, yTop + 0.62, {
          color: PALETTE.amber
        });
      };

      drawWire(x1, ctrlX1, st.I1, st.phase1, '1. Tel');
      drawWire(x2, ctrlX2, st.I2, st.phase2, '2. Tel');

      // Üstten görünüm kesit rozeti (⊙ / ⊗ ve dairesel B halkaları)
      const pTopTL = lab.toScreen(4.15, -1.15);
      const pTopBR = lab.toScreen(6.05, -2.55);
      if (pTopBR.x - pTopTL.x >= 72) {
        lab.drawScienceFrame(4.15, -1.15, 6.05, -2.55, { deep: true, accent: '#38bdf8', radius: 8 });
        const midIX = (pTopTL.x + pTopBR.x) * 0.5;
        const midIY = (pTopTL.y + pTopBR.y) * 0.5 + 5;
        const off = (pTopBR.x - pTopTL.x) * 0.24;
        ctx.save();
        ctx.fillStyle = dark ? '#94a3b8' : '#475569';
        ctx.font = '700 8px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Üstten Kesit', midIX, pTopTL.y + 11);
        for (const [cx, cur] of [[midIX - off, st.I1], [midIX + off, st.I2]]) {
          if (Math.abs(cur) > 0.1) {
            ctx.strokeStyle = cur > 0 ? 'rgba(56,189,248,0.55)' : 'rgba(192,132,252,0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(cx, midIY, 14, 0, Math.PI * 2); ctx.stroke();
          }
          drawFieldSymbol(ctx, cx, midIY, 6.5, cur < 0, cur === 0 ? '#64748b' : '#f59e0b');
        }
        ctx.restore();
      }

      // Uzaklık ölçüm çizgisi (alt kısım)
      const pDim1 = lab.toScreen(x1, yBot - 0.52);
      const pDim2 = lab.toScreen(x2, yBot - 0.52);
      ctx.save();
      ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pDim1.x, pDim1.y);
      ctx.lineTo(pDim2.x, pDim2.y);
      ctx.moveTo(pDim1.x, pDim1.y - 6);
      ctx.lineTo(pDim1.x, pDim1.y + 6);
      ctx.moveTo(pDim2.x, pDim2.y - 6);
      ctx.lineTo(pDim2.x, pDim2.y + 6);
      ctx.stroke();

      ctx.fillStyle = dark ? '#e2e8f0' : '#1e293b';
      ctx.font = '700 12px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Uzaklık: ${fmt(st.d, 0)} cm`, (pDim1.x + pDim2.x) / 2, pDim1.y + 18);
      ctx.restore();

      // Etkileşim kuvvet vektörleri
      if (lab.showVectors && bowSign !== 0) {
        const maxInward = isAttract ? Math.max(0.55, Math.abs(x2 - x1) * 0.36) : 1.75;
        const fLen = clamp(0.60 + Math.sqrt(fPerL * 1000) * 0.66, 0.55, Math.min(1.75, maxInward));
        const fColor = isAttract ? PALETTE.emerald : PALETTE.red;
        const fTag = isAttract ? 'Çekme' : 'İtme';
        const midX1 = (x1 + ctrlX1) * 0.5;
        const midX2 = (x2 + ctrlX2) * 0.5;
        lab.drawVector(midX1, 0.08, bowSign * fLen, 0, { color: fColor, label: 'F₁₂' });
        lab.drawVector(midX2, 0.08, -bowSign * fLen, 0, { color: fColor, label: 'F₂₁' });
        lab.queueLabel(fTag, 0, 0.64, { color: fColor });
      }

      // Etkileşim durumu etiketi
      const statusText = isAttract
        ? `Aynı Yönlü Akımlar · Birbirini Çeker (${fmt(totalF * 1000, 2)} mN)`
        : isRepel
          ? `Zıt Yönlü Akımlar · Birbirini İter (${fmt(totalF * 1000, 2)} mN)`
          : 'Akım Sıfır · Manyetik Kuvvet Oluşmaz';
      lab.queueLabel(statusText, 0, 2.75, {
        color: isAttract ? PALETTE.emerald : isRepel ? PALETTE.red : PALETTE.slate
      });

      // 2. teli sürükleyerek uzaklık ayarlama tutamacı
      lab.registerHandle('wire2', x2, 0, (wx) => {
        const newHalf = clamp(wx, 1.1, 4.0);
        const newD = Math.round(((newHalf - 0.85) / 3.15) * 20);
        st.d = clamp(newD, 2, 20);
      }, { radius: 16, color: PALETTE.amber, hint: 'Tel 2 (Sürükle)' });
    },
    measure(st) {
      const dMeters = Math.max(0.02, st.d / 100);
      const { fPerL, totalF, product: prod } = parallelWireForces(st);
      const b1At2 = (MU0 * Math.abs(st.I1)) / (2 * Math.PI * dMeters);
      const interaction = prod > 0 ? 'Çekme' : prod < 0 ? 'İtme' : 'Yok';
      const maxCurveY = Math.max(
        0.5,
        ((MU0 * Math.abs(st.I1) * Math.abs(st.I2)) / (2 * Math.PI * 0.02)) * 1000 * 1.1
      );
      return {
        metrics: [
          { label: 'Birim Uzunluk Kuvveti', value: fmt(fPerL * 1000, 3), unit: 'mN/m' },
          { label: 'Toplam Kuvvet', value: fmt(totalF * 1000, 2), unit: 'mN' },
          { label: '2. Teldeki Alan', value: fmt(b1At2 * 1e6, 1), unit: 'μT' },
          { label: 'Etkileşim', value: interaction, unit: '' }
        ],
        headers: ['1. Akım (A)', '2. Akım (A)', 'Uzaklık (cm)', 'Kuvvet/Uzunluk (mN/m)', 'Toplam Kuvvet (mN)', 'Etkileşim'],
        row: [fmt(st.I1, 0), fmt(st.I2, 0), fmt(st.d, 0), fmt(fPerL * 1000, 3), fmt(totalF * 1000, 2), interaction],
        plot: {
          title: 'Birim Uzunluk Kuvveti – Uzaklık',
          xLabel: 'Teller Arası Uzaklık (cm)',
          yLabel: 'Birim Uzunluk Kuvveti (mN/m)',
          xMin: 2,
          xMax: 20,
          yMin: 0,
          yMax: Number(maxCurveY.toFixed(2)),
          color: prod < 0 ? PALETTE.red : PALETTE.emerald,
          curveFn: (dCm) => ((MU0 * Math.abs(st.I1) * Math.abs(st.I2)) / (2 * Math.PI * (Math.max(2, dCm) / 100))) * 1000,
          point: { x: st.d, y: fPerL * 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.11.2.11-ray — Manyetik Alanda Kayan İletken Çubuk ve Lenz Freni
   * ========================================================================= */
  {
    code: 'FİZ.11.2.11-ray',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Manyetik Alanda Kayan İletken Çubuk ve Lenz Freni',
    relatedCodes: ['FİZ.11.2.10', 'FİZ.11.2.11'],
    skill: 'FBAB8 • Bilimsel Muhakeme ve Enerji Analizi',
    outcome: 'Düzgün manyetik alanda raylar üzerinde kayan iletken çubukta oluşan indüksiyon gerilimini, lamba parlaklığını ve harekete karşı koyan Lenz frenleme kuvvetini analiz eder.',
    context: 'U biçimli iletken raylar, akkor lamba ve düzgün manyetik alan içinde kayan iletken çubuk düzeneği.',
    steps: [
      'Tahmin Et: Sürtünmesiz raylarda ilk hızla bırakılan iletken çubuk, devre lambayla kapalıysa sabit hızla mı gider yoksa yavaşlar mı?',
      'Gözle: Hareket modunu, manyetik alanı, çubuk boyunu, lamba direncini ve sürati değiştirerek akım, frenleyici kuvvet ve lamba gücünü izle.',
      'Açıkla: Lambada harcanan elektrik enerjisinin kaynağını ve Lenz yasasına göre doğan karşıt manyetik kuvveti enerji korunumuyla açıkla.'
    ],
    misconception: 'Raylar sürtünmesiz olduğu için serbest bırakılan iletken çubuğun sabit hızla kaymaya devam edeceği düşünülür. Oysa devrede oluşan indüksiyon akımı manyetik alanda harekete zıt bir frenleme kuvveti doğurur ve çubuğun kinetik enerjisi lambada ısı ve ışığa dönüşür.',
    boundary: 'Rayların ve çubuğun iç direnci ihmal edilir; tüm devre direnci lamba üzerinde toplanmıştır ve raylar sürtünmesizdir.',
    legend: [
      { color: PALETTE.emerald, label: 'Çubuk Hızı' },
      { color: PALETTE.red, label: 'Lenz Fren Kuvveti' },
      { color: PALETTE.amber, label: 'İndüksiyon Akımı' },
      { color: PALETTE.blue, label: 'Manyetik Alan' }
    ],
    controls: [
      {
        id: 'mode',
        label: 'Hareket Modu',
        type: 'select',
        default: 'const',
        options: [
          { value: 'const', label: 'Sabit Hızla Çekme' },
          { value: 'lenz', label: 'Serbest Bırak (Lenz Freni)' }
        ]
      },
      {
        id: 'bDir',
        label: 'Manyetik Alan Yönü',
        type: 'select',
        default: 'in',
        options: [
          { value: 'in', label: 'Sayfa İçine (⊗)' },
          { value: 'out', label: 'Sayfa Dışına (⊙)' }
        ]
      },
      { id: 'B', label: 'Manyetik Alan Şiddeti', min: 0.2, max: 2.0, step: 0.1, default: 1.0, unit: 'T' },
      { id: 'L', label: 'Ray Açıklığı', min: 0.2, max: 1.2, step: 0.1, default: 0.6, unit: 'm' },
      { id: 'R', label: 'Lamba Direnci', min: 0.5, max: 10.0, step: 0.5, default: 2.0, unit: 'Ω' },
      { id: 'v0', label: 'Başlangıç / Çekme Sürati', min: 1.0, max: 12.0, step: 0.5, default: 6.0, unit: 'm/s' }
    ],
    presets: [
      { label: 'Sabit Hızla İndüksiyon', values: { mode: 'const', bDir: 'in', B: 1.0, L: 0.6, R: 2.0, v0: 6.0 } },
      { label: 'Lenz Freni', values: { mode: 'lenz', bDir: 'in', B: 1.2, L: 0.7, R: 1.5, v0: 8.0 } },
      { label: 'Güçlü Manyetik Frenleme', values: { mode: 'lenz', bDir: 'in', B: 1.8, L: 0.9, R: 1.0, v0: 8.0 } },
      { label: 'Zıt Yönlü Manyetik Alan', values: { mode: 'const', bDir: 'out', B: 1.0, L: 0.6, R: 2.0, v0: 6.0 } }
    ],
    probe: {
      question: 'Sürtünmesiz iletken raylar üzerinde serbest bırakılan çubuk, manyetik alan içinde kayarken neden yavaşlayarak durur?',
      options: [
        'Manyetik kuvvet harekete zıt yönde etki eder.',
        'Lamba ısındıkça raylar daralır.',
        'Manyetik alan çubuğun kütlesini artırır.',
        'Hava basıncı çubuğu geri iter.'
      ],
      correct: 0,
      explanation: 'Akı değişimi devrede indüksiyon akımı oluşturur. Manyetik alan içindeki bu akım taşıyan çubuğa Lenz kuralı gereği hareket yönüne zıt bir manyetik kuvvet etki eder; bu kuvvet çubuğu yavaşlatırken kinetik enerji elektrik enerjisine dönüşür.'
    },
    init(st) {
      st.rodX = -2.4;
      st.v = st.v0;
      st.currentPhase = 0;
      st.rodMass = 0.35; // kg
    },
    onControlChange(st, id) {
      // Reversing B reverses the current, not the velocity or braking force.
      if (id === 'bDir') return;
      st.rodX = -2.4;
      st.v = st.v0;
      st.currentPhase = 0;
    },
    update(st, dt) {
      const rate = (st.B * st.L) ** 2 / (st.rodMass * st.R);
      const braking = st.mode === 'lenz';
      // Integrate v and I over the same interval, including strong braking.
      const distance = braking ? -st.v * Math.expm1(-rate * dt) / rate : st.v0 * dt;
      st.v = braking ? st.v * Math.exp(-rate * dt) : st.v0;
      st.currentPhase += 0.9 * st.B * st.L * distance / st.R;
      // Fit the asymptotic travel v₀/rate on the schematic rail. Its edge
      // must never act as a collision that removes residual kinetic energy.
      const span = 6.4;
      if (braking) {
        st.rodX += distance * Math.min(0.24, span * rate / st.v0);
      } else {
        st.rodX = -2.4 + ((st.rodX + 2.4 + distance * 0.24) % span);
      }
    },
    render2D(lab, st) {
      lab.setView(0, 0, 13.0, 'm', 6.2);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const emf = st.B * st.L * st.v;
      const current = emf / Math.max(0.2, st.R);
      const power = emf * current;
      const fLenz = st.B * current * st.L;
      const isInto = st.bDir === 'in';
      const railLeft = -4.35;
      const railRight = 4.45;
      const railHalfH = clamp(0.85 + st.L * 0.82, 1.0, 1.92);
      const rodX = clamp(st.rodX, railLeft + 0.65, railRight - 0.32);

      const panelTop = lab.toScreen(-5.72, 2.92);
      const panelEnd = lab.toScreen(5.55, -2.78);
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.40)';
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 107, 99, 0.22)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(panelTop.x, panelTop.y, panelEnd.x - panelTop.x, panelEnd.y - panelTop.y, 7);
      ctx.fill();
      ctx.stroke();
      const zero = lab.toScreen(0, -railHalfH - 0.36);
      ctx.strokeStyle = dark ? '#91b5ab' : '#52776e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let grade = -4; grade <= 4; grade++) {
        const tick = lab.toScreen(grade, -railHalfH - 0.36);
        ctx.moveTo(tick.x, zero.y);
        ctx.lineTo(tick.x, zero.y + (grade === 0 ? 8 : 4));
      }
      ctx.stroke();
      ctx.restore();

      // Luminous magnetic field chamber highlighting the active flux region
      const pFL = lab.toScreen(railLeft + 0.35, railHalfH + 0.42);
      const pFR = lab.toScreen(railRight + 0.3, -railHalfH - 0.42);
      const bAlpha = clamp(0.08 + (st.B / 2.0) * 0.14, 0.08, 0.22);
      const bTint = isInto ? PALETTE.cyan : PALETTE.violet;
      ctx.fillStyle = rgbaFromHex(bTint, bAlpha);
      rrect(ctx, pFL.x, pFL.y, pFR.x - pFL.x, pFR.y - pFL.y, 10);
      ctx.fill();
      ctx.strokeStyle = rgbaFromHex(bTint, 0.42);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Swept enclosed magnetic flux area glowing warmly behind the moving bar
      const pRodTop = lab.toScreen(rodX, railHalfH);
      const pRLTop = lab.toScreen(railLeft, railHalfH);
      const pRLBot = lab.toScreen(railLeft, -railHalfH);
      ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.11 : 0.09);
      ctx.fillRect(pRLTop.x, pRLTop.y, Math.max(4, pRodTop.x - pRLTop.x), pRLBot.y - pRLTop.y);

      // Calibrated grid of ⊗ / ⊙ magnetic field vectors spaced cleanly by intensity
      const stepW = clamp(1.32 - st.B * 0.26, 0.78, 1.25);
      for (let wx = railLeft + 0.85; wx <= railRight - 0.05; wx += stepW) {
        for (let wy = -railHalfH + 0.38; wy <= railHalfH - 0.38; wy += stepW) {
          const sp = lab.toScreen(wx, wy);
          drawFieldSymbol(ctx, sp.x, sp.y, 7.2, isInto, rgbaFromHex(toneColor(bTint, dark), 0.72), toneColor(bTint, dark));
        }
      }

      // Heavy machined brushed-brass horizontal conducting rails & left load return busbar
      const pRRTop = lab.toScreen(railRight, railHalfH);
      drawContactShadow(ctx, (pRLTop.x + pRRTop.x) * 0.5, pRLTop.y + 8, (pRRTop.x - pRLTop.x) * 0.5, 4, 0.26);
      drawContactShadow(ctx, (pRLTop.x + pRRTop.x) * 0.5, pRLBot.y + 8, (pRRTop.x - pRLTop.x) * 0.5, 4, 0.26);
      drawMetalRect(ctx, pRLTop.x - 4, pRLTop.y - 5, pRRTop.x - pRLTop.x + 8, 10, { tone: 'brass', radius: 3, bevel: true });
      drawMetalRect(ctx, pRLTop.x - 4, pRLBot.y - 5, pRRTop.x - pRLTop.x + 8, 10, { tone: 'brass', radius: 3, bevel: true });
      // Left vertical return busbar routed in series through the E27 load lamp socket (never shorting across the bulb!)
      const bulbR = 0.52;
      const bulbX = railLeft - 0.12;
      const bulbY = 0.36;
      const sockY = bulbY - bulbR * 1.42;
      const sockL = bulbX - bulbR * 0.80;
      const sockR = bulbX + bulbR * 0.80;
      const pSockL = lab.toScreen(sockL, sockY);
      const pSockR = lab.toScreen(sockR, sockY);
      const pBusL = lab.toScreen(sockL - 0.24, sockY);
      const pBusTop = lab.toScreen(sockL - 0.24, railHalfH);
      const pBusR = lab.toScreen(sockR + 0.24, sockY);
      const pBusBot = lab.toScreen(sockR + 0.24, -railHalfH);
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pRLTop.x, pRLTop.y);
      ctx.lineTo(pBusTop.x, pBusTop.y);
      ctx.lineTo(pBusL.x, pBusL.y);
      ctx.lineTo(pSockL.x, pSockL.y);
      ctx.moveTo(pSockR.x, pSockR.y);
      ctx.lineTo(pBusR.x, pBusR.y);
      ctx.lineTo(pBusBot.x, pBusBot.y);
      ctx.lineTo(pRLBot.x, pRLBot.y);
      ctx.stroke();
      ctx.restore();

      // Live induced current chevrons (Faraday + Lenz: B into page + moving right -> CCW around loop)
      if (current > 0.04) {
        const chSpd = clamp(current * 0.42, 0.25, 3.2);
        const ph = (Number(st.currentPhase) || 0) * 0.55;
        if (isInto) {
          lab.drawCurrentChevrons([[rodX, -railHalfH], [rodX, railHalfH], [railLeft, railHalfH], [sockL - 0.24, railHalfH], [sockL - 0.24, sockY]], chSpd, PALETTE.amber, ph);
          lab.drawCurrentChevrons([[sockR + 0.24, sockY], [sockR + 0.24, -railHalfH], [railLeft, -railHalfH], [rodX, -railHalfH]], chSpd, PALETTE.amber, ph);
        } else {
          lab.drawCurrentChevrons([[rodX, railHalfH], [rodX, -railHalfH], [railLeft, -railHalfH], [sockR + 0.24, -railHalfH], [sockR + 0.24, sockY]], chSpd, PALETTE.amber, ph);
          lab.drawCurrentChevrons([[sockL - 0.24, sockY], [sockL - 0.24, railHalfH], [railLeft, railHalfH], [rodX, railHalfH]], chSpd, PALETTE.amber, ph);
        }
      }

      // Glowing incandescent load lamp wired in series on left return path
      const bright = clamp(power / 18, 0, 1.2);
      lab.drawIncandescentBulb(bulbX, bulbY, bulbR, bright, { label: `R=${fmt(st.R, 1)}Ω` });
      drawBrassPin(ctx, pRLTop.x, pRLTop.y, 5.4, 'brass');
      drawBrassPin(ctx, pRLBot.x, pRLBot.y, 5.4, 'brass');

      // Heavy sliding copper-anodized conducting rod with roller wiper shoes on upper/lower rails
      const rodH = pRLBot.y - pRLTop.y + 34;
      drawContactShadow(ctx, pRodTop.x + 3, pRLBot.y + 16, 12, 4.5, 0.34);
      drawMetalRect(ctx, pRodTop.x - 8, pRLTop.y - 17, 16, rodH, { tone: 'copper', dir: 'h', radius: 5, bevel: true, shadow: 4 });
      drawMetalRect(ctx, pRodTop.x - 12, pRLTop.y - 8, 24, 16, { tone: 'steel', radius: 3, bevel: true });
      drawMetalRect(ctx, pRodTop.x - 12, pRLBot.y - 8, 24, 16, { tone: 'steel', radius: 3, bevel: true });
      drawBrassPin(ctx, pRodTop.x, pRLTop.y, 3.8, 'brass');
      drawBrassPin(ctx, pRodTop.x, pRLBot.y, 3.8, 'brass');

      // Velocity, opposing Lenz braking force, and optional external pulling force arrows
      const pMidRod = lab.toScreen(rodX, 0);
      if (lab.showVectors !== false && st.v > 0.08) {
        const vPx = clamp(st.v * 7.5, 22, 82);
        drawArrowPx(ctx, pMidRod.x + 10, pMidRod.y - 16, pMidRod.x + 10 + vPx, pMidRod.y - 16, PALETTE.emerald, 3.1, 9, { outline: true });
        drawPill(ctx, pMidRod.x + 16 + vPx * 0.5, pMidRod.y - 34, `v = ${fmt(st.v, 1)} m/s`, PALETTE.emerald, dark, { fontSize: 9.6, height: 18, padX: 6, mono: true });
        if (fLenz > 0.03) {
          const fPx = clamp(fLenz * 26, 20, 78);
          drawArrowPx(ctx, pMidRod.x - 10, pMidRod.y + 16, pMidRod.x - 10 - fPx, pMidRod.y + 16, PALETTE.red, 3.0, 8.5, { outline: true });
          drawPill(ctx, pMidRod.x - 14 - fPx * 0.5, pMidRod.y + 34, `F_Lenz=${fmt(fLenz, 2)}N`, PALETTE.red, dark, { fontSize: 10.2, height: 20, padX: 7, mono: true });
          if (st.mode === 'const') {
            drawArrowPx(ctx, pMidRod.x + 10, pMidRod.y + 16, pMidRod.x + 10 + fPx, pMidRod.y + 16, PALETTE.cyan, 2.6, 8, { outline: true });
          }
        }
      }

      // Span dimension bracket & top digital instrument strip
      drawDimBracket(ctx, pRRTop.x + 22, pRLTop.y, pRRTop.x + 22, pRLBot.y, `L = ${fmt(st.L, 1)} m`, PALETTE.cyan, dark, 0);

      const availW = Math.max(180, panelEnd.x - Math.max(12, panelTop.x) - 20);
      const mW = Math.min(116, Math.max(66, Math.floor((availW - 24) / 3)));
      const topMY = panelTop.y + 10;
      const mRight = Math.min(lab.width - 12, panelEnd.x - 18);
      const m1X = Math.max(12, mRight - mW * 3 - 16);
      drawDigitalMeter(ctx, m1X, topMY, mW, 52, { title: 'EMK', value: fmt(emf, 2), unit: 'V', accent: PALETTE.amber, dark, radius: 8 });
      drawDigitalMeter(ctx, m1X + mW + 8, topMY, mW, 52, { title: 'AKIM (I)', value: fmt(current, 2), unit: 'A', accent: PALETTE.emerald, dark, radius: 8 });
      drawDigitalMeter(ctx, m1X + (mW + 8) * 2, topMY, mW, 52, { title: 'GÜÇ', value: fmt(power, 1), unit: 'W', accent: PALETTE.red, dark, radius: 8 });

      const pillMaxW = Math.max(140, m1X - Math.max(14, panelTop.x + 14) - 10);
      const pillY = pillMaxW < 180 ? topMY + 66 : topMY + 18;
      drawPill(ctx, Math.max(14, panelTop.x + 26), pillY, `B = ${fmt(st.B, 1)} T (${isInto ? '⊗ Sayfa İçi' : '⊙ Sayfa Dışı'}) · ${st.mode === 'const' ? 'Sabit Hızlı Çekme' : 'Lenz Frenlemesi'}`, bTint, dark, { align: 'left', fontSize: 9.8, height: 21, dot: true, maxWidth: pillMaxW < 180 ? lab.width - 28 : pillMaxW });
      lab.registerScrubHandle(
        'rail_v0',
        0.4,
        -0.6,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.v0;
          st.v0 = clamp(Math.round((base + dxPx / 18) * 2) / 2, 1, 12);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Çubuk hızı v₀', getValue: () => st.v0 }
      );
      lab.registerScrubHandle(
        'rail_b',
        -3.2,
        -0.6,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.B;
          st.B = clamp(Number((Math.round((base - dyPx / 90) * 10) / 10).toFixed(1)), 0.2, 2.0);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Manyetik alan B', getValue: () => st.B }
      );
      lab.registerScrubHandle(
        'rail_r',
        -4.4,
        -1.8,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.R;
          st.R = clamp(Math.round((base + dxPx / 20) * 2) / 2, 0.5, 10);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 18, color: PALETTE.emerald, axis: 'x', hint: '⇄ Direnç R (Ω)', getValue: () => st.R }
      );
    },
    measure(st) {
      const emf = st.B * st.L * st.v;
      const cur = emf / Math.max(0.2, st.R);
      const power = emf * cur;
      const fLenz = st.B * cur * st.L;
      const yMax = Math.max(2, Math.ceil(st.B * st.L * 12 * 1.15));
      return {
        metrics: [
          { label: 'İndüksiyon Gerilimi', value: fmt(emf, 2), unit: 'V' },
          { label: 'İndüksiyon Akımı', value: fmt(cur, 2), unit: 'A' },
          { label: 'Lamba Gücü', value: fmt(power, 2), unit: 'W' },
          { label: 'Lenz Kuvveti', value: fmt(fLenz, 2), unit: 'N' }
        ],
        headers: ['Alan (T)', 'Boy (m)', 'Sürat (m/s)', 'Gerilim (V)', 'Akım (A)', 'Güç (W)', 'Lenz Kuvveti (N)', 'Alan yönü', 'Çubukta akım yönü'],
        row: [fmt(st.B, 1), fmt(st.L, 1), fmt(st.v, 2), fmt(emf, 2), fmt(cur, 2), fmt(power, 2), fmt(fLenz, 2),
          st.bDir === 'in' ? 'İçe' : 'Dışa', cur === 0 ? 'Yok' : st.bDir === 'in' ? 'Yukarı' : 'Aşağı'],
        plot: {
          title: 'İndüksiyon Gerilimi – Hız',
          xLabel: 'Çubuk Sürati (m/s)',
          yLabel: 'İndüksiyon Gerilimi (V)',
          xMin: 0,
          xMax: 12,
          yMin: 0,
          yMax,
          color: PALETTE.amber,
          curveFn: (vVal) => st.B * st.L * vVal,
          point: { x: st.v, y: emf }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.11.2.13-iletim — Elektrik İletim Hattında Transformatör ve Hat Kaybı
   * ========================================================================= */
  {
    code: 'FİZ.11.2.13-iletim',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Elektrik İletim Hattında Transformatör ve Hat Kaybı',
    relatedCodes: ['FİZ.11.2.12', 'FİZ.11.2.13'],
    skill: 'FBAB9 • Mühendislik Tasarımı ve Enerji Verimliliği',
    outcome: 'Elektrik enerjisinin santralden şehirlere iletilirken yükseltici transformatörle gerilimin neden artırıldığını ve bu sayede hattaki akım ile ısı kaybının nasıl azaltıldığını analiz eder.',
    context: 'Santral, yükseltici transformatör, yüksek gerilim direkleri, alçaltıcı transformatör ve şehir şebekesi hattı.',
    steps: [
      'Tahmin Et: Elektrik enerjisini uzak şehirlere taşırken gerilimi yükseltmek tellerdeki ısı kaybını artırır mı, azaltır mı?',
      'Gözle: Santral gücü ve hat direncini sabit tutup yükseltici oranını artırarak hat akımını ve güç kaybı yüzdesini kaydet.',
      'Açıkla: İletim gerilimini değiştirince hat akımı ve ısı kaybı için neler gözledin? Bir hat tasarımı öner.'
    ],
    misconception: 'Elektrik hatlarında gerilimin yükseltilmesinin tellerdeki ısı kaybını artıracağı düşünülür. Oysa aynı güç yüksek gerilimle taşındığında hattan geçen akım küçülür; tel direncinde ısıya dönüşen kayıp akımla çok hızlı arttığı için gerilimi yükseltmek enerji kaybını büyük ölçüde azaltır.',
    boundary: 'Transformatörler ideal kabul edilir; hat üzerindeki tepkin kayıplar ve korona boşalmaları ihmal edilir, yalnızca omik ısınma kaybı hesaplanır.',
    legend: [
      { color: PALETTE.cyan, label: 'Verimli İletim Hattı' },
      { color: PALETTE.red, label: 'Yüksek Isı Kaybı' },
      { color: PALETTE.amber, label: 'Elektrik Akışı' },
      { color: PALETTE.emerald, label: 'Şehre Ulaşan Güç' }
    ],
    controls: [
      { id: 'P_plant', label: 'Santral Gücü', min: 10, max: 100, step: 5, default: 50, unit: 'MW' },
      { id: 'ratio', label: 'Yükseltici Oranı', min: 2, max: 40, step: 1, default: 15, unit: 'kat' },
      { id: 'R_line', label: 'İletim Hattı Direnci', min: 2, max: 40, step: 2, default: 10, unit: 'Ω' }
    ],
    presets: [
      { label: 'Yüksek Gerilim', values: { P_plant: 50, ratio: 15, R_line: 10 } },
      { label: 'Çok Yüksek Gerilim', values: { P_plant: 50, ratio: 38, R_line: 10 } },
      { label: 'Düşük Gerilim', values: { P_plant: 50, ratio: 4, R_line: 10 } },
      { label: 'Uzun ve Dirençli Hat', values: { P_plant: 80, ratio: 15, R_line: 30 } }
    ],
    probe: {
      question: 'Sabit bir santral gücü iletim hattına 2 kat daha yüksek gerilimle verilirse, hat kablolarındaki ısıl güç kaybı nasıl değişir?',
      options: [
        'İki katına çıkar.',
        'Yarıya düşer.',
        'Dörtte birine düşer.',
        'Değişmez.'
      ],
      correct: 2,
      explanation: 'Aynı güç iki kat yüksek gerilimle taşındığında hat akımı yarıya iner. Kablo direncinde açığa çıkan ısı kaybı akımın karesiyle orantılı olduğundan akımın yarıya düşmesi ısı kaybını dörtte birine indirir.'
    },
    init(st) {
      st.pulseT = 0;
      st.smokeT = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.pulseT = (st.pulseT + dt * 0.55) % 1;
      st.smokeT += dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.4, 'm', 6.8);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const vLineKv = 10 * st.ratio;
      const line = transmissionLine(st.P_plant, vLineKv, st.R_line);
      const { current: iLineA, loss: pLossMw, delivered: pDelivMw } = line;
      const eff = 100 * line.efficiency;
      const lossFrac = 1 - line.efficiency;
      const smokeT = Number(st.smokeT) || 0;
      const pulseT = Number(st.pulseT) || 0;

      const frame = lab.drawScienceFrame(-6.9, 3.12, 6.9, -2.98, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      const gndY = lab.toScreen(0, -1.85).y;

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Panoramic evening-dusk vs sunny-sky power-grid backdrop
      if (dark) {
        drawAtmosphere(ctx, fx, fy, fw, gndY - fy + 6, '#050b1a', '#0f2140', '#1e3a5f', 0.62);
        studioArt.landscape(ctx, fx, fy, fw, gndY - fy, true, 0.35);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
        for (let i = 0; i < 26; i++) {
          ctx.beginPath();
          ctx.arc(fx + ((i * 67 + 13) % 100) / 100 * fw, fy + 8 + ((i * 29 + 7) % 52) / 100 * (gndY - fy), 0.7 + (i % 2) * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        drawAtmosphere(ctx, fx, fy, fw, gndY - fy + 6, '#38bdf8', '#bae6fd', '#f0f9ff', 0.56);
        studioArt.landscape(ctx, fx, fy, fw, gndY - fy, false, 0.48);
      }
      // Rolling distant horizon hills
      ctx.fillStyle = dark ? 'rgba(15, 45, 42, 0.72)' : 'rgba(34, 197, 94, 0.28)';
      ctx.beginPath();
      ctx.moveTo(fx, gndY);
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        ctx.lineTo(fx + t * fw, gndY - 12 - Math.sin(t * Math.PI * 2.8 + 0.5) * 16 - Math.cos(t * Math.PI * 5.2) * 5);
      }
      ctx.lineTo(fx + fw, gndY);
      ctx.closePath();
      ctx.fill();

      const gg = ctx.createLinearGradient(0, gndY, 0, fy + fh);
      gg.addColorStop(0, dark ? '#14532d' : '#16a34a');
      gg.addColorStop(0.35, dark ? '#0f291e' : '#15803d');
      gg.addColorStop(1, dark ? '#05140e' : '#14532d');
      ctx.fillStyle = gg;
      ctx.fillRect(fx, gndY, fw, fy + fh - gndY);

      // 1) Left Power Plant with hyperbolic cooling tower & drifting steam puffs
      const plX = fx + 18;
      const towX = plX + 24;
      for (let i = 0; i < 4; i++) {
        const u = ((smokeT * 0.55 + i * 0.25) % 1);
        const sx = towX + u * 34 + Math.sin(u * 5 + i) * 4;
        const sy = gndY - 78 - u * 44;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - u) * (dark ? 0.32 : 0.62)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 8 + u * 13, 0, Math.PI * 2); ctx.fill();
      }
      const plantDrawn = drawSimSprite(ctx, 'power_plant', plX + 46, gndY + 2, {
        targetW: 118,
        maxH: 96,
        anchorY: 'bottom',
      });
      if (!plantDrawn) {
        const towG = ctx.createLinearGradient(towX - 24, 0, towX + 24, 0);
        towG.addColorStop(0, '#64748b'); towG.addColorStop(0.45, '#cbd5e1'); towG.addColorStop(1, '#334155');
        ctx.fillStyle = towG;
        ctx.beginPath();
        ctx.moveTo(towX - 24, gndY);
        ctx.quadraticCurveTo(towX - 12, gndY - 52, towX - 15, gndY - 92);
        ctx.lineTo(towX + 15, gndY - 92);
        ctx.quadraticCurveTo(towX + 12, gndY - 52, towX + 24, gndY);
        ctx.closePath();
        ctx.fill();
        drawMetalRect(ctx, plX + 24, gndY - 50, 56, 50, { tone: 'anodized', radius: 3, bevel: true });
        ctx.fillStyle = '#fde047';
        for (let wx = 0; wx < 3; wx++) ctx.fillRect(plX + 33 + wx * 15, gndY - 36, 9, 11);
      }
      const pTUpPre = lab.toScreen(-3.75, -1.85);
      const narrowGrid = lab.width < 680 || fw < 660 || (pTUpPre.x - (plX + 46)) < 120;
      ctx.font = narrowGrid ? '700 8.5px "Outfit", sans-serif' : '700 10.6px "Outfit", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText('SANTRAL', narrowGrid ? plX + 26 : plX + 46, gndY + 15);
      ctx.font = narrowGrid ? '600 8.2px "JetBrains Mono", monospace' : '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(narrowGrid ? `${st.P_plant}MW` : `${st.P_plant} MW · 10 kV`, narrowGrid ? plX + 26 : plX + 46, gndY + 27);

      // 2) Step-Up (left) & Step-Down (right) Substation Transformers using LabCanvas2D iron cores
      const tUpXW = -3.75, tDnXW = 3.55;
      lab.drawLaminatedCore(tUpXW, -1.22, 1.38, 1.18, 0.25);
      lab.drawCopperCoil(tUpXW - 0.56, -1.22, 0.26, 0.72, 4);
      lab.drawCopperCoil(tUpXW + 0.56, -1.22, 0.26, 0.72, clamp(Math.round(4 + st.ratio * 0.2), 5, 11));
      const pTUp = lab.toScreen(tUpXW, -1.85);
      ctx.font = narrowGrid ? '700 8.5px "Outfit", sans-serif' : '700 10px "Outfit", sans-serif'; ctx.fillStyle = '#e0f2fe'; ctx.textAlign = 'center';
      ctx.fillText(narrowGrid ? `×${st.ratio}` : `Yükseltici (×${st.ratio})`, pTUp.x, gndY + 15);

      lab.drawLaminatedCore(tDnXW, -1.22, 1.38, 1.18, 0.25);
      lab.drawCopperCoil(tDnXW - 0.56, -1.22, 0.26, 0.72, clamp(Math.round(4 + st.ratio * 0.2), 5, 11));
      lab.drawCopperCoil(tDnXW + 0.56, -1.22, 0.26, 0.72, 4);
      const pTDn = lab.toScreen(tDnXW, -1.85);
      for(const p of [pTUp,pTDn]){
        studioArt.metal(ctx,p.x-.79*lab.scale,p.y,lab.scale*1.58,6);
        for(const d of [-1,1])studioArt.collar(ctx,p.x+d*.63*lab.scale,p.y+3,4,5,true);
      }
      ctx.fillText(narrowGrid ? '→230V' : 'Alçaltıcı → 230 V', pTDn.x, gndY + 15);

      // 3) Twin tapered steel lattice high-voltage transmission pylons
      const py1X = lab.toScreen(-1.75, 0).x;
      const py2X = lab.toScreen(1.55, 0).x;
      const pyTopY = lab.toScreen(0, 1.25).y;
      const drawPylon = (px) => {
        const h = gndY - pyTopY;
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px - 22, gndY); ctx.lineTo(px - 4, pyTopY); ctx.lineTo(px + 4, pyTopY); ctx.lineTo(px + 22, gndY);
        ctx.moveTo(px - 30, pyTopY + 16); ctx.lineTo(px + 30, pyTopY + 16);
        ctx.moveTo(px - 24, pyTopY + 38); ctx.lineTo(px + 24, pyTopY + 38);
        ctx.stroke();
        ctx.lineWidth = 1.1;
        for (let k = 0; k < 5; k++) {
          const y1 = pyTopY + 18 + (k / 5) * (h - 18);
          const y2 = pyTopY + 18 + ((k + 1) / 5) * (h - 18);
          const w1 = 6 + (k / 5) * 15;
          const w2 = 6 + ((k + 1) / 5) * 15;
          ctx.beginPath();
          ctx.moveTo(px - w1, y1); ctx.lineTo(px + w2, y2);
          ctx.moveTo(px + w1, y1); ctx.lineTo(px - w2, y2);
          ctx.stroke();
        }
        // Ceramic insulator drops
        for(const d of [-1,1]){
          const x=px+d*26;
          studioArt.metal(ctx,x-1.5,pyTopY+15,3,10,true);
          for(let j=0;j<3;j++)studioArt.metal(ctx,x-4,pyTopY+16+2.5*j,8,2);
          studioArt.metal(ctx,px+d*22-6,gndY-3,12,5);
        }
      };
      drawPylon(py1X);
      drawPylon(py2X);

      // 4) Sagging high-voltage catenary cables turning cool cyan -> glowing ember red with heat loss
      const lineCol = lossFrac > 0.45 ? '#ef4444' : lossFrac > 0.18 ? '#f59e0b' : '#38bdf8';
      const yWire = pyTopY + 24;
      const drawCatenary = (x1, y1, x2, y2, sag) => {
        const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5 + sag;
        if (lossFrac > 0.12) {
          ctx.strokeStyle = rgbaFromHex(lineCol, 0.24 + lossFrac * 0.34);
          ctx.lineWidth = 7 + lossFrac * 6;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
        }
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
        // Moving energy pulse orbs along quadratic catenary
        for (let k = 0; k < 3; k++) {
          const u = (pulseT * 0.85 + k / 3) % 1;
          const qx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
          const qy = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2;
          drawShadedSphere(ctx, qx, qy, 3.6, '#fef08a', { glow: 0.75 });
        }
      };
      drawCatenary(pTUp.x + 28, gndY - 58, py1X, yWire, 14);
      drawCatenary(py1X, yWire, py2X, yWire, 26);
      drawCatenary(py2X, yWire, pTDn.x - 28, gndY - 58, 14);

      // Rising thermal shimmer wisps above main HV span when I²R loss is noticeable
      if (lossFrac > 0.12) {
        ctx.strokeStyle = rgbaFromHex('#fb7185', clamp(lossFrac * 0.85, 0.2, 0.82));
        ctx.lineWidth = 1.7;
        for (let i = 0; i < 5; i++) {
          const hx = py1X + ((i + 0.5) / 5) * (py2X - py1X);
          const lift = (smokeT * 26 + i * 11) % 30;
          ctx.beginPath();
          ctx.moveTo(hx, yWire + 6 - lift * 0.4);
          ctx.quadraticCurveTo(hx - 5, yWire - 8 - lift * 0.7, hx + 4, yWire - 20 - lift);
          ctx.stroke();
        }
      }
      drawPill(ctx, (py1X + py2X) * 0.5, yWire + 40, `I = ${fmt(iLineA, 0)} A  ·  Kayıp = ${fmt(pLossMw, 1)} MW`, lineCol, true, { fontSize: 9.8, height: 20, mono: true });

      // 5) Right city skyline whose glowing illumination scales with delivered efficiency
      const cityX = fx + fw - 122;
      const glowA = clamp(line.efficiency, 0, 1);
      if (glowA > 0.18) {
        const cityAura = ctx.createRadialGradient(cityX + 50, gndY - 40, 6, cityX + 50, gndY - 40, 66);
        cityAura.addColorStop(0, `rgba(254, 240, 138, ${0.42 * glowA})`);
        cityAura.addColorStop(0.55, `rgba(251, 191, 36, ${0.18 * glowA})`);
        cityAura.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = cityAura;
        ctx.beginPath(); ctx.arc(cityX + 50, gndY - 40, 66, 0, Math.PI * 2); ctx.fill();
      }
      const cityDrawn = drawSimSprite(ctx, 'city_skyline', cityX + 50, gndY + 2, {
        targetW: 112,
        maxH: 100,
        anchorY: 'bottom',
        alpha: 0.48 + 0.52 * glowA,
      });
      if (!cityDrawn) {
        const bldgs = [[0, 68, 22], [24, 96, 26], [52, 58, 20], [74, 82, 26]];
        for (const [bxO, bh, bw] of bldgs) {
          const bx = cityX + bxO;
          drawMetalRect(ctx, bx, gndY - bh, bw, bh, { tone: 'dark', radius: 2 });
          for (let wy = gndY - bh + 8; wy < gndY - 10; wy += 11) {
            for (let wx = bx + 4; wx < bx + bw - 6; wx += 8) {
              ctx.fillStyle = '#425161';
              ctx.fillRect(wx, wy, 4.5, 6);
              ctx.fillStyle = `rgba(254, 240, 138, ${glowA})`;
              ctx.fillRect(wx, wy, 4.5, 6);
            }
          }
        }
      }
      ctx.font = '700 9.6px "Outfit", sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.fillText('ŞEHİR', cityX + 50, gndY + 15);
      ctx.font = '600 9px "JetBrains Mono", monospace'; ctx.fillStyle = '#6ee7b7';
      ctx.fillText(`${fmt(pDelivMw, 1)} MW (%${fmt(eff, 0)})`, cityX + 50, gndY + 27);

      // The destination and heating segments partition the generated power.
      const bandW = Math.min(fw * 0.38, 220);
      const bandX = (py1X + py2X - bandW) / 2;
      const bandY = Math.min(gndY - 14, yWire + 69);
      const deliveredW = bandW * line.efficiency;
      ctx.fillStyle = '#fc9a75';
      ctx.fillRect(bandX, bandY, bandW, 8);
      ctx.fillStyle = '#61dcb1';
      ctx.fillRect(bandX, bandY, deliveredW, 8);
      ctx.font = '650 10px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = dark ? '#efede5' : '#142c31';
      ctx.fillText(line.overloaded ? 'Şehre güç ulaşmıyor' : 'Şehre ulaşan güç / Isı kaybı', bandX + bandW / 2, bandY + 22, bandW);

      const gap = Math.min(10, fw * 0.025);
      const mW = Math.min((fw - 4 * gap) / 3, 168);
      const startMX = fx + (fw - (mW * 3 + gap * 2)) * 0.5;
      drawDigitalMeter(ctx, startMX, fy + 14, mW, 56, { title: 'HAT GERİLİMİ', value: fmt(vLineKv, 0), unit: 'kV', accent: PALETTE.cyan, dark, radius: 8 });
      drawDigitalMeter(ctx, startMX + mW + gap, fy + 14, mW, 56, { title: 'ISI KAYBI (I²R)', value: fmt(pLossMw, 1), unit: 'MW', accent: lineCol, dark, radius: 8 });
      drawDigitalMeter(ctx, startMX + (mW + gap) * 2, fy + 14, mW, 56, { title: 'İLETİM VERİMİ', value: `%${fmt(eff, 1)}`, unit: '', accent: eff >= 85 ? PALETTE.emerald : PALETTE.amber, dark, radius: 8 });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
      lab.registerScrubHandle(
        'grid_ratio',
        -2.6,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.ratio;
          st.ratio = clamp(Math.round(base - dyPx / 6), 2, 40);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Sarım oranı', getValue: () => st.ratio }
      );
      lab.registerScrubHandle(
        'grid_rline',
        0.4,
        0.8,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.R_line;
          st.R_line = clamp(Math.round((base + dxPx * 0.22) / 2) * 2, 2, 40);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.red, axis: 'x', hint: '⇄ Hat direnci (Ω)', getValue: () => st.R_line }
      );
      lab.registerScrubHandle(
        'grid_power',
        -5.0,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.P_plant;
          st.P_plant = clamp(Math.round((base - dyPx * 0.5) / 5) * 5, 10, 100);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Santral gücü (MW)', getValue: () => st.P_plant }
      );
    },
    measure(st) {
      const vLineKv = 10 * st.ratio;
      const { current: iLineA, loss: pLossMw, efficiency, overloaded } =
        transmissionLine(st.P_plant, vLineKv, st.R_line);
      const eff = efficiency * 100;
      return {
        metrics: [
          { label: 'İletim Gerilimi', value: fmt(vLineKv, 0), unit: 'kV' },
          { label: 'Hat Akımı', value: fmt(iLineA, 0), unit: 'A' },
          { label: 'Hat Güç Kaybı', value: fmt(pLossMw, 2), unit: overloaded ? 'MW (≥ üretim)' : 'MW' },
          { label: 'İletim Verimi', value: `%${fmt(eff, 1)}`, unit: overloaded ? 'taşınamaz' : '' }
        ],
        headers: ['Santral (MW)', 'Gerilim (kV)', 'Akım (A)', 'Direnç (Ω)', 'Kayıp (MW)', 'Verim (%)'],
        row: [fmt(st.P_plant, 0), fmt(vLineKv, 0), fmt(iLineA, 0), fmt(st.R_line, 0), fmt(pLossMw, 2), fmt(eff, 1)],
        plot: {
          title: 'Hat Güç Kaybı – İletim Gerilimi',
          xLabel: 'İletim Gerilimi (kV)',
          yLabel: 'Hat Güç Kaybı (MW)',
          xMin: 20,
          xMax: 400,
          yMin: 0,
          yMax: st.P_plant,
          color: PALETTE.red,
          curveFn: vKv => transmissionLine(st.P_plant, Math.max(10, vKv), st.R_line).loss,
          point: { x: clamp(vLineKv, 20, 400), y: pLossMw }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.11.3.8-dispersiyon — Prizmada Beyaz Işığın Renklere Ayrılması
   * ========================================================================= */
  {
    code: 'FİZ.11.3.8-dispersiyon',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: false,
    title: 'Prizmada Beyaz Işığın Renklere Ayrılması',
    relatedCodes: ['FİZ.11.3.7', 'FİZ.11.3.8'],
    skill: 'Bilimsel Gözlem ve Optik Modelleme',
    outcome: 'Beyaz ışığın cam prizmadan geçerken dalga boyuna bağlı farklı kırılma indisleri nedeniyle renklere ayrıldığını ve ters ikinci bir prizma ile yeniden beyaz ışığa dönüştürülebileceğini analiz eder.',
    context: 'Taç cam, flint cam ve elmas prizmalarda yedi tayf renginin kırılması ve perde üzerindeki dağılımı.',
    steps: [
      'Flint cam önayarında beyaz ışık demetinin prizmada en az kırmızı, en çok mor olacak şekilde renklere ayrılmasını incele.',
      'Prizma malzemesini Taç Cam ve Elmas olarak değiştirerek renk açılımı ve sapma açısındaki farkı karşılaştır.',
      'Ters ikinci prizma seçeneğini açarak ayrılmış renklerin yeniden tek bir beyaz ışık demetinde birleştiğini gözlemle.'
    ],
    misconception: 'Prizmanın beyaz ışığı "boyayarak" renk ürettiği düşünülür. Oysa beyaz ışık zaten tüm görünür renklerin birleşimidir; prizma yalnızca her rengi farklı açıyla kırarak onları birbirinden ayırır ve ikinci bir ters prizma renkleri tekrar beyaz ışığa birleştirebilir.',
    boundary: 'Prizma homojen ve saydamdır; ortam havadır ve yansıma kayıpları ihmal edilerek yalnızca kırılan demetler izlenir.',
    legend: [
      { color: '#f8fafc', label: 'Beyaz Işık Demeti' },
      { color: '#ef4444', label: 'Kırmızı (En Az Sapma)' },
      { color: '#22c55e', label: 'Yeşil (Orta Sapma)' },
      { color: '#8b5cf6', label: 'Mor (En Çok Sapma)' }
    ],
    controls: [
      {
        id: 'material',
        label: 'Prizma Malzemesi',
        type: 'select',
        default: 'flint',
        options: [
          { value: 'crown', label: 'Taç Cam' },
          { value: 'flint', label: 'Flint Cam' },
          { value: 'diamond', label: 'Elmas' }
        ]
      },
      {
        id: 'recombine',
        label: 'Ters İkinci Prizma',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Kapalı' },
          { value: 1, label: 'Açık (Birleştirme)' }
        ]
      },
      { id: 'theta1', label: 'Gelme Açısı', min: 25, max: 75, step: 1, default: 58, unit: '°' },
      { id: 'apex', label: 'Prizma Tepe Açısı', min: 40, max: 70, step: 1, default: 60, unit: '°' }
    ],
    presets: [
      { label: 'Flint Cam', values: { material: 'flint', recombine: 0, theta1: 58, apex: 60 } },
      { label: 'Taç Cam', values: { material: 'crown', recombine: 0, theta1: 48, apex: 60 } },
      { label: 'Elmas Prizma', values: { material: 'diamond', recombine: 0, theta1: 62, apex: 42 } },
      { label: 'İkinci Prizma ile Birleştirme', values: { material: 'flint', recombine: 1, theta1: 58, apex: 60 } }
    ],
    probe: {
      question: 'Beyaz ışık cam prizmadan geçerken mor ışığın kırmızı ışığa göre daha fazla sapmasının temel nedeni nedir?',
      options: [
        'Mor ışık prizmaya daha büyük bir gelme açısıyla ulaşır.',
        'Camın kırılma indisi kısa dalga boylu mor ışık için kırmızı ışıktan daha büyüktür.',
        'Kırmızı ışık prizma içinde hiç kırılmaz.',
        'Mor ışığın havadaki hızı kırmızı ışıktan çok daha küçüktür.'
      ],
      correct: 1,
      explanation: 'Cam ortamında kısa dalga boylu mor ışık daha yavaş ilerler; yani kırılma indisi kırmızı ışıktan büyüktür. Bu nedenle mor ışık her iki yüzeyde daha fazla bükülerek en büyük sapma açısını yapar.'
    },
    init(st) {
      st.hitFrac = 0.56;
      st.srcDist = 2.9;
    },
    onControlChange() {},
    update() {},
    render2D(lab, st) {
      lab.setView(0, 0, 14.4, 'cm', 7.0);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const mat = PRISM_MATERIALS[st.material] || PRISM_MATERIALS.flint;
      const recombine = Number(st.recombine) === 1;

      // Always-dark optical breadboard chamber for vivid luminous spectrum fidelity in both themes
      const frame = lab.drawScienceFrame(-6.8, 3.16, 6.8, -3.12, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();
      drawAtmosphere(ctx, fx, fy, fw, fh, '#02050d', '#070e1e', '#030712', 0.56);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      for (let gx = fx + 22; gx < fx + fw - 12; gx += 28) {
        for (let gy = fy + 22; gy < fy + fh - 12; gy += 28) {
          ctx.beginPath(); ctx.arc(gx, gy, 1.1, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Equilateral optical prism coordinates (preserved physics geometry)
      const apexRad = (st.apex * Math.PI) / 180;
      const th1Rad = (st.theta1 * Math.PI) / 180;
      const p1CenterX = recombine ? -2.15 : -1.35;
      const pH = 3.15;
      const halfBase = pH * Math.tan(apexRad / 2);
      const yTop = 1.52;
      const yBot = yTop - pH;
      const P1Top = { x: p1CenterX, y: yTop };
      const P1BL = { x: p1CenterX - halfBase, y: yBot };
      const P1BR = { x: p1CenterX + halfBase, y: yBot };

      const hitFrac = clamp(st.hitFrac ?? 0.56, 0.22, 0.84);
      const hit1 = {
        x: P1BL.x + (P1Top.x - P1BL.x) * hitFrac,
        y: P1BL.y + (P1Top.y - P1BL.y) * hitFrac
      };
      const inAngle = -apexRad / 2 + th1Rad;
      const inDx = Math.cos(inAngle);
      const inDy = Math.sin(inAngle);
      const maxDistX = inDx > 0.08 ? (hit1.x - (-6.05)) / inDx : 3.4;
      const srcDist = clamp(st.srcDist ?? 2.9, 1.5, Math.min(3.8, Math.max(1.6, maxDistX)));
      const srcX = hit1.x - inDx * srcDist;
      const srcY = hit1.y - inDy * srcDist;
      const screenX = 5.45;

      const p2CenterX = p1CenterX + halfBase * 1.48 + 0.55;
      const P2Bot = { x: p2CenterX, y: yBot - 0.08 };
      const P2TL = { x: p2CenterX - halfBase, y: yTop - 0.08 };
      const P2TR = { x: p2CenterX + halfBase, y: yTop - 0.08 };

      const drawGlassPrism = (A, B, C) => {
        lab.drawGlassPrism(A, B, C, { tint: mat.tintDark, edge: mat.edge, shadow: true });
      };
      drawGlassPrism(P1Top, P1BL, P1BR);
      if (recombine) drawGlassPrism(P2Bot, P2TL, P2TR);

      // Recessed projection screen stand on far right
      const pScrT = lab.toScreen(screenX, 2.38);
      const pScrB = lab.toScreen(screenX, -2.52);
      drawMetalRect(ctx, pScrT.x + 2, pScrT.y, 12, pScrB.y - pScrT.y, { tone: 'steel', dir: 'h', radius: 3 });
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pScrT.x - 4, pScrT.y, 6, pScrB.y - pScrT.y);

      // Volumetric incoming collimated pure-white light beam
      const pSrc = lab.toScreen(srcX, srcY);
      const pH1 = lab.toScreen(hit1.x, hit1.y);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(pSrc.x, pSrc.y); ctx.lineTo(pH1.x, pH1.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.96)'; ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.restore();

      // Trace & glow all 7 Cauchy spectral rays through prism 1 (and inverted prism 2 if recombine enabled)
      const hitScreenYs = [];
      for (const ray of SPECTRAL_RAYS) {
        const res = prismRayDeviation(st.material, ray.lambda, st.theta1, st.apex);
        const insideAng = -apexRad / 2 + res.r1;
        const iDx = Math.cos(insideAng), iDy = Math.sin(insideAng);
        const hit2 = raySegmentIntersect(hit1.x, hit1.y, iDx, iDy, P1Top.x, P1Top.y, P1BR.x, P1BR.y)
          || raySegmentIntersect(hit1.x, hit1.y, iDx, iDy, P1BL.x, P1BL.y, P1BR.x, P1BR.y);
        if (!hit2) continue;
        const pH2 = lab.toScreen(hit2.x, hit2.y);

        const drawSpec = (a, b, col, wCore) => {
          ctx.strokeStyle = rgbaFromHex(col, 0.30);
          ctx.lineWidth = wCore * 3.1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = wCore;
          ctx.stroke();
        };
        drawSpec(pH1, pH2, ray.color, 2.0);

        if (res.tir) {
          const reflAng = Math.PI + apexRad / 2 - res.r2;
          const hitB = raySegmentIntersect(hit2.x, hit2.y, Math.cos(reflAng), Math.sin(reflAng), P1BL.x, P1BL.y, P1BR.x, P1BR.y);
          const endPt = hitB || { x: hit2.x + Math.cos(reflAng) * 2.2, y: hit2.y + Math.sin(reflAng) * 2.2 };
          drawSpec(pH2, lab.toScreen(endPt.x, endPt.y), ray.color, 1.9);
          continue;
        }

        const outAng = inAngle - (res.devDeg * Math.PI) / 180;
        const oDx = Math.cos(outAng), oDy = Math.sin(outAng);
        if (recombine) {
          const h3 = raySegmentIntersect(hit2.x, hit2.y, oDx, oDy, P2TL.x, P2TL.y, P2Bot.x, P2Bot.y);
          if (h3) {
            const pH3 = lab.toScreen(h3.x, h3.y);
            drawSpec(pH2, pH3, ray.color, 2.1);
            const h4 = raySegmentIntersect(h3.x, h3.y, iDx, iDy, P2TR.x, P2TR.y, P2Bot.x, P2Bot.y);
            if (h4) {
              const pH4 = lab.toScreen(h4.x, h4.y);
              drawSpec(pH3, pH4, ray.color, 2.0);
              const tScr = inDx > 0.05 ? (screenX - h4.x) / inDx : 3;
              const pEnd = lab.toScreen(screenX, h4.y + inDy * tScr);
              drawSpec(pH4, pEnd, '#f8fafc', 3.4);
              hitScreenYs.push({ y: pEnd.y, col: '#ffffff' });
              continue;
            }
          }
        }
        const tScr = oDx > 0.05 ? (screenX - hit2.x) / oDx : 4;
        const yScr = clamp(hit2.y + oDy * tScr, -3.2, 3.2);
        const pEnd = lab.toScreen(screenX, yScr);
        drawSpec(pH2, pEnd, ray.color, 2.3);
        if (Math.abs(yScr) <= 2.48) hitScreenYs.push({ y: pEnd.y, col: ray.color });
      }

      // Luminous fluorescence strike spots along the matte projection screen
      for (const hs of hitScreenYs) {
        const sg = ctx.createRadialGradient(pScrT.x - 1, hs.y, 1, pScrT.x - 1, hs.y, 12);
        sg.addColorStop(0, hs.col === '#ffffff' ? '#ffffff' : hs.col);
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(pScrT.x - 1, hs.y, 12, 0, Math.PI * 2); ctx.fill();
      }

      // White-light scatter spark on prism entrance face & aligned laser projector housing
      drawShadedSphere(ctx, pH1.x, pH1.y, 5, '#ffffff', { glow: 0.95 });
      lab.drawLaserHousing(srcX, srcY, inAngle, '#f8fafc', 0.92);

      // Preserved interactive drag handles: move laser entry point & rotate incidence angle
      lab.registerHandle('laser-move', srcX, srcY, (wx, wy) => {
        const fxV = P1Top.x - P1BL.x;
        const fyV = P1Top.y - P1BL.y;
        const rx = wx - P1BL.x;
        const ry = wy - P1BL.y;
        const det = -fxV * inDy + fyV * inDx;
        if (Math.abs(det) > 1e-4) {
          const u = (-rx * inDy + ry * inDx) / det;
          const d = (fxV * ry - fyV * rx) / det;
          st.hitFrac = clamp(u, 0.22, 0.84);
          st.srcDist = clamp(d, 1.5, 3.8);
        }
      }, { radius: 16, color: PALETTE.cyan, hint: 'Lazeri Taşı' });

      const rotX = hit1.x - inDx * (srcDist * 0.48);
      const rotY = hit1.y - inDy * (srcDist * 0.48);
      lab.registerHandle('laser-rotate', rotX, rotY, (wx, wy) => {
        const ang = Math.atan2(hit1.y - wy, hit1.x - wx);
        const newTh1 = ((ang + apexRad / 2) * 180) / Math.PI;
        st.theta1 = Math.round(clamp(newTh1, 25, 75));
      }, { radius: 13, color: PALETTE.amber, hint: 'Açıyı Döndür' });

      // Compact spectroscopic digital readout card in top-right corner
      const redRes = prismRayDeviation(st.material, 656, st.theta1, st.apex);
      const vioRes = prismRayDeviation(st.material, 405, st.theta1, st.apex);
      const spread = !redRes.tir && !vioRes.tir ? (vioRes.devDeg - redRes.devDeg) : null;
      drawDigitalMeter(ctx, fx + fw - 178, fy + 14, 164, 62, {
        title: 'AÇISAL AYRILMA Δδ',
        value: spread !== null ? fmt(spread, 2) + '°' : 'T. Yans.',
        unit: '',
        sub: `n_K=${fmt(redRes.n, 3)} · n_M=${fmt(vioRes.n, 3)}`,
        accent: mat.edge,
        dark: true,
        radius: 9
      });
      drawPill(ctx, fx + 14, fy + 22, `${mat.label} Prizma · Tepe A=${fmt(st.apex, 0)}° · Gelme θ₁=${fmt(st.theta1, 0)}°${recombine ? ' · Çift Prizma' : ''}`, mat.edge, true, { align: 'left', fontSize: 10.1, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
    },
    measure(st) {
      const redRes = prismRayDeviation(st.material, 656, st.theta1, st.apex);
      const yelRes = prismRayDeviation(st.material, 580, st.theta1, st.apex);
      const vioRes = prismRayDeviation(st.material, 405, st.theta1, st.apex);
      const spread = (!redRes.tir && !vioRes.tir) ? (vioRes.devDeg - redRes.devDeg) : NaN;
      const mat = PRISM_MATERIALS[st.material] || PRISM_MATERIALS.flint;

      const yMin = redRes.devDeg != null ? Math.max(0, Math.floor(redRes.devDeg - 6)) : 0;
      const yMax = vioRes.devDeg != null ? Math.ceil(vioRes.devDeg + 6) : 90;

      return {
        metrics: [
          { label: 'Kırmızı Sapma', value: redRes.devDeg != null ? fmt(redRes.devDeg, 2) : 'Tam Yansıma', unit: redRes.devDeg != null ? '°' : '' },
          { label: 'Mor Sapma', value: vioRes.devDeg != null ? fmt(vioRes.devDeg, 2) : 'Tam Yansıma', unit: vioRes.devDeg != null ? '°' : '' },
          { label: 'Açısal Ayrışma', value: Number.isFinite(spread) ? fmt(spread, 2) : '—', unit: Number.isFinite(spread) ? '°' : '' },
          { label: 'Malzeme', value: mat.label, unit: '' }
        ],
        headers: ['Malzeme', 'Gelme (°)', 'Tepe (°)', 'Kırmızı Sapma (°)', 'Mor Sapma (°)', 'Ayrışma (°)'],
        row: [
          mat.label,
          fmt(st.theta1, 0),
          fmt(st.apex, 0),
          redRes.devDeg != null ? fmt(redRes.devDeg, 2) : 'TY',
          vioRes.devDeg != null ? fmt(vioRes.devDeg, 2) : 'TY',
          Number.isFinite(spread) ? fmt(spread, 2) : '—'
        ],
        plot: {
          title: 'Sapma Açısı – Dalga Boyu',
          xLabel: 'Dalga Boyu (nm)',
          yLabel: 'Sapma Açısı (°)',
          xMin: 400,
          xMax: 700,
          yMin,
          yMax,
          color: PALETTE.violet,
          curveFn: (lam) => {
            const r = prismRayDeviation(st.material, lam, st.theta1, st.apex);
            return r.devDeg != null ? r.devDeg : NaN;
          },
          point: yelRes.devDeg != null ? { x: 580, y: yelRes.devDeg } : null
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.11.3.10-goz — Göz Kusurları ve Merceklerle Düzeltme
   * ========================================================================= */
  {
    code: 'FİZ.11.3.10-goz',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Göz Kusurları ve Merceklerle Düzeltme',
    relatedCodes: ['FİZ.11.3.9', 'FİZ.11.3.4'],
    skill: 'FBAB11 • Bilimsel Muhakeme ve Problem Çözme',
    outcome: 'Miyop ve hipermetrop göz kusurlarında ışınların retinaya göre nerede odaklandığını analiz eder; uygun ıraksak (kalın kenarlı) veya yakınsak (ince kenarlı) gözlük merceği seçerek görüntüyü retina üzerine odaklar.',
    context: 'İnsan gözünün anatomik kesitinde kornea, göz merceği, retina ve düzeltici gözlük merceğinin ışın yolu.',
    steps: [
      'Tahmin Et: Miyop ve hipermetrop gözlerde görüntü retinanın neresinde oluşur ve bunu düzeltmek için hangi tür mercek gerekir?',
      'Gözle: Göz durumlarını sırayla seçip cisim uzaklığını ve gözlük merceği gücünü ayarlayarak görüntüyü retina üzerine odakla.',
      'Açıkla: Yakınsak ve ıraksak gözlük merceklerinin temel görevinin büyütme değil odak düzlemini retinaya taşımak olduğunu açıkla.'
    ],
    misconception: 'Gözlük merceklerinin görüntüyü sadece büyütüp küçülttüğü düşünülür. Asıl işlevleri gelen ışınların yakınsama açısını değiştirerek göz merceğinin odak noktasını tam olarak retina tabakasının üzerine taşımaktır.',
    boundary: 'Göz merceği ince mercek modeliyle temsil edilir; astigmatizma ve küresel sapma ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Işık Işınları' },
      { color: PALETTE.cyan, label: 'Kalın Kenarlı (Iraksak)' },
      { color: PALETTE.emerald, label: 'İnce Kenarlı (Yakınsak)' },
      { color: PALETTE.red, label: 'Retina Tabakası' }
    ],
    controls: [
      {
        id: 'eyeType',
        label: 'Göz Durumu',
        type: 'select',
        default: 'myopia',
        options: [
          { value: 'normal', label: 'Normal Göz' },
          { value: 'myopia', label: 'Miyop (Uzağı Görememe)' },
          { value: 'hyperopia', label: 'Hipermetrop (Yakını Görememe)' }
        ]
      },
      { id: 'objDist', label: 'Cisim Uzaklığı', min: 0.25, max: 6.0, step: 0.25, default: 4.0, unit: 'm' },
      { id: 'diopter', label: 'Gözlük Merceği Gücü', min: -6.0, max: 6.0, step: 0.25, default: 0.0, unit: 'D' }
    ],
    presets: [
      { label: 'Miyop', values: { eyeType: 'myopia', objDist: 4.0, diopter: 0.0 } },
      { label: 'Miyop + Kalın Kenarlı Mercek', values: { eyeType: 'myopia', objDist: 4.0, diopter: -2.75 } },
      { label: 'Hipermetrop', values: { eyeType: 'hyperopia', objDist: 1.0, diopter: 0.0 } },
      { label: 'Hipermetrop + İnce Kenarlı Mercek', values: { eyeType: 'hyperopia', objDist: 1.0, diopter: 3.5 } },
      { label: 'Normal Göz', values: { eyeType: 'normal', objDist: 4.0, diopter: 0.0 } }
    ],
    probe: {
      question: 'Miyop bir gözde uzaktaki cisimlerin görüntüsü retinanın önünde oluşmaktadır. Bu kusuru düzeltmek için gözün önüne hangi tür mercek yerleştirilmelidir?',
      options: [
        'Işınları biraz dağıtan kalın kenarlı (ıraksak) mercek',
        'Işınları daha erken toplayan ince kenarlı (yakınsak) mercek',
        'Düzlem ayna',
        'Kırılma özelliği olmayan düz cam'
      ],
      correct: 0,
      explanation: 'Miyop gözde ışınlar retinaya ulaşmadan erken odaklanır. Göz önüne konulan kalın kenarlı (ıraksak) mercek ışınları hafifçe açarak odak noktasının geriye, tam retina üzerine kaymasını sağlar.'
    },
    init(st) { st.pulseT = 0; },
    onControlChange() {},
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, st) {
      lab.setView(0, 0, 14.0, 'cm', 6.8);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const opt = calcEyeOptics(st.eyeType, st.objDist, st.diopter);
      const isSharp = Math.abs(opt.offsetMm) <= 0.18;

      // Göz küresi geometrisi (miyopta hafif uzun, hipermetropta hafif kısa)
      const eyeCenterX = 1.9;
      const eyeRX = st.eyeType === 'myopia' ? 2.45 : st.eyeType === 'hyperopia' ? 2.05 : 2.25;
      const eyeRY = 2.05;
      const lensX = eyeCenterX - eyeRX + 0.52; // Göz merceği x konumu
      const retinaX = eyeCenterX + eyeRX - 0.14; // Retina arka yüzeyi
      const glassX = lensX - 1.55; // Gözlük merceği konumu

      // Odak noktasının görsel x konumu (mm sapması görsel ölçeğe çevrilir)
      const axialSpan = retinaX - lensX;
      const focusX = clamp(retinaX + (opt.offsetMm / opt.sRetMm) * axialSpan * 1.35, lensX + 0.55, retinaX + 1.85);

      // The signed displacement scale uses the same retinal datum as the rays.
      const datumY = -2.67;
      const offsetScale = axialSpan * 1.35 / opt.sRetMm;
      const datum = lab.toScreen(retinaX, datumY);
      const scaleLeft = lab.toScreen(retinaX - 3 * offsetScale, datumY);
      const scaleRight = lab.toScreen(retinaX + 3 * offsetScale, datumY);
      ctx.save();
      ctx.strokeStyle = '#8cb0b4';
      ctx.fillStyle = dark ? '#cde1dd' : '#2f5561';
      ctx.textAlign = 'center';
      ctx.font = '600 10px system-ui';
      ctx.beginPath();
      ctx.moveTo(scaleLeft.x, datum.y);
      ctx.lineTo(scaleRight.x, datum.y);
      for (let i = -3; i <= 3; i++) {
        const p = lab.toScreen(retinaX + i * offsetScale, datumY);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + (i === 0 ? 9 : 5));
        if (i === 0) {
          ctx.fillText('Retina', p.x, p.y + 32);
        } else if (lab.width >= 760 || i % 2 === 0) {
          ctx.fillText(`${i > 0 ? '+' : ''}${i}`, p.x, p.y + 18);
        }
      }
      ctx.stroke();
      const pointer = lab.toScreen(focusX, datumY);
      ctx.fillStyle = isSharp ? '#67ddb6' : '#ffb477';
      ctx.beginPath();
      ctx.moveTo(pointer.x, pointer.y + 2);
      ctx.lineTo(pointer.x - 5, pointer.y - 7);
      ctx.lineTo(pointer.x + 5, pointer.y - 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const pEyeC = lab.toScreen(eyeCenterX, 0);
      const rxPx = eyeRX * lab.scale;
      const ryPx = eyeRY * lab.scale;

      // Optik eksen (kesikli)
      const pAxisL = lab.toScreen(-6.2, 0);
      const pAxisR = lab.toScreen(6.2, 0);
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.32)' : 'rgba(71,85,105,0.30)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pAxisL.x, pAxisL.y);
      ctx.lineTo(pAxisR.x, pAxisR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Göz küresi arka gölgesi
      ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.12)';
      ctx.beginPath();
      ctx.ellipse(pEyeC.x + 3, pEyeC.y + 8, Math.max(10, rxPx * 0.99), Math.max(10, ryPx * 0.98), 0, 0, Math.PI * 2);
      ctx.fill();

      // Miyelinli optik sinir demeti çıkışı (arka alt, merkezi arter damarlı)
      const pNerve = lab.toScreen(eyeCenterX + eyeRX - 0.14, -0.44);
      const nerveGrad = ctx.createLinearGradient(pNerve.x, pNerve.y - 16, pNerve.x, pNerve.y + 22);
      nerveGrad.addColorStop(0, '#fecdd3');
      nerveGrad.addColorStop(0.45, '#f59e0b');
      nerveGrad.addColorStop(1, '#9f1239');
      ctx.fillStyle = nerveGrad;
      ctx.strokeStyle = dark ? '#e2e8f0' : '#475569';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pNerve.x - 2, pNerve.y - 15);
      ctx.quadraticCurveTo(pNerve.x + 22, pNerve.y - 10, pNerve.x + 48, pNerve.y + 1);
      ctx.lineTo(pNerve.x + 44, pNerve.y + 24);
      ctx.quadraticCurveTo(pNerve.x + 19, pNerve.y + 15, pNerve.x - 2, pNerve.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1;
      for (const dy of [-5, 1, 7]) {
        ctx.beginPath();
        ctx.moveTo(pNerve.x + 2, pNerve.y + dy);
        ctx.quadraticCurveTo(pNerve.x + 20, pNerve.y + dy + 4, pNerve.x + 43, pNerve.y + dy + 11);
        ctx.stroke();
      }
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pNerve.x, pNerve.y);
      ctx.quadraticCurveTo(pNerve.x + 21, pNerve.y + 5, pNerve.x + 44, pNerve.y + 12);
      ctx.stroke();

      // Dış fibröz Sklera tabakası (kalın sedefli kapsül)
      const scleraGrad = ctx.createRadialGradient(pEyeC.x - rxPx * 0.28, pEyeC.y - ryPx * 0.32, 8, pEyeC.x, pEyeC.y, Math.max(12, rxPx * 1.06));
      scleraGrad.addColorStop(0, dark ? '#cbd5e1' : '#f8fafc');
      scleraGrad.addColorStop(0.75, dark ? '#64748b' : '#cbd5e1');
      scleraGrad.addColorStop(1, dark ? '#334155' : '#64748b');
      ctx.fillStyle = scleraGrad;
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(pEyeC.x, pEyeC.y, rxPx, ryPx, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Damar tabaka (Koroit — koyu bordo)
      ctx.fillStyle = dark ? '#4c0519' : '#881337';
      ctx.beginPath();
      ctx.ellipse(pEyeC.x, pEyeC.y, Math.max(4, rxPx - 6), Math.max(4, ryPx - 6), 0, 0, Math.PI * 2);
      ctx.fill();

      // Saydam camsı cisim (Vitreus boşluğu — derinlik gradyanlı)
      const vitRX = Math.max(4, rxPx - 11.5);
      const vitRY = Math.max(4, ryPx - 11.5);
      const vitGrad = ctx.createRadialGradient(pEyeC.x - vitRX * 0.22, pEyeC.y - vitRY * 0.14, 6, pEyeC.x, pEyeC.y, vitRX);
      if (dark) {
        vitGrad.addColorStop(0, '#1e3a52');
        vitGrad.addColorStop(0.58, '#102033');
        vitGrad.addColorStop(1, '#26101b');
      } else {
        vitGrad.addColorStop(0, '#f0f9ff');
        vitGrad.addColorStop(0.65, '#e0f2fe');
        vitGrad.addColorStop(1, '#ffe4e6');
      }
      ctx.fillStyle = vitGrad;
      ctx.beginPath();
      ctx.ellipse(pEyeC.x, pEyeC.y, vitRX, vitRY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ağ tabaka (Retina — sıcak turuncu-kırmızı iç yay) + ince dallanan retina kılcal damarları
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(pEyeC.x, pEyeC.y, vitRX + 1.4, vitRY + 1.4, 0, -Math.PI * 0.56, Math.PI * 0.56);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.42)';
      ctx.lineWidth = 1.0;
      studioArt.retina(ctx,pEyeC,vitRX,vitRY);
      ctx.save();
      ctx.beginPath();ctx.ellipse(pEyeC.x,pEyeC.y,vitRX,vitRY,0,0,Math.PI*2);ctx.clip();
      studioArt.surface(ctx,'tissue',pEyeC.x-vitRX,pEyeC.y-vitRY,vitRX*2,vitRY*2,.12);
      ctx.restore();
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(pNerve.x - 9, pNerve.y);
        ctx.quadraticCurveTo(pEyeC.x + vitRX * 0.72, pEyeC.y + sgn * vitRY * 0.42, pEyeC.x + vitRX * 0.25, pEyeC.y + sgn * vitRY * 0.86);
        ctx.stroke();
      }

      // Kör nokta (optik disk) & parlak Sarı Benek (Fovea) çukuru
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(pNerve.x - 9, pNerve.y, 2.8, 7.5, 0.22, 0, Math.PI * 2);
      ctx.fill();
      const pFovea = lab.toScreen(retinaX, 0);
      const fovGlow = ctx.createRadialGradient(pFovea.x, pFovea.y, 1, pFovea.x, pFovea.y, 12);
      fovGlow.addColorStop(0, 'rgba(253, 224, 71, 0.88)');
      fovGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = fovGlow;
      ctx.beginPath(); ctx.arc(pFovea.x, pFovea.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(pFovea.x, pFovea.y, 4.5, 0, Math.PI * 2); ctx.fill();

      // Ön kornea kubbesi + aköz hümör odacığı (çift cidarlı kırıcı kubbe ve Fresnel parlaması)
      const pCorn = lab.toScreen(eyeCenterX - eyeRX + 0.16, 0);
      const cornR = Math.max(10, ryPx * 0.60);
      const aqGrad = ctx.createRadialGradient(pCorn.x + 2, pCorn.y, 2, pCorn.x + 12, pCorn.y, cornR);
      aqGrad.addColorStop(0, dark ? 'rgba(186, 230, 253, 0.34)' : 'rgba(125, 211, 252, 0.34)');
      aqGrad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
      ctx.fillStyle = aqGrad;
      ctx.beginPath();
      ctx.arc(pCorn.x + 13, pCorn.y, cornR, Math.PI * 0.62, Math.PI * 1.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = dark ? '#7dd3fc' : '#0284c7';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(pCorn.x + 13, pCorn.y, cornR, Math.PI * 0.64, Math.PI * 1.36);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pCorn.x + 13, pCorn.y, cornR - 1.5, Math.PI * 1.06, Math.PI * 1.29);
      ctx.stroke();

      // Kirpiksi cisimler (silier kaslar) ve göz merceğini asan mercek bağları (zonül lifleri)
      const pLens = lab.toScreen(lensX, 0);
      const acc = clamp(1 / Math.max(0.25, st.objDist), 0.15, 2.5);
      const lensH = ryPx * 0.46;
      const lensW = clamp(11 + acc * 2.6 + (st.eyeType === 'myopia' ? 1.8 : st.eyeType === 'hyperopia' ? -1.4 : 0), 9.5, 20);
      for (const sgn of [-1, 1]) {
        const baseY = pLens.y + sgn * vitRY * 0.72;
        const tipY = pLens.y + sgn * (lensH + 10);
        ctx.fillStyle = dark ? '#9d174d' : '#be185d';
        ctx.beginPath();
        ctx.moveTo(pLens.x - 8, baseY);
        ctx.quadraticCurveTo(pLens.x + 1, tipY, pLens.x + 10, baseY + sgn * 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.56)' : 'rgba(71, 85, 105, 0.55)';
        ctx.lineWidth = 0.9;
        for (const dx of [-5, -1.5, 2, 5.5]) {
          ctx.beginPath();
          ctx.moveTo(pLens.x + dx * 1.2, tipY - sgn * 2);
          ctx.lineTo(pLens.x + dx * 0.55, pLens.y + sgn * (lensH - 1));
          ctx.stroke();
        }
      }

      // Çok katmanlı kristal göz merceği (yakın nesneye uyumda bombeliği artar)
      const eyeLensGrad = ctx.createLinearGradient(pLens.x - lensW, pLens.y - lensH, pLens.x + lensW, pLens.y + lensH);
      eyeLensGrad.addColorStop(0, dark ? 'rgba(224, 242, 254, 0.62)' : 'rgba(186, 230, 253, 0.65)');
      eyeLensGrad.addColorStop(0.5, dark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(56, 189, 248, 0.24)');
      eyeLensGrad.addColorStop(1, dark ? 'rgba(125, 211, 252, 0.48)' : 'rgba(14, 165, 233, 0.40)');
      ctx.fillStyle = eyeLensGrad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(pLens.x, pLens.y - lensH);
      ctx.quadraticCurveTo(pLens.x + lensW, pLens.y, pLens.x, pLens.y + lensH);
      ctx.quadraticCurveTo(pLens.x - lensW, pLens.y, pLens.x, pLens.y - lensH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pLens.x, pLens.y - lensH * 0.72);
      ctx.quadraticCurveTo(pLens.x + lensW * 0.56, pLens.y, pLens.x, pLens.y + lensH * 0.72);
      ctx.quadraticCurveTo(pLens.x - lensW * 0.56, pLens.y, pLens.x, pLens.y - lensH * 0.72);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pLens.x - 2, pLens.y - lensH * 0.65);
      ctx.quadraticCurveTo(pLens.x - lensW * 0.48, pLens.y - lensH * 0.22, pLens.x - lensW * 0.30, pLens.y + lensH * 0.14);
      ctx.stroke();

      // Pigmentli çizgili iris halkaları (göz bebeği kenarlı)
      const irisX = pLens.x - lensW * 0.58 - 6;
      for (const sgn of [-1, 1]) {
        const yOut = pLens.y + sgn * vitRY * 0.70;
        const yIn = pLens.y + sgn * lensH * 0.62;
        const irisG = ctx.createLinearGradient(irisX - 4, yOut, irisX + 4, yIn);
        irisG.addColorStop(0, dark ? '#0369a1' : '#075985');
        irisG.addColorStop(0.55, '#0ea5e9');
        irisG.addColorStop(1, '#38bdf8');
        ctx.strokeStyle = irisG;
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(irisX, yOut);
        ctx.lineTo(irisX + 2, yIn);
        ctx.stroke();
      }

      // Gözlük merceği (st.diopter < 0: kalın kenarlı, > 0: ince kenarlı)
      const pGlass = lab.toScreen(glassX, 0);
      const gH = ryPx * 0.74;
      if (Math.abs(st.diopter) < 0.05) {
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.38)' : 'rgba(100,116,139,0.38)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pGlass.x, pGlass.y - gH);
        ctx.lineTo(pGlass.x, pGlass.y + gH);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (st.diopter < 0) {
        // Kalın kenarlı (ıraksak) mercek
        const bulge = clamp(Math.abs(st.diopter) * 2.2, 4, 12);
        const edgeW = 11;
        const gGrad = ctx.createLinearGradient(pGlass.x - edgeW, pGlass.y - gH, pGlass.x + edgeW, pGlass.y + gH);
        gGrad.addColorStop(0, 'rgba(103, 232, 249, 0.38)');
        gGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.18)');
        gGrad.addColorStop(1, 'rgba(6, 182, 212, 0.34)');
        ctx.fillStyle = gGrad;
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pGlass.x - edgeW, pGlass.y - gH);
        ctx.lineTo(pGlass.x + edgeW, pGlass.y - gH);
        ctx.quadraticCurveTo(pGlass.x + edgeW - bulge, pGlass.y, pGlass.x + edgeW, pGlass.y + gH);
        ctx.lineTo(pGlass.x - edgeW, pGlass.y + gH);
        ctx.quadraticCurveTo(pGlass.x - edgeW + bulge, pGlass.y, pGlass.x - edgeW, pGlass.y - gH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // İnce kenarlı (yakınsak) mercek
        const bulge = clamp(st.diopter * 2.8, 6, 16);
        const gGrad = ctx.createLinearGradient(pGlass.x - bulge, pGlass.y - gH, pGlass.x + bulge, pGlass.y + gH);
        gGrad.addColorStop(0, 'rgba(110, 231, 183, 0.40)');
        gGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.18)');
        gGrad.addColorStop(1, 'rgba(16, 185, 129, 0.34)');
        ctx.fillStyle = gGrad;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pGlass.x, pGlass.y - gH);
        ctx.quadraticCurveTo(pGlass.x + bulge, pGlass.y, pGlass.x, pGlass.y + gH);
        ctx.quadraticCurveTo(pGlass.x - bulge, pGlass.y, pGlass.x, pGlass.y - gH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Işık ışınları (fotogerçekçi lab.drawLightRay ile soldan gelen 5 ışın -> gözlük -> göz merceği -> odak noktası)
      const rayOffsets = [-0.95, -0.48, 0, 0.48, 0.95];
      const srcVisX = -5.6;
      const objDiv = clamp(0.18 / Math.max(0.25, st.objDist), 0.02, 0.42);
      const glassBend = st.diopter * 0.032; // pozitif: yakınsar, negatif: ıraksar
      const rayColor = dark ? (isSharp ? '#fbbf24' : '#f59e0b') : (isSharp ? '#d97706' : '#ea580c');

      for (const yAtGlass of rayOffsets) {
        const ySrc = yAtGlass * (1 - objDiv);
        const yAtEye = clamp(yAtGlass * (1 - glassBend), -1.15, 1.15);
        const w = yAtGlass === 0 ? 1.8 : 2.1;
        const showChevron = yAtGlass === 0 || Math.abs(yAtGlass) > 0.9;

        // Cisim -> Gözlük merceği
        lab.drawLightRay(srcVisX, ySrc, glassX, yAtGlass, {
          color: rayColor,
          width: w,
          chevron: showChevron
        });
        // Gözlük merceği -> Göz merceği
        lab.drawLightRay(glassX, yAtGlass, lensX, yAtEye, {
          color: rayColor,
          width: w,
          chevron: false
        });

        // Göz merceği -> Odak / Retina
        if (focusX <= retinaX) {
          lab.drawLightRay(lensX, yAtEye, focusX, 0, {
            color: rayColor,
            width: w,
            chevron: false
          });
          if (focusX < retinaX - 0.02) {
            const slope = (0 - yAtEye) / Math.max(0.1, focusX - lensX);
            const yAtRet = slope * (retinaX - focusX);
            lab.drawLightRay(focusX, 0, retinaX, yAtRet, {
              color: rayColor,
              width: w * 0.9,
              chevron: false
            });
          }
        } else {
          const slope = (0 - yAtEye) / Math.max(0.1, focusX - lensX);
          const yAtRet = yAtEye + slope * (retinaX - lensX);
          lab.drawLightRay(lensX, yAtEye, retinaX, yAtRet, {
            color: rayColor,
            width: w,
            chevron: false
          });
          // Odak retinanın arkasındaysa retina sonrası kesikli uzantı
          lab.drawLightRay(retinaX, yAtRet, focusX, 0, {
            color: rayColor,
            width: 1.6,
            dashed: true,
            chevron: false
          });
        }
      }

      // Bulanıklık diski (odak retina dışındaysa retina üzerindeki ışık saçılma yüksekliği)
      if (!isSharp) {
        const slopeTop = (0 - 0.95 * (1 - glassBend)) / Math.max(0.12, focusX - lensX);
        const blurHalfPx = clamp(Math.abs(slopeTop * (retinaX - focusX)) * lab.scale, 3, ryPx * 0.48);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pFovea.x, pFovea.y - blurHalfPx);
        ctx.lineTo(pFovea.x, pFovea.y + blurHalfPx);
        ctx.stroke();
      }

      // Odak noktası vurgusu
      const pFocusPt = lab.toScreen(focusX, 0);
      lab.drawParticleSphere(pFocusPt.x, pFocusPt.y, 5.8, isSharp ? PALETTE.emerald : PALETTE.red, {
        screenCoords: true, glow: true, glowScale: 2.4, ringColor: '#ffffff', ringWidth: 1.8
      });

      // Küçük "Retina Görüntüsü (Ters)" keskinlik önizleme rozeti
      const pBoxTL = lab.toScreen(-6.5, -1.52);
      const pBoxBR = lab.toScreen(-4.15, -3.02);
      const bw = pBoxBR.x - pBoxTL.x;
      const bh = pBoxBR.y - pBoxTL.y;
      if (bw > 68 && bh > 42) {
        lab.drawScienceFrame(-6.5, -1.52, -4.15, -3.02, { deep: true, accent: isSharp ? PALETTE.emerald : PALETTE.amber, radius: 8 });
        ctx.fillStyle = dark ? '#94a3b8' : '#475569';
        ctx.font = '700 8.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Retinada Görüntü (Ters)', pBoxTL.x + bw * 0.5, pBoxTL.y + 6);
        const cxE = pBoxTL.x + bw * 0.5;
        const cyE = pBoxTL.y + bh * 0.62;
        const blurSpread = isSharp ? 0 : clamp(Math.abs(opt.offsetMm) * 2.1, 1.4, 7.5);
        ctx.save();
        ctx.translate(cxE, cyE);
        ctx.rotate(Math.PI); // Gerçek ters görüntü
        ctx.font = `800 ${clamp(bh * 0.44, 14, 24)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (blurSpread > 0.2) {
          ctx.fillStyle = isSharp ? PALETTE.emerald : (dark ? '#fbbf24' : '#d97706');
          ctx.globalAlpha = 0.20;
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            ctx.fillText('E', Math.cos(a) * blurSpread, Math.sin(a) * blurSpread);
          }
          ctx.fillStyle = dark ? '#fbbf24' : '#b45309';
          ctx.globalAlpha = 0.65;
          ctx.fillText('E', 0, 0);
        } else {
          ctx.fillStyle = dark ? '#34d399' : '#047857';
          ctx.fillText('E', 0, 0);
        }
        ctx.restore();
      }

      // Etiketler
      const focusStatus = isSharp
        ? 'Net Görüş! Odak Tam Retina Üzerinde'
        : opt.offsetMm < 0
          ? `Bulanık · Odak Retinanın ${fmt(Math.abs(opt.offsetMm), 2)} mm Önünde`
          : `Bulanık · Odak Retinanın ${fmt(opt.offsetMm, 2)} mm Arkasında`;

      lab.queueLabel(focusStatus, 0.2, 2.75, { color: isSharp ? PALETTE.emerald : PALETTE.red });
      lab.queueLabel(
        Math.abs(st.diopter) < 0.05
          ? 'Gözlük Yok'
          : st.diopter < 0
            ? `Kalın Kenarlı (${fmt(st.diopter, 2)} D)`
            : `İnce Kenarlı (+${fmt(st.diopter, 2)} D)`,
        glassX,
        -2.35,
        { color: st.diopter < 0 ? PALETTE.cyan : st.diopter > 0 ? PALETTE.emerald : PALETTE.slate }
      );
      lab.queueLabel('Göz Merceği', lensX, 2.25, { color: '#38bdf8' });
      lab.queueLabel('Retina', retinaX + 0.55, 1.55, { color: PALETTE.red });

      ctx.restore();
      lab.registerScrubHandle(
        'eye_diopter',
        0.2,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.diopter;
          st.diopter = clamp(Math.round((base - dyPx / 18) * 4) / 4, -6, 6);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'y', hint: '↕ Diyoptri (D)', getValue: () => st.diopter }
      );
      lab.registerScrubHandle(
        'eye_obj',
        -4.2,
        0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.objDist;
          st.objDist = clamp(Math.round((base - dxPx / 28) * 4) / 4, 0.25, 6);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Cisim uzaklığı (m)', getValue: () => st.objDist }
      );
    },
    measure(st) {
      const opt = calcEyeOptics(st.eyeType, st.objDist, st.diopter);
      const isSharp = Math.abs(opt.offsetMm) <= 0.18;
      const lensKind = Math.abs(st.diopter) < 0.05
        ? 'Gözlüksüz'
        : st.diopter < 0 ? 'Kalın Kenarlı' : 'İnce Kenarlı';
      const status = isSharp
        ? 'Net (Retina)'
        : opt.offsetMm < 0 ? 'Retina Önü' : 'Retina Arkası';
      const eyeLabel = st.eyeType === 'myopia' ? 'Miyop' : st.eyeType === 'hyperopia' ? 'Hipermetrop' : 'Normal';

      const neededLens = Math.abs(opt.idealDiopter) < 0.05
        ? 'Gerekmez'
        : opt.idealDiopter < 0 ? 'Kalın Kenarlı' : 'İnce Kenarlı';

      return {
        metrics: [
          { label: 'Odak Konumu', value: status, unit: '' },
          { label: 'Kullanılan Mercek', value: lensKind, unit: '' },
          { label: 'Gerekli Mercek', value: neededLens, unit: '' },
          { label: 'Odak Sapması', value: fmt(opt.offsetMm, 2), unit: 'mm' }
        ],
        headers: ['Göz', 'Uzaklık (m)', 'Mercek', 'Sapma (mm)', 'Odak Konumu'],
        row: [eyeLabel, fmt(st.objDist, 2), lensKind, fmt(opt.offsetMm, 2), status],
        plot: {
          title: 'Retina Odak Sapması – Diyoptri',
          xLabel: 'Gözlük Merceği Gücü (Diyoptri)',
          yLabel: 'Retina Odak Sapması (mm)',
          xMin: -6,
          xMax: 6,
          yMin: -3,
          yMax: 3,
          color: isSharp ? PALETTE.emerald : PALETTE.cyan,
          curveFn: (dVal) => clamp(calcEyeOptics(st.eyeType, st.objDist, dVal).offsetMm, -3, 3),
          point: { x: st.diopter, y: clamp(opt.offsetMm, -3, 3) }
        }
      };
    }
  }
];
