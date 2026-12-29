import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 11. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.11.1.3-destek : Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma
 *  - FİZ.11.1.4-destek : Tek Cisimde Newton Yasaları ve Yatay Sürtünme
 *  - FİZ.11.3.4-destek : Hazır Modelde Küresel Ayna ve Mercek Görüntüsü
 */
import { clamp, fmt, solveHorizontalPull } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawGlassSlab,
  drawMetalRect,
  drawOpticalRail,
  drawPill,
  drawShadedSphere,
  drawStagePill,
  drawStatusLED,
  drawStudioBoard,
  drawWoodBox,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const FONT_UI = '"Outfit", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

function richText(ctx, text, x, y, font, color, align = 'center', baseline = 'middle', maxW = Infinity) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  drawRichCtxText(ctx, String(text), x, y, maxW);
  ctx.restore();
}

function drawMidArrow(ctx, x1, y1, x2, y2, color, frac = 0.52, size = 6.2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.hypot(dx, dy) < 16) return;
  const mx = x1 + dx * frac;
  const my = y1 + dy * frac;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(mx + Math.cos(ang) * size * 0.55, my + Math.sin(ang) * size * 0.55);
  ctx.lineTo(mx - Math.cos(ang - 0.48) * size, my - Math.sin(ang - 0.48) * size);
  ctx.lineTo(mx - Math.cos(ang + 0.48) * size, my - Math.sin(ang + 0.48) * size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const SPECIAL_ANGLES = {
  '30': { deg: 30, cos: Math.sqrt(3) / 2, sin: 0.5, tri: '30°–60°–90°' },
  '37': { deg: 37, cos: 0.8, sin: 0.6, tri: '3–4–5 Özel Üçgeni' },
  '45': { deg: 45, cos: Math.SQRT1_2, sin: Math.SQRT1_2, tri: '45°–45°–90°' },
  '53': { deg: 53, cos: 0.6, sin: 0.8, tri: '3–4–5 Özel Üçgeni' },
  '60': { deg: 60, cos: 0.5, sin: Math.sqrt(3) / 2, tri: '30°–60°–90°' }
};

const OPTIC_ZONES = {
  '3': { k: 3.0, label: 'Merkezin dışı', desc: 'Gerçek · Ters · Küçük' },
  '2': { k: 2.0, label: 'Merkezde', desc: 'Gerçek · Ters · Eşit boyda' },
  '1.5': { k: 1.5, label: 'Odak–Merkez arası', desc: 'Gerçek · Ters · Büyük' },
  '0.6': { k: 0.6, label: 'Odak içi', desc: 'Sanal · Düz · Büyük' }
};

export function opticalPosition(st) {
  const base = OPTIC_ZONES[st.zone] || OPTIC_ZONES['3'];
  // The offered zones and ±0.3 f fine adjustment never reach the focal point.
  const k = base.k + clamp(Number(st.dShift ?? 0), -0.3, 0.3);
  const z = OPTIC_ZONES[k > 2 ? '3' : k === 2 ? '2' : k > 1 ? '1.5' : '0.6'];
  return { k, z, focal: clamp(st.focal ?? 15, 10, 25) };
}

export const GRADE11_SUPPORT_SIMS = [
  /* =========================================================================
     FİZ.11.1.3-destek : Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma
     ========================================================================= */
  {
    code: 'FİZ.11.1.3-destek',
    outcomeCode: 'FİZ.11.1.3',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 11.1 Kuvvet ve Hareket — Destekleme: Yalnızca tek vektör ve özel üçgen açıları (30°, 37°, 45°, 53°, 60°)',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Vektörü Bileşenlerine Ayırma',
    formula: 'F_x = F · cosα  (komşu) ,  F_y = F · sinα  (karşı)',
    skill: 'FBAB10 • Tek Vektörü Özel Açılarla Dik Bileşenlerine Ayırma',
    outcome: 'İki boyutta sabit ivmeli hareket ve dinamik sorularına hazırlık olarak tek bir vektörü 30°, 37°, 45°, 53° ve 60° özel üçgen oranlarıyla x ve y bileşenlerine ayırır.',
    context: 'İki boyutlu fizik problemlerinin ilk adımı, eğik bir hız veya kuvvet vektörünü özel dik üçgenlerle yatay ve düşey parçalara ayırmaktır.',
    guide: [
      'Açıya KOMŞU olan yatay kenar her zaman cosα ile çarpılır: F_x = F · cosα.',
      'Açının KARŞISINDA olan düşey kenar her zaman sinα ile çarpılır: F_y = F · sinα.',
      'Sağlamasını Pisagor ile yapabilirsiniz: F_x² + F_y² = F².'
    ],
    steps: [
      'Tahmin Et: Kuvvet 10 N ve açı 37° iken hangi bileşenin daha büyük olmasını bekliyorsun?',
      'Gözle: Açıyı 53° yap. İki açı için yatay ve düşey bileşenleri kaydet.',
      'Açıkla: Aynı deneyi 45° ile tekrarla. Ölçümlerin açıyla bileşenler arasında nasıl bir ilişki gösteriyor?'
    ],
    misconception: 'sin ve cos oranlarını karıştırmak (ör. 37°’de komşu kenara 0,6 yazmak) veya F_x + F_y toplamının F’ye eşit olmasını beklemek.',
    boundary: 'Açı yatay eksenden ölçülür. Özel açılarda bileşenler yuvarlanmış değerlerle gösterilir.',
    legend: [
      { color: '#ef4444', label: 'Ana vektör (F⃗)' },
      { color: '#0ea5e9', label: 'Yatay bileşen' },
      { color: '#22c55e', label: 'Düşey bileşen' }
    ],
    controls: [
      {
        id: 'angKey',
        type: 'select',
        label: 'Özel açı',
        default: '37',
        options: [
          { value: '30', label: '30°' },
          { value: '37', label: '37° (3–4–5 üçgeni)' },
          { value: '45', label: '45°' },
          { value: '53', label: '53° (3–4–5 üçgeni)' },
          { value: '60', label: '60°' }
        ]
      },
      { id: 'mag', label: 'Vektör büyüklüğü', min: 5, max: 50, step: 5, default: 25, unit: 'N' }
    ],
    presets: [
      { label: '37° · 10 N', values: { angKey: '37', mag: 10 } },
      { label: '53° · 25 N', values: { angKey: '53', mag: 25 } },
      { label: '30° · 20 N', values: { angKey: '30', mag: 20 } },
      { label: '45° · 20 N', values: { angKey: '45', mag: 20 } }
    ],
    probe: {
      question: 'Yatayla 53° açı yapan 25 N büyüklüğündeki kuvvetin yatay (F_x) ve düşey (F_y) bileşenleri kaç newtondur?',
      options: ['20 N ve 15 N', '15 N ve 20 N', '12,5 N ve 12,5 N', '10 N ve 15 N'],
      correct: 1,
      explanation: 'F_x = 25 × cos 53° = 25 × 0,6 = 15 N; F_y = 25 × sin 53° = 25 × 0,8 = 20 N olur.'
    },
    init(st) {
      st.angKey = st.angKey ?? '37';
      st.mag = st.mag ?? 25;
      st.t = 0;
      st.puckFrac = 0;
      st.puckSpeed = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const { mag } = this.vectorComponents(st);
      const aNorm = (mag / 25) * 0.48;
      const endSpeed = Math.sqrt(2 * aNorm);
      st.puckSpeed = Math.min(endSpeed, st.puckSpeed + aNorm * Math.max(0, dt));
      st.finished = st.puckSpeed >= endSpeed;
      st.puckFrac = st.finished ? 1 : st.puckSpeed ** 2 / (2 * aNorm);
    },
    vectorComponents(st) {
      const angle = SPECIAL_ANGLES[String(st.angKey)] || SPECIAL_ANGLES['37'];
      const mag = clamp(st.mag ?? 25, 5, 50);
      return { angle, mag, fx: mag * angle.cos, fy: mag * angle.sin };
    },
    measure(st) {
      const { angle: a, mag, fx, fy } = this.vectorComponents(st);
      const curveFn = (m) => m * a.cos;
      const secondaryFn = (m) => m * a.sin;
      return {
        metrics: [
          { label: 'Yatay F_x (cos)', value: fmt(fx, 1), unit: 'N' },
          { label: 'Düşey F_y (sin)', value: fmt(fy, 1), unit: 'N' },
          { label: 'Oranlar', value: `${fmt(a.cos, 2)} / ${fmt(a.sin, 2)}`, unit: '' },
          { label: 'Pisagor Sağlaması', value: fmt(Math.hypot(fx, fy), 1), unit: `N (F = ${fmt(mag, 0)} N)` }
        ],
        headers: ['Üçgen', 'α (°)', 'F (N)', 'Yatay bileşen', 'Düşey bileşen'],
        row: [a.tri, `${a.deg}°`, fmt(mag, 0), fmt(fx, 1), fmt(fy, 1)],
        note: 'Açıyı sabit tutup kuvveti değiştirdiğinde yatay ve düşey bileşenler nasıl değişiyor?',
        plot: {
          title: 'Yatay ve Düşey Bileşen Doğruları',
          xLabel: 'Ana vektör F (N)',
          yLabel: 'Bileşen (N)',
          xMin: 5,
          xMax: 50,
          yMin: 0,
          yMax: 50,
          curveFn,
          secondaryFn,
          seriesLabel: `Yatay bileşen`,
          secondaryLabel: `F_y = F·sin${a.deg}°`,
          point: { x: mag, y: curveFn(mag), label: `F_x=${fmt(fx, 1)} N` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const bTL11 = lab.toScreen(-7.25, 4.0);
      const bBR11 = lab.toScreen(7.25, -4.0);
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(255, 255, 255, 0.56)';
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(14, 116, 144, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bTL11.x, bTL11.y, bBR11.x - bTL11.x, bBR11.y - bTL11.y, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const { angle: a, mag, fx, fy } = this.vectorComponents(st);
      const trueRad = Math.atan2(a.sin, a.cos);
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- LEFT: Open-Stage Coordinate Grid & Vector Projection ----------
      const pOrigin = lab.toScreen(-5.4, -2.55);
      const pTopRight = lab.toScreen(1.0, 2.75);
      const ox = pOrigin.x;
      const oy = pOrigin.y;
      const spaceX = pTopRight.x - ox;
      const spaceY = oy - pTopRight.y;
      const maxPx = Math.min(spaceX - Math.min(36, spaceX * 0.35), spaceY - Math.min(24, spaceY * 0.3));
      const len = maxPx * mag / 50;
      const tx = ox + len * a.cos;
      const ty = oy - len * a.sin;

      const panelX = ox - 34;
      const panelY = oy - maxPx - 29;
      const panelW = maxPx + 89;
      const panelH = maxPx + 57;
      ctx.save();
      // Studio metallic coordinate board with soft drop shadow & brass fasteners
      ctx.shadowColor = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.16)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      const boardG = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
      if (dark) {
        boardG.addColorStop(0, '#1e293b');
        boardG.addColorStop(1, '#0f172a');
      } else {
        boardG.addColorStop(0, '#f8fafc');
        boardG.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = boardG;
      ctx.strokeStyle = dark ? '#475569' : '#64748b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, panelW, panelH, 9);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();
      // Brushed steel base bar & 4 corner brass hex bolts
      const baseG = ctx.createLinearGradient(panelX, panelY + panelH - 5, panelX, panelY + panelH + 6);
      baseG.addColorStop(0, '#64748b');
      baseG.addColorStop(0.5, '#334155');
      baseG.addColorStop(1, '#0f172a');
      ctx.fillStyle = baseG;
      ctx.beginPath();
      ctx.roundRect(panelX - 4, panelY + panelH - 5, panelW + 8, 10, 3);
      ctx.fill();
      for (const [bx, by] of [[panelX + 10, panelY + 10], [panelX + panelW - 10, panelY + 10], [panelX + 10, panelY + panelH - 12], [panelX + panelW - 10, panelY + panelH - 12]]) {
        const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 4);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.6, '#d97706');
        bg.addColorStop(1, '#78350f');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const stepPx = maxPx / 5;
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(245, 158, 11, 0.10)' : 'rgba(217, 119, 6, 0.12)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 4]);
      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        ctx.arc(ox, oy, i * stepPx, -Math.PI * 0.5, 0);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      for (let i = 0; i <= 5; i++) {
        const gx = ox + i * stepPx;
        const gy = oy - i * stepPx;
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.14)' : 'rgba(14,165,233,0.15)';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(gx, oy - maxPx); ctx.lineTo(gx, oy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + maxPx, gy); ctx.stroke();
        if (i >= 1) {
          richText(ctx, `${i * 10}`, gx, oy + 11, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#475569');
          richText(ctx, `${i * 10}`, ox - 8, gy, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#475569', 'right');
        }
      }

      // Brass drafting protractor quadrant
      const protR = clamp(maxPx * 0.42, 34, 78);
      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.08 : 0.09);
      ctx.strokeStyle = rgbaFromHex('#f59e0b', dark ? 0.36 : 0.44);
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, protR, -Math.PI * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let d = 0; d <= 90; d += 5) {
        const rad = -(d * Math.PI) / 180;
        const isMaj = d % 15 === 0;
        const rIn = protR * (isMaj ? 0.85 : 0.93);
        ctx.strokeStyle = rgbaFromHex('#f59e0b', isMaj ? 0.48 : 0.24);
        ctx.lineWidth = isMaj ? 1.1 : 0.65;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(rad) * rIn, oy + Math.sin(rad) * rIn);
        ctx.lineTo(ox + Math.cos(rad) * protR, oy + Math.sin(rad) * protR);
        ctx.stroke();
      }

      const axisCol = dark ? 'rgba(226,232,240,0.72)' : 'rgba(30,41,59,0.74)';
      drawArrowPx(ctx, ox, oy, ox + maxPx + 24, oy, axisCol, 1.7, 6.2, { outline: false });
      drawArrowPx(ctx, ox, oy, ox, oy - maxPx - 18, axisCol, 1.7, 6.2, { outline: false });
      richText(ctx, '+x (N)', ox + maxPx + 27, oy, `700 8px ${FONT_MONO}`, axisCol, 'left');
      richText(ctx, '+y (N)', ox + 16, oy - maxPx - 11, `700 8px ${FONT_MONO}`, axisCol);

      const triG = ctx.createLinearGradient(ox, oy, tx, ty);
      triG.addColorStop(0, rgbaFromHex('#0ea5e9', dark ? 0.08 : 0.08));
      triG.addColorStop(1, rgbaFromHex('#0ea5e9', dark ? 0.28 : 0.22));
      ctx.fillStyle = triG;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, oy); ctx.lineTo(tx, ty); ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tx, oy); ctx.lineTo(tx, ty); ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.16 : 0.14);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let d = -maxPx; d < maxPx * 2; d += 11) {
        ctx.moveTo(ox + d, oy);
        ctx.lineTo(ox + d + maxPx, oy - maxPx);
      }
      ctx.stroke();
      ctx.restore();

      const sq = Math.min(12, len * 0.10, (tx - ox) * 0.45, (oy - ty) * 0.45);
      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(tx - sq, oy - sq, sq, sq);

      ctx.save();
      ctx.setLineDash([4.5, 3.5]);
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.56);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(ox, ty); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
      drawArrowPx(ctx, ox, oy, ox, ty, rgbaFromHex('#22c55e', 0.42), 2.1, 6, { outline: false });

      const arcR = clamp(len * 0.27, 20, 38);
      ctx.fillStyle = rgbaFromHex('#f59e0b', 0.22);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, arcR, -trueRad, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.arc(ox, oy, arcR, -trueRad, 0); ctx.stroke();
      richText(
        ctx,
        `${a.deg}°`,
        ox + Math.cos(trueRad * 0.5) * (arcR + 14),
        oy - Math.sin(trueRad * 0.5) * (arcR + 14),
        `700 ${compact ? 9 : 10.6}px ${FONT_MONO}`,
        toneColor('#f59e0b', dark)
      );

      drawArrowPx(ctx, ox, oy, tx, oy, '#0ea5e9', 3.4, 8.5);
      drawArrowPx(ctx, tx, oy, tx, ty, '#22c55e', 3.4, 8.5);
      drawArrowPx(ctx, ox, oy, tx, ty, '#ef4444', 3.9, 9.6);
      const pf = clamp(st.puckFrac || 0, 0, 1);
      if (pf > 0.005) {
        const px = ox + (tx - ox) * pf;
        const py = oy + (ty - oy) * pf;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = rgbaFromHex('#0ea5e9', 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, oy); ctx.stroke();
        ctx.strokeStyle = rgbaFromHex('#22c55e', 0.55);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox, py); ctx.stroke();
        ctx.restore();
        drawShadedSphere(ctx, px, oy, 4.2, '#0ea5e9', { glow: 0.4 });
        drawShadedSphere(ctx, ox, py, 4.2, '#22c55e', { glow: 0.4 });
        drawShadedSphere(ctx, px, py, 5.8, '#ef4444', { glow: 0.6 });
      }
      ctx.fillStyle = dark ? '#99d6e0' : '#298392';
      ctx.fillRect(tx - 2, oy + 2, 4, 6);
      ctx.fillStyle = dark ? '#87e2bf' : '#247b5b';
      ctx.fillRect(ox - 8, ty - 2, 6, 4);
      drawBrassPin(ctx, ox, oy, 4.0, 'brass');

      const fxW = lab.toWorld((ox + tx) * 0.5, oy + 18);
      lab.queueLabel(`F_x = ${fmt(fx, 1)} N`, fxW.x, fxW.y, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });
      const fyW = lab.toWorld(tx + 14, (oy + ty) * 0.5);
      lab.queueLabel(`F_y = ${fmt(fy, 1)} N`, fyW.x + 0.7, fyW.y, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });
      const fW = lab.toWorld((ox + tx) * 0.5 - 18, (oy + ty) * 0.5 - 14);
      lab.queueLabel(`F = ${fmt(mag, 0)} N`, fW.x, fW.y, { color: toneColor('#ef4444', dark), size: 10.5, bold: true });

      // Interactive handle on vector tip for magnitude
      const tipW = lab.toWorld(tx, ty);
      lab.registerHandle('mag', tipW.x, tipW.y, (wx, wy) => {
        const sc = lab.toScreen(wx, wy);
        const dPx = Math.hypot(sc.x - ox, oy - sc.y);
        const frac = clamp(dPx / maxPx, 0, 1);
        st.mag = clamp(Math.round((frac * 50) / 5) * 5, 5, 50);
      }, { color: '#ef4444', radius: 9, hint: `Vektör büyüklüğü F = ${fmt(mag, 0)} N` });

      // ---------- RIGHT: Oriented Special Right Triangle & Ratios on Open Stage ----------
      const pTriBase = lab.toScreen(2.5, 0.25);
      const maxTw = lab.scale * 3.4;
      const maxTh = lab.scale * 2.5;
      const mScale = Math.min(maxTw / a.cos, maxTh / a.sin);
      const tw = a.cos * mScale;
      const th = a.sin * mScale;
      const t0x = pTriBase.x;
      const t0y = pTriBase.y;
      const t1x = t0x + tw;
      const t1y = t0y;
      const t2x = t1x;
      const t2y = t0y - th;

      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.14 : 0.12);
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t1x, t1y); ctx.lineTo(t2x, t2y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t1x, t1y); ctx.stroke();
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(t1x, t1y); ctx.lineTo(t2x, t2y); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t2x, t2y); ctx.stroke();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a'; ctx.lineWidth = 1.2;
      ctx.strokeRect(t1x - 8, t1y - 8, 8, 8);

      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(t0x, t0y, 17, -trueRad, 0); ctx.stroke();
      richText(ctx, `${a.deg}°`, t0x + 24, t0y - 7, `700 8.5px ${FONT_MONO}`, toneColor('#f59e0b', dark));
      richText(ctx, `${90 - a.deg}°`, t2x - 11, t2y + 15, `600 7.8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      richText(ctx, 'F_x', (t0x + t1x) * 0.5, t0y + 12, `700 9.5px ${FONT_MONO}`, toneColor('#0ea5e9', dark));
      richText(ctx, 'F_y', t1x + 9, (t1y + t2y) * 0.5, `700 9.5px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, 'F', (t0x + t2x) * 0.5 - 14, (t0y + t2y) * 0.5 - 8, `700 9.8px ${FONT_MONO}`, toneColor('#ef4444', dark));

      lab.queueLabel(`${a.tri}`, 4.3, 3.0, { color: toneColor('#f59e0b', dark), size: 11.5, bold: true });
      lab.queueLabel(`Yatay ${fmt(fx, 1)} N`, 4.3, -0.85, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });
      lab.queueLabel(`Düşey ${fmt(fy, 1)} N`, 4.3, -1.55, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });

      drawStagePill(lab, 'top', `Dik Üçgen İzdüşümü · α = ${a.deg}° (${a.tri})`, '#0ea5e9', dark, { fontSize: 9.8, height: 21 });
      drawStagePill(lab, 'bottom', `Kuvvet büyüklüğü ${fmt(Math.hypot(fx, fy), 1)} N`, '#f59e0b', dark, { fontSize: 9.4, height: 20, mono: true });
    }
  },

  /* =========================================================================
     FİZ.11.1.4-destek : Tek Cisimde Newton Yasaları ve Yatay Sürtünme
     ========================================================================= */
  {
    code: 'FİZ.11.1.4-destek',
    outcomeCode: 'FİZ.11.1.4',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 11.1 Kuvvet ve Hareket — Destekleme: Yatay düzlemde dış düşey kuvvet olmadan tek cisimde Newton yasaları',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Newton Yasaları ve Yatay Sürtünme',
    formula: 'N = m·g ,  f_s ≤ μ·N ,  F_net = F − f_s = m·a',
    skill: 'FBAB10 • Tek Cisimde 3 Adımlı Newton Dinamiği Çözümü',
    outcome: 'Dış düşey kuvvet bulunmayan yatay düzlemde tek bir cisme etkiyen G, N, F ve f_s kuvvetlerini göstererek ivmeyi üç adımda hesaplar.',
    context: 'İple bağlı sistemlere ve eğik düzleme geçmeden önce yatay zeminde tek bir sandığın hareket eşiği ile ivmelenmesini netleştiren temel alıştırmadır.',
    guide: [
      'Adım 1 (Düşey denge): Dış düşey kuvvet olmadığı için yüzey tepkisi daima ağırlığa eşittir: N = G = m · g (g = 10 m/s²).',
      'Adım 2 (Sürtünme): Sınır sürtünme f_max = μ · N’dir. Çekme kuvveti F ≤ f_max ise cisim hareketsiz kalır ve statik sürtünme yalnızca F kadardır!',
      'Adım 3 (İvme): F > f_max olduğunda F_net = F − f_max ve a = F_net / m hesaplanır.'
    ],
    steps: [
      'Tahmin Et: Kütle 4 kg ve sürtünme katsayısı 0,30 iken 10 N kuvvet uygulandığında ne olmasını beklersin?',
      'Gözle: Çekme kuvvetini 32 N’a çıkar. Sürtünme kuvvetini, net kuvveti ve ivmeyi kaydet.',
      'Açıkla: Sürtünmeyi sıfırla. Önceki denemenle karşılaştırarak net kuvvet ve ivme arasında bir kural öner.'
    ],
    misconception: 'Çekme kuvveti f_max’tan küçükken cismin sürtünme yönünde geriye doğru ivmeleneceğini sanmak; statik sürtünme hareket başlatmaz.',
    boundary: 'Zihinden adımlı hesaplamayı desteklemek için g = 10 m/s² alınmış ve statik/kinetik sürtünme katsayısı tek μ ile sadeleştirilmiştir.',
    legend: [
      { color: '#0ea5e9', label: 'Çekme kuvveti (F)' },
      { color: '#ef4444', label: 'Sürtünme (f_s)' },
      { color: '#22c55e', label: 'Normal kuvvet' }
    ],
    controls: [
      { id: 'mass', label: 'Cisim kütlesi', min: 1, max: 10, step: 1, default: 4, unit: 'kg' },
      { id: 'fPull', label: 'Yatay çekme', min: 0, max: 80, step: 1, default: 32, unit: 'N' },
      { id: 'mu', label: 'Sürtünme katsayısı', min: 0, max: 0.6, step: 0.05, default: 0.3, unit: '' }
    ],
    presets: [
      { label: 'Durgun', values: { mass: 4, fPull: 8, mu: 0.3 } },
      { label: 'Deneme 2', values: { mass: 4, fPull: 12, mu: 0.3 } },
      { label: 'İvmeli', values: { mass: 4, fPull: 32, mu: 0.3 } },
      { label: 'Sürtünmesiz Buz', values: { mass: 5, fPull: 25, mu: 0 } }
    ],
    probe: {
      question: 'Yatay zemindeki 5 kg’lık cisme (μ = 0,4; g = 10 m/s²) yatay 15 N kuvvet uygulanırsa sürtünme kuvveti ve ivme ne olur?',
      options: ['f_s = 20 N, a = −1 m/s²', 'f_s = 15 N, a = 0 m/s²', 'f_s = 20 N, a = 0 m/s²', 'f_s = 0 N, a = 3 m/s²'],
      correct: 1,
      explanation: 'f_max = μ·mg = 0,4 × 50 = 20 N. Uygulanan 15 N bundan küçük olduğu için cisim hareket etmez (a = 0) ve statik sürtünme uygulanan kuvvete eşit f_s = 15 N olur.'
    },
    init(st) {
      st.mass = st.mass ?? 4;
      st.fPull = st.fPull ?? 32;
      st.mu = st.mu ?? 0.3;
      st.t = 0;
    },
    onControlChange() {},
    update() {},
    measure(st) {
      const { m, fp, nForce, fMax, moving, fs, fNet, acc } = solveHorizontalPull(st);
      const curveFn = (fVal) => (fVal <= fMax ? 0 : (fVal - fMax) / m);
      const b = sampleBounds(curveFn, 0, 80, [0, acc]);
      return {
        metrics: [
          { label: 'İvme (a)', value: fmt(acc, 2), unit: 'm/s²' },
          { label: 'Net Kuvvet', value: fmt(fNet, 1), unit: 'N' },
          { label: 'Sürtünme (f_s)', value: fmt(fs, 1), unit: `N (maks ${fmt(fMax, 1)})` },
          { label: 'Tepki kuvveti', value: fmt(nForce, 0), unit: 'N' }
        ],
        headers: ['m (kg)', 'Normal kuvvet (N)', 'f_max (N)', 'F (N)', 'f_s (N)', 'F_net (N)', 'a (m/s²)'],
        row: [fmt(m, 0), fmt(nForce, 0), fmt(fMax, 1), fmt(fp, 0), fmt(fs, 1), fmt(fNet, 1), fmt(acc, 2)],
        note: moving
          ? `İvme ${fmt(acc, 2)} m/s²`
          : `F ≤ f_max (${fmt(fMax, 1)} N): cisim durgun kalır ve sürtünme kuvveti uygulanan ${fmt(fp, 0)} N’a eşittir.`,
        plot: {
          title: 'Çekme Kuvvetine Göre İvme',
          xLabel: 'Yatay çekme kuvveti F (N)',
          yLabel: 'İvme a (m/s²)',
          xMin: 0,
          xMax: 80,
          yMin: 0,
          yMax: Math.max(b.yMax, 5),
          curveFn,
          seriesLabel: 'Kuvvet ve ivme',
          point: { x: fp, y: curveFn(fp), label: `${fmt(acc, 2)} m/s²` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 14.4, '', 7.4);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const { m, fp, mu, nForce, fMax, moving, fs, fNet, acc } = solveHorizontalPull(st);
      const isIce = mu < 0.005;
      const isRough = mu >= 0.395;
      const compact = lab.height < 300 || lab.width < 540;

      const pFloorL = lab.toScreen(-7.0, -0.85);
      const pFloorR = lab.toScreen(7.0, -0.85);
      const floorX = pFloorL.x;
      const floorW = pFloorR.x - pFloorL.x;
      const floorH = compact ? 15 : 19;
      const groundY = pFloorL.y;

      // Cross-section of a belt material tester with idler rollers below the contact plane.
      ctx.fillStyle = '#345454';
      ctx.beginPath();
      ctx.roundRect(floorX - 3, groundY + floorH - 2, floorW + 6, 20, 4);
      ctx.fill();
      for (const fraction of [0.08, 0.29, 0.50, 0.71, 0.92]) {
        const x = floorX + fraction * floorW;
        const y = groundY + floorH + 7;
        const angle = moving ? (st.t || 0) * (4 + acc * 0.3) : 0;
        ctx.fillStyle = '#97b2a9';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3a5551';
        ctx.beginPath();
        ctx.moveTo(x - 3.7 * Math.cos(angle), y - 3.7 * Math.sin(angle));
        ctx.lineTo(x + 3.7 * Math.cos(angle), y + 3.7 * Math.sin(angle));
        ctx.stroke();
      }

      ctx.save();
      rrect(ctx, floorX, groundY, floorW, floorH, 4);
      const fg = ctx.createLinearGradient(0, groundY, 0, groundY + floorH);
      if (isIce) {
        fg.addColorStop(0, '#bae6fd'); fg.addColorStop(0.5, '#7dd3fc'); fg.addColorStop(1, '#0284c7');
      } else if (isRough) {
        fg.addColorStop(0, dark ? '#57534e' : '#a8a29e'); fg.addColorStop(1, dark ? '#292524' : '#78716c');
      } else {
        fg.addColorStop(0, dark ? '#475569' : '#cbd5e1'); fg.addColorStop(1, dark ? '#1e293b' : '#94a3b8');
      }
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.clip();

      const scroll = moving ? ((st.t || 0) * clamp(38 + acc * 24, 38, 220)) % 34 : 0;
      if (isIce) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        for (let sx = floorX - scroll; sx < floorX + floorW + 40; sx += 44) {
          ctx.beginPath();
          ctx.moveTo(sx, groundY); ctx.lineTo(sx + 16, groundY);
          ctx.lineTo(sx + 6, groundY + floorH); ctx.lineTo(sx - 10, groundY + floorH);
          ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.34)' : 'rgba(51,65,85,0.35)';
        ctx.lineWidth = 1.3;
        for (let gx = floorX + 34 - scroll; gx < floorX + floorW + 20; gx += 34) {
          ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx - 8, groundY + floorH); ctx.stroke();
        }
        if (isRough) {
          ctx.fillStyle = dark ? 'rgba(231,229,228,0.42)' : 'rgba(41,37,36,0.46)';
          for (let gx = floorX + 6 - (scroll % 12); gx < floorX + floorW; gx += 12) {
            ctx.fillRect(gx, groundY + 1.5, 2.5, 2.2);
            ctx.fillRect(gx + 5, groundY + 7.5, 2.0, 2.0);
          }
        }
      }
      ctx.restore();

      richText(
        ctx,
        isIce ? 'Buzlu yüzey (μ = 0)' : isRough ? `Pürüzlü zemin (μ = ${fmt(mu, 2)})` : `Mat laboratuvar yüzeyi (μ = ${fmt(mu, 2)})`,
        floorX + 8,
        groundY + floorH + 29,
        `600 8.2px ${FONT_UI}`,
        dark ? '#94a3b8' : '#475569',
        'left'
      );

      // Wooden crate at x = -1.2 world
      const pCrate = lab.toScreen(-1.2, -0.85);
      const cx = pCrate.x;
      const side = clamp((compact ? 54 : 72) + m * (compact ? 2.6 : 3.6), 52, 96);
      const bh = side * 0.78;
      const bx = cx - side * 0.5;
      const by = groundY - bh;
      const midY = by + bh * 0.5;

      drawContactShadow(ctx, cx, groundY + 1.5, side * 0.52, 3.8, 0.32);
      studioArt.crate(ctx,bx,by,side,bh);
      for(const d of [.067,.933]){
        studioArt.metal(ctx,bx+d*side-2,by,4,bh);
        for(const e of [.12,.88])studioArt.collar(ctx,bx+d*side,by+bh*e,2.6,4,true);
      }
      const plW = Math.min(side - 14, 52);
      rrect(ctx, cx - plW * 0.5, midY - 10, plW, 20, 4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      richText(ctx, `${fmt(m, 0)} kg`, cx, midY + 0.5, `800 ${compact ? 9.5 : 11.5}px ${FONT_MONO}`, '#fef3c7');

      // Calibrated brass spring dynamometer hooked to right wall of crate
      const pullFrac = clamp(fp / 80, 0, 1);
      const hookX = bx + side;
      const dynX = hookX + 12;
      const dynW = clamp(floorW * 0.175, 80, 128);
      const dynH = compact ? 18 : 22;
      const rodExt = pullFrac * (compact ? 14 : 22);
      const ringX = dynX + dynW + rodExt + 6;

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(hookX, midY); ctx.lineTo(dynX, midY); ctx.stroke();
      drawBrassPin(ctx, hookX + 1, midY, 3.2, 'brass');

      drawMetalRect(ctx, dynX, midY - dynH * 0.5, dynW, dynH, { tone: 'brass', radius: 5, rivets: false });
      const winX = dynX + 9;
      const winW = dynW - 18;
      const winH = dynH * 0.46;
      rrect(ctx, winX, midY - winH * 0.5, winW, winH, 2.5);
      ctx.fillStyle = '#09111f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 0.8;
      for (let tN = 0; tN <= 8; tN++) {
        const tx = winX + (tN / 8) * winW;
        ctx.beginPath(); ctx.moveTo(tx, midY - winH * 0.5); ctx.lineTo(tx, midY - winH * 0.5 + (tN % 2 === 0 ? 4 : 2.5)); ctx.stroke();
      }
      const thresholdX = winX + 4 + clamp(fMax / 80, 0, 1) * (winW - 8);
      ctx.fillStyle = '#f4c886';
      ctx.beginPath();
      ctx.moveTo(thresholdX, midY - winH * 0.5 + 3);
      ctx.lineTo(thresholdX - 3, midY - winH * 0.5 - 1);
      ctx.lineTo(thresholdX + 3, midY - winH * 0.5 - 1);
      ctx.closePath();
      ctx.fill();
      const ptrX = winX + 4 + pullFrac * (winW - 8);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(winX + 1, midY);
      for (let i = 0; i < 7; i++) {
        const sx = winX + 1 + ((ptrX - winX - 1) * (i + 0.5)) / 7;
        ctx.lineTo(sx, midY + (i % 2 === 0 ? -winH * 0.30 : winH * 0.30));
      }
      ctx.lineTo(ptrX, midY);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ptrX - 1.5, midY - winH * 0.55, 3, winH * 1.1);

      drawMetalRect(ctx, dynX + dynW, midY - 2, rodExt + 3, 4, { tone: 'steel', radius: 1.5, bevel: false });
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(ringX, midY, 5.2, 0, Math.PI * 2); ctx.stroke();

      // FBD Arrows
      const vLenUp = clamp(bh + 18 + nForce * (compact ? 0.28 : 0.44), bh + 22, 145);
      const vLenDn = clamp(bh * 0.5 + 16 + nForce * (compact ? 0.16 : 0.24), bh * 0.5 + 18, 86);
      const maxPullArrow = Math.max(18, floorX + floorW - ringX - 18);
      const pLen = clamp(pullFrac * maxPullArrow, 0, maxPullArrow);
      const maxFricArrow = Math.max(18, bx - floorX - 18);
      const sLen = clamp((fs / 60) * maxFricArrow, 0, maxFricArrow);

      drawArrowPx(ctx, cx - 5, groundY, cx - 5, groundY - vLenUp, '#22c55e', 3.1, 7.6);
      drawArrowPx(ctx, cx + 5, midY, cx + 5, midY + vLenDn, '#f59e0b', 3.1, 7.6);
      drawBrassPin(ctx, cx - 5, groundY, 2.5, 'emerald');
      drawBrassPin(ctx, cx + 5, midY, 2.5, 'brass');

      const nW = lab.toWorld(cx - 5, groundY - vLenUp - 6);
      lab.queueLabel(`N = ${fmt(nForce, 0)} N`, nW.x, nW.y + 0.2, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });
      const gW = lab.toWorld(cx + 5, midY + vLenDn + 10);
      lab.queueLabel(`G = ${fmt(nForce, 0)} N`, gW.x, gW.y - 0.15, { color: toneColor('#f59e0b', dark), size: 10.5, bold: true });

      if (pLen > 3) {
        drawArrowPx(ctx, ringX + 4, midY, ringX + 4 + pLen, midY, '#0ea5e9', 3.5, 8.2);
        const pW = lab.toWorld(ringX + 4 + pLen * 0.5, midY - 16);
        lab.queueLabel(`F = ${fmt(fp, 0)} N`, pW.x, pW.y + 0.2, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });
      }
      if (sLen > 3) {
        drawArrowPx(ctx, bx, groundY - 2, bx - sLen, groundY - 2, '#ef4444', 3.3, 7.8);
        const fW = lab.toWorld(bx - sLen * 0.5, groundY - 18);
        lab.queueLabel(`f_s = ${fmt(fs, 1)} N`, fW.x, fW.y + 0.25, { color: toneColor('#ef4444', dark), size: 10.5, bold: true });
      }

      // Interactive handle on dynamometer pull ring
      const ringW = lab.toWorld(ringX, midY);
      lab.registerHandle('fPull', ringW.x, ringW.y, (wx) => {
        const sx = lab.toScreen(wx, 0).x;
        const frac = clamp((sx - (dynX + dynW + 6)) / (compact ? 14 : 22), 0, 1);
        st.fPull = clamp(Math.round((frac * 80) / 2) * 2, 0, 80);
      }, { color: '#0ea5e9', radius: 9, hint: `Çekme kuvveti F = ${fmt(fp, 0)} N` });

      // Bottom 3-step guided solution labels on open stage
      lab.queueLabel(`1) Normal kuvvet ${fmt(nForce, 0)} N`, -4.6, -2.55, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });
      lab.queueLabel(`2) f_max = ${fmt(fMax, 1)} N · f_s = ${fmt(fs, 1)} N`, 0.0, -2.55, { color: toneColor('#ef4444', dark), size: 10.5, bold: true });
      lab.queueLabel(`3) İvme ${fmt(acc, 2)} m/s²`, 4.6, -2.55, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });

      drawStagePill(lab, 'top', `${isIce ? 'SÜRTÜNMESİZ BUZ' : (moving ? 'KİNETİK · İVMELİ' : 'STATİK · DURGUN')}  (g = 10 m/s²)`, moving ? '#0ea5e9' : '#f59e0b', dark, { fontSize: 9.8, height: 21, dot: true });
      drawStagePill(lab, 'bottom', moving ? `Net kuvvet ${fmt(fNet, 1)} N · İvme ${fmt(acc, 2)} m/s²` : `F ≤ f_max (${fmt(fMax, 1)} N) → Cisim durgun (a = 0)`, moving ? '#22c55e' : '#f59e0b', dark, { fontSize: 9.4, height: 20, mono: true });
    }
  },

  /* =========================================================================
     FİZ.11.3.4-destek : Hazır Modelde Küresel Ayna ve Mercek Görüntüsü
     ========================================================================= */
  {
    code: 'FİZ.11.3.4-destek',
    outcomeCode: 'FİZ.11.3.4',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 11.3 Optik — Destekleme: Küresel aynalar ve merceklerde hazır model üzerinde adım adım inceleme',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: false,
    title: 'Küresel Ayna ve Mercek Görüntüsü',
    formula: '1/f = 1/d_c + 1/d_g  ,  m = −d_g / d_c',
    skill: 'FBAB5 • Hazır Özel Işın Modelinden Görüntü Özelliklerini Okuma',
    outcome: 'Çukur ayna ve yakınsak (ince kenarlı) mercekte dört temel konum (3f, 2f, 1,5f, 0,6f) için hazır özel ışınları izleyerek görüntünün tür, yön ve boyunu belirler.',
    context: 'İnce kenarlı mercek ve çukur ayna aynı görüntü kurallarına uyar: tek fark aynanın ışığı yansıtması, merceğin ise diğer tarafa kırmasıdır.',
    guide: [
      '1. Özel Işın (Sarı): Asal eksene paralel gelir; odak noktası F’den geçecek şekilde yansır / kırılır.',
      '2. Özel Işın (Mavi): Tepe noktasından yansır / optik merkezden kırılmadan geçer; iki ışının kesiştiği yerde görüntü oluşur.',
      'Işınların kendileri kesişiyorsa görüntü GERÇEK ve TERS; kesikli uzantıları kesişiyorsa SANAL ve DÜZ olur.'
    ],
    steps: [
      'Tahmin Et: Çukur aynaya yaklaştıkça görüntünün konumu ve boyu için ne öngörüyorsun?',
      'Gözle: Cismi odakla ayna arasına taşı. Işınları ve uzantılarını ayrı ayrı izle.',
      'Açıkla: Aynı bölgede “İnce Kenarlı Mercek”e geçin; uzaklık ve büyütme sayılarının çukur aynayla birebir aynı kaldığını fark edin.'
    ],
    misconception: 'Gerçek görüntünün düz, sanal görüntünün ters olduğunu sanmak veya d_c = 2f noktasında görüntünün büyüdüğünü düşünmek.',
    boundary: 'İnce mercek ve paraksiyal küresel ayna yaklaşımında tanımsız d_c = f odağı dışındaki 4 standart ders kitabı bölgesi sunulur; çizimde cisim ve görüntü ölçeği kırpılmadan birebir geometrik oranla verilir.',
    legend: [
      { color: '#22c55e', label: 'Cisim' },
      { color: '#a855f7', label: 'Görüntü' },
      { color: '#f59e0b', label: '1. Işın (Paralel → F)' },
      { color: '#0ea5e9', label: '2. Işın (Tepe / Merkez)' }
    ],
    controls: [
      {
        id: 'optic',
        type: 'select',
        label: 'Optik eleman',
        default: 'concave',
        options: [
          { value: 'concave', label: 'Çukur Ayna (Yansıtıcı)' },
          { value: 'lens', label: 'İnce Kenarlı Mercek (Kırıcı)' }
        ]
      },
      {
        id: 'rayStep',
        type: 'select',
        label: 'Işın adımı',
        default: 'ray1',
        options: [
          { value: 'ray1', label: '1. Işın (Paralel → F)' },
          { value: 'ray2', label: '2. Işın (Tepe / Merkez)' },
          { value: 'both', label: 'İki Işın (Kesişim)' }
        ]
      },
      {
        id: 'zone',
        type: 'select',
        label: 'Cisim bölgesi',
        default: '3',
        options: [
          { value: '3', label: 'Merkez dışı (3f)' },
          { value: '2', label: 'Merkezde (2f)' },
          { value: '1.5', label: 'F – 2F arası (1,5f)' },
          { value: '0.6', label: 'Odak içi (0,6f · Büyüteç)' }
        ]
      },
      { id: 'focal', label: 'Odak uzaklığı', min: 10, max: 25, step: 5, default: 15, unit: 'cm' },
      { id: 'dShift', label: 'İnce konum kaydırma', min: -0.3, max: 0.3, step: 0.1, default: 0, unit: 'f' }
    ],
    presets: [
      { label: 'Ayna · Merkez Dışı', values: { optic: 'concave', zone: '3', focal: 15, dShift: 0 } },
      { label: 'Ayna · Merkezde', values: { optic: 'concave', zone: '2', focal: 15, dShift: 0 } },
      { label: 'Ayna · Makyaj Aynası', values: { optic: 'concave', zone: '0.6', focal: 15, dShift: 0 } },
      { label: 'Mercek · Büyüteç', values: { optic: 'lens', zone: '0.6', focal: 15, dShift: 0 } }
    ],
    probe: {
      question: 'Odak uzaklığı 15 cm olan bir ince kenarlı merceğin 30 cm (2f) önüne konulan 4 cm boyundaki cismin görüntüsü nasıldır?',
      options: ['Sanal, düz, 4 cm', 'Gerçek, ters, 4 cm', 'Gerçek, ters, 8 cm', 'Gerçek, ters, 2 cm'],
      correct: 1,
      explanation: 'd_c = 2f konumundaki cismin görüntüsü yine 2f uzaklıkta (30 cm), gerçek, ters ve cisimle eşit boyda (4 cm) oluşur.'
    },
    init(st) {
      st.optic = st.optic ?? 'concave';
      st.rayStep = st.rayStep ?? 'ray1';
      st.zone = st.zone ?? '3';
      st.focal = st.focal ?? 15;
      st.dShift = st.dShift ?? 0;
      st.t = 0;
    },
    onControlChange() {},
    update() {},
    measure(st) {
      const optic = st.optic === 'lens' ? 'lens' : 'concave';
      const { k: kEff, z, focal } = opticalPosition(st);
      const dc = kEff * focal;
      const dg = (kEff / (kEff - 1)) * focal;
      const mag = -dg / dc;
      const isVirtual = dg < 0;
      const curveFn = (fv) => Math.abs((kEff / (kEff - 1)) * fv);
      const b = sampleBounds(curveFn, 10, 25, [0, Math.abs(dg)]);
      return {
        metrics: [
          { label: 'Görüntü |d_g|', value: fmt(Math.abs(dg), 1), unit: isVirtual ? 'cm (Sanal)' : 'cm (Gerçek)' },
          { label: 'Cisim d_c', value: fmt(dc, 1), unit: 'cm' },
          { label: 'Büyütme (|m|)', value: `${fmt(Math.abs(mag), 1)}×`, unit: mag >= 0 ? 'Düz' : 'Ters' },
          { label: 'Özellik', value: isVirtual ? 'Sanal · Düz' : 'Gerçek · Ters', unit: '' }
        ],
        headers: ['Eleman', 'Bölge', 'd_c (cm)', 'd_g (cm)', 'Büyütme m', 'Sonuç'],
        row: [optic === 'lens' ? 'Mercek' : 'Çukur Ayna', z.label, fmt(dc, 1), fmt(dg, 1), fmt(mag, 2), z.desc],
        note: `${z.desc}. Görüntü boyu cisim boyunun ${fmt(Math.abs(mag), 2)} katıdır.`,
        plot: {
          title: 'Odak – Görüntü Uzaklığı',
          xLabel: 'Odak uzaklığı f (cm)',
          yLabel: 'Görüntü uzaklığı |d_g| (cm)',
          xMin: 10,
          xMax: 25,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: `|d_g| = ${fmt(Math.abs(kEff / (kEff - 1)), 2)}·f`,
          point: { x: focal, y: curveFn(focal), label: `${fmt(Math.abs(dg), 1)} cm` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, -0.25, 15.5, '', 7.8);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const optic = st.optic === 'lens' ? 'lens' : 'concave';
      const { k, z, focal } = opticalPosition(st);
      const dgMult = k / (k - 1);
      const m = -dgMult / k;
      const isVirtual = dgMult < 0;
      const compact = lab.height < 300 || lab.width < 540;

      const pRailL = lab.toScreen(-7.0, -2.55);
      const pRailR = lab.toScreen(7.0, -2.55);
      const pAxis = lab.toScreen(0, 0.15);
      const pTop = lab.toScreen(0, 3.3);
      const railY = pRailL.y;
      const topLim = pTop.y;
      const ox = pAxis.x;
      const oy = pAxis.y;
      const fPx = (pRailR.x - pRailL.x - 16) * focal / Math.max(150, 2.12 * focal * Math.max(k, Math.abs(dgMult)));
      const availHalfY = Math.min(oy - topLim, railY - oy - 8);
      const elH = clamp(availHalfY * 0.90, 48, 138);

      // EXACT UNCLAMPED optical height
      const objH = clamp(
        Math.min(elH * 0.50, (availHalfY - 22) / Math.max(1, Math.abs(m))),
        1,
        48
      );
      const objX = ox - k * fPx;
      const imgX = optic === 'concave' ? ox - dgMult * fPx : ox + dgMult * fPx;
      const objTipY = oy - objH;
      const imgY = oy - objH * m;

      drawOpticalRail(ctx, pRailL.x, pRailR.x, railY, compact ? 11 : 14, dark, 32);
      const railH = compact ? 11 : 14;
      drawMetalRect(ctx, pRailL.x - 5, railY - 4, 8, railH + 8, { tone: 'dark', radius: 2 });
      drawMetalRect(ctx, pRailR.x - 3, railY - 4, 8, railH + 8, { tone: 'dark', radius: 2 });
      for (const footX of [pRailL.x + 18, pRailR.x - 18]) {
        drawMetalRect(ctx, footX - 6, railY + railH, 12, 9, { tone: 'steel', dir: 'h', radius: 1 });
        drawMetalRect(ctx, footX - 13, railY + railH + 8, 26, 4, { tone: 'dark', radius: 2 });
        drawBrassPin(ctx, footX, railY + railH + 4, 2.3);
      }

      const region = [ox - (k + 0.12) * fPx, ox - (k - 0.12) * fPx];
      ctx.fillStyle = '#62b298';
      ctx.fillRect(region[0], railY - 5, region[1] - region[0], 5);
      ctx.fillStyle = '#a997d8';
      ctx.fillRect(imgX - 7, railY - 5, 14, 5);

      const axisMults = optic === 'concave' ? [-3, -2, -1] : [-3, -2, -1, 1, 2, 3];
      for (const mult of axisMults) {
        const mx = ox + mult * fPx;
        if (mx < pRailL.x + 8 || mx > pRailR.x - 8) continue;
        ctx.save();
        ctx.setLineDash([2.5, 4]);
        ctx.strokeStyle = Math.abs(mult) === 1
          ? rgbaFromHex('#f59e0b', dark ? 0.30 : 0.36)
          : (dark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.18)');
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(mx, topLim + 4); ctx.lineTo(mx, railY); ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.52)' : 'rgba(30,41,59,0.54)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pRailL.x, oy); ctx.lineTo(pRailR.x, oy); ctx.stroke();

      for (const mult of axisMults) {
        const mx = ox + mult * fPx;
        if (mx < pRailL.x + 8 || mx > pRailR.x - 8) continue;
        const isF = Math.abs(mult) === 1;
        ctx.fillStyle = isF ? '#f59e0b' : '#94a3b8';
        ctx.beginPath(); ctx.arc(mx, oy, isF ? 3.8 : 2.7, 0, Math.PI * 2); ctx.fill();
        richText(ctx, isF ? 'F' : `${Math.abs(mult)}F`, mx, oy + 12, `700 ${compact ? 7.8 : 9}px ${FONT_MONO}`, isF ? toneColor('#f59e0b', dark) : (dark ? '#94a3b8' : '#475569'));
      }

      drawMetalRect(ctx, ox - 4, oy + elH - 2, 8, Math.max(4, railY - (oy + elH - 2)), { tone: 'steel', dir: 'h', radius: 1 });
      drawMetalRect(ctx, ox - 14, railY - 4, 28, 5, { tone: 'dark', radius: 2 });
      drawBrassPin(ctx, ox + 9, railY - 1.5, 2.6);
      drawMetalRect(ctx, ox - 9, oy - elH - 5, 18, 6, { tone: 'dark', radius: 2 });
      drawMetalRect(ctx, ox - 9, oy + elH - 1, 18, 6, { tone: 'dark', radius: 2 });

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.35 : 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ox, oy - elH); ctx.lineTo(ox, oy + elH); ctx.stroke();
      ctx.restore();

      if (optic === 'concave') {
        const curveDepth = 9;
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.58)' : 'rgba(71,85,105,0.62)';
        ctx.lineWidth = 1.1;
        for (let i = 0; i <= 14; i++) {
          const hy = oy - elH + (i / 14) * (2 * elH);
          const norm = (hy - oy) / elH;
          const hx = ox + (1 - norm * norm) * curveDepth - curveDepth * 0.45;
          ctx.beginPath(); ctx.moveTo(hx + 2, hy); ctx.lineTo(hx + 9, hy - 5); ctx.stroke();
        }
        ctx.strokeStyle = dark ? '#64748b' : '#334155';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox - curveDepth * 0.45 + 2, oy - elH);
        ctx.quadraticCurveTo(ox + curveDepth * 1.55 + 2, oy, ox - curveDepth * 0.45 + 2, oy + elH);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(ox - curveDepth * 0.45, oy - elH);
        ctx.quadraticCurveTo(ox + curveDepth * 1.55, oy, ox - curveDepth * 0.45, oy + elH);
        ctx.stroke();
      } else {
        const halfThick = clamp(fPx * 0.14, 9, 15);
        const lg = ctx.createLinearGradient(ox - halfThick, oy - elH, ox + halfThick, oy + elH);
        lg.addColorStop(0, rgbaFromHex('#7dd3fc', dark ? 0.36 : 0.44));
        lg.addColorStop(0.42, rgbaFromHex('#38bdf8', dark ? 0.18 : 0.24));
        lg.addColorStop(1, rgbaFromHex('#0284c7', dark ? 0.38 : 0.46));
        ctx.fillStyle = lg;
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(ox, oy - elH);
        ctx.quadraticCurveTo(ox + halfThick, oy, ox, oy + elH);
        ctx.quadraticCurveTo(ox - halfThick, oy, ox, oy - elH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(pRailL.x - 10, topLim, pRailR.x - pRailL.x + 20, railY - topLim);
      ctx.clip();

      const rayStep = st.rayStep || 'ray1';
      const showRay1 = rayStep === 'ray1' || rayStep === 'both';
      const showRay2 = rayStep === 'ray2' || rayStep === 'both';
      const focusX = optic === 'concave' ? ox - fPx : ox + fPx;
      if (showRay1) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.15;
        ctx.beginPath();
        ctx.moveTo(objX, objTipY);
        ctx.lineTo(ox, objTipY);
        if (!isVirtual) {
          ctx.lineTo(imgX, imgY);
          ctx.stroke();
          drawMidArrow(ctx, objX, objTipY, ox, objTipY, '#f59e0b', 0.50, 5.8);
          drawMidArrow(ctx, ox, objTipY, imgX, imgY, '#f59e0b', 0.56, 5.8);
        } else {
          const dx1 = focusX - ox;
          const dy1 = oy - objTipY;
          ctx.lineTo(ox + dx1 * 2.8, objTipY + dy1 * 2.8);
          ctx.stroke();
          drawMidArrow(ctx, objX, objTipY, ox, objTipY, '#f59e0b', 0.50, 5.8);
          drawMidArrow(ctx, ox, objTipY, focusX, oy, '#f59e0b', 0.58, 5.8);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.78);
          ctx.lineWidth = 1.7;
          ctx.beginPath(); ctx.moveTo(ox, objTipY); ctx.lineTo(imgX, imgY); ctx.stroke();
          ctx.restore();
        }
      }

      if (showRay2) {
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(objX, objTipY);
        ctx.lineTo(ox, oy);
        if (!isVirtual) {
          ctx.lineTo(imgX, imgY);
          ctx.stroke();
          drawMidArrow(ctx, objX, objTipY, ox, oy, '#0ea5e9', 0.50, 5.6);
          drawMidArrow(ctx, ox, oy, imgX, imgY, '#0ea5e9', 0.56, 5.6);
        } else {
          const dir = optic === 'concave' ? -1 : 1;
          ctx.lineTo(ox + dir * 2.8 * fPx, oy + (objH / k) * 2.8);
          ctx.stroke();
          drawMidArrow(ctx, objX, objTipY, ox, oy, '#0ea5e9', 0.50, 5.6);
          drawMidArrow(ctx, ox, oy, ox + dir * fPx, oy + objH / k, '#0ea5e9', 0.62, 5.6);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = rgbaFromHex('#0ea5e9', 0.78);
          ctx.lineWidth = 1.7;
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(imgX, imgY); ctx.stroke();
          ctx.restore();
        }
      }
      // Animated photon pulses traveling along active principal ray(s)
      const pT = st.t || 0;
      const drawPulseSeg = (ax, ay, bx, by, col) => {
        for (let pk = 0; pk < 2; pk++) {
          const u = (((pT * 0.55) + pk * 0.5) % 1 + 1) % 1;
          const px = ax + (bx - ax) * u;
          const py = ay + (by - ay) * u;
          ctx.fillStyle = rgbaFromHex(col, 0.42);
          ctx.beginPath(); ctx.arc(px, py, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px, py, 2.0, 0, Math.PI * 2); ctx.fill();
        }
      };
      if (showRay1) {
        drawPulseSeg(objX, objTipY, ox, objTipY, '#f59e0b');
        if (!isVirtual) drawPulseSeg(ox, objTipY, imgX, imgY, '#f59e0b');
      }
      if (showRay2) {
        drawPulseSeg(objX, objTipY, ox, oy, '#0ea5e9');
        if (!isVirtual) drawPulseSeg(ox, oy, imgX, imgY, '#0ea5e9');
      }
      ctx.restore();

      // Positioned lab projection screen for real images; observer eye icon for virtual images
      if (!isVirtual) {
        const scrTop = Math.min(oy - 14, imgY - 12);
        const scrBot = Math.max(oy + 14, imgY + 14);
        ctx.save();
        drawMetalRect(ctx, imgX - 3, scrBot, 6, Math.max(4, railY - scrBot), { tone: 'steel', dir: 'h', radius: 1 });
        drawMetalRect(ctx, imgX - 11, railY - 4, 22, 5, { tone: 'dark', radius: 2 });
        ctx.fillStyle = dark ? 'rgba(226,232,240,0.12)' : 'rgba(15,23,42,0.06)';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(imgX - 9, scrTop, 18, scrBot - scrTop, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        richText(ctx, 'Perde', imgX, scrTop - 7, `700 8.5px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155');
      } else {
        const eyeX = optic === 'concave' ? Math.max(pRailL.x + 26, objX - 34) : Math.min(pRailR.x - 26, ox + fPx * 1.15);
        const eyeY = oy - objH * 0.45;
        const lookDir = optic === 'concave' ? 1 : -1;
        ctx.save();
        ctx.translate(eyeX, eyeY);
        ctx.scale(lookDir, 1);
        ctx.fillStyle = dark ? 'rgba(248,250,252,0.92)' : '#ffffff';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.quadraticCurveTo(-1, -8.5, -11, -3.5);
        ctx.quadraticCurveTo(-1, 8.5, 11, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(4, 0, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(4.8, 0, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        richText(ctx, 'Gözlemci', eyeX, eyeY + 14, `700 8.2px ${FONT_MONO}`, dark ? '#cbd5e1' : '#475569');
      }

      if (showRay1 && showRay2) {
        ctx.fillStyle = rgbaFromHex('#a855f7', 0.30);
        ctx.beginPath(); ctx.arc(imgX, imgY, 6.5, 0, Math.PI * 2); ctx.fill();
      }

      drawArrowPx(ctx, objX, oy, objX, objTipY, '#22c55e', 3.6, 8);
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(objX, objTipY - 2.2, 2.3, 3.8, 0, 0, Math.PI * 2); ctx.fill();
      const objW = lab.toWorld(objX, objTipY - 12);
      lab.queueLabel('Cisim', objW.x, objW.y + 0.25, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });

      if (isVirtual) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(imgX, oy); ctx.lineTo(imgX, imgY + 6); ctx.stroke();
        ctx.restore();
        drawArrowPx(ctx, imgX, imgY + 12, imgX, imgY, '#a855f7', 3.2, 8.2, { outline: false });
      } else {
        drawArrowPx(ctx, imgX, oy, imgX, imgY, '#a855f7', 3.8, 8.5);
      }
      const flameDir = imgY < oy ? -1 : 1;
      ctx.fillStyle = rgbaFromHex('#fde047', isVirtual ? 0.72 : 0.92);
      ctx.beginPath(); ctx.ellipse(imgX, imgY + flameDir * 2.2, 2.2, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const imgW = lab.toWorld(imgX, imgY + flameDir * 14);
      lab.queueLabel(isVirtual ? `Sanal (${fmt(Math.abs(m), 1)}×)` : `Gerçek (${fmt(Math.abs(m), 1)}×)`, imgW.x, imgW.y, {
        color: toneColor('#a855f7', dark), size: 10.5, bold: true
      });

      const stepTag = rayStep === 'ray1'
        ? 'Adım 1: Paralel ışın F’den geçer'
        : rayStep === 'ray2'
          ? (optic === 'concave' ? 'Adım 2: Tepe ışını simetrik yansır' : 'Adım 2: Optik merkez ışını sapmaz')
          : 'Adım 3: Kesişimde görüntü oluşur';
      drawStagePill(lab, 'top', `${optic === 'concave' ? 'Çukur Ayna' : 'İnce Kenarlı Mercek'} · ${z.label} · ${stepTag}`, '#0ea5e9', dark, { fontSize: 9.4, height: 21 });
      const sizeWord = Math.abs(Math.abs(m) - 1) < 0.05 ? 'EŞİT (1×)' : Math.abs(m) > 1 ? `BÜYÜK (${fmt(Math.abs(m), 1)}×)` : `KÜÇÜK (${fmt(Math.abs(m), 1)}×)`;
      drawStagePill(lab, 'bottom', `Tür: ${isVirtual ? 'SANAL (Perdeye Düşmez)' : 'GERÇEK (Perdeye Düşer)'}  ·  Yön: ${m >= 0 ? 'DÜZ' : 'TERS'}  ·  Boy: ${sizeWord}`, isVirtual ? '#a855f7' : '#22c55e', dark, { fontSize: 9.2, height: 20 });

      const zoneKeys = ['3', '2', '1.5', '0.6'];
      const objHandleW = lab.toWorld(objX, (oy + objTipY) * 0.5);
      lab.registerHandle(
        'support_optic_obj',
        objHandleW.x,
        objHandleW.y,
        (wx) => {
          const sx = lab.toScreen(wx, objHandleW.y).x;
          const ratio = (ox - sx) / Math.max(12, fPx);
          let best = '3';
          let bestDist = Infinity;
          for (const zk of zoneKeys) {
            const d = Math.abs(ratio - Number(zk));
            if (d < bestDist) { bestDist = d; best = zk; }
          }
          if (st.zone !== best) {
            st.zone = best;
            st.syncUI?.();
          }
        },
        { radius: 20, color: '#22c55e', hint: '⇄ Cismi bölgeye sürükle' }
      );
    }
  },

  /* =========================================================================
     FİZ.11.1.2-destek : Serbest Düşme Adım Adım (h = ½·g·t²)
     ========================================================================= */
  {
    code: 'FİZ.11.1.2-destek',
    outcomeCode: 'FİZ.11.1.2',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 11.1.2 Destekleme',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    title: 'Temel Serbest Düşme',
    outcome: 'Hava direncinin ihmal edildiği ortamda serbest düşen cismin eşit zaman aralıklarında aldığı yolları ve hız artışını analiz eder.',
    context: 'Bir gözlem kulesinden ilk hızsız bırakılan farklı kütleli cisimlerin her saniyedeki hız değişimi ve aldığı yol adım adım ölçülerek karşılaştırılır.',
    misconception: 'Ağır cisimler hafif cisimlerden daha büyük ivmeyle düşer ve serbest düşen cisim her saniyede eşit yol alır.',
    boundary: 'Hava direncinin ihmal edildiği ve yer çekimi ivmesinin yüksekliğe bağlı değişmediği sabit g varsayımı.',
    probe: {
      question: 'Hava direncinin ihmal edildiği ortamda (g = 10 m/s²) serbest bırakılan bir cisim 3 s sonunda kaç metre düşer?',
      options: ['15 m', '30 m', '45 m', '90 m'],
      correct: 2,
      explanation: 'Serbest düşmede h = ½·g·t² = 0,5 × 10 × 3² = 45 m yol alınır.'
    },
    steps: [
      'Tahmin Et: Hava direncinin ihmal edildiği ortamda 1 kg ve 10 kg kütleli iki cisim aynı yükseklikten serbest bırakılırsa hangisi daha hızlı düşer?',
      'Gözle: Düşme süresini 1 s, 2 s ve 3 s yapıp alınan yolları (5 m, 20 m, 45 m) kaydet; kütleyi 1 kg ile 10 kg arasında değiştir ve yer çekimini Ay (1,62 m/s²) ile karşılaştır.',
      'Açıkla: Hava direnci yokken serbest düşme hızının ve alınan yolun kütleden neden bağımsız olduğunu, ancak yer çekimi ivmesine nasıl bağlı olduğunu açıkla.'
    ],
    legend: [
      { color: '#38bdf8', label: 'Anlık Hız (v⃗)' },
      { color: '#f59e0b', label: 'Yer Çekimi (g)' }
    ],
    controls: [
      { id: 'timeS', label: 'Geçen süre', unit: 's', min: 0.5, max: 4.0, step: 0.5, default: 2.0 },
      { id: 'gVal', label: 'Yer çekimi', unit: 'm/s²', min: 1.6, max: 10.0, step: 0.2, default: 10.0 },
      { id: 'massKg', label: 'Cisim kütlesi', unit: 'kg', min: 1, max: 10, step: 1, default: 2 }
    ],
    presets: [
      { label: 'Dünya', values: { timeS: 2.0, gVal: 10.0, massKg: 2 } },
      { label: '3 Saniye Düşüş', values: { timeS: 3.0, gVal: 10.0, massKg: 5 } },
      { label: 'Ay Yüzeyi', values: { timeS: 3.0, gVal: 1.6, massKg: 2 } }
    ],
    init(st) {
      st.timeS = st.timeS ?? 2.0;
      st.gVal = st.gVal ?? 10.0;
      st.massKg = st.massKg ?? 2;
      st.t = 0;
      st.simT = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const tMax = clamp(Number(st.timeS) || 2, 0.5, 4.0);
      st.simT = Math.min(tMax, st.simT + Math.max(0, dt));
      st.finished = st.simT >= tMax;
    },
    measure(st) {
      const tS = clamp(Number(st.timeS) || 2, 0.5, 4.0);
      const g = clamp(Number(st.gVal) || 10, 1.6, 10.0);
      const h = 0.5 * g * tS * tS;
      const v = g * tS;
      const mass = clamp(Number(st.massKg) || 2, 1, 10);
      return {
        metrics: [
          { label: 'Düşülen Yol (h)', value: fmt(h, 1), unit: 'm', accent: 'cyan' },
          { label: 'Anlık Hız (v)', value: fmt(v, 1), unit: 'm/s', accent: 'emerald' },
          { label: 'İvme (g)', value: fmt(g, 1), unit: 'm/s²', accent: 'amber' },
          { label: 'Ağırlık', value: fmt(mass * g, 1), unit: 'N' }
        ],
        plot: {
          title: 'Düşülen Yol – Zaman',
          xLabel: 't (s)',
          yLabel: 'h (m)',
          xMin: 0, xMax: 4, yMin: 0, yMax: 85,
          curve: Array.from({ length: 17 }, (_, i) => {
            const tt = i * 0.25;
            return { x: tt, y: 0.5 * g * tt * tt };
          }),
          point: { x: tS, y: h }
        },
        headers: ['t (s)', 'g (m/s²)', 'h (m)', 'v (m/s)', 'm (kg)', 'Ağırlık (N)'],
        row: [fmt(tS, 1), fmt(g, 1), fmt(h, 1), fmt(v, 1), fmt(mass, 1), fmt(mass * g, 1)]
      };
    },
    render2D(lab, st) {
      const { ctx } = lab;
      const dark = Boolean(lab.isDark);
      const tS = clamp(Number(st.timeS) || 2, 0.5, 4.0);
      const curT = Number.isFinite(st.simT) ? clamp(st.simT, 0, tS) : tS;
      const g = clamp(Number(st.gVal) || 10, 1.6, 10.0);
      const m = clamp(Number(st.massKg) || 2, 1, 10);
      const hMax = 80;
      const h = 0.5 * g * curT * curT;
      const v = g * curT;

      lab.setView(4, 40, 124, 'm', 98);
      lab.drawStudioBay({ mode: 'mechanics' });
      const bTL = lab.toScreen(-50, 87);
      const bBR = lab.toScreen(58, -7);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 13, accent: '#0ea5e9', gridStep: 24, bolts: true, bezel: 4
      });

      // Brushed steel graduated drop tower with electromagnetic release arm & baseplate
      const xTower = -26;
      const pTop = lab.toScreen(xTower, hMax);
      const pBot = lab.toScreen(xTower, 0);
      studioArt.metal(ctx,pTop.x-4,pTop.y-14,lab.toScreen(-6,0).x-pTop.x+25,9);
      const pBallX = lab.toScreen(-6, 0).x;
      const ballR = clamp(9 + m * 0.55, 10, 15);
      const baseTop = pBot.y + ballR + 5;
      drawContactShadow(ctx, pTop.x + 24, baseTop + 8, 62, 7, 0.36);
      drawMetalRect(ctx, pTop.x - 24, baseTop, pBallX-pTop.x+62, 12, { tone: 'dark', radius: 4 });
      drawMetalRect(ctx, pTop.x - 8, pTop.y - 6, 16, baseTop - pTop.y + 8, { tone: 'steel', radius: 4 });
      drawMetalRect(ctx, pTop.x + 4, pTop.y - 6, pBallX - pTop.x + 6, 10, { tone: 'brass', radius: 3 });
      for(let i=0;i<5;i++)studioArt.metal(ctx,pBallX-13,pTop.y-18+i*3,26,3,true);
      studioArt.metal(ctx,pBallX-26,baseTop-5,52,5);
      studioArt.knurl(ctx,pBallX-11,pTop.y-5,22,6);
      for(const d of [-1,1]){
        studioArt.metal(ctx,pBallX+d*14-2,pTop.y-18,4,16);
        studioArt.collar(ctx,pBallX+d*14,pTop.y-12,4,5);
      }
      studioArt.metal(ctx,pBallX-32,baseTop,64,5,true);
      for(const d of [-1,1])studioArt.collar(ctx,pBallX+d*19,baseTop-2,3.7,6,true);
      for(const d of [-1,1])studioArt.knurl(ctx,pBallX+d*22-5,baseTop,10,9);
      for(let y=pTop.y+18;y<pBot.y-12;y+=32)studioArt.collar(ctx,pTop.x,y,4,4);
      studioArt.collar(ctx,pTop.x,pTop.y,11,6);
      drawStatusLED(ctx, pBallX, pTop.y - 1, 3.2, curT < 0.08 ? '#ef4444' : '#22c55e', true, dark);

      // Graduated ruler ticks on the tower every 10 m
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.45)' : 'rgba(51,65,85,0.45)';
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.font = `600 8.8px ${FONT_MONO}`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let d = 0; d <= 80; d += 10) {
        const py = lab.toScreen(xTower, hMax - d).y;
        ctx.beginPath(); ctx.moveTo(pTop.x - 8, py); ctx.lineTo(pTop.x - 15, py); ctx.stroke();
        if (d % 20 === 0) ctx.fillText(`${d}m`, pTop.x - 18, py);
      }
      // Vertical dashed drop axis
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.35);
      ctx.beginPath(); ctx.moveTo(pBallX, pTop.y + 6); ctx.lineTo(pBallX, pBot.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Photogate sensor brackets & strobe snapshots triggered as the ball falls past each whole second
      for (let sec = 1; sec <= Math.floor(tS); sec++) {
        const dropSec = 0.5 * g * sec * sec;
        if (dropSec > hMax) continue;
        const passed = curT >= sec - 0.01;
        const pS = lab.toScreen(-6, hMax - dropSec);
        drawMetalRect(ctx, pTop.x + 8, pS.y - 3, pS.x - pTop.x - 22, 6, { tone: 'dark', radius: 2 });
        drawStatusLED(ctx, pS.x - 14, pS.y, 3.2, passed ? '#22c55e' : '#64748b', passed, dark);
        if (passed) {
          drawShadedSphere(ctx, pS.x, pS.y, 6.5, '#38bdf8', { glow: 0.3 });
          drawPill(ctx, pS.x + 68, pS.y, `t=${sec}s · ${fmt(dropSec, 1)} m`, '#38bdf8', dark, { fontSize: 9.2, height: 17, mono: true });
        }
      }

      // Active falling sphere (radius scaled mildly with mass) & velocity arrow
      const curY = Math.max(0, hMax - h);
      const pCur = lab.toScreen(-6, curY);
      studioArt.dome(ctx,pCur.x,pCur.y,ballR,'#f6b340');
      if (v > 0.3) {
        drawArrowPx(ctx, pCur.x, pCur.y + ballR, pCur.x, pCur.y + ballR + Math.min(58, v * 1.4), '#10b981', 3.2, 8.5, { outline: true });
      }

      // Right telemetry column: 3 recessed digital studio meters
      const mW = 114, mH = 54, mX = bBR.x - mW - 14;
      drawDigitalMeter(ctx, mX, bTL.y + 18, mW, mH, {
        title: 'DÜŞÜLEN YOL h', value: fmt(h, 1), unit: 'm', accent: '#38bdf8', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, bTL.y + 82, mW, mH, {
        title: 'ANLIK HIZ v', value: fmt(v, 1), unit: 'm/s', accent: '#10b981', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, bTL.y + 146, mW, mH, {
        title: 'SÜRE t', value: fmt(curT, 1), unit: 's', accent: '#f59e0b', dark, radius: 9
      });

      lab.registerHandle('drop_time', -6, curY, (_wx, wy) => {
        const dropH = clamp(hMax - wy, 0.5 * g * 0.25, 0.5 * g * 16);
        st.timeS = clamp(Math.round(Math.sqrt((2 * dropH) / g) * 2) / 2, 0.5, 4.0);
        st.simT = st.timeS;
        st.finished = true;
        st.syncUI?.();
      }, { color: '#f59e0b', radius: 15, hint: '⇅ Topu sürükleyerek düşme süresini (t) değiştir' });

      drawStagePill(lab, 'bottom', `g = ${fmt(g, 1)} m/s² · Kütle: ${m} kg · Eşit sürede yollar 1 : 3 : 5 oranında artar`, '#10b981', dark, { fontSize: 9.5, height: 20 });
    }
  },

  /* =========================================================================
     FİZ.11.3.5-destek : Işığın Kırılması ve Normal Yaklaşımı (Snell Temeli)
     ========================================================================= */
  {
    code: 'FİZ.11.3.5-destek',
    outcomeCode: 'FİZ.11.3.5',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 11.3.5 Destekleme',
    grade: 11,
    theme: 'Optik',
    title: 'Işığın Kırılması ve Normal Yaklaşımı',
    outcome: 'Işığın kırıcılık indisi farklı ortamlardan geçişinde normale yaklaşma ve normalden uzaklaşma kuralını uygular.',
    context: 'Su dolu bir bardağa konulan kaşığın kırık görünmesi veya havuz tabanının daha sığ algılanması, ışığın farklı saydam ortamlara geçerken yön ve sürat değiştirmesi üzerinden adım adım modellenir.',
    misconception: 'Işık az yoğun ortamdan çok yoğun ortama geçerken normalden uzaklaşır ve hızı artar.',
    boundary: 'Homojen ve izotrop saydam ortamlar ile düzlem ayırıcı yüzeyde tek renkli ışık ışını varsayımı.',
    probe: {
      question: 'Havadan (n₁ = 1,0) cama (n₂ = 1,5) 45° geliş açısıyla gelen bir ışık ışını cam ortamına geçerken nasıl kırılır?',
      options: ['Normalden uzaklaşır ve hızlanır', 'Normale yaklaşır ve yavaşlar', 'Doğrultu değiştirmeden geçer', 'Tam yansıma yapar'],
      correct: 1,
      explanation: 'Az yoğun ortamdan çok yoğun ortama geçen ışının hızı azalır (v = c/n) ve kırılan ışın normale yaklaşır (θ₂ < θ₁).'
    },
    steps: [
      'Tahmin Et: Işın az yoğun ortamdan (hava) çok yoğun ortama (su veya cam) geçerken normale yaklaşır mı yoksa normalden uzaklaşır mı? Dik gelirse ne olur?',
      'Gözle: Hava → su (n₂ = 1,33) ve hava → cam (n₂ = 1,50) geçişlerinde kırılma açısını (θ₂) kaydet; ardından geliş açısını 0° yaparak ışının doğrultusunu incele.',
      'Açıkla: Snell kırılma yasasına göre ortamın kırıcılık indisi büyüdükçe ışının normale neden daha fazla yaklaştığını ve dik gelişte neden sapmadığını açıkla.'
    ],
    legend: [
      { color: '#ef4444', label: 'Gelen Işın' },
      { color: '#38bdf8', label: 'Kırılan Işın' },
      { color: '#94a3b8', label: 'Yüzey Normali' }
    ],
    controls: [
      { id: 'thetaI', label: 'Geliş açısı', unit: '°', min: 0, max: 75, step: 5, default: 45 },
      { id: 'n1', label: 'Üst ortam indisi', unit: '', min: 1.0, max: 1.6, step: 0.01, default: 1.0 },
      { id: 'n2', label: 'Alt ortam indisi', unit: '', min: 1.0, max: 1.8, step: 0.01, default: 1.5 }
    ],
    presets: [
      { label: 'Hava → Su', values: { thetaI: 45, n1: 1.0, n2: 1.33 } },
      { label: 'Hava → Cam', values: { thetaI: 45, n1: 1.0, n2: 1.5 } },
      { label: 'Cam → Hava', values: { thetaI: 30, n1: 1.5, n2: 1.0 } },
      { label: 'Dik Geliş', values: { thetaI: 0, n1: 1.0, n2: 1.5 } }
    ],
    init(st) {
      st.thetaI = st.thetaI ?? 45;
      st.n1 = st.n1 ?? 1.0;
      st.n2 = st.n2 ?? 1.5;
      st.t = 0;
    },
    update() {},
    measure(st) {
      const thI = clamp(Number(st.thetaI) || 0, 0, 75);
      const n1 = clamp(Number(st.n1) || 1.0, 1.0, 1.6);
      const n2 = clamp(Number(st.n2) || 1.5, 1.0, 1.8);
      const radI = (thI * Math.PI) / 180;
      const sinR = (n1 / n2) * Math.sin(radI);
      const isTIR = sinR >= 1 - 1e-6;
      const radR = isTIR ? radI : Math.asin(clamp(sinR, 0, 1));
      const thR = (radR * 180) / Math.PI;
      const speedRatio = n1 / n2;
      return {
        metrics: [
          { label: isTIR ? 'Tam Yansıma (θ_y)' : 'Kırılma Açısı (θ₂)', value: fmt(thR, 1), unit: '°', accent: isTIR ? 'rose' : 'cyan' },
          { label: isTIR ? 'Durum' : 'Sapma (θ₁ − θ₂)', value: isTIR ? 'Tam Yansıma' : fmt(thI - thR, 1), unit: isTIR ? '' : '°', accent: 'amber' },
          { label: 'Hız Oranı (v₂ / v₁)', value: fmt(speedRatio, 2), unit: '', accent: 'emerald' }
        ],
        plot: {
          title: 'Kırılma Açısı – Geliş Açısı',
          xLabel: 'θ₁ (°)',
          yLabel: 'θ₂ (°)',
          xMin: 0, xMax: 75, yMin: 0, yMax: 90,
          curve: Array.from({ length: 16 }, (_, i) => {
            const a = i * 5;
            const sr = (n1 / n2) * Math.sin((a * Math.PI) / 180);
            const r = sr >= 1 ? 90 : (Math.asin(clamp(sr, 0, 1)) * 180) / Math.PI;
            return { x: a, y: r };
          }),
          point: { x: thI, y: isTIR ? 90 : thR }
        },
        headers: ['θ₁ (°)', 'n₂', 'θ₂ (°)', 'v₂/v₁'],
        row: [fmt(thI, 0), fmt(n2, 2), isTIR ? 'Tam Y.' : fmt(thR, 1), fmt(speedRatio, 2)]
      };
    },
    render2D(lab, st) {
      const { ctx } = lab;
      const dark = Boolean(lab.isDark);
      const thI = clamp(Number(st.thetaI) || 0, 0, 75);
      const n1 = clamp(Number(st.n1) || 1.0, 1.0, 1.6);
      const n2 = clamp(Number(st.n2) || 1.5, 1.0, 1.8);
      const radI = (thI * Math.PI) / 180;
      const sinR = (n1 / n2) * Math.sin(radI);
      const isTIR = sinR >= 1 - 1e-6;
      const radR = isTIR ? radI : Math.asin(clamp(sinR, 0, 1));
      const thR = (radR * 180) / Math.PI;

      lab.setView(0.8, 0, 15.2, '', 8.8);
      lab.drawStudioBay({ mode: 'optics' });
      const bTL = lab.toScreen(-6.2, 3.45);
      const bBR = lab.toScreen(7.8, -3.45);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 13, accent: '#38bdf8', gridStep: 24, bolts: true, bezel: 4
      });

      const pO = lab.toScreen(-0.4, 0);
      const tankLeft = bTL.x + 14;
      const tankW = (bBR.x - 144) - tankLeft;

      // Subtle tint for upper optical medium when n1 > 1.02
      if (n1 > 1.02) {
        drawGlassSlab(ctx, tankLeft, bTL.y + 12, tankW, pO.y - bTL.y - 12, {
          dark, tint: n1 > 1.42 ? '#38bdf8' : '#06b6d4', alpha: clamp(0.10 + (n1 - 1) * 0.28, 0.08, 0.34)
        });
      }
      // Realistic lower optical glass/water slab
      drawGlassSlab(ctx, tankLeft, pO.y, tankW, bBR.y - pO.y - 12, {
        dark, tint: n2 > 1.42 ? '#38bdf8' : '#06b6d4', alpha: clamp(0.16 + (n2 - 1) * 0.28, 0.14, 0.42)
      });
      const ruleText = thI < 0.5
        ? 'Dik geliş · Doğrultu değişmez'
        : isTIR
          ? 'Tam Yansıma (θ₁ > θ_s)'
          : n2 > n1
            ? 'Normale yaklaşır (θ₂ < θ₁)'
            : n2 < n1
              ? 'Normalden uzaklaşır (θ₂ > θ₁)'
              : 'Eş indisli · Sapmaz';
      drawPill(ctx, tankLeft + tankW * 0.5, bTL.y + 26, `n₁=${fmt(n1, 2)} → n₂=${fmt(n2, 2)} · ${ruleText}`, isTIR ? '#fb7185' : (n2 < n1 ? '#f59e0b' : '#22d3ee'), dark, { fontSize: 10, height: 22 });

      // Precision circular optical goniometer protractor centered at incidence point
      const gR = Math.min(118, (bBR.y - pO.y) * 0.86);
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.34)' : 'rgba(51,65,85,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pO.x, pO.y, gR, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(pO.x, pO.y, gR * 0.52, 0, Math.PI * 2); ctx.stroke();
      for (let deg = 0; deg < 360; deg += 15) {
        const rA = (deg * Math.PI) / 180;
        const major = deg % 30 === 0;
        ctx.beginPath();
        ctx.moveTo(pO.x + Math.cos(rA) * (gR - (major ? 10 : 5)), pO.y + Math.sin(rA) * (gR - (major ? 10 : 5)));
        ctx.lineTo(pO.x + Math.cos(rA) * gR, pO.y + Math.sin(rA) * gR);
        ctx.stroke();
      }
      // Normal line
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pO.x, bTL.y + 18); ctx.lineTo(pO.x, bBR.y - 18); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 9.5px ${FONT_UI}`;
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'left';
      ctx.fillText('Normal (N)', pO.x + 7, bTL.y + 30);
      ctx.restore();

      // Angle wedges for θ₁ and θ₂
      if (thI > 2) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex('#ef4444', 0.22);
        ctx.beginPath();
        ctx.moveTo(pO.x, pO.y);
        ctx.arc(pO.x, pO.y, 44, -Math.PI * 0.5 - radI, -Math.PI * 0.5);
        ctx.closePath(); ctx.fill();
        if (!isTIR) {
          ctx.fillStyle = rgbaFromHex('#22d3ee', 0.24);
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.arc(pO.x, pO.y, 44, Math.PI * 0.5 - radR, Math.PI * 0.5);
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = rgbaFromHex('#fb7185', 0.24);
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.arc(pO.x, pO.y, 44, -Math.PI * 0.5, -Math.PI * 0.5 + radI);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      const rayLen = 2.95;
      const srcW = { x: -0.4 - rayLen * Math.sin(radI), y: rayLen * Math.cos(radI) };
      const dstW = { x: -0.4 + rayLen * Math.sin(radR), y: -rayLen * Math.cos(radR) };
      const reflW = { x: -0.4 + rayLen * (isTIR ? 0.96 : 0.72) * Math.sin(radI), y: rayLen * (isTIR ? 0.96 : 0.72) * Math.cos(radI) };
      const pSrc = lab.toScreen(srcW.x, srcW.y);
      const pDst = lab.toScreen(dstW.x, dstW.y);
      const pRefl = lab.toScreen(reflW.x, reflW.y);

      // Soft laser bloom + crisp core rays + Fresnel or TIR reflection
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgbaFromHex('#ef4444', 0.26); ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(pSrc.x, pSrc.y); ctx.lineTo(pO.x, pO.y); ctx.stroke();
      if (isTIR) {
        ctx.strokeStyle = rgbaFromHex('#fb7185', 0.28); ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pRefl.x, pRefl.y); ctx.stroke();
      } else {
        ctx.strokeStyle = rgbaFromHex('#22d3ee', 0.26); ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pDst.x, pDst.y); ctx.stroke();
        if (Math.abs(n2 - n1) > 0.02 && thI > 0) {
          ctx.strokeStyle = rgbaFromHex('#ef4444', 0.28); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(pO.x, pO.y); ctx.lineTo(pRefl.x, pRefl.y); ctx.stroke();
        }
      }
      ctx.restore();

      drawArrowPx(ctx, pSrc.x, pSrc.y, pO.x, pO.y, '#ef4444', 3.4, 9, { outline: true });
      if (isTIR) {
        drawArrowPx(ctx, pO.x, pO.y, pRefl.x, pRefl.y, '#fb7185', 3.4, 9, { outline: true });
      } else {
        drawArrowPx(ctx, pO.x, pO.y, pDst.x, pDst.y, '#22d3ee', 3.4, 9, { outline: true });
      }
      const pulseBase = (st.t || 0) * 0.85;
      for (let k = 0; k < 3; k++) {
        const uIn = (pulseBase + k / 3) % 1;
        drawShadedSphere(ctx, pSrc.x + (pO.x - pSrc.x) * uIn, pSrc.y + (pO.y - pSrc.y) * uIn, 3.6, '#fca5a5', { glow: 0.55 });
        const uOut = (pulseBase / (isTIR ? n1 : n2) + k / 3) % 1;
        const pEnd = isTIR ? pRefl : pDst;
        drawShadedSphere(ctx, pO.x + (pEnd.x - pO.x) * uOut, pO.y + (pEnd.y - pO.y) * uOut, 3.6, isTIR ? '#fda4af' : '#67e8f9', { glow: 0.55 });
      }

      // Machined aluminum laser diode housing rotated toward pO
      ctx.save();
      ctx.translate(pSrc.x, pSrc.y);
      ctx.rotate(Math.atan2(pO.y - pSrc.y, pO.x - pSrc.x));
      drawMetalRect(ctx, -28, -9, 32, 18, { tone: 'dark', radius: 4 });
      drawStatusLED(ctx, -18, 0, 3, '#ef4444', true, dark);
      ctx.restore();
      drawShadedSphere(ctx, pO.x, pO.y, 4.5, '#fef08a', { glow: 0.7 });

      // Right telemetry deck: 3 recessed digital studio meters
      const mW = 116, mH = 54, mX = bBR.x - mW - 14;
      drawDigitalMeter(ctx, mX, bTL.y + 18, mW, mH, {
        title: 'GELİŞ θ₁', value: fmt(thI, 0), unit: '°', accent: '#ef4444', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, bTL.y + 82, mW, mH, {
        title: isTIR ? 'YANSIMA θ_y' : 'KIRILMA θ₂', value: fmt(thR, 1), unit: '°', accent: isTIR ? '#fb7185' : '#22d3ee', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, bTL.y + 146, mW, mH, {
        title: 'HIZ v₂ / v₁', value: fmt(n1 / n2, 2), unit: '', accent: '#10b981', dark, radius: 9
      });

      lab.registerHandle('ray_angle', srcW.x, srcW.y, (wx, wy) => {
        const ang = Math.atan2(Math.max(0, -0.4 - wx), Math.max(0.2, wy)) * (180 / Math.PI);
        st.thetaI = clamp(Math.round(ang / 5) * 5, 0, 75);
        st.syncUI?.();
      }, { color: '#ef4444', radius: 15, hint: 'Lazer kaynağını sürükleyerek geliş açısını (θ₁) değiştir' });

      drawStagePill(lab, 'bottom', thI === 0 ? 'Dik gelen ışın kırılmadan geçer' : isTIR ? `Tam yansıma: n₁=${fmt(n1, 2)} > n₂=${fmt(n2, 2)} ve θ₁ > θ_s` : (n2 > n1 ? `Normale yaklaşır (n₁=${fmt(n1, 2)} < n₂=${fmt(n2, 2)}, θ₂ < θ₁)` : n2 < n1 ? `Normalden uzaklaşır (n₁=${fmt(n1, 2)} > n₂=${fmt(n2, 2)}, θ₂ > θ₁)` : 'Aynı ortam: Doğrultu değişmez'), isTIR ? '#fb7185' : '#10b981', dark, { fontSize: 9.5, height: 20 });
    }
  }
];
