import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 10. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.10.1.1-destek : Günlük Hayattan Adım Adım Hareket Grafiği Okuma
 *  - FİZ.10.3.4-destek : Temel Seri ve Paralel Devre (Rehberli Veri Tablosu)
 *  - FİZ.10.4.2-destek : Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü
 */
import { clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import { getStageLayout, drawStageHeader } from '../grade9/g9_visual_kit.js';
import { drawSimSprite } from '../realistic_sprites.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawMetalRect,
  drawOpticalRail,
  drawPill,
  drawShadedSphere,
  drawStagePill,
  drawStatusLED,
  drawStudioBoard,
  drawResistorSymbol,
  drawWirePath,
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

function drawSafeCircuitBoard(lab, x, y, w, h, dark) {
  const ctx = lab.ctx;
  if (typeof lab.drawCircuitPanel === 'function' && typeof ctx.roundRect === 'function') {
    const pTL = lab.toWorld(x, y);
    const pBR = lab.toWorld(x + w, y + h);
    lab.drawCircuitPanel(pTL.x, pTL.y, pBR.x, pBR.y);
    return;
  }
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(6, 15, 28, 0.72)' : 'rgba(241, 245, 249, 0.88)';
  ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 1.2;
  rrect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function solveBikeKnee(hipX, hipY, footX, footY, thighLen, shinLen) {
  const dx = footX - hipX;
  const dy = footY - hipY;
  const d = clamp(Math.hypot(dx, dy), Math.abs(thighLen - shinLen) + 0.2, thighLen + shinLen - 0.2);
  const a = (thighLen * thighLen - shinLen * shinLen + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, thighLen * thighLen - a * a));
  const mx = hipX + (a * dx) / d;
  const my = hipY + (a * dy) / d;
  // Choose forward-pointing knee (+x in screen coordinates)
  const k1x = mx + (h * dy) / d;
  const k1y = my - (h * dx) / d;
  const k2x = mx - (h * dy) / d;
  const k2y = my + (h * dx) / d;
  return k1x >= k2x ? { x: k1x, y: k1y } : { x: k2x, y: k2y };
}

function drawBicycle(ctx, cx, groundY, scale, wheelAngle, dark, pedalAngle = wheelAngle * 1.35) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);

  const wr = 8.8;
  const rearX = -12.5;
  const frontX = 12.5;
  const wy = -wr;
  const bbX = -2.0;
  const bbY = -8.5;
  const seatX = -6.2;
  const seatY = -19.5;
  const headX = 7.4;
  const headY = -19.8;
  const hipX = seatX + 0.4;
  const hipY = seatY - 2.6;
  const crankR = 3.8;

  const nearFootX = bbX + Math.cos(pedalAngle) * crankR;
  const nearFootY = bbY + Math.sin(pedalAngle) * crankR;
  const farFootX = bbX + Math.cos(pedalAngle + Math.PI) * crankR;
  const farFootY = bbY + Math.sin(pedalAngle + Math.PI) * crankR;
  const farKnee = solveBikeKnee(hipX, hipY, farFootX, farFootY, 9.2, 8.8);
  const nearKnee = solveBikeKnee(hipX, hipY, nearFootX, nearFootY, 9.2, 8.8);

  // Spoked wheels with visible rotation marker
  for (const wx of [rearX, frontX]) {
    ctx.strokeStyle = dark ? '#0f172a' : '#1e293b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(wx, wy, wr - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = dark ? 'rgba(203,213,225,0.72)' : 'rgba(71,85,105,0.68)';
    ctx.lineWidth = 0.72;
    for (let s = 0; s < 8; s++) {
      const a = wheelAngle + (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * (wr - 1.7), wy + Math.sin(a) * (wr - 1.7));
      ctx.stroke();
    }
    // Rim reflector dot so wheel spin reads immediately
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(wx + Math.cos(wheelAngle) * (wr - 2.3), wy + Math.sin(wheelAngle) * (wr - 2.3), 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(wx, wy, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far-side crank, pedal & leg (behind frame)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = dark ? '#475569' : '#64748b';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(farFootX, farFootY);
  ctx.stroke();
  ctx.strokeStyle = dark ? '#0369a1' : '#075985';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(farKnee.x, farKnee.y);
  ctx.lineTo(farFootX, farFootY);
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(farFootX - 1.9, farFootY);
  ctx.lineTo(farFootX + 2.3, farFootY);
  ctx.stroke();

  // Diamond bicycle frame
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(rearX, wy);
  ctx.lineTo(seatX, seatY);
  ctx.lineTo(headX, headY);
  ctx.lineTo(bbX, bbY);
  ctx.lineTo(rearX, wy);
  ctx.moveTo(seatX, seatY);
  ctx.lineTo(bbX, bbY);
  ctx.moveTo(headX, headY);
  ctx.lineTo(frontX, wy);
  ctx.stroke();

  // Chainring
  ctx.fillStyle = dark ? '#334155' : '#475569';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(bbX, bbY, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Saddle & handlebar
  ctx.strokeStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(seatX - 3.6, seatY - 2.1);
  ctx.lineTo(seatX + 3.2, seatY - 2.1);
  ctx.moveTo(headX, headY);
  ctx.lineTo(headX + 2.4, headY - 3.4);
  ctx.lineTo(headX + 5.6, headY - 2.9);
  ctx.stroke();

  // Torso, arm, head & helmet
  const shX = 3.2;
  const shY = -30.5;
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY - 0.5);
  ctx.lineTo(shX, shY);
  ctx.stroke();

  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(shX, shY + 0.6);
  ctx.lineTo(headX + 4.4, headY - 2.9);
  ctx.stroke();

  const hx = shX + 3.8;
  const hy = shY - 5.2;
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(hx, hy, 4.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(hx, hy - 0.8, 4.3, Math.PI * 1.05, Math.PI * 1.98);
  ctx.lineTo(hx + 5.6, hy - 1.2);
  ctx.closePath();
  ctx.fill();

  // Near-side crank, leg & pedal (in front of frame)
  ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bbX, bbY);
  ctx.lineTo(nearFootX, nearFootY);
  ctx.stroke();
  ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(nearKnee.x, nearKnee.y);
  ctx.lineTo(nearFootX, nearFootY);
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(nearFootX - 2.0, nearFootY);
  ctx.lineTo(nearFootX + 2.4, nearFootY);
  ctx.stroke();

  ctx.restore();
}

function drawRunnerWalker(ctx, cx, groundY, scale, phase, isRunner, dark) {
  ctx.save();
  const bounce = Math.abs(Math.sin(phase)) * (isRunner ? 2.4 : 1.0);
  ctx.translate(cx, groundY - bounce * scale);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lean = isRunner ? 0.24 : 0.06;
  const stride = isRunner ? 0.85 : 0.52;
  const hipX = 0;
  const hipY = -17.5;
  const shX = hipX + Math.sin(lean) * 12.5;
  const shY = hipY - Math.cos(lean) * 12.5;

  const drawLimb = (a, isLeg, color, width) => {
    const s = Math.sin(a) * stride;
    if (isLeg) {
      const kneeBend = Math.max(0, -Math.cos(a)) * (isRunner ? 0.95 : 0.45) + (isRunner ? 0.22 : 0.08);
      const kX = hipX + Math.sin(s) * 9.0;
      const kY = hipY + Math.cos(s) * 9.0;
      const fX = kX + Math.sin(s - kneeBend) * 8.5;
      const fY = Math.min(0, kY + Math.cos(s - kneeBend) * 8.5);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kX, kY);
      ctx.lineTo(fX, fY);
      ctx.stroke();
      ctx.strokeStyle = isRunner ? '#ef4444' : '#0f172a';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(fX - 1.2, fY);
      ctx.lineTo(fX + 2.6, fY);
      ctx.stroke();
    } else {
      const eX = shX + Math.sin(s) * 6.5;
      const eY = shY + Math.cos(s) * 6.5;
      const hBend = isRunner ? 1.15 : 0.35;
      const hX = eX + Math.sin(s + hBend) * 5.8;
      const hY = eY + Math.cos(s + hBend) * 5.8;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(eX, eY);
      ctx.lineTo(hX, hY);
      ctx.stroke();
    }
  };

  // Far leg & arm
  drawLimb(phase + Math.PI, true, dark ? '#1e3a5f' : '#334155', 2.7);
  drawLimb(phase, false, isRunner ? '#c2410c' : '#0369a1', 2.1);

  // Torso
  ctx.strokeStyle = isRunner ? '#f97316' : '#0ea5e9';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shX, shY);
  ctx.stroke();

  // Head & hair/cap
  const hx = shX + 1.4;
  const hy = shY - 5.2;
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(hx, hy, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isRunner ? '#dc2626' : '#1e293b';
  ctx.beginPath();
  ctx.arc(hx, hy - 0.6, 3.9, Math.PI * 1.05, Math.PI * 1.98);
  if (isRunner) ctx.lineTo(hx + 5.2, hy - 1.0);
  ctx.closePath();
  ctx.fill();

  // Near leg & arm
  drawLimb(phase, true, dark ? '#38bdf8' : '#0f172a', 2.9);
  drawLimb(phase + Math.PI, false, isRunner ? '#fb923c' : '#38bdf8', 2.3);

  ctx.restore();
}

function drawHorizontalCellBank(ctx, midX, midY, cells, compact, dark) {
  const cellW = compact ? 27 : 34;
  const cellH = compact ? 19 : 24;
  const gap = 2.5;
  const nubW = 4.2;
  const nubH = cellH * 0.44;
  const totalW = cells * cellW + (cells - 1) * gap;
  const leftX = midX - totalW * 0.5;
  const rightX = midX + totalW * 0.5 + nubW;

  // Holder tray shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
  rrect(ctx, leftX - 4, midY - cellH * 0.5 - 2, totalW + nubW + 8, cellH + 7, 6);
  ctx.fill();

  // Each 6 V cylindrical battery oriented (−) LEFT → (+) RIGHT in straight series
  for (let i = 0; i < cells; i++) {
    const cx = leftX + i * (cellW + gap);
    const cy = midY - cellH * 0.5;
    const capW = Math.max(8, cellW * 0.30);

    // Negative dark slate cylinder body (left ~70%)
    const bg = ctx.createLinearGradient(cx, cy, cx, cy + cellH);
    bg.addColorStop(0, '#475569');
    bg.addColorStop(0.28, '#94a3b8');
    bg.addColorStop(0.60, '#1e293b');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    rrect(ctx, cx, cy, cellW - capW + 2, cellH, 3.5);
    ctx.fill();

    // Positive copper-crimson jacket cap (right ~30%)
    const pg = ctx.createLinearGradient(cx, cy, cx, cy + cellH);
    pg.addColorStop(0, '#f87171');
    pg.addColorStop(0.30, '#ef4444');
    pg.addColorStop(0.72, '#b91c1c');
    pg.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = pg;
    rrect(ctx, cx + cellW - capW, cy, capW, cellH, 3);
    ctx.fill();

    // Rim outline
    ctx.strokeStyle = dark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.55)';
    ctx.lineWidth = 1.0;
    rrect(ctx, cx, cy, cellW, cellH, 3.5);
    ctx.stroke();

    // Inter-cell brass (+) button nub on right face of every cell
    const ng = ctx.createLinearGradient(0, midY - nubH * 0.5, 0, midY + nubH * 0.5);
    ng.addColorStop(0, '#fef08a');
    ng.addColorStop(0.5, '#eab308');
    ng.addColorStop(1, '#a16207');
    ctx.fillStyle = ng;
    rrect(ctx, cx + cellW - 0.5, midY - nubH * 0.5, nubW, nubH, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    richText(ctx, '6V', cx + (cellW - capW) * 0.5 + 1, midY + 0.5, `700 ${compact ? 7.0 : 8.2}px ${FONT_MONO}`, '#f8fafc');
    richText(ctx, '+', cx + cellW - capW * 0.5, midY + 0.5, `800 ${compact ? 7.6 : 8.8}px ${FONT_MONO}`, '#fef2f2');
  }

  // Prominent outer polarity tags: (−) LEFT, (+) RIGHT
  drawPill(ctx, leftX - 15, midY - cellH * 0.5 - 2, '−', '#64748b', dark, { fontSize: 9.8, height: 15, padX: 4.5, mono: true });
  drawPill(ctx, rightX + 12, midY - cellH * 0.5 - 2, '+', '#ef4444', dark, { fontSize: 9.8, height: 15, padX: 4.5, mono: true });

  return { leftX, rightX };
}

function drawMeterNode(ctx, cx, cy, r, symbol, valueText, color, dark, subPos = 'bottom') {
  ctx.save();
  ctx.fillStyle = dark ? '#0b1526' : '#ffffff';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = rgbaFromHex(color, 0.30);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.stroke();
  richText(ctx, symbol, cx, cy + 0.5, `800 ${clamp(r * 0.85, 8.2, 11)}px ${FONT_UI}`, toneColor(color, dark));
  if (valueText) {
    const ty = subPos === 'top' ? cy - r - 8 : subPos === 'right' ? cy : cy + r + 8.5;
    const tx = subPos === 'right' ? cx + r + 6 : cx;
    const al = subPos === 'right' ? 'left' : 'center';
    richText(ctx, valueText, tx, ty, `700 8.2px ${FONT_MONO}`, toneColor(color, dark), al);
  }
  ctx.restore();
}

export function solveSimpleCircuit(mode, cells, r1, r2) {
  const v = cells * 6;
  if (mode === 'parallel') {
    const rEq = (r1 * r2) / (r1 + r2);
    const i1 = v / r1;
    const i2 = v / r2;
    const iTot = i1 + i2;
    return { v, rEq, iTot, i1, i2, v1: v, v2: v };
  }
  const rEq = r1 + r2;
  const iTot = v / rEq;
  return { v, rEq, iTot, i1: iTot, i2: iTot, v1: iTot * r1, v2: iTot * r2 };
}

export const GRADE10_SUPPORT_SIMS = [
  /* =========================================================================
     FİZ.10.1.1-destek : Günlük Hayattan Adım Adım Hareket Grafiği Okuma
     ========================================================================= */
  {
    code: 'FİZ.10.1.1-destek',
    outcomeCode: 'FİZ.10.1.1',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 10.1 Kuvvet ve Hareket — Destekleme: Günlük hayat örnekleriyle adım adım grafik okuma',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Hareket Grafiği Okuma',
    formula: 'x = x₀ + v · t  ,  v = Δx / Δt (eğim)',
    skill: 'FBAB8 • Tablo ve Konum–Zaman Grafiğini Adım Adım Okuma',
    outcome: 'Sabit hızla giden bir bisikletlinin hareketini yol şeridi, veri tablosu ve eğim üçgeniyle eşleştirerek x–t grafiğinden konum ve hız okur.',
    context: 'Okula sabit hızla bisiklet süren bir öğrencinin her 2 saniyedeki konumunu önce tablodan, sonra doğrudan grafik üzerindeki kesikli okuma çizgilerinden takip edebilirsiniz.',
    guide: [
      'Adım 1 (Başlangıç): t = 0 s çizgisinin grafiği kestiği nokta başlangıç konumunu (x₀) verir.',
      'Adım 2 (Konum okuma): Yatay eksende aradığınız t saniyesinden yukarı çıkın, doğruya çarpınca sola dönüp x değerini okuyun.',
      'Adım 3 (Hız = eğim): Üçgendeki dikey değişimi (Δx) yatay süreye (Δt) bölerek sabit hızı bulun.'
    ],
    steps: [
      'Tahmin Et: Aracın 2, 4, 6 ve 8. saniyelerdeki konumlarını tahmin et.',
      'Gözle: Başlangıç konumunu 15 m yap. İki grafiğin başlangıç noktalarını ve eğimlerini karşılaştır.',
      'Açıkla: Hızı 4 m/s’den 10 m/s’ye çıkarıp eğim üçgeninin nasıl dikleştiğini inceleyin.'
    ],
    misconception: 'x–t grafiğinin yokuş yukarı bir yol olduğunu sanmak veya hızı bulurken x₀ değerini çıkarmadan doğrudan x/t bölmek.',
    boundary: 'Tek yönde sabit hızlı doğrusal hareket (a = 0) için 0–10 s aralığı modellenir.',
    legend: [
      { color: '#0ea5e9', label: 'Konum doğrusu x(t)' },
      { color: '#22c55e', label: 'Yer değiştirme (Δx)' },
      { color: '#f59e0b', label: 'Geçen süre (Δt)' }
    ],
    controls: [
      { id: 'speed', label: 'Sabit hız', min: 2, max: 12, step: 1, default: 6, unit: 'm/s' },
      { id: 'x0', label: 'Başlangıç durağı', min: 0, max: 20, step: 5, default: 10, unit: 'm' },
      { id: 'timeS', label: 'Okunan saniye', min: 0, max: 10, step: 1, default: 5, unit: 's' },
      {
        id: 'hareketli',
        label: 'Hareketli',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik (Hıza Göre)' },
          { value: 'walker', label: 'Yürüyen Öğrenci' },
          { value: 'cyclist', label: 'Bisikletli' },
          { value: 'runner', label: 'Koşucu' },
          { value: 'scooter', label: 'Elektrikli Scooter' }
        ]
      }
    ],
    presets: [
      { label: 'Yürüyüş', values: { speed: 2, x0: 0, timeS: 6, hareketli: 'walker' } },
      { label: 'Bisiklet', values: { speed: 6, x0: 10, timeS: 5, hareketli: 'cyclist' } },
      { label: 'Koşu', values: { speed: 8, x0: 0, timeS: 4, hareketli: 'runner' } },
      { label: 'Scooter', values: { speed: 10, x0: 20, timeS: 6, hareketli: 'scooter' } }
    ],
    probe: {
      question: 'Başlangıçta (t = 0) x₀ = 10 m konumunda bulunan ve 5 s sonra x = 40 m konumuna ulaşan sabit hızlı bisikletlinin hızı kaç m/s’dir?',
      options: ['6 m/s', '8 m/s', '10 m/s', '30 m/s'],
      correct: 0,
      explanation: 'Önce yer değiştirme bulunur: Δx = 40 − 10 = 30 m. Hız v = Δx / Δt = 30 / 5 = 6 m/s’dir.'
    },
    init(st) {
      st.speed = st.speed ?? 6;
      st.x0 = st.x0 ?? 10;
      st.timeS = st.timeS ?? 5;
      st.t = 0;
      st.finished = false;
      st.animT = null;
      st.liveX = st.x0 + st.speed * st.timeS;
    },
    onControlChange(st, id) {
      if (id === 'scrub') return;
      st.finished = false;
      st.animT = id === 'replay' ? 0 : null;
      st.liveX = (st.x0 ?? 10) + (st.speed ?? 6) * cyclistTime(st);
    },
    update(st, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      if (!step) return;
      st.animT = Math.min(10, cyclistTime(st) + step);
      st.finished = st.animT >= 10;
      st.liveX = (st.x0 ?? 10) + (st.speed ?? 6) * st.animT;
    },
    measure(st) {
      const v = clamp(st.speed ?? 6, 2, 12);
      const x0 = clamp(st.x0 ?? 10, 0, 20);
      const timeS = cyclistTime(st);
      const precision = Number.isInteger(timeS) ? 0 : 2;
      const dx = v * timeS;
      const xCur = x0 + dx;
      const curveFn = (t) => x0 + v * t;
      const b = sampleBounds(curveFn, 0, 10, [0, xCur]);
      return {
        metrics: [
          { label: 'Konum x(t)', value: fmt(xCur, precision), unit: 'm' },
          { label: 'Yer Değiştirme Δx', value: fmt(dx, precision), unit: 'm' },
          { label: 'Eğim (Δx / Δt)', value: fmt(v, 0), unit: 'm/s' },
          { label: 'Başlangıç x₀', value: fmt(x0, 0), unit: 'm' }
        ],
        headers: ['t (s)', 'x₀ (m)', 'Yer değiştirme (m)', 'x(t) (m)', 'Eğim v (m/s)'],
        row: [fmt(timeS, precision), fmt(x0, 0), fmt(dx, precision), fmt(xCur, precision), fmt(v, 0)],
        note: timeS === 0
          ? `t = 0 anında grafik dikey ekseni x₀ = ${fmt(x0, 0)} m noktasında keser.`
          : `Okuma: t = ${fmt(timeS, precision)} s → x = ${fmt(xCur, precision)} m. Hız: (${fmt(xCur, precision)} − ${fmt(x0, 0)}) / ${fmt(timeS, precision)} = ${fmt(v, 0)} m/s.`,
        plot: {
          title: 'Konum – Zaman Grafiği',
          xLabel: 'Zaman t (s)',
          yLabel: 'Konum x (m)',
          xMin: 0,
          xMax: 10,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: `Konum ve zaman`,
          point: { x: timeS, y: curveFn(timeS), label: `(${fmt(timeS, precision)}, ${fmt(xCur, precision)})` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = Boolean(lab.isDark);
      const v = clamp(st.speed ?? 6, 2, 12);
      const x0 = clamp(st.x0 ?? 10, 0, 20);
      const timeS = Math.round(clamp(st.timeS ?? 5, 0, 10));
      const isPlaying = Number.isFinite(st.animT);
      const tEff = cyclistTime(st);
      const dx = v * tEff;
      const xCur = x0 + dx;
      const maxX = 140;

      const L = getStageLayout(lab, { headerH: 50, footerH: 50, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;

      const moverKey = (st.hareketli === 'walker' || st.hareketli === 'cyclist' || st.hareketli === 'runner' || st.hareketli === 'scooter')
        ? st.hareketli
        : (v <= 3 ? 'walker' : v <= 6 ? 'cyclist' : v <= 8 ? 'runner' : 'scooter');
      const moverMeta = {
        walker: { title: 'Sabit Hızlı Yürüyüş Pisti', actor: 'yürüyen öğrenci' },
        cyclist: { title: 'Sabit Hızlı Bisiklet Pisti', actor: 'bisikletli' },
        runner: { title: 'Sabit Hızlı Koşu Pisti', actor: 'koşucu' },
        scooter: { title: 'Sabit Hızlı Scooter Pisti', actor: 'scooter sürücüsü' }
      }[moverKey];

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, `${moverMeta.title} · Canlı x–t Analizörü`, {
        subtitle: `t = ${fmt(tEff, isPlaying ? 1 : 0)} s anında ${moverMeta.actor} ${fmt(xCur, isPlaying ? 1 : 0)} m konumunda · x–t doğrusunun eğimi sabit hızı verir`,
        badge: `v = ${fmt(v, 0)} m/s`,
        accent: '#0ea5e9',
        dark
      });

      const { x: bodyX, y: bodyY, w: bodyW, h: bodyH } = L.body;
      const topH = clamp(bodyH * 0.34, 78, 124);
      const botY = bodyY + topH + 12;
      const botH = Math.max(115, bodyH - topH - 12);

      // 2) TOP STAGE: Framed Scenic Park Bike Track
      drawStudioBoard(ctx, bodyX, bodyY, bodyW, topH, dark, { radius: 10, accent: '#0ea5e9', gridStep: 0, bolts: true, bezel: 3 });

      const rx = bodyX + clamp(bodyW * 0.04, 16, 30);
      const rw = bodyW - clamp(bodyW * 0.08, 32, 60);
      const roadH = compact ? 13 : 16;
      const ry = bodyY + topH - roadH - (compact ? 18 : 21);
      const stripY = bodyY + 6;
      const pxOf = (xm) => rx + clamp(xm / maxX, 0, 1) * rw;

      ctx.save();
      rrect(ctx, rx - 6, stripY, rw + 12, Math.max(18, ry - stripY + 2), 7);
      ctx.clip();
      drawAtmosphere(ctx, rx - 6, stripY, rw + 12, Math.max(18, ry - stripY + 2),
        dark ? '#0b2239' : '#7dd3fc',
        dark ? '#10324a' : '#bae6fd',
        dark ? '#12382c' : '#bbf7d0', 0.64);
      ctx.fillStyle = dark ? 'rgba(203, 213, 225, 0.08)' : 'rgba(255, 255, 255, 0.68)';
      for (let c = 0; c < 4; c++) {
        const cx = rx + rw * (0.14 + c * 0.24);
        const cy = stripY + (ry - stripY) * (0.28 + (c % 2) * 0.14);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 22, 5.5, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 11, cy + 2, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let tr = 0; tr < 9; tr++) {
        const tx = rx + 24 + (tr * (rw - 48)) / 8;
        const th = 11 + (tr % 3) * 4.5;
        ctx.fillStyle = dark ? 'rgba(21, 128, 61, 0.36)' : 'rgba(22, 163, 74, 0.34)';
        ctx.beginPath();
        ctx.arc(tx, ry - th * 0.72, th * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark ? 'rgba(120, 53, 15, 0.45)' : 'rgba(120, 53, 15, 0.36)';
        ctx.fillRect(tx - 1.4, ry - th * 0.4, 2.8, th * 0.4);
      }
      ctx.restore();

      for (let ci = 0; ci < 20; ci++) {
        const cw = (rw + 8) / 20;
        ctx.fillStyle = ci % 2 === 0 ? (dark ? '#64748b' : '#cbd5e1') : (dark ? '#334155' : '#94a3b8');
        ctx.fillRect(rx - 4 + ci * cw, ry - 3, cw + 0.5, 3);
      }

      const roadG = ctx.createLinearGradient(0, ry, 0, ry + roadH);
      roadG.addColorStop(0, dark ? '#1e293b' : '#475569');
      roadG.addColorStop(1, dark ? '#0f172a' : '#334155');
      ctx.fillStyle = roadG;
      rrect(ctx, rx - 4, ry, rw + 8, roadH, 4);
      ctx.fill();

      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(248,250,252,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx, ry + roadH * 0.5);
      ctx.lineTo(rx + rw, ry + roadH * 0.5);
      ctx.stroke();
      ctx.restore();

      const x0Px = pxOf(x0);
      const xCurPx = pxOf(xCur);
      if (dx > 0.2) {
        const ribG = ctx.createLinearGradient(x0Px, 0, xCurPx, 0);
        ribG.addColorStop(0, 'rgba(34,197,94,0.58)');
        ribG.addColorStop(1, 'rgba(16,185,129,0.92)');
        ctx.fillStyle = ribG;
        rrect(ctx, x0Px, ry + 3, Math.max(4, xCurPx - x0Px), roadH - 6, 3);
        ctx.fill();
        if (xCurPx - x0Px > 52) {
          richText(ctx, `Δx = +${fmt(dx, isPlaying ? 1 : 0)} m`, (x0Px + xCurPx) * 0.5, ry + roadH * 0.5 + 0.3, `700 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, '#052e16');
        }
      }

      for (let xm = 0; xm <= maxX; xm += 10) {
        const px = pxOf(xm);
        const major = xm % 20 === 0;
        ctx.strokeStyle = dark ? (major ? '#cbd5e1' : 'rgba(148,163,184,0.38)') : (major ? '#334155' : 'rgba(71,85,105,0.38)');
        ctx.lineWidth = major ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(px, ry + roadH);
        ctx.lineTo(px, ry + roadH + (major ? 4.5 : 2.5));
        ctx.stroke();
        if (major) {
          richText(ctx, `${xm} m`, px, ry + roadH + (compact ? 11 : 12), `600 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155');
        }
      }

      for (let second = 0; second <= 10; second += 2) {
        const xTick = pxOf(x0 + v * second);
        const active = Math.abs(second - tEff) < 0.35;
        ctx.strokeStyle = active ? '#fbbf24' : 'rgba(110, 229, 198, 0.70)';
        ctx.lineWidth = active ? 2.4 : 1.0;
        ctx.beginPath();
        ctx.moveTo(xTick, ry + 1);
        ctx.lineTo(xTick, ry + roadH - 1);
        ctx.stroke();
      }

      const flagH = compact ? 22 : 28;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0Px, ry);
      ctx.lineTo(x0Px, ry - flagH);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      rrect(ctx, x0Px, ry - flagH, 30, 12, 2.5);
      ctx.fill();
      richText(ctx, `x₀=${x0}`, x0Px + 15, ry - flagH + 6, `800 7.0px ${FONT_MONO}`, '#0f172a');

      const moverX = clamp(xCurPx, rx + 18, rx + rw - 18);
      const availH = Math.max(28, ry - stripY - 12);
      const targetH = clamp(availH * 0.92, compact ? 30 : 38, compact ? 48 : 66);
      const bob = isPlaying ? Math.abs(Math.sin(xCur * (moverKey === 'runner' ? 0.9 : moverKey === 'walker' ? 0.75 : 0.35))) * (moverKey === 'runner' ? 2.4 : moverKey === 'walker' ? 1.5 : 0.7) : 0;
      drawContactShadow(ctx, moverX, ry + 2, targetH * 0.44, 3.2, dark ? 0.36 : 0.24);
      let moverDrawn = null;
      if (moverKey === 'cyclist') {
        drawBicycle(ctx, moverX, ry + 1, targetH / 42, xCur * 0.55, dark, xCur * 0.75);
      } else if (moverKey === 'walker' || moverKey === 'runner') {
        const isRunner = moverKey === 'runner';
        drawRunnerWalker(ctx, moverX, ry + 1, targetH / 38, xCur * (isRunner ? 1.15 : 0.95), isRunner, dark);
      } else {
        moverDrawn = drawSimSprite(ctx, moverKey, moverX, ry + 2 - bob, 0, {
          targetH,
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 7,
          shadowOffsetY: 2
        });
        if (!moverDrawn) {
          drawBicycle(ctx, moverX, ry + 1, targetH / 42, xCur * 0.55, dark, xCur * 0.75);
        }
      }

      const pillH = moverDrawn ? moverDrawn.h : targetH;
      drawPill(
        ctx,
        clamp(xCurPx, rx + 46, rx + rw - 46),
        Math.max(stripY + 10, ry - pillH - 8),
        `x(${fmt(tEff, isPlaying ? 1 : 0)}) = ${fmt(xCur, isPlaying ? 1 : 0)} m`,
        '#0ea5e9',
        dark,
        { fontSize: compact ? 7.6 : 8.8, height: compact ? 15 : 17, padX: 7, mono: true }
      );

      // 3) BOTTOM LEFT: Bolted Anodized x–t Oscilloscope Plotter
      const rackW = compact ? 138 : clamp(bodyW * 0.28, 152, 206);
      const graphBoxW = Math.max(200, bodyW - rackW - 14);
      drawStudioBoard(ctx, bodyX, botY, graphBoxW, botH, dark, { radius: 10, accent: '#22c55e', gridStep: 0, bolts: true, bezel: 3 });

      const gx0 = bodyX + (compact ? 38 : 46);
      const gyTop = botY + 24;
      const gy0 = botY + botH - (compact ? 24 : 28);
      const gw = Math.max(80, graphBoxW - (compact ? 54 : 66));
      const gh = Math.max(54, gy0 - gyTop);
      const sx = (tv) => gx0 + (tv / 10) * gw;
      const sy = (xm) => gy0 - (xm / maxX) * gh;

      drawStatusLED(ctx, bodyX + 16, botY + 13, 3.6, '#22c55e', true, dark);
      richText(ctx, 'CANLI x–t GRAFİĞİ VE EĞİM ÜÇGENİ', gx0 + gw * 0.5, botY + 13, `700 ${compact ? 8.2 : 9.3}px ${FONT_UI}`, toneColor('#22c55e', dark));

      ctx.save();
      rrect(ctx, gx0, gyTop, gw, gh, 5);
      ctx.fillStyle = dark ? '#040d1a' : '#f8fafc';
      ctx.fill();
      ctx.clip();

      for (let tv = 0; tv <= 10; tv += 1) {
        const major = tv % 2 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.22)' : 'rgba(148,163,184,0.08)')
          : (major ? 'rgba(14,165,233,0.22)' : 'rgba(14,165,233,0.09)');
        ctx.lineWidth = major ? 1.0 : 0.65;
        ctx.beginPath(); ctx.moveTo(sx(tv), gyTop); ctx.lineTo(sx(tv), gy0); ctx.stroke();
      }
      for (let xm = 0; xm <= maxX; xm += 10) {
        const major = xm % 20 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.22)' : 'rgba(148,163,184,0.08)')
          : (major ? 'rgba(14,165,233,0.22)' : 'rgba(14,165,233,0.09)');
        ctx.lineWidth = major ? 1.0 : 0.65;
        ctx.beginPath(); ctx.moveTo(gx0, sy(xm)); ctx.lineTo(gx0 + gw, sy(xm)); ctx.stroke();
      }

      if (tEff > 0.15) {
        ctx.fillStyle = rgbaFromHex('#22c55e', dark ? 0.18 : 0.13);
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(x0));
        ctx.lineTo(sx(tEff), sy(x0));
        ctx.lineTo(sx(tEff), sy(xCur));
        ctx.closePath();
        ctx.fill();

        const sq = Math.min(8, (sx(tEff) - sx(0)) * 0.25, (sy(x0) - sy(xCur)) * 0.25);
        if (sq >= 3.5) {
          ctx.strokeStyle = rgbaFromHex('#22c55e', 0.72);
          ctx.lineWidth = 1.1;
          ctx.strokeRect(sx(tEff) - sq, sy(x0) - sq, sq, sq);
        }

        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(x0)); ctx.lineTo(sx(tEff), sy(x0)); ctx.stroke();
        ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.moveTo(sx(tEff), sy(x0)); ctx.lineTo(sx(tEff), sy(xCur)); ctx.stroke();

        richText(
          ctx,
          `Δt = ${fmt(tEff, isPlaying ? 1 : 0)} s`,
          clamp(sx(tEff * 0.5), gx0 + 28, gx0 + gw - 28),
          clamp(sy(x0) + 10, gyTop + 10, gy0 - 8),
          `700 ${compact ? 7.5 : 8.6}px ${FONT_MONO}`,
          toneColor('#f59e0b', dark)
        );
        const dxAlignRight = sx(tEff) > gx0 + gw - 62;
        richText(
          ctx,
          `Δx = ${fmt(dx, isPlaying ? 1 : 0)} m`,
          sx(tEff) + (dxAlignRight ? -6 : 6),
          clamp(sy((x0 + xCur) * 0.5), gyTop + 12, gy0 - 14),
          `700 ${compact ? 7.5 : 8.6}px ${FONT_MONO}`,
          toneColor('#22c55e', dark),
          dxAlignRight ? 'right' : 'left'
        );
      }

      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(x0));
      ctx.lineTo(sx(10), sy(x0 + v * 10));
      ctx.stroke();

      for (let tv = 0; tv <= 10; tv += 2) {
        ctx.fillStyle = dark ? '#0b1526' : '#ffffff';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx(tv), sy(x0 + v * tv), 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.save();
      ctx.setLineDash([4.5, 3.5]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx(tEff), gy0);
      ctx.lineTo(sx(tEff), sy(xCur));
      ctx.lineTo(gx0, sy(xCur));
      ctx.stroke();
      ctx.restore();

      drawBrassPin(ctx, sx(0), sy(x0), 3.4, 'brass');
      drawBrassPin(ctx, sx(tEff), sy(xCur), 4.6, 'red');
      ctx.restore();

      const axCol = dark ? '#cbd5e1' : '#334155';
      drawArrowPx(ctx, gx0, gy0, gx0, gyTop - 3, axCol, 1.5, 5.5, { outline: false });
      drawArrowPx(ctx, gx0, gy0, gx0 + gw + 3, gy0, axCol, 1.5, 5.5, { outline: false });
      richText(ctx, 'x (m)', gx0 + 18, gyTop + 8, `700 ${compact ? 7.2 : 8.0}px ${FONT_MONO}`, axCol);
      richText(ctx, 't (s)', gx0 + gw - 2, compact ? gy0 - 9 : gy0 + 20, `700 ${compact ? 7.2 : 8.0}px ${FONT_MONO}`, axCol, 'right');

      const tickFont = `600 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`;
      const tickCol = dark ? '#94a3b8' : '#475569';
      for (let tv = 0; tv <= 10; tv += 2) {
        richText(ctx, `${tv}`, sx(tv), gy0 + 9.5, tickFont, Math.abs(tv - tEff) < 0.35 ? '#ef4444' : tickCol);
      }
      for (let xm = 0; xm <= maxX; xm += compact ? 40 : 20) {
        richText(ctx, `${xm}`, gx0 - 6, sy(xm), tickFont, tickCol, 'right');
      }

      // Interactive handle on active graph point
      const hW = lab.toWorld(sx(tEff), sy(xCur));
      lab.registerHandle('timeS', hW.x, hW.y, (wx) => {
        const scX = lab.toScreen(wx, 0).x;
        const tNew = ((scX - gx0) / gw) * 10;
        st.animT = null;
        st.timeS = clamp(Math.round(tNew), 0, 10);
        st.liveX = x0 + v * st.timeS;
      }, { color: '#ef4444', radius: 9, hint: `Okunan saniye t = ${timeS} s` });

      // 4) BOTTOM RIGHT: Stacked Anodized OLED Motion Instrument Rack
      const rackX = bodyX + graphBoxW + 14;
      const mGap = compact ? 5 : 9;
      const mH = Math.max(36, Math.floor((botH - mGap * 2) / 3));
      const showSub = mH >= 48;

      drawDigitalMeter(ctx, rackX, botY, rackW, mH, {
        title: 'ANLIK KONUM x(t)',
        value: fmt(xCur, isPlaying ? 1 : 0),
        unit: 'm',
        sub: showSub ? `Başlangıç x₀: ${fmt(x0, 0)} m` : undefined,
        accent: '#0ea5e9',
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, botY + mH + mGap, rackW, mH, {
        title: 'YER DEĞİŞTİRME Δx',
        value: `+${fmt(dx, isPlaying ? 1 : 0)}`,
        unit: 'm',
        sub: showSub ? `Süre Δt: ${fmt(tEff, isPlaying ? 1 : 0)} s` : undefined,
        accent: '#22c55e',
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, botY + (mH + mGap) * 2, rackW, mH, {
        title: 'EĞİM · SABİT HIZ',
        value: fmt(v, 0),
        unit: 'm/s',
        sub: showSub ? `Her 1 s’de +${fmt(v, 0)} m` : undefined,
        accent: '#f59e0b',
        dark,
        ledOn: true,
        radius: 9
      });

      // 5) Docked Bottom Checkpoint Strip (t = 0, 2, 4, 6, 8, 10 s)
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      rrect(ctx, f.x, f.y, f.w, f.h, 10);
      ctx.fill(); ctx.stroke();

      const checkpoints = [0, 2, 4, 6, 8, 10];
      const cpW = f.w / checkpoints.length;
      checkpoints.forEach((tv, idx) => {
        const cxCol = f.x + idx * cpW + cpW * 0.5;
        const hit = Math.abs(tv - tEff) < 0.6;
        if (hit) {
          ctx.fillStyle = rgbaFromHex('#0ea5e9', dark ? 0.22 : 0.14);
          rrect(ctx, f.x + idx * cpW + 3, f.y + 3, cpW - 6, f.h - 6, 7);
          ctx.fill();
        }
        if (idx > 0) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
          ctx.beginPath(); ctx.moveTo(f.x + idx * cpW, f.y + 8); ctx.lineTo(f.x + idx * cpW, f.y + f.h - 8); ctx.stroke();
        }
        richText(ctx, `t = ${tv} s`, cxCol, f.y + 15, `700 ${compact ? 7.4 : 8.4}px ${FONT_MONO}`, hit ? toneColor('#0ea5e9', dark) : (dark ? '#94a3b8' : '#64748b'));
        richText(ctx, `${x0 + v * tv} m`, cxCol, f.y + 34, `700 ${compact ? 8.5 : 10.0}px ${FONT_MONO}`, hit ? toneColor('#22c55e', dark) : (dark ? '#e2e8f0' : '#0f172a'));
      });
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.10.3.4-destek : Temel Seri ve Paralel Devre (Rehberli Veri Tablosu)
     ========================================================================= */
  {
    code: 'FİZ.10.3.4-destek',
    outcomeCode: 'FİZ.10.3.4',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 10.3 Elektrik — Destekleme: Yalnızca sade seri/paralel direnç ve düz seri üreteç devresi',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'Temel Seri ve Paralel Devre',
    formula: 'Seri: R_eş = R₁+R₂ ,  Paralel: 1/R_eş = 1/R₁+1/R₂ ,  V = I·R_eş',
    skill: 'FBAB10 • Sade Seri ve Paralel Devrede Akım–Gerilim Paylaşımını Ayırt Etme',
    outcome: 'Seri ve paralel devrelerde akım, gerilim ve direnç ölçümlerini karşılaştırır.',
    context: 'Devre çözümüne başlamadan önce “Seride akım aynı, paralelde gerilim aynı” temel ilkesini ve düz seri bağlı pillerin gerilimlerinin doğrudan toplandığını netleştirir.',
    guide: [
      'Düz seri bağlı özdeş pillerde toplam gerilim doğrudan toplanır: V_top = N × 6 V.',
      'Seri bağlantıda elektrik akımının gideceği tek yol vardır (I₁ = I₂ = I_ana); pil gerilimi dirençlerle paylaşılır (V₁ + V₂ = V_top).',
      'Paralel bağlantıda iki direnç de aynı pil uçlarına bağlıdır (V₁ = V₂ = V_top); ana kol akımı kollara ayrılır (I₁ + I₂ = I_ana).'
    ],
    steps: [
      'Tahmin Et: İki direnci seri bağladığında farklı noktalarda ölçeceğin akımları tahmin et.',
      'Gözle: Aynı dirençleri paralel bağla. Kol gerilimlerini ve eşdeğer direnci kaydet.',
      'Açıkla: Pil sayısını değiştir. Seri ve paralel devrelerde ölçtüğün akım ve gerilimleri nasıl yorumlarsın?'
    ],
    misconception: 'Paralel kol eklendikçe toplam direncin artacağını sanmak veya seri devrede ilk dirençten sonra akımın “tükenip” azaldığını düşünmek.',
    boundary: 'İdeal kablolar ve iç dirençsiz 6 V düz seri özdeş üreteçlerle yalnızca iki dirençli sade devreler incelenir.',
    legend: [
      { color: '#f59e0b', label: '1. Direnç (R₁)' },
      { color: '#0ea5e9', label: '2. Direnç (R₂)' },
      { color: '#22c55e', label: 'Klasik akım yönü (+ → −)' }
    ],
    controls: [
      {
        id: 'conn',
        type: 'select',
        label: 'Bağlama türü',
        default: 'series',
        options: [
          { value: 'series', label: 'Sade Seri (Tek yol)' },
          { value: 'parallel', label: 'Sade Paralel (İki kol)' }
        ]
      },
      { id: 'cells', integer: true, label: 'Düz seri pil', min: 1, max: 4, step: 1, default: 2, unit: 'adet' },
      { id: 'r1', label: '1. Direnç', min: 2, max: 12, step: 1, default: 4, unit: 'Ω' },
      { id: 'r2', label: '2. Direnç', min: 2, max: 12, step: 1, default: 6, unit: 'Ω' }
    ],
    presets: [
      { label: 'Seri Direnç', values: { conn: 'series', cells: 2, r1: 4, r2: 6 } },
      { label: 'Eşit Paralel Direnç', values: { conn: 'parallel', cells: 2, r1: 6, r2: 6 } },
      { label: 'Farklı Paralel Direnç', values: { conn: 'parallel', cells: 2, r1: 4, r2: 12 } },
      { label: 'Tek Pil Seri', values: { conn: 'series', cells: 1, r1: 3, r2: 3 } }
    ],
    probe: {
      question: '12 V’luk üretece paralel bağlı 4 Ω ve 12 Ω’luk iki direncin uçları arasındaki gerilimler V₁ ve V₂ kaç volttur?',
      options: ['3 V ve 9 V', '6 V ve 6 V', '12 V ve 12 V', '9 V ve 3 V'],
      correct: 2,
      explanation: 'Paralel bağlı dirençlerin uçları doğrudan aynı üreteç kutuplarına bağlı olduğu için her ikisinin gerilimi de 12 V’tur.'
    },
    init(st) {
      st.conn = st.conn ?? 'series';
      st.cells = st.cells ?? 2;
      st.r1 = st.r1 ?? 4;
      st.r2 = st.r2 ?? 6;
      st.t = 0;
      st.animT = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.animT = (st.animT || 0) + Math.min(0.05, Math.max(0, Number(dt) || 0));
    },
    measure(st) {
      const conn = st.conn === 'parallel' ? 'parallel' : 'series';
      const cells = Math.round(clamp(st.cells ?? 2, 1, 4));
      const r1 = clamp(st.r1 ?? 4, 2, 12);
      const r2 = clamp(st.r2 ?? 6, 2, 12);
      const r = solveSimpleCircuit(conn, cells, r1, r2);
      const curveFn = (n) => (n * 6) / r.rEq;
      const b = sampleBounds(curveFn, 1, 4, [0, r.iTot]);
      return {
        metrics: [
          { label: 'Eşdeğer Direnç', value: fmt(r.rEq, 2), unit: 'Ω' },
          { label: 'Ana Kol Akımı', value: fmt(r.iTot, 2), unit: 'A' },
          { label: 'Kol Akımları', value: `${fmt(r.i1, 2)} / ${fmt(r.i2, 2)}`, unit: 'A' },
          { label: 'Gerilimler (V₁/V₂)', value: `${fmt(r.v1, 1)} / ${fmt(r.v2, 1)}`, unit: 'V' }
        ],
        headers: ['Bağlantı', 'V_top (V)', 'R_eş (Ω)', 'I_ana (A)', 'I₁ / I₂ (A)', 'V₁ / V₂ (V)'],
        row: [conn === 'series' ? 'Seri' : 'Paralel', fmt(r.v, 0), fmt(r.rEq, 2), fmt(r.iTot, 2), `${fmt(r.i1, 2)} / ${fmt(r.i2, 2)}`, `${fmt(r.v1, 1)} / ${fmt(r.v2, 1)}`],
        note: conn === 'series'
          ? `Seri bağlantı · Akım ${fmt(r.iTot, 2)} A · Gerilimler ${fmt(r.v1, 1)} V ve ${fmt(r.v2, 1)} V · Toplam ${fmt(r.v, 1)} V`
          : `Paralel bağlantı · Gerilim ${fmt(r.v, 0)} V · Kol akımları ${fmt(r.i1, 2)} A ve ${fmt(r.i2, 2)} A · Toplam ${fmt(r.iTot, 2)} A`,
        plot: {
          title: 'Düz Seri Pil Sayısına Göre Ana Kol Akımı',
          xLabel: '6 V pil sayısı (adet)',
          yLabel: 'Ana kol akımı I (A)',
          xMin: 1,
          xMax: 4,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          seriesLabel: `Akım · Direnç ${fmt(r.rEq, 2)} Ω`,
          point: { x: cells, y: curveFn(cells), label: `${fmt(r.iTot, 2)} A` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = Boolean(lab.isDark);
      const conn = st.conn === 'parallel' ? 'parallel' : 'series';
      const cells = Math.round(clamp(st.cells ?? 2, 1, 4));
      const r1 = clamp(st.r1 ?? 4, 2, 12);
      const r2 = clamp(st.r2 ?? 6, 2, 12);
      const r = solveSimpleCircuit(conn, cells, r1, r2);
      const ph = st.animT || st.t || 0;

      const L = getStageLayout(lab, { headerH: 50, footerH: 50, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, conn === 'series' ? 'Seri Devre · Tek Akım Yolu Panosu' : 'Paralel Devre · İki Kollu Dağıtım Panosu', {
        subtitle: conn === 'series'
          ? 'Seri bağlantıda tüm dirençlerden aynı akım geçer, gerilim dirençlere paylaşılır'
          : 'Paralel bağlantıda her iki kol aynı gerilimi alır, ana kol akımı kollara bölünür',
        badge: `${fmt(r.v, 0)} V · ${fmt(r.iTot, 2)} A`,
        accent: '#0ea5e9',
        dark
      });

      const { x: bodyX, y: bodyY, w: bodyW, h: bodyH } = L.body;
      const rackW = compact ? 136 : clamp(bodyW * 0.29, 150, 200);
      const bx = bodyX;
      const by = bodyY;
      const bw = Math.max(200, bodyW - rackW - 14);
      const bh = bodyH;

      // 2) LEFT STAGE: Studio Bolted Breadboard Circuit Panel
      drawSafeCircuitBoard(lab, bx, by, bw, bh, dark);

      const toW = (sx, sy) => {
        const pt = lab.toWorld(sx, sy);
        return [pt.x, pt.y];
      };

      const xL = bx + clamp(bw * 0.11, 24, 46);
      const xR = bx + bw - clamp(bw * 0.11, 24, 46);
      const midX = (xL + xR) * 0.5;
      const yTop = by + clamp(bh * 0.24, 34, 60);
      const wireHot = '#ef4444';
      const wireRet = dark ? '#38bdf8' : '#0284c7';
      const wireMid = dark ? '#cbd5e1' : '#334155';

      const cellW = compact ? 26 : 34;
      const gap = 2.5;
      const nubW = 4.2;
      const bankW = cells * cellW + (cells - 1) * gap;
      const batL = midX - bankW * 0.5;
      const batR = midX + bankW * 0.5 + nubW;

      const chevMain = clamp(0.45 + r.iTot * 0.35, 0.45, 2.8);
      const meterR = compact ? 10 : 12.5;

      const drawVoltmeterHook = (rx1, rx2, ry, offsetY, sym, valText, color) => {
        const vy = ry + offsetY;
        const vmX = (rx1 + rx2) * 0.5;
        ctx.save();
        ctx.setLineDash([3.5, 3]);
        ctx.strokeStyle = rgbaFromHex(color, 0.78);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(rx1, ry);
        ctx.lineTo(rx1, vy);
        ctx.lineTo(vmX - meterR * 0.84, vy);
        ctx.moveTo(vmX + meterR * 0.84, vy);
        ctx.lineTo(rx2, vy);
        ctx.lineTo(rx2, ry);
        ctx.stroke();
        ctx.restore();
        drawBrassPin(ctx, rx1, ry, 2.4, 'steel');
        drawBrassPin(ctx, rx2, ry, 2.4, 'steel');
        drawMeterNode(ctx, vmX, vy, meterR * 0.84, sym, valText, color, dark, offsetY < 0 ? 'top' : 'bottom');
      };

      if (conn === 'series') {
        const yBot = by + bh * 0.64;
        const span = xR - xL;
        const rHalf = clamp(span * 0.125, 22, 42);
        const r1Cx = xL + span * 0.30;
        const r2Cx = xL + span * 0.70;
        const r1L = r1Cx - rHalf;
        const r1R = r1Cx + rHalf;
        const r2L = r2Cx - rHalf;
        const r2R = r2Cx + rHalf;

        drawWirePath(lab, [toW(batR, yTop), toW(xR, yTop), toW(xR, yBot), toW(r2R, yBot)], wireHot, 3.0);
        drawWirePath(lab, [toW(r2L, yBot), toW(r1R, yBot)], wireMid, 3.0);
        drawWirePath(lab, [toW(r1L, yBot), toW(xL, yBot), toW(xL, yTop), toW(batL, yTop)], wireRet, 3.0);

        lab.drawCurrentChevrons([toW(batR + 6, yTop), toW(xR, yTop), toW(xR, yBot), toW(r2R + 4, yBot)], chevMain, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(r2L - 4, yBot), toW(r1R + 4, yBot)], chevMain, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(r1L - 4, yBot), toW(xL, yBot), toW(xL, yTop), toW(batL - 6, yTop)], chevMain, '#22c55e', ph);

        const [w1L, wyB] = toW(r1L, yBot);
        const [w1R] = toW(r1R, yBot);
        const [w2L] = toW(r2L, yBot);
        const [w2R] = toW(r2R, yBot);
        drawResistorSymbol(lab, w1L, wyB, w1R, wyB, '', { color: '#f59e0b', ohmVal: r1, peaks: 5, ampPx: compact ? 6.5 : 8.5 });
        drawResistorSymbol(lab, w2L, wyB, w2R, wyB, '', { color: '#0ea5e9', ohmVal: r2, peaks: 5, ampPx: compact ? 6.5 : 8.5 });

        drawPill(ctx, r1Cx, yBot - (compact ? 19 : 23), `R₁ = ${fmt(r1, 0)} Ω`, '#f59e0b', dark, { fontSize: compact ? 7.8 : 9.0, height: 17, padX: 6, mono: true });
        drawPill(ctx, r2Cx, yBot - (compact ? 19 : 23), `R₂ = ${fmt(r2, 0)} Ω`, '#0ea5e9', dark, { fontSize: compact ? 7.8 : 9.0, height: 17, padX: 6, mono: true });

        const vmDrop = clamp(bh * 0.16, 22, 34);
        drawVoltmeterHook(r1L - 6, r1R + 6, yBot, vmDrop, 'V₁', `${fmt(r.v1, 1)} V`, '#f59e0b');
        drawVoltmeterHook(r2L - 6, r2R + 6, yBot, vmDrop, 'V₂', `${fmt(r.v2, 1)} V`, '#0ea5e9');

        drawBrassPin(ctx, xL, yTop, 3.3, 'brass');
        drawBrassPin(ctx, xR, yTop, 3.3, 'brass');
        drawBrassPin(ctx, xL, yBot, 3.3, 'brass');
        drawBrassPin(ctx, xR, yBot, 3.3, 'brass');
        drawMeterNode(ctx, xL, (yTop + yBot) * 0.5, meterR, 'A', `${fmt(r.iTot, 2)} A`, '#22c55e', dark, 'right');
      } else {
        const y1 = by + bh * 0.52;
        const y2 = by + bh * 0.79;
        const span = xR - xL;
        const rHalf = clamp(span * 0.145, 26, 48);
        const rL = midX - rHalf;
        const rR = midX + rHalf;

        drawWirePath(lab, [toW(batR, yTop), toW(xR, yTop), toW(xR, y2)], wireHot, 3.0);
        drawWirePath(lab, [toW(xL, y2), toW(xL, yTop), toW(batL, yTop)], wireRet, 3.0);
        drawWirePath(lab, [toW(xR, y1), toW(rR, y1)], wireHot, 2.7);
        drawWirePath(lab, [toW(rL, y1), toW(xL, y1)], wireRet, 2.7);
        drawWirePath(lab, [toW(xR, y2), toW(rR, y2)], wireHot, 2.7);
        drawWirePath(lab, [toW(rL, y2), toW(xL, y2)], wireRet, 2.7);

        const chev1 = clamp(0.35 + r.i1 * 0.38, 0.35, 2.6);
        const chev2 = clamp(0.35 + r.i2 * 0.38, 0.35, 2.6);
        lab.drawCurrentChevrons([toW(batR + 6, yTop), toW(xR, yTop), toW(xR, y1)], chevMain, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(xR, y1), toW(xR, y2)], chev2, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(xR - 4, y1), toW(rR + 4, y1)], chev1, '#f59e0b', ph);
        lab.drawCurrentChevrons([toW(rL - 4, y1), toW(xL + 4, y1)], chev1, '#f59e0b', ph);
        lab.drawCurrentChevrons([toW(xR - 4, y2), toW(rR + 4, y2)], chev2, '#38bdf8', ph);
        lab.drawCurrentChevrons([toW(rL - 4, y2), toW(xL + 4, y2)], chev2, '#38bdf8', ph);
        lab.drawCurrentChevrons([toW(xL, y2), toW(xL, y1)], chev2, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(xL, y1), toW(xL, yTop), toW(batL - 6, yTop)], chevMain, '#22c55e', ph);

        const [wrL, wy1] = toW(rL, y1);
        const [wrR] = toW(rR, y1);
        const [, wy2] = toW(rL, y2);
        drawResistorSymbol(lab, wrL, wy1, wrR, wy1, '', { color: '#f59e0b', ohmVal: r1, peaks: 5, ampPx: compact ? 6.0 : 8.0 });
        drawResistorSymbol(lab, wrL, wy2, wrR, wy2, '', { color: '#0ea5e9', ohmVal: r2, peaks: 5, ampPx: compact ? 6.0 : 8.0 });

        drawPill(ctx, midX, y1 - (compact ? 15 : 19), `R₁ = ${fmt(r1, 0)} Ω · I₁ = ${fmt(r.i1, 2)} A`, '#f59e0b', dark, { fontSize: compact ? 7.4 : 8.5, height: 16, padX: 6, mono: true });
        drawPill(ctx, midX, y2 - (compact ? 15 : 19), `R₂ = ${fmt(r2, 0)} Ω · I₂ = ${fmt(r.i2, 2)} A`, '#0ea5e9', dark, { fontSize: compact ? 7.4 : 8.5, height: 16, padX: 6, mono: true });

        drawVoltmeterHook(rL - 5, rR + 5, y2, clamp(bh * 0.11, 15, 23), 'V₂', `${fmt(r.v2, 0)} V`, '#0ea5e9');
        richText(ctx, `V₁ = ${fmt(r.v1, 0)} V`, midX, y1 + (compact ? 13 : 16), `700 ${compact ? 7.4 : 8.4}px ${FONT_MONO}`, toneColor('#f59e0b', dark));

        drawBrassPin(ctx, xL, yTop, 3.2, 'brass');
        drawBrassPin(ctx, xR, yTop, 3.2, 'brass');
        drawBrassPin(ctx, xL, y1, 4.0, 'red');
        drawBrassPin(ctx, xR, y1, 4.0, 'red');
        drawBrassPin(ctx, xL, y2, 3.2, 'brass');
        drawBrassPin(ctx, xR, y2, 3.2, 'brass');
        drawMeterNode(ctx, xL, (yTop + y1) * 0.5, meterR, 'A', `${fmt(r.iTot, 2)} A`, '#22c55e', dark, 'right');
      }

      const bank = drawHorizontalCellBank(ctx, midX, yTop, cells, compact, dark);
      drawBrassPin(ctx, bank.leftX, yTop, 2.8, 'black');
      drawBrassPin(ctx, bank.rightX, yTop, 2.8, 'red');
      drawPill(ctx, midX, yTop - (compact ? 21 : 26), `${cells} × 6 V = ${fmt(r.v, 0)} V (Düz Seri)`, '#ef4444', dark, { fontSize: compact ? 7.8 : 9.1, height: 18, padX: 7, mono: true });

      // 3) RIGHT STAGE: Stacked Anodized OLED Laboratory Instrument Rack
      const rackX = bx + bw + 14;
      const mGap = 10;
      const mH = Math.max(58, (bh - mGap * 2) / 3);

      drawDigitalMeter(ctx, rackX, by, rackW, mH, {
        title: 'ANA KOL AKIMI',
        value: fmt(r.iTot, 2),
        unit: 'A',
        sub: `Kaynak: ${fmt(r.v, 1)} V`,
        accent: '#22c55e',
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, by + mH + mGap, rackW, mH, {
        title: 'EŞDEĞER DİRENÇ',
        value: fmt(r.rEq, 2),
        unit: 'Ω',
        sub: conn === 'series' ? `R₁(${r1}) + R₂(${r2})` : `R₁(${r1}) || R₂(${r2})`,
        accent: '#0ea5e9',
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, by + (mH + mGap) * 2, rackW, mH, {
        title: conn === 'series' ? 'GERİLİM PAYI' : 'KOL AKIMLARI',
        value: conn === 'series' ? `${fmt(r.v1, 1)} / ${fmt(r.v2, 1)}` : `${fmt(r.i1, 2)} / ${fmt(r.i2, 2)}`,
        unit: conn === 'series' ? 'V' : 'A',
        sub: conn === 'series' ? `V₁ + V₂ = ${fmt(r.v, 1)} V` : `I₁ + I₂ = ${fmt(r.iTot, 2)} A`,
        accent: '#f59e0b',
        dark,
        ledOn: true,
        radius: 9
      });

      // 4) Docked Bottom Telemetry Strip
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      rrect(ctx, f.x, f.y, f.w, f.h, 10);
      ctx.fill(); ctx.stroke();

      const cols = [
        { k: 'TOPLAM GERİLİM', v: `${fmt(r.v, 1)} V (${cells}×6 V)`, col: '#ef4444' },
        { k: 'EŞDEĞER DİRENÇ', v: `${fmt(r.rEq, 2)} Ω`, col: '#0ea5e9' },
        { k: 'ANA KOL AKIMI', v: `${fmt(r.iTot, 2)} A`, col: '#22c55e' },
        { k: 'PAYLAŞIM', v: conn === 'series' ? `V₁=${fmt(r.v1, 1)}V · V₂=${fmt(r.v2, 1)}V` : `I₁=${fmt(r.i1, 2)}A · I₂=${fmt(r.i2, 2)}A`, col: '#f59e0b' }
      ];
      const colW = f.w / cols.length;
      cols.forEach((item, idx) => {
        const cxCol = f.x + idx * colW + colW * 0.5;
        if (idx > 0) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
          ctx.beginPath(); ctx.moveTo(f.x + idx * colW, f.y + 8); ctx.lineTo(f.x + idx * colW, f.y + f.h - 8); ctx.stroke();
        }
        richText(ctx, item.k, cxCol, f.y + 15, `700 ${compact ? 7.4 : 8.4}px ${FONT_UI}`, dark ? '#94a3b8' : '#64748b');
        richText(ctx, item.v, cxCol, f.y + 34, `700 ${compact ? 8.5 : 10.0}px ${FONT_MONO}`, toneColor(item.col, dark));
      });
      ctx.restore();

      const batW = lab.toWorld(midX, yTop);
      lab.registerScrubHandle(
        'support_cells',
        batW.x,
        batW.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : cells;
          st.cells = clamp(Math.round(base + dxPx / 48), 1, 4);
          st.syncUI?.();
        },
        { radius: 22, color: '#ef4444', axis: 'x', hint: '⇄ Pil sayısı (6 V)', getValue: () => cells }
      );
      const r1W = lab.toWorld(conn === 'series' ? (xL + (xR - xL) * 0.30) : midX, conn === 'series' ? (by + bh * 0.64) : (by + bh * 0.52));
      lab.registerScrubHandle(
        'support_r1',
        r1W.x,
        r1W.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : r1;
          st.r1 = clamp(Math.round(base + dxPx / 26), 2, 12);
          st.syncUI?.();
        },
        { radius: 20, color: '#f59e0b', axis: 'x', hint: '⇄ R₁ direnci (Ω)', getValue: () => r1 }
      );
    }
  },

  /* =========================================================================
     FİZ.10.4.2-destek : Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü
     ========================================================================= */
  {
    code: 'FİZ.10.4.2-destek',
    outcomeCode: 'FİZ.10.4.2',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 10.4 Dalgalar — Destekleme: Ölçeklenmiş milimetrik kâğıt üzerinde enine dalga boyu ölçümü',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü',
    formula: 'λ = d_tepe–tepe ,  A = y_denge–tepe ,  v = λ · f',
    skill: 'FBAB5 • Ölçekli Milimetrik Kâğıt Üzerinde Dalga Boyu ve Genlik Okuma',
    outcome: 'Dalga grafiğindeki uzaklıkları ölçerek dalga boyunu ve genliği ayırt eder.',
    context: 'Dalga boyu ve genlik en çok grafikten veya kareli kâğıttan okunurken karıştırılır. Bu sabit ölçekli kâğıtta tepe–tepe ve denge–tepe aralıkları renkli ölçü oklarıyla gösterilir.',
    guide: [
      'Her kalın çizgili büyük kare 1 cm × 1 cm, orta çizgiler 0,5 cm, en ince kılavuzlar 0,2 cm’dir.',
      'Dalga boyu (λ), ardışık iki tepe arası (veya ardışık iki çukur arası) yatay mesafedir.',
      'Genlik (A), tepeden çukura tüm yükseklik DEĞİLDİR; ortadaki denge ekseninden yalnızca bir tepeye olan dikey uzaklıktır.'
    ],
    steps: [
      'Tahmin Et: Ardışık iki tepe arasındaki mesafeyi ve denge noktasından tepeye olan uzaklığı tahmin et.',
      'Gözle: İki tepe arasını ve iki çukur arasını ayrı ayrı ölç.',
      'Açıkla: Genliği 2,5 cm seç. Denge çizgisi, tepe ve çukur arasındaki uzaklıkları nasıl yorumlarsın?'
    ],
    misconception: 'Genliği tepeden çukura toplam yükseklik (2A) olarak okumak veya bir tepe ile hemen yanındaki çukur arasındaki mesafeyi (λ/2) dalga boyu sanmak.',
    boundary: 'Kare saymayı kolaylaştırmak için enine sinüs dalgasının t = 0 anlık fotoğrafı (y = A·cos(2πx/λ)) 12 cm × 8 cm ölçekli ızgarada gösterilir.',
    legend: [
      { color: '#0ea5e9', label: 'Dalga boyu (λ: tepe–tepe)' },
      { color: '#22c55e', label: 'Genlik (A: denge–tepe)' },
      { color: '#f59e0b', label: 'Yarım dalga (λ/2: tepe–çukur)' }
    ],
    controls: [
      { id: 'lambdaCm', label: 'Dalga boyu', min: 2, max: 8, step: 0.5, default: 4, unit: 'cm' },
      { id: 'ampCm', label: 'Genlik', min: 0.5, max: 3.0, step: 0.5, default: 2.0, unit: 'cm' },
      { id: 'freqHz', label: 'Frekans', min: 0.5, max: 4.0, step: 0.5, default: 2.0, unit: 'Hz' }
    ],
    presets: [
      { label: 'Standart', values: { lambdaCm: 4, ampCm: 2.0, freqHz: 2.0 } },
      { label: 'Kısa Dalga', values: { lambdaCm: 2, ampCm: 1.5, freqHz: 3.0 } },
      { label: 'Uzun Dalga', values: { lambdaCm: 6, ampCm: 2.5, freqHz: 1.5 } },
      { label: 'Büyük Genlik', values: { lambdaCm: 4, ampCm: 3.0, freqHz: 2.0 } }
    ],
    probe: {
      question: '1 cm’lik kareli kâğıtta ardışık bir tepe ile bir çukur arasındaki yatay mesafe 3 kare, tepeden çukura düşey mesafe 4 kare ise λ ve A kaç cm’dir?',
      options: ['λ = 3 cm, A = 4 cm', 'λ = 6 cm, A = 4 cm', 'λ = 3 cm, A = 2 cm', 'λ = 6 cm, A = 2 cm'],
      correct: 3,
      explanation: 'Tepe–çukur arası λ/2 = 3 cm olduğundan λ = 6 cm; tepeden çukura mesafe 2A = 4 cm olduğundan A = 2 cm bulunur.'
    },
    init(st) {
      st.lambdaCm = st.lambdaCm ?? 4;
      st.ampCm = st.ampCm ?? 2.0;
      st.freqHz = st.freqHz ?? 2.0;
      st.t = 0;
    },
    onControlChange() {},
    update() {},
    measure(st) {
      const lam = clamp(st.lambdaCm ?? 4, 2, 8);
      const amp = clamp(st.ampCm ?? 2.0, 0.5, 3.0);
      const freq = clamp(st.freqHz ?? 2.0, 0.5, 4.0);
      const v = lam * freq;
      const waves = 12 / lam;
      const curveFn = (l) => l * freq;
      const b = sampleBounds(curveFn, 2, 8, [0, v]);
      return {
        metrics: [
          { label: 'Dalga Boyu (λ)', value: fmt(lam, 1), unit: 'cm (kare)' },
          { label: 'Genlik (A)', value: fmt(amp, 1), unit: `cm (2A=${fmt(2 * amp, 1)})` },
          { label: 'Dalga Sürati (v)', value: fmt(v, 1), unit: 'cm/s' },
          { label: '12 cm’deki Dalga', value: fmt(waves, 2), unit: 'tam dalga' }
        ],
        headers: ['λ (cm)', 'λ/2 (cm)', 'A (cm)', '2A (cm)', 'f (Hz)', 'Sürat (cm/s)'],
        row: [fmt(lam, 1), fmt(lam / 2, 2), fmt(amp, 1), fmt(2 * amp, 1), fmt(freq, 1), fmt(v, 1)],
        note: `1. tepe x = 0 cm, 2. tepe x = ${fmt(lam, 1)} cm’dedir. Aradaki fark = ${fmt(lam, 1)} büyük kare = ${fmt(lam, 1)} cm.`,
        plot: {
          title: 'Sabit Frekansta Dalga Boyu – Sürat İlişkisi',
          xLabel: 'Dalga boyu λ (cm)',
          yLabel: 'Sürat v (cm/s)',
          xMin: 2,
          xMax: 8,
          yMin: 0,
          yMax: Math.max(b.yMax, 10),
          curveFn,
          seriesLabel: `Frekans ${fmt(freq, 1)} Hz`,
          point: { x: lam, y: curveFn(lam), label: `${fmt(v, 1)} cm/s` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const lam = clamp(st.lambdaCm ?? 4, 2, 8);
      const amp = clamp(st.ampCm ?? 2.0, 0.5, 3.0);
      const freq = clamp(st.freqHz ?? 2.0, 0.5, 4.0);
      const speed = lam * freq;

      const cols = 12;
      const gridW = 12.0;
      const gx0 = -6.0;
      const gyMid = -0.15;
      const cellPx = lab.scale;
      const sx = (cm) => lab.toScreen(gx0 + cm, gyMid).x;
      const sy = (cm) => lab.toScreen(gx0, gyMid + cm * 0.78).y;
      const gridTop = sy(4);
      const gridBot = sy(-4);
      const gridLeft = sx(0);
      const gridRight = sx(cols);
      const gridPxW = gridRight - gridLeft;

      // Framed engineering clipboard backing + anodized harmonic oscillator driver on left rim
      const padB = 10;
      drawStudioBoard(ctx, gridLeft - padB, gridTop - padB, gridPxW + padB * 2, (gridBot - gridTop) + padB * 2, dark, {
        radius: 11, accent: '#38bdf8', gridStep: 0, bolts: true, bezel: 4
      });
      const sheetG = ctx.createLinearGradient(gridLeft, gridTop, gridLeft, gridBot);
      if (dark) {
        sheetG.addColorStop(0, '#071d31');
        sheetG.addColorStop(1, '#041220');
      } else {
        sheetG.addColorStop(0, '#fffff8');
        sheetG.addColorStop(1, '#f4f6e8');
      }
      ctx.fillStyle = sheetG;
      ctx.fillRect(gridLeft, gridTop, gridPxW, gridBot - gridTop);
      // Sabit ölçüm eğrisi üzerinde titreşim kaynağı
      drawMetalRect(ctx, (gridLeft + gridRight) * 0.5 - 38, gridTop - 13, 76, 10, { tone: 'brass', radius: 3, rivets: true, rivetInset: 4 });
      const phase = (st.t || 0) * freq * 2 * Math.PI;
      const drvY = sy(amp * Math.cos(phase));
      drawMetalRect(ctx, gridLeft - 42, sy(0) - 24, 14, 48, { tone: 'anodized', radius: 3 });
      drawShadedSphere(ctx, gridLeft - 35, drvY, 4.4, '#38bdf8', { glow: 0.65 });
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gridLeft - 31, drvY); ctx.lineTo(gridLeft + 1, drvY); ctx.stroke();

      if (cellPx >= 24) {
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.065)' : 'rgba(101,163,13,0.11)';
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (let i = 0; i <= cols * 5; i++) {
          if (i % 5 === 0) continue;
          const x = sx(i * 0.2);
          ctx.moveTo(x, gridTop); ctx.lineTo(x, gridBot);
        }
        for (let j = -20; j <= 20; j++) {
          if (j % 5 === 0) continue;
          const y = sy(j * 0.2);
          ctx.moveTo(gridLeft, y); ctx.lineTo(gridRight, y);
        }
        ctx.stroke();
      }

      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.14)' : 'rgba(77,124,15,0.20)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 1; i < cols * 2; i += 2) {
        const x = sx(i * 0.5);
        ctx.moveTo(x, gridTop); ctx.lineTo(x, gridBot);
      }
      for (let j = -7; j <= 7; j += 2) {
        const y = sy(j * 0.5);
        ctx.moveTo(gridLeft, y); ctx.lineTo(gridRight, y);
      }
      ctx.stroke();

      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.34)' : 'rgba(63,98,18,0.42)';
      ctx.lineWidth = 1.25;
      const tickFont = `600 9px ${FONT_MONO}`;
      const tickCol = dark ? '#bae6fd' : '#365314';
      for (let i = 0; i <= cols; i++) {
        const x = sx(i);
        ctx.beginPath(); ctx.moveTo(x, gridTop); ctx.lineTo(x, gridBot); ctx.stroke();
        richText(ctx, `${i}`, x, gridBot + 10, tickFont, tickCol);
      }
      for (let j = -4; j <= 4; j++) {
        const y = sy(j);
        ctx.beginPath(); ctx.moveTo(gridLeft, y); ctx.lineTo(gridRight, y); ctx.stroke();
        richText(ctx, j > 0 ? `+${j}` : `${j}`, gridLeft - 7, y, tickFont, tickCol, 'right');
      }
      richText(ctx, 'y (cm)', gridLeft - 7, gridTop - 15, `700 8.5px ${FONT_MONO}`, tickCol, 'right');
      richText(ctx, 'x (cm)', gridRight + 7, gridBot + 10, `700 8.5px ${FONT_MONO}`, tickCol, 'left');

      ctx.strokeStyle = dark ? 'rgba(125,211,252,0.58)' : 'rgba(54,83,20,0.68)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(gridLeft, gridTop, gridPxW, gridBot - gridTop);

      // Wooden oak ruler above grid
      const rulerH = 20;
      const rulerY = gridTop - rulerH - 4;
      drawWoodBox(ctx, gridLeft - 6, rulerY, gridPxW + 12, rulerH, { tone: 'oak', radius: 3, grains: 3, cleats: false, shadow: 3 });
      for (let i = 0; i <= cols * 2; i++) {
        const rx = sx(i * 0.5);
        const maj = i % 2 === 0;
        ctx.strokeStyle = 'rgba(28, 25, 23, 0.78)';
        ctx.lineWidth = maj ? 1.15 : 0.7;
        ctx.beginPath(); ctx.moveTo(rx, rulerY + rulerH); ctx.lineTo(rx, rulerY + rulerH - (maj ? rulerH * 0.44 : rulerH * 0.25)); ctx.stroke();
        if (maj) richText(ctx, `${i / 2}`, rx, rulerY + rulerH * 0.34, `700 8px ${FONT_MONO}`, '#1c1917');
      }

      // Equilibrium line
      const midPxY = sy(0);
      ctx.strokeStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 1.85;
      ctx.beginPath(); ctx.moveTo(gridLeft, midPxY); ctx.lineTo(gridRight, midPxY); ctx.stroke();

      // Shaded area + wave
      const waveG = ctx.createLinearGradient(0, sy(amp), 0, sy(-amp));
      waveG.addColorStop(0, rgbaFromHex('#0ea5e9', dark ? 0.30 : 0.22));
      waveG.addColorStop(0.5, rgbaFromHex('#0ea5e9', 0.03));
      waveG.addColorStop(1, rgbaFromHex('#f59e0b', dark ? 0.26 : 0.18));
      ctx.fillStyle = waveG;
      ctx.beginPath();
      ctx.moveTo(sx(0), midPxY);
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const xCm = (cols * i) / samples;
        const yCm = amp * Math.cos((2 * Math.PI * xCm) / lam);
        ctx.lineTo(sx(xCm), sy(yCm));
      }
      ctx.lineTo(sx(cols), midPxY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.38 : 0.26);
      ctx.lineWidth = 7.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xCm = (cols * i) / samples;
        const yCm = amp * Math.cos((2 * Math.PI * xCm) / lam);
        if (i === 0) ctx.moveTo(sx(xCm), sy(yCm)); else ctx.lineTo(sx(xCm), sy(yCm));
      }
      ctx.stroke();
      ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Hareketli dalga ve sabit ölçüm işaretleri aynı uzamsal ölçeği kullanır.
      ctx.save();
      ctx.strokeStyle = toneColor('#0ea5e9', dark);
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xCm = cols * i / samples;
        const y = sy(amp * Math.cos(2 * Math.PI * xCm / lam - phase));
        if (i) ctx.lineTo(sx(xCm), y);
        else ctx.moveTo(sx(xCm), y);
      }
      ctx.stroke();
      ctx.restore();
      richText(ctx, 'denge (y=0)', gridRight - 4, midPxY - 8, `600 8px ${FONT_UI}`, dark ? '#f1f5f9' : '#0f172a', 'right');
      for (let c = 0; c <= cols + 0.01; c += lam) {
        drawBrassPin(ctx, sx(c), sy(amp), 4.0, 'cyan');
      }
      for (let tr = lam * 0.5; tr <= cols + 0.01; tr += lam) {
        drawBrassPin(ctx, sx(tr), sy(-amp), 3.6, 'red');
      }
      lab.queueLabel('Tepe', gx0 + lam, gyMid + amp * 0.78 + 0.35, { color: toneColor('#0ea5e9', dark), size: 10, bold: true });
      lab.queueLabel('Çukur', gx0 + lam * 0.5, gyMid - amp * 0.78 - 0.35, { color: toneColor('#ef4444', dark), size: 10, bold: true });

      const lamBrY = Math.max(gridTop + 12, sy(amp) - 22);
      drawDimBracket(ctx, sx(0), lamBrY, sx(lam), lamBrY, `λ = ${fmt(lam, 1)} cm`, toneColor('#0ea5e9', dark), dark);
      const halfBrY = Math.min(gridBot - 11, sy(-amp) + 23);
      drawDimBracket(ctx, sx(0), halfBrY, sx(lam * 0.5), halfBrY, `λ/2 = ${fmt(lam * 0.5, 1)} cm`, toneColor('#f59e0b', dark), dark);

      const ampX = sx(lam);
      drawArrowPx(ctx, ampX, midPxY, ampX, sy(amp) + 3.5, '#22c55e', 3.0, 6.8);
      lab.queueLabel(`A = ${fmt(amp, 1)} cm`, gx0 + lam + 0.9, gyMid + amp * 0.4, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });

      // Cautionary dashed red 2A ≠ A bracket
      const twoACm = lam + lam * 0.5 <= cols - 0.6 ? lam + lam * 0.5 : lam * 0.5;
      const twoAX = clamp(sx(twoACm) + (twoACm > cols - 2 ? -cellPx * 0.45 : cellPx * 0.42), gridLeft + 28, gridRight - 44);
      ctx.save();
      ctx.setLineDash([3.5, 3]);
      ctx.strokeStyle = rgbaFromHex('#ef4444', 0.68);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(sx(twoACm), sy(-amp)); ctx.lineTo(twoAX + 4, sy(-amp));
      ctx.moveTo(sx(lam), sy(amp)); ctx.lineTo(twoAX + 4, sy(amp));
      ctx.moveTo(twoAX, sy(-amp)); ctx.lineTo(twoAX, sy(amp));
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, clamp(twoAX + (twoAX + 54 > gridRight ? -32 : 31), gridLeft + 38, gridRight - 38), midPxY + 14, `2A=${fmt(2 * amp, 1)}≠A`, '#ef4444', dark, { fontSize: 8, height: 16, padX: 5, mono: true });

      // Draggable handles for λ (2nd crest x) and A (2nd crest y)
      lab.registerHandle('lambdaCm', gx0 + lam, gyMid + amp * 0.78, (wx) => {
        st.lambdaCm = clamp(Math.round((wx - gx0) * 2) / 2, 2, 8);
      }, { color: '#0ea5e9', radius: 9, hint: `Dalga boyu λ = ${fmt(lam, 1)} cm` });
      lab.registerHandle('ampCm', gx0 + lam * 2 <= 6 ? gx0 + lam * 2 : gx0, gyMid + amp * 0.78, (_wx, wy) => {
        st.ampCm = clamp(Math.round(((wy - gyMid) / 0.78) * 2) / 2, 0.5, 3.0);
      }, { color: '#22c55e', radius: 9, hint: `Genlik A = ${fmt(amp, 1)} cm` });

      drawStagePill(lab, 'top', 'Her büyük karenin kenarı 1 cm', dark ? '#0ea5e9' : '#16a34a', dark, { fontSize: 9.8, height: 21 });
      drawStagePill(lab, 'bottom', `Frekans ${fmt(freq, 1)} Hz · Sürat ${fmt(speed, 1)} cm/s · 12 cm’de ${fmt(12 / lam, 2)} tam dalga`, '#0ea5e9', dark, { fontSize: 9.4, height: 20, mono: true });
    }
  },

  /* =========================================================================
     FİZ.10.2.1-destek : İş ve Kinetik Enerji Temeli (W = F · Δx)
     ========================================================================= */
  {
    code: 'FİZ.10.2.1-destek',
    outcomeCode: 'FİZ.10.2.1',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 10.2.1 Destekleme',
    grade: 10,
    theme: 'Enerji',
    title: 'İş ve Kinetik Enerji Temeli',
    outcome: 'Hareket doğrultusundaki kuvvet bileşeni ile yer değiştirme arasındaki ilişkiyi kurarak yapılan işi kinetik enerji değişimine bağlar.',
    context: 'Sürtünmesiz yatay ray üzerindeki bir bloğa sabit yatay kuvvet uygulanarak yapılan mekanik işin bloğun kinetik enerjisine ve son hızına nasıl dönüştüğü adım adım izlenir.',
    misconception: 'Cisme kuvvet uygulandığında yer değiştirme olmasa da fiziksel anlamda iş yapılır.',
    boundary: 'Sürtünmesiz yatay düzlemde yola paralel sabit kuvvet ve durgun hâlden başlama varsayımı.',
    probe: {
      question: 'Sürtünmesiz yatay düzlemde durgun 2 kg kütleli bloğa 20 N yatay kuvvet 5 m boyunca uygulanırsa bloğun kazandığı kinetik enerji kaç J olur?',
      options: ['20 J', '50 J', '100 J', '200 J'],
      correct: 2,
      explanation: 'Net kuvvetin yaptığı iş W = F·Δx = 20 × 5 = 100 J olup doğrudan kinetik enerjiye dönüşür.'
    },
    steps: [
      'Tahmin Et: Aynı kuvvetle aynı mesafe boyunca itilen daha ağır bir blokta yapılan iş (W) ve son kinetik enerji nasıl değişir?',
      'Gözle: Kuvveti sabit tutup yer değiştirmeyi artır; ardından kütleyi iki katına çıkararak yapılan iş, kinetik enerji ve son hız değerlerini kaydet. Yer değiştirmeyi 0 m yapıp işi incele.',
      'Açıkla: Yapılan işin yalnızca kuvvet ve yer değiştirmeye bağlı olduğunu, aynı kinetik enerjide kütle arttıkça son hızın neden azaldığını açıkla.'
    ],
    legend: [
      { color: '#ef4444', label: 'Uygulanan Kuvvet (F⃗)' },
      { color: '#10b981', label: 'Yer Değiştirme (Δx)' }
    ],
    controls: [
      { id: 'forceN', label: 'Yatay kuvvet', unit: 'N', min: 5, max: 50, step: 5, default: 20 },
      { id: 'distM', label: 'Yer değiştirme', unit: 'm', min: 0, max: 10, step: 1, default: 5 },
      { id: 'massKg', label: 'Kütle', unit: 'kg', min: 1, max: 10, step: 1, default: 2 }
    ],
    presets: [
      { label: 'Temel Örnek', values: { forceN: 20, distM: 5, massKg: 2 } },
      { label: 'Yer Değiştirme Yok', values: { forceN: 30, distM: 0, massKg: 2 } },
      { label: 'Ağır Blok', values: { forceN: 40, distM: 6, massKg: 8 } }
    ],
    init(st) {
      st.forceN = st.forceN ?? 20;
      st.distM = st.distM ?? 5;
      st.massKg = st.massKg ?? 2;
      st.t = 0;
      st.simX = 0;
      st.simV = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id === 'scrub') return;
      this.init(st);
    },
    update(st, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const F = clamp(Number(st.forceN) || 20, 5, 50);
      const dx = clamp(Number(st.distM) || 0, 0, 10);
      const m = clamp(Number(st.massKg) || 2, 1, 10);
      const a = F / m;
      const nextV = (st.simV || 0) + a * step;
      const nextX = (st.simX || 0) + (st.simV || 0) * step + 0.5 * a * step * step;
      if (nextX >= dx) {
        st.simX = dx;
        st.simV = Math.sqrt((2 * F * dx) / m);
        st.finished = true;
      } else {
        st.simX = nextX;
        st.simV = nextV;
      }
    },
    measure(st) {
      const F = clamp(Number(st.forceN) || 20, 5, 50);
      const dx = clamp(Number(st.distM) || 0, 0, 10);
      const m = clamp(Number(st.massKg) || 2, 1, 10);
      const W = F * dx;
      const vFinal = Math.sqrt((2 * W) / m);
      return {
        metrics: [
          { label: 'Yapılan İş (W)', value: fmt(W, 1), unit: 'J', accent: 'emerald' },
          { label: 'Kinetik Enerji (E_k)', value: fmt(W, 1), unit: 'J', accent: 'cyan' },
          { label: 'Son Sürat (v)', value: fmt(vFinal, 2), unit: 'm/s', accent: 'amber' }
        ],
        plot: {
          title: 'Yapılan İş – Yer Değiştirme',
          xLabel: 'Δx (m)',
          yLabel: 'W (J)',
          xMin: 0, xMax: 10, yMin: 0, yMax: 500,
          curve: Array.from({ length: 11 }, (_, i) => ({ x: i, y: F * i })),
          point: { x: dx, y: W }
        },
        headers: ['F (N)', 'Δx (m)', 'W (J)', 'v (m/s)'],
        row: [fmt(F, 0), fmt(dx, 0), fmt(W, 1), fmt(vFinal, 2)]
      };
    },
    render2D(lab, st) {
      const { ctx } = lab;
      const dark = Boolean(lab.isDark);
      const F = clamp(Number(st.forceN) || 20, 5, 50);
      const dx = clamp(Number(st.distM) || 0, 0, 10);
      const m = clamp(Number(st.massKg) || 2, 1, 10);
      const curX = Number.isFinite(st.simX) ? clamp(st.simX, 0, dx) : dx;
      const curW = F * curX;
      const curV = Number.isFinite(st.simV) ? st.simV : Math.sqrt((2 * curW) / m);
      const W = F * dx;
      const vFinal = Math.sqrt((2 * W) / m);

      lab.setView(5.2, 1.5, 15.5, 'm', 8.0);
      lab.drawStudioBay({ mode: 'mechanics' });
      const bTL = lab.toScreen(-1.8, 4.7);
      const bBR = lab.toScreen(12.2, -1.8);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 13, accent: '#10b981', gridStep: 24, bolts: true, bezel: 4
      });

      const floorY = lab.toScreen(0, 0).y;
      for(const x of [bTL.x+38,bBR.x-38]){
        studioArt.metal(ctx,x-19,floorY+15,38,21);
        studioArt.collar(ctx,x,floorY+26,8,6,true);
      }
      drawOpticalRail(ctx, bTL.x + 18, bBR.x - 18, floorY, 16, dark, 22);

      const p0 = lab.toScreen(0, 0);
      const pTarget = lab.toScreen(dx, 0);
      const pX = lab.toScreen(curX, 0);
      const boxW = clamp(58 + m * 2.6, 62, 82);
      const boxH = clamp(48 + m * 2.1, 50, 70);

      if (dx > 0) {
        ctx.save();
        const sweepG = ctx.createLinearGradient(p0.x, floorY - boxH, pX.x, floorY);
        sweepG.addColorStop(0, rgbaFromHex('#10b981', dark ? 0.06 : 0.08));
        sweepG.addColorStop(1, rgbaFromHex('#10b981', dark ? 0.24 : 0.20));
        ctx.fillStyle = sweepG;
        ctx.fillRect(p0.x, floorY - boxH, Math.max(0, pX.x - p0.x), boxH);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.72);
        ctx.lineWidth = 1.6;
        rrect(ctx, p0.x - boxW * 0.5, floorY - boxH, boxW, boxH, 6);
        ctx.stroke();
        // Finish photogate flag at target Δx
        ctx.strokeStyle = rgbaFromHex('#10b981', 0.75);
        ctx.beginPath();
        ctx.moveTo(pTarget.x, floorY);
        ctx.lineTo(pTarget.x, floorY - boxH - 16);
        ctx.stroke();
        ctx.setLineDash([]);
        drawStatusLED(ctx, pTarget.x, floorY - boxH - 18, 3.5, curX >= dx - 0.05 ? '#10b981' : '#64748b', curX >= dx - 0.05, dark);
        ctx.restore();
      } else {
        // Rigid mechanical bumper wall showing F > 0 with Δx = 0 -> W = 0 J
        drawMetalRect(ctx, p0.x + boxW * 0.5 + 2, floorY - boxH - 8, 12, boxH + 8, { tone: 'dark', radius: 3 });
      }

      drawContactShadow(ctx, pX.x, floorY + 1, boxW * 0.58, 5, 0.38);
      studioArt.weightCart(ctx,pX.x,floorY,boxW,boxH,m,pX.x-p0.x);
      const hookX = pX.x + boxW * 0.5;
      const hookY = floorY - boxH * 0.5;
      drawBrassPin(ctx, hookX, hookY, 4.5, 'brass');

      const dynLen = 46 + F * 0.9;
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hookX + 4, hookY);
      const coils = 7;
      for (let i = 1; i <= coils; i++) {
        const cx = hookX + 4 + ((dynLen - 18) * i) / coils;
        const cy = hookY + (i % 2 === 0 ? -5 : 5);
        ctx.lineTo(cx, cy);
      }
      ctx.lineTo(hookX + dynLen - 10, hookY);
      ctx.stroke();
      ctx.restore();
      const boardW2 = bBR.x - bTL.x;
      const narrowWork = boardW2 < 420;
      const mW = narrowWork ? 82 : 104, mH = narrowWork ? 44 : 54;
      const barX = bTL.x + (narrowWork ? 10 : 18), barY = bTL.y + (narrowWork ? 14 : 20);
      const barW = narrowWork ? Math.max(108, boardW2 - mW * 2 - 34) : 158;

      drawArrowPx(ctx, hookX + dynLen - 10, hookY, hookX + dynLen + 26, hookY, '#f59e0b', 3.4, 9, { outline: true });
      drawPill(ctx, hookX + dynLen * 0.5 + 10, Math.max(bTL.y + mH + 26, hookY - 22), `F = ${F} N`, '#f59e0b', dark, { fontSize: 9.8, height: 18, mono: true });

      if (curV > 0.15) {
        drawArrowPx(ctx, pX.x, floorY - boxH - 12, pX.x + Math.min(64, curV * 4.5), floorY - boxH - 12, '#38bdf8', 2.8, 7.5, { outline: true });
      }

      if (dx > 0) {
        drawDimBracket(ctx, p0.x, floorY + 28, pTarget.x, floorY + 28, `Δx = ${dx} m`, '#38bdf8', dark);
      }

      drawDigitalMeter(ctx, bBR.x - mW * 2 - (narrowWork ? 16 : 22), bTL.y + 14, mW, mH, {
        title: narrowWork ? 'İŞ (W)' : 'YAPILAN İŞ W', value: fmt(curW, 0), unit: 'J', accent: '#10b981', dark, radius: 8
      });
      drawDigitalMeter(ctx, bBR.x - mW - (narrowWork ? 10 : 14), bTL.y + 14, mW, mH, {
        title: narrowWork ? 'SÜRAT v' : 'ANLIK SÜRAT v', value: fmt(curV, 2), unit: 'm/s', accent: '#38bdf8', dark, radius: 8
      });

      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.75)' : 'rgba(241,245,249,0.9)';
      rrect(ctx, barX, barY, barW, 38, 8);
      ctx.fill();
      ctx.font = `700 ${narrowWork ? '8.5' : '9.5'}px ${FONT_UI}`;
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'left';
      ctx.fillText(narrowWork ? `E_k: ${fmt(curW, 0)} / 500 J` : `Enerji Aktarımı (E_k): ${fmt(curW, 0)} / 500 J`, barX + 8, barY + 14, barW - 14);
      ctx.fillStyle = dark ? '#1e293b' : '#e2e8f0';
      rrect(ctx, barX + 9, barY + 21, barW - 18, 9, 4);
      ctx.fill();
      const frac = clamp(curW / 500, 0, 1);
      if (frac > 0) {
        ctx.fillStyle = '#10b981';
        rrect(ctx, barX + 9, barY + 21, (barW - 18) * frac, 9, 4);
        ctx.fill();
      }
      ctx.restore();

      lab.registerHandle('block_dx', dx, 0.7, (wx) => {
        st.distM = clamp(Math.round(wx), 0, 10);
        st.simX = st.distM;
        st.simV = Math.sqrt((2 * F * st.distM) / m);
        st.finished = true;
        st.syncUI?.();
      }, { color: '#10b981', radius: 14, hint: 'Bloğu sürükleyerek yer değiştirmeyi (Δx) değiştir' });

      drawStagePill(lab, 'bottom', `Kinetik Enerji: ${fmt(W, 0)} J · Son Sürat: ${fmt(vFinal, 2)} m/s`, '#38bdf8', dark, { fontSize: 9.6, height: 20, mono: true });
    }
  },

  /* =========================================================================
     FİZ.10.3.2-destek : Ohm Yasası Temel Devre (V = I · R)
     ========================================================================= */
  {
    code: 'FİZ.10.3.2-destek',
    outcomeCode: 'FİZ.10.3.2',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 10.3.2 Destekleme',
    grade: 10,
    theme: 'Elektrik',
    title: 'Ohm Yasası Temel Devre',
    outcome: 'Gerilim, direnç ve akım şiddeti arasındaki doğru ve ters orantı ilişkilerini basit devre üzerinde inceler.',
    context: 'Tek bir güç kaynağı ve ayarlanabilir dirençten oluşan temel elektrik devresinde pil gerilimi ile direnç değiştirilerek ampermetredeki akım şiddetinin nasıl değiştiği doğrudan gözlemlenir.',
    misconception: 'Direnç arttıkça devreden geçen akım da artar veya pil gerilimi dirençle birlikte değişir.',
    boundary: 'Sabit sıcaklıkta omik iletken ve iç direnci ihmal edilen ideal doğru akım kaynağı varsayımı.',
    probe: {
      question: '12 V gerilimli bir pile bağlı direnç 6 Ω’dan 12 Ω’a çıkarılırsa devreden geçen akım şiddeti nasıl değişir?',
      options: ['2 A’dan 4 A’ya çıkar', '2 A’dan 1 A’ya düşer', '2 A olarak sabit kalır', '6 A’dan 12 A’ya çıkar'],
      correct: 1,
      explanation: 'Ohm yasasına göre I = V/R olduğundan V sabitken R iki katına çıktığında akım 2 A’dan 1 A’ya iner.'
    },
    steps: [
      'Tahmin Et: Basit bir devrede pil gerilimi iki katına çıkarılırsa veya direnç üç katına çıkarılırsa devre akımı ve ampul parlaklığı nasıl değişir?',
      'Gözle: Direnci 6 Ω sabit tutup gerilimi 6 V’tan 12 V’a çıkar; ardından gerilimi 12 V sabit tutup direnci 4 Ω’dan 12 Ω’a getirerek akım ve parlaklık değişimini kaydet.',
      'Açıkla: Ohm yasasına göre akımın gerilimle doğru, dirençle ters orantılı değiştiğini ve elektriksel gücün ampul parlaklığını nasıl belirlediğini açıkla.'
    ],
    legend: [
      { color: '#f59e0b', label: 'Pil Gerilimi (V)' },
      { color: '#38bdf8', label: 'Devre Akımı (I)' }
    ],
    controls: [
      { id: 'volt', label: 'Pil gerilimi', unit: 'V', min: 2, max: 24, step: 2, default: 12 },
      { id: 'res', label: 'Direnç', unit: 'Ω', min: 2, max: 24, step: 2, default: 6 }
    ],
    presets: [
      { label: 'Temel Devre', values: { volt: 12, res: 6 } },
      { label: 'Yüksek Akım', values: { volt: 24, res: 4 } },
      { label: 'Yüksek Direnç', values: { volt: 12, res: 24 } }
    ],
    init(st) {
      st.volt = st.volt ?? 12;
      st.res = st.res ?? 6;
      st.t = 0;
    },
    update() {},
    measure(st) {
      const V = clamp(Number(st.volt) || 12, 2, 24);
      const R = clamp(Number(st.res) || 6, 2, 24);
      const I = V / R;
      const P = V * I;
      return {
        metrics: [
          { label: 'Akım Şiddeti (I)', value: fmt(I, 2), unit: 'A', accent: 'cyan' },
          { label: 'Pil Gerilimi (V)', value: fmt(V, 1), unit: 'V', accent: 'amber' },
          { label: 'Elektriksel Güç (P)', value: fmt(P, 1), unit: 'W', accent: 'emerald' }
        ],
        plot: {
          title: 'Akım – Gerilim Doğrusu',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0, xMax: 24, yMin: 0, yMax: 12,
          curve: Array.from({ length: 13 }, (_, i) => ({ x: i * 2, y: (i * 2) / R })),
          point: { x: V, y: I }
        },
        headers: ['V (V)', 'R (Ω)', 'I (A)', 'P (W)'],
        row: [fmt(V, 0), fmt(R, 0), fmt(I, 2), fmt(P, 1)]
      };
    },
    render2D(lab, st) {
      const { ctx } = lab;
      const dark = Boolean(lab.isDark);
      const V = clamp(Number(st.volt) || 12, 2, 24);
      const R = clamp(Number(st.res) || 6, 2, 24);
      const I = V / R;
      const P = V * I;
      const t = st.t || 0;

      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const bTL = lab.toScreen(-6.9, 3.45);
      const bBR = lab.toScreen(6.9, -3.45);
      drawStudioBoard(ctx, bTL.x, bTL.y, bBR.x - bTL.x, bBR.y - bTL.y, dark, {
        radius: 13, accent: '#0ea5e9', gridStep: 24, bolts: true, bezel: 4
      });

      // Circuit loop world coordinates (left-center bay, leaving right bay for digital meters)
      const xL = -4.9, xR = 2.1, yT = 1.95, yB = -1.95;
      const pLT = lab.toScreen(xL, yT);
      const pRT = lab.toScreen(xR, yT);
      const pRB = lab.toScreen(xR, yB);
      const pLB = lab.toScreen(xL, yB);
      const midX = (xL + xR) * 0.5;
      const midY = (yT + yB) * 0.5;

      // Unified studio components: left battery, top resistor, right analog ammeter, bottom E27 bulb
      const rBulb = 0.44;
      const sockTerm = rBulb * 0.82;
      const wireHot = '#ef4444';
      const wireRet = dark ? '#38bdf8' : '#0284c7';
      drawWirePath(lab, [[xL, midY + 0.72], [xL, yT], [midX - 1.15, yT]], wireHot, 3.4);
      drawWirePath(lab, [[midX + 1.15, yT], [xR, yT], [xR, midY + 0.68]], wireHot, 3.4);
      drawWirePath(lab, [[xR, midY - 0.68], [xR, yB], [midX + sockTerm, yB]], wireRet, 3.4);
      drawWirePath(lab, [[midX - sockTerm, yB], [xL, yB], [xL, midY - 0.72]], wireRet, 3.4);

      // Corner brass binding pins
      drawBrassPin(ctx, pLT.x, pLT.y, 4.2, 'red');
      drawBrassPin(ctx, pRT.x, pRT.y, 4.2, 'red');
      drawBrassPin(ctx, pRB.x, pRB.y, 4.2, 'cyan');
      drawBrassPin(ctx, pLB.x, pLB.y, 4.2, 'cyan');

      // Directional current chevrons
      const chevSpd = clamp(0.4 + I * 0.32, 0.4, 2.8);
      lab.drawCurrentChevrons([[xL, midY + 0.85], [xL, yT], [midX - 1.25, yT]], chevSpd, '#22c55e', t);
      lab.drawCurrentChevrons([[midX + 1.25, yT], [xR, yT], [xR, midY + 0.75]], chevSpd, '#22c55e', t);
      lab.drawCurrentChevrons([[xR, midY - 0.75], [xR, yB], [midX + sockTerm + 0.18, yB]], chevSpd, '#22c55e', t);
      lab.drawCurrentChevrons([[midX - sockTerm - 0.18, yB], [xL, yB], [xL, midY - 0.85]], chevSpd, '#22c55e', t);

      // Unified studio battery on left edge
      lab.drawBattery(xL, midY, { voltage: V, label: `${V} V`, halfH: 0.72 });

      // Unified 4-band IEC axial ceramic resistor on top edge
      drawResistorSymbol(lab, midX - 1.15, yT, midX + 1.15, yT, '', {
        color: '#a855f7', ohmVal: R, peaks: 6, ampPx: 9.5
      });
      const pRes = lab.toScreen(midX, yT);
      drawPill(ctx, pRes.x, pRes.y - 24, `Direnç: ${R} Ω`, '#a855f7', dark, { fontSize: 9.8, height: 19, padX: 8, mono: true });

      // Unified studio analog ammeter on right edge
      const narrowCirc = (bBR.x - bTL.x) < 430;
      lab.drawAnalogGauge(xR, midY, narrowCirc ? 0.50 : 0.68, I, 12, 'Ampermetre', 'A', '#22c55e', false);

      // Unified E27 incandescent lamp wired strictly to its left & right brass socket posts on bottom wire
      const glowFrac = clamp(I / 6, 0.08, 1.0);
      lab.drawIncandescentBulb(midX, yB + rBulb * 1.42, rBulb, glowFrac, { label: `Lamba · ${fmt(P, 1)} W` });

      // Animated luminous charge-carrier spheres orbiting the circuit
      const loopPts = [pLT, pRT, pRB, pLB];
      const segLens = [
        Math.hypot(pRT.x - pLT.x, pRT.y - pLT.y),
        Math.hypot(pRB.x - pRT.x, pRB.y - pRT.y),
        Math.hypot(pLB.x - pRB.x, pLB.y - pRB.y),
        Math.hypot(pLT.x - pLB.x, pLT.y - pLB.y)
      ];
      const perim = segLens.reduce((a, b) => a + b, 0);
      const count = 10;
      const speedPx = clamp(24 + I * 26, 26, 220);
      for (let k = 0; k < count; k++) {
        let d = ((k / count) * perim + t * speedPx) % perim;
        let sx = pLT.x, sy = pLT.y;
        for (let s = 0; s < 4; s++) {
          if (d <= segLens[s]) {
            const u = d / segLens[s];
            const a = loopPts[s], b = loopPts[(s + 1) % 4];
            sx = a.x + (b.x - a.x) * u;
            sy = a.y + (b.y - a.y) * u;
            break;
          }
          d -= segLens[s];
        }
        const pBatC = lab.toScreen(xL, midY);
        if (Math.abs(sx - pBatC.x) < 18 && Math.abs(sy - pBatC.y) < 36) continue;
        drawShadedSphere(ctx, sx, sy, 3.8, '#38bdf8', { glow: 0.45 });
      }

      // Right instrument rack: 3 recessed backlit digital meters
      const mW = narrowCirc ? 88 : 122, mH = narrowCirc ? 46 : 58;
      const mStep = narrowCirc ? 52 : 68;
      const mX = bBR.x - mW - (narrowCirc ? 8 : 14);
      const mY0 = bTL.y + (narrowCirc ? 14 : 22);
      drawDigitalMeter(ctx, mX, mY0, mW, mH, {
        title: narrowCirc ? 'AKIM I' : 'AKIM ŞİDDETİ I', value: fmt(I, 2), unit: 'A', accent: '#38bdf8', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, mY0 + mStep, mW, mH, {
        title: 'GERİLİM V', value: fmt(V, 1), unit: 'V', accent: '#f59e0b', dark, radius: 9
      });
      drawDigitalMeter(ctx, mX, mY0 + mStep * 2, mW, mH, {
        title: narrowCirc ? 'GÜÇ P' : 'ELEKTRİK GÜCÜ P', value: fmt(P, 1), unit: 'W', accent: '#10b981', dark, radius: 9
      });

      lab.registerScrubHandle('volt_drag', xL, midY, (_dx, dy, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : V;
        st.volt = clamp(Math.round((base - dy * 0.15) / 2) * 2, 2, 24);
        st.syncUI?.();
      }, { color: '#f59e0b', radius: 18, axis: 'y', hint: '⇅ Pil gerilimini (V) sürükle', getValue: () => V });

      drawStagePill(lab, 'top', `Gerilim ${V} V · Direnç ${R} Ω · Akım ${fmt(I, 2)} A`, '#38bdf8', dark, { fontSize: 10, height: 21, mono: true });
      drawStagePill(lab, 'bottom', `Güç ${fmt(P, 1)} W · Gerilim artınca akım yükselir`, '#10b981', dark, { fontSize: 9.5, height: 20, mono: true });
    }
  }
];


export function cyclistTime(st) {
  return clamp(st.animT ?? st.timeS ?? 5, 0, 10);
}
