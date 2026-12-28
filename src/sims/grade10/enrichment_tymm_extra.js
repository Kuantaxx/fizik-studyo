import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 10. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.10.1.3-zengin : ★ Çoklu Hareketli ve Grafik Dönüşümü (x–t / v–t / a–t)
 *  - FİZ.10.2.5-zengin : ★ Enerji Tasarruflu Aydınlatma ve Akıllı Bina Modeli
 *  - FİZ.10.4.1-zengin : Sarkaç ve Yay Periyodu Matematiksel Modeli (T²–L / T²–m)
 */
import { clamp, fmt, observationTime, solveMultiMotion } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawDimBracket,
  drawMetalRect,
  drawPill,
  drawStagePill,
  drawShadedSphere,
  drawStudioBoard,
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

/* ---------- 1. Multi-object kinematics & graph conversion ---------- */
/* ---------- 2. Energy-efficient smart lighting / building ---------- */
export function solveLighting(lumens, lampCount, hoursDay, efficacy, sensorPct) {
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
  if (Math.abs(g - 10.0) <= 0.35) return 'Dünya (10 m/s²)';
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
    title: 'Çoklu Hareketli ve Hareket Grafikleri',
    formula: 'x_A = x₀ + v_A·t ,  x_B = v_0B·t + ½a_B·t² ,  Δx = Alan(v–t)',
    skill: 'FBAB10 • Hareket Grafikleri Arasında Eşzamanlı Dönüşüm Yapma',
    outcome: 'Aynı yoldaki sabit hızlı ve sabit ivmeli iki hareketlinin a–t, v–t ve x–t grafiklerini eğim ve alan ilişkisiyle eşzamanlı dönüştürür.',
    context: 'Öndeki araç sabit hızla ilerliyor. Arkadan gelen araç hızlanıyor. Araçların yan yana geldiği anı nasıl belirlersin?',
    guide: [
      'v–t grafiğinin eğimi ivmeyi (a), zaman ekseniyle arasındaki alan ise yer değiştirmeyi (Δx) verir.',
      'B aracı A ile aynı hıza ulaştığı anda yetişmez; o an iki araç arasındaki farkın en büyük olduğu andır.',
      'x–t grafiğinde eğrilerin kesişme noktası araçların yan yana geldiği (x_A = x_B) anı, eğriye çizilen teğetin eğimi ise anlık hızı (v_B) gösterir.'
    ],
    steps: [
      'Tahmin Et: Hızların eşit olduğu anda araçların konumları hakkında ne söyleyebilirsin?',
      'Gözle: İki aracın hızlarının eşit olduğu anı bul. Hemen öncesinde ve sonrasında araçlar arasındaki mesafeyi ölç.',
      'Açıkla: B aracının ivmesini sıfırla ve başlangıç hızını A aracından büyük seç. Grafiklerdeki farkı nasıl açıklarsın?'
    ],
    misconception: 'Hız–zaman (v–t) grafiklerinin kesiştiği anda iki aracın yan yana geldiğini düşünmek; kesişim yalnızca hızların eşitlendiğini gösterir.',
    boundary: 'Tek boyutta sürtünmesiz ve ivmenin sabit kaldığı [0, 10 s] aralığındaki hareket modellenir.',
    legend: [
      { color: '#38bdf8', label: 'A aracı (sabit hızlı)' },
      { color: '#f59e0b', label: 'B aracı (sabit ivmeli)' },
      { color: '#22c55e', label: 'Yetişme / gözlem anı' }
    ],
    controls: [
      { id: 'xA0', label: 'A başlangıç konumu', min: 0, max: 60, step: 1, default: 20, unit: 'm' },
      { id: 'vA', label: 'A sabit hızı', min: 2, max: 20, step: 1, default: 10, unit: 'm/s' },
      { id: 'vB0', label: 'B ilk hızı', min: 0, max: 16, step: 1, default: 2, unit: 'm/s' },
      { id: 'aB', label: 'B ivmesi', min: 0, max: 4, step: 0.25, default: 2.5, unit: 'm/s²' },
      { id: 'timeS', label: 'Gözlem anı', min: 0, max: 10, step: 0.5, default: 5, unit: 's' }
    ],
    presets: [
      { label: 'Klasik Takip', values: { xA0: 20, vA: 10, vB0: 2, aB: 2.5, timeS: 5 } },
      { label: 'Aynı Hız Anı', values: { xA0: 20, vA: 10, vB0: 2, aB: 2, timeS: 4 } },
      { label: 'Yetişme Anı', values: { xA0: 16, vA: 10, vB0: 4, aB: 2, timeS: 8 } },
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
      st.simT = st.timeS;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id === 'scrub') return;
      st.finished = false;
      st.simT = id === 'replay' ? 0 : clamp(st.timeS ?? 5, 0, 10);
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      st.simT = Math.min(10, st.simT + d);
      st.finished = st.simT >= 10;
    },
    measure(st) {
      const xA0 = clamp(st.xA0 ?? 20, 0, 60);
      const vA = clamp(st.vA ?? 10, 2, 20);
      const vB0 = clamp(st.vB0 ?? 2, 0, 16);
      const aB = clamp(st.aB ?? 2.5, 0, 4);
      const timeS = observationTime(st);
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
        note = `B aracı A’ya t = ${fmt(r.meetT, 2)} s’de x = ${fmt(xA0 + vA * r.meetT, 1)} m konumunda yetişir.${r.meetT > 10 ? " Bu an 10 saniyelik gösterimin dışındadır." : ""}`;
      } else {
        note = 'Bu parametrelerle B aracı A aracına yetişemiyor; a_B veya v_0B değerini artırın.';
      }
      return {
        overtaken: r.meetT !== null && r.meetT > 0 && timeS > r.meetT && r.gap > 0,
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
          title: 'Konum – Zaman Karşılaştırması',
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
      lab.setView(0, 0, 14.6, '', 8.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const xA0 = clamp(st.xA0 ?? 20, 0, 60);
      const vA = clamp(st.vA ?? 10, 2, 20);
      const vB0 = clamp(st.vB0 ?? 2, 0, 16);
      const aB = clamp(st.aB ?? 2.5, 0, 4);
      const timeS = observationTime(st);
      const r = solveMultiMotion(xA0, vA, vB0, aB, timeS);
      const compact = lab.height < 300 || lab.width < 540;

      // ---------- TOP: Open-Stage Two-Lane Asphalt Highway ----------
      const pRoadTL = lab.toScreen(-6.9, 3.35);
      const pRoadBR = lab.toScreen(6.9, 1.35);
      const roadX = pRoadTL.x;
      const roadY = pRoadTL.y;
      const roadW = pRoadBR.x - pRoadTL.x;
      const roadH = pRoadBR.y - pRoadTL.y;

      drawContactShadow(ctx, roadX + roadW * 0.5, roadY + roadH + 5, roadW * 0.49, 5, dark ? 0.42 : 0.22);
      // Dual-lane highway bevelled guardrail shoulder & alternating reflective curb kerbs
      drawMetalRect(ctx, roadX - 4, roadY - 5, roadW + 8, roadH + 10, { tone: 'steel', radius: 8, sheen: false });
      const kerbSegs = 28;
      const kw = roadW / kerbSegs;
      for (let ki = 0; ki < kerbSegs; ki++) {
        ctx.fillStyle = ki % 2 === 0 ? 'rgba(239, 68, 68, 0.72)' : 'rgba(248, 250, 252, 0.85)';
        ctx.fillRect(roadX + ki * kw, roadY - 3.2, kw + 0.5, 3);
        ctx.fillRect(roadX + ki * kw, roadY + roadH + 0.2, kw + 0.5, 3);
      }
      const asp = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
      asp.addColorStop(0, dark ? '#1e293b' : '#475569');
      asp.addColorStop(0.5, dark ? '#111a28' : '#334155');
      asp.addColorStop(1, dark ? '#1e293b' : '#475569');
      ctx.fillStyle = asp;
      rrect(ctx, roadX, roadY, roadW, roadH, 5);
      ctx.fill();
      // Subtle tarmac micro-grain bands for depth
      ctx.fillStyle = 'rgba(248, 250, 252, 0.04)';
      ctx.fillRect(roadX + 4, roadY + roadH * 0.24, roadW - 8, roadH * 0.09);
      ctx.fillRect(roadX + 4, roadY + roadH * 0.67, roadW - 8, roadH * 0.09);

      ctx.strokeStyle = 'rgba(248,250,252,0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(roadX + 6, roadY + 3.5); ctx.lineTo(roadX + roadW - 6, roadY + 3.5);
      ctx.moveTo(roadX + 6, roadY + roadH - 3.5); ctx.lineTo(roadX + roadW - 6, roadY + roadH - 3.5);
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
      const pxOf = (x) => roadX + 22 + clamp(x / maxX, 0, 1) * (roadW - 48);

      const x0Px = pxOf(0);
      const sq = Math.max(4, roadH / 10);
      for (let k = 0; k < Math.floor(roadH / sq); k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(248,250,252,0.72)' : 'rgba(15,23,42,0.72)';
        ctx.fillRect(x0Px - 2.5, roadY + k * sq, 5, sq);
      }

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
        richText(ctx, `⚑ ${fmt(r.meetT, 1)} s`, mx, roadY - 10, `700 8.5px ${FONT_MONO}`, toneColor('#22c55e', dark));
      }

      const drawCar = (x, cy, mainCol, _darkCol, tag, vel) => {
        const cx = pxOf(x);
        const cw = 54;
        const ch = 22;
        const spriteName = tag === 'A' ? 'ev_car' : 'sports_car_red';
        const drawn = drawSimSprite(ctx, spriteName, cx, cy + ch * 0.44, cw, {
          maxH: ch + 4,
          anchorY: 'bottom',
          flipX: vel < -0.05,
          shadow: true,
          shadowBlur: 5,
          shadowOffsetY: 2
        });
        if (!drawn) {
          lab.drawCarPx(cx, cy + ch * 0.44, 42, 18, {
            color: mainCol,
            label: tag,
            facing: Math.abs(vel) > 0.05 ? vel : 1,
            wheelSpin: x * 0.45,
            view: 'side'
          });
        } else {
          drawPill(ctx, cx - cw * 0.5 - 10, cy - 1, tag, mainCol, dark, { fontSize: 8.4, height: 14, padX: 5, mono: true });
        }
        if (vel > 0.2) {
          const vPx = clamp(vel * 1.15, 8, 44);
          drawArrowPx(ctx, cx + cw * 0.5 + 3, cy, cx + cw * 0.5 + 3 + vPx, cy, mainCol, 2.2, 5.8);
        }
      };
      for (const [position, lane, color] of [[r.xA, 0.29, '#7fdbf2'], [r.xB, 0.73, '#ffc778']]) {
        const sensorX = pxOf(position);
        const sensorY = roadY + lane * roadH;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sensorX, sensorY - roadH * 0.19);
        ctx.lineTo(sensorX, sensorY + roadH * 0.19);
        ctx.stroke();
        drawBrassPin(ctx, sensorX, sensorY + roadH * 0.19, 2.5);
      }
      drawCar(r.xA, roadY + roadH * 0.29, '#38bdf8', '#0284c7', 'A', vA);
      drawCar(r.xB, roadY + roadH * 0.73, '#fbbf24', '#d97706', 'B', r.vB);

      // ---------- BOTTOM: Three Synchronized Open-Stage Conversion Plots ----------
      const pPlotsTL = lab.toScreen(-6.9, 0.55);
      const pPlotsBR = lab.toScreen(6.9, -3.45);
      const totalW = pPlotsBR.x - pPlotsTL.x;
      const gTop = pPlotsTL.y;
      const gH = pPlotsBR.y - pPlotsTL.y;
      const gGap = compact ? 12 : 22;
      const gW = (totalW - gGap * 2) / 3;
      const dxA = vA * timeS;
      const dxB = r.xB;

      const drawMiniPlot = (idx, title, accentCol, yMax, fnA, fnB, opts = {}) => {
        const gx = pPlotsTL.x + idx * (gW + gGap);
        const px = gx + 30;
        const py = gTop + 20;
        const pw = gW - 38;
        const ph = gH - 36;

        richText(ctx, title, px + pw * 0.5, gTop + 6, `700 ${compact ? 8.8 : 10}px ${FONT_UI}`, toneColor(accentCol, dark));

        ctx.fillStyle = dark ? 'rgba(6,13,24,0.52)' : 'rgba(255,255,255,0.78)';
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.22)';
        ctx.lineWidth = 1;
        rrect(ctx, px, py, pw, ph, 5);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.10)' : 'rgba(100,116,139,0.12)';
        ctx.lineWidth = 0.8;
        for (let k = 1; k < 4; k++) {
          const yy = py + (ph * k) / 4;
          const xx = px + (pw * k) / 4;
          ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(xx, py); ctx.lineTo(xx, py + ph); ctx.stroke();
        }

        const sx = (t) => px + (t / 10) * pw;
        const sy = (y) => py + ph - clamp(y / Math.max(yMax, 1), 0, 1) * ph;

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
          if (pw > 100 && ph > 60) {
            richText(ctx, `Δx_B=${fmt(dxB, 0)}m`, sx(timeS * 0.52), sy(0) - 9, `700 7.8px ${FONT_MONO}`, toneColor('#f59e0b', dark));
            richText(ctx, `Δx_A=${fmt(dxA, 0)}m`, px + pw - 4, py + 9, `700 7.6px ${FONT_MONO}`, toneColor('#38bdf8', dark), 'right');
          }
        }

        const trace = (fn, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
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
            richText(ctx, `eğim=${fmt(r.vB, 1)} m/s`, px + 5, py + 9, `700 7.6px ${FONT_MONO}`, toneColor('#ef4444', dark), 'left');
          }
        }

        ctx.strokeStyle = dark ? 'rgba(203,213,225,0.48)' : 'rgba(51,65,85,0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py); ctx.lineTo(px, py + ph); ctx.lineTo(px + pw, py + ph);
        ctx.stroke();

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
      drawMiniPlot(0, 'a–t (İvme · m/s²)', '#a78bfa', 4.5, () => 0, () => aB);
      drawMiniPlot(1, 'v–t (Hız · m/s)', '#22c55e', maxV, () => vA, (t) => vB0 + aB * t, { shadeArea: true });
      drawMiniPlot(2, 'x–t (Konum · m)', '#38bdf8', maxX, (t) => xA0 + vA * t, (t) => vB0 * t + 0.5 * aB * t * t, { showTangent: true });

      if (!compact) {
        const bMidY = gTop + gH * 0.52;
        for (const i of [0, 1]) {
          const bx = pPlotsTL.x + (i + 1) * gW + i * gGap + gGap * 0.5;
          drawPill(ctx, bx, bMidY - 12, 'alan →', '#22c55e', dark, { fontSize: 7.4, height: 15, padX: 5 });
          drawPill(ctx, bx, bMidY + 12, '← eğim', '#f59e0b', dark, { fontSize: 7.4, height: 15, padX: 5 });
        }
      }

      // Interactive time cursor handle on v–t plot
      const vtPlotX0 = pPlotsTL.x + gW + gGap + 30;
      const vtPlotW = gW - 38;
      const handleScreenX = vtPlotX0 + (timeS / 10) * vtPlotW;
      const handleW = lab.toWorld(handleScreenX, gTop + 20);
      lab.registerHandle('timeS', handleW.x, handleW.y, (wx) => {
        const sx = lab.toScreen(wx, 0).x;
        const tNew = ((sx - vtPlotX0) / vtPlotW) * 10;
        st.timeS = st.simT = clamp(Math.round(tNew * 2) / 2, 0, 10);
      }, { color: '#22c55e', radius: 8.5, hint: `Gözlem anı t = ${fmt(timeS, 1)} s` });

      drawStagePill(lab, 'top', `Çift Şeritli Otoyol · t = ${fmt(timeS, 1)} s  (Δx_fark = ${r.gap >= 0 ? '+' : ''}${fmt(r.gap, 1)} m)`, '#38bdf8', dark, { fontSize: 9.8, height: 21, mono: true });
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
    title: 'Enerji Tasarruflu Aydınlatma',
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
      'Tahmin Et: Aynı parlaklığı (lümen) veren akkor ampul ile LED lamba elektrik enerjisini ışık ve ısıya aynı oranda mı dönüştürür? Yıllık tüketim ne kadar fark eder?',
      'Gözle: Gün ışığı/hareket sensörünü %0’dan %30’a çıkararak pencereden giren gün ışığı desteğini ve yıllık kWh / CO₂ kazancını okuyun.',
      'Açıkla: Işık akısını 1200 lm yapıp okul sınıfı (16 armatür) için yıllık tüketim eğrisini karşılaştırın.'
    ],
    misconception: 'Watt değeri büyük olan lambanın her zaman daha parlak ışık verdiğini veya bir LED lambanın elektriğin %80–100’ünü görünür ışığa çevirdiğini sanmak.',
    boundary: 'Karbon emisyon katsayısı 0,42 kg CO₂/kWh; beyaz ışık ışıma verimi geniş tayflı beyaz ışık kuramsal üst sınırı 330 lm/W (tek renkli 555 nm yeşil: 683 lm/W) referans alınarak hesaplanır.',
    legend: [
      { color: '#22c55e', label: 'Seçilen sistem (kWh/yıl)' },
      { color: '#ef4444', label: 'Akkor referans (12 lm/W)' },
      { color: '#f59e0b', label: 'Işık etkinliği (lm/W)' }
    ],
    controls: [
      { id: 'efficacy', label: 'Işık etkinliği', min: 12, max: 120, step: 4, default: 96, unit: 'lm/W' },
      { id: 'lumens', label: 'Lamba ışık akısı', min: 400, max: 1600, step: 100, default: 800, unit: 'lm' },
      { id: 'lampCount', integer: true, label: 'Armatür sayısı', min: 2, max: 20, step: 1, default: 10, unit: 'adet' },
      { id: 'hoursDay', label: 'Günlük kullanım', min: 1, max: 14, step: 0.5, default: 6, unit: 'saat' },
      { id: 'sensorPct', label: 'Sensör tasarrufu', min: 0, max: 50, step: 5, default: 25, unit: '%' }
    ],
    presets: [
      { label: 'Eski Akkor', values: { efficacy: 12, lumens: 800, lampCount: 10, hoursDay: 6, sensorPct: 0 } },
      { label: 'Floresan Sınıf', values: { efficacy: 64, lumens: 1200, lampCount: 12, hoursDay: 7, sensorPct: 10 } },
      { label: 'Akıllı LED Ev', values: { efficacy: 96, lumens: 800, lampCount: 10, hoursDay: 6, sensorPct: 25 } },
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
      st.simHour = 0;
      st.cumKwh = 0;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const {totalW} = solveLighting(st.lumens, st.lampCount, st.hoursDay, st.efficacy, st.sensorPct);
      const effHours = st.hoursDay * (1 - st.sensorPct / 100);
      st.simHour = Math.min(24, st.simHour + Math.max(0, dt) * 1.8);
      st.cumKwh = totalW * Math.min(st.simHour, effHours) / 1000;
      st.finished = st.simHour >= 24;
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
        kwhYear: r.kwhYear,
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
      lab.setView(0, -0.1, 13.4, '', 7.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const efficacy = clamp(st.efficacy ?? 96, 12, 120);
      const lumens = clamp(st.lumens ?? 800, 400, 1600);
      const lampCount = clamp(st.lampCount ?? 10, 2, 20);
      const hoursDay = clamp(st.hoursDay ?? 6, 1, 14);
      const sensorPct = clamp(st.sensorPct ?? 25, 0, 50);
      const r = solveLighting(lumens, lampCount, hoursDay, efficacy, sensorPct);
      const t = st.t || 0;

      // Subtle twilight/daylight sky backdrop framing the smart classroom
      const skyTL = lab.toScreen(-7.15, 3.20);
      const skyBR = lab.toScreen(0.95, -2.85);
      ctx.save();
      rrect(ctx, skyTL.x, skyTL.y, skyBR.x - skyTL.x, skyBR.y - skyTL.y + 4, 12);
      ctx.clip();
      drawAtmosphere(ctx, skyTL.x, skyTL.y, skyBR.x - skyTL.x, skyBR.y - skyTL.y + 4,
        dark ? '#061121' : '#0ea5e9',
        dark ? '#0f223d' : '#bae6fd',
        dark ? '#172e4c' : '#f0f9ff', 0.58);
      const orbX = skyTL.x + 38, orbY = skyTL.y + 34;
      const orbG = ctx.createRadialGradient(orbX, orbY, 3, orbX, orbY, 38);
      orbG.addColorStop(0, dark ? 'rgba(226, 232, 240, 0.72)' : 'rgba(254, 249, 195, 0.96)');
      orbG.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = orbG;
      ctx.beginPath(); ctx.arc(orbX, orbY, 38, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      lab.drawGround(-2.85, -7.4, 7.4);

      // ---------- LEFT: Architectural Smart Classroom Cutaway (World Coordinates) ----------
      const bxW = -6.5;
      const bwW = 6.9;
      const bBotW = -2.85;
      const bTopW = 1.45;
      const roofPeakW = 2.85;

      const pTL = lab.toScreen(bxW, bTopW);
      const pBR = lab.toScreen(bxW + bwW, bBotW);
      const pPeak = lab.toScreen(bxW + bwW * 0.5, roofPeakW);
      const bx = pTL.x;
      const by = pTL.y;
      const bw = pBR.x - pTL.x;
      const bh = pBR.y - pTL.y;
      const roofPeakY = pPeak.y;

      drawContactShadow(ctx, bx + bw * 0.5, pBR.y + 3, bw * 0.52, 5, 0.26);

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
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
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
      drawMetalRect(ctx, bx - 16, by - 4, bw + 32, 6, { tone: 'steel', radius: 2 });

      // Interior room box (shaded architectural interior so light cones shine clearly in both light and dark themes)
      const lampColor = efficacy < 25 ? '#fb923c' : efficacy < 56 ? '#fde047' : efficacy < 90 ? '#fef08a' : '#bae6fd';
      const glowAlpha = clamp(0.24 + (lumens / 1600) * 0.28, 0.24, 0.52);
      ctx.save();
      rrect(ctx, bx, by + 2, bw, bh, 4);
      const wallGrad = ctx.createLinearGradient(0, by, 0, by + bh);
      wallGrad.addColorStop(0, dark ? '#0c1626' : '#1e293b');
      wallGrad.addColorStop(1, dark ? '#142238' : '#334155');
      ctx.fillStyle = wallGrad;
      ctx.fill();
      ctx.clip();

      studioArt.surface(ctx,'plaster',bx,by,bw,bh,.42);
      const cove=by+bh*.769;
      const dado=ctx.createLinearGradient(bx,cove,bx,by+bh);
      dado.addColorStop(0,'#182435');dado.addColorStop(.72,'#475468');dado.addColorStop(1,'#1a2334');
      ctx.fillStyle=dado;ctx.fillRect(bx,cove,bw,by+bh-cove);
      for(let j=0;j<18;j++){
        ctx.fillStyle=j%2?'#dab6841f':'#ba895b26';
        ctx.fillRect(bx+j*bw/18,cove,bw/18-1,bh*.231);
      }
      studioArt.metal(ctx,bx,cove-3,bw,4);
      studioArt.metal(ctx,bx,by+1,bw,6);
      // Whiteboard on back classroom wall
      const wbW = bw * 0.44;
      const wbH = bh * 0.28;
      ctx.fillStyle = dark ? 'rgba(226,232,240,0.12)' : 'rgba(241,245,249,0.22)';
      ctx.strokeStyle = dark ? '#475569' : '#64748b';
      ctx.lineWidth = 1.4;
      rrect(ctx, bx + bw * 0.34, by + bh * 0.36, wbW, wbH, 3);
      ctx.fill();
      ctx.stroke();

      const boardLeft=bx+bw*.34,boardTop=by+bh*.36;
      studioArt.facadePane(ctx,bx+bw*.082,by+bh*.184,bw*.177,bh*.492);
      for(const edge of [boardTop,boardTop+wbH])studioArt.metal(ctx,boardLeft-3,edge,wbW+6,3);
      for(const edge of [boardLeft-3,boardLeft+wbW])studioArt.metal(ctx,edge,boardTop,3,wbH);
      ctx.fillStyle='#142a2c';ctx.fillRect(boardLeft,boardTop+3,wbW,wbH-3);
      ctx.save();
      ctx.translate(boardLeft+wbW/2,boardTop+wbH*.44);
      const chalk=Math.min(wbW*.21,wbH*.28);
      ctx.scale(chalk,chalk);
      ctx.strokeStyle='#c1dbd5';ctx.lineWidth=.066;
      ctx.beginPath();
      ctx.arc(0,0,.69,Math.PI*.29,Math.PI*.71,true);
      ctx.lineTo(-.32,.92);ctx.lineTo(.32,.92);ctx.lineTo(.422,.545);
      for(let j=0;j<3;j++){
        ctx.moveTo(-.32,1+j*.112);ctx.lineTo(.32,.985+j*.112);
      }
      for(let j=0;j<7;j++){
        const a=(j-3)*.62;
        ctx.moveTo(.89*Math.sin(a),-.89*Math.cos(a));
        ctx.lineTo(1.14*Math.sin(a),-1.14*Math.cos(a));
      }
      ctx.stroke();ctx.restore();
      studioArt.metal(ctx,boardLeft+wbW*.61,boardTop+wbH-2,wbW*.31,3);
      // Slanted volumetric daylight rays from left window scaled with sensorPct
      const winTop = by + bh * 0.18;
      const winH = bh * 0.48;
      if (sensorPct > 0) {
        const raySpread = bw * (0.20 + (sensorPct / 50) * 0.36);
        const dayGrad = ctx.createLinearGradient(bx, winTop, bx + raySpread, by + bh);
        dayGrad.addColorStop(0, rgbaFromHex('#7dd3fc', 0.18 + (sensorPct / 50) * 0.25));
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

      // Ceiling PIR motion/daylight sensor dome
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

      // Ceiling fixtures with light cones & heat plumes
      const shown = clamp(Math.ceil(lampCount / 4), 2, 5);
      for (let i = 0; i < shown; i++) {
        const lx = bx + bw * 0.16 + ((bw * 0.68) * (i + 0.5)) / shown;
        const ly = by + 15;
        studioArt.pool(ctx,lx,by+bh-12,bw/shown,bh*.138,lampColor,glowAlpha);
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

        const isIncandescent = efficacy < 25;
        studioArt.knurl(ctx,lx-8,ly-8,16,6);
        if(isIncandescent){
          studioArt.dome(ctx,lx,ly+6,8,lampColor);
          studioArt.pool(ctx,lx,ly+5,19,21,lampColor,glowAlpha);
        }else{
          studioArt.metal(ctx,lx-21,ly-4,42,7);
          ctx.fillStyle=lampColor;ctx.beginPath();ctx.ellipse(lx,ly+3,18,3.8,0,0,Math.PI*2);ctx.fill();
          studioArt.pool(ctx,lx,ly+4,27,12,lampColor,glowAlpha);
        }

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

      // Classroom desks grounded on floor
      for (let d = 0; d < 3; d++) {
        const dx = bx + bw * 0.18 + d * (bw * 0.24);
        const dw = bw * 0.16;
        const deskDrawn = drawSimSprite(ctx, 'classroom_desk', dx + dw * 0.5, by + bh - 3, dw * 1.18, {
          maxH: clamp(bh*.28,38,86),
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 5,
          shadowOffsetY: 2
        });
        if (!deskDrawn) {
          ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
          const dy = by + bh - 20;
          rrect(ctx, dx, dy, dw, 4.5, 1.5);
          ctx.fill();
          ctx.fillRect(dx + 3, dy + 4.5, 3, 15.5);
          ctx.fillRect(dx + dw - 6, dy + 4.5, 3, 15.5);
        }
      }

      ctx.fillStyle = dark ? '#334155' : '#64748b';
      ctx.fillRect(bx, by + bh - 4, bw, 4);
      if (sensorPct > 0) {
        drawPill(ctx, bx + 54, by + bh - 16, `Sensör −%${fmt(sensorPct, 0)}`, '#0ea5e9', dark, { fontSize: 8.6, height: 18, padX: 7 });
      }
      ctx.restore();

      ctx.strokeStyle = dark ? '#64748b' : '#334155';
      ctx.lineWidth = 2.2;
      rrect(ctx, bx, by + 2, bw, bh, 4);
      ctx.stroke();

      lab.queueLabel(`${r.lampType} (${fmt(r.wattPerLamp, 1)} W · ${r.cctLabel})`, bxW + bwW * 0.5, 3.25, {
        color: toneColor('#22c55e', dark), size: 11.5, bold: true
      });
      lab.registerHandle('sensorPct', bxW + 0.15, -0.3, (wx) => {
        const pct = ((wx - (bxW - 0.1)) / 2.5) * 50;
        st.sensorPct = clamp(Math.round(pct / 5) * 5, 0, 50);
      }, { color: '#38bdf8', radius: 9, hint: `Sensör tasarrufu %${fmt(sensorPct, 0)}` });

      // ---------- RIGHT: Analog Power Gauge + Annual Consumption Bars + Energy Split ----------
      lab.drawAnalogGauge(3.9, 1.95, 1.35, r.totalW, 1600, 'Toplam Güç', 'W', r.savingPct >= 60 ? '#22c55e' : '#f59e0b', false);

      const bars = [
        { label: 'Akkor', val: r.refKwhYear, c0: '#f87171', c1: '#dc2626' },
        { label: 'CFL', val: solveLighting(lumens, lampCount, hoursDay, 60, 0).kwhYear, c0: '#fbbf24', c1: '#d97706' },
        { label: 'Seçim', val: r.kwhYear, c0: '#4ade80', c1: '#16a34a' }
      ];
      const maxBar = Math.max(...bars.map((b) => b.val), 10);
      const pChartTL = lab.toScreen(1.3, -0.05);
      const pChartBR = lab.toScreen(6.5, -2.05);
      const cw = pChartBR.x - pChartTL.x;
      const ch = pChartBR.y - pChartTL.y;

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pChartTL.x, pChartBR.y);
      ctx.lineTo(pChartBR.x, pChartBR.y);
      ctx.stroke();

      const barW = clamp((cw - 44) / 3, 26, 54);
      const bGap = (cw - 24 - barW * 3) / 2;
      bars.forEach((bar, i) => {
        const x = pChartTL.x + 12 + i * (barW + bGap);
        const bhPx = Math.max(5, (bar.val / maxBar) * (ch - 18));
        const y = pChartBR.y - bhPx;
        const bg = ctx.createLinearGradient(x, y, x, pChartBR.y);
        bg.addColorStop(0, bar.c0);
        bg.addColorStop(1, bar.c1);
        ctx.fillStyle = bg;
        rrect(ctx, x, y, barW, bhPx, 5);
        ctx.fill();
        richText(ctx, `${fmt(bar.val, 0)}`, x + barW * 0.5, y - 8, `700 8.8px ${FONT_MONO}`, dark ? '#f1f5f9' : '#0f172a');
        richText(ctx, bar.label, x + barW * 0.5, pChartBR.y + 11, `600 8.8px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');
      });

      // Wall-plug energy split bar (kept clear of bar labels above on compact screens)
      const pSplit = lab.toScreen(1.3, -2.55);
      const splitY = Math.max(pSplit.y, pChartBR.y + 30);
      const sbW = cw;
      const lightPct = r.lightShare * 100;
      const heatPct = r.heatShare * 100;
      richText(ctx, `Işık %${fmt(lightPct, 1)}`, pSplit.x, splitY - 7, `700 8.0px ${FONT_MONO}`, toneColor('#22c55e', dark), 'left');
      richText(ctx, sbW < 230 ? `Isı %${fmt(heatPct, 1)}` : `Isı %${fmt(heatPct, 1)} (ref. 330 lm/W)`, pSplit.x + sbW, splitY - 7, `600 7.6px ${FONT_UI}`, toneColor('#ef4444', dark), 'right');
      const lW = Math.max(4, sbW * r.lightShare);
      ctx.fillStyle = '#22c55e';
      rrect(ctx, pSplit.x, splitY, lW, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      rrect(ctx, pSplit.x + lW + 2, splitY, Math.max(4, sbW - lW - 2), 11, 3);
      ctx.fill();

      drawStagePill(lab, 'top', `Toplam ışık akısı ${fmt(lampCount * lumens, 0)} lm · Tasarruf %${fmt(r.savingPct, 0)}`, '#22c55e', dark, { fontSize: 9.8, height: 21, mono: true });
      drawStagePill(lab, 'bottom', `Kazanç: ${fmt(r.savedKwh, 0)} kWh/yıl  ·  CO₂: ${fmt(r.co2Kg, 0)} kg/yıl`, '#38bdf8', dark, { fontSize: 9.4, height: 20, mono: true });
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
    title: 'Sarkaç ve Yay Periyodu Deneyi',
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
      'Tahmin Et: Kütleyi 0,5 kg’dan 2,5 kg’a çıkardığında iki sistemin salınım süreleri için tahminin ne olur?',
      'Gözle: Dünya ve Ay ayarlarında her iki sistemin periyodunu ölç. Diğer ayarları koru.',
      'Açıkla: Kütle, ip uzunluğu ve ortamın etkilerini nasıl ayırt edebilirsin? İki kayıtla açıkla.'
    ],
    misconception: 'Daha ağır cisim asıldığında basit sarkacın daha hızlı (veya daha yavaş) salınacağını ve Ay’da yaylı sarkacın periyodunun artacağını düşünmek.',
    boundary: 'Sürtünmesiz ortamda, kütlesiz ideal yay ve basit sarkaçta küçük salınım genliği (θ_max = 0,20 rad ≈ 11,5°; küçük açı hatası < %0,25) kullanılır.',
    legend: [
      { color: '#38bdf8', label: 'Basit sarkaç' },
      { color: '#f59e0b', label: 'Yaylı sistem' },
      { color: '#22c55e', label: 'Seçili uzunluk L' }
    ],
    controls: [
      { id: 'length', label: 'İp uzunluğu', min: 0.2, max: 2.4, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'gravity', label: 'Çekim ivmesi', min: 1.6, max: 15.0, step: 0.01, default: 10, unit: 'm/s²' },
      { id: 'mass', label: 'Kütle', min: 0.2, max: 3.0, step: 0.1, default: 1.0, unit: 'kg' },
      { id: 'springK', label: 'Yay sabiti', min: 10, max: 100, step: 5, default: 40, unit: 'N/m' }
    ],
    presets: [
      { label: 'Dünya Standart', values: { length: 1.0, gravity: 10, mass: 1.0, springK: 40 } },
      { label: 'Ay Yüzeyi', values: { length: 1.0, gravity: 1.6, mass: 1.0, springK: 40 } },
      { label: 'İki sistemi karşılaştır', values: { length: 1.0, gravity: 10.0, mass: 2.0, springK: 20 } },
      { label: 'Ağır Kütle Testi', values: { length: 1.0, gravity: 10, mass: 2.8, springK: 40 } }
    ],
    probe: {
      question: 'Dünya’da aynı periyotla salınan bir basit sarkaç ve yay–kütle sistemi Ay’a götürülürse periyotları nasıl değişir?',
      options: ['İkisi de artar', 'İkisi de değişmez', 'Sarkaç artar, yay değişmez', 'Yay artar, sarkaç değişmez'],
      correct: 2,
      explanation: 'Ay’da g küçüldüğü için T_sarkaç = 2π√(L/g) artar; T_yay = 2π√(m/k) ifadesinde g bulunmadığından yayın periyodu değişmez.'
    },
    init(st) {
      st.length = st.length ?? 1.0;
      st.gravity = st.gravity ?? 10;
      st.mass = st.mass ?? 1.0;
      st.springK = st.springK ?? 40;
      st.t = 0;
    },
    onControlChange() {},
    update() {},
    measure(st) {
      const L = clamp(st.length ?? 1.0, 0.2, 2.4);
      const g = clamp(st.gravity ?? 10, 1.6, 15.0);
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
          : `Denge konumundaki uzama ${fmt(r.eqExt, 2)} m. Farklı yer çekimi ayarlarında periyodu ölç.`,
        plot: {
          title: 'Periyot Karesi – İp Boyu Grafiği',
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
      lab.setView(0, -0.1, 13.4, '', 7.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const L = clamp(st.length ?? 1.0, 0.2, 2.4);
      const g = clamp(st.gravity ?? 10, 1.6, 15.0);
      const m = clamp(st.mass ?? 1.0, 0.2, 3.0);
      const k = clamp(st.springK ?? 40, 10, 100);
      const r = solveOscillators(L, g, m, k);
      const t = st.t || 0;
      const synced = Math.abs(r.tPend / r.tSpring - 1) < 0.04;

      // Open laboratory bench spanning full width
      lab.drawLabBench(-2.65, -7.1, 7.1, { label: gravityHint(g) });
      const benchTopPx = lab.toScreen(0, -2.65).y;
      const beamWorldY = 2.65;
      const beamPx = lab.toScreen(0, beamWorldY).y;

      const drawStand = (centerWX, rodSide) => {
        const anchor = lab.toScreen(centerWX, beamWorldY);
        const rodWX = centerWX + rodSide * 2.0;
        const rodPx = lab.toScreen(rodWX, beamWorldY).x;
        const baseL = Math.min(rodPx, anchor.x) - 24;
        const baseR = Math.max(rodPx, anchor.x) + 24;
        drawWoodBox(ctx, baseL, benchTopPx - 12, baseR - baseL, 12, { tone: dark ? 'walnut' : 'oak', radius: 4, cleats: false, shadow: 3 });
        drawMetalRect(ctx, rodPx - 3.5, beamPx - 14, 7, benchTopPx - beamPx + 3, { tone: 'steel', radius: 2 });
        const armL = Math.min(rodPx, anchor.x - 18);
        const armR = Math.max(rodPx, anchor.x + 18);
        drawMetalRect(ctx, armL, beamPx - 7, armR - armL, 8, { tone: 'steel', radius: 2.5 });
        drawMetalRect(ctx, rodPx - 7, beamPx - 10, 14, 14, { tone: 'dark', radius: 3 });
        drawBrassPin(ctx, rodPx, beamPx - 3, 3.2, 'brass');
      };

      const drawMiniStopwatch = (wx, wy, periodS, color) => {
        const p = lab.toScreen(wx, wy);
        const radius = 15;
        ctx.fillStyle = dark ? '#091220' : '#ffffff';
        ctx.strokeStyle = dark ? '#64748b' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(p.x - 3, p.y - radius - 3, 6, 3);
        const ang = ((t % periodS) / periodS) * Math.PI * 2 - Math.PI * 0.5;
        ctx.strokeStyle = color; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(ang) * (radius * 0.76), p.y + Math.sin(ang) * (radius * 0.76)); ctx.stroke();
        drawBrassPin(ctx, p.x, p.y, 2, 'brass');
        richText(ctx, `${fmt(t % periodS, 1)}s`, p.x, p.y + radius + 9, `600 8px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      };

      // ---------- LEFT: Simple Pendulum ----------
      const pCenterWX = -3.1;
      drawStand(pCenterWX, -1);
      const pc = lab.toScreen(pCenterWX, beamWorldY);

      const protR = 36;
      ctx.fillStyle = rgbaFromHex('#f59e0b', dark ? 0.14 : 0.18);
      ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.58);
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(pc.x, pc.y); ctx.arc(pc.x, pc.y, protR, Math.PI * 0.25, Math.PI * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();

      const thetaMax = 0.20;
      const omegaP = (2 * Math.PI) / r.tPend;
      const theta = thetaMax * Math.cos(omegaP * t);
      const vSignP = -Math.sin(omegaP * t);
      const ropeWorld = 0.75 + (L / 2.4) * 3.75;
      const bobWX = pCenterWX + Math.sin(theta) * ropeWorld;
      const bobWY = beamWorldY - Math.cos(theta) * ropeWorld;
      const bp = lab.toScreen(bobWX, bobWY);
      const bobR = clamp(10 + m * 3.8, 11, 21);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.45)';
      ctx.lineWidth = 1.1;
      const plumbEnd = lab.toScreen(pCenterWX, beamWorldY - ropeWorld - 0.25);
      ctx.beginPath(); ctx.moveTo(pc.x, pc.y); ctx.lineTo(plumbEnd.x, plumbEnd.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.34);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(pc.x, pc.y, ropeWorld * lab.scale, Math.PI * 0.5 - thetaMax, Math.PI * 0.5 + thetaMax); ctx.stroke();
      ctx.restore();

      drawContactShadow(ctx, bp.x, benchTopPx + 1, bobR * 0.85, 3, 0.22);
      ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pc.x, pc.y); ctx.lineTo(bp.x, bp.y); ctx.stroke();
      drawBrassPin(ctx, pc.x, pc.y, 4.2, 'brass');

      const vt = vSignP * 0.85;
      if (Math.abs(vt) > 0.08) {
        lab.drawVector(bobWX, bobWY, Math.cos(theta) * vt, Math.sin(theta) * vt, '', '#22c55e');
      }
      drawShadedSphere(ctx, bp.x, bp.y, bobR, '#38bdf8');
      richText(ctx, `${fmt(m, 1)}kg`, bp.x, bp.y, `700 ${clamp(bobR * 0.52, 7.2, 9.6)}px ${FONT_MONO}`, '#0f172a');

      drawMiniStopwatch(-1.2, 2.1, r.tPend, '#38bdf8');
      lab.queueLabel(`Basit Sarkaç: T = ${fmt(r.tPend, 2)} s (L = ${fmt(L, 1)} m)`, -3.1, 3.45, { color: toneColor('#38bdf8', dark), size: 11, bold: true });

      lab.registerHandle('length', pCenterWX, beamWorldY - ropeWorld, (_wx, wy) => {
        const newL = ((beamWorldY - wy - 0.75) / 3.75) * 2.4;
        st.length = clamp(Math.round(newL * 10) / 10, 0.2, 2.4);
      }, { color: '#38bdf8', radius: 9, hint: `İp uzunluğu L = ${fmt(L, 1)} m` });

      // ---------- RIGHT: Vertical Spring–Mass Oscillator ----------
      const sCenterWX = 3.2;
      drawStand(sCenterWX, 1);

      const unloadedWorld = 1.15;
      const extWorld = clamp((r.eqExt / 2.94) * 2.25, 0.25, 2.35);
      const eqWY = beamWorldY - unloadedWorld - extWorld;
      const ampWorld = clamp(Math.min(0.45, extWorld * 0.55), 0.18, 0.45);
      const omegaS = (2 * Math.PI) / r.tSpring;
      const bobSWY = eqWY - ampWorld * Math.cos(omegaS * t);
      const vs = Math.sin(omegaS * t) * 0.75;

      const pUnloaded = lab.toScreen(sCenterWX, beamWorldY - unloadedWorld);
      const pEq = lab.toScreen(sCenterWX, eqWY);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pUnloaded.x - 42, pUnloaded.y); ctx.lineTo(pUnloaded.x + 30, pUnloaded.y); ctx.stroke();
      ctx.strokeStyle = rgbaFromHex('#22c55e', 0.68);
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(pEq.x - 42, pEq.y); ctx.lineTo(pEq.x + 30, pEq.y); ctx.stroke();
      ctx.restore();
      richText(ctx, 'y=0', pUnloaded.x + 33, pUnloaded.y, `600 7.6px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569', 'left');
      drawDimBracket(ctx, pUnloaded.x - 24, pUnloaded.y, pUnloaded.x - 24, pEq.y, `x₀=${fmt(r.eqExt, 2)}m`, toneColor('#22c55e', dark), dark, 22);

      lab.drawSpring(sCenterWX, beamWorldY, sCenterWX, bobSWY + 0.32, 10, 0.34, '#0ea5e9');
      drawBrassPin(ctx, lab.toScreen(sCenterWX, beamWorldY).x, beamPx, 3.8, 'brass');

      const sMassP = lab.toScreen(sCenterWX, bobSWY);
      const boxW = clamp(26 + m * 6.5, 28, 44);
      const boxH = clamp(20 + m * 5.2, 22, 34);
      drawContactShadow(ctx, sMassP.x, benchTopPx + 1, boxW * 0.52, 3, 0.22);
      drawMetalRect(ctx, sMassP.x - boxW * 0.5, sMassP.y - boxH * 0.5, boxW, boxH, { tone: 'brass', radius: 4.5, rivets: true });
      richText(ctx, `${fmt(m, 1)}kg`, sMassP.x, sMassP.y, `700 ${clamp(boxW * 0.24, 7.2, 9.6)}px ${FONT_MONO}`, '#0f172a');

      if (Math.abs(vs) > 0.08) {
        lab.drawVector(sCenterWX + 0.6, bobSWY, 0, vs, '', '#22c55e');
      }

      drawMiniStopwatch(5.05, 2.1, r.tSpring, '#f59e0b');
      lab.queueLabel(`Yaylı Sistem: T = ${fmt(r.tSpring, 2)} s (k = ${fmt(k, 0)} N/m)`, 3.2, 3.45, { color: toneColor('#f59e0b', dark), size: 11, bold: true });

      const badgeTxt = synced ? `✓ EŞZAMANLI · ${gravityHint(g)}` : gravityHint(g);
      drawStagePill(lab, 'top', badgeTxt, synced ? '#22c55e' : '#a78bfa', dark, { fontSize: 10, height: 22, dot: synced });
    }
  }
];
