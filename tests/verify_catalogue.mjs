import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { ALL_SIMS } from '../src/sims/index.js';
import { curriculumLabel, EXPERIMENT_TRACKS } from '../src/sims/meta_helpers.js';
import { SIM_CATALOG_MANIFEST } from '../src/sims/catalog_manifest.js';
import { LAB_STATION_APPARATUS } from '../src/core/lab_station_apparatus.js';
import { catalogueViewLabel, createCatalogueMatcher } from '../src/core/catalogue.js';
import { decodeSimURL } from '../src/core/lab_tools.js';
import { getHydratedLabData } from '../data/lab_data.js';
import { bankedTurnBalance, barometerColumn, baseExcitationResponse, CONST, workbenchForces } from '../src/core/math.js';

let seed = 0x5dbead89;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 2 ** 32;
}

function randomControl(control) {
  if (control.type === 'select') return control.options[Math.floor(random() * control.options.length)].value;
  const step = control.step || (control.max - control.min) / 12;
  const position = Math.floor(random() * (1 + Math.round((control.max - control.min) / step)));
  return Number(Math.min(control.max, control.min + position * step).toPrecision(13));
}

const report = [];
const failures = [];
const terminalSpeed = ALL_SIMS.find(sim => sim.code === 'FİZ.11.1.8');
for (const query of ['FİZ.11.1.8', 'FIZ.11.1.8', 'FIZ.10.1.7', 'limit hiz', 'Limit Hız']) {
  assert.ok(createCatalogueMatcher(query)(terminalSpeed), `Catalogue could not resolve ${query}`);
}
assert.ok(!createCatalogueMatcher('buhar basıncı')(terminalSpeed));
assert.equal(catalogueViewLabel(terminalSpeed), '2B + 3B');

const catalogueByCode = new Map(SIM_CATALOG_MANIFEST.map(sim => [sim.code, sim]));
for (const sim of ALL_SIMS.filter(s => s.supplementary)) {
  const tracks = EXPERIMENT_TRACKS.filter(({ key }) => sim[key]);
  assert.equal(tracks.length, 1, sim.code + ' needs exactly one supplementary track');
  assert.equal(curriculumLabel(sim), tracks[0].label);
  assert.equal(curriculumLabel(catalogueByCode.get(sim.code)), tracks[0].label);
}
for (const { key, label } of EXPERIMENT_TRACKS) {
  const matches = createCatalogueMatcher(label);
  for (const sim of ALL_SIMS) assert.equal(matches(sim), !!sim[key], sim.code + ' · ' + label);
}
assert.equal(curriculumLabel(catalogueByCode.get('FİZ.9.2.1-kumpas')), 'Derinleşme');
assert.equal(curriculumLabel(catalogueByCode.get('FİZ.10.1.3-fren')), 'Zenginleştirme');
assert.equal(curriculumLabel(catalogueByCode.get('FİZ.9.2.4-destek')), 'Destekleme');

const apparatusCodes = new Set();
for (const [grade, apparatus] of Object.entries(LAB_STATION_APPARATUS)) {
  for (const { code, label } of apparatus) {
    assert.equal(ALL_SIMS.find(sim => sim.code === code)?.grade, Number(grade), label);
    assert.ok(!apparatusCodes.has(code), `Duplicate apparatus link: ${code}`);
    apparatusCodes.add(code);
  }
}
assert.equal(apparatusCodes.size, 16);
assert.ok(apparatusCodes.has('FİZ.10.1.2') && apparatusCodes.has('FİZ.10.2.4') && apparatusCodes.has('FİZ.10.4.5') && apparatusCodes.has('FİZ.10.3.3'));
assert.ok(apparatusCodes.has('FİZ.11.1.3-egik') && apparatusCodes.has('FİZ.11.1.8'));

for (const grade of getHydratedLabData().siniflar) {
  for (const device of grade.cihazlar) {
    const primary = ALL_SIMS.find(sim => sim.code === device.primaryCode);
    assert.equal(String(primary?.grade), grade.id);
    assert.equal(device.unite, primary.theme);
    assert.ok(device.simulasyonlar.some(sim => sim.code === primary.code));
  }
}
globalThis.window = { location: { search: '?gorunum=katalog', hash: '#sim=FIZ.11.1.8&view=3d' } };
try {
  assert.deepEqual(decodeSimURL(), { code: 'FIZ.11.1.8', overrides: {}, viewMode: '3d', poe: false });
  window.location.search = '?sim=FIZ.9.2.4';
  assert.equal(decodeSimURL().code, 'FIZ.9.2.4');
} finally {
  delete globalThis.window;
}

for (const sim of ALL_SIMS) {
  assert.ok(sim.supports3D, sim.code + ' must expose 3D');
  for (const method of ['render2D','setup3D','update3D']) assert.equal(typeof sim[method], 'function', sim.code + ' ' + method);
  const summary = { code: sim.code, title: sim.title, grade: sim.grade, cases: 0, measurements: 0, graphs: 0 };
  report.push(summary);

  const defaults = Object.fromEntries(sim.controls.map(control => [control.id, control.default]));
  const testCases = [
    {},
    ...(sim.presets?.map(preset => preset.values) || []),
    ...sim.controls.flatMap(control => control.type === 'select'
      ? control.options.map(({ value }) => ({ [control.id]: value }))
      : [{ [control.id]: control.min }, { [control.id]: control.max }]),
    ...Array.from({ length: 16 }, () => Object.fromEntries(sim.controls.map(control => [control.id, randomControl(control)])))
  ];
  for (const overrides of testCases) {
    for (const { id: activeScreen } of sim.screens || [{}]) {
      const state = { t: 0, syncUI() {}, ...defaults, ...overrides, activeScreen };
      summary.cases++;
      try {
        sim.init?.(state);
        for (const frame of [0, 6, 60, 240, 720]) {
          while (!state.finished && state.t < (frame - 0.5) / 60) {
            state.t += 1 / 60;
            sim.update?.(state, 1 / 60);
          }
          const measurement = sim.measure(state);
          summary.measurements++;
          assert.equal(measurement.headers.length, measurement.row.length, 'measurement column count');
          assert.ok(measurement.metrics.every(({ value }) =>
            value != null && (typeof value !== 'number' || Number.isFinite(value)) && !/\b(?:NaN|undefined)\b/.test(String(value))
          ), 'non-finite measurement');

          for (const graph of [measurement.plot, ...(measurement.plots || [])].filter(Boolean)) {
            const { point, xMin, xMax, yMin, yMax } = graph;
            if (!point) continue;
            summary.graphs++;
            assert.ok([point.x, point.y, xMin, xMax, yMin, yMax].every(Number.isFinite), 'non-finite plot point or bounds');
            assert.ok(point.x >= xMin - 1e-6 && point.x <= xMax + 1e-6
              && point.y >= yMin - 1e-6 && point.y <= yMax + 1e-6, 'live point outside bounds');
            const predictions = [graph.curveFn?.(point.x), graph.secondaryFn?.(point.x)].filter(Number.isFinite);
            const tolerance = Math.max(1e-8, Math.abs(point.y) * 0.005);
            assert.ok(!predictions.length || predictions.some(y => Math.abs(y - point.y) <= tolerance),
              'live point differs from the displayed model');
          }
        }
      } catch (error) {
        failures.push(`${sim.code} ${activeScreen || ''} ${JSON.stringify(overrides)} ${error.message}`);
      }
    }
  }
}

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);
const balance = bankedTurnBalance({ theta: 25, r: 40, v: 13.66, muS: 0 });
assert.equal(balance.slips, false);
near(balance.idealSpeed ** 2 / 40, CONST.g * Math.tan(25 * Math.PI / 180));
assert.equal(bankedTurnBalance({ theta: 25, r: 40, v: 30, muS: 0.2 }).slips, true);
const work = workbenchForces({ theta: 20, F: 20, m: 10, mu: 0.4, v: 0 });
near(work.friction, -20 * Math.cos(20 * Math.PI / 180));
near(work.fNet, 0);
const water = barometerColumn({ altitude: 5000, fluidRho: 1000, tiltDeg: 35 });
near(water.pressure, CONST.P_atm * Math.exp(-5000 / 8400));
near(water.length * Math.cos(35 * Math.PI / 180), water.height);
const normal = baseExcitationResponse(0.12, 1.8, 1.8, false);
near(normal.amplitude, 0.12 / 0.16);
near(normal.phase, Math.PI / 2);
assert.ok(baseExcitationResponse(0.12, 1.8, 1.8, true).amplitude < normal.amplitude);

const launcher = ALL_SIMS.find(item => item.code === 'FİZ.12.2.3');
const launchState = { k: 120, m: 1.5, x0: 0.40, tLaunch: 0.20 };
const held = launcher._springLaunch(launchState);
near(held.xPhys, -0.40);
near(held.ek, 0);
near(held.ep, 9.6);
const launched = launcher._springLaunch({ ...launchState, tLaunch: 0.8 });
near(launched.springEnd, 0);
near(launched.ek, 9.6);
assert.ok(launched.xPhys > 0 && launched.detached);

const slider = ALL_SIMS.find(item => item.code === 'FİZ.12.2.4');
const iceState = { m: 4, muK: 0.10, v0: 8, tSlide: 8 / (0.10 * CONST.g) };
const stopped = slider._frictionSlide(iceState);
near(stopped.vCurr, 0);
near(stopped.xPhys, 64 / (0.20 * CONST.g));
near(stopped.eHeat, 128);

if (process.env.SIM_CATALOGUE_RESULT) {
  writeFileSync(process.env.SIM_CATALOGUE_RESULT, JSON.stringify(report, null, 2));
}
const total = key => report.reduce((sum, item) => sum + item[key], 0);
console.log(`${report.length} experiments, ${total('cases')} cases, ${total('measurements')} measurements, ${total('graphs')} live plot checks.`);
assert.equal(failures.length, 0, failures.slice(0, 12).join('\n'));
