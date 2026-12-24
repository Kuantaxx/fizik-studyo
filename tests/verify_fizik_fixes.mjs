import { bridgeBands } from '../src/core/resistor_bands.js';
import assert from 'node:assert/strict';
import { ALL_SIMS, resolveEnvPresetMatches } from '../src/sims/index.js';
import { buildPhysicsSolution } from '../src/core/formula_and_sweep.js';
import { createSocraticMissionsController, generateYksQuestionsForSim } from '../src/core/socratic_missions.js';

function setup(code, overrides = {}) {
  const sim = ALL_SIMS.find(item => item.code === 'FİZ.' + code);
  const state = { t: 0, activeScreen: sim.screens?.[0]?.id, syncUI() {} };
  for (const c of sim.controls) state[c.id] = c.default;
  Object.assign(state, overrides);
  sim.init(state);
  const measure = () => sim.measure(state);
  const solution = () => buildPhysicsSolution(sim, state, measure());
  const math = () => solution().steps.map(step => step.math).join(' ');
  function advance(steps) {
    for (let i = 0; i < steps && !state.finished; i++) {
      state.t += 1 / 60;
      sim.update(state, 1 / 60);
    }
  }
  return { sim, state, measure, solution, math, advance };
}

// F01, F06 — verify both ordinary and environment presets against native range steps.
function checkGrid(control, value, label) {
  if (control.type === 'select') {
    assert.ok(control.options.some(option => option.value === value), label);
    return;
  }
  assert.ok(value >= control.min && value <= control.max, label);
  const ticks = (value - control.min) / control.step;
  assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-8, label);
}

for (const sim of ALL_SIMS) {
  for (const preset of sim.presets ?? []) {
    for (const [key, value] of Object.entries(preset.values ?? {})) {
      checkGrid(sim.controls.find(c => c.id === key), value, sim.code + ' ' + preset.label);
    }
  }
  for (const screen of sim.screens ?? [{}]) {
    const { state } = setup(sim.code.slice(4), { activeScreen: screen.id });
    for (const { ctrl, options } of resolveEnvPresetMatches(sim, state)) {
      assert.equal(new Set(options.map(o => o.value)).size, options.length, sim.code);
      for (const o of options) checkGrid(ctrl, o.value, sim.code + ' ' + o.label);
    }
    const questions = generateYksQuestionsForSim(sim, state);
    // F07 — every comparison must be reproducible on the selected screen.
    for (const question of questions.filter(q => q.id.startsWith('dyn_'))) {
      const c = sim.controls.find(c => question.id === 'dyn_' + sim.code + '_' + c.id);
      assert.ok(!c.screen || screen.id === 'combined' || c.screen === screen.id, question.id);
      assert.ok(c.visibleWhen?.(state) ?? true, question.id);
    }
    if (sim.code === 'FİZ.12.1.3' && screen.id === 'advanced') {
      assert.deepEqual(questions.filter(q => q.id.startsWith('dyn_')).map(q => q.id).sort(),
        ['dyn_FİZ.12.1.3_contactMs', 'dyn_FİZ.12.1.3_e']);
    }
  }
}

function environment(code, overrides) {
  const { sim, state } = setup(code, overrides);
  return resolveEnvPresetMatches(sim, state)[0].options.map(o => o.value);
}
assert.deepEqual(environment('11.3.5'), [1, 1.33, 1.52]);
assert.deepEqual(environment('11.3.8', { activeScreen: 'prisms' }), [1.33, 1.52]);
assert.deepEqual(environment('9.3.5-tasirma'), [1000, 800]);
assert.deepEqual(environment('9.3.5'), [1000, 800, 790]);
assert.deepEqual(environment('11.1.3-egik'), [10, 9.81, 1.62, 3.72, 24.79]);

// F02 — each law has its own apparatus and instantaneous motion.
{
  const first = setup('11.1.4', { lawMode: 'first', v0: 4, muK: 0.25 });
  first.advance(60);
  assert.match(first.math(), /1\.5 m\/s/);
  assert.match(first.math(), /-2\.5 m\/s²/);
  first.advance(60);
  assert.match(first.math(), /a = 0 m\/s²/);
  assert.match(setup('11.1.4').math(), /19\.23 N/);
  const third = setup('11.1.4', { lawMode: 'third' });
  assert.match(third.math(), /6\.25 m\/s².*10 m\/s²/);
  assert.doesNotMatch(third.math(), /19\.23 N/);
}

// F03 — the app clock continues after a height change. The fall restarts.
for (const code of ['11.1.1', '11.1.2']) {
  const run = setup(code);
  run.advance(60);
  assert.match(run.math(), /v = 10 m\/s/);
  run.state.H = 40;
  run.sim.onControlChange(run.state, 'H', false);
  assert.match(run.math(), /v = 0 m\/s/);
  run.advance(30);
  assert.match(run.math(), /v = 5 m\/s/);
}

// F04 — the floating hull, submerged bladder and bottom reaction are distinct cases.
{
  const sub = setup('9.3.5-zengin', { ballast: 0 });
  assert.match(sub.math(), /10\.25 kN/);
  sub.advance(600);
  assert.equal(sub.measure().row[4], '8.19');
  assert.match(sub.math(), /8\.19 kN/);
  const bottom = setup('9.3.5-zengin', { ballast: 100, depth: 30 });
  assert.match(bottom.math(), /N = G − F_k.*= 0 m\/s²/);
  const fish = setup('9.3.5-zengin', { model: 'fish' });
  fish.advance(90);
  assert.ok(fish.math().includes(Number(fish.measure().row[4]) + ' kN'));
}

// F05 — no hidden world or mission variables on unrelated screens.
assert.match(setup('9.1.1').math(), /184 Hz/);
assert.match(setup('9.1.1', { worldIdx: 1 }).math(), /Cisim uzaklığı/);
assert.match(setup('9.1.1', { worldIdx: 3 }).math(), /24 °C/);
assert.equal(setup('9.1.1', { activeScreen: 'synthesis' }).math(), '');
assert.equal(setup('9.1.4', { activeScreen: 'career' }).math(), '');
for (let missionIdx = 0; missionIdx < 7; missionIdx++) {
  assert.ok(setup('9.1.4', { missionIdx }).math().length > 10, `FİZ.9.1.4 missionIdx ${missionIdx} telemetry`);
}

// F08, F09 — exercise the real award path for a recorded measurement.
function award(run) {
  const controller = createSocraticMissionsController({
    getActiveSim: () => run.sim,
    getSimState: () => run.state
  });
  return controller.checkMissionLive(run.measure())?.id ?? null;
}
const crane = setup('10.2.2', { m: 1100, h: 20, P: 30000 });
assert.equal(award(crane), null);
crane.advance(240);
assert.equal(award(crane), null);
crane.advance(240);
assert.equal(award(crane), 'm_10_crane_power');
for (const [m, P] of [[500, 30000], [1100, 20000]]) {
  const miss = setup('10.2.2', { m, h: 20, P });
  miss.advance(900);
  assert.equal(award(miss), null);
}
// The opening angle should not give away the maximum-range setting.
assert.equal(award(setup('11.1.3-egik', { v0: 20 })), null);
const longestRange = { v0: 20, theta: 45, h0: 0 };
assert.equal(award(setup('11.1.3-egik', longestRange)), 'm_10_proj');
for (const overrides of [{ theta: 46 }, { theta: 44 }, { h0: 0.5 }, { v0: 19 }]) {
  assert.equal(award(setup('11.1.3-egik', { ...longestRange, ...overrides })), null);
}

// F10 — formula/sim alignment, simT clock consistency, YKS active select preservation, and self-advancing restart.
{
  const speed921 = setup('9.2.1', { derived: 4, mVal: 20, lVal: 8, tVal: 2 });
  assert.equal(speed921.measure().row[1], '—');
  assert.match(speed921.math(), /4 m\/s/);
  assert.doesNotMatch(speed921.math(), /m = 20/);

  const tfCoreA = setup('11.2.13', { lesson: 'core', RL: 60 });
  const tfCoreB = setup('11.2.13', { lesson: 'core', RL: 200 });
  assert.deepEqual(tfCoreA.measure().row, tfCoreB.measure().row);
  assert.equal(tfCoreA.math(), tfCoreB.math());

  assert.doesNotMatch(setup('11.3.2', { activeScreen: 'periscope', thetaI: 75 }).math(), /75°/);
  assert.doesNotMatch(setup('12.3.6', { viewMode: 'rgb', lambda: 750 }).math(), /750 nm/);
  assert.doesNotMatch(setup('12.1.4', { mode: 'central_elastic', impactB: 1.2 }).math(), /b = 1\.2/);

  for (const [code, ctrl, val] of [['10.1.1', 'vA', 18], ['10.1.2', 'v0', 10], ['10.1.3', 'a', 4], ['11.1.3', 'v0x', 24]]) {
    const run = setup(code);
    run.advance(60);
    run.state[ctrl] = val;
    run.sim.onControlChange(run.state, ctrl, false);
    const fresh = setup(code, { [ctrl]: val });
    assert.equal(run.math(), fresh.math(), `Stale clock in ${code}`);
  }

  const sc913 = setup('9.1.3', { scientistIdx: 1, activeScreen: 'bench' });
  const q913 = generateYksQuestionsForSim(sc913.sim, sc913.state);
  assert.ok(!q913.some(q => q.id.endsWith('_rampDeg')), 'Hidden rampDeg leaked into YKS question');

  const h942 = setup('9.4.2', { timeS: 150 });
  h942.sim.onControlChange(h942.state, 'power', true);
  assert.equal(h942.state.timeS, 0);
}

console.log('F01–F10 passed across ' + ALL_SIMS.length + ' simulations and their screens.');

{
  const colors=['#171619','#763619','#d22222','#f47813','#f8cb2d','#146f40','#2255c7','#813a99','#888888','#ffffff'];
  for(let ohms=2;ohms<=60;ohms++){
    const [tens,units,multiplier]=bridgeBands(ohms);
    assert.ok(['#bf9233',colors[0]].includes(multiplier));
    assert.equal((10*colors.indexOf(tens)+colors.indexOf(units))/(multiplier==='#bf9233'?10:1),ohms);
  }
  for(const v of [0,-1,NaN,100])assert.deepEqual(bridgeBands(v),[]);
}
