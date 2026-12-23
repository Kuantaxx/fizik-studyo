/**
 * 9. Sınıf Fizik — Akışkanlar (Katı Basıncı, Sıvı Basıncı, Açık Hava, Arşimet, Bernoulli)
 * TYMM: FİZ.9.3.1, FİZ.9.3.2, FİZ.9.3.4, FİZ.9.3.5, FİZ.9.3.7
 */
import { CONST, PLANETS, clamp, deg2rad, lerp, fmt, barometerColumn } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addBench, addBeakerWithFluid, addInstrumentDisplay, customMat, makeHelixSpring, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSkyBackdrop, drawFlowStreamlines, drawInstrumentPill } from './g9_visual_kit.js';

export function barometerTube(state) {
  const fluidRho = Number(state.fluidRho);
  const { pressure, height, length } = barometerColumn({ ...state, fluidRho });
  return { pressure, height, length, tubeLength: 1.15 * CONST.rho_hg / fluidRho };
}

const VENTURI_INLET_DIAMETER = 0.20;
const WATER_VAPOR_PRESSURE_20C = 2340; // Pa, absolute

// Shared geometry & water-conservation helpers for FİZ.9.3.5 (Arşimet Kaldırma Kuvveti)
const BUOY_GROUND_Y = -3.4;
const BUOY_TANK_L = -4.8;
const BUOY_TANK_R = 0.8;
const BUOY_TANK_CX = -2.0;
const BUOY_TANK_TOP = 1.4;
const BUOY_WATER_Y = 0.65;
const BUOY_BENCH_X = 6.95;
const BUOY_DROP_PER_L = 0.11;
const BUOY_AIR_GAP = 0.16;

function buoyancyBlockSize2D(volL) {
  return clamp(1.1 + Math.cbrt(volL) * 0.55, 1.3, 2.1);
}
function buoyancyTargetPos(state) {
  if (state.rhoObj < state.rhoFluid) return clamp(state.rhoObj / Math.max(1, state.rhoFluid), 0, 1);
  if (state.rhoObj === state.rhoFluid) return 1.45;
  return 2.0;
}
function buoyancyPosToY(pos, waterY, floorCenterY, size) {
  const p = clamp(pos, -0.24, 2.0);
  if (p <= 1) return waterY + (0.5 - p) * size;
  return lerp(waterY - size * 0.5, floorCenterY, p - 1);
}
function buoyancyYToPos(wy, waterY, floorCenterY, size) {
  const surfCenterY = waterY + size * 0.5;
  const fullTopCenterY = waterY - size * 0.5;
  if (wy >= fullTopCenterY) return clamp((surfCenterY - wy) / Math.max(0.05, size), -0.24, 1);
  return 1 + clamp((fullTopCenterY - wy) / Math.max(0.05, fullTopCenterY - floorCenterY), 0, 1);
}
function solveTankImmersion(blockBotY, waterY, bSize, volL, maxSubL) {
  const prevMax = Math.max(0, Number(maxSubL) || 0);
  const deficitWaterY = waterY - prevMax * BUOY_DROP_PER_L;
  if (blockBotY >= deficitWaterY) {
    return { subFrac: 0, curSubL: 0, waterLevelY: deficitWaterY, newMaxSubL: prevMax };
  }
  const denom = Math.max(0.25, bSize - volL * BUOY_DROP_PER_L);
  let subFrac = clamp((deficitWaterY - blockBotY) / denom, 0, 1);
  let curSubL = volL * subFrac;
  if (curSubL > prevMax) {
    subFrac = clamp((waterY - blockBotY) / Math.max(0.05, bSize), 0, 1);
    curSubL = volL * subFrac;
  }
  const newMaxSubL = Math.max(prevMax, curSubL);
  const waterLevelY = waterY - Math.max(0, newMaxSubL - curSubL) * BUOY_DROP_PER_L;
  return { subFrac, curSubL, waterLevelY, newMaxSubL };
}
function buoyancyCarryCoords2D(carryU, bSize) {
  const t = clamp(carryU, 0, 1);
  const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const sx = BUOY_BENCH_X;
  const sy = BUOY_GROUND_Y + bSize * 0.5;
  const ex = BUOY_TANK_CX;
  const ey = BUOY_WATER_Y + bSize * 0.5 + BUOY_AIR_GAP;
  const peakY = BUOY_TANK_TOP + bSize * 0.5 + 1.15;
  const x = lerp(sx, ex, e);
  const y = lerp(sy, ey, e) + Math.sin(Math.PI * e) * (peakY - lerp(sy, ey, 0.5));
  return { x, y };
}
function buoyancySnapshot(state) {
  const volL = Math.max(0.1, Number(state.volL) || 2.0);
  const Vm3 = volL * 0.001;
  const G = Vm3 * state.rhoObj * CONST.g;
  const bSize = buoyancyBlockSize2D(volL);
  const floorCenterY = BUOY_GROUND_Y + bSize * 0.5 + 0.04;
  const maxFloatFrac = state.rhoObj < state.rhoFluid ? state.rhoObj / Math.max(1, state.rhoFluid) : 1.0;
  const prevMaxL = clamp(Number(state.maxSubL) || 0, 0, volL);
  const suspended = state.suspendMode === 'dynamo';

  let objX = BUOY_TANK_CX;
  let objY = BUOY_GROUND_Y + bSize * 0.5;
  let subFrac = 0;
  let curSubL = 0;
  let overflowL = prevMaxL;
  let waterLevelY = BUOY_WATER_Y - prevMaxL * BUOY_DROP_PER_L;
  let onBench = false;
  let onTankFloor = false;
  let inTank = false;
  let hangingInAir = false;
  let slackCord = false;

  if (suspended) {
    const dynProg = clamp(state.dynProg ?? 0, 0, 1);
    const reqFrac = clamp((state.immersion || 0) / 100, 0, 1);
    const effReq = reqFrac * dynProg;
    if (dynProg <= 1e-4 || reqFrac <= 1e-4) {
      objY = BUOY_WATER_Y + bSize * 0.5 + BUOY_AIR_GAP;
      hangingInAir = true;
    } else {
      inTank = true;
      const airOffset = BUOY_AIR_GAP * (1 - clamp(dynProg * 5, 0, 1));
      const reqBotY = BUOY_WATER_Y + airOffset - effReq * bSize;
      const sol = solveTankImmersion(reqBotY, BUOY_WATER_Y, bSize, volL, prevMaxL);
      if (state.rhoObj < state.rhoFluid && sol.subFrac > maxFloatFrac) {
        subFrac = maxFloatFrac;
        curSubL = volL * subFrac;
        overflowL = Math.max(prevMaxL, curSubL);
        waterLevelY = BUOY_WATER_Y - Math.max(0, overflowL - curSubL) * BUOY_DROP_PER_L;
        objY = waterLevelY + (0.5 - subFrac) * bSize;
        slackCord = true;
      } else {
        subFrac = sol.subFrac;
        curSubL = sol.curSubL;
        overflowL = sol.newMaxSubL;
        waterLevelY = sol.waterLevelY;
        objY = reqBotY + bSize * 0.5;
        hangingInAir = subFrac <= 0.002;
      }
    }
  } else if (state._freeDragging) {
    objX = Number.isFinite(state.dragX) ? state.dragX : BUOY_BENCH_X;
    objY = Number.isFinite(state.dragY) ? state.dragY : BUOY_GROUND_Y + bSize * 0.5;
    const overMouth = objX >= BUOY_TANK_L + bSize * 0.25 && objX <= BUOY_TANK_R - bSize * 0.25;
    if (overMouth) {
      inTank = objY - bSize * 0.5 < BUOY_TANK_TOP;
      const sol = solveTankImmersion(objY - bSize * 0.5, BUOY_WATER_Y, bSize, volL, prevMaxL);
      subFrac = sol.subFrac;
      curSubL = sol.curSubL;
      overflowL = sol.newMaxSubL;
      waterLevelY = sol.waterLevelY;
    }
  } else if ((state.placement || 'bench') === 'bench') {
    objX = BUOY_BENCH_X;
    objY = BUOY_GROUND_Y + bSize * 0.5;
    onBench = true;
  } else if (state.placement === 'carrying') {
    const p = buoyancyCarryCoords2D(state.carryU || 0, bSize);
    objX = p.x;
    objY = p.y;
  } else {
    inTank = true;
    objX = BUOY_TANK_CX;
    const pos = clamp(state.freePos ?? -0.08, -0.24, 2.0);
    objY = buoyancyPosToY(pos, BUOY_WATER_Y, floorCenterY, bSize);
    const sol = solveTankImmersion(objY - bSize * 0.5, BUOY_WATER_Y, bSize, volL, prevMaxL);
    subFrac = sol.subFrac;
    curSubL = sol.curSubL;
    overflowL = sol.newMaxSubL;
    waterLevelY = sol.waterLevelY;
    onTankFloor = state.rhoObj > state.rhoFluid && pos >= 1.995;
  }

  const curFk = curSubL * 0.001 * state.rhoFluid * CONST.g;
  const overflowWeight = overflowL * 0.001 * state.rhoFluid * CONST.g;
  const T = suspended ? Math.max(0, G - curFk) : 0;
  const N = onBench ? G : (onTankFloor ? Math.max(0, G - curFk) : 0);
  const eqSubFrac = suspended ? Math.min(clamp((state.immersion || 0) / 100, 0, 1), maxFloatFrac) : maxFloatFrac;
  const isAtModelEquilibrium = !state._freeDragging && Boolean(state.finished)
    && (suspended ? Math.abs(subFrac - eqSubFrac) < 0.015 : (inTank && Math.abs(subFrac - eqSubFrac) < 0.015));
  return {
    volL, Vm3, G, bSize, floorCenterY, maxFloatFrac, suspended,
    objX, objY, subFrac, curSubL, overflowL, overflowWeight, waterLevelY,
    curFk, T, N, onBench, onTankFloor, inTank, hangingInAir, slackCord,
    eqSubFrac, isAtModelEquilibrium
  };
}
function hasOverflowStream(state, overflowL) {
  if (overflowL <= 0.01) return false;
  return state._freeDragging ? performance.now() < state.dragPourUntil : state.dripTimer > 0;
}

function releaseBuoyancyFreeDrag(state) {
  state.dragPourUntil = 0;
  const volL = Math.max(0.1, Number(state.volL) || 2.0);
  const bSize = buoyancyBlockSize2D(volL);
  const half = bSize * 0.5;
  const floorCenterY = BUOY_GROUND_Y + half + 0.04;
  const maxFloatFrac = state.rhoObj < state.rhoFluid ? state.rhoObj / Math.max(1, state.rhoFluid) : 1.0;
  state._freeDragging = false;
  state._drag3DX = null;
  state._drag3DY = null;
  state.freeVy = 0;
  const dx = Number.isFinite(state.dragX) ? state.dragX : BUOY_BENCH_X;
  const dy = Number.isFinite(state.dragY) ? state.dragY : BUOY_GROUND_Y + half;
  if (dx > BUOY_TANK_R + 0.25) {
    state.placement = 'bench';
    state.carryU = 0;
    state.settleU = 0;
    state.dragX = BUOY_BENCH_X;
    state.dragY = BUOY_GROUND_Y + half;
    state.dripTimer = 0;
    state.finished = false;
    return;
  }
  state.placement = 'tank';
  state.carryU = 1;
  const prevMax = clamp(Number(state.maxSubL) || 0, 0, volL);
  const pos = buoyancyYToPos(dy, BUOY_WATER_Y, floorCenterY, bSize);
  const botY = buoyancyPosToY(pos, BUOY_WATER_Y, floorCenterY, bSize) - half;
  const sol = solveTankImmersion(botY, BUOY_WATER_Y, bSize, volL, prevMax);
  state.maxSubL = sol.newMaxSubL;
  state._lastDisplaced = sol.newMaxSubL;
  state.freePos = pos;
  if (state.rhoObj === state.rhoFluid && sol.subFrac >= 0.992) {
    state._freeTarget = pos;
    state.settleU = 1;
    state.dripTimer = 0;
    state.finished = true;
    return;
  }
  const eqWaterY = BUOY_WATER_Y - Math.max(0, sol.newMaxSubL - volL * maxFloatFrac) * BUOY_DROP_PER_L;
  const target = state.rhoObj < state.rhoFluid
    ? buoyancyYToPos(eqWaterY + (0.5 - maxFloatFrac) * bSize, BUOY_WATER_Y, floorCenterY, bSize)
    : buoyancyTargetPos(state);
  state._freeTarget = target;
  const atRest = (state.rhoObj > state.rhoFluid && pos >= 1.995)
    || (state.rhoObj < state.rhoFluid && Math.abs(pos - target) < 0.008);
  if (atRest) {
    state.freePos = target;
    state.settleU = 1;
    state.dripTimer = 0;
    state.finished = true;
    return;
  }
  state._gentleDrop = sol.subFrac <= maxFloatFrac;
  state.settleU = 0.25;
  state.finished = false;
  return 'play';
}

function venturiThroat(state, diameter = state.d2) {
  const speed = state.v1 * (VENTURI_INLET_DIAMETER / diameter) ** 2;
  const pressure = state.p1kPa * 1000 + 0.5 * CONST.rho_water * (state.v1 ** 2 - speed ** 2);
  return { speed, pressure, valid: pressure >= WATER_VAPOR_PRESSURE_20C };
}

export const GRADE9_FLUIDS = [
  /* =========================================================================
   * 1. FİZ.9.3.1 — Katı Basıncı ve Sünger Zemin Çökmesi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.1',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Katı Basıncı ve Yüzey Alanı',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Basıncı etkileyen değişkenleri belirlemek için kuvvet ve temas alanı ölçümlerini karşılaştırır.',
    context: 'Kar ayakkabısının kara batmaması veya bıçağın keskin yüzeyinin küçük olması gibi günlük olayları sünger zemin üzerindeki çökme miktarını gözlemleyerek incelemek.',
    steps: [
      'Tahmin Et: Aynı kütleye sahip bir bloğu daha dar bir yüzeye koyarsan ağırlığı ve zemine yaptığı basınç nasıl değişir?',
      'Gözle: Kütleyi sabit tutup temas alanını yarıya indir; sonra alanı sabit tutup kütleyi ve zemin eğimini değiştirerek basınç ve çökme miktarını kaydet.',
      'Açıkla: Ağırlık ile katı basıncı arasındaki farkı, eğim arttıkça basıncın nasıl etkilendiğini dik kuvvet bileşeniyle birlikte açıkla.'
    ],
    misconception: 'Katı basıncının ağırlıkla aynı kavram olduğu sanılır; oysa aynı ağırlıktaki bir cisim daha dar bir yüzey üzerine konulduğunda ağırlığı değişmezken basıncı artar.',
    boundary: 'Rijit homojen blok ve doğrusal elastik sünger zemin varsayılır; eğik düzlemde bloğun kaymaması için yeterli statik sürtünme bulunduğu kabul edilir.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık (G)' },
      { color: PALETTE.emerald, label: 'Zemin Tepkisi (N)' },
      { color: PALETTE.amber, label: 'Sünger Çökmesi' }
    ],
    controls: [
      { id: 'mass', label: 'Blok Kütlesi', min: 1, max: 20, step: 1, default: 8, unit: 'kg' },
      { id: 'area', label: 'Temas Alanı', min: 0.05, max: 0.50, step: 0.05, default: 0.20, unit: 'm²' },
      { id: 'inclineDeg', label: 'Zemin Eğimi', min: 0, max: 45, step: 5, default: 0, unit: '°' }
    ],
    presets: [
      { label: 'Geniş Taban', values: { mass: 10, area: 0.50, inclineDeg: 0 } },
      { label: 'Dar Taban', values: { mass: 10, area: 0.05, inclineDeg: 0 } },
      { label: 'Eğik Düzlem', values: { mass: 12, area: 0.20, inclineDeg: 30 } }
    ],
    probe: {
      question: 'Yatay sünger zemin üzerindeki bir bloğun kütlesi 2 katına çıkarılıp temas yüzey alanı yarıya indirilirse zemine uyguladığı basınç nasıl değişir?',
      options: ['Değişmez', '2 katına çıkar', '4 katına çıkar', 'Yarıya iner'],
      correct: 2,
      explanation: 'Katı basıncı yüzeye dik kuvvet ile doğru, temas yüzey alanı ile ters orantılıdır. Ağırlık iki katına çıkıp temas alanı yarıya indiğinde basınç 4 katına çıkar.'
    },
    init(state) {
      const G = (state.mass ?? 8) * CONST.g;
      const P = (G * Math.cos(deg2rad(state.inclineDeg ?? 0))) / (state.area ?? 0.2);
      state.sinkCur = clamp((P / 3500) * 0.72, 0.04, 0.85);
      state.sinkVel = 0;
    },
    update(state, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      const G = state.mass * CONST.g;
      const P = (G * Math.cos(deg2rad(state.inclineDeg))) / state.area;
      const targetSink = clamp((P / 3500) * 0.72, 0.04, 0.85);
      const sCur = Number.isFinite(state.sinkCur) ? state.sinkCur : targetSink;
      const sVel = Number.isFinite(state.sinkVel) ? state.sinkVel : 0;
      // Viscoelastic damped sponge compression dynamics
      const acc = 120 * (targetSink - sCur) - 14 * sVel;
      state.sinkVel = sVel + acc * step;
      state.sinkCur = clamp(sCur + state.sinkVel * step, 0.02, 0.92);
    },
    render2D(lab, state) {
      lab.setView(0, 0.3, 15);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const G = state.mass * CONST.g;
      const alpha = deg2rad(state.inclineDeg);
      const N = G * Math.cos(alpha);
      const P = N / state.area; // Pa

      // Visual sponge depression driven by viscoelastic damped dynamics
      const sink = Number.isFinite(state.sinkCur) ? state.sinkCur : clamp((P / 3500) * 0.72, 0.04, 0.85);
      const blockW = clamp(0.9 + state.area * 5.8, 1.1, 3.9);
      const blockH = clamp(1.0 + state.mass * 0.075, 1.1, 2.5);

      const benchY = -2.35;
      const hingeX = -4.0;
      const hingeY = -1.95;
      const plankLenW = 8.2;
      const midAlongW = 4.0; // at alpha=0, block sits centered at x = 0
      const pivot = lab.toScreen(hingeX, hingeY);
      const sc = lab.scale;

      const isDark = lab.isDark;
      const pNorm = clamp(P / 2400, 0.12, 1.0);

      // Subtle studio radial spotlight behind the apparatus
      ctx.save();
      const pHalo = lab.toScreen(0, 0.5);
      const haloR = (6.8 + 0.16 * Math.sin((state.t || 0) * 2.8)) * sc;
      const haloGrad = ctx.createRadialGradient(pHalo.x, pHalo.y, 18, pHalo.x, pHalo.y, haloR);
      haloGrad.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(59, 130, 246, 0.08)');
      haloGrad.addColorStop(0.6, isDark ? 'rgba(234, 179, 8, 0.04)' : 'rgba(250, 204, 21, 0.05)');
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(pHalo.x, pHalo.y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Laboratory workbench underneath the hinged incline ramp
      lab.drawLabBench(benchY, -7.2, 7.2, { thickness: 0.42, ticks: true });

      // Machined hinge pedestal with bolted flange + telescoping threaded screw jack when tilted
      const pedTop = lab.toScreen(hingeX, hingeY);
      const pedBot = lab.toScreen(hingeX, benchY);
      ctx.save();
      // Subtle cast ambient shadow underneath horizontal ramp
      if (state.inclineDeg === 0) {
        const pShL = lab.toScreen(hingeX, benchY);
        const pShR = lab.toScreen(hingeX + plankLenW, benchY);
        const shGrad = ctx.createLinearGradient(0, pShL.y - 6, 0, pShL.y + 8);
        shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
        shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(pShL.x, pShL.y - 4, pShR.x - pShL.x, 12);
      }

      // Soft contact shadow under hinge flange
      const aoL = ctx.createRadialGradient(pedBot.x, pedBot.y + 1, 2, pedBot.x, pedBot.y + 1, 26);
      aoL.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
      aoL.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aoL;
      ctx.save();
      ctx.translate(pedBot.x, pedBot.y + 1);
      ctx.scale(26, 6);
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.restore();
      ctx.fill();

      // Pedestal tower with vertical metallic shading
      const pedGrad = ctx.createLinearGradient(pedTop.x - 16, 0, pedTop.x + 16, 0);
      pedGrad.addColorStop(0, '#1e293b');
      pedGrad.addColorStop(0.32, '#94a3b8');
      pedGrad.addColorStop(0.55, '#cbd5e1');
      pedGrad.addColorStop(0.82, '#475569');
      pedGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = pedGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pedTop.x - 15, pedBot.y - 4);
      ctx.lineTo(pedTop.x - 7, pedTop.y);
      ctx.lineTo(pedTop.x + 7, pedTop.y);
      ctx.lineTo(pedTop.x + 15, pedBot.y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bolted flange foot plate on hinge pedestal
      ctx.fillStyle = isDark ? '#334155' : '#475569';
      ctx.beginPath();
      ctx.roundRect(pedBot.x - 21, pedBot.y - 5, 42, 6, 2);
      ctx.fill();
      for (const bx of [-15, 15]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(pedBot.x + bx, pedBot.y - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Telescoping threaded steel support jack & engraved quadrant arc under elevated right side
      if (state.inclineDeg > 0) {
        const arcR = 2.0 * sc;
        ctx.save();
        ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(71, 85, 105, 0.10)';
        ctx.beginPath();
        ctx.moveTo(pedTop.x, pedTop.y);
        ctx.arc(pedTop.x, pedTop.y, arcR, 0, -alpha, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.35)' : 'rgba(51, 65, 85, 0.35)';
        ctx.lineWidth = 1;
        for (let d = 5; d < state.inclineDeg; d += 5) {
          const r = deg2rad(d);
          const tl = d % 15 === 0 ? 8 : 4;
          ctx.beginPath();
          ctx.moveTo(pedTop.x + Math.cos(r) * (arcR - tl), pedTop.y - Math.sin(r) * (arcR - tl));
          ctx.lineTo(pedTop.x + Math.cos(r) * arcR, pedTop.y - Math.sin(r) * arcR);
          ctx.stroke();
        }
        ctx.restore();

        const jackAlong = plankLenW - 0.75;
        const jackX = hingeX + jackAlong * Math.cos(alpha);
        const jackTopY = hingeY + jackAlong * Math.sin(alpha);
        const jTop = lab.toScreen(jackX, jackTopY);
        const jBot = lab.toScreen(jackX, benchY);
        const jH = Math.max(8, jBot.y - jTop.y);
        const collarY = jTop.y + jH * 0.46;

        const aoR = ctx.createRadialGradient(jBot.x, jBot.y + 1, 2, jBot.x, jBot.y + 1, 24);
        aoR.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
        aoR.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aoR;
        ctx.save();
        ctx.translate(jBot.x, jBot.y + 1);
        ctx.scale(24, 5.5);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
        ctx.fill();

        // Threaded gleaming chrome upper lead-screw shaft
        const rodGrad = ctx.createLinearGradient(jTop.x - 4, 0, jTop.x + 4, 0);
        rodGrad.addColorStop(0, '#475569');
        rodGrad.addColorStop(0.45, '#f8fafc');
        rodGrad.addColorStop(1, '#334155');
        ctx.fillStyle = rodGrad;
        ctx.fillRect(jTop.x - 3.6, jTop.y, 7.2, collarY - jTop.y);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
        ctx.lineWidth = 0.9;
        for (let ty = jTop.y + 4; ty < collarY - 2; ty += 5) {
          ctx.beginPath();
          ctx.moveTo(jTop.x - 3.6, ty);
          ctx.lineTo(jTop.x + 3.6, ty + 1.5);
          ctx.stroke();
        }

        // Outer brushed steel sleeve barrel
        const brlGrad = ctx.createLinearGradient(jTop.x - 7, 0, jTop.x + 7, 0);
        brlGrad.addColorStop(0, '#1e293b');
        brlGrad.addColorStop(0.38, '#94a3b8');
        brlGrad.addColorStop(0.75, '#334155');
        brlGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = brlGrad;
        ctx.beginPath();
        ctx.roundRect(jTop.x - 6.5, collarY, 13, jBot.y - collarY - 4, 2);
        ctx.fill();

        // Knurled brass locking collar ring
        const nutGrad = ctx.createLinearGradient(jTop.x - 10, 0, jTop.x + 10, 0);
        nutGrad.addColorStop(0, '#92400e');
        nutGrad.addColorStop(0.42, '#fde047');
        nutGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = nutGrad;
        ctx.beginPath();
        ctx.roundRect(jTop.x - 10, collarY - 4, 20, 8, 2.5);
        ctx.fill();

        // Cast-iron foot flange & top pivot rivet
        ctx.fillStyle = isDark ? '#334155' : '#475569';
        ctx.beginPath();
        ctx.roundRect(jBot.x - 18, jBot.y - 6, 36, 6, 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(jTop.x, jTop.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(pivot.x, pivot.y);
      ctx.rotate(-alpha);
      // Shift local origin to block center along plank (midAlongW) so local drawing stays symmetric
      ctx.translate(midAlongW * sc, 0);

      // Brushed extruded aluminum base plank with recessed T-slot groove & end rivets
      const plankW = plankLenW * sc;
      const plankH = 0.42 * sc;
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.20)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      const plankGrad = ctx.createLinearGradient(0, 0, 0, plankH);
      plankGrad.addColorStop(0, isDark ? '#94a3b8' : '#e2e8f0');
      plankGrad.addColorStop(0.18, isDark ? '#64748b' : '#cbd5e1');
      plankGrad.addColorStop(0.55, isDark ? '#334155' : '#94a3b8');
      plankGrad.addColorStop(1, isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = plankGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-midAlongW * sc - 6, 0, plankW + 6, plankH, 4.5);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.28)' : 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-midAlongW * sc - 6, 0, plankW + 6, plankH, 4.5);
      ctx.stroke();

      // Top brushed gleam & horizontal aluminum T-slot track groove
      ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.fillRect(-midAlongW * sc - 2, 1.5, plankW - 2, 2.2);
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(51, 65, 85, 0.28)';
      ctx.fillRect(-midAlongW * sc + 14, plankH * 0.46, plankW - 28, Math.max(2.5, plankH * 0.16));
      for (const rxPos of [plankW - midAlongW * sc - 10, -midAlongW * sc + 20]) {
        ctx.fillStyle = isDark ? '#cbd5e1' : '#f1f5f9';
        ctx.beginPath();
        ctx.arc(rxPos, plankH * 0.52, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Elastic sponge cushion with smooth deformation helper shared by contour, strata & squashing pores
      const spongeH = 1.25 * sc;
      const halfBlockPx = (blockW * sc) * 0.5;
      const sinkPx = sink * sc;
      const spongeW = 7.0 * sc;
      const shoulder = 28;
      const localSinkAt = (px) => {
        const axPx = Math.abs(px);
        if (axPx <= halfBlockPx) return sinkPx;
        if (axPx >= halfBlockPx + shoulder) return 0;
        const u = (axPx - halfBlockPx) / shoulder;
        const s = 1 - u * u * (3 - 2 * u); // smoothstep shoulder roll-off
        return sinkPx * s;
      };
      const traceSpongePath = () => {
        const steps = 80;
        ctx.beginPath();
        ctx.moveTo(-spongeW / 2, 0);
        for (let i = 0; i <= steps; i++) {
          const px = -spongeW / 2 + (spongeW * i) / steps;
          ctx.lineTo(px, -spongeH + localSinkAt(px));
        }
        ctx.lineTo(spongeW / 2, 0);
        ctx.closePath();
      };

      const spGrad = ctx.createLinearGradient(0, -spongeH, 0, 0);
      if (isDark) {
        spGrad.addColorStop(0, '#fde047');
        spGrad.addColorStop(0.28, '#eab308');
        spGrad.addColorStop(0.72, '#ca8a04');
        spGrad.addColorStop(1, '#713f12');
      } else {
        spGrad.addColorStop(0, '#fef9c3');
        spGrad.addColorStop(0.25, '#fef08a');
        spGrad.addColorStop(0.68, '#facc15');
        spGrad.addColorStop(1, '#ca8a04');
      }
      ctx.fillStyle = spGrad;
      traceSpongePath();
      ctx.fill();

      // Clipped subsurface deformation mesh, pressure heatmap bloom & vertically squashing foam cells
      ctx.save();
      traceSpongePath();
      ctx.clip();

      // Radiating subsurface compression stress heatmap beneath footprint
      const stressY = -spongeH + sinkPx;
      const stressRad = Math.max(halfBlockPx * 1.45, (spongeH - sinkPx) * 1.25, 24);
      const hmGrad = ctx.createRadialGradient(0, stressY, halfBlockPx * 0.2, 0, stressY + stressRad * 0.18, stressRad);
      hmGrad.addColorStop(0, `rgba(239, 68, 68, ${(0.22 + pNorm * 0.44).toFixed(2)})`);
      hmGrad.addColorStop(0.48, `rgba(249, 115, 22, ${(0.12 + pNorm * 0.24).toFixed(2)})`);
      hmGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = hmGrad;
      ctx.fillRect(-spongeW / 2, -spongeH, spongeW, spongeH);

      // Curved horizontal elastic strain layers showing downward compression beneath block
      ctx.strokeStyle = isDark ? 'rgba(113, 63, 18, 0.34)' : 'rgba(161, 98, 7, 0.22)';
      ctx.lineWidth = 1.05;
      for (const frac of [0.22, 0.44, 0.66, 0.84]) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const px = -spongeW / 2 + (spongeW * i) / 48;
          const topHere = -spongeH + localSinkAt(px);
          const py = topHere * frac;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Faint vertical grid columns bowing subtly under pressure edges
      ctx.strokeStyle = isDark ? 'rgba(113, 63, 18, 0.18)' : 'rgba(161, 98, 7, 0.13)';
      ctx.lineWidth = 0.85;
      for (let gx = -spongeW * 0.45; gx <= spongeW * 0.45; gx += 26) {
        const sLocal = localSinkAt(gx);
        ctx.beginPath();
        ctx.moveTo(gx, -spongeH + sLocal);
        ctx.lineTo(gx, 0);
        ctx.stroke();
      }

      // Multi-row deterministic polyurethane pores that visibly flatten as foam compresses
      const rows = [0.2, 0.42, 0.64, 0.84];
      for (let r = 0; r < rows.length; r++) {
        const offset = (r % 2) * 11;
        for (let idx = 0; idx < 22; idx++) {
          const px = -spongeW * 0.48 + offset + idx * (spongeW * 0.046);
          if (px > spongeW * 0.48) continue;
          const seed = Math.sin(idx * 12.9898 + r * 78.233) * 43758.5453;
          const fracJitter = (seed - Math.floor(seed) - 0.5) * 0.08;
          const sLocal = localSinkAt(px);
          const colH = Math.max(8, spongeH - sLocal);
          const strain = clamp(sLocal / Math.max(1, spongeH), 0, 0.78);
          const py = -colH * clamp(rows[r] + fracJitter, 0.08, 0.94);
          const baseR = 1.6 + ((idx * 7 + r * 3) % 3) * 0.72;
          const rxP = baseR * (1 + strain * 0.32);
          const ryP = Math.max(0.75, baseR * (1 - strain * 0.58));
          ctx.fillStyle = isDark ? 'rgba(66, 32, 6, 0.30)' : 'rgba(133, 77, 14, 0.22)';
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(Math.max(0.01, rxP), Math.max(0.01, ryP));
          ctx.beginPath();
          ctx.arc(0, 0, 1, 0, Math.PI * 2);
          ctx.restore();
          ctx.fill();
        }
      }

      // Soft bottom contact darkening where sponge sits on aluminum plank
      const botAO = ctx.createLinearGradient(0, -10, 0, 0);
      botAO.addColorStop(0, 'rgba(66, 32, 6, 0)');
      botAO.addColorStop(1, 'rgba(66, 32, 6, 0.34)');
      ctx.fillStyle = botAO;
      ctx.fillRect(-spongeW / 2, -10, spongeW, 10);

      // Soft upper rim specular gleam along unloaded sponge crown
      ctx.strokeStyle = isDark ? 'rgba(254, 249, 195, 0.42)' : 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2.4;
      traceSpongePath();
      ctx.stroke();
      ctx.restore();

      // Crisp sponge border outline
      ctx.strokeStyle = isDark ? '#facc15' : '#a16207';
      ctx.lineWidth = 1.8;
      traceSpongePath();
      ctx.stroke();

      // Precision anodized compression depth ruler & live glowing pointer arrow on right of sponge
      const scaleX = spongeW / 2 + 10;
      const rulerGrad = ctx.createLinearGradient(scaleX, 0, scaleX + 16, 0);
      rulerGrad.addColorStop(0, isDark ? '#334155' : '#f1f5f9');
      rulerGrad.addColorStop(1, isDark ? '#1e293b' : '#cbd5e1');
      ctx.fillStyle = rulerGrad;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(scaleX, -spongeH - 2, 16, spongeH + 2, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.65)' : 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const ty = -spongeH + (spongeH * k) / 10;
        ctx.moveTo(scaleX + 1, ty);
        ctx.lineTo(scaleX + (k % 5 === 0 ? 11 : k % 2 === 0 ? 7.5 : 5), ty);
      }
      ctx.stroke();
      // Dashed guide hairline from depressed block sole to ruler pointer
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.68)' : 'rgba(220, 38, 38, 0.62)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(halfBlockPx + 2, -spongeH + sinkPx);
      ctx.lineTo(scaleX - 1, -spongeH + sinkPx);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(scaleX - 1, -spongeH + sinkPx);
      ctx.lineTo(scaleX - 8, -spongeH + sinkPx - 4.2);
      ctx.lineTo(scaleX - 8, -spongeH + sinkPx + 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // CNC-machined calibrated metallic mass block resting inside indentation
      const bW = blockW * sc;
      const bH = blockH * sc;
      const bTopY = -spongeH + sinkPx - bH;

      // Forged stainless top lifting D-ring handle loop & mounting lugs
      const bailW = clamp(bW * 0.34, 18, 46);
      const bailH = clamp(bH * 0.16, 10, 17);
      ctx.save();
      ctx.strokeStyle = isDark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bailW * 0.5, bTopY + 1);
      ctx.lineTo(-bailW * 0.5, bTopY - bailH + 5);
      ctx.quadraticCurveTo(-bailW * 0.5, bTopY - bailH, -bailW * 0.5 + 6, bTopY - bailH);
      ctx.lineTo(bailW * 0.5 - 6, bTopY - bailH);
      ctx.quadraticCurveTo(bailW * 0.5, bTopY - bailH, bailW * 0.5, bTopY - bailH + 5);
      ctx.lineTo(bailW * 0.5, bTopY + 1);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      for (const lx of [-bailW * 0.5, bailW * 0.5]) {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(lx - 4.5, bTopY - 3, 9, 4, 1.5);
        ctx.fill();
      }
      ctx.restore();

      // Main block body with directional metallic brushed steel-cobalt sheen & elevation shadow
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.38)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      const grad = ctx.createLinearGradient(-bW / 2, bTopY, bW / 2, bTopY + bH);
      grad.addColorStop(0, '#93c5fd');
      grad.addColorStop(0.18, '#3b82f6');
      grad.addColorStop(0.55, '#2563eb');
      grad.addColorStop(0.86, '#1d4ed8');
      grad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-bW / 2, bTopY, bW, bH, 6);
      ctx.fill();
      ctx.restore();

      // Subtle clipped diagonal specular highlight streak & brushed side bevels
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-bW / 2, bTopY, bW, bH, 6);
      ctx.clip();
      const diagGrad = ctx.createLinearGradient(-bW / 2, bTopY, bW * 0.25, bTopY + bH * 0.8);
      diagGrad.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
      diagGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
      diagGrad.addColorStop(0.36, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = diagGrad;
      ctx.fillRect(-bW / 2, bTopY, bW, bH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(-bW / 2 + 2, bTopY + 1.5, bW - 4, Math.max(3, bH * 0.08));
      // Bottom brushed contact sole plate
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.fillRect(-bW / 2, bTopY + bH - 6, bW, 6);
      ctx.restore();

      ctx.strokeStyle = 'rgba(219, 234, 254, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-bW / 2, bTopY, bW, bH, 6);
      ctx.stroke();

      // Corner micro-bolts when block width permits
      if (bW >= 62) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
        for (const [bxP, byP] of [
          [bW / 2 - 7, bTopY + 7],
          [-bW / 2 + 7, bTopY + bH - 11],
          [bW / 2 - 7, bTopY + bH - 11]
        ]) {
          ctx.beginPath();
          ctx.arc(bxP, byP, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Riveted dark nameplate pill clamped safely inside narrowest block width
      const massTxt = `${state.mass} kg`;
      const fontSz = bW < 62 ? 10.5 : 12.2;
      ctx.font = `700 ${fontSz}px "JetBrains Mono", ui-monospace, monospace`;
      const massW = Math.min(bW - 8, ctx.measureText(massTxt).width + 12);
      const pillX = bW < 78 ? -massW * 0.5 : -bW / 2 + 5;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.40)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(pillX, bTopY + 6, massW, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(massTxt, pillX + massW * 0.5, bTopY + 15.2, massW - 4);

      // Machined steel center pin where G and N vectors originate
      const pinG = ctx.createRadialGradient(-1.5, bTopY + bH * 0.5 - 1.5, 0.8, 0, bTopY + bH * 0.5, 5);
      pinG.addColorStop(0, '#ffffff');
      pinG.addColorStop(0.6, '#cbd5e1');
      pinG.addColorStop(1, '#334155');
      ctx.fillStyle = pinG;
      ctx.beginPath();
      ctx.arc(0, bTopY + bH * 0.5, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Pressure-intensity contact heatmap glow seam & crisp S boundary edge under sole
      const seamY = -spongeH + sinkPx;
      ctx.save();
      ctx.shadowColor = `rgba(239, 68, 68, ${(0.45 + pNorm * 0.45).toFixed(2)})`;
      ctx.shadowBlur = 10 + pNorm * 8;
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bW / 2 + 1, seamY);
      ctx.lineTo(bW / 2 - 1, seamY);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Specular brass hinge pin drawn cleanly on top of plank pivot
      ctx.save();
      const hpGrad = ctx.createRadialGradient(pedTop.x - 1.8, pedTop.y - 1.8, 0.8, pedTop.x, pedTop.y, 6);
      hpGrad.addColorStop(0, '#fef9c3');
      hpGrad.addColorStop(0.5, '#f59e0b');
      hpGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = hpGrad;
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pedTop.x, pedTop.y, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // World position of block center for true physical vectors
      const localCenterY = 1.25 - sink + blockH * 0.5;
      const bxW = hingeX + midAlongW * Math.cos(alpha) - localCenterY * Math.sin(alpha);
      const byW = hingeY + midAlongW * Math.sin(alpha) + localCenterY * Math.cos(alpha);
      {
        const pBadge = lab.toScreen(5.9, 3.65);
        drawInstrumentPill(ctx, pBadge.x, pBadge.y, 'Katı Basıncı', `${fmt(P, 0)} Pa · N=${fmt(N, 1)} N`, {
          accent: PALETTE.red,
          dark: isDark,
          align: 'right'
        });
      }

      // Direct drag handle on right edge of block to stretch/narrow contact area S on canvas
      const edgeX = bxW + (blockW * 0.5) * Math.cos(alpha);
      const edgeY = byW + (blockW * 0.5) * Math.sin(alpha);
      lab.registerHandle('contact_area', edgeX, edgeY, (wx, wy) => {
        const proj = (wx - bxW) * Math.cos(alpha) + (wy - byW) * Math.sin(alpha);
        const halfW = clamp(Math.abs(proj), 0.55, 1.95);
        const estArea = (halfW * 2 - 0.9) / 5.8;
        state.area = clamp(Math.round(estArea * 20) / 20, 0.05, 0.50);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      const vScale = 0.015;
      // Weight G always straight down
      lab.drawVector(bxW, byW, 0, -G * vScale, { color: PALETTE.orange, label: 'G', width: 3.1 });
      // Normal reaction N perpendicular to surface
      lab.drawVector(bxW, byW, -N * vScale * Math.sin(alpha), N * vScale * Math.cos(alpha), {
        color: PALETTE.emerald,
        label: 'N',
        width: 3.1
      });

      if (state.inclineDeg > 0) {
        lab.drawAngleArc(hingeX, hingeY, 2.0, 0, alpha, 'α', PALETTE.slate);
      }

      // Scalar pressure readout badge (never drawn as a force vector!)
      lab.queueLabel(`Basınç: ${fmt(P, 0)} Pa`, 4.2, 2.6, { color: PALETTE.amber });
      lab.queueLabel(`Temas Alanı: ${fmt(state.area, 2)} m²`, -4.0, -2.5, { color: PALETTE.red });
    },
    measure(state) {
      const G = state.mass * CONST.g;
      const N = G * Math.cos(deg2rad(state.inclineDeg));
      const P = N / state.area;
      return {
        metrics: [
          { label: 'Katı Basıncı', value: fmt(P, 1), unit: 'Pa' },
          { label: 'Dik Kuvvet', value: fmt(N, 1), unit: 'N' },
          { label: 'Ağırlık', value: fmt(G, 1), unit: 'N' },
          { label: 'Temas Alanı', value: fmt(state.area, 2), unit: 'm²' }
        ],
        headers: ['m (kg)', 'α (°)', 'N (N)', 'S (m²)', 'P (Pa)'],
        row: [fmt(state.mass, 0), fmt(state.inclineDeg, 0), fmt(N, 1), fmt(state.area, 2), fmt(P, 1)],
        plot: {
          title: 'Katı Basıncı – Temas Alanı',
          xLabel: 'Temas Alanı (m²)',
          yLabel: 'Basınç (Pa)',
          xMin: 0.05,
          xMax: 0.50,
          yMin: 0,
          yMax: Math.ceil((N / 0.05) * 1.1),
          color: PALETTE.amber,
          curveFn: (sVal) => N / Math.max(0.04, sVal),
          point: { x: state.area, y: P }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.3.2 — Durgun Sıvılarda Basınç ve Pascal Bileşik Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.2',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Sıvı Basıncı ve Bileşik Kaplar',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Sıvı basıncını farklı kaplarda, derinliklerde ve ortamlarda ölçerek sonuçlarını yorumlar.',
    context: 'Farklı geometrilerdeki 4 bileşik kap (geniş silindir, dar boru, eğik boru, konik huni) tabandan birleşiktir. Basınç sondasını yatayda hareket ettirerek aynı derinlikte basıncın değişmediğini keşfedin.',
    steps: [
      'Tahmin Et: Aynı derinlikteki su basıncı geniş bir kapta mı, yoksa dar bir kapta mı daha büyüktür? Önce tahminini yaz.',
      'Gözle: Sondayı aynı derinlikte farklı şekilli kaplar arasında gezdir; ardından derinliği, sıvı türünü ve yer çekimini değiştirip ölçümleri karşılaştır.',
      'Açıkla: Kabın şeklini, derinliği ve sıvı türünü ayrı ayrı değiştirdiğinde hangi sonuçlara ulaştın?'
    ],
    misconception: 'Geniş kapta daha fazla sıvı bulunduğu için aynı derinlikteki sıvı basıncının daha büyük olduğu sanılır (Hidrostatik Paradoks); oysa basınç yalnızca derinliğe, sıvı özkütlesine ve yer çekimine bağlıdır.',
    boundary: 'Sıkıştırılamaz, homojen ve durgun (statik) sıvı varsayılır; kılcallık ve yüzey gerilimi ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Durgun Sıvı' },
      { color: PALETTE.red, label: 'Basınç Sondası' },
      { color: PALETTE.amber, label: 'Derinlik (h)' }
    ],
    controls: [
      { id: 'depth', label: 'Sonda Derinliği', min: 0.1, max: 2.0, step: 0.01, default: 1.2, unit: 'm' },
      {
        id: 'density',
        label: 'Sıvı Türü',
        type: 'select',
        default: 1000,
        options: [
          { value: 800, label: 'Zeytinyağı (800)' },
          { value: 1000, label: 'Saf Su (1000)' },
          { value: 1260, label: 'Gliserin (1260)' },
          { value: 13600, label: 'Cıva (13600)' }
        ]
      },
      {
        id: 'gravity',
        label: 'Yer Çekimi',
        type: 'select',
        default: 10,
        options: [
          { value: 10, label: 'Dünya (10 m/s²)' },
          { value: PLANETS.mars.g, label: 'Mars (3,72 m/s²)' },
          { value: 1.62, label: 'Ay (1,62 m/s²)' }
        ]
      }
    ],
    presets: [
      { label: 'Su', values: { depth: 1.0, density: 1000, gravity: 10 } },
      { label: 'Cıva', values: { depth: 0.76, density: 13600, gravity: 10 } },
      { label: 'Ay Yüzeyinde Su', values: { depth: 1.5, density: 1000, gravity: 1.62 } }
    ],
    probe: {
      question: 'Tabanları birleşik 4 farklı şekilli kap aynı seviyeye kadar suyla doludur. Kapların tabanlarındaki sıvı basınçları nasıl sıralanır?',
      options: [
        'En geniş kapta en büyüktür',
        'En dar boruda en büyüktür',
        'Eğik boruda en küçüktür',
        'Dört kabın tabanında da birbirine eşittir'
      ],
      correct: 3,
      explanation: 'Durgun sıvılarda basınç yalnızca derinlik, sıvı özkütlesi ve yer çekimi ivmesine bağlıdır; kabın şekline veya sıvı miktarına bağlı değildir. Dört kolda da dikey sıvı derinliği ve özkütle aynı olduğundan taban basınçları eşittir.'
    },
    init(state) {
      state.probeX = -4.2;
      state.t = 0;
      state.depthDyn = state.depth ?? 1.2;
      state.depthVel = 0;
      state.slosh = 0.16;
      state.sloshVel = 0;
    },
    onControlChange(state, key) {
      if (key === 'depth') {
        state.depthDyn = clamp(state.depth ?? 1.2, 0.1, 2.0);
        state.depthVel = 0;
      }
      if (key === 'density' || key === 'gravity') {
        state.slosh = 0.16;
        state.sloshVel = 0;
      }
    },
    update(state, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const targetD = clamp(state.depth ?? 1.2, 0.1, 2.0);
      if (!Number.isFinite(state.depthDyn)) {
        state.depthDyn = targetD;
        state.depthVel = 0;
      }
      const gRatio = clamp((state.gravity || 10) / 10, 0.15, 1.5);
      const sloshK = 20 * gRatio;
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const accD = 34 * (targetD - state.depthDyn) - 10.5 * state.depthVel;
        state.depthVel += accD * h;
        state.depthDyn = clamp(state.depthDyn + state.depthVel * h, 0.1, 2.0);
        const accS = -sloshK * (state.slosh || 0) - 3.6 * (state.sloshVel || 0);
        state.sloshVel = (state.sloshVel || 0) + accS * h;
        state.slosh = clamp((state.slosh || 0) + state.sloshVel * h, -0.35, 0.35);
      }
    },
    render2D(lab, state) {
      lab.setView(0.7, 0.1, 19.8);
      lab.drawStudioBay({ mode: 'fluids' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const ripple = 0.03 * Math.sin((state.t || 0) * 3.2);
      const pRip = lab.toScreen(0.7, 1.45 + ripple);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pRip.x, pRip.y, 6 + 2 * Math.sin((state.t || 0) * 3.2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const baseBottom = -3.0;
      const baseTop = -2.25;
      const surfaceY = 2.25; // total fluid height = 4.5 world units representing 2.0 m
      const mToW = (surfaceY - baseTop) / 2.0; // 2.25 world units per meter
      ctx.save();
      for (const fx of [-6.0, 6.0]) {
        const pf = lab.toScreen(fx, baseBottom - 0.36);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pf.x - 10, pf.y, 20, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(pf.x, pf.y + 3.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Fluid tint by density (top bright -> bottom deeper hydrostatic glow)
      const fluidTop = state.density >= 10000
        ? 'rgba(203, 213, 225, 0.85)'
        : state.density === 800
          ? 'rgba(250, 204, 21, 0.42)'
          : state.density === 1260
            ? 'rgba(196, 181, 253, 0.44)'
            : 'rgba(56, 189, 248, 0.40)';
      const fluidBot = state.density >= 10000
        ? 'rgba(100, 116, 139, 0.92)'
        : state.density === 800
          ? 'rgba(202, 138, 4, 0.62)'
          : state.density === 1260
            ? 'rgba(124, 58, 237, 0.62)'
            : 'rgba(2, 132, 199, 0.66)';

      // 4 Pascal vessel outlines in world coordinates (bottom connected from x=-6.4 to x=6.4)
      const vessels = [
        // 1. Wide cylinder (x: -5.4 to -3.0)
        [[-5.4, baseTop], [-5.4, 3.0], [-3.0, 3.0], [-3.0, baseTop]],
        // 2. Narrow tube (x: -1.6 to -0.8)
        [[-1.6, baseTop], [-1.6, 3.0], [-0.8, 3.0], [-0.8, baseTop]],
        // 3. Tilted tube (bottom x: 0.6 to 1.5, top shifted right +1.4)
        [[0.6, baseTop], [2.0, 3.0], [2.9, 3.0], [1.5, baseTop]],
        // 4. Flared funnel (bottom x: 4.5 to 5.3, top x: 3.7 to 6.1)
        [[4.5, baseTop], [3.7, 3.0], [6.1, 3.0], [5.3, baseTop]]
      ];

      lab.drawLabBench(baseBottom, -7.8, 9.8, { thickness: 0.44, ticks: true });

      const isDark = lab.isDark;
      const isMercury = state.density >= 10000;
      const traceEllipse = (ecx, ecy, erx, ery) => {
        ctx.save();
        ctx.translate(ecx, ecy);
        ctx.scale(Math.max(0.01, erx), Math.max(0.01, ery));
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };

      // Subtle ambient studio spotlight wash behind communicating vessels
      ctx.save();
      const pSpot = lab.toScreen(0, 0.3);
      const spotR = Math.max(80, 8.2 * lab.scale);
      const spotG = ctx.createRadialGradient(pSpot.x, pSpot.y, spotR * 0.06, pSpot.x, pSpot.y, spotR);
      spotG.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.13)' : 'rgba(14, 165, 233, 0.09)');
      spotG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spotG;
      ctx.fillRect(pSpot.x - spotR, pSpot.y - spotR * 0.7, spotR * 2, spotR * 1.4);
      ctx.restore();

      // Draw fluid fill inside connecting manifold + 4 vessels up to surfaceY
      ctx.save();
      const m1 = lab.toScreen(-6.2, baseTop);
      const m2 = lab.toScreen(6.2, baseBottom);
      const manW = Math.max(20, m2.x - m1.x);
      const manH = Math.max(8, m2.y - m1.y);
      const topSurfP = lab.toScreen(0, surfaceY);

      // Soft radial contact AO shadow beneath connecting glass manifold on lab bench
      const manAO = ctx.createRadialGradient((m1.x + m2.x) * 0.5, m2.y + 3, 10, (m1.x + m2.x) * 0.5, m2.y + 3, manW * 0.55);
      manAO.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.26)');
      manAO.addColorStop(0.8, isDark ? 'rgba(0, 0, 0, 0.16)' : 'rgba(15, 23, 42, 0.08)');
      manAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = manAO;
      traceEllipse((m1.x + m2.x) * 0.5, m2.y + 3, manW * 0.55, 7);
      ctx.fill();

      const hydroGrad = ctx.createLinearGradient(0, topSurfP.y, 0, m2.y);
      hydroGrad.addColorStop(0, fluidTop);
      hydroGrad.addColorStop(0.55, fluidBot);
      hydroGrad.addColorStop(1, isMercury ? 'rgba(71, 85, 105, 0.96)' : fluidBot);

      ctx.fillStyle = hydroGrad;
      ctx.fillRect(m1.x, m1.y, manW, manH);
      // Specular tube highlight ribbon running along lower connecting manifold
      const manSheen = ctx.createLinearGradient(0, m1.y, 0, m2.y);
      manSheen.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      manSheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.04)');
      manSheen.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
      ctx.fillStyle = manSheen;
      ctx.fillRect(m1.x, m1.y, manW, manH);

      const drawClippedFluid = (pts) => {
        ctx.save();
        ctx.beginPath();
        pts.forEach(([wx, wy], i) => {
          const p = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.clip();

        // Subtle dry borosilicate upper glass tint above the liquid surface
        const pBL = lab.toScreen(pts[0][0], pts[0][1]);
        const pTLv = lab.toScreen(pts[1][0], pts[1][1]);
        const pTRv = lab.toScreen(pts[2][0], pts[2][1]);
        const pBR = lab.toScreen(pts[3][0], pts[3][1]);
        const minX = Math.min(pBL.x, pTLv.x) - 4;
        const maxX = Math.max(pBR.x, pTRv.x) + 4;
        ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.045)' : 'rgba(255, 255, 255, 0.36)';
        ctx.fillRect(minX, pTLv.y, maxX - minX, Math.max(0, topSurfP.y - pTLv.y));

        const topP = lab.toScreen(-8, surfaceY);
        const botP = lab.toScreen(8, baseTop);
        ctx.fillStyle = hydroGrad;
        ctx.fillRect(topP.x, topP.y, botP.x - topP.x, botP.y - topP.y);

        // Faint hydrostatic pressure depth stratification bands darkening with depth
        const colH = Math.max(1, botP.y - topP.y);
        for (let stIdx = 1; stIdx <= 4; stIdx++) {
          const sy = topP.y + (colH * stIdx) / 5;
          ctx.fillStyle = isDark
            ? `rgba(2, 6, 23, ${(stIdx * 0.055).toFixed(3)})`
            : `rgba(15, 23, 42, ${(stIdx * 0.035).toFixed(3)})`;
          ctx.fillRect(minX, sy, maxX - minX, colH / 5);
        }

        // Authentic curved capillary meniscus (convex for mercury, concave for wetting fluids)
        const uSurf = (surfaceY - baseTop) / (3.0 - baseTop);
        const sLx = pBL.x + (pTLv.x - pBL.x) * uSurf;
        const sRx = pBR.x + (pTRv.x - pBR.x) * uSurf;
        const menCurve = isMercury ? -5.0 : 4.5;
        ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.85)' : 'rgba(255, 255, 255, 0.94)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sLx, topSurfP.y);
        ctx.quadraticCurveTo((sLx + sRx) * 0.5, topSurfP.y + menCurve, sRx, topSurfP.y);
        ctx.stroke();

        // Dual borosilicate vertical specular glass highlight bars along left & right walls
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.56)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(pBL.x + 5.5, pBL.y - 2);
        ctx.lineTo(pTLv.x + 5.5, pTLv.y + 4);
        ctx.stroke();
        ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.14)' : 'rgba(14, 116, 144, 0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pBR.x - 3.5, pBR.y - 2);
        ctx.lineTo(pTRv.x - 3.5, pTRv.y + 4);
        ctx.stroke();
        ctx.restore();
      };
      vessels.forEach(drawClippedFluid);

      // Machined shadowed brass end-cap flanges + right chrome drain valve knob
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      const brassGrad = ctx.createLinearGradient(0, m1.y - 2, 0, m2.y + 2);
      brassGrad.addColorStop(0, '#78350f');
      brassGrad.addColorStop(0.28, '#fef3c7');
      brassGrad.addColorStop(0.56, '#d97706');
      brassGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = brassGrad;
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(m1.x - 11, m1.y - 2.5, 12, manH + 5, 3);
      ctx.roundRect(m2.x - 1, m1.y - 2.5, 12, manH + 5, 3);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();
      ctx.restore();
      // Right brass manifold drain petcock stub
      const midManY = (m1.y + m2.y) * 0.5;
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(m2.x + 10, midManY - 3, 9, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(m2.x + 13, midManY - 8, 3.6, 5.5, 1.4);
      ctx.fill();

      // Crisp thick-walled borosilicate glass outlines & open-mouth flared lip beads
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.82)' : 'rgba(51, 65, 85, 0.74)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m1.x, m1.y);
      ctx.lineTo(m1.x, m2.y);
      ctx.lineTo(m2.x, m2.y);
      ctx.lineTo(m2.x, m1.y);
      for (const [xa, xb] of [[-6.2, -5.4], [-3.0, -1.6], [-0.8, 0.6], [1.5, 4.5], [5.3, 6.2]]) {
        const pa = lab.toScreen(xa, baseTop);
        const pb = lab.toScreen(xb, baseTop);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      }
      ctx.stroke();
      vessels.forEach((pts) => {
        const p0 = lab.toScreen(pts[0][0], pts[0][1]);
        const p1 = lab.toScreen(pts[1][0], pts[1][1]);
        const p2 = lab.toScreen(pts[2][0], pts[2][1]);
        const p3 = lab.toScreen(pts[3][0], pts[3][1]);
        ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.82)' : 'rgba(51, 65, 85, 0.74)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.stroke();
        // Flared borosilicate glass rim ellipse at open vessel mouth
        ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.68)' : 'rgba(71, 85, 105, 0.55)';
        ctx.lineWidth = 1.6;
        traceEllipse((p1.x + p2.x) * 0.5, p1.y, Math.max(4, (p2.x - p1.x) * 0.5 + 1.5), 3.2);
        ctx.stroke();
      });

      // Graduated depth scale ticks (0.0 m to 2.0 m) etched on left side of wide cylinder
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let dm = 0; dm <= 20; dm += 2) {
        const hVal = dm / 10;
        const wy = surfaceY - hVal * mToW;
        const tp = lab.toScreen(-5.4, wy);
        const major = dm % 5 === 0;
        ctx.strokeStyle = major ? c.axis : c.gridMajor;
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y);
        ctx.lineTo(tp.x - (major ? 10 : 5), tp.y);
        ctx.stroke();
        if (major) {
          const hTxt = `${hVal.toFixed(1)}m`;
          const hw = ctx.measureText(hTxt).width + 7;
          ctx.save();
          ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.90)';
          ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.roundRect(tp.x - 13 - hw + 3, tp.y - 7, hw, 14, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
          ctx.fillText(hTxt, tp.x - 13, tp.y + 0.3);
          ctx.restore();
        }
      }

      // Equal surface level luminous dashed line across all 4 vessels
      const sL = lab.toScreen(-6.6, surfaceY);
      const sR = lab.toScreen(6.6, surfaceY);
      ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.18)' : 'rgba(8, 145, 178, 0.14)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sL.x, sL.y);
      ctx.lineTo(sR.x, sR.y);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sL.x, sL.y);
      ctx.lineTo(sR.x, sR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const isNarrow = lab.width < 700;
      lab.queueLabel('Eşit Sıvı Seviyesi', isNarrow ? -1.2 : -5.8, isNarrow ? surfaceY - 0.55 : surfaceY + 0.65, { color: PALETTE.cyan });
      for (const [vx, nm] of [[-4.2, 'Geniş'], [-1.2, 'Dar'], [2.45, 'Eğik'], [4.9, 'Huni']]) {
        lab.queueLabel(nm, vx, (isNarrow && nm === 'Huni') ? 2.68 : 3.24, { color: c.textMuted, plain: true, size: 10 });
      }
      if (!isNarrow) {
        const pRead = lab.toScreen(-7.2, 4.95);
        const pGenis = lab.toScreen(-4.2, 3.24);
        const pillY = Math.min(pRead.y, pGenis.y - 34);
        const safeY = Math.max(pillY, (lab.insets?.top || 102) + 18);
        const pKPa = (state.depth * state.density * state.gravity) / 1000;
        drawInstrumentPill(ctx, pRead.x, safeY, 'Sıvı Basıncı', `h=${fmt(state.depth, 2)} m · ${fmt(pKPa, 2)} kPa`, {
          accent: PALETTE.cyan,
          dark: isDark,
          align: 'left'
        });
      }

      // Pressure probe position clamped inside the 4 vessels' actual wall geometry at probeY
      const liveDepth = Number.isFinite(state.depthDyn) ? state.depthDyn : state.depth;
      const probeY = surfaceY - liveDepth * mToW;
      const clampProbeX = (wx, wy) => {
        const u = clamp((wy - baseTop) / (3.0 - baseTop), 0, 1);
        const vesselRanges = [
          [-5.2, -3.2],
          [-1.44, -0.96],
          [0.76 + 1.4 * u, 1.34 + 1.4 * u],
          [4.66 - 0.8 * u, 5.14 + 0.8 * u]
        ];
        let bestX = vesselRanges[0][0];
        let bestDist = Infinity;
        for (const [lo, hi] of vesselRanges) {
          const clamped = clamp(wx, lo, hi);
          const dist = Math.abs(wx - clamped);
          if (dist < bestDist) { bestDist = dist; bestX = clamped; }
        }
        return bestX;
      };
      const probeX = clampProbeX(state.probeX ?? -4.2, probeY);

      // Vertical depth dimension bracket + luminous horizontal isobar ribbon with equal-pressure node dots
      const dTop = lab.toScreen(probeX, surfaceY);
      const dBot = lab.toScreen(probeX, probeY);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(dTop.x, dTop.y);
      ctx.lineTo(dBot.x, dBot.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(dTop.x - 5, dTop.y);
      ctx.lineTo(dTop.x + 5, dTop.y);
      ctx.stroke();

      const isoL = lab.toScreen(-6.2, probeY);
      const isoR = lab.toScreen(6.2, probeY);
      ctx.strokeStyle = isDark ? 'rgba(239, 68, 68, 0.22)' : 'rgba(220, 38, 38, 0.16)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(isoL.x, isoL.y);
      ctx.lineTo(isoR.x, isoR.y);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(isoL.x, isoL.y);
      ctx.lineTo(isoR.x, isoR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Equal-pressure isobar comparison indicator nodes centered inside each of the 4 vessels
      const uIso = clamp((probeY - baseTop) / (3.0 - baseTop), 0, 1);
      for (const vxMid of [-4.2, -1.2, 1.05 + 1.4 * uIso, 4.9]) {
        if (Math.abs(vxMid - probeX) < 0.35) continue;
        const vp = lab.toScreen(vxMid, probeY);
        ctx.fillStyle = isDark ? 'rgba(248, 113, 113, 0.82)' : 'rgba(220, 38, 38, 0.78)';
        ctx.beginPath();
        ctx.arc(vp.x, vp.y, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Analog pressure gauge mounted on a brushed-steel stand on the right of the bench
      const gaugeX = 8.05;
      const gaugeY = 1.25;
      const pLiquid = state.depth * state.density * state.gravity;
      const maxGaugeKPa = Math.max(25, Math.ceil((2.0 * state.density * state.gravity) / 1000));

      const sp = lab.toScreen(probeX, probeY);
      const gStandTop = lab.toScreen(gaugeX, gaugeY - 1.2);
      const gStandBot = lab.toScreen(gaugeX, baseBottom);
      const gPort = lab.toScreen(gaugeX - 1.25, gaugeY);
      const hosePeak = lab.toScreen((probeX + gaugeX) * 0.5, 3.65);

      ctx.save();
      // Radial contact AO shadow under gauge stand (mock-canvas-safe ellipse)
      const stAO = ctx.createRadialGradient(gStandBot.x, gStandBot.y + 1.5, 3, gStandBot.x, gStandBot.y + 1.5, 24);
      stAO.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.54)' : 'rgba(15, 23, 42, 0.26)');
      stAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = stAO;
      traceEllipse(gStandBot.x, gStandBot.y + 1.5, 24, 5);
      ctx.fill();

      // Brushed-steel vertical stand rod & chamfered bolted foot flange
      const rodG = ctx.createLinearGradient(gStandTop.x - 3, 0, gStandTop.x + 3, 0);
      rodG.addColorStop(0, '#334155');
      rodG.addColorStop(0.42, '#e2e8f0');
      rodG.addColorStop(1, '#1e293b');
      ctx.fillStyle = rodG;
      ctx.fillRect(gStandTop.x - 2.6, gStandTop.y, 5.2, Math.max(0, gStandBot.y - gStandTop.y));
      const baseG = ctx.createLinearGradient(0, gStandBot.y - 7, 0, gStandBot.y);
      baseG.addColorStop(0, '#64748b');
      baseG.addColorStop(1, '#0f172a');
      ctx.fillStyle = baseG;
      ctx.beginPath();
      ctx.roundRect(gStandBot.x - 20, gStandBot.y - 7, 40, 7, 2.5);
      ctx.fill();

      // Dual-stroke specular flexible capillary hose connecting probe sensor to analog gauge
      const traceHose = () => {
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.bezierCurveTo(sp.x, hosePeak.y, hosePeak.x, hosePeak.y, gPort.x, gPort.y);
      };
      ctx.lineCap = 'round';
      ctx.strokeStyle = isDark ? 'rgba(69, 10, 10, 0.78)' : 'rgba(127, 29, 29, 0.45)';
      ctx.lineWidth = 4.6;
      traceHose();
      ctx.stroke();
      ctx.strokeStyle = isDark ? '#f87171' : '#dc2626';
      ctx.lineWidth = 2.6;
      traceHose();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 0.85;
      traceHose();
      ctx.stroke();

      // 3D radially shaded brass diaphragm pressure probe head with sensing halo
      const prGlow = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, 20);
      prGlow.addColorStop(0, isDark ? 'rgba(239, 68, 68, 0.54)' : 'rgba(220, 38, 38, 0.34)');
      prGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = prGlow;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      const bodyG = ctx.createRadialGradient(sp.x - 3.2, sp.y - 3.2, 1, sp.x, sp.y, 11);
      bodyG.addColorStop(0, '#fef3c7');
      bodyG.addColorStop(0.48, '#d97706');
      bodyG.addColorStop(1, '#78350f');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 10.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();

      const memG = ctx.createRadialGradient(sp.x - 1.6, sp.y - 1.6, 0.6, sp.x, sp.y, 5.6);
      memG.addColorStop(0, '#fecaca');
      memG.addColorStop(0.45, '#ef4444');
      memG.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = memG;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawAnalogGauge(gaugeX, gaugeY, 1.32, pLiquid / 1000, maxGaugeKPa, 'P_sıvı', 'kPa', PALETTE.red, false);

      if (lab.scale < 27) {
        lab.queueLabel(`Sonda · ${fmt(state.depth, 2)} m · ${fmt(pLiquid / 1000, 2)} kPa`,
          0, baseBottom - 0.70, { color: PALETTE.amber });
      } else {
        lab.queueLabel(`Derinlik: ${fmt(state.depth, 2)} m`, probeX + 0.9, (surfaceY + probeY) * 0.5, { color: PALETTE.amber });
        lab.queueLabel(`Sıvı basıncı: ${fmt(pLiquid / 1000, 2)} kPa`, probeX, probeY - 0.75, { color: PALETTE.red });
      }

      // Draggable pressure probe handle (snapped inside the 4 communicating vessels at probe depth)
      lab.registerHandle('depthProbe', probeX, probeY, (wx, wy) => {
        const newDepth = clamp((surfaceY - wy) / mToW, 0.1, 2.0);
        state.depth = Math.round(newDepth * 100) / 100;
        state.depthDyn = state.depth;
        state.depthVel = 0;
        const nextY = surfaceY - state.depth * mToW;
        state.probeX = clampProbeX(wx, nextY);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });
    },
    measure(state) {
      const pLiquid = state.depth * state.density * state.gravity;
      const pAtm = state.gravity > 9 ? CONST.P_atm : (state.gravity > 3 ? 610 : 0);
      const pTotal = pAtm + pLiquid;
      return {
        metrics: [
          { label: 'Sıvı Basıncı', value: fmt(pLiquid / 1000, 2), unit: 'kPa' },
          { label: 'Toplam Basınç', value: fmt(pTotal / 1000, 2), unit: 'kPa' },
          { label: 'Derinlik', value: fmt(state.depth, 2), unit: 'm' },
          { label: 'Özkütle', value: fmt(state.density, 0), unit: 'kg/m³' }
        ],
        headers: ['h (m)', 'd (kg/m³)', 'g (m/s²)', 'P_sıvı (kPa)', 'P_top (kPa)'],
        row: [fmt(state.depth, 2), fmt(state.density, 0), fmt(state.gravity, 2), fmt(pLiquid / 1000, 2), fmt(pTotal / 1000, 2)],
        plot: {
          title: 'Sıvı Basıncı – Derinlik',
          xLabel: 'Derinlik (m)',
          yLabel: 'Sıvı basıncı (kPa)',
          xMin: 0,
          xMax: 2.0,
          yMin: 0,
          yMax: Math.ceil((2.0 * state.density * state.gravity) / 1000 * 1.15),
          color: PALETTE.cyan,
          curveFn: (hv) => (hv * state.density * state.gravity) / 1000,
          point: { x: state.depth, y: pLiquid / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.3.4 — Açık Hava Basıncı ve Torricelli Barometresi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.4',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Açık Hava Basıncı ve Barometre',
    skill: 'FBAB10 • Açık Hava Basıncı Çıkarımı (KB2.10)',
    outcome: 'Açık hava basıncını ölçen bir düzeneğin farklı koşullardaki davranışını inceler.',
    context: 'Torricelli barometresinde sıvı sütununun yüksekliğini farklı rakım, eğim ve sıvılar için karşılaştırın.',
    steps: [
      'Tahmin Et: Bir barometre borusunu yana eğersen borudaki cıva sütununun dikey yüksekliği ve boru boyunca uzunluğu nasıl değişir?',
      'Gözle: Önce boru eğimini değiştir, ardından rakımı yükselt ve barometre sıvısını değiştirerek sütun yüksekliğini karşılaştır.',
      'Açıkla: Sıvıyı ve dış basıncı ayrı ayrı değiştirdiğinde sütun yüksekliğinde ne gözledin?'
    ],
    misconception: 'Barometre borusu yana eğildiğinde dikey cıva yüksekliğinin de azalacağı veya artacağı sanılır; oysa hidrostatik denge yalnızca dikey yüksekliğe bağlıdır.',
    boundary: 'Sıcaklığı sabit atmosfer varsayılır. Sıvının buhar basıncı ihmal edilir. Deniz seviyesinde cıva sütunu yaklaşık 76 cm olur. Su seçildiğinde daha uzun bir boru kendi ölçeğinde çizilir.',
    legend: [
      { color: PALETTE.blue, label: 'Açık Hava Basıncı' },
      { color: PALETTE.slate, label: 'Sıvı Sütunu' },
      { color: PALETTE.emerald, label: 'Dikey Yükseklik (h)' }
    ],
    controls: [
      { id: 'altitude', label: 'Rakım', min: 0, max: 5000, step: 250, default: 0, unit: 'm' },
      { id: 'tiltDeg', label: 'Boru Eğimi', min: 0, max: 45, step: 5, default: 0, unit: '°' },
      {
        id: 'fluidRho',
        label: 'Barometre Sıvısı',
        type: 'select',
        default: 13600,
        options: [
          { value: 13600, label: 'Cıva (13600 kg/m³)' },
          { value: 1000, label: 'Saf Su (1000 kg/m³)' }
        ]
      }
    ],
    presets: [
      { label: 'Deniz Seviyesi', values: { altitude: 0, tiltDeg: 0, fluidRho: 13600 } },
      { label: 'Eğimli Boru', values: { altitude: 0, tiltDeg: 35, fluidRho: 13600 } },
      { label: 'Erciyes', values: { altitude: 4000, tiltDeg: 0, fluidRho: 13600 } }
    ],
    probe: {
      question: 'Deniz seviyesinde dikey duran ve sıvı sütunu için yeterince uzun olan Torricelli barometre borusu düşeyle 30° açı yapacak biçimde eğilirse cıva sütununun dikey yüksekliği (h) nasıl değişir?',
      options: [
        'Azalır',
        'Artar',
        'Değişmez, yine 76 cm kalır',
        'Tümüyle çanağa boşalır'
      ],
      correct: 2,
      explanation: 'Açık hava basıncını dengeleyen sıvı basıncı yalnızca dikey yüksekliğe bağlıdır. Boru eğildiğinde dikey yükseklik (76 cm) sabit kalır, ancak aynı dikey yüksekliği sağlamak için boru içindeki sıvı sütununun uzunluğu artar.'
    },
    init(state) {
      state.t = 0;
      const b0 = barometerTube(state);
      state.hDyn = b0.height;
      state.hVel = 0;
      state.colDyn = b0.length;
      state.colVel = 0;
    },
    onControlChange(state) {
      const b0 = barometerTube(state);
      state.hDyn = b0.height;
      state.hVel = 0;
      state.colDyn = b0.length;
      state.colVel = 0;
    },
    update(state, dt) {
      const d = clamp(dt || 0, 0, 0.05);
      const { height: hTarget, length: colTarget, tubeLength } = barometerTube(state);
      if (!Number.isFinite(state.hDyn) || !Number.isFinite(state.colDyn)) {
        state.hDyn = hTarget;
        state.hVel = 0;
        state.colDyn = colTarget;
        state.colVel = 0;
      }
      const k = state.fluidRho >= 10000 ? 28 : 16;
      const damp = 5.4;
      const h = d / 4;
      for (let i = 0; i < 4; i++) {
        const aH = k * (hTarget - state.hDyn) - damp * state.hVel;
        state.hVel += aH * h;
        state.hDyn = clamp(state.hDyn + state.hVel * h, 0, tubeLength);
        const aC = k * (colTarget - state.colDyn) - damp * state.colVel;
        state.colVel += aC * h;
        state.colDyn = clamp(state.colDyn + state.colVel * h, 0, tubeLength);
      }
    },
    render2D(lab, state) {
      lab.setView(0.5, 0.8, 17.5, '', 10);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const { pressure: P0, height: hMeters, length: colLenM, tubeLength: tubeLenM } = barometerTube(state);
      const tiltRad = deg2rad(state.tiltDeg);
      // Üst atmosfer penceresi: rakıma göre dağ ufku ve atmosfer katmanı
      {
        const pWinTL = lab.toScreen(-7.8, 5.2);
        const pWinBR = lab.toScreen(7.8, -0.3);
        ctx.save();
        ctx.globalAlpha = lab.isDark ? 0.42 : 0.48;
        drawSkyBackdrop(ctx, pWinTL.x, pWinTL.y, pWinBR.x - pWinTL.x, pWinBR.y - pWinTL.y, {
          mode: state.altitude > 1800 ? 'altitude' : 'daylight',
          t: state.t || 0,
          dark: lab.isDark,
          radius: 10
        });
        ctx.restore();
        drawInstrumentPill(ctx, pWinTL.x + 12, pWinTL.y + 18, 'Rakım', `${fmt(state.altitude, 0)} m · P₀=${fmt(P0 / 1000, 1)} kPa`, {
          accent: PALETTE.blue,
          dark: lab.isDark,
          align: 'left'
        });
      }

      const basinY = -2.8;
      const poolSurfaceY = -1.75;
      const mToW = 6.21 / tubeLenM;

      lab.drawLabBench(basinY, -7.8, 8.6, { thickness: 0.42, ticks: true });

      // Soft contact shadows under glass basin & gauge stand
      const basinShadowP = lab.toScreen(0, basinY);
      const bStandBot = lab.toScreen(6.2, basinY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(basinShadowP.x, basinShadowP.y + 1, 3.65 * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bStandBot.x, bStandBot.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Borosilicate glass mercury/water basin
      const isHg = state.fluidRho >= 10000;
      const fluidHex = isHg ? '#94a3b8' : '#06b6d4';
      const basinH = 1.55;
      const basinFillFrac = (poolSurfaceY - basinY) / basinH;
      lab.drawGlassBeaker(0, basinY, 7.2, basinH, basinFillFrac, fluidHex);

      // Retort stand post & brass clamp gripping the Torricelli barometer tube
      const clampH = 3.35;
      const clampX = clampH * Math.sin(tiltRad);
      const clampY = poolSurfaceY + clampH * Math.cos(tiltRad);
      const rPostX = -3.95;
      const rPostBot = lab.toScreen(rPostX, basinY);
      const rPostTop = lab.toScreen(rPostX, poolSurfaceY + 4.9);
      const rArmP = lab.toScreen(rPostX, clampY);
      const rGripP = lab.toScreen(clampX, clampY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(rPostBot.x, rPostBot.y + 1, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(rPostBot.x, rPostBot.y);
      ctx.lineTo(rPostTop.x, rPostTop.y);
      ctx.stroke();
      ctx.fillStyle = c.metalDark;
      ctx.fillRect(rPostBot.x - 16, rPostBot.y - 6, 32, 6);
      // Horizontal clamp rod + brass bosshead
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rArmP.x, rArmP.y);
      ctx.lineTo(rGripP.x, rGripP.y);
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.fillRect(rArmP.x - 6, rArmP.y - 6, 12, 12);
      ctx.strokeRect(rArmP.x - 6, rArmP.y - 6, 12, 12);
      ctx.restore();

      // Analog barometer dial gauge mounted on a brass/steel stand on the right
      const baroX = 6.2;
      const baroY = 1.05;
      const bStandTop = lab.toScreen(baroX, baroY - 1.3);
      ctx.save();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bStandTop.x, bStandTop.y);
      ctx.lineTo(bStandBot.x, bStandBot.y);
      ctx.stroke();
      ctx.fillStyle = c.metalDark;
      ctx.fillRect(bStandBot.x - 18, bStandBot.y - 6, 36, 6);
      ctx.restore();

      lab.drawAnalogGauge(baroX, baroY, 1.35, P0 / 1000, 120, 'P₀', 'kPa', PALETTE.blue, false);

      // Atmospheric pressure force arrows pushing down perpendicular to open liquid surface
      lab.drawVector(-2.4, poolSurfaceY + 1.45, 0, -1.25, { color: PALETTE.blue, label: 'F_atm', width: 2.8 });
      lab.drawVector(2.4, poolSurfaceY + 1.45, 0, -1.25, { color: PALETTE.blue, width: 2.8 });

      // Tilted glass barometer tube pivoted at (0, poolSurfaceY)
      const piv = lab.toScreen(0, poolSurfaceY);
      const colLiveM = Number.isFinite(state.colDyn) ? state.colDyn : colLenM;
      const hLiveM = Number.isFinite(state.hDyn) ? state.hDyn : hMeters;
      const tubeW = 0.60 * lab.scale;
      const tubeLenPx = tubeLenM * mToW * lab.scale;
      const colLenPx = colLiveM * mToW * lab.scale;
      const subPx = 0.72 * lab.scale;

      ctx.save();
      ctx.translate(piv.x, piv.y);
      ctx.rotate(tiltRad);

      // Vacuum interior of tube
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(241, 245, 249, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-tubeW / 2, -tubeLenPx, tubeW, tubeLenPx + subPx, [12, 12, 0, 0]);
      ctx.fill();

      const inset = Math.min(2.5, tubeW * 0.1);
      const left = -tubeW / 2 + inset;
      const right = -left;
      const slope = Math.tan(tiltRad);
      const meniscusY = x => -colLenPx - x * slope;
      const liquidFill = ctx.createLinearGradient(left, 0, right, 0);
      const shades = isHg ? ['#475569', '#e2e8f0', '#64748b'] : ['#0284c7', '#7dd3fc', '#0369a1'];
      shades.forEach((shade, i) => liquidFill.addColorStop(i / 2, shade));
      ctx.fillStyle = liquidFill;
      ctx.beginPath();
      ctx.moveTo(left, meniscusY(left));
      ctx.lineTo(right, meniscusY(right));
      ctx.lineTo(right, subPx);
      ctx.lineTo(left, subPx);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(left, meniscusY(left));
      ctx.lineTo(right, meniscusY(right));
      ctx.stroke();

      // Mark tenths of a metre for mercury and whole metres for water.
      const tickStep = isHg ? 0.10 : 1;
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.58)' : 'rgba(15, 23, 42, 0.52)';
      ctx.lineWidth = 1.1;
      for (let i = 1; i * tickStep < tubeLenM; i++) {
        const ty = -i * tickStep * mToW * lab.scale;
        ctx.beginPath();
        ctx.moveTo(tubeW / 2 - 2, ty);
        ctx.lineTo(tubeW / 2 - Math.min(tubeW * 0.5, i % 2 === 0 ? 10 : 6), ty);
        ctx.stroke();
      }

      // Vertical borosilicate glass specular glare strip
      const glare = ctx.createLinearGradient(-tubeW / 2 + 3, 0, -tubeW / 2 + 10, 0);
      glare.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glare;
      ctx.fillRect(-tubeW / 2 + 3, -tubeLenPx + 8, 7, tubeLenPx + subPx - 12);

      // Glass tube outline
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-tubeW / 2, -tubeLenPx, tubeW, tubeLenPx + subPx, [12, 12, 0, 0]);
      ctx.stroke();
      ctx.restore();

      // Direct drag handle on tube top tip to adjust tiltDeg directly on canvas
      const tubeTipX = tubeLenM * mToW * Math.sin(tiltRad);
      const tubeTipY = poolSurfaceY + tubeLenM * mToW * Math.cos(tiltRad);
      lab.registerHandle('tube_tilt', tubeTipX, tubeTipY, (wx, wy) => {
        const dx = wx;
        const dy = wy - poolSurfaceY;
        const ang = Math.atan2(dx, dy) * 180 / Math.PI;
        state.tiltDeg = clamp(Math.round(ang / 5) * 5, 0, 45);
        if (state.syncUI) state.syncUI();
      }, { radius: 18, color: PALETTE.emerald, hint: 'Boru Eğimi' });

      // Vertical height measurement line h (stays constant regardless of tilt!)
      const hWorld = hLiveM * mToW;
      const hTopY = poolSurfaceY + hWorld;
      const rulerX = -4.6;
      const rTop = lab.toScreen(rulerX, hTopY);
      const rBot = lab.toScreen(rulerX, poolSurfaceY);
      const tipX = colLenM * mToW * Math.sin(tiltRad);
      const tipP = lab.toScreen(tipX, hTopY);

      ctx.save();
      // Horizontal projection from liquid meniscus to vertical ruler
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(tipP.x, tipP.y);
      ctx.lineTo(rTop.x, rTop.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vertical height bracket
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rBot.x, rBot.y);
      ctx.lineTo(rTop.x, rTop.y);
      ctx.moveTo(rTop.x - 7, rTop.y);
      ctx.lineTo(rTop.x + 7, rTop.y);
      ctx.moveTo(rBot.x - 7, rBot.y);
      ctx.lineTo(rBot.x + 7, rBot.y);
      ctx.stroke();
      ctx.restore();

      const hLabel = isHg ? `${fmt(hMeters * 100, 1)} cm` : `${fmt(hMeters, 2)} m`;
      lab.queueLabel(`h = ${hLabel}`, rulerX - 0.15, (poolSurfaceY + hTopY) * 0.5, { color: PALETTE.emerald });
      lab.queueLabel(isHg ? 'Cıva · 10 cm/çentik' : 'Su · 1 m/çentik', 5.9, 4.25,
        { color: c.text, plain: true });

      if (colLenM < tubeLenM - 0.04) {
        const vacX = (tubeLenM - 0.12) * mToW * Math.sin(tiltRad);
        const vacY = poolSurfaceY + (tubeLenM - 0.12) * mToW * Math.cos(tiltRad);
        lab.queueLabel('Torricelli Boşluğu', vacX + 2.3, vacY, { color: c.textMuted });
      }
      if (state.tiltDeg > 2) {
        lab.drawAngleArc(0, poolSurfaceY, 1.8, Math.PI / 2 - tiltRad, Math.PI / 2, 'θ', PALETTE.amber);
      }
    },
    measure(state) {
      const { pressure: P0, height: hMeters, length, tubeLength } = barometerTube(state);
      const isHg = state.fluidRho >= 10000;
      const displayLength = value => isHg ? fmt(value * 100, 1) : fmt(value, 2);
      const lengthUnit = isHg ? 'cm' : 'm';
      return {
        metrics: [
          { label: 'Açık Hava Basıncı', value: fmt(P0 / 1000, 2), unit: 'kPa' },
          { label: 'Dikey Yükseklik', value: displayLength(hMeters), unit: lengthUnit },
          { label: 'Boru İçi Sıvı Uzunluğu', value: displayLength(length), unit: lengthUnit },
          { label: 'Boru Uzunluğu', value: displayLength(tubeLength), unit: lengthUnit }
        ],
        headers: ['z (m)', 'P₀ (kPa)', 'θ (°)', 'h_dikey (cm)', 'L_boru (cm)'],
        row: [fmt(state.altitude, 0), fmt(P0 / 1000, 2), fmt(state.tiltDeg, 0), fmt(hMeters * 100, 1), fmt(length * 100, 1)],
        plot: {
          title: 'Açık Hava Basıncı – Rakım',
          xLabel: 'Rakım (m)',
          yLabel: 'Basınç (kPa)',
          xMin: 0,
          xMax: 5000,
          yMin: 50,
          yMax: 105,
          color: PALETTE.blue,
          curveFn: (altitude) => barometerColumn({ ...state, altitude }).pressure / 1000,
          point: { x: state.altitude, y: P0 / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.9.3.5 — Arşimet Kaldırma Kuvveti, Dinamometre ve Taşma Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.5',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: true,
    title: 'Kaldırma Kuvvetini Etkileyen Değişkenler',
    skill: 'FBAB7 • Deney Yapma',
    outcome: 'Kaldırma kuvvetinin hangi değişkenlerden etkilendiğini deneyle araştırır.',
    context: 'Bir cismin sıvıda yüzme, askıda kalma ve batma durumlarını özkütle karşılaştırmasıyla incelemek ve dinamometre gerilmesinin daldırma oranıyla nasıl değiştiğini gözlemlemek.',
    steps: [
      'Tahmin Et: Su yüzeyinde yüzen bir bloğa etki eden kaldırma kuvveti ağırlığından büyük müdür, yoksa eşit midir?',
      'Gözle: Cisim özkütlesini sıvıdan küçük, eşit ve büyük değerlere ayarla; daldırma oranını ve dinamometre/yay okumalarını karşılaştır.',
      'Açıkla: Yüzme, askıda kalma ve batma durumlarının her birinde kaldırma kuvveti, ağırlık ve yer değiştiren sıvı ağırlığı ilişkisini açıkla.'
    ],
    misconception: 'Yüzen bir cisme etki eden kaldırma kuvvetinin ağırlığından büyük olduğu sanılır; oysa yüzen ve askıda kalan cisimlerde dengeden dolayı kaldırma kuvveti ağırlığa eşittir.',
    boundary: 'Akışkan durgun, cisim homojendir. Taşma kabı başlangıçta taşma seviyesine kadar doludur; serbest cisim tezgahta kuru, dinamometreli cisim ise sıvı üzerinde havada asılı başlar. Taşan sıvı ölçekli kapta kalır ve Başlat/Sıfırla ile kap yeniden doldurulur.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık (G)' },
      { color: PALETTE.cyan, label: 'Kaldırma Kuvveti (Fₖ)' },
      { color: PALETTE.emerald, label: 'Dinamometre (T)' },
      { color: PALETTE.violet, label: 'Taban Tepkisi (N)' }
    ],
    controls: [
      { id: 'volL', label: 'Cisim Hacmi', min: 0.5, max: 4.0, step: 0.5, default: 2.0, unit: 'L' },
      { id: 'rhoObj', label: 'Cisim Özkütlesi', min: 300, max: 3200, step: 20, default: 1600, unit: 'kg/m³' },
      { id: 'rhoFluid', label: 'Sıvı Özkütlesi', min: 600, max: 2000, step: 10, default: 1000, unit: 'kg/m³' },
      { id: 'immersion', label: 'Daldırma Oranı', min: 0, max: 100, step: 5, default: 100, unit: '%', preserveOnFinish: true, visibleWhen: (st) => st.suspendMode === 'dynamo' },
      {
        id: 'suspendMode',
        label: 'Deney Düzeni',
        type: 'select',
        default: 'free',
        options: [
          { value: 'free', label: 'Serbest' },
          { value: 'dynamo', label: 'Dinamometreye Asılı' }
        ]
      }
    ],
    presets: [
      { label: 'Yüzme', values: { volL: 2.0, rhoObj: 600, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Askıda Kalma', values: { volL: 2.0, rhoObj: 1000, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Batma', values: { volL: 2.0, rhoObj: 2200, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Dinamometre', values: { volL: 2.0, rhoObj: 1800, rhoFluid: 1000, immersion: 75, suspendMode: 'dynamo' } },
      { label: 'Alüminyum Blok', values: { volL: 2.0, rhoObj: 2700, rhoFluid: 1000, immersion: 100, suspendMode: 'dynamo' } },
      { label: 'Gliserin', values: { volL: 2.0, rhoObj: 1260, rhoFluid: 1260, immersion: 100, suspendMode: 'free' } }
    ],
    probe: {
      question: 'Ağırlığı 20 N olan bir tahta blok su yüzeyinde dengede yüzmektedir. Suyun bloğa uyguladığı kaldırma kuvveti kaç N’dur?',
      options: ['0 N', '10 N', '20 N', '20 N’dan büyüktür'],
      correct: 2,
      explanation: 'Yüzen bir cisim düşey doğrultuda dengede olduğundan yukarı yönlü kaldırma kuvveti, aşağı yönlü ağırlık kuvvetine büyüklükçe tam eşittir (20 N).'
    },
    init(state) {
      const suspended = state.suspendMode === 'dynamo';
      const willDip = suspended && (state.immersion || 0) > 0;
      const bSize = buoyancyBlockSize2D(state.volL);
      const floorCenterY = BUOY_GROUND_Y + bSize * 0.5 + 0.04;
      state.placement = suspended ? 'tank' : 'bench';
      state.carryU = 0;
      state.settleU = 0;
      state.dynProg = 0;
      state.maxSubL = 0;
      state.freePos = buoyancyYToPos(BUOY_WATER_Y + bSize * 0.5 + BUOY_AIR_GAP, BUOY_WATER_Y, floorCenterY, bSize);
      state.freeVy = 0;
      state._freeTarget = buoyancyTargetPos(state);
      state.dragPourUntil = 0;
      state._freeDragging = false;
      state._drag3DX = null;
      state._drag3DY = null;
      state.dragX = BUOY_BENCH_X;
      state.dragY = BUOY_GROUND_Y + bSize * 0.5;
      state.dripTimer = 0;
      state.finished = suspended ? !willDip : false;
      state._lastDisplaced = 0;
    },
    onControlChange(state, reason, playing) {
      if (reason === 'scrub') return;
      state._freeDragging = false;
      state._drag3DX = null;
      state._drag3DY = null;
      const suspended = state.suspendMode === 'dynamo';
      const bSize = buoyancyBlockSize2D(state.volL);
      const floorCenterY = BUOY_GROUND_Y + bSize * 0.5 + 0.04;
      const airPos = buoyancyYToPos(BUOY_WATER_Y + bSize * 0.5 + BUOY_AIR_GAP, BUOY_WATER_Y, floorCenterY, bSize);
      if (suspended) {
        state.placement = 'tank';
        state.carryU = 0;
        state.settleU = 0;
        state.freeVy = 0;
        if (reason === 'immersion') {
          const prevMax = clamp(Number(state.maxSubL) || 0, 0, state.volL);
          const req = Number(state.immersion) || 0;
          state.dynProg = req > 0 ? 1 : 0;
          const snap = buoyancySnapshot(state);
          state.maxSubL = snap.overflowL;
          state.freePos = snap.subFrac;
          state.dripTimer = playing && snap.overflowL > prevMax + 1e-4 ? 0.25 : 0;
          state.finished = !(state.dripTimer > 0);
          state._lastDisplaced = snap.overflowL;
        } else {
          const willDip = (state.immersion || 0) > 0;
          state.dynProg = 0;
          state.maxSubL = 0;
          state.freePos = airPos;
          state.dripTimer = 0;
          state.finished = !willDip;
          state._lastDisplaced = 0;
        }
        return;
      }
      state.placement = 'bench';
      state.carryU = 0;
      state.settleU = 0;
      state.dynProg = 0;
      state.maxSubL = 0;
      state.freePos = airPos;
      state.freeVy = 0;
      state._freeTarget = buoyancyTargetPos(state);
      state.dragX = BUOY_BENCH_X;
      state.dragY = BUOY_GROUND_Y + bSize * 0.5;
      state.dripTimer = 0;
      state.finished = false;
      state._lastDisplaced = 0;
    },
    update(state, dt) {
      if (state._freeDragging) return;
      const safeDt = Math.max(0, Number(dt) || 0);
      const volL = Math.max(0.1, Number(state.volL) || 2.0);
      const bSize = buoyancyBlockSize2D(volL);
      const half = bSize * 0.5;
      const floorCenterY = BUOY_GROUND_Y + half + 0.04;
      const maxFloatFrac = state.rhoObj < state.rhoFluid ? state.rhoObj / Math.max(1, state.rhoFluid) : 1.0;

      if (state.suspendMode === 'dynamo') {
        const prevMax = clamp(Number(state.maxSubL) || 0, 0, volL);
        const reqFrac = clamp((state.immersion || 0) / 100, 0, 1);
        if (reqFrac <= 1e-4) {
          state.dynProg = 0;
          state.dripTimer = Math.max(0, (state.dripTimer || 0) - safeDt);
          state.finished = !(state.dripTimer > 0);
          return;
        }
        if ((state.dynProg ?? 0) < 1) {
          state.dynProg = safeDt >= 0.85 ? 1 : Math.min(1, (state.dynProg || 0) + safeDt * 0.92);
        }
        const snap = buoyancySnapshot(state);
        state.maxSubL = snap.overflowL;
        if (snap.overflowL > prevMax + 1e-4 && safeDt < 0.85) state.dripTimer = 0.16;
        else if (safeDt >= 0.85) state.dripTimer = 0;
        else if (state.dripTimer > 0) state.dripTimer = Math.max(0, state.dripTimer - safeDt);
        state.settleU = state.dynProg;
        state.finished = state.dynProg >= 1 && !(state.dripTimer > 0);
        state._lastDisplaced = snap.overflowL;
        return;
      }

      if (state.finished) {
        state.dripTimer = 0;
        return;
      }
      if (safeDt <= 0) return;

      const airPos = buoyancyYToPos(BUOY_WATER_Y + half + BUOY_AIR_GAP, BUOY_WATER_Y, floorCenterY, bSize);
      if ((state.placement || 'bench') === 'bench') {
        state.maxSubL = 0;
        state.placement = 'carrying';
        state.carryU = 0;
        state._gentleDrop = true;
        state.freePos = airPos;
        state.freeVy = 0;
        state.dripTimer = 0;
      }

      if (safeDt >= 0.85) {
        state.placement = 'tank';
        state.carryU = 1;
        const eqMaxL = Math.max(clamp(Number(state.maxSubL) || 0, 0, volL), volL * maxFloatFrac);
        state.maxSubL = eqMaxL;
        if (state.rhoObj < state.rhoFluid) {
          const eqWaterY = BUOY_WATER_Y - Math.max(0, eqMaxL - volL * maxFloatFrac) * BUOY_DROP_PER_L;
          state.freePos = buoyancyYToPos(eqWaterY + (0.5 - maxFloatFrac) * bSize, BUOY_WATER_Y, floorCenterY, bSize);
        } else {
          state.freePos = buoyancyTargetPos(state);
        }
        state.freeVy = 0;
        state.settleU = 1;
        state.dripTimer = 0;
        state.finished = true;
        state._lastDisplaced = eqMaxL;
        return;
      }

      if (state.placement === 'carrying') {
        state.carryU = Math.min(1, (state.carryU || 0) + safeDt * 2.15);
        state.settleU = state.carryU * 0.25;
        if (state.carryU >= 1) {
          state.placement = 'tank';
          state.freePos = airPos;
          state.freeVy = 0;
        }
        return;
      }

      let maxSubL = clamp(Number(state.maxSubL) || 0, 0, volL);
      const startMaxSubL = maxSubL;
      let pos = clamp(state.freePos ?? airPos, -0.24, 2.0);
      let vy = Number(state.freeVy) || 0;
      const nSub = Math.max(1, Math.ceil(safeDt / 0.015));
      const h = safeDt / nSub;
      const gEff = 11.5;
      const gentleFloat = Boolean(state._gentleDrop) && state.rhoObj < state.rhoFluid;
      const gFloatWaterY = BUOY_WATER_Y - Math.max(0, maxSubL - volL * maxFloatFrac) * BUOY_DROP_PER_L;
      const gFloatMaxPos = buoyancyYToPos(gFloatWaterY + (0.5 - maxFloatFrac) * bSize, BUOY_WATER_Y, floorCenterY, bSize);
      let lastSol = solveTankImmersion(buoyancyPosToY(pos, BUOY_WATER_Y, floorCenterY, bSize) - half, BUOY_WATER_Y, bSize, volL, maxSubL);
      for (let i = 0; i < nSub; i++) {
        const botY = buoyancyPosToY(pos, BUOY_WATER_Y, floorCenterY, bSize) - half;
        lastSol = solveTankImmersion(botY, BUOY_WATER_Y, bSize, volL, maxSubL);
        maxSubL = lastSol.newMaxSubL;
        const sub = lastSol.subFrac;
        let acc = gEff * (1 - (state.rhoFluid * sub) / Math.max(1, state.rhoObj));
        if (sub >= 0.999 && state.rhoObj > state.rhoFluid) acc = Math.max(acc, 2.2);
        if (sub >= 0.999 && state.rhoObj < state.rhoFluid) acc = Math.min(acc, -2.2);
        const drag = gentleFloat ? (1.4 + 12.0 * sub) : (0.65 + 5.4 * sub);
        vy += (acc - drag * vy) * h;
        pos += vy * h;
        if (gentleFloat && pos > gFloatMaxPos) {
          pos = gFloatMaxPos;
          if (vy > 0) vy = 0;
        }
        if (pos >= 2.0) {
          pos = 2.0;
          if (vy > 0) vy = 0;
        } else if (pos <= -0.24) {
          pos = -0.24;
          if (vy < 0) vy = 0;
        }
      }
      const endBotY = buoyancyPosToY(pos, BUOY_WATER_Y, floorCenterY, bSize) - half;
      lastSol = solveTankImmersion(endBotY, BUOY_WATER_Y, bSize, volL, maxSubL);
      maxSubL = lastSol.newMaxSubL;
      state.maxSubL = maxSubL;
      state._lastDisplaced = maxSubL;

      if (maxSubL > startMaxSubL + 1e-4) state.dripTimer = 0.16;
      else if (state.dripTimer > 0) state.dripTimer = Math.max(0, state.dripTimer - safeDt);

      const eqWaterY = BUOY_WATER_Y - Math.max(0, maxSubL - volL * maxFloatFrac) * BUOY_DROP_PER_L;
      const eqPos = state.rhoObj < state.rhoFluid
        ? buoyancyYToPos(eqWaterY + (0.5 - maxFloatFrac) * bSize, BUOY_WATER_Y, floorCenterY, bSize)
        : buoyancyTargetPos(state);
      const settled = state.rhoObj > state.rhoFluid
        ? (pos >= 1.996 && Math.abs(vy) < 0.05)
        : state.rhoObj === state.rhoFluid
          ? (lastSol.subFrac >= 0.992 && Math.abs(vy) < 0.04)
          : (Math.abs(pos - eqPos) < 0.006 && Math.abs(vy) < 0.03);
      if (settled) {
        if (state.rhoObj === state.rhoFluid) {
          const fullSubPos = buoyancyYToPos(lastSol.waterLevelY - half, BUOY_WATER_Y, floorCenterY, bSize);
          pos = Math.max(pos, fullSubPos);
        } else {
          pos = eqPos;
        }
        vy = 0;
        state.settleU = 1;
        if (!(state.dripTimer > 0)) state.finished = true;
      } else {
        state.settleU = Math.min(0.99, Math.max(0.25, (state.settleU || 0.25) + safeDt * 0.95));
      }
      state.freePos = pos;
      state.freeVy = vy;
    },
    render2D(lab, state) {
      lab.setView(0.75, 0.35, 17.8);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const snap = buoyancySnapshot(state);
      const G = snap.G;
      const regime = state.rhoObj < state.rhoFluid
        ? 'YÜZME DURUMU'
        : state.rhoObj === state.rhoFluid
          ? 'ASKIDA KALMA'
          : 'BATMA DURUMU';

      const groundY = BUOY_GROUND_Y;
      lab.drawLabBench(groundY, -8.5, 8.6, { thickness: 0.44, ticks: true });

      // Main borosilicate overflow beaker (x: -4.8 to 0.8, y: -3.4 to 1.4)
      const tankL = BUOY_TANK_L;
      const tankR = BUOY_TANK_R;
      const tankTop = BUOY_TANK_TOP;
      const waterY = BUOY_WATER_Y;
      const visWaterY = snap.waterLevelY;
      const tankCX = BUOY_TANK_CX;
      const tankW = tankR - tankL;
      const tankH = tankTop - groundY;
      const fluidHex = state.rhoFluid >= 1500 ? '#8b5cf6' : state.rhoFluid <= 800 ? '#eab308' : '#06b6d4';

      // Soft contact shadows under main tank & catch beaker on oak bench
      const tankSh = lab.toScreen(tankCX, groundY);
      const bkSh = lab.toScreen(3.7, groundY);
      ctx.save();
      // Stainless drip catch tray with raised rim, leveling pads & back-wall hydrometer ruler bar
      const trayL = lab.toScreen(tankL - 0.55, groundY);
      const trayR = lab.toScreen(5.25, groundY);
      const trayW = Math.max(80, trayR.x - trayL.x);
      const trayG = ctx.createLinearGradient(0, trayL.y - 6, 0, trayL.y + 2);
      trayG.addColorStop(0, lab.isDark ? '#64748b' : '#cbd5e1');
      trayG.addColorStop(0.5, lab.isDark ? '#334155' : '#94a3b8');
      trayG.addColorStop(1, lab.isDark ? '#0f172a' : '#475569');
      ctx.fillStyle = trayG;
      ctx.beginPath();
      ctx.roundRect(trayL.x, trayL.y - 5, trayW, 6, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.48)' : 'rgba(30, 41, 59, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let ti = 0; ti < 6; ti++) {
        const rx = trayL.x + 12 + ((trayW - 24) * ti) / 5;
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(rx, trayL.y - 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const mastX = tankL - 0.36;
      const mBot = lab.toScreen(mastX, groundY);
      const mTop = lab.toScreen(mastX, tankTop + 0.55);
      const mG = ctx.createLinearGradient(mBot.x - 4, 0, mBot.x + 4, 0);
      mG.addColorStop(0, lab.isDark ? '#334155' : '#64748b');
      mG.addColorStop(0.45, lab.isDark ? '#cbd5e1' : '#f1f5f9');
      mG.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = mG;
      ctx.fillRect(mTop.x - 3.5, mTop.y, 7, mBot.y - mTop.y - 4);
      ctx.strokeStyle = lab.isDark ? 'rgba(15, 23, 42, 0.6)' : 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 0.8;
      for (let ki = 1; ki <= 8; ki++) {
        const ky = mBot.y - 6 - ((mBot.y - mTop.y - 12) * ki) / 9;
        ctx.beginPath();
        ctx.moveTo(mTop.x - 3, ky);
        ctx.lineTo(mTop.x + (ki % 2 === 0 ? 3 : 0.5), ky);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tankSh.x, tankSh.y + 1, (tankW * 0.52) * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bkSh.x, bkSh.y + 1, 1.45 * lab.scale, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bSize = snap.bSize;
      const floorCenterY = snap.floorCenterY;
      const objCenterY = snap.objY;
      const curSubFrac = snap.subFrac;
      const curFk = snap.curFk;
      const T = snap.T;
      const Nfloor = snap.N;
      const overflowH = clamp((snap.overflowL / 4.0) * 2.2, 0, 2.2);
      const isDripping = hasOverflowStream(state, snap.overflowL);

      // Subtle dashed drop-zone target above the main tank mouth while block is on bench or dragged in free mode
      if (!snap.suspended && (snap.onBench || state._freeDragging)) {
        const dzTL = lab.toScreen(tankCX - bSize * 0.58, tankTop + bSize * 0.85);
        const dzBR = lab.toScreen(tankCX + bSize * 0.58, tankTop + 0.08);
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(2, 132, 199, 0.46)';
        ctx.fillStyle = lab.isDark ? 'rgba(56, 189, 248, 0.07)' : 'rgba(2, 132, 199, 0.06)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(dzTL.x, dzTL.y, dzBR.x - dzTL.x, Math.max(26, dzBR.y - dzTL.y), 7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = lab.isDark ? 'rgba(125, 211, 252, 0.88)' : 'rgba(3, 105, 161, 0.88)';
        ctx.font = '600 10.5px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Kaba bırakın', (dzTL.x + dzBR.x) * 0.5, (dzTL.y + Math.max(dzTL.y + 26, dzBR.y)) * 0.5);
        ctx.restore();
      }

      lab.drawGlassBeaker(tankCX, groundY, tankW, tankH, clamp((visWaterY - groundY) / tankH, 0.08, 0.92), fluidHex, { label: 'Taşma Kabı' });
      // Tank içinde yüzeye çıkan mikro kabarcıklar ve anlık denge durumu rozeti
      if (curSubFrac > 0.05) {
        const bt = state.t || 0;
        const pBTL = lab.toScreen(tankL + 0.35, visWaterY - 0.15);
        const pBBR = lab.toScreen(tankR - 0.35, groundY + 0.25);
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(224, 242, 254, 0.48)' : 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1;
        for (let b = 0; b < 6; b++) {
          const u = ((bt * 0.24 + b * 0.19) % 1);
          const bx = lerp(pBTL.x, pBBR.x, ((b * 37 + 13) % 100) / 100);
          const by = lerp(pBBR.y, pBTL.y, u);
          ctx.beginPath();
          ctx.arc(bx, by, 1.5 + (b % 2), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      {
        const pReg = lab.toScreen(tankL, 4.35);
        drawInstrumentPill(ctx, pReg.x, pReg.y, 'Durum', regime, {
          accent: state.rhoObj < state.rhoFluid ? PALETTE.amber : state.rhoObj === state.rhoFluid ? PALETTE.indigo : PALETTE.cyan,
          dark: lab.isDark,
          align: 'left'
        });
      }

      // Glass overflow spout emerging flush from right wall at waterY
      const sp1 = lab.toScreen(tankR, waterY);
      const sp2 = lab.toScreen(tankR + 1.6, waterY - 0.56);
      ctx.save();
      // Open throat break across right glass wall at liquid surface
      ctx.strokeStyle = isDripping ? fluidHex : (lab.isDark ? '#0f172a' : '#f8fafc');
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sp1.x, sp1.y - 1.5);
      ctx.lineTo(sp1.x, sp1.y - 8.5);
      ctx.stroke();
      if (isDripping) {
        ctx.strokeStyle = `${fluidHex}bb`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp1.x - 2, sp1.y - 4);
        ctx.lineTo(sp2.x, sp2.y - 4);
        ctx.stroke();
      }
      ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.78)' : 'rgba(51,65,85,0.72)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp1.x, sp1.y);
      ctx.lineTo(sp2.x, sp2.y);
      ctx.moveTo(sp1.x, sp1.y - 10);
      ctx.lineTo(sp2.x + 2, sp2.y - 9);
      ctx.stroke();

      // Continuous parabolic displaced water stream pouring cleanly into catch beaker while overflowing
      if (isDripping) {
        const dropTop = lab.toScreen(tankR + 1.55, waterY - 0.56);
        const dropBot = lab.toScreen(3.15, groundY + Math.max(0.04, overflowH));
        ctx.strokeStyle = `${fluidHex}cc`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(dropTop.x, dropTop.y);
        ctx.quadraticCurveTo(dropBot.x, dropTop.y + 12, dropBot.x, dropBot.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dropTop.x - 1, dropTop.y + 2);
        ctx.quadraticCurveTo(dropBot.x - 1, dropTop.y + 12, dropBot.x - 1, dropBot.y - 2);
        ctx.stroke();
      }
      ctx.restore();

      // Right-hand graduated borosilicate catch beaker (x: 2.3 to 5.1)
      const bkCX = 3.7;
      const bkW = 2.8;
      const bkH = 2.6;
      lab.drawGlassBeaker(bkCX, groundY, bkW, bkH, clamp(overflowH / bkH, 0, 0.92), fluidHex, { label: 'Ölçekli Kap' });
      ctx.save();
      ctx.font = '600 9px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let lit = 1; lit <= 4; lit++) {
        const tp = lab.toScreen(bkCX + bkW * 0.5, groundY + (lit / 4) * 2.2);
        ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.62)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(tp.x - 8, tp.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        ctx.fillStyle = c.textMuted;
        ctx.fillText(`${lit}L`, tp.x + 4, tp.y);
      }
      ctx.restore();

      lab.queueLabel(`Taşan: ${fmt(snap.overflowL, 2)} L`, 3.7, 0.28, { color: PALETTE.cyan });
      lab.queueLabel(`Taşan Ağırlık: ${fmt(snap.overflowWeight, 1)} N`, 3.7, -0.32, { color: PALETTE.cyan });
      if (snap.overflowL > snap.curSubL + 0.02) {
        lab.queueLabel(`Anlık Batan: ${fmt(snap.curSubL, 2)} L`, 3.7, 0.88, { color: PALETTE.amber });
      }

      // Realistic tubular spring-scale dynamometer housing with visible calibrated spring & needle
      if (state.suspendMode === 'dynamo') {
        const ceilY = 4.85;
        // Laboratory retort stand vertical post & horizontal crossbar with contact shadow
        const postBot = lab.toScreen(-5.8, groundY);
        const postTop = lab.toScreen(-5.8, ceilY + 0.15);
        const armEnd = lab.toScreen(tankCX + 0.8, ceilY + 0.15);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(postBot.x, postBot.y + 1, 24, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(postBot.x, postBot.y);
        ctx.lineTo(postTop.x, postTop.y);
        ctx.lineTo(armEnd.x, armEnd.y);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(postBot.x - 20, postBot.y - 6, 40, 6);
        // Brass bosshead clamp at top corner
        ctx.fillStyle = '#d97706';
        ctx.fillRect(postTop.x - 6, postTop.y - 6, 12, 12);
        ctx.restore();

        const dynTop = ceilY + 0.05;
        const dynBot = 3.10;
        const pDynT = lab.toScreen(tankCX, dynTop);
        const pDynB = lab.toScreen(tankCX, dynBot);
        const dynW = 0.92 * lab.scale;
        const dynH = pDynB.y - pDynT.y;

        ctx.save();
        // Tubular anodized metallic dynamometer body
        const bodyGrad = ctx.createLinearGradient(pDynT.x - dynW / 2, 0, pDynT.x + dynW / 2, 0);
        bodyGrad.addColorStop(0, '#334155');
        bodyGrad.addColorStop(0.32, '#94a3b8');
        bodyGrad.addColorStop(0.55, '#cbd5e1');
        bodyGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = c.metalDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(pDynT.x - dynW / 2, pDynT.y, dynW, dynH, 8);
        ctx.fill();
        ctx.stroke();

        // Brass top & bottom end-caps
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pDynT.x - dynW / 2 + 2, pDynT.y, dynW - 4, 8);
        ctx.fillRect(pDynT.x - dynW / 2 + 2, pDynB.y - 8, dynW - 4, 8);

        // Recessed calibrated scale window
        const winW = dynW * 0.52;
        const winH = dynH - 22;
        const winY = pDynT.y + 11;
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pDynT.x - winW / 2, winY, winW, winH, 3);
        ctx.fill();
        ctx.stroke();

        // Scale graduation ticks inside window
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 8; i++) {
          const ty = winY + 5 + ((winH - 10) * i) / 8;
          ctx.beginPath();
          ctx.moveTo(pDynT.x + winW / 2 - 2, ty);
          ctx.lineTo(pDynT.x + winW / 2 - (i % 2 === 0 ? 8 : 5), ty);
          ctx.stroke();
        }

        // Visible internal calibrated spring & moving red pointer proportional to tension T
        const maxScaleN = G <= 45 ? 50 : G <= 90 ? 100 : 140;
        const tFrac = clamp(T / maxScaleN, 0, 1);
        const ptrY = winY + 5 + (winH - 10) * tFrac;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pDynT.x - 2, winY + 2);
        if (ptrY > winY + 6) {
          const nCoils = 7;
          for (let k = 1; k <= nCoils; k++) {
            const sy = lerp(winY + 3, ptrY - 1, k / nCoils);
            ctx.lineTo(pDynT.x - 2 + (k % 2 === 0 ? 4 : -4), sy);
          }
        }
        ctx.lineTo(pDynT.x - 2, ptrY);
        ctx.stroke();

        // Red horizontal pointer marker bar
        ctx.fillStyle = PALETTE.red;
        ctx.fillRect(pDynT.x - winW / 2 + 2, ptrY - 1.8, winW - 4, 3.6);

        // Calibrated zero and full-scale labels beside housing
        ctx.font = '600 9px monospace';
        ctx.fillStyle = c.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('0', pDynT.x + dynW / 2 + 5, winY + 5);
        ctx.fillText(`${maxScaleN}N`, pDynT.x + dynW / 2 + 5, winY + winH - 5);

        // Inextensible suspension cord (taut when T > 0, visibly slack when buoyant block floats)
        const pHookTop = lab.toScreen(tankCX, objCenterY + bSize * 0.5);
        ctx.strokeStyle = T > 0.05 ? c.metalLight : c.textMuted;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pDynB.x, pDynB.y);
        if (T > 0.05) {
          ctx.lineTo(pHookTop.x, pHookTop.y);
        } else {
          const midY = (pDynB.y + pHookTop.y) * 0.5;
          const bow = clamp((pHookTop.y - pDynB.y) * 0.28, 10, 26);
          ctx.bezierCurveTo(pDynB.x + bow, midY - 6, pHookTop.x - bow, midY + 6, pHookTop.x, pHookTop.y);
        }
        ctx.stroke();
        ctx.restore();

        lab.queueLabel(`Dinamometre: ${fmt(T, 1)} N`, tankCX - 1.65, (dynTop + dynBot) * 0.5, { color: PALETTE.emerald });
      }

      // Draw object block with translucent submerged tint and meniscus highlight
      const objX = snap.objX;
      const half = bSize * 0.5;
      const blockBotY = objCenterY - half;
      const blockTopY = objCenterY + half;
      if (snap.onBench) {
        const objSh = lab.toScreen(objX, groundY);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(objSh.x, objSh.y + 1, (half * 1.06) * lab.scale, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const objColor = state.rhoObj < state.rhoFluid ? '#d97706' : state.rhoObj === state.rhoFluid ? '#6366f1' : '#475569';
      lab.drawBlock(objX, objCenterY, bSize, bSize, { color: objColor });
      if (curSubFrac > 0.005) {
        const subTopY = Math.min(visWaterY, blockTopY);
        const pSL = lab.toScreen(objX - half, subTopY);
        const pBR = lab.toScreen(objX + half, blockBotY);
        ctx.save();
        ctx.fillStyle = `${fluidHex}3d`;
        ctx.fillRect(pSL.x, pSL.y, pBR.x - pSL.x, pBR.y - pSL.y);
        if (curSubFrac < 0.995) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pSL.x, pSL.y);
          ctx.lineTo(pBR.x, pSL.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      lab.queueLabel(
        `ρ = ${state.rhoObj} kg/m³`,
        snap.onBench ? objX : objX - bSize * 0.66,
        blockTopY + (snap.onBench ? 0.34 : 0.08),
        { color: c.text, plain: true }
      );

      if (lab.showVectors !== false) {
        const rested = snap.onBench || snap.onTankFloor;
        const gStartY = rested ? objCenterY + bSize * 0.34 : objCenterY;
        const buoyCenterY = blockBotY + (curSubFrac * bSize) * 0.5;
        const maxDownRoom = Math.max(0.55, gStartY - (groundY - 0.12));
        let fScale = Math.min(0.048, 1.65 / Math.max(15, G, curFk, T, Nfloor));
        if (G > 0.1) fScale = Math.min(fScale, maxDownRoom / G);
        if (state.suspendMode === 'dynamo' && T > 0.1) {
          fScale = Math.min(fScale, Math.max(0.42, 3.06 - blockTopY) / T);
        }
        if (curFk > 0.1) {
          fScale = Math.min(fScale, Math.max(0.9, 4.15 - buoyCenterY) / curFk);
        }
        lab.drawVector(objX - bSize * 0.34, gStartY, 0, -G * fScale, { color: PALETTE.orange, label: 'G', width: 3.0 });
        if (curFk > 0.1) {
          lab.drawVector(objX + bSize * 0.34, buoyCenterY, 0, curFk * fScale, { color: PALETTE.cyan, label: 'Fₖ', width: 3.0 });
        }
        if (T > 0.1) {
          lab.drawVector(objX, blockTopY, 0, T * fScale, { color: PALETTE.emerald, label: 'T', width: 2.8 });
        }
        if (Nfloor > 0.1) {
          lab.drawVector(snap.onBench ? objX + bSize * 0.34 : objX, groundY, 0, Nfloor * fScale, { color: PALETTE.violet, label: 'N', width: 2.8 });
        }
      }

      // Direct drag handle: stays strictly in free mode (bench <-> tank without clipping glass) or adjusts dynamometer depth
      if (state.suspendMode === 'free') {
        lab.registerHandle('submerged_block', objX, objCenterY, (wx, wy) => {
          const tx = clamp(wx, tankL + half + 0.08, 7.55);
          let minY = groundY + half;
          if (tx <= tankR - half - 0.06) minY = floorCenterY;
          else if (tx < 2.4 + half) minY = tankTop + half + 0.08;
          else if (tx < 5.1 + half + 0.08) minY = (groundY + 2.6) + half + 0.08;
          const ty = clamp(wy, minY, 4.35);
          state._freeDragging = true;
          state.dripTimer = 0;
          state._gentleDrop = false;
          state._drag3DX = null;
          state._drag3DY = null;
          state.dragX = tx;
          state.dragY = ty;
          state.freeVy = 0;
          state.settleU = 0;
          state.finished = false;
          const prevMax = clamp(Number(state.maxSubL) || 0, 0, snap.volL);
          const overMouth = tx >= tankL + bSize * 0.25 && tx <= tankR - bSize * 0.25;
          if (overMouth && ty - half < tankTop) {
            const sol = solveTankImmersion(ty - half, waterY, bSize, snap.volL, prevMax);
            state.maxSubL = sol.newMaxSubL;
            state._lastDisplaced = sol.newMaxSubL;
            state.freePos = buoyancyYToPos(ty, waterY, floorCenterY, bSize);
            state.dragPourUntil = sol.newMaxSubL > prevMax + 1e-4 ? performance.now() + 200 : 0;
          } else {
            state.dragPourUntil = 0;
          }
        }, {
          radius: 24,
          color: PALETTE.cyan,
          hint: 'Tut / Bırak',
          onRelease: () => releaseBuoyancyFreeDrag(state)
        });
      } else {
        lab.registerHandle('submerged_block', objX, objCenterY, (_wx, wy) => {
          const topY = waterY + half;
          const botY = waterY - half;
          const frac = clamp((topY - wy) / (topY - botY), 0, 1);
          const nextImm = Math.round(frac * 20) * 5;
          const prevMax = clamp(Number(state.maxSubL) || 0, 0, snap.volL);
          state.immersion = nextImm;
          state.dynProg = nextImm > 0 ? 1 : 0;
          const nextSnap = buoyancySnapshot(state);
          state.maxSubL = nextSnap.overflowL;
          state.freePos = nextSnap.subFrac;
          state._lastDisplaced = nextSnap.overflowL;
          state.dripTimer = nextSnap.overflowL > prevMax + 1e-4 ? 0.22 : 0;
          state.finished = !(state.dripTimer > 0);
          if (state.syncUI) state.syncUI();
        }, {
          radius: 22,
          color: PALETTE.emerald,
          hint: 'Daldır / Çıkar',
          onRelease: () => ((state.dripTimer || 0) > 0 ? 'play' : undefined)
        });
      }

      const statusLabel = state._freeDragging
        ? 'Elde tutuluyor — kaba veya tezgaha bırakın'
        : snap.suspended
          ? ((state.dynProg ?? 0) <= 1e-4
            ? `Havada asılı · Gerilme ${fmt(G, 1)} N · Cismi daldır veya deneyi başlat`
            : !state.finished && (state.dynProg ?? 1) < 1
              ? 'Sıvıya daldırılıyor'
              : snap.slackCord
                ? 'İp gevşek — cisim serbestçe yüzüyor'
                : snap.hangingInAir
                  ? `Havada asılı · Gerilme ${fmt(G, 1)} N`
                  : 'DİNAMOMETRE DENGESİ')
          : snap.onBench
            ? (snap.overflowL > 0.02
              ? 'Tezgahta — sürükleyin (Başlat kabı doldurur)'
              : 'Tezgahta (Hazır) — kaba sürükleyin veya Başlat’a basın')
            : state.placement === 'carrying'
              ? 'Kaba taşınıyor'
              : !state.finished
                ? 'Serbest bırakıldı — dengeye geçiş'
                : regime;
      lab.queueLabel(
        statusLabel,
        state.suspendMode === 'dynamo' ? 2.55 : tankCX,
        state.suspendMode === 'dynamo' ? 3.95 : 3.55,
        { color: PALETTE.indigo }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.85, 3.35, 7.6], [0.35, 1.5, 0]);
      addBench(vp, 7.8, 2.65, 0);
      const frame = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const glass = customMat(vp, { color: 0x8bb9cd, transparent: true, opacity: 0.13, roughness: 0.13, depthWrite: false });
      const liquid = customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.47, roughness: 0.08, depthWrite: false });
      const meniscus = customMat(vp, { color: 0x69d6eb, transparent: true, opacity: 0.6, roughness: 0.06, depthWrite: false });
      const box = (material, size, position, parent = vp.simRoot) => {
        const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), material);
        m.position.set(...position);
        m.castShadow = !material.transparent;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      const tankX = -1.08;
      const tankW = 2.85;
      const tankD = 1.62;
      const waterTop = 1.6;
      const tankFloor = 0.19;
      const tankTop = 1.92;
      box(frame, [3.06, 0.16, 1.82], [tankX, 0.09, 0]);
      box(glass, [tankW, 0.04, tankD], [tankX, tankFloor - 0.02, 0]);
      for (const z of [-tankD / 2, tankD / 2]) {
        box(glass, [tankW, tankTop - tankFloor, 0.035], [tankX, (tankTop + tankFloor) / 2, z]);
        box(steel, [tankW + 0.07, 0.045, 0.06], [tankX, tankTop, z]);
        for (const x of [tankX - tankW / 2, tankX + tankW / 2]) {
          box(frame, [0.06, tankTop - 0.12, 0.06], [x, (tankTop + 0.12) / 2, z]);
        }
      }
      for (const x of [tankX - tankW / 2, tankX + tankW / 2]) {
        box(glass, [0.035, tankTop - tankFloor, tankD], [x, (tankTop + tankFloor) / 2, 0]);
        box(steel, [0.06, 0.045, tankD], [x, tankTop, 0]);
      }
      const water = box(liquid, [tankW - 0.065, waterTop - tankFloor, tankD - 0.065], [tankX, (waterTop + tankFloor) / 2, 0]);
      water.renderOrder = 1;
      const surface = box(meniscus, [tankW - 0.068, 0.012, tankD - 0.068], [tankX, waterTop, 0]);
      surface.renderOrder = 2;

      const cupX = 1.72;
      const cupY = 0.08;
      const cup = addBeakerWithFluid(vp, vp.simRoot, cupX, cupY, 0, 0.46, 1.34, 0x0ea5e9);
      box(frame, [1.10, 0.08, 1.12], [cupX, cupY / 2, 0]);
      const spoutStart = tankX + tankW / 2;
      const spout = box(steel, [1.28, 0.045, 0.25], [(spoutStart + cupX) / 2 - 0.04, waterTop - 0.10, 0]);
      spout.rotation.z = -0.14;
      for (const z of [-0.125, 0.125]) {
        const edge = box(steel, [1.28, 0.075, 0.028], [spout.position.x, spout.position.y + 0.045, z]);
        edge.rotation.z = spout.rotation.z;
      }
      const drip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 1, 10)), meniscus);
      vp.simRoot.add(drip);

      const guideGeo = vp.track(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 0.86, 1.12)));
      const guideMat = vp.track(new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, toneMapped: false }));
      const dropGuide = new THREE.LineSegments(guideGeo, guideMat);
      dropGuide.position.set(tankX, tankTop + 0.50, 0);
      vp.simRoot.add(dropGuide);

      const benchX3D = 2.95;
      const blockMat = pbrMat(vp, 'steel', 0x64748b);
      const block = box(blockMat, [1, 1, 1], [tankX, waterTop + 0.4, 0]);
      const dragGate = { suspended: false, effImmersion: 0, state: null, side: 0.84 };
      vp.registerDragHandle3D?.(block, {
        id: 'blockDrag',
        controlId: 'immersion',
        label: 'Daldırma Oranı',
        unit: '%',
        axis: 'y',
        min: 0,
        max: 100,
        step: 5,
        enabled: () => dragGate.suspended,
        getValue: () => dragGate.effImmersion,
        onDrag: (_pt, _vp, proj, startVal) => clamp(Math.round((startVal - proj * 85) / 5) * 5, 0, 100)
      });
      vp.registerDragHandle3D?.(block, {
        id: 'blockFreeDrag',
        controlId: null,
        label: 'Cisim',
        axis: 'xy',
        planeZ: 0,
        enabled: () => !dragGate.suspended,
        getHoverText: () => 'Cismi kaba veya tezgaha sürükleyin',
        onDrag: (_hit, _vp, _proj, _sv, delta, startObjPos) => {
          const st = dragGate.state;
          if (!st || st.suspendMode === 'dynamo') return;
          const side3 = dragGate.side || 0.84;
          const half3 = side3 * 0.5;
          const rawX = (startObjPos ? startObjPos.x : benchX3D) + delta.x;
          const rawY = (startObjPos ? startObjPos.y : half3) + delta.y;
          const innerLeft3 = tankX - tankW * 0.5 + half3 + 0.06;
          const innerRight3 = tankX + tankW * 0.5 - half3 - 0.06;
          const tx3 = clamp(rawX, innerLeft3, 3.35);
          let minY3 = half3;
          if (tx3 <= innerRight3) minY3 = tankFloor + half3;
          else if (tx3 < cupX - 0.46 + half3) minY3 = tankTop + half3 + 0.08;
          else if (tx3 < cupX + 0.46 + half3 + 0.06) minY3 = (cupY + 1.34) + half3 + 0.08;
          const ty3 = clamp(rawY, minY3, 3.15);
          const volL = Math.max(0.1, Number(st.volL) || 2.0);
          const bSize = buoyancyBlockSize2D(volL);
          const half2 = bSize * 0.5;
          const floorCenterY = BUOY_GROUND_Y + half2 + 0.04;
          let dx2;
          if (tx3 <= innerRight3) {
            const ux = (tx3 - innerLeft3) / Math.max(0.05, innerRight3 - innerLeft3);
            dx2 = lerp(BUOY_TANK_L + half2 + 0.08, BUOY_TANK_R - half2 - 0.06, clamp(ux, 0, 1));
          } else {
            const ux = (tx3 - innerRight3) / Math.max(0.05, benchX3D - innerRight3);
            dx2 = lerp(BUOY_TANK_R - half2 - 0.06, BUOY_BENCH_X, clamp(ux, 0, 1.12));
          }
          let dy2;
          if (tx3 <= innerRight3) {
            const pos3 = buoyancyYToPos(ty3, waterTop, tankFloor + half3, side3);
            dy2 = ty3 >= waterTop + half3
              ? BUOY_WATER_Y + (ty3 - waterTop) * (bSize / Math.max(0.05, side3))
              : buoyancyPosToY(pos3, BUOY_WATER_Y, floorCenterY, bSize);
          } else {
            const uy = (ty3 - half3) / Math.max(0.05, tankTop);
            dy2 = lerp(BUOY_GROUND_Y + half2, BUOY_TANK_TOP + half2, clamp(uy, 0, 1.6));
          }
          st._freeDragging = true;
          st.dripTimer = 0;
          st._gentleDrop = false;
          st._drag3DX = tx3;
          st._drag3DY = ty3;
          st.dragX = dx2;
          st.dragY = dy2;
          st.freeVy = 0;
          st.settleU = 0;
          st.finished = false;
          const prevMax = clamp(Number(st.maxSubL) || 0, 0, volL);
          const overMouth = dx2 >= BUOY_TANK_L + bSize * 0.25 && dx2 <= BUOY_TANK_R - bSize * 0.25;
          if (overMouth && dy2 - half2 < BUOY_TANK_TOP) {
            const sol = solveTankImmersion(dy2 - half2, BUOY_WATER_Y, bSize, volL, prevMax);
            st.maxSubL = sol.newMaxSubL;
            st._lastDisplaced = sol.newMaxSubL;
            st.freePos = buoyancyYToPos(dy2, BUOY_WATER_Y, floorCenterY, bSize);
            st.dragPourUntil = sol.newMaxSubL > prevMax + 1e-4 ? performance.now() + 200 : 0;
          } else {
            st.dragPourUntil = 0;
          }
        },
        onRelease: () => (dragGate.state ? releaseBuoyancyFreeDrag(dragGate.state) : undefined)
      });
      const badge = box(brass, [0.28, 0.10, 0.014], [0, 0, 0.507], block);
      badge.castShadow = false;
      const rack = new THREE.Group();
      vp.simRoot.add(rack);
      box(frame, [0.40, 0.08, 0.65], [tankX - 1.63, 0.04, -0.68], rack);
      box(steel, [0.06, 3.65, 0.06], [tankX - 1.63, 1.86, -0.68], rack);
      box(steel, [1.63, 0.06, 0.06], [tankX - 0.815, 3.62, -0.68], rack);
      box(steel, [0.06, 0.06, 0.71], [tankX, 3.62, -0.325], rack);
      const housing = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 20, 1, true)), glass);
      housing.position.set(tankX, 3.27, 0);
      rack.add(housing);
      box(brass, [0.23, 0.055, 0.23], [tankX, 3.58, 0], rack);
      const spring = makeHelixSpring(vp, 9, 0.071, 0.012, 0xfbbf24);
      rack.add(spring);
      const cord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)), frame);
      rack.add(cord);
      const display = addInstrumentDisplay(vp, vp.simRoot, [1.55, 2.70, -0.38], 2.15, 0.82);
      const _simPtLight = new THREE.PointLight(0x38bdf8, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return {
        tankX, tankFloor, waterTop, cup, cupX, cupY, water, surface, block, blockMat, dropGuide, rack, spring, cord, drip, display, dragGate,
        arrowG: vp.makeArrow3D(0xf97316, 0.04),
        arrowFk: vp.makeArrow3D(0x06b6d4, 0.04),
        arrowT: vp.makeArrow3D(0x10b981, 0.036),
        arrowN: vp.makeArrow3D(0xa78bfa, 0.036)
      };
    },
    update3D(vp, ctx, state) {
      if (!ctx?.block) return;
      const snap = buoyancySnapshot(state);
      const { tankX, tankFloor, waterTop } = ctx;
      const side = Math.cbrt(snap.volL / 2) * 0.84;
      const benchX3D = 2.95;
      const tankTop3D = 1.92;
      const airCy3D = waterTop + side * 0.5 + 0.14;
      const suspended = snap.suspended;
      if (ctx.dragGate) {
        ctx.dragGate.suspended = suspended;
        ctx.dragGate.effImmersion = suspended ? Math.round((state.immersion || 0) * clamp(state.dynProg ?? 0, 0, 1)) : 0;
        ctx.dragGate.state = state;
        ctx.dragGate.side = side;
      }
      if (ctx.block.userData) {
        ctx.block.userData.partLabel = suspended ? 'Daldırma Oranı (3B Sürükle)' : 'Cisim (Kaba / Tezgaha Sürükle)';
      }
      if (ctx.dropGuide) {
        ctx.dropGuide.visible = !suspended && (snap.onBench || Boolean(state._freeDragging));
      }

      const drop3D = Math.max(0, BUOY_WATER_Y - snap.waterLevelY) * 0.52;
      const visWaterTop = Math.max(tankFloor + 0.08, waterTop - drop3D);
      const fullWaterH = Math.max(0.05, waterTop - tankFloor);
      const curWaterH = Math.max(0.05, visWaterTop - tankFloor);
      ctx.water.scale.y = curWaterH / fullWaterH;
      ctx.water.position.y = tankFloor + curWaterH * 0.5;
      ctx.surface.position.y = visWaterTop;

      let bx = tankX;
      let cy = side * 0.5;
      if (suspended) {
        bx = tankX;
        cy = snap.hangingInAir && (state.dynProg ?? 0) <= 1e-4
          ? airCy3D
          : visWaterTop + (0.5 - snap.subFrac) * side + (snap.subFrac <= 0.002 ? 0.14 : 0);
      } else if (snap.onBench) {
        bx = benchX3D;
        cy = side * 0.5;
      } else if (state.placement === 'carrying') {
        const t = clamp(state.carryU || 0, 0, 1);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const startY = side * 0.5;
        const peakY = tankTop3D + side * 0.5 + 0.58;
        bx = lerp(benchX3D, tankX, e);
        cy = lerp(startY, airCy3D, e) + Math.sin(Math.PI * e) * (peakY - lerp(startY, airCy3D, 0.5));
      } else if (state._freeDragging) {
        if (Number.isFinite(state._drag3DX) && Number.isFinite(state._drag3DY)) {
          bx = state._drag3DX;
          cy = state._drag3DY;
        } else {
          const uX = (snap.objX - BUOY_TANK_CX) / (BUOY_BENCH_X - BUOY_TANK_CX);
          const uY = (snap.objY - (BUOY_GROUND_Y + snap.bSize * 0.5)) / (BUOY_WATER_Y - BUOY_GROUND_Y);
          bx = lerp(tankX, benchX3D, clamp(uX, -0.35, 1.08));
          cy = Math.max(side * 0.5, side * 0.5 + uY * (waterTop - tankFloor));
        }
      } else {
        bx = tankX;
        cy = buoyancyPosToY(clamp(state.freePos ?? -0.09, -0.24, 2.0), waterTop, tankFloor + side * 0.5, side);
      }

      const weight = snap.G;
      const buoyancy = snap.curFk;
      const tension = snap.T;
      const normal = snap.N;
      const fluidColor = state.rhoFluid >= 1500 ? 0x8b5cf6 : state.rhoFluid <= 800 ? 0xeab308 : 0x06b6d4;
      ctx.water.material.color.setHex(fluidColor);
      ctx.surface.material.color.setHex(fluidColor);
      ctx.cup.fluidMat.color.setHex(fluidColor);
      ctx.cup.fluid.visible = snap.overflowL > 0.005;
      const receivedHeight = snap.overflowL / 4 * 1.16;
      ctx.cup.fluid.position.y = ctx.cupY + 0.07 + receivedHeight * 0.5;
      ctx.cup.fluid.scale.y = Math.max(0.001, receivedHeight);
      const overflow = hasOverflowStream(state, snap.overflowL);
      ctx.drip.visible = overflow;
      if (overflow) orientCylinderSegment(vp.THREE, ctx.drip, ctx.cupX - 0.10, waterTop - 0.20, 0, ctx.cupX - 0.10, ctx.cupY + 0.07 + receivedHeight, 0);
      ctx.block.scale.setScalar(side);
      ctx.block.position.set(bx, cy, 0);
      ctx.blockMat.color.setHex(state.rhoObj < state.rhoFluid ? 0xd97706 : state.rhoObj === state.rhoFluid ? 0x6366f1 : 0x475569);
      ctx.rack.visible = suspended;
      if (suspended) {
        const springLength = 0.31 + clamp(tension / 130, 0, 1) * 0.24;
        const springEnd = 3.53 - springLength;
        ctx.spring.position.set(tankX, 3.53 - springLength / 2, 0);
        ctx.spring.scale.y = springLength;
        ctx.cord.visible = tension > 0.01;
        if (ctx.cord.visible) orientCylinderSegment(vp.THREE, ctx.cord, tankX, springEnd, 0, tankX, cy + side / 2, 0);
      }
      const floorBaseY = snap.onBench ? 0 : tankFloor;
      const rested = snap.onBench || snap.onTankFloor;
      const gOriginY = rested ? cy + side * 0.32 : cy;
      const buoyOriginY = cy - side / 2 + (snap.subFrac * side) / 2;
      const maxForce = Math.max(15, weight, buoyancy, tension, normal);
      let fScale = Math.min(0.022, 1.05 / maxForce);
      if (weight > 0.05) fScale = Math.min(fScale, Math.max(0.35, gOriginY - floorBaseY + 0.08) / weight);
      if (suspended && tension > 0.05) fScale = Math.min(fScale, Math.max(0.32, 2.95 - (cy + side / 2)) / tension);
      const vectors = vp.showVectors !== false;
      ctx.arrowG.set([bx - side * 0.24, gOriginY, 0.86], [0, vectors && weight > 0.05 ? -weight * fScale : 0, 0]);
      ctx.arrowFk.set([bx + side * 0.12, buoyOriginY, 0.86], [0, vectors && buoyancy > 0.05 ? buoyancy * fScale : 0, 0]);
      ctx.arrowT.set([bx + side * 0.36, cy + side / 2, 0.86], [0, vectors && tension > 0.05 ? tension * fScale : 0, 0]);
      ctx.arrowN.set([bx + side * 0.36, floorBaseY, 0.86], [0, vectors && normal > 0.05 ? normal * fScale : 0, 0]);
      const reading = `${fmt(snap.overflowL, 2)} L   ·   ${fmt(buoyancy, 1)} N`;
      const support = suspended
        ? (snap.hangingInAir ? `Havada asılı  ${fmt(tension, 1)} N` : `Dinamometre  ${fmt(tension, 1)} N`)
        : snap.onBench
          ? `Tezgahta  ${fmt(normal, 1)} N`
          : snap.onTankFloor
            ? `Taban tepkisi  ${fmt(normal, 1)} N`
            : 'Serbest cisim';
      ctx.display.paint(`${reading}|${support}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#a5e8f7';
        g.font = '600 31px system-ui';
        g.fillText('Taşan hacim ve kaldırma', 256, 48);
        g.fillStyle = '#f4f8ff';
        g.font = '600 40px system-ui';
        g.fillText(reading, 256, 107);
        g.fillStyle = '#b5c5db';
        g.font = '500 30px system-ui';
        g.fillText(support, 256, 160);
      });
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const snap = buoyancySnapshot(state);
      const thirdMetric = snap.suspended
        ? { label: 'Dinamometre', value: fmt(snap.T, 2), unit: 'N' }
        : { label: snap.onBench ? 'Masa Tepkisi' : 'Taban Tepkisi', value: fmt(snap.N, 2), unit: 'N' };

      return {
        metrics: [
          { label: 'Kaldırma Kuvveti', value: fmt(snap.curFk, 2), unit: 'N' },
          { label: 'Ağırlık', value: fmt(snap.G, 2), unit: 'N' },
          thirdMetric,
          { label: 'Batan Hacim', value: fmt(snap.curSubL, 2), unit: 'L' }
        ],
        headers: ['V (L)', 'd_cisim (kg/m³)', 'd_sıvı (kg/m³)', 'V_batan (L)', 'G (N)', 'Fₖ (N)',
          snap.suspended ? 'Dinamometre (N)' : 'Tepki (N)'],
        row: [fmt(snap.volL, 1), fmt(state.rhoObj, 0), fmt(state.rhoFluid, 0), fmt(snap.curSubL, 2),
          fmt(snap.G, 2), fmt(snap.curFk, 2), thirdMetric.value],
        plot: {
          title: 'Kaldırma Kuvveti – Özkütle',
          xLabel: 'Sıvı Özkütlesi (kg/m³)',
          yLabel: 'Kaldırma kuvveti (N)',
          xMin: 600,
          xMax: 2000,
          yMin: 0,
          yMax: Math.ceil(Math.max(snap.G, snap.Vm3 * 2000 * CONST.g) * 1.15),
          color: PALETTE.cyan,
          curveFn: (dS) => {
            const mf = state.rhoObj < dS ? state.rhoObj / dS : 1.0;
            const sf = state.suspendMode === 'free' ? mf : Math.min(state.immersion / 100, mf);
            return snap.Vm3 * sf * dS * CONST.g;
          },
          primaryLabel: 'Kaldırma kuvveti',
          secondaryLabel: 'Cismin ağırlığı',
          secondaryFn: () => snap.G,
          secondaryColor: PALETTE.orange,
          point: snap.isAtModelEquilibrium ? { x: state.rhoFluid, y: snap.curFk } : null
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.9.3.7 — Bernoulli İlkesi ve Venturi Borusu
   * ========================================================================= */
  {
    code: 'FİZ.9.3.7',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: true,
    title: 'Akışkanlarda Sürat ve Basınç İlişkisi',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Bir akışkanın sürati ile basıncı arasındaki ilişkiyi farklı kesitlerde araştırır.',
    context: 'Venturi akış ölçerde boru daraldığında çeper basıncının ve suyun süratinin nasıl değişeceğini tahmin edin, sonra ölçüm göstergelerini okuyun.',
    steps: [
      'Tahmin Et: Yatay borunun daralan boğazından geçen akışkanın hızı ve boru duvarına yaptığı basınç nasıl değişir?',
      'Gözle: Darboğaz çapını küçültüp giriş hızı ve basıncını değiştirerek manometre sütunlarını ve hız okumalarını karşılaştır.',
      'Açıkla: Kesit alanı daraldıkça hız ile basınç arasındaki ters ilişkiyi süreklilik ve Bernoulli ilkeleriyle açıkla.'
    ],
    misconception: 'Borunun daralan kısmında suyun sıkıştığı için basıncın artacağı sanılır; oysa Bernoulli ilkesine göre akış hızı arttığı için statik basınç düşer.',
    boundary: 'Yatay boruda kararlı, sürtünmesiz su akışı varsayılır. Sütunlar mutlak basınç göstergesidir. Suyun buharlaşabildiği ayarlarda modelin sınırına ulaşılır.',
    legend: [
      { color: PALETTE.cyan, label: 'Akışkan ve Manometre' },
      { color: PALETTE.emerald, label: 'Akış Hızı' },
      { color: PALETTE.red, label: 'Basınç Farkı' }
    ],
    controls: [
      { id: 'd2', label: 'Darboğaz Çapı', min: 0.08, max: 0.20, step: 0.01, default: 0.11, unit: 'm' },
      { id: 'v1', label: 'Giriş Hızı', min: 0.5, max: 3.5, step: 0.25, default: 1.5, unit: 'm/s' },
      { id: 'p1kPa', label: 'Giriş Basıncı', min: 140, max: 220, step: 5, default: 165, unit: 'kPa' }
    ],
    presets: [
      { label: 'Belirgin Darboğaz', values: { d2: 0.10, v1: 1.75, p1kPa: 165 } },
      { label: 'Düz Boru', values: { d2: 0.20, v1: 1.5, p1kPa: 165 } },
      { label: 'Yüksek Hızlı Akış', values: { d2: 0.11, v1: 2.75, p1kPa: 185 } }
    ],
    probe: {
      question: 'Yatay borunun dar bölümünde suyun sürati ve boru çeperine uyguladığı basınç nasıl değişir?',
      options: ['Sürat artar, basınç azalır.', 'Sürat ve basınç artar.', 'Sürat azalır, basınç artar.', 'Sürat ve basınç değişmez.'],
      correct: 0,
      explanation: 'Su dar bölümde daha hızlı akar. Hızın arttığı bölgede çeper basıncı daha düşüktür.'
    },
    init(state) {
      state.particles = Array.from({ length: 28 }, (_, i) => ({
        x: -7.5 + (i / 28) * 15,
        lane: ((i % 5) - 2) * 0.36
      }));
    },
    update(state, dt) {
      const D1 = VENTURI_INLET_DIAMETER;
      const A1 = Math.PI * Math.pow(D1 * 0.5, 2);
      const radiusAt = (x) => {
        const t = Math.exp(-(x * x) / 4.2);
        return lerp(D1 * 0.5, state.d2 * 0.5, t);
      };
      if (!state.particles || !venturiThroat(state).valid) return;
      for (const p of state.particles) {
        const r = radiusAt(p.x);
        const A = Math.PI * r * r;
        const vLocal = state.v1 * (A1 / A);
        p.x += vLocal * 1.45 * dt;
        if (p.x > 7.5) p.x -= 15.0;
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.5, 18);
      lab.drawStudioBay({ mode: 'fluid' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const D1 = VENTURI_INLET_DIAMETER;
      const { speed: v2, pressure: P2, valid } = venturiThroat(state);
      const P1 = state.p1kPa * 1000;

      const pipeY = -1.45;
      const benchY = -3.45;
      const halfHAt = (x) => {
        const t = Math.exp(-(x * x) / 4.2);
        return lerp(1.35, 1.35 * (state.d2 / D1), t);
      };

      // Laboratory workbench and metallic support pedestals with soft contact shadows under Venturi tube
      lab.drawLabBench(benchY, -8.5, 8.5, { thickness: 0.42, ticks: true });
      ctx.save();
      [-5.6, 5.6].forEach((sx) => {
        const pTop = lab.toScreen(sx, pipeY - halfHAt(sx));
        const pBot = lab.toScreen(sx, benchY);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(pBot.x, pBot.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(pBot.x - 16, pBot.y - 6, 32, 6);
        // Pipe saddle collar
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pTop.x - 10, pTop.y - 3, 20, 6);
      });
      ctx.restore();

      // Draw Venturi pipe fluid interior, laminar streamlines, specular glass highlight & contour
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY + halfHAt(x));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      for (let i = 80; i >= 0; i--) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY - halfHAt(x));
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();

      const pPipeTop = lab.toScreen(0, pipeY + 1.35);
      const pPipeBot = lab.toScreen(0, pipeY - 1.35);
      const pipeGrad = ctx.createLinearGradient(0, pPipeTop.y, 0, pPipeBot.y);
      pipeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      pipeGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.24)');
      pipeGrad.addColorStop(1, 'rgba(2, 132, 199, 0.48)');
      ctx.fillStyle = pipeGrad;
      ctx.fill();

      // Bernoulli streamline paths colored by local velocity / throat pressure drop
      const slL = lab.toScreen(-7.5, pipeY);
      const slR = lab.toScreen(7.5, pipeY);
      const slGrad = ctx.createLinearGradient(slL.x, 0, slR.x, 0);
      const throatCol = !valid ? 'rgba(239, 68, 68, 0.72)' : 'rgba(16, 185, 129, 0.52)';
      const endCol = lab.isDark ? 'rgba(56, 189, 248, 0.32)' : 'rgba(2, 132, 199, 0.30)';
      slGrad.addColorStop(0, endCol);
      slGrad.addColorStop(0.5, throatCol);
      slGrad.addColorStop(1, endCol);
      ctx.strokeStyle = slGrad;
      ctx.lineWidth = 1.6;
      for (const lane of [-0.55, 0, 0.55]) {
        const lanePts = [];
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const x = -7.5 + (15 * i) / 60;
          const p = lab.toScreen(x, pipeY + lane * halfHAt(x));
          lanePts.push([p.x, p.y]);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        if (valid) {
          drawFlowStreamlines(ctx, lanePts, {
            t: state.t || 0,
            speed: 38 + state.v1 * 18,
            color: lane === 0 ? PALETTE.emerald : PALETTE.cyan,
            width: 1.4,
            alpha: 0.42,
            chevrons: 3
          });
        }
      }

      // Cavitation vapor bubble cue inside throat when P2 < vapor pressure
      if (!valid) {
        const thR = halfHAt(0);
        const thP = lab.toScreen(0, pipeY);
        const cavGrad = ctx.createRadialGradient(thP.x, thP.y, 4, thP.x, thP.y, thR * lab.scale * 1.6);
        cavGrad.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
        cavGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = cavGrad;
        ctx.beginPath();
        ctx.ellipse(thP.x, thP.y, thR * lab.scale * 1.8, thR * lab.scale * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
        for (let b = -3; b <= 3; b++) {
          const bp = lab.toScreen(b * 0.32, pipeY + ((b * 37) % 5 - 2) * 0.11 * thR);
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, 3.2 + (Math.abs(b) % 2) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Upper glass specular reflection curve
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const x = -7.4 + (14.8 * i) / 60;
        const p = lab.toScreen(x, pipeY + halfHAt(x) * 0.84);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Glass pipe wall outline
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY + halfHAt(x));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      for (let i = 80; i >= 0; i--) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY - halfHAt(x));
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Machined brass inlet & outlet pipe flanges with bolts
      [-7.5, 7.5].forEach((fx) => {
        const fT = lab.toScreen(fx, pipeY + 1.55);
        const fB = lab.toScreen(fx, pipeY - 1.55);
        const fGrad = ctx.createLinearGradient(0, fT.y, 0, fB.y);
        fGrad.addColorStop(0, '#fde68a');
        fGrad.addColorStop(0.5, '#d97706');
        fGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = fGrad;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(fT.x - 6, fT.y, 12, fB.y - fT.y, 3);
        ctx.fill();
        ctx.stroke();
      });

      // Animated fluid tracer particles following streamlines
      if (valid && state.particles) {
        for (const pt of state.particles) {
          const hh = halfHAt(pt.x);
          const wy = pipeY + pt.lane * hh;
          const sp = lab.toScreen(pt.x, wy);
          const speedRatio = (1.35 / hh) ** 2;
          ctx.fillStyle = speedRatio > 1.35 ? PALETTE.emerald : PALETTE.blue;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, 4 + Math.min(3, speedRatio) * 2.4, 3.0, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // The three absolute-pressure indicators use one linear zero and range.
      const pressureBase = pipeY + 1.48;
      const levelAt = pressure => pressureBase + pressure / 240000 * 4.0;
      const atmDatumY = levelAt(CONST.P_atm);
      const dLeft = lab.toScreen(-5.4, atmDatumY);
      const dRight = lab.toScreen(5.4, atmDatumY);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.40)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(dLeft.x, dLeft.y);
      ctx.lineTo(dRight.x, dRight.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      lab.queueLabel('P_atm', -5.95, atmDatumY, { color: c.textMuted, size: 10 });

      const drawManometer = (mx, pPa, tag) => {
        const topWallY = pipeY + halfHAt(mx);
        const tubeTopY = 4.2;
        const isSubAtm = pPa < CONST.P_atm;
        const freeSurfY = levelAt(pPa);
        const wTube = 0.44;

        const tl = lab.toScreen(mx - wTube / 2, tubeTopY);
        const br = lab.toScreen(mx + wTube / 2, topWallY);
        const fTop = lab.toScreen(mx - wTube / 2 + 0.03, freeSurfY);
        // Liquid column extends continuously down to the actual pipe wall junction (zero air gap!)
        const fBot = lab.toScreen(mx + wTube / 2 - 0.03, topWallY);

        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(255, 255, 255, 0.76)';
        ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

        // Volumetric liquid column with meniscus (amber tint if sub-atmospheric vacuum)
        const colGrad = ctx.createLinearGradient(fTop.x, 0, fBot.x, 0);
        if (isSubAtm) {
          colGrad.addColorStop(0, 'rgba(217, 119, 6, 0.82)');
          colGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.72)');
          colGrad.addColorStop(1, 'rgba(217, 119, 6, 0.86)');
        } else {
          colGrad.addColorStop(0, 'rgba(2, 132, 199, 0.84)');
          colGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.76)');
          colGrad.addColorStop(1, 'rgba(2, 132, 199, 0.88)');
        }
        ctx.fillStyle = colGrad;
        ctx.fillRect(fTop.x, fTop.y, fBot.x - fTop.x, fBot.y - fTop.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fTop.x, fTop.y + 1);
        ctx.lineTo(fBot.x, fTop.y + 1);
        ctx.stroke();

        // Graduated scale ticks along piezometer glass wall
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(15, 23, 42, 0.40)';
        ctx.lineWidth = 1;
        for (let k = 1; k <= 7; k++) {
          const ty = lerp(br.y, tl.y, k / 8);
          ctx.beginPath();
          ctx.moveTo(br.x - 1, ty);
          ctx.lineTo(br.x - (k % 2 === 0 ? 8 : 5), ty);
          ctx.stroke();
        }

        // Brass compression fitting collar at pipe junction
        ctx.fillStyle = '#d97706';
        ctx.fillRect(tl.x - 2, br.y - 4, (br.x - tl.x) + 4, 6);

        ctx.strokeStyle = c.glassStroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tl.x, br.y);
        ctx.moveTo(br.x, br.y);
        ctx.lineTo(br.x, tl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.stroke();

        const compact = lab.scale < 27;
        const reading = compact ? tag : `${tag}: ${fmt(pPa / 1000, 1)} kPa`;
        lab.queueLabel(reading, mx, tubeTopY + 0.42, {
          color: isSubAtm ? PALETTE.amber : PALETTE.cyan,
          size: compact ? 10 : undefined
        });
      };

      drawManometer(-4.6, P1, 'P₁');
      if (valid) drawManometer(0, P2, 'P₂');
      drawManometer(4.6, P1, 'P₃');

      // Brass pressure tap stems connecting to two analog Bourdon dial gauges (Inlet P₁ & Throat P₂)
      const g1X = -2.30;
      const g2X = 2.30;
      const gY = 2.72;
      const gR = 0.72;
      const tap1Bot = lab.toScreen(-3.1, pipeY + halfHAt(-3.1));
      const tap1Top = lab.toScreen(g1X, gY - gR);
      const tap2Bot = lab.toScreen(0.55, pipeY + halfHAt(0.55));
      const tap2Top = lab.toScreen(g2X, gY - gR);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tap1Bot.x, tap1Bot.y);
      ctx.lineTo(tap1Top.x, tap1Top.y);
      ctx.moveTo(tap2Bot.x, tap2Bot.y);
      ctx.lineTo(tap2Top.x, tap2Top.y);
      ctx.stroke();
      ctx.restore();

      lab.drawAnalogGauge(g1X, gY, gR, P1 / 1000, 240, 'P₁', 'kPa', PALETTE.cyan, false);
      if (valid) lab.drawAnalogGauge(g2X, gY, gR, P2 / 1000, 240, 'P₂', 'kPa', PALETTE.red, false);
      if (!valid) {
        lab.queueLabel('Kavitasyon sınırı: Buharlaşma', 0, 3.3, { color: PALETTE.amber });
      } else if (lab.scale < 27) {
        lab.queueLabel(`İlk kesit ${fmt(P1 / 1000, 1)} · Orta kesit ${fmt(P2 / 1000, 1)} kPa`,
          0, 4.58, { color: c.text, bold: true });
      }

      if (!lab._activeHandle) {
        state._dragVScale = 2.7 / Math.max(3.5, valid ? v2 : state.v1 * ((D1 / state.d2) ** 2));
      }
      const dragVScale = state._dragVScale || 0.5;

      lab.registerHandle(
        'throat_d2',
        0,
        pipeY - halfHAt(0),
        (_wx, wy) => {
          const halfH = Math.max(0.1, pipeY - wy);
          state.d2 = clamp(Math.round(((halfH / 1.35) * D1) * 100) / 100, 0.08, 0.20);
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.red, hint: 'Darboğaz çapı' }
      );

      if (valid) {
        const vScale = 2.7 / Math.max(3.5, v2);
        const speedArrow = { color: PALETTE.emerald, width: 2.8 };
        lab.drawVector(-6, pipeY, state.v1 * vScale, 0, { ...speedArrow, label: 'v₁' });
        lab.drawVector(-1.1, pipeY, v2 * vScale, 0, { ...speedArrow, label: 'v₂' });
        lab.drawVector(4, pipeY, state.v1 * vScale, 0, { ...speedArrow, label: 'v₃' });
        lab.registerHandle(
          'inlet_v1',
          -6 + state.v1 * vScale,
          pipeY,
          (wx) => {
            state.v1 = clamp(Math.round(((wx + 6) / dragVScale) * 4) / 4, 0.5, 3.5);
            state.syncUI?.();
          },
          { radius: 16, color: PALETTE.emerald, hint: 'Giriş hızı' }
        );
      }
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.85, 3.55, 8.2], [0, 1.47, 0]);
      addBench(vp, 7.1, 2.55, 0);
      const root = vp.simRoot;
      const yCenter = 0.83;
      const halfSpan = 3.04;
      const steel = pbrMat(vp, 'steel');
      const frame = pbrMat(vp, 'darkSteel');
      const brass = pbrMat(vp, 'brass');
      const glass = customMat(vp, {
        color: 0xb7d7ed, transparent: true, opacity: 0.21, roughness: 0.12, depthWrite: false, side: THREE.DoubleSide
      });
      const water = customMat(vp, {
        color: 0x269dbf, transparent: true, opacity: 0.41, roughness: 0.23, depthWrite: false
      });
      const meniscusMat = customMat(vp, { color: 0x087895, roughness: 0.24 });
      const mesh = (geometry, material, xyz = [0, 0, 0]) => {
        const part = new THREE.Mesh(vp.track(geometry), material);
        part.position.set(...xyz);
        part.castShadow = !material.transparent;
        part.receiveShadow = true;
        root.add(part);
        return part;
      };
      const box = (size, material, xyz) => mesh(new THREE.BoxGeometry(...size), material, xyz);
      box([6.54, 0.085, 1.54], frame, [0, 0.047, 0]);
      const rail = box([6.2, 0.034, 0.07], steel, [0, 0.106, 0.57]);
      rail.castShadow = false;
      for (const x of [-2.57, 2.57]) {
        box([0.6, 0.1, 0.84], steel, [x, 0.13, 0]);
        box([0.19, 0.45, 0.26], frame, [x, 0.38, 0]);
        const collar = mesh(new THREE.TorusGeometry(0.5, 0.045, 12, 36), brass, [x, yCenter, 0]);
        collar.rotation.y = Math.PI / 2;
      }
      for (const x of [-halfSpan, halfSpan]) {
        const fitting = mesh(new THREE.TorusGeometry(0.48, 0.064, 12, 36), brass, [x, yCenter, 0]);
        fitting.rotation.y = Math.PI / 2;
        const rim = mesh(new THREE.TorusGeometry(0.53, 0.023, 10, 32), frame, [x, yCenter, 0]);
        rim.rotation.y = Math.PI / 2;
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          const bolt = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.028, 6), steel,
            [x, yCenter + 0.52 * Math.sin(angle), 0.52 * Math.cos(angle)]);
          bolt.rotation.z = Math.PI / 2;
        }
      }
      const axial = 52;
      const radial = 32;
      const makeSurface = (material, order) => {
        const vertices = new Float32Array((axial + 1) * (radial + 1) * 3);
        const indices = [];
        for (let i = 0; i < axial; i++) {
          for (let j = 0; j < radial; j++) {
            const a = i * (radial + 1) + j;
            const b = a + radial + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geo.setIndex(indices);
        const surface = mesh(geo, material, [0, yCenter, 0]);
        surface.frustumCulled = false;
        surface.renderOrder = order;
        return surface;
      };
      const pipe = makeSurface(glass, 4);
      const fluid = makeSurface(water, 2);
      const edgeMat = vp.track(new THREE.LineBasicMaterial({
        color: 0x216b86, transparent: true, opacity: 0.65, toneMapped: false
      }));
      const sheenMat = vp.track(new THREE.LineBasicMaterial({
        color: 0xdaf7ff, transparent: true, opacity: 0.84, toneMapped: false
      }));
      const outlines = [1.26, -1.26, 0.62].map((angle, i) => {
        const geometry = vp.track(new THREE.BufferGeometry());
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((axial + 1) * 3), 3));
        const line = new THREE.Line(geometry, i === 2 ? sheenMat : edgeMat);
        line.frustumCulled = false;
        line.renderOrder = 5;
        line.position.y = yCenter;
        root.add(line);
        return { geometry, angle };
      });
      const tracks = [-2.19, 0, 2.19].map(x => {
        box([0.39, 2.49, 0.065], frame, [x + 0.045, 2.0, -0.16]);
        for (let i = 0; i <= 10; i++) {
          box([i % 5 === 0 ? 0.113 : 0.058, 0.011, 0.013], steel,
            [x + 0.182, 0.91 + 0.205 * i, -0.115]);
        }
        const tube = mesh(new THREE.CylinderGeometry(0.105, 0.105, 2.38, 22), glass, [x, 2.02, 0]);
        tube.renderOrder = 4;
        const fitting = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 18), brass, [x, 1.3, 0]);
        const column = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 20), water, [x, 1, 0]);
        column.renderOrder = 3;
        const top = mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.012, 20), meniscusMat, [x, 1, 0]);
        return { x, fitting, column, top };
      });
      const tracerGeo = vp.track(new THREE.SphereGeometry(0.038, 10, 7));
      const tracerMat = customMat(vp, { color: 0x086d92, emissive: 0x1da1c2, emissiveIntensity: 0.26 });
      const tracers = Array.from({ length: 28 }, () => {
        const dot = new THREE.Mesh(tracerGeo, tracerMat);
        root.add(dot);
        return dot;
      });
      const display = addInstrumentDisplay(vp, root, [0, 3.52, -0.3], 3.29, 0.74);
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { pipe, fluid, outlines, tracks, tracers, display, axial, radial, yCenter, halfSpan, lastDiameter: null };
    },
    update3D(_vp, ctx, state) {
      if (!ctx?.pipe) return;
      const throat = venturiThroat(state);
      const inputPressure = state.p1kPa * 1000;
      const ratio = state.d2 / VENTURI_INLET_DIAMETER;
      const radiusAt = x => 0.47 * lerp(1, ratio, Math.exp(-(x * x) / 4.2));
      const { yCenter, halfSpan, axial, radial } = ctx;
      if (ctx.lastDiameter !== state.d2) {
        for (const [surface, clearance] of [[ctx.pipe, 0], [ctx.fluid, 0.018]]) {
          const xyz = surface.geometry.attributes.position;
          for (let i = 0; i <= axial; i++) {
            const fraction = i / axial;
            const radius = radiusAt(15 * fraction - 7.5) - clearance;
            for (let j = 0; j <= radial; j++) {
              const theta = j * Math.PI * 2 / radial;
              xyz.setXYZ(i * (radial + 1) + j, (2 * fraction - 1) * halfSpan,
                Math.sin(theta) * radius, Math.cos(theta) * radius);
            }
          }
          xyz.needsUpdate = true;
          surface.geometry.computeVertexNormals();
        }
        for (const { geometry, angle } of ctx.outlines) {
          const xyz = geometry.attributes.position;
          for (let i = 0; i <= axial; i++) {
            const fraction = i / axial;
            const radius = radiusAt(15 * fraction - 7.5) + 0.004;
            xyz.setXYZ(i, (2 * fraction - 1) * halfSpan, Math.sin(angle) * radius, Math.cos(angle) * radius);
          }
          xyz.needsUpdate = true;
        }
        ctx.lastDiameter = state.d2;
      }

      ctx.tracks.forEach(({ x, column, fitting, top }, i) => {
        const tapY = yCenter + radiusAt(x / halfSpan * 7.5);
        const lineStart = 1.32;
        fitting.scale.y = Math.max(0.075, lineStart - tapY + 0.075);
        fitting.position.y = (tapY + lineStart) / 2;
        const pressure = i === 1 ? throat.pressure : inputPressure;
        const level = lineStart + pressure / 240000 * 1.83;
        column.visible = top.visible = i !== 1 || throat.valid;
        column.scale.y = Math.max(0.01, level - lineStart);
        column.position.y = (level + lineStart) / 2;
        top.position.y = level;
      });
      ctx.fluid.material.color.setHex(throat.valid ? 0x269dbf : 0xd97706);

      ctx.tracers.forEach((dot, i) => {
        const p = state.particles?.[i];
        dot.visible = throat.valid && Boolean(p);
        if (!dot.visible) return;
        const radius = radiusAt(p.x);
        dot.position.set(p.x / 7.5 * halfSpan, yCenter + p.lane * radius * 0.81, ((i % 3) - 1) * radius * 0.29);
      });
      const pressures = throat.valid
        ? `P₁ ${fmt(inputPressure / 1000, 1)}  ·  P₂ ${fmt(throat.pressure / 1000, 1)} kPa`
        : `P₁ ${fmt(inputPressure / 1000, 1)} kPa  ·  Kavitasyon sınırı`;
      const sizes = `D₂ ${fmt(state.d2, 2)} m   ·   v₁ ${fmt(state.v1, 2)} m/s`;
      ctx.display.paint(`${pressures}|${sizes}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#ddf6ff';
        g.font = '600 27px system-ui';
        g.fillText(pressures, 256, 44);
        g.fillStyle = '#90c4e3';
        g.font = '500 24px system-ui';
        g.fillText(sizes, 256, 85);
      });
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const D1 = VENTURI_INLET_DIAMETER;
      const { speed: v2, pressure: P2, valid } = venturiThroat(state);
      const P1 = state.p1kPa * 1000;
      const dP = (P1 - P2) / 1000;
      const Q = Math.PI * (D1 * 0.5) ** 2 * state.v1 * 1000; // L/s

      return {
        metrics: [
          { label: 'Darboğaz Hızı', value: valid ? fmt(v2, 2) : '—', unit: valid ? 'm/s' : '' },
          { label: 'Darboğaz Basıncı', value: valid ? fmt(P2 / 1000, 2) : 'Kavitasyon sınırı', unit: valid ? 'kPa' : '' },
          { label: 'Basınç Düşüşü', value: valid ? fmt(dP, 2) : '—', unit: valid ? 'kPa' : '' },
          { label: 'Hacimsel Debi', value: fmt(Q, 1), unit: 'L/s' }
        ],
        headers: ['D₂ (m)', 'v₁ (m/s)', 'v₂ (m/s)', 'P₁ (kPa)', 'P₂ (kPa)', 'ΔP (kPa)'],
        row: [fmt(state.d2, 2), fmt(state.v1, 2), valid ? fmt(v2, 2) : '—', fmt(state.p1kPa, 1), valid ? fmt(P2 / 1000, 2) : '—', valid ? fmt(dP, 2) : '—'],
        plot: {
          title: 'Darboğaz Basıncı – Boru Çapı',
          xLabel: 'Darboğaz Çapı (m)',
          yLabel: 'P₂ (kPa)',
          xMin: 0.08,
          xMax: 0.20,
          yMin: 0,
          yMax: state.p1kPa + 10,
          color: PALETTE.red,
          curveFn: (dVal) => {
            const result = venturiThroat(state, dVal);
            return result.valid ? result.pressure / 1000 : NaN;
          },
          point: valid ? { x: state.d2, y: P2 / 1000 } : null
        }
      };
    }
  }
];
