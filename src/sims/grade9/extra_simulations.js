/**
 * TYMM Fizik Laboratuvarı v2 — 9. Sınıf Ek Etkileşimli Simülasyonlar
 * MEB TYMM 2024:
 * - FİZ.9.3.2-uboru: U-Borusu ve Birbirine Karışmayan Sıvılar
 * - FİZ.9.3.4-manometre: Açık ve Kapalı Uçlu Manometre
 * - FİZ.9.3.5-tasirma: Taşırma Kabı ve Terazide Ağırlaşma
 * - FİZ.9.3.7-kanat: Bernoulli: Uçak Kanadı ve Fırtınada Çatı
 * - FİZ.9.4.4-buzsu: Hâl Değişimli Isıl Denge (Buz–Su Karışımı)
 * - FİZ.9.2.6-parkur: Çoklu Parkurda Yol, Yer Değiştirme ve Hız–Sürat
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawArrowPx, drawAtmosphere, drawBrassPin, drawContactShadow, drawDigitalMeter, drawDimBracket, drawPill, drawShadedSphere, rgbaFromHex, rrect, toneColor } from '../enrichment_helpers.js';
import { drawSkyBackdrop, drawInstrumentPill } from './g9_visual_kit.js';

const G = CONST.g || 9.81;
const P_ATM_STD = CONST.P_atm || 101325;

// Exact thermal constants for ice-water calorimeter (kJ, kg, °C)
const C_WATER = 4.18;   // kJ/(kg·K)
const C_ICE = 2.10;     // kJ/(kg·K)
const L_FUSION = 334.0; // kJ/kg

/* ============================================================================
 * Shared Helpers
 * ============================================================================ */

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawDigitalScale(ctx, cx, topY, widthPx, heightPx, readingText, deltaText, deltaColor, isDark, title) {
  ctx.save();
  // Top weighing pan
  const panW = widthPx * 0.9;
  const panH = 8;
  const panGrad = ctx.createLinearGradient(cx - panW / 2, topY - panH, cx + panW / 2, topY);
  panGrad.addColorStop(0, isDark ? '#94a3b8' : '#cbd5e1');
  panGrad.addColorStop(0.5, isDark ? '#e2e8f0' : '#f8fafc');
  panGrad.addColorStop(1, isDark ? '#64748b' : '#94a3b8');
  drawRoundedRect(ctx, cx - panW / 2, topY - panH, panW, panH, 3);
  ctx.fillStyle = panGrad;
  ctx.fill();
  ctx.strokeStyle = isDark ? '#475569' : '#64748b';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Stem under pan
  ctx.fillStyle = isDark ? '#475569' : '#94a3b8';
  ctx.fillRect(cx - widthPx * 0.14, topY, widthPx * 0.28, 5);

  // Scale body
  const bodyY = topY + 5;
  const bodyGrad = ctx.createLinearGradient(cx, bodyY, cx, bodyY + heightPx);
  bodyGrad.addColorStop(0, isDark ? '#1e293b' : '#f1f5f9');
  bodyGrad.addColorStop(1, isDark ? '#0f172a' : '#dbe2ea');
  drawRoundedRect(ctx, cx - widthPx / 2, bodyY, widthPx, heightPx, 9);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = isDark ? '#334155' : '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // LCD screen
  const lcdW = widthPx * 0.82;
  const lcdH = heightPx * 0.52;
  const lcdX = cx - lcdW / 2;
  const lcdY = bodyY + heightPx * 0.14;
  drawRoundedRect(ctx, lcdX, lcdY, lcdW, lcdH, 4);
  ctx.fillStyle = isDark ? '#062019' : '#d1fae5';
  ctx.fill();
  ctx.strokeStyle = isDark ? '#0d9488' : '#059669';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Reading text
  ctx.fillStyle = isDark ? '#34d399' : '#065f46';
  ctx.font = `700 ${clamp(Math.round(heightPx * 0.26), 11, 15)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(readingText, cx, lcdY + lcdH * 0.52);

  // Delta readout below LCD
  ctx.fillStyle = deltaColor;
  ctx.font = `700 ${clamp(Math.round(heightPx * 0.2), 10, 12)}px "Outfit", system-ui, sans-serif`;
  ctx.fillText(deltaText, cx, bodyY + heightPx * 0.82);

  // Optional small title below scale
  if (title) {
    ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
    ctx.font = '600 11px "Outfit", system-ui, sans-serif';
    ctx.fillText(title, cx, bodyY + heightPx + 14);
  }
  ctx.restore();
}

/**
 * Exact 3-regime ice-water thermodynamic equilibrium solver
 */
function solveIceWaterEquilibrium(mWater, tWater, mIce, tIce) {
  const qWaterCool = mWater * C_WATER * Math.max(0, tWater);
  const qIceWarm = mIce * C_ICE * Math.max(0, -tIce);
  const qIceMeltAll = mIce * L_FUSION;
  const qWaterFreezeAll = mWater * L_FUSION;
  const mTotal = mWater + mIce;

  if (qWaterCool > qIceWarm + qIceMeltAll) {
    const tEq = (qWaterCool - qIceWarm - qIceMeltAll) / (mTotal * C_WATER);
    return {
      regime: 'full-melt',
      regimeLabel: 'Tam Erime (Sıvı Denge)',
      tEq,
      mIceFinal: 0,
      mWaterFinal: mTotal,
      mPhaseChange: mIce,
      phaseDir: 'melt',
      qExchanged: qIceWarm + qIceMeltAll + mIce * C_WATER * tEq
    };
  }
  if (qIceWarm > qWaterCool + qWaterFreezeAll) {
    const tEq = -(qIceWarm - qWaterCool - qWaterFreezeAll) / (mTotal * C_ICE);
    return {
      regime: 'full-freeze',
      regimeLabel: 'Tam Donma (Katı Denge)',
      tEq,
      mIceFinal: mTotal,
      mWaterFinal: 0,
      mPhaseChange: mWater,
      phaseDir: 'freeze',
      qExchanged: qWaterCool + qWaterFreezeAll + mWater * C_ICE * (-tEq)
    };
  }
  if (qWaterCool >= qIceWarm) {
    const mMelted = clamp((qWaterCool - qIceWarm) / L_FUSION, 0, mIce);
    return {
      regime: 'plateau-melt',
      regimeLabel: '0 °C Denge Platosu (Kısmi Erime)',
      tEq: 0,
      mIceFinal: mIce - mMelted,
      mWaterFinal: mWater + mMelted,
      mPhaseChange: mMelted,
      phaseDir: 'melt',
      qExchanged: qWaterCool
    };
  }
  const mFrozen = clamp((qIceWarm - qWaterCool) / L_FUSION, 0, mWater);
  return {
    regime: 'plateau-freeze',
    regimeLabel: '0 °C Denge Platosu (Kısmi Donma)',
    tEq: 0,
    mIceFinal: mIce + mFrozen,
    mWaterFinal: mWater - mFrozen,
    mPhaseChange: mFrozen,
    phaseDir: 'freeze',
    qExchanged: qIceWarm
  };
}

/**
 * Smooth, physically consistent time trajectory T_water(t), T_ice(t), mIce(t) over t in [0, 10] s
 */
function evalIceWaterAtTime(st, tRaw) {
  const eq = solveIceWaterEquilibrium(st.mWater, st.tWater, st.mIce, st.tIce);
  const t = clamp(tRaw, 0, 10);

  // Stage times (total 10 s, equilibrium cleanly reached around 8.5 s)
  const tWarmEnd = st.tIce < 0 ? 1.8 : 0.01;
  const tPhaseEnd = eq.regime === 'full-melt' || eq.regime === 'full-freeze' ? 6.2 : 8.2;
  const tFinal = 9.0;

  let curTWater = st.tWater;
  let curTIce = st.tIce;
  let curMIce = st.mIce;

  if (eq.regime === 'full-melt') {
    // Water cools smoothly from tWater toward tEq; ice warms to 0 °C, melts at 0 °C plateau, then warms to tEq
    const pWater = 1 - Math.exp(-t / 2.6);
    curTWater = st.tWater + (eq.tEq - st.tWater) * clamp(pWater / (1 - Math.exp(-tFinal / 2.6)), 0, 1);
    if (t < tWarmEnd) {
      const f = t / tWarmEnd;
      curTIce = st.tIce * (1 - f);
      curMIce = st.mIce;
    } else if (t < tPhaseEnd) {
      const f = (t - tWarmEnd) / Math.max(0.1, tPhaseEnd - tWarmEnd);
      curTIce = 0;
      curMIce = st.mIce * (1 - f);
    } else {
      const f = clamp((t - tPhaseEnd) / Math.max(0.1, tFinal - tPhaseEnd), 0, 1);
      const smoothF = 1 - Math.pow(1 - f, 2.2);
      curTIce = eq.tEq * smoothF;
      curMIce = 0;
    }
  } else if (eq.regime === 'full-freeze') {
    // Ice warms smoothly toward tEq; water cools to 0 °C, freezes at 0 °C plateau, then cools to tEq
    const tCoolEnd = st.tWater > 0 ? 1.8 : 0.01;
    const pIce = 1 - Math.exp(-t / 2.6);
    curTIce = st.tIce + (eq.tEq - st.tIce) * clamp(pIce / (1 - Math.exp(-tFinal / 2.6)), 0, 1);
    if (t < tCoolEnd) {
      const f = t / tCoolEnd;
      curTWater = st.tWater * (1 - f);
      curMIce = st.mIce;
    } else if (t < tPhaseEnd) {
      const f = (t - tCoolEnd) / Math.max(0.1, tPhaseEnd - tCoolEnd);
      curTWater = 0;
      curMIce = st.mIce + st.mWater * f;
    } else {
      const f = clamp((t - tPhaseEnd) / Math.max(0.1, tFinal - tPhaseEnd), 0, 1);
      const smoothF = 1 - Math.pow(1 - f, 2.2);
      curTWater = eq.tEq * smoothF;
      curMIce = st.mIce + st.mWater;
    }
  } else if (eq.regime === 'plateau-melt') {
    // 0 °C equilibrium plateau (partial melting): ice warms to 0 °C first, then melts at 0 °C
    const pW = clamp((1 - Math.exp(-t / 2.2)) / (1 - Math.exp(-tPhaseEnd / 2.2)), 0, 1);
    const pI = clamp((1 - Math.exp(-t / 0.9)) / (1 - Math.exp(-tWarmEnd / 0.9)), 0, 1);
    curTWater = st.tWater * (1 - pW);
    curTIce = t < tWarmEnd ? st.tIce * (1 - pI) : 0;
    const pPhase = clamp((t - tWarmEnd) / Math.max(0.5, tPhaseEnd - tWarmEnd), 0, 1);
    const smoothPhase = 1 - Math.pow(1 - pPhase, 1.8);
    curMIce = st.mIce + (eq.mIceFinal - st.mIce) * smoothPhase;
  } else {
    // 0 °C equilibrium plateau (partial freezing): water cools to 0 °C first, then freezes at 0 °C
    const tCoolEnd = st.tWater > 0 ? 1.8 : 0.01;
    const pW = clamp((1 - Math.exp(-t / 0.9)) / (1 - Math.exp(-tCoolEnd / 0.9)), 0, 1);
    const pI = clamp((1 - Math.exp(-t / 2.2)) / (1 - Math.exp(-tPhaseEnd / 2.2)), 0, 1);
    curTWater = t < tCoolEnd ? st.tWater * (1 - pW) : 0;
    curTIce = st.tIce * (1 - pI);
    const pPhase = clamp((t - tCoolEnd) / Math.max(0.5, tPhaseEnd - tCoolEnd), 0, 1);
    const smoothPhase = 1 - Math.pow(1 - pPhase, 1.8);
    curMIce = st.mIce + (eq.mIceFinal - st.mIce) * smoothPhase;
  }

  return {
    eq,
    tWaterCurr: curTWater,
    tIceCurr: curTIce,
    mIceCurr: clamp(curMIce, 0, st.mWater + st.mIce),
    mWaterCurr: clamp(st.mWater + st.mIce - curMIce, 0, st.mWater + st.mIce)
  };
}

/**
 * Kinematics evaluator for multi-track simulation
 */
function evalTrackKinematics(track, size, speed, tRaw) {
  let totalDist = 2 * size;
  if (track === 'ltrack') totalDist = 1.75 * size;
  else if (track === 'circle') totalDist = Math.PI * size; // diameter = size, radius = size/2

  const totalTime = totalDist / Math.max(0.5, speed);
  const t = clamp(tRaw, 0, totalTime);
  const s = clamp(speed * t, 0, totalDist);

  let x0 = 0, y0 = 0, x = 0, y = 0, vx = 0, vy = 0;

  if (track === 'roundtrip') {
    const half = size * 0.5;
    x0 = -half;
    y0 = 0;
    if (s <= size) {
      x = -half + s;
      y = 0;
      vx = speed;
      vy = 0;
    } else {
      x = half - (s - size);
      y = 0;
      vx = -speed;
      vy = 0;
    }
  } else if (track === 'ltrack') {
    const leg1 = size;
    const leg2 = 0.75 * size;
    x0 = -leg1 * 0.5;
    y0 = -leg2 * 0.48;
    if (s <= leg1) {
      x = x0 + s;
      y = y0;
      vx = speed;
      vy = 0;
    } else {
      x = x0 + leg1;
      y = y0 + (s - leg1);
      vx = 0;
      vy = speed;
    }
  } else {
    // Full circle of radius R = size / 2, starting at (-R, 0) moving clockwise/CCW
    const r = size * 0.5;
    x0 = -r;
    y0 = 0;
    const theta = Math.PI - s / Math.max(0.5, r); // starts at left (-r, 0), moves over top to (+r, 0) and back
    x = r * Math.cos(theta);
    y = r * Math.sin(theta);
    vx = speed * Math.sin(theta);
    vy = -speed * Math.cos(theta);
  }

  const dx = x - x0;
  const dy = y - y0;
  const dispMag = Math.hypot(dx, dy);
  const avgSpeed = t > 1e-4 ? s / t : speed;
  const avgVelMag = t > 1e-4 ? dispMag / t : speed;

  return {
    totalDist,
    totalTime,
    t,
    s,
    x0,
    y0,
    x,
    y,
    vx,
    vy,
    dx,
    dy,
    dispMag,
    avgSpeed,
    avgVelMag,
    finished: t >= totalTime - 1e-4
  };
}

export const GRADE9_EXTRA_SIMS = [
  /* =========================================================================
   * 1. FİZ.9.3.2-uboru — U-Borusu ve Birbirine Karışmayan Sıvılar
   * ========================================================================= */
  {
    code: 'FİZ.9.3.2-uboru',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'U-Borusu ve Birbirine Karışmayan Sıvılar',
    relatedCodes: ['FİZ.9.3.2', 'FİZ.9.3.3', 'FİZ.9.3.4-manometre'],
    skill: 'FBAB8 • Bilimsel Muhakeme ve Veri Analizi',
    outcome: 'U borusundaki farklı sıvıların özkütlelerini ve denge yüksekliklerini karşılaştırır.',
    context: 'İki kollu cam U-borusunda yoğunlukları farklı iki sıvının denge yükseklikleri ve sürüklenebilir referans basınç seviyesi.',
    steps: [
      'Tahmin Et: U-borusunda birbirine karışmayan iki farklı sıvı dengedeyken hangi yatay seviyede iki koldaki basınçlar kesinlikle eşittir?',
      'Gözle: Sol ve sağ sıvı özkütleleri ile sol kol yüksekliğini değiştirip iki koldaki sıvı seviyelerinin nasıl dengelendiğini gözlemle.',
      'Açıkla: Ayırma düzeyinin üstündeki ve altındaki basınç ilişkilerini karşılaştırarak yükseklik–özkütle oranını açıkla.'
    ],
    misconception: 'U-borusunun herhangi bir yatay seviyesinde iki koldaki basıncın daima eşit olduğu sanılır. Oysa basınç eşitliği yalnızca her iki kolda da aynı ve kesintisiz sıvının bulunduğu ayrım yüzeyi ve altındaki yatay seviyelerde geçerlidir.',
    boundary: 'Sıvılar sıkıştırılamaz ve birbirine karışmaz; boru kesit alanı her yerde eşittir, kılcallık ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Alt / Sol Sıvı (Yoğun)' },
      { color: PALETTE.amber, label: 'Sağ Üst Sıvı (Az Yoğun)' },
      { color: PALETTE.emerald, label: 'Referans Basınç Çizgisi' }
    ],
    controls: [
      { id: 'h1', label: 'Sol Kol Yüksekliği', min: 10, max: 26, step: 1, default: 20, unit: 'cm' },
      { id: 'rho1', label: 'Sol Sıvı Özkütlesi', min: 1000, max: 1500, step: 50, default: 1000, unit: 'kg/m³' },
      { id: 'rho2', label: 'Sağ Sıvı Özkütlesi', min: 600, max: 950, step: 25, default: 800, unit: 'kg/m³' }
    ],
    presets: [
      { label: 'Su – Zeytinyağı', values: { h1: 20, rho1: 1000, rho2: 800 } },
      { label: 'Gliserin – Gazyağı', values: { h1: 18, rho1: 1250, rho2: 750 } },
      { label: 'Tuzlu Su – Alkol', values: { h1: 22, rho1: 1150, rho2: 775 } }
    ],
    probe: {
      question: 'U-borusunda altta su, sağ kolda suyun üzerinde zeytinyağı dengededir. Sıvıların ayrım yüzeyinden biraz daha yukarıda seçilen yatay bir çizgide hangi koldaki basınç daha büyüktür?',
      options: [
        'Sol koldaki (su tarafı) basınç daha büyüktür.',
        'Sağ koldaki (yağ tarafı) basınç daha büyüktür.',
        'Her iki koldaki basınç daima eşittir.',
        'Sıvı yüksekliklerine bağlı olarak değişir, belirlenemez.'
      ],
      correct: 1,
      explanation: 'Ayrım yüzeyinde iki koldaki basınç eşittir. Yukarı çıkıldıkça daha yoğun olan su tarafında basınç daha hızlı azalırken, daha az yoğun olan yağ tarafında daha yavaş azalır; dolayısıyla ayrım yüzeyinin üstündeki yatay seviyede sağ koldaki basınç daha büyüktür.'
    },
    init(st) {
      st.refY = 0; // cm relative to interface
      st.oscAmp = 2.4;
      st.oscPhase = 0;
    },
    onControlChange(st) {
      const h2 = st.h1 * (st.rho1 / Math.max(1, st.rho2));
      st.refY = clamp(st.refY ?? 0, -20, Math.max(st.h1, h2));
      st.oscAmp = 2.2;
      st.oscPhase = 0;
    },
    update(st, dt) {
      st.oscPhase += dt * 7.5;
      st.oscAmp *= Math.exp(-dt * 2.4);
    },
    render2D(lab, st) {
      // World units in cm: x in [-47, 47], y in [-40, 74]
      lab.setView(0, 17, 94, 'cm', 114);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;

      const h1Eq = st.h1;
      const h2Eq = st.h1 * (st.rho1 / Math.max(1, st.rho2));
      const wobble = st.oscAmp * Math.sin(st.oscPhase);
      const h1 = clamp(h1Eq + wobble, 2, 66);
      const h2 = clamp(h2Eq - wobble, 2, 66.5);

      const armX = 14;     // center x of each vertical arm (cm)
      const tubeR = 4.2;   // inner half-width of tube (cm)
      const bottomY = -16; // center of bottom bend (cm); outer bend bottom = -34.2 cm
      const topY = 68;     // open top of both arms (cm)

      const refY = clamp(st.refY ?? 0, bottomY, Math.max(h1Eq, h2Eq) + 4);
      st.refY = refY;

      // Helper to convert cm world coords to screen
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;

      // Photorealistic laboratory workbench seated cleanly beneath the U-tube bottom bend
      const benchY = bottomY - (armX + tubeR) - 1.2;
      lab.drawLabBench(benchY, -38, 38, { thickness: 5.5 });

      ctx.save();
      // Sleek metallic U-tube base cradle seated on bench
      const cradleL = S(-armX - tubeR - 2, benchY);
      const cradleR = S(armX + tubeR + 2, benchY);
      const cradleGrad = ctx.createLinearGradient(0, cradleL.y - 10, 0, cradleL.y);
      cradleGrad.addColorStop(0, isDark ? '#64748b' : '#cbd5e1');
      cradleGrad.addColorStop(1, isDark ? '#1e293b' : '#64748b');
      ctx.fillStyle = cradleGrad;
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, cradleL.x, cradleL.y - 8, cradleR.x - cradleL.x, 8, 3);
      ctx.fill();
      ctx.stroke();

      // Mounted laboratory enameled graduation board behind the U-tube + üst denge rozeti
      {
        const pEq = S(-36, 68);
        const h1P = st.rho1 * G * (h1Eq / 100);
        const h2P = st.rho2 * G * (h2Eq / 100);
        drawInstrumentPill(ctx, pEq.x, pEq.y, 'U-Boru Dengesi', `Sol ${fmt(h1P / 1000, 2)} kPa · Sağ ${fmt(h2P / 1000, 2)} kPa`, {
          accent: PALETTE.cyan,
          dark: isDark,
          align: 'left'
        });
      }
      const bTL = S(-armX + tubeR + 0.8, topY - 2);
      const bBR = S(armX - tubeR - 0.8, bottomY - 2);
      const bw = Math.max(20, bBR.x - bTL.x);
      const bh = Math.max(40, bBR.y - bTL.y);
      const boardGrad = ctx.createLinearGradient(bTL.x, bTL.y, bBR.x, bTL.y);
      if (isDark) {
        boardGrad.addColorStop(0, '#0f172a');
        boardGrad.addColorStop(0.5, '#1e293b');
        boardGrad.addColorStop(1, '#0f172a');
      } else {
        boardGrad.addColorStop(0, '#e2e8f0');
        boardGrad.addColorStop(0.5, '#ffffff');
        boardGrad.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = boardGrad;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(71, 85, 105, 0.36)';
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, bTL.x, bTL.y, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      // Brushed stainless backing rod & horizontal dual rubber-jaw clamps holding both arms
      const pRodTop = S(0, topY + 1);
      const pRodBot = S(0, benchY);
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.22)';
      ctx.fillRect(pRodTop.x - 2.5, pRodTop.y, 5, pRodBot.y - pRodTop.y);
      for (const cy of [16, 44]) {
        const cL = S(-armX - tubeR - 1.2, cy);
        const cR = S(armX + tubeR + 1.2, cy);
        ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(100, 116, 139, 0.32)';
        ctx.fillRect(cL.x, cL.y - 1.5, cR.x - cL.x, 3);
        ctx.fillStyle = isDark ? '#475569' : '#475569';
        drawRoundedRect(ctx, pRodTop.x - 4, cL.y - 3.5, 8, 7, 1.5);
        ctx.fill();
      }

      // Fine 1 cm minor, 5 cm medium and 10 cm major symmetrical ruler graduations
      const midBoardX = (bTL.x + bBR.x) * 0.5;
      ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let cm = -15; cm <= 64; cm += 1) {
        const pt = S(0, cm);
        const major = cm % 10 === 0;
        const med = cm % 5 === 0 && !major;
        const tickLen = major ? Math.min(13, bw * 0.24) : med ? Math.min(8, bw * 0.16) : Math.min(4.5, bw * 0.09);
        ctx.strokeStyle = major
          ? (isDark ? 'rgba(226, 232, 240, 0.72)' : 'rgba(15, 23, 42, 0.72)')
          : (isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(71, 85, 105, 0.26)');
        ctx.lineWidth = major ? 1.25 : 0.75;
        ctx.beginPath();
        ctx.moveTo(bTL.x + 1, pt.y);
        ctx.lineTo(bTL.x + 1 + tickLen, pt.y);
        ctx.moveTo(bBR.x - 1, pt.y);
        ctx.lineTo(bBR.x - 1 - tickLen, pt.y);
        ctx.stroke();
        if (major && bw >= 34 && cm >= -10 && cm <= 60) {
          ctx.fillText(`${cm}`, midBoardX, pt.y);
        }
      }

      // Build U-tube inner centerline path for crisp clipping
      const drawTubeClip = () => {
        const pLT = S(-armX, topY);
        const pLB = S(-armX, bottomY);
        const pRB = S(armX, bottomY);
        const pRT = S(armX, topY);
        const cBend = S(0, bottomY);
        const outerR = (armX + tubeR) * sc;
        const innerR = (armX - tubeR) * sc;
        ctx.beginPath();
        ctx.moveTo(pLT.x - tubeR * sc, pLT.y);
        ctx.lineTo(pLB.x - tubeR * sc, pLB.y);
        ctx.arc(cBend.x, cBend.y, outerR, Math.PI, 0, true);
        ctx.lineTo(pRT.x + tubeR * sc, pRT.y);
        ctx.lineTo(pRT.x - tubeR * sc, pRT.y);
        ctx.lineTo(pRB.x - tubeR * sc, pRB.y);
        ctx.arc(cBend.x, cBend.y, innerR, 0, Math.PI, false);
        ctx.lineTo(pLT.x + tubeR * sc, pLT.y);
        ctx.closePath();
      };

      // Glass tube interior background
      ctx.save();
      drawTubeClip();
      ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.55)' : 'rgba(241, 245, 249, 0.78)';
      ctx.fill();
      ctx.clip();

      // Liquid 1 (denser base liquid: fills bottom bend, left arm up to h1, right arm up to interface y=0)
      const liq1Grad = ctx.createLinearGradient(0, S(0, h1).y, 0, S(0, bottomY - tubeR).y);
      liq1Grad.addColorStop(0, isDark ? 'rgba(6, 182, 212, 0.82)' : 'rgba(14, 165, 233, 0.78)');
      liq1Grad.addColorStop(1, isDark ? 'rgba(2, 132, 199, 0.94)' : 'rgba(3, 105, 161, 0.88)');
      ctx.fillStyle = liq1Grad;

      // Left arm + bottom bend
      const pLTop = S(-armX - tubeR - 1, h1);
      const pBottomAll = S(armX + tubeR + 1, bottomY - armX - tubeR - 2);
      const pMidX = S(0, 0);
      ctx.fillRect(pLTop.x, pLTop.y, pMidX.x - pLTop.x, pBottomAll.y - pLTop.y);
      // Right arm below interface (y <= 0)
      const pRInt = S(0, 0);
      ctx.fillRect(pRInt.x, pRInt.y, pBottomAll.x - pRInt.x, pBottomAll.y - pRInt.y);

      // Liquid 2 (less dense upper liquid in right arm: from y=0 to y=h2)
      const liq2Grad = ctx.createLinearGradient(0, S(0, h2).y, 0, S(0, 0).y);
      liq2Grad.addColorStop(0, isDark ? 'rgba(251, 191, 36, 0.88)' : 'rgba(245, 158, 11, 0.84)');
      liq2Grad.addColorStop(1, isDark ? 'rgba(217, 119, 6, 0.94)' : 'rgba(217, 119, 6, 0.90)');
      ctx.fillStyle = liq2Grad;
      const pRTop = S(0, h2);
      ctx.fillRect(pRTop.x, pRTop.y, pBottomAll.x - pRTop.x, pRInt.y - pRTop.y);

      // Shaded concave capillary menisci & crisp immiscible phase boundary line
      const drawMeniscus = (wx, wy, color, fillTint, curve = 4.2) => {
        const pL = S(wx - tubeR, wy);
        const pR = S(wx + tubeR, wy);
        const pM = (pL.x + pR.x) * 0.5;
        ctx.fillStyle = fillTint;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y - curve * 0.6);
        ctx.quadraticCurveTo(pM, pL.y + curve, pR.x, pR.y - curve * 0.6);
        ctx.lineTo(pR.x, pR.y + 2);
        ctx.lineTo(pL.x, pL.y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y - curve * 0.6);
        ctx.quadraticCurveTo(pM, pL.y + curve, pR.x, pR.y - curve * 0.6);
        ctx.stroke();
      };
      drawMeniscus(-armX, h1, isDark ? '#cffafe' : '#ffffff', 'rgba(186, 230, 253, 0.34)', 4.5);
      drawMeniscus(armX, h2, isDark ? '#fef9c3' : '#ffffff', 'rgba(254, 240, 138, 0.34)', 4.0);
      drawMeniscus(armX, 0, isDark ? '#f8fafc' : '#0f172a', 'rgba(255, 255, 255, 0.16)', 1.4);

      // Tiny refractive shimmer micro-bubbles resting near immiscible interface
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (const [bx, by, br] of [[-1.8, 1.4, 1.6], [0.7, 2.2, 1.2], [2.1, 1.1, 1.4], [-0.4, -1.6, 1.2]]) {
        const pb = S(armX + bx, by);
        ctx.beginPath(); ctx.arc(pb.x, pb.y, br, 0, Math.PI * 2); ctx.fill();
      }

      // Dual vertical borosilicate specular glare streaks + curved bend reflection
      const glBot = S(-armX - tubeR * 0.65, bottomY);
      for (const ax of [-armX, armX]) {
        const g1 = S(ax - tubeR * 0.68, topY);
        const g2 = S(ax + tubeR * 0.48, topY);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(g1.x, g1.y, Math.max(1.8, tubeR * 0.26 * sc), glBot.y - g1.y);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
        ctx.fillRect(g2.x, g2.y, Math.max(1.0, tubeR * 0.12 * sc), glBot.y - g2.y);
      }
      const cBendGl = S(0, bottomY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = Math.max(1.8, tubeR * 0.20 * sc);
      ctx.beginPath();
      ctx.arc(cBendGl.x, cBendGl.y, (armX + tubeR * 0.64) * sc, Math.PI * 0.62, Math.PI * 0.96);
      ctx.stroke();

      ctx.restore();

      // Double-walled borosilicate glass contour + flared open rim lips + ambient P₀ micro-arrows
      drawTubeClip();
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.84)' : 'rgba(30, 41, 59, 0.82)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      for (const ax of [-armX, armX]) {
        const pRim = S(ax, topY);
        const rw = (tubeR + 0.9) * sc;
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pRim.x - rw, pRim.y); ctx.lineTo(pRim.x + rw, pRim.y); ctx.stroke();
        // Downward open-atmosphere P₀ pressure indicator
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.72)' : 'rgba(71, 85, 105, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pRim.x, pRim.y - 20); ctx.lineTo(pRim.x, pRim.y - 6);
        ctx.moveTo(pRim.x - 3.5, pRim.y - 10); ctx.lineTo(pRim.x, pRim.y - 6); ctx.lineTo(pRim.x + 3.5, pRim.y - 10);
        ctx.stroke();
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        drawRichCtxText(ctx, 'P₀', pRim.x, pRim.y - 27);
      }
      // Translucent slim clip straps gripping glass walls cleanly without obscuring liquid/scale
      for (const cy of [16, 44]) {
        for (const ax of [-armX, armX]) {
          const pc = S(ax, cy);
          const cw = tubeR * 2 * sc + 3;
          ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.40)';
          drawRoundedRect(ctx, pc.x - cw * 0.5, pc.y - 1.8, cw, 3.6, 1.4);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
          ctx.fillRect(pc.x - cw * 0.44, pc.y - 1.2, cw * 0.88, 0.9);
        }
      }

      // Interface baseline marker (y = 0)
      const intL = S(-armX - tubeR - 4, 0);
      const intR = S(armX + tubeR + 4, 0);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.35)' : 'rgba(15, 23, 42, 0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(intL.x, intL.y);
      ctx.lineTo(intR.x, intR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Height dimension brackets for h1 (left) and h2 (right)
      const drawDim = (wx, yBot, yTop, label, color) => {
        const p1 = S(wx, yBot);
        const p2 = S(wx, yTop);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.moveTo(p1.x - 4, p1.y);
        ctx.lineTo(p1.x + 4, p1.y);
        ctx.moveTo(p2.x - 4, p2.y);
        ctx.lineTo(p2.x + 4, p2.y);
        ctx.stroke();
        lab.queueLabel(label, wx + (wx < 0 ? -7.5 : 7.5), (yBot + yTop) * 0.5, { color });
      };
      drawDim(-armX - tubeR - 5, 0, h1Eq, `h₁: ${fmt(h1Eq, 1)} cm`, PALETTE.cyan);
      drawDim(armX + tubeR + 5, 0, h2Eq, `h₂: ${fmt(h2Eq, 1)} cm`, PALETTE.amber);

      // Draggable horizontal reference pressure line
      const refL = S(-armX - tubeR - 10, refY);
      const refR = S(armX + tubeR + 10, refY);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(refL.x, refL.y);
      ctx.lineTo(refR.x, refR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Probe dots inside left & right arms at reference level
      const dotL = S(-armX, refY);
      const dotR = S(armX, refY);
      for (const d of [dotL, dotR]) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.emerald;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Register draggable handle on the reference line
      lab.registerHandle(
        'refLine',
        0,
        refY,
        (_wx, wy) => {
          st.refY = clamp(wy, bottomY, Math.max(h1Eq, h2Eq) + 4);
        },
        { color: PALETTE.emerald, radius: 13, hint: '↕' }
      );

      // Compute exact gauge liquid pressures at refY (in kPa)
      const yM = refY / 100;
      const h1M = h1Eq / 100;
      const h2M = h2Eq / 100;
      let pLeftGauge = 0;
      let pRightGauge = 0;
      if (yM <= 0) {
        pLeftGauge = st.rho1 * G * (h1M - yM) / 1000;
        pRightGauge = (st.rho2 * G * h2M + st.rho1 * G * (-yM)) / 1000;
      } else {
        pLeftGauge = yM < h1M ? (st.rho1 * G * (h1M - yM)) / 1000 : 0;
        pRightGauge = yM < h2M ? (st.rho2 * G * (h2M - yM)) / 1000 : 0;
      }
      const equalLevel = Math.abs(pLeftGauge - pRightGauge) < 0.015;

      lab.queueLabel(`Sol Sıvı Basıncı: ${fmt(pLeftGauge, 2)} kPa`, -armX - 11, refY + 5, { color: PALETTE.cyan });
      lab.queueLabel(`Sağ Sıvı Basıncı: ${fmt(pRightGauge, 2)} kPa`, armX + 11, refY + 5, { color: PALETTE.amber });
      lab.queueLabel(
        equalLevel
          ? `Referans (${fmt(refY, 1)} cm): Sol ve Sağ Basınç Eşit`
          : `Referans (${fmt(refY, 1)} cm): Sağ Kolda Basınç Daha Yüksek`,
        0,
        66,
        { color: equalLevel ? PALETTE.emerald : PALETTE.red }
      );
      ctx.restore();
    },
    measure(st) {
      const h1M = st.h1 / 100;
      const h2 = st.h1 * (st.rho1 / Math.max(1, st.rho2));
      const h2M = h2 / 100;
      const yM = (st.refY ?? 0) / 100;
      let pLeft = 0;
      let pRight = 0;
      if (yM <= 0) {
        pLeft = (st.rho1 * G * (h1M - yM)) / 1000;
        pRight = (st.rho2 * G * h2M + st.rho1 * G * (-yM)) / 1000;
      } else {
        pLeft = yM < h1M ? (st.rho1 * G * (h1M - yM)) / 1000 : 0;
        pRight = yM < h2M ? (st.rho2 * G * (h2M - yM)) / 1000 : 0;
      }
      return {
        metrics: [
          { label: 'Sağ Kol Yüksekliği', value: fmt(h2, 1), unit: 'cm' },
          { label: 'Sol Basınç (Ref.)', value: fmt(pLeft, 2), unit: 'kPa' },
          { label: 'Sağ Basınç (Ref.)', value: fmt(pRight, 2), unit: 'kPa' },
          { label: 'Basınç Farkı', value: fmt(Math.abs(pRight - pLeft), 2), unit: 'kPa' }
        ],
        headers: ['h₁ (cm)', 'ρ₁ (kg/m³)', 'ρ₂ (kg/m³)', 'h₂ (cm)', 'Ref. Seviye (cm)', 'P_sol (kPa)', 'P_sağ (kPa)'],
        row: [fmt(st.h1, 1), fmt(st.rho1, 0), fmt(st.rho2, 0), fmt(h2, 1), fmt(st.refY ?? 0, 1), fmt(pLeft, 2), fmt(pRight, 2)],
        plot: {
          title: 'Sağ Kol Yüksekliği – Sağ Sıvı Özkütlesi',
          xLabel: 'Sağ Sıvı Özkütlesi (kg/m³)',
          yLabel: 'Sağ Kol Yüksekliği (cm)',
          xMin: 550,
          xMax: 1000,
          yMin: 0,
          yMax: Math.ceil(st.h1 * (st.rho1 / 550) * 1.12),
          color: PALETTE.amber,
          curveFn: (rho2) => st.h1 * (st.rho1 / Math.max(100, rho2)),
          point: { x: st.rho2, y: h2 }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.3.4-manometre — Açık ve Kapalı Uçlu Manometre
   * ========================================================================= */
  {
    code: 'FİZ.9.3.4-manometre',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Açık ve Kapalı Uçlu Manometre',
    relatedCodes: ['FİZ.9.3.4', 'FİZ.9.3.3'],
    skill: 'FBAB7 • Ölçme ve Deneysel Modelleme',
    outcome: 'Açık ve kapalı uçlu manometrelerin çalışma ilkelerini karşılaştırır; dış hava basıncı ve manometre sıvısının yoğunluğunun kollar arasındaki seviye farkına etkisini yorumlar.',
    context: 'Kapalı kaptaki gaz basıncının cıvalı veya sulu, açık ve kapalı uçlu manometrelerle ölçülmesi.',
    steps: [
      'Tahmin Et: Açık ve kapalı uçlu iki manometreyi aynı gaz tüpüyle yüksek bir dağa çıkarsan hangisinin sıvı seviye farkı değişir?',
      'Gözle: Gaz basıncını sabit tutup her iki manometre tipinde dış basıncı (rakımı) ve sıvı türünü değiştirerek seviye farkı Δh’yi kaydet.',
      'Açıkla: Açık uçlu ve kapalı uçlu manometrelerde Δh’nin neden farklı davrandığını dış atmosfer basıncıyla ilişkilendirerek açıkla.'
    ],
    misconception: 'Kapalı uçlu bir manometrenin yüksek bir dağa çıkarıldığında seviye farkının değişeceği sanılır. Oysa kapalı kolda vakum bulunduğundan dış atmosfer basıncı sıvıya etki etmez ve ölçüm yalnızca kapalı kaptaki gaz basıncına bağlıdır.',
    boundary: 'Kapalı uçta ideal vakum kabul edilir; gaz sıcaklığı sabittir ve boru hacmi balon hacmine göre ihmal edilir.',
    legend: [
      { color: PALETTE.orange, label: 'Kapalı Kaptaki Gaz' },
      { color: PALETTE.slate, label: 'Cıva / Manometre Sıvısı' },
      { color: PALETTE.blue, label: 'Açık Hava Basıncı' }
    ],
    controls: [
      {
        id: 'mode',
        label: 'Manometre Tipi',
        type: 'select',
        default: 'open',
        options: [
          { value: 'open', label: 'Açık Uçlu Manometre' },
          { value: 'closed', label: 'Kapalı Uçlu (Vakumlu)' }
        ]
      },
      {
        id: 'fluid',
        label: 'Manometre Sıvısı',
        type: 'select',
        default: 'hg',
        options: [
          { value: 'hg', label: 'Cıva (13600 kg/m³)' },
          { value: 'water', label: 'Su (1000 kg/m³)' }
        ]
      },
      { id: 'pGas', label: 'Gaz Basıncı', min: 40, max: 160, step: 1, default: 120, unit: 'kPa' },
      { id: 'pAtm', label: 'Dış Basınç (Rakım)', min: 60, max: 105, step: 1, default: 101, unit: 'kPa' }
    ],
    presets: [
      { label: 'Deniz Seviyesi · Yüksek Gaz', values: { mode: 'open', fluid: 'hg', pGas: 128, pAtm: 101 } },
      { label: 'Düşük Basınçlı Gaz', values: { mode: 'open', fluid: 'hg', pGas: 76, pAtm: 101 } },
      { label: 'Yüksek Dağ · Açık Uçlu', values: { mode: 'open', fluid: 'hg', pGas: 100, pAtm: 70 } },
      { label: 'Kapalı Uçlu · Cıva', values: { mode: 'closed', fluid: 'hg', pGas: 101, pAtm: 70 } }
    ],
    probe: {
      question: 'Sabit sıcaklıktaki gaz dolu bir kaba bağlı kapalı uçlu (vakumlu) manometre deniz seviyesinden yüksek bir dağın zirvesine çıkarılırsa koldaki cıva seviye farkı nasıl değişir?',
      options: [
        'Artar; çünkü dış basınç azalmıştır.',
        'Azalır; çünkü hava seyrekleşmiştir.',
        'Değişmez; dış basınç sıvıya etki etmez.',
        'Sıfırlanır.'
      ],
      correct: 2,
      explanation: 'Kapalı uçlu manometrenin sağ kolu dış atmosfere kapalıdır ve üst kısmında vakum bulunur. Bu nedenle rakım değişse de dış hava basıncı sıvı sütununa ulaşamaz ve seviye farkı değişmez.'
    },
    init(st) {
      st.particles = Array.from({ length: 28 }, (_, i) => {
        const a = (i * 2.39996) % (Math.PI * 2);
        const r = 0.25 + ((i * 0.37) % 0.65);
        return {
          x: Math.cos(a) * r,
          y: Math.sin(a) * r,
          vx: Math.cos(a * 1.7 + 0.5) * 1.1,
          vy: Math.sin(a * 1.3 + 0.9) * 1.1
        };
      });
    },
    onControlChange() {},
    update(st, dt) {
      const speedMul = 0.65 + (st.pGas / 160) * 1.5;
      for (const p of st.particles) {
        p.x += p.vx * dt * speedMul;
        p.y += p.vy * dt * speedMul;
        const r = Math.hypot(p.x, p.y);
        if (r > 0.86) {
          const nx = p.x / r;
          const ny = p.y / r;
          const dot = p.vx * nx + p.vy * ny;
          if (dot > 0) {
            p.vx -= 2 * dot * nx;
            p.vy -= 2 * dot * ny;
          }
          p.x = nx * 0.86;
          p.y = ny * 0.86;
        }
      }
    },
    render2D(lab, st) {
      lab.setView(0, -0.35, 14, 'm', 11.9);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;

      const rho = st.fluid === 'hg' ? CONST.rho_hg : CONST.rho_water;
      const pEffPa = st.mode === 'open' ? (st.pGas - st.pAtm) * 1000 : st.pGas * 1000;
      const dhMeters = pEffPa / (rho * G);
      const dhCm = dhMeters * 100;

      // Normalized visual column shift so both Hg and Water fit cleanly inside the U-tube
      const maxDhM = st.fluid === 'hg' ? 1.25 : 17.0;
      const halfShift = clamp((dhMeters / maxDhM) * 2.55, -2.2, 2.55);

      const bulbX = -3.9;
      const bulbY = 1.6;
      const bulbR = 1.55;
      const leftArmX = -0.3;
      const rightArmX = 2.6;
      const tubeR = 0.42;
      const botY = -3.3;
      const topY = 3.6;
      const midY = -0.2;

      const yLeft = clamp(midY - halfShift, botY + 0.6, topY - 0.8);
      const yRight = clamp(midY + halfShift, botY + 0.6, topY - 0.55);

      // Photorealistic laboratory workbench seated cleanly beneath the U-tube outer bend
      const outerBendR = (rightArmX - leftArmX) * 0.5 + tubeR;
      const benchY = botY - outerBendR - 0.1;
      lab.drawLabBench(benchY, -6.5, 6.5, { thickness: 0.38 });

      ctx.save();
      // Cast-iron laboratory retort stand + cradle ring supporting round-bottom flask
      const ringY = bulbY - bulbR + 0.06;
      lab.drawRetortStand(bulbX - 1.95, benchY, bulbY - benchY + 0.85, {
        footWidth: 2.35, footOffset: 0.72, rodWidth: 0.15,
        clamps: [{ y: ringY, toX: bulbX + 0.80 }]
      });
      const pRingL = S(bulbX - 0.86, ringY);
      const pRingR = S(bulbX + 0.86, ringY);
      ctx.strokeStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pRingL.x, pRingL.y); ctx.lineTo(pRingR.x, pRingR.y); ctx.stroke();

      // Graduated millimeter backing board between manometer U-tube arms + bench cradle
      const mMidX = (leftArmX + rightArmX) * 0.5;
      const mbTL = S(leftArmX + tubeR + 0.10, topY - 0.15);
      const mbBR = S(rightArmX - tubeR - 0.10, botY);
      const mbW = Math.max(14, mbBR.x - mbTL.x);
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(248, 250, 252, 0.92)';
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(71, 85, 105, 0.34)';
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, mbTL.x, mbTL.y, mbW, mbBR.y - mbTL.y, 4);
      ctx.fill();
      ctx.stroke();
      for (let gy = -3.0; gy <= 3.2; gy += 0.25) {
        const pt = S(mMidX, gy);
        const maj = Math.abs(gy - Math.round(gy)) < 1e-3;
        const tl = maj ? Math.min(11, mbW * 0.28) : Math.min(5, mbW * 0.14);
        ctx.strokeStyle = maj
          ? (isDark ? 'rgba(226,232,240,0.68)' : 'rgba(15,23,42,0.65)')
          : (isDark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.24)');
        ctx.lineWidth = maj ? 1.2 : 0.75;
        ctx.beginPath();
        ctx.moveTo(mbTL.x + 1, pt.y); ctx.lineTo(mbTL.x + 1 + tl, pt.y);
        ctx.moveTo(mbBR.x - 1, pt.y); ctx.lineTo(mbBR.x - 1 - tl, pt.y);
        ctx.stroke();
      }
      const ucL = S(leftArmX - tubeR - 0.25, benchY);
      const ucR = S(rightArmX + tubeR + 0.25, benchY);
      ctx.fillStyle = isDark ? '#334155' : '#64748b';
      drawRoundedRect(ctx, ucL.x, ucL.y - 7, ucR.x - ucL.x, 7, 2.5);
      ctx.fill();

      // Gas color based on pressure + gaz molekülleri kinetik titreşimi
      const pNorm = clamp((st.pGas - 40) / 120, 0, 1);
      const gasFill = isDark
        ? `rgba(${Math.round(56 + pNorm * 190)}, ${Math.round(189 - pNorm * 95)}, ${Math.round(248 - pNorm * 195)}, 0.28)`
        : `rgba(${Math.round(56 + pNorm * 190)}, ${Math.round(165 - pNorm * 85)}, ${Math.round(235 - pNorm * 185)}, 0.24)`;
      const gasDotColor = pNorm > 0.55 ? PALETTE.orange : PALETTE.cyan;
      {
        const pBulb = S(bulbX, bulbY);
        const brPx = bulbR * sc * 0.72;
        const gt = (st.t || 0) * (1.8 + pNorm * 3.2);
        const nGas = Math.round(8 + pNorm * 12);
        ctx.fillStyle = gasDotColor;
        for (let gi = 0; gi < nGas; gi++) {
          const ang = gi * 2.39996 + gt * (0.4 + (gi % 3) * 0.25);
          const rr = brPx * (0.18 + 0.72 * (((gi * 37) % 100) / 100));
          ctx.beginPath();
          ctx.arc(pBulb.x + Math.cos(ang) * rr, pBulb.y + Math.sin(ang) * rr, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw connecting glass neck from bulb to left U-tube arm
      const neckL = S(bulbX + bulbR * 0.88, bulbY);
      const neckMid = S(leftArmX, bulbY);
      const neckDown = S(leftArmX, yLeft);

      // U-tube clip path (left arm rises to elbow top bulbY + tubeR * 0.55 so neck joins seamlessly)
      const neckHalfH = tubeR * 0.55;
      const drawUTubePath = () => {
        const pLT = S(leftArmX, bulbY + neckHalfH);
        const pLB = S(leftArmX, botY);
        const pRB = S(rightArmX, botY);
        const pRT = S(rightArmX, topY);
        const cB = S((leftArmX + rightArmX) * 0.5, botY);
        const outerR = ((rightArmX - leftArmX) * 0.5 + tubeR) * sc;
        const innerR = ((rightArmX - leftArmX) * 0.5 - tubeR) * sc;
        ctx.beginPath();
        ctx.moveTo(pLT.x - tubeR * sc, pLT.y);
        ctx.lineTo(pLB.x - tubeR * sc, pLB.y);
        ctx.arc(cB.x, cB.y, outerR, Math.PI, 0, true);
        ctx.lineTo(pRT.x + tubeR * sc, pRT.y);
        if (st.mode === 'closed') {
          ctx.arc(pRT.x, pRT.y, tubeR * sc, 0, Math.PI, true);
        } else {
          ctx.lineTo(pRT.x - tubeR * sc, pRT.y);
        }
        ctx.lineTo(pRB.x - tubeR * sc, pRB.y);
        ctx.arc(cB.x, cB.y, innerR, 0, Math.PI, false);
        ctx.lineTo(pLT.x + tubeR * sc, pLT.y);
        ctx.closePath();
      };

      // Fill interior of U-tube
      ctx.save();
      drawUTubePath();
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)';
      ctx.fill();
      ctx.clip();

      // Gas filling left arm above yLeft
      const pLTopBox = S(leftArmX - tubeR - 0.1, bulbY + neckHalfH + 0.1);
      const pLBotBox = S(leftArmX + tubeR + 0.1, yLeft);
      ctx.fillStyle = gasFill;
      ctx.fillRect(pLTopBox.x, pLTopBox.y, pLBotBox.x - pLTopBox.x, pLBotBox.y - pLTopBox.y);

      // Liquid filling U-tube
      const liqGrad = ctx.createLinearGradient(0, S(0, Math.max(yLeft, yRight)).y, 0, S(0, botY - tubeR).y);
      if (st.fluid === 'hg') {
        liqGrad.addColorStop(0, isDark ? '#cbd5e1' : '#94a3b8');
        liqGrad.addColorStop(0.5, isDark ? '#94a3b8' : '#64748b');
        liqGrad.addColorStop(1, isDark ? '#475569' : '#334155');
      } else {
        liqGrad.addColorStop(0, isDark ? '#22d3ee' : '#0ea5e9');
        liqGrad.addColorStop(1, isDark ? '#0284c7' : '#0369a1');
      }
      ctx.fillStyle = liqGrad;
      const pMidSplit = S((leftArmX + rightArmX) * 0.5, 0);
      const pBottomBound = S(rightArmX + tubeR + 0.2, botY - 2.5);
      const pLeftLiq = S(leftArmX - tubeR - 0.2, yLeft);
      const pRightLiq = S((leftArmX + rightArmX) * 0.5, yRight);
      ctx.fillRect(pLeftLiq.x, pLeftLiq.y, pMidSplit.x - pLeftLiq.x, pBottomBound.y - pLeftLiq.y);
      ctx.fillRect(pRightLiq.x, pRightLiq.y, pBottomBound.x - pRightLiq.x, pBottomBound.y - pRightLiq.y);

      // Scientifically accurate meniscus curvature: Hg convex (cohesion > adhesion), water concave (adhesion > cohesion)
      const isHg = st.fluid === 'hg';
      const menCurve = isHg ? -6.2 : 5.4;
      for (const [ax, ay] of [[leftArmX, yLeft], [rightArmX, yRight]]) {
        const pML = S(ax - tubeR, ay);
        const pMR = S(ax + tubeR, ay);
        const pmx = (pML.x + pMR.x) * 0.5;
        if (isHg) {
          ctx.fillStyle = isDark ? '#cbd5e1' : '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(pML.x, pML.y + 1);
          ctx.quadraticCurveTo(pmx, pML.y + menCurve, pMR.x, pMR.y + 1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = isHg ? '#f8fafc' : '#cffafe';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(pML.x, pML.y + (isHg ? 1 : -1.5));
        ctx.quadraticCurveTo(pmx, pML.y + menCurve, pMR.x, pMR.y + (isHg ? 1 : -1.5));
        ctx.stroke();
      }
      // Subtle specular glass & metallic mercury longitudinal sheen stripe inside both tubes
      for (const ax of [leftArmX, rightArmX]) {
        const pg = S(ax - tubeR * 0.56, topY);
        const pgb = S(ax - tubeR * 0.56, botY);
        ctx.fillStyle = isHg ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.24)';
        ctx.fillRect(pg.x, pg.y, Math.max(2, tubeR * 0.30 * sc), pgb.y - pg.y);
      }
      if (st.mode === 'closed' && yRight < topY - 0.55) {
        const pVac = S(rightArmX, (yRight + topY) * 0.5);
        ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.55)';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BOŞLUK', pVac.x, pVac.y);
      }
      ctx.restore();

      // Connecting glass pipe from bulb to left arm (continuous elbow without blocking glass wall)
      const pNeckTop = S(leftArmX - tubeR, bulbY + neckHalfH);
      const pNeckBot = S(leftArmX - tubeR, bulbY - neckHalfH);
      ctx.fillStyle = gasFill;
      ctx.fillRect(neckL.x - 4, pNeckTop.y, (pNeckTop.x - neckL.x) + tubeR * sc * 0.4, pNeckBot.y - pNeckTop.y);

      // U-tube glass outline with open left-arm neck mouth
      const pLT = S(leftArmX, bulbY + neckHalfH);
      const pLB = S(leftArmX, botY);
      const pRB = S(rightArmX, botY);
      const pRT = S(rightArmX, topY);
      const cB = S((leftArmX + rightArmX) * 0.5, botY);
      const outerR = ((rightArmX - leftArmX) * 0.5 + tubeR) * sc;
      const innerR = ((rightArmX - leftArmX) * 0.5 - tubeR) * sc;
      ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.78)' : 'rgba(51, 65, 85, 0.82)';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      // Top of neck -> top of left elbow -> inner wall down -> bottom bend -> right outer -> right top -> inner right -> bottom bend -> outer left up to bottom of neck -> bulb
      ctx.moveTo(neckL.x, pNeckTop.y);
      ctx.lineTo(pLT.x + tubeR * sc, pNeckTop.y);
      ctx.lineTo(pLB.x + tubeR * sc, pLB.y);
      ctx.arc(cB.x, cB.y, innerR, Math.PI, 0, true);
      ctx.lineTo(pRT.x - tubeR * sc, pRT.y);
      if (st.mode === 'closed') {
        ctx.arc(pRT.x, pRT.y, tubeR * sc, Math.PI, 0, false);
      } else {
        ctx.moveTo(pRT.x + tubeR * sc, pRT.y);
      }
      ctx.lineTo(pRB.x + tubeR * sc, pRB.y);
      ctx.arc(cB.x, cB.y, outerR, 0, Math.PI, false);
      ctx.lineTo(pNeckBot.x, pNeckBot.y);
      ctx.lineTo(neckL.x, pNeckBot.y);
      ctx.stroke();

      // Spherical gas bulb
      const pBulb = S(bulbX, bulbY);
      const bulbGrad = ctx.createRadialGradient(
        pBulb.x - bulbR * 0.3 * sc,
        pBulb.y - bulbR * 0.3 * sc,
        bulbR * 0.1 * sc,
        pBulb.x,
        pBulb.y,
        bulbR * sc
      );
      bulbGrad.addColorStop(0, isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.75)');
      bulbGrad.addColorStop(1, gasFill);
      ctx.beginPath();
      ctx.arc(pBulb.x, pBulb.y, bulbR * sc, 0, Math.PI * 2);
      ctx.fillStyle = bulbGrad;
      ctx.fill();
      // Slim ground-glass & PTFE laboratory stopcock plug on connecting neck
      const pValve = S((bulbX + bulbR + leftArmX - tubeR) * 0.5, bulbY);
      ctx.save();
      ctx.fillStyle = isDark ? '#475569' : '#e2e8f0';
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pValve.x - 5.2, pValve.y - 6.8);
      ctx.lineTo(pValve.x + 5.2, pValve.y - 6.8);
      ctx.lineTo(pValve.x + 4.0, pValve.y + 6.8);
      ctx.lineTo(pValve.x - 4.0, pValve.y + 6.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Stem & slim muted petrol-teal PTFE T-handle
      ctx.fillStyle = isDark ? '#14b8a6' : '#0f6b63';
      ctx.fillRect(pValve.x - 1.8, pValve.y - 11, 3.6, 4.5);
      drawRoundedRect(ctx, pValve.x - 8, pValve.y - 13.5, 16, 3.8, 1.8);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#5eead4' : '#0b4f4a';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      if (st.mode === 'open') {
        const pOpenRim = S(rightArmX, topY);
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(pOpenRim.x - (tubeR + 0.14) * sc, pOpenRim.y);
        ctx.lineTo(pOpenRim.x + (tubeR + 0.14) * sc, pOpenRim.y);
        ctx.stroke();
      }
      // Curved crescent reflection arc on round-bottom glass flask
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.54)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(pBulb.x, pBulb.y, bulbR * 0.82 * sc, Math.PI * 1.08, Math.PI * 1.40);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.82)' : 'rgba(51, 65, 85, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Animated gas particles inside bulb
      ctx.fillStyle = gasDotColor;
      for (const p of st.particles) {
        const px = pBulb.x + p.x * bulbR * sc;
        const py = pBulb.y - p.y * bulbR * sc;
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Level dashed guide lines & vertical Δh bracket
      const pLGuide = S(leftArmX + tubeR, yLeft);
      const pRGuide = S(rightArmX + tubeR + 1.1, yLeft);
      const pRTopGuide = S(rightArmX + tubeR + 1.1, yRight);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pLGuide.x, pLGuide.y);
      ctx.lineTo(pRGuide.x, pRGuide.y);
      ctx.moveTo(S(rightArmX + tubeR, yRight).x, pRTopGuide.y);
      ctx.lineTo(pRTopGuide.x, pRTopGuide.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vertical Δh arrow/bracket
      const brX = pRGuide.x - 4;
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(brX, pRGuide.y);
      ctx.lineTo(brX, pRTopGuide.y);
      ctx.moveTo(brX - 5, pRGuide.y);
      ctx.lineTo(brX + 5, pRGuide.y);
      ctx.moveTo(brX - 5, pRTopGuide.y);
      ctx.lineTo(brX + 5, pRTopGuide.y);
      ctx.stroke();

      // Atmospheric pressure vector arrows if open-end mode
      if (st.mode === 'open' && lab.showVectors) {
        const atmLen = 0.65 + (st.pAtm / 105) * 0.82;
        lab.drawVector(rightArmX, topY + atmLen + 0.34, 0, -atmLen, {
          color: PALETTE.blue,
          label: ''
        });
        lab.queueLabel(`P₀: ${fmt(st.pAtm, 0)} kPa`, rightArmX + 1.65, topY + atmLen * 0.5 + 0.42, {
          color: PALETTE.blue
        });
      } else if (st.mode === 'closed') {
        lab.queueLabel('Vakum (0 kPa)', rightArmX + 0.1, topY + 0.75, { color: PALETTE.violet });
      }

      const dhLabel = st.fluid === 'hg'
        ? `Δh: ${fmt(dhCm, 1)} cm Hg`
        : `Δh: ${fmt(dhMeters, 2)} m Su`;
      lab.queueLabel(dhLabel, rightArmX + 2.35, (yLeft + yRight) * 0.5, { color: PALETTE.amber });
      lab.queueLabel(`Gaz: ${fmt(st.pGas, 0)} kPa`, bulbX, bulbY - bulbR - 0.55, { color: PALETTE.orange });

      const statusMsg = st.mode === 'closed'
        ? 'Kapalı Uçlu: Dış Basınçtan Bağımsız Ölçüm'
        : dhMeters > 0.002
          ? 'Açık Uçlu: Gaz Basıncı Dış Basınçtan Büyük'
          : dhMeters < -0.002
            ? 'Açık Uçlu: Gaz Basıncı Dış Basınçtan Küçük'
            : 'Açık Uçlu: Gaz ve Dış Basınç Dengede';
      lab.queueLabel(statusMsg, -1.8, 4.35, { color: isDark ? '#e2e8f0' : '#1e293b' });

      ctx.restore();
      lab.registerScrubHandle(
        'mano_pgas',
        -3.6,
        -0.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.pGas;
          st.pGas = clamp(Math.round(base - dyPx * 0.6), 40, 160);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Gaz basıncı', getValue: () => st.pGas }
      );
      if (st.mode === 'open') {
        lab.registerScrubHandle(
          'mano_patm',
          1.6,
          2.2,
          (_dxPx, dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : st.pAtm;
            st.pAtm = clamp(Math.round(base - dyPx * 0.3), 60, 105);
            this?.onControlChange?.(st);
            st.syncUI?.();
          },
          { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Açık hava basıncı', getValue: () => st.pAtm }
        );
      }
    },
    measure(st) {
      const rho = st.fluid === 'hg' ? CONST.rho_hg : CONST.rho_water;
      const pEffPa = st.mode === 'open' ? (st.pGas - st.pAtm) * 1000 : st.pGas * 1000;
      const dhMeters = pEffPa / (rho * G);
      const dhCm = dhMeters * 100;
      const useCm = st.fluid === 'hg';
      const dhDisplay = useCm ? dhCm : dhMeters;
      const dhUnit = useCm ? 'cm' : 'm';
      // Approximate altitude from barometric formula for context
      const altMeters = Math.max(0, Math.round(44330 * (1 - Math.pow(clamp(st.pAtm / 101.325, 0.2, 1.05), 1 / 5.255))));

      return {
        metrics: [
          { label: 'Seviye Farkı (Δh)', value: fmt(dhDisplay, useCm ? 1 : 2), unit: dhUnit },
          { label: 'Gaz Basıncı', value: fmt(st.pGas, 0), unit: 'kPa' },
          { label: 'Dış Basınç', value: fmt(st.pAtm, 0), unit: 'kPa' },
          { label: 'Yaklaşık Rakım', value: fmt(altMeters, 0), unit: 'm' }
        ],
        headers: ['Tip', 'Sıvı', 'P_gaz (kPa)', 'P₀ (kPa)', `Δh (${dhUnit})`],
        row: [
          st.mode === 'open' ? 'Açık Uçlu' : 'Kapalı Uçlu',
          st.fluid === 'hg' ? 'Cıva' : 'Su',
          fmt(st.pGas, 0),
          fmt(st.pAtm, 0),
          fmt(dhDisplay, useCm ? 1 : 2)
        ],
        plot: {
          title: 'Seviye Farkı – Gaz Basıncı',
          xLabel: 'Gaz Basıncı (kPa)',
          yLabel: useCm ? 'Seviye Farkı Δh (cm)' : 'Seviye Farkı Δh (m)',
          xMin: 40,
          xMax: 160,
          yMin: st.mode === 'open' ? (useCm ? -60 : -8) : 0,
          yMax: useCm ? 130 : 18,
          color: PALETTE.orange,
          curveFn: (pg) => {
            const dp = st.mode === 'open' ? (pg - st.pAtm) * 1000 : pg * 1000;
            const m = dp / (rho * G);
            return useCm ? m * 100 : m;
          },
          point: { x: st.pGas, y: dhDisplay }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.3.5-tasirma — Taşırma Kabı ve Terazide Ağırlaşma
   * ========================================================================= */
  {
    code: 'FİZ.9.3.5-tasirma',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Taşırma Kabı ve Terazide Ağırlaşma',
    relatedCodes: ['FİZ.9.3.5', 'FİZ.9.3.6'],
    skill: 'FBAB9 • Bilimsel Muhakeme ve Modelleme',
    outcome: 'Taşma seviyesine kadar dolu bir kaba bırakılan yüzen, askıda kalan ve batan cisimlerin kabın toplam ağırlığında oluşturduğu değişimi taşan sıvı ağırlığıyla ilişkilendirerek analiz eder.',
    context: 'İki hassas dijital terazi üzerinde taşırma kabı ve toplama kabında ağırlık değişiminin ölçülmesi.',
    steps: [
      'Tahmin Et: Ağzına kadar dolu bir taşırma kabına yüzen, askıda kalan ve batan cisimler bırakılırsa kap her durumda ağırlaşır mı?',
      'Gözle: Bırakma biçimini ve cisim özkütlesini değiştirerek taşan sıvı ağırlığı ile terazi/baskül artışını üç durum için de karşılaştır.',
      'Açıkla: Hangi durumlarda kabın kütlesinin değişmediğini, batan cisimde ağırlaşmanın neden cismin ağırlığından küçük kaldığını açıkla.'
    ],
    misconception: 'Taşırma kabına herhangi bir cisim bırakıldığında kabın her zaman cismin ağırlığı kadar ağırlaşacağı sanılır. Oysa yüzen ve askıda kalan cisimler kendi ağırlıkları kadar sıvıyı taşırdıkları için kapta ağırlaşma olmaz; yalnızca batan cisimler kapta net ağırlaşma oluşturur.',
    boundary: 'Taşırma kabı başlangıçta tam taşma seviyesine kadar doludur; sıçrama ve yüzey gerilimi kayıpları ihmal edilir.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık (G)' },
      { color: PALETTE.emerald, label: 'Kaldırma (Fₖ)' },
      { color: PALETTE.violet, label: 'Taban Tepkisi (N)' },
      { color: PALETTE.red, label: 'İp Gerilmesi (T)' }
    ],
    controls: [
      {
        id: 'mode',
        label: 'Bırakma Biçimi',
        type: 'select',
        default: 'free',
        options: [
          { value: 'free', label: 'Serbest Bırakma' },
          { value: 'tethered', label: 'Tabana İple Bağlı' }
        ]
      },
      { id: 'rhoObj', label: 'Cisim Özkütlesi', min: 300, max: 2600, step: 50, default: 1600, unit: 'kg/m³' },
      { id: 'rhoFluid', label: 'Sıvı Özkütlesi', min: 800, max: 1400, step: 50, default: 1000, unit: 'kg/m³' },
      { id: 'volL', label: 'Cisim Hacmi', min: 0.5, max: 3.0, step: 0.1, default: 1.5, unit: 'L' }
    ],
    presets: [
      { label: 'Yüzen Cisim (Ağırlaşma Yok)', values: { mode: 'free', rhoObj: 600, rhoFluid: 1000, volL: 1.5 } },
      { label: 'Askıda Cisim (Ağırlaşma Yok)', values: { mode: 'free', rhoObj: 1000, rhoFluid: 1000, volL: 1.5 } },
      { label: 'Batan Cisim (Ağırlaşma Var)', values: { mode: 'free', rhoObj: 1800, rhoFluid: 1000, volL: 1.5 } },
      { label: 'İple Bağlı Hafif Cisim', values: { mode: 'tethered', rhoObj: 500, rhoFluid: 1000, volL: 1.5 } }
    ],
    probe: {
      question: 'Ağzına kadar su dolu bir taşırma kabına suda yüzen bir tahta blok yavaşça bırakılıyor. Taşan su başka bir kaba aktığına göre taşırma kabının bulunduğu terazinin gösterdiği değer nasıl değişir?',
      options: [
        'Bloğun ağırlığı kadar artar.',
        'Değişmez; çünkü yüzen cisim kendi ağırlığı kadar suyu taşırır.',
        'Bloğun ağırlığının yarısı kadar artar.',
        'Taşan suyun ağırlığı kadar azalır.'
      ],
      correct: 1,
      explanation: 'Yüzen bir cisme etki eden kaldırma kuvveti cismin ağırlığına eşittir. Arşimet ilkesi gereği taşan sıvının ağırlığı da kaldırma kuvvetine eşit olduğundan kaba giren ağırlık ile kaptan taşan ağırlık birbirini tam olarak dengeler.'
    },
    init(st) {
      st.dropProg = 0;
      st.streamPhase = 0;
      st.maxSubFrac = 0;
      st._dragging = false;
      st._dragX = 5.9;
      st._dragY = -3.0;
      st._drag3DX = null;
      st._drag3DY = null;
      st.finished = false;
    },
    onControlChange(st, reason) {
      if (reason === 'scrub') return;
      st._dragging = false;
      st._drag3DX = null;
      st._drag3DY = null;
      st.dropProg = 0;
      st.streamPhase = 0;
      st.maxSubFrac = 0;
      st.finished = false;
    },
    update(st, dt) {
      if (st._dragging) return;
      const safeDt = Math.max(0, Number(dt) || 0);
      if ((st.dropProg || 0) <= 1e-4 && safeDt > 0) {
        st.maxSubFrac = 0;
      }
      st.dropProg = clamp((st.dropProg || 0) + safeDt * 0.68, 0, 1);
      st.streamPhase += safeDt * 9.0;
      if (st.dropProg >= 1) st.finished = true;
    },
    render2D(lab, st) {
      lab.setView(0.15, -0.3, 14.8, 'm', 10.6);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;

      const V = st.volL * 1e-3;
      const gObj = st.rhoObj * V * G;
      const tethered = st.mode === 'tethered';
      const freeFrac = clamp(st.rhoObj / Math.max(1, st.rhoFluid), 0, 1);
      const submergedFrac = tethered ? 1.0 : freeFrac;
      const vSub = V * submergedFrac;
      const gOut = st.rhoFluid * vSub * G;
      const dG1 = gObj - gOut;

      // Initial vessel weight large enough that max overflow (1400 kg/m³ × 3 L ≈ 41.2 N) never drives Scale 1 negative
      const tare1 = 80.0;
      const tare2 = 5.0;
      const prog = clamp(st.dropProg ?? 0, 0, 1);
      const carryEnd = 0.28;

      // Vessel, catchment beaker & bench geometry in world coordinates
      const vCx = -2.2;
      const vW = 4.2;
      const vBot = -2.1;
      const vSpoutY = 1.15;
      const vTop = 2.05;
      const bCx = 3.2;
      const bW = 2.5;
      const bBot = -2.1;
      const bTop = 0.35;
      const benchObjX = 5.9;
      const scaleBodyH = 58;
      const scaleTotalDropPx = 8 + 5 + scaleBodyH; // panOffset(8) + stem(5) + body(58)
      const benchY = vBot - scaleTotalDropPx / Math.max(1e-3, sc);

      // Compute instantaneous block position starting dry on the oak bench beside the scales
      const side = 0.88 + Math.cbrt(st.volL) * 0.42;
      const tetherTaut = tethered && st.rhoObj < st.rhoFluid;
      const isSunk = st.rhoObj > st.rhoFluid;
      const floatObjY = vSpoutY + side * (0.5 - freeFrac);
      let targetObjY;
      if (tetherTaut) {
        targetObjY = vBot + side * 0.5 + 0.72;
      } else if (st.rhoObj < st.rhoFluid) {
        targetObjY = floatObjY;
      } else if (Math.abs(st.rhoObj - st.rhoFluid) < 1) {
        targetObjY = (vBot + vSpoutY) * 0.5;
      } else {
        targetObjY = vBot + side * 0.5 + 0.04;
      }
      const mouthY = vSpoutY + side * 0.5 + 0.08;
      const benchRestY = benchY + side * 0.5;

      let objX = benchObjX;
      let objY = benchRestY;
      let onBench = false;
      let inTank = false;
      let tetherEngaged = false;
      if (st._dragging) {
        objX = Number.isFinite(st._dragX) ? st._dragX : benchObjX;
        objY = Number.isFinite(st._dragY) ? st._dragY : benchRestY;
        inTank = objX >= vCx - vW * 0.42 && objX <= vCx + vW * 0.42 && objY - side * 0.5 < vTop;
      } else if (prog <= 1e-4) {
        onBench = true;
      } else if (prog < carryEnd) {
        const t = prog / carryEnd;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const peakY = vTop + side * 0.5 + 0.62;
        objX = benchObjX + (vCx - benchObjX) * e;
        const baseY = benchRestY + (mouthY - benchRestY) * e;
        objY = baseY + Math.sin(Math.PI * e) * (peakY - (benchRestY + mouthY) * 0.5);
      } else {
        inTank = true;
        objX = vCx;
        const subP = (prog - carryEnd) / (1 - carryEnd);
        if (tetherTaut) {
          if (subP < 0.42) {
            const fP = 1 - Math.pow(1 - subP / 0.42, 2.2);
            objY = mouthY + (floatObjY - mouthY) * fP;
          } else {
            tetherEngaged = true;
            const tP = 1 - Math.pow(1 - (subP - 0.42) / 0.58, 2.2);
            objY = floatObjY + (targetObjY - floatObjY) * tP;
          }
        } else {
          const smoothP = 1 - Math.pow(1 - subP, 2.4);
          objY = mouthY + (targetObjY - mouthY) * smoothP;
        }
      }

      const curSubFrac = !inTank
        ? 0
        : prog >= 0.999 && !st._dragging
          ? submergedFrac
          : clamp((vSpoutY - (objY - side * 0.5)) / side, 0, 1);
      {
        const pReg = S(-6.6, 3.85);
        const regLbl = tethered && tetherTaut ? 'İple Bağlı Tam Batık' : st.rhoObj < st.rhoFluid ? 'Yüzüyor' : Math.abs(st.rhoObj - st.rhoFluid) < 1 ? 'Askıda' : 'Batıyor';
        drawInstrumentPill(ctx, pReg.x, pReg.y, 'Taşırma Dengesi', `${regLbl} · Taşan: ${fmt(gOut, 1)} N`, {
          accent: tethered ? PALETTE.violet : PALETTE.cyan,
          dark: isDark,
          align: 'left'
        });
      }
      const prevMaxSub = clamp(st.maxSubFrac || 0, 0, 1);
      const overflowFrac = Math.max(prevMaxSub, curSubFrac);
      st.maxSubFrac = overflowFrac;
      const visSpoutY = vSpoutY - Math.max(0, overflowFrac - curSubFrac) * st.volL * 0.12;
      const curVSub = V * curSubFrac;
      const overflowVol = V * overflowFrac;
      const curGOut = st.rhoFluid * overflowVol * G;
      const curFBuoy = st.rhoFluid * curVSub * G;
      const floorGap = (objY - side * 0.5) - (vBot + 0.04);
      const contactFrac = !inTank || st._dragging ? 0 : (prog >= 0.995 ? 1 : clamp(1 - floorGap / 0.14, 0, 1));
      const curDG1Raw = onBench || !inTank
        ? -curGOut
        : st._dragging
          ? (curFBuoy - curGOut)
          : tetherTaut
            ? (tetherEngaged ? Math.min(0, gObj - curGOut) : 0)
            : (isSunk ? (gObj - curGOut) * contactFrac : 0);
      const curDG1 = Math.abs(curDG1Raw) < 0.005 ? 0 : curDG1Raw;
      const scale1Read = tare1 + curDG1;
      const scale2Read = tare2 + curGOut;

      // Photorealistic Oak Lab Bench directly beneath both scales and dry staging spot
      lab.drawLabBench(benchY, -6.8, 7.1, { thickness: 0.38, ticks: true });

      // Brushed stainless anti-spill tray strip under both scales & staging coaster pad
      ctx.save();
      const trL = S(-4.95, benchY);
      const trR = S(4.9, benchY);
      const trW = Math.max(80, trR.x - trL.x);
      const trG = ctx.createLinearGradient(0, trL.y - 5, 0, trL.y + 1);
      trG.addColorStop(0, isDark ? '#64748b' : '#cbd5e1');
      trG.addColorStop(0.55, isDark ? '#334155' : '#94a3b8');
      trG.addColorStop(1, isDark ? '#0f172a' : '#475569');
      ctx.fillStyle = trG;
      ctx.beginPath();
      ctx.roundRect(trL.x, trL.y - 4.5, trW, 5.5, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let ti = 0; ti < 6; ti++) {
        const bx = trL.x + 12 + ((trW - 24) * ti) / 5;
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(bx, trL.y - 1.8, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const padC = S(benchObjX, benchY);
      const padHalf = Math.max(22, side * sc * 0.62);
      ctx.fillStyle = isDark ? '#1e293b' : '#475569';
      ctx.beginPath();
      ctx.roundRect(padC.x - padHalf, padC.y - 4.5, padHalf * 2, 5, [2, 2, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.5)' : 'rgba(2, 132, 199, 0.58)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.save();

      // Digital Scale 1 (left, under overflow vessel)
      const pS1 = S(vCx, vBot);
      const s1W = vW * sc * 1.08;
      const dG1Color = Math.abs(curDG1) < 0.02
        ? (isDark ? PALETTE.emerald : '#047857')
        : curDG1 > 0
          ? (isDark ? PALETTE.red : '#b91c1c')
          : (isDark ? PALETTE.cyan : '#0e7490');
      const dG1Sign = curDG1 > 0.005 ? '+' : '';
      drawDigitalScale(
        ctx,
        pS1.x,
        pS1.y + 8,
        s1W,
        scaleBodyH,
        `${fmt(scale1Read, 2)} N`,
        `Değişim: ${dG1Sign}${fmt(curDG1, 2)} N`,
        dG1Color,
        isDark,
        ''
      );
      if (Array.isArray(lab._obstacles)) {
        lab._obstacles.push({ x: pS1.x - s1W * 0.52, y: pS1.y - 4, w: s1W * 1.04, h: scaleTotalDropPx + 10 });
      }

      // Digital Scale 2 (right, under catchment beaker)
      const pS2 = S(bCx, bBot);
      const s2W = bW * sc * 1.24;
      drawDigitalScale(
        ctx,
        pS2.x,
        pS2.y + 8,
        s2W,
        scaleBodyH,
        `${fmt(scale2Read, 2)} N`,
        `Taşan: +${fmt(curGOut, 2)} N`,
        isDark ? PALETTE.cyan : '#083344',
        isDark,
        ''
      );
      if (Array.isArray(lab._obstacles)) {
        lab._obstacles.push({ x: pS2.x - s2W * 0.52, y: pS2.y - 4, w: s2W * 1.04, h: scaleTotalDropPx + 10 });
      }

      // Scale captions cleanly below the lab bench
      const benchThickPx = Math.max(14, 0.38 * sc);
      const capY = S(0, benchY).y + benchThickPx + 13;
      ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.font = '600 11px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1. Terazi (Taşırma Kabı)', pS1.x, capY);
      ctx.fillText('2. Terazi (Toplama Kabı)', pS2.x, capY);

      // Brushed stainless weighing-pan rim strips with slim spacer necks seated on both scales
      for (const [panP, vesselW] of [[pS1, vW * sc], [pS2, bW * sc]]) {
        const panW = vesselW * 1.12;
        const neckW = Math.max(10, vesselW * 0.24);
        ctx.fillStyle = isDark ? '#475569' : '#64748b';
        ctx.fillRect(panP.x - neckW * 0.5, panP.y + 3.5, neckW, 5);
        const panG = ctx.createLinearGradient(panP.x - panW * 0.5, 0, panP.x + panW * 0.5, 0);
        panG.addColorStop(0, '#64748b');
        panG.addColorStop(0.35, '#e2e8f0');
        panG.addColorStop(0.7, '#94a3b8');
        panG.addColorStop(1, '#475569');
        ctx.fillStyle = panG;
        drawRoundedRect(ctx, panP.x - panW * 0.5, panP.y, panW, 4, 1.5);
        ctx.fill();
      }

      // Subtle dashed drop-zone guide above overflow vessel mouth while block is outside or dragged
      if (onBench || st._dragging) {
        const dzTL = S(vCx - side * 0.58, mouthY + side * 0.42);
        const dzBR = S(vCx + side * 0.58, vTop + 0.04);
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(2, 132, 199, 0.46)';
        ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.07)' : 'rgba(2, 132, 199, 0.06)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        drawRoundedRect(ctx, dzTL.x, dzTL.y, dzBR.x - dzTL.x, Math.max(22, dzBR.y - dzTL.y), 6);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? 'rgba(125, 211, 252, 0.85)' : 'rgba(3, 105, 161, 0.85)';
        ctx.font = '600 10px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Kaba bırakın', (dzTL.x + dzBR.x) * 0.5, (dzTL.y + Math.max(dzTL.y + 22, dzBR.y)) * 0.5);
        ctx.restore();
      }

      // Fluid inside overflow vessel (starts full to spout; lowers realistically if block is lifted after overflow)
      const pVL = S(vCx - vW * 0.5, visSpoutY);
      const pVR = S(vCx + vW * 0.5, vBot);
      const fluidAlpha = isDark ? 0.52 : 0.45;
      const fluidHex = st.rhoFluid >= 1200 ? '#8b5cf6' : st.rhoFluid <= 850 ? '#eab308' : '#06b6d4';
      const fluidHue = st.rhoFluid >= 1200
        ? `rgba(139, 92, 246, ${fluidAlpha + 0.06})`
        : st.rhoFluid <= 850
          ? `rgba(234, 179, 8, ${fluidAlpha})`
          : `rgba(6, 182, 212, ${fluidAlpha})`;
      ctx.fillStyle = fluidHue;
      ctx.fillRect(pVL.x + 2, pVL.y, pVR.x - pVL.x - 4, pVR.y - pVL.y - 2);

      // Collected overflow liquid height preserves cumulative overflowVol (never teleports uphill on lift-out)
      const fillRatio = clamp(overflowVol / 0.003, 0, 0.92);
      const bFillH = fillRatio * (bTop - bBot - 0.2);

      // Animated overflow stream pours only while water actively exceeds previous maximum displacement
      const spoutStart = S(vCx + vW * 0.5, vSpoutY);
      const spoutTip = S(vCx + vW * 0.5 + 1.45, vSpoutY - 0.42);
      const isPouring = (!st._dragging && prog > carryEnd && prog < 0.99 && curSubFrac > 0.01 && curSubFrac < submergedFrac - 0.004 && curSubFrac >= overflowFrac - 1e-4)
        || (st._dragging && overflowFrac > prevMaxSub + 1e-4);
      if (isPouring) {
        ctx.save();
        ctx.strokeStyle = `${fluidHex}d9`;
        ctx.lineWidth = clamp(3 + st.volL * 1.2, 3, 6.6);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(spoutStart.x, spoutStart.y);
        ctx.lineTo(spoutTip.x, spoutTip.y);
        const dropTarget = S(bCx - 0.1, bBot + Math.max(0.03, bFillH));
        ctx.quadraticCurveTo(spoutTip.x + 0.9 * sc, spoutTip.y + 0.25 * sc, dropTarget.x, dropTarget.y);
        ctx.stroke();
        const ripR = 5 + (st.streamPhase * 1.4) % 9;
        ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.55)' : 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(dropTarget.x, dropTarget.y, Math.min(ripR, bW * sc * 0.36), Math.max(1.8, ripR * 0.26), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle concave surface meniscus highlight on overflow vessel liquid
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.58)' : 'rgba(255, 255, 255, 0.76)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pVL.x + 2.5, pVL.y - 1.2);
      ctx.quadraticCurveTo((pVL.x + pVR.x) * 0.5, pVL.y + 2.2, pVR.x - 2.5, pVL.y - 1.2);
      ctx.stroke();
      ctx.restore();

      if (bFillH > 0.02) {
        const pBL = S(bCx - bW * 0.5, bBot + bFillH);
        const pBR = S(bCx + bW * 0.5, bBot);
        ctx.fillStyle = fluidHue;
        ctx.fillRect(pBL.x + 2, pBL.y, pBR.x - pBL.x - 4, pBR.y - pBL.y - 2);
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.58)' : 'rgba(255, 255, 255, 0.76)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pBL.x + 2.5, pBL.y - 1.0);
        ctx.quadraticCurveTo((pBL.x + pBR.x) * 0.5, pBL.y + 1.8, pBR.x - 2.5, pBL.y - 1.0);
        ctx.stroke();
        ctx.restore();
      }

      // Bottom anchor & tether string in tethered mode (attaches only once block is inside tank)
      if (tethered) {
        const pVesBot = S(vCx, vBot + 0.04);
        const showCord = inTank && !st._dragging && (tetherEngaged || (Math.abs(st.rhoObj - st.rhoFluid) < 1 && prog >= 0.92));
        if (showCord) {
          const pObjBot = S(objX, objY - side * 0.5);
          ctx.strokeStyle = tetherEngaged ? (isDark ? '#f8fafc' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b');
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(pObjBot.x, pObjBot.y);
          if (tetherEngaged) {
            ctx.lineTo(pVesBot.x, pVesBot.y);
          } else {
            ctx.quadraticCurveTo(pVesBot.x + 14, (pObjBot.y + pVesBot.y) * 0.5, pVesBot.x, pVesBot.y);
          }
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(pVesBot.x, pVesBot.y - 2, 4, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.fill();
      }

      // Soft contact shadow when resting dry on the oak lab bench
      if (onBench) {
        const pSh = S(objX, benchY);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(pSh.x, pSh.y + 1, side * sc * 0.54, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Photorealistic machined object block via LabCanvas2D (two-line label when narrow so text never overflows)
      const objColor = st.rhoObj < st.rhoFluid ? '#f59e0b' : Math.abs(st.rhoObj - st.rhoFluid) < 1 ? '#10b981' : '#6366f1';
      const blockPx = side * sc;
      lab.drawBlock(objX, objY, side, side, {
        color: objColor,
        label: blockPx >= 92 ? `${fmt(st.rhoObj, 0)} kg/m³` : ''
      });
      if (blockPx < 92 && blockPx >= 26) {
        const pObj = S(objX, objY);
        const maxTW = Math.max(16, blockPx - 8);
        const numFs = clamp(blockPx * 0.22, 8.5, 12.5);
        const unitFs = clamp(blockPx * 0.145, 7, 9);
        ctx.save();
        const padH = numFs + unitFs + 7;
        const padW = Math.min(blockPx - 4, Math.max(maxTW, 34) + 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
        ctx.beginPath();
        ctx.roundRect(pObj.x - padW * 0.5, pObj.y - padH * 0.5, padW, padH, 4);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${numFs.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillText(fmt(st.rhoObj, 0), pObj.x, pObj.y - unitFs * 0.55, maxTW);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.font = `600 ${unitFs.toFixed(1)}px "Outfit", system-ui, sans-serif`;
        drawRichCtxText(ctx, 'kg/m³', pObj.x, pObj.y + numFs * 0.58, maxTW);
        ctx.restore();
      }
      // Subtle liquid overlay & crisp meniscus strip across submerged portion of the block
      if (curSubFrac > 0.005) {
        const subTop = Math.min(visSpoutY, objY + side * 0.5);
        const subBot = objY - side * 0.5;
        const pSubTL = S(objX - side * 0.5, subTop);
        const pSubBR = S(objX + side * 0.5, subBot);
        ctx.save();
        ctx.fillStyle = `${fluidHex}38`;
        ctx.fillRect(pSubTL.x, pSubTL.y, pSubBR.x - pSubTL.x, Math.max(0, pSubBR.y - pSubTL.y));
        if (curSubFrac < 0.995) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(pSubTL.x - 1, pSubTL.y);
          ctx.lineTo(pSubBR.x + 1, pSubTL.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw glass walls of overflow vessel + spout + subtle specular glare
      const pVTL = S(vCx - vW * 0.5, vTop);
      const pVBL = S(vCx - vW * 0.5, vBot);
      const pVBR = S(vCx + vW * 0.5, vBot);
      const pVTR = S(vCx + vW * 0.5, vTop);
      const vGlare = ctx.createLinearGradient(pVTL.x + 6, 0, pVTL.x + 18, 0);
      vGlare.addColorStop(0, 'rgba(255,255,255,0.24)');
      vGlare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = vGlare;
      ctx.fillRect(pVTL.x + 6, pVTL.y + 6, 12, pVBL.y - pVTL.y - 12);

      ctx.strokeStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pVTL.x, pVTL.y);
      ctx.lineTo(pVBL.x, pVBL.y);
      ctx.lineTo(pVBR.x, pVBR.y);
      ctx.lineTo(spoutStart.x, spoutStart.y + 5);
      ctx.lineTo(spoutTip.x, spoutTip.y + 5);
      ctx.moveTo(spoutTip.x, spoutTip.y - 5);
      ctx.lineTo(spoutStart.x, spoutStart.y - 5);
      ctx.lineTo(pVTR.x, pVTR.y);
      ctx.stroke();

      // Draw catchment beaker walls
      const pBTL = S(bCx - bW * 0.5, bTop);
      const pBBL = S(bCx - bW * 0.5, bBot);
      const pBBR = S(bCx + bW * 0.5, bBot);
      const pBTR = S(bCx + bW * 0.5, bTop);
      ctx.beginPath();
      ctx.moveTo(pBTL.x, pBTL.y);
      ctx.lineTo(pBBL.x, pBBL.y);
      ctx.lineTo(pBBR.x, pBBR.y);
      ctx.lineTo(pBTR.x, pBTR.y);
      ctx.stroke();

      // Delicate volumetric graduation ticks along inner left glass walls & subtle right specular sheen
      const pBrimY = S(vCx - vW * 0.5, vSpoutY).y;
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.36)' : 'rgba(15, 31, 35, 0.32)';
      ctx.lineWidth = 1;
      for (let ti = 1; ti <= 6; ti++) {
        const vy = pVBL.y - ((pVBL.y - pBrimY) * ti) / 6;
        ctx.beginPath();
        ctx.moveTo(pVBL.x + 2, vy);
        ctx.lineTo(pVBL.x + (ti % 2 === 0 ? 10 : 6), vy);
        ctx.stroke();
      }
      const maxCatchFillH = (bTop - bBot - 0.2) * 0.92;
      ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.72)' : 'rgba(15, 23, 42, 0.65)';
      ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let lit = 1; lit <= 3; lit++) {
        const pt = S(bCx + bW * 0.5, bBot + (lit / 3) * maxCatchFillH);
        ctx.beginPath();
        ctx.moveTo(pt.x - 8, pt.y);
        ctx.lineTo(pt.x - 2, pt.y);
        ctx.stroke();
        ctx.fillText(`${lit}L`, pt.x + 4, pt.y);
      }
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(pVTR.x - 7, pVTR.y + 8, 3, Math.max(0, pVBR.y - pVTR.y - 16));
      ctx.fillRect(pBTL.x + 4, pBTL.y + 6, 4, Math.max(0, pBBL.y - pBTL.y - 12));
      ctx.fillRect(pBTR.x - 6, pBTR.y + 6, 2.5, Math.max(0, pBBR.y - pBTR.y - 12));
      ctx.restore();

      // Strictly proportional force vectors using one shared fScale (so G, Fₖ, N and T always visually balance)
      if (lab.showVectors !== false) {
        const nBench = onBench ? gObj : 0;
        const nFloor = !onBench && isSunk && contactFrac > 0.01 ? Math.max(0, gObj - curFBuoy) * contactFrac : 0;
        const nForce = nBench > 0 ? nBench : nFloor;
        const tForce = inTank && tetherEngaged && curFBuoy > gObj + 0.05 ? (curFBuoy - gObj) : 0;
        const restedOnSurface = onBench || (isSunk && contactFrac > 0.5);
        const gStartY = restedOnSurface ? objY + side * 0.34 : objY;
        const surfaceFloorY = onBench ? benchY : (vBot + 0.05);
        const maxDown = Math.max(0.55, gStartY - surfaceFloorY);
        let fScale = 1.28 / Math.max(15, gObj, curFBuoy, nForce, tForce);
        if (gObj > 0.1) fScale = Math.min(fScale, maxDown / gObj);
        if (tForce > 0.1) fScale = Math.min(fScale, Math.max(0.32, objY - side * 0.5 - (vBot + 0.05)) / tForce);
        const buoyY = objY - side * 0.5 + curSubFrac * side * 0.5;

        lab.drawVector(objX - side * 0.34, gStartY, 0, -gObj * fScale, { color: PALETTE.orange, width: 2.8 });
        if (inTank) {
          lab.queueLabel(`G: ${fmt(gObj, 1)} N`, vCx - vW * 0.5 - 1.15, objY + 0.18, {
            color: PALETTE.orange,
            isVector: true
          });
        } else {
          lab.queueLabel(`G: ${fmt(gObj, 1)} N`, clamp(objX, -5.8, 6.2), objY + side * 0.5 + 0.42, {
            color: PALETTE.orange,
            isVector: true
          });
        }

        if (curFBuoy > 0.08) {
          lab.drawVector(objX + side * 0.34, buoyY, 0, curFBuoy * fScale, {
            color: PALETTE.emerald,
            width: 2.8,
            label: `Fₖ: ${fmt(curFBuoy, 1)} N`
          });
        }

        if (nForce > 0.08) {
          lab.drawVector(onBench ? objX + side * 0.34 : objX, onBench ? benchY : vBot + 0.03, 0, nForce * fScale, {
            color: PALETTE.violet,
            width: 2.6,
            label: onBench ? `N` : ''
          });
          if (!onBench) {
            lab.queueLabel(`N: ${fmt(nForce, 1)} N`, vCx - vW * 0.5 - 1.15, vBot + 0.32, {
              color: PALETTE.violet,
              isVector: true
            });
          }
        }

        if (tForce > 0.08) {
          lab.drawVector(objX, objY - side * 0.5, 0, -tForce * fScale, { color: PALETTE.red, width: 2.6 });
          lab.queueLabel(`T: ${fmt(tForce, 1)} N`, vCx - vW * 0.5 - 1.15, vBot + 0.35, {
            color: PALETTE.red,
            isVector: true
          });
        }
      }

      // Direct 2D drag-and-drop handle: pick block from bench over the glass rims and drop into the tank (or return to bench)
      const half = side * 0.5;
      lab.registerHandle('tasirma_block', objX, objY, (wx, wy) => {
        const tx = clamp(wx, vCx - vW * 0.5 + half + 0.06, 6.55);
        let minY = benchRestY;
        if (tx <= vCx + vW * 0.5 - half - 0.04) {
          minY = vBot + half + 0.04;
        } else if (tx < bCx - bW * 0.5 + 0.1) {
          minY = vTop + half + 0.08;
        } else if (tx < bCx + bW * 0.5 + half + 0.06) {
          minY = bTop + half + 0.08;
        }
        const ty = clamp(wy, minY, 3.2);
        st._dragging = true;
        st._dragX = tx;
        st._dragY = ty;
        st._drag3DX = null;
        st._drag3DY = null;
        st.finished = false;
      }, {
        radius: 24,
        color: PALETTE.amber,
        hint: 'Tut / Bırak',
        onRelease: () => {
          st._dragging = false;
          st._drag3DX = null;
          st._drag3DY = null;
          const dx = Number.isFinite(st._dragX) ? st._dragX : benchObjX;
          const dy = Number.isFinite(st._dragY) ? st._dragY : benchRestY;
          if (dx <= vCx + vW * 0.5 + 0.35) {
            let nextProg = carryEnd;
            if (dy < mouthY) {
              if (tetherTaut) {
                if (dy >= floatObjY) {
                  const f = clamp((mouthY - dy) / Math.max(0.05, mouthY - floatObjY), 0, 1);
                  nextProg = carryEnd + (1 - carryEnd) * 0.42 * (1 - Math.pow(1 - f, 1 / 2.2));
                } else {
                  const f = clamp((floatObjY - dy) / Math.max(0.05, floatObjY - targetObjY), 0, 1);
                  nextProg = carryEnd + (1 - carryEnd) * (0.42 + 0.58 * (1 - Math.pow(1 - f, 1 / 2.2)));
                }
              } else {
                const denom = mouthY - targetObjY;
                const f = denom > 0.05 ? clamp((mouthY - dy) / denom, 0, 1) : 1;
                nextProg = carryEnd + (1 - carryEnd) * (1 - Math.pow(1 - f, 1 / 2.4));
              }
            }
            st.dropProg = clamp(nextProg, carryEnd, 1);
            st.finished = st.dropProg >= 0.999;
            return st.finished ? undefined : 'play';
          }
          st.dropProg = 0;
          st._dragX = benchObjX;
          st._dragY = benchRestY;
          st.finished = false;
          return undefined;
        }
      });

      lab.queueLabel(`V_taşan: ${fmt(overflowVol * 1000, 2)} L`, bCx, bTop + 0.36, { color: PALETTE.cyan });

      // Status readout
      const regimeText = st._dragging
        ? 'Elde tutuluyor — taşırma kabına veya tezgaha bırakın'
        : onBench
          ? (overflowVol > 1e-5
            ? 'Tezgahta — taşan sıvı toplama kabında (Başlat kabı doldurur)'
            : 'Tezgahta (Hazır) — cismi kaba sürükleyin veya Başlat’a basın')
          : prog < carryEnd
            ? 'Cisim taşırma kabına taşınıyor'
            : prog < 0.99
              ? (tetherTaut
                ? (tetherEngaged ? 'Cisim iple tabana çekiliyor' : 'Cisim suya bırakıldı — önce serbest yüzüyor')
                : 'Cisim bırakıldı — taşma ve denge gözleniyor')
              : Math.abs(dG1) < 0.02
                ? 'Taşırma Kabında Ağırlaşma Yok (Taşan Sıvı Ağırlığı Cisim Ağırlığına Eşit)'
                : dG1 > 0
                  ? `Taşırma Kabı ${fmt(dG1, 2)} N Ağırlaştı (Batan Cisim)`
                  : `Taşırma Kabı ${fmt(Math.abs(dG1), 2)} N Hafifledi (İple Bağlı Hafif Cisim)`;
      lab.queueLabel(regimeText, 0.3, 3.05, { color: (st._dragging || onBench || prog < 0.99) ? PALETTE.cyan : dG1Color });
      ctx.restore();
    },
    measure(st) {
      const V = st.volL * 1e-3;
      const gObj = st.rhoObj * V * G;
      const tethered = st.mode === 'tethered';
      const freeFrac = clamp(st.rhoObj / Math.max(1, st.rhoFluid), 0, 1);
      const submergedFrac = tethered ? 1.0 : freeFrac;
      const gOutEq = st.rhoFluid * V * submergedFrac * G;
      const dG1Eq = gObj - gOutEq;
      const prog = clamp(st.dropProg ?? 0, 0, 1);
      const carryEnd = 0.28;
      const side = 0.88 + Math.cbrt(st.volL) * 0.42;
      const vCx = -2.2;
      const vW = 4.2;
      const vBot = -2.1;
      const vSpoutY = 1.15;
      const vTop = 2.05;
      const tetherTaut = tethered && st.rhoObj < st.rhoFluid;
      const isSunk = st.rhoObj > st.rhoFluid;
      const floatObjY = vSpoutY + side * (0.5 - freeFrac);
      const targetObjY = tetherTaut
        ? vBot + side * 0.5 + 0.72
        : st.rhoObj < st.rhoFluid
          ? floatObjY
          : Math.abs(st.rhoObj - st.rhoFluid) < 1
            ? (vBot + vSpoutY) * 0.5
            : vBot + side * 0.5 + 0.04;
      const mouthY = vSpoutY + side * 0.5 + 0.08;

      const onBench = !st._dragging && prog <= 1e-4;
      let inTank = false;
      let objY = mouthY;
      let tetherEngaged = false;
      if (st._dragging) {
        const dx = Number.isFinite(st._dragX) ? st._dragX : 5.9;
        objY = Number.isFinite(st._dragY) ? st._dragY : mouthY;
        inTank = dx >= vCx - vW * 0.42 && dx <= vCx + vW * 0.42 && objY - side * 0.5 < vTop;
      } else if (prog >= carryEnd) {
        inTank = true;
        const subP = (prog - carryEnd) / (1 - carryEnd);
        if (tetherTaut) {
          if (subP < 0.42) {
            const fP = 1 - Math.pow(1 - subP / 0.42, 2.2);
            objY = mouthY + (floatObjY - mouthY) * fP;
          } else {
            tetherEngaged = true;
            const tP = 1 - Math.pow(1 - (subP - 0.42) / 0.58, 2.2);
            objY = floatObjY + (targetObjY - floatObjY) * tP;
          }
        } else {
          const smoothP = 1 - Math.pow(1 - subP, 2.4);
          objY = mouthY + (targetObjY - mouthY) * smoothP;
        }
      }
      const settled = !st._dragging && prog >= 0.999;
      const curSubFrac = !inTank
        ? 0
        : settled
          ? submergedFrac
          : clamp((vSpoutY - (objY - side * 0.5)) / side, 0, 1);
      const overflowFrac = Math.max(clamp(st.maxSubFrac || 0, 0, 1), curSubFrac);
      const curGOut = st.rhoFluid * V * overflowFrac * G;
      const curFBuoy = st.rhoFluid * V * curSubFrac * G;
      const floorGap = (objY - side * 0.5) - (vBot + 0.04);
      const contactFrac = !inTank || st._dragging ? 0 : (prog >= 0.995 ? 1 : clamp(1 - floorGap / 0.14, 0, 1));
      const curDG1Raw = !inTank
        ? -curGOut
        : st._dragging
          ? (curFBuoy - curGOut)
          : tetherTaut
            ? (tetherEngaged ? Math.min(0, gObj - curGOut) : 0)
            : (isSunk ? (gObj - curGOut) * contactFrac : 0);
      const curDG1 = Math.abs(curDG1Raw) < 0.005 ? 0 : curDG1Raw;

      const eqLabel = tethered
        ? (st.rhoObj < st.rhoFluid ? 'İple Bağlı (Hafifler)' : st.rhoObj > st.rhoFluid ? 'Batan (Ağırlaşır)' : 'Askıda')
        : (st.rhoObj < st.rhoFluid ? 'Yüzüyor' : st.rhoObj > st.rhoFluid ? 'Batıyor' : 'Askıda');
      const stateLabel = onBench
        ? 'Tezgahta (Hazır)'
        : st._dragging
          ? 'Elde Tutuluyor'
          : !settled
            ? 'Hareket Hâlinde'
            : eqLabel;

      return {
        metrics: [
          { label: '1. Terazi Değişimi', value: fmt(curDG1, 2), unit: 'N' },
          { label: 'Taşan Sıvı Ağırlığı', value: fmt(curGOut, 2), unit: 'N' },
          { label: 'Cisim Ağırlığı', value: fmt(gObj, 2), unit: 'N' },
          { label: 'Denge Durumu', value: stateLabel, unit: '' }
        ],
        headers: ['Mod', 'ρ_cisim (kg/m³)', 'ρ_sıvı (kg/m³)', 'G (N)', 'G_taşan (N)', 'ΔG₁ (N)'],
        row: [tethered ? 'İple Bağlı' : 'Serbest', fmt(st.rhoObj, 0), fmt(st.rhoFluid, 0), fmt(gObj, 2), fmt(curGOut, 2), fmt(curDG1, 2)],
        plot: {
          title: 'Taşırma Kabında Ağırlaşma – Cisim Özkütlesi',
          xLabel: 'Cisim Özkütlesi (kg/m³)',
          yLabel: '1. Terazi Ağırlık Değişimi (N)',
          xMin: 300,
          xMax: 2600,
          yMin: tethered ? -Math.ceil(st.rhoFluid * V * G) : -2,
          yMax: Math.ceil((2600 - st.rhoFluid) * V * G * 1.15),
          color: PALETTE.red,
          curveFn: (rObj) => {
            const frac = tethered ? 1.0 : clamp(rObj / Math.max(1, st.rhoFluid), 0, 1);
            return (rObj - st.rhoFluid * frac) * V * G;
          },
          point: settled ? { x: st.rhoObj, y: dG1Eq } : null
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.9.3.7-kanat — Bernoulli: Uçak Kanadı ve Fırtınada Çatı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.7-kanat',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Bernoulli: Uçak Kanadı ve Fırtınada Çatı',
    relatedCodes: ['FİZ.9.3.7', 'FİZ.9.3.4'],
    skill: 'FBAB9 • Bilimsel Muhakeme ve Modelleme',
    outcome: 'Akışkanın hızlandığı bölgelerde basıncın düştüğünü (Bernoulli ilkesi) uçak kanadında kaldırma kuvveti ve fırtınada çatıların uçması örnekleri üzerinden analiz eder.',
    context: 'Kanat kesiti ve ev çatısı üzerinden geçen hava akım çizgilerinin sıkışması, basınç farkı ve net kaldırma kuvveti.',
    steps: [
      'Tahmin Et: Fırtınada bir evin çatısını uçuran ya da uçak kanadını yukarı kaldıran net basınç farkı nasıl oluşur?',
      'Gözle: Kanat ve çatı sahnelerini seçip hava akım hızı, profil bombesi/eğim ve hava özkütlesini değiştirerek alt–üst basınç farkını izle.',
      'Açıkla: Üst ve alt yüzeydeki hava hızı farkının nasıl yukarı yönlü kaldırma kuvvetine dönüştüğünü Bernoulli ilkesiyle yorumla.'
    ],
    misconception: 'Fırtınada çatıların rüzgârın alttan üflemesiyle veya vakumla "çekilerek" uçtuğu sanılır. Gerçekte çatı üzerinden hızla geçen hava üstteki basıncı düşürür; evin içindeki daha yüksek basınçlı durgun hava çatıyı aşağıdan yukarıya doğru iter.',
    boundary: 'Akış daimi, sıkıştırılamaz ve sürtünmesiz (ideal akışkan) kabul edilir; türbülans ve kanat ucu girdapları ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Hava Akım Çizgileri' },
      { color: PALETTE.blue, label: 'Düşük Basınç (Hızlı Akış)' },
      { color: PALETTE.emerald, label: 'Net Kaldırma Kuvveti' }
    ],
    controls: [
      {
        id: 'scene',
        label: 'Deney Sahnesi',
        type: 'select',
        default: 'airfoil',
        options: [
          { value: 'airfoil', label: 'Uçak Kanadı Kesiti' },
          { value: 'roof', label: 'Fırtınada Ev Çatısı' }
        ]
      },
      { id: 'vAir', label: 'Hava Akım Hızı', min: 10, max: 70, step: 2, default: 42, unit: 'm/s' },
      { id: 'camber', label: 'Profil Bombesi / Eğim', min: 2, max: 14, step: 1, default: 8, unit: '°' },
      { id: 'rhoAir', label: 'Hava Özkütlesi', min: 0.70, max: 1.30, step: 0.05, default: 1.20, unit: 'kg/m³' }
    ],
    presets: [
      { label: 'Yolcu Uçağı Kalkış', values: { scene: 'airfoil', vAir: 60, camber: 10, rhoAir: 1.20 } },
      { label: 'Yüksek İrtifa Seyir', values: { scene: 'airfoil', vAir: 56, camber: 6, rhoAir: 0.75 } },
      { label: 'Şiddetli Fırtınada Çatı', values: { scene: 'roof', vAir: 44, camber: 9, rhoAir: 1.20 } }
    ],
    probe: {
      question: 'Hava akım hızı iki katına çıkarıldığında bir uçak kanadının alt ve üst yüzeyleri arasındaki basınç farkından doğan kaldırma kuvveti nasıl değişir?',
      options: [
        'Yarıya düşer.',
        'Değişmez.',
        'İki katına çıkar.',
        'Dört katına çıkar.'
      ],
      correct: 3,
      explanation: 'Akışkanın dinamik basınç katkısı hızın karesiyle orantılı olarak değiştiğinden hava hızı iki katına çıktığında alt ve üst yüzeyler arasındaki basınç farkı ve buna bağlı kaldırma kuvveti dört katına çıkar.'
    },
    init(st) {
      st.flowT = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.flowT += dt * (st.vAir * 0.14);
    },
    render2D(lab, st) {
      lab.setView(0, 0.2, 14, 'm', 9.8);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;

      const isRoof = st.scene === 'roof';
      const area = isRoof ? 10.0 : 12.0;
      const vTop = isRoof
        ? st.vAir * (1 + 0.014 * st.camber)
        : st.vAir * (1 + 0.022 * st.camber);
      const vBot = isRoof ? 0 : st.vAir * (1 - 0.008 * st.camber);
      const deltaP = 0.5 * st.rhoAir * (vTop * vTop - vBot * vBot);
      const fLift = deltaP * area;
      const intensity = clamp(deltaP / 1400, 0.12, 1.0);

      ctx.save();
      // Açık hava / rüzgâr tüneli gökyüzü katmanı
      {
        const pSkyTL = S(-7.6, 4.9);
        const pSkyBR = S(7.6, -4.4);
        ctx.save();
        ctx.globalAlpha = isDark ? 0.34 : 0.44;
        drawSkyBackdrop(ctx, pSkyTL.x, pSkyTL.y, pSkyBR.x - pSkyTL.x, pSkyBR.y - pSkyTL.y, {
          mode: isRoof && st.vAir > 22 ? 'storm' : 'daylight',
          t: st.flowT || 0,
          dark: isDark,
          radius: 10
        });
        ctx.restore();
      }

      // Pressure color wash (Low pressure cool blue above, high pressure warm amber below)
      const pTopGlow = S(0, isRoof ? 1.55 : 1.05);
      const topGrad = ctx.createRadialGradient(pTopGlow.x, pTopGlow.y, 10, pTopGlow.x, pTopGlow.y, 2.8 * sc);
      topGrad.addColorStop(0, `rgba(59, 130, 246, ${0.36 * intensity})`);
      topGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.arc(pTopGlow.x, pTopGlow.y, 2.8 * sc, 0, Math.PI * 2);
      ctx.fill();

      const pBotGlow = S(0, isRoof ? -1.05 : -1.05);
      const botGrad = ctx.createRadialGradient(pBotGlow.x, pBotGlow.y, 10, pBotGlow.x, pBotGlow.y, 2.5 * sc);
      botGrad.addColorStop(0, `rgba(249, 115, 22, ${0.32 * intensity})`);
      botGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = botGrad;
      ctx.beginPath();
      ctx.arc(pBotGlow.x, pBotGlow.y, 2.5 * sc, 0, Math.PI * 2);
      ctx.fill();

      // Animated streamlines (in roof mode, guarantee clearance above lifted roof peak!)
      const bumpH = 0.45 + (st.camber / 14) * 0.95;
      const liftGap = isRoof ? clamp((deltaP - 450) / 1400, 0, 0.35) : 0;
      const roofPeakY = 0.75 + bumpH * 0.75 + liftGap;
      const roofLiftAmp = Math.max(bumpH * 1.15, (roofPeakY - 0.12) / Math.exp(-0.2 * 0.45));
      const streamYs = isRoof
        ? [0.4, 0.95, 1.5, 2.1, 2.75, 3.4]
        : [-2.4, -1.75, -1.15, -0.55, 0.18, 0.68, 1.2, 1.75, 2.35, 3.0];

      for (let i = 0; i < streamYs.length; i++) {
        const y0 = streamYs[i];
        const isUpper = y0 >= 0;
        ctx.beginPath();
        for (let k = 0; k <= 64; k++) {
          const x = -6.8 + (k / 64) * 13.6;
          const gauss = Math.exp(-Math.pow((x + 0.15) / 2.55, 2));
          let y = y0;
          if (isRoof) {
            const decay = Math.exp(-Math.max(0, y0 - 0.2) * 0.45);
            y = y0 + roofLiftAmp * gauss * decay;
          } else if (isUpper) {
            const decay = Math.exp(-y0 * 0.55);
            y = y0 + bumpH * gauss * decay;
          } else {
            const decay = Math.exp(y0 * 0.65);
            y = y0 - 0.18 * bumpH * gauss * decay;
          }
          const pt = S(x, y);
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = isUpper
          ? (isDark ? 'rgba(56, 189, 248, 0.52)' : 'rgba(2, 132, 199, 0.46)')
          : (isDark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(71, 85, 105, 0.32)');
        ctx.lineWidth = isUpper ? 1.8 : 1.4;
        ctx.stroke();

        // Moving tracer beads along streamline (faster on upper surface!)
        const localSpeedMul = isUpper ? (vTop / Math.max(1, st.vAir)) : (vBot / Math.max(1, st.vAir));
        for (let b = 0; b < 3; b++) {
          const rawU = ((st.flowT * localSpeedMul * 0.22 + b / 3 + i * 0.11) % 1 + 1) % 1;
          const bx = -6.5 + rawU * 13.0;
          const gauss = Math.exp(-Math.pow((bx + 0.15) / 2.55, 2));
          let by = y0;
          if (isRoof) {
            by = y0 + roofLiftAmp * gauss * Math.exp(-Math.max(0, y0 - 0.2) * 0.45);
          } else if (isUpper) {
            by = y0 + bumpH * gauss * Math.exp(-y0 * 0.55);
          } else {
            by = y0 - 0.18 * bumpH * gauss * Math.exp(y0 * 0.65);
          }
          const bxPrev = bx - (isUpper ? 0.58 : 0.34) * clamp(localSpeedMul, 0.5, 1.7);
          const gPrev = Math.exp(-Math.pow((bxPrev + 0.15) / 2.55, 2));
          let byPrev = y0;
          if (isRoof) byPrev = y0 + roofLiftAmp * gPrev * Math.exp(-Math.max(0, y0 - 0.2) * 0.45);
          else if (isUpper) byPrev = y0 + bumpH * gPrev * Math.exp(-y0 * 0.55);
          else byPrev = y0 - 0.18 * bumpH * gPrev * Math.exp(y0 * 0.65);
          const sp = S(bx, by);
          const spPrev = S(bxPrev, byPrev);
          const streakCol = isUpper ? '#38bdf8' : '#f59e0b';
          const sg = ctx.createLinearGradient(spPrev.x, spPrev.y, sp.x, sp.y);
          sg.addColorStop(0, lab._withAlpha(streakCol, 0));
          sg.addColorStop(1, streakCol);
          ctx.strokeStyle = sg;
          ctx.lineWidth = isUpper ? 3.0 : 2.3;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(spPrev.x, spPrev.y); ctx.lineTo(sp.x, sp.y); ctx.stroke();
          ctx.fillStyle = isUpper ? '#e0f2fe' : '#fef3c7';
          ctx.beginPath(); ctx.arc(sp.x, sp.y, isUpper ? 2.1 : 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }

      const drawNormalArrow = (sx, sy, dirY, lenPx, col) => {
        const yStart = sy - dirY * lenPx;
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(sx, yStart); ctx.lineTo(sx, sy); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 3.6, sy - dirY * 5.6);
        ctx.lineTo(sx + 3.6, sy - dirY * 5.6);
        ctx.closePath();
        ctx.fill();
      };

      if (!isRoof) {
        // Sleek cutaway laboratory wind-tunnel flange rails & delicate intake flow straighteners
        for (const wy of [3.55, -2.95]) {
          const pWL = S(-6.8, wy);
          const pWR = S(6.8, wy);
          const railTop = wy > 0 ? pWL.y - 3.5 : pWL.y;
          ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 31, 35, 0.05)';
          ctx.fillRect(pWL.x, wy > 0 ? pWL.y - 9 : pWL.y, pWR.x - pWL.x, 9);
          ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.46)' : 'rgba(71, 85, 105, 0.42)';
          ctx.fillRect(pWL.x, railTop, pWR.x - pWL.x, 3.2);
        }
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(71, 85, 105, 0.24)';
        ctx.lineWidth = 1.2;
        for (let ly = -2.7; ly <= 3.3; ly += 0.55) {
          const pl = S(-6.8, ly);
          ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + 12, pl.y); ctx.stroke();
        }

        // Sleek riveted aluminum NACA cambered airfoil cross-section
        const pLead = S(-2.8, -0.05);
        const pTrail = S(2.8, -0.18);
        const topCtrl1 = S(-1.8, 0.55 + bumpH * 0.85);
        const topCtrl2 = S(0.8, 0.35 + bumpH * 0.52);
        const botCtrl1 = S(-1.2, -0.34);
        const botCtrl2 = S(1.0, -0.22);

        const foilGrad = ctx.createLinearGradient(pLead.x, topCtrl1.y, pLead.x, botCtrl1.y);
        foilGrad.addColorStop(0, isDark ? '#f1f5f9' : '#ffffff');
        foilGrad.addColorStop(0.45, isDark ? '#94a3b8' : '#cbd5e1');
        foilGrad.addColorStop(1, isDark ? '#475569' : '#64748b');

        ctx.beginPath();
        ctx.moveTo(pLead.x, pLead.y);
        ctx.bezierCurveTo(topCtrl1.x, topCtrl1.y, topCtrl2.x, topCtrl2.y, pTrail.x, pTrail.y);
        ctx.bezierCurveTo(botCtrl2.x, botCtrl2.y, botCtrl1.x, botCtrl1.y, pLead.x, pLead.y);
        ctx.closePath();
        ctx.fillStyle = foilGrad;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#f8fafc' : '#1e293b';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Dashed aerodynamic chord line, subtle wing spar rivets & leading-edge stagnation point
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(15, 23, 42, 0.32)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(pLead.x + 4, pLead.y); ctx.lineTo(pTrail.x - 4, pTrail.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? '#334155' : '#475569';
        for (const rx of [-1.6, -0.6, 0.4, 1.4]) {
          const pr = S(rx, 0.04 + bumpH * 0.14 * Math.max(0, 1 - Math.abs(rx) * 0.45));
          ctx.beginPath(); ctx.arc(pr.x, pr.y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(pLead.x, pLead.y, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Distributed normal pressure arrows (short cool arrows pressing down on top = low P; tall warm arrows pushing up beneath = high P)
        const cubic = (t, a, b, c, d) => ((1 - t) ** 3) * a + 3 * ((1 - t) ** 2) * t * b + 3 * (1 - t) * (t ** 2) * c + (t ** 3) * d;
        const shortP = clamp(16 - intensity * 7, 8, 16);
        const tallP = clamp(18 + intensity * 19, 18, 37);
        for (const t of [0.22, 0.42, 0.62, 0.80]) {
          const tx = cubic(t, pLead.x, topCtrl1.x, topCtrl2.x, pTrail.x);
          const ty = cubic(t, pLead.y, topCtrl1.y, topCtrl2.y, pTrail.y);
          const bx = cubic(t, pLead.x, botCtrl1.x, botCtrl2.x, pTrail.x);
          const by = cubic(t, pLead.y, botCtrl1.y, botCtrl2.y, pTrail.y);
          drawNormalArrow(tx, ty - 3, 1, shortP, isDark ? '#60a5fa' : '#2563eb');
          drawNormalArrow(bx, by + 3, -1, tallP, isDark ? '#fb923c' : '#ea580c');
        }
      } else {
        // House facade with stucco shading, brick plinth, paned warm windows, door, terracotta tile rows & static indoor air pressure arrows
        lab.drawGround(-2.85, -6.8, 6.8);

        const pWL = S(-2.6, -0.1);
        const pWR = S(2.6, -2.85);
        const hw = pWR.x - pWL.x;
        const hh = pWR.y - pWL.y;
        const wallGrad = ctx.createLinearGradient(pWL.x, pWL.y, pWL.x, pWR.y);
        wallGrad.addColorStop(0, isDark ? '#243244' : '#eef2f3');
        wallGrad.addColorStop(1, isDark ? '#1a2536' : '#dae3e6');
        ctx.fillStyle = wallGrad;
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.48)' : '#64748b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(pWL.x, pWL.y, hw, hh);
        ctx.strokeRect(pWL.x, pWL.y, hw, hh);
        // Subtle recessed stone foundation plinth & top cornice band
        const plinthH = Math.max(6, hh * 0.085);
        ctx.fillStyle = isDark ? '#0f172a' : '#b8c6cb';
        ctx.fillRect(pWL.x - 3, pWR.y - plinthH, hw + 6, plinthH);
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.28)' : 'rgba(15, 31, 35, 0.07)';
        ctx.fillRect(pWL.x + 1, pWL.y + 1, hw - 2, 7);

        // Restrained indoor static air molecules behind fixtures
        ctx.fillStyle = isDark ? 'rgba(251, 146, 60, 0.28)' : 'rgba(217, 119, 6, 0.24)';
        for (let m = 0; m < 10; m++) {
          const mx = pWL.x + 16 + ((m * 47) % Math.max(20, Math.round(hw - 32))) + Math.sin(st.flowT * 2 + m * 1.9) * 2.5;
          const my = pWL.y + 16 + ((m * 29) % Math.max(20, Math.round(hh - 36))) + Math.cos(st.flowT * 2.3 + m) * 2;
          ctx.beginPath(); ctx.arc(mx, my, 1.9, 0, Math.PI * 2); ctx.fill();
        }
        // Upward static interior pressure arrows pushing underside of roof
        for (const ax of [-1.75, -0.75, 0.75, 1.75]) {
          const pa = S(ax, -0.16);
          drawNormalArrow(pa.x, pa.y, -1, 14 + intensity * 13, isDark ? '#fb923c' : '#c2410c');
        }

        // Architectural slate-glass double windows with diagonal reflection & stone sills
        for (const wx of [-1.52, 1.52]) {
          const pw1 = S(wx - 0.50, -0.84);
          const pw2 = S(wx + 0.50, -1.78);
          const ww = pw2.x - pw1.x;
          const wh = pw2.y - pw1.y;
          const winG = ctx.createLinearGradient(pw1.x, pw1.y, pw2.x, pw2.y);
          if (isDark) {
            winG.addColorStop(0, '#334e68');
            winG.addColorStop(1, '#1f364d');
          } else {
            winG.addColorStop(0, '#cbdbe2');
            winG.addColorStop(1, '#9ab4c0');
          }
          ctx.fillStyle = winG;
          ctx.fillRect(pw1.x, pw1.y, ww, wh);
          ctx.save();
          ctx.beginPath();
          ctx.rect(pw1.x, pw1.y, ww, wh);
          ctx.clip();
          ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.moveTo(pw1.x + ww * 0.14, pw1.y);
          ctx.lineTo(pw1.x + ww * 0.36, pw1.y);
          ctx.lineTo(pw1.x + ww * 0.10, pw2.y);
          ctx.lineTo(pw1.x - ww * 0.10, pw2.y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
          ctx.lineWidth = 1.3;
          ctx.strokeRect(pw1.x, pw1.y, ww, wh);
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(pw1.x + ww * 0.5, pw1.y); ctx.lineTo(pw1.x + ww * 0.5, pw2.y);
          ctx.stroke();
          // Recessed stone sill
          ctx.fillStyle = isDark ? '#64748b' : '#9aaab0';
          ctx.fillRect(pw1.x - 3, pw2.y, ww + 6, 3.5);
        }
        // Recessed architectural slate-timber front door with inset panel & threshold step
        const pd1 = S(-0.36, -1.28);
        const pd2 = S(0.36, -2.85);
        const dw = pd2.x - pd1.x;
        const dh = pd2.y - pd1.y;
        const doorG = ctx.createLinearGradient(pd1.x, pd1.y, pd2.x, pd1.y);
        doorG.addColorStop(0, isDark ? '#3b4a59' : '#52626d');
        doorG.addColorStop(1, isDark ? '#2a3642' : '#3e4c56');
        ctx.fillStyle = doorG;
        ctx.fillRect(pd1.x, pd1.y, dw, dh);
        ctx.strokeStyle = isDark ? '#94a3b8' : '#2c3840';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(pd1.x, pd1.y, dw, dh);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(pd1.x + 4, pd1.y + 5, Math.max(2, dw - 8), Math.max(2, dh * 0.40));
        ctx.fillStyle = '#d4a359';
        ctx.beginPath();
        ctx.arc(pd2.x - 6, pd1.y + dh * 0.54, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#475569' : '#9aaab0';
        ctx.fillRect(pd1.x - 4, pd2.y - 3, dw + 8, 3.5);

        // Muted architectural terracotta-slate gable roof with fascia overhang & ridge trim
        const pRL = S(-3.12, -0.1 + liftGap);
        const pRR = S(3.12, -0.1 + liftGap);
        const pPeak = S(0, roofPeakY);
        const roofGrad = ctx.createLinearGradient(0, pPeak.y, 0, pRL.y);
        roofGrad.addColorStop(0, isDark ? '#b44643' : '#9f3a38');
        roofGrad.addColorStop(1, isDark ? '#732826' : '#6e2625');
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pRL.x, pRL.y);
        ctx.lineTo(pPeak.x, pPeak.y);
        ctx.lineTo(pRR.x, pRR.y);
        ctx.closePath();
        ctx.fillStyle = roofGrad;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.lineWidth = 1;
        for (let r = 1; r <= 5; r++) {
          const ry = pPeak.y + ((pRL.y - pPeak.y) * r) / 6;
          ctx.beginPath(); ctx.moveTo(pRL.x, ry); ctx.lineTo(pRR.x, ry); ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.45)' : '#4d1b1a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Crisp horizontal eaves fascia beam
        ctx.fillStyle = isDark ? '#334155' : '#475569';
        ctx.fillRect(pRL.x - 2, pRL.y - 2, (pRR.x - pRL.x) + 4, 4);
        ctx.restore();
        // Low-pressure short downward arrows above roof slope
        for (const frac of [0.32, 0.65]) {
          drawNormalArrow(pRL.x + (pPeak.x - pRL.x) * frac, pRL.y + (pPeak.y - pRL.y) * frac - 4, 1, 10, '#60a5fa');
          drawNormalArrow(pRR.x + (pPeak.x - pRR.x) * frac, pRR.y + (pPeak.y - pRR.y) * frac - 4, 1, 10, '#60a5fa');
        }
      }

      // Lift force vector
      if (lab.showVectors) {
        const vecLen = clamp((fLift / 16000) * 2.6, 0.55, 2.75);
        lab.drawVector(0, isRoof ? 0.55 : 0.2, 0, vecLen, {
          color: PALETTE.emerald,
          label: `Kaldırma: ${fmt(fLift / 1000, 2)} kN`
        });
      }

      lab.queueLabel(`Üst Akış: ${fmt(vTop, 1)} m/s · Düşük Basınç`, -3.6, 3.15, { color: PALETTE.blue });
      lab.queueLabel(
        isRoof
          ? 'İç Ortam: Durgun Hava · Yüksek Basınç'
          : `Alt Akış: ${fmt(vBot, 1)} m/s · Yüksek Basınç`,
        -3.2,
        isRoof ? -2.35 : -2.42,
        { color: PALETTE.orange }
      );
      lab.queueLabel(`Basınç Farkı: ${fmt(deltaP, 0)} Pa`, 3.6, 3.15, { color: PALETTE.emerald });
      ctx.restore();
      lab.registerScrubHandle(
        'wing_speed',
        -4.2,
        0.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.vAir;
          st.vAir = clamp(Math.round((base + dxPx * 0.35) / 2) * 2, 10, 70);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Hava hızı (m/s)', getValue: () => st.vAir }
      );
      lab.registerScrubHandle(
        'wing_camber',
        0,
        0.6,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.camber;
          st.camber = clamp(Math.round(base - dyPx / 14), 2, 14);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Bombelik / Eğim', getValue: () => st.camber }
      );
    },
    measure(st) {
      const isRoof = st.scene === 'roof';
      const area = isRoof ? 10.0 : 12.0;
      const vTop = isRoof
        ? st.vAir * (1 + 0.014 * st.camber)
        : st.vAir * (1 + 0.022 * st.camber);
      const vBot = isRoof ? 0 : st.vAir * (1 - 0.008 * st.camber);
      const deltaP = 0.5 * st.rhoAir * (vTop * vTop - vBot * vBot);
      const fLiftKN = (deltaP * area) / 1000;

      const liftAtV = (v) => {
        const vt = isRoof ? v * (1 + 0.014 * st.camber) : v * (1 + 0.022 * st.camber);
        const vb = isRoof ? 0 : v * (1 - 0.008 * st.camber);
        return (0.5 * st.rhoAir * (vt * vt - vb * vb) * area) / 1000;
      };

      return {
        metrics: [
          { label: 'Kaldırma Kuvveti', value: fmt(fLiftKN, 2), unit: 'kN' },
          { label: 'Basınç Farkı', value: fmt(deltaP, 0), unit: 'Pa' },
          { label: 'Üst Yüzey Hızı', value: fmt(vTop, 1), unit: 'm/s' },
          { label: 'Alt Yüzey Hızı', value: fmt(vBot, 1), unit: 'm/s' }
        ],
        headers: ['Sahne', 'Hava Hızı (m/s)', 'Üst Hız (m/s)', 'Basınç Farkı (Pa)', 'Kaldırma (kN)'],
        row: [isRoof ? 'Fırtınada Çatı' : 'Uçak Kanadı', fmt(st.vAir, 0), fmt(vTop, 1), fmt(deltaP, 0), fmt(fLiftKN, 2)],
        plot: {
          title: 'Kaldırma Kuvveti – Hava Hızı',
          xLabel: 'Hava Akım Hızı (m/s)',
          yLabel: 'Kaldırma Kuvveti (kN)',
          xMin: 10,
          xMax: 70,
          yMin: 0,
          yMax: Math.ceil(liftAtV(70) * 1.12),
          color: PALETTE.emerald,
          curveFn: liftAtV,
          point: { x: st.vAir, y: fLiftKN }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.9.4.4-buzsu — Hâl Değişimli Isıl Denge (Buz–Su Karışımı)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.4-buzsu',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'Hâl Değişimli Isıl Denge (Buz–Su Karışımı)',
    relatedCodes: ['FİZ.9.4.4', 'FİZ.9.4.3'],
    skill: 'FBAB9 • Bilimsel Muhakeme ve Enerji Korunumu',
    outcome: 'Isıca yalıtılmış ortamda karıştırılan buz ve suyun ısıl dengeye ulaşma sürecini inceler; tamamen erime, 0 °C denge platosu ve tamamen donma durumlarını ayırt eder.',
    context: 'Isıca yalıtılmış kalorimetre kabında farklı kütle ve sıcaklıklardaki buz–su karışımının ısıl denge analizi.',
    steps: [
      'Tahmin Et: Sıcak suyun içine buz atıldığında son sıcaklık her zaman iki başlangıç sıcaklığının basit ortalamasına mı yaklaşır?',
      'Gözle: Su ve buzun kütleleri ile ilk sıcaklıklarını değiştirerek buzun tamamen eridiği, kısmen kaldığı ve suyun donduğu durumları incele.',
      'Açıkla: Erime gizli ısısının denge sıcaklığını neden beklenen ortalamanın belirgin biçimde altına çektiğini enerji korunumuyla açıkla.'
    ],
    misconception: 'Buz ile sıcak su karıştırıldığında denge sıcaklığının daima iki sıcaklığın basit ortalaması olacağı sanılır. Oysa erime veya donma sırasında gizli ısı alışverişi gerçekleşir; bu nedenle karışım çoğu zaman 0 °C platosunda kalabilir veya beklenen ortalamadan çok daha düşük sıcaklıkta dengelenir.',
    boundary: 'Kalorimetre kabı ısıca tamamen yalıtılmıştır; kabın ısı sığası ve buharlaşma kayıpları ihmal edilir.',
    legend: [
      { color: PALETTE.orange, label: 'Su Sıcaklığı' },
      { color: PALETTE.cyan, label: 'Buz Sıcaklığı' },
      { color: PALETTE.emerald, label: 'Denge Sıcaklığı' }
    ],
    controls: [
      { id: 'mWater', label: 'Su Kütlesi', min: 0.2, max: 2.0, step: 0.1, default: 0.8, unit: 'kg' },
      { id: 'tWater', label: 'İlk Su Sıcaklığı', min: 5, max: 80, step: 5, default: 40, unit: '°C' },
      { id: 'mIce', label: 'Buz Kütlesi', min: 0.1, max: 1.5, step: 0.05, default: 0.3, unit: 'kg' },
      { id: 'tIce', label: 'İlk Buz Sıcaklığı', min: -40, max: 0, step: 2, default: -10, unit: '°C' }
    ],
    presets: [
      { label: 'Tam Erime (> 0 °C)', values: { mWater: 1.2, tWater: 60, mIce: 0.3, tIce: -10 } },
      { label: '0 °C Denge Platosu', values: { mWater: 0.8, tWater: 30, mIce: 0.5, tIce: -10 } },
      { label: 'Tam Donma (< 0 °C)', values: { mWater: 0.2, tWater: 5, mIce: 1.5, tIce: -40 } }
    ],
    probe: {
      question: 'Isıca yalıtılmış bir kapta 0 °C sıcaklıktaki suyun içine 0 °C sıcaklıktaki bir parça buz konulursa sistemde ne gerçekleşir?',
      options: [
        'Buzun bir kısmı erir.',
        'Suyun bir kısmı donar.',
        'Isı alışverişi olmaz, denge korunur.',
        'Karışımın sıcaklığı düşer.'
      ],
      correct: 2,
      explanation: 'Isı alışverişinin gerçekleşebilmesi için maddeler arasında sıcaklık farkı bulunması gerekir. Her iki madde de 0 °C sıcaklıkta olduğundan net ısı akışı gerçekleşmez ve hâl değişimi olmaz.'
    },
    init(st) {
      st.simT = 0;
    },
    onControlChange(st) {
      st.simT = 0;
    },
    update(st, dt) {
      st.simT = clamp(st.simT + dt, 0, 10);
    },
    render2D(lab, st) {
      lab.setView(0, 0, 13.6, 'm', 9.8);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const isDark = lab.isDark;
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;

      const state = evalIceWaterAtTime(st, st.simT);
      const { eq, tWaterCurr, tIceCurr, mIceCurr, mWaterCurr } = state;
      const mTotal = st.mWater + st.mIce;
      {
        const pEq = S(5.9, 3.7);
        drawInstrumentPill(ctx, pEq.x, pEq.y, 'Buz–Su Dengesi', `T_son = ${fmt(eq.tEq, 1)} °C · Buz: ${fmt(mIceCurr, 2)} kg`, {
          accent: mIceCurr > 0.01 ? PALETTE.cyan : PALETTE.emerald,
          dark: isDark,
          align: 'right'
        });
      }

      // Photorealistic oak lab bench beneath calorimeter & thermometer stand
      const benchY = -3.45;
      lab.drawLabBench(benchY, -6.5, 6.5, { thickness: 0.42 });

      ctx.save();

      // Insulated calorimeter cutaway geometry seated on lab bench
      const cX = -1.1;
      const cW = 4.8;
      const cBot = -3.02;
      const cTop = 2.45;
      const beakerH = cTop - cBot;

      // Outer insulated calorimeter jacket
      const pOuterTL = S(cX - cW * 0.5 - 0.48, cTop + 0.05);
      const pOuterBR = S(cX + cW * 0.5 + 0.48, benchY);
      const jacketGrad = ctx.createLinearGradient(pOuterTL.x, 0, pOuterBR.x, 0);
      jacketGrad.addColorStop(0, isDark ? '#1e293b' : '#94a3b8');
      jacketGrad.addColorStop(0.5, isDark ? '#334155' : '#cbd5e1');
      jacketGrad.addColorStop(1, isDark ? '#0f172a' : '#64748b');
      const outW = pOuterBR.x - pOuterTL.x;
      const outH = pOuterBR.y - pOuterTL.y;
      // Soft contact shadow & 4 rubber isolation feet grounding calorimeter on oak bench
      ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.44)' : 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(pOuterTL.x + outW * 0.5, pOuterBR.y + 1, outW * 0.52, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      for (const fFrac of [0.14, 0.86]) {
        const fx = pOuterTL.x + outW * fFrac;
        ctx.fillRect(fx - 10, pOuterBR.y - 3.5, 20, 4.5);
      }

      // Dual bolted anodized aluminum side carry handles hugging calorimeter exterior walls
      const hMidY = pOuterTL.y + outH * 0.42;
      for (const [edgeX, dir] of [[pOuterTL.x, -1], [pOuterBR.x, 1]]) {
        ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(edgeX, hMidY - 26);
        ctx.lineTo(edgeX + dir * 13, hMidY - 22);
        ctx.lineTo(edgeX + dir * 13, hMidY + 22);
        ctx.lineTo(edgeX, hMidY + 26);
        ctx.stroke();
        ctx.strokeStyle = isDark ? '#e2e8f0' : '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(edgeX + dir * 2, hMidY - 26, 2.1, 0, Math.PI * 2);
        ctx.arc(edgeX + dir * 2, hMidY + 26, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      drawRoundedRect(ctx, pOuterTL.x, pOuterTL.y, outW, outH, 12);
      ctx.fillStyle = jacketGrad;
      ctx.fill();
      ctx.strokeStyle = isDark ? '#64748b' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner cutaway thermal polyurethane foam insulation lining with diagonal cross-hatching
      const pInTL = S(cX - cW * 0.5 - 0.12, cTop);
      const pInBR = S(cX + cW * 0.5 + 0.12, cBot - 0.08);
      const wallL = Math.max(4, pInTL.x - pOuterTL.x - 4);
      const wallR = Math.max(4, pOuterBR.x - pInBR.x - 4);
      const wallB = Math.max(4, pOuterBR.y - pInBR.y - 4);
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(217, 179, 108, 0.24)' : 'rgba(217, 160, 74, 0.30)';
      ctx.fillRect(pOuterTL.x + 4, pInTL.y + 4, wallL, pOuterBR.y - pInTL.y - 8);
      ctx.fillRect(pInBR.x, pInTL.y + 4, wallR, pOuterBR.y - pInTL.y - 8);
      ctx.fillRect(pInTL.x, pInBR.y, pInBR.x - pInTL.x, wallB);
      ctx.strokeStyle = isDark ? 'rgba(253, 224, 71, 0.22)' : 'rgba(146, 64, 14, 0.26)';
      ctx.lineWidth = 0.85;
      for (let hy = pInTL.y + 10; hy < pOuterBR.y - 6; hy += 9) {
        ctx.beginPath();
        ctx.moveTo(pOuterTL.x + 4.5, hy); ctx.lineTo(pInTL.x - 0.5, hy - 5.5);
        ctx.moveTo(pInBR.x + 0.5, hy - 5.5); ctx.lineTo(pOuterBR.x - 4.5, hy);
        ctx.stroke();
      }
      for (let hx = pInTL.x + 6; hx < pInBR.x - 4; hx += 11) {
        ctx.beginPath();
        ctx.moveTo(hx, pOuterBR.y - 4.5); ctx.lineTo(hx + 6, pInBR.y + 0.5);
        ctx.stroke();
      }
      // Subtle stepped stainless collar flange lip & brass rim latch clasps at cutaway top
      const lipG = ctx.createLinearGradient(pOuterTL.x - 4, 0, pOuterBR.x + 4, 0);
      lipG.addColorStop(0, '#475569');
      lipG.addColorStop(0.5, '#e2e8f0');
      lipG.addColorStop(1, '#334155');
      ctx.fillStyle = lipG;
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 1;
      ctx.fillRect(pOuterTL.x - 3, pOuterTL.y - 2, wallL + 8, 6.5);
      ctx.strokeRect(pOuterTL.x - 3, pOuterTL.y - 2, wallL + 8, 6.5);
      ctx.fillRect(pInBR.x - 1, pOuterTL.y - 2, wallR + 8, 6.5);
      ctx.strokeRect(pInBR.x - 1, pOuterTL.y - 2, wallR + 8, 6.5);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(pOuterTL.x - 5.5, pOuterTL.y + 5, 5, 11);
      ctx.fillRect(pOuterBR.x + 0.5, pOuterTL.y + 5, 5, 11);
      ctx.restore();

      // Inner cutaway chamber background with reflective silver radiation-shield liner bevel
      ctx.fillStyle = isDark ? '#0b1322' : '#f8fafc';
      ctx.fillRect(pInTL.x, pInTL.y, pInBR.x - pInTL.x, pInBR.y - pInTL.y);
      ctx.strokeStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pInTL.x, pInTL.y, pInBR.x - pInTL.x, pInBR.y - pInTL.y);

      // Arşimet ilkesi: su içinde serbestçe yüzen buz erirken batan hacmi (m_buz/ρ_su) oluşan suyun hacmine eşittir;
      // dolayısıyla sıvı yüzeyi yüksekliği toplam kütleye (mTotal = mWater + mIce) bağlıdır ve buz erirken DEĞİŞMEZ!
      const waterFrac = clamp(mWaterCurr / Math.max(0.1, mTotal), 0, 1);
      const totalFillH = clamp(1.6 + (mTotal / 3.5) * 2.8, 1.8, 4.15);
      const isFullyFrozen = waterFrac < 0.03;
      const waterH = isFullyFrozen ? 0 : totalFillH;
      const tempNorm = clamp(tWaterCurr / 80, 0, 1);
      const rCol = Math.round(14 + tempNorm * 230);
      const gCol = Math.round(165 - tempNorm * 55);
      const bCol = Math.round(233 - tempNorm * 165);
      const waterColorStr = `rgb(${rCol}, ${gCol}, ${bCol})`;
      const beakerFillFrac = waterH > 0.04 ? clamp(waterH / beakerH, 0.02, 0.90) : 0;

      // Photorealistic Borosilicate Graduated Glass Beaker inside the calorimeter
      lab.drawGlassBeaker(cX, cBot, cW, beakerH, beakerFillFrac, waterColorStr);

      // Sabit sıvı seviyesi referans çizgisi (yüzen buz erirken seviyenin değişmediğini görsel olarak doğrular)
      if (!isFullyFrozen) {
        const pLvlL = S(cX - cW * 0.52, cBot + totalFillH);
        const pLvlR = S(cX + cW * 0.5 + 0.54, cBot + totalFillH);
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(2, 132, 199, 0.60)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pLvlL.x, pLvlL.y);
        ctx.lineTo(pLvlR.x, pLvlR.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? '#7dd3fc' : '#0369a1';
        ctx.font = '700 10px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('h (sabit)', pLvlR.x + 5, pLvlR.y);
        ctx.restore();
      }

      // Ice visualization (floating cubes ~90% submerged when water exists, ~9% expanded solid ice block if fully frozen)
      const iceFrac = clamp(mIceCurr / Math.max(0.1, mTotal), 0, 1);
      if (iceFrac > 0.01) {
        if (isFullyFrozen) {
          // Tam donmada buz hacmi suya göre yaklaşık %9 genişler (ρ_su / ρ_buz ≈ 1.09)
          const frozenH = Math.min(beakerH * 0.94, totalFillH * 1.09);
          const pIceTL = S(cX - cW * 0.46, cBot + frozenH);
          const pIceBR = S(cX + cW * 0.46, cBot + 0.08);
          drawRoundedRect(ctx, pIceTL.x, pIceTL.y, pIceBR.x - pIceTL.x, pIceBR.y - pIceTL.y, 6);
          ctx.fillStyle = isDark ? 'rgba(186, 230, 253, 0.85)' : 'rgba(125, 211, 252, 0.78)';
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          // 3 translucent floating ice cubes (~90% submerged per ρ_ice/ρ_water ≈ 0.917)
          const cubeSide = clamp(0.45 + Math.cbrt(mIceCurr) * 0.72, 0.35, 1.2);
          const surfaceY = cBot + waterH;
          const offsets = [-1.2, 0.05, 1.25];
          const tilts = [-0.12, 0.08, -0.06];
          offsets.forEach((ox, idx) => {
            const bob = Math.sin(st.simT * 2.2 + idx * 1.7) * 0.03;
            const cy = Math.max(cBot + cubeSide * 0.52, surfaceY - cubeSide * 0.40 + bob);
            const pc = S(cX + ox, cy);
            const sPx = cubeSide * sc * (idx === 1 ? 1.06 : 0.92);

            // Downward sinking cold-water meltwater convection plumes beneath melting ice
            if (tWaterCurr > 1.0 && waterH > 0.7) {
              const pBotLim = S(cX + ox, cBot + 0.15).y;
              const plumeH = Math.min(pBotLim - pc.y - sPx * 0.4, 58);
              if (plumeH > 12) {
                ctx.save();
                ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
                ctx.lineWidth = 2.0;
                ctx.setLineDash([5, 5]);
                ctx.lineDashOffset = -(st.simT * 22 + idx * 9);
                ctx.beginPath();
                ctx.moveTo(pc.x, pc.y + sPx * 0.42);
                ctx.quadraticCurveTo(
                  pc.x + Math.sin(st.simT * 2.4 + idx) * 8,
                  pc.y + sPx * 0.42 + plumeH * 0.55,
                  pc.x + (idx - 1) * 4,
                  pc.y + sPx * 0.42 + plumeH
                );
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
              }
            }

            ctx.save();
            ctx.translate(pc.x, pc.y);
            ctx.rotate(tilts[idx]);
            drawRoundedRect(ctx, -sPx / 2, -sPx / 2, sPx, sPx, 5);
            ctx.fillStyle = isDark ? 'rgba(224, 242, 254, 0.88)' : 'rgba(186, 230, 253, 0.92)';
            ctx.fill();
            ctx.strokeStyle = isDark ? '#7dd3fc' : '#0284c7';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            // Facet glint
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillRect(-sPx * 0.34, -sPx * 0.34, sPx * 0.25, sPx * 0.55);
            ctx.restore();
          });
        }
      }

      // Insulated lid with machined bevel
      const pLidL = S(cX - cW * 0.5 - 0.56, cTop + 0.42);
      const pLidR = S(cX + cW * 0.5 + 0.56, cTop + 0.04);
      const lidGrad = ctx.createLinearGradient(0, pLidL.y, 0, pLidR.y);
      lidGrad.addColorStop(0, isDark ? '#64748b' : '#cbd5e1');
      lidGrad.addColorStop(1, isDark ? '#334155' : '#64748b');
      drawRoundedRect(ctx, pLidL.x, pLidL.y, pLidR.x - pLidL.x, pLidR.y - pLidL.y, 6);
      ctx.fillStyle = lidGrad;
      ctx.fill();
      ctx.strokeStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Photorealistic Capillary Glass Thermometer mounted on right stand
      const thX = 4.05;
      const thBot = -2.95;
      const thH = 5.35;
      const displayTemp = waterFrac > 0.05 ? tWaterCurr : tIceCurr;

      // Stand base under thermometer
      const pThStand = S(thX, benchY);
      ctx.fillStyle = isDark ? '#475569' : '#64748b';
      drawRoundedRect(ctx, pThStand.x - 18, pThStand.y - 8, 36, 8, 3);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pThStand.x, pThStand.y - 8);
      ctx.lineTo(pThStand.x, S(thX, thBot).y);
      ctx.stroke();

      lab.drawThermometer(thX, thBot, thH, displayTemp, -40, 80);

      // 0 °C reference mark on thermometer
      const zeroYWorld = thBot + (40 / 120) * thH;
      const pZero = S(thX, zeroYWorld);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pZero.x - 14, pZero.y);
      ctx.lineTo(pZero.x + 14, pZero.y);
      ctx.stroke();
      ctx.fillStyle = isDark ? '#34d399' : '#047857';
      ctx.font = '700 10px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('0 °C', pZero.x + 18, pZero.y);

      // Probe wire from calorimeter chamber through lid to thermometer
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(S(cX + 1.1, cBot + 0.9).x, S(cX + 1.1, cBot + 0.9).y);
      ctx.lineTo(S(cX + 1.1, cTop + 0.72).x, S(cX + 1.1, cTop + 0.72).y);
      ctx.lineTo(S(thX, cTop + 0.72).x, S(thX, cTop + 0.72).y);
      ctx.lineTo(S(thX, thBot + thH).x, S(thX, thBot + thH).y);
      ctx.stroke();

      // Labels cleanly positioned above calorimeter & below bench
      lab.queueLabel(eq.regimeLabel, -1.1, 3.68, {
        color: eq.regime === 'full-melt' ? PALETTE.orange : eq.regime === 'full-freeze' ? PALETTE.blue : PALETTE.emerald
      });
      lab.queueLabel(`Anlık Su: ${fmt(mWaterCurr, 2)} kg · Buz: ${fmt(mIceCurr, 2)} kg`, -1.1, -4.18, {
        color: isDark ? '#cbd5e1' : '#334155'
      });
      lab.queueLabel(`Anlık: ${fmt(displayTemp, 1)} °C · Denge: ${fmt(eq.tEq, 1)} °C`, thX, -4.18, { color: PALETTE.emerald });

      ctx.restore();
      lab.registerScrubHandle(
        'mix_twater',
        -3.2,
        0.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tWater;
          st.tWater = clamp(Math.round((base - dyPx * 0.45) / 5) * 5, 5, 80);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.orange, axis: 'y', hint: '↕ Su sıcaklığı (°C)', getValue: () => st.tWater }
      );
      lab.registerScrubHandle(
        'mix_mice',
        0.4,
        0.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mIce;
          st.mIce = clamp(Number((Math.round((base - dyPx / 140) * 20) / 20).toFixed(2)), 0.1, 1.5);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Buz kütlesi (kg)', getValue: () => st.mIce }
      );
    },
    measure(st) {
      const state = evalIceWaterAtTime(st, st.simT);
      const { eq, tWaterCurr, tIceCurr, mIceCurr, mWaterCurr } = state;
      const yMin = Math.min(-10, Math.floor(st.tIce / 10) * 10 - 5);
      const yMax = Math.max(20, Math.ceil(st.tWater / 10) * 10 + 5);

      return {
        metrics: [
          { label: 'Denge Sıcaklığı', value: fmt(eq.tEq, 1), unit: '°C' },
          { label: 'Anlık Buz Kütlesi', value: fmt(mIceCurr, 2), unit: 'kg' },
          { label: 'Anlık Su Kütlesi', value: fmt(mWaterCurr, 2), unit: 'kg' },
          { label: 'Aktarılan Isı', value: fmt(eq.qExchanged, 1), unit: 'kJ', energyKind: 'eHeat', joules: eq.qExchanged * 1000 }
        ],
        headers: ['Su (kg)', 'T_su (°C)', 'Buz (kg)', 'T_buz (°C)', 'T_denge (°C)', 'Son Buz (kg)', 'Durum'],
        row: [fmt(st.mWater, 1), fmt(st.tWater, 0), fmt(st.mIce, 2), fmt(st.tIce, 0), fmt(eq.tEq, 1), fmt(eq.mIceFinal, 2), eq.regimeLabel],
        plot: {
          title: 'Isıl Denge Sıcaklık – Zaman Eğrisi',
          xLabel: 'Zaman (s)',
          yLabel: 'Sıcaklık (°C)',
          xMin: 0,
          xMax: 10,
          yMin,
          yMax,
          color: PALETTE.orange,
          primaryLabel: 'Su Sıcaklığı',
          secondaryLabel: 'Buz Sıcaklığı',
          curveFn: (t) => evalIceWaterAtTime(st, t).tWaterCurr,
          secondaryFn: (t) => evalIceWaterAtTime(st, t).tIceCurr,
          point: { x: st.simT, y: tWaterCurr }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.9.2.6-parkur — Çoklu Parkurda Yol, Yer Değiştirme ve Hız–Sürat
   * ========================================================================= */
  {
    code: 'FİZ.9.2.6-parkur',
    grade: 9,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Çoklu Parkurda Yol, Yer Değiştirme ve Hız–Sürat',
    relatedCodes: ['FİZ.9.2.6', 'FİZ.9.2.4', 'FİZ.9.2.5'],
    skill: 'Bilimsel Muhakeme ve Grafik Yorumlama',
    outcome: 'Doğrusal gidiş–dönüş, dik dönüşlü L-parkur ve çembersel yörüngelerde alınan yol ile yer değiştirme büyüklüğünü ve ortalama sürat ile ortalama hız büyüklüğünü karşılaştırır.',
    context: 'Üç farklı geometriye sahip parkurda sabit süratle hareket eden aracın izlediği yol ve yer değiştirme vektörünün canlı analizi.',
    steps: [
      'Çembersel parkurda hareketli yarım tura ulaştığında yer değiştirmenin en büyük değerine (çapa) ulaştığını, tam turda ise sıfırlandığını gözlemle.',
      '2B L-Parkuru seçerek dik köşeyi döndükten sonra alınan yolun yer değiştirmeden nasıl ayrıştığını grafikten incele.',
      '1B Gidiş–Dönüş parkurunda hareketli başlangıç noktasına döndüğünde ortalama süratin sabit kalmasına karşın ortalama hızın sıfıra indiğini doğrula.'
    ],
    misconception: 'Sabit süratle hareket eden bir cismin yer değiştirmesinin her zaman aldığı yola eşit olduğu ve ortalama hız büyüklüğünün ortalama sürate eşit kaldığı sanılır. Oysa hareket yönü değiştiğinde alınan yol sürekli artarken yer değiştirme sabit kalabilir, azalabilir veya sıfırlanabilir.',
    boundary: 'Hareketli parkur boyunca sabit süratle ilerler; dönüş köşelerindeki yön değişimi anlıktır.',
    legend: [
      { color: PALETTE.cyan, label: 'Alınan Yol İzi' },
      { color: PALETTE.red, label: 'Yer Değiştirme Vektörü' },
      { color: PALETTE.emerald, label: 'Anlık Hız Vektörü' }
    ],
    controls: [
      {
        id: 'track',
        label: 'Parkur Türü',
        type: 'select',
        default: 'circle',
        options: [
          { value: 'circle', label: 'Çembersel Parkur (Yarım / Tam Tur)' },
          { value: 'ltrack', label: '2B L-Parkuru (Dik Dönüş)' },
          { value: 'roundtrip', label: '1B Gidiş–Dönüş Parkuru' }
        ]
      },
      { id: 'speed', label: 'Hareket Sürati', min: 2, max: 14, step: 0.5, default: 10, unit: 'm/s' },
      { id: 'size', label: 'Parkur Ölçeği', min: 10, max: 40, step: 2, default: 16, unit: 'm' }
    ],
    presets: [
      { label: 'Çembersel Tam Tur', values: { track: 'circle', speed: 10, size: 16 } },
      { label: '3–4–5 Dik L-Parkur', values: { track: 'ltrack', speed: 8, size: 20 } },
      { label: '1B Gidiş–Dönüş', values: { track: 'roundtrip', speed: 8, size: 24 } }
    ],
    probe: {
      question: 'Çembersel bir pistte sabit süratle tam bir tur atarak başlangıç noktasına dönen bir koşucunun bu tur boyunca ortalama hızı ve ortalama sürati için ne söylenebilir?',
      options: [
        'İkisi de sıfırdır.',
        'İkisi de pistin çevresinin süreye oranına eşittir.',
        'Ortalama sürat sıfırdan büyüktür; ortalama hız ise yer değiştirme sıfır olduğundan sıfırdır.',
        'Ortalama hız, ortalama süratten büyüktür.'
      ],
      correct: 2,
      explanation: 'Tam tur sonunda koşucu başladığı noktaya döndüğü için toplam yer değiştirme ve dolayısıyla ortalama hız sıfırdır. Ancak koşucu pistin çevresi kadar yol aldığı için ortalama sürat sıfırdan büyüktür.'
    },
    init(st) {
      st.simT = 0;
      st.finished = false;
    },
    onControlChange(st) {
      st.simT = 0;
      st.finished = false;
    },
    update(st, dt) {
      const k = evalTrackKinematics(st.track, st.size, st.speed, st.simT + dt);
      st.simT = k.t;
      st.finished = k.finished;
    },
    render2D(lab, st) {
      const span = st.size * 1.82;
      lab.setView(0, 0, span, 'm', span * 0.78);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const S = (wx, wy) => lab.toScreen(wx, wy);
      const sc = lab.scale;
      const k = evalTrackKinematics(st.track, st.size, st.speed, st.simT);
      const roadW = clamp(sc * st.size * 0.085, 18, 34);

      // Framed top-down proving-ground turf test arena
      const halfW = span * 0.46;
      const halfH = span * 0.34;
      const frame = lab.drawScienceFrame(-halfW, halfH, halfW, -halfH, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Proving-ground field atmosphere + subtle mowed grid strips
      drawAtmosphere(
        ctx, fx, fy, fw, fh,
        dark ? '#071521' : '#dcfce7',
        dark ? '#0b1e29' : '#ecfdf5',
        dark ? '#06121b' : '#d1fae5',
        0.55
      );
      const stripeW = 36;
      ctx.fillStyle = dark ? 'rgba(16, 185, 129, 0.04)' : 'rgba(22, 163, 74, 0.06)';
      for (let sx = fx; sx < fx + fw; sx += stripeW * 2) {
        ctx.fillRect(sx, fy, stripeW, fh);
      }
      // Subtle compass rose in bottom-left corner
      const cmpX = fx + 34, cmpY = fy + fh - 34;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.34)' : 'rgba(51,65,85,0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cmpX, cmpY, 16, 0, Math.PI * 2);
      ctx.moveTo(cmpX, cmpY - 19); ctx.lineTo(cmpX, cmpY + 15);
      ctx.moveTo(cmpX - 15, cmpY); ctx.lineTo(cmpX + 15, cmpY);
      ctx.stroke();
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath(); ctx.moveTo(cmpX, cmpY - 17); ctx.lineTo(cmpX - 3.5, cmpY - 7); ctx.lineTo(cmpX + 3.5, cmpY - 7); ctx.closePath(); ctx.fill();
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'center';
      ctx.fillText('K', cmpX, cmpY - 21);

      // Reusable path tracer for track asphalt
      const traceTrack = () => {
        ctx.beginPath();
        if (st.track === 'roundtrip') {
          const pL = S(-st.size * 0.5, 0);
          const pR = S(st.size * 0.5, 0);
          ctx.moveTo(pL.x, pL.y);
          ctx.lineTo(pR.x, pR.y);
        } else if (st.track === 'ltrack') {
          const leg1 = st.size;
          const leg2 = 0.72 * st.size;
          const p0 = S(-leg1 * 0.5, -leg2 * 0.45);
          const p1 = S(leg1 * 0.5, -leg2 * 0.45);
          const p2 = S(leg1 * 0.5, leg2 * 0.50);
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
        } else {
          const c = S(0, 0);
          const rPx = Math.max(20, (st.size * 0.5) * sc);
          ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
        }
      };

      // Multi-layered realistic test-track roadway: shadow -> curb border -> red-white rumble strip -> dark asphalt -> dashed lane line
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.save();
      ctx.translate(0, 4);
      traceTrack();
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.28)';
      ctx.lineWidth = roadW + 10;
      ctx.stroke();
      ctx.restore();

      traceTrack();
      ctx.strokeStyle = dark ? '#cbd5e1' : '#f8fafc';
      ctx.lineWidth = roadW + 8;
      ctx.stroke();

      traceTrack();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = roadW + 6;
      ctx.setLineDash([12, 12]);
      ctx.stroke();
      ctx.setLineDash([]);

      traceTrack();
      ctx.strokeStyle = dark ? '#1e293b' : '#334155';
      ctx.lineWidth = roadW;
      ctx.stroke();

      traceTrack();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Geometry landmark tags & brackets
      if (st.track === 'roundtrip') {
        const pL = S(-st.size * 0.5, 0), pR = S(st.size * 0.5, 0);
        drawDimBracket(ctx, pL.x, pL.y + roadW * 0.5 + 18, pR.x, pR.y + roadW * 0.5 + 18, `L = ${fmt(st.size, 0)} m (Gidiş–Dönüş: ${fmt(st.size * 2, 0)} m)`, PALETTE.amber, dark, 0);
        drawPill(ctx, pR.x, pR.y - roadW * 0.5 - 16, 'Dönüş', PALETTE.amber, dark, { fontSize: 9.4, height: 18, padX: 6 });
      } else if (st.track === 'ltrack') {
        const leg1 = st.size, leg2 = 0.75 * st.size;
        const p0 = S(-leg1 * 0.5, -leg2 * 0.45), p1 = S(leg1 * 0.5, -leg2 * 0.45), p2 = S(leg1 * 0.5, leg2 * 0.50);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(p1.x - 14, p1.y - 14, 14, 14);
        drawPill(ctx, (p0.x + p1.x) * 0.5, p0.y + roadW * 0.5 + 16, `${fmt(leg1, 0)} m`, PALETTE.cyan, dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
        drawPill(ctx, p1.x + roadW * 0.5 + 28, (p1.y + p2.y) * 0.5, `${fmt(leg2, 0)} m`, PALETTE.cyan, dark, { fontSize: 9.4, height: 18, padX: 6, mono: true });
      } else {
        const c = S(0, 0);
        const pHalf = S(st.size * 0.5, 0);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = rgbaFromHex(PALETTE.amber, 0.45);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(S(-st.size * 0.5, 0).x, c.y); ctx.lineTo(pHalf.x, c.y); ctx.stroke();
        ctx.setLineDash([]);
        drawBrassPin(ctx, c.x, c.y, 4.2, 'brass');
        ctx.font = '600 9.6px "JetBrains Mono", monospace';
        ctx.fillStyle = toneColor(PALETTE.amber, dark);
        ctx.textAlign = 'center';
        ctx.fillText(`Çap = ${fmt(st.size, 0)} m`, c.x, c.y - 8);
        drawPill(ctx, pHalf.x + 42, c.y, 'Yarım Tur', PALETTE.amber, dark, { fontSize: 9.2, height: 18, padX: 6 });
      }

      // Luminous glowing traveled distance trace (Alınan Yol s)
      const steps = 72;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const ti = (i / steps) * k.t;
        const ki = evalTrackKinematics(st.track, st.size, st.speed, ti);
        const sp = S(ki.x, ki.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Checkered start beacon pin
      const pStart = S(k.x0, k.y0);
      drawShadedSphere(ctx, pStart.x, pStart.y, 8.2, PALETTE.emerald, { glow: 0.6 });
      drawPill(ctx, pStart.x, pStart.y - 20, 'Başlangıç', PALETTE.emerald, dark, { fontSize: 9.4, height: 18, padX: 6 });

      // Displacement straight-line glowing crimson vector (Δx⃗)
      const pCar = S(k.x, k.y);
      if (k.dispMag > 0.15) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.lineWidth = 8.5;
        ctx.beginPath(); ctx.moveTo(pStart.x, pStart.y); ctx.lineTo(pCar.x, pCar.y); ctx.stroke();
        drawArrowPx(ctx, pStart.x, pStart.y, pCar.x, pCar.y, PALETTE.red, 3.2, 9.5, { outline: true });
        drawPill(ctx, (pStart.x + pCar.x) * 0.5, (pStart.y + pCar.y) * 0.5 - 15, `Δx⃗ = ${fmt(k.dispMag, 1)} m`, PALETTE.red, dark, { fontSize: 9.8, height: 19, padX: 7, mono: true });
      }

      // Unified top-down fastback touring sedan with warm headlight cones
      const heading = Math.atan2(-k.vy, k.vx);
      lab.drawCarPx(pCar.x, pCar.y, 34, 18, {
        view: 'top',
        color: PALETTE.amber,
        angleRad: heading,
        headlights: true,
        beamLen: 34
      });

      // Instantaneous velocity vector
      if (lab.showVectors && !k.finished) {
        const vNorm = Math.max(0.1, Math.hypot(k.vx, k.vy));
        const vPx = 38;
        drawArrowPx(ctx, pCar.x, pCar.y, pCar.x + (k.vx / vNorm) * vPx, pCar.y - (k.vy / vNorm) * vPx, PALETTE.emerald, 2.6, 8, { outline: true });
      }

      // Twin compact digital LCD meters in top-right (Alınan Yol vs Yer Değiştirme)
      const mW = clamp(fw * 0.165, 108, 134);
      drawDigitalMeter(ctx, fx + fw - mW * 2 - 22, fy + 12, mW, 58, {
        title: 'ALINAN YOL (s)',
        value: fmt(k.s, 1),
        unit: 'm',
        sub: `Sürat ${fmt(k.avgSpeed, 1)} m/s`,
        accent: PALETTE.cyan,
        dark,
        radius: 8
      });
      drawDigitalMeter(ctx, fx + fw - mW - 14, fy + 12, mW, 58, {
        title: 'YER DEĞİŞTİRME',
        value: fmt(k.dispMag, 1),
        unit: 'm',
        sub: `Hız ${fmt(k.avgVelMag, 1)} m/s`,
        accent: PALETTE.red,
        dark,
        radius: 8
      });

      drawPill(ctx, fx + 14, fy + 22, `t = ${fmt(k.t, 1)} / ${fmt(k.totalTime, 1)} s  ·  v = ${fmt(st.speed, 0)} m/s`, PALETTE.amber, dark, { align: 'left', fontSize: 10.2, height: 22, dot: true });

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      ctx.restore();
    },
    measure(st) {
      const k = evalTrackKinematics(st.track, st.size, st.speed, st.simT);
      const trackName = st.track === 'circle'
        ? 'Çembersel'
        : st.track === 'ltrack'
          ? '2B L-Parkur'
          : '1B Gidiş–Dönüş';

      return {
        metrics: [
          { label: 'Alınan Yol', value: fmt(k.s, 1), unit: 'm' },
          { label: 'Yer Değiştirme', value: fmt(k.dispMag, 1), unit: 'm' },
          { label: 'Ortalama Sürat', value: fmt(k.avgSpeed, 1), unit: 'm/s' },
          { label: 'Ortalama Hız', value: fmt(k.avgVelMag, 1), unit: 'm/s' }
        ],
        headers: ['Parkur', 'Süre (s)', 'Alınan Yol (m)', 'Yer Değiştirme (m)', 'Ort. Sürat (m/s)', 'Ort. Hız (m/s)'],
        row: [trackName, fmt(k.t, 2), fmt(k.s, 1), fmt(k.dispMag, 1), fmt(k.avgSpeed, 1), fmt(k.avgVelMag, 1)],
        plot: {
          title: 'Alınan Yol ve Yer Değiştirme – Zaman',
          xLabel: 'Zaman (s)',
          yLabel: 'Uzunluk (m)',
          xMin: 0,
          xMax: Math.max(1, Math.ceil(k.totalTime * 10) / 10),
          yMin: 0,
          yMax: Math.ceil(k.totalDist * 1.1),
          color: PALETTE.cyan,
          primaryLabel: 'Alınan Yol',
          secondaryLabel: 'Yer Değiştirme',
          curveFn: (t) => evalTrackKinematics(st.track, st.size, st.speed, t).s,
          secondaryFn: (t) => evalTrackKinematics(st.track, st.size, st.speed, t).dispMag,
          point: { x: k.t, y: k.s }
        }
      };
    }
  }
];
