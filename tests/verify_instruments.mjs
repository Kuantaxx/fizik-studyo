import assert from 'node:assert/strict';
import { ALL_SIMS } from '../src/sims/index.js';
import { TimelineRecorder, PhotogateSystem, computeEnergyBreakdown } from '../src/core/sim_enhancements.js';

function init(sim) {
  const state = { t: 0, syncUI() {}, activeScreen: sim.screens?.[0]?.id };
  for (const c of sim.controls) state[c.id] = c.default;
  sim.init?.(state);
  return state;
}
const get = code => ALL_SIMS.find(sim => sim.code === 'FİZ.' + code);

for (const sim of ALL_SIMS) {
  const state = init(sim);
  const timeline = new TimelineRecorder();
  timeline.reset(state);
  function advance() {
    for (let i = 0; i < 60 && !state.finished; ++i) {
      state.t += 1/60;
      sim.update?.(state, 1/60);
      timeline.capture(state);
    }
    const { row, metrics } = sim.measure(state);
    return structuredClone({ row, metrics });
  }
  const first = advance();
  timeline.capture(state, [], 0, true);
  const index = timeline.cursor;
  const second = advance();
  timeline.seek(index, state);
  const { row, metrics } = sim.measure(state);
  assert.deepEqual({ row, metrics }, first, sim.code + ' geri yükleme');
  assert.deepEqual(advance(), second, sim.code + ' yeniden oynatma');
}

const sim = get('9.1.1');
const state = init(sim);
const recorder = new TimelineRecorder();
state.worldIdx = 0; state.stringLen = 30;
sim.onControlChange(state, 'stringLen');
state.worldIdx = 3; state.tempC = 80;
sim.onControlChange(state, 'tempC');
recorder.reset(state);
state.solvedWorlds.add('sanat');
recorder.seek(0, state);
assert.deepEqual(state.solvedWorlds, new Set(['muzik', 'kimya']));
state.solvedWorlds.clear();
recorder.seek(0, state);
assert.equal(state.solvedWorlds.size, 2);

function energy(code) {
  const model = get(code);
  const s = init(model);
  return computeEnergyBreakdown(model, s, model.measure(s).metrics);
}
for (const code of ['9.2.4','11.2.5','10.2.3','10.2.5']) assert.equal(energy(code).available, false, code);
assert.equal(energy('9.4.3').eHeat, 240000);
assert.equal(energy('10.2.2').total, 0);
assert.ok(energy('12.2.3').eSpring > 0);
assert.ok(Math.abs(energy('10.2.4').total - 125.6) < 0.1);

// Accumulate power over each interval, including mid-run voltage changes.
for (const code of ['10.3.2','10.3.3']) {
  const model = get(code);
  const s = init(model);
  s.V = 12;
  s.R = 6;
  model.update(s, 0.5);
  s.V = 6;
  model.update(s, 1);
  const result = computeEnergyBreakdown(model, s, model.measure(s).metrics);
  assert.equal(result.eElec, 18);
  assert.equal(result.eHeat, 0);
}

for (const [code, endX] of [['10.1.1', 12], ['10.1.2', 3.25], ['11.1.3', 18]]) {
  const model = get(code);
  const s = init(model);
  const gates = new PhotogateSystem();
  gates.active = true;
  gates.moveGate('photogate_A', endX / 4);
  gates.moveGate('photogate_B', endX * 3 / 4);
  gates.step(model, s);
  for (let i = 0; i < 60; ++i) {
    s.t += 1/60;
    model.update(s, 1/60);
    gates.step(model, s, 1/60);
  }
  assert.ok(Math.abs(model.photogateX(s) - endX) < 1e-8, code);
  assert.ok(gates.lastSpeed > 0, code);
  if (code === '10.1.1') {
    assert.ok(Math.abs(gates.crossA - 0.25) < 1e-8);
    assert.ok(Math.abs(gates.crossB - 0.75) < 1e-8);
    assert.ok(Math.abs(gates.lastSpeed - 12) < 1e-8);
  }
  gates.moveGate('photogate_A', 4);
  for (const key of ['crossA','crossB','lastSpeed','lastDeltaT']) assert.equal(gates[key], null);
}
console.log('Timeline replay, learning progress, energy units and photogate checks passed.');
