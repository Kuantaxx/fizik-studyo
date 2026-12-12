/**
 * TYMM Fizik Laboratuvarı — 11. Sınıf Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.11.1.10-zengin : ★ Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği (Fen Lisesi)
 *  - FİZ.11.2.4-zengin  : Diyamanyetik, Paramanyetik ve Ferromanyetik Maddeler
 *  - FİZ.11.3.5-zengin  : Paralel Yüzlü Ortamda Yanal Kayma ve Refraktometre
 *  - FİZ.11.3.10-zengin : ★ Birleşik Optik Sistem: Kepler Teleskobu ve Mikroskop (Fen Lisesi)
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { DEG, drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawDimBracket, drawGlassSlab, drawMetalRect, drawOpticalRail, drawPill, drawShadedSphere, mixHex, rgbaFromHex, rrect, safeFrac, sampleBounds, toneColor } from '../enrichment_helpers.js';

/* ---------- 1. Banked curve with static friction + ABS braking ---------- */
function solveBankedTurn(radius, angleDeg, muS, speedKmh) {
  const g = CONST.g;
  const th = angleDeg * DEG;
  const sT = Math.sin(th);
  const cT = Math.cos(th);
  const v = speedKmh / 3.6;

  const vIdeal = Math.sqrt(Math.max(0, g * radius * Math.tan(th)));
  const minNum = sT - muS * cT;
  const minDen = cT + muS * sT;
  const vMin = minNum > 0 ? Math.sqrt((g * radius * minNum) / minDen) : 0;

  const maxNum = sT + muS * cT;
  const maxDen = Math.max(0.05, cT - muS * sT);
  const vMax = Math.sqrt((g * radius * maxNum) / maxDen);

  const vIdealKmh = vIdeal * 3.6;
  const vMinKmh = vMin * 3.6;
  const vMaxKmh = vMax * 3.6;

  const mass = 1200; // kg temsili binek araç
  // Pozitif fReq: eğim aşağısına (viraj içine) doğru gereken sürtünme
  const fReq = mass * ((v * v / radius) * cT - g * sT);
  const nForce = mass * (g * cT + (v * v / radius) * sT);
  const fMax = muS * nForce;

  const status = v > vMax ? 'out' : v < vMin ? 'in' : 'safe';
  const muK = Math.max(0.08, muS * 0.72);
  const dAbs = (v * v) / (2 * muS * g);
  const dLocked = (v * v) / (2 * muK * g);
  const savedM = dLocked - dAbs;

  return { v, vIdealKmh, vMinKmh, vMaxKmh, mass, fReq, nForce, fMax, status, muK, dAbs, dLocked, savedM };
}

/* ---------- 2. Magnetic materials (dia / para / ferro + Curie) ---------- */
const MAG_MATERIALS = {
  dia: {
    name: 'Bizmut (Diyamanyetik)',
    short: 'Diyamanyetik',
    curieC: null,
    chiText: 'χ ≈ −1,66 × 10⁻⁴',
    tint: '#bae6fd',
    darkTint: '#0c4a6e',
    accent: PALETTE.cyan,
    deflect: -0.26
  },
  para: {
    name: 'Alüminyum (Paramanyetik)',
    short: 'Paramanyetik',
    curieC: null,
    chiText: 'χ ≈ +2,2 × 10⁻⁵',
    tint: '#fde68a',
    darkTint: '#78350f',
    accent: PALETTE.amber,
    deflect: 0.24
  },
  ferro: {
    name: 'Demir (Ferromanyetik)',
    short: 'Ferromanyetik',
    curieC: 770,
    chiText: 'χ ≫ 1 (T_C = 770 °C)',
    tint: '#cbd5e1',
    darkTint: '#334155',
    accent: PALETTE.emerald,
    deflect: 0.78
  },
  nickel: {
    name: 'Nikel (Ferromanyetik)',
    short: 'Ferromanyetik',
    curieC: 358,
    chiText: 'χ ≫ 1 (T_C = 358 °C)',
    tint: '#ddd6fe',
    darkTint: '#4c1d95',
    accent: PALETTE.violet,
    deflect: 0.68
  }
};

function solveMagMaterial(matKey, bExtMt, tempC) {
  const mat = MAG_MATERIALS[matKey] || MAG_MATERIALS.ferro;
  const tempK = tempC + 273.15;
  const bFrac = clamp(bExtMt / 100, 0, 1);
  let mRel = 0;
  let muR = 1;
  let phaseLabel = mat.short;
  let deflect = mat.deflect * bFrac;
  let order = 0;

  if (matKey === 'dia') {
    mRel = -0.22 * bFrac;
    muR = 0.99983;
    deflect = -0.28 * (0.25 + 0.75 * bFrac);
    order = -0.45 * bFrac;
  } else if (matKey === 'para') {
    const curieFactor = 298.15 / tempK;
    mRel = 0.36 * bFrac * curieFactor;
    muR = 1 + 0.000022 * curieFactor;
    deflect = 0.25 * bFrac * curieFactor;
    order = 0.42 * bFrac * curieFactor;
  } else {
    const tcK = mat.curieC + 273.15;
    if (tempC < mat.curieC) {
      const sNow = Math.sqrt(Math.max(0, 1 - tempK / tcK));
      const sRef = Math.sqrt(1 - 298.15 / tcK);
      const sNorm = clamp(sNow / sRef, 0, 1);
      const sat = Math.tanh(bExtMt / 18);
      mRel = sNorm * sat;
      const peakChi = matKey === 'ferro' ? 1200 : 480;
      muR = 1 + (peakChi * sNorm) / (1 + bExtMt / 24);
      deflect = mat.deflect * sNorm * (0.35 + 0.65 * sat);
      order = sNorm * (0.18 + 0.82 * sat);
      phaseLabel = 'Ferromanyetik (T < T_C)';
    } else {
      const cw = 65 / (tempC - mat.curieC + 65);
      mRel = 0.16 * bFrac * cw;
      muR = 1 + 0.003 * cw;
      deflect = 0.16 * bFrac * cw;
      order = 0.22 * bFrac * cw;
      phaseLabel = 'Paramanyetik Faz (T ≥ T_C)';
    }
  }
  const jitter = clamp((tempC - 20) / 880, 0.04, 1);
  return { mat, mRel, muR, phaseLabel, deflect, order, jitter };
}

/* ---------- 3. Parallel-sided slab lateral displacement ---------- */
const SLAB_MEDIA = {
  water: { name: 'Saf Su', n: 1.33, brix: '0 °Bx', fill: 'rgba(56,189,248,0.28)', edge: '#0284c7' },
  sugar20: { name: 'Şeker Çözeltisi (%20)', n: 1.36, brix: '20 °Bx', fill: 'rgba(34,211,238,0.32)', edge: '#0891b2' },
  sugar50: { name: 'Şeker Çözeltisi (%50)', n: 1.42, brix: '50 °Bx', fill: 'rgba(16,185,129,0.28)', edge: '#059669' },
  glass: { name: 'Crown Cam', n: 1.52, brix: 'Katı', fill: 'rgba(99,102,241,0.26)', edge: '#4f46e5' },
  flint: { name: 'Flint Cam', n: 1.65, brix: 'Katı', fill: 'rgba(139,92,246,0.28)', edge: '#7c3aed' },
  diamond: { name: 'Elmas', n: 2.42, brix: 'Kristal', fill: 'rgba(244,114,182,0.24)', edge: '#db2777' }
};

function solveParallelSlab(medKey, incDeg, thickCm) {
  const med = SLAB_MEDIA[medKey] || SLAB_MEDIA.glass;
  const iRad = incDeg * DEG;
  const sinR = clamp(Math.sin(iRad) / med.n, -1, 1);
  const rRad = Math.asin(sinR);
  const rDeg = rRad / DEG;
  const cosR = Math.max(0.05, Math.cos(rRad));
  const dCm = thickCm * (Math.sin(iRad - rRad) / cosR);
  const pathCm = thickCm / cosR;
  const speed10e8 = 3.0 / med.n;
  return { med, iRad, rRad, rDeg, dCm, pathCm, speed10e8 };
}

/* ---------- 4. Compound optical instrument (Kepler telescope / microscope) ---------- */
function solveCompoundOptic(inst, f1Raw, f2Cm, tubeCm) {
  const isScope = inst === 'telescope';
  // Teleskopta f_obj = 20–80 cm, mikroskopta f_obj = 1,0–4,0 cm (gerçekçi odak ölçekleri)
  const fObjCm = isScope ? f1Raw : f1Raw / 20;
  const magObj = isScope ? 1 : tubeCm / fObjCm;
  const magEye = isScope ? 1 : 25 / f2Cm;
  const magAbs = isScope ? fObjCm / f2Cm : magObj * magEye;
  const totalLenCm = isScope ? fObjCm + f2Cm : fObjCm + tubeCm + f2Cm;
  const objDistCm = isScope ? Infinity : (fObjCm * (fObjCm + tubeCm)) / tubeCm;
  return { isScope, fObjCm, magObj, magEye, magAbs, totalLenCm, objDistCm };
}

export const GRADE11_ENRICHMENT_SIMS = [
  /* =========================================================================
   * 1. FİZ.11.1.10-zengin — Sürtünmeli Eğimli Viraj ve ABS Fren (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.11.1.10-zengin',
    outcomeCode: 'FİZ.11.1.10',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 11.1 Kuvvet ve Hareket — ★ Fen Lisesi Zenginleştirme: Sürtünmeli eğimli viraj ve ABS fren sistemleri',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Sürtünmeli Eğimli Viraj ve ABS Fren Güvenliği',
    formula: 'v_maks = √[gR(sinθ + μₛcosθ)/(cosθ − μₛsinθ)]  |  d_ABS = v² / (2μₛg)',
    skill: 'FBAB12 • Eğimli Viraj Güvenli Hız Aralığı ve Fren Mesafesi Analizi',
    outcome: 'Sürtünmeli eğimli bir virajda aracın içeri kaymadan ve dışarı savrulmadan dönebileceği en küçük ve en büyük hızları hesaplar; ABS fren sisteminin statik sürtünmeyi koruyarak duruş mesafesini kısaltmasını açıklar.',
    context: 'TYMM 11.1 yıldızlı zenginleştirme kapsamında, yol eğim açısı θ, viraj yarıçapı R ve statik sürtünme katsayısı μₛ birlikte değerlendirilerek güvenli hız penceresi ile ABS–kilitli tekerlek fren farkı incelenir.',
    guide: [
      'Aracın hızını ideal hızın (v_ideal) üzerine çıkardığında sürtünme vektörü fₛ’nin viraj merkezine doğru aşağı döndüğünü, altına indirdiğinde ise yukarı döndüğünü gözle.',
      'Buzlu yol önayarında (μₛ = 0,20) maksimum güvenli hızın nasıl daraldığını ve v_min > 0 olduğunda çok yavaşlayan aracın bile içeri kayabileceğini fark et.',
      'Alt bölümdeki fren çubuklarından aynı hızda ABS (statik μₛ) ile kilitli tekerlek (kinetik μ_k) arasındaki durma mesafesi tasarrufunu karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Yağmurlu bir günde μₛ yarıya düşerse 12° eğimli bir virajda yalnızca yer çekimi/normal kuvvetin sağladığı v_ideal değişir mi?',
      'Gözle: Hız ve eğim açısı sürgülerini değiştirerek kuvvet diyagramını ve v_maks–θ grafiğini incele.',
      'Açıkla: ABS fren sisteminin tekerleklerin kilitlenmesini önleyerek neden hem direksiyon hâkimiyetini koruduğunu hem de duruş mesafesini kısalttığını ifade et.'
    ],
    misconception: 'Eğimli virajda sürtünme kuvvetinin her zaman eğim aşağısına (viraj içine) etki ettiği sanılır. Oysa araç sürtünmesiz ideal hızdan daha yavaş giderse içeri kayma eğilimi gösterir ve statik sürtünme eğim yukarısına doğru etki eder.',
    boundary: 'Araç noktasal kütle merkezi (1200 kg) olarak modellenmiş, devrilme eşiği ve aerodinamik bastırma ihmal edilmiştir. Kilitli tekerlek kinetik katsayısı μ_k = 0,72·μₛ alınmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'Yüzey Normali (N)' },
      { color: PALETTE.orange, label: 'Ağırlık (mg)' },
      { color: PALETTE.amber, label: 'Statik Sürtünme (fₛ)' },
      { color: PALETTE.emerald, label: 'ABS Fren Mesafesi' }
    ],
    controls: [
      { id: 'radius', label: 'Viraj Yarıçapı (R)', min: 40, max: 220, step: 10, default: 100, unit: 'm' },
      { id: 'angle', label: 'Eğim Açısı (θ)', min: 0, max: 30, step: 1, default: 12, unit: '°' },
      { id: 'muS', label: 'Statik Sürtünme (μₛ)', min: 0.15, max: 0.90, step: 0.05, default: 0.50, unit: '' },
      { id: 'speedKmh', label: 'Araç Hızı (v)', min: 30, max: 200, step: 5, default: 100, unit: 'km/h' }
    ],
    presets: [
      { label: 'Kuru Otoyol (Güvenli)', values: { radius: 100, angle: 12, muS: 0.50, speedKmh: 100 } },
      { label: 'Sürtünmesiz İdeal Hız', values: { radius: 100, angle: 15, muS: 0.50, speedKmh: 58 } },
      { label: 'Buzlu Eğimli Viraj', values: { radius: 90, angle: 18, muS: 0.20, speedKmh: 30 } },
      { label: 'Yüksek Hız Savrulma', values: { radius: 70, angle: 10, muS: 0.40, speedKmh: 135 } }
    ],
    probe: {
      question: 'Sürtünmeli bir eğimli virajda araç, v_ideal = √(gR·tanθ) hızından daha yavaş ilerlerken aşağı (viraj içine) kaymıyorsa statik sürtünme kuvveti hangi yöndedir?',
      options: [
        'Eğim yüzeyi boyunca aşağı (viraj içine)',
        'Eğim yüzeyi boyunca yukarı (viraj dışına)',
        'Sıfırdır',
        'Düşey aşağı yönde'
      ],
      correct: 1,
      explanation: 'v < v_ideal olduğunda normal kuvvetin yatay bileşeni gereken merkezcil kuvvetten büyüktür; araç içeri kaymak ister ve statik sürtünme eğim boyunca yukarı etki ederek dengeyi sağlar.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase = (st.phase + dt) % 100; },
    measure(st) {
      const s = solveBankedTurn(st.radius, st.angle, st.muS, st.speedKmh);
      const fnMax = (th) => solveBankedTurn(st.radius, th, st.muS, st.speedKmh).vMaxKmh;
      const fnMin = (th) => solveBankedTurn(st.radius, th, st.muS, st.speedKmh).vMinKmh;
      const b = sampleBounds(fnMax, 0, 30, [0, st.speedKmh, s.vMaxKmh]);
      return {
        metrics: [
          { label: 'Maks. Hız (v_maks)', value: fmt(s.vMaxKmh, 1), unit: 'km/h' },
          { label: 'İdeal Hız (v_ideal)', value: fmt(s.vIdealKmh, 1), unit: 'km/h' },
          { label: 'Min. Hız (v_min)', value: fmt(s.vMinKmh, 1), unit: 'km/h' },
          { label: 'ABS Tasarrufu', value: fmt(s.savedM, 1), unit: 'm' }
        ],
        headers: ['R (m)', 'θ (°)', 'μₛ', 'v (km/h)', 'v_min–v_maks', 'd_ABS / d_Kilit (m)'],
        row: [
          fmt(st.radius, 0),
          fmt(st.angle, 0),
          fmt(st.muS, 2),
          fmt(st.speedKmh, 0),
          `${fmt(s.vMinKmh, 0)}–${fmt(s.vMaxKmh, 0)}`,
          `${fmt(s.dAbs, 1)} / ${fmt(s.dLocked, 1)}`
        ],
        plot: {
          title: 'Güvenli Hız Sınırları – Eğim Açısı (θ)',
          xLabel: 'Eğim Açısı θ (°)',
          yLabel: 'Hız (km/h)',
          xMin: 0,
          xMax: 30,
          yMin: 0,
          yMax: Math.max(120, b.yMax),
          color: PALETTE.emerald,
          curveFn: fnMax,
          secondaryFn: fnMin,
          point: { x: st.angle, y: s.vMaxKmh }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveBankedTurn(st.radius, st.angle, st.muS, st.speedKmh);
      const phase = Number(st.phase) || 0;
      const th = st.angle * DEG;
      const roadKind = st.muS <= 0.25 ? 'ice' : st.muS <= 0.55 ? 'wet' : 'dry';

      const frame = lab.drawScienceFrame(-7.15, 3.85, 7.15, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      const baseLineY = lab.toScreen(0, -1.08).y;

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Curated racing circuit sky atmosphere reflecting grip weather (icy/wet/dry)
      if (dark) {
        drawAtmosphere(ctx, fx, fy, fw, baseLineY - fy + 8, '#060c1a', roadKind === 'ice' ? '#0c233a' : '#131d33', '#1e293b', 0.62);
      } else {
        drawAtmosphere(
          ctx, fx, fy, fw, baseLineY - fy + 8,
          roadKind === 'ice' ? '#bae6fd' : roadKind === 'wet' ? '#94a3b8' : '#38bdf8',
          roadKind === 'wet' ? '#cbd5e1' : '#e0f2fe',
          '#f8fafc',
          0.58
        );
      }

      // Lower deck concrete apron separating slope view from emergency ABS braking lane
      const apronG = ctx.createLinearGradient(0, baseLineY, 0, fy + fh);
      apronG.addColorStop(0, dark ? '#0f172a' : '#cbd5e1');
      apronG.addColorStop(1, dark ? '#020617' : '#94a3b8');
      ctx.fillStyle = apronG;
      ctx.fillRect(fx, baseLineY, fw, fy + fh - baseLineY);

      // Banked turn triangular concrete embankment (left inside lower edge -> right elevated outer edge)
      const pivotX = fx + fw * 0.16;
      const pivotY = baseLineY;
      const slopeLen = Math.min(fw * 0.48, 355);
      const topX = pivotX + Math.cos(th) * slopeLen;
      const topY = pivotY - Math.sin(th) * slopeLen;

      // Embankment reinforced concrete fill + vertical expansion striations
      const embG = ctx.createLinearGradient(pivotX, topY, pivotX, pivotY);
      embG.addColorStop(0, dark ? '#475569' : '#94a3b8');
      embG.addColorStop(1, dark ? '#1e293b' : '#64748b');
      ctx.fillStyle = embG;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(topX, topY);
      ctx.lineTo(topX, pivotY);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = dark ? 'rgba(15,23,42,0.4)' : 'rgba(241,245,249,0.28)';
      ctx.lineWidth = 1;
      for (let gx = pivotX + 18; gx < topX; gx += 22) {
        ctx.beginPath(); ctx.moveTo(gx, topY); ctx.lineTo(gx, pivotY); ctx.stroke();
      }
      ctx.restore();

      // Calibrated bank angle wedge at inner pivot
      if (st.angle > 0.5) {
        const arcR = 52;
        ctx.fillStyle = rgbaFromHex(PALETTE.amber, dark ? 0.24 : 0.20);
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.arc(pivotX, pivotY, arcR, 0, -th, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = toneColor(PALETTE.amber, dark);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, arcR, 0, -th, true);
        ctx.stroke();
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = toneColor(PALETTE.amber, dark);
        ctx.textAlign = 'left';
        ctx.fillText(`θ=${fmt(st.angle, 0)}°`, pivotX + arcR + 6, pivotY - Math.max(8, Math.sin(th * 0.5) * 32));
      }

      // Outer red-white FIA chevron guardrail post at crest of embankment
      drawMetalRect(ctx, topX - 4, topY - 34, 6, 36, { tone: 'steel', radius: 1.5 });
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.fillRect(topX - 8, topY - 34 + i * 7, 14, 7);
      }

      // Thick textured asphalt road deck resting along slope angle (shifts with dry/wet/ice μ_s)
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(-th);
      const deckG = ctx.createLinearGradient(0, -14, 0, 2);
      if (roadKind === 'ice') {
        deckG.addColorStop(0, '#bae6fd');
        deckG.addColorStop(0.5, '#7dd3fc');
        deckG.addColorStop(1, '#38bdf8');
      } else if (roadKind === 'wet') {
        deckG.addColorStop(0, '#334155');
        deckG.addColorStop(0.5, '#1e293b');
        deckG.addColorStop(1, '#0f172a');
      } else {
        deckG.addColorStop(0, '#3f3f46');
        deckG.addColorStop(0.5, '#27272a');
        deckG.addColorStop(1, '#18181b');
      }
      ctx.fillStyle = deckG;
      ctx.fillRect(-10, -12, slopeLen + 16, 13);
      // Subtle road edge striping + specular wet/ice sheen
      ctx.fillStyle = roadKind === 'ice' ? 'rgba(255,255,255,0.58)' : roadKind === 'wet' ? 'rgba(186,230,253,0.28)' : 'rgba(250,204,21,0.45)';
      ctx.fillRect(6, -12, slopeLen - 8, 2.2);

      // Rear-profile shaded touring car resting flush on road surface (subtle slip shudder when unsafe)
      const slipOff = s.status === 'out' ? 22 + Math.sin(phase * 10) * 3 : s.status === 'in' ? -22 + Math.sin(phase * 10) * 3 : 0;
      const carX = slopeLen * 0.50 + slipOff;
      const carY = -12;
      lab.drawCarPx(carX, carY, 80, 50, {
        view: 'rear',
        color: s.status === 'safe' ? '#0284c7' : '#dc2626',
        braking: s.status !== 'safe'
      });

      ctx.restore();

      // Free-body force vectors anchored at car center of mass
      const cmX = pivotX + Math.cos(th) * carX - Math.sin(th) * (-30);
      const cmY = pivotY - Math.sin(th) * carX - Math.cos(th) * (-30);
      const fPxScale = 52 / Math.max(11000, s.mass * CONST.g);
      if (lab.showVectors !== false) {
        // mg downward
        const mgL = clamp(s.mass * CONST.g * fPxScale, 32, 66);
        drawArrowPx(ctx, cmX, cmY, cmX, cmY + mgL, PALETTE.orange, 3.0, 8.5, { outline: true });
        drawPill(ctx, cmX + 20, cmY + mgL - 6, 'mg', PALETTE.orange, dark, { fontSize: 9.6, height: 17, padX: 5 });

        // Normal force N perpendicular to banked slope
        const nL = clamp(s.nForce * fPxScale, 34, 78);
        const nx = -Math.sin(th), ny = -Math.cos(th);
        drawArrowPx(ctx, cmX, cmY, cmX + nx * nL, cmY + ny * nL, PALETTE.cyan, 3.0, 8.5, { outline: true });
        drawPill(ctx, cmX + nx * (nL + 14), cmY + ny * (nL + 14), `N=${fmt(s.nForce / 1000, 1)}kN`, PALETTE.cyan, dark, { fontSize: 9.4, height: 17, padX: 5, mono: true });

        // Static friction force f_s along slope (inward/down-slope when fReq > 0)
        if (Math.abs(s.fReq) > 250) {
          const fShow = Math.min(Math.abs(s.fReq), s.fMax);
          const fsL = clamp(fShow * fPxScale * 1.35, 16, 62);
          const sgn = s.fReq > 0 ? -1 : 1; // -1 = down slope toward center
          const tx = Math.cos(th) * sgn, ty = -Math.sin(th) * sgn;
          const fsCol = s.status === 'safe' ? PALETTE.emerald : PALETTE.red;
          drawArrowPx(ctx, cmX, cmY, cmX + tx * fsL, cmY + ty * fsL, fsCol, 2.8, 8, { outline: true });
          drawPill(ctx, cmX + tx * (fsL + 18), cmY + ty * (fsL + 18) - 8, 'fₛ', fsCol, dark, { fontSize: 9.6, height: 17, padX: 5 });
        }
      }
      drawShadedSphere(ctx, cmX, cmY, 4.2, '#f8fafc', { glow: 0.4 });

      // Center-of-turn direction callout on far left
      drawArrowPx(ctx, pivotX - 24, pivotY - 56, fx + 18, pivotY - 56, PALETTE.violet, 2.2, 7, { outline: true });
      ctx.font = '700 9.2px "Outfit", sans-serif';
      ctx.fillStyle = toneColor(PALETTE.violet, dark);
      ctx.textAlign = 'center';
      ctx.fillText(`Merkez (R=${fmt(st.radius, 0)}m)`, (pivotX - 24 + fx + 18) * 0.5, pivotY - 64);

      // Right elevated speed-window & telemetry panel
      const sideW = clamp(fw * 0.30, 194, 242);
      const sideX = fx + fw - sideW - 14;
      const sideY = fy + 14;
      const stCol = s.status === 'safe' ? PALETTE.emerald : PALETTE.red;

      drawDigitalMeter(ctx, sideX, sideY, sideW, 66, {
        title: 'ARAÇ SÜRATİ',
        value: fmt(st.speedKmh, 0),
        unit: 'km/sa',
        sub: `İdeal (f=0): ${fmt(s.vIdealKmh, 0)} km/sa`,
        accent: stCol,
        dark,
        radius: 9
      });

      const gwY = sideY + 76;
      drawCard(ctx, sideX, gwY, sideW, 96, dark, { title: 'Güvenli Hız Aralığı', accent: stCol, radius: 10 });
      const barX = sideX + 14, barY = gwY + 46, barW = sideW - 28, barH = 14;
      const maxScale = Math.max(160, Math.ceil(Math.max(st.speedKmh, s.vMaxKmh) / 20) * 20);
      const xMinP = barX + clamp(s.vMinKmh / maxScale, 0, 1) * barW;
      const xIdP = barX + clamp(s.vIdealKmh / maxScale, 0, 1) * barW;
      const xMaxP = barX + clamp(s.vMaxKmh / maxScale, 0, 1) * barW;
      const xCurP = barX + clamp(st.speedKmh / maxScale, 0, 1) * barW;

      ctx.save();
      rrect(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.fillRect(barX, barY, barW, barH);
      const sg = ctx.createLinearGradient(xMinP, 0, Math.max(xMinP + 2, xMaxP), 0);
      sg.addColorStop(0, '#059669');
      sg.addColorStop(0.5, '#34d399');
      sg.addColorStop(1, '#059669');
      ctx.fillStyle = sg;
      ctx.fillRect(xMinP, barY, Math.max(2, xMaxP - xMinP), barH);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(barX, barY, barW, barH * 0.42);
      ctx.restore();

      // Ideal speed line & diamond live marker needle
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(xIdP, barY - 3); ctx.lineTo(xIdP, barY + barH + 3); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = stCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xCurP, barY - 6);
      ctx.lineTo(xCurP + 6, barY + barH * 0.5);
      ctx.lineTo(xCurP, barY + barH + 6);
      ctx.lineTo(xCurP - 6, barY + barH * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 9.2px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'left';
      ctx.fillText(`min ${fmt(s.vMinKmh, 0)}`, barX, barY + 30);
      ctx.textAlign = 'right';
      ctx.fillText(`maks ${fmt(s.vMaxKmh, 0)} km/sa`, barX + barW, barY + 30);

      // Bottom asphalt-lane ABS vs locked-wheel emergency braking comparison strip
      const absX = fx + 16, absY = baseLineY + 12, absW = fw - 32, absH = Math.max(64, fy + fh - baseLineY - 22);
      drawCard(ctx, absX, absY, absW, absH, true, { radius: 9, border: 'rgba(148,163,184,0.32)', title: `Acil Fren Karşılaştırması · ABS Avantajı: ${fmt(s.savedM, 1)} m daha kısa`, accent: PALETTE.emerald });
      const laneX = absX + 106;
      const laneW = Math.max(80, absW - 190);
      const maxD = Math.max(10, s.dLocked);
      const wAbs = Math.max(12, (s.dAbs / maxD) * laneW);
      const wLock = Math.max(12, (s.dLocked / maxD) * laneW);
      const yL1 = absY + 38, yL2 = absY + 58;

      ctx.font = '700 9.6px "Outfit", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6ee7b7';
      drawRichCtxText(ctx, `ABS (μₛ=${fmt(st.muS, 2)})`, laneX - 10, yL1 + 8);
      ctx.fillStyle = '#fda4af';
      drawRichCtxText(ctx, `Kilitli (μₖ=${fmt(s.muK, 2)})`, laneX - 10, yL2 + 8);

      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      rrect(ctx, laneX, yL1 - 1, laneW, 12, 4); ctx.fill();
      rrect(ctx, laneX, yL2 - 1, laneW, 12, 4); ctx.fill();
      const gA = ctx.createLinearGradient(laneX, 0, laneX + wAbs, 0);
      gA.addColorStop(0, '#059669'); gA.addColorStop(1, '#34d399');
      ctx.fillStyle = gA;
      rrect(ctx, laneX, yL1, wAbs, 10, 4); ctx.fill();
      const gL = ctx.createLinearGradient(laneX, 0, laneX + wLock, 0);
      gL.addColorStop(0, '#b91c1c'); gL.addColorStop(1, '#fb7185');
      ctx.fillStyle = gL;
      rrect(ctx, laneX, yL2, wLock, 10, 4); ctx.fill();
      // Dark double skid marks over locked braking bar
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 3]);
      ctx.beginPath(); ctx.moveTo(laneX + 4, yL2 + 3.2); ctx.lineTo(laneX + wLock - 4, yL2 + 3.2);
      ctx.moveTo(laneX + 4, yL2 + 6.8); ctx.lineTo(laneX + wLock - 4, yL2 + 6.8); ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText(`${fmt(s.dAbs, 1)} m`, laneX + laneW + 10, yL1 + 8.5);
      ctx.fillStyle = '#fecdd3';
      ctx.fillText(`${fmt(s.dLocked, 1)} m`, laneX + laneW + 10, yL2 + 8.5);

      drawPill(ctx, fx + 14, fy + 22, `Zemin: ${roadKind === 'ice' ? 'Buzlu' : roadKind === 'wet' ? 'Islak' : 'Kuru Asfalt'} (μₛ = ${fmt(st.muS, 2)})`, roadKind === 'ice' ? PALETTE.cyan : roadKind === 'wet' ? PALETTE.amber : PALETTE.emerald, dark, { align: 'left', fontSize: 10.2, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      const stMsg = s.status === 'safe'
        ? `GÜVENLİ DÖNÜŞ · Gerekli |fₛ| = ${fmt(Math.abs(s.fReq) / 1000, 2)} kN ≤ f_maks = ${fmt(s.fMax / 1000, 2)} kN`
        : s.status === 'out'
          ? `DIŞA SAVRULMA RİSKİ (v > ${fmt(s.vMaxKmh, 0)} km/sa · Viraj hızını düşür!)`
          : `İÇE KAYMA RİSKİ (v < ${fmt(s.vMinKmh, 0)} km/sa · Eğim çok dik veya buzlu!)`;
      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, stMsg, stCol, dark, { fontSize: 10.5, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'bank_speed',
        -2.0,
        -1.6,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.speedKmh;
          st.speedKmh = clamp(Math.round((base + dxPx * 0.9) / 5) * 5, 30, 200);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'x', hint: '⇄ Hız v (km/sa)', getValue: () => st.speedKmh }
      );
      lab.registerScrubHandle(
        'bank_angle',
        2.2,
        -0.6,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.angle;
          st.angle = clamp(Math.round(base - dyPx / 7), 0, 30);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Eğim açısı (°)', getValue: () => st.angle }
      );
      lab.registerScrubHandle(
        'bank_mu',
        2.2,
        -2.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.muS;
          st.muS = clamp(Number((Math.round((base + dxPx / 180) * 20) / 20).toFixed(2)), 0.15, 0.9);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Sürtünme μₛ', getValue: () => st.muS }
      );
    }
  },

  /* =========================================================================
   * 2. FİZ.11.2.4-zengin — Diyamanyetik, Paramanyetik ve Ferromanyetik Maddeler
   * ========================================================================= */
  {
    code: 'FİZ.11.2.4-zengin',
    outcomeCode: 'FİZ.11.2.4',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 11.2 Elektrik ve Manyetizma — Zenginleştirme: Diyamanyetik, paramanyetik ve ferromanyetik maddeler',
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: false,
    title: 'Diyamanyetik, Paramanyetik ve Ferromanyetik Maddeler',
    formula: 'B_iç = μᵣ·B₀ = (1 + χ)·B₀  |  T ≥ T_C ⇒ Ferromanyetik → Paramanyetik',
    skill: 'FBAB7 • Maddelerin Manyetik Alan Çizgilerine Tepkisini Sınıflandırma',
    outcome: 'Diyamanyetik, paramanyetik ve ferromanyetik maddelerin dış manyetik alan çizgilerini dışlama veya yoğunlaştırma davranışları ile atomik dipol yönelimlerini ve Curie sıcaklığının etkisini karşılaştırır.',
    context: 'TYMM 11.2 zenginleştirme kapsamında, N ve S kutupları arasına yerleştirilen bizmut, alüminyum, demir ve nikel numunelerinin alan çizgilerine ve sıcaklığa verdiği tepkiler modellenir.',
    guide: [
      'Demir numuneyi seçip B₀ alanını 0’dan 60 mT’ye çıkar: rastgele yönelimli manyetik domen oklarının hızla aynı yöne dizildiğini ve alan çizgilerinin çekirdeğe toplandığını gözlemle.',
      'Demirin sıcaklığını 770 °C (Curie sıcaklığı) üzerine çıkar: ısıl çalkantı domen düzenini bozar ve demir zayıf paramanyetik davranışa geçer.',
      'Bizmut (diyamanyetik) seçeneğinde alan çizgilerinin numune dışına doğru hafifçe itildiğini ve indüklenen dipollerin B₀’a ters yöneldiğini incele.'
    ],
    steps: [
      'Tahmin Et: Nikel (T_C = 358 °C) 450 °C’ye ısıtılırsa mıknatıs tarafından hâlâ kuvvetlice çekilir mi?',
      'Gözle: Dört malzemede alan çizgisi yoğunluğu, dipol hizalanması ve M–B₀ eğrisini karşılaştır.',
      'Açıkla: Bağıl manyetik geçirgenliğin (μᵣ) 1’den küçük, 1’den biraz büyük ve 1’den çok büyük olmasının fiziksel anlamını açıkla.'
    ],
    misconception: 'Tüm metallerin mıknatıs tarafından kuvvetlice çekildiği düşünülür. Oysa alüminyum çok zayıf çekilen bir paramanyetik, bakır ve bizmut ise çok zayıf itilen diyamanyetik maddelerdir; güçlü çekim demir, nikel ve kobalt gibi ferromanyetiklerde görülür.',
    boundary: 'Göreli mıknatıslanma M_gör boyutsız karşılaştırma ölçeğindedir; histerezis (kalıcı mıknatıslanma gecikmesi) yerine ilk mıknatıslanma (tersinir) eğrisi gösterilmiştir.',
    legend: [
      { color: PALETTE.red, label: 'N Kutbu' },
      { color: PALETTE.blue, label: 'S Kutbu' },
      { color: PALETTE.cyan, label: 'Alan Çizgileri (B⃗)' },
      { color: PALETTE.emerald, label: 'Atomik Dipol / Domen' }
    ],
    controls: [
      {
        id: 'mat',
        label: 'Numune Malzemesi',
        type: 'select',
        default: 'ferro',
        options: [
          { value: 'dia', label: 'Bizmut (Diyamanyetik)' },
          { value: 'para', label: 'Alüminyum (Paramanyetik)' },
          { value: 'ferro', label: 'Demir (Ferro · Tc = 770 °C)' },
          { value: 'nickel', label: 'Nikel (Ferro · Tc = 358 °C)' }
        ]
      },
      { id: 'bExt', label: 'Dış Manyetik Alan (B₀)', min: 0, max: 100, step: 2, default: 40, unit: 'mT' },
      { id: 'tempC', label: 'Numune Sıcaklığı (T)', min: 20, max: 900, step: 10, default: 30, unit: '°C' }
    ],
    presets: [
      { label: 'Demir · Oda Sıcaklığı', values: { mat: 'ferro', bExt: 40, tempC: 30 } },
      { label: 'Demir · Curie Üstü (820°C)', values: { mat: 'ferro', bExt: 50, tempC: 820 } },
      { label: 'Bizmut · Alan İtmesi', values: { mat: 'dia', bExt: 70, tempC: 30 } },
      { label: 'Alüminyum · Soğuk', values: { mat: 'para', bExt: 70, tempC: 20 } }
    ],
    probe: {
      question: 'Ferromanyetik bir demir çubuk Curie sıcaklığının (770 °C) üzerine ısıtıldığında hangi değişim gerçekleşir?',
      options: [
        'Süperiletken hâle geçer ve tüm alanı iter.',
        'Domen düzeni bozulur ve zayıf paramanyetik özellik gösterir.',
        'Bağıl manyetik geçirgenliği sonsuza yaklaşır.',
        'Manyetik özelliği sıcaklıktan etkilenmez.'
      ],
      correct: 1,
      explanation: 'Curie sıcaklığının üzerinde termal enerji atomik spinler arasındaki güçlü eşleşmeyi yener; demir ferromanyetik düzenini kaybedip paramanyetik faza geçer.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase += dt; },
    measure(st) {
      const s = solveMagMaterial(st.mat, st.bExt, st.tempC);
      const fn = (b) => solveMagMaterial(st.mat, b, st.tempC).mRel;
      const bnd = sampleBounds(fn, 0, 100, [-0.28, 0, 0.35, s.mRel]);
      const muTxt = s.muR > 5 ? fmt(s.muR, 0) : fmt(s.muR, 5);
      return {
        metrics: [
          { label: 'Göreli Mıknatıslanma', value: `${s.mRel >= 0 ? '+' : ''}${fmt(s.mRel, 3)}`, unit: 'M/M₀' },
          { label: 'Bağıl Geçirgenlik (μᵣ)', value: muTxt, unit: '' },
          { label: 'Aktif Faz', value: s.mat.curieC && st.tempC >= s.mat.curieC ? 'Para' : s.mat.short.slice(0, 5), unit: '' },
          { label: 'Alan Tepkisi', value: s.mRel < -0.005 ? 'İter' : s.mRel > 0.3 ? 'Çok Çeker' : s.mRel > 0.005 ? 'Az Çeker' : 'Nötr', unit: '' }
        ],
        headers: ['Malzeme', 'B₀ (mT)', 'T (°C)', 'μᵣ', 'M/M₀', 'Durum'],
        row: [s.mat.name, fmt(st.bExt, 0), fmt(st.tempC, 0), muTxt, fmt(s.mRel, 3), s.phaseLabel],
        plot: {
          title: 'Göreli Mıknatıslanma (M/M₀) – Dış Alan (B₀)',
          xLabel: 'Dış Manyetik Alan B₀ (mT)',
          yLabel: 'M / M₀',
          xMin: 0,
          xMax: 100,
          yMin: bnd.yMin,
          yMax: bnd.yMax,
          color: s.mat.accent,
          curveFn: fn,
          point: { x: st.bExt, y: s.mRel }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.0, '', 8.4);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveMagMaterial(st.mat, st.bExt, st.tempC);
      const phase = Number(st.phase) || 0;
      const heatFrac = clamp((st.tempC - 25) / 875, 0, 1);

      const frame = lab.drawScienceFrame(-7.1, 3.8, 7.1, -3.28, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#060c1a' : '#f1f5f9',
        dark ? '#0f172a' : '#f8fafc',
        dark ? '#040812' : '#e2e8f0',
        0.58
      );
      lab.drawLabBench(-2.05, -7.2, 7.2, { material: 'steel', thickness: 0.42 });

      const midX = fx + fw * 0.5;
      const midY = lab.toScreen(0, -0.05).y;
      const benchY = lab.toScreen(0, -2.05).y;
      const poleW = clamp(fw * 0.115, 68, 92);
      const poleH = clamp(fh * 0.48, 138, 178);
      const poleLX = fx + 22;
      const poleRX = fx + fw - 22 - poleW;
      const barW = clamp(fw * 0.34, 210, 276);
      const barH = clamp(fh * 0.25, 76, 98);
      const barX = midX - barW * 0.5;
      const barY = midY - barH * 0.5;

      // Ambient thermal aura behind sample when heated near/above Curie temperature
      if (heatFrac > 0.12) {
        lab.drawHeatGlow(0, -0.05, 2.3 + heatFrac * 0.9, heatFrac * 0.92);
      }

      // Soft elliptical contact shadows under electromagnet poles and specimen pedestal
      drawContactShadow(ctx, poleLX + poleW * 0.5, benchY + 2, poleW * 0.52, 6, 0.38);
      drawContactShadow(ctx, poleRX + poleW * 0.5, benchY + 2, poleW * 0.52, 6, 0.38);
      drawContactShadow(ctx, midX, benchY + 2, barW * 0.46, 6.5, 0.32);

      // Pedestal stands anchoring specimen cleanly onto steel lab bench
      drawMetalRect(ctx, midX - 24, barY + barH, 48, Math.max(8, benchY - (barY + barH)), { tone: 'anodized', dir: 'h', radius: 3 });
      drawMetalRect(ctx, midX - 42, benchY - 7, 84, 8, { tone: 'steel', radius: 2.5 });

      // Smooth deflected external magnetic field streamlines (multi-pass glow + directional arrowheads)
      const bVis = clamp(st.bExt / 100, 0.12, 1);
      const lineCount = 7;
      const xStart = poleLX + poleW;
      const xEnd = poleRX;
      for (let i = 0; i < lineCount; i++) {
        const u = (i - (lineCount - 1) * 0.5) / ((lineCount - 1) * 0.5); // -1 .. +1
        const yEdge = midY + u * (poleH * 0.45);
        const pull = s.deflect * u * (poleH * 0.34);
        const yMid = yEdge - pull;

        ctx.beginPath();
        ctx.moveTo(xStart, yEdge);
        ctx.bezierCurveTo(
          xStart + (midX - xStart) * 0.52, yEdge,
          midX - barW * 0.54, yMid,
          midX, yMid
        );
        ctx.bezierCurveTo(
          midX + barW * 0.54, yMid,
          xEnd - (xEnd - midX) * 0.52, yEdge,
          xEnd, yEdge
        );
        const lCol = s.deflect < -0.05 ? PALETTE.cyan : s.deflect > 0.35 ? PALETTE.emerald : PALETTE.amber;
        ctx.strokeStyle = rgbaFromHex(lCol, bVis * (dark ? 0.24 : 0.18));
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.strokeStyle = rgbaFromHex(toneColor(lCol, dark), 0.36 + bVis * 0.58);
        ctx.lineWidth = 1.85;
        ctx.stroke();

        // Directional flow chevron slightly left and right of sample
        for (const xf of [0.22, 0.78]) {
          const ax = xStart + (xEnd - xStart) * xf;
          const ay = yEdge + (yMid - yEdge) * 0.42;
          ctx.fillStyle = toneColor(lCol, dark);
          ctx.beginPath();
          ctx.moveTo(ax + 5, ay);
          ctx.lineTo(ax - 3.5, ay - 3.5);
          ctx.lineTo(ax - 3.5, ay + 3.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Heavy beveled electromagnet pole yokes (Ruby N left, Cobalt S right) with mounting rivets
      const drawPole = (x, label, topC, midC, botC) => {
        drawMetalRect(ctx, x + 8, midY + poleH * 0.5 - 2, poleW - 16, Math.max(8, benchY - (midY + poleH * 0.5 - 2)), { tone: 'dark', radius: 2 });
        const pg = ctx.createLinearGradient(0, midY - poleH * 0.5, 0, midY + poleH * 0.5);
        pg.addColorStop(0, topC);
        pg.addColorStop(0.45, midC);
        pg.addColorStop(1, botC);
        ctx.fillStyle = pg;
        rrect(ctx, x, midY - poleH * 0.5, poleW, poleH, 10);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        rrect(ctx, x + 3, midY - poleH * 0.5 + 3, poleW - 6, poleH * 0.22, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = 1.4;
        rrect(ctx, x, midY - poleH * 0.5, poleW, poleH, 10);
        ctx.stroke();
        for (const [rx, ry] of [[x + 11, midY - poleH * 0.5 + 11], [x + poleW - 11, midY - poleH * 0.5 + 11], [x + 11, midY + poleH * 0.5 - 11], [x + poleW - 11, midY + poleH * 0.5 - 11]]) {
          drawBrassPin(ctx, rx, ry, 3.2, 'steel');
        }
        ctx.font = '800 30px "Outfit", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + poleW * 0.5, midY);
        ctx.textBaseline = 'alphabetic';
      };
      drawPole(poleLX, 'N', '#f87171', '#dc2626', '#7f1d1d');
      drawPole(poleRX, 'S', '#60a5fa', '#2563eb', '#1e3a8a');

      // Specimen shaded metallic block + Weiss magnetic domain grid for ferromagnetic materials below T_C
      ctx.save();
      rrect(ctx, barX, barY, barW, barH, 11);
      const baseC = dark ? s.mat.darkTint : s.mat.tint;
      const bgS = ctx.createLinearGradient(0, barY, 0, barY + barH);
      bgS.addColorStop(0, mixHex(baseC, [255, 255, 255], 0.28));
      bgS.addColorStop(0.5, mixHex(baseC, [249, 115, 22], heatFrac * 0.34));
      bgS.addColorStop(1, mixHex(baseC, [15, 23, 42], 0.36));
      ctx.fillStyle = bgS;
      ctx.fill();
      ctx.clip();

      const isFerroOrdered = (st.mat === 'ferro' || st.mat === 'nickel') && st.tempC < (s.mat.curieC || 0);
      if (isFerroOrdered) {
        ctx.strokeStyle = dark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(5, 150, 105, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 3]);
        for (let c = 1; c < 5; c++) {
          const dx = barX + (barW * c) / 5;
          ctx.beginPath(); ctx.moveTo(dx, barY); ctx.lineTo(dx + (c % 2 ? 6 : -6), barY + barH); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(barX, midY); ctx.lineTo(barX + barW, midY); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Bi-color 3D atomic magnetic dipole compass needles with thermal jitter
      const cols = 5, rows = 3;
      const targetAng = s.order < 0 ? Math.PI : 0;
      const align = Math.abs(s.order);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const seed = r * 7.3 + c * 4.1 + 1.2;
          const randAng = Math.sin(seed * 3.7) * Math.PI + Math.sin(phase * (2.6 + s.jitter * 10) + seed) * (0.2 + s.jitter * 1.15);
          const ang = targetAng * align + randAng * (1 - align);
          const cx = barX + ((c + 0.5) / cols) * barW;
          const cy = barY + ((r + 0.5) / rows) * barH;
          const nLen = 12;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.moveTo(nLen, 0); ctx.lineTo(0, -3.5); ctx.lineTo(0, 3.5); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#3b82f6';
          ctx.beginPath(); ctx.moveTo(-nLen, 0); ctx.lineTo(0, -3.5); ctx.lineTo(0, 3.5); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath(); ctx.arc(0, 0, 1.9, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
      ctx.strokeStyle = toneColor(s.mat.accent, dark);
      ctx.lineWidth = 2;
      rrect(ctx, barX, barY, barW, barH, 11);
      ctx.stroke();

      // Induced pole pills on left/right faces of specimen when external B > 2 mT
      if (st.bExt > 2) {
        const leftPol = s.order < 0 ? 'n' : 's';
        const rightPol = s.order < 0 ? 's' : 'n';
        drawPill(ctx, barX - 15, midY, leftPol.toUpperCase(), leftPol === 'n' ? '#ef4444' : '#3b82f6', true, { fontSize: 10, height: 20, padX: 6 });
        drawPill(ctx, barX + barW + 15, midY, rightPol.toUpperCase(), rightPol === 'n' ? '#ef4444' : '#3b82f6', true, { fontSize: 10, height: 20, padX: 6 });
      }

      // Twin top digital LCD meters (μ_r and Temperature / Curie ratio)
      const mW = clamp(fw * 0.21, 134, 170);
      drawDigitalMeter(ctx, fx + 16, fy + 12, mW, 56, {
        title: 'BAĞIL GEÇİRGENLİK μᵣ',
        value: s.muR > 10 ? fmt(s.muR, 0) : fmt(s.muR, 5),
        unit: '',
        accent: s.mat.accent,
        dark,
        radius: 8
      });
      drawDigitalMeter(ctx, fx + fw - mW - 16, fy + 12, mW, 56, {
        title: s.mat.curieC ? `SICAKLIK (T_C=${s.mat.curieC}°C)` : 'SICAKLIK',
        value: fmt(st.tempC, 0),
        unit: '°C',
        accent: s.mat.curieC && st.tempC >= s.mat.curieC ? PALETTE.red : PALETTE.amber,
        dark,
        radius: 8
      });

      drawPill(ctx, midX, fy + 26, `${s.mat.name}  ·  ${s.mat.chiText}`, s.mat.accent, dark, { fontSize: 10.6, height: 23, dot: true });
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `Dış Alan B₀ = ${fmt(st.bExt, 0)} mT`, midX, fy + 52);

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      drawPill(
        ctx, lab.toScreen(0, -3.74).x, lab.toScreen(0, -3.74).y,
        `Faz: ${s.phaseLabel}  ·  M_bağıl = ${s.mRel >= 0 ? '+' : ''}${fmt(s.mRel, 2)}  ·  ${s.deflect < -0.05 ? 'Alan çizgilerini hafifçe iter' : s.deflect > 0.35 ? 'Alan çizgilerini içine yoğunlaştırır' : 'Alan çizgilerini zayıfça toplar'}`,
        s.mat.accent, dark, { fontSize: 10.4, height: 24 }
      );
      ctx.restore();
      lab.registerScrubHandle(
        'mag_bext',
        -3.2,
        0.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.bExt;
          st.bExt = clamp(Math.round((base + dxPx * 0.55) / 2) * 2, 0, 100);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Dış alan B (mT)', getValue: () => st.bExt }
      );
      lab.registerScrubHandle(
        'mag_temp',
        1.2,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tempC;
          st.tempC = clamp(Math.round((base - dyPx * 4.2) / 10) * 10, 20, 900);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.orange, axis: 'y', hint: '↕ Sıcaklık T (°C)', getValue: () => st.tempC }
      );
    }
  },

  /* =========================================================================
   * 3. FİZ.11.3.5-zengin — Paralel Yüzlü Ortamda Yanal Kayma ve Refraktometre
   * ========================================================================= */
  {
    code: 'FİZ.11.3.5-zengin',
    outcomeCode: 'FİZ.11.3.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 11.3 Optik — Zenginleştirme: Paralel yüzlü ortamlarda ışığın kırılması, yanal kayma ve refraktometre',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: false,
    title: 'Paralel Yüzlü Ortamda Yanal Kayma ve Refraktometre',
    formula: 'n₁·sin(i) = n₂·sin(r)  |  d = t · sin(i − r) / cos(r)',
    skill: 'FBAB10 • Snell Yasasıyla Yanal Kayma ve Kırıcılık İndisi Ölçümü',
    outcome: 'Hava ortamından paralel yüzlü saydam bir levhaya eğik gelen ışının levhadan ilk doğrultusuna paralel çıktığını ve yanal kayma miktarının (d) levha kalınlığı, kırıcılık indisi ve gelme açısıyla nasıl değiştiğini analiz eder.',
    context: 'TYMM 11.3 zenginleştirme kapsamında, cam ve farklı Brix derişimli şeker çözeltilerinden geçen lazer ışınının yanal kayma mesafesi incelenerek gıda/kimya refraktometrelerinin ölçüm ilkesi kavranır.',
    guide: [
      'Gelme açısı i’yi 0° yaptığında kırılma açısının ve yanal kaymanın sıfırlandığını doğrula.',
      'Aynı cam kalınlığında i’yi 20°’den 75°’ye çıkararak çıkan ışının gelen doğrultuya daima paralel kaldığını, ancak yanal kayma d’nin hızla büyüdüğünü gözlemle.',
      'Ortamı "Saf Su" → "%20 Şeker" → "%50 Şeker" şeklinde değiştirerek çözünmüş şeker arttıkça n₂ ve yanal kaymanın nasıl arttığını (refraktometre ilkesi) takip et.'
    ],
    steps: [
      'Tahmin Et: Levha kalınlığı t iki katına çıkarıldığında (i ve n₂ sabit) yanal kayma d nasıl değişir?',
      'Gözle: Ortam kırıcılık indisini ve gelme açısını değiştirip kumpas göstergesini ve d–i grafiğini izle.',
      'Açıkla: Paralel yüzlü ortamdan çıkan ışının doğrultusunun neden gelen ışınla aynı (sapma açısı 0°) olduğunu Snell yasasıyla göster.'
    ],
    misconception: 'Paralel yüzlü kalın bir camdan geçen ışının çıkış açısının gelme açısından farklı olacağı sanılır. İki yüzey paralel ve giriş–çıkış ortamları aynı (hava) olduğu için ikinci kırılma ilkini tam tersine çevirir; ışın yön değiştirmez, yalnızca paralel ötelenir.',
    boundary: 'Tek renkli (monokromatik) lazer ışını varsayıldığı için renk dağılması (dispersiyon) ve yüzey yansımaları gösterilmemiştir; dış ortam havadır (n₁ = 1,00).',
    legend: [
      { color: PALETTE.red, label: 'Lazer Işını' },
      { color: PALETTE.slate, label: 'İlk Doğrultu Uzantısı' },
      { color: PALETTE.emerald, label: 'Yanal Kayma (d)' }
    ],
    controls: [
      {
        id: 'medium',
        label: 'Ortam (Refraktometre Hücresi)',
        type: 'select',
        default: 'glass',
        options: [
          { value: 'water', label: 'Saf Su (n = 1,33)' },
          { value: 'sugar20', label: '%20 Şeker Çözeltisi (n = 1,36)' },
          { value: 'sugar50', label: '%50 Şeker Çözeltisi (n = 1,42)' },
          { value: 'glass', label: 'Crown Cam (n = 1,52)' },
          { value: 'flint', label: 'Flint Cam (n = 1,65)' },
          { value: 'diamond', label: 'Elmas (n = 2,42)' }
        ]
      },
      { id: 'incDeg', label: 'Gelme Açısı (i)', min: 0, max: 80, step: 1, default: 45, unit: '°' },
      { id: 'thickCm', label: 'Levha Kalınlığı (t)', min: 2, max: 12, step: 0.5, default: 6, unit: 'cm' }
    ],
    presets: [
      { label: 'Crown Cam · 45°', values: { medium: 'glass', incDeg: 45, thickCm: 6 } },
      { label: 'Dik Geliş (d = 0)', values: { medium: 'glass', incDeg: 0, thickCm: 6 } },
      { label: 'Şeker Çözeltisi (%50)', values: { medium: 'sugar50', incDeg: 60, thickCm: 8 } },
      { label: 'Elmas · Geniş Kayma', values: { medium: 'diamond', incDeg: 65, thickCm: 7 } }
    ],
    probe: {
      question: 'Hava ortamındaki paralel yüzlü bir cam bloğa 50° gelme açısıyla giren tek renkli ışık ışını, bloğun karşı yüzeyinden havaya kaç derecelik açıyla çıkar?',
      options: ['30°', '40°', '50°', '60°'],
      correct: 2,
      explanation: 'İlk yüzeyde n_hava·sin(i) = n_cam·sin(r), paralel ikinci yüzeyde n_cam·sin(r) = n_hava·sin(e) yazılır. Dolayısıyla çıkış açısı e = i = 50° olur.'
    },
    init() {},
    onControlChange() {},
    update() {},
    measure(st) {
      const s = solveParallelSlab(st.medium, st.incDeg, st.thickCm);
      const fn = (ang) => solveParallelSlab(st.medium, ang, st.thickCm).dCm;
      const b = sampleBounds(fn, 0, 80, [0, st.thickCm]);
      return {
        metrics: [
          { label: 'Yanal Kayma (d)', value: fmt(s.dCm, 2), unit: 'cm' },
          { label: 'Kırılma Açısı (r)', value: fmt(s.rDeg, 1), unit: '°' },
          { label: 'Kırıcılık İndisi (n₂)', value: fmt(s.med.n, 2), unit: '' },
          { label: 'Işık Hızı (v)', value: fmt(s.speed10e8, 2), unit: '×10⁸ m/s' }
        ],
        headers: ['Ortam', 'n₂', 'i (°)', 'r (°)', 't (cm)', 'd (cm)'],
        row: [s.med.name, fmt(s.med.n, 2), fmt(st.incDeg, 0), fmt(s.rDeg, 1), fmt(st.thickCm, 1), fmt(s.dCm, 2)],
        plot: {
          title: 'Yanal Kayma (d) – Gelme Açısı (i)',
          xLabel: 'Gelme Açısı i (°)',
          yLabel: 'Yanal Kayma d (cm)',
          xMin: 0,
          xMax: 80,
          yMin: 0,
          yMax: Math.max(2, b.yMax),
          color: PALETTE.emerald,
          curveFn: fn,
          point: { x: st.incDeg, y: s.dCm }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveParallelSlab(st.medium, st.incDeg, st.thickCm);

      const frame = lab.drawScienceFrame(-7.15, 3.85, 7.15, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Precision dark/light optical breadboard surface with faint metric threaded-hole dots
      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#050b16' : '#f1f5f9',
        dark ? '#0a1324' : '#f8fafc',
        dark ? '#030712' : '#e2e8f0',
        0.55
      );
      ctx.fillStyle = dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(71, 85, 105, 0.14)';
      for (let gx = fx + 22; gx < fx + fw - 12; gx += 28) {
        for (let gy = fy + 22; gy < fy + fh - 12; gy += 28) {
          ctx.beginPath(); ctx.arc(gx, gy, 1.15, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Horizontal optical parallel slab geometry centered slightly left of refractometer LCD
      const cxW = -1.25;
      const halfT = clamp(0.45 + (st.thickCm / 12) * 1.25, 0.5, 1.72);
      const slabX1W = cxW - 4.55;
      const slabX2W = cxW + 4.35;
      const sTL = lab.toScreen(slabX1W, halfT);
      const sBR = lab.toScreen(slabX2W, -halfT);
      const slabW = sBR.x - sTL.x;
      const slabH = sBR.y - sTL.y;

      // Soft shadow + photorealistic tinted dielectric glass slab + brass side clamping stops
      drawContactShadow(ctx, (sTL.x + sBR.x) * 0.5, sBR.y + 8, slabW * 0.49, 7, dark ? 0.42 : 0.18);
      drawGlassSlab(ctx, sTL.x, sTL.y, slabW, slabH, { tint: s.med.edge, radius: 5, dark, opacity: 0.96, streaks: true });
      drawMetalRect(ctx, sTL.x - 10, sTL.y + 4, 11, slabH - 8, { tone: 'brass', dir: 'h', radius: 2.5, bevel: true });
      drawMetalRect(ctx, sBR.x - 1, sTL.y + 4, 11, slabH - 8, { tone: 'brass', dir: 'h', radius: 2.5, bevel: true });

      // Exact ray coordinates in world units
      const entryX = cxW - 0.85;
      const entryY = halfT;
      const tWorld = 2 * halfT;
      const exitX = entryX + tWorld * Math.tan(s.rRad);
      const exitY = -halfT;
      const rayLen = 2.55;
      const srcX = entryX - rayLen * Math.sin(s.iRad);
      const srcY = entryY + rayLen * Math.cos(s.iRad);
      const outX = exitX + rayLen * Math.sin(s.iRad);
      const outY = exitY - rayLen * Math.cos(s.iRad);
      const refX = entryX + 2.0 * Math.sin(s.iRad);
      const refY = entryY + 2.0 * Math.cos(s.iRad);

      const pSrc = lab.toScreen(srcX, srcY);
      const pEn = lab.toScreen(entryX, entryY);
      const pEx = lab.toScreen(exitX, exitY);
      const pOut = lab.toScreen(outX, outY);
      const pRef = lab.toScreen(refX, refY);

      // Dashed optical surface normals at entry and exit points
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.42)';
      ctx.lineWidth = 1.25;
      const nEnT = lab.toScreen(entryX, halfT + 1.85), nEnB = lab.toScreen(entryX, -halfT - 0.35);
      const nExT = lab.toScreen(exitX, halfT + 0.25), nExB = lab.toScreen(exitX, -halfT - 1.85);
      ctx.beginPath();
      ctx.moveTo(nEnT.x, nEnT.y); ctx.lineTo(nEnB.x, nEnB.y);
      ctx.moveTo(nExT.x, nExT.y); ctx.lineTo(nExB.x, nExB.y);
      ctx.stroke();
      ctx.restore();

      // Translucent goniometer protractor ring around entry refraction point
      const gR = 46;
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(51, 65, 85, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(pEn.x, pEn.y, gR, 0, Math.PI * 2); ctx.stroke();
      for (let a = 0; a < 360; a += 15) {
        const ar = a * DEG;
        ctx.beginPath();
        ctx.moveTo(pEn.x + Math.cos(ar) * (gR - (a % 30 === 0 ? 6 : 3)), pEn.y + Math.sin(ar) * (gR - (a % 30 === 0 ? 6 : 3)));
        ctx.lineTo(pEn.x + Math.cos(ar) * gR, pEn.y + Math.sin(ar) * gR);
        ctx.stroke();
      }

      // Shaded incidence (i), refraction (r), and exit (e) angle wedges
      if (st.incDeg > 2) {
        // Incidence angle above top face (left of upward normal -PI/2)
        ctx.fillStyle = rgbaFromHex('#ef4444', 0.22);
        ctx.beginPath();
        ctx.moveTo(pEn.x, pEn.y);
        ctx.arc(pEn.x, pEn.y, 34, -Math.PI / 2 - s.iRad, -Math.PI / 2);
        ctx.closePath(); ctx.fill();
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = dark ? '#fca5a5' : '#b91c1c';
        ctx.textAlign = 'center';
        ctx.fillText(`i=${fmt(st.incDeg, 0)}°`, pEn.x - Math.sin(s.iRad * 0.5) * 48 - 10, pEn.y - Math.cos(s.iRad * 0.5) * 44);

        // Refraction angle inside slab (right of downward normal +PI/2)
        ctx.fillStyle = rgbaFromHex('#fbbf24', 0.26);
        ctx.beginPath();
        ctx.moveTo(pEn.x, pEn.y);
        ctx.arc(pEn.x, pEn.y, 32, Math.PI / 2 - s.rRad, Math.PI / 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = dark ? '#fde68a' : '#b45309';
        ctx.fillText(`r=${fmt(s.rDeg, 1)}°`, pEn.x + Math.sin(s.rRad * 0.5) * 46 + 14, pEn.y + Math.cos(s.rRad * 0.5) * 44);
      }

      // Unrefracted dashed straight continuation & exact perpendicular lateral shift (d) bracket
      const ghostX = entryX + (tWorld + rayLen * 0.72 * Math.cos(s.iRad)) * Math.tan(s.iRad);
      const ghostY = exitY - rayLen * 0.72 * Math.cos(s.iRad);
      const pGh = lab.toScreen(ghostX, ghostY);
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = dark ? 'rgba(248, 113, 113, 0.48)' : 'rgba(220, 38, 38, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pEn.x, pEn.y); ctx.lineTo(pGh.x, pGh.y); ctx.stroke();
      ctx.restore();

      if (s.dCm > 0.15) {
        // Foot of perpendicular from exit point (exitX, exitY) onto straight unrefracted ray through (entryX, entryY)
        const dxU = Math.sin(s.iRad), dyU = -Math.cos(s.iRad);
        const proj = (exitX - entryX) * dxU + (exitY - entryY) * dyU;
        const footX = entryX + proj * dxU;
        const footY = entryY + proj * dyU;
        const pFoot = lab.toScreen(footX, footY);
        drawArrowPx(ctx, pEx.x, pEx.y, pFoot.x, pFoot.y, PALETTE.emerald, 2.4, 6.5, { outline: true });
        drawPill(ctx, (pEx.x + pFoot.x) * 0.5 + 28, (pEx.y + pFoot.y) * 0.5 - 6, `d=${fmt(s.dCm, 2)} cm`, PALETTE.emerald, dark, { fontSize: 9.8, height: 19, padX: 6, mono: true });
      }

      // Faint Fresnel surface reflection ghost beam
      const fresnel = clamp(0.08 + Math.pow(st.incDeg / 90, 3) * 0.45, 0.08, 0.52);
      ctx.strokeStyle = `rgba(248, 113, 113, ${fresnel * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(pEn.x, pEn.y); ctx.lineTo(pRef.x, pRef.y); ctx.stroke();

      // Multi-pass volumetric laser rays (outer halo + crisp crimson + incandescent white core)
      const drawLaserSeg = (a, b, alpha = 1) => {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.26 * alpha})`;
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.92 * alpha})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.strokeStyle = `rgba(254, 242, 242, ${0.92 * alpha})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
      };
      drawLaserSeg(pSrc, pEn, 1);
      drawLaserSeg(pEn, pEx, 0.92);
      drawLaserSeg(pEx, pOut, 0.96);

      // Glowing refraction scatter sparkles on top/bottom air-glass boundaries
      drawShadedSphere(ctx, pEn.x, pEn.y, 4.2, '#ef4444', { glow: 0.9 });
      drawShadedSphere(ctx, pEx.x, pEx.y, 4.0, '#ef4444', { glow: 0.8 });

      // Precision laser emitter housing aligned cleanly along entry beam angle
      const beamAngWorld = Math.atan2(entryY - srcY, entryX - srcX);
      lab.drawLaserHousing(srcX, srcY, beamAngWorld, '#ef4444', 0.88);

      // Slab thickness dimension bracket
      drawDimBracket(ctx, sTL.x + 26, sTL.y, sTL.x + 26, sBR.y, `t = ${fmt(st.thickCm, 1)} cm`, s.med.edge, dark, 0);

      // Medium caption pill inside left corner of slab
      drawPill(ctx, sTL.x + 70, sTL.y + slabH * 0.5, `${s.med.name}`, s.med.edge, true, { align: 'left', fontSize: 10.2, height: 21 });

      // Right-side digital benchtop refractometer LCD housing
      const rW = clamp(fw * 0.22, 146, 184);
      const rX = fx + fw - rW - 14;
      drawDigitalMeter(ctx, rX, fy + 16, rW, 82, {
        title: 'REFRAKTOMETRE n₂',
        value: fmt(s.med.n, 2),
        unit: '',
        sub: `${s.med.brix} · v = ${fmt(s.speed10e8, 2)}×10⁸ m/s`,
        accent: s.med.edge,
        dark,
        radius: 10
      });
      drawDigitalMeter(ctx, rX, fy + 110, rW, 74, {
        title: 'YANAL KAYMA d',
        value: fmt(s.dCm, 2),
        unit: 'cm',
        sub: `Ortam içi yol L = ${fmt(s.pathCm, 1)} cm`,
        accent: PALETTE.emerald,
        dark,
        radius: 10
      });

      drawPill(ctx, fx + 14, fy + 22, 'Snell Yasası · n₁ sin i = n₂ sin r (Çıkan ışın gelene paraleldir)', PALETTE.red, dark, { align: 'left', fontSize: 10, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, `i = ${fmt(st.incDeg, 0)}°  →  r = ${fmt(s.rDeg, 1)}°  →  e = ${fmt(st.incDeg, 0)}°  ·  Yanal Kayma d = ${fmt(s.dCm, 2)} cm`, PALETTE.emerald, dark, { fontSize: 10.6, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'slab_inc',
        -4.4,
        1.4,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.incDeg;
          st.incDeg = clamp(Math.round(base - dyPx * 0.4), 0, 80);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Gelme açısı i (°)', getValue: () => st.incDeg }
      );
      lab.registerScrubHandle(
        'slab_thick',
        0,
        -1.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.thickCm;
          st.thickCm = clamp(Math.round((base + dxPx / 20) * 2) / 2, 2, 12);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Kalınlık (cm)', getValue: () => st.thickCm }
      );
    }
  },

  /* =========================================================================
   * 4. FİZ.11.3.10-zengin — Kepler Teleskobu ve Mikroskop (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.11.3.10-zengin',
    outcomeCode: 'FİZ.11.3.10',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 11.3 Optik — ★ Fen Lisesi Zenginleştirme: Birden fazla optik aletle teleskop ve mikroskop modelleme',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: false,
    title: 'Birleşik Optik Sistem: Kepler Teleskobu ve Mikroskop',
    formula: 'Teleskop: |M| = f_obj / f_ok  |  Mikroskop: |M| ≈ (Δ / f_obj)·(25 / f_ok)',
    skill: 'FBAB8 • İki İnce Kenarlı Mercekle Açısal Büyütme Modelleme',
    outcome: 'Objektif ve göz merceğinden (oküler) oluşan Kepler teleskobu ile bileşik mikroskopta ara gerçek görüntünün ikinci mercek için cisim işlevi görmesini ve toplam büyütmenin odak uzaklıklarına bağlılığını analiz eder.',
    context: 'TYMM 11.3 yıldızlı zenginleştirme kapsamında, aynı iki yakınsak mercek düzeneğinin uzak gök cisimlerini açısal olarak büyüten teleskoba ve yakın küçük cisimleri büyüten mikroskoba nasıl dönüştüğü karşılaştırılır.',
    guide: [
      'Kepler teleskobu modunda objektif odağını büyütüp göz merceği odağını küçülterek açısal büyütmenin |M| = f_obj / f_ok oranıyla nasıl arttığını gözlemle.',
      'Ortak odak noktasında (F₁′ = F₂) oluşan gerçek ara görüntünün ters oluşuna dikkat et; göz merceği bunu daha büyük ve ters sanal görüntüye dönüştürür.',
      'Aracı "Bileşik Mikroskop" yap: bu kez kısa odaklı objektif küçük cismin büyütülmüş gerçek ara görüntüsünü tüp içinde oluşturur, oküler ise bunu büyüteç gibi katlar.'
    ],
    steps: [
      'Tahmin Et: Kepler teleskobunda daha yüksek büyütme için objektif odağı uzun mu yoksa kısa mı olmalıdır? Peki mikroskopta?',
      'Gözle: Her iki modda f₂’yi azaltarak sağ üstteki göz merceği önizlemesi ve |M|–f₂ grafiğindeki değişimi izle.',
      'Açıkla: Hem teleskopta hem mikroskopta ikinci merceğin (oküler) neden büyüteç gibi çalıştığını ışın çizimleriyle gerekçelendir.'
    ],
    misconception: 'Teleskobun ve mikroskobun her ikisinde de yüksek büyütme için uzun odaklı objektif gerektiği düşünülür. Oysa teleskopta |M| ∝ f_obj (uzun odak büyütür), mikroskopta ise |M| ∝ 1/f_obj (çok kısa odak büyütür).',
    boundary: 'İnce mercek ve paraksiyel ışın yaklaşıklığı kullanılır; göz sonsuzda rahat uyum (D_n = 25 cm) durumundadır. Diyagram tüm aralıklarda okunaklı kalması için orantılı optik ölçekle çizilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Objektif / Oküler Mercek' },
      { color: PALETTE.amber, label: 'Üst Işın Demeti' },
      { color: PALETTE.emerald, label: 'Merkez / Alt Işın' },
      { color: PALETTE.violet, label: 'Ara Gerçek Görüntü' }
    ],
    controls: [
      {
        id: 'inst',
        label: 'Optik Alet Türü',
        type: 'select',
        default: 'telescope',
        options: [
          { value: 'telescope', label: 'Kepler Astronomik Teleskobu' },
          { value: 'microscope', label: 'Bileşik Işık Mikroskobu' }
        ]
      },
      { id: 'f1', label: 'Objektif Ölçeği (T:cm / M:×0,05)', min: 20, max: 80, step: 5, default: 60, unit: '' },
      { id: 'f2', label: 'Göz Merceği Odağı (f_ok)', min: 2, max: 10, step: 0.5, default: 5, unit: 'cm' },
      { id: 'tube', label: 'Mikroskop Tüp Aralığı (Δ)', min: 10, max: 24, step: 1, default: 16, unit: 'cm', visibleWhen: (st) => st.inst === 'microscope' }
    ],
    presets: [
      { label: 'Kepler · 12× Gözlem', values: { inst: 'telescope', f1: 60, f2: 5, tube: 16 } },
      { label: 'Kepler · 32× Gezegen', values: { inst: 'telescope', f1: 80, f2: 2.5, tube: 16 } },
      { label: 'Mikroskop · 40× Hücre', values: { inst: 'microscope', f1: 40, f2: 5, tube: 16 } },
      { label: 'Mikroskop · 160× Yüksek', values: { inst: 'microscope', f1: 20, f2: 2.5, tube: 16 } }
    ],
    probe: {
      question: 'Objektif odak uzaklığı f_obj = 75 cm ve göz merceği odak uzaklığı f_ok = 2,5 cm olan bir Kepler teleskobunun rahat bakıştaki tüp uzunluğu ve açısal büyütme büyüklüğü nedir?',
      options: ['72,5 cm · 15×', '77,5 cm · 30×', '75 cm · 25×', '100 cm · 30×'],
      correct: 1,
      explanation: 'Afokal Kepler teleskobunda odak noktaları çakışır: L = f_obj + f_ok = 77,5 cm ve |M| = f_obj / f_ok = 75 / 2,5 = 30×.'
    },
    init() {},
    onControlChange() {},
    update() {},
    measure(st) {
      const s = solveCompoundOptic(st.inst, st.f1, st.f2, st.tube);
      const fn = (fe) => solveCompoundOptic(st.inst, st.f1, fe, st.tube).magAbs;
      const b = sampleBounds(fn, 2, 10, [0, s.magAbs]);
      return {
        metrics: [
          { label: 'Toplam Büyütme |M|', value: `${fmt(s.magAbs, 1)}×`, unit: '' },
          { label: 'Objektif f_obj', value: fmt(s.fObjCm, s.isScope ? 0 : 1), unit: 'cm' },
          { label: 'Oküler f_ok', value: fmt(st.f2, 1), unit: 'cm' },
          { label: 'Mercek Aralığı', value: fmt(s.totalLenCm, 1), unit: 'cm' }
        ],
        headers: ['Alet', 'f_obj (cm)', 'f_ok (cm)', 'L (cm)', 'Büyütme |M|', 'Yönelim'],
        row: [s.isScope ? 'Kepler Teleskobu' : 'Bileşik Mikroskop', fmt(s.fObjCm, s.isScope ? 0 : 1), fmt(st.f2, 1), fmt(s.totalLenCm, 1), `${fmt(s.magAbs, 1)}×`, 'Ters · Sanal'],
        plot: {
          title: 'Büyütme |M| – Göz Merceği Odağı (f_ok)',
          xLabel: 'Göz Merceği Odağı f_ok (cm)',
          yLabel: 'Toplam Büyütme |M| (×)',
          xMin: 2,
          xMax: 10,
          yMin: 0,
          yMax: Math.max(10, b.yMax),
          color: PALETTE.violet,
          curveFn: fn,
          point: { x: st.f2, y: s.magAbs }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.6, '', 8.6);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveCompoundOptic(st.inst, st.f1, st.f2, st.tube);

      const frame = lab.drawScienceFrame(-7.35, 3.85, 7.35, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#050b16' : '#f1f5f9',
        dark ? '#0c1526' : '#f8fafc',
        dark ? '#040812' : '#e2e8f0',
        0.6
      );

      // Grounded studio optical bench & extruded millimeter optical rail
      lab.drawLabBench(-2.08, -7.4, 3.65, { material: 'steel', thickness: 0.42 });
      const railL = lab.toScreen(-6.9, -1.68).x;
      const railR = lab.toScreen(3.15, -1.68).x;
      const railY = lab.toScreen(0, -1.68).y;
      drawOpticalRail(ctx, railL, railR, railY, 18, dark, 36);

      const axisYW = 0.25;
      const axisY = lab.toScreen(0, axisYW).y;
      const objXW = -3.35;
      const eyeSpan = s.isScope
        ? clamp(2.8 + (s.totalLenCm - 22) * 0.042, 2.8, 5.15)
        : clamp(3.0 + (st.tube - 8) * 0.14, 3.0, 5.15);
      const eyeXW = objXW + eyeSpan;
      const objPx = lab.toScreen(objXW, axisYW);
      const eyePx = lab.toScreen(eyeXW, axisYW);
      const lensH = 122;
      const eyeH = 88;

      // Translucent cutaway instrument barrel enclosing objective and eyepiece
      ctx.save();
      const tubeG = ctx.createLinearGradient(0, axisY - lensH * 0.56, 0, axisY + lensH * 0.56);
      if (s.isScope) {
        tubeG.addColorStop(0, dark ? 'rgba(217, 119, 6, 0.26)' : 'rgba(180, 83, 9, 0.18)');
        tubeG.addColorStop(0.5, 'rgba(15, 23, 42, 0.06)');
        tubeG.addColorStop(1, dark ? 'rgba(120, 53, 15, 0.30)' : 'rgba(146, 64, 14, 0.22)');
      } else {
        tubeG.addColorStop(0, dark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(71, 85, 105, 0.16)');
        tubeG.addColorStop(0.5, 'rgba(15, 23, 42, 0.05)');
        tubeG.addColorStop(1, dark ? 'rgba(71, 85, 105, 0.28)' : 'rgba(51, 65, 85, 0.20)');
      }
      ctx.fillStyle = tubeG;
      ctx.beginPath();
      ctx.moveTo(objPx.x - 10, axisY - lensH * 0.54);
      ctx.lineTo(eyePx.x + 12, axisY - eyeH * 0.54);
      ctx.lineTo(eyePx.x + 12, axisY + eyeH * 0.54);
      ctx.lineTo(objPx.x - 10, axisY + lensH * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = s.isScope ? rgbaFromHex('#f59e0b', 0.42) : rgbaFromHex('#94a3b8', 0.42);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Principal optical axis dashed line
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(51, 65, 85, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(railL - 6, axisY);
      ctx.lineTo(railR + 18, axisY);
      ctx.stroke();
      ctx.restore();

      // Sliding anodized optical-rail carrier riders with brass thumbscrews
      const drawRider = (px, hLens, lbl) => {
        const stemTop = axisY + hLens * 0.5 + 3;
        drawMetalRect(ctx, px - 4, stemTop, 8, Math.max(8, railY - stemTop), { tone: 'steel', dir: 'h', radius: 1.5 });
        drawMetalRect(ctx, px - 18, railY - 6, 36, 16, { tone: 'anodized', radius: 3, bevel: true });
        drawBrassPin(ctx, px, railY + 2, 4.0, 'brass');
        ctx.font = '700 9.6px "Outfit", sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'center';
        drawRichCtxText(ctx, lbl, px, railY + 32);
      };
      drawRider(objPx.x, lensH, `Objektif (f₁=${fmt(s.fObjCm, s.isScope ? 0 : 1)}cm)`);
      drawRider(eyePx.x, eyeH, `Oküler (f₂=${fmt(st.f2, 1)}cm)`);

      // Intermediate real image horizontal screen location
      const ratioF = s.isScope
        ? clamp(s.fObjCm / Math.max(1, s.fObjCm + st.f2), 0.52, 0.84)
        : clamp((s.fObjCm + st.tube) / Math.max(1, s.totalLenCm), 0.60, 0.84);
      const focusX = objPx.x + (eyePx.x - objPx.x) * ratioF;
      const imgTipY = axisY + clamp(16 + (s.isScope ? 14 : Math.min(26, s.magObj * 2.1)), 16, 40);

      // Multi-pass volumetric optical rays (parallel tilted starlight for telescope; bright specimen cone for microscope)
      const drawRay = (pts, color) => {
        ctx.save();
        ctx.strokeStyle = rgbaFromHex(color, dark ? 0.25 : 0.16);
        ctx.lineWidth = 6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.strokeStyle = toneColor(color, dark);
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();
      };

      const fEyePx = Math.max(26, eyePx.x - focusX);
      const outSlope = (imgTipY - axisY) / fEyePx;

      if (s.isScope) {
        const slopeIn = (imgTipY - axisY) / Math.max(40, focusX - objPx.x);
        for (const [dy, col] of [[-40, '#38bdf8'], [0, '#fbbf24'], [40, '#34d399']]) {
          const yInL = axisY + dy - slopeIn * (objPx.x - (railL - 8));
          const yObj = axisY + dy;
          const yEye = imgTipY + ((imgTipY - yObj) / Math.max(18, focusX - objPx.x)) * (eyePx.x - focusX);
          const yOutR = yEye - outSlope * 62;
          drawRay([[railL - 8, yInL], [objPx.x, yObj], [focusX, imgTipY], [eyePx.x, clamp(yEye, axisY - eyeH * 0.45, axisY + eyeH * 0.45)], [eyePx.x + 62, clamp(yOutR, axisY - 68, axisY + 68)]], col);
        }
      } else {
        // Microscope glass specimen stage + warm glowing condenser lamp on left of objective
        const specX = objPx.x - 86;
        const specTopY = axisY - 14;
        const lampG = ctx.createRadialGradient(specX - 24, axisY, 2, specX - 24, axisY, 30);
        lampG.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        lampG.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = lampG;
        ctx.beginPath(); ctx.arc(specX - 24, axisY, 30, 0, Math.PI * 2); ctx.fill();
        drawGlassSlab(ctx, specX - 3, axisY - 34, 6, 68, { tint: '#38bdf8', radius: 1.5, dark, streaks: false });
        drawMetalRect(ctx, specX - 10, railY - 6, 20, 14, { tone: 'anodized', radius: 2 });
        drawMetalRect(ctx, specX - 2, axisY + 34, 4, Math.max(6, railY - (axisY + 34) - 5), { tone: 'steel', radius: 1 });
        drawArrowPx(ctx, specX, axisY, specX, specTopY, '#22c55e', 2.8, 6);

        for (const [dy, col] of [[-36, '#38bdf8'], [0, '#fbbf24'], [32, '#34d399']]) {
          const yObj = axisY + dy;
          const yEye = imgTipY + ((imgTipY - yObj) / Math.max(18, focusX - objPx.x)) * (eyePx.x - focusX);
          const yOutR = yEye - outSlope * 62;
          drawRay([[specX, specTopY], [objPx.x, yObj], [focusX, imgTipY], [eyePx.x, clamp(yEye, axisY - eyeH * 0.45, axisY + eyeH * 0.45)], [eyePx.x + 62, clamp(yOutR, axisY - 68, axisY + 68)]], col);
        }
      }

      // Inverted real intermediate image arrow + glowing shared focal marker
      drawArrowPx(ctx, focusX, axisY, focusX, imgTipY, PALETTE.red, 2.5, 6.5, { outline: true });
      drawShadedSphere(ctx, focusX, axisY, 4.2, PALETTE.amber, { glow: 0.65 });
      ctx.font = '700 9.4px "JetBrains Mono", monospace';
      ctx.fillStyle = toneColor(PALETTE.amber, dark);
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, s.isScope ? 'F₁ = F₂' : 'Ara Görüntü', focusX, axisY - 10);

      // Photorealistic curved Fresnel biconvex lenses mounted inside threaded bezel rings
      const drawBiconvex = (px, hL, thick, rimTone) => {
        const halfH = hL * 0.5;
        const lg = ctx.createLinearGradient(px - thick, 0, px + thick, 0);
        lg.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
        lg.addColorStop(0.32, 'rgba(224, 242, 254, 0.46)');
        lg.addColorStop(0.70, 'rgba(56, 189, 248, 0.28)');
        lg.addColorStop(1, 'rgba(186, 230, 253, 0.78)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(px, axisY - halfH);
        ctx.quadraticCurveTo(px + thick, axisY, px, axisY + halfH);
        ctx.quadraticCurveTo(px - thick, axisY, px, axisY - halfH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Threaded upper/lower bezel clamps
        drawMetalRect(ctx, px - 6, axisY - halfH - 5, 12, 8, { tone: rimTone, radius: 2 });
        drawMetalRect(ctx, px - 6, axisY + halfH - 3, 12, 8, { tone: rimTone, radius: 2 });
      };
      drawBiconvex(objPx.x, lensH, 16, s.isScope ? 'brass' : 'anodized');
      drawBiconvex(eyePx.x, eyeH, 13, s.isScope ? 'brass' : 'anodized');

      // Right machined circular eyepiece preview aperture (zoom scales smoothly with |M|)
      const eyeR = clamp(fw * 0.115, 58, 78);
      const apX = fx + fw - eyeR - 22;
      const apY = fy + fh * 0.40;
      drawContactShadow(ctx, apX, apY + eyeR + 6, eyeR * 0.78, 7, 0.42);
      // Outer bevel ring
      const ringG = ctx.createLinearGradient(apX - eyeR, apY - eyeR, apX + eyeR, apY + eyeR);
      ringG.addColorStop(0, s.isScope ? '#fde68a' : '#94a3b8');
      ringG.addColorStop(0.5, s.isScope ? '#b45309' : '#334155');
      ringG.addColorStop(1, s.isScope ? '#451a03' : '#0f172a');
      ctx.fillStyle = ringG;
      ctx.beginPath(); ctx.arc(apX, apY, eyeR + 7, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.beginPath(); ctx.arc(apX, apY, eyeR, 0, Math.PI * 2); ctx.clip();
      const zoom = s.isScope ? clamp(0.45 + s.magAbs / 24, 0.45, 1.85) : clamp(0.48 + s.magAbs / 180, 0.48, 1.85);
      if (s.isScope) {
        drawAtmosphere(ctx, apX - eyeR, apY - eyeR, eyeR * 2, eyeR * 2, '#02040a', '#070f24', '#0f172a', 0.55);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          ctx.arc(apX - eyeR + ((i * 37) % (eyeR * 2)), apY - eyeR + ((i * 53) % (eyeR * 2)), 0.7 + (i % 2) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Inverted ringed Saturn
        ctx.save();
        ctx.translate(apX, apY);
        ctx.rotate(Math.PI + 0.32);
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
        ctx.lineWidth = Math.max(2, 4.6 * zoom);
        ctx.beginPath(); ctx.ellipse(0, 0, 26 * zoom, 7.5 * zoom, 0, Math.PI, Math.PI * 2); ctx.stroke();
        drawShadedSphere(ctx, 0, 0, Math.max(4, 13 * zoom), '#eab308', { glow: 0.25, specular: 0.45 });
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.9)';
        ctx.lineWidth = Math.max(2, 4.6 * zoom);
        ctx.beginPath(); ctx.ellipse(0, 0, 26 * zoom, 7.5 * zoom, 0, 0, Math.PI); ctx.stroke();
        ctx.restore();
      } else {
        const cg = ctx.createRadialGradient(apX, apY, 4, apX, apY, eyeR);
        cg.addColorStop(0, '#ecfdf5');
        cg.addColorStop(0.75, '#a7f3d0');
        cg.addColorStop(1, '#065f46');
        ctx.fillStyle = cg;
        ctx.fillRect(apX - eyeR, apY - eyeR, eyeR * 2, eyeR * 2);
        // Inverted translucent plant cell + nucleus + chloroplasts
        ctx.save();
        ctx.translate(apX, apY);
        ctx.rotate(Math.PI);
        const cw = 34 * zoom, ch = 22 * zoom;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.36)';
        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 2.4;
        rrect(ctx, -cw, -ch, cw * 2, ch * 2, 10 * zoom);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.beginPath(); ctx.ellipse(5 * zoom, 1 * zoom, 15 * zoom, 9 * zoom, 0, 0, Math.PI * 2); ctx.fill();
        drawShadedSphere(ctx, -14 * zoom, -5 * zoom, Math.max(2.5, 6.2 * zoom), '#7c3aed', { specular: 0.4 });
        ctx.fillStyle = '#059669';
        for (const [ox, oy] of [[18, -10], [-6, 12], [20, 11], [-22, 8], [4, -13]]) {
          ctx.beginPath(); ctx.ellipse(ox * zoom, oy * zoom, 3.8 * zoom, 2.2 * zoom, 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      // Fine crosshair reticle inside eyepiece
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(apX - eyeR, apY); ctx.lineTo(apX + eyeR, apY); ctx.moveTo(apX, apY - eyeR); ctx.lineTo(apX, apY + eyeR); ctx.stroke();
      ctx.restore();

      ctx.font = '700 9.6px "Outfit", sans-serif';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'center';
      ctx.fillText('Oküler Görünümü (Ters)', apX, apY - eyeR - 12);

      // Digital magnification meter directly underneath circular eyepiece
      drawDigitalMeter(ctx, apX - eyeR - 4, apY + eyeR + 18, (eyeR + 4) * 2, 66, {
        title: 'TOPLAM BÜYÜTME |M|',
        value: fmt(s.magAbs, s.magAbs >= 20 ? 0 : 1) + '×',
        unit: '',
        sub: `Tüp L = ${fmt(s.totalLenCm, 1)} cm`,
        accent: PALETTE.emerald,
        dark,
        radius: 9
      });

      drawPill(ctx, fx + 14, fy + 22, s.isScope ? 'Kepler Teleskobu · M = −f₁ / f₂ (Ters, Sanal)' : 'Bileşik Mikroskop · M = −(L/f₁)·(25/f₂) (Ters, Sanal)', PALETTE.cyan, dark, { align: 'left', fontSize: 10.2, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, s.isScope ? `f₁ = ${fmt(s.fObjCm, 0)} cm  ·  f₂ = ${fmt(st.f2, 1)} cm  ·  Tüp Boyu = ${fmt(s.totalLenCm, 1)} cm  ·  |M| = ${fmt(s.magAbs, 1)}×` : `f₁ = ${fmt(s.fObjCm, 1)} cm  ·  m_obj = ${fmt(s.magObj, 1)}×  ·  m_ok = ${fmt(s.magEye, 1)}×  ·  Toplam |M| = ${fmt(s.magAbs, 0)}×`, PALETTE.emerald, dark, { fontSize: 10.5, height: 24 });
      ctx.restore();
      const instList = ['telescope', 'microscope'];
      const iIdx = Math.max(0, instList.indexOf(st.inst));
      lab.registerScrubHandle(
        'opt_f1',
        -3.2,
        -1.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.f1;
          st.f1 = clamp(Math.round((base + dxPx * 0.35) / 5) * 5, 20, 80);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Objektif odak f₁', getValue: () => st.f1 }
      );
      lab.registerScrubHandle(
        'opt_f2',
        3.2,
        -1.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.f2;
          st.f2 = clamp(Math.round((base + dxPx / 25) * 2) / 2, 2, 10);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Oküler odak f₂', getValue: () => st.f2 }
      );
      lab.registerScrubHandle(
        'opt_inst',
        0,
        2.3,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : iIdx;
          st.inst = instList[clamp(Math.round(base + dxPx / 48), 0, 1)];
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Teleskop / Mikroskop', getValue: () => iIdx }
      );
    }
  }
];
