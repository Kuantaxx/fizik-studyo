// Regression examples from docs/denetim-2026-12-17/Rapor.md
import assert from 'node:assert/strict';
import { createFairStore, PROJECTS } from '../src/core/science_fair.js';
import { TimelineRecorder } from '../src/core/sim_enhancements.js';
import { ALL_SIMS } from '../src/sims/index.js';
import { createSocraticMissionsController } from '../src/core/socratic_missions.js';

function experiment(id) {
  const sim = ALL_SIMS.find(s => s.code === 'FİZ.' + id);
  const state = { t: 0, ...Object.fromEntries(sim.controls.map(c => [c.id, c.default])) };
  sim.init?.(state);
  const ctrl = createSocraticMissionsController({ getActiveSim: () => sim, getSimState: () => state });
  const measure = changes => sim.measure(Object.assign(state, changes));
  const record = changes => Boolean(ctrl.checkMissionLive(measure(changes)));
  return { sim, measure, record, ctrl, mission: ctrl.missionFor(sim.code) };
}
const missions = createSocraticMissionsController();
for (const sim of ALL_SIMS) {
  const mission = missions.missionFor(sim.code);
  assert.ok(sim.study || (mission && !mission.study), `Empty task mode: ${sim.code}`);
}
for (const [code, attempt, solution] of [
  ['9.2.1-kumpas', { object: 'wire', tool: 'micrometer', sizeMm: 2.73, jawMm: 2.74 }, { jawMm: 2.73 }],
  ['9.2.6-destek', { dx: 10, dy: 0, returnStart: 'yes' }, { dx: 60 }],
  ['9.4.3-destek', { material: 'al' }, { material: 'iron' }],
  ['10.2.1-destek', { forceN: 40, distM: 5 }, { massKg: 4 }],
  ['10.3.2-destek', { volt: 6, res: 6 }, { volt: 12, res: 12 }],
  ['11.1.2-destek', { timeS: 3, gVal: 1.6 }, { gVal: 10 }],
  ['11.2.11-ozinduksiyon', { resistance: 4 }, { resistance: 8, inductance: 4 }],
  ['11.3.1-golge', { mode: 'point' }, { mode: 'spherical', rSource: 1.5, rObj: 0.8, dSrcObj: 2.8, dObjScr: 5.2 }],
  ['11.3.5-destek', { thetaI: 0 }, { thetaI: 45, n2: 1.8 }],
  ['12.4.7-rutherford', { foilZ: '29' }, { foilZ: '79', energyMeV: 8 }]
]) {
  const { record } = experiment(code);
  assert.equal(record({}), false, code + ' initial state');
  assert.equal(record(attempt), false, code + ' incorrect measurement');
  assert.equal(record(solution), true, code + ' solution');
}
const v = experiment('9.2.4-destek');
assert.equal(v.record({ ay: 0, bx: 2, by: 0 }), false, 'B01 parallel');
assert.equal(v.record({ ax: 0, bx: 5 }), false);
assert.equal(v.record({ ax: -3, bx: 0, by: 4 }), true);
const race = experiment('10.1.3-zengin');
assert.equal(race.record({ aB: 3, timeS: 6 }), false);
assert.equal(race.record({ xA0: 16, timeS: 8, vB0: 0 }), false, 'B02 same position');
assert.equal(race.record({ xA0: 20, vB0: 2 }), true);
const rotor = experiment('11.1.9-silindir');
assert.equal(rotor.record({ r: 5, mu: 0.25, omega: 2.8 }), false);
assert.equal(rotor.record({ omega: 2.9 }), true, 'B03 unrounded boundary');
const transistor = experiment('12.4.4-zengin');
assert.equal(transistor.record({ vbb: 0.8, rbKohm: 120, beta: 40 }), false);
assert.equal(transistor.record({ vbb: 0.4 }), true);
for (const code of ['10.3.3-direnc','10.3.5-zengin','11.2.11-ray','12.1.1-destek','11.1.3-egik','12.2.1-destek','9.2.4-destek']) {
  const { title, brief } = experiment(code).mission;
  assert.doesNotMatch(title + brief, /[=×·]|45°|3–4–5|F\/x|eşitleyerek/);
}
const lamp = experiment('10.3.4-olcum');
const reading = lamp.measure({ wiring: 'voltmeter_series' });
assert.equal(reading.metrics[2].unit, 'µW');
assert.ok(Math.abs(Number(reading.metrics[2].value) - 17.24) < 0.1);
assert.ok(Number(reading.row.at(-1)) > 0);
assert.equal(lamp.record({}), true);
const balance = experiment('12.1.1-destek');
assert.notEqual(balance.measure({}).metrics.at(-1).value, 'DENGEDE');
assert.equal(balance.record({ fLeft: 20, dLeft: 3, fRight: 30, dRight: 2 }), true);
const fork = experiment('10.4.6-ses');
assert.equal(fork.record({ expMode: 'resonance', freq1: 500, freq2: 500 }), false);
assert.equal(fork.record({ freq1: 510, freq2: 530 }), false);
assert.equal(fork.record({ freq2: 520 }), true);
const turn = experiment('11.1.10-yatay');
assert.equal(turn.record({ v: 21 }), false);
assert.equal(turn.record({ v: 21 }), false);
assert.equal(turn.record({ v: 12, r: 60 }), false);
turn.ctrl.clearMissionEvidence();
assert.equal(turn.record({ v: 16, r: 50 }), false);
assert.equal(turn.record({ v: 21 }), true);
const wing = experiment('9.3.7-zengin');
assert.equal(wing.record({ aspectRatio: 14, aoa: 8 }), false);
assert.equal(wing.record({ aspectRatio: 16, aoa: 6 }), true);
const lampUse = experiment('10.2.5-zengin');
assert.equal(lampUse.record({ efficacy: 100, sensorPct: 30 }), false);
assert.equal(lampUse.record({ efficacy: 120, sensorPct: 50 }), true);
const water = experiment('10.3.1');
assert.doesNotMatch(water.sim.context + water.sim.steps.join(' '), /pompa–pil|karşılık gelir|akış hızını/i);
for (const resistance of [3, 9]) assert.equal(Number(water.measure({ resistance }).row.at(-1)), resistance);
assert.equal(Number(experiment('9.3.5-destek').measure({ cupAreaCm2: 34 }).row.at(-1)), 34);
const cone = experiment('11.1.9-konik').measure({});
assert.equal(cone.row.at(-1), cone.metrics.at(-1).value);
console.log('Audit regressions passed for mission scoring, discovery prompts, measurement units and tables.');

const project = PROJECTS.find(p => p.id === '10.1');
const [first, second] = project.stations;
const data = new Map();
let full = true;
const session = {
  getItem: key => data.get(key),
  setItem(key, value) {
    if (full) throw new Error('Quota exceeded');
    data.set(key, value);
  },
  removeItem: key => data.delete(key)
};
const store = createFairStore(session, null, project);
const work = { ready: true, title: 'Deney', answers: ['Yorum'], prompts: ['Soru'], evidence: ['A1'] };
assert.equal(store.submit(first.code, work), false, 'Storage failure must not report success');
assert.equal(store.failed, true);
assert.match(store.message, /indir/);
assert.deepEqual(store.data.entries[first.code].evidence, ['A1'], 'Offline export still has the work');
full = false;
assert.equal(store.save(), true);
assert.equal(store.failed, false);
assert.equal(createFairStore(session, null, project).count, 1);
assert.ok(store.submit(second.code, work, 'Bağlantı', 'A1'));
assert.ok(store.submit(first.code, { ...work, evidence: ['B2'] }));
const restored = createFairStore(session, null, project);
assert.equal(restored.count, 1);
assert.equal(restored.next, second);
assert.ok(restored.submit(second.code, work, 'Yeni bağlantı', 'B2'));
assert.equal(restored.count, 2);
restored.remember(true);
assert.equal(restored.keep, false);
assert.equal(createFairStore(session, null, project).count, 2);

const timeline = new TimelineRecorder();
const mirror = { t: 0, activeScreen: 'reflection' };
timeline.reset(mirror);
mirror.t = 2;
timeline.capture(mirror, [], 2);
mirror.activeScreen = 'image';
mirror.t = 5;
timeline.capture(mirror, [], 5, true, 5, 5);
const early = timeline.seek(1, mirror);
assert.equal(mirror.activeScreen, 'reflection');
assert.equal(early.swLastLap, 0);
assert.equal(early.swLapDuration, null);
const later = timeline.seek(2, mirror);
assert.equal(mirror.activeScreen, 'image');
assert.equal(later.swLastLap, 5);
assert.equal(later.swLapDuration, 5);
console.log('Portfolio storage, citations, timeline screens and stopwatch laps passed.');
