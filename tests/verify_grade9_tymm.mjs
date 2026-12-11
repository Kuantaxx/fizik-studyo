import assert from 'node:assert/strict';
import { GRADE9_SIMS } from '../src/sims/grade9/index.js';
import { barometerTube } from '../src/sims/grade9/fluids.js';

const byCode = new Map(GRADE9_SIMS.map(sim => [sim.code, sim]));
const primarySims = GRADE9_SIMS.filter(sim => !sim.supplementary);
const supplementarySims = GRADE9_SIMS.filter(sim => sim.supplementary);
const expected = [4, 7, 7, 6].flatMap((count, unit) =>
  Array.from({ length: count }, (_, index) => `FİZ.9.${unit + 1}.${index + 1}`));
const expectedSupplementary = [
  'FİZ.9.1.1-yontem',
  'FİZ.9.3.2-uboru',
  'FİZ.9.3.4-manometre',
  'FİZ.9.3.5-tasirma',
  'FİZ.9.3.7-kanat',
  'FİZ.9.4.4-buzsu'
];
assert.equal(byCode.size, GRADE9_SIMS.length);
assert.deepEqual(primarySims.map(sim => sim.code).sort(), expected);
assert.equal(primarySims.length, expected.length);
assert.deepEqual(supplementarySims.map(sim => sim.code).sort(), expectedSupplementary);
assert.equal(GRADE9_SIMS.length, expected.length + expectedSupplementary.length);

function experiment(code, values = {}) {
  const sim = byCode.get(`FİZ.9.${code}`);
  const state = Object.assign({ t: 0 }, Object.fromEntries(sim.controls.map(c => [c.id, c.default])), values);
  sim.init?.(state);
  return { sim, state, measure: () => sim.measure(state) };
}

const resultant = experiment('2.4', { magA: 6, angA: 0, magB: 6, angB: 180 }).measure();
assert.equal(resultant.metrics[0].value, '0.00');
assert.equal(resultant.metrics[1].value, '—');
assert.equal(resultant.metrics[1].unit, '');

const motion = experiment('2.6', { radius: 6, duration: 10, motionMode: 'auto' });
assert.equal(motion.measure().metrics[2].value, '—');
assert.equal(motion.measure().metrics[4].value, '3.77');
motion.sim.update(motion.state, 10);
assert.deepEqual(motion.measure().metrics.map(item => item.value), ['37.70', '0.00', '3.77', '0.00', '3.77']);
assert.equal(motion.measure().plot, undefined);
assert.equal(experiment('2.7').measure().plot, undefined);

for (const fluidRho of [1000, 13600]) {
  const vertical = barometerTube({ altitude: 0, tiltDeg: 0, fluidRho });
  const tilted = barometerTube({ altitude: 0, tiltDeg: 45, fluidRho });
  assert.equal(vertical.height, tilted.height);
  assert.ok(tilted.length > vertical.length && tilted.length < tilted.tubeLength);
  assert.equal(experiment('3.4', { fluidRho }).measure().metrics[1].unit, fluidRho === 1000 ? 'm' : 'cm');
}

const buoyancy = experiment('3.5');
assert.equal(buoyancy.state.settleU, 1);
buoyancy.sim.onControlChange(buoyancy.state, 'replay');
assert.equal(buoyancy.state.settleU, 0);
buoyancy.sim.update(buoyancy.state, 1);
assert.equal(buoyancy.state.settleU, 1);
assert.equal(buoyancy.state.finished, true);

const inValidFlow = experiment('3.7', { d2: 0.08, v1: 3.5, p1kPa: 140 });
const startingTracer = inValidFlow.state.particles[0].x;
inValidFlow.sim.update(inValidFlow.state, 0.1);
assert.equal(inValidFlow.state.particles[0].x, startingTracer);
assert.equal(inValidFlow.measure().plot.point, null);
const straightPipe = experiment('3.7', { d2: 0.20 }).measure();
assert.equal(straightPipe.metrics[2].value, '0.00');

for (const [scale, reading] of [['°C', '20.0'], ['K', '293.1'], ['°F', '68.0']]) {
  const { metrics, plot } = experiment('4.2', { timeS: 0, tempScale: scale }).measure();
  assert.equal(metrics[0].unit, scale);
  assert.equal(metrics[0].value, reading);
  assert.equal(plot.curveFn(plot.point.x), plot.point.y);
}

const melting = experiment('4.3', { mass: 1.5, qKJ: 400 }).measure();
assert.equal(melting.metrics[0].value, '0.0');
assert.deepEqual(melting.metrics.slice(-2).map(item => item.value), ['501.0', '156.0']);

console.log('Grade 9 TYMM inventory, vector zero, circular motion, barometry, buoyancy, Venturi and thermal regression checks passed.');
