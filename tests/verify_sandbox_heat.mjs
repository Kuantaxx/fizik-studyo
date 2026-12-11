import assert from 'node:assert/strict';
import {
  configureHeat, createHeatState, HEAT_EXPERIMENTS, HEAT_STATE_KEYS,
  heatControls, heatOptions, heatReadouts, readHeat,
} from '../src/core/sandbox_heat.js';
import { validateWorkshopFile } from '../src/core/sandbox_save.js';

function close(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
}
const setup = mode => configureHeat(createHeatState(), mode);
const waterC = 4184;
const fusion = 334000;
const vap = 2256000;

const boiler = setup('heating');
const first = readHeat(boiler, 0);
close(first.waterTemp, boiler.tempA);
close(first.energy, 0);
const heatTime = boiler.massA * waterC * (100 - boiler.tempA) / boiler.power;
const halfHeating = readHeat(boiler, heatTime / 2);
close(halfHeating.waterTemp, (100 + boiler.tempA) / 2);
close(halfHeating.waterMass, boiler.massA);
const vaporizing = readHeat(boiler, heatTime + 0.05 * vap / boiler.power);
close(vaporizing.waterTemp, 100);
close(vaporizing.vapor, 0.05);
close(vaporizing.waterMass + vaporizing.vapor, boiler.massA);
assert.ok(vaporizing.boiling);
const stopped = readHeat(boiler, 1e6);
close(stopped.waterMass, boiler.massA * 0.1);
close(stopped.transfer, 0);
assert.equal(stopped.boiling, false);

const calorimeter = setup('exchange');
for (const [material, metalC] of [['aluminum', 900], ['iron', 450], ['copper', 387]]) {
  calorimeter.material = material;
  const {waterTemp, metalTemp, equilibrium, energy} = readHeat(calorimeter, 9);
  close(energy + calorimeter.massB * metalC * (metalTemp - calorimeter.tempB), 0);
  assert.ok(waterTemp > calorimeter.tempA && waterTemp < equilibrium);
  assert.ok(metalTemp < calorimeter.tempB && metalTemp > equilibrium);
  close(readHeat(calorimeter, 1000000).waterTemp, equilibrium);
}
const colderMetal = {...calorimeter, tempA: 85, tempB: 12};
assert.ok(readHeat(colderMetal, 9).energy < 0);
close(readHeat({...calorimeter, tempB: calorimeter.tempA}, 500).energy, 0);

const ice = setup('ice');
for (const vessel of [ice, {...ice, tempA: 8, massB: 0.45}]) {
  const initialEnergy = vessel.massA * waterC * vessel.tempA;
  let last = readHeat(vessel, 0);
  for (const time of [1, 10, 200, 600, 1000000]) {
    const now = readHeat(vessel, time);
    assert.ok(now.waterTemp <= last.waterTemp && now.waterTemp >= 0);
    assert.ok(now.ice <= last.ice && now.ice >= 0);
    close(now.waterMass + now.ice, vessel.massA + vessel.massB);
    close(waterC * now.waterMass * now.waterTemp + now.energy, initialEnergy);
    last = now;
  }
  if (initialEnergy > vessel.massB * fusion) {
    close(last.ice, 0);
    close(last.waterTemp, last.equilibrium);
  } else {
    assert.ok(last.ice > 0);
    close(last.ice, vessel.massB - initialEnergy / fusion, 1e-6);
    close(last.waterTemp, 0, 1e-6);
  }
}
const iceNow = readHeat(ice, 12);
const iceAfter = readHeat(ice, 12.001);
close((iceAfter.energy - iceNow.energy) / 0.001, iceNow.transfer, 0.06);

const cooler = setup('cooling');
const tau = cooler.massA * waterC / cooler.conductance;
const afterTau = readHeat(cooler, tau);
close(afterTau.waterTemp - cooler.tempB, (cooler.tempA - cooler.tempB) / Math.E);
close(afterTau.energy, (cooler.tempA - afterTau.waterTemp) * waterC * cooler.massA);
close(readHeat(cooler, 1e6).waterTemp, cooler.tempB);
close(readHeat({...cooler, tempA: 45, tempB: 45}, 1e6).energy, 0);

const keys = {
  heat: HEAT_STATE_KEYS,
  fluids: ['nextId', 'blocks', 'selectedId', 'fluidKey', 'fluidMass', 'fluidTemp', 'probeDepth', 'thermal'],
};
for (const [mode] of HEAT_EXPERIMENTS) {
  const state = setup(mode);
  const doc = { version: 1, tab: 'heat', setup: state, preset: mode };
  assert.equal(validateWorkshopFile(doc, keys).setup.mode, mode);
  assert.equal(heatReadouts(state)[0].unit, '°C');
  for (const control of heatControls(state)) {
    assert.ok(state[control.key] >= control.min && state[control.key] <= control.max);
  }
  assert.equal(Boolean(heatOptions(state)), mode === 'exchange');
}
assert.throws(() => validateWorkshopFile({version:1,tab:'heat',setup:{...ice, tempB: 12}},keys), /geçerli/);
assert.throws(() => validateWorkshopFile({version:1,tab:'heat',setup:{...cooler, mode: 'amount'}},keys), /geçerli/);
const fluids = {nextId: 1, blocks: [], selectedId: null, fluidKey: 'mercury', fluidTemp: 25, fluidMass: 10};
assert.equal(validateWorkshopFile({version:1,tab:'fluids',setup:fluids}, keys).setup.fluidMass, 10);
const pressure = {...fluids, fluidMass: 175, probeDepth: 0.25, thermal: false};
assert.deepEqual(validateWorkshopFile({version:1,tab:'fluids',setup:pressure}, keys).setup, pressure);
console.log('Heat balances, phase changes, exponential cooling and workshop file validation passed.');
