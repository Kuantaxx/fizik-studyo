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
assert.deepEqual(environment('11.1.3-egik'), [9.81, 10, 1.62, 3.72, 24.79]);

// F02 — each law has its own apparatus and instantaneous motion.
{
  const first = setup('11.1.4', { lawMode: 'first', v0: 4, muK: 0.25 });
  first.advance(60);
  assert.match(first.math(), /1\.55 m\/s/);
  assert.match(first.math(), /-2\.45 m\/s²/);
  first.advance(60);
  assert.match(first.math(), /a = 0 m\/s²/);
  assert.match(setup('11.1.4').math(), /18\.87 N/);
  const third = setup('11.1.4', { lawMode: 'third' });
  assert.match(third.math(), /6\.25 m\/s².*10 m\/s²/);
  assert.doesNotMatch(third.math(), /18\.87 N/);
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
  assert.match(sub.math(), /10\.06 kN/);
  sub.advance(600);
  assert.equal(sub.measure().row[4], '8.03');
  assert.match(sub.math(), /8\.03 kN/);
  const bottom = setup('9.3.5-zengin', { ballast: 100, depth: 30 });
  assert.match(bottom.math(), /N = G − F_k.*= 0 m\/s²/);
  const fish = setup('9.3.5-zengin', { model: 'fish' });
  fish.advance(90);
  assert.ok(fish.math().includes(Number(fish.measure().row[4]) + ' kN'));
}

// F05 — no hidden solar panel or radar variables on unrelated screens.
assert.match(setup('9.1.1').math(), /218\.8 W/);
assert.match(setup('9.1.1', { sceneIdx: 1 }).math(), /8\.75 s/);
assert.match(setup('9.1.1', { sceneIdx: 2 }).math(), /kg\/m³/);
assert.equal(setup('9.1.1', { activeScreen: 'disciplines' }).math(), '');
assert.equal(setup('9.1.4', { activeScreen: 'inquiry' }).math(), '');
for (const [center, expected] of [/ms/, /1\.92 s/, /99\.9/, /127 dk/, /127 dk/, /32 iz/, /94\.7/, /94\.7/].entries()) {
  assert.match(setup('9.1.4', { center }).math(), expected);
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
assert.equal(award(setup('11.1.3-egik', { v0: 20 })), 'm_10_proj');
for (const overrides of [{ theta: 46 }, { theta: 44 }, { h0: 0.5 }, { v0: 19 }]) {
  assert.equal(award(setup('11.1.3-egik', { v0: 20, ...overrides })), null);
}

console.log('F01–F09 passed across ' + ALL_SIMS.length + ' simulations and their screens.');
