/**
 * TYMM Fizik Laboratuvarı — 9. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.9.2.4-destek : İki Vektörün Adım Adım Toplanması (Kareli Düzlem)
 *  - FİZ.9.3.5-destek : Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti)
 *  - FİZ.9.3.7-destek : İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi)
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  DEG,
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawStatusLED,
  drawWoodBox,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const G = CONST.g;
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

function drawCornerRivets(ctx, f, inset = 8) {
  drawBrassPin(ctx, f.x + inset, f.y + inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + f.w - inset, f.y + inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + inset, f.y + f.h - inset, 2.6, 'steel');
  drawBrassPin(ctx, f.x + f.w - inset, f.y + f.h - inset, 2.6, 'steel');
}

function beginLabFrame(lab, opts = {}) {
  lab.setView(0, 0, 15.2, '', 8.6);
  const f = lab.drawScienceFrame(-7.26, 3.94, 7.26, -3.76, { radius: 14, ...opts });
  const ctx = lab.ctx;
  ctx.save();
  rrect(ctx, f.x, f.y, f.w, f.h, 14);
  ctx.clip();
  return f;
}

export const GRADE9_SUPPORT_SIMS = [
  /* =========================================================================
     FİZ.9.2.4-destek : İki Vektörün Adım Adım Toplanması (Kareli Düzlem)
     ========================================================================= */
  {
    code: 'FİZ.9.2.4-destek',
    outcomeCode: 'FİZ.9.2.4',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 9.2 Kuvvet ve Hareket — Destekleme: İki vektörün toplanmasıyla sınırlı rehberli uygulama',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'İki Vektörün Adım Adım Toplanması (Kareli Düzlem)',
    formula: 'R_x = A_x + B_x ,  R_y = A_y + B_y ,  |R⃗| = √(R_x² + R_y²)',
    skill: 'FBAB10 • İki Vektörü Kareli Düzlemde Uç Uca Ekleme',
    outcome: 'Kareli koordinat düzleminde yalnızca iki vektörü adım adım uç uca ekleyerek ve bileşenlerini toplayarak bileşke vektörü bulur.',
    context: 'Birden çok vektöre geçmeden önce iki vektörün yönüne dikkat ederek kare sayma yöntemiyle toplanmasını pekiştiren rehberli çalışmadır.',
    guide: [
      'Adım 1: A⃗ vektörünü başlangıç noktası (0, 0)’dan başlayarak kareleri sayıp çizin.',
      'Adım 2: B⃗ vektörünü doğrultusunu ve yönünü bozmadan A⃗’nın ok ucuna paralel taşıyın.',
      'Adım 3: Başlangıç noktası (0, 0)’dan B⃗’nin ucuna çizilen ok bileşke vektör R⃗’dir.'
    ],
    steps: [
      '“Rehber adımı” sürgüsünü 1 → 2 → 3 sırasıyla kaydırarak uç uca ekleme ve paralel taşıma sırasını izleyin.',
      'A⃗ = (3, 0) ve B⃗ = (0, 4) yapıp kareleri sayarak 3–4–5 dik üçgeninde |R⃗| = 5 br olduğunu görün.',
      'B_x değerini negatif seçerek zıt yönlü yatay bileşenlerin birbirinden çıkarıldığını doğrulayın.'
    ],
    misconception: 'Bileşke vektörü son vektörün ucundan başlangıca doğru (ters yönde) çizmek veya yönlere bakmadan uzunlukları doğrudan toplamak.',
    boundary: 'İki boyutta tam sayılı birim kare koordinatları içinde yalnızca iki vektör toplanır.',
    legend: [
      { color: '#ef4444', label: '1. Vektör (A⃗)' },
      { color: '#0ea5e9', label: '2. Vektör (B⃗)' },
      { color: '#22c55e', label: 'Bileşke (R⃗ = A⃗ + B⃗)' }
    ],
    controls: [
      { id: 'stepNo', label: 'Rehber adımı (1–3)', min: 1, max: 3, step: 1, default: 3, unit: '. adım' },
      { id: 'ax', label: 'A_x (yatay kare)', min: -5, max: 5, step: 1, default: 3, unit: 'br' },
      { id: 'ay', label: 'A_y (düşey kare)', min: -4, max: 4, step: 1, default: 1, unit: 'br' },
      { id: 'bx', label: 'B_x (yatay kare)', min: -5, max: 5, step: 1, default: 1, unit: 'br' },
      { id: 'by', label: 'B_y (düşey kare)', min: -4, max: 4, step: 1, default: 2, unit: 'br' }
    ],
    presets: [
      { label: '3–4–5 Dik Üçgeni', values: { stepNo: 3, ax: 3, ay: 0, bx: 0, by: 4 } },
      { label: 'Aynı Yönlü (Sağa)', values: { stepNo: 3, ax: 3, ay: 0, bx: 2, by: 0 } },
      { label: 'Zıt Yönlü Denge (R=0)', values: { stepNo: 3, ax: 4, ay: 2, bx: -4, by: -2 } },
      { label: 'Adım 1’den Başla', values: { stepNo: 1, ax: 3, ay: 1, bx: 1, by: 2 } }
    ],
    probe: {
      question: 'A⃗ = (4, 0) br ve B⃗ = (−1, 4) br iki vektörünün bileşkesi R⃗ = A⃗ + B⃗ kaç birimdir?',
      options: ['3 br', '4 br', '5 br', '9 br'],
      correct: 2,
      explanation: 'R_x = 4 + (−1) = 3 br, R_y = 0 + 4 = 4 br olur. |R⃗| = √(3² + 4²) = 5 br bulunur.'
    },
    init(st) {
      st.stepNo = st.stepNo ?? 3;
      st.ax = st.ax ?? 3;
      st.ay = st.ay ?? 1;
      st.bx = st.bx ?? 1;
      st.by = st.by ?? 2;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const ax = Math.round(clamp(st.ax ?? 3, -5, 5));
      const ay = Math.round(clamp(st.ay ?? 1, -4, 4));
      const bx = Math.round(clamp(st.bx ?? 1, -5, 5));
      const by = Math.round(clamp(st.by ?? 2, -4, 4));
      const rx = ax + bx;
      const ry = ay + by;
      const rMag = Math.hypot(rx, ry);
      const rDeg = rMag > 1e-4 ? ((Math.atan2(ry, rx) / DEG) + 360) % 360 : 0;
      const curveFn = (x) => Math.hypot(ax + x, ay + by);
      const b = sampleBounds(curveFn, -5, 5, [0, rMag]);
      return {
        metrics: [
          { label: 'Bileşke |R⃗|', value: fmt(rMag, 2), unit: 'br' },
          { label: 'Yatay (R_x)', value: `${ax} + (${bx}) = ${rx}`, unit: 'br' },
          { label: 'Düşey (R_y)', value: `${ay} + (${by}) = ${ry}`, unit: 'br' },
          { label: 'Yön Açısı', value: fmt(rDeg, 0), unit: '°' }
        ],
        headers: ['A⃗ (x, y)', 'B⃗ (x, y)', 'R_x', 'R_y', '|R⃗| (br)'],
        row: [`(${ax}, ${ay})`, `(${bx}, ${by})`, String(rx), String(ry), fmt(rMag, 2)],
        note: rMag < 1e-4
          ? 'İki vektör eşit büyüklükte ve zıt yönlü olduğu için bileşke sıfır (R⃗ = 0⃗) oldu.'
          : `Kareleri sayarak kontrol edin: başlangıçtan ${rx >= 0 ? `${rx} sağa` : `${-rx} sola`}, ${ry >= 0 ? `${ry} yukarı` : `${-ry} aşağı`}.`,
        plot: {
          title: 'B_x Değişirken Bileşke Büyüklüğü |R⃗|',
          xLabel: 'B_x bileşeni (br)',
          yLabel: '|R⃗| (br)',
          xMin: -5,
          xMax: 5,
          yMin: 0,
          yMax: Math.max(b.yMax, 6),
          curveFn,
          seriesLabel: '|A⃗ + B⃗|',
          point: { x: bx, y: curveFn(bx), label: `${fmt(rMag, 2)} br` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const stepNo = Math.round(clamp(st.stepNo ?? 3, 1, 3));
      const ax = Math.round(clamp(st.ax ?? 3, -5, 5));
      const ay = Math.round(clamp(st.ay ?? 1, -4, 4));
      const bx = Math.round(clamp(st.bx ?? 1, -5, 5));
      const by = Math.round(clamp(st.by ?? 2, -4, 4));
      const rx = ax + bx;
      const ry = ay + by;
      const rMag = Math.hypot(rx, ry);
      const rDeg = rMag > 1e-4 ? ((Math.atan2(ry, rx) / DEG) + 360) % 360 : 0;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const gridW = (f.w - pad * 3) * 0.65;
      const sideW = f.w - pad * 3 - gridW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const cardL = f.x + pad;

      drawCard(ctx, cardL, topY, gridW, hBox, dark, {
        radius: 12,
        title: '1×1 BİRİM KARELİ DÜZLEM (UÇ UCA EKLEME)',
        accent: '#0ea5e9'
      });
      drawStatusLED(ctx, cardL + gridW - 16, topY + 13, 3.3, '#0ea5e9', true, dark);

      const maxUnitX = Math.max(8, Math.abs(rx) + 1, Math.abs(ax) + 1, Math.abs(bx) + 1);
      const maxUnitY = Math.max(6, Math.abs(ry) + 1, Math.abs(ay) + 1, Math.abs(by) + 1);
      const innerX = cardL + 10;
      const innerY = topY + 28;
      const innerW = gridW - 20;
      const innerH = hBox - 38;
      const cell = Math.min((innerW - 22) / (maxUnitX * 2), (innerH - 22) / (maxUnitY * 2));
      const ox = innerX + innerW * 0.5;
      const oy = innerY + innerH * 0.5;
      const gx = (u) => ox + u * cell;
      const gy = (u) => oy - u * cell;

      // Clipped drafting board region
      ctx.save();
      rrect(ctx, innerX, innerY, innerW, innerH, 8);
      ctx.fillStyle = dark ? 'rgba(6, 14, 26, 0.70)' : 'rgba(255, 255, 255, 0.88)';
      ctx.fill();
      ctx.clip();

      // Unit grid squares
      for (let i = -maxUnitX; i <= maxUnitX; i++) {
        const major = i % 2 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.20)' : 'rgba(148,163,184,0.10)')
          : (major ? 'rgba(14,165,233,0.22)' : 'rgba(14,165,233,0.11)');
        ctx.lineWidth = major ? 1.05 : 0.7;
        ctx.beginPath();
        ctx.moveTo(gx(i), gy(-maxUnitY));
        ctx.lineTo(gx(i), gy(maxUnitY));
        ctx.stroke();
      }
      for (let j = -maxUnitY; j <= maxUnitY; j++) {
        const major = j % 2 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.20)' : 'rgba(148,163,184,0.10)')
          : (major ? 'rgba(14,165,233,0.22)' : 'rgba(14,165,233,0.11)');
        ctx.lineWidth = major ? 1.05 : 0.7;
        ctx.beginPath();
        ctx.moveTo(gx(-maxUnitX), gy(j));
        ctx.lineTo(gx(maxUnitX), gy(j));
        ctx.stroke();
      }

      // Translucent brass protractor ring centered at origin
      const protR = cell * Math.min(3.4, maxUnitY * 0.54);
      if (protR >= 24) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.055 : 0.065);
        ctx.strokeStyle = rgbaFromHex('#f59e0b', dark ? 0.28 : 0.34);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ox, oy, protR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ox, oy, protR * 0.86, 0, Math.PI * 2);
        ctx.strokeStyle = rgbaFromHex('#f59e0b', dark ? 0.14 : 0.18);
        ctx.stroke();
        for (let d = 0; d < 360; d += 15) {
          const rad = -d * DEG;
          const isMaj = d % 30 === 0;
          const r0 = protR * (isMaj ? 0.87 : 0.93);
          ctx.strokeStyle = rgbaFromHex('#f59e0b', isMaj ? 0.38 : 0.20);
          ctx.lineWidth = isMaj ? 1.1 : 0.7;
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(rad) * r0, oy + Math.sin(rad) * r0);
          ctx.lineTo(ox + Math.cos(rad) * protR, oy + Math.sin(rad) * protR);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Bold arrowed Cartesian axes + integer tick labels
      const axisCol = dark ? 'rgba(226,232,240,0.68)' : 'rgba(30,41,59,0.72)';
      drawArrowPx(ctx, gx(-maxUnitX) + 2, oy, gx(maxUnitX) - 2, oy, axisCol, 1.65, 6, { outline: false });
      drawArrowPx(ctx, ox, gy(-maxUnitY) - 2, ox, gy(maxUnitY) + 2, axisCol, 1.65, 6, { outline: false });
      richText(ctx, '+x', gx(maxUnitX) - 10, oy - 11, `700 8.8px ${FONT_MONO}`, axisCol);
      richText(ctx, '+y', ox + 12, gy(maxUnitY) + 9, `700 8.8px ${FONT_MONO}`, axisCol);

      const tickStep = cell < 16 ? 2 : 1;
      const tickFont = `600 ${clamp(cell * 0.36, 7.2, 8.8)}px ${FONT_MONO}`;
      const tickCol = dark ? 'rgba(148,163,184,0.75)' : 'rgba(51,65,85,0.72)';
      for (let i = -maxUnitX + 1; i <= maxUnitX - 1; i += tickStep) {
        if (i === 0) continue;
        const px = gx(i);
        ctx.strokeStyle = axisCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, oy - 2.6); ctx.lineTo(px, oy + 2.6); ctx.stroke();
        richText(ctx, String(i), px, oy + 9.5, tickFont, tickCol);
      }
      for (let j = -maxUnitY + 1; j <= maxUnitY - 1; j += tickStep) {
        if (j === 0) continue;
        const py = gy(j);
        ctx.strokeStyle = axisCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ox - 2.6, py); ctx.lineTo(ox + 2.6, py); ctx.stroke();
        richText(ctx, String(j), ox - 8.5, py, tickFont, tickCol, 'right');
      }

      // Dashed right-triangle component projections for R⃗ on step 3
      if (stepNo >= 3 && (rx !== 0 || ry !== 0)) {
        if (rx !== 0 && ry !== 0) {
          ctx.fillStyle = rgbaFromHex('#22c55e', dark ? 0.11 : 0.10);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(gx(rx), oy);
          ctx.lineTo(gx(rx), gy(ry));
          ctx.closePath();
          ctx.fill();

          const sq = Math.min(9, cell * 0.45);
          const sxSign = rx > 0 ? -1 : 1;
          const sySign = ry > 0 ? -1 : 1;
          ctx.strokeStyle = rgbaFromHex('#22c55e', 0.65);
          ctx.lineWidth = 1.2;
          ctx.strokeRect(gx(rx) + (sxSign < 0 ? -sq : 0), oy + (sySign < 0 ? -sq : 0), sq, sq);
        }
        ctx.save();
        ctx.setLineDash([4.5, 3.5]);
        ctx.strokeStyle = rgbaFromHex('#22c55e', 0.72);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(gx(rx), oy);
        ctx.lineTo(gx(rx), gy(ry));
        ctx.stroke();
        ctx.restore();
        if (rx !== 0) {
          richText(ctx, `R_x=${rx}`, gx(rx * 0.5), oy + (ry >= 0 ? 18 : -14), `700 8.4px ${FONT_MONO}`, toneColor('#22c55e', dark));
        }
        if (ry !== 0) {
          richText(ctx, `R_y=${ry}`, gx(rx) + (rx >= 0 ? 7 : -7), gy(ry * 0.5), `700 8.4px ${FONT_MONO}`, toneColor('#22c55e', dark), rx >= 0 ? 'left' : 'right');
        }
        // Subtle angle arc for R⃗
        const arcR = Math.min(22, rMag * cell * 0.35);
        if (arcR > 10) {
          ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.85);
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(ox, oy, arcR, 0, -rDeg * DEG, true);
          ctx.stroke();
        }
      }

      // Ghost origin-anchored B⃗ + curved dashed parallel-transport slide arrow to tip of A⃗
      if (stepNo >= 2 && (bx !== 0 || by !== 0)) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgbaFromHex('#0ea5e9', 0.44);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(gx(bx), gy(by));
        ctx.stroke();
        ctx.restore();
        drawArrowPx(ctx, ox, oy, gx(bx), gy(by), rgbaFromHex('#0ea5e9', 0.40), 1.6, 5.5, { outline: false });
        if (ax !== 0 || ay !== 0) {
          const gmX = gx(bx * 0.5);
          const gmY = gy(by * 0.5);
          const tmX = gx(ax + bx * 0.5);
          const tmY = gy(ay + by * 0.5);
          const dist = Math.hypot(tmX - gmX, tmY - gmY);
          if (dist > 14) {
            const cpx = (gmX + tmX) * 0.5 - ((tmY - gmY) / dist) * Math.min(20, dist * 0.22);
            const cpy = (gmY + tmY) * 0.5 + ((tmX - gmX) / dist) * Math.min(20, dist * 0.22);
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.65);
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(gmX, gmY);
            ctx.quadraticCurveTo(cpx, cpy, tmX, tmY);
            ctx.stroke();
            ctx.restore();
            const ang = Math.atan2(tmY - cpy, tmX - cpx);
            ctx.fillStyle = rgbaFromHex('#f59e0b', 0.85);
            ctx.beginPath();
            ctx.moveTo(tmX, tmY);
            ctx.lineTo(tmX - Math.cos(ang - 0.45) * 5.5, tmY - Math.sin(ang - 0.45) * 5.5);
            ctx.lineTo(tmX - Math.cos(ang + 0.45) * 5.5, tmY - Math.sin(ang + 0.45) * 5.5);
            ctx.closePath();
            ctx.fill();
            richText(ctx, 'taşı', cpx, cpy - 6, `600 7.6px ${FONT_UI}`, toneColor('#f59e0b', dark));
          }
        }
      }

      const clampX = (x, half = 36) => clamp(x, innerX + half, innerX + innerW - half);
      const clampY = (y, half = 11) => clamp(y, innerY + half, innerY + innerH - half);

      // Helper for perpendicular label offset
      const perpOffset = (x1, y1, x2, y2, distPx) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.max(1, Math.hypot(dx, dy));
        return { x: (x1 + x2) * 0.5 - (dy / len) * distPx, y: (y1 + y2) * 0.5 + (dx / len) * distPx };
      };

      // Vector A
      if (ax !== 0 || ay !== 0) {
        drawArrowPx(ctx, ox, oy, gx(ax), gy(ay), '#ef4444', 3.4, 8.8);
        const lp = perpOffset(ox, oy, gx(ax), gy(ay), -15);
        drawPill(ctx, clampX(lp.x), clampY(lp.y), `A⃗ (${ax},${ay})`, '#ef4444', dark, { fontSize: compact ? 8.4 : 9.4, height: 18, padX: 7, mono: true });
        drawBrassPin(ctx, gx(ax), gy(ay), 3.1, 'red');
      }

      // Vector B placed tip-to-tail
      if (stepNo >= 2 && (bx !== 0 || by !== 0)) {
        drawArrowPx(ctx, gx(ax), gy(ay), gx(rx), gy(ry), '#0ea5e9', 3.4, 8.8);
        const lp = perpOffset(gx(ax), gy(ay), gx(rx), gy(ry), -15);
        drawPill(ctx, clampX(lp.x), clampY(lp.y), `B⃗ (${bx},${by})`, '#0ea5e9', dark, { fontSize: compact ? 8.4 : 9.4, height: 18, padX: 7, mono: true });
      }

      // Resultant R
      if (stepNo >= 3 && (rx !== 0 || ry !== 0)) {
        drawArrowPx(ctx, ox, oy, gx(rx), gy(ry), '#22c55e', 3.9, 10);
        const lp = perpOffset(ox, oy, gx(rx), gy(ry), 17);
        drawPill(ctx, clampX(lp.x, 40), clampY(lp.y), `R⃗ (${rx},${ry})`, '#22c55e', dark, { fontSize: compact ? 8.6 : 9.8, height: 19, padX: 8, mono: true });
        drawBrassPin(ctx, gx(rx), gy(ry), 3.4, 'emerald');
      } else if (stepNo >= 3) {
        drawPill(ctx, ox, clampY(oy + 24), 'R⃗ = (0, 0) · Sıfır Vektör', '#22c55e', dark, { fontSize: 9.6, height: 20, mono: true });
      }

      // Origin brass pin
      drawBrassPin(ctx, ox, oy, 4.3, 'brass');
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(14,165,233,0.28)';
      ctx.lineWidth = 1.1;
      rrect(ctx, innerX, innerY, innerW, innerH, 8);
      ctx.stroke();

      // Right card: 3-step glowing card stack + digital meter
      const sx = cardL + gridW + pad;
      drawCard(ctx, sx, topY, sideW, hBox, dark, {
        radius: 12,
        title: 'ADIM ADIM REHBER',
        accent: '#0284c7'
      });

      const mH = compact ? 48 : 58;
      const items = [
        { n: 1, color: '#ef4444', head: '1. A⃗ vektörünü çiz', body: `(0, 0) → (${ax}, ${ay})` },
        { n: 2, color: '#0ea5e9', head: '2. B⃗’yi uca paralel taşı', body: `(${ax},${ay}) + (${bx},${by}) → (${rx},${ry})` },
        { n: 3, color: '#22c55e', head: '3. Başlangıçtan bitişe R⃗', body: `√(${rx}² + ${ry}²) = ${fmt(rMag, 2)} br` }
      ];
      const availStepH = hBox - mH - 48;
      const stepGap = compact ? 5 : 9;
      const stepH = clamp((availStepH - stepGap * 2) / 3, 34, 62);

      items.forEach((it, idx) => {
        const iy = topY + 30 + idx * (stepH + stepGap);
        const active = stepNo >= it.n;
        const current = stepNo === it.n;
        ctx.fillStyle = active
          ? rgbaFromHex(it.color, dark ? (current ? 0.24 : 0.14) : (current ? 0.16 : 0.09))
          : (dark ? 'rgba(15,23,42,0.48)' : 'rgba(241,245,249,0.78)');
        ctx.strokeStyle = current ? it.color : (active ? rgbaFromHex(it.color, 0.55) : 'rgba(148,163,184,0.26)');
        ctx.lineWidth = current ? 2.1 : 1.05;
        rrect(ctx, sx + 10, iy, sideW - 20, stepH, 8);
        ctx.fill();
        ctx.stroke();
        drawStatusLED(ctx, sx + sideW - 20, iy + stepH * 0.34, 2.7, it.color, active, dark);
        richText(
          ctx,
          it.head,
          sx + 17,
          iy + stepH * 0.34,
          `700 ${compact ? 8.6 : 10.1}px ${FONT_UI}`,
          active ? toneColor(it.color, dark) : '#64748b',
          'left',
          'middle',
          sideW - 44
        );
        richText(
          ctx,
          it.body,
          sx + 17,
          iy + stepH * 0.72,
          `600 ${compact ? 8.4 : 9.8}px ${FONT_MONO}`,
          active ? (dark ? '#f1f5f9' : '#0f172a') : '#64748b',
          'left',
          'middle',
          sideW - 34
        );
      });

      drawDigitalMeter(ctx, sx + 10, topY + hBox - mH - 10, sideW - 20, mH, {
        title: 'BİLEŞKE BÜYÜKLÜĞÜ |R⃗|',
        value: fmt(rMag, 2),
        unit: 'br',
        sub: `R_x = ${rx} · R_y = ${ry} · θ = ${fmt(rDeg, 0)}°`,
        accent: '#22c55e',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.9.3.5-destek : Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti)
     ========================================================================= */
  {
    code: 'FİZ.9.3.5-destek',
    outcomeCode: 'FİZ.9.3.5',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 9.3 Akışkanlar — Destekleme: Yüzen plastik bardağa madenî para ekleyerek kaldırma kuvveti gözlemi',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: false,
    title: 'Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti)',
    formula: 'F_k = G_bardak + G_para = G_taşan = ρ_su · V_batan · g',
    skill: 'FBAB5 • Yüzen Cisimde Ağırlık, Batan Hacim ve Taşan Sıvıyı İlişkilendirme',
    outcome: 'Su yüzeyinde yüzen plastik bardağa madenî paralar ekleyerek batan hacmin, taşan suyun ve kaldırma kuvvetinin toplam ağırlıkla eşit arttığını gözlemler.',
    context: 'Gemiler yük aldıkça suya biraz daha gömülür. Daha çok su yer değiştirdiği için kaldırma kuvveti artar ve gemi yeni dengede yüzmeye devam eder.',
    guide: [
      'Bardak yüzdüğü sürece yukarı yönlü kaldırma kuvveti (F_k), aşağı yönlü toplam ağırlığa (G_bardak + G_para) her zaman eşittir.',
      'Suyun yoğunluğu 1 g/cm³ olduğundan bardağa eklenen her 1 gram madenî para, batan hacmi ve taşan suyu tam 1 cm³ artırır.',
      'Bardak taban alanı genişletilirse aynı ağırlıkta daha az derine batar; ancak batan hacim (V_batan) değişmez.'
    ],
    steps: [
      'Para sayısını 0’dan 10’a çıkarın; bardağın daha derine battığını ve taşma kabındaki su miktarının tam eklenen kütle kadar arttığını gözlemleyin.',
      'Sağdaki dijital terazide G_taşan değerini soldaki toplam ağırlıkla (G_bardak + G_para) karşılaştırın.',
      'Bardak taban alanını 20 cm²’den 40 cm²’ye çıkararak batma derinliği (h_batan) azalırken kaldırma kuvvetinin neden değişmediğini fark edin.'
    ],
    misconception: 'Yüzen cisim daha derine battığında kaldırma kuvvetinin ağırlıktan büyük hâle geldiğini veya taban alanı büyüyünce kaldırma kuvvetinin arttığını sanmak.',
    boundary: 'Bardak hacmi 360 cm³ ve su yoğunluğu ρ_su = 1,0 g/cm³ (g = 9,81 m/s²) alınmıştır; tüm ayarlarda toplam kütle 340 g altında kalarak yüzme koşulu korunur.',
    legend: [
      { color: '#22c55e', label: 'Kaldırma kuvveti (F_k)' },
      { color: '#ef4444', label: 'Toplam ağırlık (G_top)' },
      { color: '#0ea5e9', label: 'Taşan su (G_taşan = F_k)' }
    ],
    controls: [
      { id: 'coins', label: 'Madenî para sayısı', min: 0, max: 20, step: 1, default: 6, unit: 'adet' },
      { id: 'coinMassG', label: '1 para kütlesi', min: 5, max: 15, step: 1, default: 8, unit: 'g' },
      { id: 'cupMassG', label: 'Boş bardak kütlesi', min: 10, max: 40, step: 5, default: 20, unit: 'g' },
      { id: 'cupAreaCm2', label: 'Bardak taban alanı', min: 20, max: 40, step: 5, default: 25, unit: 'cm²' }
    ],
    presets: [
      { label: 'Boş Bardak (0 Para)', values: { coins: 0, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: '5 Adet 1 TL (~8 g)', values: { coins: 5, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: '15 Para (Yüklü)', values: { coins: 15, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: 'Geniş Tabanlı Bardak', values: { coins: 15, coinMassG: 8, cupMassG: 20, cupAreaCm2: 40 } }
    ],
    probe: {
      question: 'Suda yüzen 20 g’lık plastik bardağın içine her biri 8 g olan 5 madenî para konulursa bardak kaç cm³ su taşırır? (ρ_su = 1 g/cm³)',
      options: ['20 cm³', '40 cm³', '60 cm³', '80 cm³'],
      correct: 2,
      explanation: 'Toplam kütle 20 + (5 × 8) = 60 g olur. Yüzen cisim ağırlığı kadar sıvı taşırdığından V_taşan = 60 / 1 = 60 cm³’tür.'
    },
    init(st) {
      st.coins = st.coins ?? 6;
      st.coinMassG = st.coinMassG ?? 8;
      st.cupMassG = st.cupMassG ?? 20;
      st.cupAreaCm2 = st.cupAreaCm2 ?? 25;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const coins = Math.round(clamp(st.coins ?? 6, 0, 20));
      const coinG = clamp(st.coinMassG ?? 8, 5, 15);
      const cupG = clamp(st.cupMassG ?? 20, 10, 40);
      const area = clamp(st.cupAreaCm2 ?? 25, 20, 40);
      const mTotalG = cupG + coins * coinG;
      const fkN = (mTotalG / 1000) * G;
      const vSub = mTotalG; // ρ_su = 1 g/cm³
      const hSubCm = vSub / area;
      const curveFn = (n) => ((cupG + n * coinG) / 1000) * G;
      const b = sampleBounds(curveFn, 0, 20, [0, fkN]);
      return {
        metrics: [
          { label: 'Kaldırma (F_k)', value: fmt(fkN, 2), unit: 'N' },
          { label: 'Toplam Ağırlık', value: fmt(fkN, 2), unit: `N (${fmt(mTotalG, 0)} g)` },
          { label: 'Taşan Su (V_batan)', value: fmt(vSub, 0), unit: 'cm³' },
          { label: 'Batma Derinliği', value: fmt(hSubCm, 1), unit: 'cm' }
        ],
        headers: ['Para (adet)', 'm_top (g)', 'G_top (N)', 'F_k (N)', 'V_taşan (cm³)', 'h_batan (cm)'],
        row: [String(coins), fmt(mTotalG, 0), fmt(fkN, 2), fmt(fkN, 2), fmt(vSub, 0), fmt(hSubCm, 1)],
        note: `Eşitlik korunuyor: G_bardak + G_para = ${fmt(fkN, 2)} N = F_k = G_taşan (${fmt(vSub, 0)} mL su).`,
        plot: {
          title: 'Para Sayısına Göre Kaldırma Kuvveti (Doğrusal Artış)',
          xLabel: 'Madenî para sayısı (adet)',
          yLabel: 'Kaldırma kuvveti F_k (N)',
          xMin: 0,
          xMax: 20,
          yMin: 0,
          yMax: Math.max(b.yMax, 1),
          curveFn,
          seriesLabel: 'F_k = G_bardak + N·G_para',
          point: { x: coins, y: curveFn(coins), label: `${fmt(fkN, 2)} N` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const coins = Math.round(clamp(st.coins ?? 6, 0, 20));
      const coinG = clamp(st.coinMassG ?? 8, 5, 15);
      const cupG = clamp(st.cupMassG ?? 20, 10, 40);
      const area = clamp(st.cupAreaCm2 ?? 25, 20, 40);
      const mTotalG = cupG + coins * coinG;
      const fkN = (mTotalG / 1000) * G;
      const hSubCm = mTotalG / area;
      const subFrac = clamp(mTotalG / 360, 0.05, 0.94);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#eef7ff',
        dark ? '#0f1d33' : '#e0f2fe',
        dark ? '#070e1a' : '#cde8fc'
      );

      // Faint backdrop lab grid dots
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.08)' : 'rgba(14,116,144,0.08)';
      for (let dx = f.x + 24; dx < f.x + f.w - 16; dx += 28) {
        for (let dy = f.y + 42; dy < f.y + f.h * 0.78; dy += 28) {
          ctx.fillRect(dx, dy, 1.4, 1.4);
        }
      }

      const compact = f.h < 300 || f.w < 540;
      const tableY = f.y + f.h * 0.805;
      const benchH = clamp(f.h * 0.068, 16, 26);

      // Wooden lab bench
      drawWoodBox(ctx, f.x + 12, tableY, f.w - 24, benchH, { tone: 'oak', radius: 5, grains: 6, cleats: false, shadow: 4 });

      // Main overflow tank geometry
      const tankX = f.x + clamp(f.w * 0.085, 36, 68);
      const tankW = f.w * 0.455;
      const tankH = f.h * 0.585;
      const tankY = tableY - tankH;
      const waterY = tankY + tankH * 0.30;

      drawContactShadow(ctx, tankX + tankW * 0.5, tableY + 2, tankW * 0.50, 5, 0.32);

      // Tank water body gradient with gentle animated wave meniscus
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tankX + 4, waterY);
      const waveSegs = 28;
      for (let i = 1; i <= waveSegs; i++) {
        const wx = tankX + 4 + ((tankW - 8) * i) / waveSegs;
        const wy = waterY + Math.sin(i * 0.72 + t * 2.8) * 1.4;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(tankX + tankW - 4, tableY - 3);
      ctx.lineTo(tankX + 4, tableY - 3);
      ctx.closePath();
      const wg = ctx.createLinearGradient(tankX, waterY, tankX, tableY);
      wg.addColorStop(0, dark ? 'rgba(56,189,248,0.44)' : 'rgba(56,189,248,0.42)');
      wg.addColorStop(0.55, dark ? 'rgba(14,165,233,0.38)' : 'rgba(14,165,233,0.48)');
      wg.addColorStop(1, dark ? 'rgba(3,105,161,0.52)' : 'rgba(2,132,199,0.58)');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.restore();

      // Meniscus bright specular ripple line
      ctx.strokeStyle = dark ? 'rgba(186,230,253,0.82)' : 'rgba(255,255,255,0.86)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= waveSegs; i++) {
        const wx = tankX + 4 + ((tankW - 8) * i) / waveSegs;
        const wy = waterY + Math.sin(i * 0.72 + t * 2.8) * 1.4;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // Subtle tank label
      richText(ctx, 'TAŞMA KABI (ρ_su = 1 g/cm³)', tankX + tankW * 0.5, tableY - 12, `600 ${compact ? 7.8 : 8.8}px ${FONT_UI}`, dark ? 'rgba(186,230,253,0.75)' : 'rgba(7,89,133,0.82)');

      // Tapered floating translucent plastic cup (width reflects cupAreaCm2)
      const areaFrac = (area - 20) / 20;
      const cupBotW = clamp(tankW * (0.28 + areaFrac * 0.21), 62, tankW * 0.50);
      const cupTopW = cupBotW * 1.15;
      const cupH = clamp(tankH * (0.58 - areaFrac * 0.16), 68, tankH * 0.60);
      const bob = Math.sin(t * 2.4) * 1.4;
      const midCupX = tankX + tankW * 0.48;
      const cupBot = Math.min(tableY - 22, waterY + subFrac * cupH + bob);
      const cupTop = cupBot - cupH;

      const cupHalfAt = (y) => {
        const u = clamp((cupBot - y) / cupH, 0, 1);
        return (cupBotW + (cupTopW - cupBotW) * u) * 0.5;
      };
      const traceCup = () => {
        ctx.beginPath();
        ctx.moveTo(midCupX - cupTopW * 0.5, cupTop);
        ctx.lineTo(midCupX + cupTopW * 0.5, cupTop);
        ctx.lineTo(midCupX + cupBotW * 0.5, cupBot);
        ctx.lineTo(midCupX - cupBotW * 0.5, cupBot);
        ctx.closePath();
      };

      // Highlighted submerged zone (V_batan) inside cup silhouette
      if (cupBot > waterY + 2) {
        const wHalf = cupHalfAt(waterY);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(midCupX - wHalf, waterY);
        ctx.lineTo(midCupX + wHalf, waterY);
        ctx.lineTo(midCupX + cupBotW * 0.5, cupBot);
        ctx.lineTo(midCupX - cupBotW * 0.5, cupBot);
        ctx.closePath();
        ctx.fillStyle = rgbaFromHex('#22c55e', dark ? 0.24 : 0.22);
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = rgbaFromHex('#22c55e', 0.42);
        ctx.lineWidth = 1;
        for (let hx = midCupX - wHalf - cupH; hx < midCupX + wHalf + cupH; hx += 8) {
          ctx.beginPath();
          ctx.moveTo(hx, waterY);
          ctx.lineTo(hx + cupH, waterY + cupH);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Cup interior glass gradient
      traceCup();
      const cupGrad = ctx.createLinearGradient(midCupX - cupTopW * 0.5, 0, midCupX + cupTopW * 0.5, 0);
      cupGrad.addColorStop(0, dark ? 'rgba(241,245,249,0.28)' : 'rgba(255,255,255,0.68)');
      cupGrad.addColorStop(0.28, dark ? 'rgba(226,232,240,0.12)' : 'rgba(255,255,255,0.34)');
      cupGrad.addColorStop(0.76, dark ? 'rgba(148,163,184,0.14)' : 'rgba(226,232,240,0.40)');
      cupGrad.addColorStop(1, dark ? 'rgba(241,245,249,0.26)' : 'rgba(255,255,255,0.62)');
      ctx.fillStyle = cupGrad;
      ctx.fill();

      // Stacked bi-metallic 1-TL-style coins (silver rim + golden core)
      const coinRx = compact ? 6.8 : 8.4;
      const coinRy = compact ? 2.5 : 3.0;
      const cols = Math.max(3, Math.floor((cupBotW - 14) / (coinRx * 2.05)));
      const rowStep = compact ? 4.4 : 5.6;
      for (let i = 0; i < coins; i++) {
        const cCol = i % cols;
        const cRow = Math.floor(i / cols);
        const span = Math.max(0, cupBotW - coinRx * 2 - 12);
        const cx = midCupX - span * 0.5 + (cols > 1 ? (cCol * span) / (cols - 1) : 0);
        const cy = cupBot - 5.5 - cRow * rowStep;
        if (cy < cupTop + 6) break;
        // Coin metallic edge thickness
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 1.6, coinRx, coinRy, 0, 0, Math.PI * 2);
        ctx.fill();
        // Outer silver ring
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(cx, cy, coinRx, coinRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Inner golden brass core
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(cx, cy, coinRx * 0.60, coinRy * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cup horizontal ribs & rolled rim lip
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.24)' : 'rgba(100,116,139,0.24)';
      ctx.lineWidth = 0.9;
      for (const rf of [0.28, 0.52, 0.76]) {
        const ry = cupTop + cupH * rf;
        const rh = cupHalfAt(ry);
        ctx.beginPath(); ctx.moveTo(midCupX - rh + 1.5, ry); ctx.lineTo(midCupX + rh - 1.5, ry); ctx.stroke();
      }
      traceCup();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#475569';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Rolled top rim
      ctx.fillStyle = dark ? '#f8fafc' : '#ffffff';
      ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.2;
      rrect(ctx, midCupX - cupTopW * 0.5 - 3, cupTop - 3, cupTopW + 6, 5.2, 2.5);
      ctx.fill();
      ctx.stroke();

      // h_batan dimension bracket from waterline to cup bottom
      const brX = midCupX + Math.max(cupHalfAt(waterY), cupBotW * 0.5) + 12;
      if (cupBot - waterY > 10 && brX < tankX + tankW - 18) {
        drawDimBracket(ctx, brX, waterY, brX, cupBot, `h=${fmt(hSubCm, 1)}cm`, '#22c55e', dark, 0);
      }

      // Thick bevel-walled overflow glass tank frame + spout
      const catchX = tankX + tankW + clamp(f.w * 0.085, 38, 72);
      const catchW = clamp(f.w * 0.23, 110, 198);
      const scaleH = compact ? 38 : 48;
      const catchH = clamp(tankH * 0.62, 82, tankH - scaleH - 12);
      const catchY = tableY - scaleH - 6 - catchH;
      const spoutEndX = catchX + catchW * 0.24;
      const spoutEndY = waterY + 20;

      // Tank wall side glass fills
      ctx.fillStyle = dark ? 'rgba(186,230,253,0.18)' : 'rgba(255,255,255,0.52)';
      ctx.fillRect(tankX, tankY, 5, tankH);
      ctx.fillRect(tankX + tankW - 5, tankY, 5, waterY - tankY - 2);
      ctx.fillRect(tankX + tankW - 5, waterY + 7, 5, tableY - waterY - 7);
      ctx.strokeStyle = dark ? '#bae6fd' : '#0284c7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tankX, tankY);
      ctx.lineTo(tankX, tableY);
      ctx.lineTo(tankX + tankW, tableY);
      ctx.lineTo(tankX + tankW, waterY + 7);
      ctx.lineTo(spoutEndX, spoutEndY + 5);
      ctx.moveTo(tankX + tankW, tankY);
      ctx.lineTo(tankX + tankW, waterY - 2);
      ctx.lineTo(spoutEndX + 3, spoutEndY - 3);
      ctx.stroke();

      // Subtle translucent water stream / animated drip falling into catch beaker
      const fillH = clamp((mTotalG / 360) * (catchH - 12), 4, catchH - 12);
      const catchSurfY = catchY + catchH - fillH - 2;
      if (mTotalG > 0) {
        const dropProg = (t * 1.45) % 1;
        const dropY = spoutEndY + 4 + dropProg * dropProg * Math.max(8, catchSurfY - spoutEndY - 4);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(spoutEndX, dropY - 5);
        ctx.quadraticCurveTo(spoutEndX + 3.8, dropY + 1, spoutEndX, dropY + 4.5);
        ctx.quadraticCurveTo(spoutEndX - 3.8, dropY + 1, spoutEndX, dropY - 5);
        ctx.fill();
        // Expanding splash ripple ring when drip finishes cycle
        const ripR = 3 + ((dropProg + 0.1) % 1) * (catchW * 0.24);
        const ripA = Math.max(0, 0.72 * (1 - ((dropProg + 0.1) % 1)));
        ctx.strokeStyle = rgbaFromHex('#bae6fd', ripA);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(spoutEndX, catchSurfY, ripR, 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Balanced vertical arrows G_top (down) and F_k (up)
      const arrowLen = clamp(24 + fkN * (compact ? 16 : 24), 24, tankH * 0.42);
      const gStartY = cupTop + cupH * 0.44;
      const gEndY = Math.min(tableY - 20, gStartY + arrowLen);
      const fkStartY = cupBot;
      const fkEndY = Math.max(f.y + 42, fkStartY - arrowLen);
      drawArrowPx(ctx, midCupX - 8, gStartY, midCupX - 8, gEndY, '#ef4444', 3.2, 7.5);
      drawArrowPx(ctx, midCupX + 8, fkStartY, midCupX + 8, fkEndY, '#22c55e', 3.2, 7.5);
      drawPill(
        ctx,
        clamp(midCupX - cupBotW * 0.5 - 38, tankX + 42, midCupX - 44),
        (gStartY + gEndY) * 0.5,
        `G_top=${fmt(fkN, 2)}N`,
        '#ef4444',
        dark,
        { fontSize: compact ? 8.2 : 9.3, height: 18, padX: 6, mono: true }
      );
      drawPill(
        ctx,
        clamp(midCupX + cupBotW * 0.5 + 40, midCupX + 44, tankX + tankW - 42),
        Math.min(waterY - 14, (fkStartY + fkEndY) * 0.5),
        `F_k=${fmt(fkN, 2)}N`,
        '#22c55e',
        dark,
        { fontSize: compact ? 8.2 : 9.3, height: 18, padX: 6, mono: true }
      );

      // Graduated catch beaker with meniscus & mL markings
      const cg = ctx.createLinearGradient(catchX, catchSurfY, catchX, catchY + catchH);
      cg.addColorStop(0, 'rgba(56,189,248,0.58)');
      cg.addColorStop(1, 'rgba(2,132,199,0.68)');
      ctx.fillStyle = cg;
      rrect(ctx, catchX + 3, catchSurfY, catchW - 6, fillH, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(224,242,254,0.65)';
      ctx.beginPath();
      ctx.ellipse(catchX + catchW * 0.5, catchSurfY, (catchW - 8) * 0.49, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Graduation ruler on catch cylinder
      for (let ml = 100; ml <= 300; ml += 100) {
        const my = catchY + catchH - 2 - (ml / 360) * (catchH - 12);
        ctx.strokeStyle = dark ? 'rgba(226,232,240,0.62)' : 'rgba(15,23,42,0.52)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(catchX + catchW - 14, my);
        ctx.lineTo(catchX + catchW - 3, my);
        ctx.stroke();
        richText(ctx, `${ml}`, catchX + catchW - 17, my, `600 7.5px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155', 'right');
      }
      ctx.strokeStyle = dark ? '#bae6fd' : '#0284c7';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(catchX, catchY);
      ctx.lineTo(catchX, catchY + catchH);
      ctx.lineTo(catchX + catchW, catchY + catchH);
      ctx.lineTo(catchX + catchW, catchY);
      ctx.stroke();
      richText(ctx, `Taşan: ${fmt(mTotalG, 0)} cm³`, catchX + catchW * 0.5, catchY - 9, `700 ${compact ? 8.6 : 9.8}px ${FONT_MONO}`, dark ? '#f8fafc' : '#0f172a');

      // Chrome weighing platter + recessed digital scale meter
      drawContactShadow(ctx, catchX + catchW * 0.5, tableY + 2, catchW * 0.56, 4.5, 0.32);
      drawMetalRect(ctx, catchX - 6, tableY - scaleH - 6, catchW + 12, 6, { tone: 'steel', radius: 2 });
      drawDigitalMeter(ctx, catchX - 10, tableY - scaleH, catchW + 20, scaleH, {
        title: 'DİJİTAL TERAZİ (G_taşan)',
        value: `${fmt(fkN, 2)}`,
        unit: 'N',
        sub: `${fmt(mTotalG, 0)} g · ${fmt(mTotalG, 0)} mL`,
        accent: '#0ea5e9',
        dark,
        radius: 7
      });

      // Top balance rule pill & footer depth pill
      drawPill(
        ctx,
        f.x + f.w * 0.5,
        f.y + 21,
        `G_bardak (${fmt(cupG, 0)} g) + G_para (${fmt(coins * coinG, 0)} g) = Taşan Su (${fmt(mTotalG, 0)} g) = F_k`,
        '#0ea5e9',
        dark,
        { fontSize: compact ? 8.4 : 10.1, height: 22 }
      );
      drawPill(
        ctx,
        f.x + f.w * 0.5,
        tableY + benchH + (f.y + f.h - (tableY + benchH)) * 0.5,
        `Batma derinliği h_batan = ${fmt(hSubCm, 1)} cm · Taban alanı A = ${fmt(area, 0)} cm² · V_batan = ${fmt(mTotalG, 0)} cm³`,
        '#22c55e',
        dark,
        { fontSize: compact ? 8.1 : 9.8, height: 20, mono: true }
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.9.3.7-destek : İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi)
     ========================================================================= */
  {
    code: 'FİZ.9.3.7-destek',
    outcomeCode: 'FİZ.9.3.7',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 9.3 Akışkanlar — Destekleme: Düşey asılı iki kâğıdın arasına üfleme gösteri deneyi',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: false,
    title: 'İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi)',
    formula: 'P_iç + ½ρv² = P_dış  ⇒  ΔP = P_dış − P_iç = ½ρv²',
    skill: 'FBAB5 • Akışkan Hızı ile Basınç Arasındaki Ters İlişkiyi Gözlemleme',
    outcome: 'Düşey asılı iki kâğıdın arasına üflendiğinde kâğıtların ayrılmak yerine neden birbirine yaklaştığını Bernoulli ilkesiyle adım adım açıklar.',
    context: 'İki defter yaprağını yüzünüze yakın tutup aralarına üflediğinizde beklenenin aksine yapraklar birbirine yapışır. Bu basit sınıf deneyi Bernoulli ilkesinin en açık kanıtıdır.',
    guide: [
      'Adım 1: Üflediğinizde iki kâğıdın arasındaki hava hızlanır (v artar); dış taraftaki oda havası ise durgun kalır (v = 0).',
      'Adım 2: İdeal Bernoulli modeline göre hızı artan akışkanın basıncı düşer (P_iç < P_dış).',
      'Adım 3: Dışarıdaki daha büyük açık hava basıncı (P_dış = 101 325 Pa), iki kâğıdı birbirine doğru iter!'
    ],
    steps: [
      'Üfleme hızını 0 m/s’de tutarak iç ve dış basınç oklarının eşit (101 325 Pa) olduğunu ve kâğıtların dik durduğunu görün.',
      'Üfleme hızını kademeli olarak 12 m/s’ye çıkarın; kâğıtların arasındaki akış çizgilerinin sıklaştığını ve yaprakların içeri büküldüğünü izleyin.',
      'Üfleme hızını 6 m/s’den 12 m/s’ye (2 katına) çıkarıp basınç düşüşü ΔP’nin 4 katına çıktığını doğrulayın.'
    ],
    misconception: 'İki kâğıdın arasına üflenen havanın onları dışa doğru itip ayıracağını sanmak.',
    boundary: 'Oda sıcaklığında sıkıştırılamaz hava (ρ = 1,225 kg/m³) ve her biri 15 cm × 21 cm (A = 0,0315 m²) yarım kâğıt için idealleştirilmiş Bernoulli bağıntısı (ΔP ≈ ½ρv²) kullanılır; gerçek deneyde jet sürüklenmesi (entrainment) ve Coandă yüzey eğriliği de yaklaşmaya ek katkı sağlar.',
    legend: [
      { color: '#0ea5e9', label: 'Hızlı iç hava (düşük P_iç)' },
      { color: '#ef4444', label: 'Dış açık hava basıncı (büyük P_dış)' },
      { color: '#22c55e', label: 'İçe iten net kuvvet (F_net)' }
    ],
    controls: [
      { id: 'blowSpeed', label: 'Üfleme hızı (v)', min: 0, max: 18, step: 1, default: 10, unit: 'm/s' },
      { id: 'gapCm', label: 'Başlangıç aralığı', min: 2, max: 10, step: 0.5, default: 6, unit: 'cm' }
    ],
    presets: [
      { label: 'Üfleme Yok (v=0)', values: { blowSpeed: 0, gapCm: 6 } },
      { label: 'Hafif Üfleme (6 m/s)', values: { blowSpeed: 6, gapCm: 6 } },
      { label: 'Güçlü Üfleme (12 m/s)', values: { blowSpeed: 12, gapCm: 6 } },
      { label: 'Çok Hızlı (18 m/s)', values: { blowSpeed: 18, gapCm: 5 } }
    ],
    probe: {
      question: 'Düşey asılı iki kâğıdın arasına güçlü biçimde üflendiğinde kâğıtların birbirine yaklaşmasının nedeni nedir?',
      options: ['Hava kâğıtları mıknatıs gibi çeker', 'Aradaki hızlı havanın basıncı dış hava basıncından küçük olur', 'Üfleme kâğıtların ağırlığını sıfırlar', 'Dışarıdaki havanın sıcaklığı aniden artar'],
      correct: 1,
      explanation: 'Aradaki hızlanan havanın basıncı düşer (P_iç < P_dış). Dışarıdaki daha büyük açık hava basıncı kâğıtları içe doğru iter.'
    },
    init(st) {
      st.blowSpeed = st.blowSpeed ?? 10;
      st.gapCm = st.gapCm ?? 6;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const v = clamp(st.blowSpeed ?? 10, 0, 18);
      const gap = clamp(st.gapCm ?? 6, 2, 10);
      const rho = 1.225;
      const dP = 0.5 * rho * v * v;
      const pIn = CONST.P_atm - dP;
      const fNet = dP * 0.0315;
      const endGap = Math.max(0.4, gap - 2 * Math.min(gap * 0.45, 0.015 * v * v));
      const curveFn = (spd) => 0.5 * rho * spd * spd;
      const b = sampleBounds(curveFn, 0, 18, [0, dP]);
      return {
        metrics: [
          { label: 'Basınç Farkı (ΔP)', value: fmt(dP, 1), unit: 'Pa' },
          { label: 'İçe İten Kuvvet', value: fmt(fNet, 2), unit: 'N' },
          { label: 'Alt Aralık', value: fmt(endGap, 1), unit: 'cm' },
          { label: 'Durum', value: v === 0 ? 'Dengede' : 'Yaklaşıyor!', unit: '' }
        ],
        headers: ['v (m/s)', 'P_dış (Pa)', 'P_iç (Pa)', 'ΔP (Pa)', 'F_net (N)'],
        row: [fmt(v, 0), '101325', fmt(pIn, 1), fmt(dP, 1), fmt(fNet, 2)],
        note: v === 0
          ? 'Her iki tarafta hava durgun olduğu için P_iç = P_dış ve kâğıtlar birbirine paralel duruyor.'
          : `Aradaki hava ${fmt(v, 0)} m/s hızlandığından ideal Bernoulli farkı ΔP = ${fmt(dP, 1)} Pa olur; dış basınç kâğıtları ${fmt(fNet, 2)} N ile içe itiyor.`,
        plot: {
          title: 'Üfleme Hızına Göre Basınç Düşüşü (ΔP = ½ρv²)',
          xLabel: 'Üfleme hızı v (m/s)',
          yLabel: 'Basınç farkı ΔP (Pa)',
          xMin: 0,
          xMax: 18,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: 'ΔP = P_dış − P_iç',
          point: { x: v, y: curveFn(v), label: `${fmt(dP, 1)} Pa` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const v = clamp(st.blowSpeed ?? 10, 0, 18);
      const gap = clamp(st.gapCm ?? 6, 2, 10);
      const dP = 0.5 * 1.225 * v * v;
      const pIn = CONST.P_atm - dP;
      const fNet = dP * 0.0315;
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.61;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      drawCard(ctx, lx, topY, leftW, hBox, dark, {
        radius: 12,
        title: 'İKİ KÂĞIT DENEY DÜZENEĞİ (ÖNDEN GÖRÜNÜM)',
        accent: '#0ea5e9'
      });

      const cx = lx + leftW * 0.5;
      const barY = topY + (compact ? 62 : 76);
      const holdY = barY + 10;
      const paperH = Math.max(72, hBox - (holdY - topY) - (compact ? 38 : 48));
      const maxHalfGap = Math.min(leftW * 0.20, 86);
      const halfGap = clamp((gap / 10) * maxHalfGap, 16, maxHalfGap);
      const bend = Math.min(halfGap - 7, ((v * v) / 324) * (halfGap - 6.5));
      const flutter = v > 0 ? Math.sin(t * (10 + v * 0.9)) * clamp(v * 0.14, 0.4, 2.6) : 0;

      // Overhead chrome support bar
      const barSpan = Math.min(leftW - 28, halfGap * 2 + 94);
      drawMetalRect(ctx, cx - barSpan * 0.5, barY - 4, barSpan, 7, { tone: 'steel', radius: 3 });

      // Low-pressure translucent cyan glow between papers
      if (v > 0.5) {
        const lpG = ctx.createLinearGradient(0, holdY, 0, holdY + paperH);
        lpG.addColorStop(0, rgbaFromHex('#0ea5e9', clamp((v / 18) * 0.24, 0.04, 0.24)));
        lpG.addColorStop(1, rgbaFromHex('#0ea5e9', 0.02));
        ctx.fillStyle = lpG;
        ctx.beginPath();
        ctx.moveTo(cx - halfGap, holdY);
        ctx.lineTo(cx + halfGap, holdY);
        ctx.quadraticCurveTo(cx + halfGap - bend * 0.85, holdY + paperH * 0.55, cx + halfGap - bend, holdY + paperH);
        ctx.lineTo(cx - halfGap + bend, holdY + paperH);
        ctx.quadraticCurveTo(cx - halfGap + bend * 0.85, holdY + paperH * 0.55, cx - halfGap, holdY);
        ctx.closePath();
        ctx.fill();
      }

      // Density-scaled animated cyan streamlines (top -> bottom, lineDashOffset = -dashOff)
      if (v > 0.2) {
        const lineCount = v >= 13 ? 5 : v >= 6 ? 3 : 1;
        const dashOff = (t * (22 + v * 12)) % 20;
        for (let k = 0; k < lineCount; k++) {
          const frac = lineCount === 1 ? 0 : (k / (lineCount - 1)) * 2 - 1;
          ctx.save();
          ctx.setLineDash([11, 9]);
          ctx.lineDashOffset = -dashOff;
          ctx.strokeStyle = '#0ea5e9';
          ctx.globalAlpha = 0.52 + 0.38 * (1 - Math.abs(frac) * 0.5);
          ctx.lineWidth = 1.4 + (v / 18) * 1.1;
          ctx.beginPath();
          ctx.moveTo(cx + frac * Math.min(11, halfGap * 0.42), topY + (compact ? 54 : 66));
          ctx.quadraticCurveTo(
            cx + frac * ((halfGap - bend) * 0.44),
            holdY + paperH * 0.55,
            cx + frac * ((halfGap - bend) * 0.34),
            holdY + paperH + 10
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      // Sculpted tapered air blower nozzle centered at top
      const nozTopY = topY + (compact ? 29 : 34);
      const nozBotY = topY + (compact ? 56 : 67);
      const nozGrad = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
      nozGrad.addColorStop(0, '#475569');
      nozGrad.addColorStop(0.32, '#cbd5e1');
      nozGrad.addColorStop(0.7, '#64748b');
      nozGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = nozGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 24, nozTopY);
      ctx.lineTo(cx + 24, nozTopY);
      ctx.lineTo(cx + 13, nozBotY);
      ctx.lineTo(cx - 13, nozBotY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v > 0 ? '#0ea5e9' : '#64748b';
      ctx.fillRect(cx - 14, nozBotY - 3, 28, 3);
      richText(ctx, v > 0 ? `${fmt(v, 0)} m/s` : 'KAPALI', cx, (nozTopY + nozBotY) * 0.47, `700 ${compact ? 7.4 : 8.5}px ${FONT_MONO}`, '#0f172a');

      // Brass spring clamps gripping top of each paper strip
      for (const side of [-1, 1]) {
        const px = cx + side * halfGap;
        drawMetalRect(ctx, px - 7, barY - 6, 14, 15, { tone: 'brass', radius: 3 });
        drawBrassPin(ctx, px, barY + 1, 2.6, 'steel');
      }

      // Shaded curved glossy paper strips (rendered as subtle thickness ribbons)
      const drawPaperStrip = (side) => {
        const xTop = cx + side * halfGap;
        const xCtrl = cx + side * (halfGap - bend * 0.85) - side * flutter;
        const xBot = cx + side * (halfGap - bend) - side * flutter;
        const thick = compact ? 5.2 : 6.6;
        // Soft inner edge drop-shadow
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.25)';
        ctx.lineWidth = thick + 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xTop, holdY + 1);
        ctx.quadraticCurveTo(xCtrl, holdY + paperH * 0.55 + 1, xBot, holdY + paperH + 1);
        ctx.stroke();
        // Paper body
        ctx.strokeStyle = dark ? '#f1f5f9' : '#ffffff';
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(xTop, holdY);
        ctx.quadraticCurveTo(xCtrl, holdY + paperH * 0.55, xBot, holdY + paperH);
        ctx.stroke();
        // Fine edge ink rule
        ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(xTop + side * thick * 0.42, holdY);
        ctx.quadraticCurveTo(xCtrl + side * thick * 0.42, holdY + paperH * 0.55, xBot + side * thick * 0.42, holdY + paperH);
        ctx.stroke();
      };
      drawPaperStrip(-1);
      drawPaperStrip(1);

      // Non-overlapping outside atmospheric (red) and inside static (cyan) pressure arrows
      const availSide = Math.max(22, (leftW * 0.5) - halfGap - 20);
      const outLen = clamp(availSide * 0.72, 18, 52);
      const inRatio = clamp(1 - dP / 220, 0.22, 1);
      for (const frac of [0.28, 0.54, 0.80]) {
        const py = holdY + paperH * frac;
        const tCurve = frac;
        const curHalf = (1 - tCurve) * (1 - tCurve) * halfGap + 2 * (1 - tCurve) * tCurve * (halfGap - bend * 0.85) + tCurve * tCurve * (halfGap - bend);
        drawArrowPx(ctx, cx - curHalf - 10 - outLen, py, cx - curHalf - 8, py, '#ef4444', compact ? 2.4 : 3.0, compact ? 5.8 : 7);
        drawArrowPx(ctx, cx + curHalf + 10 + outLen, py, cx + curHalf + 8, py, '#ef4444', compact ? 2.4 : 3.0, compact ? 5.8 : 7);
        if (curHalf > 14) {
          const inLen = Math.max(5, Math.min(curHalf - 7, outLen * 0.62) * inRatio);
          drawArrowPx(ctx, cx - 2, py, cx - 2 - inLen, py, '#0ea5e9', 1.7, 4.4, { outline: false });
          drawArrowPx(ctx, cx + 2, py, cx + 2 + inLen, py, '#0ea5e9', 1.7, 4.4, { outline: false });
        }
      }

      // Clamped atmospheric readout pills + centered live P_iç pill
      const pillFont = compact ? 7.6 : 8.9;
      drawPill(
        ctx,
        clamp(cx - halfGap - outLen * 0.55 - 8, lx + 46, cx - halfGap - 26),
        holdY + 8,
        compact ? '101 325 Pa' : 'P_dış = 101 325 Pa',
        '#ef4444',
        dark,
        { fontSize: pillFont, height: 18, padX: 6, mono: true }
      );
      drawPill(
        ctx,
        clamp(cx + halfGap + outLen * 0.55 + 8, cx + halfGap + 26, lx + leftW - 46),
        holdY + 8,
        compact ? '101 325 Pa' : 'P_dış = 101 325 Pa',
        '#ef4444',
        dark,
        { fontSize: pillFont, height: 18, padX: 6, mono: true }
      );
      drawPill(
        ctx,
        cx,
        topY + hBox - 17,
        `P_iç = ${fmt(pIn, 1)} Pa  ·  F_net = ${fmt(fNet, 2)} N`,
        v > 0 ? '#0ea5e9' : '#22c55e',
        dark,
        { fontSize: compact ? 8.2 : 9.4, height: 20, mono: true }
      );

      // Right 3-step explanation panel + status LED + digital meter
      const rx = lx + leftW + pad;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: 'NEDEN YAKLAŞIR?',
        accent: '#0284c7'
      });
      drawStatusLED(ctx, rx + rightW - 16, topY + 13, 3.3, v > 0 ? '#0ea5e9' : '#22c55e', true, dark);

      const mH = compact ? 48 : 58;
      const availH = hBox - mH - 48;
      const sGap = compact ? 5 : 9;
      const sH = clamp((availH - sGap * 2) / 3, 34, 62);
      const stepsTxt = [
        { title: '1. Hız artar', desc: `v_iç = ${fmt(v, 0)} m/s · v_dış = 0`, col: '#0ea5e9', on: v > 0 },
        { title: '2. İç basınç düşer', desc: `ΔP = −${fmt(dP, 1)} Pa`, col: '#f59e0b', on: v > 0 },
        { title: '3. Dış basınç iter', desc: v > 0 ? 'P_dış > P_iç → Yaklaşır!' : 'P_dış = P_iç → Sabit', col: '#ef4444', on: true }
      ];
      stepsTxt.forEach((s, i) => {
        const sy = topY + 30 + i * (sH + sGap);
        ctx.fillStyle = rgbaFromHex(s.col, dark ? (s.on ? 0.18 : 0.08) : (s.on ? 0.12 : 0.06));
        ctx.strokeStyle = s.on ? s.col : 'rgba(148,163,184,0.3)';
        ctx.lineWidth = s.on ? 1.5 : 1;
        rrect(ctx, rx + 10, sy, rightW - 20, sH, 8);
        ctx.fill();
        ctx.stroke();
        richText(ctx, s.title, rx + 18, sy + sH * 0.34, `700 ${compact ? 8.8 : 10.2}px ${FONT_UI}`, toneColor(s.col, dark), 'left', 'middle', rightW - 34);
        richText(ctx, s.desc, rx + 18, sy + sH * 0.72, `600 ${compact ? 8.4 : 9.8}px ${FONT_MONO}`, dark ? '#f1f5f9' : '#0f172a', 'left', 'middle', rightW - 34);
      });

      drawDigitalMeter(ctx, rx + 10, topY + hBox - mH - 10, rightW - 20, mH, {
        title: 'BASINÇ DÜŞÜŞÜ (ΔP = ½ρv²)',
        value: fmt(dP, 1),
        unit: 'Pa',
        sub: `Net kuvvet F_net = ${fmt(fNet, 2)} N`,
        accent: '#0ea5e9',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
