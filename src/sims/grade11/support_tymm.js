/**
 * TYMM Fizik Laboratuvarı — 11. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.11.1.3-destek : Özel Üçgenlerle Tek Vektörü Bileşenlerine Ayırma
 *  - FİZ.11.1.4-destek : Tek Cisimde Newton Yasaları ve Yatay Sürtünme
 *  - FİZ.11.3.4-destek : Hazır Modelde Küresel Ayna ve Mercek Görüntüsü
 */
import { clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawMetalRect,
  drawOpticalRail,
  drawPill,
  drawStatusLED,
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
    outcome: 'Eğik atış ve dinamik sorularına hazırlık olarak tek bir vektörü 30°, 37°, 45°, 53° ve 60° özel üçgen oranlarıyla x ve y bileşenlerine ayırır.',
    context: 'İki boyutlu fizik problemlerinin ilk adımı, eğik bir hız veya kuvvet vektörünü özel dik üçgenlerle yatay ve düşey parçalara ayırmaktır.',
    guide: [
      'Açıya KOMŞU olan yatay kenar her zaman cosα ile çarpılır: F_x = F · cosα.',
      'Açının KARŞISINDA olan düşey kenar her zaman sinα ile çarpılır: F_y = F · sinα.',
      'Sağlamasını Pisagor ile yapabilirsiniz: F_x² + F_y² = F².'
    ],
    steps: [
      '37° ve F = 10 N seçin; 3–4–5 üçgeninin 2 katı olarak F_x = 8 N ve F_y = 6 N olduğunu görün.',
      'Açıyı 53°’ye çevirin; büyük bileşenin yataydan düşeye geçtiğini (F_x = 6 N, F_y = 8 N) fark edin.',
      'Açıyı 45° yapıp iki bileşenin birbirine eşitlendiğini (F_x = F_y) doğrulayın.'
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
    measure(st) {
      const a = SPECIAL_ANGLES[String(st.angKey)] || SPECIAL_ANGLES['37'];
      const mag = clamp(st.mag ?? 25, 5, 50);
      const fx = mag * a.cos;
      const fy = mag * a.sin;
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
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const a = SPECIAL_ANGLES[String(st.angKey)] || SPECIAL_ANGLES['37'];
      const mag = clamp(st.mag ?? 25, 5, 50);
      const fx = mag * a.cos;
      const fy = mag * a.sin;
      const trueRad = Math.atan2(a.sin, a.cos);

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.59;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      // Left panel: Precision drafting board projection
      drawCard(ctx, lx, topY, leftW, hBox, dark, {
        radius: 12,
        title: `DİK ÜÇGEN İZDÜŞÜMÜ (α = ${a.deg}°${a.deg === 37 || a.deg === 53 ? ' ≈ ' + fmt((trueRad * 180) / Math.PI, 2) + '°' : ''})`,
        accent: '#0ea5e9'
      });

      const ix = lx + 10;
      const iy = topY + 28;
      const iw = leftW - 20;
      const ih = hBox - 38;
      const ox = ix + (compact ? 38 : 48);
      const oy = iy + ih - (compact ? 32 : 40);
      const maxPx = Math.min(iw - (compact ? 94 : 116), ih - (compact ? 58 : 72));
      const len = maxPx * (0.34 + (mag / 50) * 0.66);
      const tx = ox + len * a.cos;
      const ty = oy - len * a.sin;

      ctx.save();
      rrect(ctx, ix, iy, iw, ih, 8);
      ctx.fillStyle = dark ? 'rgba(6, 14, 26, 0.70)' : 'rgba(255, 255, 255, 0.88)';
      ctx.fill();
      ctx.clip();

      // Fine coordinate grid (10 N increments)
      const stepPx = maxPx / 5;
      for (let i = 0; i <= 6; i++) {
        const gx = ox + i * stepPx;
        const gy = oy - i * stepPx;
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.14)' : 'rgba(14,165,233,0.15)';
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(gx, iy); ctx.lineTo(gx, oy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ix + iw, gy); ctx.stroke();
        if (i >= 1 && i <= 5) {
          richText(ctx, `${i * 10}`, gx, oy + 10, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#64748b');
          richText(ctx, `${i * 10}`, ox - 8, gy, `600 7.6px ${FONT_MONO}`, dark ? '#64748b' : '#64748b', 'right');
        }
      }

      // Translucent brass drafting protractor quadrant (0°–90°)
      const protR = clamp(maxPx * 0.42, 34, 78);
      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.08 : 0.09);
      ctx.strokeStyle = rgbaFromHex('#f59e0b', dark ? 0.36 : 0.44);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, protR, -Math.PI * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

      // Bold arrowed x and y axes
      const axisCol = dark ? 'rgba(226,232,240,0.72)' : 'rgba(30,41,59,0.74)';
      drawArrowPx(ctx, ox, oy, ox + maxPx + 24, oy, axisCol, 1.7, 6.2, { outline: false });
      drawArrowPx(ctx, ox, oy, ox, oy - maxPx - 18, axisCol, 1.7, 6.2, { outline: false });
      richText(ctx, '+x (N)', ox + maxPx + 14, oy + 14, `700 8px ${FONT_MONO}`, axisCol);
      richText(ctx, '+y (N)', ox + 16, oy - maxPx - 11, `700 8px ${FONT_MONO}`, axisCol);

      // Shaded right triangle
      ctx.fillStyle = rgbaFromHex('#0ea5e9', dark ? 0.14 : 0.12);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(tx, oy);
      ctx.lineTo(tx, ty);
      ctx.closePath();
      ctx.fill();

      // Right-angle corner square
      const sq = clamp(len * 0.10, 7, 12);
      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(tx - sq, oy - sq, sq, sq);

      // Dual dashed projection lines
      ctx.save();
      ctx.setLineDash([4.5, 3.5]);
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.56);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(ox, ty); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
      // Ghost F_y along y-axis
      drawArrowPx(ctx, ox, oy, ox, ty, rgbaFromHex('#22c55e', 0.42), 2.1, 6, { outline: false });

      // True-angle highlight sector (matches atan2(a.sin, a.cos) identically!)
      const arcR = clamp(len * 0.27, 20, 38);
      ctx.fillStyle = rgbaFromHex('#f59e0b', 0.22);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, arcR, -trueRad, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(ox, oy, arcR, -trueRad, 0);
      ctx.stroke();
      richText(
        ctx,
        `${a.deg}°`,
        ox + Math.cos(trueRad * 0.5) * (arcR + 14),
        oy - Math.sin(trueRad * 0.5) * (arcR + 14),
        `700 ${compact ? 9 : 10.6}px ${FONT_MONO}`,
        toneColor('#f59e0b', dark)
      );

      // Component & resultant vectors
      drawArrowPx(ctx, ox, oy, tx, oy, '#0ea5e9', 3.4, 8.5);
      drawArrowPx(ctx, tx, oy, tx, ty, '#22c55e', 3.4, 8.5);
      drawArrowPx(ctx, ox, oy, tx, ty, '#ef4444', 3.9, 9.6);
      drawBrassPin(ctx, ox, oy, 4.0, 'brass');

      // Clamped non-overlapping labels
      const pFs = compact ? 8.2 : 9.6;
      drawPill(ctx, clamp((ox + tx) * 0.5, ix + 44, ix + iw - 44), clamp(oy + 21, iy + 12, iy + ih - 10), `F_x = ${fmt(fx, 1)} N`, '#0ea5e9', dark, { fontSize: pFs, height: 18, padX: 6, mono: true });
      drawPill(ctx, clamp(tx + (compact ? 38 : 48), ox + 52, ix + iw - 44), clamp((oy + ty) * 0.5, iy + 14, oy - 12), `F_y = ${fmt(fy, 1)} N`, '#22c55e', dark, { fontSize: pFs, height: 18, padX: 6, mono: true });
      drawPill(ctx, clamp((ox + tx) * 0.5 - 26, ix + 44, ix + iw - 44), clamp((oy + ty) * 0.5 - 15, iy + 12, oy - 20), `F = ${fmt(mag, 0)} N`, '#ef4444', dark, { fontSize: pFs, height: 19, padX: 7, mono: true });
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(14,165,233,0.28)';
      ctx.lineWidth = 1.1;
      rrect(ctx, ix, iy, iw, ih, 8);
      ctx.stroke();

      // Right cheat card with drawn mini labeled special triangle geometry figure
      const rx = lx + leftW + pad;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: `ÖZEL ÜÇGEN KARTI · ${a.tri.toUpperCase()}`,
        accent: '#0284c7'
      });

      const triBoxY = topY + 29;
      const triBoxH = clamp(hBox * 0.33, 66, 118);
      rrect(ctx, rx + 10, triBoxY, rightW - 20, triBoxH, 8);
      ctx.fillStyle = dark ? 'rgba(7, 15, 29, 0.65)' : 'rgba(241, 245, 249, 0.85)';
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(245,158,11,0.34)' : 'rgba(217,119,6,0.36)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Oriented miniature right triangle scaled to a.cos & a.sin
      const maxTw = rightW - 96;
      const maxTh = triBoxH - 30;
      const mScale = Math.min(maxTw / a.cos, maxTh / a.sin);
      const tw = a.cos * mScale;
      const th = a.sin * mScale;
      const t0x = rx + (rightW - tw) * 0.5 - 4;
      const t0y = triBoxY + triBoxH - 16;
      const t1x = t0x + tw;
      const t1y = t0y;
      const t2x = t1x;
      const t2y = t0y - th;

      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.14 : 0.12);
      ctx.beginPath();
      ctx.moveTo(t0x, t0y); ctx.lineTo(t1x, t1y); ctx.lineTo(t2x, t2y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t1x, t1y); ctx.stroke();
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(t1x, t1y); ctx.lineTo(t2x, t2y); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t2x, t2y); ctx.stroke();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a'; ctx.lineWidth = 1.1;
      ctx.strokeRect(t1x - 7, t1y - 7, 7, 7);

      // Angle markers inside mini triangle
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(t0x, t0y, 15, -trueRad, 0); ctx.stroke();
      richText(ctx, `${a.deg}°`, t0x + 21, t0y - 6, `700 8px ${FONT_MONO}`, toneColor('#f59e0b', dark));
      richText(ctx, `${90 - a.deg}°`, t2x - 10, t2y + 13, `600 7.4px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      // Symbolic side ratios (3k-4k-5k, k-k√3-2k, k-k-k√2)
      richText(ctx, a.adjLbl, (t0x + t1x) * 0.5, t0y + 9, `700 8.6px ${FONT_MONO}`, toneColor('#0ea5e9', dark));
      richText(ctx, a.oppLbl, t1x + 7, (t1y + t2y) * 0.5, `700 8.6px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, a.hypLbl, (t0x + t2x) * 0.5 - 12, (t0y + t2y) * 0.5 - 6, `700 8.8px ${FONT_MONO}`, toneColor('#ef4444', dark));

      // cos & sin ratio cards
      const boxes = [
        { head: `cos ${a.deg}° = Komşu / Hipotenüs`, val: a.cosTxt, calc: `F_x = ${fmt(mag, 0)} × ${fmt(a.cos, 2)} = ${fmt(fx, 1)} N`, col: '#0ea5e9' },
        { head: `sin ${a.deg}° = Karşı / Hipotenüs`, val: a.sinTxt, calc: `F_y = ${fmt(mag, 0)} × ${fmt(a.sin, 2)} = ${fmt(fy, 1)} N`, col: '#22c55e' }
      ];
      const footH = 26;
      const boxStartY = triBoxY + triBoxH + 8;
      const boxGap = compact ? 6 : 8;
      const boxH = clamp((topY + hBox - footH - 12 - boxStartY - boxGap) / 2, 38, 66);
      boxes.forEach((b, i) => {
        const by = boxStartY + i * (boxH + boxGap);
        ctx.fillStyle = rgbaFromHex(b.col, dark ? 0.16 : 0.11);
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 1.4;
        rrect(ctx, rx + 10, by, rightW - 20, boxH, 8);
        ctx.fill();
        ctx.stroke();
        richText(ctx, b.head, rx + 17, by + boxH * 0.25, `700 ${compact ? 7.8 : 9.2}px ${FONT_UI}`, toneColor(b.col, dark), 'left', 'middle', rightW - 32);
        richText(ctx, b.val, rx + 17, by + boxH * 0.53, `600 ${compact ? 7.8 : 9.1}px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155', 'left', 'middle', rightW - 32);
        richText(ctx, b.calc, rx + 17, by + boxH * 0.81, `700 ${compact ? 8.2 : 9.8}px ${FONT_MONO}`, dark ? '#f8fafc' : '#0f172a', 'left', 'middle', rightW - 32);
      });

      drawPill(
        ctx,
        rx + rightW * 0.5,
        topY + hBox - 19,
        `Sağlama: √(${fmt(fx, 1)}² + ${fmt(fy, 1)}²) = ${fmt(Math.hypot(fx, fy), 1)} N`,
        '#f59e0b',
        dark,
        { fontSize: compact ? 7.8 : 8.9, height: 20, mono: true }
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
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
      'm = 4 kg, μ = 0,30 iken f_max = 12 N değerini görün; F = 10 N yapıp cismin neden geri gitmeyip durduğunu (f_s = 10 N, F_net = 0) fark edin.',
      'Çekme kuvvetini F = 32 N’a çıkarın: F_net = 32 − 12 = 20 N ve a = 20 / 4 = 5 m/s² adımını ve dinamometrenin uzamasını doğrulayın.',
      'Sürtünmeyi μ = 0 (buz zemin) yapıp ivmenin doğrudan F/m olduğunu gözlemleyin.'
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
      { id: 'fPull', label: 'Yatay çekme (F)', min: 0, max: 80, step: 2, default: 32, unit: 'N' },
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
      const m = clamp(st.mass ?? 4, 1, 10);
      const fp = clamp(st.fPull ?? 32, 0, 80);
      const mu = clamp(st.mu ?? 0.3, 0, 0.6);
      const nForce = m * 10;
      const fMax = mu * nForce;
      const moving = fp > fMax + 1e-6;
      const fs = moving ? fMax : fp;
      const fNet = moving ? fp - fMax : 0;
      const acc = fNet / m;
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
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const m = clamp(st.mass ?? 4, 1, 10);
      const fp = clamp(st.fPull ?? 32, 0, 80);
      const mu = clamp(st.mu ?? 0.3, 0, 0.6);
      const nForce = m * 10;
      const fMax = mu * nForce;
      const moving = fp > fMax + 1e-6;
      const fs = moving ? fMax : fp;
      const fNet = moving ? fp - fMax : 0;
      const acc = fNet / m;
      const isIce = mu < 0.005;
      const isRough = mu >= 0.395;

      const f = beginLabFrame(lab, { accent: moving ? '#0ea5e9' : '#f59e0b' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const topH = (f.h - pad * 3) * 0.66;
      const botH = f.h - pad * 3 - topH;
      const x0 = f.x + pad;
      const w0 = f.w - pad * 2;

      drawCard(ctx, x0, f.y + pad, w0, topH, dark, {
        radius: 12,
        title: 'SERBEST CİSİM DİYAGRAMI · DİNAMOMETRELİ TEK CİSİM',
        accent: '#0ea5e9'
      });

      // Top-right status + g = 10 m/s² badges
      const badgeY = f.y + pad + (compact ? 14 : 15);
      drawPill(ctx, x0 + w0 - 12, badgeY, 'g = 10 m/s²', '#94a3b8', dark, { fontSize: compact ? 7.6 : 8.5, height: 17, padX: 6, mono: true, align: 'right' });
      drawPill(
        ctx,
        x0 + w0 - (compact ? 78 : 90),
        badgeY,
        isIce ? 'SÜRTÜNMESİZ BUZ' : (moving ? 'KİNETİK · İVMELİ' : 'STATİK · DURGUN'),
        moving ? '#0ea5e9' : '#f59e0b',
        dark,
        { fontSize: compact ? 7.6 : 8.5, height: 17, padX: 7, dot: true, align: 'right' }
      );

      const floorX = x0 + 14;
      const floorW = w0 - 28;
      const floorH = compact ? 15 : 19;
      const groundY = f.y + pad + topH * 0.67;

      // Material-reactive horizontal track surface
      ctx.save();
      rrect(ctx, floorX, groundY, floorW, floorH, 4);
      const fg = ctx.createLinearGradient(0, groundY, 0, groundY + floorH);
      if (isIce) {
        fg.addColorStop(0, '#bae6fd');
        fg.addColorStop(0.5, '#7dd3fc');
        fg.addColorStop(1, '#0284c7');
      } else if (isRough) {
        fg.addColorStop(0, dark ? '#57534e' : '#a8a29e');
        fg.addColorStop(1, dark ? '#292524' : '#78716c');
      } else {
        fg.addColorStop(0, dark ? '#475569' : '#cbd5e1');
        fg.addColorStop(1, dark ? '#1e293b' : '#94a3b8');
      }
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.clip();

      const scroll = moving ? ((st.t || 0) * clamp(38 + acc * 24, 38, 220)) % 34 : 0;
      if (isIce) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        for (let sx = floorX - scroll; sx < floorX + floorW + 40; sx += 44) {
          ctx.beginPath();
          ctx.moveTo(sx, groundY);
          ctx.lineTo(sx + 16, groundY);
          ctx.lineTo(sx + 6, groundY + floorH);
          ctx.lineTo(sx - 10, groundY + floorH);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.34)' : 'rgba(51,65,85,0.35)';
        ctx.lineWidth = 1.3;
        for (let gx = floorX + 34 - scroll; gx < floorX + floorW + 20; gx += 34) {
          ctx.beginPath();
          ctx.moveTo(gx, groundY);
          ctx.lineTo(gx - 8, groundY + floorH);
          ctx.stroke();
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
        floorX + 6,
        groundY + floorH + 9,
        `600 7.9px ${FONT_UI}`,
        dark ? '#94a3b8' : '#475569',
        'left'
      );

      // Beveled wooden crate shifted slightly left to give dynamometer + pull arrow room
      const cx = x0 + w0 * 0.42;
      const side = clamp((compact ? 48 : 58) + m * (compact ? 2.6 : 3.6), 50, 92);
      const bh = side * 0.78;
      const bx = cx - side * 0.5;
      const by = groundY - bh;
      const midY = by + bh * 0.5;

      drawContactShadow(ctx, cx, groundY + 1.5, side * 0.52, 3.8, 0.32);
      drawWoodBox(ctx, bx, by, side, bh, { tone: 'spruce', radius: 6, grains: 7, cleats: true, shadow: 0 });
      // Recessed dark mass placard on crate face
      const plW = Math.min(side - 14, 52);
      rrect(ctx, cx - plW * 0.5, midY - 10, plW, 20, 4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      richText(ctx, `${fmt(m, 0)} kg`, cx, midY + 0.5, `800 ${compact ? 9.5 : 11.5}px ${FONT_MONO}`, '#fef3c7');

      // Attached calibrated brass spring dynamometer hooked to right wall of crate
      const pullFrac = clamp(fp / 80, 0, 1);
      const hookX = bx + side;
      const dynX = hookX + 12;
      const dynW = clamp(w0 * 0.175, 80, 128);
      const dynH = compact ? 18 : 22;
      const rodExt = pullFrac * (compact ? 14 : 22);
      const ringX = dynX + dynW + rodExt + 6;

      // Brass eye-hook connecting crate to dynamometer casing
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hookX, midY);
      ctx.lineTo(dynX, midY);
      ctx.stroke();
      drawBrassPin(ctx, hookX + 1, midY, 3.2, 'brass');

      // Outer cylindrical brass housing
      drawMetalRect(ctx, dynX, midY - dynH * 0.5, dynW, dynH, { tone: 'brass', radius: 5, rivets: false });
      // Dark slotted scale window
      const winX = dynX + 9;
      const winW = dynW - 18;
      const winH = dynH * 0.46;
      rrect(ctx, winX, midY - winH * 0.5, winW, winH, 2.5);
      ctx.fillStyle = '#09111f';
      ctx.fill();
      // Fine N graduations
      ctx.strokeStyle = 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 0.8;
      for (let tN = 0; tN <= 8; tN++) {
        const tx = winX + (tN / 8) * winW;
        ctx.beginPath();
        ctx.moveTo(tx, midY - winH * 0.5);
        ctx.lineTo(tx, midY - winH * 0.5 + (tN % 2 === 0 ? 4 : 2.5));
        ctx.stroke();
      }
      // Internal helical coil stretching visibly with fPull
      const ptrX = winX + 4 + pullFrac * (winW - 8);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(winX + 1, midY);
      const nCoils = 7;
      for (let i = 0; i < nCoils; i++) {
        const sx = winX + 1 + ((ptrX - winX - 1) * (i + 0.5)) / nCoils;
        ctx.lineTo(sx, midY + (i % 2 === 0 ? -winH * 0.30 : winH * 0.30));
      }
      ctx.lineTo(ptrX, midY);
      ctx.stroke();
      // Sliding red indicator pointer
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ptrX - 1.5, midY - winH * 0.55, 3, winH * 1.1);

      // Sliding chrome draw-rod & pull ring extending right
      drawMetalRect(ctx, dynX + dynW, midY - 2, rodExt + 3, 4, { tone: 'steel', radius: 1.5, bevel: false });
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ringX, midY, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      richText(ctx, `Dinamometre: ${fmt(fp, 0)} N`, dynX + dynW * 0.5, midY + dynH * 0.5 + 9, `600 7.6px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      // Accurate FBD arrow anchors:
      // N anchored at contact base pointing up (slight -4px x offset so shaft stays distinct from G)
      // G anchored at crate center pointing down (+4px x offset)
      // F anchored at pull ring pointing right
      // f_s anchored at bottom-left contact surface pointing left
      const vLenUp = clamp(bh + 18 + nForce * (compact ? 0.28 : 0.44), bh + 22, groundY - (f.y + pad + 38));
      const vLenDn = clamp(bh * 0.5 + 16 + nForce * (compact ? 0.16 : 0.24), bh * 0.5 + 18, f.y + pad + topH - midY - 12);
      const maxPullArrow = Math.max(18, x0 + w0 - ringX - 18);
      const pLen = clamp(pullFrac * maxPullArrow, 0, maxPullArrow);
      const maxFricArrow = Math.max(18, bx - x0 - 18);
      const sLen = clamp((fs / 60) * maxFricArrow, 0, maxFricArrow);

      drawArrowPx(ctx, cx - 5, groundY, cx - 5, groundY - vLenUp, '#22c55e', 3.1, 7.6);
      drawArrowPx(ctx, cx + 5, midY, cx + 5, midY + vLenDn, '#f59e0b', 3.1, 7.6);
      drawBrassPin(ctx, cx - 5, groundY, 2.5, 'emerald');
      drawBrassPin(ctx, cx + 5, midY, 2.5, 'brass');

      drawPill(ctx, cx + 42, Math.max(f.y + pad + 42, groundY - vLenUp + 12), `N = ${fmt(nForce, 0)} N`, '#22c55e', dark, { fontSize: compact ? 8.3 : 9.4, height: 18, padX: 6, mono: true });
      drawPill(ctx, cx + 46, Math.min(f.y + pad + topH - 13, groundY + floorH + 9), `G = ${fmt(nForce, 0)} N`, '#f59e0b', dark, { fontSize: compact ? 8.3 : 9.4, height: 18, padX: 6, mono: true });

      if (pLen > 3) {
        drawArrowPx(ctx, ringX + 4, midY, ringX + 4 + pLen, midY, '#0ea5e9', 3.5, 8.2);
        drawPill(
          ctx,
          clamp(ringX + 4 + pLen * 0.5, ringX + 34, x0 + w0 - 44),
          midY - 19,
          `F = ${fmt(fp, 0)} N`,
          '#0ea5e9',
          dark,
          { fontSize: compact ? 8.3 : 9.5, height: 18, padX: 6, mono: true }
        );
      }
      if (sLen > 3) {
        drawArrowPx(ctx, bx, groundY - 2, bx - sLen, groundY - 2, '#ef4444', 3.3, 7.8);
        drawPill(
          ctx,
          clamp(bx - sLen * 0.5, x0 + 46, bx - 34),
          groundY - 22,
          `f_s = ${fmt(fs, 1)} N`,
          '#ef4444',
          dark,
          { fontSize: compact ? 8.3 : 9.5, height: 18, padX: 6, mono: true }
        );
      }

      // Bottom 3-step guided solution strip
      const sty = f.y + pad * 2 + topH;
      const cw = (w0 - pad * 2) / 3;
      const cols = [
        { t: '1. ADIM: N = m·g', v: `${fmt(m, 0)} × 10 = ${fmt(nForce, 0)} N`, s: 'Düşey denge', c: '#22c55e' },
        { t: '2. ADIM: f_max = μ·N', v: `${fmt(mu, 2)} × ${fmt(nForce, 0)} = ${fmt(fMax, 1)} N`, s: `Etkiyen f_s = ${fmt(fs, 1)} N`, c: '#ef4444' },
        { t: '3. ADIM: a = F_net / m', v: `${fmt(fNet, 1)} / ${fmt(m, 0)} = ${fmt(acc, 2)} m/s²`, s: moving ? 'Sağa hızlanıyor →' : 'Durgun (a = 0)', c: '#0ea5e9' }
      ];
      cols.forEach((c, i) => {
        const cxBox = x0 + i * (cw + pad);
        drawCard(ctx, cxBox, sty, cw, botH, dark, { radius: 10, title: c.t, accent: c.c });
        richText(
          ctx,
          c.v,
          cxBox + cw * 0.5,
          sty + botH * 0.56,
          `700 ${clamp(cw * 0.056, 8.8, 12.6)}px ${FONT_MONO}`,
          dark ? '#f8fafc' : '#0f172a',
          'center',
          'middle',
          cw - 14
        );
        richText(
          ctx,
          c.s,
          cxBox + cw * 0.5,
          sty + botH * 0.81,
          `600 ${compact ? 8.2 : 9.6}px ${FONT_UI}`,
          toneColor(c.c, dark),
          'center',
          'middle',
          cw - 14
        );
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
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
    outcome: 'Çukur ayna ve ince kenarlı mercekte dört temel konum (3f, 2f, 1,5f, 0,6f) için hazır özel ışınları izleyerek görüntünün tür, yön ve boyunu belirler.',
    context: 'İnce kenarlı mercek ve çukur ayna aynı görüntü kurallarına uyar: tek fark aynanın ışığı yansıtması, merceğin ise diğer tarafa kırmasıdır.',
    guide: [
      '1. Özel Işın (Sarı): Asal eksene paralel gelir; odak noktası F’den geçecek şekilde yansır / kırılır.',
      '2. Özel Işın (Mavi): Tepe noktasından yansır / optik merkezden kırılmadan geçer; iki ışının kesiştiği yerde görüntü oluşur.',
      'Işınların kendileri kesişiyorsa görüntü GERÇEK ve TERS; kesikli uzantıları kesişiyorsa SANAL ve DÜZ olur.'
    ],
    steps: [
      'Çukur aynada bölgeyi 3f → 2f → 1,5f olarak odağa yaklaştırın; görüntünün uzaklaşıp büyüdüğünü gözlemleyin.',
      'Bölgeyi 0,6f (odak içi) seçerek ışınların kendilerinin değil uzantılarının kesiştiğini ve düz–büyük (2,5×) görüntü oluştuğunu görün.',
      'Aynı bölgede “İnce Kenarlı Mercek”e geçin; uzaklık ve büyütme sayılarının çukur aynayla birebir aynı kaldığını fark edin.'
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
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const optic = st.optic === 'lens' ? 'lens' : 'concave';
      const z = OPTIC_ZONES[String(st.zone)] || OPTIC_ZONES['3'];
      const focal = clamp(st.focal ?? 15, 10, 25);
      const k = z.k;
      const dgMult = k / (k - 1);
      const m = -dgMult / k;
      const isVirtual = dgMult < 0;

      const f = beginLabFrame(lab, { accent: '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#070f1d' : '#f8fafc',
        dark ? '#0d1a2e' : '#f0f9ff',
        dark ? '#060c18' : '#e2f1fd'
      );

      // Optical breadboard metric dot grid (26 px pitch)
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.12)' : 'rgba(14,116,144,0.12)';
      for (let gx = f.x + 18; gx < f.x + f.w - 14; gx += 26) {
        for (let gy = f.y + 38; gy < f.y + f.h - 46; gy += 26) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      const compact = f.h < 300 || f.w < 540;
      const railY = f.y + f.h - (compact ? 48 : 58);
      const topLim = f.y + (compact ? 36 : 42);
      const ox = f.x + f.w * 0.50;
      const oy = topLim + (railY - topLim) * 0.50;
      const fPx = clamp((f.w - (compact ? 96 : 140)) / 6.2, 46, 126);
      const availHalfY = Math.min(oy - topLim, railY - oy - 6);
      const elH = clamp(availHalfY * 0.90, 48, 138);

      // EXACT UNCLAMPED optical height so rays are strictly straight & intersect precisely at imgY!
      const objH = clamp(
        Math.min(elH * 0.50, (availHalfY - 22) / Math.max(1, Math.abs(m))),
        11,
        48
      );
      const objX = ox - k * fPx;
      const imgX = optic === 'concave' ? ox - dgMult * fPx : ox + dgMult * fPx;
      const objTipY = oy - objH;
      const imgY = oy - objH * m; // Never clamped!

      // Optical bench horizontal rail
      drawOpticalRail(ctx, f.x + 18, f.x + f.w - 18, railY, compact ? 11 : 14, dark, 32);

      // Vertical F / 2F / 3F hairline reference markers
      for (const mult of [-3, -2, -1, 1, 2, 3]) {
        const mx = ox + mult * fPx;
        if (mx < f.x + 22 || mx > f.x + f.w - 22) continue;
        ctx.save();
        ctx.setLineDash([2.5, 4]);
        ctx.strokeStyle = Math.abs(mult) === 1
          ? rgbaFromHex('#f59e0b', dark ? 0.30 : 0.36)
          : (dark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.18)');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, topLim + 4);
        ctx.lineTo(mx, railY);
        ctx.stroke();
        ctx.restore();
      }

      // Principal optical axis
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.52)' : 'rgba(30,41,59,0.54)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(f.x + 18, oy);
      ctx.lineTo(f.x + f.w - 18, oy);
      ctx.stroke();

      // Focal & center dots + labels
      for (const mult of [-3, -2, -1, 1, 2, 3]) {
        const mx = ox + mult * fPx;
        if (mx < f.x + 22 || mx > f.x + f.w - 22) continue;
        const isF = Math.abs(mult) === 1;
        ctx.fillStyle = isF ? '#f59e0b' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(mx, oy, isF ? 3.8 : 2.7, 0, Math.PI * 2);
        ctx.fill();
        const lbl = isF ? 'F' : `${Math.abs(mult)}F`;
        richText(ctx, lbl, mx, oy + 12, `700 ${compact ? 7.8 : 9}px ${FONT_MONO}`, isF ? toneColor('#f59e0b', dark) : (dark ? '#94a3b8' : '#475569'));
      }

      // Element mounting pedestal down to optical rail
      drawMetalRect(ctx, ox - 4, oy + elH - 2, 8, Math.max(4, railY - (oy + elH - 2)), { tone: 'steel', dir: 'h', radius: 1 });
      drawMetalRect(ctx, ox - 14, railY - 4, 28, 5, { tone: 'dark', radius: 2 });

      // Paraxial optical reference plane hairline (where thin-lens/paraxial rays refract/reflect)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', dark ? 0.35 : 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, oy - elH);
      ctx.lineTo(ox, oy + elH);
      ctx.stroke();
      ctx.restore();

      // Silvered hatched concave mirror OR shaded bi-convex glass lens
      if (optic === 'concave') {
        const curveDepth = 9;
        // Diagonal silver backing hatching
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.58)' : 'rgba(71,85,105,0.62)';
        ctx.lineWidth = 1.1;
        const nHatch = 14;
        for (let i = 0; i <= nHatch; i++) {
          const u = i / nHatch;
          const hy = oy - elH + u * (2 * elH);
          const norm = (hy - oy) / elH;
          const hx = ox + (1 - norm * norm) * curveDepth - curveDepth * 0.45;
          ctx.beginPath();
          ctx.moveTo(hx + 2, hy);
          ctx.lineTo(hx + 9, hy - 5);
          ctx.stroke();
        }
        // Metallic backing spine
        ctx.strokeStyle = dark ? '#64748b' : '#334155';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox - curveDepth * 0.45 + 2, oy - elH);
        ctx.quadraticCurveTo(ox + curveDepth * 1.55 + 2, oy, ox - curveDepth * 0.45 + 2, oy + elH);
        ctx.stroke();
        // Specular reflective cyan glass edge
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
        // Diagonal lens glass specular highlight streak
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.moveTo(ox - halfThick * 0.45, oy - elH * 0.72);
        ctx.lineTo(ox - halfThick * 0.08, oy - elH * 0.72);
        ctx.lineTo(ox - halfThick * 0.40, oy + elH * 0.32);
        ctx.lineTo(ox - halfThick * 0.72, oy + elH * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Clipped ray chamber so outgoing diverging virtual rays stay cleanly framed
      ctx.save();
      ctx.beginPath();
      ctx.rect(f.x + 14, topLim, f.w - 28, railY - topLim);
      ctx.clip();

      const focusX = optic === 'concave' ? ox - fPx : ox + fPx;
      // Ray 1 (amber): parallel from object tip to paraxial plane ox, then through focusX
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
        const end1X = ox + dx1 * 2.8;
        const end1Y = objTipY + dy1 * 2.8;
        ctx.lineTo(end1X, end1Y);
        ctx.stroke();
        drawMidArrow(ctx, ox, objTipY, focusX, oy, '#f59e0b', 0.58, 5.8);
      }

      // Ray 2 (cyan): object tip through vertex/optical center (ox, oy)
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
        const end2X = ox + dir * 2.8 * fPx;
        const end2Y = oy + (objH / k) * 2.8;
        ctx.lineTo(end2X, end2Y);
        ctx.stroke();
        drawMidArrow(ctx, objX, objTipY, ox, oy, '#0ea5e9', 0.50, 5.6);
        drawMidArrow(ctx, ox, oy, ox + dir * fPx, oy + objH / k, '#0ea5e9', 0.62, 5.6);

        // Straight collinear dashed back-extensions converging identically at (imgX, imgY)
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

      // Exact intersection focus ring at image tip
      ctx.fillStyle = rgbaFromHex('#a855f7', 0.30);
      ctx.beginPath(); ctx.arc(imgX, imgY, 6.5, 0, Math.PI * 2); ctx.fill();

      // Object green arrow with subtle glowing candle-flame tip accent (upright visual cue)
      drawArrowPx(ctx, objX, oy, objX, objTipY, '#22c55e', 3.6, 8);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(objX, objTipY - 2.2, 2.3, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPill(ctx, clamp(objX, f.x + 36, f.x + f.w - 36), Math.max(topLim + 4, objTipY - 14), 'Cisim', '#22c55e', dark, { fontSize: compact ? 8 : 9.2, height: 17, padX: 6 });

      // Image purple arrow (solid for real, dashed shaft feel via soft alpha glow for virtual)
      if (isVirtual) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(imgX, oy);
        ctx.lineTo(imgX, imgY + 6);
        ctx.stroke();
        ctx.restore();
        drawArrowPx(ctx, imgX, imgY + 12, imgX, imgY, '#a855f7', 3.2, 8.2, { outline: false });
      } else {
        drawArrowPx(ctx, imgX, oy, imgX, imgY, '#a855f7', 3.8, 8.5);
      }
      // Subtle inverted/upright flame dot showing orientation unambiguously
      const flameDir = imgY < oy ? -1 : 1;
      ctx.fillStyle = rgbaFromHex('#fde047', isVirtual ? 0.72 : 0.92);
      ctx.beginPath();
      ctx.ellipse(imgX, imgY + flameDir * 2.2, 2.2, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      drawPill(
        ctx,
        clamp(imgX, f.x + 50, f.x + f.w - 50),
        clamp(imgY + flameDir * 14, topLim + 5, railY - 10),
        isVirtual ? `Sanal (${fmt(Math.abs(m), 1)}×)` : `Gerçek (${fmt(Math.abs(m), 1)}×)`,
        '#a855f7',
        dark,
        { fontSize: compact ? 8 : 9.1, height: 17, padX: 6, mono: true }
      );

      // Top title pill + compact formula badge
      drawPill(ctx, f.x + 14, f.y + 19, `${optic === 'concave' ? 'Çukur Ayna' : 'İnce Kenarlı Mercek'} · ${z.label}`, '#0ea5e9', dark, { fontSize: compact ? 8.1 : 9.8, height: 21, align: 'left' });
      drawPill(ctx, f.x + f.w - 14, f.y + 19, `1/f = 1/d_c + 1/d_g  (f=${fmt(focal, 0)} cm)`, '#f59e0b', dark, { fontSize: compact ? 7.7 : 9, height: 20, mono: true, align: 'right' });

      // Bottom 3 property chips below optical rail
      const chipY = f.y + f.h - (compact ? 17 : 20);
      drawPill(ctx, f.x + f.w * 0.20, chipY, `Tür: ${isVirtual ? 'SANAL' : 'GERÇEK'}`, isVirtual ? '#a855f7' : '#22c55e', dark, { fontSize: compact ? 8.3 : 9.8, height: 20 });
      drawPill(ctx, f.x + f.w * 0.50, chipY, `Yön: ${m >= 0 ? 'DÜZ' : 'TERS'}`, '#0ea5e9', dark, { fontSize: compact ? 8.3 : 9.8, height: 20 });
      const sizeWord = Math.abs(Math.abs(m) - 1) < 0.05 ? 'EŞİT (1×)' : Math.abs(m) > 1 ? `BÜYÜK (${fmt(Math.abs(m), 1)}×)` : `KÜÇÜK (${fmt(Math.abs(m), 1)}×)`;
      drawPill(ctx, f.x + f.w * 0.80, chipY, `Boy: ${sizeWord}`, '#f59e0b', dark, { fontSize: compact ? 8.3 : 9.8, height: 20 });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
