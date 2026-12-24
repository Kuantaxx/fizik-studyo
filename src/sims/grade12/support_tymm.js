import * as studioArt from '../studio_illustration.js';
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
import { getStageLayout, drawStageHeader } from '../grade9/g9_visual_kit.js';
import {
  drawArrowPx,
  drawBrassPin,
  drawContactShadow,
  drawDigitalMeter,
  drawDimBracket,
  drawGlassSlab,
  drawMetalRect,
  drawStatusLED,
  drawPill,
  drawStagePill,
  drawStudioBoard,
  drawResistorSymbol,
  drawShadedSphere,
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

const SPRING_DATA = {
  soft: { k: 20, label: 'Yumuşak Yay', color: '#22c55e' },
  mid: { k: 50, label: 'Orta Yay', color: '#0ea5e9' },
  stiff: { k: 100, label: 'Sert Yay', color: '#f59e0b' }
};

export function springTrial(st) {
  const sp = SPRING_DATA[st.springKey] || SPRING_DATA.mid;
  const idx = Math.round(clamp(st.rowIdx ?? 3, 1, 5));
  const extraF = clamp(Number(st.extraLoadN ?? 0), 0, 10);
  const fVal = idx * 5 + extraF;
  const xM = fVal / sp.k;
  const extension = st.t > 0 && Number.isFinite(st.xDyn) ? st.xDyn : xM;
  return { sp, idx, extraF, fVal, xM, extension };
}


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
  const lblY = cy - r * 0.65 - 14;
  richText(ctx, label, cx + Math.cos(midA) * r * 0.55, lblY, `700 8.0px ${FONT_MONO}`, toneColor(color, dark));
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
    title: 'Tork ve Kütle Merkezi',
    formula: 'τ = F · d  (α = 90°, sin 90° = 1) ,  Denge: F₁·d₁ = F₂·d₂',
    skill: 'FBAB10 • Dik Kuvvetlerle Tork Dengesini Adım Adım Kurma',
    outcome: 'Bir çubuğa uygulanan kuvvetlerin ve uygulama noktalarının dengeye etkisini sınar.',
    context: 'Bir tahterevallinin iki yanına farklı yükler yerleştiriyorsun. Destek noktasını oynatmadan dengeyi nasıl kurabilirsin?',
    guide: [
      'Bir taraftaki kuvveti sabit tut.',
      'Karşı taraftaki kuvvetin uygulama noktasını değiştir.',
      'İki farklı denge durumunda ölçtüğün kuvvetleri ve uzaklıkları karşılaştır.'
    ],
    steps: [
      'Tahmin Et: İki farklı yükün çubuğun dengesini nasıl etkilemesini bekliyorsun?',
      'Gözle: Sağdaki kuvveti 4 m’ye kaydırın ve çubuğun hangi yöne döndüğünü net torkun işaretinden okuyun.',
      'Açıkla: Solda destekten 4 metre uzağa 15 newtonluk kuvvet uygulayın. Sağda 20 newtonluk kuvvetle dengeyi hangi uzaklıkta sağlarsınız?'
    ],
    misconception: 'Daha büyük kuvvetin uzaklıktan bağımsız olarak tahterevalliyi her zaman kendi tarafına eğeceğini sanmak.',
    boundary: 'Yalnızca destek noktası tam ortada (KM üzerinde) olan ağırlığı dengeli türdeş çubuk ve çubuğa bağlı 90° dik kuvvet uygulayıcılar incelenir.',
    legend: [
      { color: '#0ea5e9', label: 'Sol dik kuvvet' },
      { color: '#f59e0b', label: 'Sağ dik kuvvet' },
      { color: '#22c55e', label: 'Kütle merkezi (KM)' }
    ],
    controls: [
      { id: 'fLeft', label: 'Sol dik kuvvet', min: 5, max: 40, step: 5, default: 20, unit: 'N' },
      { id: 'dLeft', label: 'Sol uzaklık', min: 1, max: 5, step: 0.5, default: 3, unit: 'm' },
      { id: 'fRight', label: 'Sağ dik kuvvet', min: 5, max: 40, step: 5, default: 25, unit: 'N' },
      { id: 'dRight', label: 'Sağ uzaklık', min: 1, max: 5, step: 0.5, default: 2, unit: 'm' }
    ],
    presets: [
      { label: 'Farklı kollar', values: { fLeft: 20, dLeft: 3, fRight: 30, dRight: 3 } },
      { label: 'Sağ kol uzun', values: { fLeft: 20, dLeft: 2, fRight: 30, dRight: 3 } },
      { label: 'Sol kol uzun', values: { fLeft: 35, dLeft: 4, fRight: 20, dRight: 2 } },
      { label: 'Eşit uzaklıklar', values: { fLeft: 25, dLeft: 3, fRight: 25, dRight: 3 } }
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
      st.fRight = st.fRight ?? 25;
      st.dRight = st.dRight ?? 2;
      st.t = 0;
      st.theta = 0;
      st.omega = 0;
    },
    onControlChange(st) {
      if (!Number.isFinite(st.theta)) st.theta = 0;
      if (!Number.isFinite(st.omega)) st.omega = 0;
    },
    update(st, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const f1 = clamp(st.fLeft ?? 20, 5, 40);
      const d1 = clamp(st.dLeft ?? 3, 1, 5);
      const f2 = clamp(st.fRight ?? 25, 5, 40);
      const d2 = clamp(st.dRight ?? 2, 1, 5);
      const tNet = f1 * d1 - f2 * d2;
      const I = 28;
      const maxTilt = 0.20;
      if (!Number.isFinite(st.theta)) st.theta = 0;
      if (!Number.isFinite(st.omega)) st.omega = 0;
      const restoring = Math.abs(tNet) < 0.05 ? -36 * st.theta : -10 * st.theta;
      const alpha = (-tNet + restoring - 14 * st.omega) / I;
      st.omega += alpha * step;
      st.theta += st.omega * step;
      if (st.theta > maxTilt) { st.theta = maxTilt; if (st.omega > 0) st.omega *= -0.25; }
      if (st.theta < -maxTilt) { st.theta = -maxTilt; if (st.omega < 0) st.omega *= -0.25; }
    },
    measure(st) {
      const f1 = clamp(st.fLeft ?? 20, 5, 40);
      const d1 = clamp(st.dLeft ?? 3, 1, 5);
      const f2 = clamp(st.fRight ?? 25, 5, 40);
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
          ? `Sol tork ${fmt(tLeft, 1)} N·m · Sağ tork ${fmt(tRight, 1)} N·m`
          : `Uygulama noktasını değiştirdiğinde net tork nasıl değişiyor?`,
        plot: {
          title: 'Sağ Uzaklığa Göre Net Tork',
          xLabel: 'Sağ uzaklık d₂ (m)',
          yLabel: 'Net tork τ_net (N·m)',
          xMin: 1,
          xMax: 5,
          yMin: Math.min(-10, b.yMin),
          yMax: Math.max(10, b.yMax),
          curveFn,
          seriesLabel: 'Net tork',
          point: { x: d2, y: curveFn(d2), label: `${fmt(tNet, 1)} N·m` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, -0.55, 13.0, '', 7.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const f1 = clamp(st.fLeft ?? 20, 5, 40);
      const d1 = clamp(st.dLeft ?? 3, 1, 5);
      const f2 = clamp(st.fRight ?? 25, 5, 40);
      const d2 = clamp(st.dRight ?? 2, 1, 5);
      const tLeft = f1 * d1;
      const tRight = f2 * d2;
      const tNet = tLeft - tRight;
      const balanced = Math.abs(tNet) < 0.05;
      const compact = lab.height < 300 || lab.width < 540;

      lab.drawLabBench(-2.90, -7.4, 7.4);

      const pBench = lab.toScreen(0, -2.90);
      const pTopLim = lab.toScreen(0, 3.25);
      const cx = pBench.x;
      const benchY = pBench.y;
      const pedH = clamp(lab.scale * 2.05, 48, 86);
      const pivY = benchY - pedH;
      const availStageW = Math.max(240, lab.width - (lab.insets?.left || 0) - (lab.insets?.right || 0));
      const unitPx = clamp((availStageW * 0.84) / 10.6, 26, 72);
      const tiltRad = Number.isFinite(st.theta) && (st.t || 0) > 0.001 ? st.theta : clamp(-tNet * 0.0020, -0.18, 0.18);

      drawContactShadow(ctx, cx, benchY + 2, 54, 5, 0.36);

      // Horizontal equilibrium reference hairline
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.32)' : 'rgba(71,85,105,0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 5.4 * unitPx, pivY);
      ctx.lineTo(cx + 5.4 * unitPx, pivY);
      ctx.stroke();
      ctx.restore();

      // Cast-metal triangular fulcrum pedestal bolted to bench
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
          richText(ctx, `${Math.abs(m / 2)}m`, xm, beamH * 0.5 + 11, `700 ${compact ? 7.2 : 8.4}px ${FONT_MONO}`, dark ? '#f8fafc' : '#0f172a');
        }
      }

      const lX = -d1 * unitPx;
      const rX = d2 * unitPx;
      drawDimBracket(ctx, lX, beamH * 0.5 + 22, 0, beamH * 0.5 + 22, `d₁=${fmt(d1, 1)}m`, toneColor('#0ea5e9', dark), dark);
      drawDimBracket(ctx, 0, beamH * 0.5 + 22, rX, beamH * 0.5 + 22, `d₂=${fmt(d2, 1)}m`, toneColor('#f59e0b', dark), dark);

      const maxAct = clamp(pivY - pTopLim.y - (compact ? 42 : 58), 44, 108);
      const lLen = clamp(32 + (f1 / 40) * (maxAct - 32), 32, maxAct);
      const rLen = clamp(32 + (f2 / 40) * (maxAct - 32), 32, maxAct);
      drawPneumaticActuator(ctx, lX, -beamH * 0.5, lLen, '#0ea5e9', `F₁=${fmt(f1, 0)} N`, compact, dark);
      drawPneumaticActuator(ctx, rX, -beamH * 0.5, rLen, '#f59e0b', `F₂=${fmt(f2, 0)} N`, compact, dark);

      drawBrassPin(ctx, 0, 0, compact ? 5.6 : 7.0, 'brass');
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Interactive handles for dLeft and dRight on the beam
      const cosT = Math.cos(tiltRad);
      const sinT = Math.sin(tiltRad);
      const lHandleW = lab.toWorld(cx + (-d1 * unitPx) * cosT, pivY + (-d1 * unitPx) * sinT);
      const rHandleW = lab.toWorld(cx + (d2 * unitPx) * cosT, pivY + (d2 * unitPx) * sinT);
      const pivW = lab.toWorld(cx, pivY);
      const unitW = unitPx / lab.scale;
      lab.registerHandle('dLeft', lHandleW.x, lHandleW.y, (wx) => {
        const dNew = (pivW.x - wx) / Math.max(0.2, unitW);
        st.dLeft = clamp(Math.round(dNew * 2) / 2, 1, 5);
      }, { color: '#0ea5e9', radius: 8.5, hint: `Sol uzaklık d₁ = ${fmt(d1, 1)} m` });
      lab.registerHandle('dRight', rHandleW.x, rHandleW.y, (wx) => {
        const dNew = (wx - pivW.x) / Math.max(0.2, unitW);
        st.dRight = clamp(Math.round(dNew * 2) / 2, 1, 5);
      }, { color: '#f59e0b', radius: 8.5, hint: `Sağ uzaklık d₂ = ${fmt(d2, 1)} m` });

      drawStagePill(lab, 'top',
        balanced
          ? 'Dengede'
          : (tNet > 0 ? '↺ SAAT YÖNÜNÜN TERSİNE DÖNER (τ₁ > τ₂)' : '↻ SAAT YÖNÜNDE DÖNER (τ₂ > τ₁)'),
        balanced ? '#22c55e' : '#f59e0b',
        dark,
        { fontSize: compact ? 8.3 : 9.8, height: compact ? 20 : 22, dot: true }
      );
      drawStagePill(lab, 'bottom',
        `τ₁ = ${fmt(tLeft, 1)} N·m (+)   ·   τ₂ = ${fmt(tRight, 1)} N·m (−)   ·   τ_net = ${fmt(tNet, 1)} N·m`,
        balanced ? '#22c55e' : '#0ea5e9',
        true,
        { fontSize: compact ? 8.1 : 9.4, height: 20, mono: true }
      );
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
    title: 'Temel Yay Deneyi',
    formula: 'F = k · x  ⇒  k = F / x  (F–x grafiğinin eğimi)',
    skill: 'FBAB8 • Hazır F–x Veri Setinden Yay Sabitini (k) Çıkarma',
    outcome: 'Üç yay için ölçülen kuvvet ve uzama verilerini grafiğe aktarır ve eğimleri karşılaştırır.',
    context: 'Üç farklı yayla yapılan ölçümler bir tabloya kaydedildi. Hangi yayın daha sert olduğunu bu ölçümlerden nasıl anlarsın?',
    guide: [
      'Bir yay seç ve iki farklı satırdaki ölçümleri karşılaştır.',
      'Aynı kuvvet için üç yaydaki uzamayı incele.',
      'Seçtiğin iki noktadan yola çıkarak başka bir satırdaki uzamayı tahmin et.'
    ],
    steps: [
      'Tahmin Et: Tabloyu incele. Bir sonraki satır için kuvvet ve uzama değerlerini tahmin et.',
      'Gözle: Yumuşak ve sert yayları sırayla seç. Aynı ağırlık altında uzama miktarlarını karşılaştır.',
      'Açıkla: Uzamayı metre ve santimetreyle ifade et. Ölçü birimi değişince grafiğin eğimini nasıl yorumlarsın?'
    ],
    misconception: 'Yaya daha ağır cisim asıldığında yay sabiti k’nın büyüdüğünü sanmak veya F/x hesaplarken cm değerini metreye çevirmeyi unutmak.',
    boundary: 'Tüm hazır ölçüm noktaları yayın esneklik sınırı içindedir ve g = 10 m/s² kabul edilir.',
    legend: [
      { color: '#0ea5e9', label: 'Kuvvet ve uzama' },
      { color: '#22c55e', label: 'Seçili tablo satırı' }
    ],
    controls: [
      {
        id: 'springKey',
        type: 'select',
        label: 'Hazır deney veri seti',
        default: 'mid',
        options: [
          { value: 'soft', label: 'Yumuşak Yay' },
          { value: 'mid', label: 'Orta Yay' },
          { value: 'stiff', label: 'Sert Yay' }
        ]
      },
      { id: 'rowIdx', label: 'Tablo ölçüm satırı', min: 1, max: 5, step: 1, default: 3, unit: '. satır' },
      { id: 'extraLoadN', label: 'İnce ek kuvvet', min: 0, max: 10, step: 1, default: 0, unit: 'N' }
    ],
    presets: [
      { label: 'Orta Yay · 3. Satır', values: { springKey: 'mid', rowIdx: 3, extraLoadN: 0 } },
      { label: 'Yumuşak Yay · 2. Satır', values: { springKey: 'soft', rowIdx: 2, extraLoadN: 0 } },
      { label: 'Sert Yay · 5. Satır', values: { springKey: 'stiff', rowIdx: 5, extraLoadN: 0 } }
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
      st.extraLoadN = st.extraLoadN ?? 0;
      st.xDyn = springTrial(st).xM;
      st.vDyn = 0;
    },
    onControlChange(st) {
      if (!st.t || !Number.isFinite(st.xDyn)) {
        st.xDyn = springTrial(st).xM;
        st.vDyn = 0;
      }
    },
    update(st, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const { sp, fVal, xM: xEq } = springTrial(st);
      const m = Math.max(0.25, fVal / 10);
      if (!Number.isFinite(st.xDyn)) st.xDyn = xEq;
      if (!Number.isFinite(st.vDyn)) st.vDyn = 0;
      const c = 0.22 * 2 * Math.sqrt(sp.k * m);
      const sub = 4;
      const h = step / sub;
      for (let i = 0; i < sub; i++) {
        const acc = (-sp.k * (st.xDyn - xEq) - c * st.vDyn) / m;
        st.vDyn += acc * h;
        st.xDyn = clamp(st.xDyn + st.vDyn * h, 0, 2.5);
      }
    },
    measure(st) {
      const { sp, idx, fVal, xM } = springTrial(st);
      const ePot = 0.5 * sp.k * xM * xM;
      const xMax = 35 / sp.k;
      const curveFn = (x) => sp.k * x;
      return {
        metrics: [
          { label: 'Asılan kütle', value: fmt(fVal / 10, 2), unit: 'kg' },
          { label: 'Asılan Kuvvet (F)', value: fmt(fVal, 0), unit: 'N' },
          { label: 'Uzama (x)', value: fmt(xM, 2), unit: `m (${fmt(xM * 100, 0)} cm)` },
          { label: 'Esneklik Enerjisi', value: fmt(ePot, 2), unit: 'J' },
          { label: 'Satır', value: `${idx} / 5`, unit: '' }
        ],
        headers: ['Satır', 'Kütle (kg)', 'F (N)', 'x (cm)', 'x (m)', 'E_p (J)'],
        row: [String(idx), fmt(fVal / 10, 2), fmt(fVal, 0), fmt(xM * 100, 1), fmt(xM, 2), fmt(ePot, 2)],
        note: `Kuvvet ${fmt(fVal, 0)} N · Uzama ${fmt(xM, 2)} m · E_p = ${fmt(ePot, 2)} J. Diğer satırlarla karşılaştır.`,
        plot: {
          title: 'Kuvvet ve Uzama Grafiği',
          xLabel: 'Uzama x (m)',
          yLabel: 'Kuvvet F (N)',
          xMin: 0,
          xMax,
          yMin: 0,
          yMax: 38,
          curveFn,
          seriesLabel: sp.label,
          point: { x: xM, y: curveFn(xM), label: `(${fmt(xM, 2)} m, ${fmt(fVal, 0)} N)` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = Boolean(lab.isDark);
      const { sp, idx, extraF, fVal, xM, extension } = springTrial(st);
      const xCm = xM * 100;
      const ePot = 0.5 * sp.k * xM * xM;

      const L = getStageLayout(lab, { headerH: 50, footerH: 52, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, `${sp.label} · Dinamik Yay ve Kuvvet–Uzama Tezgâhı`, {
        subtitle: `Asılı yük ${fmt(fVal, 0)} N iken yay ${fmt(xCm, 1)} cm (${fmt(xM, 2)} m) uzar · F–x doğrusunun eğimi yay sertliğini gösterir`,
        badge: `${idx}. ÖLÇÜM · ${fmt(fVal, 0)} N`,
        accent: sp.color,
        dark
      });

      const { x: bodyX, y: bodyY, w: bodyW, h: bodyH } = L.body;

      // Subtle overhead spotlight
      ctx.save();
      const spotG = ctx.createRadialGradient(bodyX + bodyW * 0.25, bodyY + bodyH * 0.2, 16, bodyX + bodyW * 0.35, bodyY + bodyH * 0.45, Math.max(bodyW, bodyH) * 0.72);
      spotG.addColorStop(0, rgbaFromHex(sp.color, dark ? 0.13 : 0.08));
      spotG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotG;
      ctx.beginPath(); ctx.roundRect(bodyX, bodyY, bodyW, bodyH, 12); ctx.fill();
      ctx.restore();

      // 2) LEFT STAGE: Laboratory Retort Stand, Brass Ruler, Coiled Spring & Slotted Weights
      const narrow = bodyW < 480;
      const standW = narrow ? bodyW * 0.30 : clamp(bodyW * 0.36, 175, 290);
      const rackW = narrow ? bodyW * 0.29 : compact ? 124 : clamp(bodyW * 0.24, 134, 176);
      const plotW = bodyW - standW - rackW - 24;
      const lx = bodyX;
      const baseH = compact ? 13 : 16;
      const baseY = bodyY + bodyH - baseH - 2;
      const poleX = lx + clamp(standW * 0.16, 20, 32);
      const scx = lx + standW * 0.46;
      const rulerX = lx + standW * 0.72;
      const rulerW = compact ? 22 : 26;
      const armY = bodyY + 14;

      drawContactShadow(ctx, lx + standW * 0.50, baseY + baseH, standW * 0.46, 5, 0.34);
      drawWoodBox(ctx, lx + 4, baseY, standW - 8, baseH, { tone: dark ? 'walnut' : 'spruce', radius: 4, grains: 5, cleats: true, shadow: 4 });
      drawMetalRect(ctx, poleX - 3.5, armY - 6, 7, baseY - armY + 6, { tone: 'steel', dir: 'h', radius: 2 });
      drawMetalRect(ctx, poleX - 4, armY - 3.5, rulerX + rulerW * 0.45 - poleX, 7, { tone: 'aluminum', radius: 2 });
      drawMetalRect(ctx, poleX - 7.5, armY - 7, 15, 14, { tone: 'dark', radius: 3 });
      drawBrassPin(ctx, poleX, armY, 2.7, 'brass');
      drawBrassPin(ctx, scx, armY + 3.5, 2.5, 'steel');

      const hookTopY = armY + 5;
      const baseLen = clamp((baseY - hookTopY) * 0.16, 20, 40);
      const zeroY = hookTopY + baseLen;
      const maxScaleCm = Math.max(180, Math.ceil(extension * 4) * 25);
      const stackMaxH = 5 * (compact ? 5.4 : 7.0) + 14;
      const rulerLenPx = Math.max(54, baseY - zeroY - stackMaxH - 6);
      const pxPerCm = rulerLenPx / maxScaleCm;
      const xDrawCm = extension * 100;
      const endY = zeroY + xDrawCm * pxPerCm;

      drawMetalRect(ctx, rulerX, zeroY - 6, rulerW, rulerLenPx + 12, { tone: 'brass', dir: 'h', radius: 2.5 });
      ctx.fillStyle = dark ? '#fefce8' : '#ffffff';
      ctx.fillRect(rulerX + 1.5, zeroY - 4, rulerW - 3, rulerLenPx + 8);
      for (let cm = 0; cm <= maxScaleCm; cm += 5) {
        const ry = zeroY + cm * pxPerCm;
        const maj = cm % 25 === 0;
        const med = cm % 10 === 0;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = maj ? 1.15 : 0.65;
        ctx.beginPath();
        ctx.moveTo(rulerX + 1.5, ry);
        ctx.lineTo(rulerX + 1.5 + (maj ? 8.0 : med ? 5.5 : 3.2), ry);
        ctx.stroke();
        if (maj) {
          richText(ctx, `${cm}`, rulerX + rulerW - 3, ry, `700 ${compact ? 6.2 : 7.1}px ${FONT_MONO}`, '#0f172a', 'right');
        }
      }
      richText(ctx, 'cm', rulerX + rulerW * 0.5, zeroY - 12, `700 6.8px ${FONT_MONO}`, dark ? '#fde68a' : '#78350f');

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.52)' : 'rgba(71,85,105,0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scx - 16, zeroY);
      ctx.lineTo(rulerX + 2, zeroY);
      ctx.stroke();
      ctx.restore();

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

      const discH = compact ? 5.4 : 7.0;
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
      drawMetalRect(ctx, scx - discW * 0.5 - 2, endY + 7 + stackH, discW + 4, 3.2, { tone: 'steel', radius: 1 });
      richText(ctx, `${fVal} N`, scx, Math.min(baseY - 7, endY + 17 + stackH), `700 ${compact ? 7.6 : 8.6}px ${FONT_MONO}`, dark ? '#fde68a' : '#78350f');

      // Interactive handle on mass hanger to select rowIdx
      const panW = lab.toWorld(scx, endY + 7 + stackH);
      const zeroW = lab.toWorld(scx, zeroY).y;
      const botLimW = lab.toWorld(scx, baseY - 20).y;
      lab.registerHandle('rowIdx', panW.x, panW.y, (_wx, wy) => {
        const frac = (zeroW - wy) / Math.max(0.5, zeroW - botLimW);
        st.rowIdx = clamp(Math.round(1 + frac * 4), 1, 5);
      }, { color: sp.color, radius: 8.5, hint: `Ölçüm satırı: ${idx} / 5 (${fVal} N)` });

      // 3) CENTER STAGE: Bolted Anodized F–x Characteristic Oscilloscope
      const plotX = lx + standW + 12;
      drawStudioBoard(ctx, plotX, bodyY, plotW, bodyH, dark, { radius: 10, accent: sp.color, gridStep: 0, bolts: true, bezel: 3 });

      drawStatusLED(ctx, plotX + 16, bodyY + 14, 3.6, sp.color, true, dark);
      richText(ctx, narrow ? 'F–x GRAFİĞİ' : 'KUVVET – UZAMA (F–x) EĞRİSİ', plotX + plotW * 0.5 + 4, bodyY + 14, `700 ${compact ? 8.0 : 9.2}px ${FONT_UI}`, toneColor(sp.color, dark));

      const pgX = plotX + (narrow ? 21 : compact ? 34 : 42);
      const pgTop = bodyY + 28;
      const pgY = bodyY + bodyH - (compact ? 26 : 30);
      const pgW = plotX + plotW - pgX - 12;
      const pgH = Math.max(60, pgY - pgTop);
      const xMaxM = 1.75;
      const psx = (xm) => pgX + clamp(xm / xMaxM, 0, 1) * pgW;
      const psy = (fv) => pgY - clamp(fv / 38, 0, 1) * pgH;

      ctx.save();
      rrect(ctx, pgX, pgTop, pgW, pgH, 5);
      ctx.fillStyle = dark ? '#040d1a' : '#f8fafc';
      ctx.fill();
      ctx.clip();

      for (let gx = 0; gx <= 7; gx++) {
        const xx = psx(gx * 0.25);
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.12)' : 'rgba(14,165,233,0.14)';
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(xx, pgTop); ctx.lineTo(xx, pgY); ctx.stroke();
      }
      for (let gy = 0; gy <= 35; gy += 5) {
        const yy = psy(gy);
        ctx.strokeStyle = dark ? 'rgba(56,189,248,0.12)' : 'rgba(14,165,233,0.14)';
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(pgX, yy); ctx.lineTo(pgX + pgW, yy); ctx.stroke();
      }

      // Dashed reference curves for the other two springs
      for (const [key, item] of Object.entries(SPRING_DATA)) {
        if (key === String(st.springKey)) continue;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = rgbaFromHex(item.color, 0.34);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(psx(0), psy(0));
        ctx.lineTo(psx(35 / item.k), psy(35));
        ctx.stroke();
        ctx.restore();
      }

      // Shaded elastic energy triangle under active point
      ctx.fillStyle = rgbaFromHex(sp.color, dark ? 0.18 : 0.13);
      ctx.beginPath();
      ctx.moveTo(psx(0), psy(0));
      ctx.lineTo(psx(xM), psy(0));
      ctx.lineTo(psx(xM), psy(fVal));
      ctx.closePath();
      ctx.fill();

      // Active spring line
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(psx(0), psy(0));
      ctx.lineTo(psx(35 / sp.k), psy(35));
      ctx.stroke();

      // Active dashed crosshair
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(psx(xM), pgY);
      ctx.lineTo(psx(xM), psy(fVal));
      ctx.lineTo(pgX, psy(fVal));
      ctx.stroke();
      ctx.restore();

      // 5 measurement pins
      for (let i = 1; i <= 5; i++) {
        const rf = i === idx ? fVal : i * 5;
        const rxm = rf / sp.k;
        drawBrassPin(ctx, psx(rxm), psy(rf), i === idx ? 4.8 : 3.1, i === idx ? 'red' : 'brass');
      }
      ctx.restore();

      const axCol = dark ? '#cbd5e1' : '#334155';
      drawArrowPx(ctx, pgX, pgY, pgX, pgTop - 3, axCol, 1.4, 5.2, { outline: false });
      drawArrowPx(ctx, pgX, pgY, pgX + pgW + 3, pgY, axCol, 1.4, 5.2, { outline: false });
      richText(ctx, 'F (N)', pgX + 18, pgTop + 8, `700 7.4px ${FONT_MONO}`, axCol);
      richText(ctx, 'x (m)', pgX + pgW - 4, pgY + 19, `700 7.4px ${FONT_MONO}`, axCol, 'right');

      const tickCol = dark ? '#94a3b8' : '#475569';
      for (let fv = 0; fv <= 35; fv += 10) {
        richText(ctx, `${fv}`, pgX - 6, psy(fv), `600 7.2px ${FONT_MONO}`, tickCol, 'right');
      }
      for (const xv of [0, 0.5, 1.0, 1.5]) {
        richText(ctx, fmt(xv, 1), psx(xv), pgY + 9.5, `600 7.2px ${FONT_MONO}`, tickCol);
      }

      // 4) RIGHT STAGE: 3-Unit Stacked Anodized OLED Instrument Rack
      const rackX = plotX + plotW + 12;
      const mGap = 9;
      const mH = Math.max(46, (bodyH - mGap * 2) / 3);

      drawDigitalMeter(ctx, rackX, bodyY, rackW, mH, {
        title: 'UYGULANAN KUVVET',
        value: fmt(fVal, 0),
        unit: 'N',
        sub: extraF > 0 ? `${idx}×5 N + ${extraF} N` : `Kütle: ${fmt(fVal / 10, 2)} kg`,
        accent: '#f59e0b',
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, bodyY + mH + mGap, rackW, mH, {
        title: 'YAY UZAMASI (x)',
        value: fmt(xM, 2),
        unit: 'm',
        sub: `${fmt(xCm, 1)} cm`,
        accent: sp.color,
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rackX, bodyY + (mH + mGap) * 2, rackW, mH, {
        title: 'ESNEKLİK ENERJİSİ',
        value: fmt(ePot, 2),
        unit: 'J',
        sub: `${sp.label}`,
        accent: '#22c55e',
        dark,
        ledOn: true,
        radius: 9
      });

      // 5) Docked Bottom 5-Point Measurement Bar
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      rrect(ctx, f.x, f.y, f.w, f.h, 10);
      ctx.fill(); ctx.stroke();

      const colW = f.w / 5;
      for (let i = 1; i <= 5; i++) {
        const cxCol = f.x + (i - 1) * colW + colW * 0.5;
        const active = i === idx;
        const rf = active ? fVal : i * 5;
        const rxm = rf / sp.k;
        if (active) {
          ctx.fillStyle = rgbaFromHex(sp.color, dark ? 0.24 : 0.15);
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.3;
          rrect(ctx, f.x + (i - 1) * colW + 3, f.y + 3, colW - 6, f.h - 6, 7);
          ctx.fill(); ctx.stroke();
        } else if (i > 1) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
          ctx.beginPath(); ctx.moveTo(f.x + (i - 1) * colW, f.y + 8); ctx.lineTo(f.x + (i - 1) * colW, f.y + f.h - 8); ctx.stroke();
        }
        richText(ctx, narrow ? `${i}. · ${fmt(rf, 0)} N` : `${i}. ÖLÇÜM · ${fmt(rf, 0)} N`, cxCol, f.y + 16, `700 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, active ? toneColor(sp.color, dark) : (dark ? '#94a3b8' : '#64748b'));
        richText(ctx, narrow ? `${fmt(rxm * 100, 1)} cm` : `${fmt(rxm * 100, 1)} cm (${fmt(rxm, 2)} m)`, cxCol, f.y + 35, `700 ${compact ? 7.8 : 9.2}px ${FONT_MONO}`, active ? (dark ? '#f8fafc' : '#0f172a') : (dark ? '#cbd5e1' : '#334155'));
      }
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
    title: 'Çift Yarıkta Işık Girişimi',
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
      'Tahmin Et: Dalga boyunu 420 nm’den 680 nm’ye getirirsen girişim deseni nasıl değişebilir?',
      'Gözle: Kaynak aralığını iki katına çıkar. Ekranda ardışık aydınlık bölgeler arasındaki uzaklığı ölç.',
      'Açıkla: Ortadaki eşleştirme kartından katar/düğüm ile aydınlık/karanlık karşılıklarını kontrol edin.'
    ],
    misconception: 'Işığın çift yarıktan geçince ekranda yalnızca 2 aydınlık çizgi oluşturacağını veya yarık aralığı büyüyünce saçakların genişleyeceğini sanmak.',
    boundary: 'Ekranın yarıklara göre uzakta olduğu ve açıların küçük olduğu kabul edilir.',
    legend: [
      { color: '#22c55e', label: 'Katar ↔ Aydınlık saçak' },
      { color: '#64748b', label: 'Düğüm ↔ Karanlık saçak' },
      { color: '#0ea5e9', label: 'Su dalgası tepeleri' }
    ],
    controls: [
      { id: 'lambdaNm', label: 'Dalga boyu', min: 400, max: 700, step: 20, default: 560, unit: 'nm' },
      { id: 'slitMm', label: 'Kaynak / yarık aralığı', min: 0.15, max: 0.6, step: 0.05, default: 0.3, unit: 'mm' },
      { id: 'screenM', label: 'Perde uzaklığı', min: 0.8, max: 2.4, step: 0.2, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Yeşil Işık', values: { lambdaNm: 540, slitMm: 0.3, screenM: 1.6 } },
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
    update() {},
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
        note: `Işık ekranında saçak aralığı ${fmt(dxMm, 2)} mm. Su leğenindeki ölçümle karşılaştır.`,
        plot: {
          title: 'Dalga Boyu ve Saçak Genişliği',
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
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'waves' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const lam = clamp(st.lambdaNm ?? 560, 400, 700);
      const d = clamp(st.slitMm ?? 0.3, 0.15, 0.6);
      const L = clamp(st.screenM ?? 1.6, 0.8, 2.4);
      const dxMm = ((lam * 1e-9 * L) / (d * 1e-3)) * 1000;
      const lightHex = wavelengthHex(lam);
      const t = st.t || 0;
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- LEFT STAGE: Animated 2-Source Ripple Tank ----------
      const pTankL = lab.toScreen(-7.0, 2.95);
      const pTankR = lab.toScreen(-0.75, -2.95);
      const tx = pTankL.x;
      const ty = pTankL.y;
      const tw = pTankR.x - pTankL.x;
      const th = pTankR.y - pTankL.y;
      const sepFrac = clamp(0.18 + ((d - 0.15) / 0.45) * 0.30, 0.18, 0.48);
      const s1y = ty + th * (0.5 - sepFrac * 0.5);
      const s2y = ty + th * (0.5 + sepFrac * 0.5);
      const sx0 = tx + Math.max(18, tw * 0.11);
      const lamFrac = 0.068 + ((lam - 400) / 300) * 0.062;

      richText(ctx, '1. SU LEĞENİ (İKİ KAYNAK)', tx + tw * 0.5, ty - 11, `700 ${compact ? 7.6 : 8.8}px ${FONT_UI}`, toneColor('#0ea5e9', dark));

      // Su leğeni dış alüminyum şasi ve köşe bağlantı braketleri
      drawMetalRect(ctx, tx - 5, ty - 5, tw + 10, th + 10, { tone: 'dark', radius: 10 });
      for (const [bxC, byC] of [[tx - 2, ty - 2], [tx + tw - 4, ty - 2], [tx - 2, ty + th - 4], [tx + tw - 4, ty + th - 4]]) {
        drawBrassPin(ctx, bxC + 3, byC + 3, 2.4);
      }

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
            data[ptr++] = Math.round(5 + crest * 120 + (crest > 0.72 ? (crest - 0.72) * 280 : 0));
            data[ptr++] = Math.round(24 + ampAbs * 115 + crest * 98);
            data[ptr++] = Math.round(48 + ampAbs * 135 + crest * 72);
            data[ptr++] = 255;
          }
        }
        octx.putImageData(img, 0, 0);
        ctx.drawImage(canvas, tx, ty, tw, th);
      } else {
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

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(34,197,94,0.52)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx0, ty + th * 0.5);
      ctx.lineTo(tx + tw, ty + th * 0.5);
      ctx.stroke();
      ctx.restore();

      drawMetalRect(ctx, tx, ty, Math.max(8, sx0 - tx - 3), th, { tone: 'dark', dir: 'h' });
      drawBrassPin(ctx, sx0, s1y, 4.8, 'brass');
      drawBrassPin(ctx, sx0, s2y, 4.8, 'brass');
      richText(ctx, 'K₁', sx0 + 13, s1y, `800 8.0px ${FONT_MONO}`, '#fef08a');
      richText(ctx, 'K₂', sx0 + 13, s2y, `800 8.0px ${FONT_MONO}`, '#fef08a');
      richText(ctx, 'Merkez Katarı', tx + tw - 5, ty + th * 0.5 - 8, `700 7.1px ${FONT_UI}`, '#86efac', 'right');
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.42)' : 'rgba(2,132,199,0.48)';
      ctx.lineWidth = 1.5;
      rrect(ctx, tx, ty, tw, th, 8);
      ctx.stroke();

      // Interactive handle on K₁ to adjust slit/source separation d
      const k1W = lab.toWorld(sx0, s1y);
      const midTankW = lab.toWorld(sx0, ty + th * 0.5).y;
      const topTankW = lab.toWorld(sx0, ty).y;
      lab.registerHandle('slitMm', k1W.x, k1W.y, (_wx, wy) => {
        const sep = ((wy - midTankW) / Math.max(0.4, topTankW - midTankW));
        const dNew = 0.15 + ((sep - 0.18) / 0.30) * 0.45;
        st.slitMm = clamp(Math.round(dNew * 20) / 20, 0.15, 0.6);
      }, { color: '#fbbf24', radius: 8.5, hint: `Yarık aralığı d = ${fmt(d, 2)} mm` });

      // ---------- MIDDLE STAGE: Open-Stage Analogy Bridge Chips ----------
      const pMidL = lab.toScreen(-0.35, 2.75);
      const pMidR = lab.toScreen(2.70, -2.75);
      const mx = pMidL.x;
      const mw = pMidR.x - pMidL.x;
      const mh = pMidR.y - pMidL.y;
      richText(ctx, 'ANALOJİ', mx + mw * 0.5, ty - 11, `700 ${compact ? 7.6 : 8.8}px ${FONT_UI}`, toneColor('#f59e0b', dark));

      const pairs = [
        { a: 'K₁ ve K₂', b: 'Çift yarık (d)', c: '#0ea5e9' },
        { a: 'Tepe + Tepe', b: 'Aydınlık saçak', c: '#22c55e' },
        { a: 'Tepe + Çukur', b: 'Karanlık saçak', c: '#64748b' },
        { a: 'Katar aralığı', b: `Δx=${fmt(dxMm, 2)}mm`, c: '#f59e0b' }
      ];
      const pGap = compact ? 6 : 10;
      const pH = clamp((mh - pGap * 3) / 4, 30, 60);
      pairs.forEach((p, i) => {
        const py = pMidL.y + i * (pH + pGap);
        ctx.fillStyle = rgbaFromHex(p.c, dark ? 0.18 : 0.12);
        ctx.strokeStyle = p.c;
        ctx.lineWidth = 1.25;
        rrect(ctx, mx, py, mw, pH, 8);
        ctx.fill();
        ctx.stroke();
        richText(ctx, p.a, mx + mw * 0.5, py + pH * 0.34, `700 ${compact ? 7.3 : 8.8}px ${FONT_UI}`, dark ? '#f1f5f9' : '#0f172a', 'center', 'middle', mw - 12);
        richText(ctx, `⇄ ${p.b}`, mx + mw * 0.5, py + pH * 0.72, `700 ${compact ? 7.1 : 8.4}px ${FONT_UI}`, toneColor(p.c, dark), 'center', 'middle', mw - 12);
      });

      // ---------- RIGHT STAGE: Young Double-Slit Screen + cos² Intensity Profile ----------
      const pScrL = lab.toScreen(3.10, 2.95);
      const pScrR = lab.toScreen(7.00, -2.95);
      const ey = pScrL.y;
      const eh = pScrR.y - pScrL.y;
      const totalInnerW = pScrR.x - pScrL.x;
      const bandW = totalInnerW * 0.68;
      const traceW = totalInnerW - bandW - 6;
      const ex = pScrL.x;
      const traceX = ex + bandW + 6;

      richText(ctx, '2. IŞIK EKRANI (cos²)', ex + totalInnerW * 0.5, ey - 11, `700 ${compact ? 7.6 : 8.8}px ${FONT_UI}`, toneColor(lightHex, dark));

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

      const markFringe = (y, lbl, col) => {
        if (y < ey + 8 || y > ey + eh - 8) return;
        ctx.strokeStyle = rgbaFromHex(col, 0.78);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ex + 2, y);
        ctx.lineTo(ex + 12, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        rrect(ctx, ex + 12, y - 5.5, 16, 11, 3);
        ctx.fill();
        richText(ctx, lbl, ex + 14, y, `700 7.0px ${FONT_MONO}`, col, 'left');
      };
      markFringe(midY, 'A₀', '#ffffff');
      markFringe(midY - dxPx, 'A₁', '#fef08a');
      markFringe(midY - dxPx * 0.5, 'K₁', '#cbd5e1');
      ctx.restore();

      ctx.strokeStyle = rgbaFromHex(lightHex, 0.58);
      ctx.lineWidth = 1.2;
      rrect(ctx, ex, ey, bandW, eh, 6);
      ctx.stroke();

      if (dxPx >= 17 && midY + dxPx < ey + eh - 6) {
        drawDimBracket(ctx, ex + bandW - 14, midY, ex + bandW - 14, midY + dxPx, 'Δx', '#ffffff', true, 0);
      }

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
      richText(ctx, 'I', traceX + traceW * 0.5, ey + 9, `700 7.2px ${FONT_MONO}`, '#e2e8f0');

      drawStagePill(lab, 'top', `λ = ${fmt(lam, 0)} nm · d = ${fmt(d, 2)} mm · L = ${fmt(L, 1)} m`, lightHex, dark, { fontSize: 9.6, height: 21, mono: true });
      drawStagePill(lab, 'bottom', `Saçak genişliği ${fmt(dxMm, 2)} mm`, lightHex, true, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Fotoelektrik Etki Analojisi',
    formula: 'E_foton = n·(1 kr) ↔ h·f ,  E_k = E_foton − E₀  (Para üstü)',
    skill: 'FBAB5 • Kuantumlu Enerji ve Eşik Koşulunu Günlük Analojiyle Kavrama',
    outcome: 'Fotoelektrik etkideki (fotoelektrik olay) eşik enerjisini (E₀) GSM faturası minimum ödeme tutarına, Planck sabitini (h) ise 1 kuruşluk en küçük para birimine benzeterek elektron kopma koşulunu açıklar.',
    context: 'Bir GSM hattını açtırmak için tek seferde minimum fatura tutarı ödenmelidir; 10 kişinin ayrı ayrı eksik ödeme yapması hattı açmaz. Fotonlar da enerjilerini tek tek aktarır!',
    guide: [
      '1 Kuruş ↔ Planck sabiti (h): Ödeme yalnızca 1 kuruşun tam katlarıyla (kesikli/kuantumlu) yapılır.',
      'Minimum Fatura ↔ Eşik Enerjisi (E₀): Ödeme tutarı minimum faturadan azsa (E_f < E₀) hat açılmaz (elektron kopmaz).',
      'Para Üstü ↔ Kinetik Enerji (E_k = E_f − E₀): Artan tutar elektronun kinetik enerjisine dönüşür (sürati √E_k ile orantılıdır). Gelen kişi (foton) sayısı yalnızca açılan hat (elektron) sayısını artırır.'
    ],
    steps: [
      'Tahmin Et: Fatura 250 kuruş iken 200 kuruş ödersen ne beklersin? Foton modeliyle ilişkilendir.',
      'Gözle: Ödemeyi 250 ve 400 kuruş seçerek iki denemenin sonuçlarını kaydet.',
      'Açıkla: Hangi koşullarda para üstü aldın? Bu benzetmede eşik enerjisini ne temsil edebilir?'
    ],
    misconception: 'Eşik altındaki çok parlak (çok fotonlu) ışığın enerjisini biriktirip elektron koparacağını veya ışık şiddetinin elektronun kinetik enerjisini artıracağını sanmak.',
    boundary: 'Pedagojik ölçeklemede 1 kuruş = 0,01 eV enerji paketi olarak alınmıştır; klasik tek foton–tek elektron etkileşimi gösterilir ve elektron sürati v ∝ √E_k olarak ölçeklenir.',
    legend: [
      { color: '#f59e0b', label: 'Foton / Ödeme (E_f)' },
      { color: '#ef4444', label: 'Eşik / Min. fatura (E₀)' },
      { color: '#22c55e', label: 'Kinetik enerji / Para üstü (E_k)' }
    ],
    controls: [
      { id: 'coins', label: 'Ödeme', min: 50, max: 600, step: 25, default: 375, unit: 'kr' },
      { id: 'billKurus', label: 'Min. fatura', min: 150, max: 400, step: 25, default: 250, unit: 'kr' },
      { id: 'photonCount', label: 'Foton / kişi sayısı', min: 1, max: 5, step: 1, default: 3, unit: 'adet' }
    ],
    presets: [
      { label: 'Yetersiz Bakiye', values: { coins: 200, billKurus: 250, photonCount: 5 } },
      { label: 'Tam Eşik', values: { coins: 250, billKurus: 250, photonCount: 2 } },
      { label: 'Para Üstlü', values: { coins: 375, billKurus: 250, photonCount: 3 } },
      { label: 'Yüksek Enerji', values: { coins: 550, billKurus: 200, photonCount: 4 } }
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
      st.animT = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.animT = (st.animT || 0) + Math.min(0.05, Math.max(0, Number(dt) || 0));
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
      const relSpeed = unlocked && eK > 0 ? Math.sqrt(eK) : 0;
      const relCurrent = unlocked ? (nPh / 5) * 100 : 0;
      return {
        metrics: [
          { label: 'Para Üstü / E_k', value: fmt(eK, 2), unit: `eV (${fmt(eK * 100, 0)} kr)` },
          { label: 'Foton / Ödeme', value: fmt(eF, 2), unit: `eV (${fmt(coins, 0)} kr)` },
          { label: 'Eşik / Fatura', value: fmt(e0, 2), unit: `eV (${fmt(bill, 0)} kr)` },
          { label: 'Kopan Elektron', value: String(ejected), unit: `adet · fotoakım %${fmt(relCurrent, 0)}` },
          { label: 'Göreli Elektron Hızı', value: fmt(relSpeed, 2), unit: 'br' }
        ],
        headers: ['Ödeme (kr / eV)', 'Min. Fatura (kr / eV)', 'Foton Sayısı', 'Durum', 'E_k (eV)', 'Elektron'],
        row: [`${fmt(coins, 0)} / ${fmt(eF, 2)}`, `${fmt(bill, 0)} / ${fmt(e0, 2)}`, String(nPh), unlocked ? 'AÇILDI' : 'YETERSİZ', fmt(eK, 2), String(ejected)],
        note: unlocked
          ? `Fatura ödendi! Her foton bir elektron söktü (${ejected} adet) ve artan ${fmt(eK * 100, 0)} kr → ${fmt(eK, 2)} eV kinetik enerji oldu.`
          : `${fmt(bill - coins, 0)} kr eksik! ${nPh} foton gelse de paralar birleştirilemediği için elektron kopmaz.`,
        plot: {
          title: 'Foton Enerjisi ve Kinetik Enerji',
          xLabel: 'Foton enerjisi E_f (eV)',
          yLabel: 'Kinetik enerji E_k (eV)',
          xMin: 0.5,
          xMax: 6.0,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          seriesLabel: 'Artan enerji',
          point: { x: eF, y: curveFn(eF), label: `${fmt(eK, 2)} eV` }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = Boolean(lab.isDark);
      const coins = clamp(st.coins ?? 375, 50, 600);
      const bill = clamp(st.billKurus ?? 250, 150, 400);
      const nPh = Math.round(clamp(st.photonCount ?? 3, 1, 5));
      const unlocked = coins >= bill;
      const changeKr = unlocked ? coins - bill : 0;
      const eK = changeKr / 100;
      const speedNorm = eK > 0 ? Math.sqrt(eK / 4.5) : 0;
      const phHex = photonEnergyHex(coins);
      const t = st.animT || st.t || 0;

      const L = getStageLayout(lab, { headerH: 50, footerH: 52, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;
      const uScale = clamp(Math.min(L.body.w / 760, L.body.h / 275), 0.62, 1.25);

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, 'Fotoelektrik Olay · Kuantum Eşik Tezgâhı', {
        subtitle: unlocked
          ? `Foton enerjisi eşiği aştı: her foton 1 elektron söker, artan enerji kinetik enerjiye dönüşür`
          : `Foton enerjisi eşik altında (${fmt(bill - coins, 0)} kr eksik): fotonlar birleşerek elektron koparamaz`,
        badge: unlocked ? `AÇILDI · E_k ${fmt(eK, 2)} eV` : 'EŞİK ALTI · 0 e⁻',
        accent: unlocked ? '#22c55e' : '#ef4444',
        dark
      });

      const { x: bx, y: by, w: bw, h: bh } = L.body;

      // Atmospheric spotlight
      ctx.save();
      const spotG = ctx.createRadialGradient(bx + bw * 0.64, by + bh * 0.25, 16, bx + bw * 0.56, by + bh * 0.45, Math.max(bw, bh) * 0.72);
      spotG.addColorStop(0, rgbaFromHex(unlocked ? '#22c55e' : phHex, dark ? 0.14 : 0.08));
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

      // 2) LEFT APPARATUS: Bolted Anodized Quantum Threshold Kiosk (GSM / 1 kr Analogy)
      const stackMeter = bw < 525;
      const leftW = Math.round(bw * (stackMeter ? 0.46 : 0.40));
      const leftX = bx + 12;
      const kioskH = Math.max(130, benchY - by - 12);
      const kioskY = benchY - kioskH;

      drawContactShadow(ctx, leftX + leftW * 0.5, benchY + 1, leftW * 0.48, 5, 0.36);
      drawMetalRect(ctx, leftX, kioskY, leftW, kioskH, { tone: dark ? 'dark' : 'anodized', dir: 'v', radius: 10, bolts: true });

      // Kiosk top status bezel + LED
      drawStatusLED(ctx, leftX + 18, kioskY + 17, 4, unlocked ? '#22c55e' : '#ef4444', true, dark);
      richText(ctx, 'KUANTUM EŞİK TERMİNALİ', leftX + leftW * 0.5 + 4, kioskY + 17, `700 ${compact ? 8.2 : 9.4}px ${FONT_UI}`, dark ? '#e2e8f0' : '#f8fafc');

      // Recessed dark glass display window inside kiosk
      const winX = leftX + 12;
      const winY = kioskY + 30;
      const winW = leftW - 24;
      const winH = kioskH - 44;
      ctx.save();
      ctx.fillStyle = dark ? '#020617' : '#0f172a';
      ctx.strokeStyle = rgbaFromHex(unlocked ? '#22c55e' : '#f59e0b', 0.45);
      ctx.lineWidth = 1.4;
      rrect(ctx, winX, winY, winW, winH, 7);
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Metallic 1-kuruş stacked coin column on right side of display window
      const coinCx = winX + winW - (compact ? 22 : 28);
      const stackBaseY = winY + winH - (compact ? 24 : 28);
      const stackN = clamp(Math.round(coins / 85), 1, 7);
      for(let j=0;j<stackN;j++)studioArt.coin(ctx,coinCx,stackBaseY-j*4.2,11.5);
      studioArt.metal(ctx,coinCx-16,stackBaseY+3,32,4,true);
      richText(ctx, '1 kr ↔ h', coinCx, stackBaseY + 13, `700 ${compact ? 7.2 : 8.2}px ${FONT_MONO}`, '#fb923c');

      // 3 Calibrated Energy Bars inside Kiosk OLED Window
      const barAreaW = winW - (stackMeter ? 47 : compact ? 54 : 68);
      const barTop = winY + 20;
      const barMaxH = Math.max(42, winH - 42);
      const barW = clamp(barAreaW * 0.25, 8, 46);
      const threshY = barTop + barMaxH - (bill / 600) * barMaxH;

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(239,68,68,0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(winX + 8, threshY); ctx.lineTo(winX + barAreaW + 6, threshY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const drawKioskBar = (x, val, label, color) => {
        const bhBar = (val / 600) * barMaxH;
        const byBar = barTop + barMaxH - bhBar;
        const bg = ctx.createLinearGradient(x, byBar, x, barTop + barMaxH);
        bg.addColorStop(0, color);
        bg.addColorStop(1, rgbaFromHex(color, 0.45));
        ctx.fillStyle = bg;
        if (bhBar > 0) { rrect(ctx, x, byBar, barW, bhBar, 4); ctx.fill(); }
        if(bhBar>3)studioArt.metal(ctx,x,byBar,barW,3);
        richText(ctx, `${fmt(val, 0)}`, x + barW * 0.5, byBar - 8, `700 ${compact ? 7.8 : 8.8}px ${FONT_MONO}`, '#f8fafc');
        richText(ctx, stackMeter ? ({'Eşik E₀':'E₀', 'Ödeme':'E', 'Artan E_k':'Eₖ'})[label] : label, x + barW * 0.5, barTop + barMaxH + 12, `600 ${compact ? 7.2 : 8.2}px ${FONT_UI}`, '#cbd5e1');
      };
      const payBarX = winX + 10 + barAreaW * 0.34;
      drawKioskBar(winX + 10 + barAreaW * 0.02, bill, 'Eşik E₀', '#ef4444');
      drawKioskBar(payBarX, coins, 'Ödeme', phHex);
      drawKioskBar(winX + 10 + barAreaW * 0.66, changeKr, 'Artan E_k', '#22c55e');

      // Interactive handle on Ödeme bar top
      const payTopY = barTop + barMaxH - Math.max(4, (coins / 600) * barMaxH);
      const payW = lab.toWorld(payBarX + barW * 0.5, payTopY);
      const barBotW = lab.toWorld(payBarX, barTop + barMaxH).y;
      const barTopLimW = lab.toWorld(payBarX, barTop).y;
      lab.registerHandle('pay_coins', payW.x, payW.y, (_wx, wy) => {
        const frac = clamp((wy - barBotW) / Math.max(0.1, barTopLimW - barBotW), 0, 1);
        st.coins = clamp(Math.round((frac * 600) / 25) * 25, 50, 600);
        st.syncUI?.();
      }, { color: phHex, radius: 13, hint: 'Ödeme / Foton enerjisi (kr)' });

      // 3) RIGHT APPARATUS: Flagship Vacuum Photoelectric Tube + Recessed OLED Kinetic Energy Meter
      const rightX = leftX + leftW + 16;
      const rightW = bx + bw - 12 - rightX;
      const meterW = stackMeter ? rightW : compact ? 104 : clamp(130 * uScale, 110, 148);
      const meterH = clamp(82 * uScale, 68, 94);
      const tubeW = stackMeter ? rightW : rightW - meterW - 14;
      const tubeH = Math.max(60, kioskH - 18 - (stackMeter ? meterH + 10 : 0));
      const tubeX = rightX;
      const tubeY = benchY - tubeH - 16 * uScale;

      // Cast-iron pedestals supporting vacuum glass tube
      drawContactShadow(ctx, tubeX + tubeW * 0.5, benchY + 1, tubeW * 0.46, 5, 0.36);
      for (const pxOff of [tubeW * 0.22, tubeW * 0.78]) {
        drawMetalRect(ctx, tubeX + pxOff - 10 * uScale, tubeY + tubeH - 4, 20 * uScale, 16 * uScale, { tone: 'dark', dir: 'h', radius: 2 });
        drawMetalRect(ctx, tubeX + pxOff - 22 * uScale, benchY - 7 * uScale, 44 * uScale, 7 * uScale, { tone: 'steel', dir: 'v', radius: 3 });
      }

      // Borosilicate Vacuum Chamber
      drawGlassSlab(ctx, tubeX, tubeY, tubeW, tubeH, { tint: '#38bdf8', radius: clamp(tubeH * 0.22, 16, 34), dark, opacity: dark ? 0.18 : 0.28, streaks: true });

      const plateX = tubeX + tubeW * 0.40;
      const plateW = compact ? 10 : 14;
      const plateY = tubeY + 20;
      const plateH = tubeH - 40;
      const anodeX = tubeX + tubeW - (compact ? 22 : 28);

      drawMetalRect(ctx, plateX, plateY, plateW, plateH, { tone: 'steel', dir: 'h', radius: 3, bolts: true });
      drawMetalRect(ctx, anodeX, plateY + 6, 9, plateH - 12, { tone: 'copper', dir: 'h', radius: 2 });
      drawBrassPin(ctx, plateX + plateW * 0.5, plateY + plateH + 6, 3.5, 'steel');
      drawBrassPin(ctx, anodeX + 4.5, plateY + plateH + 6, 3.5, 'brass');
      richText(ctx, 'Katot (−)', plateX + plateW * 0.5, plateY - 9, `700 ${compact ? 7.2 : 8.4}px ${FONT_UI}`, dark ? '#e2e8f0' : '#1e293b');
      richText(ctx, 'Anot (+)', anodeX + 4, plateY - 9, `700 ${compact ? 7.2 : 8.4}px ${FONT_UI}`, toneColor('#f97316', dark));

      for(const x of [plateX+plateW/2,anodeX+4.5]){
        studioArt.knurl(ctx,x-10,plateY+plateH-4,20,9,true);
        studioArt.tubeFeedthrough(ctx,x,plateY,1,11);
        studioArt.tubeFeedthrough(ctx,x,plateY+plateH,-1,11);
        studioArt.metal(ctx,x-6,plateY+plateH+5,12,11);
      }
      for(const y of [tubeY+3,tubeY+tubeH-4]){
        studioArt.metal(ctx,tubeX+17,y,tubeW-34,3);
      }
      // Oscillating photon wave packets & ejected photoelectrons
      const uPh = (t * 1.15) % 1;
      const cycles = 2.0 + ((coins - 50) / 550) * 3.6;
      const pktLen = clamp((plateX - tubeX) * 0.36, 18, 36);
      const driftSpan = Math.max(16, anodeX - (plateX + plateW + 10) - 8);

      for (let i = 0; i < nPh; i++) {
        const yRow = plateY + ((i + 0.5) * plateH) / nPh;
        const phLead = tubeX + 10 + pktLen + ((uPh + i * 0.14) % 1) * Math.max(8, plateX - tubeX - pktLen - 13);
        const phTail = phLead - pktLen;

        ctx.save();
        ctx.strokeStyle = phHex;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let s = 0; s <= 22; s++) {
          const frac = s / 22;
          const px = phTail + frac * pktLen;
          const env = Math.sin(frac * Math.PI);
          const py = yRow + Math.sin(frac * Math.PI * 2 * cycles) * 4.4 * env;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = phHex;
        ctx.beginPath();
        ctx.moveTo(phLead + 3.8, yRow);
        ctx.lineTo(phLead - 2.5, yRow - 3.2);
        ctx.lineTo(phLead - 2.5, yRow + 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (unlocked) {
          if (eK <= 1e-6) {
            const hoverY = yRow + Math.sin(t * 3 + i) * 1.2;
            const eX = plateX + plateW + 12;
            drawShadedSphere(ctx, eX, hoverY, compact ? 4.8 : 5.8, '#38bdf8', { glow: 0.4 });
            richText(ctx, 'e⁻', eX, hoverY + 0.4, `800 ${compact ? 6.5 : 7.4}px ${FONT_UI}`, '#0f172a');
          } else {
            const uE = (t * speedNorm * 1.45 + i * 0.19) % 1;
            const eX = plateX + plateW + 10 + uE * driftSpan;
            const vecLen = clamp(speedNorm * (compact ? 18 : 28), 6, compact ? 18 : 28);
            if (eX + vecLen < anodeX - 2) {
              drawArrowPx(ctx, eX + 5, yRow, eX + 5 + vecLen, yRow, '#22c55e', 1.8, 4.5, { glow: true });
            }
            drawShadedSphere(ctx, eX, yRow, compact ? 4.8 : 5.8, '#38bdf8', { glow: 0.42 });
            richText(ctx, 'e⁻', eX, yRow + 0.4, `800 ${compact ? 6.5 : 7.4}px ${FONT_UI}`, '#0f172a');
          }
        } else {
          const jx = plateX + plateW * 0.5 + Math.sin(t * 9 + i) * 1.0;
          drawShadedSphere(ctx, jx, yRow, compact ? 3.8 : 4.5, '#64748b');
        }
      }

      // Recessed OLED Kinetic Energy Console on pedestal right beside the vacuum tube
      const mX = stackMeter ? tubeX : tubeX + tubeW + 14;
      const mY = stackMeter ? tubeY - meterH - 10 : benchY - meterH - 16 * uScale;
      drawContactShadow(ctx, mX + meterW * 0.5, benchY + 1, meterW * 0.4, 4, 0.34);
      drawMetalRect(ctx, mX + meterW * 0.5 - 7 * uScale, mY + meterH - 2, 14 * uScale, 16 * uScale, { tone: 'dark', dir: 'h', radius: 2 });
      drawMetalRect(ctx, mX + meterW * 0.5 - 24 * uScale, benchY - 6 * uScale, 48 * uScale, 6 * uScale, { tone: 'steel', dir: 'v', radius: 3 });
      drawDigitalMeter(ctx, mX, mY, meterW, meterH, {
        title: 'KİNETİK ENERJİ',
        value: fmt(eK, 2),
        unit: 'eV',
        sub: unlocked ? `${nPh} e⁻ koptu` : '0 e⁻ (Eşik altı)',
        accent: unlocked ? '#22c55e' : '#ef4444',
        dark,
        ledOn: unlocked,
        jacks: true,
        radius: 9
      });

      // Copper wire lead from anode terminal to digital meter
      ctx.save();
      ctx.strokeStyle = unlocked ? '#22c55e' : '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(anodeX + 4.5, plateY + plateH + 6);
      ctx.lineTo(anodeX + 4.5, benchY - 9 * uScale);
      ctx.lineTo(mX + 14, benchY - 9 * uScale);
      ctx.lineTo(mX + 14, mY + meterH);
      ctx.stroke();
      ctx.restore();

      // 4) Docked Bottom Telemetry Strip (zero overlapping floating pills)
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
      rrect(ctx, f.x, f.y + 2, f.w, f.h, 10);
      ctx.fill();

      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.94)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.24)' : 'rgba(15,23,42,0.14)';
      ctx.lineWidth = 1.2;
      rrect(ctx, f.x, f.y, f.w, f.h, 10);
      ctx.fill(); ctx.stroke();

      if (f.w > 24) {
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(f.x + 10, f.y + 1.1);
        ctx.lineTo(f.x + f.w - 10, f.y + 1.1);
        ctx.stroke();
      }

      const colW = f.w / 4;
      const tightCols = colW < 116;
      const cols = tightCols
        ? [
            { k: 'FOTON E_f', v: `${fmt(coins / 100, 2)} eV`, col: phHex },
            { k: 'EŞİK E₀', v: `${fmt(bill / 100, 2)} eV`, col: '#ef4444' },
            { k: 'KOPAN e⁻', v: `${unlocked ? nPh : 0} e⁻`, col: unlocked ? '#22c55e' : '#94a3b8' },
            { k: 'GÖRELİ HIZ', v: unlocked ? `%${fmt(speedNorm * 100, 0)}` : 'Yok', col: unlocked ? '#38bdf8' : '#94a3b8' }
          ]
        : [
            { k: 'FOTON (E_f)', v: `${fmt(coins / 100, 2)} eV (${fmt(coins, 0)} kr)`, col: phHex },
            { k: 'EŞİK (E₀)', v: `${fmt(bill / 100, 2)} eV (${fmt(bill, 0)} kr)`, col: '#ef4444' },
            { k: 'KOPAN ELEKTRON', v: `${unlocked ? nPh : 0} adet`, col: unlocked ? '#22c55e' : '#94a3b8' },
            { k: 'GÖRELİ HIZ', v: unlocked ? `%${fmt(speedNorm * 100, 0)}` : 'Kopma yok', col: unlocked ? '#38bdf8' : '#94a3b8' }
          ];
      cols.forEach((item, idx) => {
        const cxCol = f.x + idx * colW + colW * 0.5;
        if (idx > 0) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
          ctx.beginPath(); ctx.moveTo(f.x + idx * colW, f.y + 9); ctx.lineTo(f.x + idx * colW, f.y + f.h - 9); ctx.stroke();
        }
        richText(ctx, item.k, cxCol, f.y + 15, `700 ${tightCols ? 7.2 : (compact ? 7.5 : 8.5)}px ${FONT_UI}`, dark ? '#94a3b8' : '#64748b');
        richText(ctx, item.v, cxCol, f.y + 34, `700 ${tightCols ? 8.0 : (compact ? 8.6 : 10.2)}px ${FONT_MONO}`, toneColor(item.col, dark));
      });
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
    title: 'Diyotun Düz ve Ters Bağlanması',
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
      'Tahmin Et: Düz bağlantıda gerilimi artırırken akım için ne öngörüyorsun?',
      'Gözle: Ters bağlantıda aynı değerleri dene. Her gerilimde akımı kaydet.',
      'Açıkla: Direnci iki katına çıkardığında ölçtüğün akımlar değişti mi? Karşılaştırmanı açıkla.'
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
      { id: 'voltage', label: 'Pil gerilimi', min: 0, max: 6, step: 0.1, default: 3.0, unit: 'V' },
      { id: 'resistor', label: 'Koruma direnci', min: 50, max: 300, step: 25, default: 100, unit: 'Ω' }
    ],
    presets: [
      { label: 'Düz · Eşik Altı', values: { bias: 'forward', voltage: 0.4, resistor: 100 } },
      { label: 'Düz · Lamba Yanıyor', values: { bias: 'forward', voltage: 3.0, resistor: 100 } },
      { label: 'Düz · Parlak', values: { bias: 'forward', voltage: 5.7, resistor: 100 } },
      { label: 'Ters · Akım Yok', values: { bias: 'reverse', voltage: 5.0, resistor: 100 } }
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
    update() {},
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
            ? `Düz bağlantı · Akım ${fmt(iMa, 1)} mA`
            : `Pil gerilimi (${fmt(v, 1)} V) silisyum eşiğinin (0,7 V) altında; biraz daha artırın.`,
        plot: {
          title: 'Diyot Akım – Gerilim Karakteristiği',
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
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'modern' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const forward = st.bias !== 'reverse';
      const v = clamp(st.voltage ?? 3.0, 0, 6);
      const res = clamp(st.resistor ?? 100, 50, 300);
      const conducting = forward && v > 0.7;
      const iMa = conducting ? ((v - 0.7) / res) * 1000 : 0;
      const t = st.t || 0;
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- TOP STAGE: Electrical Diode + Lamp Circuit + Analog Ammeter ----------
      const pTopL = lab.toScreen(-7.0, 3.15);
      const pTopR = lab.toScreen(3.35, -0.35);
      const bx = pTopL.x;
      const by = pTopL.y;
      const bw = pTopR.x - pTopL.x;
      const bh = pTopR.y - pTopL.y;
      drawSafeCircuitBoard(lab, bx, by, bw, bh, dark);

      const toW = (sx, sy) => {
        const p = lab.toWorld(sx, sy);
        return [p.x, p.y];
      };

      const cxL = bx + clamp(bw * 0.12, 34, 68);
      const cxR = bx + bw - clamp(bw * 0.13, 38, 74);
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

      drawWirePath(lab, [toW(cxL, bMidY - batH * 0.5 - 4), toW(cxL, cyT), toW(dMidX - dHalf, cyT)], '#ef4444', 3.0);
      drawWirePath(lab, [toW(dMidX + dHalf, cyT), toW(cxR, cyT), toW(cxR, bMidY - lampR)], wireTopR, 3.0);
      drawWirePath(lab, [toW(cxR, bMidY + lampR), toW(cxR, cyB), toW(dMidX + rHalf, cyB)], wireRet, 3.0);
      drawWirePath(lab, [toW(dMidX - rHalf, cyB), toW(cxL, cyB), toW(cxL, bMidY + batH * 0.5)], wireRet, 3.0);

      if (conducting) {
        const chevSpd = clamp(0.45 + iMa * 0.045, 0.45, 3.0);
        lab.drawCurrentChevrons([toW(cxL, bMidY - batH * 0.5 - 6), toW(cxL, cyT), toW(dMidX - dHalf - 4, cyT)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(dMidX + dHalf + 4, cyT), toW(cxR, cyT), toW(cxR, bMidY - lampR - 4)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(cxR, bMidY + lampR + 4), toW(cxR, cyB), toW(dMidX + rHalf + 4, cyB)], chevSpd, '#fde047', t);
        lab.drawCurrentChevrons([toW(dMidX - rHalf - 4, cyB), toW(cxL, cyB), toW(cxL, bMidY + batH * 0.5 + 4)], chevSpd, '#fde047', t);
      }

      // Vertical cylindrical DC battery on left rail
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
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 0.8;
      rrect(ctx, cxL - batW * 0.25, batTop - 4.5, batW * 0.5, 4.5, 1.5);
      ctx.fill();
      ctx.stroke();
      richText(ctx, '+', cxL, batTop + capH * 0.52, `800 9.0px ${FONT_MONO}`, '#fef2f2');
      richText(ctx, '−', cxL, batTop + batH - (batH - capH) * 0.44, `800 9.4px ${FONT_MONO}`, '#e2e8f0');
      drawPill(ctx, cxL + (compact ? 32 : 40), bMidY, `${fmt(v, 1)} V`, '#ef4444', dark, { fontSize: compact ? 7.6 : 9.0, height: 17, padX: 6, mono: true });

      // Interactive handle on battery to adjust voltage
      const batWPos = lab.toWorld(cxL, bMidY);
      lab.registerHandle('voltage', batWPos.x, batWPos.y, (_wx, wy) => {
        const vNew = 3.0 + (wy - 1.4) * 1.6;
        st.voltage = clamp(Math.round(vNew * 5) / 5, 0, 6);
      }, { color: '#ef4444', radius: 9, hint: `Pil gerilimi V = ${fmt(v, 1)} V` });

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

      // Magnified P–N Junction cutaway inset
      const jW = clamp((cxR - cxL) * 0.48, 126, 260);
      const jH = clamp((cyB - cyT) * 0.44, 34, 58);
      const jX = dMidX - jW * 0.5;
      const jY = bMidY - jH * 0.5 + 1;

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
      ctx.fillStyle = rgbaFromHex(leftCol, dark ? 0.24 : 0.18);
      ctx.fillRect(jX, jY, jW * 0.5, jH);
      ctx.fillStyle = rgbaFromHex(rightCol, dark ? 0.24 : 0.18);
      ctx.fillRect(jX + jW * 0.5, jY, jW * 0.5, jH);
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.82)' : 'rgba(100,116,139,0.42)';
      ctx.fillRect(dMidX - deplW * 0.5, jY, deplW, jH);
      ctx.strokeStyle = conducting ? 'rgba(34,197,94,0.65)' : 'rgba(239,68,68,0.68)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(dMidX - deplW * 0.5, jY, deplW, jH);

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
          richText(ctx, isHole ? '+' : '−', cxP, rowY + 0.3, `800 ${compact ? 6.8 : 7.6}px ${FONT_MONO}`, '#0f172a');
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

      const [wrL, wyB] = toW(dMidX - rHalf, cyB);
      const [wrR] = toW(dMidX + rHalf, cyB);
      drawResistorSymbol(lab, wrL, wyB, wrR, wyB, '', { color: '#f59e0b', peaks: 5, ampPx: compact ? 5.8 : 7.6 });
      richText(ctx, `R = ${fmt(res, 0)} Ω`, dMidX, cyB + (compact ? 11 : 14), `700 ${compact ? 7.3 : 8.5}px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      drawBrassPin(ctx, cxL, cyT, 3.0, 'brass');
      drawBrassPin(ctx, cxR, cyT, 3.0, 'brass');
      drawBrassPin(ctx, cxL, cyB, 3.0, 'brass');
      drawBrassPin(ctx, cxR, cyB, 3.0, 'brass');

      // Top-right Analog Current Gauge
      lab.drawAnalogGauge(5.30, 1.40, 1.38, iMa, 110, 'Devre Akımı', 'mA', conducting ? '#22c55e' : '#ef4444', false);

      // ---------- BOTTOM STAGE: Glass Cutaway Water Pipe + Spring Check-Valve Analogy ----------
      const pPipeL = lab.toScreen(-6.6, -1.25);
      const pPipeR = lab.toScreen(6.6, -3.15);
      const pipeX = pPipeL.x;
      const pipeW = pPipeR.x - pPipeL.x;
      const pipeH = clamp(pPipeR.y - pPipeL.y, 28, 48);
      const pTop = pPipeL.y;
      const pipeY = pTop + pipeH * 0.5;
      const vx = pipeX + pipeW * 0.5;
      const openFrac = conducting ? clamp((v - 0.7) / 5.3, 0.22, 1.0) : 0;

      const highCol = dark ? 'rgba(14,165,233,0.52)' : 'rgba(56,189,248,0.58)';
      const lowCol = dark ? 'rgba(8,47,73,0.55)' : 'rgba(186,230,253,0.55)';
      ctx.fillStyle = conducting || forward ? highCol : lowCol;
      ctx.fillRect(pipeX + 6, pTop + 2, pipeW * 0.5 - 6, pipeH - 4);
      ctx.fillStyle = conducting || !forward ? highCol : lowCol;
      ctx.fillRect(vx, pTop + 2, pipeW * 0.5 - 6, pipeH - 4);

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

      drawGlassSlab(ctx, pipeX, pTop, pipeW, pipeH, { tint: '#38bdf8', radius: 4, dark, opacity: 0.16, streaks: true });
      for (const fx of [pipeX - 4, pipeX + pipeW - 6]) {
        drawMetalRect(ctx, fx, pTop - 5, 10, pipeH + 10, { tone: 'brass', radius: 2 });
        drawBrassPin(ctx, fx + 5, pTop - 1, 1.6, 'steel');
        drawBrassPin(ctx, fx + 5, pTop + pipeH + 1, 1.6, 'steel');
      }

      ctx.fillStyle = dark ? '#94a3b8' : '#334155';
      ctx.fillRect(vx - 7, pTop + pipeH - 6, 7, 5);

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
      richText(ctx, 'Yay ↔ 0,7 V', anchorX + 14, anchorY, `700 ${compact ? 6.5 : 7.5}px ${FONT_MONO}`, toneColor('#f59e0b', dark), 'left');

      ctx.save();
      ctx.translate(vx, pTop + 2.5);
      ctx.rotate(flapAngle);
      drawMetalRect(ctx, -2.8, 0, 5.6, flapLen, { tone: conducting ? 'steel' : 'dark', radius: 2 });
      ctx.fillStyle = conducting ? '#22c55e' : '#ef4444';
      ctx.fillRect(-2.0, 2, 4.0, flapLen - 4);
      ctx.restore();
      drawBrassPin(ctx, vx, pTop + 2.5, 3.6, 'brass');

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

      richText(ctx, 'TEKYÖNLÜ SU ÇEKVALFİ ANALOJİSİ', pipeX + pipeW * 0.5, pTop - 14, `700 8.5px ${FONT_UI}`, toneColor('#0ea5e9', dark));

      drawStagePill(lab, 'top', forward ? `Düz Bağlama (+ → Anot P) · V = ${fmt(v, 1)} V · R = ${fmt(res, 0)} Ω` : `Ters Bağlama (+ → Katot N) · V = ${fmt(v, 1)} V · Akım Kesik`, conducting ? '#22c55e' : '#ef4444', dark, { fontSize: 9.6, height: 21, dot: conducting });
      drawStagePill(lab, 'bottom', conducting ? `Kapak AÇIK · I = ${fmt(iMa, 1)} mA (Silisyum eşiği 0,7 V aşıldı)` : `Kapak KAPALI · I = 0,0 mA`, conducting ? '#22c55e' : '#ef4444', true, { fontSize: 9.3, height: 20, mono: true });
    }
  }
];
