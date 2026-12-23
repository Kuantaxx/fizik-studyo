import { CONST, clamp } from './math.js';

// Exact thermal constants for ice-water calorimeter (kJ, kg, °C)
const C_WATER = CONST.c_water / 1000;   // kJ/(kg·K)
const C_ICE = 2.10;     // kJ/(kg·K)
const L_FUSION = 334.0; // kJ/kg

/**
 * Exact 4-regime ice-water thermodynamic equilibrium solver
 */
export function solveIceWaterEquilibrium(mWater, tWater, mIce, tIce) {
  const qWaterCool = mWater * C_WATER * Math.max(0, tWater);
  const qIceWarm = mIce * C_ICE * Math.max(0, -tIce);
  const qIceMeltAll = mIce * L_FUSION;
  const qWaterFreezeAll = mWater * L_FUSION;
  const mTotal = mWater + mIce;

  if (qWaterCool >= qIceWarm + qIceMeltAll) {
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
  if (qIceWarm >= qWaterCool + qWaterFreezeAll) {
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

// The 10 s display is schematic. The same heat leaves the original water
// and enters the original ice at every step. Each sample stays at zero
// during its phase change, including when part of the water freezes.
export const MIX_SECONDS = 10;
export function evalIceWaterAtTime(st, time) {
  const {mWater, tWater, mIce, tIce} = st;
  const eq = solveIceWaterEquilibrium(mWater, tWater, mIce, tIce);
  const u = clamp(time / MIX_SECONDS, 0, 1);
  const heat = eq.qExchanged * (1 - (1 - u) ** 2);
  const fromWater = heat - mWater * C_WATER * tWater;
  const intoIce = heat + mIce * C_ICE * tIce;
  const frozen = clamp(fromWater / L_FUSION, 0, mWater);
  const melted = clamp(intoIce / L_FUSION, 0, mIce);
  const mIceCurr = u === 1 ? eq.mIceFinal : mIce - melted + frozen;
  const tWaterCurr = u === 1 ? eq.tEq : fromWater < 0
    ? -fromWater / (mWater * C_WATER)
    : Math.min(0, L_FUSION - fromWater / mWater) / C_ICE;
  const tIceCurr = u === 1 ? eq.tEq : intoIce < 0
    ? intoIce / (mIce * C_ICE)
    : Math.max(0, intoIce / mIce - L_FUSION) / C_WATER;
  return {eq, heat, mIceCurr, mWaterCurr: mWater + mIce - mIceCurr, tWaterCurr, tIceCurr};
}
