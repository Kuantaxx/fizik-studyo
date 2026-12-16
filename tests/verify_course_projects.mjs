import assert from 'node:assert/strict';
import { ALL_SIMS, COURSE_PROJECTS } from '../src/sims/index.js';
import { prepareCourseTrial } from '../src/sims/course_projects.js';
import { studySheet, saveStudy, restoreStudy } from '../src/core/study_sheet.js';
import { createFairStore, portfolioHTML } from '../src/core/science_fair.js';

const counts = { '10.1': 3, '10.2': 5, '10.3': 7, '10.4': 7, '11.1': 10, '11.2': 13, '11.3': 10,
  '12.1': 6, '12.2': 6, '12.3': 7, '12.4': 8 };
assert.deepEqual(COURSE_PROJECTS.map(p => p.id), Object.keys(counts));
const memory = new Map();
const session = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };
const prompts = new Set();
let observations = 0;
for (const project of COURSE_PROJECTS) {
  const { id, stations } = project;
  assert.equal(stations.length, counts[id]);
  assert.ok(project.closing && project.product && project.brief);
  const store = createFairStore(session, null, project);
  assert.equal(store.count, 0);
  for (const [i, station] of stations.entries()) {
    const { code } = station;
    assert.equal(code, 'FİZ.' + id + '.' + (i + 1));
    assert.equal(store.next.code, code);
    const sim = ALL_SIMS.find(s => s.code === code);
    const state = { t: 0 };
    const sheet = () => studySheet(sim, state);
    const { trials, prompts: questions } = sheet();
    assert.ok(station.brief && trials.length >= 2 && questions[1]);
    assert.ok(!prompts.has(questions[1]), code);
    prompts.add(questions[1]);
    sheet().answers.fill('Yorumum <b> ' + code);
    const results = new Set();
    for (const trial of trials) {
      assert.equal(store.submit(code, sheet()), false);
      for (const control of sim.controls) {
        const value = trial.values[control.id];
        if (control.options) assert.ok(control.options.some(o => o.value === value), code);
        if (control.min != null) assert.ok(value >= control.min && value <= control.max, code);
      }
      state.activeScreen = trial.screen;
      prepareCourseTrial(sim, state, trial);
      assert.equal(sheet().capture, trial.label, code);
      results.add(sheet().observe());
      sheet().captureMeasurement();
      sheet().captureMeasurement();
      observations++;
    }
    assert.ok(results.size >= 2, code);
    assert.equal(sheet().evidence.length, trials.length);
    assert.doesNotMatch(sheet().evidence.join(' '), /undefined|NaN|Infinity/);
    saveStudy(sim, state, store);
    const restored = createFairStore(session, null, project);
    const reopened = { ...state };
    restoreStudy(sim, reopened, restored);
    const page = studySheet(sim, reopened);
    assert.deepEqual(page.evidence, sheet().evidence);
    assert.equal(page.ready, true);
    const cited = i ? store.data.entries[stations[i - 1].code].evidence.at(-1) : '';
    if (i) {
      assert.ok(station.bridge);
      assert.equal(createFairStore(null, null, project).submit(code, page, 'Bağ', cited), false);
      assert.equal(store.submit(code, page, '', cited), false);
      assert.equal(store.submit(code, page, 'Bağ', 'Başka ölçüm'), false);
    }
    assert.ok(store.submit(code, page, i ? 'Bağlantım' : '', cited));
  }
  assert.equal(store.next, undefined);
  const report = portfolioHTML(store.data, project);
  assert.ok(report.includes(project.product));
  assert.equal(report.match(/Önceki istasyondan seçtiğim kanıt/g).length, stations.length - 1);
  assert.match(report, /Yorumum &lt;b&gt;/);
}
assert.equal(prompts.size, 82);
console.log('10–12. sınıf · 11 portfolyo, 82 istasyon, ' + observations + ' gözlem doğrulandı.');
