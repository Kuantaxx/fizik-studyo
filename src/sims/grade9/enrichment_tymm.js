import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 9. Sınıf Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.9.2.4-zengin : Ölçekli Vektörlerin Bileşkesi (k₁A + k₂B + k₃C)
 *  - FİZ.9.3.5-zengin : ★ Hava Kesesi ve Denizaltı Dalış Dengesi (Fen Lisesi)
 *  - FİZ.9.4.6-zengin : Çok Katmanlı Bina Isı Yalıtımı ve U-Değeri
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { DEG, drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawDimBracket, drawMetalRect, drawPill, drawShadedSphere, drawStatusLED, mixHex, rgbaFromHex, rrect, sampleBounds, toneColor } from '../enrichment_helpers.js';
import { drawSkyBackdrop, drawInstrumentPill } from './g9_visual_kit.js';
import { drawSimSprite } from '../realistic_sprites.js';

/* ---------- 1. Scaled 3-vector solver ---------- */
export function solveScaledVectors(k1, angA, k2, angB, k3, angC) {
  const baseA = 4;
  const baseB = 3;
  const baseC = 3;
  const ax = k1 * baseA * Math.cos(angA * DEG);
  const ay = k1 * baseA * Math.sin(angA * DEG);
  const bx = k2 * baseB * Math.cos(angB * DEG);
  const by = k2 * baseB * Math.sin(angB * DEG);
  const cx = k3 * baseC * Math.cos(angC * DEG);
  const cy = k3 * baseC * Math.sin(angC * DEG);
  const rx = ax + bx + cx;
  const ry = ay + by + cy;
  const rMag = Math.hypot(rx, ry);
  const rDeg = rMag > 1e-4 ? ((Math.atan2(ry, rx) / DEG) + 360) % 360 : 0;
  return { baseA, baseB, baseC, ax, ay, bx, by, cx, cy, rx, ry, rMag, rDeg };
}

/* ---------- 2. Swim bladder / submarine buoyancy solver ---------- */
function solveBallast(ballastPct, depthM, waterRho, compressible, subFrac) {
  const hullMass = 820;          // kg (kuru gövde)
  const hullVolume = 1.00;       // m³ (toplam dış hacim)
  const maxTankVol = 0.42;       // m³ (safra/hava kesesi kapasitesi)
  const fillFrac = clamp(ballastPct / 100, 0, 1);
  const pAtm = CONST.P_atm;
  const pAbs = pAtm + waterRho * CONST.g * depthM;
  const pressureRatio = pAbs / pAtm;

  let mWater = hullMass * 0;
  let vAir = maxTankVol * (1 - fillFrac);
  let vDisplaced = hullVolume;
  if (compressible) {
    // Esnek balık hava kesesi: derinlik arttıkça Boyle yasasıyla gaz sıkışır (P·V = sabit)
    const vAirSurf = maxTankVol * (1 - fillFrac);
    vAir = vAirSurf / pressureRatio;
    vDisplaced = (hullVolume - maxTankVol) + vAir;
    mWater = 0.08 * maxTankVol * waterRho;
  } else {
    // Rijit denizaltı gövdesi: toplam dış hacim sabit, safra tankına alınan su kütlesi değişir
    mWater = fillFrac * maxTankVol * waterRho;
    vDisplaced = hullVolume;
  }

  const totalMass = hullMass + mWater;
  const avgRho = totalMass / Math.max(0.1, vDisplaced);
  const weight = totalMass * CONST.g;
  const buoyant = waterRho * vDisplaced * CONST.g;
  const fNet = buoyant - weight; // + yukarı, - aşağı
  const acc = fNet / totalMass;
  // A clipped percentage would imply equilibrium even when buoyancy cannot balance weight.
  const requiredFill = compressible
    ? (1 - (totalMass / (waterRho * subFrac) - (hullVolume - maxTankVol)) * pressureRatio / maxTankVol) * 100
    : ((waterRho * hullVolume * subFrac - hullMass) / (maxTankVol * waterRho)) * 100;
  const neutralFill = requiredFill >= 0 && requiredFill <= 100 ? requiredFill : null;
  return { totalMass, vAir, vDisplaced, avgRho, weight, buoyant, fNet, acc, pAbs, neutralFill };
}

function syncBallastState(st) {
  const refD = clamp(Number(st.depth ?? 10), 2, 30);
  if (!Number.isFinite(st.curDepth) || st._lastDepthCtrl !== refD) {
    st.curDepth = refD;
    st._lastDepthCtrl = refD;
    st.vy = 0;
  }
  const bNow = clamp(Number(st.ballast ?? 46), 0, 100);
  if (!Array.isArray(st.bubbles)) st.bubbles = [];
  if (!Number.isFinite(st.lastBallast)) {
    st.lastBallast = bNow;
  } else if (st.lastBallast !== bNow) {
    st.valvePulse = bNow > st.lastBallast ? 1 : -1;
    st.lastBallast = bNow;
    for (let i = 0; i < 6 && st.bubbles.length < 28; i++) {
      st.bubbles.push({
        ox: (i - 2.5) * 18 + (Math.sin((st.phase || 0) * 17 + i) * 5),
        oy: st.valvePulse > 0 ? -36 : 30,
        r: 2.2 + (i % 3) * 1.1,
        life: 1.0
      });
    }
  }
  return st.curDepth;
}

export function evalBallastAt(st, depthM) {
  const comp = st.model === 'fish';
  const d = clamp(depthM, 0, 30);
  const waterRho = Number(st.waterRho ?? 1025);
  const subFrac = clamp((d + 0.65) / 2.25, 0.25, 1);
  const base = solveBallast(Number(st.ballast ?? 46), d, waterRho, comp, subFrac);
  if (d >= 1.6) {
    const onBottom = d >= 29.98 && base.fNet < 0;
    return {
      ...base,
      depthM: d,
      subFrac: 1,
      effVDisp: base.vDisplaced,
      effBuoyant: base.buoyant,
      effFNet: onBottom ? 0 : base.fNet,
      effAcc: onBottom ? 0 : base.acc,
      surfaced: false,
      onBottom,
      normal: onBottom ? -base.fNet : 0
    };
  }
  const effVDisp = base.vDisplaced * subFrac;
  const effBuoyant = waterRho * effVDisp * CONST.g;
  const effFNet = effBuoyant - base.weight;
  const surfaced = d < 1.56 && base.fNet > 20;
  return {
    ...base,
    depthM: d,
    subFrac,
    effVDisp,
    effBuoyant,
    effFNet,
    effAcc: effFNet / base.totalMass,
    surfaced,
    onBottom: false,
    normal: 0
  };
}

/* ---------- 3. Multi-layer wall thermal insulation solver ---------- */
const INSULATION_MATERIALS = {
  none: { name: 'Yalıtımsız (Hava Yok)', k: 0.72, color: '#cbd5e1', darkColor: '#475569' },
  air: { name: 'Durgun Hava Boşluğu', k: 0.048, color: '#bae6fd', darkColor: '#0c4a6e' },
  rockwool: { name: 'Taş Yünü', k: 0.040, color: '#fcd34d', darkColor: '#92400e' },
  eps: { name: 'EPS Strafor Köpük', k: 0.034, color: '#f8fafc', darkColor: '#cbd5e1' },
  pur: { name: 'Poliüretan Köpük (PUR)', k: 0.024, color: '#fed7aa', darkColor: '#9a3412' }
};

export function solveWallThermal(matKey, insCm, tIn, tOut) {
  const mat = INSULATION_MATERIALS[matKey] || INSULATION_MATERIALS.eps;
  const dBrick = 0.20;
  const kBrick = 0.60;
  const dPlaster = 0.025;
  const kPlaster = 0.87;
  const dIns = matKey === 'none' ? 0 : Math.max(0, insCm) / 100;
  const rPlaster = dPlaster / kPlaster;
  const rBrick = dBrick / kBrick;
  const rIns = dIns > 0 ? dIns / mat.k : 0;
  const rSurface = 0.17; // R_si + R_se (m²·K/W)
  const rTotal = rSurface + rPlaster + rBrick + rIns + rPlaster;
  const uVal = 1 / rTotal;
  const dT = tIn - tOut;
  const flux = uVal * dT; // W/m²
  const refR = rSurface + 2 * rPlaster + rBrick;
  const refFlux = (1 / refR) * Math.abs(dT);
  const savingPct = refFlux > 1e-6 ? clamp((1 - Math.abs(flux) / refFlux) * 100, 0, 99) : 0;

  // Interface temperatures (interior surface -> plaster/brick -> brick/ins -> ins/plaster -> exterior)
  const t1 = tIn - flux * 0.13;
  const t2 = t1 - flux * rPlaster;
  const t3 = t2 - flux * rBrick;
  const t4 = t3 - flux * rIns;
  const t5 = t4 - flux * rPlaster;
  const dailyKwhPer10m2 = (Math.abs(flux) * 10 * 24) / 1000;
  return { mat, dIns, rBrick, rIns, rTotal, uVal, flux, savingPct, temps: [t1, t2, t3, t4, t5], dailyKwhPer10m2 };
}

export const GRADE9_ENRICHMENT_SIMS = [
  /* =========================================================================
   * 1. FİZ.9.2.4-zengin — Ölçekli Vektörlerin Bileşkesi (k₁A + k₂B + k₃C)
   * ========================================================================= */
  {
    code: 'FİZ.9.2.4-zengin',
    outcomeCode: 'FİZ.9.2.4',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 9.2 Kuvvet ve Hareket — Zenginleştirme: Reel sayıyla çarpılmış vektörlerin bileşkesi',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Ölçekli Vektörlerin Bileşkesi',
    formula: 'R⃗ = k₁A⃗ + k₂B⃗ + k₃C⃗  |  Rₓ = ΣkᵢAᵢcosθᵢ  |  R = √(Rₓ² + R_y²)',
    skill: 'FBAB10 • Reel Sayıyla Ölçeklenen Çoklu Vektör Toplama',
    outcome: 'Bileşke vektör hesaplanırken pozitif ve negatif reel sayılarla çarpılmış üç vektörü uç uca ekleme ve bileşenlerine ayırma yöntemleriyle toplar.',
    context: 'Üç farklı vektörün katsayılarını ve açılarını ayarlayarak bileşkenin yönünü ve büyüklüğünü araştırıyorsun.',
    guide: [
      'k₁ katsayısını pozitiften negatife (-1,5 gibi) çek: k₁A⃗ vektörünün doğrultusunu koruyup yönünü 180° ters çevirdiğini gözlemle.',
      'Uç uca ekleme çokgeni üzerinde başlangıçtan son okun ucuna uzanan yeşil R⃗ bileşkesinin bileşen toplamlarıyla (Rₓ, R_y) birebir örtüştüğünü doğrula.',
      'Denge (R = 0) önayarını seçerek üç ölçekli vektörün kapalı bir üçgen oluşturduğunda bileşkenin sıfırlandığını gör.'
    ],
    steps: [
      'Tahmin Et: k₂’yi +1’den −1’e çevirdiğinde bileşke vektörün büyüklüğü artar mı, azalır mı?',
      'Gözle: B vektörünün açısını önce 0°, sonra 180° seç. Diğer ayarları sabit tutup bileşkeyi karşılaştır.',
      'Açıkla: Bir vektörü negatif reel sayıyla çarpmanın yön ve bileşen işaretlerini nasıl etkilediğini ifade et.'
    ],
    misconception: 'Bir vektör negatif bir sayıyla çarpıldığında büyüklüğünün negatif olduğu düşünülür. Oysa vektörün büyüklüğü her zaman sıfır veya pozitiftir; eksi işareti yalnızca vektörün yönünü 180° ters çevirir.',
    boundary: 'Temel büyüklükler |A| = 4 br, |B| = 3 br ve |C| = 3 br olarak sabitlenmiştir; düzlemsel (2B) kartezyen koordinat sistemi kullanılır.',
    legend: [
      { color: PALETTE.red, label: 'A vektörü' },
      { color: PALETTE.blue, label: 'B vektörü' },
      { color: PALETTE.amber, label: 'C vektörü' },
      { color: PALETTE.emerald, label: 'Bileşke R⃗' }
    ],
    controls: [
      { id: 'k1', label: 'Katsayı k₁', min: -2, max: 2, step: 0.25, default: 1.5, unit: '×' },
      { id: 'angA', label: 'A⃗ Açısı', min: 0, max: 355, step: 5, default: 20, unit: '°' },
      { id: 'k2', label: 'Katsayı k₂', min: -2, max: 2, step: 0.25, default: 1, unit: '×' },
      { id: 'angB', label: 'B⃗ Açısı', min: 0, max: 355, step: 5, default: 110, unit: '°' },
      { id: 'k3', label: 'Katsayı k₃', min: -2, max: 2, step: 0.25, default: -1, unit: '×' },
      { id: 'angC', label: 'C⃗ Açısı', min: 0, max: 355, step: 5, default: 210, unit: '°' }
    ],
    presets: [
      { label: 'Üçlü Kombinasyon', values: { k1: 1.5, angA: 20, k2: 1, angB: 110, k3: -1, angC: 210 } },
      { label: 'Vektör Farkı', values: { k1: 2, angA: 0, k2: -1, angB: 90, k3: 0, angC: 0 } },
      { label: 'Kapalı Üçgen', values: { k1: 0.75, angA: 0, k2: 1, angB: 120, k3: 1, angC: 240 } },
      { label: 'Ters Yönlü İptal', values: { k1: 1.5, angA: 30, k2: -2, angB: 30, k3: 0, angC: 0 } }
    ],
    probe: {
      question: 'A vektörü 4 birim sağa, B vektörü 3 birim yukarı yöneliyor. A’yı 1,5 katına, B’yi ters yönde 2 katına çıkarırsan yeni bileşkenin büyüklüğü kaç birim olur?',
      options: ['0 br', '6 br', '8,49 br', '12 br'],
      correct: 2,
      explanation: '1,5A⃗ = (6, 0) br ve −2B⃗ = (0, −6) br olur. R = √(6² + (−6)²) = √72 ≈ 8,49 br bulunur.'
    },
    init(st) {
      st.t = 0;
      st.puckX = 0;
      st.puckY = 0;
      st.puckVx = 0;
      st.puckVy = 0;
    },
    onControlChange(st) {
      if (!Number.isFinite(st.puckX)) { st.puckX = 0; st.puckY = 0; st.puckVx = 0; st.puckVy = 0; }
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const s = solveScaledVectors(st.k1, st.angA, st.k2, st.angB, st.k3, st.angC);
      if (!Number.isFinite(st.puckX)) { st.puckX = 0; st.puckY = 0; st.puckVx = 0; st.puckVy = 0; }
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const ax = 24 * (s.rx - st.puckX) - 6.4 * st.puckVx;
        const ay = 24 * (s.ry - st.puckY) - 6.4 * st.puckVy;
        st.puckVx += ax * h;
        st.puckVy += ay * h;
        st.puckX += st.puckVx * h;
        st.puckY += st.puckVy * h;
      }
    },
    measure(st) {
      const s = solveScaledVectors(st.k1, st.angA, st.k2, st.angB, st.k3, st.angC);
      const fn = (k) => solveScaledVectors(k, st.angA, st.k2, st.angB, st.k3, st.angC).rMag;
      const b = sampleBounds(fn, -2, 2, [0, s.rMag]);
      return {
        metrics: [
          { label: 'Bileşke |R⃗|', value: fmt(s.rMag, 2), unit: 'br' },
          { label: 'Bileşke Açısı', value: s.rMag > 0.01 ? fmt(s.rDeg, 1) : '—', unit: s.rMag > 0.01 ? '°' : '' },
          { label: 'Toplam Rₓ', value: fmt(s.rx, 2), unit: 'br' },
          { label: 'Toplam R_y', value: fmt(s.ry, 2), unit: 'br' }
        ],
        headers: ['k₁', 'k₂', 'k₃', 'Rₓ (br)', 'R_y (br)', '|R⃗| (br)'],
        row: [fmt(st.k1, 2), fmt(st.k2, 2), fmt(st.k3, 2), fmt(s.rx, 2), fmt(s.ry, 2), fmt(s.rMag, 2)],
        plot: {
          title: 'Bileşke Büyüklüğü – İlk Katsayı',
          xLabel: 'k₁ Katsayısı (×)',
          yLabel: '|R⃗| (br)',
          xMin: -2,
          xMax: 2,
          yMin: 0,
          yMax: Math.max(2, b.yMax),
          color: PALETTE.emerald,
          curveFn: fn,
          point: { x: st.k1, y: s.rMag }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 26, 'birim', 15.2);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveScaledVectors(st.k1, st.angA, st.k2, st.angB, st.k3, st.angC);

      // Studio drafting-board frame with recessed grid and calibrated ruler border
      const frame = lab.drawScienceFrame(-12.2, 7.0, 12.2, -6.9, { radius: 14 });
      ctx.save();
      rrect(ctx, frame.x, frame.y, frame.w, frame.h, 14);
      ctx.clip();

      // Subtle architectural radial vignette over the drafting table
      const bg = ctx.createRadialGradient(
        frame.x + frame.w * 0.44, frame.y + frame.h * 0.5, 24,
        frame.x + frame.w * 0.44, frame.y + frame.h * 0.5, Math.max(frame.w, frame.h) * 0.72
      );
      if (dark) {
        bg.addColorStop(0, 'rgba(30, 58, 138, 0.16)');
        bg.addColorStop(0.6, 'rgba(15, 23, 42, 0.08)');
        bg.addColorStop(1, 'rgba(2, 6, 23, 0.36)');
      } else {
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
        bg.addColorStop(0.65, 'rgba(224, 242, 254, 0.18)');
        bg.addColorStop(1, 'rgba(148, 163, 184, 0.16)');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(frame.x, frame.y, frame.w, frame.h);

      // Fine drafting ruler border ticks along top & left inside edges
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(51, 65, 85, 0.24)';
      ctx.lineWidth = 1;
      for (let wx = -12; wx <= 12; wx += 0.5) {
        const pt = lab.toScreen(wx, 7.0);
        const major = Math.abs(wx - Math.round(wx)) < 1e-4 && Math.round(wx) % 2 === 0;
        const mid = Math.abs(wx - Math.round(wx)) < 1e-4;
        const len = major ? 9 : mid ? 6 : 3.5;
        ctx.beginPath();
        ctx.moveTo(pt.x, frame.y);
        ctx.lineTo(pt.x, frame.y + len);
        ctx.moveTo(pt.x, frame.y + frame.h);
        ctx.lineTo(pt.x, frame.y + frame.h - (len - 1));
        ctx.stroke();
      }
      for (let wy = -6; wy <= 6; wy += 0.5) {
        const pt = lab.toScreen(-12.2, wy);
        const major = Math.abs(wy - Math.round(wy)) < 1e-4 && Math.round(wy) % 2 === 0;
        const mid = Math.abs(wy - Math.round(wy)) < 1e-4;
        const len = major ? 9 : mid ? 6 : 3.5;
        ctx.beginPath();
        ctx.moveTo(frame.x, pt.y);
        ctx.lineTo(frame.x + len, pt.y);
        ctx.stroke();
      }

      // World shift so vector assembly centers comfortably left of telemetry column
      const ox = -2.1;
      const oy = -0.15;
      const oPx = lab.toScreen(ox, oy);
      const pxPerU = Math.max(8, Math.abs(lab.toScreen(ox + 1, oy).x - oPx.x));

      // Fine square grid aligned to drafting origin
      ctx.lineWidth = 1;
      for (let gx = -10; gx <= 12; gx++) {
        const sp = lab.toScreen(ox + gx, oy);
        ctx.strokeStyle = gx === 0
          ? (dark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(30, 41, 59, 0.45)')
          : (gx % 2 === 0
            ? (dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.11)')
            : (dark ? 'rgba(148, 163, 184, 0.06)' : 'rgba(51, 65, 85, 0.05)'));
        ctx.beginPath();
        ctx.moveTo(sp.x, frame.y + 8);
        ctx.lineTo(sp.x, frame.y + frame.h - 8);
        ctx.stroke();
      }
      for (let gy = -7; gy <= 7; gy++) {
        const sp = lab.toScreen(ox, oy + gy);
        ctx.strokeStyle = gy === 0
          ? (dark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(30, 41, 59, 0.45)')
          : (gy % 2 === 0
            ? (dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.11)')
            : (dark ? 'rgba(148, 163, 184, 0.06)' : 'rgba(51, 65, 85, 0.05)'));
        ctx.beginPath();
        ctx.moveTo(frame.x + 8, sp.y);
        ctx.lineTo(frame.x + frame.w - 8, sp.y);
        ctx.stroke();
      }

      // Translucent brass/glass azimuth protractor ring centered at origin
      const rOuter = Math.max(48, Math.min(pxPerU * 5.6, frame.h * 0.39));
      const rInner = Math.max(30, rOuter - 15);
      ctx.fillStyle = dark ? 'rgba(56, 189, 248, 0.045)' : 'rgba(14, 165, 233, 0.05)';
      ctx.beginPath();
      ctx.arc(oPx.x, oPx.y, rOuter, 0, Math.PI * 2);
      ctx.arc(oPx.x, oPx.y, rInner, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(125, 211, 252, 0.24)' : 'rgba(2, 132, 199, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(oPx.x, oPx.y, rOuter, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(oPx.x, oPx.y, rInner, 0, Math.PI * 2);
      ctx.stroke();

      for (let deg = 0; deg < 360; deg += 15) {
        const rad = -deg * DEG;
        const isCard = deg % 90 === 0;
        const isMaj = deg % 45 === 0;
        const tIn = isCard ? rInner - 5 : isMaj ? rInner - 1 : rOuter - 7;
        ctx.strokeStyle = isMaj
          ? (dark ? 'rgba(186, 230, 253, 0.42)' : 'rgba(3, 105, 161, 0.38)')
          : (dark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(71, 85, 105, 0.22)');
        ctx.lineWidth = isMaj ? 1.25 : 0.85;
        ctx.beginPath();
        ctx.moveTo(oPx.x + Math.cos(rad) * tIn, oPx.y + Math.sin(rad) * tIn);
        ctx.lineTo(oPx.x + Math.cos(rad) * rOuter, oPx.y + Math.sin(rad) * rOuter);
        ctx.stroke();
        if (isMaj) {
          const rLbl = rOuter + 12;
          ctx.font = isCard ? '700 10px "JetBrains Mono", monospace' : '600 9px "JetBrains Mono", monospace';
          ctx.fillStyle = dark ? 'rgba(186, 230, 253, 0.62)' : 'rgba(3, 105, 161, 0.62)';
          if (deg !== 90 && deg !== 270) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(deg + '°', oPx.x + Math.cos(rad) * rLbl, oPx.y + Math.sin(rad) * rLbl);
          }
        }
      }
      ctx.textBaseline = 'alphabetic';

      // Axis arrowheads & labels
      const xEnd = lab.toScreen(ox + 7.4, oy);
      const yEnd = lab.toScreen(ox, oy + 6.2);
      drawArrowPx(ctx, oPx.x, oPx.y, xEnd.x, xEnd.y, dark ? 'rgba(148,163,184,0.55)' : 'rgba(51,65,85,0.48)', 1.4, 6);
      drawArrowPx(ctx, oPx.x, oPx.y, yEnd.x, yEnd.y, dark ? 'rgba(148,163,184,0.55)' : 'rgba(51,65,85,0.48)', 1.4, 6);
      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#334155';
      ctx.textAlign = 'right';
      ctx.fillText('+x (br)', xEnd.x - 4, xEnd.y + 15);
      ctx.textAlign = 'center';
      ctx.fillText('+y (br)', yEnd.x, yEnd.y - 7);

      // Subtle dashed base unit reference vectors (A, B, C) from origin
      const ghostTags = [];
      const drawGhostRef = (mag, deg, color, tag) => {
        const gx = mag * Math.cos(deg * DEG);
        const gy = mag * Math.sin(deg * DEG);
        const p1 = lab.toScreen(ox + gx * 0.55, oy + gy * 0.55);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = rgbaFromHex(color, dark ? 0.36 : 0.42);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(oPx.x, oPx.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = dark ? '#0f172a' : '#ffffff';
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = rgbaFromHex(toneColor(color, dark), 0.72);
        ctx.textAlign = 'center';
        let lx = p1.x + Math.cos(-deg * DEG) * 10;
        let ly = p1.y + Math.sin(-deg * DEG) * 10 + 3;
        const offsets = [0, -13, 13, -26, 26];
        for (const dy of offsets) {
          const hit = ghostTags.some((g) => Math.abs(lx - g.x) < 15 && Math.abs((ly + dy) - g.y) < 12);
          if (!hit) { ly += dy; break; }
        }
        ghostTags.push({ x: lx, y: ly });
        ctx.fillText(tag, lx, ly);
        ctx.restore();
      };

      // Auto-scale drawing nicely if giant resultant would push out of board
      const ptsWorld = [
        [0, 0],
        [s.ax, s.ay],
        [s.ax + s.bx, s.ay + s.by],
        [s.rx, s.ry]
      ];
      let maxSpanX = 6.2;
      let maxSpanY = 4.6;
      for (const [wx, wy] of ptsWorld) {
        maxSpanX = Math.max(maxSpanX, Math.abs(wx));
        maxSpanY = Math.max(maxSpanY, Math.abs(wy));
      }
      const vScale = Math.min(0.68, 7.2 / maxSpanX, 5.2 / maxSpanY);
      const toVecPx = (vx, vy) => lab.toScreen(ox + vx * vScale, oy + vy * vScale);

      drawGhostRef(s.baseA * vScale / 0.55, st.angA, PALETTE.cyan, 'A⃗');
      drawGhostRef(s.baseB * vScale / 0.55, st.angB, PALETTE.amber, 'B⃗');
      drawGhostRef(s.baseC * vScale / 0.55, st.angC, PALETTE.violet, 'C⃗');

      const p0 = toVecPx(0, 0);
      const p1 = toVecPx(s.ax, s.ay);
      const p2 = toVecPx(s.ax + s.bx, s.ay + s.by);
      const pR = toVecPx(s.rx, s.ry);
      const pRx = toVecPx(s.rx, 0);
      if ((st.t || 0) > 0.01 && Number.isFinite(st.puckX) && Number.isFinite(st.puckY)) {
        const pLive = toVecPx(st.puckX, st.puckY);
        ctx.save();
        ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.45);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pLive.x, pLive.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, 0.25);
        ctx.beginPath(); ctx.arc(pLive.x, pLive.y, 12, 0, Math.PI * 2); ctx.fill();
        drawShadedSphere(ctx, pLive.x, pLive.y, 6, PALETTE.emerald, { rim: true });
        ctx.restore();
      }

      // Shaded polygon fill of the vector chain + right triangle for Rx / Ry projections
      if (s.rMag > 0.08) {
        ctx.save();
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.10 : 0.11);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pRx.x, pRx.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.closePath();
        ctx.fill();

        // Right-angle marker at (Rx, 0)
        if (Math.abs(pRx.x - p0.x) > 14 && Math.abs(pR.y - pRx.y) > 14) {
          const sx = pRx.x > p0.x ? -9 : 9;
          const sy = pR.y < pRx.y ? -9 : 9;
          ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.58);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pRx.x + sx, pRx.y);
          ctx.lineTo(pRx.x + sx, pRx.y + sy);
          ctx.lineTo(pRx.x, pRx.y + sy);
          ctx.stroke();
        }

        // Dashed Rx and Ry legs with labels
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.65 : 0.72);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pRx.x, pRx.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (Math.abs(s.rx) > 0.25 && Math.abs(s.ry) > 0.35) {
          const rxMidX = (p0.x + pRx.x) * 0.5;
          const nearAxisLabel = Math.abs(rxMidX - (xEnd.x - 24)) < 54;
          const rxY = pRx.y + ((s.ry >= 0 && !nearAxisLabel) ? 16 : -16);
          drawPill(ctx, rxMidX, rxY, `Rₓ=${fmt(s.rx, 1)}`, PALETTE.emerald, dark, { fontSize: 9.6, height: 18, padX: 7, mono: true });
        }
        if (Math.abs(s.ry) > 0.25) {
          const rightLimit = lab.width - (lab.insets?.right || 0) - 220;
          const ryPlaceLeft = s.rx < 0 || pRx.x + 64 > rightLimit;
          const ryX = pRx.x + (ryPlaceLeft ? -34 : 34);
          let ryY = (pRx.y + pR.y) * 0.5;
          if (Math.abs(ryY - (xEnd.y + 15)) < 18 && ryX > xEnd.x - 72) {
            ryY -= 20;
          }
          drawPill(ctx, ryX, ryY, `Rᵧ=${fmt(s.ry, 1)}`, PALETTE.emerald, dark, { fontSize: 9.6, height: 18, padX: 7, mono: true });
        }

        // Resultant azimuth angle wedge
        const rLenPx = Math.hypot(pR.x - p0.x, pR.y - p0.y);
        const arcR = clamp(rLenPx * 0.32, 20, 46);
        const angCanvas = -s.rDeg * DEG;
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.22 : 0.18);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.arc(p0.x, p0.y, arcR, 0, angCanvas, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = toneColor(PALETTE.emerald, dark);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, arcR, 0, angCanvas, true);
        ctx.stroke();

        const midAng = -(s.rDeg * 0.5) * DEG;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = toneColor(PALETTE.emerald, dark);
        ctx.textAlign = 'center';
        ctx.fillText(`${fmt(s.rDeg, 0)}°`, p0.x + Math.cos(midAng) * (arcR + 13), p0.y + Math.sin(midAng) * (arcR + 13) + 3);
        ctx.restore();
      }

      // Helper to render tip-to-tail vectors with luminous under-glow and crisp badge
      const drawChainVec = (a, b, color, label, isRes = false) => {
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 3) return;
        ctx.save();
        ctx.strokeStyle = rgbaFromHex(color, isRes ? (dark ? 0.34 : 0.24) : (dark ? 0.22 : 0.16));
        ctx.lineWidth = isRes ? 11 : 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();

        drawArrowPx(ctx, a.x, a.y, b.x, b.y, toneColor(color, dark), isRes ? 3.8 : 2.9, isRes ? 11 : 8.5, { outline: true });

        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const nx = -(b.y - a.y) / len;
        const ny = (b.x - a.x) / len;
        const off = isRes ? -16 : 15;
        drawPill(ctx, mx + nx * off, my + ny * off, label, color, dark, {
          fontSize: isRes ? 10.6 : 9.8,
          height: isRes ? 21 : 19,
          padX: 7,
          mono: false
        });
      };

      drawChainVec(p0, p1, PALETTE.cyan, `${fmt(st.k1, 1)}A⃗`);
      drawChainVec(p1, p2, PALETTE.amber, `${fmt(st.k2, 1)}B⃗`);
      drawChainVec(p2, pR, PALETTE.violet, `${fmt(st.k3, 1)}C⃗`);

      if (s.rMag > 0.08) {
        drawChainVec(p0, pR, PALETTE.emerald, `R⃗ = ${fmt(s.rMag, 2)}`, true);
      } else {
        drawShadedSphere(ctx, p0.x, p0.y, 8, PALETTE.emerald, { glow: 0.7 });
      }

      // Machined brass/colored drafting pins at origin and tip-to-tail junctions
      drawBrassPin(ctx, p1.x, p1.y, 4.2, 'cyan');
      drawBrassPin(ctx, p2.x, p2.y, 4.2, 'brass');
      drawBrassPin(ctx, pR.x, pR.y, 5.2, 'emerald');
      drawBrassPin(ctx, p0.x, p0.y, 5.6, 'brass');

      // Top-left scale indicator pill (compact on narrow viewports)
      const hdrTxt = lab.width < 1040 ? 'Bileşke vektör' : 'Uç Uca Ekleme';
      drawPill(ctx, frame.x + 14, frame.y + 22, hdrTxt, PALETTE.cyan, dark, { align: 'left', fontSize: 10.4, height: 22, dot: true });

      // Right studio telemetry sidebar: twin backlit LCD digital meters + vector components table
      const sideW = clamp(frame.w * 0.255, 168, 212);
      const sideX = frame.x + frame.w - sideW - 12;
      const sideY = frame.y + 14;
      const meterGap = 8;
      const meterW = (sideW - meterGap) * 0.5;

      drawDigitalMeter(ctx, sideX, sideY, meterW, 64, {
        title: 'BİLEŞKE |R⃗|',
        value: fmt(s.rMag, 2),
        unit: 'br',
        accent: PALETTE.emerald,
        dark,
        ledOn: s.rMag > 0.08,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX + meterW + meterGap, sideY, meterW, 64, {
        title: 'YÖN AÇISI θ',
        value: s.rMag > 0.08 ? fmt(s.rDeg, 1) : '—',
        unit: s.rMag > 0.08 ? '°' : '',
        accent: PALETTE.cyan,
        dark,
        ledOn: s.rMag > 0.08,
        radius: 8
      });

      const tblY = sideY + 74;
      const tblH = 152;
      drawCard(ctx, sideX, tblY, sideW, tblH, dark, { title: 'Bileşen Dökümü', accent: PALETTE.cyan, radius: 10 });
      const rows = [
        ['k₁A⃗', s.ax, s.ay, PALETTE.cyan],
        ['k₂B⃗', s.bx, s.by, PALETTE.amber],
        ['k₃C⃗', s.cx, s.cy, PALETTE.violet],
        ['R⃗', s.rx, s.ry, PALETTE.emerald]
      ];
      ctx.font = '600 9.6px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      ctx.textAlign = 'left';
      ctx.fillText('Vektör', sideX + 12, tblY + 40);
      ctx.textAlign = 'right';
      ctx.fillText('x (br)', sideX + sideW - 62, tblY + 40);
      ctx.fillText('y (br)', sideX + sideW - 12, tblY + 40);

      rows.forEach(([lbl, vx, vy, col], idx) => {
        const ry = tblY + 62 + idx * 24;
        if (idx === 3) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(51,65,85,0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sideX + 10, ry - 15);
          ctx.lineTo(sideX + sideW - 10, ry - 15);
          ctx.stroke();
          ctx.fillStyle = rgbaFromHex(PALETTE.emerald, dark ? 0.14 : 0.10);
          rrect(ctx, sideX + 8, ry - 12, sideW - 16, 20, 5);
          ctx.fill();
        }
        ctx.fillStyle = toneColor(col, dark);
        ctx.beginPath();
        ctx.arc(sideX + 16, ry - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = idx === 3 ? '700 10.6px "Outfit", sans-serif' : '600 10.4px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        drawRichCtxText(ctx, lbl, sideX + 24, ry);
        ctx.font = idx === 3 ? '700 10.2px "JetBrains Mono", monospace' : '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.textAlign = 'right';
        ctx.fillText((vx >= 0 ? '+' : '') + fmt(vx, 1), sideX + sideW - 62, ry);
        ctx.fillText((vy >= 0 ? '+' : '') + fmt(vy, 1), sideX + sideW - 12, ry);
      });

      // Bottom status pill (compact on narrow viewports)
      const statusTxt = s.rMag < 0.08
        ? 'DENGE / SIFIR BİLEŞKE (R⃗ ≈ 0)'
        : lab.width < 1040
          ? `|R⃗| = ${fmt(s.rMag, 2)} br  ·  (${fmt(s.rx, 1)}; ${fmt(s.ry, 1)})  ·  ${fmt(s.rDeg, 1)}°`
          : `Bileşke = ${fmt(s.rMag, 2)} br  ·  Rₓ = ${fmt(s.rx, 2)}, Rᵧ = ${fmt(s.ry, 2)}  ·  θ = ${fmt(s.rDeg, 1)}°`;
      drawPill(ctx, frame.x + (frame.w - sideW) * 0.5, frame.y + frame.h - 20, statusTxt, s.rMag < 0.08 ? PALETTE.emerald : PALETTE.cyan, dark, { fontSize: 10.4, height: 22 });

      // Outer machined rim highlight
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.4;
      rrect(ctx, frame.x, frame.y, frame.w, frame.h, 14);
      ctx.stroke();
      ctx.restore();
      lab.registerScrubHandle(
        'vec_k1',
        -6.5,
        2.4,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.k1;
          st.k1 = clamp(Math.round((base + dxPx / 48) * 4) / 4, -2, 2);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.blue, axis: 'x', hint: '⇄ Katsayı k₁', getValue: () => st.k1 }
      );
      lab.registerScrubHandle(
        'vec_anga',
        -6.5,
        0.0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.angA;
          st.angA = clamp(Math.round((base - dyPx * 1.4) / 5) * 5, 0, 355);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Açı A (°)', getValue: () => st.angA }
      );
      lab.registerScrubHandle(
        'vec_k2',
        -6.5,
        -2.4,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.k2;
          st.k2 = clamp(Math.round((base + dxPx / 48) * 4) / 4, -2, 2);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'x', hint: '⇄ Katsayı k₂', getValue: () => st.k2 }
      );
    }
  },

  /* =========================================================================
   * 2. FİZ.9.3.5-zengin — Hava Kesesi ve Denizaltı Dalış Dengesi (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.9.3.5-zengin',
    outcomeCode: 'FİZ.9.3.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 9.3 Akışkanlar — ★ Fen Lisesi Zenginleştirme: Balık hava kesesi ve denizaltı denge ilkesi',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: false,
    title: 'Hava Kesesi ve Denizaltı Dalış Dengesi',
    formula: 'F_k = ρ_sıvı·V_batan·g  |  G = (m_gövde + m_su)·g  |  P = P₀ + ρgh',
    skill: 'FBAB8 • Kaldırma Kuvvetiyle Derinlik ve Basınç Dengesi Modelleme',
    outcome: 'Denizaltıların safra tankına su alıp vererek ağırlığını değiştirmesi ile balıkların hava kesesi hacmini ayarlayarak batan hacmini değiştirmesi arasındaki kaldırma kuvveti ilkesini karşılaştırır.',
    context: 'TYMM 9.3 yıldızlı zenginleştirme kapsamında, rijit gövdeli denizaltı (hacim sabit, kütle değişken) ile esnek hava keseli biyo-ilhamlı model (kütle sabit, hacim basınca duyarlı) karşılaştırılır.',
    guide: [
      'Denizaltı modunda safra doluluğunu %48 civarına getirerek ortalama yoğunluğu deniz suyu yoğunluğuna (1025 kg/m³) eşitle ve askıda kalma dengesini yakala.',
      'Doluluğu %75’e çıkarıp G > F_k olduğu için dalış ivmesinin aşağı döndüğünü, %15’e indirip yüzeye çıkışı gözlemle.',
      'Modeli "Esnek Hava Kesesi (Balık)" yapıp derinliği artır: hidrostatik basınç arttıkça kesenin büzülüp V_batan ve F_k değerini azalttığını incele.'
    ],
    steps: [
      'Tahmin Et: Esnek hava keseli bir balık daha derine indiğinde gaz pompalamazsa dengesi nasıl bozulur?',
      'Gözle: Her iki modda derinlik ve doluluk sürgülerini değiştirip kuvvet oklarını ve basınç ölçeri izle.',
      'Açıkla: Denizaltı ve balık hangi koşullarda yüzüyor, batıyor veya askıda kalıyor? Kütle ve hacim kayıtlarını karşılaştır.'
    ],
    misconception: 'Derinliğe inildikçe suya tamamen batmış rijit bir denizaltıya etki eden kaldırma kuvvetinin arttığı sanılır. Oysa alt ve üst yüzeylere etki eden basınçlar aynı miktarda arttığı için basınç farkı ve dolayısıyla F_k derinlikten bağımsızdır (esnek gaz kesesi sıkışmadığı sürece).',
    boundary: 'Sıvı sıkıştırılamaz kabul edilir; gövde kuru kütlesi 820 kg, toplam referans hacmi 1,00 m³ ve tank/kese kapasitesi 0,42 m³ alınmıştır.',
    legend: [
      { color: PALETTE.emerald, label: 'Kaldırma Kuvveti (F_k)' },
      { color: PALETTE.orange, label: 'Toplam Ağırlık (G)' },
      { color: PALETTE.cyan, label: 'Hava Hacmi (V_hava)' },
      { color: PALETTE.blue, label: 'Safra Suyu' }
    ],
    controls: [
      {
        id: 'model',
        label: 'Denge Mekanizması',
        type: 'select',
        default: 'sub',
        options: [
          { value: 'sub', label: 'Denizaltı (Rijit Safra Tankı)' },
          { value: 'fish', label: 'Balık (Esnek Hava Kesesi)' }
        ]
      },
      { id: 'ballast', label: 'Su Doluluğu / Sönme', min: 0, max: 100, step: 1, default: 46, unit: '%' },
      { id: 'depth', label: 'Referans Derinlik', min: 2, max: 30, step: 1, default: 10, unit: 'm' },
      { id: 'waterRho', label: 'Sıvı Yoğunluğu', min: 1000, max: 1200, step: 5, default: 1025, unit: 'kg/m³' }
    ],
    presets: [
      { label: 'Denizaltı Askıda', values: { model: 'sub', ballast: 48, depth: 12, waterRho: 1025 } },
      { label: 'Denizaltı Hızlı Dalış', values: { model: 'sub', ballast: 82, depth: 18, waterRho: 1025 } },
      { label: 'Denizaltı Yüzeye Çıkış', values: { model: 'sub', ballast: 15, depth: 10, waterRho: 1025 } },
      { label: 'Balık Hava Kesesi', values: { model: 'fish', ballast: 10, depth: 20, waterRho: 1025 } }
    ],
    probe: {
      question: 'Rijit gövdeli bir denizaltı, tamamen su altındayken safra tanklarına ekstra su almadan 10 m derinlikten 30 m derinliğe inerse gövdeye etki eden kaldırma kuvveti (F_k) nasıl değişir?',
      options: ['Üç katına çıkar.', 'Azalır.', 'Değişmez.', 'Sıfırlanır.'],
      correct: 2,
      explanation: 'Tamamen batmış rijit gövdenin dış hacmi (V_batan) ve sıvı yoğunluğu (ρ) sabit kaldığından F_k = ρ·V_batan·g derinlikle değişmez; ancak dış hidrostatik basınç artar.'
    },
    init(st) {
      const refD = clamp(Number(st.depth ?? 10), 2, 30);
      st.phase = 0;
      st.curDepth = refD;
      st._lastDepthCtrl = refD;
      st.vy = 0;
      st.pitch = 0;
      st.lastBallast = clamp(Number(st.ballast ?? 46), 0, 100);
      st.valvePulse = 0;
      st.bubbles = [];
    },
    onControlChange(st, reason) {
      if (reason === 'scrub') return;
      if (reason === 'depth' || reason === 'replay' || reason === 'preset') {
        const refD = clamp(Number(st.depth ?? 10), 2, 30);
        st.curDepth = refD;
        st._lastDepthCtrl = refD;
        st.vy = 0;
        st.pitch = 0;
        if (reason === 'replay') {
          st.bubbles = [];
          st.valvePulse = 0;
        }
      }
      syncBallastState(st);
    },
    update(st, dt) {
      const safeDt = Math.max(0, Number(dt) || 0);
      st.phase = (st.phase || 0) + safeDt;
      let d = syncBallastState(st);
      let vy = Number(st.vy) || 0;
      if (safeDt > 0) {
        const nSub = Math.min(60, Math.max(1, Math.ceil(safeDt / 0.02)));
        const h = safeDt / nSub;
        for (let i = 0; i < nSub; i++) {
          const cur = evalBallastAt(st, d);
          // Positive vy increases depth (downward diving)
          const drag = cur.surfaced ? 1.85 : 0.55;
          const accDown = (-cur.effFNet / Math.max(100, cur.totalMass)) - drag * vy;
          vy += accDown * h;
          d += vy * h;
          if (d <= 0) {
            d = 0;
            if (vy < 0) vy = 0;
          } else if (d >= 30) {
            d = 30;
            if (vy > 0) vy = 0;
          }
        }
        st.curDepth = d;
        st.vy = Math.abs(vy) < 0.002 && Math.abs(evalBallastAt(st, d).effFNet) < 12 ? 0 : vy;
        const nowEval = evalBallastAt(st, d);
        const targetPitch = nowEval.onBottom || (nowEval.surfaced && Math.abs(st.vy) < 0.06)
          ? 0
          : clamp(st.vy * 0.11, -0.26, 0.26);
        st.pitch = (Number(st.pitch) || 0) + (targetPitch - (Number(st.pitch) || 0)) * Math.min(1, safeDt * 5.5);
        if (st.valvePulse) {
          const nextP = Math.abs(st.valvePulse) - safeDt * 0.85;
          st.valvePulse = nextP <= 0 ? 0 : Math.sign(st.valvePulse) * nextP;
        }
        // Gentle trail bubbles while diving/surfacing
        if (Math.abs(st.vy) > 0.22 && st.bubbles.length < 24 && Math.sin(st.phase * 28) > 0.82) {
          st.bubbles.push({
            ox: -82 + Math.sin(st.phase * 11) * 16,
            oy: (Math.cos(st.phase * 13) * 14),
            r: 1.9 + (st.bubbles.length % 3) * 0.8,
            life: 0.95
          });
        }
        for (let i = st.bubbles.length - 1; i >= 0; i--) {
          const b = st.bubbles[i];
          b.oy -= safeDt * (34 + b.r * 9);
          b.ox += Math.sin(st.phase * 6 + i) * safeDt * 8;
          b.life -= safeDt * 0.65;
          if (b.life <= 0) st.bubbles.splice(i, 1);
        }
      }
    },
    measure(st) {
      const comp = st.model === 'fish';
      const dNow = syncBallastState(st);
      const s = evalBallastAt(st, dNow);
      const fn = (d) => evalBallastAt(st, d).effBuoyant / 1000;
      const b = sampleBounds(fn, 0, 30, [s.weight / 1000, s.effBuoyant / 1000]);
      const avgRhoEff = s.totalMass / Math.max(0.1, s.effVDisp);
      return {
        metrics: [
          { label: 'Kaldırma Kuvveti (F_k)', value: fmt(s.effBuoyant / 1000, 2), unit: 'kN' },
          { label: 'Ağırlık (G)', value: fmt(s.weight / 1000, 2), unit: 'kN' },
          { label: 'Net İvme (a)', value: `${s.effAcc >= 0.005 ? '+' : ''}${fmt(Math.abs(s.effAcc) < 0.005 ? 0 : s.effAcc, 2)}`, unit: 'm/s²' },
          { label: 'Dış Basınç (P)', value: fmt(s.pAbs / 101325, 2), unit: 'atm' },
          { label: 'Askıda kalma ayarı', value: s.neutralFill === null ? 'Bu derinlikte mümkün değil' : `≈ %${fmt(s.neutralFill, 1)}`, unit: '' }
        ],
        headers: ['Model', 'Doluluk (%)', 'h (m)', 'ρ_ort (kg/m³)', 'F_k (kN)', 'G (kN)'],
        row: [comp ? 'Balık Kesesi' : 'Denizaltı', fmt(st.ballast, 0), fmt(dNow, 1), fmt(avgRhoEff, 0), fmt(s.effBuoyant / 1000, 2), fmt(s.weight / 1000, 2)],
        plot: {
          title: 'Kaldırma Kuvveti – Derinlik Grafiği',
          xLabel: 'Derinlik h (m)',
          yLabel: 'Kaldırma Kuvveti F_k (kN)',
          xMin: 0,
          xMax: 30,
          yMin: Math.max(0, b.yMin),
          yMax: Math.max(12.5, b.yMax),
          color: PALETTE.emerald,
          primaryLabel: 'Kaldırma kuvveti (F_k)',
          secondaryLabel: 'Ağırlık (G)',
          secondaryColor: PALETTE.orange,
          curveFn: fn,
          secondaryFn: () => s.weight / 1000,
          point: { x: clamp(dNow, 0, 30), y: s.effBuoyant / 1000 }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 13, '', 7.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const comp = st.model === 'fish';
      const dNow = syncBallastState(st);
      const s = evalBallastAt(st, dNow);
      const vy = Number(st.vy) || 0;
      const phase = Number(st.phase) || 0;
      const depthToY = (m) => 2.52 - (clamp(m, 0, 30) / 30) * 4.84;

      const salU = clamp((Number(st.waterRho ?? 1025) - 1000) / 200, 0, 1);
      const pTopL = lab.toScreen(-5.95, 3.68);
      const pWaterL = lab.toScreen(-5.95, 2.66);
      const pBotR = lab.toScreen(5.95, -2.96);
      const tankX = pTopL.x;
      const tankY = pTopL.y;
      const tankW = Math.max(40, pBotR.x - pTopL.x);
      const tankH = Math.max(40, pBotR.y - pTopL.y);
      const waterY = pWaterL.y;
      const waterH = Math.max(20, pBotR.y - waterY);

      // Subtle floor shadow under the glass observation tank
      drawContactShadow(ctx, tankX + tankW * 0.5, tankY + tankH + 5, tankW * 0.48, 8, dark ? 0.45 : 0.22);

      ctx.save();
      rrect(ctx, tankX, tankY, tankW, tankH, 14);
      ctx.clip();

      // Curated sky above waterline (twilight + subtle stars in dark mode, coastal daylight + clouds in light mode)
      if (dark) {
        drawAtmosphere(ctx, tankX, tankY, tankW, waterY - tankY + 6, '#050b18', '#0f1f3a', '#1e3a5f', 0.62);
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        for (let i = 0; i < 22; i++) {
          const sx = tankX + ((i * 83 + 17) % 100) / 100 * tankW;
          const sy = tankY + 6 + ((i * 37 + 9) % 72) / 100 * Math.max(8, waterY - tankY - 12);
          const sr = 0.7 + (i % 3) * 0.42;
          ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(phase * 0.9 + i));
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        // Soft moon reflection glow
        const mg = ctx.createRadialGradient(tankX + tankW * 0.72, tankY + (waterY - tankY) * 0.42, 2, tankX + tankW * 0.72, tankY + (waterY - tankY) * 0.42, 34);
        mg.addColorStop(0, 'rgba(241, 245, 249, 0.9)');
        mg.addColorStop(0.28, 'rgba(186, 230, 253, 0.28)');
        mg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(tankX + tankW * 0.72, tankY + (waterY - tankY) * 0.42, 34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawAtmosphere(ctx, tankX, tankY, tankW, waterY - tankY + 6, '#7dd3fc', '#bae6fd', '#f0f9ff', 0.58);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        for (const [fx, fy, rx] of [[0.24, 0.48, 34], [0.56, 0.38, 28], [0.78, 0.54, 38]]) {
          const cx = tankX + tankW * fx;
          const cy = tankY + Math.max(10, (waterY - tankY) * fy);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, 9, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - rx * 0.42, cy + 2, rx * 0.58, 7, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + rx * 0.45, cy + 2, rx * 0.55, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Multi-stop salinity-reactive ocean gradient
      const wg = ctx.createLinearGradient(0, waterY, 0, pBotR.y);
      if (dark) {
        wg.addColorStop(0, `rgb(${Math.round(14 - salU * 4)}, ${Math.round(92 + salU * 26)}, ${Math.round(134 - salU * 14)})`);
        wg.addColorStop(0.28, `rgb(${Math.round(10 + salU * 4)}, ${Math.round(64 + salU * 22)}, ${Math.round(98 - salU * 10)})`);
        wg.addColorStop(0.72, `rgb(${Math.round(6 + salU * 4)}, ${Math.round(35 + salU * 14)}, ${Math.round(58 - salU * 8)})`);
        wg.addColorStop(1, '#020817');
      } else {
        wg.addColorStop(0, `rgb(${Math.round(56 - salU * 26)}, ${Math.round(196 - salU * 10)}, ${Math.round(248 - salU * 62)})`);
        wg.addColorStop(0.32, `rgb(${Math.round(14 + salU * 6)}, ${Math.round(148 - salU * 4)}, ${Math.round(212 - salU * 54)})`);
        wg.addColorStop(0.75, `rgb(${Math.round(10 + salU * 4)}, ${Math.round(94 + salU * 8)}, ${Math.round(148 - salU * 38)})`);
        wg.addColorStop(1, `rgb(${Math.round(8 - salU * 2)}, ${Math.round(54 + salU * 10)}, ${Math.round(86 - salU * 20)})`);
      }
      ctx.fillStyle = wg;
      ctx.fillRect(tankX, waterY - 2, tankW, waterH + 4);
      studioArt.surface(ctx,'water',tankX,waterY,tankW,waterH,.88);
      for(const x of [tankX+2,tankX+tankW-8]){
        studioArt.metal(ctx,x,tankY,6,tankH);
        for(const y of [tankY+7,tankY+tankH-7])studioArt.collar(ctx,x+3,y,5,6);
      }

      // Animated angled caustic light shafts descending from the surface
      for (let i = 0; i < 6; i++) {
        const sway = Math.sin(phase * 0.75 + i * 1.4) * 14;
        const xTop = tankX + tankW * (0.14 + i * 0.145) + sway;
        const wTop = 18 + (i % 3) * 11;
        const wBot = wTop * 2.55;
        const shaftH = waterH * (0.68 + (i % 2) * 0.22);
        const sg = ctx.createLinearGradient(xTop, waterY, xTop - 36, waterY + shaftH);
        const alpha = dark ? (0.075 - (i % 2) * 0.02) : (0.14 - (i % 2) * 0.035);
        sg.addColorStop(0, `rgba(224, 242, 254, ${alpha})`);
        sg.addColorStop(0.65, `rgba(125, 211, 252, ${alpha * 0.32})`);
        sg.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(xTop - wTop * 0.5, waterY);
        ctx.lineTo(xTop + wTop * 0.5, waterY);
        ctx.lineTo(xTop - 38 + wBot * 0.5, waterY + shaftH);
        ctx.lineTo(xTop - 38 - wBot * 0.5, waterY + shaftH);
        ctx.closePath();
        ctx.fill();
      }

      // Suspended salinity/plankton motes (denser & brighter in high-salinity water)
      const nSpecks = Math.round(14 + salU * 38);
      for (let i = 0; i < nSpecks; i++) {
        const driftX = Math.sin(phase * 0.55 + i * 2.1) * 5;
        const driftY = Math.cos(phase * 0.4 + i * 1.7) * 3;
        const sx = tankX + 46 + (((i * 97 + 23) % 100) / 100) * (tankW - 60) + driftX;
        const sy = waterY + 14 + (((i * 53 + 11) % 100) / 100) * (waterH - 42) + driftY;
        ctx.fillStyle = salU > 0.08
          ? (dark ? `rgba(153, 246, 228, ${0.11 + salU * 0.22})` : `rgba(240, 253, 250, ${0.18 + salU * 0.26})`)
          : 'rgba(224, 242, 254, 0.14)';
        ctx.beginPath();
        ctx.arc(sx, sy, 0.9 + (i % 3) * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant seabed ridge + gently swaying kelp silhouettes + foreground textured sand
      const seabedPx = Math.min(pBotR.y - 10, lab.toScreen(0, depthToY(30)).y + (comp ? 42 : 36));
      ctx.fillStyle = dark ? 'rgba(15, 36, 46, 0.65)' : 'rgba(15, 76, 98, 0.28)';
      ctx.beginPath();
      ctx.moveTo(tankX, seabedPx + 4);
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const dx = tankX + t * tankW;
        const dy = seabedPx - 10 - Math.sin(t * Math.PI * 3.1 + 0.6) * 8 - Math.cos(t * Math.PI * 6) * 3;
        ctx.lineTo(dx, dy);
      }
      ctx.lineTo(tankX + tankW, pBotR.y);
      ctx.lineTo(tankX, pBotR.y);
      ctx.closePath();
      ctx.fill();

      // Gentle swaying kelp fronds flanking edges
      for (const [fx, hKelp, col] of [[0.14, 48, '#0f766e'], [0.165, 36, '#115e59'], [0.76, 44, '#0f766e'], [0.80, 56, '#134e4a'], [0.89, 38, '#0f766e']]) {
        const bx = tankX + tankW * fx;
        ctx.strokeStyle = dark ? rgbaFromHex(col, 0.52) : rgbaFromHex('#047857', 0.36);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, seabedPx + 3);
        const sway1 = Math.sin(phase * 1.15 + fx * 18) * 6;
        const sway2 = Math.cos(phase * 0.95 + fx * 12) * 9;
        ctx.bezierCurveTo(bx + sway1, seabedPx - hKelp * 0.38, bx - sway1 * 0.6, seabedPx - hKelp * 0.72, bx + sway2, seabedPx - hKelp);
        ctx.stroke();
      }

      // Shaded sandy seabed
      const sandG = ctx.createLinearGradient(0, seabedPx - 2, 0, pBotR.y);
      if (dark) {
        sandG.addColorStop(0, '#4d3d29');
        sandG.addColorStop(0.35, '#32271b');
        sandG.addColorStop(1, '#1c150e');
      } else {
        sandG.addColorStop(0, '#d6b984');
        sandG.addColorStop(0.4, '#b8945c');
        sandG.addColorStop(1, '#85663b');
      }
      ctx.fillStyle = sandG;
      ctx.beginPath();
      ctx.moveTo(tankX, seabedPx);
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        ctx.lineTo(tankX + t * tankW, seabedPx + Math.sin(t * Math.PI * 5) * 2.2);
      }
      ctx.lineTo(tankX + tankW, pBotR.y);
      ctx.lineTo(tankX, pBotR.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = dark ? 'rgba(214, 185, 132, 0.25)' : 'rgba(255, 248, 220, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tankX, seabedPx);
      ctx.lineTo(tankX + tankW, seabedPx);
      ctx.stroke();

      // Scattered rounded seabed pebbles
      for (let i = 0; i < 16; i++) {
        const px = tankX + 66 + ((i * 71 + 19) % 100) / 100 * (tankW - 92);
        const py = seabedPx + 5 + (i % 3) * 3.2;
        ctx.fillStyle = dark ? (i % 2 ? '#57534e' : '#3f3f46') : (i % 2 ? '#a8a29e' : '#78716c');
        ctx.beginPath();
        ctx.ellipse(px, py, 3.8 + (i % 3) * 1.9, 1.9 + (i % 2) * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Horizontal faint depth grid bands
      for (let dm = 5; dm <= 25; dm += 5) {
        const py = lab.toScreen(0, depthToY(dm)).y;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.09)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(tankX + 54, py);
        ctx.lineTo(tankX + tankW - 16, py);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Recessed calibrated depth ruler strip on the left edge (1 m minor, 5 m major ticks)
      const rulerW = 48;
      ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.56)' : 'rgba(15, 23, 42, 0.36)';
      ctx.fillRect(tankX, waterY, rulerW, waterH);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tankX + rulerW, waterY);
      ctx.lineTo(tankX + rulerW, pBotR.y);
      ctx.stroke();

      ctx.font = '600 9.6px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let dm = 0; dm <= 30; dm += 1) {
        const py = lab.toScreen(0, depthToY(dm)).y;
        const major = dm % 5 === 0;
        const len = major ? 12 : 5;
        ctx.strokeStyle = major ? 'rgba(224, 242, 254, 0.78)' : 'rgba(186, 230, 253, 0.32)';
        ctx.lineWidth = major ? 1.25 : 0.85;
        ctx.beginPath();
        ctx.moveTo(tankX + rulerW - len, py);
        ctx.lineTo(tankX + rulerW, py);
        ctx.stroke();
        if (major) {
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(`${dm}m`, tankX + rulerW - 15, py);
        }
      }
      ctx.textBaseline = 'alphabetic';

      // Reference slider depth guide (h₀)
      const refD = clamp(Number(st.depth ?? 10), 2, 30);
      const refYPx = lab.toScreen(0, depthToY(refD)).y;
      if (Math.abs(refD - dNow) > 0.35) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(tankX + rulerW + 2, refYPx);
        ctx.lineTo(lab.toScreen(2.45, 0).x, refYPx);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'left';
        drawRichCtxText(ctx, `h₀=${fmt(refD, 0)}m`, tankX + rulerW + 6, refYPx - 4);
        ctx.restore();
      }

      // Vessel live vertical coordinate & soft seabed contact shadow
      const vesselY = depthToY(dNow);
      const bob = Math.abs(vy) < 0.08 && !s.onBottom ? Math.sin(phase * 1.9) * 2.2 : 0;
      const vp = lab.toScreen(-0.4, vesselY);
      const vpy = vp.y + bob;

      // Live amber depth pointer triangle on the left ruler
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.moveTo(tankX + rulerW, vpy);
      ctx.lineTo(tankX + rulerW + 9, vpy - 5);
      ctx.lineTo(tankX + rulerW + 9, vpy + 5);
      ctx.closePath();
      ctx.fill();

      const prox = clamp(1 - (30 - dNow) / 14, 0, 1);
      if (prox > 0.04) {
        drawContactShadow(ctx, vp.x, seabedPx + 3, 56 + (1 - prox) * 34, 5 + prox * 3.5, 0.08 + prox * 0.34);
      }

      // Paused direction cue chevrons so user immediately sees dive/rise intent before pressing Play
      if (Math.abs(vy) < 0.02 && Math.abs(s.effFNet) >= 120 && !s.onBottom && !(s.surfaced && Math.abs(s.effFNet) < 160)) {
        const dir = s.effFNet > 0 ? -1 : 1; // screen Y: -1 up, +1 down
        const cueCol = dir < 0 ? '#67e8f9' : '#fdba74';
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const cy = vpy + dir * (58 + k * 12);
          ctx.strokeStyle = cueCol;
          ctx.globalAlpha = 0.72 - k * 0.2;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(vp.x - 10, cy - dir * 5);
          ctx.lineTo(vp.x, cy);
          ctx.lineTo(vp.x + 10, cy - dir * 5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Valve release / intake bubbles
      if (Array.isArray(st.bubbles)) {
        for (const b of st.bubbles) {
          const alpha = clamp(Number(b.life) || 0, 0, 1);
          if (alpha <= 0.02) continue;
          const bx = vp.x + (b.ox || 0);
          const by = vpy + (b.oy || 0) - (1 - alpha) * 44;
          const br = Math.max(1.2, b.r || 2.8);
          ctx.fillStyle = `rgba(224, 242, 254, ${alpha * 0.32})`;
          ctx.strokeStyle = `rgba(224, 242, 254, ${alpha * 0.85})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.88})`;
          ctx.beginPath();
          ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.5, br * 0.32), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Vessel drawing (Submarine vs Fish with Boyle-compressible swim bladder)
      const fillFrac = clamp(Number(st.ballast ?? 46) / 100, 0, 1);
      const airFrac = clamp(s.vAir / 0.42, 0.04, 1);
      const pitchRad = clamp(Number(st.pitch) || 0, -0.28, 0.28);
      const vPulse = Number(st.valvePulse) || 0;

      ctx.save();
      ctx.translate(vp.x, vpy);
      ctx.rotate(pitchRad);

      if (!comp) {
        // --- SUBMARINE (Photorealistic naval hull + live cutaway ballast tank) ---
        const subDrawn = drawSimSprite(ctx, 'submarine', -4, -14, 246, {
          maxH: 96,
          shadow: true,
          shadowBlur: 12,
          shadowOffsetY: 5
        });
        if (!subDrawn) {
        // Aft vertical rudder & horizontal stern stabilizer
        const finG = ctx.createLinearGradient(0, -34, 0, 34);
        finG.addColorStop(0, '#64748b');
        finG.addColorStop(0.5, '#334155');
        finG.addColorStop(1, '#0f172a');
        ctx.fillStyle = finG;
        ctx.beginPath();
        ctx.moveTo(-76, -8);
        ctx.lineTo(-104, -30);
        ctx.lineTo(-93, -30);
        ctx.lineTo(-90, 30);
        ctx.lineTo(-104, 30);
        ctx.lineTo(-76, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Animated bronze 3-blade propeller + shroud + boss
        const bladeScale = 0.32 + 0.68 * Math.abs(Math.sin(phase * (3.2 + Math.abs(vy) * 4)));
        const propG = ctx.createLinearGradient(-114, -22, -104, 22);
        propG.addColorStop(0, '#fef08a');
        propG.addColorStop(0.5, '#d97706');
        propG.addColorStop(1, '#78350f');
        ctx.fillStyle = propG;
        ctx.beginPath();
        ctx.ellipse(-108, -11 * bladeScale, 4.2, Math.max(2, 11 * bladeScale), -0.18, 0, Math.PI * 2);
        ctx.ellipse(-108, 11 * bladeScale, 4.2, Math.max(2, 11 * bladeScale), 0.18, 0, Math.PI * 2);
        ctx.fill();
        drawMetalRect(ctx, -106, -4.5, 11, 9, { tone: 'brass', radius: 3, bevel: true });
        drawMetalRect(ctx, -113, -21, 9, 3.2, { tone: 'dark', radius: 1.2 });
        drawMetalRect(ctx, -113, 17.8, 9, 3.2, { tone: 'dark', radius: 1.2 });

        // Periscope & snorkel masts
        drawMetalRect(ctx, 10, -76, 4.5, 22, { tone: 'steel', dir: 'h', radius: 1.5 });
        drawMetalRect(ctx, 10, -78, 12, 4.2, { tone: 'steel', radius: 1.5 });
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(20.5, -77.2, 2.2, 2.6);
        drawMetalRect(ctx, 0, -70, 3.8, 16, { tone: 'dark', dir: 'h', radius: 1.2 });

        // Conning tower (tapered sail) with illuminated bridge slit
        const sailG = ctx.createLinearGradient(-16, -56, 30, -24);
        sailG.addColorStop(0, '#94a3b8');
        sailG.addColorStop(0.42, '#475569');
        sailG.addColorStop(1, '#1e293b');
        ctx.fillStyle = sailG;
        ctx.beginPath();
        ctx.moveTo(-14, -24);
        ctx.lineTo(-8, -55);
        ctx.quadraticCurveTo(10, -59, 25, -52);
        ctx.lineTo(31, -24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        rrect(ctx, 10, -47, 13, 4.2, 2);
        ctx.fill();
        // Diving plane on sail
        drawMetalRect(ctx, -3, -39, 17, 4.2, { tone: 'anodized', radius: 2 });

        // Main pressure hull (cylindrical multi-stop metallic gradient)
        const hullG = ctx.createLinearGradient(0, -34, 0, 34);
        hullG.addColorStop(0, '#cbd5e1');
        hullG.addColorStop(0.18, '#64748b');
        hullG.addColorStop(0.52, '#334155');
        hullG.addColorStop(0.84, '#1e293b');
        hullG.addColorStop(1, '#090f1d');
        ctx.fillStyle = hullG;
        ctx.beginPath();
        ctx.ellipse(0, 0, 96, 33, 0, 0, Math.PI * 2);
        ctx.fill();

        // Clipped hull seams, amber sonar bow collar & top specular streak
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, 96, 33, 0, 0, Math.PI * 2);
        ctx.clip();

        // Top specular reflection strip
        const specG = ctx.createLinearGradient(0, -33, 0, -16);
        specG.addColorStop(0, 'rgba(248, 250, 252, 0.42)');
        specG.addColorStop(1, 'rgba(248, 250, 252, 0)');
        ctx.fillStyle = specG;
        ctx.fillRect(-92, -33, 184, 17);

        // Amber nose sonar trim collar
        const bowG = ctx.createLinearGradient(68, -28, 78, 28);
        bowG.addColorStop(0, '#fde68a');
        bowG.addColorStop(0.5, '#f59e0b');
        bowG.addColorStop(1, '#92400e');
        ctx.fillStyle = bowG;
        ctx.fillRect(68, -34, 7, 68);

        // Vertical weld seams & tiny hull rivets
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        for (const sx of [-62, -45, 42, 60]) {
          ctx.beginPath();
          ctx.moveTo(sx, -34);
          ctx.lineTo(sx, 34);
          ctx.stroke();
          ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
          for (let ry = -20; ry <= 20; ry += 10) {
            ctx.beginPath();
            ctx.arc(sx + 3.2, ry, 1.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 96, 33, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glowing brass bow porthole
        const portX = 56;
        const portGlow = ctx.createRadialGradient(portX, -2, 1, portX, -2, 11);
        portGlow.addColorStop(0, '#fef9c3');
        portGlow.addColorStop(0.55, '#f59e0b');
        portGlow.addColorStop(1, '#78350f');
        ctx.fillStyle = portGlow;
        ctx.beginPath();
        ctx.arc(portX, -2, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(portX - 2.6, -4.6, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Aft smaller porthole
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(-54, -2, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        }
        // Recessed borosilicate cutaway ballast tank (always live on top of hull)
        const bx = -39, by = -18, bw = 74, bh = 36;
        ctx.fillStyle = '#071324';
        rrect(ctx, bx, by, bw, bh, 7);
        ctx.fill();

        ctx.save();
        rrect(ctx, bx + 1.5, by + 1.5, bw - 3, bh - 3, 6);
        ctx.clip();

        // Compressed air pocket (upper luminous tint)
        const airG = ctx.createLinearGradient(0, by, 0, by + bh);
        airG.addColorStop(0, '#e0f2fe');
        airG.addColorStop(1, '#7dd3fc');
        ctx.fillStyle = airG;
        ctx.fillRect(bx, by, bw, bh * (1 - fillFrac) + 3);

        // Ballast seawater with gentle animated slosh surface
        const wlY = by + bh * (1 - fillFrac);
        const bwg = ctx.createLinearGradient(0, wlY, 0, by + bh);
        bwg.addColorStop(0, salU > 0.25 ? '#14b8a6' : '#0ea5e9');
        bwg.addColorStop(1, salU > 0.25 ? '#115e59' : '#0369a1');
        ctx.fillStyle = bwg;
        ctx.beginPath();
        ctx.moveTo(bx, by + bh);
        ctx.lineTo(bx, wlY);
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const sx = bx + t * bw;
          const sy = wlY + Math.sin(t * Math.PI * 3 + phase * 3.1) * (1.2 + Math.abs(vPulse) * 2.0);
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(bx + bw, by + bh);
        ctx.closePath();
        ctx.fill();

        // Water meniscus inside tank
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bx, wlY);
        ctx.lineTo(bx + bw, wlY);
        ctx.stroke();

        // Internal scale ticks
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          const ty = by + (bh * k) / 4;
          ctx.beginPath();
          ctx.moveTo(bx + 2, ty);
          ctx.lineTo(bx + 9, ty);
          ctx.moveTo(bx + bw - 9, ty);
          ctx.lineTo(bx + bw - 2, ty);
          ctx.stroke();
        }
        // Diagonal glass glare streak
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.moveTo(bx + 10, by);
        ctx.lineTo(bx + 24, by);
        ctx.lineTo(bx + 8, by + bh);
        ctx.lineTo(bx - 4, by + bh);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Tank bezel + top vent / bottom flood valve nozzles + pulse LED
        studioArt.tankFrame(ctx,bx,by,bw,bh);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        rrect(ctx, bx, by, bw, bh, 7);
        ctx.stroke();
        drawMetalRect(ctx, -6, -33, 10, 14, { tone: vPulse > 0 ? 'brass' : 'steel', radius: 2 });
        drawMetalRect(ctx, -6, 19, 10, 14, { tone: vPulse < 0 ? 'brass' : 'steel', radius: 2 });
        if (Math.abs(vPulse) > 0.05) {
          drawStatusLED(ctx, -1, vPulse > 0 ? -27 : 26, 4.2, vPulse > 0 ? PALETTE.cyan : PALETTE.amber, true, true);
        }

        // Crisp readout pill inside/under ballast window
        drawPill(ctx, -1.5, -36, `Su %${Math.round(fillFrac * 100)}`, fillFrac > 0.55 ? PALETTE.cyan : PALETTE.amber, true, { fontSize: 10, height: 18, padX: 7, mono: true });
      } else {
        // --- FISH (Photorealistic marine fish + live Boyle-compressible swim bladder) ---
        const tailWag = Math.sin(phase * (3.6 + Math.abs(vy) * 3.2)) * 9;
        const fishDrawn = drawSimSprite(ctx, 'fish', -4, -2, 224, {
          maxH: 108,
          angle: tailWag * 0.004,
          shadow: true,
          shadowBlur: 10,
          shadowOffsetY: 4
        });
        if (!fishDrawn) {

        // Forked caudal tail fin with delicate rays
        const finGrad = ctx.createLinearGradient(-68, 0, -112, 0);
        finGrad.addColorStop(0, '#0f766e');
        finGrad.addColorStop(0.6, '#14b8a6');
        finGrad.addColorStop(1, 'rgba(153, 246, 228, 0.72)');
        ctx.fillStyle = finGrad;
        ctx.beginPath();
        ctx.moveTo(-64, 0);
        ctx.quadraticCurveTo(-86, -24 + tailWag * 0.5, -108, -32 + tailWag);
        ctx.quadraticCurveTo(-92, tailWag * 0.4, -108, 32 + tailWag);
        ctx.quadraticCurveTo(-86, 24 + tailWag * 0.5, -64, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(204, 251, 241, 0.45)';
        ctx.lineWidth = 1;
        for (let r = -22; r <= 22; r += 8) {
          ctx.beginPath();
          ctx.moveTo(-67, r * 0.14);
          ctx.lineTo(-101, r + tailWag * 0.85);
          ctx.stroke();
        }

        // Dorsal & anal fins
        ctx.fillStyle = 'rgba(20, 184, 166, 0.78)';
        ctx.beginPath();
        ctx.moveTo(-26, -32);
        ctx.quadraticCurveTo(0, -56, 26, -31);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-36, 29);
        ctx.quadraticCurveTo(-18, 48, 2, 32);
        ctx.closePath();
        ctx.fill();

        // Main dorsal-to-ventral iridescent teal-silver body
        const bodyG = ctx.createLinearGradient(0, -39, 0, 39);
        bodyG.addColorStop(0, '#0f766e');
        bodyG.addColorStop(0.28, '#14b8a6');
        bodyG.addColorStop(0.62, '#67e8f9');
        bodyG.addColorStop(0.88, '#e2e8f0');
        bodyG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.moveTo(86, 0);
        ctx.bezierCurveTo(66, -42, -32, -46, -74, 0);
        ctx.bezierCurveTo(-32, 46, 66, 42, 86, 0);
        ctx.closePath();
        ctx.fill();

        // Subtle clipped iridescent scale shimmer arcs
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.17)';
        ctx.lineWidth = 1;
        for (let col = -56; col <= 36; col += 12) {
          const offY = ((col / 12) % 2) * 6;
          for (let row = -28; row <= 28; row += 12) {
            ctx.beginPath();
            ctx.arc(col, row + offY, 6, -Math.PI * 0.42, Math.PI * 0.42);
            ctx.stroke();
          }
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(204, 251, 241, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(86, 0);
        ctx.bezierCurveTo(66, -42, -32, -46, -74, 0);
        ctx.bezierCurveTo(-32, 46, 66, 42, 86, 0);
        ctx.closePath();
        ctx.stroke();

        // Curved gill operculum
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(36, 0, 22, -Math.PI * 0.34, Math.PI * 0.34);
        ctx.stroke();

        // Layered realistic iris eye
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(57, -9, 7.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(58.5, -9, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(56.6, -11, 1.8, 0, Math.PI * 2);
        ctx.fill();

        }
        // Boyle-compressed pearlescent swim bladder cutaway cavity (always live on top)
        const blRx = Math.max(9, 14 + airFrac * 24);
        const blRy = Math.max(6, 7 + airFrac * 12);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(-6, -3, 38, 19, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const blG = ctx.createRadialGradient(-12, -8, 2, -6, -3, blRx);
        blG.addColorStop(0, '#ffffff');
        blG.addColorStop(0.45, '#fef9c3');
        blG.addColorStop(0.85, '#7dd3fc');
        blG.addColorStop(1, '#0284c7');
        ctx.fillStyle = blG;
        ctx.beginPath();
        ctx.ellipse(-6, -3, blRx, blRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.font = '700 9.6px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        drawRichCtxText(ctx, `V=${fmt(s.vAir, 2)} m³`, -6, 0.5);
      }
      ctx.restore();

      // Animated glistening double-stroke ocean surface meniscus
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const wx = -5.95 + (11.9 * i) / 48;
        const sp = lab.toScreen(wx, 2.66 + Math.sin(wx * 1.9 + phase * 2.4) * 0.055 + Math.cos(wx * 3.7 - phase * 1.6) * 0.018);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = dark ? '#e0f2fe' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Direct 2D drag handle to reposition reference depth vertically on the canvas (preserved verbatim)
      lab.registerHandle?.('vessel_depth', -0.4, vesselY, (_wx, wy) => {
        const nextD = clamp(Math.round(((2.52 - wy) / 4.84) * 30), 2, 30);
        st.depth = nextD;
        st.curDepth = nextD;
        st._lastDepthCtrl = nextD;
        st.vy = 0;
        st.pitch = 0;
        if (st.syncUI) st.syncUI();
      }, { radius: 36, color: PALETTE.amber, hint: 'Derinlik (h)' });

      // Vertical force vectors (Fk up, G down, plus seabed normal N when resting on bottom)
      if (lab.showVectors !== false) {
        const maxF = Math.max(10000, s.effBuoyant, s.weight, s.normal);
        const fScale = 1.95 / maxF;
        const fkBaseY = vesselY + 0.56;
        const gBaseY = s.onBottom ? vesselY + 0.62 : vesselY - 0.56;
        lab.drawVector(-0.4, fkBaseY, 0, Math.min(2.2, s.effBuoyant * fScale), {
          color: PALETTE.emerald,
          label: `F_k = ${fmt(s.effBuoyant / 1000, 2)} kN`,
          width: 3.1
        });
        lab.drawVector(s.onBottom ? -0.95 : -0.4, gBaseY, 0, -Math.min(s.onBottom ? 0.78 : 2.2, s.weight * fScale), {
          color: PALETTE.orange,
          label: `G = ${fmt(s.weight / 1000, 2)} kN`,
          width: 3.1
        });
        if (s.normal > 30) {
          lab.drawVector(0.35, vesselY - 0.58, 0, Math.max(0.28, s.normal * fScale), {
            color: PALETTE.violet,
            label: `N = ${fmt(s.normal / 1000, 2)} kN`,
            width: 2.7
          });
        }
      }

      // Top-left fluid medium pill in sky band
      const waterTag = salU < 0.05 ? 'Tatlı Su' : salU < 0.45 ? 'Deniz Suyu' : 'Yoğun Tuzlu Su';
      drawPill(ctx, tankX + 12, tankY + Math.max(14, (waterY - tankY) * 0.5), `${comp ? 'Balık Hava Kesesi (Boyle)' : 'Denizaltı Safra Tankı'} · ${waterTag} (${fmt(st.waterRho ?? 1025, 0)} kg/m³)`, PALETTE.cyan, dark, { align: 'left', fontSize: 10.2, height: 22, dot: true });

      // Right studio telemetry deck with dual recessed LCD digital meters
      const deckW = clamp(tankW * 0.27, 174, 210);
      const deckX = tankX + tankW - deckW - 12;
      const deckY = waterY + 14;
      const mW = (deckW - 8) * 0.5;
      drawDigitalMeter(ctx, deckX, deckY, mW, 58, {
        title: 'DERİNLİK',
        value: fmt(dNow, 1),
        unit: 'm',
        accent: PALETTE.amber,
        dark: true,
        radius: 8
      });
      drawDigitalMeter(ctx, deckX + mW + 8, deckY, mW, 58, {
        title: 'BASINÇ',
        value: fmt(s.pAbs / 1000, 1),
        unit: 'kPa',
        accent: PALETTE.cyan,
        dark: true,
        radius: 8
      });

      drawCard(ctx, deckX, deckY + 66, deckW, 92, true, { radius: 9, border: 'rgba(125,211,252,0.38)', title: 'Hidrostatik Durum', accent: PALETTE.cyan });
      ctx.font = '600 10.2px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#bae6fd';
      drawRichCtxText(ctx, `v = ${fmt(Math.abs(vy), 1)} m/s   V_bat = ${fmt(s.effVDisp, 2)} m³`, deckX + 11, deckY + 102, deckW - 20);
      drawRichCtxText(ctx, `ρ_ort = ${fmt(s.avgRho, 0)} kg/m³`, deckX + 11, deckY + 121, deckW - 20);
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 10.6px "JetBrains Mono", monospace';
      const neutralLabel = s.neutralFill === null ? 'Askıda kalamaz' : `Denge ≈ %${fmt(s.neutralFill, 1)}`;
      ctx.fillText(`${neutralLabel}  ·  Aktif %${Math.round(fillFrac * 100)}`, deckX + 11, deckY + 142, deckW - 22);

      // Subtle side borosilicate glass specular highlights inside tank clip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(tankX + rulerW + 2, waterY, 7, waterH);
      ctx.fillRect(tankX + tankW - 9, tankY, 5, tankH);

      ctx.restore();

      // Outer armored observation tank glass bezel
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.36)';
      ctx.lineWidth = 2.2;
      rrect(ctx, tankX, tankY, tankW, tankH, 14);
      ctx.stroke();

      const stateTxt = s.onBottom
        ? `DİPTE (30.0 m · G > F_k · N = ${fmt(s.normal / 1000, 2)} kN)`
        : (s.surfaced && Math.abs(s.effFNet) < 160)
          ? 'Yüzeyde dengede'
          : Math.abs(s.effFNet) < 120
            ? 'Askıda'
            : s.effFNet > 0
              ? `YUKARI ÇIKAR (F_k > G · a = +${fmt(s.effAcc, 2)} m/s²)${Math.abs(vy) < 0.02 ? ' · Başlat' : ''}`
              : `AŞAĞI DALAR (G > F_k · a = ${fmt(s.effAcc, 2)} m/s²)${Math.abs(vy) < 0.02 ? ' · Başlat' : ''}`;
      const pillColor = s.onBottom
        ? PALETTE.orange
        : (Math.abs(s.effFNet) < 120 || (s.surfaced && Math.abs(s.effFNet) < 160))
          ? PALETTE.emerald
          : s.effFNet > 0 ? PALETTE.cyan : PALETTE.orange;
      const pBot = lab.toScreen(0, -3.38);
      drawPill(ctx, pBot.x, pBot.y, stateTxt, pillColor, dark);
      ctx.restore();
    }
  },

  /* =========================================================================
   * 3. FİZ.9.4.6-zengin — Çok Katmanlı Bina Isı Yalıtımı ve U-Değeri
   * ========================================================================= */
  {
    code: 'FİZ.9.4.6-zengin',
    outcomeCode: 'FİZ.9.4.6',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 9.4 Enerji — Zenginleştirme: Çok katmanlı duvarlarda ısıl direnç, yalıtım ve sıcaklık profili',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Çok Katmanlı Bina Isı Yalıtımı',
    formula: 'R_top = Σ(dᵢ / kᵢ)  |  U = 1 / R_top  |  q = U·(T_iç − T_dış)',
    skill: 'FBAB12 • Seri Isıl Direnç ve Enerji Tasarrufu Analizi',
    outcome: 'Birden fazla katmandan oluşan bina duvarında toplam ısıl direnci, ısı geçirgenlik katsayısını (U) ve katmanlar boyunca doğrusal sıcaklık düşümünü analiz eder.',
    context: 'TYMM 9.4 zenginleştirme kapsamında, sıva–tuğla–yalıtım–sıva kesitli duvarda yalıtım malzemesi ve kalınlığının ısı akısına (W/m²) ve günlük enerji kaybına etkisi incelenir.',
    guide: [
      'Önce "Yalıtımsız" seçeneğiyle ısı kaybını (W/m²) kaydet, ardından 8 cm EPS Strafor ekleyip düşüş yüzdesini karşılaştır.',
      'Kırmızı sıcaklık profili eğrisinin en dik eğimi en düşük ısıl iletkenlikli (k en küçük) yalıtım tabakasında yaptığını gözlemle.',
      'Kalınlığı 2 cm’den 16 cm’ye artırırken ısı akısı eğrisinin ilk santimetrelerde çok hızlı, sonrasında daha yavaş düştüğünü (azalan verim) fark et.'
    ],
    steps: [
      'Tahmin Et: Aynı 6 cm kalınlıkta taş yünü mü yoksa poliüretan köpük mü daha büyük sıcaklık düşümü oluşturur?',
      'Gözle: Malzeme türünü ve kalınlığını değiştirip arayüz sıcaklıklarını ve ısı akısı oklarını incele.',
      'Açıkla: Isıl iletkenlik katsayısı (k) küçük olan malzemenin sıcaklık–konum grafiğinde neden daha dik bir düşüş oluşturduğunu gerekçelendir.'
    ],
    misconception: 'Yalıtım kalınlığını iki katına çıkarmanın toplam bina ısı kaybını her zaman tam yarıya indirdiği düşünülür. Oysa duvarın tuğla, sıva ve yüzey dirençleri sabit kaldığından azalma hiperbolik (azalan verimli) olur.',
    boundary: 'Kararlı tek boyutlu ısı iletimi (Fourier yasası) modellenmiştir; tuğla 20 cm (k=0,60 W/mK), iç/dış sıva 2,5 cm (k=0,87 W/mK) ve yüzey dirençleri toplamı 0,17 m²K/W alınmıştır.',
    legend: [
      { color: PALETTE.red, label: 'Sıcaklık Profili T(x)' },
      { color: PALETTE.amber, label: 'Isı Akısı' },
      { color: PALETTE.emerald, label: 'Yalıtım Tasarrufu (%)' }
    ],
    controls: [
      {
        id: 'mat',
        label: 'Yalıtım Malzemesi',
        type: 'select',
        default: 'eps',
        options: [
          { value: 'none', label: 'Yalıtımsız' },
          { value: 'air', label: 'Hava Boşluğu (k=0,048)' },
          { value: 'rockwool', label: 'Taş Yünü (k=0,040)' },
          { value: 'eps', label: 'EPS Strafor (k=0,034)' },
          { value: 'pur', label: 'Poliüretan PUR (k=0,024)' }
        ]
      },
      { id: 'insCm', label: 'Yalıtım Kalınlığı', min: 2, max: 16, step: 1, default: 6, unit: 'cm', visibleWhen: (st) => st.mat !== 'none' },
      { id: 'tIn', label: 'İç Ortam', min: 15, max: 30, step: 1, default: 22, unit: '°C' },
      { id: 'tOut', label: 'Dış Ortam', min: -15, max: 40, step: 1, default: 0, unit: '°C' }
    ],
    presets: [
      { label: 'Kış · 6 cm EPS', values: { mat: 'eps', insCm: 6, tIn: 22, tOut: 0 } },
      { label: 'Yalıtımsız Duvar', values: { mat: 'none', insCm: 6, tIn: 22, tOut: 0 } },
      { label: 'Pasif Ev · 14 cm PUR', values: { mat: 'pur', insCm: 14, tIn: 22, tOut: -10 } },
      { label: 'Yaz Sıcağı', values: { mat: 'rockwool', insCm: 8, tIn: 23, tOut: 38 } }
    ],
    probe: {
      question: 'Seri katmanlı bir bina duvarından kararlı hâlde ısı geçerken, hangi katmanın iki yüzeyi arasındaki sıcaklık farkı (ΔT) en büyüktür?',
      options: [
        'Isıl iletkenlik katsayısı en büyük olan katman',
        'Isıl direnci (d / k) en büyük olan yalıtım katmanı',
        'Tüm katmanlarda sıcaklık farkı eşittir',
        'Dış ortama en yakın olan ince sıva katmanı'
      ],
      correct: 1,
      explanation: 'Kararlı hâlde tüm seri katmanlardan geçen ısı akısı q aynıdır. Her katmandaki sıcaklık düşümü ΔTᵢ = q · (dᵢ / kᵢ) olduğundan ısıl direnci en büyük katmanda ΔT en büyüktür.'
    },
    init(st) {
      st.phase = 0;
      st.tInDyn = st.tIn ?? 22;
    },
    onControlChange(st) {
      st.tInDyn = st.tIn ?? 22;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      st.phase = ((st.phase || 0) + d) % 1000;
      if (!Number.isFinite(st.tInDyn)) st.tInDyn = st.tIn ?? 22;
      const s = solveWallThermal(st.mat, st.insCm, st.tInDyn, st.tOut);
      const lo = Math.min(st.tIn, st.tOut);
      const hi = Math.max(st.tIn, st.tOut);
      st.tInDyn = clamp(st.tInDyn - s.uVal * (st.tInDyn - st.tOut) * 0.05 * d, lo, hi);
    },
    measure(st) {
      const liveTIn = st.t > 0 && Number.isFinite(st.tInDyn) ? st.tInDyn : st.tIn;
      const s = solveWallThermal(st.mat, st.insCm, liveTIn, st.tOut);
      const fn = (cm) => Math.abs(solveWallThermal(st.mat, cm, liveTIn, st.tOut).flux);
      const b = sampleBounds(fn, 0, 16, [0, Math.abs(s.flux)]);
      return {
        metrics: [
          { label: 'Isı Akısı |q|', value: fmt(Math.abs(s.flux), 1), unit: 'W/m²' },
          { label: 'U-Değeri', value: fmt(s.uVal, 2), unit: 'W/m²K' },
          { label: 'Toplam R', value: fmt(s.rTotal, 2), unit: 'm²K/W' },
          { label: 'Tasarruf', value: fmt(s.savingPct, 0), unit: '%' }
        ],
        headers: ['Malzeme', 'd (cm)', 'U (W/m²K)', 'R_top', 'q (W/m²)', '10 m² Günlük (kWh)'],
        row: [s.mat.name, st.mat === 'none' ? '0' : fmt(st.insCm, 0), fmt(s.uVal, 2), fmt(s.rTotal, 2), fmt(s.flux, 1), fmt(s.dailyKwhPer10m2, 2)],
        plot: {
          title: 'Isı Akısı – Yalıtım Kalınlığı',
          xLabel: 'Yalıtım Kalınlığı d (cm)',
          yLabel: 'Isı Akısı |q| (W/m²)',
          xMin: 0,
          xMax: 16,
          yMin: 0,
          yMax: Math.max(5, b.yMax),
          color: PALETTE.amber,
          curveFn: fn,
          point: { x: s.dIns * 100, y: Math.abs(s.flux) }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14, '', 8.0);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const phase = Number(st.phase) || 0;
      const liveTIn = st.t > 0 && Number.isFinite(st.tInDyn) ? st.tInDyn : st.tIn;
      const s = solveWallThermal(st.mat, st.insCm, liveTIn, st.tOut);
      const heatOut = liveTIn >= st.tOut;

      const frame = lab.drawScienceFrame(-6.5, 3.62, 6.5, -3.12, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      const wallTopY = lab.toScreen(0, 2.38).y;
      const wallBotY = lab.toScreen(0, -2.18).y;
      const wallH = Math.max(60, wallBotY - wallTopY);

      // Layer world widths (left: interior, right: exterior)
      const wPlaster = 0.42;
      const wBrick = 2.05;
      const wIns = s.dIns > 0 ? clamp(st.insCm * 0.145, 0.28, 2.45) : 0;
      const totalW = wPlaster + wBrick + wIns + wPlaster;
      const x0W = -totalW * 0.5;
      const x1W = x0W + wPlaster;
      const x2W = x1W + wBrick;
      const x3W = x2W + wIns;
      const x4W = x3W + wPlaster;

      const x0 = lab.toScreen(x0W, 0).x;
      const x1 = lab.toScreen(x1W, 0).x;
      const x2 = lab.toScreen(x2W, 0).x;
      const x3 = lab.toScreen(x3W, 0).x;
      const x4 = lab.toScreen(x4W, 0).x;

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Left indoor ambience vs right outdoor ambience (adapts automatically in summer/winter)
      const inWarm = liveTIn >= 18;
      const outCold = st.tOut <= 10;
      const outHot = st.tOut >= 26;

      drawAtmosphere(
        ctx, fx, fy, x0 - fx + 2, fh,
        inWarm ? (dark ? '#431407' : '#ffedd5') : (dark ? '#0f172a' : '#e0f2fe'),
        inWarm ? (dark ? '#2b1209' : '#fff7ed') : (dark ? '#0b192c' : '#f0f9ff'),
        inWarm ? (dark ? '#1c0f0a' : '#fed7aa') : (dark ? '#09111f' : '#bae6fd'),
        0.55
      );
      drawAtmosphere(
        ctx, x4 - 2, fy, fx + fw - x4 + 4, fh,
        outHot ? (dark ? '#451a03' : '#fde68a') : outCold ? (dark ? '#082f49' : '#bae6fd') : (dark ? '#0f2940' : '#dbeafe'),
        outHot ? (dark ? '#2d1305' : '#fef3c7') : outCold ? (dark ? '#0c2340' : '#e0f2fe') : (dark ? '#0f1d32' : '#eff6ff'),
        outHot ? (dark ? '#1c0d04' : '#fed7aa') : outCold ? (dark ? '#020617' : '#cbd5e1') : (dark ? '#091220' : '#cbd5e1'),
        0.58
      );
      if (outCold) {
        ctx.save();
        ctx.globalAlpha = dark ? 0.34 : 0.42;
        drawSkyBackdrop(ctx, x4 - 2, fy, fx + fw - x4 + 4, fh, {
          mode: 'winter',
          t: phase,
          dark,
          horizonFrac: 0.78,
          radius: 0
        });
        ctx.restore();
      }

      // Indoor finned steel radiator + soft rising warm convection ribbons
      const radW = Math.min(72, Math.max(38, (x0 - fx) * 0.42));
      const radH = Math.min(82, wallH * 0.34);
      const radX = fx + (x0 - fx) * 0.48 - radW * 0.5;
      const radY = wallBotY - radH - 4;
      drawContactShadow(ctx, radX + radW * 0.5, wallBotY, radW * 0.54, 4.5, 0.28);
      const radDrawn = drawSimSprite(ctx, 'home_radiator', radX + radW * 0.5, wallBotY - 2, radW * 1.22, {
        maxH: radH + 4,
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!radDrawn) {
        const fins = 6;
        const finW = radW / fins;
        for (let i = 0; i < fins; i++) {
          drawMetalRect(ctx, radX + i * finW + 1, radY, finW - 2, radH, {
            tone: inWarm ? 'steel' : 'aluminum',
            dir: 'h',
            radius: 3.5,
            bevel: true
          });
        }
        drawMetalRect(ctx, radX - 2, radY + 10, radW + 4, 5, { tone: 'aluminum', radius: 2 });
        drawMetalRect(ctx, radX - 2, radY + radH - 14, radW + 4, 5, { tone: 'aluminum', radius: 2 });
        drawBrassPin(ctx, radX - 4, radY + 12.5, 3.6, 'red');
      }
      if (inWarm) {
        ctx.strokeStyle = dark ? 'rgba(251, 146, 60, 0.42)' : 'rgba(234, 88, 12, 0.32)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const rx = radX + radW * (0.24 + i * 0.26);
          const lift = (phase * 22 + i * 18) % 52;
          ctx.globalAlpha = Math.sin((lift / 52) * Math.PI) * 0.72;
          ctx.beginPath();
          ctx.moveTo(rx, radY - 4 - lift * 0.3);
          ctx.bezierCurveTo(rx - 5, radY - 18 - lift * 0.6, rx + 5, radY - 30 - lift * 0.85, rx, radY - 44 - lift);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Outdoor drifting snow (cold) or glowing radiant sun (hot)
      const outSpan = fx + fw - x4;
      if (outCold) {
        ctx.fillStyle = dark ? 'rgba(224, 242, 254, 0.82)' : 'rgba(255, 255, 255, 0.92)';
        for (let i = 0; i < 20; i++) {
          const sx = x4 + 14 + (((i * 61 + Math.sin(phase + i) * 12) % 100 + 100) % 100) / 100 * Math.max(24, outSpan - 58);
          const sy = wallTopY + (((i * 43 + phase * (16 + (i % 3) * 8)) % Math.max(40, wallH)));
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (outHot) {
        const sunX = x4 + outSpan * 0.44;
        const sunY = wallTopY + 46;
        const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 42);
        sg.addColorStop(0, '#fef08a');
        sg.addColorStop(0.45, 'rgba(251, 146, 60, 0.62)');
        sg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Architectural reinforced concrete top lintel and bottom foundation slab with diagonal hatch
      const drawConcreteSlab = (sy, sh) => {
        const cg = ctx.createLinearGradient(0, sy, 0, sy + sh);
        cg.addColorStop(0, dark ? '#475569' : '#cbd5e1');
        cg.addColorStop(1, dark ? '#1e293b' : '#94a3b8');
        ctx.fillStyle = cg;
        ctx.fillRect(fx, sy, fw, sh);
        ctx.save();
        ctx.beginPath();
        ctx.rect(fx, sy, fw, sh);
        ctx.clip();
        ctx.strokeStyle = dark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(51, 65, 85, 0.22)';
        ctx.lineWidth = 1;
        for (let hx = fx - sh; hx < fx + fw + sh; hx += 14) {
          ctx.beginPath();
          ctx.moveTo(hx, sy + sh);
          ctx.lineTo(hx + sh, sy);
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(51, 65, 85, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(fx, sy);
        ctx.lineTo(fx + fw, sy);
        ctx.moveTo(fx, sy + sh);
        ctx.lineTo(fx + fw, sy + sh);
        ctx.stroke();
      };
      drawConcreteSlab(wallTopY - 22, 22);
      drawConcreteSlab(wallBotY, Math.max(24, fy + fh - wallBotY));

      // Flanking precision thermometers
      lab.drawThermometer(x0W - 2.35, -1.85, 3.65, liveTIn, -15, 45);
      lab.drawThermometer(x4W + 2.35, -1.85, 3.65, st.tOut, -15, 45);

      // Soft cast ambient occlusion flanking the wall edges
      const aoL = ctx.createLinearGradient(x0 - 16, 0, x0, 0);
      aoL.addColorStop(0, 'rgba(0,0,0,0)');
      aoL.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = aoL;
      ctx.fillRect(x0 - 16, wallTopY, 16, wallH);
      const aoR = ctx.createLinearGradient(x4, 0, x4 + 16, 0);
      aoR.addColorStop(0, 'rgba(0,0,0,0.22)');
      aoR.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aoR;
      ctx.fillRect(x4, wallTopY, 16, wallH);

      // 1) Interior & Exterior speckled plaster coats
      const drawPlaster = (px, pw) => {
        const pg = ctx.createLinearGradient(px, 0, px + pw, 0);
        pg.addColorStop(0, dark ? '#94a3b8' : '#f1f5f9');
        pg.addColorStop(0.5, dark ? '#64748b' : '#e2e8f0');
        pg.addColorStop(1, dark ? '#475569' : '#cbd5e1');
        ctx.fillStyle = pg;
        ctx.fillRect(px, wallTopY, pw, wallH);
        ctx.fillStyle = dark ? 'rgba(241, 245, 249, 0.22)' : 'rgba(71, 85, 105, 0.20)';
        for (let i = 0; i < 36; i++) {
          const sx = px + ((i * 29) % 100) / 100 * pw;
          const sy = wallTopY + ((i * 47) % 100) / 100 * wallH;
          ctx.fillRect(sx, sy, 1.4, 1.4);
        }
      };
      drawPlaster(x0, x1 - x0);
      drawPlaster(x3, x4 - x3);

      // 2) Running-bond terracotta masonry brick core with mortar joints
      ctx.save();
      ctx.beginPath();
      ctx.rect(x1, wallTopY, x2 - x1, wallH);
      ctx.clip();
      ctx.fillStyle = dark ? '#334155' : '#cbd5e1'; // mortar bed
      ctx.fillRect(x1, wallTopY, x2 - x1, wallH);
      const brickRows = 12;
      const rowH = wallH / brickRows;
      const bwBrick = (x2 - x1) * 0.56;
      for (let r = 0; r < brickRows; r++) {
        const by = wallTopY + r * rowH + 1.5;
        const offset = (r % 2) * (bwBrick * 0.52);
        for (let bx = x1 - offset; bx < x2 + bwBrick; bx += bwBrick + 2.5) {
          const shade = (r * 7 + Math.round(bx)) % 3;
          const bgB = ctx.createLinearGradient(0, by, 0, by + rowH - 3);
          bgB.addColorStop(0, shade === 0 ? '#c2410c' : shade === 1 ? '#b45309' : '#dc2626');
          bgB.addColorStop(1, shade === 0 ? '#7c2d12' : shade === 1 ? '#78350f' : '#991b1b');
          ctx.fillStyle = bgB;
          rrect(ctx, bx, by, bwBrick, Math.max(4, rowH - 3), 1.5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 237, 213, 0.14)';
          ctx.fillRect(bx + 1, by + 1, bwBrick - 2, 2);
        }
      }
      ctx.restore();

      // 3) Clipped realistic insulation core texture
      if (wIns > 0 && x3 - x2 > 3) {
        const iw = x3 - x2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x2, wallTopY, iw, wallH);
        ctx.clip();
        const ig = ctx.createLinearGradient(x2, 0, x3, 0);
        const baseC = dark ? s.mat.darkColor : s.mat.color;
        ig.addColorStop(0, mixHex(baseC, [255, 255, 255], 0.14));
        ig.addColorStop(0.5, baseC);
        ig.addColorStop(1, mixHex(baseC, [15, 23, 42], 0.18));
        ctx.fillStyle = ig;
        ctx.fillRect(x2, wallTopY, iw, wallH);

        if (st.mat === 'rockwool') {
          ctx.strokeStyle = dark ? 'rgba(253, 224, 71, 0.42)' : 'rgba(146, 64, 14, 0.36)';
          ctx.lineWidth = 1.25;
          for (let y = wallTopY + 8; y < wallBotY; y += 11) {
            ctx.beginPath();
            for (let t = 0; t <= 1; t += 0.1) {
              const px = x2 + t * iw;
              const py = y + Math.sin(t * Math.PI * 3 + y * 0.22) * 3.4;
              if (t === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
        } else if (st.mat === 'eps') {
          const rBead = 4.6;
          for (let row = 0; row * 8.2 < wallH + 8; row++) {
            const py = wallTopY + row * 8.2;
            const off = (row % 2) * rBead;
            for (let px = x2 + off; px < x3 + rBead; px += rBead * 1.95) {
              ctx.strokeStyle = dark ? 'rgba(71, 85, 105, 0.55)' : 'rgba(148, 163, 184, 0.65)';
              ctx.fillStyle = dark ? 'rgba(241, 245, 249, 0.18)' : 'rgba(255, 255, 255, 0.72)';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.arc(px, py, rBead - 0.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
        } else if (st.mat === 'pur') {
          ctx.fillStyle = dark ? 'rgba(253, 186, 116, 0.32)' : 'rgba(194, 65, 12, 0.22)';
          for (let i = 0; i < 85; i++) {
            const px = x2 + ((i * 53 + 7) % 100) / 100 * iw;
            const py = wallTopY + ((i * 31 + 13) % 100) / 100 * wallH;
            ctx.beginPath();
            ctx.arc(px, py, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (st.mat === 'air') {
          const cxA = (x2 + x3) * 0.5;
          const rxA = Math.max(4, iw * 0.30);
          const ryA = wallH * 0.32;
          ctx.strokeStyle = dark ? 'rgba(125, 211, 252, 0.55)' : 'rgba(2, 132, 199, 0.50)';
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = (heatOut ? -1 : 1) * phase * 20;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(cxA, wallTopY + wallH * 0.5, rxA, ryA, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // Crisp vertical seam lines between layers
      ctx.strokeStyle = dark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(51, 65, 85, 0.5)';
      ctx.lineWidth = 1.25;
      for (const sx of [x0, x1, x2, x3, x4]) {
        ctx.beginPath();
        ctx.moveTo(sx, wallTopY);
        ctx.lineTo(sx, wallBotY);
        ctx.stroke();
      }

      // Animated luminous heat flux arrows flowing from hot side to cold side
      const absFlux = Math.abs(s.flux);
      if (absFlux > 1.5) {
        const nArrows = clamp(Math.round(1 + absFlux / 20), 2, 5);
        const dir = heatOut ? 1 : -1;
        const span = (x4 - x0) + 84;
        const shift = ((phase * clamp(14 + absFlux * 0.55, 16, 68)) % 42);
        const arrowCol = heatOut ? '#fb7185' : '#f97316';
        for (let i = 0; i < nArrows; i++) {
          const ay = wallTopY + wallH * ((i + 0.5) / nArrows);
          const axStart = (heatOut ? x0 - 44 : x4 + 44) + dir * shift * 0.45;
          const axEnd = axStart + dir * (span * 0.28);
          const ax2Start = (heatOut ? x0 - 44 : x4 + 44) + dir * (span * 0.58 + shift * 0.45);
          const ax2End = Math.min(x4 + 54, Math.max(x0 - 54, ax2Start + dir * (span * 0.28)));
          drawArrowPx(ctx, axStart, ay, axEnd, ay, arrowCol, 2.4, 7, { outline: true });
          drawArrowPx(ctx, ax2Start, ay, ax2End, ay, arrowCol, 2.4, 7, { outline: true });
        }
      }

      // Continuous interface temperature gradient profile overlaid with soft tinted fill
      const tMin = Math.min(liveTIn, st.tOut) - 4;
      const tMax = Math.max(liveTIn, st.tOut) + 4;
      const tToY = (tc) => wallBotY - 22 - ((tc - tMin) / Math.max(1, tMax - tMin)) * (wallH - 46);
      const profPts = [
        { x: x0 - 38, t: liveTIn, show: false },
        { x: x0, t: s.temps[0], show: true },
        { x: x1, t: s.temps[1], show: false },
        { x: x2, t: s.temps[2], show: wIns > 0 },
        { x: x3, t: s.temps[3], show: wIns > 0 },
        { x: x4, t: s.temps[4], show: true },
        { x: x4 + 38, t: st.tOut, show: false }
      ];

      // Area tint beneath temperature curve
      const ag = ctx.createLinearGradient(0, wallTopY + 16, 0, wallBotY);
      ag.addColorStop(0, 'rgba(244, 63, 94, 0.24)');
      ag.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(profPts[0].x, wallBotY);
      profPts.forEach(p => ctx.lineTo(p.x, tToY(p.t)));
      ctx.lineTo(profPts[profPts.length - 1].x, wallBotY);
      ctx.closePath();
      ctx.fill();

      // Double-pass bright profile line (glow + crisp crimson/white stroke)
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      profPts.forEach((p, i) => {
        const py = tToY(p.t);
        if (i === 0) ctx.moveTo(p.x, py);
        else ctx.lineTo(p.x, py);
      });
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      profPts.forEach((p, i) => {
        const py = tToY(p.t);
        if (i > 0 && i < profPts.length - 1) {
          drawShadedSphere(ctx, p.x, py, p.show ? 4.8 : 3.4, '#f43f5e', { glow: p.show ? 0.45 : 0 });
        }
        if (p.show && !(i === 4 && x3 - x2 < 36)) {
          drawPill(ctx, p.x, py - 15, `${fmt(p.t, 1)}°`, '#e11d48', true, { fontSize: 9.2, height: 16, padX: 5, mono: true });
        }
      });

      // Layer micro-titles in concrete lintel strip
      ctx.font = '700 9.8px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#f1f5f9' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText('Tuğla (20 cm)', (x1 + x2) * 0.5, wallTopY - 7);
      if (wIns > 0 && x3 - x2 > 36) {
        ctx.fillText(`${st.insCm} cm`, (x2 + x3) * 0.5, wallTopY - 7);
      }

      // Top zone pills & twin studio LCD meters in header band
      const headY = fy + (wallTopY - 22 - fy) * 0.5;
      const narrowWall = fw < 540;
      if (narrowWall) {
        drawPill(ctx, fx + 10, headY, `İÇ · ${fmt(liveTIn, 0)}°C`, inWarm ? PALETTE.orange : PALETTE.cyan, dark, { align: 'left', fontSize: 9.2, height: 19, dot: true });
        drawPill(ctx, fx + fw - 10, headY, `DIŞ · ${fmt(st.tOut, 0)}°C`, outCold ? PALETTE.cyan : PALETTE.amber, dark, { align: 'right', fontSize: 9.2, height: 19, dot: true });
      } else {
        drawPill(ctx, fx + 14, headY, `İÇ ORTAM · ${fmt(liveTIn, 0)} °C`, inWarm ? PALETTE.orange : PALETTE.cyan, dark, { align: 'left', fontSize: 10.4, height: 22, dot: true });
        drawPill(ctx, fx + fw - 14, headY, `DIŞ ORTAM · ${fmt(st.tOut, 0)} °C`, outCold ? PALETTE.cyan : PALETTE.amber, dark, { align: 'right', fontSize: 10.4, height: 22, dot: true });
        drawPill(ctx, (x0 + x4) * 0.5, headY, `${s.mat.name}  ·  ΔT = ${fmt(Math.abs(liveTIn - st.tOut), 0)} °C`, PALETTE.violet, dark, { fontSize: 10.2, height: 22 });
      }

      // Bottom concrete band dimension bracket for insulation thickness
      if (wIns > 0) {
        drawDimBracket(ctx, x2, wallBotY + 14, x3, wallBotY + 14, `d = ${st.insCm} cm (λ = ${fmt(s.mat.k, 3)})`, PALETTE.amber, dark, 0);
      } else {
        drawPill(ctx, (x0 + x4) * 0.5, wallBotY + 16, 'Yalıtım Katmanı Yok · Yüksek Isı Kaybı', PALETTE.red, dark, { fontSize: 9.8, height: 18 });
      }

      ctx.restore();

      // Outer bezel + compact bottom summary strip
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      const pBot = lab.toScreen(0, -3.52);
      drawPill(
        ctx, pBot.x, pBot.y,
        `U = ${fmt(s.uVal, 2)} W/m²K  ·  Akı |q| = ${fmt(absFlux, 1)} W/m²  ·  Tasarruf %${fmt(s.savingPct, 0)}  ·  10 m² Günlük ${fmt(s.dailyKwhPer10m2, 1)} kWh`,
        s.savingPct >= 50 ? PALETTE.emerald : s.savingPct >= 20 ? PALETTE.amber : PALETTE.red,
        dark,
        { fontSize: 10.6, height: 24, mono: false }
      );
      ctx.restore();
      lab.registerScrubHandle(
        'ins_thick',
        0,
        0.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.insCm;
          st.insCm = clamp(Math.round(base + dxPx / 12), 2, 16);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Yalıtım (cm)', getValue: () => st.insCm }
      );
      lab.registerScrubHandle(
        'ins_tin',
        -4.4,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tIn;
          st.tIn = clamp(Math.round(base - dyPx / 12), 15, 30);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.red, axis: 'y', hint: '↕ İç sıcaklık (°C)', getValue: () => st.tIn }
      );
      lab.registerScrubHandle(
        'ins_tout',
        4.4,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tOut;
          st.tOut = clamp(Math.round(base - dyPx / 5), -15, 40);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Dış sıcaklık (°C)', getValue: () => st.tOut }
      );
    }
  }
];
