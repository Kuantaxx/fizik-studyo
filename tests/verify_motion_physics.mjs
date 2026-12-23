import assert from 'node:assert/strict';
import { CONST, overflowBalance } from '../src/core/math.js';
import { GRADE11_CIRCULAR_EXTRA } from '../src/sims/grade11/circular_motion.js';
import { G12_EXPANSION_SIMS } from '../src/sims/curriculum_expansion_part2.js';
import { waterRocketFrame } from '../src/sims/grade12/enrichment_tymm_extra.js';

const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-7, value + ' ≠ ' + expected);
const turn = GRADE11_CIRCULAR_EXTRA.find(s => s.code.endsWith('10-yatay'));
for (const steps of [1, 30, 60, 120]) {
  const st = {v: 5, r: 30, mu: .4};
  turn.init(st);
  turn.update(st, 1);
  near(st.travel, 5);
  near(Math.hypot(st.carX, st.carY), st.r);
  const {carX, carY} = st;
  st.v = 13;
  turn.onControlChange(st, 'v');
  for (let i = 0; i < steps; i++) turn.update(st, 1 / steps);
  const a = .78 * st.mu * CONST.g;
  assert.ok(st.skidding);
  near(Math.hypot(st.vx, st.vy), 13 - a);
  near(Math.hypot(st.carX - carX, st.carY - carY), 13 - a / 2);
  near(st.travel, 18 - a / 2);
  turn.update(st, 10);
  near(st.travel, 5 + 13 ** 2 / (2 * a));
  near(Math.hypot(st.vx, st.vy), 0);
  assert.ok(st.finished);
}

const compton = G12_EXPANSION_SIMS.find(s => s.code.endsWith('compton'));
for (const thetaDeg of [15, 90, 180]) for (const lambda0Pm of [20, 50, 120]) {
  const q = compton.quantumCalc({thetaDeg, lambda0Pm});
  assert.ok(q.recoilBeta > 0 && q.recoilBeta < 1);
  near(q.E1keV + 511 * (1 / Math.sqrt(1 - q.recoilBeta ** 2) - 1), q.E0keV);
}

for (const inputs of [[3.5,.35,12,110], [1.5,.75,8,220], [6,.5,22,160], [0,.5,8,110]]) {
  const at = t => waterRocketFrame(...inputs, t);
  const {mWater, mRem, burnS, hBurn, hMax, terminal, vBurnout} = at(0).result;
  near(at(0).water, mWater);
  near(at(0).height, 0);
  near(at(burnS).height, hBurn);
  near(at(burnS).water, mRem);
  assert.ok(!at(burnS).burning);
  const peak = burnS + terminal / CONST.g * Math.atan(vBurnout / terminal);
  near(at(peak).height, hMax);
  const landing = peak + terminal / CONST.g * Math.acosh(Math.exp(hMax * CONST.g / terminal ** 2));
  for (const delay of [.1, .46, 5, 60, 600]) {
    const landed = at(landing + delay);
    near(landed.height, 0);
    near(landed.water, mRem);
    assert.equal(landed.burning, false);
  }
  let previous = mWater;
  for (let i = 0; i <= 180; i++) {
    const {water, height} = at(i / 180 * landing);
    assert.ok(height >= 0 && height <= hMax + 1e-8);
    assert.ok(water >= 0 && water <= previous + 1e-8);
    previous = water;
  }
}
console.log('Turn, skid, Compton recoil and water rocket trajectory checks passed.');

// Exercise both sides of the interpolation breakpoint and exact end of travel.
for (const volL of [.5, 1.2, 2.3, 3]) for (const rhoObj of [300, 600, 1100, 1200, 2600]) {
  const state = {mode:'tethered', volL, rhoObj, rhoFluid:1200};
  for (const dropProg of [.28, .582399999, .5824, .582400001, .999999999, 1]) {
    const q = overflowBalance({...state, dropProg});
    assert.ok(Number.isFinite(q.objY) && Number.isFinite(q.contactFrac));
    if (dropProg === 1) {
      near(q.objY, q.targetObjY);
      near(q.curGOut + q.curDG1, q.gObj);
      near(q.curSubFrac, 1);
    }
  }
}
console.log('Overflow vessel: terminal position, displaced water and balance readings passed.');
