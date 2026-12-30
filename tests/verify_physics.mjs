/**
 * TYMM Fizik Laboratuvarı v2 — Automated Physics Law, TYMM Pedagogy & Visual Integrity Verifier
 * Run: node tests/verify_physics.mjs
 */
import assert from 'node:assert/strict';
import { ballisticFrame } from '../src/sims/grade12/enrichment_tymm.js';
import { CONST, rk4Step, overflowBalance, solveDryFriction, solveSnell, solveOptics, constantAcceleration, liquidHeating, solveWaterPhase, calorimeter } from '../src/core/math.js';
import { computeCurveFit } from '../src/core/lab_tools.js';
import { LabCanvas2D } from '../src/core/canvas2d.js';
import { exhibitStyle, EXHIBIT_STYLES } from '../src/core/exhibit_style.js';
import { generateYksQuestionsForSim } from '../src/core/socratic_missions.js';
import { ALL_SIMS, REVISED_SIM_CODES, curriculumCode, curriculumCodes } from '../src/sims/index.js';
import { buildPhysicsSolution, generateSweepValues } from '../src/core/formula_and_sweep.js';

// Check the readings students compare with the worked solution.
{
  function setup(code, overrides = {}) {
    const sim = ALL_SIMS.find(item => item.code === 'FİZ.' + code);
    const state = { t: 0, ...Object.fromEntries(sim.controls.map(c => [c.id, c.default])), ...overrides };
    sim.init(state);
    const read = () => sim.measure(state);
    const solution = () => JSON.stringify(buildPhysicsSolution(sim, state, read()));
    return { sim, state, read, solution };
  }

  // One-shot experiments must reach a terminal frame without respawning.
  const runs = [
    ['9.1.3', 'phase', {scientistIdx: 3, activeScreen: 'bench'}],
    ['9.2.6-zengin', 't'], ['9.3.5-tasirma', 'maxSubFrac'],
    ['9.3.7-zengin', 't'], ['10.2.1-destek', 'simX'],
    ['11.1.2-zengin', 'dropTime'], ['11.1.2-destek', 'simT'],
    ['11.1.3-zengin', 't'], ['11.1.3-destek', 'puckFrac'],
    ['11.1.5-asansor', 'tElapsed', {motionDir: 'up', a: -2.6}],
    ['11.1.5-asansor', 'tElapsed', {motionDir: 'down', a: -3}],
    ['11.2.2', 't'], ['12.1.4-zengin', 't'], ['12.2.6-zengin', 'tripKm'],
    ['12.4.2-compton', 'cycle'], ['12.4.8', 'tNuc', {reaction: 'fission', controlRod: 90}],
    ['12.4.8', 'tNuc', {reaction: 'fusion', tempMK: 40}], ['12.4.8-radyoaktivite', 't']
  ];
  for (const [code, progress, options] of runs) {
    for (const hz of [30, 120]) {
      const {sim, state} = setup(code, options);
      const initial = state[progress];
      for (let i = 0; i < hz * 60 && !state.finished; i++) {
        const before = state[progress];
        const fuel = state.iceFuel;
        const charge = state.evSoc;
        const wheelPhase = state.icePhase;
        state.t += 1 / hz;
        sim.update(state, 1 / hz);
        assert.ok(state[progress] >= before, code + ' restarted');
        if (code === '12.2.6-zengin') {
          assert.ok(state.iceFuel <= fuel && state.evSoc <= charge);
          if (fuel === 0) assert.equal(state.icePhase, wheelPhase);
        }
      }
      assert.ok(state.finished && state[progress] > initial, code + ' did not finish');
      if (code === '11.1.5-asansor') assert.equal(state.speedVis, state.motionDir === 'up' ? 0 : 5.4);
      if (code === '12.4.8-radyoaktivite') assert.equal(state.remaining + state.rays.length, 0);
      if (code === '12.4.8') assert.equal(state.tNuc, 1);
      if (code === '12.4.2-compton') assert.equal(state.cycle, 1);
      if (code === '10.2.1-destek') assert.equal(state.simX, state.distM);
      if (code === '11.1.2-destek') assert.equal(state.simT, state.timeS);
      if (code === '11.1.3-destek') assert.equal(state.puckFrac, 1);
      if (code === '12.2.6-zengin') assert.equal(state.iceFuel + state.evSoc, 0);
      state.t = 0;
      sim.init(state);
      sim.onControlChange?.(state, 'replay');
      assert.ok(!state.finished, code + ' replay blocked');
      assert.equal(state[progress], initial);
    }
  }

  const equilibrium = setup('11.2.2', {q1:5, q2:5, px:0, py:0});
  equilibrium.sim.update(equilibrium.state, 1 / 60);
  assert.ok(equilibrium.state.finished);
  assert.equal(equilibrium.state.testX, 0);
  assert.equal(equilibrium.state.testY, 0);

  const tube = setup('9.3.2-uboru', { h1: 26, rho1: 1500, rho2: 600 });
  assert.equal(tube.read().metrics[0].value, '65.0');
  tube.state.refY = -5;
  assert.deepEqual(tube.read().metrics.slice(1, 3).map(m => m.value), ['4.20', '4.20']);
  tube.state.refY = 10;
  assert.deepEqual(tube.read().metrics.slice(1, 3).map(m => m.value), ['2.40', '3.30']);
  assert.match(tube.solution(), /P_sol = 2.4 kPa.*P_sağ = 3.3 kPa/);

  const wire = setup('10.3.3-direnc');
  assert.match(wire.solution(), /2\.83 A/);
  assert.match(wire.solution(), /16 W/);
  for (const charge of ['q1', 'q2']) {
    const neutral = setup('11.2.1', { [charge]: 0 });
    assert.equal(neutral.read().plot.point.y, 0);
    assert.match(neutral.solution(), /Coulomb kuvveti yoktur/);
  }
  assert.match(setup('11.2.1').solution(), /37\.5 mN/);
  assert.match(setup('11.2.8-paralel', { I2: -12 }).solution(), /birbirini iter/);
  assert.match(setup('12.3.5').solution(), /200 nT/);

  // At weak field the rod used to hit the edge of the diagram and lose its speed.
  for (const B of [0.2, 2]) {
    const conditions = { B, L: 0.6, v0: 12, R: 2, mode: 'lenz' };
    const { sim, state, read } = setup('11.2.11-ray', conditions);
    const other = setup('11.2.11-ray', conditions);
    for (let i = 0; i < 240; i++) sim.update(state, 1/60);
    sim.update(other.state, 4);
    const expected = 12 * Math.exp(-4 * (B * 0.6) ** 2 / (0.35 * 2));
    assert.ok(Math.abs(state.v - expected) < 1e-10);
    assert.ok(Math.abs(state.rodX - other.state.rodX) < 1e-10);
    assert.ok(Math.abs(state.currentPhase - other.state.currentPhase) < 1e-10);
    const before = read();
    state.bDir = 'out';
    sim.onControlChange(state, 'bDir');
    assert.equal(read().plot.point.y, before.plot.point.y);
    assert.equal(before.row.at(-1), 'Yukarı');
    assert.equal(read().row.at(-1), 'Aşağı');
  }
}


{
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10);
  const precision = [0, 1, 2, 3].map(x => ({ x: 8e-9 + x * 1e-10, y: 2 + 3 * x }));
  close(computeCurveFit(precision, 'linear').predict(8.15e-9), 6.5);
  const parabola = [0, 1, 2, 3].map(x => ({ x: x * 1e-9, y: 0.3 + x * x }));
  close(computeCurveFit(parabola, 'quadratic').predict(1.5e-9), 2.55);
  assert.equal(computeCurveFit([{x: 0, y: 0}, {x: 1, y: 2}, {x: 2, y: 1}], 'inverse'), null);
  assert.equal(computeCurveFit([{x: 0, y: 0}, {x: 1, y: 2}, {x: 2, y: 3}], 'exponential'), null);
  assert.equal(computeCurveFit([{x: 1, y: 2}, {x: 2, y: 2}], 'auto'), null);

  const sample = (code, values) => {
    const sim = ALL_SIMS.find(item => item.code === code);
    const state = { t: 0, ...Object.fromEntries(sim.controls.map(c => [c.id, c.default])) };
    sim.init(state);
    return sim.measure(Object.assign(state, values));
  };
  const heated = sample('FİZ.9.4.4', { t: 18 });
  const wire = { tool: 'micrometer', sizeMm: 2.73, jawMm: 2.74 };
  assert.equal(sample('FİZ.9.2.1-kumpas', wire).metrics[3].value, '+0.01');
  assert.equal(sample('FİZ.9.2.1-kumpas', { ...wire, jawMm: 2.73 }).metrics[3].value, 'Sıkıştırıldı');
  const drop = sample('FİZ.11.1.1', { H: 15, g: 10 });
  close(drop.plot.xMax, Math.sqrt(3));
  close(drop.plot.curveFn(drop.plot.xMax), 10 * Math.sqrt(3));

  const coil = ALL_SIMS.find(sim => sim.code === 'FİZ.11.2.11-ozinduksiyon');
  const circuit = { inductance: 2, resistance: 8, voltage: 12, switchState: 'closed' };
  coil.init(circuit);
  coil.update(circuit, 0.05);
  const current = 1.5 * (1 - Math.exp(-0.05 / 0.25));
  close(coil.measure(circuit).plot.point.y, current);
  circuit.switchState = 'open';
  coil.onControlChange(circuit, 'switchState');
  close(coil.measure(circuit).plot.point.y, current);
  coil.onControlChange(circuit, 'switchState');
  close(coil.measure(circuit).plot.point.y, current);
  coil.update(circuit, 4);
  close(coil.measure(circuit).plot.point.y, current * Math.exp(-16));

  const foil = ALL_SIMS.find(sim => sim.code === 'FİZ.12.4.7-rutherford');
  const beam = { model: 'rutherford', foilZ: '79', energyMeV: 5.5, beamRate: 3 };
  foil.init(beam);
  for (let step = 0; step < 1200; step++) foil.update(beam, 1 / 7.5);
  const hits = beam.smallCount + beam.midCount + beam.backCount;
  assert.ok(hits > 100000);
  // Backscatter occurs inside a disk of radius d₀/2 in the incident beam.
  const expected = (1.44 * 79 / 5.5 / 650) ** 2;
  assert.ok(Math.abs(beam.backCount / hits - expected) < 0.0004);
  beam.model = 'thomson';
  foil.onControlChange(beam, 'model');
  for (let step = 0; step < 30; step++) foil.update(beam, 1 / 7.5);
  assert.ok(beam.smallCount > 0);
  assert.equal(beam.midCount + beam.backCount, 0);
  assert.equal(foil.measure(beam).plot.curveFn(20), 0);
  close(heated.plot.point.y, heated.plot.curveFn(18));
  assert.equal(sample('FİZ.9.4.4', { t: 0 }).metrics[1].value, '0.0');
  const cut = sample('FİZ.11.1.9', { cut: 1 });
  assert.equal(cut.plot.point.y, 0);
  assert.equal(cut.plot.curveFn(cut.plot.point.x), 0);
  const highPower = sample('FİZ.9.2.1', { derived: 3, mVal: 20, lVal: 10, tVal: 0.5 });
  assert.equal(highPower.headers.at(-1), 'Sonuç (W)');
  assert.equal(highPower.plot.curveFn(0.5), Number(highPower.row.at(-1)));
  assert.ok(highPower.plot.yMax > highPower.plot.point.y);
  for (const code of ['FİZ.11.1.4', 'FİZ.11.1.5']) {
    const initial = sample(code, {});
    close(initial.plot.point.y, initial.plot.curveFn(initial.plot.point.x));
  }
  console.log('✓ Measurement units, live graph points and model fits passed.');
}

{
  const motion = constantAcceleration({ v0: 14, a: -3.5, simT: 7, tMax: 8 });
  assert.equal(motion.turnaround, 4);
  assert.equal(motion.positionAt(motion.turnaround), 28);
  assert.equal(motion.velocityAt(motion.turnaround), 0);
  assert.equal(motion.x, 12.25);
  assert.equal(motion.v, -10.5);
  assert.equal(motion.max, 28);
  assert.equal(constantAcceleration({ v0: 18, a: 6, simT: 8, tMax: 8 }).max, 336);
  assert.equal(constantAcceleration({ v0: -8, a: -5, simT: 8, tMax: 8 }).min, -224);
  const cart = ALL_SIMS.find(sim => sim.code === 'FİZ.9.2.3');
  const state = { k: 3, F1: 10, F2: 15, mass: 1, equilibrant: 'off' };
  cart.init(state);
  cart.update(state, 0.25);
  assert.equal(state.x, 1.40625);
  assert.equal(state.vx, 11.25);
  state.equilibrant = 'on';
  cart.update(state, 0.1);
  assert.equal(state.x, 2.53125);
  assert.equal(state.vx, 11.25);
  Object.assign(state, { x: 7.1, vx: 2 });
  cart.update(state, 0.1);
  assert.ok(Math.abs(state.x - 7.155) < 1e-10);
  assert.equal(state.vx, -0.9);
  for (const sign of [-1, 1]) {
    Object.assign(state, { x: sign * 7.2, vx: 0, k: sign, F1: 10, F2: 0, equilibrant: 'off' });
    cart.update(state, 1);
    assert.equal(state.x, sign * 7.2);
    assert.equal(state.vx, 0);
  }
  console.log('✓ Vehicle positions, signed velocity, net force and bumper contact passed.');
}

// ---------------------------------------------------------------------------
// 1. Core Physics Solver Unit Invariants
// ---------------------------------------------------------------------------
{
  // Dry friction: static object below threshold must stay stationary (fNet = 0)
  const fr1 = solveDryFriction(10, 50, 0.3, 0.2, 0);
  assert.equal(fr1.isSliding, false);
  assert.equal(fr1.fNet, 0);
  assert.equal(fr1.friction, -10);

  // Dry friction: above threshold must slide with kinetic friction
  const fr2 = solveDryFriction(20, 50, 0.3, 0.2, 0);
  assert.equal(fr2.isSliding, true);
  assert.equal(fr2.fNet, 10);

  // Snell's Law: TIR check (n1=1.5 -> n2=1.0, critical ~41.81 deg)
  const sn1 = solveSnell(1.5, 1.0, 45);
  assert.equal(sn1.isTIR, true);
  assert.ok(Math.abs(sn1.criticalDeg - 41.8103) < 0.05);

  const sn2 = solveSnell(1.0, 1.5, 30);
  assert.equal(sn2.isTIR, false);
  assert.ok(Math.abs(sn2.thetaRDeg - 19.4712) < 0.05);
  const atCritical = solveSnell(1.5, 1, sn1.criticalDeg);
  assert.equal(atCritical.isTIR, false);
  assert.ok(Math.abs(atCritical.thetaRDeg - 90) < 1e-5);

  // Gauss Thin-Lens / Mirror equation: object at 2F -> image at 2F, m = -1
  const op1 = solveOptics(10, 20, 4);
  assert.ok(Math.abs(op1.dImg - 20) < 1e-6);
  assert.ok(Math.abs(op1.magnification - (-1)) < 1e-6);
  assert.equal(op1.isReal, true);

  // RK4 energy conservation for harmonic oscillator y'' = -y over 1 full period (2π)
  let y = [1.0, 0.0];
  const steps = 200;
  const dt = (2 * Math.PI) / steps;
  for (let i = 0; i < steps; i++) {
    y = rk4Step(y, i * dt, dt, ([x, v]) => [v, -x]);
  }
  const E = 0.5 * (y[0] * y[0] + y[1] * y[1]);
  assert.ok(Math.abs(E - 0.5) < 1e-5, `RK4 energy drift too high: ${E}`);
  console.log('✓ Core physics solver invariants passed (Dry Friction, Snell/TIR, Gauss Optics, RK4 Energy Conservation).');
}

// ---------------------------------------------------------------------------
// 2. Mock 2D Canvas & 3D Viewport for Full-Pool Simulation Audit
// ---------------------------------------------------------------------------
const configuredFinishes = new Set(ALL_SIMS.map(sim => exhibitStyle(sim).id));
assert.deepEqual(configuredFinishes, new Set(Object.keys(EXHIBIT_STYLES)));

// Track the text actually drawn as well as the labels passed to the plot and legend.
const drawnText = new Set();
const disclosedRule = /sadeleş(?:ir|ti)|kütleden bağımsız|\bmg\b|[∝√]|[=]\s*[a-zA-Zα-ωΔρ]|T·sinθ|1\/d²|1\s*:\s*3\s*:\s*5\s*:\s*7|(?:cos|sin)\s*\d+°\s*=/u;
function makeMockCanvas() {
  const validateGeometry = (...args) => {
    assert.ok(args.filter((arg) => typeof arg === 'number').every(Number.isFinite));
  };
  const ctx = new Proxy({
    fillText(text) { drawnText.add(String(text)); },
    arc(x, y, r, ...angles) {
      validateGeometry(x, y, r, ...angles);
      assert.ok(r >= 0, 'negative arc radius');
    },
    ellipse(x, y, rx, ry, ...angles) {
      validateGeometry(x, y, rx, ry, ...angles);
      assert.ok(rx >= 0 && ry >= 0, 'negative ellipse radius');
    },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
    textBaseline: 'alphabetic', globalAlpha: 1, lineCap: 'butt', lineJoin: 'miter',
    shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    measureText: (txt) => ({ width: String(txt || '').length * 7.2 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: (x1, y1, r1, x2, y2, r2) => {
      validateGeometry(x1, y1, r1, x2, y2, r2);
      assert.ok(r1 >= 0 && r2 >= 0, 'negative gradient radius');
      return { addColorStop: () => {} };
    }
  }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    }
  });
  return {
    width: 1200,
    height: 760,
    style: {},
    getContext: () => ctx,
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 760 })
  };
}

globalThis.window = globalThis.window || { devicePixelRatio: 2 };
const lab2D = new LabCanvas2D(makeMockCanvas());
lab2D.resize(1200, 760);

const narrowLab = new LabCanvas2D(makeMockCanvas());
narrowLab.resize(667, 375);
narrowLab.insets = { top: 144, right: 16, bottom: 161, left: 54 };
narrowLab.theme = 'projector';

let failures = 0;
const gradeCounts = { 9: 0, 10: 0, 11: 0, 12: 0 };

for (const sim of ALL_SIMS) {
  try {
    assert.ok(sim.code && typeof sim.code === 'string', 'Missing code');
    assert.ok([9, 10, 11, 12].includes(sim.grade), `${sim.code}: Invalid grade`);
    assert.ok(sim.theme && sim.title && sim.outcome, `${sim.code}: Missing metadata`);
    assert.ok(Array.isArray(sim.steps) && sim.steps.length >= 3, `${sim.code}: Needs >=3 process steps`);
    assert.ok(sim.misconception && sim.boundary, `${sim.code}: Missing misconception/boundary`);
    assert.ok(sim.probe && Array.isArray(sim.probe.options) && sim.probe.options.length === 4, `${sim.code}: Probe must have 4 options`);
    assert.ok(sim.probe.correct >= 0 && sim.probe.correct <= 3, `${sim.code}: Invalid probe.correct`);
    assert.ok(Array.isArray(sim.controls) && sim.controls.length >= 1, `${sim.code}: Needs controls`);

    gradeCounts[sim.grade]++;

    // Test default, min, max, and all presets
    const testConfigs = [
      { name: 'default', overrides: {} },
      { name: 'min', overrides: Object.fromEntries(sim.controls.filter(c => c.type !== 'select').map(c => [c.id, c.min])) },
      { name: 'max', overrides: Object.fromEntries(sim.controls.filter(c => c.type !== 'select').map(c => [c.id, c.max])) },
      ...(sim.presets || []).map((p, i) => ({ name: `preset-${i}`, overrides: p.values || {} })),
      ...(sim.screens || []).map(({ id }) => ({ name: id, overrides: { activeScreen: id } })),
      ...sim.controls.flatMap((c) => c.type === 'select'
        ? c.options.map(({ value }) => ({ name: `${c.id}=${value}`, overrides: { [c.id]: value } }))
        : [c.min, c.max].map((value) => ({ name: `${c.id}=${value}`, overrides: { [c.id]: value } })))
    ];

    for (const cfg of testConfigs) {
      const state = { t: 0, syncUI: () => {} };
      sim.controls.forEach((c) => { state[c.id] = c.default; });
      Object.assign(state, cfg.overrides);
      if (typeof sim.init === 'function') sim.init(state);

      for (let step = 0; step < 30; step++) {
        state.t += 1 / 60;
        const engineTime = state.t;
        if (typeof sim.update === 'function') sim.update(state, 1 / 60);
        assert.equal(state.t, engineTime, `${sim.code} ${cfg.name}: update changed engine time`);
      }

      assert.equal(typeof sim.render2D, 'function', `${sim.code}: missing 2D renderer`);
      drawnText.clear();
      for (const lab of [lab2D, narrowLab]) {
        lab.exhibitStyle = exhibitStyle(sim);
        lab.beginFrame();
        sim.render2D(lab, state);
        lab.endFrame();
      }
      if (sim.mode === '3d') {
        assert.equal(typeof sim.setup3D, 'function', `${sim.code}: 3D sim missing setup3D`);
        assert.equal(typeof sim.update3D, 'function', `${sim.code}: 3D sim missing update3D`);
      }

      const m = sim.measure(state);
      const studentText = [
        ...drawnText, sim.title, sim.context, sim.outcome, ...sim.steps, sim.probe.question,
        ...sim.probe.options, ...(sim.legend || []).map(item => item.label),
        ...(sim.presets || []).map(item => item.label), ...m.headers, ...m.metrics.flatMap(item => [item.label, item.value]),
        m.plot?.title, m.plot?.xLabel, m.plot?.yLabel, m.plot?.seriesLabel
      ];
      for (const text of studentText) {
        if (text) assert.doesNotMatch(String(text), disclosedRule, sim.code + ' · ' + text);
      }
      assert.ok(Array.isArray(m.metrics) && m.metrics.length >= 2, `${sim.code}: measure().metrics missing`);
      m.metrics.forEach((mt) => {
        assert.ok(!String(mt.value).includes('NaN') && !String(mt.value).includes('undefined'), `${sim.code} (${cfg.name}): bad metric ${mt.label}=${mt.value}`);
      });
      assert.equal(m.headers.length, m.row.length, `${sim.code}: headers.length !== row.length`);
      if (m.plot && typeof m.plot.curveFn === 'function') {
        assert.ok(m.plot.xLabel && m.plot.yLabel && !m.plot.yLabel.includes('undefined'), 'missing axis labels');
        let finiteSamples = 0;
        for (let k = 0; k <= 10; k++) {
          const xv = m.plot.xMin + ((m.plot.xMax - m.plot.xMin) * k) / 10;
          const yv = m.plot.curveFn(xv);
          if (Number.isFinite(yv)) finiteSamples++;
        }
        assert.ok(finiteSamples >= 3, `${sim.code} (${cfg.name}): plot.curveFn returned too few finite values`);
      }
    }
  } catch (err) {
    failures++;
    console.error(`✗ [FAIL] ${sim.code}: ${err.message}`);
  }
}

function runExperiment(code, overrides = {}, seconds = 0) {
  const sim = ALL_SIMS.find((item) => item.code === code);
  const st = { t: 0, ...Object.fromEntries(sim.controls.map((c) => [c.id, c.default])), ...overrides };
  sim.init(st);
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
    st.t += 1 / 60;
    sim.update(st, 1 / 60);
  }
  return { sim, st, m: sim.measure(st) };
}

{
  // Cross-check the displayed solution against independent values and the actual control.
  const solution = (code, controls, seconds = 0) => {
    const { sim, st, m } = runExperiment('FİZ.' + code, controls, seconds);
    const steps = buildPhysicsSolution(sim, st, m).steps;
    return { m, text: steps.map(s => s.math).join(' '), steps };
  };
  for (const screenCm of [10, 28, 42, 50]) {
    const { text } = solution('9.1.3', { screenCm, activeScreen: 'bench' });
    assert.ok(text.includes(`dᵢ = ${screenCm} cm`));
    assert.ok(text.includes(`${12 * screenCm / 30} cm`));
  }
  assert.match(solution('9.2.4', { magA: 4, magB: 4, angA: 0, angB: 180 }).text, /θ_R = Tanımsız/);
  assert.match(solution('9.2.4', { magA: 3, magB: 3, angA: 270, angB: 270 }).text, /270°/);
  assert.equal(solution('9.2.4-destek', { ax: 0, ay: 0 }).m.metrics[4].value, 'Tanımsız');
  assert.equal(solution('10.1.1', { vA: 6, vB: 12 }).m.metrics.at(-1).value, '-6.0');
  const projectile = solution('11.1.3', { H: 35, g: 10, v0x: 18 }, 1);
  assert.equal(projectile.m.metrics[4].value, '-10.0');
  assert.match(projectile.text, /= -10 m\/s/);
  for (const [planet,g] of Object.entries({earth:10,moon:1.62,mars:3.72,jupiter:24.79})) {
    const { m, text } = solution('11.1.1-vakum', { planet, H: 6, vacuum: 1 });
    assert.equal(Number(m.row[1]), g);
    assert.ok(text.includes(String(g)) && text.includes(m.metrics[3].value));
    assert.equal(m.metrics[3].value, Math.sqrt(12*g).toFixed(2));
  }
  assert.match(solution('11.3.8', {activeScreen:'dispersion',material:'flint'}).text, /1\.7379/);
  const radar = solution('12.3.7', { device: 'radar' });
  const sonar = solution('12.3.7', { device: 'sonar', targetDepthCm: 30 });
  assert.equal(solution('12.3.7', { device: 'pet' }).m.metrics[1].value, '1.24×10^20');
  assert.equal(solution('12.3.7', { device: 'radio' }).m.metrics[1].value, '1.42×10^9');
  assert.equal(Number(radar.m.metrics[2].value), 0.03);
  assert.equal(Number(sonar.m.metrics[2].value), 1500 / 30000);
  assert.match(sonar.text, /400\.0 µs/);
  assert.equal(sonar.steps.at(-1).math, 'Hayır');
  assert.equal(solution('12.3.7', { device: 'xray' }).steps.at(-1).math, 'Evet');
  for (const [particle, charge, spin, mass] of [['proton','+1','1/2',938.272],
    ['neutron','0','1/2',939.565], ['electron','−1','1/2',0.511], ['pion','+1','0',139.57]]) {
    const { m, text } = solution('12.4.6', { particle });
    assert.ok(text.includes(`Yük = ${charge} e`) && text.includes(`kuantum sayısı = ${spin}`));
    assert.ok(text.includes(`m₀ = ${mass} MeV/c²`));
    assert.equal(m.metrics[3].unit, 'MeV/c²');
  }
  const electron = solution('12.4.6', { particle: 'electron' }).m;
  assert.ok(electron.plot.point && Math.abs(electron.plot.point.x - 1) < 1e-6);
  assert.doesNotMatch(solution('12.4.6', { particle: 'electron' }).text, /γ =/);
  assert.doesNotMatch(solution('12.4.6', { particle: 'bosons' }).text, /γ =/);
}

{
  // A late animation frame must not erase a collision or rewind the engine clock.
  for (const [v0, tReact, obstacleDist, impactSpeed] of [
    [30, 1, 20, 30], [20, 0.6, 40, Math.sqrt(400 - 15 * (38.2 - 12))]
  ]) {
    const { sim, st } = runExperiment('FİZ.10.1.3-fren', { v0, tReact, obstacleDist });
    st.t = 6;
    sim.update(st, 6);
    assert.equal(st.collided, true);
    assert.equal(st.x, obstacleDist - 1.8);
    assert.equal(st.t, 6);
    assert.ok(Math.abs(st.v - impactSpeed) < 1e-8);
    assert.equal(sim.measure(st).plot.point.x, st.eventTime);
  }
  const safe = runExperiment('FİZ.10.1.3-fren', { obstacleDist: 45 }, 4);
  assert.ok(safe.st.stopped && !safe.st.collided);
  const soft = runExperiment('FİZ.12.2.1-destek', { rowIdx: 5, springKey: 'soft', extraLoadN: 10 });
  assert.equal(soft.st.xDyn, 1.75);
  assert.equal(soft.m.plot.point.y, 35);
  assert.ok(soft.m.plot.xMax >= 1.75 && soft.m.plot.yMax >= 35);
  assert.equal(runExperiment('FİZ.12.2.1-destek').m.plot.point.x, 0.3);
  const virtual = runExperiment('FİZ.11.3.4-destek', { zone: '0.6', dShift: 0.3, focal: 15 });
  assert.deepEqual(virtual.m.row.slice(2, 5).map(Number), [13.5, -135, 10]);
  const inner = runExperiment('FİZ.11.3.4-destek', { zone: '2', dShift: -0.1 });
  assert.match(inner.m.row[5], /Büyük/);
  assert.equal(runExperiment('FİZ.12.4.7', { atom: 'h', charge: 'positive', energyLevel: 4 }).m.plot, null);
  const wall = runExperiment('FİZ.9.4.6-zengin', { mat: 'none', insCm: 6 }, 3);
  assert.equal(wall.m.plot.point.x, 0);
  assert.equal(wall.m.plot.point.y, wall.m.plot.curveFn(0));
  const wallStep = buildPhysicsSolution(wall.sim, wall.st, wall.m).steps.at(-1).math;
  assert.ok(wallStep.includes(`= ${Number(wall.m.metrics[0].value)} W/m²`), wallStep);
}

{
  const park = runExperiment('FİZ.9.2.7', { selected: 'wheel', trailMode: 'focus' }, 1);
  assert.ok(park.m.plot && park.m.plot.title.includes('Nitel') && park.m.plot.series?.[0]?.points?.length > 10);
  assert.equal(park.m.metrics[0].value, 'Tren Tekerleği');
  park.st.classification = 'bilesik';
  park.sim.onControlChange(park.st, 'classification');
  assert.equal(park.sim.measure(park.st).metrics[2].value, 'Doğru');
  assert.equal(park.sim.measure(park.st).metrics[3].value, '1/6');
  const torqueCode = 'FİZ.12.1.1';
  const level = runExperiment(torqueCode).sim.presets.find(p => p.label === 'Tam Denge');
  const equilibrium = runExperiment(torqueCode, level.values, 3);
  assert.equal(equilibrium.st.phi, 0);
  assert.equal(Number(equilibrium.m.metrics[3].value), 0);
  const tilted = runExperiment(torqueCode, {r2: 2.9, m2: 9.5, theta: 180}, 2);
  assert.ok(Math.abs(tilted.st.phi - 22 * Math.PI / 180) < 1e-9);
  const expectedMoment = 2.9 * 95 * Math.cos(tilted.st.phi);
  assert.ok(Math.abs(Number(tilted.m.metrics[2].value) - expectedMoment) < .051);
  assert.equal(tilted.m.metrics[4].value, 'Durdurucuda');
  assert.equal(tilted.st.omega, 0);
  // A transition selected for comparison must not change the actual sample.
  for (const [izotop, kinds] of [['c14', ['beta']], ['i131', ['beta']], ['co60', ['beta', 'gama']], ['ozel', ['alfa']]]) {
    const {sim, st} = runExperiment('FİZ.12.4.8-radyoaktivite', {izotop, bozunma: 'alfa'}, 1.1);
    assert.equal(st.nuclei.filter(n => !n.decayed).length, st.remaining);
    assert.deepEqual([...new Set(st.rays.map(ray => ray.kind))], kinds);
    for (const ray of st.rays) assert.ok(st.nuclei[ray.row * 10 + ray.col].decayed);
    const count = st.remaining;
    st.bozunma = 'gama';
    sim.onControlChange(st, 'bozunma');
    assert.equal(st.remaining, count);
    assert.ok(st.t > 1);
  }
  for (const I of [-4, 0, 4]) {
    const coil = runExperiment('FİZ.11.2.6', {I}).m;
    assert.equal(coil.metrics[2].value === 'Yok', I === 0);
  }
  const stillAir = runExperiment('FİZ.9.3.7-destek', {blowSpeed: 0, gapCm: 8.5}).m;
  assert.deepEqual(stillAir.metrics.slice(0, 3).map(m => Number(m.value)), [0, 0, 8.5]);
  for (const [bozunma, deltaA, deltaZ] of [['alfa', -4, -2], ['beta', 0, 1], ['gama', 0, 0]]) {
    const m = runExperiment('FİZ.12.4.8-radyoaktivite', { bozunma }).m;
    assert.deepEqual(m.row.slice(-2).map(Number), [deltaA, deltaZ]);
    assert.deepEqual(m.metrics.slice(2, 4).map(item => Number(item.value)), [deltaA, deltaZ]);
  }
  for (const code of ['FİZ.11.3.4', 'FİZ.11.3.9']) {
    const m = runExperiment(code, { activeScreen: 'rays', pointMode: 'discover', f: 1.5 }).m;
    assert.deepEqual(m.metrics.slice(2, 4).map(item => Number(item.value)), [1.5, 3]);
  }
  const pumpSetup = { roomT: 21, setT: 22, qNeed: 8, outT: 14 };
  const warming = runExperiment('FİZ.9.4.5-zengin', pumpSetup, 0.5);
  const pump = runExperiment('FİZ.9.4.5-zengin', pumpSetup, 1);
  // Both readings are in the deadband, on opposite sides of the switching event.
  for (const { st } of [warming, pump]) assert.ok(st.roomTDyn > 22 && st.roomTDyn < 22.5);
  assert.ok(Number(warming.m.metrics[1].value) > 0);
  assert.equal(Number(pump.m.metrics[1].value), 0);
  assert.equal(Number(pump.m.row[0]), Number(pump.st.roomTDyn.toFixed(1)));
}

const motion = runExperiment('FİZ.10.1.1', { vA: 20, vB: 16, xB0: 80 }, 8).m.plot;
assert.ok(Math.abs(motion.point.y - 160) < 1e-8);
assert.ok(motion.yMax >= motion.secondaryFn(motion.xMax));

{
  const pendulum = runExperiment('FİZ.11.1.9-konik', { L: 1, omega: 1.8, m: 1.5 }, 1);
  const solution = buildPhysicsSolution(pendulum.sim, pendulum.st, pendulum.m);
  assert.equal(pendulum.m.metrics.find(metric => metric.label === 'Periyot').value, '—');
  assert.match(solution.steps[1].math, /15 N/);
  const rotating = runExperiment('FİZ.11.1.9-konik', {}, 1);
  assert.equal(rotating.m.metrics.find(metric => metric.label === 'Periyot').value, '2.09');

  const fiber = runExperiment('FİZ.11.3.7', { nCore: 1.4, nClad: 1.54 });
  assert.match(buildPhysicsSolution(fiber.sim, fiber.st, fiber.m).steps[0].math, /sınır açısı yoktur/);
  const led = runExperiment('FİZ.12.4.4', { Eg: 1.9, voltage: 1.6 });
  assert.equal(led.m.metrics.find(metric => metric.label === 'LED').value, 'Yanıyor');
  assert.match(buildPhysicsSolution(led.sim, led.st, led.m).steps[1].math, /LED yanıyor/);

  const track = runExperiment('FİZ.9.2.6', { angleDeg: 0 });
  assert.match(buildPhysicsSolution(track.sim, track.st, track.m).steps[1].math, /tanımsızdır/);
  const workbench = runExperiment('FİZ.10.2.1', { F: 20, theta: 20, m: 12, mu: 0.4 });
  assert.equal(workbench.m.metrics.find(metric => metric.label === 'Net Kuvvet').value, '0.0');
  assert.match(buildPhysicsSolution(workbench.sim, workbench.st, workbench.m).steps[1].math, / = 0 N$/);
  const hot = runExperiment('FİZ.9.4.1', { qKJ: 200, mA: 0.1, mB: 0.5, cB: 400 });
  assert.match(buildPhysicsSolution(hot.sim, hot.st, hot.m).note, /sıcaklık sınırına/);

  assert.deepEqual(generateSweepValues({ min: 0, max: 3, step: 1 }, 7), [0, 1, 2, 3]);
  assert.deepEqual(generateSweepValues({ min: 0.6, max: 6.5, step: 0.2 }, 2), [0.6, 6.4]);
  assert.deepEqual(generateSweepValues({ min: 2e-16, max: 8e-16, step: 3e-16 }, 7), [2e-16, 5e-16, 8e-16]);
  console.log('✓ Formula output matches supported physics states and sweep slider values.');
}
const water = runExperiment('FİZ.10.4.5');
const ratio = Number(water.m.metrics[3].value) / Number(water.m.metrics[2].value);
assert.ok(Math.abs(water.m.plot.point.y - Math.asin(ratio * Math.sin(35 * Math.PI / 180)) * 180 / Math.PI) < 0.2);
assert.equal(runExperiment('FİZ.10.4.5', water.sim.presets.find(p => p.label === 'Tam Yansıma').values).m.plot.point, null);
for (const theta1 of [0, 25, 67]) {
  const wall = runExperiment('FİZ.10.4.5', { scenario: 'reflection', theta1 }).m;
  assert.deepEqual(wall.plot.point, { x: theta1, y: theta1 });
}
assert.deepEqual(runExperiment('FİZ.10.4.3', { medium: 'vacuum' }).m.row, ['Vakum', 'Yayılmaz', 'Yayılır']);
assert.deepEqual(runExperiment('FİZ.10.4.3', { medium: 'air' }).m.row, ['Hava', 'Yayılır', 'Yayılır']);
assert.equal(runExperiment('FİZ.9.2.5', { force: 'weak' }).m.row[1], 'Nötronun beta bozunması');
const cavitation = runExperiment('FİZ.9.3.7', { d2: 0.08, v1: 3.5, p1kPa: 140 }).m;
assert.equal(cavitation.plot.point, null);
assert.equal(cavitation.metrics[1].value, 'Kavitasyon sınırı');
const released = runExperiment('FİZ.11.1.9', { cut: 1 }, 0.17);
const releaseSpeed = released.m.metrics[0].value;
released.st.omega *= 2;
assert.equal(released.sim.measure(released.st).metrics[0].value, releaseSpeed);

const near = (actual, expected, tolerance = 1e-8) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
};
// Post-impact energy, including a full revolution. Differentiate the angle
// independently so an incorrect angular speed cannot pass just by matching h.
for (const values of [{}, {mGram:50, mBlock:1, v0:450, length:0.8}]) {
  const { st, m } = runExperiment('FİZ.12.1.3-zengin', values);
  const v = st.v0 * st.mGram / (st.mGram + 1000 * st.mBlock);
  near(m.plot.point.y, 100 * Math.min(2 * st.length, v*v / (2*CONST.g)));
  for (const t of [0.73, 1.4, 2.9, 3.9, 4.01, 8.05, 1.1]) {
    st.phase = t;
    assert.ok(ballisticFrame(st).struck);
    const angle = phase => { st.phase = phase; return ballisticFrame(st).theta; };
    const delta = 1e-5;
    const before = angle(t-delta), current = angle(t), after = angle(t+delta);
    const speed = st.length * (after-before) / (2*delta);
    const energy = speed**2/2 + CONST.g * st.length * (1-Math.cos(current));
    near(energy, v*v/2, 2e-6*Math.max(1,v*v));
  }
  st.phase = 0;
  near(ballisticFrame(st).theta, 0);
}

// Lifting the block out again must not return collected water to the first vessel.
{
  const { st, sim } = runExperiment('FİZ.9.3.5-tasirma', { rhoObj:1600, rhoFluid:1000, volL:1.5 });
  for (let i=0; i<90; i++) sim.update(st, 1/60);
  const settled = overflowBalance(st);
  near(settled.curGOut, 1.5*CONST.g);
  near(settled.curDG1, .9*CONST.g);
  Object.assign(st, { _dragging:true, _dragX:5.9, _dragY:1 });
  const raised = overflowBalance(st);
  near(raised.curGOut, settled.curGOut);
  near(raised.curDG1, -settled.curGOut);
  near(raised.curFBuoy, 0);
}

const work = runExperiment('FİZ.10.2.1');
work.sim.update(work.st, 4);
assert.equal(work.st.x, work.st.xMax);
const workRow = work.sim.measure(work.st).row.map(Number);
near(workRow[4], workRow[5], 0.05);
near(0.5 * work.st.m * work.st.v ** 2, workRow[4], 0.051);

// Both objects stop at one observation time, not at independent clamped positions.
for (const hz of [30,60,144]) {
  const {sim,st} = runExperiment('FİZ.12.1.3', {m1:3,m2:1,e:0});
  for(let i=0;i<5*hz && !st.finished;i++) sim.update(st,1/hz);
  assert.ok(st.finished && st.collided);
  near(st.x2,6.2);
  near(st.x2-st.x1,1.05);
  for (const mode of ['elastic','inelastic','central_elastic','central_inelastic','explosion']) {
    const {sim:table,st:s}=runExperiment('FİZ.12.1.4',{mode,v0:8,m1:1,m2:2,impactB:.35});
    for(let i=0;i<3*hz && !s.finished;i++) table.update(s,1/hz);
    assert.ok(s.finished);
    const disks=[s.p1,s.p2,s.p3].filter(Boolean);
    for(const [i,p] of disks.entries()) {
      assert.ok(Math.abs(p.x)+s['r'+(i+1)]<=4.6+1e-7);
      assert.ok(Math.abs(p.y)+s['r'+(i+1)]<=2.8+1e-7);
    }
    near(disks.reduce((v,p,i)=>v+p.vx*s['m'+(i+1)],0),mode==='explosion'?0:8);
    near(disks.reduce((v,p,i)=>v+p.vy*s['m'+(i+1)],0),0);
  }
}
const carts = runExperiment('FİZ.12.1.3', { m1: 3, m2: 1, e: 0.4 });
const splitStep = { ...carts.st };
carts.sim.update(carts.st, 1.1);
for (let i = 0; i < 66; i++) carts.sim.update(splitStep, 1 / 60);
assert.ok(carts.st.collided);
for (const key of ['x1', 'x2', 'v1', 'v2']) near(carts.st[key], splitStep[key]);
near(3 * carts.st.v1 + carts.st.v2, 3 * carts.st.v1i);
near(carts.st.v2 - carts.st.v1, 0.4 * carts.st.v1i);

for (const mode of ['elastic', 'inelastic']) {
  const { st } = runExperiment('FİZ.12.1.4', { mode, impactB: 0.4 }, 0.8);
  const { p1, p2, m1, m2, v0 } = st;
  assert.ok(st.collided);
  near(m1 * p1.vx + m2 * p2.vx, m1 * v0);
  near(m1 * p1.vy + m2 * p2.vy, 0);
  const kinetic = 0.5 * (m1 * (p1.vx ** 2 + p1.vy ** 2) + m2 * (p2.vx ** 2 + p2.vy ** 2));
  if (mode === 'elastic') {
    near(kinetic, 0.5 * m1 * v0 ** 2);
  } else {
    const j = st.joint;
    assert.ok(j.omega < 0);
    near(Math.hypot(p1.x - p2.x, p1.y - p2.y), st.r1 + st.r2);
    near((j.spinInertia + m1 * j.offset1 ** 2 + m2 * j.offset2 ** 2) * j.omega,
      -m1 * m2 / (m1 + m2) * st.impactB * v0);
    assert.ok(kinetic + 0.5 * j.spinInertia * j.omega ** 2 < 0.5 * m1 * v0 ** 2);
  }
}

const miss = runExperiment('FİZ.12.1.4', { impactB: 1.2 }, 0.8).st;
assert.equal(miss.collided, false);
assert.equal(miss.p1.vx, miss.v0);
const blast = runExperiment('FİZ.12.1.4', { mode: 'explosion' }, 0.8).st;
assert.ok(blast.exploded);
for (const axis of ['vx', 'vy']) {
  near(blast.m1 * blast.p1[axis] + blast.m2 * blast.p2[axis] + blast.m3 * blast.p3[axis], 0);
}

const fall = runExperiment('FİZ.11.1.8', { m: 120, A: 0.2, Cd: 0.2 }, 30).m.plot;
near(fall.point.x, 30);
near(fall.point.y, fall.curveFn(30));
assert.ok(fall.xMax >= 30);
const oscillators = runExperiment('FİZ.10.4.1', { L: 2, A: 0.7, theta0: 12 });
near(oscillators.m.plot.point.y, 0.7);
near(oscillators.m.plot.secondaryFn(0), 2 * Math.PI / 15);
near(oscillators.m.plot.secondaryFn(Math.PI * Math.sqrt(2 / 10) / 2), 0);
near(Number(oscillators.m.row[2]), oscillators.m.plot.secondaryFn(0), 0.00051);
console.log('✓ Work–energy, impact timing, linear/angular momentum, and quadratic drag passed.');

const young = runExperiment('FİZ.12.3.3', { lambda: 720, d: 0.1, L: 3 }).m;
const youngPeak = 3000 * Math.tan(Math.asin(720e-6 / 0.1));
near(young.plot.point.x, youngPeak);
near(young.plot.point.y, 1);
near(young.plot.curveFn(3000 * Math.tan(Math.asin(360e-6 / 0.1))), 0);
assert.ok(young.plot.xMax > youngPeak);

const slit = runExperiment('FİZ.12.3.4', { lambda: 720, w: 0.06, L: 2.8 }).m;
const firstDark = 2800 * Math.tan(Math.asin(720e-6 / 0.06));
near(slit.plot.curveFn(0), 1);
near(slit.plot.curveFn(firstDark), 0);
near(Number(slit.metrics[0].value), 2 * firstDark, 0.0051);
assert.ok(slit.plot.xMax > firstDark);

const wideWaterSlit = runExperiment('FİZ.12.3.1', { lambda: 1.2, w: 2.4 }).m;
near(wideWaterSlit.plot.point.x, 30);
near(wideWaterSlit.plot.point.y, 0);
assert.equal(runExperiment('FİZ.12.3.1', { lambda: 2.4, w: 1.2 }).m.plot.point, null);
const edgeWaterSlit = runExperiment('FİZ.12.3.1', { lambda: 1.4, w: 1.4 }).m;
near(edgeWaterSlit.plot.point.x, 90);
near(edgeWaterSlit.plot.point.y, 0);

const interference = runExperiment('FİZ.12.3.2', { d: 3.6, lambda: 1, px: 0, py: 2 }).m;
near(interference.plot.point.y, 1);
near(interference.plot.curveFn(0.5), 0);
assert.equal(interference.metrics[3].value, '8');

const fiberStatus = (options) => runExperiment('FİZ.11.3.7', options).m.metrics[3].value;
assert.equal(fiberStatus({ nCore: 1.4, nClad: 1.54, alphaIn: 5 }), 'Doğrudan geçiş');
assert.equal(fiberStatus({ nCore: 1.5, nClad: 1.44, alphaIn: 45 }), 'Kabuğa kaçak');
assert.equal(fiberStatus({ nCore: 1.56, nClad: 1.36, alphaIn: 22 }), 'Tam yansıma');
const sound = runExperiment('FİZ.10.4.2', { waveType: 'longitudinal', v: 2, f: 3.5, A: 1.1 }).m;
const soundLambda = 2 / 3.5;
const soundAmplitude = sound.plot.curveFn(soundLambda / 4);
near(2 * Math.PI * soundAmplitude / soundLambda, 0.8);
near(Number(sound.metrics[4].value), soundAmplitude, 0.0051);

const airToDiamond = runExperiment('FİZ.11.3.6', { medium: 'diamond', hReal: 3.4, nObs: 1 }).m;
near(airToDiamond.plot.point.y, 3.4 / 2.42);
const equalIndex = runExperiment('FİZ.11.3.6', { medium: 'glass', hReal: 3, nObs: 1.5 }).m;
near(equalIndex.plot.point.y, 3);
console.log('✓ Slit maxima/minima, water waves, longitudinal strain, apparent depth, and fiber transmission passed.');

for (const conn of ['series', 'parallel', 'mixed']) {
  const result = runExperiment('FİZ.10.3.4', { conn, V: 24, R1: 4, R2: 6, R3: 12 }).m;
  const [r1, r2, r3] = result.metrics.slice(2, 5).map(({ value }) =>
    value.split('/').map(part => parseFloat(part)));
  const I = result.plot.point.y;
  near(result.plot.curveFn(24), I);
  if (conn === 'series') {
    near(r1[0] + r2[0] + r3[0], 24, 0.11);
    for (const [, branchI] of [r1, r2, r3]) near(branchI, I, 0.0051);
  } else {
    near(r1[0] + (conn === 'mixed' ? r2[0] : 0), 24, 0.11);
    near(r2[0], r3[0]);
    near(r2[1] + r3[1] + (conn === 'parallel' ? r1[1] : 0), I, 0.011);
  }
}

const breaker = runExperiment('FİZ.10.3.6', { shortCircuit: 1 }).m;
assert.ok(breaker.plot.point.y >= 120);
assert.equal(Number(breaker.row[4]), 0);
assert.equal(Number(breaker.row[5]), 0);
const openRelay = runExperiment('FİZ.10.3.7', { fault: 1, ground: 1, rcd: 1 }).m;
near(openRelay.plot.point.y, 0);
assert.equal(Number(openRelay.metrics[1].value), 0);
assert.ok(Number(openRelay.metrics[3].value) > 30);
assert.ok(openRelay.plot.secondaryFn(1500) > openRelay.plot.curveFn(1500));
const noRelay = runExperiment('FİZ.10.3.7', { fault: 1, ground: 0, rcd: 0, R_body: 1500 }).m;
near(noRelay.plot.point.y, 220e3 / 1510);
near(Number(noRelay.metrics[1].value), Number(noRelay.metrics[2].value));

const flux = (thetaDeg) => runExperiment('FİZ.11.2.10', { B: 1, A: 0.1, thetaDeg }).m;
near(flux(0).plot.point.y, 100);
near(flux(90).plot.point.y, 0);
assert.match(flux(90).metrics[2].value, /^0 \/ /);
assert.equal(runExperiment('FİZ.11.2.10', { B: 0.8, A: 0.1, thetaDeg: 90 }).m.metrics[2].value, '0 / 9');
near(flux(180).plot.point.y, -100);

const lenz = runExperiment('FİZ.11.2.11', { vMag: 2, B0: 0.5, N: 200 });
lenz.st.xMag = -0.625;
const approach = lenz.sim.measure(lenz.st);
assert.ok(approach.plot.point.y < 0 && Number(approach.metrics[3].value) < 0);
lenz.st.vMag *= -1;
near(lenz.sim.measure(lenz.st).plot.point.y, -approach.plot.point.y);
assert.ok(Number(lenz.sim.measure(lenz.st).metrics[3].value) > 0);
const coulomb = runExperiment('FİZ.11.2.1', { q1: 4, q2: -6, d: 4 }).m.plot;
near(coulomb.curveFn(2), 4 * coulomb.point.y);
assert.ok(coulomb.yMax >= coulomb.curveFn(coulomb.xMin));
const cancelledField = runExperiment('FİZ.11.2.2', { q1: 5, q2: 5, px: 0, py: 0 }).m;
near(cancelledField.plot.point.y, 0);
assert.equal(cancelledField.metrics[3].value, '—');
const electrodeField = runExperiment('FİZ.11.2.2', { q1: 5, q2: 0, px: -2.2, py: 0 }).m;
assert.equal(electrodeField.plot.point, null);
assert.equal(electrodeField.metrics[0].value, 'Ölçüm dışı');
const magneticForce = (I, theta) => runExperiment('FİZ.11.2.8', { B: 1, I, L: 0.6, theta }).m.plot.point.y;
near(magneticForce(4, 90), -2.4);
near(magneticForce(-4, 90), 2.4);
near(magneticForce(4, 0), 0);
const transformer = runExperiment('FİZ.11.2.13', { Vp: 120, Np: 200, Ns: 400, RL: 60 }).m;
near(Number(transformer.metrics[0].value), 240);
near(120 * Number(transformer.metrics[1].value), 240 * Number(transformer.metrics[2].value));
console.log('✓ Circuit laws, protection, Joule heating, flux orientation, induction, and transformer power passed.');

const liquid = runExperiment('FİZ.9.4.1', { mA: 0.5, mB: 0.5, cB: 2440, qKJ: 200 });
const liquidResult = liquidHeating(liquid.st);
near(liquidResult.heatKJ, 0.5 * 2440 * 58.4 / 1000);
near(liquidResult.tB, 78.4);
near(0.5 * CONST.c_water * (liquidResult.tA - 20) / 1000, liquidResult.heatKJ);
near(liquid.m.plot.point.x, liquidResult.heatKJ);
near(liquid.m.plot.secondaryFn(liquidResult.heatKJ), liquidResult.tB);

const samples = runExperiment('FİZ.9.4.2', { mass: 0.5, power: 1000, timeS: 150 }).m;
near(samples.plot.point.y, 20 + 150000 / (0.5 * 385));
assert.ok(Number(samples.metrics[0].value) < 100);

const melt = solveWaterPhase(0.5, 21 + 167 / 2);
near(melt.T, 0);
near(melt.fIce, 0.5);
near(melt.fWater, 0.5);
const boiling = solveWaterPhase(0.5, 397.2 + 1130 / 2);
near(boiling.T, 100);
near(boiling.fWater, 0.5);
near(boiling.fSteam, 0.5);
const steam = runExperiment('FİZ.9.4.3', { mass: 0.2, qKJ: 1800 }).m;
near(steam.plot.point.x, 0.2 * (42000 + 334000 + 418400 + 2260000 + 201000) / 1000);
near(steam.plot.point.y, 200);
near(steam.plot.xMax, steam.plot.point.x);

const mix = runExperiment('FİZ.9.4.4', { m1: 1, m2: 1, c1: 450, t1: 80, t2: 20 }, 1);
const equilibrium = calorimeter(mix.st);
near(equilibrium.Td, (450 * 80 + 4184 * 20) / (450 + 4184));
near(equilibrium.C1 * (equilibrium.curT1 - 80) + equilibrium.C2 * (equilibrium.curT2 - 20), 0);
near(Number(mix.m.row[4]) + Number(mix.m.row[5]), 0);
near(mix.m.plot.secondaryFn(equilibrium.t), equilibrium.curT2);

const power = (options) => runExperiment('FİZ.9.4.5', { tHot: 600, kMat: 401, length: 0.5, ...options }).m.plot;
near(power({ modeIdx: 0 }).point.y, 2406);
near(power({ modeIdx: 0, length: 1 }).point.y, 1203);
near(power({ modeIdx: 1 }).point.y, 375);
near(power({ modeIdx: 2 }).point.y, 0.85 * 5.670374419e-8 * 0.05 * (600 ** 4 - 300 ** 4));
near(power({ modeIdx: 2 }).curveFn(300), 0);
const conduction = runExperiment('FİZ.9.4.6', { kMat: 0.72, thickCm: 10, area: 2, tHot: 60, tCold: 0 }).m.plot;
near(conduction.point.y, 864);
near(conduction.curveFn(20), 432);
near(runExperiment('FİZ.9.4.6', { tHot: 20, tCold: 20 }).m.plot.point.y, 0);
console.log('✓ Sensible heat, latent heat, calorimetry, conduction, convection, and radiation passed.');

for (const T of [1500, 5800, 8000]) {
  const { plot } = runExperiment('FİZ.12.4.1', { T }).m;
  near(plot.point.x * T, 2897771.955);
  near(plot.curveFn(plot.point.x), 1);
  assert.ok(plot.curveFn(plot.point.x * 0.95) < 1 && plot.curveFn(plot.point.x * 1.05) < 1);
  assert.ok(plot.secondaryFn(plot.point.x * 0.95) > plot.secondaryFn(plot.point.x));
}

const photo = (overrides) => runExperiment('FİZ.12.4.2', { metal: 'Na', lambda: 320, intensity: 80, ...overrides }).m;
const energy = CONST.hc_eVnm / 320 - 2.28;
near(photo({ voltage: 1 }).plot.point.y, energy);
near(photo({ voltage: 1 }).plot.curveFn(photo({ voltage: 1 }).plot.point.x), energy);
const current = measure => Number(measure.metrics[4].value);
near(current(photo({ voltage: -energy })), 0);
near(current(photo({ voltage: -energy / 2 })), 9.6 * 0.65 * 0.5, 0.02);
near(current(photo({ voltage: 0 })), 9.6 * 0.65, 0.02);
assert.ok(current(photo({ voltage: 2 })) > current(photo({ voltage: 0 })));
assert.ok(current(photo({ voltage: 5 })) > current(photo({ voltage: 2 })));
near(current(photo({ voltage: 5, intensity: 40 })), 4.8 * (0.65 + 0.35 * (1 - Math.exp(-5))), 0.02);
near(current(photo({ lambda: 660 })), 0);
assert.equal(photo({ lambda: 660 }).metrics[2].value, '—');
const door = runExperiment('FİZ.12.4.3', { uygulama: 'kapi', lambdaNm: 1150, isikSiddeti: 100, engelKonum: 1.8 });
assert.equal(door.st.doorOpen, 1);
near(door.m.plot.point.y, 0);
door.st.lambdaNm = 620;
door.sim.onControlChange(door.st, 'lambdaNm', false);
assert.equal(door.st.doorOpen, 0);
door.st.engelKonum = 0;
door.sim.onControlChange(door.st, 'engelKonum', true);
assert.equal(door.st.doorOpen, 0);
door.sim.update(door.st, 0.1);
assert.ok(door.st.doorOpen > 0 && door.st.doorOpen < 1);
const photoAppPlots = ['kapi', 'lamba', 'gunes'].map(uygulama => runExperiment('FİZ.12.4.3', { uygulama }).m.plot);
assert.equal(new Set(photoAppPlots.map(plot => plot.title)).size, 3);
assert.deepEqual(photoAppPlots.map(plot => plot.yLabel), ['Akım (mA)', 'Akım (mA)', 'Güç (mW)']);

const led = (voltage) => runExperiment('FİZ.12.4.4', { Eg: 1.7, voltage, lesson: 'junction' }).m;
near(led(-3).plot.point.y, 0);
assert.ok(led(3.5).plot.point.y > led(3).plot.point.y);
near(3.5 - led(3.5).plot.point.y * 0.1, Number(led(3.5).metrics[3].value), 0.0051);

const magnet = (fieldB) => runExperiment('FİZ.12.4.5', { material: 'ybco', tempK: 77, fieldB }).m;
assert.equal(magnet(0.01).metrics.at(-1).value, 'Süper İletken (Meissner)');
assert.equal(magnet(0.20).metrics.at(-1).value, 'Süper İletken (Meissner)');
near(magnet(0.20).plot.point.y, 0);
const pausedMagnet = runExperiment('FİZ.12.4.5', { material: 'ybco', tempK: 77, fieldB: 0.01 });
pausedMagnet.st.fieldB = 0.20;
pausedMagnet.sim.onControlChange(pausedMagnet.st, 'fieldB', false);
near(pausedMagnet.st.levH, 0.55);
pausedMagnet.st.tempK = 120;
pausedMagnet.sim.onControlChange(pausedMagnet.st, 'tempK', false);
near(pausedMagnet.st.levH, 0);
assert.equal(runExperiment('FİZ.12.4.5', { material: 'hg', tempK: 3, fieldB: 0.05 }).m.metrics.at(-1).value, 'Normal İletken');
assert.equal(runExperiment('FİZ.12.4.6', { particle: 'bosons' }).m.plot.point, null);

const hydrogenIon = runExperiment('FİZ.12.4.7', { atom: 'h', charge: 'positive' }).m;
assert.deepEqual(hydrogenIon.row, ['Hidrojen', 1, 0, 0, 1]);
const neutralLi = runExperiment('FİZ.12.4.7', { atom: 'li' }).m;
const positiveLi = runExperiment('FİZ.12.4.7', { atom: 'li', charge: 'positive' }).m;
assert.deepEqual(neutralLi.row, ['Lityum', 3, 4, 3, 0]);
assert.deepEqual(positiveLi.row, ['Lityum', 3, 4, 2, 1]);

const fusionThermal = [];
for (const tempMK of [20, 79, 80, 140, 200]) {
  const fusion = runExperiment('FİZ.12.4.8', { reaction: 'fusion', tempMK }).m;
  // D–T fusion releases a fixed 17.6 MeV per reaction at every plasma temperature.
  near(fusion.plot.curveFn(tempMK), 17.6);
  near(fusion.plot.point.y, 17.6);
  const thermalMetric = fusion.metrics.find(metric => metric.label.includes('Kinetik'));
  assert.ok(thermalMetric, 'Fusion experiment must report mean thermal kinetic energy');
  fusionThermal.push(Number(thermalMetric.value));
}
// ...while the mean thermal energy per ion must rise with temperature.
for (let i = 1; i < fusionThermal.length; i++) {
  assert.ok(fusionThermal[i] > fusionThermal[i - 1],
    `Thermal energy must increase with temperature: ${fusionThermal[i - 1]} → ${fusionThermal[i]}`);
}
const spectrum = ALL_SIMS.find(sim => sim.code === 'FİZ.12.3.6');
const red = spectrum.spectrumRay({ nBase: 1.75, lambda: 700 });
const violet = spectrum.spectrumRay({ nBase: 1.75, lambda: 400 });
assert.ok(red.deviation < violet.deviation && red.screen[1] > violet.screen[1]);
assert.ok(red.exit[0] < red.screen[0]);
for (const [device, expectedUnit] of [['sonar', 'm'], ['radio', 'm'], ['securityXray', 'm'], ['metal', '']]) {
  const measured = runExperiment('FİZ.12.3.7', { device }).m;
  assert.equal(measured.metrics[2].unit, expectedUnit);
  assert.deepEqual(measured.plot.referencePoints.find(item => item.x === measured.plot.point.x), measured.plot.point);
}

console.log('✓ Planck and Wien, photoelectric collection, LED, superconducting phases, and atomic structure passed.');

{
  const byCode = new Map(ALL_SIMS.map(sim => [sim.code, sim]));
  assert.equal(byCode.size, ALL_SIMS.length);
  assert.equal(ALL_SIMS.length, 193);
  const primarySims = ALL_SIMS.filter(sim => !sim.supplementary);
  const supplementarySims = ALL_SIMS.filter(sim => sim.supplementary);
  assert.equal(primarySims.length, 110);
  assert.equal(supplementarySims.length, 83);
  assert.equal(supplementarySims.filter(sim => sim.code.endsWith('-zengin')).length, 30);
  const supportSims = supplementarySims.filter(sim => sim.supportOnly);
  assert.equal(supportSims.length, 20);
  for (const sim of supportSims) {
    assert.equal(sim.support, true, `${sim.code} must set support: true`);
    assert.equal(sim.supplementary, true, `${sim.code} must set supplementary: true`);
    assert.ok(sim.code.endsWith('-destek'), `${sim.code} must end with -destek`);
    assert.ok(typeof sim.supportRef === 'string' && sim.supportRef.length > 0, `${sim.code} must define supportRef`);
    assert.ok(!sim.enrichment && !sim.enrichmentOnly, `${sim.code} must stay distinct from enrichment`);
  }
  assert.deepEqual([9, 10, 11, 12].map(grade => ALL_SIMS.filter(sim => sim.grade === grade).length),
    [44, 42, 63, 44]);

  const standaloneOutcomeCodes = ['FİZ.10.1.3', 'FİZ.11.1.7', 'FİZ.11.3.3', 'FİZ.11.3.10', 'FİZ.12.2.2'];
  for (const code of standaloneOutcomeCodes) {
    assert.ok(byCode.has(code) && !byCode.get(code).supplementary, `${code} must be present as a standalone primary sim`);
  }

  const unitSizes = { 9: [4, 7, 7, 6], 10: [3, 5, 7, 7], 11: [10, 13, 10], 12: [6, 6, 7, 8] };
  for (const [grade, unitCounts] of Object.entries(unitSizes)) {
    const expected = unitCounts.flatMap((count, unit) =>
      Array.from({ length: count }, (_, index) => `FİZ.${grade}.${unit + 1}.${index + 1}`));
    const referenceCodes = primarySims
      .flatMap(curriculumCodes)
      .filter(code => code.startsWith(`FİZ.${grade}.`));
    assert.deepEqual(new Set(referenceCodes), new Set(expected));
  }
  assert.match(byCode.get('FİZ.11.1.1').title, /Serbest Düşme/);
  assert.match(byCode.get('FİZ.11.1.2').title, /Yer Çekimi İvmesi/);
  assert.match(byCode.get('FİZ.11.1.3').title, /İki Boyutta Hareket/);
  assert.equal(byCode.get('FİZ.11.1.3-egik').outcomeCode, 'FİZ.11.1.3');
  assert.match(byCode.get('FİZ.11.1.8').title, /Limit Hız/);
  assert.match(byCode.get('FİZ.11.1.9').title, /Çembersel Hareket/);
  assert.match(byCode.get('FİZ.11.1.10').title, /Viraj/);
  assert.match(byCode.get('FİZ.10.3.3').title, /Ohm/);
  assert.match(byCode.get('FİZ.11.2.6').title, /Makara/);
  assert.match(byCode.get('FİZ.11.2.7').title, /Elektromıknatıs/);
  assert.match(byCode.get('FİZ.11.2.8').title, /Tele Manyetik Kuvvet/);
  assert.match(byCode.get('FİZ.11.2.9').title, /Motor/);
  assert.match(byCode.get('FİZ.11.2.10').title, /Manyetik Akı/);

  const series = runExperiment('FİZ.10.3.5', { connection: 'series', R: 6 }).m;
  const parallel = runExperiment('FİZ.10.3.5', { connection: 'parallel', R: 6 }).m;
  assert.deepEqual(series.metrics.map(metric => Number(metric.value)), [3, 0.5, 0.5, 4]);
  assert.deepEqual(parallel.metrics.map(metric => Number(metric.value)), [1.5, 0.25, 0.125, 16]);
  const pair = runExperiment('FİZ.11.3.8', { layout: 'opposed', n: 1.35, angle: 0 }).m;
  const single = runExperiment('FİZ.11.3.8', { layout: 'single', n: 1.35, angle: 0 }).m;
  assert.equal(pair.metrics[0].value, 2);
  assert.equal(Number(pair.metrics[2].value), 0);
  assert.equal(single.metrics[0].value, 1);
  assert.ok(Number(single.metrics[2].value) < 0);
  const tilted = runExperiment('FİZ.9.1.3', { scientistIdx: 3, rampDeg: 40 }).m.plot;
  near(tilted.point.y, tilted.curveFn(40));
  assert.ok(tilted.yMax > tilted.point.y);
  const track = runExperiment('FİZ.9.2.6', { motionMode: 'auto', angleDeg: 90, duration: 10, radius: 4 }).m;
  near(Number(track.metrics[2].value), 8 * Math.PI / 10, 0.005);
  const viraj = byCode.get('FİZ.11.1.10');
  const virajModel = runExperiment(viraj.code, { activeScreen: 'model', rModel: 1.5, period: 2.0, mass: 2.0, graphMode: 'v_r' }).m;
  near(Number(virajModel.metrics[0].value), 0.5, 0.01);
  near(Number(virajModel.metrics[2].value), Math.PI * 1.5, 0.02);
  const bankedPreset = viraj.presets.find(p => p.targetScreen === 'banked');
  assert.equal(runExperiment(viraj.code, { activeScreen: 'banked', ...bankedPreset.values }).m.metrics.at(-1).value, 'Güvenli');
  const point3D = () => ({
    set(x, y, z) { Object.assign(this, { x, y, z }); }
  });
  const paint = { setHex() {} };
  const mesh = () => ({ position: point3D(), scale: {}, rotation: {}, material: { color: paint, emissive: paint } });
  const arrow = () => ({
    set(origin, delta) { this.delta = delta; }
  });
  const lens = {
    convexLens: mesh(),
    concaveLens: mesh(),
    objectCarrier: mesh(),
    objBox: mesh(),
    imgBox: mesh(),
    rayIn: arrow(),
    rayCenter: arrow(),
    rayOut: arrow(),
    rayVirtual: { visible: false, geometry: { attributes: { position: { setXYZ() {}, needsUpdate: false }, lineDistance: { setX() {}, needsUpdate: false } } } }
  };
  byCode.get('FİZ.11.3.9').update3D(null, lens, { activeScreen: 'image', lensType: 'convex', f: 1.8, dObj: 1.8, hObj: 1.2 });
  assert.equal(lens.imgBox.visible, false);
  assert.equal(lens.rayVirtual.visible, false);
  byCode.get('FİZ.11.3.9').update3D(null, lens, { activeScreen: 'image', lensType: 'convex', f: 1.8, dObj: 0.6, hObj: 1.2 });
  near(lens.objBox.position.x, -0.6);
  assert.equal(lens.imgBox.visible, true);
  assert.equal(lens.rayVirtual.visible, true);

  const sample = mesh();
  const heatRig = { items: [{ bar: sample, sample: { specificHeat: 385 } }] };
  byCode.get('FİZ.9.4.2').update3D(null, heatRig, { timeS: 0, power: 400, mass: 1 });
  near(sample.scale.y, 0.12);
  byCode.get('FİZ.9.4.2').update3D(null, heatRig, { timeS: 60, power: 400, mass: 1 });
  near(sample.scale.y, 0.12 + (1.56 - 0.12) * (24000 / 385) / (200 - 20));

  const waveRig = { geo: { attributes: { position: { count: 0 } }, computeVertexNormals() {} }, buoy: mesh() };
  const wave = { px: 0, py: 2.2, d: 3.6, lambda: 1 };
  wave.phase = Math.hypot(wave.d / 2, wave.py + 1.1) / wave.lambda - 0.25;
  byCode.get('FİZ.12.3.2').update3D(null, waveRig, wave);
  near(waveRig.buoy.position.y, 0.52 + 0.18);

  let youngProfile;
  const youngRig = {
    beam: mesh(),
    screen: mesh(),
    screenPost: mesh(),
    jaws: Array.from({ length: 3 }, mesh),
    fringePlate: { paint(_key, profile) { youngProfile = profile; } },
    readout: { sprite: mesh(), paint() {} }
  };
  for (const d of [0.14, 0.24, 0.48]) {
    const { sim, st, m } = runExperiment('FİZ.12.3.3', { d, L: 1.6, lambda: 530 });
    sim.update3D(null, youngRig, st);
    near(youngProfile.markerMm, m.plot.point.x);
    near(youngProfile.intensityAt(youngProfile.markerMm), 1);
    const dark = 1000 * st.L * Math.tan(Math.asin(st.lambda * 1e-6 / (2 * d)));
    near(youngProfile.intensityAt(dark), 0);
    near(youngRig.screen.position.x, youngRig.screenPost.position.x);
    const [left, center, right] = youngRig.jaws;
    assert.ok(left.position.z + left.scale.z / 2 < center.position.z - center.scale.z / 2);
    assert.ok(right.position.z - right.scale.z / 2 > center.position.z + center.scale.z / 2);
  }

  const conductionRig = {
    rMats: [], wireGroups: { series: {}, parallel: {}, mixed: {} }, paths: { series: [[]] },
    carriers: [mesh(), mesh()],
    elecCell: {},
    readout: { paint() {} },
    samplePath: (path, u) => [u, 0]
  };
  const conduction = byCode.get('FİZ.10.3.2');
  conduction.update3D(null, conductionRig, { V: 12, R: 6, medium: 'metal', t: 1 });
  const start = conductionRig.carriers[0].position.x;
  conduction.update3D(null, conductionRig, { V: 12, R: 6, medium: 'metal', t: 2 });
  assert.ok(conductionRig.carriers[0].position.x < start);
  const electrolyte = { V: 12, R: 6, medium: 'electrolyte', t: 0.2 };
  conduction.update3D(null, conductionRig, electrolyte);
  const ionPositions = conductionRig.carriers.map(ion => ion.position.x);
  conduction.update3D(null, conductionRig, { ...electrolyte, t: 0.4 });
  assert.equal(conductionRig.elecCell.visible, true);
  assert.equal(conductionRig.wireGroups.series.visible, false);
  assert.ok(conductionRig.carriers[0].position.x > ionPositions[0]);
  assert.ok(conductionRig.carriers[1].position.x < ionPositions[1]);

  const protectionRig = { lever: mesh(), ammeterNeedle: mesh(), statusLight: mesh() };
  const breaker = byCode.get('FİZ.10.3.6');
  breaker.update3D(null, protectionRig, { oven: 0, iron: 0, kettle: 0, I_fuse: 16, shortCircuit: 0 });
  const zero = protectionRig.ammeterNeedle.rotation.z;
  breaker.update3D(null, protectionRig, { oven: 0, iron: 0, kettle: 0, I_fuse: 16, shortCircuit: 1 });
  near(protectionRig.ammeterNeedle.rotation.z, zero);

  // Verify fixed-dt RK4 motor torque FPS independence (BUL-006)
  const simMotor = byCode.get('FİZ.11.2.9');
  const runAtFps = (fps) => {
    const st = { t: 0, ...Object.fromEntries(simMotor.controls.map(c => [c.id, c.default])) };
    simMotor.init(st);
    const dt = 1 / fps;
    for (let i = 0; i < fps * 2; i++) {
      st.t += dt;
      simMotor.update(st, dt);
    }
    return st.theta;
  };
  const theta30 = runAtFps(30);
  const theta144 = runAtFps(144);
  assert.ok(Math.abs(theta30 - theta144) / Math.max(1e-6, Math.abs(theta144)) < 0.002, `Motor FPS drift too high: ${theta30} vs ${theta144}`);

  // Verify 1kg water phase reaches full steam above 1800 kJ (BUL-005)
  const phaseFull = solveWaterPhase(1.0, 3500);
  assert.equal(phaseFull.fSteam, 1);
  assert.ok(phaseFull.T > 100);

  // Verify enrichment & FBAB skill tags (BUL-012, BUL-013, BUL-014)
  for (const removed of ['FİZ.10.3-joule', 'FİZ.12.4.9', 'FİZ.11.2.11-faz', 'FİZ.11.3.8-tayf']) {
    assert.equal(byCode.has(removed), false);
  }
  assert.equal(byCode.get('FİZ.10.3.4-lamba')?.supplementary, true);
  for (const code of ['FİZ.11.1.1', 'FİZ.11.1.1-vakum', 'FİZ.11.1.2', 'FİZ.11.1.2-dusey',
    'FİZ.11.1.3', 'FİZ.11.1.3-egik', 'FİZ.11.1.8']) {
    const sim = byCode.get(code);
    assert.equal(sim.grade, 11);
    assert.ok(curriculumCode(sim).startsWith('FİZ.11.1.'));
  }
  assert.ok(byCode.get('FİZ.9.2.4').skill.startsWith('FBAB'));

  const timeModel = {
    code: 'TIME-TEST',
    title: 'Hareket modeli',
    controls: [{ id: 'a', label: 'İvme', min: 0, max: 8, step: 2, default: 4, unit: 'm/s²' }],
    init(state) { state.v = 0; },
    update(state, dt) { state.v += state.a * dt * 1e-7; },
    measure(state) {
      return { metrics: [{ label: 'Hız', value: state.v.toExponential(3), unit: 'm/s' }] };
    }
  };
  const directions = new Set();
  for (const attempt of [0, 1]) {
    const questions = generateYksQuestionsForSim(timeModel, {}, attempt);
    assert.equal(questions.length, 1);
    const [question] = questions;
    const inputs = question.question.match(/(2|6) m\/s² yerine (2|6) m\/s²/);
    assert.ok(inputs && inputs[1] !== inputs[2]);
    const increasing = inputs[1] === '2';
    directions.add(increasing);
    assert.equal(question.options[question.correct], increasing ? 'Artar' : 'Azalır');
    assert.match(question.question, /1 s sonra/);
    assert.match(question.explain, increasing ? /2,000e-7.*6,000e-7/ : /6,000e-7.*2,000e-7/);
  }
  assert.equal(directions.size, 2);

  console.log('✓ Curriculum bindings, corrected models and 3D measurement consistency passed.');
}

console.log('\n==============================================================');
console.log(`Total Verified Simulations: ${ALL_SIMS.length}`);
console.log('Counts by Grade:', gradeCounts);
console.log(`Passed: ${ALL_SIMS.length - failures} | Failed: ${failures}`);
console.log('==============================================================');

if (failures > 0) process.exit(1);
console.log('2D rendering and physics regression checks passed.');
