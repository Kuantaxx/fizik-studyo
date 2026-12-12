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
  'FİZ.9.2.4-destek',
  'FİZ.9.2.4-zengin',
  'FİZ.9.2.6-zengin',
  'FİZ.9.3.2-uboru',
  'FİZ.9.3.4-manometre',
  'FİZ.9.3.5-destek',
  'FİZ.9.3.5-tasirma',
  'FİZ.9.3.5-zengin',
  'FİZ.9.3.7-destek',
  'FİZ.9.3.7-kanat',
  'FİZ.9.3.7-zengin',
  'FİZ.9.4.2-zengin',
  'FİZ.9.4.4-buzsu',
  'FİZ.9.4.5-zengin',
  'FİZ.9.4.6-zengin'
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

for (const [hypothesis, value, result] of [
  ['angle', 18, /açı değişti, periyot aynı kaldı/],
  ['length', 1.5, /periyot arttı/],
  ['mass', 1.4, /Kütle değişti, ölçülen periyot aynı kaldı/]
]) {
  const { sim, state, measure } = experiment('1.1-yontem', { hypothesis });
  sim.update(state, 3);
  assert.equal(state.comparison, null);
  state[hypothesis] = value;
  sim.onControlChange(state, hypothesis);
  sim.update(state, 0.5);
  assert.equal(state.comparison, null);
  sim.update(state, 3);
  assert.match(measure().metrics.at(-1).value, result);
  state.resolution = 0.001;
  sim.onControlChange(state, 'resolution');
  assert.equal(state.comparison, null);
  assert.equal(state.referenceTrial, null);
}

const angleTrial = experiment('1.1-yontem', { hypothesis: 'angle' });
for (const [name, value] of [['mass', 1.4], ['length', 1.5]]) {
  angleTrial.state[name] = value;
  angleTrial.sim.onControlChange(angleTrial.state, name);
}
assert.equal(angleTrial.state.referenceTrial, null);
angleTrial.sim.update(angleTrial.state, 6);
assert.equal(angleTrial.state.comparison, null);
Object.assign(angleTrial.state, { mass: 1.2, angle: 15 });
angleTrial.sim.onControlChange(angleTrial.state, 'preset');
angleTrial.sim.update(angleTrial.state, 3);
assert.equal(angleTrial.state.comparison, null);

const fish = experiment('3.5-zengin', { model: 'fish', depth: 20, waterRho: 1000, ballast: 0 });
assert.ok(Number(fish.measure().metrics[2].value) < 0);
assert.equal(fish.measure().metrics.at(-1).value, 'Bu derinlikte mümkün değil');
fish.state.depth = 2;
assert.equal(fish.measure().metrics.at(-1).value, '≈ %22.2');
const submarine = experiment('3.5-zengin', { model: 'sub', depth: 20, waterRho: 1000 });
assert.equal(submarine.measure().metrics.at(-1).value, '≈ %42.9');

const resultant = experiment('2.4', { magA: 6, angA: 0, magB: 6, angB: 180 }).measure();
assert.equal(resultant.metrics[0].value, '0.00');
assert.equal(resultant.metrics[1].value, '—');
assert.equal(resultant.metrics[1].unit, '');

const motion = experiment('2.6', { radius: 6, duration: 10, motionMode: 'auto' });
assert.equal(motion.measure().metrics[2].value, '—');
assert.equal(motion.measure().metrics[4].value, '3.77');
motion.sim.update(motion.state, 10);
assert.deepEqual(motion.measure().metrics.map(item => item.value), ['37.70', '0.00', '3.77', '0.00', '3.77']);
const motionPlot = motion.measure().plot;
assert.ok(motionPlot && typeof motionPlot.curveFn === 'function' && typeof motionPlot.secondaryFn === 'function');
assert.ok(Math.abs(motionPlot.curveFn(360) - 2 * Math.PI * 6) < 1e-6);
assert.ok(Math.abs(motionPlot.secondaryFn(360)) < 1e-6);
const typesPlot = experiment('2.7').measure().plot;
assert.ok(typesPlot && typeof typesPlot.curveFn === 'function' && typesPlot.secondaryFn(0) === 1);

for (const fluidRho of [1000, 13600]) {
  const vertical = barometerTube({ altitude: 0, tiltDeg: 0, fluidRho });
  const tilted = barometerTube({ altitude: 0, tiltDeg: 45, fluidRho });
  assert.equal(vertical.height, tilted.height);
  assert.ok(tilted.length > vertical.length && tilted.length < tilted.tubeLength);
  assert.equal(experiment('3.4', { fluidRho }).measure().metrics[1].unit, fluidRho === 1000 ? 'm' : 'cm');
}

const buoyancy = experiment('3.5');
assert.equal(buoyancy.state.placement, 'bench');
assert.equal(buoyancy.state.settleU, 0);
assert.equal(buoyancy.state.finished, false);
buoyancy.sim.update(buoyancy.state, 1);
assert.equal(buoyancy.state.placement, 'tank');
assert.equal(buoyancy.state.settleU, 1);
assert.equal(buoyancy.state.finished, true);
buoyancy.sim.onControlChange(buoyancy.state, 'replay');
assert.equal(buoyancy.state.placement, 'bench');
assert.equal(buoyancy.state.settleU, 0);
assert.equal(buoyancy.state.maxSubL, 0);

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
