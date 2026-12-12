/**
 * TYMM Fizik Laboratuvarı — 10. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.10.1.3-zengin : ★ Çoklu Hareketli ve Grafik Dönüşümü (x–t / v–t / a–t)
 *  - FİZ.10.2.5-zengin : ★ Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli
 *  - FİZ.10.4.1-zengin : Sarkaç ve Yay Periyodu Matematiksel Modeli (T²–L / T²–m)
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
  drawShadedSphere,
  drawWoodBox,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const FONT_UI = '"Outfit", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';
// Broad-spectrum white light (CRI ~85–90) theoretical luminous efficacy ceiling (555 nm monochromatic green peak = 683 lm/W)
const WHITE_LIGHT_MAX_LM_W = 330;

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

/* ---------- 1. Multi-object kinematics & graph conversion ---------- */
function solveMultiMotion(xA0, vA, vB0, aB, timeS) {
  const xA = xA0 + vA * timeS;
  const xB = vB0 * timeS + 0.5 * aB * timeS * timeS;
  const vB = vB0 + aB * timeS;
  const gap = xB - xA;
  const alwaysTogether = Math.abs(xA0) < 1e-6 && Math.abs(vB0 - vA) < 1e-6 && aB <= 1e-6;
  const startsSideBySideBAhead = Math.abs(xA0) < 1e-6 && (vB0 > vA + 1e-6 || (Math.abs(vB0 - vA) <= 1e-6 && aB > 1e-6));
  let meetT = null;
  if (alwaysTogether || startsSideBySideBAhead) {
    meetT = 0;
  } else if (aB > 1e-6) {
    const b = vB0 - vA;
    const c = -xA0;
    const disc = b * b - 4 * (0.5 * aB) * c;
    if (disc >= 0) {
      const t1 = (-b + Math.sqrt(disc)) / aB;
      if (t1 >= 0 && t1 <= 30) meetT = t1;
    }
  } else if (vB0 > vA + 1e-6) {
    meetT = xA0 / (vB0 - vA);
  }
  return { xA, xB, vB, gap, meetT, alwaysTogether, startsSideBySideBAhead };
}

/* ---------- 2. Energy-efficient smart lighting / building ---------- */
function solveLighting(lumens, lampCount, hoursDay, efficacy, sensorPct) {
  const wattPerLamp = lumens / efficacy;
  const totalW = lampCount * wattPerLamp;
  const factor = 1 - sensorPct / 100;
  const kwhYear = 365 * (totalW / 1000) * hoursDay * factor;
  const refW = lampCount * (lumens / 12);
  const refKwhYear = 365 * (refW / 1000) * hoursDay;
  const savedKwh = Math.max(0, refKwhYear - kwhYear);
  const savingPct = refKwhYear > 1e-6 ? (savedKwh / refKwhYear) * 100 : 0;
  const co2Kg = kwhYear * 0.42;
  const lampType = efficacy < 25 ? 'Akkor' : efficacy < 45 ? 'Halojen' : efficacy < 78 ? 'Floresan (CFL)' : 'LED';
  const cctLabel = efficacy < 25 ? '2700 K' : efficacy < 56 ? '3000 K' : efficacy < 90 ? '4000 K' : '5500 K';
  const lightShare = clamp(efficacy / WHITE_LIGHT_MAX_LM_W, 0.02, 0.45);
  const heatShare = 1 - lightShare;
  return { wattPerLamp, totalW, kwhYear, refKwhYear, savedKwh, savingPct, co2Kg, lampType, cctLabel, lightShare, heatShare };
}

/* ---------- 3. Pendulum & spring period modeling ---------- */
function solveOscillators(lengthM, gravity, massKg, springK) {
  const tPend = 2 * Math.PI * Math.sqrt(lengthM / gravity);
  const tSpring = 2 * Math.PI * Math.sqrt(massKg / springK);
  const fPend = 1 / tPend;
  const fSpring = 1 / tSpring;
  const eqExt = (massKg * gravity) / springK;
  return { tPend, tSpring, fPend, fSpring, tPendSq: tPend * tPend, tSpringSq: tSpring * tSpring, eqExt };
}

function gravityHint(g) {
  if (Math.abs(g - 1.6) <= 0.25) return 'Ay (1,6 m/s²)';
  if (Math.abs(g - 3.7) <= 0.35) return 'Mars (3,7 m/s²)';
  if (Math.abs(g - 9.8) <= 0.35) return 'Dünya (9,8 m/s²)';
  if (g >= 14.0) return 'Yüksek çekim';
  return `g = ${fmt(g, 1)} m/s²`;
}

export const GRADE10_ENRICHMENT_EXTRA_SIMS = [
  /* =========================================================================
     FİZ.10.1.3-zengin : ★ Çoklu Hareketli ve Grafik Dönüşümü (x–t/v–t/a–t)
     ========================================================================= */
  {
    code: 'FİZ.10.1.3-zengin',
    outcomeCode: 'FİZ.10.1.3',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 10.1 Kuvvet ve Hareket — Zenginleştirme (Fen Lisesi): Çoklu hareketli ve x–t / v–t / a–t grafik dönüşümü',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Çoklu Hareketli ve Grafik Dönüşümü (x–t / v–t / a–t)',
    formula: 'x_A = x₀ + v_A·t ,  x_B = v_0B·t + ½a_B·t² ,  Δx = Alan(v–t)',
    skill: 'FBAB10 • Hareket Grafikleri Arasında Eşzamanlı Dönüşüm Yapma',
    outcome: 'Aynı yoldaki sabit hızlı ve sabit ivmeli iki hareketlinin a–t, v–t ve x–t grafiklerini eğim ve alan ilişkisiyle eşzamanlı dönüştürür.',
    context: 'Trafikte önden sabit hızla geçen bir araçla geriden hızlanan bir aracın yetişme anı, iki aracın v–t grafikleri altındaki alanlar (başlangıç farkı dâhil) eşitlendiğinde oluşur.',
    guide: [
      'v–t grafiğinin eğimi ivmeyi (a), zaman ekseniyle arasındaki alan ise yer değiştirmeyi (Δx) verir.',
      'B aracı A ile aynı hıza ulaştığı anda yetişmez; o an iki araç arasındaki farkın en büyük olduğu andır.',
      'x–t grafiğinde eğrilerin kesişme noktası araçların yan yana geldiği (x_A = x_B) anı, eğriye çizilen teğetin eğimi ise anlık hızı (v_B) gösterir.'
    ],
    steps: [
      'Ön ayarlardan “Yetişme Anı”nı seçin ve v–t grafiğindeki yamuk alanın (B) dikdörtgen alan + x₀ (A) toplamına eşitliğini görün.',
      'Aynı hız anına (t = (v_A − v_0B)/a_B) gelin ve x–t grafiğindeki düşey farkın maksimum olduğunu fark edin.',
      'İvmeyi a_B = 0 yapıp v_0B > v_A seçerek iki sabit hızlı aracın doğrusal x–t kesişimini inceleyin.'
    ],
    misconception: 'Hız–zaman (v–t) grafiklerinin kesiştiği anda iki aracın yan yana geldiğini düşünmek; kesişim yalnızca hızların eşitlendiğini gösterir.',
    boundary: 'Tek boyutta sürtünmesiz ve ivmenin sabit kaldığı [0, 10 s] aralığındaki hareket modellenir.',
    legend: [
      { color: '#38bdf8', label: 'A aracı (sabit hızlı)' },
      { color: '#f59e0b', label: 'B aracı (sabit ivmeli)' },
      { color: '#22c55e', label: 'Yetişme / gözlem anı' }
    ],
    controls: [
      { id: 'xA0', label: 'A başlangıç konumu (x₀)', min: 0, max: 60, step: 5, default: 20, unit: 'm' },
      { id: 'vA', label: 'A sabit hızı (v_A)', min: 2, max: 20, step: 1, default: 10, unit: 'm/s' },
      { id: 'vB0', label: 'B ilk hızı (v_0B)', min: 0, max: 16, step: 1, default: 2, unit: 'm/s' },
      { id: 'aB', label: 'B ivmesi (a_B)', min: 0, max: 4, step: 0.25, default: 2.5, unit: 'm/s²' },
      { id: 'timeS', label: 'Gözlem anı (t)', min: 0, max: 10, step: 0.5, default: 5, unit: 's' }
    ],
    presets: [
      { label: 'Klasik Takip', values: { xA0: 20, vA: 10, vB0: 2, aB: 2.5, timeS: 5 } },
      { label: 'Aynı Hız Anı (t=4 s)', values: { xA0: 20, vA: 10, vB0: 2, aB: 2, timeS: 4 } },
      { label: 'Yetişme Anı (t=8 s)', values: { xA0: 16, vA: 10, vB0: 4, aB: 2, timeS: 8 } },
      { label: 'İki Sabit Hızlı', values: { xA0: 24, vA: 8, vB0: 14, aB: 0, timeS: 4 } }
    ],
    probe: {
      question: 'İki hareketlinin v–t grafiklerinin t = 4 s anında kesişmesi kesinlikle neyi gösterir?',
      options: ['t = 4 s’de yan yana olduklarını', 't = 4 s’de aynı ivmeye sahip olduklarını', 't = 4 s’de anlık hızlarının eşit olduğunu', 't = 4 s’ye kadar eşit yol aldıklarını'],
      correct: 2,
      explanation: 'v–t grafiğinde dikey eksen hızı temsil ettiği için eğrilerin kesişimi yalnızca o andaki hızların eşit olduğunu verir.'
    },
    init(st) {
      st.xA0 = st.xA0 ?? 20;
      st.vA = st.vA ?? 10;
      st.vB0 = st.vB0 ?? 2;
      st.aB = st.aB ?? 2.5;
      st.timeS = st.timeS ?? 5;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const xA0 = clamp(st.xA0 ?? 20, 0, 60);
      const vA = clamp(st.vA ?? 10, 2, 20);
      const vB0 = clamp(st.vB0 ?? 2, 0, 16);
      const aB = clamp(st.aB ?? 2.5, 0, 4);
      const timeS = clamp(st.timeS ?? 5, 0, 10);
      const r = solveMultiMotion(xA0, vA, vB0, aB, timeS);
      const curveFn = (t) => vB0 * t + 0.5 * aB * t * t;
      const secondaryFn = (t) => xA0 + vA * t;
      const b1 = sampleBounds(curveFn, 0, 10, [0, r.xB]);
      const b2 = sampleBounds(secondaryFn, 0, 10, [0, r.xA]);
      let note;
      if (r.alwaysTogether) {
        note = 'İki araç t = 0’dan itibaren aynı sabit hızla tüm hareket boyunca yan yana gider.';
      } else if (r.startsSideBySideBAhead) {
        note = 'İki araç t = 0’da yan yana başlar; B aracı daha hızlı/ivmeli olduğu için önde gider.';
      } else if (r.meetT !== null) {
        note = `B aracı A’ya t = ${fmt(r.meetT, 2)} s’de x = ${fmt(xA0 + vA * r.meetT, 1)} m konumunda yetişir.`;
      } else {
        note = 'Bu parametrelerle B aracı A aracına yetişemiyor; a_B veya v_0B değerini artırın.';
      }
      return {
        metrics: [
          { label: 'B Konumu (x_B)', value: fmt(r.xB, 1), unit: 'm' },
          { label: 'A Konumu (x_A)', value: fmt(r.xA, 1), unit: 'm' },
          { label: 'B Hızı (v_B)', value: fmt(r.vB, 1), unit: 'm/s' },
          { label: 'Yetişme Anı', value: r.alwaysTogether ? 'Hep' : (r.meetT !== null ? fmt(r.meetT, 2) : 'Yok'), unit: !r.alwaysTogether && r.meetT !== null ? 's' : '' }
        ],
        headers: ['t (s)', 'x_A (m)', 'x_B (m)', 'v_A (m/s)', 'v_B (m/s)', 'x_B − x_A (m)'],
        row: [fmt(timeS, 1), fmt(r.xA, 1), fmt(r.xB, 1), fmt(vA, 1), fmt(r.vB, 1), fmt(r.gap, 1)],
        note,
        plot: {
          title: 'Konum–Zaman (x–t) Karşılaştırması',
          xLabel: 'Zaman t (s)',
          yLabel: 'Konum x (m)',
          xMin: 0,
          xMax: 10,
          yMin: 0,
          yMax: Math.max(b1.yMax, b2.yMax, 40),
          curveFn,
          secondaryFn,
          seriesLabel: 'B aracı (ivmeli)',
          secondaryLabel: 'A aracı (sabit hızlı)',
          point: { x: timeS, y: curveFn(timeS), label: `t=${fmt(timeS, 1)} s` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const xA0 = clamp(st.xA0 ?? 20, 0, 60);
      const vA = clamp(st.vA ?? 10, 2, 20);
      const vB0 = clamp(st.vB0 ?? 2, 0, 16);
      const aB = clamp(st.aB ?? 2.5, 0, 4);
      const timeS = clamp(st.timeS ?? 5, 0, 10);
      const r = solveMultiMotion(xA0, vA, vB0, aB, timeS);

      const f = beginLabFrame(lab, { accent: '#38bdf8' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#0a1220' : '#f1f5f9', dark ? '#111b2d' : '#e4ecf4', dark ? '#090f1b' : '#d8e4f0');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.017, 8, 12);
      const trackH = clamp(f.h * 0.315, 98, 158);
      const tx = f.x + pad;
      const ty = f.y + pad;
      const tw = f.w - pad * 2;

      drawCard(ctx, tx, ty, tw, trackH, dark, {
        radius: 11,
        title: `ÇİFT ŞERİTLİ OTOYOL · t = ${fmt(timeS, 1)} s  (Δx_fark = ${r.gap >= 0 ? '+' : ''}${fmt(r.gap, 1)} m)`,
        accent: '#38bdf8'
      });

      const roadX = tx + 24;
      const roadW = tw - 48;
      const roadY = ty + 32;
      const roadH = trackH - 54;

      // Curbs & asphalt gradient
      ctx.fillStyle = dark ? '#475569' : '#94a3b8';
      rrect(ctx, roadX, roadY - 3, roadW, roadH + 6, 7);
      ctx.fill();
      const asp = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
      asp.addColorStop(0, dark ? '#1e293b' : '#475569');
      asp.addColorStop(0.5, dark ? '#152030' : '#334155');
      asp.addColorStop(1, dark ? '#1e293b' : '#475569');
      ctx.fillStyle = asp;
      rrect(ctx, roadX, roadY, roadW, roadH, 5);
      ctx.fill();

      // Solid shoulder lines + dashed centerline
      ctx.strokeStyle = 'rgba(248,250,252,0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(roadX + 6, roadY + 3.5);
      ctx.lineTo(roadX + roadW - 6, roadY + 3.5);
      ctx.moveTo(roadX + 6, roadY + roadH - 3.5);
      ctx.lineTo(roadX + roadW - 6, roadY + roadH - 3.5);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = 'rgba(253,224,71,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(roadX + 10, roadY + roadH * 0.5);
      ctx.lineTo(roadX + roadW - 10, roadY + roadH * 0.5);
      ctx.stroke();
      ctx.restore();

      const maxX = Math.max(120, xA0 + vA * 10, vB0 * 10 + 0.5 * aB * 100);
      const pxOf = (x) => roadX + 20 + clamp(x / maxX, 0, 1) * (roadW - 44);

      // Start gate checkered strip at x = 0
      const x0Px = pxOf(0);
      const sq = Math.max(4, roadH / 10);
      for (let k = 0; k < Math.floor(roadH / sq); k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(248,250,252,0.72)' : 'rgba(15,23,42,0.72)';
        ctx.fillRect(x0Px - 2.5, roadY + k * sq, 5, sq);
      }

      // Metric mileposts
      for (let i = 0; i <= 5; i++) {
        const xv = (maxX * i) / 5;
        const mx = pxOf(xv);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.45)' : 'rgba(51,65,85,0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(mx, roadY + roadH + 2);
        ctx.lineTo(mx, roadY + roadH + 7);
        ctx.stroke();
        richText(ctx, `${fmt(xv, 0)} m`, mx, roadY + roadH + 14, `600 8.8px ${FONT_MONO}`, dark ? '#94a3b8' : '#334155');
      }

      // Green overtaking flag marker if 0 < meetT <= 10
      if (r.meetT !== null && r.meetT > 0.05 && r.meetT <= 10) {
        const mx = pxOf(xA0 + vA * r.meetT);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, roadY - 2);
        ctx.lineTo(mx, roadY + roadH + 2);
        ctx.stroke();
        ctx.restore();
        richText(ctx, `⚑ ${fmt(r.meetT, 1)} s`, mx, roadY - 8, `700 8.2px ${FONT_MONO}`, toneColor('#22c55e', dark));
      }

      // Detailed two-tone side-view car helper
      const drawCar = (x, cy, mainCol, darkCol, tag, vel) => {
        const cx = pxOf(x);
        const cw = 36;
        const ch = 15;
        // Headlight glow
        const hl = ctx.createLinearGradient(cx + cw * 0.5, cy, cx + cw * 0.5 + 24, cy);
        hl.addColorStop(0, 'rgba(254,240,138,0.42)');
        hl.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = hl;
        ctx.beginPath();
        ctx.moveTo(cx + cw * 0.5, cy - 3);
        ctx.lineTo(cx + cw * 0.5 + 24, cy - 8);
        ctx.lineTo(cx + cw * 0.5 + 24, cy + 7);
        ctx.lineTo(cx + cw * 0.5, cy + 4);
        ctx.closePath();
        ctx.fill();

        drawContactShadow(ctx, cx, cy + ch * 0.52, cw * 0.5, 3, 0.36);
        // Body
        const cg = ctx.createLinearGradient(cx, cy - ch * 0.6, cx, cy + ch * 0.5);
        cg.addColorStop(0, mainCol);
        cg.addColorStop(1, darkCol);
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.1;
        rrect(ctx, cx - cw * 0.5, cy - ch * 0.35, cw, ch * 0.78, 4.5);
        ctx.fill();
        ctx.stroke();
        // Cabin roof
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - ch * 0.32);
        ctx.lineTo(cx - 5, cy - ch * 0.72);
        ctx.lineTo(cx + 6, cy - ch * 0.72);
        ctx.lineTo(cx + 12, cy - ch * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Windshield
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - ch * 0.64);
        ctx.lineTo(cx + 5.5, cy - ch * 0.64);
        ctx.lineTo(cx + 10.2, cy - ch * 0.35);
        ctx.lineTo(cx + 2, cy - ch * 0.35);
        ctx.closePath();
        ctx.fill();
        // Wheels
        for (const wx of [cx - 10.5, cx + 10.5]) {
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.arc(wx, cy + ch * 0.38, 4.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(wx, cy + ch * 0.38, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        richText(ctx, tag, cx - 2, cy + 1, `800 8.5px ${FONT_UI}`, '#0f172a');
        if (vel > 0.2) {
          const vPx = clamp(vel * 1.15, 8, 44);
          drawArrowPx(ctx, cx + cw * 0.5 + 2, cy, cx + cw * 0.5 + 2 + vPx, cy, mainCol, 2.2, 5.8);
        }
      };
      drawCar(r.xA, roadY + roadH * 0.29, '#38bdf8', '#0284c7', 'A', vA);
      drawCar(r.xB, roadY + roadH * 0.73, '#fbbf24', '#d97706', 'B', r.vB);

      // Three synchronized conversion graphs: a–t  ↔  v–t  ↔  x–t
      const gTop = ty + trackH + 12;
      const gH = f.y + f.h - gTop - pad;
      const gGap = compact ? 10 : 16;
      const gW = (tw - gGap * 2) / 3;
      const dxA = vA * timeS;
      const dxB = r.xB;

      const drawMiniPlot = (idx, title, yMax, fnA, fnB, opts = {}) => {
        const gx = tx + idx * (gW + gGap);
        drawCard(ctx, gx, gTop, gW, gH, dark, { radius: 10, title, accent: idx === 1 ? '#22c55e' : (idx === 2 ? '#38bdf8' : '#a78bfa') });
        const px = gx + 31;
        const py = gTop + 32;
        const pw = gW - 42;
        const ph = gH - 54;

        // Subtle plot surface & grid
        ctx.fillStyle = dark ? 'rgba(6,13,24,0.52)' : 'rgba(248,250,252,0.82)';
        rrect(ctx, px, py, pw, ph, 4);
        ctx.fill();
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.14)';
        ctx.lineWidth = 0.8;
        for (let k = 1; k < 4; k++) {
          const yy = py + (ph * k) / 4;
          const xx = px + (pw * k) / 4;
          ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(xx, py); ctx.lineTo(xx, py + ph); ctx.stroke();
        }

        const sx = (t) => px + (t / 10) * pw;
        const sy = (y) => py + ph - clamp(y / Math.max(yMax, 1), 0, 1) * ph;

        // Shaded rectangle (A) and trapezoid (B) under v–t curve
        if (opts.shadeArea && timeS > 0.05) {
          ctx.fillStyle = rgbaFromHex('#38bdf8', 0.14);
          ctx.fillRect(sx(0), sy(vA), sx(timeS) - sx(0), sy(0) - sy(vA));
          ctx.fillStyle = rgbaFromHex('#f59e0b', 0.22);
          ctx.beginPath();
          ctx.moveTo(sx(0), sy(0));
          for (let i = 0; i <= 20; i++) {
            const tv = (timeS * i) / 20;
            ctx.lineTo(sx(tv), sy(fnB(tv)));
          }
          ctx.lineTo(sx(timeS), sy(0));
          ctx.closePath();
          ctx.fill();
          if (pw > 100 && ph > 70) {
            richText(ctx, `Δx_B=${fmt(dxB, 0)}m`, sx(timeS * 0.52), sy(0) - 9, `700 7.8px ${FONT_MONO}`, toneColor('#f59e0b', dark));
            richText(ctx, `Δx_A=${fmt(dxA, 0)}m`, px + pw - 4, py + 9, `700 7.6px ${FONT_MONO}`, toneColor('#38bdf8', dark), 'right');
          }
        }

        const trace = (fn, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          for (let i = 0; i <= 36; i++) {
            const tv = (10 * i) / 36;
            const xx = sx(tv);
            const yy = sy(fn(tv));
            if (i === 0) ctx.moveTo(xx, yy);
            else ctx.lineTo(xx, yy);
          }
          ctx.stroke();
        };
        trace(fnA, '#38bdf8');
        trace(fnB, '#f59e0b');

        // Live tangent slope line on x–t curve for B at t = timeS
        if (opts.showTangent) {
          const tL = Math.max(0, timeS - 1.9);
          const tR = Math.min(10, timeS + 1.9);
          const yL = r.xB + r.vB * (tL - timeS);
          const yR = r.xB + r.vB * (tR - timeS);
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx(tL), sy(yL));
          ctx.lineTo(sx(tR), sy(yR));
          ctx.stroke();
          ctx.restore();
          if (pw > 105) {
            richText(ctx, `eğim=${fmt(r.vB, 1)} m/s`, px + 5, py + 9, `700 7.5px ${FONT_MONO}`, toneColor('#ef4444', dark), 'left');
          }
        }

        // Axes
        ctx.strokeStyle = dark ? 'rgba(203,213,225,0.48)' : 'rgba(51,65,85,0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + ph);
        ctx.lineTo(px + pw, py + ph);
        ctx.stroke();

        // Active time cursor
        ctx.strokeStyle = rgbaFromHex('#22c55e', 0.85);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx(timeS), py);
        ctx.lineTo(sx(timeS), py + ph);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(sx(timeS), sy(fnA(timeS)), 3.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(sx(timeS), sy(fnB(timeS)), 3.7, 0, Math.PI * 2); ctx.fill();

        richText(ctx, fmt(yMax, 0), px - 4, py + 4, `600 8.3px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
        richText(ctx, '0', px - 4, py + ph, `600 8.3px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
        richText(ctx, '0', px, py + ph + 11, `600 8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
        richText(ctx, 't (s)', px + pw * 0.5, py + ph + 11, `600 8.4px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
        richText(ctx, '10', px + pw, py + ph + 11, `600 8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      };

      const maxV = Math.max(20, vA * 1.15, (vB0 + aB * 10) * 1.1);
      drawMiniPlot(0, 'a–t (İvme · m/s²)', 4.5, () => 0, () => aB);
      drawMiniPlot(1, 'v–t (Hız · m/s)', maxV, () => vA, (t) => vB0 + aB * t, { shadeArea: true });
      drawMiniPlot(2, 'x–t (Konum · m)', maxX, (t) => xA0 + vA * t, (t) => vB0 * t + 0.5 * aB * t * t, { showTangent: true });

      // Visual conversion bridge badges between a–t ↔ v–t ↔ x–t
      if (!compact) {
        const bMidY = gTop + gH * 0.52;
        for (const i of [0, 1]) {
          const bx = tx + (i + 1) * gW + i * gGap + gGap * 0.5;
          drawPill(ctx, bx, bMidY - 12, 'alan →', '#22c55e', dark, { fontSize: 7.4, height: 15, padX: 5 });
          drawPill(ctx, bx, bMidY + 12, '← eğim', '#f59e0b', dark, { fontSize: 7.4, height: 15, padX: 5 });
        }
      }

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.10.2.5-zengin : ★ Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli
     ========================================================================= */
  {
    code: 'FİZ.10.2.5-zengin',
    outcomeCode: 'FİZ.10.2.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 10.2 Enerji — Zenginleştirme (Fen Lisesi): Enerji tasarruflu aydınlatma ve akıllı bina STEM modeli',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli',
    formula: 'P = Φ / η ,  E_yıl = 365 · N · P · t · (1 − s)',
    skill: 'FBAB12 • Aydınlatma Verimliliği ve Yıllık Enerji Tasarrufu Modelleme',
    outcome: 'Aynı ışık akısını sağlayan farklı lamba teknolojilerinin ve sensörlü otomasyonun yıllık elektrik tüketimi ile karbon salımına etkisini hesaplar.',
    context: 'Bir sınıf veya evde aynı parlaklığı (lümen) üretmek için akkor ampul enerjinin yaklaşık %96’sını ısıya dönüştürürken yüksek verimli beyaz LED ~%30–36’sını görünür ışığa çevirir ve çok daha az güç çeker.',
    guide: [
      'Aydınlatma performansında belirleyici olan watt (harcanan güç) değil, lümen (üretilen ışık) ve ışık etkinliğidir (η = lm/W).',
      'Geniş tayflı beyaz ışığın (CRI ≈ 85–90) kuramsal etkinlik üst sınırı ≈ 330 lm/W’tır (tek dalga boylu 555 nm yeşil ışıkta 683 lm/W). Bu nedenle 96 lm/W’lık beyaz LED elektriğin ≈ %29’unu, 12 lm/W’lık akkor ise ≈ %3,6’sını görünür ışığa dönüştürür.',
      'Gün ışığı ve hareket sensörleri gereksiz açık kalma süresini azaltarak toplam tasarrufu daha da büyütür.'
    ],
    steps: [
      'Işık etkinliğini 12 lm/W (akkor) düzeyinden 96 lm/W (LED) düzeyine çıkarın ve atık ısı dalgaları ile güç tüketiminin nasıl düştüğünü izleyin.',
      'Gün ışığı/hareket sensörünü %0’dan %30’a çıkararak pencereden giren gün ışığı desteğini ve yıllık kWh / CO₂ kazancını okuyun.',
      'Işık akısını 1200 lm yapıp okul sınıfı (16 armatür) için yıllık tüketim eğrisini karşılaştırın.'
    ],
    misconception: 'Watt değeri büyük olan lambanın her zaman daha parlak ışık verdiğini veya bir LED lambanın elektriğin %80–100’ünü görünür ışığa çevirdiğini sanmak.',
    boundary: 'Karbon emisyon katsayısı 0,42 kg CO₂/kWh; beyaz ışık ışıma verimi geniş tayflı beyaz ışık kuramsal üst sınırı 330 lm/W (tek renkli 555 nm yeşil: 683 lm/W) referans alınarak hesaplanır.',
    legend: [
      { color: '#22c55e', label: 'Seçilen sistem (kWh/yıl)' },
      { color: '#ef4444', label: 'Akkor referans (12 lm/W)' },
      { color: '#f59e0b', label: 'Işık etkinliği (lm/W)' }
    ],
    controls: [
      { id: 'efficacy', label: 'Işık etkinliği (η)', min: 12, max: 120, step: 4, default: 96, unit: 'lm/W' },
      { id: 'lumens', label: 'Lamba ışık akısı (Φ)', min: 400, max: 1600, step: 100, default: 800, unit: 'lm' },
      { id: 'lampCount', label: 'Armatür sayısı (N)', min: 2, max: 20, step: 1, default: 10, unit: 'adet' },
      { id: 'hoursDay', label: 'Günlük kullanım (t)', min: 1, max: 14, step: 0.5, default: 6, unit: 'saat' },
      { id: 'sensorPct', label: 'Sensör tasarrufu (s)', min: 0, max: 50, step: 5, default: 25, unit: '%' }
    ],
    presets: [
      { label: 'Eski Akkor (12 lm/W)', values: { efficacy: 12, lumens: 800, lampCount: 10, hoursDay: 6, sensorPct: 0 } },
      { label: 'Floresan Sınıf (64 lm/W)', values: { efficacy: 64, lumens: 1200, lampCount: 12, hoursDay: 7, sensorPct: 10 } },
      { label: 'Akıllı LED Ev (96 lm/W)', values: { efficacy: 96, lumens: 800, lampCount: 10, hoursDay: 6, sensorPct: 25 } },
      { label: 'Yüksek Verimli LED Okul', values: { efficacy: 120, lumens: 1400, lampCount: 16, hoursDay: 8, sensorPct: 40 } }
    ],
    probe: {
      question: 'Her biri 960 lümen ışık veren 10 lamba, 12 lm/W akkor yerine 96 lm/W LED ile değiştirilirse toplam güç kaç watt azalır?',
      options: ['100 W', '500 W', '700 W', '800 W'],
      correct: 2,
      explanation: 'Akkor güç: 10 × (960/12) = 800 W. LED güç: 10 × (960/96) = 100 W. Toplam güç azalması 800 − 100 = 700 W olur.'
    },
    init(st) {
      st.efficacy = st.efficacy ?? 96;
      st.lumens = st.lumens ?? 800;
      st.lampCount = st.lampCount ?? 10;
      st.hoursDay = st.hoursDay ?? 6;
      st.sensorPct = st.sensorPct ?? 25;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const efficacy = clamp(st.efficacy ?? 96, 12, 120);
      const lumens = clamp(st.lumens ?? 800, 400, 1600);
      const lampCount = clamp(st.lampCount ?? 10, 2, 20);
      const hoursDay = clamp(st.hoursDay ?? 6, 1, 14);
      const sensorPct = clamp(st.sensorPct ?? 25, 0, 50);
      const r = solveLighting(lumens, lampCount, hoursDay, efficacy, sensorPct);
      const curveFn = (eff) => solveLighting(lumens, lampCount, hoursDay, eff, sensorPct).kwhYear;
      const b = sampleBounds(curveFn, 12, 120, [0, r.kwhYear]);
      return {
        metrics: [
          { label: 'Yıllık Tüketim', value: fmt(r.kwhYear, 0), unit: 'kWh' },
          { label: 'Toplam Güç', value: fmt(r.totalW, 0), unit: `W (${r.lampType})` },
          { label: 'Akkora Göre Tasarruf', value: fmt(r.savingPct, 0), unit: '%' },
          { label: 'Yıllık CO₂', value: fmt(r.co2Kg, 0), unit: 'kg' }
        ],
        headers: ['Tip', 'Tek Lamba (W)', 'Toplam (W)', 'Işık %', 'E_yıl (kWh)', 'CO₂ (kg)'],
        row: [r.lampType, fmt(r.wattPerLamp, 1), fmt(r.totalW, 0), `%${fmt(r.lightShare * 100, 1)}`, fmt(r.kwhYear, 0), fmt(r.co2Kg, 0)],
        note: `Beyaz ışık üst sınırı (≈330 lm/W) baz alındığında elektriğin ≈%${fmt(r.lightShare * 100, 1)}’i görünür ışığa, ≈%${fmt(r.heatShare * 100, 1)}’i ısıya dönüşür.`,
        plot: {
          title: 'Işık Etkinliğine Göre Yıllık Elektrik Tüketimi',
          xLabel: 'Işık etkinliği η (lm/W)',
          yLabel: 'Tüketim (kWh/yıl)',
          xMin: 12,
          xMax: 120,
          yMin: 0,
          yMax: Math.max(b.yMax, 50),
          curveFn,
          seriesLabel: 'Yıllık tüketim',
          point: { x: efficacy, y: curveFn(efficacy), label: `${fmt(r.kwhYear, 0)} kWh` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const efficacy = clamp(st.efficacy ?? 96, 12, 120);
      const lumens = clamp(st.lumens ?? 800, 400, 1600);
      const lampCount = clamp(st.lampCount ?? 10, 2, 20);
      const hoursDay = clamp(st.hoursDay ?? 6, 1, 14);
      const sensorPct = clamp(st.sensorPct ?? 25, 0, 50);
      const r = solveLighting(lumens, lampCount, hoursDay, efficacy, sensorPct);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#22c55e' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#0a1220' : '#eef4fa', dark ? '#111c2f' : '#e2ebf4', dark ? '#080e19' : '#d2dfed');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.54;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;

      // ---------- LEFT: Architectural Smart Classroom Cutaway ----------
      drawCard(ctx, f.x + pad, topY, leftW, hBox, dark, {
        radius: 12,
        title: `AKILLI SINIF KESİTİ · ${r.lampType.toUpperCase()} (${fmt(r.wattPerLamp, 1)} W · ${r.cctLabel})`,
        accent: '#22c55e'
      });

      const bx = f.x + pad + 26;
      const by = topY + hBox * 0.28;
      const bw = leftW - 52;
      const bh = hBox * 0.55;
      const roofPeakY = by - hBox * 0.145;

      drawContactShadow(ctx, bx + bw * 0.5, by + bh + 4, bw * 0.51, 5.5, 0.28);

      // Pitched tiled roof with subtle rib lines
      const roofGrad = ctx.createLinearGradient(0, roofPeakY, 0, by);
      roofGrad.addColorStop(0, dark ? '#475569' : '#9a3412');
      roofGrad.addColorStop(1, dark ? '#1e293b' : '#7c2d12');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 2);
      ctx.lineTo(bx + bw * 0.5, roofPeakY);
      ctx.lineTo(bx + bw + 16, by + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const rx = bx + (bw * i) / 6;
        const frac = 1 - Math.abs(i / 6 - 0.5) * 2;
        const ry = by - frac * (by - roofPeakY);
        ctx.beginPath();
        ctx.moveTo(rx, by);
        ctx.lineTo(rx, ry + 2);
        ctx.stroke();
      }
      // Roof fascia trim
      drawMetalRect(ctx, bx - 16, by - 4, bw + 32, 6, { tone: 'steel', radius: 2 });

      // Interior room box (clipped for daylight beams & light cones)
      const lampColor = efficacy < 25 ? '#fb923c' : efficacy < 56 ? '#fde047' : efficacy < 90 ? '#fef9c3' : '#e0f2fe';
      const glowAlpha = clamp(0.16 + (lumens / 1600) * 0.24, 0.16, 0.40);
      ctx.save();
      rrect(ctx, bx, by + 2, bw, bh, 4);
      const wallGrad = ctx.createLinearGradient(0, by, 0, by + bh);
      wallGrad.addColorStop(0, dark ? '#0c1626' : '#f8fafc');
      wallGrad.addColorStop(1, dark ? '#142238' : '#e2e8f0');
      ctx.fillStyle = wallGrad;
      ctx.fill();
      ctx.clip();

      // Whiteboard on back classroom wall
      const wbW = bw * 0.44;
      const wbH = bh * 0.28;
      ctx.fillStyle = dark ? 'rgba(226,232,240,0.10)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? '#475569' : '#94a3b8';
      ctx.lineWidth = 1.4;
      rrect(ctx, bx + bw * 0.34, by + bh * 0.36, wbW, wbH, 3);
      ctx.fill();
      ctx.stroke();

      // Slanted volumetric daylight rays from left window scaled with sensorPct
      const winTop = by + bh * 0.18;
      const winH = bh * 0.48;
      if (sensorPct > 0) {
        const raySpread = bw * (0.20 + (sensorPct / 50) * 0.36);
        const dayGrad = ctx.createLinearGradient(bx, winTop, bx + raySpread, by + bh);
        dayGrad.addColorStop(0, rgbaFromHex('#7dd3fc', 0.16 + (sensorPct / 50) * 0.24));
        dayGrad.addColorStop(1, 'rgba(125,211,252,0)');
        ctx.fillStyle = dayGrad;
        ctx.beginPath();
        ctx.moveTo(bx + 8, winTop);
        ctx.lineTo(bx + raySpread, by + bh);
        ctx.lineTo(bx + 8, by + bh);
        ctx.lineTo(bx + 8, winTop + winH);
        ctx.closePath();
        ctx.fill();
      }

      // Window glass pane frame
      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.38 + (sensorPct / 50) * 0.42;
      ctx.fillRect(bx, winTop, 9, winH);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, winTop, 9, winH);

      // Ceiling PIR motion/daylight sensor dome near right side
      const pirX = bx + bw - 26;
      const pirY = by + 4;
      ctx.fillStyle = dark ? '#cbd5e1' : '#475569';
      ctx.beginPath();
      ctx.arc(pirX, pirY, 6, 0, Math.PI);
      ctx.fill();
      if (sensorPct > 0) {
        const pulse = 0.08 + 0.07 * Math.sin(t * 3.5);
        ctx.fillStyle = rgbaFromHex('#38bdf8', pulse);
        ctx.beginPath();
        ctx.moveTo(pirX, pirY + 5);
        ctx.lineTo(pirX - 42, by + bh);
        ctx.lineTo(pirX + 20, by + bh);
        ctx.closePath();
        ctx.fill();
      }

      // Representative ceiling fixtures with warm/neutral/daylight cones & subtle heat plumes
      const shown = clamp(Math.ceil(lampCount / 4), 2, 5);
      for (let i = 0; i < shown; i++) {
        const lx = bx + bw * 0.16 + ((bw * 0.68) * (i + 0.5)) / shown;
        const ly = by + 15;
        // Pendant drop + reflector hood
        ctx.strokeStyle = dark ? '#64748b' : '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lx, by + 2);
        ctx.lineTo(lx, ly - 5);
        ctx.stroke();

        const cone = ctx.createLinearGradient(lx, ly, lx, by + bh);
        cone.addColorStop(0, rgbaFromHex(lampColor, glowAlpha));
        cone.addColorStop(0.7, rgbaFromHex(lampColor, glowAlpha * 0.25));
        cone.addColorStop(1, rgbaFromHex(lampColor, 0.01));
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx - 11, ly);
        ctx.lineTo(lx - bw * 0.15, by + bh);
        ctx.lineTo(lx + bw * 0.15, by + bh);
        ctx.lineTo(lx + 11, ly);
        ctx.closePath();
        ctx.fill();

        // Hood / luminaire body
        ctx.fillStyle = dark ? '#475569' : '#334155';
        ctx.beginPath();
        ctx.arc(lx, ly - 1, 10, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = lampColor;
        ctx.beginPath();
        ctx.arc(lx, ly + 1, 6, 0, Math.PI * 2);
        ctx.fill();

        // Rising red heat-loss plumes scaled smoothly with heatShare
        const heatLines = r.heatShare > 0.88 ? 3 : r.heatShare > 0.72 ? 2 : 1;
        const wobble = Math.sin(t * 4.5 + i * 1.1) * 2.5;
        ctx.strokeStyle = rgbaFromHex('#ef4444', clamp((r.heatShare - 0.45) * 1.45, 0.22, 0.85));
        ctx.lineWidth = 1.25;
        for (let hIdx = 0; hIdx < heatLines; hIdx++) {
          const hx = lx + (hIdx - (heatLines - 1) / 2) * 7;
          ctx.beginPath();
          ctx.moveTo(hx, ly + 9);
          ctx.quadraticCurveTo(hx + wobble, ly + 16, hx - wobble * 0.5, ly + 22);
          ctx.stroke();
        }
      }

      // Stylized classroom desk silhouettes grounded on floor
      ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
      const deskCount = 3;
      for (let d = 0; d < deskCount; d++) {
        const dx = bx + bw * 0.18 + d * (bw * 0.24);
        const dw = bw * 0.16;
        const dy = by + bh - 20;
        rrect(ctx, dx, dy, dw, 4.5, 1.5);
        ctx.fill();
        ctx.fillRect(dx + 3, dy + 4.5, 3, 15.5);
        ctx.fillRect(dx + dw - 6, dy + 4.5, 3, 15.5);
      }

      // Floor slab
      ctx.fillStyle = dark ? '#334155' : '#64748b';
      ctx.fillRect(bx, by + bh - 4, bw, 4);

      if (sensorPct > 0) {
        drawPill(ctx, bx + 56, by + bh - 15, `Sensör −%${fmt(sensorPct, 0)}`, '#0ea5e9', dark, { fontSize: 8.6, height: 18, padX: 7 });
      }
      ctx.restore();

      // Exterior wall outline
      ctx.strokeStyle = dark ? '#64748b' : '#334155';
      ctx.lineWidth = 2.2;
      rrect(ctx, bx, by + 2, bw, bh, 4);
      ctx.stroke();

      drawPill(
        ctx,
        f.x + pad + leftW * 0.5,
        topY + hBox - 18,
        `${fmt(lampCount, 0)} × ${fmt(lumens, 0)} lm = ${fmt(lampCount * lumens, 0)} lm eşit parlaklık`,
        '#f59e0b',
        dark,
        { fontSize: compact ? 8.6 : 9.8, height: 21, mono: true }
      );

      // ---------- RIGHT: Bar Chart + Honest 330 lm/W Split Bar + Meters ----------
      const rx = f.x + pad * 2 + leftW;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: 'YILLIK TÜKETİM (kWh) VE IŞIK VERİMİ',
        accent: '#38bdf8'
      });

      const bars = [
        { label: 'Akkor', val: r.refKwhYear, c0: '#f87171', c1: '#dc2626' },
        { label: 'CFL (60)', val: solveLighting(lumens, lampCount, hoursDay, 60, 0).kwhYear, c0: '#fbbf24', c1: '#d97706' },
        { label: 'Seçiminiz', val: r.kwhYear, c0: '#4ade80', c1: '#16a34a' }
      ];
      const maxBar = Math.max(...bars.map((b) => b.val), 10);
      const mH = compact ? 42 : 48;
      const splitY = topY + hBox - mH * 2 - 54;
      const chartTop = topY + 42;
      const chartH = Math.max(48, splitY - chartTop - 22);

      // Faint grid lines
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.16)';
      ctx.lineWidth = 0.8;
      for (let g = 0; g <= 3; g++) {
        const gy = chartTop + (chartH * g) / 3;
        ctx.beginPath();
        ctx.moveTo(rx + 14, gy);
        ctx.lineTo(rx + rightW - 14, gy);
        ctx.stroke();
      }

      const barW = clamp((rightW - 68) / 3, 28, 62);
      const bGap = (rightW - 36 - barW * 3) / 2;
      bars.forEach((bar, i) => {
        const x = rx + 18 + i * (barW + bGap);
        const bhPx = Math.max(5, (bar.val / maxBar) * chartH);
        const y = chartTop + chartH - bhPx;
        const bg = ctx.createLinearGradient(x, y, x, chartTop + chartH);
        bg.addColorStop(0, bar.c0);
        bg.addColorStop(1, bar.c1);
        ctx.fillStyle = bg;
        rrect(ctx, x, y, barW, bhPx, 5);
        ctx.fill();
        richText(ctx, fmt(bar.val, 0), x + barW * 0.5, y - 7, `700 9px ${FONT_MONO}`, dark ? '#f1f5f9' : '#0f172a');
        richText(ctx, bar.label, x + barW * 0.5, chartTop + chartH + 12, `600 8.8px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      });

      // Wall-plug energy split bar (330 lm/W white-light limit)
      const sbX = rx + 14;
      const sbW = rightW - 28;
      const lightPct = r.lightShare * 100;
      const heatPct = r.heatShare * 100;
      richText(ctx, `Işık %${fmt(lightPct, 1)}`, sbX, splitY - 6, `700 8px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, `Isı %${fmt(heatPct, 1)} (ref. 330 lm/W)`, sbX + sbW, splitY - 6, `600 7.6px ${FONT_UI}`, toneColor('#ef4444', dark), 'right');
      const lW = Math.max(4, sbW * r.lightShare);
      ctx.fillStyle = '#22c55e';
      rrect(ctx, sbX, splitY + 1, lW, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      rrect(ctx, sbX + lW + 2, splitY + 1, Math.max(4, sbW - lW - 2), 11, 3);
      ctx.fill();

      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH * 2 - 20, rightW - 24, mH, {
        title: 'YILLIK ENERJİ KAZANCI',
        value: fmt(r.savedKwh, 0),
        unit: `kWh (%${fmt(r.savingPct, 0)})`,
        accent: '#22c55e',
        dark
      });
      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH - 10, rightW - 24, mH, {
        title: 'KARBON SALIMI (CO₂)',
        value: fmt(r.co2Kg, 0),
        unit: 'kg/yıl',
        accent: '#38bdf8',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.10.4.1-zengin : Sarkaç ve Yay Periyodu Matematiksel Modeli
     ========================================================================= */
  {
    code: 'FİZ.10.4.1-zengin',
    outcomeCode: 'FİZ.10.4.1',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 10.4 Dalgalar — Zenginleştirme: Yay ve basit sarkaç periyodunun matematiksel modellenmesi',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Sarkaç ve Yay Periyodu Matematiksel Modeli (T²–L / T²–m)',
    formula: 'T_sarkaç = 2π√(L/g) ,  T_yay = 2π√(m/k)',
    skill: 'FBAB10 • Periyot Bağımlılıklarını Doğrusallaştırarak (T²) Modelleme',
    outcome: 'Basit sarkaç ve yay–kütle sistemlerinin periyotlarının uzunluk, kütle, yay sabiti ve çekim ivmesine bağımlılığını karşılaştırır.',
    context: 'Eğri bir T–L grafiği yerine T²–L grafiği çizildiğinde doğru elde edilir; doğrunun eğimi 4π²/g değerini vererek yer çekimi ivmesini doğrudan buldurur.',
    guide: [
      'Basit sarkacın periyodu T = 2π√(L/g) yalnızca ip uzunluğuna ve çekim ivmesine bağlıdır; asılı kütleye (m) bağlı değildir.',
      'Yay–kütle sisteminin periyodu T = 2π√(m/k) yalnızca kütleye ve yay sabitine bağlıdır; çekim ivmesi (g) değiştiğinde yalnızca statik denge konumu (x₀ = mg/k) kayar, periyot değişmez.',
      'İki sistemin eşzamanlı (senkron) salınması için L/g = m/k koşulu sağlanmalıdır.'
    ],
    steps: [
      'Kütleyi (m) 0,5 kg’dan 2,5 kg’a çıkarın; yayın yavaşladığını, basit sarkacın ise aynı periyotla salındığını gözlemleyin.',
      'Çekim ivmesini g = 1,6 m/s² (Ay) yapın; sarkacın çok yavaşladığını, yaylı kütlenin yalnızca x₀ uzamasının azalıp periyodunun sabit kaldığını doğrulayın.',
      'Grafikte mavi doğrunun (T²_sarkaç) turuncu yatay çizgiyi (T²_yay) kestiği L değerine getirerek iki salınıcıyı eşzamanlayın.'
    ],
    misconception: 'Daha ağır cisim asıldığında basit sarkacın daha hızlı (veya daha yavaş) salınacağını ve Ay’da yaylı sarkacın periyodunun artacağını düşünmek.',
    boundary: 'Sürtünmesiz ortamda, kütlesiz ideal yay ve basit sarkaçta küçük salınım genliği (θ_max = 0,20 rad ≈ 11,5°; küçük açı hatası < %0,25) kullanılır.',
    legend: [
      { color: '#38bdf8', label: 'Basit sarkaç (T² ∝ L)' },
      { color: '#f59e0b', label: 'Yaylı sistem (L’den bağımsız)' },
      { color: '#22c55e', label: 'Seçili uzunluk L' }
    ],
    controls: [
      { id: 'length', label: 'İp uzunluğu (L)', min: 0.2, max: 2.4, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'gravity', label: 'Çekim ivmesi (g)', min: 1.6, max: 15.0, step: 0.2, default: 9.8, unit: 'm/s²' },
      { id: 'mass', label: 'Kütle (m)', min: 0.2, max: 3.0, step: 0.1, default: 1.0, unit: 'kg' },
      { id: 'springK', label: 'Yay sabiti (k)', min: 10, max: 100, step: 5, default: 40, unit: 'N/m' }
    ],
    presets: [
      { label: 'Dünya Standart (g=9,8)', values: { length: 1.0, gravity: 9.8, mass: 1.0, springK: 40 } },
      { label: 'Ay Yüzeyi (g=1,6)', values: { length: 1.0, gravity: 1.6, mass: 1.0, springK: 40 } },
      { label: 'Eşzamanlı (L/g = m/k)', values: { length: 1.0, gravity: 10.0, mass: 2.0, springK: 20 } },
      { label: 'Ağır Kütle Testi', values: { length: 1.0, gravity: 9.8, mass: 2.8, springK: 40 } }
    ],
    probe: {
      question: 'Dünya’da aynı periyotla salınan bir basit sarkaç ve yay–kütle sistemi Ay’a götürülürse periyotları nasıl değişir?',
      options: ['İkisi de artar', 'İkisi de değişmez', 'Sarkaç artar, yay değişmez', 'Yay artar, sarkaç değişmez'],
      correct: 2,
      explanation: 'Ay’da g küçüldüğü için T_sarkaç = 2π√(L/g) artar; T_yay = 2π√(m/k) ifadesinde g bulunmadığından yayın periyodu değişmez.'
    },
    init(st) {
      st.length = st.length ?? 1.0;
      st.gravity = st.gravity ?? 9.8;
      st.mass = st.mass ?? 1.0;
      st.springK = st.springK ?? 40;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const L = clamp(st.length ?? 1.0, 0.2, 2.4);
      const g = clamp(st.gravity ?? 9.8, 1.6, 15.0);
      const m = clamp(st.mass ?? 1.0, 0.2, 3.0);
      const k = clamp(st.springK ?? 40, 10, 100);
      const r = solveOscillators(L, g, m, k);
      const curveFn = (len) => (4 * Math.PI * Math.PI * len) / g;
      const secondaryFn = () => r.tSpringSq;
      const b = sampleBounds(curveFn, 0.2, 2.4, [0, r.tPendSq, r.tSpringSq]);
      const ratio = r.tPend / r.tSpring;
      return {
        metrics: [
          { label: 'Sarkaç Periyodu', value: fmt(r.tPend, 2), unit: 's' },
          { label: 'Yay Periyodu', value: fmt(r.tSpring, 2), unit: 's' },
          { label: 'Oran (T_s / T_y)', value: fmt(ratio, 2), unit: '' },
          { label: 'T²–L Eğimi (4π²/g)', value: fmt((4 * Math.PI * Math.PI) / g, 2), unit: 's²/m' }
        ],
        headers: ['L (m)', 'g (m/s²)', 'T_sarkaç (s)', 'm (kg)', 'k (N/m)', 'T_yay (s)'],
        row: [fmt(L, 1), fmt(g, 1), fmt(r.tPend, 2), fmt(m, 1), fmt(k, 0), fmt(r.tSpring, 2)],
        note: Math.abs(ratio - 1) < 0.04
          ? 'İki salınıcı eşzamanlı! L/g ve m/k oranları çakıştığı için birlikte salınıyorlar.'
          : `Yay statik uzaması x₀ = mg/k = ${fmt(r.eqExt, 2)} m’dir; ancak yayın periyodu g’den bağımsız kalır.`,
        plot: {
          title: 'Doğrusallaştırılmış T²–L Grafiği',
          xLabel: 'İp uzunluğu L (m)',
          yLabel: 'Periyot karesi T² (s²)',
          xMin: 0.2,
          xMax: 2.4,
          yMin: 0,
          yMax: Math.max(b.yMax, 2),
          curveFn,
          secondaryFn,
          seriesLabel: 'Basit sarkaç T²(L)',
          secondaryLabel: 'Yaylı sistem T²',
          point: { x: L, y: curveFn(L), label: `${fmt(r.tPendSq, 2)} s²` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const L = clamp(st.length ?? 1.0, 0.2, 2.4);
      const g = clamp(st.gravity ?? 9.8, 1.6, 15.0);
      const m = clamp(st.mass ?? 1.0, 0.2, 3.0);
      const k = clamp(st.springK ?? 40, 10, 100);
      const r = solveOscillators(L, g, m, k);
      const t = st.t || 0;
      const synced = Math.abs(r.tPend / r.tSpring - 1) < 0.04;

      const f = beginLabFrame(lab, { accent: synced ? '#22c55e' : '#38bdf8' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#0a1220' : '#f4f7fb', dark ? '#111d31' : '#e9eff6', dark ? '#080e19' : '#dde6f0');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const colW = (f.w - pad * 3) * 0.5;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const mH = compact ? 44 : 52;
      const beamY = topY + 46;
      const benchY = topY + hBox - mH - 22;
      const maxDrop = benchY - beamY - 22;
      const bobR = clamp(10 + m * 3.8, 11, 21);

      const drawStand = (cardX, anchorX, rodSide) => {
        const rodX = anchorX + rodSide * clamp(colW * 0.30, 56, 106);
        // Wooden laboratory retort base
        drawWoodBox(ctx, cardX + 18, benchY, colW - 36, 12, { tone: dark ? 'walnut' : 'oak', radius: 4, cleats: false, shadow: 3 });
        // Vertical brushed chrome pole
        drawMetalRect(ctx, rodX - 3.5, beamY - 12, 7, benchY - beamY + 13, { tone: 'steel', radius: 2 });
        // Horizontal clamp arm
        const armL = Math.min(rodX, anchorX - 18);
        const armR = Math.max(rodX, anchorX + 18);
        drawMetalRect(ctx, armL, beamY - 7, armR - armL, 8, { tone: 'steel', radius: 2.5 });
        // Bosshead clamp collar & brass thumbscrew
        drawMetalRect(ctx, rodX - 7, beamY - 10, 14, 14, { tone: 'dark', radius: 3 });
        drawBrassPin(ctx, rodX, beamY - 3, 3.2, 'brass');
      };

      const drawMiniStopwatch = (cx, cy, radius, periodS, color) => {
        ctx.fillStyle = dark ? '#091220' : '#ffffff';
        ctx.strokeStyle = dark ? '#64748b' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx - 3, cy - radius - 3, 6, 3);
        const ang = ((t % periodS) / periodS) * Math.PI * 2 - Math.PI * 0.5;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * (radius * 0.76), cy + Math.sin(ang) * (radius * 0.76));
        ctx.stroke();
        drawBrassPin(ctx, cx, cy, 2, 'brass');
        richText(ctx, `${fmt(t % periodS, 1)}s`, cx, cy + radius + 8, `600 7.5px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      };

      // ---------- LEFT: Simple Pendulum ----------
      drawCard(ctx, f.x + pad, topY, colW, hBox, dark, { radius: 12, title: 'BASİT SARKAÇ · T = 2π√(L/g)', accent: '#38bdf8' });
      const pcx = f.x + pad + colW * 0.52;
      drawStand(f.x + pad, pcx, -1);

      // Translucent brass degree protractor centered on pivot
      const protR = clamp(colW * 0.14, 24, 42);
      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.14 : 0.18);
      ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.58);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pcx, beamY);
      ctx.arc(pcx, beamY, protR, Math.PI * 0.25, Math.PI * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let deg = -30; deg <= 30; deg += 10) {
        const a = Math.PI * 0.5 + (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(pcx + Math.cos(a) * (protR * 0.78), beamY + Math.sin(a) * (protR * 0.78));
        ctx.lineTo(pcx + Math.cos(a) * protR, beamY + Math.sin(a) * protR);
        ctx.stroke();
      }

      // Exact small-angle harmonic motion (θ_max = 0.20 rad ≈ 11.5°, error < 0.25%)
      const thetaMax = 0.20;
      const omegaP = (2 * Math.PI) / r.tPend;
      const theta = thetaMax * Math.cos(omegaP * t);
      const vSignP = -Math.sin(omegaP * t);
      const ropePx = clamp(28 + (L / 2.4) * (maxDrop - 28), 28, maxDrop);
      const bx = pcx + Math.sin(theta) * ropePx;
      const by = beamY + Math.cos(theta) * ropePx;

      // Swing arc trace & equilibrium plumb line
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.34)' : 'rgba(100,116,139,0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pcx, beamY);
      ctx.lineTo(pcx, beamY + ropePx + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.34);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pcx, beamY, ropePx, Math.PI * 0.5 - thetaMax, Math.PI * 0.5 + thetaMax);
      ctx.stroke();
      ctx.restore();

      // Ground contact shadow moving under bob
      drawContactShadow(ctx, bx, benchY + 1, bobR * 0.85, 3, 0.22);

      // Taut cord
      ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pcx, beamY);
      ctx.lineTo(bx, by);
      ctx.stroke();
      drawBrassPin(ctx, pcx, beamY, 4.2, 'brass');

      // Tangential velocity indicator arrow
      const vtLen = vSignP * 32;
      if (Math.abs(vtLen) > 4) {
        drawArrowPx(ctx, bx, by, bx + Math.cos(theta) * vtLen, by - Math.sin(theta) * vtLen, '#22c55e', 2.2, 5.5);
      }

      drawShadedSphere(ctx, bx, by, bobR, '#38bdf8');
      richText(ctx, `${fmt(m, 1)}kg`, bx, by, `700 ${clamp(bobR * 0.52, 7.2, 9.6)}px ${FONT_MONO}`, '#0f172a');
      richText(ctx, 'θ_max = 11,5°', pcx, beamY + protR + 10, `600 7.5px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      drawMiniStopwatch(f.x + pad + colW - 26, topY + 52, 14, r.tPend, '#38bdf8');

      drawDigitalMeter(ctx, f.x + pad + 12, topY + hBox - mH - 10, colW - 24, mH, {
        title: `SARKAÇ PERİYODU (L = ${fmt(L, 1)} m)`,
        value: fmt(r.tPend, 2),
        unit: `s · f = ${fmt(r.fPend, 2)} Hz`,
        accent: '#38bdf8',
        dark
      });

      // ---------- RIGHT: Vertical Spring–Mass Oscillator ----------
      const rx = f.x + pad * 2 + colW;
      drawCard(ctx, rx, topY, colW, hBox, dark, { radius: 12, title: 'YAYLI SİSTEM · T = 2π√(m/k)', accent: '#f59e0b' });
      const scx = rx + colW * 0.48;
      drawStand(rx, scx, 1);

      const unloadedPx = clamp(maxDrop * 0.24, 30, 52);
      const extScaled = clamp((r.eqExt / 2.94) * (maxDrop * 0.48), 8, maxDrop * 0.50);
      const eqPx = unloadedPx + extScaled;
      const ampPx = clamp(Math.min(20, eqPx - unloadedPx * 0.65, maxDrop - eqPx - 8), 8, 22);
      const omegaS = (2 * Math.PI) / r.tSpring;
      const sy = beamY + eqPx + ampPx * Math.cos(omegaS * t);
      const vsLen = -Math.sin(omegaS * t) * 28;

      // Dashed unloaded y=0 reference line & equilibrium line x₀ = mg/k
      const yUnloaded = beamY + unloadedPx;
      const yEq = beamY + eqPx;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scx - 42, yUnloaded);
      ctx.lineTo(scx + 30, yUnloaded);
      ctx.stroke();
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.68);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(scx - 42, yEq);
      ctx.lineTo(scx + 30, yEq);
      ctx.stroke();
      ctx.restore();
      richText(ctx, 'y=0', scx - 45, yUnloaded, `600 7.4px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'right');
      drawDimBracket(ctx, scx - 36, yUnloaded, scx - 36, yEq, `x₀=${fmt(r.eqExt, 2)}m`, toneColor('#22c55e', dark), dark);

      // Dual-pass shaded helical steel spring
      const coils = 10;
      const topCoil = beamY + 7;
      const boxH = clamp(20 + m * 5.2, 22, 34);
      const boxW = clamp(24 + m * 6.5, 26, 42);
      const botCoil = Math.max(topCoil + 18, sy - boxH * 0.5 - 6);
      const gauge = clamp(1.6 + k * 0.025, 1.9, 4.1);
      const traceSpring = () => {
        ctx.beginPath();
        ctx.moveTo(scx, beamY);
        ctx.lineTo(scx, topCoil);
        for (let i = 0; i < coils; i++) {
          const y1 = topCoil + ((botCoil - topCoil) * (i + 0.25)) / coils;
          const y2 = topCoil + ((botCoil - topCoil) * (i + 0.75)) / coils;
          ctx.lineTo(scx + 13.5, y1);
          ctx.lineTo(scx - 13.5, y2);
        }
        ctx.lineTo(scx, botCoil);
        ctx.lineTo(scx, sy - boxH * 0.5);
      };
      ctx.lineJoin = 'round';
      ctx.strokeStyle = dark ? '#475569' : '#1e293b';
      ctx.lineWidth = gauge + 1.4;
      traceSpring();
      ctx.stroke();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#94a3b8';
      ctx.lineWidth = gauge * 0.55;
      traceSpring();
      ctx.stroke();
      drawBrassPin(ctx, scx, beamY, 3.8, 'brass');

      drawContactShadow(ctx, scx, benchY + 1, boxW * 0.52, 3, 0.22);

      // Slotted brass mass hanger
      drawMetalRect(ctx, scx - boxW * 0.5, sy - boxH * 0.5, boxW, boxH, { tone: 'brass', radius: 4.5, rivets: true });
      richText(ctx, `${fmt(m, 1)}kg`, scx, sy, `700 ${clamp(boxW * 0.24, 7.2, 9.6)}px ${FONT_MONO}`, '#0f172a');

      if (Math.abs(vsLen) > 4) {
        drawArrowPx(ctx, scx + boxW * 0.5 + 8, sy, scx + boxW * 0.5 + 8, sy + vsLen, '#22c55e', 2.2, 5.5);
      }

      drawMiniStopwatch(rx + 26, topY + 52, 14, r.tSpring, '#f59e0b');

      drawDigitalMeter(ctx, rx + 12, topY + hBox - mH - 10, colW - 24, mH, {
        title: `YAY PERİYODU (k = ${fmt(k, 0)} N/m)`,
        value: fmt(r.tSpring, 2),
        unit: `s · f = ${fmt(r.fSpring, 2)} Hz`,
        accent: '#f59e0b',
        dark
      });

      // Top center gravity & sync badge straddling gutter
      const badgeTxt = synced ? `✓ EŞZAMANLI · ${gravityHint(g)}` : gravityHint(g);
      drawPill(ctx, f.x + f.w * 0.5, topY + 18, badgeTxt, synced ? '#22c55e' : '#a78bfa', dark, { fontSize: compact ? 8.2 : 9.2, height: 20, dot: synced });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
