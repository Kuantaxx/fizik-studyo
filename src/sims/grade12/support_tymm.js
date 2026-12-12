/**
 * TYMM Fizik Laboratuvarı — 12. Sınıf Destekleme (Rehberli Pekiştirme) Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Destekleme):
 *  - FİZ.12.1.1-destek : Dik Kuvvetle Tork (τ = F·d) ve Kütle Merkezi
 *  - FİZ.12.2.1-destek : Hazır Veri Tablosuyla Hooke Yasası ve Eğim = k
 *  - FİZ.12.3.3-destek : Su Dalgası Analojisiyle Çift Yarıkta Işık Girişimi
 *  - FİZ.12.4.2-destek : Fotoelektrik Analojisi: GSM Faturası ve 1 Kuruş (Planck)
 *  - FİZ.12.4.4-destek : Diyotun Düz ve Ters Bağlanması (Tek Yönlü Valf)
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
  drawGlassSlab,
  drawMetalRect,
  drawPill,
  drawResistorSymbol,
  drawShadedSphere,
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

const SPRING_DATA = {
  soft: { k: 20, label: 'Yumuşak Yay (k = 20 N/m)', color: '#22c55e' },
  mid: { k: 50, label: 'Orta Yay (k = 50 N/m)', color: '#0ea5e9' },
  stiff: { k: 100, label: 'Sert Yay (k = 100 N/m)', color: '#f59e0b' }
};

function wavelengthHex(nm) {
  if (nm < 445) return '#7c3aed';
  if (nm < 490) return '#2563eb';
  if (nm < 520) return '#06b6d4';
  if (nm < 565) return '#22c55e';
  if (nm < 595) return '#eab308';
  if (nm < 625) return '#f97316';
  return '#ef4444';
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Monotonic spectral mapping by photon energy (50 kr red → 600 kr violet/UV)
function photonEnergyHex(coins) {
  const stops = [
    [50, '#ef4444'],
    [175, '#f59e0b'],
    [275, '#22c55e'],
    [350, '#06b6d4'],
    [450, '#3b82f6'],
    [600, '#a855f7']
  ];
  const c = clamp(coins, 50, 600);
  for (let i = 0; i < stops.length - 1; i++) {
    const [k0, h0] = stops[i];
    const [k1, h1] = stops[i + 1];
    if (c <= k1) {
      const u = (c - k0) / (k1 - k0);
      const a = hexToRgb(h0);
      const b = hexToRgb(h1);
      const r = Math.round(a[0] + (b[0] - a[0]) * u);
      const g = Math.round(a[1] + (b[1] - a[1]) * u);
      const bl = Math.round(a[2] + (b[2] - a[2]) * u);
      return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
    }
  }
  return '#a855f7';
}

// Lazily allocated offscreen buffer for FİZ.12.3.3-destek 2-source scalar ripple tank
let rippleCache = null;
function getRippleBuffer(w = 112, h = 84) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  if (rippleCache && rippleCache.w === w && rippleCache.h === h) return rippleCache;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const octx = canvas.getContext && canvas.getContext('2d');
    if (!octx || typeof octx.createImageData !== 'function' || typeof octx.putImageData !== 'function') return null;
    rippleCache = { canvas, octx, img: octx.createImageData(w, h), w, h };
    return rippleCache;
  } catch {
    return null;
  }
}

function drawPneumaticActuator(ctx, x, topBeamY, len, color, label, compact, dark) {
  const bodyH = clamp(len * 0.42, 16, 30);
  const bodyW = compact ? 15 : 19;
  const bodyTop = topBeamY - len;

  // Foot bumper pressing perpendicularly onto beam top surface
  ctx.fillStyle = color;
  rrect(ctx, x - 7, topBeamY - 4.5, 14, 4.5, 1.5);
  ctx.fill();

  // Polished stainless piston rod
  const rodGrad = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
  rodGrad.addColorStop(0, '#64748b');
  rodGrad.addColorStop(0.45, '#f8fafc');
  rodGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rodGrad;
  ctx.fillRect(x - 2.6, bodyTop + bodyH, 5.2, Math.max(4, len - bodyH - 4.5));

  // Brushed anodized pneumatic cylinder body
  drawMetalRect(ctx, x - bodyW * 0.5, bodyTop, bodyW, bodyH, { tone: 'dark', radius: 3 });
  ctx.fillStyle = color;
  ctx.fillRect(x - bodyW * 0.5 + 1.5, bodyTop + 2.5, bodyW - 3, 3.2);
  ctx.fillRect(x - bodyW * 0.5 + 1.5, bodyTop + bodyH - 5.5, bodyW - 3, 2.8);

  // Force arrow alongside rod emphasizing perpendicular thrust onto the beam
  drawArrowPx(ctx, x, topBeamY - len + bodyH - 1, x, topBeamY - 5, color, 2.8, 6.2);

  // Crisp 90° orthogonality corner square
  const sq = compact ? 7 : 9;
  const dir = x < 0 ? 1 : -1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(dir > 0 ? x : x - sq, topBeamY - sq, sq, sq);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + dir * sq * 0.5, topBeamY - sq * 0.5, 1.15, 0, Math.PI * 2);
  ctx.fill();

  drawPill(ctx, x, bodyTop - 12, label, color, dark, { fontSize: compact ? 7.5 : 8.9, height: compact ? 16 : 18, padX: 6, mono: true });
}

function drawCurvedTorqueArc(ctx, cx, cy, r, isCCW, strength, color, label, dark) {
  const sweep = clamp(0.45 + strength * 0.65, 0.45, 1.05);
  ctx.save();
  ctx.strokeStyle = rgbaFromHex(color, 0.85);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  let startA;
  let endA;
  if (isCCW) {
    startA = Math.PI - 0.30;
    endA = startA - sweep;
    ctx.arc(cx, cy, r, startA, endA, true);
  } else {
    startA = 0.30;
    endA = startA + sweep;
    ctx.arc(cx, cy, r, startA, endA, false);
  }
  ctx.stroke();

  const ax = cx + Math.cos(endA) * r;
  const ay = cy + Math.sin(endA) * r;
  const tang = endA + (isCCW ? -Math.PI * 0.5 : Math.PI * 0.5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax - Math.cos(tang - 0.48) * 6.5, ay - Math.sin(tang - 0.48) * 6.5);
  ctx.lineTo(ax - Math.cos(tang + 0.48) * 6.5, ay - Math.sin(tang + 0.48) * 6.5);
  ctx.closePath();
  ctx.fill();

  const midA = (startA + endA) * 0.5;
  richText(ctx, label, cx + Math.cos(midA) * (r + 16), cy + Math.sin(midA) * (r + 10), `700 8.2px ${FONT_MONO}`, toneColor(color, dark));
  ctx.restore();
}

export const GRADE12_SUPPORT_SIMS = [
  /* =========================================================================
     FİZ.12.1.1-destek : Dik Kuvvetle Tork (τ = F·d) ve Kütle Merkezi
     ========================================================================= */
  {
    code: 'FİZ.12.1.1-destek',
    outcomeCode: 'FİZ.12.1.1',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 12.1 Kuvvet ve Hareket — Destekleme: Yalnızca dik (90°) kuvvetlerle tork ve düzgün tek cismin kütle merkezi',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Dik Kuvvetle Tork (τ = F·d) ve Kütle Merkezi',
    formula: 'τ = F · d  (α = 90°, sin 90° = 1) ,  Denge: F₁·d₁ = F₂·d₂',
    skill: 'FBAB10 • Dik Kuvvetlerle Tork Dengesini Adım Adım Kurma',
    outcome: 'Düzgün türdeş çubukta kütle merkezinin geometrik orta nokta olduğunu görür ve yalnızca çubuğa dik (90°) uygulanan iki kuvvetin tork dengesini kurar.',
    context: 'Açılı kuvvetlere geçmeden önce tahterevalli üzerinde “Kuvvet × Dik Uzaklık” çarpımını ve türdeş çubuğun kendi ağırlığının tam ortadan etki ettiğini pekiştirir.',
    guide: [
      'Düzgün ve türdeş çubuğun kütle/ağırlık merkezi (KM) tam geometrik orta noktasıdır; destek orta noktadaysa çubuğun kendi ağırlığı tork oluşturmaz.',
      'Pnömatik iticiler çubuğa her konumda tam 90° dik bastığı için açı çarpanı 1’dir: yalnızca τ = F · d çarpılır.',
      'Sol tork (saat yönünün tersi, +) ile sağ tork (saat yönü, −) eşitlendiğinde çubuk yatay dengede kalır.'
    ],
    steps: [
      'Varsayılan ayarda 20 N × 3 m = 30 N × 2 m = 60 N·m dengesini görün.',
      'Sağdaki kuvveti 4 m’ye kaydırın ve çubuğun hangi yöne döndüğünü net torkun işaretinden okuyun.',
      'F_sol = 15 N, d_sol = 4 m yapıp sağda F_sağ = 20 N ile dengeyi sağlayan uzaklığı (3 m) bulun.'
    ],
    misconception: 'Daha büyük kuvvetin uzaklıktan bağımsız olarak tahterevalliyi her zaman kendi tarafına eğeceğini sanmak.',
    boundary: 'Yalnızca destek noktası tam ortada (KM üzerinde) olan ağırlığı dengeli türdeş çubuk ve çubuğa bağlı 90° dik kuvvet uygulayıcılar incelenir.',
    legend: [
      { color: '#0ea5e9', label: 'Sol dik kuvvet (F₁ · d₁)' },
      { color: '#f59e0b', label: 'Sağ dik kuvvet (F₂ · d₂)' },
      { color: '#22c55e', label: 'Kütle merkezi (KM)' }
    ],
    controls: [
      { id: 'fLeft', label: 'Sol dik kuvvet (F₁)', min: 5, max: 40, step: 5, default: 20, unit: 'N' },
      { id: 'dLeft', label: 'Sol uzaklık (d₁)', min: 1, max: 5, step: 0.5, default: 3, unit: 'm' },
      { id: 'fRight', label: 'Sağ dik kuvvet (F₂)', min: 5, max: 40, step: 5, default: 30, unit: 'N' },
      { id: 'dRight', label: 'Sağ uzaklık (d₂)', min: 1, max: 5, step: 0.5, default: 2, unit: 'm' }
    ],
    presets: [
      { label: 'Dengede (20×3 = 30×2)', values: { fLeft: 20, dLeft: 3, fRight: 30, dRight: 2 } },
      { label: 'Sağ Ağır Basar', values: { fLeft: 20, dLeft: 2, fRight: 30, dRight: 3 } },
      { label: 'Sol Ağır Basar', values: { fLeft: 35, dLeft: 4, fRight: 20, dRight: 2 } },
      { label: 'Eşit Mesafe Denge', values: { fLeft: 25, dLeft: 3, fRight: 25, dRight: 3 } }
    ],
    probe: {
      question: 'Ortasından destekli düzgün çubuğun soluna destekten 4 m uzağa dik 15 N kuvvet uygulanıyor. Sağdan 3 m uzağa kaç N dik kuvvet uygulanırsa denge sağlanır?',
      options: ['12 N', '15 N', '20 N', '60 N'],
      correct: 2,
      explanation: 'τ_sol = 15 × 4 = 60 N·m. Denge için F₂ × 3 = 60 ⇒ F₂ = 20 N olmalıdır.'
    },
    init(st) {
      st.fLeft = st.fLeft ?? 20;
      st.dLeft = st.dLeft ?? 3;
      st.fRight = st.fRight ?? 30;
      st.dRight = st.dRight ?? 2;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const f1 = clamp(st.fLeft ?? 20, 5, 40);
      const d1 = clamp(st.dLeft ?? 3, 1, 5);
      const f2 = clamp(st.fRight ?? 30, 5, 40);
      const d2 = clamp(st.dRight ?? 2, 1, 5);
      const tLeft = f1 * d1;
      const tRight = f2 * d2;
      const tNet = tLeft - tRight;
      const balanced = Math.abs(tNet) < 0.05;
      const curveFn = (dr) => f1 * d1 - f2 * dr;
      const b = sampleBounds(curveFn, 1, 5, [0, tNet]);
      return {
        metrics: [
          { label: 'Sol Tork (τ₁)', value: fmt(tLeft, 1), unit: 'N·m (+)' },
          { label: 'Sağ Tork (τ₂)', value: fmt(tRight, 1), unit: 'N·m (−)' },
          { label: 'Net Tork (τ_net)', value: fmt(tNet, 1), unit: 'N·m' },
          { label: 'Durum', value: balanced ? 'DENGEDE' : tNet > 0 ? 'SOLA DÖNER' : 'SAĞA DÖNER', unit: '' }
        ],
        headers: ['F₁ (N)', 'd₁ (m)', 'τ₁ (N·m)', 'F₂ (N)', 'd₂ (m)', 'τ₂ (N·m)', 'τ_net'],
        row: [fmt(f1, 0), fmt(d1, 1), fmt(tLeft, 1), fmt(f2, 0), fmt(d2, 1), fmt(tRight, 1), fmt(tNet, 1)],
        note: balanced
          ? `Torklar eşit (${fmt(tLeft, 1)} N·m = ${fmt(tRight, 1)} N·m): çubuk yatay dengededir.`
          : `Dengelemek için sağ uzaklığı d₂ = ${fmt(tLeft / f2, 2)} m yapabilirsiniz.`,
        plot: {
          title: 'Sağ Uzaklığa (d₂) Göre Net Tork',
          xLabel: 'Sağ uzaklık d₂ (m)',
          yLabel: 'Net tork τ_net (N·m)',
          xMin: 1,
          xMax: 5,
          yMin: Math.min(-10, b.yMin),
          yMax: Math.max(10, b.yMax),
          curveFn,
          seriesLabel: 'τ_net = F₁d₁ − F₂d₂',
          point: { x: d2, y: curveFn(d2), label: `${fmt(tNet, 1)} N·m` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const f1 = clamp(st.fLeft ?? 20, 5, 40);
      const d1 = clamp(st.dLeft ?? 3, 1, 5);
      const f2 = clamp(st.fRight ?? 30, 5, 40);
      const d2 = clamp(st.dRight ?? 2, 1, 5);
      const tLeft = f1 * d1;
      const tRight = f2 * d2;
      const tNet = tLeft - tRight;
      const balanced = Math.abs(tNet) < 0.05;

      const f = beginLabFrame(lab, { accent: balanced ? '#22c55e' : '#0ea5e9' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      // Faint technical backdrop dot grid
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.08)' : 'rgba(14,116,144,0.08)';
      for (let gx = f.x + 24; gx < f.x + f.w - 16; gx += 26) {
        for (let gy = f.y + 38; gy < f.y + f.h * 0.78; gy += 26) {
          ctx.fillRect(gx, gy, 1.3, 1.3);
        }
      }

      const compact = f.h < 300 || f.w < 540;
      const cx = f.x + f.w * 0.5;
      const mH = compact ? 42 : 52;
      const my = f.y + f.h - mH - (compact ? 8 : 12);
      const benchH = compact ? 13 : 18;
      const benchY = my - benchH - (compact ? 8 : 12);
      const pedH = clamp(f.h * 0.19, 36, 72);
      const pivY = benchY - pedH;
      const unitPx = clamp((f.w * 0.78) / 10.6, 28, 72);
      const tiltRad = clamp(-tNet * 0.0020, -0.18, 0.18);

      // Subtle oak laboratory workbench base
      drawWoodBox(ctx, f.x + 18, benchY, f.w - 36, benchH, { tone: 'oak', radius: 4, grains: 5, cleats: false, shadow: 4 });
      drawContactShadow(ctx, cx, benchY + 2, 54, 5, 0.36);

      // Horizontal equilibrium reference hairline
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 5.4 * unitPx, pivY);
      ctx.lineTo(cx + 5.4 * unitPx, pivY);
      ctx.stroke();
      ctx.restore();

      // Heavy cast-metal triangular fulcrum pedestal bolted to oak bench
      const baseHalf = compact ? 28 : 38;
      const pedG = ctx.createLinearGradient(cx - baseHalf, pivY, cx + baseHalf, benchY);
      pedG.addColorStop(0, '#64748b');
      pedG.addColorStop(0.45, '#94a3b8');
      pedG.addColorStop(1, '#334155');
      ctx.fillStyle = pedG;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 9, pivY);
      ctx.lineTo(cx + 9, pivY);
      ctx.lineTo(cx + baseHalf, benchY - 6);
      ctx.lineTo(cx - baseHalf, benchY - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawMetalRect(ctx, cx - baseHalf - 8, benchY - 7, (baseHalf + 8) * 2, 7, { tone: 'dark', radius: 2 });
      drawBrassPin(ctx, cx - baseHalf, benchY - 3.5, 2.2, 'steel');
      drawBrassPin(ctx, cx + baseHalf, benchY - 3.5, 2.2, 'steel');

      // Curved sense arc arrows around pivot scaled by torque magnitude
      const arcR = clamp(pedH * 0.78, 30, 56);
      drawCurvedTorqueArc(ctx, cx, pivY, arcR, true, tLeft / 200, '#0ea5e9', '↺ τ₁', dark);
      drawCurvedTorqueArc(ctx, cx, pivY, arcR, false, tRight / 200, '#f59e0b', '↻ τ₂', dark);

      // Vertical dashed KM center-of-mass plumb line passing directly through pivot
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, pivY - 12);
      ctx.lineTo(cx, benchY - 8);
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, cx, pivY + pedH * 0.56, 'KM (0 m)', '#22c55e', dark, { fontSize: compact ? 7.2 : 8.2, height: 15, padX: 5, mono: true });

      // Rotating graduated brushed-steel lever arm + perpendicular (90°) pneumatic push-piston actuators
      ctx.save();
      ctx.translate(cx, pivY);
      ctx.rotate(tiltRad);

      const beamHalf = 5.28 * unitPx;
      const beamH = compact ? 13 : 16;
      drawMetalRect(ctx, -beamHalf, -beamH * 0.5, beamHalf * 2, beamH, { tone: 'steel', radius: 4, rivets: true, rivetInset: 6 });

      // Meter graduations (-5 m to +5 m)
      for (let m = -10; m <= 10; m++) {
        const xm = (m * 0.5) * unitPx;
        const whole = m % 2 === 0;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.lineWidth = m === 0 ? 2.1 : whole ? 1.25 : 0.7;
        ctx.beginPath();
        ctx.moveTo(xm, -beamH * 0.5);
        ctx.lineTo(xm, whole ? beamH * 0.5 : 0);
        ctx.stroke();
        if (whole && m !== 0) {
          richText(ctx, `${Math.abs(m / 2)}m`, xm, beamH * 0.5 + 9, `700 ${compact ? 7.2 : 8.4}px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155');
        }
      }

      // Lever-arm brackets under the beam
      const lX = -d1 * unitPx;
      const rX = d2 * unitPx;
      drawDimBracket(ctx, lX, beamH * 0.5 + 22, 0, beamH * 0.5 + 22, `d₁=${fmt(d1, 1)}m`, toneColor('#0ea5e9', dark), dark);
      drawDimBracket(ctx, 0, beamH * 0.5 + 22, rX, beamH * 0.5 + 22, `d₂=${fmt(d2, 1)}m`, toneColor('#f59e0b', dark), dark);

      // Perpendicular (90°) pneumatic actuators rotating WITH the beam (unambiguous α = 90°)
      const maxAct = clamp(pivY - f.y - (compact ? 48 : 66), 44, 102);
      const lLen = clamp(32 + (f1 / 40) * (maxAct - 32), 32, maxAct);
      const rLen = clamp(32 + (f2 / 40) * (maxAct - 32), 32, maxAct);
      drawPneumaticActuator(ctx, lX, -beamH * 0.5, lLen, '#0ea5e9', `F₁=${fmt(f1, 0)} N`, compact, dark);
      drawPneumaticActuator(ctx, rX, -beamH * 0.5, rLen, '#f59e0b', `F₂=${fmt(f2, 0)} N`, compact, dark);

      // Bolted center brass bearing + green KM pip
      drawBrassPin(ctx, 0, 0, compact ? 5.6 : 7.0, 'brass');
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Top status pill
      drawPill(
        ctx,
        cx,
        f.y + (compact ? 17 : 21),
        balanced
          ? 'DENGEDE (τ₁ = τ₂) · KM tam destek üzerinde'
          : (tNet > 0 ? '↺ SAAT YÖNÜNÜN TERSİNE DÖNER (τ₁ > τ₂)' : '↻ SAAT YÖNÜNDE DÖNER (τ₂ > τ₁)'),
        balanced ? '#22c55e' : '#f59e0b',
        dark,
        { fontSize: compact ? 8.3 : 10.0, height: compact ? 20 : 23, dot: true }
      );

      // 3 crisp recessed bottom digital meters
      const gapM = compact ? 8 : 14;
      const mW = (f.w - 32 - gapM * 2) / 3;
      drawDigitalMeter(ctx, f.x + 16, my, mW, mH, {
        title: `SOL TORK (${fmt(f1, 0)}·${fmt(d1, 1)})`,
        value: fmt(tLeft, 1),
        unit: 'N·m',
        accent: '#0ea5e9',
        dark,
        radius: 7
      });
      drawDigitalMeter(ctx, f.x + 16 + mW + gapM, my, mW, mH, {
        title: 'NET TORK (τ₁ − τ₂)',
        value: fmt(tNet, 1),
        unit: 'N·m',
        accent: balanced ? '#22c55e' : '#ef4444',
        dark,
        radius: 7
      });
      drawDigitalMeter(ctx, f.x + 16 + (mW + gapM) * 2, my, mW, mH, {
        title: `SAĞ TORK (${fmt(f2, 0)}·${fmt(d2, 1)})`,
        value: fmt(tRight, 1),
        unit: 'N·m',
        accent: '#f59e0b',
        dark,
        radius: 7
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.12.2.1-destek : Hazır Veri Tablosuyla Hooke Yasası ve Eğim = k
     ========================================================================= */
  {
    code: 'FİZ.12.2.1-destek',
    outcomeCode: 'FİZ.12.2.1',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 12.2 Enerji — Destekleme: Hazır F–x veri setleri üzerinden adım adım eğim = k analizi',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Hazır Veri Tablosuyla Hooke Yasası ve Eğim = k',
    formula: 'F = k · x  ⇒  k = F / x  (F–x grafiğinin eğimi)',
    skill: 'FBAB8 • Hazır F–x Veri Setinden Yay Sabitini (k) Çıkarma',
    outcome: 'Üç farklı yay için önceden ölçülmüş F–x veri tablosundaki her satırda F/x oranının sabit kaldığını ve yayın sertlik sabiti k’yı verdiğini doğrular.',
    context: 'Doğrudan kuvvet ve uzama ölçümüyle tabloda F/x bölümünü yan yana görmek, Hooke yasasındaki doğrusal orantıyı ve eğim kavramını somutlaştırır.',
    guide: [
      'Her satırda asılan ağırlık 5 N (0,5 kg disk) artarken yayın uzaması da eşit aralıklarla artar.',
      'Uzamayı santimetreden (cm) metreye (m = cm / 100) çevirip F/x bölümü yapıldığında tüm satırlarda aynı k (N/m) sayısı çıkar.',
      'Daha sert yay (büyük k), aynı 15 N kuvvet altında daha az uzar.'
    ],
    steps: [
      'Ölçüm satırını 1’den 5’e kaydırın; sağdaki tabloda F ve x değişse de F/x sütununun hep 50 N/m kaldığını görün.',
      'Yumuşak (20 N/m) ve sert (100 N/m) yay arasında geçiş yapıp aynı ağırlıkta (15 N) uzama miktarını karşılaştırın.',
      'Metre–santimetre dönüşümünü (0,30 m = 30 cm) kontrol ederek N/m biriminin nasıl elde edildiğini inceleyin.'
    ],
    misconception: 'Yaya daha ağır cisim asıldığında yay sabiti k’nın büyüdüğünü sanmak veya F/x hesaplarken cm değerini metreye çevirmeyi unutmak.',
    boundary: 'Tüm hazır ölçüm noktaları yayın esneklik sınırı içindedir ve g = 10 m/s² kabul edilir.',
    legend: [
      { color: '#0ea5e9', label: 'Doğrusal ilişki F = k·x' },
      { color: '#22c55e', label: 'Seçili tablo satırı' }
    ],
    controls: [
      {
        id: 'springKey',
        type: 'select',
        label: 'Hazır deney veri seti',
        default: 'mid',
        options: [
          { value: 'soft', label: 'Yumuşak Yay (k = 20 N/m)' },
          { value: 'mid', label: 'Orta Yay (k = 50 N/m)' },
          { value: 'stiff', label: 'Sert Yay (k = 100 N/m)' }
        ]
      },
      { id: 'rowIdx', label: 'Tablo ölçüm satırı', min: 1, max: 5, step: 1, default: 3, unit: '. satır' }
    ],
    presets: [
      { label: 'Orta Yay · 3. Satır (15 N)', values: { springKey: 'mid', rowIdx: 3 } },
      { label: 'Yumuşak Yay · 2. Satır', values: { springKey: 'soft', rowIdx: 2 } },
      { label: 'Sert Yay · 5. Satır (25 N)', values: { springKey: 'stiff', rowIdx: 5 } }
    ],
    probe: {
      question: 'Hazır bir Hooke yasası tablosunda 15 N kuvvet uygulandığında 30 cm uzayan yayın sabiti k kaç N/m’dir?',
      options: ['0,5 N/m', '4,5 N/m', '50 N/m', '450 N/m'],
      correct: 2,
      explanation: 'Önce uzama metreye çevrilir: x = 30 cm = 0,30 m. Sonra k = F / x = 15 / 0,30 = 50 N/m bulunur.'
    },
    init(st) {
      st.springKey = st.springKey ?? 'mid';
      st.rowIdx = st.rowIdx ?? 3;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const sp = SPRING_DATA[String(st.springKey)] || SPRING_DATA.mid;
      const idx = Math.round(clamp(st.rowIdx ?? 3, 1, 5));
      const fVal = idx * 5;
      const xM = fVal / sp.k;
      const xMax = 25 / sp.k;
      const curveFn = (x) => sp.k * x;
      return {
        metrics: [
          { label: 'Yay Sabiti (F/x)', value: fmt(sp.k, 0), unit: 'N/m' },
          { label: 'Asılan Kuvvet (F)', value: fmt(fVal, 0), unit: 'N' },
          { label: 'Uzama (x)', value: fmt(xM, 2), unit: `m (${fmt(xM * 100, 0)} cm)` },
          { label: 'Satır', value: `${idx} / 5`, unit: '' }
        ],
        headers: ['Satır', 'Kütle (kg)', 'F (N)', 'x (cm)', 'x (m)', 'Eğim = F/x (N/m)'],
        row: [String(idx), fmt(idx * 0.5, 1), fmt(fVal, 0), fmt(xM * 100, 1), fmt(xM, 2), fmt(sp.k, 0)],
        note: `Hesap: k = ${fmt(fVal, 0)} N / ${fmt(xM, 2)} m = ${fmt(sp.k, 0)} N/m. Tablodaki 5 satırın tamamı aynı oranı verir.`,
        plot: {
          title: 'Hazır Veri F–x Grafiği (Doğrunun Eğimi = k)',
          xLabel: 'Uzama x (m)',
          yLabel: 'Kuvvet F (N)',
          xMin: 0,
          xMax,
          yMin: 0,
          yMax: 28,
          curveFn,
          seriesLabel: `Eğim k = ${fmt(sp.k, 0)} N/m`,
          point: { x: xM, y: curveFn(xM), label: `(${fmt(xM, 2)} m, ${fmt(fVal, 0)} N)` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const sp = SPRING_DATA[String(st.springKey)] || SPRING_DATA.mid;
      const idx = Math.round(clamp(st.rowIdx ?? 3, 1, 5));
      const fVal = idx * 5;
      const xM = fVal / sp.k;
      const xCm = xM * 100;

      const f = beginLabFrame(lab, { accent: sp.color });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.017, 8, 14);
      const leftW = (f.w - pad * 3) * 0.36;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      // Left: Laboratory retort stand + vertical cm ruler + 3D helical spring + stacked brass slotted discs
      drawCard(ctx, lx, topY, leftW, hBox, dark, {
        radius: 12,
        title: 'STATİF, YAY VE CETVEL',
        accent: sp.color
      });

      const baseY = topY + hBox - (compact ? 22 : 28);
      const poleX = lx + clamp(leftW * 0.16, 20, 34);
      const scx = lx + leftW * 0.45;
      const rulerX = lx + leftW * 0.70;
      const rulerW = compact ? 22 : 27;
      const armY = topY + (compact ? 38 : 46);

      // Oak retort base + brushed steel vertical pole + top crossbar & bosshead clamp
      drawContactShadow(ctx, lx + leftW * 0.48, baseY + 12, leftW * 0.40, 4, 0.30);
      drawWoodBox(ctx, lx + 12, baseY, leftW - 24, compact ? 12 : 16, { tone: 'walnut', radius: 4, grains: 4, cleats: false, shadow: 3 });
      drawMetalRect(ctx, poleX - 3.5, armY - 8, 7, baseY - armY + 8, { tone: 'steel', dir: 'h', radius: 2 });
      drawMetalRect(ctx, poleX - 4, armY - 4, rulerX + rulerW * 0.45 - poleX, 7.5, { tone: 'aluminum', radius: 2 });
      drawMetalRect(ctx, poleX - 7.5, armY - 7.5, 15, 15, { tone: 'dark', radius: 3 });
      drawBrassPin(ctx, poleX, armY, 2.7, 'brass');
      drawBrassPin(ctx, scx, armY + 3.5, 2.5, 'steel');

      // Spring unloaded zero hook reference & cm scale (0..130 cm so soft yay 125 cm fits comfortably)
      const hookTopY = armY + 5;
      const baseLen = clamp((baseY - hookTopY) * 0.18, 22, 46);
      const zeroY = hookTopY + baseLen;
      const maxScaleCm = 130;
      const stackMaxH = 5 * (compact ? 5.6 : 7.4) + 12;
      const rulerLenPx = Math.max(54, baseY - zeroY - stackMaxH - 6);
      const pxPerCm = rulerLenPx / maxScaleCm;
      const endY = zeroY + xCm * pxPerCm;

      // Vertical beveled brass-edged centimeter ruler zeroed precisely at zeroY
      drawMetalRect(ctx, rulerX, zeroY - 6, rulerW, rulerLenPx + 12, { tone: 'brass', dir: 'h', radius: 2.5 });
      ctx.fillStyle = dark ? '#fefce8' : '#ffffff';
      ctx.fillRect(rulerX + 1.5, zeroY - 4, rulerW - 3, rulerLenPx + 8);
      for (let cm = 0; cm <= 125; cm += 5) {
        const ry = zeroY + cm * pxPerCm;
        const maj = cm % 25 === 0;
        const med = cm % 10 === 0;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = maj ? 1.15 : 0.65;
        ctx.beginPath();
        ctx.moveTo(rulerX + 1.5, ry);
        ctx.lineTo(rulerX + 1.5 + (maj ? 8.5 : med ? 5.8 : 3.5), ry);
        ctx.stroke();
        if (maj) {
          richText(ctx, `${cm}`, rulerX + rulerW - 3, ry, `700 ${compact ? 6.2 : 7.2}px ${FONT_MONO}`, '#0f172a', 'right');
        }
      }
      richText(ctx, 'cm', rulerX + rulerW * 0.5, zeroY - 12, `700 6.8px ${FONT_MONO}`, dark ? '#fde68a' : '#78350f');

      // Zero dashed reference line from unloaded hook to ruler 0 cm
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.5)' : 'rgba(71,85,105,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scx - 16, zeroY);
      ctx.lineTo(rulerX + 2, zeroY);
      ctx.stroke();
      ctx.restore();

      // 3D dual-pass shaded helical spring via lab.drawSpring
      const pTop = lab.toWorld(scx, hookTopY);
      const pEnd = lab.toWorld(scx, endY);
      const coilW = sp.k === 100 ? 0.38 : sp.k === 50 ? 0.32 : 0.27;
      if (typeof lab.drawSpring === 'function') {
        lab.drawSpring(pTop.x, pTop.y, pEnd.x, pEnd.y, 11, coilW, sp.color);
      } else {
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(scx, hookTopY);
        ctx.lineTo(scx, endY);
        ctx.stroke();
      }

      // Red horizontal pointer needle attached to moving hook pointing cleanly to ruler reading
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(scx, endY);
      ctx.lineTo(rulerX + 1, endY);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(rulerX + 4, endY);
      ctx.lineTo(rulerX - 3, endY - 3.2);
      ctx.lineTo(rulerX - 3, endY + 3.2);
      ctx.closePath();
      ctx.fill();

      // Vertical hanger rod + individually stacked glossy brass 0.5 kg (5 N) slotted discs
      const discH = compact ? 5.6 : 7.4;
      const discW = compact ? 28 : 36;
      const stackH = idx * discH;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(scx, endY);
      ctx.lineTo(scx, endY + 7 + stackH + 3);
      ctx.stroke();
      for (let d = 0; d < idx; d++) {
        const dy = endY + 7 + d * discH;
        const dg = ctx.createLinearGradient(scx - discW * 0.5, dy, scx + discW * 0.5, dy);
        dg.addColorStop(0, '#92400e');
        dg.addColorStop(0.28, '#fde047');
        dg.addColorStop(0.58, '#f59e0b');
        dg.addColorStop(1, '#78350f');
        ctx.fillStyle = dg;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 0.75;
        rrect(ctx, scx - discW * 0.5, dy, discW, discH - 0.6, 2);
        ctx.fill();
        ctx.stroke();
      }
      // Hanger pan foot
      drawMetalRect(ctx, scx - discW * 0.5 - 2, endY + 7 + stackH, discW + 4, 3.2, { tone: 'steel', radius: 1 });
      richText(ctx, `${idx}×5N = ${fVal} N`, scx, Math.min(baseY - 6, endY + 17 + stackH), `700 ${compact ? 7.0 : 8.1}px ${FONT_MONO}`, dark ? '#fde68a' : '#78350f');

      // Right: 5-row dataset table + embedded F–x scatter/best-fit sparkline + digital meter
      const rx = lx + leftW + pad;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: `HAZIR VERİ SETİ · ${sp.label.toUpperCase()}`,
        accent: '#0ea5e9'
      });

      const mH = compact ? 38 : 48;
      const sparkH = compact ? 64 : 84;
      const tableTop = topY + (compact ? 29 : 34);
      const tableBot = topY + hBox - mH - sparkH - 22;
      const colsX = [0.09, 0.23, 0.40, 0.58, 0.79].map((p) => rx + rightW * p);
      const headers = ['#', 'm (kg)', 'F (N)', 'x (cm / m)', 'F / x'];
      const hy = tableTop + 6;
      headers.forEach((h, i) => {
        richText(ctx, h, colsX[i], hy, `700 ${compact ? 7.4 : 8.7}px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      });

      const rowH = Math.max(15, (tableBot - hy - 10) / 5);
      for (let i = 1; i <= 5; i++) {
        const yy = hy + 10 + (i - 0.5) * rowH;
        const active = i === idx;
        ctx.fillStyle = active
          ? rgbaFromHex(sp.color, dark ? 0.28 : 0.18)
          : (i % 2 === 0 ? (dark ? 'rgba(30,41,59,0.38)' : 'rgba(226,232,240,0.42)') : 'transparent');
        rrect(ctx, rx + 10, yy - rowH * 0.43, rightW - 20, rowH * 0.86, 5);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        const rf = i * 5;
        const rxm = rf / sp.k;
        const rFont = `${active ? '800' : '600'} ${compact ? 7.6 : 9.2}px ${FONT_MONO}`;
        const colMain = dark ? '#f8fafc' : '#0f172a';
        richText(ctx, String(i), colsX[0], yy, rFont, colMain);
        richText(ctx, fmt(i * 0.5, 1), colsX[1], yy, rFont, colMain);
        richText(ctx, fmt(rf, 0), colsX[2], yy, rFont, colMain);
        richText(ctx, `${fmt(rxm * 100, 0)} / ${fmt(rxm, 2)}`, colsX[3], yy, rFont, colMain);
        richText(ctx, `${fmt(sp.k, 0)} N/m`, colsX[4], yy, rFont, toneColor(sp.color, dark));
      }

      // Embedded F–x scatter & best-fit collinearity sparkline confirming constant slope k
      const spX = rx + 12;
      const spY = tableBot + 6;
      const spW = rightW - 24;
      ctx.fillStyle = dark ? 'rgba(6,14,26,0.68)' : 'rgba(255,255,255,0.86)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(14,165,233,0.24)';
      ctx.lineWidth = 1;
      rrect(ctx, spX, spY, spW, sparkH, 7);
      ctx.fill();
      ctx.stroke();

      const pgX = spX + 34;
      const pgY = spY + sparkH - 16;
      const pgW = spW - 48;
      const pgH = sparkH - 28;
      const xMaxM = 1.25; // fixed physical axis so softer/stiffer slope visually tilts steeper!
      const psx = (xm) => pgX + (xm / xMaxM) * pgW;
      const psy = (fv) => pgY - (fv / 28) * pgH;

      // Subtle axes
      ctx.strokeStyle = dark ? 'rgba(203,213,225,0.55)' : 'rgba(51,65,85,0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pgX, pgY - pgH);
      ctx.lineTo(pgX, pgY);
      ctx.lineTo(pgX + pgW, pgY);
      ctx.stroke();

      // Ghost comparison lines for the other two springs so slope contrast is instant
      for (const [key, item] of Object.entries(SPRING_DATA)) {
        if (key === String(st.springKey)) continue;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = rgbaFromHex(item.color, 0.30);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(psx(0), psy(0));
        ctx.lineTo(psx(25 / item.k), psy(25));
        ctx.stroke();
        ctx.restore();
      }

      // Active best-fit line F = k · x + all 5 measured scatter dots
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(psx(0), psy(0));
      ctx.lineTo(psx(25 / sp.k), psy(25));
      ctx.stroke();
      for (let i = 1; i <= 5; i++) {
        const rf = i * 5;
        const rxm = rf / sp.k;
        ctx.fillStyle = i === idx ? '#ef4444' : sp.color;
        ctx.strokeStyle = dark ? '#0b1526' : '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(psx(rxm), psy(rf), i === idx ? 4.4 : 2.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      richText(ctx, 'F (N)', pgX - 4, pgY - pgH + 4, `600 6.8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
      richText(ctx, '25', pgX - 4, psy(25), `600 6.5px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
      richText(ctx, 'x (m) · 0 → 1,25', pgX + pgW, pgY + 9, `600 6.8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
      richText(ctx, `Eğim = ${sp.k} N/m (doğrusal)`, pgX + pgW - 2, spY + 9, `700 ${compact ? 6.8 : 7.8}px ${FONT_MONO}`, toneColor(sp.color, dark), 'right');

      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH - 9, rightW - 24, mH, {
        title: 'SEÇİLİ SATIRDA EĞİM (k = F / x)',
        value: `${fmt(fVal, 0)} / ${fmt(xM, 2)} = ${fmt(sp.k, 0)}`,
        unit: 'N/m',
        accent: sp.color,
        dark,
        radius: 7
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.12.3.3-destek : Su Dalgası Analojisiyle Çift Yarıkta Işık Girişimi
     ========================================================================= */
  {
    code: 'FİZ.12.3.3-destek',
    outcomeCode: 'FİZ.12.3.3',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 12.3 Dalgalar — Destekleme: Mekanik dalga girişimi ile ışık girişimi yan yana analoji düzeneği',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Su Dalgası Analojisiyle Çift Yarıkta Işık Girişimi',
    formula: 'Δx = (λ · L) / d  ·  Katar ↔ Aydınlık  ·  Düğüm ↔ Karanlık',
    skill: 'FBAB5 • Mekanik Dalga Girişimiyle Işık Girişimini Analojiyle Eşleştirme',
    outcome: 'Su leğenindeki iki kaynaklı girişim desenini Young çift yarık ışık ekranıyla yan yana görerek katar–aydınlık ve düğüm–karanlık eşleştirmesini kavrar.',
    context: 'Işık dalgaları çıplak gözle görülemeyecek kadar küçüktür; ancak su leğenindeki halkaların üst üste binmesiyle tamamen aynı girişim kuralını izler.',
    guide: [
      'Su leğeninde Tepe + Tepe (veya Çukur + Çukur) yapıcı girişimle KATAR oluşturur; ışık ekranındaki karşılığı AYDINLIK SAÇAKTIR.',
      'Su leğeninde Tepe + Çukur yıkıcı girişimle DÜĞÜM (durgun nokta) oluşturur; ışık ekranındaki karşılığı KARANLIK SAÇAKTIR.',
      'Dalga boyu (λ) veya perde uzaklığı (L) büyüdükçe hem katarlar hem ışık saçakları aynı anda genişler; yarık aralığı (d) büyüdükçe sıklaşır.'
    ],
    steps: [
      'Dalga boyunu 420 nm (mor) → 680 nm (kırmızı) yapıp soldaki su halkalarının ve sağdaki saçakların birlikte genişlediğini izleyin.',
      'Yarık/kaynak aralığını (d) 0,20 mm’den 0,55 mm’ye çıkararak iki desenin de eşzamanlı sıklaştığını görün.',
      'Ortadaki eşleştirme kartından katar/düğüm ile aydınlık/karanlık karşılıklarını kontrol edin.'
    ],
    misconception: 'Işığın çift yarıktan geçince ekranda yalnızca 2 aydınlık çizgi oluşturacağını veya yarık aralığı büyüyünce saçakların genişleyeceğini sanmak.',
    boundary: 'Eş fazlı iki özdeş kaynak için küçük açı yaklaşımı (Δx = λL/d) kullanılır; sol su leğeni görsel ölçekle senkronize edilmiştir.',
    legend: [
      { color: '#22c55e', label: 'Katar ↔ Aydınlık saçak' },
      { color: '#64748b', label: 'Düğüm ↔ Karanlık saçak' },
      { color: '#0ea5e9', label: 'Su dalgası tepeleri' }
    ],
    controls: [
      { id: 'lambdaNm', label: 'Dalga boyu (λ)', min: 400, max: 700, step: 20, default: 560, unit: 'nm' },
      { id: 'slitMm', label: 'Kaynak / yarık aralığı (d)', min: 0.15, max: 0.6, step: 0.05, default: 0.3, unit: 'mm' },
      { id: 'screenM', label: 'Perde uzaklığı (L)', min: 0.8, max: 2.4, step: 0.2, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Yeşil Işık (540 nm)', values: { lambdaNm: 540, slitMm: 0.3, screenM: 1.6 } },
      { label: 'Kırmızı · Geniş Saçak', values: { lambdaNm: 680, slitMm: 0.2, screenM: 2.0 } },
      { label: 'Mor · Sık Saçak', values: { lambdaNm: 420, slitMm: 0.5, screenM: 1.2 } }
    ],
    probe: {
      question: 'Su leğenindeki iki kaynaklı girişim ile Young çift yarık deneyi arasındaki analojide “düğüm çizgisi” ışık ekranında neye karşılık gelir?',
      options: ['Merkezî aydınlık saçak', 'Karanlık saçak', 'Işık kaynağı', 'En parlak tepe'],
      correct: 1,
      explanation: 'Düğüm çizgilerinde tepe ve çukur birbirini sönümler (yıkıcı girişim); bunun ışık ekranındaki karşılığı karanlık saçaktır.'
    },
    init(st) {
      st.lambdaNm = st.lambdaNm ?? 560;
      st.slitMm = st.slitMm ?? 0.3;
      st.screenM = st.screenM ?? 1.6;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const lam = clamp(st.lambdaNm ?? 560, 400, 700);
      const d = clamp(st.slitMm ?? 0.3, 0.15, 0.6);
      const L = clamp(st.screenM ?? 1.6, 0.8, 2.4);
      const dxMm = ((lam * 1e-9 * L) / (d * 1e-3)) * 1000;
      const curveFn = (l) => ((l * 1e-9 * L) / (d * 1e-3)) * 1000;
      const b = sampleBounds(curveFn, 400, 700, [0, dxMm]);
      return {
        metrics: [
          { label: 'Saçak Genişliği (Δx)', value: fmt(dxMm, 2), unit: 'mm' },
          { label: 'Dalga Boyu (λ)', value: fmt(lam, 0), unit: 'nm' },
          { label: 'Yarık Aralığı (d)', value: fmt(d, 2), unit: 'mm' },
          { label: 'Perde (L)', value: fmt(L, 1), unit: 'm' }
        ],
        headers: ['λ (nm)', 'd (mm)', 'L (m)', 'Δx (mm)'],
        row: [fmt(lam, 0), fmt(d, 2), fmt(L, 1), fmt(dxMm, 2)],
        note: `Su leğenindeki ardışık iki katar arası mesafe ile ışık ekranındaki Δx = ${fmt(dxMm, 2)} mm aynı λ·L/d oranına uyar.`,
        plot: {
          title: 'Dalga Boyuna Göre Saçak Genişliği (Δx = λL/d)',
          xLabel: 'Dalga boyu λ (nm)',
          yLabel: 'Saçak genişliği Δx (mm)',
          xMin: 400,
          xMax: 700,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          seriesLabel: 'Δx(λ)',
          point: { x: lam, y: curveFn(lam), label: `${fmt(dxMm, 2)} mm` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const lam = clamp(st.lambdaNm ?? 560, 400, 700);
      const d = clamp(st.slitMm ?? 0.3, 0.15, 0.6);
      const L = clamp(st.screenM ?? 1.6, 0.8, 2.4);
      const dxMm = ((lam * 1e-9 * L) / (d * 1e-3)) * 1000;
      const lightHex = wavelengthHex(lam);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: lightHex });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#07101f' : '#f1f5f9',
        dark ? '#0e1a2e' : '#e2e8f0',
        dark ? '#060c18' : '#dbeafe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.014, 6, 12);
      const tankW = (f.w - pad * 4) * 0.43;
      const midW = (f.w - pad * 4) * 0.23;
      const scrW = f.w - pad * 4 - tankW - midW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      // Left: True animated 2-source scalar ripple tank wavefield (with headless fallback)
      drawCard(ctx, lx, topY, tankW, hBox, dark, {
        radius: 11,
        title: '1. SU LEĞENİ (İKİ KAYNAK)',
        accent: '#0ea5e9'
      });
      const tx = lx + 9;
      const ty = topY + 29;
      const tw = tankW - 18;
      const th = hBox - 40;
      const sepFrac = clamp(0.18 + ((d - 0.15) / 0.45) * 0.30, 0.18, 0.48);
      const s1y = ty + th * (0.5 - sepFrac * 0.5);
      const s2y = ty + th * (0.5 + sepFrac * 0.5);
      const sx0 = tx + Math.max(18, tw * 0.11);
      const lamFrac = 0.068 + ((lam - 400) / 300) * 0.062; // wavelength relative to tank width

      ctx.save();
      rrect(ctx, tx, ty, tw, th, 8);
      ctx.fillStyle = '#04182b';
      ctx.fill();
      ctx.clip();

      const buf = getRippleBuffer(112, 84);
      if (buf) {
        const { canvas, octx, img, w: bw, h: bh } = buf;
        const data = img.data;
        const bsx = bw * 0.11;
        const bs1y = bh * (0.5 - sepFrac * 0.5);
        const bs2y = bh * (0.5 + sepFrac * 0.5);
        const kWave = (2 * Math.PI) / (bw * lamFrac);
        const omegaT = t * 5.2;
        const aspect = th / Math.max(1, tw);
        let ptr = 0;
        for (let py = 0; py < bh; py++) {
          const dy1 = (py - bs1y) * aspect * (bw / bh);
          const dy2 = (py - bs2y) * aspect * (bw / bh);
          for (let px = 0; px < bw; px++) {
            const dxS = px - bsx;
            const r1 = Math.hypot(dxS, dy1);
            const r2 = Math.hypot(dxS, dy2);
            const env1 = 1 / (1 + r1 * 0.009);
            const env2 = 1 / (1 + r2 * 0.009);
            const val = (Math.cos(kWave * r1 - omegaT) * env1 + Math.cos(kWave * r2 - omegaT) * env2) * 0.5;
            const ampAbs = Math.abs(val);
            const crest = Math.max(0, val);
            // Rich teal-navy trough to sunlit aqua constructive crest
            data[ptr++] = Math.round(5 + crest * 120 + (crest > 0.72 ? (crest - 0.72) * 280 : 0));
            data[ptr++] = Math.round(24 + ampAbs * 115 + crest * 98);
            data[ptr++] = Math.round(48 + ampAbs * 135 + crest * 72);
            data[ptr++] = 255;
          }
        }
        octx.putImageData(img, 0, 0);
        ctx.drawImage(canvas, tx, ty, tw, th);
      } else {
        // Headless fallback: crisp concentric wavefront rings + central katar/düğüm lines
        const ringStep = clamp(tw * lamFrac, 10, 26);
        const phase = (t * 26) % ringStep;
        for (const sy of [s1y, s2y]) {
          for (let rPx = phase; rPx < tw + 60; rPx += ringStep) {
            ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.46);
            ctx.lineWidth = 1.45;
            ctx.beginPath();
            ctx.arc(sx0, sy, rPx, -Math.PI * 0.55, Math.PI * 0.55);
            ctx.stroke();
          }
        }
      }

      // Subtle centerline katar (A₀) & first nodal guide overlays on right half of tank
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(34,197,94,0.52)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx0, ty + th * 0.5);
      ctx.lineTo(tx + tw, ty + th * 0.5);
      ctx.stroke();
      ctx.restore();

      // Barrier strip holding twin brass wave oscillators K₁ and K₂
      drawMetalRect(ctx, tx, ty, Math.max(8, sx0 - tx - 3), th, { tone: 'dark', dir: 'h' });
      drawBrassPin(ctx, sx0, s1y, 4.8, 'brass');
      drawBrassPin(ctx, sx0, s2y, 4.8, 'brass');
      richText(ctx, 'K₁', sx0 + 13, s1y, `800 8.0px ${FONT_MONO}`, '#fef08a');
      richText(ctx, 'K₂', sx0 + 13, s2y, `800 8.0px ${FONT_MONO}`, '#fef08a');
      richText(ctx, 'Merkez Katarı', tx + tw - 5, ty + th * 0.5 - 8, `700 7.1px ${FONT_UI}`, '#86efac', 'right');
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.40)' : 'rgba(2,132,199,0.45)';
      ctx.lineWidth = 1.3;
      rrect(ctx, tx, ty, tw, th, 8);
      ctx.stroke();

      // Middle: Analogy bridge cards
      const mx = lx + tankW + pad;
      drawCard(ctx, mx, topY, midW, hBox, dark, {
        radius: 11,
        title: 'ANALOJİ',
        accent: '#f59e0b'
      });
      const pairs = [
        { a: 'K₁ ve K₂', b: 'Çift yarık (d)', c: '#0ea5e9' },
        { a: 'Tepe + Tepe', b: 'Aydınlık saçak', c: '#22c55e' },
        { a: 'Tepe + Çukur', b: 'Karanlık saçak', c: '#64748b' },
        { a: 'Katar aralığı', b: `Δx=${fmt(dxMm, 2)}mm`, c: '#f59e0b' }
      ];
      const pGap = compact ? 5 : 8;
      const pH = clamp((hBox - 42 - pGap * 3) / 4, 28, 56);
      pairs.forEach((p, i) => {
        const py = topY + 31 + i * (pH + pGap);
        ctx.fillStyle = rgbaFromHex(p.c, dark ? 0.18 : 0.12);
        ctx.strokeStyle = p.c;
        ctx.lineWidth = 1.25;
        rrect(ctx, mx + 7, py, midW - 14, pH, 7);
        ctx.fill();
        ctx.stroke();
        richText(ctx, p.a, mx + midW * 0.5, py + pH * 0.34, `700 ${compact ? 7.3 : 8.7}px ${FONT_UI}`, dark ? '#f1f5f9' : '#0f172a', 'center', 'middle', midW - 22);
        richText(ctx, `⇄ ${p.b}`, mx + midW * 0.5, py + pH * 0.72, `700 ${compact ? 7.1 : 8.4}px ${FONT_UI}`, toneColor(p.c, dark), 'center', 'middle', midW - 22);
      });

      // Right: Young double-slit intensity screen + synced cos² intensity trace curve
      const rx = mx + midW + pad;
      drawCard(ctx, rx, topY, scrW, hBox, dark, {
        radius: 11,
        title: '2. IŞIK EKRANI',
        accent: lightHex
      });

      const innerPad = compact ? 9 : 12;
      const ey = topY + 30;
      const eh = hBox - (compact ? 62 : 70);
      const totalInnerW = scrW - innerPad * 2;
      const bandW = totalInnerW * 0.68;
      const traceW = totalInnerW - bandW - 6;
      const ex = rx + innerPad;
      const traceX = ex + bandW + 6;

      ctx.save();
      rrect(ctx, ex, ey, bandW, eh, 6);
      ctx.fillStyle = '#030712';
      ctx.fill();
      ctx.clip();

      const dxPx = clamp(dxMm * (compact ? 6.8 : 9.6), 11, eh * 0.42);
      const midY = ey + eh * 0.5;
      const bands = 96;
      const sliceH = eh / bands;
      for (let i = 0; i < bands; i++) {
        const yCenter = ey + (i + 0.5) * sliceH;
        const cVal = Math.cos((Math.PI * (yCenter - midY)) / dxPx);
        const intensity = cVal * cVal;
        ctx.fillStyle = rgbaFromHex(lightHex, intensity);
        ctx.fillRect(ex + 1, ey + i * sliceH, bandW - 2, sliceH + 0.7);
      }

      // Subtle A₀, A₁, K₁ fringe labels directly on left margin
      const markFringe = (y, lbl, col) => {
        if (y < ey + 8 || y > ey + eh - 8) return;
        ctx.strokeStyle = rgbaFromHex(col, 0.78);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ex + 2, y);
        ctx.lineTo(ex + 12, y);
        ctx.stroke();
        richText(ctx, lbl, ex + 14, y, `700 6.9px ${FONT_MONO}`, col, 'left');
      };
      markFringe(midY, 'A₀', '#ffffff');
      markFringe(midY - dxPx, 'A₁', '#fef08a');
      markFringe(midY - dxPx * 0.5, 'K₁', '#cbd5e1');
      ctx.restore();

      ctx.strokeStyle = rgbaFromHex(lightHex, 0.58);
      ctx.lineWidth = 1.2;
      rrect(ctx, ex, ey, bandW, eh, 6);
      ctx.stroke();

      // Vertical Δx bracket when fringes are wide enough
      if (dxPx >= 17 && midY + dxPx < ey + eh - 6) {
        drawDimBracket(ctx, ex + bandW - 14, midY, ex + bandW - 14, midY + dxPx, 'Δx', '#ffffff', true, 0);
      }

      // Subtle right-edge cos²(φ/2) optical intensity profile graph
      ctx.fillStyle = dark ? 'rgba(3,7,18,0.68)' : 'rgba(15,23,42,0.84)';
      rrect(ctx, traceX, ey, traceW, eh, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(traceX + 2, ey);
      for (let i = 0; i <= 96; i++) {
        const yy = ey + (eh * i) / 96;
        const cVal = Math.cos((Math.PI * (yy - midY)) / dxPx);
        const xx = traceX + 2 + cVal * cVal * (traceW - 6);
        ctx.lineTo(xx, yy);
      }
      ctx.lineTo(traceX + 2, ey + eh);
      ctx.closePath();
      ctx.fillStyle = rgbaFromHex(lightHex, 0.30);
      ctx.fill();
      ctx.strokeStyle = lightHex;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      richText(ctx, 'I', traceX + traceW * 0.5, ey + 8, `700 7.0px ${FONT_MONO}`, '#e2e8f0');

      drawPill(
        ctx,
        rx + scrW * 0.5,
        topY + hBox - (compact ? 14 : 17),
        `Δx=${fmt(dxMm, 2)}mm · ${fmt(lam, 0)}nm`,
        lightHex,
        dark,
        { fontSize: compact ? 7.2 : 8.7, height: compact ? 17 : 20, padX: 6, mono: true }
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.12.4.2-destek : Fotoelektrik Analojisi: GSM Faturası ve 1 Kuruş
     ========================================================================= */
  {
    code: 'FİZ.12.4.2-destek',
    outcomeCode: 'FİZ.12.4.2',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 12.4 Madde ve Doğası — Destekleme: Eşik enerjisi → GSM faturası minimum ödeme, Planck sabiti → 1 kuruş analojisi',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Fotoelektrik Analojisi: GSM Faturası ve 1 Kuruş (Planck)',
    formula: 'E_foton = n·(1 kr) ↔ h·f ,  E_k = E_foton − E₀  (Para üstü)',
    skill: 'FBAB5 • Kuantumlu Enerji ve Eşik Koşulunu Günlük Analojiyle Kavrama',
    outcome: 'Fotoelektrik olaydaki eşik enerjisini (E₀) GSM faturası minimum ödeme tutarına, Planck sabitini (h) ise 1 kuruşluk en küçük para birimine benzeterek elektron kopma koşulunu açıklar.',
    context: 'Bir GSM hattını açtırmak için tek seferde minimum fatura tutarı ödenmelidir; 10 kişinin ayrı ayrı eksik ödeme yapması hattı açmaz. Fotonlar da enerjilerini tek tek aktarır!',
    guide: [
      '1 Kuruş ↔ Planck sabiti (h): Ödeme yalnızca 1 kuruşun tam katlarıyla (kesikli/kuantumlu) yapılır.',
      'Minimum Fatura ↔ Eşik Enerjisi (E₀): Ödeme tutarı minimum faturadan azsa (E_f < E₀) hat açılmaz (elektron kopmaz).',
      'Para Üstü ↔ Kinetik Enerji (E_k = E_f − E₀): Artan tutar elektronun kinetik enerjisine dönüşür (sürati √E_k ile orantılıdır). Gelen kişi (foton) sayısı yalnızca açılan hat (elektron) sayısını artırır.'
    ],
    steps: [
      'Ödenen kuruşu 200 kr (fatura 250 kr’nin altında) yapın; kişi/foton sayısını 5’e çıkarsanız bile hiç elektron kopmadığını görün.',
      'Ödenen kuruşu 250 kr’ye (tam eşik) getirin; elektron kopar ancak para üstü (E_k = 0, v = 0) olur.',
      'Ödenen kuruşu 400 kr yapıp para üstünün 150 kr (E_k = 1,50 eV) olduğunu ve foton sayısının E_k’yi değil yalnızca kopan elektron sayısını artırdığını doğrulayın.'
    ],
    misconception: 'Eşik altındaki çok parlak (çok fotonlu) ışığın enerjisini biriktirip elektron koparacağını veya ışık şiddetinin elektronun kinetik enerjisini artıracağını sanmak.',
    boundary: 'Pedagojik ölçeklemede 1 kuruş = 0,01 eV enerji paketi olarak alınmıştır; klasik tek foton–tek elektron etkileşimi gösterilir ve elektron sürati v ∝ √E_k olarak ölçeklenir.',
    legend: [
      { color: '#f59e0b', label: 'Foton / Ödeme (E_f)' },
      { color: '#ef4444', label: 'Eşik / Min. fatura (E₀)' },
      { color: '#22c55e', label: 'Kinetik enerji / Para üstü (E_k)' }
    ],
    controls: [
      { id: 'coins', label: 'Ödeme (1 kr adedi ↔ f)', min: 50, max: 600, step: 25, default: 375, unit: 'kr' },
      { id: 'billKurus', label: 'Min. fatura (↔ E₀)', min: 150, max: 400, step: 25, default: 250, unit: 'kr' },
      { id: 'photonCount', label: 'Foton / kişi sayısı (I)', min: 1, max: 5, step: 1, default: 3, unit: 'adet' }
    ],
    presets: [
      { label: 'Yetersiz Bakiye (200 < 250)', values: { coins: 200, billKurus: 250, photonCount: 5 } },
      { label: 'Tam Eşik (250 = 250)', values: { coins: 250, billKurus: 250, photonCount: 2 } },
      { label: 'Para Üstlü (375 > 250)', values: { coins: 375, billKurus: 250, photonCount: 3 } },
      { label: 'Yüksek Enerji (550 kr)', values: { coins: 550, billKurus: 200, photonCount: 4 } }
    ],
    probe: {
      question: 'GSM faturası minimum 300 kr (E₀ = 3,0 eV) iken gişeye ayrı ayrı 200 kr (2,0 eV) getiren 5 kişi/foton kaç elektron sökebilir?',
      options: ['0 elektron', '1 elektron', '3 elektron', '5 elektron'],
      correct: 0,
      explanation: 'Fotoelektrik olayda bir elektron tek bir fotondan enerji alır. Hiçbir foton tek başına 3,0 eV eşiğine ulaşamadığından 0 elektron kopar.'
    },
    init(st) {
      st.coins = st.coins ?? 375;
      st.billKurus = st.billKurus ?? 250;
      st.photonCount = st.photonCount ?? 3;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const coins = clamp(st.coins ?? 375, 50, 600);
      const bill = clamp(st.billKurus ?? 250, 150, 400);
      const nPh = Math.round(clamp(st.photonCount ?? 3, 1, 5));
      const eF = coins / 100;
      const e0 = bill / 100;
      const unlocked = coins >= bill;
      const eK = unlocked ? eF - e0 : 0;
      const ejected = unlocked ? nPh : 0;
      const curveFn = (ef) => Math.max(0, ef - e0);
      const b = sampleBounds(curveFn, 0.5, 6.0, [0, eK]);
      return {
        metrics: [
          { label: 'Para Üstü / E_k', value: fmt(eK, 2), unit: `eV (${fmt(eK * 100, 0)} kr)` },
          { label: 'Foton / Ödeme', value: fmt(eF, 2), unit: `eV (${fmt(coins, 0)} kr)` },
          { label: 'Eşik / Fatura', value: fmt(e0, 2), unit: `eV (${fmt(bill, 0)} kr)` },
          { label: 'Kopan Elektron', value: String(ejected), unit: 'adet' }
        ],
        headers: ['Ödeme (kr / eV)', 'Min. Fatura (kr / eV)', 'Foton Sayısı', 'Durum', 'E_k (eV)', 'Elektron'],
        row: [`${fmt(coins, 0)} / ${fmt(eF, 2)}`, `${fmt(bill, 0)} / ${fmt(e0, 2)}`, String(nPh), unlocked ? 'AÇILDI' : 'YETERSİZ', fmt(eK, 2), String(ejected)],
        note: unlocked
          ? `Fatura ödendi! Her foton bir elektron söktü (${ejected} adet) ve artan ${fmt(eK * 100, 0)} kr → ${fmt(eK, 2)} eV kinetik enerji oldu.`
          : `${fmt(bill - coins, 0)} kr eksik! ${nPh} foton gelse de paralar birleştirilemediği için elektron kopmaz.`,
        plot: {
          title: 'Foton Enerjisine Göre Kinetik Enerji (E_k = E_f − E₀)',
          xLabel: 'Foton enerjisi E_f (eV)',
          yLabel: 'Kinetik enerji E_k (eV)',
          xMin: 0.5,
          xMax: 6.0,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          seriesLabel: 'Para üstü = max(0, E_f − E₀)',
          point: { x: eF, y: curveFn(eF), label: `${fmt(eK, 2)} eV` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const coins = clamp(st.coins ?? 375, 50, 600);
      const bill = clamp(st.billKurus ?? 250, 150, 400);
      const nPh = Math.round(clamp(st.photonCount ?? 3, 1, 5));
      const unlocked = coins >= bill;
      const changeKr = unlocked ? coins - bill : 0;
      const eK = changeKr / 100;
      const speedNorm = eK > 0 ? Math.sqrt(eK / 4.5) : 0; // strictly proportional to √E_k
      const phHex = photonEnergyHex(coins);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: unlocked ? '#22c55e' : '#f59e0b' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.017, 8, 14);
      const colW = (f.w - pad * 3) * 0.5;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const lx = f.x + pad;

      // Left: Stylized GSM payment terminal / receipt panel + copper 1-kuruş coin stack + comparison bars
      drawCard(ctx, lx, topY, colW, hBox, dark, {
        radius: 12,
        title: 'GÜNLÜK ANALOJİ · GSM ÖDEME TERMİNALİ',
        accent: '#f59e0b'
      });
      drawStatusLED(ctx, lx + colW - 15, topY + 13, 3.1, unlocked ? '#22c55e' : '#ef4444', true, dark);

      const recX = lx + 12;
      const recY = topY + 30;
      const recW = colW - 24;
      const recH = hBox * (compact ? 0.56 : 0.55);
      ctx.fillStyle = dark ? 'rgba(6, 15, 28, 0.72)' : '#ffffff';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
      ctx.lineWidth = 1.1;
      rrect(ctx, recX, recY, recW, recH, 8);
      ctx.fill();
      ctx.stroke();

      // Copper 1-kuruş stacked coin graphic in top-right corner of receipt
      const coinCx = recX + recW - (compact ? 24 : 30);
      const stackBaseY = recY + (compact ? 30 : 38);
      const stackN = clamp(Math.round(coins / 100), 1, 6);
      for (let c = 0; c < stackN; c++) {
        const cy = stackBaseY - c * 3.1;
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.ellipse(coinCx, cy + 1.3, 10, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.strokeStyle = '#fed7aa';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(coinCx, cy, 10, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      richText(ctx, '1 kr ↔ h', coinCx, stackBaseY + 10, `700 ${compact ? 6.5 : 7.4}px ${FONT_MONO}`, toneColor('#f97316', dark));

      // Comparison bars (Min. Fatura / Ödeme / Para Üstü)
      const barAreaW = recW - (compact ? 58 : 74);
      const barTop = recY + (compact ? 19 : 24);
      const barMaxH = Math.max(36, recH - (compact ? 40 : 48));
      const barW = clamp(barAreaW * 0.25, 24, 52);

      // Dashed threshold line at billKurus across chart
      const threshY = barTop + barMaxH - (bill / 600) * barMaxH;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = rgbaFromHex('#ef4444', 0.68);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(recX + 10, threshY);
      ctx.lineTo(recX + barAreaW + 6, threshY);
      ctx.stroke();
      ctx.restore();

      const drawBar = (x, val, label, color) => {
        const bh = Math.max(3, (val / 600) * barMaxH);
        const by = barTop + barMaxH - bh;
        const bg = ctx.createLinearGradient(x, by, x, barTop + barMaxH);
        bg.addColorStop(0, color);
        bg.addColorStop(1, rgbaFromHex(color, 0.58));
        ctx.fillStyle = bg;
        rrect(ctx, x, by, barW, bh, 5);
        ctx.fill();
        richText(ctx, `${fmt(val, 0)}`, x + barW * 0.5, by - 7, `700 ${compact ? 7.4 : 8.7}px ${FONT_MONO}`, dark ? '#f8fafc' : '#0f172a');
        richText(ctx, label, x + barW * 0.5, barTop + barMaxH + 10, `600 ${compact ? 7.0 : 8.2}px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      };
      drawBar(recX + 12 + barAreaW * 0.02, bill, 'Min. E₀', '#ef4444');
      drawBar(recX + 12 + barAreaW * 0.34, coins, 'Ödeme', phHex);
      drawBar(recX + 12 + barAreaW * 0.66, changeKr, 'Para Üstü', '#22c55e');

      drawPill(
        ctx,
        lx + colW * 0.5,
        recY + recH + (compact ? 17 : 23),
        unlocked ? `HAT AÇILDI · Para üstü: ${fmt(changeKr, 0)} kr` : `YETERSİZ · ${fmt(bill - coins, 0)} kr eksik`,
        unlocked ? '#22c55e' : '#ef4444',
        dark,
        { fontSize: compact ? 7.8 : 9.4, height: compact ? 19 : 23, dot: true }
      );

      richText(
        ctx,
        '1 kuruş = Planck sabiti (h) kesikli enerji paketi',
        lx + colW * 0.5,
        topY + hBox - (compact ? 25 : 32),
        `600 ${compact ? 7.5 : 8.9}px ${FONT_UI}`,
        dark ? '#cbd5e1' : '#334155',
        'center',
        'middle',
        colW - 22
      );
      richText(
        ctx,
        'Ayrı fotonların eksik enerjisi birleştirilemez!',
        lx + colW * 0.5,
        topY + hBox - (compact ? 12 : 16),
        `700 ${compact ? 7.4 : 8.6}px ${FONT_UI}`,
        toneColor('#f59e0b', dark),
        'center',
        'middle',
        colW - 22
      );

      // Right: Shaded glass vacuum photocell tube housing cathode + anode
      const rx = lx + colW + pad;
      drawCard(ctx, rx, topY, colW, hBox, dark, {
        radius: 12,
        title: 'FİZİK KARŞILIĞI · VAKUM FOTOSEL TÜPÜ',
        accent: '#0ea5e9'
      });

      const mH = compact ? 42 : 52;
      const tubeX = rx + 12;
      const tubeY = topY + 32;
      const tubeW = colW - 24;
      const tubeH = hBox - mH - 52;

      // Glass vacuum envelope
      drawGlassSlab(ctx, tubeX, tubeY, tubeW, tubeH, { tint: '#38bdf8', radius: clamp(tubeH * 0.22, 16, 36), dark, opacity: dark ? 0.14 : 0.22, streaks: true });

      const plateX = tubeX + tubeW * 0.41;
      const plateW = compact ? 11 : 14;
      const plateY = tubeY + 18;
      const plateH = tubeH - 36;
      const anodeX = tubeX + tubeW - (compact ? 20 : 25);

      // Brushed steel cathode emitter (left inside tube) & copper anode collector (right inside tube)
      drawMetalRect(ctx, plateX, plateY, plateW, plateH, { tone: 'steel', dir: 'h', radius: 3, rivets: true, rivetInset: 5 });
      drawMetalRect(ctx, anodeX, plateY + 6, 8, plateH - 12, { tone: 'copper', dir: 'h', radius: 2 });
      richText(ctx, 'Katot (−)', plateX + plateW * 0.5, plateY - 8, `700 ${compact ? 6.6 : 7.6}px ${FONT_UI}`, dark ? '#cbd5e1' : '#334155');
      richText(ctx, 'Anot (+)', anodeX + 4, plateY - 8, `700 ${compact ? 6.6 : 7.6}px ${FONT_UI}`, toneColor('#f97316', dark));

      // Spectral wavy photon wavepackets hitting cathode + ejected electrons with drift speed ∝ √E_k
      const uPh = (t * 1.05) % 1;
      const cycles = 2.0 + ((coins - 50) / 550) * 3.6; // higher frequency → shorter wavelength ripples
      const pktLen = clamp((plateX - tubeX) * 0.34, 18, 34);
      const driftSpan = Math.max(16, anodeX - (plateX + plateW + 10) - 8);

      for (let i = 0; i < nPh; i++) {
        const yRow = plateY + ((i + 0.5) * plateH) / nPh;
        const phLead = tubeX + 10 + pktLen + ((uPh + i * 0.14) % 1) * Math.max(8, plateX - tubeX - pktLen - 13);
        const phTail = phLead - pktLen;

        // Sinusoidal wavy photon packet colored monotonically by energy
        ctx.strokeStyle = phHex;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        const segs = 22;
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const px = phTail + frac * pktLen;
          const env = Math.sin(frac * Math.PI);
          const py = yRow + Math.sin(frac * Math.PI * 2 * cycles) * 4.2 * env;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        // Tiny arrowhead tip on photon wavepacket
        ctx.fillStyle = phHex;
        ctx.beginPath();
        ctx.moveTo(phLead + 3.5, yRow);
        ctx.lineTo(phLead - 2.5, yRow - 3.0);
        ctx.lineTo(phLead - 2.5, yRow + 3.0);
        ctx.closePath();
        ctx.fill();

        if (unlocked) {
          if (eK <= 1e-6) {
            // Exact threshold (coins === bill): detached e⁻ hovers right next to cathode with v = 0
            const hoverY = yRow + Math.sin(t * 3 + i) * 1.0;
            const eX = plateX + plateW + 11;
            drawShadedSphere(ctx, eX, hoverY, compact ? 4.8 : 5.8, '#38bdf8', { glow: 0.35 });
            richText(ctx, 'e⁻', eX, hoverY + 0.4, `800 ${compact ? 6.4 : 7.4}px ${FONT_UI}`, '#0f172a');
            if (i === 0) {
              richText(ctx, 'v = 0', eX + 11, hoverY, `700 7.0px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
            }
          } else {
            // Drift velocity strictly proportional to √E_k (speedNorm)
            const uE = (t * speedNorm * 1.35 + i * 0.19) % 1;
            const eX = plateX + plateW + 10 + uE * driftSpan;
            const vecLen = clamp(speedNorm * (compact ? 20 : 30), 5, compact ? 20 : 30);
            if (eX + vecLen < anodeX - 2) {
              drawArrowPx(ctx, eX + 4, yRow, eX + 4 + vecLen, yRow, '#22c55e', 1.6, 4.2, { outline: false });
            }
            drawShadedSphere(ctx, eX, yRow, compact ? 4.8 : 5.8, '#38bdf8', { glow: 0.35 });
            richText(ctx, 'e⁻', eX, yRow + 0.4, `800 ${compact ? 6.4 : 7.4}px ${FONT_UI}`, '#0f172a');
          }
        } else {
          // Bound electron trembling slightly inside cathode metal lattice
          const jx = plateX + plateW * 0.5 + Math.sin(t * 9 + i) * 0.9;
          drawShadedSphere(ctx, jx, yRow, compact ? 3.8 : 4.5, '#64748b');
        }
      }
      richText(ctx, `h·f = ${fmt(coins / 100, 2)} eV`, tubeX + (plateX - tubeX) * 0.5, tubeY + tubeH - 9, `700 ${compact ? 6.8 : 7.8}px ${FONT_MONO}`, toneColor(phHex, dark));
      richText(ctx, unlocked ? `v ∝ √E_k (${fmt(speedNorm * 100, 0)}%)` : 'Elektron kopmaz', (plateX + plateW + anodeX) * 0.5, tubeY + tubeH - 9, `700 ${compact ? 6.6 : 7.6}px ${FONT_MONO}`, unlocked ? toneColor('#22c55e', dark) : '#94a3b8');

      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH - 10, colW - 24, mH, {
        title: unlocked ? `KOPAN ELEKTRON: ${nPh} ADET` : 'KOPAN ELEKTRON: 0 ADET',
        value: `E_k = ${fmt(eK, 2)}`,
        unit: 'eV',
        sub: `E_f (${fmt(coins / 100, 2)}) − E₀ (${fmt(bill / 100, 2)})`,
        accent: unlocked ? '#22c55e' : '#ef4444',
        dark,
        radius: 7
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.12.4.4-destek : Diyotun Düz ve Ters Bağlanması (Tek Yönlü Valf)
     ========================================================================= */
  {
    code: 'FİZ.12.4.4-destek',
    outcomeCode: 'FİZ.12.4.4',
    supplementary: true,
    support: true,
    supportOnly: true,
    supportRef: 'TYMM 12.4 Madde ve Doğası — Destekleme: Diyotun devreye düz ve ters bağlanması gösteri deneyi',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Diyotun Düz ve Ters Bağlanması (Tek Yönlü Valf)',
    formula: 'Düz (V > 0,7 V): I = (V − 0,7) / R  ,  Ters: I = 0',
    skill: 'FBAB5 • Diyotun Tek Yönlü Akım Geçirme Özelliğini Gözlemleme',
    outcome: 'Silisyum diyotun devreye düz ve ters bağlandığında lambanın yanma durumunu tek yönlü su çekvalfi analojisiyle ilişkilendirir.',
    context: 'Diyot, elektrik devrelerinin tek yönlü kapağı (çekvalfi) gibidir: pilin artı kutbu P ucuna (anot) bağlanınca akımı geçirir, ters bağlanınca engeller.',
    guide: [
      'Düz bağlama (+ → Anot P, − → Katot N): Pil gerilimi eşik değerini (silisyumda ≈ 0,7 V) aştığında nötr bölge incelir, diyot iletime geçer ve lamba yanar.',
      'Düz bağlamada V ≤ 0,7 V ise kapak henüz itilip açılamadığı için akım akmaz.',
      'Ters bağlama (+ → Katot N, − → Anot P): Diyot içindeki nötr (fakirleşmiş) bölge genişler, tek yönlü kapak sıkıca kapanır ve I = 0 kalır.'
    ],
    steps: [
      '“Düz Bağlama” seçiliyken gerilimi 0,2 V → 0,6 V → 3,0 V olarak artırın; P–N eklemindeki nötr bölgenin daraldığını ve lambanın 0,7 V sonrası yandığını görün.',
      'Bağlantıyı “Ters Bağlama”ya çevirin; gerilimi 6 V’a çıkardıkça nötr bölgenin genişlediğini, lambanın sönük kaldığını ve alttaki su çekvalfinin kapandığını izleyin.',
      'Koruma direncini 100 Ω’dan 200 Ω’a çıkararak düz bağlamadaki akımın yarıya indiğini doğrulayın.'
    ],
    misconception: 'Diyotun normal bir direnç gibi her iki yönde de akım geçirdiğini veya ters bağlanınca lambanın sadece daha sönük yandığını sanmak.',
    boundary: 'Silisyum diyot için parçalı doğrusal eşik modeli (V_eşik = 0,7 V) kullanılır; ters kırılma gerilimi (Zener/çığ) kapsam dışındadır.',
    legend: [
      { color: '#22c55e', label: 'İletim (Düz bağlama, V > 0,7 V)' },
      { color: '#ef4444', label: 'Kesim / Engel (Ters bağlama)' },
      { color: '#0ea5e9', label: 'Su çekvalfi analojisi' }
    ],
    controls: [
      {
        id: 'bias',
        type: 'select',
        label: 'Diyot bağlantısı',
        default: 'forward',
        options: [
          { value: 'forward', label: 'Düz Bağlama (+ → Anot P)' },
          { value: 'reverse', label: 'Ters Bağlama (+ → Katot N)' }
        ]
      },
      { id: 'voltage', label: 'Pil gerilimi (V)', min: 0, max: 6, step: 0.2, default: 3.0, unit: 'V' },
      { id: 'resistor', label: 'Koruma direnci (R)', min: 50, max: 300, step: 25, default: 100, unit: 'Ω' }
    ],
    presets: [
      { label: 'Düz · Eşik Altı (0,4 V)', values: { bias: 'forward', voltage: 0.4, resistor: 100 } },
      { label: 'Düz · Lamba Yanıyor (3 V)', values: { bias: 'forward', voltage: 3.0, resistor: 100 } },
      { label: 'Düz · Parlak (5,7 V)', values: { bias: 'forward', voltage: 5.7, resistor: 100 } },
      { label: 'Ters · Akım Yok (5 V)', values: { bias: 'reverse', voltage: 5.0, resistor: 100 } }
    ],
    probe: {
      question: 'Eşik gerilimi 0,7 V olan silisyum diyot, 100 Ω direnç ve 3,7 V’luk pil düz bağlandığında devreden kaç mA akım geçer?',
      options: ['0 mA', '30 mA', '37 mA', '44 mA'],
      correct: 1,
      explanation: 'Düz bağlamada V > 0,7 V olduğu için I = (3,7 − 0,7) / 100 = 0,03 A = 30 mA akım geçer.'
    },
    init(st) {
      st.bias = st.bias ?? 'forward';
      st.voltage = st.voltage ?? 3.0;
      st.resistor = st.resistor ?? 100;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const forward = st.bias !== 'reverse';
      const v = clamp(st.voltage ?? 3.0, 0, 6);
      const res = clamp(st.resistor ?? 100, 50, 300);
      const conducting = forward && v > 0.7;
      const iMa = conducting ? ((v - 0.7) / res) * 1000 : 0;
      const curveFn = (vv) => (forward && vv > 0.7 ? ((vv - 0.7) / res) * 1000 : 0);
      const b = sampleBounds(curveFn, 0, 6, [0, iMa]);
      return {
        metrics: [
          { label: 'Devre Akımı (I)', value: fmt(iMa, 1), unit: 'mA' },
          { label: 'Lamba Durumu', value: conducting ? 'YANIYOR' : 'SÖNÜK', unit: '' },
          { label: 'Diyot Modu', value: !forward ? 'Ters (Kapalı)' : conducting ? 'İletimde (Açık)' : 'Eşik Altı', unit: '' },
          { label: 'Eşik Gerilimi', value: '0,7', unit: 'V (Si)' }
        ],
        headers: ['Bağlantı', 'V_pil (V)', 'R (Ω)', 'I (mA)', 'Lamba'],
        row: [forward ? 'Düz (+→P)' : 'Ters (+→N)', fmt(v, 1), fmt(res, 0), fmt(iMa, 1), conducting ? 'Yanıyor' : 'Sönük'],
        note: !forward
          ? 'Ters bağlama: tek yönlü valf kapalıdır, pil gerilimi artırılsa da akım geçmez.'
          : conducting
            ? `Düz bağlama iletimde: I = (${fmt(v, 1)} − 0,7) / ${fmt(res, 0)} = ${fmt(iMa, 1)} mA.`
            : `Pil gerilimi (${fmt(v, 1)} V) silisyum eşiğinin (0,7 V) altında; biraz daha artırın.`,
        plot: {
          title: 'Diyot Akım–Gerilim (I–V) Karakteristiği',
          xLabel: 'Pil gerilimi V (V)',
          yLabel: 'Akım I (mA)',
          xMin: 0,
          xMax: 6,
          yMin: 0,
          yMax: Math.max(b.yMax, 15),
          curveFn,
          seriesLabel: forward ? 'Düz bağlama I(V)' : 'Ters bağlama (I = 0)',
          point: { x: v, y: curveFn(v), label: `${fmt(iMa, 1)} mA` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const forward = st.bias !== 'reverse';
      const v = clamp(st.voltage ?? 3.0, 0, 6);
      const res = clamp(st.resistor ?? 100, 50, 300);
      const conducting = forward && v > 0.7;
      const iMa = conducting ? ((v - 0.7) / res) * 1000 : 0;
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: conducting ? '#22c55e' : '#ef4444' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#081222' : '#f0f9ff',
        dark ? '#0f1d33' : '#f8fafc',
        dark ? '#070f1d' : '#e0f2fe'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.015, 7, 12);
      const topH = (f.h - pad * 3) * 0.64;
      const botH = f.h - pad * 3 - topH;
      const x0 = f.x + pad;
      const y0 = f.y + pad;
      const w0 = f.w - pad * 2;

      // Top panel: Electrical diode + lamp circuit with magnified P–N junction cutaway
      drawCard(ctx, x0, y0, w0, topH, dark, {
        radius: 11,
        title: forward ? 'ELEKTRİK DEVRESİ · DÜZ BAĞLAMA (+ → ANOT P)' : 'ELEKTRİK DEVRESİ · TERS BAĞLAMA (+ → KATOT N)',
        accent: conducting ? '#22c55e' : '#ef4444'
      });
      drawStatusLED(ctx, x0 + w0 - 15, y0 + 13, 3.2, conducting ? '#22c55e' : '#ef4444', true, dark);

      const bx = x0 + 10;
      const by = y0 + 27;
      const bw = w0 - 20;
      const bh = topH - 36;
      drawSafeCircuitBoard(lab, bx, by, bw, bh, dark);

      const toW = (sx, sy) => {
        const p = lab.toWorld(sx, sy);
        return [p.x, p.y];
      };

      const cxL = bx + clamp(bw * 0.11, 32, 68);
      const cxR = bx + bw - clamp(bw * 0.12, 36, 74);
      const cyT = by + clamp(bh * 0.21, 24, 42);
      const cyB = by + bh - clamp(bh * 0.18, 22, 34);
      const bMidY = (cyT + cyB) * 0.5;
      const dMidX = (cxL + cxR) * 0.5;
      const dHalf = compact ? 22 : 28;
      const rHalf = compact ? 28 : 42;
      const batH = clamp((cyB - cyT) * 0.44, 34, 52);
      const batW = compact ? 18 : 23;
      const lampR = compact ? 15 : 20;

      const wireTopR = conducting ? '#22c55e' : (dark ? '#64748b' : '#475569');
      const wireRet = conducting ? (dark ? '#38bdf8' : '#0284c7') : (dark ? '#64748b' : '#475569');

      // Circuit wiring in world coordinates
      drawWirePath(lab, [toW(cxL, bMidY - batH * 0.5 - 4), toW(cxL, cyT), toW(dMidX - dHalf, cyT)], '#ef4444', 3.0);
      drawWirePath(lab, [toW(dMidX + dHalf, cyT), toW(cxR, cyT), toW(cxR, bMidY - lampR)], wireTopR, 3.0);
      drawWirePath(lab, [toW(cxR, bMidY + lampR), toW(cxR, cyB), toW(dMidX + rHalf, cyB)], wireRet, 3.0);
      drawWirePath(lab, [toW(dMidX - rHalf, cyB), toW(cxL, cyB), toW(cxL, bMidY + batH * 0.5)], wireRet, 3.0);

      // Clockwise conventional current chevrons strictly when conducting
      if (conducting) {
        const chevSpd = clamp(0.45 + iMa * 0.045, 0.45, 3.0);
        lab.drawCurrentChevrons([toW(cxL, bMidY - batH * 0.5 - 6), toW(cxL, cyT), toW(dMidX - dHalf - 4, cyT)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(dMidX + dHalf + 4, cyT), toW(cxR, cyT), toW(cxR, bMidY - lampR - 4)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(cxR, bMidY + lampR + 4), toW(cxR, cyB), toW(dMidX + rHalf + 4, cyB)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(dMidX - rHalf - 4, cyB), toW(cxL, cyB), toW(cxL, bMidY + batH * 0.5 + 4)], chevSpd, '#fde047', t);
      }

      // Vertical cylindrical DC battery on left rail (+ brass nub on TOP, − base on BOTTOM)
      const batTop = bMidY - batH * 0.5;
      const capH = batH * 0.34;
      const bodyG = ctx.createLinearGradient(cxL - batW * 0.5, 0, cxL + batW * 0.5, 0);
      bodyG.addColorStop(0, '#334155');
      bodyG.addColorStop(0.32, '#94a3b8');
      bodyG.addColorStop(0.68, '#1e293b');
      bodyG.addColorStop(1, '#0f172a');
      ctx.fillStyle = bodyG;
      rrect(ctx, cxL - batW * 0.5, batTop + capH - 2, batW, batH - capH + 2, 3.5);
      ctx.fill();
      const topCapG = ctx.createLinearGradient(cxL - batW * 0.5, 0, cxL + batW * 0.5, 0);
      topCapG.addColorStop(0, '#dc2626');
      topCapG.addColorStop(0.35, '#f87171');
      topCapG.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = topCapG;
      rrect(ctx, cxL - batW * 0.5, batTop, batW, capH, 3);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.48)' : 'rgba(15,23,42,0.58)';
      ctx.lineWidth = 1;
      rrect(ctx, cxL - batW * 0.5, batTop, batW, batH, 3.5);
      ctx.stroke();
      // Top brass (+) button nub
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 0.8;
      rrect(ctx, cxL - batW * 0.25, batTop - 4.5, batW * 0.5, 4.5, 1.5);
      ctx.fill();
      ctx.stroke();
      richText(ctx, '+', cxL, batTop + capH * 0.52, `800 9.0px ${FONT_MONO}`, '#fef2f2');
      richText(ctx, '−', cxL, batTop + batH - (batH - capH) * 0.44, `800 9.4px ${FONT_MONO}`, '#e2e8f0');
      drawPill(ctx, cxL + (compact ? 32 : 40), bMidY, `${fmt(v, 1)} V`, '#ef4444', dark, { fontSize: compact ? 7.6 : 9.0, height: 17, padX: 6, mono: true });

      // Precision P–N Diode schematic symbol on top rail
      const triH = compact ? 11 : 15;
      ctx.fillStyle = conducting ? '#22c55e' : '#ef4444';
      ctx.strokeStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (forward) {
        ctx.moveTo(dMidX - dHalf + 5, cyT - triH);
        ctx.lineTo(dMidX - dHalf + 5, cyT + triH);
        ctx.lineTo(dMidX + dHalf - 10, cyT);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillRect(dMidX + dHalf - 10, cyT - triH, 5, triH * 2);
      } else {
        ctx.moveTo(dMidX + dHalf - 5, cyT - triH);
        ctx.lineTo(dMidX + dHalf - 5, cyT + triH);
        ctx.lineTo(dMidX - dHalf + 10, cyT);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.fillRect(dMidX - dHalf + 5, cyT - triH, 5, triH * 2);
      }
      drawBrassPin(ctx, dMidX - dHalf, cyT, 2.8, 'brass');
      drawBrassPin(ctx, dMidX + dHalf, cyT, 2.8, 'brass');
      richText(
        ctx,
        forward ? 'P (Anot)  ▷|  N (Katot)' : 'N (Katot)  |◁  P (Anot)',
        dMidX,
        cyT - triH - 8,
        `700 ${compact ? 7.4 : 8.7}px ${FONT_MONO}`,
        dark ? '#e2e8f0' : '#1e293b'
      );

      // Magnified P–N Junction cutaway inset nested cleanly inside the upper circuit center
      const jW = clamp((cxR - cxL) * 0.48, 126, 260);
      const jH = clamp((cyB - cyT) * 0.44, 34, 58);
      const jX = dMidX - jW * 0.5;
      const jY = bMidY - jH * 0.5 + 1;

      // Dashed callout rays linking diode symbol to magnified P–N junction
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.42)' : 'rgba(71,85,105,0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(dMidX - 14, cyT + triH);
      ctx.lineTo(jX + 8, jY);
      ctx.moveTo(dMidX + 14, cyT + triH);
      ctx.lineTo(jX + jW - 8, jY);
      ctx.stroke();
      ctx.restore();

      const deplFrac = forward
        ? (v <= 0.7 ? 0.28 - (v / 0.7) * 0.19 : 0.065)
        : (0.28 + (v / 6.0) * 0.36);
      const deplW = jW * deplFrac;
      const leftType = forward ? 'P' : 'N';
      const leftCol = leftType === 'P' ? '#ec4899' : '#06b6d4';
      const rightCol = leftType === 'P' ? '#06b6d4' : '#ec4899';

      ctx.save();
      rrect(ctx, jX, jY, jW, jH, 6);
      ctx.clip();
      // Left semiconductor region
      ctx.fillStyle = rgbaFromHex(leftCol, dark ? 0.24 : 0.18);
      ctx.fillRect(jX, jY, jW * 0.5, jH);
      // Right semiconductor region
      ctx.fillStyle = rgbaFromHex(rightCol, dark ? 0.24 : 0.18);
      ctx.fillRect(jX + jW * 0.5, jY, jW * 0.5, jH);
      // Central shaded depletion (nötr / fakirleşmiş) barrier zone
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.82)' : 'rgba(100,116,139,0.42)';
      ctx.fillRect(dMidX - deplW * 0.5, jY, deplW, jH);
      ctx.strokeStyle = conducting ? 'rgba(34,197,94,0.65)' : 'rgba(239,68,68,0.68)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(dMidX - deplW * 0.5, jY, deplW, jH);

      // Mobile majority carriers (+ holes in P, − electrons in N) shifted away or toward junction
      const sideSpace = Math.max(8, (jW - deplW) * 0.5 - 8);
      const drift = conducting ? ((t * (14 + iMa * 0.45)) % 14) : 0;
      for (let c = 0; c < 4; c++) {
        const rowY = jY + jH * (c % 2 === 0 ? 0.34 : 0.70);
        const slot = (Math.floor(c / 2) + 0.45) / 2;
        const lxCar = jX + 7 + slot * sideSpace + (conducting ? drift * 0.35 : 0);
        const rxCar = jX + jW - 7 - slot * sideSpace - (conducting ? drift * 0.35 : 0);
        for (const [cxP, isHole] of [[lxCar, leftType === 'P'], [rxCar, leftType !== 'P']]) {
          if (Math.abs(cxP - dMidX) < deplW * 0.5 + 3) continue;
          ctx.fillStyle = isHole ? '#f472b6' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(cxP, rowY, compact ? 3.2 : 4.0, 0, Math.PI * 2);
          ctx.fill();
          richText(ctx, isHole ? '+' : '−', cxP, rowY + 0.3, `800 ${compact ? 5.6 : 6.6}px ${FONT_MONO}`, '#0f172a');
        }
      }
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(203,213,225,0.42)' : 'rgba(15,23,42,0.34)';
      ctx.lineWidth = 1.1;
      rrect(ctx, jX, jY, jW, jH, 6);
      ctx.stroke();
      richText(ctx, leftType, jX + 7, jY + 8, `800 7.4px ${FONT_MONO}`, toneColor(leftCol, dark), 'left');
      richText(ctx, leftType === 'P' ? 'N' : 'P', jX + jW - 7, jY + 8, `800 7.4px ${FONT_MONO}`, toneColor(rightCol, dark), 'right');
      richText(
        ctx,
        !forward ? 'Nötr bölge GENİŞ (Engel)' : conducting ? 'Nötr bölge İNCE (İletim)' : 'Nötr bölge daralıyor (<0,7 V)',
        dMidX,
        jY + jH + 8,
        `700 ${compact ? 6.5 : 7.5}px ${FONT_UI}`,
        conducting ? toneColor('#22c55e', dark) : toneColor('#ef4444', dark)
      );

      // Shaded incandescent filament lamp on right rail
      const glow = conducting ? clamp(0.28 + iMa / 70, 0.28, 0.96) : 0;
      if (glow > 0) {
        const rg = ctx.createRadialGradient(cxR, bMidY, lampR * 0.3, cxR, bMidY, lampR * 2.15);
        rg.addColorStop(0, rgbaFromHex('#fef08a', glow * 0.72));
        rg.addColorStop(0.55, rgbaFromHex('#facc15', glow * 0.28));
        rg.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cxR, bMidY, lampR * 2.15, 0, Math.PI * 2);
        ctx.fill();
      }
      const bulbG = ctx.createRadialGradient(cxR - lampR * 0.3, bMidY - lampR * 0.3, 2, cxR, bMidY, lampR);
      bulbG.addColorStop(0, conducting ? '#fef9c3' : (dark ? '#475569' : '#f8fafc'));
      bulbG.addColorStop(1, conducting ? '#facc15' : (dark ? '#1e293b' : '#cbd5e1'));
      ctx.fillStyle = bulbG;
      ctx.strokeStyle = conducting ? '#ca8a04' : '#64748b';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cxR, bMidY, lampR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Internal tungsten filament zigzag
      ctx.strokeStyle = conducting ? '#ffffff' : (dark ? '#64748b' : '#475569');
      ctx.lineWidth = conducting ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cxR, bMidY - lampR + 2);
      ctx.lineTo(cxR - 5, bMidY - 5);
      ctx.lineTo(cxR + 5, bMidY);
      ctx.lineTo(cxR - 5, bMidY + 5);
      ctx.lineTo(cxR, bMidY + lampR - 2);
      ctx.stroke();
      richText(ctx, conducting ? `${fmt(iMa, 1)} mA` : 'SÖNÜK', cxR - lampR - 6, bMidY, `700 ${compact ? 7.2 : 8.4}px ${FONT_MONO}`, conducting ? toneColor('#eab308', dark) : '#94a3b8', 'right');

      // Bottom protective resistor symbol
      const [wrL, wyB] = toW(dMidX - rHalf, cyB);
      const [wrR] = toW(dMidX + rHalf, cyB);
      drawResistorSymbol(lab, wrL, wyB, wrR, wyB, '', { color: '#f59e0b', peaks: 5, ampPx: compact ? 5.8 : 7.6 });
      richText(ctx, `R = ${fmt(res, 0)} Ω`, dMidX, cyB + (compact ? 11 : 14), `700 ${compact ? 7.3 : 8.5}px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      drawBrassPin(ctx, cxL, cyT, 3.0, 'brass');
      drawBrassPin(ctx, cxR, cyT, 3.0, 'brass');
      drawBrassPin(ctx, cxL, cyB, 3.0, 'brass');
      drawBrassPin(ctx, cxR, cyB, 3.0, 'brass');

      // Bottom panel: Glass cutaway water pipe with bolted brass flanges + spring-loaded check-valve flap
      const botY = y0 + topH + pad;
      drawCard(ctx, x0, botY, w0, botH, dark, {
        radius: 11,
        title: 'ANALOJİ · YAYLI TEK YÖNLÜ SU ÇEKVALFİ',
        accent: '#0ea5e9'
      });

      const pipeX = x0 + clamp(w0 * 0.05, 20, 42);
      const pipeW = w0 - clamp(w0 * 0.10, 40, 84);
      const pipeH = clamp(botH * 0.42, 24, 42);
      const pipeY = botY + botH * 0.61;
      const pTop = pipeY - pipeH * 0.5;
      const vx = pipeX + pipeW * 0.5;
      const openFrac = conducting ? clamp((v - 0.7) / 5.3, 0.22, 1.0) : 0;

      // Inlet & outlet pressure-tinted water fill inside cutaway pipe
      const highCol = dark ? 'rgba(14,165,233,0.52)' : 'rgba(56,189,248,0.58)';
      const lowCol = dark ? 'rgba(8,47,73,0.55)' : 'rgba(186,230,253,0.55)';
      ctx.fillStyle = conducting || forward ? highCol : lowCol;
      ctx.fillRect(pipeX + 6, pTop + 2, pipeW * 0.5 - 6, pipeH - 4);
      ctx.fillStyle = conducting || !forward ? highCol : lowCol;
      ctx.fillRect(vx, pTop + 2, pipeW * 0.5 - 6, pipeH - 4);

      // Animated water streamlines strictly when check-valve is open
      if (conducting) {
        const dOff = (t * (28 + openFrac * 72)) % 22;
        ctx.save();
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -dOff;
        ctx.strokeStyle = 'rgba(224,242,254,0.85)';
        ctx.lineWidth = 1.6;
        for (const fy of [-0.22, 0.22]) {
          ctx.beginPath();
          ctx.moveTo(pipeX + 12, pipeY + pipeH * fy);
          ctx.lineTo(pipeX + pipeW - 12, pipeY + pipeH * fy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Glass cutaway pipe shell
      drawGlassSlab(ctx, pipeX, pTop, pipeW, pipeH, { tint: '#38bdf8', radius: 4, dark, opacity: 0.16, streaks: true });

      // Bolted brass end flanges
      for (const fx of [pipeX - 4, pipeX + pipeW - 6]) {
        drawMetalRect(ctx, fx, pTop - 5, 10, pipeH + 10, { tone: 'brass', radius: 2 });
        drawBrassPin(ctx, fx + 5, pTop - 1, 1.6, 'steel');
        drawBrassPin(ctx, fx + 5, pTop + pipeH + 1, 1.6, 'steel');
      }

      // Mechanical valve seat stop tab (prevents flap from swinging leftward under reverse pressure!)
      ctx.fillStyle = dark ? '#94a3b8' : '#334155';
      ctx.fillRect(vx - 7, pTop + pipeH - 6, 7, 5);

      // Compressing helical threshold spring behind flap (represents 0.7 V silicon barrier)
      const flapAngle = -openFrac * 1.12;
      const flapLen = pipeH - 5;
      const attachR = flapLen * 0.56;
      const attachX = vx - Math.sin(flapAngle) * attachR;
      const attachY = pTop + 2.5 + Math.cos(flapAngle) * attachR;
      const anchorX = vx + clamp(pipeW * 0.085, 28, 52);
      const anchorY = attachY;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(attachX, attachY);
      const sCoils = 5;
      for (let k = 0; k < sCoils; k++) {
        const x1 = attachX + ((anchorX - attachX) * (k + 0.25)) / sCoils;
        const x2 = attachX + ((anchorX - attachX) * (k + 0.75)) / sCoils;
        ctx.lineTo(x1, anchorY - 4);
        ctx.lineTo(x2, anchorY + 4);
      }
      ctx.lineTo(anchorX, anchorY);
      ctx.stroke();
      drawBrassPin(ctx, anchorX, anchorY, 2.1, 'brass');
      richText(ctx, 'Yay ↔ 0,7 V', anchorX + 6, anchorY, `700 ${compact ? 6.5 : 7.5}px ${FONT_MONO}`, toneColor('#f59e0b', dark), 'left');

      // Hinged check-valve flap + brass pivot pin
      ctx.save();
      ctx.translate(vx, pTop + 2.5);
      ctx.rotate(flapAngle);
      drawMetalRect(ctx, -2.8, 0, 5.6, flapLen, { tone: conducting ? 'steel' : 'dark', radius: 2 });
      ctx.fillStyle = conducting ? '#22c55e' : '#ef4444';
      ctx.fillRect(-2.0, 2, 4.0, flapLen - 4);
      ctx.restore();
      drawBrassPin(ctx, vx, pTop + 2.5, 3.6, 'brass');

      // Pressure push direction arrows
      const arrowSpan = clamp(pipeW * 0.14, 34, 68);
      if (conducting) {
        drawArrowPx(ctx, vx - arrowSpan - 26, pipeY, vx - 24, pipeY, '#38bdf8', 2.8, 6.5);
        drawArrowPx(ctx, anchorX + (compact ? 48 : 66), pipeY, Math.min(pipeX + pipeW - 14, anchorX + (compact ? 48 : 66) + arrowSpan), pipeY, '#22c55e', 2.8, 6.5);
      } else if (v > 0) {
        if (forward) {
          drawArrowPx(ctx, vx - arrowSpan - 18, pipeY, vx - 18, pipeY, '#f59e0b', 2.4, 5.8);
          richText(ctx, 'yetersiz itme', vx - arrowSpan * 0.5 - 18, pipeY - 9, `600 6.8px ${FONT_UI}`, toneColor('#f59e0b', dark));
        } else {
          const rxStart = Math.min(pipeX + pipeW - 14, anchorX + (compact ? 56 : 74) + arrowSpan);
          const rxEnd = Math.min(rxStart - 22, anchorX + (compact ? 56 : 74));
          drawArrowPx(ctx, rxStart, pipeY, rxEnd, pipeY, '#ef4444', 2.6, 6.2);
          richText(ctx, 'ters basınç', (rxStart + rxEnd) * 0.5, pipeY - 9, `600 6.8px ${FONT_UI}`, toneColor('#ef4444', dark));
        }
      }

      drawPill(
        ctx,
        x0 + w0 - (compact ? 74 : 96),
        botY + 14,
        conducting ? `Kapak AÇIK · ${fmt(iMa, 1)} mA` : 'Kapak KAPALI · 0 mA',
        conducting ? '#22c55e' : '#ef4444',
        dark,
        { fontSize: compact ? 7.2 : 8.8, height: compact ? 16 : 18, padX: 6, mono: true }
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
