/**
 * TYMM Fizik Laboratuvarı — 10. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.10.1.1-destek : Günlük Hayattan Adım Adım Hareket Grafiği Okuma
 *  - FİZ.10.3.4-destek : Temel Seri ve Paralel Devre (Rehberli Veri Tablosu)
 *  - FİZ.10.4.2-destek : Milimetrik Kâğıtta Dalga Boyu ve Genlik Ölçümü
 */
import { clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawResistorSymbol,
  drawStatusLED,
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

function drawBicycle(ctx, cx, groundY, scale, wheelAngle, dark) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);

  const wr = 8.8;
  const rearX = -12.5;
  const frontX = 12.5;
  const wy = -wr;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0.8, 22, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spoked wheels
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
    ctx.strokeStyle = dark ? 'rgba(203,213,225,0.68)' : 'rgba(71,85,105,0.65)';
    ctx.lineWidth = 0.75;
    for (let s = 0; s < 6; s++) {
      const a = wheelAngle + (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * (wr - 1.7), wy + Math.sin(a) * (wr - 1.7));
      ctx.stroke();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(wx, wy, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diamond bicycle frame
  const bbX = -2;
  const bbY = -8.5;
  const seatX = -6.2;
  const seatY = -19.5;
  const headX = 7.4;
  const headY = -19.8;
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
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

  // Cyclist silhouette (legs, torso, arms, head & amber helmet)
  ctx.strokeStyle = dark ? '#38bdf8' : '#0369a1';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(seatX, seatY - 2.5);
  ctx.lineTo(bbX + Math.cos(wheelAngle) * 3.4 + 2.4, bbY - 5.2);
  ctx.lineTo(bbX + Math.cos(wheelAngle) * 3.2, bbY + Math.sin(wheelAngle) * 3.2);
  ctx.stroke();

  const shX = 3.2;
  const shY = -30.5;
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(seatX + 0.5, seatY - 3.2);
  ctx.lineTo(shX, shY);
  ctx.stroke();

  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(shX, shY + 0.6);
  ctx.lineTo(headX + 4.4, headY - 2.9);
  ctx.stroke();

  // Head + aerodynamic helmet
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

function solveSimpleCircuit(mode, cells, r1, r2) {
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
    title: 'Günlük Hayattan Adım Adım Hareket Grafiği Okuma',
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
      'Gözlem anını t = 2, 4, 6 ve 8 s’ye getirip grafikteki noktanın sağdaki tablo satırıyla eşleştiğini izleyin.',
      'Başlangıç konumunu x₀ = 15 m yapın; doğrunun yukarı kaydığını ama eğiminin (hızın) değişmediğini fark edin.',
      'Hızı 4 m/s’den 10 m/s’ye çıkarıp eğim üçgeninin nasıl dikleştiğini inceleyin.'
    ],
    misconception: 'x–t grafiğinin yokuş yukarı bir yol olduğunu sanmak veya hızı bulurken x₀ değerini çıkarmadan doğrudan x/t bölmek.',
    boundary: 'Tek yönde sabit hızlı doğrusal hareket (a = 0) için 0–10 s aralığı modellenir.',
    legend: [
      { color: '#0ea5e9', label: 'Konum doğrusu x(t)' },
      { color: '#22c55e', label: 'Yer değiştirme (Δx)' },
      { color: '#f59e0b', label: 'Geçen süre (Δt)' }
    ],
    controls: [
      { id: 'speed', label: 'Sabit hız (v)', min: 2, max: 12, step: 1, default: 6, unit: 'm/s' },
      { id: 'x0', label: 'Başlangıç durağı (x₀)', min: 0, max: 20, step: 5, default: 10, unit: 'm' },
      { id: 'timeS', label: 'Okunan saniye (t)', min: 0, max: 10, step: 1, default: 5, unit: 's' }
    ],
    presets: [
      { label: 'Yürüyüş (v=2 m/s)', values: { speed: 2, x0: 0, timeS: 6 } },
      { label: 'Bisiklet (10 m’den)', values: { speed: 6, x0: 10, timeS: 5 } },
      { label: 'Koşu (v=8 m/s)', values: { speed: 8, x0: 0, timeS: 4 } },
      { label: 'Scooter (v=10 m/s)', values: { speed: 10, x0: 20, timeS: 6 } }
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
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const v = clamp(st.speed ?? 6, 2, 12);
      const x0 = clamp(st.x0 ?? 10, 0, 20);
      const timeS = clamp(st.timeS ?? 5, 0, 10);
      const dx = v * timeS;
      const xCur = x0 + dx;
      const curveFn = (t) => x0 + v * t;
      const b = sampleBounds(curveFn, 0, 10, [0, xCur]);
      return {
        metrics: [
          { label: 'Konum x(t)', value: fmt(xCur, 0), unit: 'm' },
          { label: 'Yer Değiştirme Δx', value: fmt(dx, 0), unit: 'm' },
          { label: 'Eğim (Δx / Δt)', value: fmt(v, 0), unit: 'm/s' },
          { label: 'Başlangıç x₀', value: fmt(x0, 0), unit: 'm' }
        ],
        headers: ['t (s)', 'x₀ (m)', 'Δx = v·t (m)', 'x(t) (m)', 'Eğim v (m/s)'],
        row: [fmt(timeS, 0), fmt(x0, 0), fmt(dx, 0), fmt(xCur, 0), fmt(v, 0)],
        note: timeS === 0
          ? `t = 0 anında grafik dikey ekseni x₀ = ${fmt(x0, 0)} m noktasında keser.`
          : `Okuma: t = ${fmt(timeS, 0)} s → x = ${fmt(xCur, 0)} m. Hız: (${fmt(xCur, 0)} − ${fmt(x0, 0)}) / ${fmt(timeS, 0)} = ${fmt(v, 0)} m/s.`,
        plot: {
          title: 'Konum–Zaman (x–t) Grafiği',
          xLabel: 'Zaman t (s)',
          yLabel: 'Konum x (m)',
          xMin: 0,
          xMax: 10,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: `x(t) = ${fmt(x0, 0)} + ${fmt(v, 0)}t`,
          point: { x: timeS, y: curveFn(timeS), label: `(${fmt(timeS, 0)}, ${fmt(xCur, 0)})` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const v = clamp(st.speed ?? 6, 2, 12);
      const x0 = clamp(st.x0 ?? 10, 0, 20);
      const timeS = Math.round(clamp(st.timeS ?? 5, 0, 10));
      const dx = v * timeS;
      const xCur = x0 + dx;
      const maxX = 140;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.016, 7, 13);
      const tw = f.w - pad * 2;
      const roadCardH = clamp(f.h * (compact ? 0.30 : 0.275), 76, 128);
      const cardX = f.x + pad;
      const cardY = f.y + pad;

      drawCard(ctx, cardX, cardY, tw, roadCardH, dark, {
        radius: 11,
        title: `BİSİKLET YOLU · t = ${fmt(timeS, 0)} s ANINDA x = ${fmt(xCur, 0)} m`,
        accent: '#0ea5e9'
      });
      drawStatusLED(ctx, cardX + tw - 15, cardY + 13, 3.1, '#0ea5e9', true, dark);

      const rx = cardX + clamp(tw * 0.04, 18, 34);
      const rw = tw - clamp(tw * 0.08, 36, 68);
      const roadH = compact ? 13 : 16;
      const ry = cardY + roadCardH - (compact ? 25 : 31);
      const pxOf = (xm) => rx + clamp(xm / maxX, 0, 1) * rw;

      // Subtle green park strip behind curb
      const stripY = cardY + (compact ? 26 : 30);
      const skyG = ctx.createLinearGradient(rx, stripY, rx, ry);
      skyG.addColorStop(0, dark ? 'rgba(14,165,233,0.08)' : 'rgba(186,230,253,0.34)');
      skyG.addColorStop(1, dark ? 'rgba(34,197,94,0.12)' : 'rgba(187,247,208,0.42)');
      ctx.fillStyle = skyG;
      rrect(ctx, rx - 4, stripY, rw + 8, ry - stripY, 6);
      ctx.fill();

      // Curb ledge
      ctx.fillStyle = dark ? '#475569' : '#94a3b8';
      ctx.fillRect(rx - 4, ry - 3, rw + 8, 3);

      // Paved asphalt bike lane
      const roadG = ctx.createLinearGradient(0, ry, 0, ry + roadH);
      roadG.addColorStop(0, dark ? '#1e293b' : '#475569');
      roadG.addColorStop(1, dark ? '#0f172a' : '#334155');
      ctx.fillStyle = roadG;
      rrect(ctx, rx - 4, ry, rw + 8, roadH, 4);
      ctx.fill();

      // Dashed white lane centerline
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(248,250,252,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx, ry + roadH * 0.5);
      ctx.lineTo(rx + rw, ry + roadH * 0.5);
      ctx.stroke();
      ctx.restore();

      // Green displacement ribbon x0 -> xCur
      const x0Px = pxOf(x0);
      const xCurPx = pxOf(xCur);
      if (dx > 0) {
        const ribG = ctx.createLinearGradient(x0Px, 0, xCurPx, 0);
        ribG.addColorStop(0, 'rgba(34,197,94,0.58)');
        ribG.addColorStop(1, 'rgba(16,185,129,0.92)');
        ctx.fillStyle = ribG;
        rrect(ctx, x0Px, ry + 3, Math.max(4, xCurPx - x0Px), roadH - 6, 3);
        ctx.fill();
        if (xCurPx - x0Px > 46) {
          richText(ctx, `Δx = +${dx} m`, (x0Px + xCurPx) * 0.5, ry + roadH * 0.5 + 0.3, `700 ${compact ? 7.2 : 8.3}px ${FONT_MONO}`, '#052e16');
        }
      }

      // Milestone ruler ticks every 20 m (sub-ticks 10 m)
      for (let xm = 0; xm <= maxX; xm += 10) {
        const px = pxOf(xm);
        const major = xm % 20 === 0;
        ctx.strokeStyle = dark ? (major ? '#cbd5e1' : 'rgba(148,163,184,0.4)') : (major ? '#334155' : 'rgba(71,85,105,0.4)');
        ctx.lineWidth = major ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(px, ry + roadH);
        ctx.lineTo(px, ry + roadH + (major ? 4.5 : 2.5));
        ctx.stroke();
        if (major) {
          richText(ctx, `${xm} m`, px, ry + roadH + (compact ? 11 : 13), `600 ${compact ? 7.3 : 8.6}px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155');
        }
      }

      // Milestone signpost flag at x0
      const flagH = compact ? 24 : 32;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0Px, ry);
      ctx.lineTo(x0Px, ry - flagH);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      rrect(ctx, x0Px, ry - flagH, 30, 12, 2.5);
      ctx.fill();
      richText(ctx, `x₀=${x0}`, x0Px + 15, ry - flagH + 6, `800 7.1px ${FONT_MONO}`, '#0f172a');

      // Subtle finish pin at x(t)
      if (dx > 0) {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xCurPx, ry);
        ctx.lineTo(xCurPx, ry - 10);
        ctx.stroke();
      }

      // Detailed geometric bicycle with spoked wheel angle coupled to displacement xCur
      const bikeScale = compact ? 0.80 : 1.04;
      const wheelAngle = xCur * 0.45 + (st.t || 0) * 0.12;
      drawBicycle(ctx, clamp(xCurPx, rx + 14, rx + rw - 14), ry + 1, bikeScale, wheelAngle, dark);

      drawPill(
        ctx,
        clamp(xCurPx, rx + 42, rx + rw - 42),
        Math.max(stripY + 9, ry - 44 * bikeScale - 6),
        `x(${timeS}) = ${xCur} m`,
        '#0ea5e9',
        dark,
        { fontSize: compact ? 7.9 : 9.1, height: compact ? 16 : 18, padX: 7, mono: true }
      );

      // Bottom left: Fine-gridded guided x-t graph with slope triangle
      const bTop = cardY + roadCardH + pad;
      const bH = f.y + f.h - bTop - pad;
      const leftW = (tw - pad) * 0.635;
      const rightW = tw - pad - leftW;

      drawCard(ctx, cardX, bTop, leftW, bH, dark, {
        radius: 11,
        title: 'REHBERLİ x–t GRAFİĞİ (EĞİM ÜÇGENİ)',
        accent: '#22c55e'
      });

      const gx0 = cardX + (compact ? 34 : 44);
      const gyTop = bTop + (compact ? 29 : 34);
      const gy0 = bTop + bH - (compact ? 26 : 33);
      const gw = Math.max(80, leftW - (compact ? 48 : 64));
      const gh = Math.max(60, gy0 - gyTop);
      const sx = (tv) => gx0 + (tv / 10) * gw;
      const sy = (xm) => gy0 - (xm / maxX) * gh;

      // Clipped plot canvas backdrop
      ctx.save();
      rrect(ctx, gx0, gyTop, gw, gh, 5);
      ctx.fillStyle = dark ? 'rgba(6,14,26,0.68)' : 'rgba(255,255,255,0.88)';
      ctx.fill();
      ctx.clip();

      // Vertical grid (1 s minor, 2 s major)
      for (let tv = 0; tv <= 10; tv += 1) {
        const major = tv % 2 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.20)' : 'rgba(148,163,184,0.08)')
          : (major ? 'rgba(14,165,233,0.20)' : 'rgba(14,165,233,0.09)');
        ctx.lineWidth = major ? 1.0 : 0.65;
        ctx.beginPath();
        ctx.moveTo(sx(tv), gyTop);
        ctx.lineTo(sx(tv), gy0);
        ctx.stroke();
      }
      // Horizontal grid (10 m minor, 20 m major)
      for (let xm = 0; xm <= maxX; xm += 10) {
        const major = xm % 20 === 0;
        ctx.strokeStyle = dark
          ? (major ? 'rgba(56,189,248,0.20)' : 'rgba(148,163,184,0.08)')
          : (major ? 'rgba(14,165,233,0.20)' : 'rgba(14,165,233,0.09)');
        ctx.lineWidth = major ? 1.0 : 0.65;
        ctx.beginPath();
        ctx.moveTo(gx0, sy(xm));
        ctx.lineTo(gx0 + gw, sy(xm));
        ctx.stroke();
      }

      // Shaded slope triangle (0, x0) -> (timeS, x0) -> (timeS, xCur)
      if (timeS > 0) {
        ctx.fillStyle = rgbaFromHex('#22c55e', dark ? 0.16 : 0.13);
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(x0));
        ctx.lineTo(sx(timeS), sy(x0));
        ctx.lineTo(sx(timeS), sy(xCur));
        ctx.closePath();
        ctx.fill();

        const sq = Math.min(8, (sx(timeS) - sx(0)) * 0.25, (sy(x0) - sy(xCur)) * 0.25);
        if (sq >= 3.5) {
          ctx.strokeStyle = rgbaFromHex('#22c55e', 0.72);
          ctx.lineWidth = 1.1;
          ctx.strokeRect(sx(timeS) - sq, sy(x0) - sq, sq, sq);
        }

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(x0));
        ctx.lineTo(sx(timeS), sy(x0));
        ctx.stroke();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(sx(timeS), sy(x0));
        ctx.lineTo(sx(timeS), sy(xCur));
        ctx.stroke();

        richText(
          ctx,
          `Δt = ${timeS} s`,
          clamp(sx(timeS * 0.5), gx0 + 26, gx0 + gw - 26),
          clamp(sy(x0) + 10, gyTop + 10, gy0 - 8),
          `700 ${compact ? 7.6 : 8.8}px ${FONT_MONO}`,
          toneColor('#f59e0b', dark)
        );
        const dxAlignRight = sx(timeS) > gx0 + gw - 58;
        richText(
          ctx,
          `Δx = ${dx} m`,
          sx(timeS) + (dxAlignRight ? -6 : 6),
          clamp(sy((x0 + xCur) * 0.5), gyTop + 12, gy0 - 14),
          `700 ${compact ? 7.6 : 8.8}px ${FONT_MONO}`,
          toneColor('#22c55e', dark),
          dxAlignRight ? 'right' : 'left'
        );
      }

      // Main linear trajectory x(t)
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(x0));
      ctx.lineTo(sx(10), sy(x0 + v * 10));
      ctx.stroke();

      // Table reference markers along line (0, 2, 4, 6, 8, 10)
      for (let tv = 0; tv <= 10; tv += 2) {
        ctx.fillStyle = dark ? '#0b1526' : '#ffffff';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx(tv), sy(x0 + v * tv), 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Directional dashed guide arrows: t (x-axis) ↑ curve ← x (y-axis)
      ctx.save();
      ctx.setLineDash([4.5, 3.5]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx(timeS), gy0);
      ctx.lineTo(sx(timeS), sy(xCur));
      ctx.lineTo(gx0, sy(xCur));
      ctx.stroke();
      ctx.restore();
      if (gy0 - sy(xCur) > 18) {
        const my = (gy0 + sy(xCur)) * 0.5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(sx(timeS), my - 4);
        ctx.lineTo(sx(timeS) - 3.2, my + 2.5);
        ctx.lineTo(sx(timeS) + 3.2, my + 2.5);
        ctx.closePath();
        ctx.fill();
      }
      if (sx(timeS) - gx0 > 18) {
        const mx = (gx0 + sx(timeS)) * 0.5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(mx - 4, sy(xCur));
        ctx.lineTo(mx + 2.5, sy(xCur) - 3.2);
        ctx.lineTo(mx + 2.5, sy(xCur) + 3.2);
        ctx.closePath();
        ctx.fill();
      }

      // Slope pill badge pinned safely in top-left inside plot
      drawPill(
        ctx,
        gx0 + (compact ? 58 : 74),
        gyTop + 13,
        `eğim = v = ${v} m/s`,
        '#22c55e',
        dark,
        { fontSize: compact ? 7.6 : 8.7, height: 17, padX: 7, mono: true }
      );

      // Active reading dot + y-intercept pin
      drawBrassPin(ctx, sx(0), sy(x0), 3.4, 'brass');
      drawBrassPin(ctx, sx(timeS), sy(xCur), 4.6, 'red');
      ctx.restore();

      // Arrowed axes frame
      const axCol = dark ? '#cbd5e1' : '#334155';
      drawArrowPx(ctx, gx0, gy0, gx0, gyTop - 3, axCol, 1.6, 5.5, { outline: false });
      drawArrowPx(ctx, gx0, gy0, gx0 + gw + 3, gy0, axCol, 1.6, 5.5, { outline: false });
      richText(ctx, 'x (m)', gx0 + 18, gyTop - 7, `700 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, axCol);
      richText(ctx, 't (s)', gx0 + gw - 8, gy0 + (compact ? 17 : 21), `700 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, axCol, 'right');

      const tickFont = `600 ${compact ? 7.4 : 8.5}px ${FONT_MONO}`;
      const tickCol = dark ? '#94a3b8' : '#475569';
      for (let tv = 0; tv <= 10; tv += 2) {
        richText(ctx, `${tv}`, sx(tv), gy0 + 9.5, tickFont, tv === timeS ? '#ef4444' : tickCol);
      }
      if (timeS % 2 === 1) {
        richText(ctx, `${timeS}`, sx(timeS), gy0 + 9.5, `800 ${compact ? 7.4 : 8.5}px ${FONT_MONO}`, '#ef4444');
      }
      for (let xm = 0; xm <= maxX; xm += compact ? 40 : 20) {
        richText(ctx, `${xm}`, gx0 - 6, sy(xm), tickFont, tickCol, 'right');
      }

      // Bottom right: Live sorted data table (always includes & highlights active odd timeS!)
      const tabX = cardX + leftW + pad;
      drawCard(ctx, tabX, bTop, rightW, bH, dark, {
        radius: 11,
        title: 'CANLI VERİ TABLOSU',
        accent: '#f59e0b'
      });

      const baseRows = [0, 2, 4, 6, 8, 10];
      const rows = baseRows.includes(timeS)
        ? baseRows
        : [...baseRows, timeS].sort((a, b) => a - b);

      const hy = bTop + (compact ? 30 : 35);
      const meterH = compact ? 34 : 42;
      const bodyTop = hy + 11;
      const bodyBot = bTop + bH - meterH - 12;
      const rH = Math.max(12, (bodyBot - bodyTop) / rows.length);
      const colT = tabX + rightW * 0.21;
      const colX = tabX + rightW * 0.52;
      const colDx = tabX + rightW * 0.82;

      richText(ctx, 't (s)', colT, hy, `700 ${compact ? 7.8 : 9.0}px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      richText(ctx, 'x (m)', colX, hy, `700 ${compact ? 7.8 : 9.0}px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      richText(ctx, 'Δx (m)', colDx, hy, `700 ${compact ? 7.8 : 9.0}px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');

      rows.forEach((tv, i) => {
        const yy = bodyTop + (i + 0.5) * rH;
        const hit = tv === timeS;
        if (hit) {
          ctx.fillStyle = rgbaFromHex('#0ea5e9', dark ? 0.30 : 0.20);
          ctx.strokeStyle = '#0ea5e9';
          ctx.lineWidth = 1.4;
          rrect(ctx, tabX + 8, yy - rH * 0.44, rightW - 16, rH * 0.88, 5);
          ctx.fill();
          ctx.stroke();
        } else if (i % 2 === 1) {
          ctx.fillStyle = dark ? 'rgba(30,41,59,0.34)' : 'rgba(226,232,240,0.38)';
          rrect(ctx, tabX + 8, yy - rH * 0.44, rightW - 16, rH * 0.88, 4);
          ctx.fill();
        }
        const rf = `${hit ? '800' : '600'} ${compact ? 7.8 : 9.4}px ${FONT_MONO}`;
        richText(ctx, `${tv}`, colT, yy, rf, hit ? toneColor('#0ea5e9', dark) : (dark ? '#f1f5f9' : '#0f172a'));
        richText(ctx, `${x0 + v * tv}`, colX, yy, rf, dark ? '#f8fafc' : '#0f172a');
        richText(ctx, `+${v * tv}`, colDx, yy, rf, hit ? toneColor('#22c55e', dark) : (dark ? '#cbd5e1' : '#334155'));
      });

      drawDigitalMeter(ctx, tabX + 8, bTop + bH - meterH - 7, rightW - 16, meterH, {
        title: 'HESAP: x = x₀ + v · t',
        value: `${x0}+${v}·${timeS}=${xCur}`,
        unit: 'm',
        accent: '#0ea5e9',
        dark,
        radius: 6
      });

      drawCornerRivets(ctx, f);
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
    title: 'Temel Seri ve Paralel Devre (Rehberli Veri Tablosu)',
    formula: 'Seri: R_eş = R₁+R₂ ,  Paralel: 1/R_eş = 1/R₁+1/R₂ ,  V = I·R_eş',
    skill: 'FBAB10 • Sade Seri ve Paralel Devrede Akım–Gerilim Paylaşımını Ayırt Etme',
    outcome: 'Karışık bağlantı ve ters pil olmadan yalnızca iki dirençli sade seri veya paralel devrelerde eşdeğer direnç, akım ve gerilim kurallarını karşılaştırır.',
    context: 'Devre çözümüne başlamadan önce “Seride akım aynı, paralelde gerilim aynı” temel ilkesini ve düz seri bağlı pillerin gerilimlerinin doğrudan toplandığını netleştirir.',
    guide: [
      'Düz seri bağlı özdeş pillerde toplam gerilim doğrudan toplanır: V_top = N × 6 V.',
      'Seri bağlantıda elektrik akımının gideceği tek yol vardır (I₁ = I₂ = I_ana); pil gerilimi dirençlerle paylaşılır (V₁ + V₂ = V_top).',
      'Paralel bağlantıda iki direnç de aynı pil uçlarına bağlıdır (V₁ = V₂ = V_top); ana kol akımı kollara ayrılır (I₁ + I₂ = I_ana).'
    ],
    steps: [
      'Önce “Sade Seri” seçiliyken I₁, I₂ ve I_ana değerlerinin eşit, V₁ + V₂ toplamının ise pile eşit olduğunu doğrulayın.',
      'Şimdi “Sade Paralel”e geçin; eşdeğer direncin en küçük dirençten bile küçük olduğunu ve V₁ = V₂ = V_top kaldığını görün.',
      'Pil sayısını 1’den 4’e çıkararak ana kol akımının doğrusal arttığını grafikten okuyun.'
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
      { id: 'cells', label: 'Düz seri pil (6 V)', min: 1, max: 4, step: 1, default: 2, unit: 'adet' },
      { id: 'r1', label: '1. Direnç (R₁)', min: 2, max: 12, step: 1, default: 4, unit: 'Ω' },
      { id: 'r2', label: '2. Direnç (R₂)', min: 2, max: 12, step: 1, default: 6, unit: 'Ω' }
    ],
    presets: [
      { label: 'Seri: 4 Ω + 6 Ω (12 V)', values: { conn: 'series', cells: 2, r1: 4, r2: 6 } },
      { label: 'Paralel: 6 Ω || 6 Ω', values: { conn: 'parallel', cells: 2, r1: 6, r2: 6 } },
      { label: 'Paralel: 4 Ω || 12 Ω', values: { conn: 'parallel', cells: 2, r1: 4, r2: 12 } },
      { label: 'Tek Pil Seri (6 V)', values: { conn: 'series', cells: 1, r1: 3, r2: 3 } }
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
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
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
          ? `Seri kuralı sağlandı: I₁ = I₂ = ${fmt(r.iTot, 2)} A ve V₁ + V₂ = ${fmt(r.v1, 1)} + ${fmt(r.v2, 1)} = ${fmt(r.v, 1)} V.`
          : `Paralel kuralı sağlandı: V₁ = V₂ = ${fmt(r.v, 0)} V ve I₁ + I₂ = ${fmt(r.i1, 2)} + ${fmt(r.i2, 2)} = ${fmt(r.iTot, 2)} A.`,
        plot: {
          title: 'Düz Seri Pil Sayısına Göre Ana Kol Akımı',
          xLabel: '6 V pil sayısı (adet)',
          yLabel: 'Ana kol akımı I (A)',
          xMin: 1,
          xMax: 4,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          seriesLabel: `I = (6N) / ${fmt(r.rEq, 2)} Ω`,
          point: { x: cells, y: curveFn(cells), label: `${fmt(r.iTot, 2)} A` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const conn = st.conn === 'parallel' ? 'parallel' : 'series';
      const cells = Math.round(clamp(st.cells ?? 2, 1, 4));
      const r1 = clamp(st.r1 ?? 4, 2, 12);
      const r2 = clamp(st.r2 ?? 6, 2, 12);
      const r = solveSimpleCircuit(conn, cells, r1, r2);
      const ph = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.017, 8, 14);
      const leftW = (f.w - pad * 3) * 0.63;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      drawCard(ctx, lx, topY, leftW, hBox, dark, {
        radius: 12,
        title: conn === 'series' ? 'SADE SERİ DEVRE TAHTASI (TEK YOL)' : 'SADE PARALEL DEVRE TAHTASI (İKİ KOL)',
        accent: '#0ea5e9'
      });
      drawStatusLED(ctx, lx + leftW - 16, topY + 13, 3.2, '#22c55e', true, dark);

      const bx = lx + 10;
      const by = topY + 28;
      const bw = leftW - 20;
      const bh = hBox - 38;
      drawSafeCircuitBoard(lab, bx, by, bw, bh, dark);

      const toW = (sx, sy) => {
        const p = lab.toWorld(sx, sy);
        return [p.x, p.y];
      };

      const xL = bx + clamp(bw * 0.11, 24, 46);
      const xR = bx + bw - clamp(bw * 0.11, 24, 46);
      const midX = (xL + xR) * 0.5;
      const yTop = by + clamp(bh * 0.24, 34, 62);
      const wireHot = '#ef4444';
      const wireRet = dark ? '#38bdf8' : '#0284c7';
      const wireMid = dark ? '#cbd5e1' : '#334155';

      // Battery dimensions matching drawHorizontalCellBank (− on LEFT, + on RIGHT)
      const cellW = compact ? 27 : 34;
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
        const yBot = by + bh * 0.66;
        const span = xR - xL;
        const rHalf = clamp(span * 0.125, 22, 42);
        const r1Cx = xL + span * 0.30;
        const r2Cx = xL + span * 0.70;
        const r1L = r1Cx - rHalf;
        const r1R = r1Cx + rHalf;
        const r2L = r2Cx - rHalf;
        const r2R = r2Cx + rHalf;

        // Wires: (+) batR → right rail → R₂ → R₁ → left rail → (−) batL (CLOCKWISE)
        drawWirePath(lab, [toW(batR, yTop), toW(xR, yTop), toW(xR, yBot), toW(r2R, yBot)], wireHot, 3.0);
        drawWirePath(lab, [toW(r2L, yBot), toW(r1R, yBot)], wireMid, 3.0);
        drawWirePath(lab, [toW(r1L, yBot), toW(xL, yBot), toW(xL, yTop), toW(batL, yTop)], wireRet, 3.0);

        // Animated conventional current chevrons strictly clockwise (+ → −)
        lab.drawCurrentChevrons([toW(batR + 6, yTop), toW(xR, yTop), toW(xR, yBot), toW(r2R + 4, yBot)], chevMain, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(r2L - 4, yBot), toW(r1R + 4, yBot)], chevMain, '#22c55e', ph);
        lab.drawCurrentChevrons([toW(r1L - 4, yBot), toW(xL, yBot), toW(xL, yTop), toW(batL - 6, yTop)], chevMain, '#22c55e', ph);

        // Zigzag precision resistor symbols
        const [w1L, wyB] = toW(r1L, yBot);
        const [w1R] = toW(r1R, yBot);
        const [w2L] = toW(r2L, yBot);
        const [w2R] = toW(r2R, yBot);
        drawResistorSymbol(lab, w1L, wyB, w1R, wyB, '', { color: '#f59e0b', peaks: 5, ampPx: compact ? 6.5 : 8.5 });
        drawResistorSymbol(lab, w2L, wyB, w2R, wyB, '', { color: '#0ea5e9', peaks: 5, ampPx: compact ? 6.5 : 8.5 });

        drawPill(ctx, r1Cx, yBot - (compact ? 19 : 23), `R₁ = ${fmt(r1, 0)} Ω`, '#f59e0b', dark, { fontSize: compact ? 7.8 : 9.0, height: 17, padX: 6, mono: true });
        drawPill(ctx, r2Cx, yBot - (compact ? 19 : 23), `R₂ = ${fmt(r2, 0)} Ω`, '#0ea5e9', dark, { fontSize: compact ? 7.8 : 9.0, height: 17, padX: 6, mono: true });

        // Parallel voltmeters hooked below each resistor
        const vmDrop = clamp(bh * 0.16, 23, 36);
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

        // Main supply + two parallel branches
        drawWirePath(lab, [toW(batR, yTop), toW(xR, yTop), toW(xR, y2)], wireHot, 3.0);
        drawWirePath(lab, [toW(xL, y2), toW(xL, yTop), toW(batL, yTop)], wireRet, 3.0);
        drawWirePath(lab, [toW(xR, y1), toW(rR, y1)], wireHot, 2.7);
        drawWirePath(lab, [toW(rL, y1), toW(xL, y1)], wireRet, 2.7);
        drawWirePath(lab, [toW(xR, y2), toW(rR, y2)], wireHot, 2.7);
        drawWirePath(lab, [toW(rL, y2), toW(xL, y2)], wireRet, 2.7);

        // Animated conventional current chevrons: (+) top-right → split right-to-left across branches → merge left → (−) top-left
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
        drawResistorSymbol(lab, wrL, wy1, wrR, wy1, '', { color: '#f59e0b', peaks: 5, ampPx: compact ? 6.0 : 8.0 });
        drawResistorSymbol(lab, wrL, wy2, wrR, wy2, '', { color: '#0ea5e9', peaks: 5, ampPx: compact ? 6.0 : 8.0 });

        drawPill(ctx, midX, y1 - (compact ? 15 : 19), `R₁ = ${fmt(r1, 0)} Ω · I₁ = ${fmt(r.i1, 2)} A`, '#f59e0b', dark, { fontSize: compact ? 7.4 : 8.5, height: 16, padX: 6, mono: true });
        drawPill(ctx, midX, y2 - (compact ? 15 : 19), `R₂ = ${fmt(r2, 0)} Ω · I₂ = ${fmt(r.i2, 2)} A`, '#0ea5e9', dark, { fontSize: compact ? 7.4 : 8.5, height: 16, padX: 6, mono: true });

        // Compact voltage readout badges directly beside each branch resistor node
        drawVoltmeterHook(rL - 5, rR + 5, y2, clamp(bh * 0.115, 16, 25), 'V₂', `${fmt(r.v2, 0)} V`, '#0ea5e9');
        richText(ctx, `V₁ = ${fmt(r.v1, 0)} V`, midX, y1 + (compact ? 13 : 16), `700 ${compact ? 7.4 : 8.4}px ${FONT_MONO}`, toneColor('#f59e0b', dark));

        // Branch junction terminals
        drawBrassPin(ctx, xL, yTop, 3.2, 'brass');
        drawBrassPin(ctx, xR, yTop, 3.2, 'brass');
        drawBrassPin(ctx, xL, y1, 4.0, 'red');
        drawBrassPin(ctx, xR, y1, 4.0, 'red');
        drawBrassPin(ctx, xL, y2, 3.2, 'brass');
        drawBrassPin(ctx, xR, y2, 3.2, 'brass');
        drawMeterNode(ctx, xL, (yTop + y1) * 0.5, meterR, 'A', `${fmt(r.iTot, 2)} A`, '#22c55e', dark, 'right');
      }

      // Draw cylindrical battery bank on top rail (− left, + right)
      const bank = drawHorizontalCellBank(ctx, midX, yTop, cells, compact, dark);
      drawBrassPin(ctx, bank.leftX, yTop, 2.8, 'black');
      drawBrassPin(ctx, bank.rightX, yTop, 2.8, 'red');
      drawPill(ctx, midX, yTop - (compact ? 21 : 27), `${cells} × 6 V = ${fmt(r.v, 0)} V (Düz Seri)`, '#ef4444', dark, { fontSize: compact ? 7.8 : 9.1, height: 18, padX: 7, mono: true });

      // Right card: Golden-rule stack + recessed Ohm's law digital meter
      const rx = lx + leftW + pad;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: 'ALTIN KURAL KARTI',
        accent: '#22c55e'
      });

      const cards = conn === 'series'
        ? [
            { t: '1. Eşdeğer Direnç', v: `${fmt(r1, 0)} + ${fmt(r2, 0)} = ${fmt(r.rEq, 1)} Ω`, c: '#f59e0b' },
            { t: '2. Akım (HER YERDE EŞİT)', v: `I₁ = I₂ = ${fmt(r.iTot, 2)} A`, c: '#22c55e' },
            { t: '3. Gerilim (PAYLAŞILIR)', v: `${fmt(r.v1, 1)} + ${fmt(r.v2, 1)} = ${fmt(r.v, 0)} V`, c: '#0ea5e9' }
          ]
        : [
            { t: '1. Eşdeğer Direnç', v: `(${fmt(r1, 0)}·${fmt(r2, 0)})/(${fmt(r1 + r2, 0)}) = ${fmt(r.rEq, 2)} Ω`, c: '#f59e0b' },
            { t: '2. Gerilim (KOLLAR EŞİT)', v: `V₁ = V₂ = ${fmt(r.v, 0)} V`, c: '#0ea5e9' },
            { t: '3. Akım (KOLLARA BÖLÜNÜR)', v: `${fmt(r.i1, 2)} + ${fmt(r.i2, 2)} = ${fmt(r.iTot, 2)} A`, c: '#22c55e' }
          ];

      const mH = compact ? 48 : 58;
      const gapC = compact ? 5 : 9;
      const cH = clamp((hBox - mH - 48 - gapC * 2) / 3, 32, 60);
      cards.forEach((c, i) => {
        const cy = topY + 30 + i * (cH + gapC);
        ctx.fillStyle = rgbaFromHex(c.c, dark ? 0.17 : 0.11);
        ctx.strokeStyle = c.c;
        ctx.lineWidth = 1.4;
        rrect(ctx, rx + 10, cy, rightW - 20, cH, 8);
        ctx.fill();
        ctx.stroke();
        richText(ctx, c.t, rx + 17, cy + cH * 0.33, `700 ${compact ? 8.1 : 9.6}px ${FONT_UI}`, toneColor(c.c, dark), 'left', 'middle', rightW - 34);
        richText(ctx, c.v, rx + 17, cy + cH * 0.72, `700 ${compact ? 8.1 : 9.8}px ${FONT_MONO}`, dark ? '#f8fafc' : '#0f172a', 'left', 'middle', rightW - 34);
      });

      drawDigitalMeter(ctx, rx + 10, topY + hBox - mH - 10, rightW - 20, mH, {
        title: 'OHM YASASI (V = I · R_eş)',
        value: fmt(r.iTot, 2),
        unit: 'A',
        sub: `${fmt(r.v, 0)} V / ${fmt(r.rEq, 2)} Ω · I yönü: ↻ (+→−)`,
        accent: '#22c55e',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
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
    outcome: 'Her büyük karesi 1 cm olan milimetrik kâğıt üzerindeki enine dalgada kareleri sayarak dalga boyunu (λ) ve genliği (A) doğrudan ölçer.',
    context: 'Dalga boyu ve genlik en çok grafikten veya kareli kâğıttan okunurken karıştırılır. Bu sabit ölçekli kâğıtta tepe–tepe ve denge–tepe aralıkları renkli ölçü oklarıyla gösterilir.',
    guide: [
      'Her kalın çizgili büyük kare 1 cm × 1 cm, orta çizgiler 0,5 cm, en ince kılavuzlar 0,2 cm’dir.',
      'Dalga boyu (λ), ardışık iki tepe arası (veya ardışık iki çukur arası) yatay mesafedir.',
      'Genlik (A), tepeden çukura tüm yükseklik DEĞİLDİR; ortadaki denge ekseninden yalnızca bir tepeye olan dikey uzaklıktır.'
    ],
    steps: [
      'Dalga boyunu λ = 4 cm yapıp ilk tepeden (x = 0 cm) ikinci tepeye (x = 4 cm) kadar 4 büyük kare sayın.',
      'Aynı ölçümü iki çukur arasında (x = 2 cm → x = 6 cm) tekrarlayıp yine 4 cm olduğunu doğrulayın.',
      'Genliği A = 2,5 cm’ye çıkarın; tepeden çukura yüksekliğin 5 cm (2A), genliğin ise 2,5 cm (A) olduğunu ve dalga boyunun değişmediğini görün.'
    ],
    misconception: 'Genliği tepeden çukura toplam yükseklik (2A) olarak okumak veya bir tepe ile hemen yanındaki çukur arasındaki mesafeyi (λ/2) dalga boyu sanmak.',
    boundary: 'Kare saymayı kolaylaştırmak için enine sinüs dalgasının t = 0 anlık fotoğrafı (y = A·cos(2πx/λ)) 12 cm × 8 cm ölçekli ızgarada gösterilir.',
    legend: [
      { color: '#0ea5e9', label: 'Dalga boyu (λ: tepe–tepe)' },
      { color: '#22c55e', label: 'Genlik (A: denge–tepe)' },
      { color: '#f59e0b', label: 'Yarım dalga (λ/2: tepe–çukur)' }
    ],
    controls: [
      { id: 'lambdaCm', label: 'Dalga boyu (λ)', min: 2, max: 8, step: 0.5, default: 4, unit: 'cm' },
      { id: 'ampCm', label: 'Genlik (A)', min: 0.5, max: 3.0, step: 0.5, default: 2.0, unit: 'cm' },
      { id: 'freqHz', label: 'Frekans (f)', min: 0.5, max: 4.0, step: 0.5, default: 2.0, unit: 'Hz' }
    ],
    presets: [
      { label: 'Standart (λ=4 cm, A=2 cm)', values: { lambdaCm: 4, ampCm: 2.0, freqHz: 2.0 } },
      { label: 'Kısa Dalga (λ=2 cm)', values: { lambdaCm: 2, ampCm: 1.5, freqHz: 3.0 } },
      { label: 'Uzun Dalga (λ=6 cm)', values: { lambdaCm: 6, ampCm: 2.5, freqHz: 1.5 } },
      { label: 'Büyük Genlik (A=3 cm)', values: { lambdaCm: 4, ampCm: 3.0, freqHz: 2.0 } }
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
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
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
        headers: ['λ (cm)', 'λ/2 (cm)', 'A (cm)', '2A (cm)', 'f (Hz)', 'v = λ·f (cm/s)'],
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
          seriesLabel: `v = λ · ${fmt(freq, 1)} Hz`,
          point: { x: lam, y: curveFn(lam), label: `${fmt(v, 1)} cm/s` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const lam = clamp(st.lambdaCm ?? 4, 2, 8);
      const amp = clamp(st.ampCm ?? 2.0, 0.5, 3.0);
      const freq = clamp(st.freqHz ?? 2.0, 0.5, 4.0);
      const speed = lam * freq;

      const f = beginLabFrame(lab, { accent: dark ? '#0ea5e9' : '#16a34a' });
      // Deep engineering blueprint (dark) / classic warm-ivory olive millimeter sheet (light)
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#05111d' : '#fdfdf2',
        dark ? '#061522' : '#fbfbe9',
        dark ? '#040d17' : '#f4f6dc'
      );

      const compact = f.h < 300 || f.w < 540;
      const cols = 12;
      const ySpanHalf = 4.35; // generous padding so A = 3.0 cm never clips top λ or bottom λ/2 brackets
      const rulerH = compact ? 15 : 20;
      const topPad = (compact ? 29 : 36) + rulerH;
      const botPad = compact ? 30 : 38;
      const sidePad = clamp(f.w * 0.068, 32, 62);
      const cell = Math.min((f.w - sidePad * 2) / cols, (f.h - topPad - botPad) / (ySpanHalf * 2));
      const gridW = cell * cols;
      const gx0 = f.x + (f.w - gridW) * 0.5;
      const gyMid = f.y + topPad + (f.h - topPad - botPad) * 0.5;
      const sx = (cm) => gx0 + cm * cell;
      const sy = (cm) => gyMid - cm * cell;
      const gridTop = sy(4);
      const gridBot = sy(-4);

      // Millimeter ruling sheet drop frame
      drawContactShadow(ctx, gx0 + gridW * 0.5, gridBot + 3, gridW * 0.49, 4, dark ? 0.35 : 0.14);
      ctx.fillStyle = dark ? '#061829' : '#fefef6';
      ctx.fillRect(gx0, gridTop, gridW, gridBot - gridTop);

      // 0.2 cm fine hairlines (skip when very zoomed out on tiny phone screens)
      if (cell >= 24) {
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.065)' : 'rgba(101,163,13,0.11)';
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (let i = 0; i <= cols * 5; i++) {
          if (i % 5 === 0) continue;
          const x = sx(i * 0.2);
          ctx.moveTo(x, gridTop);
          ctx.lineTo(x, gridBot);
        }
        for (let j = -20; j <= 20; j++) {
          if (j % 5 === 0) continue;
          const y = sy(j * 0.2);
          ctx.moveTo(gx0, y);
          ctx.lineTo(gx0 + gridW, y);
        }
        ctx.stroke();
      }

      // 0.5 cm medium lines
      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.14)' : 'rgba(77,124,15,0.20)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 1; i < cols * 2; i += 2) {
        const x = sx(i * 0.5);
        ctx.moveTo(x, gridTop);
        ctx.lineTo(x, gridBot);
      }
      for (let j = -7; j <= 7; j += 2) {
        const y = sy(j * 0.5);
        ctx.moveTo(gx0, y);
        ctx.lineTo(gx0 + gridW, y);
      }
      ctx.stroke();

      // 1 cm major rulings & numeric labels
      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.34)' : 'rgba(63,98,18,0.42)';
      ctx.lineWidth = 1.25;
      const tickFont = `600 ${compact ? 7.4 : 8.9}px ${FONT_MONO}`;
      const tickCol = dark ? '#bae6fd' : '#365314';
      for (let i = 0; i <= cols; i++) {
        const x = sx(i);
        ctx.beginPath();
        ctx.moveTo(x, gridTop);
        ctx.lineTo(x, gridBot);
        ctx.stroke();
        richText(ctx, `${i}`, x, gridBot + 9.5, tickFont, tickCol);
      }
      for (let j = -4; j <= 4; j++) {
        const y = sy(j);
        ctx.beginPath();
        ctx.moveTo(gx0, y);
        ctx.lineTo(gx0 + gridW, y);
        ctx.stroke();
        richText(ctx, j > 0 ? `+${j}` : `${j}`, gx0 - 7, y, tickFont, tickCol, 'right');
      }
      richText(ctx, 'y (cm)', gx0 - 7, gridTop - 8, `700 ${compact ? 7.0 : 8.0}px ${FONT_MONO}`, tickCol, 'right');
      richText(ctx, 'x (cm)', gx0 + gridW + 6, gridBot + 9.5, `700 ${compact ? 7.0 : 8.0}px ${FONT_MONO}`, tickCol, 'left');

      // Outer ink border of graph paper
      ctx.strokeStyle = dark ? 'rgba(125,211,252,0.58)' : 'rgba(54,83,20,0.68)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(gx0, gridTop, gridW, gridBot - gridTop);

      // Beveled wooden oak ruler bar aligned strictly with 0..12 cm above the grid
      const rulerY = gridTop - rulerH - 3;
      drawWoodBox(ctx, gx0 - 6, rulerY, gridW + 12, rulerH, { tone: 'oak', radius: 3, grains: 3, cleats: false, shadow: 3 });
      for (let i = 0; i <= cols * 2; i++) {
        const rx = sx(i * 0.5);
        const maj = i % 2 === 0;
        ctx.strokeStyle = 'rgba(28, 25, 23, 0.78)';
        ctx.lineWidth = maj ? 1.15 : 0.7;
        ctx.beginPath();
        ctx.moveTo(rx, rulerY + rulerH);
        ctx.lineTo(rx, rulerY + rulerH - (maj ? rulerH * 0.44 : rulerH * 0.25));
        ctx.stroke();
        if (maj) {
          richText(ctx, `${i / 2}`, rx, rulerY + rulerH * 0.34, `700 ${compact ? 6.6 : 7.8}px ${FONT_MONO}`, '#1c1917');
        }
      }

      // Equilibrium line (y = 0)
      ctx.strokeStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(gx0, gyMid);
      ctx.lineTo(gx0 + gridW, gyMid);
      ctx.stroke();
      richText(ctx, 'denge (y=0)', gx0 + gridW - 4, gyMid - 7, `600 ${compact ? 6.8 : 7.8}px ${FONT_UI}`, dark ? 'rgba(241,245,249,0.72)' : 'rgba(15,23,42,0.68)', 'right');

      // Translucent area shading under wave curve
      const waveG = ctx.createLinearGradient(0, sy(amp), 0, sy(-amp));
      waveG.addColorStop(0, rgbaFromHex('#0ea5e9', dark ? 0.30 : 0.22));
      waveG.addColorStop(0.5, rgbaFromHex('#0ea5e9', 0.03));
      waveG.addColorStop(1, rgbaFromHex('#f59e0b', dark ? 0.26 : 0.18));
      ctx.fillStyle = waveG;
      ctx.beginPath();
      ctx.moveTo(sx(0), gyMid);
      const samples = 260;
      for (let i = 0; i <= samples; i++) {
        const xCm = (cols * i) / samples;
        const yCm = amp * Math.cos((2 * Math.PI * xCm) / lam);
        ctx.lineTo(sx(xCm), sy(yCm));
      }
      ctx.lineTo(sx(cols), gyMid);
      ctx.closePath();
      ctx.fill();

      // Subtle outer halo + crisp transverse cosine wave y = A cos(2πx/λ)
      ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.38 : 0.26);
      ctx.lineWidth = 7.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const xCm = (cols * i) / samples;
        const yCm = amp * Math.cos((2 * Math.PI * xCm) / lam);
        if (i === 0) ctx.moveTo(sx(xCm), sy(yCm));
        else ctx.lineTo(sx(xCm), sy(yCm));
      }
      ctx.stroke();

      ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Labeled crest (Tepe) & trough (Çukur) pins
      for (let c = 0; c <= cols + 0.01; c += lam) {
        drawBrassPin(ctx, sx(c), sy(amp), 4.0, 'cyan');
      }
      for (let tr = lam * 0.5; tr <= cols + 0.01; tr += lam) {
        drawBrassPin(ctx, sx(tr), sy(-amp), 3.6, 'red');
      }
      richText(ctx, 'Tepe', sx(lam), sy(amp) - 9, `700 ${compact ? 7.0 : 8.1}px ${FONT_UI}`, toneColor('#0ea5e9', dark));
      richText(ctx, 'Çukur', sx(lam * 0.5), sy(-amp) + 10, `700 ${compact ? 7.0 : 8.1}px ${FONT_UI}`, toneColor('#ef4444', dark));

      // Top crest-to-crest λ dimension bracket (clamped safely inside sheet top edge)
      const lamBrY = Math.max(gridTop + 12, sy(amp) - (compact ? 17 : 22));
      drawDimBracket(ctx, sx(0), lamBrY, sx(lam), lamBrY, `λ = ${fmt(lam, 1)} cm`, toneColor('#0ea5e9', dark), dark);

      // Bottom crest-to-trough λ/2 bracket
      const halfBrY = Math.min(gridBot - 11, sy(-amp) + (compact ? 18 : 23));
      drawDimBracket(ctx, sx(0), halfBrY, sx(lam * 0.5), halfBrY, `λ/2 = ${fmt(lam * 0.5, 1)} cm`, toneColor('#f59e0b', dark), dark);

      // Bold green Amplitude A arrow (equilibrium -> second crest)
      const ampX = sx(lam);
      drawArrowPx(ctx, ampX, gyMid, ampX, sy(amp) + 3.5, '#22c55e', 3.0, 6.8);
      const pillSide = ampX + 74 <= gx0 + gridW ? 1 : -1;
      drawPill(
        ctx,
        ampX + pillSide * (compact ? 36 : 45),
        sy(amp * 0.5),
        `A = ${fmt(amp, 1)} cm`,
        '#22c55e',
        dark,
        { fontSize: compact ? 7.6 : 8.9, height: 17, padX: 6, mono: true }
      );

      // Cautionary dashed red 2A ≠ A bracket (trough level projected vertically to crest level)
      const twoACm = lam + lam * 0.5 <= cols - 0.6 ? lam + lam * 0.5 : lam * 0.5;
      const twoAX = clamp(sx(twoACm) + (twoACm > cols - 2 ? -cell * 0.45 : cell * 0.42), gx0 + 28, gx0 + gridW - 44);
      ctx.save();
      ctx.setLineDash([3.5, 3]);
      ctx.strokeStyle = rgbaFromHex('#ef4444', 0.68);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(sx(twoACm), sy(-amp));
      ctx.lineTo(twoAX + 4, sy(-amp));
      ctx.moveTo(sx(lam), sy(amp));
      ctx.lineTo(twoAX + 4, sy(amp));
      ctx.moveTo(twoAX, sy(-amp));
      ctx.lineTo(twoAX, sy(amp));
      ctx.stroke();
      ctx.restore();
      drawPill(
        ctx,
        clamp(twoAX + (twoAX + 54 > gx0 + gridW ? -32 : 31), gx0 + 38, gx0 + gridW - 38),
        gyMid + (compact ? 11 : 14),
        `2A=${fmt(2 * amp, 1)}≠A`,
        '#ef4444',
        dark,
        { fontSize: compact ? 6.9 : 7.9, height: 15, padX: 5, mono: true }
      );

      // Top scale header pill & bottom wave speed telemetry pill
      drawPill(
        ctx,
        f.x + f.w * 0.5,
        f.y + (compact ? 15 : 18),
        '1 büyük kare = 1 cm · Denge → Tepe = A (Tepeden çukura 2A değil!)',
        dark ? '#0ea5e9' : '#16a34a',
        dark,
        { fontSize: compact ? 7.9 : 9.6, height: compact ? 18 : 21 }
      );
      drawPill(
        ctx,
        f.x + f.w * 0.5,
        f.y + f.h - (compact ? 11 : 14),
        `f = ${fmt(freq, 1)} Hz  ·  v = λ · f = ${fmt(lam, 1)} × ${fmt(freq, 1)} = ${fmt(speed, 1)} cm/s  ·  12 cm’de ${fmt(12 / lam, 2)} tam dalga`,
        '#0ea5e9',
        dark,
        { fontSize: compact ? 7.6 : 9.0, height: compact ? 17 : 20, mono: true }
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
