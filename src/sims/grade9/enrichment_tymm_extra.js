/**
 * TYMM Fizik Laboratuvarı — 9. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.9.2.6-zengin : ★ Sürat Göstergesinden Hız Göstergesine (Pusula + GPS)
 *  - FİZ.9.3.7-zengin : ★ Motorsuz Model Uçak (Planör) ve Süzülme Menzili
 *  - FİZ.9.4.2-zengin : Özel Termometre Tasarımı ve Ölçeklendirme (°X – °C – K)
 *  - FİZ.9.4.5-zengin : ★ Bimetal Termostat ve Isı Pompası (COP) Modeli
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
  drawGlassSlab,
  drawMetalRect,
  drawPill,
  drawStatusLED,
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

/* ---------- 1. Speedometer -> Velocity gauge (Compass + GPS) ---------- */
function solveVelocityTrip(speedKmh, headingDeg, tripMin, turnDeg) {
  const tH = tripMin / 60;
  const halfD = speedKmh * (tH / 2);
  const th1 = headingDeg * DEG;
  const th2 = (headingDeg + turnDeg) * DEG;
  const x1 = halfD * Math.sin(th1);
  const y1 = halfD * Math.cos(th1);
  const x2 = x1 + halfD * Math.sin(th2);
  const y2 = y1 + halfD * Math.cos(th2);
  const totalDistKm = speedKmh * tH;
  const dispKm = Math.hypot(x2, y2);
  const avgVelKmh = tH > 1e-6 ? dispKm / tH : 0;
  const dispAzimuth = dispKm > 1e-4 ? ((Math.atan2(x2, y2) / DEG) + 360) % 360 : headingDeg;
  const vEast = (speedKmh / 3.6) * Math.sin(th1);
  const vNorth = (speedKmh / 3.6) * Math.cos(th1);
  const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  const compassLabel = (deg) => dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  return {
    tH,
    halfD,
    x1,
    y1,
    x2,
    y2,
    totalDistKm,
    dispKm,
    avgVelKmh,
    dispAzimuth,
    vEast,
    vNorth,
    headLabel: compassLabel(headingDeg),
    dispLabel: compassLabel(dispAzimuth)
  };
}

/* ---------- 2. Glider (Bernoulli L/D & glide range) ---------- */
function solveGlider(heightM, aoaDeg, aspectRatio, cd0) {
  const cl = 0.2 + 0.095 * aoaDeg;
  const oswald = 0.82;
  const cdInd = (cl * cl) / (Math.PI * oswald * aspectRatio);
  const cd = cd0 + cdInd;
  const ld = cl / cd;
  const glideRad = Math.atan(1 / ld);
  const glideDeg = glideRad / DEG;
  const rangeM = heightM * ld;
  const m = 0.18;
  const sWing = 0.14;
  const rho = 1.225;
  const weightN = m * G;
  const liftN = weightN * Math.cos(glideRad);
  const dragN = weightN * Math.sin(glideRad);
  const vCruise = Math.sqrt((2 * liftN) / (rho * sWing * cl));
  const vSink = vCruise * Math.sin(glideRad);
  const flightS = heightM / Math.max(vSink, 0.05);
  return { cl, cd, cdInd, ld, glideRad, glideDeg, rangeM, vCruise, vSink, flightS, weightN, liftN, dragN };
}

/* ---------- 3. Custom thermometer scaling (°X) ---------- */
function solveThermometer(tempC, xFreeze, xSpan, tubeArea) {
  const xBoil = xFreeze + xSpan;
  const tempX = xFreeze + (tempC / 100) * xSpan;
  const tempK = tempC + 273.15;
  const tempF = tempC * 1.8 + 32;
  const sensitivity = xSpan / 100;
  const mmPerC = 1.4 / tubeArea;
  return { xBoil, tempX, tempK, tempF, sensitivity, mmPerC };
}

/* ---------- 4. Bimetal thermostat & heat pump (COP) ---------- */
function solveHeatPump(roomT, setT, outT, qNeed) {
  const tH = setT + 273.15;
  const tC = outT + 273.15;
  const dT = Math.max(tH - tC, 3);
  const copCarnot = tH / dT;
  const copReal = clamp(0.45 * copCarnot, 1.2, 7.5);
  const powerEl = qNeed / copReal;
  const qOutdoor = qNeed - powerEl;
  const savingPct = (1 - 1 / copReal) * 100;
  const heatingOn = roomT < setT;
  const deflectionMm = (roomT - setT) * 1.15;
  return { tH, tC, dT, copCarnot, copReal, powerEl, qOutdoor, savingPct, heatingOn, deflectionMm };
}

function niceScaleKm(rawKm) {
  const choices = [0.5, 1, 2, 5, 10, 15, 20, 25, 30, 50, 75, 100];
  for (const c of choices) {
    if (c >= rawKm) return c;
  }
  return Math.round(rawKm);
}

export const GRADE9_ENRICHMENT_EXTRA_SIMS = [
  /* =========================================================================
     FİZ.9.2.6-zengin : ★ Sürat Göstergesinden Hız Göstergesine (Pusula + GPS)
     ========================================================================= */
  {
    code: 'FİZ.9.2.6-zengin',
    outcomeCode: 'FİZ.9.2.6',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 9.2 Kuvvet ve Hareket — Zenginleştirme (Fen Lisesi): Sürat göstergesini hız göstergesine dönüştüren model',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Sürat Göstergesinden Hız Göstergesine (Pusula + GPS)',
    formula: 'v_sürat = d/t ,  |v⃗_ort| = |Δr⃗|/t = v·|cos(Δθ/2)|',
    skill: 'FBAB12 • Skaler Sürati Yön Sensörüyle Vektörel Hıza Dönüştürme',
    outcome: 'Araçlardaki sürat göstergesini pusula ve GPS konum modülüyle birleştirerek anlık ve ortalama hız vektörünü belirler.',
    context: 'Otomobil panelindeki ibre yalnızca gidilen yolun zamanla oranını (sürati) gösterir. Yön bilgisi eklendiğinde vektörel hız ölçülür.',
    guide: [
      'Geleneksel sürat göstergesi skalerdir; araç kuzeye de güneye de gitse yalnızca büyüklüğü (ör. 90 km/h) okur.',
      'Pusula azimut açısı (0° = K, 90° = D, 180° = G, 270° = B) eklendiğinde anlık hız bileşenleri (v_D, v_K) elde edilir.',
      'Yolculuğun ikinci yarısında araç Δθ kadar döndüğünde ortalama sürat sabit kalır; ancak ortalama hız büyüklüğü |v⃗_ort| = v·|cos(Δθ/2)| kadar azalır.'
    ],
    steps: [
      'Sapma açısını 0° yapın; doğrusal rotada ortalama sürat ile ortalama hız büyüklüğünün eşit olduğunu doğrulayın.',
      'Sapma açısını 90° yapın ve GPS haritasında 2 bacaklı rota ile doğrudan yer değiştirme vektörünü karşılaştırın.',
      'Sapma açısını 180° (U-dönüşü) yapıp sürat 90 km/h iken ortalama hızın neden 0 km/h olduğunu açıklayın.'
    ],
    misconception: 'Sabit 90 km/h gösteren bir otomobil viraj döndüğünde veya geri geldiğinde ortalama hızının da 90 km/h kaldığını sanmak.',
    boundary: 'Dönüşün yolculuğun tam ortasında anlık gerçekleştiği ve aracın sabit süratle yatay düzlemde hareket ettiği ideal modeldir.',
    legend: [
      { color: '#38bdf8', label: 'Alınan yol (d)' },
      { color: '#22c55e', label: 'Yer değiştirme (Δr⃗)' },
      { color: '#f59e0b', label: 'Anlık hız oku (v⃗)' }
    ],
    controls: [
      { id: 'speed', label: 'Sürat (v)', min: 20, max: 180, step: 5, default: 90, unit: 'km/h' },
      { id: 'heading', label: 'İlk yön (Pusula θ₁)', min: 0, max: 360, step: 5, default: 35, unit: '°' },
      { id: 'turnAngle', label: 'Yol ortası dönüş (Δθ)', min: -180, max: 180, step: 15, default: 90, unit: '°' },
      { id: 'tripMin', label: 'Toplam süre (t)', min: 10, max: 60, step: 5, default: 20, unit: 'dk' }
    ],
    presets: [
      { label: 'Doğrusal Yol (Δθ=0°)', values: { speed: 90, heading: 90, turnAngle: 0, tripMin: 20 } },
      { label: 'Dik Dönüş (90°)', values: { speed: 90, heading: 0, turnAngle: 90, tripMin: 20 } },
      { label: 'U-Dönüşü (180°)', values: { speed: 100, heading: 45, turnAngle: 180, tripMin: 30 } },
      { label: 'Geniş Viraj (120°)', values: { speed: 120, heading: 30, turnAngle: 120, tripMin: 15 } }
    ],
    probe: {
      question: 'Sabit 80 km/h süratle 15 dakika kuzeye, ardından 15 dakika güneye giden aracın ortalama sürati ve ortalama hız büyüklüğü nedir?',
      options: ['80 km/h ve 80 km/h', '80 km/h ve 0 km/h', '40 km/h ve 40 km/h', '0 km/h ve 80 km/h'],
      correct: 1,
      explanation: 'Toplam alınan yol 40 km olduğu için ortalama sürat 80 km/h olur; ancak araç başlangıç noktasına döndüğünden Δr⃗ = 0 ve ortalama hız 0 km/h olur.'
    },
    init(st) {
      st.speed = st.speed ?? 90;
      st.heading = st.heading ?? 35;
      st.turnAngle = st.turnAngle ?? 90;
      st.tripMin = st.tripMin ?? 20;
      st.t = 0;
    },
    onControlChange(st) {
      st.t = st.t || 0;
    },
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const speed = clamp(st.speed ?? 90, 20, 180);
      const heading = clamp(st.heading ?? 35, 0, 360);
      const turnAngle = clamp(st.turnAngle ?? 90, -180, 180);
      const tripMin = clamp(st.tripMin ?? 20, 10, 60);
      const r = solveVelocityTrip(speed, heading, tripMin, turnAngle);
      const curveFn = (a) => speed * Math.abs(Math.cos((a * DEG) / 2));
      const secondaryFn = () => speed;
      const b = sampleBounds(curveFn, -180, 180, [0, speed, r.avgVelKmh]);
      return {
        metrics: [
          { label: 'Ortalama Hız |v⃗|', value: fmt(r.avgVelKmh, 1), unit: 'km/h' },
          { label: 'Yer Değiştirme', value: fmt(r.dispKm, 1), unit: `km (${r.dispLabel})` },
          { label: 'Alınan Yol', value: fmt(r.totalDistKm, 1), unit: 'km' },
          { label: 'İlk Yön (v_D, v_K)', value: `${fmt(r.vEast, 1)}, ${fmt(r.vNorth, 1)}`, unit: 'm/s' }
        ],
        headers: ['Sürat (km/h)', 'İlk Yön', 'Δθ (°)', 'Yol (km)', '|Δr⃗| (km)', '|v⃗_ort| (km/h)'],
        row: [fmt(speed, 0), `${fmt(heading, 0)}° ${r.headLabel}`, fmt(turnAngle, 0), fmt(r.totalDistKm, 1), fmt(r.dispKm, 1), fmt(r.avgVelKmh, 1)],
        note: Math.abs(Math.abs(turnAngle) - 180) < 1
          ? 'U-dönüşü tamamlandı: sürat göstergesi sabit kaldığı hâlde yer değiştirme ve ortalama hız sıfırdır.'
          : Math.abs(turnAngle) < 1
            ? 'Doğrusal ve tek yönlü hareket: ortalama hız büyüklüğü ortalama sürate eşittir.'
            : `GPS yön modülü eklendiğinde ortalama hız, sabit süratin %${fmt((r.avgVelKmh / speed) * 100, 0)} kadarına karşılık gelir.`,
        plot: {
          title: 'Dönüş Açısına Göre Ortalama Hız',
          xLabel: 'Dönüş açısı Δθ (°)',
          yLabel: 'Büyüklük (km/h)',
          xMin: -180,
          xMax: 180,
          yMin: Math.min(0, b.yMin),
          yMax: Math.max(b.yMax, speed * 1.12),
          curveFn,
          secondaryFn,
          seriesLabel: '|v⃗_ort| (Ortalama hız)',
          secondaryLabel: 'v (Sabit sürat)',
          point: { x: turnAngle, y: curveFn(turnAngle), label: `${fmt(r.avgVelKmh, 1)} km/h` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const speed = clamp(st.speed ?? 90, 20, 180);
      const heading = clamp(st.heading ?? 35, 0, 360);
      const turnAngle = clamp(st.turnAngle ?? 90, -180, 180);
      const tripMin = clamp(st.tripMin ?? 20, 10, 60);
      const r = solveVelocityTrip(speed, heading, tripMin, turnAngle);
      const phase = ((st.t || 0) % 6.4) / 6.4;
      const onLeg1 = phase < 0.5;
      const leg2Heading = ((heading + turnAngle) % 360 + 360) % 360;
      const curHeading = onLeg1 ? heading : leg2Heading;
      const hRad = (curHeading - 90) * DEG;
      const vEastCur = (speed / 3.6) * Math.sin(curHeading * DEG);
      const vNorthCur = (speed / 3.6) * Math.cos(curHeading * DEG);

      const f = beginLabFrame(lab, { accent: '#f59e0b' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#09111f' : '#eef4fa',
        dark ? '#0f1b2e' : '#e2ebf4',
        dark ? '#080e1a' : '#d6e4f2'
      );

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.022, 8, 18);
      const gap = pad;
      const leftW = (f.w - pad * 2 - gap) * 0.43;
      const rightW = f.w - pad * 2 - gap - leftW;
      const bodyY = f.y + pad;
      const bodyH = f.h - pad * 2;

      // Left panel: Cockpit Speedometer + Recessed Brass/Glass 360° Compass Rose
      drawCard(ctx, f.x + pad, bodyY, leftW, bodyH, dark, {
        radius: 12,
        title: 'HIZ GÖSTERGESİ (SÜRAT + PUSULA)',
        accent: '#f59e0b'
      });
      drawStatusLED(ctx, f.x + pad + leftW - 18, bodyY + 14, 3.8, '#22c55e', true, dark);

      const mH = clamp(bodyH * 0.21, 44, 66);
      const dialSpaceH = bodyH - mH - 42;
      const gcx = f.x + pad + leftW * 0.5;
      const gcy = bodyY + 28 + dialSpaceH * 0.50;
      const gR = clamp(Math.min(leftW * 0.375, dialSpaceH * 0.43), 38, 128);

      drawContactShadow(ctx, gcx, gcy + gR * 1.02, gR * 0.80, gR * 0.13, 0.32);

      // Outer brushed metallic bezel
      const bezel = ctx.createLinearGradient(gcx - gR * 1.13, gcy - gR * 1.13, gcx + gR * 1.13, gcy + gR * 1.13);
      bezel.addColorStop(0, dark ? '#64748b' : '#e2e8f0');
      bezel.addColorStop(0.45, dark ? '#334155' : '#94a3b8');
      bezel.addColorStop(1, dark ? '#0f172a' : '#475569');
      ctx.fillStyle = bezel;
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR * 1.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.22)' : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner dark cockpit face
      const faceGrad = ctx.createRadialGradient(gcx - gR * 0.2, gcy - gR * 0.25, gR * 0.08, gcx, gcy, gR);
      faceGrad.addColorStop(0, '#162338');
      faceGrad.addColorStop(0.7, '#0a1220');
      faceGrad.addColorStop(1, '#050911');
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR, 0, Math.PI * 2);
      ctx.fill();

      // Background sweep arc, active amber speed arc, and redline arc
      const startAng = 140 * DEG;
      const sweepAng = 260 * DEG;
      const speedAng = startAng + (speed / 200) * sweepAng;
      const redAng = startAng + (140 / 200) * sweepAng;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = clamp(gR * 0.085, 4, 9);
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR * 0.88, startAng, startAng + sweepAng);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(239,68,68,0.42)';
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR * 0.88, redAng, startAng + sweepAng);
      ctx.stroke();

      ctx.strokeStyle = speed >= 140 ? '#f97316' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR * 0.88, startAng, speedAng);
      ctx.stroke();
      ctx.lineCap = 'butt';

      // Fine radial speed ticks (every 10 km/h)
      for (let v = 0; v <= 200; v += 10) {
        const ang = startAng + (v / 200) * sweepAng;
        const isMaj = v % 20 === 0;
        const isNum = v % 40 === 0;
        const rIn = gR * (isNum ? 0.75 : isMaj ? 0.80 : 0.84);
        const rOut = gR * 0.94;
        ctx.strokeStyle = v >= 140 ? '#f87171' : (isMaj ? '#e2e8f0' : 'rgba(148,163,184,0.48)');
        ctx.lineWidth = isNum ? 2.1 : isMaj ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(gcx + Math.cos(ang) * rIn, gcy + Math.sin(ang) * rIn);
        ctx.lineTo(gcx + Math.cos(ang) * rOut, gcy + Math.sin(ang) * rOut);
        ctx.stroke();
        if (isNum && gR > 50) {
          richText(
            ctx,
            String(v),
            gcx + Math.cos(ang) * (gR * 0.63),
            gcy + Math.sin(ang) * (gR * 0.63),
            `600 ${clamp(gR * 0.12, 8, 11.2)}px ${FONT_MONO}`,
            v >= 140 ? '#fca5a5' : '#cbd5e1'
          );
        }
      }

      // Recessed brass/glass inner 360° GPS compass rose
      const cR = gR * 0.43;
      const cBg = ctx.createRadialGradient(gcx, gcy, 2, gcx, gcy, cR);
      cBg.addColorStop(0, '#0f253c');
      cBg.addColorStop(1, '#071321');
      ctx.fillStyle = cBg;
      ctx.beginPath();
      ctx.arc(gcx, gcy, cR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245,158,11,0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      for (let d = 0; d < 360; d += 30) {
        const a = (d - 90) * DEG;
        ctx.strokeStyle = d % 90 === 0 ? '#7dd3fc' : 'rgba(125,211,252,0.32)';
        ctx.lineWidth = d % 90 === 0 ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.moveTo(gcx + Math.cos(a) * (cR * 0.82), gcy + Math.sin(a) * (cR * 0.82));
        ctx.lineTo(gcx + Math.cos(a) * (cR * 0.96), gcy + Math.sin(a) * (cR * 0.96));
        ctx.stroke();
      }

      // Ghost heading rays for Leg 1 and Leg 2
      const drawGhostRay = (deg, col, alpha) => {
        const a = (deg - 90) * DEG;
        ctx.save();
        ctx.setLineDash([3, 2.5]);
        ctx.strokeStyle = rgbaFromHex(col, alpha);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(gcx, gcy);
        ctx.lineTo(gcx + Math.cos(a) * (cR * 0.82), gcy + Math.sin(a) * (cR * 0.82));
        ctx.stroke();
        ctx.restore();
      };
      drawGhostRay(heading, '#38bdf8', onLeg1 ? 0.85 : 0.35);
      drawGhostRay(leg2Heading, '#22c55e', onLeg1 ? 0.35 : 0.85);

      // Active compass pointer
      drawArrowPx(
        ctx,
        gcx - Math.cos(hRad) * (cR * 0.24),
        gcy - Math.sin(hRad) * (cR * 0.24),
        gcx + Math.cos(hRad) * (cR * 0.84),
        gcy + Math.sin(hRad) * (cR * 0.84),
        '#38bdf8',
        2.3,
        5.8
      );

      if (cR > 23) {
        const cFont = `700 ${clamp(cR * 0.25, 7.5, 10)}px ${FONT_UI}`;
        richText(ctx, 'K', gcx, gcy - cR + 7.5, cFont, '#f87171');
        richText(ctx, 'G', gcx, gcy + cR - 7.5, cFont, '#93c5fd');
        richText(ctx, 'D', gcx + cR - 7.5, gcy, cFont, '#93c5fd');
        richText(ctx, 'B', gcx - cR + 7.5, gcy, cFont, '#93c5fd');
      }

      // Live digital speed tucked into bottom notch of dial
      if (gR > 54) {
        richText(ctx, `${fmt(speed, 0)}`, gcx, gcy + gR * 0.67, `700 ${clamp(gR * 0.16, 10, 15)}px ${FONT_MONO}`, '#fef3c7');
        richText(ctx, 'km/h', gcx, gcy + gR * 0.81, `600 ${clamp(gR * 0.095, 7.2, 9)}px ${FONT_UI}`, '#94a3b8');
      }

      // Tapered glowing speedometer needle
      ctx.save();
      ctx.translate(gcx, gcy);
      ctx.rotate(speedAng);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(gR * 0.88, 0);
      ctx.lineTo(-gR * 0.16, -3.2);
      ctx.lineTo(-gR * 0.21, 0);
      ctx.lineTo(-gR * 0.16, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawBrassPin(ctx, gcx, gcy, 5.2, 'brass');

      // Subtle beveled top glass glare sheen
      ctx.save();
      ctx.beginPath();
      ctx.arc(gcx, gcy, gR * 0.96, 0, Math.PI * 2);
      ctx.clip();
      const glare = ctx.createLinearGradient(gcx - gR, gcy - gR, gcx + gR * 0.2, gcy + gR * 0.2);
      glare.addColorStop(0, 'rgba(255,255,255,0.16)');
      glare.addColorStop(0.45, 'rgba(255,255,255,0.03)');
      glare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glare;
      ctx.beginPath();
      ctx.ellipse(gcx - gR * 0.12, gcy - gR * 0.52, gR * 0.92, gR * 0.56, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Digital velocity readout strip at bottom of left card
      drawDigitalMeter(ctx, f.x + pad + 10, bodyY + bodyH - mH - 10, leftW - 20, mH, {
        title: onLeg1 ? 'ANLIK HIZ · 1. ETAP' : 'ANLIK HIZ · 2. ETAP',
        value: `${fmt(speed, 0)}`,
        unit: `km/h · ${fmt(curHeading, 0)}°`,
        sub: `|v⃗_ort| = ${fmt(r.avgVelKmh, 1)} km/h (${r.dispLabel})`,
        accent: '#38bdf8',
        dark
      });

      // Right panel: Top-down GPS Topographic Route Map
      const rx = f.x + pad + leftW + gap;
      drawCard(ctx, rx, bodyY, rightW, bodyH, dark, {
        radius: 12,
        title: 'GPS KUŞBAKIŞI ROTA HARİTASI',
        accent: '#22c55e'
      });

      const mapPad = compact ? 10 : 14;
      const compBarH = compact ? 26 : 32;
      const mx = rx + mapPad;
      const my = bodyY + 30;
      const mw = rightW - mapPad * 2;
      const mh = bodyH - 30 - compBarH - 40;

      // Topographic map canvas
      ctx.save();
      rrect(ctx, mx, my, mw, mh, 9);
      const mapBg = ctx.createLinearGradient(mx, my, mx, my + mh);
      if (dark) {
        mapBg.addColorStop(0, '#071320');
        mapBg.addColorStop(1, '#0b1b2b');
      } else {
        mapBg.addColorStop(0, '#f4f9f6');
        mapBg.addColorStop(1, '#e8f2ec');
      }
      ctx.fillStyle = mapBg;
      ctx.fill();
      ctx.clip();

      // Subtle contour ellipses (decorative cartographic backdrop)
      ctx.strokeStyle = dark ? 'rgba(34,197,94,0.065)' : 'rgba(21,128,61,0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.ellipse(mx + mw * 0.24, my + mh * 0.28, i * 38, i * 24, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(mx + mw * 0.78, my + mh * 0.74, i * 34, i * 22, -0.4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Lat/lon grid lines
      const stepPx = Math.max(24, mw / 9);
      ctx.strokeStyle = dark ? 'rgba(56,189,248,0.10)' : 'rgba(15,23,42,0.075)';
      ctx.lineWidth = 0.9;
      for (let gx = mx + stepPx; gx < mx + mw; gx += stepPx) {
        ctx.beginPath(); ctx.moveTo(gx, my); ctx.lineTo(gx, my + mh); ctx.stroke();
      }
      for (let gy = my + stepPx; gy < my + mh; gy += stepPx) {
        ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx + mw, gy); ctx.stroke();
      }

      // Route fit transform
      const xs = [0, r.x1, r.x2];
      const ys = [0, r.y1, r.y2];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const spanX = Math.max(maxX - minX, r.totalDistKm * 0.42, 2);
      const spanY = Math.max(maxY - minY, r.totalDistKm * 0.42, 2);
      const scale = Math.min((mw - 68) / spanX, (mh - 56) / spanY);
      const midX = (minX + maxX) * 0.5;
      const midY = (minY + maxY) * 0.5;
      const toMap = (kx, ky) => ({
        x: mx + mw * 0.5 + (kx - midX) * scale,
        y: my + mh * 0.5 - (ky - midY) * scale
      });

      const p0 = toMap(0, 0);
      const p1 = toMap(r.x1, r.y1);
      const p2 = toMap(r.x2, r.y2);

      // Δθ turn angle arc at waypoint p1
      if (Math.abs(turnAngle) >= 5 && Math.hypot(p1.x - p0.x, p1.y - p0.y) > 18) {
        const a1 = (heading - 90) * DEG;
        const a2 = a1 + turnAngle * DEG;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.48);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x + Math.cos(a1) * 34, p1.y + Math.sin(a1) * 34);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = rgbaFromHex('#f59e0b', 0.16);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.arc(p1.x, p1.y, 24, a1, a2, turnAngle < 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 24, a1, a2, turnAngle < 0);
        ctx.stroke();
        const midA = (a1 + a2) * 0.5;
        richText(
          ctx,
          `Δθ=${fmt(turnAngle, 0)}°`,
          p1.x + Math.cos(midA) * 38,
          p1.y + Math.sin(midA) * 38,
          `700 9px ${FONT_MONO}`,
          toneColor('#f59e0b', dark)
        );
        ctx.restore();
      }

      // Soft glow under traveled path
      ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.18);
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Dashed distance polyline
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // Direct displacement arrow Δr⃗
      const dispPx = Math.hypot(p2.x - p0.x, p2.y - p0.y);
      if (dispPx > 6) {
        drawArrowPx(ctx, p0.x, p0.y, p2.x, p2.y, '#22c55e', 3.2, 8.5);
        const dmx = (p0.x + p2.x) * 0.5;
        const dmy = (p0.y + p2.y) * 0.5;
        const nx = -(p2.y - p0.y) / dispPx;
        const ny = (p2.x - p0.x) / dispPx;
        richText(
          ctx,
          `Δr⃗ (${fmt(r.dispKm, 1)} km)`,
          dmx + nx * 13,
          dmy + ny * 13,
          `700 9.4px ${FONT_MONO}`,
          toneColor('#22c55e', dark)
        );
      }

      // Waypoint pins + micro labels
      drawBrassPin(ctx, p0.x, p0.y, 4.6, 'cyan');
      drawBrassPin(ctx, p1.x, p1.y, 4.0, 'brass');
      drawBrassPin(ctx, p2.x, p2.y, 4.8, 'emerald');
      richText(ctx, 'A', p0.x - 10, p0.y + 10, `700 9.2px ${FONT_UI}`, toneColor('#38bdf8', dark));
      richText(ctx, 'B', p1.x + 10, p1.y - 10, `700 9.2px ${FONT_UI}`, toneColor('#f59e0b', dark));
      if (dispPx > 14) {
        richText(ctx, 'C', p2.x + 10, p2.y + 10, `700 9.2px ${FONT_UI}`, toneColor('#22c55e', dark));
      }

      // Animated rotated car silhouette + velocity arrow
      const carK = onLeg1
        ? { x: r.x1 * (phase * 2), y: r.y1 * (phase * 2) }
        : { x: r.x1 + (r.x2 - r.x1) * ((phase - 0.5) * 2), y: r.y1 + (r.y2 - r.y1) * ((phase - 0.5) * 2) };
      const cp = toMap(carK.x, carK.y);
      const vLen = clamp(24 + speed * 0.14, 24, 48);
      drawArrowPx(ctx, cp.x, cp.y, cp.x + Math.cos(hRad) * vLen, cp.y + Math.sin(hRad) * vLen, '#f59e0b', 2.5, 6.5);

      ctx.save();
      ctx.translate(cp.x, cp.y);
      ctx.rotate(hRad);
      // Soft headlight cone
      const beam = ctx.createLinearGradient(8, 0, 26, 0);
      beam.addColorStop(0, 'rgba(254,240,138,0.48)');
      beam.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(8, -3.5);
      ctx.lineTo(26, -9);
      ctx.lineTo(26, 9);
      ctx.lineTo(8, 3.5);
      ctx.closePath();
      ctx.fill();
      // Car body
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      rrect(ctx, -9, -5.2, 18, 10.4, 3.5);
      ctx.fill();
      ctx.stroke();
      // Cabin roof/windshield
      ctx.fillStyle = '#0f172a';
      rrect(ctx, -3.5, -3.6, 8, 7.2, 2);
      ctx.fill();
      ctx.restore();

      // North rose in top-right corner of map
      const nrx = mx + mw - 22;
      const nry = my + 22;
      ctx.fillStyle = dark ? 'rgba(9,17,31,0.78)' : 'rgba(255,255,255,0.84)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.32)' : 'rgba(100,116,139,0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(nrx, nry, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(nrx, nry - 10);
      ctx.lineTo(nrx - 3.6, nry);
      ctx.lineTo(nrx + 3.6, nry);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.beginPath();
      ctx.moveTo(nrx, nry + 10);
      ctx.lineTo(nrx - 3.6, nry);
      ctx.lineTo(nrx + 3.6, nry);
      ctx.closePath();
      ctx.fill();
      richText(ctx, 'K', nrx, nry - 17, `800 8px ${FONT_UI}`, '#ef4444');

      // Dynamic km scale bar in bottom-left corner of map
      const barKm = niceScaleKm(54 / Math.max(scale, 1e-3));
      const barPx = clamp(barKm * scale, 26, mw * 0.34);
      const sbx = mx + 12;
      const sby = my + mh - 12;
      ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sbx, sby - 4);
      ctx.lineTo(sbx, sby);
      ctx.lineTo(sbx + barPx, sby);
      ctx.lineTo(sbx + barPx, sby - 4);
      ctx.stroke();
      richText(ctx, `${fmt(barKm, barKm < 1 ? 1 : 0)} km`, sbx + barPx * 0.5, sby - 9, `700 8.5px ${FONT_MONO}`, dark ? '#cbd5e1' : '#1e293b');
      ctx.restore();

      // Map border stroke
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.24)' : 'rgba(100,116,139,0.32)';
      ctx.lineWidth = 1.1;
      rrect(ctx, mx, my, mw, mh, 9);
      ctx.stroke();

      // Live bipolar component bars (v_D and v_K for active leg)
      const cby = my + mh + 7;
      const halfBW = (mw - 10) * 0.5;
      const vMaxMs = 180 / 3.6;
      const drawCompBar = (x, label, val, col) => {
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.82)';
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 1;
        rrect(ctx, x, cby, halfBW, compBarH, 6);
        ctx.fill();
        ctx.stroke();
        richText(ctx, label, x + 7, cby + compBarH * 0.36, `700 8.6px ${FONT_UI}`, toneColor(col, dark), 'left');
        richText(ctx, `${val >= 0 ? '+' : ''}${fmt(val, 1)} m/s`, x + halfBW - 7, cby + compBarH * 0.36, `700 8.8px ${FONT_MONO}`, dark ? '#f1f5f9' : '#0f172a', 'right');
        const trX = x + 7;
        const trW = halfBW - 14;
        const trY = cby + compBarH - 7;
        ctx.fillStyle = dark ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.28)';
        rrect(ctx, trX, trY, trW, 4, 2);
        ctx.fill();
        const mid = trX + trW * 0.5;
        const fillW = clamp((val / vMaxMs) * (trW * 0.5), -trW * 0.5, trW * 0.5);
        ctx.fillStyle = col;
        rrect(ctx, Math.min(mid, mid + fillW), trY, Math.max(2, Math.abs(fillW)), 4, 2);
        ctx.fill();
      };
      drawCompBar(mx, 'v_D (Doğu)', vEastCur, '#38bdf8');
      drawCompBar(mx + halfBW + 10, 'v_K (Kuzey)', vNorthCur, '#22c55e');

      // Bottom summary pills
      const pillY = bodyY + bodyH - 18;
      drawPill(ctx, rx + rightW * 0.27, pillY, `Yol d = ${fmt(r.totalDistKm, 1)} km`, '#38bdf8', dark, { fontSize: compact ? 8.8 : 9.8, height: 21, mono: true });
      drawPill(ctx, rx + rightW * 0.73, pillY, `|Δr⃗| = ${fmt(r.dispKm, 1)} km · ${fmt(r.dispAzimuth, 0)}°`, '#22c55e', dark, { fontSize: compact ? 8.8 : 9.8, height: 21, mono: true });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.9.3.7-zengin : ★ Motorsuz Model Uçak (Planör) ve Süzülme Menzili
     ========================================================================= */
  {
    code: 'FİZ.9.3.7-zengin',
    outcomeCode: 'FİZ.9.3.7',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 9.3 Akışkanlar — Zenginleştirme (Fen Lisesi): Bernoulli ilkesiyle motorsuz model uçak (planör) tasarımı',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: false,
    title: 'Motorsuz Model Uçak (Planör) ve Süzülme Menzili',
    formula: 'C_D = C_D0 + C_L²/(π·e·AR) ,  R = h·(C_L/C_D)',
    skill: 'FBAB12 • Bernoulli Kaldırma–Sürükleme Oranını (L/D) Eniyileme',
    outcome: 'Motorsuz model uçakta hücum açısı, kanat açıklık oranı ve sürükleme katsayısının süzülme menziline etkisini inceler.',
    context: 'Kanat üstünden hızlanan hava Bernoulli ilkesine göre daha düşük basınç oluşturur. En uzun menzil, en büyük kaldırmada değil en yüksek L/D oranında yakalanır.',
    guide: [
      'Kararlı süzülmede kaldırma kuvveti F_L = mg·cosγ uçuş doğrultusuna DİK, sürükleme F_D = mg·sinγ ise hıza TERS paraleldir; üç kuvvet dengededir (F⃗_L + F⃗_D + m⃗g = 0).',
      'Kaldırma katsayısı (C_L) arttıkça kanat ucu girdaplarından doğan indüklenmiş sürükleme (C_L² / πeAR) karesel artar; yüksek açıklık oranı (AR) bunu küçültür.',
      'Menzil R = h · (L/D) olduğundan, bırakma yüksekliğini iki katına çıkarmak aynı kanat ayarında menzili iki katına çıkarır.'
    ],
    steps: [
      'Hücum açısını 0° ile 14° arasında tarayarak grafikte menzilin zirve yaptığı en iyi (optimum) açıyı bulun.',
      'Kanat açıklık oranını (AR) 4’ten 16’ya çıkarın ve süzülme açısının (γ) nasıl yataylaştığını gözlemleyin.',
      'Sağ üstteki kuvvet dengesi üçgeninde F_L ⊥ v⃗, F_D ∥ −v⃗ ve F⃗_L + F⃗_D + m⃗g = 0 ilişkisini inceleyin.'
    ],
    misconception: 'Hücum açısını sürekli büyütmenin kaldırmayı artırdığı için planörü her zaman daha uzağa götüreceğini veya kaldırmanın her zaman tam düşey yukarı olduğunu düşünmek.',
    boundary: 'Tutunma kaybı (stall ≈ 14°–15°) öncesi 0°–14° doğrusal kaldırma bölgesinde, durgun havada kararlı süzülme (F⃗_L + F⃗_D + m⃗g = 0) kabulü yapılır.',
    legend: [
      { color: '#22c55e', label: 'Kaldırma F_L ⊥ v⃗ (mg·cosγ)' },
      { color: '#ef4444', label: 'Sürükleme F_D ∥ −v⃗ (mg·sinγ)' },
      { color: '#38bdf8', label: 'Süzülme yörüngesi' }
    ],
    controls: [
      { id: 'height', label: 'Bırakma yüksekliği (h)', min: 2, max: 30, step: 1, default: 12, unit: 'm' },
      { id: 'aoa', label: 'Hücum açısı (α)', min: 0, max: 14, step: 0.5, default: 6, unit: '°' },
      { id: 'aspectRatio', label: 'Açıklık oranı (AR)', min: 4, max: 16, step: 1, default: 10, unit: '' },
      { id: 'cd0', label: 'Parazit sürükleme (C_D0)', min: 0.015, max: 0.06, step: 0.005, default: 0.025, unit: '' }
    ],
    presets: [
      { label: 'Kâğıt Uçak (Düşük AR)', values: { height: 10, aoa: 7, aspectRatio: 4, cd0: 0.045 } },
      { label: 'Dengeli Balsa Planör', values: { height: 12, aoa: 6, aspectRatio: 10, cd0: 0.025 } },
      { label: 'Yarışma Planörü', values: { height: 20, aoa: 5, aspectRatio: 16, cd0: 0.015 } },
      { label: 'Yüksek Açı (Sürüklemeli)', values: { height: 12, aoa: 13.5, aspectRatio: 8, cd0: 0.03 } }
    ],
    probe: {
      question: '15 m yüksekten bırakılan bir planörün kaldırma/sürükleme oranı L/D = 12 ise durgun havadaki süzülme menzili kaç metredir?',
      options: ['12 m', '27 m', '120 m', '180 m'],
      correct: 3,
      explanation: 'Kararlı süzülmede tan(γ) = D/L = h/R olduğundan R = h · (L/D) = 15 × 12 = 180 m bulunur.'
    },
    init(st) {
      st.height = st.height ?? 12;
      st.aoa = st.aoa ?? 6;
      st.aspectRatio = st.aspectRatio ?? 10;
      st.cd0 = st.cd0 ?? 0.025;
      st.t = 0;
    },
    onControlChange(st) {
      st.t = st.t || 0;
    },
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const h = clamp(st.height ?? 12, 2, 30);
      const aoa = clamp(st.aoa ?? 6, 0, 14);
      const ar = clamp(st.aspectRatio ?? 10, 4, 16);
      const cd0 = clamp(st.cd0 ?? 0.025, 0.015, 0.06);
      const r = solveGlider(h, aoa, ar, cd0);
      const curveFn = (a) => solveGlider(h, a, ar, cd0).rangeM;
      const b = sampleBounds(curveFn, 0, 14, [0, r.rangeM]);
      return {
        metrics: [
          { label: 'Süzülme Menzili', value: fmt(r.rangeM, 1), unit: 'm' },
          { label: 'Süzülme Oranı (L/D)', value: fmt(r.ld, 1), unit: '' },
          { label: 'Süzülme Açısı (γ)', value: fmt(r.glideDeg, 1), unit: '°' },
          { label: 'Hava Süresi', value: fmt(r.flightS, 1), unit: 's' }
        ],
        headers: ['h (m)', 'α (°)', 'AR', 'C_L', 'C_D', 'L/D', 'Menzil (m)'],
        row: [fmt(h, 0), fmt(aoa, 1), fmt(ar, 0), fmt(r.cl, 2), fmt(r.cd, 3), fmt(r.ld, 1), fmt(r.rangeM, 1)],
        note: `Süzülme hızı ≈ ${fmt(r.vCruise, 1)} m/s, çöküş ≈ ${fmt(r.vSink, 2)} m/s. Dengede F_L = ${fmt(r.liftN, 2)} N (⊥ v⃗), F_D = ${fmt(r.dragN, 2)} N (∥ −v⃗), mg = ${fmt(r.weightN, 2)} N.`,
        plot: {
          title: 'Hücum Açısına Göre Süzülme Menzili',
          xLabel: 'Hücum açısı α (°)',
          yLabel: 'Menzil R (m)',
          xMin: 0,
          xMax: 14,
          yMin: Math.min(0, b.yMin),
          yMax: Math.max(b.yMax, 10),
          curveFn,
          seriesLabel: 'Menzil R(α)',
          point: { x: aoa, y: curveFn(aoa), label: `${fmt(r.rangeM, 1)} m` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const h = clamp(st.height ?? 12, 2, 30);
      const aoa = clamp(st.aoa ?? 6, 0, 14);
      const ar = clamp(st.aspectRatio ?? 10, 4, 16);
      const cd0 = clamp(st.cd0 ?? 0.025, 0.015, 0.06);
      const r = solveGlider(h, aoa, ar, cd0);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#38bdf8' });
      const groundY = f.y + f.h * 0.79;

      // Sky gradient
      drawAtmosphere(
        ctx, f.x, f.y, f.w, groundY - f.y,
        dark ? '#081529' : '#7dd3fc',
        dark ? '#132a4a' : '#d8f1fe',
        dark ? '#1e324a' : '#f4fbff'
      );

      // Soft distant hills for depth
      ctx.fillStyle = dark ? 'rgba(15, 38, 56, 0.72)' : 'rgba(134, 200, 168, 0.42)';
      ctx.beginPath();
      ctx.moveTo(f.x, groundY);
      ctx.quadraticCurveTo(f.x + f.w * 0.22, groundY - f.h * 0.14, f.x + f.w * 0.48, groundY - f.h * 0.04);
      ctx.quadraticCurveTo(f.x + f.w * 0.76, groundY - f.h * 0.16, f.x + f.w, groundY - f.h * 0.05);
      ctx.lineTo(f.x + f.w, groundY);
      ctx.closePath();
      ctx.fill();

      // Subtle drifting cloud wisps
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.08)' : 'rgba(255,255,255,0.68)';
      const cOff = (t * 8) % (f.w + 180);
      for (let i = 0; i < 2; i++) {
        const cx = f.x + ((cOff + i * f.w * 0.52) % (f.w + 160)) - 80;
        const cy = f.y + f.h * (0.24 + i * 0.12);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 11, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 22, cy - 5, 28, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grassy runway strip + tarmac ribbon
      drawAtmosphere(
        ctx, f.x, groundY, f.w, f.y + f.h - groundY,
        dark ? '#14532d' : '#4ade80',
        dark ? '#0e3d21' : '#22c55e',
        dark ? '#052e16' : '#15803d'
      );
      ctx.fillStyle = dark ? 'rgba(30,41,59,0.72)' : 'rgba(71,85,105,0.52)';
      ctx.fillRect(f.x, groundY, f.w, 6);

      // Top-right Bernoulli airfoil + exact steady-glide force equilibrium inset
      const compact = f.h < 300 || f.w < 540;
      const insW = clamp(f.w * 0.42, 226, 378);
      const insH = clamp(f.h * 0.37, 118, 192);
      const insX = f.x + f.w - insW - 12;
      const insY = f.y + 10;
      drawCard(ctx, insX, insY, insW, insH, dark, {
        radius: 11,
        title: `KANAT KESİTİ VE KUVVET DENGESİ (α=${fmt(aoa, 1)}° · γ=${fmt(r.glideDeg, 1)}°)`,
        accent: '#38bdf8'
      });

      const wingBoxW = insW * 0.64;
      const acx = insX + wingBoxW * 0.50;
      const acy = insY + 28 + (insH - 36) * 0.52;
      const chord = clamp(wingBoxW * 0.54, 62, 118);

      // Clipped streamline chamber
      ctx.save();
      rrect(ctx, insX + 8, insY + 26, wingBoxW - 10, insH - 34, 7);
      ctx.fillStyle = dark ? 'rgba(6,14,26,0.58)' : 'rgba(241,245,249,0.76)';
      ctx.fill();
      ctx.clip();

      // Rotate flow frame by true glide angle γ (nose flying slightly right-down)
      const gRad = r.glideRad;
      ctx.save();
      ctx.translate(acx, acy);
      ctx.rotate(gRad);

      // Dashed flight velocity line
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = rgbaFromHex('#38bdf8', 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-wingBoxW * 0.5, 0);
      ctx.lineTo(wingBoxW * 0.5, 0);
      ctx.stroke();
      ctx.restore();

      // Pressure halos (low pressure cyan above, high pressure warm amber below)
      const upHalo = ctx.createRadialGradient(0, -chord * 0.19, 2, 0, -chord * 0.19, chord * 0.46);
      upHalo.addColorStop(0, rgbaFromHex('#38bdf8', dark ? 0.38 : 0.30));
      upHalo.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = upHalo;
      ctx.beginPath();
      ctx.ellipse(0, -chord * 0.18, chord * 0.50, chord * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      const loHalo = ctx.createRadialGradient(0, chord * 0.16, 2, 0, chord * 0.16, chord * 0.42);
      loHalo.addColorStop(0, rgbaFromHex('#f59e0b', dark ? 0.30 : 0.24));
      loHalo.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = loHalo;
      ctx.beginPath();
      ctx.ellipse(0, chord * 0.15, chord * 0.45, chord * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated oncoming airflow streamlines (right -> left relative to glider flying right-down)
      for (let i = -2; i <= 2; i++) {
        const yOff = i * clamp(insH * 0.095, 9, 15);
        const speedBoost = i < 0 ? 1.65 : i === 0 ? 1.25 : 0.80;
        const dashOff = (t * 48 * speedBoost) % 20;
        ctx.save();
        ctx.setLineDash([11, 9]);
        ctx.lineDashOffset = -dashOff;
        ctx.strokeStyle = i < 0 ? '#38bdf8' : '#f59e0b';
        ctx.globalAlpha = i < 0 ? 0.88 : 0.55;
        ctx.lineWidth = i < 0 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(wingBoxW * 0.52, yOff);
        const bulge = i <= 0 ? -Math.max(5, (11 + aoa * 0.62) * (1 - Math.abs(i) * 0.25)) : 5.5;
        ctx.quadraticCurveTo(0, yOff + bulge, -wingBoxW * 0.52, yOff + aoa * 0.48);
        ctx.stroke();
        ctx.restore();
      }

      // Cambered NACA-style airfoil pitched up by α relative to oncoming airflow
      ctx.save();
      ctx.rotate(-aoa * DEG);
      const wingGrad = ctx.createLinearGradient(0, -chord * 0.16, 0, chord * 0.08);
      wingGrad.addColorStop(0, '#f8fafc');
      wingGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(chord * 0.48, 0);
      ctx.bezierCurveTo(chord * 0.28, -chord * 0.20, -chord * 0.12, -chord * 0.18, -chord * 0.52, 2);
      ctx.bezierCurveTo(-chord * 0.14, -chord * 0.03, chord * 0.24, chord * 0.04, chord * 0.48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      richText(ctx, 'v_üst ↑ · P_üst ↓', 0, -insH * 0.31, `700 8px ${FONT_UI}`, toneColor('#38bdf8', dark));
      richText(ctx, 'v_alt ↓ · P_alt ↑', 0, insH * 0.30, `700 8px ${FONT_UI}`, toneColor('#f59e0b', dark));
      ctx.restore();

      // Exact steady-glide force vectors originating at center of pressure (acx, acy)
      const vecR = clamp(insH * 0.28, 28, 48);
      const lx = Math.sin(gRad) * vecR * Math.cos(gRad);
      const ly = -Math.cos(gRad) * vecR * Math.cos(gRad);
      const dx = -Math.cos(gRad) * vecR * Math.sin(gRad);
      const dy = -Math.sin(gRad) * vecR * Math.sin(gRad);
      // Weight mg strictly downward
      drawArrowPx(ctx, acx, acy, acx, acy + vecR, '#f59e0b', 2.2, 5.5);
      // Lift F_L strictly perpendicular to velocity (tilted forward by γ)
      drawArrowPx(ctx, acx, acy, acx + lx, acy + ly, '#22c55e', 2.4, 6);
      // Drag F_D strictly opposite to velocity (tilted upward-back by γ)
      if (Math.hypot(dx, dy) > 2.5) {
        drawArrowPx(ctx, acx, acy, acx + dx, acy + dy, '#ef4444', 2.2, 5.2);
      }
      ctx.restore();

      // Closed vector equilibrium triangle (F⃗_L + F⃗_D + m⃗g = 0) on right side of inset
      const triBoxX = insX + wingBoxW + 4;
      const triBoxW = insW - wingBoxW - 12;
      const tTopY = insY + 34;
      const tScale = clamp(insH * 0.44, 44, 78);
      const tx0 = triBoxX + triBoxW * 0.34;
      const ty0 = tTopY + 12;
      // mg downward
      const ty1 = ty0 + tScale;
      // F_L up-forward by exact γ
      const tx2 = tx0 + Math.sin(gRad) * tScale * Math.cos(gRad);
      const ty2 = ty1 - Math.cos(gRad) * tScale * Math.cos(gRad);
      drawArrowPx(ctx, tx0, ty0, tx0, ty1, '#f59e0b', 2.2, 5.5);
      drawArrowPx(ctx, tx0, ty1, tx2, ty2, '#22c55e', 2.2, 5.5);
      drawArrowPx(ctx, tx2, ty2, tx0, ty0, '#ef4444', 2.0, 5.0);
      richText(ctx, 'ΣF⃗ = 0', triBoxX + triBoxW * 0.5, insY + 33, `700 8.8px ${FONT_MONO}`, dark ? '#e2e8f0' : '#0f172a');
      richText(ctx, 'mg', tx0 - 11, (ty0 + ty1) * 0.5, `700 8.2px ${FONT_MONO}`, toneColor('#f59e0b', dark));
      richText(ctx, 'F_L', tx2 + 12, (ty1 + ty2) * 0.52, `700 8.2px ${FONT_MONO}`, toneColor('#22c55e', dark));
      richText(ctx, 'F_D', (tx0 + tx2) * 0.5 + 8, (ty0 + ty2) * 0.5 - 7, `700 7.8px ${FONT_MONO}`, toneColor('#ef4444', dark));
      richText(ctx, 'F_L ⊥ v⃗', triBoxX + triBoxW * 0.5, insY + insH - 14, `600 8px ${FONT_UI}`, dark ? '#94a3b8' : '#475569');

      // Stall caution pill when α approaches 14°
      if (aoa >= 12.5) {
        drawPill(ctx, insX + insW * 0.5, insY + insH + 14, 'Tutunma kaybı (stall) sınırına yakın (~14°)', '#f59e0b', dark, { fontSize: 8.8, height: 19, dot: true });
      }

      // Steel truss launch tower with safety railing
      const leftX = f.x + clamp(f.w * 0.085, 44, 74);
      const maxSpanX = f.w - (leftX - f.x) - 34;
      const maxRangeRef = 520;
      const towerH = clamp((h / 30) * (groundY - f.y - 88), 28, groundY - f.y - 88);
      const startY = groundY - towerH;
      const landX = leftX + clamp((r.rangeM / maxRangeRef) * maxSpanX, 24, maxSpanX);

      drawMetalRect(ctx, leftX - 22, startY, 26, 6, { tone: 'steel', radius: 2 });
      // Vertical legs
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(leftX - 18, startY + 6);
      ctx.lineTo(leftX - 22, groundY);
      ctx.moveTo(leftX - 2, startY + 6);
      ctx.lineTo(leftX + 2, groundY);
      ctx.stroke();
      // Diagonal truss cross-bracing
      const bays = Math.max(2, Math.floor(towerH / 20));
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.65)' : 'rgba(51,65,85,0.65)';
      for (let b = 0; b < bays; b++) {
        const y0 = startY + 6 + ((towerH - 6) * b) / bays;
        const y1 = startY + 6 + ((towerH - 6) * (b + 1)) / bays;
        ctx.beginPath();
        ctx.moveTo(leftX - 19, y0);
        ctx.lineTo(leftX, y1);
        ctx.moveTo(leftX - 1, y0);
        ctx.lineTo(leftX - 20, y1);
        ctx.stroke();
      }
      // Top platform railing
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(leftX - 22, startY);
      ctx.lineTo(leftX - 22, startY - 9);
      ctx.lineTo(leftX - 8, startY - 9);
      ctx.lineTo(leftX - 8, startY);
      ctx.stroke();

      drawDimBracket(ctx, leftX - 30, startY, leftX - 30, groundY, `h=${fmt(h, 0)}m`, toneColor('#f59e0b', dark), dark);

      // Graduated runway ruler
      for (let rm = 0; rm <= 500; rm += 50) {
        const tx = leftX + (rm / maxRangeRef) * maxSpanX;
        const maj = rm % 100 === 0;
        ctx.strokeStyle = dark ? 'rgba(220,252,231,0.58)' : 'rgba(5,46,22,0.58)';
        ctx.lineWidth = maj ? 1.5 : 0.9;
        ctx.beginPath();
        ctx.moveTo(tx, groundY);
        ctx.lineTo(tx, groundY + (maj ? 9 : 5));
        ctx.stroke();
        if (maj) {
          richText(ctx, `${rm} m`, tx, groundY + 18, `600 9.4px ${FONT_MONO}`, dark ? '#dcfce7' : '#052e16');
        }
      }

      // Glide angle dashed horizontal reference at launch & trajectory
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = rgbaFromHex('#94a3b8', 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(leftX + 4, startY);
      ctx.lineTo(leftX + Math.min(82, maxSpanX * 0.25), startY);
      ctx.stroke();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(leftX + 4, startY);
      ctx.lineTo(landX, groundY - 2);
      ctx.stroke();
      ctx.restore();

      // Animated sculpted glider silhouette + shadow
      const prog = (t % 4.6) / 4.6;
      const gx = leftX + 4 + (landX - leftX - 4) * prog;
      const gy = startY + (groundY - 7 - startY) * prog;
      const slopeAng = Math.atan2(groundY - 7 - startY, landX - leftX - 4);
      const wingSpan = clamp(18 + ar * 1.15, 22, 38);

      drawContactShadow(ctx, gx, groundY + 2, 18 * (0.6 + 0.4 * prog), 3.6, 0.14 + 0.20 * prog);
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(slopeAng);
      // Tapered fuselage
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(25, 0.5);
      ctx.quadraticCurveTo(12, -4.5, -4, -3.5);
      ctx.lineTo(-22, -2.5);
      ctx.lineTo(-26, -12);
      ctx.lineTo(-20.5, -12);
      ctx.lineTo(-17.5, -2.5);
      ctx.lineTo(-19, 2.2);
      ctx.quadraticCurveTo(8, 4.5, 25, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tinted cockpit canopy
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(11.5, -1.7, 6.2, 2.0, 0.08, Math.PI, Math.PI * 2);
      ctx.fill();
      // High-aspect wing edge reflecting AR
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(1, -2.6, wingSpan * 0.36, 3.0, -aoa * 0.35 * DEG, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Landing flag & pill
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(landX, groundY);
      ctx.lineTo(landX, groundY - 22);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(landX, groundY - 22);
      ctx.lineTo(landX + 14, groundY - 17);
      ctx.lineTo(landX, groundY - 12);
      ctx.closePath();
      ctx.fill();
      drawBrassPin(ctx, landX, groundY, 4.2, 'red');
      drawPill(
        ctx,
        clamp(landX, leftX + 66, f.x + f.w - 76),
        groundY + (compact ? 32 : 38),
        `Menzil R = ${fmt(r.rangeM, 1)} m`,
        '#22c55e',
        true,
        { fontSize: compact ? 9.2 : 10.2, height: 21, mono: true }
      );

      // Top-left digital telemetry
      const dmW = clamp(f.w * 0.245, 146, 212);
      drawDigitalMeter(ctx, f.x + 12, f.y + 10, dmW, compact ? 54 : 62, {
        title: 'SÜZÜLME ORANI (L / D)',
        value: fmt(r.ld, 1),
        unit: ': 1',
        sub: `γ = ${fmt(r.glideDeg, 1)}° · t = ${fmt(r.flightS, 1)} s`,
        accent: '#22c55e',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.9.4.2-zengin : Özel Termometre Tasarımı ve Ölçeklendirme (°X–°C–K)
     ========================================================================= */
  {
    code: 'FİZ.9.4.2-zengin',
    outcomeCode: 'FİZ.9.4.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 9.4 Enerji — Zenginleştirme: Kendi termometresini tasarlama ve ölçeklendirme',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Özel Termometre Tasarımı ve Ölçeklendirme (°X – °C – K)',
    formula: 'C / 100 = (X − X_D) / (X_K − X_D) = (K − 273,15) / 100',
    skill: 'FBAB10 • Doğrusal Termometre Ölçeği Kurma ve Birim Dönüştürme',
    outcome: 'Suyun donma ve kaynama noktalarını referans alarak özgün bir °X termometresi ölçeklendirir ve °C / K / °F ile ilişkilendirir.',
    context: 'Termometreler sıvıların genleşmesi gibi doğrusal bir fiziksel özelliğin iki sabit nokta arasına eşit bölünmesiyle oluşturulur.',
    guide: [
      'Thales benzerliği sayesinde iki doğrusal ölçek arasındaki ilişki her zaman C / 100 = (X − X_D) / (X_K − X_D) oranını korur.',
      'Bölme sayısı (X_K − X_D) arttırıldıkça her 1 °C değişime karşılık okunan °X bölme sayısı büyür.',
      'Eşit hacimsel genleşmede (ΔV = A·Δh) kılcal boru kesit alanı (A) yarıya indirilirse sıvı sütununun yükselme miktarı Δh iki katına çıkar; sağdaki büyüteç bunu doğrudan gösterir.'
    ],
    steps: [
      'Donma noktasını 32, bölme sayısını 180 yaparak Fahrenheit ölçeğini kendi elinizle elde edin.',
      'Bölme sayısını 80’den 160’a çıkarın ve aynı 25 °C sıcaklıkta °X değerinin ve grafik eğiminin nasıl değiştiğini inceleyin.',
      'Kılcal boru kesitini 0,5 mm² ile 2,0 mm² arasında değiştirip sağdaki +10 °C büyüteç penceresinde sıvı yükselme farkını (Δh) karşılaştırın.'
    ],
    misconception: '40 °C sıcaklığın 20 °C’nin iki katı kadar “sıcak” olduğunu sanmak; oranlama yalnızca mutlak Kelvin (K) ölçeğinde geçerlidir.',
    boundary: 'Cıva −38,8 °C’de donup etanol 78,4 °C’de kaynadığı için, −40 °C ile +140 °C aralığında doğrusal genleşen kırmızı boyalı geniş aralıklı silikon termometre sıvısı (−50 °C..+200 °C) modellenmiştir.',
    legend: [
      { color: '#ef4444', label: 'Özel °X ölçeği' },
      { color: '#38bdf8', label: 'Fahrenheit (°F) karşılaştırması' },
      { color: '#f59e0b', label: 'Mevcut sıcaklık' }
    ],
    controls: [
      { id: 'tempC', label: 'Ortam sıcaklığı (T)', min: -40, max: 140, step: 1, default: 37, unit: '°C' },
      { id: 'xFreeze', label: 'Donma noktası (X_D)', min: -50, max: 50, step: 2, default: 20, unit: '°X' },
      { id: 'xSpan', label: 'Bölme sayısı (X_K − X_D)', min: 40, max: 200, step: 10, default: 120, unit: 'bölme' },
      { id: 'tubeArea', label: 'Kılcal boru kesiti (A)', min: 0.5, max: 2.0, step: 0.1, default: 1.0, unit: 'mm²' }
    ],
    presets: [
      { label: 'Fahrenheit Üret (32–212)', values: { tempC: 37, xFreeze: 32, xSpan: 180, tubeArea: 1.0 } },
      { label: 'Réaumur (0–80)', values: { tempC: 25, xFreeze: 0, xSpan: 80, tubeArea: 1.2 } },
      { label: 'Yüksek Duyarlılık', values: { tempC: 37, xFreeze: -20, xSpan: 200, tubeArea: 0.5 } },
      { label: 'Suyun Donması (0 °C)', values: { tempC: 0, xFreeze: 20, xSpan: 120, tubeArea: 1.0 } }
    ],
    probe: {
      question: 'Suyun donma noktasını 20 °X, kaynama noktasını 140 °X gösteren bir termometre 50 °C sıcaklıkta kaç °X okur?',
      options: ['60 °X', '70 °X', '80 °X', '90 °X'],
      correct: 2,
      explanation: '50 / 100 = (X − 20) / (140 − 20) ⇒ 0,5 × 120 = X − 20 ⇒ X = 80 °X bulunur.'
    },
    init(st) {
      st.tempC = st.tempC ?? 37;
      st.xFreeze = st.xFreeze ?? 20;
      st.xSpan = st.xSpan ?? 120;
      st.tubeArea = st.tubeArea ?? 1.0;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const tempC = clamp(st.tempC ?? 37, -40, 140);
      const xFreeze = clamp(st.xFreeze ?? 20, -50, 50);
      const xSpan = clamp(st.xSpan ?? 120, 40, 200);
      const tubeArea = clamp(st.tubeArea ?? 1.0, 0.5, 2.0);
      const r = solveThermometer(tempC, xFreeze, xSpan, tubeArea);
      const curveFn = (c) => xFreeze + (c / 100) * xSpan;
      const secondaryFn = (c) => c * 1.8 + 32;
      const b1 = sampleBounds(curveFn, -40, 140, [r.tempX]);
      const b2 = sampleBounds(secondaryFn, -40, 140);
      return {
        metrics: [
          { label: 'Özel Ölçek', value: fmt(r.tempX, 1), unit: '°X' },
          { label: 'Mutlak Sıcaklık', value: fmt(r.tempK, 2), unit: 'K' },
          { label: 'Fahrenheit', value: fmt(r.tempF, 1), unit: '°F' },
          { label: 'Yükselme Duyarlılığı', value: fmt(r.mmPerC, 2), unit: 'mm/°C' }
        ],
        headers: ['T (°C)', 'T (K)', 'X_D / X_K', 'T (°X)', 'Eğim (°X/°C)', 'mm/°C'],
        row: [fmt(tempC, 0), fmt(r.tempK, 1), `${fmt(xFreeze, 0)} / ${fmt(r.xBoil, 0)}`, fmt(r.tempX, 1), fmt(r.sensitivity, 2), fmt(r.mmPerC, 2)],
        note: `1 °C değişimde ölçek ${fmt(r.sensitivity, 2)} °X ilerler; +10 °C’lik artışta silikon sıvı boruda Δh = ${fmt(r.mmPerC * 10, 1)} mm yükselir (A = ${fmt(tubeArea, 1)} mm²).`,
        plot: {
          title: 'Doğrusal Ölçek Karşılaştırması (°X ve °F)',
          xLabel: 'Celsius sıcaklığı (°C)',
          yLabel: 'Okunan değer',
          xMin: -40,
          xMax: 140,
          yMin: Math.min(b1.yMin, b2.yMin),
          yMax: Math.max(b1.yMax, b2.yMax),
          curveFn,
          secondaryFn,
          seriesLabel: 'Özel °X',
          secondaryLabel: 'Fahrenheit °F',
          point: { x: tempC, y: curveFn(tempC), label: `${fmt(r.tempX, 1)} °X` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const tempC = clamp(st.tempC ?? 37, -40, 140);
      const xFreeze = clamp(st.xFreeze ?? 20, -50, 50);
      const xSpan = clamp(st.xSpan ?? 120, 40, 200);
      const tubeArea = clamp(st.tubeArea ?? 1.0, 0.5, 2.0);
      const r = solveThermometer(tempC, xFreeze, xSpan, tubeArea);

      const f = beginLabFrame(lab, { accent: '#ef4444' });
      drawAtmosphere(
        ctx, f.x, f.y, f.w, f.h,
        dark ? '#0a1220' : '#f4f7fb',
        dark ? '#111d30' : '#ebf0f6',
        dark ? '#080e1a' : '#dfe7f0'
      );

      // Subtle lab wall dot pattern on left side
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.09)' : 'rgba(51,65,85,0.09)';
      for (let dx = f.x + 22; dx < f.x + f.w * 0.68; dx += 26) {
        for (let dy = f.y + 22; dy < f.y + f.h - 18; dy += 26) {
          ctx.fillRect(dx, dy, 1.5, 1.5);
        }
      }

      const compact = f.h < 300 || f.w < 540;
      const topY = f.y + f.h * 0.16;
      const botY = f.y + f.h * 0.77;
      const fracOf = (c) => (c - (-40)) / 180;
      const yOfC = (c) => botY - fracOf(c) * (botY - topY);

      const yFreeze = yOfC(0);
      const yBoil = yOfC(100);
      const yCur = yOfC(tempC);
      const railRight = f.x + f.w * 0.665;

      // Thales horizontal calibration projection rails
      const drawRefLine = (y, label, color, solid = false) => {
        ctx.save();
        if (!solid) ctx.setLineDash([6, 4]);
        ctx.strokeStyle = rgbaFromHex(color, solid ? 0.78 : 0.62);
        ctx.lineWidth = solid ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(f.x + 14, y);
        ctx.lineTo(railRight, y);
        ctx.stroke();
        ctx.restore();
        richText(ctx, label, f.x + 16, y - 4, `700 ${compact ? 8 : 9.4}px ${FONT_UI}`, toneColor(color, dark), 'left', 'bottom');
      };
      drawRefLine(yBoil, 'Kaynama (1 atm)', '#ef4444');
      drawRefLine(yFreeze, 'Donma (1 atm)', '#38bdf8');
      drawRefLine(yCur, `Seçili: ${fmt(tempC, 0)} °C`, '#f59e0b', true);

      const cols = [
        { cx: f.x + f.w * 0.17, title: 'Celsius (°C)', color: '#0ea5e9', colW: 9, val: `${fmt(tempC, 0)} °C`, fmtTick: (c) => `${c}°` },
        { cx: f.x + f.w * 0.365, title: 'Kelvin (K)', color: '#a78bfa', colW: 9, val: `${fmt(r.tempK, 1)} K`, fmtTick: (c) => `${Math.round(c + 273.15)}` },
        { cx: f.x + f.w * 0.56, title: 'Özel Ölçek (°X)', color: '#ef4444', colW: clamp(5 + tubeArea * 4.8, 5.5, 15.5), val: `${fmt(r.tempX, 1)} °X`, fmtTick: (c) => fmt(xFreeze + (c / 100) * xSpan, 0) }
      ];

      for (const th of cols) {
        const plateW = compact ? 58 : 74;
        const glassW = 24;
        const bulbR = compact ? 15 : 19;

        // Recessed scale mounting plate
        drawMetalRect(ctx, th.cx - glassW * 0.62, topY - 16, plateW, botY - topY + 28, {
          tone: dark ? 'dark' : 'light',
          radius: 8,
          sheen: false
        });
        drawPill(ctx, th.cx + 12, f.y + 21, th.title, th.color, dark, { fontSize: compact ? 8.6 : 9.9, height: 21 });

        // Outer glass tube body
        drawGlassSlab(ctx, th.cx - glassW * 0.5, topY - 11, glassW, botY - topY + 20, { tint: '#cbd5e1', radius: 12, dark, opacity: 0.78 });

        // Darkened capillary channel
        ctx.fillStyle = dark ? 'rgba(9,16,28,0.82)' : 'rgba(203,213,225,0.72)';
        rrect(ctx, th.cx - th.colW * 0.5, topY - 4, th.colW, botY - topY + 14, th.colW * 0.42);
        ctx.fill();

        // Gradient silicone fluid column
        const liqH = Math.max(4, botY - yCur + 14);
        const lg = ctx.createLinearGradient(th.cx - th.colW * 0.5, 0, th.cx + th.colW * 0.5, 0);
        lg.addColorStop(0, rgbaFromHex(th.color, 0.85));
        lg.addColorStop(0.38, th.color);
        lg.addColorStop(1, dark ? '#1e293b' : rgbaFromHex(th.color, 0.72));
        ctx.fillStyle = lg;
        rrect(ctx, th.cx - th.colW * 0.5, yCur, th.colW, liqH, Math.min(3, th.colW * 0.35));
        ctx.fill();

        // Concave/convex meniscus cap highlight at fluid tip
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(th.cx, yCur + 1, th.colW * 0.44, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();

        // Specular reflection streak down glass shaft
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        rrect(ctx, th.cx - glassW * 0.33, topY - 7, 3.2, botY - topY + 12, 1.6);
        ctx.fill();

        // Bulb with contact shadow & radial specular highlight
        drawContactShadow(ctx, th.cx, botY + bulbR + 12, bulbR * 0.82, 4.5, 0.28);
        const bg = ctx.createRadialGradient(th.cx - bulbR * 0.3, botY + 8, bulbR * 0.12, th.cx, botY + 13, bulbR);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.26, th.color);
        bg.addColorStop(0.82, rgbaFromHex(th.color, 0.92));
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(th.cx, botY + 13, bulbR, 0, Math.PI * 2);
        ctx.fill();

        // Fine minor (10 °C) and major graduations
        for (let tc = -40; tc <= 140; tc += 10) {
          const ty = yOfC(tc);
          const isFixed = tc === 0 || tc === 100;
          const isMaj = tc === -40 || tc === 50 || tc === 140 || isFixed;
          ctx.strokeStyle = isFixed ? toneColor(tc === 100 ? '#ef4444' : '#38bdf8', dark) : (dark ? 'rgba(203,213,225,0.62)' : 'rgba(51,65,85,0.68)');
          ctx.lineWidth = isFixed ? 1.8 : isMaj ? 1.25 : 0.7;
          ctx.beginPath();
          ctx.moveTo(th.cx + glassW * 0.5, ty);
          ctx.lineTo(th.cx + glassW * 0.5 + (isFixed ? 10 : isMaj ? 7 : 3.8), ty);
          ctx.stroke();
          if (isMaj) {
            richText(
              ctx,
              th.fmtTick(tc),
              th.cx + glassW * 0.5 + 12,
              ty,
              `700 ${compact ? 8 : 9.1}px ${FONT_MONO}`,
              dark ? '#e2e8f0' : '#0f172a',
              'left'
            );
          }
        }

        // Amber triangle pointer at current temperature
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(th.cx - glassW * 0.5 - 1, yCur);
        ctx.lineTo(th.cx - glassW * 0.5 - 8, yCur - 4.2);
        ctx.lineTo(th.cx - glassW * 0.5 - 8, yCur + 4.2);
        ctx.closePath();
        ctx.fill();

        drawPill(ctx, th.cx + 8, f.y + f.h - 20, th.val, th.color, dark, { fontSize: compact ? 8.8 : 10, height: 21, mono: true });
      }

      // Silicone liquid note tucked discreetly near bottom-left
      richText(ctx, 'Sıvı: Boyalı silikon (−50..200 °C)', f.x + 14, f.y + f.h - 6, `500 7.6px ${FONT_UI}`, dark ? '#64748b' : '#475569', 'left', 'bottom');

      // Right column: Digital readout + Magnified Meniscus Sensitivity Inset (honest Δh ∝ 1/A!)
      const px = f.x + f.w * 0.682;
      const pw = f.x + f.w - px - 12;
      const meterH = clamp(f.h * 0.16, 48, 62);
      drawDigitalMeter(ctx, px, f.y + 12, pw, meterH, {
        title: 'TASARLANAN OKUMA (°X)',
        value: fmt(r.tempX, 1),
        unit: '°X',
        sub: `X_D=${fmt(xFreeze, 0)} · X_K=${fmt(r.xBoil, 0)} · ${fmt(r.tempF, 1)} °F`,
        accent: '#ef4444',
        dark
      });

      const insTop = f.y + 20 + meterH;
      const insH = Math.max(96, f.h - meterH - 86);
      drawCard(ctx, px, insTop, pw, insH, dark, {
        radius: 10,
        title: 'BÜYÜTEÇ: +10 °C YÜKSELME (ΔV SABİT)',
        accent: '#22c55e'
      });

      const wellBot = insTop + insH - 28;
      const wellTop = insTop + 34;
      const wellSpan = Math.max(30, wellBot - wellTop);
      const maxRiseMm = 28; // at A = 0.5 mm² -> 1.4/0.5 * 10 = 28 mm
      const drawBore = (cx, areaMm2, label, color) => {
        const riseMm = (1.4 / areaMm2) * 10;
        const wPx = clamp(7 + areaMm2 * 8.5, 9, 25);
        const hPx = clamp((riseMm / maxRiseMm) * wellSpan, 8, wellSpan);
        // Glass sleeve
        ctx.fillStyle = dark ? 'rgba(9,16,28,0.75)' : 'rgba(226,232,240,0.85)';
        ctx.strokeStyle = dark ? 'rgba(203,213,225,0.45)' : 'rgba(71,85,105,0.5)';
        ctx.lineWidth = 1.2;
        rrect(ctx, cx - wPx * 0.5 - 3, wellTop - 2, wPx + 6, wellSpan + 4, 4);
        ctx.fill();
        ctx.stroke();
        // Fluid rise representing equal volume ΔV = 14 mm³
        ctx.fillStyle = color;
        rrect(ctx, cx - wPx * 0.5, wellBot - hPx, wPx, hPx, 2.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(cx - wPx * 0.35, wellBot - hPx + 1, Math.max(2, wPx * 0.22), Math.max(2, hPx - 2));
        // Value above column
        richText(ctx, `${fmt(riseMm, 1)} mm`, cx, Math.max(wellTop + 6, wellBot - hPx - 8), `700 8.5px ${FONT_MONO}`, toneColor(color, dark));
        richText(ctx, label, cx, wellBot + 12, `600 8.2px ${FONT_UI}`, dark ? '#cbd5e1' : '#334155');
      };

      // Baseline 0 mm
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 12, wellBot);
      ctx.lineTo(px + pw - 12, wellBot);
      ctx.stroke();

      drawBore(px + pw * 0.30, 1.0, 'Ref. 1,0 mm²', '#38bdf8');
      drawBore(px + pw * 0.72, tubeArea, `A = ${fmt(tubeArea, 1)} mm²`, '#ef4444');

      // Bottom Thales proportion bar
      const ratY = insTop + insH + 8;
      const ratH = f.y + f.h - ratY - 12;
      drawCard(ctx, px, ratY, pw, Math.max(38, ratH), dark, {
        radius: 9,
        title: 'THALES ORANI · Δh / ΔT',
        accent: '#f59e0b'
      });
      richText(
        ctx,
        `${fmt(tempC, 0)}/100 = (${fmt(r.tempX, 1)}−${fmt(xFreeze, 0)})/${fmt(xSpan, 0)} = ${fmt(tempC / 100, 2)}`,
        px + pw * 0.5,
        ratY + Math.max(38, ratH) * 0.68,
        `700 ${clamp(pw * 0.044, 7.6, 10.2)}px ${FONT_MONO}`,
        dark ? '#fef3c7' : '#78350f',
        'center',
        'middle',
        pw - 14
      );

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.9.4.5-zengin : ★ Bimetal Termostat ve Isı Pompası (COP) Modeli
     ========================================================================= */
  {
    code: 'FİZ.9.4.5-zengin',
    outcomeCode: 'FİZ.9.4.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 9.4 Enerji — Zenginleştirme (Fen Lisesi): Termostat çalışma prensibi ve ısı pompaları (COP)',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Bimetal Termostat ve Isı Pompası (COP) Modeli',
    formula: 'COP_Carnot = T_H/(T_H − T_C) ,  Q_iç = Q_dış + W_el',
    skill: 'FBAB12 • Isıl Genleşme Anahtarı ve Isı Pompası Performans Analizi',
    outcome: 'Bimetal şeritli termostatın devreyi sıcaklığa göre açıp kapatmasını ve ısı pompasının dış ortamdan ısı taşıyarak sağladığı verim katsayısını (COP) analiz eder.',
    context: 'Isı pompaları elektrik enerjisini doğrudan ısıya çevirmek yerine, dış havadaki düşük sıcaklıklı ısıyı içeri taşır; böylece 1 kW elektrikle 3–4 kW ısı sağlayabilir.',
    guide: [
      'Bimetal şeritte üstteki pirinç (α = 19×10⁻⁶ K⁻¹), alttaki çelikten (α = 12×10⁻⁶ K⁻¹) fazla genleştiği için oda ısındıkça şerit aşağı bükülür ve ayar vidasından ayrılarak kontağı açar.',
      'Isı pompası etkinlik katsayısı COP = Q_iç / W_el > 1’dir; enerji yoktan var edilmez, evaporatörle dış ortamdan Q_dış kadar ısı çekilir.',
      'Dış hava soğudukça T_H − T_C farkı büyür, kompresör daha çok iş yapar ve COP düşer.'
    ],
    steps: [
      'Oda sıcaklığını hedef sıcaklığın (22 °C) üzerine çıkarın; bimetal şeridin aşağı bükülüp ayar vidasından ayrılarak devreyi nasıl kestiğini izleyin.',
      'Termostat ayar vidasını (T_H) değiştirip vidanın fiziksel temas yüksekliğinin nasıl kaydığını görün.',
      'Oda sıcaklığını 18 °C’ye alıp dış sıcaklığı 12 °C’den −12 °C’ye indirin; 4 bileşenli çevrimde COP ve elektrik tüketimini karşılaştırın.'
    ],
    misconception: 'COP = 3,5 değerinin enerjinin korunumuna aykırı (%350 verim) olduğunu sanmak; ısı pompası ısı üretmez, dışarıdan içeri taşır.',
    boundary: 'Gerçek çevrim etkinlik katsayısı ideal Carnot sınırının %45’i olarak modellenmiş ve [1,2; 7,5] aralığında sınırlandırılmıştır.',
    legend: [
      { color: '#f59e0b', label: 'Pirinç şerit (yüksek α)' },
      { color: '#94a3b8', label: 'Çelik şerit (düşük α)' },
      { color: '#ef4444', label: 'İçeri verilen ısı (Q_iç)' }
    ],
    controls: [
      { id: 'roomT', label: 'Oda sıcaklığı (T_oda)', min: 12, max: 30, step: 0.5, default: 18, unit: '°C' },
      { id: 'setT', label: 'Termostat ayarı (T_H)', min: 18, max: 26, step: 0.5, default: 22, unit: '°C' },
      { id: 'outT', label: 'Dış sıcaklık (T_C)', min: -15, max: 14, step: 1, default: 5, unit: '°C' },
      { id: 'qNeed', label: 'Isıtma gücü (Q_iç)', min: 1, max: 8, step: 0.5, default: 4, unit: 'kW' }
    ],
    presets: [
      { label: 'Ilıman Kış (5 °C · Aktif)', values: { roomT: 18, setT: 22, outT: 5, qNeed: 4 } },
      { label: 'Hedefe Ulaşıldı (Kapalı)', values: { roomT: 24, setT: 22, outT: 5, qNeed: 4 } },
      { label: 'Sert Ayaz (−12 °C)', values: { roomT: 17, setT: 22, outT: -12, qNeed: 6 } },
      { label: 'Bahar Akşamı (13 °C)', values: { roomT: 19, setT: 21, outT: 13, qNeed: 3 } }
    ],
    probe: {
      question: 'COP değeri 4 olan bir ısı pompası odaya 6 kW ısıl güç aktarırken dış ortamdan yaklaşık kaç kW ısı çeker?',
      options: ['1,5 kW', '2,4 kW', '4,5 kW', '6,0 kW'],
      correct: 2,
      explanation: 'Gerekli elektrik gücü W_el = Q_iç / COP = 6 / 4 = 1,5 kW’tır. Enerji korunumundan Q_dış = Q_iç − W_el = 6 − 1,5 = 4,5 kW olur.'
    },
    init(st) {
      st.roomT = st.roomT ?? 18;
      st.setT = st.setT ?? 22;
      st.outT = st.outT ?? 5;
      st.qNeed = st.qNeed ?? 4;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const roomT = clamp(st.roomT ?? 18, 12, 30);
      const setT = clamp(st.setT ?? 22, 18, 26);
      const outT = clamp(st.outT ?? 5, -15, 14);
      const qNeed = clamp(st.qNeed ?? 4, 1, 8);
      const r = solveHeatPump(roomT, setT, outT, qNeed);
      const curveFn = (tc) => solveHeatPump(roomT, setT, tc, qNeed).copReal;
      const secondaryFn = () => 1.0;
      const b = sampleBounds(curveFn, -15, 14, [0, 1, r.copReal]);
      return {
        metrics: [
          { label: 'Etkinlik (COP)', value: fmt(r.copReal, 2), unit: '' },
          { label: 'Elektrik Gücü', value: fmt(r.heatingOn ? r.powerEl : 0, 2), unit: 'kW' },
          { label: 'Dışarıdan Isı (Q_dış)', value: fmt(r.heatingOn ? r.qOutdoor : 0, 2), unit: 'kW' },
          { label: 'Elektrik Tasarrufu', value: fmt(r.savingPct, 0), unit: '%' }
        ],
        headers: ['T_oda (°C)', 'Ayar (°C)', 'Kontak', 'T_dış (°C)', 'COP', 'W_el (kW)'],
        row: [fmt(roomT, 1), fmt(setT, 1), r.heatingOn ? 'KAPALI (Çalışır)' : 'AÇIK (Bekleme)', fmt(outT, 0), fmt(r.copReal, 2), fmt(r.heatingOn ? r.powerEl : 0, 2)],
        note: r.heatingOn
          ? `Termostat devreyi kapattı: ${fmt(qNeed, 1)} kW ısı için yalnızca ${fmt(r.powerEl, 2)} kW elektrik harcanır, kalan ${fmt(r.qOutdoor, 2)} kW dış havadan taşınır.`
          : `Oda sıcaklığı (${fmt(roomT, 1)} °C) hedefin (${fmt(setT, 1)} °C) üzerinde; pirinç daha çok genleştiği için kontak açıldı.`,
        plot: {
          title: 'Dış Sıcaklığa Göre Isı Pompası COP Değeri',
          xLabel: 'Dış hava sıcaklığı T_C (°C)',
          yLabel: 'COP (Q_iç / W_el)',
          xMin: -15,
          xMax: 14,
          yMin: 0,
          yMax: Math.max(b.yMax, 4),
          curveFn,
          secondaryFn,
          seriesLabel: 'Isı pompası COP',
          secondaryLabel: 'Dirençli ısıtıcı (COP=1)',
          point: { x: outT, y: curveFn(outT), label: `COP ${fmt(r.copReal, 2)}` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const roomT = clamp(st.roomT ?? 18, 12, 30);
      const setT = clamp(st.setT ?? 22, 18, 26);
      const outT = clamp(st.outT ?? 5, -15, 14);
      const qNeed = clamp(st.qNeed ?? 4, 1, 8);
      const r = solveHeatPump(roomT, setT, outT, qNeed);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: r.heatingOn ? '#22c55e' : '#f59e0b' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#0a1220' : '#eff4f9', dark ? '#111c2f' : '#e2ebf3', dark ? '#080e19' : '#d6e3ef');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.42;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;

      // ---------- LEFT: Bimetal Thermostat Cutaway ----------
      drawCard(ctx, f.x + pad, topY, leftW, hBox, dark, {
        radius: 12,
        title: 'BİMETAL ŞERİTLİ TERMOSTAT',
        accent: r.heatingOn ? '#22c55e' : '#f59e0b'
      });
      drawStatusLED(ctx, f.x + pad + leftW - 18, topY + 14, 4.2, r.heatingOn ? '#22c55e' : '#ef4444', true, dark);

      const anchorX = f.x + pad + 32;
      const refY = topY + hBox * 0.43;
      const stripLen = clamp(leftW - 76, 86, 230);
      const pxPerDeg = clamp(hBox * 0.0085, 1.8, 3.3);
      // Physical contact screw tip tracks setT; free bimetal tip tracks roomT (stopped by screw when roomT <= setT)
      const screwTipY = refY + (setT - 22) * pxPerDeg - 7;
      const freeTipY = refY + (roomT - 22) * pxPerDeg;
      const tipY = Math.max(screwTipY + 7, freeTipY);

      // Thermostat recessed housing plate
      rrect(ctx, f.x + pad + 10, topY + 30, leftW - 20, hBox - 134, 8);
      ctx.fillStyle = dark ? 'rgba(7,14,26,0.62)' : 'rgba(241,245,249,0.78)';
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.26)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Control circuit wiring loops (anchor -> left rail, screw -> right rail -> pilot)
      const tipX = anchorX + stripLen;
      const wireColor = r.heatingOn ? '#22c55e' : (dark ? '#475569' : '#94a3b8');
      ctx.strokeStyle = wireColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(anchorX - 10, refY);
      ctx.lineTo(f.x + pad + 16, refY);
      ctx.lineTo(f.x + pad + 16, topY + 46);
      ctx.moveTo(tipX, topY + 40);
      ctx.lineTo(f.x + pad + leftW - 16, topY + 40);
      ctx.lineTo(f.x + pad + leftW - 16, topY + 62);
      ctx.stroke();

      // Threaded micrometer adjustment screw shifting vertically with setT
      const screwTop = topY + 34;
      const screwLen = Math.max(14, screwTipY - screwTop);
      drawMetalRect(ctx, tipX - 13, screwTop, 26, 9, { tone: 'brass', radius: 3 });
      drawMetalRect(ctx, tipX - 5, screwTop + 8, 10, screwLen - 7, { tone: 'brass', radius: 1.5 });
      ctx.strokeStyle = 'rgba(120,53,15,0.65)';
      ctx.lineWidth = 1;
      for (let ty = screwTop + 12; ty < screwTipY - 2; ty += 4.5) {
        ctx.beginPath();
        ctx.moveTo(tipX - 5, ty);
        ctx.lineTo(tipX + 5, ty + 1.5);
        ctx.stroke();
      }
      richText(ctx, `Ayar ${fmt(setT, 1)}°C`, tipX - 16, screwTop + 5, `700 8px ${FONT_MONO}`, toneColor('#f59e0b', dark), 'right');

      // Ceramic insulating anchor block bolted with brass pins
      drawMetalRect(ctx, anchorX - 16, refY - 22, 20, 44, { tone: dark ? 'light' : 'steel', radius: 4 });
      drawBrassPin(ctx, anchorX - 6, refY - 12, 2.8, 'brass');
      drawBrassPin(ctx, anchorX - 6, refY + 12, 2.8, 'brass');

      // Dual-layer curved bimetal cantilever (brass top + steel bottom)
      const cpx = anchorX + stripLen * 0.52;
      ctx.lineCap = 'butt';
      // Brass top layer
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(anchorX + 3, refY - 3.1);
      ctx.quadraticCurveTo(cpx, refY - 3.1, tipX, tipY - 3.1);
      ctx.stroke();
      // Steel bottom layer
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(anchorX + 3, refY + 3.1);
      ctx.quadraticCurveTo(cpx, refY + 3.1, tipX, tipY + 3.1);
      ctx.stroke();
      // Bonded weld seam
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(anchorX + 3, refY);
      ctx.quadraticCurveTo(cpx, refY, tipX, tipY);
      ctx.stroke();

      // Contact pads + warm electric glow when closed
      if (r.heatingOn) {
        const pulse = 0.45 + 0.25 * Math.sin(t * 9);
        ctx.fillStyle = rgbaFromHex('#22c55e', pulse);
        ctx.beginPath();
        ctx.arc(tipX, screwTipY + 1.5, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBrassPin(ctx, tipX, screwTipY, 4.3, r.heatingOn ? 'emerald' : 'red');
      drawBrassPin(ctx, tipX, tipY - 6, 3.6, 'brass');

      // Thermal expansion labels
      richText(ctx, 'Üst: Pirinç (α = 19×10⁻⁶ K⁻¹)', anchorX + 6, refY - 32, `600 ${compact ? 7.6 : 8.6}px ${FONT_UI}`, toneColor('#f59e0b', dark), 'left');
      richText(ctx, 'Alt: Çelik (α = 12×10⁻⁶ K⁻¹)', anchorX + 6, refY + 46, `600 ${compact ? 7.6 : 8.6}px ${FONT_UI}`, dark ? '#cbd5e1' : '#334155', 'left');

      // Status pill + digital temperature meter
      const mH = compact ? 46 : 54;
      drawPill(
        ctx,
        f.x + pad + leftW * 0.5,
        topY + hBox - mH - 26,
        r.heatingOn ? 'KONTAK KAPALI → POMPA AKTİF' : 'KONTAK AÇIK → BEKLEME',
        r.heatingOn ? '#22c55e' : '#f59e0b',
        dark,
        { fontSize: compact ? 8.4 : 9.4, height: 22, dot: true }
      );
      drawDigitalMeter(ctx, f.x + pad + 10, topY + hBox - mH - 10, leftW - 20, mH, {
        title: 'ODA / HEDEF SICAKLIK',
        value: `${fmt(roomT, 1)} °C`,
        unit: `/ ${fmt(setT, 1)} °C`,
        accent: r.heatingOn ? '#38bdf8' : '#ef4444',
        dark
      });

      // ---------- RIGHT: 4-Component Heat Pump Cycle Across Insulated Wall ----------
      const rx = f.x + pad * 2 + leftW;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: 'ISI POMPASI ÇEVRİMİ (Q_iç = Q_dış + W_el)',
        accent: '#ef4444'
      });

      const cycX = rx + 12;
      const cycY = topY + 32;
      const cycW = rightW - 24;
      const cycH = hBox - mH - 52;
      const wallX = cycX + cycW * 0.5;
      const wallW = 12;

      // Outdoor cold side & Indoor warm side split by insulated house wall
      ctx.save();
      rrect(ctx, cycX, cycY, cycW, cycH, 9);
      ctx.clip();
      ctx.fillStyle = dark ? 'rgba(14,165,233,0.12)' : 'rgba(186,230,253,0.48)';
      ctx.fillRect(cycX, cycY, wallX - cycX, cycH);
      ctx.fillStyle = dark ? 'rgba(239,68,68,0.12)' : 'rgba(254,226,226,0.52)';
      ctx.fillRect(wallX, cycY, cycX + cycW - wallX, cycH);
      // Insulated cutaway wall
      ctx.fillStyle = dark ? '#334155' : '#94a3b8';
      ctx.fillRect(wallX - wallW * 0.5, cycY, wallW, cycH);
      ctx.strokeStyle = dark ? '#f59e0b' : '#b45309';
      ctx.lineWidth = 1.1;
      for (let wy = cycY + 6; wy < cycY + cycH; wy += 12) {
        ctx.beginPath();
        ctx.moveTo(wallX - wallW * 0.4, wy);
        ctx.lineTo(wallX + wallW * 0.4, wy + 6);
        ctx.lineTo(wallX - wallW * 0.4, wy + 12);
        ctx.stroke();
      }
      ctx.restore();

      richText(ctx, `DIŞ HAVA · ${fmt(outT, 0)} °C`, cycX + cycW * 0.24, cycY + 13, `700 8.8px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      richText(ctx, `İÇ MEKÂN · ${fmt(roomT, 1)} °C`, cycX + cycW * 0.76, cycY + 13, `700 8.8px ${FONT_MONO}`, toneColor('#ef4444', dark));

      // Refrigerant loop rectangle coordinates
      const loopL = cycX + cycW * 0.21;
      const loopR = cycX + cycW * 0.79;
      const loopT = cycY + cycH * 0.30;
      const loopB = cycY + cycH * 0.74;
      const loopMY = (loopT + loopB) * 0.5;

      // Top high-pressure liquid return pipe (condenser -> expansion valve -> evaporator)
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(loopR, loopT);
      ctx.lineTo(wallX, loopT);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(wallX, loopT);
      ctx.lineTo(loopL, loopT);
      ctx.stroke();
      // Bottom low-P vapor to compressor, hot high-P gas to condenser
      ctx.strokeStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(loopL, loopB);
      ctx.lineTo(wallX, loopB);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(wallX, loopB);
      ctx.lineTo(loopR, loopB);
      ctx.stroke();

      // Finned vertical heat-exchanger coil helper (Evaporator left, Condenser right)
      const drawCoil = (cx, color, title) => {
        const cw = 26;
        const ch = loopB - loopT;
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.86)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        rrect(ctx, cx - cw * 0.5, loopT - 4, cw, ch + 8, 5);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        const turns = 5;
        ctx.moveTo(cx, loopT);
        for (let i = 0; i < turns; i++) {
          const y1 = loopT + ((ch) * (i + 0.25)) / turns;
          const y2 = loopT + ((ch) * (i + 0.75)) / turns;
          ctx.lineTo(cx - 8, y1);
          ctx.lineTo(cx + 8, y2);
        }
        ctx.lineTo(cx, loopB);
        ctx.stroke();
        richText(ctx, title, cx, loopT - 13, `700 8px ${FONT_UI}`, toneColor(color, dark));
      };
      drawCoil(loopL, '#38bdf8', 'EVAPORATÖR');
      drawCoil(loopR, '#ef4444', 'KONDENSER');

      // Top center: Expansion Valve (bowtie brass throttle)
      const vx = wallX;
      const vy = loopT;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(vx - 14, vy - 8);
      ctx.lineTo(vx - 14, vy + 8);
      ctx.lineTo(vx + 14, vy - 8);
      ctx.lineTo(vx + 14, vy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      richText(ctx, 'Genleşme Vanası', vx, vy - 15, `700 7.6px ${FONT_UI}`, toneColor('#f59e0b', dark));

      // Bottom center: Compressor with rotating impeller blades
      const compR = clamp(Math.min(cycW, cycH) * 0.115, 16, 25);
      const compY = loopB;
      ctx.fillStyle = dark ? '#0f172a' : '#ffffff';
      ctx.strokeStyle = r.heatingOn ? '#22c55e' : '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(wallX, compY, compR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(wallX, compY);
      ctx.rotate(r.heatingOn ? t * 4.8 : 0.4);
      ctx.strokeStyle = r.heatingOn ? '#22c55e' : '#64748b';
      ctx.lineWidth = 2.2;
      for (let b = 0; b < 3; b++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(compR * 0.68, 0);
        ctx.stroke();
      }
      ctx.restore();
      drawBrassPin(ctx, wallX, compY, 3.2, 'brass');
      richText(ctx, 'Kompresör', wallX, compY - compR - 8, `700 7.6px ${FONT_UI}`, dark ? '#e2e8f0' : '#0f172a');

      // Animated phase-change refrigerant beads traveling CCW (evap down -> comp right -> cond up -> valve left)
      if (r.heatingOn) {
        const p = (t * 0.85) % 1;
        const drawBead = (x, y, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, y, 3.3, 0, Math.PI * 2);
          ctx.fill();
        };
        drawBead(loopL + (wallX - compR - loopL) * p, loopB, '#7dd3fc');
        drawBead(wallX + compR + (loopR - wallX - compR) * p, loopB, '#fca5a5');
        drawBead(loopR - (loopR - wallX - 14) * p, loopT, '#fde68a');
        drawBead(wallX - 14 - (wallX - 14 - loopL) * p, loopT, '#bae6fd');
      }

      // Proportional Sankey-style energy flow arrows (Q_dış, Q_iç, W_el)
      const qOutW = clamp(2.4 + r.qOutdoor * 0.65, 2.5, 6.2);
      const qInW = clamp(2.8 + qNeed * 0.65, 3.0, 7.6);
      drawArrowPx(ctx, cycX + 6, loopMY, loopL - 16, loopMY, '#38bdf8', qOutW, 7.5);
      drawArrowPx(ctx, loopR + 16, loopMY, cycX + cycW - 6, loopMY, '#ef4444', qInW, 8.2);
      drawArrowPx(ctx, wallX, cycY + cycH - 4, wallX, compY + compR + 3, '#f59e0b', 3.2, 6.5);

      richText(ctx, `Q_dış`, (cycX + loopL - 10) * 0.5, loopMY - 14, `700 8.5px ${FONT_UI}`, toneColor('#38bdf8', dark));
      richText(ctx, `${fmt(r.qOutdoor, 1)} kW`, (cycX + loopL - 10) * 0.5, loopMY + 14, `700 8.2px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      richText(ctx, `Q_iç`, (loopR + 10 + cycX + cycW) * 0.5, loopMY - 14, `700 8.5px ${FONT_UI}`, toneColor('#ef4444', dark));
      richText(ctx, `${fmt(qNeed, 1)} kW`, (loopR + 10 + cycX + cycW) * 0.5, loopMY + 14, `700 8.2px ${FONT_MONO}`, toneColor('#ef4444', dark));
      richText(ctx, `W_el = ${fmt(r.powerEl, 2)} kW`, wallX + 10, cycY + cycH - 11, `700 8px ${FONT_MONO}`, toneColor('#f59e0b', dark), 'left');

      // Live COP pill centered in cycle
      drawPill(ctx, wallX, loopMY, `COP = ${fmt(r.copReal, 2)}`, r.heatingOn ? '#22c55e' : '#64748b', dark, { fontSize: 9.4, height: 21, mono: true });

      // Bottom telemetry cards
      const barY = topY + hBox - mH - 10;
      const halfM = (rightW - 30) * 0.5;
      drawDigitalMeter(ctx, rx + 10, barY, halfM, mH, {
        title: 'CARNOT ÜST SINIRI',
        value: fmt(r.copCarnot, 1),
        unit: 'T_H/ΔT',
        accent: '#a78bfa',
        dark
      });
      drawDigitalMeter(ctx, rx + 20 + halfM, barY, halfM, mH, {
        title: 'SOBAYA GÖRE TASARRUF',
        value: `%${fmt(r.savingPct, 0)}`,
        unit: 'elektrik',
        accent: '#22c55e',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
