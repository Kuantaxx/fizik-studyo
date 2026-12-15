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
  drawMetalRect,
  drawOpticalRail,
  drawPill,
  drawShadedSphere,
  drawStagePill,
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
  '30': { deg: 30, cos: Math.sqrt(3) / 2, sin: 0.5, cosTxt: '√3/2 ≈ 0,87', sinTxt: '1/2 = 0,50', tri: '30°–60°–90°', adjLbl: 'k√3', oppLbl: 'k', hypLbl: '2k' },
  '37': { deg: 37, cos: 0.8, sin: 0.6, cosTxt: '4/5 = 0,80', sinTxt: '3/5 = 0,60', tri: '3–4–5 Özel Üçgeni', adjLbl: '4k', oppLbl: '3k', hypLbl: '5k' },
  '45': { deg: 45, cos: Math.SQRT1_2, sin: Math.SQRT1_2, cosTxt: '√2/2 ≈ 0,71', sinTxt: '√2/2 ≈ 0,71', tri: '45°–45°–90°', adjLbl: 'k', oppLbl: 'k', hypLbl: 'k√2' },
  '53': { deg: 53, cos: 0.6, sin: 0.8, cosTxt: '3/5 = 0,60', sinTxt: '4/5 = 0,80', tri: '3–4–5 Özel Üçgeni', adjLbl: '3k', oppLbl: '4k', hypLbl: '5k' },
  '60': { deg: 60, cos: 0.5, sin: Math.sqrt(3) / 2, cosTxt: '1/2 = 0,50', sinTxt: '√3/2 ≈ 0,87', tri: '30°–60°–90°', adjLbl: 'k', oppLbl: 'k√3', hypLbl: '2k' }
};

const OPTIC_ZONES = {
  '3': { k: 3.0, label: 'Merkezin dışı (d_c = 3f > 2f)', desc: 'Gerçek · Ters · Küçük' },
  '2': { k: 2.0, label: 'Merkezde (d_c = 2f)', desc: 'Gerçek · Ters · Eşit boyda' },
  '1.5': { k: 1.5, label: 'Odak–Merkez arası (d_c = 1,5f)', desc: 'Gerçek · Ters · Büyük' },
  '0.6': { k: 0.6, label: 'Odak içi (d_c = 0,6f)', desc: 'Sanal · Düz · Büyük' }
};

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
    title: 'Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma',
    formula: 'F_x = F · cosα  (komşu) ,  F_y = F · sinα  (karşı)',
    skill: 'FBAB10 • Tek Vektörü Özel Açılarla Dik Bileşenlerine Ayırma',
    outcome: 'İki boyutta sabit ivmeli hareket (eğik atış) ve dinamik sorularına hazırlık olarak tek bir vektörü 30°, 37°, 45°, 53° ve 60° özel üçgen oranlarıyla x ve y bileşenlerine ayırır.',
    context: 'İki boyutlu fizik problemlerinin ilk adımı, eğik bir hız veya kuvvet vektörünü özel dik üçgenlerle yatay ve düşey parçalara ayırmaktır.',
    guide: [
      'Açıya KOMŞU olan yatay kenar her zaman cosα ile çarpılır: F_x = F · cosα.',
      'Açının KARŞISINDA olan düşey kenar her zaman sinα ile çarpılır: F_y = F · sinα.',
      'Sağlamasını Pisagor ile yapabilirsiniz: F_x² + F_y² = F².'
    ],
    steps: [
      'Tahmin Et: 37° ve F = 10 N seçin; 3–4–5 üçgeninin 2 katı olarak F_x = 8 N ve F_y = 6 N olduğunu görün.',
      'Gözle: Açıyı 53°’ye çevirin; büyük bileşenin yataydan düşeye geçtiğini (F_x = 6 N, F_y = 8 N) fark edin.',
      'Açıkla: Açıyı 45° yapıp iki bileşenin birbirine eşitlendiğini (F_x = F_y) doğrulayın.'
    ],
    misconception: 'sin ve cos oranlarını karıştırmak (ör. 37°’de komşu kenara 0,6 yazmak) veya F_x + F_y toplamının F’ye eşit olmasını beklemek.',
    boundary: 'Lise ders kitaplarındaki standart 3–4–5 yaklaşımı (37° ≈ 36,87° için cos = 0,8, sin = 0,6; 53° ≈ 53,13° için cos = 0,6, sin = 0,8) kullanılır; çizimdeki açı yayı vektör doğrultusuyla tam çakışır.',
    legend: [
      { color: '#ef4444', label: 'Ana vektör (F⃗)' },
      { color: '#0ea5e9', label: 'Yatay bileşen (F_x = F·cosα)' },
      { color: '#22c55e', label: 'Düşey bileşen (F_y = F·sinα)' }
    ],
    controls: [
      {
        id: 'angKey',
        type: 'select',
        label: 'Özel açı (α)',
        default: '37',
        options: [
          { value: '30', label: '30° (1 : √3 : 2)' },
          { value: '37', label: '37° (3–4–5 üçgeni)' },
          { value: '45', label: '45° (1 : 1 : √2)' },
          { value: '53', label: '53° (3–4–5 üçgeni)' },
          { value: '60', label: '60° (1 : √3 : 2)' }
        ]
      },
      { id: 'mag', label: 'Vektör büyüklüğü (F)', min: 5, max: 50, step: 5, default: 25, unit: 'N' }
    ],
    presets: [
      { label: '37° · 10 N (8 ve 6 N)', values: { angKey: '37', mag: 10 } },
      { label: '53° · 25 N (15 ve 20 N)', values: { angKey: '53', mag: 25 } },
      { label: '30° · 20 N', values: { angKey: '30', mag: 20 } },
      { label: '45° · 20 N (Eşit)', values: { angKey: '45', mag: 20 } }
    ],
    probe: {
      question: 'Yatayla 53° açı yapan 25 N büyüklüğündeki kuvvetin yatay (F_x) ve düşey (F_y) bileşenleri kaç newtondur? (cos 53° = 0,6; sin 53° = 0,8)',
      options: ['20 N ve 15 N', '15 N ve 20 N', '12,5 N ve 12,5 N', '10 N ve 15 N'],
      correct: 1,
      explanation: 'F_x = 25 × cos 53° = 25 × 0,6 = 15 N; F_y = 25 × sin 53° = 25 × 0,8 = 20 N olur.'
    },
    init(st) {
      st.angKey = st.angKey ?? '37';
      st.mag = st.mag ?? 25;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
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
          { label: 'Sağlama √(F_x²+F_y²)', value: fmt(Math.hypot(fx, fy), 1), unit: 'N' }
        ],
        headers: ['Üçgen', 'α (°)', 'F (N)', 'F_x = F·cosα', 'F_y = F·sinα'],
        row: [a.tri, `${a.deg}°`, fmt(mag, 0), fmt(fx, 1), fmt(fy, 1)],
        note: `${a.tri}: cos ${a.deg}° = ${a.cosTxt}, sin ${a.deg}° = ${a.sinTxt}.`,
        plot: {
          title: `${a.deg}° İçin F_x ve F_y Bileşen Doğruları`,
          xLabel: 'Ana vektör F (N)',
          yLabel: 'Bileşen (N)',
          xMin: 5,
          xMax: 50,
          yMin: 0,
          yMax: 50,
          curveFn,
          secondaryFn,
          seriesLabel: `F_x = F·cos${a.deg}°`,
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
      const { angle: a, mag, fx, fy } = this.vectorComponents(st);
      const trueRad = Math.atan2(a.sin, a.cos);
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- LEFT: Open-Stage Coordinate Grid & Vector Projection ----------
      const pOrigin = lab.toScreen(-5.4, -2.55);
      const pTopRight = lab.toScreen(1.0, 2.75);
      const ox = pOrigin.x;
      const oy = pOrigin.y;
      const maxPx = Math.min(pTopRight.x - ox - 36, oy - pTopRight.y - 24);
      const len = maxPx * mag / 50;
      const tx = ox + len * a.cos;
      const ty = oy - len * a.sin;

      const panelX = ox - 34;
      const panelY = oy - maxPx - 29;
      const panelW = maxPx + 89;
      const panelH = maxPx + 57;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.45)';
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 107, 99, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, panelW, panelH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b5a56';
      ctx.fillRect(panelX - 3, panelY + panelH - 4, panelW + 6, 9);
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
      richText(ctx, a.adjLbl, (t0x + t1x) * 0.5, t0y + 12, `700 9.5px ${FONT_MONO}`, toneColor('#0ea5e9', dark));
      richText(ctx, a.oppLbl, t1x + 9, (t1y + t2y) * 0.5, `700 9.5px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, a.hypLbl, (t0x + t2x) * 0.5 - 14, (t0y + t2y) * 0.5 - 8, `700 9.8px ${FONT_MONO}`, toneColor('#ef4444', dark));

      lab.queueLabel(`${a.tri}`, 4.3, 3.0, { color: toneColor('#f59e0b', dark), size: 11.5, bold: true });
      lab.queueLabel(`F_x = ${fmt(mag, 0)}·cos${a.deg}° = ${fmt(fx, 1)} N`, 4.3, -0.85, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });
      lab.queueLabel(`F_y = ${fmt(mag, 0)}·sin${a.deg}° = ${fmt(fy, 1)} N`, 4.3, -1.55, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });

      drawStagePill(lab, 'top', `Dik Üçgen İzdüşümü · α = ${a.deg}° (${a.tri})`, '#0ea5e9', dark, { fontSize: 9.8, height: 21 });
      drawStagePill(lab, 'bottom', `Sağlama: √(${fmt(fx, 1)}² + ${fmt(fy, 1)}²) = ${fmt(Math.hypot(fx, fy), 1)} N`, '#f59e0b', dark, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Tek Cisimde Newton Yasaları ve Yatay Sürtünme',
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
      'Tahmin Et: m = 4 kg, μ = 0,30 iken f_max = 12 N değerini görün; F = 10 N yapıp cismin neden geri gitmeyip durduğunu (f_s = 10 N, F_net = 0) fark edin.',
      'Gözle: Çekme kuvvetini F = 32 N’a çıkarın: F_net = 32 − 12 = 20 N ve a = 20 / 4 = 5 m/s² adımını ve dinamometrenin uzamasını doğrulayın.',
      'Açıkla: Sürtünmeyi μ = 0 (buz zemin) yapıp ivmenin doğrudan F/m olduğunu gözlemleyin.'
    ],
    misconception: 'Çekme kuvveti f_max’tan küçükken cismin sürtünme yönünde geriye doğru ivmeleneceğini sanmak; statik sürtünme hareket başlatmaz.',
    boundary: 'Zihinden adımlı hesaplamayı desteklemek için g = 10 m/s² alınmış ve statik/kinetik sürtünme katsayısı tek μ ile sadeleştirilmiştir.',
    legend: [
      { color: '#0ea5e9', label: 'Çekme kuvveti (F)' },
      { color: '#ef4444', label: 'Sürtünme (f_s)' },
      { color: '#22c55e', label: 'Normal kuvvet (N = mg)' }
    ],
    controls: [
      { id: 'mass', label: 'Cisim kütlesi (m)', min: 1, max: 10, step: 1, default: 4, unit: 'kg' },
      { id: 'fPull', label: 'Yatay çekme (F)', min: 0, max: 80, step: 1, default: 32, unit: 'N' },
      { id: 'mu', label: 'Sürtünme katsayısı (μ)', min: 0, max: 0.6, step: 0.05, default: 0.3, unit: '' }
    ],
    presets: [
      { label: 'Durgun (F < f_max)', values: { mass: 4, fPull: 8, mu: 0.3 } },
      { label: 'Hareket Eşiği (F = f_max)', values: { mass: 4, fPull: 12, mu: 0.3 } },
      { label: 'İvmeli (a = 5 m/s²)', values: { mass: 4, fPull: 32, mu: 0.3 } },
      { label: 'Sürtünmesiz Buz (μ=0)', values: { mass: 5, fPull: 25, mu: 0 } }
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
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const { m, fp, nForce, fMax, moving, fs, fNet, acc } = solveHorizontalPull(st);
      const curveFn = (fVal) => (fVal <= fMax ? 0 : (fVal - fMax) / m);
      const b = sampleBounds(curveFn, 0, 80, [0, acc]);
      return {
        metrics: [
          { label: 'İvme (a)', value: fmt(acc, 2), unit: 'm/s²' },
          { label: 'Net Kuvvet', value: fmt(fNet, 1), unit: 'N' },
          { label: 'Sürtünme (f_s)', value: fmt(fs, 1), unit: `N (maks ${fmt(fMax, 1)})` },
          { label: 'Tepki (N = mg)', value: fmt(nForce, 0), unit: 'N' }
        ],
        headers: ['m (kg)', 'N = mg (N)', 'f_max (N)', 'F (N)', 'f_s (N)', 'F_net (N)', 'a (m/s²)'],
        row: [fmt(m, 0), fmt(nForce, 0), fmt(fMax, 1), fmt(fp, 0), fmt(fs, 1), fmt(fNet, 1), fmt(acc, 2)],
        note: moving
          ? `F > f_max olduğu için cisim sağa doğru a = ${fmt(fNet, 1)} / ${fmt(m, 0)} = ${fmt(acc, 2)} m/s² ivmeyle hızlanır.`
          : `F ≤ f_max (${fmt(fMax, 1)} N): cisim durgun kalır ve sürtünme kuvveti uygulanan ${fmt(fp, 0)} N’a eşittir.`,
        plot: {
          title: 'Çekme Kuvvetine Göre İvme (a–F Grafiği)',
          xLabel: 'Yatay çekme kuvveti F (N)',
          yLabel: 'İvme a (m/s²)',
          xMin: 0,
          xMax: 80,
          yMin: 0,
          yMax: Math.max(b.yMax, 5),
          curveFn,
          seriesLabel: 'a(F) = max(0, (F−μmg)/m)',
          point: { x: fp, y: curveFn(fp), label: `${fmt(acc, 2)} m/s²` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 13.0, '', 7.4);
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
        isIce ? 'Buz yüzey (μ = 0)' : isRough ? `Pürüzlü zemin (μ = ${fmt(mu, 2)})` : `Mat laboratuvar yüzeyi (μ = ${fmt(mu, 2)})`,
        floorX + 8,
        groundY + floorH + 29,
        `600 8.2px ${FONT_UI}`,
        dark ? '#94a3b8' : '#475569',
        'left'
      );

      // Wooden crate at x = -1.2 world
      const pCrate = lab.toScreen(-1.2, -0.85);
      const cx = pCrate.x;
      const side = clamp((compact ? 48 : 60) + m * (compact ? 2.6 : 3.6), 52, 96);
      const bh = side * 0.78;
      const bx = cx - side * 0.5;
      const by = groundY - bh;
      const midY = by + bh * 0.5;

      drawContactShadow(ctx, cx, groundY + 1.5, side * 0.52, 3.8, 0.32);
      drawWoodBox(ctx, bx, by, side, bh, { tone: 'spruce', radius: 6, grains: 7, cleats: true, shadow: 0 });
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
      lab.queueLabel(`1) N = m·g = ${fmt(nForce, 0)} N`, -4.6, -2.55, { color: toneColor('#22c55e', dark), size: 10.5, bold: true });
      lab.queueLabel(`2) f_max = ${fmt(fMax, 1)} N · f_s = ${fmt(fs, 1)} N`, 0.0, -2.55, { color: toneColor('#ef4444', dark), size: 10.5, bold: true });
      lab.queueLabel(`3) a = ${fmt(fNet, 1)}/${fmt(m, 0)} = ${fmt(acc, 2)} m/s²`, 4.6, -2.55, { color: toneColor('#0ea5e9', dark), size: 10.5, bold: true });

      drawStagePill(lab, 'top', `${isIce ? 'SÜRTÜNMESİZ BUZ' : (moving ? 'KİNETİK · İVMELİ' : 'STATİK · DURGUN')}  (g = 10 m/s²)`, moving ? '#0ea5e9' : '#f59e0b', dark, { fontSize: 9.8, height: 21, dot: true });
      drawStagePill(lab, 'bottom', moving ? `F_net = ${fmt(fp, 0)} − ${fmt(fMax, 1)} = ${fmt(fNet, 1)} N → a = ${fmt(acc, 2)} m/s²` : `F ≤ f_max (${fmt(fMax, 1)} N) → Cisim durgun (a = 0)`, moving ? '#22c55e' : '#f59e0b', dark, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Hazır Modelde Küresel Ayna ve Mercek Görüntüsü',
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
      'Tahmin Et: Çukur aynada bölgeyi 3f → 2f → 1,5f olarak odağa yaklaştırın; görüntünün uzaklaşıp büyüdüğünü gözlemleyin.',
      'Gözle: Bölgeyi 0,6f (odak içi) seçerek ışınların kendilerinin değil uzantılarının kesiştiğini ve düz–büyük (2,5×) görüntü oluştuğunu görün.',
      'Açıkla: Aynı bölgede “İnce Kenarlı Mercek”e geçin; uzaklık ve büyütme sayılarının çukur aynayla birebir aynı kaldığını fark edin.'
    ],
    misconception: 'Gerçek görüntünün düz, sanal görüntünün ters olduğunu sanmak veya d_c = 2f noktasında görüntünün büyüdüğünü düşünmek.',
    boundary: 'İnce mercek ve paraksiyal küresel ayna yaklaşımında tanımsız d_c = f odağı dışındaki 4 standart ders kitabı bölgesi sunulur; çizimde cisim ve görüntü ölçeği kırpılmadan birebir geometrik oranla verilir.',
    legend: [
      { color: '#22c55e', label: 'Cisim' },
      { color: '#a855f7', label: 'Görüntü' },
      { color: '#f59e0b', label: '1. Işın (Paralel → F)' }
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
      { id: 'focal', label: 'Odak uzaklığı (f)', min: 10, max: 25, step: 5, default: 15, unit: 'cm' }
    ],
    presets: [
      { label: 'Ayna · Merkez Dışı (3f)', values: { optic: 'concave', zone: '3', focal: 15 } },
      { label: 'Ayna · Merkezde (2f)', values: { optic: 'concave', zone: '2', focal: 15 } },
      { label: 'Ayna · Makyaj Aynası (0,6f)', values: { optic: 'concave', zone: '0.6', focal: 15 } },
      { label: 'Mercek · Büyüteç (0,6f)', values: { optic: 'lens', zone: '0.6', focal: 15 } }
    ],
    probe: {
      question: 'Odak uzaklığı 15 cm olan bir ince kenarlı merceğin 30 cm (2f) önüne konulan 4 cm boyundaki cismin görüntüsü nasıldır?',
      options: ['Sanal, düz, 4 cm', 'Gerçek, ters, 4 cm', 'Gerçek, ters, 8 cm', 'Gerçek, ters, 2 cm'],
      correct: 1,
      explanation: 'd_c = 2f konumundaki cismin görüntüsü yine 2f uzaklıkta (30 cm), gerçek, ters ve cisimle eşit boyda (4 cm) oluşur.'
    },
    init(st) {
      st.optic = st.optic ?? 'concave';
      st.zone = st.zone ?? '3';
      st.focal = st.focal ?? 15;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const optic = st.optic === 'lens' ? 'lens' : 'concave';
      const z = OPTIC_ZONES[String(st.zone)] || OPTIC_ZONES['3'];
      const focal = clamp(st.focal ?? 15, 10, 25);
      const dc = z.k * focal;
      const dg = (z.k / (z.k - 1)) * focal;
      const mag = -dg / dc;
      const isVirtual = dg < 0;
      const curveFn = (fv) => Math.abs((z.k / (z.k - 1)) * fv);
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
          title: 'Bu Bölgede Odak (f) – Görüntü Uzaklığı |d_g|',
          xLabel: 'Odak uzaklığı f (cm)',
          yLabel: 'Görüntü uzaklığı |d_g| (cm)',
          xMin: 10,
          xMax: 25,
          yMin: 0,
          yMax: Math.max(b.yMax, 40),
          curveFn,
          seriesLabel: `|d_g| = ${fmt(Math.abs(z.k / (z.k - 1)), 2)}·f`,
          point: { x: focal, y: curveFn(focal), label: `${fmt(Math.abs(dg), 1)} cm` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, -0.25, 12.8, '', 7.2);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const optic = st.optic === 'lens' ? 'lens' : 'concave';
      const z = OPTIC_ZONES[String(st.zone)] || OPTIC_ZONES['3'];
      const focal = clamp(st.focal ?? 15, 10, 25);
      const k = z.k;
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
      const fPx = (pRailR.x - pRailL.x - 16) * focal / 150;
      const availHalfY = Math.min(oy - topLim, railY - oy - 8);
      const elH = clamp(availHalfY * 0.90, 48, 138);

      // EXACT UNCLAMPED optical height
      const objH = clamp(
        Math.min(elH * 0.50, (availHalfY - 22) / Math.max(1, Math.abs(m))),
        11,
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

      for (const mult of [-3, -2, -1, 1, 2, 3]) {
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

      for (const mult of [-3, -2, -1, 1, 2, 3]) {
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

      const focusX = optic === 'concave' ? ox - fPx : ox + fPx;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.15;
      ctx.beginPath();
      ctx.moveTo(objX, objTipY);
      ctx.lineTo(ox, objTipY);
      drawMidArrow(ctx, objX, objTipY, ox, objTipY, '#f59e0b', 0.50, 5.8);
      if (!isVirtual) {
        ctx.lineTo(imgX, imgY);
        ctx.stroke();
        drawMidArrow(ctx, ox, objTipY, imgX, imgY, '#f59e0b', 0.56, 5.8);
      } else {
        const dx1 = focusX - ox;
        const dy1 = oy - objTipY;
        ctx.lineTo(ox + dx1 * 2.8, objTipY + dy1 * 2.8);
        ctx.stroke();
        drawMidArrow(ctx, ox, objTipY, focusX, oy, '#f59e0b', 0.58, 5.8);
      }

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
        ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.78);
        ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.moveTo(ox, objTipY); ctx.lineTo(imgX, imgY); ctx.stroke();
        ctx.strokeStyle = rgbaFromHex('#0ea5e9', 0.78);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(imgX, imgY); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = rgbaFromHex('#a855f7', 0.30);
      ctx.beginPath(); ctx.arc(imgX, imgY, 6.5, 0, Math.PI * 2); ctx.fill();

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

      drawStagePill(lab, 'top', `${optic === 'concave' ? 'Çukur Ayna' : 'İnce Kenarlı Mercek'} · ${z.label} (f=${fmt(focal, 0)} cm)`, '#0ea5e9', dark, { fontSize: 9.8, height: 21 });
      const sizeWord = Math.abs(Math.abs(m) - 1) < 0.05 ? 'EŞİT (1×)' : Math.abs(m) > 1 ? `BÜYÜK (${fmt(Math.abs(m), 1)}×)` : `KÜÇÜK (${fmt(Math.abs(m), 1)}×)`;
      drawStagePill(lab, 'bottom', `Tür: ${isVirtual ? 'SANAL' : 'GERÇEK'}  ·  Yön: ${m >= 0 ? 'DÜZ' : 'TERS'}  ·  Boy: ${sizeWord}`, isVirtual ? '#a855f7' : '#22c55e', dark, { fontSize: 9.4, height: 20 });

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
  }
];
