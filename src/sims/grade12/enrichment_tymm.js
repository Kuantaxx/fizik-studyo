import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 12. Sınıf Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik Dersi Öğretim Programı Farklılaştırma (Zenginleştirme):
 *  - FİZ.12.1.3-zengin : Balistik Sarkaç ve Momentum–Enerji Korunumu
 *  - FİZ.12.2.2-zengin : Yayların Seri, Paralel ve Karışık Bağlanması
 *  - FİZ.12.2.6-zengin : ★ Elektrikli ve Benzinli Araç Enerji Verimliliği (Fen Lisesi)
 *  - FİZ.12.3.5-zengin : ★ Işık Polarizasyonu ve Malus Yasası (Fen Lisesi)
 *  - FİZ.12.4.4-zengin : NPN Transistör: Anahtarlama ve Akım Yükseltme
 */
import { CONST, clamp, fmt, rk4Step } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { DEG, drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawDimBracket, drawMetalRect, drawOpticalRail, drawPill, drawResistorSymbol, drawShadedSphere, drawStatusLED, drawWirePath, drawWoodBox, mixHex, rgbaFromHex, rrect, safeFrac, sampleBounds, toneColor } from '../enrichment_helpers.js';

/* ---------- 1. Ballistic pendulum solver ---------- */
function solveBallistic(mGram, mBlockKg, v0, lengthM) {
  const m = mGram / 1000;
  const totalM = m + mBlockKg;
  const vCommon = (m * v0) / totalM;
  const ek0 = 0.5 * m * v0 * v0;
  const ek1 = 0.5 * totalM * vCommon * vCommon;
  const lossPct = (mBlockKg / totalM) * 100;
  const energyHeight = (vCommon * vCommon) / (2 * CONST.g);
  const overTop = energyHeight > 2 * lengthM;
  const hM = Math.min(energyHeight, 2 * lengthM);
  const cosTh = clamp(1 - hM / lengthM, -1, 1);
  const thetaMaxRad = Math.acos(cosTh);
  const thetaMaxDeg = thetaMaxRad / DEG;
  const omega = Math.sqrt(CONST.g / lengthM);
  return { m, totalM, vCommon, ek0, ek1, lossPct, hM, overTop, thetaMaxRad, thetaMaxDeg, omega };
}

// Cache only the last state for each running experiment. Rewinding or changing
// a parameter starts again at the same inelastic impact, even after a view switch.
const swingCache = new WeakMap();
export function ballisticFrame(st) {
  const ph = Math.max(0, st.phase ?? 0);
  const tImpact = .72;
  const struck = ph >= tImpact;
  const key = [st.mGram, st.mBlock, st.v0, st.length].join('/');
  let frame = swingCache.get(st);
  if (!frame || frame.key !== key || frame.ph > ph) {
    const solution = solveBallistic(st.mGram, st.mBlock, st.v0, st.length);
    frame = { key, solution, ph: 0, motion: [0, solution.vCommon / st.length] };
    swingCache.set(st, frame);
  }
  const dt = ph - Math.max(frame.ph, tImpact);
  if (dt > 0) {
    const steps = Math.ceil(dt * 240);
    const deriv = ([angle, speed]) => [speed, -CONST.g * Math.sin(angle) / st.length];
    for (let i = 0; i < steps; i++) frame.motion = rk4Step(frame.motion, 0, dt / steps, deriv);
  }
  frame.ph = ph;
  return { solution: frame.solution, ph, tImpact, struck, theta: frame.motion[0],
    flash: struck ? Math.max(0, 1 - (ph - tImpact) / .26) : 0 };
}

/* ---------- 2. Series / parallel / mixed springs solver ---------- */
function solveSprings(config, k1, k2, k3, mass) {
  const force = mass * CONST.g;
  let kEq = k1;
  let x1 = 0, x2 = 0, x3 = 0;
  let f1 = 0, f2 = 0, f3 = 0;
  if (config === 'series') {
    kEq = (k1 * k2) / (k1 + k2);
    f1 = force;
    f2 = force;
    x1 = force / k1;
    x2 = force / k2;
  } else if (config === 'parallel') {
    kEq = k1 + k2;
    const x = force / kEq;
    x1 = x;
    x2 = x;
    f1 = k1 * x;
    f2 = k2 * x;
  } else {
    const k12 = k1 + k2;
    kEq = (k12 * k3) / (k12 + k3);
    const x12 = force / k12;
    x1 = x12;
    x2 = x12;
    x3 = force / k3;
    f1 = k1 * x12;
    f2 = k2 * x12;
    f3 = force;
  }
  const xEq = force / kEq;
  const ep = 0.5 * kEq * xEq * xEq;
  return { force, kEq, xEq, ep, x1, x2, x3, f1, f2, f3 };
}

/* ---------- 3. EV vs ICE energy efficiency flow solver ---------- */
const DRIVE_PROFILES = {
  city: {
    name: 'Şehir İçi',
    evAux: 5,
    regenWeight: 0.72,
    iceIdle: 16,
    iceDrive: 8,
    wheelPer100: 10.5
  },
  mixed: {
    name: 'Karma Parkur',
    evAux: 4,
    regenWeight: 0.44,
    iceIdle: 9,
    iceDrive: 7,
    wheelPer100: 12.5
  },
  highway: {
    name: 'Otoyol',
    evAux: 3,
    regenWeight: 0.14,
    iceIdle: 3,
    iceDrive: 7,
    wheelPer100: 16.0
  }
};

export function solveVehicleEff(driveMode, energyInKwh, regenPct) {
  const p = DRIVE_PROFILES[driveMode] || DRIVE_PROFILES.mixed;
  const evBatLoss = 6;
  const evInvLoss = 5;
  const evMotLoss = 8;
  const evAuxLoss = p.evAux;
  const baseBrakeLoss = Math.round(18 * p.regenWeight);
  const regenGain = clamp((regenPct * p.regenWeight) * 0.55, 0, baseBrakeLoss);
  const evNetPct = clamp(100 - (evBatLoss + evInvLoss + evMotLoss + evAuxLoss + (baseBrakeLoss - regenGain)), 62, 92);

  const iceExhaust = 33;
  const iceCool = 27;
  const iceIdle = p.iceIdle;
  const iceDrive = p.iceDrive;
  const iceAux = 2;
  const iceNetPct = 100 - (iceExhaust + iceCool + iceIdle + iceDrive + iceAux);

  const evUseful = energyInKwh * (evNetPct / 100);
  const iceUseful = energyInKwh * (iceNetPct / 100);
  const evRangeKm = (evUseful / p.wheelPer100) * 100;
  const iceRangeKm = (iceUseful / p.wheelPer100) * 100;
  const gasolineL = energyInKwh / 8.9;
  const ratio = evNetPct / iceNetPct;

  return {
    p,
    evBatLoss,
    evInvLoss,
    evMotLoss,
    evAuxLoss,
    evBrakeLoss: baseBrakeLoss - regenGain,
    regenGain,
    evNetPct,
    iceExhaust,
    iceCool,
    iceIdle,
    iceDrive,
    iceAux,
    iceNetPct,
    evUseful,
    iceUseful,
    evRangeKm,
    iceRangeKm,
    gasolineL,
    ratio
  };
}

/* ---------- 4. Malus's law 2/3-polarizer solver ---------- */
function solveMalus(i0, useMid, ang2Deg, ang3Deg) {
  const i1 = 0.5 * i0;
  const hasMid = useMid === 'on';
  const i2 = hasMid ? i1 * Math.pow(Math.cos(ang2Deg * DEG), 2) : i1;
  const dAng = hasMid ? (ang3Deg - ang2Deg) * DEG : ang3Deg * DEG;
  const i3 = i2 * Math.pow(Math.cos(dAng), 2);
  const transPct = i0 > 0 ? (i3 / i0) * 100 : 0;
  return { hasMid, i1, i2, i3, transPct };
}

/* ---------- 5. NPN BJT common-emitter solver ---------- */
function solveNpn(vbb, vcc, rbKohm, rcOhm, beta) {
  const vbeOn = 0.7;
  const vceSat = 0.2;
  const icSatA = Math.max(0, (vcc - vceSat) / rcOhm);
  let regime = 'cutoff';
  let regimeLabel = 'Kesim (OFF)';
  let ibA = 0;
  let icA = 0;
  let vce = vcc;

  if (vbb > vbeOn) {
    ibA = (vbb - vbeOn) / (rbKohm * 1000);
    const icAct = beta * ibA;
    if (icAct < icSatA) {
      regime = 'active';
      regimeLabel = 'Aktif (Yükselteç)';
      icA = icAct;
      vce = vcc - icA * rcOhm;
    } else {
      regime = 'sat';
      regimeLabel = 'Doyum (ON)';
      icA = icSatA;
      vce = vceSat;
    }
  }
  const ieA = ibA + icA;
  const loadPowerMw = icA * icA * rcOhm * 1000;
  return {
    regime,
    regimeLabel,
    ibUa: ibA * 1e6,
    icMa: icA * 1e3,
    ieMa: ieA * 1e3,
    icSatMa: icSatA * 1e3,
    vce,
    loadPowerMw
  };
}

export const GRADE12_ENRICHMENT_SIMS = [
  /* =========================================================================
   * 1. FİZ.12.1.3-zengin — Balistik Sarkaç ve Momentum–Enerji Korunumu
   * ========================================================================= */
  {
    code: 'FİZ.12.1.3-zengin',
    outcomeCode: 'FİZ.12.1.3',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 12.1 Kuvvet ve Hareket — Zenginleştirme: Momentum ve enerji korunumu uygulamaları (balistik sarkaç)',
    grade: 12,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Balistik Sarkaç ve Momentum–Enerji Korunumu',
    formula: 'm·v₀ = (m + M)·v_ort  |  ½(m + M)v_ort² = (m + M)gh  |  v₀ = ((m+M)/m)√(2gh)',
    skill: 'FBAB12 • İki Aşamalı Çarpışma ve Yükselme Analizi',
    outcome: 'Tam esnek olmayan çarpışma anında çizgisel momentumun korunduğunu ancak mekanik enerjinin büyük kısmının ısı/deformasyona dönüştüğünü, çarpışma sonrasındaki yükselmede ise mekanik enerjinin korunduğunu uygular.',
    context: 'TYMM 12.1 zenginleştirme kapsamında, hızlı bir merminin hızını yalnızca ağır takozun yükselme yüksekliğini (h) ölçerek belirleyen klasik balistik sarkaç deney düzeneği incelenir.',
    guide: [
      'Enerji kaybı metriğine dikkat et: 20 g mermi 2 kg takoza saplandığında kinetik enerjinin yaklaşık %99’u ısı, ses ve deformasyona dönüşür!',
      'Mermi hızını 200 m/s’den 400 m/s’ye (2 kat) çıkardığında yükselme yüksekliği h’nin 4 katına çıktığını h–v₀ parabolünden doğrula.',
      'Doğrudan ½mv₀² = (m+M)gh yazmanın neden hatalı olduğunu iki aşamalı korunum çubuklarını karşılaştırarak incele.'
    ],
    steps: [
      'Tahmin Et: Takoz kütlesi M iki katına çıkarılırsa aynı mermi saplandığında ortak hız v_ort yaklaşık nasıl değişir?',
      'Gözle: Mermi ve takoz kütlelerini değiştirerek çarpışma sonrası yükselme açısını ve enerji kaybı yüzdesini kaydet.',
      'Açıkla: Bu deneyde momentum korunumu ile mekanik enerji korunumunun hangi zaman aralıklarında ayrı ayrı geçerli olduğunu belirt.'
    ],
    misconception: 'Öğrenciler sıklıkla merminin ilk kinetik enerjisini doğrudan takozun yükselme potansiyel enerjisine (½mv₀² = (m+M)gh) eşitler. Bu yanlıştır çünkü saplanma tam esnek olmayan çarpışmadır ve enerjinin M/(m+M) oranı kaybedilir.',
    boundary: 'Çarpışma anında kütlesiz, rijit askı düşeydir. Hava direnci ihmal edilir. Tam turda en yüksek nokta 2L ile sınırlıdır ve takozun burada hâlâ kinetik enerjisi vardır.',
    legend: [
      { color: PALETTE.red, label: 'Mermi (m, v₀)' },
      { color: PALETTE.amber, label: 'Takoz (M)' },
      { color: PALETTE.emerald, label: 'Yükselme (h)' }
    ],
    controls: [
      { id: 'mGram', label: 'Mermi Kütlesi', min: 5, max: 50, step: 1, default: 20, unit: 'g' },
      { id: 'mBlock', label: 'Takoz Kütlesi', min: 1.0, max: 5.0, step: 0.2, default: 2.0, unit: 'kg' },
      { id: 'v0', label: 'Mermi İlk Hızı', min: 80, max: 450, step: 10, default: 260, unit: 'm/s' },
      { id: 'length', label: 'Askı Uzunluğu', min: 0.8, max: 2.5, step: 0.1, default: 1.5, unit: 'm' }
    ],
    presets: [
      { label: 'Klasik Laboratuvar', values: { mGram: 20, mBlock: 2.0, v0: 260, length: 1.5 } },
      { label: 'Hafif Mermi · Küçük Açı', values: { mGram: 10, mBlock: 2.6, v0: 220, length: 1.8 } },
      { label: 'Ağır Mermi · Geniş Salınım', values: { mGram: 40, mBlock: 1.8, v0: 240, length: 1.6 } },
      { label: 'Yüksek Hız Testi', values: { mGram: 25, mBlock: 2.0, v0: 420, length: 2.0 } }
    ],
    probe: {
      question: 'm = 10 g kütleli mermi, durgun M = 990 g kütleli balistik sarkaç takozuna saplandığında sistemin başlangıç kinetik enerjisinin yüzde kaçı ısı ve şekil değişikliğine dönüşür?',
      options: ['%1', '%50', '%90', '%99'],
      correct: 3,
      explanation: 'Tam esnek olmayan çarpışmada kaybedilen kinetik enerji oranı M / (m + M) = 990 / 1000 = %99’dur.'
    },
    init(st) { st.phase = 0; },
    onControlChange(st) { st.phase = 0; },
    update(st, dt) { st.phase += dt; },
    measure(st) {
      const s = solveBallistic(st.mGram, st.mBlock, st.v0, st.length);
      const fn = (v) => solveBallistic(st.mGram, st.mBlock, v, st.length).hM * 100;
      const b = sampleBounds(fn, 80, 450, [0, s.hM * 100]);
      return {
        metrics: [
          { label: 'Yükselme (h)', value: fmt(s.hM * 100, 1), unit: 'cm' },
          { label: 'Ortak Hız (v_ort)', value: fmt(s.vCommon, 2), unit: 'm/s' },
          { label: 'Tepe Açısı (θ_maks)', value: fmt(s.thetaMaxDeg, 1), unit: '°' },
          { label: 'Enerji Kaybı', value: fmt(s.lossPct, 1), unit: '%' }
        ],
        headers: ['m (g)', 'M (kg)', 'v₀ (m/s)', 'v_ort (m/s)', 'h (cm)', 'Kayıp (%)'],
        row: [fmt(st.mGram, 0), fmt(st.mBlock, 1), fmt(st.v0, 0), fmt(s.vCommon, 2), fmt(s.hM * 100, 1), fmt(s.lossPct, 1)],
        plot: {
          title: 'Yükselme Yüksekliği – Mermi Hızı',
          xLabel: 'Mermi İlk Hızı v₀ (m/s)',
          yLabel: 'Yükselme h (cm)',
          xMin: 80,
          xMax: 450,
          yMin: 0,
          yMax: Math.max(20, b.yMax),
          color: PALETTE.emerald,
          curveFn: fn,
          point: { x: st.v0, y: s.hM * 100 }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const { solution: s, ph, tImpact, struck, theta, flash } = ballisticFrame(st);

      const frame = lab.drawScienceFrame(-7.15, 3.85, 7.15, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#070d1c' : '#f1f5f9',
        dark ? '#0f172a' : '#f8fafc',
        dark ? '#050914' : '#e2e8f0',
        0.6
      );

      // Grounded lab bench + bolted brushed-steel gantry frame
      lab.drawLabBench(-2.32, -7.2, 7.2, { thickness: 0.42 });
      const benchY = lab.toScreen(0, -2.32).y;
      const pivX = lab.toScreen(-0.85, 2.55).x;
      const pivY = s.thetaMaxRad > Math.PI / 2 ? fy + fh / 2 : lab.toScreen(-0.85, 2.55).y;
      const mastX = lab.toScreen(-3.65, 0).x;
      const beamRightX = lab.toScreen(2.25, 0).x;
      drawMetalRect(ctx, mastX - 8, pivY - 12, 16, benchY - (pivY - 12), { tone: 'anodized', dir: 'h', radius: 3, rivets: true });
      drawMetalRect(ctx, mastX - 14, pivY - 16, beamRightX - mastX + 18, 18, { tone: 'steel', radius: 4, rivets: true, bevel: true, shadow: 4 });

      const swingRoom = s.thetaMaxRad > Math.PI / 2 ? (fh - 76) / 2 : fh - 72;
      const rodPx = Math.min(Math.max(24, swingRoom), clamp(118 + (st.length - 0.5) * 34, 118, 168));
      const restX = pivX;
      const restY = pivY + rodPx;
      const blkW = clamp(54 + st.mBlock * 4.2, 54, 78);
      const blkH = 42;
      const curX = pivX + Math.sin(theta) * rodPx;
      const curY = pivY + Math.cos(theta) * rodPx;
      const peakAng = s.thetaMaxRad;
      const peakX = pivX + Math.sin(peakAng) * rodPx;
      const peakY = pivY + Math.cos(peakAng) * rodPx;

      // Curved brass protractor collar around bearing pivot
      const pR = 44;
      ctx.fillStyle = rgbaFromHex(PALETTE.amber, dark ? 0.14 : 0.12);
      ctx.beginPath();
      ctx.moveTo(pivX, pivY);
      ctx.arc(pivX, pivY, pR, Math.PI * 0.5 - peakAng, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(pivX, pivY, pR, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();

      // Calibrated dashed swing arc + ghost outline at maximum rise height h
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = dark ? 'rgba(125, 211, 252, 0.35)' : 'rgba(2, 132, 199, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pivX, pivY, rodPx, Math.PI * 0.5 - peakAng, Math.PI * 0.5 + 0.14); ctx.stroke();
      ctx.restore();

      if (peakAng > 0.05) {
        ctx.save();
        ctx.translate(peakX, peakY);
        ctx.rotate(-peakAng);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.55);
        ctx.fillStyle = rgbaFromHex(PALETTE.emerald, 0.09);
        ctx.lineWidth = 1.4;
        rrect(ctx, -blkW * 0.5, -blkH * 0.5, blkW, blkH, 6);
        ctx.fill(); ctx.stroke();
        ctx.restore();

        // Dashed projection + crisp rise height bracket h
        if (restY - peakY > 14) {
          const hBrX = restX - blkW * 0.5 - 36;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.45);
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(restX, restY); ctx.lineTo(hBrX + 4, restY);
          ctx.moveTo(peakX, peakY); ctx.lineTo(hBrX + 4, peakY);
          ctx.stroke();
          ctx.restore();
          drawDimBracket(ctx, hBrX, peakY, hBrX, restY, `h = ${fmt(s.hM * 100, 1)} cm`, PALETTE.emerald, dark, 0);
        }
      }

      // Twin steel suspension rods & bearing pivot hub
      drawContactShadow(ctx, curX, benchY + 2, blkW * 0.52, 5.5, clamp(0.36 - (restY - curY) * 0.002, 0.08, 0.36));
      ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pivX, pivY);
      ctx.lineTo(curX, curY - blkH * 0.36);
      ctx.stroke();
      drawBrassPin(ctx, pivX, pivY, 6.8, 'brass');

      // Machined anodized ballistic launcher cannon on left bench pedestal
      const canX = fx + 34;
      const canY = restY;
      const recoil = ph < 0.18 ? -Math.sin((ph / 0.18) * Math.PI) * 9 : 0;
      drawContactShadow(ctx, canX + 44, benchY + 2, 46, 5.5, 0.36);
      drawMetalRect(ctx, canX + 26, canY + 12, 20, Math.max(8, benchY - (canY + 12)), { tone: 'dark', radius: 3 });
      drawMetalRect(ctx, canX + 12, benchY - 8, 52, 9, { tone: 'steel', radius: 2 });
      const canDrawn = drawSimSprite(ctx, 'ballistic_launcher', canX + 48 + recoil, canY + 6, {
        targetW: 102,
        maxH: 38,
      });
      if (!canDrawn) {
        drawMetalRect(ctx, canX + recoil, canY - 12, 74, 24, { tone: 'anodized', radius: 5, bevel: true, rivets: true, rivetInset: 4 });
        drawMetalRect(ctx, canX + 72 + recoil, canY - 9, 18, 18, { tone: 'steel', radius: 2 });
        drawMetalRect(ctx, canX + 88 + recoil, canY - 10.5, 7, 21, { tone: 'brass', radius: 2 });
      }
      // Muzzle flash burst right after launch
      const muzzleX = canX + 96 + recoil;
      if (ph < 0.16) {
        const mf = 1 - ph / 0.16;
        const mg = ctx.createRadialGradient(muzzleX + 4, canY, 2, muzzleX + 8, canY, 26 * mf);
        mg.addColorStop(0, `rgba(255, 255, 255, ${mf})`);
        mg.addColorStop(0.45, `rgba(251, 191, 36, ${mf * 0.8})`);
        mg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(muzzleX + 6, canY, Math.max(2, 26 * mf), 0, Math.PI * 2); ctx.fill();
      }

      // Oak catcher block with steel collar band, dark entry bore, and embedded copper projectile
      ctx.save();
      ctx.translate(curX, curY);
      ctx.rotate(-theta);
      drawWoodBox(ctx, -blkW * 0.5, -blkH * 0.5, blkW, blkH, { tone: 'oak', radius: 6, grains: 8, cleats: false, shadow: 5 });
      drawMetalRect(ctx, -blkW * 0.5 + 4, -blkH * 0.5 - 1, 7, blkH + 2, { tone: 'steel', radius: 1.5 });
      drawMetalRect(ctx, blkW * 0.5 - 11, -blkH * 0.5 - 1, 7, blkH + 2, { tone: 'steel', radius: 1.5 });
      // Dark ballistic foam bore on impact face
      ctx.fillStyle = '#090d16';
      rrect(ctx, -blkW * 0.5, -6, 16, 12, 3);
      ctx.fill();
      if (struck) {
        const bg = ctx.createLinearGradient(-blkW * 0.5 + 3, -4, -blkW * 0.5 + 16, 4);
        bg.addColorStop(0, '#fde68a'); bg.addColorStop(0.5, '#d97706'); bg.addColorStop(1, '#78350f');
        ctx.fillStyle = bg;
        rrect(ctx, -blkW * 0.5 + 3, -3.8, 12, 7.6, 2);
        ctx.fill();
      }
      const mLbl = `M=${fmt(st.mBlock, 1)}kg`;
      ctx.font = '700 9.6px "JetBrains Mono", monospace';
      const mW = ctx.measureText(mLbl).width + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      rrect(ctx, 3 - mW * 0.5, -7, mW, 15, 3);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mLbl, 3, 0.5);
      ctx.restore();

      // In-flight tapered copper-jacketed bullet with luminous aerodynamic streak
      if (!struck) {
        const u = clamp(ph / tImpact, 0, 1);
        const bx = muzzleX + u * (restX - blkW * 0.5 - muzzleX);
        const sg = ctx.createLinearGradient(bx - 44, canY, bx, canY);
        sg.addColorStop(0, 'rgba(251, 191, 36, 0)');
        sg.addColorStop(1, 'rgba(254, 240, 138, 0.85)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(bx - 44, canY); ctx.lineTo(bx, canY); ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(bx - 11, canY - 3.6);
        ctx.lineTo(bx + 2, canY - 3.6);
        ctx.quadraticCurveTo(bx + 11, canY, bx + 2, canY + 3.6);
        ctx.lineTo(bx - 11, canY + 3.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(bx - 8, canY - 2, 8, 1.5);
      }

      // Radiant multi-ring inelastic collision impact burst
      if (flash > 0.02) {
        const ix = curX - blkW * 0.5 * Math.cos(theta);
        const iy = curY + blkW * 0.5 * Math.sin(theta);
        const fg = ctx.createRadialGradient(ix, iy, 2, ix, iy, 38 * flash);
        fg.addColorStop(0, `rgba(255, 255, 255, ${flash})`);
        fg.addColorStop(0.4, `rgba(251, 146, 60, ${flash * 0.85})`);
        fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(ix, iy, Math.max(2, 38 * flash), 0, Math.PI * 2); ctx.fill();
      }

      // Right studio telemetry stack: digital ortak hız LCD + glossy Energy Budget card
      const sideW = clamp(fw * 0.27, fw < 540 ? Math.min(140, fw * 0.36) : 178, 224);
      const sideX = fx + fw - sideW - 14;
      drawDigitalMeter(ctx, sideX, fy + 16, sideW, 68, {
        title: 'ORTAK ÇIKIŞ HIZI v_ort',
        value: fmt(s.vCommon, 2),
        unit: 'm/s',
        sub: `θ_maks = ${s.overTop ? '180° (Tam tur)' : fmt(s.thetaMaxDeg, 1) + '°'}`,
        accent: PALETTE.cyan,
        dark,
        radius: 9
      });

      const cY = fy + 96;
      drawCard(ctx, sideX, cY, sideW, 138, dark, { title: 'Enerji Bütçesi (Esnek Olmayan)', accent: PALETTE.amber, radius: 10 });
      const bars = [
        ['E_k0 (Mermi)', s.ek0, 1, PALETTE.amber],
        ['E_k1 (Ortak)', s.ek1, s.ek0 > 0 ? s.ek1 / s.ek0 : 0, PALETTE.emerald],
        ['Isı / Ses', s.ek0 - s.ek1, s.ek0 > 0 ? (s.ek0 - s.ek1) / s.ek0 : 0, PALETTE.red]
      ];
      const bwM = sideW - 24;
      bars.forEach(([lbl, val, fr, col], idx) => {
        const by = cY + 42 + idx * 31;
        ctx.font = '600 9.4px "Outfit", sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'left';
        drawRichCtxText(ctx, lbl, sideX + 12, by);
        ctx.font = '700 9.4px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = toneColor(col, dark);
        ctx.fillText(`${fmt(val, 1)} J`, sideX + sideW - 12, by);
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.75)' : 'rgba(203,213,225,0.65)';
        rrect(ctx, sideX + 12, by + 5, bwM, 9, 4); ctx.fill();
        ctx.fillStyle = col;
        rrect(ctx, sideX + 12, by + 5, Math.max(4, bwM * clamp(fr, 0, 1)), 9, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        rrect(ctx, sideX + 12, by + 5, Math.max(4, bwM * clamp(fr, 0, 1)), 3.6, 2); ctx.fill();
      });

      drawPill(ctx, fx + 14, fy + 22, `m = ${fmt(st.mGram, 0)} g · v₀ = ${fmt(st.v0, 0)} m/s · L = ${fmt(st.length, 2)} m`, PALETTE.amber, dark, { align: 'left', fontSize: 10.1, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, `p korunur: v_ort = ${fmt(s.vCommon, 2)} m/s  ·  h = ${fmt(s.hM * 100, 1)} cm  ·  Isıya dönüşen kayıp: %${fmt(s.lossPct, 1)}`, PALETTE.red, dark, { fontSize: 10.5, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'bal_v0',
        -4.6,
        -1.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.v0;
          st.v0 = clamp(Math.round((base + dxPx * 1.8) / 10) * 10, 80, 450);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Mermi hızı v₀ (m/s)', getValue: () => st.v0 }
      );
      lab.registerScrubHandle(
        'bal_mbullet',
        -4.6,
        0.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mGram;
          st.mGram = clamp(Math.round(base - dyPx * 0.25), 5, 50);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Mermi kütlesi (g)', getValue: () => st.mGram }
      );
    }
  },

  /* =========================================================================
   * 2. FİZ.12.2.2-zengin — Yayların Seri, Paralel ve Karışık Bağlanması
   * ========================================================================= */
  {
    code: 'FİZ.12.2.2-zengin',
    outcomeCode: 'FİZ.12.2.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 12.2 Enerji — Zenginleştirme: Yayların seri ve paralel bağlanmasında eşdeğer yay sabiti ve enerji',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Yayların Seri, Paralel ve Karışık Bağlanması',
    formula: 'Seri: 1/k_eş = 1/k₁ + 1/k₂  |  Paralel: k_eş = k₁ + k₂  |  E_p = ½k_eş·x²',
    skill: 'FBAB10 • Eşdeğer Yay Sabiti, Kuvvet Paylaşımı ve Esneklik Enerjisi',
    outcome: 'Seri, paralel ve karışık bağlı yay sistemlerinin eşdeğer yay sabitini (k_eş), her yaydaki gerilme kuvvetini ve uzama miktarını tek bir eşdeğer yay modeliyle yan yana karşılaştırır.',
    context: 'TYMM 12.2 zenginleştirme kapsamında, araç süspansiyonlarından hassas dinamometrelere kadar kullanılan seri–paralel yay kombinasyonlarının aynı kütle altında nasıl uzadığı ve enerji depoladığı incelenir.',
    guide: [
      'Aynı k₁ = 120 N/m ve k₂ = 240 N/m değerleriyle "Seri" ve "Paralel" arasında geçiş yap: seri bağlamada k_eş’in her iki yaydan da küçük (80 N/m), paralelde ise toplamları (360 N/m) olduğunu doğrula.',
      'Sağ taraftaki yeşil eşdeğer yayın (k_eş) aynı m kütlesini tam olarak aynı yatay Δx çizgisine indirdiğini gözlemle.',
      'Kütle sabitken daha yumuşak olan seri sistemin mi yoksa daha sert olan paralel sistemin mi daha fazla esneklik potansiyel enerjisi (E_p = F² / 2k_eş) depoladığını karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Aynı ağırlık asıldığında seri bağlı iki özdeş yay mı, paralel bağlı iki özdeş yay mı daha fazla enerji depolar?',
      'Gözle: Bağlama türünü ve yay sabitlerini değiştirip bireysel kuvvetleri (F₁, F₂, F₃) ve uzama miktarını incele.',
      'Açıkla: Seri ve paralel düzeneklerde her yay için kuvvetle uzamayı karşılaştır. Hangi örüntüyü buldun?'
    ],
    misconception: 'Seri bağlı yayların toplam direnç gibi k_eş = k₁ + k₂ şeklinde toplandığı sanılır. Yay sabitleri elektrik dirençlerinin tam tersidir: seri bağlama sistemi yumuşatır (1/k_eş = Σ1/kᵢ), paralel bağlama sertleştirir (k_eş = Σkᵢ).',
    boundary: 'Yaylar ideal kabul edilir ve esneklik sınırı aşılmaz.',
    legend: [
      { color: PALETTE.blue, label: 'k₁ Yayı' },
      { color: PALETTE.amber, label: 'k₂ Yayı' },
      { color: PALETTE.violet, label: 'k₃ Yayı (Karışık)' },
      { color: PALETTE.emerald, label: 'Eşdeğer Yay (k_eş)' }
    ],
    controls: [
      {
        id: 'config',
        label: 'Bağlama Biçimi',
        type: 'select',
        default: 'mixed',
        options: [
          { value: 'series', label: 'Seri (k₁ — k₂)' },
          { value: 'parallel', label: 'Paralel (k₁ ∥ k₂)' },
          { value: 'mixed', label: 'Karışık ((k₁ ∥ k₂) — k₃)' }
        ]
      },
      { id: 'k1', label: 'Yay Sabiti k₁', min: 50, max: 400, step: 10, default: 120, unit: 'N/m' },
      { id: 'k2', label: 'Yay Sabiti k₂', min: 50, max: 400, step: 10, default: 240, unit: 'N/m' },
      { id: 'k3', label: 'Yay Sabiti k₃', min: 50, max: 400, step: 10, default: 180, unit: 'N/m', visibleWhen: (st) => st.config === 'mixed' },
      { id: 'mass', label: 'Asılan Kütle', min: 0.5, max: 8.0, step: 0.5, default: 3.0, unit: 'kg' }
    ],
    presets: [
      { label: 'Seri', values: { config: 'series', k1: 120, k2: 240, k3: 180, mass: 3.0 } },
      { label: 'Paralel', values: { config: 'parallel', k1: 120, k2: 240, k3: 180, mass: 3.0 } },
      { label: 'Karışık — 180', values: { config: 'mixed', k1: 120, k2: 240, k3: 180, mass: 3.0 } },
      { label: 'Özdeş Seri vs Ağır Yük', values: { config: 'series', k1: 100, k2: 100, k3: 100, mass: 5.0 } }
    ],
    probe: {
      question: 'Sabitleri k₁ = 120 N/m ve k₂ = 240 N/m olan iki yay birbirine paralel bağlanırsa eşdeğer yay sabiti seri bağlı durumun kaç katı olur?',
      options: ['2 katı', '3 katı', '4,5 katı', '6 katı'],
      correct: 2,
      explanation: 'Paralelde k_p = 120 + 240 = 360 N/m; seride k_s = (120×240)/(120+240) = 80 N/m’dir. Oran 360 / 80 = 4,5 olur.'
    },
    init(st) {
      st.phase = 0;
      st.oscY = 0.065;
      st.oscV = 0;
    },
    onControlChange(st) {
      st.oscY = 0.075;
      st.oscV = 0;
    },
    update(st, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      st.phase = (st.phase || 0) + d;
      const s = solveSprings(st.config, st.k1, st.k2, st.k3, st.mass);
      const omega2 = s.kEq / Math.max(0.25, st.mass || 3.0);
      if (!Number.isFinite(st.oscY)) { st.oscY = 0.065; st.oscV = 0; }
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        // Real Hooke harmonic frequency ω = √(k_eş / m) with gentle viscous damping
        const acc = -omega2 * st.oscY - 0.35 * st.oscV;
        st.oscV += acc * h;
        st.oscY = clamp(st.oscY + st.oscV * h, -0.14, 0.14);
      }
    },
    measure(st) {
      const s = solveSprings(st.config, st.k1, st.k2, st.k3, st.mass);
      const fn = (m) => solveSprings(st.config, st.k1, st.k2, st.k3, m).ep;
      const b = sampleBounds(fn, 0.5, 8.0, [0, s.ep]);
      return {
        metrics: [
          { label: 'Eşdeğer k_eş', value: fmt(s.kEq, 1), unit: 'N/m' },
          { label: 'Toplam Uzama (Δx)', value: fmt(s.xEq * 100, 1), unit: 'cm' },
          { label: 'Depolanan E_p', value: fmt(s.ep, 2), unit: 'J', energyKind: 'eSpring', joules: s.ep },
          { label: 'Ağırlık (G)', value: fmt(s.force, 1), unit: 'N' }
        ],
        headers: ['Bağlama', 'k_eş (N/m)', 'm (kg)', 'Δx (cm)', 'F₁ / F₂ (N)', 'E_p (J)'],
        row: [
          st.config === 'series' ? 'Seri' : st.config === 'parallel' ? 'Paralel' : 'Karışık',
          fmt(s.kEq, 1),
          fmt(st.mass, 1),
          fmt(s.xEq * 100, 1),
          `${fmt(s.f1, 1)} / ${fmt(s.f2, 1)}`,
          fmt(s.ep, 2)
        ],
        plot: {
          title: 'Esneklik Potansiyel Enerjisi – Kütle',
          xLabel: 'Kütle m (kg)',
          yLabel: 'Enerji E_p (J)',
          xMin: 0.5,
          xMax: 8.0,
          yMin: 0,
          yMax: Math.max(1, b.yMax),
          color: PALETTE.emerald,
          curveFn: fn,
          point: { x: st.mass, y: s.ep }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveSprings(st.config, st.k1, st.k2, st.k3, st.mass);
      const bob = (st.phase || 0) > 0.01 && Number.isFinite(st.oscY) ? st.oscY : 0;

      const frame = lab.drawScienceFrame(-7.15, 3.85, 7.15, -3.32, { radius: 14 });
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
      lab.drawLabBench(-2.62, -7.2, 7.2, { thickness: 0.42 });

      // Bolted machined steel ceiling crossbar spanning both test rig & equivalent spring rig
      const ceilYW = 3.05;
      const cL = lab.toScreen(-6.2, ceilYW + 0.42);
      const cR = lab.toScreen(2.15, ceilYW);
      drawMetalRect(ctx, cL.x, cL.y, cR.x - cL.x, cR.y - cL.y, { tone: 'steel', radius: 4, rivets: true, bevel: true, shadow: 4 });
      ctx.strokeStyle = dark ? 'rgba(15,23,42,0.4)' : 'rgba(51,65,85,0.28)';
      ctx.lineWidth = 1;
      for (let hx = cL.x + 10; hx < cR.x - 6; hx += 14) {
        ctx.beginPath(); ctx.moveTo(hx, cL.y); ctx.lineTo(hx - 8, cL.y + 8); ctx.stroke();
      }

      const rigX = -3.75;
      const eqX = 0.05;
      const pxScale = clamp(1.75 / Math.max(0.28, s.xEq), 0.75, 4.4);
      const extEqW = clamp(s.xEq * pxScale, 0.35, 2.35);
      const y0W = 0.95; // unloaded datum hook level
      const yEqEndW = y0W - extEqW + bob;

      // Helper to draw beveled grooved metallic slotted hanging mass block + floor shadow
      const benchY = lab.toScreen(0, -2.62).y;
      const drawSlottedMass = (wx, topYW, tone, label) => {
        const pT = lab.toScreen(wx, topYW);
        const mw = clamp(50 + st.mass * 3.8, 52, 78);
        const mh = clamp(36 + st.mass * 2.2, 38, 56);
        const dist = Math.max(0, benchY - (pT.y + mh));
        drawContactShadow(ctx, pT.x, benchY + 2, mw * 0.56, 5.5, clamp(0.38 - dist * 0.0014, 0.09, 0.38));
        // Hook arch
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(pT.x, pT.y - 2, 5.5, Math.PI, Math.PI * 2); ctx.stroke();
        drawMetalRect(ctx, pT.x - mw * 0.5, pT.y + 2, mw, mh, { tone, dir: 'h', radius: 5, bevel: true, shadow: 5 });
        ctx.strokeStyle = 'rgba(15,23,42,0.42)';
        ctx.lineWidth = 1;
        for (let gy = pT.y + 13; gy < pT.y + mh - 5; gy += 11) {
          ctx.beginPath(); ctx.moveTo(pT.x - mw * 0.5 + 3, gy); ctx.lineTo(pT.x + mw * 0.5 - 3, gy); ctx.stroke();
        }
        ctx.font = '700 10.4px "JetBrains Mono", monospace';
        ctx.fillStyle = tone === 'brass' ? '#0f172a' : '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(label, pT.x, pT.y + mh * 0.5 + 6);
      };

      // Left rig: Real helical spring configuration (series / parallel / mixed)
      const pCeilL = lab.toScreen(rigX, ceilYW);
      const pCeilR = lab.toScreen(eqX, ceilYW);
      if (st.config === 'series') {
        const midFrac = clamp((0.5 + (s.x1 / Math.max(1e-4, s.xEq)) * 0.5) * 0.5 + (s.x1 / Math.max(1e-4, s.xEq)) * 0.5, 0.25, 0.75);
        const yMidW = ceilYW - (ceilYW - yEqEndW) * midFrac;
        lab.drawSpring(rigX, ceilYW, rigX, yMidW, 8, 0.30, PALETTE.cyan);
        lab.drawSpring(rigX, yMidW, rigX, yEqEndW, 8, 0.30, PALETTE.amber);
        const pm = lab.toScreen(rigX, yMidW);
        drawBrassPin(ctx, pCeilL.x, pCeilL.y + 2, 4.8, 'brass');
        drawBrassPin(ctx, pm.x, pm.y, 4.8, 'brass');
        drawPill(ctx, lab.toScreen(rigX - 1.1, (ceilYW + yMidW) * 0.5).x, lab.toScreen(0, (ceilYW + yMidW) * 0.5).y, `k₁=${st.k1}`, PALETTE.cyan, dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
        drawPill(ctx, lab.toScreen(rigX - 1.1, (yMidW + yEqEndW) * 0.5).x, lab.toScreen(0, (yMidW + yEqEndW) * 0.5).y, `k₂=${st.k2}`, PALETTE.amber, dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
      } else if (st.config === 'parallel') {
        const dx = 0.78;
        lab.drawSpring(rigX - dx, ceilYW, rigX - dx, yEqEndW + 0.12, 10, 0.28, PALETTE.cyan);
        lab.drawSpring(rigX + dx, ceilYW, rigX + dx, yEqEndW + 0.12, 10, 0.28, PALETTE.amber);
        const yL = lab.toScreen(rigX - dx - 0.28, yEqEndW + 0.12);
        const yR = lab.toScreen(rigX + dx + 0.28, yEqEndW + 0.12);
        drawMetalRect(ctx, yL.x, yL.y - 4, yR.x - yL.x, 9, { tone: 'steel', radius: 3, bevel: true });
        drawBrassPin(ctx, lab.toScreen(rigX - dx, ceilYW).x, pCeilL.y + 2, 4.4, 'brass');
        drawBrassPin(ctx, lab.toScreen(rigX + dx, ceilYW).x, pCeilL.y + 2, 4.4, 'brass');
        drawBrassPin(ctx, lab.toScreen(rigX, yEqEndW + 0.12).x, yL.y + 0.5, 4.2, 'brass');
        const ym = lab.toScreen(0, (ceilYW + yEqEndW) * 0.5).y;
        drawPill(ctx, lab.toScreen(rigX - dx - 0.88, 0).x, ym, `k₁=${st.k1}`, PALETTE.cyan, dark, { fontSize: 9.2, height: 18, padX: 5, mono: true });
        drawPill(ctx, lab.toScreen(rigX + dx + 0.88, 0).x, ym, `k₂=${st.k2}`, PALETTE.amber, dark, { fontSize: 9.2, height: 18, padX: 5, mono: true });
      } else {
        const dx = 0.75;
        const f12 = clamp(s.x1 / Math.max(1e-4, s.xEq), 0.24, 0.72);
        const yYokeW = ceilYW - (ceilYW - yEqEndW) * (0.28 + f12 * 0.48);
        lab.drawSpring(rigX - dx, ceilYW, rigX - dx, yYokeW, 7, 0.26, PALETTE.cyan);
        lab.drawSpring(rigX + dx, ceilYW, rigX + dx, yYokeW, 7, 0.26, PALETTE.amber);
        const yL = lab.toScreen(rigX - dx - 0.26, yYokeW);
        const yR = lab.toScreen(rigX + dx + 0.26, yYokeW);
        drawMetalRect(ctx, yL.x, yL.y - 4, yR.x - yL.x, 8.5, { tone: 'steel', radius: 3, bevel: true });
        lab.drawSpring(rigX, yYokeW - 0.08, rigX, yEqEndW, 7, 0.30, PALETTE.violet);
        drawBrassPin(ctx, lab.toScreen(rigX - dx, ceilYW).x, pCeilL.y + 2, 4.2, 'brass');
        drawBrassPin(ctx, lab.toScreen(rigX + dx, ceilYW).x, pCeilL.y + 2, 4.2, 'brass');
        drawBrassPin(ctx, lab.toScreen(rigX, yYokeW).x, yL.y, 4.2, 'brass');
        drawPill(ctx, lab.toScreen(rigX - dx - 0.85, 0).x, lab.toScreen(0, (ceilYW + yYokeW) * 0.5).y, `k₁=${st.k1}`, PALETTE.cyan, dark, { fontSize: 9, height: 17, padX: 5, mono: true });
        drawPill(ctx, lab.toScreen(rigX + dx + 0.85, 0).x, lab.toScreen(0, (ceilYW + yYokeW) * 0.5).y, `k₂=${st.k2}`, PALETTE.amber, dark, { fontSize: 9, height: 17, padX: 5, mono: true });
        drawPill(ctx, lab.toScreen(rigX - 1.05, 0).x, lab.toScreen(0, (yYokeW + yEqEndW) * 0.5).y, `k₃=${st.k3}`, PALETTE.violet, dark, { fontSize: 9, height: 17, padX: 5, mono: true });
      }
      drawSlottedMass(rigX, yEqEndW, 'brass', `${fmt(st.mass, 1)} kg`);

      // Right equivalent single-spring comparison rig
      lab.drawSpring(eqX, ceilYW, eqX, yEqEndW, 11, 0.36, PALETTE.emerald);
      drawBrassPin(ctx, pCeilR.x, pCeilR.y + 2, 5.2, 'emerald');
      drawPill(ctx, lab.toScreen(eqX, 0).x, lab.toScreen(0, ceilYW + 0.62).y, `Eşdeğer (k_eş=${fmt(s.kEq, 0)})`, PALETTE.emerald, dark, { fontSize: 9.6, height: 18, padX: 7 });
      drawPill(ctx, lab.toScreen(rigX, 0).x, lab.toScreen(0, ceilYW + 0.62).y, st.config === 'series' ? 'Seri Bağlantı' : st.config === 'parallel' ? 'Paralel Bağlantı' : 'Karışık (k₁∥k₂)+k₃', PALETTE.cyan, dark, { fontSize: 9.6, height: 18, padX: 7 });
      drawSlottedMass(eqX, yEqEndW, 'anodized', `${fmt(st.mass, 1)} kg`);

      // Dashed horizontal equilibrium datum lines (x = 0 and loaded x_eş) + Δx bracket
      const pY0 = lab.toScreen(0, y0W).y;
      const pY1 = lab.toScreen(0, yEqEndW).y;
      const railX = lab.toScreen(1.48, 0).x;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.36)' : 'rgba(71,85,105,0.32)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(lab.toScreen(-5.4, 0).x, pY0); ctx.lineTo(railX, pY0);
      ctx.strokeStyle = rgbaFromHex(PALETTE.emerald, 0.48);
      ctx.moveTo(lab.toScreen(-5.4, 0).x, pY1); ctx.lineTo(railX, pY1);
      ctx.stroke();
      ctx.restore();
      drawDimBracket(ctx, railX + 4, pY0, railX + 4, pY1, `Δx=${fmt(s.xEq * 100, 1)}cm`, PALETTE.emerald, dark, 0);

      // Right studio telemetry stack: twin digital meters + per-spring load sharing table
      const sideW = clamp(fw * 0.275, 180, 228);
      const sideX = fx + fw - sideW - 14;
      const halfW = (sideW - 8) * 0.5;
      drawDigitalMeter(ctx, sideX, fy + 16, halfW, 64, {
        title: 'EŞDEĞER k_eş',
        value: fmt(s.kEq, 1),
        unit: 'N/m',
        accent: PALETTE.emerald,
        dark,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX + halfW + 8, fy + 16, halfW, 64, {
        title: 'ENERJİ E_p',
        value: fmt(s.ep, 2),
        unit: 'J',
        accent: PALETTE.amber,
        dark,
        radius: 8
      });

      const cY = fy + 92;
      const items = st.config === 'mixed'
        ? [['k₁', s.f1, s.x1, PALETTE.cyan], ['k₂', s.f2, s.x2, PALETTE.amber], ['k₃', s.f3, s.x3, PALETTE.violet]]
        : [['k₁', s.f1, s.x1, PALETTE.cyan], ['k₂', s.f2, s.x2, PALETTE.amber]];
      drawCard(ctx, sideX, cY, sideW, 56 + items.length * 36, dark, { title: `Yay Başına Paylaşım (G = ${fmt(s.force, 1)} N)`, accent: PALETTE.cyan, radius: 10 });
      items.forEach(([nm, fi, xi, col], i) => {
        const ry = cY + 46 + i * 35;
        ctx.font = '700 10.2px "JetBrains Mono", monospace';
        ctx.fillStyle = toneColor(col, dark);
        ctx.textAlign = 'left';
        drawRichCtxText(ctx, nm, sideX + 12, ry);
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.fillText(`F=${fmt(fi, 1)}N`, sideX + 38, ry);
        ctx.textAlign = 'right';
        ctx.fillText(`x=${fmt(xi * 100, 1)}cm`, sideX + sideW - 12, ry);
        const bw = sideW - 24;
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.75)' : 'rgba(203,213,225,0.6)';
        rrect(ctx, sideX + 12, ry + 6, bw, 7, 3.5); ctx.fill();
        ctx.fillStyle = col;
        rrect(ctx, sideX + 12, ry + 6, Math.max(5, bw * clamp(fi / Math.max(0.1, s.force), 0, 1)), 7, 3.5); ctx.fill();
      });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      const ruleTxt = st.config === 'series'
        ? 'Seri bağlantı · Her yay için kuvveti ve uzamayı karşılaştır.'
        : st.config === 'parallel'
          ? 'Paralel bağlantı · Her yay için kuvveti ve uzamayı karşılaştır.'
          : 'Karışık bağlantı · Üç yayın uzamalarını karşılaştır.';
      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, `${ruleTxt} · Δx = ${fmt(s.xEq * 100, 1)} cm`, PALETTE.emerald, dark, { fontSize: 10.4, height: 24 });
      ctx.restore();
      const cfgList = ['series', 'parallel', 'mixed'];
      const cIdx = Math.max(0, cfgList.indexOf(st.config));
      lab.registerScrubHandle(
        'spr_mass',
        -2.2,
        -1.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mass;
          st.mass = clamp(Math.round((base - dyPx / 24) * 2) / 2, 0.5, 8);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => st.mass }
      );
      lab.registerScrubHandle(
        'spr_k1',
        -2.2,
        1.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.k1;
          st.k1 = clamp(Math.round((base + dxPx * 1.8) / 10) * 10, 50, 400);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Yay sabiti k₁', getValue: () => st.k1 }
      );
      lab.registerScrubHandle(
        'spr_cfg',
        2.4,
        2.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : cIdx;
          st.config = cfgList[clamp(Math.round(base + dxPx / 48), 0, cfgList.length - 1)];
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Bağlantı türü', getValue: () => cIdx }
      );
    }
  },

  /* =========================================================================
   * 3. FİZ.12.2.6-zengin — Elektrikli ve Benzinli Araç Verimliliği (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.12.2.6-zengin',
    outcomeCode: 'FİZ.12.2.6',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 12.2 Enerji — ★ Fen Lisesi Zenginleştirme: Elektrikli ve içten yanmalı araçların enerji verimliliği',
    grade: 12,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Elektrikli ve Benzinli Araç Enerji Verimliliği',
    formula: 'η = (E_faydalı / E_girdi) × 100  |  1 L benzin ≈ 8,9 kWh',
    skill: 'FBAB12 • Enerji Akışı (Sankey) ve Sürdürülebilir Verim Karşılaştırması',
    outcome: 'Aynı miktarda depolanmış enerji (kWh) ile elektrikli araç ve içten yanmalı benzinli aracın ısıl, rölanti ve aktarma kayıplarını Sankey akış diyagramıyla karşılaştırır; rejeneratif frenlemenin katkısını analiz eder.',
    context: 'TYMM 12.2 yıldızlı zenginleştirme kapsamında, aynı şasi enerji ihtiyacına sahip bir elektrikli araç ile benzinli aracın şehir içi, karma ve otoyol koşullarındaki depodan/bataryadan tekere verimleri incelenir.',
    guide: [
      'Önce "Şehir İçi" sürüşü seç: benzinli araçta rölanti ve atık ısı kayıplarıyla verim %14’e kadar düşerken elektrikli araç rejeneratif frenleme sayesinde %75–80 bandında kalır.',
      'Rejeneratif frenleme sürgüsünü %0’dan %30’a kaydırarak yeşil geri kazanım halkasının elektrikli aracın menzilini özellikle şehir içinde nasıl uzattığını incele.',
      '"Otoyol" moduna geçtiğinde benzinli aracın rölanti kaybı azaldığı için veriminin yükseldiğini, ancak yine de elektrik motorunun çok gerisinde kaldığını karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Rejeneratif frenleme şehir içinde mi yoksa sabit hızlı otoyolda mı daha fazla enerji geri kazandırır?',
      'Gözle: Üç sürüş profilinde benzinli araçtaki en büyük iki kayıp kalemini (egzoz ve soğutma ısısı) oku.',
      'Açıkla: İçten yanmalı motorların veriminin neden termodinamik olarak sınırlı olduğunu elektrik motoruyla karşılaştırarak tartış.'
    ],
    misconception: 'Benzinli araçlarda yakıt enerjisinin çoğunun sürtünmeye harcandığı düşünülür. Aslında enerjinin yaklaşık %60’ı doğrudan egzoz ve soğutma sistemi üzerinden atık ısı olarak çevreye kaybedilir.',
    boundary: 'Gösterilen değerler temsili depodan/bataryadan tekere (tank-to-wheel) ortalamalarıdır; yakıt üretimi ve elektrik santrali verimi (well-to-tank) kapsam dışıdır.',
    legend: [
      { color: PALETTE.emerald, label: 'Tekerleğe Faydalı İş' },
      { color: PALETTE.cyan, label: 'Rejeneratif Geri Kazanım' },
      { color: PALETTE.red, label: 'Isıl / Egzoz Kayıpları' },
      { color: PALETTE.amber, label: 'Rölanti / Aktarma Kaybı' }
    ],
    controls: [
      {
        id: 'driveMode',
        label: 'Sürüş Profili',
        type: 'select',
        default: 'city',
        options: [
          { value: 'city', label: 'Şehir İçi (Dur-Kalk)' },
          { value: 'mixed', label: 'Karma Parkur' },
          { value: 'highway', label: 'Otoyol (Sabit Hız)' }
        ]
      },
      { id: 'energyIn', label: 'Depo / Batarya Enerjisi', min: 10, max: 100, step: 5, default: 50, unit: 'kWh' },
      { id: 'regenPct', label: 'Rejeneratif Fren Payı', min: 0, max: 30, step: 2, default: 18, unit: '%' }
    ],
    presets: [
      { label: 'Şehir İçi · Rejen Aktif', values: { driveMode: 'city', energyIn: 50, regenPct: 20 } },
      { label: 'Karma · 60 kWh Karşılaştırma', values: { driveMode: 'mixed', energyIn: 60, regenPct: 16 } },
      { label: 'Otoyol · Uzun Yol', values: { driveMode: 'highway', energyIn: 70, regenPct: 14 } },
      { label: 'Rejen Kapalı', values: { driveMode: 'city', energyIn: 50, regenPct: 0 } }
    ],
    probe: {
      question: '50 kWh girdi enerjisini %78 verimle tekerleğe aktaran bir elektrikli araç, aynı enerjiyi %20 verimle aktaran bir benzinli araca göre kaç kWh daha fazla faydalı mekanik iş üretir?',
      options: ['19 kWh', '29 kWh', '39 kWh', '58 kWh'],
      correct: 1,
      explanation: 'Elektrikli araç 50 × 0,78 = 39 kWh, benzinli araç 50 × 0,20 = 10 kWh faydalı iş üretir. Fark 39 − 10 = 29 kWh’tir.'
    },
    init(st) {
      st.t = 0;
      st.phase = 0;
      st.icePhase = 0;
      st.tripKm = 0;
      st.evSoc = 1;
      st.iceFuel = 1;
      st.finished = false;
    },
    onControlChange(st, id) {
      if (id !== 'scrub') this.init(st);
    },
    update(st, dt) {
      const { evRangeKm, iceRangeKm } = solveVehicleEff(st.driveMode, st.energyIn, st.regenPct);
      const maxRange = Math.max(evRangeKm, iceRangeKm);
      const rate = maxRange / 14;
      st.tripKm = Math.min(maxRange, st.tripKm + rate * Math.max(0, dt));
      st.phase = Math.min(st.tripKm, evRangeKm) / rate;
      st.icePhase = Math.min(st.tripKm, iceRangeKm) / rate;
      st.evSoc = Math.max(0, 1 - st.tripKm / evRangeKm);
      st.iceFuel = Math.max(0, 1 - st.tripKm / iceRangeKm);
      st.finished = st.tripKm >= maxRange;
    },
    measure(st) {
      const s = solveVehicleEff(st.driveMode, st.energyIn, st.regenPct);
      const fnEv = (e) => solveVehicleEff(st.driveMode, e, st.regenPct).evUseful;
      const fnIce = (e) => solveVehicleEff(st.driveMode, e, st.regenPct).iceUseful;
      const b = sampleBounds(fnEv, 10, 100, [0, s.evUseful, s.iceUseful]);
      return {
        metrics: [
          { label: 'EV Verimi (η_EV)', value: `%${fmt(s.evNetPct, 0)}`, unit: '' },
          { label: 'Benzinli Verimi', value: `%${fmt(s.iceNetPct, 0)}`, unit: '' },
          { label: 'EV Menzil', value: fmt(s.evRangeKm, 0), unit: 'km' },
          { label: 'Benzinli Menzil', value: fmt(s.iceRangeKm, 0), unit: 'km' }
        ],
        headers: ['Profil', 'Girdi (kWh)', 'EV Faydalı', 'Benzinli Faydalı', 'EV / ICE Menzil (km)'],
        row: [s.p.name, fmt(st.energyIn, 0), `${fmt(s.evUseful, 1)} kWh`, `${fmt(s.iceUseful, 1)} kWh`, `${fmt(s.evRangeKm, 0)} / ${fmt(s.iceRangeKm, 0)}`],
        plot: {
          title: 'Faydalı Tekerlek İşi – Girdi Enerjisi',
          xLabel: 'Girdi Enerjisi E_in (kWh)',
          yLabel: 'Faydalı İş (kWh)',
          xMin: 10,
          xMax: 100,
          yMin: 0,
          yMax: Math.max(20, b.yMax),
          color: PALETTE.emerald,
          curveFn: fnEv,
          secondaryFn: fnIce,
          point: { x: st.energyIn, y: s.evUseful }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveVehicleEff(st.driveMode, st.energyIn, st.regenPct);
      const lanePhase = isEv => (isEv ? st.phase : st.icePhase) || 0;

      const frame = lab.drawScienceFrame(-7.15, 3.85, 7.15, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#060c1a' : '#f1f5f9',
        dark ? '#0c1425' : '#f8fafc',
        dark ? '#040812' : '#e2e8f0',
        0.58
      );

      // Header context strip
      const narrowEv = fw < 620;
      if (narrowEv) {
        drawPill(ctx, fx + 10, fy + 20, `${s.p.name} · ${fmt(st.energyIn, 0)} kWh`, PALETTE.cyan, dark, { align: 'left', fontSize: 9.2, height: 20, dot: true });
        drawPill(ctx, fx + fw - 10, fy + 20, `EV ${fmt(s.ratio, 1)}×`, PALETTE.emerald, dark, { align: 'right', fontSize: 9.2, height: 20 });
      } else {
        drawPill(ctx, fx + 16, fy + 22, `Parkur: ${s.p.name}  ·  Giriş Enerjisi: ${fmt(st.energyIn, 0)} kWh (≈ ${fmt(s.gasolineL, 1)} L benzin eşdeğeri)`, PALETTE.cyan, dark, { align: 'left', fontSize: 10.3, height: 22, dot: true });
        drawPill(ctx, fx + fw - 16, fy + 22, `EV Avantajı: ${fmt(s.ratio, 2)}× daha verimli`, PALETTE.emerald, dark, { align: 'right', fontSize: 10.3, height: 22 });
      }

      const laneX = fx + 16;
      const laneW = fw - 32;
      const laneH = (fh - 66) * 0.475;
      const evY = fy + 44;
      const iceY = evY + laneH + 12;

      const drawCarBadge = (bx, by, isEv) => {
        // Both wheel contact lines sit on the examination bed. Leave
        // space below it for the energy chart and above it for the roof.
        const roadY=by+29;
        const drawn = drawSimSprite(ctx, isEv ? 'ev_car' : 'sedan', bx + 48, roadY, 96, {
          maxH: 42,
          anchorY: 'bottom',
          shadow: true,
          shadowBlur: 5,
          shadowOffsetY: 2
        });
        studioArt.metal(ctx,bx-1,roadY,98,5);
        if(drawn)studioArt.alloys(ctx,isEv?'ev_car':'sedan',bx+48,roadY,drawn.w,lanePhase(isEv)*34);
        if (!drawn) {
          lab.drawCarPx(bx + 48, roadY, 68, 30, {
            view: 'side',
            color: isEv ? '#0284c7' : '#d97706',
            powertrain: isEv ? 'ev' : 'ice',
            exhaustActive: st.iceFuel > 0,
            exhaustPhase: lanePhase(isEv),
            wheelAngle: lanePhase(isEv) * 3.5
          });
        }
      };

      const drawSankeyLane = (y, isEv, title, accent, segments, netPct, usefulKwh, rangeKm, regenGain) => {
        drawCard(ctx, laneX, y, laneW, laneH, dark, { radius: 11, accent });
        studioArt.pool(ctx,laneX+61,y+32,53,23,accent,.24);
        drawCarBadge(laneX + 14, y + 10, isEv);
        ctx.font = '700 12.2px "Outfit", sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(title, laneX + 118, y + 25);

        const meterW = clamp(laneW * 0.22, 132, 168);
        const barX = laneX + 16;
        const barW = laneW - meterW - 44;
        const barY = y + 46;
        const barH = clamp(laneH * 0.34, 34, 48);

        // Beveled segmented gradient Sankey flow bar
        const total = segments.reduce((a, b) => a + b.pct, 0) || 100;
        ctx.save();
        rrect(ctx, barX, barY, barW, barH, 8);
        ctx.clip();
        let cx = barX;
        for (const seg of segments) {
          const sw = (seg.pct / total) * barW;
          if (sw < 0.8) continue;
          const sg = ctx.createLinearGradient(0, barY, 0, barY + barH);
          sg.addColorStop(0, mixHex(seg.color, [255, 255, 255], 0.22));
          sg.addColorStop(0.55, seg.color);
          sg.addColorStop(1, mixHex(seg.color, [15, 23, 42], 0.34));
          ctx.fillStyle = sg;
          ctx.fillRect(cx, barY, sw + 0.6, barH);
          // Animated chevrons marching across the useful mechanical drive segment
          if (seg.useful && sw > 30) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = 2;
            const step = 22;
            const off = (lanePhase(isEv) * 36) % step;
            for (let kx = cx + off - step; kx < cx + sw; kx += step) {
              ctx.beginPath();
              ctx.moveTo(kx, barY + 8);
              ctx.lineTo(kx + 8, barY + barH * 0.5);
              ctx.lineTo(kx, barY + barH - 8);
              ctx.stroke();
            }
          }
          if (sw > 38) {
            ctx.font = '700 9.6px "JetBrains Mono", monospace';
            ctx.fillStyle = (seg.color === '#f59e0b' || seg.color === '#fbbf24') ? '#0f172a' : '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText(`%${fmt(seg.pct, 0)}`, cx + sw * 0.5, barY + barH * 0.5 + 3.5);
          }
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx + sw, barY); ctx.lineTo(cx + sw, barY + barH); ctx.stroke();
          cx += sw;
        }
        // Glossy top specular strip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.fillRect(barX, barY, barW, barH * 0.34);
        ctx.restore();
        ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.25)' : 'rgba(51, 65, 85, 0.25)';
        ctx.lineWidth = 1.1;
        rrect(ctx, barX, barY, barW, barH, 8);
        ctx.stroke();

        // Compact legend swatches neatly aligned underneath bar
        let lx = barX;
        const ly = barY + barH + 17;
        ctx.font = '600 9.2px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        for (const seg of segments) {
          if (seg.pct < 0.6) continue;
          const txt = `${seg.label} %${fmt(seg.pct, 0)}`;
          const tw = ctx.measureText(txt).width + 18;
          if (lx + tw > barX + barW + 10) break;
          ctx.fillStyle = seg.color;
          rrect(ctx, lx, ly - 7.5, 8, 8, 2); ctx.fill();
          ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
          ctx.fillText(txt, lx + 11, ly);
          lx += tw;
        }

        // Glowing cyan regenerative braking feedback ribbon for EV
        if (isEv && regenGain > 0.4) {
          const regenCompact = barW < 430;
          const regenTxt = regenCompact
            ? `↺ Rejen: +%${fmt(regenGain, 1)}`
            : `↺ Rejeneratif Fren Geri Kazanımı: +%${fmt(regenGain, 1)}`;
          drawPill(ctx, barX + barW, y + 22, regenTxt, PALETTE.cyan, dark, {
            align: 'right',
            fontSize: regenCompact ? 8.2 : 9.4,
            height: regenCompact ? 17 : 19,
            padX: regenCompact ? 6 : 7,
            maxWidth: Math.max(84, barW - 190)
          });
        }

        // Right recessed digital efficiency readout tile
        drawDigitalMeter(ctx, laneX + laneW - meterW - 14, y + (laneH - 78) * 0.5, meterW, 78, {
          title: isEv ? 'EV NET VERİM' : 'İÇTEN YANMALI',
          value: `%${fmt(netPct, 0)}`,
          unit: '',
          sub: `${fmt(usefulKwh, 1)} kWh · ≈ ${fmt(rangeKm, 0)} km`,
          accent,
          dark,
          radius: 9
        });
      };

      drawSankeyLane(
        evY, true, 'Elektrikli Araç (EV)', PALETTE.emerald,
        [
          { label: 'Tekere İletilen', pct: s.evNetPct, color: '#10b981', useful: true },
          { label: 'Motor', pct: s.evMotLoss, color: '#38bdf8' },
          { label: 'Batarya', pct: s.evBatLoss, color: '#6366f1' },
          { label: 'İnvertör', pct: s.evInvLoss, color: '#8b5cf6' },
          { label: 'Fren', pct: s.evBrakeLoss, color: '#f59e0b' },
          { label: 'Yardımcı', pct: s.evAuxLoss, color: '#64748b' }
        ],
        s.evNetPct, s.evUseful, s.evRangeKm, s.regenGain
      );

      drawSankeyLane(
        iceY, false, 'Benzinli Araç (ICE)', PALETTE.orange,
        [
          { label: 'Tekere İletilen', pct: s.iceNetPct, color: '#f59e0b', useful: true },
          { label: 'Egzoz Isısı', pct: s.iceExhaust, color: '#ef4444' },
          { label: 'Soğutma', pct: s.iceCool, color: '#f97316' },
          { label: 'Rölanti', pct: s.iceIdle, color: '#a855f7' },
          { label: 'Aktarma', pct: s.iceDrive, color: '#64748b' },
          { label: 'Yard.', pct: s.iceAux, color: '#475569' }
        ],
        s.iceNetPct, s.iceUseful, s.iceRangeKm, 0
      );

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, `Aynı ${fmt(st.energyIn, 0)} kWh ile: EV ≈ ${fmt(s.evRangeKm, 0)} km (%${fmt(s.evNetPct, 0)})  vs  Benzinli ≈ ${fmt(s.iceRangeKm, 0)} km (%${fmt(s.iceNetPct, 0)})`, PALETTE.emerald, dark, { fontSize: 10.5, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'ev_energy',
        -3.0,
        0.4,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.energyIn;
          st.energyIn = clamp(Math.round((base + dxPx * 0.5) / 5) * 5, 10, 100);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Giriş enerjisi (kWh)', getValue: () => st.energyIn }
      );
      lab.registerScrubHandle(
        'ev_regen',
        2.2,
        0.4,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.regenPct;
          st.regenPct = clamp(Math.round((base + dxPx * 0.18) / 2) * 2, 0, 30);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Rejenerasyon %', getValue: () => st.regenPct }
      );
    }
  },

  /* =========================================================================
   * 4. FİZ.12.3.5-zengin — Işık Polarizasyonu ve Malus Yasası (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.12.3.5-zengin',
    outcomeCode: 'FİZ.12.3.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 12.3 Dalgalar — ★ Fen Lisesi Zenginleştirme: Işıkta polarizasyon (kutuplanma) ve Malus yasası',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Elektromanyetik Dalgaların Polarizasyonu',
    formula: 'I₁ = ½I₀  |  I = I₁·cos²θ  |  3 Filtre: I₃ = ½I₀·cos²θ₂·cos²(θ₃ − θ₂)',
    skill: 'FBAB10 • Enine Elektromanyetik Dalga Kutuplanması ve Şiddet Hesabı',
    outcome: 'Polarizasyon olayının ışığın enine dalga doğasını kanıtladığını kavrar; ardışık kutuplayıcı filtrelerden geçen ışık şiddetini Malus yasasıyla hesaplar ve üç polarizör paradoksunu açıklar.',
    context: 'TYMM 12.3 yıldızlı zenginleştirme kapsamında, polarize olmamış ışıktan başlayarak P₁ (0°), isteğe bağlı orta filtre P₂ (θ₂) ve analizör P₃ (θ₃) geçişi LCD ekranlar ile polaroid güneş gözlükleri bağlamında incelenir.',
    guide: [
      'Önce "2 Filtre" modunda analizör açısı θ₃’ü 90° yap: dik (çapraz) iki filtreden geçen ışık şiddetinin sıfıra düştüğünü gözle.',
      'Şimdi θ₃ = 90° sabitken orta filtre P₂’yi açıp θ₂ = 45° getir: araya bir filtre daha eklemene rağmen ışığın I₀/8 (%12,5) şiddetinde geçmeye başladığını (üç polarizör paradoksu) gör!',
      'Her polarizör yalnızca elektrik alan vektörünün kendi geçirme eksenindeki bileşenini (E·cosθ) geçirir; şiddet genliğin karesiyle orantılı olduğundan cos²θ faktörü ortaya çıkar.'
    ],
    steps: [
      'Tahmin Et: İki çapraz polarizör (0° ve 90°) arasına 0° veya 90° açılı bir üçüncü filtre konursa ışık geçer mi? Peki 45° konursa?',
      'Gözle: Analizör açısını 0°–180° arasında tarayarak fotodiyot göstergesini ve Malus eğrisini izle.',
      'Açıkla: Ses dalgaları havada neden polarize edilemezken ışık dalgaları polarize edilebilir?'
    ],
    misconception: 'Araya ekstra bir optik filtre koymanın çıkan ışığı daima azaltacağı düşünülür. Oysa 0° ve 90° çapraz filtreler arasına 45°’lik bir ara polarizör yerleştirildiğinde elektrik alan ekseni kademeli döndürüldüğü için ışık şiddeti 0’dan I₀/8’e yükselir.',
    boundary: 'İdeal soğurmasız polarizörler varsayılmıştır; gerçek polaroid filmlerde küçük yüzey yansımaları ve ek soğurma görülür.',
    legend: [
      { color: PALETTE.amber, label: 'Polarize Olmamış Işık (I₀)' },
      { color: PALETTE.cyan, label: 'P₁ / P₂ Sonrası Dalga' },
      { color: PALETTE.emerald, label: 'Çıkan Dalga (I₃)' }
    ],
    controls: [
      { id: 'i0', label: 'Kaynak Şiddeti', min: 20, max: 200, step: 10, default: 100, unit: 'W/m²' },
      {
        id: 'useMid',
        label: 'Orta Polarizör',
        type: 'select',
        default: 'on',
        options: [
          { value: 'off', label: 'Kapalı (2 Filtre)' },
          { value: 'on', label: 'Açık (3 Filtre · Paradoks)' }
        ]
      },
      { id: 'ang2', label: 'Orta Filtre Açısı', min: 0, max: 180, step: 5, default: 45, unit: '°' },
      { id: 'ang3', label: 'Analizör Açısı', min: 0, max: 180, step: 5, default: 90, unit: '°' }
    ],
    presets: [
      { label: 'Üç Polarizör Paradoksu', values: { i0: 100, useMid: 'on', ang2: 45, ang3: 90 } },
      { label: 'Çapraz Filtre', values: { i0: 100, useMid: 'off', ang2: 45, ang3: 90 } },
      { label: 'Paralel Filtreler', values: { i0: 100, useMid: 'off', ang2: 0, ang3: 0 } },
      { label: 'Malus 60°', values: { i0: 160, useMid: 'off', ang2: 0, ang3: 60 } }
    ],
    probe: {
      question: 'Şiddeti I₀ = 160 W/m² olan polarize olmamış ışık, geçirme eksenleri 0°, 45° ve 90° olan üç ideal polarizörden sırasıyla geçerse çıkış şiddeti I₃ kaç W/m² olur?',
      options: ['0 W/m²', '10 W/m²', '20 W/m²', '40 W/m²'],
      correct: 2,
      explanation: 'I₁ = 160 / 2 = 80 W/m², I₂ = 80·cos²(45°) = 40 W/m², I₃ = 40·cos²(90° − 45°) = 20 W/m² (= I₀ / 8).'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase += dt; },
    measure(st) {
      const s = solveMalus(st.i0, st.useMid, st.ang2, st.ang3);
      const fn = (a3) => solveMalus(st.i0, st.useMid, st.ang2, a3).i3;
      const b = sampleBounds(fn, 0, 180, [0, st.i0 * 0.55]);
      return {
        metrics: [
          { label: 'Çıkış Şiddeti (I₃)', value: fmt(s.i3, 2), unit: 'W/m²' },
          { label: 'P₁ Sonrası (I₁)', value: fmt(s.i1, 1), unit: 'W/m²' },
          { label: 'P₂ Sonrası (I₂)', value: fmt(s.i2, 1), unit: 'W/m²' },
          { label: 'Geçirgenlik', value: `%${fmt(s.transPct, 1)}`, unit: '' }
        ],
        headers: ['Mod', 'I₀', 'θ₂ (°)', 'θ₃ (°)', 'I₃ (W/m²)', 'I₃/I₀ (%)'],
        row: [s.hasMid ? '3 Filtre' : '2 Filtre', fmt(st.i0, 0), s.hasMid ? fmt(st.ang2, 0) : '—', fmt(st.ang3, 0), fmt(s.i3, 2), fmt(s.transPct, 1)],
        plot: {
          title: 'Çıkış Şiddeti – Analizör Açısı',
          xLabel: 'Analizör Açısı θ₃ (°)',
          yLabel: 'Şiddet I₃ (W/m²)',
          xMin: 0,
          xMax: 180,
          yMin: 0,
          yMax: Math.max(12, b.yMax),
          color: PALETTE.emerald,
          curveFn: fn,
          point: { x: st.ang3, y: s.i3 }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.6, '', 8.6);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveMalus(st.i0, st.useMid, st.ang2, st.ang3);
      const phase = Number(st.phase) || 0;

      const frame = lab.drawScienceFrame(-7.35, 3.85, 7.35, -3.32, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#040915' : '#f1f5f9',
        dark ? '#0a1224' : '#f8fafc',
        dark ? '#020612' : '#e2e8f0',
        0.58
      );

      // Grounded steel optical bench & extruded rail with millimeter markings
      lab.drawLabBench(-1.72, -7.4, 7.4, { material: 'steel', thickness: 0.4 });
      const railL = fx + 24;
      const railR = fx + fw - 24;
      const railY = lab.toScreen(0, -1.32).y;
      drawOpticalRail(ctx, railL, railR, railY, 17, dark, 44);

      const axisY = lab.toScreen(0, 0.72).y;
      const xSrc = fx + 84;
      const xP1 = fx + fw * 0.27;
      const xP2 = fx + fw * 0.48;
      const xP3 = fx + fw * 0.69;
      const xDet = fx + fw - 134;

      // Optical propagation centerline
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(51,65,85,0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(xSrc, axisY); ctx.lineTo(xDet, axisY); ctx.stroke();
      ctx.restore();

      // Glowing transverse EM wave ribbon segment helper
      const drawWaveSeg = (x1, x2, intensity, angDeg, unpolarized, color) => {
        const ratio = st.i0 > 0 ? clamp(intensity / st.i0, 0, 1) : 0;
        const amp = Math.sqrt(ratio) * 40;
        if (amp < 1.2) return;
        const drawPlane = (scaleY, scaleSkew, col, alpha) => {
          const aY = amp * scaleY;
          ctx.save();
          ctx.fillStyle = rgbaFromHex(col, alpha * (dark ? 0.20 : 0.14));
          ctx.beginPath();
          ctx.moveTo(x1, axisY);
          for (let i = 0; i <= 48; i++) {
            const u = i / 48;
            const x = x1 + u * (x2 - x1);
            const wv = Math.sin(u * Math.PI * 5 - phase * 4.4);
            ctx.lineTo(x + wv * amp * scaleSkew, axisY - wv * aY);
          }
          ctx.lineTo(x2, axisY);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = rgbaFromHex(col, alpha * 0.36);
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const u = i / 48;
            const x = x1 + u * (x2 - x1);
            const wv = Math.sin(u * Math.PI * 5 - phase * 4.4);
            const px = x + wv * amp * scaleSkew;
            const py = axisY - wv * aY;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.strokeStyle = rgbaFromHex(toneColor(col, dark), alpha);
          ctx.lineWidth = 2.1;
          ctx.stroke();
          ctx.restore();
        };
        if (unpolarized) {
          drawPlane(0.95, 0, '#fbbf24', 0.9);
          drawPlane(0.28, 0.36, '#38bdf8', 0.65);
        } else {
          const ar = angDeg * DEG;
          const vComp = Math.cos(ar);
          const hComp = Math.sin(ar);
          drawPlane(vComp * 0.92 + hComp * 0.14, hComp * 0.30, color, clamp(0.32 + ratio * 0.68, 0.3, 1));
        }
      };

      drawWaveSeg(xSrc + 22, xP1, st.i0, 0, true, '#fbbf24');
      if (s.hasMid) {
        drawWaveSeg(xP1, xP2, s.i1, 0, false, '#38bdf8');
        drawWaveSeg(xP2, xP3, s.i2, st.ang2, false, '#a78bfa');
      } else {
        drawWaveSeg(xP1, xP3, s.i1, 0, false, '#38bdf8');
      }
      drawWaveSeg(xP3, xDet, s.i3, st.ang3, false, '#34d399');

      // Finned brushed-aluminum collimated studio lamp housing on left
      drawMetalRect(ctx, xSrc - 30, railY - 6, 36, 15, { tone: 'anodized', radius: 3 });
      drawMetalRect(ctx, xSrc - 16, axisY + 24, 8, Math.max(8, railY - (axisY + 24) - 5), { tone: 'steel', dir: 'h', radius: 1.5 });
      drawMetalRect(ctx, xSrc - 48, axisY - 26, 62, 52, { tone: 'aluminum', radius: 7, bevel: true, shadow: 5 });
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 2;
      for (let fxL = xSrc - 40; fxL <= xSrc - 18; fxL += 6) {
        ctx.beginPath(); ctx.moveTo(fxL, axisY - 22); ctx.lineTo(fxL, axisY + 22); ctx.stroke();
      }
      drawStatusLED(ctx, xSrc - 38, axisY - 17, 3.2, '#22c55e', true, true);
      // Glowing condenser lens face
      const lG = ctx.createRadialGradient(xSrc + 18, axisY, 2, xSrc + 18, axisY, 28);
      lG.addColorStop(0, '#ffffff');
      lG.addColorStop(0.5, '#fde047');
      lG.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lG;
      ctx.beginPath(); ctx.ellipse(xSrc + 18, axisY, 16, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 9.6px "JetBrains Mono", monospace';
      ctx.fillStyle = toneColor(PALETTE.amber, dark);
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `I₀ = ${fmt(st.i0, 0)}`, xSrc - 16, axisY - 34);

      // Perspective rotary anodized Polaroid analyzer discs + face-on vernier angle dials underneath
      const drawPolarizer = (px, label, angDeg, color, active, intensityAfter) => {
        const rx = 20, ry = 58;
        ctx.save();
        if (!active) ctx.globalAlpha = 0.25;
        // Rail carrier rider
        drawMetalRect(ctx, px - 3.5, axisY + ry + 3, 7, Math.max(6, railY - (axisY + ry + 3) - 5), { tone: 'steel', dir: 'h', radius: 1.5 });
        drawMetalRect(ctx, px - 16, railY - 6, 32, 15, { tone: 'anodized', radius: 3, bevel: true });
        drawBrassPin(ctx, px, railY + 1.5, 3.6, 'brass');

        // Outer rotary metallic bezel + brass thumb tab
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = active ? toneColor(color, dark) : '#64748b';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(px, axisY, rx + 4, ry + 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Tinted translucent Polaroid film clipped with parallel transmission slit lines
        ctx.save();
        ctx.beginPath(); ctx.ellipse(px, axisY, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
        const pg = ctx.createLinearGradient(px - rx, axisY - ry, px + rx, axisY + ry);
        pg.addColorStop(0, rgbaFromHex(color, 0.36));
        pg.addColorStop(0.5, rgbaFromHex('#0f172a', 0.45));
        pg.addColorStop(1, rgbaFromHex(color, 0.24));
        ctx.fillStyle = pg;
        ctx.fillRect(px - rx, axisY - ry, rx * 2, ry * 2);
        const ar = angDeg * DEG;
        const dx = Math.sin(ar) * 14, dy = -Math.cos(ar) * 46;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
        ctx.lineWidth = 1.1;
        for (let sOff = -3; sOff <= 3; sOff++) {
          ctx.beginPath();
          ctx.moveTo(px + sOff * 5 - dx, axisY - dy);
          ctx.lineTo(px + sOff * 5 + dx, axisY + dy);
          ctx.stroke();
        }
        ctx.restore();

        // Top badge & below-rail machined face-on vernier angle dial (always readable)
        ctx.globalAlpha = 1;
        drawPill(ctx, px, axisY - ry - 18, active ? `${label} · ${fmt(angDeg, 0)}°` : `${label} · Çıkarıldı`, active ? color : (dark ? '#94a3b8' : '#475569'), dark, { fontSize: 9.8, height: 19, padX: 7, mono: true });
        if (!active) ctx.globalAlpha = 0.38;
        const dR = 23;
        const dY = railY + 46;
        ctx.fillStyle = dark ? '#0b1220' : '#ffffff';
        ctx.strokeStyle = toneColor(color, dark);
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(px, dY, dR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let t = 0; t < 12; t++) {
          const tr = (t * 30) * DEG;
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.32)';
          ctx.lineWidth = t % 3 === 0 ? 1.3 : 0.8;
          ctx.beginPath();
          ctx.moveTo(px + Math.cos(tr) * (dR - 4), dY + Math.sin(tr) * (dR - 4));
          ctx.lineTo(px + Math.cos(tr) * dR, dY + Math.sin(tr) * dR);
          ctx.stroke();
        }
        const axD = Math.sin(ar) * (dR - 4), ayD = -Math.cos(ar) * (dR - 4);
        ctx.strokeStyle = toneColor(color, dark);
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(px - axD, dY - ayD); ctx.lineTo(px + axD, dY + ayD); ctx.stroke();
        drawBrassPin(ctx, px, dY, 2.5, 'brass');
        ctx.globalAlpha = 1;
        if (active) {
          ctx.font = '700 9.4px "JetBrains Mono", monospace';
          ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
          ctx.textAlign = 'center';
          ctx.fillText(`I=${fmt(intensityAfter, 1)}`, px, dY + dR + 14);
        } else {
          ctx.font = '700 9.2px "Outfit", sans-serif';
          ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
          ctx.textAlign = 'center';
          ctx.fillText('Çıkarıldı', px, dY + dR + 14);
        }
        ctx.restore();
      };

      drawPolarizer(xP1, 'P₁', 0, PALETTE.cyan, true, s.i1);
      drawPolarizer(xP2, 'P₂', st.ang2, PALETTE.violet, s.hasMid, s.i2);
      drawPolarizer(xP3, 'P₃', st.ang3, PALETTE.emerald, true, s.i3);

      // Armored photodiode detector head synced to transmitted intensity I₃ + LCD readout
      const detFrac = st.i0 > 0 ? clamp(s.i3 / (st.i0 * 0.5), 0, 1) : 0;
      drawMetalRect(ctx, xDet + 20, railY - 6, 36, 15, { tone: 'anodized', radius: 3 });
      drawMetalRect(ctx, xDet + 34, axisY + 26, 8, Math.max(8, railY - (axisY + 26) - 5), { tone: 'steel', dir: 'h', radius: 1.5 });
      drawMetalRect(ctx, xDet, axisY - 28, 76, 56, { tone: 'dark', radius: 8, rivets: true, bevel: true, shadow: 5 });
      ctx.fillStyle = rgbaFromHex('#34d399', 0.14 + detFrac * 0.86);
      ctx.beginPath(); ctx.ellipse(xDet + 4, axisY, 7, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      drawDigitalMeter(ctx, xDet - 16, railY + 22, 118, 62, {
        title: 'DEDEKTÖR I₃',
        value: fmt(s.i3, 1),
        unit: 'W/m²',
        sub: `Geçirgenlik %${fmt(s.transPct, 1)}`,
        accent: PALETTE.emerald,
        dark,
        ledOn: s.i3 > 0.5,
        radius: 8
      });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      const paradox = s.hasMid && st.ang3 === 90 && s.i3 > 1
        ? ' · 3 Filtre Paradoksu: Çapraz kutuplu düzenekten ışık geçti!'
        : (!s.hasMid && st.ang3 === 90 ? ' · Çapraz Kutuplu (90°): Tam Kararma!' : '');
      drawPill(ctx, lab.toScreen(0, -3.78).x, lab.toScreen(0, -3.78).y, `Işık şiddeti ${fmt(s.i3, 1)} W/m² (%${fmt(s.transPct, 1)})${paradox}`, s.i3 > 1 ? PALETTE.emerald : PALETTE.red, dark, { fontSize: 10.4, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'pol_i0',
        -5.2,
        0.3,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.i0;
          st.i0 = clamp(Math.round((base - dyPx) / 10) * 10, 20, 200);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Giriş şiddeti I₀', getValue: () => st.i0 }
      );
      if (st.useMid === 'on') {
        lab.registerScrubHandle(
          'pol_ang2',
          0,
          0.3,
          (_dxPx, dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : st.ang2;
            st.ang2 = clamp(Math.round((base - dyPx * 0.9) / 5) * 5, 0, 180);
            this?.onControlChange?.(st);
            st.syncUI?.();
          },
          { radius: 22, color: PALETTE.cyan, axis: 'y', hint: '↕ 2. polarizör açısı', getValue: () => st.ang2 }
        );
      }
      lab.registerScrubHandle(
        'pol_ang3',
        3.2,
        0.3,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.ang3;
          st.ang3 = clamp(Math.round((base - dyPx * 0.9) / 5) * 5, 0, 180);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'y', hint: '↕ 3. polarizör açısı', getValue: () => st.ang3 }
      );
    }
  },

  /* =========================================================================
   * 5. FİZ.12.4.4-zengin — NPN Transistör: Anahtarlama ve Akım Yükseltme
   * ========================================================================= */
  {
    code: 'FİZ.12.4.4-zengin',
    outcomeCode: 'FİZ.12.4.4',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 12.4 Madde ve Doğası — Zenginleştirme: Transistörlerin anahtarlama ve yükseltme çalışma bölgeleri',
    grade: 12,
    theme: 'Madde ve Doğası',
    mode: '2d',
    supports3D: false,
    title: 'Transistörde Anahtarlama ve Yükseltme',
    formula: 'I_C = β·I_B (Aktif)  |  I_E = I_B + I_C  |  V_CE = V_CC − I_C·R_C',
    skill: 'FBAB12 • Yarı İletken Kesim, Aktif ve Doyum Bölgelerini Ayırt Etme',
    outcome: 'Ortak emiterli bir NPN transistörde baz geriliminin (V_BB) kontrolüyle kesim (açık anahtar), aktif (akım yükselteç) ve doyum (kapalı anahtar) çalışma bölgelerini analiz eder.',
    context: 'TYMM 12.4 zenginleştirme kapsamında, mikroişlemcilerden ses yükselteçlerine kadar modern elektroniğin yapı taşı olan NPN transistörde mikroamperlik baz akımının miliamperlik yük akımını nasıl yönettiği incelenir.',
    guide: [
      'V_BB’yi 0,7 V’un altına (ör. 0,4 V) indir: baz–emiter eklemi iletime geçemediği için I_B = 0, I_C = 0 olur ve lamba tamamen söner (Kesim / OFF).',
      'V_BB’yi 1,0–2,8 V arasında yavaşça artır: mikroamperlik baz akımı β kat büyütülerek kollektör akımını doğrusal olarak artırır (Aktif / Yükselteç).',
      'V_BB’yi 4,8 V’a çıkar: V_CE ≈ 0,2 V değerine dayanır, akım R_C tarafından sınırlandırılır ve lamba tam parlaklıkta yanar (Doyum / ON).'
    ],
    steps: [
      'Tahmin Et: Transistör doyum bölgesindeyken V_BB biraz daha artırılırsa kollektör akımı I_C artmaya devam eder mi?',
      'Gözle: V_BB’yi 0 V’dan 5 V’a tararken I_C–V_BB transfer eğrisindeki üç belirgin bölgeyi tanımla.',
      'Açıkla: Dijital bilgisayar kapılarının neden kesim ve doyum bölgelerini, ses yükselteçlerinin ise aktif bölgeyi kullandığını ifade et.'
    ],
    misconception: 'Transistörün aktif kazanç formülü I_C = β·I_B’nin her baz akımında sınırsız geçerli olduğu düşünülür. Oysa kollektör akımı, besleme kaynağı ve yük direncinin belirlediği doyum sınırını I_C,doy = (V_CC − 0,2) / R_C aşamaz.',
    boundary: 'Silisyum NPN BJT için parçalı doğrusal model kullanılmıştır: eşik gerilimi V_BE = 0,7 V ve doyum gerilimi V_CE,sat = 0,2 V sabittir.',
    legend: [
      { color: PALETTE.cyan, label: 'Baz Akımı (I_B, μA)' },
      { color: PALETTE.emerald, label: 'Kollektör Akımı (I_C, mA)' },
      { color: PALETTE.amber, label: 'Emiter Akımı' }
    ],
    controls: [
      { id: 'vbb', label: 'Baz Kaynağı', min: 0, max: 5.0, step: 0.1, default: 2.2, unit: 'V' },
      { id: 'vcc', label: 'Kollektör Kaynağı', min: 3, max: 15, step: 0.5, default: 9, unit: 'V' },
      { id: 'rbKohm', label: 'Baz Direnci', min: 10, max: 120, step: 5, default: 20, unit: 'kΩ' },
      { id: 'rcOhm', label: 'Yük Direnci', min: 100, max: 1000, step: 20, default: 300, unit: 'Ω' },
      { id: 'beta', label: 'Akım Kazancı', min: 40, max: 250, step: 10, default: 100, unit: '×' }
    ],
    presets: [
      { label: 'Aktif Bölge', values: { vbb: 2.2, vcc: 9, rbKohm: 20, rcOhm: 300, beta: 100 } },
      { label: 'Kesim · Anahtar Açık', values: { vbb: 0.4, vcc: 9, rbKohm: 20, rcOhm: 300, beta: 100 } },
      { label: 'Doyum · Anahtar Kapalı', values: { vbb: 4.8, vcc: 9, rbKohm: 10, rcOhm: 300, beta: 120 } },
      { label: 'Yüksek Kazanç', values: { vbb: 1.8, vcc: 12, rbKohm: 30, rcOhm: 300, beta: 220 } }
    ],
    probe: {
      question: 'Aktif bölgede çalışan ve akım kazancı β = 120 olan bir NPN transistörün baz akımı I_B = 50 μA ise kollektör akımı I_C kaç mA olur?',
      options: ['0,6 mA', '2,4 mA', '6,0 mA', '12,0 mA'],
      correct: 2,
      explanation: 'I_C = β · I_B = 120 × 50 μA = 6000 μA = 6,0 mA bulunur.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase = (st.phase + dt) % 100; },
    measure(st) {
      const s = solveNpn(st.vbb, st.vcc, st.rbKohm, st.rcOhm, st.beta);
      const fn = (vb) => solveNpn(vb, st.vcc, st.rbKohm, st.rcOhm, st.beta).icMa;
      const b = sampleBounds(fn, 0, 5.0, [0, s.icSatMa * 1.08]);
      return {
        regime: s.regime,
        metrics: [
          { label: 'Kollektör I_C', value: fmt(s.icMa, 2), unit: 'mA' },
          { label: 'Baz Akımı I_B', value: fmt(s.ibUa, 1), unit: 'μA' },
          { label: 'Gerilim V_CE', value: fmt(s.vce, 2), unit: 'V' },
          { label: 'Doyum Sınırı', value: fmt(s.icSatMa, 1), unit: 'mA' }
        ],
        headers: ['Bölge', 'V_BB (V)', 'I_B (μA)', 'I_C (mA)', 'I_E (mA)', 'V_CE (V)'],
        row: [s.regimeLabel, fmt(st.vbb, 1), fmt(s.ibUa, 1), fmt(s.icMa, 2), fmt(s.ieMa, 2), fmt(s.vce, 2)],
        plot: {
          title: 'Kollektör Akımı – Baz Kaynağı',
          xLabel: 'Baz Kaynağı V_BB (V)',
          yLabel: 'Kollektör Akımı I_C (mA)',
          xMin: 0,
          xMax: 5.0,
          yMin: 0,
          yMax: Math.max(5, b.yMax),
          color: s.regime === 'cutoff' ? PALETTE.slate : s.regime === 'active' ? PALETTE.cyan : PALETTE.emerald,
          curveFn: fn,
          point: { x: st.vbb, y: s.icMa }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveNpn(st.vbb, st.vcc, st.rbKohm, st.rcOhm, st.beta);
      const phase = Number(st.phase) || 0;
      const regCol = s.regime === 'cutoff' ? PALETTE.red : s.regime === 'active' ? PALETTE.amber : PALETTE.emerald;

      lab.drawCircuitPanel(-7.1, 3.78, 7.1, -3.32);
      const pTL = lab.toScreen(-7.1, 3.78);
      const pBR = lab.toScreen(7.1, -3.32);
      const pw = pBR.x - pTL.x;
      for (const [bx, by] of [[pTL.x + 13, pTL.y + 13], [pBR.x - 13, pTL.y + 13], [pTL.x + 13, pBR.y - 13], [pBR.x - 13, pBR.y - 13]]) {
        drawBrassPin(ctx, bx, by, 4.4, 'steel');
      }

      // Common-emitter layout coordinates centered left of telemetry stack
      const narrow = pw < 540;
      const tX = narrow ? -2.35 : -1.25;
      const tY = -0.15;
      const baseLX = narrow ? -6.1 : -5.65;
      const colRX = narrow ? 0.55 : 2.05;
      const gndYW = -2.42;
      const topYW = 2.75;

      // Color-coded insulated PCB wire paths
      drawWirePath(lab, [[baseLX, -0.8], [baseLX, gndYW], [tX, gndYW], [tX, tY - 1.05]], PALETTE.cyan, 2.9);
      drawWirePath(lab, [[baseLX, 0.5], [baseLX, tY], [tX - 1.05, tY]], PALETTE.violet, 2.9);
      const loadR = narrow ? 0.38 : 0.44;
      const loadSockY = 1.38;
      const loadBulbY = loadSockY + loadR * 1.42;
      const loadSockL = tX - loadR * 0.80;
      const loadSockR = tX + loadR * 0.80;
      const loadUpX = tX + (narrow ? 0.54 : 0.62);
      drawWirePath(lab, [[tX, tY + 1.05], [tX, loadSockY - 0.18], [loadSockL - 0.16, loadSockY - 0.18], [loadSockL - 0.16, loadSockY], [loadSockL, loadSockY]], PALETTE.amber, 3.1);
      drawWirePath(lab, [[loadSockR, loadSockY], [loadUpX, loadSockY], [loadUpX, topYW], [colRX, topYW], [colRX, 0.72]], PALETTE.amber, 3.1);
      drawWirePath(lab, [[colRX, -0.72], [colRX, gndYW], [tX, gndYW]], PALETTE.cyan, 3.0);

      // Live animated current flow chevrons scaled to I_B, I_C, and I_E
      const chPh = phase * 1.6;
      if (s.ibUa > 1) {
        lab.drawCurrentChevrons([[baseLX, tY], [tX - 1.05, tY]], clamp(s.ibUa / 180, 0.25, 2.4), PALETTE.violet, chPh);
      }
      if (s.icMa > 0.1) {
        const icSpd = clamp(s.icMa / 12, 0.35, 3.6);
        lab.drawCurrentChevrons([[colRX, 0.85], [colRX, topYW], [loadUpX, topYW], [loadUpX, loadSockY]], icSpd, PALETTE.amber, chPh);
        lab.drawCurrentChevrons([[tX, tY - 1.05], [tX, gndYW], [colRX, gndYW], [colRX, -0.85]], icSpd, PALETTE.emerald, chPh);
      }

      // Anodized DC voltage source modules V_BB (base control) & V_CC (collector supply)
      lab.drawBattery(baseLX, tY - 0.1, { voltage: st.vbb, label: `V_BB=${fmt(st.vbb, 2)}V`, halfH: 0.62 });
      lab.drawBattery(colRX, 0, { voltage: st.vcc, label: `V_CC=${fmt(st.vcc, 1)}V`, halfH: 0.72 });

      // Shaded ceramic base & collector resistors
      drawResistorSymbol(lab, baseLX + 0.55, tY, tX - 1.15, tY, `R_B = ${fmt(st.rbKohm, 0)} kΩ`, { color: PALETTE.violet, labelSide: -1 });
      drawResistorSymbol(lab, loadUpX, topYW, colRX, topYW, `R_C = ${fmt(st.rcOhm, 0)} Ω`, { color: PALETTE.amber, labelSide: -1 });

      // Collector load incandescent lamp wired cleanly through its E27 socket posts
      const loadBright = s.icSatMa > 0 ? clamp(s.icMa / s.icSatMa, 0, 1) : 0;
      lab.drawIncandescentBulb(tX, loadBulbY, loadR, loadBright, { label: 'Yük' });

      // Glossy encapsulated TO-39 NPN transistor housing with glowing internal regime aura
      const tp = lab.toScreen(tX, tY);
      const tr = narrow ? 25 : 40;
      const sT = tr / 40;
      const aura = ctx.createRadialGradient(tp.x, tp.y, 4 * sT, tp.x, tp.y, tr * 1.48);
      aura.addColorStop(0, rgbaFromHex(regCol, dark ? 0.38 : 0.25));
      aura.addColorStop(1, rgbaFromHex(regCol, 0));
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, tr * 1.48, 0, Math.PI * 2); ctx.fill();

      const canG = ctx.createRadialGradient(tp.x - 13 * sT, tp.y - 14 * sT, 3 * sT, tp.x, tp.y, tr);
      canG.addColorStop(0, '#334155');
      canG.addColorStop(0.55, '#0f172a');
      canG.addColorStop(1, '#020617');
      ctx.fillStyle = canG;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, tr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = toneColor(regCol, dark);
      ctx.lineWidth = narrow ? 2.1 : 2.6;
      ctx.stroke();
      // Specular curved glass highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = narrow ? 1.5 : 2;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, tr - 4 * sT, Math.PI * 1.12, Math.PI * 1.62); ctx.stroke();

      // Crisp metallic internal NPN symbol (Base vertical bar, Collector & Emitter angled legs + arrow)
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(2.6, 4.2 * sT);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tp.x - 12 * sT, tp.y - 18 * sT); ctx.lineTo(tp.x - 12 * sT, tp.y + 18 * sT); ctx.stroke();
      ctx.lineWidth = Math.max(1.8, 2.8 * sT);
      ctx.beginPath();
      ctx.moveTo(tp.x - tr, tp.y); ctx.lineTo(tp.x - 12 * sT, tp.y);
      ctx.moveTo(tp.x - 11 * sT, tp.y - 8 * sT); ctx.lineTo(tp.x + 12 * sT, tp.y - 24 * sT); ctx.lineTo(tp.x + 12 * sT, tp.y - tr);
      ctx.moveTo(tp.x - 11 * sT, tp.y + 8 * sT); ctx.lineTo(tp.x + 12 * sT, tp.y + 24 * sT); ctx.lineTo(tp.x + 12 * sT, tp.y + tr);
      ctx.stroke();
      // Emitter outward NPN arrow
      drawArrowPx(ctx, tp.x - 4 * sT, tp.y + 13 * sT, tp.x + 10 * sT, tp.y + 22.5 * sT, regCol, Math.max(2.0, 2.8 * sT), Math.max(5, 7 * sT));

      // Solder pad brass pins & bold electrode tags (B, C, E)
      drawBrassPin(ctx, tp.x - tr, tp.y, Math.max(3.4, 4.6 * sT), 'brass');
      drawBrassPin(ctx, tp.x, tp.y - tr, Math.max(3.4, 4.6 * sT), 'brass');
      drawBrassPin(ctx, tp.x, tp.y + tr, Math.max(3.4, 4.6 * sT), 'brass');
      ctx.font = `800 ${narrow ? 9.5 : 11}px "JetBrains Mono", monospace`;
      ctx.fillStyle = toneColor(PALETTE.violet, dark);
      ctx.fillText('B', tp.x - tr - (narrow ? 12 : 14), tp.y - 8);
      ctx.fillStyle = toneColor(PALETTE.amber, dark);
      ctx.fillText('C', narrow ? tp.x - 16 : tp.x + 12, tp.y - tr - (narrow ? 6 : 8));
      ctx.fillStyle = toneColor(PALETTE.emerald, dark);
      ctx.fillText('E', narrow ? tp.x - 16 : tp.x + 12, tp.y + tr + (narrow ? 11 : 15));

      // Ground triangle earth symbol at bottom common rail
      const gp = lab.toScreen(tX, gndYW);
      drawBrassPin(ctx, gp.x, gp.y, 5.2, 'cyan');
      ctx.strokeStyle = toneColor(PALETTE.cyan, dark);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gp.x, gp.y); ctx.lineTo(gp.x, gp.y + 10);
      ctx.moveTo(gp.x - 13, gp.y + 10); ctx.lineTo(gp.x + 13, gp.y + 10);
      ctx.moveTo(gp.x - 8, gp.y + 15); ctx.lineTo(gp.x + 8, gp.y + 15);
      ctx.moveTo(gp.x - 3.5, gp.y + 20); ctx.lineTo(gp.x + 3.5, gp.y + 20);
      ctx.stroke();

      // Right recessed quad digital multimeter grid (I_B, I_C, V_CE, P_yük) + regime indicator card
      const sideW = narrow ? clamp(pw * 0.36, 122, 168) : clamp(pw * 0.28, 182, 228);
      const sideX = pBR.x - sideW - (narrow ? 10 : 18);
      const sideY = pTL.y + (narrow ? 18 : 24);
      const halfW = (sideW - 8) * 0.5;
      const mH = narrow ? 56 : 64;
      const rowStep = mH + (narrow ? 8 : 10);
      drawDigitalMeter(ctx, sideX, sideY, halfW, mH, {
        title: 'BAZ I_B',
        value: fmt(s.ibUa, 0),
        unit: 'µA',
        accent: PALETTE.violet,
        dark,
        ledOn: s.ibUa > 1,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX + halfW + 8, sideY, halfW, mH, {
        title: 'KOLEKTÖR I_C',
        value: fmt(s.icMa, 1),
        unit: 'mA',
        accent: PALETTE.amber,
        dark,
        ledOn: s.icMa > 0.1,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX, sideY + rowStep, halfW, mH, {
        title: 'GERİLİM V_CE',
        value: fmt(s.vce, 2),
        unit: 'V',
        accent: PALETTE.cyan,
        dark,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX + halfW + 8, sideY + rowStep, halfW, mH, {
        title: 'YÜK GÜCÜ',
        value: fmt(s.loadPowerMw, 0),
        unit: 'mW',
        accent: PALETTE.emerald,
        dark,
        ledOn: s.loadPowerMw > 1,
        radius: 8
      });

      const compactInfo = lab.height < 430 || narrow;
      const infoH = compactInfo ? 78 : 98;
      const infoY = Math.min(sideY + rowStep * 2 + (compactInfo ? 2 : 6), lab.height - infoH - 28);
      drawCard(ctx, sideX, infoY, sideW, infoH, dark, { title: 'Çalışma Bölgesi', accent: regCol, radius: 10 });
      drawPill(ctx, sideX + sideW * 0.5, infoY + (compactInfo ? 34 : 44), s.regimeLabel, regCol, dark, { fontSize: compactInfo ? 9.4 : 10.4, height: compactInfo ? 19 : 21, dot: true, maxWidth: sideW - 12 });
      ctx.font = `600 ${compactInfo ? 8.8 : 9.8}px "JetBrains Mono", monospace`;
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, `β = ${fmt(st.beta, 0)}  ·  I_E = ${fmt(s.ieMa, 1)} mA`, sideX + sideW * 0.5, infoY + (compactInfo ? 55 : 69), Math.max(24, sideW - 14));
      drawRichCtxText(ctx, `I_doy = ${fmt(s.icSatMa, 1)} mA`, sideX + sideW * 0.5, infoY + (compactInfo ? 69 : 85), Math.max(24, sideW - 14));

      const pBot = lab.toScreen(0, -3.82);
      const botY = narrow ? Math.max(pBot.y, infoY + infoH + 16) : pBot.y;
      const botTxt = narrow
        ? `I_B = ${fmt(s.ibUa, 0)} µA → I_C = ${fmt(s.icMa, 1)} mA`
        : lab.width < 1040
          ? `I_B = ${fmt(s.ibUa, 0)} µA → I_C = ${fmt(s.icMa, 1)} mA · ${s.regimeLabel}`
          : `NPN (V_BE ≈ 0.7 V) · I_B = ${fmt(s.ibUa, 0)} µA → I_C = ${fmt(s.icMa, 1)} mA · ${s.regimeLabel}`;
      drawPill(ctx, pBot.x, botY, botTxt, regCol, dark, { fontSize: narrow ? 9.6 : 10.4, height: narrow ? 21 : 23 });
      lab.registerScrubHandle(
        'npn_vbb',
        baseLX + 0.85,
        -0.4,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.vbb;
          st.vbb = clamp(Number((Math.round((base - dyPx / 45) * 10) / 10).toFixed(1)), 0, 5);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'y', hint: '↕ Baz gerilimi V_BB', getValue: () => st.vbb }
      );
      lab.registerScrubHandle(
        'npn_vcc',
        colRX + (narrow ? 0.25 : 0.35),
        1.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.vcc;
          st.vcc = clamp(Math.round((base - dyPx / 18) * 2) / 2, 3, 15);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Besleme V_CC', getValue: () => st.vcc }
      );
      lab.registerScrubHandle(
        'npn_beta',
        tX + 0.25,
        -0.4,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.beta;
          st.beta = clamp(Math.round((base + dxPx * 1.1) / 10) * 10, 40, 250);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Akım kazancı β', getValue: () => st.beta }
      );
    }
  }
];
