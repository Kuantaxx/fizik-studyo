import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 9. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.9.2.6-zengin : ★ Sürat Göstergesinden Hız Göstergesine (Pusula + GPS)
 *  - FİZ.9.3.7-zengin : ★ Motorsuz Model Uçak (Planör) ve Süzülme Menzili
 *  - FİZ.9.4.2-zengin : Özel Termometre Tasarımı ve Ölçeklendirme (°X – °C – K)
 *  - FİZ.9.4.5-zengin : ★ Bimetal Termostat ve Isı Pompası (COP) Modeli
 */
import { CONST, clamp, fmt, solveHeatPump, heatPumpState } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import {
  DEG,
  drawAtmosphere,
  drawBrassPin,
  drawContactShadow,
  drawGlassSlab,
  drawMetalRect,
  drawShadedSphere,
  drawStatusLED,
  drawStudioBoard,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';
import { drawInstrumentPill } from './g9_visual_kit.js';

const G = CONST.g;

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
  const dispKm = Math.abs(turnDeg) === 180 ? 0 : Math.hypot(x2, y2);
  const avgVelKmh = tH > 1e-6 ? dispKm / tH : 0;
  const dispAzimuth = dispKm > 0 ? ((Math.atan2(x2, y2) / DEG) + 360) % 360 : null;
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
    dispLabel: dispAzimuth === null ? 'yön tanımsız' : compassLabel(dispAzimuth)
  };
}

/* ---------- 2. Glider (Bernoulli L/D & glide range) ---------- */
// Display seconds for the two compressed demonstrations, independent of model time.
export const ROUTE_SECONDS = 6.4;
export const GLIDE_SECONDS = 4.6;

export function solveGlider(heightM, aoaDeg, aspectRatio, cd0) {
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
    title: 'Sürat Göstergesinden Hız Göstergesine',
    formula: 'v_sürat = Alınan Yol / t  |  |v⃗_ort| = |Δx⃗| / t',
    skill: 'FBAB12 • Skaler Sürati Yön Sensörüyle Vektörel Hıza Dönüştürme',
    outcome: 'Araçlardaki sürat göstergesini pusula ve GPS konum modülüyle birleştirerek anlık ve ortalama hız vektörünü belirler.',
    context: 'Otomobil panelindeki ibre yalnızca gidilen yolun zamanla oranını (sürati) gösterir. Yön bilgisi eklendiğinde vektörel hız ölçülür.',
    guide: [
      'Geleneksel sürat göstergesi skalerdir; araç kuzeye de güneye de gitse yalnızca büyüklüğü (ör. 90 km/h) okur.',
      'Pusula azimut açısı (0° = K, 90° = D, 180° = G, 270° = B) eklendiğinde anlık hız bileşenleri (v_D, v_K) elde edilir.',
      'Yolculuğun ikinci yarısında araç Δθ kadar döndüğünde ortalama sürat sabit kalır; ancak ortalama hız büyüklüğü |v⃗_ort| = v·|cos(Δθ/2)| kadar azalır.'
    ],
    steps: [
      'Tahmin Et: Düz rotada ortalama sürat ve ortalama hız büyüklüğü için hangi değerleri beklersin?',
      'Gözle: Sapma açısını 90° yapın ve GPS haritasında 2 bacaklı rota ile doğrudan yer değiştirme vektörünü karşılaştırın.',
      'Açıkla: Sapma açısını 180° seç. Dönüşten sonra yol ile yer değiştirmeyi ve iki ortalamayı karşılaştır.'
    ],
    misconception: 'Sabit 90 km/h gösteren bir otomobil viraj döndüğünde veya geri geldiğinde ortalama hızının da 90 km/h kaldığını sanmak.',
    boundary: 'Dönüşün yolculuğun tam ortasında anlık gerçekleştiği ve aracın sabit süratle yatay düzlemde hareket ettiği ideal modeldir.',
    legend: [
      { color: '#38bdf8', label: 'Alınan yol (d)' },
      { color: '#22c55e', label: 'Yer değiştirme (Δr⃗)' },
      { color: '#f59e0b', label: 'Anlık hız oku (v⃗)' }
    ],
    controls: [
      { id: 'speed', label: 'Sürat', min: 20, max: 180, step: 5, default: 90, unit: 'km/h' },
      { id: 'heading', label: 'İlk yön', min: 0, max: 360, step: 5, default: 35, unit: '°' },
      { id: 'turnAngle', label: 'Yol ortası dönüş', min: -180, max: 180, step: 15, default: 90, unit: '°' },
      { id: 'tripMin', label: 'Toplam süre', min: 10, max: 60, step: 5, default: 20, unit: 'dk' }
    ],
    presets: [
      { label: 'Doğrusal Yol', values: { speed: 90, heading: 90, turnAngle: 0, tripMin: 20 } },
      { label: 'Dik Dönüş', values: { speed: 90, heading: 0, turnAngle: 90, tripMin: 20 } },
      { label: 'U-Dönüşü', values: { speed: 100, heading: 45, turnAngle: 180, tripMin: 30 } },
      { label: 'Geniş Viraj', values: { speed: 120, heading: 30, turnAngle: 120, tripMin: 15 } }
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
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st) {
      st.finished = st.t >= ROUTE_SECONDS;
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
      const phase = clamp((st.t || 0) / ROUTE_SECONDS, 0, 1);
      const onLeg1 = phase < 0.5;
      const leg2Heading = ((heading + turnAngle) % 360 + 360) % 360;
      const curHeading = onLeg1 ? heading : leg2Heading;

      // Open-stage LabCanvas2D: Right side = GPS route plane, Left side = Analog Speedometer + Compass
      lab.setView(0, 0, 16, 'km', 9.2);
      lab.drawStudioBay({ mode: 'mechanics' });

      // Unified automotive cockpit cluster bezel (left) & beveled GPS radar display frame (right)
      const cockTL = lab.toScreen(-7.05, 3.10);
      const cockBR = lab.toScreen(-2.15, -4.55);
      drawStudioBoard(ctx, cockTL.x, cockTL.y, cockBR.x - cockTL.x, cockBR.y - cockTL.y, dark, {
        radius: 16, accent: PALETTE.amber, gridStep: 0, bolts: true, bezel: 5
      });
      drawStatusLED(ctx, cockBR.x - 22, cockTL.y + 18, 3.2, PALETTE.emerald, true, dark);
      const gpsTL = lab.toScreen(-1.35, 3.62);
      const gpsBR = lab.toScreen(7.05, -4.25);
      drawStudioBoard(ctx, gpsTL.x, gpsTL.y, gpsBR.x - gpsTL.x, gpsBR.y - gpsTL.y, dark, {
        radius: 14, accent: PALETTE.cyan, gridStep: 26, bolts: true, bezel: 5,
        topTint: dark ? '#0a192b' : '#f0f9ff', botTint: dark ? '#06101e' : '#e0f2fe'
      });
      // Concentric GPS radar range rings centered inside right panel
      const gpsMid = { x: (gpsTL.x + gpsBR.x) * 0.5, y: (gpsTL.y + gpsBR.y) * 0.5 };
      const gpsMaxR = Math.min(gpsBR.x - gpsTL.x, gpsBR.y - gpsTL.y) * 0.44;
      ctx.save();
      rrect(ctx, gpsTL.x + 6, gpsTL.y + 6, gpsBR.x - gpsTL.x - 12, gpsBR.y - gpsTL.y - 12, 10);
      ctx.clip();
      ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.14)';
      ctx.lineWidth = 1;
      for (let ri = 1; ri <= 3; ri++) {
        ctx.setLineDash(ri === 3 ? [] : [4, 5]);
        ctx.beginPath();
        ctx.arc(gpsMid.x, gpsMid.y, (gpsMaxR * ri) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // Soft rotating radar sweep wedge
      const sweepA = (st.t || 0) * 0.85;
      const sg = ctx.createRadialGradient(gpsMid.x, gpsMid.y, 4, gpsMid.x, gpsMid.y, gpsMaxR);
      sg.addColorStop(0, rgbaFromHex(PALETTE.emerald, dark ? 0.14 : 0.08));
      sg.addColorStop(1, rgbaFromHex(PALETTE.emerald, 0));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(gpsMid.x, gpsMid.y);
      ctx.arc(gpsMid.x, gpsMid.y, gpsMaxR, sweepA - 0.42, sweepA);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Left instrument cluster: Speedometer (fixed bipolar = false!)
      lab.drawAnalogGauge(-4.6, 0.35, 1.85, speed, 200, 'SÜRAT', 'km/h', PALETTE.amber, false);

      // Engraved brass-rimmed 360° compass rose with 16-point medallion, tapered needle & glass glint
      const compPos = lab.toScreen(-4.6, -2.75);
      const cR = clamp(lab.scale * 1.02, 26, 44);
      ctx.save();
      drawContactShadow(ctx, compPos.x, compPos.y + 4, cR * 1.06, cR * 0.92, dark ? 0.45 : 0.18);
      const bezelG = ctx.createLinearGradient(compPos.x - cR, compPos.y - cR, compPos.x + cR, compPos.y + cR);
      bezelG.addColorStop(0, '#fef3c7');
      bezelG.addColorStop(0.45, '#d97706');
      bezelG.addColorStop(1, '#78350f');
      ctx.fillStyle = bezelG;
      ctx.beginPath();
      ctx.arc(compPos.x, compPos.y, cR + 4.5, 0, Math.PI * 2);
      ctx.fill();
      const dialG = ctx.createRadialGradient(compPos.x, compPos.y - cR * 0.25, 3, compPos.x, compPos.y, cR);
      if (dark) {
        dialG.addColorStop(0, '#16253b');
        dialG.addColorStop(1, '#070e1a');
      } else {
        dialG.addColorStop(0, '#ffffff');
        dialG.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = dialG;
      ctx.beginPath();
      ctx.arc(compPos.x, compPos.y, cR, 0, Math.PI * 2);
      ctx.fill();
      // 15° / 45° perimeter degree graduation ticks
      for (let d = 0; d < 360; d += 15) {
        const a = (d - 90) * DEG;
        const card = d % 90 === 0;
        const inter = d % 45 === 0;
        const rIn = cR - (card ? 6.5 : inter ? 5.0 : 3.2);
        ctx.strokeStyle = card ? (d === 0 ? PALETTE.red : PALETTE.amber) : (dark ? 'rgba(148,163,184,0.45)' : 'rgba(51,65,85,0.45)');
        ctx.lineWidth = card ? 1.8 : inter ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(compPos.x + Math.cos(a) * rIn, compPos.y + Math.sin(a) * rIn);
        ctx.lineTo(compPos.x + Math.cos(a) * (cR - 1.2), compPos.y + Math.sin(a) * (cR - 1.2));
        ctx.stroke();
      }
      // Subtle 8-point inner star rose medallion
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI * 0.25;
        const len = k % 2 === 0 ? cR * 0.46 : cR * 0.30;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(56, 189, 248, 0.20)' : 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(compPos.x + Math.cos(a) * len, compPos.y + Math.sin(a) * len);
        ctx.lineTo(compPos.x + Math.cos(a + 0.32) * 5, compPos.y + Math.sin(a + 0.32) * 5);
        ctx.lineTo(compPos.x + Math.cos(a - 0.32) * 5, compPos.y + Math.sin(a - 0.32) * 5);
        ctx.closePath();
        ctx.fill();
      }
      // Tapered two-tone red/cyan magnetic needle & ruby center jewel
      const hRad = (curHeading - 90) * DEG;
      const perpX = -Math.sin(hRad) * 4.2;
      const perpY = Math.cos(hRad) * 4.2;
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(compPos.x + Math.cos(hRad) * cR * 0.76, compPos.y + Math.sin(hRad) * cR * 0.76);
      ctx.lineTo(compPos.x + perpX, compPos.y + perpY);
      ctx.lineTo(compPos.x - perpX, compPos.y - perpY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.moveTo(compPos.x - Math.cos(hRad) * cR * 0.52, compPos.y - Math.sin(hRad) * cR * 0.52);
      ctx.lineTo(compPos.x + perpX * 0.85, compPos.y + perpY * 0.85);
      ctx.lineTo(compPos.x - perpX * 0.85, compPos.y - perpY * 0.85);
      ctx.closePath();
      ctx.fill();
      drawShadedSphere(ctx, compPos.x, compPos.y, 4.2, '#f59e0b', { glow: 0.3 });
      // Explicit ctx.fillStyle before drawRichText (fixes ignored opts.color bug!)
      ctx.fillStyle = PALETTE.red;
      drawRichText(ctx, 'K', compPos.x, compPos.y - cR + 11, 8.8, '800', 'center');
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      drawRichText(ctx, 'G', compPos.x, compPos.y + cR - 11, 8.5, '700', 'center');
      drawRichText(ctx, 'D', compPos.x + cR - 11, compPos.y, 8.5, '700', 'center');
      drawRichText(ctx, 'B', compPos.x - cR + 11, compPos.y, 8.5, '700', 'center');
      // Curved top-left glass reflection crescent
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.beginPath();
      ctx.arc(compPos.x - cR * 0.16, compPos.y - cR * 0.22, cR * 0.68, Math.PI * 1.05, Math.PI * 1.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      lab.queueLabel(`Pusula: ${fmt(curHeading, 0)}° (${onLeg1 ? '1. Etap' : '2. Etap'})`, -4.6, -4.15, {
        color: PALETTE.cyan,
        size: 11,
        bold: true
      });

      // Right open GPS coordinate stage centered at (2.8, 0)
      const mapCx = 2.8;
      const mapCy = 0.0;
      const xs = [0, r.x1, r.x2];
      const ys = [0, r.y1, r.y2];
      // Sabit süratte ölçeği koru, daha uzun yolculuk haritada da uzasın.
      const mapKm = Math.ceil(speed / 30) * 30;
      const mapScale = 6.2 / mapKm;
      const midKx = (Math.min(...xs) + Math.max(...xs)) * 0.5;
      const midKy = (Math.min(...ys) + Math.max(...ys)) * 0.5;
      const toW = (kx, ky) => ({
        x: mapCx + (kx - midKx) * mapScale,
        y: mapCy + (ky - midKy) * mapScale
      });

      const w0 = toW(0, 0);
      const w1 = toW(r.x1, r.y1);
      const w2 = toW(r.x2, r.y2);

      const scaleStart = lab.toScreen(-0.6, -3.8);
      const scaleEnd = lab.toScreen(-0.6 + mapScale * (mapKm / 6), -3.8);
      ctx.save();
      ctx.fillStyle = dark ? '#cbd5e1' : '#475569';
      ctx.fillRect(scaleStart.x, scaleStart.y, scaleEnd.x - scaleStart.x, 2);
      drawRichText(ctx, `${mapKm / 6} km`, scaleEnd.x + 5, scaleEnd.y, 10, '600', 'left');
      ctx.restore();

      // Subtle compass crosshairs at start point A
      const p0 = lab.toScreen(w0.x, w0.y);
      const p1 = lab.toScreen(w1.x, w1.y);
      const p2 = lab.toScreen(w2.x, w2.y);

      // Sağ GPS sahası üzerinde şehir blokları & sokak koordinat dokusu
      {
        const gL = lab.toScreen(-1.1, 4.1);
        const gR = lab.toScreen(6.9, -4.1);
        ctx.save();
        ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 118, 110, 0.08)';
        ctx.lineWidth = 1;
        for (let k = 0; k <= 6; k++) {
          const xk = gL.x + (gR.x - gL.x) * (k / 6);
          const yk = gL.y + (gR.y - gL.y) * (k / 6);
          ctx.beginPath(); ctx.moveTo(xk, gL.y); ctx.lineTo(xk, gR.y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(gL.x, yk); ctx.lineTo(gR.x, yk); ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x - 45, p0.y);
      ctx.lineTo(p0.x + 45, p0.y);
      ctx.moveTo(p0.x, p0.y - 45);
      ctx.lineTo(p0.x, p0.y + 45);
      ctx.stroke();
      ctx.restore();

      // Path taken (dashed blue line)
      ctx.save();
      ctx.setLineDash([8, 5]);
      ctx.strokeStyle = PALETTE.blue;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // Turn angle arc at waypoint B
      if (Math.abs(turnAngle) >= 5 && Math.hypot(w1.x - w0.x, w1.y - w0.y) > 0.4) {
        const a1 = (90 - heading) * DEG;
        const a2 = (90 - (heading + turnAngle)) * DEG;
        lab.drawAngleArc(w1.x, w1.y, 0.85, Math.min(a1, a2), Math.max(a1, a2), `Δθ=${fmt(turnAngle, 0)}°`, PALETTE.amber);
      }

      // Displacement vector Δr⃗
      const dispW = Math.hypot(w2.x - w0.x, w2.y - w0.y);
      if (dispW > 0.15) {
        lab.drawVector(w0.x, w0.y, w2.x - w0.x, w2.y - w0.y, {
          color: PALETTE.emerald,
          label: `|Δr⃗| = ${fmt(r.dispKm, 1)} km`,
          width: 3.4
        });
      }

      // Waypoint pins
      drawBrassPin(ctx, p0.x, p0.y, 5, 'cyan');
      drawBrassPin(ctx, p1.x, p1.y, 4.5, 'brass');
      drawBrassPin(ctx, p2.x, p2.y, 5, 'emerald');
      lab.queueLabel('A (Başlangıç)', w0.x, w0.y - 0.38, { color: PALETTE.cyan, plain: true, size: 10.5 });
      lab.queueLabel('B (Dönüş)', w1.x, w1.y + 0.38, { color: PALETTE.amber, plain: true, size: 10.5 });
      if (dispW > 0.4) {
        lab.queueLabel('C (Varış)', w2.x, w2.y - 0.38, { color: PALETTE.emerald, plain: true, size: 10.5 });
      }

      // Animated vehicle on the route + instantaneous velocity vector
      const carW = onLeg1
        ? { x: w0.x + (w1.x - w0.x) * (phase * 2), y: w0.y + (w1.y - w0.y) * (phase * 2) }
        : { x: w1.x + (w2.x - w1.x) * ((phase - 0.5) * 2), y: w1.y + (w2.y - w1.y) * ((phase - 0.5) * 2) };
      const carPx = lab.toScreen(carW.x, carW.y);
      const carMathAng = (90 - curHeading) * DEG;
      const vLenW = clamp(0.8 + speed / 110, 0.9, 2.2);
      lab.drawVector(carW.x, carW.y, Math.cos(carMathAng) * vLenW, Math.sin(carMathAng) * vLenW, {
        color: PALETTE.amber,
        label: `|v⃗| = ${fmt(speed, 0)} km/h`,
        width: 2.8
      });
      const compDrawn = drawSimSprite(ctx, 'car_topdown', carPx.x, carPx.y, 42, {
        maxH: 24,
        angle: -carMathAng,
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 2
      });
      if (!compDrawn) {
        lab.drawCarPx(carPx.x, carPx.y, 34, 18, {
          view: 'top',
          color: PALETTE.amber,
          angleRad: -carMathAng,
          headlights: true,
          beamLen: 26
        });
      }

      // Interactive handle on waypoint B direction
      lab.registerHandle('heading_drag', w1.x, w1.y, (nx, ny) => {
        const ang = (Math.atan2(nx - w0.x, ny - w0.y) / DEG + 360) % 360;
        st.heading = Math.round(ang / 5) * 5;
      }, { color: PALETTE.amber, radius: 11, hint: 'İlk yönü (θ₁) sürükleyerek değiştir' });

      lab.queueLabel(`Ortalama hızın büyüklüğü = ${fmt(r.avgVelKmh, 1)} km/h  |  Alınan Yol = ${fmt(r.totalDistKm, 1)} km`, mapCx, 4.05, {
        color: PALETTE.emerald,
        size: 11.5,
        bold: true
      });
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
    title: 'Planör ve Süzülme Menzili',
    formula: 'Süzülme Oranı = L / D  |  Menzil = h · (L / D)',
    skill: 'FBAB12 • Bernoulli Kaldırma–Sürükleme Oranını (L/D) Eniyileme',
    outcome: 'Motorsuz model uçakta hücum açısı, kanat açıklık oranı ve sürükleme katsayısının süzülme menziline etkisini inceler.',
    context: 'Kanat üstünden hızlanan hava Bernoulli ilkesine göre daha düşük basınç oluşturur. En uzun menzil, en büyük kaldırmada değil en yüksek L/D oranında yakalanır.',
    guide: [
      'Kararlı süzülmede kaldırma kuvveti F_L = mg·cosγ uçuş doğrultusuna DİK, sürükleme F_D = mg·sinγ ise hıza TERS paraleldir; üç kuvvet dengededir (F⃗_L + F⃗_D + m⃗g = 0).',
      'Kaldırma katsayısı (C_L) arttıkça kanat ucu girdaplarından doğan indüklenmiş sürükleme (C_L² / πeAR) karesel artar; yüksek açıklık oranı (AR) bunu küçültür.',
      'Menzil R = h · (L/D) olduğundan, bırakma yüksekliğini iki katına çıkarmak aynı kanat ayarında menzili iki katına çıkarır.'
    ],
    steps: [
      'Tahmin Et: Planörde hücum açısını sürekli artırmak süzülme menzilini hep artırır mı, yoksa belirli bir açıdan sonra menzil düşer mi?',
      'Gözle: Kanat açıklık oranını (AR) 4’ten 16’ya çıkarın ve süzülme açısının (γ) nasıl yataylaştığını gözlemleyin.',
      'Açıkla: Hız ve kuvvet oklarının yönlerini karşılaştır. Dengede uçuşu gösteren bir kuvvet diyagramı çiz.'
    ],
    misconception: 'Hücum açısını sürekli büyütmenin kaldırmayı artırdığı için planörü her zaman daha uzağa götüreceğini veya kaldırmanın her zaman tam düşey yukarı olduğunu düşünmek.',
    boundary: 'Durgun havada, motor kuvveti olmadan kararlı süzülüş modellenir.',
    legend: [
      { color: '#22c55e', label: 'Kaldırma kuvveti' },
      { color: '#ef4444', label: 'Sürükleme kuvveti' },
      { color: '#38bdf8', label: 'Süzülme yörüngesi' }
    ],
    controls: [
      { id: 'height', label: 'Bırakma yüksekliği', min: 2, max: 30, step: 1, default: 12, unit: 'm' },
      { id: 'aoa', label: 'Hücum açısı', min: 0, max: 14, step: 0.5, default: 6, unit: '°' },
      { id: 'aspectRatio', label: 'Açıklık oranı', min: 4, max: 16, step: 1, default: 10, unit: '' },
      { id: 'cd0', label: 'Parazit sürükleme', min: 0.015, max: 0.06, step: 0.005, default: 0.025, unit: '' },
      {
        id: 'model',
        label: 'Hava Aracı',
        type: 'select',
        default: 'auto',
        options: [
          { value: 'auto', label: 'Otomatik' },
          { value: 'paper_plane', label: 'Kâğıt Uçak' },
          { value: 'balsa_glider', label: 'Balsa Planör' },
          { value: 'glider', label: 'Yarışma Planörü' }
        ]
      }
    ],
    presets: [
      { label: 'Kâğıt Uçak', values: { height: 10, aoa: 7, aspectRatio: 4, cd0: 0.045, model: 'paper_plane' } },
      { label: 'Dengeli Balsa Planör', values: { height: 12, aoa: 6, aspectRatio: 10, cd0: 0.025, model: 'balsa_glider' } },
      { label: 'Yarışma Planörü', values: { height: 20, aoa: 5, aspectRatio: 16, cd0: 0.015, model: 'glider' } },
      { label: 'Yüksek Açı', values: { height: 12, aoa: 13.5, aspectRatio: 8, cd0: 0.03, model: 'balsa_glider' } }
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
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st) {
      st.finished = st.t >= GLIDE_SECONDS;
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
        rangeM: r.rangeM,
        metrics: [
          { label: 'Süzülme Menzili', value: fmt(r.rangeM, 1), unit: 'm' },
          { label: 'Süzülme Oranı (L/D)', value: fmt(r.ld, 1), unit: '' },
          { label: 'Süzülme Açısı (γ)', value: fmt(r.glideDeg, 1), unit: '°' },
          { label: 'Hava Süresi', value: fmt(r.flightS, 1), unit: 's' }
        ],
        headers: ['h (m)', 'α (°)', 'AR', 'C_L', 'C_D', 'L/D', 'Menzil (m)'],
        row: [fmt(h, 0), fmt(aoa, 1), fmt(ar, 0), fmt(r.cl, 2), fmt(r.cd, 3), fmt(r.ld, 1), fmt(r.rangeM, 1)],
        note: `Süzülme ${fmt(r.vCruise, 1)} m/s · Çöküş ${fmt(r.vSink, 2)} m/s · Kaldırma ${fmt(r.liftN, 2)} N · Sürükleme ${fmt(r.dragN, 2)} N · Ağırlık ${fmt(r.weightN, 2)} N`,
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

      // Outdoor gliding field with layered atmospheric sky, sunlit clouds, mountain ridges & runway
      lab.setView(0, 3.2, 16, 'm', 9.0);
      lab.drawStudioBay({ mode: 'fluid' });
      const skyTL = lab.toScreen(-8.6, 7.6);
      const skyBR = lab.toScreen(8.6, 0);
      const skyW = skyBR.x - skyTL.x;
      const skyH = skyBR.y - skyTL.y;
      ctx.save();
      rrect(ctx, skyTL.x, skyTL.y, skyW, skyH + 6, 12);
      ctx.clip();
      drawAtmosphere(
        ctx, skyTL.x, skyTL.y, skyW, skyH + 6,
        dark ? '#071326' : '#0284c7',
        dark ? '#112a46' : '#7dd3fc',
        dark ? '#1e3a5f' : '#e0f2fe',
        0.58
      );
      studioArt.landscape(ctx, skyTL.x, skyTL.y, skyW, skyH + 6, dark, 0.42);
      // Soft sun / horizon glow dome
      const sunX = skyTL.x + skyW * 0.20, sunY = skyTL.y + skyH * 0.26;
      const sunG = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, skyH * 0.42);
      sunG.addColorStop(0, dark ? 'rgba(253, 230, 138, 0.34)' : 'rgba(255, 251, 235, 0.92)');
      sunG.addColorStop(0.35, dark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(254, 240, 138, 0.40)');
      sunG.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(sunX, sunY, skyH * 0.42, 0, Math.PI * 2);
      ctx.fill();
      // Gently drifting layered cumulus clouds
      for (let c = 0; c < 4; c++) {
        const cw = 52 + (c % 2) * 26;
        const cx = skyTL.x + (((c * 0.28 * skyW) + t * (5 + c * 1.4)) % (skyW + cw * 2)) - cw;
        const cy = skyTL.y + skyH * (0.18 + (c % 3) * 0.14);
        ctx.fillStyle = dark ? 'rgba(203, 213, 225, 0.08)' : 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw * 0.56, 11, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - cw * 0.24, cy + 3, cw * 0.34, 8.5, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + cw * 0.26, cy + 2, cw * 0.38, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Distant double-layered mountain ridge silhouettes
      const drawRidge = (peaks, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(skyTL.x, skyBR.y + 4);
        for (const [fx, fy] of peaks) ctx.lineTo(skyTL.x + fx * skyW, skyBR.y - fy * skyH);
        ctx.lineTo(skyBR.x, skyBR.y + 4);
        ctx.closePath();
        ctx.fill();
      };
      drawRidge([[0,0.16],[0.15,0.34],[0.29,0.22],[0.46,0.40],[0.63,0.25],[0.79,0.36],[0.92,0.24],[1,0.30]], dark ? 'rgba(15, 36, 62, 0.72)' : 'rgba(100, 152, 198, 0.42)');
      drawRidge([[0,0.09],[0.12,0.19],[0.26,0.12],[0.41,0.24],[0.58,0.13],[0.74,0.22],[0.88,0.11],[1,0.17]], dark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(71, 126, 112, 0.40)');
      // Subtle altitude grid reference ticks across left sky
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.10)' : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([4, 6]);
      for (let hy = 1; hy <= 5; hy++) {
        const gyPx = lab.toScreen(0, hy).y;
        ctx.beginPath();
        ctx.moveTo(skyTL.x + 8, gyPx);
        ctx.lineTo(skyBR.x - 8, gyPx);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      lab.drawGround(0, -8.6, 8.6);
      // Distance runway marker strip & chevron dashes on grass
      const runL = lab.toScreen(-6.2, 0), runR = lab.toScreen(6.9, 0);
      drawMetalRect(ctx, runL.x - 10, runL.y - 2, runR.x - runL.x + 20, 6, { tone: 'anodized', radius: 2, sheen: false });
      ctx.save();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
      for (let i = 0; i <= 10; i++) {
        const rx = runL.x + ((runR.x - runL.x) * i) / 10;
        ctx.fillRect(rx - 1, runL.y - 4, 2, 7);
      }
      ctx.restore();

      // Launch tower on left (x = -6.2)
      const towerX = -6.2;
      const towerTopY = clamp((h / 30) * 5.6, 0.7, 5.6);
      const pBase = lab.toScreen(towerX, 0);
      const pTop = lab.toScreen(towerX, towerTopY);
      const pxPerW = lab.scale;

      ctx.save();
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pBase.x - 10, pBase.y);
      ctx.lineTo(pTop.x - 8, pTop.y);
      ctx.moveTo(pBase.x + 10, pBase.y);
      ctx.lineTo(pTop.x + 8, pTop.y);
      ctx.stroke();
      const bays = Math.max(2, Math.floor((pBase.y - pTop.y) / 20));
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.6)' : 'rgba(51,65,85,0.6)';
      for (let b = 0; b < bays; b++) {
        const y0 = pTop.y + ((pBase.y - pTop.y) * b) / bays;
        const y1 = pTop.y + ((pBase.y - pTop.y) * (b + 1)) / bays;
        ctx.beginPath();
        ctx.moveTo(pTop.x - 8, y0);
        ctx.lineTo(pTop.x + 8, y1);
        ctx.moveTo(pTop.x + 8, y0);
        ctx.lineTo(pTop.x - 8, y1);
        ctx.stroke();
      }
      drawMetalRect(ctx, pTop.x - 14, pTop.y - 5, 28, 6, { tone: 'steel', radius: 2 });
      ctx.restore();

      // Interactive height handle on launch platform
      lab.registerHandle('height_drag', towerX, towerTopY, (_, wy) => {
        st.height = Math.round(clamp((wy / 5.6) * 30, 2, 30));
      }, { color: PALETTE.amber, radius: 11, hint: 'Bırakma yüksekliğini (h) sürükle' });

      lab.queueLabel(`h = ${fmt(h, 0)} m`, towerX - 0.85, towerTopY * 0.5, { color: PALETTE.amber, size: 11 });

      // Landing marker & trajectory
      const maxRangeRef = 520;
      const landX = towerX + clamp((r.rangeM / maxRangeRef) * 13.0, 1.2, 13.0);
      const pLand = lab.toScreen(landX, 0);

      // Translucent glide-envelope wash, trajectory trace & fading ghost glider markers
      ctx.save();
      const envG = ctx.createLinearGradient(pTop.x, pTop.y, pTop.x, pLand.y);
      envG.addColorStop(0, rgbaFromHex(PALETTE.cyan, dark ? 0.16 : 0.14));
      envG.addColorStop(1, rgbaFromHex(PALETTE.cyan, 0.01));
      ctx.fillStyle = envG;
      ctx.beginPath();
      ctx.moveTo(pTop.x + 8, pTop.y);
      ctx.lineTo(pLand.x, pLand.y);
      ctx.lineTo(pTop.x + 8, pLand.y);
      ctx.closePath();
      ctx.fill();
      for (let gIdx = 1; gIdx <= 4; gIdx++) {
        const fu = gIdx / 5;
        const sx = pTop.x + 8 + (pLand.x - pTop.x - 8) * fu;
        const sy = pTop.y + (pLand.y - pTop.y) * fu;
        ctx.strokeStyle = rgbaFromHex(PALETTE.cyan, 0.22);
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, pLand.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = rgbaFromHex('#e0f2fe', 0.30);
        ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pTop.x + 8, pTop.y);
      ctx.lineTo(pLand.x, pLand.y - 2);
      ctx.stroke();
      ctx.restore();

      // Landing flag
      ctx.save();
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pLand.x, pLand.y);
      ctx.lineTo(pLand.x, pLand.y - 24);
      ctx.stroke();
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(pLand.x, pLand.y - 24);
      ctx.lineTo(pLand.x + 14, pLand.y - 19);
      ctx.lineTo(pLand.x, pLand.y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      lab.queueLabel(`Menzil R = ${fmt(r.rangeM, 1)} m  (L/D = ${fmt(r.ld, 1)})`, landX, -0.55, {
        color: PALETTE.emerald,
        size: 11,
        bold: true
      });

      // Animated glider along trajectory + real steady-glide force vectors
      const prog = clamp(t / GLIDE_SECONDS, 0, 1);
      const gx = towerX + (landX - towerX) * prog;
      const gy = towerTopY * (1 - prog);
      const pGlider = lab.toScreen(gx, gy);
      const slopeAng = Math.atan2(pLand.y - pTop.y, pLand.x - pTop.x);
      const craftKey = (st.model === 'paper_plane' || st.model === 'balsa_glider' || st.model === 'glider')
        ? st.model
        : (ar <= 5 ? 'paper_plane' : ar <= 11 ? 'balsa_glider' : 'glider');
      const craftW = craftKey === 'glider'
        ? clamp(72 + ar * 1.4, 82, 108)
        : craftKey === 'balsa_glider'
          ? clamp(68 + ar * 1.1, 74, 96)
          : clamp(64 + ar * 0.9, 68, 86);
      studioArt.pool(ctx,pGlider.x,skyBR.y-1,craftW*.49,5,'#172d38',.18);
      const craftDrawn = craftKey==='glider' || drawSimSprite(ctx, craftKey, pGlider.x, pGlider.y, Math.min(craftW*1.65,skyW*.31), {
        maxH: 88,
        angle: slopeAng - (aoa - 6) * 0.018,
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if(craftKey==='glider')studioArt.glider(ctx,pGlider.x,pGlider.y,Math.min(craftW*1.65,skyW*.31),slopeAng-(aoa-6)*.018);
      if (!craftDrawn) {
        const wingSpan = clamp(18 + ar * 1.15, 22, 38);
        ctx.save();
        ctx.translate(pGlider.x, pGlider.y);
        ctx.rotate(slopeAng);
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(26, 0.5);
        ctx.lineTo(-22, -2.5);
        ctx.lineTo(-19, 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.ellipse(1, -2.6, wingSpan * 0.36, 3.0, -aoa * 0.35 * DEG, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Vectors on glider (in world coordinates)
      const vScale = 1.3;
      const gRad = r.glideRad;
      lab.drawVector(gx, gy, 0, -vScale, { color: PALETTE.amber, label: 'G', width: 2.6 });
      lab.drawVector(gx, gy, Math.sin(gRad) * vScale * Math.cos(gRad), Math.cos(gRad) * vScale * Math.cos(gRad), {
        color: PALETTE.emerald,
        label: 'F_L ⊥ v⃗',
        width: 2.8
      });
      lab.drawVector(gx, gy, -Math.cos(gRad) * vScale * Math.sin(gRad), Math.sin(gRad) * vScale * Math.sin(gRad), {
        color: PALETTE.red,
        label: 'F_D',
        width: 2.4
      });

      // Framed wind-tunnel airfoil cutaway lens in top-right sky
      const afCenter = lab.toScreen(4.1, 5.45);
      const chord = clamp(pxPerW * 2.3, 72, 130);
      const boxW = chord * 1.92, boxH = 74;
      drawStudioBoard(ctx, afCenter.x - boxW * 0.5, afCenter.y - boxH * 0.5, boxW, boxH, dark, {
        radius: 10, accent: PALETTE.cyan, gridStep: 14, bolts: true, bezel: 3
      });
      ctx.save();
      rrect(ctx, afCenter.x - boxW * 0.5 + 4, afCenter.y - boxH * 0.5 + 4, boxW - 8, boxH - 8, 7);
      ctx.clip();
      ctx.translate(afCenter.x, afCenter.y);
      ctx.rotate(gRad);
      for (let i = -2; i <= 2; i++) {
        const yOff = i * 11;
        const speedBoost = i < 0 ? 1.65 : i === 0 ? 1.25 : 0.80;
        const dashOff = (t * 48 * speedBoost) % 20;
        ctx.save();
        ctx.setLineDash([11, 9]);
        ctx.lineDashOffset = -dashOff;
        ctx.strokeStyle = i < 0 ? PALETTE.cyan : PALETTE.amber;
        ctx.globalAlpha = i < 0 ? 0.85 : 0.52;
        ctx.lineWidth = i < 0 ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(chord * 0.85, yOff);
        const bulge = i <= 0 ? -Math.max(5, (11 + aoa * 0.62) * (1 - Math.abs(i) * 0.25)) : 5.5;
        ctx.quadraticCurveTo(0, yOff + bulge, -chord * 0.85, yOff + aoa * 0.48);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.rotate(-aoa * DEG);
      const wingGrad = ctx.createLinearGradient(0, -chord * 0.16, 0, chord * 0.08);
      wingGrad.addColorStop(0, '#f8fafc');
      wingGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(chord * 0.48, 0);
      ctx.bezierCurveTo(chord * 0.28, -chord * 0.20, -chord * 0.12, -chord * 0.18, -chord * 0.52, 2);
      ctx.bezierCurveTo(-chord * 0.14, -chord * 0.03, chord * 0.24, chord * 0.04, chord * 0.48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      lab.queueLabel(`Kanat Kesiti (α=${fmt(aoa, 1)}°, γ=${fmt(r.glideDeg, 1)}°) — Üst: v↑ P↓`, 4.1, 6.85, {
        color: PALETTE.cyan,
        plain: true,
        size: 11
      });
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
    title: 'Özel Termometre Tasarımı ve Ölçeklendirme',
    formula: 'C / 100 = (X − X_D) / (X_K − X_D) = (K − 273) / 100',
    skill: 'FBAB10 • Doğrusal Termometre Ölçeği Kurma ve Birim Dönüştürme',
    outcome: 'Suyun donma ve kaynama noktalarını referans alarak özgün bir °X termometresi ölçeklendirir ve °C / K / °F ile ilişkilendirir.',
    context: 'Termometreler sıvıların genleşmesi gibi doğrusal bir fiziksel özelliğin iki sabit nokta arasına eşit bölünmesiyle oluşturulur.',
    guide: [
      'Thales benzerliği sayesinde iki doğrusal ölçek arasındaki ilişki her zaman C / 100 = (X − X_D) / (X_K − X_D) oranını korur.',
      'Bölme sayısı (X_K − X_D) arttırıldıkça her 1 °C değişime karşılık okunan °X bölme sayısı büyür.',
      'Eşit hacimsel genleşmede (ΔV = A·Δh) kılcal boru kesit alanı (A) yarıya indirilirse sıvı sütununun yükselme miktarı Δh iki katına çıkar; sağdaki büyüteç bunu doğrudan gösterir.'
    ],
    steps: [
      'Tahmin Et: Bir termometrenin donma noktası ve bölme sayısı değiştirildiğinde aynı oda sıcaklığı farklı bir sayısal değer olarak okunur mu? Kılcal boru kesiti incelirse sıvı yüksekliği nasıl değişir?',
      'Gözle: Bölme sayısını 80’den 160’a çıkarın ve aynı 25 °C sıcaklıkta °X değerinin ve grafik eğiminin nasıl değiştiğini inceleyin.',
      'Açıkla: Kılcal boru kesitini 0,5 mm² ile 2,0 mm² arasında değiştirip sağdaki +10 °C büyüteç penceresinde sıvı yükselme farkını (Δh) karşılaştırın.'
    ],
    misconception: '40 °C sıcaklığın 20 °C’nin iki katı kadar “sıcak” olduğunu sanmak; oranlama yalnızca mutlak Kelvin (K) ölçeğinde geçerlidir.',
    boundary: 'Cıva −38,8 °C’de donup etanol 78,4 °C’de kaynadığı için, −40 °C ile +140 °C aralığında doğrusal genleşen kırmızı boyalı geniş aralıklı silikon termometre sıvısı (−50 °C..+200 °C) modellenmiştir.',
    legend: [
      { color: '#ef4444', label: 'Özel °X ölçeği' },
      { color: '#38bdf8', label: 'Fahrenheit (°F) karşılaştırması' },
      { color: '#f59e0b', label: 'Mevcut sıcaklık' }
    ],
    controls: [
      { id: 'tempC', label: 'Ortam sıcaklığı', min: -40, max: 140, step: 1, default: 37, unit: '°C' },
      { id: 'xFreeze', label: 'Donma noktası', min: -50, max: 50, step: 2, default: 20, unit: '°X' },
      { id: 'xSpan', label: 'Bölme sayısı', min: 40, max: 200, step: 10, default: 120, unit: 'bölme' },
      { id: 'tubeArea', label: 'Kılcal boru kesiti', min: 0.5, max: 2.0, step: 0.1, default: 1.0, unit: 'mm²' }
    ],
    presets: [
      { label: 'Fahrenheit Üret', values: { tempC: 37, xFreeze: 32, xSpan: 180, tubeArea: 1.0 } },
      { label: 'Réaumur', values: { tempC: 25, xFreeze: 0, xSpan: 80, tubeArea: 1.2 } },
      { label: 'Yüksek Duyarlılık', values: { tempC: 37, xFreeze: -20, xSpan: 200, tubeArea: 0.5 } },
      { label: 'Suyun Donması', values: { tempC: 0, xFreeze: 20, xSpan: 120, tubeArea: 1.0 } }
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
      st.tempDyn = st.tempC;
    },
    onControlChange(st) {
      if (!Number.isFinite(st.tempDyn)) st.tempDyn = st.tempC ?? 37;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const target = clamp(st.tempC ?? 37, -40, 140);
      if (!Number.isFinite(st.tempDyn)) st.tempDyn = target;
      // Thermal response rate: narrower capillary responds slightly faster
      const rate = 2.6 + (2.0 - clamp(st.tubeArea ?? 1.0, 0.5, 2.0)) * 0.9;
      st.tempDyn += (target - st.tempDyn) * (1 - Math.exp(-rate * d));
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
          title: 'Doğrusal Ölçek Karşılaştırması',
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
      const tempTarget = clamp(st.tempC ?? 37, -40, 140);
      const tempC = (st.t || 0) > 0.01 && Number.isFinite(st.tempDyn) ? st.tempDyn : tempTarget;
      const xFreeze = clamp(st.xFreeze ?? 20, -50, 50);
      const xSpan = clamp(st.xSpan ?? 120, 40, 200);
      const tubeArea = clamp(st.tubeArea ?? 1.0, 0.5, 2.0);
      const r = solveThermometer(tempC, xFreeze, xSpan, tubeArea);

      // Open-stage lab bench for 3 glass thermometers + capillary sensitivity comparator
      lab.setView(0, 0, 15.6, '', 8.8);
      lab.drawStudioBay({ mode: 'heat' });
      const rackTL = lab.toScreen(-6.9, 3.18);
      const rackBR = lab.toScreen(2.1, -3.4);
      drawStudioBoard(ctx, rackTL.x, rackTL.y, rackBR.x - rackTL.x, rackBR.y - rackTL.y, dark, {
        radius: 12, accent: tempC >= 50 ? PALETTE.red : tempC <= 0 ? PALETTE.cyan : PALETTE.amber,
        gridStep: 22, bolts: true, bezel: 4
      });
      const compTL = lab.toScreen(2.65, 2.20);
      const compBR = lab.toScreen(6.55, -2.35);
      drawStudioBoard(ctx, compTL.x, compTL.y, compBR.x - compTL.x, compBR.y - compTL.y, dark, {
        radius: 12, accent: PALETTE.emerald, gridStep: 18, bolts: true, bezel: 4
      });
      drawInstrumentPill(ctx, compBR.x - 10, compTL.y - 46, 'Ölçek', `°X = ${fmt(xFreeze, 0)} + ${fmt(xSpan / 100, 2)}·°C`, {
        accent: PALETTE.red,
        dark,
        align: 'right'
      });
      lab.drawLabBench(-3.4, -7.2, 7.2, { thickness: 0.45, material: 'oak' });
      // Bottom ambient thermal bath glow reflecting temperature (icy blue -> warm ember)
      const tNorm = clamp((tempC + 40) / 180, 0, 1);
      const bathHex = tNorm < 0.25 ? '#38bdf8' : tNorm < 0.65 ? '#f59e0b' : '#ef4444';
      const bathL = lab.toScreen(-4.5, -3.4), bathR = lab.toScreen(1.9, -3.4);
      const bathG = ctx.createRadialGradient((bathL.x + bathR.x) * 0.5, bathL.y, 12, (bathL.x + bathR.x) * 0.5, bathL.y, (bathR.x - bathL.x) * 0.62);
      bathG.addColorStop(0, rgbaFromHex(bathHex, dark ? 0.34 : 0.24));
      bathG.addColorStop(1, rgbaFromHex(bathHex, 0));
      ctx.fillStyle = bathG;
      ctx.fillRect(bathL.x - 30, bathL.y - 72, bathR.x - bathL.x + 60, 72);

      const yBotW = -2.35;
      const yTopW = 2.85;
      const yOfC = (c) => yBotW + ((c + 40) / 180) * (yTopW - yBotW);

      // Horizontal Thales projection lines across the 3 thermometers
      const drawRefLine = (c, label, col, solid = false) => {
        const yW = yOfC(c);
        const pL = lab.toScreen(-6.4, yW);
        const pR = lab.toScreen(1.8, yW);
        ctx.save();
        if (!solid) ctx.setLineDash([6, 4]);
        ctx.strokeStyle = rgbaFromHex(col, solid ? 0.8 : 0.58);
        ctx.lineWidth = solid ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.restore();
        lab.queueLabel(label, -6.1, yW + 0.18, { color: col, plain: true, size: 10.5 });
      };
      drawRefLine(100, 'Kaynama (100 °C)', PALETTE.red);
      drawRefLine(0, 'Donma (0 °C)', PALETTE.cyan);
      drawRefLine(tempC, `T = ${fmt(tempC, 0)} °C`, PALETTE.amber, true);

      // Draggable temperature handle on the active line
      lab.registerHandle('temp_drag', -5.4, yOfC(tempC), (_, wy) => {
        const frac = clamp((wy - yBotW) / (yTopW - yBotW), 0, 1);
        st.tempC = Math.round(-40 + frac * 180);
      }, { color: PALETTE.amber, radius: 11, hint: 'Sıcaklığı (T) sürükleyerek değiştir' });

      const cols = [
        { wx: -3.5, title: 'Celsius', color: PALETTE.cyan, colW: 9, val: `${fmt(tempC, 0)} °C`, fmtTick: (c) => `${c}°` },
        { wx: -1.3, title: 'Kelvin', color: PALETTE.violet, colW: 9, val: `${fmt(r.tempK, 1)} K`, fmtTick: (c) => `${Math.round(c + 273.15)}` },
        { wx: 0.9, title: 'Özel (°X)', span: xSpan, color: PALETTE.red, colW: clamp(5 + tubeArea * 4.8, 5.5, 15), val: `${fmt(r.tempX, 1)} °X`, fmtTick: (c) => fmt(xFreeze + (c / 100) * xSpan, 0) }
      ];

      const pTop = lab.toScreen(0, yTopW);
      const pBot = lab.toScreen(0, yBotW);
      const pCur = lab.toScreen(0, yOfC(tempC));
      const pBench = lab.toScreen(0, -3.4);

      for (const th of cols) {
        const cx = lab.toScreen(th.wx, 0).x;
        const glassW = 24;
        const bulbR = 17;

        // Enamel graduated backing plate & brushed metal stand base
        drawMetalRect(ctx, cx - 18, pTop.y - 16, 36, pBot.y - pTop.y + 28, { tone: dark ? 'dark' : 'aluminum', radius: 9, rivets: true, rivetInset: 4 });
        drawContactShadow(ctx, cx, pBench.y + 2, 24, 4, dark ? 0.38 : 0.18);
        drawMetalRect(ctx, cx - 23, pBench.y - 8, 46, 8, { tone: 'steel', radius: 3 });
        drawGlassSlab(ctx, cx - glassW * 0.5, pTop.y - 10, glassW, pBot.y - pTop.y + 18, { tint: '#cbd5e1', radius: 12, dark, opacity: 0.80 });

        ctx.fillStyle = dark ? 'rgba(6, 12, 24, 0.88)' : 'rgba(203, 213, 225, 0.78)';
        rrect(ctx, cx - th.colW * 0.5, pTop.y - 4, th.colW, pBot.y - pTop.y + 14, th.colW * 0.4);
        ctx.fill();

        const liqH = Math.max(4, pBot.y - pCur.y + 14);
        const lg = ctx.createLinearGradient(cx - th.colW * 0.5, 0, cx + th.colW * 0.5, 0);
        lg.addColorStop(0, th.color);
        lg.addColorStop(0.38, '#ffffff');
        lg.addColorStop(0.65, th.color);
        lg.addColorStop(1, '#0f172a');
        ctx.fillStyle = lg;
        rrect(ctx, cx - th.colW * 0.5, pCur.y, th.colW, liqH, Math.min(3, th.colW * 0.35));
        ctx.fill();
        const pulseR = 2.6 + 1.1 * Math.sin((st.animT || st.t || 0) * 3.4 + cx * 0.05);
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.beginPath(); ctx.arc(cx, pCur.y + 2, pulseR, 0, Math.PI * 2); ctx.fill();
        // Brass clamping collar above reservoir bulb
        drawMetalRect(ctx, cx - 13, pBot.y - 4, 26, 5, { tone: 'brass', radius: 2 });
        // Shaded 3D glass reservoir bulb with glowing halo & double specular
        drawShadedSphere(ctx, cx, pBot.y + 13, bulbR, th.color, { glow: 0.45, rim: true, specular: 0.82 });

        // Özel ölçeğin sol çizgileri 10 °X aralıklarla yerleştirilir.
        if (th.span) {
          ctx.strokeStyle = toneColor(th.color, dark);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let dx = 0; dx <= th.span; dx += 10) {
            const ty = lab.toScreen(0, yOfC(100 * dx / th.span)).y;
            const edge = cx - glassW * 0.5;
            ctx.moveTo(edge, ty);
            ctx.lineTo(edge - (dx % 50 === 0 ? 9 : 5), ty);
          }
          ctx.stroke();
        }
        for (let tc = -40; tc <= 140; tc += 20) {
          const ty = lab.toScreen(0, yOfC(tc)).y;
          const isFixed = tc === 0 || tc === 100;
          ctx.strokeStyle = isFixed ? toneColor(tc === 100 ? PALETTE.red : PALETTE.cyan, dark) : (dark ? 'rgba(203,213,225,0.65)' : 'rgba(51,65,85,0.7)');
          ctx.lineWidth = isFixed ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(cx + glassW * 0.5, ty);
          ctx.lineTo(cx + glassW * 0.5 + (isFixed ? 10 : 6), ty);
          ctx.stroke();
          if ((tc === -40 || tc === 0 || tc === 100 || tc === 140) && (lab.width >= 440 || th.wx > -3.5)) {
            ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
            drawRichText(ctx, th.fmtTick(tc), cx + glassW * 0.5 + (lab.width < 440 ? 9 : 13), ty, lab.width < 440 ? 8.8 : 9.5, '700', 'left');
          }
        }

        lab.queueLabel(th.title, th.wx, 3.45, { color: th.color, size: 11, bold: true });
        lab.queueLabel(th.val, th.wx, -3.95, { color: th.color, size: 11, bold: true });
      }

      // Right side: Capillary bore sensitivity comparator (+10 °C rise at equal ΔV)
      const compX = 4.6;
      const pRef = lab.toScreen(compX - 1.2, 0);
      const pUser = lab.toScreen(compX + 1.2, 0);
      const wellBot = lab.toScreen(0, -2.0).y;
      const wellTop = lab.toScreen(0, 1.8).y;
      const wellSpan = Math.max(40, wellBot - wellTop);

      const drawBore = (cx, areaMm2, color) => {
        const riseMm = (1.4 / areaMm2) * 10;
        const wPx = clamp(7 + areaMm2 * 8.5, 9, 25);
        const hPx = clamp((riseMm / 28) * wellSpan, 8, wellSpan);
        ctx.fillStyle = dark ? 'rgba(9,16,28,0.75)' : 'rgba(226,232,240,0.85)';
        ctx.strokeStyle = dark ? 'rgba(203,213,225,0.45)' : 'rgba(71,85,105,0.5)';
        ctx.lineWidth = 1.2;
        rrect(ctx, cx - wPx * 0.5 - 3, wellTop - 2, wPx + 6, wellSpan + 4, 4);
        ctx.fill();
        ctx.stroke();
        const bgCap = ctx.createLinearGradient(cx - wPx * 0.5, 0, cx + wPx * 0.5, 0);
        bgCap.addColorStop(0, color);
        bgCap.addColorStop(0.4, '#f8fafc');
        bgCap.addColorStop(0.7, color);
        bgCap.addColorStop(1, '#0f172a');
        ctx.fillStyle = bgCap;
        rrect(ctx, cx - wPx * 0.5, wellBot - hPx, wPx, hPx, 2.5);
        ctx.fill();
        ctx.fillStyle = toneColor(color, dark);
        drawRichText(ctx, `${fmt(riseMm, 1)} mm`, cx, wellBot - hPx - 10, 10, '700', 'center');
      };

      drawBore(pRef.x, 1.0, PALETTE.cyan);
      drawBore(pUser.x, tubeArea, PALETTE.red);
      lab.queueLabel('+10 °C Yükselme (ΔV Sabit)', compX, 2.45, { color: PALETTE.emerald, size: 11, bold: true });
      lab.queueLabel('Ref: 1,0 mm²', compX - 1.2, -2.55, { color: PALETTE.cyan, size: 10 });
      lab.queueLabel(`A = ${fmt(tubeArea, 1)} mm²`, compX + 1.2, -2.55, { color: PALETTE.red, size: 10 });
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
    title: 'Bimetal Termostat ve Isı Pompası',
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
      'Tahmin Et: Oda sıcaklığı hedef sıcaklığın üzerine çıktığında genleşme katsayıları farklı iki metalden oluşan şerit hangi yöne bükülür ve devreyi nasıl etkiler?',
      'Gözle: Termostat ayar vidasını (T_H) değiştirip vidanın fiziksel temas yüksekliğinin nasıl kaydığını görün.',
      'Açıkla: Oda sıcaklığını 18 °C’ye alıp dış sıcaklığı 12 °C’den −12 °C’ye indirin; 4 bileşenli çevrimde COP ve elektrik tüketimini karşılaştırın.'
    ],
    misconception: 'COP = 3,5 değerinin enerjinin korunumuna aykırı (%350 verim) olduğunu sanmak; ısı pompası ısı üretmez, dışarıdan içeri taşır.',
    boundary: 'Gerçek çevrim etkinlik katsayısı ideal Carnot sınırının %45’i olarak modellenmiş ve [1,2; 7,5] aralığında sınırlandırılmıştır.',
    legend: [
      { color: '#f59e0b', label: 'Pirinç şerit (yüksek α)' },
      { color: '#94a3b8', label: 'Çelik şerit (düşük α)' },
      { color: '#ef4444', label: 'İçeri verilen ısı (Q_iç)' }
    ],
    controls: [
      { id: 'roomT', label: 'Oda sıcaklığı', min: 12, max: 30, step: 0.5, default: 18, unit: '°C' },
      { id: 'setT', label: 'Termostat ayarı', min: 18, max: 26, step: 0.5, default: 22, unit: '°C' },
      { id: 'outT', label: 'Dış sıcaklık', min: -15, max: 14, step: 1, default: 5, unit: '°C' },
      { id: 'qNeed', label: 'Isıtma gücü', min: 1, max: 8, step: 0.5, default: 4, unit: 'kW' }
    ],
    presets: [
      { label: 'Ilıman Kış', values: { roomT: 18, setT: 22, outT: 5, qNeed: 4 } },
      { label: 'Hedefe Ulaşıldı', values: { roomT: 24, setT: 22, outT: 5, qNeed: 4 } },
      { label: 'Sert Ayaz', values: { roomT: 17, setT: 22, outT: -12, qNeed: 6 } },
      { label: 'Bahar Akşamı', values: { roomT: 19, setT: 21, outT: 13, qNeed: 3 } }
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
      st.roomTDyn = st.roomT;
      st.heaterOn = st.roomTDyn < st.setT;
    },
    onControlChange(st, key) {
      if (key === 'roomT' || !Number.isFinite(st.roomTDyn)) {
        st.roomTDyn = clamp(st.roomT ?? 18, 12, 30);
        st.heaterOn = st.roomTDyn < (st.setT ?? 22);
      }
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const setT = clamp(st.setT ?? 22, 18, 26);
      const outT = clamp(st.outT ?? 5, -15, 14);
      const qNeed = clamp(st.qNeed ?? 4, 1, 8);
      if (!Number.isFinite(st.roomTDyn)) {
        st.roomTDyn = clamp(st.roomT ?? 18, 12, 30);
        st.heaterOn = st.roomTDyn < setT;
      }
      // Closed-loop bimetal thermostat hysteresis (±0.5 °C deadband)
      if (st.roomTDyn <= setT - 0.5) st.heaterOn = true;
      else if (st.roomTDyn >= setT + 0.5) st.heaterOn = false;
      const qLoss = 0.065 * (st.roomTDyn - outT);
      const qIn = st.heaterOn ? 0.34 * qNeed : 0;
      st.roomTDyn = clamp(st.roomTDyn + (qIn - qLoss) * d, 12, 30);
    },
    measure(st) {
      const { roomT, setT, outT, qNeed, r } = heatPumpState(st);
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
          : `Oda sıcaklığı (${fmt(roomT, 1)} °C) için kontak açık. Pompa ${fmt(setT - 0.5, 1)} °C ve altında yeniden çalışır.`,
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
      const { roomT, setT, outT, qNeed, r } = heatPumpState(st);
      const t = st.t || 0;

      // Open-stage physical layout: Left = Bimetal thermostat, Right = Cutaway wall & 4-part Heat Pump
      lab.setView(0, 0, 16, '', 9.0);
      lab.drawStudioBay({ mode: 'heat' });
      // Left thermostat enclosure chassis & right dual-zone cutaway house climate card
      const thTL = lab.toScreen(-7.05, 2.50), thBR = lab.toScreen(-1.60, -3.45);
      drawStudioBoard(ctx, thTL.x, thTL.y, thBR.x - thTL.x, thBR.y - thTL.y, dark, {
        radius: 13, accent: r.heatingOn ? PALETTE.emerald : PALETTE.amber, gridStep: 20, bolts: true, bezel: 4
      });
      drawInstrumentPill(ctx, thTL.x + 8, thTL.y - 46, 'Isı Pompası', `COP=${fmt(r.copReal, 2)} · Q=${fmt(r.heatingOn ? qNeed : 0, 1)} kW`, {
        accent: r.heatingOn ? PALETTE.emerald : PALETTE.amber,
        dark,
        align: 'left'
      });
      const outTL = lab.toScreen(-0.35, 2.95), wallMid = lab.toScreen(3.2, -3.45), inBR = lab.toScreen(6.85, -3.45);
      drawAtmosphere(ctx, outTL.x, outTL.y, wallMid.x - outTL.x, wallMid.y - outTL.y,
        dark ? 'rgba(14, 116, 144, 0.24)' : 'rgba(186, 230, 253, 0.58)',
        dark ? 'rgba(12, 74, 110, 0.14)' : 'rgba(224, 242, 254, 0.44)',
        dark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(241, 245, 249, 0.48)');
      drawAtmosphere(ctx, wallMid.x, outTL.y, inBR.x - wallMid.x, inBR.y - outTL.y,
        dark ? 'rgba(220, 38, 38, 0.22)' : 'rgba(254, 215, 170, 0.62)',
        dark ? 'rgba(180, 83, 9, 0.14)' : 'rgba(254, 243, 199, 0.48)',
        dark ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 251, 235, 0.52)');
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(51, 65, 85, 0.22)';
      ctx.lineWidth = 1.4;
      rrect(ctx, outTL.x, outTL.y, inBR.x - outTL.x, inBR.y - outTL.y, 12);
      ctx.stroke();
      // Dış sıcaklığın sürgü aralığındaki konumu, pompa dururken de görünür.
      const gaugeLeft = outTL.x + 10;
      const gaugeWidth = wallMid.x - outTL.x - 20;
      ctx.save();
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      ctx.fillRect(gaugeLeft, outTL.y + 10, gaugeWidth, 2);
      ctx.fillStyle = toneColor(PALETTE.cyan, dark);
      ctx.beginPath();
      ctx.arc(gaugeLeft + gaugeWidth * (outT + 15) / 29, outTL.y + 11, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Subtle drifting frost shimmer (outdoor) & rising warm heat waves (indoor)
      ctx.save();
      for (let wv = 0; wv < 3; wv++) {
        const wxOut = outTL.x + 18 + wv * 22;
        const wyOut = outTL.y + 38 + ((t * 16 + wv * 40) % Math.max(40, wallMid.y - outTL.y - 76));
        ctx.fillStyle = rgbaFromHex('#7dd3fc', 0.42);
        ctx.beginPath(); ctx.arc(wxOut, wyOut, 2.2, 0, Math.PI * 2); ctx.fill();
        const wxIn = wallMid.x + (inBR.x - wallMid.x) * (0.28 + wv * 0.24);
        const wyIn = inBR.y - 36 - ((t * (r.heatingOn ? 28 : 10) + wv * 44) % Math.max(40, inBR.y - outTL.y - 76));
        ctx.strokeStyle = rgbaFromHex('#fb923c', r.heatingOn ? 0.42 : 0.16);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wxIn, wyIn + 14);
        ctx.quadraticCurveTo(wxIn - 5, wyIn + 7, wxIn, wyIn);
        ctx.quadraticCurveTo(wxIn + 5, wyIn - 7, wxIn, wyIn - 14);
        ctx.stroke();
      }
      ctx.restore();
      lab.drawLabBench(-3.6, -7.4, 7.4, { thickness: 0.4, material: 'steel' });

      // ---------- LEFT: Bimetal Thermostat ----------
      const anchorW = { x: -6.2, y: 0.2 };
      const tipX_W = -2.4;
      const screwTipY_W = 0.2 - (setT - 22) * 0.10 + 0.35;
      const freeTipY_W = 0.2 - (roomT - 22) * 0.10;
      const tipY_W = Math.min(screwTipY_W - 0.16, freeTipY_W);

      const pAnchor = lab.toScreen(anchorW.x, anchorW.y);
      const pTip = lab.toScreen(tipX_W, tipY_W);
      const pScrewTip = lab.toScreen(tipX_W, screwTipY_W);
      const pScrewTop = lab.toScreen(tipX_W, 2.2);

      // Micrometer adjustment screw
      drawMetalRect(ctx, pScrewTop.x - 14, pScrewTop.y, 28, 10, { tone: 'brass', radius: 3 });
      drawMetalRect(ctx, pScrewTop.x - 5, pScrewTop.y + 9, 10, Math.max(10, pScrewTip.y - pScrewTop.y - 9), { tone: 'brass', radius: 2 });

      // Interactive handle on adjustment screw
      lab.registerHandle('setT_drag', tipX_W, screwTipY_W + 0.5, (_, wy) => {
        const nextSet = 22 - (wy - 0.55) / 0.10;
        st.setT = Math.round(clamp(nextSet, 18, 26) * 2) / 2;
      }, { color: PALETTE.amber, radius: 11, hint: 'Termostat ayar vidasını (T_H) sürükle' });

      // Ceramic anchor block
      drawMetalRect(ctx, pAnchor.x - 16, pAnchor.y - 24, 20, 48, { tone: dark ? 'light' : 'steel', radius: 4 });
      drawBrassPin(ctx, pAnchor.x - 6, pAnchor.y - 12, 3, 'brass');
      drawBrassPin(ctx, pAnchor.x - 6, pAnchor.y + 12, 3, 'brass');

      // Dual-layer curved bimetal strip
      const cpx = (pAnchor.x + pTip.x) * 0.52;
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(pAnchor.x + 4, pAnchor.y - 3.2);
      ctx.quadraticCurveTo(cpx, pAnchor.y - 3.2, pTip.x, pTip.y - 3.2);
      ctx.stroke();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(pAnchor.x + 4, pAnchor.y + 3.2);
      ctx.quadraticCurveTo(cpx, pAnchor.y + 3.2, pTip.x, pTip.y + 3.2);
      ctx.stroke();
      ctx.restore();

      if (r.heatingOn) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, 0.45 + 0.25 * Math.sin(t * 9));
        ctx.beginPath();
        ctx.arc(pTip.x, pScrewTip.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawBrassPin(ctx, pTip.x, pScrewTip.y, 4.5, r.heatingOn ? 'emerald' : 'red');
      drawBrassPin(ctx, pTip.x, pTip.y, 3.8, 'brass');

      lab.queueLabel('Bimetal Şerit (Pirinç / Çelik)', -4.3, 2.75, { color: PALETTE.amber, size: 11, bold: true });
      lab.queueLabel(`Ayar: ${fmt(setT, 1)} °C  |  Oda: ${fmt(roomT, 1)} °C`, -4.3, -2.0, {
        color: r.heatingOn ? PALETTE.emerald : PALETTE.amber,
        size: 11,
        bold: true
      });
      lab.queueLabel(r.heatingOn ? 'KONTAK KAPALI → POMPA AKTİF' : 'KONTAK AÇIK → BEKLEME', -4.3, -2.75, {
        color: r.heatingOn ? PALETTE.emerald : PALETTE.red,
        size: 10.5,
        bold: true
      });

      // ---------- RIGHT: Cutaway Wall & 4-Component Heat Pump Cycle ----------
      const wallX_W = 3.2;
      const pWallTop = lab.toScreen(wallX_W, 2.9);
      const pWallBot = lab.toScreen(wallX_W, -3.4);

      // Insulated house wall
      ctx.save();
      ctx.fillStyle = dark ? '#334155' : '#94a3b8';
      ctx.fillRect(pWallTop.x - 8, pWallTop.y, 16, pWallBot.y - pWallTop.y);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.2;
      for (let wy = pWallTop.y + 8; wy < pWallBot.y - 8; wy += 14) {
        ctx.beginPath();
        ctx.moveTo(pWallTop.x - 6, wy);
        ctx.lineTo(pWallTop.x + 6, wy + 7);
        ctx.lineTo(pWallTop.x - 6, wy + 14);
        ctx.stroke();
      }
      ctx.restore();

      const loopL = 0.6;
      const loopR = 5.8;
      const loopT = 1.4;
      const loopB = -1.6;
      const pLT = lab.toScreen(loopL, loopT);
      const pRT = lab.toScreen(loopR, loopT);
      const pLB = lab.toScreen(loopL, loopB);
      const pRB = lab.toScreen(loopR, loopB);
      const pComp = lab.toScreen(wallX_W, loopB);
      const pValve = lab.toScreen(wallX_W, loopT);

      // Pipes
      ctx.save();
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = PALETTE.amber;
      ctx.beginPath(); ctx.moveTo(pRT.x, pRT.y); ctx.lineTo(pValve.x, pValve.y); ctx.stroke();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.beginPath(); ctx.moveTo(pValve.x, pValve.y); ctx.lineTo(pLT.x, pLT.y); ctx.stroke();
      ctx.strokeStyle = PALETTE.blue;
      ctx.beginPath(); ctx.moveTo(pLB.x, pLB.y); ctx.lineTo(pComp.x, pComp.y); ctx.stroke();
      ctx.strokeStyle = PALETTE.red;
      ctx.beginPath(); ctx.moveTo(pComp.x, pComp.y); ctx.lineTo(pRB.x, pRB.y); ctx.stroke();
      // Animated glowing refrigerant phase-change tracer beads circulating along the loop
      const segs = [
        { a: pComp, b: pRB, c: PALETTE.red },
        { a: pRB, b: pRT, c: '#fb923c' },
        { a: pRT, b: pValve, c: PALETTE.amber },
        { a: pValve, b: pLT, c: PALETTE.cyan },
        { a: pLT, b: pLB, c: '#38bdf8' },
        { a: pLB, b: pComp, c: PALETTE.blue }
      ];
      const rate = r.heatingOn ? 0.55 : 0;
      for (let i = 0; i < 6; i++) {
        const seg = segs[i];
        for (let k = 0; k < 2; k++) {
          const u = (t * rate + k * 0.5 + i * 0.17) % 1;
          const bx = seg.a.x + (seg.b.x - seg.a.x) * u;
          const by = seg.a.y + (seg.b.y - seg.a.y) * u;
          drawShadedSphere(ctx, bx, by, 3.2, seg.c, { glow: r.heatingOn ? 0.7 : 0.2 });
        }
      }
      ctx.restore();

      // Evaporator & Condenser coils
      const drawCoil = (xPx, col) => {
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.9)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        rrect(ctx, xPx - 14, pLT.y - 4, 28, pLB.y - pLT.y + 8, 6);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(xPx, pLT.y);
        for (let i = 0; i < 5; i++) {
          const y1 = pLT.y + ((pLB.y - pLT.y) * (i + 0.25)) / 5;
          const y2 = pLT.y + ((pLB.y - pLT.y) * (i + 0.75)) / 5;
          ctx.lineTo(xPx - 9, y1);
          ctx.lineTo(xPx + 9, y2);
        }
        ctx.lineTo(xPx, pLB.y);
        ctx.stroke();
        ctx.restore();
      };
      drawCoil(pLT.x, PALETTE.cyan);
      drawCoil(pRT.x, PALETTE.red);

      // Outdoor ambient temperature bar beside evaporator driven by st.outT (-15..14 °C)
      const outFrac = clamp((outT + 15) / 29, 0.05, 1);
      const barH = Math.max(24, pLB.y - pLT.y);
      const fillH = barH * outFrac;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.78)' : 'rgba(226,232,240,0.85)';
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.1;
      rrect(ctx, pLT.x - 27, pLT.y, 8, barH, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = outT <= 0 ? '#38bdf8' : '#22d3ee';
      rrect(ctx, pLT.x - 25.5, pLB.y - fillH, 5, fillH, 2);
      ctx.fill();
      ctx.restore();

      // Expansion Valve (bowtie)
      ctx.save();
      ctx.fillStyle = PALETTE.amber;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pValve.x - 14, pValve.y - 8);
      ctx.lineTo(pValve.x - 14, pValve.y + 8);
      ctx.lineTo(pValve.x + 14, pValve.y - 8);
      ctx.lineTo(pValve.x + 14, pValve.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Compressor
      const compR = 21;
      ctx.save();
      ctx.fillStyle = dark ? '#0f172a' : '#ffffff';
      ctx.strokeStyle = r.heatingOn ? PALETTE.emerald : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pComp.x, pComp.y, compR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.translate(pComp.x, pComp.y);
      ctx.rotate(r.heatingOn ? t * 4.8 : 0.4);
      for (let b = 0; b < 3; b++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(compR * 0.68, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Energy flow vectors (Q_dış, Q_iç, W_el)
      if (r.heatingOn) {
        lab.drawVector(-0.7, -0.1, 1.2 * r.qOutdoor / qNeed, 0, { color: PALETTE.cyan, label: `Q_dış=${fmt(r.qOutdoor, 1)} kW`, width: 3.0 });
        lab.drawVector(6.1, -0.1, 1.2, 0, { color: PALETTE.red, label: `Q_iç=${fmt(qNeed, 1)} kW`, width: 3.4 });
        lab.drawVector(wallX_W, -3.1, 0, 1.2 * r.powerEl / qNeed, { color: PALETTE.amber, label: `W_el=${fmt(r.powerEl, 2)} kW`, width: 2.6 });
      }

      lab.queueLabel(`DIŞ (${fmt(outT, 0)} °C)`, 1.2, 3.25, { color: PALETTE.cyan, size: 11, bold: true });
      lab.queueLabel(`İÇ (${fmt(roomT, 1)} °C)`, 5.2, 3.25, { color: PALETTE.red, size: 11, bold: true });
      lab.queueLabel(`COP = ${fmt(r.copReal, 2)}`, wallX_W, -0.1, { color: r.heatingOn ? PALETTE.emerald : '#94a3b8', size: 12, bold: true });
    }
  }
];
