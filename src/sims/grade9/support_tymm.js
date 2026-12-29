import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 9. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.9.2.4-destek : İki Vektörün Adım Adım Toplanması (Kareli Düzlem)
 *  - FİZ.9.3.5-destek : Yüzen Bardağa Madenî Para Ekleme (Kaldırma Kuvveti)
 *  - FİZ.9.3.7-destek : İki Kâğıt Arasına Üfleme (Bernoulli Gösteri Deneyi)
 */
import { CONST, clamp, fmt, routeDistance } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';
import { drawGlassVessel, drawInstrumentPill, drawThermalSource, getStageLayout, drawStageHeader } from './g9_visual_kit.js';
import {
  DEG,
  drawArrowPx,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawMetalRect,
  drawStatusLED,
  drawShadedSphere,
  drawStudioBoard,
  drawWoodBox,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const G = CONST.g;

// A floating load displaces 1 mL per gram in water. The vessel starts
// at its outlet, and removing a load cannot draw water back from the catch.
export function paperEndGap(gap, speed) {
  return Math.max(0.4, gap - 2 * Math.min(gap * 0.45, 0.015 * speed * speed));
}

export function floatingCup(st) {
  const coins = Math.round(clamp(st.coins ?? 6, 0, 20));
  const coinG = clamp(st.coinMassG ?? 8, 5, 15);
  const cupG = clamp(st.cupMassG ?? 20, 10, 40);
  const area = clamp(st.cupAreaCm2 ?? 25, 20, 40);
  const mTotalG = cupG + coins * coinG;
  const spilled = Math.max(st.spilledMl ?? 0, mTotalG);
  const pending = st.cupDrops ?? [];
  const collected = spilled - pending.reduce((sum, drop) => sum + drop.ml, 0);
  const drops = pending.filter(drop => drop.age > 0).map(drop => (drop.age / 0.36) ** 2);
  return { coins, coinG, cupG, area, mTotalG, spilled, collected, drops,
    deficit: spilled - mTotalG, fkN: mTotalG * G / 1000, hSubCm: mTotalG / area };
}

function recordCupLoad(st, reset = false) {
  const { mTotalG } = floatingCup(st);
  if (reset || !Number.isFinite(st.spilledMl)) {
    st.spilledMl = mTotalG;
    st.cupDrops = [];
    return;
  }
  const extra = mTotalG - st.spilledMl;
  if (extra <= 0) return;
  st.spilledMl = mTotalG;
  // Each drawn drop represents a portion of the overflow, not a literal
  // drop of that volume. Keep previously released water in flight.
  const count = Math.min(5, Math.ceil(extra / 5));
  st.cupDrops = st.cupDrops.concat(Array.from({ length: count }, (_, i) => ({
    ml: extra / count, age: -i * 0.12
  })));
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
    title: 'İki Vektörün Toplanması',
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
      'Tahmin Et: Aynı düzlemdeki iki vektörün bileşkesinin büyüklüğü her zaman uzunluklarının düz toplamına mı eşittir? Yön değişirse bileşke nasıl etkilenir?',
      'Gözle: “Rehber adımı” sürgüsünü 1 → 2 → 3 sırasıyla kaydırıp birbirine dik iki vektör çiz; uzunluklardan birini değiştirerek başlangıç ile bitiş arasındaki uzaklığı ölç.',
      'Açıkla: B vektörünün yatay bileşenini sola yönelt. Bileşke nasıl değişti? Çizimini kullanarak açıkla.'
    ],
    misconception: 'Bileşke vektörü son vektörün ucundan başlangıca doğru (ters yönde) çizmek veya yönlere bakmadan uzunlukları doğrudan toplamak.',
    boundary: 'İki boyutta tam sayılı birim kare koordinatları içinde yalnızca iki vektör toplanır.',
    legend: [
      { color: '#ef4444', label: '1. Vektör (A⃗)' },
      { color: '#0ea5e9', label: '2. Vektör (B⃗)' },
      { color: '#22c55e', label: 'Bileşke' }
    ],
    controls: [
      { id: 'stepNo', integer: true, label: 'Rehber adımı', min: 1, max: 3, step: 1, default: 3, unit: '. adım' },
      { id: 'ax', label: 'A Yatay Bileşeni', min: -5, max: 5, step: 1, default: 3, unit: 'br' },
      { id: 'ay', label: 'A Düşey Bileşeni', min: -4, max: 4, step: 1, default: 1, unit: 'br' },
      { id: 'bx', label: 'B Yatay Bileşeni', min: -5, max: 5, step: 1, default: 1, unit: 'br' },
      { id: 'by', label: 'B Düşey Bileşeni', min: -4, max: 4, step: 1, default: 2, unit: 'br' }
    ],
    presets: [
      { label: 'Dik vektörler', values: { stepNo: 3, ax: 2, ay: 0, bx: 0, by: 3 } },
      { label: 'Aynı Yönlü', values: { stepNo: 3, ax: 3, ay: 0, bx: 2, by: 0 } },
      { label: 'Zıt yönlü vektörler', values: { stepNo: 3, ax: 4, ay: 2, bx: -4, by: -2 } },
      { label: 'Adım 1’den Başla', values: { stepNo: 1, ax: 3, ay: 1, bx: 1, by: 2 } }
    ],
    probe: {
      question: 'Önce 4 birim sağa, ardından 1 birim sola ve 4 birim yukarı ilerle. Başlangıç ve bitiş noktaları arasındaki uzaklık kaç birimdir?',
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
      st.walkPhase = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      st.walkPhase = Math.min(1, st.walkPhase + d * 0.36);
      st.finished = st.walkPhase >= 1;
    },
    measure(st) {
      const ax = Math.round(clamp(st.ax ?? 3, -5, 5));
      const ay = Math.round(clamp(st.ay ?? 1, -4, 4));
      const bx = Math.round(clamp(st.bx ?? 1, -5, 5));
      const by = Math.round(clamp(st.by ?? 2, -4, 4));
      const rx = ax + bx;
      const ry = ay + by;
      const aMag = Math.hypot(ax, ay);
      const bMag = Math.hypot(bx, by);
      const rMag = Math.hypot(rx, ry);
      const rDeg = rMag > 1e-4 ? ((Math.atan2(ry, rx) / DEG) + 360) % 360 : 0;
      const cosAB = (aMag > 1e-4 && bMag > 1e-4) ? clamp((ax * bx + ay * by) / (aMag * bMag), -1, 1) : 0;
      const thetaAB = (aMag > 1e-4 && bMag > 1e-4) ? Math.acos(cosAB) / DEG : 0;
      const curveFn = (x) => Math.hypot(ax + x, ay + by);
      const b = sampleBounds(curveFn, -5, 5, [0, rMag]);
      return {
        metrics: [
          { label: 'Bileşke |R⃗|', value: fmt(rMag, 2), unit: 'br' },
          { label: 'Yatay (R_x)', value: String(rx), unit: 'br' },
          { label: 'Düşey (R_y)', value: String(ry), unit: 'br' },
          { label: 'Yön Açısı', value: rMag ? fmt(rDeg, 0) : 'Tanımsız', unit: rMag ? '°' : '' },
          { label: 'Aradaki Açı (θ)', value: aMag && bMag ? fmt(thetaAB, 0) : 'Tanımsız', unit: aMag && bMag ? '°' : '' }
        ],
        headers: ['A⃗ (x, y)', 'B⃗ (x, y)', 'R_x', 'R_y', '|R⃗| (br)'],
        row: [`(${ax}, ${ay})`, `(${bx}, ${by})`, String(rx), String(ry), fmt(rMag, 2)],
        note: !aMag || !bMag
          ? 'Sıfır vektörünün yönü tanımsız olduğu için iki vektör arasındaki açı belirlenemez.'
          : rMag < 1e-4
          ? 'İki vektör eşit büyüklükte ve zıt yönlü olduğu için bileşke sıfır (R⃗ = 0⃗) oldu.'
          : `Kareleri sayarak kontrol edin: başlangıçtan ${rx >= 0 ? `${rx} sağa` : `${-rx} sola`}, ${ry >= 0 ? `${ry} yukarı` : `${-ry} aşağı`}.`,
        plot: {
          title: 'Yatay Bileşen Değişirken Bileşke Büyüklüğü',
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

      // Framed bevelled studio drafting board behind open-stage Cartesian grid
      lab.setView(0, 0, 20, 'br', 12);
      lab.drawStudioBay({ mode: 'mechanics' });
      const bTL = lab.toScreen(-9.2, 4.75);
      const bBR = lab.toScreen(9.2, -4.85);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 14, accent: PALETTE.cyan, gridStep: 0, bolts: true, bezel: 5
      });
      // Subtle concentric radial polar reference circles centered at origin
      const p0Pre = lab.toScreen(0, 0);
      ctx.save();
      rrect(ctx, bTL.x + 6, bTL.y + 6, bBR.x - bTL.x - 12, bBR.y - bTL.y - 12, 10);
      ctx.clip();
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 132, 199, 0.08)';
      ctx.lineWidth = 0.9;
      for (let rad = 2; rad <= 8; rad += 2) {
        ctx.beginPath();
        ctx.arc(p0Pre.x, p0Pre.y, rad * lab.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      // 3-step visual progress dot indicator & current step badge tucked neatly on top-right board rim
      for (let s = 1; s <= 3; s++) {
        const sx = bBR.x - 18 - (3 - s) * 18;
        const sy = bTL.y + 18;
        const active = s <= stepNo;
        const col = s === 1 ? PALETTE.red : s === 2 ? PALETTE.cyan : PALETTE.emerald;
        drawShadedSphere(ctx, sx, sy, active ? 5.2 : 3.8, active ? col : '#475569', { glow: s === stepNo ? 0.85 : 0 });
      }
      drawInstrumentPill(ctx, bTL.x + 16, bTL.y + 20, 'Adım', stepNo === 1 ? '1/3: A⃗ Çizimi' : stepNo === 2 ? '2/3: Uç Uca B⃗' : '3/3: Bileşke R⃗', {
        accent: stepNo === 1 ? PALETTE.red : stepNo === 2 ? PALETTE.cyan : PALETTE.emerald,
        dark,
        align: 'left'
      });
      lab.drawAxes('x (br)', 'y (br)');

      const p0 = lab.toScreen(0, 0);
      const pA = lab.toScreen(ax, ay);
      const pB0 = lab.toScreen(bx, by);
      const pR = lab.toScreen(rx, ry);

      // Translucent parallelogram guide on step >= 2 showing commutative vector shift
      if (stepNo >= 2 && (ax !== 0 || ay !== 0) && (bx !== 0 || by !== 0)) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex(PALETTE.cyan, dark ? 0.07 : 0.08);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pA.x, pA.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.lineTo(pB0.x, pB0.y);
        ctx.closePath();
        ctx.fill();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.red, 0.28);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pB0.x, pB0.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.restore();
      }

      // Right-triangle hatched gradient projection for resultant R⃗ on step 3
      if (stepNo >= 3 && (rx !== 0 || ry !== 0)) {
        const pRx = lab.toScreen(rx, 0);
        ctx.save();
        if (rx !== 0 && ry !== 0) {
          const tg = ctx.createLinearGradient(p0.x, p0.y, pR.x, pR.y);
          tg.addColorStop(0, rgbaFromHex(PALETTE.emerald, dark ? 0.08 : 0.09));
          tg.addColorStop(1, rgbaFromHex(PALETTE.emerald, dark ? 0.24 : 0.20));
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(pRx.x, pRx.y);
          ctx.lineTo(pR.x, pR.y);
          ctx.closePath();
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.16 : 0.14);
          ctx.lineWidth = 0.9;
          const minX = Math.min(p0.x, pR.x), maxX = Math.max(p0.x, pR.x);
          const minY = Math.min(p0.y, pR.y), maxY = Math.max(p0.y, pR.y);
          ctx.beginPath();
          for (let d = -Math.abs(maxY - minY); d < (maxX - minX) + Math.abs(maxY - minY); d += 11) {
            ctx.moveTo(minX + d, maxY);
            ctx.lineTo(minX + d + (maxY - minY), minY);
          }
          ctx.stroke();
          ctx.restore();
          // Crisp right-angle corner square marker
          const sq = 9;
          const sx = rx >= 0 ? -sq : sq;
          const sy = ry >= 0 ? -sq : sq;
          ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.72);
          ctx.lineWidth = 1.2;
          ctx.strokeRect(pRx.x + (sx < 0 ? sx : 0), pRx.y + (sy < 0 ? sy : 0), sq, sq);
        }
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.72);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pRx.x, pRx.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.restore();
        if (rx !== 0) lab.queueLabel(`R_x = ${rx}`, rx * 0.5, ry >= 0 ? -0.45 : 0.45, { color: PALETTE.emerald, plain: true, size: 10 });
        if (ry !== 0) lab.queueLabel(`R_y = ${ry}`, rx + (rx >= 0 ? 0.6 : -0.6), ry * 0.5, { color: PALETTE.emerald, plain: true, size: 10 });
        if (rMag > 0.6) {
          lab.drawAngleArc(0, 0, 1.1, 0, Math.atan2(ry, rx), `${fmt(rDeg, 0)}°`, PALETTE.amber);
        }
      }

      // Ghost origin-anchored B⃗ on step >= 2
      if (stepNo >= 2 && (bx !== 0 || by !== 0)) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.cyan, 0.45);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pB0.x, pB0.y);
        ctx.stroke();
        ctx.restore();
        lab.queueLabel(`B⃗_0 (${bx},${by})`, bx * 0.5, by * 0.5 - 0.35, { color: PALETTE.cyan, plain: true, size: 9.5 });
      }

      // Vector A
      if (ax !== 0 || ay !== 0) {
        lab.drawVector(0, 0, ax, ay, { color: PALETTE.red, label: `A⃗ (${ax}, ${ay})`, width: 3.4 });
      }
      // Vector B tip-to-tail
      if (stepNo >= 2 && (bx !== 0 || by !== 0)) {
        lab.drawVector(ax, ay, bx, by, { color: PALETTE.cyan, label: `B⃗ (${bx}, ${by})`, width: 3.4 });
      }
      // Resultant R
      if (stepNo >= 3) {
        if (rx !== 0 || ry !== 0) {
          lab.drawVector(0, 0, rx, ry, { color: PALETTE.emerald, label: `R⃗ (${rx}, ${ry}) = ${fmt(rMag, 2)} br`, width: 4.0 });
        } else {
          lab.queueLabel('Sıfır vektör', 0, -0.7, { color: PALETTE.emerald, size: 11, bold: true });
        }
      }

      // Live tip-to-tail vs resultant motion pucks when playing
      if ((st.t || 0) > 0.01 && (ax !== 0 || ay !== 0 || bx !== 0 || by !== 0)) {
        const u = clamp(st.walkPhase ?? 0, 0, 1);
        const segA = stepNo >= 2 ? clamp(u * 2, 0, 1) : u;
        const segB = stepNo >= 2 ? clamp((u - 0.5) * 2, 0, 1) : 0;
        const walkX = segA * ax + segB * bx;
        const walkY = segA * ay + segB * by;
        const pWalk = lab.toScreen(walkX, walkY);
        ctx.save();
        ctx.fillStyle = segB > 0 ? rgbaFromHex(PALETTE.cyan, 0.28) : rgbaFromHex(PALETTE.red, 0.28);
        ctx.beginPath(); ctx.arc(pWalk.x, pWalk.y, 11, 0, Math.PI * 2); ctx.fill();
        drawShadedSphere(ctx, pWalk.x, pWalk.y, 5.5, segB > 0 ? PALETTE.cyan : PALETTE.red, { rim: true });
        if (stepNo >= 3 && (rx !== 0 || ry !== 0)) {
          const pRes = lab.toScreen(u * rx, u * ry);
          ctx.fillStyle = rgbaFromHex(PALETTE.emerald, 0.28);
          ctx.beginPath(); ctx.arc(pRes.x, pRes.y, 11, 0, Math.PI * 2); ctx.fill();
          drawShadedSphere(ctx, pRes.x, pRes.y, 5.5, PALETTE.emerald, { rim: true });
        }
        ctx.restore();
      }

      // Machined flanged origin pivot collar & vector tip accent pins
      drawShadedSphere(ctx, p0.x, p0.y, 7.2, '#475569', { rim: true });
      drawBrassPin(ctx, p0.x, p0.y, 4.6, 'brass');
      if (ax !== 0 || ay !== 0) drawBrassPin(ctx, pA.x, pA.y, 3.5, 'red');
      if (stepNo >= 3 && (rx !== 0 || ry !== 0)) drawBrassPin(ctx, pR.x, pR.y, 3.6, 'emerald');

      // Direct drag handles on A⃗ tip and B⃗ tip
      lab.registerHandle('vec_a_tip', ax, ay, (nx, ny) => {
        st.ax = Math.round(clamp(nx, -5, 5));
        st.ay = Math.round(clamp(ny, -4, 4));
      }, { color: PALETTE.red, radius: 11, hint: 'A⃗ vektörünün ucunu sürükle' });

      if (stepNo >= 2) {
        lab.registerHandle('vec_b_tip', rx, ry, (nx, ny) => {
          st.bx = Math.round(clamp(nx - ax, -5, 5));
          st.by = Math.round(clamp(ny - ay, -4, 4));
        }, { color: PALETTE.cyan, radius: 11, hint: 'B⃗ vektörünün ucunu sürükle' });
      }

      const stepLabels = [
        'Adım 1: A⃗ vektörünü başlangıçtan çiz',
        'Adım 2: B⃗ vektörünü A⃗’nın ucuna paralel taşı',
        `Adım 3: Başlangıçtan bitişe R⃗ = (${rx}, ${ry}) → |R⃗| = ${fmt(rMag, 2)} br`
      ];
      lab.queueLabel(stepLabels[stepNo - 1], 0, -5.25, { color: PALETTE.cyan, size: 11.5, bold: true });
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
    title: 'Yüzen Bardağa Madenî Para Ekleme',
    formula: 'F_k = G_bardak + G_para = ρ_su · V_batan · g',
    skill: 'FBAB5 • Yüzen Cisimde Ağırlık, Batan Hacim ve Taşan Sıvıyı İlişkilendirme',
    outcome: 'Yüzen bir bardağın yükünü değiştirerek taşan su miktarını ve batma derinliğini karşılaştırır.',
    context: 'Bir bardağı suya bırakıp içine sırayla madenî paralar koyacaksın. Yükü değiştirirken hangi ölçümleri takip edersin?',
    guide: [
      'Önce boş bardağın batma derinliğini ölç.',
      'Paraları tek tek ekle. Damlama durunca toplanan suyun ağırlığını toplam ağırlıkla karşılaştır.',
      'Para sayısını sabit tutup taban alanını değiştir. Hangi ölçümlerde fark gördün?'
    ],
    steps: [
      'Tahmin Et: Bardağa para eklediğinde batma derinliği ve taşan su miktarı için ne beklersin?',
      'Gözle: Sağdaki terazide taşan sıvının ağırlığını, soldaki bardak ve paranın toplam ağırlığıyla karşılaştırın.',
      'Açıkla: Taban alanını iki katına çıkarınca batma derinliği ve taşan su nasıl değişti?'
    ],
    misconception: 'Yüzen cisim daha derine battığında kaldırma kuvvetinin ağırlıktan büyük hâle geldiğini veya taban alanı büyüyünce kaldırma kuvvetinin arttığını sanmak.',
    boundary: 'Deney taşma seviyesine kadar dolu kapla başlar. Para çıkarınca toplanan su geri dönmez. Yeni ölçüm için deneyi sıfırla. Dik silindirik bardağın hacmi 360 cm³ ve su yoğunluğu ρ_su = 1,0 g/cm³ (g = 10 m/s²; gerçek Dünya ortalaması ≈ 9,81 m/s²) alınmıştır; tüm ayarlarda toplam kütle 340 g değerini aşmayarak yüzme koşulu korunur.',
    legend: [
      { color: '#22c55e', label: 'Kaldırma kuvveti (F_k)' },
      { color: '#ef4444', label: 'Toplam ağırlık (G_top)' },
      { color: '#0ea5e9', label: 'Taşan su' }
    ],
    controls: [
      { id: 'coins', integer: true, label: 'Madenî para sayısı', min: 0, max: 20, step: 1, default: 6, unit: 'adet' },
      { id: 'coinMassG', label: '1 para kütlesi', min: 5, max: 15, step: 1, default: 8, unit: 'g' },
      { id: 'cupMassG', label: 'Boş bardak kütlesi', min: 10, max: 40, step: 5, default: 20, unit: 'g' },
      { id: 'cupAreaCm2', label: 'Bardak taban alanı', min: 20, max: 40, step: 5, default: 25, unit: 'cm²' }
    ],
    presets: [
      { label: 'Boş Bardak', values: { coins: 0, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: '5 Adet 1 TL', values: { coins: 5, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: '15 Para', values: { coins: 15, coinMassG: 8, cupMassG: 20, cupAreaCm2: 25 } },
      { label: 'Geniş Tabanlı Bardak', values: { coins: 15, coinMassG: 8, cupMassG: 20, cupAreaCm2: 40 } }
    ],
    probe: {
      question: 'Suda yüzen 20 g’lık plastik bardağın içine her biri 8 g olan 5 madenî para konulursa (ρ_su = 1 g/cm³) bardak kaç cm³ su taşırır?',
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
      recordCupLoad(st, true);
    },
    onControlChange(st, reason) {
      recordCupLoad(st, reason === 'preset');
    },
    update(st, dt) {
      recordCupLoad(st);
      if (!st.cupDrops.length || !(dt > 0)) return;
      st.cupDrops = st.cupDrops.map(({ ml, age }) => ({ ml, age: age + dt }))
        .filter(drop => drop.age < 0.36);
    },
    measure(st) {
      const { coins, coinG, cupG, area, mTotalG, fkN, hSubCm, spilled } = floatingCup(st);
      const curveFn = (n) => ((cupG + n * coinG) / 1000) * G;
      const b = sampleBounds(curveFn, 0, 20, [0, fkN]);
      return {
        metrics: [
          { label: 'Kaldırma (F_k)', value: fmt(fkN, 2), unit: 'N' },
          { label: 'Toplam Ağırlık', value: fmt(fkN, 2), unit: 'N' },
          { label: 'Toplam taşan su', value: fmt(spilled, 0), unit: 'cm³' },
          { label: 'Batma Derinliği', value: fmt(hSubCm, 1), unit: 'cm' }
        ],
        headers: ['Para (adet)', 'm_top (g)', 'G_top (N)', 'F_k (N)', 'V_taşan (cm³)', 'h_batan (cm)', 'Taban alanı (cm²)'],
        row: [String(coins), fmt(mTotalG, 0), fmt(fkN, 2), fmt(fkN, 2), fmt(spilled, 0), fmt(hSubCm, 1), fmt(area, 0)],
        note: `Ağırlık ${fmt(fkN, 2)} N · Taşan su ${fmt(spilled, 0)} mL`,
        plot: {
          title: 'Para Sayısına Göre Kaldırma Kuvveti',
          xLabel: 'Madenî para sayısı (adet)',
          yLabel: 'Kaldırma kuvveti F_k (N)',
          xMin: 0,
          xMax: 20,
          yMin: 0,
          yMax: Math.max(b.yMax, 1),
          curveFn,
          seriesLabel: 'Kaldırma kuvveti',
          point: { x: coins, y: curveFn(coins), label: `${fmt(fkN, 2)} N` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const { coins, area, mTotalG, fkN, hSubCm, collected, deficit, drops } = floatingCup(st);
      const t = st.t || 0;

      // Open-stage wet lab bench (matching fluids.js aesthetic)
      lab.setView(0, 0, 15.6, 'cm', 8.8);
      lab.drawStudioBay({ mode: 'fluid' });
      lab.drawLabBench(-3.2, -7.2, 7.2, { thickness: 0.45, material: 'oak' });

      // Main overflow tank on left (x = -5.4 to 0.8, bench at y = -3.2)
      const pTankL = lab.toScreen(-5.4, 2.5);
      const pTankR = lab.toScreen(0.8, -3.2);
      const tankX = pTankL.x;
      const tankY = pTankL.y;
      const tankW = pTankR.x - pTankL.x;
      const tableY = pTankR.y;
      const tankH = tableY - tankY;
      const outletY = tankY + tankH * 0.30;
      const waterY = outletY + tankH * 0.12 * deficit / 360;

      // Subtle ambient studio backlight glow & grounded tank contact shadow
      ctx.save();
      const glowBg = ctx.createRadialGradient(tankX + tankW * 0.5, waterY + 28, 18, tankX + tankW * 0.5, waterY + 40, tankW * 0.95);
      glowBg.addColorStop(0, dark ? 'rgba(14, 165, 233, 0.14)' : 'rgba(56, 189, 248, 0.11)');
      glowBg.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = glowBg;
      ctx.fillRect(tankX - 60, tankY - 40, tankW + 160, tankH + 55);
      drawContactShadow(ctx, tankX + tankW * 0.5, tableY + 3, tankW * 0.52, 7, dark ? 0.45 : 0.22);
      // Rear optical glass tint wall & rubber anti-slip mat
      const backGlass = ctx.createLinearGradient(tankX, tankY, tankX + tankW, tableY);
      backGlass.addColorStop(0, dark ? 'rgba(186, 230, 253, 0.08)' : 'rgba(224, 242, 254, 0.48)');
      backGlass.addColorStop(0.5, dark ? 'rgba(148, 163, 184, 0.03)' : 'rgba(255, 255, 255, 0.28)');
      backGlass.addColorStop(1, dark ? 'rgba(56, 189, 248, 0.09)' : 'rgba(186, 230, 253, 0.36)');
      ctx.fillStyle = backGlass;
      ctx.fillRect(tankX, tankY, tankW, tankH);
      drawMetalRect(ctx, tankX - 4, tableY - 4, tankW + 8, 6, { tone: 'dark', radius: 2, sheen: false });
      ctx.restore();

      // Volumetric water body with sinusoidal meniscus wave, caustic rays & oxygen bubbles
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tankX + 4, waterY);
      const waveSegs = 28;
      for (let i = 1; i <= waveSegs; i++) {
        const wx = tankX + 4 + ((tankW - 8) * i) / waveSegs;
        const wy = waterY + Math.sin(i * 0.72 + t * 2.8) * 1.6;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(tankX + tankW - 4, tableY - 4);
      ctx.lineTo(tankX + 4, tableY - 4);
      ctx.closePath();
      const wg = ctx.createLinearGradient(tankX, waterY, tankX, tableY);
      wg.addColorStop(0, dark ? 'rgba(125, 211, 252, 0.48)' : 'rgba(56, 189, 248, 0.44)');
      wg.addColorStop(0.35, dark ? 'rgba(14, 165, 233, 0.42)' : 'rgba(14, 165, 233, 0.48)');
      wg.addColorStop(1, dark ? 'rgba(7, 89, 133, 0.68)' : 'rgba(3, 105, 161, 0.66)');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Animated angled underwater caustic sunbeams
      for (let c = 0; c < 4; c++) {
        const cx0 = tankX + tankW * (0.14 + c * 0.24) + Math.sin(t * 1.1 + c * 1.7) * 9;
        const cg = ctx.createLinearGradient(cx0, waterY, cx0 + 28, tableY);
        cg.addColorStop(0, 'rgba(224, 242, 254, 0.20)');
        cg.addColorStop(1, 'rgba(224, 242, 254, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(cx0, waterY);
        ctx.lineTo(cx0 + 22, waterY);
        ctx.lineTo(cx0 + 52, tableY);
        ctx.lineTo(cx0 + 18, tableY);
        ctx.closePath();
        ctx.fill();
      }
      // Tiny rising micro-bubbles
      for (let b = 0; b < 9; b++) {
        const u = ((t * (0.18 + (b % 3) * 0.07)) + b * 0.13) % 1;
        const bx = tankX + 18 + ((b * 47) % Math.max(24, tankW - 36)) + Math.sin(t * 3 + b) * 3;
        const by = tableY - 12 - u * (tableY - waterY - 18);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.52)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, 1.6 + (b % 3) * 0.9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      // Luminous surface meniscus ribbon + anlık yüzme kuvveti etiketi
      {
        const compactFk = lab.width < 460;
        const pFk = lab.toScreen(-7.2, compactFk ? 4.95 : 4.65);
        drawInstrumentPill(ctx, pFk.x, pFk.y, 'Arşimet Dengesi', compactFk ? `${coins} para · Fₖ=${fmt(fkN, 2)} N` : `${coins} para · h_batan=${fmt(hSubCm, 2)} cm · Fₖ=${fmt(fkN, 2)} N`, {
          accent: PALETTE.cyan,
          dark,
          align: 'left'
        });
        if (Array.isArray(lab._obstacles)) {
          lab._obstacles.push({ x: pFk.x - 4, y: pFk.y - 16, w: compactFk ? 190 : 280, h: 32 });
        }
      }
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tankX + 4, waterY);
      for (let i = 1; i <= waveSegs; i++) {
        const wx = tankX + 4 + ((tankW - 8) * i) / waveSegs;
        const wy = waterY + Math.sin(i * 0.72 + t * 2.8) * 1.6;
        ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      ctx.restore();

      // Floating cylindrical glass/acrylic cup with submerged depth highlight & stacked milled coins
      const areaFrac = (area - 20) / 20;
      const cupBotW = clamp(tankW * (0.30 + areaFrac * 0.20), 62, tankW * 0.50);
      const cupTopW = cupBotW;
      const cupH = clamp(tankH * (0.58 - areaFrac * 0.16), 68, tankH * 0.60);
      const liveSubFrac = mTotalG / 360;
      const midCupX = tankX + tankW * 0.48;
      const cupBot = Math.min(tableY - 20, waterY + liveSubFrac * cupH);
      const cupTop = cupBot - cupH;

      const traceCup = () => {
        ctx.beginPath();
        ctx.moveTo(midCupX - cupTopW * 0.5, cupTop);
        ctx.lineTo(midCupX + cupTopW * 0.5, cupTop);
        ctx.lineTo(midCupX + cupBotW * 0.5, cupBot);
        ctx.lineTo(midCupX - cupBotW * 0.5, cupBot);
        ctx.closePath();
      };

      ctx.save();
      // Soft shadow cast inside water beneath floating cup
      drawContactShadow(ctx, midCupX, tableY - 7, cupBotW * 0.56, 5.5, 0.22);
      traceCup();
      const cupGrad = ctx.createLinearGradient(midCupX - cupTopW * 0.5, cupTop, midCupX + cupTopW * 0.5, cupTop);
      cupGrad.addColorStop(0, dark ? 'rgba(241, 245, 249, 0.34)' : 'rgba(255, 255, 255, 0.82)');
      cupGrad.addColorStop(0.24, dark ? 'rgba(226, 232, 240, 0.12)' : 'rgba(241, 245, 249, 0.44)');
      cupGrad.addColorStop(0.76, dark ? 'rgba(203, 213, 225, 0.10)' : 'rgba(226, 232, 240, 0.40)');
      cupGrad.addColorStop(1, dark ? 'rgba(248, 250, 252, 0.28)' : 'rgba(255, 255, 255, 0.76)');
      ctx.fillStyle = cupGrad;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Subtle emerald submerged-depth tint band inside cup outline
      if (cupBot > waterY) {
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.13 : 0.11);
        ctx.fillRect(midCupX - cupTopW * 0.6, waterY, cupTopW * 1.2, cupBot - waterY);
      }
      // Stacked bi-metallic coins with 3D milled rim edge & specular glint
      const coinRx = 7.8;
      const coinRy = 2.8;
      const cols = Math.max(3, Math.floor((cupBotW - 14) / (coinRx * 2.05)));
      for (let i = 0; i < coins; i++) {
        const cCol = i % cols;
        const cRow = Math.floor(i / cols);
        const span = Math.max(0, cupBotW - coinRx * 2 - 12);
        const cx = midCupX - span * 0.5 + (cols > 1 ? (cCol * span) / (cols - 1) : 0);
        const cy = cupBot - 6 - cRow * 5.2;
        if (cy < cupTop + 6) break;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(cx - coinRx, cy, coinRx * 2, 2.3);
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2.3, coinRx, coinRy * 0.9, 0, 0, Math.PI);
        ctx.fill();
        const cg = ctx.createLinearGradient(cx - coinRx, cy - coinRy, cx + coinRx, cy + coinRy);
        cg.addColorStop(0, '#f8fafc');
        cg.addColorStop(0.5, '#cbd5e1');
        cg.addColorStop(1, '#64748b');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(cx, cy, coinRx, coinRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const bg = ctx.createLinearGradient(cx - 4, cy - 2, cx + 4, cy + 2);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.5, '#f59e0b');
        bg.addColorStop(1, '#b45309');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, coinRx * 0.62, coinRy * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ribbed horizontal volume lines & front vertical cup glass gleam
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(midCupX - cupBotW * 0.36, cupTop + 4, 5.5, cupH - 10);
      ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.25)' : 'rgba(71, 85, 105, 0.22)';
      ctx.lineWidth = 0.9;
      for (let r = 1; r <= 4; r++) {
        const ry = cupBot - (cupH * r) / 5;
        ctx.beginPath();
        ctx.moveTo(midCupX + cupBotW * 0.22, ry);
        ctx.lineTo(midCupX + cupBotW * 0.44, ry);
        ctx.stroke();
      }
      ctx.restore();
      traceCup();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      // Thick rolled upper cup rim ellipse
      ctx.strokeStyle = dark ? '#f8fafc' : '#475569';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(midCupX, cupTop, cupTopW * 0.5, 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Submerged draft indicator bar (visual h_batma span beside cup)
      if (cupBot > waterY + 6) {
        const bx = midCupX + cupTopW * 0.5 + 11;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx - 4, waterY);
        ctx.lineTo(bx + 4, waterY);
        ctx.moveTo(bx, waterY);
        ctx.lineTo(bx, cupBot);
        ctx.moveTo(bx - 4, cupBot);
        ctx.lineTo(bx + 4, cupBot);
        ctx.stroke();
      }
      ctx.restore();

      // Tank optical glass outline, etched mL scale graduations & overflow spout
      const pCatchL = lab.toScreen(2.4, -0.18);
      const pCatchR = lab.toScreen(5.6, -2.55);
      const catchX = pCatchL.x;
      const catchY = pCatchL.y;
      const catchW = pCatchR.x - pCatchL.x;
      const catchH = pCatchR.y - pCatchL.y;
      const spoutEndX = catchX + catchW * 0.25;
      const spoutEndY = outletY + (catchY - outletY) * 0.56;

      ctx.save();
      // Etched ruler graduations inside left tank wall
      ctx.strokeStyle = dark ? 'rgba(224, 242, 254, 0.48)' : 'rgba(2, 132, 199, 0.48)';
      for (let i = 1; i <= 10; i++) {
        const ty = tableY - 8 - ((tankH - 22) * i) / 10;
        const maj = i % 2 === 0;
        ctx.lineWidth = maj ? 1.4 : 0.85;
        ctx.beginPath();
        ctx.moveTo(tankX + 2, ty);
        ctx.lineTo(tankX + (maj ? 14 : 8), ty);
        ctx.stroke();
      }
      // Diagonal tank glass reflection ribbon
      ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(tankX + 8, tankY + 6, 10, tankH - 14);
      if (drops.length && deficit === 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(tankX + tankW - 1, outletY + 2.5);
        ctx.lineTo(spoutEndX + 1, spoutEndY + 1);
        ctx.stroke();
      }
      ctx.strokeStyle = dark ? '#bae6fd' : '#0284c7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tankX, tankY);
      ctx.lineTo(tankX, tableY);
      ctx.lineTo(tankX + tankW, tableY);
      ctx.lineTo(tankX + tankW, outletY + 7);
      ctx.lineTo(spoutEndX, spoutEndY + 5);
      ctx.moveTo(tankX + tankW, tankY);
      ctx.lineTo(tankX + tankW, outletY - 2);
      ctx.lineTo(spoutEndX + 3, spoutEndY - 3);
      ctx.stroke();

      // Catch beaker + finite overflow + volumetric water
      drawContactShadow(ctx, catchX + catchW * 0.5, tableY + 3, catchW * 0.58, 6, dark ? 0.42 : 0.20);
      const fillFrac = collected / 360;
      const fillH = fillFrac * (catchH - 8);
      const catchSurfY = catchY + catchH - fillH;
      for (const progress of drops) {
        const dropY = spoutEndY + 4 + progress * (catchSurfY - spoutEndY - 4);
        drawShadedSphere(ctx, spoutEndX, dropY, 3.5, '#38bdf8', { glow: 0.45 });
      }
      const cwg = ctx.createLinearGradient(catchX, catchSurfY, catchX, catchY + catchH);
      cwg.addColorStop(0, 'rgba(56, 189, 248, 0.62)');
      cwg.addColorStop(1, 'rgba(3, 105, 161, 0.72)');
      ctx.fillStyle = cwg;
      rrect(ctx, catchX + 3, catchSurfY, catchW - 6, fillH, 2.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.fillRect(catchX + 4, catchSurfY, catchW - 8, 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(catchX + 7, catchY + 5, 6, catchH - 11);
      for (let i = 1; i <= 5; i++) {
        const ty = catchY + catchH - ((catchH - 12) * i) / 5;
        ctx.strokeStyle = dark ? 'rgba(224, 242, 254, 0.45)' : 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(catchX + catchW - 10, ty);
        ctx.lineTo(catchX + catchW - 2, ty);
        ctx.stroke();
      }
      ctx.strokeStyle = dark ? '#bae6fd' : '#0284c7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(catchX, catchY);
      ctx.lineTo(catchX, catchY + catchH);
      ctx.lineTo(catchX + catchW, catchY + catchH);
      ctx.lineTo(catchX + catchW, catchY);
      ctx.stroke();

      // Machined digital scale base beneath catch beaker (explicit fillStyle fix!)
      drawMetalRect(ctx, catchX - 10, pCatchR.y, catchW + 20, tableY - pCatchR.y, { tone: 'steel', radius: 5, rivets: true, rivetInset: 5 });
      rrect(ctx, catchX + 2, pCatchR.y + 4, catchW - 4, Math.max(14, tableY - pCatchR.y - 8), 3.5);
      ctx.fillStyle = '#091426';
      ctx.fill();
      ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      drawRichText(ctx, `${fmt(collected * G / 1000, 2)} N (${fmt(collected, 0)} g)`, catchX + catchW * 0.5, (pCatchR.y + tableY) * 0.5 + 1, 10.2, '800', 'center');
      ctx.restore();

      // Force vectors on the cup in world coordinates
      const cupWorldY = lab.toWorld(midCupX, (cupTop + cupBot) * 0.5).y;
      const vecLen = clamp(0.9 + fkN * 0.65, 0.9, 2.3);
      lab.drawVector(-2.7, cupWorldY, 0, -vecLen, { color: PALETTE.red, label: `G_top = ${fmt(fkN, 2)} N`, width: 3.2 });
      lab.drawVector(-2.0, cupWorldY - 0.5, 0, vecLen, { color: PALETTE.emerald, label: `F_k = ${fmt(fkN, 2)} N`, width: 3.2 });

      // Draggable handle on cup to adjust coin count directly
      lab.registerHandle('coins_drag', -2.3, cupWorldY + 0.9, (_, wy) => {
        const nextCoins = Math.round(clamp((2.2 - wy) * 8, 0, 20));
        st.coins = nextCoins;
        recordCupLoad(st);
      }, { color: PALETTE.amber, radius: 11, hint: 'Aşağı/yukarı sürükleyerek para sayısını değiştir' });

      lab.queueLabel(`Toplanan: ${fmt(collected, 0)} cm³  |  Batma: ${fmt(hSubCm, 1)} cm`, 4.0, 1.35, {
        color: PALETTE.cyan,
        size: 11,
        bold: true
      });
      lab.queueLabel(`Toplam kütle ${fmt(mTotalG, 0)} g`, -2.3, 2.75, {
        color: PALETTE.emerald,
        size: 11,
        bold: true
      });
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
    title: 'İki Kâğıt Arasına Üfleme Deneyi',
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
      'Tahmin Et: Üflemeden önce iki taraftaki basınçlar ve kâğıtların konumları için ne öngörüyorsun?',
      'Gözle: Üfleme hızını kademeli olarak 12 m/s’ye çıkarın; kâğıtların arasındaki akış çizgilerinin sıklaştığını ve yaprakların içeri büküldüğünü izleyin.',
      'Açıkla: Üfleme hızını 6 m/s’den 12 m/s’ye çıkar. İki denemedeki basınç farklarını karşılaştır.'
    ],
    misconception: 'İki kâğıdın arasına üflenen havanın onları dışa doğru itip ayıracağını sanmak.',
    boundary: 'Oda sıcaklığında sıkıştırılamaz hava (ρ = 1,225 kg/m³) ve her biri 15 cm × 21 cm (A = 0,0315 m²) yarım kâğıt için idealleştirilmiş Bernoulli bağıntısı (ΔP ≈ ½ρv²) kullanılır; gerçek deneyde jet sürüklenmesi (entrainment) ve Coandă yüzey eğriliği de yaklaşmaya ek katkı sağlar.',
    legend: [
      { color: '#0ea5e9', label: 'Hızlı iç hava (düşük P_iç)' },
      { color: '#ef4444', label: 'Dış açık hava basıncı (büyük P_dış)' },
      { color: '#22c55e', label: 'İçe iten net kuvvet (F_net)' }
    ],
    controls: [
      { id: 'blowSpeed', label: 'Üfleme hızı', min: 0, max: 18, step: 1, default: 10, unit: 'm/s' },
      { id: 'gapCm', label: 'Başlangıç aralığı', min: 2, max: 10, step: 0.5, default: 6, unit: 'cm' }
    ],
    presets: [
      { label: 'Üfleme Yok', values: { blowSpeed: 0, gapCm: 6 } },
      { label: 'Hafif Üfleme', values: { blowSpeed: 6, gapCm: 6 } },
      { label: 'Güçlü Üfleme', values: { blowSpeed: 12, gapCm: 6 } },
      { label: 'Çok Hızlı', values: { blowSpeed: 18, gapCm: 5 } }
    ],
    probe: {
      question: 'Düşey asılı iki kâğıdın arasına güçlü biçimde üflendiğinde kâğıtların birbirine yaklaşmasının nedeni nedir?',
      options: [
        'Hızlı üflenen hava akımı iki kâğıdı mıknatıs gibi kendine çeker',
        'Aradaki hızlı havanın basıncı dış hava basıncından küçük olur',
        'Üfleme etkisi iki kâğıdın yer çekimi ağırlığını geçici olarak sıfırlar',
        'Kâğıtların dış tarafındaki durgun havanın sıcaklığı aniden yükselir'
      ],
      correct: 1,
      explanation: 'Aradaki hızlanan havanın basıncı düşer (P_iç < P_dış). Dışarıdaki daha büyük açık hava basıncı kâğıtları içe doğru iter.'
    },
    init(st) {
      st.blowSpeed = st.blowSpeed ?? 10;
      st.gapCm = st.gapCm ?? 6;
      st.t = 0;
    },
    onControlChange() {},
    update() {},
    measure(st) {
      const v = clamp(st.blowSpeed ?? 10, 0, 18);
      const gap = clamp(st.gapCm ?? 6, 2, 10);
      const rho = 1.225;
      const dP = 0.5 * rho * v * v;
      const pIn = CONST.P_atm - dP;
      const fNet = dP * 0.0315;
      const endGap = paperEndGap(gap, v);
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
          ? 'İki kâğıdın konumunu karşılaştır.'
          : `Aradaki hava ${fmt(v, 0)} m/s hızlandığından ideal Bernoulli farkı ΔP = ${fmt(dP, 1)} Pa olur; dış basınç kâğıtları ${fmt(fNet, 2)} N ile içe itiyor.`,
        plot: {
          title: 'Üfleme Hızı ve Basınç Farkı',
          xLabel: 'Üfleme hızı v (m/s)',
          yLabel: 'Basınç farkı ΔP (Pa)',
          xMin: 0,
          xMax: 18,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: 'Basınç farkı',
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

      // Open-stage Bernoulli air-gap demonstration
      lab.setView(0, 0, 15.2, 'cm', 8.6);
      lab.drawStudioBay({ mode: 'fluid' });
      const pBar = lab.toScreen(0, 2.3);
      const pBot = lab.toScreen(0, -2.8);
      const paperH = pBot.y - pBar.y;
      const halfGapW = clamp((gap / 10) * 2.2, 0.65, 2.2);
      const halfGapPx = halfGapW * lab.scale;
      const bendPx = halfGapPx * (1 - paperEndGap(gap, v) / gap);
      const flutter = v > 0 ? Math.sin(t * (10 + v * 0.9)) * clamp(v * 0.14, 0.4, 2.6) : 0;

      // Grounded lab bench & dual-post brushed-steel clamping gantry frame
      lab.drawLabBench(-3.15, -6.9, 6.9, { thickness: 0.38, material: 'slate' });
      const pBench = lab.toScreen(0, -3.15);
      const postSpan = halfGapPx + 58;
      // Soft radial ambient low-pressure zone aura centered between papers
      if (v > 0.2) {
        const intensity = clamp(v / 18, 0, 1);
        const jetGlow = ctx.createRadialGradient(pBar.x, pBar.y + paperH * 0.48, 6, pBar.x, pBar.y + paperH * 0.48, Math.max(42, halfGapPx * 1.15));
        jetGlow.addColorStop(0, rgbaFromHex('#38bdf8', (dark ? 0.34 : 0.24) * intensity));
        jetGlow.addColorStop(0.6, rgbaFromHex('#0ea5e9', (dark ? 0.14 : 0.09) * intensity));
        jetGlow.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = jetGlow;
        ctx.fillRect(pBar.x - halfGapPx - 20, pBar.y, (halfGapPx + 20) * 2, paperH + 22);
      }
      for (const side of [-1, 1]) {
        const gx = pBar.x + side * postSpan;
        drawContactShadow(ctx, gx, pBench.y + 2, 22, 4.5, dark ? 0.42 : 0.20);
        drawMetalRect(ctx, gx - 5, pBar.y - 4, 10, pBench.y - pBar.y + 4, { tone: 'steel', dir: 'h', radius: 2 });
        drawMetalRect(ctx, gx - 18, pBench.y - 8, 36, 9, { tone: 'dark', radius: 3, rivets: true, rivetInset: 4 });
        drawMetalRect(ctx, gx - 9, pBar.y - 9, 18, 16, { tone: 'dark', radius: 3 });
        drawBrassPin(ctx, gx, pBar.y - 1, 2.8, 'brass');
      }
      // Overhead chrome support bar with subtle etched graduation ticks
      drawMetalRect(ctx, pBar.x - postSpan - 6, pBar.y - 5, (postSpan + 6) * 2, 9, { tone: 'steel', radius: 3, shadow: 2 });

      // Machined cutaway air-blower nozzle with louver housing & spinning impeller indicator
      const pNozTop = lab.toScreen(0, 3.55);
      const pNozBot = lab.toScreen(0, 2.45);
      ctx.save();
      drawMetalRect(ctx, pNozTop.x - 32, pNozTop.y - 12, 64, 14, { tone: 'anodized', radius: 4, rivets: true, rivetInset: 4 });
      const nozGrad = ctx.createLinearGradient(pNozTop.x - 26, 0, pNozTop.x + 26, 0);
      nozGrad.addColorStop(0, '#334155');
      nozGrad.addColorStop(0.28, '#e2e8f0');
      nozGrad.addColorStop(0.55, '#94a3b8');
      nozGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = nozGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pNozTop.x - 27, pNozTop.y);
      ctx.lineTo(pNozTop.x + 27, pNozTop.y);
      ctx.lineTo(pNozBot.x + 15, pNozBot.y);
      ctx.lineTo(pNozBot.x - 15, pNozBot.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Anodized muzzle flange ring & spinning impeller blur strip
      drawMetalRect(ctx, pNozBot.x - 17, pNozBot.y - 4, 34, 5, { tone: 'brass', radius: 2 });
      const fanSpin = t * v * 1.4;
      ctx.strokeStyle = rgbaFromHex('#38bdf8', v > 0.2 ? 0.72 : 0.28);
      ctx.lineWidth = 1.5;
      for (let b = 0; b < 3; b++) {
        const bx = pNozTop.x + Math.sin(fanSpin + b * 2.09) * 16;
        ctx.beginPath();
        ctx.moveTo(bx, pNozTop.y - 9);
        ctx.lineTo(bx, pNozTop.y - 1);
        ctx.stroke();
      }
      ctx.restore();

      // Volumetric tapered Bernoulli jet core + animated curved streamline ribbons + velocity tracers
      if (v > 0.2) {
        {
          const pBer = lab.toScreen(6.8, 3.9);
          drawInstrumentPill(ctx, pBer.x, pBer.y, 'Bernoulli', `ΔP = ${fmt(dP, 1)} Pa · F_çekme = ${fmt(fNet, 2)} N`, {
            accent: PALETTE.blue,
            dark,
            align: 'right'
          });
        }
        const fracV = clamp(v / 18, 0, 1);
        const jetCore = ctx.createLinearGradient(pBar.x, pNozBot.y, pBar.x, pBot.y + 12);
        jetCore.addColorStop(0, rgbaFromHex('#e0f2fe', 0.36 * fracV));
        jetCore.addColorStop(0.45, rgbaFromHex('#38bdf8', 0.22 * fracV));
        jetCore.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = jetCore;
        ctx.beginPath();
        ctx.moveTo(pBar.x - 12, pNozBot.y);
        ctx.lineTo(pBar.x + 12, pNozBot.y);
        const wMid = Math.max(8, (halfGapPx - bendPx) * 0.72);
        ctx.quadraticCurveTo(pBar.x + wMid, pBar.y + paperH * 0.55, pBar.x + wMid * 0.8, pBot.y + 12);
        ctx.lineTo(pBar.x - wMid * 0.8, pBot.y + 12);
        ctx.quadraticCurveTo(pBar.x - wMid, pBar.y + paperH * 0.55, pBar.x - 12, pNozBot.y);
        ctx.closePath();
        ctx.fill();

        const lineCount = v >= 12 ? 7 : v >= 5 ? 5 : 3;
        const dashOff = (t * (26 + v * 14)) % 22;
        for (let k = 0; k < lineCount; k++) {
          const frac = lineCount === 1 ? 0 : (k / (lineCount - 1)) * 2 - 1;
          const x0 = pBar.x + frac * Math.min(13, halfGapPx * 0.44);
          const xc = pBar.x + frac * ((halfGapPx - bendPx) * 0.52);
          const x1 = pBar.x + frac * ((halfGapPx - bendPx) * 0.42);
          const yc = pBar.y + paperH * 0.55;
          const y1 = pBot.y + 10;
          ctx.save();
          ctx.setLineDash([12, 10]);
          ctx.lineDashOffset = -dashOff;
          ctx.strokeStyle = Math.abs(frac) < 0.35 ? '#e0f2fe' : PALETTE.cyan;
          ctx.globalAlpha = 0.45 + 0.45 * (1 - Math.abs(frac) * 0.55);
          ctx.lineWidth = 1.4 + fracV * 1.2;
          ctx.beginPath();
          ctx.moveTo(x0, pNozBot.y);
          ctx.quadraticCurveTo(xc, yc, x1, y1);
          ctx.stroke();
          ctx.restore();
          const u = ((t * (0.9 + fracV * 1.8)) + k * 0.19) % 1;
          const mu = 1 - u;
          const px = mu * mu * x0 + 2 * mu * u * xc + u * u * x1;
          const py = mu * mu * pNozBot.y + 2 * mu * u * yc + u * u * y1;
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Compact miniature glass U-tube ΔP manometer mounted neatly beside right gantry post (no extra text)
      const manX = pBar.x + postSpan + 36;
      const manTop = pBar.y + 28;
      const manBot = pBench.y - 24;
      const manH = manBot - manTop;
      const manShift = clamp((dP / 200) * (manH * 0.34), 0, manH * 0.36);
      drawMetalRect(ctx, manX - 18, manTop - 8, 36, manH + 22, { tone: dark ? 'anodized' : 'aluminum', radius: 6, rivets: true, rivetInset: 3.5 });
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.34)' : 'rgba(51, 65, 85, 0.30)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(manX - 8, manTop + 2);
      ctx.lineTo(manX - 8, manBot - 6);
      ctx.arc(manX, manBot - 6, 8, Math.PI, 0, true);
      ctx.lineTo(manX + 8, manTop + 2);
      ctx.stroke();
      const midM = manTop + manH * 0.5;
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(manX - 8, midM - manShift);
      ctx.lineTo(manX - 8, manBot - 6);
      ctx.arc(manX, manBot - 6, 8, Math.PI, 0, true);
      ctx.lineTo(manX + 8, midM + manShift);
      ctx.stroke();
      ctx.restore();

      // Brass swivel clamps & shaded 3D ribbon paper sheets with fold highlights
      for (const side of [-1, 1]) {
        const px = pBar.x + side * halfGapPx;
        const xTop = pBar.x + side * halfGapPx;
        const xCtrl = pBar.x + side * (halfGapPx - bendPx * 0.85) - side * flutter;
        const xBot = pBar.x + side * (halfGapPx - bendPx) - side * flutter;
        // Soft outer cast shadow
        ctx.save();
        ctx.strokeStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xTop + 3, pBar.y + 10);
        ctx.quadraticCurveTo(xCtrl + 3, pBar.y + paperH * 0.56, xBot + 3, pBot.y + 2);
        ctx.stroke();
        // Thick paper card sheet gradient stroke
        const pg = ctx.createLinearGradient(xTop, pBar.y, xBot, pBot.y);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.5, dark ? '#e2e8f0' : '#f8fafc');
        pg.addColorStop(1, dark ? '#cbd5e1' : '#e2e8f0');
        ctx.strokeStyle = pg;
        ctx.lineWidth = 8.2;
        ctx.beginPath();
        ctx.moveTo(xTop, pBar.y + 8);
        ctx.quadraticCurveTo(xCtrl, pBar.y + paperH * 0.55, xBot, pBot.y);
        ctx.stroke();
        // Paper spine edge shading & crisp highlight
        ctx.strokeStyle = dark ? '#64748b' : '#334155';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xTop + side * 3.8, pBar.y + 8);
        ctx.quadraticCurveTo(xCtrl + side * 3.8, pBar.y + paperH * 0.55, xBot + side * 3.8, pBot.y);
        ctx.stroke();
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.25 + clamp(v / 18, 0, 1) * 0.45);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xTop - side * 3.6, pBar.y + 8);
        ctx.quadraticCurveTo(xCtrl - side * 3.6, pBar.y + paperH * 0.55, xBot - side * 3.6, pBot.y);
        ctx.stroke();
        ctx.restore();
        drawMetalRect(ctx, px - 8, pBar.y - 8, 16, 17, { tone: 'brass', radius: 3, shadow: 1.5 });
        drawBrassPin(ctx, px, pBar.y, 2.9, 'steel');
      }

      // Show the resultant on each sheet. At equal pressures there is no net arrow.
      if (dP > 0 && lab.showVectors !== false) {
        const len = .65 + 1.35 * dP / 198.45;
        for (const side of [-1, 1]) {
          const x = side * (halfGapW - .7 * bendPx / lab.scale + .2);
          lab.drawVector(x + side * len, -.5, -side * len, 0, { color: PALETTE.red, label: 'F_net', width: 2.8 });
        }
      }

      // Interactive handle on right clamp to drag gap width
      lab.registerHandle('gap_drag', halfGapW, 2.3, (nx) => {
        const clampedW = clamp(Math.abs(nx), 0.65, 2.2);
        st.gapCm = Math.round((clampedW / 2.2) * 10 * 2) / 2;
      }, { color: PALETTE.amber, radius: 11, hint: 'Kâğıt aralığını sürükleyerek değiştir' });

      lab.queueLabel(`Üfleme Hızı v = ${fmt(v, 0)} m/s`, 0, 3.9, { color: PALETTE.cyan, size: 11.5, bold: true });
      lab.queueLabel(`P_iç = ${fmt(pIn, 1)} Pa  |  ΔP = ${fmt(dP, 1)} Pa  |  F_net = ${fmt(fNet, 2)} N`, 0, -3.55, {
        color: v > 0 ? PALETTE.emerald : PALETTE.cyan,
        size: 11,
        bold: true
      });
    }
  },

  /* =========================================================================
     FİZ.9.2.6-destek : Alınan Yol ve Yer Değiştirme (Adım Adım Karşılaştırma)
     ========================================================================= */
  {
    code: 'FİZ.9.2.6-destek',
    outcomeCode: 'FİZ.9.2.6',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 9.2.6 Destekleme',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    title: 'Alınan Yol ve Yer Değiştirme',
    outcome: 'Konumu bir referans noktasına göre açıklar, alınan yolu yer değiştirmeden ayırır.',
    context: 'Okul bahçesinde veya krokide birbirine dik doğrultularda yürüyen bir öğrencinin izlediği toplam rota (alınan yol) ile başlangıç ve bitiş noktaları arasındaki en kısa yönlü uzaklık (yer değiştirme) adım adım karşılaştırılır.',
    misconception: 'Alınan yol ile yer değiştirme her zaman eşittir; cisim başlangıç noktasına döndüğünde de yer değiştirme sıfır olmaz.',
    boundary: 'İki boyutlu yatay düzlemde sabit doğrultulu adımlar; yer eğriliği ve yükseklik değişimi ihmal edilir.',
    probe: {
      question: 'Bir öğrenci önce 40 m doğuya, ardından 30 m kuzeye yürüyor. Alınan yol ve yer değiştirme büyüklüğü kaç metredir?',
      options: ['Alınan yol 70 m, yer değiştirme 50 m', 'Alınan yol 50 m, yer değiştirme 70 m', 'Her ikisi de 70 m', 'Her ikisi de 50 m'],
      correct: 0,
      explanation: 'Alınan yol skaler toplam (40 + 30 = 70 m), yer değiştirme ise başlangıçtan bitişe Pisagor uzaklığıdır (√(40²+30²) = 50 m).'
    },
    steps: [
      'Tahmin Et: Doğu ve ardından kuzeye yürüyüp başlangıç noktasına geri döndüğünde alınan yol ile yer değiştirme eşit olur mu?',
      'Gözle: Önce yalnızca doğu adımını, sonra kuzey adımını ekle; ardından “Başlangıca Dön” ön ayarını seçip alınan yol ile yeşil yer değiştirme okunu karşılaştır.',
      'Açıkla: Alınan yolun skaler toplam, yer değiştirmenin ise ilk ve son konum arasındaki yönlü vektör olması nedeniyle neden farklı sonuç verdiğini açıkla.'
    ],
    legend: [
      { color: '#38bdf8', label: 'Alınan Yol' },
      { color: '#10b981', label: 'Yer Değiştirme (Δx⃗)' }
    ],
    controls: [
      { id: 'dx', label: 'Doğu adımı', unit: 'm', min: 0, max: 80, step: 5, default: 40 },
      { id: 'dy', label: 'Kuzey adımı', unit: 'm', min: 0, max: 60, step: 5, default: 30 },
      { id: 'returnStart', label: 'Başlangıca dönüş', type: 'select', default: 'no', options: [
        { value: 'no', label: 'Bitişte dur (A → B → C)' },
        { value: 'yes', label: 'Başlangıca dön (Kapalı tur)' }
      ] }
    ],
    presets: [
      { label: '3-4-5 Üçgeni', values: { dx: 40, dy: 30, returnStart: 'no' } },
      { label: 'Doğrusal Yol', values: { dx: 60, dy: 0, returnStart: 'no' } },
      { label: 'Başlangıca Dön', values: { dx: 40, dy: 30, returnStart: 'yes' } }
    ],
    init(st) {
      st.dx = st.dx ?? 40;
      st.dy = st.dy ?? 30;
      st.returnStart = st.returnStart ?? 'no';
      st.t = 0;
      st.animT = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const length = st.dx + st.dy + (st.returnStart === 'yes' ? Math.hypot(st.dx, st.dy) : 0);
      st.animT += Math.max(0, dt);
      st.finished = routeDistance(st.animT, length) >= length;
    },
    measure(st) {
      const dx = clamp(Number(st.dx) || 0, 0, 80);
      const dy = clamp(Number(st.dy) || 0, 0, 60);
      const hyp = Math.hypot(dx, dy);
      const closed = st.returnStart === 'yes';
      const pathLen = closed ? (dx + dy + hyp) : (dx + dy);
      const disp = closed ? 0 : hyp;
      return {
        metrics: [
          { label: 'Alınan Yol (s)', value: fmt(pathLen, 1), unit: 'm', accent: 'cyan' },
          { label: 'Yer Değiştirme (|Δx⃗|)', value: fmt(disp, 1), unit: 'm', accent: 'emerald' },
          { label: 'Fark (s − |Δx⃗|)', value: fmt(pathLen - disp, 1), unit: 'm', accent: 'amber' }
        ],
        plot: {
          title: 'Yer Değiştirme – Kuzey Adımı',
          xLabel: 'y (m)',
          yLabel: '|Δx⃗| (m)',
          xMin: 0, xMax: 60, yMin: 0, yMax: 100,
          curve: Array.from({ length: 25 }, (_, i) => {
            const yy = i * 2.5;
            return { x: yy, y: closed ? 0 : Math.hypot(dx, yy) };
          }),
          point: { x: dy, y: disp }
        },
        headers: ['x (m)', 'y (m)', 'Alınan Yol (m)', 'Yer Değiştirme (m)'],
        row: [fmt(dx, 0), fmt(dy, 0), fmt(pathLen, 1), fmt(disp, 1)]
      };
    },
    render2D(lab, st) {
      const { ctx, colors: c } = lab;
      const dark = Boolean(lab.isDark);
      const dx = clamp(Number(st.dx) || 0, 0, 80);
      const dy = clamp(Number(st.dy) || 0, 0, 60);
      const closed = st.returnStart === 'yes';
      const hyp = Math.hypot(dx, dy);
      const pathLen = closed ? (dx + dy + hyp) : (dx + dy);
      const disp = closed ? 0 : hyp;
      const t = st.animT || st.t || 0;

      lab.setView(44, 29, 134, 'm', 88);
      lab.drawStudioBay({ mode: 'mechanics' });

      const L = getStageLayout(lab, { headerH: 50, footerH: 56, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 230;
      const uScale = clamp(Math.min(L.body.w / 740, L.body.h / 280), 0.62, 1.25);

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, 'Alınan Yol ve Yer Değiştirme · Konum İzleme Sahası', {
        subtitle: closed
          ? 'Kapalı tur (A → B → C → A): araç başlangıca döndüğünde net yer değiştirme sıfırlanır'
          : 'Açık rota (A → B → C): alınan yol rota uzunluğu, yer değiştirme en kısa vektördür',
        badge: closed ? 'Δx⃗ = 0 m' : `|Δx⃗| = ${fmt(disp, 1)} m`,
        accent: PALETTE.emerald,
        dark
      });

      const { x: bx, y: by, w: bw, h: bh } = L.body;
      const meterW = compact ? 104 : clamp(134 * uScale, 114, 150);
      const boardW = bw - meterW - 12;
      const boardX = bx;
      const boardY = by;
      const boardH = bh;

      // 2) Architectural Studio Coordinate Field
      drawStudioBoard(ctx, boardX, boardY, boardW, boardH, dark, {
        radius: 12, accent: PALETTE.cyan, gridStep: compact ? 22 : 28, bolts: true, bezel: 4
      });

      // Atmospheric spotlight over coordinate grid
      ctx.save();
      const spotG = ctx.createRadialGradient(boardX + boardW * 0.48, boardY + boardH * 0.42, 14, boardX + boardW * 0.48, boardY + boardH * 0.45, Math.max(boardW, boardH) * 0.65);
      spotG.addColorStop(0, dark ? 'rgba(56,189,248,0.10)' : 'rgba(14,165,233,0.07)');
      spotG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotG;
      ctx.beginPath();
      ctx.roundRect(boardX + 4, boardY + 4, boardW - 8, boardH - 8, 10);
      ctx.fill();
      ctx.restore();

      // Local coordinate mapping inside the studio board (x: 0..85 m, y: 0..65 m)
      const padL = compact ? 36 : 46;
      const padR = compact ? 24 : 34;
      const padT = compact ? 26 : 30;
      const padB = compact ? 28 : 34;
      const plotW = Math.max(80, boardW - padL - padR);
      const plotH = Math.max(60, boardH - padT - padB);
      // Keep the projection fixed while dragging the endpoint.
      const fieldX=80, fieldY=60;
      const pxPerM = Math.min(plotW / (fieldX+6), plotH / (fieldY+6));
      const ox = boardX + padL + (plotW - (fieldX+6) * pxPerM) * 0.5;
      const oy = boardY + boardH - padB - (plotH - (fieldY+6) * pxPerM) * 0.5;
      const toPt = (mx, my) => ({ x: ox + mx * pxPerM, y: oy - my * pxPerM });
      studioArt.surface(ctx,'grass',ox,oy-fieldY*pxPerM,fieldX*pxPerM,fieldY*pxPerM,.38);
      ctx.save();
      ctx.strokeStyle=dark?'#b8f5d8ad':'#315d4e73';
      ctx.lineWidth=1.3;
      ctx.strokeRect(ox,oy-fieldY*pxPerM,fieldX*pxPerM,fieldY*pxPerM);
      for(const sign of [-1,1]){
        for(let i=0;i<=fieldX;i+=2){
          const edge=sign<0?oy:oy-fieldY*pxPerM;
          ctx.fillStyle=dark?'#fff7da':'#345647';
          ctx.fillRect(ox+i*pxPerM,edge,1,sign*(i%10===0?6:2));
        }
      }
      ctx.restore();

      // Crisp calibrated grid lines & axes inside board
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.10)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= fieldX; gx += compact ? 20 : 10) {
        const p0 = toPt(gx, 0);
        const p1 = toPt(gx, fieldY);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, `${gx}`, p0.x, p0.y + 13, compact ? 8 : 9, '600', 'center');
      }
      for (let gy = 0; gy <= fieldY; gy += compact ? 20 : 10) {
        const p0 = toPt(0, gy);
        const p1 = toPt(fieldX, gy);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        if (gy > 0) {
          ctx.fillStyle = c.textMuted;
          drawRichText(ctx, `${gy}`, p0.x - 14, p0.y, compact ? 8 : 9, '600', 'right');
        }
      }
      const pXEnd = toPt(fieldX+4, 0);
      const pYEnd = toPt(0, fieldY+4);
      drawArrowPx(ctx, ox, oy, pXEnd.x, pXEnd.y, dark ? '#64748b' : '#475569', 1.6, 5.5);
      drawArrowPx(ctx, ox, oy, pYEnd.x, pYEnd.y, dark ? '#64748b' : '#475569', 1.6, 5.5);
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'Doğu x (m)', pXEnd.x - 8, pXEnd.y - 12, compact ? 8 : 9.2, '700', 'right');
      drawRichText(ctx, 'Kuzey y (m)', pYEnd.x + 8, pYEnd.y + 2, compact ? 8 : 9.2, '700', 'left');
      ctx.restore();

      const pA = toPt(0, 0);
      const pB = toPt(dx, 0);
      const pC = toPt(dx, dy);

      // Right-angle triangle subtle area tint
      if (dx > 0 && dy > 0) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.10 : 0.08);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = rgbaFromHex(PALETTE.cyan, 0.72);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pB.x - 10, pB.y); ctx.lineTo(pB.x - 10, pB.y - 10); ctx.lineTo(pB.x, pB.y - 10);
        ctx.stroke();
        ctx.restore();
      }

      // Planned track guide rail (dashed base track)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.22)' : 'rgba(14,165,233,0.20)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y);
      if (closed) ctx.lineTo(pA.x, pA.y);
      ctx.stroke();
      ctx.strokeStyle = rgbaFromHex(PALETTE.cyan, 0.45);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Compute live rover position, heading, traveled distance s(t), and instantaneous displacement |Δx(t)|
      const segs = [
        { x0: 0, y0: 0, x1: dx, y1: 0, len: dx },
        { x0: dx, y0: 0, x1: dx, y1: dy, len: dy }
      ];
      if (closed) segs.push({ x0: dx, y0: dy, x1: 0, y1: 0, len: hyp });

      const curS = routeDistance(t, pathLen);
      let rem = curS;
      let rxM = 0, ryM = 0, heading = 0;
      const trailPts = [pA];

      for (const seg of segs) {
        if (seg.len <= 1e-4) continue;
        if (rem <= seg.len) {
          const u = rem / seg.len;
          rxM = seg.x0 + (seg.x1 - seg.x0) * u;
          ryM = seg.y0 + (seg.y1 - seg.y0) * u;
          const p0 = toPt(seg.x0, seg.y0);
          const p1 = toPt(seg.x1, seg.y1);
          heading = Math.atan2(p1.y - p0.y, p1.x - p0.x);
          trailPts.push(toPt(rxM, ryM));
          break;
        } else {
          trailPts.push(toPt(seg.x1, seg.y1));
          rxM = seg.x1;
          ryM = seg.y1;
          const p0 = toPt(seg.x0, seg.y0);
          const p1 = toPt(seg.x1, seg.y1);
          heading = Math.atan2(p1.y - p0.y, p1.x - p0.x);
          rem -= seg.len;
        }
      }
      const pRover = toPt(rxM, ryM);
      const curDisp = Math.hypot(rxM, ryM);

      // Glowing live traversed odometer trail
      if (trailPts.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 3.8;
        ctx.shadowColor = PALETTE.cyan;
        ctx.shadowBlur = dark ? 8 : 4;
        ctx.beginPath();
        trailPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Live elastic displacement laser from A to Rover (and final A -> C vector when open)
      if (!closed && hyp > 0.5) {
        drawArrowPx(ctx, pA.x, pA.y, pC.x, pC.y, PALETTE.emerald, 3.2, 9, { glow: true });
        const midX = (pA.x + pC.x) * 0.5;
        const midY = (pA.y + pC.y) * 0.5 - 12;
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(6,78,59,0.88)' : 'rgba(236,253,245,0.94)';
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(midX - 42, midY - 10, 84, 20, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = dark ? '#6ee7b7' : '#047857';
        drawRichText(ctx, `|Δr⃗| = ${fmt(disp, 1)} m`, midX, midY, 9.2, '700', 'center');
        ctx.restore();
      } else if (closed && curDisp > 1.2) {
        ctx.save();
        ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.72);
        ctx.lineWidth = 2.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pRover.x, pRover.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Metallic Brass Waypoint Pins A, B, C
      drawContactShadow(ctx, pA.x, pA.y + 3, 8, 3.5, 0.35);
      drawBrassPin(ctx, pA.x, pA.y, 5.5, 'amber');
      if (dx > 0) drawBrassPin(ctx, pB.x, pB.y, 4.5, 'cyan');
      if (dy > 0 || dx > 0) {
        drawContactShadow(ctx, pC.x, pC.y + 3, 8, 3.5, 0.35);
        drawBrassPin(ctx, pC.x, pC.y, 5.8, 'emerald');
      }

      ctx.save();
      ctx.fillStyle = lab.isDark ? PALETTE.amber : '#b45309';
      drawRichText(ctx, 'A (0; 0)', pA.x + 2, pA.y + 22, compact ? 8.2 : 9.2, '700', 'left');
      if (dx > 10) {
        ctx.fillStyle = lab.isDark ? PALETTE.cyan : '#0e7490';
        drawRichText(ctx, `B (${dx}; 0)`, pB.x, pB.y + 22, compact ? 8.2 : 9.2, '700', 'center');
      }
      if (dy > 5) {
        ctx.fillStyle = lab.isDark ? PALETTE.emerald : '#047857';
        drawRichText(ctx, `C (${dx}; ${dy})`, pC.x + 8, pC.y - 12, compact ? 8.2 : 9.2, '700', 'left');
      }
      ctx.restore();

      // Studio Top-Down Laboratory Rover on Track
      if (pathLen > 0.5) {
        ctx.save();
        ctx.translate(pRover.x, pRover.y);
        ctx.rotate(heading);
        drawContactShadow(ctx, 0, 3, 14 * uScale, 9 * uScale, 0.42);
        const rw = 24 * uScale;
        const rh = 15 * uScale;
        studioArt.rover(ctx,rw,rh);
        // Forward headlight cone
        const headG = ctx.createLinearGradient(rw * 0.5, 0, rw * 0.5 + 16 * uScale, 0);
        headG.addColorStop(0, 'rgba(254,240,138,0.65)');
        headG.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = headG;
        ctx.beginPath();
        ctx.moveTo(rw * 0.5, -rh * 0.25);
        ctx.lineTo(rw * 0.5 + 16 * uScale, -rh * 0.65);
        ctx.lineTo(rw * 0.5 + 16 * uScale, rh * 0.65);
        ctx.lineTo(rw * 0.5, rh * 0.25);
        ctx.closePath();
        ctx.fill();
        drawStatusLED(ctx, 0, 0, 2.8 * uScale, '#34d399', true, dark);
        ctx.restore();
      }

      // Precision Metallic Compass Rose (top-right inside board)
      const cpx = boardX + boardW - 32;
      const cpy = boardY + 32;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = rgbaFromHex(PALETTE.cyan, 0.5);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cpx, cpy, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath(); ctx.moveTo(cpx, cpy - 12); ctx.lineTo(cpx - 3.5, cpy); ctx.lineTo(cpx + 3.5, cpy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.beginPath(); ctx.moveTo(cpx, cpy + 12); ctx.lineTo(cpx - 3.5, cpy); ctx.lineTo(cpx + 3.5, cpy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.text;
      drawRichText(ctx, 'K', cpx, cpy - 22, 8.5, '800', 'center');
      drawRichText(ctx, 'D', cpx + 22, cpy, 8.5, '800', 'center');
      ctx.restore();

      // 3) Right-Side Twin Anodized OLED Telemetry Consoles
      const mX = boardX + boardW + 12;
      const mH = Math.min(82, (boardH - 12) * 0.48);
      drawDigitalMeter(ctx, mX, boardY + 2, meterW, mH, {
        title: 'ALINAN YOL s',
        value: fmt(pathLen, 1),
        unit: 'm',
        sub: `Anlık: ${fmt(curS, 1)} m`,
        accent: PALETTE.cyan,
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, mX, boardY + mH + 12, meterW, mH, {
        title: 'YER DEĞİŞTİRME',
        value: fmt(disp, 1),
        unit: 'm',
        sub: `Anlık: ${fmt(curDisp, 1)} m`,
        accent: PALETTE.emerald,
        dark,
        ledOn: !closed,
        radius: 9
      });

      // 4) Docked Bottom Live Comparison Strip
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.86)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, 10); ctx.fill(); ctx.stroke();

      // Progress comparison bars inside footer
      const barX = f.x + 14;
      const barW = Math.max(120, f.w * 0.46);
      const maxRef = Math.max(1, pathLen);
      const sFrac = clamp(curS / maxRef, 0, 1);
      const dFrac = clamp(curDisp / maxRef, 0, 1);

      ctx.fillStyle = dark ? '#1e293b' : '#e2e8f0';
      ctx.beginPath(); ctx.roundRect(barX, f.y + 12, barW, 11, 5); ctx.fill();
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath(); ctx.roundRect(barX, f.y + 12, Math.max(4, barW * sFrac), 11, 5); ctx.fill();

      ctx.fillStyle = dark ? '#1e293b' : '#e2e8f0';
      ctx.beginPath(); ctx.roundRect(barX, f.y + 31, barW, 11, 5); ctx.fill();
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath(); ctx.roundRect(barX, f.y + 31, Math.max(4, barW * dFrac), 11, 5); ctx.fill();

      const infoX = barX + barW + 16;
      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, `Yol = ${fmt(curS, 1)} / ${fmt(pathLen, 1)} m`, infoX, f.y + 17, compact ? 9 : 10.5, '700', 'left');
      ctx.fillStyle = PALETTE.emerald;
      drawRichText(ctx, `|Δr| = ${fmt(curDisp, 1)} m  ·  Fark = ${fmt(Math.max(0, curS - curDisp), 1)} m`, infoX, f.y + 36, compact ? 9 : 10.5, '700', 'left', f.x + f.w - infoX - 6);
      ctx.restore();

      // Interactive drag handle at point C (mapped back to world coordinates)
      const wC = lab.toWorld(pC.x, pC.y);
      lab.registerHandle('walk_end', wC.x, wC.y, (nx, ny) => {
        const sp = lab.toScreen(nx, ny);
        const mx = (sp.x - ox) / Math.max(1e-4, pxPerM);
        const my = (oy - sp.y) / Math.max(1e-4, pxPerM);
        st.dx = Math.round(clamp(mx, 0, 80) / 5) * 5;
        st.dy = Math.round(clamp(my, 0, 60) / 5) * 5;
        st.syncUI?.();
      }, { color: PALETTE.emerald, radius: 14, hint: 'Bitiş noktasını (C) sürükle' });
    }
  },

  /* =========================================================================
     FİZ.9.4.3-destek : Öz Isı ve Sıcaklık Artışı (İki Kap Karşılaştırması)
     ========================================================================= */
  {
    code: 'FİZ.9.4.3-destek',
    outcomeCode: 'FİZ.9.4.3',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 9.4.3 Destekleme',
    grade: 9,
    theme: 'Enerji',
    title: 'Öz Isı ve Sıcaklık Artışı',
    outcome: 'Özdeş ısıtıcılarla ısıtılan eşit kütleli farklı maddelerin sıcaklık artışlarını öz ısı kavramıyla açıklar.',
    context: 'Aynı güneş altında kalan deniz suyunun kumsaldan daha geç ısınması veya ocaktaki metal tencerenin içindeki sudan çok daha hızlı ısınması iki kap düzeneğinde karşılaştırılarak öz ısının etkisi incelenir.',
    misconception: 'Özdeş ısıtıcılarla eşit süre ısıtılan farklı maddelerin son sıcaklıkları aynı olur.',
    boundary: 'Hâl değişiminin gerçekleşmediği sıcaklık aralığı ve çevreye ısı kaybının olmadığı yalıtılmış kap varsayımı.',
    probe: {
      question: 'Eşit kütleli su ve demire özdeş ısıtıcılarla eşit miktarda ısı veriliyor. Hangisinin sıcaklık artışı daha büyük olur?',
      options: ['Öz ısısı büyük olduğu için suyun', 'Öz ısısı küçük olduğu için demirin', 'Isılar eşit olduğu için ikisinin de aynı', 'Kütleye bağlı olmadan suyun'],
      correct: 1,
      explanation: 'ΔT = Q/(m·c) bağıntısına göre aynı Q ve m değerlerinde öz ısısı (c) küçük olan demir çok daha fazla ısınır.'
    },
    steps: [
      'Tahmin Et: Eşit kütleli su ve yağ/demir kaplarına aynı miktarda ısı verildiğinde hangi kabın sıcaklığı daha fazla artar?',
      'Gözle: Verilen ısıyı (Q) artırıp her iki termometredeki sıcaklık değişimini karşılaştır; ardından kütleyi iki katına çıkararak ΔT değişimini kaydet.',
      'Açıkla: Öz ısısı küçük olan maddenin aynı ısıda neden daha fazla ısındığını ve kütlenin sıcaklık artışı üzerindeki ters orantılı etkisini açıkla.'
    ],
    legend: [
      { color: '#38bdf8', label: 'Su (c = 4186 J/kg·K)' },
      { color: '#f59e0b', label: 'Karşılaştırma Maddesi' }
    ],
    controls: [
      { id: 'heatKj', label: 'Verilen ısı', unit: 'kJ', min: 5, max: 120, step: 5, default: 40 },
      { id: 'massKg', label: 'Kütle', unit: 'kg', min: 0.5, max: 2.0, step: 0.5, default: 1.0 },
      { id: 'material', label: 'Karşılaştırma maddesi', type: 'select', default: 'oil', options: [
        { value: 'oil', label: 'Zeytinyağı (c = 1970 J/kg·K)' },
        { value: 'al', label: 'Alüminyum (c = 900 J/kg·K)' },
        { value: 'iron', label: 'Demir (c = 450 J/kg·K)' }
      ] }
    ],
    presets: [
      { label: 'Su vs Zeytinyağı', values: { heatKj: 40, massKg: 1.0, material: 'oil' } },
      { label: 'Su vs Demir', values: { heatKj: 30, massKg: 1.0, material: 'iron' } },
      { label: 'Çift Kütle', values: { heatKj: 60, massKg: 2.0, material: 'al' } }
    ],
    init(st) {
      st.heatKj = st.heatKj ?? 40;
      st.massKg = st.massKg ?? 1.0;
      st.material = st.material ?? 'oil';
      st.t = 0;
      st.animT = 0;
      st.heatProg = 1;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      st.animT += Math.max(0, dt);
      st.heatProg = Math.min(1, st.animT * 0.28);
      st.finished = st.heatProg >= 1;
    },
    measure(st) {
      const qJ = clamp(Number(st.heatKj) || 42, 5, 120) * 1000;
      const m = clamp(Number(st.massKg) || 1, 0.5, 2.0);
      const mats = {
        oil: { name: 'Zeytinyağı', c: 1970 },
        al: { name: 'Alüminyum', c: 900 },
        iron: { name: 'Demir', c: 450 }
      };
      const mat = mats[st.material] || mats.oil;
      const dTWater = qJ / (m * CONST.c_water);
      const dTMat = qJ / (m * mat.c);
      return {
        metrics: [
          { label: 'Su Sıcaklık Artışı (ΔT_su)', value: fmt(dTWater, 1), unit: '°C', accent: 'cyan' },
          { label: `${mat.name} Artışı (ΔT)`, value: fmt(dTMat, 1), unit: '°C', accent: 'amber' },
          { label: 'Artış Oranı (ΔT / ΔT_su)', value: fmt(dTMat / Math.max(0.01, dTWater), 2), unit: '', accent: 'emerald' }
        ],
        plot: {
          title: 'Sıcaklık Artışı – Verilen Isı',
          xLabel: 'Q (kJ)',
          yLabel: 'ΔT (°C)',
          xMin: 0, xMax: 120, yMin: 0, yMax: Math.max(40, Math.ceil(dTMat * 1.2 / 10) * 10),
          curve: Array.from({ length: 25 }, (_, i) => {
            const q = i * 5;
            return { x: q, y: (q * 1000) / (m * mat.c) };
          }),
          point: { x: qJ / 1000, y: dTMat }
        },
        headers: ['Q (kJ)', 'm (kg)', 'ΔT_su (°C)', 'ΔT_madde (°C)'],
        row: [fmt(qJ / 1000, 0), fmt(m, 1), fmt(dTWater, 1), fmt(dTMat, 1)]
      };
    },
    render2D(lab, st) {
      const { ctx, colors: c } = lab;
      const dark = Boolean(lab.isDark);
      const qKj = clamp(Number(st.heatKj) || 42, 5, 120);
      const qJ = qKj * 1000;
      const m = clamp(Number(st.massKg) || 1, 0.5, 2.0);
      const t = st.animT || st.t || 0;
      const prog = st.heatProg ?? 1;
      const mats = {
        oil: { name: 'Zeytinyağı', short: 'YAĞ', c: 1970, col: '#f59e0b', liquid: true, fluid: 'rgba(245, 158, 11, 0.48)', top: 'rgba(251, 191, 36, 0.80)' },
        al: { name: 'Alüminyum', short: 'ALÜMİNYUM', c: 900, col: '#94a3b8', liquid: false, tone: 'aluminum' },
        iron: { name: 'Demir', short: 'DEMİR', c: 450, col: '#ef4444', liquid: false, tone: 'dark' }
      };
      const mat = mats[st.material] || mats.oil;
      const dTWFull = qJ / (m * CONST.c_water);
      const dTMFull = qJ / (m * mat.c);
      const dTW = dTWFull * prog;
      const dTM = dTMFull * prog;
      const curQKj = qKj * prog;
      const powerNorm = clamp(qKj / 120, 0.18, 1.0);
      const ratio = dTMFull / Math.max(0.01, dTWFull);

      lab.setView(0, 0, 14.8, '', 8.6);
      lab.drawStudioBay({ mode: 'heat' });

      const L = getStageLayout(lab, { headerH: 50, footerH: 52, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;
      const uScale = clamp(Math.min(L.body.w / 740, L.body.h / 275), 0.62, 1.25);

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, `Öz Isı ve Sıcaklık Artışı · Su vs ${mat.name}`, {
        subtitle: `Özdeş ısıtıcılar (${fmt(qKj, 0)} kJ · ${fmt(m, 1)} kg): öz ısısı küçük madde daha hızlı ısınır`,
        badge: `Oran ${fmt(ratio, 2)}×`,
        accent: PALETTE.amber,
        dark
      });

      const { x: bx, y: by, w: bw, h: bh } = L.body;

      // Atmospheric overhead thermal spotlight
      ctx.save();
      const spotG = ctx.createRadialGradient(bx + bw * 0.5, by + bh * 0.25, 16, bx + bw * 0.5, by + bh * 0.5, Math.max(bw, bh) * 0.7);
      spotG.addColorStop(0, dark ? 'rgba(251,146,60,0.14)' : 'rgba(245,158,11,0.08)');
      spotG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotG;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
      ctx.restore();

      // Grounded Walnut Studio Workbench
      const benchH = clamp(18 * uScale, 14, 22);
      const benchY = by + bh - benchH - 4;
      drawWoodBox(ctx, bx + 4, benchY, bw - 8, benchH, { tone: dark ? 'walnut' : 'spruce', radius: 5, grains: 8, cleats: true, shadow: 6 });
      drawBrassPin(ctx, bx + 18, benchY + benchH * 0.5, 3, 'brass');
      drawBrassPin(ctx, bx + bw - 18, benchY + benchH * 0.5, 3, 'brass');

      const drawStation = (cxPx, label, cVal, dT, col, spec, meterSide) => {
        const scale = clamp(Math.min(bw / 648, (bh - 116) / 213), 1, 1.85);
        ctx.save();
        ctx.translate(cxPx, benchY);
        ctx.scale(scale, scale);
        ctx.translate(-cxPx, -benchY);
        const burnerW = clamp(134 * uScale, 96, 152);
        const burnerH = clamp(34 * uScale, 26, 40);
        const burnerY = benchY - burnerH + 2;

        drawContactShadow(ctx, cxPx, benchY + 2, burnerW * 0.56, 5, dark ? 0.45 : 0.26);
        drawThermalSource(ctx, cxPx - burnerW * 0.5, burnerY, burnerW, burnerH, {
          powerNorm, t, kind: 'coil'
        });

        // Rising convective heat shimmer waves
        ctx.save();
        for (let k = -1; k <= 1; k++) {
          const hx = cxPx + k * 24 * uScale;
          ctx.strokeStyle = rgbaFromHex('#fb923c', 0.28 + 0.34 * powerNorm);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            const wy = burnerY + 5 - u * 20 * uScale;
            const wx = hx + Math.sin(u * Math.PI * 2.5 - t * 6.5 + k) * 3.2;
            if (s === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
        ctx.restore();

        const vW = clamp(106 * uScale, 78, 122);
        const vH = clamp((88 + (m - 0.5) * 14) * uScale, 74, 118);
        const vX = cxPx - vW * 0.5;
        const vY = burnerY - vH + 4;
        const fillFrac = clamp(0.46 + (m - 0.5) * 0.24, 0.46, 0.84);
        const heatNorm = clamp(dT / 110, 0.05, 1);

        // Ambient thermal glow halo
        ctx.save();
        const halo = ctx.createRadialGradient(cxPx, vY + vH * 0.55, 8, cxPx, vY + vH * 0.55, vW * 0.86);
        halo.addColorStop(0, rgbaFromHex(col, (dark ? 0.28 : 0.16) * heatNorm));
        halo.addColorStop(1, rgbaFromHex(col, 0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(cxPx, vY + vH * 0.55, vW * 0.86, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (spec.liquid) {
          drawGlassVessel(ctx, vX, vY, vW, vH, {
            fillFrac,
            fluidColor: spec.fluid,
            fluidTopColor: spec.top,
            t,
            waveAmp: 1.2 + heatNorm * 1.8,
            bubbles: Math.round(2 + heatNorm * 12),
            ticks: 5,
            dark
          });
        } else {
          const blkH = vH * fillFrac;
          const blkY = vY + vH - blkH;
          drawMetalRect(ctx, vX + 6, blkY, vW - 12, blkH, {
            tone: spec.tone, radius: 7, bolts: true
          });
          ctx.save();
          rrect(ctx, vX + 6, blkY, vW - 12, blkH, 7);
          const tg = ctx.createLinearGradient(0, blkY + blkH, 0, blkY);
          tg.addColorStop(0, rgbaFromHex('#ef4444', 0.48 * heatNorm));
          tg.addColorStop(0.55, rgbaFromHex('#f97316', 0.24 * heatNorm));
          tg.addColorStop(1, rgbaFromHex('#f59e0b', 0.06 * heatNorm));
          ctx.fillStyle = tg;
          ctx.fill();
          ctx.restore();
          drawMetalRect(ctx, cxPx - 10, blkY - 6, 20, 8, { tone: 'brass', radius: 2 });
        }

        // Precision capillary thermometer with brass mounting arm
        const thX = vX + vW + 20 * uScale;
        const thTop = vY - 12 * uScale;
        const thBot = vY + vH - 10 * uScale;
        const thH = thBot - thTop;
        const bulbR = 8.5 * uScale;
        const merFrac = clamp(dT / 100, 0.07, 1.0);
        const merTop = thBot - bulbR - (thH - bulbR - 6) * merFrac;

        drawMetalRect(ctx, vX + vW - 2, vY + 16 * uScale, 18 * uScale, 5.5 * uScale, { tone: 'brass', radius: 2 });
        drawBrassPin(ctx, thX, vY + 18.8 * uScale, 3 * uScale, 'steel');

        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(248,250,252,0.94)';
        ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
        ctx.lineWidth = 1.5;
        rrect(ctx, thX - 6 * uScale, thTop, 12 * uScale, thH, 6 * uScale);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col;
        rrect(ctx, thX - 2.8 * uScale, merTop, 5.6 * uScale, thBot - merTop, 2.8 * uScale);
        ctx.fill();
        drawShadedSphere(ctx, thX, thBot + 2, bulbR, col, { glow: 0.35 * heatNorm });
        ctx.restore();

        // Station title cleanly above vessel
        ctx.save();
        ctx.fillStyle = toneColor(col, dark);
        drawRichText(ctx, `${label} (c = ${cVal} J/kg·K)`, cxPx, vY - 22 * uScale, compact ? 9 : 10.5, '700', 'center');
        ctx.restore();

        ctx.restore();
        // Recessed OLED digital meter beside each station
        const mW = compact ? 104 : clamp(124 * uScale, 108, 138);
        const mH = clamp(66 * uScale, 54, 74);
        const mX = meterSide === 'left' ? bx + 12 : bx + bw - mW - 12;
        const mY = by + 12;
        drawDigitalMeter(ctx, mX, mY, mW, mH, {
          title: `${label.toUpperCase()} ΔT`,
          value: `+${fmt(dT, 1)}`,
          unit: '°C',
          sub: `Son: ${fmt(20 + dT, 1)} °C`,
          accent: col,
          dark,
          ledOn: true,
          radius: 9
        });
      };

      drawStation(bx + bw * 0.28, 'Su', 4184, dTW, PALETTE.cyan, {
        liquid: true, fluid: 'rgba(14, 165, 233, 0.45)', top: 'rgba(125, 211, 252, 0.80)'
      }, 'left');
      drawStation(bx + bw * 0.70, mat.name, mat.c, dTM, mat.col, mat, 'right');

      // 3) Docked Bottom Heat-Delivery Progress Strip
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      rrect(ctx, f.x, f.y, f.w, f.h, 10);
      ctx.fill(); ctx.stroke();

      const barX = f.x + 14;
      const barW = Math.max(120, f.w * 0.40);
      ctx.fillStyle = dark ? '#1e293b' : '#e2e8f0';
      rrect(ctx, barX, f.y + 24, barW, 13, 6);
      ctx.fill();
      const qGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      qGrad.addColorStop(0, '#f59e0b');
      qGrad.addColorStop(1, '#ef4444');
      ctx.fillStyle = qGrad;
      rrect(ctx, barX, f.y + 24, Math.max(6, barW * prog), 13, 6);
      ctx.fill();

      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, `Aktarılan Isı: ${fmt(curQKj, 1)} / ${fmt(qKj, 0)} kJ`, barX, f.y + 13, compact ? 8.5 : 9.8, '700', 'left');

      const infoX = barX + barW + 18;
      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, `Su: +${fmt(dTW, 1)} °C`, infoX, f.y + 18, compact ? 9 : 10.5, '700', 'left');
      ctx.fillStyle = toneColor(mat.col, dark);
      drawRichText(ctx, `${mat.name}: +${fmt(dTM, 1)} °C   ·   Kütle m = ${fmt(m, 1)} kg`, infoX, f.y + 36, compact ? 9 : 10.5, '700', 'left');
      ctx.restore();

      const wScrub = lab.toWorld(bx + bw * 0.5, benchY + benchH * 0.5);
      lab.registerScrubHandle('heat_scrub', wScrub.x, wScrub.y, (dx, _dy, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : qKj;
        st.heatKj = clamp(Math.round((base + dx * 0.4) / 5) * 5, 5, 120);
        st.syncUI?.();
      }, { color: PALETTE.amber, radius: 16, axis: 'x', hint: '⇄ Verilen ısıyı (Q) sürükle', getValue: () => qKj });
    }
  }
];
