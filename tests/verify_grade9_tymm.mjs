import { UNIT_PROJECTS, prepareTrial } from '../src/sims/grade9/unit_projects.js';
import { createFairStore, portfolioHTML, STATIONS } from '../src/core/science_fair.js';
import { studySheet, saveStudy, restoreStudy } from '../src/core/study_sheet.js';
import { createSocraticMissionsController } from '../src/core/socratic_missions.js';
import assert from 'node:assert/strict';
import { GRADE9_SIMS } from '../src/sims/grade9/index.js';
import { floatingCup } from '../src/sims/grade9/support_tymm.js';
import { barometerTube } from '../src/sims/grade9/fluids.js';

const byCode = new Map(GRADE9_SIMS.map(sim => [sim.code, sim]));
const primarySims = GRADE9_SIMS.filter(sim => !sim.supplementary);
const supplementarySims = GRADE9_SIMS.filter(sim => sim.supplementary);
const expected = [4, 7, 7, 6].flatMap((count, unit) =>
  Array.from({ length: count }, (_, index) => `FİZ.9.${unit + 1}.${index + 1}`));
const expectedSupplementary = [
  'FİZ.9.1.1-yontem',
  'FİZ.9.2.1-kumpas',
  'FİZ.9.2.4-destek',
  'FİZ.9.2.4-zengin',
  'FİZ.9.2.6-destek',
  'FİZ.9.2.6-zengin',
  'FİZ.9.3.2-uboru',
  'FİZ.9.3.4-manometre',
  'FİZ.9.3.5-destek',
  'FİZ.9.3.5-tasirma',
  'FİZ.9.3.5-zengin',
  'FİZ.9.3.7-destek',
  'FİZ.9.3.7-kanat',
  'FİZ.9.3.7-zengin',
  'FİZ.9.4.1-genlesme',
  'FİZ.9.4.2-zengin',
  'FİZ.9.4.3-destek',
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
assert.equal(fish.measure().metrics.at(-1).value, '≈ %22.0');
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
const parkCheck = experiment('2.7', { selected: 'ferris', trailMode: 'focus' });
assert.ok(parkCheck.measure().plot && parkCheck.measure().plot.title.includes('Nitel'));
assert.equal(parkCheck.measure().metrics[0].value, 'Dönme Dolap');
parkCheck.state.classification = 'donme';
parkCheck.sim.onControlChange(parkCheck.state, 'classification');
assert.equal(parkCheck.measure().metrics[2].value, 'Doğru');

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

function investigation(code) {
  const { sim, state, measure } = experiment('1.' + code);
  state.activeScreen = sim.screens[0].id;
  const controller = createSocraticMissionsController({ getActiveSim: () => sim, getSimState: () => state });
  const sheet = () => studySheet(sim, state);
  const set = (id, value) => {
    state[id] = value;
    sim.onControlChange(state, id);
  };
  const check = () => controller.checkMissionLive(measure());
  const finish = () => {
    assert.equal(sheet().missing, '');
    sheet().answers.fill('  ');
    assert.equal(check(), null);
    sheet().answers.fill('Gözlemimi örneklerle açıkladım.');
    assert.match(sheet().text(), /Gözlemimi örneklerle/);
    assert.equal(check().code, sim.code);
    assert.equal(check(), null);
  };
  return { state, set, sheet, check, finish };
}

{
  const { state, set, sheet, check, finish } = investigation(1);
  set('stringLen', 30);
  assert.equal(check(), null);
  sheet().captureMeasurement();
  sheet().captureMeasurement();
  assert.equal(sheet().evidence.length, 2);
  set('worldIdx', 3);
  set('tempC', 80);
  sheet().captureMeasurement();
  state.activeScreen = 'synthesis';
  assert.ok(sheet().missing);
  set('coreChoice', 3);
  assert.equal(sheet().missing, '');
  finish();
}

{
  const { state, set, sheet, check, finish } = investigation(2);
  assert.equal(check(), null);
  state.inspectedParts = new Set(['0:cam', '0:chip', '1:mag']);
  sheet().captureMeasurement();
  set('deviceIdx', 4);
  sheet().captureMeasurement();
  state.activeScreen = 'classify';
  for (const i of [0, 1, 2]) {
    set('caseIdx', i);
    assert.equal(state.guessBranch, -1);
    assert.ok(sheet().missing);
    set('guessBranch', i);
  }
  assert.equal(sheet().missing, '');
  finish();
}

{
  const { state, set, sheet, check, finish } = investigation(3);
  set('scientistIdx', 5);
  set('lightFreq', 80);
  assert.equal(check(), null);
  sheet().captureMeasurement();
  set('lightFreq', 90);
  sheet().captureMeasurement();
  assert.ok(sheet().missing);
  set('scientistIdx', 0);
  sheet().captureMeasurement();
  state.activeScreen = 'compare';
  assert.match(sheet().text(), /İbnülheysem/);
  finish();
}

{
  const { state, set, sheet, check, finish } = investigation(4);
  assert.equal(check(), null);
  sheet().captureMeasurement();
  set('missionIdx', 2);
  sheet().captureMeasurement();
  state.activeScreen = 'career';
  assert.ok(sheet().missing);
  state.solvedCards = new Set([0, 2, 3]);
  assert.equal(sheet().missing, '');
  assert.match(sheet().text(), /TENMAK/);
  finish();
}


// Reopen each station from serialized data. A draft must not silently change the submitted page.
{
  function memoryStorage() {
    const items = new Map();
    return {
      getItem: key => items.get(key),
      setItem: (key, value) => items.set(key, value),
      removeItem: key => items.delete(key)
    };
  }
  const session = memoryStorage();
  const local = memoryStorage();
  let store = createFairStore(session, local);
  assert.equal(store.count, 0);
  for (const { index, code } of STATIONS) {
    assert.equal(store.next.code, code);
    const { sim, state } = experiment('1.' + (index + 1));
    state.activeScreen = sim.screens[0].id;
    const work = () => studySheet(sim, state);
    assert.equal(store.submit(code, work()), false);
    if (index === 0) {
      state.stringLen = 30;
      state.solvedWorlds = new Set(['muzik', 'kimya']);
      work().captureMeasurement();
      state.worldIdx = 3;
      work().captureMeasurement();
      state.coreChoice = 3;
      state.activeScreen = 'synthesis';
    } else if (index === 1) {
      state.inspectedParts = new Set(['0:cam', '0:chip', '1:mag']);
      work().captureMeasurement();
      state.deviceIdx = 4;
      work().captureMeasurement();
      state.solvedCases = new Set([0, 1, 2]);
      state.activeScreen = 'classify';
    } else if (index === 2) {
      state.scientistIdx = 0;
      work().captureMeasurement();
      state.scientistIdx = 3;
      work().captureMeasurement();
      state.activeScreen = 'compare';
    } else {
      state.missionIdx = 0;
      work().captureMeasurement();
      state.missionIdx = 2;
      work().captureMeasurement();
      state.solvedCards = new Set([0, 2, 3]);
      state.activeScreen = 'career';
    }
    work().answers.fill('Deneme <b> & Türkçe ' + index);
    saveStudy(sim, state, store);
    store = createFairStore(session, local);
    const { values } = store.data.drafts[code];
    const reopened = experiment('1.' + (index + 1), { ...values, activeScreen: values.screen }).state;
    restoreStudy(sim, reopened, store);
    const page = studySheet(sim, reopened);
    assert.deepEqual(page.evidence, work().evidence);
    assert.deepEqual(page.answers, work().answers);
    assert.ok(store.submit(code, page, index ? 'Bağlantım ' + index : ''));
    page.answers[0] = 'Yeni taslak';
    assert.notEqual(store.data.entries[code].answers[0], page.answers[0]);
    assert.equal(store.count, index + 1);
  }
  assert.equal(store.next, undefined);
  assert.equal(createFairStore(memoryStorage(), local).count, 0);
  store.data.author = 'Ada </div><script>test</script>';
  store.data.reflection = 'Gözlemlerimi karşılaştırdım.';
  store.remember(true);
  const persisted = createFairStore(memoryStorage(), local);
  assert.equal(persisted.count, 4);
  const html = portfolioHTML(persisted.data);
  assert.equal(html.match(/<section>/g).length, 4);
  assert.match(html, /Bağlantım 3/);
  assert.match(html, /Deneme &lt;b&gt; &amp; Türkçe 2/);
  assert.match(html, /Gözlemlerimi karşılaştırdım/);
  assert.doesNotMatch(html, /<script>/);
  persisted.clear();
  assert.equal(createFairStore(session, local).count, 0);

  for (const project of UNIT_PROJECTS) {
    const { unit, stations } = project;
    assert.equal(stations.length, unit === 4 ? 6 : 7);
    const projectStore = createFairStore(session, local, project);
    assert.equal(projectStore.count, 0);
    for (const station of stations) {
      const { code, index } = station;
      const { sim, state } = experiment(unit + '.' + (index + 1));
      assert.equal(sim.code, code);
      assert.equal(sim.projectUnit, unit);
      assert.equal(projectStore.next.code, code);
      const work = () => studySheet(sim, state);
      assert.ok(work().missing);
      assert.equal(projectStore.submit(code, work()), false);
      for (const trial of work().trials) {
        assert.ok(work().missing);
        prepareTrial(sim, state, trial);
        assert.equal(work().capture, trial.label, code);
        work().captureMeasurement();
        work().captureMeasurement();
      }
      assert.equal(work().missing, '');
      assert.equal(work().evidence.length, station.trials.length);
      assert.doesNotMatch(work().evidence.join(' '), /undefined|NaN|Infinity/);
      if (code === 'FİZ.9.3.5') {
        assert.match(work().evidence[0], /10\.00/);
        prepareTrial(sim, state, { values: { ...work().trials.at(-1).values, rhoFluid: 800 } });
        work().captureMeasurement();
        assert.match(work().evidence.at(-1), /16\.00/);
      }
      if (code === 'FİZ.9.4.4') assert.match(work().evidence.at(-1), /41\.8/);
      if (code === 'FİZ.9.2.7') assert.equal(state.selected, 'wheel');
      assert.equal(work().ready, false);
      work().answers.fill('Kararım <b> ' + code);
      if (index) {
        assert.ok(station.bridge);
        assert.equal(projectStore.submit(code, work()), false);
        assert.equal(createFairStore(memoryStorage(), local, project).submit(code, work(), 'Bağ'), false);
      }
      saveStudy(sim, state, projectStore);
      const restored = createFairStore(session, local, project);
      const reopened = experiment(unit + '.' + (index + 1), restored.data.drafts[code].values);
      restoreStudy(sim, reopened.state, restored);
      const page = studySheet(sim, reopened.state);
      assert.deepEqual(page.evidence, work().evidence);
      assert.equal(page.ready, true);
      const cited = index ? projectStore.data.entries[stations[index - 1].code].evidence.at(-1) : '';
      if (index) assert.equal(projectStore.submit(code, page, 'Bağlantı', 'Başka istasyon'), false);
      assert.ok(projectStore.submit(code, page, index ? 'Bağlantı ' + index : '', cited));
    }
    assert.equal(projectStore.next, undefined);
    assert.equal(projectStore.count, stations.length);
    const report = portfolioHTML(projectStore.data, project);
    assert.ok(report.includes(project.product));
    assert.equal(report.match(/<section>/g).length, stations.length);
    assert.equal(report.match(/Önceki istasyondan seçtiğim kanıt/g).length, stations.length - 1);
    assert.match(report, /Kararım &lt;b&gt;/);
    assert.ok(report.includes('Bağlantı ' + (stations.length - 1)));
    assert.doesNotMatch(report, /undefined|FİZİK BİLİM ŞENLİĞİ/);
    projectStore.remember(true);
  }
  createFairStore(session, local, UNIT_PROJECTS[1]).clear();
  assert.deepEqual(UNIT_PROJECTS.map(project => createFairStore(session, local, project).count), [7, 0, 6]);
  assert.equal(createFairStore(session, local).count, 0);
  assert.ok(supplementarySims.every(sim => !sim.projectUnit));
}

// The collected water is a history, not an endless source at equilibrium.
{
  const sim = byCode.get('FİZ.9.3.5-destek');
  const st = { coins: 0, cupMassG: 20, coinMassG: 8, cupAreaCm2: 25 };
  sim.init(st);
  const set = (key, value) => {
    st[key] = value;
    sim.onControlChange(st, key);
  };
  function settle(expected) {
    for (let i = 0; i < 120; i++) sim.update(st, 1 / 60);
    assert.equal(floatingCup(st).collected, expected);
    assert.deepEqual(st.cupDrops, []);
    assert.equal(Number(sim.measure(st).row[4]), expected);
  }
  settle(20);
  set('coins', 5);
  sim.update(st, 0.16);
  assert.ok(floatingCup(st).drops.length);
  assert.equal(floatingCup(st).collected, 20);
  const paused = JSON.stringify(st);
  sim.update(st, 0);
  assert.equal(JSON.stringify(st), paused);
  settle(60);
  set('cupAreaCm2', 40);
  assert.equal(floatingCup(st).hSubCm, 1.5);
  assert.deepEqual(st.cupDrops, []);
  set('coins', 2);
  assert.equal(floatingCup(st).deficit, 24);
  settle(60);
  set('coins', 5);
  assert.deepEqual(st.cupDrops, []);
  set('coins', 6);
  assert.equal(st.cupDrops.reduce((n, d) => n + d.ml, 0), 8);
  set('coins', 7);
  settle(76);
  set('coins', 0);
  sim.init(st);
  settle(20);
  set('coinMassG', 15);
  set('cupMassG', 40);
  set('coins', 20);
  settle(340);
  for (let i = 0; i < 3600; i++) sim.update(st, 1 / 60);
  assert.deepEqual(floatingCup(st).drops, []);
  assert.equal(floatingCup(st).collected, 340);
}

console.log('Grade 9 TYMM inventory, four unit portfolios, unit 1 investigations, vector zero, circular motion, barometry, buoyancy, Venturi and thermal regression checks passed.');
