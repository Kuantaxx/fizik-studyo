/**
 * TYMM Fizik Laboratuvarı — 12. Sınıf Ek Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.12.1.4-zengin : ★ Su Roketi Tasarımı (Basınç, Su Oranı ve İrtifa)
 *  - FİZ.12.3.7-zengin : ★ Ultrason Transdüseri ve Tıbbi Görüntüleme (Piezoelektrik)
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawArrowPx,
  drawAtmosphere,
  drawBrassPin,
  drawCard,
  drawContactShadow,
  drawDigitalMeter,
  drawGlassSlab,
  drawMetalRect,
  drawPill,
  rgbaFromHex,
  rrect,
  sampleBounds,
  toneColor
} from '../enrichment_helpers.js';

const G = CONST.g;
const P_ATM = CONST.P_atm;
const RHO_W = CONST.rho_water;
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

/* ---------- 1. Water rocket 80-step adiabatic expansion + quadratic drag solver ---------- */
function solveWaterRocket(pressureBar, waterFrac, nozzleMm, dryMassG) {
  const vBottle = 0.002; // 2 L PET bottle
  const gamma = 1.4;
  const cdNoz = 0.88;
  const areaBottle = Math.PI * 0.055 * 0.055; // Ø110 mm 2L bottle
  const kDrag = 0.5 * 1.225 * 0.45 * areaBottle;
  const areaNoz = Math.PI * Math.pow(nozzleMm / 2000, 2);
  const areaEff = cdNoz * areaNoz;

  const vWater0 = vBottle * waterFrac;
  const vAir0 = vBottle - vWater0;
  const mWater0 = RHO_W * vWater0;
  const mDry = dryMassG / 1000;
  const p0 = P_ATM + pressureBar * 1e5;
  // Exact air volume where internal pressure drops to atmospheric P_atm
  const vAirStop = vAir0 * Math.pow(p0 / P_ATM, 1 / gamma);
  const vEjectMax = clamp(vAirStop - vAir0, 0, vWater0);

  const steps = 80;
  const dvStep = vEjectMax / steps;
  let vAir = vAir0;
  let mW = mWater0;
  let v = 0;
  let h = 0;
  let tBurn = 0;
  let impulseSum = 0;
  let peakThrust = 0;
  let vExitPeak = 0;
  const pTrace = [pressureBar];

  if (dvStep > 1e-10) {
    for (let i = 0; i < steps; i++) {
      const vAirMid = vAir + 0.5 * dvStep;
      const pMid = p0 * Math.pow(vAir0 / vAirMid, gamma);
      const dP = pMid - P_ATM;
      if (dP <= 1) break;
      const vJet = Math.sqrt((2 * dP) / RHO_W);
      if (vJet < 0.05) break;
      const qVol = areaEff * vJet;
      const dt = dvStep / qVol;
      const dm = RHO_W * dvStep;
      const thrust = RHO_W * qVol * vJet; // = 2 * C_d * A_n * dP
      const mMid = mDry + Math.max(0, mW - 0.5 * dm);
      const acc = (thrust - mMid * G - kDrag * v * Math.abs(v)) / mMid;

      if (h <= 0 && v <= 0 && acc <= 0) {
        v = 0;
        h = 0;
      } else {
        const vNew = Math.max(0, v + acc * dt);
        h += 0.5 * (v + vNew) * dt;
        v = vNew;
      }

      vAir += dvStep;
      mW = Math.max(0, mW - dm);
      tBurn += dt;
      impulseSum += thrust * dt;
      if (thrust > peakThrust) peakThrust = thrust;
      if (vJet > vExitPeak) vExitPeak = vJet;
      if ((i + 1) % 8 === 0) {
        const pEnd = p0 * Math.pow(vAir0 / vAir, gamma);
        pTrace.push(Math.max(0, (pEnd - P_ATM) / 1e5));
      }
    }
  }

  const mEnd = mDry + mW;
  const vBurnout = Math.max(0, v);
  const hCoast = vBurnout > 0
    ? (mEnd / (2 * kDrag)) * Math.log(1 + (kDrag * vBurnout * vBurnout) / (mEnd * G))
    : 0;
  const hMax = Math.max(0, h + hCoast);
  const avgThrustN = tBurn > 1e-5 ? impulseSum / tBurn : 0;
  const pFinalBar = Math.max(0, (p0 * Math.pow(vAir0 / vAir, gamma) - P_ATM) / 1e5);
  return {
    mWater: mWater0,
    mRem: mW,
    mDry,
    vExitPeak,
    burnS: tBurn,
    thrustN: avgThrustN,
    peakThrustN: peakThrust,
    vBurnout,
    hBurn: h,
    hMax,
    pFinalBar,
    pTrace
  };
}

/* ---------- 2. Piezoelectric ultrasound transducer model (separate R_I intensity & |R_p| pressure amplitude) ---------- */
function solveUltrasound(freqMHz, depthCm, zTissue, zTarget) {
  const c = 1540; // m/s in soft tissue
  const lambdaMm = (c / (freqMHz * 1e6)) * 1000;
  const axialResMm = 1.5 * lambdaMm;
  const tofUs = ((2 * depthCm) / 100 / c) * 1e6;
  const rp = Math.abs(zTarget - zTissue) / (zTarget + zTissue); // Pressure amplitude reflection coefficient |R_p|
  const reflIntFrac = rp * rp; // Intensity reflection coefficient R_I
  const reflPct = reflIntFrac * 100;
  const transPct = 100 - reflPct;
  const attenDb = 0.5 * freqMHz * 2 * depthCm; // α = 0.5 dB/(cm·MHz) over round-trip 2d
  const ampAtten = Math.pow(10, -attenDb / 20);
  const echoAmpPct = rp * 100 * ampAtten; // Returned pressure amplitude relative to emitted pulse (%)
  return { c, lambdaMm, axialResMm, tofUs, rp, reflPct, transPct, attenDb, ampAtten, echoAmpPct };
}

export const GRADE12_ENRICHMENT_EXTRA_SIMS = [
  /* =========================================================================
     FİZ.12.1.4-zengin : ★ Su Roketi Tasarımı (Basınç, Su Oranı ve İrtifa)
     ========================================================================= */
  {
    code: 'FİZ.12.1.4-zengin',
    outcomeCode: 'FİZ.12.1.4',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 12.1 Kuvvet ve Hareket — Zenginleştirme (Fen Lisesi): Momentum korunumuyla su roketi tasarımı',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Su Roketi Tasarımı (Basınç, Su Oranı ve İrtifa)',
    formula: 'P·V_hava^1,4 = sabit ,  v_e = √(2ΔP/ρ) ,  F = 2·C_d·A_n·ΔP',
    skill: 'FBAB12 • Değişken Kütleli İtki Sistemini Momentumla Eniyileme',
    outcome: '2 litrelik bir su roketinde hava basıncı, su doluluk oranı, nozul çapı ve kuru kütlenin itme kuvveti ile maksimum irtifaya etkisini modeller.',
    context: 'Rokette su itki kütlesini, sıkışmış hava ise enerji deposunu oluşturur. Çok az su konursa momentum aktarılacak kütle yetersiz kalır; çok fazla su konursa hava hızla genleşip basıncını kaybeder ve hatta şişede artık su kalabilir.',
    guide: [
      'Aşağı fırlatılan su jetinin momentumu (−Δp⃗_su), roket gövdesine eşit ve zıt yönlü yukarı momentum (+Δp⃗_roket) kazandırır.',
      'Su boşalırken hava adyabatik olarak (P·V^1,4 = sabit) genleşip basıncı düşer; bu nedenle en yüksek irtifa genellikle şişenin yaklaşık %30–%45’i suyla doldurulduğunda yakalanır.',
      'Düşük basınçta aşırı su doldurulursa iç basınç su bitmeden 1 atm’ye iner ve şişede kalan artık su roketi ağırlaştırır.'
    ],
    steps: [
      'Su doluluk oranını 0,10’dan 0,75’e kaydırarak 80 adımlı adyabatik çözücünün ürettiği tepe irtifa noktasını bulun.',
      'Basıncı 2,0 bar ve su oranını 0,70 yapın; iç basıncın su bitmeden tükendiğini ve şişede kalan artık suyu gözlemleyin.',
      'Boş kütleyi (m_d) 180 g’dan 80 g’a düşürerek hafif gövdenin irtifa üzerindeki etkisini kaydedin.'
    ],
    misconception: 'Roketin içine ne kadar çok su doldurulursa o kadar yükseğe çıkacağını sanmak; su itici kütledir ancak itki enerjisini sıkışmış hava depolar.',
    boundary: '2 L PET şişe (Ø110 mm) için 80 adımlı sayısal adyabatik genleşme (γ = 1,4), Bernoulli su jeti (C_d = 0,88) ve analitik karesel hava sürüklemesi (C_D = 0,45; ρ_hava = 1,225 kg/m³) uygulanır; artık hava itkisi ihmal edilir.',
    legend: [
      { color: '#38bdf8', label: 'Su jeti (−Δp⃗_su)' },
      { color: '#f59e0b', label: 'Basınçlı hava enerjisi' },
      { color: '#22c55e', label: 'Roket itkisi (+F)' }
    ],
    controls: [
      { id: 'waterFrac', label: 'Su doluluk oranı (f_w)', min: 0.1, max: 0.75, step: 0.05, default: 0.35, unit: '' },
      { id: 'pressureBar', label: 'Gösterge basıncı (ΔP)', min: 1.5, max: 6.0, step: 0.25, default: 3.5, unit: 'bar' },
      { id: 'nozzleMm', label: 'Nozul çapı (d)', min: 8, max: 22, step: 1, default: 12, unit: 'mm' },
      { id: 'dryMassG', label: 'Boş kütle (m_d)', min: 60, max: 220, step: 10, default: 110, unit: 'g' }
    ],
    presets: [
      { label: 'Optimum 2L Roket', values: { waterFrac: 0.35, pressureBar: 3.5, nozzleMm: 12, dryMassG: 110 } },
      { label: 'Yüksek Basınçlı Hafif', values: { waterFrac: 0.35, pressureBar: 5.5, nozzleMm: 14, dryMassG: 80 } },
      { label: 'Aşırı Dolu (%70 Su)', values: { waterFrac: 0.7, pressureBar: 2.0, nozzleMm: 12, dryMassG: 110 } },
      { label: 'Az Su (%15 Su)', values: { waterFrac: 0.15, pressureBar: 3.5, nozzleMm: 12, dryMassG: 110 } }
    ],
    probe: {
      question: 'Aynı gösterge basıncında 2 litrelik bir su roketini %75 yerine yaklaşık %35 suyla doldurmak neden daha yüksek irtifa sağlar?',
      options: ['Su yoğunluğu azaldığı için', 'İtki kütlesi ile genleşecek basınçlı hava enerjisi dengelendiği için', 'Yer çekimi ivmesi düştüğü için', 'Nozul çapı genişlediği için'],
      correct: 1,
      explanation: 'Aşırı su doldurulduğunda hava cebi küçülür ve su çıkarken basınç hızla 1 atm’ye düşer; ≈%35 oranında kütle ve basınçlı hava enerjisi en verimli dengeye ulaşır.'
    },
    init(st) {
      st.waterFrac = st.waterFrac ?? 0.35;
      st.pressureBar = st.pressureBar ?? 3.5;
      st.nozzleMm = st.nozzleMm ?? 12;
      st.dryMassG = st.dryMassG ?? 110;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const wf = clamp(st.waterFrac ?? 0.35, 0.1, 0.75);
      const pBar = clamp(st.pressureBar ?? 3.5, 1.5, 6.0);
      const noz = clamp(st.nozzleMm ?? 12, 8, 22);
      const dry = clamp(st.dryMassG ?? 110, 60, 220);
      const r = solveWaterRocket(pBar, wf, noz, dry);
      const curveFn = (fVal) => solveWaterRocket(pBar, fVal, noz, dry).hMax;
      const b = sampleBounds(curveFn, 0.1, 0.75, [0, r.hMax]);
      const remNote = r.mRem > 0.01
        ? ` Uyarı: Basınç erken tükendiği için şişede ${fmt(r.mRem * 1000, 0)} g artık su kaldı.`
        : ` Bitiş gösterge basıncı: ${fmt(r.pFinalBar, 2)} bar (tüm su atıldı).`;
      return {
        metrics: [
          { label: 'Maks. İrtifa', value: fmt(r.hMax, 1), unit: 'm' },
          { label: 'Yanma Sonu Hız', value: fmt(r.vBurnout, 1), unit: 'm/s' },
          { label: 'Ort. / Tepe İtki', value: `${fmt(r.thrustN, 0)} / ${fmt(r.peakThrustN, 0)}`, unit: 'N' },
          { label: 'İtki Süresi', value: fmt(r.burnS, 2), unit: 's' }
        ],
        headers: ['f_w', 'm_su (kg)', 'Artık (g)', 'ΔP (bar)', 'v_son (m/s)', 'H_max (m)'],
        row: [fmt(wf, 2), fmt(r.mWater, 2), fmt(r.mRem * 1000, 0), fmt(pBar, 2), fmt(r.vBurnout, 1), fmt(r.hMax, 1)],
        note: `Hava ${fmt((1 - wf) * 2, 2)} L, su ${fmt(wf * 2, 2)} L; ilk jet hızı ${fmt(r.vExitPeak, 1)} m/s.${remNote}`,
        plot: {
          title: 'Su Doluluk Oranına Göre Maksimum İrtifa (Adyabatik)',
          xLabel: 'Su doluluk oranı f_w',
          yLabel: 'İrtifa H_max (m)',
          xMin: 0.1,
          xMax: 0.75,
          yMin: 0,
          yMax: Math.max(b.yMax, 12),
          curveFn,
          seriesLabel: 'Tepe irtifası H_max',
          point: { x: wf, y: curveFn(wf), label: `${fmt(r.hMax, 1)} m` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const wf = clamp(st.waterFrac ?? 0.35, 0.1, 0.75);
      const pBar = clamp(st.pressureBar ?? 3.5, 1.5, 6.0);
      const noz = clamp(st.nozzleMm ?? 12, 8, 22);
      const dry = clamp(st.dryMassG ?? 110, 60, 220);
      const r = solveWaterRocket(pBar, wf, noz, dry);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#38bdf8' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#071122' : '#93c5fd', dark ? '#11223d' : '#dbeafe', dark ? '#0a1220' : '#f0f9ff');

      const compact = f.h < 300 || f.w < 540;
      const pad = clamp(f.w * 0.018, 8, 14);
      const leftW = (f.w - pad * 3) * 0.44;
      const rightW = f.w - pad * 3 - leftW;
      const topY = f.y + pad;
      const hBox = f.h - pad * 2;
      const mH = compact ? 42 : 48;

      // ---------- LEFT: Cutaway 2 L PET Bottle + Bourdon Pressure Gauge ----------
      drawCard(ctx, f.x + pad, topY, leftW, hBox, dark, {
        radius: 12,
        title: 'ROKET KESİTİ (2 L PET ŞİŞE)',
        accent: '#38bdf8'
      });

      const bcx = f.x + pad + leftW * 0.47;
      const bW = clamp(leftW * 0.27, 44, 72);
      const bH = clamp(hBox * 0.44, 96, 174);
      const bTop = topY + hBox * 0.20;
      const neckH = 14;
      const nozPx = clamp(8 + (noz - 8) * 0.95, 8, 22);

      // Tapered aerodynamic nose cone with seam specular
      const noseGrad = ctx.createLinearGradient(bcx - bW * 0.5, 0, bcx + bW * 0.5, 0);
      noseGrad.addColorStop(0, '#f87171');
      noseGrad.addColorStop(0.42, '#dc2626');
      noseGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = noseGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bcx, bTop - 36);
      ctx.quadraticCurveTo(bcx - bW * 0.42, bTop - 14, bcx - bW * 0.5, bTop + 4);
      ctx.lineTo(bcx + bW * 0.5, bTop + 4);
      ctx.quadraticCurveTo(bcx + bW * 0.42, bTop - 14, bcx, bTop - 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trapezoidal shaded stabilizer fins
      const finGrad = ctx.createLinearGradient(bcx - bW * 0.9, 0, bcx + bW * 0.9, 0);
      finGrad.addColorStop(0, '#d97706');
      finGrad.addColorStop(0.5, '#fbbf24');
      finGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = finGrad;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(bcx + s * bW * 0.48, bTop + bH - 40);
        ctx.lineTo(bcx + s * bW * 0.90, bTop + bH + 2);
        ctx.lineTo(bcx + s * bW * 0.86, bTop + bH + 14);
        ctx.lineTo(bcx + s * (nozPx * 0.5 + 3), bTop + bH + 8);
        ctx.lineTo(bcx + s * bW * 0.48, bTop + bH - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Clipped transparent bottle body + tapered lower neck
      const traceBottle = () => {
        ctx.beginPath();
        ctx.moveTo(bcx - bW * 0.5, bTop + 10);
        ctx.quadraticCurveTo(bcx - bW * 0.5, bTop, bcx - bW * 0.36, bTop);
        ctx.lineTo(bcx + bW * 0.36, bTop);
        ctx.quadraticCurveTo(bcx + bW * 0.5, bTop, bcx + bW * 0.5, bTop + 10);
        ctx.lineTo(bcx + bW * 0.5, bTop + bH - 12);
        ctx.quadraticCurveTo(bcx + bW * 0.44, bTop + bH + 2, bcx + nozPx * 0.5, bTop + bH + neckH);
        ctx.lineTo(bcx - nozPx * 0.5, bTop + bH + neckH);
        ctx.quadraticCurveTo(bcx - bW * 0.44, bTop + bH + 2, bcx - bW * 0.5, bTop + bH - 12);
        ctx.closePath();
      };

      const totalH = bH + neckH;
      const airH = totalH * (1 - wf);
      ctx.save();
      traceBottle();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.74)';
      ctx.fill();
      ctx.clip();

      // Pressurized air tint + shimmer particles
      ctx.fillStyle = rgbaFromHex('#f59e0b', clamp(0.14 + (pBar / 6) * 0.28, 0.14, 0.42));
      ctx.fillRect(bcx - bW * 0.6, bTop, bW * 1.2, airH);
      ctx.strokeStyle = rgbaFromHex('#fef3c7', 0.32);
      ctx.lineWidth = 1;
      const shimCount = Math.round(2 + pBar * 0.8);
      for (let i = 0; i < shimCount; i++) {
        const sy = bTop + 10 + ((i * 21 + t * 18) % Math.max(12, airH - 12));
        ctx.beginPath();
        ctx.moveTo(bcx - bW * 0.32, sy);
        ctx.quadraticCurveTo(bcx, sy - 3, bcx + bW * 0.32, sy);
        ctx.stroke();
      }

      // Animated wavy water volume
      const wGrad = ctx.createLinearGradient(bcx - bW * 0.5, 0, bcx + bW * 0.5, 0);
      wGrad.addColorStop(0, '#0284c7');
      wGrad.addColorStop(0.45, '#38bdf8');
      wGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = wGrad;
      const surfY = bTop + airH;
      ctx.beginPath();
      ctx.moveTo(bcx - bW * 0.6, surfY);
      for (let k = 0; k <= 12; k++) {
        const wx = bcx - bW * 0.6 + (bW * 1.2 * k) / 12;
        const wy = surfY + Math.sin(k * 1.1 + t * 6) * 1.8;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(bcx + bW * 0.6, bTop + totalH + 4);
      ctx.lineTo(bcx - bW * 0.6, bTop + totalH + 4);
      ctx.closePath();
      ctx.fill();

      // Vertical PET glass glare streak
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      rrect(ctx, bcx - bW * 0.37, bTop + 6, Math.max(4, bW * 0.13), bH - 18, 3);
      ctx.fill();
      ctx.restore();

      // Bottle glass rim stroke + neck collar + rubber stopper nozzle
      traceBottle();
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawMetalRect(ctx, bcx - nozPx * 0.65, bTop + bH + neckH - 2, nozPx * 1.3, 4.5, { tone: 'steel', radius: 1.5 });
      drawMetalRect(ctx, bcx - nozPx * 0.52, bTop + bH + neckH + 2, nozPx * 1.04, 6.5, { tone: 'dark', radius: 2 });

      // Miniature analog Bourdon pressure gauge plumbed to upper air chamber
      const gx = f.x + pad + Math.min(34, leftW * 0.15);
      const gy = bTop + 26;
      const gR = compact ? 15 : 19;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gx + gR - 1, gy);
      ctx.lineTo(bcx - bW * 0.5, gy);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, gR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const gAng = (135 + (pBar / 6.5) * 270) * (Math.PI / 180);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(gAng) * (gR * 0.76), gy + Math.sin(gAng) * (gR * 0.76));
      ctx.stroke();
      drawBrassPin(ctx, gx, gy, 2.2, 'brass');
      richText(ctx, `${fmt(pBar, 1)}b`, gx, gy + gR + 8, `700 7.6px ${FONT_MONO}`, toneColor('#f59e0b', dark));

      // Multi-layer foamy water exhaust jet + spray droplets
      const jetStart = bTop + bH + neckH + 8;
      const maxJet = Math.max(18, topY + hBox - mH - 16 - jetStart);
      const jetLen = clamp(16 + r.vExitPeak * 1.35, 16, maxJet);
      const pulse = Math.sin(t * 28) * 3.2;
      const jGrad = ctx.createLinearGradient(bcx, jetStart, bcx, jetStart + jetLen);
      jGrad.addColorStop(0, 'rgba(224,242,254,0.95)');
      jGrad.addColorStop(0.35, 'rgba(56,189,248,0.82)');
      jGrad.addColorStop(1, 'rgba(14,165,233,0.03)');
      ctx.fillStyle = jGrad;
      ctx.beginPath();
      ctx.moveTo(bcx - nozPx * 0.45, jetStart);
      ctx.lineTo(bcx - nozPx * 1.05 - pulse * 0.2, jetStart + jetLen + pulse);
      ctx.lineTo(bcx + nozPx * 1.05 + pulse * 0.2, jetStart + jetLen + pulse);
      ctx.lineTo(bcx + nozPx * 0.45, jetStart);
      ctx.closePath();
      ctx.fill();
      // Spray beads
      ctx.fillStyle = 'rgba(224,242,254,0.75)';
      for (let d = 0; d < 4; d++) {
        const dp = (t * 4.5 + d * 0.25) % 1;
        const spread = (d % 2 === 0 ? -1 : 1) * (nozPx * 0.4 + dp * nozPx * 0.7);
        ctx.beginPath();
        ctx.arc(bcx + spread, jetStart + dp * jetLen, 2.0 * (1 - dp * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Action-reaction impulse arrows (+F rocket vs −Δp_su jet)
      const ax = bcx + bW * 0.88;
      if (ax < f.x + pad + leftW - 14) {
        drawArrowPx(ctx, ax, bTop + bH * 0.42, ax, bTop + bH * 0.42 - 32, '#22c55e', 2.7, 6.5);
        richText(ctx, '+F', ax, bTop + bH * 0.42 - 40, `700 8.4px ${FONT_MONO}`, toneColor('#22c55e', dark));
        drawArrowPx(ctx, ax, bTop + bH * 0.78, ax, bTop + bH * 0.78 + 30, '#38bdf8', 2.7, 6.5);
        richText(ctx, '−Δp_su', ax, bTop + bH * 0.78 + 38, `700 7.6px ${FONT_MONO}`, toneColor('#38bdf8', dark));
      }

      // Inside volume percentages
      richText(ctx, `Hava %${fmt((1 - wf) * 100, 0)}`, bcx, bTop + clamp(airH * 0.5, 12, bH - 28), `700 8.5px ${FONT_MONO}`, dark ? '#fef3c7' : '#78350f');
      if (bH - airH > 18) {
        richText(ctx, `Su %${fmt(wf * 100, 0)}`, bcx, bTop + airH + (totalH - airH) * 0.44, `700 8.5px ${FONT_MONO}`, '#f8fafc');
      }

      if (r.mRem > 0.01) {
        drawPill(ctx, f.x + pad + leftW * 0.5, topY + hBox - mH - 22, `Artık su: ${fmt(r.mRem * 1000, 0)} g`, '#ef4444', dark, { fontSize: 8.2, height: 18, mono: true });
      }

      drawDigitalMeter(ctx, f.x + pad + 10, topY + hBox - mH - 10, leftW - 20, mH, {
        title: 'BASINÇ / NOZUL / KÜTLE',
        value: `${fmt(pBar, 2)} bar`,
        unit: `· Ø${fmt(noz, 0)} mm`,
        accent: '#f59e0b',
        dark
      });

      // ---------- RIGHT: Vertical Altitude Launch Tower + Adiabatic P-Drop Sparkline ----------
      const rx = f.x + pad * 2 + leftW;
      drawCard(ctx, rx, topY, rightW, hBox, dark, {
        radius: 12,
        title: 'DÜŞEY FIRLATMA VE İRTİFA CETVELİ',
        accent: '#22c55e'
      });

      const padY = topY + hBox - mH - 24;
      const skyTop = topY + 36;
      const altScaleMax = Math.max(40, Math.ceil(r.hMax / 20) * 20 + 10);
      const yOfH = (hm) => padY - clamp(hm / altScaleMax, 0, 1) * (padY - skyTop);

      // Soft sky gradient insert
      rrect(ctx, rx + 12, skyTop - 4, rightW - 24, padY - skyTop + 10, 8);
      const skyG = ctx.createLinearGradient(0, skyTop, 0, padY);
      skyG.addColorStop(0, dark ? 'rgba(6,16,34,0.86)' : 'rgba(125,211,252,0.45)');
      skyG.addColorStop(1, dark ? 'rgba(15,34,58,0.55)' : 'rgba(240,249,255,0.72)');
      ctx.fillStyle = skyG;
      ctx.fill();

      // Horizontal altitude guide lines & vertical ruler
      const rulerX = rx + 50;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(rulerX, skyTop);
      ctx.lineTo(rulerX, padY);
      ctx.stroke();
      for (let i = 0; i <= 4; i++) {
        const hv = (altScaleMax * i) / 4;
        const yy = yOfH(hv);
        ctx.strokeStyle = dark ? 'rgba(148,163,184,0.14)' : 'rgba(71,85,105,0.14)';
        ctx.beginPath();
        ctx.moveTo(rulerX, yy);
        ctx.lineTo(rx + rightW - 18, yy);
        ctx.stroke();
        richText(ctx, `${fmt(hv, 0)}m`, rulerX - 6, yy, `600 8.5px ${FONT_MONO}`, dark ? '#cbd5e1' : '#334155', 'right');
      }

      // Ground pad + miniature steel launch gantry mast
      ctx.fillStyle = dark ? '#14532d' : '#22c55e';
      rrect(ctx, rx + 12, padY, rightW - 24, 9, 4);
      ctx.fill();
      const rcx = rx + rightW * 0.44;
      ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rcx - 16, padY);
      ctx.lineTo(rcx - 16, padY - 34);
      ctx.lineTo(rcx - 8, padY - 34);
      ctx.stroke();

      // Peak altitude banner line
      const peakY = yOfH(r.hMax);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rulerX, peakY);
      ctx.lineTo(rx + rightW - 18, peakY);
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, rx + rightW * 0.71, clamp(peakY - 12, skyTop + 10, padY - 22), `H_max = ${fmt(r.hMax, 1)} m`, '#22c55e', dark, { fontSize: 9.2, height: 20, mono: true });

      // Embedded miniature adiabatic P-drop curve sparkline in lower-right sky corner
      if (!compact && r.pTrace.length >= 2) {
        const sw = 88;
        const sh = 42;
        const sx0 = rx + rightW - sw - 18;
        const sy0 = padY - sh - 10;
        ctx.fillStyle = dark ? 'rgba(8,16,30,0.78)' : 'rgba(255,255,255,0.86)';
        ctx.strokeStyle = rgbaFromHex('#f59e0b', 0.42);
        ctx.lineWidth = 1;
        rrect(ctx, sx0, sy0, sw, sh, 5);
        ctx.fill();
        ctx.stroke();
        richText(ctx, 'ΔP (PV^1,4)', sx0 + sw * 0.5, sy0 + 8, `700 6.8px ${FONT_MONO}`, toneColor('#f59e0b', dark));
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        r.pTrace.forEach((pv, i) => {
          const px = sx0 + 7 + (i / (r.pTrace.length - 1)) * (sw - 14);
          const py = sy0 + sh - 6 - clamp(pv / 6.0, 0, 1) * (sh - 20);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Animated water-rocket ascent/descent with mist trail
      const u = (t % 3.6) / 3.6;
      const hFrac = 4 * u * (1 - u);
      const curH = r.hMax * hFrac;
      const ry = yOfH(curH);
      const isBurning = u < 0.16 && r.vBurnout > 0.5;
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = rgbaFromHex(isBurning ? '#38bdf8' : '#cbd5e1', 0.55);
      ctx.lineWidth = isBurning ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(rcx, padY);
      ctx.lineTo(rcx, ry);
      ctx.stroke();
      ctx.restore();

      drawContactShadow(ctx, rcx, padY + 4, 14, 3, 0.25 * (1 - hFrac * 0.65));
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      rrect(ctx, rcx - 5.5, ry - 19, 11, 19, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(rcx, ry - 29);
      ctx.lineTo(rcx - 5.5, ry - 17);
      ctx.lineTo(rcx + 5.5, ry - 17);
      ctx.closePath();
      ctx.fill();
      if (isBurning) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(rcx - 4, ry);
        ctx.lineTo(rcx, ry + 18);
        ctx.lineTo(rcx + 4, ry);
        ctx.closePath();
        ctx.fill();
      }

      const halfM = (rightW - 30) * 0.5;
      drawDigitalMeter(ctx, rx + 10, topY + hBox - mH - 10, halfM, mH, {
        title: 'ORT. / TEPE İTKİ',
        value: `${fmt(r.thrustN, 0)} N`,
        unit: `(pik ${fmt(r.peakThrustN, 0)})`,
        accent: '#22c55e',
        dark
      });
      drawDigitalMeter(ctx, rx + 20 + halfM, topY + hBox - mH - 10, halfM, mH, {
        title: 'YANMA SONU HIZ',
        value: `${fmt(r.vBurnout, 1)}`,
        unit: 'm/s',
        accent: '#38bdf8',
        dark
      });

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  },

  /* =========================================================================
     FİZ.12.3.7-zengin : ★ Ultrason Transdüseri ve Tıbbi Görüntüleme
     ========================================================================= */
  {
    code: 'FİZ.12.3.7-zengin',
    outcomeCode: 'FİZ.12.3.7',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: '★ TYMM 12.3 Dalgalar — Zenginleştirme (Fen Lisesi): Tıbbi görüntülemede piezoelektrik ultrason transdüserleri',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Ultrason Transdüseri ve Tıbbi Görüntüleme (Piezoelektrik)',
    formula: 'λ = c/f ,  d = c·t/2 ,  R_I = ((Z₂−Z₁)/(Z₂+Z₁))² ,  |R_p| = √R_I',
    skill: 'FBAB12 • Piezoelektrik Sinyal–Mekanik Dalga Dönüşümü ve Yankı Analizi',
    outcome: 'Ultrason probundaki piezoelektrik kristalin elektrik darbesini yüksek frekanslı mekanik dalgaya dönüştürmesini, akustik yansımayı ve çözünürlük–derinlik ödünleşimini analiz eder.',
    context: 'X-ışınlarından farklı olarak ultrason iyonlaştırıcı radyasyon içermez; piezoelektrik kristal hem verici (elektrik → ses) hem alıcı (yankı → elektrik) olarak çalışır.',
    guide: [
      'Gidiş–dönüş yankı süresinden organ derinliği d = c·t / 2 bağıntısıyla hesaplanır (yumuşak dokuda c ≈ 1540 m/s).',
      'Frekans (f) artırıldıkça dalga boyu (λ = c/f) ve darbe paketi kısalır, eksenel çözünürlük (Δx ≈ 1,5 λ) iyileşir; ancak gidiş–dönüş zayıflama A = 0,5·f·2d (dB) artar.',
      'Şiddet (enerji) yansıması R_I = ((Z₂ − Z₁)/(Z₂ + Z₁))², A-modu ekranda ölçülen basınç/gerilim genliği yansıması ise |R_p| = |Z₂ − Z₁|/(Z₂ + Z₁)’dir. Z₁ = Z₂ olduğunda yankı sıfırlanır.'
    ],
    steps: [
      'Hedef empedansını 1,6 (dokuyla eş) yapıp yansımanın R_I = %0 ve A-modu yankı pikinin tamamen düzleştiğini doğrulayın.',
      'Hedef empedansını 7,8 (kemik) değerine çıkarıp güçlü akustik yansımayı ve iletilen dalganın zayıflamasını izleyin.',
      'Frekansı 3 MHz (derin karın probu) ile 10 MHz (yüzeysel prob) arasında değiştirip dalga paketlerinin sıklaşmasını ve zayıflama zarfının (10^(−A/20)) dikleşmesini inceleyin.'
    ],
    misconception: 'Ultrason cihazının elektromanyetik dalga (radyasyon) gönderdiğini veya şiddet yansıma oranı R_I ile gerilim/basınç genliği oranının |R_p| aynı olduğunu sanmak.',
    boundary: 'Yumuşak dokuda ses hızı c = 1540 m/s ve zayıflama α = 0,5 dB/(cm·MHz) kabul edilir. Geri dönen A-modu basınç genliği |R_p|·10^(−A_dB/20) bağıntısıyla şiddetten (R_I) ayrı hesaplanır.',
    legend: [
      { color: '#38bdf8', label: 'Gönderilen darbe' },
      { color: '#22c55e', label: 'Yansıyan yankı (|R_p|)' },
      { color: '#a78bfa', label: 'İletilen dalga (T_I%)' }
    ],
    controls: [
      { id: 'freqMHz', label: 'Ultrason frekansı (f)', min: 2, max: 12, step: 0.5, default: 5, unit: 'MHz' },
      { id: 'depthCm', label: 'Hedef derinliği (d)', min: 2, max: 18, step: 0.5, default: 8, unit: 'cm' },
      { id: 'zTissue', label: '1. Doku empedansı (Z₁)', min: 1.3, max: 2.0, step: 0.05, default: 1.6, unit: 'MRayl' },
      { id: 'zTarget', label: 'Hedef empedansı (Z₂)', min: 1.4, max: 7.8, step: 0.2, default: 3.2, unit: 'MRayl' }
    ],
    presets: [
      { label: 'Karın Probu (3 MHz · Derin)', values: { freqMHz: 3, depthCm: 14, zTissue: 1.6, zTarget: 3.0 } },
      { label: 'Eşit Empedans (Yankı Yok)', values: { freqMHz: 5, depthCm: 8, zTissue: 1.6, zTarget: 1.6 } },
      { label: 'Kemik Yüzeyi (Güçlü Yankı)', values: { freqMHz: 5, depthCm: 6, zTissue: 1.6, zTarget: 7.8 } },
      { label: 'Yüzeysel Prob (10 MHz)', values: { freqMHz: 10, depthCm: 3.5, zTissue: 1.6, zTarget: 2.4 } }
    ],
    probe: {
      question: 'Yumuşak dokuda (c = 1540 m/s) ultrason darbesi gönderildikten 100 µs (1×10⁻⁴ s) sonra yankı geri dönüyorsa yansıtıcı organ kaç cm derindedir?',
      options: ['3,85 cm', '7,70 cm', '15,4 cm', '30,8 cm'],
      correct: 1,
      explanation: 'Ses gidiş ve dönüş olmak üzere 2d yol alır: d = c·t / 2 = (1540 × 10⁻⁴) / 2 = 0,077 m = 7,70 cm bulunur.'
    },
    init(st) {
      st.freqMHz = st.freqMHz ?? 5;
      st.depthCm = st.depthCm ?? 8;
      st.zTissue = st.zTissue ?? 1.6;
      st.zTarget = st.zTarget ?? 3.2;
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t = (st.t || 0) + clamp(dt || 0, 0, 0.05);
    },
    measure(st) {
      const fMHz = clamp(st.freqMHz ?? 5, 2, 12);
      const dCm = clamp(st.depthCm ?? 8, 2, 18);
      const z1 = clamp(st.zTissue ?? 1.6, 1.3, 2.0);
      const z2 = clamp(st.zTarget ?? 3.2, 1.4, 7.8);
      const r = solveUltrasound(fMHz, dCm, z1, z2);
      const curveFn = (freq) => 1.54 / freq;
      const b = sampleBounds(curveFn, 2, 12, [0, r.lambdaMm]);
      return {
        metrics: [
          { label: 'Dalga Boyu (λ)', value: fmt(r.lambdaMm, 2), unit: 'mm' },
          { label: 'Yankı Süresi (t)', value: fmt(r.tofUs, 1), unit: 'µs' },
          { label: 'Şiddet Yansıması R_I', value: fmt(r.reflPct, 1), unit: '%' },
          { label: 'Yankı Genliği', value: fmt(r.echoAmpPct, 1), unit: `% (−${fmt(r.attenDb, 0)} dB)` }
        ],
        headers: ['f (MHz)', 'λ (mm)', 'd (cm)', 't (µs)', 'R_I (%)', '|R_p| (%)', 'Yankı Genl. (%)'],
        row: [fmt(fMHz, 1), fmt(r.lambdaMm, 2), fmt(dCm, 1), fmt(r.tofUs, 1), fmt(r.reflPct, 1), fmt(r.rp * 100, 1), fmt(r.echoAmpPct, 1)],
        note: r.rp < 1e-4
          ? 'Z₁ = Z₂: akustik empedanslar eşit olduğu için arayüzden yankı yansımaz (R_I = %0, |R_p| = %0).'
          : `Eksenel çözünürlük Δx ≈ ${fmt(r.axialResMm, 2)} mm. Basınç genliği |R_p| = %${fmt(r.rp * 100, 1)}, gidiş–dönüş ${fmt(r.attenDb, 1)} dB kayıpla %${fmt(r.echoAmpPct, 1)} olarak okunur.`,
        plot: {
          title: 'Frekansa Göre Ultrason Dalga Boyu (Çözünürlük)',
          xLabel: 'Frekans f (MHz)',
          yLabel: 'Dalga boyu λ (mm)',
          xMin: 2,
          xMax: 12,
          yMin: 0,
          yMax: Math.max(b.yMax, 0.85),
          curveFn,
          seriesLabel: 'λ = c / f (c = 1540 m/s)',
          point: { x: fMHz, y: curveFn(fMHz), label: `${fmt(r.lambdaMm, 2)} mm` }
        }
      };
    },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const fMHz = clamp(st.freqMHz ?? 5, 2, 12);
      const dCm = clamp(st.depthCm ?? 8, 2, 18);
      const z1 = clamp(st.zTissue ?? 1.6, 1.3, 2.0);
      const z2 = clamp(st.zTarget ?? 3.2, 1.4, 7.8);
      const r = solveUltrasound(fMHz, dCm, z1, z2);
      const t = st.t || 0;

      const f = beginLabFrame(lab, { accent: '#22c55e' });
      drawAtmosphere(ctx, f.x, f.y, f.w, f.h, dark ? '#070f1b' : '#eef3f8', dark ? '#0e1b2d' : '#e2ebf4', dark ? '#080e19' : '#d5e2ef');

      const pad = clamp(f.w * 0.016, 8, 12);
      const topH = (f.h - pad * 3) * 0.54;
      const botH = f.h - pad * 3 - topH;
      const x0 = f.x + pad;
      const w0 = f.w - pad * 2;

      // ---------- TOP: Handheld PZT Ultrasound Probe + Striated Tissue Cutaway ----------
      drawCard(ctx, x0, f.y + pad, w0, topH, dark, {
        radius: 11,
        title: `PİEZOELEKTRİK TRANSDÜSER · Δx ≈ ${fmt(r.axialResMm, 2)} mm (ELEKTRİK ⇄ SES)`,
        accent: '#38bdf8'
      });

      const compact = f.h < 300 || f.w < 540;
      const stripY = f.y + pad + (compact ? 26 : 34);
      const stripH = Math.max(24, topH - (compact ? 38 : 54));
      const midY = stripY + stripH * 0.5;
      const probeX = x0 + 28;
      const probeW = clamp(w0 * 0.145, 76, 114);
      const gelW = 10;
      const tissueX = probeX + probeW + gelW;
      const tissueW = Math.max(60, w0 - (tissueX - x0) - 16);
      const ifaceX = tissueX + clamp((dCm / 20) * tissueW, 18, Math.max(20, tissueW - 24));

      // Coiled strain-relief cable entering probe from left
      ctx.strokeStyle = dark ? '#64748b' : '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0 + 6, midY + 4);
      ctx.quadraticCurveTo(x0 + 18, midY - 6, probeX + 2, midY);
      ctx.stroke();

      // Clipped striated tissue cutaway window
      ctx.save();
      rrect(ctx, tissueX, stripY, tissueW, stripH, 6);
      ctx.clip();
      // Soft tissue 1 (striated pink-rose muscle look)
      const t1G = ctx.createLinearGradient(0, stripY, 0, stripY + stripH);
      t1G.addColorStop(0, dark ? '#3b192b' : '#fbcfe8');
      t1G.addColorStop(0.5, dark ? '#4c1d36' : '#fce7f3');
      t1G.addColorStop(1, dark ? '#351627' : '#f9a8d4');
      ctx.fillStyle = t1G;
      ctx.fillRect(tissueX, stripY, ifaceX - tissueX, stripH);
      ctx.strokeStyle = dark ? 'rgba(244,114,182,0.14)' : 'rgba(190,24,93,0.12)';
      ctx.lineWidth = 1;
      for (let sy = stripY + 10; sy < stripY + stripH; sy += 11) {
        ctx.beginPath();
        ctx.moveTo(tissueX, sy);
        ctx.quadraticCurveTo((tissueX + ifaceX) * 0.5, sy + 3, ifaceX, sy);
        ctx.stroke();
      }
      // Target tissue 2 (dense ivory cortical bone if Z₂ > 5, else violet-slate organ)
      const isBone = z2 > 5.0;
      const isMatched = r.rp < 1e-4;
      ctx.fillStyle = isMatched
        ? t1G
        : isBone
          ? (dark ? '#94a3b8' : '#e2e8f0')
          : (dark ? '#2b2450' : '#ddd6fe');
      ctx.fillRect(ifaceX, stripY, tissueX + tissueW - ifaceX, stripH);

      // Acoustic interface boundary line (faint when Z₁ ≈ Z₂)
      ctx.strokeStyle = isMatched ? rgbaFromHex('#f59e0b', 0.25) : '#f59e0b';
      ctx.lineWidth = isMatched ? 1.2 : 2.6;
      if (isMatched) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ifaceX, stripY);
      ctx.lineTo(ifaceX, stripY + stripH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Curved ultrasonic wave packets whose arc spacing shrinks strictly as freqMHz rises!
      const u = (t * 0.85) % 1;
      const arcSpacing = clamp(12.5 - fMHz * 0.78, 3.0, 10.5);
      const pktRad = Math.max(4, stripH * 0.30);
      const drawArcPacket = (wx, dir, color, alpha) => {
        if (alpha <= 0.02) return;
        ctx.strokeStyle = rgbaFromHex(color, alpha);
        ctx.lineWidth = clamp(2.8 - fMHz * 0.11, 1.4, 2.6);
        for (let k = -2; k <= 2; k++) {
          const env = 1 - Math.abs(k) * 0.28;
          ctx.globalAlpha = env;
          const ox = wx + k * arcSpacing;
          ctx.beginPath();
          ctx.arc(ox - dir * 18, midY, pktRad, dir > 0 ? -0.62 : Math.PI - 0.62, dir > 0 ? 0.62 : Math.PI + 0.62);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        drawArrowPx(ctx, wx - dir * 10, midY - pktRad, wx + dir * 15, midY - pktRad, color, 2, 5.2);
      };

      if (u < 0.5) {
        const p = u * 2;
        drawArcPacket(tissueX + p * (ifaceX - tissueX), 1, '#38bdf8', 0.94);
      } else {
        const p = (u - 0.5) * 2;
        if (r.rp > 1e-4) {
          drawArcPacket(ifaceX - p * (ifaceX - tissueX), -1, '#22c55e', clamp(0.18 + r.rp * 0.82, 0.18, 1));
        }
        const transAmp = Math.sqrt(r.transPct / 100);
        drawArcPacket(ifaceX + p * (tissueX + tissueW - ifaceX), 1, '#a78bfa', clamp(0.16 + transAmp * 0.80, 0.16, 0.96));
      }
      ctx.restore();

      // Tissue border + bottom cm depth ruler
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.32)' : 'rgba(71,85,105,0.4)';
      ctx.lineWidth = 1.2;
      rrect(ctx, tissueX, stripY, tissueW, stripH, 6);
      ctx.stroke();
      for (let cm = 0; cm <= 20; cm += 4) {
        const gx = tissueX + (cm / 20) * tissueW;
        ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, stripY + stripH);
        ctx.lineTo(gx, stripY + stripH + 4);
        ctx.stroke();
        richText(ctx, `${cm}cm`, gx, stripY + stripH + 11, `600 7.6px ${FONT_MONO}`, dark ? '#94a3b8' : '#475569');
      }

      // Bulbous cyan acoustic coupling gel bead (Z_jel ≈ 1,5 MRayl)
      const insetP = Math.min(12, stripH * 0.16);
      const insetC = Math.min(16, stripH * 0.22);
      const gelG = ctx.createLinearGradient(probeX + probeW, 0, tissueX, 0);
      gelG.addColorStop(0, '#0ea5e9');
      gelG.addColorStop(0.5, '#7dd3fc');
      gelG.addColorStop(1, '#38bdf8');
      ctx.fillStyle = gelG;
      rrect(ctx, probeX + probeW - 1, stripY + insetP, gelW + 2, Math.max(6, stripH - insetP * 2), 4);
      ctx.fill();

      // Contoured ergonomic transducer housing + backing damping block + glowing PZT wafer
      const vib = Math.sin(t * (18 + fMHz * 2.5)) * 1.9;
      drawMetalRect(ctx, probeX, stripY + insetP, probeW - 14, Math.max(8, stripH - insetP * 2), { tone: 'dark', radius: 6, rivets: !compact });
      // Hatched acoustic backing block inside housing
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      for (let hy = stripY + insetP + 6; hy < stripY + stripH - insetP - 4; hy += 6) {
        ctx.beginPath();
        ctx.moveTo(probeX + 8, hy);
        ctx.lineTo(probeX + probeW - 22, hy);
        ctx.stroke();
      }
      // Vibrating gold PZT piezoceramic crystal wafer
      drawMetalRect(ctx, probeX + probeW - 14, stripY + insetC, 13 + vib, Math.max(6, stripH - insetC * 2), { tone: 'brass', radius: 2 });
      richText(ctx, 'Sönüm.', probeX + (probeW - 14) * 0.5, midY - 6, `700 7.5px ${FONT_UI}`, '#cbd5e1');
      richText(ctx, '±V PZT', probeX + (probeW - 14) * 0.5, midY + 7, `700 7.8px ${FONT_MONO}`, '#fde68a');

      richText(ctx, `Z₁=${fmt(z1, 2)} MRayl · d=${fmt(dCm, 1)} cm`, clamp((tissueX + ifaceX) * 0.5, tissueX + 56, tissueX + tissueW - 56), stripY + 12, `700 8.5px ${FONT_MONO}`, dark ? '#fce7f3' : '#831843');
      richText(ctx, `Z₂=${fmt(z2, 1)}`, clamp((ifaceX + tissueX + tissueW) * 0.5, ifaceX + 24, tissueX + tissueW - 24), stripY + 12, `700 8.5px ${FONT_MONO}`, isBone ? '#0f172a' : (dark ? '#ede9fe' : '#4c1d95'));
      drawPill(ctx, clamp(ifaceX, tissueX + 66, tissueX + tissueW - 66), stripY + stripH - 13, `R_I=%${fmt(r.reflPct, 1)} · |R_p|=%${fmt(r.rp * 100, 1)}`, '#f59e0b', true, { fontSize: 8.3, height: 18, mono: true });

      // ---------- BOTTOM: Phosphor-Green CRT A-Mode Oscilloscope with RF Packets & Envelope ----------
      const by = f.y + pad * 2 + topH;
      drawCard(ctx, x0, by, w0, botH, dark, {
        radius: 11,
        title: `A-MODU OSİLOSKOP · Yankı Genliği = |R_p|·10^(−A/20) = %${fmt(r.echoAmpPct, 1)}`,
        accent: '#22c55e'
      });

      const ox = x0 + 20;
      const oy = by + (compact ? 25 : 30);
      const ow = Math.max(60, w0 - 40);
      const oh = Math.max(28, botH - (compact ? 36 : 50));
      ctx.fillStyle = '#03120b';
      rrect(ctx, ox, oy, ow, oh, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34,197,94,0.22)';
      ctx.lineWidth = 0.9;
      for (let i = 1; i < 8; i++) {
        const gx = ox + (ow * i) / 8;
        ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + oh); ctx.stroke();
      }
      for (let j = 1; j < 4; j++) {
        const gy = oy + (oh * j) / 4;
        ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + ow, gy); ctx.stroke();
      }

      const baseY = oy + oh * 0.54;
      const halfAmp = oh * 0.40;
      const maxUs = 260;
      const txOf = (us) => ox + 20 + clamp(us / maxUs, 0, 1) * (ow - 38);
      const xStart = txOf(0);
      const echoX = txOf(r.tofUs);

      // Dashed round-trip exponential attenuation envelope 10^(-0.5·f·c·t / 20)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(245,158,11,0.48)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const us = (maxUs * i) / 80;
        const dHereCm = (r.c * (us * 1e-6)) * 50;
        const env = Math.pow(10, -(0.5 * fMHz * 2 * dHereCm) / 20);
        const px = txOf(us);
        const py = baseY - env * halfAmp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // RF packet width narrows & carrier oscillation speeds up as freqMHz rises (true axial resolution!)
      const sigmaPx = clamp(9.5 - fMHz * 0.58, 2.2, 8.2);
      const kCarrier = 0.45 + fMHz * 0.16;
      const echoAmpPx = r.rp < 1e-4 ? 0 : clamp((r.echoAmpPct / 100) * halfAmp * 1.35, 1.5, halfAmp);

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const px = ox + 6 + ((ow - 12) * i) / samples;
        const d0 = px - xStart;
        const d1 = px - echoX;
        const p0 = Math.exp(-(d0 * d0) / (2 * sigmaPx * sigmaPx)) * halfAmp * Math.cos(d0 * kCarrier);
        const p1 = echoAmpPx > 0
          ? Math.exp(-(d1 * d1) / (2 * sigmaPx * sigmaPx)) * echoAmpPx * Math.cos(d1 * kCarrier)
          : 0;
        const py = baseY - p0 - p1;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Caliper bar measuring round-trip time t_yankı
      if (echoX - xStart > 26 && r.rp >= 1e-4) {
        const calY = oy + 12;
        drawArrowPx(ctx, echoX, calY, xStart, calY, '#38bdf8', 1.3, 4.5);
        drawArrowPx(ctx, xStart, calY, echoX, calY, '#38bdf8', 1.3, 4.5);
        richText(ctx, `t = ${fmt(r.tofUs, 1)} µs → d = ${fmt(dCm, 1)} cm`, clamp((xStart + echoX) * 0.5, ox + 78, ox + ow - 78), calY + 9, `700 8px ${FONT_MONO}`, '#7dd3fc');
      }

      richText(ctx, '0 µs', xStart + 10, oy + oh - 8, `600 8px ${FONT_MONO}`, '#86efac');
      richText(ctx, r.rp < 1e-4 ? 'Yankı yok (Z₁ = Z₂)' : `Yankı: ${fmt(r.tofUs, 1)} µs`, clamp(echoX, ox + 62, ox + ow - 62), oy + oh - 8, `700 8px ${FONT_MONO}`, r.rp < 1e-4 ? '#fbbf24' : '#86efac');
      richText(ctx, '260 µs', ox + ow - 22, oy + oh - 8, `600 8px ${FONT_MONO}`, '#86efac');

      drawCornerRivets(ctx, f);
      ctx.restore();
    }
  }
];
